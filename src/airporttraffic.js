import { Body, headM, pal } from './anim.js';
import { Ride } from './drive.js';
import { airfieldPoint, terminalPoint } from './airfield.js';
import { DEPARTURES_Y } from './airportgate.js';

const land = (u, v, y = .12) => [...terminalPoint(u, v), y];
const air = (u, v, y = .08) => [...airfieldPoint(u, v), y];
const T = DEPARTURES_Y;
const TERMINAL_STOP = air(-461.5, 1628, 0);
const APRON_STOP = air(-358, 1572);
const departure = [
  TERMINAL_STOP, land(47, 89), land(0, 85), land(0, 52), land(77, 54),
  land(77, 52), land(77, 18, T), land(74.5, 16, T), land(74.5, 24.7, T), land(16, 24.7, T),
  land(16, 19.5, T), land(42, 17, T), land(42, 4.5, T), land(35, 4.5, T)
];
const arrivals = [
  APRON_STOP, land(1, -1), land(1, 18), land(12, 19), land(8, 26),
  land(9, 50), land(0, 62), land(0, 83), land(20, 90), land(48, 90), TERMINAL_STOP
];
const buses = [
  [
    air(-710, 1557, 0), air(-650, 1566, 0), air(-602, 1579, 0), air(-591, 1610, 0),
    air(-590, 1643, 0), air(-573, 1668, 0), air(-522, 1674, 0), air(-468, 1655, 0),
    air(-460, 1628, 0), air(-459, 1594, 0), air(-461, 1500, 0), air(-481, 1468, 0),
    air(-551, 1465, 0), air(-590, 1488, 0), air(-593, 1532, 0), air(-653, 1562, 0), air(-710, 1557, 0)
  ],
  [
    air(-398, 1695), air(-366, 1690), air(-357, 1668), air(-357, 1611), air(-357, 1572),
    air(-357, 1500), air(-357, 1468), air(-364, 1449), air(-372, 1453), air(-365, 1480),
    air(-365, 1560), air(-365, 1666), air(-372, 1690), air(-398, 1695)
  ]
];

