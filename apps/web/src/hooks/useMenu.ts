import { useCallback, useMemo } from 'react';
import type { MenuCategoryGroup } from '@perdiem/shared';
import { api } from '../api/client';
import { useAsync, type AsyncState } from './useAsync';

/**
 * The menu items for a location, from `GET /api/catalog`.
 *
 * When `query` is set the request carries `?q=`, so filtering happens on the
 * server against its cached menu — search genuinely exercises the backend
 * rather than filtering an already-downloaded list on the client.
 */
export function useMenu(locationId: string | null, query = ''): AsyncState<MenuCategoryGroup[]> {
  const state = useAsync(
    useCallback(
      (signal: AbortSignal) => api.getCatalog(locationId as string, query, signal),
      [locationId, query],
    ),
    [locationId, query],
    Boolean(locationId),
  );

  return useMemo(
    () => ({ ...state, data: state.data?.categories ?? null }),
    [state],
  ) as AsyncState<MenuCategoryGroup[]>;
}
