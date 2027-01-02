// Taking cars: locks, alarms, angry owners, orders to fill, and Ba Lốp's garage that buys, paints and tunes.
import { vnd, to, strip } from './money.js';
import { MOTO, AUTO } from './fleet.js';
import { KINDS, waterAt } from './drive.js';
import { SHOP } from './story.js';
import { SPOTS } from './spots.js';
import { nearRoad } from './route.js';
import { SAY } from './say.js';
import { mm } from './drive.js';
import { headM } from './anim.js';
import { clamp } from './util.js';
const { sin, cos, abs, min, max, hypot, atan2, random, round, PI } = Math,
  $ = s => document.querySelector(s),
  pick = a => a[random() * a.length | 0],
  rr = (a, b) => a + random() * (b - a);
export const GARA = { x: -292, z: -130.5, yaw: .72 };
export const COLS = [
  ['đỏ', [.62, .02, .03]],
  ['vàng', [.78, .40, .01]],
  ['xanh dương', [.02, .10, .46]],
  ['đen', [.012, .013, .016]],
  ['trắng', [.80, .81, .82]],
  ['xanh lá', [.03, .30, .10]],
  ['cam', [.75, .16, .01]],
  ['tím', [.20, .04, .34]],
  ['bạc', [.42, .44, .47]],
  ['hồng', [.72, .12, .30]]
];
// new prices in đồng, near what dealers asked in late 2026; the garage pays about a sixth for one without papers
const TR = 1e6, FULL = {
  so: 18 * TR, sirius: 19 * TR, exciter: 48 * TR, winner: 46 * TR, ga: 32 * TR, sh: 95 * TR, ab: 42 * TR, lead: 40 * TR, grande: 46 * TR, vespa: 78 * TR, klara: 35 * TR, copbike: 160 * TR, pkl: 265 * TR,
  sedan: 458 * TR, accent: 439 * TR, city: 539 * TR, k3: 549 * TR, mazda3: 579 * TR, camry: 1220 * TR, cclass: 1599 * TR, hatch: 349 * TR, vf3: 285 * TR, vf5: 529 * TR, taxi: 529 * TR,
  seltos: 599 * TR, cx5: 749 * TR, crv: 1109 * TR, suv: 1055 * TR, glc: 2799 * TR, xpander: 560 * TR, van: 755 * TR, carnival: 1299 * TR, transit: 905 * TR, ranger: 669 * TR,
  cop: 1200 * TR, roadster: 3100 * TR, lux: 5039 * TR, sport: 18000 * TR, cano: 650 * TR
};
export const WORTH = Object.fromEntries([...new Set([...Object.keys(FULL), ...Object.keys(MOTO), ...Object.keys(AUTO)])].map(k => [k, to((FULL[k] ??= FULL[MOTO[k]?.like || AUTO[k]?.base] || 30 * TR) * .17, 100000)]));
export const FANCY = ['sport', 'roadster', 'lux', 'pkl'];
const vivid = () => pick(COLS),
  colName = c => {
    let b = null, d = 9;
    for (const [n, k] of COLS) {
      const q = hypot(k[0] - c[0], k[1] - c[1], k[2] - c[2]);
      if (q < d) {
        d = q;
        b = n;
      }
    }
    return b;
  };
