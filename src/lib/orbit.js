import * as satellite from 'satellite.js';

/** Parse a CelesTrak 3-line TLE response into { name, satrec }, or null if empty/invalid. */
export function parseTle(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 3 || !lines[1].startsWith('1 ') || !lines[2].startsWith('2 ')) {
    return null;
  }
  return { name: lines[0], satrec: satellite.twoline2satrec(lines[1], lines[2]) };
}

/**
 * Propagate a satellite to `date` and return its geodetic position.
 * Returns null if SGP4 fails (e.g. the object has decayed).
 */
export function getPosition(satrec, date = new Date()) {
  const pv = satellite.propagate(satrec, date);
  if (!pv || !pv.position || !pv.velocity) return null;

  const gd = satellite.eciToGeodetic(pv.position, satellite.gstime(date));
  const { x, y, z } = pv.velocity;

  return {
    latitude: satellite.degreesLat(gd.latitude),
    longitude: satellite.degreesLong(gd.longitude),
    altitude: gd.height, // km
    speed: Math.hypot(x, y, z), // km/s (inertial)
  };
}
