import { useCallback, useMemo } from 'react';
import type { Location } from '@perdiem/shared';
import { api } from '../api/client';
import { useAsync, type AsyncState } from './useAsync';

/** Active locations for the selector. */
export function useLocations(): AsyncState<Location[]> {
  const state = useAsync(
    useCallback((signal: AbortSignal) => api.getLocations(signal), []),
    [],
  );

  return useMemo(
    () => ({ ...state, data: state.data?.locations ?? null }),
    [state],
  ) as AsyncState<Location[]>;
}
