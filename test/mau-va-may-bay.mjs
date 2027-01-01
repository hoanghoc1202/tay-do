// Run with node --test test/mau-va-may-bay.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { Hero } from '../src/hero.js';
import { Fight } from '../src/fight.js';
import { MOVES } from '../src/combatmoves.js';
import { Airplane } from '../src/airplane.js';
import { a350Meshes } from '../src/aircraftmodel.js';
import { airfieldPoint, AIRPORT_SPOT, airportPavementFloor, APRON_Y, RUNWAY_LENGTH, terminalPoint } from '../src/airfield.js';
import { terminalBlocked, terminalFloor } from '../src/airportterminal.js';

test('Xe tông trừ máu một lần cho mỗi lần va chạm, kể cả khi lùi', () => {
  let fainted = 0;
  const h = new Hero({ clock: 0, faint: () => fainted++ });
  const car = {}, impact = (z, speed, y = 0, previous = z) => h.trafficImpact(car, 0, y, z, 0, speed, [.9, 2], 0, previous);
  impact(0, 0); impact(0, 18, 6);
  assert.equal(h.hp, 100);
  impact(4, 12, 0, -4);
  assert.equal(h.hp, 70);
  h.st = 'foot';
  impact(0, 12);
  assert.equal(h.hp, 70);
  impact(9, 8);
  impact(0, -20);
  assert.equal(h.hp, 20);
  assert.equal(h.fl.dir, Math.PI);
  h.damage(50); h.damage(50);
  assert.equal(h.hp, 0);
  assert.equal(fainted, 1);
});

test('Người bị đánh phản đòn, người đứng xem không tham chiến', () => {
  let finish;
  const town = { say() {}, panic() {} };
  const G = { hero: new Hero({}), clock: 0, town, after: (_, f) => { finish = f; }, fx: { dust() {} } };
  const make = id => ({
    id, x: 100, y: 0, z: 100, yaw: 0, st: 'walk', hp: 3, q: [],
    b: { play(name) { this.act = { name }; } }
  });
  const attacked = make(1), other = make(2);
  Object.assign(G.hero, { x: 100, z: 101 });
  const fight = new Fight(G);
  fight.land(attacked, [0, -1], 'jab', MOVES.jab, 1);
  assert.equal(attacked.st, 'fight');
  assert.equal(other.st, 'walk');
  attacked.fs.stag = 0;
  fight.blow(attacked, 'jab', G.hero);
  finish();
  assert(G.hero.hp < 100);
});

test('Máy bay phải đủ tốc độ mới cất cánh, có thể rẽ, hạ cánh, dừng và rời ghế', () => {
  const W = { floor: () => .08, flightBlocked: () => false, city: { X0: -11000, Z0: -8500, NX: 140, NZ: 140, T: 128 } };
  const h = new Hero({ W, loose: { drop() {} }, ui: { toast() {} } });
  h.G.P = { put: (x, z, yaw, _, y) => h.place(x, z, yaw, y) };
  h.free = () => true;
  const a = new Airplane(0);
  a.board(h);
  const step = (seconds, f, r, up) => {
    for (let i = 0; i < seconds * 60; i++) a.step(h, 1 / 60, { f, r, up });
  };
  step(1, 1, 0, 1);
  assert(a.grounded);
  step(6, 1, 0, 1);
  assert(!a.grounded && a.y > 12);
  a.leave(h);
  assert.equal(h.st, 'pilot');
  const yaw = a.yaw;
  step(2, 0, 1, 0);
  assert(Math.abs(a.yaw - yaw) > .4);
  step(30, -.3, 0, -.3);
  assert(a.grounded);
  step(10, -1, 0, 0);
  a.leave(h);
  assert.equal(h.st, 'foot');
  assert.equal(h.plane, null);
  assert(a.nearby(h));
});

test('Sân bay đặt đường băng, đường lăn và điểm lên máy bay trên cùng mặt bằng', () => {
  const a = airfieldPoint(0, 0), b = airfieldPoint(0, RUNWAY_LENGTH);
  assert(Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - 3000) < .001);
  for (const p of [[0, 2900], [-100, 1565], [-302, 1610]])
    assert.equal(airportPavementFloor(...airfieldPoint(...p)), APRON_Y);
  assert.equal(airportPavementFloor(...airfieldPoint(30, 1500)), null);
  const [x, z] = AIRPORT_SPOT.at;
  const player = { x, z, y: APRON_Y };
  const planes = [0, 1, 2].map(i => new Airplane(i));
  assert.equal(planes.find(p => p.nearby(player))?.model, 'vietnam-airlines');
  assert(planes.every(p => !p.blocks(x, z, .35, APRON_Y)));
});

test('Các mức chi tiết của A350 dùng cùng kích thước, trục và điểm chạm đất', () => {
  const asset = readFileSync(new URL('../data/a350.gz', import.meta.url));
  const levels = a350Meshes(Uint8Array.from(gunzipSync(asset)).buffer);
  const counts = levels.map(mesh => mesh.cnt[0]);
  assert(counts[0] > counts[1] && counts[1] > counts[2]);
  for (const mesh of levels) {
    const vertex = new Int16Array(mesh.vb);
    let span = 0, nose = 0, tail = 0, noseWheel = 0;
    for (let i = 0; i < vertex.length; i += 12) {
      span = Math.max(span, Math.abs(vertex[i]) * mesh.sc);
      const z = vertex[i + 2] * mesh.sc;
      nose = Math.max(nose, z);
      tail = Math.min(tail, z);
      if (vertex[i + 1] * mesh.sc < .01) noseWheel = Math.max(noseWheel, z);
    }
    assert.equal(mesh.y0, 0);
    assert(Math.abs(span * 2 - 43.14) < .15);
    assert(Math.abs(nose - 22.25) < .1 && Math.abs(tail + 22.25) < .1);
    assert(noseWheel > 14, 'The nose gear must point in the direction of travel');
  }
  const plane = new Airplane(0);
  const s = Math.sin(plane.yaw), c = Math.cos(plane.yaw);
  const blocked = (x, z) => plane.blocks(plane.x + x*c + z*s, plane.z - x*s + z*c, .3, APRON_Y);
  assert(blocked(6.48, 6.5));
  assert(!blocked(6.48, -.8));
});

test('Cửa ga đến cho phép đi bộ và lối dốc nối hai tầng của nhà ga', () => {
  let y = .12;
  for (let v = 52; v >= 17; v -= .25) {
    const p = terminalPoint(77, v);
    const f = terminalFloor(...p, y);
    assert(f != null && f >= y - .01 && f <= y + .08);
    assert(!terminalBlocked(...p, .34, y));
    y = f;
  }
  assert.equal(y, 5.6);
  assert(!terminalBlocked(...terminalPoint(0, 80), .34, .12));
  assert(terminalBlocked(...terminalPoint(12, 80), .34, .12));
  assert.equal(terminalFloor(...terminalPoint(0, 94), 8.1).toFixed(2), '8.03');
});
