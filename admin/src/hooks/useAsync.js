import { useCallback, useEffect, useRef, useState } from 'react';

// Runs an async loader on mount (and on demand) and tracks loading/error state.
// Optional `intervalMs` re-fetches quietly in the background.
// A new loader identity (e.g. a changed filter) triggers a fresh load.
export function useAsync(loader, { intervalMs } = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      setData(await loaderRef.current());
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    if (!intervalMs) return undefined;
    const timer = setInterval(() => load({ silent: true }), intervalMs);
    return () => clearInterval(timer);
  }, [load, loader, intervalMs]);

  return { data, error, loading, reload: load };
}
