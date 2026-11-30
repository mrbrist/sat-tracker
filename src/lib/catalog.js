import catalog from '../data/sats.json';

// Friendly names for well-known objects whose catalog names are cryptic.
const ALIASES = {
  25544: 'ISS',
  20580: 'Hubble',
  48274: 'Tiangong',
};

export const QUICK_PICKS = [25544, 20580, 48274, 33591, 49260, 41866];

const entries = catalog.map((s) => ({
  id: s.id,
  label: s.label,
  alias: ALIASES[s.id] ?? null,
  haystack: `${ALIASES[s.id] ?? ''} ${s.label}`.toLowerCase(),
}));
const byId = new Map(entries.map((e) => [e.id, e]));

export function lookup(id) {
  return byId.get(id) ?? { id, label: `#${id}`, alias: null };
}

/** Short display name: alias if there is one, otherwise the catalog/TLE name. */
export function displayName(id, fallback) {
  return ALIASES[id] ?? fallback ?? lookup(id).label;
}

/** Search by name, alias or NORAD id. Prefix matches rank above substring matches. */
export function search(query, limit = 30) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  if (/^\d+$/.test(q)) {
    return entries.filter((e) => String(e.id).startsWith(q)).slice(0, limit);
  }
  const prefix = [];
  const rest = [];
  for (const e of entries) {
    const i = e.haystack.indexOf(q);
    if (i === -1) continue;
    const isPrefix = i === 0 || e.haystack[i - 1] === ' ' || e.haystack[i - 1] === '(';
    (isPrefix ? prefix : rest).push(e);
    if (prefix.length >= limit) break;
  }
  return [...prefix, ...rest].slice(0, limit);
}
