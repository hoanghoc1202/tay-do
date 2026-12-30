// Turns raw OpenStreetMap data into the compact city file used by the game.
// Map data (c) OpenStreetMap contributors, ODbL.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
import { area2, len, segDist, simplify, simplifyRing, obb, pip, pipMulti, bbox, Grid, clipRect, hash } from './lib/geo.mjs';
import { Raster } from './lib/raster.mjs';
const RAW = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]);
const LA0 = 10.0335, LO0 = 105.7880, MX = 109618, MZ = 110574;
const T = 128, NX = 128, NZ = 112, X0 = -10752, Z0 = -8448, X1 = X0 + NX * T, Z1 = Z0 + NZ * T;
const L = k => JSON.parse(fs.readFileSync(path.join(RAW, k + '.json'), 'utf8')).elements;
const P = g => [(g.lon - LO0) * MX, (LA0 - g.lat) * MZ];
const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
const inW = (p, m = 0) => p[0] > X0 - m && p[0] < X1 + m && p[1] > Z0 - m && p[1] < Z1 + m;

/* ---------- roads ---------- */
const CLS = { motorway: 0, trunk: 1, primary: 2, secondary: 3, tertiary: 4, unclassified: 5, residential: 6, living_street: 6, service: 8, pedestrian: 9, footway: 10, path: 10, cycleway: 10, steps: 10, track: 11 };
const names = ['']; const nameIx = new Map([['', 0]]); const nid = s => { if (!nameIx.has(s)) { nameIx.set(s, names.length); names.push(s); } return nameIx.get(s); };
const plazas = [];
const ways = [];
for (const w of L('roads')) {
  const t = w.tags; let h = t.highway; if (!w.geometry || w.geometry.length < 2) continue;
  const link = h.endsWith('_link'); if (link) h = h.replace('_link', ''); if (!(h in CLS)) continue;
  if (t.area === 'yes') { plazas.push(w.geometry.map(P)); continue; }
  if (h === 'footway' && (t.footway === 'sidewalk' || t.footway === 'crossing')) continue;
  if (t.tunnel === 'yes' && h === 'path') continue;
  let cls = CLS[h]; const nm = (t.name || '').trim(); const alley = /^(h[ẻẽèe]m|kiệt)/i.test(nm);
  if (cls === 6 && (alley || !nm)) cls = 7; if (cls === 8 && nm && !alley) cls = 6;
  const lanes = parseInt(t.lanes) || 0, ow = t.oneway === 'yes' || t.oneway === '-1' || h === 'motorway' || t.junction === 'roundabout' ? 1 : 0;
  let W;
  if (link) W = 6.5; else if (cls === 0) W = 11; else if (cls === 1) W = lanes ? lanes * 3.5 + 1.5 : ow ? 9.5 : 13; else if (cls === 2) W = ow ? 9 : lanes >= 4 ? 15 : 12; else if (cls === 3) W = ow ? 8.5 : lanes >= 4 ? 15 : 11;
  else if (cls === 4) W = ow ? 7.5 : 9; else if (cls === 5) W = 6; else if (cls === 6) W = 6.6; else if (cls === 7) W = 3.4; else if (cls === 8) W = 3.8; else if (cls === 9) W = 6; else if (cls === 10) W = 2.2; else W = 2.6;
  if (t.width && parseFloat(t.width) > 2) W = Math.min(26, parseFloat(t.width)) * (cls < 5 ? .8 : 1);
  let g = w.geometry.map(P), nd = w.nodes.slice(); if (t.oneway === '-1') { g.reverse(); nd.reverse(); }
  ways.push({ id: w.id, cls, name: nm, W, ow, link, lanes: lanes || (cls < 4 ? (ow ? 2 : 2) : ow ? 1 : 2), br: !!t.bridge && t.bridge !== 'no', g, nd, rb: t.junction === 'roundabout', surf: t.surface || '' });
}
log('ways', ways.length);
const use = new Map(); for (const w of ways) w.nd.forEach((n, i) => use.set(n, (use.get(n) || 0) + (i === 0 || i === w.nd.length - 1 ? 1 : 2)));
const nodeIx = new Map(), nodes = []; const node = (n, p) => { if (!nodeIx.has(n)) { nodeIx.set(n, nodes.length); nodes.push({ x: p[0], z: p[1], e: [] }); } return nodeIx.get(n); };
let edges = [];
for (const w of ways) {
  let s = 0; for (let i = 1; i < w.nd.length; i++) if (i === w.nd.length - 1 || use.get(w.nd[i]) > 2) {
    let pts = w.g.slice(s, i + 1); const a = w.nd[s], b = w.nd[i]; s = i;
    if (!pts.some(p => inW(p))) continue; if (len(pts) < .4) continue;
    pts = simplify(pts, .22); edges.push({ a: node(a, pts[0]), b: node(b, pts[pts.length - 1]), pts, w, cls: w.cls, name: w.name, hw: w.W / 2, ow: w.ow, lanes: w.lanes, br: w.br, link: w.link, rb: w.rb });
  }
}
// Drop sidewalks mapped as separate footways alongside a road (we build our own).
const segGrid = new Grid(32); const addSegs = (g, e) => { for (let i = 1; i < e.pts.length; i++) { const a = e.pts[i - 1], b = e.pts[i]; g.add(Math.min(a[0], b[0]) - 8, Math.min(a[1], b[1]) - 8, Math.max(a[0], b[0]) + 8, Math.max(a[1], b[1]) + 8, { e, i, a, b }); } };
for (const e of edges) if (e.cls < 9) addSegs(segGrid, e);
const roadGap = (x, z, r, f) => { let m = r; segGrid.query(x - r, z - r, x + r, z + r, s => { if (f && !f(s.e)) return; const d = segDist(x, z, s.a[0], s.a[1], s.b[0], s.b[1]) - s.e.hw; if (d < m) m = d; }); return m; };
const walk = (pts, st, cb) => { let acc = 0, L0 = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue; const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; while (acc <= l) { if (cb(a[0] + ux * acc, a[1] + uz * acc, ux, uz, L0 + acc) === false) return; acc += st; } acc -= l; L0 += l; } };
{ const n0 = edges.length; edges = edges.filter(e => { if (e.cls !== 10 || e.br) return true; let n = 0, k = 0; walk(e.pts, 3, (x, z) => { n++; if (roadGap(x, z, 7) < 6) k++; }); return k / n < .7; }); log('edges', n0, '->', edges.length); }
edges.forEach((e, i) => { e.i = i; e.L = len(e.pts); nodes[e.a].e.push(e); nodes[e.b].e.push(e); });

