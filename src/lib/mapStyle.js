// Map style for OpenFreeMap's free, keyless vector tiles (OpenMapTiles schema).
// Every label prefers the English name, falling back to the Latin-script name
// and then the local name.

export const COLORS = {
  land: '#45423a',
  ice: '#5a5850',
  water: '#1d3238',
  border: '#8a8370',
  borderMinor: '#5e5a4e',
  road: '#56524a',
  graticule: 'rgba(233, 228, 212, 0.10)',
  label: '#c4bca6',
  labelStrong: '#ece5d0',
  halo: '#1e1d19',
  night: '#000814',
  sat: '#ffd23f',
  satHalo: '#ffd23f',
  satStroke: '#14130f',
  accent: '#ff5f1f',
};

const NAME_EN = ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']];

const EMPTY = { type: 'FeatureCollection', features: [] };
const geojson = (data = EMPTY) => ({ type: 'geojson', data });

function graticule(stepDeg = 30) {
  const features = [];
  for (let lon = -180; lon <= 180; lon += stepDeg) {
    features.push({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: [[lon, -85], [lon, 0], [lon, 85]] },
    });
  }
  for (let lat = -60; lat <= 60; lat += stepDeg) {
    const coords = [];
    for (let lon = -180; lon <= 180; lon += 10) coords.push([lon, lat]);
    features.push({
      type: 'Feature',
      properties: { equator: lat === 0 },
      geometry: { type: 'LineString', coordinates: coords },
    });
  }
  return { type: 'FeatureCollection', features };
}

const label = (font, size, color = COLORS.label) => ({
  layout: {
    'text-field': NAME_EN,
    'text-font': [font],
    'text-size': size,
    'text-max-width': 8,
  },
  paint: {
    'text-color': color,
    'text-halo-color': COLORS.halo,
    'text-halo-width': 1.2,
  },
});

