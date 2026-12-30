// Famous places rebuilt from photographs: Chùa Ông, the old market, the cathedral, Munir Ansay, Phật Học and the old house of Bình Thủy.
// Each function works in its own frame: u to the right, v towards the street, y up, metres.
import { MB, Frame, F, G } from './mesh.js';
import { L } from './layers.js';
import { lantern } from './lantern.js';
import { hip, gable } from './house.js';
import { Rng, lerp } from './util.js';

const W = [255, 255, 255], { sin, cos, abs, PI, min, max, hypot } = Math;
let K, FL;

// ---- small parts ----
// a floor you can stand on, y metres above the street
const floor = (H, u0, u1, v0, v1, y) => FL.push(H.X((u0 + u1) / 2, (v0 + v1) / 2), H.Z((u0 + u1) / 2, (v0 + v1) / 2), H.fx, H.fz, abs(u1 - u0) / 2, abs(v1 - v0) / 2, y);
const solid = (...a) => K.solid(...a);
// frame on the side wall: s = 1 right, -1 left
const side = (H, s, u, v = 0) => {
  const f = new Frame(H.m, H.X(s * u, v), H.Z(s * u, v), H.rx * s, H.rz * s);
  f.y = H.y;
  return f;
};
// part of a painted sheet; r = [x, y, w, h] in its 512 pixels
const pic = (H, ly, r, u0, u1, y0, y1, v, g = 40) => {
  H.m.mat(ly, W, F.SIGN, g);
  H.front(u0, u1, y0, y1, v, r[0] / 512, 1 - (r[1] + r[3]) / 512, (r[0] + r[2]) / 512, 1 - r[1] / 512);
};
// straight beam from p to q ([u, y, v]), w wide, h high
const beam = (H, p, q, w, h, k = .5) => {
  const du = q[0] - p[0], dv = q[2] - p[2], l = hypot(du, dv) || 1, a = -dv / l * w / 2, b = du / l * w / 2, n = hypot(l, q[1] - p[1]) * k;
  const P = (e, s, y) => [e[0] + a * s, e[1] + y, e[2] + b * s];
  H.q(P(p, 1, 0), P(q, 1, 0), P(q, 1, h), P(p, 1, h), 0, 0, n, h * k);
  H.q(P(q, -1, 0), P(p, -1, 0), P(p, -1, h), P(q, -1, h), 0, 0, n, h * k);
  H.q(P(p, 1, h), P(q, 1, h), P(q, -1, h), P(p, -1, h), 0, 0, n, w * k);
  H.q(P(p, -1, 0), P(q, -1, 0), P(q, 1, 0), P(p, 1, 0), 0, 0, n, w * k, 150, 150);
  H.q(P(p, -1, 0), P(p, 1, 0), P(p, 1, h), P(p, -1, h), 0, 0, w * k, h * k);
  H.q(P(q, 1, 0), P(q, -1, 0), P(q, -1, h), P(q, 1, h), 0, 0, w * k, h * k);
};
const tube = (H, P, r, n = 6) => H.m.tube(P.map(p => [H.X(p[0], p[2]), p[1] + H.y, H.Z(p[0], p[2])]), r, n);
const cyl = (H, u, v, y0, r0, y1, r1 = r0, n = 10, cap = true) => H.m.cyl(H.X(u, v), y0 + H.y, H.Z(u, v), r0, y1 + H.y, r1, n, cap);
const ball = (H, u, y, v, r, sy = 1, n = 10) => H.m.ball(H.X(u, v), y + H.y, H.Z(u, v), r, n, max(4, n * .6 | 0), sy);
const disc = (H, u, y, v, r, n = 24) => K.face(H, u, y, v, r, n);
// flat triangle facing +v
const tri = (H, a, b, c, k = .5) => H.q(a, b, c, c, 0, 0, abs(b[0] - a[0]) * k, abs(c[1] - a[1]) * k);
// roof slope with real rows of round tiles: e = [v, y] at the eave, t = [v, y] at the ridge
const ribs = (H, u0, u1, e, t, col, val, o = {}) => {
  const m = H.m, n = max(2, Math.round((u1 - u0) / (o.step || .29))), w = (u1 - u0) / n, r = w * .33, h = w * .4, back = e[0] < t[0], l = hypot(e[0] - t[0], e[1] - t[1]);
  m.g = G.SOLID;
  m.mat(L.TILE, val);
  const A = [u0, e[1], e[0]], B = [u1, e[1], e[0]], C = [u1, t[1], t[0]], D = [u0, t[1], t[0]];
  back ? H.q(B, A, D, C, 0, 0, (u1 - u0) * .5, l * .5) : H.q(A, B, C, D, 0, 0, (u1 - u0) * .5, l * .5);
  m.mat(L.WOOD, o.under || [96, 44, 32]);
  const U = p => [p[0], p[1] - .07, p[2]];
  back ? H.q(U(A), U(B), U(C), U(D), 0, 0, 4, 2, 140, 140) : H.q(U(B), U(A), U(D), U(C), 0, 0, 4, 2, 140, 140);
  m.g = G.DETAIL;
  m.mat(L.CERAMIC, col, F.SHINY);
  const S = back ? -1 : 1;
  for (let i = 0; i <= n; i++) {
    const c = u0 + i * w, X = [[-r, 0], [-r * .62, h * .8], [r * .62, h * .8], [r, 0]];
    for (let j = 0; j < 3; j++) {
      const [a, ya] = X[j], [b, yb] = X[j + 1], q = p => [c + p[0] * S, p[1], p[2]];
      H.q(q([a, e[1] + ya, e[0]]), q([b, e[1] + yb, e[0]]), q([b, t[1] + yb, t[0]]), q([a, t[1] + ya, t[0]]), 0, 0, .1, l * .4, 200, 255);
    }
    const z = e[0] + S * .012;
    H.q([c - r * S, e[1] - .03, z], [c + r * S, e[1] - .03, z], [c + r * .62 * S, e[1] + h * .8, z], [c - r * .62 * S, e[1] + h * .8, z], 0, 0, .1, .1);
  }
  m.g = G.SOLID;
};
// railing between p and q with bars, colour already set
const rail = (H, p, q, h, step = .2, t = .05, mid = 0) => {
  const l = hypot(q[0] - p[0], q[2] - p[2]), n = max(1, Math.round(l / step)), up = (a, y) => [a[0], a[1] + y, a[2]];
  beam(H, up(p, h - t), up(q, h - t), t * 1.6, t);
  beam(H, up(p, .08), up(q, .08), t * 1.2, t);
  if (mid) beam(H, up(p, h * mid), up(q, h * mid), t, t);
  for (let i = 0; i <= n; i++) {
    const f = i / n, u = lerp(p[0], q[0], f), y = lerp(p[1], q[1], f), v = lerp(p[2], q[2], f), k = i % 6 ? t * .32 : t * .8;
    H.box(u - k, u + k, y + .04, y + h, v - k, v + k, 'fblr', 1);
  }
};
// guardian lion / unicorn sitting on a post
const lion = (H, u, y, v, s, col, col2 = [230, 190, 70]) => {
  const m = H.m;
  m.mat(L.CERAMIC, col, F.SHINY);
  ball(H, u, y + .2 * s, v - .1 * s, .2 * s, 1.05, 8);
  ball(H, u, y + .38 * s, v + .04 * s, .17 * s, 1.3, 8);
  ball(H, u, y + .68 * s, v + .12 * s, .17 * s, .95, 8);
  ball(H, u, y + .62 * s, v + .26 * s, .09 * s, .8, 6);
  for (const a of [-1, 1]) {
    cyl(H, u + a * .1 * s, v + .18 * s, y, .05 * s, y + .4 * s, .06 * s, 6, false);
    ball(H, u + a * .1 * s, y + .05 * s, v + .22 * s, .07 * s, .7, 6);
    ball(H, u + a * .16 * s, y + .12 * s, v - .02 * s, .1 * s, 1, 6);
  }
  tube(H, [0, .3, .6, 1].map(t => [u, y + (.2 + t * .5) * s, v - (.26 + sin(t * 3) * .12) * s]), t => (.07 - t * .045) * s, 5);
  m.mat(L.CERAMIC, col2, F.SHINY);
  for (let i = 0; i < 7; i++) {
    const a = i / 6 * PI;
    ball(H, u + cos(a) * .15 * s, y + (.66 + sin(a) * .15) * s, v + .02 * s, .055 * s, 1, 5);
  }
};
// wavy dragon along the ridge, s = which way the head points
const dragon = (H, u0, u1, y, v, r, col, g2 = [236, 190, 70]) => {
  const m = H.m, l = u1 - u0, P = [], n = 26, S = Math.sign(l);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    P.push([u0 + l * t, y + r * 1.6 + abs(sin(t * 8.2)) * r * 2.4 + (t > .9 ? (t - .9) * r * 34 : 0), v]);
  }
  m.mat(L.CERAMIC, col, F.SHINY);
  tube(H, P, t => r * (t < .12 ? .35 + t * 5.4 : 1), 7);
  const h = P[n];
  ball(H, h[0] + S * r, h[1] + r * .4, v, r * 1.55, .8, 8);
  ball(H, h[0] + S * r * 2.5, h[1] + r * .1, v, r * .9, .6, 6);
  m.mat(L.CERAMIC, g2, F.SHINY);
  for (let i = 2; i < n; i += 2) {
    const p = P[i];
    tri(H, [p[0] - r * .7, p[1] + r * .8, v + .01], [p[0] + r * .7, p[1] + r * .8, v + .01], [p[0] - S * r * .5, p[1] + r * 2.1, v + .01]);
    H.q([p[0] + r * .7, p[1] + r * .8, v - .01], [p[0] - r * .7, p[1] + r * .8, v - .01], [p[0] - S * r * .5, p[1] + r * 2.1, v - .01], [p[0] - S * r * .5, p[1] + r * 2.1, v - .01], 0, 0, 1, 1);
  }
  for (const a of [-1, 1]) tube(H, [[h[0], h[1] + r, v + a * r * .6], [h[0] - S * r * 1.4, h[1] + r * 2.4, v + a * r], [h[0] - S * r * 2.8, h[1] + r * 2.7, v + a * r]], t => r * .28 * (1 - t * .7), 4);
};
// scroll, white plaster volute or blue ceramic cloud
const scroll = (H, u, y, v, r, dir, th, turns = 1.4) => {
  const P = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, a = t * turns * 2 * PI, q = r * (1 - t * .82);
    P.push([u + dir * (cos(a) * q), y + sin(a) * q, v]);
  }
  tube(H, P, t => th * (1 - t * .3), 6);
};
const pot = (H, u, v, y, r, col, leaf, h = .7, fl) => {
  const m = H.m;
  m.mat(L.CERAMIC, col, F.SHINY);
  cyl(H, u, v, y, r * .62, y + r * 1.2, r, 10, true);
  m.mat(L.HEDGE, leaf);
  ball(H, u, y + r * 1.2 + h * .4, v, h * .48, 1.05, 8);
  ball(H, u + h * .2, y + r * 1.2 + h * .7, v + h * .1, h * .32, 1, 7);
  if (fl) {
    m.mat(L.WHITE, fl);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4, q = h * .47;
      ball(H, u + cos(a) * q * .9, y + r * 1.2 + h * (.3 + (i * .37 % .5)), v + sin(a) * q * .9, .045, 1, 5);
    }
  }
};
// hip roof with lifted corner ridges
const curl = (H, a, b, y, c, d, rise, col, ov, edge, lift = .35) => {
  hip(H, a, b, y, c, d, rise, L.TILE, col, ov);
  const m = H.m, A = a - ov, B = b + ov, C = c - ov, D = d + ov, w = B - A, h = D - C, q = min(w, h) / 2, long = w > h;
  m.g = G.DETAIL;
  m.mat(L.CERAMIC, edge);
  for (const [x, z, sx, sz] of [[A, D, 1, -1], [B, D, -1, -1], [A, C, 1, 1], [B, C, -1, 1]])
    tube(H, [[x - sx * lift * .7, y + lift, z - sz * lift * .7], [x, y + .06, z], [x + sx * q * .5, y + rise * .5 + .04, z + sz * q * .5], [x + sx * q, y + rise + .05, z + sz * q]], .075, 5);
  const r0 = long ? [A + q, B - q] : [(A + B) / 2, (A + B) / 2], s0 = long ? [(C + D) / 2, (C + D) / 2] : [C + q, D - q];
  tube(H, [[r0[0], y + rise + .08, s0[0]], [r0[1], y + rise + .08, s0[1]]], .1, 6);
  beam(H, [A, y - .1, D], [B, y - .1, D], .06, .12);
  beam(H, [A, y - .1, C], [B, y - .1, C], .06, .12);
  beam(H, [A, y - .1, C], [A, y - .1, D], .06, .12);
  beam(H, [B, y - .1, C], [B, y - .1, D], .06, .12);
  m.g = G.SOLID;
};
const stretch = (H, w, y, v0, v1, n, h) => { // front steps going out from v0 to v1
  for (let i = 0; i < n; i++) {
    const a = lerp(v0, v1, i / n), b = lerp(v0, v1, (i + 1) / n), t = y - h * (i + 1);
    H.box(-w, w, 0, t, a - .02, b, 'flrt', .5);
    floor(H, -w, w, a, b, t);
  }
};

