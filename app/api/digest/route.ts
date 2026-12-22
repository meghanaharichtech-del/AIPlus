import { groupOf } from '../../../lib/ai-news/sources';
import { getCachedNews } from '../../../lib/ai-news/cached';
import { findTrends } from '../../../lib/ai-news/trends';

export const dynamic = 'force-dynamic';
const WINDOW = 72 * 60 * 60 * 1000; // n8n removes items it has already sent

export async function GET() {
  const { items, failed } = await getCachedNews();
  const recent = items.filter((i) => groupOf(i.source) !== 'community' && i.date && Date.now() - Date.parse(i.date) < WINDOW);
  return Response.json({ items: recent, trends: findTrends(items), failed });
}
