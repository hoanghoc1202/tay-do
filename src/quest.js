// The game itself: missions, money, levels, things to buy, things to find, and saving.
import { START, vnd, to, strip } from './money.js';
import { ROOMS } from './rooms.js';
import { CAST, MISSIONS, LOTUS, COINS, SHOP, TALK, FARE, SECRETS, FOUND } from './story.js';
import { SAY } from './say.js';
import { SPOTS } from './spots.js';
import { M } from './models.js';
import { waterAt } from './drive.js';
import { route, smooth, nearRoad } from './route.js';
import { clamp, lerp } from './util.js';
import { GARA } from './heist.js';
import { cleanName, validName, playerText } from './profile.js';
const { sin, cos, abs, min, max, hypot, atan2, PI, exp, random, round, floor } = Math,
  $ = s => document.querySelector(s),
  pick = a => a[random() * a.length | 0],
  rr = (a, b) => a + random() * (b - a),
  wrap = a => {
    a = (a + PI) % (2 * PI);
    return a < 0 ? a + PI : a - PI;
  };
const within = (h, [a, b]) => a < b ? h >= a && h < b : h >= a || h < b,
  FRESH = () => ({
    v: 2, // 2: money counted in đồng
    playerName: '',
    money: START,
    xp: 0,
    lv: 1,
    done: {},
    lotus: [],
    coins: [],
    shots: [],
    fish: 0,
    secrets: [],
    seen: [],
    own: ['xecu'],
    wear: 'aopolo',
    leg: 'tayden',
    closet: ['aopolo', 'tayden', 'aokem', 'jeanxanh'],
    dang: 1,
    up: { run: 1, swim: 1, hit: 1, pick: 1 },
    kept: [],
    tune: {},
    book: 0,
    jobs: 0
  });
