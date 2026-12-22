import { getNews } from './get-news';

type News = Awaited<ReturnType<typeof getNews>>;
let cache: { at: number; news: Promise<News> } | null = null;

/** Shares one fetch between the page and the API routes for 10 minutes. */
export function getCachedNews(): Promise<News> {
  if (!cache || Date.now() - cache.at > 600_000) {
    cache = { at: Date.now(), news: getNews() };
    cache.news.catch(() => (cache = null));
  }
  return cache.news;
}

/** Forgets the saved result, unless it was fetched in the last minute (protects the sources). */
export function clearNewsCache(): boolean {
  if (cache && Date.now() - cache.at < 60_000) return false;
  cache = null;
  return true;
}