/* ---------- areas from land data ---------- */
const land = L('land'), polyOf = e => { if (e.type === 'way') { const g = (e.geometry || []).map(P); return g.length > 3 ? [g] : null; } return assemble((e.members || []).filter(m => m.geometry).map(m => m.geometry.filter(Boolean).map(P))); };
function assemble(left) {
  const same = (a, b) => Math.abs(a[0] - b[0]) < .05 && Math.abs(a[1] - b[1]) < .05, rings = []; left = left.filter(w => w.length > 1).map(w => w.slice());
  while (left.length) { let r = left.pop(), go = true; while (!same(r[0], r[r.length - 1]) && go) { go = false; for (let i = 0; i < left.length; i++) { const w = left[i], e = r[r.length - 1], s = r[0]; if (same(w[0], e)) r = r.concat(w.slice(1)); else if (same(w[w.length - 1], e)) r = r.concat(w.slice().reverse().slice(1)); else if (same(w[w.length - 1], s)) r = w.concat(r.slice(1)); else if (same(w[0], s)) r = w.slice().reverse().concat(r.slice(1)); else continue; left.splice(i, 1); go = true; break; } } if (r.length > 3) rings.push(r); }
  return rings;
}

/* ---------- water ---------- */
const water = [], canals = [];
for (const e of L('water')) {
  const t = e.tags || {}; if (t.tunnel === 'culvert' || t.tunnel === 'yes') continue;
  if (t.natural === 'water' || t.waterway === 'riverbank') { if (t.amenity === 'fountain') continue; let r = polyOf(e); if (!r) continue; r = r.map(q => clipRect(simplifyRing(q.slice(0, -1), .35), X0 - 400, Z0 - 400, X1 + 400, Z1 + 400)).filter(q => q.length > 2 && Math.abs(area2(q)) > 20); if (r.length) water.push({ r, bb: bbox(r.flat()), name: t.name || '' }); }
}
for (const e of land) if (e.tags.natural === 'water' && e.tags.amenity !== 'fountain') { let r = polyOf(e); if (r) { r = r.map(q => clipRect(simplifyRing(q.slice(0, -1), .35), X0 - 400, Z0 - 400, X1 + 400, Z1 + 400)).filter(q => q.length > 2); if (r.length) water.push({ r, bb: bbox(r.flat()), name: '' }); } }
const wGrid = new Grid(128); for (const w of water) wGrid.add(...w.bb, w);
const inWater = (x, z) => wGrid.query(x, z, x, z, w => pipMulti(x, z, w.r));
for (const e of L('water')) {
  const t = e.tags || {}; if (e.type !== 'way' || !t.waterway || t.natural || t.tunnel === 'culvert' || t.tunnel === 'yes' || ['riverbank', 'boatyard', 'dam', 'weir', 'lock_gate'].includes(t.waterway)) continue;
  let W = { river: 15, canal: 9, stream: 7, drain: 3.4, ditch: 2.4 }[t.waterway]; if (!W) continue; if (t.width) W = parseFloat(t.width) || W;
  const p = simplify(e.geometry.map(P), .4); let run = []; const flush = () => { if (run.length > 1 && len(run) > 6) canals.push({ p: simplify(run, .4), hw: W / 2 }); run = []; };
  const fine = []; walk(p, 6, (x, z) => { fine.push([x, z]); }); fine.push(p[p.length - 1]); for (const q of fine) { if (!inW(q, 60) || (inWater(q[0], q[1]) && fine.length > 3)) { if (run.length) { run.push(q); flush(); } } else run.push(q); } flush();
}
const cGrid = new Grid(64); for (const c of canals) for (let i = 1; i < c.p.length; i++) { const a = c.p[i - 1], b = c.p[i]; cGrid.add(Math.min(a[0], b[0]) - 10, Math.min(a[1], b[1]) - 10, Math.max(a[0], b[0]) + 10, Math.max(a[1], b[1]) + 10, { a, b, hw: c.hw }); }
const waterGap = (x, z, r) => { // signed distance to water, positive on land, clamped to r
  let m = r, ins = false; wGrid.query(x - r, z - r, x + r, z + r, w => { if (pipMulti(x, z, w.r)) ins = true; for (const q of w.r) for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const a = q[j], b = q[i]; if (Math.min(a[0], b[0]) > x + r || Math.max(a[0], b[0]) < x - r || Math.min(a[1], b[1]) > z + r || Math.max(a[1], b[1]) < z - r) continue; const d = segDist(x, z, a[0], a[1], b[0], b[1]); if (d < m) m = d; } });
  if (ins) return -m; cGrid.query(x - r, z - r, x + r, z + r, s => { const d = segDist(x, z, s.a[0], s.a[1], s.b[0], s.b[1]) - s.hw; if (d < m) m = d; }); return m; };
log('water polys', water.length, 'canal lines', canals.length);

/* ---------- bridge heights ---------- */
const BR = { 'Cầu Cần Thơ': [41, .0425], 'Quang Trung': [11, .045], 'Cầu Hưng Lợi': [11.5, .045], 'Cầu Trần Hoàng Na': [12, .045], 'Cầu Cái Răng': [10.5, .045], 'Cầu Ninh Kiều': [8.2, .055], 'Cầu Cái Khế': [4.6, .05], 'Cầu Nhị Kiều': [4.6, .05] };
const SL = c => c <= 1 ? .045 : c <= 3 ? .05 : c === 4 ? .06 : c === 10 ? .12 : .085;
let FB = null; // the Ninh Kieu footbridge, modelled by hand
for (const e of edges) if (e.br && e.cls === 10) { const m = e.pts[e.pts.length >> 1]; if (Math.hypot(m[0] - 355, m[1] + 391) < 60) { FB = e; e.custom = 1; e.hw = 3.6; e.cls = 9; } }
const seen = new Set(), H = new Float64Array(nodes.length).fill(0), comps = [];
for (const e0 of edges) if (e0.br && !seen.has(e0)) {
  const comp = [], st = [e0]; seen.add(e0); while (st.length) { const e = st.pop(); comp.push(e); for (const n of [e.a, e.b]) for (const f of nodes[n].e) if (f.br && !seen.has(f) && (f.name === e0.name || f.cls === e0.cls)) { seen.add(f); st.push(f); } }
  const Lc = comp.reduce((s, e) => s + e.L, 0), nm = comp.map(e => e.name).find(n => BR[n]) || comp[0].name, sl = BR[nm] ? BR[nm][1] : SL(comp[0].cls);
  let top = BR[nm] ? BR[nm][0] : Math.min(8, 1.9 + Lc * .03); if (comp[0].cls >= 10) top = Math.min(top, 3); if (comp[0].custom) top = 5.4;
  const N = new Set(comp.flatMap(e => [e.a, e.b])), ends = [...N].filter(n => nodes[n].e.some(f => !comp.includes(f)) || nodes[n].e.length === 1);
  const dist = new Map(); const pq = ends.map(n => [0, n]); while (pq.length) { pq.sort((a, b) => b[0] - a[0]); const [d, n] = pq.pop(); if (dist.has(n)) continue; dist.set(n, d); for (const f of nodes[n].e) if (comp.includes(f)) pq.push([d + f.L, f.a === n ? f.b : f.a]); }
  const half = Math.max(...comp.map(e => (Math.min((dist.get(e.a) || 0) + e.L, (dist.get(e.b) || 0) + e.L) + Math.max(dist.get(e.a) || 0, dist.get(e.b) || 0)) / 2), 1), hEnd = Math.max(comp[0].custom ? 1.1 : .5, top - sl * half);
  comps.push({ comp, top, sl, dist, hEnd, nm, Lc }); for (const n of N) H[n] = Math.max(H[n], Math.min(top, hEnd + sl * (dist.get(n) || 0)));
}
{ const pq = []; H.forEach((h, n) => h > 0 && pq.push(n)); while (pq.length) { const n = pq.shift(); for (const e of nodes[n].e) { if (e.br) continue; const m = e.a === n ? e.b : e.a, h = H[n] - SL(e.cls) * e.L; if (h > .02 && h > H[m] + .01) { H[m] = h; pq.push(m); } } } }
const resample = (pts, st) => { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / st)); for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
const compOf = new Map(); for (const c of comps) for (const e of c.comp) compOf.set(e, c);
for (const e of edges) {
  if (H[e.a] < .02 && H[e.b] < .02 && !e.br) { e.h = null; continue; }
  e.pts = resample(e.pts, e.L > 1500 ? 14 : 7); let s = 0; const c = compOf.get(e), sl = SL(e.cls); e.h = e.pts.map((p, i) => { if (i) s += Math.hypot(p[0] - e.pts[i - 1][0], p[1] - e.pts[i - 1][1]); if (c) { const d = Math.min((c.dist.get(e.a) || 0) + s, (c.dist.get(e.b) || 0) + e.L - s); return Math.min(c.top, c.hEnd + c.sl * d); } return Math.max(0, H[e.a] - sl * s, H[e.b] - sl * (e.L - s)); });
}
for (let it = 0; it < 14; it++) { // smooth vertical curves; shared nodes stay in step
  const sum = new Float64Array(nodes.length), cnt = new Float64Array(nodes.length); for (const e of edges) if (e.h) { const h = e.h, n = h.length; const o = h.slice(); for (let i = 1; i < n - 1; i++) h[i] = o[i] * .5 + (o[i - 1] + o[i + 1]) * .25; sum[e.a] += o[1]; cnt[e.a]++; sum[e.b] += o[n - 2]; cnt[e.b]++; } else { cnt[e.a]++; cnt[e.b]++; }
  for (let i = 0; i < nodes.length; i++) if (H[i] > 0 && cnt[i] > 1) H[i] = H[i] * .5 + sum[i] / cnt[i] * .5; for (const e of edges) if (e.h) { e.h[0] = H[e.a]; e.h[e.h.length - 1] = H[e.b]; }
}
for (const e of edges) if (e.h && Math.max(...e.h) < .06) { e.h = null; e.pts = simplify(e.pts, .22); }
log('bridge groups', comps.length, 'raised edges', edges.filter(e => e.h).length);

