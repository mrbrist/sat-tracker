# Sat Tracker

Live satellite tracker. Pick satellites from the search box and see where they are now on a world map.

- **Map:** [Leaflet](https://leafletjs.com/) with free [OpenStreetMap](https://www.openstreetmap.org/) tiles, darkened with CSS. You don't need an API key.
- **Orbital data:** TLEs from [CelesTrak](https://celestrak.org/), cached for 2 hours. CelesTrak updates its data about that often and rate-limits clients that poll more.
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

## Structure

```
src/
  App.jsx                 layout, state, per-second position updates
  components/SatMap.jsx   Leaflet map and satellite markers
  components/SatSearch.jsx  satellite picker
  components/SatDialog.jsx  details dialog for one satellite (updates live)
  hooks/useTles.js        loads TLEs for the selected satellites
  hooks/useNow.js         clock tick
  lib/celestrak.js        CelesTrak client with a TLE cache
  lib/orbit.js            TLE parsing and SGP4 propagation
  data/sats.json          catalog used by the search box
```
