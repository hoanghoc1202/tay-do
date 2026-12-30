// The recognisable places: old market, footbridge, pier, temples, cathedral, night market gate and the great bridge.
import { blockMarks, senseCity } from './compounds.js';
import { MB, Frame, F, G } from './mesh.js';
import { L } from './layers.js';
import { Line, NIGHT, ring, bulge } from './places.js';
import { big } from './big.js';
import { roomMarks } from './rooms.js';
import { wire } from './tilegen.js';
import { hip, gable, temple, shapedBuilding } from './house.js';
import { pointAt } from './ground.js';
import { Rng, clamp, lerp } from './util.js';
import { bankFenceBoxes } from './cairang.js';
import { memorialMesh } from './ninhkieu.js';
const W = [255, 255, 255], TILE = [196, 92, 62];
let SOL, LT;
const fin = (m, name, max = 0) => {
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

function market() {
  const m = new MB(11, 223.4, 500, 60000),
    H = new Frame(m, 11, 223.4, .1245, -.9922),
    hw = 8.3,
    hl = 27.2,
    we = 17,
    Y = [232, 184, 104],
    T = [250, 244, 232],
    STO = [214, 206, 196];
  m.sd = 11;
  m.g = G.SOLID;
  m.mat(L.STONE, STO, F.WET);
  H.box(-hw - 1.1, hw + 1.1, -.2, .24, -hl - 1.4, hl + 1.4, 'fblrt', .33);
  H.box(-we - 1, -hw - 1.1, -.2, .24, -11.4, 11, 'fblt', .33);
  m.mat(L.FLOORA, [206, 196, 186], F.WET);
  m.mat(L.CEMENT, [196, 176, 156], F.WET);
  H.top(-hw, hw, .26, -hl, hl, 0, 0, 6, 18, 150);
  H.top(-we, -hw, .26, -10.4, 10, 0, 0, 3, 7, 150);
  const walls = (fr, n, w, r, spr, top, gate) => {
    const A = [];
    for (let i = 0; i < n; i++) {
      const c = -w / 2 + (i + .5) * w / n;
      if (gate && Math.abs(c) > .1 && Math.abs(c) < 6) continue;
      A.push([c, r, spr]);
    }
    m.g = G.SOLID;
    m.mat(L.PLASTER, Y);
    archWall(fr, -w / 2, w / 2, top, A, -.36, 0, { y0: .24 });
    m.mat(L.PLASTER, T);
    fr.box(-w / 2, w / 2, top - .3, top, 0, .22, 'fltru', .33);
    {
      let u = -w / 2;
      for (const [c, q] of [...A, [w / 2 + r, r]]) {
        if (c - q > u + .02) fr.box(u, c - q, .24, .85, 0, .05, 'ftlr', .33);
        if (c < w / 2 && !(gate && Math.abs(c) < .1)) {
          fr.box(c - q, c + q, .24, .9, -.3, .05, 'fbt', .33);
          solid(fr, c - q, c + q, -.3, .05);
        }
        u = c + q;
      }
    }
    for (let i = 0; i <= n; i++) {
      const u = -w / 2 + i * w / n, a = Math.max(-w / 2, u - .2), b = Math.min(w / 2, u + .2);
      fr.box(a, b, .24, top - .3, 0, .11, 'flr', .33);
    }
    m.g = G.DETAIL;
    for (const [c, q, h] of A)
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (1 - i / 9),
          b = Math.PI * (1 - (i + 1) / 9),
          P = (t, d) => [c + (q + d) * Math.cos(t), h + (q + d) * Math.sin(t), .03];
        fr.q(P(a, .02), P(b, .02), P(b, .2), P(a, .2), 0, 0, .1, .1);
      }
  };
  const side = s => new Frame(m, H.X(s * hw, 0), H.Z(s * hw, 0), H.rx * s, H.rz * s);
  walls(side(1), 13, hl * 2, 1.42, 2.75, 5, true);
  walls(side(-1), 13, hl * 2, 1.42, 2.75, 5);
  walls(new Frame(m, H.X((-we - hw) / 2, 10), H.Z((-we - hw) / 2, 10), H.fx, H.fz), 2, we - hw, 1.42, 2.75, 5);
  walls(new Frame(m, H.X((-we - hw) / 2, -10.4), H.Z((-we - hw) / 2, -10.4), -H.fx, -H.fz), 2, we - hw, 1.42, 2.75, 5);
  // two-tier roof with louvred clerestory
  const a = 5.2, e = hl - .3;
  m.g = G.SOLID;
  m.mat(L.TILE, TILE);
  H.q([hw + .95, 4.72, e], [hw + .95, 4.72, -e], [a, 7, -e], [a, 7, e], 0, 0, e, 2.3);
  H.q([-hw - .95, 4.72, -e], [-hw - .95, 4.72, e], [-a, 7, e], [-a, 7, -e], 0, 0, e, 2.3);
  m.mat(L.WOOD, [130, 96, 72]);
  H.q([hw + .95, 4.68, -e], [hw + .95, 4.68, e], [a, 6.95, e], [a, 6.95, -e], 0, 0, e / 2, 1, 130, 130);
  H.q([-hw - .95, 4.68, e], [-hw - .95, 4.68, -e], [-a, 6.95, -e], [-a, 6.95, e], 0, 0, e / 2, 1, 130, 130);
  m.mat(L.SHUTTER, [120, 150, 132]);
  H.right(a, 6.8, 8.3, -e, e, 0, 0, 18, .8);
  H.left(-a, 6.8, 8.3, -e, e, 0, 0, 18, .8);
  m.mat(L.PLASTER, T);
  for (let i = 0; i <= 13; i++) {
    const v = lerp(-e + .15, e - .15, i / 13);
    H.box(a, a + .1, 6.8, 8.3, v - .15, v + .15, 'fbr');
    H.box(-a - .1, -a, 6.8, 8.3, v - .15, v + .15, 'fbl');
  }
  gable(H, -a, a, 8.3, -e + .9, e - .9, 2.5, 0, L.TILE, TILE, .55, Y);
  gable(H, -we, -a, 4.95, -10.4, 10, 4, 1, L.TILE, TILE, .8, null);
  m.g = G.DETAIL;
  m.mat(L.TILE, [214, 116, 82]);
  H.box(-.16, .16, 10.75, 11.02, -e + .3, e - .3, 'lrtfb', .4);
  // show fronts
  const show = (fr, wd, hi, txt) => {
    const c = wd * .37,
      T1 = u => {
        const q = Math.abs(u);
        return q < c ? hi - 1.35 + 1.35 * Math.sqrt(Math.max(0, 1 - (q / c) ** 2)) : q < c + .75 ? hi - 1.9 : q < c + 2 ? 6.1 + (hi - 1.9 - 6.1) * (1 - (q - c - .75) / 1.25) ** 2 : 6.1;
      },
      bk = [-c - 2, -c - 1.6, -c - 1.2, -c - .75, -c, 0, c, c + .75, c + 1.2, c + 1.6, c + 2];
    m.g = G.SOLID;
    m.mat(L.PLASTER, Y);
    archWall(fr, -wd, wd, T1, wd > 6 ? [[-wd * .68, 1.25, 2.7], [0, 2, 2.75], [wd * .68, 1.25, 2.7]] : [[0, 1.9, 2.75]], -.45, .1, { y0: .24, bk, st: .5 });
    m.mat(L.PLASTER, T);
    band(fr, -c, c, T1, -.5, .34, .26, 18);
    for (const s of [-1, 1]) {
      const p = s < 0 ? [-c - .75, -c] : [c, c + .75];
      band(fr, ...p, T1, -.5, .34, .26, 1);
      const q = s < 0 ? [-c - 2, -c - .75] : [c + .75, c + 2];
      band(fr, ...q, T1, -.5, .28, .2, 8);
      if (wd > c + 2.1)
        band(fr, ...(s < 0 ? [-wd, -c - 2] : [c + 2, wd]), T1, -.5, .28, .24, 1);
      fr.box(s * (c + .375) - .3, s * (c + .375) + .3, .24, hi - 2.16, .1, .26, 'flr', .33);
      fr.box(s * (wd - .28) - .28, s * (wd - .28) + .28, .24, 5.86, .1, .26, 'flr', .33);
      urn(fr, s * (c + .375), -.1, hi - 1.9, 1);
      urn(fr, s * (wd - .35), -.1, 6.1, .85);
    }
    fr.box(-wd, wd, 5.05, 5.3, .1, .3, 'fltru', .33);
    fr.box(-c, c, hi - 2.25, hi - 2.08, .1, .26, 'fltru', .33);
    m.g = G.DETAIL;
    label(fr, L.LAB0, 0, 0, 5.75, Math.min(6.4, c * 1.92), .26, 170);
    const cy = hi - 1.12, cr = .62;
    m.mat(L.PLASTER, T);
    face(fr, 0, cy, .12, cr + .13);
    led(m, [255, 250, 232], 120);
    face(fr, 0, cy, .15, cr);
    m.mat(L.WHITE, [40, 30, 28]);
    m.sd = 0;
    for (let i = 0; i < 12; i++) {
      const t = i * .5236;
      fr.box(Math.sin(t) * cr * .82 - .025, Math.sin(t) * cr * .82 + .025, cy + Math.cos(t) * cr * .82 - .025, cy + Math.cos(t) * cr * .82 + .025, .15, .165, 'f');
    }
    fr.q([-.03, cy, .17], [.03, cy, .17], [.36, cy + .28, .17], [.32, cy + .33, .17], 0, 0, 1, 1);
    fr.q([.025, cy - .02, .17], [.0, cy + .03, .17], [-.36, cy + .12, .17], [-.36, cy + .09, .17], 0, 0, 1, 1);
    m.sd = 11;
  };
  show(H.sub(0, hl), hw + .25, 11.4);
  show(H.sub(0, -hl, 0, -1), hw + .25, 11.4);
  show(new Frame(m, H.X(-we, -.2), H.Z(-we, -.2), -H.rx, -H.rz), 5.2, 9.7);
  const wv = new Frame(m, H.X(-we, -.2), H.Z(-we, -.2), -H.rx, -H.rz);
  m.g = G.SOLID;
  m.mat(L.PLASTER, Y);
  archWall(wv, -10.2, -5.2, 5, [[-7.7, 1.42, 2.75]], -.36, 0, { y0: .24 });
  archWall(wv, 5.2, 10.2, 5, [[7.7, 1.42, 2.75]], -.36, 0, { y0: .24 });
  const st = side(1);
  show(new Frame(m, H.X(hw + .3, 0), H.Z(hw + .3, 0), H.rx, H.rz), 5.4, 9.4);
  // inside: columns, stalls full of goods, hanging lamps
  m.g = G.SOLID;
  m.mat(L.PLASTER, T);
  for (let i = 1; i < 13; i++) {
    const v = -hl + i * hl * 2 / 13;
    for (const u of [-a, a]) H.box(u - .16, u + .16, .26, 6.9, v - .16, v + .16, 'fblr');
  }
  const R = new Rng(77);
  const stall = (u, v, w, d) => {
    m.mat(L.WOOD, [190, 150, 110]);
    H.box(u - w / 2, u + w / 2, .26, .95, v - d / 2, v + d / 2, 'fblr', .5, 150, 220);
    m.mat(L.GOODS, W, F.SIGN, 90);
    const o = R.i(4) / 4;
    H.q([u - w / 2, .96, v + d / 2], [u + w / 2, .96, v + d / 2], [u + w / 2, 1.3, v], [u - w / 2, 1.3, v], o, 0, o + .7, .4);
    H.q([u + w / 2, .96, v - d / 2], [u - w / 2, .96, v - d / 2], [u - w / 2, 1.3, v], [u + w / 2, 1.3, v], o, .4, o + .7, .8);
    solid(H, u - w / 2, u + w / 2, v - d / 2, v + d / 2);
  };
  for (let i = 0; i < 14; i++) for (const u of [-3.1, 0, 3.1]) stall(u, -hl + 4 + i * 3.6, 2, 1.7);
  for (let i = 0; i < 3; i++) for (const v of [-6.5, 6.2]) stall(-we + 2.2 + i * 2.6, v, 1.9, 1.5);
  for (let i = 0; i < 9; i++) {
    const v = -hl + 3 + i * 6;
    for (const u of [-1.55, 1.55]) {
      m.mat(L.WHITE, [70, 70, 70]);
      m.sd = 0;
      m.cyl(H.X(u, v), 3.2, H.Z(u, v), .012, 8, .012, 3, false);
      led(m, [255, 226, 160]);
      m.cyl(H.X(u, v), 3, H.Z(u, v), .16, 3.2, .05, 8, false);
    }
    lamp(H.X(0, v), 3.2, H.Z(0, v), 9);
  }
  for (const v of [-6, 0, 6]) lamp(H.X(-12.5, v), 3.2, H.Z(-12.5, v), 8);
  for (const [u, v] of [[0, hl + 3], [0, -hl - 3], [hw + 3.2, 0], [-we - 3, 0]])
    lamp(H.X(u, v), 3, H.Z(u, v), 11, [1, .74, .4]);
  return fin(m, 'cho');
}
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
      S(w(.26), -.5, w(.26), .16, [0, 0, 1, 1], 225, 255);
      S(p => s * p.w * .42, -1.25, w(.26), -.5, [0, 0, 1, 1], 130, 190);
      led(m, [255, 255, 255], 255, 254);
      S(w(.275), -.02, w(.275), .1);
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
      led(m, [255, 70, 50], 230);
      const x = H.X(s * 4.3, .5), z = H.Z(s * 4.3, .5);
      m.ball(x, y + .3, z, .3, 14, 8, .95);
      m.mat(L.WHITE, [230, 180, 70]);
      m.sd = 0;
      m.cyl(x, y - .4, z, .03, y, .03, 5, false);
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
// Cantonese assembly hall on Hai Ba Trung
function chuaOng() {
  const m = new MB(50.1, -57.4, 700, 14000),
    H = new Frame(m, 50.1, -57.4, .891, .454),
    hw = 6.5,
    GR = [150, 146, 140],
    RD = [176, 34, 26],
    GL = [82, 138, 96],
    TR = [246, 238, 220];
  H.y = 0;
  m.sd = 4;
  m.g = G.SOLID;
  m.mat(L.STONE, [206, 200, 192], F.WET);
  H.box(-hw, hw, 0, .5, -16, 1.6, 'fblrt', .5);
  H.box(-2.4, 2.4, 0, .33, 1.6, 2, 'flrt');
  H.box(-2.4, 2.4, 0, .17, 2, 2.4, 'flrt');
  const hallAt = (v0, v1, e, r, front) => {
    const c = (v0 + v1) / 2, d = (v1 - v0) / 2;
    m.g = G.SOLID;
    for (const s of [-1, 1]) {
      const S = new Frame(m, H.X(s * hw, c), H.Z(s * hw, c), H.rx * s, H.rz * s),
        T = u => {
          const q = Math.abs(u) / d;
          return q < .34 ? r + 1.05 + .5 * Math.cos(q / .34 * 1.57) : e + .5 + (r + 1.05 - e - .5) * Math.pow(1 - (q - .34) / .66, 1.15);
        };
      m.mat(L.BRICK, GR);
      archWall(S, -d, d, T, [], -.36, 0, { st: .55, y0: 0 });
      m.mat(L.PLASTER, TR);
      band(S, -d, d, T, -.44, .1, .2, 26);
      m.mat(L.TILE, GL);
      const TT = u => T(u) + .14;
      band(S, -d, d, TT, -.5, .16, .14, 26);
    }
    m.mat(L.TILE, GL);
    const w = hw - .36;
    H.q([-w, e, v1 + .3], [w, e, v1 + .3], [w, r, c], [-w, r, c], 0, 0, w, d * .55);
    H.q([w, e, v0 - .3], [-w, e, v0 - .3], [-w, r, c], [w, r, c], 0, 0, w, d * .55);
    m.mat(L.WOOD, [120, 52, 36]);
    H.q([w, e - .06, v1 + .3], [-w, e - .06, v1 + .3], [-w, r - .06, c], [w, r - .06, c], 0, 0, 4, 2, 130, 130);
    m.mat(L.ORNATE, [226, 178, 96]);
    H.box(-w, w, r - .1, r + .75, c - .16, c + .16, 'fbt', .5);
    m.mat(L.TILE, [226, 168, 60]);
    H.box(-w - .1, w + .1, r + .75, r + .92, c - .24, c + .24, 'fbtlru', .5);
    if (front) {
      m.mat(L.WHITE, [226, 160, 40]);
      for (const s of [-1, 1]) {
        const P = [];
        for (let i = 0; i <= 22; i++) {
          const t = i / 22;
          P.push([H.X(s * (.9 + t * 4.6), c), r + 1.25 + Math.sin(t * 11) * .3 * (1 - t * .4) + (t < .12 ? (.12 - t) * 5 : 0), H.Z(s * (.9 + t * 4.6), c)]);
        }
        m.tube(P, t => .17 * (1 - t * .75), 7);
        for (let i = 0; i < 7; i++) {
          const t = .1 + i * .12, u = s * (.9 + t * 4.6), y = r + 1.38 + Math.sin(t * 11) * .3;
          m.mat(L.WHITE, [34, 128, 88]);
          H.q([u - .1, y, c], [u + .1, y, c], [u, y + .3, c], [u, y + .3, c], 0, 0, 1, 1);
          H.q([u + .1, y, c], [u - .1, y, c], [u, y + .3, c], [u, y + .3, c], 0, 0, 1, 1);
          m.mat(L.WHITE, [226, 160, 40]);
        }
      }
      led(m, [255, 90, 60], 150);
      m.cyl(H.X(0, c), r + 1.1, H.Z(0, c), .1, r + 1.34, .28, 10, false);
      m.cyl(H.X(0, c), r + 1.34, H.Z(0, c), .28, r + 1.6, .08, 10, true);
      m.sd = 4;
    }
  };
  hallAt(-7.6, .9, 4.4, 7.2, true);
  hallAt(-16, -8.6, 5, 8.2, false);
  m.mat(L.BRICK, GR);
  H.front(-hw + .3, hw - .3, .5, 6.55, -2.4, 0, 0, 4, 2, 190, 255);
  H.back(-hw + .3, hw - .3, .5, 6.55, -2.5, 0, 0, 4, 2, 190, 255);
  m.g = G.DETAIL;
  for (const [u, w] of [[0, 1.5], [-4.1, .95], [4.1, .95]]) {
    m.mat(L.STONE, [226, 220, 210]);
    H.box(u - w - .22, u + w + .22, .5, 3.6, -2.4, -2.28, 'flrt', .5);
    m.mat(L.DOORB, RD, F.LIT);
    H.front(u - w, u + w, .5, 3.35, -2.27, 0, 0, 1, 1);
    led(m, [240, 190, 80], 40);
    H.box(u - w, u + w, 3.36, 3.42, -2.28, -2.24, 'f');
    m.sd = 4;
  }
  label(H, L.LAB1, 2, 0, 3.72, 3, -2.1, 90);
  m.g = G.SOLID;
  for (const u of [-2.4, 2.4]) {
    m.mat(L.STONE, [214, 208, 200]);
    m.cyl(H.X(u, .3), .5, H.Z(u, .3), .3, .85, .24, 10, true);
    m.mat(L.WHITE, RD, F.SHINY);
    m.cyl(H.X(u, .3), .85, H.Z(u, .3), .18, 4.4, .18, 12, false);
    solid(H, u - .25, u + .25, .05, .55);
  }
  m.mat(L.ORNATE, [226, 170, 70]);
  H.box(-hw + .36, hw - .36, 3.95, 4.42, .22, .38, 'fbu', .5);
  for (const u of [-4.4, -1.3, 1.3, 4.4]) {
    const x = H.X(u, .1), z = H.Z(u, .1), y = 2.9;
    led(m, [255, 60, 40], 200);
    m.ball(x, y + .31, z, .33, 14, 8, .92);
    m.sd = 4;
    m.mat(L.WHITE, [226, 176, 60]);
    m.cyl(x, y - .4, z, .035, y, .035, 5, false);
    m.cyl(x, y + .62, z, .01, 4.1, .01, 3, false);
  }
  m.mat(L.STONE, [120, 116, 112]);
  m.cyl(H.X(0, 1), .5, H.Z(0, 1), .5, 1.25, .62, 14, true);
  solid(H, -hw, -hw + .4, -16, .9);
  solid(H, hw - .4, hw, -16, .9);
  solid(H, -hw, hw, -3, -2.3);
  solid(H, -.6, .6, .4, 1.6);
  lamp(H.X(0, .4), 3, H.Z(0, .4), 10, [1, .55, .32]);
  return fin(m, 'chuaong', 1200);
}
const prasat = (H, u, v, y, s, n, col, hi) => {
  const m = H.m;
  let w = s;
  for (let i = 0; i < n; i++) {
    const h = s * .46 * Math.pow(.88, i);
    m.g = G.SOLID;
    m.mat(L.ORNATE, col);
    H.box(u - w / 2, u + w / 2, y, y + h, v - w / 2, v + w / 2, 'fblr', .4, 200, 255);
    m.mat(L.PLASTER, hi);
    H.box(u - w * .57, u + w * .57, y + h, y + h + s * .07, v - w * .57, v + w * .57, 'fblrtu', .33);
    m.mat(L.WHITE, hi);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
      m.cyl(H.X(u + a * w * .5, v + b * w * .5), y + h + s * .07, H.Z(u + a * w * .5, v + b * w * .5), s * .07, y + h + s * .3, .01, 5, false);
    for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const U = u + a * w * .54, V = v + b * w * .54, q = w * .17, A = a ? 0 : 1, B = a ? 1 : 0;
      H.q([U - A * q, y + h + s * .07, V + B * q], [U + A * q, y + h + s * .07, V - B * q], [U, y + h + s * .36, V], [U, y + h + s * .36, V], 0, 0, .3, .3);
      H.q([U + A * q, y + h + s * .07, V - B * q], [U - A * q, y + h + s * .07, V + B * q], [U, y + h + s * .36, V], [U, y + h + s * .36, V], 0, 0, .3, .3);
    }
    y += h + s * .07;
    w *= .77;
  }
  const x = H.X(u, v), z = H.Z(u, v);
  m.mat(L.WHITE, hi, F.SHINY);
  m.cyl(x, y, z, w * .5, y + s * .16, w * .62, 12, false);
  m.cyl(x, y + s * .16, z, w * .62, y + s * .5, w * .16, 12, false);
  m.cyl(x, y + s * .5, z, w * .16, y + s * .95, .02, 8, false);
  return y;
};
function khmer() {
  const m = new MB(-448, -24, 350, 30000),
    H = new Frame(m, -438, -11.5, .68, .734),
    C = [198, 146, 90],
    T = [230, 202, 146];
  m.sd = 6;
  m.g = G.SOLID;
  m.mat(L.STONE, [220, 204, 180], F.WET);
  H.box(-10, 10, 0, .4, -46, 0, 'fblrt', .33);
  for (const u of [-6.5, 0, 6.5]) {
    m.mat(L.ORNATE, C);
    if (u) {
      H.box(u - 3.2, u + 3.2, .4, 2.4, -.5, -.1, 'fbtlr', .4);
      solid(H, u - 3.2, u + 3.2, -.5, 0);
    }
  }
  for (const u of [-3, 3]) {
    m.mat(L.ORNATE, C);
    H.box(u - .55, u + .55, .4, 4.6, -.9, .2, 'fblr', .4);
    prasat(H, u, -.35, 4.6, 1.5, 3, C, T);
  }
  m.mat(L.ORNATE, T);
  H.box(-2.5, 2.5, 4.1, 4.8, -.6, -.1, 'fbtu', .4);
  prasat(H, 0, -.35, 4.8, 2.1, 4, C, T);
  const w = 7.6, a = -36, b = -11;
  for (let f = 0; f < 3; f++) {
    const y = .4 + f * 3.7, q = f * .7;
    m.g = G.SOLID;
    m.mat(L.WINA, [240, 196, 110], F.LIT);
    H.front(-w + q, w - q, y, y + 3.4, b - q * 2, 0, f, 5, f + 1, 200);
    H.back(-w + q, w - q, y, y + 3.4, a + q, 0, f, 5, f + 1, 200);
    H.right(w - q, y, y + 3.4, a + q, b - q * 2, 0, f, 8, f + 1, 200);
    H.left(-w + q, y, y + 3.4, a + q, b - q * 2, 0, f, 8, f + 1, 200);
    m.mat(L.ORNATE, T);
    H.box(-w + q - .5, w - q + .5, y + 3.4, y + 3.75, a + q - .5, b - q * 2 + .5, 'fblrtu', .4);
    m.mat(L.PLASTER, C);
    for (let i = 0; i <= 5; i++) {
      const u = lerp(-w + q, w - q, i / 5);
      m.cyl(H.X(u, b - q * 2 + .3), y, H.Z(u, b - q * 2 + .3), .2, y + 3.4, .17, 8, false);
    }
  }
  const y = 11.5;
  prasat(H, 0, (a + b) / 2, y, 5.6, 5, C, T);
  for (const [u, v] of [[-5, a + 3.6], [5, a + 3.6], [-5, b - 4], [5, b - 4]])
    prasat(H, u, v, y, 2.4, 3, C, T);
  solid(H, -w, w, a, b);
  lamp(H.X(0, -5), 3, H.Z(0, -5), 13, [1, .74, .36]);
  lamp(H.X(0, 2), 3, H.Z(0, 2), 10, [1, .74, .36]);
  return fin(m, 'khmer', 2200);
}
function cathedral() {
  const m = new MB(-343, 706, 350, 16000),
    H = new Frame(m, -334.6, 722, .465, .885),
    C = [246, 224, 176],
    T = [252, 248, 238];
  m.sd = 8;
  m.g = G.SOLID;
  m.mat(L.STONE, [214, 206, 196]);
  H.box(-7, 7, 0, .5, -36, 1.5, 'fblrt', .33);
  const T1 = u => {
    const q = Math.abs(u);
    return q < 2.7 ? 13 : 8.6 + (5.6 - q) * 1.15;
  };
  m.mat(L.PLASTER, C);
  archWall(H, -5.6, 5.6, T1, [[-3.9, .8, 2.6], [0, 1.25, 3], [3.9, .8, 2.6]], -.4, 0, { y0: .5, bk: [-2.7, 2.7], st: .7 });
  m.mat(L.PLASTER, T);
  band(H, -5.6, -2.7, T1, -.5, .22, .24, 4);
  band(H, 2.7, 5.6, T1, -.5, .22, .24, 4);
  for (const u of [-5.4, -2.6, 2.6, 5.4])
    H.box(u - .22, u + .22, .5, Math.abs(u) < 3 ? 12.6 : 8.3, 0, .18, 'flr', .33);
  H.box(-5.6, 5.6, 5.2, 5.45, 0, .24, 'fltru', .33);
  const X = [-337, 0];
  m.mat(L.DOORB, [130, 70, 44], F.LIT);
  H.front(-1.25, 1.25, .5, 4.3, -.36);
  H.front(-4.7, -3.1, .5, 3.4, -.36);
  H.front(3.1, 4.7, .5, 3.4, -.36);
  for (let i = 0; i < 12; i++) {
    led(m, [[196, 60, 52], [240, 184, 70], [60, 116, 176], [70, 146, 104]][i % 4], 70);
    const p = i / 12 * 6.2832, q = (i + 1) / 12 * 6.2832, P = (t, r) => [Math.cos(t) * r, 7.6 + Math.sin(t) * r, .04];
    H.q(P(p, .34), P(p, 1), P(q, 1), P(q, .34), 0, 0, 1, 1);
  }
  led(m, [250, 222, 150], 90);
  face(H, 0, 7.6, .05, .34);
  m.sd = 8;
  m.mat(L.PLASTER, T);
  ringFace(H, 0, 7.6, .05, 1, 1.25);
  m.mat(L.WINB, C, F.LIT);
  H.right(5.4, .5, 8.4, -23, -.2, 0, 0, 6, 1.4);
  H.left(-5.4, .5, 8.4, -23, -.2, 0, 0, 6, 1.4);
  H.box(-14, 14, .5, 8.4, -35, -23, 'fblr', .24);
  gable(H, -5.4, 5.4, 8.4, -24, -1, 5.2, 0, L.TILE, TILE, .45, C);
  gable(H, -14, 14, 8.4, -35, -23, 5.2, 1, L.TILE, TILE, .5, C);
  m.g = G.SOLID;
  m.mat(L.PLASTER, C);
  H.box(-2.4, 2.4, 8, 19, -4.9, -.1, 'fblr', .33);
  m.mat(L.PLASTER, T);
  for (const y of [12.8, 18.7]) H.box(-2.7, 2.7, y, y + .35, -5.2, .2, 'fblrtu', .33);
  m.mat(L.SHUTTER, [120, 96, 76]);
  H.front(-.8, .8, 14.2, 17.4, -.06);
  H.right(2.43, 14.2, 17.4, -3.3, -1.7);
  H.left(-2.43, 14.2, 17.4, -3.3, -1.7);
  m.mat(L.TIN, [150, 84, 66]);
  for (const [p, q] of [[[-2.7, .2], [2.7, .2]], [[2.7, .2], [2.7, -5.2]], [[2.7, -5.2], [-2.7, -5.2]], [[-2.7, -5.2], [-2.7, .2]]])
    H.q([p[0], 19, p[1]], [q[0], 19, q[1]], [0, 25.5, -2.5], [0, 25.5, -2.5], 0, 0, 2, 3);
  led(m, [255, 244, 210], 160);
  H.box(-.08, .08, 25.3, 27.6, -2.58, -2.42, 'fblrt');
  H.box(-.6, .6, 26.6, 26.76, -2.58, -2.42, 'fblrtu');
  m.sd = 0;
  solid(H, -5.6, 5.6, -23, 0);
  solid(H, -14, 14, -35, -23);
  return fin(m, 'nhatho', 2200);
}
const ringFace = (H, u, y, v, r0, r1) => {
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * 6.2832, b = (i + 1) / 20 * 6.2832, P = (t, r) => [u + Math.cos(t) * r, y + Math.sin(t) * r, v];
    H.q(P(a, r1), P(b, r1), P(b, r0), P(a, r0), 0, 0, .1, .1);
  }
};
function buddhist() {
  const m = new MB(-411, 50, 350, 9000), H = new Frame(m, -416.5, 28.4, -.656, -.755), R = new Rng(4);
  m.sd = 3;
  m.g = G.SOLID;
  m.mat(L.SCHOOL, [246, 214, 136], F.LIT);
  H.front(-8, 8, 0, 6.6, 0, 0, 0, 5, 2, 190);
  H.back(-8, 8, 0, 6.6, -15, 0, 0, 5, 2, 190);
  H.right(8, 0, 6.6, -15, 0, 0, 0, 5, 2, 190);
  H.left(-8, 0, 6.6, -15, 0, 0, 0, 5, 2, 190);
  m.mat(L.PLASTER, [176, 60, 42]);
  H.box(-8.5, 8.5, 6.4, 6.8, -15.5, .5, 'fblrtu', .33);
  m.mat(L.STONE, [214, 206, 196], F.WET);
  H.box(-8.4, 8.4, -.05, .12, 0, 2.6, 'flrt', .5);
  m.mat(L.WHITE, [176, 60, 42], F.SHINY);
  for (const u of [-6.6, -2.4, 2.4, 6.6])
    m.cyl(H.X(u, 1.6), .1, H.Z(u, 1.6), .22, 5.9, .2, 12, false);
  m.mat(L.PLASTER, [248, 216, 140]);
  H.box(-8.2, 8.2, 5.8, 6.4, 0, 2, 'flru', .33);
  m.mat(L.DOORB, [150, 40, 30], F.LIT);
  H.front(-1.6, 1.6, .12, 3.2, .04, 0, 0, 1, 1);
  const U = H.sub(0, -2, 6.5);
  temple(U, 12.5, 11, R, 0, { col: [248, 216, 140], red: [190, 84, 54] });
  m.g = G.DETAIL;
  label(H, L.LAB1, 3, 0, 4.05, 6, 2.1, 150);
  solid(H, -8, 8, -15, 0);
  lamp(H.X(0, 3), 3.4, H.Z(0, 3), 11);
  return fin(m, 'phathoc', 2000);
}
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
export function landmarks(city) {
  SOL = [];
  LT = [];
  const list = [
    market(),
    footbridge(city),
    pier(city),
    letters(city),
    fin(memorialMesh({ solid, lamp }), 'tuong-dai-ho-chi-minh', 1000),
    gate(city),
    chuaOng(),
    khmer(),
    cathedral(),
    buddhist(),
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
  return { list, lights: new Float32Array(LT), solids: new Float32Array(SOL) };
}
