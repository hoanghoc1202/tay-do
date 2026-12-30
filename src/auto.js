// Car bodies built from the traced side outlines in autodata.js: bent cross-sections from nose to tail, glass, lamps and trim laid on the skin.
import { L } from './layers.js';
import { F, G, Frame } from './mesh.js';
import { lerp } from './util.js';
import { SIDE } from './autodata.js';
import { AUTO, FRONT, REAR, sheet, ink, buv, puv } from './fleet.js';
const { sin, cos, abs, max, min, PI, sqrt, sign, pow, hypot } = Math,
  W = [255, 255, 255],
  PNT = F.ATLAS | F.SHINY,
  STEEL = [176, 180, 186],
  GLASS = [20, 26, 31];
const pts = s => s.trim() ? s.trim().split(/\s+/).map(v => v.split(',').map(Number)) : [];
// smooth monotone line through points sorted by the first number
const curve = P => {
  const n = P.length, d = [], t = [];
  for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0] || 1e-6));
  for (let i = 0; i < n; i++)
    t.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => {
    if (x <= P[0][0]) return P[0][1];
    if (x >= P[n - 1][0]) return P[n - 1][1];
    let i = 0;
    while (x > P[i + 1][0]) i++;
    const h = P[i + 1][0] - P[i][0], u = (x - P[i][0]) / h, a = u * u, b = a * u;
    return P[i][1] * (2 * b - 3 * a + 1) + h * t[i] * (b - 2 * a + u) + P[i + 1][1] * (3 * a - 2 * b) + h * t[i + 1] * (b - a);
  };
};
const line = P => x => {
  if (x <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++)
    if (x <= P[i][0])
      return lerp(P[i - 1][1], P[i][1], (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0] || 1e-6));
  return P[P.length - 1][1];
};
const up = P => {
  const Q = P.slice().sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < Q.length; i++) if (Q[i][0] <= Q[i - 1][0]) Q[i][0] = Q[i - 1][0] + 1e-4;
  return Q;
};
const GEO = {};
// measurements in metres, taken from the picture
export function trace(k) {
  if (GEO[k]) return GEO[k];
  const T = SIDE[k],
    C = AUTO[k],
    A = [C.L, C.wf, C.wr, -C.L],
    Z = px => {
      const s = T.X[0] < T.X[3] ? 1 : -1;
      let i = 0;
      while (i < 2 && (px - T.X[i + 1]) * s > 0) i++;
      return A[i] + (A[i + 1] - A[i]) * (px - T.X[i]) / (T.X[i + 1] - T.X[i]);
    },
    Y = py => (T.Y[0] - py) / (T.Y[0] - T.Y[1]) * C.top,
    to = ([x, y]) => [Z(x), Y(y)],
    S = q => pts(T[q]).map(to);
  const n = S('n'),
    h = [n[n.length - 1], ...S('h')],
    s = [h[h.length - 1], ...S('s')],
    r = [s[s.length - 1], ...S('r')],
    q = [r[r.length - 1], ...S('q')],
    d = [q[q.length - 1], ...S('d')];
  let fi = 0;
  n.forEach((p, i) => { if (p[0] > n[fi][0]) fi = i; });
  let ri = 0;
  d.forEach((p, i) => { if (p[0] < d[ri][0]) ri = i; });
  const mono = P => {
    const O = [P[0].slice()];
    for (const p of P.slice(1)) O.push([min(p[0], O[O.length - 1][0] - 2e-4), p[1]]);
    return O;
  },
    monoR = P => {
      const O = [P[0].slice()];
      for (const p of P.slice(1)) O.push([max(p[0], O[O.length - 1][0] + 2e-4), p[1]]);
      return O;
    };
  const TOL = .055,
    near = (P, m, s) => {
      const I = P.map((p, i) => (m - p[0]) * s < TOL ? i : -1).filter(i => i >= 0);
      return [I[0], I[I.length - 1]];
    },
    [fa, fb] = near(n, n[fi][0], 1),
    [ra, rb] = near(d, d[ri][0], -1),
    prof = (P, s) => y => {
      let b = null;
      for (let i = 1; i < P.length; i++) {
        const [z0, y0] = P[i - 1], [z1, y1] = P[i];
        if ((y - y0) * (y - y1) > 0 || abs(y1 - y0) < 1e-6) continue;
        const z = z0 + (z1 - z0) * (y - y0) / (y1 - y0);
        if (b == null || (z - b) * s > 0) b = z;
      }
      return b;
    },
    pF = prof(n, 1),
    pR = prof(d, -1),
    zh = h[h.length - 1][0],
    tf = s[s.length - 1][0],
    tr = r[r.length - 1][0],
    zb = q[q.length - 1][0],
    front = line(up(mono([...n.slice(fb), h[1]]))),
    hood = curve(up(h)),
    ws = curve(up(s)),
    roof = curve(up(r)),
    rg = curve(up(q)),
    tailT = line(up(monoR(d.slice(0, ra + 1).reverse()))),
    loF = line(up(mono(n.slice(0, fa + 1).reverse()))),
    loR = line(up(monoR(d.slice(rb)))),
    sill = Y(T.Y[2]),
    z0 = h[0][0],
    zn = n[0][0],
    zt = d[d.length - 1][0];
  const hi = z => z > z0 ? front(z) : z > zh ? hood(z) : z > tf ? ws(z) : z > tr ? roof(z) : z > zb ? rg(z) : tailT(z);
  const w = T.w.split('/').map(v => v.split('|').map(t => up(pts(t).map(to)))),
    bl = up(w.flatMap(v => v[1])),
    belt0 = curve(bl),
    belt = z => belt0(z);
  const lines = (a) => (a || []).map(t => pts(t).map(to)),
    g = lines(T.g),
    at = (P, y) => {
      const Q = P.map(([z, v]) => [v, z]);
      return line(up(Q))(y);
    },
    mid = belt(.2) - .25;
  return GEO[k] = {
    T,
    C,
    Z,
    Y,
    to,
    n,
    d,
    hi,
    belt,
    w,
    g,
    zh,
    tf,
    tr,
    zb,
    sill,
    pF,
    pR,
    loF,
    loR,
    zn,
    zt,
    dz: g[0].length ? at(g[0], mid) : .985,
    dr: g[1].length ? at(g[1], mid) : .02
  };
}
for (const k of [...Object.keys(AUTO), 'sport', 'roadster'])
  if (SIDE[k]) {
    const t = trace(k), C = AUTO[k];
    Object.assign(C, {
      zh: t.zh,
      zb: t.zb,
      tf: t.tf,
      tr: t.tr,
      belt: t.belt(.1),
      hood: t.hi(t.zh),
      nose: t.hi(C.L - .12),
      boot: t.hi(t.zb),
      sill: t.sill,
      dz: t.dz,
      dr: t.dr,
      rail: /vf5|carnival|xpander|cx5|van/.test(k) ? 0 : C.rail
    });
  }
