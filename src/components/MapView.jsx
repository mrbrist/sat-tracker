import { useEffect, useRef, useState } from 'react';
import { Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';

import { buildStyle } from '../lib/mapStyle.js';
import { getFootprint, getGroundTrack } from '../lib/orbit.js';
import { nightPolygon } from '../lib/sun.js';

// MapLibre locates its worker relative to its own file, which breaks once
// bundled. Ship the (self-contained) worker as an asset and point at it.
setWorkerUrl(workerUrl);

const fc = (features) => ({ type: 'FeatureCollection', features });
const line = (coordinates, properties) => ({
  type: 'Feature',
  properties,
  geometry: { type: 'LineString', coordinates },
});

/**
 * MapLibre map. Satellites, the selected ground track/footprint and the
 * day/night shading are GeoJSON sources updated in place every tick.
 */
export default function MapView({ satellites, selectedId, onSelect, follow, onFollowChange, projection, now, inset }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const [ready, setReady] = useState(false);

  // Latest callbacks, so map event handlers registered once never go stale.
  const handlers = useRef({ onSelect, onFollowChange });
  handlers.current = { onSelect, onFollowChange };

  useEffect(() => {
    const map = new MapLibreMap({
      container: containerRef.current,
      style: buildStyle(),
      center: [0, 20],
      zoom: 1.4,
      minZoom: 0.8,
      maxZoom: 12,
      attributionControl: { compact: true },
      renderWorldCopies: true,
    });
    mapRef.current = map;

    map.on('load', () => setReady(true));
    // The glow doubles as a generous click target.
    for (const layer of ['sat-glow', 'sat-label']) {
      map.on('click', layer, (e) => handlers.current.onSelect(e.features[0].properties.id));
      map.on('mouseenter', layer, () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', layer, () => (map.getCanvas().style.cursor = ''));
    }
    // Panning by hand means the user wants to look elsewhere: stop following.
    map.on('dragstart', () => handlers.current.onFollowChange(false));

    return () => {
      map.remove();
      mapRef.current = null;
      setReady(false);
    };
  }, []);

  // Keep the visual centre in the part of the map the panel doesn't cover.
  useEffect(() => {
    if (ready) mapRef.current.setPadding({ top: 0, right: 0, left: inset.left, bottom: inset.bottom });
  }, [ready, inset.left, inset.bottom]);

  useEffect(() => {
    if (ready) mapRef.current.setProjection({ type: projection });
  }, [ready, projection]);

  // Day/night shading only needs to move once a minute.
  const minute = Math.floor(now.getTime() / 60000);
  useEffect(() => {
    if (ready) mapRef.current.getSource('night').setData(nightPolygon(new Date(minute * 60000)));
  }, [ready, minute]);

  const selected = satellites.find((s) => s.id === selectedId && s.position);

  useEffect(() => {
    if (!ready) return;
    const map = mapRef.current;

    map.getSource('sats').setData(
      fc(
        satellites
          .filter((s) => s.position)
          .map((s) => ({
            type: 'Feature',
            properties: { id: s.id, name: s.shortName, selected: s.id === selectedId },
            geometry: { type: 'Point', coordinates: [s.position.longitude, s.position.latitude] },
          })),
      ),
    );

    if (selected) {
      const { past, future } = getGroundTrack(selected.satrec, now, selected.position);
      const ring = getFootprint(selected.position);
      map.getSource('track').setData(fc([line(past, { part: 'past' }), line(future, { part: 'future' })]));
      map
        .getSource('footprint')
        .setData(fc(ring ? [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }] : []));
    } else {
      map.getSource('track').setData(fc([]));
      map.getSource('footprint').setData(fc([]));
    }
  }, [ready, satellites, selectedId, selected, now]);

  // Fly to a satellite when it's selected, then keep it centred while following.
  const lastFlown = useRef(null);
  useEffect(() => {
    if (!ready || !selected) {
      lastFlown.current = null;
      return;
    }
    const map = mapRef.current;
    const center = [selected.position.longitude, selected.position.latitude];
    if (lastFlown.current !== selected.id) {
      lastFlown.current = selected.id;
      map.flyTo({ center, zoom: Math.max(map.getZoom(), 2.5), duration: 1200, essential: true });
    } else if (follow && !map.isMoving()) {
      map.easeTo({ center, duration: 900, easing: (t) => t });
    }
  }, [ready, selected, follow]);

  return <div ref={containerRef} className="map" />;
}
