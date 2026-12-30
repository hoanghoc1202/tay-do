// Cho từng loại xe chạy trên bãi trống rồi in số đo: tăng tốc, thắng, ôm cua, drift. Không cần mở trình duyệt.
import '../src/core.js';
import { Ride, KINDS } from '../src/drive.js';

const land = { hit: () => 0, prop: () => 0, floor: () => 0 }, dt = 1 / 60, deg = 180 / Math.PI;
const start = (kind, v = 0) => {
  const r = new Ride(kind, 0, 0, 0);
  r.on = true;
  r.rider = 1;
  r.vz = r.v = v;
  return r;
};
const run = (r, seconds, c) => {
  for (let i = 0; i < seconds * 60; i++) r.step(dt, c, land, null);
  return r;
};
const angle = r => (Math.atan2(r.slip, r.v) * deg).toFixed(0);

for (const kind of process.argv[2]?.split(',') || ['sedan', 'suv', 'transit', 'lux', 'sport', 'ga', 'so', 'pkl']) {
  let r = start(kind), t = 0;
  while (r.v < 60 / 3.6 && t < 30) {
    run(r, dt, { gas: 1, turn: 0 });
    t += dt;
  }
  run(r, 25, { gas: 1, turn: 0 });
  const top = r.v * 3.6;
  r = start(kind, 60 / 3.6);
  while (r.v > .1) run(r, dt, { gas: -1, turn: 0 });
  console.log(`${KINDS[kind].name}: 0-60 mất ${t.toFixed(1)} giây, tối đa ${top.toFixed(0)} km/h, đang 60 thắng dừng trong ${r.z.toFixed(1)} m`);
  r = run(start(kind, 14), 1, { gas: .5, turn: 1 });
  console.log(`  bẻ lái hết cỡ 1 giây ở 50 km/h: quay ${(r.yaw * deg).toFixed(0)} độ`);
  if (KINDS[kind].type === 'car') {
    r = run(start(kind, 16), .55, { gas: 1, turn: 1, hb: 1 });
    const held = [];
    for (let i = 0; i < 6; i++) held.push(angle(run(r, .3, { gas: 1, turn: 1 })));
    console.log(`  drift, góc trượt: ${held.join(' ')} độ; nhả lái 1 giây còn ${angle(run(r, 1, { gas: 1, turn: 0 }))} độ`);
  }
}