/* ---------- which edges run on as one road ---------- */
const dirAt = (e, n) => { const p = e.pts, a = e.a === n ? p[0] : p[p.length - 1], b = e.a === n ? p[Math.min(1, p.length - 1)] : p[p.length - 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
const par = edges.map((_, i) => i), find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
for (const e of edges) { e.capA = 2; e.capB = 2; }
nodes.forEach((nd, n) => {
  const E = nd.e.filter(e => e.a !== e.b), pr = []; for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) { const u = dirAt(E[i], n), v = dirAt(E[j], n), dot = u[0] * v[0] + u[1] * v[1]; if (dot > -.5 && E.length > 2) continue; if (Math.abs(E[i].cls - E[j].cls) > 3 && E.length > 2) continue; pr.push([dot + Math.abs(E[i].cls - E[j].cls) * .12 - (E[i].name && E[i].name === E[j].name ? .3 : 0), E[i], E[j]]); }
  pr.sort((a, b) => a[0] - b[0]); const done = new Set(); for (const [, a, b] of pr) { if (done.has(a) || done.has(b)) continue; done.add(a); done.add(b); par[find(a.i)] = find(b.i); for (const e of [a, b]) if (e.a === n) e.capA = 0; else e.capB = 0; }
  if (E.length > 1) for (const e of E) if (!done.has(e)) if (e.a === n) e.capA = 1; else e.capB = 1;
});
edges.forEach(e => e.strand = find(e.i));

/* ---------- raw buildings ---------- */
const zones = []; const zone = (k, r) => { if (r) for (const q of r) if (q.length > 3) zones.push({ k, r: q, bb: bbox(q) }); };
for (const e of land) {
  const t = e.tags, r = e.type === 'way' ? polyOf(e) : null; if (!r) continue; const lu = t.landuse, le = t.leisure, am = t.amenity, na = t.natural;
  if (t.building) continue;
  if (['school', 'university', 'college', 'kindergarten'].includes(am)) zone('school', r); else if (['hospital', 'clinic'].includes(am)) zone('hospital', r); else if (['place_of_worship', 'grave_yard'].includes(am) || lu === 'religious') zone('worship', r); else if (['parking', 'fuel', 'marketplace', 'townhall', 'public_building', 'community_centre', 'police', 'courthouse', 'bus_station', 'food_court'].includes(am)) zone('public', r);
  else if (['park', 'garden', 'playground'].includes(le)) zone('park', r); else if (['pitch', 'stadium', 'sports_centre', 'swimming_pool', 'track'].includes(le)) zone(le === 'pitch' ? 'pitch' : 'sport', r); else if (lu === 'grass' || na === 'grassland') zone('grass', r); else if (lu === 'farmland' || lu === 'farmyard') zone('rice', r); else if (lu === 'orchard' || lu === 'forest' || na === 'wood' || na === 'scrub') zone('wood', r);
  else if (lu === 'industrial') zone('industry', r); else if (lu === 'military') zone('military', r); else if (lu === 'cemetery') zone('cemetery', r); else if (lu === 'construction') zone('works', r); else if (lu === 'residential') zone('homes', r); else if (t.aeroway) zone('air', r); else if (na === 'sand' || na === 'beach') zone('sand', r);
}
for (const p of plazas) zone('plaza', [p]);
const zGrid = new Grid(64); for (const z of zones) zGrid.add(...z.bb, z);
const zoneAt = (x, z, ks) => { let k = null; zGrid.query(x, z, x, z, q => { if ((!ks || ks.has(q.k)) && pip(x, z, q.r)) { k = q.k; return true; } }); return k; };
const NOFILL = new Set(['school', 'hospital', 'worship', 'public', 'park', 'pitch', 'sport', 'grass', 'rice', 'wood', 'industry', 'military', 'cemetery', 'works', 'air', 'plaza', 'sand']);
const FLOORS = { 'Vincom Plaza Xuân Khánh': 30, 'Sence City': 5, 'TTC Hotel Cần Thơ': 10, 'Ninh Kiều Riverside Hotel': 8, 'Khách sạn Ninh Kiều 2': 9, 'VNPT Cần Thơ': 7, 'VietinBank': 9, 'Vietcombank': 9, 'Agribank': 6, 'West Hotel': 14, 'RUBYct HOTEL': 9, 'Techcombank': 8, 'ACB': 7, 'Eximbank': 8, 'Vincom Plaza Hùng Vương': 6, 'Uỷ ban nhân dân thành phố Cần Thơ': 3, 'Bảo tàng thành phố Cần Thơ': 3, 'Bảo tàng Quân khu 9': 2, 'Bảo tàng Hồ Chí Minh': 2, 'Thư viện Thành phố Cần Thơ': 5, 'Nhà hàng Ninh Kiều': 2, 'Massage Ngân Hà': 6, 'Bến tàu Khách Cần Thơ': 1, 'Hậu Giang 2': 6, 'Chợ An Cư': 1, 'LOTTE Mart Cần Thơ': 4, 'Big C': 2, 'Ngân hàng Nhà nước chi nhánh Khu vực 14': 5 };
const SPECIAL = [[/^Chợ Cần Thơ$/, 1], [/^Nhà thờ Chánh toà/, 2], [/^Chùa Phật Học$/, 3], [/^Bến tàu Khách/, 4], [/^Chùa Quan Âm$/, 3], [/^Sence City$/, 5]];
let B = [];
for (const e of L('buildings')) {
  const r = polyOf(e); if (!r || !r.length) continue; let q = r.reduce((a, b) => Math.abs(area2(a)) > Math.abs(area2(b)) ? a : b); q = q.slice(0, -1); if (q.length < 3) continue; const A = Math.abs(area2(q)); if (A < 7) continue; const t = e.tags; const c = q.reduce((s, p) => [s[0] + p[0] / q.length, s[1] + p[1] / q.length], [0, 0]); if (!inW(c, -4)) continue;
  if (t.building === 'fountain' || t.building === 'houseboat') continue; q = simplifyRing(q, .25); if (area2(q) < 0) q.reverse();
  const nm = (t.name || '').trim(); B.push({ p: q, A, x: c[0], z: c[1], t, nm, osm: 1, sp: (SPECIAL.find(s => s[0].test(nm)) || [0, 0])[1] });
}
log('osm buildings', B.length);
const bGrid = new Grid(32); const addB = b => { b.bb = bbox(b.p); bGrid.add(...b.bb, b); }; B.forEach(addB);
const bGap = (x, z, r) => { let m = r; bGrid.query(x - r, z - r, x + r, z + r, b => { if (b.dead) return; if (pip(x, z, b.p)) m = Math.min(m, -.01); const p = b.p; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const d = segDist(x, z, p[j][0], p[j][1], p[i][0], p[i][1]); if (d < m) m = d; } }); return m; };
// Narrow lanes to what really fits between the mapped houses.
for (const e of edges) if (e.cls >= 5 && e.cls <= 8 || e.cls === 4) { const q = []; walk(e.pts, 4, (x, z, ux, uz, s) => { if (s < 5 || s > e.L - 5) return; for (const sg of [-1, 1]) { let d = 9; for (let k = .4; k < 9; k += .5) { const px = x - uz * k * sg, pz = z + ux * k * sg; let hit = false; bGrid.query(px, pz, px, pz, b => { if (!b.dead && pip(px, pz, b.p)) { hit = true; return true; } }); if (hit) { d = k; break; } } q.push(d); } }); if (q.length > 3) { q.sort((a, b) => a - b); const fit = q[Math.floor(q.length * .12)]; if (fit < e.hw + .2) e.hw = Math.max(e.cls === 4 ? 3 : e.cls <= 6 ? 1.9 : 1.05, Math.min(e.hw, fit - .25)); } }

