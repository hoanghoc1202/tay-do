// Streets, pavements, medians, river banks, bridges and road paint for one map tile.
import { contours, regions, fill } from './poly.js';
import { segDist, clamp, hash, Rng } from './util.js';
import { L } from './layers.js';
import { F, G } from './mesh.js';
import { style, flatMed } from './streets.js';
import { PAVES, gutters } from './kerbside.js';
const BIG = 60, WHITE = [255, 255, 255];
export const isA = e => e.cls <= 6, isC = e => e.cls === 7 || e.cls === 8, isP = e => e.cls >= 9;
const low = (e, k) => !e.h || Math.min(e.h[k - 1], e.h[k]) < .25;

export function fields(city, t, N, st) {
  const tx = t % city.NX,
    tz = (t / city.NX) | 0,
    x0 = city.X0 + tx * city.T,
    z0 = city.Z0 + tz * city.T,
    NN = N * N,
    mk = () => new Float32Array(NN).fill(BIG);
  const Ra = mk(),
    Rc = mk(),
    Rp = mk(),
    W = mk(),
    Dx = new Float32Array(NN),
    Dz = new Float32Array(NN),
    tmp = mk(),
    tx_ = new Float32Array(NN),
    tz_ = new Float32Array(NN);
  const E = (city.tE[t] || []).filter(e => !e.custom);
  const by = new Map();
  for (const e of E) {
    const k = (isA(e) ? 0 : isC(e) ? 1 : 2) + '_' + e.strand;
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(e);
  }
  for (const [key, es] of by) {
    const kind = +key[0], R = kind === 0 ? Ra : kind === 1 ? Rc : Rp, ext = kind === 0 ? 8.5 : 3.5;
    let i0 = N, i1 = -1, j0 = N, j1 = -1, hwm = 0;
    for (const e of es) {
      hwm = Math.max(hwm, e.hw);
      const m = e.hw + ext;
      for (let k = 1; k < e.n; k++) {
        if (!low(e, k)) continue;
        const ax = e.x[k - 1], az = e.z[k - 1], bx = e.x[k], bz = e.z[k];
        const a = Math.max(0, Math.ceil((Math.min(ax, bx) - m - x0) / st)),
          b = Math.min(N - 1, Math.floor((Math.max(ax, bx) + m - x0) / st)),
          c = Math.max(0, Math.ceil((Math.min(az, bz) - m - z0) / st)),
          d = Math.min(N - 1, Math.floor((Math.max(az, bz) + m - z0) / st));
        if (a > b || c > d) continue;
        if (a < i0) i0 = a;
        if (b > i1) i1 = b;
        if (c < j0) j0 = c;
        if (d > j1) j1 = d;
        const dx = bx - ax,
          dz = bz - az,
          len = Math.sqrt(dx * dx + dz * dz) || 1e-6,
          ux = dx / len,
          uz = dz / len,
          fa = k === 1 && e.capA === 1,
          fb = k === e.n - 1 && e.capB === 1,
          hw = e.hw;
        for (let j = c; j <= d; j++) {
          const pz = z0 + j * st - az;
          for (let i = a; i <= b; i++) {
            const px = x0 + i * st - ax, s = px * ux + pz * uz, q = Math.abs(px * uz - pz * ux);
            let v;
            if (s < 0) {
              if (fa) {
                const u = q - hw, w = -s;
                v = u > 0 && w > 0 ? Math.sqrt(u * u + w * w) : Math.max(u, w);
              } else v = Math.sqrt(s * s + q * q) - hw;
            } else if (s > len) {
              const o = s - len;
              if (fb) {
                const u = q - hw;
                v = u > 0 ? Math.sqrt(u * u + o * o) : Math.max(u, o);
              } else v = Math.sqrt(o * o + q * q) - hw;
            } else v = q - hw;
            const n = j * N + i;
            if (v < tmp[n]) {
              tmp[n] = v;
              tx_[n] = ux;
              tz_[n] = uz;
            }
          }
        }
      }
    }
    if (i1 < 0) continue;
    const K = kind === 0 ? Math.min(7.5, hwm * 1.7) : 2.2;
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const n = j * N + i, v = tmp[n];
        if (v >= BIG) continue;
        const r = R[n];
        if (r >= BIG) {
          R[n] = v;
          if (kind === 0) {
            Dx[n] = tx_[n];
            Dz[n] = tz_[n];
          }
        } else {
          const k = kind === 0 ? K * Math.abs(Dx[n] * tz_[n] - Dz[n] * tx_[n]) : K * .6,
            h = k > .01 ? Math.max(k - Math.abs(r - v), 0) / k : 0;
          if (v < r && kind === 0) {
            Dx[n] = tx_[n];
            Dz[n] = tz_[n];
          }
          R[n] = Math.min(r, v) - h * h * k * .25;
        }
        tmp[n] = BIG;
      }
  }
  // water: distance to banks, negative in the water
  const dist = tmp, ins = new Uint8Array(NN), Wp = city.tW[t];
  let any = false;
  const splat = (ax, az, bx, bz, m, off) => {
    const a = Math.max(0, Math.ceil((Math.min(ax, bx) - m - x0) / st)),
      b = Math.min(N - 1, Math.floor((Math.max(ax, bx) + m - x0) / st)),
      c = Math.max(0, Math.ceil((Math.min(az, bz) - m - z0) / st)),
      d = Math.min(N - 1, Math.floor((Math.max(az, bz) + m - z0) / st));
    for (let j = c; j <= d; j++)
      for (let i = a; i <= b; i++) {
        const v = segDist(x0 + i * st, z0 + j * st, ax, az, bx, bz) - off, n = j * N + i;
        if (v < dist[n]) dist[n] = v;
      }
  };
  if (Wp)
    for (const w of Wp) {
      const xs = [];
      for (let j = 0; j < N; j++) {
        const z = z0 + j * st + 1e-4;
        xs.length = 0;
        for (const r of w.rings)
          for (let i = 0, n = r.length, q = n - 2; i < n; q = i, i += 2) {
            const a = r[q + 1], b = r[i + 1];
            if ((a > z) !== (b > z)) xs.push(r[q] + (r[i] - r[q]) * (z - a) / (b - a));
          }
        if (!xs.length) continue;
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          const a = Math.max(0, Math.ceil((xs[k] - x0) / st)), b = Math.min(N - 1, Math.floor((xs[k + 1] - x0) / st));
          for (let i = a; i <= b; i++) {
            ins[j * N + i] = 1;
            any = true;
          }
        }
      }
      for (const r of w.rings)
        for (let i = 0, n = r.length, q = n - 2; i < n; q = i, i += 2)
          splat(r[q], r[q + 1], r[i], r[i + 1], 9, 0);
    }
  for (let n = 0; n < NN; n++) {
    const d = dist[n];
    if (d < BIG || ins[n]) {
      W[n] = ins[n] ? -Math.max(d, .04) : Math.max(d, .04);
      any = true;
    }
    dist[n] = BIG;
  }
  if (city.tC[t]) {
    for (const c of city.tC[t])
      for (let k = 2; k < c.p.length; k += 2)
        splat(c.p[k - 2], c.p[k - 1], c.p[k], c.p[k + 1], c.hw + 6, c.hw);
    for (let n = 0; n < NN; n++) {
      if (dist[n] < W[n]) W[n] = dist[n];
      dist[n] = BIG;
    }
    any = true;
  }
  const pl = city.places;
  if (pl) {
    const b = pl.bb,
      X = N * st,
      hit = !(x0 > b[2] || x0 + X < b[0] || z0 > b[3] || z0 + X < b[1]),
      hit2 = !(x0 > 0 || x0 + X < -134 || z0 > 164 || z0 + X < 112);
    if (hit || hit2)
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const n = j * N + i, x = x0 + i * st, z = z0 + j * st, r = pl.paved(x, z);
          if (r < Rp[n]) Rp[n] = r;
          const w = hit && pl.quayW(x, z);
          if (w) {
            W[n] = clamp(W[n], -10, 10) * (1 - w[1]) + w[0] * w[1];
            any = true;
          }
        }
  }
  if (pl?.extra) {
    const X = N * st;
    for (const q of pl.extra)
      if (x0 < q.bb[2] && x0 + X > q.bb[0] && z0 < q.bb[3] && z0 + X > q.bb[1]) {
        for (let j = 0; j < N; j++)
          for (let i = 0; i < N; i++) {
            const n = j * N + i, r = pl.pave2(x0 + i * st, z0 + j * st);
            if (r < Rp[n]) Rp[n] = r;
          }
        break;
      }
  }
  // Four separately mapped carriageways otherwise leave a small false grass
  // island at the middle of this photographed, open T-junction.
  const opening = city.h.caiRang?.bank?.junctionOpening;
  if (opening) {
    const [x, z] = opening.at, r = opening.radius;
    const a = Math.max(0, Math.ceil((x - r - x0) / st)), b = Math.min(N - 1, Math.floor((x + r - x0) / st));
    const c = Math.max(0, Math.ceil((z - r - z0) / st)), d = Math.min(N - 1, Math.floor((z + r - z0) / st));
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) {
      const n = j * N + i;
      Ra[n] = Math.min(Ra[n], Math.hypot(x0 + i * st - x, z0 + j * st - z) - r);
    }
  }
  const S = new Float32Array(NN);
  for (let n = 0; n < NN; n++) {
    const r = Math.min(Ra[n], Rc[n], Rp[n]);
    S[n] = r;
    if (any && r < BIG) W[n] = Math.max(W[n], 1.1 - r);
  }
  return { x0, z0, N, st, Ra, Rc, Rp, W, S, E, any };
}
export const at = (f, A, x, z) => {
  const u = clamp((x - f.x0) / f.st, 0, f.N - 1.001),
    v = clamp((z - f.z0) / f.st, 0, f.N - 1.001),
    i = u | 0,
    j = v | 0,
    a = u - i,
    b = v - j,
    n = j * f.N + i;
  return (A[n] * (1 - a) + A[n + 1] * a) * (1 - b) + (A[n + f.N] * (1 - a) + A[n + f.N + 1] * a) * b;
};

