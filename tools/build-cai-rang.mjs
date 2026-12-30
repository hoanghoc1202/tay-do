// Append OSM geography to the existing city, preserving Ninh Kieu IDs.
// node tools/build-cai-rang.mjs [raw-directory] [output-directory] [base-city.bin]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { City } from '../src/city.js';
import { area2, bbox, clipRect, Grid, hash, len, pip, pipMulti, segDist, simplify, simplifyRing } from './lib/geo.mjs';
import { Raster } from './lib/raster.mjs';

const RAW = path.resolve(process.argv[2] || 'osm-raw/cai-rang');
const OUT = path.resolve(process.argv[3] || 'data');
const baseRevision = '0aea5289042b4ad6286ada4a7c6de02728f3d2a2';
const base = process.argv[4] ? fs.readFileSync(process.argv[4])
  : execFileSync('git', ['show', baseRevision + ':data/city.bin'], { maxBuffer: 64 * 1024 * 1024 });
if (base.toString('ascii', 0, 4) !== 'TDO1') throw Error('Invalid base map');
const hl = base.readUInt32LE(4), h = JSON.parse(base.toString('utf8', 8, 8 + hl));
if (h.caiRang) throw Error('Use the original base map to avoid adding the district twice.');
let start = 8 + hl; start += (4 - start % 4) % 4;
const TYPES = { Uint8Array, Uint16Array, Uint32Array, Int32Array, Float32Array }, S = {};
for (const [name, type, off, count] of h.sec) {
  const b = base.subarray(start + off, start + off + count * TYPES[type].BYTES_PER_ELEMENT);
  S[name] = new TYPES[type](b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}
const original = new City(base.buffer.slice(base.byteOffset, base.byteOffset + base.byteLength));
const read = name => JSON.parse(fs.readFileSync(path.join(RAW, name + '.json'), 'utf8')).elements;
const source = JSON.parse(fs.readFileSync(path.join(RAW, 'sources.json'), 'utf8'));
const LA0 = 10.0335, LO0 = 105.7880, MX = 109618, MZ = 110574;
const project = p => [(p.lon - LO0) * MX, (LA0 - p.lat) * MZ];
const round = p => p.map(v => Math.round(v * 20) / 20);
const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .2;
function rings(element) {
  if (element.type === 'way') {
    const points = element.geometry?.filter(Boolean).map(project) || [];
    return points.length > 3 && same(points[0], points.at(-1)) ? [points.slice(0, -1)] : [];
  }
  const pending = (element.members || []).filter(m => m.geometry?.length > 1 && m.role !== 'inner').map(m => m.geometry.filter(Boolean).map(project));
  const result = [];
  while (pending.length) {
    let ring = pending.pop(), changed = true;
    while (!same(ring[0], ring.at(-1)) && changed) {
      changed = false;
      for (let i = 0; i < pending.length; i++) {
        let q = pending[i];
        if (same(ring.at(-1), q.at(-1))) q = q.slice().reverse();
        if (!same(ring.at(-1), q[0])) continue;
        ring.push(...q.slice(1)); pending.splice(i, 1); changed = true; break;
      }
    }
    // Never close a broken administrative boundary with an invented straight edge.
    if (ring.length > 3 && same(ring[0], ring.at(-1))) result.push(ring.slice(0, -1));
  }
  return result;
}
const districts = read('boundaries').map(e => ({ id: e.id, name: e.tags.name, rings: rings(e).map(r => simplifyRing(r, .5)) }));
if (districts.length !== 2 || districts.some(d => !d.rings.length)) throw Error('Incomplete district boundary geometry');
const inside = (x, z) => districts.some(d => d.rings.some(r => pip(x, z, r)));
const market = project({ lat: 10.0050, lon: 105.7460 });
const inArea = (x, z) => inside(x, z) || Math.hypot(x - market[0], z - market[1]) < 550;
const boundaryBox = bbox(districts.flatMap(d => d.rings.flat()));
const NX = Math.ceil((boundaryBox[2] + 200 - h.X0) / h.T / 8) * 8;
const NZ = Math.ceil((boundaryBox[3] + 200 - h.Z0) / h.T / 8) * 8;
const X1 = h.X0 + Math.max(h.NX, NX) * h.T, Z1 = h.Z0 + Math.max(h.NZ, NZ) * h.T;
const within = p => p[0] > h.X0 && p[0] < X1 && p[1] > h.Z0 && p[1] < Z1;
const clip = r => clipRect(simplifyRing(r, .2), h.X0, h.Z0, X1, Z1);
const append = (name, values) => {
  const old = S[name], a = new old.constructor(old.length + values.length);
  a.set(old); a.set(values, old.length); S[name] = a;
};
const names = new Map(h.names.map((name, i) => [name, i]));
const nameIndex = name => {
  if (!names.has(name)) { names.set(name, h.names.length); h.names.push(name); }
  return names.get(name);
};

// Decode unadjusted road geometry. City widens some boulevards at runtime, so
// writing its adjusted coordinates back would move those roads on every build.
const roads = [];
let point = 0, height = 0;
for (let i = 0; i < S.eCnt.length; i++) {
  const meta = Array.from(S.eMeta.subarray(i * 12, i * 12 + 12)), pts = [], heights = [];
  let x = 0, z = 0;
  for (let k = 0; k < S.eCnt[i]; k++, point++) {
    x += S.eX[point]; z += S.eZ[point];
    pts.push([x / h.Q + h.X0, z / h.Q + h.Z0]);
    if (meta[1] & 16) heights.push(S.eH[height++]);
  }
  roads.push({ meta, pts, heights, a: S.eA[i], b: S.eB[i], name: S.eName[i], strand: S.eStrand[i] });
}
const baseRoadCount = roads.length;
let nextNode = original.node.length, nextStrand = Math.max(...S.eStrand) + 1;
const nodeGrid = new Map(), key = p => Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2);
function register(p, id) { const k = key(p); if (!nodeGrid.has(k)) nodeGrid.set(k, []); nodeGrid.get(k).push({ p, id }); }
function node(p) {
  const x = Math.round(p[0] * 2), z = Math.round(p[1] * 2);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++)
    for (const q of nodeGrid.get((x + a) + ',' + (z + b)) || []) if (same(q.p, p)) return q.id;
  const id = nextNode++; register(p, id); return id;
}
for (const e of roads) { register(e.pts[0], e.a); register(e.pts.at(-1), e.b); }
const classes = { motorway: 0, trunk: 1, primary: 2, secondary: 3, tertiary: 4, unclassified: 5, residential: 6, living_street: 6, service: 8, pedestrian: 9, footway: 10, cycleway: 10, path: 10, steps: 10, track: 11 };
const ways = read('roads').filter(w => w.geometry?.length > 1 && w.nodes?.length === w.geometry.length && w.tags.area !== 'yes'
  && !(w.tags.highway === 'footway' && ['sidewalk', 'crossing'].includes(w.tags.footway))
  && w.tags.tunnel !== 'yes' && w.tags.tunnel !== 'culvert'
  && w.tags.highway.replace(/_link$/, '') in classes);
