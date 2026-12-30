// Smoke, spray, sparks, flames and tyre marks.
import { waterAt } from './drive.js';
import { lerp } from './util.js';
const { sin, cos, abs, min, max, hypot, random, PI, exp } = Math, rr = (a, b) => a + random() * (b - a);
export class Puffs {
  constructor(G) {
    this.G = G;
    this.p = [];
    this.k = [];
    this.q = 0;
  }
  add(x, y, z, o) {
    if (this.p.length > 420) this.p.shift();
    this.p.push({ x, y, z, vx: 0, vy: 0, vz: 0, t: 0, d: 1, s0: .2, s1: .6, c: [.7, .7, .7], a: .4, g: 0, k: 1, ...o });
  }
  near(x, z, d) {
    const c = this.G.V.pos;
    return hypot(x - c[0], z - c[2]) < d;
  }
  // body hits the water: a ring of drops and foam
  splash(x, z, s = 1) {
    if (!this.near(x, z, 90)) return;
    const y = -1.28;
    for (let i = 0; i < 26 * min(1.6, s); i++) {
      const a = random() * 6.283, v = rr(.8, 3.2) * s;
      this.add(x + cos(a) * .25 * s, y, z + sin(a) * .25 * s, {
        vx: cos(a) * v * .6,
        vz: sin(a) * v * .6,
        vy: rr(2, 5.2) * Math.sqrt(s),
        g: 9.8,
        d: rr(.5, 1),
        s0: rr(.03, .09) * s,
        s1: .05,
        c: [.92, .96, 1],
        a: .75,
        k: .4,
        w: 1
      });
    }
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * 6.283;
      this.add(x, y + .03, z, { vx: cos(a) * 1.5 * s, vz: sin(a) * 1.5 * s, d: 1.3, s0: .2 * s, s1: .8 * s, c: [.9, .95, .96], a: .34, k: 1.6 });
    }
  }
  sparks(x, y, z, n, v = 1) {
    if (!this.near(x, z, 60)) return;
    for (let i = 0; i < n; i++) {
      const a = random() * 6.283;
      this.add(x, y, z, {
        vx: cos(a) * rr(1, 5) * v,
        vy: rr(.5, 4),
        vz: sin(a) * rr(1, 5) * v,
        g: 9.8,
        d: rr(.25, .6),
        s0: .05,
        s1: .02,
        glow: [2.4, 1.3, .35],
        k: .5
      });
    }
  }
  dust(x, y, z, n = 3, c = [.62, .57, .50]) {
    for (let i = 0; i < n; i++)
      this.add(x + rr(-.1, .1), y + .05, z + rr(-.1, .1), { vx: rr(-.4, .4), vy: rr(.1, .5), vz: rr(-.4, .4), d: rr(.4, .8), s0: .08, s1: .38, c, a: .22, k: 2 });
  }
  mark(x, y, z, yaw, k, w = .11) {
    if (this.k.length > 170) this.k.shift();
    this.k.push([x, y, z, yaw, k, this.G.clock, w]);
  }
  // everything a moving vehicle throws up
  ride(r, dt) {
    const K = r.K, sp = abs(r.v), f = r.f;
    if (!this.near(r.x, r.z, 75)) return;
    r.px = (r.px || 0) + dt;
    if (K.type === 'boat') {
      if (sp > 3 && r.kind !== 'sampan' && r.px > .035) {
        r.px = 0;
        const n = K.motor ? 3 : 1, [w, l] = K.half;
        for (let i = 0; i < n; i++)
          for (const s of [1, -1]) {
            const p = r.at(s * w * .8, 0, l * rr(.1, .5)), v = sp * rr(.12, .25);
            this.add(p[0], -1.25, p[2], {
              vx: f[1] * s * v + r.vx * .5,
              vz: -f[0] * s * v + r.vz * .5,
              vy: rr(.5, 1.6) * min(2, sp / 7),
              g: 7,
              d: rr(.4, .8),
              s0: .07,
              s1: .3,
              c: [.93, .96, .98],
              a: .4,
              k: .8
            });
          }
        const b = r.at(rr(-.5, .5), 0, -l * 1.02);
        this.add(b[0], -1.24, b[2], {
          vx: r.vx * .2,
          vz: r.vz * .2,
          vy: rr(.3, 1.2) * min(2, sp / 7),
          g: 4,
          d: rr(.6, 1.2),
          s0: .16,
          s1: .8,
          c: [.92, .95, .96],
          a: .36,
          k: 1
        });
      }
      if (r.nosOn) this.flame(r, [[.4, .1, -K.half[1]], [-.4, .1, -K.half[1]]]);
      return;
    }
    const slip = K.type === 'car' ? abs(r.slip || 0) : 0,
      skid = slip > 2.6 || (r.brake && r.hbOn && sp > 5) || (r.acc > 7.5 && sp > 1.2 && sp < 9 && K.big && r.rider === this.G.hero);
    const wr = K.B ? K.B.rw[2] : K.C.wr, wx = K.B ? [0] : [K.C.w - .12, -K.C.w + .12];
    const wet = this.G.opt?.wet || 0;
    if (skid) {
      const go = hypot(r.x - (r.mx ?? 1e9), r.z - (r.mz ?? 1e9)) > .5;
      for (const x of wx) {
        const p = r.at(x, 0, wr);
        if (go)
          this.mark(p[0], r.y + .022, p[2], Math.atan2(r.vx, r.vz) || r.yaw, .42 * (1 - wet * .7), K.B ? .06 : .12);
        if (r.px > .03)
          this.add(p[0], r.y + .12, p[2], {
            vx: r.vx * .22 + rr(-.6, .6),
            vz: r.vz * .22 + rr(-.6, .6),
            vy: rr(.3, 1),
            d: rr(.8, 1.7),
            s0: .22,
            s1: rr(1.0, 2.0),
            c: wet > .4 ? [.8, .85, .9] : [.86, .86, .87],
            a: min(.34, .10 + slip * .035),
            k: 1.4
          });
      }
      if (go) {
        r.mx = r.x;
        r.mz = r.z;
      }
      if (r.px > .03) r.px = 0;
    } else if (wet > .4 && sp > 6 && r.px > .06) {
      r.px = 0;
      for (const x of wx) {
        const p = r.at(x, 0, wr);
        this.add(p[0], r.y + .1, p[2], { vx: r.vx * .4, vz: r.vz * .4, vy: rr(.4, 1.2), d: .6, s0: .12, s1: .7, c: [.8, .85, .9], a: .14, k: 1 });
      }
    }
    else if (wet < .3 && sp > 11 && r.px > .05 && K.type === 'car') {
      // grit off the road behind the back wheels
      r.px = 0;
      for (const x of wx) {
        const p = r.at(x, 0, wr - .3);
        this.add(p[0], r.y + .08, p[2], { vx: r.vx * .45 + rr(-.5, .5), vz: r.vz * .45 + rr(-.5, .5), vy: rr(.15, .6), d: rr(.5, 1.0), s0: .12, s1: rr(.6, 1.1), c: [.66, .61, .54], a: min(.17, .04 + (sp - 11) * .008), k: 1.3 });
      }
    }
    if (r.nosOn)
      this.flame(r, K.B ? [[-.215, .55, -.9]] : K.C.sport ? [[.38, .47, -K.C.L - .04], [-.38, .47, -K.C.L - .04]] : [[.55, .27, -K.C.L - .04], [-.55, .27, -K.C.L - .04]]);
    if (r.hp < 35 && r.px > .05 - .02 * (r.hp < 15)) {
      r.px = 0;
      const p = r.at(0, K.B ? .6 : .95, K.B ? 0 : K.C.wf);
      const q = r.hp < 15 ? .12 : .45;
      this.add(p[0] + rr(-.2, .2), p[1], p[2] + rr(-.2, .2), { vx: r.vx * .3, vz: r.vz * .3, vy: rr(.8, 1.8), d: rr(1, 2), s0: .2, s1: 1.1, c: [q, q, q], a: .3, k: .6 });
    }
  }
  flame(r, P) {
    for (const q of P) {
      const p = r.at(...q), f = r.f;
      for (let i = 0; i < 2; i++)
        this.add(p[0] - f[0] * i * .12, p[1], p[2] - f[1] * i * .12, {
          vx: r.vx - f[0] * rr(3, 6),
          vz: r.vz - f[1] * rr(3, 6),
          vy: rr(-.2, .3),
          d: rr(.07, .15),
          s0: rr(.20, .32),
          s1: .06,
          glow: i ? [.5, .9, 3.2] : [1.6, 1.3, 2.6],
          k: 1
        });
    }
  }
  step(dt) {
    const W = this.G.W;
    for (const p of this.p) {
      p.t += dt;
      const k = exp(-dt * p.k);
      p.vx *= k;
      p.vz *= k;
      p.vy = p.vy * (p.g ? 1 : k) - p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.g && p.y < -1.4) p.t = p.d;
    }
    this.p = this.p.filter(p => p.t < p.d);
    const c = this.G.clock;
    while (this.k.length && c - this.k[0][5] > 40) this.k.shift();
    for (const r of this.G.town.rides)
      if (!r.gone && !r.sunk && (r.rider || r.ai || r.cop) && abs(r.v) + abs(r.slip || 0) > .6) this.ride(r, dt);
  }
  draw(A) {
    const V = this.G.V.pos, now = this.G.clock;
    for (const p of this.p) {
      const t = p.t / p.d, s = lerp(p.s0, p.s1, 1 - (1 - t) ** 2);
      if (p.glow)
        A.lamp(p.x, p.y, p.z, p.glow[0] * (1 - t), p.glow[1] * (1 - t), p.glow[2] * (1 - t), s);
      else A.puff(p.x, p.y, p.z, s, ...p.c, p.a * (1 - t) * min(1, t * 9 + .25));
    }
    for (const m of this.k)
      if (hypot(m[0] - V[0], m[2] - V[2]) < 60)
        A.shade(m[0], m[1], m[2], m[3], m[6], .42, m[4] * min(1, (40 - now + m[5]) / 8), 1);
  }
}