/* ---------- town density ---------- */
const DC = 64, DW = NX * 2, DH = NZ * 2, blur = (a, n) => { for (let k = 0; k < n; k++) { const o = a.slice(); for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) { let s = 0, c = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const u = x + i, v = y + j; if (u >= 0 && v >= 0 && u < DW && v < DH) { s += o[v * DW + u]; c++; } } a[y * DW + x] = s / c; } } return a; };
const rd = new Float32Array(DW * DH), bd = new Float32Array(DW * DH), cell = (x, z) => { const i = Math.floor((x - X0) / DC), j = Math.floor((z - Z0) / DC); return i < 0 || j < 0 || i >= DW || j >= DH ? -1 : j * DW + i; };
for (const e of edges) if (e.cls < 9) walk(e.pts, 8, (x, z) => { const c = cell(x, z); if (c >= 0) rd[c] += 8 / (DC * DC) * 1000; }); for (const b of B) { const c = cell(b.x, b.z); if (c >= 0) bd[c] += b.A / (DC * DC); } blur(rd, 3); blur(bd, 2);
const dens = (x, z) => { const c = cell(x, z); return c < 0 ? 0 : Math.min(1, Math.max(0, (rd[c] - 6) / 12, (bd[c] - .1) / .22)); };
const core = (x, z) => Math.max(0, 1 - Math.hypot((x + 500) / 1700, (z - 0) / 1500)); // how central: 1 in the heart of Ninh Kieu

/* ---------- sidewalks and medians ---------- */
const edgeMid = e => { let r = e.pts[0]; walk(e.pts, 1, (x, z, ux, uz, s) => { r = [x, z, ux, uz]; return s < e.L / 2; }); return r; };
for (const e of edges) {
  const m = edgeMid(e), d = dens(m[0], m[1]); e.dens = d; let s = 0; if (d > .3 && !e.link) s = e.cls === 1 || e.cls === 2 ? 4 : e.cls === 3 ? 3.6 : e.cls === 4 ? 3 : e.cls === 5 ? 2 : e.cls === 6 && e.hw > 2.6 ? 1.9 : 0; else if (e.link && d > .3) s = 1.6; e.swL = e.swR = s; e.med = 0; if (e.custom) e.swL = e.swR = 0;
}
for (const e of edges) if (e.ow && e.cls <= 4 && !e.rb) {
  const m = edgeMid(e), nx = m[3], nz = -m[2]; let best = 40; // left-hand side of travel
  segGrid.query(m[0] - 40, m[1] - 40, m[0] + 40, m[1] + 40, s => { const f = s.e; if (f === e || !f.ow || f.cls > 4) return; const l = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) || 1, ux = (s.b[0] - s.a[0]) / l, uz = (s.b[1] - s.a[1]) / l; if (ux * m[2] + uz * m[3] > -.85) return; const den = nx * uz - nz * ux; if (Math.abs(den) < .3) return; const wx = s.a[0] - m[0], wz = s.a[1] - m[1], k = (wx * uz - wz * ux) / den, q = (wx * nz - wz * nx) / den; if (k > 2 && k < best && q > -3 && q < l + 3) best = k; });
  if (best < 40) { e.swL = 0; const lim = best / 2 - .45; if (e.hw > lim) e.hw = Math.max(2.8, lim); e.med = best - 2 * e.hw; }
}

