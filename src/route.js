// Finding a way along the streets, for the line on the map and for the race.
import { clamp } from './util.js';
const { hypot, min, max } = Math;
const okE = e => e.cls <= 7 && !e.custom && e.L > 1;
export function nearRoad(c, x, z, R = 3) {
  let b = null, d = 1e9;
  const seen = new Set(), i0 = Math.floor((x - c.X0) / c.T), j0 = Math.floor((z - c.Z0) / c.T);
  for (let r = 0; r <= R && !b; r++)
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) {
        if (max(Math.abs(i), Math.abs(j)) !== r) continue;
        for (const e of c.tE[(j0 + j) * c.NX + i0 + i] || []) {
          if (!okE(e) || seen.has(e)) continue;
          seen.add(e);
          for (let k = 1; k < e.n; k++) {
            const dx = e.x[k] - e.x[k - 1],
              dz = e.z[k] - e.z[k - 1],
              l = dx * dx + dz * dz || 1,
              t = clamp(((x - e.x[k - 1]) * dx + (z - e.z[k - 1]) * dz) / l, 0, 1),
              px = e.x[k - 1] + dx * t,
              pz = e.z[k - 1] + dz * t,
              q = hypot(px - x, pz - z);
            if (q < d) {
              d = q;
              b = { e, k, s: e.s[k - 1] + t * (e.s[k] - e.s[k - 1]), x: px, z: pz, d: q, ux: dx / Math.sqrt(l), uz: dz / Math.sqrt(l) };
            }
          }
        }
      }
  return b;
}
const seg = (e, s0, s1, out) => {
  const f = s1 >= s0;
  const P = [];
  for (let k = 0; k < e.n; k++)
    if (e.s[k] > min(s0, s1) + .01 && e.s[k] < max(s0, s1) - .01) P.push([e.x[k], e.z[k]]);
  if (!f) P.reverse();
  out.push(...P);
};
export function route(c, ax, az, bx, bz, oneway = false) {
  const A = nearRoad(c, ax, az), B = nearRoad(c, bx, bz);
  if (!A || !B) return [[ax, az], [bx, bz]];
  if (A.e === B.e) {
    const o = [[A.x, A.z]];
    seg(A.e, A.s, B.s, o);
    o.push([B.x, B.z]);
    return o;
  }
  const D = new Map(),
    F = new Map(),
    H = [],
    H0 = n => {
      const e = c.node[n][0], i = e.a === n ? 0 : e.n - 1;
      return hypot(e.x[i] - B.x, e.z[i] - B.z);
    },
    push = (n, d, from) => {
      if (d >= (D.get(n) ?? 1e9)) return;
      D.set(n, d);
      F.set(n, from);
      const it = [d + H0(n), n, d];
      let i = H.push(it) - 1;
      while (i) {
        const p = i - 1 >> 1;
        if (H[p][0] <= H[i][0]) break;
        [H[p], H[i]] = [H[i], H[p]];
        i = p;
      }
    },
    pop = () => {
      const r = H[0], l = H.pop();
      if (H.length) {
        H[0] = l;
        let i = 0;
        for (; ;) {
          let k = 2 * i + 1;
          if (k >= H.length) break;
          if (k + 1 < H.length && H[k + 1][0] < H[k][0]) k++;
          if (H[k][0] >= H[i][0]) break;
          [H[k], H[i]] = [H[i], H[k]];
          i = k;
        }
      }
      return r;
    };
  if (!(oneway && A.e.ow)) push(A.e.a, A.s, null);
  push(A.e.b, A.e.L - A.s, null);
  let end = null, best = 1e9, n = 0;
  while (H.length && n++ < 9000) {
    const [f, u, d] = pop();
    if (f >= best) break;
    if (d > D.get(u)) continue;
    for (const [v, extra] of [[B.e.a, B.s], [B.e.b, B.e.L - B.s]])
      if (u === v && !(oneway && B.e.ow && v === B.e.b) && d + extra < best) {
        best = d + extra;
        end = v;
      }
    for (const e of c.node[u]) {
      if (!okE(e)) continue;
      const v = e.a === u ? e.b : e.a;
      if (oneway && e.ow && e.a !== u) continue;
      push(v, d + e.L * (e.cls > 5 ? 1.35 : 1), [u, e]);
    }
  }
  if (end == null) return oneway ? route(c, ax, az, bx, bz) : [[A.x, A.z], [B.x, B.z]];
  const L = [];
  for (let v = end; F.get(v);) {
    const [u, e] = F.get(v);
    L.push([e, e.a === u]);
    v = u;
    if (L.length > 4000) break;
  }
  L.reverse();
  let first = L.length ? (L[0][1] ? L[0][0].a : L[0][0].b) : end;
  const o = [[A.x, A.z]];
  const cap = (e, i) => o.push([e.x[i], e.z[i]]);
  if (first === A.e.a) {
    seg(A.e, A.s, 0, o);
    cap(A.e, 0);
  } else {
    seg(A.e, A.s, A.e.L, o);
    cap(A.e, A.e.n - 1);
  }
  for (const [e, fw] of L) {
    seg(e, fw ? 0 : e.L, fw ? e.L : 0, o);
    cap(e, fw ? e.n - 1 : 0);
  }
  seg(B.e, end === B.e.a ? 0 : B.e.L, B.s, o);
  o.push([B.x, B.z]);
  return o;
}
// evenly spaced points, corners rounded, shifted to the right-hand side
export function smooth(P, off = 0, step = 2.5) {
  for (let it = 0; it < 2; it++) {
    const Q = [P[0]];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]);
      if (l < .5) continue;
      const t = min(.3, 5 / l);
      Q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [b[0] - (b[0] - a[0]) * t, b[1] - (b[1] - a[1]) * t]);
    }
    Q.push(P.at(-1));
    P = Q;
  }
  const O = [];
  let acc = 0;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], l = hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-3) continue;
    const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
    for (; acc < l; acc += step) O.push([a[0] + ux * acc - uz * off, a[1] + uz * acc + ux * off]);
    acc -= l;
  }
  return O;
}
