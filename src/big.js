// The big landmarks of Ninh Kiều beyond the riverfront: malls, university, park, museum, stadium, hotels, lake.
import { MB, Frame, F, G } from './mesh.js';
import { L } from './layers.js';
import { triangulate } from './poly.js';
import { gable, hip } from './house.js';
import { clamp, lerp, hash } from './util.js';
import { POLY, ST, PARK, GUITAR, NECK, BRIDGE } from './sites.js';
const W = [255, 255, 255], RED = [214, 26, 34], CON = [198, 198, 194];
let K; // helpers handed over by landmarks.js: fin, solid, lamp, led, face
const LET = {
  VINCOM: [0, 0],
  SHERATON: [0, 1],
  LOTTE: [0, 2],
  GO: [0, 3],
  CV: [1, 0],
  LHP: [1, 1],
  MT: [1, 2],
  XT: [1, 3],
  NDH: [2, 0],
  TDH: [2, 1],
  DHCT: [2, 2],
  CTU: [2, 3],
  BT: [3, 0],
  CTM: [3, 1],
  SVD: [3, 2],
  RUA: [3, 3],
  HL: [4, 2],
  K2: [4, 3]
};
// raised letters: w = width of the whole 4:1 strip
const text = (H, k, u, y, w, v, col, g = 200, dp = .12) => {
  const m = H.m, [q, r] = LET[k], a = .002, b = .752 - r * .25, c = .998, d = .998 - r * .25;
  m.g = G.CUT;
  m.sd = 0;
  for (let i = 0; i < 3; i++) {
    m.mat(L.TX0 + q, i === 2 ? col : col.map(x => x * .55 | 0), i === 2 ? F.SIGN : 0, i === 2 ? g : 0);
    H.front(u - w / 2, u + w / 2, y, y + w / 4, v + i * dp / 2, a, b, c, d);
  }
  m.g = G.SOLID;
};
const ccw = p => {
  let a = 0;
  const n = p.length;
  for (let i = 0; i < n; i += 2) a += p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1];
  return a;
};
const orient = p => {
  if (ccw(p) > 0) return p.slice();
  const q = [];
  for (let i = p.length - 2; i >= 0; i -= 2) q.push(p[i], p[i + 1]);
  return q;
};
// wall frames of a footprint: one per edge, looking outwards, with half width .w
const edges = (m, p0) => {
  const p = orient(p0), n = p.length, E = [];
  for (let i = 0; i < n; i += 2) {
    const a = [p[i], p[i + 1]], b = [p[(i + 2) % n], p[(i + 3) % n]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < .2) continue;
    const fx = (b[1] - a[1]) / l, fz = -(b[0] - a[0]) / l, H = new Frame(m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, fx, fz);
    H.w = l / 2;
    E.push(H);
  }
  return E;
};
const cap = (m, p0, y, k = .3, up = 1) => {
  const T = triangulate({ o: orient(p0), h: [] }), P = T.P || T[0], I = T.T || T.I || T[1], n = P.length / 2, ix = [];
  for (let i = 0; i < n; i++)
    ix.push(m.v(P[i * 2], y, P[i * 2 + 1], 0, up, 0, P[i * 2] * k % 64, P[i * 2 + 1] * k % 64));
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i],
      b = I[i + 1],
      c = I[i + 2],
      s = (P[b * 2] - P[a * 2]) * (P[c * 2 + 1] - P[a * 2 + 1]) - (P[b * 2 + 1] - P[a * 2 + 1]) * (P[c * 2] - P[a * 2]);
    (s < 0) === (up > 0) ? m.tri(ix[a], ix[b], ix[c]) : m.tri(ix[a], ix[c], ix[b]);
  }
};
const skin = (H, u0, u1, y0, y1, v, ly, col, bay, fl, fg = 0, gl = 0) => {
  H.m.mat(ly, col, fg, gl);
  H.front(u0, u1, y0, y1, v, 0, 0, Math.max(1, Math.round((u1 - u0) / bay)), Math.max(1, Math.round((y1 - y0) / fl)), 205, 255);
};
const poster = (H, u, y, w, h, v, i, g = 170) => {
  const m = H.m;
  m.mat(L.METAL, [60, 60, 66]);
  H.box(u - w / 2 - .15, u + w / 2 + .15, y - .15, y + h + .15, v - .3, v, 'fblrtu');
  m.mat(L.BIG0 + (i >> 1 & 3), W, F.SIGN, g);
  H.front(u - w / 2, u + w / 2, y, y + h, v + .02, .002, (i & 1) / 2 + .002, .998, (i & 1) / 2 + .498);
};
// curved curtain wall about (u,v): angles a0..a1, 0 = straight ahead, + to the right
const drum = (H, u, v, r, y0, y1, a0, a1, n, f) => {
  for (let i = 0; i < n; i++) {
    const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n);
    f([u + Math.sin(a) * r, v + Math.cos(a) * r], [u + Math.sin(b) * r, v + Math.cos(b) * r], i);
  }
};
const arcWall = (H, u, v, r, y0, y1, a0, a1, n, ku, kv) => drum(H, u, v, r, y0, y1, a0, a1, n, (p, q, i) => H.q([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], i * ku, 0, (i + 1) * ku, kv));
const disk = (H, u, v, r, y, h, col, n = 36, ly = L.WHITE, fg = F.SHINY) => {
  const m = H.m, x = H.X(u, v), z = H.Z(u, v), Y = H.y + y;
  m.mat(ly, col, fg);
  m.cyl(x, Y, z, r, Y + h, r, n, true, n / 3, .3);
  const c = m.v(x, Y, z, 0, -1, 0, .5, .5, 160);
  let q = -1;
  for (let i = 0; i <= n; i++) {
    const t = i / n * 6.28319, a = m.v(x + Math.cos(t) * r, Y, z + Math.sin(t) * r, 0, -1, 0, .5, .5, 160);
    if (i) m.tri(c, q, a);
    q = a;
  }
};
const roofBits = (H, u0, u1, v0, v1, y, s = 1) => {
  const m = H.m;
  m.mat(L.METAL, [196, 200, 202]);
  for (let i = 0; i < 9; i++) {
    const u = lerp(u0, u1, hash(i, s, 1)), v = lerp(v0, v1, hash(i, s, 2));
    H.box(u - 1.4, u + 1.4, y, y + 1.7, v - 1, v + 1, 'fblrt', .5);
  }
};
const flag = (H, u, v, h, col, w = .7) => {
  const m = H.m;
  m.mat(L.METAL, [210, 214, 216]);
  m.cyl(H.X(u, v), H.y, H.Z(u, v), .025, H.y + h, .02, 5, false);
  m.mat(L.WHITE, col);
  m.g = G.DETAIL;
  for (const k of [0, 1]) {
    const A = [u + .03, h * .42, v],
      B = [u + w * .75, h * .5, v + .1],
      C = [u + w, h * .86, v - .06],
      D = [u + .03, h, v];
    k ? H.q(B, A, D, C, 0, 0, 1, 1) : H.q(A, B, C, D, 0, 0, 1, 1);
  }
  m.g = G.SOLID;
};
const FC = [[34, 142, 214], [250, 196, 40], [226, 60, 50], [236, 78, 148], [70, 172, 90], [240, 132, 40]];

