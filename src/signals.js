// Working traffic lights: the lamps on the poles and the rule the traffic follows.
import { clear, pointAt } from './ground.js';
const { atan2, hypot, abs, PI, cos, sin } = Math;
const CY = 27, GO = 10.5, YE = 2;
export class Signals {
  constructor(city) {
    this.c = city;
    this.N = new Map();
    this.t = 0;
    this.near = [];
  }
  at(n) {
    let v = this.N.get(n);
    if (v !== undefined) return v;
    const c = this.c, N = c.node[n];
    v = null;
    if (N && N.length >= 3) {
      const e = N[0], end = e.a === n ? 0 : e.n - 1, x = e.x[end], z = e.z[end], arms = [];
      for (const q of N) {
        if (q.cls > 7 || q.h || q.custom) continue;
        const a0 = q.a === n,
          i = a0 ? 0 : q.n - 1,
          p = pointAt(q, a0 ? Math.min(q.L, 9) : Math.max(0, q.L - 9)),
          dx = p.x - q.x[i],
          dz = p.z - q.z[i],
          l = hypot(dx, dz) || 1;
        arms.push({ e: q, dx: dx / l, dz: dz / l, out: a0 });
      }
      if (arms.filter(q => q.e.hw >= 3 && q.e.cls <= 4).length >= 3 && arms.some(q => q.e.dens > .4)) {
        const b = arms.find(q => q.e.cls <= 4) || arms[0];
        v = { x, z, off: (n * 7.3) % CY, A: new Map(), L: [] };
        for (const p of arms) {
          const d = clear(c, p.e, n)[0], g = abs(p.dx * b.dx + p.dz * b.dz) > .72 ? 0 : 1;
          v.A.set(p.e, [g, d + 1]);
          if (p.e.cls > 4 || p.e.hw < 3 || (p.e.ow && p.out)) continue;
          const o = p.e.hw + .5, D = d + 2.6;
          v.L.push([x + p.dx * D + p.dz * o, z + p.dz * D - p.dx * o, p.dx, p.dz, g]);
        }
        if (!v.L.length) v = null;
      }
    }
    this.N.set(n, v);
    return v;
  }
  // 0 red, 1 yellow, 2 green
  state(v, g) {
    const t = (this.t + v.off + g * CY / 2) % CY;
    return t < GO ? 2 : t < GO + YE ? 1 : 0;
  }
  // how far the stop line is, or null when the way is free
  stop(e, dir, x, z, f) {
    const v = this.at(dir > 0 ? e.b : e.a);
    if (!v) return null;
    const a = v.A.get(e);
    if (!a) return null;
    const s = this.state(v, a[0]);
    if (s === 2) return null;
    const d = (v.x - x) * f[0] + (v.z - z) * f[1] - a[1];
    return s === 1 && d < 5 ? null : d;
  }
  step(dt, eye, edges) {
    this.t += dt;
    if ((this.s = (this.s || 0) - dt) < 0) {
      this.s = 1.5;
      const S = new Set();
      for (const [e] of edges) for (const n of [e.a, e.b]) S.add(n);
      this.near = [];
      for (const n of S) {
        const v = this.at(n);
        if (v && hypot(v.x - eye[0], v.z - eye[2]) < 150) this.near.push(v);
      }
    }
  }
  draw(A, env) {
    const k = 1 + .5 * env.night;
    for (const v of this.near)
      for (const [x, z, dx, dz, g] of v.L) {
        const s = this.state(v, g),
          c = s === 0 ? [2.6, .16, .10] : s === 1 ? [2.4, 1.3, .12] : [.14, 2.1, .75],
          y = .72 - s * .285;
        for (const [f, w, h] of [[.31, 0, 2.42], [.49, 3.04, 5.27]])
          A.lamp(x + dx * f - dz * w, h + y, z + dz * f + dx * w, c[0], c[1], c[2], .30 * k);
      }
  }
}
