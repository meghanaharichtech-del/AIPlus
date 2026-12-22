'use client';

import { Activity, Bookmark, Globe, Hash, House, Rocket, Rss, Search, TrendingUp, Users, X } from 'lucide-react';
import { useCallback, useState } from 'react';
import type { Trend } from '../lib/ai-news/trends';
import { groupOf, type Group } from '../lib/ai-news/sources';
import ChatBot from './ChatBot';
import PostCard from './PostCard';
import ReaderPanel from './ReaderPanel';
import RefreshButton from './RefreshButton';
import ThemeToggle from './ThemeToggle';
import WebSearch from './WebSearch';
import { useStored } from './useStored';

export interface Post { title: string; url: string; source: string; date: string; image?: string | null; iso?: string }
interface Props {
  posts: Post[];
  trends: Trend[];
  sources: { name: string; ok: boolean }[];
  checkedAt: string;
}

const VIEWS = [
  { id: 'home', label: 'Home', Icon: House },
  { id: 'launch', label: 'Product Hunt', Icon: Rocket },
  { id: 'community', label: 'Community', Icon: Users },
  { id: 'following', label: 'Following', Icon: Hash },
  { id: 'saved', label: 'Bookmarks', Icon: Bookmark },
  { id: 'web', label: 'Search', Icon: Globe },
] as const;
type View = (typeof VIEWS)[number]['id'];
const PERIODS = [
  { label: 'Any time', days: 0 },
  { label: 'Last 24 hours', days: 1 },
  { label: 'Last 7 days', days: 7 },
  { label: 'Last 30 days', days: 30 },
];

