// Inside Vincom Plaza Xuân Khánh: a basement and five floors round a tall atrium with stacked escalators.
// It is a place of its own: while Học is in there the street is not drawn, and the world asks this file for floors and walls.
// u runs along 30 Tháng 4 street, v out towards it (the doors are at v = -2), one storey every FH metres.
import { MB, Frame, F, G } from './mesh.js';
import { L } from './layers.js';
import { Rng, clamp, lerp } from './util.js';
import { KIT } from './shopkit.js';
import { MK, SOLIDK } from './mallkit.js';
import { FLOORS, NAMES, ROWS } from './malldata.js';
import { Lifts, DOOR } from './lift.js';
import { Cinema, buildHall, HALL } from './cinema.js';
import { Visits } from './visits.js';
const { sin, cos, abs, min, max, hypot, atan2, PI, random, floor } = Math,
  W = [255, 255, 255],
  pick = a => a[random() * a.length | 0],
  hex = c => (c.length < 5 ? c.slice(1).split('').map(q => parseInt(q + q, 16)) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
const AT = [-1472.3, 975.8], FX = -.68, FZ = -.7332, FH = 4.7, CH = 3.9, Y1 = .2, N = FLOORS.length;
const Y = k => Y1 + k * FH;
const PT = (u, v) => [AT[0] + FZ * u + FX * v, AT[1] - FX * u + FZ * v];
const UV = (x, z) => {
  const a = x - AT[0], b = z - AT[1];
  return [a * FZ - b * FX, a * FX + b * FZ];
};
// the hole in each floor: none in the basement, a slot for the stairs on the ground floor, the whole atrium above
const HOLE = k => k < 1 ? null : k < 2 ? [-14.95, -11.45, -34, -20] : [-15, 15, -34, -20];
const LANES = [[-14.75, -13.3], [-13.1, -11.65]], VA = -21.4, VB = -29.54;
const climb = v => clamp((VA - v) / (VA - VB), 0, 1) * FH;
const level = y => clamp(floor((y + 1 - Y1) / FH), 0, N - 1);
const surf = (v, y) => {
  let b = null;
  for (let k = 0; k < N - 1; k++) {
    const s = Y(k) + climb(v);
    if (abs(s - y) < .8 && (b == null || abs(s - y) < abs(b - y))) b = s;
  }
  return b;
};
const REG = { AR: [6, 21, -14, -1, 12], AL: [-21, -6, -14, -1, 12], BR: [21, 52, -23, -1, 14], BL: [-52, -21, -23, -1, 14], C: [-21, 21, -40, 1, 14], DR: [21, 52, -31, 1, 14], DL: [-52, -21, -31, 1, 14] };
const COLS = [-15.7, -5.2, 5.2, 15.7];

export class Builder {
  constructor(k) {
    this.k = k;
    this.m = new MB(...AT, 100, 60000);
    this.H = new Frame(this.m, ...AT, FX, FZ);
    this.H.y = Y(k);
    this.g = new MB(...AT, 100, 4000); // clear glass, drawn last
    this.g.mat(L.WHITE, [150, 206, 190]);
    this.GH = new Frame(this.g, ...AT, FX, FZ);
    this.GH.y = Y(k);
    this.box = [];
    this.inst = [];
    this.seats = [];
    this.stand = [];
    this.items = [];
    this.calls = [];
    this.R = new Rng(k * 77 + 5);
    this.build();
  }
  get CH() { return CH; }
  uv(x, z) { return UV(x, z); }
  wall(u0, u1, v0, v1, h = 9) { this.box.push([min(u0, u1), max(u0, u1), min(v0, v1), max(v0, v1), h]); }
  // a piece of furniture, local to frame S; ang in quarter turns
  put(S, id, su, sv, q = 0, c = W, dy = 0) {
    const a = q * PI / 2;
    this.inst.push(id, S.X(su, sv), S.y + dy, S.Z(su, sv), atan2(S.fx, S.fz) + a, 1, c[0] * 65536 + c[1] * 256 + c[2], 0);
    const o = SOLIDK[id];
    if (!o) return;
    const P = [[-o[0], o[1]], [o[0], o[2]]].map(([x, z]) => {
      const C = [1, 0, -1, 0][(q + 4) % 4], s = [0, 1, 0, -1][(q + 4) % 4];
      return this.uv(S.X(su + x * C + z * s, sv - x * s + z * C), S.Z(su + x * C + z * s, sv - x * s + z * C));
    });
    this.wall(P[0][0], P[1][0], P[0][1], P[1][1], o[3]);
  }
  block(S, a, b, c, d, h) {
    const p = this.uv(S.X(a, c), S.Z(a, c)), q = this.uv(S.X(b, d), S.Z(b, d));
    this.wall(p[0], q[0], p[1], q[1], h);
  }
  led(c = [255, 214, 140], e = 200) { this.m.mat(L.WHITE, c, F.SIGN, e); }
  sign(S, name, u, y, w, v, e = 170) {
    const i = NAMES.findIndex(n => n[0] === name), r = i % ROWS;
    this.m.mat(L.MALL0 + (i / ROWS | 0), W, F.SIGN, e);
    S.front(u - w / 2, u + w / 2, y - w / 16, y + w / 16, v, 0, 1 - (r + .98) / ROWS, 1, 1 - (r + .02) / ROWS);
  }
  tile(u0, u1, v0, v1, c = [218, 210, 196], y = 0, ly = L.MARBLE, k = 1.6, f = F.SHINY, S = this.H) {
    this.m.g = G.DECAL;
    this.m.mat(ly, c, f);
    // small enough pieces for even shading
    const n = max(1, Math.ceil((u1 - u0) / 9)), q = max(1, Math.ceil((v1 - v0) / 9));
    for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) {
      const a = lerp(u0, u1, i / n), b = lerp(u0, u1, (i + 1) / n), g = lerp(v0, v1, j / q), h = lerp(v0, v1, (j + 1) / q);
      S.top(a, b, y, g, h, a / k, -h / k, b / k, -g / k, 255);
    }
    this.m.g = G.SOLID;
  }
  ceil(u0, u1, v0, v1, y = CH, S = this.H, c = [250, 248, 243], sp = 2.6) {
    const m = this.m;
    m.mat(L.WHITE, c);
    S.under(u0, u1, y, v0, v1, 235);
    m.g = G.DETAIL;
    this.led([255, 244, 224], 255);
    const a = max(1, Math.round((u1 - u0) / sp)), b = max(1, Math.round((v1 - v0) / sp));
    for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) {
      const u = lerp(u0, u1, (i + .5) / a), v = lerp(v0, v1, (j + .5) / b), t = [];
      for (let q = 0; q < 8; q++) t.push([u + cos(q * PI / 4) * .075, y - .012, v + sin(q * PI / 4) * .075]);
      S.q(t[0], t[1], t[2], t[3], 0, 0, 1, 1);
      S.q(t[4], t[5], t[6], t[7], 0, 0, 1, 1);
      S.q(t[3], t[4], t[7], t[0], 0, 0, 1, 1);
    }
    m.g = G.SOLID;
  }
  // recessed tray in the ceiling with hidden warm light, as in the real hall
  cove(u0, u1, v0, v1, y = CH) {
    const H = this.H, m = this.m;
    this.led([255, 226, 158], 175);
    for (const [a, b, c, d] of [[u0, u1, v0, v0 + .22], [u0, u1, v1 - .22, v1], [u0, u0 + .22, v0 + .22, v1 - .22], [u1 - .22, u1, v0 + .22, v1 - .22]]) H.under(a, b, y - .03, c, d);
    this.led([255, 246, 214], 70);
    H.under(u0 + .22, u1 - .22, y - .026, v0 + .22, v1 - .22);
    m.mat(L.WHITE, [252, 250, 245]);
    for (const [a, b, c, d] of [[u0 - .1, u1 + .1, v0 - .1, v0], [u0 - .1, u1 + .1, v1, v1 + .1], [u0 - .1, u0, v0, v1], [u1, u1 + .1, v0, v1]]) H.box(a, b, y - .07, y, c, d, 'fblru');
  }
  column(u, v, y0, y1, s = .45) {
    const H = this.H, m = this.m;
    m.mat(L.MARBLE, [222, 206, 188], F.SHINY);
    H.box(u - s, u + s, y0, y1, v - s, v + s, 'fblr', .55);
    m.g = G.DETAIL;
    m.mat(L.WHITE, [150, 132, 108]);
    for (let y = y0 + 1.2; y < y1 - .2; y += 1.2) H.box(u - s - .002, u + s + .002, y, y + .012, v - s - .002, v + s + .002, 'fblr');
    m.mat(L.MARBLE, [104, 74, 60], F.SHINY);
    if (y0 > -.1) H.box(u - s - .02, u + s + .02, 0, .14, v - s - .02, v + s + .02, 'fblrt', .3);
    m.g = G.SOLID;
  }
  rail(u0, v0, u1, v1) { // clear balustrade: steel shoe, posts, green glass edge, handrail
    const H = this.H, m = this.m, h = hypot(u1 - u0, v1 - v0), al = abs(u1 - u0) > abs(v1 - v0), n = max(1, Math.round(h / 1.6));
    const seg = (a, b, y, yy, w) => al ? H.box(min(u0, u1) + a, min(u0, u1) + b, y, yy, v0 - w, v0 + w, 'fblrtu') : H.box(u0 - w, u0 + w, y, yy, min(v0, v1) + a, min(v0, v1) + b, 'fblrtu');
    m.mat(L.WHITE, [182, 185, 192], F.SHINY);
    seg(0, h, 0, .11, .035);
    seg(0, h, 1.06, 1.10, .032);
    m.g = G.DETAIL;
    for (let i = 0; i <= n; i++) seg(clamp(i * h / n - .02, 0, h - .04), clamp(i * h / n + .02, .04, h), .1, 1.07, .012);
    m.mat(L.WHITE, [150, 206, 186], F.SIGN, 40);
    seg(0, h, .985, .998, .006);
    m.g = G.SOLID;
    this.GH.y = H.y;
    al ? this.GH.front(min(u0, u1), max(u0, u1), .1, .99, v0) : this.GH.right(u0, .1, .99, min(v0, v1), max(v0, v1));
  }
  build() {
    const { k, H, m } = this, f = FLOORS[k], V = HOLE(k), up = k < N - 1 ? HOLE(k + 1) : [-15, 15, -34, -20];
    m.sd = 0;
    const ring = V0 => V0 ? [[-21, 21, V0[3], -14], [-21, 21, -40, V0[2]], [-21, V0[0], V0[2], V0[3]], [V0[1], 21, V0[2], V0[3]]] : [[-21, 21, -40, -14]];
    for (const [a, b, c, d] of ring(V)) this.tile(a, b, c, d);
    for (const s of [1, -1]) this.tile(s > 0 ? 21 : -52, s > 0 ? 52 : -21, -31, -23);
    if (k) this.tile(-6, 6, -14, -2);
    // dark marble bands
    const band = (a, b, c, d) => this.tile(a, b, c, d, [112, 82, 66], .006, L.MARBLE, 1.8);
    band(-21, 21, -14.75, -14.3);
    band(-21, 21, -39.7, -39.25);
    for (const s of [1, -1]) {
      const [a, b] = s > 0 ? [20.2, 52] : [-52, -20.2];
      band(a, b, -23.75, -23.3);
      band(a, b, -30.7, -30.25);
      for (const [c, d] of [[-23.3, -14.75], [-39.25, -30.7]]) band(s > 0 ? 20.2 : -20.65, s > 0 ? 20.65 : -20.2, c, d);
    }
    for (const [a, b, c, d] of [[-16.6, 16.6, -18.75, -18.3], [-16.6, 16.6, -35.7, -35.25], [-16.6, -16.15, -35.25, -18.75], [16.15, 16.6, -35.25, -18.75]]) band(a, b, c, d);
    // ceilings
    for (const [a, b, c, d] of ring(up)) this.ceil(a, b, c, d);
    for (const s of [1, -1]) {
      this.ceil(s > 0 ? 21 : -52, s > 0 ? 52 : -21, -31, -23);
      for (const q of [27, 36.5, 46]) this.cove(s * q - 3.6, s * q + 3.6, -28.6, -25.4);
    }
    if (k) {
      this.ceil(-6, 6, -14, -2);
      this.cove(-3.4, 3.4, -11.4, -5);
    }
    for (const u of [-10.6, 0, 10.6]) for (const v of [-17, -37.2]) this.cove(u - 3.6, u + 3.6, v - 1, v + 1);
    for (const s of [1, -1]) this.cove(s * 18.2 - .9, s * 18.2 + .9, -31.5, -22.5);
    // edge of the opening above: white band with air slots
    if (k < N - 1) {
      const [a, b, c, d] = up;
      m.mat(L.WHITE, [250, 249, 245]);
      H.back(a, b, CH, FH + .1, d, 0, 0, 1, 1, 225, 255);
      H.front(a, b, CH, FH + .1, c, 0, 0, 1, 1, 225, 255);
      H.right(a, CH, FH + .1, c, d, 0, 0, 1, 1, 225, 255);
      H.left(b, CH, FH + .1, c, d, 0, 0, 1, 1, 225, 255);
      m.g = G.DETAIL;
      m.mat(L.WHITE, [70, 72, 76]);
      const y = CH + .3;
      for (let q = a + 1; q < b - 2.6; q += 5.2) for (const o of [0, .09]) {
        H.back(q, q + 2.6, y + o, y + o + .05, d - .004);
        H.front(q, q + 2.6, y + o, y + o + .05, c + .004);
      }
      for (let q = c + 1; q < d - 2.6; q += 4.6) for (const o of [0, .09]) {
        H.right(a + .004, y + o, y + o + .05, q, q + 2.6);
        H.left(b - .004, y + o, y + o + .05, q, q + 2.6);
      }
      m.g = G.SOLID;
    } else {
      m.mat(L.WHITE, [250, 249, 245]);
      const t = 6;
      H.back(-15, 15, CH, t, -20);
      H.front(-15, 15, CH, t, -34);
      H.right(-15, CH, t, -34, -20);
      H.left(15, CH, t, -34, -20);
      this.ceil(-15, 15, -34, -20, t);
      this.cove(-9.5, 9.5, -31, -23, t);
      this.led([255, 228, 160], 200);
      for (const [a, b, c, d] of [[-14.9, 14.9, -33.9, -33.7], [-14.9, 14.9, -20.3, -20.1], [-14.9, -14.7, -33.7, -20.3], [14.7, 14.9, -33.7, -20.3]]) H.under(a, b, t - .03, c, d);
    }
    for (const u of COLS) for (const v of [-19.4, -34.6]) {
      this.column(u, v, 0, k < N - 1 ? FH : CH);
      this.wall(u - .47, u + .47, v - .47, v + .47);
    }
    if (V) {
      const [a, b, c, d] = V, g0 = -14.9, g1 = -11.5;
      const open = [k < N - 1, true];
      [d + .04, c - .04].forEach((v, i) => {
        if (open[i]) {
          if (g0 - a > .3) this.rail(a, v, g0, v);
          if (b - g1 > .3) this.rail(g1, v, b, v);
        } else this.rail(a, v, b, v);
      });
      // pine garlands with red bows all round the opening, seen from the other side of the hall
      if (k > 1) {
        const A = new Frame(m, H.X(0, d), H.Z(0, d), -FX, -FZ), B = new Frame(m, H.X(0, c), H.Z(0, c), FX, FZ);
        A.y = B.y = H.y;
        for (let u = -10; u < 14.2; u += 2.5) {
          this.put(A, MK.GARL, -u - 1.2, .05);
          this.put(B, MK.GARL, u + 1.2, .05);
        }
        const D = new Frame(m, H.X(b, 0), H.Z(b, 0), -FZ, FX);
        D.y = H.y;
        const sg = UV(D.X(1, 0), D.Z(1, 0))[1] > 0 ? 1 : -1;
        for (let v = -32.7; v < -20.5; v += 2.5) this.put(D, MK.GARL, sg * v, .05);
      }
      this.rail(a - .04, c, a - .04, d);
      this.rail(b + .04, c, b + .04, d);
    }
    if (k < N - 1) this.stairs();
    // front end
    const E = new Frame(m, H.X(0, -2), H.Z(0, -2), -FX, -FZ);
    E.y = H.y;
    if (k) {
      m.mat(L.MARBLE, [222, 206, 188], F.SHINY);
      E.front(-6, 6, 2.95, CH, .02, 0, 0, 3, .3);
      m.mat(L.GLASSDOOR, [226, 238, 246], F.LIT | F.SHINY, 200);
      E.front(-6, 6, 0, 2.95, .02, 0, 0, 4, 1);
      if (k === 1) this.sign(E, 'Lối ra đường 30 Tháng 4', 0, 3.42, 4.6, .05);
      // side walls of the way in: marble piers with picture boxes between
      for (const s of [1, -1]) {
        const Q = new Frame(m, H.X(s * 6, -8), H.Z(s * 6, -8), -s * FZ, s * FX);
        Q.y = H.y;
        this.wall(s * 5.94, s * 6.1, -14, -2);
        for (const u of [-5.7, -1.95, 1.95, 5.7]) {
          m.mat(L.MARBLE, [222, 206, 188], F.SHINY);
          Q.box(u - .3, u + .3, 0, CH, .0, .16, 'flr', .55);
        }
        m.mat(L.MARBLE, [104, 74, 60], F.SHINY);
        Q.box(-6, 6, 0, .16, 0, .06, 'ft', .55);
        for (const u of [-3.8, 0, 3.8]) for (const o of [-.62, .62]) this.put(Q, MK.SCREEN, u + o, .02, 0, pick([[60, 110, 170], [180, 84, 70], [96, 70, 130], [206, 160, 80], [60, 130, 110]]));
      }
      if (k === 1) for (const u of [-5.2, 5.2]) this.put(E, MK.POT, u, 1);
      else for (const u of [-3.4, 0, 3.4]) {
        this.put(E, MK.SEAT, u, 1.2);
        if (u) this.put(E, MK.POT, u * 1.5, .6);
      }
      if (k > 1) this.seats.push([...UV(E.X(3.1, 1.5), E.Z(3.1, 1.5)), 0, .47, 'text'], [...UV(E.X(-.4, 1.5), E.Z(-.4, 1.5)), 0, .47, 'talk'], [...UV(E.X(.35, 1.5), E.Z(.35, 1.5)), 0, .47, 'talk']);
    } else {
      const B = new Frame(m, H.X(0, -14), H.Z(0, -14), -FX, -FZ);
      B.y = H.y;
      this.blank(B, 12, 3);
      this.wall(-6, 6, -14, -13);
    }
    // ends of the wings: lifts
    for (const s of [1, -1]) {
      const S = new Frame(m, H.X(s * 52, -27), H.Z(s * 52, -27), -s * FZ, s * FX);
      S.y = H.y;
      const { HALF, TALL } = DOOR, X = [-4, -1.5 - HALF, -1.5 + HALF, 1.5 - HALF, 1.5 + HALF, 4];
      m.mat(L.MARBLE, [222, 206, 188], F.SHINY);
      for (const i of [0, 2, 4]) S.front(X[i], X[i + 1], 0, TALL, 0, X[i] * .33, 0, X[i + 1] * .33, TALL * .33);
      S.front(-4, 4, TALL, CH, 0, -1.32, .73, 1.32, 1.3);
      for (const c of [-1.5, 1.5]) {
        m.mat(L.WHITE, [150, 154, 162], F.SHINY);
        for (const q of [-HALF - .1, HALF]) S.box(c + q, c + q + .1, 0, TALL + .1, -.1, .035, 'flr');
        S.box(c - HALF, c + HALF, TALL, TALL + .1, -.1, .035, 'fu');
        S.top(c - HALF, c + HALF, .003, -.12, .06);
        m.mat(L.WHITE, [40, 42, 48], F.SHINY); // call buttons
        S.box(c + HALF + .22, c + HALF + .34, 1.02, 1.28, 0, .015, 'flrtu');
        this.led([255, 176, 70], 230);
        for (const y of [1.10, 1.20]) m.ball(S.X(c + HALF + .28, .016), S.y + y, S.Z(c + HALF + .28, .016), .017, 8, 5);
        this.calls.push({ id: 'thang', x: S.X(c + HALF + .28, 0), y: S.y + 1.15, z: S.Z(c + HALF + .28, 0), R: 2.6, s, a: c, k });
      }
      this.sign(S, 'Thang máy · Nhà vệ sinh', 0, 3.15, 3.4, .03);
      this.put(S, MK.POT, 3.3, .7);
      this.put(S, MK.POT, -3.3, .7);
    }
    // the shops
    for (const q in REG) {
      const [u0, u1, v, dir, d] = REG[q], A = f[q], n = A.length, w = (u1 - u0) / (n || 1);
      for (let i = 0; i < max(1, n); i++) {
        const S = this.H.sub(u0 + (i + .5) * w, v, 0, dir);
        if (n) this.unit(S, w, d, A[i]);
        else {
          this.blank(S, w, 3);
          this.block(S, -w / 2, w / 2, -1, 0);
        }
      }
    }
    f.K.forEach((s, i) => this.kiosk([[-6.3, -23.6], [-6.3, -30.2], [2, -26.9], [10.2, -23.6], [10.2, -30.2]][i], s));
    if (k === 1) {
      this.put(H, MK.TREE, -2.6, -20.9);
      this.wall(-4.2, -1, -22.5, -19.3, 6);
    }
    if (k === N - 1) {
      this.hang();
      buildHall(this);
    }
    if (k === 3) this.screen();
    if (k > 1) { // a line of gold light along the lower edge of every gallery
      this.led([255, 196, 84], 230);
      const z = -.72;
      H.box(-14.96, 14.96, z, z + .05, -20.06, -20.01, 'bfu');
      H.box(-14.96, 14.96, z, z + .05, -33.99, -33.94, 'bfu');
      H.box(14.94, 14.99, z, z + .05, -33.94, -20.06, 'lu');
    }
    for (const s of [1, -1]) { // blade signs over the wings, a hose cabinet and a bin at the corners
      const Q = new Frame(m, H.X(s * 21.4, -27), H.Z(s * 21.4, -27), -s * FZ, s * FX);
      Q.y = H.y;
      m.mat(L.WHITE, [38, 40, 46], F.SIGN, 40);
      Q.box(-1.75, 1.75, 2.98, 3.34, -.05, .045, 'fblrtu');
      this.sign(Q, 'Thang máy · Nhà vệ sinh', 0, 3.16, 3.4, .05, 170);
      m.mat(L.WHITE, [90, 92, 96]);
      for (const u of [-1.5, 1.5]) Q.box(u - .01, u + .01, 3.34, CH, -.01, .01, 'fblr');
      const u = s * 5.2;
      m.mat(L.WHITE, [186, 26, 28], F.SHINY);
      H.box(u - .32, u + .32, .9, 1.75, -18.96, -18.80, 'flrtu');
      m.mat(L.WHITE, [210, 212, 216], F.SHINY);
      H.box(u - .27, u + .27, .95, 1.70, -18.80, -18.79, 'f');
      this.put(H, MK.BIN, s * 6.0, -18.9);
      this.put(H, MK.BIN, s * 16.6, -35.2);
    }
    // the basement hall has stalls of cut-price goods
    if (!k) for (const u of [-6, 0, 6]) for (const v of [-22, -31]) {
      this.put(H, MK.TABLE, u, v);
      this.put(H, MK.TABLE, u, v - .02, 2);
      this.put(H, MK.POT, u - 1.3, v);
      if (u) this.put(H, MK.MUPI, u * 1.9, v, 0, [[210, 80, 90], [60, 120, 190]][v > -25 ? 1 : 0]);
    }
    // things standing in the galleries
    for (const [u, v] of [[-10.4, -19.2], [10.4, -34.8], [0, -34.8]]) this.put(H, MK.MUPI, u, v, 0, pick([[60, 120, 190], [210, 80, 90], [240, 180, 70], [80, 160, 120]]));
    for (const s of [1, -1]) for (const u of [30, 42]) {
      this.put(H, MK.SEAT, s * u, -26.6);
      this.put(H, MK.SEAT, s * u, -27.2, 2);
      this.put(H, MK.POT, s * (u + 1.5), -26.9);
      this.seats.push([s * u + .4, -26.3, 1, .47, 'text'], [s * u - .3, -27.5, -1, .47, 'talk'], [s * u + .4, -27.5, -1, .47, 'talk']);
    }
  }
  screen() { // big screen over the hall: a pink lotus opening on river water
    const { m, H } = this, D = new Frame(m, H.X(14.7, -27), H.Z(14.7, -27), -FZ, FX), w = 3.9, h = 2.25;
    D.y = H.y + 1.5;
    m.mat(L.WHITE, [24, 25, 28]);
    D.box(-w - .12, w + .12, -h - .12, h + .12, -.18, 0, 'fblrtu');
    m.mat(L.WHITE, [60, 62, 66]);
    for (const u of [-3, 3]) D.box(u - .03, u + .03, h, h + 1.0, -.12, -.06, 'fblr');
    const n = 14, c = t => t < .5 ? [lerp(10, 20, t * 2), lerp(70, 150, t * 2), lerp(120, 170, t * 2)] : [lerp(20, 255, t * 2 - 1), lerp(150, 190, t * 2 - 1), lerp(170, 90, t * 2 - 1)];
    for (let i = 0; i < n; i++) {
      this.led(c((i + .5) / n), 110);
      D.front(-w, w, lerp(-h, h, i / n), lerp(-h, h, (i + 1) / n), .012);
    }
    const petal = (a, l, b, col, z, e) => {
      const P = (r, o) => [cos(a) * r - sin(a) * o, -.75 + sin(a) * r + cos(a) * o, z], K = [[.05, .10], [.35, .85], [.62, 1], [.85, .6], [1, 0]];
      this.led(col, e);
      for (let i = 0; i < 4; i++) D.q(P(K[i][0] * l, -K[i][1] * b), P(K[i + 1][0] * l, -K[i + 1][1] * b), P(K[i + 1][0] * l, K[i + 1][1] * b), P(K[i][0] * l, K[i][1] * b), 0, 0, 1, 1);
    };
    for (let i = 0; i < 5; i++) for (const s of [1, -1]) { // ripples
      this.led([170, 230, 236], 120);
      D.front(s * (1.2 + i * .5) - .5, s * (1.2 + i * .5) + .5, -1.1 - i * .2, -1.08 - i * .2, .016);
    }
    for (const [a, l, z, q] of [[.12, 1.9, .02, 0], [3.02, 1.9, .021, 0], [.5, 2.15, .024, 1], [2.64, 2.15, .025, 1], [.95, 2.3, .028, 2], [2.19, 2.3, .029, 2], [1.571, 2.4, .032, 3], [1.26, 1.8, .036, 4], [1.88, 1.8, .037, 4], [1.571, 1.45, .040, 5]])
      petal(a, l, l * .20, [[224, 60, 120], [236, 84, 140], [244, 112, 160], [250, 140, 180], [252, 172, 200], [255, 204, 220]][q], z, 130);
    petal(1.571, .7, .3, [255, 214, 70], .044, 160);
  }
  hang() { // strings of red and gold balls and stars down the atrium
    const { m, H, R } = this;
    for (let i = 0; i < 30; i++) {
      const u = -9 + (i % 10) * 2.45 + R.r(-.6, .6), v = -30.6 + (i / 10 | 0) * 3.6 + R.r(-.8, .8), lo = -R.r(2, 13.5), n = 2 + R.i(3), P = (y, r = 0, a = 0) => [H.X(u + cos(a) * r, v), H.y + y + sin(a) * r, H.Z(u + cos(a) * r, v)];
      m.mat(L.WHITE, [220, 206, 170], F.SHINY);
      m.tube([P(6), P(lo)], .006, 3);
      for (let j = 0; j < n; j++) {
        const y = lo + j * R.r(.8, 1.5), r = R.r(.16, .34);
        if ((i + j) % 4 === 3) {
          this.led([255, 208, 104], 170);
          for (let q = 0; q < 5; q++) {
            const a = q * 1.2566 + 1.5708, A = P(y, r * .42, a - .6283), B = P(y, r * 1.15, a), C = P(y, r * .42, a + .6283), O = P(y);
            for (const s of [.05, -.05]) {
              const o = [O[0] + FX * s, O[1], O[2] + FZ * s];
              s > 0 ? m.quad(...o, ...A, ...B, ...C) : m.quad(...o, ...C, ...B, ...A);
            }
          }
        } else {
          m.mat(L.WHITE, R.pick([[186, 22, 30], [186, 22, 30], [220, 170, 70], [236, 226, 206]]), F.SHINY);
          m.ball(...P(y), r, 16, 10);
          m.mat(L.WHITE, [226, 184, 90], F.SHINY);
          m.cyl(P(y)[0], P(y + r)[1] - .01, P(y)[2], .035, P(y + r)[1] + .05, .03, 7, true);
        }
      }
    }
  }
  blank(S, w, n) { // wall with light boxes
    const m = this.m;
    m.mat(L.WHITE, [240, 236, 228]);
    S.front(-w / 2, w / 2, 0, CH, 0, 0, 0, 1, 1, 200, 240);
    m.mat(L.MARBLE, [104, 74, 60], F.SHINY);
    S.box(-w / 2, w / 2, 0, .14, 0, .02, 'ft', .3);
    n = max(2, Math.round(w / 4));
    for (let i = 0; i < n; i++) this.put(S, MK.SCREEN, (i + .5) * w / n - w / 2, .01, 0, [[70, 110, 170], [190, 80, 60], [90, 60, 120], [210, 150, 60], [50, 120, 100]][(i + this.k) % 5]);
  }
  stairs() {
    const { H, m, k } = this, VS = [-20, VA, VB, -34];
    const pl = (u, lo, hi, both) => {
      for (let i = 0; i < 3; i++) {
        const a = VS[i], b = VS[i + 1], p = climb(a), q = climb(b);
        H.q([u, p + lo, b === a ? a : a], [u, q + lo, b], [u, q + hi, b], [u, p + hi, a], 0, 0, abs(a - b) * .5, .5);
        H.q([u, q + lo, b], [u, p + lo, a], [u, p + hi, a], [u, q + hi, b], 0, 0, abs(a - b) * .5, .5);
      }
    };
    m.mat(L.WHITE, [186, 188, 194], F.SHINY);
    for (const u of [-14.88, -13.2, -11.52]) for (let i = 0; i < 3; i++) {
      const a = VS[i], b = i > 1 ? VB - 1.1 : VS[i + 1];
      this.GH.y = H.y;
      this.GH.q([u, climb(a) + .2, a], [u, climb(b) + .2, b], [u, climb(b) + .9, b], [u, climb(a) + .9, a], 0, 0, 1, 1);
    }
    for (const u of [-14.88, -13.2, -11.52]) pl(u, u === -13.2 ? -.2 : -.85, .22);
    // steel belly
    for (let i = 0; i < 3; i++) {
      const a = VS[i], b = VS[i + 1];
      if (k || i) H.q([-14.88, climb(b) - .85, b], [-11.52, climb(b) - .85, b], [-11.52, climb(a) - .85, a], [-14.88, climb(a) - .85, a], 0, 0, 1.5, abs(a - b) * .5, 190, 190);
    }
    m.mat(L.WHITE, [168, 170, 174], F.SHINY);
    m.g = G.DECAL;
    H.top(-14.88, -11.52, .004, VA + .55, -20, 0, 0, 1.6, .5);
    H.top(-14.88, -11.52, FH + .004, -34, VB - .55, 0, 0, 1.6, 2);
    m.g = G.SOLID;
    m.g = G.DETAIL;
    for (const [a, b] of LANES) for (const u of [a - .02, b + .02]) {
      m.mat(L.WHITE, [26, 27, 30], F.SHINY);
      const P = VS.map(v => [H.X(u, v), H.y + climb(v) + .94, H.Z(u, v)]);
      P[0] = [H.X(u, -19.85), H.y + .94, H.Z(u, -19.85)];
      P[3] = [H.X(u, VB - 1.1), H.y + FH + .94, H.Z(u, VB - 1.1)];
      m.tube([[H.X(u, -20), H.y + .1, H.Z(u, -20)], [H.X(u, -19.72), H.y + .5, H.Z(u, -19.72)], ...P, [H.X(u, VB - 1.25), H.y + FH + .5, H.Z(u, VB - 1.25)], [H.X(u, VB - 1), H.y + FH + .12, H.Z(u, VB - 1)]], .034, 6);
      m.mat(L.WHITE, [156, 214, 194], F.SIGN, 50);
      for (let i = 0; i < 3; i++) {
        const c = VS[i], d = i > 1 ? VB - 1.1 : VS[i + 1];
        for (const s of [1, -1]) s > 0 ? H.q([u + .006, climb(c) + .885, c], [u + .006, climb(d) + .885, d], [u + .006, climb(d) + .90, d], [u + .006, climb(c) + .90, c], 0, 0, 1, 1) : H.q([u - .006, climb(d) + .885, d], [u - .006, climb(c) + .885, c], [u - .006, climb(c) + .90, c], [u - .006, climb(d) + .90, d], 0, 0, 1, 1);
      }
    }
    // guard rail beside the upper landing
    m.g = G.SOLID;
    for (const u of [-14.92, -11.48]) {
      const y = H.y;
      H.y = y + FH;
      this.rail(u, -34, u, VB - 1.2);
      H.y = y;
    }
    // red and blue lines of light under the stairs
    this.led([255, 226, 150], 190);
    for (const u of [-14.7, -11.7]) H.q([u - .04, FH - .86, VB], [u + .04, FH - .86, VB], [u + .04, -.86, VA], [u - .04, -.86, VA], 0, 0, 1, 1);
  }
  kiosk([u, v], s) {
    const { H, m } = this, S = H.sub(u, v), c = hex(s[2]), a = 2.7, b = 1.75;
    m.mat(L.WHITE, c, F.SHINY);
    for (const x of [-a, a]) for (const z of [-b, b]) S.box(x - .05, x + .05, 0, 2.7, z - .05, z + .05, 'fblr');
    for (const z of [-b, b]) S.box(-a, a, 2.62, 2.74, z - .05, z + .05, 'fblrtu');
    for (const x of [-a, a]) S.box(x - .05, x + .05, 2.62, 2.74, -b, b, 'lrtu');
    for (const q of [1, -1]) {
      const T = S.sub(0, q * b, 0, q);
      m.mat(L.WHITE, c, F.SHINY);
      T.box(-1.75, 1.75, 2.44, 2.92, .02, .1, 'fblrtu');
      this.sign(T, s[0], 0, 2.68, 3.4, .104);
      this.led([255, 246, 226], 230);
      T.box(-a + .1, a - .1, 2.585, 2.61, -.02, .02, 'fbu');
    }
    this.tile(-a, a, -b, b, [206, 178, 142], .008, L.WOOD, 1.4, F.SHINY, S);
    if (s[1] === 'trong') return; // whoever asked for it stocks it
    const id = s[1] === 'dep' ? MK.TABLE : s[1] === 'dongho' ? MK.WATCH : MK.CASE;
    if (s[1] === 'dep') {
      for (const x of [-1.6, 0, 1.6]) {
        this.put(S, MK.TABLE, x, .5);
        this.put(S, MK.TABLE, x, -.5, 2);
      }
    } else {
      for (const x of [-1.7, 0, 1.7]) this.put(S, id, x, b - .62);
      for (const x of [-1.7, 1.7]) this.put(S, id, x, -b + .62, 2);
      this.stand.push([u - .5, v + .3, 1, 'ban']);
    }
    this.stand.push([u + (random() < .5 ? -1.4 : 1.5), v + b + .55, -1, 'xem']);
  }
  unit(S, w, d, s) {
    const { m } = this, [name, kind, bg, fg] = s, c = hex(bg), h = w / 2, food = kind === 'an' || kind === 'cafe', wide = ['sieu', 'dogia', 'phim', 'bowl', 'gym', 'truot', 'rap', 'game', 'tini'].includes(kind);
    const dark = { an: 1, phim: 1, bowl: 1, gym: 1, rap: 1, game: 1 }[kind], IH = 3.5;
    const wl = dark ? [98, 74, 60] : { thom: [70, 62, 66], vang: [244, 236, 224], choi: [255, 236, 170], tui: [240, 230, 218] }[kind] || [246, 244, 238];
    // room
    if (food || kind === 'jean') this.tile(-h, h, -d, 0, kind === 'cafe' ? [196, 158, 118] : [150, 112, 82], .004, L.WOOD, 1.6, F.SHINY, S);
    else this.tile(-h, h, -d, 0, dark ? [86, 82, 90] : [226, 222, 214], .004, L.MARBLE, 1.6, F.SHINY, S);
    m.mat(L.WHITE, wl);
    S.front(-h, h, 0, IH, -d, 0, 0, 1, 1, 205, 245);
    if (kind !== 'phim' && kind !== 'bowl') { // the name again over the counter, on a band of the shop's own colour
      m.mat(L.WHITE, c, F.SIGN, 50);
      S.front(-h + .13, h - .13, 2.68, IH - .12, -d + .03);
      this.sign(S, name, 0, 3.04, min(3.6, w * .5), -d + .035, 150, [-h + .13, h - .13, 2.68, IH - .12]);
    }
    m.mat(L.WHITE, wl);
    S.right(-h + .12, 0, IH, -d, 0, 0, 0, 1, 1, 205, 245);
    const D = kind === 'phim' ? HALL.door.map(v => v - UV(S.x, S.z)[1]) : null; // way through to the screening room
    if (D) {
      S.left(h - .12, 0, IH, -d, D[0], 0, 0, 1, 1, 205, 245);
      S.left(h - .12, 0, IH, D[1], 0, 0, 0, 1, 1, 205, 245);
      S.left(h - .12, 2.4, IH, D[0], D[1], 0, 0, 1, 1, 225, 245);
      m.mat(L.WHITE, [190, 148, 84], F.SHINY);
      for (const v of [D[0] - .1, D[1]]) S.box(h - .2, h + .02, 0, 2.5, v, v + .1, 'fbl');
      S.box(h - .2, h + .02, 2.4, 2.5, D[0], D[1], 'lu');
      this.led([40, 220, 110], 200);
      S.box(h - .17, h - .13, 2.62, 2.92, D[0] + .1, D[1] - .1, 'lfbtu');
      this.led([236, 255, 242], 235);
      const c = (D[0] + D[1]) / 2;
      S.left(h - .174, 2.68, 2.86, c - .05, c + .02); // the figure one
      S.box(h - .5, h - .16, .02, .03, D[0], D[1], 't');
    } else S.left(h - .12, 0, IH, -d, 0, 0, 0, 1, 1, 205, 245);
    this.led([255, 236, 200], 210);
    for (const q of [-h + .13, h - .19]) S.box(q, q + .06, IH - .05, IH - .02, -d, -.3, 'lru');
    S.box(-h + .2, h - .2, IH - .05, IH - .02, -d + .02, -d + .08, 'fu');
    if (!['sieu', 'phim', 'gym', 'bowl', 'truot'].includes(kind)) {
      const n = max(1, floor((w - 1.5) / 3.2)), q = max(1, floor((d - 2) / 3.4));
      for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) this.inst.push(MK.TRACK, S.X(((i + .5) / n - .5) * (w - 1), -d + 1.9 + j * 3.4), S.y + IH, S.Z(((i + .5) / n - .5) * (w - 1), -d + 1.9 + j * 3.4), atan2(S.fx, S.fz) + PI, 1, 0xffffff, 0);
    }
    m.mat(L.WHITE, [244, 241, 234]);
    S.left(-h, 0, this.CH, -d, 0, 0, 0, 1, 1, 220, 250);
    if (kind !== 'phim') S.right(h, 0, this.CH, -d, 0, 0, 0, 1, 1, 220, 250);
    this.ceil(-h, h, -d, 0, IH, S, dark ? [52, 46, 46] : [250, 249, 246], dark ? 3 : 2.4);
    this.block(S, -h - .02, -h + .14, -d, 0);
    if (D) {
      this.block(S, h - .14, h + .12, -d, D[0]);
      this.block(S, h - .14, h + .12, D[1], 0);
    } else this.block(S, h - .14, h + .02, -d, 0);
    this.block(S, -h, h, -d - .5, -d);
    // front
    m.mat(L.WHITE, c, F.SIGN, 50);
    S.box(-h, h, 2.95, this.CH, -.2, .04, 'fbu');
    const sw = min(w * .72, 5.6);
    this.sign(S, name, 0, (2.93 + this.CH) / 2, sw, .05, 150, [-h, h, 2.95, this.CH]);
    this.led([255, 240, 210], 220);
    S.box(-h + .3, h - .3, 2.93, 2.95, -.1, -.05, 'fu');
    m.mat(L.MARBLE, [222, 206, 188], F.SHINY);
    for (const x of [-1, 1]) S.box(x * h - (x > 0 ? .3 : 0), x * h + (x < 0 ? .3 : 0), 0, 2.95, -.2, .06, 'fblr', .3);
    const g = wide ? min(w * .5, 14) : min(4.4, w * .42);
    for (const x of [-1, 1]) {
      const a = x < 0 ? -h + .3 : g / 2, b = x < 0 ? -g / 2 : h - .3;
      this.block(S, a, b, -.14, .06, food ? 1.05 : 9);
      if (food) {
        m.mat(L.WOOD, [128, 88, 60], F.SHINY);
        S.box(a, b, 0, .85, -.1, .02, 'fblrt', .7);
        m.mat(L.HEDGE, [205, 215, 190]);
        S.box(a + .04, b - .04, .85, 1.1, -.13, .05, 'fblrt', .8);
        continue;
      }
      m.mat(L.WHITE, [54, 56, 60], F.SHINY);
      S.box(a, b, 0, .10, -.06, 0, 'fbt');
      S.box(a, b, 2.88, 2.95, -.06, 0, 'fbu');
      const T = Object.assign(new Frame(this.g, S.x, S.z, S.fx, S.fz), { y: S.y });
      T.front(a, b, .1, 2.88, -.03);
      const n = max(1, Math.round((b - a) / 1.9));
      for (let i = 0; i <= n; i++) {
        const q = lerp(a, b - .05, i / n);
        S.box(q, q + .05, .1, 2.9, -.06, 0, 'fblr');
      }
    }
    this.fill(S, w, d, kind, g, c, s);
  }
  // stock for each trade
  fill(S, w, d, kind, g, c, s) {
    const h = w / 2, R = this.R, put = (...a) => this.put(S, ...a), at = (u, v) => this.uv(S.X(u, v), S.Z(u, v)), dir = S.fx * FX + S.fz * FZ > 0 ? 1 : -1,
      yw = atan2(S.fx, S.fz), yi = s => atan2(-S.rx * s, -S.rz * s); // the way they face, for halls that are not Vincom
    const stand = (u, v, f, act) => this.stand.push([...at(u, v), f * dir, act, yw + (f > 0 ? 0 : PI)]), item = (id, u, y, v, r = 1.7) => this.items.push([id, S.X(u, v), S.y + y, S.Z(u, v), r]);
    const line = (A, wd, from = 1.6) => { // along the back and both sides
      const n = floor((w - .5) / wd), o = -n * wd / 2;
      for (let i = 0; i < n; i++) put(A[i % A.length], o + (i + .5) * wd, -d + .02);
      const q = floor((d - from - .7) / wd);
      for (let i = 0; i < q; i++) for (const s of [1, -1]) put(A[(i + 1) % A.length], s * (h - .14), -d + .7 + (i + .5) * wd, s > 0 ? -1 : 1);
    };
    const grid = (u0, u1, v0, v1, du, dv, f) => {
      const n = max(1, floor((u1 - u0) / du)), q = max(1, floor((v1 - v0) / dv));
      for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) f(lerp(u0, u1, (i + .5) / n), lerp(v0, v1, (j + .5) / q), i, j);
    };
    const windows = id => {
      for (const s of [1, -1]) for (let u = g / 2 + .7; u < h - .7; u += 1.15) put(id, s * u, -1.15, 0, pick([[132, 44, 46], [44, 70, 110], [186, 150, 96], [222, 214, 200], [40, 40, 46], [96, 120, 100]]));
    };
    const till = (u = 0, v = -d + 1.5) => {
      put(MK.DESK, u, v, 0, c);
      stand(u - .4, v - .45, 1, 'ban');
    };
    const IN = [-h + 1.9, h - 1.9, -d + 3.6, -2.2];
    if (kind === 'ao' || kind === 'jean') {
      line([KIT.RAIL, KIT.RAIL2], 1.36);
      windows(KIT.MANN);
      till();
      grid(...IN, 3, 2.9, (u, v, i, j) => {
        if ((i + j) & 1) put(MK.TABLE, u, v - .4);
        else {
          put(KIT.RAIL, u, v);
          put(KIT.RAIL2, u, v, 2);
        }
      });
      stand(1.6, -2.4, -1, 'xem');
      item(...this.wear(kind), 0, 1.3, -d + 1.9, 2.2);
    } else if (kind === 'giay') {
      line([MK.SHOEW], 1.53);
      windows(KIT.MANN);
      till();
      grid(...IN, 3.6, 2.8, (u, v, i, j) => (i + j) & 1 ? put(MK.TABLE, u, v - .4) : put(MK.SEAT, u, v));
      stand(-1.7, -3, 1, 'xem');
    } else if (kind === 'tui') {
      line([MK.BAGW], 1.53);
      windows(MK.CASE);
      till();
      grid(...IN, 3.6, 3.2, (u, v) => put(MK.CASE, u, v));
      stand(1.5, -3.2, -1, 'xem');
    } else if (kind === 'vang') {
      line([MK.PERF, MK.CASE], 1.62);
      grid(-h + 2, h - 2, -d + 3, -1.6, 1.62, 3, (u, v) => put(MK.CASE, u, v));
      stand(.6, -d + 2.2, 1, 'ban');
      stand(-.8, -1.3, -1, 'xem');
    } else if (kind === 'thom') {
      line([MK.PERF], 1.53);
      till();
      grid(...IN, 3.2, 2.8, (u, v) => put(MK.CASE, u, v));
      stand(1, -2.6, -1, 'xem');
    } else if (kind === 'kinh') {
      line([MK.GLASSES], 1.53);
      till();
      grid(...IN, 3, 2.8, (u, v) => put(MK.CASE, u, v));
    } else if (kind === 'mini' || kind === 'choi') {
      line(kind === 'choi' ? [MK.TOYW] : [KIT.SHELF, MK.TOYW, KIT.SHELF2], kind === 'choi' ? 1.53 : 1.5);
      till();
      grid(-h + 2, h - 2, -d + 3.8, -1.8, 1.56, 3, (u, v, i) => {
        if (i % 4 === 3) return;
        put(kind === 'choi' ? MK.TOYW : KIT.SHELF, u, v);
        put(kind === 'choi' ? MK.TOYW : MK.TOYW, u, v, 2);
      });
      stand(1.2, -1.4, -1, 'xem');
    } else if (kind === 'sieu' || kind === 'dogia') {
      const n = floor((w - 1) / (kind === 'sieu' ? .95 : 1.36)), o = -n * (kind === 'sieu' ? .95 : 1.36) / 2;
      for (let i = 0; i < n; i++) put(kind === 'sieu' ? KIT.FRIDGE : i & 1 ? KIT.SHELF : KIT.BENCHT, o + (i + .5) * (kind === 'sieu' ? .95 : 1.36), -d + .02, 0, [[40, 120, 180], [200, 40, 40], [40, 130, 80]][i / 4 % 3 | 0]);
      grid(-h + 1.8, h - 1.8, -d + 2.6, -3.6, 2.9, 1.34, (u, v, i, j) => {
        put(j & 1 ? KIT.SHELF : KIT.SHELF2, u - .02, v, -1);
        put(j & 1 ? KIT.SHELF2 : KIT.SHELF, u + .02, v, 1);
      });
      for (const u of [-6, -2, 2, 6]) if (abs(u) < h - 2) {
        put(MK.DESK, u, -1.9, 1, c);
        stand(u - .6, -1.9, 1, 'ban');
      }
      if (kind === 'sieu') {
        item('banhmi', 2.4, 1.2, -1.9);
        item('nuocmia', -2.4, 1.2, -1.9);
        for (const u of [-9, 9]) put(KIT.SACKS, u, -1.8);
      }
    } else if (kind === 'an') {
      const n = floor((w - 1.4) / 2.5);
      for (let i = 0; i < n; i++) put(i & 1 ? KIT.BAR : KIT.KITCHEN, (i - (n - 1) / 2) * 2.5, -d + .02);
      grid(-h + 1, h - 1, -d + 3.2, -.9, 2.25, 2.75, (u, v, i, j) => {
        if (abs(u) < 1.2) return;
        put(MK.DINE, u, v - 1.07, 0, [c, [120, 44, 34], [60, 66, 60]][(i + j) % 3]);
        if (R.chance(.42)) {
          const a = at(u - .28, v - 1.07 + .36), b = at(u + .1, v - 1.07 + 1.79);
          this.seats.push([...a, dir, .47, 'talk', yw], [...b, -dir, .47, 'talk', yw + PI]);
        }
      });
      put(MK.DESK, g / 2 + 1.4, -1, 0, c);
      item('noan', g / 2 + 1.4, 1.25, -.6, 2);
      stand(g / 2 + 1.2, -1.5, 1, 'ban');
      this.m.g = G.DETAIL;
      const hood = /BBQ|GoGi|Gyu|Dookki/.test(s[0]);
      grid(-h + 1, h - 1, -d + 3.2, -.9, 2.25, 2.75, (u, v) => { // lamps, or copper smoke pipes, over the tables
        if (abs(u) < 1.2) return;
        if (hood) {
          this.m.mat(L.WHITE, [150, 98, 66], F.SHINY);
          this.m.cyl(S.X(u, v), S.y + 1.75, S.Z(u, v), .15, S.y + 1.95, .055, 14, false);
          this.m.cyl(S.X(u, v), S.y + 1.95, S.Z(u, v), .055, S.y + 3.5, .055, 10, false);
          for (let y = 2.15; y < 3.4; y += .18) this.m.cyl(S.X(u, v), S.y + y, S.Z(u, v), .062, S.y + y + .03, .062, 10, false);
          this.led([255, 206, 130], 255);
          this.m.cyl(S.X(u + .4, v), S.y + 3.40, S.Z(u + .4, v), .05, S.y + 3.49, .05, 8, true);
          return;
        }
        this.m.mat(L.WHITE, [30, 28, 28]);
        this.m.cyl(S.X(u, v), S.y + 2.3, S.Z(u, v), .19, S.y + 2.55, .05, 12, false);
        this.m.cyl(S.X(u, v), S.y + 2.55, S.Z(u, v), .008, S.y + 3.5, .008, 4, false);
        this.led([255, 206, 130], 255);
        this.m.ball(S.X(u, v), S.y + 2.33, S.Z(u, v), .07, 8, 5);
      });
      this.m.g = G.SOLID;
    } else if (kind === 'cafe') {
      const n = floor((w - 1.6) / 2.05);
      for (let i = 0; i < n; i++) put(KIT.BAR, (i - (n - 1) / 2) * 2.05, -d + .6);
      grid(-h + 1.2, h - 1.2, -d + 3.4, -1, 2.6, 2.1, (u, v) => {
        if (abs(u) < 1.4) return;
        put(MK.CAFE, u, v, 0, pick([[120, 72, 48], [52, 54, 60], [126, 40, 40]]));
        for (const s of [1, -1]) if (R.chance(.5)) this.seats.push([...at(u + s * .82, v + .42), [s], .46, R.chance(.5) ? 'text' : 'talk', yi(s)]);
      });
      item('caphe', 0, 1.3, -d + 1.6, 2.4);
      stand(0, -d + .9, 1, 'ban');
      stand(.6, -d + 2.5, -1, 'xem');
    } else if (kind === 'anh') {
      grid(-h + 1.6, h - 1.6, -d + 2, -3, 2.6, 3.4, (u, v, i) => put(MK.MUPI, u, v, i & 1, pick([[245, 150, 180], [120, 190, 230], [250, 210, 110]])));
      line([KIT.PHONES], 1.4, 6);
      till(0, -d + 1.6);
    } else if (kind === 'hoc') {
      till(0, -d + 2.2);
      grid(-h + 2, h - 2, -d + 4, -2, 4.4, 2.6, (u, v) => {
        put(MK.CAFE, u, v, 0, [[230, 96, 60], [60, 130, 190], [70, 150, 100]][abs(u * 7 | 0) % 3]);
        for (const s of [1, -1]) this.seats.push([...at(u + s * .82, v + .42), [s], .46, 'talk', yi(s)]);
      });
      for (const s of [1, -1]) for (let v = -d + 2; v < -1.6; v += 2) put(MK.SCREEN, s * (h - .14), v, s > 0 ? -1 : 1, [230, 110, 60]);
    } else if (kind === 'phim') {
      for (const u of [-7.5, -2.5, 2.5, 7.5]) {
        put(MK.DESK, u, -d + 3, 0, c);
        stand(u - .4, -d + 2.4, 1, 'ban');
      }
      for (let u = -h + 1.6; u < h - 1; u += 1.7) put(MK.SCREEN, u, -d + .02, 0, pick([[70, 110, 170], [190, 80, 60], [90, 60, 120], [210, 150, 60], [50, 120, 100]]));
      this.sign(S, 'Phim đang chiếu', 0, 2.9, 5, -d + .06);
      for (const s of [1, -1]) for (let v = -d + 1.4; v < -1.4; v += 1.7) if (s < 0 || abs(v + 3.9) > 1.5) put(MK.SCREEN, s * (h - .14), v, s > 0 ? -1 : 1, pick([[70, 110, 170], [190, 80, 60], [90, 60, 120]]));
      for (const u of [-14, -9, 9, 14]) for (const v of [-6.1, -8.6]) {
        put(MK.SEAT, u, v);
        this.seats.push([...at(u + .3, v + .3), dir, .47, 'talk'], [...at(u - .4, v + .3), dir, .47, 'talk']);
      }
      item('phim', 2.5, 1.3, -d + 3.5, 2.6);
      stand(-2.4, -d + 4.4, -1, 'xem');
    } else if (kind === 'bowl') {
      const n = floor((w - 3) / 2);
      for (let i = 0; i < n; i++) put(MK.LANE, (i - (n - 1) / 2) * 1.86, -d + .1);
      for (let i = 0; i < n / 3; i++) stand((i - n / 6) * 5.6, -1.6, -1, 'xem');
    } else if (kind === 'gym') {
      const m = this.m;
      grid(-h + 1.6, h - 1.6, -d + 1.6, -1.6, 2, 3.4, (u, v) => { // treadmills facing the gallery
        m.mat(L.WHITE, [34, 36, 40], F.SHINY);
        S.box(u - .42, u + .42, 0, .18, v - .9, v + .9, 'fblr');
        m.mat(L.WHITE, [58, 60, 66]);
        S.top(u - .42, u + .42, .18, v - .9, v + .9);
        m.mat(L.WHITE, [180, 184, 190], F.SHINY);
        for (const q of [-.4, .4]) m.tube([[S.X(u + q, v + .75), S.y + .15, S.Z(u + q, v + .75)], [S.X(u + q, v + .9), S.y + 1.3, S.Z(u + q, v + .9)], [S.X(u + q, v + .4), S.y + 1.05, S.Z(u + q, v + .4)]], .025, 5);
        m.mat(L.WHITE, [30, 32, 36], F.SHINY);
        S.box(u - .42, u + .42, 1.22, 1.5, v + .86, v + .92, 'fblrtu');
        this.led([90, 190, 230], 160);
        S.back(u - .2, u + .2, 1.27, 1.45, v + .858);
        this.block(S, u - .45, u + .45, v - .9, v + .95, 1.4);
      });
      line([MK.MUPI], 3, 6);
    } else if (kind === 'truot') {
      const m = this.m, a = h - 1.6, b = d / 2 - 1.6, v0 = -d / 2 - .4;
      this.tile(-a, a, v0 - b, v0 + b, [176, 206, 232], .01, L.WHITE, 2, F.SHINY, S);
      m.mat(L.WHITE, [240, 244, 248], F.SHINY);
      for (const [p, q, r, s] of [[-a, a, v0 - b - .06, v0 - b], [-a, -g / 4, v0 + b, v0 + b + .06], [g / 4, a, v0 + b, v0 + b + .06], [-a - .06, -a, v0 - b, v0 + b], [a, a + .06, v0 - b, v0 + b]]) {
        S.box(p, q, 0, .9, r, s, 'fblrt');
        this.block(S, p, q, r, s, 1);
      }
      this.led([80, 160, 255], 220);
      for (const s of [1, -1]) S.box(-a, a, .92, .95, v0 + s * b - .02, v0 + s * b + .02, 'fbt');
      for (const u of [-6, 6]) put(MK.SEAT, u, -1.5, 0);
    }
  }
  wear(kind) {
    const T = kind === 'jean' ? ['jeanden', 'jeanxam'] : ['aoden', 'aoxanh', 'aodo', 'aohong', 'aovang', 'aola', 'aoxam', 'aotrang', 'aosoc', 'nonden', 'aocaro', 'kinh', 'aobong', 'baloden', 'aosomi', 'aophoi', 'nondo', 'balonau'];
    Builder.n = (Builder.n || 0) + 1;
    return [T[Builder.n % T.length]];
  }
}