/* ---------- resolve houses against streets ---------- */
let moved = 0, cut = 0; const probe = p => { let w = 0, gx = 0, gz = 0; const n = p.length; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(l / 2)); for (let j = 0; j < k; j++) { const x = a[0] + (b[0] - a[0]) * j / k, z = a[1] + (b[1] - a[1]) * j / k; segGrid.query(x - 9, z - 9, x + 9, z + 9, s => { if (s.e.h && s.e.h[s.i] > 5) return; const d = segDist(x, z, s.a[0], s.a[1], s.b[0], s.b[1]), g = s.e.hw + .12 - d; if (g > w) { w = g; const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], t = Math.min(1, Math.max(0, ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / (dx * dx + dz * dz || 1))); gx = x - s.a[0] - dx * t; gz = z - s.a[1] - dz * t; const q = Math.hypot(gx, gz) || 1; gx /= q; gz /= q; } }); } } return [w, gx, gz]; };
for (const b of B) { if (b.sp) continue; let [w, gx, gz] = probe(b.p); if (w <= 0) continue; let t = 0; for (; t < 4 && w > 0 && w < 3; t++) { b.p = b.p.map(q => [q[0] + gx * (w + .02), q[1] + gz * (w + .02)]); [w, gx, gz] = probe(b.p); } moved++; if (w > 0) { for (let k = 0; k < 4 && w > 0; k++) { b.p = b.p.map(q => [b.x + (q[0] - b.x) * .86, b.z + (q[1] - b.z) * .86]); [w] = probe(b.p); } if (w > 0) { b.dead = 1; cut++; } } }
B = B.filter(b => !b.dead); log('houses nudged', moved, 'removed', cut);
const rectOf = o => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [o.x + o.ux * o.w / 2 * s - o.uz * o.d / 2 * t, o.z + o.uz * o.w / 2 * s + o.ux * o.d / 2 * t]);
const frontOf = (x, z, r = 60) => { let m = r, e = null; segGrid.query(x - r, z - r, x + r, z + r, s => { const d = segDist(x, z, s.a[0], s.a[1], s.b[0], s.b[1]) - s.e.hw - (s.e.cls < 7 ? 1.5 : 0); if (d < m) { m = d; e = s.e; } }); return [m, e]; };
for (const b of B) {
  const o = obb(b.p), A = Math.abs(area2(b.p)); b.A = A; b.rect = A / o.A > .8 && A < 900;
  if (b.rect) { const k = Math.sqrt(A / o.A); o.w *= k; o.d *= k; let best = 1e9, bi = 0, be = null; for (let i = 0; i < 4; i++) { const s = [[0, 1], [1, 0], [0, -1], [-1, 0]][i], fx = o.ux * s[0] - o.uz * s[1], fz = o.uz * s[0] + o.ux * s[1], h = i % 2 ? o.w / 2 : o.d / 2; const [d, e] = frontOf(o.x + fx * h, o.z + fz * h); const sc = d + (i % 2 === 0 ? 0 : 0) + ((i % 2 ? o.d : o.w) > (i % 2 ? o.w : o.d) * 1.6 ? 4 : 0); if (sc < best) { best = sc; bi = i; be = e; } } const s = [[0, 1], [1, 0], [0, -1], [-1, 0]][bi]; const fx = o.ux * s[0] - o.uz * s[1], fz = o.uz * s[0] + o.ux * s[1]; b.o = { x: o.x, z: o.z, fx, fz, w: bi % 2 ? o.d : o.w, d: bi % 2 ? o.w : o.d }; b.fe = be; b.fd = best; }
  else { const [d, e] = frontOf(b.x, b.z, 80); b.fe = e; b.fd = d; }
}

/* ---------- fill empty street fronts with town houses ---------- */
const oGrid = new Grid(24); const rectB = b => b.rect ? rectOf({ x: b.o.x, z: b.o.z, ux: b.o.fz, uz: -b.o.fx, w: b.o.w, d: b.o.d }) : b.p; const putO = b => { b.q = rectB(b); const bb = bbox(b.q); oGrid.add(...bb, b); }; B.forEach(putO);
const sat = (P1, P2) => { for (const [A, C] of [[P1, P2], [P2, P1]]) for (let i = 0; i < A.length; i++) { const a = A[i], b = A[(i + 1) % A.length], nx = b[1] - a[1], nz = a[0] - b[0]; let m = -1e9; for (const p of A) m = Math.max(m, p[0] * nx + p[1] * nz); let k = 1e9; for (const p of C) k = Math.min(k, p[0] * nx + p[1] * nz); const m2 = A.reduce((s, p) => Math.min(s, p[0] * nx + p[1] * nz), 1e9), k2 = C.reduce((s, p) => Math.max(s, p[0] * nx + p[1] * nz), -1e9); if (k >= m - 1e-3 || k2 <= m2 + 1e-3) return false; } return true; };
const edgesX = (P1, P2) => { for (let i = 0; i < P1.length; i++) { const a = P1[i], b = P1[(i + 1) % P1.length]; for (let j = 0; j < P2.length; j++) { const c = P2[j], d = P2[(j + 1) % P2.length], o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); if (o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0) return true; } } return pip(P1[0][0], P1[0][1], P2) || pip(P2[0][0], P2[0][1], P1); };
const KEEP = [[24, 222, 40], [52, -78, 15], [-342, 709, 46], [-445, -14, 30], [355, -391, 60], [62, 10, 30]]; // kept clear for hand-made places
const fits = (o, self) => {
  const q = rectOf(o), bb = bbox(q); if (!inW([o.x, o.z], -6)) return false; for (const k of KEEP) if (Math.hypot(o.x - k[0], o.z - k[1]) < k[2]) return false;
  for (const [u, v] of [[0, 0], [-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5], [0, .5], [0, -.5], [.5, 0], [-.5, 0], [.5, .25], [-.5, .25], [.5, -.25], [-.5, -.25]]) {
    const x = o.x + o.ux * o.w * u - o.uz * o.d * v, z = o.z + o.uz * o.w * u + o.ux * o.d * v; if (zoneAt(x, z, NOFILL)) return false; if (waterGap(x, z, 3) < 2.4) return false;
    let bad = false; segGrid.query(x - 14, z - 14, x + 14, z + 14, s => { const e = s.e; if (e.h && e.h[s.i] > 7) return; const lim = e.hw + (e.cls < 7 ? Math.max(e.swL, e.swR) : .15) - .06, d = segDist(x, z, s.a[0], s.a[1], s.b[0], s.b[1]); if (d < lim) { bad = true; return true; } }); if (bad) return false;
  }
  return !oGrid.query(...bb, b => !b.dead && (b.q.length === 4 ? sat(q, b.q) : edgesX(q, b.q)));
};
let filled = 0; const order = edges.filter(e => e.cls >= 1 && e.cls <= 8 && !e.br && !e.link && !e.rb).sort((a, b) => a.cls - b.cls || b.L - a.L);
for (const e of order) {
  const m = edgeMid(e), D = dens(m[0], m[1]), C = core(m[0], m[1]); const urban = D > .42, east = m[0] > 1500 && !urban; let pr = urban ? .8 + .175 * Math.min(1, C * 2.2 + (D - .42)) : D > .12 ? .34 : .13; if (e.cls <= 2 && !urban) pr *= .5;
  for (const sg of [-1, 1]) {
    if (e.med && sg < 0) continue; const sw = sg > 0 ? e.swR : e.swL; let s = 2 + hash(e.i, sg) * 3, k = 0;
    while (s < e.L - 2.5 && k++ < 900) {
      const r = (n) => hash(e.i, sg + 7, k, n); const w = urban ? (r(1) < .12 ? 7 + r(2) * 4 : 3.8 + r(2) * 1.6) : 5 + r(2) * 4; let c = null; walk(e.pts, .5, (x, z, ux, uz, q) => { if (q >= s + w / 2) { c = [x, z, ux, uz]; return false; } }); if (!c) break;
      if (e.h) { const hi = Math.min(e.h.length - 1, Math.floor((s + w / 2) / e.L * e.h.length)); if (e.h[hi] > .5) { s += 6; continue; } }
      if (r(3) > pr) { s += urban ? 2.2 + r(4) * 2.5 : 9 + r(4) * 16; continue; }
      const nx = -c[3] * sg, nz = c[2] * sg, back = urban ? .05 + (r(5) < .25 ? r(6) * 1.8 : 0) : 2.5 + r(5) * 7; let ok = false;
      for (const dep of urban ? [12 + r(7) * 9, 10, 7.5, 5.5] : [9 + r(7) * 7, 8]) { const off = e.hw + sw + back + dep / 2, o = { x: c[0] + nx * off, z: c[1] + nz * off, ux: c[2] * sg, uz: c[3] * sg, w: w - .04, d: dep }; if (!fits(o)) continue; const b = { p: rectOf(o), A: w * dep, x: o.x, z: o.z, t: {}, nm: '', rect: true, o: { x: o.x, z: o.z, fx: -nx, fz: -nz, w: o.w, d: dep }, fe: e, fd: back, fill: 1 }; B.push(b); putO(b); filled++; ok = true; break; }
      s += ok ? w + (urban ? 0 : 3 + r(8) * 12) : urban ? .9 : 6;
    }
  }
}
{ let inf = 0; const cx = -500, cz = 0, R = 2700; for (let gz = cz - R; gz < cz + R; gz += 5.5) for (let gx = cx - R; gx < cx + R; gx += 5.5) {
  const h = n => hash(gx * 3, gz * 5, n), x = gx + h(1) * 3, z = gz + h(2) * 3; if (Math.hypot(x - cx, z - cz) > R || h(3) > .86 || dens(x, z) < .5) continue; if (zoneAt(x, z, NOFILL)) continue;
  let bs = null, bd = 90; segGrid.query(x - 90, z - 90, x + 90, z + 90, q => { if (q.e.cls > 8) return; const d = segDist(x, z, q.a[0], q.a[1], q.b[0], q.b[1]); if (d < bd) { bd = d; bs = q; } }); if (!bs || bd < bs.e.hw + 5) continue;
  const l = Math.hypot(bs.b[0] - bs.a[0], bs.b[1] - bs.a[1]) || 1, ux = (bs.b[0] - bs.a[0]) / l, uz = (bs.b[1] - bs.a[1]) / l, side = Math.sign((x - bs.a[0]) * -uz + (z - bs.a[1]) * ux) || 1, nx = -uz * side, nz = ux * side;
  for (const [w, d] of [[5 + h(4) * 3.5, 9 + h(5) * 6], [4.4, 8]]) { const o = { x, z, ux: ux * side, uz: uz * side, w, d }; if (!fits(o)) continue; const b = { p: rectOf(o), A: w * d, x, z, t: {}, nm: '', rect: true, o: { x, z, fx: -nx, fz: -nz, w, d }, fe: null, fd: 99, fill: 1 }; B.push(b); putO(b); inf++; break; } }
log('filled houses', filled, 'block interiors', inf, 'total', B.length); }

