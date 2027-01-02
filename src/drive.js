// Vehicles in motion: motorbikes, cars, boats. Easy to steer, heavy enough to feel real.
import { headM } from './anim.js';
import { CARS } from './rides.js';
import { carStep, bikeStep } from './tire.js';
import { AUTO, MOTO } from './fleet.js';
import { PKL } from './rides2.js';
import { clamp, lerp } from './util.js';
import { memorialQuiet } from './ninhkieu.js';
import { wheelAt, rim, shaft, gaugeAt, wiper, buildCabin } from './cabin.js';
import { TANK_BODY } from './tank.js';
const { sin, cos, abs, min, max, hypot, atan2, atan, PI, exp, sign, tan } = Math,
  ss = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
export const mm = (A, B, O = new Float32Array(12)) => {
  for (let r = 0; r < 12; r += 4) {
    const a = A[r], b = A[r + 1], c = A[r + 2];
    for (let k = 0; k < 4; k++)
      O[r + k] = a * B[k] + b * B[4 + k] + c * B[8 + k] + (k === 3 ? A[r + 3] : 0);
  }
  return O;
};
const rx = (t, x, y, z) => {
  const c = cos(t), s = sin(t);
  return [1, 0, 0, x, 0, c, -s, y, 0, s, c, z];
},
  ry = (t, x, y, z) => {
    const c = cos(t), s = sin(t);
    return [c, 0, s, x, 0, 1, 0, y, -s, 0, c, z];
  };
