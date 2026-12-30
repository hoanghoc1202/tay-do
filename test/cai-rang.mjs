// Geographic coverage, old-save compatibility, navigation and playable arrivals.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { City } from '../src/city.js';
import { adorn } from '../src/places.js';
import { World } from '../src/world.js';
import { houseAt, tile } from '../src/tilegen.js';
import { nearRoad, route } from '../src/route.js';
import { fields, at } from '../src/ground.js';
import { Life } from '../src/life.js';
import { caiRangDistrict, caiRangWater } from '../src/cairang.js';

const decode = b => new City(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const bytes = fs.readFileSync('data/city.bin'), city = decode(bytes);
const report = JSON.parse(fs.readFileSync('data/cai-rang-sources.json'));
assert.deepEqual(report.focusReference, JSON.parse(fs.readFileSync('data/hung-phu-reference.json')), 'Generated provenance differs from the reference configuration');
const before = decode(execFileSync('git', ['show', report.baseRevision + ':data/city.bin'], { maxBuffer: 64 * 1024 * 1024 }));
assert.deepEqual(zlib.gunzipSync(fs.readFileSync('data/city.gz')), bytes);
assert.equal(city.nb, before.nb, 'Original building IDs must not change');
for (const property of ['bx', 'bz', 'ba', 'bw', 'bd', 'bk']) assert.deepEqual(city[property], before[property]);
assert.deepEqual(city.h.shapes, before.h.shapes, 'Ninh Kieu landmarks must stay in place');
for (let i = 0; i < before.G.length; i++) assert.deepEqual(city.G[i].p, before.G[i].p);
for (const district of city.h.caiRang.districts) for (const ring of district.rings) for (const p of ring)
  assert.ok(city.tileOf(...p) >= 0, district.name + ' is clipped at the world border');
assert.equal(city.G.length - before.G.length, report.stats.actualBuildings + report.stats.customBuildings);
assert.ok(city.E.length > before.E.length + 400);
assert.ok(city.h.caiRang.districts.some(d => d.name === 'Phường Cái Răng'));
assert.ok(city.h.caiRang.districts.some(d => d.name === 'Phường Hưng Phú'));
adorn(city);
const world = Object.assign(Object.create(World.prototype), { city });
const spots = JSON.parse(fs.readFileSync('data/cai-rang-places.json'));
for (const p of spots) {
  assert.ok(city.tileOf(...p.m) >= 0, p.name + ': marker outside map');
  if (!p.at) continue;
  const [x, z] = p.at;
  assert.notEqual(world.floor(x, z, 0), null, p.name + ': arrival in water');
  assert.equal(houseAt(city, x, z, .3), -1, p.name + ': arrival inside a building');
  assert.ok(nearRoad(city, x, z), p.name + ': no nearby route');
}
const root = nearRoad(city, 60, 5).e, connected = new Set([root.a, root.b]), queue = [...connected];
for (let i = 0; i < queue.length; i++) for (const e of city.node[queue[i]]) {
  if (e.cls > 7 || e.custom) continue;
  for (const n of [e.a, e.b]) if (!connected.has(n)) { connected.add(n); queue.push(n); }
}
for (const name of ['Ba Láng', 'Thường Thạnh', 'Cảng Cái Cui', 'Bến xe Trung tâm tp.Cần Thơ', 'Cầu Cái Chanh']) {
  const spot = spots.find(p => p.name === name), road = nearRoad(city, ...spot.at.slice(0, 2)).e;
  assert.ok(connected.has(road.a) || connected.has(road.b), name + ': disconnected from Ninh Kieu');
  assert.ok(route(city, 60, 5, ...spot.at.slice(0, 2)).length > 2, name + ': navigation fell back to a straight line');
}
assert.ok(city.caiRang.boats.length >= 30, 'Market lacks moored produce boats');
for (const b of city.caiRang.boats) assert.ok(caiRangWater(city, b.x, b.z, 2), 'Market boat is on land');
const life = new Life(city);
assert.ok(life.b.length > 20, 'No additional river traffic');
for (const b of life.b.filter(b => b.l)) for (let s = 0; s < b.l.L * 2; s += 12) {
  const p = life.at(b, s); assert.ok(world.wet(p.x, p.z), 'River traffic crosses dry land');
}
for (const name of ['Chợ nổi Cái Răng', 'Ba Láng', 'Cảng Cái Cui', 'Cầu Cái Chanh']) {
  const p = spots.find(p => p.name === name), result = tile(city, city.tileOf(...p.at), 0);
  assert.ok(result.m.nv > 0, name + ': empty visible geometry');
  assert.ok(result.inst.every(Number.isFinite), name + ': invalid instance positions');
}
const bank = city.h.caiRang.bank;
assert.equal(bank.floors, 12);
assert.equal(city.skipG.has(bank.collisionShape), false);
assert.equal(houseAt(city, bank.x, bank.z, .3), -2, 'Custom bank has no collision footprint');
const [fx, fz] = bank.front, frontX = bank.x + fx * bank.podiumDepth / 2, frontZ = bank.z + fz * bank.podiumDepth / 2;
const local = (u, v) => [frontX + fz * u + fx * v, frontZ - fx * u + fz * v];
assert.ok(Math.hypot(frontX - bank.point[0], frontZ - bank.point[1]) < 5, 'Entrance is no longer anchored to the business location');
// A player can walk along both photographed street fronts without hitting the
// obsolete procedural shop houses. Sample the actual playable collision map.
for (let u = -23; u <= 49; u += 1) assert.equal(houseAt(city, ...local(u, 6), .3), -1, 'Blocked Ly Thai To forecourt at ' + u);
for (let v = -30; v <= 6; v += 1) assert.equal(houseAt(city, ...local(-22, v), .3), -1, 'Blocked Quang Trung frontage at ' + v);
assert.equal(houseAt(city, ...local(bank.neighbor.centerU, bank.neighbor.frontV - bank.neighbor.depth / 2), .3), -2, 'Blue-roof neighbour has no collision');
const bankRoad = nearRoad(city, ...local(0, 31)).e;
assert.equal(city.h.names[bankRoad.name], 'Lý Thái Tổ');
assert.equal(houseAt(city, ...local(0, 31), .3), -1, 'Procedural house blocks the junction');
const junction = bank.junctionOpening.at, roadField = fields(city, city.tileOf(...junction), 129, 1);
for (const [dx, dz] of [[0, 0], [-3, 0], [3, 0], [0, -3], [0, 3]])
  assert.ok(at(roadField, roadField.Ra, junction[0] + dx, junction[1] + dz) < 0, 'False island remains in the open junction');
const bankTile = tile(city, city.tileOf(bank.x, bank.z), 0);
assert.ok(bankTile.m.y1 > 49, 'Bank tower or roof lettering is missing');
const landIndex = (Math.floor((bank.z - city.Z0) / city.h.LC) * city.h.LW) + Math.floor((bank.x - city.X0) / city.h.LC);
assert.ok(city.landKnown[landIndex], 'Known urban land cover was lost');
console.log(`Cái Răng: địa giới đầy đủ, giữ ID cũ, đường nối Ninh Kiều, ${spots.length} điểm đến an toàn, ghe trong sông và tháp Nam Á Bank đều ổn.`);
