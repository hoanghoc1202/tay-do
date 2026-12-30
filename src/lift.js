// The lifts at both ends of the shopping centre: call one, walk in, pick a floor, ride, walk out.
// Seen from a lift front: a runs sideways, b out into the corridor (inside the cabin b is negative).
import { MK } from './mallkit.js';
const { sin, cos, abs, min, max, hypot, atan2, PI, exp } = Math,
  $ = s => document.querySelector(s),
  mix = (a, b, t) => a + (b - a) * t,
  ease = t => t * t * (3 - 2 * t),
  turn = a => atan2(sin(a), cos(a));
const HALF = .58, TALL = 2.2, SIDE = .98, DEEP = 2.05, CA = 1.5;
export class Lifts {
  constructor(mall, PT, UV, Y, N, F) {
    Object.assign(this, { mall, PT, UV, Y, N });
    this.L = [];
    for (const s of [1, -1]) for (const a of [-CA, CA]) {
      const k = [3, 5, 0, 2][this.L.length];
      this.L.push({ s, a, k, y: Y(k), open: 0, want: 0, t: 0, v: null, idle: 6 + this.L.length * 7, ask: -1 });
    }
    this.fx = F[0];
    this.fz = F[1];
    this.w = 0;
    const e = this.box = document.createElement('div');
    e.className = 'choose';
    e.hidden = true;
    e.innerHTML = '<b>Chọn tầng</b><div></div><button class="out">Bước ra ngoài</button><small>Bấm số trên bàn phím cũng được, số 0 là hầm B1</small>';
    for (let k = N - 1; k >= 0; k--) {
      const b = document.createElement('button');
      b.innerHTML = '<i></i><span></span>';
      b.firstChild.textContent = k || 'B1';
      b.lastChild.textContent = ['WinMart, Mr.DIY', 'Trang sức, cà phê', 'Giày dép, thời trang', 'Đồ chơi, ăn uống', 'Lẩu nướng', 'Rạp phim, bowling'][k];
      b.onclick = () => this.go(k);
      e.children[1].append(b);
    }
    e.querySelector('.out').onclick = () => this.leave();
    document.body.append(e);
  }
  // may the camera look out of the cabin?
  sees(x, y, z) {
    const [u, v] = this.UV(x, z), [s, a, b] = this.loc(u, v), l = this.find(s, a, 1.1);
    return !!l && l.open > .5 && y > l.y + .15 && y < l.y + (b > -.3 ? TALL - .1 : 2.35) && b > -DEEP + .15 && abs(a - l.a) < (b > -.3 ? HALF : SIDE) - .1;
  }
  // where a point is, seen from the nearest pair of lifts
  loc(u, v) {
    const s = u > 0 ? 1 : -1;
    return [s, s * (v + 27), 52 - s * u];
  }
  at(s, a, b) { return this.PT(s * (52 - b), s * a - 27); }
  out(s) { return atan2(-s * this.fz, s * this.fx); } // facing the corridor
  find(s, a, w) { return this.L.find(l => l.s === s && abs(a - l.a) < w); }
  solid(u, v, r, y) { // true when a body may not be here; undefined when it is no business of the lifts
    const [s, a, b] = this.loc(u, v);
    if (b > r) return undefined;
    const l = this.find(s, a, 1.1);
    if (!l || abs(l.y - y) > .4 || b < -DEEP + r) return true;
    const d = abs(a - l.a);
    return b > -.3 ? !(l.open > .8 && d < HALF - r * .7) : d > SIDE - r;
  }
  floor(u, v, y) {
    const [s, a, b] = this.loc(u, v);
    if (b > 0) return undefined;
    const l = this.find(s, a, 1.1);
    return l && abs(l.y - y) < 1 ? l.y : undefined;
  }
  call(o) {
    const l = this.L.find(q => q.s === o.s && q.a === o.a), h = this.mall.G.hero, k = o.k;
    this.mall.G.snd?.('ui');
    if (l.k === k && !l.v) {
      l.want = 1;
      l.t = 7;
      return;
    }
    this.mall.G.hero.b.play('give', .6, { in: .1 });
    if (l.ask === k) return;
    l.ask = k; // the button stays lit until it comes
    this.mall.G.ui.toast('Đã bấm gọi. Coi số trên cửa, đợi thang tới', 2600);
  }
  send(l, k) {
    l.want = 0;
    l.v = { a: l.y, b: this.Y(k), k, t: 0, d: 1.3 + abs(this.Y(k) - l.y) / 2.5 };
    l.idle = 14 + Math.random() * 16;
  }
  // the panel inside
  show(on) {
    this.box.hidden = !on;
    if (!on) return;
    document.exitPointerLock?.();
    [...this.box.children[1].children].forEach((b, i) => b.classList.toggle('on', this.N - 1 - i === this.in.k));
  }
  go(k) {
    const l = this.in;
    if (!l || l.v || this.st !== 'pick') return;
    this.show(false);
    this.mall.G.snd?.('ui');
    if (k === l.k) return this.leave();
    this.pick = k;
    this.mall.G.hero.b.play('give', .6, { in: .1 });
    this.st = 'ride';
    this.send(l, k);
  }
  leave() {
    if (!this.in || this.in.v) return;
    this.show(false);
    this.st = 'out';
    this.in.want = 1;
    this.in.t = 5;
  }
  key(c) {
    if (this.st !== 'pick') return false;
    const m = /^(?:Digit|Numpad)([0-5])$/.exec(c);
    if (m) this.go(+m[1]);
    else if (c === 'KeyB') this.go(0);
    else if (c === 'Escape' || c === 'KeyE') this.leave();
    else return false;
    return true;
  }
  // before Học moves: inside the cabin he stands still, afterwards he walks out by himself
  steer(I) {
    if (!this.in) return;
    const h = this.mall.G.hero, l = this.in, y = this.out(l.s);
    I.jump = 0;
    I.run = I.bolt = 0;
    if (this.st === 'out' && l.open > .9) {
      const [, , b] = this.loc(...this.UV(h.x, h.z)), p = this.at(l.s, l.a, b);
      h.x = mix(h.x, p[0], .12);
      h.z = mix(h.z, p[1], .12);
      h.cy = y;
      I.r = 0;
      I.f = 1;
      I.slow = 1;
      return;
    }
    I.lock = 1;
    I.f = I.r = 0;
  }
  step(dt) {
    const G = this.mall.G, h = G.hero, [s, a, b] = this.loc(...this.UV(h.x, h.z));
    for (const l of this.L) {
      if (l.ask >= 0 && !l.v && l !== this.in && l.open < .02 && !l.want) this.send(l, l.ask);
      else if (!l.v && !l.want && l !== this.in && (l.idle -= dt) < 0) this.send(l, Math.random() * this.N | 0); // other shoppers
      if (l.v && l.open < .02) {
        const q = l.v;
        q.t = min(1, q.t + dt / q.d);
        l.y = mix(q.a, q.b, ease(q.t));
        if (l === this.in) {
          h.y = l.y;
          h.vy = 0;
          h.air = false;
        }
        if (q.t >= 1) {
          l.k = q.k;
          l.v = null;
          l.want = 1;
          l.t = 7;
          if (l.ask === l.k) l.ask = -1;
          if (hypot(...this.at(l.s, l.a, 0).map((c, i) => c - [h.x, h.z][i])) < 14 && abs(l.y - h.y) < 2) G.snd?.('coin');
          if (l === this.in) this.st = 'out';
        }
      }
      const by = l.s === s && abs(a - l.a) < .8 && b > -.9 && b < .55 && abs(h.y - l.y) < 1;
      if (l.want && !by && (l.t -= dt) < 0) l.want = 0;
      if (!l.want && by && l !== this.in && l.open > .05 && !l.v) l.want = 1;
      l.open = max(0, min(1, l.open + (l.want ? 1 : -1) * dt * 1.15));
    }
    if (!this.in) {
      const l = b < -.75 && h.st === 'foot' ? this.find(s, a, 1) : null;
      if (l) {
        this.in = l;
        this.st = 'pick';
        l.want = 0;
        l.t = 0;
        this.show(true);
      }
    } else if (this.st === 'pick' || this.st === 'ride') { // turn round and stand in the middle
      const l = this.in, k = 1 - exp(-dt * 4), p = this.at(l.s, l.a, -1.15);
      h.x = mix(h.x, p[0], k);
      h.z = mix(h.z, p[1], k);
      h.yaw += turn(this.out(l.s) - h.yaw) * k;
      h.cy = h.yaw;
      if (G.ui.open) this.box.hidden = true;
      else if (this.st === 'pick') this.box.hidden = false;
    } else if (b > .75) {
      this.in.t = 2;
      this.in = this.st = null;
    }
    const w = this.in && !(this.st === 'out' && b > -.2) ? 1 : 0;
    this.w += (w - this.w) * (1 - exp(-dt * (w ? 7 : 5)));
    if (this.w < .004) this.w = 0;
    if (this.in) this.cam = this.in;
  }
  // from the upper corner of the cabin while riding
  view(V) {
    const l = this.cam, w = this.w;
    if (!w || !l) return;
    const p = this.at(l.s, l.a + .84, -.40), q = this.at(l.s, l.a - .34, -1.12), h = l.y + 2.02, d = [q[0] - p[0], l.y + 1.02 - h, q[1] - p[1]];
    const c = V.pos;
    if (w > .02 && !(this.st === 'out' && w < .6) || this.in) {
      V.pos = [mix(c[0], p[0], w), mix(c[1], h, w), mix(c[2], p[1], w)];
      V.yaw += turn(atan2(d[0], d[2]) - V.yaw) * w;
      V.pitch = mix(V.pitch, atan2(d[1], hypot(d[0], d[2])), w);
      V.fov = mix(V.fov, 1.5, w);
    }
  }
  // moving parts: cabins, sliding doors, floor numbers
  parts(o, k0) {
    const put = (id, p, y, yaw) => o.push(id, p[0], y, p[1], yaw, 1, 0xffffff, 0);
    for (const l of this.L) {
      const yaw = this.out(l.s), n = max(0, min(this.N - 1, Math.round((l.y - this.Y(0)) / (this.Y(1) - this.Y(0)))));
      put(MK.CAB, this.at(l.s, l.a, 0), l.y, yaw);
      const wall = yaw + PI / 2 * 1, up = l.v ? (l.v.b > l.v.a ? 6 : 7) : -1; // on the button panel, facing across the cabin
      put(MK.NUM + n, this.at(l.s, l.a - .955, -.62), l.y + 1.78, wall);
      if (up > 0) put(MK.NUM + up, this.at(l.s, l.a - .955, -.90), l.y + 1.78, wall);
      if (l === this.in && l.v) put(MK.NUM + 8, this.at(l.s, l.a - .962, -.62 - .085 + (l.v.k % 2) * .17), l.y + 1.06 + (l.v.k >> 1) * .15, wall);
      if (abs(l.y - this.Y(k0)) > 9 && l !== this.in) { // far cabins only need their number
      } else for (const q of [1, -1]) put(MK.LDOOR, this.at(l.s, l.a + q * (HALF / 2 + ease(l.open) * HALF * .72), -.115), l.y, yaw + PI);
      for (let k = max(0, k0 - 1); k <= min(this.N - 1, k0 + 1); k++) {
        const e = ease(abs(l.y - this.Y(k)) < .05 ? l.open : 0) * HALF;
        for (const q of [1, -1]) put(MK.LDOOR, this.at(l.s, l.a + q * (HALF / 2 + e), -.06), this.Y(k), yaw + (q > 0 ? 0 : 0));
        put(MK.NUM + n, this.at(l.s, l.a, .045), this.Y(k) + 2.42, yaw);
        if (up > 0) put(MK.NUM + up, this.at(l.s, l.a + .36, .045), this.Y(k) + 2.42, yaw);
        if (l.ask === k) put(MK.NUM + 8, this.at(l.s, l.a + HALF + .28, .018), this.Y(k) + 1.15, yaw);
      }
    }
    return o;
  }
}
export const DOOR = { HALF, TALL, SIDE, DEEP, CA };
