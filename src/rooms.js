// Places you can walk into: a corner grocery, a clothes shop, a showroom and Học's own house.
import { MB, Frame, F, G } from './mesh.js';
import { L } from './layers.js';
import { Rng } from './util.js';
import { SHOP } from './story.js';
const W = [255, 255, 255],
  { sin, cos, PI, min, max, abs } = Math,
  srgb = c => c.map(v => Math.round(255 * min(1, v) ** .4545));
export const Y0 = .18;
export const ROOMS = [
  {
    id: 'tap',
    name: 'Tạp hóa Bến Sông',
    sub: 'Bánh mì, nước mát, đồ nghề',
    at: [38.9, -35.6],
    yaw: 1.0908,
    w: 9.98,
    d: 9,
    D: 20.4,
    fl: 3,
    h: 3.35,
    ids: [127491, 127490],
    col: [246, 226, 168],
    row: 0,
    band: [28, 122, 66],
    sky: 1
  },
  {
    id: 'ao',
    name: 'Thời trang Tơ Tằm',
    sub: 'Áo thun, quần jean',
    at: [16.38, -19.74],
    yaw: 2.6797,
    w: 8.36,
    d: 9.4,
    D: 19.9,
    fl: 3,
    h: 3.35,
    ids: [127497],
    col: [238, 226, 220],
    row: 1,
    band: [122, 32, 78],
    sky: 1.08
  },
  {
    id: 'xe',
    name: 'Xe Phù Sa',
    sub: 'Xe máy, mô tô, xe hơi',
    at: [7.08, 85.7],
    yaw: 1.4447,
    w: 12.85,
    d: 12,
    D: 13,
    fl: 3,
    h: 4.1,
    ids: [130293, 130292],
    col: [222, 228, 232],
    row: 2,
    band: [22, 48, 92],
    sky: 1.15
  },
  {
    id: 'nha',
    name: 'Nhà của bạn',
    sub: 'Ngủ, thay đồ, cất xe',
    at: [41.5, -105.37],
    yaw: 5.9453,
    w: 8.93,
    d: 12,
    D: 19.1,
    fl: 2,
    h: 3.3,
    ids: [127512, 127513],
    col: [206, 226, 214],
    row: 3,
    band: [120, 72, 40],
    sky: .9
  }
];
for (const r of ROOMS) {
  r.s = sin(r.yaw);
  r.c = cos(r.yaw);
  r.P = (u, v) => [r.at[0] + r.c * u + r.s * v, r.at[1] - r.s * u + r.c * v];
  r.uv = (x, z) => {
    const dx = x - r.at[0], dz = z - r.at[1];
    return [dx * r.c - dz * r.s, dx * r.s + dz * r.c];
  };
  r.spot = r.P(0, 2.1);
}
export const roomAt = (x, z, pad = 0) => {
  for (const r of ROOMS) {
    const dx = x - r.at[0], dz = z - r.at[1];
    if (dx * dx + dz * dz > 400) continue;
    const u = dx * r.c - dz * r.s, v = dx * r.s + dz * r.c;
    if (abs(u) < r.w / 2 + pad && v < pad && v > -r.d - pad) return r;
  }
  return null;
};
// the city makes room for them
export function openRooms(city) {
  for (const r of ROOMS) {
    for (const i of r.ids) city.skip.add(i);
    (city.clear ||= []).push([...r.P(0, 1.6), r.w / 2 + .4]);
    const q = [r.P(-r.w / 2, .4), r.P(r.w / 2, .4), r.P(r.w / 2, -r.D), r.P(-r.w / 2, -r.D)];
    city.special.push({
      bb: [min(...q.map(p => p[0])), min(...q.map(p => p[1])), max(...q.map(p => p[0])), max(...q.map(p => p[1]))],
      bare: true,
      fn: (x, z) => {
        const [u, v] = r.uv(x, z);
        return abs(u) < r.w / 2 && v < .4 && v > -r.D;
      }
    });
  }
  city.furn = furniture();
}

const PACK = [
  [214, 40, 38],
  [28, 92, 178],
  [246, 190, 32],
  [240, 238, 230],
  [40, 136, 72],
  [236, 120, 28],
  [126, 56, 140],
  [236, 128, 164],
  [110, 190, 214],
  [92, 58, 38],
  [250, 222, 110],
  [36, 38, 46]
];
const side = (H, u, v, dir) => new Frame(H.m, H.X(u, v), H.Z(u, v), H.rx * dir, H.rz * dir),
  lift = (f, y) => {
    f.y = y;
    return f;
  };
