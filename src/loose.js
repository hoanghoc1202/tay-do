// Things that are not nailed down: stools, bins, crates, pots, cones, balls... They can be kicked, bumped by a vehicle,
// picked up, carried and thrown, and they roll, tip over and come to rest like real ones.
import { vnd } from './money.js';
import { M } from './models.js';
import { lerp } from './util.js';
import { memorialQuiet } from './ninhkieu.js';
const { sin, cos, abs, min, max, hypot, sqrt, atan2, acos, floor, random, PI, exp } = Math,
  rr = (a, b) => a + random() * (b - a), pick = a => a[random() * a.length | 0],
  RED = 0xd8362c, BLU = 0x2460b4;
// half width, half height, half depth, weight (1 = a stool), sound, name; r = round, s = ball
const K = {
  [M.STOOL]: { h: [.15, .15, .15], w: 1, n: 'cái ghế', p: 'nhua' },
  [M.CHAIR]: { h: [.22, .4, .22], w: 1.4, n: 'cái ghế dựa', p: 'nhua' },
  [M.TBL]: { h: [.38, .27, .38], w: 3, n: 'cái bàn', p: 'sat' },
  [M.CRATE]: { h: [.25, .14, .18], w: 1.6, n: 'cái két nhựa', p: 'nhua' },
  [M.TRAI]: { h: [.055, .055, .055], w: .25, s: 1, n: 'trái cây', p: 'bich' },
  [M.BASKET]: { h: [.2, .13, .2], w: 2, r: 1, n: 'rổ trái cây', p: 'bich' },
  [M.CONEP]: { h: [.19, .35, .19], w: 1.2, n: 'cái nón giao thông', p: 'nhua' },
  [M.BALLP]: { h: [.11, .11, .11], w: .4, s: 1, n: 'trái banh', p: 'banh', e: .68 },
  [M.JUG]: { h: [.14, .24, .14], w: 2.4, r: 1, n: 'bình nước', p: 'nhua' },
  [M.CARTON]: { h: [.24, .17, .18], w: .8, n: 'cái thùng giấy', p: 'giay' },
  [M.BAG]: { h: [.24, .19, .22], w: 1.2, n: 'bịch rác', p: 'bich' },
  [M.CAN]: { h: [.033, .06, .033], w: .12, r: 1, n: 'lon nước', p: 'thiec' },
  [M.ICEBOX]: { h: [.3, .2, .2], w: 1.5, n: 'thùng xốp', p: 'giay' },
  [M.GAS]: { h: [.16, .29, .16], w: 4, r: 1, n: 'bình ga', p: 'sat' },
  [M.UMBR]: { h: [1.2, 1.3, 1.2], w: 5, n: 'cây dù', p: 'sat', big: 1 },
  [M.STAND]: { h: [1.05, .2, .45], w: 7, n: 'cái sạp', p: 'go', big: 1 },
  [M.BIN]: { h: [.24, .51, .22], w: 5, n: 'thùng rác', p: 'nhua', big: 1 },
  [M.POT]: { h: [.22, .3, .22], w: 3, r: 1, n: 'chậu cây', p: 'dat' },
  [M.BONSAI]: { h: [.32, .5, .32], w: 7, r: 1, n: 'chậu kiểng', p: 'dat', big: 1 },
  [M.BOARD]: { h: [.32, .47, .22], w: 2.2, n: 'tấm bảng', p: 'go' },
  [M.BOARD2]: { h: [.32, .47, .22], w: 2.2, n: 'tấm bảng', p: 'go' },
  [M.SIGNP]: { h: [.2, 1.3, .06], w: 8, n: '', p: 'sat', big: 1 },
  [M.SIGNS]: { h: [.2, 1.3, .06], w: 8, n: '', p: 'sat', big: 1 },
  [M.SIGNW]: { h: [.2, 1.3, .06], w: 8, n: '', p: 'sat', big: 1 },
  [M.BENCH]: { h: [.8, .4, .3], w: 14, n: '', p: 'go', big: 1 },
  [M.PLANTER]: { h: [.9, .4, .45], w: 22, n: '', p: 'dat', big: 1 },
  [M.CART]: { h: [.8, .8, .4], w: 14, n: '', p: 'sat', big: 1 },
  [M.CAFE]: { h: [.8, 1, .4], w: 14, n: '', p: 'go', big: 1 },
  [M.HYDRANT]: { h: [.14, .4, .14], w: 9, r: 1, n: '', p: 'sat', big: 1 },
  [M.TROUGH]: { h: [.55, .3, .2], w: 9, n: '', p: 'dat', big: 1 }
};
const seat = k => [cos(k * 1.5708 + .3) * .66, sin(k * 1.5708 + .3) * .66],
  stools = [0, 1, 2, 3].map(i => [M.STOOL, seat(i)[0], 0, seat(i)[1], i & 1 ? RED : BLU]),
  FC = [0xe27814, 0xce241e, 0xecc428, 0x60a032, 0x962e5a, 0xf0963c];
