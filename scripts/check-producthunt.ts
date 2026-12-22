import { productHunt } from '../lib/ai-news/producthunt';

async function main() {
  try { process.loadEnvFile('.env.local'); } catch { console.log('No .env.local file found in this folder.'); }
  const token = process.env.PRODUCTHUNT_TOKEN?.trim();
  if (!token) {
    console.log('PRODUCTHUNT_TOKEN is missing or empty in .env.local, so the site uses the public feed.');
    return;
  }
  console.log(`Token found (${token.length} characters). Asking Product Hunt...`);
  try {
    const items = await productHunt(token);
    console.log(`OK: ${items.length} launches, ${items.filter((i) => i.image).length} with pictures`);
    items.slice(0, 5).forEach((i) => console.log(`- ${i.title}`));
  } catch (error) {
    console.log(`FAILED: ${(error as Error).message}`);
  }
}

void main();