function xuanKhanh() { // Vincom Plaza Xuân Khánh with the Sheraton tower behind it
  const m = new MB(-1452, 997, 250, 60000),
    E = edges(m, POLY.XK),
    H = new Frame(m, -1472.3, 975.8, -.68, -.7332),
    ST = [166, 152, 138],
    DK = [92, 84, 78],
    h = 23.5;
  m.sd = 3;
  m.g = G.SOLID;
  for (const e of E) {
    const w = e.w;
    m.mat(L.STONE, ST);
    e.front(-w, w, 0, h, 0, 0, 0, w, h / 2, 200, 255);
    const n = Math.max(3, Math.round(w * 2 / 8)), s = w * 2 / n;
    for (let i = 0; i <= n; i++) {
      const u = -w + i * s;
      m.mat(L.STONE, [182, 168, 152]);
      e.box(Math.max(-w, u - .8), Math.min(w, u + .8), 0, h + .5, 0, .75, 'flrt', .33);
      if (i === n) break;
      const a = u + 1.1, b = u + s - 1.1;
      m.mat(L.GLASSDOOR, W, F.LIT | F.SHINY, 225);
      e.front(a, b, .2, 4.8, .06, 0, 0, 2, 1);
      m.mat(L.WHITE, DK, F.SHINY);
      e.box(u + .8, u + s - .8, 4.9, 5.5, 0, 1.3, 'ftulr', .3);
      m.mat(L.FACE1, [150, 168, 180], F.LIT | F.SHINY, 70);
      for (const q of [.24, .5, .76]) {
        const c = lerp(a, b, q);
        e.front(c - .62, c + .62, 7.4, 19.6, .05, 0, 0, .3, 3);
        m.mat(L.STONE, ST);
        e.box(c - .8, c - .62, 7.2, 19.8, 0, .3, 'flr');
        e.box(c + .62, c + .8, 7.2, 19.8, 0, .3, 'flr');
        m.mat(L.FACE1, [150, 168, 180], F.LIT | F.SHINY, 70);
      }
    }
    m.mat(L.STONE, [196, 184, 168]);
    e.box(-w, w, h - 1.6, h - 1.1, 0, .95, 'ftulr', .33);
    e.box(-w, w, h, h + .9, -.4, .9, 'fbtulr', .33);
    K.led(m, [255, 214, 150], 210);
    e.box(-w, w, h - 1.12, h - 1.04, .95, .99, 'f');
    m.sd = 3;
  }
  m.mat(L.CEMENT, [178, 174, 168]);
  cap(m, POLY.XK, h + .2);
  // centre piece facing 30/4 street: dark frame, giant screen, red letters
  m.mat(L.STONE, [140, 126, 114]);
  H.box(-15, 15, 5.4, 27, .2, 2.6, 'flrtub', .33);
  m.mat(L.WHITE, [34, 34, 38], F.SHINY);
  H.box(-12, 12, 8, 21.5, 2.6, 2.9, 'flrtu');
  poster(H, 0, 8.7, 22, 11.9, 3.05, 1, 235);
  // the lit hall seen through the front doors
  for (const [y0, y1, c, e] of [[.2, 1.5, [226, 206, 176], 70], [1.5, 3.9, [250, 238, 214], 95], [3.9, 5.2, [255, 246, 226], 130]]) {
    K.led(m, c, e);
    H.front(-14, 14, y0, y1, .82);
  }
  [[-11.6, [150, 26, 34]], [-7.4, [24, 60, 120]], [-3.6, [28, 28, 34]], [3.6, [186, 24, 36]], [7.4, [20, 96, 86]], [11.6, [36, 30, 40]]].forEach(([u, c]) => {
    K.led(m, c, 120);
    H.front(u - 1.6, u + 1.6, 3.0, 3.5, .84);
    K.led(m, [255, 250, 240], 170);
    H.front(u - .9, u + .9, 3.18, 3.32, .85);
    K.led(m, [c[0] * .5 + 90, c[1] * .5 + 84, c[2] * .5 + 80], 60);
    H.front(u - 1.5, u + 1.5, .9, 2.9, .84);
  });
  m.sd = 3;
  m.mat(L.WHITE, [58, 60, 66], F.SHINY);
  for (let u = -14; u <= 14; u += 2) H.box(u - .05, u + .05, .2, 5.2, .84, 1.0, 'flr');
  for (const y of [.2, 2.7, 5.1]) H.box(-14, 14, y, y + .08, .84, 1.0, 'ftu');
  m.mat(L.WHITE, [206, 210, 216], F.SHINY);
  for (let u = -13; u <= 13; u += 2) for (const s of [-.12, .12]) H.box(u + s - .02, u + s + .02, 1.0, 1.9, 1.02, 1.06, 'flr');
  m.mat(L.WHITE, [40, 40, 44], F.SHINY);
  H.box(-15, 15, 5.2, 5.9, .3, 4.6, 'flrtu');
  text(H, 'VINCOM', 0, 21.6, 21, 2.75, RED, 255, .4);
  for (const [u, i] of [[-32, 4], [-46, 7], [30, 2], [45, 5]]) { poster(H, u, 7.6, 9, 11.4, 1, i, 210); }
  for (const u of [-9, 0, 9]) {
    K.led(m, [255, 236, 200]);
    H.box(u - .8, u + .8, 5.1, 5.18, 2, 3.4, 'u');
  }
  m.sd = 3;
  for (const u of [-42, -21, 0, 21, 42]) K.lamp(H.X(u, 4), 3.5, H.Z(u, 4), 14, [1, .84, .6]);
  K.lamp(H.X(0, 6), 15, H.Z(0, 6), 20, [1, .5, .5]);
  // glass corner towards Trần Văn Hoài
  m.mat(L.FACE1, [190, 210, 220], F.LIT | F.SHINY, 170);
  arcWall(H, 49, -7, 11, 5.4, 25.5, -.6, 2.4, 22, .5, 5);
  m.mat(L.GLASSDOOR, W, F.LIT | F.SHINY, 235);
  arcWall(H, 49, -7, 10.6, .1, 5.4, -.6, 2.4, 16, .45, 1);
  disk(H, 49, -7, 11.5, 25.5, .7, [60, 58, 60]);
  disk(H, 49, -7, 11.4, 5.2, .5, [60, 58, 60]);
  K.led(m, [255, 220, 160]);
  for (let i = 0; i < 12; i++) {
    const a = -.6 + i * .27, u = 49 + Math.sin(a) * 11.08, v = -7 + Math.cos(a) * 11.08;
    H.box(u - .06, u + .06, 5.8, 25.3, v - .06, v + .06, 'fblr');
  }
  m.sd = 3;
  // the tower: two slabs, warm stone ribs, crown with letters
  const cu = 38,
    cv = -29.5,
    C = [222, 210, 190],
    win = (u0, u1, v0, v1, y0, y1) => {
      m.mat(L.FACE2, C, F.LIT, 120);
      const nf = Math.round((y1 - y0) / 3.6);
      H.front(u0, u1, y0, y1, v1, 0, 0, Math.round((u1 - u0) / 3.6), nf);
      H.back(u0, u1, y0, y1, v0, 0, 0, Math.round((u1 - u0) / 3.6), nf);
      H.right(u1, y0, y1, v0, v1, 0, 0, Math.round((v1 - v0) / 3.6), nf);
      H.left(u0, y0, y1, v0, v1, 0, 0, Math.round((v1 - v0) / 3.6), nf);
      m.mat(L.CEMENT, [170, 164, 156]);
      H.top(u0, u1, y1, v0, v1, 0, 0, 5, 5);
      m.mat(L.STONE, [238, 228, 210]);
      for (const u of [u0, u1])
        for (const v of [v0, v1]) H.box(u - .7, u + .7, y0, y1 + 1.6, v - .7, v + .7, 'fblrt', .2);
      H.box(u0 - .4, u1 + .4, y1, y1 + 1.6, v1, v1 + .4, 'fbtulr', .2);
      H.box(u0 - .4, u1 + .4, y1, y1 + 1.6, v0 - .4, v0, 'fbtulr', .2);
      H.box(u1, u1 + .4, y1, y1 + 1.6, v0, v1, 'lrtu', .2);
      H.box(u0 - .4, u0, y1, y1 + 1.6, v0, v1, 'lrtu', .2);
      K.led(m, [255, 206, 130], 255);
      for (const u of [u0, u1])
        for (const v of [v0, v1]) {
          const s = u > cu ? 1 : -1, t = v > cv ? 1 : -1;
          H.box(u + s * .72 - .05, u + s * .72 + .05, y0 + 2, y1 + 1.5, v + t * .4 - .12, v + t * .4 + .12, 'fblr');
          H.box(u + s * .4 - .12, u + s * .4 + .12, y0 + 2, y1 + 1.5, v + t * .72 - .05, v + t * .72 + .05, 'fblr');
        }
      m.sd = 3;
    };
  win(cu - 9.5, cu + 9.5, cv - 17, cv + 17, h, 34);
  win(cu - 8.6, cu + 8.6, cv - 15.5, cv + 6, 34, 114);
  win(cu - 7.2, cu + 9.4, cv + 6, cv + 15, 34, 102);
  win(cu - 7, cu + 7, cv - 13, cv + 2, 114, 126);
  for (const [f, r] of [[1, 0], [-1, 0]]) {
    const T = H.sub(cu, f > 0 ? cv + 2 : cv - 13, 0, f);
    text(T, 'SHERATON', 0, 122.4, 13, .8, [255, 252, 240], 255, .3);
  }
  for (const s of [1, -1]) {
    const T = new Frame(m, H.X(cu + s * 7, cv - 5.5), H.Z(cu + s * 7, cv - 5.5), H.rx * s, H.rz * s);
    text(T, 'SHERATON', 0, 122.4, 13, .8, [255, 252, 240], 255, .3);
  }
  m.mat(L.METAL, [200, 200, 204]);
  m.cyl(H.X(cu, cv - 5), 126, H.Z(cu, cv - 5), .25, 138, .06, 6, false);
  K.led(m, [255, 40, 30]);
  m.ball(H.X(cu, cv - 5), 138, H.Z(cu, cv - 5), .35, 8, 5);
  m.sd = 3;
  // hotel door on the side street
  {
    const S = E.reduce((a, e) => e.fx * H.rx + e.fz * H.rz > a.fx * H.rx + a.fz * H.rz ? e : a, E[0]);
    m.mat(L.STONE, [226, 212, 188]);
    S.box(-7, -5.4, 0, 10, 0, 2.4, 'fblrt', .33);
    S.box(5.4, 7, 0, 10, 0, 2.4, 'fblrt', .33);
    S.box(-7, 7, 10, 11.6, 0, 2.4, 'fblrtu', .33);
    m.mat(L.GLASSDOOR, [255, 236, 200], F.LIT | F.SHINY, 255);
    S.front(-5.4, 5.4, .1, 9.9, .9, 0, 0, 3, 2);
    m.mat(L.WHITE, [60, 48, 40], F.SHINY);
    S.box(-8.5, 8.5, 5.2, 5.8, .9, 6.5, 'fblrtu');
    for (const u of [-7.4, 7.4]) m.cyl(S.X(u, 5.6), 0, S.Z(u, 5.6), .35, 5.2, .3, 12, false);
    text(S, 'SHERATON', 0, 5.85, 8, 6.1, [255, 240, 210], 255);
    K.lamp(S.X(0, 4), 4, S.Z(0, 4), 14, [1, .82, .54]);
    m.sd = 3;
  }
  roofBits(H, -50, 22, -50, -8, h + .3, 4);
  return K.fin(m, 'vincomxk', 0);
}
function hungVuong() { // Vincom Plaza Hùng Vương: round glass corner on the roundabout
  const m = new MB(-945, -1335, 350, 30000), h = 27, WH = [228, 230, 230];
  m.sd = 5;
  m.g = G.SOLID;
  const E = edges(m, POLY.HV);
  let k = 0;
  for (const e of E) {
    const w = e.w, long = w > 11;
    m.mat(L.WHITE, WH);
    e.front(-w, w, 0, h, 0, 0, 0, 1, 1, 215, 255);
    if (!long) continue;
    m.mat(L.GLASSDOOR, W, F.LIT | F.SHINY, 235);
    e.front(-w + 1, w - 1, .15, 5, .05, 0, 0, Math.round(w / 2), 1);
    m.mat(L.WHITE, [70, 74, 80], F.SHINY);
    e.box(-w, w, 5.1, 5.8, 0, 1.6, 'ftulr');
    const n = Math.max(2, Math.round(w / 6.5)), s = w * 2 / n;
    for (let i = 0; i < n; i++) {
      const u = -w + (i + .5) * s;
      if (i % 2) {
        m.mat(L.FACE1, [150, 172, 186], F.LIT | F.SHINY, 150);
        e.front(u - s * .4, u + s * .4, 7, h - 2, .06, 0, 0, 1.2, 4.5);
      } else poster(e, u, 7.2, Math.min(s * .84, 10), h - 10, .4, k++, 215);
      m.mat(L.WHITE, [246, 246, 246]);
      e.box(-w + i * s - .5, -w + i * s + .5, 5.8, h + .8, 0, .8, 'flrt');
    }
    m.mat(L.WHITE, [246, 246, 246]);
    e.box(-w, w, h, h + 1.1, -.4, .9, 'fbtulr');
    K.led(m, [255, 60, 70], 230);
    e.box(-w, w, h - .3, h - .16, .9, .95, 'f');
    m.sd = 5;
    for (let u = -w + 6; u < w; u += 13) K.lamp(e.X(u, 4), 3.4, e.Z(u, 4), 13, [1, .86, .64]);
  }
  m.mat(L.CEMENT, [182, 180, 176]);
  cap(m, POLY.HV, h + .3);
  const H = new Frame(m, -927, -1325, .98, .05), r = 16.6;
  m.mat(L.FACE1, [176, 206, 226], F.LIT | F.SHINY, 190);
  arcWall(H, 0, 0, r, 6, 30.5, -1.75, 1.75, 34, .52, 6);
  m.mat(L.GLASSDOOR, W, F.LIT | F.SHINY, 245);
  arcWall(H, 0, 0, r - .5, .1, 5.4, -1.75, 1.75, 20, .6, 1);
  disk(H, 0, 0, r + 1.4, 5.4, .7, [235, 236, 238], 48);
  disk(H, 0, 0, r + .5, 30.5, 1.2, [240, 240, 242], 48);
  for (let i = 0; i <= 26; i++) {
    const a = lerp(-1.7, 1.7, i / 26), S = Math.sin(a), C = Math.cos(a), len = 8 + hash(i, 3) * 15;
    K.led(m, i % 3 ? [90, 170, 255] : [200, 230, 255], 255, 1);
    const u = S * (r + .06), v = C * (r + .06);
    H.box(u - .05, u + .05, 30.2 - len, 30.2, v - .05, v + .05, 'fblr');
  }
  m.sd = 5;
  {
    const T = H.sub(0, r * .98, 0);
    m.mat(L.METAL, [120, 122, 126]);
    for (const u of [-8, 0, 8]) T.box(u - .1, u + .1, 31.5, 33, -.3, -.1, 'fblr');
    text(T, 'VINCOM', 0, 31.1, 24, .5, RED, 255, .4);
  }
  for (const a of [-1, 0, 1])
    K.lamp(H.X(Math.sin(a) * 20, Math.cos(a) * 20), 4, H.Z(Math.sin(a) * 20, Math.cos(a) * 20), 15, [1, .86, .66]);
  K.lamp(H.X(0, 20), 18, H.Z(0, 20), 22, [.5, .7, 1]);
  roofBits(new Frame(m, -950, -1338, .7, -.7), -18, 14, -14, 12, h + .4, 9);
  return K.fin(m, 'vincomhv', 3200);
}
function lotte() {
  const m = new MB(-2300, -1012, 350, 30000), h = 15, C = [234, 182, 112];
  m.sd = 7;
  m.g = G.SOLID;
  let k = 2;
  for (const e of edges(m, POLY.LM)) {
    const w = e.w;
    m.mat(L.PLASTER, C);
    e.front(-w, w, 0, h, 0, 0, 0, w / 2, 5, 205, 255);
    m.mat(L.PLASTER, [250, 236, 206]);
    e.box(-w, w, h - 1.6, h + .6, -.4, .5, 'fbtulr', .3);
    e.box(-w, w, 5.4, 6.2, 0, .5, 'ftulr', .3);
    m.mat(L.STONE, [176, 120, 84]);
    e.box(-w, w, 0, 1.1, 0, .25, 'ftlr', .4);
    const n = Math.round(w / 5), s = w * 2 / n;
    for (let i = 0; i < n; i++) {
      const u = -w + (i + .5) * s;
      if (i % 3 === 1) {
        m.mat(L.FACE1, [160, 190, 200], F.LIT | F.SHINY, 150);
        e.front(u - s * .34, u + s * .34, 1.2, 13, .08, 0, 0, 1, 3);
      } else {
        m.mat(L.GLASSDOOR, W, F.LIT | F.SHINY, 215);
        e.front(u - s * .4, u + s * .4, 1.1, 4.9, .08, 0, 0, 2, 1);
        poster(e, u, 7, s * .66, 5.6, .35, k++, 200);
      }
    }
  }
  m.mat(L.CEMENT, [190, 184, 176]);
  cap(m, POLY.LM, h + .1);
  const H = new Frame(m, -2316, -976, -.17, .985), r = 13.5;
  H.x = -2313;
  H.z = -972;
  m.mat(L.WHITE, [246, 244, 238]);
  arcWall(H, 0, 0, r, 5.2, 19, -2.2, 2.2, 40, 1, 1);
  m.mat(L.GLASSDOOR, W, F.LIT | F.SHINY, 245);
  arcWall(H, 0, 0, r - .4, .1, 5.2, -2.2, 2.2, 20, .7, 1);
  disk(H, 0, 0, r + 1.6, 5, .6, [198, 40, 36], 44);
  disk(H, 0, 0, r + .4, 19, .8, [230, 226, 214], 44);
  m.mat(L.WHITE, [150, 160, 170], F.SHINY);
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * 6.283;
    m.cyl(H.X(Math.sin(a) * 10.4, Math.cos(a) * 10.4), 19.8, H.Z(Math.sin(a) * 10.4, Math.cos(a) * 10.4), .28, 24.4, .28, 8, false);
  }
  disk(H, 0, 0, 15.4, 24.4, 1.1, [206, 212, 218], 48);
  disk(H, 0, 0, 7, 19.8, 3.4, [180, 190, 198], 30);
  K.led(m, [255, 226, 170], 255);
  m.cyl(H.X(0, 0), 24.2, H.Z(0, 0), 12, 24.38, 14, 40, false);
  m.sd = 7;
  // red screen and letters bent round the drum
  const bend = (y0, y1, a0, a1, rr, uv, n = 26) => drum(H, 0, 0, rr, 0, 0, a0, a1, n, (p, q, i) => H.q([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], lerp(uv[0], uv[2], i / n), uv[1], lerp(uv[0], uv[2], (i + 1) / n), uv[3]));
  m.mat(L.BIG0 + 2, W, F.SIGN, 225);
  bend(6, 13, -.95, .95, r + .12, [.002, .502, .998, .998]);
  m.g = G.CUT;
  for (const [d, g] of [[.16, 0], [.3, 1]]) {
    m.mat(L.TX0, g ? RED : [110, 14, 18], g ? F.SIGN : 0, g ? 255 : 0);
    bend(13, 18.4, -.8, .8, r + d, [.002, .252, .998, .498]);
  }
  m.g = G.SOLID;
  for (const a of [-1.2, -.4, .4, 1.2])
    K.lamp(H.X(Math.sin(a) * 17, Math.cos(a) * 17), 4, H.Z(Math.sin(a) * 17, Math.cos(a) * 17), 14, [1, .84, .6]);
  {
    const e = new Frame(m, -2333, -987, -.745, .667);
    for (const u of [-16, 0, 14]) K.lamp(e.X(u, 5), 3.6, e.Z(u, 5), 14, [1, .84, .6]);
  }
  return K.fin(m, 'lotte', 3000);
}
// GO! Cần Thơ: leaning glass front under a curved red roof, white panel walls with very large outlined letters,
// plant on the roof, car park with painted bays, motorbike sheds. After public photographs; sizes are by eye.
function go() {
  const m = new MB(-350, 2118, 200, 90000), h = 11.5, WT = [240, 241, 240], GR = [150, 154, 158];
  m.sd = 0;
  m.g = G.SOLID;
  const H = new Frame(m, -302.5, 2121, .955, -.296), w = 21, v0 = 1;
  const card = (S, k, u, y, q, v) => { // printed price card in a red frame
    m.mat(L.WHITE, RED); S.box(u - q / 2 - .12, u + q / 2 + .12, y - .12, y + q * 2 + .12, v, v + .08, 'flrtu');
    const c = k % 4, r = k >> 2; m.mat(L.GOP0, W, F.SIGN, 60); S.front(u - q / 2, u + q / 2, y, y + q * 2, v + .09, c / 4 + .002, 1 - (r + 1) / 2 + .002, (c + 1) / 4 - .002, 1 - r / 2 - .002);
  }, band = (S, r, a, b, y, v, e = 70) => { m.mat(L.GOB2, W, F.SIGN, e); S.front(a, b, y, y + (b - a) / 8, v, 0, 1 - (r + .98) / 8, 1, 1 - (r + .02) / 8); };
  let k = 0;
  for (const e of edges(m, POLY.GO)) {
    const w = e.w;
    m.mat(L.WHITE, WT); e.front(-w, w, 0, h - .9, 0, 0, 0, w, h / 2, 205, 255);
    m.g = G.DETAIL; m.mat(L.WHITE, [204, 207, 208]);
    for (let y = 2.8; y < h - 1; y += 1.9) e.box(-w, w, y - .03, y + .03, 0, .035, 'ftu');
    for (let u = -w + 3; u < w - 1; u += 6) { e.box(u - .03, u + .03, .9, h - 1, 0, .035, 'flr'); if (w > 10 && ++k % 3 === 0) { m.mat(L.METAL, GR); m.cyl(e.X(u + .4, .18), .5, e.Z(u + .4, .18), .11, h, .11, 8, false); m.mat(L.WHITE, [204, 207, 208]); } }
    m.g = G.SOLID;
    m.mat(L.WHITE, RED); e.box(-w - .1, w + .1, h - .9, h + .9, -.3, .22, 'fbtulr');
    m.mat(L.WHITE, [250, 250, 248]); e.box(-w - .1, w + .1, h - 1.05, h - .9, -.1, .26, 'fu');
    m.mat(L.CONCRETE, [206, 206, 202]); e.box(-w, w, 0, .9, 0, .14, 'ftlr');
    const street = e.fx > .4 && Math.hypot(e.x - H.x, e.z - H.z) > 24;
    if (w > 11) { // very large letters, white with a red edge
      const q = Math.min(w * 1.3, 25), y = Math.max(1.3, 5.6 - q / 8);
      m.g = G.CUT; m.sd = 0; const Y = y + .3, z = q / 4, uv = [.002, .002, .998, .248], o = q * .017, far = Math.hypot(e.X(1, 0) - H.x, e.Z(1, 0) - H.z) > Math.hypot(e.X(-1, 0) - H.x, e.Z(-1, 0) - H.z) ? 1 : -1, C = street ? far * w * .22 : 0;
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; m.mat(L.TX0, RED, F.SIGN, 90); e.front(C - q / 2 + Math.cos(a) * o, C + q / 2 + Math.cos(a) * o, Y + Math.sin(a) * o, Y + z + Math.sin(a) * o, .10 + i * .003, ...uv); }
      m.mat(L.TX0, W, F.SIGN, 150); e.front(C - q / 2, C + q / 2, Y, Y + z, .2, ...uv); m.g = G.SOLID;
    }
    if (street) for (let u = -w + 2, i = 0; u < w - 1.4; u += 4.4, i++) if (w < 11 || Math.abs(u) > w * .62) card(e, (i * 3 + (w | 0)) % 8, u, 1.5, 2.1, .06);
    if (!street && w > 8) { // back and sides: louvres, loading doors, air units
      for (const u of [-w * .7, w * .74]) { m.mat(L.SHUTTER, [196, 200, 204]); e.front(u - 1.9, u + 1.9, .1, 4.1, .05, 0, 0, 2, 2); m.mat(L.WHITE, RED); e.box(u - 2.4, u + 2.4, 4.3, 4.5, 0, 1.6, 'fblrtu'); m.mat(L.WHITE, [232, 184, 40]); for (const s of [-2.1, 1.95]) e.box(u + s, u + s + .15, 0, 1, .1, .25, 'flrt'); }
      m.mat(L.ALU, [180, 184, 188]); for (let u = -w + 5; u < w - 4; u += 12) e.box(u - 1.2, u + 1.2, 8.3, 9.7, 0, .12, 'flrtu');
    }
  }
  m.mat(L.TIN, [214, 215, 212]);
  cap(m, POLY.GO, h + .1);
  // plant on the roof
  {
    const R = new Frame(m, -366, 2128, .955, -.296), box = (u, v, a, b, y0, y1, c, l = L.WHITE) => { m.mat(l, c); R.box(u - a, u + a, h + y0, h + y1, v - b, v + b, 'fblrt', .5); };
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const u = s * 15, v = -46 + i * 12; box(u, v, 1.9, 1.3, .5, 2.6, [214, 218, 220]); box(u, v, 1.95, 1.35, .3, .5, [120, 124, 128]); m.g = G.DETAIL; for (const q of [-.95, .95]) { m.mat(L.WHITE, [60, 64, 70]); m.cyl(R.X(u + q, v), h + 2.6, R.Z(u + q, v), .75, h + 2.85, .75, 16, true); m.mat(L.ALU, [170, 174, 178]); R.front(u - 1.8, u + 1.8, h + .7, h + 2.4, v + 1.31, 0, 0, 3, 1.5); } m.g = G.SOLID; }
    for (const u of [-10, 10]) { m.mat(L.WHITE, [222, 224, 226], F.SHINY); m.tube([[R.X(u, -54), h + 1.1, R.Z(u, -54)], [R.X(u, 44), h + 1.1, R.Z(u, 44)]], .6, 10); m.g = G.DETAIL; for (let v = -50; v < 44; v += 6) box(u, v, .7, .12, .1, .6, [130, 134, 138]); m.g = G.SOLID; }
    for (let i = 0; i < 7; i++) { m.mat(L.GLASS2, [190, 220, 232], F.SHINY); const v = -44 + i * 13; R.box(-3, 3, h + .1, h + .7, v - 1.6, v + 1.6, 'fblrt', .5); }
    for (const [u, v] of [[-20, 30], [20, -10], [21, -34]]) { m.mat(L.METAL, [196, 202, 208]); m.cyl(R.X(u, v), h + 1, R.Z(u, v), 1.3, h + 4, 1.3, 18, true); box(u, v, 1.4, 1.4, .1, 1, [120, 124, 128]); }
  }
  // front: leaning glass, three red rings, red cheeks
  m.mat(L.FACE1, [176, 204, 214], F.LIT | F.SHINY, 200);
  H.q([-w, 0, v0 + 1.5], [w, 0, v0 + 1.5], [w, 15.4, v0 + 5.5], [-w, 15.4, v0 + 5.5], 0, 0, 7, 3);
  m.mat(L.WHITE, [214, 34, 42]);
  for (const s of [-1, 1]) {
    H.q([s * w - .9, 0, v0 + 1.7], [s * w + .9, 0, v0 + 1.7], [s * w + 2, 15.6, v0 + 6.2], [s * w - 1, 15.6, v0 + 6.2], 0, 0, 1, 1);
    s > 0 ? H.q([w + .9, 0, v0 + 1.7], [w + .9, 0, -6], [w + 2, 15.6, -6], [w + 2, 15.6, v0 + 6.2], 0, 0, 1, 1) : H.q([-w - .9, 0, -6], [-w - .9, 0, v0 + 1.7], [-w - 2, 15.6, v0 + 6.2], [-w - 2, 15.6, -6], 0, 0, 1, 1);
  }
  { // roof with a rising curve, a pale line under its edge, bright strip beneath
    const n = 24, A = w + 2.4, y = u => 17.0 + 2.1 * (1 - (u / A) ** 2), a = -6, b = v0 + 7.4;
    for (let i = 0; i < n; i++) {
      const p = -A + 2 * A * i / n, q = -A + 2 * A * (i + 1) / n;
      m.mat(L.WHITE, [214, 34, 42]);
      H.q([p, 15.4, b], [q, 15.4, b], [q, y(q), b], [p, y(p), b], 0, 0, 1, 1); H.q([q, 15.4, a], [p, 15.4, a], [p, y(p), a], [q, y(q), a], 0, 0, 1, 1);
      H.q([p, y(p), b], [q, y(q), b], [q, y(q), a], [p, y(p), a], 0, 0, 1, 1); H.under(p, q, 15.4, a, b);
      m.mat(L.WHITE, [255, 246, 240], F.SIGN, 90); H.q([p, y(p) - .34, b + .04], [q, y(q) - .34, b + .04], [q, y(q) - .16, b + .04], [p, y(p) - .16, b + .04], 0, 0, 1, 1);
    }
    m.mat(L.WHITE, [214, 34, 42]); H.right(A, 15.4, y(A), a, b); H.left(-A, 15.4, y(A), a, b);
    m.mat(L.WHITE, W, F.SIGN, 200); for (let u = -18; u < 20; u += 6) H.box(u - .3, u + .3, 15.32, 15.4, b - 1.2, b - .6, 'fblru');
  }
  const at = (a, r) => {
    const y = Math.max(0, Math.sin(a) * r);
    return [Math.cos(a) * r, y, v0 + 1.62 + y * .26];
  };
  m.mat(L.WHITE, [214, 34, 42], F.SIGN, 34);
  for (const [r0, r1] of [[5.6, 7.2], [9.6, 11.2], [13.4, 15]])
    for (let i = 0; i < 40; i++) {
      const a = i / 40 * Math.PI, b = (i + 1) / 40 * Math.PI, o = p => [p[0], p[1], p[2] + .35];
      H.q(o(at(b, r1)), o(at(a, r1)), o(at(a, r0)), o(at(b, r0)), 0, 0, 1, 1);
      H.q(at(a, r1), at(b, r1), at(b, r0), at(a, r0), 0, 0, 1, 1);
      H.q(at(b, r1), at(a, r1), o(at(a, r1)), o(at(b, r1)), 0, 0, 1, 1);
      H.q(at(a, r0), at(b, r0), o(at(b, r0)), o(at(a, r0)), 0, 0, 1, 1);
    }
  // doors, canopy, New Year dress
  m.mat(L.GLASSDOOR, W, F.LIT | F.SHINY, 255);
  H.front(-4.6, 4.6, .1, 3.6, v0 + 1.9, 0, 0, 3, 1);
  m.mat(L.WHITE, RED); H.box(-5.2, 5.2, 3.6, 4.3, v0 + 1.4, v0 + 5.2, 'fblrtu'); band(H, 0, -2.6, 2.6, 3.63, v0 + 5.22, 150);
  for (const s of [-1, 1]) { m.mat(L.METAL, [222, 226, 230]); m.cyl(H.X(s * 4.9, v0 + 4.9), 0, H.Z(s * 4.9, v0 + 4.9), .12, 3.6, .12, 12, false); m.mat(L.WHITE, W, F.SIGN, 230); for (const v of [2.6, 4]) H.box(s * 2.4 - .8, s * 2.4 + .8, 3.56, 3.6, v0 + v - .1, v0 + v + .1, 'fblru');
    for (let i = 0; i < 4; i++) card(H, (i * 2 + (s > 0 ? 1 : 0)) % 8, s * (8 + i * 3.2), 1.0, 1.7, v0 + 2.4);
    for (const u of [8, 11.2, 14.4, 17.6]) { m.mat(L.METAL, [150, 154, 158]); H.box(s * u - .05, s * u + .05, 0, 1, v0 + 2.42, v0 + 2.5, 'fblr'); }
    m.mat(L.HEDGE, [170, 210, 120]); H.box(s * 13 - 6.8, s * 13 + 6.8, .3, .8, v0 + 3.2, v0 + 4.2, 'fblrt', .8); m.mat(L.CONCRETE, [232, 230, 224]); H.box(s * 13 - 7, s * 13 + 7, 0, .4, v0 + 3, v0 + 4.4, 'fblrt', .5);
    m.mat(L.FLOWER, [255, 236, 120]); H.box(s * 13 - 6.8, s * 13 + 6.8, .4, .62, v0 + 4.2, v0 + 4.36, 'ft', .8);
    for (let i = 0; i < 6; i++) { const u = s * (5.8 + i * 2.7); if (i) { m.mat(L.WHITE, RED); m.cyl(H.X(u, v0 + 6), 0, H.Z(u, v0 + 6), .09, .85, .09, 10, true); m.mat(L.WHITE, W); m.cyl(H.X(u, v0 + 6), .55, H.Z(u, v0 + 6), .095, .7, .095, 10, false); } }
  }
  m.g = G.DECAL; m.mat(L.STONE, [226, 224, 218]); H.top(-w - 1, w + 1, .10, v0 + 1.5, v0 + 7); m.mat(L.WHITE, [70, 72, 78]); H.top(-4.4, 4.4, .115, v0 + 2, v0 + 4.6); m.g = G.SOLID;
  K.solid(H, -w - 1, w + 1, -6, v0 + 1.6);
  for (const s of [-1, 1]) K.solid(H, s * 13 - 7, s * 13 + 7, v0 + 1.6, v0 + 4.4);
  { const y = 18.7; m.g = G.CUT; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; m.mat(L.TX0, W, F.SIGN, 170); H.front(-13 + Math.cos(a) * .3, 13 + Math.cos(a) * .3, y + Math.sin(a) * .3, y + 6.5 + Math.sin(a) * .3, v0 + 5.4 + i * .004, .002, .002, .998, .248); } m.g = G.SOLID; text(H, 'GO', 0, y, 26, v0 + 5.6, RED, 255, .5);
    m.mat(L.METAL, [150, 154, 158]); for (let u = -8; u < 9; u += 4) H.box(u - .06, u + .06, 17.5, y + 3, v0 + 5.1, v0 + 5.2, 'fblr'); }
  // car park: dark asphalt, white bays, arrows, zebra to the door
  m.g = G.DECAL; m.sd = 1;
  for (let u = -12; u < 33; u += 11.5) for (let v = 13; v < 70; v += 11.4) { m.mat(L.ASPHALT, [150, 152, 156]); H.top(u, u + 11.5, .10, v, v + 11.4, u / 4, v / 4, (u + 11.5) / 4, (v + 11.4) / 4); }
  m.sd = 0; m.mat(L.WHITE, [246, 246, 242]);
  for (let r = 1; r < 4; r++) { const u = 49 - r * 19.2; for (let i = 0; i <= 17; i++) { const v = 19.6 + i * 2.8 - r * .5; H.top(u - 2.7, u + 2.7, .115, v - .06, v + .06); } H.top(u - 2.76, u - 2.64, .115, 19.6 - r * .5, 67.2 - r * .5); }
  for (let r = 1; r < 3; r++) for (const v of [28, 46, 62]) { const u = 39.4 - r * 19.2, s = r & 1 ? 1 : -1; H.top(u - .12, u + .12, .115, v - 1.4, v + 1.4); H.q([u - .55, .115, v + s * 1.2], [u + .55, .115, v + s * 1.2], [u, .115, v + s * 2.4], [u, .115, v + s * 2.4], 0, 0, 1, 1); H.q([u + .55, .115, v + s * 1.2], [u - .55, .115, v + s * 1.2], [u, .115, v + s * 2.4], [u, .115, v + s * 2.4], 0, 0, 1, 1); }
  for (let i = 0; i < 9; i++) H.top(-4.2 + i * .95, -3.7 + i * .95, .115, 13.2, 17);
  m.g = G.SOLID;
  // motorbike sheds
  for (const v of [14, 22, 30]) { m.mat(L.METAL, [190, 194, 198]); for (const u of [-31, -26, -21, -16]) m.cyl(H.X(u, v), 0, H.Z(u, v), .07, 2.7, .07, 8, false); for (let i = 0; i < 8; i++) { const a = -2.3 + i * .575, y = x => 3.1 - x * x * .07; m.mat(L.TIN, [212, 44, 48]); H.q([-32, y(a + .575), v + a + .575], [-32, y(a), v + a], [-15, y(a), v + a], [-15, y(a + .575), v + a + .575], 0, 0, .3, 9); H.q([-15, y(a + .575) - .04, v + a + .575], [-15, y(a) - .04, v + a], [-32, y(a) - .04, v + a], [-32, y(a + .575) - .04, v + a + .575], 0, 0, .3, 9); } m.g = G.DECAL; m.mat(L.WHITE, [246, 246, 242]); for (let u = -31.4; u < -15; u += .78) H.top(u - .02, u + .02, .115, v - .9, v + .9); m.g = G.SOLID; }
  {
    const S = new Frame(m, -226, 2150, .6, .8);
    m.mat(L.WHITE, [240, 240, 238]);
    S.box(-7, 7, 0, 1.2, -.6, .6, 'fblrt');
    text(S, 'GO', 0, .3, 20, .2, RED, 255, .5);
    text(S.sub(0, 0, 0, -1), 'GO', 0, .3, 20, .2, RED, 255, .5);
    K.solid(S, -7, 7, -.6, .6);
  }
  for (const u of [-14, 0, 14]) K.lamp(H.X(u, 10), 4, H.Z(u, 10), 16, [1, .84, .7]);
  return K.fin(m, 'go', 2600);
}
function museum() {
  const m = new MB(-130, -170, 600, 30000), WH = [240, 238, 230], GY = [206, 204, 196];
  m.sd = 6;
  m.g = G.SOLID;
  const H = new Frame(m, -128.4, -187.3, .267, -.9637), g = 3;
  for (const e of edges(m, POLY.BT)) {
    const w = e.w;
    m.mat(L.STONE, GY);
    e.front(-w, w, 0, g, 0, 0, 0, w, 1.5, 190, 245);
    m.mat(L.PLASTER, WH);
    e.front(-w, w, g, 14, 0, 0, 0, w / 2, 4);
    if (w > 2.4) {
      const n = Math.max(1, Math.round(w * 2 / 3.4)), s = w * 2 / n;
      for (let i = 0; i < n; i++) {
        const u = -w + (i + .5) * s;
        m.mat(L.WINC, [226, 230, 226], F.LIT);
        for (const y of [g + .8, g + 5.6]) e.front(u - 1.05, u + 1.05, y, y + 2.7, .05, 0, .2, 1, 1);
      }
      for (const y of [g, g + 4.6]) {
        m.mat(L.PLASTER, [250, 249, 244]);
        e.box(-w, w, y, y + .3, 0, .35, 'ftulr', .3);
      }
    }
    m.mat(L.PLASTER, [250, 249, 244]);
    e.box(-w, w, 13.4, 14.8, -.3, .7, 'fbtulr', .3);
  }
  m.mat(L.CEMENT, [190, 188, 182]);
  cap(m, POLY.BT, 14);
  // portico: stair, tall columns, pediment
  const w = 8.2;
  m.mat(L.STONE, [214, 208, 198], F.WET);
  H.box(-w - 5, w + 5, 0, g, -.5, 3.4, 'fblrt', .5);
  for (let i = 0; i < 15; i++)
    H.box(-w + .6, w - .6, 0, g - (i + 1) * .19, 3.4 + i * .36, 3.76 + i * .36, 'ft', .5);
  m.mat(L.PLASTER, WH);
  for (const s of [-1, 1]) {
    H.box(s * w - .5, s * w + .5, 0, g * .55, 3.4, 9, 'fblrt', .3);
    K.solid(H, s * w - .5, s * w + .5, 3.4, 9);
  }
  m.mat(L.WHITE, [248, 247, 242]);
  for (const u of [-11.6, -7.4, -3.2, 3.2, 7.4, 11.6]) {
    m.cyl(H.X(u, 2.6), g, H.Z(u, 2.6), .42, 13.2, .36, 18, false);
    H.box(u - .62, u + .62, g, g + .4, 1.98, 3.22, 'fblrt');
    H.box(u - .62, u + .62, 12.9, 13.3, 1.98, 3.22, 'fblru');
  }
  m.mat(L.PLASTER, WH);
  H.box(-13, 13, 13.2, 14.8, -.4, 3.5, 'flrtu', .3);
  H.q([-8.6, 14.8, 3.3], [8.6, 14.8, 3.3], [0, 18, 3.3], [0, 18, 3.3], 0, 0, 5, 2);
  m.mat(L.PLASTER, [252, 251, 247]);
  for (const s of [-1, 1]) {
    const A = [s * 9.2, 14.8, 3.8], B = [0, 18.3, 3.8], C = [0, 18.3, -2], D = [s * 9.2, 14.8, -2];
    s > 0 ? H.q(A, D, C, B, 0, 0, 3, 3) : H.q(D, A, B, C, 0, 0, 3, 3);
    H.box(Math.min(s * 9.2, 0), Math.max(s * 9.2, 0), 14.7, 14.9, 3.3, 3.8, 'fu');
  }
  m.mat(L.ORNATE, [236, 232, 222]);
  H.q([-6.4, 15.1, 3.36], [6.4, 15.1, 3.36], [0, 17.4, 3.36], [0, 17.4, 3.36], 0, 0, 3, 1);
  m.mat(L.DOORB, [126, 70, 46], F.LIT);
  for (const u of [-5.2, 0, 5.2]) H.front(u - 1.5, u + 1.5, g, g + 4.2, .1);
  m.mat(L.WHITE, RED);
  H.box(-7, 7, 9.2, 10.3, .1, .2, 'f');
  text(H, 'BT', 0, 9.1, 5.2, .14, [255, 224, 120], 90, .04);
  // street wall with the stone sign, fence and flags
  const S = new Frame(m, -127, -201.8, .267, -.9637);
  m.mat(L.PLASTER, [238, 226, 190]);
  S.box(-13, -4, 0, 2.3, -.3, .3, 'fblrt', .3);
  m.mat(L.STONE, [70, 74, 72], F.SHINY);
  S.box(-12.4, -4.6, .35, 2, .3, .34, 'f', .5);
  text(S, 'BT', -8.5, .78, 5.6, .36, [236, 206, 130], 110, .03);
  text(S, 'CTM', -8.5, .14, 4.6, .36, [226, 214, 180], 90, .03);
  K.solid(S, -13, -4, -.3, .3);
  for (const [a, b] of [[-31, -13], [5, 27]]) {
    m.mat(L.PLASTER, [238, 226, 190]);
    S.box(a, b, 0, .6, -.15, .15, 'fblrt', .3);
    m.g = G.DETAIL;
    m.mat(L.WHITE, [90, 108, 100]);
    for (let u = a + .3; u < b; u += .34) S.box(u - .02, u + .02, .6, 2.1, -.02, .02, 'fblr');
    S.box(a, b, 1.9, 1.95, -.03, .03, 'fbt');
    m.g = G.SOLID;
    K.solid(S, a, b, -.15, .15);
  }
  for (const u of [-3.6, 4.6]) {
    m.mat(L.PLASTER, [246, 238, 208]);
    S.box(u - .45, u + .45, 0, 2.9, -.45, .45, 'fblrt', .3);
    S.box(u - .6, u + .6, 2.9, 3.1, -.6, .6, 'fblrtu');
    K.led(m, [255, 226, 170]);
    m.ball(S.X(u, 0), 3.35, S.Z(u, 0), .24, 10, 6);
    m.sd = 6;
  }
  for (let i = 0; i < 6; i++) flag(S, -12.6 + i * 1.65, -.1, 4.4, FC[i]);
  for (const u of [-8, 8]) K.lamp(H.X(u, 5), 4.4, H.Z(u, 5), 13, [1, .86, .64]);
  K.lamp(S.X(-8, 1.6), 2, S.Z(-8, 1.6), 7, [1, .86, .64]);
  return K.fin(m, 'baotang', 1800);
}
function stadium() {
  const m = new MB(ST.x, ST.z, 220, 60000), H = new Frame(m, ST.x, ST.z, -ST.uz, ST.ux);
  m.sd = 1;
  const Ls = 42; // u along the long axis, +v = west, towards the main stand
  const ring = (r0, r1, y, col, ly = L.WHITE, n = 20, fg = 0) => {
    m.mat(ly, col, fg);
    const P = r => {
      const p = [];
      for (const s of [1, -1])
        for (let i = 0; i <= n; i++) {
          const t = -Math.PI / 2 + i / n * Math.PI;
          p.push([s * (Ls + r * Math.cos(t)), s * r * Math.sin(t)]);
        }
      return p;
    },
      A = P(r0),
      B = P(r1);
    for (let i = 0; i < A.length; i++) {
      const j = (i + 1) % A.length;
      H.q([B[i][0], y, B[i][1]], [A[i][0], y, A[i][1]], [A[j][0], y, A[j][1]], [B[j][0], y, B[j][1]], 0, 0, 4, 4);
      H.q([A[i][0], y, A[i][1]], [B[i][0], y, B[i][1]], [B[j][0], y, B[j][1]], [A[j][0], y, A[j][1]], 0, 0, 4, 4);
    }
  };
  m.g = G.SOLID;
  ring(0.01, 36.5, .05, [128, 176, 92], L.GRASS);
  ring(36.5, 46.5, .06, [176, 70, 56], L.CONCRETE);
  ring(46.5, 59.5, .045, [150, 168, 116], L.GRASS);
  for (let i = 1; i < 8; i++) ring(36.5 + i * 1.22, 36.58 + i * 1.22, .075, [244, 240, 236]);
  for (let i = 0; i < 12; i++) {
    if (i % 2) continue;
    m.mat(L.GRASS, [104, 152, 74]);
    H.top(-52.5 + i * 8.75, -52.5 + (i + 1) * 8.75, .065, -34, 34, 0, 0, 3, 12);
  }
  const ln = (a, b, c, d) => {
    m.mat(L.WHITE, [250, 250, 248]);
    H.top(a, b, .085, c, d);
  };
  for (const s of [-1, 1]) {
    ln(-52.5, 52.5, s * 34 - .07, s * 34 + .07);
    ln(s * 52.5 - .07, s * 52.5 + .07, -34, 34);
    ln(s * 36 - .07, s * 36 + .07, -20, 20);
    ln(Math.min(s * 36, s * 52.5), Math.max(s * 36, s * 52.5), 19.93, 20.07);
    ln(Math.min(s * 36, s * 52.5), Math.max(s * 36, s * 52.5), -20.07, -19.93);
    m.mat(L.WHITE, [250, 250, 250], F.SHINY);
    const x = s * 52.6;
    m.tube([[H.X(x, -3.66), 0, H.Z(x, -3.66)], [H.X(x, -3.66), 2.44, H.Z(x, -3.66)], [H.X(x, 3.66), 2.44, H.Z(x, 3.66)], [H.X(x, 3.66), 0, H.Z(x, 3.66)]], .07, 6);
    m.g = G.CUT;
    m.mat(L.LATTICE, [236, 236, 236]);
    for (const f of [1, -1]) {
      const T = new Frame(m, H.X(x + s * 1.6, 0), H.Z(x + s * 1.6, 0), H.rx * f, H.rz * f);
      T.front(-3.66, 3.66, 0, 2.4, 0, 0, 0, 18, 6);
    }
    m.g = G.SOLID;
  }
  ln(-.07, .07, -34, 34);
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * 6.283, b = (i + 1) / 40 * 6.283;
    m.mat(L.WHITE, [250, 250, 248]);
    H.q([Math.cos(b) * 9.2, .085, Math.sin(b) * 9.2], [Math.cos(a) * 9.2, .085, Math.sin(a) * 9.2], [Math.cos(a) * 9.05, .085, Math.sin(a) * 9.05], [Math.cos(b) * 9.05, .085, Math.sin(b) * 9.05]);
    H.q([Math.cos(a) * 9.2, .085, Math.sin(a) * 9.2], [Math.cos(b) * 9.2, .085, Math.sin(b) * 9.2], [Math.cos(b) * 9.05, .085, Math.sin(b) * 9.05], [Math.cos(a) * 9.05, .085, Math.sin(a) * 9.05]);
  }
  // curved concrete stands, blue, white and green seats; the west side is the roofed main stand
  const seg = [];
  const n = 16;
  for (const s of [1, -1])
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i / n * Math.PI, b = -Math.PI / 2 + (i + 1) / n * Math.PI;
      seg.push([
        [s * (Ls + 59 * Math.cos(a)), s * 59 * Math.sin(a)],
        [s * (Ls + 59 * Math.cos(b)), s * 59 * Math.sin(b)],
        [s * Math.cos(a), s * Math.sin(a)],
        [s * Math.cos(b), s * Math.sin(b)],
        (s > 0 ? 0 : n) + i
      ]);
    }
  for (let i = 0; i < 8; i++) {
    const u0 = -Ls + i * 10.5, u1 = u0 + 10.5;
    seg.push([[u1, -59], [u0, -59], [0, -1], [0, -1], 40 + i]);
  }
  const SC = [[70, 126, 196], [226, 230, 232], [86, 158, 110], [214, 122, 84]], R = 9, rise = .82, run = 1.9;
  for (const [a, b, na, nb, id] of seg) {
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (mid[1] > 44 && Math.abs(mid[0]) < 74) continue;
    if (id === 43) continue;
    const P = (p, q, d, y) => [p[0] + q[0] * d, y, p[1] + q[1] * d],
      dbl = (p, q, r, s, ...k) => {
        H.q(p, q, r, s, ...k);
        H.q(q, p, s, r, ...k);
      },
      len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let j = 0; j < R; j++) {
      const y = 1.2 + j * rise, d = j * run;
      m.mat(L.CONCRETE, [206, 202, 194]);
      dbl(P(a, na, d, j ? y - rise : 0), P(b, nb, d, j ? y - rise : 0), P(b, nb, d, y), P(a, na, d, y), 0, 0, len / 3, .4);
      dbl(P(a, na, d, y), P(b, nb, d, y), P(b, nb, d + run, y), P(a, na, d + run, y), 0, 0, len / 3, .6);
      m.mat(L.SEAT ?? L.WHITE, SC[(id >> 2) % 4]);
      dbl(P(a, na, d + .7, y + .42), P(b, nb, d + .7, y + .42), P(b, nb, d + 1.15, y + .44), P(a, na, d + 1.15, y + .44), 0, 0, len, 1);
      dbl(P(a, na, d + 1.15, y + .4), P(b, nb, d + 1.15, y + .4), P(b, nb, d + 1.25, y + .85), P(a, na, d + 1.25, y + .85), 0, 0, len, 1);
    }
    const D = R * run, top = 1.2 + (R - 1) * rise + 1.1;
    m.mat(L.CONCRETE, [214, 210, 202]);
    dbl(P(a, na, D, 0), P(b, nb, D, 0), P(b, nb, D, top), P(a, na, D, top), 0, 0, len / 3, 2.6);
    m.mat(L.WHITE, [80, 140, 180]);
    dbl(P(a, na, D + .05, top - .9), P(b, nb, D + .05, top - .9), P(b, nb, D + .05, top - .1), P(a, na, D + .05, top - .1), 0, 0, 1, 1);
    const nx = (na[0] + nb[0]) / 2,
      nv = (na[1] + nb[1]) / 2,
      l = Math.hypot(nx, nv) || 1,
      X = mid[0] + nx / l * D / 2,
      V = mid[1] + nv / l * D / 2,
      fx = H.rx * nx / l + H.fx * nv / l,
      fz = H.rz * nx / l + H.fz * nv / l,
      T = new Frame(m, H.X(X, V), H.Z(X, V), fx, fz);
    K.solid(T, -len * .62, len * .62, -D / 2, D / 2);
  }
  {
    const S = H.sub(0, 60, 0), hw = 52;
    const T = new Frame(m, S.x, S.z, S.fx, S.fz);
    for (let j = 0; j < 15; j++) {
      const y = 1.4 + j * .78, d = j * 1.55;
      m.mat(L.CONCRETE, [210, 206, 198]);
      T.back(-hw, hw, j ? y - .78 : 0, y, d, 0, 0, 30, .4);
      T.top(-hw, hw, y, d, d + 1.55, 0, 0, 30, .5);
      m.mat(L.WHITE, j < 13 ? [246, 200, 40] : [214, 60, 50]);
      for (let i = 0; i < 6; i++) {
        const a = -hw + i * 17.4 + .8, b = Math.min(hw, a + 15.8);
        T.box(a, b, y + .4, y + .45, d + .5, d + 1, 'fbt');
        T.box(a, b, y + .4, y + .86, d + 1, d + 1.06, 'fbt');
      }
    }
    m.mat(L.PLASTER, [240, 236, 224]);
    T.box(-hw, hw, 0, 13.6, 23.2, 32, 'flrt', .3);
    T.back(-hw, hw, 12, 13.6, 23.2);
    m.mat(L.WINC, [220, 226, 226], F.LIT);
    T.front(-hw + 2, hw - 2, 4.6, 12.6, 32.06, 0, 0, 26, 2);
    m.mat(L.WHITE, [60, 130, 84]);
    for (const [y, a, b, v0, v1] of [[21.5, 21, 17.5, -2, 33]]) {
      T.q([-hw - 3, y - 3.4, v1], [hw + 3, y - 3.4, v1], [hw + 3, y, v0], [-hw - 3, y, v0], 0, 0, 30, 8);
      m.mat(L.WHITE, [196, 214, 200]);
      T.q([hw + 3, y - 3.6, v1], [-hw - 3, y - 3.6, v1], [-hw - 3, y - .2, v0], [hw + 3, y - .2, v0], 0, 0, 30, 8);
      m.mat(L.WHITE, [50, 112, 72]);
      T.back(-hw - 3, hw + 3, y - 1, y, v0);
      T.front(-hw - 3, hw + 3, y - 4.4, y - 3.3, v1);
    }
    m.mat(L.METAL, [220, 224, 226]);
    for (let i = 0; i <= 8; i++) {
      const u = -hw + i * hw / 4;
      m.tube([[T.X(u, 24), 12, T.Z(u, 24)], [T.X(u, 23), 19, T.Z(u, 23)], [T.X(u, 0), 21, T.Z(u, 0)]], .22, 6);
      m.tube([[T.X(u, 23.4), 14.5, T.Z(u, 23.4)], [T.X(u, 10), 20.2, T.Z(u, 10)]], .14, 5);
    }
    K.solid(T, -hw, hw, 0, 32);
    text(T, 'SVD', 0, 13.2, 34, 32.1, [255, 255, 250], 230, .3);
    m.mat(L.GLASSDOOR, W, F.LIT | F.SHINY, 200);
    for (const u of [-24, 0, 24]) T.front(u - 5, u + 5, .1, 4, 32.08, 0, 0, 3, 1);
    K.lamp(T.X(0, 36), 5, T.Z(0, 36), 18);
    K.lamp(T.X(-28, 36), 5, T.Z(-28, 36), 16);
    K.lamp(T.X(28, 36), 5, T.Z(28, 36), 16);
  }
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const u = s * 66, v = t * 62;
      m.mat(L.METAL, [206, 210, 214]);
      m.cyl(H.X(u, v), 0, H.Z(u, v), .6, 34, .3, 10, false);
      const T = new Frame(m, H.X(u, v), H.Z(u, v), 0, 0);
      const dx = H.x - T.x, dz = H.z - T.z, l = Math.hypot(dx, dz);
      T.fx = dx / l;
      T.fz = dz / l;
      T.rx = T.fz;
      T.rz = -T.fx;
      T.box(-3.4, 3.4, 33, 37.4, -.2, .2, 'fblrtu');
      K.led(m, [255, 252, 240], 255);
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 4; j++) T.box(-2.9 + i * 1.1, -2.1 + i * 1.1, 33.4 + j, 34.1 + j, .2, .26, 'f');
      m.sd = 1;
      K.lamp(lerp(T.x, H.x, .55), 14, lerp(T.z, H.z, .55), 40, [1, 1, .94]);
    }
  return K.fin(m, 'sanvandong', 2600);
}
function muongThanh() {
  const m = new MB(252, -1001, 300, 16000), ED = edges(m, POLY.MT), BR = [150, 104, 80], GR = [128, 196, 186];
  m.sd = 4;
  m.g = G.SOLID;
  for (const e of ED) {
    const w = e.w;
    m.mat(L.FACE1, GR, F.LIT | F.SHINY, 150);
    e.front(-w, w, 0, 17, 0, 0, 0, w / 2.4, 3.6);
    m.mat(L.STONE, BR);
    const n = Math.round(w / 4);
    for (let i = 0; i <= n; i++) {
      const u = lerp(-w + .8, w - .8, i / n);
      e.box(u - .8, u + .8, 0, 17.4, 0, .7, 'flrt', .33);
    }
    e.box(-w, w, 15.4, 19, -.4, 1, 'fbtulr', .33);
    e.box(-w, w, 5, 5.7, 0, .9, 'ftulr', .33);
  }
  m.mat(L.CEMENT, [180, 176, 170]);
  cap(m, POLY.MT, 18);
  const H = new Frame(m, 266.5, -979, .509, .861);
  m.mat(L.STONE, [110, 74, 58]);
  H.box(-11, 11, 5.4, 6.4, 0, 9, 'fblrtu', .33);
  for (const u of [-10, -4, 4, 10]) {
    m.cyl(H.X(u, 8.2), 0, H.Z(u, 8.2), .5, 5.4, .45, 14, false);
    K.solid(H, u - .5, u + .5, 7.7, 8.7);
  }
  m.mat(L.GLASSDOOR, W, F.LIT | F.SHINY, 255);
  H.front(-8, 8, .1, 5.2, .9, 0, 0, 5, 1);
  text(H, 'MT', 0, 13.6, 24, 1.1, [250, 214, 120], 255, .3);
  K.lamp(H.X(0, 5), 4.4, H.Z(0, 5), 16);
  K.lamp(H.X(-15, 5), 4, H.Z(-15, 5), 13);
  K.lamp(H.X(15, 5), 4, H.Z(15, 5), 13);
  // white slab with a glass sail rising to one side
  const u0 = -19, u1 = 19, v0 = -38, v1 = -18, y0 = 18, y1 = 84, nf = 19;
  m.mat(L.HOTEL, [250, 251, 252], F.LIT, 110);
  H.front(u0, u1 - 8, y0, y1, v1, 0, 0, 9, nf);
  H.back(u0, u1, y0, y1, v0, 0, 0, 12, nf);
  H.left(u0, y0, y1, v0, v1, 0, 0, 6, nf);
  H.right(u1, y0, y1, v0, v1, 0, 0, 6, nf);
  m.mat(L.FACE1, [150, 206, 220], F.LIT | F.SHINY, 130);
  H.front(u1 - 8, u1, y0, y1, v1 + .4, 0, 0, 2.4, 16);
  m.mat(L.CEMENT, [190, 190, 188]);
  H.top(u0, u1, y1, v0, v1, 0, 0, 8, 4);
  m.mat(L.WHITE, [246, 248, 250]);
  const crest = u => y1 + 1.5 + 17 * Math.pow((u - u0) / (u1 - u0), 2.2);
  for (let i = 0; i < 16; i++) {
    const a = lerp(u0, u1, i / 16), b = lerp(u0, u1, (i + 1) / 16);
    m.mat(L.FACE1, [150, 206, 220], F.LIT | F.SHINY, 170);
    H.q([a, y1, v1 + .4], [b, y1, v1 + .4], [b, crest(b), v1 + .4], [a, crest(a), v1 + .4], i * .5, 0, i * .5 + .5, 3);
    H.q([b, y1, v1 - .6], [a, y1, v1 - .6], [a, crest(a), v1 - .6], [b, crest(b), v1 - .6], i * .5, 0, i * .5 + .5, 3);
    m.mat(L.WHITE, [250, 252, 254]);
    H.q([a, crest(a), v1 + .7], [b, crest(b), v1 + .7], [b, crest(b), v1 - .9], [a, crest(a), v1 - .9], 0, 0, 1, 1);
    H.q([a, crest(a) - .7, v1 + .7], [b, crest(b) - .7, v1 + .7], [b, crest(b), v1 + .7], [a, crest(a), v1 + .7], 0, 0, 1, 1);
  }
  K.led(m, [180, 120, 255], 230);
  H.box(u1 + .02, u1 + .2, y0, crest(u1), v1 + .2, v1 + .5, 'fblr');
  H.box(u0 - .2, u0 - .02, y0, y1, v1 + .1, v1 + .4, 'fblr');
  m.sd = 4;
  m.mat(L.WHITE, [240, 242, 244]);
  H.box(-6, 8, y1, y1 + 5, -36, -26, 'fblrt');
  m.mat(L.METAL, [210, 212, 216]);
  m.cyl(H.X(u1 - .5, v1), crest(u1), H.Z(u1 - .5, v1), .2, 110, .05, 6, false);
  return K.fin(m, 'muongthanh', 0);
}
function campus() { // Can Tho University, campus II: gate A, rectorate, learning resource centre, the "turtle" hall
  const m = new MB(-1890, 410, 150, 40000), WH = [244, 244, 240], BL = [20, 104, 190], GD = [138, 104, 52];
  m.g = G.SOLID;
  m.sd = 9;
  {
    const H = new Frame(m, -1747, 355.4, .819, .573);
    m.mat(L.PLASTER, WH);
    for (let i = 0; i < 12; i++) {
      const a = -5.4 - i * 2.4, b = a - 2.4, V = u => -((u + 5.4) ** 2) * .006;
      H.q([b, 0, V(b)], [a, 0, V(a)], [a, 2.7, V(a)], [b, 2.7, V(b)], 0, 0, 1, 1);
      H.q([a, 0, V(a) - .4], [b, 0, V(b) - .4], [b, 2.7, V(b) - .4], [a, 2.7, V(a) - .4], 0, 0, 1, 1);
      H.q([b, 2.7, V(b)], [a, 2.7, V(a)], [a, 2.7, V(a) - .4], [b, 2.7, V(b) - .4], 0, 0, 1, .2);
      K.solid(H, b, a, V(b) - .4, V(a) + .05);
      if (i % 2 === 0) flag(H, b + 1.1, V(b) - .3, 5.6, FC[(i >> 1) % 6], .95);
      m.mat(L.PLASTER, WH);
    }
    H.right(-5.4, 0, 2.7, -.4, 0);
    for (let i = 0; i < 5; i++) {
      const S = H.sub(-12.6 - i * .001, -.12, 0);
      if (i) break;
      text(S, 'DHCT', -.6, .82, 9.6, .14, GD, 130, .08);
      text(S, 'CTU', -.6, .42, 5, .2, [70, 74, 80], 60, .05);
    }
    {
      const c = [-21.6, 1.55, -1.0];
      const P = (a, r) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]];
      const dia = (r, col, v) => {
        m.mat(L.WHITE, col, F.SIGN, 60);
        const p = i => {
          const q = P(i * 1.5708, r);
          q[2] += v;
          return q;
        };
        H.q(p(3), p(0), p(1), p(2), 0, 0, 1, 1);
      };
      dia(1.02, [255, 255, 255], .26);
      dia(.94, BL, .28);
      m.mat(L.WHITE, [252, 206, 60], F.SIGN, 60);
      const F2 = H.sub(c[0], c[2] + .3, 0);
      K.face(F2, 0, 1.55, .02, .42, 20);
      m.mat(L.WHITE, BL, F.SIGN, 60);
      K.face(F2, 0, 1.55, .03, .33, 20);
      m.mat(L.WHITE, [255, 255, 255], F.SIGN, 60);
      F2.box(-.16, .16, 1.42, 1.66, .03, .05, 'f');
    }
    m.mat(L.HEDGE, [190, 214, 160]);
    H.box(-31, -6.2, 0, .55, .5, 1.3, 'fblrt', .5);
    m.mat(L.WHITE, [226, 230, 232], F.SHINY);
    for (let u = -4.6; u < -.4; u += .3) H.box(u - .02, u + .02, .1, 1.7, -.32, -.28, 'fblr');
    H.box(-4.8, -.3, 1.6, 1.68, -.34, -.26, 'fbtu');
    K.solid(H, -4.8, -.4, -.4, -.2); // guard house on the right
    m.mat(L.PLASTER, WH);
    H.box(6, 13, 0, 3, -5, -.4, 'fblrt', .3);
    H.box(4.6, 14.2, 3, 3.35, -6, 1, 'fblrtu', .3);
    m.mat(L.WINC, [230, 234, 236], F.LIT);
    H.front(6.6, 9.4, .9, 2.5, -.36, 0, .2, 1, 1);
    H.front(10, 12.6, .9, 2.5, -.36, 0, .2, 1, 1);
    m.mat(L.DOORB, [110, 130, 140]);
    H.left(5.97, .1, 2.4, -3, -1.8);
    K.solid(H, 6, 13, -5, -.4);
    m.mat(L.PLASTER, WH);
    H.box(13, 34, 0, 1.9, -.6, -.35, 'fblrt', .3);
    K.solid(H, 13, 34, -.6, -.35);
    K.lamp(H.X(5, 1), 3.2, H.Z(5, 1), 11);
    K.lamp(H.X(-14, 3), 2.4, H.Z(-14, 3), 10);
  }
  {
    const H = new Frame(m, -1894.6, 372, .636, -.772), w = 16.6;
    for (const e of edges(m, POLY.RC)) {
      const q = e.w;
      m.mat(L.OFFICE, [236, 240, 242], F.LIT);
      e.front(-q, q, 4.6, 18, 0, 0, 0, Math.round(q / 1.9), 4);
      m.mat(L.PLASTER, [226, 228, 228]);
      e.front(-q, q, 0, 4.6, 0);
      for (let i = 0; i <= 5; i++)
        e.box(-q, q, i ? 1.1 + i * 3.4 : 4.3, i ? 2 + i * 3.4 : 5.2, 0, .5, 'ftulr', .3);
      const n = Math.round(q / 2.6);
      for (let i = 0; i <= n; i++) {
        const u = lerp(-q + .3, q - .3, i / n);
        e.box(u - .3, u + .3, 0, 18.6, 0, .62, 'flr', .3);
      }
    }
    m.mat(L.CEMENT, [190, 190, 188]);
    cap(m, POLY.RC, 18.4);
    m.mat(L.OFFICE, [238, 242, 244], F.LIT);
    const a = -11, b = 11, y0 = 18.4, y1 = 41;
    H.front(a, b, 4.6, y1, 1, 0, 0, 7, 10);
    H.back(a, b, y0, y1, -20, 0, 0, 7, 6);
    H.right(b, 4.6, y1, -20, 1, 0, 0, 7, 10);
    H.left(a, 4.6, y1, -20, 1, 0, 0, 7, 10);
    m.mat(L.PLASTER, [240, 241, 241]);
    for (let y = 5; y < 42; y += 3.62) {
      H.box(a - .4, b + .4, y - .5, y + .5, 1, 1.7, 'ftulr', .3);
      H.box(b, b + .5, y - .5, y + .5, -20, 1, 'rtu', .3);
      H.box(a - .5, a, y - .5, y + .5, -20, 1, 'ltu', .3);
    }
    for (const u of [-11, -7.4, -3.7, 3.7, 7.4, 11]) H.box(u - .45, u + .45, 0, 43.2, 1, 2, 'flrt', .3);
    H.box(-3.4, 3.4, 41, 45, -9, -1, 'fblrt', .3);
    m.mat(L.CEMENT, [190, 190, 188]);
    H.top(a, b, y1, -20, 1, 0, 0, 6, 6);
    {
      const T = H.sub(8.2, 1.7, 0);
      m.mat(L.WHITE, BL, F.SIGN, 120);
      T.q([0, 38, .4], [1.7, 39.8, .4], [0, 41.6, .4], [-1.7, 39.8, .4], 0, 0, 1, 1);
    }
    m.mat(L.PLASTER, [234, 236, 236]);
    H.box(-14.4, 14.4, 5.3, 6.9, 1.7, 9.2, 'fblrtu', .3);
    for (const u of [-13.6, -8.2, -2.9, 2.9, 8.2, 13.6]) {
      H.box(u - .42, u + .42, 0, 5.3, 8, 8.9, 'fblr', .3);
      K.solid(H, u - .42, u + .42, 8, 8.9);
    }
    m.mat(L.GLASSDOOR, W, F.LIT | F.SHINY, 230);
    H.front(-10.6, 10.6, .1, 4.4, 1.05, 0, 0, 6, 1);
    text(H, 'NDH', -8.4, 5.5, 9.4, 9.25, BL, 220, .14);
    text(H, 'TDH', 5.6, 4.86, 15.6, 9.25, BL, 220, .14);
    m.mat(L.STONE, [214, 208, 198], F.WET);
    H.box(-15, 15, 0, .3, 1, 10.4, 'flrt', .5);
    for (let i = 0; i < 6; i++) flag(H, (i < 3 ? -19.5 : 14.5) + (i % 3) * 2, 11, 5.4, FC[i], 1);
    m.mat(L.METAL, [220, 224, 226]);
    m.cyl(H.X(0, 13), 0, H.Z(0, 13), .07, 12, .04, 6, false);
    m.mat(L.WHITE, RED);
    H.box(.05, 2.4, 10.2, 11.8, 12.98, 13.02, 'fblrtu');
    m.mat(L.WHITE, [255, 214, 40]);
    {
      const T = H.sub(1.22, 13.03, 11);
      for (let i = 0; i < 5; i++) {
        const t = i * 1.2566, p = (r, x) => [Math.sin(x) * r, Math.cos(x) * r, 0];
        T.q(p(.17, t + .628), p(.45, t), p(.17, t - .628), [0, 0, 0], 0, 0, 1, 1);
        T.q(p(.17, t - .628), p(.45, t), p(.17, t + .628), [0, 0, 0], 0, 0, 1, 1);
      }
    }
    // boulder with red letters on the lawn
    m.mat(L.STONE, [226, 206, 168]);
    const x = H.X(9, 18), z = H.Z(9, 18);
    m.ball(x, 1.1, z, 1.7, 14, 9, .86);
    m.ball(x + .5, .5, z + .3, 1.6, 12, 7, .5);
    text(H.sub(9, 19.62, 0), 'DHCT', 0, .86, 2.5, .1, RED, 40, .02);
    K.solid(H, 7.4, 10.8, 16.3, 19.6);
    for (const u of [-10, 0, 10]) K.lamp(H.X(u, 6), 4, H.Z(u, 6), 12);
    K.lamp(H.X(9, 21), 2, H.Z(9, 21), 7);
  }
  {
    const H = new Frame(m, -1798, 343.2, .676, -.737), h = 17;
    for (const e of edges(m, POLY.HL)) {
      const q = e.w;
      m.mat(L.WHITE, CON);
      e.front(-q, q, 0, h, 0, 0, 0, 1, 1, 210, 255);
      m.mat(L.FACE1, [150, 172, 178], F.LIT | F.SHINY, 130);
      for (let f = 0; f < 3; f++)
        e.front(-q + 2, q - 2, 5.2 + f * 3.9, 7.6 + f * 3.9, .06, 0, 0, q / 2, 1);
      m.mat(L.WHITE, [150, 154, 156]);
      m.g = G.DETAIL;
      for (let f = 0; f < 3; f++)
        for (let k = 0; k < 3; k++)
          e.box(-q + 1.6, q - 1.6, 7.7 + f * 3.9 + k * .34, 7.84 + f * 3.9 + k * .34, .4, .75, 'fbtu');
      m.g = G.SOLID;
      m.mat(L.WHITE, [40, 44, 48]);
      e.front(-q + 1, q - 1, .2, 3.8, .05);
      m.mat(L.GLASSDOOR, W, F.LIT | F.SHINY, 200);
      e.front(-q + 2, q - 2, .2, 3.6, .08, 0, 0, Math.round(q / 1.8), 1);
      m.mat(L.CONCRETE, [206, 206, 202]);
      for (let u = -q + 1; u <= q; u += 5) e.box(u - .35, u + .35, 0, 4.4, 0, 1.6, 'fblr', .4);
      e.box(-q, q, 3.9, 4.8, 0, 1.8, 'ftulr', .4);
    }
    m.mat(L.CEMENT, [186, 188, 188]);
    cap(m, POLY.HL, h);
    const E = edges(m, POLY.HL).sort((a, b) => (b.fx * .676 - b.fz * .737) - (a.fx * .676 - a.fz * .737))[0];
    m.mat(L.TIN, [150, 156, 158]);
    arcWall(E, -3, -12, 15.4, 9, 18.6, -.62, .62, 20, .8, 4);
    disk(E, -3, -12, 15.3, 18.55, .2, [170, 174, 176], 30);
    m.mat(L.WHITE, [226, 228, 226]);
    E.box(9.6, E.w, 4.8, 17.6, 0, 1.5, 'fblrtu');
    text(E, 'DHCT', 14.6, 14.4, 9, 1.55, RED, 200);
    text(E, 'CTU', 14.6, 12.6, 7.4, 1.55, RED, 200);
    text(E, 'HL', -3, 3.05, 9.6, 2.0, BL, 200);
    for (let i = 0; i < 5; i++) flag(E, (i < 3 ? -17 : 5) + i * 2, 3.6, 4.6, FC[(i + 2) % 6]);
    for (const u of [-12, 0, 12]) K.lamp(E.X(u, 4), 3.6, E.Z(u, 4), 12);
  }
  { // turtle hall: long shell roof over white fins
    const ax = -.6,
      az = .8,
      H = new Frame(m, -2020, 449, -ax, -az),
      Lh = 58,
      wd = t => 11.5 + 6.5 * Math.sin(Math.min(1, t * 1.15) * Math.PI * .86) - 5 * Math.max(0, t - .7),
      rh = t => 13.4 - 2.2 * t - 3 * t * t,
      n = 12;
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n, va = 4 - a * Lh, vb = 4 - b * Lh, wa = wd(a), wb = wd(b), ea = 4.6, eb = 4.6;
      for (const s of [-1, 1]) {
        m.mat(L.TILE, [206, 112, 74]);
        const A = [s * (wa + 1.6), ea, va], B = [s * (wb + 1.6), eb, vb], C = [0, rh(b), vb], D = [0, rh(a), va];
        s > 0 ? H.q(A, B, C, D, 0, 0, 2.4, 7) : H.q(B, A, D, C, 0, 0, 2.4, 7);
        m.mat(L.WOOD, [230, 226, 216]);
        s > 0 ? H.q(B, A, D, C, 0, 0, 2, 5, 130, 170) : H.q(A, B, C, D, 0, 0, 2, 5, 130, 170);
        m.mat(L.WHITE, [232, 232, 228]);
        const p = [s * wa, 0, va - 5], q = [s * wb, 0, vb - (i < n - 1 ? 5 : 2)];
        const up = (r, y) => [r[0], y, r[2]];
        s > 0 ? H.q(p, q, up(q, 5), up(p, 5), 0, 0, 1, 1) : H.q(q, p, up(p, 5), up(q, 5), 0, 0, 1, 1);
        if (i % 2) H.box(s * wa - .3, s * wa + .3, 0, 5.4, va - 6, va - 3, 'fblr');
      }
    }
    const f = -1, w0 = wd(.08);
    m.mat(L.WHITE, [236, 236, 232]);
    H.q([-w0, 0, f], [w0, 0, f], [w0, 5.2, f], [-w0, 5.2, f], 0, 0, 1, 1);
    H.q([-w0, 5.2, f], [w0, 5.2, f], [0, 13, f], [0, 13, f], 0, 0, 1, 1);
    m.mat(L.WHITE, [96, 104, 108]);
    for (let u = -8.5; u <= 8.5; u += .95) {
      const y = 5.8 + (8.9 - Math.abs(u)) * .62;
      H.box(u - .16, u + .16, 5.8, y, f, f + .35, 'flr');
    }
    m.mat(L.GLASSDOOR, W, F.LIT | F.SHINY, 200);
    H.front(-7, 7, .3, 3.9, f + .06, 0, 0, 4, 1);
    m.mat(L.WHITE, [226, 226, 222]);
    H.box(-6.4, 6.4, 4, 5.2, f, 6.6, 'fblrtu');
    for (const u of [-5.4, 5.4]) {
      H.box(u - .45, u + .45, 0, 4, 5.2, 6.2, 'fblr');
      K.solid(H, u - .45, u + .45, 5.2, 6.2);
    }
    text(H, 'RUA', 0, 3.66, 7.4, 6.66, RED, 190);
    for (let i = 0; i < 6; i++) flag(H, -5.2 + i * 2, 6.3, 7.4, FC[i], .8);
    m.mat(L.STONE, [214, 206, 196], F.WET);
    H.box(-10, 10, 0, .3, f, 8.6, 'flrt', .5);
    K.lamp(H.X(0, 9), 3.8, H.Z(0, 9), 14);
  }
  return K.fin(m, 'dhct', 2600);
}
function park() { // Lưu Hữu Phước park: the gate, a guitar laid out in the paving, statue garden, round pergola
  const m = new MB(-745, 95, 200, 40000),
    { fx, fz } = PARK,
    H = new Frame(m, ...PARK.gate, fx, fz),
    GR = [96, 58, 52],
    WH = [240, 242, 242];
  m.sd = 12;
  m.g = G.SOLID;
  for (const s of [-1, 1]) {
    m.mat(L.STONE, GR, F.SHINY);
    H.box(s * 8.4 - 1.5, s * 8.4 + 1.5, 0, 6.6, -1, 1, 'fblr', .4);
    m.mat(L.STONE, [60, 40, 38]);
    H.box(s * 8.4 - 1.8, s * 8.4 + 1.8, 0, .5, -1.3, 1.3, 'fblrt', .4);
    K.solid(H, s * 8.4 - 1.8, s * 8.4 + 1.8, -1.3, 1.3);
    m.mat(L.WHITE, [120, 136, 150], F.SHINY);
    for (const k of [-1, 1]) {
      H.q([s * 11.6 - .3, 5, k * 1.1], [s * 11.6 + .3, 5, k * 1.1], [s * 13.6 + .3, 9.6, k * 1.1], [s * 13.6 - .3, 9.6, k * 1.1], 0, 0, 1, 1);
      H.q([s * 11.6 + .3, 5, k * 1.1], [s * 11.6 - .3, 5, k * 1.1], [s * 13.6 - .3, 9.6, k * 1.1], [s * 13.6 + .3, 9.6, k * 1.1], 0, 0, 1, 1);
    }
    m.mat(L.WHITE, [252, 206, 60]);
    for (let i = 0; i < 5; i++) {
      const T = H.sub(s * 7.2 + (i % 2) * s * 1.6, 1.04, 1.4 + i * 1.05);
      for (let k = 0; k < 5; k++) {
        const a = k * 1.2566, p = (r, t) => [Math.sin(t) * r, Math.cos(t) * r, 0];
        T.q(p(.05, a - .6), p(.3, a - .32), p(.36, a + .1), p(.24, a + .42), 0, 0, 1, 1);
        T.q(p(.24, a + .42), p(.36, a + .1), p(.3, a - .32), p(.05, a - .6), 0, 0, 1, 1);
      }
    }
  }
  const slab = (a, b, y0, y1, d0, d1) => {
    for (const k of [1, -1]) {
      const S = H.sub(0, 0, 0, k);
      m.mat(L.WHITE, WH);
      S.q([-a, y0, d0], [a, y0, d0], [b, y1, d1], [-b, y1, d1], 0, 0, 1, 1);
    }
    for (const s of [-1, 1]) {
      const A = [s * a, y0, d0], B = [s * a, y0, -d0], C = [s * b, y1, -d1], D = [s * b, y1, d1];
      s > 0 ? H.q(A, B, C, D, 0, 0, 1, 1) : H.q(B, A, D, C, 0, 0, 1, 1);
    }
    H.top(-b, b, y1, -d1, d1);
    H.under(-a, a, y0, -d0, d0, 150);
  };
  slab(10.4, 15.2, 6.4, 7.6, 1.4, 2.6);
  m.mat(L.WHITE, WH);
  H.box(-14.6, 14.6, 7.6, 9.5, -2, 2, 'fblrt');
  slab(11, 12.6, 9.5, 11.3, 1.2, 1.7);
  m.mat(L.WHITE, [206, 210, 214]);
  for (let i = 0; i < 29; i++) {
    const u = -9.8 + i * .7;
    H.box(u - .1, u + .1, 5.6, 6.5, -1.7, 1.7, 'fblru');
  }
  for (const k of [1, -1]) {
    const S = H.sub(0, 0, 0, k);
    text(S, 'CV', 0, 9.1, 9.4, 1.72, [18, 150, 96], 230, .16);
    text(S, 'LHP', 0, 6.6, 15.6, 2.08, [196, 66, 34], 235, .16);
    K.led(m, [255, 170, 60], 235);
    S.box(-14.6, 14.6, 7.62, 7.72, 2.02, 2.06, 'f');
    K.led(m, [80, 170, 255], 235);
    S.box(-12.4, 12.4, 11.14, 11.24, 1.72, 1.76, 'f');
    m.sd = 12;
  }
  for (let i = 0; i < 13; i++) {
    const u = -12 + i * 2;
    flag(H.sub(u, 0, 11.3), 0, 0, i === 6 ? 3 : 1.7, FC[i % 6], .8);
  }
  for (const u of [-10, 0, 10]) K.lamp(H.X(u, 4), 4, H.Z(u, 4), 13, [1, .82, .6]);
  K.lamp(H.X(0, -6), 4, H.Z(0, -6), 13, [1, .82, .6]);
  // screens and stage steps
  for (const s of [-1, 1]) {
    const T = H.sub(s * 17.4, -4.6, 0);
    m.mat(L.METAL, [60, 64, 70]);
    for (const u of [-2.4, 2.4]) T.box(u - .1, u + .1, 0, 1.6, -.1, .1, 'fblr');
    poster(T, 0, 1.6, 6, 3, .1, 3 + s, 230);
    m.mat(L.WHITE, [40, 60, 96]);
    T.back(-3.1, 3.1, 1.5, 4.7, -.22);
    K.solid(T, -3, 3, -.3, .2);
  }
  // the guitar
  m.g = G.DECAL;
  m.sd = 0;
  m.mat(L.STONE, [222, 206, 184], F.WET);
  cap(m, GUITAR, .045, .5);
  m.mat(L.STONE, [176, 92, 76], F.WET);
  cap(m, NECK, .055, .5);
  m.mat(L.STONE, [92, 60, 52], F.WET);
  cap(m, BRIDGE, .065, .5);
  const rim = (p0, w, y, col) => {
    const p = orient(p0), n = p.length;
    m.mat(L.STONE, col, F.WET);
    const N = [];
    for (let i = 0; i < n; i += 2) {
      const a = [p[(i + n - 2) % n], p[(i + n - 1) % n]],
        c = [p[(i + 2) % n], p[(i + 3) % n]],
        dx = c[0] - a[0],
        dz = c[1] - a[1],
        l = Math.hypot(dx, dz);
      N.push([p[i], p[i + 1], p[i] - dz / l * w, p[i + 1] + dx / l * w]);
    }
    for (let i = 0; i < N.length; i++) {
      const a = N[i], b = N[(i + 1) % N.length];
      for (const [s, t] of [[a, b], [b, a]])
        m.quad(s[0], y, s[1], t[0], y, t[1], t[2], y, t[3], s[2], y, s[3], 0, 0, 3, .4);
    }
  };
  rim(GUITAR, 1.1, .06, [146, 74, 62]);
  {
    const ang = i => i / 30 * 6.2832;
    for (let i = 0; i < 30; i++)
      for (const [r0, r1, c] of [[0, 3.6, [70, 48, 44]], [3.6, 4.2, [236, 226, 208]], [4.8, 5.2, [146, 74, 62]]]) {
        m.mat(L.STONE, c, F.WET);
        const X = -716,
          Z = 131.5,
          P = (r, a) => [X + Math.cos(a) * r, Z + Math.sin(a) * r],
          [a, b, d, e] = [P(r0, ang(i)), P(r1, ang(i)), P(r1, ang(i + 1)), P(r0, ang(i + 1))];
        m.quad(a[0], .05, a[1], e[0], .05, e[1], d[0], .05, d[1], b[0], .05, b[1], 0, 0, .5, .5);
      }
  }
  {
    const dx = -fx, dz = -fz, s0 = [-672, 183.5];
    m.mat(L.WHITE, [236, 230, 216], F.SIGN, 90);
    for (let i = 0; i < 6; i++) {
      const o = -1.5 + i * .6, a = [s0[0] + dz * o, s0[1] - dx * o], b = [a[0] + dx * 78, a[1] + dz * 78], q = .035;
      m.quad(a[0] - dz * q, .075, a[1] + dx * q, a[0] + dz * q, .075, a[1] - dx * q, b[0] + dz * q, .075, b[1] - dx * q, b[0] - dz * q, .075, b[1] + dx * q);
      m.quad(a[0] + dz * q, .075, a[1] - dx * q, a[0] - dz * q, .075, a[1] + dx * q, b[0] - dz * q, .075, b[1] + dx * q, b[0] + dz * q, .075, b[1] - dx * q);
    }
  }
  m.g = G.SOLID;
  m.sd = 12;
  // bronze figure on a dark granite base
  {
    const S = new Frame(m, ...PARK.statue, fx, fz), BZ = [104, 74, 42];
    m.mat(L.STONE, [70, 66, 66], F.SHINY);
    for (let i = 0; i < 4; i++)
      S.box(-4.6 + i * .5, 4.6 - i * .5, i * .18, i * .18 + .18, -4.6 + i * .5, 4.6 - i * .5, 'fblrt', .4);
    m.mat(L.STONE, [120, 54, 50], F.SHINY);
    S.box(-1.5, 1.5, .72, 3.4, -1.5, 1.5, 'fblr', .4);
    S.box(-1.7, 1.7, 3.3, 3.6, -1.7, 1.7, 'fblrtu', .4);
    S.box(-1.7, 1.7, .72, 1.05, -1.7, 1.7, 'fblrt', .4);
    m.mat(L.WHITE, [220, 180, 84], F.SHINY);
    S.box(-.7, .7, 2, 2.7, 1.5, 1.54, 'f');
    K.solid(S, -4.4, 4.4, -4.4, 4.4);
    m.mat(L.WHITE, [92, 74, 54]);
    const p = (u, y, v) => [S.X(u, v), y, S.Z(u, v)],
      T = (P, r, n = 14) => m.tube(P.map(q => p(...q)), t => {
        const k = t * (r.length - 1), i = Math.min(r.length - 2, k | 0);
        return lerp(r[i], r[i + 1], k - i);
      }, n);
    for (const s of [-1, 1]) {
      T([[s * .4, 3.62, s * .05], [s * .39, 4.3, s * .04], [s * .36, 5, .03], [s * .3, 5.8, 0], [s * .26, 6.2, 0]], [.27, .26, .3, .36, .38]);
      m.ball(...p(s * .42, 3.7, .2 + s * .05), .26, 14, 7, .52);
    }
    // jacket: hem, waist, chest, shoulders, collar
    T([[0, 5.55, 0], [0, 5.62, 0], [0, 6.2, 0], [0, 6.75, .03], [0, 7.25, .02], [0, 7.52, 0], [0, 7.7, -.02], [0, 7.82, -.02]], [.02, .66, .58, .63, .68, .58, .34, .2], 20);
    for (const s of [-1, 1]) m.ball(...p(s * .6, 7.32, 0), .27, 14, 9);
    T([[-.66, 7.34, 0], [-.84, 6.8, -.04], [-.88, 6.3, .02], [-.84, 5.75, .14]], [.25, .22, .2, .16]);
    m.ball(...p(-.83, 5.6, .17), .16, 10, 7, 1.2);
    T([[.66, 7.34, 0], [.86, 6.75, .02], [.8, 6.32, .22], [.52, 6.4, .62]], [.25, .22, .2, .17]);
    m.ball(...p(.44, 6.44, .68), .16, 10, 7);
    m.cyl(S.X(0, 0), 7.7, S.Z(0, 0), .19, 8.1, .17, 12, false);
    m.ball(...p(0, 8.34, .03), .335, 20, 14, 1.24);
    m.ball(...p(0, 8.3, .33), .06, 8, 6, 1.4);
    for (const s of [-1, 1]) m.ball(...p(s * .335, 8.32, .02), .075, 8, 6, 1.4);
    m.mat(L.WHITE, [66, 52, 38]);
    m.ball(...p(0, 8.5, -.05), .36, 16, 10, .98);
    m.ball(...p(.08, 8.68, .13), .24, 12, 8, .62);
    for (const s of [-1, 1]) {
      const C = p(s * .135, 8.38, .345), A = [];
      for (let i = 0; i <= 12; i++) {
        const a = i / 12 * 6.2832;
        A.push(p(s * .135 + Math.cos(a) * .09, 8.38 + Math.sin(a) * .08, .35));
      }
      m.tube(A, .014, 5);
      T([[s * .06, 7.8, .24], [s * .2, 7.8, .23]], [.03, .1], 8);
      T([[s * .1, 7.72, .3], [s * .24, 7.2, .52], [s * .08, 6.5, .58]], [.05, .07, .03], 6);
    }
    m.ball(...p(0, 7.8, .25), .045, 8, 6);
    T([[.52, 6.66, .66], [.56, 6.3, .72], [.6, 5.6, .6], [.62, 5.2, .5]], [.1, .2, .26, .1], 12);
    m.mat(L.WHITE, [96, 66, 36]);
    T([[-.84, 5.5, .2], [-.84, 5.38, .2]], [.05, .05], 6);
    T([[-.84, 5.42, -.5], [-.84, 5.2, -.46], [-.84, 5.0, -.1], [-.84, 5.02, .3], [-.84, 5.1, .75], [-.84, 5.14, .95]], [.06, .17, .24, .17, .22, .08], 12);
    K.lamp(S.X(0, 4), 1.4, S.Z(0, 4), 10, [1, .86, .6]);
  }
  // round pergola
  {
    const [cx, cz] = PARK.ring;
    for (const [r, n] of [[8.6, 12], [12.4, 16]])
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.2832 + .1, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        m.mat(L.WHITE, [246, 246, 244]);
        m.cyl(x, 0, z, .27, 4.2, .27, 12, false);
        m.cyl(x, 0, z, .4, .3, .4, 12, true);
        K.solid(new Frame(m, x, z, 1, 0), -.28, .28, -.28, .28);
      }
    for (const r of [8.6, 12.4]) {
      const A = [];
      for (let i = 0; i <= 48; i++)
        A.push([cx + Math.cos(i / 48 * 6.2832) * r, 4.4, cz + Math.sin(i / 48 * 6.2832) * r]);
      m.mat(L.WHITE, [246, 246, 244]);
      m.tube(A, .26, 6);
    }
    for (let i = 0; i < 72; i++) {
      const a = i / 72 * 6.2832,
        T = new Frame(m, cx + Math.cos(a) * 10.5, cz + Math.sin(a) * 10.5, Math.cos(a), Math.sin(a));
      m.mat(L.WHITE, [240, 240, 238]);
      T.box(-.07, .07, 4.62, 5, -4, 4, 'fblrtu');
    }
    for (let i = 0; i < 4; i++)
      K.lamp(cx + Math.cos(i * 1.57) * 10.5, 3.6, cz + Math.sin(i * 1.57) * 10.5, 11, [1, .9, .72]);
  }
  return K.fin(m, 'luuhuuphuoc', 2000);
}
function lake(city) { // Hồ Xáng Thổi: red and white posts with chains, name stone
  const r = city.lake;
  if (!r) return null;
  const m = new MB(-826, -284, 200, 40000), RD = [196, 34, 30];
  m.g = G.SOLID;
  m.sd = 0;
  const P = [];
  let L0 = 0, tot = 0;
  const n = r.length;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n, dx = r[j] - r[i], dz = r[j + 1] - r[i + 1], l = Math.hypot(dx, dz);
    if (l < .05) continue;
    let nx = dz / l, nz = -dx / l;
    if ((r[i] + 826) * nx + (r[i + 1] + 284) * nz < 0) {
      nx = -nx;
      nz = -nz;
    }
    for (; L0 < l; L0 += 3.2)
      P.push([r[i] + dx * L0 / l + nx * .75, r[i + 1] + dz * L0 / l + nz * .75, nx, nz]);
    L0 -= l;
  }
  P.forEach((p, i) => {
    const [x, z] = p, q = P[(i + 1) % P.length];
    for (let k = 0; k < 5; k++) {
      m.mat(L.WHITE, k & 1 ? RD : [244, 242, 236]);
      m.cyl(x, k * .2, z, .1, k * .2 + .2, .1, 8, k === 4);
    }
    if (Math.hypot(q[0] - x, q[1] - z) > 5) return;
    m.mat(L.WHITE, [60, 60, 62]);
    m.tube([0, .25, .5, .75, 1].map(t => [lerp(x, q[0], t), .8 - Math.sin(t * Math.PI) * .22, lerp(z, q[1], t)]), .025, 4);
    const l = Math.hypot(q[0] - x, q[1] - z);
    K.solid(new Frame(m, (x + q[0]) / 2, (z + q[1]) / 2, p[2], p[3]), -l / 2, l / 2, -.12, .12);
  });
  {
    let b = null;
    for (const p of P)
      if (!b || Math.hypot(p[0] + 826, p[1] + 178) < Math.hypot(b[0] + 826, b[1] + 178)) b = p;
    const S = new Frame(m, b[0] + b[2] * 2.4, b[1] + b[3] * 2.4, b[2], b[3]);
    m.mat(L.STONE, [150, 140, 130], F.WET);
    S.box(-3.2, 3.2, 0, .5, -.7, .7, 'fblrt', .5);
    m.mat(L.STONE, [206, 186, 160]);
    S.box(-2.8, 2.8, .5, 2, -.4, .4, 'fblrt', .5);
    text(S, 'XT', 0, .6, 5.2, .42, RED, 120, .06);
    K.solid(S, -3.2, 3.2, -.7, .7);
    K.lamp(S.X(0, 2), 2.4, S.Z(0, 2), 8);
  }
  return K.fin(m, 'hoxangthoi', 900);
}
export function big(city, k) {
  K = k;
  return [xuanKhanh(), hungVuong(), lotte(), go(), museum(), stadium(), muongThanh(), campus(), park(), lake(city)];
}
