import { readFile, writeFile } from 'node:fs/promises';
import nodemailer from 'nodemailer';
import { pickNew, type Seen } from '../lib/ai-news/alerts';
import { getNews } from '../lib/ai-news/get-news';
import { groupOf } from '../lib/ai-news/sources';

const STATE = '.alerts-seen.json';
const MINUTES = 10;

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Add ${name} to .env.local`);
  return value;
}

const user = env('SMTP_USER');
const mailer = nodemailer.createTransport({
  host: process.env.SMTP_HOST ?? 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: { user, pass: env('SMTP_PASS') },
});
const send = (subject: string, text: string) =>
  mailer.sendMail({ from: user, to: process.env.ALERT_TO || user, subject, text });

async function loadSeen(): Promise<Seen> {
  try {
    return JSON.parse(await readFile(STATE, 'utf8')) as Seen;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {};
    throw error;
  }
}

async function check() {
  const { items } = await getNews();
  const { fresh, next } = pickNew(items.filter((i) => groupOf(i.source) !== 'community'), await loadSeen());
  if (fresh.length > 0) {
    await send(
      `AI updates: ${fresh.length} new`,
      fresh.map((i) => `${i.source}\n${i.title}\n${i.url}`).join('\n\n'),
    );
  }
  await writeFile(STATE, JSON.stringify(next)); // only after a successful send
  console.log(`${new Date().toLocaleTimeString()}: ${fresh.length} new`);
}

async function loop() {
  await check().catch((error) => console.error((error as Error).message));
  setTimeout(loop, MINUTES * 60_000);
}

async function main() {
  if (process.argv.includes('--test')) {
    await send('AI Pulse test', 'Email alerts are working.');
    console.log('Test email sent');
  } else {
    await loop();
  }
}

main().catch((error) => { console.error((error as Error).message); process.exit(1); });
