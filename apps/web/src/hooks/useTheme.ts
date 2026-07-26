import { useCallback, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '../constants/storage';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = STORAGE_KEYS.theme;

/** Reads the theme the boot script already resolved onto the document. */
function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/**
 * Light/dark theme, persisted to localStorage.
 *
 * The initial theme is resolved by a tiny inline script in index.html *before*
 * first paint (stored choice, else the OS `prefers-color-scheme`), so there's no
 * flash of the wrong theme on load. This hook just reflects and toggles it.
 */
export function useTheme(): { theme: Theme; toggle: () => void } {
  const [theme, setTheme] = useState<Theme>(currentTheme);

  // Keep the document attribute in sync with state.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggle = useCallback(() => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);

    // Persisted here, in the event handler, rather than inside a setState
    // updater: updaters must stay pure (React runs them during render, and
    // twice under StrictMode), so writing to storage there would fire at the
    // wrong time and duplicate.
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Non-persistent this session; the in-memory state still applies.
    }
  }, [theme]);

  return { theme, toggle };
}
