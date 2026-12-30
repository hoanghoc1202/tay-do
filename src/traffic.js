// Motorbikes and cars that drive themselves: keep right, slow for bends, queue, let people cross.
import { Ride } from './drive.js';
import { pointAt, clear } from './ground.js';
import { clamp, lerp } from './util.js';
import { BIKES, CARS_ as CARS, coat } from './fleet.js';
const { sin, cos, abs, min, max, hypot, atan2, PI, exp, sqrt, random } = Math,
  wrap = a => {
    a = (a + PI) % (2 * PI);
    return a < 0 ? a + PI : a - PI;
  },
  pick = a => a[random() * a.length | 0];
const PAINT = [[.62, .02, .02], [.02, .03, .05], [.75, .76, .78], [.03, .10, .30], [.35, .36, .38], [.60, .45, .10], [.12, .02, .02], [.02, .16, .14], [.80, .79, .74]];
const VIV = [[.62, .02, .03], [.78, .40, .01], [.02, .10, .46], [.012, .013, .016], [.80, .81, .82], [.03, .30, .10], [.75, .16, .01], [.20, .04, .34]];
export const paint = k => coat(k) ? pick(coat(k)) : /sport|roadster|lux|pkl|cano/.test(k) ? pick(VIV) : k === 'taxi' ? pick([[.02, .30, .16], [.80, .79, .76], [.78, .52, .04]]) : pick(PAINT);
const flat = { floor: () => 0 };
export class Traffic {
  constructor(town) {
    this.town = town;
    this.W = town.W;
    this.city = town.W.city;
    this.t = 0;
    this.near = [];
    this.cut = new Map();
  }
  drives(e, car) {
    return !e.custom && e.L > 6 && e.hw >= (car ? 2.7 : 1.5) && e.cls <= (car ? 6 : 8);
  }
  lane(e, car) {
    const park = e.cls <= 5 && e.hw > 3.6 ? 2.15 : .55, r = e.hw - park - (car ? 1.0 : .45);
    if (e.ow)
      return car ? clamp(-e.hw * .3 + random() * e.hw * .5, -e.hw + 1.4, max(r, 0)) : lerp(max(0, r - 1.6), max(r, .2), random());
    return car ? clamp(min(r, e.hw * .42), .9, 9) : lerp(max(.6, r - 1.3), max(.7, r), random());
  }
  cutOf(e, n) {
    const k = e.i * 2 + (n === e.a ? 0 : 1);
    let v = this.cut.get(k);
    if (v == null) this.cut.set(k, v = min(clear(this.city, e, n)[0] * .85, e.L * .42));
    return v;
  }
  // points along an edge, on the right-hand side of the direction of travel
  points(e, dir, off, s0) {
    const P = [],
      c0 = this.cutOf(e, dir > 0 ? e.a : e.b),
      c1 = this.cutOf(e, dir > 0 ? e.b : e.a),
      S = [],
      a = s0 ?? c0,
      b = e.L - c1;
    for (let s = a; s < b - 1; s += 7) S.push(s);
    S.push(max(a, b));
    for (const s of S) {
      const p = pointAt(e, dir > 0 ? s : e.L - s);
      P.push([p.x - p.uz * off * dir, p.z + p.ux * off * dir, p.y, e, dir]);
    }
    return P;
  }
  next(e, dir, car) {
    const n = dir > 0 ? e.b : e.a, q = pointAt(e, dir > 0 ? e.L : 0), ax = q.ux * dir, az = q.uz * dir, C = [];
    let sum = 0;
    for (const o of this.city.node[n])
      for (const d of [1, -1]) {
        if ((d > 0 ? o.a : o.b) !== n || (o === e && d === -dir) || (o.ow && d < 0) || !this.drives(o, car)) continue;
        const p = pointAt(o, d > 0 ? 0 : o.L),
          k = p.ux * d * ax + p.uz * d * az,
          w = (k > .7 ? 4 : k > -.5 ? 1 : .05) * (o.cls <= 4 ? 1.6 : 1) * (o.L < 14 ? .6 : 1);
        C.push([o, d, w]);
        sum += w;
      }
    if (!C.length) return !e.ow ? [e, -dir] : null;
    let r = random() * sum;
    for (const c of C) if ((r -= c[2]) <= 0) return c;
    return C[0];
  }
  spawn(first) {
    const T = this.town, c = this.W.city, H = T.eye, car = random() < .24;
    if (!this.near.length) return;
    const N = this.near;
    let r = random() * this.sum, o = null;
    for (const q of N) if ((r -= q[1]) <= 0) {
      o = q[0];
      break;
    }
    if (!o || !this.drives(o, car)) return;
    const dir = o.ow || random() < .5 ? 1 : -1,
      off = this.lane(o, car),
      s = random() * max(1, o.L - 8),
      P = this.points(o, dir, off, s);
    if (P.length < 2) return;
    const [x, z, y] = P[0], d = hypot(x - H[0], z - H[2]);
    if (d > 185 || d < (first ? 18 : 55) || (!first && d < 125 && T.G.R.act.cam && T.G.R.act.sees(x, 1, z, 3))) return;
    for (const v of T.rides) if (hypot(v.x - x, v.z - z) < (car ? 8 : 4.5)) return;
    const kind = random() < (car ? .13 : .05) ? (car ? pick(['sport', 'roadster', 'lux']) : 'pkl') : pick(car ? CARS : BIKES),
      v = T.add(kind, x, z, atan2(P[1][0] - x, P[1][1] - z), paint(kind));
    v.y = y;
    v.yf = v.yb = y;
    v.on = true;
    v.ai = { P, i: 0, car, off, e: o, dir, k: .82 + random() * .36, stop: 0, wait: 0, v: 0 };
    v.v = 5;
    v.pose(.016, flat, { gas: 0 });
    if (!car) T.mount(v);
    else if (kind === 'roadster') {
      T.mount(v);
      for (const m of v.crew) m.mask &= ~2;
    } else v.driver = 1;
    return v;
  }
  scan() {
    const c = this.W.city, H = this.town.eye, S = new Set();
    for (let j = -2; j <= 2; j++)
      for (let i = -2; i <= 2; i++) {
        const t = c.tileOf(H[0] + i * 128, H[2] + j * 128);
        for (const e of c.tE[t] || []) if (this.drives(e, false)) S.add(e);
      }
    this.near = [...S].map(e => {
      const m = pointAt(e, e.L / 2), d = hypot(m.x - H[0], m.z - H[2]);
      return [e, max(0, min(e.L, 200) * (e.cls <= 2 ? 3 : e.cls <= 4 ? 2.4 : e.cls <= 5 ? 1.5 : e.cls === 6 ? .9 : .22) * (d > 260 ? 0 : d < 120 ? 1.6 : 1))];
    }).filter(q => q[1]);
    this.sum = this.near.reduce((a, b) => a + b[1], 0);
  }
  step(dt) {
    const T = this.town, H = T.eye;
    if ((this.t -= dt) < 0) {
      this.t = 1.2;
      this.scan();
    }
    let n = 0;
    for (const v of T.rides)
      if (v.ai) {
        n++;
        const d = hypot(v.x - H[0], v.z - H[2]);
        if (d > 215 || (d > 130 && !T.G.R.act.sees(v.x, 1, v.z, 4) && random() < dt * .3) || v.ai.dead) { v.gone = 1; }
      }
    const want = T.quota[0];
    if (n < want) for (let i = 0; i < (this.full ? 2 : 40); i++) this.spawn(!this.full);
    if (n >= want * .7) this.full = 1;
    for (const v of T.rides) if (v.ai && !v.gone) this.drive(v, dt);
  }
  drive(v, dt) {
    const A = v.ai, T = this.town, f = v.f;
    if (v.pushed) {
      v.pushed = 0;
      A.stun = 1.6;
    }
    if (A.stun > 0) {
      A.stun -= dt;
      v.step(dt, { gas: 0, turn: 0, hb: 1 }, this.W, null);
      A.v = 0;
      return;
    }
    let guard = 0;
    while (A.P.length - A.i < 7 && guard++ < 6) {
      const q = this.next(A.e, A.dir, A.car);
      if (!q) {
        A.end = 1;
        break;
      }
      A.e = q[0];
      A.dir = q[1];
      A.off = this.lane(A.e, A.car);
      A.P.push(...this.points(A.e, A.dir, A.off));
      if (A.i > 30) {
        A.P.splice(0, A.i - 2);
        A.i = 2;
      }
    }
    const P = A.P;
    while (A.i < P.length - 2) {
      const a = P[A.i], b = P[A.i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
      if (((v.x - a[0]) * dx + (v.z - a[1]) * dz) / l2 > 1) A.i++; else break;
    }
    if (A.i >= P.length - 2 && A.end) {
      A.dead = 1;
      return;
    }
    const look = (d) => {
      let a = P[A.i],
        b = P[A.i + 1],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        l = hypot(dx, dz) || 1,
        t = clamp(((v.x - a[0]) * dx + (v.z - a[1]) * dz) / l, 0, l) + d,
        i = A.i;
      while (t > l && i < P.length - 2) {
        t -= l;
        i++;
        a = P[i];
        b = P[i + 1];
        dx = b[0] - a[0];
        dz = b[1] - a[1];
        l = hypot(dx, dz) || 1;
      }
      t = min(t, l) / l;
      return [a[0] + dx * t, a[1] + dz * t, a[2] + (b[2] - a[2]) * t, dx / l, dz / l, a[3]];
    };
    const Ld = 3 + A.v * .55,
      p = look(Ld),
      far = look(Ld + 5 + A.v * .9),
      here = look(0),
      al = wrap(atan2(p[0] - v.x, p[1] - v.z) - v.yaw),
      bend = abs(wrap(atan2(far[3], far[4]) - v.yaw)),
      e = here[5];
    let top = (e.cls <= 2 ? 11.5 : e.cls <= 4 ? 9.5 : e.cls <= 6 ? 7.6 : 3.6) * A.k * (A.car ? .92 : 1);
    top = min(top, lerp(top, 3.1, clamp(bend / 1.1, 0, 1)));
    if (abs(al) > .8) top = min(top, 2.4);
    // red light
    {
      const S = T.G.sig, q = S?.stop(e, P[A.i][4], v.x, v.z, f), l = v.K.half[1];
      A.red = 0;
      if (q != null && q > l - 1.2 && q < 22) {
        const g = q - l - .3;
        top = min(top, g < .15 ? 0 : sqrt(2 * 3 * g));
        if (g < 9) {
          A.red = 1;
          A.wait = 0;
        }
      }
    }
    // whatever is in the way
    A.wait = A.v < .4 ? A.wait + dt : max(0, A.wait - dt * 2);
    const free = A.wait > 7;
    if (A.wait > 9.5) A.wait = 0;
    const w0 = v.K.half[0],
      l0 = v.K.half[1],
      hd = v.yaw + clamp(al, -.5, .5) * .6,
      sx = sin(hd),
      sz = cos(hd),
      gapv = (x, z, w, l, vf, red) => {
        const dx = x - v.x, dz = z - v.z, u = dx * sx + dz * sz;
        if (u < .2 || u > 17) return;
        const q = abs(dx * sz - dz * sx);
        if (q > w + w0 + .22) return;
        const g = u - l - l0 - .9;
        if (red && g < 3) {
          A.red = 1;
          A.wait = 0;
        }
        top = min(top, g < 0 ? 0 : sqrt(2 * 3.4 * g) + max(0, vf) * .8);
      };
    if (!free)
      for (const o of T.rides) {
        if (o === v || o.gone || o.K.type === 'boat' || abs(o.x - v.x) > 18 || abs(o.z - v.z) > 18 || abs(o.y - v.y) > 2.5) continue;
        const c = cos(o.yaw - v.yaw), s = abs(sin(o.yaw - v.yaw));
        if (c < -.6 && o.ai && abs(o.v) > .3) {
          const dx = o.x - v.x, dz = o.z - v.z;
          if (abs(dx * f[1] - dz * f[0]) > .8) continue;
        }
        if (o.ai && s > .5 && o.id < v.id && A.wait > 1.5) continue;
        gapv(o.x, o.z, lerp(o.K.half[0], o.K.half[1], s), lerp(o.K.half[1], o.K.half[0], s), o.v * c, o.ai?.red && c > .7);
      }
    const he = T.G.hero;
    if (T.G.P.mode === 'walk' && !he.ride && he.st !== 'swim' && abs(he.y - v.y) < 2) {
      const t0 = top;
      gapv(he.x, he.z, .45, .35, 0);
      if (top < 1 && t0 > 2 && random() < dt * 1.3) T.horn(v);
    }
    for (const m of T.men)
      if (!m.ride && abs(m.x - v.x) < 13 && abs(m.z - v.z) < 13) gapv(m.x, m.z, .32, .3, 0);
    const v0 = A.v;
    A.v = top > A.v ? min(top, A.v + (A.car ? 2.4 : 3) * dt) : max(top, A.v - 7.5 * dt);
    if (A.v < .05 && top < .1) A.v = 0;
    v.brake = A.v < v0 - .5 * dt || A.v < .1 ? 1 : 0;
    const yr = clamp(2 * sin(al) / Ld * A.v, -2.2, 2.2);
    v.yr = lerp(v.yr, yr, 1 - exp(-dt * 9));
    v.yaw += v.yr * dt;
    v.acc = lerp(v.acc || 0, (A.v - v0) / max(dt, .001), 1 - exp(-dt * 5));
    v.v = A.v;
    v.steer = lerp(v.steer, clamp(Math.atan(v.K.wb * 2 * sin(al) / Ld), -.5, .5), 1 - exp(-dt * 8));
    const g = v.f;
    v.vx = g[0] * A.v;
    v.vz = g[1] * A.v;
    v.x += v.vx * dt;
    v.z += v.vz * dt;
    const sg = bend > .5 ? sign(wrap(atan2(far[3], far[4]) - v.yaw)) : 0;
    v.lit[2] = sg > 0 ? 1 : 0;
    v.lit[3] = sg < 0 ? 1 : 0;
    if (e.h) this.ya = here[2];
    v.pose(dt, e.h ? { floor: () => here[2] } : flat, { gas: 0 });
  }
}
const sign = Math.sign;
