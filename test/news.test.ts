import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickNew } from '../lib/ai-news/alerts';
import { parseArticle } from '../lib/ai-news/article';
import { getNews } from '../lib/ai-news/get-news';

test('uses the publish date, not the modified date or dates in the text', async () => {
  const page = '<h1>Full title here</h1><p>On November 30, we announced.</p><dl><dt>Published</dt><dd>Dec 21, 2026</dd></dl>';
  const { items } = await getNews(
    [{ id: 'a', name: 'A', type: 'sitemap', url: 'https://e.com/s', pathPrefix: '/news/' }],
    async (url) => url.endsWith('/s')
      ? '<urlset><url><loc>https://e.com/news/x</loc><lastmod>2026-12-22</lastmod></url></urlset>'
      : page,
  );
  assert.equal(items[0]!.title, 'Full title here');
  assert.equal(items[0]!.date?.slice(0, 10), '2026-12-21');
  assert.equal(parseArticle('<h1>No date</h1>').date, null);
});

test('emails only new, recent posts', () => {
  const now = Date.parse('2026-12-22T00:00:00Z');
  const post = (url: string, date: string) => ({ source: 'A', title: url, url, date });
  const first = pickNew([post('old', '2026-12-20')], {}, now);
  assert.equal(first.fresh.length, 0);
  const second = pickNew([post('old', '2026-12-20'), post('new', '2026-12-21'), post('edited', '2025-01-01')], first.next, now);
  assert.deepEqual(second.fresh.map((i) => i.url), ['new']);
});

test('reads article links from a listing page', async () => {
  const { items } = await getNews(
    [{ id: 'c', name: 'C', type: 'listing', url: 'https://e.com/resources/articles', pathPrefix: '/resources/articles/' }],
    async (url) => url.endsWith('/articles')
      ? '<a href="/resources/articles?page=2">2</a><a href="/resources/articles/one">1</a><a href="/resources/articles/one">1</a><a href="https://other.com/resources/articles/x">x</a>'
      : '<h1>One</h1><p>December 18, 2026</p>',
  );
  assert.deepEqual(items.map((i) => [i.url, i.date?.slice(0, 10)]), [['https://e.com/resources/articles/one', '2026-12-18']]);
});

test('ranks terms by how many sources mention them', async () => {
  const { findTrends } = await import('../lib/ai-news/trends');
  const now = Date.parse('2026-12-22T00:00:00Z');
  const p = (title: string, source: string, date = '2026-12-21') => ({ title, source, date });
  const trends = findTrends([p('Claude agents', 'A'), p('The Claude update', 'B'), p('Muse one', 'A'), p('Muse two', 'A'), p('Old Gemini', 'B', '2026-01-01')], now);
  assert.deepEqual(trends.map((t) => t.term), ['Claude', 'Muse']);
});

test('reads pictures from feeds and articles, https only', async () => {
  const { parseFeed } = await import('../lib/ai-news/parse');
  const item = (media: string) => `<rss><channel><item><title>A</title><link>https://e.com/a</link>${media}</item></channel></rss>`;
  assert.equal(parseFeed(item('<media:thumbnail url="https://e.com/a.png"/>'))[0]!.image, 'https://e.com/a.png');
  assert.equal(parseFeed(item('<enclosure type="image/png" url="http://e.com/a.png"/>'))[0]!.image, null);
  assert.equal(parseArticle('<meta property="og:image" content="https://e.com/o.png">').image, 'https://e.com/o.png');
});

test('reader keeps text only and detects frame blocking', async () => {
  const { readerBlocks, canFrame } = await import('../lib/ai-news/reader');
  const html = '<nav><p>menu</p></nav><article><h2>Head</h2><p>It&#x27;s <b>new</b></p><script><p>bad</p></script></article>';
  assert.deepEqual(readerBlocks(html), [{ type: 'h', text: 'Head' }, { type: 'p', text: "It's new" }]);
  assert.equal(canFrame(new Headers({ 'x-frame-options': 'DENY' })), false);
  assert.equal(canFrame(new Headers()), true);
});

