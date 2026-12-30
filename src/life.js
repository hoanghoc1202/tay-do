// Boats that travel up and down the river, water hyacinth drifting with the tide.
import { Line, SHIP, LOTUS_AT } from './places.js';
import { M } from './models.js';
import { Rng, clamp } from './util.js';
import { caiRangWater } from './cairang.js';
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
    // Sample real river centrelines, splitting at dry gaps. Returning along the
    // same safe corridor avoids crossing banks at a route's end or a sharp bend.
    let extra = 0;
    for (const river of city.h.caiRang?.riverRoutes || []) {
      if (!/Sông Cần Thơ|Rạch Ba Láng|Rạch Cái Cui|Cái Răng Bé/.test(river.name) || extra >= 18) continue;
      const path = new Line(river.points), runs = [];
      let run = [];
      for (let s = 0; s <= path.L; s += 16) {
        const p = path.at(s);
        if (caiRangWater(city, p.x, p.z, 5)) run.push([p.x, p.z]);
        else { if (run.length >= 8) runs.push(run); run = []; }
      }
      if (run.length >= 8) runs.push(run);
      for (const points of runs) {
        if (extra >= 18) break;
        const route = new Line(points), n = Math.min(3, Math.max(1, Math.floor(route.L / 550)));
        for (let i = 0; i < n && extra < 18; i++, extra++)
          this.b.push({ id: extra % 3 ? M.VOLAI : M.TOUR, v: 2.2 + R.n() * 1.7, half: 3.6, u: route.L * (i + .3) / n, d: 0, s: R.i(253), col: 0xffffff, ph: R.n() * 6, l: route });
        this.h.push({ u: route.L * .6, d: 0, r: R.n() * 6, sc: .9, s: R.i(253), l: route });
      }
    }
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
    const path = o.l || this.l, L = path.L;
    u = ((u % (2 * L)) + 2 * L) % (2 * L);
    const s = u < L ? u : 2 * L - u,
      e = Math.min(u < L ? L - u : u - L, u < L ? u : 2 * L - u),
      k = clamp(e / 45, 0, 1),
      side = u < L ? 1 : -1;
    return path.at(s, -side * o.d * Math.sin(k * 1.5708));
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
      const path = o.l || this.l;
      o.u = (o.u + dt * .35) % path.L;
      const p = path.at(o.u, o.d);
      put(M.HYA, p.x, -1.3 + Math.sin(time * .9 + o.r) * .02, p.z, o.r + time * .01, o.sc, 0xffffff, o.s);
    }
    for (const s of this.st) put(...s);
    return A.subarray(0, n);
  }
}
