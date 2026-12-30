// Pigeons that scatter when you walk in, street dogs and cats with their own errands.
import { M } from './models.js';
import { clamp, lerp } from './util.js';
import { LN } from './layers.js';
const { sin, cos, hypot, atan2, random, PI, max, min, exp } = Math,
  rr = (a, b) => a + random() * (b - a),
  wrap = a => {
    a = (a + PI) % (2 * PI);
    return a < 0 ? a + PI : a - PI;
  };
const FLOCK = [
  [62, -20, 7],
  [78, -48, 5],
  [100, -78, 5],
  [44, -36, 6],
  [-440, -4, 5],
  [-333, 722, 7],
  [-668, 170, 8],
  [-640, 200, 6],
  [-128, -205, 6],
  [12, 168, 5],
  [-1746, 366, 5],
  [-826, -168, 6],
  [30, 40, 5]
];
export class Critters {
  constructor(G) {
    this.G = G;
    this.F = FLOCK.map(([x, z, r]) => ({ x, z, r, b: null, t: 0 }));
    this.P = [];
    this.a = [];
  }
  step(dt) {
    const G = this.G,
      E = G.V.pos,
      h = G.hero,
      L = this.a,
      foot = G.P.mode === 'walk',
      hr = G.V.hour % 24,
      day = hr > 5.6 && hr < 18.4;
    L.length = 0;
    if (G.intro) return L;
    for (const f of this.F) {
      const d = hypot(f.x - E[0], f.z - E[2]);
      if (d > 130) {
        f.b = null;
        continue;
      }
      if (!f.b) {
        if (!day || d < 14) continue;
        f.b = [];
        f.up = 0;
        for (let i = 0; i < 9; i++) {
          const a = rr(0, 6.28),
            r = f.r * Math.sqrt(random()),
            x = f.x + sin(a) * r,
            z = f.z + cos(a) * r,
            y = G.W.floor(x, z, .3);
          if (y == null || y > .8 || G.W.hit(x, z, .3, 0) || G.W.prop(x, z, .2)) continue;
          f.b.push({
            x,
            y,
            z,
            a: rr(0, 6.28),
            t: rr(0, 3),
            hx: x,
            hz: z,
            hy: y,
            v: 0,
            vy: 0,
            k: rr(0, 9),
            col: [0xffffff, 0xd8d8e0, 0xb0b4c4, 0xf2ece4][random() * 4 | 0]
          });
        }
      }
      if (!f.up) {
        let near = foot && hypot(h.x - f.x, h.z - f.z) < f.r + 3.5 && f.b.some(b => hypot(b.x - h.x, b.z - h.z) < (h.v > 3 ? 5.5 : 3));
        if (!near)
          for (const r of G.town.rides)
            if (Math.abs(r.v) > 2 && f.b.some(b => hypot(b.x - r.x, b.z - r.z) < 4)) {
              near = 1;
              break;
            }
        if (near) {
          f.up = 1;
          f.t = rr(11, 17);
          G.snd?.('birds', .9, { x: f.x, y: 1, z: f.z });
          const a = foot ? atan2(f.x - h.x, f.z - h.z) : rr(0, 6);
          f.b.forEach(b => {
            b.a = a + rr(-.9, .9);
            b.v = rr(4, 6.5);
            b.vy = rr(3, 5);
            b.t = rr(0, .25);
          });
        }
      } else if ((f.t -= dt) < 0) {
        f.up = 0;
        if (f.b[0]) f.b = d > 45 ? null : f.b.map(b => ({ ...b, land: 1 }));
        if (!f.b) continue;
      }
      for (const b of f.b) {
        b.k += dt;
        let id = M.BIRD;
        if (f.up) {
          if (b.t > 0) b.t -= dt;
          else {
            b.vy = lerp(b.vy, b.y > 11 + b.k % 4 ? 0 : 3, 1 - exp(-dt * 1.5));
            b.a += dt * (.55 + (b.k % 1) * .1);
            b.y += b.vy * dt;
            b.x += sin(b.a) * b.v * 1.3 * dt;
            b.z += cos(b.a) * b.v * 1.3 * dt;
            id = (b.k * 11 | 0) & 1 ? M.BIRDU : M.BIRDD;
          }
        } else if (b.land) {
          const dx = b.hx - b.x, dz = b.hz - b.z, l = hypot(dx, dz);
          b.a = atan2(dx, dz);
          const s = min(7, l * 1.6 + .5) * dt;
          if (l > .1) {
            b.x += dx / l * min(s, l);
            b.z += dz / l * min(s, l);
          }
          b.y = lerp(b.y, b.hy, 1 - exp(-dt * (l < 3 ? 4 : .5)));
          if (l < .15 && b.y - b.hy < .05) {
            b.y = b.hy;
            b.land = 0;
          } else id = (b.k * 12 | 0) & 1 ? M.BIRDU : M.BIRDD;
        } else {
          if ((b.t -= dt) < 0) {
            b.t = rr(.4, 2.6);
            if (random() < .5) {
              b.a += rr(-1.4, 1.4);
              const l = rr(.1, .4), x = b.x + sin(b.a) * l, z = b.z + cos(b.a) * l;
              if (hypot(x - f.x, z - f.z) < f.r) {
                b.x = x;
                b.z = z;
                b.hx = x;
                b.hz = z;
              }
            } else b.a += rr(-.7, .7);
          }
        }
        L.push(id, b.x, b.y, b.z, b.a, 1, b.col, 1);
      }
    }
    // dogs and cats
    if ((this.pt = (this.pt || 0) - dt) < 0) {
      this.pt = 1.6;
      this.P = this.P.filter(p => hypot(p.x - E[0], p.z - E[2]) < 95);
      if (this.P.length < 7) {
        const a = rr(0, 6.28), r = rr(28, 70), x = E[0] + sin(a) * r, z = E[2] + cos(a) * r, y = G.W.floor(x, z, .3);
        if (y != null && y > .1 && y < .8 && !G.W.hit(x, z, .4, 0) && !G.W.prop(x, z, .3) && !G.R.act.sees(x, .5, z, 1))
          this.P.push({
            cat: random() < .4,
            x,
            y,
            z,
            a: rr(0, 6.28),
            t: rr(1, 6),
            go: 0,
            v: 0,
            k: 0,
            s: rr(.88, 1.1),
            col: [0xffffff, 0xd9a866, 0x5a4636, 0x3a3a3e, 0xc98a4a, 0xe9dcc4][random() * 6 | 0]
          });
      }
    }
    for (const p of this.P) {
      const dh = foot ? hypot(p.x - h.x, p.z - h.z) : 99,
        scare = dh < (p.cat ? 3 : 1.2) && (p.cat || h.v > 4) || dh < 7 && h.st === 'ride' && Math.abs(h.ride?.v || 0) > 4;
      if (scare) {
        p.go = 1;
        p.t = 2.2;
        p.ta = atan2(p.x - h.x, p.z - h.z) + rr(-.4, .4);
        p.run = 1;
        if (!p.cat && !(p.bk > G.clock)) {
          p.bk = G.clock + 4;
          G.snd?.('dog', .8, p);
        }
      } else if (!p.cat && dh < 9 && dh > 2.2 && p.pal) {
        p.ta = atan2(h.x - p.x, h.z - p.z);
        p.go = 1;
        p.run = h.v > 2;
      }
      if ((p.t -= dt) < 0) {
        p.run = 0;
        p.go = random() < .55 ? 1 : 0;
        p.t = p.go ? rr(2, 6) : rr(3, 9);
        p.ta = p.a + rr(-1.6, 1.6);
      }
      const v = p.go ? p.run ? 4.6 : p.cat ? .8 : 1.15 : 0;
      p.v = lerp(p.v, v, 1 - exp(-dt * 5));
      if (p.v > .05) {
        p.a += wrap((p.ta ?? p.a) - p.a) * (1 - exp(-dt * 4));
        const x = p.x + sin(p.a) * p.v * dt, z = p.z + cos(p.a) * p.v * dt, y = G.W.floor(x, z, p.y + .2);
        if (y == null || y < (p.run ? -.1 : .1) || y - p.y > .35 || G.W.hit(x, z, .3, y) || G.W.prop(x, z, .25)) {
          p.ta = p.a + rr(1.4, 2.6) * (random() < .5 ? 1 : -1);
          p.v *= .4;
        } else {
          p.x = x;
          p.z = z;
          p.y = lerp(p.y, y, 1 - exp(-dt * 12));
        }
        p.k += p.v * dt * 3.2;
      }
      const B = p.cat ? M.CAT : M.DOG;
      L.push(p.v > .12 ? B + 1 + ((p.k | 0) & 1) : B, p.x, p.y, p.z, p.a, p.s, p.col, 1);
    }
    return L;
  }
  near(x, z, d = 1.8) {
    return this.P.find(p => !p.cat && hypot(p.x - x, p.z - z) < d) || this.P.find(p => hypot(p.x - x, p.z - z) < d);
  }
}