// flat shape with a little thickness, corners given anticlockwise as seen from the front
function slab(S, p, v0, v1) {
  S.q([p[0][0], p[0][1], v1], [p[1][0], p[1][1], v1], [p[2][0], p[2][1], v1], [p[3][0], p[3][1], v1], 0, 0, 1, 1, 225, 255);
  S.q([p[1][0], p[1][1], v0], [p[0][0], p[0][1], v0], [p[3][0], p[3][1], v0], [p[2][0], p[2][1], v0], 0, 0, 1, 1, 190, 225);
  for (let i = 0; i < 4; i++) {
    const a = p[i], b = p[(i + 1) % 4];
    S.q([b[0], b[1], v1], [a[0], a[1], v1], [a[0], a[1], v0], [b[0], b[1], v0], 0, 0, 1, 1, 180, 180);
  }
}
function shirt(S, u, y, v, col, k = 1) {
  const m = S.m, q = (a, b) => [u + a * k, y + b * k];
  m.g = G.DETAIL;
  m.mat(L.WHITE, col);
  slab(S, [q(-.25, 0), q(.25, 0), q(.24, .56), q(-.24, .56)], v, v + .07);
  slab(S, [q(-.24, .56), q(.24, .56), q(.09, .655), q(-.09, .655)], v + .005, v + .065);
  slab(S, [q(-.42, .30), q(-.30, .24), q(-.20, .48), q(-.24, .56)], v + .01, v + .06);
  slab(S, [q(.30, .24), q(.42, .30), q(.24, .56), q(.20, .48)], v + .01, v + .06);
  m.mat(L.WHITE, col.map(c => c * .62));
  slab(S, [q(-.085, .612), q(.085, .612), q(.075, .66), q(-.075, .66)], v + .05, v + .072);
  m.mat(L.WHITE, [186, 190, 194], F.SHINY);
  m.tube([[S.X(u, v + .035), S.y + y + .65 * k, S.Z(u, v + .035)], [S.X(u, v + .035), S.y + y + .74 * k, S.Z(u, v + .035)], [S.X(u + .03, v + .035), S.y + y + .765 * k, S.Z(u + .03, v + .035)]], .006, 4);
}
// rings of ellipses, for a dress form
function form(H, u, v, y, col, leg) {
  const m = H.m,
    ring = (Q, c) => {
      m.mat(L.WHITE, c);
      let pr = null;
      for (const [h, a, b, o = 0] of Q) {
        const row = [];
        for (let i = 0; i <= 16; i++) {
          const t = i / 16 * PI * 2, x = cos(t), z = sin(t), l = Math.hypot(x / a, z / b) || 1;
          row.push(m.v(H.X(u + x * a, v + o + z * b), H.y + y + h, H.Z(u + x * a, v + o + z * b), (H.rx * x / a + H.fx * z / b) / l, 0, (H.rz * x / a + H.fz * z / b) / l, i / 16, h, h < .95 ? 215 : 245));
        }
        if (pr)
          for (let i = 0; i < 16; i++) {
            m.tri(pr[i], row[i], row[i + 1]);
            m.tri(pr[i], row[i + 1], pr[i + 1]);
          }
        pr = row;
      }
    };
  m.g = G.SOLID;
  ring([[.90, .185, .125], [.93, .19, .13], [1.10, .165, .118], [1.26, .185, .130, .012], [1.40, .200, .125, .012], [1.47, .185, .105], [1.52, .10, .075], [1.535, .066, .064]], col);
  ring([[1.53, .060, .060], [1.60, .056, .058], [1.605, .001, .001]], [236, 226, 212]);
  for (const s of [1, -1]) {
    m.mat(L.WHITE, col);
    m.tube([
      [H.X(u + s * .165, v), H.y + y + 1.435, H.Z(u + s * .165, v)],
      [H.X(u + s * .235, v), H.y + y + 1.34, H.Z(u + s * .235, v)],
      [H.X(u + s * .262, v + .01), H.y + y + 1.20, H.Z(u + s * .262, v + .01)]
    ], k => .062 - .008 * k, 9);
    m.mat(L.WHITE, [236, 226, 212]);
    m.tube([
      [H.X(u + s * .260, v + .01), H.y + y + 1.215, H.Z(u + s * .260, v + .01)],
      [H.X(u + s * .275, v + .03), H.y + y + 1.02, H.Z(u + s * .275, v + .03)],
      [H.X(u + s * .268, v + .09), H.y + y + .80, H.Z(u + s * .268, v + .09)]
    ], k => .040 - .010 * k, 8);
    m.mat(L.WHITE, leg);
    m.tube([
      [H.X(u + s * .085, v), H.y + y + .95, H.Z(u + s * .085, v)],
      [H.X(u + s * .10, v), H.y + y + .72, H.Z(u + s * .10, v)],
      [H.X(u + s * .105, v + .01), H.y + y + .46, H.Z(u + s * .105, v + .01)],
      [H.X(u + s * .11, v), H.y + y + .06, H.Z(u + s * .11, v)]
    ], k => .098 - .038 * k, 9);
    m.mat(L.WHITE, [240, 240, 238]);
    H.box(u + s * .11 - .045, u + s * .11 + .045, y, y + .075, v - .09, v + .17, 'fblrt');
  }
  m.mat(L.WHITE, [70, 72, 76], F.SHINY);
  m.cyl(H.X(u, v), H.y + y, H.Z(u, v), .23, H.y + y + .02, .23, 18);
}
// a row of packets on a board
function row(S, u0, u1, y, v0, v1, R, hi = .24) {
  const m = S.m;
  let u = u0 + .02;
  while (u < u1 - .1) {
    const w = R.r(.07, .17), n = 1 + R.i(3), c = R.pick(PACK), h = R.r(.10, hi), can = R.chance(.3);
    for (let k = 0; k < n && u + w < u1; k++) {
      m.g = G.DETAIL;
      m.mat(L.WHITE, c, can ? F.SHINY : 0);
      if (can)
        m.cyl(S.X(u + w / 2, v1 - .07), S.y + y, S.Z(u + w / 2, v1 - .07), min(w, .09) / 2, S.y + y + h, min(w, .09) / 2, 7);
      else {
        S.box(u, u + w, y, y + h, v0 + .04, v1 - R.r(.01, .05), 'flrt');
        if (k === 0 || w > .11) {
          m.mat(L.WHITE, R.chance(.5) ? W : PACK[(R.i(12))]);
          S.front(u + w * .16, u + w * .84, y + h * .34, y + h * .74, v1 - .004);
        }
      }
      u += w + .008;
    }
    u += R.r(.004, .03);
  }
}
function rack(S, u0, u1, ys, v0, v1, R, back = [236, 238, 240]) {
  const m = S.m;
  m.g = G.SOLID;
  m.mat(L.WHITE, [228, 230, 232]);
  for (const u of [u0, u1]) S.box(u - .02, u + .02, 0, ys.at(-1) + .3, v0, v1, 'fblrt');
  m.mat(L.WHITE, back);
  S.front(u0, u1, 0, ys.at(-1) + .3, v0 + .01, 0, 0, 1, 1, 170, 215);
  for (const y of ys) {
    m.mat(L.WHITE, [240, 240, 240]);
    S.box(u0, u1, y - .03, y, v0, v1, 'ftu');
    m.mat(L.WHITE, [240, 186, 40]);
    S.front(u0, u1, y - .035, y + .006, v1 + .004);
    row(S, u0, u1, y, v0, v1, R);
  }
}
const plant = (H, u, v, k = 1) => {
  const m = H.m;
  m.g = G.SOLID;
  m.mat(L.WHITE, [226, 222, 212]);
  m.cyl(H.X(u, v), H.y, H.Z(u, v), .15 * k, H.y + .34 * k, .20 * k, 12);
  m.g = G.DETAIL;
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, r = (.16 + .26 * ((i * 7) % 5) / 5) * k, h = (.62 + .5 * ((i * 3) % 7) / 7) * k;
    m.mat(L.WHITE, [44 + (i % 3) * 16, 112 + (i % 4) * 14, 52]);
    const x = H.X(u, v),
      z = H.Z(u, v),
      t = [x + cos(a) * r * 1.5, H.y + .34 * k + h * .72, z + sin(a) * r * 1.5],
      b = [x, H.y + .30 * k, z],
      n = [-sin(a), cos(a)],
      mid = [x + cos(a) * r * .8, H.y + .34 * k + h * .62, z + sin(a) * r * .8],
      w = .07 * k;
    m.quad(b[0] - n[0] * .01, b[1], b[2] - n[1] * .01, b[0] + n[0] * .01, b[1], b[2] + n[1] * .01, mid[0] + n[0] * w, mid[1], mid[2] + n[1] * w, mid[0] - n[0] * w, mid[1], mid[2] - n[1] * w);
    m.quad(mid[0] - n[0] * w, mid[1], mid[2] - n[1] * w, mid[0] + n[0] * w, mid[1], mid[2] + n[1] * w, t[0], t[1], t[2], t[0], t[1], t[2]);
    m.quad(b[0] + n[0] * .01, b[1], b[2] + n[1] * .01, b[0] - n[0] * .01, b[1], b[2] - n[1] * .01, mid[0] - n[0] * w, mid[1], mid[2] - n[1] * w, mid[0] + n[0] * w, mid[1], mid[2] + n[1] * w);
    m.quad(mid[0] + n[0] * w, mid[1], mid[2] + n[1] * w, mid[0] - n[0] * w, mid[1], mid[2] - n[1] * w, t[0], t[1], t[2], t[0], t[1], t[2]);
  }
};

