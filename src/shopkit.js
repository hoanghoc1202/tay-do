// What stands inside an open shop: real shelves, fridges, clothes rails, kitchens, counters.
// Each piece keeps its back to the wall (z = 0) and faces +z; shopfronts line them up along their walls.
import { L } from './layers.js';
import { F, G, Frame } from './mesh.js';

const W = [255, 255, 255], LIT = F.SIGN, E = 46, T = F.ATLAS;
export const GOODS = [[196, 34, 36], [236, 176, 30], [28, 92, 170], [36, 132, 74], [232, 232, 226], [214, 96, 30], [120, 40, 110], [36, 36, 42], [226, 120, 150], [90, 170, 200], [150, 96, 50], [240, 214, 120]];
export const CLOTHC = [[232, 228, 220], [40, 52, 84], [176, 44, 58], [226, 170, 150], [92, 120, 92], [214, 176, 96], [60, 60, 66], [150, 176, 206], [206, 120, 60], [120, 76, 110], [240, 214, 222], [44, 110, 116]];
export const sh = (c, k) => c.map(v => Math.min(255, Math.max(0, v * k | 0)));
export const lit = (m, c, f = 0, ly = L.WHITE, e = E) => m.mat(ly, c, f | LIT, e);

export function bottle(m, x, y, z, r, h, c, cap, n) {
  lit(m, c, F.SHINY);
  m.cyl(x, y, z, r, y + h * .66, r, n, false);
  m.cyl(x, y + h * .66, z, r, y + h * .84, r * .38, n, false);
  lit(m, cap);
  m.cyl(x, y + h * .84, z, r * .40, y + h, r * .40, n, true);
  lit(m, [238, 234, 224]);
  m.cyl(x, y + h * .22, z, r * 1.03, y + h * .5, r * 1.03, n, false);
}
export function can(m, x, y, z, r, h, c, n) {
  lit(m, c, F.SHINY);
  m.cyl(x, y, z, r, y + h, r, n, false);
  lit(m, [206, 208, 210], F.SHINY);
  m.cyl(x, y + h * .97, z, r * .92, y + h, r * .92, n, true);
}
export function pack(H, x, y, z, w, h, d, c, R) { // carton with a printed front
  const m = H.m;
  lit(m, c);
  H.box(x - w / 2, x + w / 2, y, y + h, z - d, z, 'flrt', .5);
  lit(m, R.chance(.6) ? [244, 240, 230] : sh(c, .55));
  const a = w * R.r(.28, .4), q = y + h * R.r(.45, .6);
  H.front(x - a, x + a, q, y + h * .84, z + .002);
  if (R.chance(.6)) {
    lit(m, R.pick(GOODS));
    H.front(x - a * .8, x + a * .8, y + h * .14, y + h * .3, z + .002);
  }
}
export function pouch(H, x, y, z, w, h, c) { // crisp bag: pinched ends, round belly
  const m = H.m, b = .035;
  lit(m, c, F.SHINY);
  const P = [[0, 0], [.18, b], [.5, b * 1.35], [.82, b], [1, 0]];
  for (let i = 0; i < 4; i++) {
    const [a, p] = P[i], [q, r] = P[i + 1];
    H.q([x - w / 2, y + h * a, z + p * .3], [x, y + h * a, z + p], [x, y + h * q, z + r], [x - w / 2, y + h * q, z + r * .3]);
    H.q([x, y + h * a, z + p], [x + w / 2, y + h * a, z + p * .3], [x + w / 2, y + h * q, z + r * .3], [x, y + h * q, z + r]);
  }
  lit(m, [248, 240, 214]);
  H.q([x - w * .3, y + h * .36, z + b + .012], [x + w * .3, y + h * .36, z + b + .012], [x + w * .3, y + h * .64, z + b + .012], [x - w * .3, y + h * .64, z + b + .012]);
}
// one shelf of goods, the same thing several times over, as shopkeepers face them
export function row(H, R, x0, x1, y, z, top, kind, lod) {
  const m = H.m;
  let x = x0;
  if (lod) {
    while (x < x1 - .05) {
      const w = Math.min(x1 - x, R.r(.12, .3));
      lit(m, R.pick(GOODS));
      H.box(x, x + w - .015, y, y + top * R.r(.62, .9), z - .14, z, 'ft', .5);
      x += w;
    }
    return;
  }
  while (x < x1 - .04) {
    const k = kind === 'mix' ? R.pick(['box', 'bottle', 'can', 'pouch', 'box', 'bottle']) : kind, c = R.pick(GOODS), h = Math.min(top * .92, k === 'can' ? .12 : k === 'med' ? R.r(.06, .10) : k === 'pouch' ? R.r(.17, .24) : R.r(.16, .27)),
      w = k === 'can' ? .070 : k === 'bottle' ? R.r(.066, .09) : k === 'med' ? R.r(.06, .10) : k === 'pouch' ? R.r(.13, .17) : R.r(.09, .17), n = Math.min(3 + R.i(4), Math.floor((x1 - x) / w)), cap = R.pick(GOODS);
    if (n < 1) break;
    const s = R.n() * 1e9 | 0;
    for (let i = 0; i < n; i++) {
      if (R.chance(.06)) continue;
      const u = x + (i + .5) * w, dz = R.r(-.012, .012);
      if (k === 'can') {
        can(m, u, y, z - .045 + dz, .031, h, c, 7);
        if (R.chance(.5)) can(m, u, y + h, z - .045, .031, Math.min(h, top - h - .02), c, 7);
      } else if (k === 'bottle') bottle(m, u, y, z - .05 + dz, w * .43, h, c, cap, 7);
      else if (k === 'pouch') pouch(H, u, y, z - .05 + dz, w * .94, h, c);
      else pack(H, u, y, z + dz, w * .95, h, .12, c, { r: (a, b) => a + (b - a) * ((s % 97) / 97), chance: p => (s % 89) / 89 < p, pick: a => a[s % a.length] });
    }
    x += n * w + .012;
  }
}
const frameBox = (H, w, h, d, c, back = [214, 208, 196]) => {
  const m = H.m;
  m.g = G.SOLID;
  lit(m, back, 0, L.WHITE, 40);
  H.front(-w / 2, w / 2, 0, h, .012, 0, 0, 1, 1, 150, 200);
  lit(m, c, 0, L.WHITE, 40);
  for (const s of [-1, 1]) H.box(s * (w / 2 - .012) - .012, s * (w / 2 - .012) + .012, 0, h, .012, d, 'flr', .5, 170, 230);
};
export const KIT = { SHELF: 120, FRIDGE: 121, RAIL: 122, MANN: 123, COUNTER: 124, KITCHEN: 125, SET: 126, MEDS: 127, PHONES: 128, TYRES: 129, BENCHT: 130, BAR: 131, CEIL: 132, SACKS: 133, SHELF2: 134, RAIL2: 135 };
const P = {};
const shelf = seed => (m, R0, lod) => {
  const H = new Frame(m, 0, 0, 0, 1), w = 1.3, h = 2.15, d = .36, R = R0;
  for (let i = 0; i < seed * 7; i++) R.n();
  frameBox(H, w, h, d, [226, 226, 222]);
  const Y = [.10, .50, .88, 1.24, 1.58, 1.90];
  for (let i = 0; i < 6; i++) {
    lit(m, [230, 230, 226], 0, L.WHITE, 40);
    H.box(-w / 2 + .02, w / 2 - .02, Y[i] - .022, Y[i], .012, d, 'ftu', .5, 190, 190);
    lit(m, i & 1 ? [214, 52, 44] : [240, 200, 60]);
    if (!lod) H.box(-w / 2 + .02, w / 2 - .02, Y[i] - .03, Y[i] + .012, d, d + .006, 'f');
    row(H, R, -w / 2 + .04, w / 2 - .04, Y[i], d - .03, (Y[i + 1] ?? 2.2) - Y[i] - .03, i === 0 ? 'box' : i === 5 ? 'pouch' : 'mix', lod);
  }
};
P[KIT.SHELF] = shelf(0);
P[KIT.SHELF2] = shelf(3);
// upright drinks fridge: lit inside, dark plinth, a bright header
P[KIT.FRIDGE] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1), w = .72, d = .56;
  m.g = G.SOLID;
  m.mat(L.WHITE, W, T | F.SHINY);
  H.box(-w / 2, w / 2, .04, 1.98, 0, d, 'lrt', .5);
  H.front(-w / 2, w / 2, 1.76, 1.98, d);
  H.front(-w / 2, w / 2, .04, .26, d);
  lit(m, W, 0, L.WHITE, 120);
  H.front(-w / 2 + .05, w / 2 - .05, 1.80, 1.94, d + .003);
  m.mat(L.WHITE, W, T);
  H.front(-w * .30, w * .30, 1.835, 1.905, d + .005);
  lit(m, [232, 242, 246], 0, L.WHITE, 90);
  H.front(-w / 2 + .04, w / 2 - .04, .26, 1.76, .10);
  for (const s of [1, -1]) H.box(s * (w / 2 - .03) - .012, s * (w / 2 - .03) + .012, .26, 1.76, .1, d - .01, 'flr');
  for (let i = 0; i < 5; i++) {
    const y = .28 + i * .30;
    lit(m, [216, 222, 224], 0, L.WHITE, 70);
    H.box(-w / 2 + .04, w / 2 - .04, y - .012, y, .1, d - .06, 'ft');
    row(H, R, -w / 2 + .06, w / 2 - .06, y, d - .08, .27, i < 2 ? 'bottle' : i < 4 ? 'can' : 'bottle', lod);
  }
  // door frame and handle
  m.mat(L.METAL, [60, 62, 66], F.SHINY);
  for (const s of [1, -1]) H.box(s * (w / 2 - .02) - .02, s * (w / 2 - .02) + .02, .26, 1.76, d, d + .025, 'flr');
  H.box(-w / 2, w / 2, 1.73, 1.77, d, d + .025, 'fut');
  H.box(-w / 2, w / 2, .25, .29, d, d + .025, 'fut');
  if (!lod) m.tube([[w / 2 - .05, .8, d + .05], [w / 2 - .05, 1.2, d + .05]], .011, 6);
};
// a shirt or dress on a hanger, seen a little from the side
export function garment(m, x, y, z, a, c, len, wd, dress, lod) {
  const C = Math.cos(a), S = Math.sin(a), pt = (u, v, t) => [x + u * C + t * S, y + v, z - u * S + t * C],
    O = dress ? [[.06, 0], [wd * .52, -.05], [wd * .40, -.30], [wd * .34, -.42], [wd * .60, -len]] : [[.06, 0], [wd * .50, -.05], [wd * .48, -.3], [wd * .48, -len * .7], [wd * .50, -len]];
  for (let i = 1; i < O.length; i++) {
    const [u0, v0] = O[i - 1], [u1, v1] = O[i], k0 = .022 + i * .004, k1 = k0 + .004;
    for (const f of [1, -1])
      for (const s of [1, -1]) {
        const A = pt(0, v0, f * k0 * 1.5), B = pt(s * u0, v0, f * k0 * .2), D = pt(s * u1, v1, f * k1 * .2), Z = pt(0, v1, f * k1 * 1.5);
        f * s > 0 ? m.quad(...Z, ...D, ...B, ...A) : m.quad(...A, ...B, ...D, ...Z);
      }
  }
  if (!dress && !lod)
    for (const s of [1, -1]) {
      const a0 = pt(s * wd * .44, -.05, 0), b0 = pt(s * wd * .72, -.27, .01), b1 = pt(s * wd * .58, -.33, .01), a1 = pt(s * wd * .47, -.20, 0);
      m.quad(...a0, ...b0, ...b1, ...a1);
      m.quad(...a1, ...b1, ...b0, ...a0);
    }
}
const rail = k => (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1), w = 1.3;
  for (let i = 0; i < k * 5; i++) R.n();
  m.g = G.SOLID;
  lit(m, [236, 230, 220], 0, L.WHITE, 40);
  H.front(-w / 2, w / 2, 0, 2.3, .01, 0, 0, 1, 1, 170, 210);
  m.mat(L.METAL, [206, 208, 210], F.SHINY);
  for (const y of [1.14, 2.12]) {
    m.tube([[-w / 2 + .03, y, .30], [w / 2 - .03, y, .30]], .013, lod ? 4 : 6);
    for (const s of [1, -1]) m.tube([[s * (w / 2 - .08), y, .02], [s * (w / 2 - .08), y, .30]], .010, 4);
    const n = lod ? 7 : 15;
    let c = R.pick(CLOTHC);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + .10 + (i + .5) * (w - .2) / n + R.r(-.012, .012);
      if (R.chance(.45)) c = R.pick(CLOTHC);
      lit(m, sh(c, R.r(.88, 1.06)), 0, L.WHITE, 50);
      garment(m, x, y - .05, .30, 1.571 + R.r(-.30, .30), c, y > 2 ? R.r(.68, .86) : R.r(.60, .92), .44, k && y > 2, lod);
      if (!lod) {
        m.mat(L.METAL, [180, 182, 186], F.SHINY);
        m.tube([[x, y - .05, .30], [x, y + .012, .30]], .003, 3);
      }
    }
  }
};
P[KIT.RAIL] = rail(0);
P[KIT.RAIL2] = rail(1);
// dress form on a stand
P[KIT.MANN] = (m, R, lod) => {
  const n = lod ? 8 : 16;
  m.g = G.SOLID;
  const lathe = (K, c, f = 0) => {
    lit(m, c, f, L.WHITE, 50);
    let pv = null;
    for (const [y, rx, rz, dz] of K) {
      const r = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n * Math.PI * 2, C = Math.cos(t), S = Math.sin(t), l = Math.hypot(C / rx, S / rz) || 1;
        r.push(m.v(C * rx, y, dz + S * rz, C / rx / l, .12, S / rz / l, i / n, y));
      }
      if (pv) for (let i = 0; i < n; i++) {
        m.tri(pv[i], r[i], r[i + 1]);
        m.tri(pv[i], r[i + 1], pv[i + 1]);
      }
      pv = r;
    }
  };
  lathe([[1.36, .050, .050, .24], [1.42, .042, .044, .24], [1.48, .040, .042, .24], [1.485, .002, .002, .24]], [224, 208, 188]);
  lathe([[.62, .27, .22, .25], [.72, .235, .18, .25], [.86, .185, .135, .25], [.95, .165, .115, .25], [1.03, .130, .096, .25], [1.10, .138, .102, .25], [1.20, .165, .125, .265], [1.26, .168, .118, .26], [1.33, .165, .085, .24], [1.365, .10, .060, .24], [1.38, .052, .050, .24]], W, T);
  m.mat(L.METAL, [180, 160, 110], F.SHINY);
  m.tube([[0, .03, .25], [0, .66, .25]], .014, 6);
  m.cyl(0, 0, .25, .17, .025, .16, n, true);
};
// pay desk: panelled front, till, jars of sweets
P[KIT.COUNTER] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1), w = 1.4;
  m.g = G.SOLID;
  m.mat(L.WOOD, [196, 150, 106]);
  H.box(-w / 2, w / 2, 0, .92, .05, .50, 'fblr', .7, 170, 245);
  m.mat(L.WOOD, [236, 204, 160]);
  H.box(-w / 2 - .03, w / 2 + .03, .92, .96, .02, .55, 'fblrt', .6);
  if (!lod) {
    m.mat(L.WOOD, [150, 108, 74]);
    for (let i = 0; i < 3; i++) H.box(-w / 2 + .08 + i * .43, -w / 2 + .46 + i * .43, .14, .80, .50, .512, 'flrtu', .7);
  }
  lit(m, [44, 46, 52]);
  H.box(-.50, -.18, .96, 1.04, .12, .44, 'fblrt');
  H.q([-.48, 1.06, .34], [-.20, 1.06, .34], [-.20, 1.30, .24], [-.48, 1.30, .24]);
  H.q([-.20, 1.06, .33], [-.48, 1.06, .33], [-.48, 1.30, .23], [-.20, 1.30, .23]);
  lit(m, [120, 190, 226], 0, L.WHITE, 200);
  H.q([-.465, 1.078, .3435], [-.215, 1.078, .3435], [-.215, 1.285, .2535], [-.465, 1.285, .2535]);
  for (let i = 0; i < 4; i++) {
    const x = .06 + i * .155;
    lit(m, R.pick(GOODS), F.SHINY);
    m.cyl(x, .962, .30, .058, 1.10, .058, lod ? 6 : 10, true);
    lit(m, [196, 40, 36]);
    m.cyl(x, 1.10, .30, .052, 1.135, .052, lod ? 6 : 10, true);
  }
};
// noodle counter: steel bench, two steaming pots, glass case, bowls stacked behind
P[KIT.KITCHEN] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1), n = lod ? 9 : 18;
  m.g = G.SOLID;
  m.mat(L.METAL, [206, 212, 216], F.SHINY);
  H.box(-1.0, 1.0, .10, .82, .12, .72, 'fblr', .6, 190, 255);
  H.box(-1.03, 1.03, .82, .85, .08, .76, 'fblrt', .6);
  for (const [x, r, h] of [[-.62, .25, .36], [-.10, .20, .30]]) {
    m.mat(L.METAL, [226, 230, 232], F.SHINY);
    m.cyl(x, .85, .42, r, .85 + h, r, n, false);
    m.cyl(x, .85 + h, .42, r * 1.04, .87 + h, r * 1.04, n, false);
    lit(m, [176, 104, 44], F.SHINY);
    m.cyl(x, .84 + h - .04, .42, r, .85 + h - .03, r * .99, n, true);
    if (!lod) {
      m.mat(L.METAL, [200, 204, 206], F.SHINY);
      m.tube([[x + r * .3, .85 + h - .1, .42], [x + r * 1.05, 1.42 + h * .3, .34]], .010, 5);
    }
  }
  // case of toppings
  m.mat(L.METAL, [210, 60, 46]);
  H.box(.24, .98, 1.42, 1.47, .16, .70, 'fblrtu');
  for (const [x, z] of [[.26, .18], [.96, .18], [.26, .68], [.96, .68]]) H.box(x - .012, x + .012, .85, 1.42, z - .012, z + .012, 'fblr');
  for (let j = 0; j < 2; j++) {
    m.mat(L.METAL, [214, 218, 220], F.SHINY);
    if (j) H.box(.26, .96, 1.12, 1.13, .18, .60, 'ftu');
    for (let i = 0; i < 4; i++) {
      lit(m, R.pick([[190, 84, 50], [226, 196, 150], [110, 160, 60], [230, 140, 60], [170, 60, 44], [240, 226, 196]]), F.SHINY);
      if (lod) H.box(.30 + i * .165, .43 + i * .165, .85 + j * .28, .93 + j * .28, .26, .56, 'ft');
      else for (let q = 0; q < 5; q++) m.ball(.365 + i * .165 + (q & 1 ? .025 : -.025), .885 + j * .28, .28 + q * .06, .042, 7, 5, .8);
    }
  }
  // bowls and a price board on the wall
  for (let i = 0; i < 6; i++) {
    lit(m, [240, 240, 234], F.SHINY);
    for (let q = 0; q < (lod ? 1 : 4); q++) m.cyl(-.8 + i * .2, 1.62 + q * .045, .20, .045, 1.67 + q * .045, .085, lod ? 6 : 10, false);
  }
  m.mat(L.WOOD, [150, 112, 78]);
  H.box(-1, .45, 1.58, 1.61, .02, .34, 'fblrtu', .6);
  lit(m, [176, 34, 32]);
  H.box(-.98, .42, 1.92, 2.42, .01, .03, 'fblrt');
  lit(m, [250, 226, 150]);
  H.front(-.86, .30, 2.29, 2.36, .032);
  for (let i = 0; i < 4; i++) {
    lit(m, [248, 240, 226]);
    H.front(-.90, -.90 + R.r(.5, .8), 2.18 - i * .065, 2.205 - i * .065, .032);
    H.front(.14, .34, 2.18 - i * .065, 2.205 - i * .065, .032);
  }
};
// steel table and four plastic stools, laid for eating
P[KIT.SET] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1), n = lod ? 6 : 10;
  m.g = G.SOLID;
  m.mat(L.METAL, [212, 218, 222], F.SHINY);
  H.box(-.42, .42, .70, .725, .10, .70, 'fblrtu', .5);
  m.mat(L.METAL, [150, 154, 158]);
  for (const [x, z] of [[-.38, .14], [.38, .14], [.38, .66], [-.38, .66]]) m.tube([[x, 0, z], [x, .70, z]], .014, 4);
  for (const [x, z] of [[-.66, .26], [-.66, .56], [.66, .26], [.66, .56]]) {
    m.mat(L.WHITE, W, T);
    H.box(x - .14, x + .14, .42, .45, z - .14, z + .14, 'fblrtu');
    for (const s of [1, -1]) for (const q of [1, -1]) m.tube([[x + s * .15, 0, z + q * .15], [x + s * .115, .42, z + q * .115]], .017, 4);
    if (!lod) for (const s of [1, -1]) {
      H.box(x + s * .13 - .008, x + s * .13 + .008, .18, .21, z - .13, z + .13, 'fblrt');
      H.box(x - .13, x + .13, .18, .21, z + s * .13 - .008, z + s * .13 + .008, 'fblrt');
    }
  }
  lit(m, [150, 104, 60]);
  m.cyl(-.05, .725, .22, .042, .86, .046, n, true);
  if (!lod) {
    lit(m, [206, 170, 110]);
    for (let i = 0; i < 9; i++) m.tube([[-.05 + .018 * Math.cos(i * 2.4), .8, .22 + .018 * Math.sin(i * 2.4)], [-.05 + .05 * Math.cos(i * 2.4), .97, .22 + .05 * Math.sin(i * 2.4)]], .0032, 3);
  }
  bottle(m, .08, .725, .20, .027, .19, [60, 30, 18], [196, 36, 30], n);
  bottle(m, .15, .725, .22, .027, .18, [196, 40, 26], [36, 130, 60], n);
  lit(m, [240, 238, 230], F.SHINY);
  m.cyl(-.24, .725, .48, .045, .775, .082, n, false);
  m.cyl(.22, .725, .50, .045, .775, .082, n, false);
  lit(m, [204, 140, 70]);
  m.cyl(-.24, .755, .48, .07, .762, .072, n, true);
  m.cyl(.22, .755, .50, .07, .762, .072, n, true);
};
// chemist's cabinet: white, closely packed
P[KIT.MEDS] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1), w = 1.3, d = .30;
  frameBox(H, w, 2.2, d, [244, 248, 248], [236, 244, 246]);
  lit(m, [28, 140, 92], 0, L.WHITE, 150);
  H.box(-w / 2, w / 2, 2.06, 2.2, .01, d + .02, 'flrt');
  lit(m, W, 0, L.WHITE, 150);
  H.front(-.045, .045, 2.085, 2.175, d + .022);
  m.mat(L.WHITE, [28, 140, 92]);
  H.front(-.032, .032, 2.12, 2.14, d + .024);
  H.front(-.010, .010, 2.098, 2.162, d + .024);
  lit(m, [240, 246, 248], 0, L.WHITE, 40);
  H.box(-w / 2, w / 2, 0, .62, .01, d + .06, 'flrt', .5, 180, 240);
  if (!lod) {
    m.mat(L.METAL, [150, 156, 160], F.SHINY);
    for (const x of [-.36, -.06, .06, .36]) H.box(x - .008, x + .008, .28, .42, d + .06, d + .075, 'flrt');
  }
  for (let i = 0; i < 7; i++) {
    const y = .70 + i * .195;
    lit(m, [238, 244, 246], 0, L.WHITE, 40);
    H.box(-w / 2 + .02, w / 2 - .02, y - .014, y, .01, d, 'ftu', .5, 200, 200);
    const Q = { ...{ n: () => R.n(), i: q => R.i(q), chance: q => R.chance(q), r: (a, b) => R.r(a, b) }, pick: a => a === GOODS ? R.pick([[236, 240, 242], [236, 240, 242], [40, 110, 190], [40, 160, 190], [36, 150, 90], [214, 60, 50], [240, 200, 90], [120, 90, 170]]) : R.pick(a) };
    row(H, Q, -w / 2 + .04, w / 2 - .04, y, d - .03, .17, 'med', lod);
  }
};
// phones and watches under a lit counter
P[KIT.PHONES] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1), w = 1.3;
  m.g = G.SOLID;
  lit(m, [238, 242, 244], 0, L.WHITE, 60);
  H.box(-w / 2, w / 2, 0, .84, .02, .52, 'flr', .5, 190, 250);
  lit(m, [36, 96, 190], 0, L.WHITE, 200);
  H.box(-w / 2, w / 2, .06, .09, .52, .526, 'f');
  lit(m, [250, 252, 252], 0, L.WHITE, 160);
  H.q([-w / 2, .84, .52], [w / 2, .84, .52], [w / 2, .98, .04], [-w / 2, .98, .04]);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 9; i++) {
      const x = -w / 2 + .10 + i * .138, z = .45 - j * .155, y = .86 + (.52 - z) * .2917, t = .012, h = .13;
      m.mat(L.WHITE, R.pick([[24, 26, 30], [210, 212, 216], [30, 60, 120], [200, 176, 140]]), F.SHINY);
      const Q = (a, b, e) => [x + a, y + b * .2805 + e, z - b * .96];
      m.quad(...Q(-.034, -h / 2, t), ...Q(.034, -h / 2, t), ...Q(.034, h / 2, t), ...Q(-.034, h / 2, t));
      lit(m, R.pick([[60, 150, 240], [250, 170, 70], [90, 210, 150], [226, 100, 170], [150, 200, 250]]), 0, L.WHITE, 220);
      m.quad(...Q(-.030, -h / 2 + .006, t + .002), ...Q(.030, -h / 2 + .006, t + .002), ...Q(.030, h / 2 - .006, t + .002), ...Q(-.030, h / 2 - .006, t + .002));
    }
  // wall panel with hanging cases
  lit(m, [244, 246, 248], 0, L.WHITE, 70);
  H.front(-w / 2, w / 2, 1.1, 2.35, .012);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 9; i++) {
      const x = -w / 2 + .10 + i * .138, y = 1.18 + j * .28;
      lit(m, R.pick(GOODS));
      H.box(x - .042, x + .042, y, y + .18, .012, .035, lod ? 'f' : 'flrt');
      if (!lod) {
        lit(m, [240, 240, 236]);
        H.front(x - .042, x + .042, y + .18, y + .225, .03);
      }
    }
};
function wheelRing(m, x, y, z, r, t, n, a = 0) { // tyre standing on edge, axis along x
  const C = Math.cos(a), S = Math.sin(a);
  let pv = null;
  for (let i = 0; i <= n; i++) {
    const q = i / n * Math.PI * 2, cy = Math.sin(q), cz = Math.cos(q), rw = [];
    for (let k = 0; k <= 6; k++) {
      const w = k / 6 * Math.PI * 2, rr = r - t + t * Math.cos(w), xx = t * .9 * Math.sin(w), Z = cz * rr, nx = Math.sin(w), nz = cz * Math.cos(w);
      rw.push(m.v(x + xx * C + Z * S, y + cy * rr, z - xx * S + Z * C, nx * C + nz * S, cy * Math.cos(w), -nx * S + nz * C, i / n * 6, k / 6));
    }
    if (pv) for (let k = 0; k < 6; k++) {
      m.tri(pv[k], rw[k], rw[k + 1]);
      m.tri(pv[k], rw[k + 1], pv[k + 1]);
    }
    pv = rw;
  }
}
P[KIT.TYRES] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1), w = 1.4;
  m.g = G.SOLID;
  m.mat(L.METAL, [40, 90, 160]);
  for (const y of [.36, 1.08, 1.80]) for (const z of [.12, .42]) H.box(-w / 2, w / 2, y - .02, y + .02, z - .015, z + .015, 'fbtu');
  for (const s of [1, -1]) for (const z of [.12, .42]) H.box(s * w / 2 - .02, s * w / 2 + .02, 0, 2.2, z - .02, z + .02, 'fblr');
  for (let j = 0; j < 3; j++) {
    const n = lod ? 5 : 11;
    for (let i = 0; i < n; i++) {
      m.mat(L.WHITE, R.pick([[34, 34, 37], [40, 40, 42], [30, 30, 33]]));
      wheelRing(m, -w / 2 + .1 + i * (w - .2) / (n - 1), .36 + j * .72 + .235, .27, .29, .045, lod ? 9 : 18, R.r(-.08, .08));
    }
  }
};
P[KIT.BENCHT] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1), w = 1.5;
  m.g = G.SOLID;
  lit(m, [176, 140, 96], 0, L.WOOD, 30);
  H.front(-w / 2, w / 2, 1.05, 2.15, .012, 0, 0, 1, .7);
  m.mat(L.WOOD, [150, 116, 82]);
  H.box(-w / 2, w / 2, .82, .88, .02, .60, 'fblrtu', .7);
  for (const s of [1, -1]) for (const z of [.08, .54]) H.box(s * (w / 2 - .06) - .035, s * (w / 2 - .06) + .035, 0, .82, z - .035, z + .035, 'fblr');
  m.mat(L.WHITE, [190, 34, 30], F.SHINY);
  H.box(-.52, .02, .04, .70, .08, .54, 'flrt');
  m.mat(L.WHITE, [70, 16, 16]);
  if (!lod) for (let i = 1; i < 5; i++) H.box(-.50, 0, .04 + i * .132, .05 + i * .132, .54, .545, 'f');
  // spanners in a row, big to small, then screwdrivers
  for (let i = 0; i < 9; i++) {
    const x = -.62 + i * .085, h = .34 - i * .022;
    m.mat(L.METAL, [206, 210, 214], F.SHINY);
    H.box(x - .010, x + .010, 1.95 - h, 1.95, .014, .024, 'flr');
    if (!lod) {
      m.tube([[x, 1.955, .014], [x, 1.955, .028]], .022, 7);
      m.tube([[x, 1.95 - h, .014], [x, 1.95 - h, .028]], .020, 7);
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = .24 + i * .075;
    m.mat(L.METAL, [200, 204, 208], F.SHINY);
    m.tube([[x, 1.55, .03], [x, 1.74, .03]], .005, 4);
    lit(m, i & 1 ? [214, 44, 36] : [240, 180, 40], F.SHINY);
    m.tube([[x, 1.74, .03], [x, 1.86, .03]], .014, 6);
  }
  row(H, R, -w / 2 + .05, -.02, .88, .30, .3, 'bottle', lod);
  m.mat(L.METAL, [90, 94, 98]);
  H.box(.20, .48, .88, .96, .16, .34, 'fblrt');
  H.box(.24, .30, .96, 1.06, .18, .32, 'fblrt');
  H.box(.36, .42, .96, 1.06, .18, .32, 'fblrt');
};
// coffee bar: slatted counter, machine, cups, bulbs on cords, shelf of jars
P[KIT.BAR] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1), w = 1.9, n = lod ? 7 : 12;
  m.g = G.SOLID;
  m.mat(L.WOOD, [120, 82, 54]);
  H.box(-w / 2, w / 2, 0, 1.02, .55, 1.0, 'fblr', .7, 170, 245);
  m.mat(L.WOOD, [176, 128, 84]);
  if (!lod) for (let i = 0; i < 19; i++) H.box(-w / 2 + .02 + i * .1, -w / 2 + .075 + i * .1, .06, .96, 1.0, 1.018, 'flr', .8);
  m.mat(L.WOOD, [232, 196, 148]);
  H.box(-w / 2 - .04, w / 2 + .04, 1.02, 1.07, .50, 1.08, 'fblrtu', .6);
  m.mat(L.METAL, [196, 200, 204], F.SHINY);
  H.box(-.80, -.22, 1.07, 1.44, .60, .92, 'fblrt');
  m.mat(L.WHITE, [30, 30, 33], F.SHINY);
  H.box(-.76, -.26, 1.13, 1.30, .92, .925, 'f');
  if (!lod) for (const x of [-.64, -.38]) m.tube([[x, 1.30, .93], [x, 1.30, 1.02]], .016, 6);
  for (let i = 0; i < 7; i++) {
    lit(m, i < 4 ? [240, 238, 230] : [206, 150, 90], F.SHINY);
    m.cyl(.02 + i * .10, 1.07, .74 + (i & 1) * .12, .026, 1.18, .036, n, false);
    lit(m, i & 1 ? [110, 66, 36] : [230, 196, 150]);
    m.cyl(.02 + i * .10, 1.145, .74 + (i & 1) * .12, .031, 1.15, .032, n, true);
  }
  m.mat(L.WOOD, [140, 98, 64]);
  for (const y of [1.55, 1.95]) {
    H.box(-w / 2, w / 2, y, y + .03, .01, .26, 'fblrtu', .6);
    for (let i = 0; i < 11; i++) {
      lit(m, R.pick([[70, 40, 24], [196, 156, 100], [226, 220, 206], [60, 96, 70], [180, 60, 40], [120, 76, 44]]), F.SHINY);
      m.cyl(-w / 2 + .12 + i * .168, y + .03, .14, .052, y + .17, .052, n, false);
      m.mat(L.WOOD, [200, 160, 112]);
      m.cyl(-w / 2 + .12 + i * .168, y + .17, .14, .054, y + .20, .054, n, true);
      m.mat(L.WOOD, [140, 98, 64]);
    }
  }
  for (const x of [-.6, 0, .6]) {
    m.mat(L.WHITE, [26, 26, 28]);
    m.tube([[x, 2.8, .80], [x, 2.16, .80]], .005, 3);
    m.cyl(x, 2.08, .80, .11, 2.18, .02, n, false);
    lit(m, [255, 214, 140], 0, L.WHITE, 255);
    m.ball(x, 2.07, .80, .045, n, 6);
  }
};
// tube light and ceiling fan; y = 0 is the ceiling
P[KIT.CEIL] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1);
  m.g = G.SOLID;
  m.mat(L.WHITE, [236, 236, 232]);
  H.box(-.62, .62, -.05, 0, -.03, .03, 'fblr');
  lit(m, [246, 250, 255], 0, L.WHITE, 255);
  m.tube([[-.58, -.07, 0], [.58, -.07, 0]], .017, 6);
  m.mat(L.WHITE, [236, 234, 226]);
  m.cyl(0, -.34, .75, .010, 0, .010, 5, false);
  m.cyl(0, -.42, .75, .09, -.34, .06, 10, true);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + .4, c = Math.cos(a), s = Math.sin(a), q = (l, w) => [c * l - s * w, -.385 + w * .12, .75 + s * l + c * w];
    m.quad(...q(.08, -.03), ...q(.60, -.065), ...q(.60, .065), ...q(.08, .03));
    m.quad(...q(.08, .03), ...q(.60, .065), ...q(.60, -.065), ...q(.08, -.03));
  }
};
// open sacks of rice and beans with price cards
P[KIT.SACKS] = (m, R, lod) => {
  const n = lod ? 8 : 14, H = new Frame(m, 0, 0, 0, 1);
  m.g = G.SOLID;
  const G2 = [[240, 234, 214], [232, 220, 180], [96, 130, 60], [150, 60, 40], [214, 170, 90], [60, 44, 40]];
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 3; i++) {
      const x = -.46 + i * .46, z = .26 + j * .42, h = j ? .36 : .56, r = .19;
      lit(m, j ^ i & 1 ? [226, 220, 204] : [206, 196, 170], 0, L.WHITE, 40);
      m.cyl(x, 0, z, r * .92, h * .6, r * 1.06, n, false);
      m.cyl(x, h * .6, z, r * 1.06, h, r * .96, n, false);
      m.tube(Array.from({ length: n + 1 }, (_, k) => [x + Math.cos(k / n * 6.2832) * r * .96, h, z + Math.sin(k / n * 6.2832) * r * .96]), .022, 5);
      lit(m, G2[(i + j * 3) % 6]);
      m.cyl(x, h - .03, z, r * .95, h + .05, r * .25, n, true);
      if (!lod) {
        lit(m, [248, 236, 120]);
        H.q([x - .06, h + .06, z + .02], [x + .06, h + .06, z + .02], [x + .06, h + .15, z - .01], [x - .06, h + .15, z - .01]);
        lit(m, [200, 30, 30]);
        H.q([x - .04, h + .09, z + .013], [x + .04, h + .09, z + .013], [x + .04, h + .115, z + .005], [x - .04, h + .115, z + .005]);
      }
    }
};
export const KITS = P;

