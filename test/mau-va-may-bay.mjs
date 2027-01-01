// Run with node --test test/mau-va-may-bay.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { Hero } from '../src/hero.js';
import { Fight } from '../src/fight.js';
import { MOVES } from '../src/combatmoves.js';
import { Airplane } from '../src/airplane.js';
import { a350Meshes, a321Meshes } from '../src/aircraftmodel.js';
import { airfieldPoint, AIRPORT_SPOT, airportPavementFloor, APRON_Y, RUNWAY_LENGTH, terminalPoint, TERMINAL_SPOT } from '../src/airfield.js';
import { ARRIVALS_Y, DEPARTURES_Y, TICKET_DESK } from '../src/airportgate.js';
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

test('Đi qua cửa nhà ga mới, lên thang cuốn và tới quầy 15', () => {
  let previous = TERMINAL_SPOT.at.slice(0, 2);
  let height = terminalFloor(...previous, 0);
  for (const target of [[32, -40.4], [17, -39], [17, -22.8], [19.52, -19], TICKET_DESK]) {
    const end = terminalPoint(...target);
    const steps = Math.ceil(Math.hypot(end[0] - previous[0], end[1] - previous[1]) * 8);
    for (let i = 1; i <= steps; i++) {
      const [x, z] = previous.map((n, j) => n + (end[j] - n) * i / steps);
      const floor = terminalFloor(x, z, height);
      assert(floor != null && Math.abs(floor - height) < .1);
      assert(!terminalBlocked(x, z, .3, height));
      height = floor;
    }
    previous = end;
  }
  assert.equal(height, DEPARTURES_Y);
  assert(terminalBlocked(...terminalPoint(26, -43.1), .3, ARRIVALS_Y));
  assert(terminalBlocked(...terminalPoint(19.52, 5), .3, DEPARTURES_Y));
  assert.equal(terminalFloor(...terminalPoint(0, 0), DEPARTURES_Y), ARRIVALS_Y);
  assert.equal(terminalFloor(...terminalPoint(32, -46.5), DEPARTURES_Y).toFixed(3), '5.565');
});

test('Mô hình Vietjet xuất từ Blender giữ đúng sải cánh và trục trên cả ba mức chi tiết', () => {
  const asset = readFileSync(new URL('../data/vietjet.gz', import.meta.url));
  const levels = a321Meshes(Uint8Array.from(gunzipSync(asset)).buffer);
  assert(levels[0].cnt[0] > levels[1].cnt[0] && levels[1].cnt[0] > levels[2].cnt[0]);
  for (const mesh of levels) {
    const vertices = new Int16Array(mesh.vb);
    const normals = new Int8Array(mesh.vb), colors = new Uint8Array(mesh.vb);
    const windshieldSides = new Set();
    let span = 0, nose = 0, tail = 0, noseWheel = 0;
    for (let i = 0; i < vertices.length; i += 12) {
      const x = vertices[i] * mesh.sc, j = i * 2;
      span = Math.max(span, Math.abs(x));
      const z = vertices[i + 2] * mesh.sc;
      nose = Math.max(nose, z);
      tail = Math.min(tail, z);
      if (vertices[i + 1] * mesh.sc < .01) noseWheel = Math.max(noseWheel, z);
      if (z > 18 && colors[j + 16] === 30 && colors[j + 17] === 49 && colors[j + 18] === 64) {
        assert(x * normals[j + 8] >= 0, 'Kính buồng lái phải hướng ra ngoài');
        windshieldSides.add(Math.sign(x));
      }
    }
    assert.equal(mesh.y0, 0);
    assert(Math.abs(span * 2 - 35.80) < .02);
    assert(Math.abs(nose - tail - 44.51) < .02 && noseWheel > 16);
    assert(windshieldSides.has(-1) && windshieldSides.has(1));
  }
});
