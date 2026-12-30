// Generates Mekong-delta town houses, blocks, halls, civic buildings and small huts.
import { L, NSIGN, NVS, NBIG } from './layers.js';
import { F, G, Frame } from './mesh.js';
import { Rng, clamp } from './util.js';
import { triangulate, area } from './poly.js';
import { at, nearRoad } from './ground.js';
import { style } from './streets.js';
import { SIGNCAT } from './textures.js';
const W = [255, 255, 255];
const WALL = [
  [240, 230, 204],
  [244, 224, 164],
  [232, 192, 118],
  [206, 223, 190],
  [186, 218, 208],
  [190, 214, 232],
  [238, 204, 196],
  [234, 178, 152],
  [216, 206, 228],
  [246, 244, 238],
  [246, 244, 238],
  [250, 246, 236],
  [226, 226, 222],
  [212, 214, 212],
  [250, 236, 206],
  [222, 236, 224],
  [238, 214, 176],
  [205, 142, 116],
  [152, 190, 196]
];
const TRIM = [[250, 248, 242], [250, 248, 242], [238, 226, 200], [214, 208, 196], [176, 120, 92], [120, 104, 92], [96, 120, 124]];
const TINC = [[150, 84, 66], [168, 104, 78], [92, 120, 150], [120, 148, 158], [156, 160, 158], [176, 178, 174], [106, 132, 108], [186, 150, 124], [134, 70, 60]];
const CLOTH = [[196, 58, 48], [38, 108, 168], [44, 132, 92], [226, 150, 44], [150, 44, 60], [60, 70, 120], [236, 226, 206]];
const RAILC = [[70, 74, 78], [232, 230, 224], [150, 124, 86], [92, 60, 48], [186, 190, 192]];
const mul = (c, k) => c.map(v => clamp(Math.round(v * k), 0, 255));

export const LIGHTS = [];
let ZH = {};
const SK = [];
for (let k = 0; k < 64; k++) SK[((k >> 2) * 4 + (k & 3) * 17) % 64] = k;
const STRIPE = [[62, 118, 190], [70, 130, 200], [230, 236, 240], [60, 140, 110]];
const GLOW = [[255, 206, 150], [255, 206, 150], [255, 232, 205], [214, 232, 255], [255, 150, 190], [170, 240, 220], [255, 180, 110]];
const layerWin = [L.WINA, L.WINB, L.WINB, L.WINA];
export function sign(H, R, u0, u1, y0, v, lamp, big, k = R.i(NSIGN * 4)) {
  const m = H.m, ly = L.SIGN0 + (k >> 2), r = k & 3, w = u1 - u0, h = clamp(w / 4.1, .55, big || 1.25), dp = .16;
  m.g = G.DETAIL;
  m.mat(L.METAL, [70, 70, 74]);
  H.box(u0, u1, y0, y0 + h, v, v + dp, 'lrtu', .5);
  m.mat(ly, W, F.SIGN, lamp ? 255 : 120);
  H.front(u0, u1, y0, y0 + h, v + dp, .002, (3 - r) / 4 + .002, .998, (4 - r) / 4 - .002);
  return h;
}
function vsign(H, R, u, y0, h, v, out) {
  const m = H.m, k = R.i(NVS * 4), ly = L.VSIGN0 + (k >> 2), c = k & 3, w = h / 4;
  m.g = G.DETAIL;
  const S = H;
  m.mat(L.METAL, [80, 80, 84]);
  S.box(u - .07, u + .07, y0, y0 + h, v + .12, v + .12 + w, 'fbtu', .5);
  m.mat(ly, W, F.SIGN, 230);
  S.right(u + .07, y0, y0 + h, v + .12, v + .12 + w, c / 4 + .002, .002, (c + 1) / 4 - .002, .998);
  S.left(u - .07, y0, y0 + h, v + .12, v + .12 + w, c / 4 + .002, .002, (c + 1) / 4 - .002, .998);
}
function rail(H, u0, u1, y, v0, v1, kind, col) {
  const m = H.m, h = 1;
  if (kind === 4) {
    m.g = G.DETAIL;
    m.mat(L.PLASTER, col);
    H.box(u0, u1, y, y + .85, v1 - .1, v1, 'fbt', .33);
    H.box(u0, u0 + .1, y, y + .85, v0, v1 - .1, 'lrt', .33);
    H.box(u1 - .1, u1, y, y + .85, v0, v1 - .1, 'lrt', .33);
    return;
  }
  const ly = [L.RAILA, L.RAILB, L.BALUST, L.RAILC][kind], s = 1 / 1.3;
  m.g = G.CUT;
  m.mat(ly, col);
  H.front(u0, u1, y, y + h, v1 - .03, 0, 0, (u1 - u0) * s, 1);
  H.back(u0, u1, y, y + h, v1 - .03, 0, 0, (u1 - u0) * s, 1);
  for (const u of [u0 + .03, u1 - .03]) {
    H.right(u, y, y + h, v0, v1 - .03, 0, 0, (v1 - v0) * s, 1);
    H.left(u, y, y + h, v0, v1 - .03, 0, 0, (v1 - v0) * s, 1);
  }
}
function tank(H, u, v, y, R) {
  const m = H.m;
  m.g = G.DETAIL;
  m.mat(L.METAL, [120, 120, 124]);
  for (const [a, b] of [[-.35, -.35], [.35, -.35], [.35, .35], [-.35, .35]])
    H.box(u + a - .04, u + a + .04, y, y + .8, v + b - .04, v + b + .04, 'fblr');
  m.mat(L.TANK, R.chance(.75) ? [226, 232, 238] : [70, 120, 190], F.SHINY);
  const x = H.X(u, v), z = H.Z(u, v);
  m.cyl(x, H.y + y + .8, z, .52, H.y + y + 2.1, .52, 10, false);
  m.cyl(x, H.y + y + 2.1, z, .52, H.y + y + 2.32, .16, 10, true);
}
function plants(H, u0, u1, y, v, R) {
  const m = H.m;
  m.g = G.CUT;
  const n = Math.max(1, Math.round((u1 - u0) / .7));
  for (let i = 0; i < n; i++) {
    if (R.chance(.35)) continue;
    const u = u0 + (i + .5) * (u1 - u0) / n, s = R.r(.3, .55);
    m.mat(R.chance(.3) ? L.FLOWER : L.TUFT, R.pick([[170, 200, 120], [140, 180, 100], [200, 210, 140]]), F.SWAY);
    H.front(u - s, u + s, y, y + s * 1.7, v);
    H.back(u - s, u + s, y, y + s * 1.7, v);
  }
}
function ac(H, u, y, v) {
  const m = H.m;
  m.g = G.DETAIL;
  m.mat(L.AC, W);
  H.front(u - .42, u + .42, y, y + .58, v + .34);
  m.mat(L.METAL, [226, 226, 222]);
  H.box(u - .42, u + .42, y, y + .58, v, v + .34, 'lrtu');
}
export function awning(H, R, u0, u1, y, v, dep, kind) {
  const m = H.m, d = .32 + dep * .1;
  m.g = G.SOLID;
  if (kind) { m.mat(L.TIN, R.pick(TINC)); } else m.mat(L.AWNING, R.pick(ZH.ac ? STRIPE : CLOTH));
  const k = (u1 - u0) / (kind ? 2 : 1.6);
  H.q([u0, y - d, v + dep], [u1, y - d, v + dep], [u1, y, v], [u0, y, v], 0, 0, k, 1);
  m.g = G.DETAIL;
  H.q([u1, y - d - .02, v + dep], [u0, y - d - .02, v + dep], [u0, y - .02, v], [u1, y - .02, v], 0, 0, k, 1, 150, 150);
  if (!kind) {
    H.front(u0, u1, y - d - .24, y - d, v + dep, 0, 0, k, .2);
    H.back(u0, u1, y - d - .24, y - d, v + dep, 0, 0, k, .2);
  } else if (dep > 1.9) {
    m.mat(L.METAL, [140, 140, 140]);
    for (const u of [u0 + .08, u1 - .08])
      H.box(u - .035, u + .035, 0, y - d, v + dep - .12, v + dep - .05, 'fblr');
  }
}
// gable roof; ridge runs front-to-back (dir 0) or along the street (dir 1)
export function gable(H, u0, u1, y, v0, v1, rise, dir, ly, col, ov = .4, wall) {
  const m = H.m;
  m.g = G.SOLID;
  const cu = (u0 + u1) / 2,
    cv = (v0 + v1) / 2,
    a = u0 - ov,
    b = u1 + ov,
    c = v0 - ov,
    d = v1 + ov,
    k = ly === L.TILE ? .5 : .5;
  if (wall) {
    m.mat(L.PLASTER, wall);
    const T = (A, B, C) => {
      const p = [A, B, C].map(q => [H.X(q[0], q[2]), q[1] + H.y, H.Z(q[0], q[2])]);
      const e = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]],
        f = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
      let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const l = Math.hypot(...n) || 1;
      n = n.map(q => q / l);
      const ix = p.map((q, i) => m.v(q[0], q[1], q[2], ...n, [0, (dir ? v1 - v0 : u1 - u0) / 3, (dir ? v1 - v0 : u1 - u0) / 6][i], [0, 0, rise / 3][i]));
      m.tri(...ix);
    };
    if (dir) {
      T([u1, y, v1], [u1, y, v0], [u1, y + rise, cv]);
      T([u0, y, v0], [u0, y, v1], [u0, y + rise, cv]);
    } else {
      T([u0, y, v1], [u1, y, v1], [cu, y + rise, v1]);
      T([u1, y, v0], [u0, y, v0], [cu, y + rise, v0]);
    }
  }
  m.mat(ly, col);
  const sl = dir ? rise / (cv - v0) : rise / (cu - u0), e = y - ov * sl, r = y + rise + .04;
  if (dir) {
    const w = (b - a) * k, h = Math.hypot(cv - c, r - e) * k;
    H.q([a, e, d], [b, e, d], [b, r, cv], [a, r, cv], 0, 0, w, h);
    H.q([b, e, c], [a, e, c], [a, r, cv], [b, r, cv], 0, 0, w, h);
    H.q([b, e - .05, d], [a, e - .05, d], [a, r - .05, cv], [b, r - .05, cv], 0, 0, w, h, 120, 120);
    H.q([a, e - .05, c], [b, e - .05, c], [b, r - .05, cv], [a, r - .05, cv], 0, 0, w, h, 120, 120);
  } else {
    const w = (d - c) * k, h = Math.hypot(cu - a, r - e) * k;
    H.q([b, e, d], [b, e, c], [cu, r, c], [cu, r, d], 0, 0, w, h);
    H.q([a, e, c], [a, e, d], [cu, r, d], [cu, r, c], 0, 0, w, h);
    H.q([b, e - .05, c], [b, e - .05, d], [cu, r - .05, d], [cu, r - .05, c], 0, 0, w, h, 120, 120);
    H.q([a, e - .05, d], [a, e - .05, c], [cu, r - .05, c], [cu, r - .05, d], 0, 0, w, h, 120, 120);
  }
}
export function hip(H, u0, u1, y, v0, v1, rise, ly, col, ov = .6, curve = 0) {
  const m = H.m;
  m.g = G.SOLID;
  m.mat(ly, col);
  const a = u0 - ov,
    b = u1 + ov,
    c = v0 - ov,
    d = v1 + ov,
    w = b - a,
    h = d - c,
    long = w > h,
    q = Math.min(w, h) / 2,
    r0 = long ? a + q : (a + b) / 2,
    r1 = long ? b - q : (a + b) / 2,
    s0 = long ? (c + d) / 2 : c + q,
    s1 = long ? (c + d) / 2 : d - q,
    t = y + rise,
    k = .5,
    L1 = Math.hypot(q, rise) * k;
  H.q([a, y, d], [b, y, d], [r1, t, s1], [r0, t, s1], 0, 0, w * k, L1);
  H.q([b, y, c], [a, y, c], [r0, t, s0], [r1, t, s0], 0, 0, w * k, L1);
  H.q([b, y, d], [b, y, c], [r1, t, s0], [r1, t, s1], 0, 0, h * k, L1);
  H.q([a, y, c], [a, y, d], [r0, t, s1], [r0, t, s0], 0, 0, h * k, L1);
  m.g = G.DETAIL;
  m.mat(L.WOOD, [150, 120, 96]);
  H.under(a, b, y - .02, c, d, 130);
}

