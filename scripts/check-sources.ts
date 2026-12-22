import { getNews } from '../lib/ai-news/get-news';
import { sources } from '../lib/ai-news/sources';

async function main() {
  try { process.loadEnvFile('.env.local'); } catch {}
  for (const source of sources) {
    const errors: string[] = [];
    const log = console.warn;
    console.warn = (message: string) => void errors.push(message);
    const { items } = await getNews([source]);
    console.warn = log;
    const latest = items[0];
    console.log(
      latest
        ? `OK   ${source.name}: ${items.length} posts, ${items.filter((i) => i.image).length} with pictures, newest "${latest.title}" (${latest.date?.slice(0, 10) ?? 'no date'})`
        : `FAIL ${source.name}: ${errors.join(' ').replace(/^ai-news: .*?failed: /, '')}`,
    );
  }
}

void main();
