// Small life around the camera: leaves let go by the trees, butterflies, egrets over the river, swallows at dusk, fireflies, jumping fish, steam from the food stalls.
import { M } from './models.js';
import { waterAt } from './drive.js';
const { sin, cos, hypot, atan2, random, PI, sqrt, min, max, floor } = Math, rr = (a, b) => a + random() * (b - a), pick = a => a[random() * a.length | 0];
const LEAF = [0xb89a4a, 0x8f7a3a, 0xc9a850, 0x7d8a3e, 0xa8703a], WING = [0xf4c430, 0xffffff, 0xe8762c, 0x7fb4e0, 0xf7e3a0];
const TREE = { [M.SAO]: 9, [M.BANG]: 5.5, [M.ME]: 6, [M.PHUONG]: 4.6, [M.BONG]: 2.6, [M.FRUIT]: 3.4, [M.DAU]: 10 }, BLOOM = { [M.BONG]: 1, [M.PHUONG]: 1, [M.SHRUB]: 1, [M.FLOWERBED]: 1 };
const pack = (a, h) => floor(max(0, min(3.1, a)) * 1000) + min(.999, ((h / 6.28947) % 1 + 1) % 1);
export class Ambient {
  constructor(G) {
    this.G = G;
    this.leaf = [];
    this.fly = [];
    this.fire = [];
    this.flock = null;
    this.sw = null;
    this.t = this.ft = this.st = this.fish = 0;
    this.wait = 6;
    this.trees = [];
    this.bloom = [];
    this.pots = [];
  }
  // what stands near the camera
  look(E) {
    const T = this.trees = [], B = this.bloom = [], P = this.pots = [];
    for (const e of this.G.W.T.values()) {
      const o = e[0];
      if (!o || hypot(o.x0 + 64 - E[0], o.z0 + 64 - E[2]) > 140) continue;
      const d = o.inst;
      for (let i = 0; i < d.length; i += 8) {
        const q = hypot(d[i + 1] - E[0], d[i + 3] - E[2]);
        if (q > 42) continue;
        const id = d[i], v = [d[i + 1], d[i + 2], d[i + 3], d[i + 5], id];
        if (TREE[id]) T.push(v);
        if (BLOOM[id] && q < 30) B.push(v);
        if ((id === M.CART || id === M.STALL) && q < 30) P.push(v);
      }
    }
  }
  step(dt, q, T) {
    const G = this.G, E = G.V.pos, hr = G.V.hour % 24, rain = G.opt?.rain || 0, now = G.clock, day = hr > 5.8 && hr < 18.1, night = hr > 18.6 || hr < 4.8;
    const put = (id, x, y, z, a, s, col, t) => {
      if (t) T[q.length / 8] = t;
      q.push(id, x, y, z, a, s, col, 1);
    };
    if (G.intro || G.rooms.cur) return;
    if ((this.t -= dt) < 0) {
      this.t = 1.1;
      this.look(E);
    }
    // leaves: they rock and spiral on the way down, then lie a while. More come with a gust
    const gust = .5 + .5 * sin(now * .62 + sin(now * .21) * 2);
    if (this.trees.length && this.leaf.length < 90 && random() < dt * (1.6 + 9 * gust * gust) * min(1, this.trees.length / 5)) {
      const t = pick(this.trees), a = rr(0, 6.28), r = rr(.4, 2.4) * t[3], h = TREE[t[4]] * t[3] * rr(.7, 1), pink = t[4] === M.BONG, red = t[4] === M.PHUONG;
      this.leaf.push({ x: t[0] + cos(a) * r, y: t[1] + h, z: t[2] + sin(a) * r, a: rr(0, 6.28), w: rr(-2.6, 2.6), p: rr(0, 6.28), v: rr(.55, 1), s: rr(1.05, 1.9) * (pink || red ? .6 : 1), c: pink ? 0xe487b4 : red ? 0xd8452c : pick(LEAF), t: 0, y0: t[1] });
    }
    for (const l of this.leaf) {
      if (l.t) {
        l.t += dt;
        put(M.LEAF, l.x, l.y, l.z, l.a, l.s * min(1, (9 - l.t) * 1.5), l.c, 0);
        continue;
      }
      l.p += dt * 2.7;
      l.a += l.w * dt;
      l.y -= l.v * dt * (.65 + .5 * sin(l.p * 2) ** 2);
      l.x += (.62 * (.3 + 1.1 * gust) + cos(l.p) * .55) * dt;
      l.z += (.42 * (.3 + 1.1 * gust) + sin(l.p * .8) * .55) * dt;
      if (l.y < l.y0 + 1.4) {
        const y = G.W.floor(l.x, l.z, l.y0 + .4) ?? -1.29;
        if (l.y <= y + .02) {
          l.y = y + .015;
          l.t = .01;
        }
      }
      put(M.LEAF, l.x, l.y, l.z, l.a, l.s, l.c, pack(.35 + .75 * (.5 + .5 * sin(l.p * 1.6)), l.p * .7));
    }
    this.leaf = this.leaf.filter(l => l.t < 8.9 && l.y > -3 && hypot(l.x - E[0], l.z - E[2]) < 60);
    // butterflies keep to the flowers
    if (day && !rain && this.bloom.length && this.fly.length < 9 && random() < dt * 1.5) {
      const b = pick(this.bloom);
      this.fly.push({ b, x: b[0], y: b[1] + 1.2, z: b[2], a: rr(0, 6.28), p: rr(0, 9), c: pick(WING), s: rr(1.2, 1.8), h: rr(.7, 1.7) });
    }
    for (const f of this.fly) {
      f.p += dt;
      const to = atan2(f.b[0] - f.x, f.b[2] - f.z), far = hypot(f.b[0] - f.x, f.b[2] - f.z) > 3.2;
      if (far) f.a += (((to - f.a) % 6.283 + 9.425) % 6.283 - PI) * dt * 2.5;
      else f.a += (sin(f.p * 2.1) + sin(f.p * 3.7 + 1)) * dt * 2.6;
      f.x += sin(f.a) * .85 * dt;
      f.z += cos(f.a) * .85 * dt;
      f.y += (f.b[1] + f.h + .35 * sin(f.p * 1.3) + .1 * sin(f.p * 9) - f.y) * dt * 3;
      put([M.BFLY0, M.BFLY1, M.BFLY2, M.BFLY1][(f.p * 26 | 0) & 3], f.x, f.y, f.z, f.a, f.s, f.c, 0);
    }
    this.fly = this.fly.filter(f => day && !rain && hypot(f.x - E[0], f.z - E[2]) < 40);
    // white egrets crossing in a loose V, on their way home in the evening
    if (!this.flock) {
      if (day && !rain && (this.wait -= dt) < 0) {
        const a = rr(0, 6.28), s = rr(-45, 45), n = 5 + (random() * 7 | 0), y = rr(20, 34);
        this.flock = { x: E[0] - sin(a) * 170 + cos(a) * s, z: E[2] - cos(a) * 170 - sin(a) * s, y, a, t: 0, b: Array.from({ length: n }, (_, i) => ({ u: (i + 1 >> 1) * (i & 1 ? 1 : -1) * rr(1.7, 2.3), v: -(i + 1 >> 1) * rr(1.6, 2.4), y: rr(-.7, .7), p: rr(0, 1) - i * .13 })) };
      }
    } else {
      const f = this.flock, v = 8.5;
      f.t += dt;
      f.a += sin(f.t * .13) * .02 * dt;
      f.x += sin(f.a) * v * dt;
      f.z += cos(f.a) * v * dt;
      for (const b of f.b) {
        const w = (f.t * 2.1 + b.p) % 1, glide = sin(f.t * .33 + b.p) > .72, id = glide ? M.EGRET1 : [M.EGRET0, M.EGRET1, M.EGRET2, M.EGRET1][w * 4 & 3], u = b.u + sin(f.t * .5 + b.p * 4) * .3;
        put(id, f.x + cos(f.a) * u + sin(f.a) * b.v, f.y + b.y + sin(f.t * .7 + b.p * 5) * .25, f.z - sin(f.a) * u + cos(f.a) * b.v, f.a, 1, 0xffffff, 0);
      }
      if (hypot(f.x - E[0], f.z - E[2]) > 210) {
        this.flock = null;
        this.wait = hr > 16.4 ? rr(8, 22) : rr(25, 60);
      }
    }
    // swallows wheel over the roofs before dark and after sunrise
    if (!rain && (hr > 16.6 && hr < 18.3 || hr > 5.8 && hr < 7.6)) {
      this.sw ||= { x: E[0], z: E[2], b: Array.from({ length: 16 }, () => ({ r: rr(6, 26), v: rr(.35, .75) * (random() < .8 ? 1 : -1), p: rr(0, 6.28), y: rr(9, 19), k: rr(0, 5) })) };
      const s = this.sw;
      s.x += (E[0] - s.x) * dt * .1;
      s.z += (E[2] - s.z) * dt * .1;
      for (const b of s.b) {
        b.p += b.v * dt;
        const r = b.r * (1 + .35 * sin(b.p * 2.3 + b.k)), at = p => [s.x + cos(p) * r, s.z + sin(p * 1.13 + b.k * .2) * r], [x, z] = at(b.p), [X, Z] = at(b.p + .03 * Math.sign(b.v)), fl = sin(now * 1.9 + b.k * 3) > -.2;
        put(fl ? (now * 13 + b.k * 7 | 0) & 1 ? M.BIRDU : M.BIRDD : M.BIRDU, x, b.y + 2.2 * sin(b.p * 1.7 + b.k), z, atan2(X - x, Z - z), .62, 0x2c3242, 0);
      }
    } else this.sw = null;
    // fireflies in the dark of the trees
    if (night && !rain && this.trees.length && this.fire.length < 26 && random() < dt * 7) {
      const t = pick(this.trees), a = rr(0, 6.28), r = rr(.6, 3.6);
      this.fire.push({ x: t[0] + cos(a) * r, y: t[1] + rr(.5, 3), z: t[2] + sin(a) * r, p: rr(0, 9), t: 0, d: rr(5, 12) });
    }
    for (const f of this.fire) {
      f.t += dt;
      f.x += sin(now * .7 + f.p * 3) * .35 * dt;
      f.y += sin(now * .9 + f.p * 5) * .22 * dt;
      f.z += cos(now * .6 + f.p * 2) * .35 * dt;
      f.g = max(0, sin(now * 1.7 + f.p * 4)) ** 3 * min(1, f.t, f.d - f.t);
    }
    this.fire = this.fire.filter(f => night && !rain && f.t < f.d && hypot(f.x - E[0], f.z - E[2]) < 45);
    // a fish breaks the surface now and then
    if ((this.fish -= dt) < 0) {
      this.fish = rr(2.5, 7);
      for (let i = 0; i < 6; i++) {
        const a = G.V.yaw + rr(-.7, .7), r = rr(9, 38), x = E[0] + sin(a) * r, z = E[2] + cos(a) * r;
        if (waterAt(G.W, x, z)) {
          G.fx.splash(x, z, rr(.16, .28));
          break;
        }
      }
    }
    // steam off the pots
    if ((this.st -= dt) < 0) {
      this.st = .16;
      for (const p of this.pots)
        if (hr > 5 && random() < .5)
          G.fx.add(p[0] + rr(-.25, .25), p[1] + 1.15, p[2] + rr(-.25, .25), { vx: rr(.02, .16), vz: rr(.02, .12), vy: rr(.28, .5), d: rr(1.3, 2.4), s0: .07, s1: rr(.32, .5), c: [.9, .9, .9], a: .10, k: .25 });
    }
  }
  draw(A) {
    for (const f of this.fire) if (f.g > .01) A.lamp(f.x, f.y, f.z, 1.7 * f.g, 2.6 * f.g, .5 * f.g, .13);
  }
}
