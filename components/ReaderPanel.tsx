'use client';

import { ArrowUpRight, Maximize2, Minimize2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Block } from '../lib/ai-news/reader';
import type { Post } from './Feed';

interface Data { blocks?: Block[]; framable?: boolean; error?: string }
interface Props { post: Post; wide: boolean; onWide: () => void; onClose: () => void }

export default function ReaderPanel({ post, wide, onWide, onClose }: Props) {
  const [data, setData] = useState<Data | null>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setLive(false);
    fetch(`/api/reader?url=${encodeURIComponent(post.url)}`, { signal: controller.signal })
      .then((r) => r.json())
      .then(setData)
      .catch(() => { if (!controller.signal.aborted) setData({ error: 'Could not reach the server.' }); });
    return () => controller.abort();
  }, [post]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <aside className="reader" aria-label="Article reader">
      <div className="reader-bar">
        <span className="address" title={post.url}>{post.url.replace(/^https?:\/\/(www\.)?/, '')}</span>
        {data?.framable && <button onClick={() => setLive(!live)}>{live ? 'Reader' : 'Web page'}</button>}
        <button onClick={onWide} aria-label={wide ? 'Narrow panel' : 'Widen panel'}>
          {wide ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
        <a href={post.url} target="_blank" rel="noopener noreferrer" aria-label="Open in new tab"><ArrowUpRight size={18} /></a>
        <button onClick={onClose} aria-label="Close panel"><X size={18} /></button>
      </div>

      {live ? (
        <iframe src={post.url} title={post.title} sandbox="allow-scripts allow-same-origin allow-popups" referrerPolicy="no-referrer" />
      ) : (
        <div className="reader-body">
          <p className="meta">{post.source}{post.date && ` · ${post.date}`}</p>
          <h2>{post.title}</h2>
          {post.image && <img key={post.image} src={post.image} alt="" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
          {!data && <p className="meta" role="status">Loading article…</p>}
          {data?.error && <p role="status">{data.error}</p>}
          {(data?.error || data?.blocks?.length === 0) && (
            <p><a className="solid" href={post.url} target="_blank" rel="noopener noreferrer">Open original page</a></p>
          )}
          {data?.blocks?.length === 0 && <p>No readable text found on this page.</p>}
          {data?.blocks?.map((b, i) =>
            b.type === 'h' ? <h3 key={i}>{b.text}</h3> : <p key={i} className={b.type === 'li' ? 'bullet' : undefined}>{b.text}</p>,
          )}
        </div>
      )}
    </aside>
  );
}
