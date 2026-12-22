export interface Block { type: 'h' | 'p' | 'li'; text: string }

const decode = (s: string) =>
  s.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

/** Plain text blocks from an article page. No HTML is passed on to the browser. */
export function readerBlocks(html: string): Block[] {
  const clean = html.replace(/<(script|style|nav|header|footer|aside|form|svg)\b[\s\S]*?<\/\1>/gi, ' ');
  const body = clean.match(/<article\b[\s\S]*<\/article>/i)?.[0] ?? clean.match(/<main\b[\s\S]*<\/main>/i)?.[0] ?? clean;
  const blocks: Block[] = [];
  for (const [, tag, inner] of body.matchAll(/<(h2|h3|p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const text = decode(inner!.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const name = tag!.toLowerCase();
    blocks.push({ type: name.startsWith('h') ? 'h' : (name as 'p' | 'li'), text });
  }
  return blocks.slice(0, 250);
}

/** Whether the site lets another website show it in a frame. */
export function canFrame(headers: Headers): boolean {
  return !headers.get('x-frame-options') && !/frame-ancestors/i.test(headers.get('content-security-policy') ?? '');
}
