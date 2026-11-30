import { gstime } from 'satellite.js';

const DEG = 180 / Math.PI;
const LAT_LIMIT = 85.0511; // Web Mercator's latitude limit

/** The point on Earth where the sun is directly overhead (low-precision almanac formula). */
export function subsolarPoint(date) {
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545.0; // days since J2000
  const g = (357.529 + 0.98560028 * d) / DEG;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) / DEG;
  const e = (23.439 - 0.00000036 * d) / DEG;

  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  let lon = (ra - gstime(date)) * DEG;
  lon = ((((lon + 180) % 360) + 360) % 360) - 180;

  return { lat: dec * DEG, lon };
}

/** GeoJSON polygon covering the night side of the Earth at `date`. */
export function nightPolygon(date) {
  const sun = subsolarPoint(date);
  // Avoid dividing by zero at the equinoxes.
  const dec = (Math.abs(sun.lat) < 0.01 ? 0.01 : sun.lat) / DEG;
  const clamp = (v) => Math.max(-LAT_LIMIT, Math.min(LAT_LIMIT, v));

  const ring = [];
  for (let lon = -180; lon <= 180; lon += 2) {
    const lat = Math.atan(-Math.cos((lon - sun.lon) / DEG) / Math.tan(dec)) * DEG;
    ring.push([lon, clamp(lat)]);
  }
  // Close the polygon around whichever pole is in darkness.
  const pole = sun.lat > 0 ? -LAT_LIMIT : LAT_LIMIT;
  ring.push([180, pole], [-180, pole], ring[0]);

  return {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Polygon', coordinates: [ring] },
  };
}
