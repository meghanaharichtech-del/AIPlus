import Feed, { type Post } from '../components/Feed';
import { getCachedNews } from '../lib/ai-news/cached';
import { sources } from '../lib/ai-news/sources';
import { findTrends } from '../lib/ai-news/trends';
import { showWhen } from '../lib/ai-news/when';

export const revalidate = 600;

const clock = new Intl.DateTimeFormat('en-IN', { timeStyle: 'short', timeZone: 'Asia/Kolkata' });

export default async function Home() {
  const { items, failed } = await getCachedNews();
  const posts: Post[] = items.map((i) => ({
    title: i.title, url: i.url, source: i.source,
    image: i.image ?? null, iso: i.date ?? '',
    date: showWhen(i.date),
  }));
  return (
    <Feed
      posts={posts}
      trends={findTrends(items)}
      sources={sources.map((s) => ({ name: s.name, ok: !failed.includes(s.name) }))}
      checkedAt={`${clock.format(new Date())} IST`}
    />
  );
}