// walls, floor, ceiling, upper floors, roof and the sign
function shell(m, H, r, S, T) {
  const w = r.w / 2,
    i = w - .15,
    h = r.h + Y0,
    d = r.d,
    g0 = h + 1.25,
    fh = 3.3,
    top = g0 + (r.fl - 1) * fh,
    R = new Rng(r.row * 91 + 7);
  m.part = 0;
  m.sd = r.row * 40;
  m.g = G.SOLID;
  m.mat(L.PLASTER, r.col);
  H.right(w, -.3, top, -r.D, 0, 0, 0, r.D / 3, top / 3, 170, 255);
  H.left(-w, -.3, top, -r.D, 0, 0, 0, r.D / 3, top / 3, 170, 255);
  m.mat(L.FLOORA, r.col, F.LIT);
  H.back(-w, w, -.3, top, -r.D, 0, 0, 2, r.fl, 180, 255);
  m.mat(L.CEMENT, [196, 192, 184]);
  H.top(-w, w, top, -r.D, 0, 0, 0, w, r.D / 2);
  m.mat(L.PLASTER, r.col);
  for (const [a, b, c, e] of [[-w, w, -.14, 0], [-w, w, -r.D, -r.D + .14], [-w, -w + .14, -r.D, 0], [w - .14, w, -r.D, 0]])
    H.box(a, b, top, top + .8, c, e, 'fblrt', .33);
  m.mat(L.METAL, [206, 212, 216], F.SHINY);
  m.cyl(H.X(w - 1.6, -3), top, H.Z(w - 1.6, -3), .55, top + 1.5, .55, 14);
  // front: posts, header, sign, upper floors
  m.mat(L.STONE, r.band);
  for (const [a, b] of [[-w, -w + .32], [w - .32, w]])
    H.box(a, b, -.1, h, -.16, .02, 'flrb', .5, 180, 250);
  m.mat(L.WHITE, r.band);
  H.box(-w, w, h, g0 - .05, -.12, .10, 'ftu', .5, 235, 255);
  m.mat(L.WHITE, [240, 214, 140], F.SIGN, 90);
  H.box(-w, w, h + .02, h + .07, .10, .125, 'ftu');
  H.box(-w, w, g0 - .13, g0 - .08, .10, .125, 'ftu');
  const sw = min(w - .3, 3.35), sh = sw * 2 / 5.12 * .82;
  m.mat(L.ROOM, W, F.SIGN, 130);
  H.front(-sw, sw, h + .60 - sh / 2, h + .60 + sh / 2, .115, 0, 1 - (r.row * 100 + 100) / 512, 1, 1 - r.row * 100 / 512);
  for (let k = 1; k < r.fl; k++) {
    const y = g0 + (k - 1) * fh;
    m.g = G.SOLID;
    m.mat(L.PLASTER, r.col);
    H.front(-w, w, y - .05, y + fh, 0, 0, 0, w / 1.5, 1.1, 215, 255);
    const n = r.w > 11 ? 3 : 2, bw = r.w / n;
    for (let q = 0; q < n; q++) {
      const u = -w + (q + .5) * bw, a = min(1.25, bw * .36);
      m.g = G.DETAIL;
      m.mat(L.WINC, W, F.LIT);
      H.front(u - a, u + a, y + .06, y + 2.55, .03, q, k, q + 1, k + 1);
      m.g = G.SOLID;
      m.mat(L.PLASTER, [250, 248, 242]);
      H.box(u - a - .3, u + a + .3, y - .12, y + .04, 0, 1.0, 'fltru', .33, 190, 235);
      m.mat(L.WHITE, r.row === 3 ? [132, 84, 52] : [52, 56, 62], F.SHINY);
      H.box(u - a - .28, u + a + .28, y + .98, y + 1.03, .90, .96, 'fbtu');
      for (const s of [-1, 1])
        H.box(u + s * (a + .27) - .02, u + s * (a + .27) + .02, y + .98, y + 1.03, 0, .96, 'lrtu');
      m.g = G.DETAIL;
      for (let p = -a - .26; p < a + .3; p += .13)
        H.box(u + p - .009, u + p + .009, y + .04, y + .98, .92, .94, 'flr');
      if (r.row === 3 || q === 1)
        plant(lift(new Frame(m, H.x, H.z, H.fx, H.fz), y + .04), u + a, .55, .62);
    }
    m.g = G.DETAIL;
    m.mat(L.PLASTER, [250, 248, 242]);
    H.box(-w, w, y + fh - .24, y + fh - .06, 0, .12, 'ftu', .33);
  }
  // inside
  m.g = G.SOLID;
  m.mat(L.CERAMIC, r.row === 3 ? [226, 206, 176] : r.row === 1 ? [226, 216, 208] : [232, 234, 234], F.SHINY);
  H.top(-w, w, Y0, -d, .04, 0, 0, r.w / 2.4, d / 2.4, 235);
  m.mat(L.CONCRETE, [186, 182, 176]);
  H.front(-w, w, -.12, Y0, .04, 0, 0, w, .1, 170, 220);
  m.mat(L.WHITE, [246, 246, 242]);
  H.under(-w, w, h, -d, 0, 225);
  const wl = [[238, 240, 232], [246, 236, 236], [226, 232, 238], [244, 236, 214]][r.row];
  m.mat(L.PLASTER, wl);
  H.right(-i, Y0, h, -d, -.05, 0, 0, d / 3, 1, 195, 240);
  H.left(i, Y0, h, -d, -.05, 0, 0, d / 3, 1, 195, 240);
  H.front(-i, i, Y0, h, -d + .02, 0, 0, w / 1.5, 1, 190, 240);
  m.mat(L.WHITE, r.row === 3 ? [122, 78, 50] : r.band);
  m.g = G.DETAIL;
  for (const s of [1, -1])
    H.box(s > 0 ? i - .015 : -i, s > 0 ? i : -i + .015, Y0, Y0 + .11, -d, -.1, 'flr');
  H.box(-i, i, Y0, Y0 + .11, -d + .02, -d + .035, 'f');
  const nl = r.w > 11 ? 3 : 2;
  for (let a = 0; a < nl; a++)
    for (const v of d > 11 ? [-2.2, -6, -9.8] : [-2.4, -6.6]) {
      const u = (a - (nl - 1) / 2) * r.w / nl;
      m.mat(L.WHITE, [255, 250, 238], F.SIGN, 235);
      H.box(u - .09, u + .09, h - .09, h - .04, v - .62, v + .62, 'fblru');
    }
  S(-w, -w + .15, -r.D, -.02);
  S(w - .15, w, -r.D, -.02);
  S(-w, w, -r.D, -d);
  S(-w, -w + .32, -.16, .02);
  S(w - .32, w, -.16, .02);
  T(0, 1.4, 3, 9);
}
// what stands inside. put = furniture you bump into, item = something to use or buy
function tap(m, H, r, put, item) {
  const R = new Rng(5), I = lift(new Frame(m, H.x, H.z, H.fx, H.fz), Y0), i = r.w / 2 - .15;
  let S;
  S = lift(side(H, -i, -5.3, 1), Y0);
  rack(S, -3.1, 2.4, [.12, .55, .98, 1.41, 1.84], .01, .42, R);
  put(-i, -i + .46, -8.6, -2.8, 2.4);
  S = lift(new Frame(m, H.X(-.6, -r.d + .03), H.Z(-.6, -r.d + .03), H.fx, H.fz), Y0);
  rack(S, -3.2, 3.2, [.12, .58, 1.04, 1.5, 1.96], .01, .45, R);
  put(-3.9, 2.7, -r.d, -r.d + .5, 2.4);
  for (const u of [-2.15, .55]) {
    for (const s of [1, -1]) {
      S = lift(side(H, u, -4.9, s), Y0);
      rack(S, -1.75, 1.75, [.12, .5, .88, 1.26], .01, .40, R, [214, 220, 224]);
    }
    put(u - .43, u + .43, -6.7, -3.1, 1.6);
    m.g = G.DETAIL;
    m.mat(L.WHITE, [240, 186, 40]);
    I.box(u - .3, u + .3, 1.62, 1.8, -3.12, -3.10, 'fb');
  }
  // drinks fridges with a lit inside
  S = lift(side(H, i, -6.4, -1), Y0);
  for (let k = 0; k < 3; k++) {
    const a = -1.95 + k * 1.3, c = [[196, 30, 34], [24, 84, 170], [30, 126, 74]][k];
    m.g = G.SOLID;
    m.mat(L.WHITE, c, F.SHINY);
    S.box(a, a + 1.24, 0, 2.15, .01, .66, 'flrt', .5);
    m.g = G.DETAIL;
    m.mat(L.WHITE, [236, 246, 250], F.SIGN, 120);
    S.front(a + .07, a + 1.17, .2, 1.8, .665);
    for (let q = 0; q < 5; q++)
      for (let n = 0; n < 9; n++) {
        const cc = PACK[(q * 3 + n / 3 | 0) % 11 + (k & 1)];
        m.mat(L.WHITE, cc, F.SIGN, 46);
        m.cyl(S.X(a + .13 + n * .12, .69), S.y + .24 + q * .31, S.Z(a + .13 + n * .12, .69), .036, S.y + .24 + q * .31 + .20, .030, 6);
      }
    m.mat(L.WHITE, [226, 230, 234], F.SHINY);
    for (let q = 0; q < 6; q++) S.box(a + .06, a + 1.18, .20 + q * .31, .222 + q * .31, .66, .75, 'ft');
    for (const e of [a + .03, a + 1.17]) S.box(e, e + .05, .14, 1.86, .66, .78, 'flrt');
    S.box(a + .03, a + 1.22, 1.83, 1.88, .66, .78, 'ftu');
    S.box(a + 1.08, a + 1.11, .8, 1.3, .78, .82, 'flrt');
    m.mat(L.WHITE, W, F.SIGN, 200);
    S.front(a + .2, a + 1.04, 1.92, 2.08, .668);
  }
  put(i - .82, i, -8.4, -4.4, 2.4);
  // the counter
  m.g = G.SOLID;
  m.mat(L.WOOD, [176, 126, 82]);
  I.box(2.85, 3.45, 0, .92, -3.5, -1.0, 'fblr', .5, 180, 250);
  m.mat(L.STONE, [236, 232, 224], F.SHINY);
  I.box(2.78, 3.52, .92, .97, -3.56, -.94, 'fblrt', .5);
  put(2.78, 3.52, -3.56, -.94);
  m.g = G.DETAIL;
  m.mat(L.WHITE, [44, 48, 54], F.SHINY);
  I.box(3.0, 3.36, .97, 1.08, -2.5, -2.1, 'fblrt');
  I.box(3.04, 3.08, 1.08, 1.36, -2.52, -2.08, 'fblrt');
  m.mat(L.WHITE, [120, 190, 226], F.SIGN, 130);
  I.left(3.035, 1.12, 1.33, -2.49, -2.11);
  for (let k = 0; k < 4; k++) {
    m.mat(L.WHITE, PACK[(k * 5 + 1) % 12], F.SHINY);
    m.cyl(H.X(3.12, -1.2 - k * .2), Y0 + .97, H.Z(3.12, -1.2 - k * .2), .075, Y0 + 1.16, .07, 10);
    m.mat(L.WHITE, [226, 40, 40]);
    m.cyl(H.X(3.12, -1.2 - k * .2), Y0 + 1.16, H.Z(3.12, -1.2 - k * .2), .078, Y0 + 1.19, .078, 10);
  }
  // bread cart by the door
  m.g = G.SOLID;
  m.mat(L.WHITE, [212, 60, 40]);
  I.box(-4.45, -3.05, .12, .86, -1.75, -1.05, 'fblr');
  m.mat(L.METAL, [214, 218, 222], F.SHINY);
  I.box(-4.5, -3.0, .86, .90, -1.8, -1.0, 'fblrt');
  for (const u of [-4.42, -3.08])
    for (const v of [-1.72, -1.08]) I.box(u - .015, u + .015, .9, 1.5, v - .015, v + .015, 'fblr');
  I.box(-4.5, -3.0, 1.5, 1.54, -1.8, -1.0, 'fblrtu');
  put(-4.5, -3.0, -1.8, -1.0);
  m.g = G.DETAIL;
  for (let k = 0; k < 11; k++) {
    m.mat(L.WHITE, [212 + (k % 3) * 8, 146 + (k % 2) * 12, 72]);
    const u = -4.3 + (k % 6) * .22, y = .95 + (k / 6 | 0) * .085, q = k > 5 ? .1 : 0;
    m.tube([
      [H.X(u + q, -1.66), Y0 + y, H.Z(u + q, -1.66)],
      [H.X(u + q, -1.56), Y0 + y + .01, H.Z(u + q, -1.56)],
      [H.X(u + q, -1.4), Y0 + y + .015, H.Z(u + q, -1.4)],
      [H.X(u + q, -1.24), Y0 + y + .01, H.Z(u + q, -1.24)],
      [H.X(u + q, -1.14), Y0 + y, H.Z(u + q, -1.14)]
    ], t => .055 * Math.sqrt(max(.05, 1 - (2 * t - 1) ** 4)), 7);
  }
  // tool wall and sparklers
  m.g = G.DETAIL;
  m.mat(L.WHITE, [214, 178, 120]);
  I.front(2.75, 3.95, .9, 2.1, -r.d + .05);
  for (let k = 0; k < 9; k++) {
    m.mat(L.WHITE, k % 2 ? [204, 40, 36] : [240, 180, 30]);
    const u = 2.9 + (k % 5) * .22, y = k < 5 ? 1.55 : 1.05;
    I.box(u, u + .05, y, y + .16, -r.d + .05, -r.d + .10, 'flrt');
    m.mat(L.WHITE, [180, 186, 192], F.SHINY);
    I.box(u + .016, u + .034, y + .16, y + .38, -r.d + .06, -r.d + .08, 'flrt');
  }
  item('banhmi', -3.75, 1.0, -1.4);
  item('nuocmia', i - .75, 1.2, -4.95);
  item('caphe', i - .75, 1.2, -6.4);
  item('phaobong', .55, 1.3, -3.2);
  item('donghe', 3.35, 1.5, -r.d + .1);
  return {
    clerk: ['nu3', 4.15, -2.2, -PI / 2, { mask: 0 }],
    hi: ['Vô coi hàng đi con, cần gì nói dì.', 'Nước lạnh trong tủ á, lấy tự nhiên nghen.']
  };
}
function ao(m, H, r, put, item) {
  const I = lift(new Frame(m, H.x, H.z, H.fx, H.fz), Y0),
    i = r.w / 2 - .15,
    T = SHOP.filter(o => o.wear && o.cost && !o.nu),
    J = SHOP.filter(o => o.leg && o.cost);
  T.forEach((o, k) => {
    const L0 = k < 4, v = -2.0 - (k % 4) * 1.55, S = lift(side(H, L0 ? -i : i, v, L0 ? 1 : -1), Y0), c = srgb(o.wear);
    m.g = G.SOLID;
    m.mat(L.WOOD, [206, 166, 122]);
    S.box(-.66, .66, 0, .1, .01, .5, 'flrt');
    S.box(-.66, .66, .78, .82, .01, .5, 'flrtu');
    for (const u of [-.66, .64]) S.box(u, u + .02, .1, .78, .01, .5, 'flr');
    m.mat(L.WHITE, [250, 244, 240]);
    S.front(-.62, .62, 1.12, 2.35, .012, 0, 0, 1, 1);
    for (let q = 0; q < 2; q++)
      for (let n = 0; n < 4; n++) {
        m.g = G.DETAIL;
        m.mat(L.WHITE, c.map(x => x * (n & 1 ? .92 : 1)));
        S.box(-.5 + q * .54, -.04 + q * .54, .12 + n * .07, .185 + n * .07, .08, .46, 'flrt');
        S.box(-.5 + q * .54, -.04 + q * .54, .82 + n * .045, .862 + n * .045, .1, .46, 'flrt');
      }
    shirt(S, 0, 1.42, .05, c, 1.12);
    m.g = G.DETAIL;
    m.mat(L.WHITE, [255, 246, 226], F.SIGN, 150);
    S.box(-.5, .5, 2.42, 2.46, .06, .14, 'flrtu');
    put(L0 ? -i : i - .52, L0 ? -i + .52 : i, v - .68, v + .68, 2.4);
    item(o.id, L0 ? -i + .3 : i - .3, 1.7, v);
  });
  // table of folded jeans
  m.g = G.SOLID;
  m.mat(L.WOOD, [188, 142, 98]);
  I.box(-1.05, 1.05, .70, .76, -5.9, -3.7, 'fblrtu');
  for (const u of [-.98, .92])
    for (const v of [-5.84, -3.82]) I.box(u, u + .06, 0, .7, v, v + .06, 'fblr');
  I.box(-1.0, 1.0, .2, .24, -5.86, -3.74, 'fblrt');
  put(-1.05, 1.05, -5.9, -3.7);
  J.forEach((o, k) => {
    const u = k & 1 ? .5 : -.5, v = k < 2 ? -4.25 : -5.35, c = o.show;
    for (let n = 0; n < 5; n++) {
      m.g = G.DETAIL;
      m.mat(L.WHITE, c.map(x => x * (n & 1 ? .88 : 1)));
      I.box(u - .22, u + .22, .76 + n * .06, .815 + n * .06, v - .26, v + .26, 'fblrt');
      m.mat(L.WHITE, [196, 150, 84]);
      I.box(u + .05, u + .15, .775 + n * .06, .80 + n * .06, v + .26, v + .263, 'f');
    }
    item(o.id, u, 1.05, v);
  });
  form(I, -1.9, -.95, .12, srgb(SHOP.find(o => o.id === 'aohong').wear), [58, 82, 124]);
  form(I, 1.9, -.95, .12, srgb(SHOP.find(o => o.id === 'aoxanh').wear), [40, 42, 50]);
  m.g = G.SOLID;
  for (const u of [-1.9, 1.9]) {
    m.mat(L.WHITE, [250, 248, 244]);
    m.cyl(H.X(u, -.95), Y0, H.Z(u, -.95), .42, Y0 + .12, .42, 24);
    put(u - .3, u + .3, -1.25, -.65, 1.75);
  }
  // fitting room, mirror, till
  m.mat(L.WHITE, [92, 60, 44]);
  I.box(-3.95, -1.55, 2.3, 2.38, -7.75, -7.68, 'fbtu');
  m.mat(L.WHITE, [150, 40, 92]);
  {
    const n = 16, x = t => -3.95 + 2.35 * t;
    for (let k = 0; k < n; k++) {
      const a = -7.72 + (k & 1 ? .05 : -.05), b = -7.72 + (k & 1 ? -.05 : .05);
      I.q([x(k / n), .06, a], [x((k + 1) / n), .06, b], [x((k + 1) / n), 2.3, b], [x(k / n), 2.3, a], 0, 0, 1, 1, 190, 240);
    }
  }
  put(-4.02, -1.55, -r.d, -7.62, 2.4);
  m.mat(L.PLASTER, [246, 236, 236]);
  I.box(-1.62, -1.5, 0, 2.5, -r.d, -7.68, 'flr');
  m.mat(L.WHITE, [196, 150, 84], F.SHINY);
  I.box(-1.2, -.1, .2, 2.2, -r.d + .03, -r.d + .07, 'flrtu');
  m.mat(L.WHITE, [150, 168, 178], F.SHINY | F.SIGN, 34);
  I.front(-1.13, -.17, .27, 2.13, -r.d + .076);
  m.mat(L.WHITE, [246, 240, 236]);
  I.box(.9, 2.9, 0, 1.0, -7.7, -7.1, 'fblr', .5, 190, 250);
  m.mat(L.STONE, [214, 178, 186], F.SHINY);
  I.box(.84, 2.96, 1.0, 1.05, -7.76, -7.04, 'fblrt');
  put(.84, 2.96, -7.76, -7.04);
  item('quayao', 1.9, 1.35, -6.95, 1.6);
  m.g = G.DETAIL;
  for (const [u, c] of [[1.95, [232, 212, 160]], [2.3, [34, 35, 40]], [2.62, [186, 36, 34]]]) {
    m.mat(L.WHITE, c);
    m.cyl(H.X(u, -7.4), Y0 + 1.05, H.Z(u, -7.4), .15, Y0 + 1.07, .14, 14);
    m.cyl(H.X(u, -7.4), Y0 + 1.07, H.Z(u, -7.4), .095, Y0 + 1.17, u < 2 ? .01 : .07, 14);
  }
  m.mat(L.WHITE, [40, 42, 48], F.SHINY);
  I.box(1.3, 1.7, 1.05, 1.34, -7.5, -7.46, 'fblrt');
  plant(I, 3.4, -.9);
  plant(I, 3.55, -8.8, 1.15);
  m.g = G.DETAIL;
  m.mat(L.ROOM, W, F.SIGN, 60);
  I.front(.9, 2.9, 1.55, 2.4, -r.d + .04, .586, .004, 1, .21);
  return { clerk: ['nu1', 1.9, -8.35, 0, {}], hi: ['Dạ mời anh vô lựa áo!', 'Áo mới về nè anh, bận thử đi.'] };
}
function xe(m, H, r, put, item, ride) {
  const I = lift(new Frame(m, H.x, H.z, H.fx, H.fz), Y0), i = r.w / 2 - .15;
  const pad = (u, v, a, b) => {
    m.g = G.SOLID;
    m.mat(L.WHITE, [246, 248, 250], F.SHINY);
    I.box(u - a, u + a, 0, .05, v - b, v + b, 'fblrt');
    m.mat(L.WHITE, [255, 186, 66], F.SIGN, 150);
    m.g = G.DETAIL;
    I.box(u - a, u + a, .012, .03, v + b, v + b + .012, 'f');
    I.box(u - a - .012, u - a, .012, .03, v - b, v + b, 'l');
    I.box(u + a, u + a + .012, .012, .03, v - b, v + b, 'r');
  };
  [['xeso', -5.0, -2.2], ['xega', -5.0, -4.9], ['pkl', -4.9, -7.7]].forEach(([id, u, v]) => {
    pad(u, v, .62, 1.12);
    ride(id, u, v, .28);
    item(id, u, 1.1, v, 1.9);
  });
  [['roadster', -.2, -4.4], ['sport', 4.0, -4.4]].forEach(([id, u, v]) => {
    pad(u, v, 1.25, 2.5);
    ride(id, u, v, 0);
    item(id, u, 1.45, v, 3.0);
  });
  m.g = G.SOLID;
  m.mat(L.WHITE, [30, 58, 104], F.SHINY);
  I.box(-.9, 2.1, 0, 1.02, -10.2, -9.5, 'fblr', .5, 200, 250);
  m.mat(L.STONE, [236, 238, 240], F.SHINY);
  I.box(-.96, 2.16, 1.02, 1.08, -10.26, -9.44, 'fblrt');
  put(-.96, 2.16, -10.26, -9.44);
  m.g = G.DETAIL;
  m.mat(L.WHITE, [30, 32, 38], F.SHINY);
  I.box(0, .56, 1.12, 1.46, -9.96, -9.93, 'fblrt');
  I.box(.24, .32, 1.08, 1.14, -10, -9.9, 'flrt');
  m.mat(L.WHITE, [240, 240, 236]);
  I.box(1.2, 1.6, 1.08, 1.10, -9.9, -9.6, 'flrt');
  m.mat(L.WHITE, [200, 40, 36]);
  I.box(1.24, 1.56, 1.10, 1.115, -9.86, -9.64, 'flrt');
  item('catalog', 1.4, 1.25, -9.6, 1.7);
  // waiting corner, posters, tyres
  m.g = G.SOLID;
  m.mat(L.WHITE, [40, 44, 52]);
  I.box(3.6, 5.7, .12, .44, -11.5, -10.7, 'fblrt');
  I.box(3.6, 5.7, .44, .86, -11.75, -11.45, 'fblrt');
  put(3.6, 5.7, -11.75, -10.7);
  plant(I, 5.8, -9.9, 1.15);
  plant(I, -5.7, -11.3, 1.2);
  m.g = G.DETAIL;
  m.mat(L.ROOM, W, F.SIGN, 80);
  I.front(-3.6, -1.2, 1.35, 2.37, -r.d + .04, .586, .004, 1, .21);
  const tor = (u, y, v, R0) => {
    m.mat(L.WHITE, [30, 30, 34]);
    const Q = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16 * PI * 2;
      Q.push([H.X(u + cos(t) * R0, v), Y0 + y + sin(t) * R0, H.Z(u + cos(t) * R0, v)]);
    }
    m.tube(Q, .085, 7);
    m.mat(L.WHITE, [190, 196, 204], F.SHINY);
    for (let k = 0; k < 5; k++) {
      const t = k * PI * .4 + .3;
      m.tube([[H.X(u, v), Y0 + y, H.Z(u, v)], [H.X(u + cos(t) * R0 * .85, v), Y0 + y + sin(t) * R0 * .85, H.Z(u + cos(t) * R0 * .85, v)]], .028, 5);
    }
  };
  for (let k = 0; k < 3; k++) tor(3.2 + k * .95, 2.1, -r.d + .14, .30);
  m.mat(L.WHITE, [70, 76, 84], F.SHINY);
  I.box(2.7, 5.6, 1.70, 1.74, -r.d + .03, -r.d + .3, 'ftu');
  return {
    clerk: ['nam1', .7, -10.9, 0, { P: { 1: [.86, .87, .88], 2: [.05, .06, .09] } }],
    hi: ['Chào anh, vô coi xe đi anh!', 'Chiếc mui trần này chạy ven sông là số một đó anh.']
  };
}
function nha(m, H, r, put, item) {
  const I = lift(new Frame(m, H.x, H.z, H.fx, H.fz), Y0),
    i = r.w / 2 - .15,
    R = new Rng(11),
    wood = [150, 98, 62],
    dark = [104, 66, 42];
  // folding gate pushed to both sides, oil stain where the bike sleeps
  m.g = G.DETAIL;
  for (const s of [1, -1])
    for (let k = 0; k < 7; k++) {
      m.mat(L.METAL, [70, 118, 108]);
      const u = s * (i - .24 - k * .07);
      I.box(u - .012, u + .012, 0, 2.75, -.13 + (k & 1) * .05, .0, 'fblr');
    }
  m.mat(L.WHITE, [196, 176, 148]);
  I.top(-3.95, -2.45, .004, -3.6, -.9, 0, 0, 1, 1, 235);
  // television on a low cupboard, sofa opposite
  let S = lift(side(H, -i, -6.0, 1), Y0);
  m.g = G.SOLID;
  m.mat(L.WOOD, wood);
  S.box(-1.1, 1.1, .08, .52, .01, .45, 'flrt', .6);
  m.mat(L.WOOD, dark);
  for (const u of [-1.0, 0, .92]) S.box(u, u + .08, 0, .08, .1, .4, 'flr');
  m.g = G.DETAIL;
  for (const u of [-.37, .37]) S.box(u - .004, u + .004, .1, .5, .45, .454, 'f');
  m.mat(L.WHITE, [18, 19, 22], F.SHINY);
  S.box(-.78, .78, .72, 1.64, .10, .15, 'fblrt');
  S.box(-.2, .2, .52, .56, .06, .3, 'flrt');
  S.box(-.03, .03, .54, .74, .1, .14, 'flr');
  m.mat(L.ROOM, W, F.SIGN, 175);
  S.front(-.75, .75, .755, 1.605, .153, 0, .004, .39, .21);
  put(-i, -i + .5, -7.1, -4.9);
  item('tv', -i + .4, 1.2, -6.0, 1.9);
  m.g = G.SOLID;
  m.mat(L.WHITE, [72, 104, 112]);
  I.box(-.25, .60, .14, .44, -7.05, -4.95, 'fblrt');
  I.box(.42, .72, .44, .92, -7.05, -4.95, 'fblrt');
  for (const v of [-7.15, -5.03]) I.box(-.25, .72, .14, .64, v, v + .18, 'fblrt');
  m.g = G.DETAIL;
  m.mat(L.WHITE, [92, 128, 136]);
  for (const v of [-6.95, -6.0]) I.box(-.24, .40, .44, .56, v, v + .92, 'fblrt');
  m.mat(L.WHITE, [236, 172, 60]);
  I.box(.18, .42, .56, .92, -6.8, -6.42, 'fblrt');
  m.mat(L.WHITE, [214, 90, 70]);
  I.box(.18, .42, .56, .90, -5.5, -5.14, 'fblrt');
  put(-.25, .72, -7.15, -4.85);
  m.mat(L.WHITE, [186, 92, 66]);
  I.top(-3.0, .1, .006, -7.3, -4.7, 0, 0, 1, 1, 245);
  m.mat(L.WHITE, [232, 206, 158]);
  I.top(-2.85, -.05, .009, -7.15, -4.85, 0, 0, 1, 1, 245);
  m.mat(L.WHITE, [168, 78, 58]);
  I.top(-2.6, -.3, .012, -6.9, -5.1, 0, 0, 1, 1, 245);
  m.g = G.SOLID;
  m.mat(L.WOOD, wood);
  I.box(-1.95, -1.25, .36, .41, -6.6, -5.4, 'fblrtu', .7);
  for (const u of [-1.9, -1.35])
    for (const v of [-6.54, -5.51]) I.box(u, u + .05, 0, .36, v, v + .05, 'fblr');
  put(-1.95, -1.25, -6.6, -5.4);
  m.g = G.DETAIL;
  m.mat(L.WHITE, [240, 240, 236], F.SHINY);
  m.cyl(H.X(-1.6, -5.9), Y0 + .41, H.Z(-1.6, -5.9), .07, Y0 + .53, .055, 12);
  for (const [a, b] of [[-1.75, -5.7], [-1.42, -5.75], [-1.7, -6.15]])
    m.cyl(H.X(a, b), Y0 + .41, H.Z(a, b), .022, Y0 + .455, .03, 9);
  // kitchen along the right wall
  S = lift(side(H, i, -6.4, -1), Y0);
  m.g = G.SOLID;
  m.mat(L.WHITE, [236, 230, 216]);
  S.box(-1.3, 1.5, .08, .84, .01, .58, 'flrt');
  m.mat(L.STONE, [70, 74, 78], F.SHINY);
  S.box(-1.33, 1.53, .84, .89, .01, .62, 'flrt');
  m.mat(L.WHITE, [214, 226, 222]);
  S.box(-1.3, 1.5, 1.5, 2.15, .01, .34, 'flrtu');
  m.mat(L.CERAMIC, [190, 216, 208], F.SHINY);
  S.front(-1.3, 1.5, .89, 1.5, .012, 0, 0, 2.4, .5);
  m.g = G.DETAIL;
  m.mat(L.WHITE, [120, 90, 66]);
  for (let k = 0; k < 5; k++) {
    const u = -1.3 + k * .56;
    if (k) {
      S.box(u - .003, u + .003, .1, .82, .58, .583, 'f');
      S.box(u - .003, u + .003, 1.52, 2.13, .34, .343, 'f');
    }
    S.box(u + .44, u + .47, .55, .72, .58, .60, 'flrt');
  }
  m.mat(L.WHITE, [26, 28, 32], F.SHINY);
  S.box(.45, 1.15, .89, .93, .1, .5, 'flrt');
  m.mat(L.WHITE, [206, 212, 216], F.SHINY);
  m.cyl(S.X(1.0, .3), Y0 + .93, S.Z(1.0, .3), .10, Y0 + 1.0, .115, 14);
  S.box(-1.0, -.4, .893, .897, .1, .5, 't');
  m.tube([[S.X(-.7, .1), Y0 + .89, S.Z(-.7, .1)], [S.X(-.7, .1), Y0 + 1.15, S.Z(-.7, .1)], [S.X(-.7, .24), Y0 + 1.2, S.Z(-.7, .24)], [S.X(-.7, .28), Y0 + 1.12, S.Z(-.7, .28)]], .014, 6);
  m.mat(L.WHITE, [60, 130, 70]);
  m.cyl(S.X(.1, .2), Y0 + .89, S.Z(.1, .2), .035, Y0 + 1.12, .02, 8);
  put(i - .64, i, -7.8, -4.8);
  m.g = G.SOLID;
  m.mat(L.WHITE, [200, 206, 212], F.SHINY);
  // hollow below, so that something is in there when the door swings open (the door itself: gear.js)
  I.box(i - .72, i - .02, 1.185, 1.78, -8.65, -7.95, 'flrtu', .5, 210, 255);
  I.box(i - .66, i - .02, .04, 1.185, -8.65, -8.61, 'fblr', .5, 210, 255);
  I.box(i - .66, i - .02, .04, 1.185, -7.99, -7.95, 'fblr', .5, 210, 255);
  I.box(i - .70, i - .02, .0, .07, -8.65, -7.95, 'flrt', .5, 210, 255);
  m.mat(L.WHITE, [240, 246, 250], F.SIGN, 70);
  I.box(i - .10, i - .06, .06, 1.18, -8.62, -7.98, 'l');
  m.mat(L.WHITE, [214, 226, 232], F.SHINY);
  for (const y of [.40, .66, .92]) I.box(i - .62, i - .08, y, y + .012, -8.61, -7.99, 'lrtu');
  m.g = G.DETAIL;
  for (const [v, y, c, h, q] of [[-8.5, .412, [90, 160, 70], .12, .06], [-8.32, .412, [226, 90, 50], .09, .055], [-8.12, .412, [240, 200, 70], .10, .06], [-8.48, .672, [246, 246, 240], .10, .075], [-8.25, .672, [58, 104, 170], .13, .07], [-8.08, .672, [200, 60, 60], .16, .035], [-8.45, .932, [246, 230, 190], .09, .08], [-8.2, .932, [120, 180, 90], .12, .06], [-8.4, .07, [76, 150, 66], .20, .10], [-8.15, .07, [240, 140, 50], .16, .09]]) {
    m.mat(L.WHITE, c, F.SHINY);
    m.cyl(H.X(i - .36, v), Y0 + y, H.Z(i - .36, v), q, Y0 + y + h, q * .92, 10);
  }
  m.g = G.DETAIL;
  m.mat(L.WHITE, [90, 96, 102]);
  I.box(i - .723, i - .72, 1.18, 1.19, -8.65, -7.95, 'l');
  m.mat(L.WHITE, [235, 238, 240], F.SHINY);
  for (const [a, b] of [[1.25, 1.5]]) I.box(i - .76, i - .73, a, b, -8.05, -8.02, 'flrb');
  put(i - .74, i, -8.65, -7.92, 2.4);
  item('tulanh', i - .7, 1.2, -8.3, 1.5);
  item('bon', i - .5, 1.05, -7.1, 1.5);
  item('bep', i - .5, 1.05, -5.7, 1.5);
  // table for eating
  m.g = G.SOLID;
  m.mat(L.WOOD, [176, 122, 78]);
  I.box(1.7, 3.1, .70, .75, -3.6, -2.7, 'fblrtu', .7);
  for (const u of [1.76, 2.98])
    for (const v of [-3.54, -2.82]) I.box(u, u + .06, 0, .7, v, v + .06, 'fblr');
  put(1.7, 3.1, -3.6, -2.7);
  for (const [u, v, c] of [[2.0, -2.3, 0], [2.8, -2.3, 1], [2.0, -4.0, 1], [2.8, -4.0, 0]]) {
    m.mat(L.WHITE, c ? [206, 52, 44] : [38, 96, 168], F.SHINY);
    m.cyl(H.X(u, v), Y0, H.Z(u, v), .17, Y0 + .44, .14, 10);
    put(u - .15, u + .15, v - .15, v + .15);
  }
  m.g = G.DETAIL;
  m.mat(L.WHITE, [246, 244, 238], F.SHINY);
  m.cyl(H.X(2.4, -3.15), Y0 + .75, H.Z(2.4, -3.15), .08, Y0 + .83, .16, 14);
  for (const [a, b, c] of [[-.05, .02, [226, 60, 40]], [.05, .04, [240, 180, 40]], [0, -.05, [90, 160, 60]]]) {
    m.mat(L.WHITE, c);
    m.ball(H.X(2.4 + a, -3.15 + b), Y0 + .87, H.Z(2.4 + a, -3.15 + b), .055, 10, 6);
  }
  // screen of wooden slats, then the bed
  m.g = G.SOLID;
  m.mat(L.WOOD, dark);
  I.box(-i, -1.0, 0, .08, -8.55, -8.45, 'fblrt');
  I.box(-i, -1.0, 2.35, 2.45, -8.55, -8.45, 'fblrtu');
  for (let u = -i + .05; u < -.98; u += .155) I.box(u, u + .045, .08, 2.35, -8.53, -8.47, 'fblr', .8);
  put(-i, -1.0, -8.56, -8.44, 2.4);
  m.mat(L.WOOD, wood);
  I.box(-i + .02, -2.35, .10, .34, -11.75, -9.75, 'fblrt', .6);
  I.box(-i + .02, -2.3, .10, 1.05, -11.86, -11.75, 'flrt', .6);
  m.mat(L.WHITE, [248, 246, 240]);
  I.box(-i + .06, -2.4, .34, .54, -11.73, -9.78, 'fblrt');
  m.mat(L.WHITE, [58, 104, 124]);
  I.box(-i + .03, -2.36, .36, .60, -11.0, -9.75, 'fblrt');
  m.mat(L.WHITE, [206, 226, 230]);
  I.box(-i + .03, -2.355, .40, .612, -11.12, -10.92, 'fblrt');
  m.mat(L.WHITE, [252, 250, 246]);
  for (const u of [-3.95, -3.1]) I.box(u, u + .62, .54, .68, -11.65, -11.28, 'fblrt');
  put(-i, -2.33, -11.88, -9.73);
  item('giuong', -2.7, .8, -10.6, 1.6);
  m.mat(L.WOOD, wood);
  I.box(-2.2, -1.75, 0, .5, -11.85, -11.4, 'fblrt', .7);
  put(-2.2, -1.75, -11.85, -11.4);
  m.g = G.DETAIL;
  m.mat(L.WHITE, [255, 214, 140], F.SIGN, 190);
  m.cyl(H.X(-1.98, -11.62), Y0 + .72, H.Z(-1.98, -11.62), .13, Y0 + .92, .08, 14);
  m.mat(L.WHITE, [120, 84, 60]);
  m.cyl(H.X(-1.98, -11.62), Y0 + .5, H.Z(-1.98, -11.62), .05, Y0 + .74, .03, 10);
  // wardrobe, desk with the notebook, family altar
  m.g = G.SOLID;
  m.mat(L.WOOD, [164, 112, 72]);
  I.box(-1.45, .55, 2.14, 2.2, -11.88, -11.27, 'flrtu', .5, 200, 250);
  I.box(-1.45, .55, 0, .06, -11.88, -11.27, 'flrt', .5, 200, 250);
  I.box(-1.45, -1.42, .06, 2.14, -11.88, -11.30, 'flr', .5, 200, 250);
  I.box(.52, .55, .06, 2.14, -11.88, -11.30, 'flr', .5, 200, 250);
  I.box(-1.42, .52, .06, 2.14, -11.88, -11.86, 'f', .5, 170, 210);
  I.box(-.80, -.78, .06, 2.14, -11.86, -11.30, 'lr', .5, 170, 220);
  I.box(-.13, -.11, .06, 2.14, -11.86, -11.30, 'lr', .5, 170, 220);
  I.box(-.79, -.12, .06, 2.14, -11.29, -11.27, 'f', .6);
  for (const [a, b] of [[-1.42, -.80], [-.11, .52]]) I.box(a, b, .62, .65, -11.86, -11.32, 'ft', .5);
  m.g = G.DETAIL;
  for (const [a, b] of [[-1.42, -.80], [-.11, .52]]) {
    m.mat(L.WHITE, [200, 204, 208], F.SHINY);
    I.box(a, b, 1.90, 1.92, -11.60, -11.58, 'fbtu');
    [[214, 202, 178], [44, 46, 52], [70, 130, 180], [190, 50, 50], [240, 240, 238], [92, 140, 84]].forEach((c, k) => {
      const u = a + .08 + k * .095;
      m.mat(L.WHITE, c);
      I.box(u - .022, u + .022, 1.12 + (k % 3) * .05, 1.82, -11.80, -11.38, 'flrt');
      m.mat(L.WHITE, c.map(v => v * .82));
      I.box(u - .026, u + .026, 1.52, 1.80, -11.37, -11.35, 'flrtu');
    });
    for (let k = 0; k < 4; k++) {
      m.mat(L.WHITE, [[58, 82, 124], [38, 38, 44], [134, 164, 196], [150, 116, 78]][k]);
      I.box(a + .06, b - .06, .10 + k * .10, .19 + k * .10, -11.80, -11.38, 'flrt');
    }
    m.mat(L.WHITE, [238, 238, 236]);
    for (const q of [0, 1]) I.box(a + .10 + q * .24, a + .24 + q * .24, .66, .74, -11.75, -11.45, 'flrt');
  }
  m.g = G.DETAIL;
  m.mat(L.WHITE, dark);
  m.mat(L.WHITE, [222, 186, 110], F.SHINY);
  m.mat(L.WHITE, [150, 168, 178], F.SHINY | F.SIGN, 26);
  I.front(-.70, -.20, .25, 2.05, -11.274);
  put(-1.45, .55, -11.9, -11.26, 2.4);
  item('tudo', -.45, 1.3, -11.3, 1.5);
  m.g = G.SOLID;
  m.mat(L.WOOD, [176, 122, 78]);
  I.box(1.5, 3.6, .72, .77, -11.85, -11.2, 'fblrtu', .7);
  for (const u of [1.55, 3.5]) I.box(u, u + .05, 0, .72, -11.8, -11.25, 'fblr', .7);
  put(1.5, 3.6, -11.88, -11.18);
  m.g = G.DETAIL;
  m.mat(L.WHITE, [44, 46, 52], F.SHINY);
  I.box(2.2, 2.75, .77, .79, -11.62, -11.28, 'flrt');
  I.box(2.2, 2.75, .79, 1.14, -11.68, -11.66, 'fblrt');
  m.mat(L.WHITE, [90, 160, 206], F.SIGN, 140);
  I.front(2.23, 2.72, .82, 1.11, -11.655);
  m.mat(L.WHITE, [126, 58, 40]);
  I.box(3.0, 3.3, .77, .80, -11.55, -11.32, 'flrt');
  for (let k = 0; k < 7; k++) {
    m.mat(L.WHITE, R.pick(PACK));
    I.box(1.62 + k * .055, 1.67 + k * .055, .77, .95 + R.r(0, .08), -11.8, -11.62, 'flrt');
  }
  item('sotay', 3.15, .95, -11.4, 1.5);
  item('bantho', i - .35, 1.75, -9.9, 1.7);
  item('sofa', .1, .8, -5.95, 1.35);
  item('ghean', 2.0, .6, -2.3, 1.0);
  item('quat', i - .1, 1.35, -1.2, 1.4);
  S = lift(side(H, i, -9.9, -1), Y0);
  m.g = G.SOLID;
  m.mat(L.WOOD, [140, 60, 40]);
  S.box(-.7, .7, 1.55, 1.61, .01, .42, 'flrtu', .7);
  m.g = G.DETAIL;
  m.mat(L.WHITE, [196, 150, 70], F.SHINY);
  S.box(-.18, .18, 1.70, 2.12, .03, .06, 'flrt');
  m.mat(L.WHITE, [236, 230, 214]);
  S.front(-.14, .14, 1.74, 2.08, .062);
  m.mat(L.WHITE, [206, 160, 60], F.SHINY);
  m.cyl(S.X(0, .26), Y0 + 1.61, S.Z(0, .26), .05, Y0 + 1.70, .07, 12);
  m.mat(L.WHITE, [255, 90, 60], F.SIGN, 220);
  for (const u of [-.42, .42]) m.cyl(S.X(u, .2), Y0 + 1.61, S.Z(u, .2), .03, Y0 + 1.76, .02, 8);
  for (const [u, c] of [[-.26, [226, 60, 50]], [.26, [240, 170, 40]]]) {
    m.mat(L.WHITE, c);
    m.ball(S.X(u, .24), Y0 + 1.67, S.Z(u, .24), .06, 10, 6);
  }
  // ceiling fan, pictures, plants by the gate
  m.mat(L.WHITE, [240, 240, 236]);
  const c0 = [H.X(-1.4, -6), Y0 + r.h - .42, H.Z(-1.4, -6)];
  m.cyl(c0[0], c0[1], c0[2], .09, c0[1] + .14, .07, 12);
  m.cyl(c0[0], c0[1] + .14, c0[2], .015, Y0 + r.h, .015, 6);
  // switch for the fan by the gate; the blades turn, see gear.js
  S = lift(side(H, i, -1.2, -1), Y0);
  m.mat(L.WHITE, [246, 246, 242]);
  S.box(-.05, .05, 1.28, 1.40, .01, .022, 'flrtu');
  m.mat(L.WHITE, [214, 216, 218]);
  S.box(-.015, .015, 1.32, 1.36, .02, .032, 'flrtu');
  S = lift(side(H, i, -2.6, -1), Y0);
  m.mat(L.WHITE, dark);
  S.box(-.95, .95, 1.2, 2.05, .01, .04, 'flrt');
  m.mat(L.ROOM, W);
  S.front(-.9, .9, 1.25, 2.0, .043, .586, .004, 1, .21);
  plant(I, 3.75, -.75, 1.1);
  plant(I, -1.95, -.55, .8);
  return { bike: [-3.2, -2.3], hi: ['Về tới nhà rồi.'] };
}
const FIT = { tap, ao, xe, nha };
function make(r, S, T, put, item, ride) {
  const m = new MB(r.at[0], r.at[1], 100, 16384), H = new Frame(m, r.at[0], r.at[1], r.s, r.c);
  shell(m, H, r, S, T);
  return [m, FIT[r.id](m, H, r, put, item, ride)];
}
// meshes, walls and lamps for the worker
export function roomMarks({ fin, SOL, LT }) {
  return ROOMS.map(r => {
    const [m] = make(r, (a, b, c, d) => {
      const p = r.P((a + b) / 2, (c + d) / 2);
      SOL.push(p[0], p[1], r.s, r.c, (b - a) / 2, (d - c) / 2);
    }, (u, v, y, R) => {
      const p = r.P(u, v);
      LT.push(p[0], y, p[1], 1, .86, .66, R, 1);
    }, () => 0, () => 0, () => 0);
    return fin(m, r.id);
  });
}
// things to bump into, to use and to look at, for the page
let FN = null;
const nop = () => 0;
export function furniture() {
  if (FN) return FN;
  FN = [];
  for (const r of ROOMS) {
    r.items = [];
    r.rides = [];
    const [, o] = make(r, nop, nop, (a, b, c, d, h = 1) => {
      const p = r.P((a + b) / 2, (c + d) / 2);
      FN.push([p[0], p[1], r.s, r.c, (b - a) / 2, (d - c) / 2, h + Y0]);
    }, (id, u, y, v, R = 1.45) => {
      const p = r.P(u, v);
      r.items.push({ id, x: p[0], y: Y0 + y, z: p[1], R });
    }, (id, u, v, a) => {
      const p = r.P(u, v);
      r.rides.push({ id, x: p[0], z: p[1], yaw: r.yaw + a });
    });
    Object.assign(r, o);
  }
  return FN;
}
export const bump = (x, z, r, y = 0) => {
  for (const f of FN || []) {
    if (y > f[6]) continue;
    const dx = x - f[0], dz = z - f[1];
    if (dx * dx + dz * dz > 25) continue;
    if (abs(dx * f[3] - dz * f[2]) < f[4] + r && abs(dx * f[2] + dz * f[3]) < f[5] + r) return true;
  }
  return false;
};
