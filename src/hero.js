// Học: walking, running, jumping, swimming, fighting, getting on and off things, and the camera that follows.
import { Body, headM, pal } from './anim.js';
import { Ride, seat, waterAt, mm } from './drive.js';
import { B } from './rig.js';
import { clamp, lerp } from './util.js';
import { roomAt, bump } from './rooms.js';
import { eyeAt } from './cabin.js';
const { sin, cos, abs, min, max, hypot, atan2, PI, exp } = Math,
  ss = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  },
  wrap = a => {
    a = (a + PI) % (2 * PI);
    return a < 0 ? a + PI : a - PI;
  },
  RAD = .28,
  WAT = -1.3;
const invRot = (M, x, y, z) => [M[0] * x + M[4] * y + M[8] * z, M[1] * x + M[5] * y + M[9] * z, M[2] * x + M[6] * y + M[10] * z];
const sp0 = r => abs(r.v);
export class Hero {
  constructor(G) {
    this.G = G;
    this.W = G.W;
    this.b = new Body('m', { ph: .1 });
    this.x = 0;
    this.y = 0;
    this.z = 0;
    this.yaw = 0;
    this.v = 0;
    this.vx = this.vz = 0;
    this.vy = 0;
    this.air = false;
    this.st = 'foot';
    this.t = 0;
    this.M = new Float32Array(12);
    headM(0, 0, 0, [0, 0, 0], this.M);
    this.ride = null;
    this.lean = 0;
    this.acc = 0;
    this.turn = 0;
    this.cy = 0;
    this.cp = -.12;
    this.cd = 3.1;
    this.ck = 1;
    this.arm = 3.1;
    this.quiet = 9;
    this.cc = [0, 1.5, 0];
    this.hp = 100;
    this.st1 = 100;
    this.contacts = new WeakSet();
    this.combo = 0;
    this.steps = [];
    this.pal = [[1, 1, 1], [.021, .021, .024], [.54, .40, .23], [.046, .036, .031], [1, 1, 1], [1, 1, 1], [.45, .03, .04], [.5, .6, .7]];
    this.pal.hero = 1;
    this.mask = 0;
    this.up = { run: 1, swim: 1, hit: 1 };
    this.shake = 0;
    this.hidden = false;
  }
  place(x, z, yaw, y = 0) {
    if (this.ride) {
      this.ride.rider = null;
      this.ride.on = false;
    }
    this.plane?.release();
    this.plane = null;
    this.px = this.pz = 0;
    this.x = x;
    this.z = z;
    this.y = y;
    if (yaw != null) {
      this.yaw = yaw;
      this.cy = yaw;
    }
    this.v = this.vx = this.vz = this.vy = 0;
    this.air = false;
    this.st = 'foot';
    this.ride = null;
    this.hidden = false;
    this.cc = [x, y + 1.5, z];
    this.b.old = null;
    this.b.ft = 0;
    headM(this.yaw, 0, 0, [0, 0, 0], this.M);
  }
  free(x, z, y = this.y, r = RAD) {
    return !this.W.hit(x, z, r, y) && !this.W.prop(x, z, r, y) && !this.G.town?.block(x, z, r, y, this);
  }
  // change posture smoothly even when the reference frame changes
  shift(M, dx, dy, dz, d = .3) {
    const b = this.b;
    if (!b.last) return;
    b.old = b.old || new Float32Array(312);
    const O = this.M;
    for (let k = 0; k < 312; k += 12) {
      const L = b.last;
      const C = [];
      for (let c = 0; c < 4; c++) {
        const x = L[k + c],
          y = L[k + 4 + c],
          z = L[k + 8 + c],
          w = [O[0] * x + O[1] * y + O[2] * z, O[4] * x + O[5] * y + O[6] * z, O[8] * x + O[9] * y + O[10] * z];
        if (c === 3) {
          w[0] += dx;
          w[1] += dy;
          w[2] += dz;
        }
        C.push(invRot(M, ...w));
      }
      for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) b.old[k + r * 4 + c] = C[c][r];
    }
    b.ft = b.fd = d;
  }
  walkTo(dt, I) { // returns wanted direction
    const s = sin(this.cy), c = cos(this.cy);
    let x = s * I.f - c * I.r, z = c * I.f + s * I.r;
    const l = hypot(x, z);
    return l > .05 ? [x / l, z / l, min(1, l)] : null;
  }
  step(dt, I) {
    this.t += dt;
    this.quiet += dt;
    const st = this.st;
    this.steps.length = 0;
    if (this.hp > 0 && this.hp < (this.max || 100) && (this.hurt = (this.hurt || 0) + dt) > 5) this.hp = min(this.max || 100, this.hp + dt * 6);
    if (st === 'pilot') this.plane.step(this, dt, I);
    else if (st === 'passenger') this.plane.sync(this);
    else if (st === 'foot') this.onFoot(dt, I);
    else if (st === 'swim') this.swimming(dt, I);
    else if (st === 'climb') this.climbing(dt);
    else if (st === 'fall') this.fallen(dt);
    else if (st === 'in') this.getIn(dt, I);
    else if (st === 'out') this.getOut(dt, I);
    else if (st === 'ride') this.riding(dt, I);
    else if (st === 'sit') {
      const s = this.G.loose.sit, y = s?.y ?? .31, lo = y < .4;
      this.b.sit(dt, {
        seat: [0, y + .10, -.02],
        back: lo ? .24 : .04,
        feet: lo ? [[.17, .095, .40, 0], [-.17, .095, .34, 0]] : [[.12, .095, .44, 0], [-.12, .095, .38, 0]],
        hands: lo ? [[.16, .60, .34, .4], [-.16, .60, .34, .4]] : [[.13, .66, .34, .4], [-.13, .66, .34, .4]],
        knee: lo ? .35 : .2
      });
      if (s?.tea) { // a sip of iced tea now and then
        const t = s.t % 6, k = ss(1, 1.7, t) * (1 - ss(2.8, 3.5, t)), H = this.b.h[1];
        H[0] = lerp(-.16, -.05, k);
        H[1] = lerp(.60, y + .98, k);
        H[2] = lerp(.34, .19, k);
      }
      this.b.acts(dt);
      this.lookAt(dt);
      headM(this.yaw, 0, 0, [0, 0, 0], this.M);
    }
    else if (st === 'lie') {
      this.b.fallen(dt, 0, true, 0);
      this.b.rest();
      headM(this.yaw, 0, 0, [0, 0, 0], this.M);
    }
    this.shake = max(0, this.shake - dt * 2.2);
  }
  onFoot(dt, I) {
    const W = this.W,
      d = I.lock ? null : this.walkTo(dt, I),
      tired = this.st1 < 1,
      bolt = I.bolt && !tired && !this.b.act?.hold && !this.G.slow,
      run = (I.run || I.bolt) && !tired && !this.b.act?.hold,
      top = this.G.slow ? 1.3 : bolt ? 9.6 * (.94 + .06 * this.up.run) : run ? 6.6 * (.92 + .08 * this.up.run) : I.slow ? 1.25 : 2.25,
      want = d ? top * d[2] * (this.b.block > .5 ? .55 : 1) : 0;
    if (run && d) this.st1 = max(0, this.st1 - dt * (bolt ? 13 : 7) / this.up.run);
    else this.st1 = min(100, this.st1 + dt * (d ? 9 : 16));
    this.bolt = bolt && d && this.v > 7;
    if (tired && !I.run && !I.bolt) this.st1 = max(this.st1, 1.01);
    let da = 0;
    if (d) {
      const a = atan2(d[0], d[1]);
      da = wrap(a - this.yaw);
      const m = this.v > 4 ? 5.4 : 9.5, t = clamp(da * 9, -m, m);
      this.turn = lerp(this.turn, t, 1 - exp(-dt * 16));
      if (!this.air) this.yaw += this.turn * dt; else this.yaw += this.turn * dt * .3;
    } else this.turn = lerp(this.turn, 0, 1 - exp(-dt * 12));
    const hold = this.b.act && this.G.fight.busy(this.b.act.name) ? .12 : 1,
      go = want * max(0, cos(min(abs(da), 1.5)) * .85 + .15) * hold,
      ac = go > this.v ? (bolt ? 15 : run ? 11 : 9) : 15,
      v0 = this.v;
    if (!this.air) {
      this.v = go > this.v ? min(go, this.v + ac * dt) : max(go, this.v - ac * dt);
    }
    this.acc = lerp(this.acc, (this.v - v0) / dt, 1 - exp(-dt * 8));
    this.lean = lerp(this.lean, clamp(this.v * this.turn * .016, -.24, .24), 1 - exp(-dt * 8));
    // move with sliding along walls
    const f = [sin(this.yaw), cos(this.yaw)], vx = f[0] * this.v + (this.px || 0), vz = f[1] * this.v + (this.pz || 0);
    if (this.px) {
      const k = exp(-dt * 7);
      this.px *= k;
      this.pz *= k;
      if (hypot(this.px, this.pz) < .05) this.px = this.pz = 0;
    }
    const n = max(1, Math.ceil(hypot(vx, vz) * dt / .14)), stuck = !this.free(this.x, this.z, this.y, RAD * .5);
    let x = this.x, z = this.z, moved = 0;
    const ok = (a, b) => {
      const h = W.floor(a, b, this.y);
      if (h == null) return waterAt(W, a, b) || this.air ? this.free(a, b) : false;
      return (h - this.y < .6 || (this.air && h - this.y < .75)) && (stuck || this.free(a, b));
    };
    for (let i = 0; i < n; i++) {
      const dx = vx * dt / n, dz = vz * dt / n;
      if (ok(x + dx, z + dz)) {
        x += dx;
        z += dz;
        moved += 1;
      } else {
        let done = false;
        for (const a of [.5, -.5, .95, -.95, 1.35, -1.35]) {
          const q = cos(a), w = sin(a), ex = (dx * q - dz * w) * q, ez = (dx * w + dz * q) * q;
          if (ok(x + ex, z + ez)) {
            x += ex;
            z += ez;
            done = true;
            moved += q;
            break;
          }
        }
        if (!done) break;
      }
    }
    if (this.v > .5 && moved < n * .4) this.v = max(min(this.v, .6), this.v - 26 * dt);
    this.x = x;
    this.z = z;
    const g = W.floor(x, z, this.y), drop = g ?? WAT - 1.45;
    if (I.jump && !this.air && !this.jl && !I.lock) {
      if (this.vault(I)) return;
      this.vy = 4.35;
      this.air = true;
      this.b.land = 0;
      this.G.snd?.('jump');
    }
    this.jl = I.jump;
    if (this.air) {
      this.vy -= 12.2 * dt;
      this.y += this.vy * dt;
      if (g == null && this.y < WAT - .55) {
        this.splash();
        return;
      }
      if (g != null && this.y <= drop) {
        const hit = -this.vy;
        this.y = g;
        this.air = false;
        this.vy = 0;
        this.b.land = clamp((hit - 2) / 7, .25, 1);
        this.G.snd?.('land', hit);
        if (hit > 11) {
          this.damage((hit - 10) * 9);
          this.knock(this.v, false);
          return;
        }
      }
    } else if (g == null || g < this.y - .55) {
      this.air = true;
      this.vy = 0;
    } else { this.y = lerp(this.y, g, 1 - exp(-dt * 15)); }
    this.G.fight.input(I, dt);
    const b = this.b, v = this.v;
    b.gy[0] = b.gy[1] = 0;
    if (!this.air && g != null)
      for (const i of [0, 1]) {
        const F = b.f[i],
          c = cos(this.yaw),
          s = sin(this.yaw),
          h = W.floor(x + c * F[0] + s * F[2], z - s * F[0] + c * F[2], this.y);
        this.gg = this.gg || [0, 0];
        this.gg[i] = lerp(this.gg[i], h == null ? 0 : clamp(h - this.y, -.22, .22), 1 - exp(-dt * 18));
        b.gy[i] = this.gg[i];
      }
    b.foot(dt, { v, turn: this.turn, acc: this.acc, air: this.air, vy: this.vy });
    if (b.stepL || b.stepR)
      if (v > .5 && !this.air) {
        this.steps.push(v > 4 ? 1 : .5);
        if (v > 7.5) this.G.fx?.dust(this.x, this.y, this.z, 2);
      }
    b.acts(dt);
    this.lookAt(dt);
    headM(this.yaw + (b.spin || 0), 0, -this.lean, [0, 0, 0], this.M);
  }
  // the head follows where the camera looks, or somebody nearby
  lookAt(dt) {
    const b = this.b, a = wrap((this.look ?? this.cy) - this.yaw);
    b.look[0] = abs(a) < 2 ? clamp(a, -1.05, 1.05) * (this.v > 4 ? .3 : .8) : 0;
    b.look[1] = clamp(-this.cp * .5 - .05, -.4, .4);
  }
  // over the railing into the river, or up onto a ledge
  vault(I) {
    const q = this.W.city.places.quay, [d, s] = q.near(this.x, this.z);
    if (d > 2.0 || d < -.3 || s < 3 || s > q.L - 2 || !d) return false;
    const p = q.at(s, d), out = -(p.nx * sin(this.yaw) + p.nz * cos(this.yaw));
    if (out < .5) return false;
    const e = q.at(s, -2.0);
    this.go = { k: 0, d: .8, a: [this.x, this.y, this.z], b: [e.x, .35, e.z], h: .95, over: 1, yaw: atan2(-p.nx, -p.nz) };
    this.st = 'climb';
    this.b.fade(.15);
    return true;
  }
  climbing(dt) {
    const g = this.go;
    g.k += dt / g.d;
    const k = min(1, g.k), u = ss(0, 1, k);
    if (g.over) {
      this.x = lerp(g.a[0], g.b[0], ss(.15, .95, k));
      this.z = lerp(g.a[2], g.b[2], ss(.15, .95, k));
      this.y = lerp(g.a[1], g.b[1], k) + sin(PI * k) * .75;
      this.b.climb(dt, k, clamp(1.05 - (this.y - g.a[1]), .3, 1.1));
      this.b.root[1] -= .18 * sin(PI * k);
    } else {
      const up = ss(0, .62, k), fw = ss(.45, 1, k);
      this.x = lerp(g.a[0], g.b[0], fw);
      this.z = lerp(g.a[2], g.b[2], fw);
      this.y = lerp(g.a[1], g.b[1], up);
      this.b.climb(dt, k, max(.1, g.b[1] - this.y + .05));
    }
    this.yaw += wrap(g.yaw - this.yaw) * min(1, dt * 10);
    headM(this.yaw, 0, 0, [0, 0, 0], this.M);
    if (k >= 1) {
      this.v = 1;
      this.st = 'foot';
      this.air = !!g.over;
      this.vy = g.over ? .5 : 0;
      if (!g.over) this.y = g.b[1];
      this.b.fade(.2);
    }
  }
  splash() {
    this.st = 'swim';
    this.air = false;
    this.vy = 0;
    this.y = WAT;
    this.sink = min(1.5, 1.1);
    this.v *= .4;
    this.b.fade(.35);
    this.G.snd?.('splash');
    this.G.fx?.splash(this.x, this.z, 1.1);
  }
  swimming(dt, I) {
    const W = this.W,
      d = this.walkTo(dt, I),
      fast = I.run && this.st1 > 1,
      want = d ? (fast ? 2.5 : 1.55) * (.85 + .15 * this.up.swim) : 0;
    this.st1 = fast && d ? max(0, this.st1 - dt * 8 / this.up.swim) : min(100, this.st1 + dt * 5);
    if (d) {
      const da = wrap(atan2(d[0], d[1]) - this.yaw);
      this.yaw += clamp(da * 3, -2.4, 2.4) * dt;
    }
    this.v = lerp(this.v, want, 1 - exp(-dt * 1.8));
    this.sink = lerp(this.sink || 0, 0, 1 - exp(-dt * 2.2));
    const f = [sin(this.yaw), cos(this.yaw)], nx = this.x + f[0] * this.v * dt, nz = this.z + f[1] * this.v * dt;
    let ok = waterAt(W, nx + f[0] * .3, nz + f[1] * .3) && !this.G.town?.block(nx, nz, .3, WAT, this);
    if (ok) {
      this.x = nx;
      this.z = nz;
    } else {
      this.v *= .8;
      const q = W.city.places.quay, [qd, s] = q.near(this.x, this.z);
      let to = null, y = 0;
      if (qd > -3 && s > 2 && s < q.L - 2) {
        const p = q.at(s, 1.0);
        to = [p.x, p.z];
        y = W.floor(p.x, p.z, 0) ?? .15;
      } else
        for (let r = .8; r < 3 && !to; r += .4) {
          const a = this.x + f[0] * r, b = this.z + f[1] * r, h = W.floor(a, b, -.5);
          if (h != null && h < 1.2 && this.free(a, b, h)) {
            to = [a, b];
            y = h;
          }
        }
      if (to && (d || I.jump)) {
        this.go = { k: 0, d: 1.15, a: [this.x, WAT - .95, this.z], b: [to[0], y, to[1]], yaw: atan2(to[0] - this.x, to[1] - this.z) };
        this.st = 'climb';
        this.b.fade(.3);
        this.G.snd?.('climb');
        return;
      }
    }
    this.y = WAT - this.sink + sin(this.t * 1.7) * .02;
    this.b.water(dt, { v: this.v });
    if (this.b.stroke == null) this.b.stroke = 0;
    const o = this.b.ph > .5;
    if (o !== this.so) {
      this.so = o;
      if (this.v > .6) this.G.snd?.('stroke');
    }
    this.lookAt(dt);
    headM(this.yaw, 0, 0, [0, 0, 0], this.M);
  }
  // Test the path travelled since the last vehicle update, including reverse gear.
  trafficImpact(id, x, y, z, yaw, speed, half, oldX = x, oldZ = z) {
    const dx = x - oldX, dz = z - oldZ, travel = dx * dx + dz * dz;
    const t = travel > 0 && travel < 20 ** 2 ? clamp(((this.x - oldX) * dx + (this.z - oldZ) * dz) / travel, 0, 1) : 1;
    const hx = this.x - (oldX + t * dx), hz = this.z - (oldZ + t * dz);
    const s = sin(yaw), c = cos(yaw);
    if (abs(y - this.y) > 1.35 || abs(hx * c - hz * s) > half[0] + RAD ||
        abs(hx * s + hz * c) > half[1] + RAD) {
      this.contacts.delete(id);
      return;
    }
    if (abs(speed) < 2 || this.contacts.has(id) || this.st !== 'foot' || this.G.busy || this.invulnerableUntil > this.G.clock || !this.hp) return;
    this.contacts.add(id);
    this.damage(clamp(Math.round(abs(speed) * 2.5), 5, 75));
    this.knock(min(8, abs(speed) * .65), true, yaw + (speed < 0 ? PI : 0));
    this.G.snd?.('body', 1);
  }
  damage(n) {
    if (this.hp <= 0 || this.invulnerableUntil > this.G.clock || !(n > 0)) return;
    this.hp -= n;
    this.hurt = 0;
    this.shake = min(1, this.shake + n * .02);
    if (this.hp <= 0) {
      this.hp = 0;
      this.G.faint?.();
    }
  }
  // knocked over: v = sliding speed, back = lands on the back
  knock(v, back, dir = this.yaw) {
    if (this.st === 'fall') return;
    this.st = 'fall';
    this.fl = { t: 0, v, back, dir };
    this.air = false;
    this.b.fade(.22);
    this.G.snd?.('fall');
  }
  fallen(dt) {
    const F = this.fl;
    F.t += dt;
    F.v = max(0, F.v - 9 * dt);
    const nx = this.x + sin(F.dir) * F.v * dt, nz = this.z + cos(F.dir) * F.v * dt;
    if (this.free(nx, nz, this.y, .3) && this.W.floor(nx, nz, this.y) != null) {
      this.x = nx;
      this.z = nz;
    } else F.v = 0;
    const h = this.W.floor(this.x, this.z, this.y);
    if (h != null) {
      if (this.y > h + .02) {
        F.vy = (F.vy || 0) - 12 * dt;
        this.y = max(h, this.y + F.vy * dt);
      } else this.y = h;
    } else {
      this.splash();
      return;
    }
    const k = ss(1.25, 2.35, F.t);
    this.b.fallen(dt, k, F.back, max(0, 1 - F.t * 1.6));
    headM(this.yaw, 0, 0, [0, 0, 0], this.M);
    this.v = 0;
    if (F.t > 2.4) {
      this.st = 'foot';
      this.b.fade(.2);
    }
  }
  punch() { this.G.fight.hit('p'); }
  // ---- vehicles
  board(r) {
    const M = r.M, L = r.K.type, side = L === 'car' ? [r.K.C.w + .55, .52] : L === 'bike' ? [.62, -.16] : null;
    this.ride = r;
    r.rider = this;
    r.on = false;
    const a = L === 'boat' ? null : r.at(side[0], 0, side[1]);
    this.st = 'in';
    this.b.act = null;
    this.go = {
      k: 0,
      from: [this.x, this.y, this.z],
      yaw: this.yaw,
      a,
      ph: a && hypot(a[0] - this.x, a[2] - this.z) > .15 ? 0 : 1,
      t: 0
    };
    if (L === 'boat') {
      this.go.ph = 2;
      this.shift(r.M, this.x - r.x, this.y - r.y, this.z - r.z, .7);
      this.G.snd?.('step');
    }
  }
  getIn(dt, I) {
    const g = this.go, r = this.ride, K = r.K, b = this.b;
    g.t += dt;
    if (K.type !== 'boat') r.step(dt, { gas: 0, turn: 0, hb: 1 }, this.W);
    else r.step(dt, { gas: 0, turn: 0 }, this.W);
    if (g.ph === 0) {
      const a = r.at(K.type === 'car' ? K.C.w + .55 : .62, 0, K.type === 'car' ? .52 : -.16),
        dx = a[0] - this.x,
        dz = a[2] - this.z,
        d = hypot(dx, dz),
        v = min(3.2, d * 5 + .5);
      if (d < .12 || g.t > 1.6) {
        this.x = a[0];
        this.z = a[2];
        g.ph = 1;
        g.t = 0;
      } else {
        this.x += dx / d * min(d, v * dt);
        this.z += dz / d * min(d, v * dt);
      }
      this.yaw += wrap((d > .5 ? atan2(dx, dz) : r.yaw) - this.yaw) * min(1, dt * 11);
      this.y = lerp(this.y, this.W.floor(this.x, this.z, this.y) ?? this.y, min(1, dt * 12));
      this.v = v;
      b.foot(dt, { v, turn: 0, acc: 0 });
      headM(this.yaw, 0, 0, [0, 0, 0], this.M);
      if (g.ph === 1) {
        if (K.type === 'car') this.G.snd?.('door');
        this.shift(r.M, this.x - r.x, this.y - r.y, this.z - r.z, .26);
      }
      return;
    }
    const D = K.type === 'car' ? 1.05 : K.type === 'bike' ? .62 : .75, k = g.ph === 2 ? 1 : min(1, g.t / D);
    this.x = r.x;
    this.y = r.y;
    this.z = r.z;
    this.yaw = r.yaw;
    this.v = 0;
    const S = seat(r, 0, { up: 0 });
    if (K.type === 'car') {
      r.door = ss(0, .3, k) * (1 - ss(.78, 1, k));
      const q = ss(.28, .74, k), x0 = K.C.w + .48;
      S.seat = [lerp(x0, S.seat[0], q), lerp(.92, S.seat[1], ss(.35, .8, k)) - .10 * sin(PI * q), lerp(.40, S.seat[2], q)];
      S.back = lerp(.05, S.back, q) + .55 * sin(PI * q);
      S.feet = [
        [lerp(x0 + .1, S.feet[0][0], ss(.55, .85, k)), lerp(.095, S.feet[0][1], ss(.5, .8, k)) + .12 * sin(PI * ss(.5, .85, k)), lerp(.42, S.feet[0][2], ss(.55, .85, k)), 0, 0],
        [lerp(x0 - .12, S.feet[1][0], ss(.25, .6, k)), lerp(.095, S.feet[1][1], ss(.25, .6, k)) + .16 * sin(PI * ss(.25, .6, k)), lerp(.5, S.feet[1][2], ss(.25, .6, k)), 0, 0]
      ];
      if (k < .3) S.hands = [null, [x0 - .5, .82, .25, .8]];
    }
    else if (K.type === 'bike') {
      const q = ss(.25, .85, k);
      S.seat = [lerp(.44, S.seat[0], q), lerp(.945, S.seat[1], ss(.55, 1, k)) + .05 * sin(PI * q), lerp(-.16, S.seat[2], q)];
      S.back = lerp(.12, S.back, q) + .22 * sin(PI * q);
      const L0 = S.feet[0], R0 = S.feet[1], w = ss(.12, .8, k);
      S.feet = [
        [lerp(.44, L0[0], ss(.8, 1, k)), L0[1], lerp(-.05, L0[2], ss(.8, 1, k)), 0, .2],
        [lerp(.36, R0[0], w), lerp(.095, R0[1], w) + .80 * sin(PI * w), lerp(-.16, R0[2], w) - .62 * sin(PI * w), .5 * sin(PI * w), 0]
      ];
    }
    else if (!S) { this.rowing(dt, r, 0); }
    if (S) b.sit(dt, S);
    this.M.set(r.M);
    if (g.ph === 1 && k >= 1 || g.ph === 2 && g.t > .7) {
      this.st = 'ride';
      r.on = true;
      this.hidden = K.type === 'car' && !K.C.open;
      if (K.type === 'car') {
        r.door = 0;
        this.G.snd?.('doorshut');
      }
      this.G.rode?.(r);
      this.quiet = 9;
    }
  }
  rowing(dt, r, gas) {
    const b = this.b;
    b.foot(dt, { v: 0, turn: 0, acc: 0 });
    const s = sin(r.oar);
    for (const i of [0, 1]) {
      const z = i ? -1 : 1, O = r.oarM(-z), p = [z * .06, .42, .62], F = b.f[i], H = b.h[i];
      const q = [O[0] * p[0] + O[1] * p[1] + O[2] * p[2] + O[3], O[4] * p[0] + O[5] * p[1] + O[6] * p[2] + O[7], O[8] * p[0] + O[9] * p[1] + O[10] * p[2] + O[11]];
      H[0] = q[0];
      H[1] = q[1] - .22;
      H[2] = q[2] + 1.75;
      H[3] = 1;
      b.fist[i] = 1.3;
      F[2] += i ? -.18 : .16;
    }
    b.root[1] -= .03;
    b.root[2] += -.05 * s;
    b.set(B.PEL, .10 - .10 * s);
    b.add(B.CHE, .06 - .10 * s);
    this.oy = .22;
    this.oz = -1.75;
  }
  riding(dt, I) {
    const r = this.ride, K = r.K, b = this.b;
    {
      const w = I.lock ? 0 : -I.r,
        t = this.tn || 0,
        fast = min(1, abs(r.v) / 30),
        rate = (w === 0 ? 7.5 : w * t < 0 ? 12 : 6 - 2.4 * fast) * (K.type === 'boat' ? .7 : 1);
      this.tn = t + clamp(w - t, -rate * dt, rate * dt);
      this.gs = lerp(this.gs || 0, clamp(I.f, -1, 1), 1 - exp(-dt * 16));
      if (abs(this.gs) < .02) this.gs = 0;
    }
    const c = {
      gas: I.f ? this.gs || .02 * I.f : 0,
      turn: this.tn,
      hb: I.jump,
      nos: I.run || I.bolt,
      wet: this.G.opt?.wet || 0,
      rough: 0
    };
    if (K.type !== 'boat') {
      if ((this.rgt = (this.rgt || 0) - dt) < 0) {
        this.rgt = .15;
        this.rg = this.W.grass?.(r.x, r.z) ? 1 : 0;
      }
      c.rough = this.rg || 0;
      if (this.rg && abs(r.v) > 5) this.shake = max(this.shake, min(.32, abs(r.v) * .016));
    }
    if (I.lock) {
      c.gas = 0;
      c.hb = K.type !== 'boat';
      c.turn = 0;
    }
    { // wipers: the harder it rains the faster they go, and they always finish the stroke
      const rn = this.G.opt?.rain || 0;
      if (rn > .05 || r.wp > 0) {
        r.wp = (r.wp || 0) + dt * (rn > .55 ? 1.25 : .75);
        if (r.wp >= 1) r.wp = rn > .05 ? r.wp % 1 : 0;
        r.wipe = .5 - .5 * cos(r.wp * PI * 2);
      } else r.wipe = 0;
    }
    const pv = r.v;
    r.step(dt, c, this.W, this.G.town?.rides);
    this.x = r.x;
    this.y = r.y;
    this.z = r.z;
    this.yaw = r.yaw;
    this.v = abs(r.v);
    let h = r.hit;
    if (h?.p[4]) { // edge of the memorial square: a soft stop, no damage
      r.vx *= .5;
      r.vz *= .5;
      r.v *= .5;
      h = r.hit = null;
      this.G.fight.hush('Khu tượng đài không cho xe vào, xuống đi bộ nghen');
    }
    if (h && !h.p[3] && h.sp > 1.5 && K.type !== 'boat') {
      const q = this.G.town.crash(r, h);
      if (q) {
        const f = r.f, s = Math.sign(pv) || 1;
        r.vx = f[0] * pv * q;
        r.vz = f[1] * pv * q;
        r.v = pv * q;
        if (h.v > 2) {
          this.G.snd?.('crash', min(6, h.v * .5));
          this.shake = max(this.shake, min(.45, h.v * .03));
          r.hp = max(0, r.hp - min(5, h.v * .3));
        }
        h = r.hit = null;
      }
    }
    if (r.nosOn && !this.nosWas) this.G.snd?.('vut');
    this.nosWas = r.nosOn;
    if (r.nosOn) this.shake = max(this.shake, .16);
    {
      const sl = K.type === 'car' ? abs(r.slip || 0) : 0;
      if (sl > 3 && abs(r.v) > 4) {
        this.dr = (this.dr || 0) + hypot(r.vx, r.vz) * dt;
        this.dq = .5;
        r.nos = min(1, r.nos + dt * .16);
      } else if (this.dr && (this.dq -= dt) < 0) {
        if (this.dr > 22) this.G.quest?.drifted(this.dr);
        this.dr = 0;
      }
      if (h && h.v > 3) this.dr = 0;
    }
    if (h && h.v > 2.2) {
      this.G.snd?.('crash', h.v);
      this.shake = min(1, h.v * .07);
      r.hp = max(0, r.hp - h.v * 1.3 * (1 - .15 * (r.mod?.brk || 0)));
      this.G.fx?.sparks(h.p[0], r.y + .5, h.p[1], min(24, h.v * 2));
      if (K.type === 'bike' && h.v > 10.5) {
        this.throwOff(h);
        return;
      }
      if (h.v > 12) this.damage(min(48, (h.v - 11) * 1.5));
      if (h.p[3] && h.v > 4.5) this.G.town.smash(h.p[3], h.v, [-h.n[0], -h.n[1]]);
    }
    if (K.type !== 'boat' && this.W.floor(r.x, r.z, r.roadY ?? r.y) == null) {
      r.rider = null;
      r.on = false;
      r.sunk = .01;
      this.ride = null;
      this.hidden = false;
      this.splash();
      return;
    }
    if (r.kind === 'sampan') this.rowing(dt, r, c.gas);
    else {
      const S = seat(r, 0);
      b.sit(dt, S);
      b.acts(dt);
      const a = clamp(r.yr * .5, -.5, .5);
      b.look[0] = a;
      b.look[1] = 0;
    }
    this.M.set(r.M);
    if (I.use && !this.ul && abs(r.v) < 7) this.leave();
    this.ul = I.use;
  }
  throwOff(h) {
    const r = this.ride;
    r.rider = null;
    r.on = false;
    this.ride = null;
    const p = r.at(.1, 0, .5);
    this.shift(headM(r.yaw, 0, 0, [0, 0, 0], new Float32Array(12)), r.x - p[0], .15, r.z - p[2], .3);
    this.x = p[0];
    this.z = p[2];
    this.y = r.y + .15;
    const f = r.f, d = atan2(f[0] + h.n[0] * 1.4, f[1] + h.n[1] * 1.4);
    this.damage(min(45, h.v * 2.4));
    this.knock(min(8, h.v * .6), false, d);
    if (!this.free(this.x, this.z)) {
      const q = this.G.P.land(this.x, this.z, this.y);
      if (q) {
        this.x = q[0];
        this.z = q[2];
      }
    }
  }
  leave() {
    const r = this.ride, K = r.K;
    let p = null;
    const T = K.type === 'boat' ? [] : [[K.type === 'car' ? K.C.w + .55 : .62, K.type === 'car' ? .4 : -.1], [K.type === 'car' ? -K.C.w - .5 : -.65, 0], [0, -K.half[1] - .5]];
    for (const [a, c] of T) {
      const q = r.at(a, 0, c);
      const g = this.W.floor(q[0], q[2], r.y);
      if (g != null && this.free(q[0], q[2], g)) {
        p = [q[0], g, q[2]];
        break;
      }
    }
    if (!p && K.type === 'boat') {
      for (let R = 1; R < 5.5 && !p; R += .5)
        for (let i = 0; i < 14 && !p; i++) {
          const a = r.yaw + PI / 2 + i * .45, x = r.x + sin(a) * R, z = r.z + cos(a) * R, g = this.W.floor(x, z, -.5);
          if (g != null && g < .9 && this.free(x, z, g)) p = [x, g, z];
        }
      if (!p) {
        const q = r.at(-1.25, 0, -1);
        this.x = q[0];
        this.z = q[2];
        r.rider = null;
        r.on = false;
        this.ride = null;
        this.y = -.6;
        this.hidden = false;
        this.b.last && this.b.fade(.3);
        this.st = 'foot';
        this.air = true;
        this.vy = 1.2;
        headM(this.yaw, 0, 0, [0, 0, 0], this.M);
        return;
      }
    }
    if (!p) return;
    this.st = 'out';
    r.on = false;
    this.hidden = false;
    this.go = { k: 0, t: 0, p };
    if (K.type === 'car') this.G.snd?.('door');
  }
  getOut(dt) {
    const g = this.go, r = this.ride, K = r.K, D = K.type === 'car' ? .85 : .42;
    g.t += dt;
    const k = min(1, g.t / D);
    r.step(dt, { gas: 0, turn: 0, hb: K.type !== 'boat' }, this.W);
    if (K.type === 'car') {
      r.door = ss(0, .3, k) * (1 - ss(.75, 1, k));
      if (k < .4) {
        this.b.sit(dt, seat(r));
        this.M.set(r.M);
        this.x = r.x;
        this.y = r.y;
        this.z = r.z;
        return;
      }
    }
    if (!g.done) {
      g.done = 1;
      const yaw = atan2(g.p[0] - r.x, g.p[2] - r.z),
        y2 = K.type === 'car' ? r.yaw : K.type === 'boat' ? yaw : r.yaw,
        M = headM(y2, 0, 0, [0, 0, 0], new Float32Array(12));
      this.b.sit(0, seat(r) || { seat: [0, 1.17, -1.75], feet: [[.1, .3, -1.7], [-.1, .3, -1.8]] });
      this.b.solve(null, 0, r.M, 0);
      this.M.set(r.M);
      this.shift(M, r.x - g.p[0], r.y - g.p[1], r.z - g.p[2], K.type === 'car' ? .4 : .45);
      this.x = g.p[0];
      this.y = g.p[1];
      this.z = g.p[2];
      this.yaw = y2;
      this.v = 0;
      this.M.set(M);
    }
    this.b.foot(dt, { v: 0, turn: 0, acc: 0 });
    headM(this.yaw, 0, 0, [0, 0, 0], this.M);
    if (k >= 1) {
      r.rider = null;
      r.door = 0;
      if (K.type === 'car') this.G.snd?.('doorshut');
      this.ride = null;
      this.st = 'foot';
      this.air = false;
      this.vy = 0;
      this.G.left?.(r);
    }
  }
  // ---- draw
  draw(A, dt) {
    if (this.plane) return;
    const s = this.st, b = this.b;
    let ox = 0, oy = 0, oz = 0;
    if (this.ride && this.ride.kind === 'sampan' && (s === 'ride' || s === 'in')) {
      const M = this.ride.M;
      ox = M[1] * .22 + M[2] * -1.75;
      oy = M[5] * .22 + M[6] * -1.75;
      oz = M[9] * .22 + M[10] * -1.75;
    }
    if (this.hidden || this.inCab && this.lookBack) {
      b.solve(null, 0, this.M, dt);
      return;
    }
    const at = A.put(A.kind?.[this.onlineMesh] ?? 0, this.x + ox, this.y + oy, this.z + oz);
    if (at < 0) return;
    b.solve(A.D, at, this.M, dt);
    if (this.inCab) { // looking out of his own eyes: fold the head away into the neck
      const D = A.D, n = at + B.NEK * 12, h = at + B.HED * 12, p = [0, 1.33, -.05];
      for (const r of [0, 4, 8]) {
        const t = D[n + r] * p[0] + D[n + r + 1] * p[1] + D[n + r + 2] * p[2] + D[n + r + 3];
        D[h + r] = D[h + r + 1] = D[h + r + 2] = D[n + r] = D[n + r + 1] = D[n + r + 2] = 0;
        D[h + r + 3] = D[n + r + 3] = t;
      }
    }
    this.G.hands?.onBody(A, at, this, ox, oy, oz);
    pal(A.D, at, this.pal, this.mask | (this.ride?.K.type === 'bike' && s === 'ride' ? 2 : 0) | (this.G.quest?.s?.gear?.dau ? 64 : 0));
    if (s === 'foot' || s === 'fall')
      A.shade(this.x, max(this.y, this.W.floor(this.x, this.z, this.y) ?? -9) + .022, this.z, 0, .42, .42, this.air ? .3 : .62);
  }
  // ---- camera behind the shoulder
  turn2(dx, dy) {
    this.cy -= dx;
    this.cp = clamp(this.cp - dy, -1.15, .62);
    this.quiet = 0;
  }
  camera(dt, V, I) {
    if (this.plane) return this.plane.camera(this, dt, V);
    const W = this.W,
      r = this.ride && (this.st === 'ride' || this.st === 'in' || this.st === 'out') ? this.ride : null,
      sw = this.st === 'swim',
      cam = r ? r.K.cam : sw ? 3.6 : 3.15;
    let tx = this.x,
      ty = this.y + (r ? (r.K.type === 'car' ? r.K.C.top * .92 + .02 : r.K.type === 'boat' ? 1.35 : 1.42) : sw ? .55 : 1.56),
      tz = this.z;
    if (this.st === 'climb') ty = this.y + 1.5;
    if (this.st === 'fall' || this.st === 'lie') ty = this.y + .9;
    const rm = r ? null : roomAt(this.x, this.z);
    const k = 1 - exp(-dt * (r ? 16 : 13)), C = this.cc;
    if (hypot(C[0] - tx, C[2] - tz) > 8) {
      C[0] = tx;
      C[1] = ty;
      C[2] = tz;
    }
    if (r) {
      const q = 1 - exp(-dt * 5), L = this.lag || (this.lag = [0, 0]), g = min(1, abs(r.v) / 12);
      L[0] = lerp(L[0], clamp((r.acc || 0) * .085, -.6, .95) * g, q);
      L[1] = lerp(L[1], clamp((r.slip || 0) * .10, -.8, .8), q);
      C[0] = tx - sin(r.yaw) * L[0] + cos(r.yaw) * L[1];
      C[2] = tz - cos(r.yaw) * L[0] - sin(r.yaw) * L[1];
    } else {
      C[0] = lerp(C[0], tx, k + (1 - k) * .55);
      C[2] = lerp(C[2], tz, k + (1 - k) * .55);
    }
    C[1] = lerp(C[1], ty, 1 - exp(-dt * (r ? 6 : 9)));
    if (r && this.st === 'ride' && r.K.type !== 'boat') {
      const sp = r.v, a = abs(sp);
      if (this.cr !== r) {
        this.cr = r;
        this.ca = this.cy;
        this.cv = 0;
      }
      let off = wrap(this.cy - this.ca);
      if (this.quiet > .8) off *= exp(-dt * 3.6 * min(1, a / 4));
      const be = atan2(r.slip || 0, max(5, a)),
        go = sp < -1 ? r.yaw : r.yaw + clamp(be * .62, -.55, .55) + (this.tn || 0) * min(.09, a * .007),
        m = ss(.2, 3.5, a),
        w = 5.4 + a * .06,
        h = min(dt, .04);
      this.cv = ((this.cv || 0) + wrap(go - this.ca) * w * w * m * h) * exp(-h * 1.9 * w);
      this.ca += this.cv * dt;
      this.cy = this.ca + off;
      if (this.quiet > 1.1) this.cp = lerp(this.cp, -.135, (1 - exp(-dt * 1.8)) * min(1, a / 5));
      if (a > 26) this.shake = max(this.shake, min(.3, (a - 26) * .012));
    } else if (r && this.st === 'ride') {
      const sp = r.v;
      if (this.quiet > 1.1 && abs(sp) > 1.2 && !I.back) {
        const go = r.K.type === 'boat' || sp < 0 ? r.yaw : r.yaw + clamp(atan2(r.slip || 0, max(4, abs(sp))) * .45, -.35, .35),
          w = wrap(go + (this.tn || 0) * min(.10, abs(sp) * .006) - this.cy),
          q = ss(.7, 1.6, this.quiet) * min(1, abs(sp) / 5),
          v1 = w * (2.6 + abs(sp) * .05) * q;
        this.cv = lerp(this.cv || 0, v1, 1 - exp(-dt * 9));
        this.cy += this.cv * dt;
        this.cp = lerp(this.cp, r.K.type === 'boat' ? -.17 : -.15, (1 - exp(-dt * 1.4)) * q);
      } else this.cv = 0;
    } else if (this.st === 'foot' && this.quiet > 1.6 && this.v > 1 && abs(I.r) > .2) this.cy += -I.r * dt * .55;
    else if (this.quiet > 2.5 && this.v > 4 && !r) {
      const w = wrap(this.yaw - this.cy);
      if (abs(w) < 1.4) this.cy += w * (1 - exp(-dt * .7));
    }
    const yaw = this.cy + (I.back ? PI : 0),
      pit = this.cp,
      cp = cos(pit),
      f = [sin(yaw) * cp, sin(pit), cos(yaw) * cp],
      want = cam * (r ? 1 + min(.3, sp0(r) * .007) : 1) * this.ck * (rm ? .84 : 1) * (this.st === 'in' && r?.K.type === 'car' ? .95 : 1),
      rt = [-cos(yaw), sin(yaw)],
      so = r ? 0 : .34 * min(1, this.ck) * (sw ? .3 : 1);
    let sx = 0;
    for (let q = 0; q < 3; q++) {
      const o = so * (1 - q / 3);
      if (!W.hit(C[0] + rt[0] * (o + .12), C[2] + rt[1] * (o + .12), .1, C[1] - 1.2)) {
        sx = o;
        break;
      }
    }
    this.so1 = lerp(this.so1 ?? sx, sx, 1 - exp(-dt * 8));
    const ax = C[0] + rt[0] * this.so1, az = C[2] + rt[1] * this.so1;
    let dist = want;
    const base = this.y;
    for (let d = .3; d <= want + .15; d += .16) {
      const x = ax - f[0] * d, y = C[1] - f[1] * d, z = az - f[2] * d;
      if (W.indoor ? W.indoor.shut(x, y, z) : W.hit(x, z, .16, y > base + 2.6 ? 99 : base) || rm && bump(x, z, .1, y)) {
        dist = max(.35, d - .22);
        break;
      }
    }
    if (r && dist < want - .01) {
      this.ab = (this.ab || 0) + dt;
      if (this.ab < .16 && dist > 1.6) dist = max(dist, this.arm);
    } else this.ab = 0;
    this.arm = dist < this.arm ? lerp(this.arm, dist, 1 - exp(-dt * (r ? 12 : 26))) : lerp(this.arm, dist, 1 - exp(-dt * 3.4));
    let x = ax - f[0] * this.arm, y = C[1] - f[1] * this.arm, z = az - f[2] * this.arm;
    const g = W.floor(x, z, base) ?? WAT + .1, lo = g + .28;
    if (y < lo) y = lo;
    if (rm && y > rm.h - .05) y = rm.h - .05;
    if (this.shake > .01) {
      const s = this.shake * this.shake * .12, t = this.t * 31;
      x += sin(t * 1.1) * s;
      y += sin(t * 1.7) * s;
      z += sin(t * 1.3 + 2) * s;
    }
    const sp = r ? abs(r.v) : this.v,
      fv = (r ? 54 + min(17, sp * .42) + (r.nosOn ? 9 : 0) : 58 + (sp > 7.5 ? 13 : sp > 4 ? 5 : 0)) * PI / 180;
    this.fv = lerp(this.fv || fv, fv * (I.zoom || 1), 1 - exp(-dt * 3));
    V.pos = [x, y, z];
    V.yaw = yaw;
    V.pitch = pit + (y > lo + .001 ? 0 : Math.asin(clamp((C[1] - f[1] * this.arm - y) / max(1, this.arm), -.6, .6)) * 0);
    V.fov = this.fv;
    V.near = .18;
    this.close = this.arm < .75;
    this.inCab = false;
    if (r) r.cab = false;
    if (r && !r.K.tank && this.hood === 2 && this.st === 'ride' && r.K.type !== 'boat') {
      const C = r.K.C, M = r.M, e = C ? eyeAt(C) : [0, 1.52, -.12], L = this.lag || [0, 0], off = I.back ? PI : wrap(this.cy - this.ca);
      this.inCab = true;
      this.lookBack = abs(off) > 1.75;
      r.cab = !!C;
      const u = this.hd || (this.hd = [0, 0]), q = 1 - exp(-dt * 6);
      u[0] = lerp(u[0], clamp((r.acc || 0) * -.0045, -.03, .045), q);
      u[1] = lerp(u[1], clamp(-r.v * r.yr * .0045, -.05, .05), q);
      const p = [e[0] + u[1] + (abs(off) > 2 ? -.10 : 0), e[1], e[2] + u[0]];
      V.pos = [0, 1, 2].map(i => [r.x, r.y, r.z][i] + M[i * 4] * p[0] + M[i * 4 + 1] * p[1] + M[i * 4 + 2] * p[2]);
      V.yaw = r.yaw + clamp(off, -2.5, 2.5) * (I.back ? PI / 2.5 : 1) + (this.tn || 0) * min(.10, abs(r.v) * .012);
      V.pitch = clamp(this.cp + (C ? .055 : -.25) - r.pitch * .8, -1.1, .7);
      V.fov = this.fv * (C ? 1.14 : 1.2);
      V.near = .05;
      this.close = true;
      return;
    }
    if (r && !r.K.tank && this.hood && this.st === 'ride' && r.K.type !== 'boat') {
      const C = r.K.C,
        q = C ? r.at(0, (C.hood ?? C.belt) + .27, C.zh + .02) : r.at(0, 1.47, .02),
        off = I.back ? PI : wrap(this.cy - this.ca);
      V.pos = q;
      V.yaw = r.yaw + off;
      V.pitch = clamp(this.cp + .10 - r.pitch * .6, -.6, .5);
      V.fov = this.fv * 1.06;
      V.near = .08;
      this.close = true;
    }
  }
}
