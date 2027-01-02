// The living town: people on the pavements, at the river, at the tables; vehicles you can take.
import { PARKED } from './fleet.js';
import { Ride, KINDS, seat, waterAt } from './drive.js';
import { Body, headM, pal } from './anim.js';
import { Traffic, paint } from './traffic.js';
import { pointAt, clear } from './ground.js';
import { M } from './models.js';
import { SAY } from './say.js';
import { HANG_DUA, HANG_DUA_CARTS, hangDuaPoint } from './hangdua.js';
import { clamp, lerp } from './util.js';
const { sin, cos, abs, min, max, hypot, atan2, PI, exp, random } = Math,
  wrap = a => {
    a = (a + PI) % (2 * PI);
    return a < 0 ? a + PI : a - PI;
  },
  pick = a => a[random() * a.length | 0],
  rr = (a, b) => a + random() * (b - a),
  ss = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
const NAMES = ['hoc', 'nam1', 'nam2', 'nam3', 'tay', 'nu1', 'nu2', 'nu3', 'nu4', 'nu5'],
  SHIRT = [[.80, .78, .74], [.10, .22, .42], [.55, .62, .68], [.62, .06, .06], [.05, .05, .06], [.12, .34, .24], [.78, .52, .10], [.60, .32, .36], [.26, .44, .60], [.42, .40, .36]],
  LADY = [[.88, .45, .52], [.90, .88, .84], [.62, .76, .86], [.88, .78, .50], [.70, .56, .80], [.60, .80, .66], [.86, .30, .26], [.92, .92, .95]],
  AODAI = [[.92, .92, .95], [.92, .92, .95], [.72, .30, .36], [.50, .62, .82], [.62, .50, .74], [.80, .60, .20]],
  HAIR = [[.026, .021, .020], [.030, .024, .022], [.045, .030, .024], [.085, .045, .028]],
  HAT = [[.6, .05, .05], [.05, .10, .25], [.7, .7, .7], [.03, .03, .03], [.70, .40, .50], [.05, .28, .22]],
  FMASK = [[.6, .7, .8], [.75, .6, .65], [.25, .28, .32]];
const lin = c => [16, 8, 0].map(s => ((c >> s & 255) / 255) ** 2.2),
  QUOTA = { low: [18, 30], med: [36, 60], high: [54, 98], ultra: [70, 124] },
  CARID = Object.fromEntries(PARKED.filter(p => p[2]).map(p => [p[1], p[0]])),
  BIKEID = Object.fromEntries(PARKED.filter(p => !p[2]).map(p => [p[1], p[0]]));