export const about = (p, a, t) => {
  const c = cos(t),
    s = sin(t),
    k = 1 - c,
    [x, y, z] = a,
    R = [x * x * k + c, x * y * k - z * s, x * z * k + y * s, 0, y * x * k + z * s, y * y * k + c, y * z * k - x * s, 0, z * x * k - y * s, z * y * k + x * s, z * z * k + c, 0];
  for (const r of [0, 4, 8]) R[r + 3] = p[r / 4] - R[r] * p[0] - R[r + 1] * p[1] - R[r + 2] * p[2];
  return R;
};
export const KINDS = {
  so: {
    type: 'bike',
    name: 'Xe số',
    B: MOTO.so.B,
    wb: 1.22,
    vmax: 17.5,
    acc: 5.2,
    brk: 9.5,
    R: [[0, .62, .26], [0, -.62, .26]],
    half: [.36, .95],
    cam: 4.3
  },
  ga: {
    type: 'bike',
    name: 'Xe tay ga',
    B: MOTO.ga.B,
    wb: 1.25,
    vmax: 18.5,
    acc: 5.0,
    brk: 9.5,
    R: [[0, .62, .26], [0, -.62, .26]],
    half: [.36, .95],
    cam: 4.3
  },
  sedan: { type: 'car', name: 'Xe hơi', vmax: 29, acc: 5.8, brk: 11 },
  hatch: { type: 'car', name: 'Xe nhỏ', vmax: 25, acc: 5.4, brk: 11 },
  suv: { type: 'car', name: 'Xe gầm cao', vmax: 28, acc: 5.2, brk: 10.5 },
  van: { type: 'car', name: 'Xe chở khách', vmax: 23, acc: 3.8, brk: 9 },
  taxi: { type: 'car', name: 'Taxi VinFast', C: 'vf5', vmax: 25, acc: 5.2, brk: 11 },
  cop: { type: 'car', name: 'Xe công an', C: 'sedan', vmax: 30, acc: 7, brk: 12 },
  copbike: {
    type: 'bike',
    name: 'Xe máy công an',
    B: MOTO.exciter.B,
    wb: 1.22,
    vmax: 20.5,
    acc: 6.4,
    brk: 10,
    R: [[0, .62, .26], [0, -.62, .26]],
    half: [.36, .95],
    cam: 4.3
  },
  pkl: {
    type: 'bike',
    name: 'Mô tô phân khối lớn',
    B: PKL,
    wb: 1.44,
    vmax: 47,
    acc: 13,
    brk: 13,
    grip: 11.5,
    big: 1,
    R: [[0, .70, .28], [0, -.70, .28]],
    half: [.38, 1.05],
    cam: 4.7
  },
  tank: { type: 'car', tank: true, name: 'Xe tăng', vmax: 16, acc: 3.4, brk: 9, grip: 13, big: 1, C: TANK_BODY },
  sport: { type: 'car', name: 'Siêu xe', vmax: 56, acc: 13.5, brk: 16, grip: 13, big: 1 },
  roadster: { type: 'car', name: 'Xe mui trần', vmax: 44, acc: 9.8, brk: 14, grip: 11.4, big: 1 },
  lux: { type: 'car', name: 'Xe sang', vmax: 42, acc: 8.4, brk: 13, grip: 10.4, big: 1 },
  cano: { type: 'boat', name: 'Ca nô cao tốc', vmax: 22, acc: 7.5, half: [1.1, 3.4], cam: 9, motor: [0, 0, -3.42] },
  volai: { type: 'boat', name: 'Vỏ lãi', vmax: 11.5, acc: 3.6, half: [.7, 3.8], cam: 7.4 },
  sampan: { type: 'boat', name: 'Xuồng ba lá', vmax: 2.6, acc: 1.3, half: [.68, 2.9], cam: 5.6 }
};
for (const k in MOTO) {
  const o = MOTO[k];
  KINDS[k] = { ...KINDS[o.like], ...KINDS[k], name: o.name, B: o.B, like: o.like };
  if (o.v) {
    KINDS[k].vmax *= o.v;
    KINDS[k].acc *= o.v;
  }
}
for (const k in AUTO) {
  const o = AUTO[k];
  KINDS[k] = { ...KINDS[k] || KINDS[o.base], name: o.name, like: KINDS[k] ? k : o.base };
}
for (const k in KINDS) {
  const o = KINDS[k];
  if (o.type !== 'boat' && !o.big) {
    o.vmax *= o.type === 'car' ? 1.24 : 1.16;
    o.acc *= o.type === 'car' ? 1.18 : 1.12;
    o.brk *= 1.1;
  }
  if (o.type === 'car') {
    const C = o.C = o.tank ? TANK_BODY : CARS[o.C || k];
    o.wb = C.wf - C.wr;
    o.half = [C.w, C.L];
    o.R = [[0, C.L - C.w * .92, C.w * .92], [0, 0, C.w * .92], [0, -C.L + C.w * .92, C.w * .92]];
    o.cam = 5.05 + (C.top - 1.4) * 1.7 + (C.L - 2.2) * .8;
  }
}
let ID = 1;
const mass = r => r.K.type === 'bike' ? r.K.big ? .3 : .2 : r.K.C ? r.K.C.L * r.K.C.top * .33 : 2;
export class Ride {
  constructor(kind, x, z, yaw, col = [.6, .05, .04]) {
    this.id = ID++;
    this.kind = kind;
    this.K = KINDS[kind];
    this.x = x;
    this.z = z;
    this.y = 0;
    this.yaw = yaw;
    this.vx = this.vz = 0;
    this.v = 0;
    this.steer = 0;
    this.roll = 0;
    this.pitch = 0;
    this.spin = 0;
    this.col = col;
    this.door = 0;
    this.on = false;
    this.lit = [0, 0, 0, 0];
    this.yr = 0;
    this.rev = 0;
    this.ph = this.id * 1.7;
    this.oar = 0;
    this.lean = 0;
    this.sq = 0;
    this.brake = 0;
    this.M = new Float32Array(12);
    this.hits = 0;
    this.hp = 100;
    this.nos = 1;
    this.mod = null;
    this.gr = 9;
  }
  get f() { return [sin(this.yaw), cos(this.yaw)]; }
  // a point given in the vehicle's own space, in world metres
  at(x, y, z) {
    const M = this.M;
    return [this.x + M[0] * x + M[1] * y + M[2] * z, this.y + M[4] * x + M[5] * y + M[6] * z, this.z + M[8] * x + M[9] * y + M[10] * z];
  }
  roadBlocked(W, x, z, r) {
    const y = this.roadY ?? this.y, floor = W.floor(x, z, y);
    if (floor == null ? !this.wetOk : this.bridgeY > 1.25 && this.bridgeY - floor > 1.25) return true;
    return W.hit(x, z, r, y) || W.prop(x, z, r, y);
  }
  free(W, x, z, yaw, skip) {
    const s = sin(yaw), c = cos(yaw), K = this.K;
    if (K.type === 'boat') {
      const [w, l] = K.half;
      for (const [a, b] of [[0, l * .94], [w * .8, l * .4], [-w * .8, l * .4], [w * .9, -l * .5], [-w * .9, -l * .5], [0, -l * .95]]) {
        const px = x + s * b + c * a, pz = z + c * b - s * a;
        if (!waterAt(W, px, pz)) return [px, pz];
      }
      return null;
    }
    // the memorial square is closed to vehicles: [.., 1, depth of the deepest part]
    let in0 = null;
    for (const [, b, r] of K.R) {
      const px = x + s * b, pz = z + c * b, q = memorialQuiet(px, pz, r) - r;
      if (q < 0 && !(in0?.[5] <= q)) in0 = [px, pz, r, undefined, 1, q];
    }
    if (in0) return in0;
    for (const [, b, r] of K.R) {
      const px = x + s * b, pz = z + c * b;
      if (this.roadBlocked(W, px, pz, r)) return [px, pz, r];
    }
    if (skip)
      for (const o of skip)
        if (o !== this && !o.gone && o.K.type !== 'boat' && Math.abs(o.y - (this.roadY ?? this.y)) < 1.65) {
          const dx = o.x - x, dz = o.z - z;
          if (dx * dx + dz * dz > 42) continue;
          const os = sin(o.yaw), oc = cos(o.yaw);
          for (const [, b, r] of K.R) {
            const px = x + s * b - o.x, pz = z + c * b - o.z, u = px * oc - pz * os, v = px * os + pz * oc;
            if (abs(u) < o.K.half[0] + r * .9 && abs(v) < o.K.half[1] + r * .9) return [px + o.x, pz + o.z, r, o];
          }
        }
    return null;
  }
  normal(W, p) {
    let nx = 0, nz = 0;
    const boat = this.K.type === 'boat', r = p[2] || .3;
    if (p[3]) {
      const o = p[3], dx = p[0] - o.x, dz = p[1] - o.z, l = hypot(dx, dz) || 1;
      return [dx / l, dz / l];
    }
    for (let i = 0; i < 16; i++) {
      const a = i * PI / 8, c = cos(a), s = sin(a), px = p[0] + c * (boat ? 1.4 : .5), pz = p[1] + s * (boat ? 1.4 : .5);
      if (boat ? !waterAt(W, px, pz) : memorialQuiet(px, pz, r) < r || this.roadBlocked(W, px, pz, r)) {
        nx -= c;
        nz -= s;
      }
    }
    const l = hypot(nx, nz);
    return l < .01 ? null : [nx / l, nz / l];
  }
  // c = { gas -1..1, turn -1..1 (left is +), hb }
  step(dt, c, W, others) {
    const K = this.K, bike = K.type === 'bike', boat = K.type === 'boat', f = this.f;
    let vf = this.vx * f[0] + this.vz * f[1], vl = this.vx * f[1] - this.vz * f[0];
    const sp = abs(vf);
    let turned = null;
    this.hit = null;
    let gas = c.gas;
    this.brake = 0;
    const mo = this.mod, me = mo?.eng || 0, no = !!(!K.tank && c.nos && this.nos > .01 && gas > 0 && this.hp > 0);
    this.nosOn = no;
    this.hbOn = !!c.hb;
    this.nos = no ? max(0, this.nos - dt / (2.4 + .9 * (mo?.nos || 0))) : min(1, this.nos + dt / (13 - 2 * (mo?.nos || 0)));
    const pw = (1 + .13 * me) * (no ? 1.85 : 1) * (this.hp < 20 ? .55 : 1),
      tp = (1 + .05 * me) * (no ? 1.26 : 1) * (this.hp < 20 ? .6 : 1);
    if (boat) {
      const q = K.acc * pw * (1 - min(1, sp / (K.vmax * tp)));
      if (gas > 0) vf += q * gas * dt;
      else if (gas < 0)
        vf += (vf > .2 ? -K.acc * 1.1 : -K.acc * .35 * (1 - min(1, -vf / 1.6))) * -gas * dt;
      vf *= exp(-dt * (gas ? .06 : .38));
      vl *= exp(-dt * 1.7);
      this.steer = lerp(this.steer, c.turn, 1 - exp(-dt * 3.5));
      const k = kindTurn(this.kind) * min(1, (sp + (gas ? 1.6 : 0)) / 4.5);
      this.yr = lerp(this.yr, this.steer * k * (vf < -.3 ? -1 : 1), 1 - exp(-dt * 2.4));
    }
    else {
      const top = K.vmax * tp * (c.boost || 1), brk = K.brk * (1 + .14 * (mo?.brk || 0)), was = this.v;
      [vf, vl, turned] = (bike ? bikeStep : carStep)(this, K, dt, c, vf, vl, top, K.acc * pw, brk);
    }
    const acc = (vf - this.v) / max(dt, 1e-3);
    this.acc = lerp(this.acc || 0, clamp(acc, -12, 9), 1 - exp(-dt * 9));
    let yaw = this.yaw + (turned ?? this.yr * dt);
    const s = sin(yaw), co = cos(yaw);
    let vx = s * vf + co * vl, vz = co * vf - s * vl;
    const n = max(1, Math.ceil(hypot(vx, vz) * dt / .22));
    let x = this.x, z = this.z;
    this.bridgeY = boat ? null : W.bridgeFloor?.(x, z, this.roadY ?? this.y);
    const stuck = this.free(W, x, z, this.yaw, others);
    for (let i = 0; i < n; i++) {
      const nx = x + vx * dt / n, nz = z + vz * dt / n, b = this.free(W, nx, nz, yaw, others);
      // one that is already on the square may only move outwards
      if (!b || (stuck && !b[3] && !(b[4] && !(stuck[4] && b[5] >= stuck[5] - .001)))) {
        x = nx;
        z = nz;
        continue;
      }
      const N = this.normal(W, b), sp0 = hypot(vx, vz);
      if (!N) {
        vx = vz = 0;
        if (this.free(W, x, z, yaw, others)) yaw = this.yaw;
        break;
      }
      const ot = b[3], vn = (vx - (ot ? ot.vx : 0)) * N[0] + (vz - (ot ? ot.vz : 0)) * N[1];
      if (vn < 0) {
        const sh = ot ? mass(ot) / (mass(ot) + mass(this)) : 1, e = boat ? .25 : bike ? .08 : .22;
        if (b[3]) {
          const o = b[3];
          const j = vn * (1.3 + e) * (1 - sh);
          o.vx += N[0] * j;
          o.vz += N[1] * j;
          o.pushed = 1;
        }
        vx -= (1 + e) * sh * vn * N[0];
        vz -= (1 + e) * sh * vn * N[1];
        const fr = 1 - min(.5, -vn * .03 * sh);
        vx *= fr;
        vz *= fr;
        this.hit = { v: -vn * (ot ? min(1, sh * 1.5) : 1), n: N, p: b, sp: sp0 };
        if (!boat && !b[3] && hypot(vx, vz) > 2.5) {
          let a = atan2(vx, vz) - yaw;
          a = atan2(sin(a), cos(a));
          if (abs(a) < 1.1) {
            const y2 = yaw + a * min(.5, dt * 14);
            if (!this.free(W, x, z, y2, others)) yaw = y2;
            this.yr *= .6;
          }
        }
      }
      if (!this.free(W, x + N[0] * .06, z + N[1] * .06, yaw, others)) {
        x += N[0] * .06;
        z += N[1] * .06;
      } else if (this.free(W, x, z, yaw, others)) yaw = this.yaw;
      if (i > n + 3) break;
    }
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.vx = vx;
    this.vz = vz;
    const F = this.f;
    this.v = vx * F[0] + vz * F[1];
    this.slip = vx * F[1] - vz * F[0];
    this.pose(dt, W, c);
  }
  // height, lean, wheels
  pose(dt, W, c = { gas: 0 }, t = performance.now() / 1000) {
    const K = this.K, f = this.f, k = 1 - exp(-dt * 13);
    if (K.type === 'boat') {
      const sp = abs(this.v);
      this.y = lerp(this.y, -1.3 + sin(t * 1.3 + this.ph) * .03 + min(.12, sp * .012), 1 - exp(-dt * 5));
      this.pitch = lerp(this.pitch, -min(.10, max(0, this.v) * .008 + max(0, this.acc || 0) * .018) + sin(t * 1.1 + this.ph) * .012 + (sp > 4 ? sin(t * 7.3) * .008 * sp / 8 : 0), 1 - exp(-dt * 4));
      this.roll = lerp(this.roll, -this.yr * sp * .035 + sin(t * .9 + this.ph * 2) * .02, 1 - exp(-dt * 4));
      this.oar += dt * (abs(c.gas) > .1 ? 2.6 : 0);
      this.spin += dt * (4 + 26 * abs(c.gas || 0));
    }
    else {
      const b = K.wb / 2,
        x = this.x,
        z = this.z,
        y = this.roadY ?? this.y,
        yc = W.floor(x, z, y),
        yf = W.floor(x + f[0] * b, z + f[1] * b, yc ?? y),
        yb = W.floor(x - f[0] * b, z - f[1] * b, yc ?? y),
        ground = yc ?? yf ?? yb;
      if (ground != null) {
        const onDeck = (this.bridgeY ?? W.bridgeFloor?.(x, z, ground)) > 1.25;
        const a = yf == null || onDeck && ground - yf > 1.25 ? ground : yf;
        const d = yb == null || onDeck && ground - yb > 1.25 ? ground : yb;
        this.roadY = ground;
        this.yf = lerp(this.yf ?? a, a, k);
        this.yb = lerp(this.yb ?? d, d, k);
        this.y = (this.yf + this.yb) / 2;
      }
      const sl = atan2((this.yb ?? 0) - (this.yf ?? 0), K.wb);
      {
        const h = min(dt, .05),
          sf = K.big ? .62 : K.C ? .82 + (K.C.top - 1.4) * .5 : 1,
          w = K.big ? 15 : 11,
          q = K.type === 'bike' ? .5 : .55;
        this.sv = (this.sv || 0) + ((clamp((this.acc || 0) * -.0072 * sf, -.055, .07) - this.sq) * w * w - w * q * 2 * (this.sv || 0)) * h;
        this.sq += this.sv * h;
        if (K.type === 'car') {
          this.rv = (this.rv || 0) + ((clamp(this.v * this.yr * .0074 * sf, -.095, .095) - this.roll) * w * w - w * .55 * 2 * (this.rv || 0)) * h;
          this.roll += this.rv * h;
        }
      }
      this.pitch = sl + this.sq * .62;
      if (K.type === 'bike') {
        const parked = !this.on && !this.rider;
        this.lean = lerp(this.lean, parked ? .16 : clamp(-atan((this.ai || this.la == null || abs(this.v) < 3 ? this.v * this.yr : this.la) / 9.8) * .95, K.big ? -.84 : -.66, K.big ? .84 : .66) + (abs(this.v) < 1 ? -.045 : 0), 1 - exp(-dt * (this.ai ? 7 : 16)));
        this.roll = this.lean;
      }
      this.spin = (this.spin + this.v * dt / (K.B ? K.B.R : K.C.R)) % (PI * 2);
    }
    headM(this.yaw, this.pitch, this.roll, [0, 0, 0], this.M);
  }
  // write part matrices and paint into the picture of bones
  draw(A, night) {
    const K = this.K,
      at = A.put(A.rides[this.kind], this.x, this.y, this.z, K.type === 'boat' ? 4.8 : K.type === 'car' ? 2.9 : 1.3);
    if (at < 0) return;
    const D = A.D, M = this.M, set = (i, X) => D.set(X, at + i * 12);
    set(0, M);
    if (K.type === 'bike') {
      const B = K.B, vis = clamp(this.steer * 1.25, -.6, .6), P = mm(M, about(B.fork, B.ax, vis));
      set(1, P);
      this.Mf = P;
      set(2, mm(P, rx(this.spin, ...B.fw)));
      set(3, mm(M, rx(this.spin, ...B.rw)));
    }
    else if (K.type === 'car' && !K.tank) {
      const C = K.C, x = C.w - .10, st = clamp(this.steer * 1.15, -.55, .55);
      [[x, C.wf, 1], [-x, C.wf, 1], [x, C.wr, 0], [-x, C.wr, 0]].forEach(([a, z, s], i) => set(i + 1, mm(M, mm(s ? ry(st, a, C.R, z) : ry(0, a, C.R, z), rx(this.spin, 0, 0, 0)))));
      const h = [C.w * .97, 0, C.dz || .985], a = -this.door * 1.15;
      set(5, mm(M, mm(ry(a, ...h), [1, 0, 0, -h[0], 0, 1, 0, 0, 0, 0, 1, -h[2]])));
      if (C.open || this.cab) set(6, mm(M, about(wheelAt(C).p, shaft(C), this.steer * 4.4)));
      set(12, this.cab ? new Float32Array(12) : M); // the plain dash seen through the glass from outside
      if (this.cab) this.inside(A, C, M);
    }
    else if (K.tank) {
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++)
        set(1 + (s > 0 ? 0 : 6) + i, mm(M, about([s * 1.43, .62, -2.22 + i * .88], [1, 0, 0], this.spin)));
    }
    else if (K.motor) set(1, mm(M, ry(-this.steer * .5, ...K.motor)));
    else if (this.kind === 'volai') set(1, mm(M, ry(-this.steer * .5, 0, .42, -3.35)));
    else for (const s of [1, -1]) set(s > 0 ? 1 : 2, mm(M, this.oarM(s)));
    const p = at + 78 * 4;
    D[p] = this.col[0];
    D[p + 1] = this.col[1];
    D[p + 2] = this.col[2];
    const L = this.lit, bl = (performance.now() / 380 | 0) & 1;
    D[p + 4] = L[0];
    D[p + 5] = L[1] + (this.brake ? 1.4 : 0);
    D[p + 6] = (this.alarmOn ? 1.6 : L[2]) * bl;
    D[p + 7] = (this.alarmOn ? 1.6 : L[3]) * bl;
    if (this.siren) {
      const b = (performance.now() / 1000 * 3.2 + this.id * .37) % 1 < .5;
      D[p + 6] = b ? 2.6 : .15;
      D[p + 7] = b ? .15 : 2.6;
    }
  }
  // the cabin around the driver: its own mesh in its own row, with the wheel, needles and wipers turning
  inside(A, C, M) {
    const k = Object.keys(CARS).find(q => CARS[q] === C), id = 'cab-' + k;
    if (!A.rides[id]) A.addRide(id, [buildCabin(k, C)], 2.9);
    const at = A.put(A.rides[id], this.x, this.y, this.z, 2.9);
    if (at < 0) return;
    const D = A.D, set = (i, X) => D.set(X, at + i * 12);
    set(0, M);
    set(6, mm(M, about(wheelAt(C).p, shaft(C), this.steer * 4.4)));
    const ang = f => (225 - 270 * clamp(f, 0, 1.02)) * PI / 180, on = this.on ? 1 : 0;
    this.nd = this.nd || [0, 0];
    this.nd[0] = lerp(this.nd[0], abs(this.v) * 3.6 / 240, .3);
    this.nd[1] = lerp(this.nd[1], on * (.10 + .82 * (this.rpm || .1)), .3);
    for (const i of [0, 1]) {
      const g = gaugeAt(C, i);
      set(7 + i, mm(M, about(g.p, g.a, ang(this.nd[i]))));
    }
    const w = this.wipe || 0;
    for (const i of [0, 1]) {
      const g = wiper(C, i);
      set(9 + i, mm(M, about(g.p, g.a, -.05 - 1.5 * w)));
    }
    D.set([1, 1, 1], at + 78 * 4);
    D.set([1, 1, 1, 1], at + 79 * 4);
  }
  oarM(s) {
    const q = this.oar, a = sin(q) * .42, b = cos(q) * .16;
    const c = cos(a), d = sin(a), e = cos(b), g = sin(b);
    return [c, -d * g, d * e, s * .50, 0, e, g, .66, -d, -c * g, c * e, -1.55];
  }
  lights(A, night) {
    if (this.K.type === 'boat') return;
    const K = this.K, l = K.half[1], w = K.type === 'bike' ? 0 : K.half[0] * .66, hy = K.B ? .95 : K.C.nose * .86;
    const [r] = [this.lit[0]];
    if (this.on || this.rider) {
      this.lit[0] = night > .25 ? 1 : .15;
      this.lit[1] = night > .25 ? .8 : .1;
    } else this.lit[0] = this.lit[1] = 0;
    if (night < .2) return;
    if (r > .5) {
      const f = this.f, L = K.type === 'bike' ? 5.2 : 8.5;
      A.beam(this.x + f[0] * (l + L), this.y + .05, this.z + f[1] * (l + L), this.yaw, K.type === 'bike' ? 2.1 : 3.6, L, .62 * night);
      for (const s of w ? [1, -1] : [0]) {
        const p = this.at(s * w, hy, l + .03), q = this.at(s * w, K.B ? .75 : hy + .05, -l - .02);
        A.lamp(...p, 1.5, 1.4, 1.1, K.type === 'bike' ? .34 : .42);
        A.lamp(...q, this.brake ? 1.8 : .7, .05, .03, this.brake ? .32 : .22);
      }
    }
  }
  shade(A) {
    const K = this.K;
    if (K.type === 'boat') return;
    const bk = K.type === 'bike';
    A.shade(this.x, this.y + .025, this.z, this.yaw, bk ? .42 : K.half[0] * 1.22, bk ? 1.12 : K.half[1] * 1.12, bk ? .52 : .72, bk ? 0 : 1);
  }
}
const kindTurn = k => k === 'volai' ? .82 : k === 'cano' ? .95 : .62;
export const waterAt = (W, x, z) => {
  if (W.floor(x, z, -1.3) != null || W.berth(x, z)) return false;
  const q = W.city.places.quay, b = q.bb;
  if (x > b[0] - 6 && x < b[2] + 6 && z > b[1] - 6 && z < b[3] + 6) {
    const [d, s] = q.near(x, z);
    if (d > -1.7 && s > 0 && s < q.L) return false;
  }
  return !W.solid(x, z, .2, -1.3);
};
// how a person sits on it: targets in the vehicle's space
export function seat(r, who = 0, o = {}) {
  if (r.K.tank) return { seat: [0, 1.65, -.5], back: -.1, feet: [[.15, 1.05, .1], [-.15, 1.05, .1]], hands: [[.35, 1.85, .15], [-.35, 1.85, .15]], knee: .1 };
  const K = r.K, ac = clamp(r.acc || 0, -9, 6);
  if (K.type === 'bike') {
    const B = K.B,
      g = B.grip,
      v = clamp(r.steer * 1.25, -.6, .6),
      F = about(B.fork, B.ax, v),
      hand = s => {
        const p = [s * g[0], g[1], g[2]];
        return [F[0] * p[0] + F[1] * p[1] + F[2] * p[2] + F[3] - s * .0, F[4] * p[0] + F[5] * p[1] + F[6] * p[2] + F[7] + .035, F[8] * p[0] + F[9] * p[1] + F[10] * p[2] + F[11] - .075, 1.25, .25, 0, 0];
      };
    const h = who ? B.hip2 : B.hip, pg = who ? B.peg2 : B.peg, stop = !who && abs(r.v) < .7 && !o.up;
    r.fd = lerp(r.fd ?? 1, stop ? 1 : 0, .12);
    const k = who ? 0 : r.fd,
      foot = (s, d) => [s * lerp(pg[0], .34, d), lerp(pg[1], .095, d), lerp(pg[2], .02, d), 0, s * lerp(.12, .3, d)];
    return {
      seat: [h[0], h[1] + (who ? 0 : -k * .01), h[2] + ac * -.004],
      back: (who ? .10 : K.big ? .52 : .17) + ac * .012 + abs(r.v) * .004,
      tilt: r.roll * -.25,
      feet: [foot(1, k), foot(-1, 0)],
      hands: who ? (o.hold ? [[.15, 1.12, -.22, .8], [-.15, 1.12, -.22, .8]] : [[.13, .98, -.36, .5], [-.13, .98, -.36, .5]]) : [hand(1), hand(-1)],
      knee: .22
    };
  }
  if (K.type === 'car') {
    const C = K.C, s = who ? -1 : 1;
    return {
      seat: [s * .38, C.sy ?? C.sill + .52, C.open ? -.06 : .02],
      back: C.open ? -.20 : -.12,
      feet: [[s * .38 + .09, C.sill + .20, .56, -.2], [s * .38 - .09, C.sill + .20, .56, -.2]],
      hands: who ? null : [1, -1].map(q => { // on the rim, following it as far as arms go
        const p = rim(C, PI / 2 - q * 1.18 - clamp((r.steer || 0) * 4.4, -1.05, 1.05), .188);
        return [p[0], p[1] + .018, p[2] - .055, 1.25];
      }),
      knee: .12
    };
  }
  if (r.kind === 'cano') {
    const s = who ? -1 : 1;
    return {
      seat: [s * .45, .56, -.22],
      back: -.06,
      feet: [[s * .45 + .11, .19, .30, -.1], [s * .45 - .11, .19, .30, -.1]],
      hands: who ? null : [[.60, .88, .36, 1.2], [.30, .88, .36, 1.2]],
      knee: .14
    };
  }
  if (r.kind === 'volai') {
    if (who)
      return {
        seat: [0, .36, 1.05 - who * 1.25],
        back: .12,
        feet: [[.13, .12, 1.42 - who * 1.25], [-.13, .12, 1.42 - who * 1.25]],
        hands: [[.2, .56, 1.30 - who * 1.25, .5], [-.2, .56, 1.30 - who * 1.25, .5]],
        knee: .2
      };
    const a = -r.steer * .5, tx = cos(a) * .04 + sin(a) * .9, tz = -sin(a) * .04 + cos(a) * .9;
    return {
      seat: [.24, .50, -2.32],
      back: .10,
      twist: -.12,
      feet: [[.32, .12, -1.86], [.10, .12, -1.90]],
      hands: [[.42, .62, -2.0, .4], [tx, .955, -3.35 + tz, 1.3]],
      knee: .2
    };
  }
  return null;
}
