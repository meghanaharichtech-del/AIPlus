'use client';

import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Result } from '../lib/ai-news/web-search';
import type { Post } from './Feed';

interface State { loading?: boolean; results?: Result[]; full?: boolean; answer?: string | null; answering?: boolean; error?: string; note?: string }

export default function WebSearch({ initial, onRead }: { initial: string; onRead: (post: Post) => void }) {
  const [input, setInput] = useState(initial);
  const [state, setState] = useState<State>({});
  const latest = useRef(0); // ignores replies to older searches

  const post = (body: object) =>
    fetch('/api/search', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then((r) => r.json())
      .catch(() => ({ error: 'Could not reach the server.' }));

  const run = async (query: string) => {
    if (query.trim().length < 2) return;
    const id = ++latest.current;
    setState({ loading: true });
    const found = await post({ query });
    if (id !== latest.current) return;
    if (found.error) return setState({ error: found.error });
    setState({ results: found.results, full: found.full, answering: found.results.length > 0 });
    if (!found.results.length) return;
    const reply = await post({ query, answer: true });
    if (id === latest.current) setState((s) => ({ ...s, answering: false, answer: reply.answer, note: reply.error }));
  };

  useEffect(() => { if (initial) run(initial); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="web">
      <form onSubmit={(e) => { e.preventDefault(); run(input); }}>
        <label className="search">
          <Search size={16} aria-hidden />
          <input type="search" value={input} maxLength={200} onChange={(e) => setInput(e.target.value)} placeholder="Ask about any AI tool or product" aria-label="Search the web" />
        </label>
        <button className="solid" type="submit" disabled={state.loading}>Search</button>
      </form>

      {state.loading && <p className="meta" role="status">Searching…</p>}
      {state.error && <p role="alert">{state.error}</p>}
      {state.answering && <p className="meta" role="status">Writing a short answer…</p>}
      {state.note && <p className="meta" role="status">{state.note}</p>}
      {state.answer && (
        <div className="answer">
          <p>{state.answer}</p>
          <p className="meta">Written by AI from the results below. It can be wrong, so check the links.</p>
        </div>
      )}
      {state.results?.length === 0 && <p>Nothing found. Try another name.</p>}
      {state.results && state.full === false && (
        <p className="meta">Limited search: Wikipedia, Hacker News and GitHub only. Whole-web search needs a working OLLAMA_API_KEY with available quota.</p>
      )}
      <ol>
        {state.results?.map((r, i) => (
          <li key={`${r.url}${i}`}>
            <p className="meta">[{i + 1}] {r.from}</p>
            <a
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey) return;
                e.preventDefault();
                onRead({ title: r.title, url: r.url, source: r.from, date: '' });
              }}
            >
              {r.title}
            </a>
            <p className="snippet">{r.snippet}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
