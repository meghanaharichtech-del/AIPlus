import { toStamp } from './when';

/** Reads the real title and publish date from an article page. */
export interface Details { title: string | null; date: string | null; image?: string | null }

const MONTH = '(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*';
const DAY = `${MONTH}\\.? \\d{1,2}, \\d{4}`;

const decode = (s: string) =>
  s.replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

function meta(html: string, property: string): string | null {
  const tag = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${property}["'][^>]*>`, 'i'))?.[0];
  const value = tag?.match(/content=(?:"([^"]*)"|'([^']*)')/i);
  return value ? decode(value[1] ?? value[2] ?? '') : null;
}

function toIso(value: string | null | undefined): string | null {
  if (!value) return null;
  // "Dec 21, 2026" has no time of day: pin it to noon UTC so the day never shifts.
  return toStamp(/^\d{4}-/.test(value) ? value : `${value.replace('.', '')} 12:00 UTC`);
}

export function parseArticle(html: string, base?: string): Details {
  const visible = decode(
    html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<h1/gi, ' §H1 <h1').replace(/<[^>]+>/g, ' '),
  ).replace(/\s+/g, ' ');
  const nearTitle = visible.slice(Math.max(0, visible.indexOf('§H1') - 300));

  const date =
    toIso(meta(html, 'article:published_time')) ??
    toIso(html.match(/"datePublished"\s*:\s*"([^"]+)"/)?.[1]) ??
    toIso(visible.match(new RegExp(`Published:? (${DAY})`))?.[1]) ??
    toIso(nearTitle.match(new RegExp(DAY))?.[0]);

  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  const title =
    (h1 && decode(h1.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()) ||
    meta(html, 'og:title')?.replace(/\s*[|\\]\s*(Anthropic|Claude)\s*$/i, '') ||
    null;

  const picture = meta(html, 'og:image') ?? meta(html, 'twitter:image');
  // Some sites give a relative path such as "/og.png".
  let image: string | null = null;
  try {
    const full = picture ? new URL(picture, base).href : '';
    if (full.startsWith('https://')) image = full;
  } catch {}

  return { title, date, image };
}
