import assert from 'node:assert/strict';
import test from 'node:test';
import { searchWeb, webLinks } from '../lib/ai-news/web-search';

const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });

test('uses web search with a key and drops unsafe links', async () => {
  const get = async () => reply({ results: [
    { title: 'Tool', url: 'https://www.example.com/a', content: '<b>new</b> tool' },
    { title: 'Bad', url: 'javascript:alert(1)', content: '' },
  ] });
  const { results, full } = await searchWeb('tool', 'key', get);
  assert.equal(full, true);
  assert.deepEqual(results, [{ title: 'Tool', url: 'https://www.example.com/a', snippet: 'new tool', from: 'example.com' }]);
  assert.ok(webLinks.has('https://www.example.com/a'));
});

test('keeps working when one free source fails', async () => {
  const get = async (url: string) =>
    url.includes('github') ? reply({}, 403)
    : url.includes('wikipedia') ? reply({ query: { search: [{ title: 'Muse AI', snippet: 'x' }] } })
    : reply({ hits: [] });
  const { results, full } = await searchWeb('muse', '', get);
  assert.equal(full, false);
  assert.equal(results[0].url, 'https://en.wikipedia.org/wiki/Muse_AI');
});

test('falls back to free sources when the key has no quota', async () => {
  const get = async (url: string) =>
    url.includes('ollama.com') ? reply({}, 402)
    : url.includes('wikipedia') ? reply({ query: { search: [{ title: 'LangChain', snippet: 'x' }] } })
    : reply({});
  const { results, full } = await searchWeb('langchain', 'key', get);
  assert.equal(full, false);
  assert.equal(results[0].title, 'LangChain');
});
