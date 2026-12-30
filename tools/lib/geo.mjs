// Small 2D geometry toolkit used by the offline map builder.
export const area2 = p => { let s = 0; for (let i = 0, n = p.length; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
export const len = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
export function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  let t = l2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const qx = ax + dx * t - px, qz = az + dz * t - pz; return Math.sqrt(qx * qx + qz * qz);
}
export function simplify(p, tol) {
  const n = p.length; if (n < 3) return p.slice();
  const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const st = [[0, n - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let m = -1, md = tol;
    for (let i = a + 1; i < b; i++) { const d = segDist(p[i][0], p[i][1], p[a][0], p[a][1], p[b][0], p[b][1]); if (d > md) { md = d; m = i; } }
    if (m > 0) { keep[m] = 1; st.push([a, m], [m, b]); }
  }
  return p.filter((_, i) => keep[i]);
}
export function simplifyRing(p, tol) {
  if (p.length < 5) return p.slice();
  let far = 0, fd = 0; for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]); if (d > fd) { fd = d; far = i; } }
  const a = simplify(p.slice(0, far + 1), tol), b = simplify(p.slice(far).concat([p[0]]), tol);
  return a.slice(0, -1).concat(b.slice(0, -1));
}
export function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = []; for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  lo.pop(); up.pop(); return lo.concat(up);
}
export function obb(p) { // minimum-area rectangle
  const h = hull(p); let best = null;
  for (let i = 0; i < h.length; i++) {
    const a = h[i], b = h[(i + 1) % h.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue;
    const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const q of h) { const u = q[0] * ux + q[1] * uz, v = -q[0] * uz + q[1] * ux; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
    const A = (u1 - u0) * (v1 - v0); if (!best || A < best.A) { const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2; best = { A, x: cu * ux - cv * uz, z: cu * uz + cv * ux, ux, uz, w: u1 - u0, d: v1 - v0 }; }
  }
  return best;
}
export function pip(x, z, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
export const pipMulti = (x, z, rings) => { let c = false; for (const r of rings) if (pip(x, z, r)) c = !c; return c; };
export const bbox = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of p) { if (q[0] < a) a = q[0]; if (q[0] > c) c = q[0]; if (q[1] < b) b = q[1]; if (q[1] > d) d = q[1]; } return [a, b, c, d]; };
export class Grid {
  constructor(cell) { this.c = cell; this.m = new Map(); this.s = 0; }
  k(i, j) { return (i + 5000) * 10007 + (j + 5000); }
  add(x0, z0, x1, z1, it) { const c = this.c; for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) { const k = this.k(i, j); let a = this.m.get(k); if (!a) this.m.set(k, a = []); a.push(it); } }
  query(x0, z0, x1, z1, cb) { const c = this.c, st = ++this.s; for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) { const a = this.m.get(this.k(i, j)); if (a) for (const it of a) if (it._s !== st) { it._s = st; if (cb(it) === true) return true; } } return false; }
}
export function clipRect(p, x0, z0, x1, z1) { // Sutherland-Hodgman
  const cut = (p, f, g) => { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], fa = f(a), fb = f(b); if (fa >= 0) o.push(a); if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };
  p = cut(p, q => q[0] - x0); if (p.length) p = cut(p, q => x1 - q[0]); if (p.length) p = cut(p, q => q[1] - z0); if (p.length) p = cut(p, q => z1 - q[1]); return p;
}
export const hash = (...a) => { let h = 2166136261; for (const v of a) { h ^= Math.round(v) | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16; } return (h >>> 0) / 4294967296; };