// ---- Chùa Ông, Quảng Triệu assembly hall, 32 Hai Bà Trưng ----
export function chuaOng() {
  const m = new MB(50.1, -57.4, 700, 60000), H = new Frame(m, 50.1, -57.4, .891, .454), R = new Rng(32),
    RED = [255, 255, 255], GRN = [54, 146, 62], VAL = [204, 176, 104], BLU = [54, 112, 206], SLATE = [92, 100, 110], GREY = [176, 178, 180], CR = [250, 236, 196], LAC = [196, 26, 24], GOLD = [240, 186, 58];
  const mw = 4.35, hw = 7.2, Y = .45;
  m.sd = 4;
  m.g = G.SOLID;
  // yard and raised floor
  m.mat(L.STONE, [196, 192, 186], F.WET);
  H.box(-hw, hw, -.1, .07, -2, 1.9, 'fblrt', .5);
  H.box(-mw, mw, 0, Y, -16, -1.9, 'fblr', .5);
  stretch(H, 1.7, Y, -1.9, -1.2, 2, .15);
  m.mat(L.PCHECK, [214, 150, 116], F.WET | F.SHINY);
  H.top(-mw, mw, Y + .002, -16, -1.9, 0, 0, 5, 8);
  floor(H, -mw, mw, -16, -1.9, Y);
  floor(H, -hw, hw, -1.9, 1.9, .07);
  // walls of the main hall
  for (const s of [-1, 1]) {
    const S = side(H, s, mw, -9);
    m.mat(L.GACHD, RED);
    S.front(-7, 7, 0, 4.9, 0, 0, 0, 14 / 1.6, 4.9 / 1.6);
    S.back(-7, 7, Y, 4.9, -.34, 0, 0, 14 / 1.6, 4.4 / 1.6, 190, 220);
    S.box(-7, 7, 4.9, 4.9, -.34, 0, 't');
    H.box(s * (mw - .17) - .17, s * (mw - .17) + .17, 0, 4.5, -16, -1.98, 'fb', .625);
    solid(H, s * mw - .2 - (s > 0 ? .15 : -.15), s * mw + .2 - (s > 0 ? .15 : -.15), -16, -1.95);
  }
  m.mat(L.GACHD, RED);
  H.back(-mw, mw, 0, 5.2, -16.02, 0, 0, 5.4, 3.2);
  H.front(-mw, mw, Y, 5.2, -15.7, 0, 0, 5.4, 3, 170, 200);
  solid(H, -mw, mw, -16.1, -15.6);
  // two halls, one roof each
  const roof = (v0, v1, e, r, front) => {
    const c = (v0 + v1) / 2, a = mw - .34;
    ribs(H, -a, a, [v1, e], [c, r], GRN, VAL, { under: [176, 104, 76] });
    ribs(H, -a, a, [v0, e], [c, r], GRN, VAL, { under: [176, 104, 76] });
    for (const s of [-1, 1]) {
      const S = side(H, s, mw, c), d = (v1 - v0) / 2;
      m.mat(L.GACHD, RED);
      tri(S, [-d, e - .1, 0], [d, e - .1, 0], [0, r + .2, 0], .625);
      S.q([d, 4.3, -.34], [-d, 4.3, -.34], [-d, e, -.34], [d, e, -.34], 0, 0, 4, .4, 190, 190);
      S.q([d, e - .1, -.34], [-d, e - .1, -.34], [0, r + .2, -.34], [0, r + .2, -.34], 0, 0, 4, 1.3, 190, 190);
      for (const q of [v0, v1]) {
        const p = [s * (mw - .17), e - .12, q], t = [s * (mw - .17), r + .12, c];
        m.mat(L.ORNATE, BLU);
        beam(H, p, t, .4, .62, .6);
        m.mat(L.CERAMIC, GRN, F.SHINY);
        beam(H, [p[0], p[1] + .62, p[2]], [t[0], t[1] + .62, t[2]], .5, .1);
        // stepped blue crest with cloud scrolls
        const S2 = side(H, s, mw + .05, c), z = (q - c) * -s;
        m.mat(L.CERAMIC, BLU, F.SHINY);
        m.g = G.DETAIL;
        for (const f of [.95, .62, .3]) {
          const y = lerp(r, e, f) + .78, x = z * f;
          H.box(p[0] - .16, p[0] + .16, y - .1, y + .34, c + (q - c) * f - .2, c + (q - c) * f + .2, 'fblrt', 1);
          scroll(S2, x, y + .02, .04, .22, Math.sign(z), .045);
          if (s) scroll(H, s * (mw - .17), y + .46, c + (q - c) * f, .15, s, .05);
        }
        m.mat(L.WHITE, [246, 240, 220]);
        beam(S2, [z, e + .05, .02], [0, r + .3, .02], .03, .05);
        m.g = G.SOLID;
      }
    }
    // painted frieze along the ridge
    const b = a - .05;
    m.mat(L.PLASTER, CR);
    H.box(-b, b, r - .1, r + .98, c - .19, c + .19, 'fblrt', .5);
    pic(H, L.DEN0, [0, 128, 512, 128], -b + .1, b - .1, r + .1, r + .82, c + .2, 30);
    pic(H.sub(0, c, 0, -1), L.DEN0, [0, 128, 512, 128], -b + .1, b - .1, r + .1, r + .82, .2, 30);
    m.mat(L.CERAMIC, GRN, F.SHINY);
    H.box(-b - .08, b + .08, r + .92, r + 1.03, c - .28, c + .28, 'fblrtu', .5);
    m.g = G.DETAIL;
    const t = r + 1.03;
    // crowd of little glazed figures
    const FC = [[226, 178, 70], [58, 140, 110], [54, 110, 190], [196, 60, 44], [236, 224, 196], [120, 76, 48]];
    for (let i = 0; i < (front ? 74 : 40); i++) {
      const u = lerp(-2.6, 2.6, i / (front ? 73 : 39)), h = R.r(.2, .34), q = FC[R.i(6)];
      m.mat(L.CERAMIC, q, F.SHINY);
      cyl(H, u, c, t, .035, t + h * .72, .026, 5, false);
      m.mat(L.WHITE, [240, 206, 170]);
      ball(H, u, t + h * .8, c, .03, 1, 5);
    }
    m.mat(L.CERAMIC, [40, 96, 90], F.SHINY);
    H.box(-2.7, 2.7, t, t + .06, c - .09, c + .09, 'fbt', 1);
    H.box(-2.7, 2.7, t + .4, t + .45, c - .09, c + .09, 'fbtu', 1);
    for (const u of [-2.7, -1.35, 0, 1.35, 2.7]) H.box(u - .04, u + .04, t, t + .44, c - .09, c + .09, 'fblr', 1);
    for (const s of [-1, 1]) {
      dragon(H, s * 2.5, s * .55, t + .4, c, .085, [44, 118, 122]);
      // carp turning into dragons, birds on the outer ends
      m.mat(L.CERAMIC, [70, 128, 104], F.SHINY);
      tube(H, [[s * 3.75, t + .1, c], [s * 3.5, t + .32, c], [s * 3.1, t + .3, c], [s * 2.9, t + .1, c]], q => .06 + sin(q * PI) * .12, 7);
      tube(H, [[s * 3.7, t + .14, c], [s * 3.95, t + .5, c], [s * 3.7, t + .82, c]], q => .08 * (1 - q * .8), 5);
      m.mat(L.CERAMIC, GOLD, F.SHINY);
      for (let i = 0; i < 5; i++) tri(H, [s * (2.95 + i * .16) - .05, t + .4, c + .1], [s * (2.95 + i * .16) + .05, t + .4, c + .1], [s * (3 + i * .16), t + .56, c + .1]);
    }
    m.mat(L.CERAMIC, [36, 84, 88], F.SHINY);
    cyl(H, 0, c, t + .44, .16, t + .62, .05, 8);
    K.led(m, [255, 120, 50], 120);
    ball(H, 0, t + .76, c, .13, 1, 10);
    m.mat(L.CERAMIC, GOLD, F.SHINY);
    for (let i = 0; i < 5; i++) tube(H, [[0, t + .76, c], [cos(.5 + i * .55) * .3, t + .78 + sin(.5 + i * .55) * .3, c]], q => .035 * (1 - q), 4);
    m.sd = 4;
    m.g = G.SOLID;
  };
  roof(-9, -1.55, 4.45, 6.5, true);
  roof(-16.45, -9, 4.85, 7.3, false);
  // carved beam under the eaves
  m.mat(L.ORNATE, [150, 104, 50]);
  H.box(-mw + .34, mw - .34, 4.02, 4.36, -2.35, -2.12, 'fbu', .5);
  m.mat(L.STONE, GREY);
  H.box(-1.9, 1.9, 3.86, 4.05, -2.42, -2.08, 'fbtu', .5);
  // porch: stone posts, stone ties with lions
  for (const s of [-1, 1]) {
    m.mat(L.STONE, SLATE);
    H.box(s * 1.78 - .24, s * 1.78 + .24, Y, Y + .3, -2.49, -2.01, 'fblrt', .5);
    m.mat(L.STONE, [140, 146, 154]);
    H.box(s * 1.78 - .15, s * 1.78 + .15, Y + .3, 3.9, -2.4, -2.1, 'fblr', .5);
    m.mat(L.STONE, GREY);
    const a = s > 0 ? 1.93 : -mw + .34, b = s > 0 ? mw - .34 : -1.93, c = (a + b) / 2;
    H.box(a, b, 3.08, 3.3, -2.36, -2.14, 'fbtu', .5);
    m.g = G.DETAIL;
    lion(H, c, 3.3, -2.25, .78, [40, 122, 190]);
    m.mat(L.CERAMIC, [54, 140, 100], F.SHINY);
    for (const q of [a + .1, b - .1]) lion(H, q, 2.62, -2.2, .4, [60, 150, 90]);
    // red wooden screen in front of the side bays
    m.mat(L.WOOD, [255, 60, 44]);
    rail(H, [a, Y, -2.25], [b, Y, -2.25], 1.25, .13, .07, .62);
    solid(H, a, b, -2.4, -2.1);
    solid(H, s * 1.78 - .2, s * 1.78 + .2, -2.45, -2.05);
    m.g = G.SOLID;
  }
  // front wall and granite doorway
  const DV = -4.4;
  for (const s of [-1, 1]) {
    m.mat(L.GACHD, RED);
    const a = s > 0 ? 1.28 : -mw + .3, b = s > 0 ? mw - .3 : -1.28;
    H.front(a, b, Y, 6.2, DV, a / 1.6, 0, b / 1.6, 3.6, 170, 235);
    H.back(a, b, Y, 6.2, DV - .3, 0, 0, (b - a) / 1.6, 3.6, 170, 235);
    solid(H, a - (s > 0 ? .56 : 0), b + (s < 0 ? .56 : 0), DV - .35, DV + .08);
    // gold writing on red boards
    m.g = G.DETAIL;
    for (let i = 0; i < 3; i++) {
      const u = s * (1.98 + i * .72);
      m.mat(L.WOOD, [120, 20, 18]);
      H.box(u - .3, u + .3, 1.75, 2.95, DV, DV + .05, 'flrtu', .5);
      pic(H, L.DEN1, [384, 0, 128, 256], u - .26, u + .26, 1.8, 2.9, DV + .06, 40);
    }
    m.g = G.SOLID;
  }
  m.mat(L.STONE, SLATE);
  for (const s of [-1, 1]) {
    H.box(min(s * .74, s * 1.28), max(s * .74, s * 1.28), Y, 3.35, DV - .3, DV + .1, 'fblr', .5);
    pic(H, L.DEN1, [s < 0 ? 0 : 64, 0, 64, 512], s * 1.01 - .2, s * 1.01 + .2, .75, 3.25, DV + .112, 40);
  }
  m.mat(L.STONE, SLATE);
  H.box(-.74, .74, 2.85, 3.35, DV - .3, DV + .1, 'fbu', .5);
  H.box(-1.28, 1.28, 3.35, 4.5, DV - .3, DV + .1, 'fb', .5);
  pic(H, L.DEN0, [0, 0, 512, 128], -1.24, 1.24, 3.38, 4, DV + .115, 60);
  m.mat(L.STONE, [120, 124, 130]);
  H.box(-.9, .9, Y, Y + .1, DV - .3, DV + .2, 'fbtlr', .5);
  m.mat(L.WOOD, [214, 34, 28]);
  for (const s of [-1, 1]) H.box(min(s * .66, s * .74), max(s * .66, s * .74), Y, 2.85, DV - .2, DV + .12, 'fblr', .5);
  H.box(-.74, .74, 2.77, 2.85, DV - .2, DV + .12, 'fbu', .5);
  // door leaves standing open inside
  for (const s of [-1, 1]) {
    m.mat(L.WOOD, [26, 58, 44]);
    H.box(s * .72 - .03, s * .72 + .03, Y, 2.76, DV - .98, DV - .3, 'fblr', .5);
    m.mat(L.ORNATE, [214, 166, 64]);
    H.box(s * .72 - .045, s * .72 + .045, 1.1, 2.4, DV - .86, DV - .42, 'lr', .5);
  }
  // round emblem above the door
  m.g = G.DETAIL;
  m.mat(L.WHITE, LAC, F.SHINY);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 2 * PI;
    tube(H, [[cos(a) * .3, 3.28 + sin(a) * .3, DV + .2], [cos(a) * .44, 3.28 + sin(a) * .44, DV + .2]], t => .035 * (1 - t * .7), 4);
  }
  K.ringFace(H, 0, 3.28, DV + .2, .2, .32);
  m.mat(L.METAL, GOLD, F.SHINY);
  K.ringFace(H, 0, 3.28, DV + .21, .15, .22);
  K.led(m, [255, 214, 120], 170);
  disc(H, 0, 3.28, DV + .205, .16);
  m.sd = 4;
  // lanterns: two red ones, two big paper ones with stripes
  for (const s of [-1, 1]) {
    lantern(m, H.X(s * 1.12, -2.9), 3.36, H.Z(s * 1.12, -2.9), .27, { up: .6, glow: 200 });
    const u = s * 2.95, y = 2.62, n = 16;
    for (let i = 0; i < n; i++) {
      m.mat(L.WHITE, i & 1 ? s < 0 ? [214, 34, 30] : [30, 120, 176] : [252, 246, 232], F.SIGN, 130);
      for (let j = 0; j < 6; j++) {
        const f = k => -PI / 2 + .25 + k / 6 * (PI - .5), g = k => k / n * 2 * PI, P = (a, b) => [u + cos(g(a)) * cos(f(b)) * .4, y + sin(f(b)) * .36, -2.75 + sin(g(a)) * cos(f(b)) * .4];
        H.q(P(i + 1, j), P(i, j), P(i, j + 1), P(i + 1, j + 1), 0, 0, 1, 1);
      }
    }
    m.mat(L.WHITE, [60, 40, 30]);
    cyl(H, u, -2.75, y + .33, .1, y + .4, .1, 8);
    cyl(H, u, -2.75, y - .4, .1, y - .33, .1, 8);
    cyl(H, u, -2.75, y + .4, .012, 4.1, .012, 4, false);
  }
  m.g = G.SOLID;
  // side wings with their own small roofs
  for (const s of [-1, 1]) {
    const lo = min(s * 5.35, s * hw), hi = max(s * 5.35, s * hw), a = min(s * mw, s * 5.35), b = max(s * mw, s * 5.35), c = (lo + hi) / 2;
    m.mat(L.GACHD, RED);
    H.box(lo, hi, 0, 3.35, -16, -2.3, 'fblr', .625);
    m.mat(L.STONE, [190, 184, 176]);
    H.box(lo - .02, hi + .02, 0, .3, -2.32, -2.24, 'ftlr', .5);
    m.mat(L.PLASTER, [246, 206, 78]);
    H.box(lo + .12, hi - .12, 2.32, 3.06, -2.3, -2.26, 'ftlru', .5);
    pic(H, L.DEN0, [s < 0 ? 0 : 256, 256, 256, 128], lo + .2, hi - .2, 2.4, 2.98, -2.25, 30);
    ribs(H, lo + .1, hi - .1, [-1.95, 3.3], [-4.2, 4.55], GRN, VAL);
    ribs(H, lo + .1, hi - .1, [-16.2, 3.3], [-4.2, 4.55], GRN, VAL, { step: .4 });
    for (const q of [lo + .08, hi - .08]) {
      m.mat(L.CERAMIC, BLU, F.SHINY);
      beam(H, [q, 3.22, -1.95], [q, 4.52, -4.2], .22, .42);
      beam(H, [q, 3.22, -16], [q, 4.52, -4.2], .22, .42);
      m.g = G.DETAIL;
      for (const f of [.05, .4, .75]) {
        const y = lerp(3.22, 4.52, f) + .5, v = lerp(-1.95, -4.2, f);
        H.box(q - .13, q + .13, y - .1, y + .25, v - .18, v + .18, 'fblrt', 1);
        scroll(H, q, y + .34, v, .13, s, .045);
      }
      m.g = G.SOLID;
    }
    m.mat(L.CERAMIC, BLU, F.SHINY);
    H.box(c - .55, c + .55, 4.5, 5, -4.3, -4.1, 'fblrt', 1);
    pic(H, L.DEN0, [s < 0 ? 256 : 0, 256, 256, 128], c - .46, c + .46, 4.56, 4.94, -4.09, 30);
    solid(H, lo, hi, -16, -2.25);
    // narrow link between the hall and the wing
    m.mat(L.PLASTER, [240, 196, 72]);
    H.box(a, b, 0, 3.75, -3.5, -3.3, 'fb', .5);
    H.box(a, b, 3.6, 3.75, -16, -3.3, 't', .5);
    m.mat(L.WOOD, [30, 62, 46]);
    H.box((a + b) / 2 - .34, (a + b) / 2 + .34, .07, 2.1, -3.3, -3.26, 'f', .5);
    ribs(H, a + .05, b - .05, [-2.75, 2.36], [-3.3, 2.72], GRN, VAL, { step: .24 });
    m.mat(L.PLASTER, CR);
    H.box(a + .06, b - .06, 2.78, 3.42, -3.3, -3.25, 'ftlru', .5);
    pic(H, L.DEN0, [s < 0 ? 256 : 0, 256, 256, 128], a + .1, b - .1, 2.84, 3.36, -3.24, 30);
    m.mat(L.CERAMIC, BLU, F.SHINY);
    H.box(a + .08, b - .08, 3.75, 3.95, -3.45, -3.28, 'fblrt', 1);
    H.box((a + b) / 2 - .24, (a + b) / 2 + .24, 3.95, 4.2, -3.45, -3.28, 'fblrt', 1);
    solid(H, a, b, -16, -3.25);
  }
  // street fence: brick posts with stone caps, red bars with gold tips, hoops
  const GV = 1.5, post = (u, r, h, cap, fig) => {
    m.g = G.SOLID;
    m.mat(L.GACHD, RED);
    H.box(u - r, u + r, 0, h, GV - r, GV + r, 'fblr', .625);
    m.mat(L.STONE, cap);
    H.box(u - r - .06, u + r + .06, h, h + .1, GV - r - .06, GV + r + .06, 'fblrtu', .5);
    H.box(u - r - .02, u + r + .02, h + .1, h + .3, GV - r - .02, GV + r + .02, 'fblr', .5);
    H.box(u - r - .1, u + r + .1, h + .3, h + .42, GV - r - .1, GV + r + .1, 'fblrtu', .5);
    m.g = G.DETAIL;
    if (fig) lion(H, u, h + .42, GV, fig * .86, [26, 74, 54], [150, 118, 50]);
    solid(H, u - r, u + r, GV - r, GV + r);
  };
  for (const s of [-1, 1]) {
    post(s * 1.6, .34, 1.95, [186, 188, 190], .95);
    post(s * 4.85, .24, 1.8, [236, 230, 220], .55);
    post(s * 7.02, .18, 1.8, [236, 230, 220], 0);
    for (const [a, b] of [[1.94, 4.61], [5.09, 6.84]]) {
      const n = Math.round((b - a) / .13);
      m.mat(L.METAL, [206, 24, 24]);
      for (const y of [.18, 1.05, 1.32]) beam(H, [s * a, y, GV], [s * b, y, GV], .035, .04);
      for (let i = 0; i <= n; i++) {
        const u = s * lerp(a, b, i / n);
        cyl(H, u, GV, .07, .013, 1.5, .013, 4, false);
      }
      m.mat(L.METAL, GOLD, F.SHINY);
      for (let i = 0; i <= n; i++) {
        const u = s * lerp(a, b, i / n);
        cyl(H, u, GV, 1.48, .034, 1.54, .02, 4, false);
        cyl(H, u, GV, 1.52, .03, 1.68, .002, 4, false);
      }
      m.mat(L.METAL, [206, 24, 24]);
      const hoop = (r0, y0, k) => {
        const P = [];
        for (let i = 0; i <= 18; i++) {
          const t = i / 18 * PI;
          P.push([s * ((a + b) / 2 - cos(t) * r0), y0 + sin(t) * k, GV]);
        }
        tube(H, P, .026, 5);
      };
      hoop((b - a) / 2, 1.85, .95);
      hoop((b - a) / 2 - .16, 1.85, .78);
      scroll(H, s * (a + .28), 2.05, GV, .15, s, .018);
      scroll(H, s * (b - .28), 2.05, GV, .15, -s, .018);
      solid(H, min(s * a, s * b), max(s * a, s * b), GV - .06, GV + .06);
      if (b < 5) for (let j = 0; j < 3; j++) lantern(m, H.X(s * 2.12, GV + .12), 2.52 - j * .36, H.Z(s * 2.12, GV + .12), .15, { up: .12, glow: 190 });
    }
  }
  m.mat(L.METAL, [206, 24, 24]);
  const arch = (y, k) => tube(H, Array.from({ length: 15 }, (_, i) => [lerp(-1.26, 1.26, i / 14), y + sin(i / 14 * PI) * k, GV]), .03, 5);
  arch(2.15, .42);
  arch(2.4, .5);
  m.mat(L.METAL, GOLD, F.SHINY);
  for (let i = -2; i <= 2; i++) scroll(H, i * .42, 2.42 + (.38 - abs(i) * .1), GV, .1, 1, .018, 1);
  // gate leaves folded back into the yard
  m.mat(L.METAL, [206, 24, 24]);
  for (const s of [-1, 1]) {
    rail(H, [s * 1.27, .07, GV - .1], [s * 1.27, .07, GV - 1.25], 1.5, .13, .035, .75);
    solid(H, s * 1.27 - .05, s * 1.27 + .05, GV - 1.25, GV);
  }
  for (const [u, v, f] of [[-3.6, -.9, 0], [3.6, -.9, 0], [-2.6, -1.1, [230, 60, 90]], [2.6, -1.1, [250, 190, 50]], [-6.3, -1.5, [240, 90, 140]], [6.3, -1.5, 0]])
    pot(H, u, v, .07, .24, [40, 84, 150], [96, 150, 70], .8, f);
  // inside: lacquered posts, hanging incense coils, altar of Quan Công
  m.g = G.SOLID;
  for (const s of [-1, 1]) for (const v of [-7.4, -10.6, -13.2]) {
    m.mat(L.STONE, SLATE);
    cyl(H, s * 2.3, v, Y, .26, Y + .28, .2, 10);
    m.mat(L.WHITE, [150, 24, 20], F.SHINY);
    cyl(H, s * 2.3, v, Y + .28, .15, 6.2, .15, 12, false);
    solid(H, s * 2.3 - .2, s * 2.3 + .2, v - .2, v + .2);
    pic(H, L.DEN1, [s < 0 ? 0 : 64, 0, 64, 512], s * 2.3 - .15, s * 2.3 + .15, 1.4, 3.6, v + .17, 60);
  }
  m.g = G.DETAIL;
  for (const v of [-6.2, -7.6, -9.4, -10.9, -12.2]) for (const u of [-3.2, -1.1, 0, 1.1, 3.2]) {
    if (!u && v < -10 || abs(u) > 3 && v === -9.4) continue;
    const y = 3.75 + R.r(-.1, .25), P = [], r = abs(u) > 3 ? .3 : .4;
    for (let i = 0; i <= 132; i++) {
      const t = i / 132, a = t * 6 * 2 * PI;
      P.push([u + cos(a) * r * (.08 + t * .92), y - t * .62, v + sin(a) * r * (.08 + t * .92)]);
    }
    m.mat(L.WHITE, [198, 146, 62]);
    tube(H, P, .014, 3);
    cyl(H, u, v, y, .006, 5.1, .006, 3, false);
    m.mat(L.WHITE, [226, 40, 34]);
    H.box(u - .05, u + .05, y - .62, y - .36, v - .003, v + .003, 'fb');
  }
  m.g = G.SOLID;
  const AG = [206, 142, 48], altar = (u, v, w, h, d) => {
    m.mat(L.WOOD, [130, 22, 16]);
    H.box(u - w / 2, u + w / 2, Y, Y + h, v - d / 2, v + d / 2, 'fblrt', .5);
    m.mat(L.ORNATE, AG);
    H.box(u - w / 2 - .01, u + w / 2 + .01, Y + .14, Y + h - .1, v + d / 2, v + d / 2 + .03, 'f', 1.6);
    H.box(u - w / 2 - .06, u + w / 2 + .06, Y + h - .06, Y + h, v - d / 2 - .04, v + d / 2 + .07, 'fblrtu', .5);
    solid(H, u - w / 2, u + w / 2, v - d / 2, v + d / 2);
  };
  altar(0, -12.3, 1.7, .95, .7);
  altar(0, -14.7, 2.6, 1.15, 1.3);
  for (const s of [-1, 1]) altar(s * 3.05, -14.9, 1.4, 1.1, .9);
  const saint = (u, v, y, s, robe, skin) => {
    m.g = G.DETAIL;
    m.mat(L.ORNATE, AG);
    H.box(u - .55 * s, u + .55 * s, y, y + 1.75 * s, v - .42 * s, v - .34 * s, 'f', .6);
    m.mat(L.CERAMIC, robe, F.SHINY);
    cyl(H, u, v, y, .42 * s, y + .62 * s, .27 * s, 12);
    ball(H, u, y + .78 * s, v, .3 * s, 1.1, 12);
    for (const q of [-1, 1]) tube(H, [[u + q * .27 * s, y + .9 * s, v], [u + q * .4 * s, y + .62 * s, v + .14 * s], [u + q * .2 * s, y + .5 * s, v + .32 * s]], .085 * s, 7);
    m.mat(L.ORNATE, GOLD);
    cyl(H, u, v, y + .56 * s, .3 * s, y + .66 * s, .31 * s, 12, false);
    cyl(H, u, v, y + .02, .435 * s, y + .1 * s, .42 * s, 12, false);
    for (const q of [-1, 1]) ball(H, u + q * .27 * s, y + .94 * s, v, .12 * s, .8, 8);
    m.mat(L.WHITE, skin);
    ball(H, u, y + 1.26 * s, v + .03 * s, .16 * s, 1.2, 12);
    ball(H, u, y + 1.25 * s, v + .19 * s, .03 * s, 1.3, 6);
    m.mat(L.WHITE, [30, 22, 20]);
    for (const q of [-1, 1]) {
      ball(H, u + q * .06 * s, y + 1.3 * s, v + .175 * s, .017 * s, .7, 6);
      tube(H, [[u + q * .025 * s, y + 1.33 * s, v + .19 * s], [u + q * .1 * s, y + 1.36 * s, v + .16 * s]], .011 * s, 4);
    }
    m.mat(L.WHITE, [24, 20, 22]);
    tube(H, [[u, y + 1.15 * s, v + .17 * s], [u, y + .98 * s, v + .26 * s], [u, y + .8 * s, v + .31 * s]], t => (.05 - t * .034) * s, 6);
    m.mat(L.CERAMIC, GOLD, F.SHINY);
    cyl(H, u, v, y + 1.38 * s, .18 * s, y + 1.52 * s, .2 * s, 10);
    ball(H, u, y + 1.6 * s, v, .1 * s, 1, 8);
    m.g = G.SOLID;
  };
  saint(0, -14.75, Y + 1.15, 1.1, [34, 112, 60], [196, 54, 40]);
  for (const s of [-1, 1]) saint(s * 3.05, -14.95, Y + 1.1, .72, s < 0 ? [196, 60, 110] : [210, 150, 50], [240, 206, 176]);
  // carved gold screen over the altar
  m.mat(L.ORNATE, AG);
  H.box(-1.75, 1.75, 3.5, 4.1, -13.65, -13.55, 'fbu', 1.4);
  for (const s of [-1, 1]) H.box(min(s * 1.4, s * 1.75), max(s * 1.4, s * 1.75), 2.2, 3.5, -13.65, -13.55, 'fblru', 1.4);
  pic(H, L.DEN0, [0, 0, 512, 128], -1.3, 1.3, 4.15, 4.8, -13.5, 120);
  m.g = G.DETAIL;
  m.mat(L.METAL, [180, 132, 60], F.SHINY);
  cyl(H, 0, -12.3, Y + .95, .2, Y + 1.2, .3, 14);
  cyl(H, 0, -8.3, Y, .3, Y + .5, .24, 14);
  cyl(H, 0, -8.3, Y + .5, .3, Y + .95, .46, 16);
  solid(H, -.45, .45, -8.75, -7.85);
  for (let i = 0; i < 26; i++) {
    const q = i < 13, u = R.r(-.24, .24), v = (q ? -12.3 : -8.3) + R.r(-.2, .2), y = Y + (q ? 1.15 : .9);
    m.mat(L.WHITE, [190, 60, 50]);
    cyl(H, u, v, y, .005, y + .32, .005, 3, false);
    K.led(m, [255, 110, 40], 255);
    ball(H, u, y + .325, v, .009, 1, 4);
  }
  m.sd = 4;
  for (const s of [-1, 1]) {
    m.mat(L.WHITE, [214, 30, 28], F.SHINY);
    cyl(H, s * .6, -12.2, Y + .95, .05, Y + 1.32, .05, 8);
    K.led(m, [255, 190, 90], 255);
    ball(H, s * .6, Y + 1.37, -12.2, .03, 1.7, 6);
    m.sd = 4;
    lantern(m, H.X(s * 1.5, -13), 3.2, H.Z(s * 1.5, -13), .24, { up: 1.4, glow: 220 });
  }
  for (const [v, r] of [[-3.2, 9], [-7.5, 8], [-12.6, 9]]) K.lamp(H.X(0, v), 3.1, H.Z(0, v), r, [1, .56, .3]);
  K.lamp(H.X(0, 1), 2.8, H.Z(0, 1), 8, [1, .5, .3]);
  return K.fin(m, 'chuaong', 1200);
}

