// Inside of a car, seen from the driver's seat: dash, wheel, moving gauges, screen, mirror, seats, doors, roof lining, wipers.
// Built only when somebody looks from inside. The outer skin is one-sided, so from in here it does not hide the street.
// parts: 6 steering wheel, 7 speed needle, 8 engine needle, 9 and 10 wipers
import { L } from './layers.js';
import { F, G, MB, Frame } from './mesh.js';
import { lerp, clamp } from './util.js';
import { shell } from './auto.js';
import { sheet } from './fleet.js';
const { sin, cos, abs, max, min, PI, hypot, sqrt } = Math;
const dashZ = C => min(C.zh - .37, .66); // front of the dash: never further than an arm reaches
export const WR = .178; // radius of the wheel
// middle of the steering wheel and the way its shaft points
export const wheelAt = C => ({ p: [.38, C.open ? .80 : min(C.hood - .10, (C.sy ?? C.sill + .52) + .20), C.open ? C.zh - .44 : dashZ(C) - .10], t: .40 });
export const eyeAt = C => { // under a low roof the driver leans forward a little
  const y = (C.sy ?? C.sill + .52) + .60, h = min(y, C.top - (C.sport ? .15 : .215));
  return [.38, h, C.open ? -.08 : -.05 + max(0, y - h) * .8];
};
// point on the rim, a = 0 at the driver's left hand, half pi at the top
export const rim = (C, a, r = WR) => {
  const { p, t } = wheelAt(C);
  return [p[0] + cos(a) * r, p[1] + sin(a) * r * cos(t), p[2] + sin(a) * r * sin(t)];
};
export const shaft = C => [0, sin(wheelAt(C).t), -cos(wheelAt(C).t)];
export const gaugeAt = (C, k) => { // 0 speed, 1 engine: middle of the dial, its axis
  const y = C.hood + .024, z = dashZ(C) + .035, x = .38 + (k ? .088 : -.088);
  return { p: [x, y, z], a: [0, .26, -.966] };
};
const wipe = C => {
  const h = C.hood + .015, z = C.zh + .015, d = [0, C.top - .05 - h, C.tf - z], l = hypot(...d), u = d.map(v => v / l);
  return { u, n: [0, -u[2], u[1]], p: s => [s ? -.04 : .64, h, z - .03] };
};
export const wiper = (C, s) => ({ p: wipe(C).p(s), a: wipe(C).n });
const LOOK = {
  dark: { a: [66, 68, 73], b: [92, 94, 100], c: [188, 191, 196], s: [82, 84, 90], h: [226, 224, 217] },
  tan: { a: [74, 66, 61], b: [198, 152, 108], c: [160, 112, 70], s: [206, 160, 116], h: [240, 234, 220] },
  grey: { a: [78, 81, 87], b: [164, 167, 172], c: [112, 115, 120], s: [146, 149, 155], h: [234, 232, 226] },
  red: { a: [56, 57, 62], b: [78, 79, 85], c: [206, 44, 38], s: [184, 44, 40], h: [92, 94, 100] }
};
const styleOf = (k, C) => C.sport || C.open ? LOOK.red : /camry|merc|c200|sorento|santafe|cx5|vf8|vf9|lux|fortuner|carnival/.test(k) ? LOOK.tan : /van|bus|transit|vios|i10|morning|taxi|vf5/.test(k) ? LOOK.grey : LOOK.dark;
export function cabin(m, k, C) {
  const K = shell(k), { t, R, N, Zs, hit, n } = K, S = styleOf(k, C), H = new Frame(m, 0, 0, 0, 1),
    mat = (c, f = 0, g = 0, ly = L.WHITE) => m.mat(ly, c, f, g),
    lit = (c, g = 120) => m.mat(L.WHITE, c, F.SIGN, g * .62),
    side = (z, y) => {
      for (let i = 0; i < 14; i++) {
        const h = hit('x', z, y - i * .01);
        if (h) return h.w;
      }
      return C.w * .9;
    };
  m.g = G.SOLID;
  m.part = 0;
  m.sd = 0;
  const zh = C.zh, yd = C.hood - .015, zd = dashZ(C), xw = min(side(zd + .12, yd - .16), side(zd - .13, yd - .16)) - .055, wide = 25,
    xs = Array.from({ length: wide }, (_, i) => (i / (wide - 1) * 2 - 1) * xw),
    round = x => .05 * (1 - (x / xw) ** 2);
  // ---- dash: rows from the glass down to the knees
  const dash = (P, c, f) => {
    mat(c, f);
    sheet(m, xs.map(x => P.map(([y, z, q = 1]) => [x, y - .012 * (x / xw) ** 2, z + q * round(x) - (q ? .02 : 0)])), p => [0, p[1] - (yd - .2), zd + .2 - p[2] > 0 ? -.3 : .2]);
  };
  dash([[yd - .035, zh + .10, 0], [yd - .012, zh - .02], [yd + .002, lerp(zd, zh, .62)], [yd - .002, zd + .06], [yd - .012, zd + .018], [yd - .035, zd]], S.a);
  dash([[yd - .035, zd], [yd - .044, zd + .008], [yd - .10, zd + .014], [yd - .108, zd + .006]], S.c, F.SHINY);
  dash([[yd - .108, zd + .006], [yd - .125, zd - .012], [yd - .20, zd + .004], [yd - .30, zd + .05], [yd - .40, zd + .13]], S.b);
  // chrome line
  mat([190, 194, 200], F.SHINY);
  m.tube(xs.map(x => [x, yd - .038 - .012 * (x / xw) ** 2, zd + round(x) - .024]), .003, 4);
  const front = x => zd + round(x) - .02;
  // a flat thing turned to the driver: u to the right, v up, w towards the eyes
  const plane = (cx, cy, cz, a) => {
    const c = cos(a), s = sin(a), P = (u, v, w = 0) => [cx - u, cy + v * c + w * s, cz + v * s - w * c];
    return {
      P,
      q: (u0, u1, v0, v1, w = 0) => m.quad(...P(u0, v0, w), ...P(u1, v0, w), ...P(u1, v1, w), ...P(u0, v1, w)),
      any: (A, w = 0) => m.quad(...A.flatMap(([u, v]) => P(u, v, w))),
      box(u0, u1, v0, v1, w0, w1) {
        this.q(u0, u1, v0, v1, w1);
        m.quad(...P(u0, v1, w1), ...P(u1, v1, w1), ...P(u1, v1, w0), ...P(u0, v1, w0));
        m.quad(...P(u0, v0, w0), ...P(u1, v0, w0), ...P(u1, v0, w1), ...P(u0, v0, w1));
        m.quad(...P(u0, v0, w0), ...P(u0, v0, w1), ...P(u0, v1, w1), ...P(u0, v1, w0));
        m.quad(...P(u1, v0, w1), ...P(u1, v0, w0), ...P(u1, v1, w0), ...P(u1, v1, w1));
      },
      ring(cu, cv, r0, r1, a0, a1, w, k = 28) {
        for (let i = 0; i < k; i++) {
          const a = lerp(a0, a1, i / k), b = lerp(a0, a1, (i + 1) / k);
          this.any([[cu + cos(a) * r0, cv + sin(a) * r0], [cu + cos(b) * r0, cv + sin(b) * r0], [cu + cos(b) * r1, cv + sin(b) * r1], [cu + cos(a) * r1, cv + sin(a) * r1]], w);
        }
      }
    };
  };
  // ---- dials: one dark glass, two rings with ticks, needles turn as parts
  {
    const g = gaugeAt(C, 0), D = plane(.38, g.p[1], g.p[2], .263);
    mat([16, 17, 19]);
    D.box(-.178, .178, -.066, .070, -.02, -.003);
    mat([9, 10, 13], F.SHINY);
    D.q(-.172, .172, -.060, .064, 0);
    for (const s of [0, 1]) {
      const cu = s ? -.088 : .088, a0 = 225 * PI / 180, a1 = -45 * PI / 180;
      lit(s ? [96, 170, 255] : [120, 220, 255], 60);
      D.ring(cu, 0, .054, .0565, a0, a1, .001, 36);
      if (s) {
        lit([255, 50, 36], 120);
        D.ring(cu, 0, .046, .0535, a1 + .75, a1, .001, 8);
      }
      const N0 = s ? 8 : 12;
      for (let i = 0; i <= N0 * 2; i++) {
        const a = lerp(a0, a1, i / N0 / 2), big = !(i & 1), r = big ? .042 : .047, w = big ? .0016 : .0008, c = cos(a), q = sin(a);
        lit([235, 240, 245], big ? 120 : 70);
        D.any([[cu + c * r + q * w, q * r - c * w], [cu + c * .0525 + q * w, q * .0525 - c * w], [cu + c * .0525 - q * w, q * .0525 + c * w], [cu + c * r - q * w, q * r + c * w]], .0015);
      }
      mat([28, 29, 32], F.SHINY);
      D.ring(cu, 0, 0, .010, 0, 2 * PI, .005, 12);
      m.part = s ? 8 : 7;
      lit([255, 74, 40], 170);
      D.any([[cu - .008, -.0018], [cu + .046, -.0006], [cu + .046, .0006], [cu - .008, .0018]], .004);
      m.part = 0;
    }
    lit([90, 230, 130], 90);
    D.q(-.012, -.004, .030, .040, .001);
    lit([80, 150, 255], 90);
    D.q(.004, .013, .030, .040, .001);
    lit([210, 220, 230], 60);
    D.q(-.022, .022, -.040, -.037, .001);
    for (let i = 0; i < 6; i++) {
      lit(i < 5 ? [130, 220, 150] : [60, 70, 70], 80);
      D.q(-.022 + i * .0076, -.017 + i * .0076, -.052, -.045, .001);
    }
  }
  // ---- screen in the middle: a map with our road
  {
    const D = plane(0, yd + .026, zd + round(0) - .030, .20), W = .118, V = .068;
    mat([14, 15, 17]);
    D.box(-W - .008, W + .008, -V - .008, V + .008, -.018, -.001);
    lit([22, 34, 44], 60);
    D.q(-W, W, -V, V, 0);
    lit([40, 92, 124], 60);
    D.any([[-W, -.02], [-.05, -.045], [-.05, -V], [-W, -V]].reverse(), .0006);
    lit([92, 104, 116], 60);
    for (const [a, b, c, d, w] of [[-W, .035, W, .052, .004], [-.09, -V, -.06, V, .004], [.07, -V, .09, V, .003], [-W, -.012, W, -.030, .003]]) {
      const l = hypot(c - a, d - b), p = -(d - b) / l * w, q = (c - a) / l * w;
      D.any([[a - p, b - q], [c - p, d - q], [c + p, d + q], [a + p, b + q]], .001);
    }
    lit([70, 170, 255], 110);
    D.any([[-.078 - .006, -.05], [-.078 + .006, -.05], [-.065 + .006, .043], [-.065 - .006, .043]], .0016);
    D.any([[-.07, .037], [.079, .044], [.079, .055], [-.07, .048]], .0016);
    lit([255, 255, 255], 200);
    D.any([[-.089, -.058], [-.078, -.053], [-.067, -.058], [-.078, -.030]], .0022);
    for (let i = 0; i < 4; i++) {
      lit([[240, 120, 60], [90, 200, 120], [90, 150, 250], [200, 200, 210]][i], 120);
      D.q(W - .022, W - .006, .040 - i * .029, .055 - i * .029, .0016);
    }
  }
  // air vents, knobs, hazard switch
  for (const [x, w] of [[xw - .10, .07], [.155, .055], [-.155, .055], [-xw + .10, .07]]) {
    const D = plane(x, yd - .073, front(x) - .001, .06);
    mat([26, 26, 29]);
    D.box(-w, w, -.026, .026, -.01, .004);
    mat([70, 72, 76], F.SHINY);
    for (let i = 0; i < 4; i++) D.box(-w + .004, w - .004, -.020 + i * .012, -.016 + i * .012, .003, .010);
    D.box(-.004, .004, -.012, .012, .008, .016);
  }
  {
    const z = front(0) - .012, D = plane(0, yd - .150, z, .10);
    mat([44, 46, 51], F.SHINY);
    D.box(-.118, .118, -.038, .030, -.02, .004);
    for (const s of [1, -1]) {
      mat([172, 176, 182], F.SHINY);
      D.ring(s * .088, -.004, 0, .021, 0, 2 * PI, .014, 16);
      D.ring(s * .088, -.004, .021, .024, 0, 2 * PI, .006, 16);
      lit([255, 170, 60], 120);
      D.q(s * .088 - .0015, s * .088 + .0015, .006, .015, .015);
    }
    for (let i = 0; i < 5; i++) {
      mat([52, 54, 58], F.SHINY);
      D.box(-.052 + i * .0215, -.034 + i * .0215, -.012, .010, .003, .009);
      lit([230, 235, 240], 70);
      D.q(-.046 + i * .0215, -.040 + i * .0215, -.002, .002, .0095);
    }
    lit([230, 40, 30], 90);
    D.any([[-.010, .017], [.010, .017], [.001, .028], [-.001, .028]], .006);
  }
  // glove box
  {
    const D = plane(-.40, yd - .235, front(-.4) + .012, -.24);
    mat(S.b.map(v => v * .72));
    for (const [a, b, c, d] of [[-.17, .17, .058, .061], [-.17, .17, -.061, -.058], [-.17, -.167, -.061, .061], [.167, .17, -.061, .061]]) D.q(a, b, c, d, .006);
    mat([150, 154, 160], F.SHINY);
    D.box(-.03, .03, .034, .044, .004, .012);
  }
  // ---- steering column and wheel
  const { p: wc, t: wt } = wheelAt(C), WP = plane(wc[0], wc[1], wc[2], wt);
  mat([50, 51, 56]);
  m.tube([WP.P(0, -.01, -.02), WP.P(0, -.015, -.10), WP.P(0, -.02, -.24)], .042, 10);
  mat([30, 31, 34]);
  for (const s of [1, -1]) { // stalks
    m.tube([WP.P(s * .03, 0, -.055), WP.P(s * .11, .012, -.05), WP.P(s * .165, .022, -.045)], t => .0065 + .003 * t, 6);
    mat([200, 204, 210]);
    m.tube([WP.P(s * .150, .020, -.046), WP.P(s * .153, .0205, -.046)], .0105, 6);
    mat([30, 31, 34]);
  }
  m.part = 6;
  mat([54, 55, 59]);
  const ringP = (a0, a1, k, r = WR) => Array.from({ length: k + 1 }, (_, i) => {
    const a = lerp(a0, a1, i / k);
    return WP.P(cos(a) * r, sin(a) * r);
  });
  m.tube(ringP(0, 2 * PI, 48), .0155, 9);
  mat([36, 36, 40]);
  for (const a of [.16, PI - .16]) m.tube(ringP(a - .42, a + .42, 10), .0172, 9); // stitched grips
  mat(S.c[0] > 160 && S.c[1] < 60 ? S.c : [96, 98, 102]);
  m.tube(ringP(PI / 2 - .03, PI / 2 + .03, 2), .0163, 9);
  mat([84, 86, 92], F.SHINY);
  for (const [a, w] of [[.02, .030], [PI - .02, .030], [-PI / 2, .026]]) {
    const c = cos(a), s = sin(a), A = (r, o) => [c * r - s * o, s * r + c * o];
    for (const [d, f] of [[.010, 0], [-.012, 1]]) {
      const Q = [A(.05, -w * 1.2), A(.172, -w * .55), A(.172, w * .55), A(.05, w * 1.2)];
      WP.any(f ? Q.reverse() : Q, d);
    }
    for (const o of [-1, 1]) {
      const [a1, a2] = [A(.05, o * w * 1.2), A(.172, o * w * .55)], q = [WP.P(...a1, -.012), WP.P(...a2, -.012), WP.P(...a2, .010), WP.P(...a1, .010)];
      m.quad(...(o < 0 ? q : q.reverse()).flat());
    }
  }
  mat([62, 63, 68]);
  {
    const hub = Array.from({ length: 25 }, (_, i) => {
      const a = i / 24 * 2 * PI, c = cos(a), s = sin(a), r = 1 / (abs(c) ** 3.2 + abs(s) ** 3.2) ** (1 / 3.2);
      return [c * r * .064, s * r * .050 - .004];
    });
    sheet(m, [[1, -.010], [1, .012], [.90, .022], [.5, .027], [.02, .028]].map(([q, w]) => hub.map(([u, v]) => WP.P(u * q, v * q, w))), p => [(p[0] - wc[0]) * .5, (p[1] - wc[1]) * .5 + .4 * .04, -.04]);
    mat([200, 204, 210], F.SHINY);
    WP.ring(0, -.002, .012, .0145, 0, 2 * PI, .0295, 20);
    for (const s of [1, -1])
      for (let i = 0; i < 3; i++) {
        lit([225, 230, 236], 60);
        WP.q(s * .098 - .006 + (i - 1) * .017, s * .098 + .006 + (i - 1) * .017, .000, .010, .0112);
      }
  }
  m.part = 0;
  // ---- floor, tunnel, gear lever, pedals
  const fl = C.sill + .055, x1 = C.w - .13, zr = max(C.zb + .55, -1.35);
  mat(S.a.map(v => v * .8));
  m.quad(x1, fl, zr, x1, fl, zh + .1, -x1, fl, zh + .1, -x1, fl, zr);
  m.quad(-x1, fl, zh + .1, x1, fl, zh + .1, x1, yd - .1, zh + .05, -x1, yd - .1, zh + .05);
  {
    const y = (C.sy ?? C.sill + .52) + .02, D = [[fl, .115], [y - .05, .105], [y - .015, .085], [y - .005, 0]], Zt = [zd + .16, .34, .30, -.42];
    mat(S.b.map(v => v * .8));
    const sec = [...D, ...D.slice(0, 3).reverse().map(([a, b]) => [a, -b])];
    sheet(m, Zt.map((z, i) => sec.map(([a, b]) => [b, i < 1 ? a + (a > fl ? .06 : 0) : a, z])), p => [p[0] * 6, 1, 0]);
    m.quad(.105, fl, -.42, -.105, fl, -.42, -.085, y - .015, -.42, .085, y - .015, -.42);
    mat([20, 21, 24], F.SHINY);
    H.box(-.075, .075, y - .006, y + .002, .0, .46, 'fblrt');
    mat([176, 180, 186], F.SHINY);
    m.tube([[0, y, .36], [0, y + .055, .345], [0, y + .085, .335]], .008, 7);
    mat([28, 29, 32], F.SHINY);
    m.ball(0, y + .105, .328, .026, 12, 8, 1.1);
    mat([44, 45, 49]);
    m.tube([[0, y, .36], [0, y + .03, .352]], t => .034 - .018 * t, 10);
    for (const z of [.20, .10]) { // cup holders
      mat([6, 6, 7]);
      m.cyl(.0, y + .0022, z, .036, y + .003, .036, 14, true);
      mat([150, 154, 160], F.SHINY);
      m.tube(Array.from({ length: 17 }, (_, i) => [cos(i / 8 * PI) * .038, y + .004, z + sin(i / 8 * PI) * .038]), .0025, 4);
    }
    mat([214, 188, 140]); // iced coffee left in the holder
    m.cyl(0, y - .01, .10, .027, y + .075, .032, 12, true);
    mat([240, 242, 244], F.SHINY);
    m.cyl(0, y + .075, .10, .034, y + .082, .033, 12, true);
    mat([40, 150, 90]);
    m.tube([[.004, y + .08, .10], [.016, y + .16, .088]], .0035, 5);
    mat(S.s);
    H.box(-.075, .075, y + .0, y + .085, -.40, -.05, 'fblrt');
  }
  for (const [x, w, y] of [[.30, .045, .15], [.46, .028, .13]]) {
    const D = plane(x, fl + y, zd + .27, -.5);
    mat([60, 62, 66], F.SHINY);
    D.box(-w, w, -.035, .035, 0, .012);
  }
  // ---- seats
  const sy = C.sy ?? C.sill + .52;
  const seat = (x, z, w, front) => {
    const back = front ? .20 : .26, pad = (P, W, dep) => { // padded slab: spine points, half width
      const U = [-1, -.86, -.62, -.3, 0, .3, .62, .86, 1];
      for (const s of [1, -1])
        sheet(m, P.map(([y, zz, k = 1, th = dep], i) => U.map(u => {
          const q = 1 - abs(u) ** 6, bol = abs(u) > .7 ? .022 : 0, a = P[min(P.length - 1, i + 1)], b = P[max(0, i - 1)], ty = a[0] - b[0], tz = a[1] - b[1], l = hypot(ty, tz) || 1;
          const o = s * (th * q + (s > 0 ? bol * q : 0));
          return [x + u * W * k, y + tz / l * -o, zz + ty / l * o];
        })), p => {
          const i = P.reduce((b, q, j) => hypot(q[0] - p[1], q[1] - p[2]) < hypot(P[b][0] - p[1], P[b][1] - p[2]) ? j : b, 0), a = P[min(P.length - 1, i + 1)], b = P[max(0, i - 1)];
          return [0, -(a[1] - b[1]) * s, (a[0] - b[0]) * s];
        });
    };
    mat(S.s);
    pad([[sy - .13, z - .23, .96], [sy - .125, z - .10], [sy - .115, z + .12], [sy - .105, z + .25], [sy - .15, z + .30, .96, .02]].reverse(), w, .055);
    pad([[sy - .10, z - .21, .96], [sy + .10, z - .24 - back * .25, 1], [sy + .32, z - .24 - back * .75, .96], [sy + .46, z - .24 - back, .80], [sy + .50, z - .24 - back * 1.06, .62, .02]], w, .05);
    mat(S.s.map(v => v * .8));
    for (const u of front ? [0] : [-.62, .62]) {
      pad([[sy + .53, z - .24 - back * 1.05, .5, .02], [sy + .57, z - .23 - back * 1.05, .52], [sy + .66, z - .225 - back * 1.05, .50], [sy + .70, z - .235 - back * 1.05, .44, .015]].map(q => q), front ? w : w * .42, .035);
      mat([170, 174, 180], F.SHINY);
      for (const s of [1, -1]) m.tube([[x + s * .05, sy + .47, z - .25 - back], [x + s * .05, sy + .57, z - .24 - back * 1.05]], .006, 5);
    }
  };
  seat(.38, C.open ? -.04 : .02, .245, 1);
  seat(-.38, C.open ? -.04 : .02, .245, 1);
  if (!C.open && C.zb < -1.1) seat(0, max(-.86, C.zb + .80), min(.62, x1 - .06), 0);
  // ---- doors: card, shelf under the glass, arm rest, handle, speaker, belt post
  const belt = z => t.belt(z), z0 = C.open ? C.zb + .15 : max(C.zb + .42, C.tr - .2), Zd = [];
  for (let z = z0; z < zh - .06; z += .12) Zd.push(z);
  Zd.push(zh - .06);
  for (const s of [1, -1]) {
    const w = (z, y) => s * (side(z, y) - .058), row = (z, a, b, k) => Array.from({ length: k + 1 }, (_, j) => {
      const y = lerp(a, b, j / k);
      return [w(z, y), y, z];
    }), inn = () => [-s, .1, 0];
    mat(S.a);
    sheet(m, Zd.map(z => row(z, belt(z) - .13, belt(z) - .012, 3)), inn);
    sheet(m, Zd.map(z => [[s * (side(z, belt(z) - .01) - .012), belt(z) + .004, z], [s * (side(z, belt(z) - .01) - .035), belt(z) + .006, z], [w(z, belt(z) - .012), belt(z) - .012, z]]), () => [-s * .3, 1, 0]);
    mat(S.b);
    sheet(m, Zd.map(z => row(z, belt(z) - .36, belt(z) - .13, 3)), inn);
    mat(S.a.map(v => v * .9));
    sheet(m, Zd.map(z => row(z, C.sill + .06, belt(z) - .36, 3)), inn);
    mat(S.c, F.SHINY);
    m.tube(Zd.filter(z => z > C.dr + .05).map(z => [w(z, belt(z) - .13) - s * .004, belt(z) - .13, z]), .006, 5);
    if (C.open) continue;
    for (const [a, b] of [[C.dr + .20, min(C.dz, zh) - .22], [max(z0 + .05, C.dr - .72), C.dr - .12]]) {
      if (b - a < .25) continue;
      const y = belt(a) - .235, X = z => w(z, y);
      mat(S.a);
      sheet(m, [0, .12, .5, .88, 1].map(q => {
        const z = lerp(a, b, q), e = q === 0 || q === 1 ? .012 : .062;
        return [[X(z), y - .05, z], [X(z) - s * e, y - .03, z], [X(z) - s * e, y + .004, z], [X(z) - s * e * .8, y + .014, z], [X(z), y + .016, z]];
      }), p => [-s, p[1] - y + .01, 0]);
      mat([190, 194, 200], F.SHINY);
      m.tube([[X(b) - s * .012, y + .085, b - .03], [X(b) - s * .026, y + .087, b - .06], [X(b) - s * .012, y + .085, b - .13]], .007, 6);
      mat([16, 17, 19], F.SHINY);
      for (let i = 0; i < 2; i++) H.box(min(X(b), X(b) - s * .050), max(X(b), X(b) - s * .050) - .012, y + .014, y + .021, b - .20 - i * .05, b - .17 - i * .05, 'fblrt');
      mat([24, 25, 28]);
      const c = [X(b - .1) - s * .002, y - .17, b - .12];
      for (let i = 0; i < 4; i++) m.tube(Array.from({ length: 21 }, (_, j) => [c[0] - s * .002, c[1] + sin(j / 10 * PI) * (.02 + i * .016), c[2] + cos(j / 10 * PI) * (.02 + i * .016)]), .0028, 4);
    }
  }
  if (C.open) return;
  // ---- roof lining and glass posts follow the real skin
  const top0 = n - 4, inner = (i, j, s, d = .03) => [s * (R[i][j][0] - N[i][j][0] * d), R[i][j][1] - N[i][j][1] * d, R[i][j][2] - N[i][j][2] * d];
  const ir = Zs.map((z, i) => i).filter(i => Zs[i] >= C.tr - 1e-4 && Zs[i] <= C.tf + 1e-4), ip = Zs.map((z, i) => i).filter(i => Zs[i] >= C.tf - .14 && Zs[i] <= zh + 1e-4), iq = Zs.map((z, i) => i).filter(i => Zs[i] >= C.zb - 1e-4 && Zs[i] <= C.tr + 1e-4);
  mat(S.h);
  sheet(m, ir.map(i => [...Array.from({ length: n - top0 + 1 }, (_, q) => inner(i, top0 - 1 + q, 1)), ...Array.from({ length: n - top0 }, (_, q) => inner(i, n - 2 - q, -1))]), () => [0, -1, 0]);
  for (const s of [1, -1]) {
    for (const I of [ip, iq]) if (I.length > 1) sheet(m, I.map(i => [inner(i, top0 - 2, s, .02), inner(i, top0 - 1, s, .042), inner(i, top0, s, .036), inner(i, top0, s, .012)]), p => [-s, -.4, 0]);
    // post between the doors, and the wide one behind the back door
    const post = (za, zb, lean = 0) => {
      const y0 = min(belt(za), belt(zb)) - .01, y1 = min(t.hi(za), t.hi(zb)) - .085, Y = [0, .25, .5, .75, 1];
      sheet(m, [za, lerp(za, zb, .15), lerp(za, zb, .85), zb].map((z, i) => Y.map(v => {
        const y = lerp(y0, y1, v), e = i === 0 || i === 3 ? .012 : .045, zz = z + lean * v;
        return [s * (side(zz, y) - e), y, zz];
      })), () => [-s, 0, 0]);
    };
    mat(S.h);
    post(C.dr - .055, C.dr + .055, -.03);
    if (C.tr - C.zb > .2) post(C.zb + .1, max(C.zb + .2, C.tr - .12), .06);
    // belt, grab handle, sun visor
    mat([46, 47, 51]);
    const bx = side(C.dr, belt(C.dr) + .28) - .06, by = t.hi(C.dr) - .24;
    m.quad(...(s > 0 ? [bx, belt(C.dr) - .3, C.dr - .022, bx, belt(C.dr) - .3, C.dr + .022, bx - .03, by, C.dr + .012, bx - .03, by, C.dr - .032] : [-bx, belt(C.dr) - .3, C.dr + .022, -bx, belt(C.dr) - .3, C.dr - .022, -bx + .03, by, C.dr - .032, -bx + .03, by, C.dr + .012]));
    mat(S.h.map(v => v * .93));
    const hx = side(C.tf - .3, t.hi(C.tf - .3) - .1) - .075, hy = t.hi(C.tf - .3) - .085;
    m.tube([[s * hx, hy, C.tf - .20], [s * (hx - .025), hy - .035, C.tf - .23], [s * (hx - .025), hy - .035, C.tf - .37], [s * hx, hy, C.tf - .40]], .010, 6);
    const vy = t.hi(C.tf - .05) - .040, vz = t.hi(C.tf - .19) - .038, V = [[s * .50, vy - .016, C.tf - .05], [s * .15, vy - .004, C.tf - .05], [s * .15, vz - .004, C.tf - .19], [s * .50, vz - .016, C.tf - .19]];
    m.quad(...(s > 0 ? V : V.slice().reverse()).flat());
    m.quad(...(s > 0 ? V.slice().reverse() : V).map(p => [p[0], p[1] + .012, p[2]]).flat());
  }
  // front edge of the roof and the frame above the glass
  mat(S.h);
  {
    const i = ir[ir.length - 1];
    sheet(m, [[i, .03], [i, .055], [i, .03]].map(([q, d], k) => [1, -1].flatMap(s => {
      const J = Array.from({ length: n - top0 + 1 }, (_, a) => inner(q, top0 - 1 + a, s, d));
      if (k === 2) J.forEach((p, a) => p[2] += .035);
      return s > 0 ? J : J.slice(0, -1).reverse();
    })), () => [0, -1, -.3]);
  }
  // mirror, with a little wooden charm on a red string
  {
    const y = t.hi(C.tf) - .095, z = C.tf + .055, D = plane(0, y, z, -.10);
    mat([50, 51, 55]);
    m.tube([[0, t.hi(C.tf) - .035, C.tf + .02], [0, y + .01, z + .02]], .010, 7);
    D.box(-.112, .112, -.030, .030, -.02, .004);
    mat([150, 176, 198], F.SHINY);
    D.q(-.106, .106, -.025, .025, .005);
    mat([190, 34, 30]);
    m.tube([[0, y - .03, z], [.002, y - .10, z - .002]], .0022, 4);
    mat([176, 120, 62]);
    m.ball(.002, y - .112, z - .002, .012, 10, 7);
    mat([200, 36, 30]);
    m.tube([[.002, y - .122, z - .002], [.003, y - .175, z - .003]], t => .003 + .005 * t, 6);
  }
  // rear shelf
  if (C.base === 'sedan') {
    mat(S.a);
    const yb = t.hi(C.zb) - .02;
    m.quad(-x1 + .05, yb, -1.0, x1 - .05, yb, -1.0, x1 - .12, yb, C.zb + .02, -x1 + .12, yb, C.zb + .02);
  }
  // ---- wipers on the glass
  const Wp = wipe(C);
  for (const s of [0, 1]) {
    m.part = 9 + s;
    const p = Wp.p(s), at = (u, w) => [p[0] - u, p[1] + Wp.n[1] * w, p[2] + Wp.n[2] * w];
    mat([20, 20, 22]);
    m.tube([at(0, .012), at(.10, .02), at(.30, .016)], .0065, 5);
    m.tube([at(.04, .006), at(.30, .008), at(.56, .006)], .0050, 5);
  }
  m.part = 0;
}
// mesh for one kind of car, made the first time somebody sits inside
export function buildCabin(k, C) {
  const m = new MB(0, 0, 8000, 8192);
  cabin(m, k, C);
  m.orient();
  return m.out();
}
