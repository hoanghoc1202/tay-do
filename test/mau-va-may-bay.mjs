// Run with node --test test/mau-va-may-bay.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { Hero } from '../src/hero.js';
import { Fight } from '../src/fight.js';
import { MOVES } from '../src/combatmoves.js';
import { Airplane } from '../src/airplane.js';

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
  const a = new Airplane(1);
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