// ---- Old market of Cần Thơ on Hai Bà Trưng: long tiled halls, and a clock tower over a fan of windows in the middle ----
export function market() {
  const m = new MB(11, 223.4, 500, 70000), H = new Frame(m, 11, 223.4, .1245, -.9922), R = new Rng(77);
  const hw = 8.3, hl = 27.2, we = 17, a = 5.2, e = hl - .3,
    C = [250, 234, 196], T = [255, 250, 236], RT = [206, 94, 62], GT = [52, 112, 84], GL = [58, 66, 74], PK = [226, 160, 118];
  m.sd = 11;
  m.g = G.SOLID;
  m.mat(L.STONE, [214, 206, 196], F.WET);
  H.box(-hw - 1.1, hw + 1.1, -.2, .24, -hl - 1.4, hl + 1.4, 'fblrt', .33);
  H.box(-we - 1, -hw - 1.1, -.2, .24, -11.4, 11, 'fblt', .33);
  floor(H, -hw - 1.1, hw + 1.1, -hl - 1.4, hl + 1.4, .24);
  floor(H, -we - 1, -hw - 1.1, -11.4, 11, .24);
  m.mat(L.PCHECK, [226, 196, 164], F.WET);
  H.top(-hw, hw, .26, -hl, hl, 0, 0, 8, 26, 190);
  H.top(-we, -hw, .26, -10.4, 10, 0, 0, 4, 10, 190);
  // open sides: square posts, a deep beam, brackets, red lanterns under the eaves
  const open = (S, w, n, skip) => {
    for (let i = 0; i <= n; i++) {
      const u = -w / 2 + i * w / n;
      if (skip && abs(u) < skip) continue;
      m.g = G.SOLID;
      m.mat(L.PLASTER, [214, 150, 120]);
      S.box(u - .27, u + .27, .24, .72, -.46, .08, 'fblrt', .5);
      m.mat(L.PLASTER, C);
      S.box(u - .22, u + .22, .72, 4, -.4, .02, 'fblr', .5);
      S.box(u - .3, u + .3, 3.7, 3.86, -.48, .1, 'fblrtu', .5);
      m.g = G.DETAIL;
      m.mat(L.PLASTER, T);
      beam(S, [u, 3.1, 0], [u, 4.12, 1.05], .12, .14);
      solid(S, u - .24, u + .24, -.42, .04);
      if (i < n && !(skip && abs(u + w / n / 2) < skip)) {
        const x = u + w / n / 2;
        lantern(m, S.X(x, .55), 3.72, S.Z(x, .55), .2, { up: .4, glow: 190 });
      }
    }
    m.g = G.SOLID;
    m.mat(L.PLASTER, C);
    if (skip) {
      S.box(-w / 2, -skip, 4, 4.72, -.42, .02, 'fbu', .5);
      S.box(skip, w / 2, 4, 4.72, -.42, .02, 'fbu', .5);
    } else S.box(-w / 2, w / 2, 4, 4.72, -.42, .02, 'fbu', .5);
  };
  open(side(H, 1, hw), hl * 2, 14, 9.6);
  open(side(H, -1, hw), hl * 2, 14, 10);
  // the two-tier roof with louvres between
  const slope = (u0, y0, u1, y1, s, v0, v1, col) => {
    m.mat(L.TILE, col);
    s > 0 ? H.q([u0, y0, v1], [u0, y0, v0], [u1, y1, v0], [u1, y1, v1], 0, 0, (v1 - v0) / 2, 2.3) : H.q([-u0, y0, v0], [-u0, y0, v1], [-u1, y1, v1], [-u1, y1, v0], 0, 0, (v1 - v0) / 2, 2.3);
    m.mat(L.WOOD, [150, 110, 84]);
    s > 0 ? H.q([u0, y0 - .05, v0], [u0, y0 - .05, v1], [u1, y1 - .05, v1], [u1, y1 - .05, v0], 0, 0, (v1 - v0) / 4, 1, 140, 140) : H.q([-u0, y0 - .05, v1], [-u0, y0 - .05, v0], [-u1, y1 - .05, v0], [-u1, y1 - .05, v1], 0, 0, (v1 - v0) / 4, 1, 140, 140);
  };
  for (const s of [-1, 1]) {
    slope(hw + 1.5, 4.45, a, 7, s, -e, e, RT);
    m.mat(L.PLASTER, T);
    beam(H, [s * (hw + 1.5), 4.3, -e], [s * (hw + 1.5), 4.3, e], .1, .2);
    const S = side(H, s, a);
    m.mat(L.SHUTTER, [150, 130, 110]);
    S.front(-e, e, 6.8, 8.3, 0, 0, 0, 18, .8);
    m.mat(L.PLASTER, T);
    for (let i = 0; i <= 14; i++) {
      const u = lerp(-e + .15, e - .15, i / 14);
      S.box(u - .14, u + .14, 6.8, 8.3, 0, .1, 'flr');
    }
  }
  gable(H, -a, a, 8.3, -e + .3, e - .3, 2.5, 0, L.TILE, RT, .7, C);
  gable(H, -we, -a, 4.95, -10.4, 10, 4, 1, L.TILE, RT, .8, null);
  m.g = G.DETAIL;
  m.mat(L.CERAMIC, [196, 104, 74]);
  H.box(-.16, .16, 10.72, 11, -e, e, 'lrtfb', .4);
  for (const q of [-e, e]) for (let i = 0; i < 3; i++) scroll(H.sub(0, q), 0, 11.1, 0, .28, 1, .07);
  // gable ends: tall slit windows above, a tiled canopy below
  for (const s of [-1, 1]) {
    const E = H.sub(0, s * hl, 0, s);
    const top = u => abs(u) < a ? 8.15 + (a - abs(u)) / a * 2.5 : 4.75 + (hw - abs(u)) / (hw - a) * 2.2;
    m.g = G.SOLID;
    m.mat(L.PLASTER, C);
    for (let i = 0; i < 24; i++) {
      const p = lerp(-hw, hw, i / 24), q = lerp(-hw, hw, (i + 1) / 24), z = 1e-3;
      E.q([p, 4.1, 0], [q, 4.1, 0], [q, top(q - z), 0], [p, top(p + z), 0], p * .5, 0, q * .5, 2.5);
      E.q([q, 4.1, -.3], [p, 4.1, -.3], [p, top(p + z), -.3], [q, top(q - z), -.3], p * .5, 0, q * .5, 2.5);
    }
    E.box(-hw, hw, 4.1, 4.1, -.3, 0, 'u');
    m.mat(L.PLASTER, T);
    K.band(E, -a, a, top, -.4, .22, .26, 12);
    m.g = G.DETAIL;
    m.mat(L.GLASS2, GL, F.SHINY);
    for (let i = -7; i <= 7; i++) {
      const u = i * .64, y = top(abs(u) + .24) - .62;
      if (abs(i) % 5 === 4) continue;
      E.front(u - .24, u + .24, 5.55, y, .02, 0, 0, .3, (y - 5.5) / 3);
    }
    m.g = G.SOLID;
    m.mat(L.TILE, RT);
    E.q([-hw - 1.4, 4.4, 1.7], [hw + 1.4, 4.4, 1.7], [hw, 5.3, 0], [-hw, 5.3, 0], 0, 0, 9, 1);
    m.mat(L.WOOD, [150, 110, 84]);
    E.q([hw + 1.4, 4.34, 1.7], [-hw - 1.4, 4.34, 1.7], [-hw, 5.2, 0], [hw, 5.2, 0], 0, 0, 5, 1, 140, 140);
    m.mat(L.PLASTER, T);
    beam(E, [-hw - 1.4, 4.26, 1.7], [hw + 1.4, 4.26, 1.7], .1, .2);
    for (const u of [-8.05, -4.1, 4.1, 8.05]) {
      m.mat(L.PLASTER, C);
      E.box(u - .25, u + .25, .24, 4.2, -.42, .08, 'fblr', .5);
      m.mat(L.PLASTER, [214, 150, 120]);
      E.box(u - .3, u + .3, .24, .72, -.47, .13, 'fblrt', .5);
      solid(E, u - .27, u + .27, -.44, .1);
      m.mat(L.PLASTER, T);
      beam(E, [u, 3.2, .05], [u, 4.2, 1.3], .12, .14);
    }
    m.g = G.DETAIL;
    pic(E, L.DEN1, [128, 320, 384, 64], -2.6, 2.6, 3.45, 4.1, .1, 120);
    for (const u of [-6, -2, 2, 6]) lantern(m, E.X(u, .9), 3.72, E.Z(u, .9), .22, { up: .5, glow: 190 });
    for (const q of [-1, 1]) {
      m.mat(L.STONE, [244, 242, 236]);
      cyl(E, q * 6.4, 3.2, 0, .3, .3, .2, 12);
      cyl(E, q * 6.4, 3.2, .3, .24, .85, .72, 16);
      m.mat(L.FLOWER, [255, 255, 255]);
      ball(E, q * 6.4, .86, 3.2, .66, .55, 12);
      solid(E, q * 6.4 - .6, q * 6.4 + .6, 2.6, 3.8);
    }
  }
  // the front with the clock tower
  const front = (E, depth) => {
    const tw = 2, sw = 7.5, ow = 10.2, y1 = 8.7, y0 = 5.7;
    const top = q => q < tw ? y1 : y1 + (y0 - y1) * (q - tw) / (sw - tw);
    m.g = G.SOLID;
    m.mat(L.PLASTER, C);
    const N = 26;
    for (let i = 0; i < N; i++) {
      const p = lerp(-sw, sw, i / N), q = lerp(-sw, sw, (i + 1) / N);
      E.q([p, 4.05, 0], [q, 4.05, 0], [q, top(abs(q)), 0], [p, top(abs(p)), 0], p * .5, 0, q * .5, 2.2);
      m.mat(L.TILE, RT);
      E.q([p, top(abs(p)) - .15, -.35], [q, top(abs(q)) - .15, -.35], [q, top(abs(q)) - .15, -depth], [p, top(abs(p)) - .15, -depth], 0, 0, .3, depth / 2);
      m.mat(L.PLASTER, C);
      E.q([q, 4.05, -.35], [p, 4.05, -.35], [p, top(abs(p)), -.35], [q, top(abs(q)), -.35], p * .5, 0, q * .5, 2.2);
    }
    E.box(-sw, sw, 4.05, 4.05, -.35, 0, 'u');
    m.mat(L.PLASTER, T);
    for (const s of [-1, 1]) {
      const f = u => top(abs(u)) + .28;
      K.band(E, ...(s < 0 ? [-sw, -tw] : [tw, sw]), f, -.4, .16, .3, 10);
      // fretwork strip on the slope
      m.g = G.DETAIL;
      m.mat(L.DEN0, W, F.SIGN, 20);
      for (let i = 0; i < 4; i++) {
        const p = s * lerp(tw + .2, sw - .2, (s < 0 ? i + 1 : i) / 4), q = s * lerp(tw + .2, sw - .2, (s < 0 ? i : i + 1) / 4), g = u => top(abs(u)) - .02;
        E.q([p, g(p) - .36, .03], [q, g(q) - .36, .03], [q, g(q), .03], [p, g(p), .03], 0, 0, .5, .25);
      }
      m.g = G.SOLID;
      m.mat(L.PLASTER, T);
    }
    // the fan of windows
    m.g = G.DETAIL;
    const G1 = (u, w) => {
      const n = 2, yb = 5.05;
      for (let i = 0; i < n; i++) {
        const p = u - w / 2 + i * w / n + .025, q = u - w / 2 + (i + 1) * w / n - .025, t = x => min(top(abs(x)) - .72, y1 - .6);
        m.mat(L.GLASS2, GL, F.SHINY);
        E.q([p, yb, .02], [q, yb, .02], [q, t(q), .02], [p, t(p), .02], 0, 0, .3, 1);
      }
      m.mat(L.PLASTER, T);
      for (const x of [u - w / 2 - .07, u + w / 2 + .07]) E.box(x - .055, x + .055, 4.95, min(top(abs(x)) - .66, y1 - .55), 0, .14, 'flrt', .5);
    };
    for (const u of [-.98, 0, .98]) G1(u, .8);
    for (const s of [-1, 1]) for (const [u, w] of [[2.35, .82], [3.4, .82], [4.45, .82], [5.45, .74], [6.45, .8]]) G1(s * u, w);
    m.mat(L.PLASTER, T);
    E.box(-sw, sw, 4.8, 4.98, 0, .18, 'ftu', .5);
    // name in red letters
    pic(E, L.DEN1, [128, 256, 384, 64], -1.95, 1.95, 8.18, 8.83, .06, 90);
    // tower
    m.g = G.SOLID;
    m.mat(L.PLASTER, C);
    E.box(-tw, tw, y1 - .1, 10, -4, .05, 'fblr', .5);
    pic(E, L.DEN0, [0, 384, 512, 128], -1.8, 1.8, 9.05, 9.85, .07, 20);
    m.mat(L.PLASTER, T);
    E.box(-tw - .14, tw + .14, 10, 10.18, -4.14, .19, 'fblrtu', .5);
    m.mat(L.PLASTER, C);
    E.box(-.95, .95, 10.18, 12.1, -3.6, -.05, 'fblr', .5);
    for (const u of [-tw + .16, tw - .16]) for (const v of [-3.85, -.12]) E.box(u - .16, u + .16, 10.18, 12.1, v - .16, v + .16, 'fblr', .5);
    m.mat(L.PLASTER, T);
    E.box(-tw, tw, 11.75, 12.1, -4, .04, 'fblru', .5);
    m.g = G.DETAIL;
    for (const s of [-1, 1]) rail(E, [min(s * 1, s * 1.7), 10.18, -.1], [max(s * 1, s * 1.7), 10.18, -.1], .62, .18, .06);
    m.mat(L.PLASTER, T);
    disc(E, 0, 11.1, -.03, .62);
    K.led(m, [252, 250, 240], 120);
    disc(E, 0, 11.1, -.02, .52);
    m.sd = 0;
    m.mat(L.WHITE, [34, 38, 44]);
    for (let i = 0; i < 12; i++) {
      const t = i * PI / 6, r = .43, k = i % 3 ? .022 : .038;
      E.box(sin(t) * r - k, sin(t) * r + k, 11.1 + cos(t) * r - k, 11.1 + cos(t) * r + k, -.02, -.005, 'f');
    }
    E.q([-.025, 11.08, 0], [.025, 11.08, 0], [-.18, 11.33, 0], [-.21, 11.31, 0], 0, 0, 1, 1);
    E.q([.0, 11.075, 0], [.0, 11.125, 0], [.36, 11.2, 0], [.37, 11.17, 0], 0, 0, 1, 1);
    m.sd = 11;
    curl(E, -tw, tw, 12.1, -4, 0, 1.05, GT, .62, [70, 128, 96], .32);
    m.g = G.DETAIL;
    m.mat(L.CERAMIC, [232, 178, 120]);
    for (const s of [-1, 1]) {
      scroll(E, s * .55, 13.55, -2, .3, s, .09);
      tube(E, [[0, 13.35, -2], [s * .5, 13.3, -2], [s * 1.05, 13.75, -2]], t => .13 * (1 - t * .6), 6);
    }
    ball(E, 0, 13.6, -2, .24, 1.2, 10);
    // corner turrets
    for (const s of [-1, 1]) {
      const lo = min(s * sw, s * ow), hi = max(s * sw, s * ow);
      m.g = G.SOLID;
      m.mat(L.PLASTER, C);
      E.box(lo, hi, .24, 5.9, -2.7, .12, 'fblr', .5);
      m.mat(L.PLASTER, [226, 170, 138]);
      E.box(lo - .05, hi + .05, .24, .62, -2.75, .17, 'fblrt', .5);
      m.mat(L.PLASTER, T);
      E.box(lo - .1, hi + .1, 5.9, 6.05, -2.8, .22, 'fblrtu', .5);
      for (const u of [lo + .14, hi - .14]) for (const v of [-2.55, 0]) E.box(u - .12, u + .12, 6.05, 7, v - .12, v + .12, 'fblr', .5);
      m.mat(L.PLASTER, [190, 170, 140]);
      E.box(lo + .3, hi - .3, 6.05, 7, -2.4, -.2, 'fblr', .5);
      m.g = G.DETAIL;
      m.mat(L.PLASTER, T);
      for (let i = 0; i < 3; i++) {
        const p = lerp(lo + .26, hi - .26, i / 3), q = lerp(lo + .26, hi - .26, (i + 1) / 3);
        tube(E, [[p, 6.1, .02], [q, 6.95, .02]], .035, 4);
        tube(E, [[q, 6.1, .02], [p, 6.95, .02]], .035, 4);
      }
      E.box(lo + .2, hi - .2, 6.48, 6.56, -.02, .05, 'ftu', 1);
      curl(E, lo, hi, 7, -2.6, .05, .72, GT, .4, [70, 128, 96], .22);
      // little canopy and pink fretwork
      m.mat(L.TILE, GT);
      E.q([lo - .15, 4.75, .85], [hi + .15, 4.75, .85], [hi, 5.15, .12], [lo, 5.15, .12], 0, 0, 1.4, .5);
      E.q([hi + .15, 4.72, .85], [lo - .15, 4.72, .85], [lo, 5.1, .12], [hi, 5.1, .12], 0, 0, 1.4, .5, 130, 130);
      pic(E, L.DEN0, [0, 384, 256, 128], lo + .55, hi - .55, 3.85, 4.6, .14, 20);
      m.mat(L.PLASTER, PK);
      for (const [p, q, y, z] of [[lo + .6, hi - .6, 3.35, 3.4], [lo + .6, hi - .6, 1.3, 1.35], [lo + .6, lo + .65, 1.3, 3.4], [hi - .65, hi - .6, 1.3, 3.4]]) E.box(p, q, y, z, .12, .15, 'flrtu', .5);
      solid(E, lo, hi, -2.7, .14);
    }
    // green canopy over the three doorways
    m.g = G.SOLID;
    ribs(E, -sw - .1, sw + .1, [2.35, 3.98], [.02, 4.82], [48, 116, 86], [36, 82, 64], { step: .34, under: [216, 200, 170] });
    m.mat(L.PLASTER, T);
    beam(E, [-sw - .1, 3.82, 2.3], [sw + .1, 3.82, 2.3], .1, .16);
    for (const u of [-6.9, -2.35, 2.35, 6.9]) {
      m.mat(L.PLASTER, C);
      E.box(u - .24, u + .24, .24, 4.05, -.4, .1, 'fblr', .5);
      m.mat(L.PLASTER, [226, 170, 138]);
      E.box(u - .29, u + .29, .24, .72, -.45, .15, 'fblrt', .5);
      m.mat(L.PLASTER, T);
      beam(E, [u, 3.1, .1], [u, 3.82, 1.9], .13, .16);
      solid(E, u - .27, u + .27, -.42, .12);
    }
    m.g = G.DETAIL;
    pic(E, L.DEN1, [128, 320, 384, 64], -2.05, 2.05, 3.32, 3.98, .12, 120);
    for (const u of [-5.4, -3.6, 3.6, 5.4]) lantern(m, E.X(u, 1.4), 3.4, E.Z(u, 1.4), .22, { up: .5, glow: 190 });
    for (const s of [-1, 1]) {
      pot(E, s * 2.35, .62, .24, .3, [214, 130, 90], [70, 130, 60], 1, 0);
      m.mat(L.METAL, [250, 196, 40], F.SHINY);
      E.box(s * 8.85 - .2, s * 8.85 + .2, 1.5, 2.1, .12, .34, 'flrtu', 1);
    }
    K.lamp(E.X(0, 3), 3.4, E.Z(0, 3), 12, [1, .74, .4]);
  };
  const FS = new Frame(m, H.X(hw + 1.3, 0), H.Z(hw + 1.3, 0), H.rx, H.rz), FR = new Frame(m, H.X(-we - .3, -.2), H.Z(-we - .3, -.2), -H.rx, -H.rz);
  floor(FS, -10.4, 10.4, -.3, 2.4, .24);
  m.g = G.SOLID;
  m.mat(L.STONE, [214, 206, 196], F.WET);
  FS.box(-10.4, 10.4, -.2, .24, -.3, 2.4, 'flrt', .33);
  front(FS, 5);
  front(FR, 6);
  // inside: posts, stalls full of goods, hanging lamps
  m.g = G.SOLID;
  m.mat(L.PLASTER, T);
  for (let i = 1; i < 14; i++) {
    const v = -hl + i * hl * 2 / 14;
    for (const u of [-a, a]) {
      H.box(u - .16, u + .16, .26, 6.9, v - .16, v + .16, 'fblr');
      solid(H, u - .18, u + .18, v - .18, v + .18);
    }
  }
  const CL = [[196, 60, 56], [226, 170, 60], [60, 120, 160], [90, 150, 100], [190, 90, 140]];
  const stall = (u, v, w, d) => {
    m.mat(L.WOOD, [190, 150, 110]);
    H.box(u - w / 2, u + w / 2, .26, .95, v - d / 2, v + d / 2, 'fblr', .5, 150, 220);
    m.mat(L.GOODS, W, F.SIGN, 90);
    const o = R.i(4) / 4;
    H.q([u - w / 2, .96, v + d / 2], [u + w / 2, .96, v + d / 2], [u + w / 2, 1.3, v], [u - w / 2, 1.3, v], o, 0, o + .7, .4);
    H.q([u + w / 2, .96, v - d / 2], [u - w / 2, .96, v - d / 2], [u - w / 2, 1.3, v], [u + w / 2, 1.3, v], o, .4, o + .7, .8);
    solid(H, u - w / 2, u + w / 2, v - d / 2, v + d / 2);
    // silk and bags hanging above the counter
    m.g = G.DETAIL;
    m.mat(L.WOOD, [150, 110, 80]);
    for (const x of [u - w / 2, u + w / 2]) cyl(H, x, v, .95, .02, 2.5, .02, 4, false);
    beam(H, [u - w / 2, 2.46, v], [u + w / 2, 2.46, v], .04, .04);
    for (let i = 0; i < 5; i++) {
      const x = u - w / 2 + .2 + i * (w - .4) / 4, h = R.r(.45, .85);
      m.mat(L.WHITE, CL[R.i(5)]);
      H.box(x - .13, x + .13, 2.46 - h, 2.46, v - .03, v + .03, 'fblru', 1);
    }
    m.g = G.SOLID;
  };
  for (let i = 0; i < 14; i++) for (const u of [-3.1, 0, 3.1]) stall(u, -hl + 4 + i * 3.6, 2, 1.7);
  for (let i = 0; i < 3; i++) for (const v of [-6.5, 6.2]) stall(-we + 2.6 + i * 2.5, v, 1.9, 1.5);
  for (let i = 0; i < 9; i++) {
    const v = -hl + 3 + i * 6;
    for (const u of [-1.55, 1.55]) {
      m.mat(L.WHITE, [70, 70, 70]);
      m.sd = 0;
      cyl(H, u, v, 3.2, .012, 8, .012, 3, false);
      K.led(m, [255, 226, 160]);
      cyl(H, u, v, 3, .16, 3.2, .05, 8, false);
    }
    K.lamp(H.X(0, v), 3.2, H.Z(0, v), 9);
  }
  for (const v of [-6, 0, 6]) K.lamp(H.X(-12.5, v), 3.2, H.Z(-12.5, v), 8);
  for (const v of [hl + 3, -hl - 3]) K.lamp(H.X(0, v), 3, H.Z(0, v), 11, [1, .74, .4]);
  return K.fin(m, 'cho');
}

