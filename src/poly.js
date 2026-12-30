// Contour tracing on a sampled distance field, plus triangulation of polygons with holes.
import { segDist } from './util.js';

function dp(px, pz, i0, i1, tol, keep) {
  const st = [i0, i1];
  while (st.length) {
    const b = st.pop(), a = st.pop();
    let m = -1, md = tol;
    for (let i = a + 1; i < b; i++) {
      const d = segDist(px[i], pz[i], px[a], pz[a], px[b], pz[b]);
      if (d > md) {
        md = d;
        m = i;
      }
    }
    if (m > 0) {
      keep[m] = 1;
      st.push(a, m, m, b);
    }
  }
}
// F sampled on an N*N grid with spacing st from (x0,z0). Returns outlines of F<0 with the inside on the left.
export function contours(F, N, x0, z0, st, tol) {
  const NN = N * N, next = new Int32Array(NN * 2).fill(-1), prev = new Uint8Array(NN * 2), ids = [];
  const link = (a, b) => {
    next[a] = b;
    prev[b] = 1;
    ids.push(a);
  };
  for (let j = 0; j < N - 1; j++)
    for (let i = 0; i < N - 1; i++) {
      const k = j * N + i,
        a = F[k] < 0,
        b = F[k + 1] < 0,
        c = F[k + N + 1] < 0,
        d = F[k + N] < 0,
        m = (a ? 1 : 0) | (b ? 2 : 0) | (c ? 4 : 0) | (d ? 8 : 0);
      if (m === 0 || m === 15) continue;
      const B = k, R = NN + k + 1, T = k + N, L = NN + k; // crossings on the bottom(z0), right, top(z1), left sides
      switch (m) {
        case 1: link(B, L); break;
        case 2: link(R, B); break;
        case 3: link(R, L); break;
        case 4: link(T, R); break;
        case 6: link(T, B); break;
        case 7: link(T, L); break;
        case 8: link(L, T); break;
        case 9: link(B, T); break;
        case 11: link(R, T); break;
        case 12: link(L, R); break;
        case 13: link(B, R); break;
        case 14: link(L, B); break;
        case 5:
          if (F[k] + F[k + 1] + F[k + N] + F[k + N + 1] < 0) {
            link(B, R);
            link(T, L);
          } else {
            link(B, L);
            link(T, R);
          }
          break;
        case 10:
          if (F[k] + F[k + 1] + F[k + N] + F[k + N + 1] < 0) {
            link(L, B);
            link(R, T);
          } else {
            link(R, B);
            link(L, T);
          }
          break;
      }
    }
  const px = [],
    pz = [],
    pos = id => {
      if (id < NN) {
        const i = id % N, j = (id / N) | 0, a = F[id], b = F[id + 1], t = a / (a - b);
        px.push(x0 + (i + t) * st);
        pz.push(z0 + j * st);
      } else {
        id -= NN;
        const i = id % N, j = (id / N) | 0, a = F[id], b = F[id + N], t = a / (a - b);
        px.push(x0 + i * st);
        pz.push(z0 + (j + t) * st);
      }
    };
  const loops = [], opens = [], done = new Uint8Array(NN * 2);
  const run = (s, closed) => {
    px.length = pz.length = 0;
    let c = s;
    while (c >= 0 && !done[c]) {
      done[c] = 1;
      pos(c);
      c = next[c];
    }
    const n = px.length;
    if (n < 2) return;
    const keep = new Uint8Array(n);
    if (closed) {
      if (n < 4) return;
      let far = 0, fd = 0;
      for (let i = 1; i < n; i++) {
        const d = (px[i] - px[0]) ** 2 + (pz[i] - pz[0]) ** 2;
        if (d > fd) {
          fd = d;
          far = i;
        }
      }
      px.push(px[0]);
      pz.push(pz[0]);
      keep[0] = keep[far] = 1;
      dp(px, pz, 0, far, tol, keep);
      const k2 = new Uint8Array(n + 1);
      dp(px, pz, far, n, tol, k2);
      for (let i = 0; i < n; i++) keep[i] |= k2[i];
    } else {
      keep[0] = keep[n - 1] = 1;
      dp(px, pz, 0, n - 1, tol, keep);
    }
    const out = [];
    for (let i = 0; i < n; i++) if (keep[i]) out.push(px[i], pz[i]);
    if (closed && out.length < 6) return;
    (closed ? loops : opens).push(out);
  };
  for (const s of ids) if (!prev[s] && !done[s]) run(s, false);
  for (const s of ids)
    if (!done[s]) {
      let lo = s, c = next[s];
      while (c !== s && c >= 0) {
        if (c < lo) lo = c;
        c = next[c];
      }
      run(lo, true);
    }
  return { loops, opens, all: F[0] < 0, x0, z0, x1: x0 + (N - 1) * st, z1: z0 + (N - 1) * st };
}
const area = p => {
  let s = 0;
  for (let i = 0, n = p.length, j = n - 2; i < n; j = i, i += 2)
    s += p[j] * p[i + 1] - p[i] * p[j + 1];
  return s / 2;
};
const inside = (x, z, p) => {
  let c = false;
  for (let i = 0, n = p.length, j = n - 2; i < n; j = i, i += 2)
    if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c;
};
// Close outlines along the tile border and sort them into outer rings with holes.
export function regions(C) {
  const { loops, opens, x0, z0, x1, z1 } = C,
    W = x1 - x0,
    outer = [],
    holes = [],
    par = (x, z) => {
      const a = Math.abs(z - z0),
        b = Math.abs(x - x1),
        c = Math.abs(z - z1),
        d = Math.abs(x - x0),
        m = Math.min(a, b, c, d);
      return m === a ? (x - x0) / W : m === b ? 1 + (z - z0) / W : m === c ? 2 + (x1 - x) / W : 3 + (z1 - z) / W;
    };
  if (!opens.length) { if (C.all) outer.push([x0, z0, x1, z0, x1, z1, x0, z1]); }
  else {
    const S = opens.map((o, i) => ({ o, i, s: par(o[0], o[1]), e: par(o[o.length - 2], o[o.length - 1]), u: 0 })),
      by = S.slice().sort((a, b) => a.s - b.s),
      corner = [[x1, z0], [x1, z1], [x0, z1], [x0, z0]];
    for (const f of S) {
      if (f.u) continue;
      let ring = [], c = f, guard = 0;
      while (guard++ < 400) {
        c.u = 1;
        for (const v of c.o) ring.push(v);
        let nx = by.find(q => q.s >= c.e - 1e-9 && (!q.u || q === f)), wrap = 0;
        if (!nx) {
          nx = by.find(q => !q.u || q === f);
          wrap = 4;
        }
        if (!nx) break;
        const to = nx.s + wrap;
        for (let k = Math.floor(c.e) + 1; k < to; k++) {
          const q = corner[(k - 1) % 4];
          ring.push(q[0], q[1]);
        }
        if (nx === f) break;
        c = nx;
      }
      if (ring.length >= 6) outer.push(ring);
    }
  }
  for (const l of loops) (area(l) > 0 ? outer : holes).push(l);
  const R = outer.map(o => ({ o, h: [], a: area(o) }));
  for (const h of holes) {
    let b = null;
    for (const r of R) if ((!b || r.a < b.a) && r.a > 0 && inside(h[0], h[1], r.o)) b = r;
    if (b) b.h.push(h);
  }
  return R;
}
// Ear clipping with hole bridging. Calls tri(ia, ib, ic) with indexes into the returned point list.
export function triangulate(R) {
  let P = R.o.slice();
  if (R.h.length) {
    const H = R.h.map(h => {
      let k = 0;
      for (let i = 2; i < h.length; i += 2)
        if (h[i] < h[k] || (h[i] === h[k] && h[i + 1] < h[k + 1])) k = i;
      return { h, k, x: h[k] };
    }).sort((a, b) => a.x - b.x);
    for (const { h, k } of H) { // cast a ray to the left from the hole's leftmost point
      const mx = h[k], mz = h[k + 1], n = P.length;
      let bx = -1e18, bi = -1;
      for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
        const az = P[j + 1], bz = P[i + 1];
        if ((az > mz) === (bz > mz) && az !== mz && bz !== mz) continue;
        if (az === bz) continue;
        const t = (mz - az) / (bz - az);
        if (t < 0 || t > 1) continue;
        const x = P[j] + (P[i] - P[j]) * t;
        if (x <= mx + 1e-7 && x > bx) {
          bx = x;
          bi = P[j] < P[i] ? j : i;
        }
      }
      if (bi < 0) continue;
      let q = -1;
      const qx = P[bi], qz = P[bi + 1];
      const S = (a, b, c, d, e, f) => (c - a) * (f - b) - (d - b) * (e - a),
        inT = (x, z) => {
          const a = S(mx, mz, bx, mz, x, z), b = S(bx, mz, qx, qz, x, z), c = S(qx, qz, mx, mz, x, z);
          return (a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0);
        };
      // does vertex i of the ring really open towards the hole point? (matters where earlier bridges doubled a vertex)
      const opens = i => {
        const a = (i + n - 2) % n,
          c = (i + 2) % n,
          L1 = S(P[a], P[a + 1], P[i], P[i + 1], mx, mz),
          L2 = S(P[i], P[i + 1], P[c], P[c + 1], mx, mz);
        return S(P[a], P[a + 1], P[i], P[i + 1], P[c], P[c + 1]) >= 0 ? L1 >= -1e-9 && L2 >= -1e-9 : L1 >= -1e-9 || L2 >= -1e-9;
      };
      let best = 1e18, bxx = -1e18;
      for (let i = 0; i < n; i += 2) {
        const x = P[i], z = P[i + 1], same = x === qx && z === qz;
        if (x > mx || (!same && (x < Math.min(qx, bx) - 1e-9 || !inT(x, z)))) continue;
        if (!opens(i)) continue;
        const t = same && Math.abs(qz - mz) < 1e-12 ? 0 : Math.abs(z - mz) / (mx - x + 1e-12);
        if (t < best - 1e-12 || (t < best + 1e-12 && x > bxx)) {
          best = t;
          bxx = x;
          q = i;
        }
      }
      if (q < 0) q = bi;
      const ins = [];
      for (let i = 0; i <= h.length; i += 2) {
        const o = (k + i) % h.length;
        ins.push(h[o], h[o + 1]);
      }
      ins.push(P[q], P[q + 1]);
      P = P.slice(0, q + 2).concat(ins, P.slice(q + 2));
    }
  }
  const n = P.length >> 1, nx = new Int32Array(n), pv = new Int32Array(n), T = [];
  for (let i = 0; i < n; i++) {
    nx[i] = (i + 1) % n;
    pv[i] = (i + n - 1) % n;
  }
  const cr = (a, b, c) => (P[b * 2] - P[a * 2]) * (P[c * 2 + 1] - P[a * 2 + 1]) - (P[b * 2 + 1] - P[a * 2 + 1]) * (P[c * 2] - P[a * 2]);
  let left = n, i = 0, miss = 0, loose = 0;
  const G = 14,
    gx0 = Math.min(...R.o.filter((_, i) => i % 2 === 0)),
    gz0 = Math.min(...R.o.filter((_, i) => i % 2 === 1)),
    gw = Math.max(1e-6, Math.max(...R.o.filter((_, i) => i % 2 === 0)) - gx0),
    gh = Math.max(1e-6, Math.max(...R.o.filter((_, i) => i % 2 === 1)) - gz0),
    cells = n > 60 ? Array.from({ length: G * G }, () => []) : null,
    ci = v => v < 0 ? 0 : v >= G ? G - 1 : v | 0,
    alive = new Uint8Array(n).fill(1);
  if (cells)
    for (let k = 0; k < n; k++)
      cells[ci((P[k * 2 + 1] - gz0) / gh * G) * G + ci((P[k * 2] - gx0) / gw * G)].push(k);
  const ear = (a, b, c) => {
    if (cr(a, b, c) <= (loose ? -1e-9 : 1e-9)) return false;
    const ax = P[a * 2],
      az = P[a * 2 + 1],
      bx = P[b * 2],
      bz = P[b * 2 + 1],
      cx = P[c * 2],
      cz = P[c * 2 + 1],
      x0 = Math.min(ax, bx, cx),
      x1 = Math.max(ax, bx, cx),
      z0 = Math.min(az, bz, cz),
      z1 = Math.max(az, bz, cz);
    const bad = k => {
      if (k === a || k === b || k === c || !alive[k]) return false;
      const x = P[k * 2], z = P[k * 2 + 1];
      if (x < x0 || x > x1 || z < z0 || z > z1) return false;
      if ((x === ax && z === az) || (x === bx && z === bz) || (x === cx && z === cz)) return false;
      return (bx - ax) * (z - az) - (bz - az) * (x - ax) >= 0 && (cx - bx) * (z - bz) - (cz - bz) * (x - bx) >= 0 && (ax - cx) * (z - cz) - (az - cz) * (x - cx) >= 0;
    };
    if (cells) {
      for (let j = ci((z0 - gz0) / gh * G); j <= ci((z1 - gz0) / gh * G); j++)
        for (let q = ci((x0 - gx0) / gw * G); q <= ci((x1 - gx0) / gw * G); q++)
          for (const k of cells[j * G + q]) if (bad(k)) return false;
      return true;
    }
    for (let k = nx[c]; k !== a; k = nx[k]) if (bad(k)) return false;
    return true;
  };
  while (left > 3) {
    const a = pv[i], c = nx[i];
    const flat = Math.abs(cr(a, i, c)) < 1e-10;
    if (flat || ear(a, i, c)) {
      if (!flat) T.push(a, i, c);
      nx[a] = c;
      pv[c] = a;
      alive[i] = 0;
      left--;
      miss = 0;
      i = nx[c];
      continue;
    }
    i = c;
    if (++miss > left) {
      if (!loose) {
        loose = 1;
        miss = 0;
      } else {
        T.push(a, pv[i], i);
        const k = pv[i];
        nx[pv[k]] = i;
        pv[i] = pv[k];
        alive[k] = 0;
        left--;
        miss = 0;
      }
    }
  }
  if (left === 3) T.push(pv[i], i, nx[i]);
  return { P, T };
}
export { area, inside };

