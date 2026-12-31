// You, on foot with collisions, flying over the city, or sitting on a tour boat.
import { clamp, lerp } from './util.js';
const EYE = 1.64, RAD = .3;
export class Player {
  constructor(W, V) {
    this.W = W;
    this.V = V;
    this.mode = 'walk';
    this.v = [0, 0];
    this.y = 0;
    this.vy = 0;
    this.air = false;
    this.look = 0;
    this.bob = 0;
    this.boat = null;
    this.fv = [0, 0, 0];
  }
  free(x, z, y, r = RAD) { return !this.W.hit(x, z, r, y) && !this.W.prop(x, z, r); }
  // nearest place you can stand
  land(x, z, y = 0) {
    const W = this.W;
    for (let r = 0; r < 90; r += r < 4 ? .5 : 2) {
      const n = r ? Math.max(8, Math.ceil(r * 2.4)) : 1;
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.2832, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, f = W.floor(px, pz, y);
        if (f != null && !W.hit(px, pz, RAD, f) && !W.prop(px, pz, RAD)) return [px, f, pz];
      }
    }
    return null;
  }
  put(x, z, yaw, pitch = 0, y = 0) {
    const p = this.land(x, z, y) || [x, y, z], V = this.V;
    V.pos = [p[0], p[1] + EYE, p[2]];
    this.y = p[1];
    this.vy = 0;
    this.air = false;
    this.v = [0, 0];
    if (yaw != null) V.yaw = yaw;
    V.pitch = pitch;
    this.mode = 'walk';
    this.boat = null;
    this.hero?.place(p[0], p[2], yaw, p[1]);
  }
  fly(x, y, z, yaw, pitch) {
    if (this.hero?.plane) this.hero.place(this.hero.x, this.hero.z, this.hero.yaw, this.hero.y);
    const V = this.V;
    if (x != null) V.pos = [x, y, z]; else V.pos[1] += 1.5;
    V.near = undefined;
    V.fov = 1.08;
    if (yaw != null) {
      V.yaw = yaw;
      V.pitch = pitch;
    }
    this.fv = [0, 0, 0];
    this.mode = 'fly';
    this.boat = null;
  }
  ride(b) {
    if (this.hero?.plane) this.hero.place(this.hero.x, this.hero.z, this.hero.yaw, this.hero.y);
    this.boat = b;
    this.mode = 'boat';
    this.look = 0;
    this.V.pitch = -.03;
  }
  turn(dx, dy) {
    const V = this.V;
    if (this.mode === 'boat') this.look -= dx; else V.yaw -= dx;
    V.pitch = clamp(V.pitch - dy, -1.45, 1.45);
  }
  step(dt, I) {
    const V = this.V, W = this.W, s = Math.sin(V.yaw), c = Math.cos(V.yaw);
    if (this.mode === 'boat') {
      const b = this.boat;
      if (b.x == null) return;
      V.yaw = b.rot + this.look;
      const f = [Math.sin(b.rot), Math.cos(b.rot)];
      V.pos = [b.x + f[0] * 4.3, 1.02 + Math.sin(performance.now() * .0011 + b.ph) * .035, b.z + f[1] * 4.3];
      return;
    }
    let mx = s * I.f - c * I.r, mz = c * I.f + s * I.r;
    const ml = Math.hypot(mx, mz);
    if (ml > 1) {
      mx /= ml;
      mz /= ml;
    }
    if (this.mode === 'fly') {
      const sp = I.run ? 85 : 20,
        cp = Math.cos(V.pitch),
        t = [(s * cp * I.f - c * I.r) * sp, (Math.sin(V.pitch) * I.f + I.up) * sp, (c * cp * I.f + s * I.r) * sp],
        k = 1 - Math.exp(-dt * 6);
      for (let i = 0; i < 3; i++) {
        this.fv[i] = lerp(this.fv[i], t[i], k);
        V.pos[i] += this.fv[i] * dt;
      }
      const C = W.city;
      V.pos[0] = clamp(V.pos[0], C.X0 + 400, C.X0 + C.NX * C.T - 400);
      V.pos[2] = clamp(V.pos[2], C.Z0 + 400, C.Z0 + C.NZ * C.T - 400);
      const g = W.floor(V.pos[0], V.pos[2], V.pos[1] - 1.6) ?? -1.3;
      V.pos[1] = clamp(V.pos[1], g + .8, 1400);
      return;
    }
    const sp = I.run ? 7.6 : 3.1, k = 1 - Math.exp(-dt * 11);
    this.v[0] = lerp(this.v[0], mx * sp, k);
    this.v[1] = lerp(this.v[1], mz * sp, k);
    let x = V.pos[0], z = V.pos[2];
    const n = Math.max(1, Math.ceil(Math.hypot(...this.v) * dt / .16)), stuck = !this.free(x, z, this.y, RAD * .5);
    const ok = (a, b) => {
      const f = W.floor(a, b, this.y);
      return f != null && (f - this.y < .75 || this.air) && (stuck || this.free(a, b, this.y));
    };
    for (let i = 0; i < n; i++) {
      const dx = this.v[0] * dt / n, dz = this.v[1] * dt / n;
      if (ok(x + dx, z + dz)) {
        x += dx;
        z += dz;
      } else if (ok(x + dx, z)) x += dx;
      else if (ok(x, z + dz)) z += dz;
      else { // slide along slanted walls
        let done = false;
        for (const a of [.6, -.6, 1.1, -1.1]) {
          const q = Math.cos(a), w = Math.sin(a), ex = (dx * q - dz * w) * q, ez = (dx * w + dz * q) * q;
          if (ok(x + ex, z + ez)) {
            x += ex;
            z += ez;
            done = true;
            break;
          }
        }
        if (!done) {
          this.v[0] *= .3;
          this.v[1] *= .3;
          break;
        }
      }
    }
    const f = W.floor(x, z, this.y) ?? this.y;
    if (I.jump && !this.air) {
      this.vy = 4.3;
      this.air = true;
    }
    if (this.air) {
      this.vy -= 12.5 * dt;
      this.y += this.vy * dt;
      if (this.y <= f) {
        this.y = f;
        this.air = false;
        this.vy = 0;
      }
    } else if (f < this.y - .8) this.air = true;
    else this.y = lerp(this.y, f, 1 - Math.exp(-dt * 16));
    const v = Math.hypot(...this.v);
    this.bob += v * dt * (v > 5 ? 1.55 : 2.05);
    const b = this.calm || this.air ? 0 : Math.min(v / 3, 1) * (v > 5 ? .045 : .024);
    V.pos = [x, this.y + EYE + Math.abs(Math.sin(this.bob)) * b - b * .5, z];
  }
}