const uses = new Map();
for (const way of ways) way.nodes.forEach((id, i) => uses.set(id, (uses.get(id) || 0) + (i === 0 || i === way.nodes.length - 1 ? 1 : 2)));
const junctions = new Set();
for (const way of ways) way.nodes.forEach((id, i) => { if (uses.get(id) > 2) junctions.add(key(round(project(way.geometry[i])))); });
// Split old edges at newly mapped junctions while keeping their original IDs.
for (let i = 0; i < baseRoadCount; i++) {
  const e = roads[i], cuts = [0];
  e.pts.forEach((p, k) => { if (k && k < e.pts.length - 1 && inArea(...p) && junctions.has(key(p))) cuts.push(k); });
  cuts.push(e.pts.length - 1);
  if (cuts.length < 3) continue;
  for (let j = 1; j < cuts.length; j++) {
    const a = cuts[j - 1], b = cuts[j], piece = { ...e, pts: e.pts.slice(a, b + 1), heights: e.heights.slice(a, b + 1), a: a ? node(e.pts[a]) : e.a, b: b === e.pts.length - 1 ? e.b : node(e.pts[b]) };
    if (j === 1) roads[i] = piece; else roads.push(piece);
  }
}
const segments = new Grid(48);
function indexRoad(e) {
  for (let i = 1; i < e.pts.length; i++) {
    const a = e.pts[i - 1], b = e.pts[i];
    segments.add(Math.min(a[0], b[0]) - 2, Math.min(a[1], b[1]) - 2, Math.max(a[0], b[0]) + 2, Math.max(a[1], b[1]) + 2, { a, b, e });
  }
}
roads.forEach(indexRoad);
function covered(pts) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 15));
    for (let k = 0; k <= n; k++) {
      const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n;
      if (!segments.query(x - 1.1, z - 1.1, x + 1.1, z + 1.1, s => segDist(x, z, ...s.a, ...s.b) < 1.1)) return false;
    }
  }
  return true;
}
let addedRoads = 0;
const roadSources = [];
for (const way of ways) {
  const tags = way.tags, kind = tags.highway.replace(/_link$/, ''), strand = nextStrand++;
  let begin = 0;
  for (let end = 1; end < way.nodes.length; end++) {
    if (end !== way.nodes.length - 1 && uses.get(way.nodes[end]) <= 2) continue;
    let pts = way.geometry.slice(begin, end + 1).map(p => round(project(p))); begin = end;
    if (!pts.some(p => within(p) && inArea(...p)) || len(pts) < .5 || covered(pts)) continue;
    let cls = classes[kind];
    if (cls === 6 && (!tags.name || /^hẻm/i.test(tags.name))) cls = 7;
    const ow = tags.oneway === 'yes' || tags.oneway === '-1' || kind === 'motorway' || tags.junction === 'roundabout';
    if (tags.oneway === '-1') pts.reverse();
    const lanes = parseInt(tags.lanes) || (cls <= 4 ? 2 : 1);
    const width = Math.min(25, parseFloat(tags.width) || (cls <= 1 ? lanes * 3.5 + 1 : cls <= 3 ? 9 : cls === 4 ? 7 : cls <= 6 ? 5.5 : cls <= 8 ? 3.5 : 2));
    const bridge = tags.bridge && tags.bridge !== 'no', L = len(pts), heights = [];
    if (bridge) {
      pts = pts.flatMap((p, i) => {
        if (!i) return [p]; const a = pts[i - 1], n = Math.max(1, Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / 5));
        return Array.from({ length: n }, (_, k) => [a[0] + (p[0] - a[0]) * (k + 1) / n, a[1] + (p[1] - a[1]) * (k + 1) / n]);
      });
      let s = 0;
      pts.forEach((p, i) => { if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); heights.push(Math.round(Math.min(5, L * .025) * Math.sin(Math.PI * s / L) * 100)); });
    }
    const sw = cls <= 6 && !bridge ? Math.min(2.5, width * .2) : .3;
    const e = { pts, heights, a: node(pts[0]), b: node(pts.at(-1)), name: nameIndex(tags.name || ''), strand,
      meta: [cls, (ow ? 1 : 0) | (bridge ? 18 : 0) | (/_link$/.test(tags.highway) ? 4 : 0) | (tags.junction === 'roundabout' ? 8 : 0), lanes, Math.round(width * 5), Math.round(sw * 10), Math.round(sw * 10), 0, 0, 0, 120, 0, 0] };
    roads.push(e); indexRoad(e); addedRoads++; roadSources.push(way.id);
  }
}
const packedRoads = { eMeta: [], eName: [], eA: [], eB: [], eStrand: [], eCnt: [], eX: [], eZ: [], eH: [] };
for (const e of roads) {
  packedRoads.eMeta.push(...e.meta); packedRoads.eName.push(e.name); packedRoads.eA.push(e.a); packedRoads.eB.push(e.b); packedRoads.eStrand.push(e.strand); packedRoads.eCnt.push(e.pts.length);
  let x = 0, z = 0;
  e.pts.forEach(p => { const nx = Math.round((p[0] - h.X0) * h.Q), nz = Math.round((p[1] - h.Z0) * h.Q); packedRoads.eX.push(nx - x); packedRoads.eZ.push(nz - z); x = nx; z = nz; });
  packedRoads.eH.push(...e.heights);
}
for (const [name, values] of Object.entries(packedRoads)) S[name] = new S[name].constructor(values);

