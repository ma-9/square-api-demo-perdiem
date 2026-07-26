import { useEffect, useMemo } from 'react';
import type { Location } from '@perdiem/shared';
import { STORAGE_KEYS } from '../constants/storage';
import { useLocalStorage } from './useLocalStorage';

/**
 * The currently selected location, persisted across refreshes.
 *
 * A stored id is only honoured if it still appears in the fetched list —
 * otherwise a location the merchant has since deactivated would leave the app
 * stuck requesting a menu that no longer exists.
 */
export function useSelectedLocation(locations: Location[] | null): {
  selectedId: string | null;
  select: (id: string) => void;
} {
  const [storedId, setStoredId] = useLocalStorage(STORAGE_KEYS.selectedLocation);

  const selectedId = useMemo(() => {
    if (!locations || locations.length === 0) return null;
    const isValid = storedId && locations.some((location) => location.id === storedId);
    return isValid ? storedId : (locations[0]?.id ?? null);
  }, [locations, storedId]);

  useEffect(() => {
    if (selectedId && selectedId !== storedId) setStoredId(selectedId);
  }, [selectedId, storedId, setStoredId]);

  return { selectedId, select: setStoredId };
}
