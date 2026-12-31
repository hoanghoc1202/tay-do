// Repeated things: trees, lamps, poles, parked vehicles, boats, street furniture. Built once, drawn many times.
import { L } from './layers.js';
import { F, G, MB, Frame } from './mesh.js';
import { Rng, clamp, lerp } from './util.js';
import { KITS } from './shopkit.js';
import { KITS2 } from './mallkit.js';
import { KITS3 } from './gokit.js';
export const M = {
  SAO: 0,
  BANG: 1,
  ME: 2,
  PHUONG: 3,
  ROYAL: 4,
  COCO: 5,
  BANANA: 6,
  NIPA: 7,
  BUSH: 8,
  BONG: 9,
  FRUIT: 10,
  CAU: 11,
  SHRUB: 12,
  BALL: 13,
  DAU: 14,
  CONE: 15,
  LAMPA: 20,
  LAMPB: 21,
  POLE: 22,
  POLET: 23,
  BENCH: 24,
  BIN: 25,
  BIKE: 26,
  BIKE2: 27,
  CAR: 28,
  CART: 29,
  PARASOL: 30,
  TABLE: 31,
  PLANTER: 32,
  POT: 33,
  TLIGHT: 34,
  TOUR: 35,
  GHE: 36,
  VOLAI: 37,
  SAMPAN: 38,
  HYA: 39,
  STALL: 40,
  BIKE3: 41,
  VAN: 42,
  FLOWERBED: 43,
  LOTUS: 44,
  CRUISE: 45,
  ROD: 46,
  TRASH: 47,
  BIRD: 48,
  BIRDU: 49,
  BIRDD: 50,
  DOG: 51,
  DOG1: 52,
  DOG2: 53,
  CAT: 54,
  CAT1: 55,
  CAT2: 56,
  BOARD: 57,
  BOARD2: 58,
  FRUITS: 59,
  CAFE: 60,
  SIGNP: 61,
  SIGNS: 62,
  SIGNW: 63,
  BONSAI: 64,
  CRATES: 65,
  LAMP2: 66,
  LAMPS: 67,
  STOOL: 91,
  CHAIR: 92,
  TBL: 93,
  CRATE: 94,
  TRAI: 95,
  BASKET: 96,
  CONEP: 97,
  BALLP: 98,
  JUG: 99,
  CARTON: 100,
  BAG: 101,
  CAN: 102,
  ICEBOX: 103,
  GAS: 104,
  UMBR: 105,
  STAND: 106,
  HYDRANT: 107,
  TROUGH: 108,
  CABINET: 109,
  BUSSTOP: 110,
  LEAVES: 111,
  FLAGV: 112,
  EGRET0: 113,
  EGRET1: 114,
  EGRET2: 115,
  BFLY0: 116,
  BFLY1: 117,
  BFLY2: 118,
  LEAF: 119
};
const W = [255, 255, 255],
  nrm = v => {
    const l = Math.hypot(...v) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  },
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const tq = (m, p, n, uv, ao) => {
  const i = p.map((q, k) => m.v(q[0], q[1], q[2], ...(Array.isArray(n[0]) ? n[k] : n), uv[k][0], uv[k][1], Array.isArray(ao) ? ao[k] : ao));
  m.tri(i[0], i[1], i[2]);
  if (i.length > 3) m.tri(i[0], i[2], i[3]);
};
// leaf card; normals bend away from the crown centre so the crown shades like one soft volume
function card(m, p, n, s, C, R, ro, ao) {
  n = nrm(n);
  let r = cross([0, 1, 0], n);
  if (Math.hypot(...r) < .1) r = [1, 0, 0];
  r = nrm(r);
  const u = cross(n, r),
    c = Math.cos(ro),
    z = Math.sin(ro),
    a = r.map((v, i) => v * c + u[i] * z),
    b = r.map((v, i) => -v * z + u[i] * c),
    P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [0, 1, 2].map(i => p[i] + a[i] * x * s + b[i] * y * s));
  const N = P.map(q => nrm([(q[0] - C[0]) / R[0], (q[1] - C[1]) / R[1] + .35, (q[2] - C[2]) / R[0]]));
  tq(m, P, N, [[0, 0], [1, 0], [1, 1], [0, 1]], ao);
}
function crown(m, R, o, lod) { // o: blobs [[x,y,z,r],...], C centre, E radii, layer, col, card size
  m.g = G.CUT;
  const { blobs, C, E, ly, col, n = 13, s = 1 } = o, ylo = C[1] - E[1], yh = E[1] * 2;
  const big = s > .5, k = lod ? Math.max(3, Math.round(n * .3)) : big ? Math.round(n * 1.55) : n, ss = lod ? s * 1.75 : big ? s * .84 : s;
  for (const [bx, by, bz, br] of blobs) {
    const t = R.r(.86, 1.12), q = R.r(-10, 10);
    m.mat(ly, [clamp(col[0] * t + q, 0, 255), clamp(col[1] * t, 0, 255), clamp(col[2] * t - q, 0, 255)], F.LEAF | F.SWAY);
    for (let i = 0; i < k; i++) {
      const y = 1 - 2 * (i + .5) / k,
        a = i * 2.39996 + bx,
        r = Math.sqrt(1 - y * y),
        d = [Math.cos(a) * r, y, Math.sin(a) * r];
      if (y < -.55 && !lod) continue;
      const p = [bx + d[0] * br * .8, by + d[1] * br * .62, bz + d[2] * br * .8],
        rad = Math.hypot((p[0] - C[0]) / E[0], (p[1] - C[1]) / E[1], (p[2] - C[2]) / E[0]),
        ao = clamp(70 + 132 * clamp(rad, 0, 1) + 76 * (p[1] - ylo) / yh, 56, 255);
      m.sw = Math.round(6 + 10 * rad);
      card(m, p, [d[0] + R.r(-.5, .5), d[1] * .8 + .35 + R.r(-.3, .3), d[2] + R.r(-.5, .5)], ss * R.r(.85, 1.2), C, E, R.r(0, 6.28), ao);
    }
  }
  m.sw = 0;
}
function trunk(m, R, h, r, lean, lod, branches = [], col = [176, 160, 140], lay = L.BARK) {
  m.g = G.SOLID;
  m.mat(lay, col, F.SWAY);
  const P = [];
  const n = lod ? 2 : 5;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    P.push([lean[0] * t * t, h * t, lean[1] * t * t]);
  }
  m.tube(P, t => r * (1.25 - .62 * t) * (t === 0 ? 1.35 : 1), lod ? 4 : 7, 2, .5, 140);
  if (!lod)
    for (const b of branches) {
      const s = b.t ?? .8, o = [lean[0] * s * s, h * s, lean[1] * s * s];
      m.tube([o, [lerp(o[0], b.p[0], .5) + R.r(-.2, .2), lerp(o[1], b.p[1], .42), lerp(o[2], b.p[2], .5) + R.r(-.2, .2)], b.p], t => r * .52 * (1 - .72 * t), 5, 1, .5);
    }
}
function frond(m, o, az, el, len, bend, wid, seg, ly, col, hang = .35, ao0 = 150) { // curved leaf with drooping halves
  m.g = G.CUT;
  m.mat(ly, col, F.LEAF | F.SWAY);
  let p = o.slice(), e = el;
  const ca = Math.cos(az), sa = Math.sin(az), rows = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg,
      d = [ca * Math.cos(e), Math.sin(e), sa * Math.cos(e)],
      s = [-sa, 0, ca],
      n = nrm(cross(s, d).map(v => -v)),
      nn = n[1] < 0 ? n.map(v => -v) : n,
      w = wid * .5;
    m.sw = Math.round(3 + 26 * t * t);
    const ao = clamp(ao0 + 105 * t, 0, 255), dy = -w * hang;
    const N1 = nrm([nn[0] - s[0] * .45, nn[1], nn[2] - s[2] * .45]),
      N2 = nrm([nn[0] + s[0] * .45, nn[1], nn[2] + s[2] * .45]);
    rows.push([m.v(p[0] - s[0] * w, p[1] + dy, p[2] - s[2] * w, ...N1, t, 0, ao), m.v(...p, ...nn, t, .5, ao), m.v(p[0] + s[0] * w, p[1] + dy, p[2] + s[2] * w, ...N2, t, 1, ao)]);
    const st = len / seg;
    p = [p[0] + d[0] * st, p[1] + d[1] * st, p[2] + d[2] * st];
    e -= bend / seg * (1 + t);
  }
  for (let i = 1; i < rows.length; i++)
    for (let k = 0; k < 2; k++) {
      m.tri(rows[i - 1][k], rows[i][k], rows[i][k + 1]);
      m.tri(rows[i - 1][k], rows[i][k + 1], rows[i - 1][k + 1]);
    }
  m.sw = 0;
}
const blobsIn = (R, n, C, E, r0, r1) => Array.from({ length: n }, (_, i) => {
  const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)), k = R.r(.5, .74);
  return [C[0] + Math.cos(a) * r * E[0] * k, C[1] + y * E[1] * k, C[2] + Math.sin(a) * r * E[0] * k, R.r(r0, r1)];
});

