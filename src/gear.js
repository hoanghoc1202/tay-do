// Small things held in the hand, worn on the body or opened by hand: food, cups, hats, doors, taps, flames.
// Each one is its own little mesh, made the first time it is needed and drawn like a vehicle with one moving part.
// Food and cups: origin at the grip, y towards the mouth. Hats and bags: the resting body, metres. Doors: room space, u right, v into the street.
import { L } from './layers.js';
import { F, G, MB, Frame } from './mesh.js';
const { sin, cos, abs, max, min, PI, hypot, sqrt } = Math;
export const srgb = c => c.map(v => Math.round(255 * min(1, max(0, v)) ** .4545));
const W = L.WHITE, BREAD = [214, 142, 66], CRUMB = [250, 232, 190], PAPER = [244, 240, 228];
// rings along y: [height, radius], optional squash
const lathe = (m, R, seg = 16, sx = 1, sz = 1, x0 = 0, z0 = 0) => {
  let p = null;
  R.forEach(([y, r], j) => {
    const a = R[max(0, j - 1)], b = R[min(R.length - 1, j + 1)], dy = b[0] - a[0], dr = b[1] - a[1], l = hypot(dy, dr) || 1, q = [];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg * PI * 2, c = cos(t), s = sin(t);
      q.push(m.v(x0 + c * r * sx, y, z0 + s * r * sz, c * dy / l, -dr / l, s * dy / l, i / seg, j / R.length));
    }
    if (p) for (let i = 0; i < seg; i++) {
      m.tri(p[i], q[i], q[i + 1]);
      m.tri(p[i], q[i + 1], p[i + 1]);
    }
    p = q;
  });
};
const disc = (m, y, r, seg = 16, up = 1, x0 = 0, z0 = 0) => {
  const c = m.v(x0, y, z0, 0, up, 0, .5, .5), q = [];
  for (let i = 0; i <= seg; i++) q.push(m.v(x0 + cos(i / seg * PI * 2) * r, y, z0 + sin(i / seg * PI * 2) * r, 0, up, 0, .5, .5));
  for (let i = 0; i < seg; i++) m.tri(c, q[i], q[i + 1]);
};
// how much is left of a thing eaten from the top: 0 whole .. n nothing
const KIT = {
  // bread roll with meat and herbs in a sleeve of paper, bitten off from the top
  banhmi: (m, k) => {
    const top = [.135, .095, .055, .02][k], r = y => .036 * sqrt(max(.05, 1 - ((y - .02) / .125) ** 4));
    m.mat(W, BREAD);
    const R = [];
    for (let y = -.10; y < top; y += .012) R.push([y, r(y)]);
    R.push([top, r(top)]);
    lathe(m, R, 16, 1.12, .92);
    if (k) {
      m.mat(W, CRUMB);
      disc(m, top - .002, r(top) * .95, 16);
    } else disc(m, top, r(top), 16);
    m.g = G.DETAIL;
    m.mat(W, [206, 120, 52]);
    for (let y = -.02; y < top - .012; y += .035) m.tube([[-.026, y, .024], [0, y + .010, .0345], [.026, y + .018, .024]], .0022, 5);
    for (let i = 0; i < 9; i++) { // filling along the cut side
      const y = -.02 + i * .017;
      if (y > top - .006) break;
      m.mat(W, [[92, 150, 58], [190, 84, 62], [240, 150, 50], [232, 226, 206]][i % 4]);
      m.ball(-.041, y, .004 * (i % 3 - 1), .011, 7, 5, .8);
    }
    m.g = G.SOLID;
    m.mat(W, PAPER);
    lathe(m, [[-.115, .030], [-.10, .040], [.01, .0435], [.022, .046]], 16, 1.10, .96);
    lathe(m, [[.022, .046], [.01, .0420], [-.05, .040]], 16, 1.10, .96);
    m.mat(W, [206, 48, 40]);
    lathe(m, [[-.06, .0425], [-.035, .0432]], 16, 1.105, .965);
  },
  // flaky round cake of the delta, durian and mung bean inside
  pia: (m, k) => {
    m.mat(W, [236, 206, 142]);
    const n = 20, cut = [9, .25, -.35][k], R = .042;
    for (const s of [1, -1]) {
      const c = m.v(0, .03, s * .016, 0, 0, s, .5, .5), q = [];
      for (let i = 0; i <= n; i++) { const t = i / n * PI * 2, y = min(sin(t), cut); q.push(m.v(cos(t) * R, .03 + y * R, s * .013, 0, 0, s, 0, 0)); }
      for (let i = 0; i < n; i++) m.tri(c, q[i], q[i + 1]);
    }
    for (let i = 0; i < n; i++) {
      const p = [i, i + 1].map(j => { const t = j / n * PI * 2; return [cos(t) * R, .03 + min(sin(t), cut) * R]; }), top = (sin((i + .5) / n * PI * 2) > cut);
      m.mat(W, top ? [240, 196, 70] : [226, 188, 120]);
      m.quad(p[0][0], p[0][1], .013, p[1][0], p[1][1], .013, p[1][0], p[1][1], -.013, p[0][0], p[0][1], -.013);
    }
    m.g = G.DETAIL;
    m.mat(W, [206, 40, 34]);
    if (k < 2) disc(m, 0, 0, 3);
    m.tube([[-.008, .03, .0168], [.008, .03, .0168]], .004, 6);
    m.tube([[0, .022, .0168], [0, .038, .0168]], .004, 6);
  },
  // a red apple-like plum, then what the teeth leave of it
  trai: (m, k) => {
    m.mat(W, [206, 38, 34], F.SHINY);
    const R = .040, cut = [2, .35, -.30][k];
    const P = [];
    for (let j = 0; j <= 10; j++) { const a = -PI / 2 + PI * j / 10; if (sin(a) <= cut) P.push([.035 + sin(a) * R * .95, max(.001, cos(a) * R)]); }
    lathe(m, P, 16);
    if (k) {
      const l = P.at(-1);
      m.mat(W, [252, 244, 212]);
      lathe(m, [[l[0], l[1]], [l[0] - .006, l[1] * .55], [l[0] + .004, .004]], 14);
    } else {
      m.g = G.DETAIL;
      m.mat(W, [96, 66, 40]);
      m.tube([[0, .070, 0], [.004, .088, .003]], .002, 5);
      m.mat(W, [84, 146, 58]);
      m.quad(.004, .084, .003, .026, .090, .010, .032, .099, .004, .008, .094, -.004);
    }
  },
  // iced coffee in a clear cup with a lid and a straw; the drink goes down
  cafe: (m, k) => {
    const y1 = [.058, .030, .0, -.025][k], r = y => .030 + (y + .05) * .09;
    m.mat(W, [96, 58, 34], F.SHINY);
    lathe(m, [[-.05, r(-.05)], [y1, r(y1)]], 18);
    m.mat(W, [226, 232, 234], F.SHINY);
    if (k) lathe(m, [[y1, r(y1)], [.066, r(.066)]], 18);
    m.mat(W, [150, 100, 62], F.SHINY);
    disc(m, y1 + .001, r(y1) * .98, 18);
    m.mat(W, [246, 248, 248], F.SHINY);
    lathe(m, [[.064, r(.064) + .003], [.070, r(.070) + .003], [.078, r(.07) - .004]], 18);
    disc(m, .078, r(.07) - .004, 18);
    disc(m, -.05, r(-.05), 18, -1);
    m.g = G.DETAIL;
    m.mat(W, [32, 122, 76]);
    lathe(m, [[-.012, r(-.012) + .0006], [.022, r(.022) + .0006]], 18);
    m.mat(W, [226, 62, 52]);
    m.tube([[.004, .07, 0], [.008, .118, -.004], [.010, .142, -.024]], .0032, 7);
  },
  mia: (m, k) => {
    const y1 = [.058, .030, .0, -.025][k], r = y => .030 + (y + .05) * .09;
    m.mat(W, [196, 206, 92], F.SHINY);
    lathe(m, [[-.05, r(-.05)], [y1, r(y1)]], 18);
    m.mat(W, [226, 232, 234], F.SHINY);
    if (k) lathe(m, [[y1, r(y1)], [.074, r(.074)]], 18);
    m.mat(W, [222, 230, 150], F.SHINY);
    disc(m, y1 + .001, r(y1) * .98, 18);
    m.mat(W, [240, 246, 246], F.SHINY);
    for (const [x, z] of [[.012, .008], [-.012, .004], [.002, -.013]]) m.ball(x, y1, z, .009, 7, 5);
    disc(m, -.05, r(-.05), 18, -1);
    m.g = G.DETAIL;
    m.mat(W, [40, 130, 70]);
    m.tube([[.004, -.03, 0], [.008, .112, -.004], [.010, .138, -.024]], .0032, 7);
  },
  lon: m => {
    m.mat(W, [120, 74, 44], F.SHINY);
    lathe(m, [[-.05, .026], [-.045, .031], [.055, .031], [.064, .026]], 18);
    m.mat(W, [214, 218, 222], F.SHINY);
    disc(m, .063, .026, 18);
    disc(m, -.05, .026, 18, -1);
    m.mat(W, [240, 214, 160]);
    lathe(m, [[-.022, .0314], [.022, .0314]], 18);
    m.g = G.DETAIL;
    m.mat(W, [206, 48, 40]);
    lathe(m, [[-.004, .0318], [.010, .0318]], 18);
  },
  // bowl for the left hand: rice with fish, or noodles
  com: (m, k) => {
    m.mat(W, [246, 246, 242], F.SHINY);
    lathe(m, [[-.012, .026], [0, .030], [.022, .056], [.052, .070]], 20);
    lathe(m, [[.052, .070], [.050, .066], [.02, .045]], 20);
    m.mat(W, [52, 96, 160]);
    lathe(m, [[.040, .0665], [.045, .0685]], 20);
    const y = [.050, .040, .030, .018][k];
    m.mat(W, [252, 250, 240]);
    lathe(m, [[y - .008, .062 - k * .006], [y + .008, .040], [y + .014, .004]], 14);
    if (k < 3) {
      m.g = G.DETAIL;
      m.mat(W, [142, 78, 40], F.SHINY);
      m.ball(.014, y + .014, .008, .018, 9, 6, .55);
      m.mat(W, [84, 150, 62]);
      m.ball(-.022, y + .010, -.010, .012, 7, 5, .5);
      m.mat(W, [214, 60, 40]);
      m.ball(-.012, y + .012, .022, .008, 7, 5, .6);
    }
  },
  mi: (m, k) => {
    m.mat(W, [206, 58, 46], F.SHINY);
    lathe(m, [[-.012, .028], [0, .032], [.022, .060], [.056, .076]], 20);
    lathe(m, [[.056, .076], [.054, .072], [.02, .048]], 20);
    const y = [.046, .038, .030, .020][k];
    m.mat(W, [226, 142, 62], F.SHINY);
    disc(m, y, .064 - k * .004, 18);
    if (k < 3) {
      m.g = G.DETAIL;
      m.mat(W, [250, 214, 112]);
      for (let i = 0; i < 9; i++) { const a = i * .7; m.tube([0, 1, 2, 3, 4].map(q => [cos(a + q * .8) * (.012 + i * .005), y + .004 + .003 * (q & 1), sin(a + q * .8) * (.012 + i * .005)]), .0026, 5); }
      m.mat(W, [250, 246, 236]);
      m.ball(.028, y + .004, .010, .017, 10, 6, .5);
      m.mat(W, [250, 176, 40]);
      m.ball(.030, y + .009, .010, .009, 8, 5, .6);
      m.mat(W, [92, 160, 66]);
      for (const [a, b] of [[-.03, .01], [-.01, -.034], [-.02, .03]]) m.ball(a, y + .004, b, .006, 6, 4, .4);
    }
  },
  tien: (m, k) => { // a bank note, both faces: 0 the largest
    const i = 22 + k, c = i % 4 / 4, r = (i >> 2) / 8, a = .075, b = .0325;
    m.mat(L.GOT1, [255, 255, 255]);
    m.quad(-a, -b, 0, a, -b, 0, a, b, 0, -a, b, 0, c + .002, .877 - r, c + .248, .998 - r);
    m.quad(a, -b, -.0004, -a, -b, -.0004, -a, b, -.0004, a, b, -.0004, c + .002, .877 - r, c + .248, .998 - r);
  },
  dua: m => {
    m.mat(W, [186, 60, 46]);
    for (const x of [-.006, .006]) m.tube([[x * 1.8, -.10, 0], [x, .13, 0]], t => .0042 - .0018 * t, 6);
  },
  // ---- worn on the head and body
  nonket: (m, c) => {
    m.mat(W, c);
    lathe(m, [[1.655, .1085], [1.70, .1065], [1.745, .092], [1.778, .062], [1.792, .024], [1.794, .001]], 22, 1, 1.17, 0, .004);
    m.mat(W, c.map(v => v * .7));
    const n = 14, rows = [[], []];
    for (let i = 0; i <= n; i++) {
      const a = (i / n - .5) * 2.3, x = sin(a) * .106, z = .004 + cos(a) * .124, e = cos((i / n - .5) * PI);
      rows[0].push([x, 1.660, z]);
      rows[1].push([x * 1.02, 1.654 - .010 * e, z + .078 * e ** .7]);
    }
    for (let i = 0; i < n; i++) {
      const [a, b] = rows, q = [a[i], a[i + 1], b[i + 1], b[i]];
      m.quad(...q[0], ...q[1], ...q[2], ...q[3]);
      const d = q.map(p => [p[0], p[1] - .004, p[2]]);
      m.quad(...d[1], ...d[0], ...d[3], ...d[2]);
    }
    m.g = G.DETAIL;
    m.mat(W, [250, 210, 60]);
    m.tube([[-.018, 1.700, .1255], [0, 1.722, .120], [.018, 1.700, .1255], [-.018, 1.700, .1255]], .0035, 5);
    m.mat(W, c);
    m.ball(0, 1.795, .004, .008, 8, 5);
  },
  nonla: m => {
    const y = 1.835, z0 = -.004;
    m.mat(W, [232, 212, 160]);
    const N = [];
    for (let i = 0; i <= 14; i++) N.push([y - .135 * i / 14, .003 + .205 * (i / 14) + .0016 * (i & 1)]);
    lathe(m, N, 30, 1, 1, 0, z0);
    m.mat(W, [206, 182, 128]);
    lathe(m, [...N].reverse().map(([a, b]) => [a - .004, max(.001, b - .003)]), 30, 1, 1, 0, z0);
    m.g = G.DETAIL;
    m.mat(W, [176, 60, 90]);
    for (const s of [1, -1]) m.tube([[s * .100, 1.755, z0], [s * .088, 1.62, .012], [s * .058, 1.515, .045], [0, 1.492, .066]], .0028, 5);
  },
  kinh: m => {
    m.mat(W, [16, 17, 20], F.SHINY);
    for (const s of [1, -1]) {
      const c = [s * .0345, 1.635, .112];
      const q = m.v(c[0], c[1], c[2] + .004, 0, 0, 1, .5, .5), e = [];
      for (let i = 0; i <= 18; i++) { const t = i / 18 * PI * 2, x = cos(t) * .0285, y = sin(t) * .0225 * (sin(t) < 0 ? 1.1 : .85); e.push(m.v(c[0] + x, c[1] + y, c[2] - .18 * (abs(c[0] + x)) + .003, s * .25, .1, .95, 0, 0)); }
      for (let i = 0; i < 18; i++) m.tri(q, e[i], e[i + 1]);
      m.g = G.DETAIL;
      m.tube(Array.from({ length: 19 }, (_, i) => { const t = i / 18 * PI * 2, x = cos(t) * .0285, y = sin(t) * .0225 * (sin(t) < 0 ? 1.1 : .85); return [c[0] + x, c[1] + y, c[2] - .18 * abs(c[0] + x) + .002]; }), .0022, 5);
      m.tube([[s * .062, 1.640, .098], [s * .084, 1.642, .062], [s * .092, 1.636, -.005]], .0024, 5);
      m.g = G.SOLID;
    }
    m.g = G.DETAIL;
    m.tube([[-.008, 1.640, .114], [0, 1.644, .117], [.008, 1.640, .114]], .0024, 5);
  },
  balo: (m, c) => {
    const H = new Frame(m, 0, 0, 0, 1);
    const pad = (y0, y1, w, z0, z1, q) => {
      m.mat(W, q);
      const R = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8, e = sqrt(max(.10, 1 - (2 * t - 1) ** 6)); R.push([y0 + (y1 - y0) * t, e]); }
      let p = null;
      for (const [y, e] of R) {
        const r = [];
        for (let i = 0; i <= 20; i++) { const a = i / 20 * PI * 2, cx = cos(a), cz = sin(a), k = (abs(cx) ** 4 + abs(cz) ** 4) ** -.25; r.push(m.v(cx * k * w * e, y, (z0 + z1) / 2 + cz * k * (z1 - z0) / 2 * e, cx, 0, cz, i / 20, y)); }
        if (p) for (let i = 0; i < 20; i++) { m.tri(p[i], r[i], r[i + 1]); m.tri(p[i], r[i + 1], p[i + 1]); }
        p = r;
      }
    };
    pad(1.02, 1.46, .150, -.285, -.135, c);
    pad(1.05, 1.25, .118, -.335, -.265, c.map(v => v * .78));
    m.g = G.DETAIL;
    m.mat(W, [30, 31, 34]);
    for (const s of [1, -1]) m.tube([[s * .085, 1.440, -.150], [s * .095, 1.505, -.045], [s * .105, 1.455, .085], [s * .120, 1.30, .135], [s * .145, 1.16, .085], [s * .150, 1.09, -.06], [s * .13, 1.07, -.150]], .013, 7);
    m.tube([[-.09, 1.36, -.288], [0, 1.385, -.290], [.09, 1.36, -.288]], .004, 5);
    m.mat(W, [214, 176, 80], F.SHINY);
    m.ball(.09, 1.36, -.290, .007, 7, 5);
    H.y = 0;
  },
  // T-shirt pulled over the head: a shell a little wider than the chest
  ao: (m, c) => {
    m.mat(W, c);
    const O = [[.90, .188], [1.0, .180], [1.15, .188], [1.30, .206], [1.40, .200], [1.455, .140], [1.485, .080]];
    lathe(m, O, 22, 1.02, .70, 0, -.005);
    m.mat(W, c.map(v => v * .7));
    lathe(m, [...O].reverse().map(([y, r]) => [y, r - .006]), 22, 1.02, .70, 0, -.005);
    for (const s of [1, -1]) {
      m.mat(W, c);
      m.tube([[s * .15, 1.425, -.005], [s * .23, 1.36, -.005], [s * .29, 1.27, -.005]], t => .078 - .010 * t, 12);
    }
  },
  // ---- things in the home that move (room space)
  'cua-tulanh': m => {
    const H = new Frame(m, 0, 0, 0, 1), i = 4.315;
    m.mat(W, [204, 210, 216], F.SHINY);
    H.box(i - .725, i - .665, .05, 1.17, -8.645, -7.955, 'fblrtu');
    m.mat(W, [238, 242, 244]);
    for (const y of [.25, .55, .85]) H.box(i - .665, i - .60, y, y + .09, -8.60, -8.0, 'fbrtu');
    m.g = G.DETAIL;
    [[196, 52, 44], [70, 140, 80], [240, 196, 80], [120, 80, 50], [60, 120, 180]].forEach((c, k) => {
      m.mat(W, c, F.SHINY);
      m.cyl(i - .632, .56 + (k % 2) * .30, -8.52 + k * .11, .026, .80 + (k % 2) * .28, .016, 9);
    });
    m.mat(W, [235, 238, 240], F.SHINY);
    H.box(i - .765, i - .735, .70, 1.10, -8.055, -8.02, 'flrbtu');
  },
  'cua-tudo-0': m => wdoor(m, -1.45, -.795, -.86),
  'cua-tudo-1': m => wdoor(m, -.115, .55, -.05),
  quat: m => {
    m.mat(L.WOOD, [150, 98, 62]);
    for (let k = 0; k < 4; k++) {
      const a = k * PI / 2, n = [cos(a), sin(a)], t = [-sin(a) * .07, cos(a) * .07], p = (q, s, y) => [n[0] * q + t[0] * s, y, n[1] * q + t[1] * s];
      m.quad(...p(.1, 1, .012), ...p(.1, -1, .0), ...p(.72, -1, .0), ...p(.72, 1, .012));
      m.quad(...p(.1, -1, -.006), ...p(.1, 1, .004), ...p(.72, 1, .004), ...p(.72, -1, -.006));
    }
    m.mat(W, [240, 240, 236]);
    m.cyl(0, -.03, 0, .06, .02, .09, 14);
  },
  lua: m => {
    for (let k = 0; k < 14; k++) {
      const a = k / 14 * PI * 2, x = cos(a) * .062, z = sin(a) * .062;
      m.mat(W, [70, 130, 255], F.SIGN, 230);
      m.cyl(x, 0, z, .009, .022, .006, 6, false);
      m.mat(W, [255, 170, 70], F.SIGN, 220);
      m.cyl(x * 1.05, .022, z * 1.05, .006, .038, .001, 6, false);
    }
  },
  noi: m => {
    m.mat(W, [196, 202, 208], F.SHINY);
    lathe(m, [[0, .105], [.01, .118], [.10, .120], [.104, .126]], 22);
    lathe(m, [[.104, .126], [.10, .114], [.02, .110]], 22);
    m.mat(W, [226, 142, 62], F.SHINY);
    disc(m, .070, .113, 20);
    m.g = G.DETAIL;
    m.mat(W, [250, 214, 112]);
    for (let i = 0; i < 12; i++) { const a = i * .9; m.tube([0, 1, 2, 3, 4].map(q => [cos(a + q * .7) * (.015 + i * .007), .074 + .004 * (q & 1), sin(a + q * .7) * (.015 + i * .007)]), .004, 5); }
    m.mat(W, [40, 42, 46]);
    for (const s of [1, -1]) m.tube([[s * .118, .085, -.03], [s * .155, .09, 0], [s * .118, .085, .03]], .008, 6);
  },
  nuoc: m => {
    m.mat(W, [214, 234, 244], F.SHINY | F.SIGN, 40);
    lathe(m, [[0, .010], [-.05, .0085], [-.12, .0075], [-.20, .009]], 9);
    m.mat(W, [232, 244, 250], F.SHINY);
    lathe(m, [[-.196, .010], [-.202, .055], [-.206, .07]], 14);
  },
  nhang: m => {
    for (const x of [-.012, 0, .012]) {
      m.mat(W, [170, 60, 46]);
      m.tube([[x * .6, 0, 0], [x * 1.4, .16, x * .3]], .0018, 5);
      m.mat(W, [255, 120, 40], F.SIGN, 255);
      m.ball(x * 1.45, .163, x * .3, .0034, 6, 4);
    }
  }
};
function wdoor(m, u0, u1, h) {
  const H = new Frame(m, 0, 0, 0, 1);
  m.mat(L.WOOD, [164, 112, 72]);
  H.box(u0, u1, .06, 2.14, -11.30, -11.27, 'fblrtu', .6);
  m.g = G.DETAIL;
  m.mat(W, [104, 66, 42]);
  for (const [a, b] of [[.16, 1.0], [1.12, 2.04]]) H.box(u0 + .07, u1 - .07, a, b, -11.272, -11.262, 'flrtu');
  m.mat(W, [222, 186, 110], F.SHINY);
  H.box(h - .01, h + .01, .95, 1.2, -11.27, -11.235, 'flrtu');
}
export const STAGES = { banhmi: 4, pia: 3, trai: 3, cafe: 4, mia: 4, lon: 1, com: 4, mi: 4 };
export function gear(A, id, k, c) {
  const n = id + (k ? '-' + k : '') + (c ? ':' + c.join() : '');
  if (!A.rides[n]) {
    const m = new MB(0, 0, 2400, 1024);
    m.part = 0;
    m.sd = 0;
    m.g = G.SOLID;
    KIT[id](m, c || k || 0);
    m.orient();
    A.addRide(n, [m.out()], 1);
  }
  return A.rides[n];
}