export function nearRoad(f, x, z, max = 40, ok) { // closest ground road: [gap to kerb, edge, side(+1 right), s, ux, uz]
  let m = max, r = null;
  for (const e of f.E) {
    if (e.cls > 8 || (ok && !ok(e))) continue;
    for (let k = 1; k < e.n; k++) {
      const ax = e.x[k - 1], az = e.z[k - 1], dx = e.x[k] - ax, dz = e.z[k] - az, l2 = dx * dx + dz * dz || 1e-9;
      let t = ((x - ax) * dx + (z - az) * dz) / l2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = x - ax - dx * t, qz = z - az - dz * t, d = Math.sqrt(qx * qx + qz * qz) - e.hw;
      if (d < m) {
        m = d;
        const l = Math.sqrt(l2);
        r = [d, e, dx * (z - az) - dz * (x - ax) > 0 ? 1 : -1, e.s[k - 1] + t * l, dx / l, dz / l];
      }
    }
  }
  return r;
}
const flat = (m, f, field, y, uvk, tol) => fill(field, f.N, f.x0, f.z0, f.st, tol, (P, T) => {
  const n = P.length / 2, ix = new Int32Array(n);
  for (let i = 0; i < n; i++)
    ix[i] = m.v(P[i * 2], y, P[i * 2 + 1], 0, 1, 0, (P[i * 2] - m.cx) * uvk, (P[i * 2 + 1] - m.cz) * uvk);
  for (let i = 0; i < T.length; i += 3) m.tri(ix[T[i]], ix[T[i + 2]], ix[T[i + 1]]);
});
const ringOf = (C, closed) => closed ? C : C;

