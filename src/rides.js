// Vehicles you can ride: motorbikes, cars, boats. Parts: 0 body, 1.. wheels, fork, door, each turned by the game.
import { a350Meshes, a321Meshes, airplaneCabin, AIRCRAFT_RADIUS } from './aircraftmodel.js';
import { L } from './layers.js';
import { F, G, MB, Frame } from './mesh.js';
import { loft, hull, bike as bikeFar, car as carFar } from './models.js';
import { lerp } from './util.js';
import { pkl, cano } from './rides2.js';
import { tiem } from './heist.js';
import { AUTO, MOTO, PARKED, moto, puv } from './fleet.js';
import { auto } from './auto.js';
import { rim } from './cabin.js';
import { tankMesh } from './tank.js';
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
      if (o.car && !lod) {
        // a spoke with a raised spine and sides, so light runs along it
        const w1 = wd * (o.wide || 1.25), w2 = w1 * (o.tp || 1.5), A = [x * 1.04, c * R0, d * R0], B = [x * .90, c * ri * .97, d * ri * .97],
          of = (p, k, dx) => [p[0] - dx * x, p[1] - d * k, p[2] + c * k],
          fc = (p, q, u, v) => s > 0 ? m.quad(...p, ...q, ...u, ...v) : m.quad(...v, ...u, ...q, ...p);
        const l0 = of(A, -w1, .06), l1 = of(B, -w2, .06), r0 = of(A, w1, .06), r1 = of(B, w2, .06), L0 = of(A, -w1, .3), L1 = of(B, -w2, .3), K0 = of(A, w1, .3), K1 = of(B, w2, .3);
        fc(l0, l1, B, A);
        fc(A, B, r1, r0);
        fc(L0, L1, l1, l0);
        fc(r0, r1, K1, K0);
        continue;
      }
      m.quad(...Q[0], ...Q[1], ...Q[2], ...Q[3]);
      if (!o.car) {
        const Z = Q.slice().reverse();
        m.quad(...Z[0], ...Z[1], ...Z[2], ...Z[3]);
      }
    }
    if (o.car && !lod) {
      const ring = (x0, x1, r0, r1, N = 28) => {
        for (let k = 0; k < N; k++) {
          const a = k / N * 2 * PI, b = (k + 1) / N * 2 * PI, p = [x0, cos(a) * r0, sin(a) * r0], q = [x1, cos(a) * r1, sin(a) * r1], u = [x1, cos(b) * r1, sin(b) * r1], v = [x0, cos(b) * r0, sin(b) * r0];
          s > 0 ? m.quad(...p, ...q, ...u, ...v) : m.quad(...v, ...u, ...q, ...p);
        }
      };
      ring(x * .93, x * .88, ri * .93, ri * 1.0);
      // brake disc and caliper behind the spokes
      m.mat(L.WHITE, [118, 120, 124], F.SHINY);
      ring(x * .52, x * .52, ri * .34, ri * .74, 20);
      m.mat(L.WHITE, o.cal || [58, 60, 64], F.SHINY);
      for (let k = 0; k < 4; k++) {
        const a = -.5 + k * .25, b = a + .25, y = (t, q) => [x * .60, sin(t) * q, cos(t) * q], p = y(a, ri * .52), q = y(a, ri * .84), u = y(b, ri * .84), v = y(b, ri * .52);
        s > 0 ? m.quad(...v, ...u, ...q, ...p) : m.quad(...p, ...q, ...u, ...v);
      }
      m.mat(L.WHITE, met, F.SHINY);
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
  sport: AUTO.sport,
  roadster: AUTO.roadster,
  ...AUTO
};
export function car(m, kind, lod, taxi) {
  const C = CARS[kind], at = auto(m, kind, lod, taxi, { pod, tyre }), H = new Frame(m, 0, 0, 0, 1);
  if (C.sport) wings(m, C, H, lod, at);
  if (C.open) openTop(m, C, H, lod, () => m.mat(L.WHITE, W, PNT), (c = DARK, f = 0) => m.mat(L.WHITE, c, f));
}
// what makes the fast one look fast: swan-neck wing, splitter, side blades, air scoops, slats over the engine
function wings(m, C, H, lod, { end }) {
  const E = C.L, dk = (c = [20, 21, 24], f = 0) => m.mat(L.WHITE, c, f), paint = () => m.mat(L.WHITE, W, PNT);
  m.part = 0;
  m.g = G.SOLID;
  // wing: a thin curved blade
  const N = lod ? 6 : 14, blade = (z, y, dz, th) => {
    for (const up of [1, 0])
      sheetY(m, Array.from({ length: N + 1 }, (_, i) => {
        const u = i / N * 2 - 1, dy = -.035 * u * u;
        return [[u * .84, y + dy + (up ? th : 0), z + dz], [u * .84, y + dy + .012 + (up ? th : 0), z + dz * .4], [u * .84, y + dy + .034 + (up ? th : 0), z]];
      }), up);
  };
  dk([22, 23, 26], F.SHINY);
  blade(-E + .02, 1.145, .30, .022);
  for (const s of [1, -1]) {
    H.box(s * .845 - .007, s * .845 + .007, 1.075, 1.175, -E, -E + .33, 'fblrtu');
    m.tube([[s * .50, .93, -E + .34], [s * .50, 1.08, -E + .30], [s * .50, 1.19, -E + .20], [s * .50, 1.165, -E + .13]], .016, lod ? 4 : 6);
    // blade along the sill and scoop behind the door
    m.tube([[s * (C.w - .07), .125, 1.0], [s * (C.w + .012), .115, .4], [s * (C.w + .012), .115, -.4], [s * (C.w - .05), .13, -.92]], .030, 5);
  }
  dk([19, 20, 23]);
  // splitter that follows the curve of the nose
  const X = Array.from({ length: 13 }, (_, i) => (i / 6 - 1) * C.w * .90), lip = X.map(x => {
    const p = end(1, abs(x), .20, 0);
    return [x, p[2] + .035 - .03 * pow(abs(x) / C.w, 4)];
  });
  for (let i = 1; i < 13; i++) {
    const [a, p] = lip[i - 1], [b, q] = lip[i];
    m.quad(a, .148, p, b, .148, q, b, .154, q - .3, a, .154, p - .3);
    m.quad(a, .130, p, b, .130, q, b, .148, q, a, .148, p);
    m.quad(a, .130, p - .3, b, .130, q - .3, b, .130, q, a, .130, p);
  }
  if (!lod) {
    // diffuser: a sloping floor that rises to the tail, with low vanes running along it
    const zf = -E + .78, zr = -E + .07, yf = .150, yr = .285, x0 = C.w * .74;
    m.quad(-x0, yf, zf, x0, yf, zf, x0, yr, zr, -x0, yr, zr);
    m.quad(-x0, yr, zr, x0, yr, zr, x0, yf, zf, -x0, yf, zf);
    for (const u of [-.86, -.52, -.18, .18, .52, .86]) {
      const x = u * x0;
      for (const q of [1, -1]) {
        const e = x + q * .007, A = [e, yf, zf], B = [e, yr, zr], D = [e, yr - .052, zr + .015], Z = [e, yf - .012, zf - .1];
        q > 0 ? m.quad(...A, ...Z, ...D, ...B) : m.quad(...B, ...D, ...Z, ...A);
      }
      m.quad(x - .007, yr - .052, zr + .015, x + .007, yr - .052, zr + .015, x + .007, yr, zr, x - .007, yr, zr);
    }
    for (let i = 0; i < 5; i++) {
      const z = -1.02 - i * .15, y = 1.035 - i * .028;
      H.box(-.40 + i * .02, .40 - i * .02, y, y + .012, z - .085, z, 'fbtu');
    }
  }
}
// a strip of quads seen from above or below
function sheetY(m, P, up) {
  for (let i = 1; i < P.length; i++)
    for (let j = 1; j < P[0].length; j++) {
      const a = P[i - 1][j - 1], b = P[i][j - 1], c = P[i][j], d = P[i - 1][j];
      m.quad(...a, ...d, ...c, ...b);
      m.quad(...a, ...b, ...c, ...d);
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
  m.part = 6;
  m.tube(Array.from({ length: 25 }, (_, i) => rim(C, i / 12 * PI)), .0155, 6);
  for (const a of [0, PI, -PI / 2]) m.tube([rim(C, a, .02), rim(C, a)], .012, 5);
  m.part = 0;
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
export function buildRides(a350, vietjet) {
  const O = [
    { name: 'vietnam-airlines', r: AIRCRAFT_RADIUS, outs: a350Meshes(a350) },
    { name: 'vietjet-air', r: AIRCRAFT_RADIUS, outs: a321Meshes(vietjet) }
  ],
    mk = (name, sc, f, r) => O.push({ name, r, outs: [0, 1].map(l => {
      const m = new MB(0, 0, sc, 2048);
      f(m, l);
      m.orient();
      return tidy(m.out(), m.keep);
    }) });
  mk('airplane-cabin', 1450, airplaneCabin, 15);
  mk('tank', 5000, tankMesh, 5.5);
  mk('airport-bag', 12000, m => {
    const H = new Frame(m, 0, 0, 0, 1);
    m.mat(L.METAL, [63, 104, 115], F.SHINY);
    H.box(-.16, .16, .10, .63, -.105, .105);
    m.mat(L.WHITE, [44, 48, 53]);
    for (const u of [-.115, .115]) {
      H.box(u - .025, u + .025, .013, .115, -.07, .07);
      H.box(u - .009, u + .009, .61, .83, .035, .055);
    }
    H.box(-.13, .13, .82, .85, .027, .065);
  }, .55);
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
