'use client';

import { RefreshCw } from 'lucide-react';
import { useState, useTransition } from 'react';
import { refreshNews } from '../app/actions';

export default function RefreshButton() {
  const [busy, start] = useTransition();
  const [note, setNote] = useState('');

  const refresh = () =>
    start(async () => {
      setNote('');
      try {
        setNote((await refreshNews()) ? 'Updated' : 'Just updated. Try again in a minute.');
      } catch {
        setNote('Refresh failed');
      }
    });

  return (
    <span className="refresh">
      <span className="meta" role="status">{busy ? 'Fetching all sources…' : note}</span>
      <button onClick={refresh} disabled={busy}>
        <RefreshCw size={15} className={busy ? 'spin' : undefined} aria-hidden />
        Refresh
      </button>
    </span>
  );
}
