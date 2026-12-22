import { XMLParser } from 'fast-xml-parser';
import { toStamp } from './when';

export interface Item { title: string; url: string; date: string | null; image?: string | null }

const parser = new XMLParser({ ignoreAttributes: false, parseTagValue: false });
const list = (v: any): any[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const text = (v: any): string => String(v?.['#text'] ?? v ?? '').trim();
const iso = (v: any): string | null => toStamp(text(v));
// Only web links are allowed, so a bad feed cannot inject "javascript:" URLs.
const isWeb = (url: string) => /^https?:\/\//i.test(url);

/** A picture the feed itself provides. Only https is allowed. */
function feedImage(entry: any): string | null {
  const enclosure = list(entry.enclosure).find((e) => String(e['@_type']).startsWith('image/'));
  const inline = text(entry['content:encoded'] ?? entry.description ?? entry.content).match(/<img[^>]+src=["'](https:[^"']+)/i)?.[1];
  const url = String(
    list(entry['media:content'])[0]?.['@_url'] ?? list(entry['media:thumbnail'])[0]?.['@_url'] ?? enclosure?.['@_url'] ?? inline ?? '',
  );
  return url.startsWith('https://') ? url : null;
}

/** RSS 2.0 and Atom. */
export function parseFeed(xml: string): Item[] {
  const doc = parser.parse(xml);
  const rss = list(doc.rss?.channel?.item).map((i) => ({
    title: text(i.title), url: text(i.link), date: iso(i.pubDate), image: feedImage(i),
  }));
  const atom = list(doc.feed?.entry).map((e) => {
    const links = list(e.link);
    const link = links.find((l) => !l['@_rel'] || l['@_rel'] === 'alternate') ?? links[0];
    return { title: text(e.title), url: String(link?.['@_href'] ?? ''), date: iso(e.published ?? e.updated), image: feedImage(e) };
  });
  return [...rss, ...atom].filter((i) => isWeb(i.url));
}

export function parseSitemap(xml: string) {
  const doc = parser.parse(xml);
  return {
    pages: list(doc.urlset?.url)
      .map((n) => ({ url: text(n.loc), date: iso(n.lastmod) }))
      .filter((p) => isWeb(p.url)),
    children: list(doc.sitemapindex?.sitemap).map((n) => text(n.loc)).filter(isWeb),
  };
}

export function titleFromUrl(url: string): string {
  const slug = new URL(url).pathname.split('/').filter(Boolean).pop() ?? url;
  const words = slug.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}
