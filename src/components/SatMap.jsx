import { MapContainer, TileLayer, Marker, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Free, keyless basemap from the OpenStreetMap Foundation's tile server.
// Tiles are darkened with a CSS filter (see .dark-tiles in index.css).
// Usage policy: https://operations.osmfoundation.org/policies/tiles/
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const satIcon = L.icon({
  iconUrl: `${import.meta.env.BASE_URL}sat.png`,
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  className: 'sat-icon',
});

export default function SatMap({ satellites, onSelect }) {
  return (
    <MapContainer className="map" center={[0, 0]} zoom={2} minZoom={2} worldCopyJump>
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION} maxZoom={19} className="dark-tiles" />
      {satellites.map(
        (sat) =>
          sat.position && (
            <Marker
              key={sat.id}
              position={[sat.position.latitude, sat.position.longitude]}
              icon={satIcon}
              eventHandlers={{ click: () => onSelect(sat.id) }}
            >
              <Tooltip direction="top" offset={[0, -20]}>
                {sat.name}
              </Tooltip>
            </Marker>
          ),
      )}
    </MapContainer>
  );
}
