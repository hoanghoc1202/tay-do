// Boats that travel up and down the river, water hyacinth drifting with the tide.
import { Line, SHIP, LOTUS_AT } from './places.js';
import { M } from './models.js';
import { Rng, clamp } from './util.js';
const RIVER = [[-330, 900], [0, 705], [104, 500], [140, 300], [170, 100], [196, 0], [256, -100], [350, -205], [490, -300], [660, -400], [800, -545]];
const KIND = [[M.TOUR, 3.3, 6.4, 5], [M.GHE, 2.3, 7.4, 4], [M.VOLAI, 7.5, 3.6, 4], [M.SAMPAN, 1.1, 2.6, 4]];
export class Life {
  constructor(city) {
    const R = new Rng(21), l = this.l = new Line(RIVER, 70), P = city.places;
    this.b = [];
    for (const [id, v, half, n] of KIND)
      for (let i = 0; i < n; i++)
        this.b.push({ id, v: v * R.r(.85, 1.15), half, u: R.n() * l.L * 2, d: R.r(18, 46), s: R.i(253), col: 0xffffff, ph: R.n() * 6 });
    this.ship = { id: M.CRUISE, v: 1.7, half: 23, u: l.L * .28, d: 34, s: 3, col: 0xffffff, ph: 0 };
    this.h = [];
    for (let i = 0; i < 34; i++)
      this.h.push({ u: R.n() * l.L, d: R.r(-84, 84), r: R.n() * 6, sc: R.r(.8, 2), s: R.i(253) });
    const st = this.st = [];
    const c = P.quay.at(SHIP.s, SHIP.d);
    st.push([M.CRUISE, c.x, -1.3, c.z, Math.atan2(c.ux, c.uz), 1, 0xffffff, 7]);
    for (const s of LOTUS_AT) {
      const p = P.foot.at(s);
      st.push([M.LOTUS, p.x, p.y, p.z, 0, 1, 0xffffff, 1]);
    }
    this.a = new Float32Array((this.b.length + 1 + this.h.length + st.length) * 8);
    this.w = new Float32Array(64);
    this.nw = 0;
    const A = this.still = new Float32Array(st.length * 8);
    st.forEach((v, i) => A.set(v, i * 8));
  }
  at(o, u) {
    const L = this.l.L;
    u = ((u % (2 * L)) + 2 * L) % (2 * L);
    const s = u < L ? u : 2 * L - u,
      e = Math.min(u < L ? L - u : u - L, u < L ? u : 2 * L - u),
      k = clamp(e / 45, 0, 1),
      side = u < L ? 1 : -1;
    return this.l.at(s, -side * o.d * Math.sin(k * 1.5708));
  }
  // bring a tour boat to the pier for a passenger
  call() {
    const b = this.b[0], [, s] = this.l.near(98, 60);
    b.u = s;
    b.d = 26;
    b.x = null;
    return b;
  }
  step(dt, time, hour) {
    const A = this.a;
    let n = 0, w = 0;
    const put = (id, x, y, z, r, sc, col, sd) => {
      A[n] = id;
      A[n + 1] = x;
      A[n + 2] = y;
      A[n + 3] = z;
      A[n + 4] = r;
      A[n + 5] = sc;
      A[n + 6] = col;
      A[n + 7] = sd;
      n += 8;
    };
    const go = o => {
      o.u += o.v * dt;
      const p = this.at(o, o.u), q = this.at(o, o.u + 1.5), dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1;
      o.x = p.x;
      o.z = p.z;
      o.rot = Math.atan2(dx, dz);
      put(o.id, p.x, -1.3 + Math.sin(time * 1.1 + o.ph) * .035, p.z, o.rot + Math.sin(time * .7 + o.ph) * .012, 1, o.col, o.s);
      if (w < 16) {
        this.w[w * 4] = p.x - dx / l * o.half * .8;
        this.w[w * 4 + 1] = p.z - dz / l * o.half * .8;
        this.w[w * 4 + 2] = dx / l * o.v;
        this.w[w * 4 + 3] = dz / l * o.v;
        w++;
      }
    };
    if (hour > 17.2 && hour < 22.5) go(this.ship);
    for (const o of this.b) go(o);
    this.nw = w;
    for (const o of this.h) {
      o.u = (o.u + dt * .35) % this.l.L;
      const p = this.l.at(o.u, o.d);
      put(M.HYA, p.x, -1.3 + Math.sin(time * .9 + o.r) * .02, p.z, o.r + time * .01, o.sc, 0xffffff, o.s);
    }
    for (const s of this.st) put(...s);
    return A.subarray(0, n);
  }
}
