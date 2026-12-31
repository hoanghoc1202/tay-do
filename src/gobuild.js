// Inside GO! Cần Thơ. Ground floor: a mall of shops round a food court and a play zone.
// Upper floor: lobby, cinema and games, then the hypermarket behind the red "GO! xin chào" gate.
// Look taken from public photographs (docs/NOI-THAT.md); the plan itself is our own.
import { MB, Frame, F, G } from './mesh.js';
import { L } from './layers.js';
import { Rng, clamp, lerp } from './util.js';
import { KIT } from './shopkit.js';
import { MK, SOLIDK } from './mallkit.js';
import { GK, SOLIDG } from './gokit.js';
import { Builder } from './mall.js';
import { GOSHOPS as SH, GONAMES, GR, GOODS_GO } from './godata.js';
const { sin, cos, abs, min, max, PI, atan2, floor } = Math, W = [255, 255, 255], RED = [212, 32, 42], TAU = PI * 2;
export const LANES = [[-4.8, -3.48], [-6.32, -5.0]]; // up, down
const WL = [246, 245, 241], hex = c => [1, 3, 5].map(i => parseInt(c.length < 5 ? c[(i + 1) / 2].repeat(2) : c.slice(i, i + 2), 16));
const num = c => c[0] * 65536 + c[1] * 256 + c[2];
const GO = {
  CH: 4.5,
  init(site, k) {
    this.s = site; this.k = k; this.y = site.y(k);
    this.m = new MB(...site.at, 180, 90000); this.H = new Frame(this.m, ...site.at, site.fx, site.fz); this.H.y = this.y;
    this.g = new MB(...site.at, 180, 4000); this.g.mat(L.WHITE, [150, 206, 190]); this.GH = new Frame(this.g, ...site.at, site.fx, site.fz); this.GH.y = this.y;
    for (const q of ['box', 'inst', 'seats', 'stand', 'items', 'calls', 'people', 'poi', 'carts']) this[q] = [];
    this.R = new Rng(k * 91 + 17); this.m.sd = 0; this.routes = [];
    this.height = k ? 6.8 : 4.5; this.CH = k ? 4.2 : 4.5;
    k ? this.upper() : this.lower();
    this.lift(); this.m.orient(); this.g.orient();
    return this;
  },
  uv(x, z) { return this.s.uv(x, z); },
  lid(u, v) { return this.k && (u > 3.5 || v < -45) ? 6.6 : this.CH; },
  // ---- helpers
  at(u, v, d = 'f', y = 0) { // frame at (u, v) looking f +v, b -v, r +u, l -u
    const H = this.H, D = { f: [H.fx, H.fz], b: [-H.fx, -H.fz], r: [H.rx, H.rz], l: [-H.rx, -H.rz] }[d], S = new Frame(this.m, H.X(u, v), H.Z(u, v), ...D);
    S.y = this.y + y; return S;
  },
  put(S, id, su, sv, q = 0, c = W, dy = 0, solid = true) {
    const a = q * PI / 2, o = solid && (SOLIDG[id] || SOLIDK[id]);
    this.inst.push(id, S.X(su, sv), S.y + dy, S.Z(su, sv), atan2(S.fx, S.fz) + a, 1, num(c), 0);
    if (!o) return;
    const C = [1, 0, -1, 0][(q + 4) % 4], s = [0, 1, 0, -1][(q + 4) % 4], P = [[-o[0], o[1]], [o[0], o[2]]].map(([x, z]) => this.uv(S.X(su + x * C + z * s, sv - x * s + z * C), S.Z(su + x * C + z * s, sv - x * s + z * C)));
    this.wall(P[0][0], P[1][0], P[0][1], P[1][1], o[3]);
  },
  wall(u0, u1, v0, v1, h = 9, y = 0) { this.box.push([min(u0, u1), max(u0, u1), min(v0, v1), max(v0, v1), y, h]); },
  hang(id, u, v, y, q = 0, c = W) { this.inst.push(id, this.H.X(u, v), this.y + y, this.H.Z(u, v), atan2(this.H.fx, this.H.fz) + q * PI / 2, 1, num(c), 0); },
  sign(S, name, u, y, w, v, e = 170, on) { // on: the whole board behind the name, in the very same printed colour
    const i = GONAMES.findIndex(n => n[0] === name), r = i % GR;
    if (on) this.run(S, on[0], on[1], (on[2] + on[3]) / 2, on[3] - on[2], v, L.GON0 + (i / GR | 0), r, GR, e), v += .012;
    this.m.mat(L.GON0 + (i / GR | 0), W, F.SIGN, e);
    S.front(u - w / 2, u + w / 2, y - w / 16, y + w / 16, v, 0, 1 - (r + .98) / GR, 1, 1 - (r + .02) / GR);
  },
  board(S, i, u, y, w, v, e = 120) { const r = i % 8; this.m.mat(L.GOB0 + (i >> 3), W, F.SIGN, e); S.front(u - w / 2, u + w / 2, y - w / 16, y + w / 16, v, 0, 1 - (r + .98) / 8, 1, 1 - (r + .02) / 8); },
  hung(i, u, v, y, w, d = 'f') { // board on two rods, printed both sides
    const { m } = this, h = w / 8, top = this.lid(u, v);
    m.mat(L.WHITE, [240, 240, 238]);
    const S = this.at(u, v, d); S.box(-w / 2 - .03, w / 2 + .03, y - h / 2 - .03, y + h / 2 + .03, -.03, .03, 'lrtu');
    for (const q of ['f', 'b']) this.board(this.at(u, v, q === 'f' ? d : { f: 'b', b: 'f', l: 'r', r: 'l' }[d]), i, 0, y, w, .031);
    m.mat(L.METAL, [150, 154, 158]); for (const x of [-w * .4, w * .4]) S.box(x - .008, x + .008, y + h / 2, top, -.008, .008, 'fblr');
  },
  run(S, a, b, y, h, v, layer, r, n, e) { this.m.mat(layer, W, F.SIGN, e); S.front(a, b, y - h / 2, y + h / 2, v, .001, 1 - (r + .94) / n, .003, 1 - (r + .06) / n); }, // the plain edge of a printed row, drawn out to any length
  band(S, i, u, y, w, v, e = 90) { const r = i % 4; this.m.mat(L.GOA0 + (i >> 2), W, F.SIGN, e); S.front(u - w / 2, u + w / 2, y - w / 8, y + w / 8, v, 0, 1 - (r + .985) / 4, 1, 1 - (r + .015) / 4); },
  fascia(S, a, b, y0, y1, v, list, tw = 5.4) { // red band over a counter with its words
    const { m } = this; m.mat(L.WHITE, [213, 32, 43], F.SIGN, 90); S.box(a, b, y0, y1, v - .12, v, 'flrtu');
    m.mat(L.WHITE, W, F.SIGN, 90); S.box(a, b, y0 - .05, y0, v - .1, v + .01, 'fu');
    if (list.length) this.run(S, a, b, (y0 + y1) / 2, y1 - y0, v + .003, L.GOA0 + (list[0] >> 2), list[0] % 4, 4, 90);
    list.forEach((i, q) => this.band(S, i, lerp(a, b, (q + .5) / list.length), (y0 + y1) / 2, min(tw, (y1 - y0) * 3.9, (b - a) / list.length - .2), v + .006));
  },
  poster(k, u, v, y, d = 'f', w = .8) { // price card hanging on two threads
    const { m } = this, c = k % 4, r = k >> 2, top = this.lid(u, v);
    for (const q of [d, { f: 'b', b: 'f', l: 'r', r: 'l' }[d]]) { m.mat(L.GOP0, W, F.SIGN, 90); this.at(u, v, q).front(-w / 2, w / 2, y, y + w * 2, .008, c / 4 + .002, 1 - (r + 1) / 2 + .002, (c + 1) / 4 - .002, 1 - r / 2 - .002); }
    m.mat(L.METAL, [170, 174, 178]); const S = this.at(u, v, d); for (const x of [-w * .42, w * .42]) S.box(x - .004, x + .004, y + w * 2, top, -.004, .004, 'fblr');
  },
  doodle(S, i, u, y, w, v) { const r = i >> 2, c = i % 4; if (v < .1 || v > .105 && w === 2) { this.m.mat(L.WHITE, [214, 215, 214]); S.box(u - w / 2 - .06, u + w / 2 + .06, y - w / 2 - .06, y + w / 2 + .06, 0, v - .002, 'flrtu'); } this.m.mat(L.GOD, WL); S.front(u - w / 2, u + w / 2, y - w / 2, y + w / 2, v, c / 4 + .003, 1 - (r + 1) / 4 + .003, (c + 1) / 4 - .003, 1 - r / 4 - .003); },
  print(S, k, a, b, y0, y1, v) { this.m.mat(L.GOS, W, F.SIGN, 60); S.front(a, b, y0, y1, v, 0, 1 - (k + .985) / 4, (b - a) / ((y1 - y0) * 4), 1 - (k + .015) / 4); },
  tiles(u0, u1, v0, v1, y = 0) { this.tile(u0, u1, v0, v1, [250, 248, 243], y, L.GOF, 3.6, F.SHINY); },
  rects(f, u0, u1, v0, v1) { // everything but the well of the escalators
    const [a, b, va, vb] = this.s.stair, p = a - .12, q = b + .12;
    f(u0, p, v0, v1); f(q, u1, v0, v1); f(p, q, v0, vb); f(p, q, va, v1);
  },
  clerk(u, v, yaw, kind = this.R.pick(['nu1', 'nu4', 'nu5', 'nam3'])) { this.people.push({ u, v, kind, clerk: true, yaw }); },
  stand1(u, v, d, act = 'xem') { const S = this.at(0, 0, d); this.stand.push([u, v, 0, act, atan2(S.fx, S.fz)]); },
  point(id, u, v, label, more) { this.poi.push({ id, u, v, label, ...more }); },
  pick(set, u, v) { this.point('basket', u, v, 'E · Lấy ' + { rau: 'rau củ', trai: 'trái cây', thit: 'thịt', ca: 'cá, tôm', banh: 'bánh mì', chin: 'đồ ăn chín', sua: 'sữa, trứng', lanh: 'đồ đông lạnh', tet: 'hàng Tết', mi: 'mì, phở gói', gao: 'gạo, gia vị', snack: 'bánh kẹo', nuoc: 'nước uống', tra: 'cà phê, trà', giat: 'bột giặt', goi: 'dầu gội', nha: 'đồ bếp', may: 'đồ điện' }[set], { set: GOODS_GO[set] }); },
  shaft(u, v, w, h, y0, y1, s = .34) { // round-cornered white pillar with a red belt
    const { m, H } = this; m.mat(L.WHITE, [244, 244, 240]); H.box(u - s, u + s, y0, y1, v - s, v + s, 'fblr', .5); m.mat(L.WHITE, RED, F.SHINY); H.box(u - s - .01, u + s + .01, y0, y0 + .5, v - s - .01, v + s + .01, 'fblrt'); H.box(u - s - .01, u + s + .01, 2.5, 3.0, v - s - .01, v + s + .01, 'fblrtu');
    m.mat(L.GOP0, W, F.SIGN, 80); const k = this.R.i(8), c = k % 4, r = k >> 2; for (const d of ['f', 'b', 'l', 'r']) this.at(u, v, d).front(-s + .05, s - .05, 1.05, 1.05 + (s - .05) * 4, s + .012, c / 4 + .002, 1 - (r + 1) / 2 + .002, (c + 1) / 4 - .002, 1 - r / 2 - .002);
    this.wall(u - s, u + s, v - s, v + s);
  },
  outer(h) { // the four outside walls, with the doors on the ground floor
    const { w, d } = this.s, m = this.m, dr = this.k ? 0 : 4.6;
    m.mat(L.WHITE, WL);
    this.at(-w, -d / 2, 'r').front(-d / 2, d / 2, 0, h, 0); this.at(w, -d / 2, 'l').front(-d / 2, d / 2, 0, h, 0); this.at(0, -d, 'f').front(-w, w, 0, h, 0);
    const S = this.at(0, -1, 'b'); if (dr) { S.front(-w, -dr, 0, h, 0); S.front(dr, w, 0, h, 0); S.front(-dr, dr, 3.1, h, 0); } else S.front(-w, w, 0, h, 0);
    this.wall(-w - .2, -w, -d, -1); this.wall(w, w + .2, -d, -1); this.wall(-w, w, -d - .2, -d); this.wall(-w, dr ? -3 : w, -1.2, -1); if (dr) this.wall(3, w, -1.2, -1);
  },
  lift() { // one glass-fronted shaft standing in the hall on both floors
    const { m } = this, [lu, lv] = this.s.lift, S = this.at(lu, lv), top = this.CH;
    m.mat(L.WHITE, [240, 240, 238], F.SHINY); S.box(-2.3, 2.3, 0, top, -2.6, 0, 'fblr', .5); m.mat(L.WHITE, RED, F.SHINY); S.box(-2.31, 2.31, 2.75, 3.35, -2.61, .02, 'fblrtu'); S.box(-2.31, 2.31, 0, .12, -2.61, .02, 'fblrt');
    this.board(S, 20, 0, 3.05, 3.8, .03);
    for (const c of [-1.05, 1.05]) {
      m.mat(L.WHITE, [150, 154, 162], F.SHINY); for (const q of [-.66, .56]) S.box(c + q, c + q + .1, .0, 2.42, 0, .06, 'flr'); S.box(c - .66, c + .66, 2.32, 2.42, 0, .06, 'flrtu');
      m.mat(L.WHITE, [196, 200, 206], F.SHINY); S.front(c - .56, c + .56, .02, 2.32, .015); m.mat(L.WHITE, [90, 94, 100]); S.front(c - .008, c + .008, .02, 2.32, .02);
      m.mat(L.WHITE, [24, 24, 28]); S.box(c - .2, c + .2, 2.48, 2.66, 0, .03, 'flrtu'); this.led([255, 154, 46], 235); S.front(c - .05, c + .05, 2.52, 2.62, .034);
    }
    m.mat(L.WHITE, [40, 42, 48], F.SHINY); S.box(-.06, .06, 1.0, 1.3, 0, .02, 'flrtu'); this.led([255, 176, 70], 230); for (const y of [1.09, 1.2]) m.ball(S.X(0, .02), S.y + y, S.Z(0, .02), .018, 8, 5);
    for (const f of ['r', 'l', 'b']) { const Q = this.at(lu + (f === 'r' ? 2.3 : f === 'l' ? -2.3 : 0), lv - (f === 'b' ? 2.6 : 1.3), f); for (const x of f === 'b' ? [-1.5, 0, 1.5] : [-.62, .62]) this.put(Q, MK.SCREEN, x, .01, 0, this.R.pick([[220, 60, 60], [250, 180, 60], [60, 130, 200], [70, 160, 100]]), .15, false); }
    this.wall(lu - 2.3, lu + 2.3, lv - 2.6, lv); this.put(S, MK.POT, 2.75, .1); this.put(S, MK.POT, -2.75, .1);
    this.point('lift', lu, lv + 1.0, 'E · Chọn tầng thang máy');
  },
  escalators() {
    const { m, H, GH } = this, [a, b, va, vb] = this.s.stair, R = 5.2, y = v => clamp((va - v) / (va - vb), 0, 1) * R, V = [va + .9, va, vb, vb - .9], U = [-6.42, -4.9, -3.38];
    for (const u of U) {
      const mid = u === -4.9;
      for (let i = 0; i < 3; i++) {
        const p = V[i], q = V[i + 1], lo = i === 1 || mid ? -.35 : -.02;
        m.mat(L.WHITE, [188, 191, 197], F.SHINY);
        for (const o of [.05, -.05]) { const A = [[u + o, y(p) + lo, p], [u + o, y(q) + lo, q], [u + o, y(q) + .2, q], [u + o, y(p) + .2, p]]; o < 0 ? H.q(...A, 0, 0, 1, 1) : H.q(A[1], A[0], A[3], A[2], 0, 0, 1, 1); }
        H.q([u - .05, y(p) + .2, p], [u + .05, y(p) + .2, p], [u + .05, y(q) + .2, q], [u - .05, y(q) + .2, q], 0, 0, 1, 1);
        GH.q([u, y(p) + .2, p], [u, y(q) + .2, q], [u, y(q) + .92, q], [u, y(p) + .92, p], 0, 0, 1, 1);
        this.led([255, 70, 80], 190); for (const o of [.052, -.052]) { const A = [[u + o, y(p) + .12, p], [u + o, y(q) + .12, q], [u + o, y(q) + .15, q], [u + o, y(p) + .15, p]]; o < 0 ? H.q(...A, 0, 0, 1, 1) : H.q(A[1], A[0], A[3], A[2], 0, 0, 1, 1); }
      }
      m.mat(L.WHITE, [26, 27, 30], F.SHINY); const T = (v, h) => [H.X(u, v), H.y + y(v) + h, H.Z(u, v)];
      m.tube([T(V[0], .1), T(V[0] + .25, .35), T(V[0] + .25, .75), T(V[0], .96), T(va, .96), T(vb, .96), T(V[3], .96), T(V[3] - .25, .75), T(V[3] - .25, .35), T(V[3], .1)], .038, 7);
    }
    m.mat(L.WHITE, [170, 174, 180], F.SHINY); H.q([-6.45, y(vb) - .75, vb], [-3.35, y(vb) - .75, vb], [-3.35, -.02, va - 1.6], [-6.45, -.02, va - 1.6], 0, 0, 1.5, 7);
    for (const u of [-6.45, -3.35]) { const A = [[u, 0, va - 1.6], [u, y(vb) - .75, vb], [u, y(vb), vb], [u, y(va - 1.6), va - 1.6]]; u < -5 ? H.q(...A, 0, 0, 7, .5) : H.q(A[1], A[0], A[3], A[2], 0, 0, 7, .5); }
    H.q([-3.35, y(vb) - .75, vb], [-6.45, y(vb) - .75, vb], [-6.45, R, vb], [-3.35, R, vb], 0, 0, 1, 1);
    m.g = G.DECAL; m.mat(L.WHITE, [168, 170, 174], F.SHINY); H.top(-6.4, -3.4, .006, va - .05, va + 1.0); H.top(-6.4, -3.4, R + .006, vb - 1.0, vb + .05); m.mat(L.WHITE, [232, 184, 40]); H.top(-6.3, -3.5, .009, va + .0, va + .06); H.top(-6.3, -3.5, R + .009, vb - .06, vb); m.g = G.SOLID;
    this.wall(-6.5, -3.3, vb - .05, vb - .02, 4.4); // no walking into the steps from behind
    // under the steps: closed in, posters on both sides and the back
    for (const [u, d] of [[-6.46, 'l'], [-3.34, 'r']]) { m.mat(L.WHITE, WL); const O = this.at(u, vb, d), g = d === 'r' ? -1 : 1, n = 6, l = (va - vb - 1.6) / n; for (let i = 0; i < n; i++) { const p = i * l, q = p + l, Y = t => max(.01, (y(vb) - .72) * (1 - t / (n * l))), A = [[g * p, 0, 0], [g * q, 0, 0], [g * q, Y(q), 0], [g * p, Y(p), 0]]; g > 0 ? O.q(...A, 0, 0, 1, 1) : O.q(A[1], A[0], A[3], A[2], 0, 0, 1, 1); } const S = this.at(u, vb + 4.5, d); for (let i = 0; i < 4; i++) { const x = g * (-3.6 + i * 1.5); this.poster3(S, i * 3 + (d === 'r' ? 1 : 0) & 7, x, .75, 1.0 - i * .05); } m.mat(L.WHITE, RED); S.box(-4.5, 4.5, 0, .3, 0, .03, 'ftlr'); }
    { const S = this.at(-4.9, vb - .06, 'b'); m.mat(L.WHITE, WL); S.front(-1.56, 1.56, 0, 4.5, 0); m.mat(L.WHITE, RED); S.front(-1.56, 1.56, 3.2, 4.5, .01); this.board(S, 18, 0, 3.8, 2.8, .02); this.put(S, MK.SCREEN, -.7, .02, 0, [240, 170, 60], .15, false); this.put(S, MK.SCREEN, .7, .02, 0, [70, 160, 100], .15, false); }
  },
  stall(S, w, s) { // open food counter: lit menu, kitchen, name board
    const { m } = this, h = w / 2, c = hex(s[2]), d = 5;
    m.mat(L.WHITE, [246, 238, 222]); S.front(-h, h, 0, this.CH, -d); m.mat(L.WOOD, [206, 160, 110]); S.front(-h, h, 0, 1.1, -d + .02, 0, 0, w, 1); this.tile(-h, h, -d, 0, [196, 120, 84], .004, L.TILE, 1.2, F.SHINY, S);
    m.mat(L.WHITE, [240, 232, 218]); S.right(-h + .08, 0, this.CH, -d, 0); S.left(h - .08, 0, this.CH, -d, 0); m.mat(L.WHITE, c, F.SHINY); for (const x of [-h, h - .16]) S.box(x, x + .16, 0, this.CH, -.5, .0, 'flr');
    m.mat(L.WHITE, c, F.SIGN, 60); S.box(-h, h, 2.95, 3.85, -.3, .06, 'fbu'); this.sign(S, s[0], 0, 3.4, min(w - .5, 5.4), .07, 170, [-h, h, 2.95, 3.85]); this.led([255, 236, 190], 240); S.box(-h + .2, h - .2, 2.91, 2.95, -.12, -.04, 'fu');
    m.mat(L.WHITE, [250, 249, 245]); S.box(-h, h, 3.85, this.CH, -.3, .0, 'fb');
    // menu light boxes
    for (let i = 0; i < 3; i++) { const x = (i - 1) * (w / 3.1); this.led([40, 26, 22], 40); S.box(x - .85, x + .85, 1.95, 2.75, -d + 1.5, -d + 1.54, 'flrtu'); m.mat(L.METAL, [150, 154, 158]); for (const q of [-.7, .7]) S.box(x + q - .008, x + q + .008, 2.75, this.CH, -d + 1.51, -d + 1.526, 'fblr'); for (let q = 0; q < 6; q++) { const u = x - .55 + (q % 3) * .55, y = 2.5 - (q / 3 | 0) * .38; m.mat(L.WHITE, [250, 246, 236], F.SIGN, 150); disc(S, u, y, .13, -d + 1.555); m.mat(L.WHITE, this.R.pick([[206, 90, 40], [230, 170, 70], [96, 150, 60], [180, 50, 40], [240, 210, 150]]), F.SIGN, 150); disc(S, u, y, .09, -d + 1.572); this.led([255, 214, 60], 180); S.front(u - .1, u + .1, y - .19, y - .16, -d + 1.557); } }
    for (let i = 0; i < 2; i++) this.put(S, i ? KIT.BAR : KIT.KITCHEN, (i - .5) * 2.5, -d + .02);
    m.mat(L.WHITE, c, F.SHINY); S.box(-h + .16, h - .16, 0, .95, -.75, -.1, 'fblr', .5); m.mat(L.MARBLE, [236, 230, 220], F.SHINY); S.box(-h + .16, h - .16, .95, 1.0, -.82, -.04, 'fblrtu'); this.block(S, -h, h, -.82, 0, 1.05); this.block(S, -h, h, -d - .1, -d + .1); 
    m.mat(L.WOOD, [214, 176, 128]); S.front(-h + .5, h - .5, .2, .78, -.08, 0, 0, w * 1.4, .5); m.g = G.DETAIL; m.mat(L.WHITE, [92, 62, 40]); for (let x = -h + .6; x < h - .5; x += .14) S.box(x, x + .02, .2, .78, -.08, -.07, 'flr'); m.g = G.SOLID; m.mat(L.WHITE, [38, 38, 42]); S.box(-.75, -.35, 1.0, 1.06, -.6, -.25, 'fblrt'); S.box(-.72, -.38, 1.12, 1.38, -.45, -.42, 'fblrtu'); this.led([255, 214, 120], 140); S.back(-.7, -.4, 1.14, 1.36, -.455); this.led([214, 32, 42], 120); S.front(-.7, -.4, 1.14, 1.36, -.415);
    for (const x of [h - .45, h - .75, h - 1.05]) for (let q = 0; q < 6; q++) { m.mat(L.WHITE, q & 1 ? [250, 248, 242] : sh(c, 1.05), F.SHINY); m.cyl(S.X(x, -.55), S.y + 1.0 + q * .045, S.Z(x, -.55), .08, S.y + 1.05 + q * .045, .115, 12, true); }
    for (let i = 0; i < 7; i++) { const x = -h + .45 + i * .31 + (i > 5 ? 1.2 : 0); m.mat(L.WHITE, [240, 240, 238], F.SHINY); m.cyl(S.X(x, -.4), S.y + 1.0, S.Z(x, -.4), .10, S.y + 1.07, .15, 12, false); m.mat(L.WHITE, this.R.pick([[200, 80, 40], [90, 140, 50], [226, 180, 90]])); m.cyl(S.X(x, -.4), S.y + 1.04, S.Z(x, -.4), .13, S.y + 1.062, .13, 12, true); }
    const t = this.uv(S.X(.3, -1.4), S.Z(.3, -1.4)); this.clerk(...t, atan2(S.fx, S.fz)); this.items.push(['noan', S.X(1.2, -.3), S.y + 1.2, S.Z(1.2, -.3), 2]);
  },
  // ---- ground floor
  lower() {
    const { H, m, R } = this, w = this.s.w, d = this.s.d;
    this.tiles(-w, w, -d, -1); this.outer(this.CH);
    this.rects((a, b, c, e) => this.ceil(a, b, c, e, this.CH, H, [250, 249, 245], 3.4), -w, w, -d, -1);
    const [a, b, va, vb] = this.s.stair, B = this.CH, T = 5.2; m.mat(L.WHITE, [250, 249, 245]);
    H.right(a - .12, B, T, vb, va); H.left(b + .12, B, T, vb, va); H.front(a - .12, b + .12, B, T, vb); H.back(a - .12, b + .12, B, T, va);
    this.escalators();
    // dark band down the walks, red lines round the hall
    const band = (p, q, r, s, c = [70, 62, 60]) => this.tile(p, q, r, s, c, .005, L.MARBLE, 1.8);
    band(-12, 12, -12.6, -12.2); band(-37.4, 30, -16.9, -16.5); band(-37.4, 30, -56.6, -56.2); band(29.4, 29.8, -56.2, -16.9); band(-37.4, -37, -56.2, -16.9);
    // shops
    const row = (A, d0, u, v, w1, dp, du, dv) => A.forEach((s, i) => this.unit(this.at(u + du * i, v + dv * i, d0), w1, dp, s));
    row(SH.FL, 'b', -38.66, -12, 10.66, 10.9, 10.66, 0); row(SH.FR, 'b', 17.34, -12, 10.66, 10.9, 10.66, 0);
    row(SH.BL, 'f', -39.12, -57.5, 9.75, 10.4, 9.75, 0); row(SH.BR, 'f', 9.88, -57.5, 9.75, 10.4, 9.75, 0);
    row(SH.IL, 'l', 9.5, -22, 8, 7.4, 0, -8); SH.FOOD.forEach((s, i) => this.stall(this.at(-39, -20 - i * 6, 'r'), 6, s));
    SH.IR.forEach((s, i) => this.unit(this.at(24.5, -22 - i * 8, 'r'), 8, 7.4, s));
    this.unit(this.at(30, -26, 'l'), 18, 13.9, SH.R[0]); this.unit(this.at(30, -39.5, 'l'), 9, 13.9, SH.R[1]); this.unit(this.at(30, -48.5, 'l'), 9, 13.9, SH.R[2]);
    // ends of the island, corner walls
    for (const [v, q] of [[-18, 'f'], [-50, 'b']]) { const S = this.at(17, v, q); m.mat(L.WHITE, RED); S.front(-7.5, 7.5, 3.3, this.CH, .01); m.mat(L.WHITE, WL); S.front(-7.5, 7.5, 0, 3.3, .008); for (let i = 0; i < 5; i++) this.put(S, MK.SCREEN, -5.6 + i * 2.8, .02, 0, R.pick([[220, 60, 60], [250, 180, 60], [60, 130, 200], [70, 160, 100], [240, 120, 160]]), .2, false); this.board(S, 17, 0, 3.9, 6, .02); this.wall(9.5, 24.5, v - .1, v + .1); }
    for (const [u, v0, v1, q] of [[-39, -17, -12, 'r'], [30, -17, -12, 'l'], [-39, -57.5, -53, 'r'], [30, -57.5, -53, 'l']]) { // dead corners
      const S = this.at(u, (v0 + v1) / 2, q), h = (v1 - v0) / 2; m.mat(L.WHITE, WL); S.front(-h, h, 0, this.CH, 0); this.wall(u - .1, u + .1, v0, v1); this.print(S, 0, -h, h, .3, 1.2, .01); this.doodle(S, R.i(8), 0, 2.6, 2.2, .012); }
    m.mat(L.WHITE, WL); for (const [v, q] of [[-17, 'f'], [-53, 'b']]) { const S = this.at(-41.5, v, q); S.front(-2.5, 2.5, 0, this.CH, .01); }
    this.entrance(); this.court();
    // way to the toilets between the back shops
    { const S = this.at(0, -67.9); m.mat(L.TILE, [214, 226, 230]); S.front(-5, 5, 0, this.CH, .01, 0, 0, 8, 4); for (const [x, c] of [[-2.4, [60, 110, 200]], [2.4, [226, 80, 130]]]) { m.mat(L.WHITE, [92, 94, 100]); S.box(x - .7, x + .7, 0, 2.3, .01, .06, 'flrt'); m.mat(L.WHITE, [236, 236, 234], F.SHINY); S.box(x - .6, x + .6, .02, 2.2, .06, .08, 'flrt'); this.led(c, 160); S.box(x - .28, x + .28, 2.42, 2.98, .01, .05, 'flrtu'); m.mat(L.WHITE, W, F.SIGN, 220); disc(S, x, 2.84, .06, .055); x < 0 ? S.front(x - .07, x + .07, 2.52, 2.76, .055) : S.q([x - .13, 2.52, .055], [x + .13, 2.52, .055], [x + .03, 2.77, .055], [x - .03, 2.77, .055], 0, 0, 1, 1); }
      for (const x of [-4.4, 4.4]) this.put(S, KIT.FRIDGE, x, .1, 0, [200, 30, 40]); for (const x of [-4.98, 4.98]) this.put(this.at(x, -62, x < 0 ? 'r' : 'l'), MK.SEAT, 0, .1); this.hung(20, 0, -57.6, 3.3, 5); }
    // stalls down the middle
    for (const [u, v, n, t] of [[3.2, -25, 'Phụ kiện điện thoại', 'dongho'], [3.2, -46, 'Hạt dinh dưỡng', 'trong'], [-7, -47.5, 'Kem · Nước ép', 'trong']]) { const s = GONAMES.find(q => q[0] === n); this.kiosk([u, v], [n, t, s[2], s[3]]); const S = this.at(u, v);
      if (n[0] === 'H') { for (const x of [-1.6, 0, 1.6]) { this.put(S, GK.JARS, x, .65); this.put(S, GK.CANDY, x, -.65, 2); } } else if (n[0] === 'K') { for (const x of [-1.5, 0, 1.5]) this.put(S, GK.DELI, x, .6); this.put(S, KIT.BAR, -.9, -1.6); this.put(S, KIT.FRIDGE, 1.6, -1.6, 0, [240, 120, 160]); this.clerk(u + .3, v + .1, atan2(H.fx, H.fz)); this.items.push(['nuocmia', S.X(0, 1.4), S.y + 1.3, S.Z(0, 1.4), 2]); } }
    for (const v of [-31, -35.5, -40]) { const S = this.at(3.2, v); this.put(S, MK.SEAT, 0, .02); this.put(S, MK.SEAT, 0, -.02, 2); this.put(S, MK.POT, 1.4, 0); this.put(S, MK.POT, -1.4, 0); this.seats.push([3.5, v + .32, 0, .47, 'text', atan2(H.fx, H.fz)], [2.8, v - .32, 0, .47, 'talk', atan2(-H.fx, -H.fz)]); }
    for (const [u, v] of [[-9.6, -30], [-9.6, -40], [-9.6, -53.5], [6.6, -20], [6.6, -36], [6.6, -53.5], [27.2, -36]]) this.shaft(u, v, 0, 0, 0, this.CH);
    for (const v of [-20, -32, -44]) this.put(this.at(27.2, v), GK.RIDE, 0, 0, v % 3 ? 1 : 0, R.pick([[230, 50, 60], [60, 130, 220], [90, 180, 90]]));
    this.hung(18, -1, -15.4, 3.75, 4.6); this.hung(19, -20, -15.0, 3.6, 4.6); this.hung(21, 16, -15.0, 3.6, 4.6);
    for (let u = -34; u < 40; u += 6.8) for (const v of [-14.6, -55.2]) if (abs(u) > 3) this.hang(GK.LANT, u, v, this.CH); for (let v = -22; v > -53; v -= 6) { this.hang(GK.LANT, 6.6, v + 2, this.CH); this.hang(GK.LANT, 27.2, v, this.CH); }
    this.routes = [[[-34, -14.5], [-1, -15], [27, -14.6], [27.6, -26], [27.2, -34.2], [27.6, -46], [27, -55], [0, -55.4], [-34, -55]], [[7.9, -16], [7.9, -30], [7.9, -44], [7.9, -54], [-1, -54.5], [-1, -40], [-1, -22], [0, -15.5]], [[0, -5], [1.6, -14], [8, -19], [7.8, -32], [-.8, -36], [-.6, -20]], [[-13.2, -17], [-13.2, -34], [-13.2, -53], [-34, -54.8], [-36.6, -36], [-36.4, -18]]];
  },
  entrance() {
    const { m, H, R } = this, S = this.at(0, -1, 'b');
    // glass doors with the daylight of the car park
    for (const [y0, y1, c, e] of [[2.3, 3.1, [168, 206, 240], 215], [1.7, 2.3, [196, 222, 244], 220], [1.22, 1.7, [222, 234, 240], 215], [1.0, 1.22, [150, 182, 140], 180], [.7, 1.0, [226, 224, 218], 185], [0, .7, [160, 162, 166], 170]]) { this.led(c, e); S.front(-4.6, 4.6, y0, y1, .03); }
    for (const x of [-3.9, -2.2, -.8, .9, 2.2, 3.9]) { this.led([176, 178, 168], 190); S.box(x - .03, x + .03, 1.2, 2.32, .03, .045, 'f'); this.led([126, 172, 110], 170); for (let i = 0; i < 9; i++) { const a = -.7 + i * .57, c = cos(a), e = sin(a), P = (t, w) => [x + c * t * .52 - e * w, 2.34 + e * t * .22 + sin(t * 3) * .12 - t * t * .16 + c * w * .5, .055]; S.q(P(0, -.02), P(.5, -.05), P(1, 0), P(.5, .05), 0, 0, 1, 1); S.q(P(.5, .05), P(1, 0), P(.5, -.05), P(0, -.02), 0, 0, 1, 1); } }
    m.mat(L.WHITE, [70, 74, 80], F.SHINY); for (const x of [-4.6, -3.07, -1.55, -.06, 1.43, 2.95, 4.5]) S.box(x, x + .1, 0, 3.1, .03, .09, 'flr'); for (const y of [.02, 2.3, 3.0]) S.box(-4.6, 4.6, y, y + .08, .03, .08, 'ftu'); for (const x of [-.22, .16]) S.box(x, x + .05, .8, 1.5, .09, .14, 'flrtu'); m.mat(L.WHITE, RED, F.SHINY); for (const x of [-4.75, 4.6]) S.box(x, x + .15, 0, 3.2, 0, .2, 'flr'); S.box(-4.75, 4.75, 3.1, 3.3, 0, .2, 'flrtu'); this.board(S, 23, 0, 3.75, 3.4, .04);
    m.mat(L.WHITE, [58, 58, 62]); m.g = G.DECAL; H.top(-3.4, 3.4, .012, -4.4, -1.6); m.g = G.SOLID;
    for (const s of [1, -1]) { const Q = this.at(s * 12, -6.5, s > 0 ? 'l' : 'r'); m.mat(L.WHITE, WL); Q.front(-5.5, 5.5, 0, this.CH, .01); m.mat(L.WHITE, RED); Q.box(-5.5, 5.5, 3.5, this.CH, 0, .05, 'fu'); this.board(Q, s > 0 ? 17 : 22, 0, 4.0, 5, .055); this.wall(s * 11.9, s * 12.1, -12, -1);
      if (s < 0) for (let i = 0; i < 5; i++) this.put(Q, GK.LOCK, -3.7 + i * 1.82, .02); else { for (const x of [-4, -2.9, -1.8]) this.poster3(Q, R.i(8), x, 1.0, .9); } }
    // information desk
    { const D = this.at(8.6, -6.4, 'l'); m.mat(L.WHITE, RED, F.SHINY); D.box(-2.4, 2.4, 0, 1.0, -.35, .35, 'fblr', .5); m.mat(L.WHITE, W, F.SHINY); D.box(-2.5, 2.5, 1.0, 1.06, -.45, .45, 'fblrtu'); this.led([255, 226, 200], 220); D.box(-2.4, 2.4, .10, .13, .35, .36, 'f'); this.board(D, 15, 0, .58, 3.6, .355); this.block(D, -2.5, 2.5, -.45, .45, 1.1); for (const x of [-1.2, 1.2]) { m.mat(L.WHITE, [40, 40, 44]); D.box(x - .25, x + .25, 1.1, 1.42, -.1, -.06, 'fblrtu'); D.box(x - .04, x + .04, 1.06, 1.1, -.1, -.06, 'fblr'); this.led([90, 170, 230], 150); D.back(x - .23, x + .23, 1.12, 1.40, -.102); const p = this.uv(D.X(x, -1), D.Z(x, -1)); this.clerk(...p, atan2(D.fx, D.fz), 'nu4'); } this.hung(15, 8.4, -6.4, 3.4, 4.2, 'l'); this.point('info', 7.3, -6.4, 'E · Hỏi chỗ bán'); }
    // New Year island facing the doors
    this.tet(0, -8.6, 1); for (const u of [-4.9, 4.9]) this.put(this.at(u, -2.2), GK.MAI, u < 0 ? -.8 : .8, 0);
    for (const u of [-8, -3, 3, 8]) for (const v of [-4, -10]) this.hang(GK.LANT, u, v, this.CH);
  },
  poster3(S, k, x, y, w) { const c = k % 4, r = k >> 2; this.m.mat(L.WHITE, RED); S.box(x - w / 2 - .04, x + w / 2 + .04, y - .04, y + w * 2 + .04, 0, .03, 'flrtu'); this.m.mat(L.GOP0, W, F.SIGN, 90); S.front(x - w / 2, x + w / 2, y, y + w * 2, .034, c / 4 + .002, 1 - (r + 1) / 2 + .002, (c + 1) / 4 - .002, 1 - r / 2 - .002); },
  tet(u, v, big) { // red platform with blossom trees, the little goat and stacks of hampers
    const { m } = this, S = this.at(u, v), n = 30, r = 2.5;
    m.mat(L.WHITE, [190, 24, 34], F.SHINY); m.cyl(S.X(0, 0), S.y, S.Z(0, 0), r, S.y + .22, r, n, true); m.mat(L.WHITE, [232, 190, 90], F.SHINY); m.cyl(S.X(0, 0), S.y + .17, S.Z(0, 0), r + .02, S.y + .2, r + .02, n, false); m.mat(L.WHITE, [214, 36, 46], F.SHINY); m.cyl(S.X(0, -.3), S.y + .22, S.Z(0, -.3), 1.5, S.y + .42, 1.5, n, true);
    for (const x of [-1.5, 1.5]) this.put(S, GK.MAI, x, -.5, 0, W, .22); this.put(S, GK.GOAT, 0, .55, 0, W, .42); this.put(S, GK.GOAT, 0, -1.2, 2, W, .42); if (big) for (const x of [-1.35, 1.35]) this.put(S, GK.GIFT, x, .8, 0, W, .22, false);
    this.wall(u - r, u + r, v - r, v + r, 1.6);
  },
  court() { // tables of the food court
    const { m, R, H } = this, C = [[190, 70, 58], [214, 168, 98], [112, 146, 120], [100, 126, 152]];
    this.tile(-36, -14, -52.6, -18, [206, 172, 132], .006, L.WOOD, 1.6);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) {
      const u = -33.6 + i * 2.9, v = -21.2 - j * 3.6; if (i === 3 && j % 4 === 1) { this.put(this.at(u, v + .4), MK.POT, 0, 0); continue; } if (j === 4) continue;
      this.put(this.at(u, v), MK.DINE, 0, 0, 0, C[(i + j) % 4]);
      if (R.chance(.4)) this.seats.push([u - .28, v + .36, 0, .47, 'talk', atan2(H.fx, H.fz)], [u + .1, v + 1.79, 0, .47, 'talk', atan2(-H.fx, -H.fz)]);
    }
    m.g = G.DETAIL; for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const u = -31.6 + i * 5, v = -22 - j * 7, r = 1.05, y = 3.7; m.mat(L.WHITE, C[(i + j) % 4], F.SHINY); m.cyl(H.X(u, v), H.y + y, H.Z(u, v), r, H.y + y + .16, r, 28, true); m.cyl(H.X(u, v), H.y + y, H.Z(u, v), r - .1, H.y + y + .14, r - .1, 28, false); this.led([255, 240, 208], 240); disc2(m, H, u, v, y + .06, r - .06, 28); m.mat(L.METAL, [170, 170, 174]); m.cyl(H.X(u, v), H.y + y + .16, H.Z(u, v), .012, H.y + this.CH, .012, 4, false); } m.g = G.SOLID;
    for (const v of [-19.4, -35.6, -51]) this.put(this.at(-14.6, v), MK.BIN, 0, 0);
  },
  // ---- upper floor
  upper() {
    const { H, m, R } = this, w = this.s.w, d = this.s.d, [a, b, va, vb] = this.s.stair, T = 6.8;
    this.rects((p, q, r, s) => this.tiles(p, q, r, s), -w, w, -d, -1); this.outer(T);
    // lobby ceiling, then the open roof of the hypermarket
    this.ceil(-29, 3.6, -45, -1, this.CH, H, [250, 249, 245], 3.2); for (const [u, v] of [[-17, -31], [-17, -38], [-1, -22], [-1, -38], [-20, -15.2], [-9, -38.5]]) this.cove(u - 2.8, u + 2.8, v - 1, v + 1, this.CH);
    this.roof(4, w, -d, -1, T); this.roof(-w, 4, -d, -45, T);
    m.mat(L.WHITE, WL); this.at(3.7, -23, 'r').front(-22, 22, this.CH - .4, T, 0); this.at(3.7, -23, 'l').front(-22, 22, this.CH - .4, this.CH, 0); m.mat(L.WHITE, RED); this.at(3.7, -23, 'r').box(-22, 22, this.CH - .4, this.CH + .3, 0, .05, 'ftu'); this.at(3.7, -23, 'l').box(-10.9, 22, 3.3, this.CH - .4, -.05, .05, 'fbu');
    // the well
    this.rail(a - .08, vb, a - .08, va); this.rail(b + .08, vb, b + .08, va); this.rail(a - .1, va + .06, b + .1, va + .06); this.wall(a - .1, b + .1, va + .02, va + .1, 1.1);
    // shops at the street end
    SH.UP.forEach((s, i) => this.unit(this.at(-22.2 + i * 10.2, -12, 'b'), 10.2, 10.9, s));
    this.unit(this.at(-29, -21, 'r'), 18, 14.9, SH.CINE[0]); this.unit(this.at(-29, -37.5, 'r'), 15, 14.9, SH.GAME[0]);
    m.mat(L.WHITE, WL); this.at(-28.15, -12, 'b').front(-.85, .85, 0, this.CH, 0); this.wall(-44, -27.3, -12, -1);
    this.gate(); this.tills(); this.aisles(); this.fresh();
    for (const [u, v] of [[-20, -20], [-14, -30], [-20, -33], [0, -20]]) { const S = this.at(u, v); this.put(S, MK.SEAT, 0, .02); this.put(S, MK.SEAT, 0, -.02, 2); this.put(S, MK.POT, 1.4, 0); this.seats.push([u + .3, v + .32, 0, .47, 'text', atan2(H.fx, H.fz)], [u - .4, v - .32, 0, .47, 'talk', atan2(-H.fx, -H.fz)]); }
    this.tet(-20.5, -26.6, 1); for (const [u, v] of [[-25.5, -14.6], [-14, -14.6], [-1.6, -14.6]]) this.hang(GK.LANT, u, v, this.CH); for (const u of [-24, -18, -12]) for (const v of [-25, -36, -42]) this.hang(GK.LANT, u, v, this.CH);
    this.hung(21, -23, -17, 3.4, 4.2, 'f'); this.hung(20, -10, -15.3, 3.5, 4);
    for (const [u, v] of [[-11, -34.5], [-1.2, -34], [-11, -26]]) this.shaft(u, v, 0, 0, 0, this.CH);
    for (const [u, v] of [[12, -48], [26, -48], [41, -48], [-14.6, -59.5], [2.4, -58.8], [26, -4.2], [26, -24]]) this.shaft(u, v, 0, 0, 0, T, .3);
    this.routes = [[[-24, -14.6], [-9, -14.4], [1, -14.8], [1, -30], [-1.5, -40], [-16, -41.5], [-26, -40], [-26, -22]], [[2, -48.4], [12, -46.4], [26, -46.4], [40, -46.6], [41.6, -30], [41.4, -8], [26, -8.8], [26, -30], [26, -46]], [[-25, -48], [-10, -47.2], [2.2, -48.4], [2.4, -61.2], [-8, -61.4], [-14.8, -58], [-25, -57.4]], [[21.4, -47], [21.4, -60.4], [30, -61], [30.4, -48.4]], [[11, -9], [25.8, -9], [25.8, -22], [11, -22]], [[11, -26.4], [26, -26.6], [26, -39.6], [11, -39.6]]];
  },
  roof(u0, u1, v0, v1, T) { // steel deck, girders, white ducts, lines of light
    const { H, m, R } = this; m.mat(L.TIN, [206, 204, 198]); 
    for (let u = u0; u < u1 - .1; u += 8) H.under(u, min(u1, u + 8), T, v0, v1, 200);
    m.g = G.DETAIL; m.mat(L.WHITE, [226, 226, 222]); for (let u = u0 + 4; u < u1; u += 8) { H.box(u - .09, u + .09, T - .5, T, v0, v1, 'lru', .5); H.box(u - .16, u + .16, T - .54, T - .5, v0, v1, 'lrtu', .5); } for (let v = v0 + 1.2; v < v1; v += 2.4) H.box(u0, u1, T - .16, T - .04, v - .04, v + .04, 'fbu', .5);
    // continuous tubes of white light on slim rails
    for (let v = v0 + 1.6; v < v1 - .5; v += 3.1) { m.mat(L.WHITE, [240, 240, 238]); H.box(u0 + .6, u1 - .6, 5.02, 5.08, v - .05, v + .05, 'fbt', .5); for (let u = u0 + .8; u < u1 - 3; u += 3) { this.led([255, 254, 248], 255); H.box(u, u + 2.7, 4.98, 5.02, v - .045, v + .045, 'fblru'); if ((u | 0) % 2) { m.mat(L.METAL, [180, 182, 184]); H.box(u - .1, u - .09, 5.08, T, v - .005, v + .005, 'fblr'); } } }
    m.g = G.SOLID; m.mat(L.WHITE, [234, 236, 236], F.SHINY); const v = v0 + 19, P = (u, vv, y = 5.95) => [H.X(u, vv), H.y + y, H.Z(u, vv)]; if (u1 - u0 > 41 || u0 < 0) { m.tube([P(u0 + .5, v), P(u1 - .5, v)], .40, 14); for (let u = u0 + 2; u < u1; u += 2.2) { m.mat(L.WHITE, [200, 204, 206], F.SHINY); m.tube([P(u, v), P(u + .05, v)], .415, 14); if ((u | 0) % 3 === 0) { m.mat(L.WHITE, [214, 218, 220], F.SHINY); m.cyl(H.X(u, v), H.y + 5.3, H.Z(u, v), .28, H.y + 5.62, .18, 12, false); } m.mat(L.WHITE, [234, 236, 236], F.SHINY); } } else { m.tube([P(u0 + 20, v0 + .5), P(u0 + 20, v1 - .5)], .40, 14); }
  },
  gate() { // the way in: red neon words, bread to the left, New Year sweets straight ahead
    const { m, H, R } = this, S = this.at(0, -45), I = this.at(0, -45, 'b');
    m.mat(L.WHITE, WL); S.front(-44, -15, 0, 6.8, .1); S.front(1, 4, 0, 6.8, .1); S.front(-15, 1, 3.2, 6.8, .1); I.front(15, 44, 0, 6.8, .1); I.front(-4, -1, 0, 6.8, .1); I.front(-1, 15, 3.2, 6.8, .1); S.box(-15, 1, 3.18, 3.2, -.1, .1, 'u'); m.mat(L.WHITE, RED, F.SHINY); for (const u of [-15, .7]) S.box(u, u + .3, 0, 3.2, -.14, .14, 'fblr'); S.box(-15, 1, 3.0, 3.22, -.14, .14, 'fbu'); this.wall(-44, -14.7, -45.1, -44.9); this.wall(.7, 4, -45.1, -44.9);
    m.mat(L.WHITE, [40, 16, 20]); S.box(-12.6, -1.4, 3.16, 4.18, .28, .36, 'fblrtu'); m.mat(L.GOD, W, F.SIGN, 235); S.front(-9.2, -4.8, 3.14, 4.2, .365, 0, .252, 1, .498); this.led([255, 60, 76], 235); for (const y of [3.2, 4.12]) S.box(-12.5, -1.5, y, y + .035, .36, .385, 'fblrtu'); for (const u of [-12.5, -1.54]) S.box(u, u + .035, 3.2, 4.15, .36, .385, 'fblrtu'); for (const u of [-11, -3]) for (let q = 0; q < 3; q++) ring(S, u, 3.67, .13 + q * .13, .17 + q * .13, .37);
    for (const u of [-14.2, .2]) this.put(S, GK.MAI, u - .1, 1.1);
    // printed boards on the white wall
    this.led([255, 214, 40], 90); S.box(-23.6, -17.4, .9, 3.1, .1, .14, 'flrtu'); m.mat(L.GOS, W, F.SIGN, 110); S.front(-23.5, -17.5, 1.35, 2.85, .145, 0, .004, 1, .246); for (const [i, u] of [[2, -26.3], [1, -16.2]]) this.doodle(S, i, u, 1.9, 2, .11);
    for (const u of [-16.6, -15.9, 1.7, 2.4]) this.put(S, GK.BASKETS, u, .2); for (let i = 0; i < 4; i++) { const Q = this.at(-24.6 + i * 1.0, -42.7); this.put(Q, GK.CARTS, 0, -1.4); } this.point('cart', -23, -40.4, 'E · Lấy xe đẩy'); this.point('cart', -15.7, -43.6, 'E · Lấy xe đẩy'); this.clerk(-13.4, -43.2, atan2(H.fx, H.fz), 'nam3');
  },
  tills() {
    const { m, H } = this, N = 9;
    for (let i = 0; i < N; i++) {
      const v = -7.6 - i * 3.0, S = this.at(6.6, v, 'r'); this.put(S, GK.CHECK, 0, 0); const p = [6.6 - .45, v - 1.0]; this.clerk(p[0], p[1], atan2(H.fx, H.fz)); this.point('checkout', 8.9, v + .95, 'E · Tính tiền');
      // number over the lane
      for (const q of ['r', 'l']) { const T = this.at(6.4, v, q); m.mat(L.WHITE, RED); T.box(-.42, .42, 2.62, 3.3, -.03, .03, 'flrtu'); m.mat(L.GOB0 + (i >> 3), W, F.SIGN, 170); const r = i % 8; T.front(-.36, .36, 2.66, 3.26, .034, 8 / 512, 1 - (r + 58 / 64) / 8, 66 / 512, 1 - (r + 6 / 64) / 8); } m.mat(L.METAL, [160, 164, 168]); H.box(6.395, 6.405, 3.3, 5, v - .005, v + .005, 'fblr');
      if (i % 2) { this.carts.push([9.5, v + .9, 1]); this.stand1(8.4, v + .95, 'l'); this.stand1(9.95, v + .95, 'l'); }
    }
    this.hung(13, 5.3, -19.6, 4.35, 6, 'l');
    // pay-it-yourself corner
    this.hung(14, 5.6, -39.6, 3.6, 4.4, 'l'); for (let i = 0; i < 3; i++) { const v = -36.6 - i * 2.8; this.put(this.at(6.9, v, 'l'), GK.SELF, 0, 0); this.put(this.at(6.9, v, 'r'), GK.SELF, 0, .04); if (i < 2) this.stand1(8.9, v, 'l'); } this.point('checkout', 8.4, -38, 'E · Tự tính tiền'); this.clerk(4.9, -41.8, atan2(H.rx, H.rz)); for (const v of [-35, -43.2]) this.put(this.at(6.6, v), GK.BAR, 0, 0);
    // front corner: trolleys, scales, lit posters
    for (let i = 0; i < 4; i++) this.put(this.at(5.2 + i * 1.1, -3), GK.CARTS, 0, -.8); const F1 = this.at(8, -1, 'b'); this.fascia(F1, -4, 4, 3.3, 4.6, .14, []); this.board(F1, 17, 0, 3.95, 6.5, .15); this.point('cart', 7, -5.2, 'E · Lấy xe đẩy');
  },
  aisles() {
    const { m, R } = this, C = [GK.G_MI, GK.G_GAO, GK.G_SNACK, GK.G_NUOC, GK.G_TRA, GK.G_GIAT, GK.G_GOI, GK.G_NHA, 0], K = ['mi', 'gao', 'snack', 'nuoc', 'tra', 'giat', 'goi', 'nha', 'may'], X = [13.1, 28.0], n = 8, w = 1.35, Y0 = -7, dv = 4.35;
    const unit = (S, i, x, j) => C[i] ? this.put(S, C[i], x, .02) : this.put(S, [GK.WASH, GK.TVS, MK.TOYW][j % 3], x, .02);
    for (let i = 0; i < 9; i++) {
      const v = i < 8 ? Y0 - i * dv : 0, ai = i ? Y0 - (i - .5) * dv : -4.1; // walk i lies in front of row i
      for (const x0 of X) for (let j = 0; j < n; j++) { const u = x0 + (j + .5) * w; if (i < 8) unit(this.at(u, v), i, 0, j); if (i) unit(this.at(u, Y0 - (i - 1) * dv, 'b'), i, 0, j); else if (j < n) unit(this.at(u, -1.05, 'b'), 0, 0, j); }
      for (const x0 of X) { this.hung(i, x0 + 5.4, ai, 3.55, 3.6, 'l'); this.pick(K[i], x0 + 3, ai); this.pick(K[i], x0 + 8, ai); }
      this.poster(R.i(8), 25.4, ai, 2.9, 'l', .75); if (i % 2) { this.stand1(X[0] + 2 + R.r(0, 6), ai + .8, 'f'); this.carts.push([X[1] + 4, ai, 1]); this.stand1(X[1] + 4.9, ai, 'l'); }
      if (i < 8) for (const x0 of X) { this.put(this.at(x0 - .02, v, 'l'), GK.END, 0, .0); this.put(this.at(x0 + n * w + .02, v, 'r'), GK.END, 0, .0); }
    }
    // cold wall on the right
    const Q = this.at(43.95, -24, 'l'); for (let i = 0; i < 26; i++) this.put(Q, i < 13 ? GK.C_COLD : GK.C_MILK, -19.5 + i * 1.52, .02); this.fascia(Q, -20.5, 20.5, 3.0, 4.5, .3, [7, 5, 5]); m.mat(L.WHITE, [76, 138, 52], F.SIGN, 150); Q.box(-20.5, 20.5, 2.1, 3.0, 0, .3, 'flrtu'); this.run(Q, -20.5, 20.5, 2.55, .9, .303, L.GOB1, 3, 8, 150); for (const u of [-13, 0, 13]) this.board(Q, 11, u, 2.62, 6, .31, 150); for (const v of [-9, -20, -31, -41]) this.pick(v > -24 ? 'sua' : 'nuoc', 42, v);
    const E = this.at(28, -1, 'b'); this.fascia(E, -15.5, 15.5, 3.3, 4.6, .1, []); for (const u of [-9, 0, 9]) this.board(E, 17, u, 3.95, 7, .11);
  },
  fresh() {
    const { m, H, R } = this, B = this.at(0, -67.95), y0 = 3.05, y1 = 4.6, fy = atan2(H.fx, H.fz);
    // bakery: white hood with a drawn loaf, ovens behind, racks in front
    { const S = this.at(-35.5, -60.5); m.mat(L.WHITE, WL); S.box(-8.4, 8.4, 2.75, 4.7, -.12, .1, 'fblrtu'); S.box(8.2, 8.4, 0, 4.7, -7.4, .1, 'lrf'); m.mat(L.GOD, WL); S.front(-8.4, 8.4, 2.75, 4.7, .104, .001, .02, .003, .23); this.doodle(S, 0, -5.6, 3.72, 1.8, .11); m.mat(L.GOD, WL); S.front(-3.6, 3.6, 2.85, 4.62, .112, 0, .002, 1, .248); this.doodle(S, 4, 5.6, 3.72, 1.6, .11); this.led([255, 226, 180], 240); S.box(-8.3, 8.3, 2.71, 2.75, -.05, .03, 'fbu'); m.mat(L.TILE, [226, 226, 222]); this.at(-35.5, -67.95).front(-8.4, 8.4, 0, 4.7, .01, 0, 0, 14, 4);
      for (let i = 0; i < 8; i++) this.put(S, i === 3 || i === 7 ? GK.DELI : GK.BREAD, -7.2 + i * 1.62, -.9); this.block(S, 5.6, 8.3, -.9, 0, 1); m.mat(L.WHITE, [240, 240, 238], F.SHINY); S.box(5.7, 8.2, 0, .95, -.8, -.1, 'fblrt', .5); this.print(S, 0, 5.7, 8.2, .1, .85, -.09); for (const x of [-6.6, -4.2, -1.8]) this.put(S, GK.OVEN, x, -7.3); for (let i = 0; i < 5; i++) this.put(S, GK.TROLLEY, .4 + i * 1.0, -7.2); m.mat(L.WHITE, [200, 204, 210], F.SHINY); S.box(-6, 4, .84, .9, -4.2, -3.2, 'fblrtu'); S.box(-5.9, 3.9, 0, .84, -4.1, -3.3, 'fblr'); this.block(S, -6, 4, -4.2, -3.2, 1); for (let i = 0; i < 26; i++) { m.mat(L.WHITE, sh([236, 206, 150], R.r(.9, 1.05))); m.ball(S.X(-5.6 + i * .36, -3.7 + (i % 3 - 1) * .26), S.y + .93, S.Z(-5.6 + i * .36, -3.7 + (i % 3 - 1) * .26), .075, 8, 5, .6); } for (const x of [-4.4, 1.2, 6.9]) this.clerk(-35.5 + x, -62, fy, x > 0 ? 'nam3' : 'nu4');
      const Q = this.at(-43.95, -52.6, 'r'); for (let i = 0; i < 8; i++) this.put(Q, GK.BREAD, -5.4 + i * 1.55, .02); this.fascia(Q, -7.4, 7.4, y0, y1, .1, [3, 3]); for (const [u, v] of [[-40.4, -53.6], [-30.7, -53.6], [-28.6, -48.5]]) { const T = this.at(u, v); this.put(T, GK.LOAF, 0, 0); this.put(T, GK.LOAF, 0, 0, 2); } for (let i = 0; i < 5; i++) for (const q of [0, 2]) this.put(this.at(-38.6 + i * 1.54, -53.6), GK.BREAD, 0, 0, q); this.pick('banh', -36, -58.4); this.pick('banh', -41.6, -52); this.poster(7, -39.6, -47.6, 2.8); this.poster(1, -31.4, -47.6, 2.8); this.stand1(-34.5, -58.7, 'b'); this.stand1(-41.4, -50, 'l'); }
    // cooked food
    { const S = this.at(-20.6, -63.6); for (let i = 0; i < 6; i++) this.put(S, GK.DELI, -4.05 + i * 1.62, 0); for (let i = 0; i < 4; i++) this.put(this.at(-20.6, -67.9), i & 1 ? KIT.BAR : KIT.KITCHEN, -3.7 + i * 2.5, .02); this.fascia(this.at(-20.6, -67.95), -6.2, 6.2, y0, y1, .1, [4]); m.mat(L.TILE, [244, 236, 214]); this.at(-20.6, -67.95).front(-6.2, 6.2, 0, y0, .01, 0, 0, 10, 2.6); for (const x of [-2.8, 1.4]) this.clerk(-20.6 + x, -64.5, fy); this.pick('chin', -20.6, -61.6); this.stand1(-22.4, -61.4, 'b'); this.stand1(-18.4, -61.5, 'b'); this.poster(4, -20.6, -61.5, 2.9); }
    // fish on ice, tanks at the wall
    { const S = this.at(-7, -63.4); for (let i = 0; i < 8; i++) this.put(S, GK.FISH, -4.9 + i * 1.4, 0); for (let i = 0; i < 6; i++) this.put(this.at(-7, -67.9), GK.TANK, -4.1 + i * 1.64, .02); this.fascia(B, -14.2, .6, y0, y1, .1, [2]); m.mat(L.WHITE, [51, 52, 58], F.SIGN, 150); B.box(-14.2, .6, 2.3, y0 - .05, 0, .12, 'flrtu'); this.run(B, -14.2, .6, 2.65, .7, .122, L.GOB1, 4, 8, 150); this.board(B, 12, -7, 2.66, 5.4, .125, 150); m.mat(L.TILE, [120, 186, 214]); B.front(-14.2, .6, 0, 2.3, .01, 0, 0, 12, 2); for (const x of [-3, 2.2]) this.clerk(-7 + x, -64.6, fy, 'nam3'); this.pick('ca', -7, -61.6); this.stand1(-9.4, -61.7, 'b'); this.stand1(-4.6, -61.6, 'b'); this.poster(5, -7, -61.2, 2.9); }
    // meat: open counters to walk round, wrapped trays along the wall
    { for (let i = 0; i < 7; i++) { this.put(this.at(4 + i * 1.4, -62), GK.MEAT, 0, 0); this.put(this.at(4 + i * 1.4, -62), GK.MEAT, 0, 0, 2); } for (let i = 0; i < 9; i++) this.put(B, GK.C_MEAT, 2 + i * 1.52, .02); this.fascia(B, .8, 15.4, y0, y1, .3, [1]); m.mat(L.WHITE, [51, 52, 58], F.SIGN, 150); B.box(.8, 15.4, 2.1, y0 - .05, 0, .3, 'flrtu'); this.run(B, .8, 15.4, 2.55, .9, .303, L.GOB1, 2, 8, 150); this.board(B, 10, 8, 2.62, 6.4, .31, 150); this.pick('thit', 8, -60.2); this.pick('thit', 8, -64.6); this.stand1(6, -60.3, 'b'); this.stand1(10.6, -60.2, 'b'); this.stand1(9, -64.4, 'b'); this.poster(4, 8.2, -62, 2.9); this.clerk(14.6, -62, atan2(-H.rx, -H.rz), 'nu4'); }
    // greens and milk along the wall
    for (let i = 0; i < 10; i++) this.put(B, GK.C_VEG, 16.6 + i * 1.52, .02); for (let i = 0; i < 8; i++) this.put(B, GK.C_MILK, 32.2 + i * 1.52, .02); this.fascia(B, 15.6, 31.2, y0, y1, .3, [0, 6]); this.fascia(B, 31.4, 43.9, y0, y1, .3, [5]); m.mat(L.WHITE, [76, 138, 52], F.SIGN, 150); B.box(15.6, 43.9, 2.1, y0 - .05, 0, .3, 'flrtu'); this.run(B, 15.6, 43.9, 2.55, .9, .303, L.GOB1, 1, 8, 150); this.board(B, 9, 23.4, 2.62, 7, .31, 150); this.board(B, 11, 37.6, 2.62, 6, .31, 150); this.pick('rau', 23, -65.4); this.pick('sua', 37, -65.4); this.stand1(20, -65.6, 'b'); this.stand1(35, -65.6, 'b');
    // islands of vegetables and fruit
    const P = [[GK.BIG, [186, 214, 130], 'rau'], [GK.LEAFY, [120, 176, 70], 'rau'], [GK.ROUND, [226, 52, 40], 'rau'], [GK.LONG, [96, 150, 60], 'rau'], [GK.LONG, [240, 128, 40], 'rau'], [GK.LEAFY, [86, 146, 62], 'rau'],
      [GK.DRAGON, W, 'trai'], [GK.ROUND, [246, 152, 40], 'trai'], [GK.BANANA, W, 'trai'], [GK.BIG, [84, 146, 66], 'trai'], [GK.ROUND, [206, 40, 50], 'trai'], [GK.ROUND, [236, 196, 70], 'trai'],
      [GK.LONG, [110, 60, 130], 'rau'], [GK.ROUND, [226, 206, 160], 'rau'], [GK.BIG, [236, 176, 70], 'rau'], [GK.LONG, [246, 240, 226], 'rau'], [GK.LEAFY, [140, 60, 100], 'rau'], [GK.ROUND, [130, 180, 60], 'trai'], [GK.BIG, [200, 206, 120], 'trai'], [GK.LONG, [250, 210, 90], 'rau']];
    let q = 0; for (const [u0, v] of [[4.4, -51.4], [13.6, -51.4], [22.8, -51.4], [4.4, -56.7], [13.6, -56.7], [22.8, -56.7]]) { for (const f of ['f', 'b']) for (let i = 0; i < 6; i++) { const n = q % P.length, [id, c] = P[q++ % P.length], T = this.at(u0 + .6 + i * 1.2, v, f), a = n % 4 / 4, b = 1 - (n >> 2) / 8; this.put(T, id, 0, .0, 0, c); m.mat(L.GOT1, W, F.SIGN, 80); T.front(.17, .44, 1.415, 1.585, .037, a + .002, b - .123, a + .248, b - .002); } this.pick(q % 24 ? 'rau' : 'trai', u0 + 3.6, v + 1.7); this.pick('trai', u0 + 3.6, v - 1.7); for (const x of [1.5, 5.6]) this.poster((q / 12 | 0) * 2 + (x > 3 ? 1 : 0) & 3, u0 + x, v, 2.75, 'f', .7); for (const s of [-.04, 7.24]) { const T = this.at(u0 + s, v, s < 0 ? 'l' : 'r'); this.print(T, 0, -1, 1, .1, .66, .01); } if (q % 5 < 3) { this.carts.push([u0 + 1.6, v + 1.6, 1]); this.stand1(u0 + 2.6, v + 1.5, 'b'); } this.stand1(u0 + 5, v - 1.5, 'f'); }
    for (const v of [-51.7, -57]) this.put(this.at(12.6, v, 'r'), GK.SCALE, 0, -.3); this.clerk(12.2, -54, atan2(H.rx, H.rz));
    // freezers
    for (const v of [-52, -56.4]) for (let i = 0; i < 4; i++) { this.put(this.at(33 + i * 2.24, v), GK.FREEZE, 0, 0); this.put(this.at(33 + i * 2.24, v), GK.FREEZE, 0, -1.02); } for (const v of [-50.2, -54.3, -58.4]) this.pick('lanh', 36.4, v); { const S = this.at(36.4, -54.2); m.mat(L.WHITE, RED); S.box(-2.2, 2.2, 3.1, 4.2, -.04, .04, 'fblrtu'); for (const f of ['f', 'b']) this.band(this.at(36.4, -54.2, f), 7, 0, 3.65, 4.2, .045); m.mat(L.METAL, [160, 164, 168]); for (const x of [-1.8, 1.8]) S.box(x - .006, x + .006, 4.2, 6.7, -.006, .006, 'fblr'); }
    // New Year sweets inside the gate
    for (const v of [-51.6, -56.2]) for (let i = 0; i < 6; i++) { const u = -10.6 + i * 1.52; this.put(this.at(u, v), i & 1 ? GK.JARS : GK.CANDY, 0, .0); this.put(this.at(u, v), i & 1 ? GK.CANDY : GK.JARS, 0, .0, 2); } for (const v of [-49.8, -53.9, -58]) this.pick('tet', -6.8, v); for (const u of [-13, -.3]) for (const v of [-51.6, -56.2]) this.put(this.at(u, v - .3), GK.GIFT, 0, 0, u < -5 ? 3 : 1); this.hung(16, -6.8, -49.2, 3.6, 5); for (const u of [-11, -6.8, -2.6]) for (const v of [-51.6, -56.2]) this.hang(GK.LANT, u, v, 5.2); this.stand1(-8, -49.9, 'b'); this.stand1(-4, -53.8, 'f'); this.stand1(-5, -58, 'f'); this.carts.push([-9.4, -53.9, 1]); this.stand1(-8.5, -53.9, 'r');
    // hampers, rice and drinks near the bread
    for (const [u, v] of [[-25, -50], [-21, -50], [-17.6, -50]]) this.put(this.at(u, v), GK.GIFT, 0, 0); for (let i = 0; i < 6; i++) this.put(this.at(-25.6 + i * 1.5, -55), GK.BALE, 0, 0); this.pick('tet', -21, -48.4); this.pick('gao', -21.8, -53.2); this.poster(6, -21.8, -54.5, 2.8);
    m.g = G.DETAIL; for (let u = -40; u < 42; u += 4.6) for (const v of [-50.4, -55.4, -60.6]) this.hang(MK.TRACK, u, v, 4.6, 0); m.mat(L.METAL, [190, 192, 194]); for (let u = -40; u < 42; u += 4.6) for (const v of [-50.4, -55.4, -60.6]) H.box(u - .006, u + .006, 4.6, 6.7, v - .006, v + .006, 'fblr'); m.g = G.SOLID;
  },
  // ---- stock for trades Vincom does not have
  fill(S, w, d, kind, g, c, s) {
    const h = w / 2, { m, R } = this, put = (...a) => this.put(S, ...a), ya = atan2(S.fx, S.fz), pt = (u, v) => this.uv(S.X(u, v), S.Z(u, v)),
      line = (A, wd, from = 1.6) => { const n = floor((w - .5) / wd), o = -n * wd / 2; for (let i = 0; i < n; i++) put(A[i % A.length], o + (i + .5) * wd, -d + .02); const q = floor((d - from - .7) / wd); for (let i = 0; i < q; i++) for (const s of [1, -1]) put(A[(i + 1) % A.length], s * (h - .14), -d + .7 + (i + .5) * wd, s > 0 ? -1 : 1); },
      till = (u = 0, v = -d + 1.6) => { put(MK.DESK, u, v, 0, c); this.clerk(...pt(u - .4, v - .5), ya); }, look = (u, v) => this.stand.push([...pt(u, v), 0, 'xem', ya + PI]);
    if (kind === 'dt') { line([KIT.PHONES], 1.36); till(); for (const u of [-h + 2.6, h - 2.6]) for (const v of [-2.4, -5.2]) { put(MK.CASE, u, v); put(MK.CASE, u, v, 2); } look(1.4, -2.2); look(-1.2, -4); }
    else if (kind === 'sach') { line([GK.BOOKS], 1.53); till(-1.6); for (const u of [-2, 2]) for (const v of [-3.6]) { put(GK.BOOKS, u, v); put(GK.BOOKS, u, v, 2); } look(1.6, -2); }
    else if (kind === 'dho') { line([MK.WATCH], 1.62); for (const u of [-1.7, 1.7]) { put(MK.WATCH, u, -3); put(MK.WATCH, u, -3, 2); } this.clerk(...pt(0, -d + 1.6), ya); look(.6, -1.6); }
    else if (kind === 'vali') { line([GK.LUGG, GK.LUGG, MK.BAGW], 1.53); till(); for (const u of [-2.6, 2.6]) for (const v of [-4, -7]) put(MK.TABLE, u, v); for (const u of [-3.6, 3.6]) put(GK.LUGG, u, -1.6); look(1.2, -3); }
    else if (kind === 'thuoc') { line([KIT.MEDS], 1.33); till(-1.4); till(1.4); for (const u of [-2.4, 2.4]) { put(KIT.MEDS, u, -4.6); put(KIT.MEDS, u, -4.6, 2); } look(.4, -d + 3.4); this.led([60, 220, 110], 200); for (const [a, b] of [[.35, .12], [.12, .35]]) S.box(-3.8 - a, -3.8 + a, 2.2 - b, 2.2 + b, -.02, .06, 'flrtu'); }
    else if (kind === 'nem') { const C = [[40, 80, 170], [150, 110, 90], [90, 110, 120], [196, 150, 110], [120, 60, 80]]; for (let i = 0; i < 4; i++) put(GK.BED, -3.6 + i * 2.4, -d + .05, 0, C[i]); for (const v of [-2.6, -5.2]) for (const s of [1, -1]) put(GK.BED, s * (h - .2), v, s > 0 ? -1 : 1, C[(v | 0) & 3]); till(0, -5); look(.8, -3); }
    else if (kind === 'rap') this.cinema(S, w, d, c, pt, ya); else if (kind === 'game') this.games(S, w, d, pt, ya); else if (kind === 'tini') this.play(S, w, d, pt, ya);
    else Builder.prototype.fill.call(this, S, w, d, kind, g, c, s);
  },
  cinema(S, w, d, c, pt, ya) {
    const { m, R } = this, h = w / 2; this.tile(-h, h, -d, 0, [92, 22, 30], .02, L.WHITE, 2.2, 0, S);
    for (const x of [-4.6, 0, 4.6]) { this.put(S, MK.DESK, x, -d + 3.4, 0, c); this.clerk(...pt(x - .4, -d + 2.7), ya); } // popcorn and tickets
    m.mat(L.WHITE, [34, 24, 26]); S.box(-h + .2, h - .2, 1.9, 3.3, -d + .3, -d + .42, 'flrtu'); const P = [[60, 120, 190], [210, 80, 60], [90, 60, 130], [230, 160, 60], [50, 130, 110], [200, 60, 110]];
    for (let i = 0; i < 6; i++) { const x = -h + 1.8 + i * (w - 3.6) / 5; for (let q = 0; q < 4; q++) { this.led(sh(P[i], .6 + q * .22), 190); S.front(x - 1.1, x + 1.1, 2.0 + q * .29, 2.29 + q * .29, -d + .425); } this.led([255, 240, 200], 230); m.ball(S.X(x + .4, -d + .43), S.y + 2.8, S.Z(x + .4, -d + .43), .16, 14, 6, 1); this.led(sh(P[(i + 2) % 6], .5), 160); S.q([x - .9, 2.0, -d + .43], [x + .3, 2.0, -d + .43], [x - .2, 2.75, -d + .43], [x - .35, 2.75, -d + .43], 0, 0, 1, 1); this.led([255, 250, 236], 230); S.front(x - .7, x + .7, 2.08, 2.16, -d + .436); }
    for (const x of [-7, 7]) { m.mat(L.WHITE, [212, 32, 42], F.SHINY); S.box(x - .7, x + .7, 0, 1.0, -d + 1.0, -d + 1.8, 'fblrt'); m.mat(L.WHITE, [236, 226, 190], F.SHINY); S.box(x - .6, x + .6, 1.0, 1.75, -d + 1.05, -d + 1.1, 'f'); for (let i = 0; i < 90; i++) { this.m.mat(L.WHITE, i % 3 ? [255, 236, 170] : [250, 212, 110], F.SIGN, 60); m.ball(S.X(x + R.r(-.55, .55), -d + 1.25 + R.r(-.12, .3)), S.y + 1.02 + R.r(0, .28), S.Z(x + R.r(-.55, .55), -d + 1.25 + R.r(-.12, .3)), .045, 5, 3); } m.mat(L.WHITE, [212, 32, 42]); S.box(x - .7, x + .7, 1.75, 2.0, -d + 1.0, -d + 1.8, 'fblrtu'); this.block(S, x - .7, x + .7, -d + 1, -d + 1.8, 2); }
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) this.put(S, MK.SCREEN, s * (h - .14), -d + 4 + i * 1.7, s > 0 ? -1 : 1, P[(i + (s > 0 ? 3 : 0)) % 6]);
    for (const x of [-5.4, 5.4]) for (const v of [-4, -7.4]) { this.put(S, MK.SEAT, x, v, 0); this.put(S, MK.SEAT, x, v - .04, 2); this.seats.push([...pt(x + .3, v + .3), 0, .47, 'text', ya], [...pt(x - .4, v - .34), 0, .47, 'talk', ya + PI]); } this.stand.push([...pt(-4.2, -d + 5), 0, 'xem', ya + PI], [...pt(.4, -d + 5), 0, 'xem', ya + PI], [...pt(.5, -d + 6), 0, 'xem', ya + PI]);
    for (const x of [-1.6, 1.6]) { m.mat(L.WHITE, [212, 176, 104], F.SHINY); for (const v of [-6.5, -8.3]) { m.cyl(S.X(x, v), S.y, S.Z(x, v), .15, S.y + .03, .15, 12, true); m.cyl(S.X(x, v), S.y, S.Z(x, v), .025, S.y + .95, .025, 7, false); m.ball(S.X(x, v), S.y + .97, S.Z(x, v), .045, 9, 6); } m.mat(L.WHITE, [170, 20, 32]); m.tube([[S.X(x, -6.5), S.y + .88, S.Z(x, -6.5)], [S.X(x, -7.4), S.y + .62, S.Z(x, -7.4)], [S.X(x, -8.3), S.y + .88, S.Z(x, -8.3)]], .025, 6); }
    this.point('phim', ...pt(1.4, -d + 5), 'E · Hỏi lịch chiếu phim');
  },
  games(S, w, d, pt, ya) {
    const { m, R } = this, h = w / 2, C = [[230, 60, 130], [70, 120, 230], [250, 180, 40], [90, 200, 120], [150, 80, 210]]; this.tile(-h, h, -d, 0, [52, 46, 84], .02, L.WHITE, 2, 0, S);
    for (let i = 0; i < 12; i++) this.put(S, GK.ARC, -h + 1.4 + i * 1.08, -d + .05, 0, C[i % 5]); for (let i = 0; i < 6; i++) this.put(S, GK.CLAW, -5.4 + i * 1.0 + (i > 2 ? 6 : 0) - (i > 2 ? .2 : 0), -3.6, 0, C[(i + 2) % 5]); for (let i = 0; i < 6; i++) this.put(S, GK.CLAW, -5.4 + i * 1.0 + (i > 2 ? 5.8 : 0), -3.6, 2, C[i % 5]); for (let i = 0; i < 4; i++) this.put(S, GK.RACE, h - .3, -d + 2 + i * 1.5, -1, C[i]); for (let i = 0; i < 5; i++) this.put(S, GK.ARC, -h + .16, -d + 2 + i * 1.2, 1, C[(i + 1) % 5]);
    for (const x of [-2, 2]) { m.mat(L.WHITE, [40, 40, 50], F.SHINY); S.box(x - .7, x + .7, .7, .8, -9.4, -7.2, 'fblrtu'); S.box(x - .5, x + .5, 0, .7, -9.1, -7.5, 'fblr'); this.led([60, 160, 255], 150); S.top(x - .64, x + .64, .803, -9.32, -7.28); this.led([255, 60, 80], 230); S.top(x - .62, x + .62, .806, -8.32, -8.28); for (const [a, b, c] of [[-.2, -7.7, [255, 220, 60]], [.24, -8.9, [90, 255, 150]]]) { this.led(c, 200); m.cyl(S.X(x + a, b), S.y + .806, S.Z(x + a, b), .07, S.y + .86, .05, 12, true); } this.block(S, x - .7, x + .7, -9.4, -7.2, .85); }
    for (let i = 0; i < 5; i++) { this.led(C[i], 230); const x = -h + 1.4 + i * 3; S.box(x - .03, x + 2.4, 3.36, 3.4, -d + 1.6 + i * 1.2, -d + 1.66 + i * 1.2, 'fbu'); } this.stand.push([...pt(-4.4, -2.0), 0, 'xem', ya + PI], [...pt(2.6, -d + 1.6), 0, 'xem', ya + PI], [...pt(-1.2, -d + 1.6), 0, 'xem', ya + PI]); this.point('game', ...pt(-4.4, -2.0), 'E · Gắp thú bông (10 xu)'); this.point('game', ...pt(3.6, -2.0), 'E · Gắp thú bông (10 xu)');
  },
  play(S, w, d, pt, ya) { // ball pit, slides, foam blocks, a little fort
    const { m, R } = this, h = w / 2, C = [[240, 80, 90], [250, 190, 50], [80, 170, 230], [110, 200, 110], [240, 130, 190]]; const X = (u, y, v) => [S.X(u, v), S.y + y, S.Z(u, v)];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { const a = -h + .2 + i * (w - .4) / 9, b = -d + j * (d - 1) / 6; this.tile(a, a + (w - .4) / 9 - .02, b, b + (d - 1) / 6 - .02, sh(C[(i * 2 + j) % 5], 1.05), .01, L.WHITE, 1, 0, S); }
    // pit
    const [p0, p1, q0, q1] = [-h + 1.2, -1.4, -d + 1.0, -d + 6.4]; m.mat(L.WHITE, C[2], F.SHINY); for (const [a, b, c, e] of [[p0, p1, q1, q1 + .3], [p0, p1, q0 - .3, q0], [p0 - .3, p0, q0 - .3, q1 + .3], [p1, p1 + .3, q0 - .3, q1 + .3]]) S.box(a, b, 0, .62, c, e, 'fblrt', .5); this.block(S, p0 - .3, p1 + .3, q0 - .3, q1 + .3, .7);
    for (let i = 0; i < 620; i++) { m.mat(L.WHITE, C[i % 5], F.SHINY); m.ball(...X(R.r(p0 + .08, p1 - .08), .42 + R.r(0, .1), R.r(q0 + .08, q1 - .08)), .085, 7, 4); }
    // fort with two slides into the pit side
    const T = [1.0, 6.6, -d + .6, -d + 4.2]; for (const u of [T[0], (T[0] + T[1]) / 2, T[1]]) for (const v of [T[2], T[3]]) { m.mat(L.WHITE, C[0], F.SHINY); m.tube([X(u, 0, v), X(u, 3.2, v)], .07, 9); m.mat(L.WHITE, C[1], F.SHINY); m.ball(...X(u, 3.24, v), .12, 10, 6); }
    m.mat(L.WHITE, C[1], F.SHINY); S.box(T[0], T[1], 1.5, 1.62, T[2], T[3], 'fblrtu', .5); m.mat(L.WHITE, C[3], F.SHINY); for (const v of [T[2], T[3]]) for (let u = T[0] + .3; u < T[1]; u += .3) if (v === T[2] || u < 1.6 || u > 2.7 && u < 4.8 || u > 5.9) S.box(u - .025, u + .025, 1.62, 2.4, v - .025, v + .025, 'fblr'); m.mat(L.WHITE, C[2], F.SHINY); for (const v of [T[2], T[3]]) m.tube([X(T[0], 2.42, v), X(T[1], 2.42, v)], .045, 7);
    for (const [u, c] of [[2.15, C[4]], [5.35, C[2]]]) { const n = 9, V = i => T[3] + i / n * 3.0, Y = i => 1.6 * (1 - i / n) ** 1.25 + .16; for (let i = 0; i < n; i++) { m.mat(L.WHITE, c, F.SHINY); S.q([u - .4, Y(i + 1), V(i + 1)], [u + .4, Y(i + 1), V(i + 1)], [u + .4, Y(i), V(i)], [u - .4, Y(i), V(i)], 0, 0, 1, 1); for (const s of [-1, 1]) for (const f of [0, 1]) { const x = u + s * (.4 + f * .04), A = [[x, Y(i) - .1, V(i)], [x, Y(i + 1) - .1, V(i + 1)], [x, Y(i + 1) + .28, V(i + 1)], [x, Y(i) + .28, V(i)]]; (s > 0) === !!f ? S.q(A[1], A[0], A[3], A[2], 0, 0, 1, 1) : S.q(...A, 0, 0, 1, 1); } } this.block(S, u - .45, u + .45, T[3], T[3] + 3, .9); }
    this.block(S, T[0], T[1], T[2], T[3], 1.4); for (let i = 0; i < 8; i++) { m.mat(L.WHITE, C[i % 5], F.SHINY); S.box(T[1] + .1, T[1] + .5, i * .2, i * .2 + .2, T[3] - .4 - i * .4, T[3] - i * .4, 'fblrt'); }
    // foam shapes, rocking animals, low fence, grown-ups' bench
    for (const [u, v, s, k] of [[-6.6, -4.6, .5, 0], [-5.6, -4.9, .4, 3], [-6.1, -4.7, .4, 1], [-2.6, -5.4, .5, 4], [7.4, -3.6, .5, 2]]) { m.mat(L.WHITE, C[k]); const y = s === .4 && k === 1 ? .5 : 0; S.box(u - s / 2, u + s / 2, y, y + s, v - s / 2, v + s / 2, 'fblrt'); if (!y) this.block(S, u - s / 2, u + s / 2, v - s / 2, v + s / 2, s); } for (const [u, k] of [[-4.2, 0], [-3.2, 1], [4.2, 2]]) this.put(S, GK.RIDE, u, -3.6, 0, C[k]);
    m.mat(L.WHITE, W, F.SHINY); for (const [a, b] of [[-h + .4, -2.4], [2.4, h - .4]]) { S.box(a, b, .72, .8, -1.2, -1.14, 'fblrtu'); S.box(a, b, .1, .18, -1.2, -1.14, 'fblrtu'); for (let u = a, i = 0; u < b; u += .26, i++) { m.mat(L.WHITE, C[i % 5], F.SHINY); S.box(u, u + .14, .02, .95, -1.13, -1.11, 'fblrt'); } this.block(S, a, b, -1.2, -1.1, .95); }
    this.clerk(...pt(1.9, -1.9), ya, 'nu4'); for (const u of [-6, 6]) { this.put(S, MK.SEAT, u, -2.2); this.seats.push([...pt(u + .3, -1.9), 0, .47, 'text', ya + 0], [...pt(u - .4, -1.9), 0, .47, 'talk', ya]); } this.put(S, MK.TOYW, h - 2, -d + .1); 
  }
};
const sh = (c, k) => c.map(v => Math.min(255, v * k | 0));
const disc = (S, u, y, r, v, n = 16) => { const p = i => [u + cos(i / n * TAU) * r, y + sin(i / n * TAU) * r, v]; for (let i = 0; i < n; i += 2) S.q([u, y, v], p(i), p(i + 1), p(i + 2), 0, 0, 1, 1); };
const disc2 = (m, H, u, v, y, r, n) => { const p = i => [u + cos(i / n * TAU) * r, y, v + sin(i / n * TAU) * r]; for (let i = 0; i < n; i += 2) H.q([u, y, v], p(i), p(i + 1), p(i + 2), 0, 0, 1, 1); };
const ring = (S, u, y, a, b, v, n = 28) => { const p = (i, r) => [u + cos(i / n * TAU) * r, y + sin(i / n * TAU) * r, v]; for (let i = 0; i < n; i++) S.q(p(i, a), p(i, b), p(i + 1, b), p(i + 1, a), 0, 0, 1, 1); };
let proto;
export const goFloor = (site, k) => { // mall.js is still loading when this file is read, so the family tie is made on first use
  proto ||= Object.setPrototypeOf(GO, Builder.prototype);
  return Object.create(proto).init(site, k);
};