// one placed model may be several real things
const PARTS = {
  [M.TABLE]: [[M.TBL, 0, 0, 0], ...stools],
  [M.PARASOL]: [[M.TBL, 0, 0, 0], ...stools, [M.UMBR, 0, 0, 0, -1]],
  [M.CRATES]: [[M.CRATE, -.32, 0, 0, 0x1e60aa], [M.CRATE, -.32, .3, 0, 0xc82c24], [M.CRATE, .24, 0, 0, 0xe2aa28], [M.CRATE, -.3, .6, 0, 0x1e60aa]],
  [M.FRUITS]: [
    [M.STAND, 0, 0, 0], [M.UMBR, 0, 0, -.2, -1],
    ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [M.BASKET, -.78 + (i % 4) * .52, .4, i < 4 ? -.2 : .22, FC[(i * 5 + 1) % 6]]),
    [M.BASKET, -.5, 0, .72, FC[3]], [M.BASKET, .15, 0, .74, FC[0]]
  ]
};
// what a pair of feet can push aside, and what hands can lift
const SOFT = new Set([M.CONEP, M.CAN, M.BALLP, M.CARTON, M.BAG, M.TRAI]),
  LIFT = new Set([M.STOOL, M.CHAIR, M.CRATE, M.BASKET, M.CONEP, M.BALLP, M.JUG, M.CARTON, M.BAG, M.ICEBOX, M.POT, M.BOARD, M.BOARD2, M.CRATES, M.GAS, M.TBL]),
  KICK = new Set([...LIFT, M.TABLE, M.CAN, M.BIN, M.TRAI, M.BONSAI]);
export const THINGS = new Set([...Object.keys(K), ...Object.keys(PARTS)].map(Number));
const qm = (a, b) => [
  a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
  a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
  a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
  a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]
];
const rot = q => {
  const [w, x, y, z] = q;
  return [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
};
const mul = (R, a, b, c) => [R[0] * a + R[1] * b + R[2] * c, R[3] * a + R[4] * b + R[5] * c, R[6] * a + R[7] * b + R[8] * c];
const BOX = [], CYL = [];
for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) BOX.push([x, y, z]);
for (let i = 0; i < 7; i++) for (const y of [-1, 1]) CYL.push([cos(i * .8976), y, sin(i * .8976)]);