// ---- Cathedral on Nguyễn Thị Minh Khai: cream front without a spire, free-standing concrete bell frame ----
export function cathedral() {
  const m = new MB(-343, 706, 500, 50000), H = new Frame(m, -334.6, 722, .465, .885);
  const C = [255, 212, 160], P = [246, 192, 140], T = [255, 253, 248], RT = [138, 62, 48], RD = [150, 22, 26], CN = [168, 170, 166];
  m.sd = 8;
  m.g = G.SOLID;
  m.mat(L.PAVE, [226, 214, 200], F.WET);
  H.box(-13, 13, -.1, .05, 1, 17, 'fblrt', .33);
  floor(H, -13, 13, 1, 17, .05);
  m.mat(L.STONE, [150, 148, 146], F.WET);
  H.box(-7, 7, 0, .45, -36, 1.6, 'fblrt', .33);
  floor(H, -7, 7, -36, 1.6, .45);
  stretch(H, 6.4, .45, 1.6, 2.4, 2, .15);
  m.mat(L.STONE, [120, 40, 38]);
  H.box(-6.5, 6.5, .45, .82, -.05, .06, 'ft', .5);
  // main front
  const top = u => {
    const q = abs(u);
    return q < 3.55 ? 11.4 + (3.55 - q) * .46 : 8.1 - (q - 3.55) * .62;
  };
  m.mat(L.PLASTER, C);
  K.archWall(H, -6.35, 6.35, top, [[-4.8, .72, 2.35], [0, 1.2, 3], [4.8, .72, 2.35]], -.5, 0, { y0: .45, bk: [-3.55, 3.55, 0], st: .7 });
  m.mat(L.PLASTER, T);
  K.band(H, -3.75, 3.75, u => min(top(min(3.54, abs(u))), 99) + .1, -.6, .3, .32, 12);
  for (const s of [-1, 1]) K.band(H, ...(s < 0 ? [-6.45, -3.55] : [3.55, 6.45]), u => 8.1 - (abs(u) - 3.55) * .62 + .08, -.6, .24, .28, 6);
  H.box(-3.6, 3.6, 5.85, 6.15, 0, .28, 'fltru', .33);
  for (const s of [-1, 1]) H.box(min(s * 3.6, s * 6.4), max(s * 3.6, s * 6.4), 5.55, 5.78, 0, .2, 'fltru', .33);
  H.box(-3.4, 3.4, 10.55, 10.75, 0, .16, 'fltru', .33);
  // columns with leafy capitals, and little spires on top
  for (const u of [-6.05, -3.3, 3.3, 6.05]) {
    const big = abs(u) < 4, yb = big ? 6.15 : 5.78;
    m.g = G.SOLID;
    m.mat(L.PLASTER, T);
    H.box(u - .36, u + .36, .45, 1.15, 0, .5, 'fltr', .5);
    H.box(u - .31, u + .31, 1.15, 1.3, 0, .46, 'fltr', .5);
    cyl(H, u, .2, 1.3, .23, 4.65, .2, 14, false);
    m.mat(L.ORNATE, T);
    cyl(H, u, .2, 4.65, .2, 5.3, .36, 14, false);
    m.mat(L.PLASTER, T);
    H.box(u - .4, u + .4, 5.3, 5.5, -.1, .56, 'fltru', .5);
    H.box(u - .34, u + .34, 5.5, yb, -.1, .5, 'fltr', .5);
    H.box(u - .27, u + .27, yb, yb + .95, -.1, .42, 'fblrt', .5);
    m.mat(L.PLASTER, [214, 176, 138]);
    H.box(u - .13, u + .13, yb + .2, yb + .75, .42, .43, 'f', .5);
    m.mat(L.PLASTER, T);
    for (const [q, w] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) cyl(H, u + q * .24, .16 + w * .22, yb + .95, .05, yb + 1.3, .005, 5, false);
    H.box(u - .33, u + .33, yb + .92, yb + 1.02, -.16, .48, 'fblrtu', .5);
    cyl(H, u, .16, yb + 1.02, .23, yb + 2.25, .02, 8, false);
    ball(H, u, yb + 2.27, .16, .06, 1, 6);
  }
  // doors
  m.mat(L.DOORB, RD, F.LIT);
  H.front(-1.2, 1.2, .45, 4.2, -.36);
  for (const s of [-1, 1]) {
    H.front(s * 4.8 - .72, s * 4.8 + .72, .45, 2.4, -.36);
    m.mat(L.GLASS2, [40, 52, 60], F.SHINY);
    H.front(s * 4.8 - .72, s * 4.8 + .72, 2.4, 3.1, -.36);
    m.mat(L.DOORB, RD, F.LIT);
  }
  m.g = G.DETAIL;
  m.mat(L.PLASTER, T);
  const rim = (E, c, r, y, v, w = .13) => {
    for (let i = 0; i < 12; i++) {
      const p = PI * (1 - i / 12), q = PI * (1 - (i + 1) / 12), Q = (t, d) => [c + (r + d) * cos(t), y + (r + d) * sin(t), v];
      E.q(Q(p, 0), Q(q, 0), Q(q, w), Q(p, w), 0, 0, .1, .1);
      E.q(Q(p, w), Q(q, w), [Q(q, w)[0], Q(q, w)[1], v - .08], [Q(p, w)[0], Q(p, w)[1], v - .08], 0, 0, .1, .1);
    }
    for (const s of [-1, 1]) E.box(min(c + s * r, c + s * (r + w)), max(c + s * r, c + s * (r + w)), .45, y, v - .08, v, 'flr', .5);
  };
  for (const s of [-1, 1]) {
    rim(H, s * 4.8, .72, 2.35, .07);
    // round medallions
    m.mat(L.PLASTER, T);
    K.ringFace(H, s * 4.8, 4.45, .06, .28, .4);
    m.mat(L.PLASTER, P);
    disc(H, s * 4.8, 4.45, .03, .29);
    m.mat(L.PLASTER, T);
    H.box(s * 4.8 - .24, s * 4.8 + .24, 4.41, 4.49, .03, .06, 'f');
    H.box(s * 4.8 - .04, s * 4.8 + .04, 4.21, 4.69, .03, .06, 'f');
  }
  // porch gable
  m.g = G.SOLID;
  const pt = u => 4.75 + (2 - abs(u)) * .72;
  m.mat(L.PLASTER, C);
  K.archWall(H, -2, 2, pt, [[0, 1.22, 3]], .75, 1.15, { y0: .45, bk: [0], st: .5 });
  for (const s of [-1, 1]) side(H, s, 2, .55).front(-.6, .6, .45, 4.75, 0, 0, 0, .6, 2.1);
  m.mat(L.TILE, RT);
  for (const s of [-1, 1]) H.q(...(s < 0 ? [[-2, 4.75, 1.1], [0, 6.19, 1.1], [0, 6.19, 0], [-2, 4.75, 0]] : [[0, 6.19, 1.1], [2, 4.75, 1.1], [2, 4.75, 0], [0, 6.19, 0]]), 0, 0, 1, .5);
  m.mat(L.PLASTER, T);
  K.band(H, -2.15, 2.15, u => pt(min(2, abs(u))) + .14, .6, 1.3, .26, 12);
  m.g = G.DETAIL;
  rim(H, 0, 1.22, 3, 1.2);
  K.ringFace(H, 0, 5.45, 1.19, .14, .22);
  m.mat(L.METAL, [170, 122, 50], F.SHINY);
  for (let i = 0; i < 3; i++) scroll(H, (i - 1) * .62, 4.86, 1.18, .11, i - 1 || 1, .016, 1.3);
  // blind arcade with the statue
  for (const u of [-1.75, 0, 1.75]) {
    m.mat(L.PLASTER, P);
    H.front(u - .66, u + .66, 6.45, 9.1, .02, 0, 0, .6, 1.3);
    for (let i = 0; i < 12; i++) {
      const p = PI * (1 - i / 12), q = PI * (1 - (i + 1) / 12);
      H.q([u, 9.1, .02], [u, 9.1, .02], [u + cos(q) * .66, 9.1 + sin(q) * .66, .02], [u + cos(p) * .66, 9.1 + sin(p) * .66, .02], 0, 0, .3, .3);
    }
    m.mat(L.PLASTER, T);
    for (let i = 0; i < 12; i++) {
      const p = PI * (1 - i / 12), q = PI * (1 - (i + 1) / 12), Q = (t, r, v) => [u + r * cos(t), 9.1 + r * sin(t), v];
      H.q(Q(p, .66, .12), Q(q, .66, .12), Q(q, .84, .12), Q(p, .84, .12), 0, 0, .1, .1);
    }
  }
  for (const u of [-2.62, -.875, .875, 2.62]) {
    H.box(u - .16, u + .16, 6.2, 6.6, 0, .22, 'fltr', .5);
    cyl(H, u, .1, 6.6, .11, 8.85, .1, 10, false);
    H.box(u - .18, u + .18, 8.85, 9.1, 0, .24, 'fltru', .5);
  }
  m.mat(L.STONE, [250, 250, 250]);
  H.box(-.3, .3, 6.2, 6.5, 0, .5, 'fltr', .5);
  cyl(H, 0, .3, 6.5, .24, 7.35, .17, 10);
  cyl(H, 0, .3, 7.35, .19, 7.85, .11, 10);
  m.mat(L.WHITE, [120, 160, 214]);
  cyl(H, 0, .28, 6.6, .25, 7.9, .12, 10);
  m.mat(L.STONE, [250, 246, 240]);
  ball(H, 0, 8, .3, .13, 1.15, 10);
  // round window, shoulder scrolls, cross
  m.mat(L.GLASS2, [70, 96, 120], F.SHINY);
  disc(H, 0, 11.65, .03, .42);
  m.mat(L.PLASTER, T);
  K.ringFace(H, 0, 11.65, .06, .4, .62);
  for (const s of [-1, 1]) {
    scroll(H, s * 3.35, 11.95, -.2, .34, -s, .12, 1.3);
    scroll(H, s * 2.72, 12.14, -.2, .2, s, .08, 1.2);
  }
  H.box(-.55, .55, 12.95, 13.35, -.5, .15, 'fblrt', .5);
  H.box(-.35, .35, 13.35, 13.6, -.42, .06, 'fblrt', .5);
  H.box(-.1, .1, 13.6, 15.5, -.28, -.08, 'fblrt', 1);
  H.box(-.62, .62, 14.65, 14.85, -.28, -.08, 'fblrtu', 1);
  for (const [u, y] of [[-.62, 14.75], [.62, 14.75], [0, 15.5]]) for (const q of [-1, 0, 1]) ball(H, u + (u ? Math.sign(u) * (q ? 0 : .08) : q * .11), y + (u ? q * .11 : q ? 0 : .08), -.18, .085, 1, 6);
  // body: tall narrow part behind the front, nave, two wings
  m.g = G.SOLID;
  m.mat(L.PLASTER, C);
  H.box(-3.5, 3.5, .45, 11.1, -4.2, -.4, 'blr', .33);
  gable(H, -3.5, 3.5, 11.1, -4.2, -.5, 1.4, 0, L.TILE, RT, .15, C);
  for (const s of [-1, 1]) {
    const S = side(H, s, 3.52, -2.2);
    m.mat(L.GLASS2, [50, 60, 70], F.SHINY);
    for (const u of [-.75, .75]) S.front(u - .25, u + .25, 7.7, 10.2, .02);
    m.mat(L.PLASTER, C);
    H.box(min(s * 3.5, s * 6.2), max(s * 3.5, s * 6.2), .45, 6.2, -24, -.4, 'fblr', .33);
    const N = side(H, s, 6.2, -12.4);
    for (let i = 0; i < 7; i++) {
      const u = -10 + i * 3.35;
      m.mat(L.PLASTER, T);
      N.box(u - 1.68, u - 1.4, .45, 5.9, 0, .22, 'flrt', .5);
      m.mat(L.GLASS2, [70, 90, 110], F.LIT | F.SHINY);
      N.front(u - .55, u + .55, 1.8, 3.9, .02);
      m.mat(L.PLASTER, T);
      N.box(u - .7, u + .7, 1.62, 1.78, 0, .12, 'fltru', .5);
      for (let j = 0; j < 8; j++) {
        const p = PI * (1 - j / 8), q = PI * (1 - (j + 1) / 8);
        N.q([u + cos(p) * .55, 3.9 + sin(p) * .55, .05], [u + cos(q) * .55, 3.9 + sin(q) * .55, .05], [u + cos(q) * .72, 3.9 + sin(q) * .72, .05], [u + cos(p) * .72, 3.9 + sin(p) * .72, .05], 0, 0, .1, .1);
        m.mat(L.GLASS2, [90, 80, 120], F.LIT | F.SHINY);
        N.q([u, 3.9, .03], [u, 3.9, .03], [u + cos(q) * .55, 3.9 + sin(q) * .55, .03], [u + cos(p) * .55, 3.9 + sin(p) * .55, .03], 0, 0, .1, .1);
        m.mat(L.PLASTER, T);
      }
      K.ringFace(N, u, 5.15, .05, .2, .32);
    }
    // cross wing
    const lo = min(s * 6.2, s * 12.4), hi = max(s * 6.2, s * 12.4);
    m.mat(L.PLASTER, C);
    H.box(lo, hi, 0, 5.4, -14.5, -7, 'fblr', .33);
    gable(H, lo, hi, 5.4, -14.5, -7, 3.1, 1, L.TILE, RT, .4, C);
    m.mat(L.PLASTER, T);
    H.box(lo, hi, 5.1, 5.4, -7, -6.86, 'ftu', .5);
    for (const u of [s * 8.4, s * 10.9]) {
      m.mat(L.WOOD, [120, 70, 50]);
      H.box(u - .5, u + .5, 1.3, 3, -7, -6.94, 'f', .5);
      m.mat(L.PLASTER, T);
      H.box(u - .66, u + .66, 1.12, 1.3, -7, -6.86, 'fltru', .5);
      K.ringFace(H, u, 4.2, -6.95, .24, .36);
      for (let j = 0; j < 8; j++) {
        const p = PI * (1 - j / 8), q = PI * (1 - (j + 1) / 8);
        H.q([u + cos(p) * .5, 3 + sin(p) * .5, -6.95], [u + cos(q) * .5, 3 + sin(q) * .5, -6.95], [u + cos(q) * .66, 3 + sin(q) * .66, -6.95], [u + cos(p) * .66, 3 + sin(p) * .66, -6.95], 0, 0, .1, .1);
      }
    }
    solid(H, lo, hi, -14.5, -7);
  }
  H.box(-6.2, 6.2, .45, 6.2, -24.1, -24, 'b', .33);
  gable(H, -6.2, 6.2, 6.2, -24, -4.1, 4.4, 0, L.TILE, RT, .45, C);
  solid(H, -6.35, 6.35, -24, -.05);
  // free-standing bell frame: three leaning concrete legs, a slab roof, bells
  const bu = -10.2, bv = 1.4;
  m.mat(L.CONCRETE, CN);
  const leg = i => 2 * PI * i / 3 + .5;
  for (let i = 0; i < 3; i++) {
    const t = leg(i), f = [bu + cos(t) * 2.1, 0, bv + sin(t) * 2.1], g = [bu + cos(t) * .5, 10.8, bv + sin(t) * .5];
    for (let j = 0; j < 6; j++) {
      const p = lerp3(f, g, j / 6), q = lerp3(f, g, (j + 1) / 6), w = .3 - j * .02;
      H.q([p[0] - w, p[1], p[2] + w], [p[0] + w, p[1], p[2] + w], [q[0] + w, q[1], q[2] + w], [q[0] - w, q[1], q[2] + w], 0, 0, .4, 1);
      H.q([p[0] + w, p[1], p[2] - w], [p[0] - w, p[1], p[2] - w], [q[0] - w, q[1], q[2] - w], [q[0] + w, q[1], q[2] - w], 0, 0, .4, 1);
      H.q([p[0] + w, p[1], p[2] + w], [p[0] + w, p[1], p[2] - w], [q[0] + w, q[1], q[2] - w], [q[0] + w, q[1], q[2] + w], 0, 0, .4, 1);
      H.q([p[0] - w, p[1], p[2] - w], [p[0] - w, p[1], p[2] + w], [q[0] - w, q[1], q[2] + w], [q[0] - w, q[1], q[2] - w], 0, 0, .4, 1);
    }
    solid(H, f[0] - .35, f[0] + .35, f[2] - .35, f[2] + .35);
    const h = lerp3(f, g, .38), k = lerp3([bu + cos(leg(i + 1)) * 2.1, 0, bv + sin(leg(i + 1)) * 2.1], [bu + cos(leg(i + 1)) * .5, 10.8, bv + sin(leg(i + 1)) * .5], .52);
    beam(H, h, k, .2, .22);
  }
  cyl(H, bu, bv, 6.75, 2.75, 7.05, 2.95, 6, true);
  cyl(H, bu, bv, 6.6, .05, 6.75, 2.75, 6, false);
  cyl(H, bu, bv, 10.6, .62, 11, .62, 6, true);
  m.mat(L.CONCRETE, [206, 208, 206]);
  H.box(bu - .09, bu + .09, 11, 13.2, bv - .09, bv + .09, 'fblrt', 1);
  H.box(bu - .6, bu + .6, 12.3, 12.48, bv - .09, bv + .09, 'fblrtu', 1);
  m.mat(L.METAL, [92, 104, 92], F.SHINY);
  for (const [q, r] of [[-.75, .48], [.75, .38]]) {
    cyl(H, bu + q, bv, 5.2, r, 5.45, r * .74, 14, false);
    cyl(H, bu + q, bv, 5.45, r * .74, 6, r * .5, 14, true);
    cyl(H, bu + q, bv, 6, .05, 6.7, .05, 5, false);
  }
  // topiary in red tubs, globe street lamps
  m.g = G.DETAIL;
  for (const s of [-1, 1]) {
    m.mat(L.CEMENT, [164, 40, 36]);
    H.box(s * 3 - .42, s * 3 + .42, .05, .75, 2.75, 3.55, 'fblrt', .5);
    m.mat(L.BARK, [130, 100, 74]);
    cyl(H, s * 3, 3.15, .75, .05, 2.6, .04, 6, false);
    m.mat(L.HEDGE, [96, 150, 78]);
    for (let i = 0; i < 6; i++) ball(H, s * 3, 1 + i * .36, 3.15, .58 - i * .075, .34, 10);
    solid(H, s * 3 - .42, s * 3 + .42, 2.75, 3.55);
    const u = s * 8.2, v = 6;
    m.mat(L.METAL, [206, 210, 212]);
    cyl(H, u, v, .05, .14, .5, .1, 8, false);
    cyl(H, u, v, .5, .055, 3.5, .045, 8, false);
    for (let i = 0; i < 4; i++) {
      const t = i * PI / 2;
      tube(H, [[u, 3.1, v], [u + cos(t) * .4, 3.05, v + sin(t) * .4], [u + cos(t) * .5, 3.25, v + sin(t) * .5]], .022, 5);
      K.led(m, [255, 246, 220], 200);
      ball(H, u + cos(t) * .5, 3.42, v + sin(t) * .5, .17, 1, 10);
      m.sd = 8;
      m.mat(L.METAL, [206, 210, 212]);
    }
    K.led(m, [255, 214, 90], 220);
    ball(H, u, 3.72, v, .24, 1, 12);
    m.sd = 8;
    K.lamp(H.X(u, v), 3.5, H.Z(u, v), 12);
    solid(H, u - .15, u + .15, v - .15, v + .15);
    for (let i = 0; i < 4; i++) pot(H, s * (6.8 + i * 1.1), 1.7, .05, .26, [196, 104, 70], [84, 146, 70], .7, i % 2 ? [236, 80, 120] : 0);
  }
  K.lamp(H.X(0, 2.6), 3.4, H.Z(0, 2.6), 11);
  return K.fin(m, 'nhatho', 2200);
}
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// ---- Munir Ansay, Khmer pagoda on Hòa Bình: triple-tower gate, long galleried halls, tiered roofs with gold spires ----
export function khmer() {
  const m = new MB(-448, -24, 500, 60000), H = new Frame(m, -438, -11.5, .68, .734);
  const GD = [226, 160, 58], GD2 = [196, 128, 42], BL = [92, 164, 204], PK = [240, 206, 190], CR = [255, 236, 196], OR = [252, 184, 108], RT = [222, 84, 46], T = [255, 250, 238];
  m.sd = 6;
  m.g = G.SOLID;
  m.mat(L.PAVE, [236, 176, 128], F.WET);
  H.box(-9.6, 9.6, -.1, .06, -46, .4, 'fblrt', .33);
  floor(H, -9.6, 9.6, -46, .4, .06);
  // needle spire with flame horns
  const spire = (u, v, y, s) => {
    m.g = G.SOLID;
    m.mat(L.ORNATE, GD);
    let w = s;
    for (let i = 0; i < 3; i++) {
      H.box(u - w / 2, u + w / 2, y, y + s * .3, v - w / 2, v + w / 2, 'fblr', .6);
      H.box(u - w * .58, u + w * .58, y + s * .3, y + s * .38, v - w * .58, v + w * .58, 'fblrtu', .6);
      m.g = G.DETAIL;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) tube(H, [[u + a * w * .5, y + s * .34, v + b * w * .5], [u + a * w * .72, y + s * .55, v + b * w * .72], [u + a * w * .62, y + s * .86, v + b * w * .62]], t => s * .05 * (1 - t * .9), 5);
      m.g = G.SOLID;
      y += s * .38;
      w *= .72;
    }
    m.mat(L.WHITE, GD, F.SHINY);
    const prof = [[.3, 0], [.36, .16], [.22, .36], [.26, .44], [.16, .62], [.19, .7], [.11, .92], [.13, .98], [.07, 1.25], [.09, 1.3], [.035, 1.7], [.004, 2.5]];
    for (let i = 1; i < prof.length; i++) cyl(H, u, v, y + prof[i - 1][1] * s, prof[i - 1][0] * s, y + prof[i][1] * s, prof[i][0] * s, 12, false);
  };
  // carved tower over the gate: stacked rounded tiers
  const bud = (u, v, y, s, n) => {
    let w = s;
    for (let i = 0; i < n; i++) {
      const h = s * (.4 - i * .035);
      m.g = G.SOLID;
      m.mat(L.ORNATE, i & 1 ? GD2 : GD);
      H.box(u - w / 2, u + w / 2, y, y + h * .72, v - w / 2, v + w / 2, 'fblr', .8);
      H.box(u - w * .56, u + w * .56, y + h * .72, y + h, v - w * .56, v + w * .56, 'fblrtu', .8);
      m.g = G.DETAIL;
      m.mat(L.ORNATE, GD);
      for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) ball(H, u + a * w * .52, y + h * .62, v + b * w * .52, w * .13, 1.5, 7);
      y += h;
      w *= .84 - i * .03;
    }
    m.mat(L.ORNATE, GD);
    cyl(H, u, v, y, w * .5, y + s * .2, w * .56, 10, false);
    cyl(H, u, v, y + s * .2, w * .56, y + s * .5, .03, 10, false);
  };
  const GV = -.9;
  for (const s of [-1, 1]) {
    m.g = G.SOLID;
    m.mat(L.PLASTER, BL);
    H.box(min(s * 1.95, s * 2.95), max(s * 1.95, s * 2.95), 0, 4.3, GV - .55, GV + .55, 'fblr', .33);
    solid(H, min(s * 1.95, s * 2.95), max(s * 1.95, s * 2.95), GV - .55, GV + .55);
    m.g = G.DETAIL;
    m.mat(L.ORNATE, GD);
    for (const z of [GV + .56, GV - .56]) H.box(s * 2.45 - .36, s * 2.45 + .36, .25, 4.1, min(z, GV + .55), max(z, GV - .55), 'fb', .7);
    // pink wall sweeping down, with a naga on top
    const N = 12, wt = t => 2.35 + 1.5 * (1 - t) ** 2;
    m.g = G.SOLID;
    m.mat(L.PLASTER, PK);
    for (let i = 0; i < N; i++) {
      const p = i / N, q = (i + 1) / N, a = s * lerp(2.95, 5.4, p), b = s * lerp(2.95, 5.4, q), z = GV + .3, y = GV - .1;
      s > 0 ? H.q([a, 0, z], [b, 0, z], [b, wt(q), z], [a, wt(p), z], p, 0, q, 1) : H.q([b, 0, z], [a, 0, z], [a, wt(p), z], [b, wt(q), z], p, 0, q, 1);
      s > 0 ? H.q([b, 0, y], [a, 0, y], [a, wt(p), y], [b, wt(q), y], p, 0, q, 1) : H.q([a, 0, y], [b, 0, y], [b, wt(q), y], [a, wt(p), y], p, 0, q, 1);
      H.q([a, wt(p), z], [b, wt(q), z], [b, wt(q), y], [a, wt(p), y], 0, 0, .2, .2);
    }
    solid(H, min(s * 2.95, s * 5.4), max(s * 2.95, s * 5.4), GV - .1, GV + .3);
    m.g = G.DETAIL;
    m.mat(L.WHITE, [150, 206, 230]);
    for (const [u, y] of [[3.7, 1], [3.7, 2], [4.7, 1], [4.7, 1.8]]) H.box(s * u - .32, s * u + .32, y, y + .42, GV + .3, GV + .33, 'flrtu', .5);
    m.mat(L.ORNATE, GD);
    const P = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      P.push(t < .72 ? [s * lerp(3, 5.1, t / .72), wt(t / .72 * .86) + .12, GV + .1] : [s * (5.1 + sin((t - .72) / .28 * 2.6) * .55), wt(.86) + .12 + (t - .72) / .28 * 1.55, GV + .1]);
    }
    tube(H, P, t => .13 + (t > .75 ? (t - .75) * .5 : 0) * (t > .95 ? .2 : 1), 8);
    const hd = P[16];
    for (let i = -2; i <= 2; i++) tube(H, [[hd[0] - s * .1, hd[1] - .35, GV + .1], [hd[0] + i * .16, hd[1] + .15 - abs(i) * .08, GV + .12], [hd[0] + i * .24 + s * .1, hd[1] + .5 - abs(i) * .16, GV + .16]], t => .1 * (1 - t * .75), 5);
    // blue and gold fence wall
    m.g = G.SOLID;
    m.mat(L.PLASTER, BL);
    H.box(min(s * 5.4, s * 9.5), max(s * 5.4, s * 9.5), 0, .9, GV, GV + .25, 'fbt', .5);
    H.box(min(s * 5.4, s * 9.5), max(s * 5.4, s * 9.5), 1.95, 2.2, GV - .03, GV + .28, 'fbtu', .5);
    solid(H, min(s * 5.4, s * 9.5), max(s * 5.4, s * 9.5), GV, GV + .25);
    m.g = G.DETAIL;
    m.mat(L.ORNATE, GD);
    H.box(min(s * 5.4, s * 9.5), max(s * 5.4, s * 9.5), .2, .7, GV + .25, GV + .27, 'f', .8);
    for (let i = 0; i <= 13; i++) {
      const u = s * lerp(5.55, 9.35, i / 13);
      cyl(H, u, GV + .12, .9, .09, 1.3, .06, 7, false);
      cyl(H, u, GV + .12, 1.3, .06, 1.95, .1, 7, false);
      cyl(H, u, GV + .12, 2.2, .1, 2.5, .01, 6, false);
    }
    // open gate leaf
    m.mat(L.METAL, GD, F.SHINY);
    rail(H, [s * 1.85, .06, GV - .5], [s * 1.7, .06, GV - 2.2], 2.6, .15, .04, .5);
    solid(H, s * 1.8 - .1, s * 1.8 + .1, GV - 2.2, GV - .5);
  }
  m.g = G.SOLID;
  m.mat(L.PLASTER, BL);
  H.box(-2.95, 2.95, 4.3, 4.85, GV - .5, GV + .5, 'fbu', .5);
  pic(H, L.DEN1, [128, 384, 384, 64], -1.8, 1.8, 4.3, 4.85, GV + .52, 90);
  m.mat(L.ORNATE, GD);
  H.box(-3.5, 3.5, 4.85, 5.1, GV - .9, GV + .9, 'fblrtu', .7);
  H.box(-3.75, 3.75, 5.1, 5.4, GV - 1.1, GV + 1.1, 'fblrtu', .7);
  m.g = G.DETAIL;
  for (let i = 0; i <= 26; i++) for (const z of [-1.1, 1.1]) ball(H, lerp(-3.7, 3.7, i / 26), 5.45, GV + z, .1, 1.3, 5);
  bud(0, GV, 5.4, 2.3, 5);
  for (const s of [-1, 1]) bud(s * 2.6, GV, 5.4, 1.75, 5);
  // long halls on both sides of the yard
  const wing = (s, v0, v1) => {
    const a = 5, b = 9.4, lo = min(s * a, s * b), hi = max(s * a, s * b), I = side(H, -s, -a, (v0 + v1) / 2), d = (v1 - v0) / 2;
    m.g = G.SOLID;
    m.mat(L.PLASTER, CR);
    H.box(lo, hi, 0, 3.3, v0, v1, 'fblr', .33);
    m.mat(L.PLASTER, OR);
    H.box(lo, hi, 3.3, 7, v0, v1, 'fblr', .33);
    solid(H, lo, hi, v0, v1);
    // carved gallery band and wide eaves towards the yard
    m.mat(L.ORNATE, GD);
    H.box(min(s * (a - .85), s * a), max(s * (a - .85), s * a), 3.25, 4.15, v0, v1, 'fblrtu', .5);
    H.box(lo - .1, hi + .1, 3.25, 3.9, v1, v1 + .5, 'fblrtu', .5);
    m.mat(L.PLASTER, T);
    H.box(min(s * (a - .92), s * a), max(s * (a - .92), s * a), 4.15, 4.27, v0, v1, 'fblrtu', .5);
    gable(H, lo - (s > 0 ? 1.1 : 0), hi + (s < 0 ? 1.1 : 0), 7, v0, v1, 2.7, 0, L.TILE, RT, .25, null);
    m.mat(L.ORNATE, GD);
    H.box(min(s * (a - 1.4), s * (a - 1.3)), max(s * (a - 1.4), s * (a - 1.3)), 6.85, 7.2, v0 - .25, v1 + .25, 'fblrtu', .7);
    // pediment facing the street
    const c = (lo + hi) / 2 - s * .55, w = (b - a + 1.1) / 2;
    m.mat(L.ORNATE, [64, 110, 176]);
    tri(H, [c - w, 7, v1 + .3], [c + w, 7, v1 + .3], [c, 9.8, v1 + .3], .6);
    m.g = G.DETAIL;
    m.mat(L.ORNATE, GD);
    tri(H, [c - 1.1, 7.3, v1 + .33], [c + 1.1, 7.3, v1 + .33], [c, 9.3, v1 + .33], .9);
    for (const q of [-1, 1]) {
      tube(H, [[c + q * (w + .5), 7.75, v1 + .35], [c + q * (w + .1), 7, v1 + .35], [c + q * w * .5, 8.45, v1 + .35], [c, 9.95, v1 + .35]], .13, 6);
      for (let i = 1; i < 8; i++) {
        const t = i / 8, u = c + q * w * (1 - t), y = 7 + 2.95 * t;
        tube(H, [[u, y, v1 + .35], [u + q * .16, y + .3, v1 + .35], [u + q * .05, y + .5, v1 + .35]], z => .06 * (1 - z * .9), 4);
      }
    }
    tube(H, [[c, 9.9, v1 + .35], [c + .1, 10.5, v1 + .35], [c, 11.3, v1 + .35]], t => .12 * (1 - t * .95), 6);
    // windows and doors to the yard, with leaf-shaped heads
    const n = Math.round(d * 2 / 3.2), g = d * 2 / n;
    for (let i = 0; i < n; i++) {
      const u = -d + (i + .5) * g;
      m.mat(L.WOOD, [96, 60, 44]);
      I.box(u - .5, u + .5, i % 2 ? 1 : .06, 2.35, 0, .05, 'flrt', .5);
      I.box(u - .62, u + .62, 4.9, 6.1, 0, .05, 'flrt', .5);
      m.mat(L.GLASS2, [60, 76, 86], F.LIT | F.SHINY);
      for (const q of [-.24, .24]) {
        I.front(u + q - .2, u + q + .2, i % 2 ? 1.08 : .3, 2.27, .06);
        I.front(u + q * 1.25 - .25, u + q * 1.25 + .25, 4.98, 6.02, .06);
      }
      m.mat(L.ORNATE, GD2);
      tri(I, [u - .72, 2.4, .08], [u + .72, 2.4, .08], [u, 3.15, .08], .8);
      m.mat(L.ORNATE, T);
      tri(I, [u - .8, 6.12, .08], [u + .8, 6.12, .08], [u, 6.85, .08], .8);
      for (const q of [-1, 1]) I.box(u + q * .74 - .07, u + q * .74 + .07, 4.75, 6.12, 0, .07, 'flrt', .5);
    }
    for (let i = 0; i <= n; i++) {
      const u = max(-d + .16, min(d - .16, -d + i * g));
      m.mat(L.ORNATE, GD2);
      I.box(u - .16, u + .16, .06, 3.25, 0, .14, 'flr', .6);
      m.mat(L.PLASTER, T);
      I.box(u - .13, u + .13, 4.27, 6.85, 0, .1, 'flr', .5);
    }
    // street end
    for (const y of [.9, 4.7]) for (const u of [c - 1.1, c + 1.1]) {
      m.mat(L.PLASTER, T);
      H.box(u - .6, u + .6, y - .1, y + 1.7, v1, v1 + .06, 'flrtu', .5);
      m.mat(L.SHUTTER, [120, 130, 130]);
      H.box(u - .46, u + .46, y, y + 1.55, v1 + .06, v1 + .08, 'f', .7);
    }
    for (let i = 0; i < 5; i++) pot(H, s * (a - .7), v0 + 1.6 + i * (v1 - v0 - 3) / 4, .06, .26, i & 1 ? [60, 110, 170] : [206, 110, 70], [90, 150, 70], .75, i % 3 ? 0 : [240, 90, 130]);
  };
  wing(-1, -25, -8.8);
  wing(1, -25, -3.4);
  // main hall
  const hv = -28.5, hb = -41;
  for (let f = 0; f < 2; f++) {
    const y = .06 + f * 3.75, q = .5 + f * .15;
    m.g = G.SOLID;
    m.mat(L.PLASTER, f ? OR : CR);
    H.box(-5.6 + q, 5.6 - q, y, y + 3.45, hb + q, hv - 1.4, 'fblr', .33);
    m.mat(L.ORNATE, GD);
    H.box(-6.1, 6.1, y + 3.45, y + 3.75, hb - .3, hv + .15, 'fblrtu', .6);
    m.g = G.DETAIL;
    for (let i = 0; i < 5; i++) {
      const u = -4 + i * 2;
      m.mat(L.WOOD, [110, 40, 30]);
      H.box(u - .55, u + .55, y, y + 2.5, hv - 1.4, hv - 1.34, 'f', .5);
      m.mat(L.ORNATE, GD2);
      tri(H, [u - .72, y + 2.5, hv - 1.32], [u + .72, y + 2.5, hv - 1.32], [u, y + 3.2, hv - 1.32], .8);
    }
    for (const u of [-5.7, -3.5, -1.7, 1.7, 3.5, 5.7]) {
      m.mat(L.ORNATE, GD);
      cyl(H, u, hv - .15, y, .2, y + .3, .2, 10);
      m.mat(L.WHITE, [252, 214, 130], F.SHINY);
      cyl(H, u, hv - .15, y + .3, .14, y + 2.8, .13, 12, false);
      m.mat(L.ORNATE, GD);
      cyl(H, u, hv - .15, y + 2.8, .13, y + 3.45, .32, 10, false);
    }
    if (f) {
      m.mat(L.PLASTER, T);
      for (const [p, q2] of [[-5.7, -1.7], [1.7, 5.7]]) rail(H, [p, y, hv], [q2, y, hv], .9, .24, .09);
    }
  }
  solid(H, -5.7, 5.7, hb, hv - 1.2);
  // tiered roofs
  const y2 = 7.56;
  curl(H, -5.6, 5.6, y2, hb + .3, hv - .5, 1.35, RT, .9, GD, .5);
  m.g = G.SOLID;
  m.mat(L.ORNATE, GD);
  H.box(-4, 4, y2 + .6, y2 + 1.9, hb + 2, hv - 2.4, 'fblr', .6);
  curl(H, -4, 4, y2 + 1.9, hb + 2, hv - 2.4, 1.3, RT, .75, GD, .45);
  m.g = G.SOLID;
  m.mat(L.ORNATE, GD);
  H.box(-2.6, 2.6, y2 + 2.4, y2 + 3.5, hb + 3.6, hv - 4, 'fblr', .6);
  curl(H, -2.6, 2.6, y2 + 3.5, hb + 3.6, hv - 4, 1.2, RT, .6, GD, .4);
  const cv = (hb + hv) / 2 - .4;
  spire(0, cv, y2 + 4.3, 2.3);
  for (const s of [-1, 1]) spire(s * 4.1, cv + 1, y2 + 1, 1.55);
  // steep porch gables in front
  for (const [w, y, h, v] of [[2.9, y2 + .1, 3.7, hv + .5], [2.1, y2 - .5, 2.9, hv + 1.5]]) {
    m.g = G.SOLID;
    m.mat(L.TILE, RT);
    H.q([w + .3, y, v], [w + .3, y, v - 4], [0, y + h, v - 4], [0, y + h, v], 0, 0, 2, 2);
    H.q([-w - .3, y, v - 4], [-w - .3, y, v], [0, y + h, v], [0, y + h, v - 4], 0, 0, 2, 2);
    m.mat(L.ORNATE, [244, 172, 150]);
    tri(H, [-w, y, v - .05], [w, y, v - .05], [0, y + h - .2, v - .05], .7);
    m.g = G.DETAIL;
    m.mat(L.ORNATE, GD);
    tri(H, [-w * .4, y + .3, v - .02], [w * .4, y + .3, v - .02], [0, y + h * .72, v - .02], .9);
    H.box(-w - .2, w + .2, y - .28, y + .05, v - .3, v + .06, 'fblrtu', .7);
    for (const q of [-1, 1]) {
      tube(H, [[q * (w + .75), y + .8, v], [q * (w + .3), y, v], [q * w * .5, y + h * .5, v], [0, y + h + .05, v]], .12, 6);
      for (let i = 1; i < 9; i++) {
        const t = i / 9, u = q * (w + .2) * (1 - t), z = y + h * t;
        tube(H, [[u, z, v], [u + q * .16, z + .28, v], [u + q * .04, z + .48, v]], k => .055 * (1 - k * .9), 4);
      }
    }
    tube(H, [[0, y + h, v], [.08, y + h + .6, v], [0, y + h + 1.3, v]], t => .11 * (1 - t * .95), 6);
    for (const q of [-1, 1]) {
      m.mat(L.WHITE, [252, 214, 130], F.SHINY);
      cyl(H, q * (w - .2), v - .2, .06, .17, y - .28, .15, 12, false);
      solid(H, q * (w - .2) - .2, q * (w - .2) + .2, v - .4, v);
      m.mat(L.ORNATE, GD);
    }
  }
  // garden with a small shrine before the hall
  for (let i = 0; i < 9; i++) {
    const t = i / 9 * 2 * PI;
    pot(H, cos(t) * 1.9, hv + 4.6 + sin(t) * 1.3, .06, .28, [206, 110, 70], i & 1 ? [80, 140, 60] : [110, 160, 70], 1, i % 3 ? 0 : [250, 70, 110]);
  }
  m.mat(L.STONE, [230, 220, 200]);
  cyl(H, 0, hv + 4.6, .06, .8, .9, .7, 12);
  m.mat(L.ORNATE, GD);
  cyl(H, 0, hv + 4.6, .9, .5, 1.5, .42, 12);
  ball(H, 0, 1.75, hv + 4.6, .34, 1.1, 12);
  ball(H, 0, 2.2, hv + 4.6, .17, 1.2, 10);
  solid(H, -1.9, 1.9, hv + 3.4, hv + 5.8);
  for (const v of [-4, -14, -24]) K.lamp(H.X(0, v), 3.4, H.Z(0, v), 13, [1, .74, .36]);
  K.lamp(H.X(0, 1.5), 3, H.Z(0, 1.5), 10, [1, .74, .36]);
  return K.fin(m, 'khmer', 2200);
}