/* ---------- classify ---------- */
const TY = { shop: 0, home: 1, low: 2, villa: 3, block: 4, hall: 5, civic: 6, worship: 7, special: 8, hut: 9 };
for (const b of B) {
  const D = dens(b.x, b.z), C = core(b.x, b.z), h = hash(b.x * 10, b.z * 10), h2 = hash(b.z * 7, b.x * 3), fc = b.fe ? b.fe.cls : 9, near = b.fd < 7, zk = zoneAt(b.x, b.z), w = b.rect ? b.o.w : Math.sqrt(b.A), d = b.rect ? b.o.d : Math.sqrt(b.A), lv = parseInt(b.t['building:levels']) || 0, bt = b.t.building; let ty, fl;
  const main = near && fc >= 1 && fc <= 4;
  if (b.sp) { ty = TY.special; fl = 1; }
  else if (b.t.amenity === 'place_of_worship' || ['church', 'temple', 'basilica'].includes(bt) || (zk === 'worship' && b.A > 60)) { ty = TY.worship; fl = 1; }
  else if (['school', 'hospital'].includes(zk) || ['school', 'university', 'hospital', 'dormitory', 'kindergarten', 'public'].includes(bt) || /school|hospital|public|police|townhall|library|college|university/.test(b.t.amenity || '')) { ty = b.A > 90 ? TY.civic : TY.low; fl = b.A > 1500 ? 3 + (h * 3 | 0) : b.A > 250 ? 2 + (h * 2.6 | 0) : 1; }
  else if (zk === 'industry' || bt === 'industrial' || bt === 'greenhouse' || (b.A > 1600 && C < .15 && !lv)) { ty = b.A > 140 ? TY.hall : TY.low; fl = b.A > 900 ? 2 : 1; }
  else if (b.A > 330 || bt === 'apartments' || bt === 'hotel' || bt === 'office') { ty = TY.block; fl = Math.round((D > .4 ? 3 : 1.6) + C * 3 + h * (2 + C * 5)); if (!main && !lv) fl = Math.max(1, Math.round(fl * .7)); }
  else if (w < 9.5 && (d > w * .8 || b.fill) && D > .3) { ty = main || (near && fc === 6 && h2 < .65) || (near && h2 < .18) ? TY.shop : TY.home; fl = main ? 2 + (h * 3.4 | 0) + (h2 < C * .35 ? 1 : 0) : fc <= 6 ? 1 + (h * 3.2 | 0) : 1 + (h * h * 3.3 | 0); if (C < .12) fl = Math.max(1, fl - 1); }
  else if (b.A < 26) { ty = TY.hut; fl = 1; }
  else if (D > .25 || h < .18) { ty = h2 < .4 ? TY.villa : TY.low; fl = ty === TY.villa ? 1 + (h * 2.4 | 0) : 1; }
  else { ty = TY.low; fl = 1; }
  if (lv) fl = Math.min(35, lv); if (FLOORS[b.nm]) { fl = FLOORS[b.nm]; if (ty === TY.shop || ty === TY.home) ty = TY.block; } b.ty = ty; b.fl = Math.max(1, fl); b.seed = Math.floor(hash(b.x * 13, b.z * 17) * 255);
}

