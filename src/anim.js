// How bodies move. Everything is computed, nothing is recorded: feet are planted on the ground and legs follow them.
import { B, NB, SK, fk, skinM, reach, redo, world as W } from './rig.js';
const { sin, cos, min, max, abs, PI, sqrt, hypot, exp } = Math,
  T2 = PI * 2,
  cl = (v, a, b) => v < a ? a : v > b ? b : v,
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, v) => {
    const t = cl((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
const key = (K, t) => {
  let i = 1;
  while (i < K.length - 1 && K[i][0] < t) i++;
  const a = K[i - 1], b = K[i], u = cl((t - a[0]) / (b[0] - a[0]), 0, 1), s = u * u * (3 - 2 * u);
  return a[1] + (b[1] - a[1]) * s;
};
const LIFT_W = [[0, 0], [.3, .05], [.62, .04], [.85, .028], [1, 0]],
  LIFT_R = [[0, 0], [.26, .20], [.52, .29], [.78, .13], [1, 0]],
  TH_W = [[0, .86], [.25, .55], [.55, .05], [.85, -.28], [1, -.30]],
  TH_R = [[0, .85], [.28, 1.25], [.55, .75], [.82, .08], [1, -.06]];
const AY = .092; // ankle height when the sole is flat
const roll = th => th > 0 ? [.035 + .057 * cos(th) + .123 * sin(th) - AY, .123 + .057 * sin(th) - .123 * cos(th)] : [AY * cos(th) - .05 * sin(th) - AY, -.05 + AY * sin(th) + .05 * cos(th)];
const M0 = new Float32Array(12);
export const yawM = (y, o = [0, 0, 0], M = M0) => {
  const c = cos(y), s = sin(y);
  M[0] = c;
  M[1] = 0;
  M[2] = s;
  M[3] = o[0];
  M[4] = 0;
  M[5] = 1;
  M[6] = 0;
  M[7] = o[1];
  M[8] = -s;
  M[9] = 0;
  M[10] = c;
  M[11] = o[2];
  return M;
};
// heading, then nose up/down, then roll; o = offset
export const headM = (y, p, r, o, M) => {
  const a = cos(y), b = sin(y), c = cos(p), d = sin(p), e = cos(r), f = sin(r);
  M[0] = a * e + b * d * f;
  M[1] = -a * f + b * d * e;
  M[2] = b * c;
  M[3] = o[0];
  M[4] = c * f;
  M[5] = c * e;
  M[6] = -d;
  M[7] = o[1];
  M[8] = -b * e + a * d * f;
  M[9] = b * f + a * d * e;
  M[10] = a * c;
  M[11] = o[2];
  return M;
};
export const mulM = (A, x, y, z) => [A[0] * x + A[1] * y + A[2] * z + A[3], A[4] * x + A[5] * y + A[6] * z + A[7], A[8] * x + A[9] * y + A[10] * z + A[11]];
// where a mouthful is: i which one, u how far through it, k hand at the mouth (0..1)
export const bite = a => {
  const t = max(0, a.t - .45), i = min(a.n - 1, t / a.per | 0), u = t / a.per - i;
  return { i, u, k: u > 1 ? 0 : ss(0, .30, u) * (1 - ss(.52, .80, u)) };
};
export class Body {
  constructor(sk = 'm', o = {}) {
    this.sk = SK[sk];
    this.fem = sk === 'f';
    this.p = new Float32Array(NB * 3);
    this.root = [0, 0, 0];
    this.ph = o.ph ?? Math.random();
    this.t = (o.ph ?? Math.random()) * 50;
    this.v = 0;
    this.air = 0;
    this.land = 0;
    this.f = [[.1, AY, 0, 0, .12, 1], [-.1, AY, 0, 0, -.12, 1]];
    this.h = [[0, 0, 0, 0], [0, 0, 0, 0]];
    this.pole = [[.55, -1, -.35], [-.55, -1, -.35]];
    this.look = [0, 0];
    this.lk = [0, 0];
    this.act = null;
    this.old = null;
    this.ft = 0;
    this.fd = .2;
    this.st = o.stride || 1;
    this.sw = o.swing || 1;
    this.slouch = o.slouch || 0;
    this.gy = [0, 0];
    this.panel = [0, 0];
    this.knee = [0, 0, 1];
    this.fist = [.3, .3];
    this.swim = 0;
  }
  set(b, x, y = 0, z = 0) {
    const p = this.p, i = b * 3;
    p[i] = x;
    p[i + 1] = y;
    p[i + 2] = z;
  }
  add(b, x, y = 0, z = 0, w = 1) {
    const p = this.p, i = b * 3;
    p[i] += x * w;
    p[i + 1] += y * w;
    p[i + 2] += z * w;
  }
  // smooth change from whatever the body was doing to what comes next
  fade(d = .22) {
    this.old = this.old || new Float32Array(NB * 12);
    if (this.last) this.old.set(this.last); else return;
    this.ft = d;
    this.fd = d;
  }
  play(name, d, o = {}) { this.act = { name, d, t: 0, ...o }; }
  // ---- walking, running, standing, jumping. s = { v, turn, acc, air, vy, slope }
  foot(dt, s) {
    const p = this.p, v = s.v, r = ss(2.5, 4.1, v), w = ss(.05, .75, v + abs(s.turn || 0) * .12);
    this.t += dt;
    const run = 2.0 + .34 * v,
      wal = (.62 + .46 * v) * this.st,
      S = mix(wal, run, r),
      sf = mix(.60 - .02 * v, cl(1.02 / run, .24, .42), r);
    this.S = S;
    const o0 = this.ph;
    this.ph = (this.ph + max(v, abs(s.turn || 0) * .16) * dt / S) % 1;
    const ph = this.ph;
    this.stepL = (o0 > ph) ? 1 : 0;
    this.stepR = (o0 < .5 && ph >= .5) ? 1 : 0;
    const A = sf * S / 2 * w,
      c4 = cos(4 * PI * (ph - sf / 2)),
      t = this.t,
      id = 1 - w,
      sway = sin(t * .43) * .6 + sin(t * .19 + 1.3) * .4,
      br = sin(t * 1.55);
    p.fill(0);
    const air = this.air = s.air ? min(1, this.air + dt * 9) : max(0, this.air - dt * 7);
    this.land = max(0, this.land - dt * 3.4);
    const L = this.land, comp = L * L * (3 - 2 * L);
    const cw = cos(T2 * ph), sL = cos(T2 * (ph - sf / 2)); // left foot lands at phase 0
    this.root[0] = (mix(.020, .010, r) * sL * w + sway * .022 * id) * (1 - air);
    this.root[1] = (mix(-.036 + .020 * c4, -.062 - .040 * c4, r) * w - (.010 + .006 * sway * sway) * id) * (1 - air) - comp * .26 - (s.crouch || 0) * .3;
    this.root[2] = mix(.0, .03, r) * w - comp * .04;
    const lean = mix(.035, .13, r) * w + cl((s.acc || 0) * .018, -.14, .14) + comp * .35 + this.slouch * .5 + (s.crouch || 0) * .4,
      tw = mix(.085, .16, r) * w * (this.fem ? 1.15 : 1),
      hip = mix(this.fem ? .062 : .040, .05, r) * w;
    this.set(B.PEL, lean * .55, -tw * cw, hip * sL + sway * .035 * id);
    this.set(B.SPI, lean * .3 + this.slouch * .5, tw * .8 * cw, -hip * .75 * sL - sway * .03 * id);
    this.set(B.CHE, lean * .3 + .012 * br - .01 + this.slouch * .6, tw * 1.35 * cw, -hip * .35 * sL - sway * .012 * id);
    this.set(B.NEK, .04 - lean * .5 - this.slouch * .7, -tw * .5 * cw);
    this.set(B.HED, -lean * .45 - .02 - this.slouch * .5 + sin(t * .7) * .012 * id, -tw * .35 * cw + sin(t * .31) * .05 * id);
    // arms: opposite to the legs
    const am = mix(.16 + .13 * v, .80, r) * w * this.sw,
      off = mix(.02, -.10, r),
      el = mix(.24 + .05 * v, 1.62, r) * w + .26 * id,
      ab = mix(.115, .16, r) + (this.fem ? -.015 : .02);
    for (const [q, a, z] of [[-1, B.ARL, 1], [1, B.ARR, -1]]) {
      const f = q * cw, g = max(0, f);
      this.set(a, off - (this.fem ? .15 * id : 0) - am * f + (z * sway * .02 + .02) * id, z * (mix(.05, .32, r) * w * f + .06), z * (ab + .015 * br * id - mix(0, .10, r) * g));
      this.set(a + 1, -el - mix(.22, .22, r) * w * g * this.sw, 0, 0);
      this.set(a + 2, -.05, -z * .10, -z * .03);
      this.set(a + 3, mix(.30, 1.25, r * w));
      this.set(a - 1, 0, 0, -z * (.035 + .012 * br * id) + z * mix(0, .05, r));
    }
    // feet
    for (const i of [0, 1]) {
      const u = (ph + i * .5) % 1, z = i ? -1 : 1, F = this.f[i];
      let z0, lift = 0, th;
      if (u < sf) {
        const q = u / sf;
        z0 = A * (1 - 2 * q);
        th = mix(-.30 * (1 - ss(0, .18, q)) + .86 * ss(.56, 1, q), -.06 * (1 - ss(0, .2, q)) + .85 * ss(.42, 1, q), r);
      } else {
        const q = (u - sf) / (1 - sf), m = -min(A * 2.2, S * (1 - sf)) * mix(.55, .8, r), q2 = q * q, q3 = q2 * q;
        z0 = (2 * q3 - 3 * q2 + 1) * -A + (q3 - 2 * q2 + q) * m + (-2 * q3 + 3 * q2) * A + (q3 - q2) * m;
        lift = mix(key(LIFT_W, q), key(LIFT_R, q) * cl(v / 5.5, .5, 1.12), r);
        th = mix(key(TH_W, q), key(TH_R, q), r);
      }
      th *= w;
      lift *= w;
      const [dy, dz] = roll(th), wide = mix(this.fem ? .062 : .078, .045, r) * w + (.098 + (i ? .02 : 0)) * id;
      let x = z * wide,
        y = AY + dy + lift + this.gy[i] * (1 - air),
        zz = z0 + dz + (i ? -.05 : .03) * id + mix(.0, .02, r),
        yaw = z * mix(.10, .03, r) * w + z * (i ? .30 : .14) * id;
      if (air > 0) {
        const vy = cl(s.vy / 4.5, -1, 1),
          fw = v / 6,
          ax = z * .10,
          ay = i ? .16 + .10 * vy : .30 + .16 * vy,
          az = i ? -.24 - .22 * fw : .16 + .22 * fw;
        x = mix(x, ax, air);
        y = mix(y, AY + ay, air);
        zz = mix(zz, az, air);
        th = mix(th, i ? .8 : .35, air);
      }
      F[0] = x + this.root[0] * .4 * id;
      F[1] = y;
      F[2] = zz;
      F[3] = th;
      F[4] = yaw;
      F[5] = 1;
    }
    if (air > 0) {
      const up = cl(.5 + s.vy * .16, 0, 1);
      for (const z of [1, -1]) {
        const a = z > 0 ? B.ARL : B.ARR;
        for (const [b, v] of [[a, [mix(-.25, -1.15, up) + z * .25, 0, z * mix(1.05, .55, up)]], [a + 1, [-.75, 0, 0]]]) {
          const k = b * 3;
          for (let j = 0; j < 3; j++) p[k + j] = mix(p[k + j], v[j], air);
        }
      }
    }
    this.h[0][3] = this.h[1][3] = 0;
    this.fist[0] = this.fist[1] = 0;
    const wind = s.wind || 0;
    this.panel[0] = -max(0, .62 * sin(T2 * ph) * w * .5 + .28 * w) - .06 * v - .02 * sin(t * 2.1);
    this.panel[1] = .22 * w + .09 * v + .05 * sin(t * 1.7) * (1 + wind);
    this.set(B.PNF, this.panel[0] * .8);
    this.set(B.PNB, this.panel[1] * .8);
  }
  // ---- in the water. s = { v }
  water(dt, s) {
    const p = this.p;
    this.t += dt;
    const w = ss(.25, .9, s.v), t = this.t;
    this.ph = (this.ph + dt * mix(.42, .42 + s.v * .19, w)) % 1;
    const ph = this.ph, q = t * 2.6;
    p.fill(0);
    this.swim = w;
    const rl = sin(T2 * ph) * w;
    this.root[0] = 0;
    this.root[1] = mix(-1.44 + .025 * sin(t * 1.9), -1.07, w);
    this.root[2] = 0;
    this.set(B.PEL, mix(.22, 1.40, w), rl * .28, 0);
    this.set(B.SPI, mix(.05, -.05, w), rl * .16);
    this.set(B.CHE, mix(.02, -.12, w), rl * .2);
    this.set(B.NEK, mix(-.12, -.55, w), -rl * .3);
    this.set(B.HED, mix(-.12, -.52, w), -rl * .35);
    for (const z of [1, -1]) {
      const a = z > 0 ? B.ARL : B.ARR,
        u = (ph + (z > 0 ? 0 : .5)) % 1,
        pull = u < .55 ? u / .55 : 1,
        rec = u < .55 ? 0 : (u - .55) / .45,
        ax = u < .55 ? -PI + PI * pull * (1.5 - .5 * pull) : PI * (rec * .5 + .5 * rec * rec),
        rr = sin(PI * rec);
      const sc = q + (z > 0 ? 0 : 1.2);
      this.set(a, mix(-.55 + .22 * sin(sc), ax, w), z * mix(-.5 + .5 * cos(sc), .1, w), z * mix(.95 + .18 * cos(sc), .16 + .5 * rr, w));
      this.set(a + 1, mix(-.85 - .2 * sin(sc), -.25 - 1.25 * rr - .8 * sin(PI * pull) * (rec ? 0 : 1), w));
      this.set(a + 2, mix(-.15, .05, w), 0, 0);
      this.set(a + 3, .12);
      const l = z > 0 ? B.THL : B.THR, k = sin(T2 * ph * 3 + (z > 0 ? 0 : PI)), e = sin(q * .9 + (z > 0 ? 0 : PI));
      this.set(l, mix(-.62 + .32 * e, .06 - .24 * k, w), 0, z * mix(.24, .03, w));
      this.set(l + 1, mix(1.05 - .45 * e, .22 + .2 * max(0, -k), w));
      this.set(l + 2, mix(.3, .95, w));
    }
    this.f[0][5] = this.f[1][5] = 0;
    this.h[0][3] = this.h[1][3] = 0;
  }
  // ---- sitting. seat = hip point, feet and hands = targets in the seat's space, back = lean
  sit(dt, o) {
    this.t += dt;
    const p = this.p, t = this.t;
    p.fill(0);
    const y = o.seat[1] - .95, br = sin(t * 1.5) * .012;
    this.root[0] = o.seat[0];
    this.root[1] = y;
    this.root[2] = o.seat[2];
    const b = o.back ?? .1;
    this.set(B.PEL, b * .5 - .1, o.twist || 0, o.tilt || 0);
    this.set(B.SPI, b * .45 + .06, (o.twist || 0) * .5, -(o.tilt || 0) * .5);
    this.set(B.CHE, b * .45 + .05 + br, (o.twist || 0) * .4, -(o.tilt || 0) * .4);
    this.set(B.NEK, .02 - b * .55);
    this.set(B.HED, -.05 - b * .5, 0, 0);
    for (const i of [0, 1]) {
      const z = i ? -1 : 1, F = this.f[i], f = o.feet[i];
      F[0] = f[0];
      F[1] = f[1];
      F[2] = f[2];
      F[3] = f[3] || 0;
      F[4] = f[4] ?? z * .1;
      F[5] = 1;
      const a = i ? B.ARR : B.ARL, h = o.hands?.[i];
      if (h) {
        const H = this.h[i];
        H[0] = h[0];
        H[1] = h[1];
        H[2] = h[2];
        H[3] = 1;
        this.fist[i] = h[3] ?? 1.15;
      } else {
        this.h[i][3] = 0;
        this.fist[i] = 0;
      }
      this.set(a, -.55, 0, z * .12);
      this.set(a + 1, -.7);
      this.set(a + 2, h?.[4] || 0, h?.[5] || 0, h?.[6] || 0);
      this.set(a + 3, .35);
    }
    this.kn = o.knee;
    this.set(B.PNF, -1.2);
    this.set(B.PNB, .2);
  }
  // ---- short actions laid over whatever else is going on
  acts(dt) {
    const G0 = this.guard = this.guard || 0, up = this.block || 0;
    this.spin = 0;
    if (G0 > .01) {
      const s = sin(this.t * 5.2) * .012, H = this.h;
      for (const i of [0, 1]) {
        const z = i ? -1 : 1, h = H[i];
        h[0] = z * mix(.16, .085, up);
        h[1] = mix(i ? 1.36 : 1.41, 1.54, up) + s * z;
        h[2] = mix(i ? .22 : .33, .25, up);
        h[3] = G0;
        this.fist[i] = mix(this.fist[i], 1.7, G0);
        this.pole[i] = [z * mix(.7, .35, up), -1, -.2];
      }
      this.root[1] -= (.055 + .05 * up) * G0;
      this.f[0][2] += .13 * G0;
      this.f[1][2] -= .15 * G0;
      this.f[1][0] -= .03 * G0;
      this.add(B.PEL, .04 * G0, -.24 * G0);
      this.add(B.CHE, (.08 + .14 * up) * G0, -.06 * G0);
      this.add(B.HED, (.05 + .16 * up) * G0, .28 * G0);
    }
    const a = this.act;
    if (!a) return;
    a.t += dt;
    const u = a.t / a.d;
    if (u >= 1 && !a.loop) {
      this.act = null;
      return;
    }
    const t = a.t,
      H = this.h,
      on = ss(0, a.in || .12, t) * (a.loop ? 1 : ss(a.d, a.d - (a.out || .16), t)),
      g = (i, x, y, z, w = on, f = .3) => {
        H[i][0] = x;
        H[i][1] = y;
        H[i][2] = z;
        H[i][3] = max(w, G0);
        this.fist[i] = f;
      };
    if (a.name === 'jab' || a.name === 'cross' || a.name === 'hook') {
      const hit = a.d * .36,
        k = t < hit ? ss(hit * .38, hit, t) : 1 - ss(hit + .05, a.d * .92, t),
        wu = ss(0, hit * .4, t) * (1 - k),
        R = a.name === 'cross',
        i = R ? 1 : 0,
        z = R ? -1 : 1,
        ho = a.name === 'hook';
      g(1 - i, -z * .13, 1.40, .24, on, 1.7);
      const gx = z * (ho ? .34 : .15),
        x = mix(mix(gx, z * (ho ? .52 : .2), wu), ho ? -z * .10 : z * .01, k),
        y = mix(1.38 - wu * .05, 1.44, k),
        zz = mix(mix(.26, .06, wu), ho ? .56 : .74, k);
      g(i, x, y, zz, on, 1.75);
      const tw = (R ? 1 : -1) * (k * (ho ? .75 : R ? .62 : .42) - wu * .32) * on;
      this.add(B.PEL, .06 * k, tw * .4);
      this.add(B.SPI, .03 * k, tw * .35);
      this.add(B.CHE, .06 * k, tw * .45);
      this.add(B.NEK, 0, -tw * .6);
      this.add(B.HED, .06, -tw * .5);
      this.root[2] += .10 * k;
      this.root[1] -= .05 * on;
      this.f[0][2] += .16 * on;
      this.f[1][2] -= .16 * on;
      this.f[1][3] = max(this.f[1][3], .45 * k * on);
      this.pole[i][0] = z * (ho ? 1.6 : .55);
    }
    else if (a.name === 'kick') {
      const hit = a.d * .42,
        k = t < hit ? ss(hit * .45, hit, t) : 1 - ss(hit + .06, a.d * .85, t),
        ch = ss(0, hit * .5, t) * (1 - ss(a.d * .7, a.d, t));
      const F = this.f[1];
      F[0] = mix(F[0], -.06, ch);
      F[1] = mix(F[1], mix(.62, 1.02, k), ch);
      F[2] = mix(F[2], mix(.18, .80, k), ch);
      F[3] = mix(F[3], mix(.5, -.35, k), ch);
      this.add(B.PEL, -.28 * ch, .2 * k);
      this.add(B.CHE, .16 * ch);
      this.root[1] -= .02 * ch;
      g(0, .2, 1.36, .28, on, 1.7);
      g(1, -.24, 1.22, .10, on, 1.7);
    }
    else if (a.name === 'upper') {
      const hit = a.d * .40,
        k = t < hit ? ss(hit * .5, hit, t) : 1 - ss(hit + .08, a.d * .92, t),
        wu = ss(0, hit * .5, t) * (1 - ss(hit * .55, hit, t));
      g(0, .13, 1.42, .24, on, 1.7);
      g(1, mix(-.20, -.03, k), mix(mix(1.28, .92, wu), 1.68, k), mix(mix(.24, .12, wu), .44, k), on, 1.75);
      this.pole[1] = [-.5, -1, -.4];
      const tw = (.62 * k - .5 * wu) * on;
      this.root[1] += (.05 * k - .15 * wu) * on;
      this.root[2] += .10 * k;
      this.add(B.PEL, .12 * wu - .06 * k, tw * .5);
      this.add(B.SPI, .16 * wu - .08 * k, tw * .4);
      this.add(B.CHE, .10 * wu - .10 * k, tw * .5);
      this.add(B.HED, -.05 * k, -tw * .8);
      this.f[1][3] = max(this.f[1][3], .6 * k);
      this.f[1][2] -= .10 * on;
      this.f[0][2] += .12 * on;
    }
    else if (a.name === 'round' || a.name === 'spin') {
      const sp = a.name === 'spin',
        hit = a.d * (sp ? .52 : .44),
        k = t < hit ? ss(hit * .45, hit, t) : 1 - ss(hit + .07, a.d * .88, t),
        ch = ss(hit * .15, hit * .7, t) * (1 - ss(a.d * .72, a.d, t)),
        th = ss(hit * .5, hit + .08, t);
      if (sp) this.spin = PI * 2 * ss(0, hit * 1.02, t);
      const F = this.f[1], X = mix(-.50, .20, th), Z = mix(.10, .72, k), Y = mix(.70, sp ? 1.22 : 1.12, k);
      F[0] = mix(F[0], X, ch);
      F[1] = mix(F[1], Y, ch);
      F[2] = mix(F[2], Z, ch);
      F[3] = mix(F[3], mix(.7, .2, k), ch);
      F[4] = mix(F[4], .9 * k, ch);
      this.f[0][4] += .5 * k * ch;
      this.add(B.PEL, -.18 * ch, .55 * k * ch, .30 * ch);
      this.add(B.SPI, .02, -.12 * k * ch, .12 * ch);
      this.add(B.CHE, .06 * ch, -.30 * k * ch, .10 * ch);
      this.add(B.HED, .06 * ch, -.25 * k, -.30 * ch);
      this.root[0] += .07 * ch;
      this.root[1] -= .02 * ch;
      g(0, .22, 1.40, .24, on, 1.7);
      g(1, mix(-.24, -.40, k), mix(1.30, 1.02, k), mix(.14, -.18, k), on, 1.6);
    }
    else if (a.name === 'fly') {
      const k = ss(.02, .16, t) * (1 - ss(a.d * .72, a.d, t)), F = this.f[1], Q = this.f[0];
      F[0] = mix(F[0], -.05, k);
      F[1] = mix(F[1], .98, k);
      F[2] = mix(F[2], .82, k);
      F[3] = mix(F[3], -.3, k);
      Q[0] = mix(Q[0], .12, k);
      Q[1] = mix(Q[1], .55, k);
      Q[2] = mix(Q[2], -.05, k);
      Q[3] = mix(Q[3], 1.0, k);
      this.add(B.PEL, -.42 * k, .25 * k);
      this.add(B.CHE, .22 * k);
      this.add(B.HED, .18 * k);
      g(0, .30, 1.34, .30, on, 1.6);
      g(1, -.38, 1.16, -.08, on, 1.6);
    }
    else if (a.name === 'ram') {
      const k = ss(0, .12, t) * (1 - ss(a.d * .6, a.d, t));
      this.root[1] -= .12 * k;
      this.root[2] += .12 * k;
      this.add(B.PEL, .32 * k, -.35 * k);
      this.add(B.SPI, .16 * k, -.2 * k);
      this.add(B.CHE, .14 * k, -.3 * k);
      this.add(B.HED, -.4 * k, .7 * k);
      g(1, -.10, 1.24, .34, on, 1.6);
      g(0, .22, 1.10, .14, on, 1.6);
      this.f[0][2] -= .1 * k;
      this.f[1][2] += .22 * k;
    }
    else if (a.name === 'sweep') {
      const hit = a.d * .42,
        k = t < hit ? ss(hit * .4, hit, t) : 1 - ss(hit + .06, a.d * .85, t),
        ch = ss(0, hit * .5, t) * (1 - ss(a.d * .7, a.d, t)),
        F = this.f[1];
      this.root[1] -= .34 * ch;
      F[0] = mix(F[0], mix(-.5, .12, k), ch);
      F[1] = mix(F[1], .13, ch);
      F[2] = mix(F[2], mix(.2, .74, k), ch);
      F[3] = mix(F[3], .1, ch);
      this.add(B.PEL, .30 * ch, .35 * k);
      this.add(B.SPI, .2 * ch);
      this.add(B.CHE, .1 * ch);
      this.add(B.HED, -.35 * ch);
      g(0, .24, 1.0, .30, on, 1.4);
      g(1, -.36, .92, .06, on, 1.4);
    }
    else if (a.name === 'dodge') {
      const k = sin(PI * min(1, u * 1.08)), x = a.x || 0, z = a.z || 0;
      this.root[1] -= .30 * k;
      this.root[0] += .10 * x * k;
      this.add(B.PEL, (.30 + .22 * z) * k, 0, -.22 * x * k);
      this.add(B.SPI, .22 * k, 0, -.18 * x * k);
      this.add(B.CHE, .18 * k, 0, -.15 * x * k);
      this.add(B.HED, -.35 * k, 0, .28 * x * k);
      this.f[0][0] += .14 * k;
      this.f[1][0] -= .14 * k;
      this.f[x > 0 ? 0 : 1][1] += .10 * sin(PI * min(1, u * 1.9));
      g(0, .16, 1.22, .28, on, 1.5);
      g(1, -.16, 1.20, .26, on, 1.5);
    }
    else if (a.name === 'gut') {
      const k = sin(PI * Math.pow(u, .62));
      this.add(B.PEL, .22 * k);
      this.add(B.SPI, .34 * k);
      this.add(B.CHE, .32 * k);
      this.add(B.HED, .10 * k);
      this.root[1] -= .09 * k;
      this.root[2] -= .10 * k;
      g(0, .06, 1.02, .20, k, 1.2);
      g(1, -.06, 1.06, .20, k, 1.2);
    }
    else if (a.name === 'stag') {
      const k = sin(PI * Math.pow(u, .7)), q = sin(t * 9) * k;
      this.add(B.PEL, -.12 * k, .16 * q, .10 * q);
      this.add(B.CHE, -.20 * k, .2 * q, -.12 * q);
      this.add(B.HED, -.22 * k, .3 * q, .2 * q);
      this.root[0] += .07 * q;
      g(0, .42, 1.12 + .1 * q, .10, k * .9, .4);
      g(1, -.42, 1.10 - .1 * q, .12, k * .9, .4);
    }
    else if (a.name === 'wind') {
      const k = ss(0, a.d * .8, t);
      g(1, -.30, 1.42, -.02 - .10 * k, on, 1.7);
      g(0, .14, 1.38, .30, on, 1.7);
      this.add(B.PEL, 0, -.22 * k);
      this.add(B.CHE, -.04 * k, -.40 * k);
      this.add(B.HED, 0, .5 * k);
      this.root[2] -= .05 * k;
    }
    else if (a.name === 'wave') {
      g(1, -.34 + .10 * sin(t * 11), 1.74, .20, on, .05);
      this.pole[1] = [-1, -.4, -.2];
      this.add(B.CHE, -.03 * on, 0, .03 * on);
    }
    else if (a.name === 'phone') {
      g(1, -.11, 1.60, .10, on, 1.1);
      this.pole[1] = [-1, -.8, 0];
      this.add(B.HED, .03 * on, 0, -.10 * on);
    }
    else if (a.name === 'text') {
      g(1, -.05, 1.24, .30, on, 1.0);
      g(0, .07, 1.22, .30, on, .8);
      this.add(B.NEK, .22 * on);
      this.add(B.HED, .26 * on);
    }
    else if (a.name === 'photo') {
      g(0, .10, 1.55, .40, on, .9);
      g(1, -.10, 1.55, .40, on, .9);
      this.add(B.CHE, -.03 * on);
    }
    else if (a.name === 'talk') {
      const q = sin(t * 2.3 + a.d) * .5 + sin(t * 3.7) * .5;
      g(0, .24 + .05 * q, 1.12 + .10 * max(0, q), .28 + .06 * q, on * ss(-.3, .5, sin(t * .9 + a.d * 3)), .15);
      g(1, -.24, 1.10 + .11 * max(0, -q), .29, on * ss(-.4, .5, sin(t * .7 + 2 + a.d)), .15);
      this.add(B.HED, .05 * sin(t * 2.9) * on, .08 * sin(t * 1.3) * on);
    }
    else if (a.name === 'give') {
      const k = sin(PI * cl(u, 0, 1));
      g(1, -.10, 1.10, .22 + .30 * k, on, .5);
      this.add(B.CHE, .08 * k);
    }
    else if (a.name === 'eat' || a.name === 'drink' || a.name === 'sip') {
      const q = bite(a), k = q.k, e = a.name === 'eat', s = a.name === 'sip', ch = (1 - k) * sin(t * 13) * .5 + .5;
      g(1, mix(-.17, -.045, k), mix(1.16, e ? 1.435 : s ? 1.485 : 1.355, k), mix(.29, e ? .195 : .18, k), on, 1.3);
      this.pole[1] = [-.75, -1, -.1];
      this.add(B.HED, ((s ? -.26 : .13) * k + (e && t > .9 ? .022 * ch : 0)) * on, -.06 * k * on);
      this.add(B.NEK, (s ? -.10 : .10) * k * on);
    }
    else if (a.name === 'bowl') {
      const q = bite(a), k = q.k;
      g(0, .10, mix(1.12, 1.29, k), mix(.27, .22, k), on, .5);
      g(1, mix(-.15, -.13, k), mix(1.27, 1.42, k), mix(.27, .23, k), on, 1.2);
      this.add(B.HED, (.20 + .06 * k + .02 * sin(t * 13) * (1 - k)) * on);
      this.add(B.NEK, .12 * on);
      this.add(B.CHE, .05 * on);
    }
    else if (a.name === 'rack') {
      const k=sin(t*3.2)*.5+.5;
      this.add(B.PEL,.3*on);this.add(B.CHE,.16*on);this.add(B.HED,.3*on);
      for(const i of [0,1])g(i,(i?-1:1)*(.15+.035*k),1.08+.02*sin(t*4+i),.68+.05*k,on,.8);
    }
    else if (a.name === 'wash') {
      const k = ss(.2, .8, sin(t * 2.2 - .6) * .5 + .5);
      for (const i of [0, 1]) g(i, (i ? -1 : 1) * mix(.05, .045, k), mix(1.02, 1.46, k) + .012 * sin(t * 16) * k, mix(.42, .20, k), on, .5);
      this.add(B.PEL, .22 * on);
      this.add(B.CHE, .16 * on);
      this.add(B.HED, .24 * on);
    }
    else if (a.name === 'stir') {
      g(1, -.10 + .05 * cos(t * 4.2), 1.17, .40 + .05 * sin(t * 4.2), on, .9);
      g(0, .20, 1.03, .30, on, .6);
      this.add(B.HED, .26 * on);
      this.add(B.CHE, .08 * on);
    }
    else if (a.name === 'bow') { // incense between both hands, three bows
      const k = max(0, sin((t - .9) * 3.9)) * ss(.8, 1.1, t) * (1 - ss(2.9, 3.2, t));
      g(0, .022, mix(1.36, 1.30, k), .27, on, .5);
      g(1, -.022, mix(1.36, 1.30, k), .27, on, .5);
      this.add(B.PEL, .28 * k);
      this.add(B.CHE, .14 * k);
      this.add(B.HED, .10 * on + .16 * k);
    }
    else if (a.name === 'shirt') { // off over the head, then the new one on
      const q = u < .46 ? ss(.08, .36, u) : 1 - ss(.56, .86, u), w = on * (u < .92 ? 1 : 1 - ss(.92, 1, u));
      for (const i of [0, 1]) {
        const z = i ? -1 : 1;
        g(i, z * mix(.17, .13, q), mix(1.0, 1.93, q), mix(.17, .10, sin(PI * q) * .5 + q * .5) + .10 * sin(PI * q), w, .9);
        this.pole[i] = [z, mix(-1, .2, q), mix(-.4, .5, q)];
      }
      this.add(B.HED, .22 * sin(PI * q));
      this.add(B.CHE, -.06 * q);
      this.add(B.SPI, 0, 0, .05 * sin(t * 7) * on);
    }
    else if (a.name === 'pants') {
      const k = u < .48 ? ss(.06, .42, u) : 1 - ss(.54, .88, u);
      this.root[1] -= .20 * k;
      this.root[2] -= .06 * k;
      this.add(B.PEL, .75 * k);
      this.add(B.SPI, .30 * k);
      this.add(B.HED, -.15 * k);
      for (const i of [0, 1]) g(i, (i ? -1 : 1) * .19, mix(.98, .40, k), mix(.10, .24, k), on, .9);
    }
    else if (a.name === 'hat' || a.name === 'bag') {
      const k = sin(PI * cl(u, 0, 1)), h = a.name === 'hat';
      g(1, h ? -.10 : -.20, h ? mix(1.2, 1.74, k) : 1.42, h ? mix(.25, .12, k) : .12, on, .8);
      g(0, h ? .10 : .20, h ? mix(1.2, 1.74, k) : 1.42, h ? mix(.25, .12, k) : .12, on, .8);
      this.add(B.HED, .12 * k);
    }
    else if (a.name === 'cheer') {
      const j = abs(sin(t * 6));
      g(0, .28, 1.80 + .06 * j, .08, on, 1.6);
      g(1, -.28, 1.80 + .06 * j, .08, on, 1.6);
      this.root[1] += .03 * j * on;
    }
    else if (a.name === 'taichi') {
      const q = t * .55, s = sin(q), c = cos(q);
      g(0, .22 + .16 * s, 1.18 + .22 * c, .34 + .06 * s, on, .1);
      g(1, -.22 + .16 * s, 1.18 - .22 * c, .34 - .06 * s, on, .1);
      this.root[1] -= (.07 + .03 * cos(q * 2)) * on;
      this.root[0] += .07 * s * on;
      this.f[0][0] += .10 * on;
      this.f[1][0] -= .10 * on;
      this.add(B.CHE, 0, .25 * s * on);
    }
    else if (a.name === 'stretch') {
      const q = ss(-.6, .6, sin(t * 1.1));
      g(0, .16 + .1 * q, 1.72 + .1 * q, .05, on, .2);
      g(1, -.16 - .1 * q, 1.72 + .1 * q, .05, on, .2);
      this.add(B.CHE, -.06 * q, 0, .16 * sin(t * .55) * on);
      this.add(B.SPI, 0, 0, .14 * sin(t * .55) * on);
    }
    else if (a.name === 'sell') {
      g(0, .22, 1.02 + .05 * sin(t * 2.2), .34, on, .6);
      g(1, -.16 + .08 * sin(t * 2.2 + 1), 1.05, .36, on, .7);
      this.add(B.CHE, .10 * on);
      this.add(B.HED, .12 * on, .2 * sin(t * .5) * on);
    }
    else if (a.name === 'hail') {
      g(1, -.42, 1.50 + .06 * sin(t * 5), .34, on, .1);
      this.pole[1] = [-1, -.6, -.2];
    }
    else if (a.name === 'flinch') {
      const k = sin(PI * u);
      this.add(B.PEL, -.10 * k, a.s * .3 * k);
      this.add(B.CHE, -.22 * k, a.s * .5 * k);
      this.add(B.HED, -.35 * k, a.s * .4 * k);
      g(0, .16, 1.42, .22, k * .8, .8);
      g(1, -.16, 1.42, .22, k * .8, .8);
    }
    else if (a.name === 'push') {
      g(0, .16, 1.28, .52, on, .1);
      g(1, -.16, 1.28, .52, on, .1);
      this.add(B.CHE, .08 * on);
    }
    else if (a.name === 'carry') {
      const w = (a.w || .2) + .04;
      g(0, w, 1.02, .40, on, .5);
      g(1, -w, 1.02, .40, on, .5);
      this.add(B.CHE, -.05 * on);
      this.add(B.PEL, -.03 * on);
    }
    else if (a.name === 'pick') {
      const k = sin(PI * u);
      this.root[1] -= .42 * k;
      this.add(B.PEL, .5 * k);
      this.add(B.SPI, .35 * k);
      g(1, -.12, mix(1.0, .24, k), .42, k, .8);
    }
    else if (a.name === 'row') {
      const q = t * 2.5, s = sin(q), c = cos(q);
      g(0, -.02 + .04 * s, 1.02 + .07 * c, .42 + .20 * s, on, 1.3);
      g(1, .02 - .04 * s, 1.10 + .07 * c, .42 + .20 * s, on, 1.3);
      this.add(B.PEL, .10 + .12 * s);
      this.add(B.CHE, .08 + .10 * s);
      this.root[2] += .05 * s;
      this.f[0][2] += .16;
      this.f[1][2] -= .16;
    }
  }
  // ---- lying after a knock, then getting up. k = 0 lying .. 1 standing, back = fell backwards
  fallen(dt, k, back, hit) {
    this.t += dt;
    const p = this.p, z = back ? -1 : 1, a = ss(0, .45, k), b = ss(.35, 1, k), ly = 1 - a;
    p.fill(0);
    const tw = hit * 1.5;
    this.root[0] = 0;
    this.root[1] = mix(mix(-.80, -.52, a), 0, b);
    this.root[2] = mix(0, -.05, b);
    this.set(B.PEL, mix(mix(z * 1.45, .75, a), 0, b), 0, sin(tw * 5) * .2 * hit);
    this.set(B.SPI, mix(mix(.08, .4, a), 0, b));
    this.set(B.CHE, mix(mix(.05, .3, a), 0, b));
    this.set(B.NEK, back ? .2 * ly : -.5 * ly);
    this.set(B.HED, back ? .2 * ly : -.3 * ly);
    for (const q of [1, -1]) {
      const A = q > 0 ? B.ARL : B.ARR, l = q > 0 ? B.THL : B.THR;
      this.set(A, mix(mix(back ? -.4 : -2.2, -1.1, a), 0, b) + sin(tw * 7 + q) * .7 * hit, 0, q * mix(mix(.95, .35, a), .13, b));
      this.set(A + 1, mix(mix(-.8, -.35, a), -.25, b));
      this.set(A + 3, .3);
      this.set(l, mix(mix(q > 0 ? -.45 : -.1, q > 0 ? -1.7 : -.5, a), 0, b) + sin(tw * 6 + q * 2) * .5 * hit, 0, q * .14 * ly);
      this.set(l + 1, mix(mix(q > 0 ? .9 : .3, q > 0 ? 1.9 : 1.95, a), 0, b));
      this.set(l + 2, mix(mix(.5, q > 0 ? -.2 : -.6, a), 0, b));
    }
    this.f[0][5] = this.f[1][5] = ss(.7, 1, k);
    for (const i of [0, 1]) {
      const F = this.f[i], q = i ? -1 : 1;
      F[0] = q * .1;
      F[1] = AY;
      F[2] = i ? -.05 : .03;
      F[3] = 0;
      F[4] = q * .15;
    }
    this.h[0][3] = this.h[1][3] = 0;
  }
  // asleep on his back: arms down, legs straight
  rest() {
    for (const q of [1, -1]) {
      const A = q > 0 ? B.ARL : B.ARR, l = q > 0 ? B.THL : B.THR;
      this.set(A, q > 0 ? -.12 : -.55, 0, q * .22);
      this.set(A + 1, q > 0 ? -.2 : -1.25);
      this.set(l, -.10, 0, q * .10);
      this.set(l + 1, .16);
    }
  }
  // climbing over a quay edge: u 0..1, hands stay on the edge at height y in front
  climb(dt, u, y) {
    this.t += dt;
    const p = this.p;
    p.fill(0);
    const a = ss(0, .55, u), b = ss(.5, 1, u);
    this.root[0] = 0;
    this.root[1] = 0;
    this.root[2] = 0;
    this.set(B.PEL, .25 * a * (1 - b) + .1, 0, .1 * sin(PI * u));
    this.set(B.SPI, .2 * a * (1 - b));
    this.set(B.CHE, .25 * a * (1 - b));
    this.set(B.HED, -.3 * (1 - b));
    for (const i of [0, 1]) {
      const z = i ? -1 : 1;
      this.set(i ? B.ARR : B.ARL, -.6, 0, z * .2);
      this.set(i ? B.FOR : B.FOL, -.6);
      const H = this.h[i];
      H[0] = z * .22;
      H[1] = y;
      H[2] = .34;
      H[3] = 1 - ss(.72, .95, u);
      this.fist[i] = .2;
      const F = this.f[i], up = i ? ss(.35, .75, u) : ss(.55, .95, u);
      F[0] = z * .12;
      F[1] = mix(.25 + .2 * sin(PI * up), AY, up) + (i ? .25 : .1) * sin(PI * up);
      F[2] = mix(-.22, i ? .22 : 0, up) * (1 - b * .6);
      F[3] = .6 * (1 - up);
      F[4] = 0;
      F[5] = 1;
    }
  }
  // ---- turn angles into matrices; out = Float32Array, at = start of the row, M = place of the body
  solve(out, at, M, dt) {
    const p = this.p, sk = this.sk, P0 = [B.NEK * 3, B.NEK * 3 + 1, B.HED * 3, B.HED * 3 + 1].map(i => [i, p[i]]);
    for (const i of [0, 1]) this.lk[i] = mix(this.lk[i], this.look[i], 1 - exp(-dt * 6));
    p[B.NEK * 3 + 1] += this.lk[0] * .4;
    p[B.HED * 3 + 1] += this.lk[0] * .6;
    p[B.HED * 3] += this.lk[1] * .6;
    p[B.NEK * 3] += this.lk[1] * .4;
    for (const i of [0, 1])
      if (this.fist[i])
        p[(i ? B.FIR : B.FIL) * 3] = mix(p[(i ? B.FIR : B.FIL) * 3], this.fist[i] > 1.45 ? 2.2 : this.fist[i], this.h[i][3]);
    fk(sk, p, this.root);
    for (const i of [0, 1]) {
      const F = this.f[i], a = i ? B.THR : B.THL;
      if (F[5] > .01) {
        let x = F[0], y = F[1], z = F[2];
        const w = F[5];
        if (w < 1) {
          const k = (a + 2) * 12;
          x = mix(W[k + 3], x, w);
          y = mix(W[k + 7], y, w);
          z = mix(W[k + 11], z, w);
        }
        const pol = this.kn ? [(i ? -1 : 1) * this.kn, .1, 1] : [(i ? -1 : 1) * .10, 0, 1];
        reach(sk, a, [x, y, z], pol);
        const s = (a + 1) * 12,
          o = sk.off,
          j = (a + 2) * 3,
          k = (a + 2) * 12,
          th = F[3],
          c = cos(F[4]),
          n = sin(F[4]),
          ct = cos(th),
          st = sin(th);
        W[k + 3] = W[s] * o[j] + W[s + 1] * o[j + 1] + W[s + 2] * o[j + 2] + W[s + 3];
        W[k + 7] = W[s + 4] * o[j] + W[s + 5] * o[j + 1] + W[s + 6] * o[j + 2] + W[s + 7];
        W[k + 11] = W[s + 8] * o[j] + W[s + 9] * o[j + 1] + W[s + 10] * o[j + 2] + W[s + 11];
        W[k] = c;
        W[k + 1] = n * st;
        W[k + 2] = n * ct;
        W[k + 4] = 0;
        W[k + 5] = ct;
        W[k + 6] = -st;
        W[k + 8] = -n;
        W[k + 9] = c * st;
        W[k + 10] = c * ct;
        p[(a + 3) * 3] = -cl(th, 0, .95) * .9;
        redo(sk, p, [a + 3]);
      }
      const H = this.h[i], b = i ? B.ARR : B.ARL;
      if (H[3] > .01) {
        const k = (b + 2) * 12, w = H[3];
        reach(sk, b, [mix(W[k + 3], H[0], w), mix(W[k + 7], H[1], w), mix(W[k + 11], H[2], w)], this.pole[i]);
        redo(sk, p, [b + 2, b + 3]);
        if (this.fist[i] > 1.45) {
          const q = (b + 3) * 12, y = 1 - .46 * w, z = 1 + .25 * w;
          for (const c of [0, 4, 8]) {
            W[q + c + 1] *= y;
            W[q + c + 2] *= z;
          }
        }
        if (i) redo(sk, p, [B.PRP]);
      }
      this.pole[i][0] = i ? -.55 : .55;
      this.pole[i][1] = -1;
      this.pole[i][2] = -.35;
    }
    for (const [i, v] of P0) p[i] = v; // drawn again without a step in between: do not add the glance twice
    this.kn = 0;
    if (this.ft > 0 && this.old) {
      this.ft -= dt;
      const w = cl(this.ft / this.fd, 0, 1), k = w * w * (3 - 2 * w), O = this.old;
      for (let b = 0; b < NB; b++) {
        const q = b * 12;
        for (let j = 0; j < 12; j++) W[q + j] = mix(W[q + j], O[q + j], k);
        for (let c = 0; c < 3; c++) {
          const l = hypot(W[q + c], W[q + 4 + c], W[q + 8 + c]) || 1;
          W[q + c] /= l;
          W[q + 4 + c] /= l;
          W[q + 8 + c] /= l;
        }
      }
    }
    (this.last ||= new Float32Array(NB * 12)).set(W);
    if (out) skinM(sk, out, at, M);
  }
  // place of a bone after solve(), in the body's own space
  bone(b) {
    const k = b * 12;
    return [this.last[k + 3], this.last[k + 7], this.last[k + 11]];
  }
}
export const pal = (D, at, P, mask = 0) => {
  for (let i = 1; i < 8; i++) {
    const c = P[i] || [1, 1, 1], k = at + (78 + i) * 4;
    D[k] = c[0];
    D[k + 1] = c[1];
    D[k + 2] = c[2];
    D[k + 3] = c[3] || 0; // cloth pattern, see patt() in shaders.js
  }
  // part 5 is the tall hair on top: tucked away under a helmet (2), a nón lá (8) or a hat from the closet (64)
  D[at + 86 * 4] = mask & 74 ? mask : mask | 32;
  D[at + 86 * 4 + 1] = P.hero || 0; // softer light on the leading man
};
