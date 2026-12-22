// Searches beyond the news sources. With OLLAMA_API_KEY it uses Ollama's web search;
// without a key it asks Wikipedia, Hacker News and GitHub, which is much narrower.
export interface Result { title: string; url: string; snippet: string; from: string }

// Links returned by a search may be opened in the reader panel. Shared between API routes.
const store = globalThis as typeof globalThis & { webLinks?: Set<string> };
export const webLinks = (store.webLinks ??= new Set<string>());

type Get = (url: string, init?: RequestInit) => Promise<Response>;

const text = (s: unknown) =>
  String(s ?? '').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim().slice(0, 600);

const host = (url: string) => new URL(url).hostname.replace(/^www\./, '');

async function json(get: Get, url: string, init?: RequestInit) {
  const res = await get(url, {
    ...init,
    headers: { 'user-agent': 'ai-pulse/1.0', ...init?.headers },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`${host(url)} returned HTTP ${res.status}`);
  return res.json();
}

export async function searchWeb(query: string, key = process.env.OLLAMA_API_KEY, get: Get = fetch): Promise<{ results: Result[]; full: boolean }> {
  const q = encodeURIComponent(query);
  const lookups: Promise<Result[]>[] = key
    ? [
        json(get, 'https://ollama.com/api/web_search', {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
          body: JSON.stringify({ query, max_results: 8 }),
        }).then((d) => (d.results ?? []).map((r: any) => ({ title: text(r.title), url: r.url, snippet: text(r.content), from: '' }))),
      ]
    : [
        json(get, `https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=3&srsearch=${q}`)
          .then((d) => (d.query?.search ?? []).map((r: any) => ({
            title: text(r.title), snippet: text(r.snippet), from: 'Wikipedia',
            url: `https://en.wikipedia.org/wiki/${encodeURIComponent(r.title.replaceAll(' ', '_'))}`,
          }))),
        json(get, `https://hn.algolia.com/api/v1/search?tags=story&hitsPerPage=4&query=${q}`)
          .then((d) => (d.hits ?? []).map((r: any) => ({
            title: text(r.title), snippet: `${r.points ?? 0} points on Hacker News`, from: 'Hacker News',
            url: r.url || `https://news.ycombinator.com/item?id=${r.objectID}`,
          }))),
        json(get, `https://api.github.com/search/repositories?per_page=3&q=${q}`)
          .then((d) => (d.items ?? []).map((r: any) => ({
            title: text(r.full_name), snippet: text(r.description), from: 'GitHub', url: r.html_url,
          }))),
      ];

  const done = await Promise.allSettled(lookups);
  const failed = done.filter((d) => d.status === 'rejected').map((d) => String((d as PromiseRejectedResult).reason));
  if (failed.length === done.length) {
    if (!key) throw new Error(failed.join('; '));
    // The key was refused or has no quota (HTTP 402): the free sources still work.
    console.warn('web search, using free sources:', failed.join('; '));
    return searchWeb(query, '', get);
  }
  if (failed.length) console.warn('web search:', failed.join('; '));

  const results = done
    .flatMap((d) => (d.status === 'fulfilled' ? d.value : []))
    .filter((r) => r.title && /^https?:\/\//.test(r.url ?? ''))
    .map((r) => ({ ...r, from: r.from || host(r.url) }));
  if (webLinks.size > 500) webLinks.clear();
  results.forEach((r) => webLinks.add(r.url));
  return { results, full: !!key };
}