let N = 1;
class Man {
  constructor(town, kind, x, z, yaw) {
    this.id = N++;
    this.T = town;
    this.k = NAMES.indexOf(kind);
    this.name = kind;
    this.fem = kind[1] === 'u';
    this.b = new Body(this.fem ? 'f' : 'm', { stride: rr(.94, 1.05), slouch: random() < .2 ? .08 : 0 });
    this.x = x;
    this.z = z;
    this.y = 0;
    this.yaw = yaw;
    this.v = 0;
    this.turn = 0;
    this.st = 'walk';
    this.q = [];
    this.t = 0;
    this.sp = rr(1.0, 1.45) * (this.fem ? .94 : 1);
    this.size = rr(.96, 1.03);
    this.M = new Float32Array(12);
    this.hp = 3;
    this.mask = 0;
    this.bump = 0;
    const s = pick(this.fem ? LADY : SHIRT);
    this.P = [
      0,
      kind === 'nu2' ? pick(AODAI) : kind === 'nu3' ? pick([[1, 1, 1], [.6, .9, 1.2], [1.3, .9, .6], [.9, 1.1, .7]]) : s,
      kind === 'nu2' ? [.92, .92, .95] : kind === 'nu4' ? pick([[.05, .05, .07], [.16, .17, .22], [.30, .24, .18]]) : kind === 'nam2' ? pick([[.08, .075, .07], [.05, .07, .13], [.28, .24, .18]]) : kind === 'nam3' ? pick([[.03, .03, .04], [.05, .10, .25], [.25, .22, .18]]) : kind === 'tay' ? [.42, .34, .22] : [1, 1, 1],
      kind === 'tay' ? pick([[.30, .17, .08], [.45, .30, .12], [.12, .07, .04]]) : kind === 'nu5' ? pick([HAIR[3], HAIR[2]]) : pick(HAIR.slice(0, 3)),
      [.06, .12, .10],
      pick([[1, 1, 1], [.5, .1, .1], [.1, .2, .4]]),
      pick(HAT),
      pick(FMASK)
    ];
    if (kind === 'nu3') this.P[2] = this.P[1];
    if (kind === 'tay') this.mask |= random() < .75 ? 16 : 0;
    else if (kind === 'nu3' && random() < .55) this.mask |= 8;
    else if (random() < .10) this.mask |= 4;
  }
}
export class Town {
  constructor(G) {
    this.G = G;
    this.W = G.W;
    this.rides = [];
    this.men = [];
    this.eye = [0, 0, 0];
    this.taken = new Map();
    this.traffic = new Traffic(this);
    this.quota = QUOTA.high;
    this.scanT = 0;
    this.src = [];
    this.talks = [];
    this.hint = null;
    this.seats = new Map();
    const take = this.W.take.bind(this.W);
    this.W.take = d => {
      const S = d.lod === 0 && this.taken.get(d.t);
      if (S) for (const i of S) if (i < d.inst.length) d.inst[i] = 255;
      take(d);
    };
  }
  add(kind, x, z, yaw, col) {
    const r = new Ride(kind, x, z, yaw, col || paint(kind));
    r.pose(.016, this.W);
    this.rides.push(r);
    return r;
  }
  make(kind, x, z, yaw) {
    const m = new Man(this, kind, x, z, yaw);
    this.men.push(m);
    return m;
  }
  // boats at the pier, a motorbike by the park: always there
  home() {
    if (this.homed) return;
    this.homed = 1;
    const W = this.W,
      near = (x, z) => {
        for (let r = 0; r < 26; r += .8)
          for (let a = 0; a < 16; a++) {
            const px = x + cos(a * .3927) * r, pz = z + sin(a * .3927) * r;
            let ok = true;
            for (let k = 0; k < 8 && ok; k++)
              ok = waterAt(W, px + cos(k * .785) * 3.9, pz + sin(k * .785) * 3.9);
            if (ok && !this.rides.some(o => o.K.type === 'boat' && hypot(o.x - px, o.z - pz) < 7)) return [px, pz];
          }
        return null;
      };
    for (const [k, x, z, c] of [['volai', 84, 8, [.10, .32, .42]], ['sampan', 83, 24, [.4, .25, .14]], ['volai', 52, 100, [.55, .12, .08]], ['sampan', 190, -205, [.4, .25, .14]]]) {
      const p = near(x, z);
      if (!p) continue;
      const r = this.add(k, p[0], p[1], 2.7, c);
      r.y = -1.3;
      r.keep = 1;
      r.home = [p[0], p[1], 2.7];
    }
  }
  // ---- who
  // pulled out of the seat: lands on the road, then runs or comes for you
  robbed(m, r) {
    const f = r.f, brave = !m.fem && !m.kid && random() < .4;
    this.say(m, pick(SAY.steal), 3);
    if (r.K.type === 'car') {
      this.drop(m, [f[1], -f[0]], 1.6);
      if (brave) {
        m.foe = 1;
        m.hp = 3;
        m.pow = 5;
        m.t = 20;
      }
    } else if (brave) {
      m.foe = 1;
      m.hp = 3;
      m.pow = 5;
      m.st = 'fight';
      m.t = 14;
      m.q.length = 0;
    } else {
      this.flee(m, r.x, r.z);
      m.t = 3;
    }
  }
  person(where, x, z, yaw) {
    const h = this.G.V.hour % 24;
    let k;
    if (where === 'vendor') k = random() < .8 ? 'nu3' : 'nam2';
    else if (where === 'quay' || where === 'night')
      k = pick(['nam1', 'nam3', 'nam2', 'tay', 'tay', 'nu1', 'nu1', 'nu2', 'nu4', 'nu5', 'nu5', 'nu3']);
    else
      k = pick(['nam1', 'nam1', 'nam2', 'nam2', 'nam3', 'tay', 'nu1', 'nu1', 'nu3', 'nu3', 'nu4', 'nu4', 'nu5', 'nu5', 'nu2']);
    const m = new Man(this, k, x, z, yaw);
    m.y = this.W.floor(x, z, .3) ?? 0;
    if (where !== 'vendor' && k !== 'tay' && k !== 'nu2' && k !== 'nu3' && random() < .09) {
      m.size = rr(.66, .80);
      m.kid = 1;
    }
    if (where === 'vendor')
      m.mask = (m.mask & ~4) | (h > 6 && h < 17.5 && k === 'nu3' ? 8 : m.mask & 8);
    this.men.push(m);
    return m;
  }
  // riders on a motorbike
  mount(r) {
    r.crew = [];
    const n = random() < .36 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const m = new Man(this, i ? pick(['nu1', 'nu4', 'nu5', 'nu3', 'nam1']) : pick(['nam1', 'nam1', 'nam2', 'nam3', 'nu1', 'nu3', 'nu4', 'nu5']), r.x, r.z, r.yaw);
      m.mask = (random() < .93 ? 2 : 0) | (random() < (m.fem ? .6 : .25) ? 4 : 0);
      m.ride = r;
      m.who = i;
      r.crew.push(m);
      this.men.push(m);
    }
  }
  // ---- places people come from, looked up again as you move
  scan() {
    const W = this.W,
      c = W.city,
      H = this.eye,
      S = [],
      h = this.G.V.hour % 24,
      q = c.places.quay,
      night = c.places.night,
      day = h > 5 && h < 23;
    let w = 0;
    const add = (f, k) => { if (k > 0) {
      S.push([f, k]);
      w += k;
    } };
    const ed = new Set();
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const t = c.tileOf(H[0] + i * 90, H[2] + j * 90);
        for (const e of c.tE[t] || []) if (e.cls <= 6 && !e.h && !e.custom && e.L > 16) ed.add(e);
        const T = W.T.get(t)?.[0];
        if (T) {
          const I = T.inst;
          for (let n = 0; n < I.length; n += 8) {
            const id = I[n];
            if (id !== M.BENCH && id !== M.CART && id !== M.STALL && id !== M.FRUITS && id !== M.CAFE && id !== M.TABLE && id !== M.PARASOL) continue;
            const d = hypot(I[n + 1] - H[0], I[n + 3] - H[2]);
            if (d > 72) continue;
            const o = { id, x: I[n + 1], z: I[n + 3], a: I[n + 4], key: t * 65536 + n };
            if (this.seats.has(o.key)) continue;
            if ((o.key * 7919 % 100) / 100 > (id === M.CART || id === M.STALL || id === M.FRUITS || id === M.CAFE ? .9 : id === M.BENCH ? .5 : .62)) continue;
            add(() => this.settle(o), id === M.STALL || id === M.CART || id === M.FRUITS || id === M.CAFE ? 5 : id === M.BENCH ? 3 : 2.4);
          }
        }
      }
    if (h > 16.8 || h < 1) for (let i = 0; i < HANG_DUA_CARTS.length; i++) {
      const q = HANG_DUA_CARTS[i], [x, z] = hangDuaPoint(q.u, q.v - q.face * .6), key = 'hang-dua-' + i;
      if (hypot(x - H[0], z - H[2]) < 72 && !this.seats.has(key))
        add(() => this.settle({ id: M.CART, x, z, a: atan2(HANG_DUA.fx * q.face, HANG_DUA.fz * q.face), key }), 4.0);
    }
    for (const e of ed)
      for (const s of [1, -1]) {
        const sw = s > 0 ? e.swR : e.swL;
        if (sw < 1.3) continue;
        const p = pointAt(e, e.L / 2), d = hypot(p.x - H[0], p.z - H[2]);
        if (d > 66 + e.L / 2) continue;
        add(() => this.pave(e, s), min(e.L, 160) * .028 * (e.cls <= 4 ? 1.3 : 1));
      }
    const [qd, qs] = q.near(H[0], H[2]);
    if (abs(qd) < 95) {
      add(() => this.onQuay(clamp(qs + rr(-66, 66), 8, q.L - 8)), 26);
      add(() => this.group(clamp(qs + rr(-60, 60), 8, q.L - 8)), 9);
    }
    const [nd, ns] = night.near(H[0], H[2]);
    if (abs(nd) < 80 && ns > -70 && ns < night.L + 70 && (h > 16.8 || h < .5)) add(() => this.onNight(), 34);
    const F = c.places.foot, [fd, fs] = F.near(H[0], H[2]);
    if (abs(fd) < 90)
      add(() => this.onFoot2(clamp(fs + rr(-80, 80), 14, F.L - 14)), h > 16 ? 14 : 7);
    this.src = S;
    this.sum = w;
    this.late = day ? 1 : .3;
  }
  hidden(x, z, y = 0) {
    const d = hypot(x - this.eye[0], z - this.eye[2]);
    return !this.full || d > 62 || !this.G.R.act.sees(x, y + 1, z, 1.6);
  }
  spawn() {
    let r = random() * this.sum;
    for (const s of this.src) if ((r -= s[1]) <= 0) {
      s[0]();
      return;
    }
  }
  walkTo(m, x, z) { m.q.push([x, z]); }
  pave(e, s, dir = random() < .5 ? 1 : -1, m) {
    const c = this.W.city, sw = s > 0 ? e.swR : e.swL, a = clear(c, e, e.a)[0], b = e.L - clear(c, e, e.b)[0];
    if (b - a < 4) {
      if (m) m.dead = 1;
      return;
    }
    const o = e.hw + clamp(m?.o ?? rr(.35, .8), .3, .85) * sw,
      at = q => {
        const p = pointAt(e, q);
        return [p.x - p.uz * o * s, p.z + p.ux * o * s];
      };
    let q0;
    if (!m) {
      q0 = rr(a, b);
      const [x, z] = at(q0);
      if (hypot(x - this.eye[0], z - this.eye[2]) > 74 || !this.hidden(x, z) || this.W.hit(x, z, .3, 0) || this.W.prop(x, z, .3)) return;
      m = this.person('street', x, z, 0);
      m.o = random();
      if (random() < .07 && m.name !== 'nu2' && m.name !== 'nu3') {
        m.sp = rr(2.7, 3.2);
        m.jog = 1;
      }
      m.yaw = atan2(0, 1);
    } else {
      const A = at(a), B = at(b);
      q0 = hypot(A[0] - m.x, A[1] - m.z) < hypot(B[0] - m.x, B[1] - m.z) ? a : b;
      dir = q0 === a ? 1 : -1;
      m.q.push(at(q0));
    }
    const end = dir > 0 ? b : a;
    for (let q = q0 + dir * 9; (end - q) * dir > 5; q += dir * 9) m.q.push(at(q));
    m.q.push(at(end));
    m.plan = () => {
      const n = dir > 0 ? e.b : e.a, C = [];
      for (const oe of c.node[n])
        for (const t of [1, -1]) {
          if (oe === e && t === s || oe.cls > 6 || oe.h || oe.custom || (t > 0 ? oe.swR : oe.swL) < 1.3 || oe.L < 12) continue;
          C.push([oe, t]);
        }
      if (!C.length || random() < .1) this.pave(e, s, -dir, m);
      else this.pave(...pick(C), 1, m);
    };
    if (m.yaw === 0) m.yaw = atan2(m.q[0][0] - m.x, m.q[0][1] - m.z);
  }
  line(L, m, lo, hi, s0, s1, dir) {
    let s = L.near(m.x, m.z)[1];
    const d = rr(lo, hi);
    for (let i = 0; i < 6; i++) {
      s += dir * 8;
      if (s < s0 || s > s1) {
        dir = -dir;
        s += dir * 14;
      }
      const p = L.at(s, d + rr(-.3, .3));
      m.q.push([p.x, p.z]);
    }
    m.plan = () => this.line(L, m, lo, hi, s0, s1, random() < .12 ? -dir : dir);
  }
  onQuay(s) {
    const q = this.W.city.places.quay, r = random(), rail = r < .30, p = q.at(s, rail ? 1.0 : rr(1.5, 6.6));
    if (!this.hidden(p.x, p.z) || this.W.hit(p.x, p.z, .3, .1) || this.W.prop(p.x, p.z, .35)) return;
    const m = this.person('quay', p.x, p.z, rail ? atan2(-p.nx, -p.nz) : 0);
    if (rail) {
      this.idle(m, pick(['photo', 'text', 'text', 'phone', null, null, 'stretch']));
      return;
    }
    if (random() < .14 && m.name !== 'nu2') {
      m.sp = rr(2.7, 3.3);
      m.jog = 1;
    }
    m.yaw = NaN;
    this.line(q, m, 1.6, 6.6, 6, q.L - 6, random() < .5 ? 1 : -1);
    m.yaw = atan2(m.q[0][0] - m.x, m.q[0][1] - m.z);
  }
  onNight() {
    const n = this.W.city.places.night, s = rr(2, n.L), p = n.at(s, rr(-1.9, 1.9));
    if (!this.hidden(p.x, p.z)) return;
    const m = this.person('night', p.x, p.z, 0);
    m.sp *= .72;
    if (random() < .4) {
      const o = random() < .5 ? 1 : -1, e = n.at(s, o * 2.1);
      if (this.free(e.x, e.z, .3)) {
        m.x = e.x;
        m.z = e.z;
        m.yaw = atan2(e.nx * o, e.nz * o);
        this.idle(m, pick([null, 'talk', 'text', 'give']));
        return;
      }
    }
    this.line(n, m, -1.8, 1.8, -8, n.L, random() < .5 ? 1 : -1);
    m.yaw = atan2(m.q[0][0] - m.x, m.q[0][1] - m.z);
  }
  onFoot2(s) {
    const F = this.W.city.places.foot,
      r = random() < .4,
      o = random() < .5 ? 1 : -1,
      p = F.at(s, r ? o * 2.9 : rr(-2, 2));
    if (!this.hidden(p.x, p.z, p.y) || (r && this.W.solid(p.x, p.z, .35, p.y))) return;
    const m = this.person('quay', p.x, p.z, atan2(p.nx * o, p.nz * o));
    m.y = this.W.floor(p.x, p.z, p.y) ?? p.y;
    if (r) {
      this.idle(m, pick(['photo', 'photo', 'text', null]));
      return;
    }
    this.line(F, m, -2, 2, 6, F.L - 6, o);
    m.yaw = atan2(m.q[0][0] - m.x, m.q[0][1] - m.z);
  }
  group(s) {
    const q = this.W.city.places.quay, p = q.at(s, rr(2.2, 6));
    if (!this.hidden(p.x, p.z)) return;
    const n = random() < .6 ? 2 : 3, a0 = random() * 6;
    for (let i = 0; i < n; i++) {
      const a = a0 + i * 6.283 / n, x = p.x + sin(a) * .62, z = p.z + cos(a) * .62;
      if (!this.free(x, z, .25)) continue;
      const m = this.person('quay', x, z, atan2(-sin(a), -cos(a)));
      this.idle(m, 'talk');
    }
  }
  // sit at a table or on a bench, or stand behind a stall
  settle(o) {
    if (this.seats.has(o.key) || !this.hidden(o.x, o.z)) return;
    this.seats.set(o.key, 1);
    const c = cos(o.a), s = sin(o.a), P = (u, v) => [o.x + u * c + v * s, o.z - u * s + v * c], h = this.G.V.hour % 24;
    if (o.id === M.STALL || o.id === M.CART || o.id === M.FRUITS || o.id === M.CAFE) {
      if (o.id === M.STALL && (h > .5 && h < 16.8)) {
        this.seats.delete(o.key);
        return;
      }
      const [x, z] = P(o.id === M.CART || o.id === M.CAFE ? .1 : rr(-.6, .6), o.id === M.CART || o.id === M.CAFE ? -.62 : o.id === M.FRUITS ? -.78 : -.32),
        m = this.person('vendor', x, z, o.a);
      m.st = 'stay';
      m.key = o.key;
      m.b.play('sell', 9, { loop: 1, in: .4 });
      m.job = 'vendor';
      return;
    }
    if (o.id === M.BENCH) {
      const n = random() < .45 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const [x, z] = P(n > 1 ? (i ? -.36 : .36) : rr(-.3, .3), .06), m = this.person('quay', x, z, o.a);
        m.st = 'sit';
        m.key = o.key;
        m.h = .50;
        m.act0 = n > 1 ? 'talk' : pick(['text', 'phone', null]);
      }
      return;
    }
    const n = 1 + (random() * 3.2 | 0), A = [0, 1, 2, 3].sort(() => random() - .5).slice(0, n);
    for (const i of A) {
      const a = i * 1.5708 + .3,
        [x, z] = P(cos(a) * .66, sin(a) * .66),
        m = this.person('quay', x, z, atan2(o.x - x, o.z - z));
      m.st = 'sit';
      m.key = o.key;
      m.h = .31;
      m.act0 = n > 1 ? pick(['talk', 'talk', null]) : pick(['text', null]);
      m.kid = 0;
      m.size = max(m.size, .95);
    }
  }
  idle(m, act) {
    m.st = 'stay';
    m.t = rr(12, 45);
    if (act) m.b.play(act, rr(3, 6), { loop: 1, in: .5 });
    m.act0 = act;
  }
  free(x, z, r) {
    const y = .15;
    return !this.W.hit(x, z, r, y) && !this.W.prop(x, z, r);
  }
  // ---- questions the hero asks
  block(x, z, r, y, me) {
    if (this.G.airport?.blocks(x, z, r, y)) return true;
    for (const plane of this.G.planes)
      if (plane.blocks(x, z, r, y) && !this.G.online?.occupied(plane)) return true;
    for (const o of this.rides) {
      if (o === me?.ride || o.gone || abs(o.y - y) > 1.6) continue;
      const dx = x - o.x, dz = z - o.z;
      if (dx * dx + dz * dz > 30) continue;
      const s = sin(o.yaw), c = cos(o.yaw), u = dx * c - dz * s, v = dx * s + dz * c, [w, l] = o.K.half;
      if (o.K.type !== 'boat' && abs(u) < w + r * .8 && abs(v) < l + r * .8) return true;
    }
    for (const m of this.men)
      if (m !== me && (m.st === 'sit' || m.job) && abs(m.y - y) < 1 && hypot(m.x - x, m.z - z) < .26 + r * .7) return true;
    return false;
  }
  near(x, z, r, me, ok) {
    let b = null, d = r;
    for (const m of this.men) {
      if (m === me || m.ride || m.st === 'fall' || (ok && !ok(m))) continue;
      const q = hypot(m.x - x, m.z - z);
      if (q < d && abs(m.y - (me?.y ?? 0)) < 1.5) {
        d = q;
        b = m;
      }
    }
    return b;
  }
  strike(x, z, f, name, power) { return this.G.fight.strike(x, z, f, name, power); }
  drop(m, f, v) {
    if (m.st === 'fall') return;
    if (m.cast) {
      m.b.play('flinch', .5, { s: 1 });
      return;
    }
    this.rise(m);
    m.st = 'fall';
    m.job = null;
    m.ft = 0;
    m.b.act = null;
    const back = sin(m.yaw) * f[0] + cos(m.yaw) * f[1] < 0;
    m.back = back;
    m.fv = v;
    m.fd = atan2(f[0], f[1]);
    m.b.fade(.2);
    this.G.snd?.('body', 1, m);
  }
  rise(m) {
    if (m.st === 'sit') {
      const f = [sin(m.yaw), cos(m.yaw)];
      for (const d of [.5, -.55, .8, -.9])
        if (this.free(m.x + f[0] * d, m.z + f[1] * d, .2)) {
          m.x += f[0] * d;
          m.z += f[1] * d;
          break;
        }
      m.b.fade(.35);
      m.y = this.W.floor(m.x, m.z, m.y) ?? m.y;
    }
    if (m.key) m.b.act = null;
  }
  flee(m, x, z) {
    if (m.cast || m.cop || m.keep && m.foe) return;
    this.rise(m);
    m.st = 'flee';
    m.t = rr(5, 9);
    m.b.act = null;
    m.away = [x, z];
    m.job = null;
    m.q.length = 0;
  }
  panic(x, z, r, who) {
    let n = 0;
    for (const m of this.men) {
      if (m === who || m.ride || m.foe || m.cop || m.st === 'fall' || m.st === 'fight' || hypot(m.x - x, m.z - z) > r) continue;
      if (random() < .55 && m.st !== 'sit' && !m.job) this.flee(m, x, z);
      if (n < 2 && random() < .4) {
        n++;
        this.say(m, pick(SAY.panic), 2.4);
      }
    }
  }
  // ---- getting a vehicle: free ones, parked ones, or someone else's
  ride(x, z, allowed = () => true) {
    if (this.W.indoor) return null;
    let b = null, d = 3.4;
    for (const r of this.rides) {
      if (r.gone || r.rider || r.sunk || r.show || !allowed(r)) continue;
      const q = r.K.type === 'boat' ? max(0, hypot(r.x - x, r.z - z) - 2.6) : max(0, hypot(r.x - x, r.z - z) - (r.K.type === 'car' ? 1.2 : .2));
      if (q < d && (abs(r.v) < 4)) {
        d = q;
        b = r;
      }
    }
    const c = this.W.city;
    for (const [ox, oz] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) {
      const t = c.tileOf(x + ox, z + oz), T = this.W.T.get(t)?.[0];
      if (!T) continue;
      const I = T.inst;
      for (let i = 0; i < I.length; i += 8) {
        const id = I[i];
        if (!CARID[id] && !BIKEID[id]) continue;
        const q = max(0, hypot(I[i + 1] - x, I[i + 3] - z) - (CARID[id] ? 1.2 : .2));
        if (q < d - .2) {
          const kind = CARID[id] || BIKEID[id];
          const candidate = { parked: 1, t, i, I, kind, x: I[i + 1], z: I[i + 3], K: KINDS[kind] };
          if (!allowed(candidate)) continue;
          d = q;
          b = candidate;
        }
      }
    }
    return b;
  }
  unpark(p) {
    const { I, i } = p;
    if (I[i] === 255) return null;
    let S = this.taken.get(p.t);
    if (!S) this.taken.set(p.t, S = new Set());
    S.add(i);
    const r = this.add(p.kind, I[i + 1], I[i + 3], I[i + 4], lin(I[i + 6]));
    r.y = I[i + 2];
    I[i] = 255;
    this.W.bump(this.eye?.[0], this.eye?.[2], 60);
    return r;
  }
  grab(r) {
    if (r.parked) return this.unpark(r);
    if (r.ai) {
      const a = r.ai;
      r.ai = null;
      r.v = r.vx = r.vz = 0;
      for (const m of r.crew || []) {
        m.ride = null;
        const s = m.who ? -1 : 1, p = r.at(-.8 * s, 0, -.3 * m.who);
        m.x = p[0];
        m.z = p[2];
        m.y = this.W.floor(m.x, m.z, r.y) ?? r.y;
        m.yaw = r.yaw;
        m.b.fade(.3);
        m.mask &= ~0;
        if (m.who) this.flee(m, r.x, r.z); else this.robbed(m, r);
      }
      if (!r.crew) {
        const p = r.at(r.K.half[0] + .5, 0, .3), m = this.person('street', p[0], p[2], r.yaw);
        m.y = r.y;
        m.size = 1;
        m.kid = 0;
        this.robbed(m, r);
      }
      r.crew = null;
      r.stolen = 1;
      r.open = 1;
      this.G.stole?.(r);
      this.G.heist?.tip();
    }
    return r;
  }
  horn(v) {
    if ((v.hornT || 0) > this.G.clock) return;
    v.hornT = this.G.clock + 2.5;
    this.G.snd?.(v.K.type === 'car' ? 'horncar' : 'hornbike', 1, v);
  }
  // ---- words over heads
  say(m, t, d = 3, own) {
    if (!t || !m) return;
    this.talks = this.talks.filter(q => q.m !== m);
    this.talks.push({ m, t, d, t0: this.G.clock });
    if (this.talks.length > 4) this.talks.shift();
    if (own) this.G.sound?.speak(t); else this.G.snd?.('voice', m.fem ? 1.6 : 1, m, t);
  }
  bubbles() {
    this.G.fight.bars();
    const G = this.G, R = G.R, V = G.V, box = this.box ||= document.querySelector('#talk');
    if (!box) return;
    while (box.children.length < 4) box.append(document.createElement('div'));
    const c = V.pos, F = R.aim(V), th = Math.tan(V.fov / 2);
    for (let i = 0; i < 4; i++) {
      const e = box.children[i], q = this.talks[i];
      let on = false;
      if (q) {
        const m = q.m;
        if (G.clock - q.t0 > q.d) {
          this.talks.splice(i--, 1);
          continue;
        }
        const dx = m.x - c[0],
          dy = m.y + (m.st === 'sit' ? 1.42 : m.st === 'fall' ? .8 : 1.95 * (m.size || 1)) - c[1],
          dz = m.z - c[2],
          w = dx * F.f[0] + dy * F.f[1] + dz * F.f[2];
        if (w > .3 && w < 32) {
          const x = (dx * F.rt[0] + dz * F.rt[2]) / w / th / F.as, y = (dx * F.up[0] + dy * F.up[1] + dz * F.up[2]) / w / th;
          if (abs(x) < 1.05 && y < 1.1 && y > -1) {
            on = true;
            if (e.textContent !== q.t) e.textContent = q.t;
            e.style.transform = `translate(${(x * .5 + .5) * innerWidth | 0}px,${max(70, (.5 - y * .5) * innerHeight) | 0}px) translate(-50%,-100%) scale(${clamp(1.15 - w * .02, .72, 1)})`;
          }
        }
      }
      e.style.opacity = on ? 1 : 0;
    }
  }
  // ---- every frame
  step(dt) {
    const G = this.G, he = G.hero, foot = G.P.mode === 'walk' && !G.free && !G.intro;
    if (this.W.indoor) {
      this.eye = [he.x, he.y, he.z];
      for (const m of this.men) if (!m.dead) this.move(m, dt, he, foot);
      if (this.men.some(m => m.dead)) this.men = this.men.filter(m => !m.dead);
      return;
    }
    this.eye = foot ? [he.x, he.y, he.z] : G.V.pos;
    const Q = QUOTA[G.R.qn] || QUOTA.med;
    this.quota = [Q[0] * (this.late || 1), Q[1] * (this.late || 1) * (1 - .45 * (G.opt?.rain || 0))];
    const E = this.eye;
    if (!this.W.marksReady) return;
    this.home();
    if (this.old && hypot(E[0] - this.old[0], E[2] - this.old[2]) > 60) {
      this.full = 0;
      this.traffic.full = 0;
      this.scanT = 0;
      this.traffic.t = 0;
      for (const m of this.men) if (!m.keep && !m.ride && hypot(m.x - E[0], m.z - E[2]) > 105) m.dead = 1;
      for (const r of this.rides) if (r.ai && hypot(r.x - E[0], r.z - E[2]) > 190) r.gone = 1;
    }
    this.old = [E[0], 0, E[2]];
    if (E[1] < 60) {
      if ((this.scanT -= dt) < 0) {
        this.scanT = 1.5;
        this.scan();
      }
      let n = 0;
      for (const m of this.men) if (!m.ride && !m.keep) n++;
      const ready = this.W.T.get(this.W.city.tileOf(E[0], E[2]))?.[0];
      if (n < this.quota[1] && this.src.length && ready) for (let i = 0; i < (this.full ? 3 : 60); i++) this.spawn();
      if (ready)
        this.full = min(20, (this.full || 0) + 1) > 15 ? 20 : 0 || this.fillN();
      this.traffic.step(dt);
    }
    for (const r of this.rides)
      if (!r.rider && !r.ai && !r.gone && !r.show) {
        const d = hypot(r.x - E[0], r.z - E[2]);
        if (r.sunk) {
          r.sunk += dt;
          r.y -= dt * .5;
          r.pitch = .3;
          if (r.sunk > 4) r.gone = 1;
          headM(r.yaw, r.pitch, .2, [0, 0, 0], r.M);
          continue;
        }
        if (d < 60 || r.v)
          r.step(dt, { gas: 0, turn: 0, hb: r.K.type !== 'boat' }, this.W, null);
        if (d > 420 && !r.keep) r.gone = 1;
      }
    for (const m of this.men) if (!m.dead) this.move(m, dt, he, foot);
    for (const m of this.men) if (m.dead && m.key) this.seats.delete(m.key);
    if (this.men.some(m => m.dead)) this.men = this.men.filter(m => !m.dead);
    if (this.rides.some(r => r.gone)) {
      for (const r of this.rides) if (r.gone) for (const m of r.crew || []) m.dead = 1;
      this.rides = this.rides.filter(r => !r.gone);
    }
    for (const r of this.rides) {
      if (r.K.type === 'boat') continue;
      if (foot && !he.ride)
        he.trafficImpact(r, r.x, r.y, r.z, r.yaw, r.v, r.K.half, r.lastTrafficX, r.lastTrafficZ);
      r.lastTrafficX = r.x;
      r.lastTrafficZ = r.z;
    }
    if (foot && he.st === 'ride') this.mow(he.ride, dt);
  }
  fillN() {
    this.fc = (this.fc || 0) + 1;
    if (this.fc > 14) {
      this.fc = 0;
      return 20;
    }
    return 0;
  }
  // your vehicle against people on foot
  mow(r, dt) {
    const s = sin(r.yaw), c = cos(r.yaw), v = abs(r.v), dir = Math.sign(r.v) || 1;
    if (r.K.type === 'boat') return;
    for (const m of this.men) {
      if (m.ride || m.st === 'fall' || abs(m.y - r.y) > 1.5) continue;
      const dx = m.x - r.x, dz = m.z - r.z, u = (dx * s + dz * c) * dir, w = dx * c - dz * s;
      if (u < -r.K.half[1] || u > 14 || abs(w) > 3) continue;
      if (u < r.K.half[1] + .3 && abs(w) < r.K.half[0] + .28) {
        if (v > 1.6) {
          this.drop(m, [s * dir, c * dir], min(8, v * .75));
          m.px = m.pz = 0;
          this.say(m, pick(SAY.hit), 3);
          this.G.snd?.('body', 1, m);
          r.vx *= .82;
          r.vz *= .82;
          if (r.K.type === 'bike' && v > 11) this.G.hero.throwOff({ v: 8, n: [-s * dir, -c * dir] });
          this.G.hitman?.(m, 1);
        } else {
          m.px = s * dir * 2;
          m.pz = c * dir * 2;
        }
      } else if (v > 4 && u < v * .95 && abs(w) < 1.5 && m.st !== 'sit' && !m.job && !m.dodge) {
        m.dodge = 1.1;
        const k = (Math.sign(w) || 1) * 4.2;
        m.px = c * k;
        m.pz = -s * k;
        m.yaw = atan2(m.px, m.pz);
        if (random() < .5) this.say(m, pick(SAY.dodge), 2.2);
      }
    }
  }
  // somebody else's vehicle got hit hard: riders fall, drivers get out and shout
  smash(o, v, n) {
    if (!o.ai || o.cop) return;
    const bike = o.K.type === 'bike';
    o.vx += n[0] * v * .5;
    o.vz += n[1] * v * .5;
    if (!bike && v < 13) {
      o.ai.stun = 2.4;
      this.horn(o);
      return;
    }
    const C = o.crew || [];
    o.ai = null;
    o.crew = null;
    o.on = false;
    o.hot = 1;
    for (const m of C) {
      m.ride = null;
      const p = o.at((m.who ? -.7 : .7) + n[0] * .4, 0, -.3 * m.who + n[1] * .4);
      m.x = p[0];
      m.z = p[2];
      m.y = this.W.floor(m.x, m.z, o.y) ?? o.y;
      m.yaw = o.yaw;
      this.drop(m, n, min(6, v * .5));
      if (!m.who) {
        this.say(m, pick(SAY.hit), 3);
        this.G.hitman?.(m, 1);
      }
    }
  }
  // small things on the pavement fly off, parked vehicles get shoved: true when the way is open again
  crash(r, h) {
    const car = r.K.type === 'car',
      [x, z, rad] = h.p,
      W = this.W,
      c = W.city,
      f = r.f,
      dir = Math.sign(r.v || h.sp) || 1,
      light = car ? {
        24: 1,
        25: 1,
        ...Object.fromEntries(PARKED.map(p => [p[1], p[2] ? 3 : 2])),
        29: 1,
        30: 1,
        31: 1,
        33: 1,
        32: 1,
        57: 1,
        58: 1,
        59: 1,
        60: 1,
        61: 1,
        62: 1,
        63: 1,
        64: 1,
        65: 1,
        92: 1,
        99: 1,
        103: 1,
        104: 1,
        107: 1,
        108: 1
      } : { 25: 1, 31: 1, 33: 1, 57: 1, 58: 1, 65: 1, 92: 1, 99: 1, 103: 1 };
    let any = 0;
    for (const [ox, oz] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) {
      const t = c.tileOf(x + ox, z + oz), T = W.T.get(t)?.[0];
      if (!T || (ox || oz) && t === c.tileOf(x, z)) continue;
      const I = T.inst;
      for (let i = 0; i < I.length; i += 8) {
        const k = light[I[i]];
        if (!k) continue;
        const dx = I[i + 1] - x, dz = I[i + 3] - z, reach = (rad || .3) + (k === 3 ? 2 : k === 2 ? .85 : .75);
        if (k === 3) {
          const C = Math.cos(I[i + 4]), S = Math.sin(I[i + 4]), e = (rad || .3) + .35;
          if (any || Math.abs(dx * C - dz * S) > 1.02 + e || Math.abs(dx * S + dz * C) > 2.6 + e) continue;
        } else if (dx * dx + dz * dz > reach * reach) continue;
        const v = h.sp,
          side = Math.sign(dx * f[1] - dz * f[0]) || 1,
          vx = (f[0] * dir + f[1] * side * .45) * v,
          vz = (f[1] * dir - f[0] * side * .45) * v;
        if (k >= 2) {
          const q = this.unpark({ t, i, I, kind: (k === 3 ? CARID : BIKEID)[I[i]] });
          if (!q) continue;
          q.vx = vx * (k === 3 ? .35 : .8);
          q.vz = vz * (k === 3 ? .35 : .8);
          q.v = q.vx * sin(q.yaw) + q.vz * cos(q.yaw);
          if (k === 3 && !q.alarm) q.alarm = 9;
          if (k === 3) {
            any = max(any, .45);
            continue;
          }
        } else {
          this.G.loose.ram(t, i, vx * .7, vz * .7);
        }
        any = max(any, k === 2 ? .8 : .9);
      }
    }
    return any;
  }
  // people step aside for a patrol
  mow2(r) {
    const v = abs(r.v);
    if (v < 3) return;
    const s = sin(r.yaw), c = cos(r.yaw);
    for (const m of this.men) {
      if (m.ride || m.cop || m.dodge || m.st === 'fall' || m.st === 'sit' || m.job) continue;
      const dx = m.x - r.x, dz = m.z - r.z, u = dx * s + dz * c, w = dx * c - dz * s;
      if (u > 0 && u < v * 1.1 && abs(w) < 1.9) {
        m.dodge = 1.2;
        const k = (Math.sign(w) || 1) * 4.6;
        m.px = c * k;
        m.pz = -s * k;
      }
    }
  }
  slide(m, dx, dz) {
    const W = this.W,
      ok = (x, z) => {
        const h = W.floor(x, z, m.y);
        return h != null && abs(h - m.y) < .7 && !W.hit(x, z, .22, m.y) && !W.prop(x, z, .2) && !this.block(x, z, .22, m.y, m);
      };
    if (ok(m.x + dx, m.z + dz)) {
      m.x += dx;
      m.z += dz;
      return 1;
    }
    for (const a of [.6, -.6, 1.15, -1.15]) {
      const q = m.id & 1 ? a : -a, c = cos(q), s = sin(q), ex = (dx * c - dz * s) * .8, ez = (dx * s + dz * c) * .8;
      if (ok(m.x + ex, m.z + ez)) {
        m.x += ex;
        m.z += ez;
        return .5;
      }
    }
    return 0;
  }
  move(m, dt, he, foot) {
    if (m.ride) {
      m.x = m.ride.x;
      m.z = m.ride.z;
      m.y = m.ride.y;
      m.yaw = m.ride.yaw;
      return;
    }
    const E = this.eye, d = hypot(m.x - E[0], m.z - E[2]);
    m.d = d;
    if (!m.keep && (d > 96 || (d > 76 && random() < dt * .25 && !this.G.R.act.sees(m.x, m.y + 1, m.z, 2)))) {
      m.dead = 1;
      return;
    }
    if (m.dodge) m.dodge = max(0, m.dodge - dt);
    m.bump = max(0, m.bump - dt);
    let want = 0, ty = null;
    const hx = he.x - m.x, hz = he.z - m.z, hd = foot && abs(he.y - m.y) < 1.5 ? hypot(hx, hz) : 99;
    if (m.st === 'walk') {
      if (!m.q.length) m.plan?.();
      const t = m.q[0];
      if (t) {
        const dx = t[0] - m.x, dz = t[1] - m.z, l = hypot(dx, dz);
        if (l < .55) m.q.shift();
        else {
          ty = atan2(dx, dz);
          want = m.sp;
          m.stuck = (m.stuck || 0) + dt;
          if (l < (m.best ?? 1e9) - .3 || m.bt !== t) {
            m.best = l;
            m.bt = t;
            m.stuck = 0;
          }
          if (m.stuck > 3.5) {
            m.q.shift();
            m.stuck = 0;
            if (random() < .3) { m.q.length = 0; }
          }
        }
      }
      if (m.talk) {
        ty = atan2(hx, hz);
        want = 0;
        if ((m.talk -= dt) <= 0) m.talk = 0;
      }
      if (!m.jog && d < 40 && random() < dt * .012) {
        this.idle(m, pick(['text', 'phone', 'photo']));
        m.t = rr(5, 12);
        m.back2 = 1;
      }
    }
    else if (m.st === 'stay') {
      if (m.talk) {
        ty = atan2(hx, hz);
        if ((m.talk -= dt) <= 0) {
          m.talk = 0;
          ty = m.yaw0 ?? null;
        }
      } else if (m.back2 && (m.t -= dt) < 0) {
        m.st = 'walk';
        m.b.act = null;
        m.back2 = 0;
      }
    }
    else if (m.st === 'flee') {
      m.t -= dt;
      want = m.kid ? 3.6 : 4.4;
      ty = atan2(m.x - m.away[0], m.z - m.away[1]) + sin(m.id + m.t) * .4;
      if (m.t < 0) {
        m.st = m.plan ? 'walk' : 'stay';
        m.q.length = 0;
        m.hp = max(m.hp, 2);
      }
    }
    else if (m.st === 'chase') {
      want = m.want || 0;
      ty = m.ty ?? null;
    }
    else if (m.st === 'fight') {
      const q = this.G.fight.foe(m, dt, he, hx, hz, hd);
      ty = q[0];
      want = q[1];
    }
    else if (m.st === 'fall') {
      m.ft += dt;
      m.fv = max(0, m.fv - 8 * dt);
      if (m.fv > .1) this.slide(m, sin(m.fd) * m.fv * dt, cos(m.fd) * m.fv * dt);
      const k = m.out ? 0 : ss(2.4, 3.6, m.ft);
      m.b.fallen(dt, k, m.back, max(0, 1 - m.ft * 1.6));
      if (m.ft > 3.7 && !m.out) {
        m.b.fade(.2);
        m.v = 0;
        if (m.cop) {
          m.st = 'chase';
          m.hp = 4;
        } else if ((m.foe || m.retaliateUntil > this.G.clock) && m.hp > 0) {
          m.st = 'fight';
          m.t = 20;
        } else if (m.foe) {
          m.st = 'flee';
          m.t = 12;
          m.away = [he.x, he.z];
          m.foe = 0;
          this.G.beaten?.(m);
        } else {
          m.hp = 3;
          this.flee(m, he.x, he.z);
          this.say(m, pick(SAY.after), 2.6);
        }
      }
      return;
    }
    if (m.px || m.pz) {
      this.slide(m, m.px * dt, m.pz * dt);
      const k = exp(-dt * 5);
      m.px *= k;
      m.pz *= k;
      if (hypot(m.px, m.pz) < .1) m.px = m.pz = 0;
    }
    if (foot && he.st === 'foot' && hd < .52 && m.st !== 'sit' && !m.job) {
      const k = (.52 - hd) / max(hd, .05);
      this.slide(m, -hx * k, -hz * k);
      if (!m.bump && he.v > 1.6 && m.st !== 'fight') {
        m.bump = 3;
        if (he.v > 4.5) {
          this.drop(m, [sin(he.yaw), cos(he.yaw)], 1.6);
          he.v *= .5;
          he.b.play('push', .4);
          this.say(m, pick(SAY.hit), 2.6);
        } else {
          m.b.play('flinch', .55, { s: 1 });
          this.say(m, pick(SAY.bump), 2.4);
        }
      }
    }
    if (m.st === 'sit') return;
    if (want && m.st === 'walk')
      for (const o of this.men) {
        if (o === m || o.ride) continue;
        const ax = o.x - m.x, az = o.z - m.z;
        if (abs(ax) > 1.3 || abs(az) > 1.3) continue;
        const l = hypot(ax, az);
        if (l < 1.1 && l > .01 && ax * sin(m.yaw) + az * cos(m.yaw) > 0) {
          ty += (ax * cos(m.yaw) - az * sin(m.yaw) > 0 ? -1 : 1) * .7 * (1.1 - l);
          if (l < .45) want *= .4;
        }
      }
    if (ty != null) {
      const da = wrap(ty - m.yaw);
      m.turn = clamp(da * 5, -4.5, 4.5);
      m.yaw += m.turn * dt;
      if (abs(da) > 1.2) want *= .3;
    } else m.turn = 0;
    const v0 = m.v;
    m.v += clamp(want - m.v, -9 * dt, 5 * dt);
    m.acc = (m.v - v0) / max(dt, .001);
    if (m.v > .02) {
      const k = d < 65 ? this.slide(m, sin(m.yaw) * m.v * dt, cos(m.yaw) * m.v * dt) : (m.x += sin(m.yaw) * m.v * dt, m.z += cos(m.yaw) * m.v * dt, 1);
      if (!k) {
        m.v *= .7;
        if (m.st === 'flee') m.away = [m.x + sin(m.yaw + rr(-1, 1)), m.z + cos(m.yaw + rr(-1, 1))];
      }
      const h = d < 65 || (m.fc = (m.fc || 0) + 1) % 9 === 0 ? this.W.floor(m.x, m.z, m.y) : null;
      if (h != null) m.y = lerp(m.y, h, 1 - exp(-dt * 12));
    }
  }
  draw(A, dt, env) {
    const V = this.G.V, c = V.pos, he = this.G.hero, far = { low: 60, med: 80, high: 105, ultra: 140 }[this.G.R.qn] || 80;
    for (const r of this.rides) {
      if (r.gone) continue;
      const d = hypot(r.x - c[0], r.z - c[2]);
      if (d > 230) continue;
      r.on = r.on || !!r.ai;
      r.draw(A, env.night);
      r.lights(A, env.night);
      if (d < 90) r.shade(A);
    }
    for (const m of this.men) {
      const x = m.x, z = m.z, d = hypot(x - c[0], z - c[2], c[1] - m.y), b = m.b;
      if (d > (m.ride ? far * 1.25 : far)) continue;
      const vis = A.sees(x, m.y + .9, z, 1.4), sh = d < 30;
      if (!vis && !sh) {
        m.acc2 = (m.acc2 || 0) + dt;
        continue;
      }
      if (m.ride) {
        const at = A.put(m.k, x, m.y, z);
        if (at < 0) return;
        b.sit(dt, seat(m.ride, m.who, { hold: m.who }));
        b.solve(A.D, at, m.ride.M, dt);
        pal(A.D, at, m.P, m.mask);
        continue;
      }
      const at = A.put(m.k, x, m.y, z);
      if (at < 0) return;
      if (m.st === 'sit') {
        const h = m.h, lo = h < .4;
        b.sit(dt, {
          seat: [0, h + .10, -.02],
          back: lo ? .24 : .02,
          feet: lo ? [[.17, .095, .40, 0], [-.17, .095, .34, 0]] : [[.12, .095, .44, 0], [-.12, .095, .38, 0]],
          hands: lo ? [[.16, .60, .34, .4], [-.16, .60, .34, .4]] : [[.13, .66, .34, .4], [-.13, .66, .34, .4]],
          knee: lo ? .35 : .2
        });
        if (m.act0) {
          const w = sin(b.t * .8 + m.id) > (m.act0 === 'talk' ? .2 : -.9);
          if (w) {
            const t = b.t;
            if (m.act0 === 'talk') {
              b.h[1][0] = -.22;
              b.h[1][1] = h + .42 + .08 * sin(t * 2.6);
              b.h[1][2] = .34;
            } else {
              b.h[1][0] = -.06;
              b.h[1][1] = h + .50;
              b.h[1][2] = .30;
            }
          }
        }
        b.look[0] = m.act0 === 'talk' ? sin(b.t * .5 + m.id) * .6 : 0;
        b.look[1] = m.act0 === 'text' ? -.35 : 0;
      } else {
        const gd = m.st === 'fight' && !m.fs?.stag ? 1 : 0;
        if (gd || b.guard > .01) {
          b.guard = lerp(b.guard || 0, gd, 1 - exp(-dt * 9));
          b.block = lerp(b.block || 0, m.fs?.up > 0 ? 1 : 0, 1 - exp(-dt * 18));
        }
        if (m.st !== 'fall') {
          b.foot(dt, { v: m.v, turn: m.turn, acc: m.acc || 0 });
          b.acts(dt);
        }
        const hd = hypot(he.x - x, he.z - z);
        if (hd < 4.5 && m.st !== 'fall') {
          const a = wrap(atan2(he.x - x, he.z - z) - m.yaw);
          b.look[0] = abs(a) < 1.5 ? clamp(a, -.95, .95) : 0;
        } else b.look[0] = 0;
      }
      headM(m.yaw, 0, 0, [0, 0, 0], m.M);
      if (m.size !== 1) for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) m.M[i] *= m.size;
      b.solve(A.D, at, m.M, dt);
      pal(A.D, at, m.P, m.mask);
      if (d < 45) A.shade(x, m.y + .022, z, 0, .40, .40, .58);
    }
  }
}
