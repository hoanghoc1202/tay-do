// Flyable airframe state. Positive local z points to the nose.
import { headM } from './anim.js';
import { STANDS, STAND_YAW, APRON_Y } from './airfield.js';
import { AIRCRAFT_MODELS, AIRCRAFT_RADIUS, ENGINE_BOUNDS } from './aircraftmodel.js';
import { MEMORIAL, memorialQuiet } from './ninhkieu.js';
import { clamp, lerp } from './util.js';

// Half-width and longitudinal limits of the fuselage, wing/engines and tail.
const hull = [2.3, -22.45, 22.45];
const airframes = {
  'vietnam-airlines': [hull, [22, -12.15, 7.45], [7.4, -22.1, -12.8]],
  'vietjet-air': [hull, [18.25, -9, 4.45], [6.55, -21.5, -14.15]]
};

export function aircraftOverlap(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  // Allow vertical separation in flight. The horizontal test covers the wings and tail.
  if (Math.abs(a.y - b.y) >= 14 || dx * dx + dz * dz > 65 ** 2) return false;
  const s = Math.sin(a.yaw), c = Math.cos(a.yaw), t = Math.sin(b.yaw), u = Math.cos(b.yaw);
  const parallel = Math.abs(s * t + c * u), perpendicular = Math.abs(s * u - c * t);
  for (const [w, back, front] of airframes[a.model]) {
    const l = (front - back) / 2, center = back + l;
    for (const [v, bBack, bFront] of airframes[b.model]) {
      const m = (bFront - bBack) / 2, bCenter = bBack + m;
      const x = dx + bCenter * t - center * s, z = dz + bCenter * u - center * c;
      if (Math.abs(x * c - z * s) < w + v * parallel + m * perpendicular &&
          Math.abs(x * s + z * c) < l + v * perpendicular + m * parallel &&
          Math.abs(x * u - z * t) < v + w * parallel + l * perpendicular &&
          Math.abs(x * t + z * u) < m + w * perpendicular + l * parallel) return true;
    }
  }
  return false;
}

