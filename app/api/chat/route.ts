import { getCachedNews } from '../../../lib/ai-news/cached';
import { cleanMessages, pickHeadlines, systemPrompt } from '../../../lib/ai-news/chat';

const error = (message: string, status: number) => Response.json({ error: message }, { status });

export async function POST(request: Request) {
  // Requiring JSON stops other websites from triggering this with a plain form post.
  if (!request.headers.get('content-type')?.startsWith('application/json')) return error('Send JSON', 415);
  const base = process.env.AI_BASE_URL;
  const model = process.env.AI_MODEL;
  if (!base || !model) return error('Set AI_BASE_URL and AI_MODEL in .env.local, then restart.', 503);

  const body = (await request.json().catch(() => null)) as { messages?: unknown } | null;
  const messages = cleanMessages(body?.messages);
  if (!messages) return error('Type a message.', 400);

  try {
    const { items } = await getCachedNews();
    const headlines = pickHeadlines(items, messages.at(-1)!.content);
    const res = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(process.env.AI_API_KEY && { authorization: `Bearer ${process.env.AI_API_KEY}` }),
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        messages: [{ role: 'system', content: systemPrompt(headlines, new Date().toDateString()) }, ...messages],
      }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!res.ok) return error(`AI service returned HTTP ${res.status}`, 502);
    const reply = (await res.json()).choices?.[0]?.message?.content?.trim();
    return reply ? Response.json({ reply }) : error('The AI service gave an empty answer', 502);
  } catch (e) {
    console.warn('chat failed:', String(e));
    return error('No reply. Check that Ollama is running.', 502);
  }
}
