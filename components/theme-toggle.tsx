'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let isDark =
      document.documentElement.dataset.theme === 'dark';

    // Fallback in case the early theme script could not run.
    try {
      const saved = localStorage.getItem('bharatbrief-theme');

      if (saved === 'dark' || saved === 'light') {
        isDark = saved === 'dark';
      }
    } catch {
      // Continue using the theme already applied to the document.
    }

    document.documentElement.dataset.theme =
      isDark ? 'dark' : 'light';

    setDark(isDark);
    setReady(true);
  }, []);

  function toggleTheme() {
    const next = dark ? 'light' : 'dark';

    document.documentElement.dataset.theme = next;

    try {
      localStorage.setItem('bharatbrief-theme', next);
    } catch {
      // The theme still changes for the current page.
    }

    setDark(next === 'dark');
  }

  return (
    <button
      type="button"
      className={`theme-toggle ${
        ready ? 'theme-toggle-ready' : ''
      }`}
      onClick={toggleTheme}
      aria-label={
        dark ? 'Switch to light mode' : 'Switch to dark mode'
      }
      title={dark ? 'Light mode' : 'Dark mode'}
      disabled={!ready}
    >
      {dark ? <Sun size={19} /> : <Moon size={19} />}
    </button>
  );
}