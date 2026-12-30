// The law: stars for trouble, patrols that chase on wheels, on foot and on the river, and how to shake them off.
import { waterAt } from './drive.js';
import { route, smooth, nearRoad } from './route.js';
import { clamp, lerp } from './util.js';
import { SAY } from './say.js';
const { sin, cos, abs, min, max, hypot, atan2, PI, random, ceil } = Math,
  wrap = a => {
    a = (a + PI) % (2 * PI);
    return a < 0 ? a + PI : a - PI;
  },
  pick = a => a[random() * a.length | 0],
  $ = s => document.querySelector(s);
const WANT = [0, 1, 2, 3, 5, 6], CAP = [0, 12.5, 15, 18, 21, 24];
export class Cops {
  constructor(G) {
    this.G = G;
    this.heat = 0;
    this.pun = 0;
    this.units = [];
    this.unseen = 0;
    this.last = null;
    this.wait = 0;
    this.grab = 0;
    this.t = 0;
    this.safe = 0;
    G.stole = r => this.crime(r.K.type === 'car' ? 1 : .8, 'Chủ xe gọi công an rồi!');
    G.hitman = (m, car) => {
      if (m.foe || m.cast) return;
      if (m.cop) this.crime(this.heat < 1 ? 2 : .7, 'Đánh công an là căng rồi!');
      else if (car) this.crime(this.heat < 1 ? 1 : .6, 'Tông người ta rồi, công an tới!');
      else {
        this.pun += .34;
        if (this.heat > 0) this.crime(.16);
        else if (this.pun >= .95) this.crime(1, 'Có người báo công an!');
      }
    };
  }
  get stars() { return this.heat <= 0 ? 0 : clamp(ceil(this.heat - .001), 1, 5); }
  get off() {
    const c = this.G.quest?.cur;
    return !!(c?.s?.race || c?.s?.follow || c?.s?.fight) || this.G.quest?.fainting || this.safe > 0;
  }
  crime(n, why) {
    if (this.off) return;
    const a = this.stars;
    this.heat = min(5, this.heat + n);
    const h = this.G.hero;
    this.last = [h.x, h.z];
    this.unseen = 0;
    const b = this.stars;
    if (b > a) {
      if (!a) this.wait = 2.2;
      this.pop = 1;
      this.G.snd?.('rot', .6);
      if (why) this.G.ui.toast(why, 2600);
    }
    this.hud(1);
  }
  clear(quiet) {
    this.heat = 0;
    this.pun = 0;
    this.grab = 0;
    this.unseen = 0;
    this.last = null;
    for (const u of this.units) this.dismiss(u);
    this.units = [];
    this.hud(1);
    if (!quiet) this.G.ui.toast('Cắt đuôi được rồi! Từ từ mà đi nghen', 3000);
  }
  // send a unit home: people get back on, then it fades out of the picture once nobody looks
  dismiss(u) {
    u.gone = 1;
    const r = u.r;
    if (r && !r.gone && r !== this.G.hero.ride) {
      r.siren = 0;
      r.rider = null;
      r.keep = 0;
      r.gone = !this.G.R.act.sees(r.x, r.y + 1, r.z, 3) || hypot(r.x - this.G.V.pos[0], r.z - this.G.V.pos[2]) > 70 ? 1 : 0;
      r.stale = 1;
      r.on = false;
    }
    for (const m of u.men) {
      if (m.ride) {
        if (m.ride.gone) {
          m.dead = 1;
          continue;
        }
        this.off1(u, m);
      }
      m.cop = 0;
      m.keep = 0;
      m.st = 'flee';
      m.t = 60;
      const h = this.G.hero;
      m.away = [h.x, h.z];
      m.sp = 1.4;
    }
  }
  off1(u, m) {
    const r = u.r,
      s = m.who ? -1 : 1,
      p = r.at((r.K.half[0] + .5) * s, 0, .2 - .4 * m.who),
      q = this.G.quest.spot(p[0], p[2], r.y);
    m.ride = null;
    m.x = q[0];
    m.y = q[1];
    m.z = q[2];
    m.yaw = r.yaw;
    m.b.fade(.3);
    m.st = 'chase';
    m.want = 0;
    m.v = 0;
  }
  man(x, z, yaw) {
    const m = this.G.town.make(pick(['nam1', 'nam2', 'nam1']), x, z, yaw);
    m.keep = 1;
    m.cop = 1;
    m.st = 'chase';
    m.hp = 5;
    m.size = 1.02;
    m.P[1] = [.20, .27, .09];
    m.P[2] = [.14, .19, .07];
    m.P[5] = [.02, .02, .02];
    m.P[6] = [.86, .86, .84];
    m.mask = 2;
    return m;
  }
  unit(x, z, yaw, kind) {
    const T = this.G.town, r = T.add(kind, x, z, yaw, kind === 'volai' ? [.10, .22, .42] : [.82, .83, .84]);
    r.keep = 1;
    r.cop = 1;
    r.siren = 1;
    r.on = true;
    if (kind === 'volai') r.y = -1.3;
    const u = { r, men: [], pt: 0, i: 0, P: null, bad: 0, stop: 0, t: 0 };
    const n = kind === 'copbike' ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const m = this.man(x, z, yaw);
      m.ride = r;
      m.who = i;
      u.men.push(m);
    }
    r.rider = u.men[0];
    this.units.push(u);
    return u;
  }
  // where a patrol may turn up: on a street, out of sight, or anywhere on the open water
  spawn() {
    const G = this.G,
      h = G.hero,
      T = G.town,
      W = G.W,
      st = this.stars,
      wet = h.st === 'swim' || h.ride?.K.type === 'boat',
      sees = (x, z) => G.R.act.sees(x, 1, z, 3);
    if (wet) {
      for (let i = 0; i < 14; i++) {
        const a = random() * 6.283, d = 55 + random() * 60, x = h.x + sin(a) * d, z = h.z + cos(a) * d;
        if (waterAt(W, x, z) && waterAt(W, x + 5, z) && waterAt(W, x - 5, z) && waterAt(W, x, z + 5) && waterAt(W, x, z - 5) && (d > 85 || !sees(x, z))) {
          this.unit(x, z, atan2(h.x - x, h.z - z), 'volai');
          return;
        }
      }
    }
    const N = T.traffic.near;
    for (let i = 0; i < 26 && N.length; i++) {
      const e = pick(N)[0];
      if (e.hw < 2.6 || e.cls > 6 || e.h || e.L < 14 || e.custom) continue;
      const k = 1 + (random() * (e.n - 1) | 0),
        f = random(),
        x = lerp(e.x[k - 1], e.x[k], f),
        z = lerp(e.z[k - 1], e.z[k], f),
        d = hypot(x - h.x, z - h.z);
      if (d < 62 || d > 150 || (d < 120 && sees(x, z))) continue;
      if (T.rides.some(o => !o.gone && hypot(o.x - x, o.z - z) < 7)) continue;
      const u0 = e.x[k] - e.x[k - 1],
        w0 = e.z[k] - e.z[k - 1],
        s = u0 * (h.x - x) + w0 * (h.z - z) > 0 ? 1 : -1,
        bike = st < 2 || (st < 4 && random() < .45) || e.hw < 3.2;
      if (W.hit(x, z, 1.4, 0) || W.prop(x, z, 1.2)) continue;
      this.unit(x, z, atan2(u0 * s, w0 * s), bike ? 'copbike' : 'cop');
      return;
    }
  }
  // two cars across the street ahead of you
  block() {
    const G = this.G, h = G.hero, r = h.ride;
    if (!r || r.K.type === 'boat' || abs(r.v) < 8 || this.units.some(u => u.bar)) return;
    const f = r.f, n = nearRoad(G.city, h.x + f[0] * 120, h.z + f[1] * 120, 1);
    if (!n || n.d > 25 || n.e.hw < 3.4 || n.e.h || n.e.custom) return;
    const yaw = atan2(n.ux, n.uz) + PI / 2, w = n.e.hw * .5;
    for (const s of n.e.hw > 4.6 ? [1, -1] : [0]) {
      const x = n.x - n.uz * w * s, z = n.z + n.ux * w * s;
      if (G.R.act.sees(x, 1, z, 2) && hypot(x - h.x, z - h.z) < 75) return;
      const u = this.unit(x, z, yaw + s * .25, 'cop');
      u.bar = 1;
      u.r.y = G.W.floor(x, z, 0) ?? 0;
      for (const m of u.men) this.off1(u, m);
      u.r.rider = null;
    }
  }
  clean(x0, z0, x1, z1, y) {
    const d = hypot(x1 - x0, z1 - z0), n = ceil(d / 2.2), W = this.G.W;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (W.hit(lerp(x0, x1, t), lerp(z0, z1, t), .12, y + .6)) return false;
    }
    return true;
  }
  step(dt) {
    const G = this.G, h = G.hero, st = this.stars;
    this.t += dt;
    this.safe = max(0, this.safe - dt);
    this.pun = max(0, this.pun - dt * .03);
    for (const r of G.town.rides)
      if (r.stale && !r.rider && r !== h.ride && (hypot(r.x - h.x, r.z - h.z) > 70 && !G.R.act.sees(r.x, r.y + 1, r.z, 3))) r.gone = 1;
    if (G.P.mode !== 'walk') {
      if (st) this.clear(1);
      return;
    }
    if (!st) return;
    if (h.ride?.cop && !h.ride.taken) {
      h.ride.taken = 1;
      h.ride.stale = 0;
      h.ride.siren = 0;
      for (const u of this.units) if (u.r === h.ride) u.lost = 1;
      this.crime(1.4, 'Lấy luôn xe công an? Gan dữ!');
    }
    if (this.off) return;
    const T = this.seen ? [h.x, h.z] : this.last || [h.x, h.z];
    this.units = this.units.filter(u => {
      if (u.gone) return false;
      const x = u.lost || !u.r || u.r.gone ? u.men[0]?.x : u.r.x,
        z = u.lost || !u.r || u.r.gone ? u.men[0]?.z : u.r.z,
        d = hypot(x - h.x, z - h.z);
      u.d = d;
      if (x == null || d > 260 || ((u.bad > 3 || u.lost && !u.men.some(m => !m.dead)) && d > 45 && !G.R.act.sees(x, 1, z, 3)) || (u.bar && d > 170)) {
        this.dismiss(u);
        if (u.r && u.r !== h.ride) u.r.gone = 1;
        for (const m of u.men) if (d > 60) m.dead = 1;
        return false;
      }
      return true;
    });
    if ((this.wait -= dt) < 0) {
      this.wait = this.units.length ? 3.2 : .5;
      const n = this.units.filter(u => !u.bar).length;
      if (n < WANT[st] && this.unseen < 6 && (!this.last || hypot(h.x - this.last[0], h.z - this.last[1]) < 130)) this.spawn();
      if (st >= 4 && random() < .4) this.block();
    }
    // can anybody see you
    if ((this.lt = (this.lt || 0) - dt) < 0) {
      this.lt = .3;
      this.seen = false;
      const eye = (x, z, y) => {
        const d = hypot(x - h.x, z - h.z);
        return d < 8 || d < (h.st === 'ride' ? 85 : 55) && abs(y - h.y) < 9 && this.clean(x, z, h.x, h.z, h.y);
      };
      for (const u of this.units) {
        if (!u.lost && u.r.rider && eye(u.r.x, u.r.z, u.r.y)) this.seen = true;
        for (const m of u.men)
          if (!m.ride && !m.dead && m.st === 'chase' && eye(m.x, m.z, m.y)) this.seen = true;
      }
    }
    if (this.seen) {
      this.unseen = 0;
      this.last = [h.x, h.z];
    } else {
      this.unseen += dt;
      if (this.unseen > (this.units.length ? 8 : 14) + st * 4) {
        const s = st;
        this.clear();
        G.quest.gain(0, 12 * s);
        return;
      }
    }
    let hold = 0;
    for (const u of this.units) hold = max(hold, this.act(u, dt, T));
    if (hold) {
      this.grab += dt * hold;
      if (h.st === 'foot') {
        h.v *= 1 - min(.5, dt * 5);
        if (this.grab > .3 && !this.told) {
          this.told = 1;
          G.ui.toast('Bị nắm rồi! Đánh lại hoặc chạy lẹ', 1800);
        }
      }
      if (this.grab > (h.st === 'fall' ? .8 : 1.7)) {
        this.told = 0;
        this.grab = 0;
        G.quest.caught(st);
        return;
      }
    } else {
      this.grab = max(0, this.grab - dt * 1.4);
      if (!this.grab) this.told = 0;
    }
    this.hud();
  }
  // one patrol, returns how hard it is holding you
  act(u, dt, T) {
    const G = this.G,
      h = G.hero,
      r = u.r,
      st = this.stars,
      riding = h.st === 'ride' ? h.ride : null,
      slow = !riding || abs(riding.v) < 1.6,
      wet = h.st === 'swim' || riding?.K.type === 'boat';
    let hold = 0;
    u.men = u.men.filter(m => !m.dead);
    const on = !u.lost && r.rider;
    if (on) {
      const d = hypot(r.x - h.x, r.z - h.z), boat = r.K.type === 'boat';
      if (boat) {
        this.sail(u, dt, T);
        if (this.seen && wet && d < 6.5 && (h.st === 'swim' || abs(riding.v) < 3)) hold = .75;
        else if (!wet && d > 60) u.bad = 9;
        return hold;
      }
      u.stop = this.seen && slow && d < 15 && !wet ? u.stop + dt : 0;
      if (!this.seen && hypot(r.x - T[0], r.z - T[1]) < 12 && !u.look) { u.look = 1; }
      if (this.seen) u.look = 0;
      if (u.stop > .15 && abs(r.v) < 5 || u.stop > 1.4) {
        for (const m of u.men) this.off1(u, m);
        r.rider = null;
        r.vx *= .3;
        r.vz *= .3;
        G.town.say(u.men[0], pick(SAY.cop), 2.6);
        return 0;
      }
      this.drive(u, dt, T, d);
      return 0;
    }
    // on foot
    for (const m of u.men) {
      if (m.st !== 'chase') continue;
      const dx = h.x - m.x,
        dz = h.z - m.z,
        d = hypot(dx, dz),
        t = this.seen ? [h.x, h.z] : T,
        away = riding && !slow || d > 30 || wet && d > 12;
      let to = t, sp = 5.5 + st * .12;
      const mine = !u.lost && !r.gone && r !== h.ride && !r.sunk;
      if (away && mine && !u.bar) {
        to = [r.x, r.z];
        sp = 5;
        const q = hypot(r.x - m.x, r.z - m.z);
        if (q < 2.4) {
          m.ride = r;
          m.b.fade(.3);
          m.st = 'stay';
          if (!u.men.some(o => !o.ride && o.st === 'chase')) {
            r.rider = u.men[0];
            r.on = true;
            u.pt = 0;
            u.stop = 0;
            u.bad = 0;
            u.men.forEach((o, i) => { if (o.ride) o.who = i; });
          }
          continue;
        }
      }
      const ax = to[0] - m.x, az = to[1] - m.z, l = hypot(ax, az), reach = abs(h.y - m.y) < 1.3;
      m.ty = atan2(ax, az);
      m.want = to === t && this.seen && d < (riding ? 1.9 : .95) ? 0 : l < 1.2 ? 0 : l < 2.5 ? 3 : sp;
      if (m.stk > 1.2) {
        m.ty += m.id & 1 ? 1.2 : -1.2;
        if (m.stk > 2.2) m.stk = 0;
      }
      m.stk = m.want > 1 && m.v < .8 ? (m.stk || 0) + dt : max(0, (m.stk || 0) - dt);
      if (this.seen && slow && reach && d < (riding ? 2.7 : 1.25) && h.st !== 'climb') {
        hold += h.v > 4.5 && h.st === 'foot' ? .5 : 1;
        m.ty = atan2(dx, dz);
        if (!m.b.act) m.b.play('push', .8, { in: .15 });
      }
    }
    return min(hold, 1.7);
  }
  drive(u, dt, T, d) {
    const G = this.G, r = u.r, h = G.hero, st = this.stars, hv = h.st === 'ride' ? h.ride : null;
    u.t += dt;
    if (u.back > 0) {
      u.back -= dt;
      r.step(dt, { gas: -1, turn: u.bt, hb: 0 }, G.W, G.town.rides);
      return;
    }
    const L = hypot(T[0] - r.x, T[1] - r.z);
    if ((u.pt -= dt) < 0) {
      u.pt = L > 70 ? 1.8 : .8;
      if (L > 34 || !this.clean(r.x, r.z, T[0], T[1], r.y)) {
        const P = route(G.city, r.x, r.z, T[0], T[1], false);
        u.P = smooth(P, 1.5, 3);
        u.P.push(T);
        u.i = 0;
        let b = 1e9;
        for (let i = 0; i < min(14, u.P.length); i++) {
          const q = hypot(u.P[i][0] - r.x, u.P[i][1] - r.z);
          if (q < b) {
            b = q;
            u.i = i;
          }
        }
      } else u.P = null;
    }
    let tx = T[0], tz = T[1], bend = 0;
    if (u.P) {
      const P = u.P, La = 4.5 + abs(r.v) * .5;
      while (u.i < P.length - 1 && hypot(P[u.i][0] - r.x, P[u.i][1] - r.z) < La) u.i++;
      tx = P[u.i][0];
      tz = P[u.i][1];
      const q = P[min(P.length - 1, u.i + 5)];
      bend = abs(wrap(atan2(q[0] - tx, q[1] - tz) - atan2(tx - r.x, tz - r.z)));
    } else if (hv) {
      tx += hv.vx * .5;
      tz += hv.vz * .5;
    }
    const al = wrap(atan2(tx - r.x, tz - r.z) - r.yaw);
    let v = CAP[st] * (r.K.type === 'bike' ? .95 : 1) + (hv && st > 1 && d > 12 ? clamp((abs(hv.v) - CAP[st]) * .65, 0, 9) : 0);
    v = min(v, lerp(v, 5, clamp(abs(al) / 1.1, 0, 1)), lerp(v, 6.5, clamp((bend - .25) / 1.1, 0, 1)));
    if (!u.P) {
      if (!hv || abs(hv.v) < 2) v = min(v, max(0, (d - 6.5) * .9));
      else if (d < 14) v = min(v, abs(hv.v) + 3.5);
    }
    if (!this.seen && L < 9) v = 0;
    const gas = r.v < v - .3 ? 1 : r.v > v + 1.2 ? -1 : 0;
    r.step(dt, { gas, turn: clamp(al * 2.1, -1, 1), hb: v < .3 ? 1 : 0, boost: 1 }, G.W, G.town.rides);
    if (r.hit && r.hit.v > 3) G.snd?.('crash', r.hit.v * .7);
    if (v > 1.5 && abs(r.v) < .7) {
      u.stk = (u.stk || 0) + dt;
      if (u.stk > 1.1) {
        u.stk = 0;
        u.back = 1.1;
        u.bt = -Math.sign(al || 1);
        u.bad++;
        u.pt = 0;
      }
    } else {
      u.stk = 0;
      if (abs(r.v) > 6) u.bad = max(0, u.bad - dt * .3);
    }
    G.town.mow2(r);
  }
  sail(u, dt, T) {
    const G = this.G, r = u.r, W = G.W, d = hypot(T[0] - r.x, T[1] - r.z), a0 = atan2(T[0] - r.x, T[1] - r.z);
    let best = a0;
    for (const q of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.6, -1.6, 2.3, -2.3]) {
      const a = a0 + q;
      let ok = true;
      for (let l = 4; l <= min(18, max(5, d)); l += 3.5)
        if (!waterAt(W, r.x + sin(a) * l, r.z + cos(a) * l)) {
          ok = false;
          break;
        }
      if (ok) {
        best = a;
        break;
      }
    }
    const al = wrap(best - r.yaw), v = this.seen && d < 5 ? 0 : 12;
    r.step(dt, { gas: r.v < v ? 1 : r.v > v + 1 ? -.7 : 0, turn: clamp(al * 1.8, -1, 1) }, W, null);
    if (abs(r.v) < .4 && v) { u.bad += dt * .5; }
  }
  // ---- lights on the roof
  draw(A, env) {
    const t = performance.now() / 1000;
    for (const r of this.G.town.rides) {
      if (!r.cop || !r.siren || r.gone) continue;
      const b = (t * 3.2 + r.id * .37) % 1 < .5,
        y = r.K.type === 'car' ? r.K.C.top + .14 : r.K.type === 'boat' ? 1.5 : 1.36,
        w = r.K.type === 'car' ? .34 : .12,
        z = r.K.type === 'car' ? .1 : -.72,
        p = r.at(w, y, z),
        q = r.at(-w, y, z),
        k = .75 + 1.1 * env.night;
      A.lamp(...p, b ? 2.6 : .3, .06, .05, .55 * k);
      A.lamp(...q, .05, .16, b ? .3 : 2.8, .55 * k);
      if (env.night > .3) A.lamp(...r.at(0, y + .1, z), b ? 1.5 : .1, .08, b ? .12 : 1.6, 1.5);
    }
  }
  near() {
    let b = null, d = 1e9;
    for (const u of this.units)
      if (u.r && u.r.siren && !u.r.gone && u.r !== this.G.hero.ride) {
        const q = hypot(u.r.x - this.G.V.pos[0], u.r.z - this.G.V.pos[2]);
        if (q < d) {
          d = q;
          b = u.r;
        }
      }
    return b;
  }
  dots() {
    const o = [], f = (this.t * 3 | 0) & 1;
    for (const u of this.units) {
      if (!u.lost && u.r.rider) o.push([u.r.x, u.r.z, f ? '#4d8dff' : '#ff4a4a', 5]);
      else
        for (const m of u.men) if (!m.ride && !m.dead) o.push([m.x, m.z, f ? '#4d8dff' : '#ff4a4a', 3.5]);
    }
    return o;
  }
  hud(force) {
    const st = this.stars, hid = st && this.unseen > 1.5 ? 1 : 0, k = st + '.' + hid + '.' + (this.pop ? 1 : 0);
    if (!force && k === this.hk) return;
    this.hk = k;
    const e = $('#wanted');
    e.hidden = !st;
    if (e.children.length !== 5) e.innerHTML = '<i></i>'.repeat(5);
    for (let i = 0; i < 5; i++) e.children[i].className = i < st ? 'on' : '';
    e.classList.toggle('lost', !!hid);
    if (this.pop) {
      this.pop = 0;
      e.animate?.([{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
  }
}
