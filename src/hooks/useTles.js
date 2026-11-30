import { useEffect, useState } from 'react';
import { fetchTle, TLE_TTL_MS } from '../lib/celestrak.js';

/** Load TLEs for the given NORAD ids, refreshing when they go stale. */
export function useTles(ids) {
  const [tles, setTles] = useState([]);
  const [error, setError] = useState(null);
  const key = ids.join(',');

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const results = await Promise.allSettled(ids.map(fetchTle));
      if (cancelled) return;
      setTles(results.filter((r) => r.status === 'fulfilled').map((r) => r.value));
      const failed = results.filter((r) => r.status === 'rejected');
      setError(failed.length ? `Failed to load ${failed.length} satellite(s) from CelesTrak` : null);
    };

    load();
    const interval = setInterval(load, TLE_TTL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };

  }, [key]);

  return { tles, error };
}