const CLERK = ['Dạ em chào anh, anh cứ coi tự nhiên nghen!', 'Hàng mới về đó anh.', 'Anh kiếm size nào để em lấy cho.', 'Dạ bữa nay đang giảm giá đó anh.'];
export class Mall {
  film() { return this.cine.film(); }
  constructor(G0) {
    this.G = G0;
    this.on = false;
    this.wait = 0;
    this.k = 1;
    this.room = { id: 'mall', items: [], hi: ['Mát lạnh! Vô Vincom rồi.'] };
    this.lift = new Lifts(this, PT, UV, Y, N, [FX, FZ]);
    this.cine = new Cinema(this, PT, UV, Y(N - 1));
    this.visits = new Visits(G0, this);
  }
  // ---- the world while inside
  hole(u, v, k, r = 0) {
    const h = HOLE(k);
    return !!h && u > h[0] - r && u < h[1] + r && v > h[2] - r && v < h[3] + r;
  }
  floor(x, z, y = Y(1)) {
    const [u, v] = UV(x, z), k = level(y), lf = abs(u) > 52 ? this.lift.floor(u, v, y) : undefined, onLane = u > -14.95 && u < -11.45 && v > -34.4 && v < -19.6;
    if (lf != null) return lf;
    if (this.cine.has(u, v, y)) return this.cine.floor(u);
    if (onLane && v < -20 && v > -34) {
      const s = surf(v, y);
      if (s != null && (this.hole(u, v, k) || abs(s - y) < .5)) return s;
    }
    return this.hole(u, v, k) ? null : Y(k);
  }
  hit(x, z, r, y) {
    const [u, v] = UV(x, z), k = level(y), yl = y - Y(k);
    if (abs(u) > 52 - r && v > -31 && v < -23) return this.lift.solid(u, v, r, y);
    if (abs(u) > 52 - r || v < -54 + r || v > -2 - r) return true;
    // stairs and the space round them
    const e = r + .04, slot = u > -14.95 - e && u < -11.45 + e && v < -20 + e && v > -34 - e;
    if (slot) {
      const s = surf(clamp(v, -34, -20), y), q = r * .55;
      const lane = LANES.some(([a, b]) => u > a + q && u < b - q);
      if (s == null) { if (this.hole(u, v, k, r) || k === 0) return true; } else if (!lane && (this.hole(u, v, k, r) || climb(v) < 2.2 && k === level(s))) return true;
    } else if (this.hole(u, v, k, r + .03)) return true;
    for (const b of this.fl[k].box) if (u > b[0] - r && u < b[1] + r && v > b[2] - r && v < b[3] + r && yl < b[4]) return true;
    return false;
  }
  plane(y) { return Y(level(y - .9)); }
  // may the camera be here?
  shut(x, y, z) {
    const [u, v] = UV(x, z), r = .16, yy = y - Y1, k = clamp(floor(yy / FH), 0, N - 1), yl = yy - k * FH;
    if (abs(u) > 52 - r && v > -31 && v < -23) return !this.lift.sees(x, y, z);
    if (this.cine.has(u, v, y)) return this.cine.shut(u, v, y);
    if (abs(u) > 52 - r || v < -54 + r || v > -2 - r || yy < .1) return true;
    const open = u > -15 + r && u < 15 - r && v > -34 + r && v < -20 - r;
    if (open && yy > FH + .2) {
      if (u < -11.3 && surf(v, y + .4) != null && abs(surf(v, y + .4) - y) < .5) return true;
      return k === N - 1 && yl > 5.8;
    }
    if (yl > (abs(u) < 21 && v > -40 && v < -14 || abs(u) > 21 && v > -31 && v < -23 || abs(u) < 6 && v > -14 ? CH : 3.5) - .12) return true;
    for (const b of this.fl[k].box) if (u > b[0] - r && u < b[1] + r && v > b[2] - r && v < b[3] + r && yl < b[4] + .1) return true;
    return false;
  }
  make() {
    if (this.fl) return;
    const R = this.G.R;
    Builder.n = 0;
    this.fl = FLOORS.map((_, k) => {
      const b = new Builder(k), o = (b.m.orient(), b.m.out()), gl = b.g.out();
      return { ...b, m: null, H: null, mark: { m: R.mesh(o), x: o.cx, y: (o.y0 + o.y1) / 2, z: o.cz, r: 75, max: 0, name: 'mall' + k, glass: R.mesh(gl) }, tris: (o.cnt[0] + o.cnt[1] + o.cnt[2]) / 3 };
    });
    this.room.items = this.fl.flatMap(f => f.items.map(([id, x, y, z, r]) => ({ id, x, y, z, R: r })).concat(f.calls));
    const S = this.step1 = [], n = this.nst = 23, a = atan2(FX, FZ);
    for (let k = 0; k < N - 1; k++) for (let l = 0; l < 2; l++) for (let i = 0; i < n; i++) S.push(MK.STEP, 0, 0, 0, a, 1, 0xffffff, 0);
    for (let k = 0; k < N - 1; k++) for (const [p, q] of LANES) for (const [v, y] of [[-20.6, 0], [VB - 1.1, FH]]) {
      const [x, z] = PT((p + q) / 2, v);
      this.fl[k].inst.push(MK.TREAD, x, Y(k) + y + .004, z, a, 1, 0xffffff, 0);
    }
  }
  near(k0) { // furniture to draw: this floor whole, the others only round the atrium
    const o = [], full = [];
    for (let k = 0; k < N; k++) {
      if (abs(k - k0) > 3) continue;
      const I = this.fl[k].inst;
      for (let i = 0; i < I.length; i += 8) {
        if (k !== k0) {
          const [u, v] = UV(I[i + 1], I[i + 3]);
          if (abs(u) > 21 || v > -11 || v < -44) continue;
        } else for (let j = 0; j < 8; j++) full.push(I[i + j]);
        for (let j = 0; j < 8; j++) o.push(I[i + j]);
      }
    }
    this.nS = o.length;
    this.nL = this.nS + this.step1.length;
    this.pk = k0;
    this.ext = new Float32Array(this.nL + 8 * 160).fill(-1);
    this.ext.set(o);
    this.ext.set(this.step1, o.length);
    this.G.W.still = new Float32Array(full);
    this.G.W.shade = this.fl.slice(0, k0 + 1).map(f => f.mark);
    this.G.W.bump();
  }
  extra(dt) {
    if (this.visits.on) return this.visits.extra(dt);
    const E = this.ext, L0 = this.nst * .41;
    this.run = ((this.run || 0) + dt * .5) % .41;
    let i = this.nS;
    for (let k = 0; k < N - 1; k++) for (let l = 0; l < 2; l++) for (let n = 0; n < this.nst; n++, i += 8) {
      const s = n * .41 + (l ? .41 - this.run : this.run), v = -20.75 - s, [x, z] = PT((LANES[l][0] + LANES[l][1]) / 2, v);
      E[i + 1] = x;
      E[i + 2] = Y(k) + climb(v) - (s < .1 || s > L0 - .1 ? .05 : 0);
      E[i + 3] = z;
    }
    E.fill(-1, this.nL);
    const L = this.lift.parts([], this.pk), c = this.cine, h = this.G.hero;
    if (c.seat) L.push(MK.POP, h.x + sin(h.yaw) * .30, h.y + .60, h.z + cos(h.yaw) * .30, 0, 1, 0xffffff, 0);
    E.set(L.slice(0, 1280), this.nL);
    return E;
  }
  // ---- in and out
  door(h) {
    const [u, v] = UV(h.x, h.z);
    return abs(u) < 13.5 && v < 2.1 && v > -1;
  }
  enter(k = 1) {
    if (this.visits.on) this.visits.leave(true);
    const G = this.G, h = G.hero, T = G.town, W0 = G.W, R = G.R;
    if (this.on) return;
    this.make();
    this.on = true;
    this.back = { men: T.men, rides: T.rides, talks: T.talks, marks: W0.marks, still: W0.still, hood: h.hood };
    T.men = [];
    T.rides = [];
    T.talks = [];
    W0.indoor = this;
    W0.marks = this.fl.map(f => f.mark);
    R.indoor = true;
    if (R.pb) R.pb.n = 0;
    const p = PT(0, -5);
    h.place(p[0], p[1], atan2(-FX, -FZ), Y(k));
    h.cp = -.08;
    this.k = k;
    this.near(k);
    this.crowd();
    document.body.classList.add('mall');
    G.ui.toast('Vincom Xuân Khánh · Tầng 1. Bước lên thang cuốn là nó tự chở đi', 4600);
  }
  get name() { return this.visits.on ? this.visits.name : FLOORS[this.k].n; }
  get title() { return this.visits.on ? this.visits.title : 'Vincom Xuân Khánh'; }
  // out at once, wherever he is going next
  quit() { if (this.visits.on) this.visits.leave(true); else if (this.on) this.leave(1); }
  leave(jump) {
    const G = this.G, h = G.hero, T = G.town, W0 = G.W, R = G.R, B = this.back;
    this.on = false;
    this.lift.in = this.lift.st = null;
    this.lift.w = 0;
    this.lift.show(false);
    this.cine.rise(1);
    this.cine.menu(false);
    this.cine.w = this.cine.dim = this.cine.dark = 0;
    W0.indoor = null;
    W0.shade = null;
    W0.still = B.still;
    W0.marks = B.marks;
    W0.extra = null;
    T.men = B.men;
    T.rides = B.rides;
    T.talks = [];
    R.indoor = false;
    if (R.pb) R.pb.n = 0;
    if (!jump) {
      const p = PT(0, 3.4);
      h.place(p[0], p[1], atan2(FX, FZ), 0);
      h.y = W0.floor(p[0], p[1], .3) ?? 0;
    }
    W0.bump();
    W0.t0 = 0;
    this.wait = 1.5;
    document.body.classList.remove('mall');
  }
  // where a saved game should wake up
  out() {
    if (this.visits.on) return this.visits.out();
    const p = PT(0, 3.4);
    return [...p, atan2(FX, FZ), .15];
  }
  // ---- people
  crowd() {
    const T = this.G.town, q = { low: .45, med: .7, high: 1, ultra: 1.2 }[this.G.R.qn] || 1;
    this.lv ||= new Set();
    this.lv.clear();
    T.men = [];
    for (let k = max(0, this.k - 1); k <= min(N - 1, this.k + 1); k++) this.fillFloor(k, k === this.k ? q : q * .6);
  }
  fillFloor(k, q) {
    if (this.lv.has(k)) return;
    this.lv.add(k);
    const T = this.G.town, f = this.fl[k], KIND = ['nam1', 'nam1', 'nam3', 'nam3', 'tay', 'nu1', 'nu1', 'nu4', 'nu4', 'nu5', 'nu5', 'nu5'],
      man = (kind, u, v, yaw) => {
        const [x, z] = PT(u, v), m = T.make(kind, x, z, yaw);
        m.y = Y(k);
        m.keep = 1;
        m.lv = k;
        m.mask &= ~(8 | 4);
        return m;
      }, face = d => d.length ? atan2(-FZ * d[0], FX * d[0]) : atan2(FX * d, FZ * d);
    for (const [u, v, d, act] of f.stand) {
      if (act !== 'ban' && random() > q * .8) continue;
      const m = man(act === 'ban' ? pick(['nu1', 'nu4', 'nu5', 'nam3']) : pick(KIND), u, v, face(d));
      m.st = 'stay';
      m.yaw0 = m.yaw;
      if (act === 'ban') {
        m.clerk = 1;
        m.P[1] = [.12, .12, .14];
      } else this.G.town.idle(m, pick(['text', 'photo', 'talk']));
      m.st = 'stay';
    }
    const S = f.seats.slice().sort(() => random() - .5).slice(0, 16 * q | 0);
    for (const [u, v, d, h, act] of S) {
      const m = man(pick(KIND), u, v, face(d));
      m.st = 'sit';
      m.h = h;
      m.act0 = act;
    }
    if (f.hall) for (const [u, v, y] of f.hall.slice().sort(() => random() - .5).slice(0, 34 * q | 0)) { // an audience
      const m = man(pick(KIND), u, v, face([1]));
      m.y += y;
      m.st = 'sit';
      m.h = .46;
    }
    const ring = [[-18.4, -17], [0, -16.6], [18.4, -17], [18.4, -27], [18.4, -37.4], [0, -37.6], [-18.4, -37.4], [-18.4, -27]];
    for (let i = 0; i < 15 * q; i++) {
      const wing = random() < .4, s = random() < .5 ? 1 : -1, a = random() * 8 | 0, p = wing ? [s * (23 + random() * 26), -25 + random() * .8 - (random() < .5 ? 0 : 4.4)] : ring[a],
        m = man(pick(KIND), p[0] + random() - .5, p[1] + random() * 1.6 - .8, random() * 6.28);
      m.sp *= .72;
      m.at = a;
      m.dir = random() < .5 ? 1 : 7;
      m.plan = () => {
        if (wing) {
          m.dir = -m.dir || -1;
          m.q.push(PT(s * (m.dir > 0 ? 49 : 23), p[1] + random() * .8 - .4));
        } else {
          m.at = (m.at + m.dir) % 8;
          m.q.push(PT(ring[m.at][0] + random() * 1.4 - .7, ring[m.at][1] + random() * 1.4 - .7));
        }
      };
      m.st = 'walk';
    }
  }
  step(dt) {
    if (this.visits.on) return this.visits.step(dt);
    if (!this.on) { this.visits.detect(dt); if (this.visits.on || this.G.busy) return; }
    const G = this.G, h = G.hero, walk = G.P.mode === 'walk' && !G.free && !G.intro;
    if (!this.on) {
      this.wait -= dt;
      if (!walk || h.st !== 'foot' || h.air || G.busy || G.ui.open || this.wait > 0 || hypot(h.x - AT[0], h.z - AT[1]) > 16 || !this.door(h)) return;
      this.wait = 3;
      if (G.cops.stars) return G.ui.toast('Đang bị rượt, bảo vệ không cho vô Vincom', 2600);
      if (G.quest.cur?.s?.time) return G.ui.toast('Đang làm nhiệm vụ gấp, xong rồi hãy vô', 2600);
      G.quest.save();
      G.quest.fade('Vincom Plaza Xuân Khánh', () => this.enter());
      return;
    }
    const [u, v] = UV(h.x, h.z);
    if (abs(u) > 60 || v > 3 || v < -60) return this.quit(); // woken up somewhere else in town
    if (walk && !G.busy && h.st === 'foot') {
      if (v > -2.7 && level(h.y) === 1 && abs(u) < 6) {
        G.quest.fade('Ra đường 30 Tháng 4', () => this.leave());
        return;
      }
    }
    if (u > -14.95 && u < -11.45 && !h.air) this.carry(h, u, v, dt);
    for (const m of G.town.men) if (m.st === 'walk' && abs(m.x - h.x) < 40) {
      const [a, b] = UV(m.x, m.z);
      if (a > -14.95 && a < -11.45) this.carry(m, a, b, dt);
    }
    this.lift.step(dt);
    this.cine.step(dt);
    const go = this.lift.in?.v, k = go ? go.t > .5 ? go.k : this.k : level(h.y - .6);
    if (k !== this.k) {
      this.k = k;
      this.near(k);
      for (const m of G.town.men) if (abs(m.lv - k) > 1) m.dead = 1;
      for (const q of [...this.lv]) if (abs(q - k) > 1) this.lv.delete(q);
      const q = { low: .45, med: .7, high: 1, ultra: 1.2 }[G.R.qn] || 1;
      for (let i = max(0, k - 1); i <= min(N - 1, k + 1); i++) this.fillFloor(i, q * (i === k ? 1 : .8));
      G.ui.toast(FLOORS[k].n, 1800);
    }
    if ((this.tk = (this.tk || 3) - dt) < 0) {
      this.tk = 7;
      const m = G.town.men.find(o => o.clerk && abs(o.y - h.y) < 1 && hypot(o.x - h.x, o.z - h.z) < 4.5);
      if (m) G.town.say(m, pick(CLERK), 3);
    }
  }
  carry(o, u, v, dt) {
    if (v > -20.8 || v < VB - .6) return;
    const l = LANES.findIndex(([a, b]) => u > a - .1 && u < b + .1), s = surf(v, o.y);
    if (l < 0 || s == null) return;
    const d = (l ? 1 : -1) * .5 * dt;
    o.x += FX * d;
    o.z += FZ * d;
    o.y = surf(v + d, o.y) ?? o.y;
  }
  light(env) {
    if (this.visits.on) return this.visits.light(env);
    env.dir = [.10, .985, .14];
    env.sunC = [1.0, .96, .90];
    env.top = [.74, .74, .74];
    env.bot = [.96, .95, .92];
    env.zen = [.5, .5, .5];
    env.hor = [.5, .48, .45];
    env.glow = [0, 0, 0];
    env.night = 0;
    env.win = .5;
    env.fog = .0002;
    env.mist = 0;
    env.lamp = 0;
    env.sign = 1.05;
    env.exp = 1.08;
    env.sat = 1.3;
    env.bloom = .085;
    env.bloomT = 2.2;
    env.wet = 0;
    env.rain = 0;
    env.cloud = 0;
    this.cine.light(env);
  }
}
