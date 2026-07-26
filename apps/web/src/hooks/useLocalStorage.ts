import { useCallback, useState } from 'react';

/**
 * State that survives a page refresh.
 *
 * Every localStorage access is guarded: the API throws in Safari private mode
 * and when a site's storage quota is exhausted, and a menu that refuses to
 * render because it couldn't remember a preference would be a poor trade.
 *
 * @param key Storage key.
 * @param initialValue Used when nothing is stored yet, or storage is unusable.
 */
export function useLocalStorage(
  key: string,
  initialValue: string | null = null,
): [string | null, (value: string | null) => void] {
  const [value, setValue] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(key) ?? initialValue;
    } catch {
      return initialValue;
    }
  });

  const update = useCallback(
    (next: string | null) => {
      setValue(next);
      try {
        if (next === null) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, next);
      } catch {
        // Preference isn't persisted, but the app keeps working for this
        // session — the in-memory state above is already updated.
      }
    },
    [key],
  );

  return [value, update];
}