export class Heist {
  constructor(G) {
    this.G = G;
    this.pk = null;
    this.showT = 1;
    this.M = headM(GARA.yaw, 0, 0, [0, 0, 0], new Float32Array(12));
    this.alarms = [];
    const e = $('#pick');
    e.onclick = () => this.hit();
    G.canSteal = r => this.locked(r);
  }
  locked(r) {
    return r && r.K.type !== 'boat' && !r.ai && !r.rider && !r.open && !r.cop && (r.parked || r.locked);
  }
  tier(r) { return r.K.type === 'bike' ? (r.K.big ? 3 : 1) : r.K.big ? 4 : 2; }
  // ---- the lock
  begin(r) {
    const h = this.G.hero;
    if (h.st !== 'foot' || h.air) return;
    const lv = (this.G.quest.s.up.pick || 1) - 1, n = this.tier(r);
    this.pk = { r, n: 0, need: n, miss: 0, x: 0, d: 1, sp: .75 + n * .13, w: .21 - n * .018 + lv * .035, c: rr(.25, .75), t: 0 };
    h.yaw = atan2(r.x - h.x, r.z - h.z);
    h.v = 0;
    h.b.play('give', 60, { loop: 1, in: .2 });
    if (!this.G.quest.s.pickd) {
      this.G.quest.s.pickd = 1;
      this.G.ui.toast('Vạch chạy vô khoảng sáng thì bấm F. Bấm E để đập kiếng cho lẹ, S để thôi', 6000);
    }
    this.show();
    $('#pick').hidden = false;
    this.G.snd?.('tach');
  }
  show() {
    const p = this.pk;
    if (!p) return;
    $('#pick b').textContent = p.r.K.type === 'bike' ? 'Bẻ khóa cổ' : 'Bẻ khóa ' + p.r.K.name.toLowerCase();
    $('#pick p').innerHTML = Array.from({ length: p.need }, (_, i) => `<i class="${i < p.n ? 'on' : ''}"></i>`).join('');
    const u = $('#pick u');
    u.style.left = (p.c - p.w / 2) * 100 + '%';
    u.style.width = p.w * 100 + '%';
  }
  hit() {
    const p = this.pk, G = this.G;
    if (!p || p.t < .25) return;
    if (abs(p.x - p.c) < p.w / 2 + .012) {
      p.n++;
      G.snd?.('tach', 1.4);
      if (p.n >= p.need) return this.open(p.r, 0);
      p.sp *= 1.13;
      p.w *= .88;
      const c = p.c;
      do p.c = rr(.14, .86); while (abs(p.c - c) < .2);
      this.show();
    } else {
      p.miss++;
      G.snd?.('rot', .25);
      $('#pick').animate?.([{ transform: 'translate(-50%,0)' }, { transform: 'translate(calc(-50% - 7px),0)' }, { transform: 'translate(calc(-50% + 7px),0)' }, { transform: 'translate(-50%,0)' }], { duration: 160 });
      if (p.miss === 2 || random() < .2) this.alarm(p.r);
      if (p.miss >= 4) {
        G.ui.toast('Gãy đồ nghề rồi! Thử lại hoặc bấm E đập kiếng', 2600);
        this.stop();
      }
    }
  }
  smash() {
    const p = this.pk;
    if (!p) return;
    const r = p.r, G = this.G;
    if (r.K.tank) return G.ui.toast('Xe tăng không có kính để đập. Hoàn thành bẻ khóa bằng F.', 2300);
    if (r.K.type === 'bike') {
      G.ui.toast('Xe máy đâu có kiếng, bẻ khóa đi!', 1800);
      return;
    }
    G.hero.b.play('hook', .5);
    G.snd?.('be', 1.3);
    G.fx.sparks(r.x, 1.1, r.z, 6, .6);
    this.open(r, 1);
  }
  stop() {
    if (!this.pk) return;
    this.pk = null;
    $('#pick').hidden = true;
    this.G.hero.b.act = null;
  }
  open(r, loud) {
    const G = this.G, T = G.town, h = G.hero;
    this.stop();
    if (r.parked) {
      const al = this.alarms.find(a => a.p === r || a.r === r);
      r = T.unpark(r);
      if (!r) return;
      if (al) al.r = r;
    }
    r.open = 1;
    r.locked = 0;
    r.stolen = 1;
    if (loud) {
      r.hp -= 12;
      this.alarm(r);
    }
    G.snd?.('dongcua', .5);
    h.board(r);
    G.quest.gain(0, 8 + this.tier(r) * 6);
    if (!loud && !this.alarms.some(a => a.r === r)) {
      let w = null;
      for (const m of T.men)
        if (!m.ride && !m.cast && !m.cop && m.st !== 'flee' && m.st !== 'fall' && hypot(m.x - r.x, m.z - r.z) < 13 && G.W && random() < .22) w = m;
      if (w)
        G.after(1.6, () => {
          T.say(w, pick(['Ê ê, xe người ta mà!', 'Ăn trộm bà con ơi!', 'Bớ công an, có thằng trộm xe!']), 3);
          G.cops.crime(.9, 'Có người thấy rồi!');
        });
      else
        G.ui.toast(r.K.type === 'bike' ? 'Êm ru, nổ máy đi thôi' : 'Êm ru, không ai hay', 2200);
    }
    this.tip();
  }
  tip() {
    const s = this.G.quest.s;
    if (!s.stole) {
      s.stole = 1;
      this.G.after(6, () => this.G.ui.toast('Chạy xe tới tiệm Ba Lốp trên đại lộ Hòa Bình để bán hoặc độ lại', 5200));
    }
  }
  alarm(r) {
    if (this.alarms.some(a => a.r === r)) return;
    const G = this.G;
    this.alarms.push({ r, t: r.K.type === 'bike' ? 7 : 13, s: 0, owner: 1.4 });
    G.cops.crime(1, 'Báo động kêu inh ỏi!');
  }
  owner(r) {
    const G = this.G, T = G.town;
    let p = null;
    for (let i = 0; i < 24 && !p; i++) {
      const a = random() * 6.283, d = rr(9, 15), q = G.quest.spot(r.x + sin(a) * d, r.z + cos(a) * d);
      if (hypot(q[0] - r.x, q[2] - r.z) > 6 && G.cops.clean(q[0], q[2], r.x, r.z, .2)) p = q;
    }
    if (!p) return;
    const m = T.make(pick(['nam1', 'nam2', 'nam3']), p[0], p[2], atan2(r.x - p[0], r.z - p[2]));
    m.y = p[1];
    m.foe = 1;
    m.hp = 4;
    m.st = 'fight';
    m.t = 25;
    m.pow = 5;
    T.say(m, pick(SAY.steal), 3);
  }
  // ---- fancy cars waiting around town
  stock(dt) {
    if ((this.showT -= dt) > 0) return;
    this.showT = 1.6;
    const G = this.G, T = G.town, h = G.hero;
    if (G.P.mode !== 'walk' || !G.W.marksReady) return;
    let n = 0;
    for (const r of T.rides) if (r.fancy && !r.gone && hypot(r.x - h.x, r.z - h.z) < 260) n++;
    if (n >= 4) return;
    const a = random() * 6.283, d = rr(45, 170);
    this.park(pick(FANCY), h.x + sin(a) * d, h.z + cos(a) * d, vivid()[1]);
  }
  park(kind, x, z, col, far = 1) {
    const G = this.G, T = G.town, n = nearRoad(G.city, x, z, 1);
    if (!n || n.d > 30 || n.e.hw < 4.2 || n.e.h || n.e.custom || n.e.cls > 6 || G.W.wet(n.x, n.z)) return null;
    const k = G.quest.kerb(x, z);
    if (T.ride(k[0], k[1]) || hypot(k[0] - G.hero.x, k[1] - G.hero.z) < 30 && far || far && G.R.act.sees(k[0], 1, k[1], 3) && hypot(k[0] - G.V.pos[0], k[1] - G.V.pos[2]) < 120) return null;
    const r = T.add(kind, k[0], k[1], k[2], col);
    if (r.free(G.W, r.x, r.z, r.yaw, T.rides)) {
      r.gone = 1;
      return null;
    }
    r.locked = 1;
    r.fancy = 1;
    return r;
  }
  // nothing may stand inside the garage
  lot(dt) {
    if ((this.lotT = (this.lotT || 0) - dt) > 0) return;
    this.lotT = 1;
    const G = this.G, W = G.W, T = G.town, c = W.city, s = sin(GARA.yaw), k = cos(GARA.yaw), seen = new Set();
    if (hypot(G.V.pos[0] - GARA.x, G.V.pos[2] - GARA.z) > 330) return;
    for (const [ox, oz] of [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]]) {
      const t = c.tileOf(GARA.x + ox, GARA.z + oz), I = W.T.get(t)?.[0]?.inst;
      if (!I || seen.has(t)) continue;
      seen.add(t);
      for (let i = 0; i < I.length; i += 8) {
        if (I[i] < 14 || I[i] === 255) continue;
        const dx = I[i + 1] - GARA.x, dz = I[i + 3] - GARA.z, u = dx * k - dz * s, v = dx * s + dz * k;
        if (abs(u) > 5.6 || v < -4 || v > 6.5) continue;
        let S = T.taken.get(t);
        if (!S) T.taken.set(t, S = new Set());
        S.add(i);
        I[i] = 255;
        W.bump();
      }
    }
  }
  // ---- orders on the phone
  orders() {
    const s = this.G.quest.s, L = s.orders ||= [];
    while (L.length < 4) {
      const lv = s.lv,
        k = pick(lv < 2 ? ['ga', 'sedan', 'hatch', 'suv', 'pkl'] : ['sedan', 'suv', 'pkl', 'pkl', 'roadster', 'lux', 'sport', 'sport']);
      if (L.some(o => o.kind === k)) continue;
      const [cn, col] = vivid(),
        h = this.G.hero,
        S = SPOTS.filter(p => p.at && hypot(p.at[0] - h.x, p.at[1] - h.z) < 1500 && p.id !== 'cau'),
        p = pick(S.length ? S : SPOTS.filter(q => q.at));
      L.push({ kind: k, cn, col, at: [p.at[0], p.at[1]], near: p.name, pay: to(WORTH[k] * rr(1.35, 1.7), 100000) });
    }
    return L;
  }
  take(i) {
    const s = this.G.quest.s, o = this.orders()[i];
    s.orders.splice(i, 1);
    const nm = `${(n => /^(Xe|Si|Mô)/.test(n) ? n.toLowerCase() : 'chiếc ' + n)(KINDS[o.kind].name)} màu ${o.cn}`;
    return {
      id: 'xe',
      rep: 1,
      name: 'Săn xe theo đơn',
      pay: o.pay,
      xp: 70 + this.tier({ K: KINDS[o.kind] }) * 15,
      steps: [{ steal: o, text: `Kiếm chiếc ${nm} gần ${o.near}` }, { lose: 1, text: 'Cắt đuôi công an' }, { sell: 1, text: 'Đem xe về tiệm Ba Lốp, đừng để móp' }]
    };
  }
  // the three steps of an order, called by the mission runner
  hunt(c, s, dt) {
    const G = this.G, Q = G.quest, h = G.hero;
    if (s.steal) {
      const o = s.steal;
      if (c.car?.gone || c.car?.sunk) c.car = null;
      if (!c.car && (c.tryT = (c.tryT || 0) - dt) < 0) {
        c.tryT = .6;
        const d = hypot(o.at[0] - h.x, o.at[1] - h.z);
        if (d < 220) {
          const a = random() * 6.283,
            q = rr(8, 95),
            r = this.park(o.kind, o.at[0] + sin(a) * q, o.at[1] + cos(a) * q, o.col, d > 60 ? 1 : 0) || (o.kind === 'ga' && Q.t > 0 ? this.park2(o) : null);
          if (r) {
            r.keep = 1;
            r.fancy = 0;
            c.car = r;
          }
        }
      }
      if (c.car && h.ride === c.car && h.st === 'ride') Q.next();
      return;
    }
    const r = c.car;
    if (!r || r.gone || r.sunk) return Q.fail('Mất chiếc xe rồi');
    if (s.lose) {
      if (!G.cops.stars) Q.next();
      return;
    }
    if (h.ride !== r) {
      c.offT = (c.offT || 0) + dt;
      if (c.offT > 45) return Q.fail('Bỏ xe lâu quá, chủ lấy lại rồi');
      return;
    }
    c.offT = 0;
    if (this.at(6.5) && abs(r.v) < 2) {
      if (G.cops.stars) {
        if ((c.nagT = (c.nagT || 0) - dt) < 0) {
          c.nagT = 4;
          G.ui.toast('Công an đang bám! Cắt đuôi rồi hãy vô tiệm', 2600);
        }
        return;
      }
      c.m = { ...c.m, pay: to(c.m.pay * (.45 + .55 * r.hp / 100), 100000) };
      this.drop(r);
      G.snd?.('money');
      Q.next();
    }
  }
  park2(o) { return null; }
  at(d) {
    const h = this.G.hero;
    return this.G.P.mode === 'walk' && hypot(h.x - GARA.x, h.z - GARA.z) < d;
  }
  // hand the vehicle over and step out
  drop(r) {
    const h = this.G.hero, G = this.G;
    r.rider = null;
    r.on = false;
    r.gone = 1;
    h.ride = null;
    h.hidden = false;
    const p = G.quest.spot(GARA.x + sin(GARA.yaw) * 4.5, GARA.z + cos(GARA.yaw) * 4.5);
    h.place(p[0], p[2], GARA.yaw + PI, p[1]);
    if (G.quest.mine === r) G.quest.mine = null;
  }
  // ---- the garage panel
  enter() {
    const G = this.G, h = G.hero;
    if (!this.at(7) || G.quest.dl || G.busy) return false;
    const r = h.st === 'ride' ? h.ride : null;
    if (r && abs(r.v) > 2.5) return false;
    if (!r && h.st !== 'foot') return false;
    if (G.ui.open === 'gara') {
      G.ui.panel(null);
      return true;
    }
    this.panel();
    G.ui.panel('gara');
    G.snd?.('ui');
    return true;
  }
  car(id) {
    const s = this.G.quest.s;
    return SHOP.find(q => q.id === id) || (s.kept || []).find(q => q.id === id);
  }
  worth(r) {
    return to((WORTH[r.kind] || 5 * TR) * (.3 + .7 * r.hp / 100), 100000);
  }
  panel() {
    const G = this.G, Q = G.quest, s = Q.s, h = G.hero, r = h.st === 'ride' ? h.ride : null, B = $('#gara');
    B.textContent = '';
    const el = (t, c, x) => {
      const e = document.createElement(t);
      if (c) e.className = c;
      if (x != null) e.textContent = x;
      return e;
    },
      head = t => B.append(el('h2', '', t)),
      row = (a, b, u, fn, off) => {
        const e = el(fn && !off ? 'button' : 'div', 'pr' + (off ? ' dim' : '')), d = el('div');
        d.append(el('b', '', a), el('span', '', b));
        e.append(d, el('u', '', u || ''));
        if (fn && !off) e.onclick = fn;
        B.append(e);
        return e;
      },
      pay = (c, fn) => () => {
        if (s.money < c) return G.ui.toast(`Còn thiếu ${vnd(c - s.money)} nữa`, 2200);
        Q.gain(-c, 0);
        G.snd?.('money');
        G.hands.pay(c);
        fn();
        this.keep(r);
        this.panel();
      };
    head('Tiệm độ xe Ba Lốp  ·  ' + vnd(s.money));
    if (!r) {
      row('Chạy xe vô đây', 'Lái xe vào giữa tiệm rồi bấm E để bán, sơn, độ máy, gắn nitro', '');
      row('Đơn đặt xe', 'Coi khách đang cần xe gì, trong điện thoại mục Săn xe', 'Coi', () => {
        G.ui.panel(null);
        G.ui.act('phone');
        G.phone.show('san');
      });
      return;
    }
    const own = r === Q.mine && r.oid,
      base = FULL[r.kind] || 30 * TR,
      m = r.mod ||= { eng: 0, brk: 0, nos: 0 },
      st = G.cops.stars,
      seen = st && G.cops.seen,
      c0 = min(40 * TR, max(600000, to(base * .016, 100000)));
    head(`${r.K.name}  ·  còn ${round(r.hp)}%`);
    if (r.stolen && !own) {
      row('Bán cho Ba Lốp', st ? 'Đang bị công an tìm, Ba Lốp chưa dám nhận' : 'Trả tiền liền, xe càng lành càng được giá', '+' + vnd(this.worth(r)), () => {
        const w = this.worth(r);
        G.ui.panel(null);
        this.drop(r);
        Q.gain(w, 25 + this.tier(r) * 8, 'Bán xe cho Ba Lốp');
        strip(0, 0, w);
      }, st || Q.cur?.car === r);
      const c = to(base * .4, 100000);
      row('Làm giấy, giữ luôn xe này', 'Thành xe của mình, bấm G gọi lúc nào cũng có', vnd(c), () => {
        if (s.money < c) return G.ui.toast(`Còn thiếu ${vnd(c - s.money)} nữa`, 2200);
        Q.gain(-c, 30);
        G.hands.pay(c);
        const id = 'k' + Date.now().toString(36);
        (s.kept ||= []).push({ id, name: `${r.K.name} ${colName(r.col)}`, own: r.kind, col: r.col.map(v => +v.toFixed(3)) });
        s.own.push(id);
        r.oid = id;
        r.stolen = 0;
        r.keep = 1;
        if (Q.mine && Q.mine !== r && !Q.mine.rider) Q.mine.gone = 1;
        Q.mine = r;
        this.keep(r);
        Q.save();
        G.snd?.('tim');
        this.panel();
      }, st || Q.cur?.car === r);
    }
    if (r.hp < 99) {
      const c = to((100 - r.hp) * base * .0011, 10000) + 50000;
      row('Sửa xe', 'Gò lại chỗ móp, thay bể', vnd(c), pay(c, () => { r.hp = 100; }));
    }
    if (st)
      row('Đổi biển số, sơn lại', seen ? 'Công an còn đang ngó, chạy khuất mắt đã' : 'Công an khỏi nhận ra xe', vnd(2 * TR * st), pay(2 * TR * st, () => {
        r.col = vivid()[1];
        G.cops.clear(1);
        G.ui.toast('Xe mới tinh, công an chịu thua', 2600);
      }), seen);
    const up = (k, n, sub, mx, f) => {
      const lv = m[k] || 0, c = to(base * f * (lv + 1), 10000);
      row(`${n}  ${'●'.repeat(lv)}${'○'.repeat(mx - lv)}`, sub, lv >= mx ? 'Tối đa' : vnd(c), pay(c, () => { m[k] = lv + 1; }), lv >= mx);
    };
    head('Độ xe');
    up('eng', 'Máy', 'Bốc hơn, tốc độ cao hơn', 3, .07);
    up('nos', 'Bình nitro', 'Bung lâu hơn, nạp lại lẹ hơn', 3, .05);
    up('brk', 'Thắng và vỏ xe', 'Thắng ngắn, bám đường, đỡ hư khi tông', 3, .04);
    head(`Sơn màu  ·  ${vnd(c0)}`);
    const g = el('div', 'sw');
    for (const [n, col] of COLS) {
      const b = el('button');
      b.title = n;
      b.setAttribute('aria-label', 'Sơn màu ' + n);
      b.style.background = `rgb(${col.map(v => round(255 * v ** .4545))})`;
      b.onclick = pay(c0, () => { r.col = col.slice(); });
      g.append(b);
    }
    B.append(g);
    if (!own)
      B.append(el('p', '', 'Xe này chưa phải của mình nên độ xong vẫn mất nếu bỏ lại ngoài đường.'));
  }
  keep(r) {
    const s = this.G.quest.s;
    if (!r?.oid) return;
    (s.tune ||= {})[r.oid] = { ...r.mod, col: r.col.map(v => +v.toFixed(3)) };
    this.G.quest.save();
  }
  // ---- every frame
  step(dt) {
    const G = this.G, h = G.hero, p = this.pk;
    if (G.intro || G.free && !G.testing) return;
    this.stock(dt);
    this.lot(dt);
    if (p) {
      p.t += dt;
      if (h.st !== 'foot' || G.P.mode !== 'walk' || G.busy || hypot(p.r.x - h.x, p.r.z - h.z) > 4.5) this.stop();
      else {
        p.x += p.d * p.sp * dt;
        if (p.x > 1) {
          p.x = 2 - p.x;
          p.d = -1;
        } else if (p.x < 0) {
          p.x = -p.x;
          p.d = 1;
        }
        $('#pick s').style.left = p.x * 100 + '%';
      }
    }
    for (const a of this.alarms) {
      a.t -= dt;
      const r = a.r;
      if ((a.s -= dt) < 0) {
        a.s = 1.18;
        G.snd?.('hu', .8, r);
      }
      if (r.lit) { r.alarmOn = a.t > 0; }
      if (a.owner && (a.owner -= dt) <= 0) {
        a.owner = 0;
        this.owner(r);
      }
    }
    this.alarms = this.alarms.filter(a => a.t > 0 && !a.r.gone || (a.r.alarmOn = false));
    for (const r of G.town.rides)
      if (r.alarm && !r.alarmOn) {
        r.alarm = 0;
        r.K.type === 'car' && !r.rider && this.alarms.push({ r, t: 8, s: 0, owner: 0 });
      }
  }
  draw(A, env) {
    const G = this.G, c = G.V.pos, d = hypot(GARA.x - c[0], GARA.z - c[2]);
    if (d > 260 || G.intro && d > 200) return;
    const at = A.put(A.rides.tiem, GARA.x, .15, GARA.z, 6.5);
    if (at < 0) return;
    const q = at + 78 * 4;
    A.D.set(this.M, at);
    A.D[q] = A.D[q + 1] = A.D[q + 2] = 1;
    A.D[q + 4] = A.D[q + 5] = A.D[q + 6] = A.D[q + 7] = 1;
    const M = this.M, w = (x, y, z) => [GARA.x + M[0] * x + M[2] * z, y, GARA.z + M[8] * x + M[10] * z];
    if (env.night > .15)
      for (const x of [-2.6, 0, 2.6]) {
        A.lamp(...w(x, 3.15, .4), 1.5, 1.45, 1.25, .5 * env.night + .2);
        A.beam(...w(x, .19, .6), GARA.yaw, 3, 3, .5 * env.night, 2.0);
      }
    const h = G.hero;
    if (h.st === 'ride' && h.ride.K.type !== 'boat' && !G.quest.cur) A.column(GARA.x, .15, GARA.z, 1, 1.6, 4.5, .35);
  }
}
// the building itself: tin roof on posts, sign, shelves, tyres, tool chests
export function tiem(m, lod, { L, F, G, Frame, W }) {
  const H = new Frame(m, 0, 0, 0, 1);
  m.g = G.SOLID;
  m.part = 0;
  const c = (r, g, b, f = 0) => m.mat(L.WHITE, [r, g, b], f);
  m.mat(L.CONCRETE, [196, 194, 188]);
  H.box(-5, 5, -.02, .03, -3.2, 3.4, 't');
  m.mat(L.TIN, [120, 132, 140]);
  H.q([-5.2, 3.35, 3.7], [5.2, 3.35, 3.7], [5.2, 4.1, -3.3], [-5.2, 4.1, -3.3], 0, 0, 5, 3.6);
  c(150, 156, 160);
  H.q([5.2, 3.33, 3.7], [-5.2, 3.33, 3.7], [-5.2, 4.08, -3.3], [5.2, 4.08, -3.3]);
  c(206, 60, 34);
  for (const x of [-4.95, 4.95])
    for (const z of [3.35, -3.0])
      H.box(x - .07, x + .07, 0, z > 0 ? 3.36 : 4.0, z - .07, z + .07, 'fblr');
  for (const z of [3.35, -3.0])
    H.box(-5, 5, z > 0 ? 3.18 : 3.8, z > 0 ? 3.32 : 3.94, z - .05, z + .05, 'fbu');
  m.mat(L.GARA, W, F.SIGN, 90);
  H.box(-4.6, 4.6, 3.30, 4.75, 3.66, 3.74, '');
  H.front(-4.6, 4.6, 3.30, 4.75, 3.76, 0, .668, 1, 1);
  c(40, 42, 46);
  H.box(-4.7, 4.7, 3.22, 4.83, 3.64, 3.75, 'btlru');
  m.mat(L.GARA, W, 0);
  H.front(-4.9, 4.9, .05, 3.6, -3.12, 0, .01, 1, .664);
  c(188, 26, 24, F.SHINY);
  for (const [x, w] of [[-3.6, .8], [3.5, 1]]) {
    H.box(x - w / 2, x + w / 2, .12, 1.0, -2.9, -2.35, 'fblrt');
    if (!lod) {
      c(222, 224, 226, F.SHINY);
      for (let i = 0; i < 4; i++)
        H.box(x - w / 2 + .08, x + w / 2 - .08, .26 + i * .19, .285 + i * .19, -2.345, -2.33, 'ft');
      c(188, 26, 24, F.SHINY);
    }
  }
  c(126, 92, 58);
  H.box(-1.6, 1.4, .86, .93, -2.95, -2.25, 'fblrtu');
  for (const x of [-1.5, 1.3]) H.box(x - .04, x + .04, 0, .86, -2.9, -2.3, 'fblr');
  if (!lod) {
    c(60, 120, 170);
    H.box(-1.2, -.8, .93, 1.22, -2.8, -2.5, 'fblrt');
    c(230, 180, 40);
    H.box(-.5, -.25, .93, 1.13, -2.7, -2.5, 'fblrt');
    c(40, 42, 46);
    H.box(.3, .9, .93, 1.05, -2.75, -2.45, 'fblrt');
  }
  const tor = (x, y, z, r = .33) => {
    c(28, 28, 31);
    const n = lod ? 8 : 14, R = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n * 2 * PI;
      R.push([x + cos(t) * r * .78, y, z + sin(t) * r * .78]);
    }
    m.tube(R, .115, lod ? 5 : 8);
  };
  for (const [x, z, n] of [[-4.45, 1.9, 5], [-4.4, 1.05, 4], [4.45, 2.2, 3], [4.4, -1.2, 5]])
    for (let i = 0; i < n; i++) tor(x + .02 * sin(i * 3 + x), .13 + i * .215, z + .02 * cos(i * 2));
  c(236, 186, 36, F.SHINY);
  H.box(2.2, 3.0, .03, .17, 1.9, 2.5, 'fblrt');
  c(60, 62, 68);
  m.tube([[2.6, .16, 2.2], [2.6, .95, 1.55]], .03, 6);
  for (const x of [-2.6, 0, 2.6]) {
    m.mat(L.WHITE, [250, 250, 244], F.SIGN, 120);
    H.box(x - .6, x + .6, 3.20, 3.25, .34, .46, 'fblru');
  }
}
