// Optional title filters, so one feed can be split into two sources.
export type Source = TitleFilter & SourceKind;
interface TitleFilter { match?: RegExp; skip?: RegExp; group?: Group }
/** No group means an official source. */
export type Group = 'official' | 'launch' | 'community';
type SourceKind =
  // 'hn': Hacker News search API (JSON).
  | { id: string; name: string; type: 'hn'; url: string }
  | { id: string; name: string; type: 'feed'; url: string }
  | { id: string; name: string; type: 'sitemap'; url: string; pathPrefix: string }
  // 'listing': a web page that links to the newest articles (newest on page 1).
  | { id: string; name: string; type: 'listing'; url: string; pathPrefix: string };

// Verify with `npm run check`: sites move their feeds from time to time.
export const sources: Source[] = [
  { id: 'anthropic', name: 'Anthropic', type: 'sitemap', url: 'https://www.anthropic.com/sitemap.xml', pathPrefix: '/news/' },
  { id: 'claude', name: 'Claude', type: 'listing', url: 'https://claude.com/resources/articles', pathPrefix: '/resources/articles/' },
  { id: 'claude-dev', name: 'Claude Developers', type: 'feed', url: 'https://claude.dev/rss.xml' },
  { id: 'chatgpt', name: 'ChatGPT', type: 'feed', url: 'https://openai.com/news/rss.xml', match: /chatgpt/i },
  { id: 'openai', name: 'OpenAI', type: 'feed', url: 'https://openai.com/news/rss.xml', skip: /chatgpt/i },
  { id: 'deepmind', name: 'Google DeepMind', type: 'feed', url: 'https://deepmind.google/blog/rss.xml' },
  { id: 'meta', name: 'Meta Newsroom', type: 'feed', url: 'https://about.fb.com/news/feed/' },
  { id: 'huggingface', name: 'Hugging Face', type: 'feed', url: 'https://huggingface.co/blog/feed.xml' },
  { id: 'gemini', name: 'Google Gemini', type: 'feed', url: 'https://blog.google/products/gemini/rss/' },
  { id: 'google-research', name: 'Google Research', type: 'feed', url: 'https://research.google/blog/rss/' },
  { id: 'mistral', name: 'Mistral AI', type: 'listing', url: 'https://mistral.ai/news', pathPrefix: '/news/' },
  { id: 'nvidia', name: 'NVIDIA', type: 'feed', url: 'https://blogs.nvidia.com/feed/' },
  { id: 'copilot', name: 'GitHub Copilot', type: 'feed', url: 'https://github.blog/changelog/label/copilot/feed/' },
  { id: 'vercel', name: 'Vercel', type: 'feed', url: 'https://vercel.com/atom' },
  { id: 'ollama', name: 'Ollama', type: 'feed', url: 'https://ollama.com/blog/rss.xml' },
  // New products. Not official announcements.
  { id: 'producthunt', name: 'Product Hunt', type: 'feed', group: 'launch', url: 'https://www.producthunt.com/feed?category=artificial-intelligence' },
  { id: 'showhn', name: 'Show HN', type: 'hn', group: 'community', url: 'https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&query=AI&numericFilters=points%3E10&hitsPerPage=20' },
  // Community discussion: treat as unverified.
  { id: 'hn', name: 'Hacker News', type: 'hn', group: 'community', url: 'https://hn.algolia.com/api/v1/search_by_date?tags=story&query=AI&numericFilters=points%3E50&hitsPerPage=20' },
];

export function groupOf(name: string): Group {
  return sources.find((s) => s.name === name)?.group ?? 'official';
}
