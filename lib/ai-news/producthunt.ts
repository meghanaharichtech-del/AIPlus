import type { Item } from './parse';

const QUERY = `query ($after: DateTime!, $cursor: String) {
  posts(first: 20, after: $cursor, topic: "artificial-intelligence", order: NEWEST, postedAfter: $after) {
    pageInfo { hasNextPage endCursor }
    edges { node { name tagline url createdAt thumbnail { url } } }
  }
}`;

interface Node { name: string; tagline: string; url: string; createdAt: string; thumbnail: { url: string } | null }
interface Posts { pageInfo?: { hasNextPage: boolean; endCursor: string }; edges: { node: Node }[] }

const MAX_PAGES = 5; // up to 100 launches, which keeps within the API's rate limit

/** Official Product Hunt API: AI launches from the last 2 days, newest first, with pictures. */
export async function productHunt(token: string, request: typeof fetch = fetch): Promise<Item[]> {
  const after = new Date(Date.now() - 2 * 86_400_000).toISOString();
  const nodes: Node[] = [];
  let cursor: string | null = null;

  for (let page = 0; page < MAX_PAGES; page++) {
    const res: Response = await request('https://api.producthunt.com/v2/api/graphql', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ query: QUERY, variables: { after, cursor } }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`Product Hunt API returned HTTP ${res.status}`);
    const body = (await res.json()) as { data?: { posts: Posts }; errors?: { message: string }[] };
    if (!body.data) throw new Error(`Product Hunt API: ${body.errors?.[0]?.message ?? 'no data'}`);
    const { edges, pageInfo } = body.data.posts;
    nodes.push(...edges.map((e) => e.node));
    if (!pageInfo?.hasNextPage) break;
    cursor = pageInfo.endCursor;
  }

  return nodes.map((node) => ({
    title: `${node.name}: ${node.tagline}`,
    url: node.url,
    date: node.createdAt,
    image: node.thumbnail?.url.startsWith('https://') ? node.thumbnail.url : null,
  }));
}
