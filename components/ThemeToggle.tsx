'use client';

import { SunMoon } from 'lucide-react';

export default function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch {}
  };
  return (
    <button className="nav theme" onClick={toggle}>
      <SunMoon size={18} aria-hidden />Theme
    </button>
  );
}
