import { useCallback, useMemo } from 'react';
import { STORAGE_KEYS } from '../constants/storage';
import { useLocalStorage } from './useLocalStorage';

const FAVORITES_KEY = STORAGE_KEYS.favorites;

/**
 * The set of favourited item ids, persisted across refreshes.
 *
 * A demo-only flourish (the Square catalog has no notion of favourites), backed
 * by the same guarded `useLocalStorage` as every other preference, so a browser
 * that refuses storage simply keeps favourites for the session. Ids are stored
 * as a JSON array; a corrupt value is treated as "no favourites".
 */
export function useFavorites(): {
  isFavorite: (id: string) => boolean;
  toggle: (id: string) => void;
  count: number;
} {
  const [raw, setRaw] = useLocalStorage(FAVORITES_KEY);

  const ids = useMemo(() => {
    if (!raw) return new Set<string>();
    try {
      const parsed = JSON.parse(raw) as unknown;
      return new Set(
        Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [],
      );
    } catch {
      return new Set<string>();
    }
  }, [raw]);

  const isFavorite = useCallback((id: string) => ids.has(id), [ids]);

  const toggle = useCallback(
    (id: string) => {
      const next = new Set(ids);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      setRaw(next.size === 0 ? null : JSON.stringify([...next]));
    },
    [ids, setRaw],
  );

  return { isFavorite, toggle, count: ids.size };
}
