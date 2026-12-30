// Vehicles you can ride: motorbikes, cars, boats. Parts: 0 body, 1.. wheels, fork, door, each turned by the game.
import { L } from './layers.js';
import { F, G, MB, Frame } from './mesh.js';
import { loft, hull, bike as bikeFar, car as carFar } from './models.js';
import { lerp } from './util.js';
import { pkl, cano } from './rides2.js';
import { tiem } from './heist.js';
import { AUTO, MOTO, PARKED, moto } from './fleet.js';
import { auto } from './auto.js';
const { sin, cos, abs, max, min, PI, sqrt, sign, pow, hypot } = Math,
  W = [255, 255, 255],
  PNT = F.ATLAS | F.SHINY,
  DARK = [34, 35, 39],
  GREY = [92, 95, 100],
  STEEL = [176, 180, 186];
const ring = (x, y, z, a, b, p, ax, n) => {
  const R = [];
  for (let k = 0; k < n; k++) {
    const t = k / n * 2 * PI,
      c = cos(t),
      s = sin(t),
      u = sign(c) * pow(abs(c), 2 / p) * a,
      v = sign(s) * pow(abs(s), 2 / p) * b;
    R.push(ax === 'z' ? [x + u, y + v, z] : ax === 'y' ? [x + v, y, z + u] : [x, y + u, z + v]);
  }
  return R;
};
// smooth lump through rings [x, y, z, half size, half size, squareness], going up along the axis
const pod = (m, S, ax = 'z', n = 12) => loft(m, S.map(([x, y, z, a, b, p = 2.4]) => ring(x, y, z, a, b, p, ax, n)), true, true, true);
const both = (m, S) => {
  loft(m, S, false, false, false);
  loft(m, S.map(r => r.slice().reverse()), false, false, false);
};
const nrm = v => {
  const l = hypot(...v) || 1;
  return v.map(q => q / l);
};
// joined sections with chosen faces only
function skinned(m, S, pick, partOf = () => 0) {
  const n = S[0].length,
    N = S.map(r => r.map(() => [0, 0, 0])),
    f = (a, b, c) => {
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      return [e[2] * g[1] - e[1] * g[2], e[0] * g[2] - e[2] * g[0], e[1] * g[0] - e[0] * g[1]];
    };
  for (let i = 1; i < S.length; i++)
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n, q = f(S[i - 1][j], S[i][j], S[i - 1][k]), r = f(S[i][k], S[i - 1][k], S[i][j]);
      for (const [a, b] of [[i - 1, j], [i, j], [i - 1, k], [i, k]])
        for (let z = 0; z < 3; z++) N[a][b][z] += q[z] + r[z];
    }
  const C = new Map(),
    id = (i, j, p) => {
      const k = i * 1000 + j + p * 1e6;
      let v = C.get(k);
      if (v == null) {
        m.part = p;
        C.set(k, v = m.v(S[i][j][0], S[i][j][1], S[i][j][2], ...nrm(N[i][j]), .5, .5, S[i][j][3] ?? 255));
        m.part = 0;
      }
      return v;
    };
  for (let i = 1; i < S.length; i++)
    for (let j = 0; j < n; j++) {
      if (!pick(i, j)) continue;
      const k = (j + 1) % n, p = partOf(i, j), a = id(i - 1, j, p), b = id(i, j, p), c = id(i, k, p), d = id(i - 1, k, p);
      m.tri(a, c, b);
      m.tri(a, d, c);
    }
}
const cap = (m, R, flip, ao) => {
  let x = 0, y = 0, z = 0;
  for (const p of R) {
    x += p[0];
    y += p[1];
    z += p[2];
  }
  const n = R.length,
    N = [0, 0, flip ? 1 : -1],
    c = m.v(x / n, y / n, z / n, ...N, .5, .5, ao),
    I = R.map(p => m.v(p[0], p[1], p[2], ...N, .5, .5, ao));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    flip ? m.tri(c, I[i], I[j]) : m.tri(c, I[j], I[i]);
  }
};
function tyre(m, r, w, lod, o = {}) { // around the x axis at the origin
  const n = lod ? 14 : 28,
    rev = P => loft(m, P.map(([x, q]) => {
      const R = [];
      for (let k = 0; k < n; k++) {
        const t = k / n * 2 * PI;
        R.push([x, cos(t) * q, sin(t) * q]);
      }
      return R;
    }), true, false, false);
  m.g = G.SOLID;
  m.mat(L.WHITE, [30, 30, 33]);
  const ri = o.rim || r * .70;
  rev(lod ? [[-w * .7, ri], [-w, r * .9], [0, r], [w, r * .9], [w * .7, ri]] : [[-w * .62, ri], [-w * .98, lerp(ri, r, .45)], [-w * .86, r * .955], [-w * .45, r * .993], [0, r], [w * .45, r * .993], [w * .86, r * .955], [w * .98, lerp(ri, r, .45)], [w * .62, ri]]);
  const met = o.col || (o.car ? [150, 154, 160] : [188, 192, 198]);
  for (const s of [1, -1]) {
    const x = s * w * (o.dish ?? .45);
    if (o.car) {
      m.mat(L.WHITE, [22, 22, 25]);
      const c = m.v(x * .35, 0, 0, s, 0, 0, .5, .5);
      let q = -1;
      for (let k = 0; k <= n; k++) {
        const t = k / n * 2 * PI, p = m.v(x * .35, cos(t) * ri, sin(t) * ri, s, 0, 0, .5, .5, 120);
        if (k) s > 0 ? m.tri(c, q, p) : m.tri(c, p, q);
        q = p;
      }
    }
    m.mat(L.WHITE, met, F.SHINY);
    if (lod && !o.car) continue;
    const sp = o.spokes || 5, R0 = o.car ? .055 : .03, wd = o.wd || (o.car ? .017 : .016);
    for (let k = 0; k < (o.twin ? sp * 2 : sp); k++) {
      const t = (o.twin ? (k >> 1) / sp : k / sp) * 2 * PI + (o.twin ? (k & 1 ? .13 : -.13) : 0) + (o.wd < .004 && s < 0 ? .2 : 0),
        c = cos(t),
        d = sin(t),
        a = [x * 1.0, c * R0, d * R0],
        b = [x * .82, c * ri * .97, d * ri * .97],
        g = [0, -d * wd, c * wd],
        P = [[a[0], a[1] - g[1], a[2] - g[2]], [b[0], b[1] - g[1] * 1.5, b[2] - g[2] * 1.5], [b[0], b[1] + g[1] * 1.5, b[2] + g[2] * 1.5], [a[0], a[1] + g[1], a[2] + g[2]]];
      const Q = s > 0 ? P : P.slice().reverse();
      m.quad(...Q[0], ...Q[1], ...Q[2], ...Q[3]);
      if (!o.car) {
        const Z = Q.slice().reverse();
        m.quad(...Z[0], ...Z[1], ...Z[2], ...Z[3]);
      }
    }
    if (o.car) {
      const c = m.v(x * 1.05, 0, 0, s, 0, 0, .5, .5);
      let q = -1;
      for (let k = 0; k <= 10; k++) {
        const t = k / 10 * 2 * PI, p = m.v(x * 1.02, cos(t) * .07, sin(t) * .07, s, 0, 0, .5, .5);
        if (k) s > 0 ? m.tri(c, q, p) : m.tri(c, p, q);
        q = p;
      }
    }
  }
  if (!lod) {
    m.mat(L.WHITE, met, F.SHINY);
    rev([[-w * .62, ri * 1.0], [-w * .5, ri * .94], [0, ri * .90], [w * .5, ri * .94], [w * .62, ri * 1.0]].reverse());
    if (!o.car) {
      m.mat(L.WHITE, STEEL, F.SHINY);
      rev([[-w * 1.1, .028], [w * 1.1, .028]]);
      m.mat(L.WHITE, [150, 152, 156], F.SHINY);
      const c = [w * .95, r * .42];
      for (const s of [1, -1]) {
        let q = -1, e = -1;
        for (let k = 0; k <= 20; k++) {
          const t = k / 20 * 2 * PI,
            a = m.v(c[0], cos(t) * c[1], sin(t) * c[1], s, 0, 0, .5, .5),
            b = m.v(c[0], cos(t) * c[1] * .62, sin(t) * c[1] * .62, s, 0, 0, .5, .5);
          if (k) {
            s > 0 ? (m.tri(e, q, a), m.tri(e, a, b)) : (m.tri(e, a, q), m.tri(e, b, a));
          }
          q = a;
          e = b;
        }
      }
    }
  }
}
const fender = (m, y, z, R, a0, a1, w, n = 9) => {
  const S = [];
  for (let i = 0; i <= n; i++) {
    const t = lerp(a0, a1, i / n), k = i === 0 || i === n ? .8 : 1;
    S.push([-1, -.8, -.35, 0, .35, .8, 1].map(u => {
      const r = R - (abs(u) > .9 ? .035 : u * u * .012);
      return [u * w * k, y + cos(t) * r, z + sin(t) * r];
    }));
  }
  both(m, S);
};
export const BIKE = {
  fork: [0, .80, .42],
  ax: [0, .895, -.446],
  fw: [0, .285, .62],
  rw: [0, .285, -.60],
  R: .285,
  hip: [0, .885, -.20],
  hip2: [0, .915, -.58],
  peg: [.165, .372, .09],
  peg2: [.17, .43, -.40],
  grip: [.30, 1.015, .27]
};
export const GA = {
  ...BIKE,
  fw: [0, .25, .63],
  rw: [0, .25, -.62],
  R: .25,
  hip: [0, .895, -.26],
  hip2: [0, .92, -.62],
  peg: [.115, .395, .16],
  peg2: [.19, .36, -.36],
  grip: [.31, 1.03, .26]
};
export function bike(m, ga, lod) {
  const B = ga ? GA : BIKE,
    H = new Frame(m, 0, 0, 0, 1),
    n = lod ? 8 : 14,
    Pd = (S, ax) => pod(m, S, ax, n),
    paint = () => m.mat(L.WHITE, W, PNT),
    dk = (c = DARK, f = 0) => m.mat(L.WHITE, c, f),
    T = (P, r, s = 6) => m.tube(P, r, lod ? 4 : s);
  m.g = G.SOLID;
  m.part = 0;
  // front shield, open towards the rider
  {
    const Q = ga ? [[.28, .14, .38, .10], [.36, .175, .43, .12], [.50, .205, .475, .14], [.66, .21, .505, .14], [.80, .175, .505, .11], [.90, .12, .475, .07], [.95, .07, .44, .04]] : [[.33, .14, .35, .11], [.40, .185, .385, .17], [.52, .212, .43, .19], [.66, .205, .468, .16], [.80, .16, .48, .11], [.89, .10, .46, .06]],
      sec = d => Q.map(([y, w, z, dp]) => [-1, -.78, -.52, -.25, 0, .25, .52, .78, 1].map(s => [(w - d) * sin(s * 1.25) / sin(1.25), y, z - d - dp * (1 - cos(s * 1.25)) / (1 - cos(1.25))]));
    paint();
    loft(m, sec(0), false, false, false);
    dk([58, 60, 65]);
    loft(m, sec(.012).map(r => r.reverse()), false, false, false);
  }
  if (ga) {
    dk([48, 50, 55]);
    Pd([[0, .262, -.16, .14, .04, 5], [0, .258, .1, .155, .035, 5], [0, .275, .36, .135, .045, 5]]);
    paint();
    Pd([
      [0, .785, -.93, .035, .025, 2.6],
      [0, .735, -.82, .115, .085, 2.8],
      [0, .645, -.56, .15, .165, 3],
      [0, .56, -.32, .155, .21, 3],
      [0, .505, -.16, .125, .20, 3],
      [0, .47, -.09, .07, .13, 3]
    ]);
    dk([28, 29, 33]);
    Pd([[0, .825, -.86, .06, .02, 3], [0, .82, -.74, .125, .045, 3], [0, .785, -.46, .148, .05, 3], [0, .775, -.20, .135, .05, 3], [0, .762, -.07, .08, .032, 3]]);
    dk(GREY);
    Pd([[.075, .25, -.78, .05, .06], [.085, .25, -.62, .075, .10, 3], [.085, .26, -.30, .07, .08, 3], [.07, .27, -.2, .04, .05]]);
  }
  else {
    dk([52, 54, 59]);
    Pd([[0, .50, -.24, .085, .07], [0, .47, -.04, .072, .075], [0, .50, .16, .068, .08], [0, .60, .32, .066, .09], [0, .72, .42, .052, .08]]);
    paint();
    Pd([[0, .795, -.92, .03, .022, 2.6], [0, .755, -.81, .08, .052, 3], [0, .70, -.60, .112, .083, 3], [0, .645, -.36, .122, .098, 3], [0, .585, -.13, .112, .095, 3], [0, .545, .03, .08, .07, 3]]);
    dk([28, 29, 33]);
    Pd([[0, .822, -.82, .07, .016, 3], [0, .818, -.71, .112, .036, 3], [0, .79, -.44, .132, .044, 3], [0, .762, -.17, .122, .044, 3], [0, .742, .03, .072, .034, 3], [0, .728, .10, .036, .016, 3]]);
    dk(GREY);
    Pd([[0, .30, -.17, .085, .085, 4], [0, .30, .02, .10, .10, 4], [0, .32, .10, .08, .08, 4]]);
    Pd([[0, .35, .08, .058, .064, 4], [0, .37, .27, .062, .07, 5]]);
    dk([128, 131, 136], F.SHINY);
    Pd([[-.15, .29, -.03, .055, .055], [-.135, .29, -.03, .08, .08], [.135, .29, -.03, .08, .08], [.15, .29, -.03, .055, .055]], 'x');
    dk([44, 46, 50]);
    Pd([[.085, .285, -.60, .05, .012, 3], [.10, .285, -.35, .052, .014, 3], [.10, .285, -.06, .05, .014, 3]]);
  }
  // exhaust on the right, shock absorbers, rail, pegs
  dk(STEEL, F.SHINY);
  if (!lod) T([[-.05, .26, .2], [-.12, .19, .06], [-.15, .2, -.2]], .016, 6);
  T([[-.155, .215, -.24], [-.17, .25, -.45], [-.18, .315, -.82]], t => .03 + .022 * min(1, t * 3), 8);
  dk([40, 41, 45]);
  m.quad(-.226, .20, -.42, -.232, .235, -.68, -.222, .32, -.68, -.216, .285, -.42);
  T([[-.18, .315, -.82], [-.181, .32, -.845]], .03, 6);
  for (const s of [1, -1]) {
    dk([198, 50, 44]);
    if (!lod) T([[s * .118, .62, -.42], [s * .118, .46, -.51]], .024, 6);
    dk(STEEL, F.SHINY);
    T([[s * .118, .52, -.475], [s * .118, B.rw[1] + .02, -.60]], .014, 5);
    dk(DARK);
    T([[s * .10, .30, -.15], [s * .105, B.rw[1], -.60]], .018, 5);
    T([[s * .08, B.peg[1] - AK, B.peg[2] - .02], [s * (B.peg[0] + .07), B.peg[1] - AK, B.peg[2] - .02]], .013, 5);
    T([[s * .1, B.peg2[1] - AK, B.peg2[2]], [s * (B.peg2[0] + .05), B.peg2[1] - AK, B.peg2[2]]], .012, 5);
  }
  dk(STEEL, F.SHINY);
  T(ga ? [[-.12, .78, -.64], [-.125, .83, -.86], [0, .845, -.95], [.125, .83, -.86], [.12, .78, -.64]] : [[-.10, .77, -.62], [-.108, .81, -.86], [0, .82, -.94], [.108, .81, -.86], [.10, .77, -.62]], .011, 6);
  {
    const y = ga ? .73 : .75;
    m.mat(L.WHITE, [190, 18, 20], F.SIGN | F.SHINY, 90);
    m.sd = 2;
    Pd([[0, y, -.945, .045, .018], [0, y, -.905, .07, .032]]);
    for (const s of [1, -1]) {
      m.mat(L.WHITE, [235, 120, 20], F.SIGN, 90);
      m.sd = s > 0 ? 3 : 4;
      Pd([[s * .125, y - .03, -.93, .018, .014], [s * .125, y - .03, -.88, .032, .022]]);
    }
    m.sd = 0;
  }
  dk(DARK);
  fender(m, B.rw[1], B.rw[2], B.R + .045, -1.9, .35, .062, lod ? 4 : 9);
  H.box(-.012, .012, .40, .60, -.93, -.90, 'fblr');
  m.mat(L.WHITE, [240, 241, 238]);
  const pz = -.955;
  H.q([.095, .47, pz + .02], [-.095, .47, pz + .02], [-.095, .605, pz], [.095, .605, pz]);
  m.mat(L.WHITE, [30, 32, 36]);
  if (!lod)
    for (const [a, b, y] of [[.07, .045, .57], [.03, .005, .57], [-.01, -.035, .57], [-.05, -.07, .57], [.075, .05, .51], [.035, .01, .51], [-.005, -.03, .51], [-.045, -.07, .51]])
      H.q([a, y - .02, pz + .008], [b, y - .02, pz + .008], [b, y + .02, pz + .002], [a, y + .02, pz + .002]);
  // steering part
  m.part = 1;
  const fz = B.fw[2], fy = B.fw[1];
  for (const s of [1, -1]) {
    dk(STEEL, F.SHINY);
    T([[s * .078, .74, .455], [s * .078, fy + .16, lerp(.455, fz, .66)]], .015, 6);
    dk([62, 64, 69]);
    T([[s * .078, fy + .20, lerp(.455, fz, .58)], [s * .078, fy, fz]], .022, 6);
    dk(DARK);
    T([[s * .22, 1.025, .32], [s * .355, 1.012, .265]], .0185, 7);
    if (!lod) {
      dk(STEEL, F.SHINY);
      T([[s * .17, 1.03, .36], [s * .25, 1.02, .37], [s * .35, 1.0, .325]], .006, 4);
    }
    dk(DARK);
    T([[s * .20, 1.04, .335], [s * .235, 1.13, .33], [s * .27, 1.19, .31]], .0065, 4);
    Pd([[s * .29, 1.215, .285, .05, .03, 2.6], [s * .29, 1.215, .30, .062, .042, 2.6], [s * .29, 1.215, .33, .03, .02, 2.6]]);
    m.mat(L.WHITE, [170, 190, 205], F.SHINY);
    H.back(s * .29 - .045, s * .29 + .045, 1.185, 1.245, .283);
  }
  dk([70, 72, 78]);
  T([[-.22, 1.025, .32], [-.1, 1.03, .35], [.1, 1.03, .35], [.22, 1.025, .32]], .012, 5);
  paint();
  fender(m, fy, fz, B.R + .035, -.95, 1.15, .058, lod ? 4 : 9);
  if (ga)
    Pd([[0, 1.0, .28, .09, .03], [0, 1.01, .34, .15, .055, 2.8], [0, .995, .42, .145, .062, 2.8], [0, .975, .48, .09, .045, 2.8]]);
  else
    Pd([[0, .975, .29, .08, .035], [0, .985, .35, .135, .062, 2.8], [0, .965, .45, .125, .075, 2.8], [0, .94, .515, .08, .055, 2.8]]);
  m.mat(L.WHITE, [246, 246, 238], F.SIGN | F.SHINY, 120);
  m.sd = 1;
  if (ga) Pd([[0, .985, .44, .10, .038, 3], [0, .97, .495, .075, .030, 3]]);
  else
    Pd([[0, .952, .47, .098, .062, 2.8], [0, .938, .532, .068, .042, 2.8]]);
  for (const s of [1, -1]) {
    m.mat(L.WHITE, [240, 140, 30], F.SIGN | F.SHINY, 90);
    m.sd = s > 0 ? 3 : 4;
    Pd([[s * .15, .965, .37, .03, .022], [s * .14, .955, .45, .02, .016]]);
  }
  m.sd = 0;
  dk([20, 21, 24]);
  H.q([-.07, 1.035, .30], [.07, 1.035, .30], [.06, 1.058, .37], [-.06, 1.058, .37]);
  m.mat(L.WHITE, [90, 200, 160], F.SIGN, 60);
  if (!lod)
    H.q([-.045, 1.039, .31], [.045, 1.039, .31], [.04, 1.055, .355], [-.04, 1.055, .355]);
  m.part = 2;
  tyre(m, B.R, .042, lod, ga ? { spokes: 6, rim: B.R * .66 } : { spokes: 5 });
  m.part = 3;
  tyre(m, B.R, .05, lod, ga ? { spokes: 6, rim: B.R * .66 } : { spokes: 5 });
  m.part = 0;
}
const AK = .092;
export const CARS = {
  sport: {
    L: 2.24,
    w: .97,
    belt: .86,
    top: 1.20,
    hood: .80,
    nose: .55,
    zh: .92,
    boot: .92,
    zb: -1.72,
    wf: 1.38,
    wr: -1.30,
    R: .33,
    tf: .06,
    tr: -.72,
    tw: .60,
    sill: .14,
    sport: 1
  },
  roadster: {
    L: 2.12,
    w: .90,
    belt: .86,
    top: 1.24,
    hood: .82,
    nose: .62,
    zh: .74,
    boot: .88,
    zb: -.98,
    wf: 1.34,
    wr: -1.24,
    R: .325,
    tf: .30,
    tr: -.6,
    tw: .62,
    sill: .16,
    open: 1,
    sy: .46
  },
  ...AUTO
};
export function car(m, kind, lod, taxi) {
  if (CARS[kind].f) return auto(m, kind, lod, taxi, { pod, tyre });
  const C = CARS[kind],
    H = new Frame(m, 0, 0, 0, 1),
    paint = () => m.mat(L.WHITE, W, PNT),
    dk = (c = DARK, f = 0) => m.mat(L.WHITE, c, f),
    RA = C.R + .055;
  m.g = G.SOLID;
  m.part = 0;
  const Z = new Set([
    -C.L,
    -C.L + .05,
    -C.L + .14,
    -C.L + .3,
    C.L,
    C.L - .05,
    C.L - .14,
    C.L - .3,
    ...(C.f && !lod ? [.022, .09, .21, .4].flatMap(d => [C.L - d, d - C.L]) : []),
    C.zh,
    C.zb,
    C.zh + .25,
    0.02,
    .98
  ].map(v => +v.toFixed(3)));
  for (const z of [C.wf, C.wr])
    for (let k = 0; k <= (lod ? 4 : 8); k++) Z.add(+(z - RA * cos(k / (lod ? 4 : 8) * PI)).toFixed(3));
  for (let z = -C.L + .5; z < C.L - .4; z += lod ? .9 : .3)
    if (![...Z].some(q => abs(q - z) < .1)) Z.add(+z.toFixed(3));
  const zs = [...Z].sort((a, b) => a - b);
  const low = z => {
    let y = C.sill + (C.f ? .06 : .14) * pow(max(0, abs(z) - C.L + .45) / .45, 2);
    for (const q of [C.wf, C.wr]) {
      const d = abs(z - q);
      if (d <= RA + 1e-3) y = max(y, C.R + sqrt(max(0, RA * RA - d * d)) * .98);
    }
    return y;
  },
    wid = z => C.w * (1 - (C.f ? .09 : .16) * pow(abs(z) / C.L, 5) - (C.f ? .07 : .10) * pow(max(0, (abs(z) - C.L + .16) / .16), 2)),
    top = z => z > C.zh ? lerp(C.belt, lerp(C.hood, C.nose, pow((z - C.zh) / (C.L - C.zh), 2.4)), min(1, (z - C.zh) / .25)) - .05 * pow(max(0, (z - C.L + .14) / .14), 2) : z < C.zb ? C.boot - .03 * pow((z - C.zb) / (C.L + C.zb || 1), 2) - .05 * pow(max(0, (-z - C.L + .14) / .14), 2) : lerp(C.boot, C.belt, min(1, max(0, (z - C.zb) / 1.2)));
  const S = zs.map(z => {
    const w = wid(z), l = low(z), t = top(z), a = z > C.zh || z < C.zb ? .018 : 0, h = t - l, r = [];
    const pts = [[.955, 0], [1, .16], [1.0, .45], [.985, .72], [.945, .90], [.86, .985]];
    for (let k = pts.length - 1; k >= 0; k--)
      r.push([-w * pts[k][0], l + h * pts[k][1], z, k === 0 ? 120 : k === 1 ? 210 : 255]);
    for (let k = 0; k < pts.length; k++)
      r.push([w * pts[k][0], l + h * pts[k][1], z, k === 0 ? 120 : k === 1 ? 210 : 255]);
    r.push([w * .45, t + a, z], [-w * .45, t + a, z]);
    return r;
  }),
    nS = S[0].length;
  const door = (i, j) => !lod && zs[i - 1] >= .019 && zs[i] <= .981 && j >= 6 && j <= 10;
  paint();
  skinned(m, S, (i, j) => j !== 5 && !(zs[i - 1] >= C.zb + .1 && zs[i] <= C.zh - .05 && j >= 11 && j <= 13 && C.open), (i, j) => door(i, j) ? 5 : 0);
  m.mat(L.WHITE, [24, 24, 27]);
  skinned(m, S, (i, j) => j === 5);
  paint();
  cap(m, S[S.length - 1], true);
  cap(m, S[0], false);
  // windows and roof
  if (C.open) openTop(m, C, H, lod, paint, dk);
  else {
    const rg = (y, zf, zr, w, bf, br) => {
      const P = [];
      const F1 = [0, .5, .86, 1], z = (u) => zf + bf * (1 - u * u), q = u => zr - br * (1 - u * u);
      for (const u of F1) P.push([u * w, y, z(u)]);
      for (const k of [.36, .63]) P.push([w * 1.015, y, lerp(zf, zr, k)]);
      for (const u of [1, .86, .5, 0, -.5, -.86, -1]) P.push([u * w, y, q(abs(u))]);
      for (const k of [.63, .36]) P.push([-w * 1.015, y, lerp(zf, zr, k)]);
      for (const u of [-1, -.86, -.5]) P.push([u * w, y, z(abs(u))]);
      return P;
    },
      yb = C.belt - .015,
      G0 = rg(yb, C.zh - .02, C.zb - .02, C.w * .872, .09, .06),
      G1 = rg(C.top - .055, C.tf, C.tr, C.tw + .015, .06, .05),
      Gm = G0.map((p, i) => {
        const q = G1[i], t = .55;
        return [lerp(p[0], q[0], t) * 1.018, lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
      });
    m.mat(L.WHITE, [20, 26, 31], F.SHINY);
    const dw = j => !lod && j === 3;
    skinned(m, lod ? [G0, G1] : [G0, Gm, G1], () => true, (i, j) => dw(j) ? 5 : 0);
    C.roof2 ? dk([20, 21, 24], F.SHINY) : paint();
    const R1 = G1.map(p => [p[0] * .99, C.top - .02, (p[2] - (C.tf + C.tr) / 2) * .985 + (C.tf + C.tr) / 2]),
      R2 = G1.map(p => [p[0] * .80, C.top, (p[2] - (C.tf + C.tr) / 2) * .86 + (C.tf + C.tr) / 2]),
      R3 = G1.map(p => [p[0] * .3, C.top + .012, (p[2] - (C.tf + C.tr) / 2) * .4 + (C.tf + C.tr) / 2]);
    loft(m, [G1.map(p => [p[0] * 1.012, p[1] - .012, p[2] + .012 * sign(p[2] - (C.tf + C.tr) / 2)]), R1, R2, R3], true, false, true);
    {
      const n = R3.length,
        ct = m.v(0, C.top + .013, (C.tf + C.tr) / 2, 0, 1, 0, .5, .5),
        I = R3.map(p => m.v(p[0], p[1], p[2], 0, 1, 0, .5, .5));
      for (let i = 0; i < n; i++) {
        const a = I[i], b = I[(i + 1) % n];
        m.tri(ct, a, b);
        m.tri(ct, b, a);
      }
    }
    const pil = (k, r, c, o = 1.004) => {
      c ? dk(c, F.SHINY) : paint();
      for (const s of [1, -1]) {
        const i = s > 0 ? k : (18 - k) % 18;
        m.tube([G0[i], Gm[i], G1[i]].map(p => [p[0] * o, p[1], p[2]]), r, lod ? 4 : 6);
      }
    };
    pil(3, .026);
    pil(4, .022, [22, 23, 26]);
    pil(5, .018, [22, 23, 26]);
    pil(6, kind === 'sedan' ? .040 : .034);
  }
  // lamps, grille, plates, mirrors, handles, door gaps
  const E = C.L, yl = lerp(C.sill + .14, C.nose, .72), yt = lerp(C.sill + .14, C.boot, .74);
  for (const s of [1, -1]) {
    if (!C.f) {
      m.mat(L.WHITE, [250, 250, 244], F.SIGN | F.SHINY, 130);
      m.sd = 1;
      if (C.sport || C.open || C.lux)
        pod(m, C.sport ? [[s * C.w * .74, yl + .055, E - .36, .10, .02, 3], [s * C.w * .70, yl + .045, E - .20, .17, .045, 3], [s * C.w * .62, yl + .015, E + .015, .13, .03, 3]] : [[s * C.w * .74, yl + .05, E - .26, .10, .04, 3], [s * C.w * .705, yl + .03, E - .12, .155, .075, 3], [s * C.w * .66, yl + .015, E + .022, .12, .06, 3]], 'z', lod ? 6 : 12);
      else
        pod(m, [[s * C.w * .70, yl + .02, E - .24, .13, .035, 3], [s * C.w * .665, yl, E - .11, .155, .058, 3], [s * C.w * .60, yl - .015, E - .005, .12, .045, 3]], 'z', lod ? 6 : 10);
      dk([16, 16, 18], F.SHINY);
      pod(m, [[s * C.w * .635, yt, -E + .022, .124, .062, 3], [s * C.w * .70, yt + .01, -E + .125, .155, .082, 3], [s * C.w * .76, yt + .03, -E + .27, .118, .054, 3]], 'z', lod ? 6 : 10);
      m.mat(L.WHITE, [168, 8, 14], F.SIGN | F.SHINY, 100);
      m.sd = 2;
      pod(m, [[s * C.w * .64, yt, -E - .03, .115, .052, 3], [s * C.w * .70, yt + .01, -E + .05, .165, .074, 3], [s * C.w * .765, yt + .03, -E + .22, .135, .055, 3]], 'z', lod ? 6 : 10);
      m.mat(L.WHITE, [240, 130, 24], F.SIGN | F.SHINY, 90);
      m.sd = s > 0 ? 3 : 4;
      pod(m, [[s * C.w * .62, yl - .11, E - .06, .05, .022, 3], [s * C.w * .60, yl - .11, E + .004, .045, .02, 3]], 'z', 6);
    }
    m.sd = 0;
    m.part = s > 0 && !lod ? 5 : 0;
    paint();
    pod(m, [[s * (C.w + .02), C.belt + .05, C.zh - .28, .055, .035, 2.6], [s * (C.w + .055), C.belt + .075, C.zh - .21, .095, .062, 2.8], [s * (C.w + .055), C.belt + .075, C.zh - .13, .06, .04, 2.6]], 'z', 8);
    if (!lod) {
      m.mat(L.WHITE, [168, 188, 204], F.SHINY);
      H.back(s * (C.w + .055) - .07, s * (C.w + .055) + .07, C.belt + .03, C.belt + .12, C.zh - .285);
    }
    m.part = 0;
    if (!lod) {
      const side = (z, y) => {
        const w = wid(z), l = low(z), t = top(z), v = (y - l) / (t - l);
        const P = [[0, .955], [.16, 1], [.45, 1], [.72, .985], [.90, .945], [.985, .86]];
        let i = 1;
        while (i < 5 && P[i][0] < v) i++;
        const a = P[i - 1], b = P[i];
        return s * (w * lerp(a[1], b[1], min(1, max(0, (v - a[0]) / (b[0] - a[0])))) + .0015);
      };
      dk([14, 14, 16]);
      for (const z of [.98, .02, -.92]) {
        if (z < C.wr + RA + .02 && z < 0) continue;
        m.tube([.02, .3, .5, .7, .88, .97].map(v => {
          const y = lerp(low(z) + .03, top(z), v);
          return [side(z, y), y, z];
        }), .0042, 3);
      }
      dk(STEEL, F.SHINY);
      for (const z of [.12, -.82]) {
        m.part = s > 0 && z > 0 ? 5 : 0;
        const y = C.belt - .16;
        m.tube([[side(z, y) + s * .004, y, z - .0], [side(z, y) + s * .024, y + .004, z + .03], [side(z, y) + s * .024, y + .004, z + .13], [side(z, y) + s * .004, y, z + .16]], .010, 5);
        m.part = 0;
      }
    }
  }
  if (!C.f) {
    dk([20, 21, 24]);
    H.box(-C.w * .46, C.w * .46, yl - .055, yl + .035, E - .05, E + .006, 'f');
    H.box(-C.w * .56, C.w * .56, C.sill + .16, C.sill + .30, E - .05, E + .006, 'f');
    H.box(-C.w * .60, C.w * .60, C.sill + .12, C.sill + .22, -E - .008, -E + .05, 'b');
    if (!lod) {
      dk(STEEL, F.SHINY);
      H.box(-C.w * .46, C.w * .46, yl - .012, yl - .002, E, E + .01, 'ft');
      H.box(-C.w * .46, C.w * .46, yl + .036, yl + .046, E - .01, E + .01, 'ft');
      m.ball(0, yl + .012, E + .008, .04, 10, 6, .8);
    }
    m.mat(L.WHITE, [242, 243, 240]);
    H.front(-.24, .24, C.sill + .30, C.sill + .41, E + .012);
    H.back(-.24, .24, yt - .20, yt - .07, -E - .014);
    if (!lod) {
      m.mat(L.WHITE, [30, 32, 36]);
      for (let i = 0; i < 7; i++) {
        const x = -.19 + i * .058;
        if (i === 3) continue;
        H.front(x, x + .032, C.sill + .325, C.sill + .385, E + .015);
        H.back(x, x + .032, yt - .17, yt - .10, -E - .017);
      }
    }
  }
  if (!lod && !C.f) {
    const bw = C.w * .50, yb1 = C.sill + .36, ze = -E - .004;
    dk([15, 15, 17]);
    m.tube([[-bw, yt + .12, ze + .05], [-bw * .98, yb1, ze - .004], [bw * .98, yb1, ze - .004], [bw, yt + .12, ze + .05]], .005, 3);
    m.tube([[-C.w * .84, yb1 - .02, ze + .03], [0, yb1 - .025, ze - .006], [C.w * .84, yb1 - .02, ze + .03]], .005, 3);
    dk(STEEL, F.SHINY);
    H.box(-bw * .62, bw * .62, yt - .035, yt - .018, ze - .008, ze + .02, 'btu');
    m.tube([[C.w * .5, C.sill + .06, -E + .1], [C.w * .5, C.sill + .06, -E - .03]], .026, 8);
  }
  if (!C.f) extras(m, C, H, lod, paint, dk, yl);
  if (!lod && !C.open) { // dark inside, seen when the door is open
    const x = C.w * .84, y0 = .30, y1 = C.top - (C.sport ? .17 : .08), z0 = C.zb + .25, z1 = C.zh - .02;
    const u0 = max(z0, C.tr + .06), u1 = C.tf - .03;
    dk([44, 45, 50]);
    m.quad(-x, y0, z0, -x, y0, z1, -x * .7, y1, u1, -x * .7, y1, u0);
    m.quad(x, y0, z1, -x, y0, z1, -x, y0, z0, x, y0, z0);
    m.quad(-x, y0, z1, x, y0, z1, x, C.belt, z1, -x, C.belt, z1);
    m.quad(x, y0, z0, -x, y0, z0, -x * .7, y1, u0, x * .7, y1, u0);
    m.quad(-x, y1, u1, x * .7, y1, u1, x * .7, y1, u0, -x * .7, y1, u0);
    dk([64, 62, 62]);
    for (const s of [1, -1]) {
      H.box(s * .38 - .24, s * .38 + .24, .34, .56, -.15, .38, 'fblrt');
      H.box(s * .38 - .23, s * .38 + .23, .56, 1.16, -.28, -.12, 'fblrt');
    }
    dk([26, 27, 30]);
    H.box(-x, x, .62, C.belt - .03, z1 - .34, z1 - .02, 'bt');
    m.tube(Array.from({ length: 13 }, (_, i) => {
      const t = i / 12 * 2 * PI;
      return [.38 + cos(t) * .18, .86 + sin(t) * .165, z1 - .42 - sin(t) * .06];
    }), .014, 5);
    m.part = 5;
    dk([52, 53, 58]);
    const q = C.w * .955 - .03;
    m.quad(q, C.sill + .12, .03, q, C.sill + .12, .97, q, C.belt - .03, .97, q, C.belt - .03, .03);
    m.quad(q, C.sill + .12, .97, q, C.sill + .12, .03, q, C.belt - .03, .03, q, C.belt - .03, .97);
    m.part = 0;
  }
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
    for (const s of [1, -1]) {
      const x = s * (C.w + .012), a = s > 0 ? .95 : -.92, b = s > 0 ? -.92 : .95, y0 = C.belt - .40, y1 = C.belt - .10;
      m.quad(x, y0, a, x, y0, b, x, y1, b, x, y1, a, 0, .752, 1, .998);
    }
    m.mat(L.COPS, W, F.SHINY);
    H.top(-.5, .5, C.hood + .035, C.zh + .3, C.zh + .62, 0, .502, 1, .748);
  }
  if (taxi === 1) {
    m.mat(L.WHITE, [252, 250, 236], F.SIGN | F.SHINY, 120);
    pod(m, [[0, C.top + .075, -.02 + C.tr * .3, .15, .055, 4], [0, C.top + .08, .05 + C.tr * .3, .17, .065, 4], [0, C.top + .075, .12 + C.tr * .3, .15, .055, 4]]);
    m.mat(L.WHITE, [214, 34, 38]);
    H.box(-.10, .10, C.top + .065, C.top + .095, -.03 + C.tr * .3, .13 + C.tr * .3, 'fb');
  }
  [[C.wf, 1], [C.wf, -1], [C.wr, 1], [C.wr, -1]].forEach(([z, s], i) => {
    m.part = i + 1;
    tyre(m, C.R, C.sport ? .135 : .11, lod, {
      car: 1,
      rim: C.R * (C.f ? .76 : .68),
      spokes: C.spokes ? C.spokes : C.sport ? 10 : C.lux ? 16 : kind === 'sedan' ? 10 : kind === 'suv' ? 12 : 9,
      dish: .82,
      col: C.sport ? [58, 60, 66] : C.lux || C.open ? [206, 208, 212] : null
    });
  });
  m.part = 0;
}
// low cars get wings and vents, long ones get chrome
function extras(m, C, H, lod, paint, dk, yl) {
  const E = C.L;
  if (C.sport) {
    paint();
    H.box(-.86, .86, 1.10, 1.135, -E - .02, -E + .30, 'fbtulr');
    for (const s of [1, -1]) {
      H.box(s * .86 - .02, s * .86 + .02, 1.02, 1.20, -E - .04, -E + .32, 'fblrt');
      dk(DARK, F.SHINY);
      m.tube([[s * .52, .90, -E + .22], [s * .54, 1.11, -E + .14]], .022, 6);
      m.tube([[s * (C.w - .02), .165, .92], [s * (C.w + .025), .15, 0], [s * (C.w - .02), .165, -.84]], .035, 5);
      pod(m, [[s * (C.w - .055), .66, -.96, .05, .02, 3], [s * (C.w - .02), .64, -.80, .05, .085, 3], [s * (C.w - .035), .62, -.60, .03, .03, 3]], 'z', lod ? 6 : 10);
      paint();
    }
    dk([18, 19, 22]);
    H.box(-.80, .80, .10, .145, E - .30, E + .045, 'ftlru');
    H.box(-.62, .62, .16, .30, E - .1, E + .008, 'f');
    H.box(-.74, .74, .20, .40, -E - .012, -E + .1, 'b');
    if (!lod)
      for (let i = -3; i <= 3; i++)
        H.box(i * .17 - .008, i * .17 + .008, .11, .30, -E - .05, -E + .12, 'blru');
    dk(STEEL, F.SHINY);
    for (const x of [.13, .27, -.13, -.27]) m.tube([[x, .46, -E + .08], [x, .46, -E - .035]], .042, 10);
    dk([10, 10, 12]);
    for (const x of [.13, .27, -.13, -.27]) m.ball(x, .46, -E - .03, .034, 8, 5, .3);
    if (!lod) {
      dk([20, 21, 24]);
      for (let i = 0; i < 4; i++)
        H.box(-.40, .40, 1.055 - i * .045, 1.066 - i * .045, -1.05 - i * .13, -.97 - i * .13, 'fbtu');
      for (const s of [1, -1])
        pod(m, [[s * .40, C.hood + .005, 1.20, .02, .012, 3], [s * .42, C.hood + .0, 1.36, .10, .02, 3], [s * .44, C.hood - .04, 1.56, .04, .01, 3]], 'z', 8);
    }
  }
  if (C.lux) {
    dk(STEEL, F.SHINY);
    H.box(-.40, .40, yl - .20, yl + .12, E - .04, E + .02, 'ftlru');
    dk([16, 17, 20]);
    H.box(-.37, .37, yl - .175, yl + .095, E, E + .024, 'f');
    dk(STEEL, F.SHINY);
    if (!lod)
      for (let i = -8; i <= 8; i++)
        H.box(i * .042 - .006, i * .042 + .006, yl - .175, yl + .095, E, E + .034, 'flr');
    for (const s of [1, -1]) {
      m.tube([[s * (C.w + .004), .40, 1.12], [s * (C.w + .010), .39, 0], [s * (C.w + .004), .40, -1.02]], .014, 5);
      m.tube([[s * .60, .24, -E + .08], [s * .60, .24, -E - .03]], .045, 8);
    }
    m.ball(0, yl + .16, E - .06, .035, 8, 6, 1.2);
  }
}
// no roof: windscreen, dash, seats, folded hood
function openTop(m, C, H, lod, paint, dk) {
  const z1 = C.zh - .04, z0 = C.zb + .12, x = C.w * .84, y0 = .24, yb = C.belt;
  dk([52, 46, 42]);
  m.quad(-x, y0, z1, x, y0, z1, x, y0, z0, -x, y0, z0);
  m.quad(-x, y0, z0, x, y0, z0, x, yb, z0, -x, yb, z0);
  m.quad(x, y0, z1, -x, y0, z1, -x, yb, z1, x, yb, z1);
  for (const s of [1, -1]) {
    const X = s * C.w * .90;
    if (s > 0) m.quad(X, y0, z0, X, y0, z1, X, yb - .02, z1, X, yb - .02, z0);
    else m.quad(X, y0, z1, X, y0, z0, X, yb - .02, z0, X, yb - .02, z1);
    dk([176, 60, 40]);
    H.box(s * .38 - .25, s * .38 + .25, .26, .46, -.30, .28, 'fblrt');
    pod(m, [[s * .38, .44, -.34, .25, .06, 4], [s * .38, .72, -.42, .245, .07, 4], [s * .38, .98, -.50, .17, .05, 4], [s * .38, 1.10, -.52, .11, .035, 4]], 'y', lod ? 6 : 12);
    dk([52, 46, 42]);
  }
  dk([28, 29, 32]);
  H.box(-x, x, yb - .20, yb + .01, z1 - .32, z1, 'bt');
  H.box(-.09, .09, y0, .52, -.5, z1 - .3, 'tlrb');
  dk(STEEL, F.SHINY);
  m.tube([[0, .52, .16], [0, .62, .18]], .016, 5);
  dk([22, 23, 26]);
  m.tube(Array.from({ length: 13 }, (_, i) => {
    const t = i / 12 * 2 * PI;
    return [.38 + cos(t) * .175, .80 + sin(t) * .16, z1 - .40 - sin(t) * .06];
  }), .014, 5);
  m.tube([[.38, .80, z1 - .40], [.38, .76, z1 - .30]], .03, 5);
  const S = [[C.zh - .02, yb - .01, .80], [C.tf + .12, C.top, .64]].map(([z, y, w]) => [-1, -.6, 0, .6, 1].map(u => [u * w, y, z + .12 * (1 - u * u)]));
  m.mat(L.WHITE, [70, 96, 110], F.SHINY);
  loft(m, S, false, false, false);
  loft(m, S.map(r => r.slice().reverse()), false, false, false);
  dk([24, 25, 28], F.SHINY);
  m.tube(S[1], .02, 6);
  for (const s of [0, 4]) m.tube([S[0][s], S[1][s]], .022, 6);
  dk([34, 32, 34]);
  pod(m, [[0, yb + .01, C.zb - .10, C.w * .70, .03, 4], [0, yb + .035, C.zb + .02, C.w * .78, .055, 4], [0, yb + .02, C.zb + .14, C.w * .78, .04, 4]], 'z', lod ? 8 : 14);
  dk(STEEL, F.SHINY);
  for (const s of [1, -1])
    m.tube([[s * .22, yb, z0 + .02], [s * .22, 1.04, z0 + .03], [s * .54, 1.04, z0 + .03], [s * .54, yb, z0 + .02]], .02, 6);
}
// long wooden boat with a tail motor (part 1 turns with the tiller), and a small rowing boat (part 1 = oars)
export function boat(m, kind, lod) {
  const H = new Frame(m, 0, 0, 0, 1);
  m.part = 0;
  if (kind === 'volai') {
    hull(m, 7.6, .70, -.22, .34, .55, [54, 118, 170], [206, 198, 182], .82);
    m.g = G.SOLID;
    m.mat(L.WOOD, [200, 164, 120]);
    for (const v of [-1.55, -.2, 1.1]) H.box(-.62, .62, .18, .235, v - .15, v + .15, 'fbtu');
    m.mat(L.WHITE, [236, 238, 236], F.SHINY);
    for (const s of [1, -1])
      m.tube(Array.from({ length: 10 }, (_, i) => {
        const t = i / 9, z = (t - .5) * 7.5, k = t < .5 ? lerp(.82, 1, min(1, t * 3)) : pow(1 - pow((t - .5) * 2, 2.6), .6);
        return [s * max(.05, .70 * k), .345 + pow(max(0, t - .55) / .45, 2) * .55 + pow(max(0, .2 - t) / .2, 2) * .165, z];
      }), .022, 5);
    if (!lod) {
      m.mat(L.WHITE, [246, 246, 240]);
      for (const s of [1, -1]) {
        const E = new Frame(m, s * .47, 2.75, s * .9, .42);
        E.front(-.16, .16, .30, .46, .02);
        m.mat(L.WHITE, [22, 22, 26]);
        E.front(-.05, .05, .32, .43, .03);
        m.mat(L.WHITE, [246, 246, 240]);
      }
    }
    m.part = 1;
    m.mat(L.WHITE, [62, 66, 72], F.SHINY);
    pod(m, [[0, .25, -.20, .13, .12, 4], [0, .27, 0, .17, .15, 4], [0, .26, .18, .13, .12, 4]]);
    m.mat(L.WHITE, [196, 44, 38], F.SHINY);
    pod(m, [[0, .38, -.1, .08, .05, 3], [0, .40, .02, .11, .06, 3], [0, .38, .12, .07, .04, 3]]);
    m.mat(L.WHITE, [120, 124, 130], F.SHINY);
    m.tube([[0, .2, -.15], [0, -.42, -2.35]], .028, 6);
    m.tube([[.02, .3, .15], [.04, .46, .62], [.04, .50, .98]], .017, 6);
    m.mat(L.WHITE, [24, 24, 28]);
    m.tube([[.04, .485, .80], [.04, .50, 1.0]], .024, 6);
    if (!lod) {
      m.mat(L.WHITE, [210, 170, 60], F.SHINY);
      for (let k = 0; k < 3; k++) {
        const t = k * 2.094, a = [cos(t) * .14, sin(t) * .14];
        m.quad(-.02, -.42, -2.35, .02, -.42, -2.35, a[0] + .03, -.42 + a[1], -2.38, a[0] - .03, -.42 + a[1], -2.32);
        m.quad(.02, -.42, -2.35, -.02, -.42, -2.35, a[0] - .03, -.42 + a[1], -2.32, a[0] + .03, -.42 + a[1], -2.38);
      }
    }
  }
  else {
    hull(m, 5.8, .68, -.16, .3, .46, [132, 98, 68], [166, 134, 100], .5);
    m.g = G.SOLID;
    m.mat(L.WOOD, [186, 148, 104]);
    for (const v of [-.9, .5]) H.box(-.62, .62, .16, .215, v - .15, v + .15, 'fbtu');
    for (const s of [1, -1]) {
      m.part = s > 0 ? 1 : 2;
      m.mat(L.WOOD, [170, 128, 84]);
      m.tube([[-s * .06, .42, .62], [0, 0, 0], [s * .55, -.42, -1.15]], .018, 5);
      H.box(s * .55 - .07, s * .55 + .07, -.52, -.36, -1.75, -1.1, 'fblrtu');
    }
  }
  m.part = 0;
}
// shoulder pole with two baskets for street sellers: 0 pole, 1 front, 2 back
export function ganh(m, lod) {
  m.g = G.SOLID;
  m.part = 0;
  m.mat(L.WOOD, [196, 158, 104]);
  m.tube([[0, -.05, -.82], [0, .012, -.4], [0, .025, 0], [0, .012, .4], [0, -.05, .82]], .019, 6);
  for (const p of [1, 2]) {
    m.part = p;
    m.mat(L.WHITE, [180, 150, 100]);
    if (!lod)
      for (let k = 0; k < 4; k++) {
        const t = k * PI / 2 + .78;
        m.tube([[0, 0, 0], [cos(t) * .24, -.62, sin(t) * .24]], .005, 3);
      }
    m.mat(L.WOOD, [206, 170, 112]);
    pod(m, [[0, -.80, 0, .17, .17], [0, -.72, 0, .25, .25], [0, -.62, 0, .27, .27]], 'y', lod ? 8 : 14);
    for (let k = 0; k < (lod ? 5 : 11); k++) {
      const a = k * 2.4, r = .05 + .017 * k;
      m.mat(L.WHITE, p === 1 ? [[238, 150, 40], [240, 170, 50], [224, 120, 36]][k % 3] : [[196, 40, 60], [110, 160, 60], [226, 190, 70]][k % 3]);
      m.ball(cos(a) * r, -.585 + .02 * sin(k * 5), sin(a) * r, .058, lod ? 5 : 8, lod ? 3 : 5);
    }
  }
  m.part = 0;
}
// make every face look outwards and every normal agree with its face
function tidy(o, keep = []) {
  const P = new Int16Array(o.vb),
    N = new Int8Array(o.vb),
    I = new Uint32Array(o.ib),
    n = o.nv,
    up = new Int32Array(n).map((_, i) => i),
    find = i => {
      while (up[i] !== i) i = up[i] = up[up[i]];
      return i;
    };
  for (let i = 0; i < I.length; i += 3) {
    up[find(I[i])] = find(I[i + 1]);
    up[find(I[i + 1])] = find(I[i + 2]);
  }
  const S = new Map();
  for (let i = 0; i < I.length; i += 3) {
    const r = find(I[i]);
    let c = S.get(r);
    if (!c) S.set(r, c = { t: [], s: [0, 0, 0] });
    c.t.push(i);
    for (let k = 0; k < 3; k++)
      c.s[k] += (P[I[i] * 12 + k] + P[I[i + 1] * 12 + k] + P[I[i + 2] * 12 + k]) / 3;
  }
  const cr = i => {
    const [a, b, c] = [I[i] * 12, I[i + 1] * 12, I[i + 2] * 12],
      e = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]],
      g = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    return [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
  },
    W = new Float64Array(n);
  for (const [r, c] of S) {
    let sk = 0;
    for (let i = 0; i < keep.length; i += 2) if (r >= keep[i] && r < keep[i + 1]) {
      sk = 1;
      break;
    }
    if (sk) continue;
    const m = c.s.map(v => v / c.t.length);
    let V = 0, A = 0;
    for (const i of c.t) {
      const q = cr(i), a = I[i] * 12;
      V += ((P[a] - m[0]) * q[0] + (P[a + 1] - m[1]) * q[1] + (P[a + 2] - m[2]) * q[2]) / 6;
      A += hypot(...q) / 2;
    }
    if (V < -.004 * A ** 1.5)
      for (const i of c.t) {
        const t = I[i + 1];
        I[i + 1] = I[i + 2];
        I[i + 2] = t;
      }
  }
  for (let i = 0; i < I.length; i += 3) {
    const q = cr(i);
    for (let k = 0; k < 3; k++) {
      const v = I[i + k];
      W[v] += q[0] * N[v * 24 + 8] + q[1] * N[v * 24 + 9] + q[2] * N[v * 24 + 10];
    }
  }
  for (let v = 0; v < n; v++)
    if (W[v] < 0)
      for (let k = 8; k < 11; k++) N[v * 24 + k] = max(-127, -N[v * 24 + k]);
  return o;
}
export function buildRides() {
  const O = [],
    mk = (name, sc, f, r) => O.push({ name, r, outs: [0, 1].map(l => {
      const m = new MB(0, 0, sc, 2048);
      f(m, l);
      return tidy(m.out(), m.keep);
    }) });
  for (const k in MOTO) mk(k, 8000, (m, l) => moto(m, k, l, { pod, tyre, fender, loft }), 1.15);
  mk('tiem', 3000, (m, l) => tiem(m, l, { L, F, G, Frame, W }), 6.5);
  mk('pkl', 8000, (m, l) => pkl(m, l, { pod, tyre, fender }), 1.2);
  mk('cano', 6000, (m, l) => cano(m, l, { pod }), 4.2);
  for (const k of ['sport', 'roadster']) mk(k, 6000, (m, l) => car(m, k, l), 2.6);
  for (const k in AUTO) mk(k, 6000, (m, l) => car(m, k, l), AUTO[k].L + .4);
  mk('taxi', 6000, (m, l) => car(m, 'vf5', l, 1), 2.4);
  mk('cop', 6000, (m, l) => car(m, 'sedan', l, 2), 2.6);
  mk('copbike', 8000, (m, l) => {
    moto(m, 'exciter', l, { pod, tyre, fender, loft });
    m.part = 0;
    m.g = G.SOLID;
    const H = new Frame(m, 0, 0, 0, 1);
    m.mat(L.WHITE, [240, 242, 244], F.SHINY);
    H.box(-.24, .24, .80, 1.06, -1.0, -.66, 'fblrt');
    m.mat(L.COPS, W);
    H.back(-.23, .23, .86, 1.0, -1.004, 0, .752, 1, .998);
    m.mat(L.WHITE, [30, 90, 240], F.SIGN | F.SHINY, 120);
    m.sd = 4;
    H.box(-.12, .12, 1.06, 1.16, -.9, -.74, 'fblrt');
    m.sd = 0;
  }, 1.2);
  mk('volai', 4000, (m, l) => boat(m, 'volai', l), 5);
  mk('sampan', 4000, (m, l) => boat(m, 'sampan', l), 3.4);
  mk('ganh', 16000, ganh, 1.2);
  return O;
}

// the same vehicles standing at the kerb: every part put in its place, lamps off. Returns the near model of a prop
export function parked(name, o) {
  const vb = o.vb.slice(0),
    P = new Int16Array(vb),
    N = new Int8Array(vb),
    U = new Uint8Array(vb),
    q = 1 / o.sc,
    C = CARS[name],
    B = MOTO[name]?.B || BIKE,
    at = p => C ? p >= 1 && p <= 4 ? [(p & 1 ? 1 : -1) * (C.w - .10), C.R, p < 3 ? C.wf : C.wr] : [0, 0, 0] : p === 2 ? B.fw : p === 3 ? B.rw : [0, 0, 0];
  for (let i = 0; i < o.nv; i++) {
    const d = at(N[i * 24 + 11]);
    for (let k = 0; k < 3; k++) P[i * 12 + k] += Math.round(d[k] * q);
    P[i * 12 + 3] = 0;
    N[i * 24 + 11] = 0;
    if (U[i * 24 + 21] & F.SIGN) {
      U[i * 24 + 21] &= ~F.SIGN;
      U[i * 24 + 22] = 0;
    }
  }
  return { ...o, vb, ib: o.ib, y0: C ? 0 : o.y0 };
}
export { PARKED };
