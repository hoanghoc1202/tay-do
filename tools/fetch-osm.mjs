// Fetch OpenStreetMap data (ODbL, (c) OpenStreetMap contributors) for the Can Tho area.
import fs from 'node:fs';
import path from 'node:path';
const OUT = path.resolve(process.argv[2]);
const S = 9.980, W = 105.690, N = 10.110, E = 105.840;
const bb = `${S},${W},${N},${E}`;
const EP = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const Q = {
  roads: `way["highway"](${bb});out body geom;`,
  buildings: `(way["building"](${bb});relation["building"](${bb}););out body geom;`,
  water: `(way["natural"="water"](${bb});relation["natural"="water"](${bb});way["waterway"](${bb});relation["waterway"="riverbank"](${bb});way["natural"="wetland"](${bb}););out body geom;`,
  land: `(way["landuse"](${bb});relation["landuse"](${bb});way["leisure"](${bb});relation["leisure"](${bb});way["natural"~"wood|grassland|scrub|sand|beach|tree_row|coastline"](${bb});way["place"~"island|islet"](${bb});relation["place"~"island|islet"](${bb});way["aeroway"](${bb});way["amenity"](${bb});way["man_made"](${bb});way["barrier"](${bb}););out body geom;`,
  pois: `(node["name"](${bb});node["highway"="traffic_signals"](${bb});node["amenity"](${bb});node["natural"="tree"](${bb}););out body;`,
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
for (const [k, q] of Object.entries(Q)) {
  const f = path.join(OUT, k + '.json');
  if (fs.existsSync(f) && fs.statSync(f).size > 1000) { console.log(k, 'cached'); continue; }
  let ok = false;
  for (let t = 0; t < 8 && !ok; t++) {
    const ep = EP[t % EP.length];
    try {
      const r = await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-map-fetch/1.0', 'Accept': 'application/json' }, body: 'data=' + encodeURIComponent(`[out:json][timeout:240][maxsize:536870912];${q}`), signal: AbortSignal.timeout(300000) });
      if (!r.ok) { console.log(k, ep, r.status); await sleep(6000 + t * 4000); continue; }
      const txt = await r.text();
      const j = JSON.parse(txt);
      if (!j.elements || j.remark) { console.log(k, 'remark', j.remark); if (!j.elements?.length) { await sleep(5000); continue; } }
      fs.writeFileSync(f, txt);
      console.log(k, j.elements.length, (txt.length / 1e6).toFixed(1) + 'MB', ep);
      ok = true;
    } catch (e) { console.log(k, ep, String(e).slice(0, 200)); await sleep(5000); }
  }
  if (!ok) { console.log('FAILED', k); process.exitCode = 1; }
  await sleep(3000);
}