// Append real shore polygons. Overlaps are a union at runtime, retaining the
// hand-tuned waterfront in Ninh Kieu while removing the old southern cutoff.
const waterPolys = [];
for (const e of read('water')) {
  const tags = e.tags || {};
  if ((tags.natural !== 'water' && tags.waterway !== 'riverbank') || tags.amenity === 'fountain') continue;
  for (const ring of rings(e)) {
    const p = clip(ring);
    if (p.length < 3 || Math.abs(area2(p)) < 6) continue;
    // Preserve inner rings (islands) rather than painting across them.
    const holes = (e.members || []).filter(m => m.role === 'inner' && m.geometry).flatMap(m => rings({ ...m, type: 'way' })).map(clip).filter(r => r.length > 2);
    const group = [p, ...holes.filter(r => pip(...r[0], p))];
    const wx = [], wz = [];
    for (const r of group) { let x = 0, z = 0; for (const q of r) { const a = Math.round((q[0] - h.X0) * h.Q), b = Math.round((q[1] - h.Z0) * h.Q); wx.push(a - x); wz.push(b - z); x = a; z = b; } }
    append('wPoly', [group.length]); append('wRing', group.map(r => r.length)); append('wX', wx); append('wZ', wz); waterPolys.push(group);
  }
}
const waterAt = p => waterPolys.some(group => pipMulti(...p, group)) || original.W.some(w => {
  if (p[0] < w.bb[0] || p[0] > w.bb[2] || p[1] < w.bb[1] || p[1] > w.bb[3]) return false;
  return pipMulti(...p, w.rings.map(r => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]])));
});
let addedCanals = 0;
const riverRoutes = [];
for (const e of read('water')) {
  const tags = e.tags || {}, width = parseFloat(tags.width) || ({ river: 15, canal: 8, stream: 5, drain: 2.5, ditch: 1.5 }[tags.waterway]);
  if (e.type !== 'way' || !e.geometry?.length || !width || tags.tunnel === 'culvert' || tags.tunnel === 'yes') continue;
  const p = simplify(e.geometry.map(project), .3).filter(within);
  if (p.length < 2 || !p.some(q => inArea(...q))) continue;
  if (tags.name && tags.waterway === 'river') riverRoutes.push({ id: e.id, name: tags.name, points: p.map(round) });
  // River polygons already encode the measured shoreline; do not inflate them
  // with a guessed centreline width. Only fill genuinely unmapped narrow gaps.
  let run = [];
  const flush = () => {
    if (run.length > 1 && len(run) > 4) {
      const x = [], z = []; let ax = 0, az = 0;
      for (const q of run) { const a = Math.round((q[0] - h.X0) * h.Q), b = Math.round((q[1] - h.Z0) * h.Q); x.push(a - ax); z.push(b - az); ax = a; az = b; }
      append('cCnt', [run.length]); append('cHw', [Math.round(Math.min(25, width / 2) * 10)]); append('cX', x); append('cZ', z); addedCanals++;
    }
    run = [];
  };
  for (const q of p) { if (waterAt(q)) flush(); else run.push(q); } flush();
}

