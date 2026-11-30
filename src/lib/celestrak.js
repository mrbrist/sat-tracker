import { parseTle } from './orbit.js';

const GP_URL = 'https://celestrak.org/NORAD/elements/gp.php';
const STORAGE_PREFIX = 'sat-tracker:tle:';

// CelesTrak updates GP data roughly every 2 hours and rate-limits clients that
// poll more often, so each TLE is cached (in memory and in localStorage, so
// reloads don't refetch) and only requested again once it's stale.
export const TLE_TTL_MS = 2 * 60 * 60 * 1000;
const inflight = new Map(); // id -> { fetchedAt, promise }

function toResult(id, text) {
  const tle = parseTle(text);
  return { id, name: tle?.name ?? null, satrec: tle?.satrec ?? null };
}

function readStored(id) {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_PREFIX + id));
    if (stored && Date.now() - stored.fetchedAt < TLE_TTL_MS) return stored;
  } catch {
    // Missing or corrupt entry: fall through to a network fetch.
  }
  return null;
}

function writeStored(id, text) {
  try {
    localStorage.setItem(STORAGE_PREFIX + id, JSON.stringify({ fetchedAt: Date.now(), text }));
  } catch {
    // Storage full or disabled: the in-memory cache still works.
  }
}

/** Fetch and parse the TLE for a NORAD catalog number. Resolves to { id, name, satrec } (satrec null if not found). */
export function fetchTle(id) {
  const hit = inflight.get(id);
  if (hit && Date.now() - hit.fetchedAt < TLE_TTL_MS) return hit.promise;

  const stored = readStored(id);
  if (stored) {
    const promise = Promise.resolve(toResult(id, stored.text));
    inflight.set(id, { fetchedAt: stored.fetchedAt, promise });
    return promise;
  }

  const promise = fetch(`${GP_URL}?CATNR=${id}&FORMAT=TLE`)
    .then((res) => {
      if (res.status === 404) return ''; // no GP data: unknown or decayed object
      if (!res.ok) throw new Error(`CelesTrak returned ${res.status} for ${id}`);
      return res.text();
    })
    .then((text) => {
      // CelesTrak answers unknown ids with a plain-text message, not a TLE.
      writeStored(id, parseTle(text) ? text : '');
      return toResult(id, text);
    })
    .catch((err) => {
      inflight.delete(id); // don't cache failures
      throw err;
    });

  inflight.set(id, { fetchedAt: Date.now(), promise });
  return promise;
}
