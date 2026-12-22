export interface Trend { term: string; sources: number; posts: number }

const STOP = new Set(
  ('a an and are as at be by can for from how in introducing is it its new of on or our the their this to we what when ' +
   'why will with your you ai model models announcing building update updates using use more show hn ask').split(' '),
);
const WEEK = 7 * 24 * 60 * 60 * 1000;

/** Names (capitalised words) appearing in recent titles, ranked by how many sources use them. */
export function findTrends(
  items: { title: string; source: string; date: string | null }[],
  now = Date.now(),
  limit = 8,
): Trend[] {
  const found = new Map<string, { term: string; sources: Set<string>; posts: number }>();
  for (const item of items) {
    if (!item.date || now - Date.parse(item.date) > WEEK) continue;
    const words = item.title.match(/\b[A-Z][A-Za-z0-9]*(?:[-.][A-Za-z0-9]+)*/g) ?? [];
    for (const word of new Set(words)) {
      const key = word.toLowerCase();
      if (key.length < 3 || STOP.has(key)) continue;
      const entry = found.get(key) ?? { term: word, sources: new Set<string>(), posts: 0 };
      entry.sources.add(item.source);
      entry.posts++;
      found.set(key, entry);
    }
  }
  return [...found.values()]
    .filter((e) => e.posts > 1)
    .map((e) => ({ term: e.term, sources: e.sources.size, posts: e.posts }))
    .sort((a, b) => b.sources - a.sources || b.posts - a.posts)
    .slice(0, limit);
}
