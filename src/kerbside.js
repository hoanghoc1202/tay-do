// Medians, light arches, whitewashed trunks, gutters and drains: the parts that tell one street from the next.
import { at, pointAt } from './ground.js';
import { F, G, Frame } from './mesh.js';
import { L } from './layers.js';
import { M } from './models.js';
import { hash } from './util.js';
const { min, max, abs, sin, cos, atan2, PI, ceil } = Math;
export const PAVES = {
  grey: ['PGREY', [226, 226, 226]],
  brick: ['PBRICK', [214, 214, 210]],
  beige: ['PAVE', [226, 206, 190]],
  check: ['PCHECK', [232, 226, 214]],
  lock: ['PLOCK', [220, 220, 216]],
  cement: ['CONCRETE', [190, 186, 177]]
};
export function whitewash(m, x, z, k) {
  m.g = G.DETAIL;
  m.mat(L.WHITE, [222, 220, 210]);
  m.cyl(x, .12, z, .43 * k, .55, .385 * k, 9, false);
  m.cyl(x, .55, z, .385 * k, 1.15, .335 * k, 9, false);
}
const face = (m, p, n, u, v, a0 = 200, a1 = 255) => {
  const [a, b, c, d] = p,
    x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    y = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
    k = (x[1] * y[2] - x[2] * y[1]) * n[0] + (x[2] * y[0] - x[0] * y[2]) * n[1] + (x[0] * y[1] - x[1] * y[0]) * n[2];
  k > 0 ? m.quad(...a, ...b, ...c, ...d, 0, 0, u, v, a0, a1) : m.quad(...b, ...a, ...d, ...c, 0, 0, u, v, a0, a1);
};
// one long clipped hedge; each carriageway builds the half on its own side
function hedge(e, Z, f, m, here, q0, q1, st, h, ins, ly, col) {
  let on = 0;
  const cut = [];
  const P = q => {
    const a = pointAt(e, q), o = d => [a.x + a.uz * d, a.z - a.ux * d], i = o(e.hw + ins), c = o(e.hw + e.med / 2 + .28), c0 = o(e.hw + e.med / 2);
    return { a, i, c, hh: h * (.94 + .1 * hash(e.i, q / st | 0)), t: o(e.hw + ins + .13), c0, ok: at(f, f.Ra, c0[0], c0[1]) > e.med / 2 - .75 };
  };
  m.g = G.SOLID;
  m.mat(ly, col, F.SWAY);
  m.sw = 2;
  let p = P(q0);
  for (let q = q0; q < q1 - .5; q += st) {
    const r = P(min(q1, q + st)), l = min(q1, q + st) - q;
    if (p.ok && r.ok && here((p.c0[0] + r.c0[0]) / 2, (p.c0[1] + r.c0[1]) / 2)) {
      cut.push(q, q + l);
      const y0 = .1, hh = p.hh, h2 = r.hh, b = .11, n = [-p.a.uz, 0, p.a.ux], V = (w, y) => [w[0], y, w[1]];
      // side, clipped round shoulder, top
      face(m, [V(p.i, y0), V(r.i, y0), V(r.i, y0 + h2 - b), V(p.i, y0 + hh - b)], n, l / 1.4, hh / 1.4, 110, 235);
      face(m, [V(p.i, y0 + hh - b), V(r.i, y0 + h2 - b), V(r.t, y0 + h2), V(p.t, y0 + hh)], [n[0] * .7, .7, n[2] * .7], l / 1.4, .12, 235, 255);
      face(m, [V(p.t, y0 + hh), V(r.t, y0 + h2), V(r.c, y0 + h2), V(p.c, y0 + hh)], [0, 1, 0], l / 1.4, (e.med / 2 - ins) / 1.4, 240, 255);
      if (!on)
        face(m, [V(p.i, y0), V(p.c, y0), V(p.c, y0 + hh), V(p.i, y0 + hh - b)], [-p.a.ux, 0, -p.a.uz], .8, hh / 1.4, 120, 235);
      on = 1;
      if (q + st >= q1 - .5)
        face(m, [V(r.i, y0), V(r.c, y0), V(r.c, y0 + h2), V(r.i, y0 + h2 - b)], [r.a.ux, 0, r.a.uz], .8, hh / 1.4, 120, 235);
    } else on = 0;
    p = r;
  }
  m.sw = 0;
  // sprigs that break the clipped edge
  if (st > 6) return;
  m.g = G.CUT;
  m.mat(ly === L.HEDGER ? L.FLOWER : L.LEAF3, ly === L.HEDGER ? [255, 225, 220] : [84, 122, 56], F.LEAF | F.SWAY);
  m.sw = 6;
  for (let q = q0 + .2, k = 0; q < q1 - .3; q += .21, k++) {
    const g = cut.findIndex((v, i) => !(i & 1) && q > v + .12 && q < cut[i + 1] - .12);
    if (g < 0) continue;
    const r = P(q);
    if (!r.ok) continue;
    const h1 = hash(e.i, k), h2 = hash(k, e.i + 7), a = h1 * 6.28, s = .10 + .08 * h2, y = .1 + h * .97, t = k % 3 === 0 ? h2 : .03, side = k % 3 === 2, x = r.i[0] + (r.c[0] - r.i[0]) * t, z = r.i[1] + (r.c[1] - r.i[1]) * t,
      dx = side ? r.a.ux * s : cos(a) * s, dz = side ? r.a.uz * s : sin(a) * s, y0 = side ? .1 + h * (.25 + .6 * h2) : y;
    const n = [side ? -r.a.uz * .8 : 0, .6, side ? r.a.ux * .8 : 0], I = [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].map(([u, v, U, V]) => m.v(x + dx * u, y0 + s * v, z + dz * u, ...n, U, V, v < 0 ? 190 : 255));
    m.tri(I[0], I[1], I[2]);
    m.tri(I[0], I[2], I[3]);
  }
  // a strip of flowers and low plants at the foot of the hedge, in runs of one colour
  for (let q = q0 + .3, k = 0; q < q1 - .3; q += .34, k++) {
    const g = cut.findIndex((v, i) => !(i & 1) && q > v + .1 && q < cut[i + 1] - .1);
    if (g < 0) continue;
    const r = P(q), h1 = hash(e.i + 3, k), h2 = hash(k, e.i + 11), run = hash(e.i, q / 7 | 0), fl = run < .7;
    if (!r.ok || h1 < .12) continue;
    m.mat(fl ? L.FLOWER : L.TUFT, fl ? run < .25 ? [255, 214, 90] : run < .45 ? [255, 255, 255] : [255, 190, 205] : [150, 186, 96], F.LEAF | F.SWAY);
    const s = (fl ? .15 : .19) * (.8 + .5 * h2), o = ins * (.40 + .24 * h1), x = r.i[0] - r.a.uz * o, z = r.i[1] + r.a.ux * o;
    for (const t of [h1 * 3.1, h1 * 3.1 + 1.57]) {
      const dx = cos(t) * s, dz = sin(t) * s, I = [[-1, 0, 0, 0], [1, 0, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].map(([u, v, U, V]) => m.v(x + dx * u, .1 + s * 1.5 * v, z + dz * u, -r.a.uz * .4, .9, r.a.ux * .4, U, V, v ? 255 : 150));
      m.tri(I[0], I[1], I[2]);
      m.tri(I[0], I[2], I[3]);
    }
  }
  m.sw = 0;
}
export function median(city, e, Z, f, m, lod, { put, here, lights }) {
  if (e.h || !e.med) return;
  const w = e.med,
    half = e.a < e.b ? 0 : .5,
    L2 = e.L,
    step = lod ? 12 : 4,
    G1 = L.HEDGE,
    GR = [168, 184, 138],
    every = (d, fn) => {
      for (let k = 0, q = 3 + d * half * 1; q < L2 - 3; q += d, k++) {
        const a = pointAt(e, q), o = e.hw + w / 2, x = a.x + a.uz * o, z = a.z - a.ux * o;
        if (here(x, z) && at(f, f.Ra, x, z) > w / 2 - .75) fn(x, z, a, k, q);
      }
    };
  if (w > 1.6) {
    const e0 = 2.5, e1 = L2 - 2.5;
    if (Z.med === 'hedge') {
      hedge(e, Z, f, m, here, e0, e1, step, .85, min(.55, w * .2), G1, GR);
      every(26, (x, z, a, k) => put(k & 1 ? M.BONSAI : M.BUSH, x, k & 1 ? .85 : .5, z, k, k & 1 ? 1.5 : 1.1));
    }
    else if (Z.med === 'low') {
      hedge(e, Z, f, m, here, e0, e1, step, .3, .3, G1, [176, 190, 140]);
      every(9, (x, z, a, k) => { if (k % 5 < 3) put(M.CONE, x, .2, z, k, .5 + hash(k, e.i) * .12); });
    }
    else if (Z.med === 'phuong') {
      hedge(e, Z, f, m, here, e0, e1, step, .5, min(.5, w * .2), Z.mh && Z.mh[0] > 180 ? L.HEDGER : G1, Z.mh && Z.mh[0] > 180 ? [255, 236, 232] : GR);
      every(17, (x, z, a, k) => put(M.PHUONG, x, .12, z, k * 2.3 + e.i, .74 + hash(k, e.i) * .2));
    }
    else if (Z.med === 'topiary') {
      for (let q = 6 + half * 9; q < L2 - 12; q += 18)
        hedge(e, Z, f, m, here, q, q + 8.5, lod ? 8.5 : 4.25, .62, min(.7, w * .24), G1, GR);
      every(18, (x, z, a, k, q) => {
        const p = pointAt(e, min(L2 - 3, q + 12.6 + half * 0)), o = e.hw + w / 2;
        put(k % 3 === 2 ? M.BALL : M.CONE, p.x + p.uz * o, .13, p.z - p.ux * o, k, k % 3 === 2 ? 1.1 : .8);
      });
    }
    else if (Z.med === 'cone') {
      every(9, (x, z, a, k) => put(M.CONE, x, .1, z, k, 1.05 + hash(k, e.i) * .35));
      if (!lod)
        every(4.2, (x, z, a, k) => {
          for (const o of [-.28, .28])
            put(k & 1 ? M.FLOWERBED : M.SHRUB, x + a.uz * w * o, .13, z - a.ux * w * o, k * 1.7, .8);
        });
    }
    else if (Z.med === 'round')
      every(13, (x, z, a, k) => put(k % 5 === 4 ? M.SAO : M.ME, x, .1, z, k * 2 + e.i, (k % 5 === 4 ? .42 : .50 + hash(k, e.i) * .1) * (Z.mz || 1)));
    else if (Z.med === 'big') {
      every(34, (x, z, a, k) => put(k & 1 ? M.SAO : M.BANG, x, .1, z, k + e.i, .82 + hash(k, e.i) * .2));
      every(20, (x, z, a, k) => put(M.CONE, x, .1, z, k, .72));
    }
    else
      every(10, (x, z, a, k) => {
        const c = k % 4 < 2;
        put(c ? M.ROYAL : k % 4 === 2 ? M.BALL : M.FLOWERBED, x, .14, z, k, c ? .8 + hash(k, e.i) * .15 : 1.15);
      });
    if (Z.ml)
      every(56, (x, z, a) => {
        const r = atan2(a.uz, -a.ux);
        put(M.LAMP2, x, .12, z, r);
        for (const s of [1, -1])
          lights.push(x + a.uz * 2.6 * s, 8.6, z - a.ux * 2.6 * s, 1, .80, .52, 19, 0);
      });
  } else if (!lod) {
    if (Z.med === 'rail')
      every(4.4, (x, z, a) => {
        m.g = G.DETAIL;
        const n = 6;
        for (let i = 0; i < n; i++) {
          m.mat(L.WHITE, i & 1 ? [204, 40, 34] : [240, 240, 236]);
          m.cyl(x, i * .15, z, .055, (i + 1) * .15, .055, 7, i === n - 1);
        }
        const b = [x + a.ux * 2.2, z + a.uz * 2.2];
        if (at(f, f.Ra, b[0], b[1]) < w / 2 - .75) return;
        m.mat(L.WHITE, [44, 92, 168]);
        for (const y of [.42, .74]) m.tube([[x - a.ux * 2.2, y, z - a.uz * 2.2], [b[0], y, b[1]]], .022, 5);
        m.mat(L.WHITE, [208, 44, 38]);
        const H = new Frame(m, b[0], b[1], -a.uz, a.ux), N = 12;
        for (const s of [1, -1]) {
          const c = m.v(b[0] - a.uz * .03 * s, .58, b[1] + a.ux * .03 * s, -a.uz * s, 0, a.ux * s, .5, .5);
          let pr = -1;
          for (let i = 0; i <= N; i++) {
            const t = i / N * PI * 2 * s,
              v = m.v(b[0] - a.uz * .03 * s + a.ux * cos(t) * .15, .58 + sin(t) * .15, b[1] + a.ux * .03 * s + a.uz * cos(t) * .15, -a.uz * s, 0, a.ux * s, .5, .5);
            if (i) m.tri(c, v, pr);
            pr = v;
          }
        }
      });
  }
}
// concrete gutters, drain grates, square manhole slabs, damp patches and long mended trenches
export function gutters(city, t, e, Z, m, bar, s0, s1) {
  const here = (x, z) => city.tileOf(x, z) === t,
    CO = [170, 168, 162],
    q4 = (a, nx, nz, u0, u1, v0, v1, y, ly, c) => {
      const g = (u, v) => [a.x + nx * u + a.ux * v, y, a.z + nz * u + a.uz * v];
      m.mat(ly, c, F.ROAD | F.WET);
      m.quad(...g(u0, v0), ...g(u1, v0), ...g(u1, v1), ...g(u0, v1), 0, 0, (u1 - u0) / 3, (v1 - v0) / 3);
    };
  if (Z.as && !e.h)
    for (let q = s0; q < s1; q += 8) {
      const a = pointAt(e, q), r = min(s1, q + 8), b = pointAt(e, r);
      if (!here((a.x + b.x) / 2, (a.z + b.z) / 2)) continue;
      const g = (p, u) => [p.x - p.uz * u, .0045, p.z + p.ux * u], w = e.hw - .02;
      m.mat(L.ASPHALT, Z.as, F.ROAD | F.WET);
      m.quad(...g(a, -w), ...g(a, w), ...g(b, w), ...g(b, -w), 0, q / 4, w / 2, r / 4);
    }
  for (const [sw, s] of [[e.swL, -1], [e.swR, 1]])
    if (sw > 1.2) {
      for (let q = s0; q < s1; q += 8) {
        const a = pointAt(e, q), b = pointAt(e, min(s1, q + 8));
        if (!here((a.x + b.x) / 2, (a.z + b.z) / 2)) continue;
        const o0 = (e.hw - .34) * s,
          o1 = (e.hw + .02) * s,
          lo = min(o0, o1),
          hi = max(o0, o1),
          g = (p, u) => [p.x - p.uz * u, .0085, p.z + p.ux * u];
        m.mat(L.CONCRETE, CO, F.ROAD | F.WET);
        m.quad(...g(a, lo), ...g(a, hi), ...g(b, hi), ...g(b, lo), 0, 0, .1, (min(s1, q + 8) - q) / 4);
      }
      if (Z.gr)
        for (let q = s0 + 5 + 9 * hash(e.i, s); q < s1 - 2; q += 19 + 8 * hash(e.i, q | 0)) {
          const a = pointAt(e, q), nx = -a.uz, nz = a.ux;
          if (!here(a.x + nx * e.hw * s, a.z + nz * e.hw * s)) continue;
          const u0 = (e.hw - .92) * s, u1 = (e.hw - .02) * s, lo = min(u0, u1), hi = max(u0, u1);
          q4(a, nx, nz, lo, hi, -.75, .75, .012, L.CONCRETE, [196, 194, 188]);
          q4(a, nx, nz, lo + .14, hi - .14, -.56, .56, .014, L.WHITE, [30, 31, 33]);
          for (let i = 0; i < 9; i++)
            q4(a, nx, nz, lo + .14, hi - .14, -.54 + i * .125, -.49 + i * .125, .0165, L.WHITE, [92, 92, 94]);
        }
    }
  if (Z.mh2)
    for (let q = s0 + 7 + 8 * hash(e.i, 3); q < s1 - 3; q += 27) {
      const a = pointAt(e, q), nx = -a.uz, nz = a.ux;
      if (!here(a.x, a.z)) continue;
      q4(a, nx, nz, -.85, .85, -.85, .85, .0125, L.CONCRETE, [182, 180, 172]);
      m.mat(L.WHITE, [84, 84, 88], F.ROAD | F.WET);
      for (const [r, c] of [[.44, 58], [.38, 96], [.2, 72], [.15, 100]]) {
        m.r = m.gr = m.b = c;
        const o = m.v(a.x, .0135 + (.45 - r) * .006, a.z, 0, 1, 0, 0, 0);
        let p = -1;
        for (let i = 0; i <= 20; i++) {
          const g = i / 20 * PI * 2, v = m.v(a.x + cos(g) * r, .0135 + (.45 - r) * .006, a.z + sin(g) * r, 0, 1, 0, 0, 0);
          if (i) m.tri(o, v, p);
          p = v;
        }
      }
    }
  if (e.L > 40) {
    const n = Z.pt ? 3 : 1;
    for (let k = 0; k < n; k++)
      if (hash(e.i, k, 91) < (Z.pt ? .9 : .5)) {
        const l = 10 + 26 * hash(e.i, k, 92),
          q = s0 + (s1 - s0 - l) * hash(e.i, k, 93),
          w = .7 + 1.1 * hash(e.i, k, 94),
          o = (e.hw - w) * (hash(e.i, k, 95) * 2 - 1) * .9,
          d = 150 + 70 * hash(e.i, k, 96);
        if (l < s1 - s0)
          for (let v = q; v < q + l; v += 8) {
            const a = pointAt(e, v), b = pointAt(e, min(q + l, v + 8));
            if (!here((a.x + b.x) / 2, (a.z + b.z) / 2)) continue;
            const g = (p, u) => [p.x - p.uz * u, .0078, p.z + p.ux * u];
            m.mat(L.ASPHALT, [d, d, d + 4], F.ROAD | F.WET);
            m.quad(...g(a, o - w / 2), ...g(a, o + w / 2), ...g(b, o + w / 2), ...g(b, o - w / 2), 0, 0, w / 4, (min(q + l, v + 8) - v) / 4);
          }
      }
  }
}
// strings of light figures hung over the busier streets
export function arches(city, e, Z, m, here, s0, s1, lights) {
  const W2 = e.hw + .55, GOLD = [255, 206, 120], PINK = [255, 120, 170];
  for (let q = s0 + 8 + (Z.ar - 20) * hash(e.name, e.i) * .5, k = 0; q < s1 - 6; q += Z.ar, k++) {
    const a = pointAt(e, q);
    if (!here(a.x, a.z)) continue;
    const X = u => a.x - a.uz * u, Zz = u => a.z + a.ux * u;
    m.g = G.SOLID;
    m.mat(L.METAL, [150, 154, 158]);
    for (const s of [1, -1]) m.cyl(X(W2 * s), 0, Zz(W2 * s), .07, 7.5, .05, 7, true);
    m.g = G.DETAIL;
    const T = (P, r, c, g = 200) => {
      m.mat(L.WHITE, c, F.SIGN, g);
      m.tube(P.map(([u, y]) => [X(u), y, Zz(u)]), r, 4);
    };
    T([[-W2, 7.35], [W2, 7.35]], .02, GOLD);
    T([[-W2, 6.75], [W2, 6.75]], .02, GOLD);
    const n = ceil(W2 * 2 / .6), z = [];
    for (let i = 0; i <= n; i++) z.push([-W2 + i * W2 * 2 / n, i & 1 ? 6.75 : 7.35]);
    T(z, .012, [255, 236, 190], 150);
    const N = W2 > 5 ? 3 : 1;
    for (let j = 0; j < N; j++) {
      const c = (j - (N - 1) / 2) * W2 * .62, y = 6.05, S = j === (N - 1) / 2 ? 1.1 : .8;
      for (const [d, h, w] of [[0, 1, .24], [.42, .86, .22], [-.42, .86, .22], [.85, .6, .2], [-.85, .6, .2]]) {
        const P = [];
        for (let i = 0; i <= 8; i++) {
          const t = i / 8 * 2, b = t <= 1 ? t : 2 - t, o = sin(b * PI) * w * (t <= 1 ? 1 : -1), ax = sin(d), ay = cos(d);
          P.push([c + (ax * b * h + ay * o) * S, y - .5 * S + (ay * b * h - ax * o) * S]);
        }
        T(P, .017, PINK);
      }
      T([[c - .8 * S, y - .5 * S], [c, y - .68 * S], [c + .8 * S, y - .5 * S]], .017, [120, 255, 170]);
    }
    lights.push(a.x, 6, a.z, 1, .66, .62, 14, 0);
  }
}