export default function Feed({ posts, trends, sources, checkedAt }: Props) {
  const [view, setView] = useState<View>('home');
  const [source, setSource] = useState('');
  const [query, setQuery] = useState('');
  const [ask, setAsk] = useState(''); // carried from the title search to Web search
  const [explore, setExplore] = useState(false); // trends and sources on small screens
  const [open, setOpen] = useState<Post | null>(null);
  const [wide, setWide] = useState(false);
  const close = useCallback(() => setOpen(null), []);
  const [days, setDays] = useState(0);
  const [oldest, setOldest] = useState(false);
  const [topic, setTopic] = useState('');
  const [topics, setTopics] = useStored<string[]>('topics', []);
  const [saved, setSaved] = useStored<Post[]>('saved', []);

  const has = (post: Post, word: string) => post.title.toLowerCase().includes(word.toLowerCase());
  const list = view === 'saved' ? saved : posts;
  // Which kind of source the current page shows; Following and Bookmarks show all.
  const group: Group | null = view === 'home' ? 'official' : view === 'launch' || view === 'community' ? view : null;
  const visible = list.filter(
    (p) =>
      (view !== 'following' || topics.some((t) => has(p, t))) &&
      (!group || !!query.trim() || groupOf(p.source) === group) &&
      (!source || p.source === source) &&
      (!days || (!!p.iso && Date.now() - Date.parse(p.iso) < days * 86_400_000)) &&
      has(p, query.trim()),
  );
  if (oldest) visible.reverse();
  const filtered = !!(source || days || oldest || query);
  const reset = () => { setSource(''); setDays(0); setOldest(false); setQuery(''); };

  const follow = (word: string) => {
    const clean = word.trim();
    if (clean && !topics.some((t) => t.toLowerCase() === clean.toLowerCase())) setTopics([...topics, clean]);
    setTopic('');
  };
  const toggleSave = (post: Post) =>
    setSaved(saved.some((s) => s.url === post.url) ? saved.filter((s) => s.url !== post.url) : [post, ...saved]);

  return (
    <div className={open ? (wide ? 'shell reading wide' : 'shell reading') : 'shell'}>
      <header className="rail">
        <div className="brand" aria-label="AI Pulse">
          <Activity size={20} aria-hidden />
          <span>AI Pulse</span>
        </div>
        <nav aria-label="Views">
          {VIEWS.filter((v) => v.id !== 'web').map((v) => (
            <button key={v.id} className="nav" aria-current={view === v.id ? 'page' : undefined} onClick={() => { setView(v.id); setAsk(''); setSource(''); setQuery(''); setExplore(false); setOpen(null); }}>
              <v.Icon size={18} aria-hidden />
              {v.label}
              {v.id === 'saved' && saved.length > 0 && ` (${saved.length})`}
            </button>
          ))}
          <button className="nav explore" aria-pressed={explore} onClick={() => { setExplore(!explore); setOpen(null); }}>
            <TrendingUp size={18} aria-hidden />
            Trends
          </button>
        </nav>
        <ThemeToggle />
      </header>

      <main className="feed">
        <div className="top">
          <div className="heading">
            <h1>{view === 'web' ? 'Web search' : source || VIEWS.find((v) => v.id === view)!.label}</h1>
            {view !== 'web' && <RefreshButton />}
          </div>
          {view !== 'web' && view !== 'following' && (
          <div className="tools">
          <label className="search">
            <Search size={16} aria-hidden />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search titles" aria-label="Search titles" />
          </label>
          </div>
          )}
        </div>

        {view === 'web' ? (
          <WebSearch initial={ask} onRead={setOpen} />
        ) : (
        <>
        <div className="filters">
          {sources.filter((x) => !group || groupOf(x.name) === group).length > 1 && (
          <select value={source} onChange={(e) => setSource(e.target.value)} aria-label="Source">
            <option value="">All sources</option>
            {sources.filter((s) => !group || groupOf(s.name) === group).map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
          </select>
          )}
          <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Time period">
            {PERIODS.map((p) => <option key={p.days} value={p.days}>{p.label}</option>)}
          </select>
          <select value={oldest ? 'old' : 'new'} onChange={(e) => setOldest(e.target.value === 'old')} aria-label="Sort order">
            <option value="new">Newest first</option>
            <option value="old">Oldest first</option>
          </select>
          {filtered && <button onClick={reset}>Clear</button>}
          <span className="meta" role="status">{visible.length} posts</span>
        </div>

        {query.trim().length > 1 && (
          <button className="solid ask" onClick={() => { setAsk(query.trim()); setView('web'); setQuery(''); setSource(''); setOpen(null); }}>
            Search the web for “{query.trim()}”
          </button>
        )}

        {view === 'following' && (
          <section className="follow">
            <p className="meta">Add a topic to see only posts with that word in the title. Click a topic to remove it.</p>
            <form onSubmit={(e) => { e.preventDefault(); follow(topic); }}>
              <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Add a topic, e.g. agents" aria-label="Topic" />
              <button className="solid" type="submit">Follow</button>
            </form>
            <div className="chips">
              {topics.map((t) => (
                <button key={t} onClick={() => setTopics(topics.filter((x) => x !== t))} aria-label={`Unfollow ${t}`}>{t} <X size={13} aria-hidden /></button>
              ))}
            </div>
          </section>
        )}

        {visible.length === 0 ? (
          <p className="empty">
            {view === 'saved' ? 'No bookmarks here yet.' : view === 'following' && topics.length === 0 ? 'Follow a topic to build your own feed.' : 'No matching posts.'}
          </p>
        ) : (
          <div className="grid">
            {visible.map((post) => (
              <PostCard key={post.url} post={post} saved={saved.some((s) => s.url === post.url)} onSave={() => toggleSave(post)} onRead={() => setOpen(post)} />
            ))}
          </div>
        )}
        </>
        )}
      </main>

      {open ? (
        <ReaderPanel post={open} wide={wide} onWide={() => setWide(!wide)} onClose={close} />
      ) : (
      <aside className={explore ? 'side show' : 'side'} aria-label="Trends and sources">
        <section className="panel">
          <header>
            <h2><TrendingUp size={16} aria-hidden />Trending this week</h2>
            <p>Words repeated in headlines. Click one to search.</p>
          </header>
          {trends.length === 0 && <p className="meta">Not enough posts to find a trend yet.</p>}
          <ol>
            {trends.slice(0, 5).map((t, i) => (
              <li key={t.term}>
                <button className="row" aria-pressed={query === t.term} onClick={() => { setView('home'); setQuery(query === t.term ? '' : t.term); setExplore(false); }}>
                  <span className="rank">{i + 1}</span>
                  <span className="name">{t.term}</span>
                  <span className="count">{t.posts} posts</span>
                </button>
              </li>
            ))}
          </ol>
        </section>

        <section className="panel">
          <header>
            <h2><Rss size={16} aria-hidden />Sources</h2>
            <p>Click one to see only its posts.</p>
          </header>
          <ul>
            {[...sources].sort((a, b) => Number(b.ok) - Number(a.ok)).map((s) => (
              <li key={s.name}>
                <button className="row" disabled={!s.ok} aria-pressed={source === s.name} onClick={() => { setSource(source === s.name ? '' : s.name); const g = groupOf(s.name); setView(g === 'official' ? 'home' : g); setExplore(false); }}>
                  <span className={s.ok ? 'dot on' : 'dot'} aria-hidden />
                  <span className="name">{s.name}</span>
                  <span className="count">{s.ok ? posts.filter((p) => p.source === s.name).length : 'Not loading'}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="foot">{sources.filter((s) => s.ok).length} of {sources.length} working · Updated {checkedAt}</p>
        </section>
      </aside>
      )}
      <ChatBot />
    </div>
  );
}