export class Loose {
  constructor(G) {
    this.G = G;
    this.b = [];
    this.hold = null;
    this.it = null;
    this.t = 0;
    this.scan = 0;
    this.near = [];
    this.dug = new Set();
    this.sit = null;
  }
  add(id, x, y, z, yaw, s = 1, c = 0xffffff, fl = 128) {
    const k = K[id];
    if (!k) return null;
    const o = {
      id, k, s, c, fl,
      x, y: y + k.h[1] * s, z,
      v: [0, 0, 0], w: [0, 0, 0], q: [cos(yaw / 2), 0, sin(yaw / 2), 0],
      h: k.h.map(v => v * s), R: null, on: 0, still: 0, life: 0
    };
    const [a, b, d] = o.h;
    o.I = k.s ? [2.5 / (a * a), 2.5 / (a * a), 2.5 / (a * a)] : [3 / (b * b + d * d), 3 / (a * a + d * d), 3 / (a * a + b * b)];
    o.R = rot(o.q);
    o.rad = min(max(a, d), .5);
    this.b.push(o);
    if (this.b.length > 110) {
      const i = this.b.findIndex(q => !q.on && q !== this.hold);
      this.b.splice(i < 0 ? 0 : i, 1);
    }
    return o;
  }
  // lift a placed thing out of the city and give back its loose pieces
  take(t, i) {
    const T = this.G.W.T.get(t)?.[0], I = T?.inst;
    if (!I || I[i] === 255) return [];
    const id = I[i], x = I[i + 1], y = I[i + 2], z = I[i + 3], a = I[i + 4], s = I[i + 5], c = I[i + 6], fl = I[i + 7], town = this.G.town;
    let S = town.taken.get(t);
    if (!S) town.taken.set(t, S = new Set());
    S.add(i);
    I[i] = 255;
    this.G.W.bump();
    // whoever sat there jumps up
    const key = t * 65536 + i;
    for (const m of town.men) if (m.key === key && m.st === 'sit') town.flee(m, x, z);
    const C = cos(a), D = sin(a), P = PARTS[id];
    if (!P) {
      const o = this.add(id, x, y, z, a, s, c, fl);
      return o ? [o] : [];
    }
    return P.map(([d, u, h, v, col]) => this.add(d, x + (u * C + v * D) * s, y + h * s, z + (-u * D + v * C) * s, a, s, col === -1 ? c : col ?? 0xffffff, fl)).filter(Boolean);
  }
  each(x, z, r, f) {
    const W = this.G.W, c = W.city, seen = new Set();
    for (const [ox, oz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
      const t = c.tileOf(x + ox, z + oz);
      if (seen.has(t)) continue;
      seen.add(t);
      const I = W.T.get(t)?.[0]?.inst;
      if (!I) continue;
      for (let i = 0; i < I.length; i += 8) {
        const dx = I[i + 1] - x, dz = I[i + 3] - z;
        if (dx < r && dx > -r && dz < r && dz > -r && THINGS.has(I[i])) f(t, i, I, dx, dz);
      }
    }
  }
  push(o, vx, vy, vz, spin = 1) {
    const m = 1 / sqrt(max(.5, o.k.w));
    o.v[0] += vx * m;
    o.v[1] += vy * m;
    o.v[2] += vz * m;
    const l = hypot(vx, vz) * m * spin / max(.25, o.h[1] + .1);
    o.w[0] += vz / (hypot(vx, vz) || 1) * l * rr(.25, .7) + rr(-1, 1) * spin;
    o.w[2] -= vx / (hypot(vx, vz) || 1) * l * rr(.25, .7) + rr(-1, 1) * spin;
    o.w[1] += rr(-3, 3) * spin;
    o.on = 1;
    o.still = 0;
  }
  noise(o, v) {
    if (v < .7 || (o.nt || 0) > this.t) return;
    o.nt = this.t + .11;
    this.G.snd?.(o.k.p, min(1.1, .16 + v * .13) * min(1.2, .6 + o.k.w * .12), { x: o.x, y: o.y, z: o.z });
  }
  // a blow from fist or foot: true when something was sent flying
  strike(x, z, f, p) {
    let n = 0;
    const go = o => {
      this.push(o, f[0] * rr(4.4, 5.6) * p, rr(1.4, 2.6) * min(1.4, p), f[1] * rr(4.4, 5.6) * p);
      this.noise(o, 4);
      n++;
    }, L = [];
    this.each(x, z, 1.3, (t, i, I, dx, dz) => {
      if (KICK.has(I[i]) && hypot(dx, dz) < (I[i] === M.TABLE ? 1.05 : .75)) L.push([t, i, hypot(dx, dz)]);
    });
    L.sort((a, b) => a[2] - b[2]);
    for (const o of this.b) if (o !== this.hold && hypot(o.x - x, o.z - z) < .55 + o.rad && abs(o.y - this.G.hero.y - .6) < 1.1) go(o);
    if (!n && L.length) for (const o of this.take(L[0][0], L[0][1])) if (hypot(o.x - x, o.z - z) < .85 || random() < .4) go(o);
    if (n) this.G.town.panic?.(x, z, 6);
    return n > 0;
  }
  // a vehicle runs into a placed thing
  ram(t, i, vx, vz) {
    const L = this.take(t, i), v = hypot(vx, vz);
    for (const o of L) {
      this.push(o, vx * rr(.75, 1.15) * 1.3, 1.2 + min(4.5, v * .3) * rr(.5, 1), vz * rr(.75, 1.15) * 1.3);
      this.noise(o, v * .6);
    }
    const o = L[0];
    if (!o) return;
    const some = (id, n, h, c) => {
      for (let q = 0; q < n; q++) {
        const p = this.add(id, o.x + rr(-.4, .4), o.y + h * random(), o.z + rr(-.4, .4), random() * 6, 1, c ? pick(c) : 0xffffff);
        if (p) this.push(p, vx * rr(.4, 1.1) + rr(-1.5, 1.5), rr(1, 4), vz * rr(.4, 1.1) + rr(-1.5, 1.5));
      }
    };
    if (o.id === M.STAND) some(M.TRAI, 16, .6, FC);
    if (o.id === M.BIN) {
      some(M.CAN, 4, .5, FC);
      some(M.BAG, 1, .2);
    }
    this.G.fx?.dust?.(o.x, .1, o.z, 5);
  }
  // ---- hands
  look() {
    const G = this.G, h = G.hero;
    this.it = null;
    if (this.hold || h.st !== 'foot' || h.air || G.P.mode !== 'walk' || G.busy || G.ui.open || G.rooms.in || h.v > 3.4) return;
    const fx = sin(h.yaw), fz = cos(h.yaw);
    let b = null, q = 9;
    const see = (o, dx, dz, w) => {
      const d = hypot(dx, dz), f = (dx * fx + dz * fz) / (d || 1);
      if (d > w || f < .25 && d > .5) return;
      const s = d - f * .4;
      if (s < q) {
        q = s;
        b = o;
      }
    };
    for (const o of this.b) if (LIFT.has(o.id) && !o.on && abs(o.y - h.y - .3) < .9) see({ o, id: o.id }, o.x - h.x, o.z - h.z, 1.15);
    this.each(h.x, h.z, 1.8, (t, i, I, dx, dz) => {
      const id = I[i];
      if (id === M.TABLE || id === M.PARASOL) {
        const c = cos(I[i + 4]), s = sin(I[i + 4]);
        for (let k = 0; k < 4; k++) {
          const [u, v] = seat(k), x = I[i + 1] + u * c + v * s, z = I[i + 3] - u * s + v * c;
          if (!G.town.men.some(m => m.st === 'sit' && hypot(m.x - x, m.z - z) < .4))
            see({ sit: [x, z, atan2(I[i + 1] - x, I[i + 3] - z), .31], tea: 1, id }, x - h.x, z - h.z, 1.2);
        }
      } else if (id === M.BENCH) {
        const c = cos(I[i + 4]), s = sin(I[i + 4]);
        for (const u of [.36, -.36]) {
          const x = I[i + 1] + u * c + .06 * s, z = I[i + 3] - u * s + .06 * c;
          if (!G.town.men.some(m => m.st === 'sit' && hypot(m.x - x, m.z - z) < .45)) see({ sit: [x, z, I[i + 4], .5], id }, x - h.x, z - h.z, 1.3);
        }
      } else if (id === M.BIN) { if (!this.dug.has(t * 65536 + i)) see({ dig: t * 65536 + i, id, t, i }, dx, dz, 1.15); }
      else if (id === M.CART || id === M.CAFE || id === M.FRUITS) { const w = G.hands.stall(I[i + 1], I[i + 3], .3); if (w) see({ buy: w, id }, dx, dz, 1.75); }
      else if (id === M.HYDRANT) see({ jet: { x: I[i + 1], y: I[i + 2], z: I[i + 3] }, id }, dx, dz, 1.25);
      else if (LIFT.has(id)) see({ t, i, id }, dx, dz, 1.15);
    });
    this.it = b;
  }
  ask() {
    if (this.sit) return 'E|Đứng dậy';
    if (this.hold) return 'E|Để xuống  ·  J hoặc chuột trái: quăng';
    const o = this.it;
    if (!o) return '';
    if (o.buy) return `E|Mua ${o.buy.sell[1]}  ·  ${vnd(o.buy.sell[2])}`;
    if (o.jet) return 'E|Mở vòi nước cứu hỏa';
    return 'E|' + (o.sit ? o.tea ? 'Ngồi uống trà đá' : 'Ngồi nghỉ' : o.dig != null ? 'Lục thùng rác' : 'Bưng ' + (K[o.id]?.n || 'chồng két'));
  }
  // the E key: true when it was meant for a thing
  use() {
    const G = this.G, h = G.hero;
    if (this.sit) {
      this.rise();
      return true;
    }
    if (h.st !== 'foot') return false;
    if (this.hold) {
      this.drop();
      return true;
    }
    this.look();
    const o = this.it;
    if (!o) return false;
    if (o.buy) return G.hands.buy(o.buy);
    if (o.jet) {
      G.hands.jet(o.jet);
      return true;
    }
    if (o.sit) {
      const [x, z, yaw, y] = o.sit;
      this.sit = { back: [h.x, h.y, h.z], y, tea: o.tea, t: 0 };
      h.b.fade(.45);
      h.st = 'sit';
      h.v = 0;
      h.x = x;
      h.z = z;
      h.yaw = yaw;
      G.snd?.('ui', .5);
      if (o.tea && !this.drunk) {
        this.drunk = 1;
        G.ui.toast('Trà đá miễn phí nghen. Ngồi nghỉ là mau khỏe', 3000);
      }
      return true;
    }
    h.v = 0;
    if (o.dig != null) {
      this.dug.add(o.dig);
      h.b.play('pick', 1.5, { in: .2 });
      G.after(.7, () => {
        G.snd?.('nhua', .8, h);
        const r = random();
        if (r < .4) {
          const n = 2 + random() * 9 | 0;
          G.quest.gain(n * 1000, 0);
          G.ui.toast(`Lượm được ${vnd(n * 1000)} tiền ve chai`, 2200);
        } else if (r < .8) {
          const c = this.add(M.CAN, h.x + sin(h.yaw) * .5, h.y + .8, h.z + cos(h.yaw) * .5, 0, 1, pick(FC));
          this.push(c, rr(-1, 1), 1.8, rr(-1, 1));
          G.ui.toast('Có cái lon rỗng, lấy đá chơi', 2000);
        } else G.ui.toast('Toàn vỏ chuối, thôi khỏi', 2000);
      });
      return true;
    }
    let b = o.o;
    if (!b) {
      const L = this.take(o.t, o.i);
      b = L.sort((p, q) => q.y - p.y)[0];
      if (!b) return false;
      for (const q of L) if (q !== b) q.on = 1;
    }
    h.b.play('pick', .55, { in: .12 });
    this.noise(b, 1.5);
    this.hold = b;
    this.up = 0;
    b.on = 0;
    return true;
  }
  rise() {
    const h = this.G.hero, s = this.sit;
    this.sit = null;
    if (h.st !== 'sit') return;
    h.b.fade(.4);
    h.place(s.back[0], s.back[2], null, s.back[1]);
    h.b.fade(.4);
  }
  free(o) {
    this.hold = null;
    const h = this.G.hero;
    if (h.b.act?.name === 'carry') h.b.act = null;
    o.on = 1;
    o.still = 0;
    o.v = [sin(h.yaw) * h.v, 0, cos(h.yaw) * h.v];
    o.w = [0, 0, 0];
  }
  drop() {
    const o = this.hold, h = this.G.hero;
    if (!o) return;
    this.free(o);
    o.y = min(o.y, h.y + o.h[1] + .25);
    o.v[1] = 0;
    h.b.play('pick', .5, { in: .1 });
  }
  throw() {
    const o = this.hold, h = this.G.hero, k = 1 / sqrt(max(.6, o.k.w));
    this.free(o);
    const yaw = h.b.look ? h.cy : h.yaw, a = abs(((yaw - h.yaw + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI) < 1.2 ? yaw : h.yaw;
    h.yaw = a;
    o.v = [sin(a) * (8.6 * k + h.v), 2.7 + 1.6 * k - h.cp * 5, cos(a) * (8.6 * k + h.v)];
    o.w = [rr(-6, 6), rr(-4, 4), rr(-6, 6)];
    o.hot = this.t + 1.6;
    h.b.play('cross', .42, { in: .04, out: .16 });
    this.G.snd?.('swing', 1.1);
  }
  // ---- motion
  body(o, dt) {
    const W = this.G.W, k = o.k, g = W.floor(o.x, o.z, o.y + .25) ?? -1.45, wet = g < -1.4, n = max(1, Math.ceil(dt * 100)), h = dt / n, e = k.e ?? .22;
    let touch = 0, hit = 0;
    const P = k.s ? null : k.r ? CYL : BOX, x0 = o.x, z0 = o.z;
    for (let i = 0; i < n; i++) {
      o.v[1] -= 9.81 * h;
      if (wet && o.y < -1.28) {
        o.v[1] += 15 * h;
        for (let c = 0; c < 3; c++) {
          o.v[c] *= exp(-h * 3);
          o.w[c] *= exp(-h * 3);
        }
      }
      o.x += o.v[0] * h;
      o.y += o.v[1] * h;
      o.z += o.v[2] * h;
      const d = qm([0, o.w[0] * h * .5, o.w[1] * h * .5, o.w[2] * h * .5], o.q);
      let l = 0;
      for (let c = 0; c < 4; c++) {
        o.q[c] += d[c];
        l += o.q[c] ** 2;
      }
      l = 1 / sqrt(l);
      for (let c = 0; c < 4; c++) o.q[c] *= l;
      const R = o.R = rot(o.q);
      if (k.s) {
        const y = o.y - o.h[0] - g;
        if (y < 0) {
          touch = 1;
          o.y -= y;
          if (o.v[1] < 0) {
            hit = max(hit, -o.v[1]);
            o.v[1] = o.v[1] < -.5 ? -o.v[1] * e : 0;
          }
          // roll: spin follows speed, both fade slowly
          const f = exp(-h * .75), r = o.h[0];
          o.v[0] *= f;
          o.v[2] *= f;
          o.w[0] = lerp(o.w[0], o.v[2] / r, .3);
          o.w[2] = lerp(o.w[2], -o.v[0] / r, .3);
          o.w[1] *= f;
        }
        continue;
      }
      for (const p of P) {
        const r = mul(R, p[0] * o.h[0], p[1] * o.h[1], p[2] * o.h[2]), y = o.y + r[1] - g;
        if (y > 0) continue;
        touch++;
        const w = o.w, vx = o.v[0] + w[1] * r[2] - w[2] * r[1], vy = o.v[1] + w[2] * r[0] - w[0] * r[2], vz = o.v[2] + w[0] * r[1] - w[1] * r[0];
        const inv = (a, b, c) => {
          const L = [R[0] * a + R[3] * b + R[6] * c, R[1] * a + R[4] * b + R[7] * c, R[2] * a + R[5] * b + R[8] * c];
          return mul(R, L[0] * o.I[0], L[1] * o.I[1], L[2] * o.I[2]);
        }, hitv = (jx, jy, jz) => {
          o.v[0] += jx;
          o.v[1] += jy;
          o.v[2] += jz;
          const a = inv(r[1] * jz - r[2] * jy, r[2] * jx - r[0] * jz, r[0] * jy - r[1] * jx);
          w[0] += a[0];
          w[1] += a[1];
          w[2] += a[2];
        };
        const N = inv(-r[2], 0, r[0]), m = 1 / (1 + r[0] * N[2] - r[2] * N[0]), jn = max(0, (-(vy < -.6 ? 1 + e : 1) * vy + min(1.2, -y * 9)) * m);
        if (vy < 0) hit = max(hit, -vy);
        if (jn > 0) {
          const vt = hypot(vx, vz);
          let jx = 0, jz = 0;
          if (vt > 1e-4) {
            const j = min(jn * .55, vt * m);
            jx = -vx / vt * j;
            jz = -vz / vt * j;
          }
          hitv(jx, jn, jz);
        }
        if (y < -.05) o.y += min(.02, -y * .3);
      }
      const f = exp(-h * (touch ? 1.1 : .15));
      for (let c = 0; c < 3; c++) {
        o.w[c] = max(-24, min(24, o.w[c])) * f;
      }
    }
    const r = min(o.rad, .3);
    if (W.hit(o.x, o.z, r, o.y) && !W.hit(x0, z0, r, o.y)) {
      hit = max(hit, hypot(o.v[0], o.v[2]) * .8);
      const a = W.hit(o.x, z0, r, o.y), b = W.hit(x0, o.z, r, o.y);
      if (a || !b) {
        o.x = x0;
        o.v[0] *= -.35;
      }
      if (b || !a) {
        o.z = z0;
        o.v[2] *= -.35;
      }
    }
    if (hit > .8) this.noise(o, hit);
    const sp = hypot(...o.v), sw = hypot(...o.w) * o.rad;
    if (touch && sp < .14 && sw < .12 || o.life > 14 && touch && sp < .5) o.still += dt; else o.still = 0;
    if (o.still > .3) {
      o.on = 0;
      o.v.fill(0);
      o.w.fill(0);
    }
    if (o.y < -4) o.dead = 1;
    // somebody in the way of something thrown
    if (o.hot > this.t && sp > 3.5 && memorialQuiet(o.x, o.z) > 0) {
      const G = this.G;
      for (const m of G.town.men) {
        if (m.ride || m.st === 'fall' || hypot(m.x - o.x, m.z - o.z) > .34 + r || o.y < m.y || o.y > m.y + 1.85) continue;
        const f = [o.v[0] / sp, o.v[2] / sp];
        o.hot = 0;
        G.snd?.('punch');
        if (!m.cast) G.hitman?.(m);
        if (o.k.w * sp > 7) G.town.drop(m, f, min(4, sp * .4)); else {
          m.b.play('flinch', .5, { s: 1 });
          if (!m.cast && !m.foe && !m.cop) G.after(.5, () => G.town.flee(m, G.hero.x, G.hero.z));
        }
        G.town.say(m, pick(['Ui da!', 'Trời đất ơi!', 'Ai quăng vậy?', 'Đau nha!']), 2.2);
        o.v[0] *= -.25;
        o.v[2] *= -.25;
        break;
      }
    }
  }
  step(dt) {
    const G = this.G, h = G.hero, C = G.V.pos;
    dt = min(dt, .05);
    this.t += dt;
    const foot = G.P.mode === 'walk' && h.st === 'foot';
    // carrying
    if (this.hold) {
      const o = this.hold;
      if (!foot || h.air && h.vy < -5) this.free(o); else {
        this.up = min(1, this.up + dt / .5);
        const u = this.up * this.up * (3 - 2 * this.up), d = .30 + min(o.rad, .34), k = u >= 1 ? 1 : 1 - exp(-dt * 16);
        const x = h.x + sin(h.yaw) * d, z = h.z + cos(h.yaw) * d, y = h.y + lerp(.25, 1.02, u) + sin((h.b.ph || 0) * 12.566) * .018 * min(1, h.v);
        o.x = lerp(o.x, x, k);
        o.y = lerp(o.y, y, k);
        o.z = lerp(o.z, z, k);
        o.q = [cos(h.yaw / 2), 0, sin(h.yaw / 2), 0];
        o.R = rot(o.q);
        if (this.up > .8 && !h.b.act) h.b.play('carry', 9, { loop: 1, in: .18, w: min(.3, o.h[0]) });
      }
    }
    if (this.sit) {
      if (h.st !== 'sit') this.sit = null; else {
        this.sit.t += dt;
        h.st1 = min(100, h.st1 + dt * 22);
        h.hp = min(h.max || 100, h.hp + dt * 9);
        const I = G.I;
        if (this.sit.t > .7 && (abs(I.f) > .4 || abs(I.r) > .4 || I.jump)) this.rise();
      }
    }
    if ((this.scan -= dt) < 0) {
      this.scan = .12;
      if (!this.sit) this.look();
      // light things under the feet
      if (foot && h.v > 1.2) {
        const L = [];
        this.each(h.x, h.z, .8, (t, i, I, dx, dz) => { if (SOFT.has(I[i]) && hypot(dx, dz) < .42) L.push([t, i]); });
        for (const [t, i] of L) for (const o of this.take(t, i)) o.on = 1;
      }
    }
    // what the wheels touch
    const R = G.town.rides;
    for (const o of this.b) {
      if (o === this.hold) continue;
      if (hypot(o.x - C[0], o.z - C[2]) > 120) {
        o.dead = 1;
        continue;
      }
      if (foot && h.v > .4 && !h.air) {
        const dx = o.x - h.x, dz = o.z - h.z, d = hypot(dx, dz), q = .26 + o.rad;
        if (d < q && abs(o.y - h.y - .3) < .6 && (SOFT.has(o.id) || o.k.w < 2.5)) {
          const u = [dx / (d || 1), dz / (d || 1)], along = u[0] * sin(h.yaw) + u[1] * cos(h.yaw);
          if (along > -.2) {
            const v = h.v * (o.k.s ? 1.5 : .8) / sqrt(max(.8, o.k.w));
            if (o.v[0] * u[0] + o.v[2] * u[1] < v) {
              if (!o.on) this.noise(o, h.v * .5);
              o.v[0] = u[0] * v;
              o.v[2] = u[1] * v;
              if (o.k.s) o.v[1] = max(o.v[1], h.v * .22);
              else o.w[1] += rr(-2, 2);
              o.on = 1;
              o.still = 0;
            }
          }
        }
      }
      for (const r of R) {
        if (r.gone || r.K.type === 'boat' || abs(r.v) < .6) continue;
        const dx = o.x - r.x, dz = o.z - r.z;
        if (dx * dx + dz * dz > 20) continue;
        const s = sin(r.yaw), c = cos(r.yaw), u = dx * c - dz * s, v = dx * s + dz * c, [w, l] = r.K.half;
        if (abs(u) < w + o.rad * .7 && abs(v) < l + o.rad * .7 && o.y - r.y < 1.3) {
          const d = Math.sign(r.v), sp = abs(r.v) * 1.12 + .6;
          if ((o.v[0] * s + o.v[2] * c) * d < sp * .8) {
            this.push(o, 0, .5 + min(3, sp * .14), 0, .4);
            const side = Math.sign(u) || 1, m = o.k.w > 6 ? .8 : 1;
            o.v[0] = (s * d * sp + c * side * sp * .28) * m;
            o.v[2] = (c * d * sp - s * side * sp * .28) * m;
            this.noise(o, sp * .5);
          }
        }
      }
      if (o.on) {
        o.life += dt;
        this.body(o, dt);
        for (const p of this.b) {
          if (p === o || p === this.hold) continue;
          const dx = p.x - o.x, dz = p.z - o.z, d = hypot(dx, dz), q = (o.rad + p.rad) * .85;
          if (d > q || abs(p.y - o.y) > (o.h[1] + p.h[1]) * .8) continue;
          const ux = dx / (d || 1), uz = dz / (d || 1), rv = (o.v[0] - p.v[0]) * ux + (o.v[2] - p.v[2]) * uz;
          if (rv > .3) {
            const m = o.k.w / (o.k.w + p.k.w);
            p.v[0] += ux * rv * m * 1.1;
            p.v[2] += uz * rv * m * 1.1;
            o.v[0] -= ux * rv * (1 - m) * 1.1;
            o.v[2] -= uz * rv * (1 - m) * 1.1;
            if (rv > .8) {
              p.on = 1;
              p.still = 0;
              this.noise(p, rv * .7);
            }
          }
        }
      } else o.life = 0;
    }
    if (this.b.some(o => o.dead)) this.b = this.b.filter(o => !o.dead);
  }
  // rows for the renderer, with the tilt of each packed beside it
  inst(q, T) {
    for (const o of this.b) {
      const p = mul(o.R, 0, -o.h[1], 0), [w, x, y, z] = o.q, n = hypot(w, y);
      let a = 0, t = 0;
      if (n > 1e-4) {
        const cw = w / n, cy = y / n;
        a = 2 * atan2(y, w);
        // swing = q * conj(twist)
        const S = qm(o.q, [cw, 0, -cy, 0]), th = 2 * acos(min(1, abs(S[0]))), sg = S[0] < 0 ? -1 : 1;
        if (th > .004) t = floor(th * 1000) + (((atan2(S[3] * sg, S[1] * sg) / (2 * PI)) % 1 + 1) % 1) * .999;
      } else t = floor(PI * 1000) + (((atan2(z, x) / (2 * PI)) % 1 + 1) % 1) * .999;
      T[q.length / 8] = t;
      q.push(o.id, o.x + p[0], o.y + p[1], o.z + p[2], a, o.s, o.c, o.fl);
    }
  }
}
