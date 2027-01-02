// The recognisable places: old market, footbridge, pier, temples, cathedral, night market gate and the great bridge.
import { blockMarks, senseCity } from './compounds.js';
import { airportMeshes } from './airport.js';
import { MB, Frame, F, G } from './mesh.js';
import { L } from './layers.js';
import { lantern } from './lantern.js';
import { Line, NIGHT, ring, bulge, LOTUS_AT } from './places.js';
import { big } from './big.js';
import { famous } from './famous.js';
import { roomMarks } from './rooms.js';
import { wire } from './tilegen.js';
import { hip, gable, temple, shapedBuilding } from './house.js';
import { pointAt } from './ground.js';
import { Rng, clamp, lerp } from './util.js';
import { bankFenceBoxes } from './cairang.js';
import { memorialMesh } from './ninhkieu.js';
import { xuanThuyMesh } from './xuanthuy.js';
import { hangDuaMesh } from './hangdua.js';
import { nguyenKimMesh } from './nguyenkim.js';
import { campMesh } from './campbuild.js';
import { sportsMeshes } from './sportsbuild.js';
import { localVenueMeshes } from './localvenuebuild.js';
import { cornerMeshes } from './cornerbuild.js';
const W = [255, 255, 255], TILE = [196, 92, 62];
let SOL, LT;
const fin = (m, name, max = 0) => {
  m.orient();
  const r = m.out(), A = new Int16Array(r.vb), my = (r.y0 + r.y1) / 2;
  let R = 0;
  for (let i = 0; i < r.nv; i++) {
    const x = A[i * 12] * r.sc, y = A[i * 12 + 1] * r.sc - my, z = A[i * 12 + 2] * r.sc;
    R = Math.max(R, x * x + y * y + z * z);
  }
  r.rad = Math.sqrt(R) + 1;
  r.name = name;
  r.max = max;
  return r;
};
const solid = (H, u0, u1, v0, v1) => SOL.push(H.X((u0 + u1) / 2, (v0 + v1) / 2), H.Z((u0 + u1) / 2, (v0 + v1) / 2), H.fx, H.fz, (u1 - u0) / 2, (v1 - v0) / 2);
const lamp = (x, y, z, r = 10, c = [1, .78, .48], ty = 1) => LT.push(x, y, z, ...c, r, ty);
const led = (m, col, g = 255, seed = 0) => {
  m.mat(L.WHITE, col, F.SIGN, g);
  m.sd = seed;
};
// wall whose top edge follows T(u), with arched openings [centre, half width, springing height]; bk = extra break points
function archWall(H, u0, u1, T, A, v0, v1, o = {}) {
  const top = typeof T === 'function' ? T : () => T, k = .33, y0 = o.y0 ?? 0, e = 1e-3;
  const seg = (a, b, ya, yb) => {
    const ta = top(a + e), tb = top(b - e);
    // a level middle part with thin wedges above and below keeps rows of brick straight under sloping tops
    const lo = Math.max(ya, yb), hi = Math.min(ta, tb), flat = hi > lo + .02,
      Q = (p, q, r, s, y0, y1, i, j) => {
        H.q([a, p, v1], [b, q, v1], [b, r, v1], [a, s, v1], a * k, y0 * k, b * k, y1 * k, i, j);
        H.q([b, q, v0], [a, p, v0], [a, s, v0], [b, r, v0], b * k, y0 * k, a * k, y1 * k, i - 10, j - 10);
      };
    if (!flat) Q(ya, yb, tb, ta, ya, ta, ya > .5 ? 235 : 190, 255);
    else {
      if (Math.abs(ya - yb) > .02) Q(ya, yb, lo, lo, Math.min(ya, yb), lo, 235, 235);
      Q(lo, lo, hi, hi, lo, hi, ya > .5 ? 235 : 190, 255);
      if (Math.abs(ta - tb) > .02) Q(hi, hi, tb, ta, hi, Math.max(ta, tb), 255, 255);
    }
    H.q([a, ta, v1], [b, tb, v1], [b, tb, v0], [a, ta, v0], 0, 0, (b - a) * k, (v1 - v0) * k);
  };
  const run = (a, b) => {
    const P = [a, b];
    for (const q of o.bk || []) if (q > a + .01 && q < b - .01) P.push(q);
    P.sort((p, q) => p - q);
    for (let i = 1; i < P.length; i++) {
      const n = Math.max(1, Math.ceil((P[i] - P[i - 1]) / (o.st || 3)));
      for (let j = 0; j < n; j++)
        seg(lerp(P[i - 1], P[i], j / n), lerp(P[i - 1], P[i], (j + 1) / n), y0, y0);
    }
    if (!o.ghost) solid(H, a, b, v0, v1);
  };
  let u = u0;
  for (const [c, r, h] of A) {
    if (c - r > u + .01) run(u, c - r);
    for (let i = 0; i < 10; i++) {
      const a = Math.PI * (1 - i / 10),
        b = Math.PI * (1 - (i + 1) / 10),
        ua = c + r * Math.cos(a),
        ub = c + r * Math.cos(b),
        ya = h + r * Math.sin(a),
        yb = h + r * Math.sin(b);
      seg(ua, ub, ya, yb);
      H.q([ua, ya, v0], [ub, yb, v0], [ub, yb, v1], [ua, ya, v1], 0, 0, .2, .2, 170, 200);
    }
    H.right(c - r, y0, h, v0, v1, 0, 0, .15, 1, 170, 220);
    H.left(c + r, y0, h, v0, v1, 0, 0, .15, 1, 170, 220);
    u = c + r;
  }
  if (u1 > u + .01) run(u, u1);
  H.left(u0, y0, top(u0 + e), v0, v1, 0, 0, .2, 2);
  H.right(u1, y0, top(u1 - e), v0, v1, 0, 0, .2, 2);
  for (const q of o.bk || []) {
    const a = top(q - e), b = top(q + e);
    if (a > b + .05) H.right(q, b, a, v0, v1, 0, 0, .2, .6);
    else if (b > a + .05) H.left(q, a, b, v0, v1, 0, 0, .2, .6);
  }
}
const band = (H, u0, u1, T, v0, v1, h, n = 8) => {
  const t = typeof T === 'function' ? T : () => T;
  for (let i = 0; i < n; i++) {
    const a = lerp(u0, u1, i / n), b = lerp(u0, u1, (i + 1) / n), e = (u1 - u0) * 1e-3, ta = t(a + e), tb = t(b - e);
    H.q([a, ta - h, v1], [b, tb - h, v1], [b, tb, v1], [a, ta, v1], 0, 0, .5, .1);
    H.q([a, ta, v1], [b, tb, v1], [b, tb, v0], [a, ta, v0], 0, 0, .5, .2);
    H.q([a, ta - h, v0], [b, tb - h, v0], [b, tb - h, v1], [a, ta - h, v1], 0, 0, .5, .2, 150, 150);
  }
  H.left(u0, t(u0 + 1e-3) - h, t(u0 + 1e-3), v0, v1);
  H.right(u1, t(u1 - 1e-3) - h, t(u1 - 1e-3), v0, v1);
};
const face = (H, u, y, v, r, n = 28) => {
  const m = H.m, c = m.v(H.X(u, v), y + H.y, H.Z(u, v), H.fx, 0, H.fz, .5, .5);
  let q = -1;
  for (let i = 0; i <= n; i++) {
    const t = i / n * 6.2832,
      a = m.v(H.X(u + Math.cos(t) * r, v), y + H.y + Math.sin(t) * r, H.Z(u + Math.cos(t) * r, v), H.fx, 0, H.fz, .5, .5);
    if (i) m.tri(c, q, a);
    q = a;
  }
};
const urn = (H, u, v, y, s) => {
  const m = H.m, x = H.X(u, v), z = H.Z(u, v), Y = y + H.y;
  m.cyl(x, Y, z, .34 * s, Y + .18 * s, .34 * s, 8, true);
  m.cyl(x, Y + .18 * s, z, .13 * s, Y + .6 * s, .34 * s, 8, false);
  m.cyl(x, Y + .6 * s, z, .34 * s, Y + .95 * s, .2 * s, 8, false);
  m.cyl(x, Y + .95 * s, z, .2 * s, Y + 1.45 * s, .02, 8, false);
};
const label = (H, ly, row, u, y, w, v, g = 150) => {
  const m = H.m;
  m.mat(L.METAL, [90, 80, 70]);
  H.box(u - w / 2 - .06, u + w / 2 + .06, y - .06, y + w / 4 + .06, v - .12, v, 'fblrtu');
  m.mat(ly, W, F.SIGN, g);
  H.front(u - w / 2, u + w / 2, y, y + w / 4, v + .012, .002, .752 - row * .25, .998, .998 - row * .25);
};

