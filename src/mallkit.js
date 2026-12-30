// Furniture that only a shopping centre has: jewellery cases, shoe and bag walls, dining booths, toys, escalator steps.
// Same rules as shopkit.js: back at z = 0, facing +z.
import { L } from './layers.js';
import { F, G, Frame } from './mesh.js';
import { NUM0, ROWS } from './malldata.js';
import { lit, sh, GOODS, CLOTHC, bottle } from './shopkit.js';

const W = [255, 255, 255];
export const MK = { CASE: 136, SHOEW: 137, BAGW: 138, DINE: 139, TOYW: 140, TABLE: 141, STEP: 142, MUPI: 143, POT: 144, SEAT: 145, PERF: 146, GLASSES: 147, DESK: 148, SCREEN: 149, LANE: 150, TREAD: 151, CAFE: 152, GARL: 153, TRACK: 154, TREE: 155, BIN: 156, WATCH: 157, CAB: 158, LDOOR: 159, NUM: 160, CSEAT: 169, POP: 170 };
const P = {};
const { sin, cos } = Math;
const fr = m => new Frame(m, 0, 0, 0, 1);
const pole = (m, x, y, z, y1, r = .012, n = 5) => m.tube([[x, y, z], [x, y1, z]], r, n);

// lit glass case with little trays of gold
const showcase = watch => (m, R, lod) => {
  const H = fr(m), w = .8;
  m.g = G.SOLID;
  m.mat(L.WOOD, [96, 62, 46], F.SHINY);
  H.box(-w, w, .06, .62, .02, .58, 'fblr', .6, 200, 250);
  m.mat(L.WHITE, [30, 28, 30]);
  H.box(-w + .03, w - .03, 0, .06, .05, .55, 'fblr');
  lit(m, [250, 246, 236], 0, L.WHITE, 120);
  H.top(-w, w, .63, .02, .58);
  m.mat(L.WHITE, [222, 224, 228], F.SHINY);
  for (const y of [.62, .99]) for (const [a, b, c, d] of [[-w, w, .565, .58], [-w, w, .02, .035], [-w, -w + .015, .02, .58], [w - .015, w, .02, .58]]) H.box(a, b, y, y + .018, c, d, 'fblrtu');
  for (const x of [-w, w - .015]) for (const z of [.02, .565]) H.box(x, x + .015, .62, 1.0, z, z + .015, 'fblr');
  lit(m, [255, 250, 236], 0, L.WHITE, 255);
  H.box(-w + .03, w - .03, .972, .986, .05, .075, 'fu');
  if (lod) return;
  if (watch) { // two rows of watches standing on their cuffs
    for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) {
      const x = -w + .13 + i * .167, z = .40 - j * .21, y = .632 + j * .045, st = R.pick([[30, 30, 34], [30, 30, 34], [186, 190, 198], [186, 190, 198], [110, 68, 42], [212, 172, 90], [170, 30, 36]]), rim = st[0] > 200 ? st : R.chance(.3) ? [36, 36, 40] : [200, 204, 212], fc = R.pick([[22, 24, 30], [240, 240, 236], [24, 48, 92], [26, 70, 58]]);
      lit(m, [236, 232, 224]);
      if (j) H.box(x - .05, x + .05, .632, y, z - .05, z + .05, 'fblrt');
      m.mat(L.WHITE, st, F.SHINY);
      m.tube([[x, y + .01, z + .032], [x, y + .055, z + .040], [x, y + .10, z + .012], [x, y + .105, z - .02], [x, y + .05, z - .045], [x, y + .01, z - .03]], .013, 5);
      const n = [0, .28, .96], c = [x, y + .062, z + .052], P = (r, a, o) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * n[2] + n[1] * o, c[2] - Math.sin(a) * r * n[1] + n[2] * o];
      for (let q = 0; q < 12; q++) {
        const a = q * .5236, b = a + .5236;
        m.mat(L.WHITE, rim, F.SHINY);
        m.quad(...P(.026, a, 0), ...P(.026, b, 0), ...P(.024, b, .008), ...P(.024, a, .008));
        m.quad(...P(.024, a, .008), ...P(.024, b, .008), ...P(.019, b, .009), ...P(.019, a, .009));
        lit(m, fc, F.SHINY, L.WHITE, 50);
        if (!(q & 1)) m.quad(...P(0, 0, .008), ...P(.019, a, .008), ...P(.019, b, .008), ...P(.019, b + .5236, .008));
      }
      lit(m, fc[0] > 100 ? [20, 20, 24] : [240, 240, 240]);
      for (const [a, l] of [[2.6, .010], [.6, .015]]) {
        const p = P(l, a, .0095), d = P(.0012, a + 1.57, .0095), e = P(.0012, a - 1.57, .0095);
        m.quad(...e, ...p, ...p.map((v, i) => v + (d[i] - e[i]) * .5), ...d);
      }
    }
    return;
  }
  for (let i = 0; i < 6; i++) {
    const x = -w + .16 + i * .255, c = i % 3 === 1 ? [226, 218, 204] : [34, 32, 40];
    lit(m, c, 0, L.WHITE, 60);
    H.q([x - .10, .635, .50], [x + .10, .635, .50], [x + .10, .70, .16], [x - .10, .70, .16], 0, 0, 1, 1);
    for (let j = 0; j < 9; j++) {
      const u = x - .066 + (j % 3) * .066, t = (j / 3 | 0) * .3 + .2;
      lit(m, R.chance(.65) ? [236, 186, 76] : [226, 232, 240], F.SHINY, L.WHITE, 90);
      m.ball(u, .642 + .065 * t + .008, .50 - .34 * t, .011, 5, 3);
    }
  }
};
P[MK.CASE] = showcase(0);
P[MK.WATCH] = showcase(1);
// shoes in pairs on lit shelves
const shoe = (m, x, y, z, c, sole, lod) => {
  const H = fr(m), n = lod ? 2 : 4, T = [[-.13, .085, .036], [-.07, .095, .038], [.02, .068, .040], [.09, .046, .040], [.135, .030, .024]];
  lit(m, sole);
  H.box(x - .04, x + .04, y, y + .016, z - .13, z + .135, 'flrb');
  lit(m, c);
  for (let i = 0; i < 4; i += lod ? 2 : 1) {
    const a = T[i], b = T[Math.min(4, i + (lod ? 2 : 1))];
    H.q([x - a[2], y + a[1], z + a[0]], [x - b[2], y + b[1], z + b[0]], [x + b[2], y + b[1], z + b[0]], [x + a[2], y + a[1], z + a[0]], 0, 0, 1, 1);
    H.q([x + b[2], y + .014, z + b[0]], [x + a[2], y + .014, z + a[0]], [x + a[2], y + a[1], z + a[0]], [x + b[2], y + b[1], z + b[0]], 0, 0, 1, 1);
    H.q([x - a[2], y + .014, z + a[0]], [x - b[2], y + .014, z + b[0]], [x - b[2], y + b[1], z + b[0]], [x - a[2], y + a[1], z + a[0]], 0, 0, 1, 1);
  }
  H.front(x - .024, x + .024, y + .014, y + .03, z + .1355);
};
P[MK.SHOEW] = (m, R, lod) => {
  const H = fr(m), w = .75;
  m.g = G.SOLID;
  lit(m, [244, 242, 236], 0, L.WHITE, 60);
  H.front(-w, w, 0, 2.5, .01, 0, 0, 1, 1, 190, 235);
  lit(m, [214, 206, 194], 0, L.WOOD, 40);
  H.box(-w, w, 0, .34, .01, .36, 'flrt', .6);
  for (let k = 0; k < 6; k++) {
    const y = .36 + k * .355;
    if (k) {
      lit(m, [250, 248, 242], 0, L.WHITE, 60);
      H.box(-w, w, y - .025, y, .01, .32, 'flrtu');
      lit(m, [255, 244, 220], 0, L.WHITE, 235);
      H.box(-w + .02, w - .02, y - .034, y - .025, .27, .29, 'fu');
    }
    if (lod) {
      for (let i = 0; i < 6; i++) {
        lit(m, R.pick(CLOTHC));
        H.box(-w + .06 + i * .245, -w + .22 + i * .245, y, y + .09, .06, .28, 'ft');
      }
      continue;
    }
    for (let i = 0; i < 5; i++) {
      const c = R.pick([...CLOTHC, [240, 240, 238], [30, 30, 34], [240, 240, 238]]), s = R.chance(.7) ? [246, 246, 242] : [40, 38, 36], x = -w + .15 + i * .30;
      shoe(m, x - .046, y, .165, c, s, lod);
      shoe(m, x + .046, y, .165, c, s, lod);
    }
  }
};
// handbags and suitcases
P[MK.BAGW] = (m, R, lod) => {
  const H = fr(m), w = .75;
  m.g = G.SOLID;
  lit(m, [238, 230, 220], 0, L.WHITE, 55);
  H.front(-w, w, 0, 2.5, .01, 0, 0, 1, 1, 190, 235);
  for (let k = 0; k < 4; k++) {
    const y = [.0, .80, 1.32, 1.84][k];
    if (k) {
      lit(m, [212, 176, 132], 0, L.WOOD, 50);
      H.box(-w, w, y - .03, y, .01, .36, 'flrtu', .6);
      lit(m, [255, 240, 212], 0, L.WHITE, 235);
      H.box(-w + .02, w - .02, y - .04, y - .03, .31, .33, 'fu');
    }
    for (let i = 0; i < (k ? 4 : 3); i++) {
      const c = R.pick([[150, 40, 44], [36, 36, 40], [196, 150, 100], [230, 200, 190], [60, 84, 110], [120, 80, 56], [232, 226, 214]]), x = -w + (i + .5) * 2 * w / (k ? 4 : 3);
      lit(m, c, k ? 0 : F.SHINY);
      if (!k) {
        const h = .52 + (i % 3) * .08;
        H.box(x - .19, x + .19, .05, h, .06, .32, 'flrt', .5, 210, 250);
        if (!lod) {
          lit(m, sh(c, .7));
          for (let q = -2; q < 3; q++) H.box(x + q * .07 - .006, x + q * .07 + .006, .08, h - .03, .32, .326, 'flr');
        }
        m.mat(L.WHITE, [180, 184, 190], F.SHINY);
        m.tube([[x - .08, h, .12], [x - .08, h + .2, .12], [x + .08, h + .2, .12], [x + .08, h, .12]], .008, 4);
      } else {
        const s = R.r(.10, .15), h = R.r(.17, .26);
        H.q([x - s, y, .25], [x + s, y, .25], [x + s * .8, y + h, .21], [x - s * .8, y + h, .21], 0, 0, 1, 1);
        H.q([x + s, y, .25], [x + s, y, .11], [x + s * .8, y + h, .15], [x + s * .8, y + h, .21], 0, 0, 1, 1);
        H.q([x - s, y, .11], [x - s, y, .25], [x - s * .8, y + h, .21], [x - s * .8, y + h, .15], 0, 0, 1, 1);
        H.top(x - s * .8, x + s * .8, y + h, .15, .21);
        if (!lod) {
          m.tube([[x - s * .5, y + h, .18], [x - s * .4, y + h + .10, .18], [x + s * .4, y + h + .10, .18], [x + s * .5, y + h, .18]], .007, 4);
          m.mat(L.WHITE, [230, 190, 90], F.SHINY);
          H.front(x - .014, x + .014, y + h * .55, y + h * .72, .238);
        }
      }
    }
  }
};
// restaurant table for four with padded benches and a grill in the middle
P[MK.DINE] = (m, R, lod) => {
  const H = fr(m);
  m.g = G.SOLID;
  lit(m, [118, 78, 52], F.SHINY, L.WOOD, 22);
  H.box(-.62, .62, .70, .75, .70, 1.45, 'fblrtu', .8);
  m.mat(L.WHITE, [40, 38, 38]);
  H.box(-.5, .5, 0, .70, 1.03, 1.12, 'fblr');
  for (const s of [0, 1]) {
    const a = s ? 1.62 : .08, b = s ? 2.07 : .53, back = s ? [2.0, 2.10] : [.05, .15];
    lit(m, [70, 48, 38], 0, L.WOOD, 20);
    H.box(-.62, .62, 0, .36, a, b, 'fblr', .8);
    m.mat(L.WHITE, W, F.ATLAS | F.SIGN, 26);
    H.box(-.62, .62, .36, .47, a, b, 'fblrt');
    H.box(-.62, .62, .47, 1.0, ...back, 'fblrt');
    if (!lod) {
      m.mat(L.WHITE, [30, 26, 24]);
      for (const x of [-.2, .2]) s ? H.box(x - .004, x + .004, .5, .98, back[0] - .003, back[0], 'b') : H.box(x - .004, x + .004, .5, .98, back[1], back[1] + .003, 'f');
    }
  }
  m.mat(L.WHITE, [90, 92, 96], F.SHINY);
  m.cyl(0, .75, 1.075, .17, .775, .17, lod ? 8 : 18, true);
  lit(m, [250, 120, 50], 0, L.WHITE, 120);
  m.cyl(0, .775, 1.075, .12, .778, .12, lod ? 8 : 16, true);
  if (lod) return;
  for (const [x, z] of [[-.38, .86], [.38, .86], [-.38, 1.3], [.38, 1.3]]) {
    lit(m, [244, 242, 236], F.SHINY);
    m.cyl(x, .75, z, .055, .765, .095, 14, false);
    lit(m, R.pick([[196, 70, 50], [90, 150, 60], [222, 160, 70]]));
    m.cyl(x, .753, z, .06, .764, .06, 10, true);
    lit(m, [230, 236, 240], F.SHINY);
    m.cyl(x + .13, .75, z, .028, .84, .032, 8, false);
  }
  for (const [x, z, c] of [[-.12, .8, [176, 40, 40]], [.14, 1.38, [150, 60, 50]], [-.14, 1.36, [120, 160, 70]]]) {
    lit(m, [40, 40, 44], F.SHINY);
    H.box(x - .10, x + .10, .75, .765, z - .055, z + .055, 'fblrt');
    lit(m, c);
    for (let i = 0; i < 4; i++) H.box(x - .08 + i * .042, x - .045 + i * .042, .765, .782, z - .04, z + .04, 'fblrt');
  }
  bottle(m, -.02, .75, 1.32, .026, .18, [60, 30, 18], [196, 36, 30], 8);
};
// toys
P[MK.TOYW] = (m, R, lod) => {
  const H = fr(m), w = .75;
  m.g = G.SOLID;
  lit(m, [255, 214, 70], 0, L.WHITE, 50);
  H.front(-w, w, 0, 2.3, .01, 0, 0, 1, 1, 200, 240);
  for (let k = 0; k < 5; k++) {
    const y = .08 + k * .44;
    lit(m, [250, 250, 248], 0, L.WHITE, 50);
    H.box(-w, w, y - .03, y, .01, .42, 'flrtu');
    for (let x = -w + .14; x < w - .06; x += R.r(.20, .30)) {
      const c = R.pick(GOODS), t = R.i(4), n = lod ? 5 : 10;
      lit(m, c, t === 1 ? F.SHINY : 0);
      if (t === 0) { // soft bear
        m.ball(x, y + .09, .24, .075, n, 5);
        m.ball(x, y + .205, .25, .058, n, 5);
        if (!lod) {
          for (const s of [1, -1]) {
            m.ball(x + s * .045, y + .255, .24, .022, 6, 4);
            m.ball(x + s * .075, y + .11, .28, .028, 6, 4);
            m.ball(x + s * .045, y + .03, .30, .032, 6, 4);
          }
          lit(m, [246, 232, 210]);
          m.ball(x, y + .192, .30, .024, 6, 4);
          lit(m, [26, 24, 24]);
          for (const s of [1, -1]) m.ball(x + s * .022, y + .222, .300, .008, 5, 3);
        }
      } else if (t === 1) m.ball(x, y + .09, .24, .09, n + 2, 6);
      else {
        const h = R.r(.18, .32);
        H.box(x - .09, x + .09, y, y + h, .10, .36, 'flrt');
        lit(m, R.pick(GOODS));
        H.front(x - .06, x + .06, y + h * .45, y + h * .85, .362);
        lit(m, W);
        H.front(x - .06, x + .06, y + h * .15, y + h * .3, .362);
      }
    }
  }
};
// table of folded shirts
P[MK.TABLE] = (m, R, lod) => {
  const H = fr(m);
  m.g = G.SOLID;
  lit(m, [206, 172, 130], 0, L.WOOD, 30);
  H.box(-.75, .75, .72, .77, .0, .8, 'fblrtu', .7);
  H.box(-.72, .72, .24, .28, .03, .77, 'fblrt', .7);
  m.mat(L.WHITE, [44, 44, 48]);
  for (const x of [-.7, .7]) for (const z of [.05, .75]) pole(m, x, 0, z, .72, .018, 4);
  for (const y of [.28, .77])
    for (let i = 0; i < 5; i++)
      for (const z of [.22, .58]) {
        const c = R.pick(CLOTHC), n = lod ? 1 : 3 + R.i(3), h = lod ? .14 : .032, x = -.57 + i * .285;
        for (let k = 0; k < n; k++) {
          lit(m, sh(c, k & 1 ? .92 : 1));
          H.box(x - .11, x + .11, y + k * h, y + k * h + h * .92, z - .15, z + .15, 'fblrt');
        }
      }
};
P[MK.STEP] = m => {
  const H = fr(m);
  m.g = G.SOLID;
  m.mat(L.WHITE, [92, 94, 98]);
  H.box(-.52, .52, -.30, 0, -.205, .205, 'fb');
  m.mat(L.TIN, [112, 114, 118], F.SHINY);
  H.top(-.52, .52, 0, -.205, .205, 0, 0, 2.4, .5);
  m.mat(L.WHITE, [232, 184, 40]);
  for (const z of [-.2045, .1905]) H.top(-.52, .52, .002, z, z + .014);
  for (const x of [-.52, .50]) H.top(x, x + .02, .002, -.205, .205);
};
P[MK.TREAD] = m => { // comb plate at both ends
  const H = fr(m);
  m.g = G.SOLID;
  m.mat(L.WHITE, [150, 152, 158], F.SHINY);
  H.box(-.6, .6, -.02, .012, -.6, .6, 'fblrt', 1);
  m.mat(L.WHITE, [232, 184, 40]);
  H.top(-.55, .55, .015, .54, .58);
};
// free-standing light box with an abstract picture
P[MK.MUPI] = (m, R, lod) => {
  const H = fr(m);
  m.g = G.SOLID;
  m.mat(L.WHITE, [36, 38, 42], F.SHINY);
  H.box(-.46, .46, 0, 2.05, -.09, .09, 'fblrt', .5);
  for (const s of [1, -1]) {
    const S = s > 0 ? H : new Frame(m, 0, 0, 0, -1);
    m.mat(L.WHITE, W, F.ATLAS | F.SIGN, 150);
    S.front(-.41, .41, .22, 1.98, .094);
    lit(m, [255, 252, 246], 0, L.WHITE, 190);
    S.front(-.30, .30, 1.60, 1.70, .096);
    S.front(-.30, .12, 1.48, 1.53, .096);
    lit(m, [255, 255, 255], 0, L.WHITE, 150);
    m.cyl(S.X(.05, .097), .80, S.Z(.05, .097), .16, 1.2, .1, 10, false);
    S.front(-.30, .30, .34, .42, .096);
  }
};
P[MK.POT] = (m, R, lod) => {
  m.g = G.SOLID;
  m.mat(L.WHITE, [240, 238, 232], F.SHINY);
  m.cyl(0, 0, 0, .24, .62, .32, lod ? 8 : 20, true);
  m.mat(L.WHITE, [74, 54, 40]);
  m.cyl(0, .60, 0, .29, .625, .29, lod ? 8 : 16, true);
  const n = lod ? 9 : 22;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, h = R.r(.6, 1.35), r = R.r(.28, .72), w = R.r(.05, .085);
    m.mat(L.WHITE, sh([58, 128, 62], R.r(.7, 1.25)));
    const c = Math.cos(a), s = Math.sin(a), q = (t, k) => [c * r * t * t - s * w * k * Math.sin(Math.PI * Math.min(1, t * .9 + .1)), .6 + h * (t - .28 * t * t * t), s * r * t * t + c * w * k * Math.sin(Math.PI * Math.min(1, t * .9 + .1))];
    for (let j = 0; j < 4; j++) {
      const A = q(j / 4, -1), B = q(j / 4, 1), C = q((j + 1) / 4, 1), D = q((j + 1) / 4, -1);
      m.quad(...A, ...B, ...C, ...D);
      m.quad(...B, ...A, ...D, ...C);
    }
  }
};
P[MK.SEAT] = (m, R, lod) => {
  const H = fr(m);
  m.g = G.SOLID;
  m.mat(L.WOOD, [178, 128, 86], F.SHINY);
  for (let i = 0; i < 4; i++) H.box(-.9, .9, .42, .46, .06 + i * .12, .165 + i * .12, 'fblrtu', .8);
  m.mat(L.WHITE, [70, 72, 78], F.SHINY);
  for (const x of [-.7, .7]) H.box(x - .03, x + .03, 0, .42, .08, .5, 'fblr');
};
// perfume and skin care, lit from behind
P[MK.PERF] = (m, R, lod) => {
  const H = fr(m), w = .75;
  m.g = G.SOLID;
  m.mat(L.WHITE, [34, 30, 34], F.SHINY);
  H.box(-w, w, 0, 2.5, .0, .05, 'flr');
  H.box(-w, w, 0, .78, .05, .42, 'flrt');
  for (let k = 0; k < 5; k++) {
    const y = .80 + k * .33;
    lit(m, [255, 236, 214], 0, L.WHITE, 170);
    H.front(-w + .04, w - .04, y + .02, y + .29, .053);
    m.mat(L.WHITE, [214, 186, 130], F.SHINY);
    if (k) H.box(-w, w, y - .012, y, .05, .30, 'flrtu');
    for (let i = 0; i < (lod ? 6 : 13); i++) {
      const c = R.pick([[232, 170, 180], [200, 150, 90], [120, 160, 200], [230, 210, 150], [60, 50, 70], [180, 210, 190]]), x = -w + .09 + i * (1.36 / (lod ? 6 : 13)), a = R.r(.025, .04), h = R.r(.09, .17);
      lit(m, c, F.SHINY, L.WHITE, 90);
      H.box(x - a, x + a, y, y + h, .15, .15 + a * 1.4, 'flrt');
      lit(m, [226, 196, 120], F.SHINY);
      H.box(x - a * .45, x + a * .45, y + h, y + h + .035, .16, .16 + a * .8, 'flrt');
    }
  }
};
P[MK.GLASSES] = (m, R, lod) => {
  const H = fr(m), w = .75;
  m.g = G.SOLID;
  lit(m, [206, 160, 110], 0, L.WOOD, 40);
  H.box(-w, w, 0, 1.75, 0, .30, 'flrtb', .7);
  for (let k = 0; k < 6; k++) {
    const y = .50 + k * .205;
    lit(m, [255, 240, 214], 0, L.WHITE, 130);
    H.front(-w + .04, w - .04, y, y + .17, .302);
    if (lod) continue;
    for (let i = 0; i < 7; i++) {
      const x = -w + .13 + i * .205;
      lit(m, R.pick([[30, 28, 30], [120, 70, 40], [190, 150, 90], [60, 60, 80]]));
      for (const s of [1, -1]) m.cyl(x + s * .032, y + .055, .325, .026, y + .10, .026, 6, true);
      H.box(x - .06, x + .06, y + .098, y + .106, .318, .34, 'flrt');
    }
  }
};
// cash desk of a chain shop: white, stone top, two tills
P[MK.DESK] = (m, R, lod) => {
  const H = fr(m);
  m.g = G.SOLID;
  m.mat(L.WHITE, W, F.ATLAS | F.SIGN, 30);
  H.box(-1.1, 1.1, 0, .98, .0, .6, 'fblr');
  m.mat(L.STONE, [240, 238, 232], F.SHINY);
  H.box(-1.15, 1.15, .98, 1.03, -.04, .66, 'fblrtu', .5);
  lit(m, [255, 236, 200], 0, L.WHITE, 220);
  H.box(-1.1, 1.1, .05, .07, .6, .612, 'fu');
  if (lod) return;
  for (const x of [-.55, .55]) {
    m.mat(L.WHITE, [34, 36, 40], F.SHINY);
    H.box(x - .16, x + .16, 1.12, 1.36, .20, .23, 'fblrt');
    H.box(x - .02, x + .02, 1.03, 1.14, .16, .2, 'fblrt');
    lit(m, [110, 190, 226], 0, L.WHITE, 130);
    H.back(x - .145, x + .145, 1.135, 1.345, .199);
  }
  lit(m, [240, 238, 232]);
  for (let i = 0; i < 3; i++) H.box(-.12 + i * .1, -.04 + i * .1, 1.03, 1.2 - i * .03, .3, .36, 'fblrt');
};
P[MK.SCREEN] = (m, R, lod) => { // film posters in a row, invented pictures
  const H = fr(m);
  m.g = G.SOLID;
  m.mat(L.WHITE, [28, 26, 30], F.SHINY);
  H.box(-.52, .52, .55, 2.35, 0, .07, 'flrtu');
  m.mat(L.WHITE, W, F.ATLAS | F.SIGN, 150);
  H.front(-.46, .46, .62, 2.28, .073);
  lit(m, [255, 226, 160], 0, L.WHITE, 200);
  m.cyl(.1, 1.45, .075, .22, 1.46, .22, 18, true);
  H.front(-.10, .30, 1.35, 1.72, .076);
  lit(m, [20, 18, 26], 0, L.WHITE, 40);
  H.q([-.46, .62, .078], [.46, .62, .078], [.46, 1.0, .078], [-.46, 1.24, .078], 0, 0, 1, 1);
  H.front(-.17, -.05, 1.1, 1.52, .079);
  m.ball(-.11, 1.58, .08, .06, 8, 5, 1);
  lit(m, [255, 250, 240], 0, L.WHITE, 190);
  H.front(-.36, .36, .80, .88, .080);
};
P[MK.LANE] = (m, R, lod) => { // one bowling lane, 12 m
  const H = fr(m);
  m.g = G.SOLID;
  lit(m, [206, 172, 130], F.SHINY, L.WOOD, 24);
  H.box(-.53, .53, 0, .09, 0, 12, 'ftlr', .5);
  m.mat(L.WHITE, [40, 40, 48]);
  for (const s of [-.72, .72]) H.box(s - .18, s + .18, 0, .03, 0, 12, 'ft');
  lit(m, [120, 40, 170], 0, L.WHITE, 160);
  H.box(-.9, .9, .75, 1.7, 0, .06, 'f');
  lit(m, [16, 14, 22]);
  H.box(-.9, .9, 0, .75, 0, .02, 'f');
  lit(m, [250, 248, 242], F.SHINY, L.WHITE, 90);
  for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) {
    const x = (i - r / 2) * .29, z = 1.05 - r * .24;
    m.cyl(x, .09, z, .028, .20, .058, 8, false);
    m.cyl(x, .20, z, .058, .36, .022, 8, false);
    m.ball(x, .41, z, .032, 8, 5);
  }
  lit(m, [255, 220, 120], 0, L.WHITE, 220);
  for (const s of [-.88, .88]) H.box(s - .02, s + .02, .03, .05, 0, 12, 't');
};
// round table with two tub chairs and two glasses
P[MK.CAFE] = (m, R, lod) => {
  const n = lod ? 8 : 20;
  m.g = G.SOLID;
  lit(m, [168, 120, 78], F.SHINY, L.WOOD, 20);
  m.cyl(0, .71, .42, .38, .745, .40, n, true);
  m.mat(L.WHITE, [34, 34, 36], F.SHINY);
  m.cyl(0, .02, .42, .03, .71, .03, 6, false);
  m.cyl(0, 0, .42, .24, .025, .22, n, true);
  for (const s of [1, -1]) {
    const x = s * .86, H = new Frame(m, 0, 0, 0, 1);
    m.mat(L.WHITE, W, F.ATLAS);
    m.cyl(x, .20, .42, .25, .44, .28, n, true);
    const k = lod ? 5 : 11, q = (i, r) => [x + s * Math.cos((i / k - .5) * 3.3) * r, .42 + Math.sin((i / k - .5) * 3.3) * r];
    for (let i = 0; i < k; i++) {
      const a = q(i, .26), b = q(i + 1, .26), c = q(i, .32), d = q(i + 1, .32), h = .78;
      for (const [A, B] of [[a, b], [d, c], [b, a], [c, d]]) m.quad(A[0], .40, A[1], B[0], .40, B[1], B[0], h, B[1], A[0], h, A[1]);
      m.quad(a[0], h, a[1], b[0], h, b[1], d[0], h, d[1], c[0], h, c[1]);
      m.quad(c[0], h, c[1], d[0], h, d[1], b[0], h, b[1], a[0], h, a[1]);
    }
    m.mat(L.WHITE, [40, 36, 34]);
    for (const [u, v] of [[-.16, -.16], [.16, -.16], [.16, .16], [-.16, .16]]) m.tube([[x + u * 1.2, 0, .42 + v * 1.2], [x + u, .2, .42 + v]], .014, 4);
    if (lod) continue;
    lit(m, s > 0 ? [92, 54, 34] : [216, 170, 120], F.SHINY);
    m.cyl(s * .17, .745, .40, .030, .86, .038, 10, false);
    lit(m, [250, 246, 238]);
    m.cyl(s * .17, .86, .40, .038, .885, .036, 10, true);
    m.tube([[s * .17, .80, .40], [s * .19, .96, .41]], .004, 4);
  }
};
// one swag of pine garland with a red velvet bow, hung along a balustrade
P[MK.GARL] = (m, R, lod) => {
  const w = 1.2, y = t => 1.02 - .30 * (1 - (t * 2 - 1) ** 2), at = t => [lerp3(-w, w, t), y(t), .05], n = lod ? 30 : 210;
  m.g = G.SOLID;
  m.mat(L.WHITE, [30, 62, 34]);
  m.tube(Array.from({ length: lod ? 5 : 11 }, (_, i) => at(i / (lod ? 4 : 10))), .036, lod ? 4 : 6);
  for (let i = 0; i < n; i++) {
    const p = at(R.n()), a = R.r(0, 6.28), l = R.r(.08, .13) * (lod ? 1.5 : 1), q = R.r(-.05, .05), s = lod ? .03 : .010;
    m.mat(L.WHITE, sh([44, 96, 50], R.r(.7, 1.35)));
    const dx = q + R.r(-.05, .05), dy = Math.cos(a) * l, dz = Math.sin(a) * l * .8;
    m.quad(p[0] - s, p[1], p[2], p[0] + s, p[1], p[2], p[0] + dx + s * .4, p[1] + dy, p[2] + dz, p[0] + dx - s * .4, p[1] + dy, p[2] + dz);
    m.quad(p[0] + s, p[1], p[2], p[0] - s, p[1], p[2], p[0] + dx - s * .4, p[1] + dy, p[2] + dz, p[0] + dx + s * .4, p[1] + dy, p[2] + dz);
  }
  for (let i = 0; i < (lod ? 5 : 13); i++) {
    const p = at((i + .5) / (lod ? 5 : 13));
    lit(m, [255, 210, 130], 0, L.WHITE, 255);
    m.ball(p[0], p[1] + R.r(-.05, .05), p[2] + .07, lod ? .016 : .011, 5, 3);
    if (!lod && i % 3 === 1) {
      m.mat(L.WHITE, i & 1 ? [200, 150, 50] : [180, 24, 30], F.SHINY);
      m.ball(p[0] + .04, p[1] - .09, p[2] + .05, .036, 9, 6);
    }
  }
  for (const s of [w]) { // bow
    m.mat(L.WHITE, [176, 18, 26]);
    const c = [s, 1.03, .13];
    for (const q of [1, -1]) {
      m.tube([[c[0], c[1], c[2]], [c[0] + q * .11, c[1] + .08, c[2] + .02], [c[0] + q * .17, c[1] + .01, c[2]], [c[0] + q * .10, c[1] - .05, c[2] + .01], [c[0], c[1], c[2]]], .026, lod ? 3 : 6);
      m.quad(c[0] - .02, c[1], c[2], c[0] + .02, c[1], c[2], c[0] + q * .07 + .035, c[1] - .27, c[2] + .01, c[0] + q * .07 - .035, c[1] - .27, c[2] + .01);
      m.quad(c[0] + .02, c[1], c[2], c[0] - .02, c[1], c[2], c[0] + q * .07 - .035, c[1] - .27, c[2] + .01, c[0] + q * .07 + .035, c[1] - .27, c[2] + .01);
    }
    m.ball(...c, .034, 7, 5);
  }
};
const lerp3 = (a, b, t) => a + (b - a) * t;
// black lighting track with three heads, hung under a ceiling at y = 0
P[MK.TRACK] = (m, R, lod) => {
  const H = fr(m);
  m.g = G.SOLID;
  m.mat(L.WHITE, [34, 34, 38]);
  H.box(-1, 1, -.05, -.015, -.018, .018, 'fblrtu');
  for (const x of [-.7, 0, .7]) {
    m.mat(L.WHITE, [34, 34, 38]);
    if (!lod) m.tube([[x, -.04, 0], [x, -.11, 0]], .010, 4);
    m.tube([[x, -.10, -.05], [x, -.20, .09]], .042, lod ? 5 : 10);
    lit(m, [255, 238, 206], 0, L.WHITE, 255);
    m.ball(x, -.197, .086, .036, lod ? 5 : 9, 4);
  }
};
// the tall tree in the middle of the hall, with presents
P[MK.TREE] = (m, R, lod) => {
  const H = fr(m), n = lod ? 700 : 2600, rad = y => 1.55 * (1 - (y - .5) / 5.7) + .06;
  m.g = G.SOLID;
  m.mat(L.WHITE, [80, 56, 40]);
  m.cyl(0, 0, 0, .12, 1, .10, 8, false);
  m.mat(L.WHITE, [22, 48, 28]);
  m.cyl(0, .55, 0, 1.25, 6.0, .03, lod ? 9 : 16, false);
  for (let i = 0; i < n; i++) {
    const y = .5 + 5.6 * (1 - Math.sqrt(1 - R.n() * .995)), a = R.n() * 6.283, tier = .82 + .18 * ((y * 1.55) % 1 < .5 ? 1 : .55), r = rad(y) * tier, l = R.r(.20, .36) * (.5 + .5 * rad(y) / 1.5), w = R.r(.03, .055) * (lod ? 1.8 : 1), c = Math.cos(a), s = Math.sin(a), y1 = y - l * R.r(.15, .55);
    m.mat(L.WHITE, sh([40, 92, 50], R.r(.6, 1.4)));
    const p = [c * (r - l * .7), y, s * (r - l * .7)], q = [c * (r + l * .4), y1, s * (r + l * .4)];
    m.quad(p[0] - s * w, p[1], p[2] + c * w, p[0] + s * w, p[1], p[2] - c * w, q[0] + s * w * .3, q[1], q[2] - c * w * .3, q[0] - s * w * .3, q[1], q[2] + c * w * .3);
    m.quad(p[0] + s * w, p[1], p[2] - c * w, p[0] - s * w, p[1], p[2] + c * w, q[0] - s * w * .3, q[1], q[2] + c * w * .3, q[0] + s * w * .3, q[1], q[2] - c * w * .3);
  }
  for (let i = 0; i < (lod ? 70 : 190); i++) {
    const y = .7 + 5.2 * (1 - Math.sqrt(1 - R.n() * .99)), a = R.n() * 6.283, r = rad(y) + .05;
    if (i % 3) {
      lit(m, [255, 214, 138], 0, L.WHITE, 255);
      m.ball(Math.cos(a) * r, y, Math.sin(a) * r, .016, 5, 3);
    } else {
      m.mat(L.WHITE, R.pick([[196, 26, 34], [214, 166, 62], [214, 166, 62], [232, 228, 220]]), F.SHINY);
      m.ball(Math.cos(a) * r, y, Math.sin(a) * r, R.r(.05, .085), lod ? 6 : 12, lod ? 4 : 8);
    }
  }
  lit(m, [255, 214, 110], 0, L.WHITE, 220);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566 + 1.5708, b = a + .6283, b2 = a - .6283, y = 6.25;
    for (const z of [.05, -.05]) {
      const T = [[0, y, z], [Math.cos(b2) * .11, y + Math.sin(b2) * .11, 0], [Math.cos(a) * .30, y + Math.sin(a) * .30, 0], [Math.cos(b) * .11, y + Math.sin(b) * .11, 0]];
      z > 0 ? m.quad(...T[0], ...T[1], ...T[2], ...T[3]) : m.quad(...T[0], ...T[3], ...T[2], ...T[1]);
    }
  }
  for (let i = 0; i < 11; i++) { // presents
    const a = i * .571 + R.r(-.1, .1), r = R.r(1.25, 1.6), x = Math.cos(a) * r, z = Math.sin(a) * r, s = R.r(.13, .22), h = R.r(.18, .40), c = R.pick([[170, 24, 32], [26, 84, 56], [214, 170, 80], [236, 230, 218]]);
    m.mat(L.WHITE, c, F.SHINY);
    H.box(x - s, x + s, 0, h, z - s, z + s, 'fblrt');
    m.mat(L.WHITE, c[0] > 200 ? [176, 24, 32] : [226, 184, 90], F.SHINY);
    H.box(x - .02, x + .02, 0, h + .004, z - s - .004, z + s + .004, 'fblrt');
    H.box(x - s - .004, x + s + .004, 0, h + .004, z - .02, z + .02, 'fblrt');
    m.ball(x - .04, h + .03, z, .035, 6, 4);
    m.ball(x + .04, h + .03, z, .035, 6, 4);
  }
};
P[MK.BIN] = (m, R, lod) => {
  m.g = G.SOLID;
  m.mat(L.WHITE, [176, 180, 186], F.SHINY);
  m.cyl(0, 0, 0, .19, .74, .19, lod ? 8 : 18, false);
  m.mat(L.WHITE, [36, 38, 42]);
  m.cyl(0, .74, 0, .20, .80, .17, lod ? 8 : 18, true);
};
// lift cabin: steel sides, mirror at the back, light ceiling, handrail, buttons
P[MK.CAB] = (m, R, lod) => {
  const H = fr(m), w = 1, d = -2.08, h = 2.5;
  m.g = G.SOLID;
  m.mat(L.MARBLE, [150, 122, 102], F.SHINY);
  H.top(-w, w, 0, d, -.02, 0, 0, 1, 1);
  m.mat(L.WHITE, [196, 200, 206], F.SHINY);
  H.right(-w, 0, h, d, -.14);
  H.left(w, 0, h, d, -.14);
  H.front(-w, w, 0, .95, d);
  H.front(-w, w, 2.2, h, d);
  // mirror: the cabin seen back, cool silver with the bright ceiling and door edges in it
  m.mat(L.WHITE, [150, 166, 178], F.SHINY);
  H.front(-w, w, .95, 2.2, d + .004);
  m.mat(L.WHITE, [176, 190, 200], F.SHINY);
  for (const [a, b] of [[-.62, -.5], [.5, .62]]) H.front(a, b, .95, 2.06, d + .006);
  m.mat(L.WHITE, [126, 140, 152], F.SHINY);
  H.front(-.5, -.004, .95, 2.0, d + .006);
  H.front(.004, .5, .95, 2.0, d + .006);
  lit(m, [255, 250, 238], 0, L.WHITE, 150);
  H.front(-.6, .6, 2.09, 2.17, d + .007);
  m.mat(L.WHITE, [168, 172, 180], F.SHINY);
  for (const s of [1, -1]) H.box(s > 0 ? .58 : -w, s > 0 ? w : -.58, 0, h, -.16, -.13, 'fblr');
  H.box(-.58, .58, 2.2, h, -.16, -.13, 'fbu');
  for (const s of [1, -1]) for (const z of [-.62, -1.12, -1.6]) H.box(s * .998 - .004, s * .998 + .004, .1, 2.4, z - .006, z + .006, 'lrfb');
  lit(m, [255, 250, 238], 0, L.WHITE, 235);
  H.under(-w + .12, w - .12, h - .01, d + .12, -.28);
  m.mat(L.WHITE, [232, 232, 230]);
  H.under(-w, w, h, d, -.02);
  m.mat(L.WHITE, [206, 208, 214], F.SHINY);
  for (const s of [1, -1]) m.tube([[s * .93, .92, -.4], [s * .93, .92, d + .12]], .02, 8);
  m.tube([[-.88, .92, d + .07], [.88, .92, d + .07]], .02, 8);
  // button panel on the side wall: display on top, two columns of numbers, alarm and door buttons below
  const Q = new Frame(m, -w, 0, 1, 0);
  Q.x = -w;
  const at = z => -z; // along the wall
  m.mat(L.WHITE, [44, 46, 52], F.SHINY);
  Q.box(at(-.46), at(-1.08), .74, 1.94, .002, .022, 'flrtu');
  m.mat(L.WHITE, [212, 176, 104], F.SHINY);
  for (const [a, b, c, e] of [[.45, 1.09, 1.935, 1.95], [.45, 1.09, .73, .745]]) Q.box(a, b, c, e, .002, .026, 'flrtu');
  for (let k = 0; k < 6; k++) {
    const z = .62 + .085 - (k % 2) * .17, y = 1.06 + (k >> 1) * .15, i = NUM0 + k, r = i % ROWS;
    m.mat(L.WHITE, [206, 210, 216], F.SHINY);
    Q.box(z - .058, z + .058, y - .058, y + .058, .022, .032, 'flrtu');
    m.mat(L.MALL0 + (i / ROWS | 0), W, F.SIGN, 170);
    Q.front(z - .046, z + .046, y - .046, y + .046, .034, k ? .468 : .45, 1 - (r + .95) / ROWS, k ? .532 : .55, 1 - (r + .05) / ROWS);
  }
  for (const [z, c] of [[.54, [210, 40, 36]], [.62, [60, 170, 90]], [.70, [230, 180, 60]]]) {
    lit(m, c, 0, L.WHITE, 120);
    Q.box(z - .022, z + .022, .86, .90, .022, .034, 'flrtu');
  }
  // framed picture on the other wall, gold lines on the mirror
  const T = new Frame(m, w, 0, -1, 0);
  m.mat(L.WHITE, [212, 176, 104], F.SHINY);
  T.box(-1.66, -.72, 1.1, 2.1, .002, .024, 'flrtu');
  [[236, 96, 130], [246, 150, 120], [252, 200, 120], [120, 190, 190]].forEach((c, i) => {
    lit(m, c, 0, L.WHITE, 110);
    T.front(-1.63, -.75, 1.83 - i * .235 - (i > 2 ? 0 : 0), 2.07 - i * .235, .026);
  });
  lit(m, [255, 250, 240], 0, L.WHITE, 170);
  T.front(-1.5, -.88, 1.5, 1.58, .028);
  T.front(-1.4, -.98, 1.38, 1.42, .028);
  m.mat(L.WHITE, [212, 176, 104], F.SHINY);
  for (const x of [-.8, -.76, .76, .8]) H.box(x - .006, x + .006, .95, 2.2, d + .004, d + .01, 'flr');
  for (const y of [.94, 2.2]) H.box(-w, w, y, y + .014, d, d + .014, 'ftu');
};
P[MK.LDOOR] = (m, R, lod) => {
  const H = fr(m);
  m.g = G.SOLID;
  m.mat(L.WHITE, [188, 192, 200], F.SHINY);
  H.box(-.29, .29, 0, 2.2, -.025, .025, 'fblr');
  m.mat(L.WHITE, [150, 154, 162], F.SHINY);
  for (const x of [-.2875, .2835]) H.box(x, x + .004, 0, 2.2, .025, .028, 'flr');
  for (const y of [.5, 1.7]) H.box(-.29, .29, y, y + .02, .025, .028, 'ftu');
};
for (let k = 0; k < 6; k++) P[MK.NUM + k] = m => {
  const H = fr(m), i = NUM0 + k, r = i % ROWS;
  m.g = G.SOLID;
  m.mat(L.WHITE, [24, 24, 28], F.SHINY);
  H.box(-.19, .19, -.10, .10, -.02, .0, 'flrtu');
  m.mat(L.MALL0 + (i / ROWS | 0), W, F.SIGN, 235);
  H.front(-.16, .16, -.08, .08, .004, .4375, 1 - (r + .98) / ROWS, .5625, 1 - (r + .02) / ROWS);
};
for (const s of [1, -1]) P[MK.NUM + (s > 0 ? 6 : 7)] = m => { // lit arrow, up or down
  const H = fr(m);
  m.g = G.SOLID;
  m.mat(L.WHITE, [24, 24, 28], F.SHINY);
  H.box(-.09, .09, -.10, .10, -.02, .0, 'flrtu');
  lit(m, [255, 154, 46], 0, L.WHITE, 235);
  s > 0 ? H.q([-.055, -.05, .004], [.055, -.05, .004], [.002, .06, .004], [-.002, .06, .004], 0, 0, 1, 1) : H.q([-.002, -.06, .004], [.002, -.06, .004], [.055, .05, .004], [-.055, .05, .004], 0, 0, 1, 1);
};
P[MK.NUM + 8] = m => { // glow round a pressed button
  lit(m, [255, 150, 40], 0, L.WHITE, 255);
  m.g = G.SOLID;
  const H = fr(m), a = .062, b = .074;
  for (const [p, q, r, s] of [[-b, b, a, b], [-b, b, -b, -a], [-b, -a, -a, a], [a, b, -a, a]]) H.box(p, q, r, s, .0, .012, 'flrtu');
};
// cinema armchair, red velvet, looking along +z
P[MK.CSEAT] = (m, R, lod) => {
  const H = fr(m), red = [150, 24, 32], dark = [112, 16, 24];
  m.g = G.SOLID;
  m.mat(L.WHITE, dark);
  H.box(-.26, .26, .16, .34, -.24, .26, 'fblru');
  m.mat(L.WHITE, red);
  H.box(-.25, .25, .34, .46, -.22, .28, 'fblrt');
  // back, leaning, in three cushions
  const B = [[-.20, .40, .10], [-.25, .74, .11], [-.30, 1.02, .10], [-.33, 1.16, .07]];
  for (let i = 0; i < 3; i++) {
    const [z0, y0, t0] = B[i], [z1, y1, t1] = B[i + 1], g = .012;
    m.mat(L.WHITE, i === 1 ? red : [164, 30, 38]);
    H.q([-.26, y0 + g, z0 + t0], [.26, y0 + g, z0 + t0], [.26, y1 - g, z1 + t1], [-.26, y1 - g, z1 + t1], 0, 0, 1, 1);
    if (!lod) {
      m.mat(L.WHITE, dark);
      H.q([-.26, y1 - g, z1 + t1], [.26, y1 - g, z1 + t1], [.26, y1 + g, z1 + t1 - .02], [-.26, y1 + g, z1 + t1 - .02], 0, 0, 1, 1);
    }
  }
  m.mat(L.WHITE, [44, 34, 38]);
  H.q([.27, .2, -.24], [-.27, .2, -.24], [-.27, 1.17, -.36], [.27, 1.17, -.36], 0, 0, 1, 1);
  for (const s of [1, -1]) {
    const p = [s * .268, .2, -.24], q = [s * .268, 1.17, -.36], r = [s * .268, 1.17, -.26], t = [s * .268, .2, -.10];
    s > 0 ? H.q(t, p, q, r, 0, 0, 1, 1) : H.q(p, t, r, q, 0, 0, 1, 1);
  }
  H.q([-.27, 1.17, -.26], [.27, 1.17, -.26], [.27, 1.17, -.36], [-.27, 1.17, -.36], 0, 0, 1, 1);
  // shared armrest on one side, with a cup ring
  m.mat(L.WHITE, [30, 28, 32], F.SHINY);
  H.box(.275, .345, 0, .60, -.20, .16, lod ? 'fbl' : 'fblr');
  H.box(.265, .355, .60, .65, -.24, .30, 'fblrtu');
  if (!lod) {
    m.mat(L.WHITE, [90, 88, 96], F.SHINY);
    m.cyl(.31, .651, .22, .042, .656, .042, 10, true);
    m.mat(L.WHITE, [12, 12, 14]);
    m.cyl(.31, .652, .22, .034, .658, .034, 10, true);
  }
};
// popcorn on the lap and a drink in the armrest
P[MK.POP] = (m, R, lod) => {
  m.g = G.SOLID;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 6.2832, b = (i + 1) / 12 * 6.2832, r = .072, q = .10;
    m.mat(L.WHITE, i % 2 ? [214, 30, 36] : [250, 246, 238]);
    fr(m).q([sin(a) * r, 0, cos(a) * r], [sin(b) * r, 0, cos(b) * r], [sin(b) * q, .21, cos(b) * q], [sin(a) * q, .21, cos(a) * q], 0, 0, 1, 1);
  }
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4, r = .092 * Math.sqrt(i / 46);
    m.mat(L.WHITE, i % 3 ? [255, 238, 178] : [250, 214, 120]);
    m.ball(sin(a) * r, .21 + (.10 - r) * .5, cos(a) * r, .019, 6, 4);
  }
};
export const KITS2 = P;
// half width, near and far edge in z, height: what you bump into
export const SOLIDK = {
  120: [.65, 0, .45, 2.2], 121: [.45, 0, .7, 2.1], 122: [.65, 0, .52, 2.2], 123: [.22, .05, .45, 1.5], 124: [.7, 0, .6, 1.1], 125: [1.1, 0, .8, 2], 126: [.8, .05, .72, .8],
  127: [.65, 0, .4, 2.2], 128: [.65, 0, .6, 2.2], 131: [1.05, 0, 1.2, 1.3], 133: [.6, 0, .9, .9], 134: [.65, 0, .45, 2.2], 135: [.65, 0, .52, 2.2],
  136: [.8, 0, .58, 1], 157: [.8, 0, .58, 1], 137: [.75, 0, .36, 2.5], 138: [.75, 0, .36, 2.5], 139: [.62, .05, 2.1, 1], 140: [.75, 0, .42, 2.3], 141: [.75, 0, .8, .9], 143: [.46, -.1, .1, 2.05],
  144: [.3, -.3, .3, 1.2], 145: [.9, .05, .55, .5], 146: [.75, 0, .42, 2.5], 147: [.75, 0, .32, 1.75], 148: [1.15, -.04, .66, 1.1], 149: [.52, 0, .07, 2.3], 150: [.9, 0, 12, .3]
};