export function ground(city, f, m, land, lod) {
  const NN = f.N * f.N, tol = lod ? .35 : .045, U = lod ? .125 : .25, field = new Float32Array(NN);
  m.g = G.DETAIL;
  m.sd = 0;
  // asphalt, lanes, park paths: each region is what the wider street classes leave over
  m.mat(L.ASPHALT, [226, 226, 230], F.ROAD | F.WET);
  flat(m, f, f.Ra, 0, .25, tol);
  let has = false;
  for (let n = 0; n < NN; n++) {
    field[n] = Math.max(f.Rc[n], -f.Ra[n]);
    if (f.Rc[n] < 0) has = true;
  }
  if (has) {
    m.mat(L.CONCRETE, [214, 210, 200], F.ROAD | F.WET);
    flat(m, f, field, 0, .25, tol);
  }
  has = false;
  for (let n = 0; n < NN; n++) {
    field[n] = Math.max(f.Rp[n], -Math.min(f.Ra[n], f.Rc[n]));
    if (f.Rp[n] < 0) has = true;
  }
  if (has) {
    m.mat(L.PLAZA, [232, 218, 200], F.WET);
    flat(m, f, field, .02, .25, tol);
  }
  // everything else that is not water
  land.g = G.DETAIL;
  land.mat(L.GRASS, WHITE, 0);
  for (let n = 0; n < NN; n++) field[n] = -Math.min(f.S[n], f.W[n]);
  flat(land, f, field, 0, .25, tol);
  if (f.any) bank(city, f, m, lod);
}
// river edge: stone embankment in town, sloping mud bank in the country
function bank(city, f, m, lod) {
  const C = contours(f.W, f.N, f.x0, f.z0, f.st, lod ? .5 : .12);
  m.g = G.DETAIL;
  const go = (p, closed) => {
    const n = p.length / 2, Q = [];
    for (let i = 0; i < n; i++) {
      const a = closed ? (i + n - 1) % n : Math.max(0, i - 1), b = closed ? (i + 1) % n : Math.min(n - 1, i + 1);
      let dx = p[b * 2] - p[a * 2], dz = p[b * 2 + 1] - p[a * 2 + 1];
      const l = Math.hypot(dx, dz) || 1;
      Q.push([p[i * 2], p[i * 2 + 1], -dz / l, dx / l]);
    }
    if (closed) Q.push(Q[0]);
    let L0 = 0; // left of travel is water
    for (let i = 1; i < Q.length; i++) {
      const a = Q[i - 1], b = Q[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 1e-4) continue;
      const town = city.landAt(a[0] - a[2] * 6, a[1] - a[3] * 6),
        hard = town === 1 || town === 2 || town === 6 || town === 5;
      const u0 = L0 / 3, u1 = (L0 + l) / 3;
      L0 += l;
      if (hard) {
        m.mat(L.RUBBLE, [206, 200, 190], F.WET);
        m.quad(a[0] + a[2] * .5, -4, a[1] + a[3] * .5, b[0] + b[2] * .5, -4, b[1] + b[3] * .5, b[0], .02, b[1], a[0], .02, a[1], u0, 0, u1, 1.33, 90, 230);
      }
      else {
        m.mat(L.DIRT, [146, 142, 130], F.WET);
        m.quad(a[0] + a[2] * 5, -3.4, a[1] + a[3] * 5, b[0] + b[2] * 5, -3.4, b[1] + b[3] * 5, b[0], .02, b[1], a[0], .02, a[1], u0, 0, u1, 2, 110, 240);
      }
    }
  };
  for (const o of C.opens) go(o, false);
  for (const o of C.loops) go(o, true);
}
// raised pavements and medians that hug the kerb line
export function kerbs(city, f, m) {
  const A = new Float32Array(f.N * f.N);
  for (let n = 0; n < A.length; n++) A[n] = Math.min(f.Ra[n], f.Rc[n]);
  const C = contours(A, f.N, f.x0, f.z0, f.st, .05), strips = [];
  const H = .15;
  const go = (p, closed) => {
    let P = [];
    const n = p.length / 2;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = i,
        b = (i + 1) % n,
        l = Math.hypot(p[b * 2] - p[a * 2], p[b * 2 + 1] - p[a * 2 + 1]),
        k = Math.max(1, Math.ceil(l / 5));
      for (let q = 0; q < k; q++)
        P.push([p[a * 2] + (p[b * 2] - p[a * 2]) * q / k, p[a * 2 + 1] + (p[b * 2 + 1] - p[a * 2 + 1]) * q / k]);
    }
    if (!closed) P.push([p[n * 2 - 2], p[n * 2 - 1]]);
    const M = P.length;
    if (M < 2) return;
    let L0 = 0;
    const V = P.map((q, i) => {
      const a = P[closed ? (i + M - 1) % M : Math.max(0, i - 1)], b = P[closed ? (i + 1) % M : Math.min(M - 1, i + 1)];
      let ux = q[0] - a[0], uz = q[1] - a[1], vx = b[0] - q[0], vz = b[1] - q[1];
      const l1 = Math.hypot(ux, uz), l2 = Math.hypot(vx, vz);
      if (l1 > 1e-6) {
        ux /= l1;
        uz /= l1;
      } else {
        ux = vx / l2;
        uz = vz / l2;
      }
      if (l2 > 1e-6) {
        vx /= l2;
        vz /= l2;
      } else {
        vx = ux;
        vz = uz;
      }
      let nx = uz + vz, nz = -(ux + vx);
      const l = Math.hypot(nx, nz) || 1;
      nx /= l;
      nz /= l;
      const k = Math.min(1.35, 1 / Math.max(.3, nx * uz - nz * ux)); // right of travel is land
      const r = nearRoad(f, q[0], q[1], 12, e => !isP(e));
      let w = 0, md = 0, e = null;
      if (r) {
        e = r[1];
        if (r[2] > 0) w = e.swR;
        else if (e.med > 0) {
          w = Math.min(e.med / 2 + .12, 9);
          md = 1;
          if (flatMed(style(city, e)) && e.med <= 1.7) md = 2;
        } else w = e.swL;
      }
      return { x: q[0], z: q[1], nx: nx * k, nz: nz * k, w, md, e, end: r ? Math.min(r[3], e.L - r[3]) : 99 };
    });
    for (let it = 0; it < 2; it++) {
      const s = it ? -1 : 1;
      for (let q = 0; q < M * (closed ? 2 : 1); q++) {
        const i = ((it ? M - 1 - q : q) % M + M) % M, j = closed ? (i - s + M) % M : i - s;
        if (j < 0 || j >= M) continue;
        const d = Math.hypot(V[i].x - V[j].x, V[i].z - V[j].z);
        V[i].w = Math.min(V[i].w, V[j].w + d * 1.1);
      }
    }
    for (let i = 0; i < (closed ? M : M - 1); i++) {
      const a = V[i], b = V[(i + 1) % M], l = Math.hypot(b.x - a.x, b.z - a.z);
      if (a.w < .12 && b.w < .12) {
        L0 += l;
        continue;
      }
      const wa = Math.max(.02, a.w),
        wb = Math.max(.02, b.w),
        u0 = L0 / 2,
        u1 = (L0 + l) / 2,
        ca = Math.min(.24, wa),
        cb = Math.min(.24, wb),
        pt = (v, d) => [v.x + v.nx * d, v.z + v.nz * d];
      const [ax, az] = pt(a, 0),
        [bx, bz] = pt(b, 0),
        [cx, cz] = pt(b, cb),
        [dx, dz] = pt(a, ca),
        [ex, ez] = pt(b, wb),
        [gx, gz] = pt(a, wa);
      const fm = a.md === 2 || b.md === 2,
        ha = fm ? .006 : a.w > .1 ? H : .01,
        hb = fm ? .006 : b.w > .1 ? H : .01,
        md = a.md && b.md;
      L0 += l;
      if (fm) {
        m.g = G.DETAIL;
        m.mat(L.ASPHALT, [226, 226, 230], F.ROAD | F.WET);
        m.quad(ax, ha, az, bx, hb, bz, ex, hb, ez, gx, ha, gz, a.x / 4, a.z / 4, a.x / 4 + wa / 4, a.z / 4 + l / 4);
        continue;
      }
      const Z = a.e ? style(city, a.e) : null,
        rw = md && Z && (Z.rw === 2 || Z.rw === 1 && Math.min(a.end, b.end) < 9),
        pv = PAVES[Z?.pv] || PAVES.beige;
      m.g = G.DETAIL;
      if (rw) {
        const n = Math.max(1, Math.round(l / .9)), mx = (p, q, t) => p + (q - p) * t;
        for (let i = 0; i < n; i++) {
          const s = i / n, t = (i + 1) / n;
          m.mat(L.WHITE, (Math.round(L0 / .9) + i) & 1 ? [206, 44, 36] : [238, 238, 232], F.WET);
          m.quad(mx(ax, bx, s), 0, mx(az, bz, s), mx(ax, bx, t), 0, mx(az, bz, t), mx(ax, bx, t), hb, mx(az, bz, t), mx(ax, bx, s), ha, mx(az, bz, s), 0, 0, 1, 1, 180, 240);
          m.quad(mx(ax, bx, s), ha, mx(az, bz, s), mx(ax, bx, t), hb, mx(az, bz, t), mx(cx, dx, 1 - t), hb, mx(cz, dz, 1 - t), mx(cx, dx, 1 - s), ha, mx(cz, dz, 1 - s), 0, 0, 1, 1);
        }
      } else {
        m.mat(md && Z?.wk ? L.WHITE : L.CONCRETE, md ? [236, 234, 226] : [206, 202, 194], F.WET);
        m.quad(ax, 0, az, bx, 0, bz, bx, hb, bz, ax, ha, az, u0, 0, u1, .08, 150, 235);
        m.quad(ax, ha, az, bx, hb, bz, cx, hb, cz, dx, ha, dz, u0, 0, u1, .1);
      }
      if (md) {
        m.mat(a.e?.med <= 1.7 ? L.CONCRETE : Z && (Z.med === 'hedge' || Z.med === 'low' || Z.med === 'phuong') ? L.DIRT : L.GRASS, [206, 204, 194], 0);
        m.quad(dx, ha, dz, cx, hb, cz, ex, hb, ez, gx, ha, gz, u0, 0, u1, wa / 2);
      } else {
        m.mat(L[pv[0]], pv[1], F.WET);
        m.quad(dx, ha, dz, cx, hb, cz, ex, hb, ez, gx, ha, gz, u0, ca / 2, u1, wa / 2);
        m.mat(L.CEMENT, [180, 176, 168], 0);
        m.quad(ex, 0, ez, gx, 0, gz, gx, ha, gz, ex, hb, ez, 0, 0, l, .1, 160, 210);
      }
      if (l > .05) strips.push({ a, b, l, md, e: a.e });
    }
  };
  for (const o of C.opens) go(o, false);
  for (const o of C.loops) go(o, true);
  return strips;
}
export function pointAt(e, s) {
  let k = 1;
  while (k < e.n - 1 && e.s[k] < s) k++;
  const a = e.s[k - 1],
    b = e.s[k],
    t = b > a ? clamp((s - a) / (b - a), 0, 1) : 0,
    dx = e.x[k] - e.x[k - 1],
    dz = e.z[k] - e.z[k - 1],
    l = Math.hypot(dx, dz) || 1;
  return {
    x: e.x[k - 1] + dx * t,
    z: e.z[k - 1] + dz * t,
    ux: dx / l,
    uz: dz / l,
    y: e.h ? e.h[k - 1] + (e.h[k] - e.h[k - 1]) * t : 0
  };
}
export const clear = (city, e, n) => {
  let r = 0, big = 0;
  for (const o of city.node[n])
    if (o !== e && o.strand !== e.strand && o.cls <= 6 && !o.custom) {
      r = Math.max(r, o.hw);
      if (o.hw > 2.9) big++;
    }
  return [r ? r + 3.2 : 0, big];
};
export function paint(city, t, f, m) {
  m.g = G.DECAL;
  const here = (x, z) => city.tileOf(x, z) === t;
  const bar = (e, s0, s1, off, w, col, y = .015) => {
    const a = pointAt(e, s0), b = pointAt(e, s1);
    if (!here((a.x + b.x) / 2, (a.z + b.z) / 2)) return;
    m.mat(L.WHITE, col, F.ROAD | F.WET);
    const nx = -a.uz, nz = a.ux, mx = -b.uz, mz = b.ux, p = off - w / 2, q = off + w / 2;
    m.quad(a.x + nx * p, a.y + y, a.z + nz * p, a.x + nx * q, a.y + y, a.z + nz * q, b.x + mx * q, b.y + y, b.z + mz * q, b.x + mx * p, b.y + y, b.z + mz * p, 0, 0, w, s1 - s0);
  };
  // manholes, kerb drains and mended tarmac
  for (const e of f.E) {
    if (e.cls > 6 || e.h || e.hw < 2) continue;
    const R = new Rng(e.i * 13 + 5), y = .011;
    for (let q = R.r(4, 14); q < e.L - 4; q += R.r(9, 24)) {
      const a = pointAt(e, q),
        o = R.r(-.7, .7) * e.hw,
        nx = -a.uz,
        nz = a.ux,
        x = a.x + nx * o,
        z = a.z + nz * o,
        k = R.n();
      if (!here(x, z)) continue;
      if (k < .34) {
        m.mat(L.WHITE, [92, 92, 96], F.ROAD | F.WET);
        const ring = (r0, r1, c) => {
          m.r = m.gr = m.b = c;
          let a = -1, b = -1;
          for (let i = 0; i <= 20; i++) {
            const g = i / 20 * 6.2832,
              C = Math.cos(g),
              S = Math.sin(g),
              p = m.v(x + C * r0, y, z + S * r0, 0, 1, 0, 0, 0),
              q = m.v(x + C * r1, y, z + S * r1, 0, 1, 0, 0, 0);
            if (i) {
              m.tri(a, p, b);
              m.tri(b, p, q);
            }
            a = p;
            b = q;
          }
        };
        ring(.36, .42, 58);
        ring(.24, .36, 104);
        ring(.2, .24, 70);
        ring(0, .2, 104);
      } else if (k < .6) {
        const w = R.r(.5, 1.5), c = R.pick([[166, 166, 172], [196, 196, 200], [150, 150, 154]]);
        m.mat(L.ASPHALT, c, F.ROAD | F.WET);
        const l = R.r(1.2, 6),
          p = R.r(-.15, .15),
          g = (u, v) => [x + nx * u + a.ux * (v + p * u), .009, z + nz * u + a.uz * (v + p * u)];
        if (here(x + a.ux * l, z + a.uz * l))
          m.quad(...g(-w / 2, 0), ...g(w / 2, 0), ...g(w / 2, l), ...g(-w / 2, l), 0, 0, w / 4, l / 4);
      } else if (k < .8) {
        const s = R.chance(.5) ? 1 : -1,
          g = (u, v) => [a.x + nx * u * s + a.ux * v, y, a.z + nz * u * s + a.uz * v],
          w = e.hw - .06;
        const G2 = (u0, u1, v0, v1, c, up = 0) => {
          const g = (u, v) => [a.x + nx * u * s + a.ux * v, y + up, a.z + nz * u * s + a.uz * v];
          m.mat(L.WHITE, c, F.ROAD | F.WET);
          s > 0 ? m.quad(...g(u0, v0), ...g(u1, v0), ...g(u1, v1), ...g(u0, v1)) : m.quad(...g(u1, v0), ...g(u0, v0), ...g(u0, v1), ...g(u1, v1));
        };
        G2(w - .42, w, 0, .8, [96, 96, 98]);
        for (let i = 0; i < 6; i++) G2(w - .37, w - .05, .07 + i * .12, .13 + i * .12, [24, 24, 26], .006);
      }
    }
  }
  const Wt = [232, 232, 226], Ye = [236, 186, 66];
  for (const e of f.E) {
    if (e.cls > 6 || e.hw < 2.9 || e.link && e.L < 20) continue;
    const [ca, ba] = clear(city, e, e.a), [cb, bb] = clear(city, e, e.b), s0 = ca, s1 = e.L - cb;
    if (s1 - s0 < 7) continue;
    const zA = ba && e.cls <= 4 && e.dens > .4 && s1 - s0 > 22,
      zB = bb && e.cls <= 4 && e.dens > .4 && s1 - s0 > 22,
      a0 = s0 + (zA ? 5.2 : 0),
      a1 = s1 - (zB ? 5.2 : 0),
      Z = style(city, e);
    gutters(city, t, e, Z, m, bar, s0, s1);
    const dash = (off, on, gap, w, col) => {
      for (let s = a0; s < a1 - .5; s += on + gap) bar(e, s, Math.min(a1, s + on), off, w, col);
    },
      solid = (off, w, col) => {
        for (let s = a0; s < a1; s += 9) bar(e, s, Math.min(a1, s + 9), off, w, col);
      };
    if (e.ow) {
      const n = Math.max(1, Math.min(4, Math.round(e.hw * 2 / 3.6)));
      for (let k = 1; k < n; k++) dash(-e.hw + e.hw * 2 * k / n, 2.4, 3.8, .14, Wt);
    }
    else {
      const c = Z.ln === 'no' && e.cls <= 5 ? 'yd' : Z.ln;
      if (c === 'yy') {
        solid(-.13, .12, Ye);
        solid(.13, .12, Ye);
      } else if (c !== 'no') dash(0, 1.9, 3.6, .15, c === 'wd' ? Wt : Ye);
      if (e.hw > 5.2 || Z.l4) {
        dash(-e.hw / 2 - .3, 2.2, 4.2, .13, Wt);
        dash(e.hw / 2 + .3, 2.2, 4.2, .13, Wt);
      }
    }
    if (Z.ed && e.hw > 2.9 && !e.link) {
      if (e.swL > 1.2) solid(-e.hw + .5, .1, Wt);
      solid(e.hw - .5, .1, Wt);
      if (e.med > 1.7) solid(-e.hw + .3, .12, Wt);
    }
    if (e.med > .3 && e.med <= 1.7 && Z.med === 'paint') solid(-e.hw - e.med / 2 + .13, .12, Ye);
    for (const [on, s, d] of [[zA, s0 + .4, 1], [zB, s1 - .4, -1]])
      if (on) {
        const k = Math.floor((e.hw * 2 - .5) / .95);
        for (let i = 0; i < k; i++)
          bar(e, d > 0 ? s : s - 3, d > 0 ? s + 3 : s, -e.hw + .5 + (i + .5) * (e.hw * 2 - 1) / k, .46, Wt);
        const ar = (off, q0, dr) => {
          const p = pointAt(e, q0), x2 = -p.uz, z2 = p.ux;
          if (!here(p.x, p.z)) return;
          bar(e, Math.min(q0, q0 - dr * 2.2), Math.max(q0, q0 - dr * 2.2), off, .16, Wt);
          m.mat(L.WHITE, Wt, F.ROAD | F.WET);
          const g = (o, l) => m.v(p.x + x2 * o + p.ux * l * dr, p.y + .016, p.z + z2 * o + p.uz * l * dr, 0, 1, 0, 0, 0),
            A = g(off - .42, 0),
            B = g(off + .42, 0),
            T = g(off, 1.25);
          dr > 0 ? m.tri(A, B, T) : m.tri(B, A, T);
        };
        if (e.hw > 3.4)
          for (const o of e.ow ? [-.5, .5] : e.hw > 5.2 ? [.25, .75] : [.5]) {
            if (e.ow && d > 0) continue;
            ar(e.ow ? o * e.hw : -d * o * e.hw, s + d * 9.5, -d);
          }
        const q = s + d * 4.1, h = e.ow ? [-e.hw + .3, e.hw - .3] : d > 0 ? [-e.hw + .3, -.2] : [.2, e.hw - .3];
        const c = (h[0] + h[1]) / 2;
        bar(e, q - .16, q + .16, c, h[1] - h[0], Wt);
      }
  }
}
// raised roads: ramps with retaining walls, decks, rails, piers
export function bridges(city, t, f, m, lod, lamps) {
  const here = (x, z) => city.tileOf(x, z) === t;
  for (const e of f.E) {
    if (!e.h) continue;
    const wide = e.cls <= 4, sw = wide ? 1.3 : .25, HW = e.hw + sw, big = e.L > 1500, N = e.n, P = [];
    let sinceP = 9;
    for (let i = 0; i < N; i++) {
      const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1);
      const dx = e.x[b] - e.x[a], dz = e.z[b] - e.z[a], l = Math.hypot(dx, dz) || 1;
      P.push({ x: e.x[i], z: e.z[i], y: e.h[i], nx: dz / l, nz: -dx / l, s: e.s[i] });
    }
    for (let i = 1; i < N; i++) {
      const a = P[i - 1], b = P[i];
      if (Math.max(a.y, b.y) < .03) continue;
      if (!here((a.x + b.x) / 2, (a.z + b.z) / 2)) {
        sinceP += b.s - a.s;
        continue;
      }
      const u0 = a.s / 4,
        u1 = b.s / 4,
        pt = (p, o, y) => [p.x + p.nx * o, p.y + y, p.z + p.nz * o],
        Q = (p, q, r, s, ...k) => m.quad(...p, ...q, ...r, ...s, ...k);
      const up = e.br;
      m.g = G.SOLID;
      m.mat(e.cls <= 6 ? L.ASPHALT : L.CONCRETE, e.cls <= 6 ? [226, 226, 230] : [214, 210, 200], F.ROAD | F.WET);
      Q(pt(a, e.hw, .012), pt(a, -e.hw, .012), pt(b, -e.hw, .012), pt(b, e.hw, .012), 0, u0, e.hw / 2, u1);
      for (const s of [1, -1]) {
        const o = s > 0;
        const S = (p1, p2, y1, y2, ...k) => o ? Q(pt(b, p1 * s, y1), pt(a, p1 * s, y1), pt(a, p2 * s, y2), pt(b, p2 * s, y2), ...k) : Q(pt(a, p1 * s, y1), pt(b, p1 * s, y1), pt(b, p2 * s, y2), pt(a, p2 * s, y2), ...k);
        m.g = G.SOLID;
        m.mat(L.CONCRETE, [222, 218, 208], F.WET);
        const T = (p1, p2, y) => o ? Q(pt(a, p2 * s, y), pt(a, p1 * s, y), pt(b, p1 * s, y), pt(b, p2 * s, y), 0, u0, .3, u1) : Q(pt(a, p1 * s, y), pt(a, p2 * s, y), pt(b, p2 * s, y), pt(b, p1 * s, y), 0, u0, .3, u1);
        T(e.hw, HW, .2); // walkway
        const face = (off, y1, y2, dir) => {
          const F1 = (o ? dir > 0 : dir < 0);
          F1 ? Q(pt(b, off * s, y1), pt(a, off * s, y1), pt(a, off * s, y2), pt(b, off * s, y2), u0, 0, u1, (y2 - y1) / 4, 210, 255) : Q(pt(a, off * s, y1), pt(b, off * s, y1), pt(b, off * s, y2), pt(a, off * s, y2), u0, 0, u1, (y2 - y1) / 4, 210, 255);
        };
        face(e.hw, .01, .2, -1);
        m.mat(L.CEMENT, [214, 208, 196], 0);
        if (up) face(HW, -.95, .2, 1);
        else {
          const g = p => [p.x + p.nx * HW * s, -.3, p.z + p.nz * HW * s];
          m.mat(L.CEMENT, [205, 200, 190], 0);
          o ? Q(g(b), g(a), pt(a, HW * s, .2), pt(b, HW * s, .2), u0, 0, u1, 1, 150, 250) : Q(g(a), g(b), pt(b, HW * s, .2), pt(a, HW * s, .2), u0, 0, u1, 1, 150, 250);
        }
        if (Math.max(a.y, b.y) > .5) {
          m.mat(L.CEMENT, wide ? [238, 234, 226] : [210, 206, 198], 0);
          const k = wide ? .5 : .12;
          face(HW - .22, .2, .2 + k, -1);
          face(HW, .2, .2 + k, 1);
          T(HW - .22, HW, .2 + k);
          if (!lod) {
            m.g = G.CUT;
            m.mat(L.RAILC, wide ? [120, 150, 170] : [150, 160, 160], 0);
            const n = (b.s - a.s) / 1.6, h = wide ? .62 : .85, r = HW - .1;
            Q(pt(a, r * s, .2 + k), pt(b, r * s, .2 + k), pt(b, r * s, .2 + k + h), pt(a, r * s, .2 + k + h), 0, 0, n, 1);
            Q(pt(b, r * s, .2 + k), pt(a, r * s, .2 + k), pt(a, r * s, .2 + k + h), pt(b, r * s, .2 + k + h), 0, 0, n, 1);
            m.g = G.SOLID;
          }
        }
      }
      if (up) {
        m.g = G.SOLID;
        m.mat(L.CEMENT, [170, 165, 156], 0);
        Q(pt(a, -HW, -.95), pt(a, HW, -.95), pt(b, HW, -.95), pt(b, -HW, -.95), 0, u0, 1, u1, 150, 150);
        sinceP += b.s - a.s;
        const y = (a.y + b.y) / 2;
        if (!big && sinceP > (e.L > 200 ? 27 : 15) && y > 1.7 && a.s > 3 && b.s < e.L - 3) {
          sinceP = 0;
          const r = nearRoad(f, b.x, b.z, 3, q => q !== e && !q.h && q.cls <= 8);
          if (!r || r[0] > .6) {
            m.mat(L.CEMENT, [208, 203, 193], 0);
            const c = [.55 * HW, -.55 * HW];
            for (const o of c)
              m.cyl(b.x + b.nx * o, -7, b.z + b.nz * o, e.hw > 4 ? .6 : .38, b.y - 1.5, e.hw > 4 ? .6 : .38, lod ? 5 : 9, false, 2, 3);
            const ux = b.nz, uz = -b.nx, w = .6;
            const K = (o, v, yy) => [b.x + b.nx * o + ux * v, b.y + yy, b.z + b.nz * o + uz * v], R = HW * .86;
            Q(K(-R, w, -1.6), K(R, w, -1.6), K(R, w, -.94), K(-R, w, -.94), 0, 0, 2, .3);
            Q(K(R, -w, -1.6), K(-R, -w, -1.6), K(-R, -w, -.94), K(R, -w, -.94), 0, 0, 2, .3);
            Q(K(-R, -w, -1.6), K(-R, w, -1.6), K(-R, w, -.94), K(-R, -w, -.94), 0, 0, .4, .3);
            Q(K(R, w, -1.6), K(R, -w, -1.6), K(R, -w, -.94), K(R, w, -.94), 0, 0, .4, .3);
            Q(K(-R, -w, -1.6), K(R, -w, -1.6), K(R, w, -1.6), K(-R, w, -1.6), 0, 0, 2, .3, 130, 130);
          }
        }
      }
    }
    if (wide && lamps)
      for (let s = 14; s < e.L - 8; s += 34) {
        const p = pointAt(e, s);
        if (!here(p.x, p.z) || p.y < .6) continue;
        lamps.push([p.x - p.uz * (HW - .1), p.y + .7, p.z + p.ux * (HW - .1), p.uz, -p.ux, 1]);
      }
  }
}