const LOW = [[0, .94], [.11, .984], [.27, .968], [.55, .986], [.80, 1], [.89, .984], [1, .953]],
  LOW1 = [[0, .935], [.2, .98], [.79, 1], [1, .95]];
function skin(k, lod) {
  const t = trace(k),
    C = t.C,
    E = C.L,
    RA = C.R + (t.T.a?.[0] > .04 ? .062 : .048),
    bf = C.bf ?? .20,
    br = C.br ?? .15,
    P = 2.5,
    tw = C.tw + .045,
    Lw = lod ? LOW1 : LOW;
  const bL = z => z > 1 ? bf * pow((z - 1) / (E - 1), 2.1) : z < -1.1 ? -br * pow((-1.1 - z) / (E - 1.1), 2.1) : 0,
    bUp = line([[-E, -br], [t.zb, -.10], [t.tr, -.05], [min(-.3, t.tr + .5), 0], [max(-.2, t.tf - .6), 0], [t.tf, .05], [t.zh, .11], [E, bf]].map((p, i, a) => p).sort((a, b) => a[0] - b[0]));
  const keep = [E - .008, -E + .008, t.zh, t.tf, t.tr, t.zb, t.dz, t.dr],
    Zs = keep.slice(),
    add = (z, g) => {
      if (abs(z) < E - .01 && !Zs.some(q => abs(q - z) < g)) Zs.push(z);
    };
  for (const q of [C.wf, C.wr]) for (const s of [1, -1]) Zs.push(q + s * (RA + .006));
  for (const q of [C.wf, C.wr])
    for (let i = 0; i <= (lod ? 4 : 10); i++) {
      const a = i / (lod ? 4 : 10) * PI;
      add(q - RA * .9995 * cos(a), .004);
    }
  for (const v of lod ? [.07, .15, .32] : [.07, .11, .16, .22, .30, .41]) {
    add(E - v, .02);
    add(v - E, .02);
  }
  for (const [a, b] of [[t.zh, t.tf], [t.tr, t.zb]])
    for (let i = 1; i < (lod ? 2 : 4); i++) add(lerp(a, b, i / (lod ? 2 : 4)), .02);
  for (let z = -E + .1; z < E; z += .05) add(z, lod ? .42 : .17);
  Zs.sort((a, b) => a - b);
  const arch = z => {
    let y = 0;
    for (const q of [C.wf, C.wr]) {
      const d = abs(z - q);
      if (d <= RA + 1e-3) y = max(y, C.R + sqrt(max(0, RA * RA - d * d)));
    }
    return y;
  };
  const pull = (y, z) => {
    const s = sign(z), q = (s > 0 ? t.pF : t.pR)(y);
    return q == null ? -s * .03 : max(-.05, min(.006, (q - z) * s)) * s;
  };
  const R = Zs.map(z => {
    const zs = z - bL(z),
      hi = t.hi(z),
      end = max(0, 1 - (E - abs(z)) / .35),
      cr = min(.055, .03 + .06 * (1 - end)) * (hi > C.top * .8 ? 1 : .95);
    let lo = z > t.zn ? t.loF(z) : z < t.zt ? t.loR(z) : z > C.wf ? lerp(t.n[0][1], t.sill, .3) : z < C.wr ? t.d[t.d.length - 1][1] : t.sill;
    lo = max(lo, arch(zs));
    const ye = max(lo + .03, hi - cr),
      ys = min(t.belt(z), ye - .03) < lo + .05 ? lerp(lo, ye, .8) : min(t.belt(z), ye - .03),
      w = C.w * (1 - .035 * pow(abs(z) / E, 3) - .03 * end * end),
      O = [];
    for (const [v, f] of Lw) {
      const x = w * f;
      O.push([x, lerp(lo, ys, v), z - bL(z) * pow(x / C.w, P), v < .05 ? 150 : 255]);
    }
    const xb = w * .95,
      ty = C.top - .055,
      X = y => lerp(xb, min(xb, tw), pow(max(0, min(1, (y - ys) / max(.1, ty - ys))), 1.12)),
      b = bUp(z),
      put = (x, y) => O.push([x, y, z - b * pow(x / C.w, 2)]);
    if (!lod) put(X(lerp(ys, ye, .5)), lerp(ys, ye, .5));
    const xe = X(ye);
    put(xe, ye);
    for (const [f, q] of lod ? [[.90, .62], [.45, .93]] : [[.968, .38], [.90, .62], [.60, .88], [.30, .97]])
      put(xe * f, ye + (hi - ye) * q);
    O.push([0, hi, z]);
    if (z > E - .01 || z < -E + .01) for (const p of O) p[2] += pull(p[1], z);
    return O;
  });
  // normals on the half skin, mirrored at the middle
  const n = R[0].length,
    N = R.map((r, i) => r.map((p, j) => {
      const a = R[min(R.length - 1, i + 1)][j],
        b = R[max(0, i - 1)][j],
        c = j < n - 1 ? r[j + 1] : [-r[j - 1][0], r[j - 1][1], r[j - 1][2]],
        d = r[max(0, j - 1)],
        e = [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
        f = [c[0] - d[0], c[1] - d[1], c[2] - d[2]],
        q = [f[1] * e[2] - f[2] * e[1], f[2] * e[0] - f[0] * e[2], f[0] * e[1] - f[1] * e[0]],
        l = hypot(...q) || 1;
      return q.map(v => v / l);
    }));
  // triangles for finding points on the skin, sorted into cells
  const tri = [], face = [];
  for (let i = 1; i < R.length; i++)
    for (let j = 1; j < n; j++) {
      const a = [R[i - 1][j - 1], N[i - 1][j - 1]],
        b = [R[i][j - 1], N[i][j - 1]],
        c = [R[i][j], N[i][j]],
        d = [R[i - 1][j], N[i - 1][j]];
      tri.push([a, b, c], [a, c, d]);
    }
  const caps = [0, R.length - 1].map(e => {
    const r = R[e], s = e ? 1 : -1, z = Zs[e], U = [1, .92, .8, .65, .48, .3, .12, 0];
    return r.slice(0, n - 1).map(([x, y]) => U.map(u => [x * u, y, z + pull(y, z) - bL(z) * pow(x * u / C.w, P)]));
  });
  caps.forEach((g, e) => {
    const nn = [0, 0, e ? 1 : -1];
    for (let i = 1; i < g.length; i++)
      for (let j = 1; j < g[0].length; j++) {
        const a = [g[i - 1][j - 1], nn], b = [g[i][j - 1], nn], c = [g[i][j], nn], d = [g[i - 1][j], nn];
        tri.push([a, b, c], [a, c, d]);
      }
  });
  const cell = [new Map(), new Map()], S = .12;
  for (const q of tri)
    for (const x of [0, 1]) {
      const A = x ? [0, 1] : [2, 1],
        v = q.map(p => p[0]),
        k0 = Math.floor(min(...v.map(p => p[A[0]])) / S),
        k1 = Math.floor(max(...v.map(p => p[A[0]])) / S),
        l0 = Math.floor(min(...v.map(p => p[1])) / S),
        l1 = Math.floor(max(...v.map(p => p[1])) / S);
      for (let a = k0; a <= k1; a++)
        for (let b = l0; b <= l1; b++) {
          const id = a * 1000 + b, l = cell[x].get(id);
          l ? l.push(q) : cell[x].set(id, [q]);
        }
    }
  // look along z (d = 1 from the front, -1 from the back) or along x (from the right)
  const hit = (axis, u, y, d = 1) => {
    const l = cell[axis === 'z' ? 1 : 0].get(Math.floor(u / S) * 1000 + Math.floor(y / S));
    if (!l) return null;
    const A = axis === 'z' ? 0 : 2, B = axis === 'z' ? 2 : 0;
    let best = null;
    for (const [a, b, c] of l) {
      const p = a[0], q = b[0], r = c[0], D = (q[A] - p[A]) * (r[1] - p[1]) - (r[A] - p[A]) * (q[1] - p[1]);
      if (abs(D) < 1e-9) continue;
      const s = ((u - p[A]) * (r[1] - p[1]) - (r[A] - p[A]) * (y - p[1])) / D,
        v = ((q[A] - p[A]) * (y - p[1]) - (u - p[A]) * (q[1] - p[1])) / D;
      if (s < -1e-4 || v < -1e-4 || s + v > 1.0002) continue;
      const w = p[B] + (q[B] - p[B]) * s + (r[B] - p[B]) * v;
      if (best && best.w * d >= w * d) continue;
      const m = [0, 1, 2].map(i => a[1][i] * (1 - s - v) + b[1][i] * s + c[1][i] * v), h = hypot(...m) || 1;
      best = { w, n: m.map(i => i / h) };
    }
    return best;
  };
  return { t, C, R, N, Zs, caps, hit, RA, n, bL };
}
const SK = {};
// traced skin of one car, for whoever needs to fit something inside or onto it
export const shell = k => SK[k + 0] ||= skin(k, 0);
export function auto(m, k, lod, taxi, { pod, tyre }) {
  const K = SK[k + lod] ||= skin(k, lod),
    { t, C, R, N, Zs, caps, hit, RA, n } = K,
    T = t.T,
    H = new Frame(m, 0, 0, 0, 1),
    dk = (c = [34, 35, 39], f = 0) => m.mat(L.WHITE, c, f),
    paint = () => m.mat(L.WHITE, W, PNT),
    E = C.L;
  m.g = G.SOLID;
  m.part = 0;
  m.sd = 0;
  // skin, one material at a time
  const v0 = m.n;
  const top0 = n - (lod ? 3 : 4) ,
    mats = {
      p: paint,
      r: () => C.roof2 ? (C.roof2 === 2 ? dk([232, 234, 236], F.SHINY) : dk([20, 21, 24], F.SHINY)) : paint(),
      g: () => dk(GLASS, F.SHINY),
      k: () => dk([18, 19, 21], F.SHINY)
    },
    kind = (i, j) => {
      const a = Zs[i - 1], b = Zs[i];
      if (C.open && j >= (lod ? LOW1 : LOW).length && a >= t.zb - 1e-4 && b <= t.zh + 1e-4) return '';
      if (C.dark && j >= (lod ? LOW1 : LOW).length && a >= t.tf - 1e-4 && b <= t.zh + 1e-4 && j <= top0) return 'k';
      if (j > top0 && ((a >= t.tf - 1e-4 && b <= t.zh + 1e-4) || (a >= t.zb - 1e-4 && b <= t.tr + 1e-4))) return 'g';
      if (j >= top0 - (lod ? 0 : 1) && a >= t.zb - 1e-4 && b <= t.zh + 1e-4 && b > t.zb)
        return C.roof2 && (b <= t.tf + 1e-4 && a >= t.tr - 1e-4 ? true : C.dark) ? (b <= t.tf + 1e-4 && a >= t.tr - 1e-4 ? 'r' : 'k') : 'p';
      return 'p';
    },
    part = (i, j) => !lod && Zs[i - 1] >= t.dr - 1e-4 && Zs[i] <= t.dz + 1e-4 && j < top0 - 1;
  for (const q of 'prgk') {
    mats[q]();
    for (const s of [1, -1]) {
      const V = new Map(),
        id = (i, j, d) => {
          const key = i * 100 + j + (d ? 1e5 : 0);
          let v = V.get(key);
          if (v == null) {
            const p = R[i][j], w = N[i][j];
            m.part = d ? 5 : 0;
            V.set(key, v = m.v(s * p[0], p[1], p[2], s * w[0], w[1], w[2], .5, .5, p[3] ?? 255));
            m.part = 0;
          }
          return v;
        };
      for (let i = 1; i < R.length; i++)
        for (let j = 1; j < n; j++) {
          if (kind(i, j) !== q) continue;
          const d = s > 0 && part(i, j), a = id(i - 1, j - 1, d), b = id(i, j - 1, d), c = id(i, j, d), e = id(i - 1, j, d);
          s > 0 ? (m.tri(a, c, b), m.tri(a, e, c)) : (m.tri(a, b, c), m.tri(a, c, e));
        }
    }
  }
  paint();
  caps.forEach((g, e) => {
    for (const s of [1, -1]) {
      const I = g.map((r, i) => r.map(p => {
        const y = (i / (g.length - 1) - .5) * .5;
        return m.v(s * p[0], p[1], p[2], s * p[0] * .4, y, e ? .9 : -.9, .5, .5);
      }));
      for (let i = 1; i < g.length; i++)
        for (let j = 1; j < g[0].length; j++) {
          const a = I[i - 1][j - 1], b = I[i][j - 1], c = I[i][j], d = I[i - 1][j];
          (s > 0) === !!e ? (m.tri(a, b, c), m.tri(a, c, d)) : (m.tri(a, c, b), m.tri(a, d, c));
        }
    }
  });
  dk([24, 24, 27]);
  {
    let a = -1, b = -1;
    for (const r of R) { // stays low and narrow between the wheels
      const in0 = [C.wf, C.wr].some(q => abs(r[0][2] - q) < RA + .02), x = in0 ? min(r[0][0], C.w - .42) : r[0][0], y = in0 ? min(r[0][1], t.sill + .02) : r[0][1];
      const c = m.v(x, y, r[0][2], 0, -1, 0, .5, .5, 90),
        d = m.v(-x, y, r[0][2], 0, -1, 0, .5, .5, 90);
      if (a >= 0) {
        m.tri(a, d, c);
        m.tri(a, b, d);
      }
      a = c;
      b = d;
    }
  }
  (m.keep ||= []).push(v0, m.n);
  // dark wheel wells
  dk([15, 15, 17]);
  for (const q of [C.wf, C.wr])
    for (const s of [1, -1]) {
      const c = lod ? 6 : 12, xo = C.w * .93, xi = C.w - .42;
      sheet(m, Array.from({ length: c + 1 }, (_, i) => {
        const a = PI * i / c, z = q + cos(a) * (RA + .004), y = max(t.sill, C.R + sin(a) * (RA + .004));
        return [[s * xo, y, z], [s * xi, y, z]];
      }), p => [0, C.R - p[1], q - p[2]]);
      {
        const y0 = max(.2, t.sill, q === C.wf ? t.loF(q + RA) : t.loR(q - RA));
        m.quad(...(s > 0 ? [xi, y0, q + RA, xi, y0, q - RA, xi, C.R + RA, q - RA, xi, C.R + RA, q + RA] : [-xi, y0, q - RA, -xi, y0, q + RA, -xi, C.R + RA, q + RA, -xi, C.R + RA, q - RA]));
      }
      ;
    }
  // a point on the side or the ends, moved out a little
  const sd = (z, y, off) => {
    for (let i = 0; i < 16; i++) {
      const h = hit('x', z, y - i * .008);
      if (h)
        return [h.w + h.n[0] * off, y - i * .008 + h.n[1] * off, z + h.n[2] * off];
    }
    return [C.w * .8, y, z];
  };
  const end = (d, x, y, off) => {
    for (let i = 0; i < 40; i++) {
      const h = hit('z', x, y, d);
      if (h && h.w * d > E - .85) return [x + h.n[0] * off, y + h.n[1] * off, h.w + h.n[2] * off];
      if (i & 1) x = max(0, x - .012); else y -= .006;
    }
    return [x, y, d * (E - .4)];
  };
  const edge = line(R.map(r => {
    const p = r[n - (lod ? 4 : 6)];
    return [p[2], p[1]];
  }).sort((a, b) => a[0] - b[0]));
  const partsOf = Q => {
    if (lod) return [[Q, 0]];
    const O = [];
    let cur = [Q[0]], w = z => z > t.dr && z < t.dz;
    for (let i = 1; i < Q.length; i++) {
      cur.push(Q[i]);
      const z = Q[i][0];
      if ((abs(z - t.dr) < 1e-5 || abs(z - t.dz) < 1e-5) && i < Q.length - 1) {
        O.push([cur, w((cur[0][0] + z) / 2)]);
        cur = [Q[i]];
      }
    }
    O.push([cur, w((cur[0][0] + cur[cur.length - 1][0]) / 2)]);
    return O;
  };
  const strip = (Q, off, rows) => {
    for (const [q, d] of partsOf(Q))
      for (const s of [1, -1]) {
        m.part = d && s > 0 ? 5 : 0;
        sheet(m, q.map(([z, a, b]) => Array.from({ length: rows + 1 }, (_, j) => {
          const p = sd(z, lerp(a, b, j / rows), off);
          return [s * p[0], p[1], p[2]];
        })), () => [s, .2, 0]);
      }
    m.part = 0;
  };
  const cols = (top, bot, st) => {
    const a = max(top[0][0], bot[0][0]),
      b = min(top[top.length - 1][0], bot[bot.length - 1][0]),
      z = new Set([a, b, ...[...top, ...bot].map(p => p[0]).filter(v => v > a + .004 && v < b - .004), ...[t.dr, t.dz].filter(v => v > a && v < b)]);
    for (let v = a; v < b; v += st) z.add(v);
    const f = line(top), g = line(bot);
    let Z = [...z].sort((p, q) => p - q);
    Z = Z.filter((v, i) => i === 0 || i === Z.length - 1 || v - Z[i - 1] > .006 || v === t.dr || v === t.dz);
    return Z.map(v => {
      const T1 = min(f(v), edge(v) - .022), B1 = min(g(v), T1);
      return [v, B1, T1];
    });
  };
  // side glass, pillars, bright trim
  for (const [a, b] of C.open ? [] : t.w) {
    dk([13, 14, 16]);
    if (!lod)
      strip(cols(a, b, .12).map(([z, p, q]) => [z, p - .012, q + .012]), .004, 4);
    dk(GLASS, F.SHINY);
    strip(cols(a, b, lod ? .4 : .12), .007, lod ? 2 : 4);
    if (!lod && T.c) {
      dk([188, 192, 198], F.SHINY);
      for (const s of [1, -1]) {
        const l = P => {
          for (const [q, d] of partsOf(P.map(p => [p[0], p[1]]))) {
            m.part = d && s > 0 ? 5 : 0;
            const Q = [];
            for (let i = 1; i < q.length; i++)
              for (let v = 0; v < 2; v++)
                Q.push([lerp(q[i - 1][0], q[i][0], v / 2), lerp(q[i - 1][1], q[i][1], v / 2)]);
            Q.push(q[q.length - 1]);
            m.tube(Q.map(([z, y]) => {
              const p = sd(z, y, .009);
              return [s * p[0], p[1], p[2]];
            }), .0065, 4);
          }
          m.part = 0;
        },
          cut = P => {
            const O = [];
            P.forEach((p, i) => {
              if (i)
                for (const v of [t.dr, t.dz])
                  if (P[i - 1][0] < v - .001 && p[0] > v + .001) O.push([v, line(P)(v)]);
              O.push(p);
            });
            return O;
          };
        l(cut(b));
        if (T.c > 1) l(cut(a).map(([z, y]) => [z, min(y, edge(z) - .022)]));
      }
    }
  }
  if (T.p)
    for (const v of T.p.split(' ')) {
      const c = /^[PC]/.test(v) ? v[0] : '',
        [x0, y0, x1, y1, w] = v.slice(c ? 1 : 0).split(',').map(Number),
        A = t.to([x0, y0]),
        B = t.to([x1, y1]),
        hw = abs(t.Z(x0 + w) - t.Z(x0)) / 2;
      if (lod && (w < 12 || c)) continue;
      c === 'P' ? paint() : c === 'C' ? dk(STEEL, F.SHINY) : dk([13, 14, 16]);
      for (const s of [1, -1]) {
        const z = (A[0] + B[0]) / 2;
        m.part = !lod && s > 0 && z > t.dr && z < t.dz ? 5 : 0;
        sheet(m, [-1, 0, 1].map(u => Array.from({ length: 6 }, (_, j) => {
          const f = j / 5,
            p = sd(lerp(B[0], A[0], f) + u * hw, min(edge(lerp(B[0], A[0], f)) - .02, lerp(B[1], A[1], f)), .011);
          return [s * p[0], p[1], p[2]];
        })), () => [s, .2, 0]);
      }
      m.part = 0;
    }
  // black plastic low down and round the wheels
  if (T.a) {
    dk([42, 43, 46]);
    const [aw, sh] = T.a;
    for (const q of [C.wf, C.wr]) {
      const c = lod ? 7 : 18;
      for (const s of [1, -1])
        sheet(m, Array.from({ length: c + 1 }, (_, i) => {
          const a = -.30 + (PI + .60) * i / c;
          return (aw > .08 ? [RA - .03, RA + aw * .35, RA + aw * .7, RA + aw] : [RA - .03, RA + aw * .5, RA + aw]).map((r, e, l) => {
            const z = q + cos(a) * r, y = C.R + sin(a) * r;
            let h = null, r1 = max(r, RA + .012), yy = 0;
            for (let v = 0; v < 24 && !h; v++) {
              yy = max(C.R + sin(a) * r1, t.sill + .012 * v);
              h = hit('x', q + cos(a) * r1, yy);
            }
            return [
              s * ((h ? h.w : C.w * .9) + (e === 0 ? .004 : e === l.length - 1 ? .010 : .022)),
              max(y, t.sill + .02, z > C.wf + RA * .9 ? t.loF(min(z, E - .1)) + .02 : z < C.wr - RA * .9 ? t.loR(max(z, .1 - E)) + .02 : 0, yy > C.R + sin(a) * r1 + .005 ? yy : 0),
              z
            ];
          });
        }), () => [s, 0, 0]);
    }
    const a = C.wr + RA + .009, b = C.wf - RA - .009, Q = [];
    for (let i = 0; i <= 8; i++) Q.push([lerp(a, b, i / 8), t.sill + .004, t.sill + sh]);
    if (!lod) {
      for (const v of [t.dr, t.dz]) if (v > a && v < b) Q.push([v, t.sill + .004, t.sill + sh]);
      Q.sort((p, q) => p[0] - q[0]);
    }
    strip(Q, .010, 2);
  }
  if (T.band) {
    dk([30, 31, 35]);
    const y1 = t.Y(T.band[0]), y0 = t.Y(T.band[1]);
    for (const [a, b, lo] of [[C.wr + RA + .009, C.wf - RA - .009, y0], [-E + .05, C.wr - RA - .009, t.sill + .05]]) {
      const Q = [];
      for (let i = 0; i <= 8; i++) Q.push([lerp(a, b, i / 8), lo, y1]);
      if (!lod) {
        for (const v of [t.dr, t.dz]) if (v > a && v < b) Q.push([v, lo, y1]);
        Q.sort((p, q) => p[0] - q[0]);
      }
      strip(Q, .010, 2);
    }
  }
  if (T.step) {
    dk([38, 39, 43]);
    for (const s of [1, -1])
      m.tube([
        [s * (C.w - .06), t.sill - .03, C.wf - RA - .06],
        [s * (C.w + .01), t.sill - .055, C.wf - RA - .16],
        [s * (C.w + .01), t.sill - .055, C.wr + RA + .16],
        [s * (C.w - .06), t.sill - .03, C.wr + RA + .06]
      ], .035, 6);
  }
  if (T.low) {
    dk([42, 43, 46]);
    for (const [d, py] of [[1, T.low[0]], [-1, T.low[1]]]) {
      if (!py) continue;
      const yt = t.Y(py),
        lo = z => {
          for (let v = 0; v < 40; v++) if (hit('x', z, .12 + v * .012)) return .125 + v * .012;
          return yt;
        },
        z0 = d > 0 ? C.wf + RA : -E + .10,
        z1 = d > 0 ? E - .10 : C.wr - RA,
        Q = Array.from({ length: 9 }, (_, i) => {
          const z = lerp(z0, z1, i / 8);
          return [z, min(lo(z), yt - .01), yt];
        });
      strip(Q, .012, 3);
      const X = [];
      for (let x = 0; x < C.w; x += lod ? .1 : .05) {
        const h = hit('z', x, yt - .03, d);
        if (!h || h.n[2] * d < .3) break;
        X.push(x);
      }
      const yb = (() => {
        for (let v = 0; v < 40; v++) {
          const h = hit('z', 0, .12 + v * .012, d);
          if (h && h.w * d > E - .4) return .125 + v * .012;
        }
        return yt - .1;
      })();
      for (const s of [1, -1])
        sheet(m, X.map(x => [0, .33, .66, 1].map(v => {
          const p = end(d, x, lerp(yb, yt, v), .012);
          return [s * p[0], p[1], p[2]];
        })), p => [p[0] * .3, 0, d]);
    }
  }
  // side ends of the lamps
  for (const [q, hd] of [[T.hl, 1], [T.tl, 0]])
    for (const v of (q || '').split('/').filter(Boolean)) {
      const [a, b] = v.split('|').map(u => up(pts(u).map(t.to))),
        Q = cols(a, b, lod ? .3 : .06),
        z0 = Q[0][0],
        z1 = Q[Q.length - 1][0],
        cut = (f0, f1, e) => Q.filter(([z]) => {
          const u = (z - z0) / (z1 - z0);
          return u >= e && u <= 1 - e;
        }).map(([z, p, w]) => [z, lerp(p, w, f0), lerp(p, w, f1)]),
        lay = (k, q, o, n) => {
          if (q.length < 2) return;
          for (const s of [1, -1]) {
            ink(m, k, s);
            sheet(m, q.map(([z, p, w]) => Array.from({ length: n + 1 }, (_, j) => {
              const e = sd(z, lerp(p, w, j / n), o);
              return [s * e[0], e[1], e[2]];
            })), () => [s, .2, 0]);
          }
          m.sd = 0;
        };
      if (hd) {
        lay('D', Q, .009, 3);
        lay('W', cut(.62, .86, .1), .013, 1);
        if (!lod) lay('S', cut(.22, .46, .3), .013, 1);
      } else {
        lay(lod ? 'R' : 'r', Q, .009, 3);
        if (!lod) lay('R', cut(.36, .80, .06), .013, 2);
      }
    }
  // nose and tail
  for (const d of [1, -1])
    face(m, C, lod, d, {
      t,
      end: (x, y, o) => end(d, x, y, o),
      pod,
      front: (d, x, y) => {
        const h = hit('z', x, y, d);
        return h && h.n[2] * d > .30 && h.w * d > E - .75;
      }
    });
  // mirrors, handles, gaps
  {
    const [mz, my] = t.to(pts(T.m)[0]), p = sd(mz + .02, t.belt(mz) - .02, 0);
    for (const s of [1, -1]) {
      m.part = s > 0 && !lod && mz < t.dz ? 5 : 0;
      if (!lod) {
        dk([22, 23, 26]);
        m.tube([[s * (p[0] - .02), t.belt(mz) - .005, mz + .02], [s * (p[0] + .05), my - .02, mz + .01]], .022, 6);
      }
      C.roof2 === 1 ? dk([20, 21, 24], F.SHINY) : paint();
      const x = p[0] + .115;
      pod(m, [
        [s * (x - .01), my + .005, mz - .085, .085, .058, 3.4],
        [s * x, my + .008, mz - .03, .105, .072, 3],
        [s * (x - .005), my + .005, mz + .045, .085, .055, 2.6],
        [s * (x - .02), my, mz + .085, .04, .025, 2.4]
      ], 'z', lod ? 6 : 12);
      if (!lod) {
        m.mat(L.WHITE, [168, 188, 204], F.SHINY);
        H.back(s * (x - .01) - .068, s * (x - .01) + .068, my - .04, my + .05, mz - .087);
      }
      m.part = 0;
    }
  }
  if (!lod) {
    t.g.forEach((P, gi) => {
      if (P.length < 2) return;
      dk([12, 12, 14]);
      const Q = [];
      for (let i = 1; i < P.length; i++)
        for (let v = 0; v < 5; v++)
          Q.push([lerp(P[i - 1][0], P[i][0], v / 5), lerp(P[i - 1][1], P[i][1], v / 5)]);
      Q.push(P[P.length - 1]);
      for (const s of [1, -1])
        m.tube(Q.filter(([z, y]) => hit('x', z, y)).map(([z, y]) => {
          const p = sd(z, y, .001);
          return [s * p[0], p[1], p[2]];
        }), .0042, 3);
    });
    const lo = t.g[0]?.at(-1), lr = t.g[1]?.at(-1);
    if (lo && lr && abs(lo[1] - lr[1]) < .1) {
      dk([12, 12, 14]);
      const y = min(lo[1], lr[1]) + .01;
      for (const s of [1, -1])
        m.tube(Array.from({ length: 9 }, (_, i) => {
          const p = sd(lerp(lo[0], max(lr[0] - .02, C.wr + RA + .02), i / 8), y, .001);
          return [s * p[0], p[1], p[2]];
        }), .004, 3);
    }
    for (const q of pts(T.k)) {
      const [z, y] = t.to(q), dir = T.X[0] < T.X[3] ? 1 : -1;
      T.c || C.lux ? dk(STEEL, F.SHINY) : paint();
      for (const s of [1, -1]) {
        m.part = s > 0 && z > t.dr && z < t.dz ? 5 : 0;
        const a = sd(z - .11, y, .004), b = sd(z - .07, y, .028), c = sd(z + .06, y, .028), e = sd(z + .11, y, .004);
        m.tube([a, b, c, e].map(p => [s * p[0], p[1], p[2]]), .0125, 6);
      }
      m.part = 0;
    }
    if (C.rail) {
      dk(C.roof2 ? [30, 31, 34] : [150, 153, 158], F.SHINY);
      for (const s of [1, -1]) {
        const x = s * (C.tw - .03), a = t.tf - .30, b = t.tr + .16, y = z => t.hi(z) - .012;
        m.tube([[x, y(a) - .02, a], [x, y(a - .12) + .035, a - .12], [x, y((a + b) / 2) + .038, (a + b) / 2], [x, y(b + .12) + .035, b + .12], [x, y(b) - .02, b]], .014, 5);
      }
    }
    // boot spoiler and aerial
    if (!C.open && t.zb - -E < .30 && !C.bed && k !== 'transit') {
      paint();
      const z = t.tr, y = t.hi(z), x = C.tw * .92;
      for (const o of [0])
        pod(m, [[0, y - .028, z - .085, x * .92, .010, 6], [0, y - .022, z - .02, x * .97, .018, 6], [0, y - .016, z + .10, x * .97, .016, 6]], 'z', 14);
    }
    dk([20, 21, 24], F.SHINY);
    if (!C.open) {
      const z = t.tr + .22, y = t.hi(z);
      pod(m, [[0, y - .01, z - .07, .018, .03, 2.2], [0, y + .01, z - .05, .014, .045, 2.2], [0, y, z + .03, .014, .02, 2.2], [0, y - .005, z + .09, .004, .006, 2.2]], 'z', 6);
    }
    // wipers
    dk([16, 16, 18]);
    for (const x of C.open ? [] : [-.52, .02])
      m.tube([
        [x, t.hi(t.zh) + .005, t.zh - .15 * pow(x / C.w, 2) + .012],
        [x + .26, t.hi(t.zh - .05) + .018, t.zh - .05 - .15 * pow((x + .26) / C.w, 2) + .008],
        [x + .50, t.hi(t.zh - .07) + .008, t.zh - .07 - .15 * pow((x + .5) / C.w, 2) + .004]
      ], .007, 4);
  }
  if (C.bed) {
    dk([22, 23, 25]);
    const x = C.w * .84, a = t.zb - .04, b = -E + .07, y = C.boot + .012;
    m.quad(-x, y, a, x, y, a, x, y, b, -x, y, b);
    if (!lod) {
      dk([38, 40, 44]);
      for (const s of [1, -1]) m.tube([[s * x, y + .01, a], [s * x, y + .01, b]], .028, 6);
      m.tube([[-x, y + .01, b], [x, y + .01, b]], .026, 6);
      dk([34, 35, 39], F.SHINY);
      for (const s of [1, -1])
        m.tube([[s * (x - .02), y, a - .62], [s * (x - .06), y + .30, a - .26], [s * (x - .16), y + .50, a - .04]], .032, 7);
      m.tube([[-(x - .16), y + .50, a - .04], [x - .16, y + .50, a - .04]], .032, 7);
    }
  }
  if (!lod && !C.open) inside(m, C, t, H, dk);
  if (taxi === 2) {
    const y = C.top + .03, z = .1;
    dk([30, 32, 36]);
    H.box(-.56, .56, C.top - .01, y + .03, z - .12, z + .12, 'fblrt');
    for (const s of [1, -1]) {
      m.mat(L.WHITE, s > 0 ? [236, 24, 30] : [30, 90, 240], F.SIGN | F.SHINY, 120);
      m.sd = s > 0 ? 3 : 4;
      H.box(s > 0 ? .08 : -.54, s > 0 ? .54 : -.08, y + .03, y + .14, z - .10, z + .10, 'fblrt');
      m.sd = 0;
    }
    m.mat(L.COPS, W, F.SHINY);
    const P = [.95, .6, .25, -.1, -.45, -.8], y0 = C.belt - .42, y1 = C.belt - .12;
    for (const s of [1, -1])
      sheet(m, (s > 0 ? P : P.slice().reverse()).map(q => [0, .25, .5, .75, 1].map(v => {
        const p = sd(q, lerp(y0, y1, v), .013);
        return [s * p[0], p[1], p[2]];
      })), () => [s, 0, 0], [0, .752, 1, .998]);
    m.mat(L.COPS, W, F.SHINY);
    sheet(m, [-.5, -.25, 0, .25, .5].map(x => [0, .5, 1].map(v => {
      const z = t.zh + .62 - v * .32, u = abs(x) / (C.w * .9);
      return [x, t.hi(z) - .05 * pow(u, 2.2) + .014, z - .16 * pow(x / C.w, 2)];
    })), () => [0, 1, 0], [0, .502, 1, .748]);
  }
  if (taxi === 1) {
    m.mat(L.WHITE, [252, 250, 236], F.SIGN | F.SHINY, 120);
    const z = C.tr * .3;
    pod(m, [[0, C.top + .075, z - .02, .15, .055, 4], [0, C.top + .08, z + .05, .17, .065, 4], [0, C.top + .075, z + .12, .15, .055, 4]]);
    m.mat(L.WHITE, [214, 34, 38]);
    H.box(-.10, .10, C.top + .065, C.top + .095, z - .03, z + .13, 'fb');
  }
  [[C.wf, 1], [C.wf, -1], [C.wr, 1], [C.wr, -1]].forEach(([z, s], i) => {
    m.part = i + 1;
    tyre(m, C.R, C.sport ? .135 : .11, lod, { car: 1, rim: C.R * .76, spokes: C.spokes || 10, dish: .82, col: C.sport ? [70, 72, 78] : C.lux ? [206, 208, 212] : null, cal: C.sport ? [226, 176, 20] : null, wide: C.sport ? .78 : (C.spokes || 10) < 7 ? 2 : 1.1, tp: C.sport ? 1.05 : (C.spokes || 10) < 7 ? 1.35 : 1.12 });
  });
  m.part = 0;
  return { end, sd };
}
const parse = s => s.split(';').map(t => {
  const [k, ...r] = t.split(' ');
  return [k, r.map(v => v.split(',').map(Number))];
}),
  LAY = {};
const colsX = (P, st) => {
  const O = [];
  for (let i = 0; i < P.length; i++) {
    if (i) {
      const a = P[i - 1], b = P[i], n = max(1, Math.ceil(abs(b[0] - a[0]) / st));
      for (let k = 1; k < n; k++) O.push(a.map((v, q) => lerp(v, b[q], k / n)));
    }
    O.push(P[i]);
  }
  return O;
};
// line the lamps up with their side ends in the picture
function lampFit(t, S, d, yB, Hh) {
  const q = d > 0 ? t.T.hl : t.T.tl;
  if (!q) return null;
  const [a, b] = q.split('/')[0].split('|').map(u => up(pts(u).map(t.to))),
    z0 = Math.max(a[0][0], b[0][0]),
    z1 = Math.min(a[a.length - 1][0], b[b.length - 1][0]),
    z = d > 0 ? lerp(z1, z0, .22) : lerp(z0, z1, .22),
    f = line(a)(z),
    g = line(b)(z),
    y1 = (max(f, g) - yB) / Hh,
    y0 = (min(f, g) - yB) / Hh,
    D = S.find(([k]) => k === (d > 0 ? 'D' : S.some(e => e[0] === 'D') ? 'D' : 'r'));
  if (!D) return null;
  const L = D[1][D[1].length - (D[1].length > 2 ? 2 : 1)],
    c = (L[1] + L[2]) / 2,
    h = L[2] - L[1],
    k = max(.6, min(1.35, (y1 - y0) / h)),
    c1 = max(c - .22, min(c + .22, (y0 + y1) / 2));
  return v => abs(v - c) > max(.24, h * .9) ? v : c1 + (v - c) * k;
}
function face(m, C, lod, d, { t, end, pod, front }) {
  const E = C.L,
    wE = C.w,
    yN = d > 0 ? t.n[t.n.length - 1][1] : min(t.hi(-E + .09), t.belt(0) + .12),
    yB = d > 0 ? t.n[1][1] + .01 : t.d[t.d.length - 2][1] + .01,
    Hh = yN - yB,
    out = p => [p[0] * .25, .05, d],
    spec = (d > 0 ? FRONT : REAR)[d > 0 ? C.f : C.r],
    S = LAY[spec] ||= parse(spec),
    fit = lampFit(t, S, d, yB, Hh),
    dk = (c, f = 0) => m.mat(L.WHITE, c, f);
  let n = 0;
  for (let [k, P] of S) {
    n++;
    const off = .005 + n * .0012;
    if (fit && /[DRrQWB]/.test(k))
      P = P.map(q => k === 'Q' || k === 'B' ? [q[0], fit(q[1]), q[2]] : [q[0], fit(q[1]), fit(q[2])]);
    for (const s of [1, -1]) {
      if (k === 'B' || k === 'Q' || k === 'U') {
        if (lod) continue;
        const [x, v, r] = P[0], y = yB + v * Hh, p = end(x * wE, y, 0);
        if (k === 'B') {
          if (!front(d, x * wE, y)) continue;
          ink(m, 'C');
          m.ball(s * p[0], p[1], p[2] - d * r * .35, r, 10, 6, 1);
          ink(m, 'W');
          m.ball(s * p[0], p[1], p[2] - d * r * .08, r * .74, 10, 6, 1);
        } else if (k === 'Q') {
          ink(m, 'R');
          m.tube(Array.from({ length: 13 }, (_, i) => {
            const a = i / 12 * 2 * PI, q = end(x * wE + cos(a) * r, y + sin(a) * r, .012);
            return [s * q[0], q[1], q[2]];
          }), .010, 5);
        } else {
          ink(m, 'C');
          m.tube([[s * x * wE, y, p[2] - d * .1], [s * x * wE, y, p[2] + d * .03]], r, 10);
          ink(m, 'K');
          m.ball(s * x * wE, y, p[2] + d * .026, r * .82, 8, 5, .9);
        }
        continue;
      }
      if (k === 'O') {
        if (s < 0) continue;
        const [, v, r] = P[0],
          y = yB + v * Hh,
          a = end(0, y - r * .8, 0),
          b = end(0, y + r * .8, 0),
          sl = (b[2] - a[2]) / (b[1] - a[1] || 1),
          z = (a[2] + b[2]) / 2 + d * .016,
          at = (x, dy, o) => [x, y + dy, z + dy * sl + d * o];
        ink(m, 'K');
        const disc = (rr, o) => {
          const c = m.v(...at(0, 0, o), 0, 0, d, .5, .5),
            I = Array.from({ length: 17 }, (_, i) => {
              const a = i / 16 * 2 * PI;
              return m.v(...at(cos(a) * rr, sin(a) * rr, o), 0, 0, d, .5, .5);
            });
          for (let i = 0; i < 16; i++) d > 0 ? m.tri(c, I[i], I[i + 1]) : m.tri(c, I[i + 1], I[i]);
        };
        disc(r, .004);
        ink(m, 'C');
        m.tube(Array.from({ length: 17 }, (_, i) => {
          const a = i / 16 * 2 * PI;
          return at(cos(a) * r, sin(a) * r, .006);
        }), r * .13, 5);
        disc(r * .5, .010);
        continue;
      }
      if (k === 'Z') {
        if (lod || s < 0) continue;
        const c = P[0][0], [x1, v0, v1] = P[1];
        ink(m, 'G');
        for (let i = 0; i < c; i++) {
          const y = yB + Hh * lerp(v0, v1, (i + .5) / c), w = x1 * wE * (1 - .12 * abs(i / c - .5));
          m.tube([-1, -.7, -.35, 0, .35, .7, 1].map(u => {
            const p = end(abs(u) * w, y, .014);
            return [sign(u) * p[0], p[1], p[2]];
          }), .006, 4);
        }
        continue;
      }
      if (lod && /[CrAPS]/.test(k)) continue;
      ink(m, k, s);
      let Q = colsX(P.map(([x, a, b]) => [x * wE, yB + a * Hh, yB + b * Hh]), lod ? .12 : .03), _ = 0;
      {
        const O = [];
        for (const [x, a, b] of Q) {
          let p = a, q = b;
          for (let i = 0; i < 12 && p < q && !front(d, x, p); i++) p += (b - a) / 12;
          for (let i = 0; i < 12 && q > p && !front(d, x, q); i++) q -= (b - a) / 12;
          if (q - p < (b - a) * .3) {
            if (O.length) break;
            continue;
          }
          O.push([x, p, q]);
        }
        Q = O;
      }
      if (Q.length < 2) continue;
      const nv = lod ? 1 : max(2, Math.ceil(max(...P.map(p => p[2] - p[1])) * Hh / .06));
      sheet(m, Q.map(([x, a, b]) => Array.from({ length: nv + 1 }, (_, j) => {
        const p = end(x, lerp(a, b, j / nv), off);
        return [s * p[0], p[1], p[2]];
      })), out);
    }
  }
  m.sd = 0;
  const tall = C.r === 'pick' || C.r === 'tall' || C.r === 'bus',
    py = d > 0 ? yB + Hh * .20 : yB + Hh * .42,
    hh = d > 0 ? .11 : .125,
    a = end(0, py + .01, 0),
    b = end(0, py + hh - .01, 0),
    sl = max(-.4, min(.4, (b[2] - a[2]) / (hh - .02))),
    z0 = (abs(a[2]) > abs(b[2] - sl * hh) ? a[2] : b[2] - sl * hh) + d * .032,
    put = (x0, x1, y0, y1, o, uv = [0, 0, 1, 1]) => {
      const z = y => z0 + sl * (y - py) + d * o;
      d > 0 ? m.quad(x0, y0, z(y0), x1, y0, z(y0), x1, y1, z(y1), x0, y1, z(y1), ...uv) : m.quad(x1, y0, z(y0), x0, y0, z(y0), x0, y1, z(y1), x1, y1, z(y1), ...uv);
    };
  m.mat(L.PLATES, W);
  put(-.24, .24, py, py + hh, 0, puv(C.name));
  if (d < 0 && !lod && buv.has(C.badge)) {
    const y = C.r === 'pick' ? yB + Hh * .735 : py + .165, h = C.r === 'pick' ? .034 : .022;
    m.mat(L.BADGE, W);
    sheet(m, colsX([[.17, 0], [-.17, 0]], .06).map(([x]) => [0, 1].map(j => {
      const p = end(abs(x), y + (j * 2 - 1) * h, .026);
      return [x, p[1], p[2]];
    })), () => [0, 0, -1], buv(C.badge));
  }
}
// seats and dash, seen when the door is open
function inside(m, C, t, H, dk) {
  m.part = 12; // folded away while the player sits inside, see cabin.js
  const x = C.w * .84,
    y0 = .32,
    y1 = C.top - .10,
    z0 = max(-1.5, t.zb + .25),
    z1 = min(t.zh - .06, t.dz + .1),
    u0 = max(z0, t.tr + .1),
    u1 = min(z1 - .1, t.tf - .08);
  dk([44, 45, 50]);
  m.quad(-x, y0, z0, -x, y0, z1, -x * .7, y1, u1, -x * .7, y1, u0);
  m.quad(x, y0, z1, -x, y0, z1, -x, y0, z0, x, y0, z0);
  m.quad(-x, y0, z1, x, y0, z1, x, C.belt - .05, z1, -x, C.belt - .05, z1);
  m.quad(x, y0, z0, -x, y0, z0, -x * .7, y1, u0, x * .7, y1, u0);
  m.quad(-x * .7, y1, u1, x * .7, y1, u1, x * .7, y1, u0, -x * .7, y1, u0);
  dk([64, 62, 62]);
  for (const s of [1, -1]) {
    H.box(s * .38 - .24, s * .38 + .24, .36, .56, -.15, .38, 'fblrt');
    H.box(s * .38 - .23, s * .38 + .23, .56, 1.12, -.28, -.12, 'fblrt');
  }
  dk([26, 27, 30]);
  H.box(-x, x, .62, C.belt - .06, z1 - .32, z1 - .02, 'bt');
  m.tube(Array.from({ length: 13 }, (_, i) => {
    const a = i / 12 * 2 * PI;
    return [.38 + cos(a) * .18, .86 + sin(a) * .165, z1 - .42 - sin(a) * .06];
  }), .014, 5);
  m.part = 5;
  dk([52, 53, 58]);
  const q = C.w * .93 - .03, a = t.dr + .02, b = t.dz - .02, yb = t.sill + .12;
  m.quad(q, yb, a, q, yb, b, q, C.belt - .06, b, q, C.belt - .06, a);
  m.quad(q, yb, b, q, yb, a, q, C.belt - .06, a, q, C.belt - .06, b);
  m.part = 0;
}
