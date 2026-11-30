# Sat Tracker

Live satellite tracker. Pick satellites from the search box and see where they are now on a world map.

- **Map:** [MapLibre GL](https://maplibre.org/) with free vector tiles from [OpenFreeMap](https://openfreemap.org/) (OpenStreetMap data). You don't need an API key. The style lives in `src/lib/mapStyle.js`, and every label uses the English name where one exists.
- **Orbital data:** TLEs from [CelesTrak](https://celestrak.org/), cached for 2 hours in memory and localStorage. CelesTrak updates its data about that often and rate-limits clients that poll more.
- **Propagation:** [satellite.js](https://github.com/shashwatak/satellite-js) (SGP4) runs in the browser and updates positions every second.

## Scripts

```sh
npm install
npm run dev       # start the dev server
npm run build     # build for production into dist/
npm run preview   # serve the production build
npm run deploy    # build and publish dist/ to GitHub Pages
npm run parse     # regenerate src/data/sats.json from parse/satlist.json
```

To refresh the search list, download
`https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=json` to `parse/satlist.json` and then run `npm run parse`.

## Using it

- Search by name or NORAD ID (press `/` to jump to the search box), or add a suggested satellite.
- Click a satellite on the map or in the list to select it. The map flies to it, shows its ground track (dashed: the last half orbit; solid: the next full orbit) and the area of Earth that can see it, and keeps following it until you drag the map.
- Press `Esc` to deselect. Use **Flat / Globe** to switch projections.
- Your tracked satellites and chosen projection are saved in the browser.

## Structure

```
src/
  App.jsx                    layout, state, per-second position updates
  components/MapView.jsx     MapLibre map: satellites, ground track, footprint, day/night
  components/SearchBox.jsx   type-ahead search with keyboard navigation
  components/SatList.jsx     tracked list with live readouts and orbit details
  hooks/useTles.js           loads TLEs for the tracked satellites
  hooks/useNow.js            clock tick
  hooks/useStoredState.js    useState backed by localStorage
  hooks/useMediaQuery.js     responsive layout switch
  lib/celestrak.js           CelesTrak client with a TLE cache
  lib/orbit.js               SGP4 propagation, ground track, footprint, orbit info
  lib/sun.js                 subsolar point and the night-side polygon
  lib/catalog.js             search over the catalog, friendly names, suggestions
  lib/mapStyle.js            map style (colours, layers, English labels)
  data/sats.json             catalog used by the search box
```