// Use distances to keep the same pace on short and long segments.
function journey(points, speed, stops = {}) {
  let start = 0;
  const legs = points.slice(1).map((b, i) => {
    const a = points[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const wait = stops[i] || 0, moving = Math.hypot(dx, dz) / speed;
    const leg = { start, end: start + wait + moving, wait, a, b, yaw: Math.atan2(dx, dz) };
    start = leg.end;
    return leg;
  });
  return { legs, duration: start, speed };
}
function onJourney(path, time) {
  const leg = path.legs.find(l => time < l.end);
  if (time < 0 || !leg) return null;
  const elapsed = time - leg.start - leg.wait;
  const k = Math.max(0, elapsed / (leg.end - leg.start - leg.wait));
  const [x, z, y] = leg.a.map((a, i) => a + (leg.b[i] - a) * k);
  return { x, z, y, yaw: leg.yaw, v: elapsed > 0 ? path.speed : 0 };
}

const kinds = ['nam1', 'nu1', 'nam2', 'nu4', 'nam3', 'nu5'];
const colors = [[.18, .43, .62], [.72, .28, .32], [.52, .55, .39], [.74, .74, .68], [.12, .32, .33]];
class Passenger {
  constructor(i, path, offset, gate) {
    this.i = i;
    this.kind = kinds[i % kinds.length];
    this.body = new Body(this.kind.startsWith('nu') ? 'f' : 'm', { ph: i * .51 });
    this.path = path;
    this.offset = offset;
    this.gate = gate;
    this.M = new Float32Array(12);
    this.B = new Float32Array(12);
    this.palette = [[1, 1, 1], colors[i % colors.length], [.12, .16, .19], [.04, .035, .029], [.3, .33, .35], [1, 1, 1], [.2, .24, .35], [.58, .67, .72]];
  }
  step(dt, time, boarding, curb, apron) {
    const { path, gate } = this;
    const period = path.duration + 13;
    const queue = path.legs.at(-1).start - (this.i % 5) * 1.1;
    const previous = this.at ?? (time + this.offset) % period;
    const at = (previous + dt) % period;
    const arriving = gate == null;
    const hasShuttle = arriving ? apron : curb;
    if ((at < previous || this.waitingForShuttle) && !hasShuttle) {
      this.waitingForShuttle = true;
      this.at = 0;
      this.pose = null;
      return;
    }
    this.waitingForShuttle = false;
    const stop = arriving ? path.duration - .11 * (this.i % 5 + 1) : queue;
    const waiting = arriving ? !curb : !boarding[gate];
    this.at = waiting && previous <= stop ? Math.min(at, stop) : at;
    this.pose = onJourney(path, this.at);
    if (this.pose && this.at < at) this.pose.v = 0;
  }
  draw(A, dt) {
    const p = this.pose;
    if (!p) return;
    const { x, y, z, yaw, v } = p;
    const d = Math.hypot(x - A.cam[0], y - A.cam[1], z - A.cam[2]);
    if (d > 100 || !A.sees(x, y + .85, z, 1.25)) return;
    const row = A.put(A.kind[this.kind], x, y, z);
    if (row < 0) return;
    headM(yaw, 0, 0, [0, 0, 0], this.M);
    this.body.foot(dt, { v, turn: 0, acc: 0 });
    this.body.solve(A.D, row, this.M, dt);
    pal(A.D, row, this.palette, 0);
    if (d > 36 || this.i % 3 === 2) return;
    const sx = x + Math.cos(yaw) * .38 - Math.sin(yaw) * .42;
    const sz = z - Math.sin(yaw) * .38 - Math.cos(yaw) * .42;
    const bag = A.put(A.rides['airport-bag'], sx, y, sz, .8);
    if (bag >= 0) {
      headM(yaw, v > 0 ? -.19 : 0, 0, [0, 0, 0], this.B);
      A.D.set(this.B, bag);
    }
  }
}

export class AirportTraffic {
  constructor(G) {
    this.G = G;
    const groups = [[departure, { 10: 2, 11: 5 }], [arrivals, { 2: 4 }]];
    this.passengers = groups.flatMap(([points, stops], group) => Array.from({ length: group ? 7 : 12 }, (_, i) => {
      // Give groups a little width while keeping them inside doors and ramps.
      const w = (i % 3 - 1) * .49;
      const gate = group ? null : i % 2;
      const way = gate === 1 ? [...points.slice(0, -3), land(67, 17, T), land(67, 5.2, T), land(67, 3.2, T)] : points;
      const path = journey(way.map(([x, z, y]) => [x + w, z + w * .35, y]), 1.15 + (i % 4) * .09, stops);
      return new Passenger(group * 12 + i, path, i * (group ? 4.1 : 4.6) + group * 3, gate);
    }));
    this.shuttles = buses.map((points, i) => ({
      path: journey(points, i ? 6.5 : 8, i ? { 4: 11, 0: 5 } : { 8: 13, 0: 5 }),
      ride: new Ride('transit', ...points[0].slice(0, 2), 0, i ? [.74, .62, .14] : [.09, .42, .49])
    }));
  }
  step(dt, time, boarding) {
    for (const [i, { path, ride }] of this.shuttles.entries()) {
      const p = onJourney(path, (time + 16 * i) % path.duration);
      if (!p) continue;
      ride.x = p.x;
      ride.z = p.z;
      const delta = p.yaw - ride.yaw;
      ride.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 8);
      ride.roadY = ride.y = p.y;
      ride.v = p.v;
      ride.on = true;
      ride.lit[0] = 1;
      ride.pose(dt, this.G.W);
    }
    const stoppedAt = (i, [x, z]) => {
      const { ride } = this.shuttles[i];
      return ride.v === 0 && Math.hypot(ride.x - x, ride.z - z) < 6;
    };
    const curb = stoppedAt(0, TERMINAL_STOP), apron = stoppedAt(1, APRON_STOP);
    for (const person of this.passengers) person.step(dt, time, boarding, curb, apron);
  }

  draw(A, dt, env) {
    for (const person of this.passengers) person.draw(A, dt);
    for (const { ride } of this.shuttles) {
      const d = Math.hypot(ride.x - A.cam[0], ride.z - A.cam[2]);
      if (d > 210) continue;
      ride.draw(A, env.night);
      ride.lights(A, env.night);
      if (d < 80) ride.shade(A);
    }
  }
}
