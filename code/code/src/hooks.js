// Tiny data hooks — no external deps. Swap for React Query / SWR if you prefer.
import { useState, useEffect, useCallback, useRef } from 'react';

export function useAsync(fn, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const run = useCallback(() => {
    setLoading(true); setError(null);
    fnRef.current()
      .then((d) => setData(d))
      .catch((e) => setError(e instanceof Error ? e : new Error(String(e))))
      .finally(() => setLoading(false));
  }, []);

  useEffect(run, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return { data, loading, error, reload: run };
}

// Poll a fetcher on an interval — handy for the change feed until you wire SSE.
export function usePolling(fn, ms = 15000) {
  const [data, setData] = useState(null);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  useEffect(() => {
    let active = true;
    const tick = () => fnRef.current().then((d) => active && setData(d)).catch(() => {});
    tick();
    const id = setInterval(tick, ms);
    return () => { active = false; clearInterval(id); };
  }, [ms]);
  return data;
}
