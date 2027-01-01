// Original twin-engine commuter aircraft. Positive local z points to the nose.
import { Frame, F } from './mesh.js';
import { L } from './layers.js';
import { headM } from './anim.js';
import { STANDS, runwayYaw } from './airport.js';
import { MEMORIAL, memorialQuiet } from './ninhkieu.js';
import { clamp, lerp } from './util.js';

const nacelleX = 3.25, hubY = 2.9, hubZ = 2.95;
const liveries = [[.04, .34, .40], [.67, .19, .045], [.08, .16, .48]];
export function airplaneMesh(m, lod, { pod, loft }) {
  const H = new Frame(m, 0, 0, 0, 1);
  const white = [232, 237, 232], silver = [164, 180, 183];
  const mat = (color, flags = F.SHINY) => m.mat(L.WHITE, color, flags);
  const accent = () => mat([255, 255, 255], F.SHINY | F.ATLAS);
  mat(white);
  pod(m, [[0, 2.28, -9.1, .10, .15], [0, 2.29, -7.7, .39, .45],
    [0, 2.14, -5.4, .83, .86], [0, 2.01, -3.9, 1.07, 1.07],
    [0, 2.02, 3.8, 1.09, 1.08], [0, 2.08, 5.25, .99, .97],
    [0, 1.98, 6.45, .75, .62], [0, 1.88, 7.3, .14, .19]], 'z', lod ? 12 : 20);
  // Raised wraparound windscreen and a narrow coloured cheatline.
  mat([40, 68, 78]);
  pod(m, [[0, 2.53, 4.8, .97, .43], [0, 2.54, 5.28, .94, .44],
    [0, 2.34, 6.27, .72, .25]], 'z', 14);
  for (const side of [-1, 1]) {
    accent();
    H.box(side > 0 ? 1.045 : -1.095, side > 0 ? 1.095 : -1.045, 1.83, 2.01, -3.95, 3.85);
    mat([46, 79, 88]);
    for (let z = -3.6; z < 4.4; z += .96)
      pod(m, [[side * 1.036, 2.38, z, .27, .20], [side * 1.094, 2.38, z, .26, .19]], 'x', lod ? 6 : 12);
    if (!lod) {
      mat(silver);
      m.tube([[side * .96, 2.88, 5.02], [side * .74, 2.38, 6.25]], .038, 6);
    }
  }
  // Tapered airfoil sections, with dihedral and swept tips.
  const section = (x, y, z, chord, thick) => [
    [x, y, z + chord * .48], [x, y + thick, z + chord * .18],
    [x, y + thick * .45, z - chord * .28], [x, y, z - chord * .52],
    [x, y - thick * .38, z + chord * .12]
  ];
  for (const side of [-1, 1]) {
    mat(white);
    loft(m, [section(side * .65, 2.97, .1, 3.15, .28), section(side * 4.8, 3.02, -.18, 2.6, .22),
      section(side * 8.9, 3.27, -.6, 1.45, .13)], true, true, true);
    accent();
    loft(m, [section(side * 8.89, 3.27, -.6, 1.46, .13), section(side * 9.55, 3.48, -.73, .82, .09)], true, true, true);
    mat(white);
    loft(m, [section(side * .1, 3.25, -7.4, 2.25, .16), section(side * 3.4, 3.42, -8.05, .91, .08)], true, true, true);
    mat([226, 232, 227]);
    pod(m, [[side * nacelleX, hubY, -1.8, .16, .23], [side * nacelleX, hubY, -.1, .60, .59],
      [side * nacelleX, hubY, 1.85, .57, .58], [side * nacelleX, hubY, 2.73, .42, .45]], 'z', lod ? 10 : 16);
    mat([65, 77, 79]);
    pod(m, [[side * nacelleX, hubY, 2.73, .41, .44], [side * nacelleX, hubY, 3.26, .07, .09]], 'z', 12);
    m.part = side < 0 ? 1 : 2;
    for (let i = 0; i < 3; i++) {
      const a = i * 2 * Math.PI / 3, at = (r, offset) => [side * nacelleX + Math.cos(a) * r - Math.sin(a) * offset, hubY + Math.sin(a) * r + Math.cos(a) * offset, hubZ];
      mat([41, 48, 50]);
      m.tube([at(.18, 0), at(.64, .035), at(1.38, .10)], t => .12 - t * .055, 5);
      mat([244, 198, 66]); m.tube([at(1.34, .10), at(1.48, .12)], .063, 5);
    }
    m.part = 0;
    m.mat(L.WHITE, side > 0 ? [238, 52, 53] : [50, 221, 148], F.SIGN, 175);
    m.ball(side * 9.5, 3.48, -.66, .10, 6, 4);
  }
  accent();
  pod(m, [[0, 2.42, -7.10, .19, 1.54], [0, 3.52, -7.68, .17, 1.16],
    [0, 5.62, -8.56, .075, .55]], 'y', 8);
  mat(white);
  pod(m, [[0, 5.34, -8.49, .092, .64], [0, 5.64, -8.56, .075, .55]], 'y', 8);
  for (const [x, z, r] of [[-1.45, -1.2, .44], [1.45, -1.2, .44], [0, 4.9, .33]]) {
    mat(silver); m.tube([[x * .55, 1.35, z + .15], [x, r, z]], .10, 8);
    mat([38, 43, 46]); pod(m, [[x - .16, r, z, r * .87, r * .87], [x - .1, r, z, r, r],
      [x + .1, r, z, r, r], [x + .16, r, z, r * .87, r * .87]], 'x', lod ? 10 : 16);
    if (!lod) {
      mat(silver); m.tube([[x - .17, r, z], [x + .17, r, z]], r * .46, 12);
    }
  }
}

