import { parseTle } from './orbit.js';

const GP_URL = 'https://celestrak.org/NORAD/elements/gp.php';

// CelesTrak updates GP data roughly every 2 hours and rate-limits clients that
// poll more often, so cache each TLE and only refetch once it's stale.
const TTL_MS = 2 * 60 * 60 * 1000;
const cache = new Map(); // id -> { fetchedAt, promise }

/** Fetch and parse the TLE for a NORAD catalog number. Resolves to { id, name, satrec } (satrec null if not found). */
export function fetchTle(id) {
  const hit = cache.get(id);
  if (hit && Date.now() - hit.fetchedAt < TTL_MS) return hit.promise;

  const promise = fetch(`${GP_URL}?CATNR=${id}&FORMAT=TLE`)
    .then((res) => {
      if (res.status === 404) return ''; // no GP data: unknown or decayed object
      if (!res.ok) throw new Error(`CelesTrak returned ${res.status} for ${id}`);
      return res.text();
    })
    .then((text) => {
      const tle = parseTle(text);
      return { id, name: tle?.name ?? null, satrec: tle?.satrec ?? null };
    })
    .catch((err) => {
      cache.delete(id); // don't cache failures
      throw err;
    });

  cache.set(id, { fetchedAt: Date.now(), promise });
  return promise;
}

export { TTL_MS as TLE_TTL_MS };
