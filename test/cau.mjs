import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { City } from '../src/city.js';
import { World } from '../src/world.js';
import { Ride } from '../src/drive.js';
import { adorn } from '../src/places.js';
import { pointAt } from '../src/ground.js';
import { tile } from '../src/tilegen.js';
import { M } from '../src/models.js';
import { bridgeSpans, underBridge } from '../src/bridges.js';

const bytes = readFileSync(new URL('../data/city.bin', import.meta.url));
const city = new City(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
adorn(city);
const world = Object.assign(Object.create(World.prototype), { city, T: new Map() });
const roads = city.E.filter(e => e.br && e.h && e.cls <= 7 && !e.custom);
for (const e of roads) {
  for (let s = 0; s <= e.L; s += 2) {
    const p = pointAt(e, s), y = world.floor(p.x, p.z, p.y);
    assert(y != null, `Hở mặt cầu ở đường ${e.i}, mốc ${s}`);
    assert(Math.abs(y - p.y) < 1.05, `Mặt cầu nhảy cao độ ở đường ${e.i}, mốc ${s}`);
  }
}

// Low bridge approaches exercise the scenery placed below, where tall objects used to pierce the deck.
const reviewed = new Set();
const tall = new Set([M.POLE, M.POLET, M.LAMP2, M.LAMPS, M.LAMPA, M.LAMPB, M.TLIGHT]);
const reviewTile = t => {
  if (reviewed.has(t)) return;
  reviewed.add(t);
  const spans = bridgeSpans(city, t);
  const instances = tile(city, t, 0).inst;
  world.T.set(t, [{ inst: instances }]);
  for (let i = 0; i < instances.length; i += 8) {
    const id = instances[i], x = instances[i + 1], y = instances[i + 2], z = instances[i + 3];
    if (id <= M.CONE || tall.has(id))
      assert(!underBridge(spans, x, z, y), `Cây hoặc cột xuyên qua mặt cầu ở ô ${t}`);
  }
};

for (const name of ['Cầu Cần Thơ', 'Cầu Cái Răng', 'Cầu Cái Sơn']) {
  const lanes = roads.filter(e => city.names[e.name] === name).sort((a, b) => b.L - a.L);
  const main = lanes[0];
  assert(main, 'Không tìm thấy ' + name);
  const routes = [[main, false]];
  if (!main.ow) routes.push([main, true]);
  else {
    const other = lanes.find(e => e !== main && e.L > main.L * .7 &&
      Math.hypot(e.x[0] - main.x[main.n - 1], e.z[0] - main.z[main.n - 1]) < 40);
    if (other) routes.push([other, false]);
  }
  for (const [e, reverse] of routes) {
    for (const s of [8, e.L * .21, e.L * .5, e.L * .79, e.L - 8]) {
      const p = pointAt(e, s);
      reviewTile(city.tileOf(p.x, p.z));
    }
    const start = reverse ? e.L - 5 : 5;
    const end = reverse ? 6 : e.L - 6;
    const p = pointAt(e, start), yaw = Math.atan2(p.ux, p.uz) + (reverse ? Math.PI : 0);
    const car = new Ride('sedan', p.x, p.z, yaw);
    car.y = p.y;
    let s = start;
    for (let i = 0; i < Math.ceil(e.L * 11) + 1200 && Math.abs(s - end) > 2; i++) {
      // Follow the bridge lane by steering the real vehicle toward a point ahead.
      while ((reverse ? s > end : s < end)) {
        const q = pointAt(e, s), dot = (car.x - q.x) * q.ux + (car.z - q.z) * q.uz;
        if ((reverse ? -1 : 1) * dot < .5) break;
        s += reverse ? -1 : 1;
      }
      const target = pointAt(e, Math.max(1, Math.min(e.L - 1, s + (reverse ? -11 : 11))));
      const angle = Math.atan2(target.x - car.x, target.z - car.z) - car.yaw;
      const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
      const floor = world.floor(car.x, car.z, car.roadY ?? car.y);
      assert(floor != null && Math.abs(car.y - floor) < .8, name + ': xe lọt khỏi mặt cầu ở ' + s);
      car.step(1 / 60, { gas: car.v < 18 ? 1 : -.08, turn: Math.max(-1, Math.min(1, turn * 2)) }, world);
    }
    assert(Math.abs(s - end) <= 2, name + ': xe không chạy qua hết mặt cầu, ' + JSON.stringify({
      reverse, s, end, x: car.x, z: car.z, y: car.y, speed: car.v, hit: car.hit?.p, blocked: car.free(world, car.x, car.z, car.yaw)
    }));
  }
}
console.log(`Kiểm tra ${roads.length} mặt cầu, vị trí cây/cột, và lái xe hai chiều qua Cầu Cần Thơ, Cầu Cái Răng, Cầu Cái Sơn.`);
