// Motorbikes built from traced side outlines (motodata.js): every panel is a shell between a top and a bottom line with its own width.
import { L } from './layers.js';
import { F, G, Frame } from './mesh.js';
import { lerp } from './util.js';
import { TRACE } from './motodata.js';
const { sin, cos, abs, max, min, PI, sign, pow, hypot, atan2 } = Math,
  W = [255, 255, 255],
  PNT = F.ATLAS | F.SHINY,
  STEEL = [176, 180, 186],
  BLK = [31, 32, 35],
  GEO = {};
const sp = (v, p) => sign(v) * pow(abs(v), 2 / p),
  cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const nums = s => s.trim().split(/\s+/).map(v => +v.replace(',', '')),
  pts = s => s.split(';').map(v => v.trim().split(',').map(Number));
function frame(T) {
  const [a, b, c, d, wb, r] = T.cal, l = hypot(c - a, d - b), s = wb / l, co = (c - a) / l, si = (d - b) / l;
  return (x, y) => [r + ((x - a) * si - (y - b) * co) * s, ((x - a) * co + (y - b) * si) * s - wb / 2];
}
export function geo(id, lod = 0) {
  const key = id + lod;
  if (GEO[key]) return GEO[key];
  const T = TRACE[id], to = frame(T), shells = [];
  for (const l of T.S.trim().split('\n')) {
    const [h, q] = l.split('|'),
      mat = h[0],
      cx = h.includes('@') ? +h.split('@')[1] : 0,
      part = h.includes('^') ? 1 : 0,
      open = h.includes('='),
      big = mat === 'P' || mat === 'S',
      sub = lod ? 1 : big ? 3 : 2,
      nr = lod ? 8 : big ? 14 : 10;
    let R = pts(q).map(([a, b, c, d, w, p = mat === 'P' ? 2.5 : 2.7]) => [...to(a, b), ...to(c, d), w, p]);
    if (sub > 1) {
      const Q = [];
      for (let i = 0; i < R.length - 1; i++)
        for (let k = 0; k < sub; k++) {
          const t = k / sub, g = j => R[min(R.length - 1, max(0, j))];
          Q.push(R[i].map((_, c) => {
            const v = cr(g(i - 1)[c], g(i)[c], g(i + 1)[c], g(i + 2)[c], t);
            return c === 4 ? max(.004, v) : v;
          }));
        }
      Q.push(R[R.length - 1]);
      R = Q;
    }
    const low = part && R.reduce((a, q) => a + q[0], 0) / R.length < .78;
    const S = R.map(([ty, tz, by, bz, w, p]) => {
      if (low) {
        const l = hypot(ty - by, tz - bz) || 1;
        ty += (ty - by) / l * .011;
        tz += (tz - bz) / l * .011;
        p = 3.6;
      }
      if (open) {
        const n = lod ? 4 : 10, O = [];
        for (let i = 0; i <= n; i++) {
          const f = (i / n * 2 - 1) * PI / 2, x = sp(sin(f), 1.9) * w, d = 1 - pow(abs(cos(f)), 2 / 1.9);
          O.push([x, lerp(ty, by, d), lerp(tz, bz, d)]);
        }
        const e = O[n], s = O[0];
        O.push(e.slice());
        for (const t of [.5, 0, -.5]) O.push([t * w * 1.1, lerp(by, ty, .10), lerp(bz, tz, .10)]);
        O.push(s.slice());
        return O;
      }
      const O = [], my = (ty + by) / 2, mz = (tz + bz) / 2, hy = (ty - by) / 2, hz = (tz - bz) / 2;
      for (let i = 0; i < nr; i++) {
        const t = i / nr * 2 * PI, a = sp(cos(t), p), x = sp(sin(t), p);
        O.push([cx + x * w, my + hy * a, mz + hz * a]);
      }
      return O;
    });
    const ce = r => {
      const c = [0, 1, 2].map(d => r.reduce((a, p) => a + p[d], 0) / r.length);
      return r.map(() => c);
    },
      C = [ce(S[0]), ...S, ce(S[S.length - 1])];
    const B = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    for (const r of S)
      for (const p of r)
        for (let k = 0; k < 3; k++) {
          B[k * 2] = min(B[k * 2], p[k]);
          B[k * 2 + 1] = max(B[k * 2 + 1], p[k]);
        }
    const rb = C.slice(1).map((q, i) => {
      const o = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
      for (const w of [C[i], q])
        for (const p of w)
          for (let k = 0; k < 3; k++) {
            if (p[k] < o[k * 2]) o[k * 2] = p[k];
            if (p[k] > o[k * 2 + 1]) o[k * 2 + 1] = p[k];
          }
      return o;
    });
    shells.push({ rb, mat, part, open, cx, S, C, R, B, low });
  }
  // outermost point of the body seen from the side (0), from above (1) or from the front (2)
  const hit = (ax, u, v, ok) => {
    const a = ax === 0 ? 2 : ax === 1 ? 0 : 0, b = ax === 0 ? 1 : ax === 1 ? 2 : 1;
    let best = null, pt = 0, nv = null;
    for (const s of shells) {
      if (s.cx || !ok(s) || u < s.B[a * 2] || u > s.B[a * 2 + 1] || v < s.B[b * 2] || v > s.B[b * 2 + 1]) continue;
      for (let i = 1; i < s.C.length; i++) {
        const e = s.rb[i - 1];
        if (u < e[a * 2] || u > e[a * 2 + 1] || v < e[b * 2] || v > e[b * 2 + 1] || (best !== null && e[ax * 2 + 1] <= best)) continue;
        const P = s.C[i - 1], Q = s.C[i], n = P.length;
        for (let j = 0; j < n; j++) {
          const k = (j + 1) % n, u0 = P[j][a], u1 = Q[j][a], u2 = Q[k][a], u3 = P[k][a];
          if ((u < u0 && u < u1 && u < u2 && u < u3) || (u > u0 && u > u1 && u > u2 && u > u3)) continue;
          const v0 = P[j][b], v1 = Q[j][b], v2 = Q[k][b], v3 = P[k][b];
          if ((v < v0 && v < v1 && v < v2 && v < v3) || (v > v0 && v > v1 && v > v2 && v > v3)) continue;
          if (ax === 0 && P[j][0] <= 0 && Q[k][0] <= 0) continue;
          const q = [P[j], Q[j], Q[k], P[k]];
          for (const [e, f, g] of [[0, 1, 2], [0, 2, 3]]) {
            const A = q[e], B = q[f], C = q[g], d = (B[a] - A[a]) * (C[b] - A[b]) - (C[a] - A[a]) * (B[b] - A[b]);
            if (abs(d) < 1e-9) continue;
            const m = ((u - A[a]) * (C[b] - A[b]) - (C[a] - A[a]) * (v - A[b])) / d,
              o = ((B[a] - A[a]) * (v - A[b]) - (u - A[a]) * (B[b] - A[b])) / d;
            if (m < -.001 || o < -.001 || m + o > 1.002) continue;
            const r = A[ax] + m * (B[ax] - A[ax]) + o * (C[ax] - A[ax]);
            if (best === null || r > best) {
              best = r;
              pt = s.part;
              const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
                e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]],
                w = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]],
                l = (hypot(...w) || 1) * (w[ax] < 0 ? -1 : 1);
              nv = w.map(c => c / l);
            }
          }
        }
      }
    }
    return best === null ? null : [best, pt, nv];
  };
  return GEO[key] = { T, to, shells, hit };
}
export function body(id) {
  const g = geo(id),
    { T, to } = g,
    [, , , , wb, r] = T.cal,
    sc = !T.wire && !T.sport && id !== 'so' && !T.pipe,
    gp = to(...T.grip),
    sz = to(T.seat, 0)[1],
    top = (x, z, hi = 9) => g.hit(1, x, z, s => !s.part && s.B[3] < hi)?.[0];
  const hy = (top(0, sz) ?? .78) + .068,
    z2 = sz - .33,
    B = {
      R: r,
      fork: [0, r + .515, wb / 2 - .2],
      ax: [0, .895, -.446],
      fw: [0, r, wb / 2],
      rw: [0, r, -wb / 2],
      hip: [0, hy, sz],
      hip2: [0, (top(0, z2) ?? .80) + .066, z2],
      grip: [.30, gp[0], gp[1]],
      peg: [.165, .372, .09],
      peg2: [.17, .43, -.40]
    };
  if (sc) {
    const z = min(sz + .40, to(...T.fk)[1] - .28);
    B.peg = [.115, (top(.115, z, .6) ?? .30) + .095, z];
    B.peg2 = [.19, .37, -.34];
  }
  return B;
}
export function build(m, id, K, lod, { pod, tyre, fender, sheet, ink, badge }) {
  const g = geo(id, lod),
    { T, to } = g,
    B = K.B,
    n = lod ? 8 : 14,
    Pd = (S, ax) => pod(m, S, ax, n),
    dk = (c = BLK, f = 0) => m.mat(L.WHITE, c, f),
    tb = (P, r, s = 7) => m.tube(P, r, lod ? 4 : s),
    H = new Frame(m, 0, 0, 0, 1),
    tan = T.tan,
    sc = !T.pipe && !T.sport,
    any = s => !s.low;
  m.g = G.SOLID;
  m.part = 0;
  const MAT = {
    P: () => m.mat(L.WHITE, W, PNT),
    K: () => dk(),
    k: () => dk([50, 52, 57]),
    S: () => dk(tan ? [84, 55, 38] : [25, 26, 29]),
    G: () => dk([60, 62, 67]),
    M: () => dk(STEEL, F.SHINY),
    W: () => {
      m.mat(L.WHITE, [226, 232, 238], F.SIGN | F.SHINY, 55);
      m.sd = 1;
    },
    R: () => ink(m, 'R'),
    D: () => ink(m, 'D')
  };
  for (const s of g.shells) {
    MAT[s.mat]();
    m.part = s.part;
    const R = s.S,
      k = R[0].length,
      N = R.map((r, i) => r.map((p, j) => {
        const a = R[min(R.length - 1, i + 1)][j],
          b = R[max(0, i - 1)][j],
          same = q => hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 1e-6;
        let c = r[(j + 1) % k], d = r[(j + k - 1) % k];
        if (same(c)) c = p;
        if (same(d)) d = p;
        const e = [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
          f = [c[0] - d[0], c[1] - d[1], c[2] - d[2]],
          q = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
          l = hypot(...q) || 1;
        return q.map(v => v / l);
      })),
      I = R.map((r, i) => r.map((p, j) => m.v(...p, ...N[i][j], .5, .5)));
    for (let i = 1; i < R.length; i++)
      for (let j = 0; j < k; j++) {
        const q = (j + 1) % k;
        m.tri(I[i - 1][j], I[i][j], I[i][q]);
        m.tri(I[i - 1][j], I[i][q], I[i - 1][q]);
      }
    for (const e of [0, R.length - 1]) {
      const r = I[e],
        P = R[e],
        c = [0, 1, 2].map(d => P.reduce((a, p) => a + p[d], 0) / k),
        o = R[e ? e - 1 : 1],
        b = [0, 1, 2].map(d => c[d] - o.reduce((a, p) => a + p[d], 0) / k),
        l = hypot(...b) || 1,
        v = m.v(...c, b[0] / l, b[1] / l, b[2] / l, .5, .5);
      for (let j = 0; j < k; j++) e ? m.tri(v, r[(j + 1) % k], r[j]) : m.tri(v, r[j], r[(j + 1) % k]);
    }
  }
  m.sd = 0;
  m.part = 0;
  // painted lines and panels lying on the shells
  const put = (k, s, P, out) => {
    if (k === 'r') dk([176, 18, 24], F.SHINY);
    else if (k === 'T') dk([188, 160, 104], F.SHINY);
    else if (k === 'g') dk([128, 137, 148], F.SHINY);
    else if (k === 'W') {
      m.mat(L.WHITE, [226, 232, 238], F.SIGN | F.SHINY, 55);
      m.sd = 1;
    } else ink(m, k, s);
    sheet(m, P, () => out);
    m.sd = 0;
  };
  let dn = 0, fi = 0;
  const side = (k, Q, only) => {
    const off = .0025 + dn++ * .0009, S = [];
    for (let i = 0; i < Q.length - 1; i++)
      for (let t = 0; t < 5; t++) S.push(Q[i].map((v, c) => lerp(v, Q[i + 1][c], t / 5)));
    S.push(Q[Q.length - 1]);
    let pt = 0;
    const G0 = S.map(([a, b, c, d]) => [0, .25, .5, .75, 1].map(t => {
      const [y, z] = to(lerp(a, c, t), lerp(b, d, t)), h = g.hit(0, z, y, () => true);
      if (h) pt = h[1];
      return h ? [h[0] + h[2][0] * off, y + h[2][1] * off, z + h[2][2] * off] : [null, y, z];
    }));
    let last = .1;
    for (const r of G0) for (const p of r) { if (p[0] === null) p[0] = last; else last = p[0]; }
    m.part = pt;
    for (const s of [1, -1]) put(k, s, G0.map(r => r.map(([x, y, z]) => [s * x, y, z])), [s, 0, 0]);
    m.part = 0;
  };
  if (T.D)
    for (const l of T.D.trim().split('\n')) {
      const [k, q] = l.split('|');
      if (lod && !/[KDTW]/.test(k)) continue;
      side(k, pts(q));
    }
  if (T.F)
    for (const l of T.F.split(';').flatMap(l => {
      const [k, ...r] = l.trim().split(' ');
      if (k !== 'W' || lod) return [l];
      const Q = r.map(v => v.split(',').map(Number)), a = Q[0][0], b = Q[Q.length - 1][0], w = b - a;
      return ['g ' + r.join(' '), 'W ' + Q.map(([x, y0, y1]) => [x < .001 ? 0 : a + w * .08 + (x - a) * .84, y0 + (y1 - y0) * .24, y1 - (y1 - y0) * .16].join()).join(' ')];
    })) {
      const [k, ...r] = l.trim().split(' '), Q = r.map(v => v.split(',').map(Number));
      if (lod && !/[KDW]/.test(k)) continue;
      const off = .0025 + fi++ * .0012, S = [];
      for (let i = 0; i < Q.length - 1; i++) {
        const c = max(1, Math.ceil((Q[i + 1][0] - Q[i][0]) / (lod ? .06 : .018)));
        for (let t = 0; t < c; t++) S.push(Q[i].map((v, j) => lerp(v, Q[i + 1][j], t / c)));
      }
      S.push(Q[Q.length - 1]);
      const nv = max(1, Math.ceil(max(...Q.map(q => q[2] - q[1])) / (lod ? .09 : .028)));
      let pt = 0;
      const P = S.map(([x, a, b]) => Array.from({ length: nv + 1 }, (_, j) => {
        const y = lerp(a, b, j / nv);
        let u = x, h = null;
        for (let t = 0; t < 14 && !h; t++, u *= .94) h = g.hit(2, u, y, any);
        if (h) pt = h[1];
        return h ? [u / .94 + h[2][0] * off, y + h[2][1] * off, h[0] + h[2][2] * off] : [x, y, null];
      }));
      let last = null;
      for (const r of P) for (const p of r) if (p[2] !== null) {
        last = p[2];
        break;
      }
      for (const r of P) for (const p of r) { if (p[2] === null) p[2] = last ?? .4; else last = p[2]; }
      m.part = pt;
      for (const s of [1, -1]) put(k, s, P.map(r => r.map(([x, y, z]) => [s * x, y, z])), [0, 0, 1]);
      m.part = 0;
    }
  if (T.ln && !lod) {
    dk([20, 22, 24]);
    const P = pts(T.ln.trim().replace(/\s+/g, ';')), Q = [];
    for (let i = 0; i < P.length - 1; i++)
      for (let t = 0; t < 6; t++) {
        const [y, z] = to(lerp(P[i][0], P[i + 1][0], t / 6), lerp(P[i][1], P[i + 1][1], t / 6)),
          h = g.hit(0, z, y, () => true);
        if (h) Q.push([h[0], y, z]);
      }
    for (const s of [1, -1]) m.tube(Q.map(([x, y, z]) => [s * x, y, z]), .0035, 5);
  }
  if (!lod && T.nm) {
    const [x0, y0, x1, y1, h, tint] = T.nm;
    for (const s of [1, -1]) {
      badge(m, tint, s, t => {
        const u = s > 0 ? 1 - t : t;
        return j => {
          const [y, z] = to(lerp(x0, x1, u), lerp(y0, y1, u)), yy = y + j * h * .5, q = g.hit(0, z, yy, () => true);
          return [s * ((q ? q[0] : .12) + .0085), yy, z];
        };
      }, K.badge);
    }
  }
  if (T.edge) {
    dk([26, 27, 30]);
    const S = g.shells.find(s => s.open);
    for (const s of [1, -1]) tb(S.R.map(r => [s * r[4], r[2], r[3]]), .010, 6);
  }
  // engine, wheels' supports
  const R = B.R, zr = B.rw[2], zf = B.fw[2], fk = to(...T.fk);
  if (T.ev) {
    dk([86, 88, 94], F.SHINY);
    Pd([[-.06, R, zr, .10, .10, 2], [.06, R, zr, .10, .10, 2]], 'x');
    dk(STEEL, F.SHINY);
    for (const s of [1, -1])
      Pd([[s * .095, R + .02, zr - .08, .016, .025, 4], [s * .10, R + .02, zr + .12, .022, .042, 4], [s * .10, R - .01, zr + .42, .018, .026, 4]]);
  }
  else if (sc) {
    const c = T.cvt || [54, 56, 60];
    dk(c, T.cvt && c[0] > 100 ? F.SHINY : 0);
    Pd([
      [.092, R, zr - .11, .030, .045, 3],
      [.100, R, zr - .03, .044, .080, 3],
      [.104, R + .01, zr + .14, .046, .078, 3],
      [.104, R + .02, zr + .27, .046, .084, 3],
      [.095, R + .02, zr + .37, .030, .05, 3]
    ]);
    if (!lod) {
      dk([72, 74, 79]);
      Pd([[.150, R + .02, zr + .20, .006, .03, 2.2], [.152, R + .02, zr + .26, .008, .055, 2.2], [.150, R + .02, zr + .32, .006, .03, 2.2]]);
    }
    dk([66, 68, 73]);
    Pd([[-.02, R + .01, zr + .12, .06, .06, 3], [-.02, R + .03, zr + .26, .10, .085, 3], [0, R + .05, zr + .44, .08, .07, 3]]);
    if (!lod) {
      dk([96, 98, 103]);
      for (let i = 0; i < 6; i++)
        H.box(-.135, -.06, R - .05, R + .12, zr + .20 + i * .026, zr + .208 + i * .026, 'fblrtu');
    }
    if (!T.red) {
      dk(BLK);
      Pd([[.098, R + .14, zr - .06, .026, .030, 4], [.102, R + .155, zr + .12, .036, .055, 4], [.095, R + .13, zr + .26, .028, .04, 4]]);
    }
  }
  else {
    const q = T.sport ? 1.15 : 1, z0 = -.02;
    dk([104, 106, 111], F.SHINY);
    Pd([[0, R + .01, z0 - .18, .075 * q, .075 * q, 4], [0, R + .015, z0, .095 * q, .095 * q, 4], [0, R + .03, z0 + .10, .08 * q, .08 * q, 4]]);
    dk([76, 78, 83]);
    Pd([[0, R + .07, z0 + .06, .058 * q, .064 * q, 4], [0, R + .10, z0 + .25, .062 * q, .07 * q, 5]]);
    if (!lod) {
      dk([120, 123, 128]);
      for (let i = 0; i < 6; i++)
        H.box(-.068 * q, .068 * q, R + .025, R + .16, z0 + .09 + i * .024, z0 + .098 + i * .024, 'fblrtu');
    }
    dk([134, 137, 142], F.SHINY);
    Pd([[-.15, R + .005, z0 - .02, .05, .05], [-.135, R + .005, z0 - .02, .078, .078], [.135, R + .005, z0 - .02, .078, .078], [.15, R + .005, z0 - .02, .05, .05]], 'x');
    dk(T.sport ? BLK : [112, 114, 119], T.sport ? 0 : F.SHINY);
    Pd([[.088, R, zr - .06, .012, .05, 3], [.092, R, zr, .015, .062, 3], [.092, R, zr + .26, .015, .045, 4], [.092, R + .005, zr + .46, .014, .06, 4]]);
    dk(BLK);
    for (const s of [1, -1]) {
      tb([[s * .10, R + .03, zr + .46], [s * .102, R, zr]], T.sport ? .026 : .018, 6);
      tb([[s * .10, R + .30, zr + .42], [s * .115, R + .14, zr + .33], [s * .10, R + .05, zr + .44]], .013, 6);
    }
    if (!lod) {
      dk(T.sport ? [70, 72, 77] : STEEL, F.SHINY);
      tb([
        [-.05, R, z0 + .32],
        [-.10, R - .09, z0 + .16],
        [-.145, R - .085, z0 - .10],
        [-.155, to(...pts(T.S.trim().split('\n').find(l => l.includes('@-')).split('|')[1]).pop().slice(0, 2))[0], zr + .40]
      ], .016, 8);
    }
  }
  for (const s of [1, -1]) {
    if (T.sport) {
      if (s > 0) {
        dk([196, 40, 38]);
        tb([[0, R + .32, zr + .36], [0, R + .10, zr + .28]], .030, 8);
      }
    } else {
      const y1 = R + (sc ? .24 : .30), z1 = zr + (sc ? .085 : .13), x = sc ? .125 : .115;
      dk(T.red ? [204, 24, 28] : [44, 45, 49]);
      if (!lod) {
        for (let i = 0; i < 6; i++) {
          const a = lerp(.05, .62, i / 6), b = a + .055;
          tb([[s * x, lerp(y1, R, a), lerp(z1, zr, a)], [s * x, lerp(y1, R, b), lerp(z1, zr, b)]], .022, 8);
        }
        dk(T.red ? [150, 14, 18] : [70, 72, 77]);
      }
      tb([[s * x, y1, z1], [s * x, lerp(y1, R, .66), lerp(z1, zr, .66)]], .0165, 7);
      dk(STEEL, F.SHINY);
      tb([[s * x, lerp(y1, R, .60), lerp(z1, zr, .60)], [s * x, R + .01, zr]], .011, 6);
    }
  }
  dk(BLK);
  if (!lod) fender(m, R, zr, R + .022, -.7, 1.25, .046, 8);
  for (const s of [1, -1]) {
    if (!sc) {
      tb([[s * .08, B.peg[1] - .085, B.peg[2] - .02], [s * (B.peg[0] + .07), B.peg[1] - .085, B.peg[2] - .02]], .013, 6);
      tb([[s * .1, B.peg2[1] - .085, B.peg2[2]], [s * (B.peg2[0] + .05), B.peg2[1] - .085, B.peg2[2]]], .012, 5);
    } else if (!lod) {
      dk([120, 122, 127], F.SHINY);
      tb([[s * .13, B.peg2[1] - .06, B.peg2[2] + .04], [s * .185, B.peg2[1] - .07, B.peg2[2] - .02]], .012, 5);
      dk(BLK);
    }
  }
  if (T.rail) {
    dk(T.railM ? STEEL : BLK, F.SHINY);
    const P = [0, 2, 4].map(i => to(...T.rail.slice(i, i + 2)));
    for (const s of [1, -1])
      tb([[s * .055, ...P[0]], [s * .10, ...P[1]], [s * .115, ...P[2]]], .012, 7);
    tb([[-.055, ...P[0]], [.055, ...P[0]]], .012, 7);
  }
  // number plate on its arm, rear indicators
  {
    let arm = null;
    for (const s of g.shells)
      if (s.mat === 'K' && !s.part && !s.cx && s.R.length <= (lod ? 4 : 10) && s.R[s.R.length - 1][3] < zr && s.R[s.R.length - 1][2] < s.R[0][2] - .08 && (!arm || s.R[s.R.length - 1][1] < arm.R[arm.R.length - 1][1])) arm = s;
    if (arm) {
      const r = arm.R,
        at = t => {
          const i = t * (r.length - 1), a = r[Math.floor(i)], b = r[min(r.length - 1, Math.floor(i) + 1)];
          return [lerp(a[0], b[0], i % 1), lerp(a[1], b[1], i % 1)];
        },
        p = at(.36),
        q = at(.80),
        d = [q[0] - p[0], q[1] - p[1]],
        l = hypot(...d),
        u = [-d[0] / l, -d[1] / l],
        o = [u[1], -u[0]],
        c = [(p[0] + q[0]) / 2 + o[0] * .012, (p[1] + q[1]) / 2 + o[1] * .012],
        X = (x, v, e) => [x, c[0] + u[0] * v + o[0] * e, c[1] + u[1] * v + o[1] * e],
        f = o[1] < 0 ? 1 : -1;
      const pl = (x0, x1, v0, v1, e) => H.q(X(x0, v0, e * f), X(x1, v0, e * f), X(x1, v1, e * f), X(x0, v1, e * f));
      m.mat(L.WHITE, [240, 241, 238]);
      pl(.095, -.095, -.07, .07, .004);
      if (!lod) {
        m.mat(L.WHITE, [28, 30, 34]);
        for (const [a, b, v] of [
          [.075, .05, .034],
          [.04, .015, .034],
          [-.012, -.035, .034],
          [-.045, -.068, .034],
          [.078, .054, -.034],
          [.044, .02, -.034],
          [.008, -.016, -.034],
          [-.028, -.052, -.034],
          [-.062, -.08, -.034]
        ])
          pl(a, b, v - .024, v + .024, .009);
      }
      const w = at(sc ? .12 : .22);
      for (const s of [1, -1]) {
        dk(BLK);
        tb([[s * .04, w[0], w[1] + .01], [s * .115, w[0], w[1] + .01]], .008, 5);
        ink(m, 'A', s);
        Pd([[s * .125, w[0], w[1] - .022, .022, .014, 2.4], [s * .125, w[0], w[1] + .028, .026, .017, 2.4]]);
      }
      m.sd = 0;
    }
  }
  // fork, bars, mirrors, dash
  m.part = 1;
  const [gy, gz] = [B.grip[1], B.grip[2]], silver = T.sil || T.ev;
  for (const s of [1, -1]) {
    if (T.mono) {
      if (s > 0) {
        dk(BLK);
        tb([[.075, fk[0] + .02, fk[1]], [.085, R + .10, zf - .09], [.085, R, zf]], .024, 8);
        dk(STEEL, F.SHINY);
        tb([[.06, fk[0] + .03, fk[1] + .03], [.075, R + .03, zf - .01]], .018, 8);
      }
    }
    else {
      const p = t => [s * .072, lerp(fk[0], R, t), lerp(fk[1], zf, t)];
      dk(silver ? STEEL : T.sport || T.twin ? [92, 94, 99] : [60, 62, 66], F.SHINY);
      tb([p(-.25), p(.55)], .0145, 7);
      dk(silver ? [168, 171, 176] : [38, 39, 43], silver ? F.SHINY : 0);
      tb([p(.42), p(1)], .022, 8);
    }
    dk([26, 27, 30]);
    tb([[s * .225, gy + .002, gz + .022], [s * .355, gy - .004, gz - .012]], .0185, 9);
    dk([70, 72, 77]);
    tb([[s * .05, gy + .012, gz + .05], [s * .225, gy + .002, gz + .022]], .012, 6);
    if (!lod) {
      dk([40, 41, 45]);
      Pd([[s * .205, gy, gz - .004, .026, .022, 3], [s * .205, gy + .004, gz + .055, .028, .024, 3]]);
      dk(tan || T.edge ? STEEL : BLK, F.SHINY);
      tb([[s * .19, gy + .008, gz + .072], [s * .26, gy, gz + .082], [s * .35, gy - .02, gz + .045]], .0065, 5);
    }
    dk(tan || T.edge ? STEEL : BLK, F.SHINY);
    tb([[s * .19, gy + .02, gz + .055], [s * .225, gy + .10, gz + .058], [s * .262, gy + .165, gz + .04]], .0065, 5);
    const o = T.soft;
    Pd(o ? [[s * .285, gy + .205, gz + .02, .046, .046, 2], [s * .285, gy + .205, gz + .035, .060, .058, 2], [s * .285, gy + .205, gz + .062, .03, .03, 2]] : [[s * .285, gy + .20, gz + .015, .052, .034, 3], [s * .287, gy + .20, gz + .03, .068, .044, 2.8], [s * .28, gy + .197, gz + .066, .03, .02, 2.6]]);
    m.mat(L.WHITE, [170, 190, 205], F.SHINY);
    const mw = o ? .034 : .05, mh = o ? .034 : .028;
    H.back(s * .285 - mw, s * .285 + mw, gy + .202 - mh, gy + .202 + mh, gz + .013);
  }
  {
    const z = gz + .035,
      a = g.hit(1, 0, z, s => s.part && !s.low)?.[0] ?? gy + .04,
      b = g.hit(1, 0, z + .075, s => s.part && !s.low)?.[0] ?? a + .02,
      y0 = a + .006,
      y1 = max(b, a) + .012;
    dk([16, 17, 20], F.SHINY);
    H.q([-.075, y0, z], [.075, y0, z], [.066, y1, z + .075], [-.066, y1, z + .075]);
    if (!lod) {
      m.mat(L.WHITE, [120, 205, 235], F.SIGN, 60);
      const q = t => lerp(y0, y1, t) + .003;
      H.q([-.045, q(.2), z + .015], [.045, q(.2), z + .015], [.04, q(.85), z + .064], [-.04, q(.85), z + .064]);
    }
  }
  if (!lod && !T.mono) {
    dk(T.red || id === 'ga' ? [190, 24, 26] : [150, 128, 70], F.SHINY);
    Pd([[.062, R + .03, zf - .115, .018, .036, 3], [.062, R + .035, zf - .065, .018, .034, 3]]);
  }
  const o = T.wire ? { spokes: lod ? 5 : 18, wd: .0028, rim: R * .80 } : {
    spokes: T.sp || 5,
    twin: T.twin,
    rim: R * .775,
    wd: T.twin ? .008 : T.sp > 6 ? .011 : .017,
    col: K.rim || [44, 45, 49]
  };
  m.part = 2;
  tyre(m, R, T.fat ? .046 : sc ? .043 : .036, lod, o);
  m.part = 3;
  tyre(m, R, T.fat ? .062 : sc ? .050 : .042, lod, o);
  m.part = 0;
}
