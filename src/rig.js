// Skeleton shared by the sculpting tool and the game. x = left hand side, y up, z forward. Metres, person 1.74 m tall.
export const B = {
  PEL: 0,
  SPI: 1,
  CHE: 2,
  NEK: 3,
  HED: 4,
  CLL: 5,
  ARL: 6,
  FOL: 7,
  HAL: 8,
  FIL: 9,
  CLR: 10,
  ARR: 11,
  FOR: 12,
  HAR: 13,
  FIR: 14,
  THL: 15,
  SHL: 16,
  FTL: 17,
  TOL: 18,
  THR: 19,
  SHR: 20,
  FTR: 21,
  TOR: 22,
  PNF: 23,
  PNB: 24,
  PRP: 25
},
  NB = 26;
export const PAR = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 8, 2, 10, 11, 12, 13, 0, 15, 16, 17, 0, 19, 20, 21, 0, 0, 13];
const side = (o, s) => [o[0] * s, o[1], o[2]];
const make = o => {
  const a = new Float32Array(NB * 3), set = (b, v) => a.set(v, b * 3);
  set(0, o.pel);
  set(1, o.spi);
  set(2, o.che);
  set(3, o.nek);
  set(4, o.hed);
  for (const [s, c, t] of [[1, 5, 15], [-1, 10, 19]]) {
    set(c, side(o.cla, s));
    set(c + 1, side(o.arm, s));
    set(c + 2, [0, -o.ua, 0]);
    set(c + 3, [0, -o.fa, 0]);
    set(c + 4, [0, -.088, 0]);
    set(t, side(o.thi, s));
    set(t + 1, side(o.shi, s));
    set(t + 2, side(o.foo, s));
    set(t + 3, side(o.toe, s));
  }
  set(23, [0, .04, .085]);
  set(24, [0, .04, -.085]);
  set(25, [0, -.06, .01]);
  return { off: a, ...o };
};
export const REST = .64; // arms are modelled about 37 degrees out from the body
export const SK = {
  m: make({
    pel: [0, .95, 0],
    spi: [0, .1, -.005],
    che: [0, .15, -.005],
    nek: [0, .275, -.01],
    hed: [0, .09, .018],
    cla: [.03, .22, 0],
    arm: [.149, -.036, -.005],
    ua: .285,
    fa: .255,
    thi: [.095, -.035, 0],
    shi: [.008, -.415, .012],
    foo: [.005, -.415, -.03],
    toe: [.008, -.057, .123]
  }),
  f: make({
    pel: [0, .95, 0],
    spi: [0, .1, -.005],
    che: [0, .15, -.005],
    nek: [0, .27, -.012],
    hed: [0, .088, .02],
    cla: [.028, .212, 0],
    arm: [.103, -.034, -.005],
    ua: .272,
    fa: .242,
    thi: [.09, -.035, 0],
    shi: [.002, -.415, .012],
    foo: [.003, -.415, -.03],
    toe: [.006, -.057, .115]
  })
};
// joint positions with the arms hanging straight down
export const joints = sk => {
  const o = sk.off, P = [];
  for (let b = 0; b < NB; b++) {
    const p = PAR[b], q = p < 0 ? [0, 0, 0] : P[p];
    P.push([q[0] + o[b * 3], q[1] + o[b * 3 + 1], q[2] + o[b * 3 + 2]]);
  }
  return P;
};
// ---- forward kinematics. pose: 3 angles per bone, root = [x,y,z]. Writes 3x4 rows for the shader (rest pose removed).
const trunk = b => b < 6 || b === 10 || b > 22, W = new Float32Array(NB * 12), RI = {};
function local(out, o, b, off, ax, ay, az) { // out = parent * T(off) * R
  const cx = Math.cos(ax),
    sx = Math.sin(ax),
    cy = Math.cos(ay),
    sy = Math.sin(ay),
    cz = Math.cos(az),
    sz = Math.sin(az);
  let a, bb, c, d, e, f, g, h, i;
  if (trunk(b)) {
    a = cy * cz + sy * sx * sz;
    bb = -cy * sz + sy * sx * cz;
    c = sy * cx;
    d = cx * sz;
    e = cx * cz;
    f = -sx;
    g = -sy * cz + cy * sx * sz;
    h = sy * sz + cy * sx * cz;
    i = cy * cx;
  } // Y X Z
  else {
    a = cz * cy;
    bb = -sz;
    c = cz * sy;
    d = cx * sz * cy + sx * sy;
    e = cx * cz;
    f = cx * sz * sy - sx * cy;
    g = sx * sz * cy - cx * sy;
    h = sx * cz;
    i = sx * sz * sy + cx * cy;
  } // X Z Y
  const k = b * 12, p = PAR[b] * 12, x = off[b * 3], y = off[b * 3 + 1], z = off[b * 3 + 2];
  if (p < 0) {
    out[k] = a;
    out[k + 1] = bb;
    out[k + 2] = c;
    out[k + 3] = x + o[0];
    out[k + 4] = d;
    out[k + 5] = e;
    out[k + 6] = f;
    out[k + 7] = y + o[1];
    out[k + 8] = g;
    out[k + 9] = h;
    out[k + 10] = i;
    out[k + 11] = z + o[2];
    return;
  }
  for (let r = 0; r < 12; r += 4) {
    const m = out[p + r], n = out[p + r + 1], q = out[p + r + 2];
    out[k + r] = m * a + n * d + q * g;
    out[k + r + 1] = m * bb + n * e + q * h;
    out[k + r + 2] = m * c + n * f + q * i;
    out[k + r + 3] = m * x + n * y + q * z + out[p + r + 3];
  }
}
const ZERO = [0, 0, 0], restPose = new Float32Array(NB * 3);
restPose[6 * 3 + 2] = REST;
restPose[11 * 3 + 2] = -REST;
function restInv(sk) {
  if (RI[sk.key]) return RI[sk.key];
  const w = new Float32Array(NB * 12), o = new Float32Array(NB * 12);
  for (let b = 0; b < NB; b++)
    local(w, ZERO, b, sk.off, restPose[b * 3], restPose[b * 3 + 1], restPose[b * 3 + 2]);
  for (let b = 0; b < NB; b++) {
    const k = b * 12;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[k + r * 4 + c] = w[k + c * 4 + r];
    for (let r = 0; r < 3; r++)
      o[k + r * 4 + 3] = -(o[k + r * 4] * w[k + 3] + o[k + r * 4 + 1] * w[k + 7] + o[k + r * 4 + 2] * w[k + 11]);
  }
  return RI[sk.key] = o;
}
SK.m.key = 'm';
SK.f.key = 'f';
export const world = W; // world matrices of the last fk() call, for hands on handlebars and so on
export function fk(sk, pose, root) {
  for (let b = 0; b < NB; b++)
    local(W, root, b, sk.off, pose[b * 3], pose[b * 3 + 1], pose[b * 3 + 2]);
  return W;
}
// M = 3x4 rows placing the finished body in the world (vehicle lean, heading)
export function skinM(sk, out, at, M) {
  const I = restInv(sk);
  for (let b = 0; b < NB; b++) {
    const k = b * 12, o = at + k;
    for (let r = 0; r < 12; r += 4) {
      const p = M[r],
        q = M[r + 1],
        s = M[r + 2],
        a = p * W[k] + q * W[k + 4] + s * W[k + 8],
        c = p * W[k + 1] + q * W[k + 5] + s * W[k + 9],
        d = p * W[k + 2] + q * W[k + 6] + s * W[k + 10],
        t = p * W[k + 3] + q * W[k + 7] + s * W[k + 11] + M[r + 3];
      out[o + r] = a * I[k] + c * I[k + 4] + d * I[k + 8];
      out[o + r + 1] = a * I[k + 1] + c * I[k + 5] + d * I[k + 9];
      out[o + r + 2] = a * I[k + 2] + c * I[k + 6] + d * I[k + 10];
      out[o + r + 3] = a * I[k + 3] + c * I[k + 7] + d * I[k + 11] + t;
    }
  }
}
export function skin(sk, out, at) {
  const I = restInv(sk);
  for (let b = 0; b < NB; b++) {
    const k = b * 12, o = at + k;
    for (let r = 0; r < 12; r += 4) {
      const a = W[k + r], c = W[k + r + 1], d = W[k + r + 2];
      out[o + r] = a * I[k] + c * I[k + 4] + d * I[k + 8];
      out[o + r + 1] = a * I[k + 1] + c * I[k + 5] + d * I[k + 9];
      out[o + r + 2] = a * I[k + 2] + c * I[k + 6] + d * I[k + 10];
      out[o + r + 3] = a * I[k + 3] + c * I[k + 7] + d * I[k + 11] + W[k + r + 3];
    }
  }
}
// two-bone reach: turns bones a (upper) and a+1 (lower) so that the end of a+1 lands on t; pole = direction the joint bends towards
export function reach(sk, a, t, pole, len2 = 0) {
  const o = sk.off,
    k = a * 12,
    l1 = Math.hypot(o[a * 3 + 3], o[a * 3 + 4], o[a * 3 + 5]),
    l2 = len2 || Math.hypot(o[a * 3 + 6], o[a * 3 + 7], o[a * 3 + 8]),
    px = W[k + 3],
    py = W[k + 7],
    pz = W[k + 11];
  let dx = t[0] - px, dy = t[1] - py, dz = t[2] - pz, d = Math.hypot(dx, dy, dz) || 1e-5;
  const D = Math.min(d, (l1 + l2) * .9985);
  dx /= d;
  dy /= d;
  dz /= d;
  const q = pole[0] * dx + pole[1] * dy + pole[2] * dz;
  let ux = pole[0] - dx * q, uy = pole[1] - dy * q, uz = pole[2] - dz * q;
  const l = Math.hypot(ux, uy, uz) || 1;
  ux /= l;
  uy /= l;
  uz /= l;
  const ca = Math.max(-1, Math.min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D))),
    sa = Math.sqrt(1 - ca * ca),
    ex = px + (dx * ca + ux * sa) * l1,
    ey = py + (dy * ca + uy * sa) * l1,
    ez = pz + (dz * ca + uz * sa) * l1,
    hx = px + dx * D,
    hy = py + dy * D,
    hz = pz + dz * D;
  aim(a, px, py, pz, ex, ey, ez, ux, uy, uz, a < 15 ? -1 : 1);
  aim(a + 1, ex, ey, ez, hx, hy, hz, ux, uy, uz, a < 15 ? -1 : 1);
}
// point bone b from p to e (its -y axis), keeping its z axis near s * u
function aim(b, px, py, pz, ex, ey, ez, ux, uy, uz, s) {
  let yx = px - ex, yy = py - ey, yz = pz - ez;
  const l = Math.hypot(yx, yy, yz) || 1;
  yx /= l;
  yy /= l;
  yz /= l;
  let zx = ux * s, zy = uy * s, zz = uz * s;
  const q = zx * yx + zy * yy + zz * yz;
  zx -= yx * q;
  zy -= yy * q;
  zz -= yz * q;
  const m = Math.hypot(zx, zy, zz) || 1;
  zx /= m;
  zy /= m;
  zz /= m;
  const xx = yy * zz - yz * zy, xy = yz * zx - yx * zz, xz = yx * zy - yy * zx, k = b * 12;
  W[k] = xx;
  W[k + 1] = yx;
  W[k + 2] = zx;
  W[k + 3] = px;
  W[k + 4] = xy;
  W[k + 5] = yy;
  W[k + 6] = zy;
  W[k + 7] = py;
  W[k + 8] = xz;
  W[k + 9] = yz;
  W[k + 10] = zz;
  W[k + 11] = pz;
}
// recompute the children of bone b after it was turned by hand
export function redo(sk, pose, list) {
  for (const b of list) local(W, ZERO, b, sk.off, pose[b * 3], pose[b * 3 + 1], pose[b * 3 + 2]);
}
