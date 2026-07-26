import { useCallback, useMemo } from 'react';
import type { CategorySummary } from '@perdiem/shared';
import { api } from '../api/client';
import { useAsync, type AsyncState } from './useAsync';

/**
 * Category navigation for a location, from `GET /api/catalog/categories`.
 *
 * A dedicated request rather than being derived from the full menu, so the
 * navigation can render independently of the item payload and keeps working
 * while the item list is refetched during a search.
 */
export function useCategories(locationId: string | null): AsyncState<CategorySummary[]> {
  const state = useAsync(
    useCallback((signal: AbortSignal) => api.getCategories(locationId as string, signal), [locationId]),
    [locationId],
    Boolean(locationId),
  );

  return useMemo(
    () => ({ ...state, data: state.data?.categories ?? null }),
    [state],
  ) as AsyncState<CategorySummary[]>;
}