const footprintGrid = new Grid(32), replacedBuildings = new Set(), replacedShapes = new Set();
for (let i = 0; i < original.nb; i++) {
  const x = original.bx[i], z = original.bz[i]; if (!inArea(x, z)) continue;
  const r = Math.hypot(original.bw[i], original.bd[i]) / 2;
  footprintGrid.add(x - r, z - r, x + r, z + r, { i, x, z, radius: r });
}
const buildingValues = { gCnt: [], gK: [], gX: [], gZ: [] }, buildingSources = [], footprints = [];
const buildings = read('buildings');
const rawLand = read('land'), industrial = rawLand.filter(e => /industrial|port/.test(e.tags?.landuse || '')).flatMap(rings);
const focusReference = JSON.parse(fs.readFileSync('data/hung-phu-reference.json', 'utf8'));
const focusArea = rawLand.find(e => e.id === focusReference.areaOsmWay), focusRings = focusArea ? rings(focusArea) : [];
const bankSource = buildings.find(e => e.id === focusReference.bank.formerBuildingOsmWay);
if (!focusRings.length || !bankSource) throw Error('Missing Hưng Phú reference parcel');
const bankLot = rings(bankSource)[0], bank = { ...focusReference.bank, neighbor: { ...focusReference.bank.neighbor }, point: round(project(focusReference.bank)) };
// The old beer garden covers both the tower and its low-rise neighbour. Anchor
// the entrance to the current business point rather than that obsolete centre.
const [fx, fz] = bank.front, frontX = bank.point[0] + bank.frontOffset[0], frontZ = bank.point[1] + bank.frontOffset[1];
bank.x = frontX - fx * bank.podiumDepth / 2; bank.z = frontZ - fz * bank.podiumDepth / 2;
const bankLocal = (u, v) => [frontX + fz * u + fx * v, frontZ - fx * u + fz * v];
const bankRect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => bankLocal(u, v));
bank.lot = bankRect(...bank.siteBounds).map(round);
bank.streetFronts = [bankRect(-29, -36, -16, 16), bankRect(-25, 0, 50, 16)].map(p => p.map(round));
bank.junctionOpening = { ...bank.junctionOpening, at: bank.point.map((v, i) => v + bank.junctionOpening.offset[i]) };
const relationParts = new Set(buildings.filter(e => e.type === 'relation').flatMap(e => (e.members || []).filter(m => m.type === 'way').map(m => m.ref)));
for (const e of buildings) {
  if (e.id === bank.formerBuildingOsmWay) continue;
  if (e.type === 'way' && relationParts.has(e.id)) continue;
  for (let p of rings(e)) {
    p = simplifyRing(p, .12); if (p.length > 250) p = simplifyRing(p, .6);
    if (p.length < 3 || p.length > 250) continue;
    const box = bbox(p), x = (box[0] + box[2]) / 2, z = (box[1] + box[3]) / 2;
    if (!within([x, z]) || !inArea(x, z) || Math.abs(area2(p)) < 7) continue;
    const tags = e.tags || {}, area = Math.abs(area2(p));
    const type = tags.amenity === 'place_of_worship' || /church|temple/.test(tags.building) ? 7
      : /school|hospital|university|public|police|townhall|college|library/.test(tags.amenity || tags.building) ? 6
      : /industrial|warehouse|hangar/.test(tags.building) || area > 140 && industrial.some(r => pip(x, z, r)) ? 5 : area > 650 ? 4 : area < 26 ? 9 : 1;
    const inFocus = focusRings.some(r => pip(x, z, r));
    const floors = Math.max(1, Math.min(35, parseInt(tags['building:levels']) || Math.round(parseFloat(tags.height) / 3.3) || (type === 4 ? 3 : inFocus && type === 1 && area > 35 ? 3 : 1)));
    buildingValues.gCnt.push(p.length); buildingValues.gK.push(type, floors, Math.floor(hash(e.id) * 255), 15);
    let ax = 0, az = 0;
    for (const q of p) { const a = Math.round((q[0] - h.X0) * h.Q), b = Math.round((q[1] - h.Z0) * h.Q); buildingValues.gX.push(a - ax); buildingValues.gZ.push(b - az); ax = a; az = b; }
    footprints.push(p); buildingSources.push({ type: e.type, id: e.id, name: tags.name || '', levels: tags['building:levels'] || null });
    footprintGrid.query(...box, b => {
      if (pip(b.x, b.z, p) || p.some(q => Math.hypot(q[0] - b.x, q[1] - b.z) < Math.min(b.radius, 4))) replacedBuildings.add(b.i);
    });
    for (const g of original.tG[original.tileOf(x, z)] || []) if (Math.hypot(g.x - x, g.z - z) < 3 && Math.abs(area2(Array.from({ length: g.p.length / 2 }, (_, i) => [g.p[i * 2], g.p[i * 2 + 1]])) - area) < area * .2) replacedShapes.add(g.i);
  }
}
// Remove obsolete procedural shop houses from the photographed forecourt and
// the mapped T-junction's carriageways/sidewalks. Keep their IDs for old saves.
const junctionRoads = original.E.filter(e => ['Quang Trung', 'Lý Thái Tổ'].includes(original.h.names[e.name]));
const junctionClear = (x, z) => Math.hypot(x - frontX, z - frontZ) < 105 && junctionRoads.some(e => {
  for (let k = 1; k < e.n; k++) if (segDist(x, z, e.x[k - 1], e.z[k - 1], e.x[k], e.z[k]) < e.hw + Math.max(e.swL, e.swR) + .6) return true;
  return false;
});
const siteClear = (x, z) => pip(x, z, bank.lot) || pip(x, z, bankLot) || junctionClear(x, z);
for (let i = 0; i < original.nb; i++) {
  const x = original.bx[i], z = original.bz[i];
  if (Math.hypot(x - bank.x, z - bank.z) > 140) continue;
  const s = Math.sin(original.ba[i]), c = Math.cos(original.ba[i]), w = original.bw[i] / 2, d = original.bd[i] / 2;
  if ([[0, 0], [-w, -d], [w, -d], [w, d], [-w, d]].some(([u, v]) => siteClear(x + c * u + s * v, z - s * u + c * v))) replacedBuildings.add(i);
}
for (const g of original.G) if (pip(g.x, g.z, bankLot) || pip(g.x, g.z, bank.lot)) replacedShapes.add(g.i);
const customBuilding = (p, floors) => {
  const index = original.G.length + buildingValues.gCnt.length;
  buildingValues.gCnt.push(p.length); buildingValues.gK.push(0x18, floors, 170, 15);
  let ax = 0, az = 0;
  for (const q of p) { const x = Math.round((q[0] - h.X0) * h.Q), z = Math.round((q[1] - h.Z0) * h.Q); buildingValues.gX.push(x - ax); buildingValues.gZ.push(z - az); ax = x; az = z; }
  footprints.push(p); return index;
};
bank.collisionShape = customBuilding(bankRect(-bank.podiumWidth / 2, -bank.podiumDepth, bank.podiumWidth / 2, 0), bank.floors);
const neighbor = bank.neighbor;
neighbor.collisionShape = customBuilding(bankRect(neighbor.centerU - neighbor.width / 2, neighbor.frontV - neighbor.depth, neighbor.centerU + neighbor.width / 2, neighbor.frontV), 1);
for (const [name, values] of Object.entries(buildingValues)) append(name, values);