const FLOOR = [L.FLOORA, L.FLOORB, L.FLOORC];
function shopFront(H, R, hw, g0, ty, col, trim, near, lod) { // ground floor facing the street
  const m = H.m, oh = Math.min(g0 - .55, R.r(2.9, 3.25)), pw = .2, night = R.chance(ty === 0 ? .78 : .35), n = R.n();
  const sk = ZH.sg && R.chance(.68) ? SK[R.pick(ZH.sg)] : R.i(NSIGN * 4),
    cat = SIGNCAT[((sk >> 2) * 4 + (sk & 3) * 17) % 64];
  let kind = ty === 0 ? (n < .62 ? 0 : n < .8 ? 1 : 2) : n < .5 ? 3 : n < .75 ? 1 : 4; // 0 open shop 1 shutter 2 glass 3 folding gate 4 wooden doors
  if (!near && kind === 0) kind = 3;
  m.g = G.SOLID;
  m.mat(L.PLASTER, col);
  H.front(-hw, hw, oh, g0, 0, 0, 0, hw * .66, (g0 - oh) / 3);
  H.front(-hw, -hw + pw, -.3, oh, 0, 0, 0, .1, 1, 150, 250);
  H.front(hw - pw, hw, -.3, oh, 0, 0, 0, .1, 1, 150, 250);
  const a = -hw + pw, b = hw - pw, dp = kind === 0 ? 2.4 : kind === 2 ? .5 : .28;
  m.g = G.DETAIL;
  const inner = kind === 0 ? [236, 230, 214] : col;
  m.mat(L.PLASTER, inner, kind === 0 ? F.LIT | F.SIGN : 0, kind === 0 && night ? 90 : 0);
  if (kind === 0 && cat !== 3) m.ly = L.GOODS;
  H.right(a, 0, oh, -dp, 0, 0, 0, dp / 2.4, 1, 190, 235);
  H.left(b, 0, oh, -dp, 0, 0, 0, dp / 2.4, 1, 190, 235);
  m.ly = L.PLASTER;
  H.under(a, b, oh, -dp, 0, 170);
  m.mat(L.PAVE, [206, 200, 192], kind === 0 ? F.SIGN : 0, kind === 0 && night ? 40 : 0);
  H.top(a, b, .12, -dp, .02, 0, 0, (b - a) / 2, dp / 2, 200);
  m.mat(L.CONCRETE, [200, 196, 188]);
  H.front(-hw, hw, -.1, .12, .02, 0, 0, hw, .05, 150, 200);
  const w = b - a;
  if (kind === 0) {
    m.mat(L.SHOP1 + cat - 1, W, F.SIGN, night ? 210 : 24);
    H.front(a, b, .12, oh, -dp, 0, 0, Math.max(1, Math.round(w / 4.4)), 1);
  } else if (kind === 1) {
    m.mat(L.SHUTTER, R.pick([[196, 200, 202], [120, 150, 176], [206, 196, 172], [140, 156, 140]]));
    H.front(a, b, .12, oh, -dp, 0, 0, w / 3, 1, 170, 235);
  } else if (kind === 2) {
    m.mat(L.GLASSDOOR, W, F.LIT | F.SHINY, night ? 220 : 0);
    H.front(a, b, .12, oh, -dp, 0, 0, Math.max(1, Math.round(w / 3.6)), 1);
  } else if (kind === 3) {
    m.mat(L.GATE, R.pick([[120, 140, 150], [96, 116, 120], [170, 176, 178], [90, 120, 104]]));
    H.front(a, b, .12, oh, -dp, 0, 0, w / 2.6, 1, 180, 235);
  } else {
    m.mat(L.DOORB, R.pick([[150, 96, 62], [120, 78, 54], [96, 128, 120]]));
    H.front(a, b, .12, oh, -dp, 0, 0, Math.max(1, Math.round(w / 3.4)), 1, 180, 235);
  }
  let sh = 0;
  if (night && !lod) {
    const g = ty === 0 ? R.pick(GLOW) : GLOW[0], k = ty === 0 ? 1 : .35;
    LIGHTS.push(H.X(0, 1.7), 2.7, H.Z(0, 1.7), g[0] / 255 * k, g[1] / 255 * k, g[2] / 255 * k, 5 + hw, 1);
  }
  if (ty === 0 && near) {
    sh = sign(H, R, -hw + .06, hw - .06, oh + .04, .02, night, 0, sk);
    if (R.chance(ZH.aw ?? .66))
      awning(H, R, -hw + .05, hw - .05, oh + .02, .03, R.r(1.3, 2.3) + (ZH.ac ? .5 : 0), R.chance(ZH.ac ? .1 : .4));
  } else if (R.chance(.45)) awning(H, R, -hw + .05, hw - .05, oh + .1, .02, R.r(.9, 1.6), 1);
  return oh + sh;
}
// the long wall of a corner house that looks onto a side street
function sideFace(H, sgn, hw, d, g0, fh, fl, R, col, trim, ty, win, tint, rc) {
  const m = H.m,
    S = new Frame(m, H.X(sgn * hw, -d / 2), H.Z(sgn * hw, -d / 2), H.rx * sgn, H.rz * sgn),
    D = d / 2,
    n = Math.max(1, Math.floor(d / 3.1)),
    w = d / n;
  S.y = H.y;
  m.g = G.DETAIL;
  const shop = ty === 0 && R.chance(.7), board = fl > 2 && R.chance(.42) ? 1 + R.i(Math.max(1, n - 1)) : -1;
  if (shop) {
    const e = Math.min(d * .5, 5.5), a = sgn > 0 ? -D : D - e, b = a + e;
    m.mat(R.chance(.5) ? L.SHUTTER : L.GLASSDOOR, R.pick([[196, 200, 202], [150, 170, 186]]), F.LIT | F.SHINY);
    S.front(a + .25, b - .25, .1, 2.9, .03, 0, 0, Math.max(1, Math.round(e / 3)), 1, 190, 240);
    sign(S, R, a + .1, b - .1, 3.0, .02, true);
    if (R.chance(.6)) awning(S, R, a + .1, b - .1, 2.96, .03, 1.2, R.chance(.4));
  }
  for (let k = 0; k < fl; k++) {
    const y = k ? g0 + (k - 1) * fh : 0, last = k === fl - 1;
    m.g = G.DETAIL;
    for (let i = 0; i < n; i++) {
      const u = -D + (i + .5) * w;
      if (k === 0) {
        if (shop && (sgn > 0 ? i < n * .55 : i > n * .45)) continue;
        if (R.chance(.3)) {
          m.mat(L.DOORB, R.pick([[150, 96, 62], [110, 130, 136]]));
          S.front(u - .5, u + .5, .05, 2.2, .03, 0, 0, .5, 1);
          continue;
        }
      }
      if (board === i && k >= 1 && k <= 2) {
        if (k === 1) {
          const q = R.i(NBIG * 2), bw = Math.min(w * 1.7, 5.4), bh = bw / 2;
          m.mat(L.METAL, [90, 90, 94]);
          S.box(u - bw / 2, u + bw / 2, y + .5, y + .5 + bh, .02, .18, 'lrtu');
          m.mat(L.BIG0 + (q >> 1), W, F.SIGN, 150);
          S.front(u - bw / 2, u + bw / 2, y + .5, y + .5 + bh, .18, .002, (q & 1) / 2 + .002, .998, (q & 1) / 2 + .498);
        }
        continue;
      }
      if (R.chance(.16)) continue;
      const ww = Math.min(1.35, w * .5), y0 = y + (k ? .95 : 1.05);
      m.mat(win, tint, F.LIT);
      S.front(u - ww / 2, u + ww / 2, y0, y0 + 1.45, .03, i + k * 7, k + 20, i + k * 7 + 1, k + 21);
      m.mat(L.PLASTER, trim);
      S.box(u - ww / 2 - .08, u + ww / 2 + .08, y0 - .1, y0, 0, .12, 'fltru', .3);
      S.box(u - ww / 2 - .14, u + ww / 2 + .14, y0 + 1.52, y0 + 1.6, 0, .45, 'fltru', .3, 200, 240);
      if (R.chance(.2) && !(board >= 0 && k <= 2 && Math.abs(i - board) < 2)) ac(S, u + (R.chance(.5) ? 1 : -1) * (ww / 2 + .5), y0 + .2, .03);
    }
    if (k) {
      m.mat(L.PLASTER, trim);
      S.box(-D, D, y - .1, y + .06, 0, .07, 'ftu', .33);
    }
  }
}
// old shophouse front: a row of round arches with balusters and pilasters
function arcade(H, hw, y, fh, trim) {
  const m = H.m,
    n = Math.max(2, Math.round(hw * 2 / 2.1)),
    bw = hw * 2 / n,
    r = bw * .34,
    ys = y + fh - r - .55,
    W2 = [252, 250, 244];
  m.g = G.DETAIL;
  for (let i = 0; i < n; i++) {
    const c = -hw + (i + .5) * bw;
    m.mat(L.WINC, [196, 176, 140], F.LIT);
    H.front(c - r, c + r, y + .05, ys, .02, 0, 0, 1, .8);
    m.mat(L.WHITE, [88, 74, 58]);
    const O = m.v(H.X(c, .02), H.y + ys, H.Z(c, .02), H.fx, 0, H.fz, .5, .5, 190);
    let p = -1;
    for (let k = 0; k <= 12; k++) {
      const t = k / 12 * Math.PI,
        v = m.v(H.X(c + Math.cos(t) * r, .02), H.y + ys + Math.sin(t) * r, H.Z(c + Math.cos(t) * r, .02), H.fx, 0, H.fz, .5, .5, 230);
      if (k) m.tri(O, p, v);
      p = v;
    }
    m.mat(L.WHITE, W2);
    let q = null;
    for (let k = 0; k <= 12; k++) {
      const t = k / 12 * Math.PI,
        a = [c + Math.cos(t) * r, ys + Math.sin(t) * r],
        b = [c + Math.cos(t) * (r + .14), ys + Math.sin(t) * (r + .14)];
      if (q) {
        H.q([q[1][0], q[1][1], .09], [b[0], b[1], .09], [a[0], a[1], .09], [q[0][0], q[0][1], .09], 0, 0, 1, 1, 235, 235);
        H.q([q[0][0], q[0][1], .09], [a[0], a[1], .09], [a[0], a[1], .02], [q[0][0], q[0][1], .02], 0, 0, 1, 1, 170, 170);
      }
      q = [a, b];
    }
    for (const s of [1, -1])
      H.box(c + s * (r + .07) - .07, c + s * (r + .07) + .07, y + .05, ys, .02, .09, 'flr');
    m.mat(L.PLASTER, W2);
    H.box(c - r - .1, c + r + .1, y + .02, y + .1, .02, .34, 'fltr', .3);
    rail(H, c - r - .05, c + r + .05, y + .1, .1, .3, 2, W2);
  }
  m.g = G.SOLID;
  m.mat(L.PLASTER, W2);
  for (let i = 0; i <= n; i++) {
    const u = Math.min(hw - .1, Math.max(-hw + .1, -hw + i * bw));
    H.box(u - .1, u + .1, y, y + fh - .2, 0, .13, 'flr', .3);
  }
  H.box(-hw, hw, y + fh - .24, y + fh - .02, 0, .24, 'fltru', .4);
  H.box(-hw, hw, y - .1, y + .02, 0, .36, 'fltru', .4);
}
function tube(H, w, d, fl, R, ty, fc, near, lod, old, sides = 0) {
  const m = H.m,
    hw = w / 2,
    g0 = ty === 0 ? R.r(3.9, 4.5) : R.r(3.4, 3.9),
    fh = R.r(3.2, 3.5),
    top = g0 + (fl - 1) * fh,
    q = R.n(),
    st = ZH.st ? R.pick(ZH.st) : old && q < .3 ? 3 : q < .36 ? 0 : q < .74 ? 1 : q < .9 ? 2 : 4,
    arc = ZH.arc && fl > 1 && R.chance(ZH.arc),
    col = ZH.pal && (arc || R.chance(.7)) ? R.pick(ZH.pal) : st === 3 ? R.pick([[240, 212, 140], [236, 220, 178], [226, 196, 130], [238, 228, 204]]) : st === 0 ? R.pick([[246, 244, 238], [226, 226, 222], [212, 214, 212], [250, 246, 236], [206, 200, 190]]) : R.pick(WALL),
    trim = R.pick(TRIM),
    side = R.chance(.45) ? [198, 192, 182] : mul(col, .93),
    sl = R.chance(.5) ? L.CEMENT : L.PLASTER;
  m.sd = R.i(255);
  if (lod) {
    m.g = G.SOLID;
    m.mat(sl, side);
    H.right(hw, -.3, top, -d, 0, 0, 0, d / 3, top / 3, 170, 255);
    H.left(-hw, -.3, top, -d, 0, 0, 0, d / 3, top / 3, 170, 255);
    m.mat(FLOOR[0], mul(col, .95), F.LIT);
    H.back(-hw, hw, -.3, top, -d, 0, 0, 1, fl);
    if (ty === 0)
      m.mat(R.pick([L.SHOP1, L.SHOP2, L.SHUTTER, L.GLASSDOOR, L.SHOP3]), W, F.SIGN, 120);
    else m.mat(R.pick([L.GATE, L.SHUTTER, L.DOORB]), [170, 170, 168]);
    H.front(-hw, hw, 0, 3, 0, 0, 0, 1, 1, 170, 240);
    if (near && ty === 0) {
      const k = R.i(NSIGN * 4);
      m.mat(L.SIGN0 + (k >> 2), W, F.SIGN, 200);
      H.front(-hw, hw, 3, g0, 0, 0, (3 - (k & 3)) / 4, 1, (4 - (k & 3)) / 4);
      m.mat(L.TIN, R.pick(TINC));
      H.q([-hw, 2.6, 1.5], [hw, 2.6, 1.5], [hw, 3.05, 0], [-hw, 3.05, 0], 0, 0, 2, 1);
    } else {
      m.mat(L.PLASTER, col);
      H.front(-hw, hw, 3, g0, 0, 0, 0, 1, .3);
    }
    if (fl > 1) {
      m.mat(st === 0 ? FLOOR[2] : FLOOR[R.i(2)], col, F.LIT);
      H.front(-hw, hw, g0, top, 0, 0, 0, 1, fl - 1);
      if (st < 3) {
        m.mat(L.PLASTER, trim);
        for (let k = 1; k < fl; k++) {
          const y = g0 + (k - 1) * fh;
          H.box(-hw, hw, y - .1, y + .75, 0, .85, 'fut', .3);
        }
      }
    }
    m.mat(L.PLASTER, trim);
    H.box(-hw, hw, top, top + .8, -.2, .02, 'fbt', .3);
    if (R.chance(.5)) {
      m.mat(L.TIN, R.pick(TINC));
      H.q([-hw, top + .9, -.3], [hw, top + .9, -.3], [hw, top + 1.9, -d], [-hw, top + 1.9, -d], 0, 0, w / 2, d / 2);
    } else {
      m.mat(L.CEMENT, [186, 182, 174]);
      H.top(-hw, hw, top + .05, -d, 0, 0, 0, w / 3, d / 3);
      m.mat(L.PLASTER, side);
      H.box(-hw + .3, hw * .3, top, top + 2.5, -d + .4, -d + 4, 'fblrt', .3);
    }
    return top;
  }
  {
    const Q = new Rng(m.sd * 7 + 1);
    for (const s of [1, -1]) {
      m.g = G.DETAIL;
      if (Q.chance(.6)) {
        const v = -Q.r(2.4, Math.max(2.6, d * .7));
        m.mat(L.WHITE, [168, 170, 170]);
        H.box(s > 0 ? hw : -hw - .1, s > 0 ? hw + .1 : -hw, 0, top + .2, v, v + .1, s > 0 ? 'fbr' : 'fbl');
      }
      if (d > 6 && Q.chance(.62)) {
        m.g = G.CUT;
        const i = Q.i(4), v = -Q.r(.9, 1.6), w2 = Q.r(2, 2.8), y = Q.r(1.2, 1.9), u0 = (i & 1) / 2, v1 = i < 2 ? .5 : .375;
        m.mat(L.STREET, W);
        s > 0 ? H.right(hw + .012, y, y + w2 / 4, v - w2, v, u0, v1 - .125, u0 + .5, v1) : H.left(-hw - .012, y, y + w2 / 4, v - w2, v, u0, v1 - .125, u0 + .5, v1);
      }
      if (Q.chance(.7)) {
        m.g = G.DETAIL;
        m.mat(L.CEMENT, [150, 146, 134]);
        s > 0 ? H.right(hw + .006, -.1, Q.r(.35, .8), -d, 0, 0, 0, d / 3, .2, 170, 220) : H.left(-hw - .006, -.1, Q.r(.35, .8), -d, 0, 0, 0, d / 3, .2, 170, 220);
      }
    }
  }
  m.g = G.SOLID;
  m.mat(sl, side);
  const nx = Math.max(1, Math.round(d / 3));
  H.right(hw, -.3, top + .3, -d, 0, 0, 0, d / 3, top / 3, 160, 255);
  H.left(-hw, -.3, top + .3, -d, 0, 0, 0, d / 3, top / 3, 160, 255);
  m.mat(L.FLOORA, mul(col, .93), F.LIT);
  H.back(-hw, hw, -.3, top, -d, 0, 0, Math.max(1, Math.round(w / 4.4)), fl, 180, 255);
  const sg = shopFront(H, R, hw, g0, ty, col, trim, near, lod),
    rk = st === 0 ? (R.chance(.5) ? 3 : 0) : st === 3 ? 2 : R.pick([0, 1, 1, 2, 4]),
    rc = rk === 2 || rk === 4 ? trim : R.pick(RAILC),
    bal = st === 4 ? 0 : R.r(.85, 1.35),
    covered = ty === 0 && near && fl >= 2 && R.chance(.13),
    win = R.pick(layerWin),
    tint = R.pick([W, [236, 226, 206], [214, 228, 232]]);
  for (let k = 1; k < fl; k++) {
    const y = g0 + (k - 1) * fh, last = k === fl - 1;
    m.g = G.SOLID;
    const c2 = st === 0 && R.chance(.3) ? mul(col, .88) : col;
    m.mat(st === 0 && R.chance(.25) ? L.STONE : L.PLASTER, c2);
    if (st !== 4 && !(covered && k <= 2))
      H.front(-hw, hw, y, y + fh, 0, 0, y / 3, w / 3, (y + fh) / 3, 215, 255);
    if (covered && k <= 2) {
      if (k === 1) {
        const b = R.i(NBIG * 2), h = Math.min(fh * Math.min(2, fl - 1), w * .95);
        m.mat(L.PLASTER, col);
        H.front(-hw, hw, y, y + fh * Math.min(2, fl - 1), 0, 0, 0, w / 3, 2);
        m.g = G.DETAIL;
        m.mat(L.METAL, [90, 90, 94]);
        H.box(-hw + .05, hw - .05, sg + .1, sg + .1 + h, .02, .22, 'lrtu');
        m.mat(L.BIG0 + (b >> 1), W, F.SIGN, 170);
        H.front(-hw + .05, hw - .05, sg + .1, sg + .1 + h, .22, .002, (b & 1) / 2 + .002, .998, (b & 1) / 2 + .498);
      }
      continue;
    }
    if (arc) {
      arcade(H, hw, y, fh, trim);
      continue;
    }
    if (st === 4) {
      m.mat(L.OFFICE, [214, 228, 236], F.LIT | F.SHINY);
      H.front(-hw, hw, y, y + fh, 0, 0, k, Math.max(1, Math.round(w / 3.2)), k + 1);
      m.g = G.DETAIL;
      m.mat(L.METAL, trim);
      H.box(-hw, hw, y - .09, y + .09, 0, .1, 'ftu');
      continue;
    }
    m.g = G.DETAIL;
    const hasBal = bal && R.chance(st === 2 ? .55 : .86);
    if (hasBal) {
      m.g = G.SOLID;
      m.mat(L.PLASTER, trim);
      const o = st === 2 && R.chance(.4) ? .5 : 0;
      H.box(-hw + o, hw, y - .16, y + .02, 0, bal, 'fltru', .33, 190, 230);
      rail(H, -hw + .04 + o, hw - .04, y + .02, 0, bal - .02, rk, rc);
      m.g = G.DETAIL;
      m.mat(L.WINC, tint, F.LIT);
      const ww = Math.min(w - .7, 3.3), o2 = R.chance(.35) ? (w - ww) / 2 - .25 : 0;
      H.front(-ww / 2 + o2, ww / 2 + o2, y + .02, y + 2.62, .025, k, k, k + 1, k + 1);
      if (R.chance(.34)) ac(H, R.chance(.5) ? hw - .6 : -hw + .6, y + 2.0, .03);
      if (R.chance(.38)) plants(H, -hw + .2, hw - .2, y + .3, bal - .15, R);
    }
    else {
      const n = w > 5.4 ? 3 : w > 3.2 ? 2 : 1, ww = Math.min(1.5, (w - .5) / n - .25), wh = R.r(1.35, 1.65);
      for (let i = 0; i < n; i++) {
        const u = -hw + (i + .5) * w / n;
        m.mat(win, tint, F.LIT);
        H.front(u - ww / 2, u + ww / 2, y + .95, y + .95 + wh, .03, i + k * 3, k, i + k * 3 + 1, k + 1);
        m.mat(L.PLASTER, trim);
        H.box(u - ww / 2 - .08, u + ww / 2 + .08, y + .84, y + .95, 0, .14, 'fltru', .3);
        if (st !== 0)
          H.box(u - ww / 2 - .16, u + ww / 2 + .16, y + 1.02 + wh, y + 1.1 + wh, 0, .55, 'fltru', .3, 200, 240);
      }
      if (st === 2 && R.chance(.6)) {
        m.g = G.CUT;
        m.mat(L.BREEZE, trim);
        const e = R.chance(.5) ? -1 : 1;
        H.front(e < 0 ? -hw + .1 : hw - 1.15, e < 0 ? -hw + 1.15 : hw - .1, y + .1, y + fh - .1, .16, 0, 0, 2, 6);
        m.g = G.DETAIL;
      }
      if (R.chance(.3)) ac(H, R.r(-hw + .6, hw - .6), y + .1, .02);
    }
    if (st === 1 || st === 3) {
      m.g = G.DETAIL;
      m.mat(st === 3 ? L.ORNATE : L.PLASTER, trim);
      H.box(-hw, hw, y + fh - .26, y + fh - .06, 0, st === 3 ? .16 : .08, 'ftu', st === 3 ? .8 : .33);
    }
  }
  if (sides & 1) sideFace(H, 1, hw, d, g0, fh, fl, R, col, trim, ty, win, tint, rc);
  if (sides & 2) sideFace(H, -1, hw, d, g0, fh, fl, R, col, trim, ty, win, tint, rc);
  // frame box around modern fronts
  if (st === 0 && fl > 1 && R.chance(.6)) {
    m.g = G.SOLID;
    const c = R.pick([[250, 250, 248], [120, 116, 112], [160, 112, 78], [206, 200, 190]]);
    m.mat(L.PLASTER, c);
    const e = bal + .1, y0 = g0 - .12, y1 = top + .3;
    H.box(-hw, -hw + .22, y0, y1, 0, e, 'fblrtu', .33);
    H.box(hw - .22, hw, y0, y1, 0, e, 'fblrtu', .33);
    H.box(-hw + .22, hw - .22, y1 - .24, y1, 0, e, 'ftu', .33);
  }
  const ph = st === 3 ? .9 : R.r(.75, 1.15);
  m.g = G.SOLID;
  m.mat(L.PLASTER, st === 0 ? col : trim);
  H.box(-hw, hw, top, top + ph, -.16, .04, 'fbt', .33);
  H.box(-hw, -hw + .14, top, top + ph * .8, -d, -.16, 'lrt', .33);
  H.box(hw - .14, hw, top, top + ph * .8, -d, -.16, 'lrt', .33);
  H.box(-hw + .14, hw - .14, top, top + ph * .8, -d, -d + .14, 'fbt', .33);
  if ((st === 1 || st === 3) && R.chance(.6)) {
    const c = w * R.r(.18, .3), e = R.r(.4, .85);
    m.mat(L.PLASTER, col);
    H.box(-c, c, top + ph, top + ph + e, -.16, .06, 'fblrt', .33);
    m.g = G.DETAIL;
    m.mat(L.PLASTER, trim);
    H.box(-c - .1, c + .1, top + ph + e, top + ph + e + .12, -.2, .12, 'fblrt', .33);
  }
  m.g = G.SOLID;
  const rt = R.n();
  if (st === 3) {
    gable(H, -hw, hw, top + ph * .6, -d, -.2, Math.min(2.6, d * .16), 1, L.TILE, [186, 104, 78], .1);
  }
  else if (rt < .4) {
    m.mat(L.TIN, R.pick(TINC));
    H.q([-hw + .05, top + ph * .5, -.2], [hw - .05, top + ph * .5, -.2], [hw - .05, top + ph * .5 + 1, -d + .1], [-hw + .05, top + ph * .5 + 1, -d + .1], 0, 0, w / 2, d / 2);
  }
  else {
    m.mat(L.CEMENT, [190, 186, 178]);
    H.top(-hw, hw, top + .06, -d, 0, 0, 0, w / 3, d / 3, 235);
    const sw = Math.min(w - .4, 3.2),
      sd = Math.min(d * .32, 4.2),
      e = R.chance(.5) ? 1 : -1,
      u0 = e > 0 ? hw - .2 - sw : -hw + .2;
    m.mat(L.PLASTER, mul(col, .96));
    H.box(u0, u0 + sw, top, top + 2.55, -d * .5 - sd / 2, -d * .5 + sd / 2, 'fblr', .33);
    m.mat(L.TIN, R.pick(TINC));
    H.box(u0 - .25, u0 + sw + .25, top + 2.55, top + 2.63, -d * .5 - sd / 2 - .3, -d * .5 + sd / 2 + .3, 'fblrtu', .5);
    m.g = G.DETAIL;
    m.mat(L.WOOD, [130, 96, 72]);
    H.front(u0 + .4, u0 + 1.25, top + .06, top + 2.1, -d * .5 + sd / 2 + .02);
    if (R.chance(.66)) tank(H, u0 + sw / 2, -d * .5, top + 2.63, R);
    if (R.chance(.42) && d > 9) {
      m.g = G.SOLID;
      m.mat(L.TIN, R.pick(TINC));
      const z0 = -d * .5 + sd / 2 + .3, z1 = -.4, y = top + 2.5;
      H.q([-hw + .1, y - .25, z1], [hw - .1, y - .25, z1], [hw - .1, y + .1, z0], [-hw + .1, y + .1, z0], 0, 0, w / 2, 2);
      H.q([hw - .1, y - .3, z1], [-hw + .1, y - .3, z1], [-hw + .1, y + .05, z0], [hw - .1, y + .05, z0], 0, 0, w / 2, 2, 130, 130);
      m.g = G.DETAIL;
      m.mat(L.METAL, [150, 150, 150]);
      for (const u of [-hw + .15, hw - .15])
        H.box(u - .04, u + .04, top, y - .25, z1 - .12, z1 - .04, 'fblr');
    } else if (R.chance(.5)) { plants(H, -hw + .4, hw - .4, top + ph * .5, -.5, R); }
  }
  if (ty === 0 && near && fl >= 2 && R.chance(.5))
    vsign(H, R, (R.chance(.5) ? 1 : -1) * (hw - .16), g0 + R.r(.2, .8), Math.min(fh * (fl - 1) - .6, R.r(2.4, 3.8)), bal && st !== 4 ? bal : 0);
  return top;
}
function lowHouse(H, w, d, R, lod, urban) {
  const m = H.m,
    hw = w / 2,
    h = R.r(3, 3.7),
    col = R.pick(WALL),
    dir = w > d ? 1 : 0,
    rise = Math.min(2.2, (dir ? d : w) * .2 + .4),
    ly = R.chance(.8) ? L.TIN : L.TILE,
    rc = ly === L.TILE ? [184, 104, 78] : R.pick(TINC);
  m.sd = R.i(255);
  m.g = G.SOLID;
  m.mat(L.PLASTER, col);
  H.right(hw, -.3, h, -d, 0, 0, 0, d / 3, h / 3, 150, 250);
  H.left(-hw, -.3, h, -d, 0, 0, 0, d / 3, h / 3, 150, 250);
  H.front(-hw, hw, -.3, h, 0, 0, 0, w / 3, h / 3, 150, 250);
  H.back(-hw, hw, -.3, h, -d, 0, 0, w / 3, h / 3, 150, 250);
  gable(H, -hw, hw, h, -d, 0, rise, dir, ly, rc, .45, col);
  if (lod) return h + rise;
  m.g = G.DETAIL;
  const dw = Math.min(1.6, w * .32);
  m.mat(R.pick([L.DOORB, L.GATE, L.WOOD]), R.pick([[150, 96, 62], [110, 130, 136], [90, 130, 120]]));
  H.front(-dw / 2, dw / 2, 0, 2.3, .03);
  m.mat(R.pick(layerWin), W, F.LIT);
  if (w > 3.6)
    for (const s of [-1, 1]) {
      const u = s * (dw / 2 + (hw - dw / 2) / 2), q = Math.min(.65, (hw - dw / 2) / 2 - .15);
      if (q > .25) H.front(u - q, u + q, .9, 2.2, .03, s + 2, 0, s + 3, 1);
    }
  if (d > 6)
    for (const s of [-.3, .3]) {
      H.right(hw + .03, 1, 2.2, -d / 2 + s * d - .55, -d / 2 + s * d + .55, 3, 1, 4, 2);
      H.left(-hw - .03, 1, 2.2, -d / 2 + s * d - .55, -d / 2 + s * d + .55, 5, 1, 6, 2);
    }
  if (R.chance(.6)) awning(H, R, -hw + .1, hw - .1, 2.85, .03, R.r(1.4, 2.4), 1);
  if (!urban && R.chance(.4)) {
    m.g = G.DETAIL;
    m.mat(L.TANK, [90, 84, 78]);
    m.cyl(H.X(hw + .7, -1), 0, H.Z(hw + .7, -1), .34, 1.1, .5, 9, true);
  }
  return h + rise;
}
function villa(H, w, d, fl, R, lod) {
  const m = H.m, hw = w / 2, fh = 3.5, top = fl * fh, col = R.pick(WALL), trim = [250, 248, 242];
  m.sd = R.i(255);
  m.g = G.SOLID;
  m.mat(L.PLASTER, col);
  const n = Math.max(1, Math.round(w / 3)), k = Math.max(1, Math.round(d / 3.2));
  if (lod) m.mat(L.FLOORA, col, F.LIT);
  H.front(-hw, hw, 0, top, 0, 0, 0, lod ? n : w / 3, lod ? fl : top / 3, 170, 255);
  H.back(-hw, hw, 0, top, -d, 0, 0, lod ? n : w / 3, lod ? fl : top / 3, 170, 255);
  H.right(hw, 0, top, -d, 0, 0, 0, lod ? k : d / 3, lod ? fl : top / 3, 170, 255);
  H.left(-hw, 0, top, -d, 0, 0, 0, lod ? k : d / 3, lod ? fl : top / 3, 170, 255);
  hip(H, -hw, hw, top, -d, 0, Math.min(3.4, Math.min(w, d) * .3), L.TILE, R.pick([[186, 100, 76], [170, 84, 66], [120, 96, 88], [92, 110, 130]]));
  if (lod) return top + 2;
  m.g = G.DETAIL;
  for (let f = 0; f < fl; f++) {
    const y = f * fh;
    for (let i = 0; i < n; i++) {
      const u = -hw + (i + .5) * w / n, c = i === n >> 1;
      m.mat(c ? L.WINC : L.WINA, W, F.LIT);
      c ? H.front(u - 1.1, u + 1.1, y + .02, y + 2.5, .03, i, f, i + 1, f + 1) : H.front(u - .65, u + .65, y + .9, y + 2.4, .03, i, f, i + 1, f + 1);
      m.mat(L.WINB, W, F.LIT);
      H.back(u - .6, u + .6, y + 1, y + 2.3, -d - .03, i, f + 5, i + 1, f + 6);
    }
    for (let i = 0; i < k; i++) {
      const v = -(i + .5) * d / k;
      H.right(hw + .03, y + 1, y + 2.3, v - .6, v + .6, i, f + 9, i + 1, f + 10);
      H.left(-hw - .03, y + 1, y + 2.3, v - .6, v + .6, i, f + 13, i + 1, f + 14);
    }
    if (f) {
      m.g = G.SOLID;
      m.mat(L.PLASTER, trim);
      H.box(-hw * .6, hw * .6, y - .16, y + .02, 0, 1.4, 'fltru', .33);
      rail(H, -hw * .6, hw * .6, y + .02, 0, 1.38, 2, trim);
      m.mat(L.PLASTER, trim);
      for (const u of [-hw * .56, hw * .56])
        m.cyl(H.X(u, 1.25), H.y, H.Z(u, 1.25), .16, H.y + y - .16, .14, 8, false);
      m.g = G.DETAIL;
    }
  }
  m.mat(L.PLASTER, trim);
  H.box(-hw - .05, hw + .05, top - .25, top, -d - .05, .06, 'fblr', .33);
  return top + 2;
}
// Anything with a free footprint: walls follow the outline. P is [x,z,...] counter-clockwise in x/z
export function shaped(m, P, R, o) {
  const n = P.length / 2,
    { top, fl, lay, col, lit = F.LIT, bay = 3.3, base, baseH = 0, roof = L.CEMENT, roofC = [184, 180, 172], par = 1, trim = [240, 236, 228], lod } = o;
  m.sd = R.i(255);
  let cx = 0, cz = 0;
  for (let i = 0; i < n; i++) {
    cx += P[i * 2] / n;
    cz += P[i * 2 + 1] / n;
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      ax = P[i * 2],
      az = P[i * 2 + 1],
      bx = P[j * 2],
      bz = P[j * 2 + 1],
      l = Math.hypot(bx - ax, bz - az);
    if (l < .05) continue;
    const nx = (bz - az) / l,
      nz = -(bx - ax) / l,
      H = new Frame(m, (ax + bx) / 2, (az + bz) / 2, nx, nz),
      h = l / 2,
      k = Math.max(1, Math.round(l / bay));
    m.g = G.SOLID;
    if (base != null && baseH) {
      m.mat(base, W, F.LIT | F.SHINY, 160);
      H.front(-h, h, 0, baseH, 0, 0, 0, Math.max(1, Math.round(l / 3.8)), 1, 200, 255);
      m.mat(L.PLASTER, trim);
      H.front(-h, h, -.4, .02, 0, 0, 0, l / 3, .1);
      H.box(-h - .2, h + .2, baseH - .25, baseH + .15, 0, .5, 'ftu', .33);
    }
    m.mat(lay, col, lit);
    H.front(-h, h, baseH - (baseH ? 0 : .4), top, 0, 0, 0, k, fl, 205, 255);
    if (!lod && l > 3) {
      m.g = G.DETAIL;
      m.mat(L.PLASTER, trim);
      const fh = (top - baseH) / fl;
      if (o.bands)
        for (let f = 1; f < fl; f++)
          H.box(-h, h, baseH + f * fh - .12, baseH + f * fh + .06, 0, .1, 'ftu', .33);
      if (o.fins)
        for (let q = 0; q <= k; q++) {
          const u = -h + q * l / k;
          H.box(u - .12, u + .12, baseH, top + .4, 0, .28, 'flr', .33);
        }
      if (o.balc && l > 7)
        for (let f = 0; f < fl; f++)
          for (let q = 0; q < k; q++) {
            const u = -h + (q + .5) * l / k, y = baseH + f * fh;
            H.box(u - 1.2, u + 1.2, y - .1, y + .04, 0, .95, 'fltru', .33);
            rail(H, u - 1.18, u + 1.18, y + .04, 0, .93, 0, [90, 94, 98]);
            m.g = G.DETAIL;
            m.mat(L.PLASTER, trim);
          }
    }
    m.g = G.SOLID;
    if (par) {
      m.mat(L.PLASTER, trim);
      H.box(-h, h, top, top + par, -.2, .06, 'fbt', .33);
    }
  }
  const Q = [];
  for (let i = 0; i < P.length; i++) Q.push(P[i]);
  const { P: V, T } = triangulate({ o: Q, h: [] });
  m.g = G.SOLID;
  m.mat(roof, roofC);
  const ix = [];
  for (let i = 0; i < V.length / 2; i++)
    ix.push(m.v(V[i * 2], top + .05, V[i * 2 + 1], 0, 1, 0, V[i * 2] / 3 % 64, V[i * 2 + 1] / 3 % 64));
  for (let i = 0; i < T.length; i += 3) m.tri(ix[T[i]], ix[T[i + 2]], ix[T[i + 1]]);
  return { cx, cz };
}
const rectP = (H, w, d) => {
  const h = w / 2, p = [[-h, 0], [h, 0], [h, -d], [-h, -d]].map(q => [H.X(...q), H.Z(...q)]);
  const f = p.flat();
  return area(f) < 0 ? p.reverse().flat() : f;
};
function rooftop(H, w, d, top, R, name) {
  const m = H.m;
  m.g = G.SOLID;
  m.mat(L.PLASTER, [226, 222, 212]);
  const a = Math.min(5, w * .3), b = Math.min(6, d * .35);
  H.box(-a, a * .4, top, top + 3, -d / 2 - b / 2, -d / 2 + b / 2, 'fblrt', .33);
  for (let i = 0; i < 3; i++)
    tank(H, a * .4 + 1 + i * 1.3 > w / 2 - .6 ? -a - 1 : a * .4 + 1 + i * 1.3, -d / 2, top, R);
  m.g = G.DETAIL;
  m.mat(L.METAL, [200, 200, 200]);
  for (let i = 0; i < 4; i++) {
    const u = R.r(-w / 2 + 1, w / 2 - 1), v = R.r(-d + 1, -1);
    H.box(u - .5, u + .5, top, top + .9, v - .5, v + .5, 'fblrt');
  }
}
export function block(H, w, d, fl, R, fc, near, lod, P, face) { // hotels, offices, shops of several plots
  const m = H.m,
    g0 = 4.4,
    fh = 3.4,
    top = g0 + (fl - 1) * fh,
    k = R.n(),
    lay = fl === 1 ? L.FLOORA : k < .4 ? L.OFFICE : k < .72 ? L.HOTEL : L.FLOORC,
    col = lay === L.OFFICE ? R.pick([[200, 222, 232], [190, 214, 220], [214, 222, 226]]) : R.pick(WALL.slice(0, 17));
  P ||= rectP(H, w, d);
  shaped(m, P, R, {
    top: fl === 1 ? 4.6 : top,
    fl: Math.max(1, fl - 1),
    lay,
    col,
    lit: F.LIT | (lay === L.OFFICE ? F.SHINY : 0),
    base: fl > 1 ? (near || fl > 2 ? L.GLASSDOOR : L.SHUTTER) : null,
    baseH: fl > 1 ? g0 : 0,
    bands: lay !== L.OFFICE,
    fins: lay === L.OFFICE && k < .2,
    balc: lay === L.HOTEL && fl > 3 && !lod,
    lod
  });
  if (near && fl > 1 && w > 6) {
    sign(H, R, -Math.min(w * .4, 6), Math.min(w * .4, 6), g0 - .1, .35, true, 1.8);
  }
  if (!lod) rooftop(H, w, d, fl === 1 ? 4.6 : top, R);
  return top;
}
export function civic(H, w, d, fl, R, lod, P, flag) {
  const m = H.m,
    fh = 3.6,
    top = fl * fh,
    col = R.pick([[246, 222, 156], [250, 232, 184], [246, 214, 140], [244, 240, 228]]);
  P ||= rectP(H, w, d);
  shaped(m, P, R, { top, fl, lay: L.SCHOOL, col, bay: 3.6, roof: L.CEMENT, par: .7, trim: [250, 248, 240], bands: true, lod });
  if (P.length === 8)
    hip(H, -w / 2 + .4, w / 2 - .4, top + .4, -d + .4, -.4, Math.min(3.2, Math.min(w, d) * .22), R.chance(.6) ? L.TILE : L.TIN, R.chance(.6) ? [186, 96, 72] : [168, 92, 74], .5);
  return top + 2;
}
export function hall(H, w, d, fl, R, lod, P) {
  const m = H.m, h = 4.5 + fl * 2, col = R.pick([[206, 214, 218], [188, 204, 216], [226, 222, 210], [196, 208, 196]]);
  if (P && P.length !== 8) {
    shaped(m, P, R, { top: h, fl: 1, lay: L.METAL, col, lit: 0, roof: L.TIN, roofC: R.pick(TINC), par: .4, lod });
    return h;
  }
  m.sd = R.i(255);
  const u = w / 2;
  m.g = G.SOLID;
  m.mat(L.METAL, col);
  H.front(-u, u, -.3, h, 0, 0, 0, w / 3, h / 3, 170, 255);
  H.back(-u, u, -.3, h, -d, 0, 0, w / 3, h / 3, 170, 255);
  H.right(u, -.3, h, -d, 0, 0, 0, d / 3, h / 3, 170, 255);
  H.left(-u, -.3, h, -d, 0, 0, 0, d / 3, h / 3, 170, 255);
  gable(H, -u, u, h, -d, 0, Math.min(5, Math.min(w, d) * .14), w > d ? 1 : 0, L.TIN, R.pick(TINC), .6, col);
  if (!lod) {
    m.g = G.DETAIL;
    m.mat(L.SHUTTER, [150, 170, 186]);
    const n = Math.max(1, Math.round(w / 9));
    for (let i = 0; i < n; i++) {
      const c = -u + (i + .5) * w / n;
      H.front(c - 1.9, c + 1.9, 0, 3.8, .04, 0, 0, 1.3, 1);
    }
    sign(H, R, -Math.min(5, u * .7), Math.min(5, u * .7), 4.1, .03, false, 1.6);
  }
  return h + 2;
}
// two-tier temple with sweeping tiled roofs
export function temple(H, w, d, R, lod, o = {}) {
  const m = H.m, u = w / 2, col = o.col || [246, 214, 130], red = o.red || [196, 78, 52], h = 4.2;
  m.sd = 7;
  m.g = G.SOLID;
  m.mat(L.STONE, [214, 208, 198]);
  H.box(-u - .6, u + .6, -.3, .6, -d - .6, .6, 'fblrt', .33);
  m.mat(L.PLASTER, col);
  H.box(-u + 1, u - 1, .6, h, -d + 1, -1.6, 'fblr', .33);
  m.g = G.DETAIL;
  m.mat(L.DOORB, [150, 58, 40], F.LIT);
  const n = Math.max(1, Math.round((w - 2) / 3));
  for (let i = 0; i < n; i++) {
    const c = -u + 1 + (i + .5) * (w - 2) / n;
    H.front(c - 1.2, c + 1.2, .62, 3.4, -1.57, i, 0, i + 1, 1);
  }
  m.g = G.SOLID;
  m.mat(L.PLASTER, [176, 54, 40]);
  for (let i = 0; i <= n; i++) {
    const c = -u + .5 + i * (w - 1) / n;
    m.cyl(H.X(c, -.2), H.y + .6, H.Z(c, -.2), .17, H.y + h, .17, 8, false);
  }
  const tier = (a, b, c, e, y, rise, ov) => {
    hip(H, a, b, y, c, e, rise, L.TILE, red, ov);
    if (lod) return;
    m.g = G.DETAIL;
    m.mat(L.TILE, [226, 160, 70]);
    const A = a - ov, B = b + ov, C = c - ov, D = e + ov;
    for (const [x, z, sx, sz] of [[A, D, -1, 1], [B, D, 1, 1], [A, C, -1, -1], [B, C, 1, -1]]) {
      const p = [];
      for (let i = 0; i <= 5; i++) {
        const t = i / 5, q = 1 - t;
        p.push([H.X(x - sx * q * 1.6, z - sz * q * 1.6), H.y + y + q * 1.6 * rise / (Math.min(B - A, D - C) / 2) + .1 + t * t * .75, H.Z(x - sx * q * 1.6, z - sz * q * 1.6)]);
      }
      m.tube(p, i => .13 - i * .07, 5);
    }
  };
  const r1 = Math.min(2.4, d * .2), q = Math.min(w, d) * .22;
  tier(-u, u, -d, 0, h, r1, 1);
  m.g = G.SOLID;
  m.mat(L.PLASTER, col);
  H.box(-u + q, u - q, h + r1 * .3, h + r1 + 1.1, -d + q, -q, 'fblr', .33);
  tier(-u + q, u - q, -d + q, -q, h + r1 + 1.1, Math.min(2.8, d * .24), .8);
  return h + r1 + 4;
}
function hut(H, w, d, R, lod) {
  const m = H.m, u = w / 2;
  m.sd = R.i(255);
  m.g = G.SOLID;
  m.mat(R.chance(.6) ? L.TIN : L.WOOD, R.pick([[176, 170, 160], [160, 130, 100], [130, 150, 160]]));
  H.box(-u, u, -.2, 2.5, -d, 0, 'fblr', .4, 160, 240);
  m.mat(L.TIN, R.pick(TINC));
  H.q([-u - .3, 2.45, .7], [u + .3, 2.45, .7], [u + .3, 3, -d - .2], [-u - .3, 3, -d - .2], 0, 0, w / 2, d / 2);
  H.q([u + .3, 2.4, .7], [-u - .3, 2.4, .7], [-u - .3, 2.95, -d - .2], [u + .3, 2.95, -d - .2], 0, 0, w / 2, d / 2, 130, 130);
  return 3;
}