export class Airplane {
  constructor(stand = 0) {
    this.stand = stand;
    this.col = liveries[stand];
    this.M = new Float32Array(12);
    this.propM = new Float32Array(12);
    this.park();
  }
  park() {
    [this.x, this.z] = STANDS[this.stand];
    this.y = .08;
    this.yaw = runwayYaw + .48;
    this.v = this.pitch = this.roll = this.spin = this.climb = 0;
    this.grounded = true;
  }
  release() {
    if (!this.grounded || this.v > 1) this.park();
    this.v = 0;
  }
  blocks(x, z, r, y) {
    if (!this.grounded || Math.abs(y - this.y) > 2.4) return false;
    const dx = x - this.x, dz = z - this.z;
    if (Math.abs(dx) > 11 || Math.abs(dz) > 11) return false;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    return Math.abs(dx * c - dz * s) < 1.1 + r && Math.abs(dx * s + dz * c) < 7.5 + r;
  }
  nearby(h) {
    return this.grounded && this.v < 1 && Math.abs(h.y - this.y) < 1.5 && Math.hypot(h.x - this.x, h.z - this.z) < 8;
  }
  board(h) {
    h.G.loose.drop();
    this.boardedAt = [h.x, h.z];
    h.plane = this;
    h.st = 'pilot';
    h.b.act = null;
    h.hidden = true;
    h.cy = this.yaw;
    h.cp = -.18;
    this.sync(h);
    h.G.ui.toast(h.G.touchy ? 'Ga để tăng tốc. Giữ Lên để cất cánh, dùng cần trái để rẽ.' :
      'W/S tăng, giảm tốc · A/D rẽ · giữ Space để cất cánh · C hạ độ cao', 6200);
  }
  leave(h) {
    if (!this.grounded || this.v > 1) return h.G.ui.toast('Hạ cánh và dừng hẳn rồi mới xuống máy bay.', 1900);
    for (const side of [1, -1]) {
      const x = this.x + Math.cos(this.yaw) * side * 2.2, z = this.z - Math.sin(this.yaw) * side * 2.2;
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
    if (W.flightBlocked(x, y, z)) {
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
    if (h.quiet > .7) {
      const delta = this.yaw - h.cy;
      h.cy += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-4 * dt));
    }
    const d = 23 * clamp(h.ck, .75, 1.8), cp = Math.cos(h.cp);
    V.pos = [this.x - Math.sin(h.cy) * cp * d, Math.max(this.y + 2, this.y + 3.1 - Math.sin(h.cp) * d), this.z - Math.cos(h.cy) * cp * d];
    V.yaw = h.cy; V.pitch = h.cp; V.fov = 1.04; V.near = .3;
    h.inCab = false;
  }
  draw(A, dt, running) {
    if (Math.hypot(this.x - A.cam[0], this.y - A.cam[1], this.z - A.cam[2]) > 950) return;
    const row = A.put(A.rides.airplane, this.x, this.y, this.z, 11);
    if (row < 0) return;
    headM(this.yaw, this.pitch, this.roll, [0, 0, 0], this.M);
    A.D.set(this.M, row);
    if (running) this.spin = (this.spin + dt * (24 + this.v * .6)) % (2 * Math.PI);
    // Rotate each propeller around its own hub, then into world space.
    const s = Math.sin(this.spin), c = Math.cos(this.spin), M = this.M, P = this.propM;
    for (const [part, x] of [[1, -nacelleX], [2, nacelleX]]) {
      for (const i of [0, 4, 8]) {
        P[i] = M[i] * c + M[i + 1] * s;
        P[i + 1] = M[i + 1] * c - M[i] * s;
        P[i + 2] = M[i + 2];
        P[i + 3] = x * (M[i] - P[i]) + hubY * (M[i + 1] - P[i + 1]);
      }
      A.D.set(P, row + part * 12);
    }
    A.D.set(this.col, row + 78 * 4);
    if (this.grounded) A.shade(this.x, this.y + .035, this.z, this.yaw, 4, 8.6, .50);
  }
}