export class Airplane {
  constructor(stand = 0) {
    this.stand = stand;
    this.model = AIRCRAFT_MODELS[stand % AIRCRAFT_MODELS.length];
    this.M = new Float32Array(12);
    this.park();
  }
  park() {
    [this.x, this.z] = STANDS[this.stand];
    this.y = APRON_Y;
    this.yaw = STAND_YAW;
    this.v = this.pitch = this.roll = this.climb = 0;
    this.grounded = true;
  }
  release() {
    if (this.service) {
      if (this.pilotOwned && (!this.grounded || this.v > 1)) this.retired = true;
      return;
    }
    if (!this.grounded || this.v > 1) this.park();
    this.v = 0;
  }
  blocks(x, z, r, y) {
    if (!this.grounded || Math.abs(y - this.y) > 2.4) return false;
    const dx = x - this.x, dz = z - this.z;
    if (Math.abs(dx) > AIRCRAFT_RADIUS || Math.abs(dz) > AIRCRAFT_RADIUS) return false;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    const across = Math.abs(dx * c - dz * s), along = dx * s + dz * c;
    const [engine, radius, back, front] = ENGINE_BOUNDS[this.model];
    return across < 1.95 + r && Math.abs(along) < 20 + r ||
      Math.abs(across - engine) < radius + r && along > back - r && along < front + r;
  }
  nearby(h) {
    return this.grounded && this.v < 1 && Math.abs(h.y - this.y) < 1.5 && Math.hypot(h.x - this.x, h.z - this.z) < 8;
  }
  board(h) {
    this.attach(h, 'pilot');
    h.G.ui.toast(h.G.touchy ? 'Ga để tăng tốc. Giữ Lên để cất cánh, dùng cần trái để rẽ.' :
      'W/S tăng, giảm tốc · A/D rẽ · giữ Space để cất cánh · C hạ độ cao', 6200);
  }
  attach(h, role) {
    h.G.loose.drop();
    this.boardedAt = [h.x, h.z];
    h.plane = this;
    h.st = role;
    h.b.act = null;
    h.hidden = true;
    h.cy = this.yaw + (role === 'passenger' ? 1.37 : 0);
    h.cp = role === 'passenger' ? .015 : -.18;
    h.quiet = 0;
    if (role === 'passenger') this.lastCabinYaw = this.yaw;
    else this.v = Math.min(this.v, 88);
    this.sync(h);
  }
  leave(h) {
    if (!this.grounded || this.v > 1) return h.G.ui.toast('Hạ cánh và dừng hẳn rồi mới xuống máy bay.', 1900);
    for (const side of [1, -1]) {
      const x = this.x + Math.cos(this.yaw) * side * 3.6, z = this.z - Math.sin(this.yaw) * side * 3.6;
      const y = h.W.floor(x, z, this.y);
      if (y != null && h.free(x, z, y)) {
        h.G.P.put(x, z, this.yaw, -.1, y);
        return;
      }
    }
    h.G.ui.toast('Chỗ cửa đang vướng. Lăn bánh ra chỗ trống rồi xuống.', 2200);
  }
  sync(h) {
    h.x = this.x; h.y = this.y; h.z = this.z;
    h.yaw = this.yaw; h.v = this.v;
  }
  step(h, dt, input) {
    if (!h.hp) return;
    const W = h.W, { city } = W;
    const oldYaw = this.yaw;
    const gas = input.lock ? 0 : input.f;
    const turn = input.lock ? 0 : -input.r;
    const lift = input.lock ? 0 : clamp(input.up, -1, 1);
    const accel = gas > 0 ? gas * 9 : gas < 0 ? gas * (this.grounded ? 15 : 6) : this.grounded ? -1.6 : 0;
    this.v = clamp(this.v + accel * dt, 0, 88);
    const bank = this.grounded ? 0 : -.55 * turn;
    this.roll = lerp(this.roll, bank, 1 - Math.exp(-3 * dt));
    this.yaw += (this.grounded ? turn * .88 * Math.min(this.v / 5, 1) : -this.roll * .72) * dt;
    if (this.grounded && this.v >= 24 && lift > 0) this.grounded = false;
    const targetClimb = this.grounded ? 0 : lift * Math.min(24, this.v * .34) - Math.max(0, 24 - this.v) * .5;
    this.climb = lerp(this.climb, targetClimb, 1 - Math.exp(-3 * dt));
    this.pitch = lerp(this.pitch, -Math.atan2(this.climb, Math.max(12, this.v)), 1 - Math.exp(-4 * dt));
    const x = clamp(this.x + Math.sin(this.yaw) * this.v * dt, city.X0 + 40, city.X0 + city.NX * city.T - 40);
    const z = clamp(this.z + Math.cos(this.yaw) * this.v * dt, city.Z0 + 40, city.Z0 + city.NZ * city.T - 40);
    const ground = W.floor(x, z, this.y);
    let y = Math.min(300, this.y + this.climb * dt);
    if (memorialQuiet(x, z, 12) < 99) { // no landing or taxiing on the memorial square: pass well above it
      if (this.grounded && Math.hypot(x - MEMORIAL.x, z - MEMORIAL.z) < Math.hypot(this.x - MEMORIAL.x, this.z - MEMORIAL.z)) {
        this.v = 0;
        return this.sync(h);
      }
      if (!this.grounded && y < 30) {
        y = Math.max(y, Math.min(30, this.y + 30 * dt));
        this.climb = Math.max(this.climb, 0);
      }
    }
    if (this.grounded || y <= (ground ?? -1.3)) {
      if (ground == null || !this.grounded && (this.climb < -8 || Math.abs(this.roll) > .38)) return this.crash(h);
      this.grounded = true;
      this.climb = 0;
      y = ground;
    }
    if (h.G.airport?.aircraftBlocked(this, { x, y, z, yaw: this.yaw, model: this.model })) {
      if (!this.grounded) return this.crash(h);
      this.v = 0;
      this.yaw = oldYaw;
    } else if (W.flightBlocked(x, y, z)) {
      if (this.v > 14 || !this.grounded) return this.crash(h);
      this.v = 0;
    } else {
      this.x = x; this.y = y; this.z = z;
    }
    this.sync(h);
  }
  crash(h) {
    this.v = 0;
    this.grounded = false; // return this airframe to its stand when the pilot respawns
    h.G.snd?.('crash', 6);
    h.damage(h.max);
  }
  camera(h, dt, V) {
    if (h.st === 'passenger') {
      const heading = this.yaw - (this.lastCabinYaw ?? this.yaw);
      h.cy += Math.atan2(Math.sin(heading), Math.cos(heading));
      this.lastCabinYaw = this.yaw;
      headM(this.yaw, this.pitch, this.roll, [0, 0, 0], this.M);
      V.pos = [this.x + this.M[0] * 1.23 + this.M[1] * 3.71 + this.M[2] * 2.87,
        this.y + this.M[4] * 1.23 + this.M[5] * 3.71 + this.M[6] * 2.87,
        this.z + this.M[8] * 1.23 + this.M[9] * 3.71 + this.M[10] * 2.87];
      V.yaw = h.cy; V.pitch = h.cp; V.fov = 1.10; V.near = .055;
      h.inCab = true;
      return;
    }
    if (h.quiet > .7) {
      const delta = this.yaw - h.cy;
      h.cy += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-4 * dt));
    }
    const d = 43 * clamp(h.ck, .75, 1.8), cp = Math.cos(h.cp);
    V.pos = [this.x - Math.sin(h.cy) * cp * d, Math.max(this.y + 2, this.y + 5.7 - Math.sin(h.cp) * d), this.z - Math.cos(h.cy) * cp * d];
    V.yaw = h.cy; V.pitch = h.cp; V.fov = 1.04; V.near = .3;
    h.inCab = false;
  }
  draw(A, cabin = false) {
    if (Math.hypot(this.x - A.cam[0], this.y - A.cam[1], this.z - A.cam[2]) > 1400) return;
    const row = A.put(A.rides[cabin ? 'airplane-cabin' : this.model], this.x, this.y, this.z, AIRCRAFT_RADIUS);
    if (row < 0) return;
    headM(this.yaw, this.pitch, this.roll, [0, 0, 0], this.M);
    A.D.set(this.M, row);
    if (this.grounded) A.shade(this.x, this.y + .035, this.z, this.yaw, 9, 21.5, .50);
  }
}