function footbridge(city) {
  const q = city.places.foot,
    m = new MB(q.P[q.n >> 1][0], q.P[q.n >> 1][1], 220, 60000),
    n = Math.ceil(q.L / 2),
    WH = [240, 242, 244],
    P = [];
  for (let i = 0; i <= n; i++) {
    const s = q.L * i / n, p = q.at(s);
    p.s = s;
    p.w = bulge(q, s);
    P.push(p);
  }
  const pt = (p, d, y) => [p.x + p.nx * d, p.y + y, p.z + p.nz * d],
    Q = (a, b, d0, y0, d1, y1, k = [0, 0, 1, 1], ...ao) => m.quad(...pt(b, d0(b), y0), ...pt(a, d0(a), y0), ...pt(a, d1(a), y1), ...pt(b, d1(b), y1), ...k, ...ao);
  for (let i = 1; i <= n; i++) {
    const a = P[i - 1], b = P[i], u0 = a.s / 3, u1 = b.s / 3;
    m.sd = 0;
    m.g = G.SOLID;
    m.mat(L.WOOD, [222, 196, 164], F.WET);
    m.quad(...pt(a, -a.w, 0), ...pt(b, -b.w, 0), ...pt(b, b.w, 0), ...pt(a, a.w, 0), u0, 0, u1, a.w * .66);
    for (const s of [1, -1]) {
      const w = k => p => s * (p.w + k),
        S = (d0, y0, d1, y1, k, ...ao) => s < 0 ? Q(a, b, d0, y0, d1, y1, k, ...ao) : Q(b, a, d0, y0, d1, y1, k, ...ao),
        low = Math.min(a.y, b.y);
      m.mat(L.WHITE, WH, F.SHINY);
      S(w(0), .16, w(0), 0, [0, 0, 1, 1]);
      S(w(.26), .16, w(0), .16);
      S(w(.26), .16, w(.26), -.5, [0, 0, 1, 1], 225, 255);
      S(p => s * p.w * .42, -1.25, w(.26), -.5, [0, 0, 1, 1], 130, 190);
      led(m, [255, 255, 255], 255, 254);
      S(w(.29), .1, w(.29), -.02);
      m.sd = 0;
      m.mat(L.WHITE, [206, 212, 218], F.SHINY);
      const e = i % 1 === 0;
      for (const [h, o, r] of [[1.12, .34, .04], [.9, .3, .013], [.7, .26, .013], [.5, .22, .013], [.32, .18, .013]]) {
        S(w(o + r), h - r, w(o + r), h + r);
        S(w(o + r), h + r, w(o - r), h + r);
        S(w(o - r), h + r, w(o - r), h - r);
      }
      led(m, [255, 255, 255], 200, 254);
      S(w(.31), 1.07, w(.35), 1.07);
      S(w(.3), 1.1, w(.3), 1.06);
      m.sd = 0;
      m.mat(L.WHITE, WH, F.SHINY);
      const c = pt(b, s * (b.w + .12), .1), d = pt(b, s * (b.w + .34), 1.12);
      m.tube([c, d], .035, 5, 1, 1);
      if (a.y < 1.4) {
        m.mat(L.CEMENT, [216, 212, 204]);
        S(w(.24), -a.y - .3, w(.24), -.4, [0, 0, 1, 1], 150, 230);
      }
    }
    m.mat(L.WHITE, [206, 210, 214]);
    m.quad(...pt(a, -a.w * .42, -1.25), ...pt(a, a.w * .42, -1.25), ...pt(b, b.w * .42, -1.25), ...pt(b, -b.w * .42, -1.25), 0, 0, 1, 1, 120, 120);
  }
  for (let s = 34; s < q.L - 22; s += 24.5) {
    const p = q.at(s);
    if (p.y < 2.4) continue;
    const w = bulge(q, s);
    m.mat(L.CEMENT, [222, 220, 214]);
    m.cyl(p.x, -7, p.z, 1.7, -.7, 1.55, 14, true, 3, 2);
    m.mat(L.WHITE, [236, 238, 240], F.SHINY);
    m.cyl(p.x, -.7, p.z, .72, p.y - 3, .6, 12, false);
    for (const o of [1, -1])
      m.tube([[p.x, p.y - 3.3, p.z], [p.x + p.nx * o * w * .35, p.y - 2.3, p.z + p.nz * o * w * .35], [p.x + p.nx * o * w * .74, p.y - .85, p.z + p.nz * o * w * .74]], t => .42 - .14 * t, 8);
  }
  // the two great lotus frames: a crown of bent light rods, petals drawn in light, a bright stem
  for (const [k, c] of LOTUS_AT.entries()) {
    const p = q.at(c), T = (r, a, y) => [p.x + Math.cos(a) * r, p.y + y, p.z + Math.sin(a) * r], n = 26, neon = (col, sd) => led(m, col, 255, sd);
    m.g = G.SOLID;
    m.sd = 0;
    m.mat(L.WHITE, [236, 238, 242], F.SHINY);
    m.cyl(p.x, p.y + .5, p.z, .4, p.y + 2.5, .26, 14, false);
    m.cyl(p.x, p.y + 2.5, p.z, .26, p.y + 3.1, .85, 14, true);
    for (let i = 0; i < 6; i++) { // branches carrying the crown
      const a = i * Math.PI / 3 + .2;
      m.tube([T(.2, a, 2.3), T(2.6, a, 3), T(6.05, a, 2.95)], .07, 6);
    }
    m.g = G.DETAIL;
    neon([90, 240, 255], 0);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      m.tube([T(.42, a, .6), T(.3, a, 2.3), T(.88, a, 3.1)], .035, 4);
    }
    const rod = i => i % 3 ? i % 3 === 1 ? 1.25 : .85 : 1.9;
    for (let i = 0; i < n; i++) {
      const a = i / n * 2 * Math.PI, h = rod(i);
      neon([255, 255, 255], 254);
      m.tube([T(5.7, a, 2.5), T(6.3, a, 3.4), T(6.75, a, 4.4), T(6.95, a, 4.6 + h)], .055, 5);
      neon([255, 246, 214], 0);
      m.ball(...T(6.96, a, 4.68 + h), .13, 8, 6);
    }
    for (const [r, y, w] of [[5.72, 2.55, .06], [6.3, 3.4, .04], [6.76, 4.4, .04]]) {
      neon(w > .05 ? [255, 90, 190] : [255, 255, 255], w > .05 ? 0 : 254);
      m.tube(Array.from({ length: 41 }, (_, i) => T(r, i / 40 * 2 * Math.PI, y)), w, 5);
    }
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 + k * .3, up = i & 1, y1 = up ? 5.7 : 4.3, r1 = up ? 3.6 : 5.2, w = .3;
      for (const [f, col] of [[1, up ? [255, 200, 70] : [255, 120, 60]], [.55, up ? [255, 120, 170] : [255, 220, 110]]])
        for (const s of [-1, 1])
          m.sd = 0, neon(col, 0), m.tube([T(.8, a, 3.1), T(lerp(.8, r1, .35), a + s * w * f * 1.5, lerp(3.1, y1, .22)), T(lerp(.8, r1, .7), a + s * w * f, lerp(3.1, y1, .6)), T(r1 * (f < 1 ? .86 : 1), a, f < 1 ? lerp(3.1, y1, .8) : y1)], .04, 4);
      // thin translucent skin so the flower reads by day as well
      m.sd = 0;
      m.mat(L.WHITE, up ? [255, 206, 224] : [255, 176, 206], F.SHINY);
      const A = T(.8, a, 3.08), B = T(lerp(.8, r1, .55), a - w * .8, lerp(3.08, y1, .4)), C = T(r1 * .97, a, y1 - .05), D = T(lerp(.8, r1, .55), a + w * .8, lerp(3.08, y1, .4));
      m.quad(...A, ...B, ...C, ...D, 0, 0, 1, 1);
      m.quad(...D, ...C, ...B, ...A, 0, 0, 1, 1);
    }
    m.sd = 0;
    lamp(p.x, p.y + 3.4, p.z, 15, k ? [1, .5, .8] : [1, .62, .5]);
    lamp(p.x + p.nx * 9, .6, p.z + p.nz * 9, 13, [.8, .4, 1]);
    lamp(p.x - p.nx * 9, .6, p.z - p.nz * 9, 13, [.8, .4, 1]);
  }
  // violet light under the edge of the deck, all the way across
  for (let i = 1; i <= n; i++) {
    const a = P[i - 1], b = P[i];
    if (Math.min(a.y, b.y) < 1.2) continue;
    m.g = G.DETAIL;
    for (const s of [1, -1]) {
      const w = o => v => s * (v.w + o), S = (d0, y0, d1, y1) => s < 0 ? Q(a, b, d0, y0, d1, y1) : Q(b, a, d0, y0, d1, y1);
      led(m, [206, 70, 255], 255, 0);
      S(w(.3), -.22, w(.3), -.42);
      led(m, [255, 250, 255], 255, 0);
      const c = pt(b, s * (b.w + .32), -.12);
      m.ball(...c, .07, 6, 4);
    }
    m.sd = 0;
  }
  // lotus lanterns floating beside the bridge
  for (const [s, d, r, col] of [[62, 15, 1.5, [255, 90, 200]], [80, 21, 1.15, [255, 70, 80]], [112, 19, 1.3, [120, 255, 200]], [132, 16, 1.6, [255, 110, 230]], [150, 24, 1.1, [255, 200, 90]], [176, 18, 1.35, [150, 130, 255]]]) {
    const p = q.at(s, d);
    m.g = G.DETAIL;
    for (let ring = 0; ring < 2; ring++)
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * 2 * Math.PI + ring * .35, T = (R, o, y) => [p.x + Math.cos(a + o) * R * r, -1.3 + y * r, p.z + Math.sin(a + o) * R * r], f = ring ? .62 : 1;
        led(m, ring ? [255, 236, 240] : col, 190, 0);
        const A = T(.2, 0, .05), B = T(.7 * f, -.3, .32 + ring * .25), C = T(1.05 * f, 0, .72 + ring * .42), D = T(.7 * f, .3, .32 + ring * .25);
        m.quad(...A, ...B, ...C, ...D, 0, 0, 1, 1);
        m.quad(...D, ...C, ...B, ...A, 0, 0, 1, 1);
      }
    led(m, [255, 226, 120], 230, 0);
    m.ball(p.x, -1.3 + .5 * r, p.z, .24 * r, 10, 6);
    m.sd = 0;
    lamp(p.x, -.2, p.z, 6, col.map(v => v / 255));
  }
  // portal signs at both ends
  for (const [s, dir] of [[q.L - 8, 1], [16.5, -1]]) {
    const p = q.at(s), H = new Frame(m, p.x, p.z, p.ux * dir, p.uz * dir);
    H.y = p.y;
    m.g = G.SOLID;
    m.mat(L.WHITE, WH, F.SHINY);
    for (const o of [-4.1, 4.1]) { H.box(o - .16, o + .16, -1, 4.5, -.16, .16, 'fblr'); }
    const A = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14 * 2 - 1;
      A.push([H.X(t * 4.1, 0), H.y + 4.5 + 1.1 * (1 - t * t), H.Z(t * 4.1, 0)]);
    }
    m.tube(A, .13, 8);
    led(m, [255, 255, 255], 255, 254);
    m.tube(A.map(v => [v[0], v[1] + .16, v[2]]), .035, 5);
    m.sd = 0;
    m.g = G.DETAIL;
    label(H, L.LAB1, 0, 0, 3.55, 4.8, .12, 200);
    label(H.sub(0, 0, 0, -1), L.LAB1, 0, 0, 3.55, 4.8, .12, 200);
  }
  for (let s = 8; s < q.L; s += 13) {
    const p = q.at(s);
    lamp(p.x, 4, p.z, 10.5, s % 26 < 13 ? [.86, .66, 1] : [1, .72, .82]);
  }
  {
    const e = q.at(q.L - 4);
    lamp(e.x + e.ux * 9, 3.5, e.z + e.uz * 9, 14, [1, .8, .56]);
    lamp(e.x + e.ux * 24, 3.5, e.z + e.uz * 24, 13, [1, .8, .56]);
  }
  return fin(m, 'caudibo');
}
function pier(city) {
  const q = city.places.quay,
    c = q.at(280.5, 5.2),
    m = new MB(c.x, c.z, 500, 12000),
    H = new Frame(m, c.x, c.z, c.nx, c.nz);
  m.sd = 2;
  m.g = G.SOLID;
  m.mat(L.STONE, [226, 218, 208], F.WET);
  H.box(-6.4, 6.4, 0, .2, -3.2, 3.3, 'fblrt', .5);
  m.mat(L.PLASTER, [250, 244, 230]);
  for (const u of [-6, -2, 2, 6])
    for (const v of [-2.9, 2.9]) {
      H.box(u - .17, u + .17, .2, 3.5, v - .17, v + .17, 'fblr');
      H.box(u - .24, u + .24, .2, .6, v - .24, v + .24, 'fblrt');
      solid(H, u - .2, u + .2, v - .2, v + .2);
    }
  H.box(-6.3, 6.3, 3.3, 3.62, -3.2, 3.2, 'fblru', .33);
  hip(H, -6.3, 6.3, 3.6, -3.2, 3.2, 1.5, L.TILE, TILE, 1.1);
  m.g = G.SOLID;
  m.mat(L.PLASTER, [250, 244, 230]);
  H.box(-3.2, 3.2, 4.5, 5.5, -1.1, 1.1, 'fblr', .33);
  hip(H, -3.2, 3.2, 5.5, -1.1, 1.1, 1.1, L.TILE, TILE, .7);
  m.g = G.DETAIL;
  label(H, L.LAB0, 2, 0, 3.0, 5.6, 4.55, 190);
  label(H.sub(0, 0, 0, -1), L.LAB0, 2, 0, 3.0, 5.6, 4.55, 190);
  m.g = G.SOLID;
  m.mat(L.WOOD, [186, 130, 84]);
  H.box(-5.4, -2.6, .2, 2.7, -2, .6, 'fblrt', .5);
  m.mat(L.WINB, W, F.LIT);
  H.front(-5.1, -2.9, 1.1, 2.3, .62, 0, 0, 2, 1);
  solid(H, -5.4, -2.6, -2, .6);
  m.mat(L.WOOD, [170, 116, 74]);
  for (const u of [.2, 2.6]) {
    H.box(u - .9, u + .9, .55, .64, -1.3, -.8, 'fblrtu');
    H.box(u - .8, u - .7, .2, .55, -1.3, -.8, 'fblr');
    H.box(u + .7, u + .8, .2, .55, -1.3, -.8, 'fblr');
  }
  led(m, [255, 232, 180]);
  for (const u of [-4, 0, 4]) H.box(u - .3, u + .3, 3.24, 3.3, -.12, .12, 'fblru');
  m.sd = 2;
  lamp(c.x, 3, c.z, 11);
  // gangway and floating pontoon
  m.g = G.SOLID;
  m.mat(L.METAL, [170, 176, 180], F.SHINY);
  const v0 = -4.7, v1 = -11.8;
  H.q([-1.2, .2, v0], [1.2, .2, v0], [1.2, -.42, v1], [-1.2, -.42, v1], 0, 0, 1, 3);
  H.q([1.2, .12, v0], [-1.2, .12, v0], [-1.2, -.5, v1], [1.2, -.5, v1], 0, 0, 1, 3, 120, 120);
  H.q([1.2, .2, v0], [-1.2, .2, v0], [-1.2, -.42, v1], [1.2, -.42, v1], 0, 0, 1, 3);
  m.mat(L.WHITE, [236, 238, 240], F.SHINY);
  for (const u of [-1.2, 1.2]) {
    for (const h of [.5, .95])
      m.tube([[H.X(u, v0), .2 + h, H.Z(u, v0)], [H.X(u, v1), -.42 + h, H.Z(u, v1)]], .03, 5);
    for (let i = 0; i <= 5; i++) {
      const v = lerp(v0, v1, i / 5), y = lerp(.2, -.42, i / 5);
      m.tube([[H.X(u, v), y, H.Z(u, v)], [H.X(u, v), y + .95, H.Z(u, v)]], .025, 5);
    }
  }
  m.mat(L.METAL, [52, 104, 156], F.SHINY);
  H.box(-20, 20, -1.7, -.5, -16.3, -11.6, 'fblr', .4);
  m.mat(L.WOOD, [172, 158, 142], F.WET);
  H.top(-20, 20, -.48, -16.3, -11.6, 0, 0, 14, 2);
  m.mat(L.WHITE, [246, 190, 40]);
  H.box(-20, 20, -.5, -.4, -16.3, -16.1, 'fbtlr');
  H.box(-20, -1.4, -.5, -.4, -11.8, -11.6, 'fbtlr');
  H.box(1.4, 20, -.5, -.4, -11.8, -11.6, 'fbtlr');
  m.mat(L.WHITE, [30, 30, 32]);
  for (let u = -19; u < 20; u += 3.8)
    m.cyl(H.X(u, -16.35), -1.2, H.Z(u, -16.35), .34, -.62, .34, 10, true);
  for (const u of [-13, 13]) {
    m.mat(L.METAL, [210, 214, 216], F.SHINY);
    for (const p of [-3, 3])
      for (const v of [-15.4, -12.6])
        H.box(u + p - .05, u + p + .05, -.48, 2.1, v - .05, v + .05, 'fblr');
    gable(H, u - 3.2, u + 3.2, 2.1, -15.6, -12.4, .7, 1, L.TIN, [60, 130, 176], .4, null);
    led(m, [255, 236, 190]);
    H.box(u - 2, u + 2, 2, 2.06, -14.05, -13.95, 'fblru');
    m.sd = 2;
    lamp(H.X(u, -14), 2, H.Z(u, -14), 9);
  }
  return fin(m, 'bentau', 1600);
}
function letters(city) {
  const q = city.places.quay,
    c = q.at(326, 4),
    m = new MB(c.x, c.z, 1000, 4000),
    H = new Frame(m, c.x, c.z, c.nx, c.nz);
  m.g = G.SOLID;
  m.mat(L.STONE, [236, 230, 222], F.WET);
  H.box(-9.6, 9.6, 0, .42, -.5, .6, 'fblrt', .5);
  solid(H, -9.6, 9.6, -.5, .6);
  led(m, [120, 220, 255], 220);
  H.box(-9.5, 9.5, .3, .36, .6, .62, 'f');
  m.sd = 0;
  m.g = G.CUT;
  const h = 3.75, y = .22, w = 10;
  for (let i = 0; i < 9; i++) {
    const v = -.2 + i * .04, fr = i === 8, bk = i === 0;
    m.mat(L.LAB2, fr || bk ? [232, 30, 44] : [150, 14, 26], fr || bk ? F.SIGN : 0, fr ? 210 : bk ? 120 : 0);
    for (const [u, a, b] of [[-9.1, .625, 1], [.9, .25, .625]]) {
      if (!bk) H.front(u, u + w, y - .02, y - .02 + h, v, 0, a, 1, b);
      if (bk) H.back(u, u + w, y - .02, y - .02 + h, v, 1, a, 0, b);
    }
  }
  lamp(H.X(-4, 2), 1.5, H.Z(-4, 2), 8, [1, .3, .3]);
  lamp(H.X(4, 2), 1.5, H.Z(4, 2), 8, [1, .3, .3]);
  return fin(m, 'chu', 700);
}
function gate(city) {
  const q = city.places.night,
    p = q.at(1.2),
    m = new MB(p.x, p.z, 1000, 6000),
    H = new Frame(m, p.x, p.z, -p.ux, -p.uz);
  m.g = G.SOLID;
  for (const s of [-1, 1]) {
    m.mat(L.WHITE, [176, 28, 24], F.SHINY);
    H.box(s * 5 - .32, s * 5 + .32, 0, 6.6, -.32, .32, 'fblr');
    m.mat(L.STONE, [226, 218, 208]);
    H.box(s * 5 - .5, s * 5 + .5, 0, .8, -.5, .5, 'fblrt', .5);
    solid(H, s * 5 - .5, s * 5 + .5, -.5, .5);
    m.mat(L.WHITE, [236, 184, 66], F.SHINY);
    H.box(s * 5 - .4, s * 5 + .4, 6.2, 6.6, -.4, .4, 'fblrtu');
    hip(H, s * 5 - .7, s * 5 + .7, 6.6, -.7, .7, .7, L.TILE, TILE, .5);
    m.g = G.SOLID;
    for (const y of [2.4, 3.6]) {
      const u = s * 4.28;
      lantern(m, H.X(u, .5), y + .3, H.Z(u, .5), .32, { up: .22 });
      m.mat(L.WHITE, [226, 170, 62], F.SHINY);
      H.box(Math.min(u, s * 4.7) - .02, Math.max(u, s * 4.7), y + .76, y + .8, .48, .52, 'fblrtu');
      H.box(s * 4.68 - .02, s * 4.68 + .02, y + .76, y + .8, .3, .52, 'fblrtu');
    }
  }
  m.mat(L.WHITE, [176, 28, 24], F.SHINY);
  H.box(-4.7, 4.7, 4.55, 4.75, -.16, .16, 'fblrtu');
  m.g = G.DETAIL;
  label(H, L.LAB0, 3, 0, 4.8, 8, .1, 230);
  label(H.sub(0, 0, 0, -1), L.LAB0, 3, 0, 4.8, 8, .1, 230);
  m.g = G.SOLID;
  hip(H, -4.4, 4.4, 6.95, -.5, .5, .55, L.TILE, TILE, .45);
  led(m, [255, 214, 110]);
  H.box(-4.8, 4.8, 6.86, 6.93, -.98, -.94, 'fblr');
  H.box(-4.8, 4.8, 6.86, 6.93, .94, .98, 'fblr');
  lamp(p.x, 4, p.z, 12, [1, .6, .36]);
  return fin(m, 'chodem', 900);
}
const ringFace = (H, u, y, v, r0, r1) => {
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * 6.2832, b = (i + 1) / 20 * 6.2832, P = (t, r) => [u + Math.cos(t) * r, y + Math.sin(t) * r, v];
    H.q(P(a, r1), P(b, r1), P(b, r0), P(a, r0), 0, 0, .1, .1);
  }
};
function mall(city) {
  const g = city.G.find(q => q.k[0] >> 4 === 5);
  if (!g) return null;
  const m = new MB(-205, -80, 300, 30000);
  senseCity(m, g.p, { solid, lamp });
  return fin(m, 'sence', 0);
}
// Can Tho bridge: always visible on the horizon; the real road deck comes from the map tiles when close
function canTho(city) {
  const B = city.E.filter(e => city.names[e.name] === 'Cầu Cần Thơ' && e.L > 1500);
  if (!B.length) return null;
  const e = B[0],
    o = B[1],
    a = pointAt(e, 0),
    ex = o ? o.x[o.n - 1] : a.x,
    ez = o ? o.z[o.n - 1] : a.z,
    off = ((ex - a.x) * -a.uz + (ez - a.z) * a.ux) / 2,
    mid = pointAt(e, e.L / 2),
    m = new MB(mid.x, mid.z, 20, 20000),
    P = (s, d = 0) => {
      const p = pointAt(e, s);
      return { x: p.x - p.uz * (off + d), z: p.z + p.ux * (off + d), y: p.y, ux: p.ux, uz: p.uz };
    },
    C = [220, 220, 214];
  let s0 = 0, s1 = 0;
  for (let i = 0; i < e.n; i++) if (e.h[i] > 40) {
    if (!s0) s0 = e.s[i];
    s1 = e.s[i];
  }
  const c = (s0 + s1) / 2, ta = c - 275, tb = c + 275;
  m.g = G.SOLID;
  m.sd = 0;
  const n = 70;
  let p = P(0);
  for (let i = 1; i <= n; i++) {
    const q = P(e.L * i / n), pt = (r, d, y) => [r.x - r.uz * d, r.y + y, r.z + r.ux * d];
    m.mat(L.WHITE, C);
    for (const s of [1, -1]) {
      const A = s > 0 ? p : q, D = s > 0 ? q : p;
      m.quad(...pt(D, 12.6 * s, -2.8), ...pt(A, 12.6 * s, -2.8), ...pt(A, 12.6 * s, -.4), ...pt(D, 12.6 * s, -.4));
      led(m, [255, 196, 120], 110);
      m.quad(...pt(D, 12.75 * s, -.2), ...pt(A, 12.75 * s, -.2), ...pt(A, 12.75 * s, .5), ...pt(D, 12.75 * s, .5));
      m.quad(...pt(A, 12.7 * s, -.2), ...pt(D, 12.7 * s, -.2), ...pt(D, 12.7 * s, .5), ...pt(A, 12.7 * s, .5));
      m.mat(L.WHITE, C);
    }
    m.mat(L.WHITE, [120, 120, 124]);
    m.quad(...pt(p, 12.6, -.45), ...pt(p, -12.6, -.45), ...pt(q, -12.6, -.45), ...pt(q, 12.6, -.45));
    m.mat(L.WHITE, [170, 170, 164]);
    m.quad(...pt(p, -12.6, -2.8), ...pt(p, 12.6, -2.8), ...pt(q, 12.6, -2.8), ...pt(q, -12.6, -2.8));
    p = q;
  }
  m.mat(L.WHITE, C);
  for (let s = 60; s < e.L - 40; s += 50) {
    if (s > ta + 20 && s < tb - 20 || Math.abs(s - ta) < 25 || Math.abs(s - tb) < 25) continue;
    const q = P(s);
    if (q.y < 5) continue;
    for (const d of [-7, 7]) m.cyl(q.x - q.uz * d, -6, q.z + q.ux * d, 1.7, q.y - 2.8, 1.7, 8, false);
  }
  for (const s of [ta, tb]) {
    const q = P(s), pt = (d, y) => [q.x - q.uz * d, y, q.z + q.ux * d];
    m.mat(L.WHITE, C);
    m.cyl(q.x, -8, q.z, 22, 2.5, 20, 16, true);
    for (const d of [1, -1])
      m.tube([pt(18 * d, 0), pt(17 * d, 38), pt(9 * d, 80), pt(1.5 * d, 118)], t => 3.9 - t, 4);
    m.tube([pt(0, 112), pt(0, 140), pt(0, 166)], 3.6, 4);
    m.tube([pt(-16, 35), pt(16, 35)], 2.2, 4);
    led(m, [255, 40, 30], 255);
    m.cyl(q.x, 166, q.z, 1.6, 169, 1.6, 6, true);
    m.sd = 0;
    for (const dir of [1, -1])
      for (let i = 0; i < 9; i++) {
        const D = P(clamp(s + dir * (34 + i * 27), 0, e.L)), y = 100 + i * 7;
        for (const k of [12, -12]) {
          m.mat(L.WHITE, [214, 206, 176]);
          m.tube([[D.x - D.uz * k, D.y, D.z + D.ux * k], pt(0, y)], .62, 3);
        }
      }
  }
  return fin(m, 'caucantho');
}
export function landmarks(city, airport) {
  SOL = [];
  LT = [];
  const fam = famous({ fin, solid, lamp, led, face, ringFace, archWall, band });
  const list = [
    ...fam.list,
    ...airportMeshes({ fin, lamp }, airport),
    fin(campMesh({ solid, lamp }), 'doanh-trai-vo-van-kiet', 1000),
    ...sportsMeshes({ fin, solid, lamp }),
    ...localVenueMeshes({ fin, solid, lamp }),
    ...cornerMeshes({ fin, solid, lamp }),
    footbridge(city),
    pier(city),
    letters(city),
    fin(memorialMesh({ solid, lamp }), 'tuong-dai-ho-chi-minh', 1000),
    fin(xuanThuyMesh({ solid, lamp }), 'goc-xuan-thuy-duong-so-3', 800),
    fin(hangDuaMesh({ solid, lamp }), 'cho-dem-hang-dua', 900),
    fin(nguyenKimMesh({ solid, lamp }), 'dien-may-nguyen-kim', 1100),
    gate(city),
    mall(city),
    canTho(city),
    ...big(city, { fin, solid, lamp, led, face }),
    ...roomMarks({ fin, SOL, LT }),
    ...blockMarks(city, { fin, solid, lamp })
  ].filter(Boolean);
  const bank = city.h.caiRang?.bank;
  if (bank) {
    const [fx, fz] = bank.front;
    const H = new Frame(null, bank.x + fx * bank.podiumDepth / 2, bank.z + fz * bank.podiumDepth / 2, fx, fz);
    for (const [a, b, c, d] of bankFenceBoxes(bank)) solid(H, a - .2, b + .2, c - .2, d + .2);
  }
  return { list, lights: new Float32Array(LT), solids: new Float32Array(SOL), floors: new Float32Array(fam.floors) };
}
