import { Body, headM, pal } from './anim.js';
import { Ride } from './drive.js';
import { airfieldPoint, terminalPoint } from './airfield.js';
import { AIRPORT_GATES, ARRIVALS_Y, CHECKED_ENTRY, CHECKPOINT, DEPARTURES_Y, SECURITY_PASSAGE, TICKET_STAFF } from './airportgate.js';

const land = (u, v, y = ARRIVALS_Y) => [...terminalPoint(u, v), y];
const air = (u, v, y = .08) => [...airfieldPoint(u, v), y];
const T = DEPARTURES_Y;
const TERMINAL_STOP = land(41, -47.5, .1);
const APRON_STOP = air(-358, 1572);
const departure = [
  TERMINAL_STOP, land(32, -45), land(32, -40.6), land(17, -38.2), land(17, -35.2), land(17, -23.55, T),
  land(17, -19, T), land(41, -19, T), land(43.5, SECURITY_PASSAGE[1], T), land(...SECURITY_PASSAGE, T),
  land(CHECKPOINT[0], -9, T), land(...CHECKPOINT, T), land(...CHECKED_ENTRY, T), land(64, 2, T), land(64, 21, T)
];
const gatePaths = [
  [land(64, 26, T), land(-45, 26, T), land(-82, 19, T), land(-82, 16.25, T)],
  [land(64, 29, T), land(58, 29, T)]
];
const arrivals = [
  land(38, 22), land(31, 11), land(29, -16), land(26, -34), land(32, -40.5), land(32, -45), TERMINAL_STOP
];
const buses = [
  [
    land(0, -192, .08), land(0, -128, .08), land(-82, -128, .08), land(-87, -114, .08),
    land(-87, -63, .08), land(-73, -49, .08), land(-40, -47.5, .08), TERMINAL_STOP,
    land(75, -48, .08), land(87, -65, .08), land(87, -115, .08), land(75, -128, .08),
    land(0, -128, .08), land(0, -192, .08)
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
class AirportPerson {
  constructor(i, kind, shirt) {
    this.kind = kind;
    this.body = new Body(kind.startsWith('nu') ? 'f' : 'm', { ph: i * .51 });
    this.M = new Float32Array(12);
    this.palette = [[1, 1, 1], shirt, [.12, .16, .19], [.04, .035, .029], [.3, .33, .35], [1, 1, 1], [.2, .24, .35], [.58, .67, .72]];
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
    return d;
  }
}

class Passenger extends AirportPerson {
  constructor(i, path, offset, gate) {
    super(i, kinds[i % kinds.length], colors[i % colors.length]);
    this.i = i;
    this.path = path;
    this.offset = offset;
    this.gate = gate;
    this.B = new Float32Array(12);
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
    const d = super.draw(A, dt);
    if (d == null || d > 36 || this.i % 3 === 2) return;
    const { x, y, z, yaw, v } = this.pose;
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
    this.staff = TICKET_STAFF.map(([u, v], i) => {
      const person = new AirportPerson(i, ['nu1', 'nam2', 'nu4'][i], [.09, .31, .46]);
      const [x, z] = terminalPoint(u, v), [dx, dz] = terminalPoint(u, v - 1);
      person.pose = { x, y: T, z, yaw: Math.atan2(dx - x, dz - z), v: 0 };
      return person;
    });
    const groups = [[departure, { 11: 2 }], [arrivals, { 2: 4 }]];
    this.passengers = groups.flatMap(([points, stops], group) => Array.from({ length: group ? 7 : 12 }, (_, i) => {
      // Give groups a little width while keeping them inside doors and ramps.
      const w = (i % 3 - 1) * .32;
      const gate = group ? null : i % 2;
      const way = group ? points : [...points, ...gatePaths[gate], land(...AIRPORT_GATES[gate].point, T)];
      const path = journey(way.map(([x, z, y]) => [x + w, z + w * .35, y]), 1.15 + (i % 4) * .09, stops);
      return new Passenger(group * 12 + i, path, i * (group ? 4.1 : 4.6) + group * 3, gate);
    }));
    this.shuttles = buses.map((points, i) => ({
      path: journey(points, i ? 6.5 : 8, i ? { 4: 11, 0: 5 } : { 7: 13, 0: 5 }),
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
    for (const person of this.staff) person.draw(A, dt);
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