const LW = Math.round((X1 - h.X0) / h.LC), LH = Math.round((Z1 - h.Z0) / h.LC), land = new Raster(LW, LH);
const knownLand = new Raster(LW, LH);
land.d.fill(4);
for (let y = 0; y < h.LH; y++) land.d.set(S.land.subarray(y * h.LW, (y + 1) * h.LW), y * LW);
const pixel = p => [(p[0] - h.X0) / h.LC, (p[1] - h.Z0) / h.LC];
const landSources = [];
for (const e of rawLand) {
  const tags = e.tags || {};
  const kind = tags.landuse === 'farmland' || tags.landuse === 'farmyard' ? 3
    : /orchard|forest|plant_nursery/.test(tags.landuse) || /wood|scrub/.test(tags.natural) ? 4
    : /grass|meadow|recreation_ground/.test(tags.landuse) || /park|pitch|garden|playground/.test(tags.leisure) ? 2
    : /industrial|commercial|retail|port/.test(tags.landuse) ? 1
    : tags.landuse === 'residential' ? 5 : tags.amenity === 'marketplace' ? 6 : null;
  if (kind == null) continue;
  for (const p of rings(e)) { const b = bbox(p); if (!inArea((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)) continue; land.poly([p.map(pixel)], kind); knownLand.poly([p.map(pixel)], 1); landSources.push(e.id); }
}
for (const e of roads.slice(baseRoadCount)) for (let i = 1; i < e.pts.length; i++) land.line(...pixel(e.pts[i - 1]), ...pixel(e.pts[i]), (e.meta[3] / 10 + 2) / h.LC, 1);
for (const p of footprints) land.poly([p.map(pixel)], 1);
S.land = land.d;
S.caiRangLand = knownLand.d;

const pois = read('pois').filter(e => {
  const c = e.center || e; return c.lat != null && inArea(...project(c));
}).map(e => ({ osm: `${e.type}/${e.id}`, name: e.tags.name, kind: e.tags.amenity || e.tags.tourism || e.tags.place || e.tags.leisure || e.tags.shop,
  at: round(project(e.center || e)), lat: (e.center || e).lat, lon: (e.center || e).lon }));
for (const p of pois) if (!h.labels.some(l => l[0] === p.name && Math.hypot(l[2] - p.at[0], l[3] - p.at[1]) < 100)) h.labels.push([p.name, p.kind, ...p.at.map(Math.round)]);
const piers = read('shore').filter(e => e.geometry?.length > 1).map(e => ({ id: e.id, area: e.tags.area === 'yes' || e.geometry.length > 3 && e.nodes?.[0] === e.nodes?.at(-1), width: parseFloat(e.tags.width) || 2,
  points: e.geometry.map(project).map(round) })).filter(e => e.points.some(p => within(p) && inArea(...p)));
const wanted = [676720858, 4220621789, 11617175975, 11917437223, 14263544277, 14263544313, 13951524513, 13369868357, 1455139596, 1216627817, 597864136];
const spots = [];
function spot(id, name, target, sub, osm) {
  let best = null, dist = Infinity;
  segments.query(target[0] - 220, target[1] - 220, target[0] + 220, target[1] + 220, s => {
    if (s.e.meta[0] > 8 || s.e.heights.length) return;
    const a = s.a, b = s.b, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    const t = Math.max(.05, Math.min(.95, ((target[0] - a[0]) * dx + (target[1] - a[1]) * dz) / L ** 2));
    for (const side of [-1, 1]) {
      const off = s.e.meta[3] / 10 + .8, p = [a[0] + dx * t + dz / L * off * side, a[1] + dz * t - dx / L * off * side];
      const d = Math.hypot(p[0] - target[0], p[1] - target[1]);
      if (d >= dist || waterAt(p) || footprints.some(r => { const box = bbox(r); return p[0] >= box[0] && p[0] <= box[2] && p[1] >= box[1] && p[1] <= box[3] && pip(...p, r); })) continue;
      const blocked = footprintGrid.query(p[0] - 1, p[1] - 1, p[0] + 1, p[1] + 1, b => {
        if (replacedBuildings.has(b.i)) return false;
        const dx = p[0] - b.x, dz = p[1] - b.z, sn = Math.sin(original.ba[b.i]), cs = Math.cos(original.ba[b.i]);
        return Math.abs(dx * cs - dz * sn) < original.bw[b.i] / 2 + .6 && Math.abs(dx * sn + dz * cs) < original.bd[b.i] / 2 + .6;
      });
      if (blocked) continue;
      best = p; dist = d;
    }
  });
  spots.push({ id: 'cr-' + id, name, sub, m: round(target), ...(best ? { at: [...round(best), ...round(target), 4] } : { fly: [target[0], 45, target[1] + 60, 180, -25] }), ...(osm ? { osm } : {}) });
}
spot('noi', 'Chợ nổi Cái Răng', market, 'Ghe hàng trên sông Cần Thơ; vị trí đại diện của khu chợ');
spot('nam-a', bank.name, bank.point, 'Tòa Royal · Lý Thái Tổ · KDC Hưng Phú 1');
for (const id of wanted) {
  const p = pois.find(p => p.osm.endsWith('/' + id));
  if (p) spot(id, p.name, p.at, 'Cái Răng · ' + ({ marketplace: 'Chợ', bus_station: 'Bến xe', attraction: 'Điểm tham quan', quarter: 'Khu dân cư', suburb: 'Khu dân cư', neighbourhood: 'Khu dân cư', hospital: 'Cơ sở y tế', townhall: 'Công trình công cộng', place_of_worship: 'Cơ sở tín ngưỡng' }[p.kind] || 'Địa điểm'), p.osm);
}
const port = read('land').find(e => e.tags?.name === 'Cảng Cái Cui');
if (port) { const b = bbox(rings(port).flat()); spot('cui', 'Cảng Cái Cui', [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], 'Khu cảng bên sông Hậu', 'way/' + port.id); }
for (const name of ['Cầu Cái Răng', 'Cầu Ba Láng', 'Cầu Cái Răng Bé', 'Cầu Cái Chanh', 'Võ Nguyên Giáp', 'Đường Nam Sông Hậu']) {
  const e = roads.filter(e => h.names[e.name] === name).sort((a, b) => len(b.pts) - len(a.pts))[0];
  if (e) { const p = e.pts[Math.floor(e.pts.length / 2)]; spot('road-' + name, name, p, 'Cái Răng · Đường và cầu theo OpenStreetMap'); }
}
h.NX = Math.max(h.NX, NX); h.NZ = Math.max(h.NZ, NZ); h.LW = LW; h.LH = LH;
h.caiRang = { version: 1, boundaryBox: boundaryBox.map(v => Math.round(v)), districts: districts.map(d => ({ ...d, rings: d.rings.map(r => r.map(round)) })),
  replacedBuildings: [...replacedBuildings], replacedShapes: [...replacedShapes], piers, riverRoutes,
  pois: pois.map(p => [p.name, p.kind, ...p.at]),
  bank, focusAreas: [{ name: focusReference.name, rings: focusRings.map(r => r.map(round)) }],
  market: round(market), sourceTimestamp: source.sources.roads.timestamp };
const sec = [], chunks = []; let off = 0;
for (const name of Object.keys(S)) {
  const array = S[name], pad = (4 - off % 4) % 4;
  if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; }
  sec.push([name, array.constructor.name, off, array.length]); const b = Buffer.from(array.buffer, array.byteOffset, array.byteLength); chunks.push(b); off += b.length;
}
h.sec = sec;
const head = Buffer.from(JSON.stringify(h)), pre = Buffer.alloc(8); pre.write('TDO1'); pre.writeUInt32LE(head.length, 4);
const output = Buffer.concat([pre, head, Buffer.alloc((4 - (8 + head.length) % 4) % 4, 32), ...chunks]);
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'city.bin'), output); fs.writeFileSync(path.join(OUT, 'city.gz'), zlib.gzipSync(output, { level: 9 }));
fs.writeFileSync(path.join(OUT, 'cai-rang-places.json'), JSON.stringify(spots));
const report = { ...source, projection: { LA0, LO0, MX, MZ }, baseRevision, baseSha256: createHash('sha256').update(base).digest('hex'),
  scope: 'Former Cai Rang district: current Cai Rang and Hung Phu wards; floating market waterfront included.',
  stats: { addedRoads, splitRoads: roads.length - baseRoadCount - addedRoads, actualBuildings: buildingSources.length, customBuildings: 2, replacedBuildings: replacedBuildings.size, replacedShapes: replacedShapes.size, addedWaterPolygons: waterPolys.length, addedCanals, pointsOfInterest: pois.length, piers: piers.length, destinations: spots.length, NX: h.NX, NZ: h.NZ },
  accuracy: { measured: ['OSM road alignments', 'OSM riverbanks', 'OSM building footprints', 'OSM administrative boundaries', 'OSM named places'],
    inferred: ['Untagged building heights and facade appearance', 'Untagged road widths and bridge elevations', 'Existing procedural filler houses', 'Boat positions and produce', 'Representative floating market point: 10.0050, 105.7460'] },
  marketReference: 'https://xtour.travel/places/cai-rang-floating-market', focusReference, roadWayIds: [...new Set(roadSources)], buildings: buildingSources, landWayIds: [...new Set(landSources)], pois };
fs.writeFileSync(path.join(OUT, 'cai-rang-sources.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.stats, null, 2));
console.log('Map:', (output.length / 1e6).toFixed(2), 'MB');
