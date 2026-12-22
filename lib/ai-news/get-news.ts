import { parseArticle, type Details } from './article';
import { productHunt } from './producthunt';
import { downloadPublic } from './safe-fetch';
import { parseFeed, parseSitemap, titleFromUrl, type Item } from './parse';
import { groupOf, sources, type Source } from './sources';

export type NewsItem = Item & { source: string };
export type Download = (url: string) => Promise<string>;

const PER_SOURCE = 20;
const CANDIDATES = 30; // sitemap pages to open, most recently modified first
const known = new Map<string, Details>(); // a publish date does not change

const download: Download = async (url) => {
  const res = await fetch(url, {
    headers: { 'user-agent': 'ai-news-site/1.0 (personal feed reader)' },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
};

function parseHn(json: string): Item[] {
  const { hits } = JSON.parse(json) as {
    hits: { title: string; url?: string | null; objectID: string; created_at: string }[];
  };
  return hits.map((h) => ({
    title: h.title,
    // Text posts have no link of their own: open the discussion.
    url: h.url && /^https?:\/\//i.test(h.url) ? h.url : `https://news.ycombinator.com/item?id=${h.objectID}`,
    date: h.created_at,
  }));
}

const newestFirst = (a: Item, b: Item) => (b.date ?? '').localeCompare(a.date ?? '');

async function details(url: string, get: Download): Promise<Details> {
  const cached = known.get(url);
  if (cached) return cached;
  try {
    const found = parseArticle(await get(url), url);
    if (found.date || found.image) known.set(url, found);
    return found;
  } catch {
    return { title: null, date: null };
  }
}

async function withDetails(urls: string[], get: Download): Promise<Item[]> {
  const items: Item[] = [];
  for (let i = 0; i < urls.length; i += 5) {
    const batch = urls.slice(i, i + 5).map(async (url) => {
      const found = await details(url, get);
      // Never show a "last modified" date as the publish date.
      return { url, title: found.title ?? titleFromUrl(url), date: found.date, image: found.image };
    });
    items.push(...(await Promise.all(batch)));
  }
  return items;
}

async function fromSource(source: Source, get: Download): Promise<Item[]> {
  const token = process.env.PRODUCTHUNT_TOKEN;
  if (source.id === 'producthunt' && token) {
    try {
      return await productHunt(token);
    } catch (error) {
      console.error(`ai-news: ${String(error)}; using the public feed instead`);
    }
  }
  if (source.type === 'hn') return parseHn(await get(source.url));
  if (source.type === 'feed') return parseFeed(await get(source.url));

  if (source.type === 'listing') {
    const html = await get(source.url);
    const urls = [...html.matchAll(/href="([^"#?]+)/g)]
      .map((m) => new URL(m[1]!, source.url))
      .filter((u) => u.origin === new URL(source.url).origin && u.pathname.startsWith(source.pathPrefix))
      .map((u) => u.href);
    return withDetails([...new Set(urls)].slice(0, CANDIDATES), get);
  }

  const root = parseSitemap(await get(source.url));
  const pages = [...root.pages];
  for (const child of root.children.slice(0, 20)) {
    pages.push(...parseSitemap(await get(child)).pages);
  }
  const candidates = pages
    .filter((p) => new URL(p.url).pathname.startsWith(source.pathPrefix))
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
    .slice(0, CANDIDATES);

  return withDetails(candidates.map((c) => c.url), get);
}

export async function getNews(
  list: Source[] = sources,
  get: Download = download,
  getCommunity: Download = get === download ? downloadPublic : get,
) {
  const results = await Promise.allSettled(list.map((s) => fromSource(s, get)));
  const items: NewsItem[] = [];
  const failed: string[] = [];
  const used = new Set<string>(); // one card per link, across all sources

  results.forEach((result, i) => {
    const { name } = list[i]!;
    if (result.status === 'rejected' || result.value.length === 0) {
      failed.push(name);
      const reason = result.status === 'rejected' ? String(result.reason) : 'no items found';
      console.warn(`ai-news: ${name} failed: ${reason}`);
      return;
    }
    const { match, skip } = list[i]!;
    const latest = result.value
      .filter((item) => (!match || match.test(item.title)) && !skip?.test(item.title))
      .filter((item) => !used.has(item.url) && !!used.add(item.url))
      .sort(newestFirst)
      .slice(0, list[i]!.group === 'launch' ? 100 : PER_SOURCE);
    items.push(...latest.map((item) => ({ ...item, source: name })));
  });

  // Feeds often carry no picture, so read the article's preview image instead.
  const missing = items.filter((i) => !i.image);
  for (let i = 0; i < missing.length; i += 8) {
    await Promise.all(
      missing.slice(i, i + 8).map(async (item) => {
        // Community links come from strangers, so they use the guarded downloader.
        const read = groupOf(item.source) === 'community' ? getCommunity : get;
        item.image = (await details(item.url, read)).image ?? null;
      }),
    );
  }

  return { items: items.sort(newestFirst), failed };
}
