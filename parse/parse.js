// Regenerates src/data/sats.json (the search list) from a CelesTrak GP JSON dump.
// Usage: download https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=json
// to parse/satlist.json, then run `npm run parse`.
import fs from 'node:fs';

const data = JSON.parse(fs.readFileSync('./parse/satlist.json', 'utf-8'));
const sats = data.map((sat) => ({ label: sat.OBJECT_NAME, id: sat.NORAD_CAT_ID }));

fs.writeFileSync('./src/data/sats.json', JSON.stringify(sats), 'utf-8');
console.log(`Wrote ${sats.length} satellites to src/data/sats.json`);
