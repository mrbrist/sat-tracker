import * as satellite from 'satellite.js';

const MU = 398600.4418; // Earth's gravitational parameter, km^3/s^2
const EARTH_RADIUS = 6378.137; // km
const DEG = 180 / Math.PI;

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

/** Static orbital elements derived from the TLE. */
export function getOrbitInfo(satrec) {
  const n = satrec.no / 60; // mean motion, rad/s
  const a = Math.cbrt(MU / (n * n)); // semi-major axis, km
  return {
    periodMin: (2 * Math.PI) / satrec.no,
    inclination: satrec.inclo * DEG,
    eccentricity: satrec.ecco,
    apogee: a * (1 + satrec.ecco) - EARTH_RADIUS,
    perigee: a * (1 - satrec.ecco) - EARTH_RADIUS,
    epoch: new Date((satrec.jdsatepoch - 2440587.5) * 86400000),
  };
}

/** Shift each longitude by ±360 so consecutive points never jump across the antimeridian. */
function unwrap(points, refLon) {
  let prev = refLon;
  return points.map(([lon, lat]) => {
    let l = lon;
    while (l - prev > 180) l -= 360;
    while (l - prev < -180) l += 360;
    prev = l;
    return [l, lat];
  });
}

/**
 * Ground track around `date`: the past half orbit and the next full orbit, as
 * continuous (unwrapped) [lon, lat] lines so the map draws them without seams.
 */
export function getGroundTrack(satrec, date, current) {
  const periodMs = ((2 * Math.PI) / satrec.no) * 60000;
  const step = periodMs / 180;
  const sample = (from, to) => {
    const pts = [];
    for (let t = from; from < to ? t <= to : t >= to; t += from < to ? step : -step) {
      const p = getPosition(satrec, new Date(date.getTime() + t));
      if (p) pts.push([p.longitude, p.latitude]);
    }
    return unwrap(pts, current.longitude);
  };
  return {
    past: sample(0, -periodMs / 2).reverse(),
    future: sample(0, periodMs),
  };
}

/**
 * Ground footprint: the area of Earth that can see the satellite above the horizon.
 * Returns a closed [lon, lat] ring, or null when it would wrap a pole (high orbits).
 */
export function getFootprint({ latitude, longitude, altitude }) {
  const rho = Math.acos(EARTH_RADIUS / (EARTH_RADIUS + altitude)); // angular radius
  if (Math.abs(latitude) + rho * DEG > 89) return null;

  const lat1 = latitude / DEG;
  const lon1 = longitude / DEG;
  const ring = [];
  for (let b = 0; b <= 360; b += 5) {
    const brg = b / DEG;
    const lat2 = Math.asin(
      Math.sin(lat1) * Math.cos(rho) + Math.cos(lat1) * Math.sin(rho) * Math.cos(brg),
    );
    const lon2 =
      lon1 +
      Math.atan2(
        Math.sin(brg) * Math.sin(rho) * Math.cos(lat1),
        Math.cos(rho) - Math.sin(lat1) * Math.sin(lat2),
      );
    ring.push([lon2 * DEG, lat2 * DEG]);
  }
  return unwrap(ring, longitude);
}
