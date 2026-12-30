import fs from 'node:fs';
const D = process.argv[2];
const L = k => JSON.parse(fs.readFileSync(`${D}/${k}.json`, 'utf8')).elements;
const M = 110574, C = 109618, la0 = 10.0335, lo0 = 105.7880;
const P = (la, lo) => [Math.round((lo - lo0) * C), Math.round((la0 - la) * M)];
const cen = e => { if (e.lat) return P(e.lat, e.lon); const g = e.geometry || e.members?.flatMap(m => m.geometry || []).filter(Boolean) || []; if (!g.length) return [0, 0]; let a = 0, b = 0, n = 0; for (const q of g) if (q) { a += q.lat; b += q.lon; n++; } return P(a / n, b / n); };
const re = new RegExp(process.argv[3], 'i');
for (const k of ['roads', 'buildings', 'water', 'land', 'pois']) for (const e of L(k)) {
  const t = e.tags || {}; const s = [t.name, t['name:en'], t['name:vi'], t.alt_name].filter(Boolean).join(' / ');
  if (s && re.test(s)) console.log(k, e.type[0] + e.id, cen(e).join(','), '|', s, '|', Object.entries(t).filter(([q]) => /^(highway|building|building:levels|height|amenity|tourism|historic|leisure|landuse|natural|water|waterway|place|bridge|layer|lanes|oneway|religion|denomination|width|aeroway|shop|bridge:structure)$/.test(q)).map(x => x.join('=')).join(','));
}
