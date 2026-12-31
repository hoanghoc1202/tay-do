// Furniture of a hypermarket: long shelves by trade, fruit and vegetable stands, ice tables, chillers, bread racks,
// tills, trolleys, New Year stands, arcade machines. Same rules as shopkit.js: back at z = 0, facing +z.
import { L } from './layers.js';
import { F, G, Frame } from './mesh.js';
import { TAGS } from './godata.js';
import { lit, sh, bottle, can, pack, pouch } from './shopkit.js';
const W = [255, 255, 255], { sin, cos, PI, min, max, sqrt } = Math, TAU = PI * 2, IT = F.ATLAS;
const ids = ['G_MI', 'G_GAO', 'G_SNACK', 'G_NUOC', 'G_TRA', 'G_GIAT', 'G_GOI', 'G_NHA', 'END', 'ROUND', 'BIG', 'LONG', 'LEAFY', 'DRAGON', 'BANANA', 'MEAT', 'FISH', 'C_VEG', 'C_MEAT', 'C_MILK', 'C_COLD', 'FREEZE', 'BREAD', 'LOAF', 'OVEN', 'TROLLEY', 'DELI', 'CHECK', 'SELF', 'CART', 'CARTS', 'BASKETS', 'JARS', 'CANDY', 'GIFT', 'MAI', 'GOAT', 'LANT', 'CLAW', 'ARC', 'RACE', 'WASH', 'TVS', 'LUGG', 'BED', 'BOOKS', 'LOCK', 'SCALE', 'TANK', 'BAR', 'RIDE', 'BALE'];
export const GK = Object.fromEntries(ids.map((n, i) => [n, 171 + i]));
const P = {};
const fr = m => new Frame(m, 0, 0, 0, 1);
const steel = m => m.mat(L.WHITE, [198, 202, 208], F.SHINY), black = m => m.mat(L.WHITE, [34, 35, 38], F.SHINY);
const strip = (H, x0, x1, y, z, R, k, h = .036) => { // price tags along a shelf edge, k: whose prices
  const r = (R.i(8), TAGS.indexOf(k)), a = R.i(4) / 8, n = (x1 - x0) / .11 / 8;
  H.m.mat(L.GOT, W, F.SIGN, 60);
  H.front(x0, x1, y - h, y + .008, z, a, 1 - (r + 1) / 16, a + n, 1 - r / 16);
};
const print = (H, k, x0, x1, y0, y1, z, e = 46) => { // one of the four printed skirts
  H.m.mat(L.GOS, W, F.SIGN, e);
  const q = (x1 - x0) / ((y1 - y0) * 4);
  H.front(x0, x1, y0, y1, z, 0, 1 - (k + .985) / 4, q, 1 - (k + .015) / 4);
};
const card = (H, k, x, y, w, z, e = 90) => { // a price card on a stalk
  H.m.mat(L.GOP0, W, F.SIGN, e);
  const c = k % 4, r = k >> 2;
  H.front(x - w / 2, x + w / 2, y, y + w * 2, z, c / 4 + .002, 1 - (r + 1) / 2 + .002, (c + 1) / 4 - .002, 1 - r / 2 - .002);
};
const blob = (m, x, y, z, rx, ry, rz, a = 0, n = 7, k = 4) => { // lying egg shape along x turned by a
  const c = cos(a), s = sin(a), N = 6, Q = [];
  for (let i = 0; i <= N; i++) { const t = -1 + 2 * i / N; Q.push([x + c * t * rx, y, z - s * t * rx]); }
  m.tube(Q, t => max(.004, sqrt(max(0, 1 - (t * 2 - 1) ** 2)) * ry), n);
};
const pal = {
  mi: [[214, 30, 34], [240, 176, 30], [232, 96, 30], [52, 140, 70], [250, 214, 80], [190, 24, 60]], gao: [[238, 226, 190], [60, 130, 70], [236, 180, 50], [180, 40, 34], [120, 52, 28], [246, 200, 80], [60, 34, 24], [200, 90, 40]],
  snack: [[250, 196, 30], [230, 50, 50], [60, 160, 80], [40, 110, 200], [240, 120, 170], [150, 80, 180], [250, 130, 40]], nuoc: [[200, 24, 30], [30, 90, 180], [60, 160, 70], [250, 150, 30], [230, 236, 240], [20, 20, 24]],
  tra: [[96, 56, 34], [40, 110, 70], [220, 180, 90], [200, 40, 40], [240, 236, 226], [50, 90, 170]], giat: [[40, 110, 210], [240, 60, 140], [120, 60, 190], [250, 180, 40], [40, 170, 150], [240, 90, 40]],
  goi: [[250, 248, 246], [60, 150, 190], [230, 130, 160], [40, 60, 110], [120, 180, 90], [210, 170, 90]], nha: [[210, 60, 50], [90, 150, 180], [230, 230, 226], [110, 170, 110], [240, 190, 70], [60, 62, 68]]
};
// one shelf filled with the same thing several times over, in the colours of its trade
function face(H, R, x0, x1, y, z, top, kind, C, lod) {
  const m = H.m;
  let x = x0;
  while (x < x1 - .05) {
    const k = Array.isArray(kind) ? R.pick(kind) : kind, c = R.pick(C), c2 = R.pick(C),
      w = { can: .068, bottle: R.r(.07, .09), jug: R.r(.13, .17), pouch: R.r(.14, .18), box: R.r(.10, .20), bag: R.r(.20, .27), pan: .27, bowl: .17, tub: .13 }[k], h = min(top * .94, { can: .12, bottle: R.r(.22, .30), jug: R.r(.24, .31), pouch: R.r(.19, .25), box: R.r(.18, .29), bag: .28, pan: .28, bowl: .09, tub: .14 }[k]), n = min(2 + R.i(4), Math.floor((x1 - x + .02) / w));
    if (n < 1) break;
    if (lod) {
      lit(m, c); H.box(x, x + n * w - .015, y, y + h, z - .14, z, 'ft');
      lit(m, k === 'pouch' || k === 'box' ? c2 : [240, 238, 230]); H.front(x + .01, x + n * w - .025, y + h * .3, y + h * .62, z + .004);
      x += n * w + .01; continue;
    }
    const s = R.n() * 1e9 | 0, same = { r: (a, b) => a + (b - a) * (s % 97 / 97), chance: p => s % 89 / 89 < p, pick: a => a[s % a.length] };
    for (let i = 0; i < n; i++) {
      if (R.chance(.03)) continue;
      const u = x + (i + .5) * w, dz = R.r(-.012, .006);
      if (k === 'can') for (let j = 0; j < 2 && (j + 1) * h < top; j++) can(m, u, y + j * h, z - .04 + dz, .031, h, c, 8);
      else if (k === 'bottle') bottle(m, u, y, z - .045 + dz, w * .44, h, c, c2, 8);
      else if (k === 'jug') { // detergent, cooking oil: flat shoulders, a grip, a big label
        lit(m, c, F.SHINY); H.box(u - w * .44, u + w * .44, y, y + h * .7, z - .1 + dz, z + dz, 'flr');
        H.q([u - w * .44, y + h * .7, z + dz], [u + w * .44, y + h * .7, z + dz], [u + w * .16, y + h * .88, z - .03 + dz], [u - w * .16, y + h * .88, z - .03 + dz]);
        lit(m, c2); H.box(u - w * .15, u + w * .15, y + h * .86, y + h, z - .075 + dz, z - .028 + dz, 'flrt');
        lit(m, [250, 248, 240]); H.front(u - w * .34, u + w * .34, y + h * .14, y + h * .56, z + .003 + dz);
        lit(m, c2); H.front(u - w * .28, u + w * .28, y + h * .3, y + h * .46, z + .005 + dz);
      } else if (k === 'pouch') pouch(H, u, y, z - .05 + dz, w * .95, h, c);
      else if (k === 'bag') { lit(m, c); blob(m, u, y + h * .5, z - .07, h * .001 + w * .47, .075, 0, 0, 7); H.box(u - w * .45, u + w * .45, y, y + h * .92, z - .10, z - .01, 'flrt'); lit(m, c2); H.front(u - w * .32, u + w * .32, y + h * .22, y + h * .7, z - .007); lit(m, [250, 246, 230]); H.front(u - w * .22, u + w * .22, y + h * .4, y + h * .55, z - .005); }
      else if (k === 'pan') { m.mat(L.WHITE, sh(c, .8), F.SHINY); m.ball(u, y + .13, z - .03, .125, 12, 6, 1); m.mat(L.WHITE, [40, 40, 44]); H.box(u - .012, u + .012, y + .24, y + h + .05, z - .03, z - .012, 'flr'); }
      else if (k === 'bowl') { m.mat(L.WHITE, c, F.SHINY); for (let j = 0; j < 3; j++) m.cyl(u, y + j * .035, z - .08, .04, y + .07 + j * .035, .078, 10, j > 1); }
      else if (k === 'tub') { lit(m, c, F.SHINY); m.cyl(u, y, z - .06, .055, y + h * .85, .058, 10, false); lit(m, c2); m.cyl(u, y + h * .85, z - .06, .061, y + h, .061, 10, true); lit(m, [250, 246, 236]); m.cyl(u, y + h * .25, z - .06, .0585, y + h * .6, .0585, 10, false); }
      else pack(H, u, y, z + dz, w * .96, h, .14, c, same);
    }
    x += n * w + .012;
  }
}
const gondola = (C, K, seed) => (m, R, lod) => { // seed: also the number of its aisle
  const H = fr(m), w = 1.35, d = .44, h = 1.86, Y = [.14, .50, .84, 1.16, 1.48];
  for (let i = 0; i < seed * 11; i++) R.n();
  m.g = G.SOLID;
  lit(m, [236, 236, 232], 0, L.WHITE, 40);
  H.front(-w / 2, w / 2, .1, h, .012, 0, 0, 1, 1, 160, 220);
  m.mat(L.WHITE, [210, 212, 214]);
  H.box(-w / 2, w / 2, 0, .12, 0, d + .02, 'fblrt', .5, 150, 210);
  for (const s of [-1, 1]) H.box(s * w / 2 - .012, s * w / 2 + .012, .1, h, 0, .05, 'flrt');
  lit(m, [214, 32, 42], 0, L.WHITE, 60);
  H.box(-w / 2, w / 2, h, h + .05, 0, .04, 'fblrt');
  Y.forEach((y, i) => {
    const dd = i ? d - .04 : d;
    if (i) { m.mat(L.WHITE, [226, 228, 230]); H.box(-w / 2 + .01, w / 2 - .01, y - .02, y, .012, dd, 'ftu', .5, 200, 200); }
    strip(H, -w / 2 + .01, w / 2 - .01, y, dd + .004, R, TAGS[seed - 1]);
    face(H, R, -w / 2 + .03, w / 2 - .02, y, dd - .02, (Y[i + 1] ?? 1.9) - y - .03, K[i], C, lod);
  });
};
P[GK.G_MI] = gondola(pal.mi, ['box', 'pouch', 'pouch', 'tub', 'pouch'], 1);
P[GK.G_GAO] = gondola(pal.gao, ['bag', 'jug', 'bottle', 'bottle', 'pouch'], 2);
P[GK.G_SNACK] = gondola(pal.snack, ['box', 'pouch', 'pouch', ['box', 'tub'], 'pouch'], 3);
P[GK.G_NUOC] = gondola(pal.nuoc, ['box', 'bottle', 'bottle', 'can', 'can'], 4);
P[GK.G_TRA] = gondola(pal.tra, ['box', ['box', 'tub'], 'tub', 'pouch', ['box', 'tub']], 5);
P[GK.G_GIAT] = gondola(pal.giat, ['bag', 'jug', 'jug', 'bottle', 'pouch'], 6);
P[GK.G_GOI] = gondola(pal.goi, ['jug', 'bottle', 'bottle', ['tub', 'box'], 'box'], 7);
P[GK.G_NHA] = gondola(pal.nha, ['box', 'pan', 'bowl', ['bowl', 'tub'], ['tub', 'box']], 8);
P[GK.END] = (m, R, lod) => { // end of an aisle: a stack of one offer under a big card
  const H = fr(m), w = 1.0, c = [[200, 24, 30], [250, 190, 30], [40, 110, 200]][0];
  m.g = G.SOLID;
  m.mat(L.WHITE, [212, 32, 42]); H.box(-w / 2, w / 2, 0, 1.95, 0, .06, 'fblrt');
  print(H, 3, -w / 2, w / 2, 0, .25, .562); m.mat(L.WHITE, [190, 26, 34]); H.box(-w / 2, w / 2, 0, .25, .06, .56, 'lrt');
  for (let k = 0; k < 4; k++) {
    const y = .25 + k * .33;
    if (k) { m.mat(L.WHITE, [230, 230, 228]); H.box(-w / 2, w / 2, y - .02, y, .06, .5, 'fltru'); strip(H, -w / 2, w / 2, y, .504, R, 'snack'); }
    face(H, R, -w / 2 + .03, w / 2 - .02, y, .48, .3, k & 1 ? 'tub' : 'box', [c, [250, 190, 30], [240, 240, 236]], lod);
  }
  lit(m, [255, 212, 30], 0, L.WHITE, 90); H.box(-w / 2, w / 2, 1.62, 1.95, .05, .1, 'flrtu');
  m.mat(L.GOB2, W, F.SIGN, 90); H.front(-w / 2 + .02, w / 2 - .02, 1.72, 1.85, .104, 0, 1 - 1.98 / 8, 1, 1 - 1.02 / 8);
};
// ---- fruit and vegetables: a sloping timber tray on a printed base
const stand = (m, H, R, lod, k = 0) => {
  const w = .6;
  m.g = G.SOLID;
  m.mat(L.WHITE, [44, 44, 46]); H.box(-w, w, 0, .1, 0, .96, 'flr');
  m.mat(L.WHITE, [246, 244, 238]); H.box(-w, w, .1, .66, 0, .98, 'lr');
  print(H, k, -w, w, .1, .66, .982);
  lit(m, [206, 156, 96], 0, L.WOOD, 20);
  H.box(-w, w, .64, .84, .96, 1.0, 'fblrt', .8);
  for (const s of [-1, 1]) H.q(...(s > 0 ? [[w, .64, 1], [w, .64, 0], [w, 1.24, 0], [w, .84, 1]] : [[-w, .64, 0], [-w, .64, 1], [-w, .84, 1], [-w, 1.24, 0]]), 0, 0, 1, 1);
  for (const s of [-1, 1]) H.q(...(s < 0 ? [[-w + .03, .64, 1], [-w + .03, .64, 0], [-w + .03, 1.24, 0], [-w + .03, .84, 1]] : [[w - .03, .64, 0], [w - .03, .64, 1], [w - .03, .84, 1], [w - .03, 1.24, 0]]), 0, 0, 1, 1);
  for (const s of [-1, 1]) H.q([s * w - (s > 0 ? .03 : 0), .84, 1], [s * w + (s < 0 ? .03 : 0), .84, 1], [s * w + (s < 0 ? .03 : 0), 1.24, 0], [s * w - (s > 0 ? .03 : 0), 1.24, 0], 0, 0, 1, 1);
  H.box(-w, w, .64, 1.24, 0, .03, 'fbt', .8);
  m.mat(L.WHITE, [58, 46, 34]); H.q([-w + .03, .70, .97], [w - .03, .70, .97], [w - .03, 1.04, .03], [-w + .03, 1.04, .03]);
  if (!lod) { // slate on a stem; the price on it is hung by gobuild.js, which knows what lies here
    m.mat(L.METAL, [40, 40, 42]); H.box(.3, .312, 1.2, 1.42, .02, .032, 'flr');
    lit(m, [255, 214, 40], 0, L.WHITE, 80); H.box(.16, .45, 1.40, 1.60, .02, .034, 'fblrt');
  }
};
const bed = z => .73 + (1 - z) * .345; // height of the slope
const heap = (r, dx, dz, layers, f) => (m, R, lod) => {
  const H = fr(m); stand(m, H, R, lod);
  const k = lod ? 1.7 : 1, L0 = lod ? 1 : layers;
  for (let l = 0; l < L0; l++) for (let z = .90 - l * dz * .4 * k; z > .08 + l * dz * .3; z -= dz * k) for (let x = -.55 + dx * k * .5 + (l & 1) * dx * .4; x < .56 - dx * .3; x += dx * k)
    f(m, x + R.r(-.2, .2) * dx, bed(z) + r * .55 + l * r * 1.15, z + R.r(-.15, .15) * dz, R, lod, k);
};
const tinted = (m, R, lo = 218, f = F.SHINY) => { const v = lo + R.i(255 - lo); m.mat(L.WHITE, [v, v, v], IT | f); };
P[GK.ROUND] = heap(.052, .108, .108, 2, (m, x, y, z, R, lod, k) => { tinted(m, R); m.ball(x, y, z, .054 * k * R.r(.92, 1.06), lod ? 6 : 9, lod ? 4 : 6, .92); if (!lod) { m.mat(L.WHITE, [84, 110, 50]); m.ball(x, y + .05, z, .009, 4, 3); } });
P[GK.BIG] = heap(.105, .215, .215, 2, (m, x, y, z, R, lod, k) => { // cabbages, melons
  tinted(m, R, 214, 0); m.ball(x, y, z, .108 * R.r(.9, 1.08) * (lod ? 1.3 : 1), lod ? 7 : 12, lod ? 4 : 8, .86);
  if (lod) return;
  const a0 = R.r(0, 6);
  for (let j = 0; j < 5; j++) { const a = a0 + j * TAU / 5, w = .055, q = (t, s) => { const p = -.4 + t * 1.7, r = .113; return [x + cos(a + s * w / r * .9) * cos(p) * r, y + sin(p) * r * .86, z + sin(a + s * w / r * .9) * cos(p) * r]; };
    m.mat(L.WHITE, j & 1 ? [255, 255, 240] : [206, 222, 196], IT); for (const [s0, s1] of [[-.12, .12]]) for (let i = 0; i < 4; i++) { const A = q(i / 4, s0), B = q(i / 4, s1), C = q((i + 1) / 4, s1), D = q((i + 1) / 4, s0); m.quad(...A, ...B, ...C, ...D); m.quad(...B, ...A, ...D, ...C); } }
});
P[GK.LONG] = heap(.026, .30, .056, 3, (m, x, y, z, R, lod, k) => { tinted(m, R, 205); blob(m, x, y, z, .145, .027 * k, 0, R.r(-.16, .16), lod ? 4 : 7); if (!lod) { m.mat(L.WHITE, [92, 120, 54]); m.ball(x - .145, y, z, .010, 4, 3); } });
P[GK.LEAFY] = heap(.04, .16, .19, 2, (m, x, y, z, R, lod, k) => {
  const n = lod ? 4 : 11;
  m.mat(L.WHITE, [236, 244, 214]); blob(m, x, y - .01, z + .07, .02, .024, 0, PI / 2, 5);
  for (let i = 0; i < n; i++) { const a = -1.2 + 2.4 * i / (n - 1) + R.r(-.2, .2), l = R.r(.10, .17), h = R.r(.03, .10), w = R.r(.022, .04) * (lod ? 2 : 1), dx = sin(a) * l * .8, dz = -cos(a) * l; tinted(m, R, 176, 0);
    const A = [x, y, z + .05], B = [x + dx * .6 - w, y + h, z + .05 + dz * .6], C = [x + dx, y + h * .7, z + .05 + dz], D = [x + dx * .6 + w, y + h, z + .05 + dz * .6]; m.quad(...A, ...B, ...C, ...D); m.quad(...A, ...D, ...C, ...B); }
});
P[GK.DRAGON] = heap(.062, .135, .15, 2, (m, x, y, z, R, lod, k) => {
  lit(m, sh([226, 44, 116], R.r(.86, 1.08)), F.SHINY); m.ball(x, y, z, .064 * k, lod ? 6 : 10, lod ? 4 : 6, .9);
  if (!lod) for (let i = 0; i < 9; i++) { const a = i * 2.4, e = -.5 + i * .19, c = cos(e), p = [x + cos(a) * c * .06, y + sin(e) * .055, z + sin(a) * c * .06], q = [x + cos(a) * c * .098, y + sin(e) * .055 + .032, z + sin(a) * c * .098], s = .014; lit(m, [146, 196, 74]); m.quad(p[0] - sin(a) * s, p[1], p[2] + cos(a) * s, p[0] + sin(a) * s, p[1], p[2] - cos(a) * s, ...q, ...q); m.quad(p[0] + sin(a) * s, p[1], p[2] - cos(a) * s, p[0] - sin(a) * s, p[1], p[2] + cos(a) * s, ...q, ...q); }
});
P[GK.BANANA] = heap(.03, .24, .17, 2, (m, x, y, z, R, lod) => {
  for (let i = 0; i < (lod ? 3 : 6); i++) { const o = (i - 2.5) * .032 * (lod ? 2 : 1), q = R.r(-.01, .01); lit(m, sh([248, 206, 50], R.r(.9, 1.05)), F.SHINY);
    m.tube([[x + o * .5, y + .05, z - .07], [x + o * .9, y + .045 + q, z - .03], [x + o * 1.1, y + .02 + q, z + .02], [x + o * 1.15, y - .015 + q, z + .065]], t => .019 * (.45 + sin(t * PI * .9 + .2) * .75), lod ? 4 : 6); }
  m.mat(L.WHITE, [112, 124, 50]); m.ball(x, y + .055, z - .08, .022, 6, 4);
});
// ---- counters
const tub = (m, H, w, k) => { // stainless body with a printed front and low glass
  m.g = G.SOLID;
  m.mat(L.WHITE, [44, 44, 46]); H.box(-w, w, 0, .1, .04, 1.0, 'flr');
  steel(m); H.box(-w, w, .1, .86, 0, 1.02, 'blr', .5); H.box(-w, w, .80, .88, 1.0, 1.06, 'fblrtu');
  print(H, k, -w, w, .1, .80, 1.022);
  steel(m); H.box(-w, w, .86, 1.02, 0, .04, 'fbtlr');
};
P[GK.MEAT] = (m, R, lod) => {
  const H = fr(m), w = .7; tub(m, H, w, 3);
  lit(m, [236, 238, 240], 0, L.WHITE, 60); H.q([-w, .80, 1.0], [w, .80, 1.0], [w, .96, .04], [-w, .96, .04]);
  for (let j = 0; j < (lod ? 4 : 7); j++) for (let i = 0; i < (lod ? 5 : 9); i++) {
    const k = lod ? 1.7 : 1, x = -w + .08 + i * .155 * k + R.r(-.03, .03), z = .10 + j * .13 * k + R.r(-.02, .02), y = .97 - z * .16, t = (i * 9 / (lod ? 5 : 9) / 3 | 0), a = R.r(-.6, .6);
    const c = sh([[226, 122, 118], [206, 74, 76], [240, 168, 152]][t], R.r(.88, 1.08));
    lit(m, c, F.SHINY); blob(m, x, y, z, .085 * k, .042, 0, a, lod ? 4 : 7);
    if (lod) continue;
    lit(m, [252, 232, 222], F.SHINY); blob(m, x + .006, y + .031, z + .030, .066, .013, 0, a, 5); if (t < 2) { lit(m, sh(c, .82), F.SHINY); blob(m, x - .01, y + .034, z - .004, .05, .014, 0, a, 5); }
    if (t === 2) { lit(m, sh(c, .9), F.SHINY); blob(m, x - .02, y + .03, z - .02, .05, .03, 0, a + 1.2, 6); }
  }
  for (let i = 0; i < (lod ? 8 : 34); i++) { const x = R.r(-w + .03, w - .03), z = i & 1 ? .96 : R.r(.08, .9), y = .99 - z * .16; lit(m, sh([92, 168, 52], R.r(.75, 1.2))); m.ball(x, y, z, lod ? .05 : .028, 5, 3); }
 
  m.mat(L.WHITE, [196, 226, 222], F.SHINY); H.box(-w, w, 1.115, 1.125, 1.075, 1.09, 'fblrt');
  if (!lod) { m.mat(L.WHITE, [30, 30, 32]); H.box(-.3, -.1, 1.0, 1.13, .5, .51, 'fbt'); m.mat(L.GOT1, W, F.SIGN, 80); H.front(-.29, -.11, 1.01, 1.12, .513, .002, .252, .248, .373); }
};
P[GK.FISH] = (m, R, lod) => {
  const H = fr(m), w = .7; tub(m, H, w, 1);
  for (let i = 0; i < (lod ? 40 : 190); i++) { const x = R.r(-w + .02, w - .02), z = R.r(.06, .98); lit(m, sh([226, 240, 250], R.r(.92, 1.04)), F.SHINY, L.WHITE, 60); m.ball(x, .955 - z * .13, z, R.r(.02, .04) * (lod ? 2 : 1), 4, 3); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
    const x = -w + .13 + i * .228 + R.r(-.02, .02), z = .14 + j * .235, y = 1.0 - z * .13, k = (i / 2 | 0);
    if (k === 2 && j > 1) { // prawns
      for (let q = 0; q < (lod ? 2 : 6); q++) { lit(m, sh([240, 140, 100], R.r(.9, 1.1)), F.SHINY); const u = x + R.r(-.08, .08), v = z + R.r(-.08, .08); m.tube([[u - .035, y, v], [u - .01, y + .02, v + .012], [u + .025, y + .012, v + .016], [u + .04, y - .006, v]], t => .013 * (1.1 - t * .7), 5); }
      continue;
    }
    const c = k === 0 ? [104, 118, 124] : k === 1 ? [226, 110, 100] : [176, 188, 198], l = .115, a = 1.35 + R.r(-.12, .12), q = (t, s, h) => [x + cos(a) * t + sin(a) * s, y + h, z - sin(a) * t + cos(a) * s];
    lit(m, c, F.SHINY); m.tube([-1, -.7, -.3, .1, .5, .82].map(t => q(t * l, 0, .012)), t => .036 * sqrt(max(.03, 1 - (t * 1.05 - .38) ** 2 * 2.2)), lod ? 5 : 8);
    lit(m, sh(c, .8)); const A = q(l * .75, 0, .012), B = q(l * 1.25, .04, .014), C = q(l * 1.08, 0, .012), D = q(l * 1.25, -.04, .014); m.quad(...A, ...B, ...C, ...D); m.quad(...A, ...D, ...C, ...B);
    if (!lod) { lit(m, [246, 246, 240]); m.ball(...q(-l * .78, .012, .036), .007, 5, 3); lit(m, [16, 16, 18]); m.ball(...q(-l * .78, .012, .040), .005, 4, 3); }
  }
  if (!lod) for (let i = 0; i < 7; i++) { lit(m, i & 1 ? [250, 214, 60] : [96, 170, 60]); m.ball(-w + .1 + i * .2, .86, .95, .026, 7, 4); }
};
const chill = (kind, C) => (m, R, lod) => { // open multideck chiller
  const H = fr(m), w = .75, d = .82, h = 2.1, fresh = kind === 'veg' || kind === 'meat', Y = fresh ? [.42, .70, .94, 1.18, 1.42, 1.66] : [.42, .82, 1.14, 1.44, 1.72];
  m.g = G.SOLID;
  m.mat(L.WHITE, [40, 42, 46], F.SHINY); H.box(-w, w, 0, .34, 0, d + .06, 'flrt', .5); H.box(-w, w, h - .16, h, 0, d - .1, 'flrtu', .5);
  for (const s of [-1, 1]) H.box(s * w - .012, s * w + .012, .3, h, 0, d - .14, 'flr');
  lit(m, fresh ? kind === 'meat' ? [112, 60, 62] : [66, 92, 60] : [232, 242, 246], 0, L.WHITE, 90); H.front(-w + .01, w - .01, .34, h - .16, .08);
  lit(m, [255, 255, 250], 0, L.WHITE, 255); H.box(-w + .04, w - .04, h - .19, h - .165, d - .22, d - .17, 'fu');
  Y.forEach((y, i) => {
    const dd = i ? d - .16 - i * .05 : d;
    m.mat(L.WHITE, [226, 230, 232]); H.box(-w + .01, w - .01, y - .02, y, .08, dd, 'ftu');
    strip(H, -w + .01, w - .01, y, dd + .004, R, { veg: 'rau', meat: 'thit', milk: 'sua', cold: 'nuoc' }[kind]);
    if (kind === 'milk') return face(H, R, -w + .04, w - .03, y, dd - .02, .28, i > 3 ? 'tub' : i & 1 ? 'box' : 'bottle', C, lod);
    if (kind === 'cold') return face(H, R, -w + .04, w - .03, y, dd - .02, .28, i < 2 ? 'bottle' : 'can', C, lod);
    for (let r = 0; r < 2; r++) for (let x = -w + .1; x < w - .06; x += .166) { // wrapped trays
      const c = R.pick(C), z = dd - .09 - r * .17, yy = y + r * .09;
      lit(m, kind === 'meat' ? [30, 30, 32] : [246, 246, 240]); H.box(x - .075, x + .075, yy, yy + .03, z - .07, z + .07, 'flrt');
      if (kind === 'meat') for (let q = 0; q < (lod ? 1 : 3); q++) { lit(m, sh(c, R.r(.9, 1.1)), F.SHINY); blob(m, x + (q - 1) * .038, yy + .038, z, .056, .024, 0, 1.4, 5); }
      else if (R.chance(.45)) for (let q = 0; q < (lod ? 1 : 5); q++) { lit(m, sh(c, R.r(.8, 1.1))); blob(m, x + (q - 2) * .022, yy + .04, z, .064, .016, 0, 1.5 + R.r(-.2, .2), 4); }
      else for (let q = 0; q < (lod ? 1 : 4); q++) { lit(m, sh(c, R.r(.85, 1.1))); m.ball(x - .035 + (q & 1) * .07, yy + .05, z - .03 + (q >> 1) * .06, .034 * (lod ? 1.8 : 1), 7, 4); }
    }
  });
  
};
P[GK.C_VEG] = chill('veg', [[96, 164, 56], [60, 130, 50], [214, 60, 44], [240, 150, 40], [240, 236, 214], [150, 90, 150], [190, 214, 90]]);
P[GK.C_MEAT] = chill('meat', [[222, 112, 108], [196, 60, 62], [240, 166, 150], [232, 150, 110]]);
P[GK.C_MILK] = chill('milk', [[250, 250, 248], [60, 140, 210], [240, 130, 160], [90, 170, 80], [250, 200, 60]]);
P[GK.C_COLD] = chill('cold', pal.nuoc);
P[GK.FREEZE] = (m, R, lod) => { // island freezer, seen into from both sides
  const H = fr(m), w = 1.1, d = 1.0;
  m.g = G.SOLID;
  m.mat(L.WHITE, [236, 238, 240], F.SHINY); for (const [a, b, c, e] of [[-w, w, 0, .06], [-w, w, d - .06, d], [-w, -w + .06, .06, d - .06], [w - .06, w, .06, d - .06]]) H.box(a, b, .08, .9, c, e, 'fblrt', .5);
  m.mat(L.WHITE, [50, 52, 56]); H.box(-w + .04, w - .04, 0, .08, .04, d - .04, 'fblr');
  lit(m, [214, 32, 42], 0, L.WHITE, 60); for (const f of [1, -1]) { const S = f > 0 ? H : new Frame(m, 0, d, 0, -1); S.box(-w, w, .5, .72, d, d + .006, 'f'); }
  lit(m, [220, 236, 244], 0, L.WHITE, 90); H.top(-w + .06, w - .06, .5, .06, d - .06);
  for (let i = 0; i < (lod ? 7 : 13); i++) for (let j = 0; j < (lod ? 3 : 5); j++) { const x = -w + .15 + i * (1.92 / (lod ? 6 : 12)), z = .15 + j * (.7 / (lod ? 2 : 4)), c = R.pick([[40, 120, 200], [230, 60, 60], [250, 190, 60], [80, 170, 90], [240, 140, 170], [246, 246, 246]]), a = lod ? .15 : .072; lit(m, c); H.box(x - a, x + a, .5, .6 + R.r(0, .1), z - a, z + a, 'fblrt'); lit(m, R.pick([[255, 246, 220], [250, 220, 80]])); H.top(x - a * .6, x + a * .6, .705, z - a * .4, z + a * .4); }
  steel(m); for (const z of [.02, d / 2 - .015, d - .05]) H.box(-w, w, .9, .925, z, z + .03, 'fblrt');
  for (const x of [-w, -.015, w - .03]) H.box(x, x + .03, .9, .925, 0, d, 'fblrt');
  if (!lod) { black(m); for (const x of [-.55, .55]) H.box(x - .12, x + .12, .925, .95, .44, .47, 'fblrt'); }
};
// ---- bakery
const bun = (m, R, x, y, z, k, lod) => {
  const c = sh([222, 150, 70], R.r(.85, 1.15));
  lit(m, c, F.SHINY);
  if (k === 0) m.ball(x, y + .03, z, .052, lod ? 6 : 9, lod ? 3 : 5, .7);
  else if (k === 1) { blob(m, x, y + .032, z, .075, .034, 0, 1.4, lod ? 5 : 7); if (!lod) { lit(m, [250, 224, 170]); for (const q of [-.03, 0, .03]) m.ball(x, y + .062, z + q, .011, 5, 3); } }
  else if (k === 2) { m.tube([[x - .05, y + .02, z + .03], [x - .03, y + .035, z - .01], [x + .03, y + .035, z - .01], [x + .05, y + .02, z + .03]], t => .012 + sin(t * PI) * .024, lod ? 4 : 7); }
  else { m.ball(x, y + .035, z, .05, 8, 5, .8); lit(m, [255, 236, 190]); m.ball(x, y + .062, z, .026, 6, 4, .6); }
};
P[GK.BREAD] = (m, R, lod) => { // black wire rack, sloping, on a steel base; every loaf in its bag
  const H = fr(m), w = .75;
  m.g = G.SOLID;
  steel(m); H.box(-w, w, .06, .74, 0, .92, 'flrt', .5); m.mat(L.WHITE, [50, 50, 54]); H.box(-w, w, 0, .06, .05, .86, 'flr');
  lit(m, [250, 250, 246], 0, L.WHITE, 60); H.box(-w, w, .74, .78, 0, .96, 'fblrt');
  black(m); for (const x of [-w + .015, w - .015]) { m.tube([[x, .78, .84], [x, .98, .8], [x, 1.76, .16], [x, .78, .06]], .012, 4); }
  for (let k = 0; k < 4; k++) {
    const y = .84 + k * .27, z = .82 - k * .19;
    black(m); H.q([-w, y, z], [w, y, z], [w, y + .05, z - .26], [-w, y + .05, z - .26]); H.box(-w, w, y - .01, y + .06, z, z + .012, 'fbt');
    strip(H, -w, w, y + .035, z + .014, R, 'banh');
    const t = R.i(4), n = lod ? 8 : 11;
    for (let i = 0; i < n; i++) for (let j = 0; j < (lod ? 1 : 2); j++) bun(m, R, -w + .08 + i * (1.36 / (n - 1)), y + .015 + j * .03, z - .08 - j * .11, (t + (i / 4 | 0)) % 4, lod);
  }
};
P[GK.LOAF] = (m, R, lod) => { // baskets of baguettes standing up
  const H = fr(m); m.g = G.SOLID;
  for (const x of [-.4, .4]) {
    m.mat(L.WOOD, [176, 122, 70]); m.cyl(x, 0, .4, .26, .62, .33, lod ? 9 : 16, false); m.mat(L.WHITE, [96, 64, 36]); m.cyl(x, .5, .4, .3, .52, .3, 12, true);
    for (const y of [.2, .4, .6]) { m.mat(L.WOOD, [140, 92, 50]); m.cyl(x, y, .4, .285 + y * .06, y + .03, .29 + y * .06, 14, false); }
    for (let i = 0; i < (lod ? 8 : 17); i++) { const a = i * 2.4, r = .25 * sqrt(i / 17), l = R.r(.45, .6); lit(m, sh([216, 146, 70], R.r(.85, 1.12)), F.SHINY); m.tube([[x + cos(a) * r * .8, .5, .4 + sin(a) * r * .8], [x + cos(a) * r, .5 + l * .5, .4 + sin(a) * r], [x + cos(a) * r * 1.35, .5 + l, .4 + sin(a) * r * 1.35]], t => .046 * sqrt(max(.1, 1 - (t * 2 - 1) ** 4)), lod ? 6 : 8); }
  }
};
P[GK.OVEN] = (m, R, lod) => {
  const H = fr(m), w = .95; m.g = G.SOLID;
  steel(m); H.box(-w, w, .1, 2.0, 0, .95, 'flrt', .5); black(m); H.box(-w + .05, w - .05, 0, .1, .05, .9, 'flr');
  for (let k = 0; k < 3; k++) { const y = .35 + k * .5; black(m); H.box(-w + .08, w - .32, y, y + .36, .95, .97, 'flrtu'); lit(m, [255, 168, 74], 0, L.WHITE, 170); H.front(-w + .14, w - .38, y + .06, y + .29, .973); for (let i = 0; i < 6; i++) { lit(m, [178, 104, 42]); H.front(-w + .2 + i * .2, -w + .34 + i * .2, y + .08, y + .15, .976); }
    steel(m); H.box(-w + .1, w - .34, y + .33, y + .35, .97, 1.02, 'fblrtu'); lit(m, k ? [120, 230, 120] : [255, 90, 60], 0, L.WHITE, 200); H.front(w - .26, w - .08, y + .2, y + .28, .952); black(m); for (const q of [.06, .13]) m.ball(w - .17, y + q, .955, .02, 7, 4); }
  steel(m); H.box(-w - .1, w + .1, 2.0, 2.35, 0, 1.15, 'flrtu', .5);
};
P[GK.TROLLEY] = (m, R, lod) => {
  const H = fr(m), w = .3; m.g = G.SOLID; steel(m);
  for (const x of [-w, w]) for (const z of [.05, .6]) H.box(x - .012, x + .012, .08, 1.8, z - .012, z + .012, 'fblr');
  for (let k = 0; k < 8; k++) { const y = .24 + k * .2; steel(m); H.box(-w, w, y, y + .012, .04, .62, 'fblrtu'); for (let i = 0; i < 3; i++) for (let j = 0; j < (lod ? 1 : 3); j++) bun(m, R, -.19 + i * .19, y + .012, .5 - j * .17, k % 3, lod); }
  black(m); for (const x of [-w, w]) for (const z of [.05, .6]) m.ball(x, .04, z, .04, 7, 4);
};
P[GK.DELI] = (m, R, lod) => { // hot food behind a curved pane
  const H = fr(m), w = .8; m.g = G.SOLID;
  black(m); H.box(-w, w, 0, .74, .02, .92, 'flr', .5); steel(m); H.box(-w, w, .74, .82, 0, .96, 'fblrt'); lit(m, [214, 32, 42], 0, L.WHITE, 60); H.front(-w, w, .5, .66, .923);
  H.m.mat(L.GOB2, W, F.SIGN, 70); H.front(-w + .1, w - .1, .5, .66, .926, 0, 1 - 1.98 / 8, 1, 1 - 1.02 / 8);
  lit(m, [255, 244, 224], 0, L.WHITE, 60); H.top(-w + .02, w - .02, .825, .04, .92);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const x = -.58 + i * .39, z = .28 + j * .38; steel(m); H.box(x - .17, x + .17, .825, .87, z - .16, z + .16, 'fblr'); 
    if ((i + j) % 4 === 0) { lit(m, [190, 98, 34], F.SHINY); for (const q of [-.075, .075]) { m.ball(x + q, .90, z, .072, 9, 6, .8); for (const s of [-1, 1]) m.ball(x + q + s * .045, .89, z + .07, .026, 6, 4); } }
    else for (let q = 0; q < (lod ? 6 : 22); q++) { lit(m, sh([[230, 180, 90], [208, 96, 40], [120, 160, 60], [240, 226, 190]][(i * 2 + j) % 4], R.r(.85, 1.12)), F.SHINY); m.ball(x + R.r(-.14, .14), .865 + R.r(0, .03), z + R.r(-.13, .13), lod ? .05 : .03, 6, 4); }
  }
  steel(m); H.box(-w, w, 1.30, 1.34, .1, .66, 'fblrtu'); for (const x of [-w + .01, w - .03]) H.box(x, x + .02, .82, 1.3, .1, .13, 'fblr');
  lit(m, [255, 190, 110], 0, L.WHITE, 255); H.box(-w + .1, w - .1, 1.27, 1.295, .35, .42, 'fbu');
  m.mat(L.WHITE, [170, 206, 200], F.SHINY); for (const x of [-w + .005, 0, w - .015]) m.tube([[x, .83, .92], [x, 1.06, .93], [x, 1.24, .84], [x, 1.32, .66]], .007, 4);
};
// ---- tills and trolleys. The belt runs along z, the clerk sits at +x
P[GK.CHECK] = (m, R, lod) => {
  const H = fr(m); m.g = G.SOLID;
  m.mat(L.WHITE, [238, 238, 236], F.SHINY); H.box(-.32, .32, .08, .84, -1.7, 1.7, 'fblr', .5); m.mat(L.WHITE, [212, 32, 42], F.SHINY); H.box(-.325, .325, .55, .72, -1.71, 1.71, 'fblr'); black(m); H.box(-.28, .28, 0, .08, -1.6, 1.6, 'fblr');
  steel(m); H.box(-.36, .36, .84, .88, -1.72, 1.72, 'fblrtu'); m.mat(L.TIN, [48, 48, 50]); H.top(-.27, .27, .884, -.1, 1.66, 0, 0, 1, 5);
  steel(m); H.top(-.29, .29, .885, -1.68, -.7); lit(m, [40, 60, 70], F.SHINY); H.top(-.2, .2, .887, -.55, -.2); lit(m, [255, 40, 40], 0, L.WHITE, 220); H.top(-.15, .15, .889, -.385, -.365);
  m.mat(L.WHITE, [212, 32, 42]); H.box(-.27, .27, .885, .925, .72, .75, 'fblrt');
  // clerk's side: cash desk, screen, card reader, printer
  m.mat(L.WHITE, [226, 226, 224]); H.box(.34, .95, .08, .80, -.65, -.2, 'fblrt', .5);
  black(m); H.box(.5, .8, .80, .84, -.56, -.28, 'fblrt'); H.box(.42, .46, .88, 1.28, -.42, -.38, 'fblr'); H.box(.28, .60, 1.16, 1.44, -.42, -.38, 'fblrtu');
  lit(m, [80, 170, 230], 0, L.WHITE, 140); H.front(.30, .58, 1.18, 1.42, -.378); lit(m, [240, 250, 255], 0, L.WHITE, 160); H.front(.32, .46, 1.34, 1.39, -.376); H.front(.32, .52, 1.27, 1.30, -.376); H.front(.32, .50, 1.22, 1.25, -.376);
  const B = new Frame(m, 0, -.80, 0, -1); lit(m, [214, 32, 42], 0, L.WHITE, 120); B.front(-.58, -.30, 1.18, 1.42, .002);
  black(m); H.box(-.20, -.10, .88, 1.02, -.68, -.60, 'fblrt'); lit(m, [120, 220, 160], 0, L.WHITE, 140); H.front(-.19, -.11, .96, 1.01, -.598);
  if (!lod) { // groceries on the belt, bags at the end
    for (let i = 0; i < 9; i++) { const z = .1 + i * .16, x = R.r(-.16, .16), c = R.pick([...pal.snack, ...pal.giat]); if (i === 4) continue; if (i % 3 === 0) bottle(m, x, .886, z, .034, .24, c, R.pick(pal.nuoc), 8); else if (i % 3 === 1) pouch(H, x, .886, z, .15, .2, c); else pack(H, x, .886, z + .05, .13, .17, .1, c, R); }
    lit(m, [250, 250, 246]); for (const x of [-.12, .14]) { H.box(x - .1, x + .1, .886, 1.10, -1.35, -1.15, 'fblr'); } lit(m, [214, 32, 42]); for (const x of [-.12, .14]) H.front(x - .06, x + .06, .95, 1.04, -1.148);
  }
  // sweets at the queue side, lane lamp on its pole
  m.mat(L.WHITE, [230, 230, 228]); H.box(-.68, -.38, 0, .12, .5, 1.66, 'fblrt'); 
  const Q = new Frame(m, -.38, 1.08, -1, 0); m.mat(L.WHITE, [212, 32, 42]); Q.box(-.58, .58, .1, 1.18, 0, .03, 'fblrt');
  for (let k = 0; k < 4; k++) { const y = .16 + k * .26; steel(m); Q.box(-.57, .57, y - .015, y, .03, .24, 'flrtu'); face(Q, R, -.55, .55, y, .22, .2, k & 1 ? 'box' : 'pouch', pal.snack, lod); }
  steel(m); H.box(.30, .33, .88, 2.3, -1.6, -1.57, 'fblr');
  for (const s of [1, -1]) { const T = new Frame(m, .315, -1.585, 0, s); lit(m, [214, 32, 42], 0, L.WHITE, 190); T.box(-.2, .2, 2.12, 2.42, 0, .05, 'flrtu'); lit(m, [120, 255, 140], 0, L.WHITE, 240); T.front(-.15, .15, 2.15, 2.18, .052); }
};
P[GK.SELF] = (m, R, lod) => { // pay by yourself
  const H = fr(m); m.g = G.SOLID;
  m.mat(L.WHITE, [244, 244, 242], F.SHINY); H.box(-.5, .12, 0, .86, .05, .6, 'fblrt', .5); H.box(.14, .55, 0, .62, .05, .6, 'fblrt', .5); m.mat(L.WHITE, [212, 32, 42], F.SHINY); H.box(-.5, .12, .60, .74, .6, .606, 'f');
  lit(m, [40, 60, 70], F.SHINY); H.top(-.42, .04, .865, .3, .55); lit(m, [255, 40, 40], 0, L.WHITE, 220); H.top(-.3, -.08, .868, .41, .43);
  m.mat(L.WHITE, [60, 62, 66], F.SHINY); H.box(-.24, -.14, .86, 1.1, .14, .2, 'fblr'); H.box(-.42, .04, 1.08, 1.62, .13, .2, 'fblrtu');
  lit(m, [250, 250, 252], 0, L.WHITE, 170); H.front(-.40, .02, 1.10, 1.60, .203); lit(m, [214, 32, 42], 0, L.WHITE, 170); H.front(-.40, .02, 1.50, 1.60, .205); for (let i = 0; i < 6; i++) { lit(m, pal.snack[i], 0, L.WHITE, 150); H.front(-.37 + (i % 3) * .13, -.27 + (i % 3) * .13, 1.32 - (i / 3 | 0) * .13, 1.42 - (i / 3 | 0) * .13, .206); }
  steel(m); H.box(-.46, -.43, .86, 2.05, .1, .13, 'fblr'); lit(m, [110, 255, 130], 0, L.WHITE, 240); m.cyl(-.445, 2.05, .115, .045, 2.2, .045, 10, true);
  if (!lod) { lit(m, [246, 246, 240]); H.box(.2, .48, .62, .9, .2, .45, 'fblr'); lit(m, [214, 32, 42]); H.front(.26, .42, .7, .8, .452); }
};
const wire = (m, H, y0, y1, a, b, z0, z1, lod, c = [190, 194, 200]) => { // tapering wire basket
  m.mat(L.WHITE, c, F.SHINY);
  const n = lod ? 3 : 7, r = lod ? .008 : .004, C = (t, x, z) => [x * (a + (b - a) * t), y0 + (y1 - y0) * t, z > 0 ? z1 + (t - 1) * .04 : z0 - (t - 1) * .12];
  for (const t of lod ? [0, 1] : [0, .25, .5, .75, 1]) m.tube([C(t, -1, 1), C(t, 1, 1), C(t, 1, -1), C(t, -1, -1), C(t, -1, 1)], t === 1 ? .010 : r, 4);
  for (let i = 0; i <= n; i++) { const q = i / n * 2 - 1; for (const s of [1, -1]) { m.tube([C(0, q, s), C(1, q, s)], r, 3); const A = C(0, s, 1), B = C(0, s, -1), D = C(1, s, 1), E = C(1, s, -1), k = i / n; m.tube([[A[0], A[1], A[2] + (B[2] - A[2]) * k], [D[0], D[1], D[2] + (E[2] - D[2]) * k]], r, 3); } const A = C(0, q, 1), B = C(0, q, -1); m.tube([A, B], r, 3); }
};
const cart = (m, R, lod, z = 0, full = 1) => {
  const H = new Frame(m, 0, z, 0, 1); m.g = G.SOLID;
  const T = { tube: (P, r, n) => m.tube(P.map(p => [p[0], p[1], p[2] + z]), r, n), mat: (...a) => m.mat(...a) };
  wire(T, H, .48, .96, .19, .27, -.42, .42, lod);
  steel(m); for (const s of [1, -1]) T.tube([[s * .22, .12, .36], [s * .20, .14, -.36], [s * .20, .30, -.46], [s * .26, .98, -.52]], .013, lod ? 4 : 6); T.tube([[-.22, .12, .36], [.22, .12, .36]], .012, 5);
  m.mat(L.WHITE, [206, 28, 36], F.SHINY); T.tube([[-.27, 1.0, -.53], [.27, 1.0, -.53]], .022, lod ? 5 : 9);
  black(m); for (const x of [-.21, .21]) for (const y of [-.34, .34]) { H.box(x - .014, x + .014, 0, .1, y - .05, y + .05, 'fblrt'); }
  if (full && !lod) for (let i = 0; i < 9; i++) { const x = R.r(-.15, .15), v = -.3 + i * .075, c = R.pick([...pal.snack, ...pal.giat]); if (i % 3 === 0) bottle(m, x, .5, v + z, .04, .3, c, W, 7); else if (i % 3 === 1) pack(H, x, .5, v, .17, .24, .1, c, R); else { lit(m, R.pick([[110, 170, 60], [240, 150, 40]])); m.ball(x, .58, v + z, .075, 8, 5); } }
};
P[GK.CART] = (m, R, lod) => cart(m, R, lod);
P[GK.CARTS] = (m, R, lod) => { for (let i = 0; i < 6; i++) cart(m, R, lod || i > 0, i * .24, 0); };
P[GK.BASKETS] = (m, R, lod) => {
  const H = fr(m); m.g = G.SOLID;
  for (let k = 0; k < 9; k++) { const y = .04 + k * .07; m.mat(L.WHITE, sh([206, 28, 36], k & 1 ? .86 : 1), F.SHINY); for (const [a, b, c, d] of [[-.23, .23, .02, .04], [-.23, .23, .32, .34], [-.23, -.21, .02, .34], [.21, .23, .02, .34]]) H.box(a, b, y, y + (k === 8 ? .22 : .05), c, d, 'fblrt'); }
  m.mat(L.WHITE, [150, 20, 28]); H.top(-.21, .21, .62, .04, .32); black(m); m.tube([[-.22, .82, .18], [-.18, .95, .18], [.18, .95, .18], [.22, .82, .18]], .010, 5);
};
// ---- New Year
P[GK.JARS] = (m, R, lod) => { // stepped timber stand, jars of nuts below, round boxes of candied fruit
  const H = fr(m), w = .75; m.g = G.SOLID;
  print(H, 2, -w, w, 0, .42, 1.0, 60); m.mat(L.WHITE, [170, 20, 28]); H.box(-w, w, 0, .42, 0, .998, 'lrt');
  for (let k = 0; k < 4; k++) {
    const y = .42 + k * .27, z = .98 - k * .24; m.mat(L.WOOD, [150, 96, 54]); H.box(-w, w, y - .03, y, 0, z, 'flrt', .8); strip(H, -w, w, y - .004, z + .003, R, 'tet', .03);
    const n = lod ? 6 : 9, t = k > 1;
    for (let i = 0; i < n; i++) { const x = -w + .09 + i * (1.32 / (n - 1)), c = R.pick([[226, 180, 110], [196, 140, 80], [150, 100, 56], [236, 206, 150]]);
      if (t) { lit(m, c, F.SHINY); m.cyl(x, y, z - .11, .062, y + .16, .062, lod ? 7 : 12, false); if (!lod) for (let q = 0; q < 8; q++) { lit(m, sh(c, R.r(.8, 1.2))); const a = q * .7 - .6; m.ball(x + sin(a) * .058, y + .03 + (q * 37 % 11) * .011, z - .11 + cos(a) * .058, .014, 5, 3); } lit(m, [206, 24, 32], F.SHINY); m.cyl(x, y + .16, z - .11, .066, y + .20, .066, lod ? 7 : 12, true); lit(m, [240, 226, 190]); H.front(x - .03, x + .03, y + .04, y + .10, z - .045); }
      else for (let q = 0; q < (lod ? 1 : 3); q++) { const f = R.pick([[96, 24, 30], [240, 180, 40], [250, 224, 170], [70, 130, 60], [230, 90, 60]]); lit(m, f, F.SHINY); m.cyl(x, y + q * .065, z - .11, .068, y + q * .065 + .05, .072, lod ? 7 : 12, false); lit(m, q === 2 || lod ? sh(f, 1.1) : [244, 240, 230], F.SHINY); m.cyl(x, y + q * .065 + .05, z - .11, .074, y + q * .065 + .062, .074, lod ? 7 : 12, true); lit(m, [206, 24, 32]); m.cyl(x, y + q * .065 + .063, z - .11, .03, y + q * .065 + .064, .03, 8, true); } }
  }
};
P[GK.CANDY] = (m, R, lod) => { // glass bins of loose sweets and jellies, a scoop each
  const H = fr(m), w = .75; m.g = G.SOLID; print(H, 2, -w, w, 0, .42, 1.0, 60); m.mat(L.WHITE, [170, 20, 28]); H.box(-w, w, 0, .42, 0, .998, 'lr');
  for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) {
    const y = .42 + k * .24, z = .96 - k * .3, x = -w + .15 + i * .3, c = R.pick([[250, 90, 120], [255, 180, 40], [120, 200, 80], [250, 246, 240], [80, 170, 230], [220, 40, 50]]);
    m.mat(L.WHITE, [198, 224, 224], F.SHINY); H.box(x - .145, x + .145, y, y + .2, z - .28, z - .27, 'fbt'); for (const s of [-1, 1]) H.box(x + s * .145 - .004, x + s * .145 + .004, y, y + .2, z - .28, z, 'flrt'); lit(m, sh(c, .8)); H.box(x - .14, x + .14, y, y + .13, z - .27, z - .004, 'ft');
    for (let q = 0; q < (lod ? 5 : 26); q++) { lit(m, sh(c, R.r(.8, 1.2)), F.SHINY); const f = R.chance(.35); m.ball(x + R.r(-.12, .12), f ? y + R.r(.02, .13) : y + .135, f ? z - .006 : z - R.r(.03, .25), lod ? .05 : .021, 5, 3); }
    lit(m, [255, 250, 240]); H.front(x - .05, x + .05, y + .03, y + .1, z + .012);
  }
};
P[GK.GIFT] = (m, R, lod) => { // hampers in cellophane, stacked in three steps
  const H = fr(m); m.g = G.SOLID;
  for (let k = 0; k < 3; k++) { const y = k * .55, n = 3 - k; m.mat(L.WHITE, k & 1 ? [214, 32, 42] : [180, 22, 30]); H.box(-.33 * n - .05, .33 * n + .05, y, y + .12, .04, .66, 'fblrt');
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .62, b = y + .12; m.mat(L.WOOD, [196, 140, 80]); m.cyl(x, b, .36, .17, b + .13, .22, lod ? 7 : 14, false);
      for (let q = 0; q < (lod ? 2 : 5); q++) { const u = x + (q - 2) * .07 * (lod ? 1.5 : 1); if (q === 2) bottle(m, u, b + .1, .34, .036, .28, [70, 20, 26], [226, 184, 90], 8); else pack(H, u, b + .1, .42, .085, .16 + (q % 2) * .05, .1, R.pick([...pal.tra, ...pal.snack]), R); }
      m.mat(L.WHITE, [226, 184, 90], F.SHINY); m.tube([[x - .21, b + .1, .4], [x - .12, b + .38, .37], [x + .12, b + .38, .37], [x + .21, b + .1, .4]], .008, 4); lit(m, [214, 24, 34], F.SHINY); for (const s of [1, -1]) m.ball(x + s * .045, b + .41, .38, .04, 7, 5, .7); m.ball(x, b + .41, .39, .022, 6, 4); } }
};
P[GK.MAI] = (m, R, lod) => { // yellow apricot blossom in a red pot, lucky envelopes on the twigs
  m.g = G.SOLID; m.mat(L.WHITE, [190, 24, 32], F.SHINY); m.cyl(0, 0, 0, .28, .5, .40, lod ? 9 : 20, false); m.mat(L.WHITE, [226, 184, 90], F.SHINY); m.cyl(0, .44, 0, .41, .5, .42, lod ? 9 : 20, false); m.mat(L.WHITE, [80, 58, 42]); m.cyl(0, .4, 0, .38, .47, .38, 14, true);
  const T = [], grow = (p, d, l, r, k) => { const q = [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l]; m.mat(L.BARK, [126, 100, 78]); m.tube([p, [(p[0] + q[0]) / 2 + R.r(-.04, .04), (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 + R.r(-.04, .04)], q], t => r * (1 - t * .4), lod ? 3 : 5); if (k > 1) T.push([p, q]); if (k < 3) for (let i = 0; i < (k ? 3 : 5); i++) { const a = i * 2.2 + R.r(0, 1.6), e = R.r(.5, .95); grow([p[0] + (q[0] - p[0]) * R.r(.5, 1), p[1] + (q[1] - p[1]) * R.r(.6, 1), p[2] + (q[2] - p[2]) * R.r(.5, 1)], [cos(a) * e, R.r(.45, .8), sin(a) * e], l * R.r(.5, .72), r * .55, k + 1); } };
  grow([0, .45, 0], [.05, 1, .03], 1.0, .055, 0);
  T.forEach(([p, q], n) => { for (let i = 0; i < (lod ? 2 : 5); i++) { const t = R.r(.15, 1), x = p[0] + (q[0] - p[0]) * t + R.r(-.05, .05), y = p[1] + (q[1] - p[1]) * t + R.r(-.03, .05), z = p[2] + (q[2] - p[2]) * t + R.r(-.05, .05), a0 = R.r(0, 6), r = lod ? .075 : .042; for (let j = 0; j < 5; j++) { const a = a0 + j * TAU / 5, A = [x, y, z], B = [x + cos(a - .5) * r, y + sin(a - .5) * r, z + R.r(-.4, .4) * r], C = [x + cos(a) * r * 1.2, y + sin(a) * r * 1.2, z + R.r(-.3, .3) * r], D = [x + cos(a + .5) * r, y + sin(a + .5) * r, z + R.r(-.4, .4) * r]; lit(m, j & 1 ? [255, 214, 40] : [255, 196, 24], 0, L.WHITE, 70); m.quad(...A, ...B, ...C, ...D); m.quad(...A, ...D, ...C, ...B); } }
    if (n % 3 === 0) { const h = fr(m); lit(m, [214, 20, 30]); h.box(q[0] - .035, q[0] + .035, q[1] - .24, q[1] - .11, q[2] - .004, q[2] + .004, 'fblrt'); lit(m, [255, 214, 90]); m.cyl(q[0], q[1] - .11, q[2], .002, q[1], .002, 3, false); h.front(q[0] - .015, q[0] + .015, q[1] - .19, q[1] - .16, q[2] + .006); } });
};
P[GK.GOAT] = (m, R, lod) => { // cut-out board of a little goat for the year of the Goat, drawn here
  const H = fr(m), n = lod ? 14 : 30, el = (x, y, rx, ry, z, c, a = 0) => { lit(m, c, 0, L.WHITE, 60); const q = i => { const t = i / n * TAU, u = cos(t) * rx, v = sin(t) * ry; return [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a), z]; }; for (let i = 0; i < n; i += 2) { H.q([x, y, z], q(i), q(i + 1), q(i + 2), 0, 0, 1, 1); } };
  m.g = G.SOLID; m.mat(L.WHITE, [150, 104, 62]); H.box(-.6, .6, 0, .06, -.2, .1, 'fblrt'); H.box(-.04, .04, .06, 1.2, -.12, -.04, 'fblr');
  el(0, .55, .56, .5, 0, [206, 28, 38]); el(0, .55, .50, .44, .006, [226, 48, 54]); el(-.18, .16, .11, .14, .010, [250, 246, 238]); el(.18, .16, .11, .14, .010, [250, 246, 238]);
  for (const s of [-1, 1]) { el(s * .52, 1.10, .22, .10, .012, [250, 246, 238], s * -.35); el(s * .52, 1.10, .15, .055, .016, [246, 160, 170], s * -.35); el(s * .22, 1.56, .07, .22, .008, [226, 170, 90], s * -.25); el(s * .24, 1.62, .05, .12, .010, [246, 200, 120], s * -.25); }
  el(0, 1.08, .42, .40, .02, [253, 250, 244]); el(0, 1.42, .17, .12, .026, [255, 255, 252]); el(-.12, 1.38, .10, .09, .025, [255, 255, 252]); el(.12, 1.38, .10, .09, .025, [255, 255, 252]);
  for (const s of [-1, 1]) { el(s * .16, 1.14, .07, .095, .03, [34, 26, 28]); el(s * .16 + .02, 1.175, .024, .03, .034, W); el(s * .27, 1.0, .065, .04, .03, [250, 176, 176]); el(s * .42, .62, .13, .10, .014, [250, 246, 238], s * .5); }
  el(0, .98, .13, .09, .028, [255, 236, 226]); el(0, 1.02, .045, .028, .033, [230, 110, 120]); el(0, .93, .05, .028, .033, [196, 50, 60]);
  lit(m, [255, 214, 80], 0, L.WHITE, 80); H.box(-.24, .24, .30, .72, .03, .04, 'flrt'); lit(m, [206, 28, 38], 0, L.WHITE, 80); H.box(-.21, .21, .33, .69, .04, .044, 'f'); el(0, .51, .10, .10, .05, [255, 214, 80]);
};
P[GK.LANT] = (m, R, lod) => { // red silk lanterns on one cord; hangs below y = 0
  const H = fr(m); m.g = G.SOLID;
  for (let k = 0; k < 2; k++) { const y = -.75 - k * .85, r = .26 - k * .05; m.mat(L.WHITE, [226, 184, 90], F.SHINY); m.cyl(0, y + r * .82, 0, .002, k ? y + .85 - .3 : 0, .002, 3, false); m.cyl(0, y + r * .78, 0, .09, y + r * .92, .09, 10, true); m.cyl(0, y - r * .92, 0, .09, y - r * .78, .09, 10, true);
    const n = lod ? 10 : 20; for (let i = 0; i < n; i++) { lit(m, i & 1 ? [236, 30, 38] : [206, 18, 28], 0, L.WHITE, 120); const a = i / n * TAU, b = (i + 1) / n * TAU, q = 5; for (let j = 0; j < q; j++) { const t = -1.1 + 2.2 * j / q, u = -1.1 + 2.2 * (j + 1) / q, A = (f, e) => [cos(f) * cos(e) * r * 1.12, y + sin(e) * r * .9, sin(f) * cos(e) * r * 1.12]; m.quad(...A(b, t), ...A(a, t), ...A(a, u), ...A(b, u)); } }
    if (k) { lit(m, [255, 206, 70]); for (let i = 0; i < 6; i++) { const a = i; m.cyl(cos(a) * .03, y - r - .28, sin(a) * .03, .006, y - r * .9, .006, 4, false); } } }
};
// ---- play and shops
P[GK.CLAW] = (m, R, lod) => {
  const H = fr(m), w = .42; m.g = G.SOLID; m.mat(L.WHITE, W, IT | F.SHINY); H.box(-w, w, 0, .82, 0, .86, 'fblrt', .5); H.box(-w, w, 1.72, 2.02, 0, .86, 'fblrtu', .5); for (const x of [-w, w - .04]) for (const z of [0, .82]) H.box(x, x + .04, .82, 1.72, z, z + .04, 'fblr');
  lit(m, [255, 240, 200], 0, L.WHITE, 230); H.front(-w + .06, w - .06, 1.80, 1.95, .863); H.box(-w + .05, w - .05, 1.70, 1.72, .1, .14, 'fu'); m.mat(L.WHITE, [250, 214, 230]); H.front(-w + .02, w - .02, .82, 1.72, .02);
  for (let i = 0; i < (lod ? 8 : 26); i++) { const x = R.r(-.32, .32), z = R.r(.14, .74), y = .86 + R.r(0, .2), c = R.pick([[250, 170, 190], [250, 214, 90], [130, 200, 240], [170, 220, 130], [240, 236, 226], [190, 140, 100]]), r = lod ? .11 : .085; lit(m, c); m.ball(x, y, z, r, 8, 5); if (!lod) { m.ball(x, y + .10, z + .02, r * .7, 8, 5); for (const s of [1, -1]) m.ball(x + s * .045, y + .16, z + .02, .024, 5, 3); lit(m, [30, 26, 26]); for (const s of [1, -1]) m.ball(x + s * .02, y + .115, z + .076, .008, 4, 3); } }
  steel(m); m.tube([[.05, 1.7, .4], [.05, 1.42, .4]], .010, 5); m.ball(.05, 1.40, .4, .045, 8, 5); for (let i = 0; i < 3; i++) { const a = i * 2.1; m.tube([[.05, 1.39, .4], [.05 + cos(a) * .09, 1.33, .4 + sin(a) * .09], [.05 + cos(a) * .05, 1.24, .4 + sin(a) * .05]], .008, 4); }
  m.mat(L.WHITE, [40, 40, 44]); H.box(-.3, .3, .78, .84, .86, 1.0, 'fblrtu'); m.tube([[-.12, .84, .94], [-.12, .96, .94]], .010, 4); lit(m, [230, 30, 40], F.SHINY); m.ball(-.12, .97, .94, .028, 8, 5); lit(m, [60, 220, 110], 0, L.WHITE, 200); m.cyl(.12, .84, .94, .03, .86, .03, 10, true); m.mat(L.WHITE, [30, 28, 32]); H.front(-.36, -.08, .2, .5, .862);
};
P[GK.ARC] = (m, R, lod) => { // upright video game
  const H = fr(m), w = .36; m.g = G.SOLID; m.mat(L.WHITE, W, IT | F.SHINY); H.box(-w, w, 0, .9, 0, .78, 'fblr', .5); for (const s of [-1, 1]) { const x = s * w; for (const o of [0, -s * .03]) { H.q([x + o, .9, .78], [x + o, .9, 0], [x + o, 1.95, 0], [x + o, 1.95, .5], 0, 0, 1, 1); H.q([x + o, .9, 0], [x + o, .9, .78], [x + o, 1.95, .5], [x + o, 1.95, 0], 0, 0, 1, 1); } } H.box(-w, w, 1.95, 2.0, 0, .55, 'fblrtu'); H.back(-w, w, .9, 1.95, .001);
  black(m); H.q([-w, .92, .80], [w, .92, .80], [w, 1.04, .42], [-w, 1.04, .42]); H.q([-w, 1.04, .42], [w, 1.04, .42], [w, 1.66, .26], [-w, 1.66, .26]);
  const scr = R.i(3); lit(m, [[20, 40, 110], [80, 20, 90], [10, 70, 60]][scr], 0, L.WHITE, 200); H.q([-w + .05, 1.09, .412], [w - .05, 1.09, .412], [w - .05, 1.60, .28], [-w + .05, 1.60, .28]);
  for (let i = 0; i < 14; i++) { const x = R.r(-.26, .26), t = R.r(.08, .9), y = 1.09 + t * .51, z = .418 - t * .132, a = R.r(.012, .04); lit(m, R.pick([[255, 220, 60], [255, 80, 90], [90, 240, 200], W]), 0, L.WHITE, 255); H.q([x - a, y - .015, z + .004], [x + a, y - .015, z + .004], [x + a, y + .015, z - .004], [x - a, y + .015, z - .004]); }
  lit(m, [255, 210, 60], 0, L.WHITE, 240); H.front(-w + .03, w - .03, 1.72, 1.92, .53); lit(m, [220, 30, 90], 0, L.WHITE, 220); H.front(-w + .1, w - .1, 1.77, 1.87, .533);
  for (const s of [-1, 1]) { steel(m); m.tube([[s * .17 - .05, .97, .66], [s * .17 - .05, 1.07, .66]], .008, 4); lit(m, [230, 30, 40], F.SHINY); m.ball(s * .17 - .05, 1.08, .66, .024, 7, 5); for (let i = 0; i < 3; i++) { lit(m, [[60, 200, 90], [250, 200, 50], [60, 120, 230]][i], 0, L.WHITE, 160); m.cyl(s * .17 + .03 + (i % 2) * .045, .97, .70 - i * .035, .016, .995, .016, 8, true); } }
};
P[GK.RACE] = (m, R, lod) => { // racing seat and wheel
  const H = fr(m); m.g = G.SOLID; m.mat(L.WHITE, W, IT | F.SHINY); H.box(-.42, .42, 0, .8, 0, .5, 'fblrt', .5); H.box(-.42, .42, 0, .22, .5, 1.7, 'fblrt', .5); black(m); H.box(-.55, .55, .85, 1.65, .02, .12, 'fblrtu'); lit(m, [70, 160, 230], 0, L.WHITE, 200); H.front(-.51, .51, 1.25, 1.61, .124); lit(m, [90, 170, 80], 0, L.WHITE, 180); H.front(-.51, .51, .89, 1.25, .124); lit(m, [70, 72, 78], 0, L.WHITE, 160); H.q([-.4, .89, .127], [.4, .89, .127], [.05, 1.25, .127], [-.05, 1.25, .127]); lit(m, [230, 30, 40], 0, L.WHITE, 220); H.front(-.12, .12, .93, 1.02, .13); lit(m, [255, 210, 60], 0, L.WHITE, 230); H.box(-.42, .42, 1.70, 1.92, .02, .1, 'fblrtu');
  black(m); const n = 14; m.tube(Array.from({ length: n + 1 }, (_, i) => [cos(i / n * TAU) * .16, .92 + sin(i / n * TAU) * .15, .60 + sin(i / n * TAU) * -.05]), .017, 5); m.tube([[0, .8, .45], [0, .92, .6]], .02, 5); m.mat(L.WHITE, [196, 26, 34], F.SHINY); H.box(-.25, .25, .22, .46, 1.0, 1.5, 'fblrt'); H.q([.25, .4, 1.42], [-.25, .4, 1.42], [-.22, 1.2, 1.62], [.22, 1.2, 1.62]); H.q([-.25, .4, 1.54], [.25, .4, 1.54], [.22, 1.2, 1.70], [-.22, 1.2, 1.70]); for (const s of [1, -1]) H.box(s * .25 - .03, s * .25 + .03, .4, .62, 1.05, 1.55, 'fblrt'); H.box(-.22, .22, 1.18, 1.21, 1.6, 1.7, 'fblrt');
};
P[GK.WASH] = (m, R, lod) => { // washing machine and fridge side by side, rice cookers above
  const H = fr(m); m.g = G.SOLID; const c = R.pick([[238, 240, 242], [190, 194, 200]]); m.mat(L.WHITE, c, F.SHINY); H.box(-.70, -.10, .02, .85, .02, .62, 'flrt', .5); m.mat(L.WHITE, [60, 64, 70], F.SHINY); H.front(-.68, -.12, .72, .83, .622);
  const ring = (x, y, z, r0, r1, col, f = F.SHINY) => { m.mat(L.WHITE, col, f); const n = lod ? 12 : 24; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; H.q([x + cos(a) * r0, y + sin(a) * r0, z], [x + cos(a) * r1, y + sin(a) * r1, z], [x + cos(b) * r1, y + sin(b) * r1, z], [x + cos(b) * r0, y + sin(b) * r0, z], 0, 0, 1, 1); } }; ring(-.4, .40, .624, .15, .21, [150, 154, 160]); ring(-.4, .40, .626, 0, .15, [50, 76, 96]); lit(m, [100, 230, 255], 0, L.WHITE, 200); H.front(-.36, -.22, .75, .80, .625);
  m.mat(L.WHITE, [120, 126, 134], F.SHINY); H.box(.0, .68, .03, 1.78, .02, .64, 'flrt', .5); m.mat(L.WHITE, [60, 62, 68]); H.front(0, .68, 1.13, 1.14, .642); H.front(.335, .345, .03, 1.78, .642); steel(m); for (const x of [.29, .37]) H.box(x, x + .02, .65, 1.60, .64, .68, 'fblrtu'); lit(m, [255, 214, 40], 0, L.WHITE, 80); H.front(.06, .24, 1.45, 1.66, .644); H.front(-.62, -.46, .60, .70, .626);
  for (const x of [-.55, -.25]) { m.mat(L.WHITE, R.pick([[240, 240, 238], [206, 40, 46], [50, 50, 56]]), F.SHINY); m.cyl(x, .86, .32, .12, 1.04, .13, 14, false); m.ball(x, 1.04, .32, .13, 12, 5, .45); black(m); H.box(x - .03, x + .03, 1.09, 1.115, .28, .36, 'fblrt'); lit(m, [255, 170, 60], 0, L.WHITE, 200); H.front(x - .03, x + .03, .92, .96, .452); }
};
P[GK.TVS] = (m, R, lod) => { // wall of screens, each on another view
  const H = fr(m); m.g = G.SOLID; m.mat(L.WHITE, [40, 42, 48]); H.box(-.75, .75, 0, 2.5, 0, .04, 'flr'); m.mat(L.WHITE, [230, 230, 228]); H.box(-.75, .75, 0, .5, .04, .5, 'flrt');
  for (let k = 0; k < 3; k++) { const y = .6 + k * .62, V = [[[96, 180, 240], [250, 210, 120], [60, 140, 80]], [[250, 140, 90], [220, 70, 110], [70, 40, 100]], [[40, 120, 160], [60, 190, 200], [230, 220, 170]]][k]; black(m); H.box(-.70, .70, y, y + .57, .05, .09, 'flrtu'); V.forEach((c, i) => { lit(m, c, 0, L.WHITE, 210); H.front(-.68, .68, y + .55 - (i + 1) * .177, y + .55 - i * .177, .093); }); lit(m, V[1], 0, L.WHITE, 255); m.cyl(R.r(-.4, .4), y + .34, .095, .001, y + .345, .001, 3); lit(m, sh(V[2], .7), 0, L.WHITE, 200); H.q([-.5, y + .02, .096], [.1, y + .02, .096], [-.14, y + .33, .096], [-.18, y + .33, .096]); H.q([-.05, y + .02, .097], [.6, y + .02, .097], [.3, y + .26, .097], [.26, y + .26, .097]); lit(m, [255, 214, 40], 0, L.WHITE, 90); H.front(.5, .66, y - .04, y + .05, .1); }
};
P[GK.LUGG] = (m, R, lod) => { // suitcases, two shelves of them and big ones on the floor
  const H = fr(m), w = .75; m.g = G.SOLID; lit(m, [246, 244, 240], 0, L.WHITE, 60); H.front(-w, w, 0, 2.5, .01);
  for (let k = 0; k < 3; k++) { const y = [.08, .98, 1.72][k], h = [.68, .54, .46][k], n = [3, 4, 5][k]; m.mat(L.WHITE, [226, 226, 224]); H.box(-w, w, y - .05, y - .01, .01, .44, 'flrtu'); if (k) { lit(m, [255, 244, 220], 0, L.WHITE, 230); H.box(-w + .02, w - .02, y - .062, y - .05, .36, .39, 'fu'); }
    for (let i = 0; i < n; i++) { const x = -w + (i + .5) * 1.5 / n, a = 1.5 / n * .40, c = R.pick([[240, 122, 28], [30, 60, 120], [196, 30, 44], [50, 52, 58], [70, 160, 150], [236, 200, 70], [210, 190, 190], [120, 70, 140]]); m.mat(L.WHITE, c, F.SHINY); H.box(x - a, x + a, y + .04, y + h, .08, .33, 'flrt', .5); if (lod) continue; m.mat(L.WHITE, sh(c, .82), F.SHINY); for (let q = -2; q <= 2; q++) H.box(x + q * a * .38 - .008, x + q * a * .38 + .008, y + .08, y + h - .04, .33, .338, 'flr'); m.mat(L.WHITE, sh(c, .7), F.SHINY); H.box(x - a - .003, x + a + .003, y + .06, y + h - .02, .195, .215, 'lrt'); black(m); for (const s of [1, -1]) m.ball(x + s * a * .75, y + .02, .29, .026, 6, 4); steel(m); m.tube([[x - a * .5, y + h, .12], [x - a * .5, y + h + .14, .12], [x + a * .5, y + h + .14, .12], [x + a * .5, y + h, .12]], .007, 4); } }
};
P[GK.BED] = (m, R, lod) => { // mattress on a base, headboard at the back
  const H = fr(m), w = .85; m.g = G.SOLID; m.mat(L.WHITE, W, IT); H.box(-w - .06, w + .06, .08, 1.12, .0, .10, 'fblrt', .5); m.mat(L.WOOD, [150, 108, 72]); H.box(-w, w, .08, .30, .1, 2.1, 'flr', .6); lit(m, [246, 246, 244]); H.box(-w, w, .30, .56, .1, 2.1, 'flrt'); lit(m, [40, 80, 170]); H.box(-w - .004, w + .004, .42, .45, .1, 2.104, 'flr'); 
  m.mat(L.WHITE, W, IT); H.box(-w - .01, w + .01, .40, .585, 1.0, 2.11, 'flrt'); lit(m, [250, 248, 244]); H.box(-w - .01, w + .01, .5, .592, .86, 1.0, 'lrt'); for (const x of [-.42, .42]) { lit(m, [252, 250, 246]); m.ball(x, .60, .42, .33, lod ? 9 : 16, lod ? 5 : 8, .34); } m.mat(L.WHITE, W, IT); m.ball(0, .66, .62, .2, 12, 7, .55);
};
P[GK.BOOKS] = (m, R, lod) => {
  const H = fr(m), w = .75; m.g = G.SOLID; m.mat(L.WOOD, [196, 150, 100]); for (const s of [-1, 1]) H.box(s * w - .02, s * w + .02, 0, 2.2, 0, .32, 'flrt', .6); H.front(-w, w, 0, 2.2, .01); 
  for (let k = 0; k < 6; k++) { const y = .1 + k * .35; m.mat(L.WOOD, [206, 160, 108]); H.box(-w, w, y - .025, y, .01, .32, 'ftu', .6); if (k === 3) { for (let i = 0; i < 6; i++) { const x = -w + .14 + i * .245, c = R.pick(pal.snack); lit(m, c); H.q([x - .08, y, .26], [x + .08, y, .26], [x + .08, y + .24, .18], [x - .08, y + .24, .18]); lit(m, [252, 248, 236]); H.q([x - .055, y + .13, .221], [x + .055, y + .13, .221], [x + .055, y + .18, .204], [x - .055, y + .18, .204]); } continue; } let x = -w + .03; while (x < w - .05) { const t = lod ? .12 : R.r(.018, .045), h = R.r(.18, .28); lit(m, R.pick([...pal.snack, ...pal.tra, ...pal.goi])); H.box(x, x + t - .003, y, y + h, .06, .27, 'flrt'); x += t; } }
};
P[GK.LOCK] = (m, R, lod) => { // free lockers
  const H = fr(m), w = .9; m.g = G.SOLID; m.mat(L.WHITE, [226, 228, 230], F.SHINY); H.box(-w, w, 0, 1.9, 0, .5, 'flrt', .5); for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) { const x = -w + .02 + i * .352, y = .1 + k * .35; m.mat(L.WHITE, (i + k) % 4 === 1 ? [212, 32, 42] : [240, 240, 238], F.SHINY); H.box(x, x + .338, y, y + .335, .5, .515, 'flrtu'); black(m); H.box(x + .28, x + .31, y + .12, y + .2, .515, .525, 'flrtu'); m.mat(L.WHITE, [90, 92, 96]); H.front(x + .04, x + .12, y + .26, y + .30, .517); }
};
P[GK.SCALE] = (m, R, lod) => { // weighing desk with bags on a roll
  const H = fr(m); m.g = G.SOLID; m.mat(L.WHITE, [212, 32, 42], F.SHINY); H.box(-.6, .6, 0, .86, 0, .6, 'fblr', .5); m.mat(L.WHITE, [240, 240, 238]); H.box(-.63, .63, .86, .90, -.02, .63, 'fblrtu'); steel(m); H.box(-.2, .2, .92, .95, .15, .5, 'fblrtu'); H.box(-.16, .16, .9, .92, .2, .45, 'fblr'); black(m); H.box(-.02, .02, .9, 1.45, .06, .1, 'fblr'); for (const s of [1, -1]) { const T = new Frame(m, 0, .08, 0, s); black(m); T.box(-.15, .15, 1.38, 1.62, 0, .04, 'flrtu'); lit(m, [255, 130, 40], 0, L.WHITE, 200); T.front(-.13, .13, 1.41, 1.60, .042); lit(m, W, 0, L.WHITE, 230); T.front(-.1, .06, 1.52, 1.56, .044); } lit(m, [250, 250, 248]); m.cyl(.44, .9, .3, .07, 1.2, .07, 12, true); m.cyl(-.44, .9, .3, .07, 1.2, .07, 12, true);
};
P[GK.TANK] = (m, R, lod) => { // live fish
  const H = fr(m), w = .8; m.g = G.SOLID; m.mat(L.WHITE, [40, 60, 90], F.SHINY); H.box(-w, w, 0, .6, 0, .7, 'flr'); lit(m, [44, 130, 170], F.SHINY, L.WHITE, 110); H.box(-w + .02, w - .02, .62, 1.42, .06, .1, 'f'); lit(m, [90, 180, 210], 0, L.WHITE, 90); H.box(-w, w, .6, .62, 0, .7, 'ft'); for (let i = 0; i < (lod ? 5 : 11); i++) { const x = R.r(-.6, .6), y = R.r(.72, 1.3), z = R.r(.2, .6), s = R.chance(.5) ? 1 : -1; lit(m, R.pick([[60, 72, 78], [190, 200, 206], [230, 120, 70]]), F.SHINY); m.tube([-.13, -.09, 0, .07, .12].map(t => [x + s * t, y, z]), t => .032 * sqrt(max(.04, 1 - (t * 1.1 - .45) ** 2 * 3)), 6); const T = [x + s * .11, y, z]; H.q(T, [x + s * .17, y + .04, z], [x + s * .15, y, z], [x + s * .17, y - .04, z], 0, 0, 1, 1); H.q(T, [x + s * .17, y - .04, z], [x + s * .15, y, z], [x + s * .17, y + .04, z], 0, 0, 1, 1); } m.mat(L.WHITE, [180, 214, 214], F.SHINY); for (const x of [-w, w - .02]) for (const z of [0, .68]) H.box(x, x + .02, .6, 1.5, z, z + .02, 'fblr'); for (const z of [0, .68]) H.box(-w, w, 1.48, 1.5, z, z + .02, 'fblrtu'); lit(m, [200, 236, 255], 0, L.WHITE, 230); H.box(-w + .1, w - .1, 1.5, 1.54, .3, .4, 'fbu'); for (let i = 0; i < 9; i++) { lit(m, [214, 240, 250], F.SHINY); m.ball(-.6 + R.r(-.03, .03), .7 + i * .08, .5, .012, 5, 3); }
};
P[GK.BAR] = (m, R, lod) => { // red and white crowd barrier, gate beside a till
  const H = fr(m); m.g = G.SOLID; steel(m); for (const x of [-.7, .7]) m.tube([[x, 0, 0], [x, .95, 0]], .022, 7); for (const y of [.5, .93]) m.tube([[-.7, y, 0], [.7, y, 0]], .016, 6); m.mat(L.WHITE, [212, 32, 42], F.SHINY); H.box(-.66, .66, .58, .86, -.006, .006, 'fblrtu'); m.mat(L.WHITE, W); for (const f of [1, -1]) { const S = new Frame(m, 0, 0, 0, f); m.mat(L.GOB2, W, F.SIGN, 60); S.front(-.6, .6, .645, .795, .008, 0, 1 - 1.98 / 8, 1, 1 - 1.02 / 8); }
};
P[GK.RIDE] = (m, R, lod) => { // coin ride: a little red car
  const H = fr(m); m.g = G.SOLID; m.mat(L.WHITE, [250, 206, 60], F.SHINY); H.box(-.42, .42, 0, .22, 0, 1.3, 'fblrt', .5); black(m); m.cyl(0, .22, .65, .12, .34, .10, 10, false); m.mat(L.WHITE, W, IT | F.SHINY); H.box(-.32, .32, .34, .60, .12, 1.2, 'fblrtu', .5); m.ball(0, .60, 1.0, .30, 14, 7, .5); H.box(-.32, .32, .6, .84, .12, .3, 'fblrt'); lit(m, [255, 246, 200], 0, L.WHITE, 220); for (const s of [1, -1]) m.ball(s * .2, .54, 1.2, .06, 9, 6); black(m); for (const s of [1, -1]) for (const z of [.32, 1.0]) { m.tube([[s * .28, .38, z], [s * .37, .38, z]], .13, lod ? 7 : 12); m.ball(s * .37, .38, z, .125, 9, 5, 1); } m.tube([[0, .62, .78], [0, .84, .66]], .012, 4); m.tube(Array.from({ length: 10 }, (_, i) => [cos(i * .698) * .1, .86 + sin(i * .698) * .06, .65 + sin(i * .698) * .08]), .012, 5);
};
P[GK.BALE] = (m, R, lod) => { // pallet of rice sacks or drink cases
  const H = fr(m); m.g = G.SOLID; m.mat(L.WOOD, [186, 146, 98]); for (const x of [-.5, 0, .5]) H.box(x - .06, x + .06, 0, .12, 0, 1, 'fblr', .8); H.box(-.6, .6, .12, .15, 0, 1, 'fblrt', .8); for (let k = 0; k < 5; k++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = -.3 + i * .6, z = .25 + j * .5, y = .15 + k * .15; lit(m, sh(k % 2 ? [244, 234, 206] : [236, 222, 186], R.r(.95, 1.04))); blob(m, x, y + .075, z, .31, .105, 0, 0, lod ? 6 : 9); H.box(x - .25, x + .25, y + .01, y + .145, z - .21, z + .21, 'fblrt'); lit(m, [60, 140, 70]); H.front(x - .14, x + .14, y + .03, y + .11, z + .213); lit(m, [214, 32, 42]); H.top(x - .14, x + .14, y + .148, z - .1, z + .1); } card(H, 6, 0, .95, .34, .5);
};
export const KITS3 = P;
export const SOLIDG = {
  ...Object.fromEntries([171, 172, 173, 174, 175, 176, 177, 178].map(i => [i, [.675, 0, .46, 1.9]])), [GK.END]: [.5, 0, .57, 1.95],
  ...Object.fromEntries([GK.ROUND, GK.BIG, GK.LONG, GK.LEAFY, GK.DRAGON, GK.BANANA].map(i => [i, [.6, 0, 1, 1.25]])), [GK.MEAT]: [.7, 0, 1.06, 1.1], [GK.FISH]: [.7, 0, 1.06, 1.1],
  ...Object.fromEntries([GK.C_VEG, GK.C_MEAT, GK.C_MILK, GK.C_COLD].map(i => [i, [.75, 0, .86, 2.1]])), [GK.FREEZE]: [1.1, 0, 1, .95], [GK.BREAD]: [.75, 0, .96, 1.8], [GK.LOAF]: [.75, .1, .75, 1.1], [GK.OVEN]: [1.05, 0, 1.1, 2.3], [GK.TROLLEY]: [.32, 0, .65, 1.8], [GK.DELI]: [.8, 0, .96, 1.35],
  [GK.CHECK]: [.68, -1.72, 1.72, 1.2], [GK.SELF]: [.55, .05, .62, 1.6], [GK.CARTS]: [.28, -.55, 1.7, 1], [GK.CART]: [.28, -.55, .45, 1], [GK.BASKETS]: [.24, 0, .36, .9], [GK.JARS]: [.75, 0, 1, 1.5], [GK.CANDY]: [.75, 0, 1, 1.2], [GK.GIFT]: [1.0, 0, .7, 1.7], [GK.MAI]: [.4, -.4, .4, 2], [GK.GOAT]: [.6, -.2, .1, 1.8],
  [GK.CLAW]: [.42, 0, 1, 2], [GK.ARC]: [.36, 0, .8, 2], [GK.RACE]: [.5, 0, 1.7, 1.6], [GK.WASH]: [.72, 0, .68, 1.8], [GK.TVS]: [.75, 0, .5, 2.5], [GK.LUGG]: [.75, 0, .44, 2.4], [GK.BED]: [.92, 0, 2.12, .7], [GK.BOOKS]: [.75, 0, .32, 2.2], [GK.LOCK]: [.9, 0, .52, 1.9], [GK.SCALE]: [.63, -.02, .63, 1.2], [GK.TANK]: [.8, 0, .7, 1.5], [GK.BAR]: [.72, -.05, .05, .95], [GK.RIDE]: [.42, 0, 1.3, .9], [GK.BALE]: [.6, 0, 1, .95]
};