// street tree with a stem that bends a little and parts into heavy limbs; every blob of leaves hangs on a limb
function forked(m, R, o, lod) { // o: h fork height, r radius, limbs [[x,y,z],...], B blobs, col
  const { h, r, limbs, B, col } = o, bx = R.r(-.16, .16), bz = R.r(-.16, .16);
  m.g = G.SOLID;
  m.mat(L.BARK, col, F.SWAY);
  const f = [bx, h, bz], P = [[0, 0, 0], [bx * .2 - .05, h * .3, bz * -.3], [bx * 1.3 + .06, h * .66, bz * .8 - .05], f];
  m.tube(lod ? [P[0], f] : [[0, 0, 0], [0, .28, 0], ...P.slice(1)], t => r * (lod ? 1.05 - .25 * t : t < .1 ? 1.75 : t < .3 ? 1.2 : 1.08 - .26 * t), lod ? 4 : 8, 2, .45, 140);
  const ends = limbs.map((q, i) => {
    const mid = [lerp(f[0], q[0], .4) + R.r(-.15, .15), lerp(f[1], q[1], .5), lerp(f[2], q[2], .4) + R.r(-.15, .15)], Q = lod ? [f, q] : [[f[0], f[1] - .25, f[2]], [lerp(f[0], mid[0], .5), lerp(f[1], mid[1], .42), lerp(f[2], mid[2], .5)], mid, q];
    m.tube(Q, t => r * (i ? .58 : .7) * (1 - .62 * t), lod ? 3 : 6, 1, .5, 150);
    return [mid, q];
  });
  if (lod) return;
  for (const b of B) {
    let best = null, d = 1e9;
    for (const [a, e] of ends)
      for (const t of [0, .35, .7, 1]) {
        const p = [0, 1, 2].map(i => lerp(a[i], e[i], t)), l = Math.hypot(p[0] - b[0], (p[1] - b[1]) * 1.2 + .5, p[2] - b[2]);
        if (l < d && p[1] < b[1] + .5) {
          d = l;
          best = p;
        }
      }
    if (best) m.tube([best, [lerp(best[0], b[0], .5) + R.r(-.2, .2), lerp(best[1], b[1], .4), lerp(best[2], b[2], .5) + R.r(-.2, .2)], [b[0], b[1], b[2]]], t => .075 * (1 - .7 * t), 4, 1, .5);
  }
}
export const TREES = {
  [M.SAO](m, R, lod) {
    const C = [.2, 10.6, 0], E = [4.3, 4], B = blobsIn(R, 15, C, E, 1.2, 1.75);
    forked(m, R, { h: 4.7, r: .25, B, col: [118, 108, 96], limbs: [[.5, 12.6, .3], [-2.3, 10.4, .9], [1.9, 9.8, -1.7], [.6, 9.4, 2.3]] }, lod);
    crown(m, R, { blobs: B, C, E, ly: L.LEAF3, col: [222, 226, 200], n: 12, s: 1.02 }, lod);
  },
  // dau: bare straight trunk, narrow high crown
  [M.DAU](m, R, lod) {
    const h = 11.5, C = [.1, 12.6, 0], E = [2.5, 4.4], B = blobsIn(R, 15, C, E, 1.05, 1.5);
    forked(m, R, { h: 7.6, r: .22, B, col: [142, 134, 122], limbs: [[.2, 15, .1], [-1.3, 12.4, .7], [1.3, 12, -.9]] }, lod);
    crown(m, R, { blobs: B, C, E, ly: L.LEAF3, col: [216, 232, 196], n: 12, s: .92 }, lod);
  },
  // clipped cone
  [M.CONE](m, R, lod) {
    m.g = G.SOLID;
    m.mat(L.HEDGE, [206, 232, 178]);
    const n = lod ? 7 : 13, k = lod ? 4 : 8;
    let pr = null;
    for (let j = 0; j <= k; j++) {
      const t = j / k,
        r = (t === 0 ? .55 : .86 * Math.pow(1 - t, .72)) * (1 + (lod ? 0 : .05 * Math.sin(j * 9))),
        y = .06 + 2.15 * t,
        row = [];
      for (let i = 0; i <= n; i++) {
        const a = i / n * 6.283, w = r * (1 + (lod || i % n === 0 ? 0 : .05 * Math.sin(i * 5 + j * 3)));
        row.push(m.v(Math.cos(a) * w, y, Math.sin(a) * w, Math.cos(a) * .92, .38, Math.sin(a) * .92, i / n * 3, t * 1.8, 120 + 135 * t));
      }
      if (pr)
        for (let i = 0; i < n; i++) {
          m.tri(pr[i], row[i + 1], pr[i + 1]);
          m.tri(pr[i], row[i], row[i + 1]);
        }
      pr = row;
    }
  },
  [M.BANG](m, R, lod) {
    const B = [];
    for (const [y, r, n] of [[4.3, 2.9, 7], [6.1, 2.4, 6], [7.8, 1.5, 4], [8.8, .3, 1]])
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.283 + y;
        B.push([Math.cos(a) * r, y + R.r(-.2, .2), Math.sin(a) * r, R.r(1.15, 1.5)]);
      }
    const C = [0, 6.2, 0], E = [3.9, 3];
    trunk(m, R, 8.4, .2, [.1, .1], lod, B.filter((_, i) => i % 2 === 0).map(b => ({ p: b, t: clamp((b[1] - .5) / 8.4, 0, 1) })));
    crown(m, R, { blobs: B, C, E, ly: L.LEAF1, col: [236, 240, 190], n: 9, s: 1.05 }, lod);
  },
  [M.ME](m, R, lod) {
    const C = [0, 6.6, 0], E = [4.1, 2.7], B = blobsIn(R, 14, C, E, 1.4, 1.9);
    forked(m, R, { h: 2.7, r: .27, B, col: [122, 108, 94], limbs: [[.4, 7.6, .4], [-2.4, 6.4, 1.1], [2.1, 6, -1.6], [.3, 5.8, 2.4]] }, lod);
    crown(m, R, { blobs: B, C, E, ly: L.LEAF2, col: [230, 236, 206], n: 15, s: 1.1 }, lod);
  },
  [M.PHUONG](m, R, lod) {
    const C = [0, 6.4, 0], E = [5.4, 1.7], B = [];
    for (let i = 0; i < 15; i++) {
      const a = i * 2.39996, r = Math.sqrt((i + .5) / 15) * 4.4;
      B.push([Math.cos(a) * r, 6.9 - r * r * .07 + R.r(-.2, .2), Math.sin(a) * r, R.r(1.2, 1.6)]);
    }
    trunk(m, R, 4.2, .27, [-.2, .3], lod, B.slice(2, 11).map(b => ({ p: b, t: R.r(.7, 1) })), [186, 172, 152]);
    crown(m, R, { blobs: B, C, E, ly: L.LEAF2, col: [244, 246, 196], n: 11, s: 1.12 }, lod);
  },
  [M.ROYAL](m, R, lod) {
    m.g = G.SOLID;
    m.mat(L.CEMENT, [214, 208, 196], F.SWAY);
    m.tube([[0, 0, 0], [0, 1, 0], [0, 4, 0], [0, 7.5, 0], [0, 8.6, 0]], t => [.3, .27, .29, .2, .17][Math.round(t * 4)], lod ? 5 : 9, 2, .5, 170);
    m.mat(L.WHITE, [116, 152, 70], F.SWAY);
    m.tube([[0, 8.6, 0], [0, 9.4, 0], [0, 10.1, 0]], t => .19 - .09 * t, lod ? 5 : 8, 1, 1);
    const n = lod ? 8 : 15;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      frond(m, [0, 10, 0], i * 2.39996, lerp(1.35, -.15, k), R.r(3.1, 3.7), lerp(1.5, 1.3, k), 1.35, lod ? 3 : 6, L.PALM, [226, 238, 190], .4, lerp(200, 130, k));
    }
  },
  [M.COCO](m, R, lod) {
    const lx = 1.6, P = [0, .12, .3, .55, .8, 1].map(t => [lx * t * t, 8.6 * t, .5 * t * t]);
    m.g = G.SOLID;
    m.mat(L.BARK, [196, 184, 164], F.SWAY);
    m.tube(lod ? P.filter((_, i) => i % 2 === 0 || i === 5) : P, t => .2 - .07 * t + (t === 0 ? .1 : 0), lod ? 4 : 7, 1, .7, 150);
    const o = [lx, 8.6, .5];
    if (!lod) {
      m.mat(L.WHITE, [142, 158, 66], 0);
      for (let i = 0; i < 8; i++) {
        const a = i * .785, x = o[0] + Math.cos(a) * .3, z = o[2] + Math.sin(a) * .3;
        m.cyl(x, 8.02 - (i & 1) * .16, z, .07, 8.2 - (i & 1) * .16, .15, 6, false);
        m.cyl(x, 8.2 - (i & 1) * .16, z, .15, 8.36 - (i & 1) * .16, .05, 6, true);
      }
    }
    const n = lod ? 9 : 18;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      frond(m, o, i * 2.39996 + .4, lerp(1.3, -.45, k), R.r(3.7, 4.5), lerp(1.3, 1.1, k), 1.5, lod ? 3 : 6, L.PALM, [220 + k * 30, 232, 170 - k * 40], .5, lerp(205, 120, k));
    }
  },
  [M.BANANA](m, R, lod) {
    for (let q = 0; q < (lod ? 3 : 4); q++) {
      const a = q * 1.7, d = q ? .75 : 0, x = Math.cos(a) * d, z = Math.sin(a) * d, h = R.r(1.6, 2.7);
      m.g = G.SOLID;
      m.mat(L.WHITE, [142, 158, 84], F.SWAY);
      m.tube([[x, 0, z], [x + R.r(-.1, .1), h * .5, z], [x + R.r(-.1, .1), h, z]], t => .15 - .06 * t, lod ? 4 : 6, 1, 1, 130);
      const n = lod ? 5 : 7;
      for (let i = 0; i < n; i++)
        frond(m, [x, h - .05, z], i * 2.39996 + q, lerp(1.4, .5, i / n), R.r(1.7, 2.3), lerp(1.1, 1.9, i / n), .78, lod ? 3 : 5, L.BANANA, [226, 236, 180], .26, 170);
    }
  },
  [M.NIPA](m, R, lod) {
    const n = lod ? 7 : 13;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, d = .16 + .5 * (i / n);
      frond(m, [Math.cos(a) * d, -.7, Math.sin(a) * d], a, lerp(1.5, 1.02, i / n), R.r(4.4, 6), .75, 1.15, lod ? 3 : 5, L.NIPA, [226, 232, 180], .3, 130);
    }
  },
  [M.BUSH](m, R, lod) {
    const C = [0, .7, 0], E = [1.05, .8], B = blobsIn(R, 5, C, E, .52, .72);
    crown(m, R, { blobs: B, C, E, ly: L.LEAF3, col: [220, 240, 196], n: 9, s: .52 }, lod);
  },
  [M.BONG](m, R, lod) {
    const C = [0, 2.5, 0], E = [1.6, 1.1], B = blobsIn(R, 8, C, E, .7, .95);
    trunk(m, R, 1.9, .1, [.1, 0], lod, B.slice(1, 6).map(b => ({ p: b, t: .8 })));
    crown(m, R, { blobs: B, C, E, ly: L.FLOWER, col: W, n: 9, s: .66 }, lod);
  },
  [M.FRUIT](m, R, lod) {
    const C = [0, 3.6, 0], E = [2.7, 2.3], B = blobsIn(R, 10, C, E, 1.1, 1.5);
    trunk(m, R, 2.6, .17, [.2, .1], lod, B.slice(1, 7).map(b => ({ p: b, t: R.r(.6, .95) })));
    crown(m, R, { blobs: B, C, E, ly: L.LEAF1, col: [206, 222, 184], n: 12, s: .98 }, lod);
  },
  [M.CAU](m, R, lod) {
    m.g = G.SOLID;
    m.mat(L.BARK, [190, 190, 170], F.SWAY);
    m.tube([[0, 0, 0], [.1, 4, 0], [.2, 8, 0]], .085, lod ? 4 : 6, 1, .7, 150);
    m.mat(L.WHITE, [112, 146, 66], F.SWAY);
    m.tube([[.2, 8, 0], [.22, 8.8, 0]], t => .1 - .03 * t, 5);
    const n = lod ? 6 : 9;
    for (let i = 0; i < n; i++)
      frond(m, [.22, 8.75, 0], i * 2.39996, lerp(1.35, .1, i / n), R.r(1.7, 2.1), 1.5, .85, lod ? 3 : 5, L.PALM, [220, 236, 184], .4, 160);
  },
  [M.SHRUB](m, R, lod) {
    m.g = G.CUT;
    for (let i = 0; i < (lod ? 2 : 5); i++) {
      const a = i * 1.26, s = R.r(.5, .75), dx = Math.cos(a) * s, dz = Math.sin(a) * s, x = R.r(-.3, .3), z = R.r(-.3, .3);
      m.mat(L.TUFT, R.pick([[210, 236, 170], [240, 240, 180], [190, 216, 150]]), F.LEAF | F.SWAY);
      m.sw = 0;
      const p = [[x - dx, -.05, z - dz], [x + dx, -.05, z + dz], [x + dx, s * 1.7, z + dz], [x - dx, s * 1.7, z - dz]],
        id = p.map((q, k) => {
          m.sw = k > 1 ? 14 : 0;
          return m.v(...q, dx * .3, .9, dz * .3, [0, 1, 1, 0][k], k > 1 ? 1 : 0, k > 1 ? 255 : 130);
        });
      m.tri(id[0], id[1], id[2]);
      m.tri(id[0], id[2], id[3]);
    }
    m.sw = 0;
  },
  [M.BALL](m, R, lod) {
    m.g = G.SOLID;
    m.mat(L.BARK, [170, 150, 126]);
    m.cyl(0, 0, 0, .06, .7, .06, 5, false);
    m.mat(L.HEDGE, [226, 240, 210]);
    const n = lod ? 7 : 12, k = lod ? 4 : 7;
    let pr = null;
    for (let j = 0; j <= k; j++) {
      const t = j / k * Math.PI, r = Math.sin(t) * .72, y = 1.15 - Math.cos(t) * .66, row = [];
      for (let i = 0; i <= n; i++) {
        const a = i / n * 6.283;
        row.push(m.v(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a) * Math.sin(t), -Math.cos(t), Math.sin(a) * Math.sin(t), i / n * 3, j / k * 1.5, 120 + 135 * j / k));
      }
      if (pr)
        for (let i = 0; i < n; i++) {
          m.tri(pr[i], row[i + 1], pr[i + 1]);
          m.tri(pr[i], row[i], row[i + 1]);
        }
      pr = row;
    }
    if (!lod) crown(m, R, { blobs: [[0, 1.15, 0, 1.04]], C: [0, 1.15, 0], E: [.72, .66], ly: L.LEAF3, col: [176, 190, 150], n: 74, s: .17 }, 0);
  }
};
// ---------- vehicles and boats: cross-sections joined into a hull with soft normals
export function loft(m, S, close = true, capA = true, capB = true, uS = 1) {
  const n = S[0].length, N = S.map(() => S[0].map(() => [0, 0, 0])), k = close ? n : n - 1;
  const f = (a, b, c) => {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    return cross(e, g);
  };
  for (let i = 1; i < S.length; i++)
    for (let j = 0; j < k; j++) {
      const j2 = (j + 1) % n, q = f(S[i - 1][j], S[i][j], S[i - 1][j2]), r = f(S[i][j2], S[i - 1][j2], S[i][j]);
      for (const [a, b] of [[i - 1, j], [i, j], [i - 1, j2], [i, j2]])
        for (let z = 0; z < 3; z++) N[a][b][z] += q[z] + r[z];
    }
  const I = S.map((s, i) => s.map((p, j) => m.v(...p, ...nrm(N[i][j]), j / k * uS, i / (S.length - 1))));
  for (let i = 1; i < S.length; i++)
    for (let j = 0; j < k; j++) {
      const j2 = (j + 1) % n;
      m.tri(I[i - 1][j], I[i][j], I[i][j2]);
      m.tri(I[i - 1][j], I[i][j2], I[i - 1][j2]);
    }
  const cap = (s, flip) => {
    const c = f(s[0], s[1], s[2]), nn = nrm(flip ? c.map(v => -v) : c), id = s.map(p => m.v(...p, ...nn, .5, .5));
    for (let j = 1; j < n - 1; j++)
      flip ? m.tri(id[0], id[j + 1], id[j]) : m.tri(id[0], id[j], id[j + 1]);
  };
  if (capA) cap(S[0], false);
  if (capB) cap(S[S.length - 1], true);
}
export const box8 = (z, y0, y1, w0, w1, r = .25) => {
  const h = y1 - y0;
  return [[-w0, y0 + h * r, z], [-w0 * (1 - r), y0, z], [w0 * (1 - r), y0, z], [w0, y0 + h * r, z], [w1, y1 - h * r, z], [w1 * (1 - r), y1, z], [-w1 * (1 - r), y1, z], [-w1, y1 - h * r, z]];
};
const wheel = (m, x, y, z, r, w, lod, rim = [170, 174, 178]) => {
  if (lod) {
    m.g = G.SOLID;
    m.mat(L.WHITE, [44, 44, 47]);
    for (const s of [1, -1]) {
      const c = m.v(x + w * .4 * s, y, z, s, 0, 0, .5, .5);
      let q = -1;
      for (let i = 0; i <= 8; i++) {
        const t = i / 8 * 6.2832 * s, p = m.v(x + w * .4 * s, y + Math.cos(t) * r, z + Math.sin(t) * r, s, 0, 0, 0, 0);
        if (i) m.tri(c, q, p);
        q = p;
      }
    }
    return;
  }
  const n = 14;
  m.g = G.SOLID;
  for (const s of [1, -1]) {
    m.mat(L.WHITE, [30, 30, 32]);
    const ring = (r0, r1, x0, x1, nx) => {
      let a = -1, b = -1;
      for (let i = 0; i <= n; i++) {
        const t = i / n * 6.2832 * s,
          c = Math.cos(t),
          q = Math.sin(t),
          p = m.v(x + x0, y + c * r0, z + q * r0, nx * s, c * .4, q * .4, 0, 0),
          o = m.v(x + x1, y + c * r1, z + q * r1, nx * s, c * .7, q * .7, 1, 1);
        if (i) {
          m.tri(a, p, o);
          m.tri(a, o, b);
        }
        a = p;
        b = o;
      }
    };
    ring(r * .72, r, w * .5 * s, w * .32 * s, 1);
    if (s > 0) { ring(r, r, w * .34, -w * .34, 0); }
    m.mat(L.METAL, rim, F.SHINY);
    const c = m.v(x + w * .3 * s, y, z, s, 0, 0, .5, .5);
    let q = -1;
    for (let i = 0; i <= n; i++) {
      const t = i / n * 6.2832 * s,
        p = m.v(x + w * .46 * s, y + Math.cos(t) * r * .73, z + Math.sin(t) * r * .73, s, 0, 0, i & 1, 1, i & 1 ? 120 : 255);
      if (i) m.tri(c, q, p);
      q = p;
    }
  }
};
export function bike(m, R, lod, kind) { // forward is +z, length about 1.9 m
  const H = new Frame(m, 0, 0, 0, 1), P = F.ATLAS | F.SHINY, dark = [38, 38, 42];
  wheel(m, 0, .29, .62, .29, .1, lod);
  wheel(m, 0, .29, -.62, .29, .12, lod);
  m.g = G.SOLID;
  if (lod) {
    m.mat(L.WHITE, W, P);
    loft(m, [box8(-.95, .62, .78, .06, .1), box8(-.5, .4, .8, .15, .15), box8(.1, .32, .5, .12, .14), box8(.42, .4, 1.0, .12, .2), box8(.56, .7, 1.05, .05, .1)]);
    m.mat(L.WHITE, dark);
    H.box(-.14, .14, .74, .84, -.8, .02, 'fblrt');
    H.box(-.32, .32, .98, 1.02, .36, .42, 'fblrt');
    return;
  }
  m.mat(L.WHITE, W, P); // tail and body
  loft(m, [box8(-.96, .66, .76, .05, .07), box8(-.8, .5, .78, .11, .14), box8(-.45, .4, .76, .15, .17), box8(-.1, .34, .7, .15, .15), box8(.04, .3, .52, .14, .1)]);
  loft(m, kind === 1 ? [box8(.26, .3, .42, .17, .17), box8(.36, .32, .8, .2, .21), box8(.44, .5, 1.0, .17, .18), box8(.5, .82, 1.02, .08, .1)] : [box8(.18, .42, .6, .06, .06), box8(.34, .34, .86, .19, .2), box8(.45, .56, .98, .12, .15), box8(.52, .84, 1.0, .07, .09)]);
  loft(m, [box8(.4, .56, .62, .06, .07), box8(.62, .58, .66, .07, .08), box8(.86, .42, .5, .05, .06)]);
  m.mat(L.WHITE, dark);
  H.box(-.13, .13, .28, .34, .0, .32, 'fblrtu'); // footboard
  loft(m, [box8(-.86, .77, .85, .1, .1), box8(-.5, .76, .87, .15, .14), box8(-.2, .74, .82, .13, .12), box8(-.02, .7, .78, .08, .07)]);
  m.tube([[-.34, 1.02, .3], [-.18, 1.06, .4], [.18, 1.06, .4], [.34, 1.02, .3]], .018, 5);
  for (const s of [-1, 1]) {
    m.mat(L.WHITE, [40, 40, 44]);
    m.tube([[s * .34, 1.02, .3], [s * .24, 1.05, .36]], .026, 5);
    m.tube([[s * .2, 1.06, .4], [s * .26, 1.24, .36]], .008, 4);
    H.box(s * .3 - .06, s * .3 + .06, 1.22, 1.31, .34, .36, 'fb');
    m.mat(L.METAL, [180, 184, 188]);
    m.tube([[s * .08, .29, .62], [s * .07, .6, .54]], .022, 5);
    m.tube([[s * .12, .3, -.62], [s * .13, .62, -.56]], .022, 5);
  }
  m.mat(L.WHITE, [246, 246, 236], F.SIGN | F.SHINY, 40);
  H.box(-.08, .08, .84, .95, .5, .545, 'flrt');
  m.mat(L.WHITE, [200, 24, 24], F.SIGN, 50);
  H.box(-.08, .08, .66, .73, -.985, -.94, 'blrt');
  m.mat(L.WHITE, [244, 244, 240]);
  H.back(-.09, .09, .44, .56, -.97);
  m.mat(L.METAL, [150, 152, 156], F.SHINY);
  m.tube([[.16, .3, -.2], [.18, .3, -.6], [.18, .36, -.95]], t => .03 + .03 * t, 6);
  m.mat(L.WHITE, dark);
  m.tube([[0, .3, -.14], [-.16, 0, -.2]], .014, 4);
}
export function car(m, R, lod, van) {
  const H = new Frame(m, 0, 0, 0, 1),
    P = F.ATLAS | F.SHINY,
    L2 = 2.2,
    y0 = .3,
    bt = van ? 1.0 : .86,
    top = van ? 1.88 : 1.45;
  for (const z of [1.35, -1.32]) for (const s of [-1, 1]) wheel(m, s * .76, .32, z, .32, .22, lod);
  m.g = G.SOLID;
  m.mat(L.WHITE, W, P);
  loft(m, [
    box8(-L2, .42, bt - .06, .74, .7, .2),
    box8(-L2 + .18, y0, bt, .84, .8, .16),
    box8(-.9, y0 - .04, bt + .04, .88, .82, .14),
    box8(.9, y0 - .04, bt, .88, .82, .14),
    box8(L2 - .5, y0, bt - .08, .85, .76, .18),
    box8(L2 - .06, .38, bt - .26, .76, .66, .24)
  ]);
  const g0 = van ? -2.0 : -1.75, g1 = van ? 1.55 : 1.2, r0 = van ? -1.85 : -1.05, r1 = van ? .95 : .42;
  m.mat(L.WHITE, [30, 38, 44], F.SHINY);
  loft(m, [box8(g0, bt - .06, bt + .02, .74, .72, .1), box8(r0, bt - .06, top - .05, .78, .6, .1), box8(r1, bt - .06, top - .05, .78, .6, .1), box8(g1, bt - .08, bt, .74, .7, .1)]);
  m.mat(L.WHITE, W, P);
  loft(m, [box8(r0 - .1, top - .09, top - .03, .58, .52), box8(r0 + .2, top - .08, top, .63, .56), box8(r1 - .2, top - .08, top, .63, .56), box8(r1 + .08, top - .1, top - .05, .56, .5)]);
  if (lod) return;
  for (const s of [-1, 1]) {
    for (const z of van ? [-.95, .1] : [-.45])
      loft(m, [
        box8(z - .05, bt - .05, top - .04, .03, .03).map(q => [q[0] + s * .765 - s * .08 * (q[1] - bt) / .5, q[1], q[2]]),
        box8(z + .05, bt - .05, top - .04, .03, .03).map(q => [q[0] + s * .765 - s * .08 * (q[1] - bt) / .5, q[1], q[2]])
      ]);
    m.mat(L.WHITE, [250, 250, 240], F.SIGN | F.SHINY, 40);
    H.box(s * .6 - .17, s * .6 + .17, .58, .72, L2 - .22, L2 - .07, 'flrt');
    m.mat(L.WHITE, [196, 22, 22], F.SIGN, 50);
    H.box(s * .6 - .14, s * .6 + .14, .62, .78, -L2 - .015, -L2 + .1, 'blrt');
    m.mat(L.WHITE, W, P);
    H.box(s * .94 - .09, s * .94 + .09, bt + .02, bt + .16, .72, .82, 'fblrt');
  }
  m.mat(L.WHITE, [26, 26, 28]);
  H.box(-.5, .5, .36, .5, L2 - .1, L2 - .03, 'f');
  H.box(-.7, .7, .3, .4, -L2 - .02, -L2 + .1, 'b');
  m.mat(L.WHITE, [246, 246, 240]);
  H.front(-.24, .24, .44, .55, L2 - .02);
  H.back(-.24, .24, .46, .57, -L2 - .03);
}
const hullS = (z, w, y0, y1, k) => [[-w, y1, z], [-w * .94, y0 + (y1 - y0) * .45, z], [-w * k, y0, z], [w * k, y0, z], [w * .94, y0 + (y1 - y0) * .45, z], [w, y1, z]];
export function hull(m, len, w, y0, y1, bow, col, deck, stern = .7, ly = L.WOOD) {
  const S = [], n = 9;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      z = (t - .5) * len,
      k = t < .5 ? lerp(stern, 1, Math.min(1, t * 3)) : Math.pow(1 - Math.pow((t - .5) * 2, 2.6), .6),
      up = Math.pow(Math.max(0, t - .55) / .45, 2) * bow + Math.pow(Math.max(0, .2 - t) / .2, 2) * bow * .3;
    S.push(hullS(z, Math.max(.05, w * k), y0 + up * .75, y1 + up, .5));
  }
  m.g = G.SOLID;
  m.mat(ly, col, F.WET);
  const flip = S.map(s => s.slice().reverse());
  loft(m, flip, false, false, false, 3);
  m.mat(L.WOOD, deck);
  for (let i = 1; i < S.length; i++) {
    const a = S[i - 1], b = S[i], y = .12;
    tq(m, [[a[0][0], a[0][1] - y, a[0][2]], [b[0][0], b[0][1] - y, b[0][2]], [b[5][0], b[5][1] - y, b[5][2]], [a[5][0], a[5][1] - y, a[5][2]]], [0, 1, 0], [[0, i - 1], [0, i], [1, i], [1, i - 1]], 200);
    for (const s of [0, 5]) {
      const c = s ? -1 : 1, p = [[a[s][0], a[s][1] - y, a[s][2]], [b[s][0], b[s][1] - y, b[s][2]], b[s], a[s]];
      tq(m, s ? [p[1], p[0], p[3], p[2]] : p, [c, 0, 0], [[0, 0], [1, 0], [1, .2], [0, .2]], 170);
    }
  }
  const s = S[0];
  const c = m.v(0, y0 + .2, -len / 2, 0, 0, -1, .5, .5);
  const id = s.map(p => m.v(...p, 0, 0, -1, .5, .5));
  for (let i = 0; i < 5; i++) m.tri(c, id[i], id[i + 1]);
  const c2 = m.v(0, y1, -len / 2, 0, 0, -1, .5, .5);
  m.tri(c2, c, id[5]);
  m.tri(c2, id[0], c);
  return S;
}
const eyes = (m, len, w, y) => {
  m.g = G.DETAIL;
  const z = len / 2 * .72;
  for (const s of [-1, 1]) {
    const x = s * w * .72;
    m.mat(L.WHITE, [246, 246, 240]);
    m.cyl(x, y, z, .01, y + .01, .01, 4, false);
    const H = new Frame(m, x + s * .1, z, s * .8, .6);
    m.mat(L.WHITE, [250, 250, 246]);
    H.front(-.42, .42, y - .16, y + .16, .02);
    m.mat(L.WHITE, [20, 20, 22]);
    H.front(-.13, .13, y - .13, y + .13, .04);
  }
};
const canopy = (H, u, v0, v1, y, rise, col, ly = L.TIN) => {
  const m = H.m;
  m.g = G.SOLID;
  m.mat(ly, col);
  const n = 6, L1 = (v1 - v0) * .5;
  for (let i = 0; i < n; i++) {
    const a = -1 + 2 * i / n, b = -1 + 2 * (i + 1) / n, ya = y + rise * (1 - a * a), yb = y + rise * (1 - b * b);
    H.q([a * u, ya, v1], [b * u, yb, v1], [b * u, yb, v0], [a * u, ya, v0], i / 3, 0, (i + 1) / 3, L1);
    H.q([b * u, yb - .04, v1], [a * u, ya - .04, v1], [a * u, ya - .04, v0], [b * u, yb - .04, v0], i / 3, 0, (i + 1) / 3, L1, 130, 130);
  }
};
export const PROPS = {
  [M.LAMPA](m, R, lod) {
    m.g = G.SOLID;
    m.mat(L.METAL, [176, 184, 188]);
    m.cyl(0, 0, 0, .14, .5, .13, lod ? 5 : 8, true);
    m.tube([[0, .4, 0], [0, 7.2, 0], [0, 8, .25], [0, 8.5, 1], [0, 8.7, 2]], t => .085 - .045 * t, lod ? 4 : 7, 1, .5);
    const H = new Frame(m, 0, 0, 0, 1);
    m.mat(L.WHITE, [120, 126, 130]);
    H.box(-.15, .15, 8.66, 8.8, 1.8, 2.7, 'fblrt');
    m.mat(L.WHITE, [255, 236, 196], F.SIGN, 255);
    H.under(-.13, .13, 8.655, 1.85, 2.65);
  },
  // tall mast in the median with an arm over each carriageway
  [M.LAMP2](m, R, lod) {
    m.g = G.SOLID;
    m.mat(L.METAL, [186, 192, 196]);
    m.cyl(0, 0, 0, .16, .5, .15, lod ? 5 : 8, true);
    m.tube([[0, .4, 0], [0, 8.4, 0]], t => .095 - .035 * t, lod ? 4 : 7, 1, .5);
    const H = new Frame(m, 0, 0, 0, 1);
    for (const s of [1, -1]) {
      m.mat(L.METAL, [186, 192, 196]);
      m.tube([[0, 7.9, 0], [0, 8.45, .7 * s], [0, 8.75, 2 * s]], .04, lod ? 4 : 6);
      m.mat(L.WHITE, [92, 98, 104]);
      const a = 1.8 * s, b = 2.75 * s;
      H.box(-.15, .15, 8.70, 8.82, Math.min(a, b), Math.max(a, b), 'fblrt');
      m.mat(L.WHITE, [255, 240, 208], F.SIGN, 255);
      H.under(-.13, .13, 8.695, Math.min(a, b) + .05, Math.max(a, b) - .05);
    }
  },
  // slim grey post of the old quarter
  [M.LAMPS](m, R, lod) {
    m.g = G.SOLID;
    m.mat(L.WHITE, [112, 118, 124], F.SHINY);
    m.cyl(0, 0, 0, .11, .35, .1, lod ? 5 : 8, true);
    m.tube([[0, .3, 0], [0, 6.4, 0]], t => .065 - .02 * t, lod ? 4 : 7, 1, .5);
    m.tube([[0, 6.25, 0], [0, 6.62, 1.3]], .03, 5);
    const H = new Frame(m, 0, 0, 0, 1);
    H.box(-.13, .13, 6.6, 6.68, 1.1, 1.75, 'fblrt');
    m.mat(L.WHITE, [255, 246, 226], F.SIGN, 255);
    H.under(-.11, .11, 6.595, 1.15, 1.7);
  },
  [M.LAMPB](m, R, lod) {
    m.g = G.SOLID;
    m.mat(L.WHITE, [34, 66, 58], F.SHINY);
    m.cyl(0, 0, 0, .24, .35, .2, 8, true);
    m.cyl(0, .35, 0, .13, .9, .09, 8, false);
    m.tube([[0, .8, 0], [0, 3.5, 0]], .055, 7);
    const ball = (x, y, z, r) => {
      m.mat(L.WHITE, [255, 244, 220], F.SIGN, 235);
      m.ball(x, y + r * .9, z, r, lod ? 7 : 12, lod ? 4 : 8);
      m.mat(L.WHITE, [34, 66, 58], F.SHINY);
    };
    ball(0, 3.5, 0, .22);
    if (!lod)
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708, c = Math.cos(a), s = Math.sin(a);
        m.tube([[0, 2.75, 0], [c * .3, 2.7, s * .3], [c * .52, 2.85, s * .52], [c * .55, 3.02, s * .55]], .026, 5);
        ball(c * .55, 3.02, s * .55, .17);
      }
  },
  [M.POLE](m, R, lod, t) {
    m.g = G.SOLID;
    m.mat(L.CEMENT, [206, 200, 190]);
    m.cyl(0, 0, 0, .17, 9.2, .1, lod ? 5 : 8, true, 1, 3);
    const H = new Frame(m, 0, 0, 0, 1);
    m.mat(L.METAL, [120, 116, 108]);
    H.box(-1, 1, 8.5, 8.6, -.06, .06, 'fblrtu');
    H.box(-.7, .7, 7.6, 7.68, -.05, .05, 'fblrtu');
    if (lod) return;
    m.mat(L.WHITE, [116, 70, 48], F.SHINY);
    for (const u of [-.9, -.3, .3, .9]) m.cyl(H.X(u, 0), 8.6, 0, .055, 8.82, .035, 6, true);
    m.mat(L.WHITE, [204, 206, 204]);
    H.box(-.21, .21, 1.9, 2.5, .13, .34, 'fblrtu');
    H.box(-.42, -.16, 5.2, 5.7, -.1, .16, 'fblrtu');
    m.mat(L.WHITE, [26, 26, 28]);
    for (let k = 0; k < 3; k++) {
      const P = [];
      for (let i = 0; i <= 10; i++) {
        const a = i * .628;
        P.push([Math.cos(a) * (.3 + k * .05), 5.9 + Math.sin(a) * .34 + k * .06, .14 + k * .03]);
      }
      m.tube(P, .022, 4);
    }
    if (t) {
      m.mat(L.METAL, [150, 160, 166]);
      for (const u of [-.75, .75]) {
        m.cyl(u, 5.8, .2, .36, 6.9, .36, 10, true);
        m.cyl(u - .12, 6.9, .2, .05, 7.2, .04, 6, true);
        m.cyl(u + .12, 6.9, .2, .05, 7.2, .04, 6, true);
      }
      m.mat(L.METAL, [110, 112, 112]);
      H.box(-1.3, 1.3, 5.68, 5.8, -.2, .6, 'fblrtu');
    }
  },
  [M.POLET](m, R, lod) { PROPS[M.POLE](m, R, lod, 1); },
  [M.BENCH](m, R, lod) {
    const H = new Frame(m, 0, 0, 0, 1);
    m.g = G.SOLID;
    m.mat(L.STONE, [236, 228, 216]);
    H.box(-.8, .8, .4, .5, -.22, .22, 'fblrtu');
    H.box(-.62, -.42, 0, .4, -.17, .17, 'fblr');
    H.box(.42, .62, 0, .4, -.17, .17, 'fblr');
    if (!lod) H.box(-.8, .8, .56, .92, -.28, -.21, 'fblrt');
  },
  [M.BIN](m) {
    m.g = G.SOLID;
    m.mat(L.WHITE, [38, 130, 74], F.SHINY);
    m.cyl(0, .12, 0, .2, .85, .25, 8, false);
    m.mat(L.WHITE, [28, 100, 58]);
    m.cyl(0, .85, 0, .27, 1.02, .16, 8, true);
    m.mat(L.WHITE, [24, 24, 26]);
    m.cyl(-.18, 0, -.14, .08, .16, .08, 6, true);
    m.cyl(.18, 0, -.14, .08, .16, .08, 6, true);
  },
  [M.BIKE](m, R, lod) { bike(m, R, lod, 1); },
  [M.BIKE2](m, R, lod) { bike(m, R, lod, 0); },
  [M.CAR](m, R, lod) { car(m, R, lod, 0); },
  [M.VAN](m, R, lod) { car(m, R, lod, 1); },
  [M.CART](m, R, lod) {
    const H = new Frame(m, 0, 0, 0, 1);
    m.g = G.SOLID;
    m.mat(L.METAL, [214, 220, 224], F.SHINY);
    H.box(-.75, .75, .42, .98, -.36, .36, 'fblrtu');
    m.mat(L.SIGN0 + 1, W, F.SIGN, 130);
    H.front(-.74, .74, .5, .94, .37, 0, .5, 1, .75);
    m.mat(L.GLASSDOOR, W, F.SHINY | F.LIT, 220);
    H.box(-.75, .75, .98, 1.6, -.1, .36, 'fblr', .6);
    m.mat(L.METAL, [206, 60, 44]);
    H.box(-.82, .82, 1.6, 1.7, -.3, .44, 'fblrtu');
    wheel(m, -.6, .22, -.3, .22, .06, lod);
    wheel(m, .6, .22, -.3, .22, .06, lod);
    parasol(m, R, 0, -.5, 2.5, 1.35, R.pick([[214, 60, 48], [30, 110, 180]]), lod);
  },
  [M.PARASOL](m, R, lod) {
    parasol(m, R, 0, 0, 2.35, 1.45, W, lod, F.ATLAS);
    PROPS[M.TABLE](m, R, lod);
  },
  [M.TABLE](m, R, lod) {
    const H = new Frame(m, 0, 0, 0, 1);
    m.g = G.SOLID;
    tableTop(m, H);
    if (!lod) {
      m.mat(L.WHITE, [240, 240, 236]);
      m.cyl(.12, .54, .1, .05, .62, .07, 8, true);
      m.mat(L.WHITE, [196, 60, 40]);
      m.cyl(-.1, .54, -.08, .03, .72, .02, 6, true);
    }
    for (let i = 0; i < 4; i++) {
      const a = i * 1.5708 + .3;
      stool(m, Math.cos(a) * .66, Math.sin(a) * .66, i & 1 ? [196, 46, 40] : [36, 88, 164], lod);
    }
  },
  [M.PLANTER](m, R, lod) {
    const H = new Frame(m, 0, 0, 0, 1);
    m.g = G.SOLID;
    m.mat(L.CERAMIC, [226, 206, 190]);
    H.box(-.9, .9, 0, .55, -.45, .45, 'fblrt', .5);
    const C = [0, .8, 0], E = [.95, .5];
    crown(m, R, {
      blobs: [[-.55, .8, 0, .4], [0, .85, .05, .42], [.55, .8, 0, .4]],
      C,
      E,
      ly: R.chance(.5) ? L.FLOWER : L.LEAF3,
      col: W,
      n: 8,
      s: .36
    }, lod);
  },
  [M.POT](m, R, lod) {
    m.g = G.SOLID;
    m.mat(L.CEMENT, [190, 118, 84]);
    m.cyl(0, 0, 0, .17, .4, .25, 8, true);
    m.g = G.CUT;
    m.mat(L.TUFT, [206, 230, 170], F.LEAF | F.SWAY);
    for (let i = 0; i < 3; i++) {
      const a = i * 1.05, x = Math.cos(a) * .45, z = Math.sin(a) * .45;
      m.quad(-x, .32, -z, x, .32, z, x, 1.25, z, -x, 1.25, -z, 0, 0, 1, 1, 150, 255);
    }
  },
  [M.TLIGHT](m, R, lod) {
    m.g = G.SOLID;
    m.mat(L.METAL, [150, 158, 164]);
    m.tube([[0, 0, 0], [0, 5.6, 0], [.1, 6, .4], [.2, 6.1, 1.6], [.2, 6.1, 3.4]], t => .1 - .04 * t, lod ? 4 : 7);
    const H = new Frame(m, 0, 0, 1, 0);
    for (const [v, y] of [[.0, 2.5], [0, 5.6]]) {
      const S = v === 0 && y < 3 ? new Frame(m, 0, 0, 1, 0) : new Frame(m, .2, 3.3, 1, 0);
      m.mat(L.WHITE, [28, 30, 32]);
      S.box(-.17, .17, y, y + 1, .08, .3, 'fblrtu');
      [[92, 24, 22], [96, 74, 22], [22, 78, 48]].forEach((c, i) => {
        m.mat(L.WHITE, c, F.SHINY);
        S.front(-.11, .11, y + .7 - i * .31, y + .92 - i * .31, .31);
      });
    }
  },
  [M.TOUR](m, R, lod) {
    hull(m, 13, 1.65, -.55, .75, .7, [226, 230, 226], [176, 136, 96], .86);
    const H = new Frame(m, 0, 0, 0, 1);
    m.g = G.SOLID;
    m.mat(L.WHITE, [30, 104, 168], F.SHINY);
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const v = -4.8 + i * 1.3;
        m.tube([[s * 1.45, .75, v], [s * 1.4, 2.35, v]], .035, 5);
      }
    canopy(H, 1.72, -5.2, 3.5, 2.35, .42, [38, 112, 176]);
    m.mat(L.WHITE, [240, 240, 236]);
    H.box(-1.7, 1.7, .62, .95, -5, 3.3, 'lr');
    if (lod) return;
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1]) {
        const v = -4 + i * 1.15;
        m.mat(L.WOOD, [190, 112, 60]);
        H.box(s * .85 - .42, s * .85 + .42, .62, 1.05, v - .2, v + .2, 'fblrt');
        H.box(s * .85 - .42, s * .85 + .42, 1.05, 1.5, v - .22, v - .16, 'fblrt');
      }
    m.mat(L.WHITE, [255, 214, 140], F.SIGN, 240);
    for (let i = 0; i < 9; i++)
      for (const s of [-1, 1])
        H.box(s * 1.68 - .05, s * 1.68 + .05, 2.2, 2.3, -4.9 + i * 1, -4.8 + i * 1, 'fblr');
    eyes(m, 13, 1.65, .62);
  },
  [M.GHE](m, R, lod) {
    hull(m, 15, 2, -.6, .85, .9, [156, 84, 52], [150, 116, 84], .8);
    const H = new Frame(m, 0, 0, 0, 1);
    m.g = G.SOLID;
    m.mat(L.WOOD, [206, 186, 150]);
    H.box(-1.6, 1.6, .75, 2.4, -6, -1.8, 'fblr', .4);
    m.mat(L.WINB, W, F.LIT);
    m.g = G.DETAIL;
    for (const v of [-5, -3]) {
      H.right(1.62, 1.25, 2.1, v - .5, v + .5);
      H.left(-1.62, 1.25, 2.1, v - .5, v + .5);
    }
    canopy(H, 1.9, -6.4, -1.4, 2.4, .5, [150, 108, 78]);
    canopy(H, 1.6, -1.3, 4, 1.5, .55, [128, 134, 120]);
    m.mat(L.WHITE, [206, 46, 38]);
    m.g = G.DETAIL;
    for (const s of [-1, 1]) { const q = new Frame(m, s * 1.5, 4.4, s, .25); }
    eyes(m, 15, 2, .8);
    m.mat(L.WHITE, [120, 90, 60]);
    m.g = G.SOLID;
    m.tube([[0, .9, 5.4], [.1, 5.2, 5.5]], .045, 5);
    m.mat(L.WHITE, [230, 170, 50]);
    for (let i = 0; i < 4; i++) m.cyl(.12, 4.9 - i * .28, 5.5, .05, 5.1 - i * .28, .15, 6, true);
  },
  [M.VOLAI](m, R, lod) {
    hull(m, 7.6, .62, -.2, .32, .5, [60, 122, 176], [214, 206, 190], .8);
    const H = new Frame(m, 0, 0, 0, 1);
    m.g = G.SOLID;
    m.mat(L.WHITE, [70, 74, 78]);
    H.box(-.18, .18, .3, .7, -3.6, -3.05, 'fblrt');
    m.tube([[0, .5, -3.6], [0, -.3, -6]], .025, 5);
    m.tube([[0, .6, -3.1], [0, .75, -2.2]], .02, 5);
    m.mat(L.WOOD, [206, 170, 126]);
    for (const v of [-2, -.6, .8]) H.box(-.56, .56, .2, .26, v - .14, v + .14, 'fbtu');
  },
  [M.SAMPAN](m, R, lod) {
    hull(m, 5.6, .66, -.16, .3, .42, [140, 104, 72], [170, 138, 104], .5);
    const H = new Frame(m, 0, 0, 0, 1);
    m.g = G.SOLID;
    m.mat(L.WOOD, [190, 150, 106]);
    m.tube([[.6, .55, -1.6], [1.6, -.1, -2.6]], .025, 4);
    for (const v of [-1.4, .4]) H.box(-.6, .6, .18, .24, v - .14, v + .14, 'fbtu');
    m.g = G.CUT;
    m.mat(L.HYACINTH, W, F.LEAF);
    H.top(-.45, .45, .34, 0.2, 1.5);
  },
  [M.HYA](m, R, lod) {
    m.g = G.CUT;
    m.mat(L.HYACINTH, W, F.LEAF);
    const H = new Frame(m, 0, 0, 0, 1);
    for (let i = 0; i < 5; i++) {
      const x = R.r(-1.1, 1.1), z = R.r(-1.1, 1.1), s = R.r(.7, 1.25), y = R.r(.02, .16);
      H.q([x - s, y, z + s], [x + s, y + .08, z + s], [x + s, y, z - s], [x - s, y + .06, z - s], 0, 0, 1, 1, 220, 250);
    }
    m.mat(L.TUFT, [190, 226, 150], F.LEAF);
    if (!lod)
      for (let i = 0; i < 6; i++) {
        const x = R.r(-1, 1), z = R.r(-1, 1), a = R.r(0, 3), c = Math.cos(a) * .4, s = Math.sin(a) * .4;
        m.quad(x - c, 0, z - s, x + c, 0, z + s, x + c, .5, z + s, x - c, .5, z - s, 0, 0, 1, 1, 160, 255);
      }
  },
  [M.STALL](m, R, lod) {
    const H = new Frame(m, 0, 0, 0, 1), y = 2.35;
    m.g = G.SOLID;
    m.mat(L.METAL, [200, 204, 206]);
    for (const [u, v] of [[-1.35, -.95], [1.35, -.95], [1.35, .95], [-1.35, .95]])
      H.box(u - .025, u + .025, 0, y, v - .025, v + .025, 'fblr');
    m.mat(L.AWNING, W, F.ATLAS);
    const A = [[-1.5, 1.1], [1.5, 1.1], [1.5, -1.1], [-1.5, -1.1]];
    for (let i = 0; i < 4; i++) {
      const p = A[i], q = A[(i + 1) % 4];
      H.q([p[0], y, p[1]], [q[0], y, q[1]], [0, y + .85, 0], [0, y + .85, 0], 0, 0, 2, 1);
      H.q([q[0], y - .02, q[1]], [p[0], y - .02, p[1]], [0, y + .82, 0], [0, y + .82, 0], 0, 0, 2, 1, 120, 120);
      H.q([p[0], y - .28, p[1]], [q[0], y - .28, q[1]], [q[0], y, q[1]], [p[0], y, p[1]], 0, 0, 2, .2);
    }
    m.mat(L.WOOD, [214, 176, 130]);
    H.box(-1.25, 1.25, 0, .85, .15, .85, 'fblrt', .5);
    m.mat(L.GOODS, W, F.SIGN, 170);
    H.q([-1.2, .86, .84], [1.2, .86, .84], [1.2, 1.12, .2], [-1.2, 1.12, .2], 0, 0, 1.2, .5);
    H.front(-1.3, 1.3, .9, 2.2, -.85, 0, 0, 1.2, .7);
    m.mat(L.WHITE, [255, 236, 190], F.SIGN, 255);
    m.cyl(0, 1.95, .3, .06, 2.12, .1, 7, true);
  },
  // open lotus flower, about 2 m in radius, glows at night
  [M.LOTUS](m, R, lod) {
    m.g = G.SOLID;
    const petal = (rot, tilt, len, wid, r0, y0, col) => {
      const na = lod ? 3 : 6,
        nb = lod ? 2 : 4,
        C = Math.cos(rot),
        S = Math.sin(rot),
        pt = (a, b) => {
          let r = r0, y = y0;
          const k = 8;
          for (let i = 0; i < k; i++) {
            const t = (i + .5) / k * a, th = tilt - .32 + t * .78;
            r += Math.cos(th) * len * a / k;
            y += Math.sin(th) * len * a / k;
          }
          const w = wid * Math.pow(Math.sin(Math.PI * Math.pow(a * .93 + .05, .82)), .8),
            cup = b * b * w * .42,
            th = tilt - .32 + a * .78,
            q = r - Math.sin(th) * cup,
            h = y + Math.cos(th) * cup,
            o = b * w;
          return [C * q - S * o, h, S * q + C * o];
        };
      for (const s of [1, -1]) {
        m.mat(L.LOTUS, s > 0 ? col : [col[0], col[1] * .93, col[2] * .95], F.SIGN, s > 0 ? 150 : 120);
        const I = [];
        for (let i = 0; i <= na; i++) {
          const row = [];
          for (let j = 0; j <= nb; j++) {
            const a = i / na,
              b = j / nb * 2 - 1,
              e = .04,
              p = pt(a, b),
              u = pt(Math.min(1, a + e), b),
              d = pt(Math.max(0, a - e), b),
              l = pt(a, b - .1),
              r = pt(a, b + .1);
            let n = nrm(cross([r[0] - l[0], r[1] - l[1], r[2] - l[2]], [u[0] - d[0], u[1] - d[1], u[2] - d[2]]));
            if (n[1] * 1 + 0 < 0 && a < .5) n = n.map(v => -v);
            const nn = n.map(v => v * s);
            row.push(m.v(...p, ...nn, j / nb, a, s > 0 ? 170 + a * 85 : 150 + a * 70));
          }
          I.push(row);
        }
        for (let i = 0; i < na; i++)
          for (let j = 0; j < nb; j++) {
            const a = I[i][j], b = I[i][j + 1], c = I[i + 1][j + 1], d = I[i + 1][j];
            if (s > 0) {
              m.tri(a, c, b);
              m.tri(a, d, c);
            } else {
              m.tri(a, b, c);
              m.tri(a, c, d);
            }
          }
      }
    };
    for (let i = 0; i < 9; i++) petal(i * .6981, .42, 1.85, .62, .3, .16, [255, 226, 238]);
    for (let i = 0; i < 8; i++) petal(i * .7854 + .35, .82, 1.75, .58, .26, .22, [255, 236, 244]);
    for (let i = 0; i < 6; i++) petal(i * 1.0472 + .1, 1.2, 1.5, .5, .2, .28, [255, 244, 248]);
    m.mat(L.WHITE, [246, 206, 74], F.SIGN, 150);
    m.cyl(0, .2, 0, .2, .95, .42, lod ? 8 : 16, true);
  },
  // three-deck restaurant boat, bow towards +z
  [M.CRUISE](m, R, lod) {
    hull(m, 46, 4.75, -1, 1.5, 1.5, [238, 240, 238], [176, 136, 96], .84, L.WHITE);
    const H = new Frame(m, 0, 0, 0, 1),
      WH = [242, 240, 234],
      led = (u, y, a, b) => {
        m.mat(L.WHITE, [255, 206, 120], F.SIGN, 255);
        H.box(u - .04, u + .04, y - .04, y + .04, a, b, 'lrtu');
      },
      deck = (y, w, a, b) => {
        m.g = G.SOLID;
        m.mat(L.WOOD, [186, 140, 96]);
        H.top(-w, w, y + .16, a, b, 0, 0, w, (b - a) / 2);
        m.mat(L.WHITE, WH, F.SHINY);
        H.box(-w, w, y, y + .15, a, b, 'fblru');
        led(w + .03, y + .08, a, b);
        led(-w - .03, y + .08, a, b);
        m.mat(L.WHITE, [255, 206, 120], F.SIGN, 255);
        H.box(-w, w, y + .04, y + .12, b, b + .05, 'ftu');
      },
      rail = (y, w, a, b) => {
        m.g = G.SOLID;
        m.mat(L.WHITE, [226, 228, 228], F.SHINY);
        for (const s of [-1, 1]) {
          for (const h of [.4, .7, 1.02])
            H.box(s * w - .025, s * w + .025, y + h - .025, y + h + .025, a, b, 'lrtu');
          if (!lod)
            for (let v = a; v <= b + .01; v += (b - a) / 16)
              H.box(s * w - .03, s * w + .03, y, y + 1.02, v - .03, v + .03, 'fblr');
        }
        for (const h of [.4, .7, 1.02]) H.box(-w, w, y + h - .025, y + h + .025, b - .03, b + .03, 'fbtu');
      },
      cabin = (y, h, w, a, b) => {
        const n = Math.round((b - a) / 2.6);
        m.g = G.SOLID;
        m.mat(L.WINC, WH, F.LIT);
        H.right(w, y, y + h, a, b, 0, 0, n, 1);
        H.left(-w, y, y + h, a, b, 0, 0, n, 1);
        H.front(-w, w, y, y + h, b, 0, 0, 3, 1);
        H.back(-w, w, y, y + h, a, 0, 0, 3, 1);
        m.mat(L.WHITE, WH, F.SHINY);
        if (!lod)
          for (let i = 0; i <= n; i++)
            for (const s of [-1, 1]) {
              const v = a + i * (b - a) / n;
              H.box(s * w - .1, s * w + .1, y, y + h, v - .1, v + .1, 'fblr');
            }
      };
    m.g = G.SOLID;
    m.mat(L.WHITE, [168, 40, 34], F.SHINY);
    H.box(-4.6, 4.6, 1.3, 1.52, -18, 9, 'lr');
    cabin(1.5, 2.75, 4.1, -19.5, 11);
    deck(4.25, 4.7, -21, 14.5);
    rail(4.4, 4.62, -20.8, 14.3);
    cabin(4.4, 2.6, 3.8, -18.5, 3);
    deck(7, 4.5, -20.4, 7.5);
    rail(7.15, 4.42, -20.2, 7.3);
    m.mat(L.WOOD, [150, 92, 60]);
    for (const s of [-1, 1])
      for (const v of [-17, -12.5, -8, -3.5, 1])
        H.box(s * 3.6 - .09, s * 3.6 + .09, 7.15, 9.8, v - .09, v + .09, 'fblr');
    m.g = G.SOLID;
    const rf = (a, b, c, d, y, r, ov) => {
      m.mat(L.TILE, [184, 84, 58]);
      const A = a - ov, B = b + ov, C2 = c - ov, D = d + ov, q = (B - A) / 2, t = y + r;
      H.q([A, y, D], [B, y, D], [0, t, D - q], [0, t, D - q], 0, 0, q, 1);
      H.q([B, y, C2], [A, y, C2], [0, t, C2 + q], [0, t, C2 + q], 0, 0, q, 1);
      H.q([B, y, D], [B, y, C2], [0, t, C2 + q], [0, t, D - q], 0, 0, (D - C2) / 2, 2);
      H.q([A, y, C2], [A, y, D], [0, t, D - q], [0, t, C2 + q], 0, 0, (D - C2) / 2, 2);
      m.mat(L.WOOD, [140, 96, 66]);
      H.under(A, B, y - .03, C2, D, 150);
    };
    rf(-3.8, 3.8, -17.4, 1.4, 9.8, 2, .8);
    led(4.62, 9.82, -18.2, 2.2);
    led(-4.62, 9.82, -18.2, 2.2);
    m.mat(L.WHITE, [255, 206, 120], F.SIGN, 255);
    H.box(-4.6, 4.6, 9.78, 9.86, 2.2, 2.26, 'fbtu');
    m.g = G.DETAIL;
    m.mat(L.LAB0, W, F.SIGN, 235);
    for (const s of [1, -1]) {
      const S = new Frame(m, s * 4.75, -4, s, 0);
      S.front(-4.4, 4.4, 4.55, 6.75 - .1, .06, 0, .5, 1, .75);
    }
    H.front(-3, 3, 7.3, 8.8, 7.42, 0, .5, 1, .75);
    if (lod) return;
    m.mat(L.WHITE, [246, 240, 226]);
    for (let i = 0; i < 7; i++)
      for (const s of [-1, 1]) {
        const v = -15.5 + i * 2.5;
        m.cyl(s * 1.9, 7.15, v, .5, 7.9, .5, 8, true);
        m.cyl(s * 1.9, 4.4, 5 + i * 1.3, .42, 5.15, .42, 8, true);
      }
    for (let i = 0; i < 26; i++)
      for (const s of [-1, 1]) {
        const t = i / 25, v = 7.5 + (22 - 7.5) * t, y = 11.4 - 8.2 * t + Math.sin(t * 3.14) * -1.2;
        m.mat(L.WHITE, [[255, 206, 110], [255, 120, 110], [130, 220, 255]][i % 3], F.SIGN, 255);
        m.cyl(s * 4.2 * (1 - t * .92), y, v, .06, y + .12, .06, 4, false);
      }
    m.mat(L.WHITE, [220, 176, 70], F.SHINY);
    m.tube([[0, 2.6, 21.5], [0, 3.9, 22.8], [0, 5.2, 23], [0, 5.9, 22.2], [0, 5.5, 21.5]], t => .28 - .2 * t, 7);
  },
  [M.ROD](m, R, lod) {
    m.g = G.SOLID;
    m.mat(L.WHITE, [46, 40, 36], F.SHINY);
    m.tube([[0, -.12, -.28], [0, .5, .5], [0, 1.15, 1.25], [0, 1.5, 1.9]], t => .017 - .013 * t, 5);
    m.mat(L.WHITE, [236, 238, 240]);
    m.tube([[0, 1.5, 1.9], [0, -.6, 2.9], [0, -2.25, 3.3]], .0035, 3);
    m.mat(L.WHITE, [226, 60, 40], F.SHINY);
    m.cyl(0, -2.3, 3.3, .05, -2.16, .02, 6, true);
  },
  [M.TRASH](m, R, lod) {
    m.g = G.SOLID;
    m.mat(L.WHITE, [38, 44, 52], F.SHINY);
    m.tube([[-.42, .1, 0], [-.2, .2, .02], [.12, .22, -.02], [.40, .1, 0]], t => .30 * Math.pow(Math.sin(Math.PI * (.08 + t * .84)), .6), lod ? 6 : 9);
    m.mat(L.WHITE, [60, 150, 196], F.SHINY);
    m.tube([[.3, .12, .5], [.62, .14, .42]], .05, 6);
    m.mat(L.WHITE, [226, 222, 206]);
    const H = new Frame(m, -.5, .5, .8, .6);
    H.box(-.18, .18, 0, .14, -.14, .14, 'fblrt');
  },
  [M.BIRD](m, R, lod) { bird(m, 0, lod); },
  [M.BIRDU](m, R, lod) { bird(m, 1, lod); },
  [M.BIRDD](m, R, lod) { bird(m, -1, lod); },
  [M.DOG](m, R, lod) { beast(m, 0, 0, lod); },
  [M.DOG1](m, R, lod) { beast(m, 0, 1, lod); },
  [M.DOG2](m, R, lod) { beast(m, 0, -1, lod); },
  [M.CAT](m, R, lod) { beast(m, 1, 0, lod); },
  [M.CAT1](m, R, lod) { beast(m, 1, 1, lod); },
  [M.CAT2](m, R, lod) { beast(m, 1, -1, lod); },
  [M.FLOWERBED](m, R, lod) {
    // three low clumps, each its own colour, over a skirt of leaves
    const C = [0, .2, 0], E = [.95, .5];
    crown(m, R, { blobs: [[0, .12, 0, .62], [.42, .1, .3, .4], [-.4, .1, -.34, .4]], C, E, ly: L.LEAF3, col: [176, 194, 146], n: lod ? 3 : 5, s: .30 }, lod);
    const T = [W, [255, 226, 120], [255, 176, 126], [255, 255, 255], [255, 206, 214]], o = R.i(5);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + .3, r = i & 1 ? .62 : .34, q = R.r(.28, .38);
      crown(m, R, { blobs: [[Math.cos(a) * r, .24 + q * .35, Math.sin(a) * r, q]], C, E, ly: L.FLOWER, col: T[(o + i) % 5], n: lod ? 2 : 6, s: .27 }, lod);
    }
  }
};
function tableTop(m, H) {
  m.g = G.SOLID;
  m.mat(L.ALU, [206, 210, 214]);
  H.box(-.38, .38, .5, .535, -.38, .38, 'fblrtu', 1);
  m.mat(L.METAL, [150, 154, 158]);
  for (const s of [1, -1]) {
    m.tube([[-.33, 0, .3 * s], [.30, .5, .3 * s]], .012, 5);
    m.tube([[.33, 0, .3 * s], [-.30, .5, .3 * s]], .012, 5);
  }
  m.tube([[-.33, .015, -.3], [-.33, .015, .3]], .012, 5);
  m.tube([[.33, .015, -.3], [.33, .015, .3]], .012, 5);
}
// the low plastic stool of every pavement: splayed legs, a skirt, a hole to carry it by
function stool(m, x, z, col, lod, fl = 0) {
  const S = new Frame(m, x, z, 0, 1), a = .125, b = .16, h = .3;
  m.g = G.SOLID;
  m.mat(L.WHITE, col, fl);
  S.top(-a, a, h, -a, a);
  if (lod) {
    S.box(-.13, .13, .02, h, -.13, .13, 'fblr', .5, 150, 255);
    return;
  }
  m.mat(L.WHITE, col.map(v => v * .35), fl);
  S.top(-.035, .035, h + .001, -.013, .013);
  m.mat(L.WHITE, col, fl);
  const at = (u, y, v) => [u * (a + (b - a) * (1 - y / h)), y, v * (a + (b - a) * (1 - y / h))];
  for (const [c, s] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const P = (u, y, k = 1) => {
      const [p, q, r] = at(u, y, k);
      return [p * c + r * s, q, -p * s + r * c];
    };
    S.q(P(-1, .2), P(1, .2), P(1, h), P(-1, h), 0, 0, 1, 1, 210, 255);
    S.q(P(1, .2, .9), P(-1, .2, .9), P(-1, h, .9), P(1, h, .9), 0, 0, 1, 1, 120, 120);
    for (const [u0, u1] of [[-1, -.62], [.62, 1]]) {
      S.q(P(u0, 0), P(u1, 0), P(u1, .2), P(u0, .2), 0, 0, 1, 1, 150, 210);
      S.q(P(u1, 0, .88), P(u0, 0, .88), P(u0, .2, .9), P(u1, .2, .9), 0, 0, 1, 1, 110, 120);
    }
  }
}
function parasol(m, R, x, z, y, r, col, lod, fl = 0) {
  m.g = G.SOLID;
  m.mat(L.WHITE, [220, 220, 220]);
  m.cyl(x, 0, z, .025, y + .3, .025, 5, false);
  m.mat(L.AWNING, col, fl);
  const n = 8;
  for (const [s, ao] of [[1, 255], [-1, 130]])
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.2832,
        b = (i + 1) / n * 6.2832,
        p = [[x + Math.cos(b) * r, y - .02, z + Math.sin(b) * r], [x + Math.cos(a) * r, y - .02, z + Math.sin(a) * r], [x, y + .42, z]],
        N = nrm([Math.cos((a + b) / 2) * .4 * s, s, Math.sin((a + b) / 2) * .4 * s]);
      tq(m, s > 0 ? p : [p[1], p[0], p[2]], N, [[0, 0], [.25, 0], [.12, .6]], ao);
      if (s > 0)
        m.quad(p[1][0], y - .22, p[1][2], p[0][0], y - .22, p[0][2], ...p[0], ...p[1], 0, 0, .25, .2);
    }
}
// a pigeon: w = 0 standing, 1 wings up, -1 wings down
function bird(m, w, lod) {
  const n = lod ? 5 : 8, y = w ? .10 : .13;
  m.g = G.SOLID;
  m.mat(L.WHITE, [150, 156, 170], F.ATLAS);
  m.tube([[0, y - .01, -.13], [0, y, -.07], [0, y + .015, 0], [0, y + .05, .075], [0, y + .10, .105]], t => [.012, .042, .055, .042, .026][Math.round(t * 4)], n);
  m.mat(L.WHITE, [70, 92, 96], F.SHINY);
  m.tube([[0, y + .085, .098], [0, y + .125, .115], [0, y + .135, .15]], t => [.024, .028, .010][Math.round(t * 2)], n);
  m.mat(L.WHITE, [40, 40, 46]);
  m.tube([[0, y + .132, .148], [0, y + .122, .178]], t => .009 - .006 * t, 4);
  m.mat(L.WHITE, [96, 100, 114], F.ATLAS);
  m.quad(-.03, y, -.1, .03, y, -.1, .05, y - .005, -.23, -.05, y - .005, -.23, 0, 0, 1, 1);
  m.quad(.03, y - .004, -.1, -.03, y - .004, -.1, -.05, y - .009, -.23, .05, y - .009, -.23, 0, 0, 1, 1);
  if (!w) {
    for (const s of [1, -1]) {
      m.tube([[s * .05, y + .03, .04], [s * .058, y + .012, -.05], [s * .03, y + .005, -.17]], t => .022 - .014 * t, 5);
    }
    m.mat(L.WHITE, [206, 92, 80]);
    for (const s of [1, -1])
      m.tube([[s * .02, y - .03, .01], [s * .022, .005, .015], [s * .022, .005, .05]], .005, 4);
  } else
    for (const s of [1, -1]) {
      const a = [s * .03, y + .03, .06],
        b = [s * .03, y + .03, -.07],
        c = [s * .19, y + .03 + w * .12, .03],
        d = [s * .19, y + .03 + w * .12, -.09],
        e = [s * .33, y + .03 + w * .20, -.04];
      for (const q of [0, 1]) {
        const f = (...P) => {
          const Q = q ? P.reverse() : P;
          m.quad(...Q[0], ...Q[1], ...Q[2], ...Q[3], 0, 0, 1, 1);
        };
        f(a, b, d, c);
        f(c, d, e, e);
      }
    }
}
// a street dog or a cat, g = 0 at rest, +-1 mid-stride
function beast(m, cat, g, lod) {
  const n = lod ? 6 : 10,
    k = cat ? .58 : 1,
    P = a => a.map(p => p.map(v => v * k)),
    fur = [206, 200, 190],
    leg = (x, z, h, f, sit) => m.tube(P([[x, h, z], [x * 1.08, h * .52, z + f * .45 + (sit ? .10 : -.015)], [x * 1.08, .035, z + f], [x * 1.08, .03, z + f + .06]]), t => k * [.055, .036, .026, .024][Math.round(t * 3)], lod ? 4 : 6);
  m.g = G.SOLID;
  m.mat(L.WHITE, fur, F.ATLAS);
  const T = (p, r) => m.tube(P(p), t => k * r[Math.round(t * (r.length - 1))], n);
  if (!g) {
    T([[0, .10, -.20], [0, .17, -.17], [0, .30, -.06], [0, .42, .04], [0, .52, .10]], [.09, .135, .125, .10, .075]);
    T([[0, .48, .08], [0, .58, .13], [0, .63, .16]], [.075, .065, .06]);
    for (const s of [1, -1]) {
      m.tube(P([[s * .07, .40, .09], [s * .075, .2, .13], [s * .075, .03, .14], [s * .075, .025, .2]]), t => k * [.05, .034, .027, .024][Math.round(t * 3)], lod ? 4 : 6);
      m.tube(P([[s * .11, .14, -.14], [s * .15, .13, .0], [s * .14, .03, .05], [s * .14, .025, .12]]), t => k * [.08, .062, .03, .026][Math.round(t * 3)], lod ? 4 : 6);
    }
    m.tube(P([[0, .07, -.24], [.10, .03, -.36], [.24, .03, -.36]]), t => k * (cat ? .024 : .028 - .014 * t), 5);
  } else {
    T([[0, .40, -.33], [0, .43, -.26], [0, .43, -.08], [0, .42, .12], [0, .46, .24]], [.05, .10, .105, .12, .085]);
    T([[0, .46, .20], [0, .56, .31], [0, .61, .36]], [.085, .065, .06]);
    for (const s of [1, -1]) {
      leg(s * .07, .20, .40, s * g * .13);
      leg(s * .075, -.25, .40, -s * g * .13);
    }
    m.tube(P(cat ? [[0, .42, -.34], [0, .5, -.5], [0, .66, -.56]] : [[0, .42, -.33], [0, .56, -.44], [0, .66, -.40]]), t => k * (.028 - .014 * t), 5);
  }
  const hy = g ? .63 : .66, hz = g ? .39 : .19, q = cat ? .8 : 1;
  T([[0, hy - .01, hz - .07], [0, hy + .01, hz], [0, hy - .01, hz + .06]], [.06, .085, .06]);
  T(cat ? [[0, hy - .02, hz + .05], [0, hy - .03, hz + .09]] : [[0, hy - .015, hz + .04], [0, hy - .035, hz + .13], [0, hy - .04, hz + .17]], cat ? [.045, .02] : [.05, .036, .022]);
  for (const s of [1, -1])
    m.tube(P(cat ? [[s * .05, hy + .06, hz], [s * .062, hy + .15, hz - .01]] : [[s * .055, hy + .06, hz - .01], [s * .085, hy + .13, hz - .02], [s * .095, hy + .10, hz + .02]]), t => k * (.034 - .028 * t), 5);
  m.mat(L.WHITE, [26, 24, 26], F.SHINY);
  m.tube(P([[0, hy - .03, hz + (cat ? .085 : .165)], [0, hy - .03, hz + (cat ? .10 : .185)]]), k * .014, 5);
  for (const s of [1, -1])
    m.tube(P([[s * .036, hy + .03, hz + .062], [s * .038, hy + .03, hz + .078]]), k * .011, 5);
}
const aboard = (m, i, lod) => {
  const H = new Frame(m, 0, 0, 0, 1), u = i / 4;
  m.g = G.SOLID;
  m.mat(L.STREET, W, F.SIGN, 60);
  for (const s of [1, -1]) {
    const S = new Frame(m, 0, 0, 0, s);
    S.q([-.3, .06, .24], [.3, .06, .24], [.3, .92, .03], [-.3, .92, .03], u + .016, .504, u + .234, .746);
  }
  m.mat(L.WHITE, [70, 52, 40]);
  if (!lod)
    for (const x of [-.32, .32])
      for (const s of [1, -1]) m.tube([[x, 0, .25 * s], [x, .95, .02 * s]], .018, 4);
};
const signpost = (m, i, y, lod) => {
  m.g = G.SOLID;
  m.mat(L.WHITE, [196, 200, 202]);
  m.cyl(0, 0, 0, .035, y + .36, .035, lod ? 4 : 6, true);
  if (!lod) {
    m.mat(L.WHITE, [206, 40, 36]);
    for (let k = 0; k < 3; k++) m.cyl(0, .1 + k * .5, 0, .037, .34 + k * .5, .037, 6, false);
  }
  const H = new Frame(m, 0, 0, 0, 1), u = i / 4;
  m.g = G.CUT;
  m.mat(L.STREET, W, F.SIGN, 45);
  H.front(-.34, .34, y - .34, y + .34, .045, u, .75, u + .25, 1);
  m.g = G.SOLID;
  m.mat(L.WHITE, [150, 154, 158]);
  if (i === 2) H.back(-.31, .31, y - .31, y + .31, .04, 0, 0, 1, 1);
  else {
    const c = m.v(0, y, .04, 0, 0, -1, .5, .5), n = lod ? 10 : 22, P = Array.from({ length: n + 1 }, (_, k) => {
      const a = k / n * 6.28319;
      return m.v(Math.cos(a) * .318, y + Math.sin(a) * .318, .04, 0, 0, -1, .5 + Math.cos(a) * .5, .5 + Math.sin(a) * .5);
    });
    for (let k = 0; k < n; k++) m.tri(c, P[k + 1], P[k]);
  }
};
const FRUIT = [[232, 138, 52], [196, 62, 52], [234, 200, 88], [168, 186, 104], [112, 58, 84], [236, 172, 96]];
PROPS[M.BOARD] = (m, R, lod) => aboard(m, 0, lod);
PROPS[M.BOARD2] = (m, R, lod) => aboard(m, 3, lod);
PROPS[M.SIGNP] = (m, R, lod) => signpost(m, 0, 2.35, lod);
PROPS[M.SIGNS] = (m, R, lod) => signpost(m, 1, 2.35, lod);
PROPS[M.SIGNW] = (m, R, lod) => signpost(m, 2, 2.35, lod);
const heap = (m, R, x, y, z, r, col, lod, fl = 0) => {
  m.mat(L.WOOD, [186, 142, 92]);
  m.cyl(x, y, z, r * .74, y + .13, r, lod ? 6 : 12, true, 3, .4);
  if (!lod) {
    const P = [];
    for (let k = 0; k <= 12; k++) P.push([x + Math.cos(k * .5236) * r, y + .13, z + Math.sin(k * .5236) * r]);
    m.tube(P, .011, 4);
  }
  m.mat(L.WHITE, col, fl);
  if (lod) {
    m.cyl(x, y + .11, z, r * .9, y + .25, r * .25, 7, true);
    return;
  }
  // each colour is its own fruit: orange, rambutan, mango, pomelo, mangosteen, papaya
  const kind = FRUIT.indexOf(col), leaf = (px, py, pz, a, l, c = [70, 122, 44]) => {
    const g = m.g;
    m.g = G.CUT;
    m.mat(L.LEAF1, c, F.LEAF | fl);
    const dx = Math.cos(a) * l, dz = Math.sin(a) * l, V = [[-dz * .5, 0, dx * .5, 0, 0], [dz * .5, 0, -dx * .5, 1, 0], [dx + dz * .5, l * .5, dz - dx * .5, 1, 1], [dx - dz * .5, l * .5, dz + dx * .5, 0, 1]].map(([u, v, w, U, T]) => m.v(px + u, py + v, pz + w, 0, 1, 0, U, T, 240));
    m.tri(V[0], V[1], V[2]);
    m.tri(V[0], V[2], V[3]);
    m.g = g;
  };
  const tone = (k, warm = 0) => m.mat(L.WHITE, [Math.min(255, col[0] * k + warm), Math.min(255, col[1] * k), Math.min(255, col[2] * k)], fl);
  if (kind === 2 || kind === 5) { // long fruit laid side by side
    const lg = kind === 5 ? .17 : .115, w = kind === 5 ? .052 : .042;
    for (const [n, q, h] of kind === 5 ? [[6, .5, .15], [3, .25, .235]] : [[9, .66, .145], [7, .40, .20], [4, .17, .25]])
      for (let k = 0; k < n; k++) {
        const a = k / n * 6.2832 + q * 5, b = a + 1.2 + R.r(-.5, .5), cx = x + Math.cos(a) * q * r, cz = z + Math.sin(a) * q * r, ex = Math.cos(b) * lg / 2, ez = Math.sin(b) * lg / 2;
        tone(.88 + .24 * R.n(), kind === 2 ? R.r(-30, 10) : 0);
        const P = [-1, -.7, -.2, .3, .75, 1].map(t => [cx + ex * t, y + h + .012 * (1 - t * t), cz + ez * t]);
        m.tube(P, t => w * Math.sqrt(Math.max(.02, 1 - (2 * t - 1) ** 2)) * (1.12 - .24 * t), 7);
      }
  } else {
    const big = kind === 3, small = kind === 1 || kind === 4;
    for (const [n, q, h] of big ? [[5, .62, .17], [1, 0, .20], [3, .3, .29]] : small ? [[13, .82, .135], [10, .58, .165], [7, .34, .20], [3, .14, .235]] : [[9, .74, .14], [7, .47, .19], [4, .22, .245], [1, 0, .29]])
      for (let k = 0; k < n; k++) {
        const a = k / n * 6.2832 + q * 5, px = x + Math.cos(a) * q * r, pz = z + Math.sin(a) * q * r, py = y + h + R.n() * .012, f = r * (big ? .34 : small ? .155 : .205);
        tone(.84 + .3 * R.n());
        m.ball(px, py, pz, f, small ? 6 : 8, small ? 4 : 6, big ? 1.08 : .96);
        if (kind === 4) { // green cap of a mangosteen
          m.mat(L.WHITE, [118, 146, 70], fl);
          m.cyl(px, py + f * .82, pz, f * .62, py + f * 1.02, f * .3, 5, true);
        } else if (big ? k % 2 === 0 : R.chance(small ? .3 : .22)) leaf(px, py + f * .85, pz, R.n() * 6.28, f * (big ? 1 : 1.7));
        if (kind === 1 && R.chance(.45)) for (let t = 0; t < 2; t++) leaf(px, py + f * .5, pz, R.n() * 6.28, f * .8, [226, 96, 50]);
      }
  }
  // price card on a stick
  if (R.chance(.7)) {
    const H = new Frame(m, x, z + r * .55, 0, 1);
    m.mat(L.WOOD, [196, 160, 110], fl);
    H.box(-.006, .006, y + .1, y + .42, -.006, .006, 'fblr');
    m.mat(L.WHITE, [250, 246, 226], fl);
    H.box(-.075, .075, y + .38, y + .48, -.004, .004, 'fblrtu');
    m.mat(L.WHITE, [200, 40, 34], fl);
    H.box(-.05, .012, y + .415, y + .45, .004, .006, 'f');
    H.box(.026, .052, y + .415, y + .45, .004, .006, 'f');
  }
};
function stand(m) {
  const H = new Frame(m, 0, 0, 0, 1);
  m.g = G.SOLID;
  m.mat(L.WOOD, [176, 138, 98]);
  for (let i = 0; i < 5; i++) H.box(-1.05, 1.05, .355, .4, -.45 + i * .182, -.45 + i * .182 + .172, 'fblrt', .6);
  H.box(-1.0, 1.0, .29, .355, -.42, -.38, 'fbu', .6);
  H.box(-1.0, 1.0, .29, .355, .38, .42, 'fbu', .6);
  for (const x of [-.95, .95]) for (const z of [-.38, .38]) H.box(x - .035, x + .035, 0, .355, z - .035, z + .035, 'fblr', .6);
}
PROPS[M.FRUITS] = (m, R, lod) => {
  stand(m);
  for (let i = 0; i < 8; i++)
    heap(m, R, -.78 + (i % 4) * .52, .4, i < 4 ? -.2 : .22, .22, FRUIT[(i * 5 + 1) % 6], lod);
  heap(m, R, -.5, 0, .72, .25, FRUIT[3], lod);
  heap(m, R, .15, 0, .74, .25, FRUIT[0], lod);
  parasol(m, R, 0, -.2, 2.3, 1.5, W, lod, F.ATLAS);
  m.mat(L.WHITE, [255, 240, 200], F.SIGN, 255);
  m.cyl(0, 1.9, -.1, .05, 2.04, .08, 6, true);
};
PROPS[M.CAFE] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1);
  m.g = G.SOLID;
  m.mat(L.WOOD, [150, 98, 60]);
  H.box(-.8, .8, .3, 1.0, -.34, .34, 'fblrtu', .6);
  m.mat(L.STREET, W, F.SIGN, 120);
  H.front(-.36, .36, .36, .96, .35, .016, .504, .234, .746);
  wheel(m, -.62, .24, .3, .24, .05, lod);
  wheel(m, .62, .24, .3, .24, .05, lod);
  m.mat(L.WOOD, [120, 76, 46]);
  for (const x of [-.76, .76]) H.box(x - .03, x + .03, 1, 2.1, -.03, .03, 'fblr');
  m.mat(L.AWNING, [150, 96, 60]);
  H.q([-1, 2.0, .7], [1, 2.0, .7], [1, 2.3, -.5], [-1, 2.3, -.5], 0, 0, 2, 1);
  H.q([1, 1.98, .7], [-1, 1.98, .7], [-1, 2.28, -.5], [1, 2.28, -.5], 0, 0, 2, 1, 120, 120);
  if (!lod) {
    for (let i = 0; i < 6; i++) {
      m.mat(L.WHITE, [[60, 34, 20], [236, 226, 206], [190, 40, 36], [220, 160, 60], [40, 90, 60], [110, 60, 30]][i], F.SHINY);
      m.cyl(-.6 + i * .2, 1, -.12, .06, 1.22, .06, 7, true);
    }
    m.mat(L.WHITE, [200, 204, 206], F.SHINY);
    m.cyl(.55, 1, .14, .1, 1.24, .08, 8, true);
  }
  m.mat(L.WHITE, [255, 236, 190], F.SIGN, 255);
  m.cyl(0, 1.78, .1, .05, 1.92, .08, 6, true);
};
PROPS[M.BONSAI] = (m, R, lod) => {
  m.g = G.SOLID;
  m.mat(L.WHITE, [70, 96, 128], F.SHINY);
  m.cyl(0, 0, 0, .24, .5, .36, lod ? 7 : 12, true);
  m.mat(L.WHITE, [226, 226, 214], F.SHINY);
  m.cyl(0, .46, 0, .37, .53, .37, lod ? 7 : 12, false);
  m.mat(L.BARK, [170, 140, 110]);
  m.tube([[0, .4, 0], [.08, .8, .04], [-.06, 1.2, -.02], [.02, 1.5, 0]], t => .06 - .035 * t, 5);
  crown(m, R, {
    blobs: [[.30, 1.28, .12, .30], [-.30, 1.34, -.08, .31], [.04, 1.70, .02, .36], [-.06, 1.36, .30, .29], [.05, 1.40, -.30, .29]],
    C: [0, 1.42, 0],
    E: [.62, .56, .62],
    ly: L.FLOWER,
    col: [255, 236, 240],
    n: 8,
    s: .34
  }, lod);
};
// bottle crate: ribs, two hand holes, bottle necks inside
const crate = (m, x, y, c, lod, fl = 0) => {
  const H = new Frame(m, x, 0, 0, 1), d = c.map(v => v * .55);
  m.g = G.SOLID;
  m.mat(L.WHITE, lod ? c : c.map(v => v * .84), fl);
  H.box(-.24, .24, y, y + .28, -.17, .17, 'fblr', .5, 180, 255);
  if (lod) {
    m.mat(L.WHITE, d, fl);
    H.top(-.24, .24, y + .27, -.17, .17);
    return;
  }
  m.mat(L.WHITE, c, fl);
  for (const [a, b] of [[0, .035], [.12, .15], [.245, .28]]) H.box(-.25, .25, y + a, y + b, -.18, .18, 'fblrtu');
  for (const u of [-.25, -.085, .065, .23]) H.box(u, u + .02, y, y + .28, -.18, .18, 'fblr');
  m.mat(L.WHITE, d, fl);
  H.top(-.23, .23, y + .2805, -.16, .16);
  H.box(-.055, .055, y + .175, y + .225, -.181, .181, 'fb');
  m.mat(L.WHITE, [70, 44, 24], F.SHINY);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) m.cyl(x - .17 + i * .113, y + .24, -.1 + j * .1, .03, y + .30, .014, 6, true);
};
PROPS[M.CRATES] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1);
  m.g = G.SOLID;
  [[-.32, 0, [30, 90, 158]], [-.32, .3, [186, 46, 38]], [.24, 0, [208, 156, 44]], [-.3, .6, [30, 90, 158]]].forEach(([x, y, c]) => crate(m, x, y, c, lod));
};
const FL = F.ATLAS;
PROPS[M.STOOL] = (m, R, lod) => stool(m, 0, 0, W, lod, FL);
PROPS[M.CHAIR] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1);
  m.g = G.SOLID;
  m.mat(L.WHITE, W, FL);
  H.box(-.2, .2, .40, .43, -.2, .2, 'fblrtu');
  for (const [x, z] of [[-.18, -.2], [.18, -.2], [.18, .18], [-.18, .18]]) m.tube([[x * 1.12, 0, z * 1.12], [x, .4, z]], .022, lod ? 4 : 6);
  for (const x of [-.17, .17]) m.tube([[x, .42, -.19], [x, .8, -.25]], .018, lod ? 4 : 6);
  for (const y of [.52, .62, .72]) H.q([-.17, y, -.19 - (y - .42) * .16], [.17, y, -.19 - (y - .42) * .16], [.17, y + .065, -.2 - (y - .42) * .16], [-.17, y + .065, -.2 - (y - .42) * .16], 0, 0, 1, 1);
  for (const y of [.52, .62, .72]) H.q([.17, y, -.2 - (y - .42) * .16], [-.17, y, -.2 - (y - .42) * .16], [-.17, y + .065, -.21 - (y - .42) * .16], [.17, y + .065, -.21 - (y - .42) * .16], 0, 0, 1, 1);
};
PROPS[M.TBL] = m => tableTop(m, new Frame(m, 0, 0, 0, 1));
PROPS[M.CRATE] = (m, R, lod) => crate(m, 0, 0, W, lod, FL);
PROPS[M.TRAI] = (m, R, lod) => {
  m.g = G.SOLID;
  m.mat(L.WHITE, W, FL);
  m.ball(0, .055, 0, .055, lod ? 6 : 10, lod ? 4 : 7);
};
PROPS[M.BASKET] = (m, R, lod) => {
  m.g = G.SOLID;
  heap(m, R, 0, 0, 0, .23, [255, 255, 255], lod, FL);
};
PROPS[M.CONEP] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1), n = lod ? 7 : 14;
  m.g = G.SOLID;
  m.mat(L.WHITE, [44, 44, 46]);
  H.box(-.19, .19, 0, .035, -.19, .19, 'fblrt');
  const r = y => .135 - .105 * (y - .035) / .665;
  for (const [a, b, c] of [[.035, .27, [226, 84, 26]], [.27, .40, [236, 236, 230]], [.40, .52, [226, 84, 26]], [.52, .60, [236, 236, 230]], [.60, .70, [226, 84, 26]]]) {
    m.mat(L.WHITE, c);
    m.cyl(0, a, 0, r(a), b, r(b), n, b > .69);
  }
};
PROPS[M.BALLP] = (m, R, lod) => {
  m.g = G.SOLID;
  m.mat(L.WHITE, [238, 238, 232]);
  m.ball(0, .11, 0, .11, lod ? 7 : 14, lod ? 5 : 9);
  if (lod) return;
  m.mat(L.WHITE, [200, 40, 36]);
  for (const [a, b] of [[0, 0], [1.257, .46], [2.513, -.46], [3.77, .46], [5.027, -.46], [0, 1.57], [0, -1.57]]) {
    const c = Math.cos(b), n = [Math.cos(a) * c, Math.sin(b), Math.sin(a) * c];
    m.ball(n[0] * .078, .11 + n[1] * .078, n[2] * .078, .036, 7, 4);
  }
};
PROPS[M.JUG] = (m, R, lod) => {
  m.g = G.SOLID;
  m.mat(L.WHITE, [70, 132, 190], F.SHINY);
  const n = lod ? 7 : 14;
  m.tube([[0, .005, 0], [0, .02, 0], [0, .11, 0], [0, .12, 0], [0, .135, 0], [0, .23, 0], [0, .245, 0], [0, .33, 0], [0, .39, 0], [0, .42, 0]], t => [.12, .135, .135, .128, .135, .135, .128, .135, .07, .032][Math.round(t * 9)], n);
  m.mat(L.WHITE, [226, 232, 236]);
  m.cyl(0, .41, 0, .036, .46, .034, n, true);
};
PROPS[M.CARTON] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1);
  m.g = G.SOLID;
  m.mat(L.PLASTER, [178, 136, 88]);
  H.box(-.24, .24, 0, .34, -.18, .18, 'fblrt', .5, 190, 255);
  if (lod) return;
  m.mat(L.WHITE, [206, 176, 122], F.SHINY);
  H.top(-.24, .24, .342, -.022, .022);
  H.right(.2415, .24, .342, -.022, .022);
  H.left(-.2415, .24, .342, -.022, .022);
  m.mat(L.WHITE, [116, 74, 40]);
  H.front(-.17, -.03, .07, .10, .1815);
  H.front(-.17, .06, .12, .135, .1815);
  H.front(-.17, .02, .15, .165, .1815);
};
PROPS[M.BAG] = (m, R, lod) => {
  m.g = G.SOLID;
  m.mat(L.WHITE, [34, 36, 40], F.SHINY);
  const n = lod ? 7 : 11, P = [[0, 0, 0], [0, .04, 0], [.01, .13, 0], [.0, .22, .01], [-.01, .3, 0], [0, .345, 0], [.01, .38, 0]];
  m.tube(P, t => [.17, .23, .25, .21, .11, .028, .055][Math.round(t * 6)], n);
};
PROPS[M.CAN] = (m, R, lod) => {
  const n = lod ? 6 : 12;
  m.g = G.SOLID;
  m.mat(L.WHITE, W, FL | F.SHINY);
  m.cyl(0, .008, 0, .033, .108, .033, n, false);
  m.mat(L.WHITE, [196, 200, 204], F.SHINY);
  m.cyl(0, 0, 0, .026, .008, .033, n, false);
  m.cyl(0, .108, 0, .033, .12, .026, n, true);
};
PROPS[M.ICEBOX] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1);
  m.g = G.SOLID;
  m.mat(L.PLASTER, [232, 234, 232]);
  H.box(-.28, .28, 0, .33, -.18, .18, 'fblr', .5, 190, 255);
  H.box(-.30, .30, .33, .40, -.2, .2, 'fblrtu', .5);
  m.mat(L.WHITE, [40, 110, 176]);
  if (!lod) H.box(-.285, .285, .15, .18, -.185, .185, 'fblr');
};
PROPS[M.GAS] = (m, R, lod) => {
  const n = lod ? 7 : 14;
  m.g = G.SOLID;
  m.mat(L.METAL, [120, 134, 150]);
  m.cyl(0, 0, 0, .12, .04, .12, n, false);
  m.tube([[0, .03, 0], [0, .06, 0], [0, .12, 0], [0, .38, 0], [0, .45, 0], [0, .48, 0]], t => [.08, .135, .16, .16, .12, .04][Math.round(t * 5)], n);
  m.cyl(0, .45, 0, .09, .57, .09, n, false);
  m.mat(L.METAL, [196, 160, 70]);
  m.cyl(0, .47, 0, .025, .55, .02, 6, true);
};
PROPS[M.UMBR] = (m, R, lod) => parasol(m, R, 0, 0, 2.35, 1.45, W, lod, FL);
PROPS[M.STAND] = (m, R, lod) => stand(m);
PROPS[M.HYDRANT] = (m, R, lod) => {
  const n = lod ? 7 : 12;
  m.g = G.SOLID;
  m.mat(L.METAL, [186, 34, 28]);
  m.cyl(0, 0, 0, .14, .05, .14, n, true);
  m.cyl(0, .05, 0, .085, .56, .085, n, false);
  m.cyl(0, .56, 0, .11, .60, .11, n, true);
  m.ball(0, .60, 0, .098, n, 6);
  m.cyl(0, .68, 0, .025, .73, .025, 5, true);
  for (const s of [1, -1]) {
    m.tube([[.06 * s, .44, 0], [.16 * s, .44, 0]], .05, n);
    m.mat(L.METAL, [206, 196, 180]);
    m.tube([[.155 * s, .44, 0], [.158 * s, .44, 0], [.19 * s, .44, 0], [.192 * s, .44, 0]], t => t < .1 || t > .9 ? .002 : .056, n);
    m.mat(L.METAL, [186, 34, 28]);
  }
};
PROPS[M.TROUGH] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1);
  m.g = G.SOLID;
  m.mat(L.STONE, [206, 200, 190]);
  H.box(-.55, .55, 0, .34, -.2, .2, 'fblr', .8, 170, 255);
  H.box(-.58, .58, .34, .40, -.23, .23, 'fblr', .8);
  H.top(-.58, .58, .40, .17, .23);
  H.top(-.58, .58, .40, -.23, -.17);
  m.mat(L.DIRT, [120, 96, 74]);
  H.top(-.56, .56, .37, -.18, .18);
  m.g = G.CUT;
  m.mat(L.FLOWER, W, F.LEAF | F.SWAY);
  for (const [z, a] of [[-.08, .16], [.09, -.14]]) m.quad(-.6, .34, z - a, .6, .34, z + a, .6, .86, z + a * 1.4, -.6, .86, z - a * 1.4, 0, 0, 1, 1, 150, 255);
  for (const x of [-.35, .05, .4]) m.quad(x - .1, .34, -.24, x + .1, .34, .24, x + .12, .8, .28, x - .12, .8, -.28, .2, 0, .7, 1, 150, 255);
};
PROPS[M.CABINET] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1);
  m.g = G.SOLID;
  m.mat(L.CEMENT, [196, 192, 184]);
  H.box(-.46, .46, 0, .18, -.26, .26, 'fblrt', .8, 170, 255);
  m.mat(L.METAL, [146, 154, 150]);
  H.box(-.42, .42, .18, 1.36, -.22, .22, 'fblr', .8, 200, 255);
  H.box(-.46, .46, 1.36, 1.42, -.26, .26, 'fblrtu', .8);
  if (lod) return;
  m.g = G.DETAIL;
  m.mat(L.METAL, [92, 98, 96]);
  H.box(-.004, .004, .22, 1.33, .22, .223, 'f');
  for (const x of [-.4, .39]) H.box(x, x + .008, .22, 1.33, .22, .223, 'f');
  for (const x of [-.21, .21]) for (let k = 0; k < 6; k++) H.box(x - .12, x + .12, 1.08 + k * .035, 1.094 + k * .035, .22, .226, 'fut');
  m.mat(L.METAL, [40, 42, 44]);
  H.box(.03, .05, .72, .84, .22, .245, 'flrtu');
  m.mat(L.WHITE, [236, 186, 30]);
  H.q([-.30, .62, .224], [-.12, .62, .224], [-.205, .78, .224], [-.215, .78, .224], 0, 0, 1, 1);
  m.mat(L.WHITE, [26, 26, 28]);
  H.q([-.212, .64, .226], [-.2, .64, .226], [-.196, .70, .226], [-.222, .69, .226], 0, 0, 1, 1);
  H.q([-.222, .69, .226], [-.2, .685, .226], [-.2, .75, .226], [-.214, .75, .226], 0, 0, 1, 1);
};
PROPS[M.BUSSTOP] = (m, R, lod) => {
  const H = new Frame(m, 0, 0, 0, 1);
  m.g = G.SOLID;
  m.mat(L.METAL, [92, 100, 106]);
  for (const x of [-1.7, -.55, .55, 1.7]) m.tube([[x, 0, -.5], [x, 2.3, -.5], [x, 2.42, -.3], [x, 2.5, .8]], .035, lod ? 4 : 7);
  m.mat(L.TIN, [70, 116, 160]);
  H.q([-1.9, 2.5, .95], [1.9, 2.5, .95], [1.9, 2.42, -.7], [-1.9, 2.42, -.7], 0, 0, 2, 1);
  H.q([1.9, 2.47, .95], [-1.9, 2.47, .95], [-1.9, 2.39, -.7], [1.9, 2.39, -.7], 0, 0, 2, 1, 140, 140);
  H.box(-1.9, 1.9, 2.40, 2.56, .95, .98, 'fblrtu', .5);
  m.mat(L.GLASS3, [190, 206, 206]);
  for (const x of [-1.66, .59]) {
    H.front(x, x + 1.07, .45, 2.05, -.5);
    H.back(x, x + 1.07, .45, 2.05, -.51);
  }
  m.mat(L.STREET, W, F.SIGN, 90);
  H.front(-.5, .5, .55, 2.0, -.47, .016, .504, .234, .746);
  m.mat(L.METAL, [170, 176, 180]);
  H.box(-1.5, 1.5, .44, .48, -.3, .08, 'fblrtu', .5);
  for (const x of [-1.3, 0, 1.3]) H.box(x - .03, x + .03, 0, .44, -.16, -.08, 'fblr');
  // round blue plate with a bus on it
  m.mat(L.METAL, [196, 200, 202]);
  m.tube([[2.25, 0, .6], [2.25, 2.7, .6]], .03, 6);
  m.mat(L.WHITE, [28, 84, 170]);
  H.box(1.97, 2.53, 2.1, 2.72, .62, .65, 'fblrtu');
  m.mat(L.WHITE, [240, 242, 240]);
  H.box(2.07, 2.43, 2.28, 2.58, .65, .655, 'f');
  m.mat(L.WHITE, [28, 84, 170]);
  H.box(2.10, 2.40, 2.42, 2.54, .655, .658, 'f');
  m.mat(L.WHITE, [240, 242, 240]);
  for (const x of [2.13, 2.33]) H.box(x, x + .05, 2.22, 2.28, .65, .655, 'f');
};
PROPS[M.LEAVES] = (m, R, lod) => {
  m.g = G.SOLID;
  const C = [[150, 104, 48], [176, 138, 56], [122, 82, 44], [136, 128, 58], [188, 150, 70]];
  for (let i = 0; i < (lod ? 12 : 34); i++) {
    const a = R.n() * 6.283, d = Math.sqrt(R.n()) * 1.5, x = Math.cos(a) * d, z = Math.sin(a) * d, b = R.n() * 6.283, l = R.r(.045, .085), w = l * R.r(.34, .5), c = Math.cos(b), s = Math.sin(b), y = R.r(.006, .03);
    m.mat(L.WHITE, C[i % 5]);
    m.quad(x - c * l, y, z - s * l, x + s * w, .006 + y * .6, z - c * w, x + c * l, y * 1.4, z + s * l, x - s * w, .006, z + c * w);
    m.quad(x - c * l, y, z - s * l, x - s * w, .006, z + c * w, x + c * l, y * 1.4, z + s * l, x + s * w, .006 + y * .6, z - c * w);
  }
};
// the red flag with a gold star, on a slanted pole by the door
PROPS[M.FLAGV] = (m, R, lod) => {
  const y0 = 0, P = t => [0, y0 + t * 1.5, t * 1.05];
  m.g = G.SOLID;
  m.mat(L.WHITE, [206, 206, 200]);
  m.tube([P(0), P(1)], .014, 5);
  m.g = G.DETAIL;
  const a = P(.98), d = [0, -.82, -.574].map(v => v * .72), n = 6, at = (u, v) => [Math.sin(u * 4 + v) * .06 * u - .0, a[1] + d[1] * v - u * .16 - u * u * .1, a[2] + d[2] * v + u * .84];
  for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n, A = at(u0, 1), B = at(u1, 1), C = at(u1, 0), D = at(u0, 0);
    for (const f of [0, 1]) {
      m.mat(L.AWNING, [206, 28, 24]);
      f ? m.quad(...B, ...A, ...D, ...C, 0, 0, .1, 1) : m.quad(...A, ...B, ...C, ...D, 0, 0, .1, 1);
    }
  }
  if (lod) return;
  m.mat(L.WHITE, [250, 206, 40]);
  const S = (k, r) => {
    const t = k * .6283 + 1.5708, u = .5 + Math.cos(t) * r, v = .5 - Math.sin(t) * r * 1.35;
    return at(u, v);
  }, c = at(.5, .5);
  for (const e of [.012, -.012])
    for (let k = 0; k < 10; k += 2) {
      const p = S(k, .2), q = S(k + 1, .078), o = S(k + 9, .078), z = v => [v[0] + e, v[1], v[2]];
      e < 0 ? m.quad(...z(c), ...z(o), ...z(p), ...z(q)) : m.quad(...z(c), ...z(q), ...z(p), ...z(o));
    }
};
// a sheet seen from both sides
const both = (m, ...P) => {
  m.quad(...P[0], ...P[1], ...P[2], ...P[3], 0, 0, 1, 1);
  m.quad(...P[3], ...P[2], ...P[1], ...P[0], 0, 0, 1, 1);
};
// egret in flight: folded neck, trailing legs, broad wings. w = wings up, level, down
const egret = w => (m, R, lod) => {
  const n = lod ? 5 : 8;
  m.g = G.SOLID;
  m.mat(L.WHITE, [248, 248, 246]);
  m.tube([[0, 0, -.30], [0, .01, -.16], [0, .02, .02], [0, .03, .17], [0, .07, .26], [0, .085, .33]], t => [.015, .055, .075, .055, .032, .026][Math.round(t * 5)], n);
  m.mat(L.WHITE, [226, 170, 60]);
  m.tube([[0, .085, .34], [0, .07, .47]], t => .013 - .010 * t, 4);
  m.mat(L.WHITE, [44, 42, 40]);
  for (const s of [1, -1]) m.tube([[s * .02, -.01, -.26], [s * .018, -.02, -.52]], .007, 3);
  m.mat(L.WHITE, [250, 250, 250]);
  for (const s of [1, -1]) {
    const a = [s * .05, .05, .13], b = [s * .05, .04, -.13], c = [s * .30, .05 + w * .17, .17], d = [s * .30, .05 + w * .16, -.13], e = [s * .56, .05 + w * .24, .08], f = [s * .54, .05 + w * .23, -.13], g = [s * .70, .05 + w * .25, -.10];
    both(m, a, b, d, c);
    both(m, c, d, f, e);
    both(m, e, f, g, g);
  }
};
PROPS[M.EGRET0] = egret(1);
PROPS[M.EGRET1] = egret(.12);
PROPS[M.EGRET2] = egret(-.85);
const bfly = t => (m, R, lod) => {
  m.g = G.SOLID;
  m.mat(L.WHITE, [40, 32, 28]);
  m.tube([[0, 0, -.018], [0, 0, .018]], .0028, 4);
  const c = Math.cos(t), y = Math.sin(t);
  for (const s of [1, -1]) {
    const P = (u, z) => [s * u * c, u * y, z];
    // rounded fore and hind wing, dark rim outside, colour inside, a pale spot
    const wing = (O, R, lift) => {
      for (let i = 0; i < R.length - 1; i++) {
        const k = .74, a = R[i], b = R[i + 1], q = (p, t, h) => {
          const v = P(O[0] + (p[0] - O[0]) * t, O[1] + (p[1] - O[1]) * t);
          return [v[0], v[1] + h, v[2]];
        };
        m.mat(L.WHITE, [255, 255, 255], F.ATLAS);
        both(m, q(a, 0, lift), q(a, k, lift), q(b, k, lift), q(b, 0, lift));
        m.mat(L.WHITE, [46, 34, 28]);
        both(m, q(a, k, lift), q(a, 1, lift), q(b, 1, lift), q(b, k, lift));
      }
    };
    wing([.002, .006], [[.004, .012], [.020, .034], [.036, .038], [.041, .028], [.036, .012], [.026, .002], [.004, -.002]], 0);
    wing([.002, -.002], [[.004, .000], [.024, .001], [.031, -.010], [.028, -.024], [.018, -.033], [.008, -.026], [.003, -.010]], -.0008);
  }
};
PROPS[M.BFLY0] = bfly(1.25);
PROPS[M.BFLY1] = bfly(.35);
PROPS[M.BFLY2] = bfly(-.5);
PROPS[M.LEAF] = m => {
  m.g = G.SOLID;
  m.mat(L.WHITE, [255, 255, 255], F.ATLAS);
  const t = [0, .006, .062], b = [0, .010, -.055], l = [-.026, .016, 0], r = [.026, .016, 0], c = [0, .002, 0];
  both(m, c, r, t, l);
  both(m, c, l, b, r);
};
Object.assign(PROPS, KITS, KITS2, KITS3);
export function buildModels() {
  const out = [];
  for (const [set, tr] of [[TREES, 1], [PROPS, 0]])
    for (const k of Object.keys(set))
      for (const lod of [0, 1]) {
        const m = new MB(0, 0, tr ? 1000 : +k === M.CRUISE ? 1200 : +k >= M.TOUR && +k <= M.GHE ? 1500 : 2000, 1024);
        m.sd = 0;
        set[k](m, new Rng(+k * 97 + 11), lod);
        m.orient();
        const o = m.out();
        o.id = +k;
        o.lod = lod;
        o.tree = tr;
        out.push(o);
      }
  return out;
}