// ---- Chùa Phật Học on Hòa Bình: five storeys with zigzag stairs and maroon balconies ----
export function buddhist() {
  const m = new MB(-411, 40, 700, 50000), H = new Frame(m, -416.5, 28.4, -.656, -.755);
  const MR = [138, 58, 48], CR = [250, 232, 184], T = [240, 236, 226], RT = [128, 144, 112], ED = [150, 164, 128], DK = [44, 40, 42], ST = [214, 206, 192];
  const hw = 8, fv = -2.8, bv = -14, fh = 3.55;
  m.sd = 3;
  m.g = G.SOLID;
  m.mat(L.STONE, ST, F.WET);
  H.box(-8.6, 8.6, -.1, .08, -2.8, 2.9, 'flrt', .5);
  floor(H, -8.6, 8.6, -2.8, 2.9, .08);
  m.mat(L.PLASTER, CR);
  H.box(-hw, hw, 0, fh * 4, bv, fv, 'fblr', .33);
  solid(H, -hw, hw, bv, fv);
  const win = (E, u, y, w, h) => {
    m.mat(L.WOOD, MR);
    E.box(u - w / 2, u + w / 2, y, y + h, 0, .06, 'flrtu', .5);
    m.mat(L.GLASS2, DK, F.LIT | F.SHINY);
    const n = max(2, Math.round(w / .6));
    for (let i = 0; i < n; i++) {
      const p = u - w / 2 + .07 + i * (w - .14) / n;
      E.front(p + .03, p + (w - .14) / n - .03, y + .09, y + h * .7, .07);
      E.front(p + .03, p + (w - .14) / n - .03, y + h * .74, y + h - .08, .07);
    }
  };
  const railing = (p, q) => {
    m.g = G.DETAIL;
    m.mat(L.WOOD, MR);
    rail(H, p, q, .95, .16, .08, .55);
    m.g = G.SOLID;
  };
  const slab = (u0, u1, v0, v1, y) => {
    m.mat(L.PLASTER, MR);
    H.box(u0, u1, y - .3, y, v0, v1, 'fblr', .5);
    m.mat(L.CEMENT, [206, 190, 170], F.WET);
    H.box(u0, u1, y - .28, y, v0, v1, 't', .5);
    m.mat(L.PLASTER, T);
    H.box(u0, u1, y - .28, y, v0, v1, 'u', .5);
  };
  const green = (u0, u1, y, v) => {
    m.g = G.DETAIL;
    m.mat(L.HEDGE, [96, 150, 70]);
    const n = Math.round(abs(u1 - u0) / .5);
    for (let i = 0; i < n; i++) ball(H, lerp(u0, u1, (i + .5) / n), y + .2 + (i * 7 % 3) * .06, v, .27, .9, 7);
    m.g = G.SOLID;
  };
  const FV = -.95;
  for (let f = 0; f < 5; f++) {
    const y = f * fh;
    // back wall windows of this storey
    if (f < 4) {
      win(H.sub(0, fv), -5.4, y + .5, 3, 2.4);
      win(H.sub(0, fv), -1.6, y + .5, 3, 2.4);
      win(H.sub(0, fv), 3.9, y + .9, 1.5, 1.7);
      win(H.sub(0, fv), 6.4, y + .9, 1.5, 1.7);
      const S = side(H, 1, hw, (fv + bv) / 2);
      for (const u of [-3.7, -1, 1.7, 4.2]) win(S, u, y + 1, 1.3, 1.5);
      const Q = side(H, -1, hw, (fv + bv) / 2);
      for (const u of [-3.5, 0, 3.5]) win(Q, u, y + 1, 1.3, 1.5);
    }
    if (!f) continue;
    // right bay: balconies turning the corner
    slab(2.6, 9.3, fv, FV, y);
    slab(hw, 9.3, bv + .6, fv, y);
    railing([2.6, y, FV + .02], [9.25, y, FV + .02]);
    railing([9.25, y, FV], [9.25, y, bv + .6]);
    if (f % 2 || f === 4) green(3, 8.8, y, FV - .35);
    // left bay: landing in the middle, a flight down to each side
    slab(-5.6, -1.4, fv, FV + .5, y);
    railing([-5.6, y, FV + .5], [-1.4, y, FV + .5]);
    const down = (u0, u1, dy, n) => {
      const a = [u0, y - .3, FV + .1], b = [u1, y - .3 - dy, FV + .1];
      m.mat(L.PLASTER, MR);
      beam(H, [a[0], a[1], FV + .46], [b[0], b[1], FV + .46], .12, .34);
      beam(H, [a[0], a[1], FV - .5], [b[0], b[1], FV - .5], .12, .34);
      m.mat(L.CEMENT, [206, 190, 170]);
      for (let i = 0; i < n; i++) {
        const p = lerp(u0, u1, i / n), q = lerp(u0, u1, (i + 1) / n), t = y - dy * (i + 1) / n;
        H.box(min(p, q), max(p, q), t - .14, t + .02, FV - .5, FV + .46, 'fblrtu', .5);
      }
      railing([u0, y, FV + .5], [u1, y - dy, FV + .5]);
    };
    down(-1.4, 2.4, fh * .55, 11);
    down(-5.6, -7.9, fh * .32, 7);
    slab(2.2, 3.1, fv, FV + .5, y - fh * .55);
    railing([2.35, y - fh * .55, FV + .5], [3.1, y - fh * .55, FV + .5]);
    slab(-9, -7.7, bv + 6, FV + .5, y - fh * .32);
    railing([-9, y - fh * .32, FV + .5], [-7.8, y - fh * .32, FV + .5]);
    railing([-9, y - fh * .32, bv + 6], [-9, y - fh * .32, FV + .5]);
    K.lamp(H.X(-3.5, -.6), y + 2.4, H.Z(-3.5, -.6), 7, [1, .7, .4]);
  }
  // maroon posts running through the storeys
  m.mat(L.WHITE, MR, F.SHINY);
  for (const u of [-7.8, -5.5, -1.5, 2.7, 5.9, 9.1]) {
    cyl(H, u, FV + .2, .08, .17, fh * 4 + 3.1, .15, 10, false);
    solid(H, u - .2, u + .2, FV, FV + .4);
  }
  for (const v of [-5.5, -9, -12.8]) cyl(H, 9.1, v, .08, .15, fh * 4 + 2.6, .15, 10, false);
  // open top storey with a long tiled roof, and the attic behind it
  const ty = fh * 4;
  win(H.sub(0, fv), -5, ty + .2, 3.6, 2.7);
  win(H.sub(0, fv), -1, ty + .2, 3.6, 2.7);
  win(H.sub(0, fv), 5, ty + .4, 3.4, 2.2);
  m.mat(L.PLASTER, CR);
  H.box(-hw, hw, ty, ty + 3.2, bv + .5, fv, 'fblr', .33);
  curl(H, -8, 3.2, ty + 3.15, bv + 1.5, -.9, 1.75, RT, .95, ED, .5);
  curl(H, 3.4, 9, ty + 2.85, bv + 1, -1.1, 1.1, RT, .6, ED, .45);
  m.g = G.SOLID;
  m.mat(L.PLASTER, CR);
  H.box(-5.4, 7, ty + 3.4, ty + 6.7, bv + 1.4, -5.6, 'fblr', .33);
  m.g = G.DETAIL;
  const A = H.sub(0, -5.6), B = side(H, 1, 7, -9.2);
  m.mat(L.WOOD, MR);
  for (const u of [-5.3, -2.2, .8, 3.9, 6.9]) A.box(u - .1, u + .1, ty + 3.4, ty + 6.7, 0, .06, 'flr', .5);
  for (const u of [-3.2, 0, 3.2]) B.box(u - .1, u + .1, ty + 3.4, ty + 6.7, 0, .06, 'flr', .5);
  for (const [E, u] of [[A, 2.35], [A, 5.4], [B, -1.6], [B, 1.6]]) {
    m.mat(L.WOOD, MR);
    K.ringFace(E, u, ty + 5.4, .07, .55, .72);
    for (const q of [-.25, 0, .25]) {
      E.box(u + q - .03, u + q + .03, ty + 4.9, ty + 5.9, .04, .06, 'f');
      E.box(u - .5, u + .5, ty + 5.4 + q - .03, ty + 5.4 + q + .03, .04, .06, 'f');
    }
    m.mat(L.GLASS2, DK, F.LIT | F.SHINY);
    disc(E, u, ty + 5.4, .03, .56);
  }
  curl(H, -5.4, 7, ty + 6.7, bv + 1.4, -5.6, 1.9, RT, .9, ED, .55);
  m.g = G.DETAIL;
  for (const s of [-1, 1]) dragon(H, .8 + s * 4.2, .8 + s * 2, ty + 8.65, -9.1, .1, [140, 156, 122], [190, 190, 150]);
  // small triple gate on the corner
  const gu = -5, gv = 2.1;
  m.g = G.SOLID;
  m.mat(L.STONE, [206, 184, 150]);
  for (const s of [-1, 1]) {
    H.box(gu + s * 1.05 - .22, gu + s * 1.05 + .22, 0, 2.5, gv - .3, gv + .3, 'fblr', .5);
    H.box(gu + s * 2.15 - .2, gu + s * 2.15 + .2, 0, 2.1, gv - .25, gv + .25, 'fblr', .5);
    H.box(gu + s * 1.6 - .4, gu + s * 1.6 + .4, 1.9, 2.25, gv - .2, gv + .2, 'fblrtu', .5);
    solid(H, gu + s * 1.05 - .25, gu + s * 1.05 + .25, gv - .3, gv + .3);
    solid(H, gu + s * 2.15 - .22, gu + s * 2.15 + .22, gv - .3, gv + .3);
  }
  m.mat(L.PLASTER, CR);
  for (let i = 0; i < 10; i++) {
    const p = PI * (1 - i / 10), q = PI * (1 - (i + 1) / 10), a = gu + cos(p) * .84, b = gu + cos(q) * .84;
    for (const [z, f] of [[gv + .24, 1], [gv - .24, -1]]) f > 0 ? H.q([a, 1.9 + sin(p) * .6, z], [b, 1.9 + sin(q) * .6, z], [b, 3.2, z], [a, 3.2, z], 0, 0, .1, .5) : H.q([b, 1.9 + sin(q) * .6, z], [a, 1.9 + sin(p) * .6, z], [a, 3.2, z], [b, 3.2, z], 0, 0, .1, .5);
  }
  H.box(gu - 1.27, gu + 1.27, 2.5, 3.2, gv - .24, gv + .24, 'lr', .5);
  for (const s of [-1, 1]) H.box(gu + s * 1.05 - .22, gu + s * 1.05 + .22, 2.5, 3.2, gv - .24, gv + .24, 'fb', .5);
  pic(H, L.DEN1, [128, 448, 384, 64], gu - 1.05, gu + 1.05, 2.72, 3.08, gv + .26, 90);
  curl(H, gu - 1.3, gu + 1.3, 3.2, gv - .4, gv + .4, .55, RT, .35, ED, .22);
  for (const s of [-1, 1]) curl(H, gu + s * 1.8 - .6, gu + s * 1.8 + .6, 2.25, gv - .3, gv + .3, .42, RT, .24, ED, .18);
  m.g = G.DETAIL;
  const figure = (u, v, y, s) => {
    m.mat(L.STONE, [250, 250, 246]);
    cyl(H, u, v, y, .28 * s, y + .16 * s, .24 * s, 12);
    cyl(H, u, v, y + .16 * s, .2 * s, y + .95 * s, .13 * s, 12, false);
    cyl(H, u, v, y + .95 * s, .17 * s, y + 1.3 * s, .11 * s, 12);
    ball(H, u, y + 1.45 * s, v, .11 * s, 1.2, 10);
    ball(H, u, y + 1.6 * s, v, .055 * s, 1, 7);
    for (const q of [-1, 1]) tube(H, [[u + q * .15 * s, y + 1.22 * s, v], [u + q * .2 * s, y + 1 * s, v + .08 * s], [u + q * .05 * s, y + 1.02 * s, v + .19 * s]], .045 * s, 6);
  };
  for (const s of [-1, 1]) {
    figure(gu + s * .95, gv + .55, .08, 1.05);
    lantern(m, H.X(gu + s * 1.5, gv + .5), 2.05, H.Z(gu + s * 1.5, gv + .5), .15, { up: .2, glow: 190 });
  }
  // cream wall along the street with the white statues above it
  m.g = G.SOLID;
  m.mat(L.PLASTER, [250, 226, 150]);
  H.box(-2.4, 8.6, 0, 1.55, gv - .12, gv + .12, 'fblrt', .33);
  solid(H, -2.4, 8.6, gv - .15, gv + .15);
  solid(H, -8.6, -7.35, gv - .15, gv + .15);
  H.box(-8.6, -7.35, 0, 1.55, gv - .12, gv + .12, 'fblrt', .33);
  m.mat(L.CERAMIC, [176, 92, 66]);
  H.box(-2.4, 8.65, 1.55, 1.68, gv - .2, gv + .2, 'fblrtu', .5);
  H.box(-8.65, -7.35, 1.55, 1.68, gv - .2, gv + .2, 'fblrtu', .5);
  for (let i = 0; i < 6; i++) {
    m.mat(L.WHITE, DK);
    if (i > 2) H.box(-1.6 + i * 1.75, -.5 + i * 1.75, .95, 1.2, gv + .12, gv + .13, 'f');
  }
  m.mat(L.PLASTER, [236, 226, 206]);
  H.box(-1.9, 3.7, 1.55, 3.5, gv - 1.1, gv - .95, 'fblrt', .33);
  m.g = G.DETAIL;
  for (let i = 0; i < 4; i++) figure(-1.2 + i * 1.4, gv - .55, 1.62, 1);
  m.mat(L.WOOD, [150, 30, 26]);
  H.box(-1.7, 3.5, 3.5, 3.95, gv - 1.1, gv - .9, 'fblrt', .5);
  pic(H, L.DEN1, [128, 448, 384, 64], -.7, 2.5, 3.52, 3.93, gv - .88, 90);
  // the hanging fig tree beside the gate, pots
  for (const [u, v] of [[-7.6, 1.2], [-2, 1.2], [4.6, 1], [6.8, 1], [8, .4]]) pot(H, u, v, .08, .32, [190, 100, 66], [84, 144, 66], 1.1, u > 5 ? [240, 90, 120] : 0);
  K.lamp(H.X(-5, 3), 3, H.Z(-5, 3), 9, [1, .66, .4]);
  K.lamp(H.X(3, 3), 3.4, H.Z(3, 3), 11);
  return K.fin(m, 'phathoc', 2000);
}