/* ---------- land cover ---------- */
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => hash(a + 911, b + 77); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
const LC = 8, LW = (X1 - X0) / LC, LH = (Z1 - Z0) / LC, lc = new Raster(LW, LH), S = p => [(p[0] - X0) / LC, (p[1] - Z0) / LC];
// 0 wild/garden, 1 paved town, 2 lawn, 3 rice, 4 orchard, 5 yard/dirt, 6 plaza paving, 7 sand
for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const wx = X0 + (x + .5) * LC, wz = Z0 + (y + .5) * LC, D = dens(wx, wz); if (D > .4) { lc.d[y * LW + x] = 1; continue; } const n = noise(wx / 420, wz / 340) * .65 + noise(wx / 150 + 40, wz / 130) * .35, far = Math.hypot(wx + 500, wz) > 3600; lc.d[y * LW + x] = D < .12 ? (far && n < .43 ? 3 : 4) : n < .5 ? 0 : 4; }
const Z2 = { homes: 5, industry: 1, school: 5, hospital: 1, public: 1, worship: 5, works: 5, military: 2, sport: 2, air: 2, cemetery: 2, rice: 3, wood: 4, grass: 2, park: 2, pitch: 2, plaza: 6, sand: 7 }; for (const k of Object.keys(Z2)) for (const z of zones) if (z.k === k) lc.poly([z.r.map(S)], Z2[k]);

/* ---------- write ---------- */
const sec = [], bin = []; let off = 0; const put = (name, arr) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); const pad = (4 - off % 4) % 4; if (pad) { bin.push(Buffer.alloc(pad)); off += pad; } sec.push([name, arr.constructor.name, off, arr.length]); bin.push(b); off += b.length; };
const Q = 20; // 5 cm steps
{
  const n = edges.length, meta = new Uint8Array(n * 12), nm = new Uint16Array(n), na = new Uint32Array(n), nb = new Uint32Array(n), st = new Uint16Array(n), cnt = new Uint16Array(n), xs = [], zs = [], hs = []; const sm = new Map();
  edges.forEach((e, i) => { const c8 = v => Math.max(0, Math.min(255, Math.round(v * 10))); if (!sm.has(e.strand)) sm.set(e.strand, sm.size); const m = [e.cls, (e.ow ? 1 : 0) | (e.br ? 2 : 0) | (e.link ? 4 : 0) | (e.rb ? 8 : 0) | (e.h ? 16 : 0) | (e.custom ? 32 : 0), e.lanes, c8(e.hw), c8(e.swL), c8(e.swR), c8(Math.min(25, e.med)), e.capA, e.capB, Math.round(e.dens * 255), 0, 0]; meta.set(m, i * 12); nm[i] = nid(e.name); na[i] = e.a; nb[i] = e.b; st[i] = sm.get(e.strand) & 65535; cnt[i] = e.pts.length; let px = 0, pz = 0; e.pts.forEach((p, k) => { const x = Math.round((p[0] - X0) * Q), z = Math.round((p[1] - Z0) * Q); xs.push(x - px); zs.push(z - pz); px = x; pz = z; if (e.h) hs.push(Math.round(e.h[k] * 100)); }); });
  put('eMeta', meta); put('eName', nm); put('eA', na); put('eB', nb); put('eStrand', st); put('eCnt', cnt); put('eX', new Int32Array(xs)); put('eZ', new Int32Array(zs)); put('eH', new Uint16Array(hs)); log('edges', n, 'points', xs.length, 'strands', sm.size);
}
{ const rc = [], pc = [], x = [], z = []; for (const w of water) { pc.push(w.r.length); for (const r of w.r) { rc.push(r.length); let px = 0, pz = 0; for (const p of r) { const a = Math.round((p[0] - X0) * Q), b = Math.round((p[1] - Z0) * Q); x.push(a - px); z.push(b - pz); px = a; pz = b; } } } put('wPoly', new Uint16Array(pc)); put('wRing', new Uint16Array(rc)); put('wX', new Int32Array(x)); put('wZ', new Int32Array(z)); }
{ const c = [], h = [], x = [], z = []; for (const w of canals) { c.push(w.p.length); h.push(Math.round(w.hw * 10)); let px = 0, pz = 0; for (const p of w.p) { const a = Math.round((p[0] - X0) * Q), b = Math.round((p[1] - Z0) * Q); x.push(a - px); z.push(b - pz); px = a; pz = b; } } put('cCnt', new Uint16Array(c)); put('cHw', new Uint8Array(h)); put('cX', new Int32Array(x)); put('cZ', new Int32Array(z)); }
{ // buildings, sorted by tile so neighbours compress well
  const tile = b => { const o = b.rect ? b.o : b; return Math.min(NZ - 1, Math.max(0, Math.floor((o.z - Z0) / T))) * NX + Math.min(NX - 1, Math.max(0, Math.floor((o.x - X0) / T))); }; const R = B.filter(b => b.rect), G = B.filter(b => !b.rect); for (const l of [R, G]) l.sort((a, b) => tile(a) - tile(b));
  const n = R.length, x = new Uint32Array(n), z = new Uint32Array(n), a = new Uint16Array(n), w = new Uint16Array(n), d = new Uint16Array(n), k = new Uint8Array(n * 4); R.forEach((b, i) => { x[i] = Math.round((b.o.x - X0) * Q); z[i] = Math.round((b.o.z - Z0) * Q); a[i] = Math.round(((Math.atan2(b.o.fx, b.o.fz) / (2 * Math.PI)) % 1 + 1) % 1 * 65535); w[i] = Math.round(b.o.w * 50); d[i] = Math.round(b.o.d * 50); k.set([b.ty | (b.sp << 4), b.fl, b.seed, (b.fe ? b.fe.cls : 15) | (b.fd < 4 ? 16 : 0) | (b.fill ? 32 : 0)], i * 4); });
  put('bX', x); put('bZ', z); put('bA', a); put('bW', w); put('bD', d); put('bK', k); const pc = new Uint8Array(G.length), pk = new Uint8Array(G.length * 4), px = [], pz = []; G.forEach((b, i) => { pc[i] = Math.min(250, b.p.length); pk.set([b.ty | (b.sp << 4), b.fl, b.seed, (b.fe ? b.fe.cls : 15) | (b.fd < 4 ? 16 : 0)], i * 4); let ox = 0, oz = 0; for (const p of b.p.slice(0, 250)) { const u = Math.round((p[0] - X0) * Q), v = Math.round((p[1] - Z0) * Q); px.push(u - ox); pz.push(v - oz); ox = u; oz = v; } }); put('gCnt', pc); put('gK', pk); put('gX', new Int32Array(px)); put('gZ', new Int32Array(pz)); log('rect houses', n, 'shaped', G.length);
}
put('land', lc.d);
const sig = L('pois').filter(p => p.tags.highway === 'traffic_signals').map(P).filter(p => inW(p)); put('sig', new Float32Array(sig.flat()));
const trees = L('pois').filter(p => p.tags.natural === 'tree').map(P).filter(p => inW(p)); put('trees', new Float32Array(trees.flat()));
const lab = []; for (const e of [...L('buildings'), ...land, ...L('pois')]) { const t = e.tags || {}; if (!t.name) continue; const k = t.amenity || t.tourism || t.leisure || t.place || t.historic || (t.shop === 'mall' ? 'mall' : '') || (t.aeroway === 'aerodrome' ? 'airport' : ''); if (!['marketplace', 'place_of_worship', 'university', 'hospital', 'museum', 'park', 'suburb', 'island', 'attraction', 'mall', 'airport', 'stadium', 'library', 'ferry_terminal', 'bus_station'].includes(k)) continue; const p = e.lat ? P(e) : (() => { const r = polyOf(e); if (!r || !r[0]) return null; const b = bbox(r[0]); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; })(); if (!p || !inW(p)) continue; if (lab.some(l => l[0] === t.name && Math.hypot(l[2] - p[0], l[3] - p[1]) < 400)) continue; lab.push([t.name, k, Math.round(p[0]), Math.round(p[1])]); }
const shapes = {}; for (const e of land) { const n = e.tags.name; if (n === 'Công viên Ninh Kiều' || n === 'Công viên Lưu Hữu Phước' || n === 'Công viên Tao Đàn' || n === 'Công viên Đồ Chiểu' || n === 'Chợ đêm Cần Thơ' || n === 'Chùa Khmer Muniransay') { const r = polyOf(e); if (r) shapes[n] = r[0].slice(0, -1).map(p => p.map(v => Math.round(v * 10) / 10)); } }
for (const b of L('buildings')) { const n = (b.tags.name || '').trim(); if (['Chợ Cần Thơ', 'Bến tàu Khách Cần Thơ', 'Nhà thờ Chánh toà Cần Thơ', 'Chùa Phật Học', 'Sence City', 'Chùa Quan Âm'].includes(n)) { const r = polyOf(b); if (r) shapes['b:' + n] = r[0].slice(0, -1).map(p => p.map(v => Math.round(v * 10) / 10)); } } if (FB) shapes.footbridge = FB.pts.map((p, i) => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10, Math.round(FB.h[i] * 100) / 100]);
const head = { v: 1, shapes, X0, Z0, T, NX, NZ, Q, LC, LW, LH, names, sec, labels: lab, credit: '© OpenStreetMap contributors (ODbL)' }; const hb = Buffer.from(JSON.stringify(head)); const pre = Buffer.alloc(8); pre.write('TDO1', 0, 'latin1'); pre.writeUInt32LE(hb.length, 4); const pad = Buffer.alloc((4 - (8 + hb.length) % 4) % 4, 32); const all = Buffer.concat([pre, hb, pad, ...bin]); const gz = zlib.gzipSync(all, { level: 9 }); fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'city.bin'), all); fs.writeFileSync(path.join(OUT, 'city.gz'), gz); log('raw', (all.length / 1e6).toFixed(2) + 'MB', 'gz', (gz.length / 1e6).toFixed(2) + 'MB');

