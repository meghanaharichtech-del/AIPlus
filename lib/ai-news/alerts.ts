import type { NewsItem } from './get-news';

export type Seen = Record<string, string[]>; // source name -> URLs already handled

const RECENT_MS = 3 * 24 * 60 * 60 * 1000;

/** Returns posts to email, plus the state to save after the email is sent. */
export function pickNew(items: NewsItem[], seen: Seen, now = Date.now()) {
  const next: Seen = structuredClone(seen);
  const fresh: NewsItem[] = [];
  for (const item of items) {
    const firstRun = !(item.source in seen); // record silently
    const urls = (next[item.source] ??= []);
    if (urls.includes(item.url)) continue;
    urls.push(item.url);
    const recent = !item.date || now - Date.parse(item.date) < RECENT_MS;
    if (!firstRun && recent) fresh.push(item);
  }
  return { fresh, next };
}