// furnish one open shop. H: shop frame (u along the street, v outwards), room from u = a to b and v = -dp to 0, ceiling at oh
export function furnish(H, R, out, cat, a, b, dp, oh) {
  const w = b - a, y = H.y + .12, face = Math.atan2(H.fx, H.fz), tints = [[190, 40, 40], [30, 90, 170], [40, 130, 80], [230, 180, 50], [236, 232, 224], [120, 60, 110], [226, 130, 150]];
  const put = (id, u, v, ang = 0, s = 1, c = R.pick(tints), dy = 0) => out.push(id, H.X(u, v), y + dy, H.Z(u, v), face + ang, s, c[0] * 65536 + c[1] * 256 + c[2], 0);
  const K = KIT, back = (id, wd, gap = .04, alt) => { // line the back wall
    const n = Math.max(1, Math.floor((w - .1) / (wd + gap))), o = (w - n * (wd + gap)) / 2;
    for (let i = 0; i < n; i++) put(alt && (i & 1) ? alt : id, a + o + (i + .5) * (wd + gap), -dp + .02);
    return n;
  };
  const side = (id, sgn, wd, from = 0, max = 9, alt) => { // line a side wall, from the back forwards
    const n = Math.min(max, Math.floor((dp - .45 - from) / wd));
    for (let i = 0; i < n; i++) put(alt && (i & 1) ? alt : id, sgn < 0 ? a + .02 : b - .02, -dp + .45 + from + (i + .5) * wd, sgn < 0 ? 1.5708 : -1.5708);
  };
  const s = R.chance(.5) ? 1 : -1;
  for (let i = 0, n = w > 4.6 ? 2 : 1; i < n; i++) put(K.CEIL, a + w * (i + .5) / n, -dp * .55, 0, 1, W, oh - .12 - .02);
  if (cat === 1 || cat === 0) {
    back(K.SHELF, 1.3, .03, K.SHELF2);
    side(K.SHELF2, s, 1.3);
    side(K.SHELF, -s, 1.3, 0, 1);
    put(K.FRIDGE, s > 0 ? a + .02 : b - .02, -.62, s > 0 ? 1.5708 : -1.5708);
    if (w > 3.4) put(R.chance(.5) ? K.SACKS : K.COUNTER, (a + b) / 2 - s * w * .08, -1.25, R.chance(.5) ? 0 : 0);
  } else if (cat === 2) {
    back(K.RAIL, 1.3, .03, K.RAIL2);
    side(K.RAIL2, s, 1.3, 0, 2, K.RAIL);
    side(K.RAIL, -s, 1.3, 0, 1);
    for (let i = 0, n = Math.max(2, Math.floor(w / 1.5)); i < n; i++) put(K.MANN, a + w * (i + .5) / n, -.62 - (i & 1) * .22, R.r(-.4, .4));
  } else if (cat === 3) {
    put(K.KITCHEN, s > 0 ? a + 1.12 : b - 1.12, -dp + .02);
    if (w > 3.6) put(K.FRIDGE, s > 0 ? b - .45 : a + .45, -dp + .02);
    for (let i = 0, n = Math.max(1, Math.floor(w / 1.75)); i < n; i++) put(K.SET, a + w * (i + .5) / n, -1.35 + R.r(-.08, .08), R.r(-.06, .06), 1, R.pick([[190, 34, 34], [28, 90, 176], [36, 128, 76]]));
  } else if (cat === 4) {
    back(K.MEDS, 1.3, .02);
    side(K.MEDS, s, 1.3, 0, 2);
    put(K.PHONES, (a + b) / 2, -1.45, 0, 1);
    out.length -= 8; // the chemist's desk is the plain one
    put(K.COUNTER, (a + b) / 2, -1.5);
  } else if (cat === 5) {
    back(K.PHONES, 1.3, .03);
    side(K.PHONES, s, 1.3, 0, 2);
    put(K.COUNTER, (a + b) / 2 - s * w * .12, -1.2);
  } else if (cat === 6) {
    put(K.TYRES, s > 0 ? a + .78 : b - .78, -dp + .02);
    put(K.BENCHT, s > 0 ? b - .82 : a + .82, -dp + .02);
    side(K.SHELF2, s, 1.3, .1, 1);
    side(K.TYRES, -s, 1.45, .3, 1);
  } else {
    put(K.BAR, s > 0 ? a + 1.05 : b - 1.05, -dp + .02);
    if (w > 3.4) put(K.FRIDGE, s > 0 ? b - .45 : a + .45, -dp + .02);
    for (let i = 0, n = Math.max(1, Math.floor(w / 1.8)); i < n; i++) put(K.SET, a + w * (i + .5) / n, -.98 + R.r(-.06, .06), R.r(-.1, .1), 1, R.pick([[190, 34, 34], [28, 90, 176], [36, 128, 76], [120, 80, 50]]));
  }
}