/* ---------- debug picture ---------- */
const dbg = (f, x0, z0, x1, z1, s) => { const R = new Raster(Math.round((x1 - x0) * s), Math.round((z1 - z0) * s), 3), Tq = p => [(p[0] - x0) * s, (p[1] - z0) * s], LCOL = [[196, 208, 168], [206, 204, 198], [150, 200, 120], [214, 220, 130], [128, 176, 104], [220, 206, 180], [226, 196, 170], [240, 226, 180]]; for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) { const i = Math.floor((x0 + x / s - X0) / LC), j = Math.floor((z0 + y / s - Z0) / LC); if (i >= 0 && j >= 0 && i < LW && j < LH) R.px(x, y, LCOL[lc.d[j * LW + i]]); } for (const w of water) if (w.bb[0] < x1 && w.bb[2] > x0 && w.bb[1] < z1 && w.bb[3] > z0) R.poly(w.r.map(r => r.map(Tq)), [110, 165, 205]); for (const c of canals) for (let i = 1; i < c.p.length; i++) R.line(...Tq(c.p[i - 1]), ...Tq(c.p[i]), Math.max(.7, c.hw * s), [90, 145, 190]);
  const vis = edges.filter(e => e.pts.some(p => p[0] > x0 - 50 && p[0] < x1 + 50 && p[1] > z0 - 50 && p[1] < z1 + 50)).sort((a, b) => b.cls - a.cls); for (const e of vis) for (let i = 1; i < e.pts.length; i++) R.line(...Tq(e.pts[i - 1]), ...Tq(e.pts[i]), Math.max(.6, (e.hw + Math.max(e.swL, e.swR)) * s), [236, 214, 196]); for (const e of vis) for (let i = 1; i < e.pts.length; i++) { const h = e.h ? (e.h[i] + e.h[i - 1]) / 2 : 0; R.line(...Tq(e.pts[i - 1]), ...Tq(e.pts[i]), Math.max(.5, e.hw * s), h > .3 ? [Math.min(255, 150 + h * 12), 60, 140] : e.cls <= 4 ? [96, 98, 106] : e.cls <= 6 ? [122, 124, 130] : [168, 166, 160]); }
  const C2 = [[232, 160, 60], [240, 205, 120], [180, 150, 130], [120, 190, 170], [90, 120, 200], [150, 150, 190], [245, 235, 120], [220, 80, 80], [255, 0, 200], [120, 90, 70]]; for (const b of B) { const q = b.rect ? rectB(b) : b.p; if (b.x < x0 - 60 || b.x > x1 + 60 || b.z < z0 - 60 || b.z > z1 + 60) continue; const c = C2[b.ty].map(v => v * (.72 + Math.min(8, b.fl) * .035)); R.poly([q.map(Tq)], c); if (s > 1 && b.rect) { const o = b.o, m = Tq([o.x + o.fx * o.d * .42, o.z + o.fz * o.d * .42]); R.line(m[0], m[1], m[0], m[1], 1.2, [30, 30, 30]); } } R.png(f); };
dbg(path.join(OUT, 'dbg-nk.png'), -480, -620, 520, 480, 1.6); dbg(path.join(OUT, 'dbg-center.png'), -2600, -1700, 1400, 1900, .42); dbg(path.join(OUT, 'dbg-all.png'), X0, Z0, X1, Z1, .1);
{ const cov = {}; for (const e of edges) { if (e.cls > 6 || !['Phan Đình Phùng', 'Hai Bà Trưng', 'Nguyễn An Ninh', 'Ngô Quyền', 'Hòa Bình', 'Nguyễn Trãi', 'Tân Trào'].includes(e.name)) continue; const c = cov[e.name] ||= [0, 0]; walk(e.pts, 1, (x, z, ux, uz) => { const k = e.hw + e.swR + 2, px = x - uz * k, pz = z + ux * k; c[1]++; if (oGrid.query(px, pz, px, pz, b => pip(px, pz, b.q))) c[0]++; }); } console.log('street-front cover', Object.entries(cov).map(([k, v]) => k + ' ' + (v[0] / v[1]).toFixed(2)).join(', ')); }
dbg(path.join(OUT, 'dbg-zoom.png'), -260, 60, 60, 300, 5);
log('done', FB ? 'footbridge ok' : 'NO FOOTBRIDGE');
