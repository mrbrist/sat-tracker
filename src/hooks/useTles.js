import { useEffect, useState } from 'react';
import { fetchTle, TLE_TTL_MS } from '../lib/celestrak.js';

/**
 * Load TLEs for the given NORAD ids. Each one appears as soon as it arrives,
 * and all are refreshed when the cache goes stale.
 */
export function useTles(ids) {
  const [byId, setById] = useState({}); // id -> { id, name, satrec }
  const [failed, setFailed] = useState([]); // ids that errored
  const [refresh, setRefresh] = useState(0);
  const key = ids.join(',');

  useEffect(() => {
    const t = setInterval(() => setRefresh((n) => n + 1), TLE_TTL_MS);
    return () => clearInterval(t);
  }, []);

  // Retry failed fetches every minute until they succeed.
  const hasFailures = failed.some((id) => ids.includes(id));
  useEffect(() => {
    if (!hasFailures) return;
    const t = setInterval(() => setRefresh((n) => n + 1), 60 * 1000);
    return () => clearInterval(t);
  }, [hasFailures]);

  useEffect(() => {
    let cancelled = false;
    for (const id of ids) {
      fetchTle(id)
        .then((tle) => {
          if (cancelled) return;
          setById((prev) => ({ ...prev, [id]: tle }));
          setFailed((prev) => prev.filter((f) => f !== id));
        })
        .catch(() => {
          if (!cancelled) setFailed((prev) => (prev.includes(id) ? prev : [...prev, id]));
        });
    }
    return () => {
      cancelled = true;
    };
    // `key` stands in for `ids` so a new array with the same ids doesn't refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, refresh]);

  return {
    tles: ids.map((id) => byId[id]).filter(Boolean),
    loadingIds: ids.filter((id) => !byId[id] && !failed.includes(id)),
    failedIds: failed.filter((id) => ids.includes(id)),
  };
}