// ---- The old house of Bình Thủy, 144 Bùi Hữu Nghĩa: five bays, twin curved stairs, iron gate and an orchid garden ----
export function binhThuy() {
  const [x0, z0, fx, fz] = PLOTS[4], m = new MB(x0, z0, 900, 60000), H = new Frame(m, x0, z0, fx, fz), R = new Rng(144);
  const YL = [250, 224, 154], ED = [240, 186, 74], T = [255, 252, 240], GR = [54, 132, 112], TQ = [110, 186, 196], PK = [206, 96, 92], CAP = [178, 184, 190], ST = [200, 192, 178], RT = [186, 110, 74], IR = [34, 34, 38];
  const Y = 1, hw = 10.2, dp = 14, wt = 5.7;
  m.sd = 6;
  m.g = G.SOLID;
  // brick yard and paths
  m.mat(L.PAVE, [222, 178, 150], F.WET);
  H.box(-10.6, 10.6, -.1, .06, .1, 8, 'fblrt', .33);
  H.box(-2.2, 2.2, -.1, .06, 8, 22.6, 'flrt', .33);
  floor(H, -10.6, 10.6, 0, 8, .06);
  floor(H, -2.2, 2.2, 8, 22.6, .06);
  // raised base and terrace
  m.mat(L.STONE, ST);
  H.box(-hw - .2, hw + .2, 0, Y, -dp, 0, 'fblrt', .5);
  H.box(-4.7, 4.7, 0, Y, 0, 1.9, 'flrt', .5);
  m.mat(L.PLASTER, ED);
  H.box(-hw - .28, hw + .28, Y - .16, Y, -dp - .05, .08, 'fblr', .5);
  H.box(-4.78, 4.78, Y - .16, Y + .01, 0, 1.98, 'flrt', .5);
  floor(H, -hw - .2, hw + .2, -dp, 0, Y);
  floor(H, -4.75, 4.75, -.1, 1.95, Y);
  solid(H, -hw - .2, -4.75, -.4, .1);
  solid(H, 4.75, hw + .2, -.4, .1);
  solid(H, -4.7, 4.7, 1.8, 2);
  // front wall with its row of arches
  const A = [[0, .92, 3.45], [1.95, .62, 3.45], [3.98, .46, 3.45], [5.15, .62, 3.45], [6.32, .46, 3.45]], AR = [...A.slice(1).map(([c, r, h]) => [-c, r, h]).reverse(), ...A];
  m.mat(L.PLASTER, YL);
  K.archWall(H, -hw, hw, () => wt, AR, -.4, 0, { y0: Y, st: 1, ghost: true });
  for (const [a, b] of [[-hw, -.9], [.9, hw]]) solid(H, a, b, -.42, .05);
  for (const s of [-1, 1]) H.box(s * (hw - .2) - .2, s * (hw - .2) + .2, Y, wt, -dp, 0, 'blr', .33);
  H.box(-hw, hw, Y, wt, -dp, -dp + .3, 'fb', .33);
  solid(H, -hw - .1, -hw + .3, -dp, 0);
  solid(H, hw - .3, hw + .1, -dp, 0);
  m.g = G.DETAIL;
  const arc = (c, r, y, v, w, col, d = 0) => {
    m.mat(L.PLASTER, col);
    for (let i = 0; i < 14; i++) {
      const p = PI * (1 - i / 14), q = PI * (1 - (i + 1) / 14), P = (t, k, z) => [c + (r + k) * cos(t), y + (r + k) * sin(t), z];
      H.q(P(p, d, v), P(q, d, v), P(q, d + w, v), P(p, d + w, v), 0, 0, .1, .1);
      H.q(P(p, d + w, v), P(q, d + w, v), P(q, d + w, v - .1), P(p, d + w, v - .1), 0, 0, .1, .1);
    }
  };
  for (const [c, r, h] of AR) {
    arc(c, r, h, .09, .16, T);
    arc(c, r, h, .06, .07, ED, .16);
    // fanlight of curled iron
    m.mat(L.METAL, TQ);
    beam(H, [c - r, h - .04, -.2], [c + r, h - .04, -.2], .07, .09);
    for (let i = 1; i < 8; i++) {
      const a = i / 8 * PI;
      tube(H, [[c + cos(a) * r * .3, h + .04 + sin(a) * r * .3, -.2], [c + cos(a) * r, h + sin(a) * r, -.2]], .014, 4);
      scroll(H, c + cos(a) * r * .74, h + sin(a) * r * .74, -.2, r * .13, i < 4 ? 1 : -1, .011, 1.2);
    }
    K.ringFace(H, c, h + .05, -.19, r * .22, r * .3);
    // jamb columns: rose shaft, grey leafy capital
    for (const s of [-1, 1]) {
      const u = c + s * (r + .1);
      m.mat(L.PLASTER, PK);
      H.box(u - .1, u + .1, Y + .5, h - .42, 0, .1, 'flr', .5);
      m.mat(L.STONE, [214, 208, 196]);
      H.box(u - .13, u + .13, Y, Y + .5, 0, .14, 'flrt', .5);
      m.mat(L.ORNATE, CAP);
      H.box(u - .15, u + .15, h - .42, h, 0, .17, 'flrtu', 1.6);
    }
    const open = abs(c) < 2.2;
    m.mat(L.SHUTTER, GR);
    if (!open) {
      H.front(c - r, c + r, Y, h, -.28, 0, 0, r * 1.3, 1.6);
      m.mat(L.WOOD, [48, 116, 98]);
      H.box(c - .03, c + .03, Y, h, -.28, -.24, 'flr');
      m.mat(L.METAL, TQ);
      for (let i = 0; i <= 5; i++) {
        const u = c - r + i * r * .4;
        tube(H, [[u, Y + .1, -.1], [u, Y + 1, -.1]], .014, 4);
        if (i < 5) scroll(H, u + r * .2, Y + .55, -.1, r * .15, i % 2 ? 1 : -1, .012);
      }
      beam(H, [c - r, Y + 1, -.1], [c + r, Y + 1, -.1], .05, .05);
    } else {
      // leaves folded back into the room
      for (const s of [-1, 1]) H.box(c + s * (r - .03) - .025, c + s * (r - .03) + .025, Y, h, -.38 - r * .9, -.38, 'fblr', .8);
      if (c) {
        m.mat(L.METAL, TQ);
        beam(H, [c - r, Y + .95, -.12], [c + r, Y + .95, -.12], .05, .05);
        for (let i = 0; i <= 6; i++) tube(H, [[c - r + i * r / 3, Y + .05, -.12], [c - r + i * r / 3, Y + .95, -.12]], .014, 4);
      }
    }
  }
  // garlands and flowers in stucco, dentils, cornice
  m.g = G.DETAIL;
  for (let i = 0; i < 74; i++) {
    const u = lerp(-7, 7, i / 73), near = AR.reduce((q, [c, r, h]) => max(q, abs(u - c) < r + .28 ? h + Math.sqrt(max(0, (r + .28) ** 2 - (u - c) ** 2)) : 0), 0), y = max(near + .1, 4.35) + .16 + abs(sin(i * .9)) * .12;
    if (y > 5.25) continue;
    m.mat(L.STONE, i % 3 ? [196, 184, 164] : [170, 176, 184]);
    ball(H, u, y, .05, .13, .8, 7);
    if (i % 4 === 0) ball(H, u + .08, y + .2, .04, .08, .8, 6);
  }
  for (const u of [0, -1.95, 1.95, -5.15, 5.15]) {
    m.mat(L.CERAMIC, ED);
    ball(H, u, 4.98 - (u ? .1 : -.05), .14, .13, 1.2, 8);
    m.mat(L.STONE, [156, 168, 180]);
    for (const s of [-1, 1]) tube(H, [[u, 4.9, .1], [u + s * .2, 5.1, .12], [u + s * .38, 4.98, .08]], t => .07 * (1 - t * .7), 5);
  }
  m.g = G.SOLID;
  for (const u of [-hw + .3, -7.15, -3.15, 3.15, 7.15, hw - .3]) {
    m.mat(L.PLASTER, T);
    H.box(u - .24, u + .24, Y, 5.35, 0, .15, 'flr', .5);
    m.mat(L.STONE, ST);
    H.box(u - .3, u + .3, Y, Y + .55, 0, .22, 'flrt', .5);
    m.mat(L.ORNATE, CAP);
    H.box(u - .3, u + .3, 4.85, 5.35, 0, .24, 'flrtu', 1.4);
  }
  m.mat(L.PLASTER, ED);
  H.box(-hw - .1, hw + .1, 5.4, 5.52, -.1, .2, 'flrtu', .5);
  m.mat(L.PLASTER, YL);
  H.box(-hw - .08, hw + .08, 5.52, 5.86, -dp - .08, .14, 'fblr', .5);
  m.mat(L.PLASTER, T);
  for (let i = 0; i < 82; i++) {
    const u = lerp(-hw, hw, i / 81);
    H.box(u - .07, u + .07, 5.62, 5.8, .14, .26, 'flru', 1);
  }
  m.mat(L.PLASTER, ED);
  H.box(-hw - .34, hw + .34, 5.86, 6.04, -dp - .3, .42, 'fblrtu', .5);
  // end bays: tall doors under pediments
  for (const s of [-1, 1]) {
    const u = s * 8.6;
    m.mat(L.PLASTER, T);
    H.box(u - .82, u + .82, Y, 3.95, 0, .1, 'flrt', .5);
    m.mat(L.SHUTTER, GR);
    H.box(u - .62, u + .62, Y + .05, 3.7, .1, .13, 'f', .9);
    m.mat(L.WOOD, [48, 116, 98]);
    H.box(u - .03, u + .03, Y + .05, 3.7, .13, .16, 'flr');
    m.mat(L.PLASTER, ED);
    H.box(u - 1, u + 1, 3.95, 4.1, 0, .24, 'flrtu', .5);
    m.mat(L.PLASTER, T);
    tri(H, [u - .95, 4.1, .12], [u + .95, 4.1, .12], [u, 4.72, .12]);
    m.mat(L.PLASTER, ED);
    beam(H, [u - 1.02, 4.08, .14], [u, 4.72, .14], .18, .09);
    beam(H, [u, 4.72, .14], [u + 1.02, 4.08, .14], .18, .09);
    m.mat(L.STONE, [180, 176, 164]);
    m.g = G.DETAIL;
    for (let i = -2; i <= 2; i++) ball(H, u + i * .2, 4.3 - abs(i) * .03, .16, .09, .8, 6);
    m.g = G.SOLID;
    // side windows
    const S = side(H, s, hw, -7);
    for (const q of [-4.5, -1.5, 1.5, 4.5]) {
      m.mat(L.PLASTER, T);
      S.box(q - .7, q + .7, 1.8, 4.2, 0, .08, 'flrtu', .5);
      m.mat(L.SHUTTER, GR);
      S.box(q - .54, q + .54, 1.95, 4.05, .08, .11, 'f', .9);
    }
  }
  // low tiled roof with white iron cresting
  hip(H, -hw, hw, 6.02, -dp, 0, 2.15, L.TILE, RT, .75);
  m.g = G.DETAIL;
  m.mat(L.CERAMIC, [196, 120, 84]);
  for (let i = 0; i < 76; i++) cyl2(H, lerp(-hw - .7, hw + .7, i / 75), 6.03, .78, .09);
  m.mat(L.METAL, [236, 240, 242]);
  const ry = 8.16, r1 = hw + .75 - (dp + 1.5) / 2, rv = -dp / 2;
  beam(H, [-r1, ry, rv], [r1, ry, rv], .1, .09);
  beam(H, [-r1, ry + .36, rv], [r1, ry + .36, rv], .03, .03);
  for (let i = 0; i <= 26; i++) {
    const u = lerp(-r1, r1, i / 26);
    tube(H, [[u, ry, rv], [u, ry + .55, rv]], .014, 4);
    if (i < 26) scroll(H, u + r1 / 26, ry + .2, rv, .09, i & 1 ? 1 : -1, .012, 1);
  }
  // twin curved stairs with white balusters
  const n = 7;
  for (const s of [-1, 1]) {
    const pt = (t, q) => { // along the flight; q = 0 house side, 1 garden side
      const a = t * 1.05;
      return [s * (4.7 + sin(a) * (q ? 3.3 : 3.05)), 1 + (1 - cos(a)) * 3 + (q ? .95 * cos(a * .55) : -.95 * cos(a * .35))];
    };
    m.g = G.SOLID;
    for (let i = 0; i < n; i++) {
      const y = Y - (i + 1) * Y / (n + 1), [a, av] = pt(i / n, 0), [b, bv] = pt((i + 1) / n, 0), [c, cv] = pt((i + 1) / n, 1), [d, dv] = pt(i / n, 1);
      m.mat(L.STONE, [206, 196, 184]);
      const p = [a, y, av], q = [b, y, bv], r = [c, y, cv], o = [d, y, dv];
      s > 0 ? H.q(o, r, q, p, 0, 0, .3, .9) : H.q(r, o, p, q, 0, 0, .3, .9);
      const P0 = [b, 0, bv], P1 = [c, 0, cv];
      s > 0 ? H.q(P1, P0, q, r, 0, 0, .9, .4) : H.q(P0, P1, r, q, 0, 0, .9, .4);
      s > 0 ? H.q([d, 0, dv], P1, r, o, 0, 0, .3, .4) : H.q(P1, [d, 0, dv], o, r, 0, 0, .3, .4);
      floor(H, min(a, b) - .02, max(a, b) + .02, (av + bv) / 2, (cv + dv) / 2, y);
    }
    for (const q of [0, 1]) {
      const N = 14, Q = i => { const t = i / N, [u, v] = pt(t, q); return [u, Y * (1 - t * n / (n + 1)), v]; };
      for (let i = 0; i < N; i++) {
        const a = Q(i), b = Q(i + 1);
        m.g = G.SOLID;
        m.mat(L.PLASTER, ED);
        beam(H, [a[0], a[1] + .72, a[2]], [b[0], b[1] + .72, b[2]], .26, .16);
        beam(H, [a[0], 0, a[2]], [b[0], 0, b[2]], .2, a[1] + .06);
        m.g = G.DETAIL;
        baluster(H, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .05, (a[2] + b[2]) / 2, .68, T);
      }
      const e = Q(N);
      m.g = G.SOLID;
      m.mat(L.PLASTER, YL);
      H.box(e[0] - .24, e[0] + .24, 0, 1.15, e[2] - .24, e[2] + .24, 'fblr', .5);
      m.mat(L.PLASTER, ED);
      H.box(e[0] - .31, e[0] + .31, 1.15, 1.28, e[2] - .31, e[2] + .31, 'fblrtu', .5);
      pot(H, e[0], e[2], 1.28, .22, [196, 200, 206], [90, 146, 70], .5, q ? [230, 50, 110] : 0);
      for (let i = 0; i < N; i++) {
        const a = Q(i), b = Q(i + 1);
        solid(H, min(a[0], b[0]), max(a[0], b[0]), min(a[2], b[2]), max(a[2], b[2]));
      }
    }
  }
  // terrace railing
  m.g = G.SOLID;
  m.mat(L.PLASTER, ED);
  beam(H, [-4.7, Y + .72, 1.88], [4.7, Y + .72, 1.88], .26, .16);
  for (let i = 0; i <= 30; i++) {
    m.g = G.DETAIL;
    baluster(H, lerp(-4.6, 4.6, i / 30), Y + .04, 1.88, .68, T);
  }
  for (const u of [-4.7, -1.6, 1.6, 4.7]) {
    m.g = G.SOLID;
    m.mat(L.PLASTER, YL);
    H.box(u - .2, u + .2, 0, Y + .92, 1.7, 2.08, 'fblrt', .5);
    pot(H, u, 1.88, Y + .92, .2, [60, 104, 150], [90, 150, 80], .55, abs(u) > 2 ? [236, 60, 120] : 0);
  }
  // front room: patterned cement tiles, painted ceiling, dark wood
  m.g = G.SOLID;
  const bk = -7.4;
  m.mat(L.PLASTER, [226, 152, 126]);
  H.box(-7, 7, Y, 5.5, bk - .2, bk, 'f', .33);
  for (const s of [-1, 1]) {
    H.box(s * 7 - .1, s * 7 + .1, Y, 5.5, bk, -.4, 'lr', .33);
    solid(H, s * 7 - .15, s * 7 + .15, bk, -.4);
  }
  solid(H, -7, 7, bk - .25, bk);
  for (let i = 0; i < 14; i++) for (let j = 0; j < 7; j++) {
    const u = -7 + i, v = -.4 - j;
    m.mat(L.DEN1, W, F.SHINY);
    H.top(u, u + 1, Y + .004, v - 1, v, .25, .75, .5, 1);
    m.mat(L.DEN1, W, F.SIGN, 60);
    if (i % 2 === 0 && j % 2 === 0) H.q([u, 5.3, v - 2], [u + 2, 5.3, v - 2], [u + 2, 5.3, v], [u, 5.3, v], .5, .75, .75, 1);
  }
  for (const s of [-1, 1]) for (const v of [-3.2]) {
    m.mat(L.STONE, [150, 146, 142]);
    cyl(H, s * 3.4, v, Y, .3, Y + .22, .22, 12);
    m.mat(L.WHITE, [40, 26, 22], F.SHINY);
    cyl(H, s * 3.4, v, Y + .22, .15, 5.3, .15, 14, false);
    solid(H, s * 3.4 - .2, s * 3.4 + .2, v - .2, v + .2);
  }
  const DW = [92, 46, 30];
  const chair = (u, v, a) => {
    const C = new Frame(m, H.X(u, v), H.Z(u, v), H.fx * cos(a) + H.rx * sin(a), H.fz * cos(a) + H.rz * sin(a));
    m.mat(L.WOOD, [150, 74, 44], F.SHINY);
    C.box(-.22, .22, Y + .44, Y + .49, -.21, .21, 'fblrtu');
    for (const p of [-.19, .19]) for (const q of [-.18, .18]) C.box(p - .022, p + .022, Y, Y + (q < 0 ? .98 : .44), q - .022, q + .022, 'fblrt');
    C.box(-.2, .2, Y + .72, Y + .97, -.2, -.17, 'fblrtu');
  };
  const table = (u, v, r) => {
    m.mat(L.WOOD, DW, F.SHINY);
    cyl(H, u, v, Y, .34, Y + .1, .2, 12);
    cyl(H, u, v, Y + .1, .09, Y + .7, .12, 10, false);
    m.mat(L.MARBLE, W, F.SHINY);
    cyl(H, u, v, Y + .7, r, Y + .76, r, 24);
    solid(H, u - r * .7, u + r * .7, v - r * .7, v + r * .7);
    m.g = G.DETAIL;
    m.mat(L.CERAMIC, [60, 100, 176], F.SHINY);
    cyl(H, u, v, Y + .76, .05, Y + .95, .1, 12, false);
    cyl(H, u, v, Y + .95, .1, Y + 1.12, .05, 12, false);
    for (let i = 0; i < 9; i++) {
      m.mat(L.WHITE, R.pick([[236, 60, 70], [250, 190, 60], [255, 240, 240]]));
      ball(H, u + R.r(-.13, .13), Y + 1.24 + R.r(-.05, .1), v + R.r(-.13, .13), .055, 1, 6);
    }
    m.g = G.SOLID;
  };
  for (const s of [-1, 1]) {
    table(s * 5, -3, .62);
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2 + .6;
      chair(s * 5 + sin(a) * .95, -3 + cos(a) * .95, a + PI);
    }
  }
  // altar cabinet with mother-of-pearl, vases, clock, framed pictures
  m.mat(L.WOOD, [70, 32, 22], F.SHINY);
  H.box(-1.5, 1.5, Y, Y + 1.05, bk + .05, bk + .75, 'fblrt');
  solid(H, -1.5, 1.5, bk, bk + .8);
  m.mat(L.ORNATE, [190, 170, 150]);
  H.box(-1.4, 1.4, Y + .2, Y + .9, bk + .75, bk + .77, 'f', 1.6);
  m.g = G.DETAIL;
  for (const s of [-1, 1]) {
    m.mat(L.CERAMIC, [70, 112, 186], F.SHINY);
    cyl(H, s * 1.15, bk + .4, Y + 1.05, .1, Y + 1.4, .2, 14, false);
    cyl(H, s * 1.15, bk + .4, Y + 1.4, .2, Y + 1.7, .08, 14, false);
    cyl(H, s * 1.15, bk + .4, Y + 1.7, .08, Y + 1.8, .13, 14, false);
  }
  m.mat(L.METAL, [206, 160, 70], F.SHINY);
  cyl(H, 0, bk + .4, Y + 1.05, .16, Y + 1.3, .2, 12);
  for (const [u, y, w, h] of [[0, 3.4, 1.5, 1.1], [-2.2, 3, .8, 1.1], [2.2, 3, .8, 1.1], [-3.4, 3.2, .7, .5], [3.4, 3.2, .7, .5], [-5, 2.8, 1.1, .8], [5, 2.8, 1.1, .8], [-6.2, 3, .5, .8], [6.2, 3, .5, .8]]) {
    m.mat(L.WOOD, [96, 58, 34], F.SHINY);
    H.box(u - w / 2, u + w / 2, y - h / 2, y + h / 2, bk, bk + .05, 'flrtu');
    m.mat(L.WHITE, [240, 228, 200]);
    H.box(u - w / 2 + .05, u + w / 2 - .05, y - h / 2 + .05, y + h / 2 - .05, bk + .05, bk + .055, 'f');
    const q = R.i(2) * 256, k = min(1, w / h / 2); // a painting cut to the shape of its frame
    pic(H, L.DEN0, [q + 12 + 116 * (1 - k), 268, 232 * k, 104], u - w / 2 + .11, u + w / 2 - .11, y - h / 2 + .11, y + h / 2 - .11, bk + .06, 20);
  }
  // chandelier
  m.mat(L.METAL, [220, 214, 200], F.SHINY);
  tube(H, [[0, 5.3, -3.6], [0, 4.1, -3.6]], .02, 5);
  ball(H, 0, 4.1, -3.6, .1, 1.4, 8);
  for (let i = 0; i < 6; i++) {
    const a = i * PI / 3;
    m.mat(L.METAL, [220, 214, 200], F.SHINY);
    tube(H, [[0, 4.05, -3.6], [cos(a) * .3, 3.9, -3.6 + sin(a) * .3], [cos(a) * .5, 4.08, -3.6 + sin(a) * .5]], .018, 5);
    K.led(m, [255, 240, 210], 230);
    ball(H, cos(a) * .5, 4.2, -3.6 + sin(a) * .5, .11, 1, 10);
    m.sd = 6;
  }
  K.lamp(H.X(0, -3.4), 3.8, H.Z(0, -3.4), 10, [1, .8, .5]);
  // garden: stone tubs, orchids on racks, bougainvillea, a small pavilion
  m.g = G.DETAIL;
  for (const [u, v, r] of [[-3.4, 4.2, .5], [3.4, 4.2, .5], [-9.4, 6, .55], [9.4, 6, .55], [-3.2, 9.5, .45], [3.2, 9.5, .45], [-3.2, 13.5, .45], [3.2, 13.5, .45], [-3.2, 17.5, .45], [3.2, 17.5, .45]]) {
    m.mat(L.STONE, [186, 190, 194]);
    H.box(u - r * 1.5, u + r * 1.5, 0, .14, v - r * .8, v + r * .8, 'fblrt', .5);
    H.box(u - r * 1.8, u + r * 1.8, .14, .52, v - r, v + r, 'fblrt', .5);
    m.mat(L.HEDGE, [88, 146, 70]);
    ball(H, u - r * .6, .8, v, r * .75, .9, 9);
    ball(H, u + r * .6, .85, v, r * .7, 1, 9);
    const f = R.pick([[236, 40, 110], [255, 120, 170], [250, 80, 60]]);
    m.mat(L.WHITE, f);
    for (let i = 0; i < 26; i++) {
      const a = R.n() * 6.3, q = r * R.r(.5, 1.3);
      ball(H, u + cos(a) * q * 1.1, .85 + R.r(-.1, .42), v + sin(a) * q * .7, .06, .8, 5);
    }
    solid(H, u - r * 1.8, u + r * 1.8, v - r, v + r);
  }
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
    const u0 = s * 8.6, v0 = 11 + k * 5;
    if (s < 0 && !k) continue;
    m.mat(L.WOOD, [120, 90, 64]);
    for (const v of [v0 - 1.6, v0 + 1.6]) for (const u of [u0 - .9, u0 + .9]) cyl(H, u, v, 0, .04, 2.1, .04, 6, false);
    for (const u of [u0 - .9, u0, u0 + .9]) beam(H, [u, 2.05, v0 - 1.7], [u, 2.05, v0 + 1.7], .05, .05);
    for (let i = 0; i < 15; i++) {
      const u = u0 + (i % 3 - 1) * .9, v = v0 - 1.4 + (i / 3 | 0) * .7, y = 1.25 + R.r(-.15, .2);
      m.mat(L.WOOD, [150, 96, 60]);
      cyl(H, u, v, y, .09, y + .18, .13, 8);
      tube(H, [[u, y + .18, v], [u, 2.05, v]], .006, 3);
      m.mat(L.HEDGE, [110, 170, 80]);
      for (let j = 0; j < 4; j++) tube(H, [[u, y + .18, v], [u + cos(j * 1.6) * .14, y + .34, v + sin(j * 1.6) * .14], [u + cos(j * 1.6) * .28, y + .22, v + sin(j * 1.6) * .28]], t => .03 * (1 - t * .8), 4);
      const c = R.pick([[196, 70, 190], [255, 250, 255], [240, 120, 190], [250, 200, 60]]), a = R.n() * 6.3;
      m.mat(L.WHITE, c);
      for (let j = 0; j < 6; j++) ball(H, u + cos(a) * (.08 + j * .05), y + .5 + sin(j * .5) * .1, v + sin(a) * (.08 + j * .05), .038, .7, 5);
    }
    solid(H, u0 - 1, u0 + 1, v0 - 1.7, v0 + 1.7);
  }
  // pavilion
  m.g = G.SOLID;
  const pu = -8, pv = 11.5;
  m.mat(L.STONE, ST);
  H.box(pu - 2, pu + 2, 0, .25, pv - 2, pv + 2, 'fblrt', .5);
  floor(H, pu - 2, pu + 2, pv - 2, pv + 2, .25);
  m.mat(L.WHITE, [128, 44, 34], F.SHINY);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    cyl(H, pu + a * 1.6, pv + b * 1.6, .25, .11, 2.7, .1, 10, false);
    solid(H, pu + a * 1.6 - .13, pu + a * 1.6 + .13, pv + b * 1.6 - .13, pv + b * 1.6 + .13);
  }
  curl(H, pu - 1.7, pu + 1.7, 2.7, pv - 1.7, pv + 1.7, 1.2, [104, 146, 120], .55, [130, 170, 140], .3);
  m.g = G.DETAIL;
  m.mat(L.STONE, [196, 200, 204]);
  cyl(H, pu, pv, .25, .24, .85, .18, 12, false);
  cyl(H, pu, pv, .85, .55, .95, .55, 18);
  for (let i = 0; i < 4; i++) cyl(H, pu + cos(i * PI / 2 + .8) * .95, pv + sin(i * PI / 2 + .8) * .95, .25, .18, .68, .2, 10);
  solid(H, pu - .5, pu + .5, pv - .5, pv + .5);
  // gate: six posts, black wrought iron, curved low walls
  const gv = 21.6, post = (u, v, h, top) => {
    m.g = G.SOLID;
    m.mat(L.PLASTER, YL);
    H.box(u - .27, u + .27, .4, h, v - .27, v + .27, 'fblr', .5);
    m.mat(L.STONE, ST);
    H.box(u - .34, u + .34, 0, .42, v - .34, v + .34, 'fblrt', .5);
    m.mat(L.PLASTER, ED);
    H.box(u - .3, u + .3, h - .5, h - .42, v - .3, v + .3, 'fblrtu', .5);
    m.mat(L.STONE, [150, 144, 132]);
    H.box(u - .36, u + .36, h, h + .1, v - .36, v + .36, 'fblrtu', .5);
    H.box(u - .43, u + .43, h + .1, h + .2, v - .43, v + .43, 'fblrtu', .5);
    m.g = G.DETAIL;
    for (let i = 0; i < 3; i++) H.box(u - .28 + i * .07, u + .28 - i * .07, h + .2 + i * .09, h + .29 + i * .09, v - .28 + i * .07, v + .28 - i * .07, 'fblrt', .5);
    if (top === 1) {
      m.mat(L.WHITE, [250, 250, 244], F.SHINY);
      ball(H, u, h + .6, v, .14, 1, 12);
    } else if (top === 2) {
      cyl(H, u, v, h + .46, .08, h + .6, .2, 10, false);
      cyl(H, u, v, h + .6, .2, h + .76, .06, 10, false);
      ball(H, u, h + .84, v, .09, 1.5, 8);
    } else {
      m.mat(L.METAL, IR);
      cyl(H, u, v, h + .4, .07, h + .6, .05, 6);
      for (let i = 0; i < 6; i++) {
        const a = i * PI / 3, b = a + PI / 3;
        m.mat(L.METAL, IR);
        tube(H, [[u + cos(a) * .13, h + .6, v + sin(a) * .13], [u + cos(a) * .22, h + 1.1, v + sin(a) * .22]], .015, 4);
        K.led(m, [255, 230, 170], 200);
        H.q([u + cos(b) * .12, h + .62, v + sin(b) * .12], [u + cos(a) * .12, h + .62, v + sin(a) * .12], [u + cos(a) * .2, h + 1.08, v + sin(a) * .2], [u + cos(b) * .2, h + 1.08, v + sin(b) * .2], 0, 0, 1, 1);
        m.sd = 6;
      }
      m.mat(L.METAL, IR);
      cyl(H, u, v, h + 1.1, .27, h + 1.3, .03, 6, false);
      K.lamp(H.X(u, v), h + .9, H.Z(u, v), 10);
    }
    solid(H, u - .3, u + .3, v - .3, v + .3);
  };
  const iron = (a, b, h, arch) => { // leaf from a to b ([u, v]) with bars and curls
    const N = max(3, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / .16)), P = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], tp = t => h + arch(t);
    m.g = G.DETAIL;
    m.mat(L.METAL, IR);
    for (let i = 0; i <= N; i++) {
      const [u, v] = P(i / N), e = i % N ? .013 : .03;
      tube(H, [[u, .1, v], [u, tp(i / N), v]], e, 4);
    }
    for (const y of [.12, .85, 1.5]) beam(H, [a[0], y, a[1]], [b[0], y, b[1]], .03, .045);
    beam(H, [a[0], .16, a[1]], [b[0], .16, b[1]], .012, .68);
    const Q = [];
    for (let i = 0; i <= 12; i++) {
      const [u, v] = P(i / 12);
      Q.push([u, tp(i / 12), v]);
    }
    tube(H, Q, .028, 5);
    for (let i = 0; i < N; i += 2) {
      const [u, v] = P((i + .9) / N);
      if (abs(a[1] - b[1]) < .05) {
        scroll(H, u, 1.18, v, .12, i & 2 ? 1 : -1, .012);
        scroll(H, u, tp((i + .9) / N) - .24, v, .1, i & 2 ? -1 : 1, .012);
      }
    }
  };
  for (const s of [-1, 1]) {
    post(s * 1.65, gv, 3.1, 1);
    post(s * 3.3, gv, 3.1, 2);
    post(s * 6.6, gv + .75, 2.5, 3);
    iron([s * 1.95, gv], [s * 3, gv], 2.35, t => .2 * sin(t * PI));
    solid(H, min(s * 1.95, s * 3), max(s * 1.95, s * 3), gv - .05, gv + .05);
    iron([s * 1.4, gv - .05], [s * 1.55, gv - 1.35], 2.5, t => .55 * (1 - t));
    solid(H, s * 1.5 - .08, s * 1.5 + .08, gv - 1.35, gv);
    // curved wall between the posts
    const C = t => [s * lerp(3.55, 6.35, t), gv - .55 * sin(t * PI) * .9 + .75 * t * t];
    for (let i = 0; i < 10; i++) {
      const a = C(i / 10), b = C((i + 1) / 10);
      m.g = G.SOLID;
      m.mat(L.PLASTER, YL);
      beam(H, [a[0], 0, a[1]], [b[0], 0, b[1]], .3, .95);
      m.mat(L.STONE, ST);
      beam(H, [a[0], .95, a[1]], [b[0], .95, b[1]], .4, .1);
      m.mat(L.STONE, [70, 68, 66]);
      beam(H, [a[0], .34, a[1]], [b[0], .34, b[1]], .33, .34);
      m.g = G.DETAIL;
      m.mat(L.METAL, IR);
      beam(H, [a[0], 1.15, a[1]], [b[0], 1.15, b[1]], .03, .035);
      beam(H, [a[0], 1.95, a[1]], [b[0], 1.95, b[1]], .03, .035);
      for (const f of [.25, .75]) {
        const u = lerp(a[0], b[0], f), v = lerp(a[1], b[1], f);
        tube(H, [[u, 1.02, v], [u, 2.15, v]], .012, 4);
        cyl(H, u, v, 2.15, .03, 2.3, .002, 4, false);
      }
      solid(H, min(a[0], b[0]), max(a[0], b[0]), min(a[1], b[1]) - .15, max(a[1], b[1]) + .15);
    }
    // plain wall to the neighbours
    m.g = G.SOLID;
    m.mat(L.PLASTER, YL);
    H.box(min(s * 6.85, s * 12.6), max(s * 6.85, s * 12.6), 0, 1.9, gv + .65, gv + .85, 'fblr', .33);
    m.mat(L.STONE, ST);
    H.box(min(s * 6.85, s * 12.6), max(s * 6.85, s * 12.6), 1.9, 2, gv + .58, gv + .92, 'fblrtu', .5);
    solid(H, min(s * 6.85, s * 12.6), max(s * 6.85, s * 12.6), gv + .62, gv + .88);
    m.mat(L.HEDGE, [90, 150, 70]);
    for (let i = 0; i < 9; i++) ball(H, s * (7.2 + i * .65), 1.9 + R.r(0, .25), gv + .3, R.r(.4, .6), .8, 8);
    m.mat(L.WHITE, [230, 40, 100]);
    for (let i = 0; i < 60; i++) ball(H, s * R.r(7, 12.6), 1.9 + R.r(-.1, .65), gv + .3 + R.r(.1, .5), .065, .8, 5);
  }
  // crest over the main gate
  m.g = G.DETAIL;
  m.mat(L.METAL, IR);
  tube(H, Array.from({ length: 13 }, (_, i) => [lerp(-1.38, 1.38, i / 12), 3 + sin(i / 12 * PI) * .42, gv]), .03, 5);
  for (const s of [-1, 1]) for (const [u, y, r] of [[.3, 3.6, .2], [.75, 3.42, .15], [1.1, 3.2, .11]]) scroll(H, s * u, y, gv, r, s, .016);
  ball(H, 0, 3.75, gv, .13, 1.4, 10);
  tube(H, [[0, 3.9, gv], [0, 4.35, gv]], t => .03 * (1 - t), 5);
  K.lamp(H.X(0, 5), 3, H.Z(0, 5), 14);
  return K.fin(m, 'binhthuy', 1800);
}
const baluster = (H, u, y, v, h, col) => {
  H.m.mat(L.PLASTER, col);
  const P = [[.07, 0], [.07, .1], [.045, .14], [.09, .36], [.075, .5], [.035, .8], [.07, .88], [.07, 1]];
  for (let i = 1; i < P.length; i++) cyl(H, u, v, y + P[i - 1][1] * h, P[i - 1][0], y + P[i][1] * h, P[i][0], 7, false);
};
// round tile end showing at the eave
const cyl2 = (H, u, y, v, r) => {
  const P = i => [u + cos(i * PI / 4) * r, y + sin(i * PI / 4) * r * .8, v];
  for (let i = 0; i < 4; i++) H.q([u, y, v], P(i), P(i + 1), P(i + 1), 0, 0, .1, .1);
};

// ground that belongs to these places: no wild trees or street props. [x, z, facing x, z, u0, u1, v0, v1]
export const PLOTS = [
  [50.1, -57.4, .891, .454, -7.6, 7.6, -17, 2.2],
  [-334.6, 722, .465, .885, -13.4, 13.4, -26, 17],
  [-438, -11.5, .68, .734, -9.9, 9.9, -44, .8],
  [-416.5, 28.4, -.656, -.755, -9.4, 9.6, -15, 3.2],
  [-4213.1, -3715.1, .688, .725, -12.9, 12.9, -15, 22.6],
  [11, 223.4, .1245, -.9922, -18.5, 12, -28.8, 28.8]
];
export function famous(kit) {
  K = kit;
  FL = [];
  const list = [market(), chuaOng(), khmer(), cathedral(), buddhist(), binhThuy()];
  return { list, floors: FL };
}
