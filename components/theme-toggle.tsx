
'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('bharatbrief-theme');
    const isDark = saved === 'dark';

    setDark(isDark);
    document.documentElement.dataset.theme =
      isDark ? 'dark' : 'light';

    setReady(true);
  }, []);

  function toggleTheme() {
    const next = dark ? 'light' : 'dark';

    setDark(!dark);
    document.documentElement.dataset.theme = next;
    localStorage.setItem('bharatbrief-theme', next);
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      disabled={!ready}
    >
      {dark ? <Sun size={19} /> : <Moon size={19} />}
    </button>
  );
}