// Triangles for the part of a field where F<0. Falls back to quarter tiles if a shape is too nasty.
export function fill(F, N, x0, z0, st, tol, tri, depth = 0) {
  const R = regions(contours(F, N, x0, z0, st, tol)), out = [];
  let want = 0, got = 0;
  for (const r of R) {
    want += area(r.o);
    for (const h of r.h) want += area(h);
    const t = triangulate(r);
    for (let i = 0; i < t.T.length; i += 3) {
      const a = t.T[i] * 2,
        b = t.T[i + 1] * 2,
        c = t.T[i + 2] * 2,
        k = (t.P[b] - t.P[a]) * (t.P[c + 1] - t.P[a + 1]) - (t.P[b + 1] - t.P[a + 1]) * (t.P[c] - t.P[a]);
      got += Math.abs(k) / 2;
    }
    out.push(t);
  }
  if (Math.abs(want - got) > .5 + want * .002 && N > 9 && depth < 4) {
    const M = (N - 1) / 2 + 1, H = M - 1;
    for (let q = 0; q < 4; q++) {
      const oi = q & 1 ? H : 0, oj = q & 2 ? H : 0, G = new Float32Array(M * M);
      for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) G[j * M + i] = F[(j + oj) * N + i + oi];
      fill(G, M, x0 + oi * st, z0 + oj * st, st, tol, tri, depth + 1);
    }
    return;
  }
  for (const t of out) tri(t.P, t.T);
}
