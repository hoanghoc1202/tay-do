// Hand to hand: punch and kick chains, guard, parry, dodge, flying kick, and opponents who guard, circle and wait their turn.
import { clamp, lerp } from './util.js';
const { sin, cos, atan2, hypot, min, max, abs, exp, PI, random } = Math,
  wrap = a => a - PI * 2 * Math.round(a / PI / 2),
  rr = (a, b) => a + random() * (b - a),
  pick = a => a[random() * a.length | 0],
  $ = s => document.querySelector(s);
import { SAY } from './say.js';
import { memorialQuiet } from './ninhkieu.js';
const quiet = o => memorialQuiet(o.x, o.z) < 0;
// d = length, at = share of it when the blow lands, r = reach, p = power, push = shove, down = puts them on the floor
const MV = {
  jab: { d: .34, at: .36, r: 1.0, p: .75, push: 1.4 },
  cross: { d: .38, at: .36, r: 1.05, p: 1, push: 1.9 },
  hook: { d: .44, at: .36, r: .95, p: 1.15, push: 2.2 },
  upper: { d: .58, at: .40, r: .95, p: 1.8, push: 2.6, end: 1, down: 1 },
  kick: { d: .56, at: .42, r: 1.2, p: 1.2, push: 4.2, gut: 1 },
  round: { d: .62, at: .44, r: 1.2, p: 1.6, push: 3.4 },
  spin: { d: .82, at: .52, r: 1.3, p: 2.3, push: 4.5, end: 1, down: 1 },
  fly: { d: .62, at: .3, r: 1.35, p: 2.1, push: 5, end: 1, down: 1 },
  ram: { d: .55, at: .28, r: 1.15, p: 1.5, push: 4.5, end: 1, down: 1 },
  sweep: { d: .6, at: .42, r: 1.2, p: .8, push: 1.2, end: 1, down: 1 }
};
const P = ['jab', 'cross', 'hook', 'upper'], Q = ['kick', 'round', 'spin'];
export class Fight {
  constructor(G) {
    this.G = G;
    this.n = 0;
    this.last = -9;
    this.buf = null;
    this.lh = {};
    this.ts = 1;
    this.stop = 0;
    this.slow = 0;
    this.combo = 0;
    this.ct = 0;
    this.safe = 0;
    this.up = -9;
    this.boost = 0;
    this.cd = 0;
    this.lift = 0;
  }
  busy(n) { return n in MV; }
  get on() {
    const c = this.G.clock;
    if (this.oc !== c) {
      this.oc = c;
      const h = this.G.hero;
      this.near = this.G.town.men.filter(m => m.st === 'fight' && hypot(m.x - h.x, m.z - h.z) < 9);
    }
    return this.near.length > 0;
  }
  hush(t = 'Khu tượng đài là chỗ trang nghiêm, không đánh nhau ở đây') {
    if (this.G.clock - (this.hs ?? -9) < 3) return;
    this.hs = this.G.clock;
    this.G.ui.toast(t, 2400);
  }
  // short freeze on contact, slow motion on a clean finish or a parry
  time(dt) {
    this.stop = max(0, this.stop - dt);
    this.slow = max(0, this.slow - dt);
    const g = this.stop > 0 ? .06 : this.slow > 0 ? .32 : 1;
    this.ts = g < this.ts ? g : lerp(this.ts, g, 1 - exp(-dt * 14));
    return this.ts > .985 ? this.ts = 1 : this.ts;
  }
  input(I, dt) {
    const h = this.G.hero, b = h.b, L = this.lh, lock = I.lock, c = this.G.clock;
    this.cd = max(0, this.cd - dt);
    this.safe = max(0, this.safe - dt);
    this.boost = max(0, this.boost - dt);
    if (!h.air) this.lift = 0;
    if (!lock) {
      if (I.hit && !L.hit) this.hit('p');
      if (I.kick && !L.kick) this.hit('k');
      if (I.dodge && !L.dodge) this.dodge(I);
      if (I.block && !L.block) this.up = c;
    }
    L.hit = I.hit;
    L.kick = I.kick;
    L.dodge = I.dodge;
    L.block = I.block;
    const a = b.act,
      bz = a && this.busy(a.name),
      blk = I.block && !lock && !h.air && !bz && h.st1 > 1 && !(this.broke > c);
    this.blocking = blk;
    if (this.buf && (!a || !bz || a.t > a.d * (MV[a.name].at + .24))) {
      const k = this.buf;
      this.buf = null;
      if (c - this.bt < .45) this.go(k);
    }
    const st = blk || this.on && h.v < 4 || c - this.last < 1.6 && h.v < 3;
    b.guard = lerp(b.guard || 0, st ? 1 : 0, 1 - exp(-dt * (st ? 13 : 6)));
    if (b.guard < .01) b.guard = 0;
    b.block = lerp(b.block || 0, blk ? 1 : 0, 1 - exp(-dt * 20));
    // keep facing the opponent
    if ((this.on || blk) && !bz && h.v < 3.2 && !h.air) {
      const w = blk && this.on && this.near.filter(m => m.fs?.w > 0 && hypot(m.x - h.x, m.z - h.z) < 2.4).sort((a, b) => a.fs.w - b.fs.w)[0],
        t = w || this.aim(3.4, null),
        k = w ? 16 : 9;
      if (t && (t.st === 'fight' || blk))
        h.yaw += clamp(wrap(atan2(t.x - h.x, t.z - h.z) - h.yaw) * k, -k, k) * dt;
    }
    if ((this.ct -= dt) < 0 && this.combo) {
      this.combo = 0;
      $('#combo').style.opacity = 0;
    }
  }
  hit(k) {
    if (this.G.hero.st === 'foot' && quiet(this.G.hero)) return this.hush();
    if (this.G.loose.hold) return this.G.loose.throw();
    const h = this.G.hero, a = h.b.act;
    if (h.st !== 'foot') return;
    if (a && this.busy(a.name)) {
      this.buf = k;
      this.bt = this.G.clock;
      return;
    }
    if (a?.name === 'dodge' && a.t < a.d * .6) {
      this.buf = k;
      this.bt = this.G.clock;
      return;
    }
    this.go(k);
  }
  // whoever the player most likely means
  aim(R, I) {
    const G = this.G,
      h = G.hero,
      d = I === undefined ? h.walkTo ? this.dir() : null : null,
      yaw = d ? atan2(d[0], d[1]) : h.yaw;
    let b = null, q = 1e9;
    for (const m of G.town.men) {
      if (m.ride || m.st === 'fall' || abs(m.y - h.y) > 1.3 || quiet(m)) continue;
      const l = hypot(m.x - h.x, m.z - h.z);
      if (l > R) continue;
      const a = abs(wrap(atan2(m.x - h.x, m.z - h.z) - yaw));
      if (a > 1.9 && l > .9) continue;
      const s = l + a * .8 - (m.st === 'fight' ? 1.6 : 0) + (m.cast ? 1.5 : 0);
      if (s < q) {
        q = s;
        b = m;
      }
    }
    return b;
  }
  dir() {
    const I = this.G.I, h = this.G.hero;
    if (!I.f && !I.r) return null;
    const s = sin(h.cy), c = cos(h.cy);
    return [s * I.f - c * I.r, c * I.f + s * I.r];
  }
  go(k) {
    const G = this.G, h = G.hero, b = h.b, c = G.clock;
    if (h.st !== 'foot') return;
    if (quiet(h)) return this.hush();
    if (c - this.last > .95) this.n = 0;
    let n;
    if (h.air) {
      if (this.lift) return;
      n = 'fly';
    } else if (h.v > 4.6 && this.n === 0) n = k === 'k' ? 'fly' : 'ram';
    else if (this.blocking && k === 'k') n = 'sweep';
    else
      n = k === 'k' ? Q[this.n < 1 ? 0 : this.n < 3 ? 1 : 2] : P[min(3, this.n)];
    const M = MV[n], cost = n === 'jab' || n === 'cross' ? 2 : M.end ? 9 : 5;
    if (h.st1 < cost * .6) {
      if (random() < .5) G.ui.toast('Hết hơi rồi, thở chút đã', 1200);
      return;
    }
    h.st1 = max(0, h.st1 - cost);
    this.n = M.end ? 0 : this.n + 1;
    const slow = h.st1 < 15 ? 1.25 : 1, d = M.d * slow;
    this.last = c + d * .6;
    const t = this.aim(n === 'fly' || n === 'ram' ? 4 : 2.5), l = t ? hypot(t.x - h.x, t.z - h.z) : 9;
    if (t) {
      h.yaw += wrap(atan2(t.x - h.x, t.z - h.z) - h.yaw) * .92;
      const go = clamp(l - M.r * .86, -.2, 1.5);
      h.px = sin(h.yaw) * go * 8;
      h.pz = cos(h.yaw) * go * 8;
      if (t.st === 'fight') this.react(t);
    } else if (n !== 'fly') {
      h.px = sin(h.yaw) * 1.6;
      h.pz = cos(h.yaw) * 1.6;
    }
    if (n === 'fly') {
      this.lift = 1;
      if (!h.air) {
        h.vy = 3.1;
        h.air = true;
      }
      h.px += sin(h.yaw) * 5;
      h.pz += cos(h.yaw) * 5;
    }
    b.play(n, d, { in: .05, out: .14 });
    G.snd?.('swing', M.p > 1.4 ? 1.3 : 1);
    const id = this.id = (this.id || 0) + 1;
    G.after(d * M.at, () => {
      if (h.st !== 'foot' || b.act?.name !== n || this.id !== id) return;
      const f = [sin(h.yaw), cos(h.yaw)];
      this.strike(h.x + f[0] * M.r * .7, h.z + f[1] * M.r * .7, f, n, h.up.hit);
    });
  }
  // an opponent sees it coming
  react(m) {
    const s = m.fs ||= { up: 0 };
    if (s.stag > 0 || m.b.act && m.b.act.name !== 'wind') return;
    if (random() < (m.pow > 6 || m.cop ? .42 : .24)) s.up = rr(.45, .9);
  }
  strike(x, z, f, name, power = 1) {
    const G = this.G,
      T = G.town,
      he = G.hero,
      M = MV[name] || MV.cross,
      R = name === 'spin' || name === 'sweep' ? 1.25 : M.r * .82;
    let hit = 0;
    if (memorialQuiet(x, z) < 0) return false;
    const L = T.men.filter(m => !m.ride && !quiet(m) && m.st !== 'fall' && abs(m.y - he.y) < 1.5 && hypot(m.x - x, m.z - z) < R).sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z));
    const wide = name === 'spin' || name === 'sweep' || name === 'round';
    for (const m of wide ? L.filter((q, i) => !i || q.st === 'fight').slice(0, 3) : L.slice(0, 1)) {
      hit++;
      this.land(m, wide ? this.away(m, f) : f, name, M, power);
    }
    if (name !== 'fly' || !hit) {
      const o = G.loose.strike(x, z, f, min(1.5, M.p * .8 + .3));
      if (o && !hit) he.shake = min(1, he.shake + .12);
    }
    if (!hit) return false;
    this.stop = M.p > 1.4 ? .085 : .05;
    he.shake = min(1, he.shake + .10 + M.p * .09);
    this.combo++;
    this.ct = 2.4;
    const e = $('#combo');
    if (this.combo > 1) {
      e.innerHTML = this.combo + '<small>đòn liên tiếp</small>';
      e.style.opacity = 1;
      e.animate?.([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 160 });
    }
    return true;
  }
  away(m, f) {
    const h = this.G.hero, x = m.x - h.x, z = m.z - h.z, l = hypot(x, z) || 1;
    return [(x / l + f[0]) / 2, (z / l + f[1]) / 2];
  }
  land(m, f, name, M, power) {
    const G = this.G, T = G.town, he = G.hero, s = m.fs ||= { up: 0 };
    if (m.cast) {
      m.b.play('flinch', .5, { s: 1 });
      T.say(m, 'Thôi giỡn hoài!', 2);
      return;
    }
    const y = m.y + (name === 'sweep' ? .3 : name === 'kick' ? 1.05 : 1.45), back = this.facing(m, f) > -.2;
    m.last = G.clock;
    m.hp0 = max(m.hp0 || 0, m.hp);
    G.hitman?.(m);
    if (s.up > 0 && !back && name !== 'sweep') {
      G.snd?.('punch', .45, m);
      m.hp -= M.p * power * .15;
      m.px = f[0] * M.push * .8;
      m.pz = f[1] * M.push * .8;
      G.fx.sparks(m.x - f[0] * .3, y, m.z - f[1] * .3, 2, .35);
      s.up = M.p > 1.4 ? 0 : max(s.up, .25);
      s.show = G.clock;
      if (M.p > 1.4) this.stagger(m, .7);
      return;
    }
    const k = (this.boost > 0 ? 1.9 : 1) * (back ? 1.3 : 1);
    if (this.boost > 0) this.boost = 0;
    m.hp -= M.p * power * k;
    G.snd?.('punch', M.p > 1.4 ? 1.3 : 1, m);
    G.fx.dust(m.x - f[0] * .2, y - .1, m.z - f[1] * .2, M.p > 1.4 ? 5 : 3, [.85, .80, .72]);
    s.up = 0;
    s.show = G.clock;
    s.w = 0;
    const dead = m.hp <= 0;
    if (m.st === 'sit' || m.job) { T.drop(m, f, 1.6); } else if (dead || M.down) {
      T.drop(m, f, M.push * .8);
      if (dead) {
        m.ko = 1;
        if (this.on && this.near.filter(q => q !== m && q.hp > 0).length === 0) this.slow = .55;
      }
      if (M.p > 2) he.shake = min(1, he.shake + .2);
    } else {
      m.b.play(M.gut ? 'gut' : 'flinch', M.gut ? .6 : .42, { s: name === 'cross' || name === 'round' ? 1 : -1 });
      m.px = f[0] * M.push * 1.5;
      m.pz = f[1] * M.push * 1.5;
      s.stag = M.gut ? .55 : .38;
    }
    if (m.cop) G.cops.grab = 0;
    else if (!dead && m.st !== 'fall' && m.st !== 'fight') {
      if (!m.fem && !m.kid && m.name !== 'tay' && (m.id % 3 === 0 || m.foe)) {
        m.st = 'fight';
        m.t = 14;
        m.q.length = 0;
      } else T.flee(m, he.x, he.z);
    }
    if (random() < .6) T.say(m, pick(m.cop ? SAY.cop : m.foe ? SAY.foe : SAY.hurt), 2.2);
    T.panic(m.x, m.z, 11, m);
  }
  facing(m, f) { return sin(m.yaw) * f[0] + cos(m.yaw) * f[1]; }
  stagger(m, d) {
    const s = m.fs ||= { up: 0 };
    s.stag = d;
    s.w = 0;
    s.up = 0;
    m.b.play('stag', d + .15, { in: .06 });
  }
  dodge() {
    const G = this.G, h = G.hero, b = h.b;
    if (h.st !== 'foot' || h.air || this.cd > 0 || h.st1 < 8) return;
    const a = b.act;
    if (a && this.busy(a.name) && a.t < a.d * MV[a.name].at) return;
    const w = this.dir(), t = this.aim(3.4, null), l = w ? hypot(w[0], w[1]) : 1;
    let d = w ? [w[0] / l, w[1] / l] : [-sin(h.yaw), -cos(h.yaw)];
    if (!w && !t && !this.on) d = [sin(h.yaw), cos(h.yaw)];
    h.st1 -= 8;
    this.cd = .5;
    this.safe = .36;
    this.buf = null;
    this.id = (this.id || 0) + 1;
    if (!t && !this.on) h.yaw = atan2(d[0], d[1]);
    const s = sin(h.yaw), c = cos(h.yaw);
    h.px = d[0] * 14.5;
    h.pz = d[1] * 14.5;
    b.play('dodge', .46, { in: .05, x: clamp(d[0] * c - d[1] * s, -1, 1), z: d[0] * s + d[1] * c });
    G.snd?.('swing', .6);
    G.fx.dust(h.x, h.y, h.z, 3);
    if (this.near?.some(m => m.fs?.w > 0 && m.fs.w < .32 && hypot(m.x - h.x, m.z - h.z) < 2)) {
      this.slow = .5;
      this.boost = 1.6;
      this.word('Né đẹp');
    }
  }
  word(t) {
    const e = $('#combo');
    e.innerHTML = '<small style="font-size:20px">' + t + '</small>';
    e.style.opacity = 1;
    this.ct = 1;
    this.combo ||= 1;
  }
  // ---- opponents. gives back [heading, speed]
  foe(m, dt, he, hx, hz, hd) {
    const G = this.G, T = G.town, s = m.fs ||= { up: 0 }, ty = atan2(hx, hz);
    m.hp0 = max(m.hp0 || 0, m.hp);
    m.t -= dt;
    s.up = max(0, (s.up || 0) - dt);
    if (s.stag > 0) {
      s.stag -= dt;
      return [null, 0];
    }
    if (m.t < 0 && !m.foe || hd > 22 || he.st === 'fall') {
      if (!m.foe || hd > 40) {
        m.st = m.plan ? 'walk' : 'stay';
        if (hd > 22 && !m.foe) m.hp = 3;
      }
    }
    if (quiet(he) || quiet(m)) { // no blows on the memorial square: passers-by calm down, mission foes wait outside
      s.w = s.tk = 0;
      if (!m.foe) {
        m.st = m.plan ? 'walk' : 'stay';
        m.hp = max(m.hp, 3);
        return [null, 0];
      }
      return [ty, quiet(he) ? 0 : hd > 1.6 ? 2.2 : 0];
    }
    if (s.w > 0) {
      s.w -= dt;
      if (s.w <= 0) this.blow(m, s.n, he);
      return [ty, hd > 1.05 ? 1.6 : 0];
    }
    const L = T.men.filter(q => q.st === 'fight'), turn = L.filter(q => q !== m && q.fs?.tk && !(q.fs.stag > 0)).length;
    if (hd < 3.2 && !s.tk && turn < 2 && he.st !== 'fall' && (s.rest = (s.rest ?? rr(.2, .7)) - dt) < 0) {
      s.tk = 1;
      s.tt = 3;
    }
    if (s.tk && ((s.tt -= dt) < 0 || hd > 4)) {
      s.tk = 0;
      s.rest = rr(.5, 1.4);
    }
    if (!s.tk && hd < 3.4) {
      s.side ??= m.id & 1 ? 1 : -1;
      if (random() < dt * .35) s.side *= -1;
      const v = .9 * s.side, r = (hd - 2.1) * 1.4;
      if (!T.slide(m, (cos(m.yaw) * v + sin(m.yaw) * r) * dt, (-sin(m.yaw) * v + cos(m.yaw) * r) * dt)) s.side *= -1;
      for (const q of L)
        if (q !== m) {
          const x = m.x - q.x, z = m.z - q.z, l = hypot(x, z);
          if (l < 1.1 && l > .01) T.slide(m, x / l * dt, z / l * dt);
        }
      m.turn = v;
      return [ty, 0];
    }
    if (hd < 1.4 && s.tk && he.st === 'foot' && (m.cd = (m.cd || .35) - dt) < 0 && !m.b.act) {
      m.cd = rr(.35, .9);
      s.n = pick(m.pow > 6 ? ['cross', 'hook', 'round'] : ['jab', 'cross', 'hook', 'kick']);
      s.w = s.w0 = rr(.34, .52);
      m.b.play('wind', s.w + .12, { in: .1, out: .06 });
    }
    return [ty, hd > 1.1 ? hd > 4 ? 4.6 : 2.2 : 0];
  }
  blow(m, n, he) {
    const G = this.G, M = MV[n], s = m.fs;
    m.b.play(n, M.d, { in: .04 });
    m.px = sin(m.yaw) * 1.8;
    m.pz = cos(m.yaw) * 1.8;
    G.after(M.d * M.at, () => {
      if (m.st !== 'fight' || s.stag > 0 || m.b.act?.name !== n || quiet(m) || quiet(he)) return;
      const d = hypot(he.x - m.x, he.z - m.z);
      s.tk = random() < .45 ? 1 : 0;
      s.rest = rr(.4, 1.1);
      if (d > M.r + .45 || he.st !== 'foot' || this.safe > 0) {
        G.snd?.('swing', .8, m);
        return;
      }
      const f = [sin(m.yaw), cos(m.yaw)], face = sin(he.yaw) * f[0] + cos(he.yaw) * f[1] < .3;
      if (this.blocking && face) {
        if (G.clock - this.up < .26) {
          G.snd?.('punch', .7);
          G.fx.sparks((he.x + m.x) / 2, he.y + 1.45, (he.z + m.z) / 2, 7, .5);
          this.stagger(m, 1.2);
          this.slow = .4;
          this.boost = 1.6;
          this.word('Đỡ đúng nhịp');
          return;
        }
        G.snd?.('punch', .45);
        he.st1 = max(0, he.st1 - 10 * M.p);
        he.px = f[0] * 2.6;
        he.pz = f[1] * 2.6;
        he.shake = min(1, he.shake + .12);
        if (he.st1 < 2) {
          this.broke = G.clock + 1.2;
          he.b.play('stag', .9);
        }
        return;
      }
      this.combo = 0;
      this.buf = null;
      this.id = (this.id || 0) + 1;
      he.b.play(M.gut ? 'gut' : 'flinch', M.gut ? .55 : .4, { s: random() < .5 ? 1 : -1 });
      he.px = f[0] * M.push * 1.1;
      he.pz = f[1] * M.push * 1.1;
      he.damage((m.pow || 6) * (.7 + M.p * .35));
      this.stop = .05;
      G.snd?.('punch', 1.1);
      if (M.p > 1.4 && random() < .45) he.knock(2.4, true, m.yaw);
    });
  }
  // small health bars over the people you are fighting; amber rim = a blow is coming
  bars() {
    const G = this.G, R = G.R, V = G.V, box = this.box ||= $('#foes');
    while (box.children.length < 5) {
      const e = document.createElement('div');
      e.append(document.createElement('i'));
      box.append(e);
    }
    const act = this.on || G.clock - this.last < 4;
    if (!act && !this.shown) return;
    this.shown = act;
    const L = act ? G.town.men.filter(m => m.fs && m.hp0 && !m.ride && (m.st === 'fight' || m.st === 'fall' && !m.ko) && hypot(m.x - G.hero.x, m.z - G.hero.z) < 12).slice(0, 5) : [],
      c = V.pos,
      F = R.aim(V),
      th = Math.tan(V.fov / 2);
    for (let i = 0; i < 5; i++) {
      const e = box.children[i], m = L[i];
      let on = 0;
      if (m) {
        const dx = m.x - c[0],
          dy = m.y + (m.st === 'fall' ? .7 : 1.98) - c[1],
          dz = m.z - c[2],
          w = dx * F.f[0] + dy * F.f[1] + dz * F.f[2];
        if (w > .4) {
          const x = (dx * F.rt[0] + dz * F.rt[2]) / w / th / F.as, y = (dx * F.up[0] + dy * F.up[1] + dz * F.up[2]) / w / th;
          if (abs(x) < 1 && abs(y) < 1) {
            on = 1;
            e.style.transform = `translate(${((x * .5 + .5) * innerWidth).toFixed(1)}px,${((.5 - y * .5) * innerHeight).toFixed(1)}px) translate(-50%,-100%) scale(${clamp(1.25 - w * .06, .6, 1.05).toFixed(2)})`;
            e.firstChild.style.transform = `scaleX(${clamp(m.hp / m.hp0, 0, 1).toFixed(3)})`;
            e.className = m.fs.w > 0 ? 'w' : '';
          }
        }
      }
      e.style.opacity = on;
    }
  }
}
