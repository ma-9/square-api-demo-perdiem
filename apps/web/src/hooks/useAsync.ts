import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiRequestError } from '../api/client';

/**
 * The shape every data-loading hook in this app returns.
 *
 * Having one uniform shape is what lets the UI handle loading, error, and retry
 * identically everywhere without a state-management library — each consumer
 * renders the same three branches.
 */
export interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  /** Refetches from scratch. Wired directly to the error state's retry button. */
  retry: () => void;
}

/**
 * Runs an async function, tracking loading and error state, and cancelling
 * in-flight work when its inputs change or the component unmounts.
 *
 * @param task Receives an AbortSignal; must pass it through to fetch.
 * @param deps Re-runs when these change — e.g. the selected location id.
 * @param enabled When false, the task is skipped entirely (used before a
 *   location has been chosen).
 */
export function useAsync<T>(
  task: (signal: AbortSignal) => Promise<T>,
  deps: readonly unknown[],
  enabled = true,
): AsyncState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Keeping the task in a ref means a caller passing an inline arrow function
  // (which every caller does) doesn't retrigger the effect on every render.
  const taskRef = useRef(task);
  taskRef.current = task;

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError(null);

    taskRef
      .current(controller.signal)
      .then((result) => {
        if (!active) return;
        setData(result);
        setLoading(false);
      })
      .catch((cause: unknown) => {
        // A cancelled request means its inputs changed or the component went
        // away; showing an error for it would be wrong on both counts.
        if (!active || controller.signal.aborted) return;

        setError(
          cause instanceof ApiRequestError
            ? cause.message
            : 'Something went wrong. Please try again.',
        );
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { data, loading, error, retry };
}
