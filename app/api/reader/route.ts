import { getCachedNews } from '../../../lib/ai-news/cached';
import { canFrame, readerBlocks } from '../../../lib/ai-news/reader';
import { fetchPublic } from '../../../lib/ai-news/safe-fetch';
import { webLinks } from '../../../lib/ai-news/web-search';

export async function GET(request: Request) {
  const url = new URL(request.url).searchParams.get('url');
  const { items } = await getCachedNews();
  // Only links from the feed or from a search. fetchPublic also refuses local and private addresses.
  if (!url || (!items.some((i) => i.url === url) && !webLinks.has(url))) {
    return Response.json({ error: 'This link cannot be read here.' }, { status: 400 });
  }
  try {
    const { html, headers } = await fetchPublic(url!);
    return Response.json({ blocks: readerBlocks(html), framable: canFrame(headers) });
  } catch (error) {
    console.warn('reader failed:', String(error));
    return Response.json(
      { error: 'This site does not let the app read the page. Use the button below to open it.' },
      { status: 502 },
    );
  }
}
