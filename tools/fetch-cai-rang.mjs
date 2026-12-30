// Public OpenStreetMap geometry (ODbL); no imagery or other media is downloaded.
import fs from 'node:fs';
import path from 'node:path';

const out = path.resolve(process.argv[2] || 'osm-raw/cai-rang');
fs.mkdirSync(out, { recursive: true });
const bbox = [9.950, 105.720, 10.045, 105.850], bb = bbox.join(',');
const endpoints = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const queries = {
  boundaries: 'relation(id:10136993,10136998);out body geom;',
  landmarks: `nwr[name~"Chợ nổi|Cai Rang",i](${bb});out body center;`,
  shore: `(way[man_made~"^(pier|quay)$"](${bb});way[waterway=dock](${bb}););out body geom;`,
  roads: `way[highway](${bb});out body geom;`,
  buildings: `(way[building](${bb});relation[building](${bb}););out body geom;`,
  water: `(way[natural=water](${bb});relation[natural=water](${bb});way[waterway](${bb});relation[waterway=riverbank](${bb}););out body geom;`,
  land: `(way[landuse](${bb});relation[landuse](${bb});way[leisure](${bb});relation[leisure](${bb});way[natural~"wood|grassland|scrub|sand"](${bb});way[amenity](${bb}););out body geom;`,
  pois: `(nwr[name][amenity](${bb});nwr[name][tourism](${bb});nwr[name][shop=mall](${bb});nwr[name][place](${bb});nwr[name][leisure](${bb}););out body center;`
};
const sources = {};
for (const [key, body] of Object.entries(queries)) {
  const optional = key === 'landmarks' || key === 'shore';
  const file = path.join(out, key + '.json');
  if (fs.existsSync(file)) {
    const cached = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (Array.isArray(cached.elements) && (optional || cached.elements.length) && !cached.remark) {
      sources[key] = { count: cached.elements.length, timestamp: cached.osm3s?.timestamp_osm_base };
      console.log(key, 'cached', cached.elements.length);
      continue;
    }
  }
  let data;
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json', 'User-Agent': 'TayDo-Map/1.0' },
        body: 'data=' + encodeURIComponent(`[out:json][timeout:150][maxsize:268435456];${body}`),
        signal: AbortSignal.timeout(180000)
      });
      if (!response.ok) throw Error('HTTP ' + response.status);
      data = await response.json();
      if (!Array.isArray(data.elements) || (!optional && !data.elements.length) || data.remark) throw Error(data.remark || 'Empty response');
      fs.writeFileSync(file, JSON.stringify(data));
      sources[key] = { endpoint, timestamp: data.osm3s?.timestamp_osm_base, count: data.elements.length };
      console.log(key, data.elements.length, sources[key].timestamp);
      break;
    } catch (error) { data = null; console.log(key, endpoint, error.message); }
  }
  if (!data) throw Error('Could not fetch a complete ' + key + ' layer; existing game data was not changed.');
}
fs.writeFileSync(path.join(out, 'sources.json'), JSON.stringify({
  license: 'ODbL-1.0', credit: '© OpenStreetMap contributors',
  bbox, boundaries: [10136993, 10136998], fetchedAt: new Date().toISOString(), sources
}, null, 2));