test('splits one feed by title and resolves relative pictures', async () => {
  const xml = '<rss><channel><item><title>ChatGPT adds X</title><link>https://e.com/1</link></item><item><title>API news</title><link>https://e.com/2</link></item></channel></rss>';
  const feed = { type: 'feed' as const, url: 'https://e.com/rss' };
  const { items } = await getNews(
    [{ ...feed, id: 'c', name: 'ChatGPT', match: /chatgpt/i }, { ...feed, id: 'o', name: 'OpenAI', skip: /chatgpt/i }],
    async (url) => (url.endsWith('rss') ? xml : ''),
  );
  assert.deepEqual(items.map((i) => `${i.source}:${i.url.slice(-1)}`).sort(), ['ChatGPT:1', 'OpenAI:2']);
  assert.equal(parseArticle('<meta property="og:image" content="/o.png">', 'https://e.com/a/b').image, 'https://e.com/o.png');
});

test('knows which sources are official', async () => {
  const { groupOf } = await import('../lib/ai-news/sources');
  assert.equal(groupOf('OpenAI'), 'official');
  assert.equal(groupOf('Product Hunt'), 'launch');
  assert.equal(groupOf('Hacker News'), 'community');
});

test('shows a repeated link only once', async () => {
  const item = '<item><title>A</title><link>https://e.com/same</link></item>';
  const feed = { type: 'feed' as const, url: 'https://e.com/rss' };
  const { items } = await getNews(
    [{ ...feed, id: 'x', name: 'X' }, { ...feed, id: 'y', name: 'Y' }],
    async () => `<rss><channel>${item}${item}</channel></rss>`,
  );
  assert.deepEqual(items.map((i) => i.source), ['X']);
});

test('maps Product Hunt API posts with their pictures', async () => {
  const { productHunt } = await import('../lib/ai-news/producthunt');
  const node = { name: 'Tool', tagline: 'Does things', url: 'https://e.com/t', createdAt: '2026-12-22T00:00:00Z', thumbnail: { url: 'https://e.com/t.png' } };
  const items = await productHunt('token', async () => Response.json({ data: { posts: { edges: [{ node }] } } }));
  assert.deepEqual([items[0]!.title, items[0]!.image], ['Tool: Does things', 'https://e.com/t.png']);
});

test('reads every page of Product Hunt launches', async () => {
  const { productHunt } = await import('../lib/ai-news/producthunt');
  let call = 0;
  const items = await productHunt('token', async () => {
    call++;
    const node = { name: `Tool ${call}`, tagline: 't', url: `https://e.com/${call}`, createdAt: '2026-12-22T00:00:00Z', thumbnail: null };
    return Response.json({ data: { posts: { pageInfo: { hasNextPage: call < 2, endCursor: 'c' }, edges: [{ node }] } } });
  });
  assert.equal(items.length, 2);
});

test('refuses local and private addresses', async () => {
  const { isPublicUrl } = await import('../lib/ai-news/safe-fetch');
  for (const url of ['http://example.com', 'https://127.0.0.1/', 'https://[::1]/', 'https://localhost/', 'file:///etc/hosts']) {
    assert.equal(await isPublicUrl(url), false, url);
  }
});

test('adds pictures to community posts', async () => {
  const { items } = await getNews(
    [{ id: 'hn', name: 'Hacker News', type: 'feed', group: 'community', url: 'https://e.com/rss' }],
    async () => '<rss><channel><item><title>A</title><link>https://e.com/community-a</link></item></channel></rss>',
    async () => '<meta property="og:image" content="https://e.com/c.png">',
  );
  assert.equal(items[0]!.image, 'https://e.com/c.png');
});

test('reads Hacker News search results', async () => {
  const hits = [
    { title: 'Link', url: 'https://e.com/hn-link', objectID: '1', created_at: '2026-12-22T01:00:00Z' },
    { title: 'Ask', url: null, objectID: '2', created_at: '2026-12-22T00:00:00Z' },
  ];
  const { items } = await getNews(
    [{ id: 'hn', name: 'Hacker News', type: 'hn', group: 'community', url: 'https://e.com/api' }],
    async () => JSON.stringify({ hits }),
    async () => '',
  );
  assert.deepEqual(items.map((i) => i.url), ['https://e.com/hn-link', 'https://news.ycombinator.com/item?id=2']);
});
