'use client';

import { useEffect, useState } from 'react';

/** State kept in this browser's localStorage. */
export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved) setValue(JSON.parse(saved) as T);
    } catch {}
  }, [key]);
  const save = (next: T) => {
    setValue(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
  };
  return [value, save] as const;
}