export class Quest {
  constructor(G) {
    this.G = G;
    const s = G.store.get('save', null);
    this.had = !!s;
    this.s = { ...FRESH(), ...(s || {}) };
    if (s && !s.dang) { // older saves: the new outfit joins the closet, and replaces the first clothes if they were never changed
      for (const id of ['aopolo', 'tayden']) if (!this.s.closet.includes(id)) this.s.closet = [...this.s.closet, id];
      if (this.s.wear === 'aokem' && this.s.leg === 'jeanxanh') [this.s.wear, this.s.leg] = ['aopolo', 'tayden'];
      this.s.dang = 1;
    }
    if (s && !(s.v >= 2)) { // older saves counted coins: a thousand đồng each, topped up to the new purse
      this.s.v = 2;
      this.s.money = max(START, (+s.money || 0) * 1000);
      delete this.s.orders;
    }
    const name = cleanName(this.s.playerName);
    this.s.playerName = validName(name) ? name : '';
    this.s.up = { run: 1, swim: 1, hit: 1, pick: 1, ...this.s.up };
    if (!this.s.own.includes('xecu')) this.s.own = ['xecu', ...this.s.own];
    if (!this.s.closet.includes('jeanxanh')) this.s.closet = [...this.s.closet, 'jeanxanh'];
    this.who = {};
    this.cur = null;
    this.fx = [];
    this.lamps = [];
    this.cabT = 25;
    this.t = 0;
    this.inst = [];
    this.shown = this.s.money;
    this.apply();
    G.beaten = m => this.beaten(m);
    G.faint = () => this.faint();
    G.talk = () => this.talk();
    G.rode = r => {
      if (r.K.tank) {
        G.ui.toast('Xe tăng: W để chạy, S để phanh và lùi, A/D để rẽ, F xuống xe.', 4800);
        return;
      }
      if (r.kind && !this.s['r' + r.K.type]) {
        this.s['r' + r.K.type] = 1;
        G.ui.toast(r.K.type === 'boat' ? (r.kind === 'sampan' ? 'W để chèo, A D để bẻ lái, F để rời xuồng' : 'W để rồ ga, A D để bẻ lái, F để rời ghe') : 'W để chạy, S để thắng, Shift để bung nitro, phím cách vừa thắng vừa bẻ lái là drift, F xuống xe', 5200);
      }
    };
    this.wire();
    this.bars(1);
  }
  save() {
    if (this.G.online?.active) return;
    const h = this.G.hero;
    if (h.st === 'foot' && !h.air && this.G.P.mode === 'walk' && !this.G.intro)
      this.s.pos = this.G.mall?.on ? this.G.mall.out() : [+h.x.toFixed(1), +h.z.toFixed(1), +h.yaw.toFixed(2), +h.y.toFixed(1)];
    this.s.hour = +(this.G.V.hour % 24).toFixed(2);
    this.G.store.set('save', this.s);
  }
  // rev counter with a needle, gear and speed, drawn once and then only turned
  dial(v, gear) {
    const E = $('#dial'), b = document.body.classList;
    if (E.hidden === !!v) {
      E.hidden = !v;
      b.toggle('dial', !!v && !b.contains('touch'));
    }
    if (!v) return;
    const A = t => (130 + t * 215) * PI / 180, P = (r, t) => `${(100 + cos(A(t)) * r).toFixed(1)} ${(100 + sin(A(t)) * r).toFixed(1)}`;
    if (!E.firstChild) {
      const arc = (r, a, z) => `M${P(r, a)}A${r} ${r} 0 ${(z - a) * 215 > 180 ? 1 : 0} 1 ${P(r, z)}`;
      let s = `<path class="a" d="${arc(90, 0, 1)}"/><path class="r" d="${arc(87, .86, 1)}"/>`;
      for (let i = 0; i <= 16; i++) {
        const t = i / 16, [x, y] = P(74, t).split(' ');
        s += `<path class="t" d="M${P(90, t)}L${P(i % 2 ? 85 : 80, t)}"/>` + (i % 2 ? '' : `<text class="n" x="${x}" y="${+y + 4}">${i / 2}</text>`);
      }
      E.innerHTML = `<svg viewBox="0 0 200 200">${s}<g class="p"><path d="M122 100L178 100"/></g><circle class="g" cx="100" cy="100" r="21"/><text class="gt" x="100" y="107.5"></text><text class="k" x="188" y="164"></text><text class="u" x="188" y="180">KM/H</text></svg>`;
      this.dq = { p: E.querySelector('.p'), g: E.querySelector('.gt'), k: E.querySelector('.k'), r: 0 };
    }
    const q = this.dq, k = String(round(abs(v.v) * 3.6)).padStart(3, '0');
    q.r += (clamp(v.rpm || .12, .08, 1.02) - q.r) * .28;
    q.p.style.transform = `rotate(${(130 + q.r * 215).toFixed(1)}deg)`;
    if (q.g.textContent !== gear) q.g.textContent = gear;
    if (q.k.textContent !== k) q.k.textContent = k;
    E.classList.toggle('hot', q.r > .9);
  }
  reset() {
    this.s = { ...FRESH(), playerName: this.s.playerName };
    this.shown = this.s.money;
    this.cur = null;
    this.apply();
    if (!this.G.online?.active) this.G.store.set('save', this.s);
  }
  get name() { return this.s.playerName || 'Học'; }
  text(t) { return playerText(t, this.name); }
  apply() {
    const h = this.G.hero, w = SHOP.find(o => o.id === this.s.wear);
    if (w) h.pal[1] = w.wear;
    h.pal[2] = SHOP.find(o => o.id === this.s.leg)?.leg || [1, 1, 1];
    h.up = this.s.up;
    h.max = 100 + (this.s.lv - 1) * 10;
    h.hp = min(h.hp, h.max);
  }
  need() { return 80 + this.s.lv * 70; }
  gain(money, xp, why) {
    const s = this.s;
    s.money = max(0, s.money + money);
    s.xp += xp;
    let up = 0;
    while (s.xp >= this.need()) {
      s.xp -= this.need();
      s.lv++;
      up = 1;
    }
    if (money > 0) this.G.snd?.('money');
    if (up) {
      this.apply();
      this.G.hero.hp = this.G.hero.max;
      this.G.after(1.2, () => {
        this.banner('Lên cấp ' + s.lv, 'Thêm máu, khỏe hơn trước');
        this.G.snd?.('tim');
      });
    }
    if (why) this.G.ui.toast(why + (money ? `  +${vnd(money)}` : ''), 3400);
    this.save();
    this.bars(1);
  }
  get mood() {
    const c = this.cur;
    if (this.G.cops?.stars > 1) return 'doc-song';
    if (c && /ruong|trong|den/.test(c.m.id) && c.i > 0) return 'nuoc-rong';
    if (c?.s?.race || c?.s?.ring) return 'doc-song';
    return this.eerie ? 'nuoc-rong' : null;
  }
  // ---- finding a free spot on foot near a point
  spot(x, z, y = .3) {
    const W = this.G.W;
    for (let r = 0; r < 14; r += .7)
      for (let i = 0; i < (r ? 12 : 1); i++) {
        const a = i * PI / 6 + r, px = x + cos(a) * r, pz = z + sin(a) * r, h = W.floor(px, pz, y);
        if (h != null && h < 1.2 && !W.hit(px, pz, .4, h) && !W.prop(px, pz, .4)) return [px, h, pz];
      }
    return [x, 0, z];
  }
  // can somebody walk from here out to a street? (yards closed in by houses are no good)
  clearWay(x, z) {
    const W = this.G.W, C = this.G.city, S = .5, seen = new Set(['0,0']), q = [[0, 0, W.floor(x, z, .3) ?? 0]];
    for (let i = 0; i < q.length && i < 2600; i++) {
      const [a, b, y] = q[i], px = x + a * S, pz = z + b * S;
      if (i % 6 === 0) {
        const n = nearRoad(C, px, pz);
        if (n && n.d < n.e.hw - .3) return true;
      }
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = (a + u) + ',' + (b + v);
        if (seen.has(k)) continue;
        seen.add(k);
        const nx = px + u * S, nz = pz + v * S, h = W.floor(nx, nz, y);
        if (h == null || abs(h - y) > .6 || W.hit(nx, nz, .28, h) || W.prop(nx, nz, .26)) continue;
        q.push([a + u, b + v, h]);
      }
    }
    return q.length >= 2600;
  }
  // a spot for somebody to wait that can always be reached: near the point, or else on the nearest pavement
  meetAt(x, z) {
    const p = this.spot(x, z);
    if (this.clearWay(p[0], p[2])) return p;
    const n = nearRoad(this.G.city, x, z), W = this.G.W;
    if (!n) return p;
    const s0 = (x - n.x) * -n.uz + (z - n.z) * n.ux > 0 ? 1 : -1;
    for (const q of [0, 2.5, -2.5, 5, -5, 8, -8, 12, -12])
      for (const s of [s0, -s0])
        for (const o of [n.e.hw + 1.4, n.e.hw + .8, n.e.hw - .5]) {
          const px = n.x + n.ux * q - n.uz * o * s, pz = n.z + n.uz * q + n.ux * o * s, h = W.floor(px, pz, .3);
          if (h != null && h < 1.2 && !W.hit(px, pz, .4, h) && !W.prop(px, pz, .4) && this.clearWay(px, pz)) return [px, h, pz];
        }
    return [n.x, W.floor(n.x, n.z, .3) ?? 0, n.z];
  }
  man(kind, x, z, yaw, o = {}) {
    const T = this.G.town, m = T.make(kind, x, z, yaw);
    m.keep = 1;
    m.st = 'stay';
    m.y = this.G.W.floor(x, z, .3) ?? 0;
    m.yaw0 = yaw;
    for (const k in o.P || {}) m.P[k] = o.P[k];
    if (o.mask != null) m.mask = o.mask;
    if (o.idle) m.b.play(o.idle, 9, { loop: 1, in: .4 });
    return m;
  }
  cast() {
    const E = this.G.town.eye;
    for (const k in CAST) {
      const c = CAST[k], d = hypot(c.at[0] - E[0], c.at[1] - E[2]), m = this.who[k];
      if (this.away?.[k]) {
        if (m) {
          m.dead = 1;
          this.who[k] = null;
        }
        continue;
      }
      if (m && (m.dead || d > 140)) {
        m.dead = 1;
        this.who[k] = null;
      } else if (!m && d < 95 && this.G.W.T.get(this.G.city.tileOf(...c.at))?.[0]) {
        const p = this.spot(...c.at),
          n = this.who[k] = this.man(c.kind, p[0], p[2], atan2(c.look[0] - p[0], c.look[1] - p[2]), c);
        n.cast = k;
        n.y = p[1];
        c.p = p;
      }
    }
  }
  open(k) {
    return MISSIONS.find(m => m.by === k && !this.s.done[m.id] && (m.need || []).every(n => this.s.done[n]));
  }
  // ---- talking
  dialog(L, then) {
    const G = this.G;
    if (!L?.length) return then?.();
    this.dl = { L, i: -1, then };
    G.busy = true;
    document.exitPointerLock?.();
    $('#say').hidden = false;
    document.body.classList.add('talking');
    this.more();
  }
  more() {
    const D = this.dl, G = this.G;
    if (!D) return;
    if (++D.i >= D.L.length) {
      this.dl = null;
      $('#say').hidden = true;
      document.body.classList.remove('talking');
      G.busy = false;
      G.sound?.hush();
      this.sayer = null;
      D.then?.();
      return;
    }
    const [w, line] = D.L[D.i], t = this.text(line), c = CAST[w], h = G.hero, m = w === 'H' ? null : w === 'K1' ? this.foes?.[0] : this.who[w];
    const near = w === 'H' || w === 'K1' || !!(m && hypot(m.x - h.x, m.z - h.z) < 14) || this.cur?.pal?.cast === w;
    $('#say b').textContent = w === 'H' ? this.name : w === 'K1' ? 'Tên cầm đầu' : c.name + (near ? '' : ' (gọi điện)');
    $('#say b').className = w === 'H' ? 'me' : '';
    $('#say p').textContent = t;
    $('#say i').textContent = D.i < D.L.length - 1 ? 'Bấm E để nghe tiếp' : 'Bấm E để đóng';
    D.t = 0;
    D.len = 1.2 + t.length * .055;
    this.sayer = m;
    if (m && near && !m.ride) {
      m.talk = 60;
      if (h.st === 'foot') h.yaw += wrap(atan2(m.x - h.x, m.z - h.z) - h.yaw);
      m.b.play('talk', 4, { loop: 1, in: .3 });
    } else if (w === 'H') h.b.act == null && h.st === 'foot' && h.b.play('talk', 3, { in: .3 });
    for (const k in this.who)
      if (this.who[k] && this.who[k] !== m && this.who[k].b.act?.name === 'talk') this.who[k].b.act = null;
    G.sound?.speak(t).then(d => { if (d && this.dl === D) D.len = d + .5; });
  }
  talk() { // the E key
    const G = this.G, h = G.hero;
    if (this.dl) {
      if (this.dl.t > .25) this.more();
      return;
    }
    if (G.busy || G.ui.open || G.P.mode !== 'walk') return;
    if (h.st === 'ride') {
      const r = h.ride;
      if (r.K.type !== 'boat') {
        if ((r.hornT || 0) < G.clock) {
          r.hornT = G.clock + .45;
          G.snd?.(r.K.type === 'car' ? 'horncar' : 'hornbike', .9, r);
          for (const m of G.town.men)
            if (!m.ride && !m.cast && m.st === 'walk' && !m.dodge && hypot(m.x - r.x, m.z - r.z) < 9) {
              const w = (m.x - r.x) * cos(r.yaw) - (m.z - r.z) * sin(r.yaw);
              if (abs(w) < 2) {
                m.dodge = 1.5;
                const k = (Math.sign(w) || 1) * 3;
                m.px = cos(r.yaw) * k;
                m.pz = -sin(r.yaw) * k;
              }
            }
        }
      }
      return;
    }
    if (G.hands.lock > 0) return;
    if (h.st === 'sit') return void G.loose.use();
    if (h.st !== 'foot') return;
    if (this.rod) return this.pull();
    if (G.loose.hold && G.loose.use()) return;
    const c = this.nearCast();
    if (c) return this.meet(c);
    if (this.facing()) return this.cast2();
    const m = G.town.near(h.x, h.z, 2.4, h, o => o.st !== 'flee' && o.st !== 'fight' && !o.foe && !o.cop);
    if (!m) {
      const p = G.pets.near(h.x, h.z);
      if (p) {
        if (p.cat) {
          G.snd?.('meow', .8, p);
          G.ui.toast('Con mèo liếc bạn một cái rồi thôi', 1800);
        } else {
          p.pal = 1;
          p.go = 0;
          p.t = 3;
          G.snd?.('dog', .6, p);
          h.b.play('pick', 1.6, { in: .3 });
          G.ui.toast('Con chó vẫy đuôi, đi theo bạn luôn', 2200);
        }
        return;
      }
      if (G.loose.use()) return;
      if (this.shore()) this.cast2();
      return;
    }
    if (m.job === 'vendor') {
      const w = G.hands.stall(m.x, m.z) || G.hands.stall(h.x, h.z);
      if (w) return void G.hands.buy(w, m);
    }
    m.talk = 3.4;
    m.yaw0 ??= m.yaw;
    h.yaw += wrap(atan2(m.x - h.x, m.z - h.z) - h.yaw);
    h.b.play('talk', 1.4, { in: .2 });
    const L = m.name === 'tay' ? SAY.tay : random() < .22 && !m.kid ? SAY.rumor : m.job === 'vendor' ? SAY.vendor : m.st === 'sit' ? SAY.sit : SAY.hi;
    G.town.say(m, this.text(pick(L)), L === SAY.rumor ? 5 : 3.2);
    if (L === SAY.rumor) this.s.book |= 2;
    if (m.job === 'vendor')
      G.after(1.1, () => {
        if (!G.ui.open && !this.dl && hypot(m.x - h.x, m.z - h.z) < 3.5) G.ui.panel('shop');
      });
  }
  // ---- fishing from the bank
  shore() {
    const h = this.G.hero, W = this.G.W;
    if (h.st !== 'foot' || h.air || h.y < -.9) return null;
    let b = null, bd = 9, near = 0;
    for (let i = 0; i < 12; i++) {
      const a = i * PI / 6;
      for (const r of [1.2, 2, 2.8, 3.6, 4.6, 6, 7.5, 9])
        if (r < bd && W.wet(h.x + sin(a) * r, h.z + cos(a) * r) && W.wet(h.x + sin(a) * (r + 2), h.z + cos(a) * (r + 2))) {
          bd = r;
          b = a;
        }
    }
    return b;
  }
  facing() {
    const h = this.G.hero, a = h.v < .3 ? this.shore() : null;
    return a != null && abs(wrap(a - h.yaw)) < .8;
  }
  cast2() {
    const G = this.G, h = G.hero, a = this.shore();
    if (a == null) return;
    h.v = 0;
    h.yaw = a;
    this.rod = { a, t: rr(3, 9), on: 0, x: h.x, z: h.z };
    h.b.play('sell', 60, { loop: 1, in: .3 });
    G.snd?.('swing', .7);
    G.after(.7, () => G.snd?.('stroke', .4));
    G.ui.toast('Thả câu rồi. Phao chìm thì bấm E liền tay!', 3000);
  }
  pull() {
    const G = this.G, h = G.hero, r = this.rod;
    this.rod = null;
    h.b.act = null;
    G.snd?.('swing', .8);
    if (!r.on) {
      G.ui.toast('Thu cần rồi', 1200);
      return;
    }
    G.snd?.('splash', .5);
    const q = random(),
      n = G.V.hour % 24,
      night = n > 18.5 || n < 5,
      F = q < .06 ? ['cái chai có tờ giấy: "Ai lượm được, chúc may mắn"', 50000, 40] : q < .14 ? ['chiếc dép lào, chắc rớt ở chợ đêm', 2000, 5] : q < .40 ? ['con cá rô', 25000, 12] : q < .62 ? ['con cá lóc', 50000, 18] : q < .82 ? ['con cá tra bự', 90000, 22] : q < (night ? .93 : .96) ? ['con tôm càng xanh', 150000, 30] : ['con cá bông lau, hiếm lắm', 400000, 50];
    this.s.fish++;
    this.gain(F[1], F[2], 'Câu được ' + F[0] + '!');
  }
  fishing(dt) {
    const r = this.rod, G = this.G, h = G.hero;
    if (!r) return;
    if (h.st !== 'foot' || hypot(h.x - r.x, h.z - r.z) > .5 || h.v > 1 || G.P.mode !== 'walk') {
      this.rod = null;
      h.b.act = null;
      return;
    }
    h.yaw = r.a;
    r.t -= dt;
    if (!r.on && r.t < 0) {
      r.on = 1;
      r.t = 1.5;
      G.snd?.('stroke', 1.2);
    } else if (r.on && r.t < 0) {
      r.on = 0;
      r.t = rr(3, 8);
      G.ui.toast('Hụt rồi, chờ con khác', 1400);
    }
  }
  nearCast() {
    const h = this.G.hero;
    let b = null, d = 3;
    for (const k in this.who) {
      const m = this.who[k];
      if (!m) continue;
      const q = hypot(m.x - h.x, m.z - h.z);
      if (q < d && abs(m.y - h.y) < 1.5) {
        d = q;
        b = k;
      }
    }
    return b;
  }
  meet(k) {
    const c = this.cur, m = this.open(k);
    if (c) {
      if (c.s?.back === k) {
        this.G.hero.v = 0;
        return this.dialog(c.m.end, () => this.finish());
      }
      this.line(k, c.m.by === k ? 'Xong việc rồi ghé lại nghen!' : null);
      return;
    }
    if (m) {
      if (m.lotus && this.s.lotus.length < m.lotus) {
        this.line(k, `Mình mới có ${this.s.lotus.length} bông sen, còn thiếu ${m.lotus - this.s.lotus.length} bông nữa đó anh.`);
        this.s.book |= 1;
        this.G.ui.toast('Bấm O để coi câu đố trong cuốn sổ', 4200);
        return;
      }
      this.dialog(m.ask, () => this.start(m));
      return;
    }
    if (k === 'T' && this.s.done.banh) {
      this.line(k, TALK.T[0]);
      const P = [...SPOTS.filter(s => s.at && /ben|cho$|ong|hb|cau/.test(s.id))].sort(() => random() - .5).slice(0, 3).map(s => [s.at[0], s.at[1]]);
      this.start({
        id: 'giao',
        by: 'T',
        name: 'Giao bánh cho dì Tư',
        pay: 60000,
        xp: 45,
        rep: 1,
        steps: [{ give: 'ga', at: [-8, 134], text: 'Lên xe tay ga của dì Tư' }, { drop: P, time: 210, text: 'Giao bánh cho khách' }]
      });
      return;
    }
    this.line(k);
  }
  line(k, t) {
    const m = this.who[k];
    t ||= pick(TALK[k]);
    if (m) {
      m.talk = 4;
      this.G.town.say(m, t, 4, 1);
    }
  }
  // ---- running a mission
  start(m) {
    this.cur = { m, i: -1, k: 0, t: 0 };
    this.unhail();
    this.banner(m.name, m.rep ? 'Việc làm thêm' : 'Nhiệm vụ mới', 1);
    this.G.snd?.('tim');
    this.enter(0);
  }
  drop() {
    const c = this.cur;
    if (!c) return;
    this.clear();
    this.cur = null;
    this.away = null;
    this.G.ui.toast('Đã bỏ nhiệm vụ. Muốn làm lại thì ghé người giao.', 3600);
    this.bars(1);
  }
  clear() {
    const c = this.cur;
    for (const m of c?.men || [])
      if (m && !m.cast) {
        m.keep = 0;
        if (m.ride) {
          m.ride = null;
          m.dead = 1;
        } else if (m.st !== 'fall') {
          m.st = 'stay';
          m.foe = 0;
        }
      }
    if (c?.rival) {
      c.rival.r.rider = null;
      c.rival.r.gone = 1;
      c.rival.m.dead = 1;
    }
    this.foes = null;
    if (c) {
      c.men = [];
      c.rival = null;
      c.pal = null;
    }
  }
  enter(i) {
    const c = this.cur, G = this.G, h = G.hero;
    if (!c) return;
    this.clear();
    const s = c.s = c.m.steps[i];
    c.i = i;
    c.k = 0;
    c.wait = 0;
    c.left = s?.time || 0;
    c.men = [];
    c.orb = null;
    c.on = 0;
    c.ready = true;
    if (!s) {
      if (c.m.end) this.dialog(c.m.end, () => this.finish()); else this.finish();
      return;
    }
    if (s.night) {
      const n = G.V.hour % 24, ok = n > 18.6 || n < 4.5;
      if (ok && c.m.id !== 'trong') return this.enter(i + 1);
      c.ready = false;
      this.fade('Tối hôm đó', () => {
        G.V.hour = c.m.id === 'den' ? 19.2 : 22.6;
        this.enter(i + 1);
      });
      return;
    }
    if (s.say) {
      this.dialog(s.say, () => this.enter(i + 1));
      return;
    }
    if (s.give) {
      const p = this.kerb(...s.at),
        r = s.give === 'taxi' ? G.town.add('taxi', p[0], p[1], p[2], [.02, .30, .16]) : G.town.rides.find(o => o.kind === s.give && !o.rider && !o.ai && !o.gone && hypot(o.x - p[0], o.z - p[1]) < 12) || G.town.add(s.give, p[0], p[1], p[2], [.62, .10, .16]);
      r.keep = 1;
      c.ride = r;
    }
    if (s.fight) {
      this.foes = c.men = Array.from({ length: s.fight }, (_, n) => {
        const p = this.spot(s.at[0] + (n - 1) * 1.7, s.at[1] + (n % 2) * 1.5),
          m = this.man(n === 1 ? 'nam1' : 'nam3', p[0], p[2], atan2(h.x - p[0], h.z - p[2]), { P: { 1: [[.30, .03, .03], [.04, .04, .05], [.10, .12, .10]][n], 2: [.05, .05, .07] }, mask: n === 2 ? 4 : 0 });
        m.foe = 1;
        m.hp = 4 + n * .6;
        m.pow = 5;
        m.st = 'fight';
        m.t = 999;
        m.cd = 1 + n * .8;
        return m;
      });
    }
    if (s.race) this.grid();
    if (s.follow) {
      let P = [];
      for (let n = 1; n < s.follow.length; n++)
        P.push(...route(G.city, ...s.follow[n - 1], ...s.follow[n]));
      c.path = smooth(P, 0, 1);
      c.at = 0;
      c.orb = c.path[0];
      c.drum = 0;
    }
    if (s.fare) {
      c.fare = s.fare;
      const f = s.fare;
      c.on = 0;
      if (f.man) { c.men = [f.man]; }
    }
    this.bars(1);
    this.way = null;
  }
  // a parking place by the kerb: [x, z, yaw]
  kerb(x, z) {
    const n = nearRoad(this.G.city, x, z);
    if (!n || n.d > 40) {
      const p = this.spot(x, z);
      return [p[0], p[2], 0];
    }
    const o = n.e.hw - .8, s = (x - n.x) * -n.uz + (z - n.z) * n.ux > 0 ? 1 : -1;
    for (const q of [0, 3, -3, 6, -6, 9]) {
      const px = n.x + n.ux * q - n.uz * o * s, pz = n.z + n.uz * q + n.ux * o * s;
      if (!this.G.W.hit(px, pz, .6, 0) && !this.G.W.prop(px, pz, .5) && !this.G.town.block(px, pz, .6, 0)) return [px, pz, atan2(n.ux * s, n.uz * s)];
    }
    return [n.x, n.z, atan2(n.ux, n.uz)];
  }
  finish() {
    const c = this.cur, m = c.m, G = this.G;
    this.clear();
    this.cur = null;
    this.away = null;
    if (!m.rep) {
      this.s.done[m.id] = 1;
      if (m.gift === 'book') {
        this.s.book |= 1;
        G.after(4.5, () => G.ui.toast('Có cuốn sổ của ngoại rồi. Bấm O để coi câu đố bảy bông sen.', 5200));
      }
      if (m.gift === 'boost') {
        this.s.up.run += .5;
        this.apply();
      }
    } else this.s.jobs++;
    this.gain(m.pay, m.xp);
    this.banner(m.name, `Xong! +${vnd(m.pay)}  ·  +${m.xp} kinh nghiệm`);
    G.snd?.('xong');
    if (m.pay >= 1000) strip(0, 0, m.pay);
    if (m.final) this.ending();
  }
  fail(t) {
    const c = this.cur;
    if (!c || !c.ready) return;
    c.ready = false;
    this.G.snd?.('rot');
    if (c.m.rep) {
      this.G.ui.toast(t, 3600);
      this.clear();
      this.cur = null;
      this.bars(1);
      return;
    }
    const i = c.i;
    this.fade(t + '. Làm lại nghen!', () => {
      if (this.cur !== c) return;
      const s = c.s;
      if (s.follow) {
        const p = this.spot(...s.follow[0]);
        this.G.hero.place(p[0] + 1, p[2], null, p[1]);
      }
      this.enter(i);
    });
  }
  next() {
    this.G.snd?.('coin');
    this.enter(this.cur.i + 1);
  }
  faint() {
    const G = this.G, h = G.hero;
    if (G.online?.active) return G.online.respawn();
    if (this.fainting) return;
    this.fainting = 1;
    G.cops.clear(1);
    const c = this.cur, i = c?.i;
    if (c) c.ready = false;
    G.busy = true;
    if (h.st === 'foot') h.knock(1, true);
    G.snd?.('rot');
    const lose = min(500000, to(this.s.money * .1));
    this.fade(lose ? `Xỉu rồi! Bà con đưa về nhà, hết ${vnd(lose)} tiền thuốc` : 'Xỉu rồi! Bà con đưa về nhà', () => {
      this.s.money -= lose;
      G.respawn();
      G.busy = false;
      this.fainting = 0;
      if (c && this.cur === c) this.enter(i);
      this.save();
      this.bars(1);
    });
  }
  // the police got you: a fine, and the vehicle stays with them unless it is yours
  caught(st) {
    const G = this.G,
      h = G.hero,
      c = this.cur,
      i = c?.i,
      fine = min(this.s.money, !h.ride ? 2500000 * st : h.ride.K.type === 'car' ? 19000000 + 3000000 * (st - 1) : 5000000 + 2000000 * (st - 1)); // about what running a red light costs since 2025
    if (c) c.ready = false;
    G.snd?.('rot');
    G.cops.safe = 6;
    this.fade(fine ? `Bị công an giữ lại! Nộp phạt ${vnd(fine)}` : 'Bị công an giữ lại! Lần này nhắc nhở thôi nghen', () => {
      this.s.money -= fine;
      const r = h.ride;
      if (r) {
        r.rider = null;
        r.on = false;
        h.ride = null;
        h.hidden = false;
        if (r !== this.mine && !r.home) r.gone = 1;
      }
      const w = h.st === 'swim' || h.y < -.6, p = w ? this.spot(72, -40) : this.spot(h.x, h.z, h.y);
      h.place(p[0], p[2], null, p[1]);
      G.cops.clear(1);
      for (const m of G.town.men) if (m.st === 'flee' && m.sp === 1.4) m.dead = 1;
      G.V.hour = (G.V.hour + 1) % 24;
      if (c && this.cur === c) this.enter(i);
      this.save();
      this.bars(1);
    });
  }
  fade(t, fn) {
    const e = $('#fade'), G = this.G;
    G.busy = true;
    e.firstChild.textContent = t;
    e.classList.add('on');
    setTimeout(() => {
      G.busy = false;
      try { fn(); } finally { setTimeout(() => e.classList.remove('on'), 450); }
    }, 1500);
  }
  banner(a, b, small) {
    const e = $('#win');
    e.classList.toggle('small', !!small);
    e.innerHTML = '<b></b><span></span>';
    e.firstChild.textContent = a;
    e.lastChild.textContent = b;
    e.classList.remove('show');
    void e.offsetWidth;
    e.classList.add('show');
    clearTimeout(this.wt);
    this.wt = setTimeout(() => e.classList.remove('show'), small ? 2600 : 4200);
  }
  beaten(m) {
    const c = this.cur;
    if (c?.s?.fight && c.men.includes(m)) {
      c.k++;
      m.keep = 0;
      m.st = 'flee';
      this.G.snd?.('coin');
      if (c.k >= c.s.fight) this.G.after(.8, () => this.cur === c && this.next());
      else this.bars(1);
    }
  }
  // the race around the centre
  grid() {
    const c = this.cur, G = this.G, h = G.hero, s = c.s, R = s.race;
    let P = [];
    c.cut = [];
    for (let n = 1; n < R.length; n++) { P.push(...route(G.city, ...R[n - 1], ...R[n], true)); }
    c.path = smooth(P, 1.9, 1.5);
    const A = c.path[2], B = c.path[8], yaw = atan2(B[0] - A[0], B[1] - A[1]);
    if (h.ride) {
      h.ride.rider = null;
      h.ride.on = false;
      h.ride.gone = !h.ride.keep;
      h.ride = null;
      h.hidden = false;
    }
    const rx = -cos(yaw), rz = sin(yaw);
    const mine = c.bike = G.town.add('so', A[0] - rx * 1.6, A[1] - rz * 1.6, yaw, [.03, .10, .30]),
      his = G.town.add('so', A[0], A[1], yaw, [.02, .02, .02]);
    const m = this.man('nam3', A[0], A[1], yaw, { P: CAST.K.P, mask: 2 });
    m.ride = his;
    m.who = 0;
    his.rider = m;
    his.on = true;
    c.rival = { r: his, m, u: 2 * 1.5, v: 0 };
    this.away = { K: 1 };
    h.place(mine.x - rx, mine.z - rz, yaw, G.W.floor(mine.x, mine.z, .3) ?? 0);
    h.board(mine);
    c.go = 4.2;
    c.n = 0;
    G.V.hour = max(G.V.hour % 24, 0);
    let last = 0;
    for (let n = 1; n < R.length; n++) {
      let b = 1e9, bi = last;
      for (let i = last; i < c.path.length; i++) {
        const d = hypot(c.path[i][0] - R[n][0], c.path[i][1] - R[n][1]);
        if (d < b - .01) {
          b = d;
          bi = i;
        } else if (d > b + 200) break;
      }
      if (n === R.length - 1) bi = c.path.length - 1;
      c.cut.push(bi);
      last = bi;
    }
    c.hp = 0;
  }
  race(dt) {
    const c = this.cur, q = c.rival, G = this.G, h = G.hero, P = c.path;
    if (c.go > 0) {
      const a = Math.ceil(c.go);
      c.go -= dt;
      G.busy = c.go > 0;
      const b = Math.ceil(c.go);
      if (a !== b) {
        this.banner(b > 0 && b < 4 ? String(b) : b <= 0 ? 'Chạy!' : 'Chuẩn bị', '', 1);
        G.snd?.('ui', 1.6);
      }
      if (c.go > 0) return;
    }
    while (c.hp < P.length - 1) {
      const a = P[c.hp],
        b = P[min(c.hp + 1, P.length - 1)],
        d0 = hypot(a[0] - h.x, a[1] - h.z),
        d1 = hypot(b[0] - h.x, b[1] - h.z);
      if (d1 <= d0 + .02) c.hp++; else break;
    }
    {
      let b = 1e9, bi = c.hp;
      for (let i = max(0, c.hp - 4); i < min(P.length, c.hp + 40); i++) {
        const d = hypot(P[i][0] - h.x, P[i][1] - h.z);
        if (d < b) {
          b = d;
          bi = i;
        }
      }
      if (b < 26) c.hp = bi;
    }
    const u = q.u / 1.5,
      i = min(floor(u), P.length - 2),
      A = P[i],
      B = P[min(i + 3, P.length - 1)],
      C = P[min(i + 9, P.length - 1)],
      a0 = atan2(B[0] - A[0], B[1] - A[1]),
      a1 = atan2(C[0] - B[0], C[1] - B[1]),
      bend = abs(wrap(a1 - a0)),
      gap = (u - c.hp) * 1.5;
    let v = clamp(13.6 - bend * 13, 4.6, 13.6);
    v *= gap > 70 ? .62 : gap > 25 ? .84 : gap < -90 ? 1.28 : gap < -30 ? 1.12 : 1;
    for (const o of G.town.rides)
      if (o !== q.r && !o.gone && o !== h.ride) {
        const dx = o.x - q.r.x, dz = o.z - q.r.z, f = dx * sin(q.r.yaw) + dz * cos(q.r.yaw);
        if (f > 0 && f < 7 && abs(dx * cos(q.r.yaw) - dz * sin(q.r.yaw)) < 1.3) q.sw = lerp(q.sw || 0, 2.2, .12);
      }
    q.sw = lerp(q.sw || 0, 0, 1 - exp(-dt * .8));
    q.v = lerp(q.v, v, 1 - exp(-dt * 1.3));
    q.u += q.v * dt;
    const k = q.u / 1.5 - i, N = P[i + 1], r = q.r, ya = atan2(B[0] - A[0], B[1] - A[1]), old = r.yaw;
    r.yaw += wrap(ya - r.yaw) * (1 - exp(-dt * 6));
    r.x = lerp(A[0], N[0], clamp(k, 0, 1)) + cos(r.yaw) * q.sw;
    r.z = lerp(A[1], N[1], clamp(k, 0, 1)) - sin(r.yaw) * q.sw;
    r.v = q.v;
    r.yr = wrap(r.yaw - old) / max(dt, .001);
    r.steer = clamp(r.yr * .1, -.4, .4);
    r.vx = sin(r.yaw) * q.v;
    r.vz = cos(r.yaw) * q.v;
    r.pose(dt, G.W);
    const T = c.s.race[c.n + 1];
    if (hypot(T[0] - h.x, T[1] - h.z) < 16) {
      c.n++;
      G.snd?.('coin');
      if (c.n >= c.s.race.length - 1) {
        this.next();
        return;
      }
      this.bars(1);
    }
    if (q.u / 1.5 >= P.length - 2) this.fail('Khang Đen về trước mất rồi');
  }
  ending() {
    const G = this.G;
    this.boom = 30;
    this.shows = 1;
    G.after(5, () => {
      this.banner('Tây Đô', 'Cảm ơn bạn đã chơi. Thành phố còn mở, cứ đi tiếp!');
    });
  }
  // ---- where to go now: [x, y, z, colour]
  target() {
    const c = this.cur, W = this.G.W;
    if (!c && this.pin && !this.dl) return [this.pin[0], 0, this.pin[1]];
    if (!c || !c.ready || !c.s || this.dl) return null;
    const s = c.s, at = (p, y) => [p[0], y ?? 0, p[1]];
    if (s.steal) return c.car ? [c.car.x, c.car.y, c.car.z] : at(s.steal.at);
    if (s.lose) return null;
    if (s.sell)
      return this.G.hero.ride === c.car ? at([GARA.x, GARA.z]) : [c.car.x, c.car.y, c.car.z];
    if (s.pick) return at(s.pick, s.glow ? -1.3 : null);
    if (s.back) return at(CAST[s.back].at);
    if (s.give) return [c.ride.x, c.ride.y, c.ride.z];
    if (s.drop) return at(s.drop[c.k] || s.drop.at(-1));
    if (s.ride) {
      let b = null, d = 1e9;
      for (const r of this.G.town.rides)
        if (r.kind === s.ride && !r.gone && !r.sunk) {
          const q = hypot(r.x - this.G.hero.x, r.z - this.G.hero.z);
          if (q < d) {
            d = q;
            b = r;
          }
        }
      return b ? [b.x, b.y, b.z] : at([84, 8], -1);
    }
    if (s.ring) return at(s.ring[c.k] || s.ring.at(-1), -1.3);
    if (s.go) return at(s.go);
    if (s.fight) {
      const m = c.men.find(m => m.foe);
      return m ? [m.x, m.y, m.z] : at(s.at);
    }
    if (s.fare)
      return c.on ? at(s.fare.to) : s.fare.man ? [s.fare.man.x, s.fare.man.y, s.fare.man.z] : at(s.fare.from);
    if (s.race) return at(s.race[c.n + 1] || s.race[0]);
    if (s.dash) return at(s.dash[c.k] || s.dash.at(-1));
    if (s.photo) {
      const p = SPOTS.find(q => q.id === s.photo);
      return at(p.at);
    }
    if (s.follow) return c.orb ? at(c.orb, .5) : null;
    return null;
  }
  // ---- every frame
  step(dt) {
    const G = this.G, h = G.hero, c = this.cur;
    if (G.intro || G.free && !G.testing) return;
    this.t += dt;
    if (this.pin && hypot(this.pin[0] - h.x, this.pin[1] - h.z) < 4) this.pin = null;
    if ((this.ct = (this.ct || 0) - dt) < 0) {
      this.ct = .5;
      this.cast();
      this.explore();
    }
    if (this.dl) {
      this.dl.t += dt;
      if (this.dl.t > this.dl.len + 1.6) this.more();
      if (this.sayer && !this.sayer.ride && h.st === 'foot') {
        const a = atan2(this.sayer.x - h.x, this.sayer.z - h.z) + .55;
        h.cy += wrap(a - h.cy) * (1 - exp(-dt * 3));
        h.cp = lerp(h.cp, -.06, 1 - exp(-dt * 3));
        h.ck = lerp(h.ck, .8, 1 - exp(-dt * 2));
        this.zoomed = 1;
      }
    } else if (this.zoomed) {
      h.ck = lerp(h.ck, 1, 1 - exp(-dt * 3));
      if (h.ck > .97) {
        h.ck = 1;
        this.zoomed = 0;
      }
    }
    this.shown = abs(this.shown - this.s.money) < 1 ? this.s.money : lerp(this.shown, this.s.money, 1 - exp(-dt * 6));
    if ((this.sv = (this.sv || 0) + dt) > 12) {
      this.sv = 0;
      this.save();
    }
    if (c && c.ready && c.s && !this.dl && G.P.mode === 'walk') this.run(dt);
    else if (!c && G.P.mode === 'walk') this.cab(dt);
    this.firework(dt);
    this.fishing(dt);
    this.prompt();
    this.hud(dt);
  }
  run(dt) {
    const c = this.cur, s = c.s, G = this.G, h = G.hero, d = (p, r) => hypot(p[0] - h.x, p[1] - h.z) < r;
    if (s.time) {
      c.left -= dt;
      if (c.left <= 0) return this.fail('Hết giờ rồi');
    }
    const r = h.st === 'ride' ? h.ride : null, slow = !r || abs(r.v) < 2.2;
    if (s.steal || s.lose || s.sell) G.heist.hunt(c, s, dt);
    else if (s.pick) { if (d(s.pick, s.r || 2)) this.next(); } else if (s.give) {
      if (r && (s.give === 'taxi' ? r.kind === 'taxi' : r.K.type === 'bike')) this.next();
    }
    else if (s.photo) { } else if (s.dash) {
      if (d(s.dash[c.k], 11)) {
        c.k++;
        G.snd?.('coin', 1.4);
        if (c.k >= s.dash.length) {
          c.m = { ...c.m, pay: c.m.pay + round(c.left) * 1000 };
          this.next();
        } else this.bars(1);
      }
    } else if (s.go) { if (d(s.go, s.r)) this.next(); }
    else if (s.ride) {
      if (r && r.kind === s.ride) {
        const w = s.with;
        const i = c.i;
        this.next();
        if (w && this.cur === c && c.i !== i) {
          this.away = { [w]: 1 };
          const k = CAST[w], m = this.man(k.kind, r.x, r.z, r.yaw, k);
          m.ride = r;
          m.who = 1;
          m.cast = w;
          m.b.act = null;
          c.pal = m;
          c.palm = m;
        }
      }
    }
    else if (s.ring) {
      if (c.palm && !c.palm.dead && !c.pal) c.pal = c.palm;
      if (s.by === 'boat' && r?.K.type !== 'boat') {
        c.off = (c.off || 0) + dt;
        if (c.off > 25) {
          c.off = 0;
          G.ui.toast('Quay lại ghe đi, bấm F khi tới gần', 3200);
        }
      }
      if (d(s.ring[c.k], s.lantern ? 9 : 8) && r?.K.type === 'boat') {
        if (s.lantern) this.lamps.push([...s.ring[c.k], this.t]);
        c.k++;
        G.snd?.(s.lantern ? 'tim' : 'coin', 1.4);
        if (c.k >= s.ring.length) {
          if (c.palm) { c.pal = c.palm; }
          this.next();
        } else this.bars(1);
      }
    }
    else if (s.drop) {
      const p = s.drop[c.k];
      if (!c.men[c.k] && d(p, 85)) {
        const q = this.meetAt(...p);
        s.drop[c.k] = [q[0], q[2]];
        c.men[c.k] = this.man(pick(['nu1', 'nam1', 'nu4', 'nam2', 'nu5']), q[0], q[2], atan2(h.x - q[0], h.z - q[2]), {});
        c.men[c.k].b.play('wave', 6, { loop: 1, in: .3 });
      }
      if (d(p, 6) && slow) {
        const m = c.men[c.k];
        if (m) {
          m.b.act = null;
          m.b.play('give', 1.2);
          m.talk = 3;
          m.keep = 0;
          m.back2 = 1;
          m.t = 5;
          G.town.say(m, pick(['Cảm ơn con nghen, bánh còn nóng hổi!', 'Thơm quá trời! Cảm ơn anh nha.', 'Lẹ dữ thần, cảm ơn nghen!']), 3);
        }
        c.k++;
        G.snd?.('money');
        if (c.k >= s.drop.length) this.next(); else this.bars(1);
      }
    }
    else if (s.fare) this.fare(dt, r);
    else if (s.race) this.race(dt);
    else if (s.follow) {
      const o = c.orb, q = hypot(o[0] - h.x, o[1] - h.z);
      if (q < 13) c.at += dt * (q < 6 ? 5.2 : 3.4);
      if (q > 46) { return this.fail('Mất dấu đốm lửa'); }
      const i = min(floor(c.at), c.path.length - 1);
      c.orb = c.path[i];
      if ((c.drum -= dt) < 0) {
        c.drum = 1.5;
        G.snd?.('drum', .9, { x: o[0], y: 1, z: o[1] });
      }
      if (i >= c.path.length - 1 && q < 7) {
        c.orb = null;
        this.next();
      }
    }
  }
  fare(dt, r) {
    const c = this.cur, f = c.s.fare, G = this.G, h = G.hero;
    let m = c.men[0];
    if (!m && hypot(f.from[0] - h.x, f.from[1] - h.z) < 90) {
      const q = this.meetAt(...f.from);
      m = c.men[0] = this.man(f.kind, q[0], q[2], 0);
      f.from = [q[0], q[2]];
      m.b.play('wave', 9, { loop: 1, in: .3 });
    }
    if (!m) return;
    if (!c.on) {
      if (r?.K.type === (f.car ? 'car' : 'bike') && abs(r.v) < 1.6 && hypot(m.x - h.x, m.z - h.z) < 6.5) {
        c.on = 1;
        m.b.act = null;
        m.b.fade(.4);
        m.ride = r;
        m.who = 1;
        m.st = 'stay';
        if (!f.car) m.mask |= 2; else G.snd?.('doorshut');
        c.bike = r;
        c.bad = 0;
        this.G.snd?.('coin');
        this.bars(1);
      }
      return;
    }
    if (r === c.bike) {
      if (r.hit && r.hit.v > 5 && !c.bad) {
        c.bad = 1;
        G.town.say(m, FARE.bad[0], 3);
      }
    } else if (!r && h.st === 'fall' && !c.bad) c.bad = 1;
    // the door, or the nearest point of the street when the door lies far from any road
    const K = c.kb ||= nearRoad(G.city, ...f.to) || { x: f.to[0], z: f.to[1] };
    if (r === c.bike && abs(r.v) < 1.6 && (hypot(f.to[0] - h.x, f.to[1] - h.z) < 11 || hypot(K.x - h.x, K.z - h.z) < 6)) {
      const p = this.spot(...r.at(-1.1, 0, 0).filter((_, i) => i !== 1));
      m.ride = null;
      m.x = p[0];
      m.y = p[1];
      m.z = p[2];
      m.b.fade(.4);
      m.mask &= ~2;
      m.keep = 0;
      m.st = 'stay';
      m.back2 = 1;
      m.t = 6;
      m.talk = 4;
      if (m.name !== 'tay')
        G.town.say(m, c.bad ? 'Tới rồi mà hú hồn. Trả một nửa thôi nghen!' : pick(FARE.ok), 3.4);
      else G.town.say(m, 'Cảm ơn! Cần Thơ is number one!', 3.4);
      if (c.bad && c.m.rep) c.m = { ...c.m, pay: round(c.m.pay / 2) };
      c.men = [];
      this.next();
    }
  }
  // somebody waves at your motorbike
  cab(dt) {
    const G = this.G, h = G.hero, r = h.st === 'ride' && h.ride.K.type === 'bike' ? h.ride : null, H = this.hail;
    if (H) {
      const m = H.m, d = hypot(m.x - h.x, m.z - h.z);
      if (m.dead || d > 75 || (H.t -= dt) < 0 || !r) {
        this.unhail();
        return;
      }
      if (d < 6 && abs(r.v) < 1.6) {
        this.hail = null;
        const S = SPOTS.filter(s => s.at && s.id !== 'cau').map(s => [s, hypot(s.at[0] - h.x, s.at[1] - h.z)]).filter(q => q[1] > 180),
          [s, l] = pick(S);
        m.hail = 0;
        m.b.act = null;
        this.start({
          id: 'om',
          rep: 1,
          name: 'Chở khách tới ' + s.name,
          pay: to(12000 + l * 6),
          xp: 30,
          steps: [{ fare: { man: m, from: [m.x, m.z], to: [s.at[0], s.at[1]] }, text2: 'Chở khách tới ' + s.name, text: 'Đón khách' }]
        });
      }
      return;
    }
    if (!r || this.s.done.chao !== 1 && !this.app || this.G.cops.stars) return;
    if ((this.cabT -= dt) > 0) return;
    this.cabT = this.app ? 2.5 : 6;
    const f = [sin(r.yaw), cos(r.yaw)];
    let b = null;
    for (const m of G.town.men) {
      if (m.ride || m.kid || m.cast || m.keep || m.st !== 'walk' || m.jog || m.y > .6) continue;
      const dx = m.x - h.x, dz = m.z - h.z, l = hypot(dx, dz);
      if (l > 14 && l < 48 && dx * f[0] + dz * f[1] > 8 && nearRoad(G.city, m.x, m.z)?.d < 9) {
        b = m;
        break;
      }
    }
    if (!b) return;
    this.cabT = this.app ? rr(7, 14) : rr(40, 75);
    b.keep = 1;
    b.st = 'stay';
    b.back2 = 0;
    b.q.length = 0;
    b.talk = 99;
    b.b.play('wave', 9, { loop: 1, in: .3 });
    this.hail = { m: b, t: 24 };
    G.town.say(b, pick(FARE.hail), 4);
    G.ui.toast('Có khách vẫy! Dừng lại gần để chở, có tiền công', 3600);
  }
  unhail() {
    const H = this.hail;
    if (H) {
      H.m.keep = 0;
      H.m.talk = 0;
      H.m.b.act = null;
      if (H.m.st === 'stay') H.m.st = 'walk';
      this.hail = null;
    }
  }
  // ---- things hidden around the city
  explore() {
    const G = this.G,
      h = G.hero,
      s = this.s,
      foot = G.P.mode === 'walk',
      x = foot ? h.x : G.V.pos[0],
      y = foot ? h.y : G.V.pos[1],
      z = foot ? h.z : G.V.pos[2],
      hr = G.V.hour % 24;
    this.eerie = false;
    if (foot && !this.dl) {
      for (const p of SPOTS)
        if (p.at && !s.seen.includes(p.id) && hypot(p.m[0] - x, p.m[1] - z) < 26) {
          s.seen.push(p.id);
          this.gain(20000, 25);
          this.banner(p.name, 'Địa điểm mới  ·  +' + vnd(20000), 1);
          return;
        }
    }
    for (const q of SECRETS) {
      if (s.secrets.includes(q.id) || !within(hr, q.hour)) continue;
      const d = hypot(q.at[0] - x, q.at[1] - z, q.fly ? y - q.y : 0);
      if (d < 45 && !q.fly) this.eerie = true;
      if (d < 60 && q.drum && (this.dk = !this.dk)) G.snd?.('drum', 1, { x: q.at[0], y: 1, z: q.at[1] });
      if (d < 90 && q.bell && (this.bk = ((this.bk || 0) + 1) % 5) === 0) G.snd?.('linh', 2.2, { x: q.at[0], y: 9, z: q.at[1] });
      if (d < q.r && (foot || q.fly) && !this.dl && !this.cur?.s?.time) {
        s.secrets.push(q.id);
        s.book |= 2;
        this.gain(500000, 120);
        this.banner(q.name, q.text);
        G.snd?.('tim');
        if (q.tunnel)
          this.fade('Trong hầm tối', () => {
            const p = this.spot(...q.tunnel);
            h.place(p[0], p[2], 1.2, p[1]);
          });
        return;
      }
    }
  }
  collect() {
    const G = this.G, h = G.hero, s = this.s;
    if (G.P.mode !== 'walk') return;
    LOTUS.forEach((q, i) => {
      if (s.lotus.includes(i)) return;
      const p = this.lp(i);
      if (hypot(p[0] - h.x, p[2] - h.z) < (p[1] < -1 ? 4 : 1.7) && abs(p[1] - h.y) < 2.4) {
        s.lotus.push(i);
        this.gain(200000, 60);
        this.banner(`Bông sen thứ ${s.lotus.length} trên 7`, s.lotus.length === 7 ? 'Đủ bảy bông rồi. Đi kiếm Linh ở bến Ninh Kiều!' : pick(FOUND));
        G.snd?.('tim');
      }
    });
    COINS.forEach((c, i) => {
      if (s.coins.includes(i)) return;
      if (hypot(c[0] - h.x, c[1] - h.z) < 1.8 && abs((c[2] ?? 0) - h.y) < 3) {
        s.coins.push(i);
        this.gain(50000, 10, `Đồng xu cổ ${s.coins.length} trên ${COINS.length}`);
      }
    });
  }
  lp(i) {
    const q = LOTUS[i];
    if (!q.p) {
      if (q.y != null) {
        let x = q.at[0], z = q.at[1];
        if (q.y > 1) {
          const F = this.G.city.places.foot, s = F.near(x, z)[1], p = F.at(s, 1.9);
          q.p = [p.x, this.G.W.floor(p.x, p.z, 5.4) ?? 5.2, p.z];
        } else q.p = [x, q.y, z];
      } else {
        const n = this.G.W.T.get(this.G.city.tileOf(...q.at))?.[0];
        const p = this.spot(...q.at);
        if (n && this.G.W.marksReady) q.p = p; else return p;
      }
    }
    return q.p;
  }
  drifted(m) {
    const n = min(60, round(m / 5));
    this.gain(n * 1000, round(n / 3), m > 90 ? 'Drift quá đã!' : m > 45 ? 'Drift đẹp!' : 'Drift nhẹ');
  }
  // ---- buying
  buy(id) {
    const o = SHOP.find(q => q.id === id),
      s = this.s,
      G = this.G,
      h = G.hero,
      own = o.own && s.own.includes(id) || (o.wear || o.leg || o.gear) && s.closet.includes(id);
    if (own) {
      if (o.wear || o.leg || o.gear) {
        if (!this.on(o) || o.gear) G.hands.put(id);
      } else this.bring(id);
      this.save();
      return true;
    }
    if (o.up && s.up[o.up] >= 1 + o.max) return false;
    const cost = this.price(o);
    if (s.money < cost) {
      G.ui.toast(`Còn thiếu ${vnd(cost - s.money)} nữa`, 2400);
      return false;
    }
    s.money -= cost;
    G.snd?.('money');
    const t = G.hands.pay(cost);
    if (o.use === 'fire') this.boom = 10;
    else if (o.wear || o.leg || o.gear) {
      s.closet.push(id);
      if (t) G.after(t, () => G.hands.put(id)); else G.hands.put(id);
    } else if (o.up) {
      s.up[o.up]++;
      G.ui.toast(o.name + ': lên bậc ' + (s.up[o.up] - 1), 2600);
    } else if (o.own) {
      s.own.push(id);
      this.bring(id);
    }
    this.apply();
    this.save();
    this.bars(1);
    return true;
  }
  // is he wearing it now
  on(o) { return o.gear ? this.s.gear?.[o.gear] === o.id : o.wear ? this.s.wear === o.id : !!o.leg && this.s.leg === o.id; }
  price(o) {
    return o.up ? to(o.cost * (1 + (this.s.up[o.up] - 1) * .8), 10000) : o.cost;
  }
  bring(id) {
    const G = this.G, h = G.hero, own = this.s.own;
    if (G.mall.on) return G.ui.toast('Ra ngoài đường rồi gọi xe nghen', 2400);
    if (!own.length) {
      G.ui.toast('Chưa có xe riêng. Bấm N để coi xe bán.', 3000);
      return;
    }
    if (h.st !== 'foot') return;
    if (!id) {
      this.oi = ((this.oi ?? -1) + 1) % own.length;
      id = own[this.oi];
    }
    const o = G.heist.car(id);
    if (!o) return;
    if (o.own === 'cano') {
      const p = G.phone.water();
      if (!p) {
        G.ui.toast('Đứng gần sông hơn rồi gọi ca nô nghen', 2600);
        return;
      }
      if (this.mine && !this.mine.rider) this.mine.gone = 1;
      const r = this.mine = G.town.add('cano', p[0], p[1], p[2] + 1.57, o.col);
      r.y = -1.3;
      r.keep = 1;
      r.oid = id;
      this.mark = r;
      G.ui.toast('Ca nô đang đợi sát bờ', 2600);
      return;
    }
    const n = nearRoad(G.city, h.x, h.z, 1), tn = this.s.tune?.[id];
    if (!n || n.d > 32) {
      G.ui.toast('Ra gần đường rồi gọi xe nghen', 2800);
      return;
    }
    if (this.mine && !this.mine.rider) this.mine.gone = 1;
    const k = this.kerb(h.x, h.z), r = this.mine = G.town.add(o.own, k[0], k[1], k[2], tn?.col || o.col);
    r.keep = 1;
    r.hp = 100;
    r.oid = id;
    if (tn) r.mod = { eng: tn.eng || 0, brk: tn.brk || 0, nos: tn.nos || 0 };
    G.snd?.(r.K.type === 'car' ? 'horncar' : 'hornbike', .8, r);
    G.ui.toast(o.name + ' đang đậu sát lề, lại gần bấm F', 3200);
    this.mark = r;
  }
  // ---- drawn in the city
  draw(A, env) {
    const G = this.G, V = G.V, t = this.t, c = V.pos, s = this.s, L = this.inst;
    L.length = 0;
    if (G.intro) return;
    if (this.rod) {
      const h = G.hero, a = this.rod.a;
      L.push(M.ROD, h.x + sin(a) * .30 - cos(a) * .10, h.y + 1.02 - (this.rod.on ? .12 + .06 * sin(t * 22) : 0), h.z + cos(a) * .30 + sin(a) * .10, a, 1, 0xffffff, 1);
    }
    this.collect();
    const T = this.target(), W = G.W, near = (x, z, d) => hypot(x - c[0], z - c[2]) < d, lift = .12 * sin(t * 2);
    const put = (x, y, z, sc) => L.push(M.LOTUS, x, y, z, t * .5, sc, 0xffffff, 1);
    LOTUS.forEach((q, i) => {
      if (s.lotus.includes(i) || !near(q.at[0], q.at[1], 90)) return;
      const p = this.lp(i);
      put(p[0], p[1] + (p[1] < -1 ? .02 : .34) + lift * .4, p[2], .16);
      A.column(p[0], p[1], p[2], 2, .5, 3.4, .30 + .08 * sin(t * 3));
      A.lamp(p[0], p[1] + .75, p[2], 1.5, .5, .85, .55);
    });
    COINS.forEach((q, i) => {
      if (s.coins.includes(i) || !near(q[0], q[1], 60)) return;
      const y = q[2] ??= W.floor(q[0], q[1], .3) ?? 0;
      A.lamp(q[0], y + .75 + lift, q[1], 1.9, 1.25, .35, .30);
      A.lamp(q[0], y + .75 + lift, q[1], 1.2, .9, .4, .12);
    });
    const hr = V.hour % 24;
    for (const q of SECRETS)
      if (!s.secrets.includes(q.id) && within(hr, q.hour) && near(q.at[0], q.at[1], q.fly ? 700 : 95)) {
        const y = q.y ?? 0, a = .7 + .3 * sin(t * 1.7 + q.at[0]);
        if (q.boat) {
          L.push(M.SAMPAN, q.at[0] + sin(t * .1) * 5, -1.3, q.at[1] + cos(t * .1) * 5, t * .1, 1, 0xffffff, 9);
          A.lamp(q.at[0] + sin(t * .1) * 5, .1, q.at[1] + cos(t * .1) * 5, .5, .9, 1.4, .9 * a);
        } else {
          A.lamp(q.at[0], y + 1.1 + lift, q.at[1], .5, 1.0, 1.5, (q.fly ? 5 : .8) * a);
          A.lamp(q.at[0], y + 1.1 + lift, q.at[1], 1.3, 1.2, .8, (q.fly ? 2 : .3) * a);
        }
      }
    for (const [x, z, t0] of this.lamps) {
      const dr = (t - t0) * .06;
      put(x + dr, -1.27 + .02 * sin(t + x), z - dr, .24);
      A.lamp(x + dr, -.75, z - dr, 1.7, .85, .5, 1.1);
    }
    for (const k in this.who) {
      const m = this.who[k];
      if (m && !this.cur && this.open(k) && near(m.x, m.z, 60)) A.beam(m.x, m.y + .05, m.z, 0, .7, .7, .5 + .2 * sin(t * 3), 2);
    }
    if (T && near(T[0], T[2], 420)) {
      const st = this.cur.s, y = T[1], big = st.ring || st.race || st.dash;
      if (st.follow) {
        A.lamp(T[0], 1.2 + lift * 2, T[2], 1.9, .9, .3, .9 + .15 * sin(t * 9));
        A.lamp(T[0], 1.2 + lift * 2, T[2], 1.6, 1.4, .8, .3);
      } else if (st.fight)
        for (const m of this.cur.men) { if (m.foe) A.beam(m.x, m.y + .05, m.z, 0, .55, .55, .8, 2); }
      else {
        const w = big ? (st.race || st.dash ? 7 : 5) : st.drop || st.fare ? 2.4 : 1.1;
        A.column(T[0], y, T[2], st.lantern ? 2 : 0, w * .55, big ? 9 : 5, .5 + .1 * sin(t * 3));
        A.beam(T[0], y + .06, T[2], 0, w, w, .8, 2);
        if (st.glow) { A.lamp(T[0], -1.1, T[2], .6, 1.4, 1.5, 2.4 + .6 * sin(t * 4)); }
        if (big) {
          const N = (st.ring || st.dash || st.race)[this.cur.k + 1];
          if (st.trash)
            for (let i = this.cur.k; i < st.ring.length; i++) {
              const q = st.ring[i];
              L.push(M.TRASH, q[0], -1.36 + .05 * sin(t * 1.4 + i), q[1], i * 1.7 + t * .1, 1.5, 0xffffff, 1);
            }
          if ((st.ring || st.dash) && N) A.column(N[0], st.ring ? -1.3 : 0, N[1], 1, 1.6, 5, .2);
        }
      }
    }
    if (this.hail) {
      const m = this.hail.m;
      A.column(m.x, m.y, m.z, 1, .6, 4, .5);
    }
    if (this.mark && !this.mark.gone && !this.mark.rider) A.column(this.mark.x, this.mark.y, this.mark.z, 1, .7, 5, .4);
    else this.mark = null;
    for (const p of this.fx) A.lamp(p.x, p.y, p.z, p.c[0], p.c[1], p.c[2], p.s * max(0, 1 - p.t / p.d));
  }
  firework(dt) {
    if (this.boom > 0) {
      this.boom -= dt;
      if ((this.bt = (this.bt || 0) - dt) < 0 && this.fx.length < 260) {
        this.bt = rr(.35, .9);
        const G = this.G,
          h = G.hero,
          a = rr(-1, 1) * .7 + h.cy,
          x = h.x + sin(a) * rr(60, 110),
          z = h.z + cos(a) * rr(60, 110),
          y = rr(26, 48),
          c = pick([[2.2, .7, .3], [.5, 1.1, 2.2], [2.0, .6, 1.4], [2.0, 1.7, .6], [.6, 2.0, .9]]),
          v = rr(9, 14);
        for (let i = 0; i < 54; i++) {
          const u = random() * 2 - 1, q = random() * 6.283, w = Math.sqrt(1 - u * u);
          this.fx.push({ x, y, z, vx: w * cos(q) * v, vy: u * v + 2, vz: w * sin(q) * v, t: 0, d: rr(1.2, 2), s: 1.3, c });
        }
        G.snd?.('boom', .8);
      }
    }
    if (this.fx.length) {
      const k = exp(-dt * 1.5);
      for (const p of this.fx) {
        p.t += dt;
        p.vx *= k;
        p.vy = p.vy * k - 5 * dt;
        p.vz *= k;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
      }
      this.fx = this.fx.filter(p => p.t < p.d);
    }
  }
  // ---- words on the glass
  wire() {
    $('#say').onclick = () => this.talk();
    addEventListener('beforeunload', () => { if (!this.G.intro) this.save(); });
  }
  prompt() {
    const G = this.G, h = G.hero, e = $('#ask');
    let t = '';
    if ((this.pt = (this.pt || 0) - 1) > 0) return;
    this.pt = 6;
    if (G.P.mode === 'walk' && !this.dl && !G.busy && !G.ui.open && !G.heist.pk) {
      if (G.rooms.it) t = G.rooms.ask();
      else if (h.st === 'sit' || G.loose.hold) t = G.loose.ask();
      else if (G.heist.at(7) && (h.st === 'foot' || h.st === 'ride' && abs(h.ride.v) < 2.5 && h.ride.K.type !== 'boat')) t = 'E|Vô tiệm Ba Lốp';
      else if (h.st === 'foot' || h.st === 'swim') {
        const c = h.st === 'foot' && this.nearCast(), r = G.town.ride(h.x, h.z);
        if (c)
          t = 'E|' + (this.cur?.s?.back === c || !this.cur && this.open(c) ? 'Gặp ' : 'Nói chuyện với ') + CAST[c].name;
        else if (r && (h.st === 'foot' || r.K.type === 'boat'))
          t = 'F|' + (G.heist.locked(r) ? 'Bẻ khóa ' : r.ai ? 'Cướp ' : r.K.type === 'boat' ? 'Xuống ' : 'Lên ') + (/^(Xe|Ca|Vỏ|Xuồng|Siêu)/.test(r.K.name) ? r.K.name[0].toLowerCase() + r.K.name.slice(1) : r.K.name);
        else if (h.st === 'foot') {
          const m = G.town.near(h.x, h.z, 2.1, h, o => o.st !== 'flee' && o.st !== 'fight');
          if (this.rod) t = 'E|' + (this.rod.on ? 'Giật cần lẹ!' : 'Thu cần');
          else if (this.facing()) t = 'E|Câu cá';
          else if (m && !m.foe && !m.cop) t = 'E|' + (m.job === 'vendor' ? (w => w ? `Mua ${w.sell[1]}  ·  ${vnd(w.sell[2])}` : 'Coi hàng')(G.hands.stall(m.x, m.z) || G.hands.stall(h.x, h.z)) : 'Nói chuyện');
          else {
            const p = G.pets.near(h.x, h.z);
            if (p) t = 'E|' + (p.cat ? 'Kêu mèo' : 'Vuốt chó');
            else if (G.loose.it) t = G.loose.ask();
            else if (h.v < .3 && this.shore() != null) t = 'E|Câu cá';
          }
        }
      } else if (h.st === 'ride' && abs(h.ride.v) < .8 && h.quiet > 3) t = 'F|' + (h.ride.K.type === 'boat' ? 'Rời ghe' : 'Xuống xe');
    }
    if (t !== this.pp) {
      this.pp = t;
      e.hidden = !t;
      if (t) {
        const [k, w] = t.split('|');
        e.innerHTML = '<kbd></kbd><span></span>';
        e.firstChild.textContent = k;
        e.lastChild.textContent = w;
      }
    }
  }
  bars(force) { if (force) this.bs = null; }
  project(x, y, z) {
    const G = this.G,
      V = G.V,
      F = G.R.aim(V),
      th = Math.tan(V.fov / 2),
      dx = x - V.pos[0],
      dy = y - V.pos[1],
      dz = z - V.pos[2],
      w = dx * F.f[0] + dy * F.f[1] + dz * F.f[2],
      a = (dx * F.rt[0] + dz * F.rt[2]) / th / F.as,
      b = (dx * F.up[0] + dy * F.up[1] + dz * F.up[2]) / th;
    return [a / max(abs(w), .01), b / max(abs(w), .01), w];
  }
  hud(dt) {
    const G = this.G, h = G.hero, s = this.s, c = this.cur, T = this.target();
    {
      const v = h.st === 'ride' && h.ride.kind !== 'sampan' ? h.ride : null, e = $('#nos'), f = $('#cond');
      if (e.hidden !== !v) e.hidden = f.hidden = !v;
      if (!v) this.dial(null);
      if (v) {
        e.firstChild.style.transform = `scaleX(${clamp(v.nos, 0, 1)})`;
        e.classList.toggle('on', !!v.nosOn);
        f.firstChild.style.transform = `scaleX(${clamp(v.hp / 100, 0, 1)})`;
        const g = $('#speed'), w = v.K.type !== 'boat', t = !w ? '' : v.v < -.5 ? 'R' : String((v.gear || 0) + 1);
        this.dial(w ? v : null, t);
        if (g.children[1].textContent !== t) g.children[1].textContent = t;
        g.children[2].hidden = !w;
        if (w) {
          g.querySelector('u').style.transform = `scaleX(${clamp(v.rpm || 0, 0, 1)})`;
          g.classList.toggle('hot', (v.rpm || 0) > .93);
        }
      }
    }
    const v = h.st === 'ride' ? h.ride : null,
      k = [round(this.shown), s.lv, s.xp, c?.m.name, c?.i, c?.k, c?.n, c?.on, c ? Math.ceil(c.left) : 0, v ? round(abs(v.v) * 3.6) : -1].join();
    if (k !== this.bs) {
      this.bs = k;
      $('#money').textContent = vnd(this.shown);
      $('#lv').textContent = 'Cấp ' + s.lv;
      $('#xp i').style.transform = `scaleX(${s.xp / this.need()})`;
      $('#speed').hidden = !v;
      if (v) $('#speed b').textContent = round(abs(v.v) * 3.6);
      const g = $('#goal');
      g.hidden = !c || !c.s;
      if (c?.s) {
        const n = c.s.drop || c.s.ring || c.s.dash;
        $('#goal b').textContent = c.m.name;
        $('#goal span').textContent = (c.on && c.s.text2 || c.s.text || '') + (n ? ` (${min(c.k + 1, n.length)}/${n.length})` : c.s.fight ? ` (${c.k}/${c.s.fight})` : c.s.race ? ` (${c.n || 0}/${c.s.race.length - 1})` : '');
        $('#goal i').textContent = c.s.time ? `${floor(c.left / 60)}:${String(max(0, Math.ceil(c.left % 60) % 60)).padStart(2, '0')}` : '';
        $('#goal i').classList.toggle('hot', c.left < 20);
      }
    }
    // pointers on screen
    const E = $('#way'), P = [];
    if (T) P.push([T[0], T[1] + (c.s.follow ? 2 : 2.7), T[2], '#ffb02e', 1]);
    if (!c && !this.dl)
      for (const q in CAST)
        if (this.open(q)) {
          const m = this.who[q], p = m ? [m.x, m.y, m.z] : [CAST[q].at[0], 0, CAST[q].at[1]];
          P.push([p[0], p[1] + 2.35, p[2], '#ffb02e', 0, CAST[q].name]);
        }
    while (E.children.length < 6) {
      const n = document.createElement('div');
      n.innerHTML = '<u></u><span></span>';
      E.append(n);
    }
    const bare = document.body.classList.contains('bare');
    for (let i = 0; i < 6; i++) {
      const e = E.children[i], p = P[i];
      if (!p || bare) {
        if (e.style.opacity !== '0') e.style.opacity = 0;
        continue;
      }
      let [x, y, w] = this.project(p[0], p[1], p[2]);
      const d = hypot(p[0] - h.x, p[2] - h.z), off = w < 0 || abs(x) > .93 || abs(y) > .86;
      if (off) {
        if (!p[4]) {
          e.style.opacity = 0;
          continue;
        }
        if (w < 0) {
          x = -x * 1;
          x = (x < 0 ? -1 : 1) * max(abs(x), .95);
          y = -.2;
        }
        const m = max(abs(x) / .93, abs(y) / .80, 1);
        x /= m;
        y /= m;
      }
      if (!p[4] && d > 260) {
        e.style.opacity = 0;
        continue;
      }
      e.style.opacity = d < 3.2 && !off ? 0 : 1;
      e.className = p[4] ? 'to' : 'who';
      e.style.transform = `translate(${(x * .5 + .5) * innerWidth | 0}px,${(.5 - y * .5) * innerHeight | 0}px) translate(-50%,-100%)`;
      const tx = (p[5] ? p[5] + ' · ' : '') + (d < 1000 ? round(d) + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km');
      if (e.lastChild.textContent !== tx) e.lastChild.textContent = tx;
    }
    // the line on the maps
    if (T && !c.s.follow && !c.s.fight && !c.s.ring) {
      if ((this.rt = (this.rt || 0) - dt) < 0) {
        this.rt = 1.2;
        const d = hypot(T[0] - h.x, T[2] - h.z);
        this.way = d > 45 && h.y > -1 ? route(G.city, h.x, h.z, T[0], T[2]) : null;
      }
    } else this.way = null;
  }
  // marks for both maps: [x, z, colour, size, label]
  dots() {
    const o = [], T = this.target();
    if (!this.cur)
      for (const k in CAST)
        if (this.open(k)) o.push([CAST[k].at[0], CAST[k].at[1], '#ffb02e', 6, CAST[k].name]);
    if (this.hail) o.push([this.hail.m.x, this.hail.m.z, '#5fd0ff', 5]);
    if (this.mark) o.push([this.mark.x, this.mark.z, '#5fd0ff', 5]);
    if (T) o.push([T[0], T[2], '#ffb02e', 7, this.cur.s.text]);
    if (this.cur?.rival) o.push([this.cur.rival.r.x, this.cur.rival.r.z, '#ff5a4a', 5]);
    if (this.cur?.men && this.cur.s?.fight)
      for (const m of this.cur.men) if (m.foe) o.push([m.x, m.z, '#ff5a4a', 5]);
    if (this.G.hero.ride?.stolen || this.cur?.s?.sell) o.push([GARA.x, GARA.z, '#5fd0ff', 5, 'Tiệm Ba Lốp']);
    if (this.G.cops) o.push(...this.G.cops.dots());
    return o;
  }
  // the notebook and the shop
  book() {
    const s = this.s, box = $('#jobs');
    box.textContent = '';
    const add = (t, a, b, cl = '') => {
      const e = document.createElement('div');
      e.className = 'job ' + cl;
      e.innerHTML = '<b></b><span></span>';
      e.firstChild.textContent = a;
      e.lastChild.textContent = b;
      box.append(e);
    },
      head = t => {
        const e = document.createElement('h2');
        e.textContent = t;
        box.append(e);
      };
    head('Nhiệm vụ');
    if (this.cur) {
      add('', this.cur.m.name, this.cur.s?.text || '', 'now');
      const b = document.createElement('button');
      b.className = 'act';
      b.textContent = 'Bỏ nhiệm vụ này';
      b.onclick = () => {
        this.drop();
        this.G.ui.panel(null);
      };
      box.append(b);
    }
    let more = 0;
    for (const m of MISSIONS) {
      if (s.done[m.id] || this.cur?.m.id === m.id) continue;
      if ((m.need || []).every(n => s.done[n]))
        add('', m.name, `Gặp ${CAST[m.by].name}, ${CAST[m.by].role.toLowerCase()}${m.lotus ? `. Cần đủ 7 bông sen, đang có ${s.lotus.length}` : ''}`);
      else more++;
    }
    const nd = MISSIONS.filter(m => s.done[m.id]).length;
    add('', `Đã xong ${nd} trên ${MISSIONS.length}`, more ? `Còn ${more} nhiệm vụ sẽ mở khi bạn đi tiếp` : 'Hết nhiệm vụ chính rồi. Chở khách, giao bánh vẫn có tiền.', 'dim');
    head(`Bảy bông sen (${s.lotus.length}/7)`);
    if (s.book & 1)
      LOTUS.forEach((q, i) => add('', s.lotus.includes(i) ? `Bông ${i + 1}: đã có` : `Bông ${i + 1}`, q.hint, s.lotus.includes(i) ? 'ok' : ''));
    else
      add('', 'Chưa có manh mối', 'Giúp Linh tìm cuốn sổ của ngoại trước đã.', 'dim');
    head(`Chuyện lạ Ninh Kiều (${s.secrets.length}/${SECRETS.length})`);
    for (const q of SECRETS) {
      const got = s.secrets.includes(q.id);
      add('', got ? q.name : s.book & 2 ? q.name : 'Chưa biết', got ? q.text : s.book & 2 ? q.hint : 'Bắt chuyện với người đi đường, có người biết đó.', got ? 'ok' : 'dim');
    }
    head('Thành tích');
    add('', `Cấp ${s.lv}, ${vnd(s.money)}`, `Đồng xu cổ ${s.coins.length}/${COINS.length}, địa điểm ${s.seen.length}/${SPOTS.filter(p => p.at).length}, việc làm thêm ${s.jobs}, hình đẹp ${s.shots.length}, cá câu được ${s.fish}`);
  }
  // what the list shows: a showroom list, the wardrobe, or what is his plus lessons and the way to each shop
  goods(box) {
    const s = this.s,
      v = this.view,
      mine = o => o.own ? s.own.includes(o.id) : (o.wear || o.leg || o.gear) && s.closet.includes(o.id);
    if (v === 'xe') return SHOP.filter(o => o.own && o.cost);
    if (v === 'ao') return SHOP.filter(o => (o.nu || o.gear || o.wear || o.leg) && o.cost);
    if (v === 'tu') return SHOP.filter(o => (o.wear || o.leg || o.gear) && mine(o));
    for (const r of ROOMS) {
      const b = document.createElement('button');
      b.className = 'good';
      b.innerHTML = '<div><b></b><span></span></div><u>Chỉ đường</u>';
      b.querySelector('b').textContent = r.name;
      b.querySelector('span').textContent = r.sub;
      b.onclick = () => {
        this.pin = r.spot;
        this.G.ui.panel(null);
        this.G.ui.toast(this.cur ? 'Xong nhiệm vụ đang làm rồi đường sẽ hiện ra' : 'Đi theo đường vàng tới ' + r.name, 3200);
      };
      box.append(b);
    }
    const h = document.createElement('h2');
    h.textContent = 'Đồ của mình và lớp học';
    box.append(h);
    return [...SHOP.filter(o => o.own && mine(o)), ...SHOP.filter(o => o.up && o.up !== 'pick')];
  }
  shop() {
    const s = this.s, box = $('#goods');
    box.textContent = '';
    const h = document.createElement('h2');
    h.textContent = `Bạn có ${vnd(s.money)}`;
    box.append(h);
    for (const o of this.goods(box)) {
      const own = o.own && s.own.includes(o.id) || (o.wear || o.leg || o.gear) && s.closet.includes(o.id),
        full = o.up && s.up[o.up] >= 1 + o.max,
        c = this.price(o),
        b = document.createElement('button');
      b.className = 'good' + (!own && !full && s.money < c ? ' poor' : '');
      b.innerHTML = '<em></em><div><b></b><span></span></div><u></u>';
      if (o.show) b.children[0].style.background = `rgb(${o.show})`;
      else if (o.wear || o.col)
        b.children[0].style.background = `rgb(${(o.wear || o.col).map(v => round(255 * v ** .4545))})`;
      else b.children[0].hidden = true;
      b.querySelector('b').textContent = o.name + (o.up ? ` (bậc ${s.up[o.up] - 1}/${o.max})` : '');
      b.querySelector('span').textContent = o.sub;
      b.lastChild.textContent = full ? 'Đủ rồi' : own ? (o.wear || o.leg ? this.on(o) ? o.gear ? 'Cất đi' : 'Đang mặc' : o.gear ? 'Đeo' : 'Mặc' : 'Gọi xe') : vnd(c);
      b.onclick = () => {
        if (this.buy(o.id)) { if (own && o.own || o.wear || o.leg || o.gear) this.G.ui.panel(null); else this.shop(); }
      };
      box.append(b);
    }
  }
}
