import { useEffect, useState, type DependencyList } from 'react';

interface QueryState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

// Runs an async loader whenever the dependencies change.
// State is updated only inside the promise callbacks, never synchronously in the effect body.
// Stale responses are ignored, so a slow earlier request cannot overwrite a newer one.
export function useQuery<T>(
  loader: () => Promise<T>,
  deps: DependencyList,
  onError?: (message: string) => void
): QueryState<T> & { reload: () => void } {
  const [state, setState] = useState<QueryState<T>>({ data: null, error: null, loading: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;

    loader()
      .then((data) => {
        if (active) setState({ data, error: null, loading: false });
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
        if (active) {
          setState({ data: null, error: message, loading: false });
          onError?.(message);
        }
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  // Callers that reset state before reloading should do it in their event handlers.
  return { ...state, reload: () => setVersion((v) => v + 1) };
}