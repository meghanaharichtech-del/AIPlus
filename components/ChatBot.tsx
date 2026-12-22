'use client';

import { MessageCircle, SendHorizontal, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Message } from '../lib/ai-news/chat';

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [messages, busy, error, open]);

  const send = async () => {
    const content = input.trim();
    if (!content || busy) return;
    const next: Message[] = [...messages, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setError('');
    setBusy(true);
    const data = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: next }) })
      .then((r) => r.json())
      .catch(() => ({ error: 'Could not reach the server.' }));
    if (data.reply) setMessages([...next, { role: 'assistant', content: data.reply }]);
    else setError(data.error ?? 'No reply.');
    setBusy(false);
  };

  return (
    <div className="chat" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } }}>
      {open && (
        <section className="chat-box" aria-label="AI Pulse chat">
          <header>
            <h2>Ask AI Pulse</h2>
            <button onClick={() => setOpen(false)} aria-label="Close chat"><X size={18} /></button>
          </header>
          <div className="chat-log" role="log">
            <p className="bubble">Hi! Ask me about the latest AI news. I can be wrong, so check important facts.</p>
            {messages.map((m, i) => <p key={i} className={m.role === 'user' ? 'bubble mine' : 'bubble'}>{m.content}</p>)}
            {busy && <p className="meta">Typing…</p>}
            {error && <p className="meta" role="alert">{error}</p>}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(); }}>
            <input autoFocus value={input} maxLength={1000} onChange={(e) => setInput(e.target.value)} placeholder="Message" aria-label="Message" />
            <button className="solid" type="submit" disabled={busy || !input.trim()} aria-label="Send"><SendHorizontal size={18} /></button>
          </form>
        </section>
      )}
      <button className="chat-toggle" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'Hide chat' : 'Open chat'}>
        <MessageCircle size={24} />
      </button>
    </div>
  );
}
