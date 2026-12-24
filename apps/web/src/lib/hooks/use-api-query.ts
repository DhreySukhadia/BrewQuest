'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '../api-client';
import { endExpiredSession } from '../session-expiry';

export interface UseApiQueryOptions {
  /** Keep showing the last result while a new key loads (e.g. the next page of a list). */
  keepPreviousData?: boolean;
}

export interface UseApiQueryResult<T> {
  /** Kept during `refetch()`, and when a refetch fails, so check it before `error`. */
  data: T | undefined;
  /** True for every request in flight, including refetches. */
  loading: boolean;
  /** An `ApiError`, a `NetworkError`, or whatever the fetcher threw. Pass it to `ErrorState`. */
  error: Error | null;
  refetch: () => void;
}

interface QueryState<T> {
  key: string | null;
  data: T | undefined;
  error: Error | null;
  loading: boolean;
}

/**
 * Loads data for a component: `useApiQuery(['coffee', id], (signal) => coffeesApi.getById(id, { signal }))`.
 *
 * It loads again whenever `key` changes, so the key must contain everything the fetcher uses.
 * Pass a `null` key to load nothing yet. A newer request or an unmount cancels the current one,
 * and a late answer is ignored even if the fetcher does not use the signal.
 *
 * On a 401 it stays in `loading` while `endExpiredSession` moves the user to `/login`, and
 * reports the error only when that could not be done.
 */
export function useApiQuery<T>(
  key: readonly unknown[] | null,
  fetcher: (signal: AbortSignal) => Promise<T>,
  { keepPreviousData = false }: UseApiQueryOptions = {},
): UseApiQueryResult<T> {
  const queryKey = key && JSON.stringify(key);
  const [state, setState] = useState<QueryState<T>>({
    key: null,
    data: undefined,
    error: null,
    loading: false,
  });
  const [attempt, setAttempt] = useState(0);

  const latestFetcher = useRef(fetcher);
  useEffect(() => {
    latestFetcher.current = fetcher;
  });

  useEffect(() => {
    if (queryKey === null) return;
    const controller = new AbortController();
    const { signal } = controller;

    setState((previous) =>
      previous.key === queryKey ? { ...previous, loading: true, error: null } : previous,
    );

    const load = async () => {
      try {
        const data = await latestFetcher.current(signal);
        if (!signal.aborted) setState({ key: queryKey, data, error: null, loading: false });
      } catch (cause) {
        if (signal.aborted) return;
        if (cause instanceof ApiError && cause.status === 401 && (await endExpiredSession())) {
          return;
        }
        if (signal.aborted) return;
        const error = cause instanceof Error ? cause : new Error(String(cause));
        setState((previous) => ({
          key: queryKey,
          data: previous.key === queryKey ? previous.data : undefined,
          error,
          loading: false,
        }));
      }
    };
    void load();

    return () => controller.abort();
  }, [queryKey, attempt]);

  const refetch = useCallback(() => setAttempt((count) => count + 1), []);

  // Until the effect above has run for a new key, `state` still describes the previous one.
  const isCurrent = state.key === queryKey;
  const showData = queryKey !== null && (isCurrent || keepPreviousData);
  return {
    data: showData ? state.data : undefined,
    error: queryKey !== null && isCurrent ? state.error : null,
    loading: queryKey !== null && (!isCurrent || state.loading),
    refetch,
  };
}
