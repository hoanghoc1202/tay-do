import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { City } from '../src/city.js';
import { adorn } from '../src/places.js';
import { World } from '../src/world.js';
import { Ride } from '../src/drive.js';
import { Camp } from '../src/camplive.js';
import { campMesh } from '../src/campbuild.js';
import { CAMP, campPoint, campLocal, TANK_STANDS } from '../src/camp.js';
import { segDist } from '../src/util.js';

const b = gunzipSync(fs.readFileSync('data/city.gz'));
const city = new City(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
adorn(city);
const solids = [];
const mesh = campMesh({ solid: (H, a, b, c, d) => solids.push(H.X((a + b) / 2, (c + d) / 2), H.Z((a + b) / 2, (c + d) / 2), H.fx, H.fz, (b - a) / 2, (d - c) / 2), lamp() {} });
const W = Object.assign(Object.create(World.prototype), { city, solids: new Float32Array(solids), T: new Map() });

test('Cổng, kho và các bãi xe có đường đi thật; tường chặn lối xuyên', () => {
  for (const [u, v] of [[0, 2], [0, -12], [0, -50], [0, -90], [22, -82], [44, -82], [44, -87], [44, -94.5], ...TANK_STANDS]) {
    const p = campPoint(u, v);
    assert.equal(W.hit(...p, .3, .13), false, `Chặn đường ${u}, ${v}`);
    assert.notEqual(W.floor(...p, .13), null);
  }
  for (const [u, v] of [[74.8, -20], [-30, -.2], [35, -84.1], [29.1, -100]]) assert.equal(W.hit(...campPoint(u, v), .3, .13), true);
  assert(mesh.n > 1000);
});

test('Công trình và tường mới ở ngoài phần xe chạy Võ Văn Kiệt', () => {
  const roads = city.E.filter(e => city.names[e.name] === 'Võ Văn Kiệt');
  for (let i = 0; i < solids.length; i += 6) {
    const [x, z, fx, fz, w, d] = solids.slice(i, i + 6);
    for (const [u, v] of [[-w, -d], [w, -d], [-w, d], [w, d]]) {
      const px = x + fz * u + fx * v, pz = z - fx * u + fz * v;
      for (const e of roads) for (let k = 1; k < e.n; k++) assert(segDist(px, pz, e.x[k - 1], e.z[k - 1], e.x[k], e.z[k]) > e.hw + .5, 'Lấn lòng đường');
    }
  }
});

test('Xe tăng chạy, rẽ, lùi và đi qua cổng mà không có giá trị NaN', () => {
  const r = new Ride('tank', ...campPoint(0, -38), Math.atan2(CAMP.fx, CAMP.fz));
  r.pose(.016, W);
  for (let i = 0; i < 160; i++) r.step(1 / 60, { gas: 1, turn: 0, hb: false }, W);
  assert(r.v > 2);
  assert(campLocal(r.x, r.z)[1] > -38);
  for (let i = 0; i < 30; i++) r.step(1 / 60, { gas: 1, turn: .8, hb: false }, W);
  assert(Math.abs(r.yaw - Math.atan2(CAMP.fx, CAMP.fz)) > .01);
  for (let i = 0; i < 400; i++) r.step(1 / 60, { gas: -1, turn: 0, hb: false }, W);
  assert(r.v < 0);
  assert([r.x, r.y, r.z, r.yaw, ...r.M].every(Number.isFinite));
  r.x = CAMP.x; r.z = CAMP.z; r.yaw = Math.atan2(CAMP.fx, CAMP.fz);
  assert.equal(r.free(W, r.x, r.z, r.yaw), null);
});

function game() {
  const [x, z] = campPoint(44, -95);
  const G = { hero: { x, z, y: .13, st: 'foot', hp: 100, cy: 0, cp: 0 }, clock: 0, P: { mode: 'walk' }, mall: {}, online: { active: false }, ui: { toast() {} }, quest: { s: {}, save() {} }, cops: { crime() {} }, town: { men: [], panic() {} }, W, fx: { sparks() {} } };
  G.camp = new Camp(G);
  return G;
}
test('Kho cấp súng, lưu đạn, chặn lấy liên tiếp và giới hạn sức chứa', () => {
  const G = game(), c = G.camp;
  assert(c.interact()); assert.equal(c.inventory.ammo, 60); assert.equal(c.equipped, true);
  c.interact(); assert.equal(c.inventory.ammo, 60);
  for (let i = 0; i < 4; i++) { G.clock += 91; c.interact(); }
  assert.equal(c.inventory.ammo, 180);
  G.hero.x += 30; assert.equal(c.interact(), false);
  G.online.active = true; assert.equal(c.inventory.ammo, undefined, 'Không chia đạn save offline sang online');
});
test('Súng tiêu hao đạn, có hồi bắn, ray dừng ở tường', () => {
  const G = game(), c = G.camp;
  c.interact();
  let point;
  G.fx.sparks = (x, y, z) => point = [x, y, z];
  c.fire(); assert.equal(c.inventory.ammo, 59);
  c.fire(); assert.equal(c.inventory.ammo, 59);
  const [u, v] = campLocal(point[0], point[2]);
  assert(Math.abs(u) < 76 && v > -171, 'Ray phải chạm tường thay vì bay vô hạn');
  c.inventory.ammo = 0; c.cooldown = 0; c.fire(); assert.equal(c.inventory.ammo, 0);
});