export function buildStyle() {
  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
      graticule: geojson(graticule()),
      night: geojson(),
      footprint: geojson(),
      track: geojson(),
      sats: geojson(),
    },
    layers: [
      { id: 'land', type: 'background', paint: { 'background-color': COLORS.land } },
      {
        id: 'ice',
        type: 'fill',
        source: 'omt',
        'source-layer': 'landcover',
        filter: ['==', ['get', 'class'], 'ice'],
        paint: { 'fill-color': COLORS.ice },
      },
      {
        id: 'water',
        type: 'fill',
        source: 'omt',
        'source-layer': 'water',
        paint: { 'fill-color': COLORS.water },
      },
      {
        id: 'roads',
        type: 'line',
        source: 'omt',
        'source-layer': 'transportation',
        minzoom: 5,
        filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary']]],
        paint: { 'line-color': COLORS.road, 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.5, 10, 1.5] },
      },
      {
        id: 'border-state',
        type: 'line',
        source: 'omt',
        'source-layer': 'boundary',
        minzoom: 3,
        filter: ['all', ['==', ['get', 'admin_level'], 4], ['!=', ['coalesce', ['get', 'maritime'], 0], 1]],
        paint: { 'line-color': COLORS.borderMinor, 'line-dasharray': [2, 2], 'line-width': 0.6 },
      },
      {
        id: 'border-country',
        type: 'line',
        source: 'omt',
        'source-layer': 'boundary',
        filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['coalesce', ['get', 'maritime'], 0], 1]],
        paint: { 'line-color': COLORS.border, 'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.5, 6, 1.2] },
      },
      {
        id: 'graticule',
        type: 'line',
        source: 'graticule',
        paint: {
          'line-color': COLORS.graticule,
          'line-width': ['case', ['get', 'equator'], 1, 0.6],
        },
      },
      {
        id: 'night',
        type: 'fill',
        source: 'night',
        paint: { 'fill-color': COLORS.night, 'fill-opacity': 0.22, 'fill-antialias': false },
      },
      {
        id: 'label-ocean',
        type: 'symbol',
        source: 'omt',
        'source-layer': 'water_name',
        filter: ['==', ['get', 'class'], 'ocean'],
        ...label('Noto Sans Italic', 12, '#6f9097'),
        layout: { ...label('Noto Sans Italic', 12).layout, 'text-letter-spacing': 0.2 },
      },
      {
        id: 'label-city',
        type: 'symbol',
        source: 'omt',
        'source-layer': 'place',
        minzoom: 3,
        filter: ['==', ['get', 'class'], 'city'],
        ...label('Noto Sans Regular', ['interpolate', ['linear'], ['zoom'], 3, 10, 8, 14]),
      },
      {
        id: 'label-state',
        type: 'symbol',
        source: 'omt',
        'source-layer': 'place',
        minzoom: 4,
        maxzoom: 8,
        filter: ['==', ['get', 'class'], 'state'],
        ...label('Noto Sans Italic', 10, '#958e7b'),
      },
      {
        id: 'label-country',
        type: 'symbol',
        source: 'omt',
        'source-layer': 'place',
        filter: ['==', ['get', 'class'], 'country'],
        ...label('Noto Sans Bold', ['interpolate', ['linear'], ['zoom'], 1, 9, 5, 13], COLORS.labelStrong),
        layout: {
          ...label('Noto Sans Bold', ['interpolate', ['linear'], ['zoom'], 1, 9, 5, 13]).layout,
          'text-transform': 'uppercase',
          'text-letter-spacing': 0.12,
          'symbol-sort-key': ['coalesce', ['get', 'rank'], 99],
        },
      },
      {
        id: 'footprint',
        type: 'fill',
        source: 'footprint',
        paint: { 'fill-color': COLORS.accent, 'fill-opacity': 0.08 },
      },
      {
        id: 'footprint-edge',
        type: 'line',
        source: 'footprint',
        paint: { 'line-color': COLORS.accent, 'line-opacity': 0.5, 'line-width': 1 },
      },
      {
        id: 'track-past',
        type: 'line',
        source: 'track',
        filter: ['==', ['get', 'part'], 'past'],
        paint: { 'line-color': COLORS.accent, 'line-opacity': 0.45, 'line-width': 1.5, 'line-dasharray': [2, 2] },
      },
      {
        id: 'track-future',
        type: 'line',
        source: 'track',
        filter: ['==', ['get', 'part'], 'future'],
        paint: { 'line-color': COLORS.accent, 'line-width': 2 },
      },
      {
        // Soft glow so satellites read at a glance against any background.
        id: 'sat-glow',
        type: 'circle',
        source: 'sats',
        paint: {
          'circle-radius': ['case', ['get', 'selected'], 20, 15],
          'circle-color': ['case', ['get', 'selected'], COLORS.accent, COLORS.satHalo],
          'circle-opacity': 0.22,
          'circle-blur': 0.6,
        },
      },
      {
        id: 'sat-ring',
        type: 'circle',
        source: 'sats',
        filter: ['get', 'selected'],
        paint: {
          'circle-radius': 13,
          'circle-color': 'transparent',
          'circle-stroke-color': COLORS.accent,
          'circle-stroke-width': 2,
        },
      },
      {
        id: 'sat-dot',
        type: 'circle',
        source: 'sats',
        paint: {
          'circle-radius': ['case', ['get', 'selected'], 7, 6],
          'circle-color': ['case', ['get', 'selected'], COLORS.accent, COLORS.sat],
          'circle-stroke-color': COLORS.satStroke,
          'circle-stroke-width': 2,
        },
      },
      {
        id: 'sat-label',
        type: 'symbol',
        source: 'sats',
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 14,
          'text-letter-spacing': 0.04,
          'text-anchor': 'left',
          'text-offset': [1.3, 0],
          'text-allow-overlap': true,
          'text-ignore-placement': true,
        },
        paint: {
          'text-color': ['case', ['get', 'selected'], COLORS.accent, COLORS.sat],
          'text-halo-color': COLORS.satStroke,
          'text-halo-width': 2,
        },
      },
    ],
  };
}