export function building(city, i, m, lod, wet, f) {
  const k = city.bk,
    o = i * 4,
    ty = k[o] & 15,
    sp = k[o] >> 4,
    fc = k[o + 3] & 15,
    near = !!(k[o + 3] & 16),
    w = city.bw[i],
    d = city.bd[i],
    a = city.ba[i],
    fx = Math.sin(a),
    fz = Math.cos(a),
    R = new Rng(k[o + 2] * 7919 + i * 31 + 5),
    H = new Frame(m, city.bx[i] + fx * d / 2, city.bz[i] + fz * d / 2, fx, fz);
  let fl = k[o + 1];
  ZH = {};
  if (f && ty < 2 && !sp) {
    const r = nearRoad(f, H.x, H.z, 9, e => e.cls <= 7 && !e.h && e.name);
    if (r) {
      ZH = style(city, r[1]).hs || ZH;
      if (ZH.fl && city.bd[i] > 5) {
        const h = new Rng(i * 13 + 1);
        if (h.chance(.8)) fl = ZH.fl[0] + h.i(ZH.fl[1] - ZH.fl[0] + 1);
        if (w < 3.4) fl = Math.min(fl, 4);
      }
    }
  }
  if (sp) return 0;
  R.n();
  const old = city.bx[i] > -420 && city.bx[i] < 80 && city.bz[i] > -160 && city.bz[i] < 460;
  if (wet) {
    m.g = G.DETAIL;
    m.mat(L.CEMENT, [150, 144, 134]);
    for (const u of [-w / 2 + .25, w / 2 - .25])
      for (let v = -d + .3; v < 0; v += Math.max(1.5, d / 3))
        H.box(u - .12, u + .12, -4, 0, v - .12, v + .12, 'fblr');
    m.mat(L.WOOD, [150, 130, 108]);
    H.box(-w / 2, w / 2, -.25, 0, -d, 0, 'fblru');
  }
  let sides = 0;
  if (!lod && ty < 2 && f && d > 5)
    for (const s of [1, -1]) {
      let k = 0;
      for (const v of [-.2, -.5, -.8])
        for (const o of [1.6, 3.4])
          if (Math.min(at(f, f.Ra, H.X(s * (w / 2 + o), v * d), H.Z(s * (w / 2 + o), v * d)), at(f, f.Rc, H.X(s * (w / 2 + o), v * d), H.Z(s * (w / 2 + o), v * d))) < (o > 3 ? 1.4 : .4)) {
            k++;
            break;
          }
      if (k > 1) sides |= s > 0 ? 1 : 2;
    }
  switch (ty) {
    case 0:
    case 1: return tube(H, w, d, fl, R, ty, fc, near, lod, old, sides);
    case 2: return lowHouse(H, w, d, R, lod, near);
    case 3: return villa(H, w, d, Math.max(1, fl), R, lod);
    case 4: return block(H, w, d, fl, R, fc, near, lod);
    case 5: return hall(H, w, d, fl, R, lod);
    case 6: return civic(H, w, d, fl, R, lod);
    case 7: return temple(H, w, d, R, lod);
    default: return hut(H, w, d, R, lod);
  }
}
export function shapedBuilding(g, m, lod) {
  const ty = g.k[0] & 15,
    sp = g.k[0] >> 4,
    fl = g.k[1],
    near = !!(g.k[3] & 16),
    R = new Rng(g.k[2] * 7919 + g.i * 17 + 3);
  if (sp) return;
  let P = Array.from(g.p);
  if (area(P) < 0) {
    const q = [];
    for (let i = P.length - 2; i >= 0; i -= 2) q.push(P[i], P[i + 1]);
    P = q;
  }
  let bl = 0, bi = 0;
  for (let i = 0; i < P.length; i += 2) {
    const j = (i + 2) % P.length, l = Math.hypot(P[j] - P[i], P[j + 1] - P[i + 1]);
    if (l > bl) {
      bl = l;
      bi = i;
    }
  }
  const j = (bi + 2) % P.length,
    nx = (P[j + 1] - P[bi + 1]) / bl,
    nz = -(P[j] - P[bi]) / bl,
    H = new Frame(m, (P[bi] + P[j]) / 2, (P[bi + 1] + P[j + 1]) / 2, nx, nz),
    A = Math.abs(area(P)),
    d = Math.min(30, A / bl);
  if (ty === 5) return hall(H, bl, d, fl, R, lod, P);
  if (ty === 6) return civic(H, bl, d, fl, R, lod, P);
  if (ty === 4 || ty === 7) return block(H, bl, d, fl, R, 3, near, lod, P);
  return block(H, bl, d, Math.min(3, fl), R, 6, near, lod, P);
}
