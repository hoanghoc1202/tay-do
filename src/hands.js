// What Học does with his hands: eating and drinking, changing clothes, and the things at home and on the street that work
// when E is pressed (fridge, tap, stove, incense, fan, sofa, food carts, hydrant).
import { vnd, split, tender, strip, NOTES } from './money.js';
import { gear, STAGES, srgb } from './gear.js';
import { ROOMS, Y0, roomAt } from './rooms.js';
import { SHOP } from './story.js';
import { M as MD } from './models.js';
import { B } from './rig.js';
import { mm, about } from './drive.js';
import { bite, pal } from './anim.js';
const { sin, cos, abs, min, max, hypot, atan2, random, exp, PI } = Math,
  rr = (a, b) => a + random() * (b - a), pick = a => a[random() * a.length | 0],
  ss = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// act, bites, seconds a bite takes, sound, what it does (life and breath per meal), words afterwards
const FOOD = {
  banhmi: { a: 'eat', n: 4, p: 1.15, s: 'nhai', hp: 100, t: 'Ăn xong khỏe re, đầy máu' },
  pia: { a: 'eat', n: 3, p: 1.1, s: 'nhai', hp: 45, st: 30, t: 'Bánh pía sầu riêng, thơm nức mũi' },
  trai: { a: 'eat', n: 3, p: 1.0, s: 'nhai', hp: 30, st: 40, t: 'Mận ngọt mà giòn, mát trong người' },
  cafe: { a: 'drink', n: 4, p: 1.25, s: 'hut', st: 100, cof: 60, t: 'Tỉnh như sáo: một phút chạy hoài không mệt' },
  mia: { a: 'drink', n: 4, p: 1.25, s: 'hut', st: 100, t: 'Mát tới ruột, hết mệt' },
  lon: { a: 'sip', n: 3, p: 1.5, s: 'hut', st: 100, cof: 60, t: 'Tỉnh như sáo: một phút chạy hoài không mệt' },
  com: { a: 'bowl', n: 6, p: .95, s: 'nhai', hp: 100, st: 100, t: 'Cơm nguội với cá kho, ngon hết sẩy. Đầy máu' },
  mi: { a: 'bowl', n: 6, p: 1.0, s: 'hut', hp: 100, st: 100, t: 'Tô mì nóng hổi có trứng. Đầy máu' }
};
const SELL = { [MD.CART]: ['pia', 'cái bánh pía', 15000], [MD.CAFE]: ['cafe', 'ly cà phê đá', 15000], [MD.FRUITS]: ['trai', 'trái mận', 5000] };
const NHA = ROOMS.find(r => r.id === 'nha');
const rm = (r, u, y, v, a = 0) => { // place in a room, turned by a
  const p = r.P(u, v), c = cos(r.yaw + a), s = sin(r.yaw + a);
  return [[p[0], Y0 + y, p[1]], [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]];
};
export class Hands {
  constructor(G) {
    this.G = G;
    this.food = null;
    this.wear = null;
    this.lock = 0;
    this.open = { tulanh: 0, tudo: 0 }; // how far each door stands open now
    this.want = { tulanh: 0, tudo: 0 };
    this.fan = 1;
    this.fa = 0;
    this.tap = 0;
    this.cook = 0;
    this.inc = 0;
    this.jets = [];
    this.pt = 0;
  }
  // ---- money. The sum is already off the purse; this is the hand going out with the notes, and the change coming back
  pay(cost, given = tender(cost)) {
    const h = this.G.hero, back = given - cost, t = back > 0 ? 1.9 : .85;
    strip(cost, given);
    if (h.st !== 'foot' && h.st !== 'sit' || this.food || this.wear) return 0;
    this.cash = { t: 0, d: t, given: split(given), back: split(back) };
    this.lock = max(this.lock, t);
    h.b.play('give', .85, { in: .12 });
    return t;
  }
  // ---- food and drink
  take(id, done) {
    const h = this.G.hero, f = FOOD[id];
    if (!f || h.st !== 'foot' && h.st !== 'sit') return false;
    if (this.G.loose.hold) this.G.loose.drop();
    this.food = { id, f, k: 0, i: -1, bit: 0, done };
    h.b.play(f.a, .45 + f.n * f.p + .4, { in: .3, out: .3, n: f.n, per: f.p });
    return true;
  }
  get full() { return !!this.food; }
  chew(dt) {
    const e = this.food, G = this.G, h = G.hero, a = h.b.act;
    if (!e) return;
    if (!a || a.name !== e.f.a || h.st !== 'foot' && h.st !== 'sit') return void (this.food = null);
    const q = bite(a);
    if (q.i !== e.i) {
      e.i = q.i;
      e.bit = 0;
    }
    if (!e.bit && q.u > .34 && a.t < a.d - .4) {
      e.bit = 1;
      const n = STAGES[e.id], f = e.f;
      e.k = min(n - 1, Math.round((e.i + 1) / f.n * (n - 1) + .2));
      e.gone = e.i === f.n - 1 && f.a === 'eat';
      G.snd?.(f.s, .8, h);
      if (f.hp) h.hp = min(h.max || 100, h.hp + (h.max || 100) * f.hp / 100 / f.n);
      if (f.st) h.st1 = min(100, h.st1 + f.st / f.n + 1);
      if (f.a === 'eat') {
        const p = this.mouth();
        for (let i = 0; i < 4; i++) G.fx.add(...p, { vx: rr(-.3, .3), vz: rr(-.3, .3), vy: rr(0, .5), g: 7, d: .5, s0: .008, s1: .006, c: [.86, .66, .40], a: .9, k: .5 });
      }
      if (e.i === f.n - 1) {
        if (f.cof) G.rooms.cof = f.cof;
        if (f.hp >= 100) h.hp = h.max || 100;
        G.after(.7, () => G.ui.toast(f.t, 2600));
        e.done?.();
      }
    }
  }
  mouth() {
    const h = this.G.hero, p = h.b.last ? h.b.bone(B.HED) : [0, 1.55, 0], M = h.M, q = [p[0], p[1] - .02, p[2] + .13];
    return [h.x + M[0] * q[0] + M[1] * q[1] + M[2] * q[2], h.y + M[4] * q[0] + M[5] * q[1] + M[6] * q[2], h.z + M[8] * q[0] + M[9] * q[1] + M[10] * q[2]];
  }
  // ---- clothes. slot: wear shirt, leg trousers, or one of the extras
  put(id) {
    const G = this.G, h = G.hero, o = SHOP.find(q => q.id === id), s = G.quest.s;
    const set = () => {
      if (o.wear) s.wear = id; else if (o.leg) s.leg = id; else {
        s.gear = { ...s.gear, [o.gear]: s.gear?.[o.gear] === id ? '' : id };
      }
      G.quest.apply();
      G.quest.save();
    };
    if (h.st !== 'foot' || h.air || G.P.mode !== 'walk') return set();
    const kind = o.wear ? 'shirt' : o.leg ? 'pants' : o.gear === 'lung' ? 'bag' : 'hat', d = { shirt: 2.9, pants: 2.3, bag: 1.3, hat: 1.1 }[kind];
    if (this.wear) this.wear.set();
    const old = SHOP.find(q => q.id === s.wear);
    this.food = null;
    this.wear = { kind, o, set, d, t: 0, old: srgb(old?.wear || [.8, .74, .64]), now: srgb(o.wear || [1, 1, 1]) };
    this.lock = d;
    h.v = 0;
    this.ck = this.ck ?? h.ck;
    h.ck = kind === 'hat' ? .8 : 1.25; // step back so all of him is in the picture
    // he turns to face us, so the change is seen
    this.turn = h.cy + PI;
    h.b.play(kind, d, { in: .25, out: .3 });
    G.snd?.('vai', .8, h);
    G.after(d * .55, () => G.snd?.('vai', .8, h));
  }
  dress(dt) {
    const w = this.wear, G = this.G, h = G.hero;
    if (!w) return;
    w.t += dt;
    const u = w.t / w.d;
    if (this.turn != null) {
      const a = ((this.turn - h.yaw + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;
      h.yaw += a * (1 - exp(-dt * 9));
      if (abs(a) < .02) this.turn = null;
    }
    if (w.kind === 'shirt' && u > .16 && u < .86) {
      h.pal[1] = [.84, .84, .83, 0]; // the vest underneath
      w.bare = 1;
    }
    if (!w.done && u > (w.kind === 'shirt' ? .86 : .48)) {
      w.done = 1;
      w.set();
    }
    if (u >= 1 || h.st !== 'foot' || h.b.act?.name !== w.kind) {
      if (!w.done) w.set();
      this.wear = null;
      this.lock = 0;
      this.turn = null;
      G.after(1.6, () => {
        if (this.wear || this.ck == null) return;
        h.ck = this.ck;
        this.ck = null;
      });
    }
  }
  // ---- things at home
  home(o) {
    const G = this.G, h = G.hero, r = G.rooms.in, id = o.id;
    if (id === 'tulanh') {
      if (this.food) return;
      this.want.tulanh = 1;
      G.snd?.('lach', .8, h);
      h.b.play('give', 1.5, { in: .2 });
      this.lock = 1.4;
      G.after(1.3, () => {
        G.snd?.('lach', .6, h);
        this.want.tulanh = 0;
        this.take('com');
      });
    } else if (id === 'bon') {
      this.tap = 3.2;
      this.lock = 3;
      G.snd?.('nuoc', .8, h);
      h.b.play('wash', 3, { in: .3, out: .35 });
      G.after(3, () => {
        h.st1 = 100;
        G.ui.toast('Rửa mặt xong mát rượi, hết mệt', 2200);
      });
    } else if (id === 'bep') {
      if (this.cook > 0) return;
      this.cook = 5;
      this.lock = 5;
      G.snd?.('lach', .8, h);
      h.b.play('stir', 5, { in: .3, out: .3 });
      for (let i = 0; i < 4; i++) G.after(.3 + i * 1.15, () => G.snd?.('xeo', .7, h));
      G.after(5.05, () => this.take('mi'));
    } else if (id === 'bantho') {
      this.lock = 3.4;
      h.b.play('bow', 3.4, { in: .35, out: .4 });
      G.after(.9, () => {
        this.inc = 240;
        G.ui.toast('Thắp nén nhang cho ông bà. Nhà thơm mùi trầm', 3000);
      });
    } else if (id === 'quat') {
      this.fan ^= 1;
      h.b.play('give', .6, { in: .1 });
      G.snd?.('lach', .7, h);
    } else if (id === 'sofa' || id === 'ghean') {
      const [u, v, a, y] = id === 'sofa' ? [.02, h && o.v2 || -5.95, -PI / 2, .40] : [2.0, -2.28, PI, .33], p = r.P(u, v);
      G.loose.sit = { back: [h.x, h.y, h.z], y, t: 0 };
      h.b.fade(.45);
      h.st = 'sit';
      h.v = 0;
      h.x = p[0];
      h.z = p[1];
      h.yaw = r.yaw + a;
      h.cy = h.yaw + .5;
    }
  }
  // ---- food sellers on the pavement
  stall(x, z, r = 2.6) {
    let b = null, m = r;
    this.G.loose.each(x, z, r, (t, i, I, dx, dz) => {
      const d = hypot(dx, dz);
      if (SELL[I[i]] && d < m) {
        m = d;
        b = { sell: SELL[I[i]], x: I[i + 1], y: I[i + 2], z: I[i + 3] };
      }
    });
    return b;
  }
  buy(s, m) {
    const G = this.G, h = G.hero, [id, name, cost] = s.sell;
    if (this.food) return true;
    if (G.quest.s.money < cost) {
      G.ui.toast(`Không đủ tiền mua ${name}`, 2200);
      return true;
    }
    if (!m) m = G.town.near(s.x, s.z, 2.4, h, o => o.job === 'vendor');
    h.yaw = atan2((m || s).x - h.x, (m || s).z - h.z);
    h.v = 0;
    G.quest.s.money -= cost;
    G.quest.save();
    G.snd?.('money', .8);
    const t = this.pay(cost);
    if (m) {
      m.talk = 2.6;
      m.b.play('give', 1.2);
      G.town.say(m, pick(['Của anh đây, ăn ngon nghen!', 'Cảm ơn nghen, bữa sau ghé nữa.', 'Dạ em gửi anh.', 'Mở hàng lấy hên nè!']), 2.6);
    }
    G.after(t + .05, () => this.take(id));
    return true;
  }
  jet(o) {
    const G = this.G, h = G.hero;
    const j = this.jets.find(q => hypot(q.x - o.x, q.z - o.z) < .4);
    if (j) {
      j.t = 0;
      return;
    }
    h.b.play('pick', .8, { in: .15 });
    G.after(.4, () => {
      this.jets.push({ x: o.x, y: o.y, z: o.z, a: atan2(o.x - h.x, o.z - h.z), t: 14, n: 0 });
      G.snd?.('sat', .8, h);
      G.town.panic?.(o.x, o.z, 5);
    });
  }
  step(dt) {
    this.lock = max(0, this.lock - dt);
    this.chew(dt);
    this.dress(dt);
    const K = this.cash;
    if (K) {
      const t = K.t;
      K.t += dt;
      if (t < 1.05 && K.t >= 1.05 && K.back.length && this.G.hero.st !== 'ride') this.G.hero.b.play('give', .85, { in: .12 });
      if (K.t > K.d) this.cash = null;
    }
    const G = this.G, h = G.hero, near = !G.mall.on && hypot(h.x - NHA.at[0], h.z - NHA.at[1]) < 32;
    for (const k in this.open) this.open[k] += (this.want[k] - this.open[k]) * (1 - exp(-dt * 5));
    // the wardrobe shuts once he is done and has walked off
    if (this.want.tudo && !G.ui.open && !this.wear && (this.shut = (this.shut || 0) + dt) > 2.2) this.want.tudo = 0;
    if (G.ui.open || this.wear) this.shut = 0;
    this.fs = (this.fs || 0) + ((this.fan ? 7.5 : 0) - (this.fs || 0)) * (1 - exp(-dt * .9));
    this.fa = (this.fa + this.fs * dt) % (PI * 2);
    this.tap = max(0, this.tap - dt);
    this.cook = max(0, this.cook - dt);
    this.inc = max(0, this.inc - dt);
    this.pt -= dt;
    const tick = this.pt < 0;
    if (tick) this.pt = .11;
    if (near && tick) {
      if (this.cook) {
        const p = NHA.P(3.7, -5.75);
        G.fx.add(p[0] + rr(-.05, .05), Y0 + 1.06, p[1] + rr(-.05, .05), { vy: .55, d: 1.3, s0: .05, s1: .24, c: [.95, .95, .95], a: .22, k: .5 });
      }
      if (this.inc && random() < .5) {
        const p = NHA.P(4.05, -9.9);
        G.fx.add(p[0], Y0 + 1.86, p[1], { vx: rr(-.03, .03), vz: rr(-.03, .03), vy: .22, d: 2.4, s0: .010, s1: .09, c: [.86, .87, .90], a: .26, k: .2 });
      }
      if (this.tap) {
        const p = NHA.P(4.02, -7.1);
        G.fx.add(p[0], Y0 + .92, p[1], { vx: rr(-.5, .5), vz: rr(-.5, .5), vy: rr(.3, .9), g: 9, d: .3, s0: .012, s1: .01, c: [.9, .96, 1], a: .8, k: .4 });
      }
    }
    for (const j of this.jets) {
      j.t -= dt;
      if ((j.n -= dt) < 0) {
        j.n = 1.1;
        G.snd?.('nuoc', 1, j);
      }
      if (!G.fx.near(j.x, j.z, 70)) continue;
      const k = min(1, j.t / 2), c = sin(j.a), s = cos(j.a);
      for (let i = 0; i < 3; i++) {
        const v = rr(6, 7.4) * k + .6;
        G.fx.add(j.x + c * .16, j.y + .55, j.z + s * .16, { vx: c * v + rr(-.4, .4), vz: s * v + rr(-.4, .4), vy: rr(2.0, 3.2) * k, g: 9.8, d: rr(.75, .95), s0: .045, s1: .16, c: [.90, .95, 1], a: .55, k: .25 });
      }
      if (tick) G.fx.add(j.x + c * 5 * k, j.y + .06, j.z + s * 5 * k, { vx: c + rr(-1, 1), vz: s + rr(-1, 1), vy: .5, d: .8, s0: .2, s1: .7, c: [.90, .95, .98], a: .25, k: 1 });
    }
    this.jets = this.jets.filter(j => j.t > 0);
  }
  // ---- pictures
  one(A, id, k, x, y, z, M, c) {
    const at = A.put(gear(A, id, k, c), x, y, z, id.startsWith('cua') ? 14 : 1.2); // doors are drawn from the middle of the room
    if (at < 0) return;
    A.D.set(M, at);
    A.D.set([1, 1, 1, 0], at + 78 * 4);
    A.D.set([1, 1, 1, 1], at + 79 * 4);
  }
  // called by the hero right after his own row was filled. at = his row
  // the notes are flat pictures, see money.js
  onBody(A, at, h, ox, oy, oz) {
    const D = A.D, x = h.x + ox, y = h.y + oy, z = h.z + oz, g = this.G.quest.s.gear || {}, W = this.wear, u = W ? W.t / W.d : 0, helmet = h.ride?.K.type === 'bike' && h.st === 'ride';
    const bone = (b, id, c, w = 1) => { // w: made narrower, his face is slim
      const M = D.slice(at + b * 12, at + b * 12 + 12);
      if (w < 1) for (const i of [0, 4, 8]) M[i] *= w;
      this.one(A, id, 0, x, y, z, M, c);
    };
    if (!h.inCab) {
      const col = id => SHOP.find(o => o.id === id)?.show;
      if (g.dau && !helmet && h.st !== 'swim') bone(B.HED, g.dau === 'nonla' ? 'nonla' : 'nonket', g.dau === 'nonla' ? null : col(g.dau), .97);
      if (g.mat) bone(B.HED, 'kinh', null, .91);
      if (g.lung && !(h.ride?.K.type === 'car')) bone(B.CHE, 'balo', col(g.lung));
    }
    if (W?.kind === 'shirt') {
      const off = u < .46, s = off ? ss(.10, .36, u) : 1 - ss(.56, .86, u);
      if (off ? u > .10 && u < .42 : u < .87) {
        const M = h.M, k = 1 - .35 * s, b = h.b.bone(B.CHE), dy = .80 * s + 1.2 * (1 - k), O = [1 - .25 * s, 0, 0, b[0], 0, k, 0, dy, 0, 0, 1 - .15 * s, b[2] + .012];
        this.one(A, 'ao', 0, x, y, z, mm(M, O), off ? W.old : W.now);
      }
    }
    const K = this.cash;
    if (K && h.b.last && K.t > .12) { // a fan of notes between the fingers
      const L = K.t < .62 ? K.given : K.t > 1.15 ? K.back : [], p = h.b.bone(B.PRP), V = [];
      for (const [v, k] of L) for (let i = 0; i < min(k, 3) && V.length < 6; i++) V.push(v);
      V.forEach((v, i) => {
        const a = (i - (V.length - 1) / 2) * .24 + .5, k = 1.25, c = cos(a) * k, s = sin(a) * k; // a shade larger than life, or nobody sees it
        this.one(A, 'tien', NOTES.indexOf(v), x, y, z, mm(h.M, [c, -s, 0, p[0] + .02, s * .92, c * .92, -.39, p[1] + .025, s * .39, c * .39, .92, p[2] + .075 + i * .0015]));
      });
    }
    const e = this.food;
    if (!e || !h.b.act || !h.b.last) return;
    const q = bite(h.b.act), M = h.M, left = e.f.a === 'bowl';
    const hold = (i, id, k, tx, tz, up = 0) => {
      const p = h.b.bone(i), c = cos(tx), s = sin(tx), C = cos(tz), S = sin(tz);
      // turned by tz about z, then by tx about x
      this.one(A, id, k, x, y, z, mm(M, [C, -S, 0, p[0], c * S, c * C, -s, p[1] + up, s * S, s * C, c, p[2]]));
    };
    if (left) {
      const p = h.b.bone(B.HAL), c = q.k * .5;
      this.one(A, e.id, e.k, x, y, z, mm(M, [1, 0, 0, p[0] - .055, 0, cos(-c), -sin(-c), p[1] + .058, 0, sin(-c), cos(-c), p[2] + .045]));
      // chopsticks point from the fingers to the bowl, then to the mouth
      const f = h.b.bone(B.FIR), H = h.b.bone(B.HED), k = q.k, T = [0, 1, 2].map(i => [p[0] - .055, p[1] + .10, p[2] + .045][i] * (1 - k) + [H[0], H[1] - .035, H[2] + .10][i] * k);
      let v = T.map((a, i) => a - f[i]), l = hypot(...v) || 1;
      v = v.map(a => a / l);
      const a = [v[1], -v[0], 0], n = hypot(...a) || 1, U = a.map(b => b / n), Z = [U[1] * v[2] - U[2] * v[1], U[2] * v[0] - U[0] * v[2], U[0] * v[1] - U[1] * v[0]], o = l - .13;
      this.one(A, 'dua', 0, x, y, z, mm(M, [U[0], v[0], Z[0], f[0] + v[0] * o, U[1], v[1], Z[1], f[1] + v[1] * o, U[2], v[2], Z[2], f[2] + v[2] * o]));
    } else if (!e.gone) hold(B.PRP, e.id, e.k, e.f.a === 'eat' ? -.5 - .45 * q.k : e.f.a === 'sip' ? -.1 - 1.15 * q.k : -.1 - .16 * q.k, -.18, .015);
  }
  draw(A) {
    const G = this.G;
    if (G.mall.on) return;
    const c = G.V.pos;
    if (hypot(c[0] - NHA.at[0], c[2] - NHA.at[1]) < 34) {
      const [p, M] = rm(NHA, 0, 0, 0), t = this.open;
      this.one(A, 'cua-tulanh', 0, ...p, mm(M, about([3.65, 0, -8.645], [0, 1, 0], -1.75 * t.tulanh)));
      this.one(A, 'cua-tudo-0', 0, ...p, mm(M, about([-1.45, 0, -11.27], [0, 1, 0], -1.7 * t.tudo)));
      this.one(A, 'cua-tudo-1', 0, ...p, mm(M, about([.55, 0, -11.27], [0, 1, 0], 1.7 * t.tudo)));
      const f = rm(NHA, -1.4, NHA.h - .37, -6, this.fa);
      this.one(A, 'quat', 0, ...f[0], f[1]);
      const n = rm(NHA, 3.715, .93, -5.75);
      this.one(A, 'noi', 0, ...n[0], n[1]);
      if (this.cook) {
        this.one(A, 'lua', 0, n[0][0], n[0][1] - .035, n[0][2], n[1]);
        A.lamp(n[0][0], n[0][1], n[0][2], .25, .4, 1, .3);
      }
      if (this.tap) {
        const w = rm(NHA, 4.035, 1.115, -7.1);
        this.one(A, 'nuoc', 0, ...w[0], w[1]);
      }
      if (this.inc) {
        const w = rm(NHA, 4.055, 1.69, -9.9);
        this.one(A, 'nhang', 0, ...w[0], w[1]);
      }
    }
  }
}
