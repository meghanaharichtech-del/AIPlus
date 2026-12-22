'use client';

import { ArrowUpRight, Bookmark, BookmarkCheck, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { groupOf } from '../lib/ai-news/sources';
import type { Post } from './Feed';

interface Props { post: Post; saved: boolean; onSave: () => void; onRead: () => void }

export default function PostCard({ post, saved, onSave, onRead }: Props) {
  const [summary, setSummary] = useState('');
  const [busy, setBusy] = useState(false);
  const [broken, setBroken] = useState(false);
  const group = groupOf(post.source);
  const external = group !== 'official'; // open the original; no reader or summary

  async function summarise() {
    setBusy(true);
    try {
      const res = await fetch('/api/summary', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: post.url }),
      });
      const data = await res.json();
      setSummary(data.summary ?? data.error);
    } catch {
      setSummary('Could not reach the server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="post">
      <div className="media" onClick={onRead}>
      {post.image && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={(img) => { if (img?.complete && img.naturalWidth === 0) setBroken(true); }} className="thumb" src={post.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
      ) : (
        <div className="thumb placeholder" aria-hidden>{post.source}</div>
      )}
      </div>
      <div className="body">
        <p className="meta">
          <strong>{post.source}</strong>
          <span className="badge">{{ official: 'Official', launch: 'Launch', community: 'Community' }[group]}</span>
          {post.date && `· ${post.date}`}
        </p>
        <a
          className="title" href={post.url} target="_blank" rel="noopener noreferrer"
          onClick={(e) => {
            // Ctrl/Cmd-click still opens a normal new tab.
            if (e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            onRead();
          }}
        >{post.title}</a>
        {summary && <p className="summary" role="status">{summary}</p>}
        <div className="actions">
          {!external && (
            <button onClick={summarise} disabled={busy}><Sparkles size={14} aria-hidden />{busy ? 'Summarising…' : 'Summarise'}</button>
          )}
          <button onClick={onSave} aria-pressed={saved}>{saved ? <BookmarkCheck size={14} aria-hidden /> : <Bookmark size={14} aria-hidden />}{saved ? 'Saved' : 'Save'}</button>
          <a href={post.url} target="_blank" rel="noopener noreferrer"><ArrowUpRight size={14} aria-hidden />Open</a>
        </div>
      </div>
    </article>
  );
}
