// Hand-made layout of the Ninh Kieu waterfront: smooth quay, promenade, lawns, plazas. Shared by the workers and the page.
import { airfieldClear, AIRFIELD_BOUNDS, airportReplacesBuilding } from './airfield.js';
import { PLOTS } from './famous.js';
import { openRooms } from './rooms.js';
import { segDist, clamp, sstep, hash } from './util.js';
import { sites } from './sites.js';
import { compounds } from './compounds.js';
import { M } from './models.js';
import { L } from './layers.js';
import { F, G, Frame } from './mesh.js';
import { caiRangAdorn, CAI_RANG_ROADS } from './cairang.js';
import { memorialClear, memorialPaving, MEMORIAL_BOUNDS } from './ninhkieu.js';
import { fitRoadBuildings } from './roadfit.js';
export const pip2 = (x, z, p) => {
  let c = false;
  for (let i = 0, n = p.length, j = n - 2; i < n; j = i, i += 2)
    if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c;
};
export function plateList(city) {
  const w = new Map();
  for (const e of city.E) {
    const n = city.names[e.name];
    if (!n || e.cls > 7 || /^Hẻm|^Cầu/.test(n)) continue;
    const d = Math.hypot(e.x[0] + 100, e.z[0] - 50);
    if (d > 3200) continue;
    w.set(n, (w.get(n) || 0) + e.L / (1 + (d / 900) ** 2));
  }
  const priority = city.h.caiRang ? CAI_RANG_ROADS.filter(n => city.names.includes(n)) : [];
  return [...new Set([...priority, ...[...w].sort((a, b) => b[1] - a[1]).map(v => v[0])])].slice(0, 128);
}

// a line with arc length and left-hand normals; at(s,d) gives a point d metres to the left, near(x,z) the reverse
export class Line {
  constructor(P, r = 0) {
    if (r) {
      const O = [P[0]];
      for (let i = 1; i < P.length - 1; i++) {
        const a = P[i - 1],
          b = P[i],
          c = P[i + 1],
          l1 = Math.hypot(a[0] - b[0], a[1] - b[1]),
          l2 = Math.hypot(c[0] - b[0], c[1] - b[1]),
          k1 = Math.min(r / l1, .45),
          k2 = Math.min(r / l2, .45),
          p = b.map((v, k) => v + (a[k] - v) * k1),
          q = b.map((v, k) => v + (c[k] - v) * k2);
        for (let t = 0; t <= 5; t++) {
          const u = t / 5;
          O.push(b.map((v, k) => (1 - u) * (1 - u) * p[k] + 2 * u * (1 - u) * v + u * u * q[k]));
        }
      }
      O.push(P[P.length - 1]);
      P = O;
    }
    this.P = P;
    this.n = P.length;
    this.s = [0];
    this.N = [];
    for (let i = 1; i < this.n; i++)
      this.s.push(this.s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    this.L = this.s[this.n - 1];
    for (let i = 0; i < this.n; i++) {
      const a = P[Math.max(0, i - 1)],
        b = P[Math.min(this.n - 1, i + 1)],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        l = Math.hypot(dx, dz) || 1;
      this.N.push([dz / l, -dx / l]);
    }
    this.bb = [1e9, 1e9, -1e9, -1e9];
    for (const p of P) {
      this.bb[0] = Math.min(this.bb[0], p[0]);
      this.bb[1] = Math.min(this.bb[1], p[1]);
      this.bb[2] = Math.max(this.bb[2], p[0]);
      this.bb[3] = Math.max(this.bb[3], p[1]);
    }
  }
  at(s, d = 0) {
    let k = 1;
    while (k < this.n - 1 && this.s[k] < s) k++;
    const a = this.P[k - 1],
      b = this.P[k],
      l = this.s[k] - this.s[k - 1] || 1,
      t = (s - this.s[k - 1]) / l,
      c = clamp(t, 0, 1),
      A = this.N[k - 1],
      B = this.N[k];
    let nx = A[0] + (B[0] - A[0]) * c, nz = A[1] + (B[1] - A[1]) * c;
    const q = Math.hypot(nx, nz);
    nx /= q;
    nz /= q;
    return {
      x: a[0] + (b[0] - a[0]) * t + nx * d,
      z: a[1] + (b[1] - a[1]) * t + nz * d,
      y: a.length > 2 ? a[2] + (b[2] - a[2]) * c : 0,
      nx,
      nz,
      ux: -nz,
      uz: nx
    };
  }
  near(x, z) {
    let m = 1e18, d = 0, s = 0;
    for (let k = 1; k < this.n; k++) {
      const a = this.P[k - 1],
        b = this.P[k],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        px = x - a[0],
        pz = z - a[1],
        l2 = dx * dx + dz * dz,
        t0 = (px * dx + pz * dz) / l2,
        t = clamp(t0, 0, 1),
        qx = px - dx * t,
        qz = pz - dz * t,
        q = qx * qx + qz * qz;
      if (q < m) {
        m = q;
        const l = Math.sqrt(l2), sd = (px * dz - pz * dx) / l;
        d = Math.sqrt(q) * (sd < 0 ? -1 : 1);
        s = this.s[k - 1] + ((k === 1 && t0 < 0) || (k === this.n - 1 && t0 > 1) ? t0 : t) * l;
      }
    }
    return [d, s];
  }
}
const QUAY = [
  [22.7, 288.9],
  [71.5, -6.6],
  [195.5, -226.9],
  [200, -234.8],
  [254.8, -283.1],
  [267.8, -294.5],
  [274.9, -303.4],
  [278.6, -312.4],
  [280.6, -321.3],
  [280.9, -332.9],
  [279.8, -341.2],
  [277.7, -349.3],
  [273.1, -356.7]
];
export const PL = { x: 56.5, z: -13.5, r: 12.5 },
  CROSS = [118, 160, 205, 246, 346, 390, 434, 478, 522],
  GAPS = [[278, 283], [533.5, 537.5]],
  SHIP = { s: 535.5, d: -8.6 },
  NIGHT = { a: [-22, 146.5], b: [-121, 128.2], hw: 5.4 };
// footbridge deck half width: swells around the two lotus flowers
export const LOTUS_AT = [94, 164],
  bulge = (q, s) => {
    let w = 3.6;
    for (const c of LOTUS_AT) {
      const t = (s - c) / 10;
      if (Math.abs(t) < 1) w += 2.6 * (1 - t * t) ** 2;
    }
    return w;
  };
const wind = s => 18 + 3.4 * Math.sin(s / 12.5);

export function adorn(city) {
  const q = new Line(QUAY, 10),
    P = city.places = { quay: q },
    bb = [q.bb[0] - 62, q.bb[1] - 40, q.bb[2] + 24, q.bb[3] + 24];
  P.bb = bb;
  const nl = new Line([NIGHT.a, NIGHT.b]);
  P.night = nl;
  P.foot = new Line([[464.5, -455.3, .04], ...city.h.shapes.footbridge, [256.2, -331.8, .04]], 6);
  // floating pier: platform and gangway height, null elsewhere
  {
    const c = q.at(280.5, 5.2),
      F = (x, z) => {
        const dx = x - c.x, dz = z - c.z;
        return [dx * c.nz - dz * c.nx, dx * c.nx + dz * c.nz];
      };
    P.pier = (x, z) => {
      const [u, v] = F(x, z);
      return Math.abs(u) < 20 && v > -16.3 && v < -11.6 ? -.48 : Math.abs(u) < 1.2 && v >= -11.8 && v < -4.3 ? .2 - .62 * Math.min(1, Math.max(0, (-4.7 - v) / 7.1)) : null;
    };
    P.pierEdge = (x, z, r) => {
      const [u, v] = F(x, z);
      return v < -11.6 ? Math.abs(u) > 20 - r || v < -16.2 + r || v > -11.7 - r && Math.abs(u) > 1.2 - r * .5 || [-16, -10, 10, 16].some(p => Math.abs(u - p) < .05 + r && (Math.abs(v + 15.4) < .05 + r || Math.abs(v + 12.6) < .05 + r)) : Math.abs(u) > 1.2 - r;
    };
  }
  // open square in front of the bridge gate: [distance out from the gate, distance sideways]
  const gate = P.foot.at(P.foot.L), front = (x, z) => {
    const dx = x - gate.x, dz = z - gate.z;
    return [dx * gate.ux + dz * gate.uz, Math.abs(dx * gate.uz - dz * gate.ux)];
  };
  P.nearFoot = p => {
    if (p.x < 200) return false;
    const [a, b] = front(p.x, p.z);
    return a > -6 && a < 36 && b < 11 + Math.max(0, a) * .25 || p.x > 225 && Math.abs(P.foot.near(p.x, p.z)[0]) < 8;
  };
  // height of the footbridge deck under a point, null when off the bridge
  P.deck = (x, z, y) => {
    const b = P.foot.bb;
    if (x < b[0] - 6 || x > b[2] + 6 || z < b[1] - 6 || z > b[3] + 6) return null;
    const [d, s] = P.foot.near(x, z);
    if (s < 0 || s > P.foot.L || Math.abs(d) > bulge(P.foot, s) + .1) return null;
    const h = P.foot.at(s).y;
    return Math.abs(h - y) < 1.4 ? h : null;
  };
  // signed distance to hand-laid paving (negative = paved)
  P.paved = (x, z) => {
    let r = 60;
    if (x > bb[0] && x < bb[2] && z > bb[1] && z < bb[3]) {
      const [d, s] = q.near(x, z);
      r = Math.max(1.1 - d, d - 9.4, 5 - s, s - (q.L - 2));
      if (s > 300 && s < 420) {
        const [a, b] = front(x, z);
        r = Math.min(r, Math.max(-1 - a, a - 21, b - 7.5 - a * .16));
      }
      if (d > 0 && d < 60) {
        r = Math.min(r, Math.max(30 - s, s - 108, 1.1 - d, d - 39));
        r = Math.min(r, Math.hypot(x - PL.x, z - PL.z) - PL.r, segDist(x, z, PL.x, PL.z, 41, -19.5) - 5.2);
        for (const k of CROSS)
          if (Math.abs(s - k) < 9) r = Math.min(r, Math.max(Math.abs(s - k) - 1.7, 8 - d, d - 33));
        if (s > 105 && s < 546)
          r = Math.min(r, Math.max(Math.abs(d - wind(s)) * .96 - 1.15, 106 - s, s - 545));
      }
    }
    if (x < 0 && x > -134 && z > 112 && z < 164) {
      const [d, s] = nl.near(x, z);
      r = Math.min(r, Math.max(Math.abs(d) - NIGHT.hw, -s, s - nl.L));
    }
    return Math.min(r, memorialPaving(x, z));
  };
  P.quayW = (x, z) => {
    if (x < bb[0] + 40 || x > bb[2] || z < bb[1] + 20 || z > bb[3]) return null;
    const [d, s] = q.near(x, z);
    if (Math.abs(d) > 9 || s < 0 || s > q.L) return null;
    return [d, sstep(0, 9, Math.min(s, q.L - s))];
  };
  city.special = [
    { bb: AIRFIELD_BOUNDS, bare: true, fn: airfieldClear },
    { bb: MEMORIAL_BOUNDS, bare: true, fn: memorialClear },
    { bb, bare: true, fn: (x, z) => {
      const [d, s] = q.near(x, z);
      return d > -3 && d < 27.5 && s > 24 && s < q.L - 2;
    } },
    {
      bb: [-134, 112, 0, 164],
      bare: true,
      fn: (x, z) => {
        const [d, s] = nl.near(x, z);
        return Math.abs(d) < 7 && s > -2 && s < nl.L + 2;
      }
    }
  ];
  // no trees growing through the footbridge or in front of its gate
  city.special.push({
    bb: [P.foot.bb[0] - 34, P.foot.bb[1] - 34, P.foot.bb[2] + 34, P.foot.bb[3] + 34],
    bare: true,
    fn: (x, z) => {
      const [d, s] = P.foot.near(x, z);
      return Math.abs(d) < 8.5 && s > -14 && s < P.foot.L || P.nearFoot({ x, z });
    }
  });
  for (const [x0, z0, fx, fz, u0, u1, v0, v1] of PLOTS) {
    const r = Math.max(-u0, u1, -v0, v1) * 1.5;
    city.special.push({
      bb: [x0 - r, z0 - r, x0 + r, z0 + r],
      bare: true,
      fn: (x, z) => {
        const a = x - x0, b = z - z0, u = a * fz - b * fx, v = a * fx + b * fz;
        return u > u0 && u < u1 && v > v0 && v < v1;
      }
    });
  }
  // map paths replaced by hand-made ones
  for (const e of city.E) {
    if (e.cls >= 8 && Math.hypot(e.x[0] - 65, e.z[0] + 3) < 3 || e.cls >= 8 && Math.hypot(e.x[e.n - 1] - 65, e.z[e.n - 1] + 3) < 3) e.custom = e.custom || 1;
    if (e.cls >= 9 && !e.custom && e.h && (Math.hypot(e.x[0] - 262, e.z[0] + 333) < 16 || Math.hypot(e.x[e.n - 1] - 262, e.z[e.n - 1] + 333) < 16)) e.h = null;
    if (e.cls === 9 && !e.custom && e.h && (Math.hypot(e.x[0] - 447, e.z[0] + 449) < 2 || Math.hypot(e.x[e.n - 1] - 447, e.z[e.n - 1] + 449) < 2)) e.custom = 1;
  }
  // houses that make room for hand-made buildings
  const K = city.h.shapes['Chùa Khmer Muniransay']?.flat(), skip = city.skip = new Set(city.h.caiRang?.replacedBuildings || []);
  city.skipG = new Set([...(city.h.caiRang?.replacedShapes || []), 3040, 3200]); // old market and cathedral are hand-made
  for (let i = 0; i < city.nb; i++) {
    const x = city.bx[i], z = city.bz[i];
    if (airportReplacesBuilding(x, z)) skip.add(i);
    if (x < -490 || x > 300 || z < -330 || z > 170) continue;
    const [qd, qs] = x > -45 ? q.near(x, z) : [99, 0];
    if (qd > -5 && qd < 24 && qs > 112 && qs < q.L - 12 || Math.hypot(x - 63.6, z - 12.2) < 3 || K && pip2(x, z, K) || (Math.abs(x - 44.6) < 5 && Math.abs(z + 60) < 4.2)) skip.add(i);
    else if (x > -135) {
      const [d, s] = nl.near(x, z);
      if (Math.abs(d) < 7 && s > -9 && s < nl.L + 3) skip.add(i);
    }
  }
  for (const i of [129876, 129877, 129878, 129879, 38260, 40211]) skip.add(i);
  for (const g of city.G) if (airportReplacesBuilding(g.x, g.z)) city.skipG.add(g.i);
  city.clear = [[54, -55, 9], [-433, -6, 10], [-424, 20, 11], [-328, 734, 13], [12, 192, 7]];
  // thinly built blocks are gardens, not bare concrete
  {
    const h = city.h,
      C = h.LC,
      B = 6,
      W = Math.ceil(h.LW / B),
      D = new Float32Array(W * Math.ceil(h.LH / B)),
      put = (x, z, a) => {
        const i = Math.floor((x - city.X0) / C / B), j = Math.floor((z - city.Z0) / C / B);
        if (i >= 0 && j >= 0 && i < W && j * W + i < D.length) D[j * W + i] += a;
      };
    for (let i = 0; i < city.nb; i++) if (!skip.has(i)) put(city.bx[i], city.bz[i], city.bw[i] * city.bd[i]);
    for (const g of city.G) {
      if (city.skipG.has(g.i)) continue;
      let a = 0, p = g.p, n = p.length;
      for (let i = 0; i < n; i += 2) a += p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1];
      a = Math.abs(a) / 2;
      const k = Math.max(1, Math.min(9, Math.round(a / 900)));
      for (let i = 0; i < k; i++)
        put(g.x + (i % 3 - (k > 1 ? 1 : 0)) * 30, g.z + ((i / 3 | 0) - (k > 3 ? 1 : 0)) * 30, a / k);
    }
    const area = (B * C) ** 2;
    for (let j = 0; j < h.LH; j++)
      for (let i = 0; i < h.LW; i++) {
        const n = j * h.LW + i, v = city.land[n];
        if (city.landKnown?.[n]) continue;
        if (v !== 1 && v !== 5 && v !== 7) continue;
        const u = i / B - .5,
          w = j / B - .5,
          a = Math.max(0, Math.floor(u)),
          b = Math.max(0, Math.floor(w)),
          s = u - a,
          t = w - b,
          at = (p, q) => D[Math.min(D.length - 1, q * W + Math.min(W - 1, p))],
          d = ((at(a, b) * (1 - s) + at(a + 1, b) * s) * (1 - t) + (at(a, b + 1) * (1 - s) + at(a + 1, b + 1) * s) * t) / area;
        if (d < .13 + hash(i >> 1, j >> 1, 5) * .1) city.land[n] = d < .07 ? 0 : 2;
      }
    const pk = ['Công viên Ninh Kiều', 'Công viên Lưu Hữu Phước', 'Công viên Tao Đàn', 'Công viên Đồ Chiểu'];
    for (const k of pk) {
      const S = h.shapes[k]?.flat();
      if (!S) continue;
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
      for (let i = 0; i < S.length; i += 2) {
        x0 = Math.min(x0, S[i]);
        x1 = Math.max(x1, S[i]);
        z0 = Math.min(z0, S[i + 1]);
        z1 = Math.max(z1, S[i + 1]);
      }
      const got = [];
      for (let z = z0; z <= z1; z += C)
        for (let x = x0; x <= x1; x += C)
          if (pip2(x, z, S))
            got.push(Math.floor((z - city.Z0) / C) * h.LW + Math.floor((x - city.X0) / C));
      for (const n of got)
        for (let b = -2; b <= 2; b++)
          for (let a = -2; a <= 2; a++) {
            const q = n + b * h.LW + a, v = city.land[q];
            if (v === 1 || v === 5 || v === 7 || (!a && !b)) city.land[q] = 2;
          }
    }
  }
  if (K)
    for (const g of city.G)
      if (pip2(g.p[0], g.p[1], K) || pip2((g.p[0] + g.p[4]) / 2, (g.p[1] + g.p[5]) / 2, K)) city.skipG.add(g.i);
  sites(city);
  compounds(city);
  openRooms(city);
  caiRangAdorn(city);
  fitRoadBuildings(city);
  return P;
}
// quay wall, railing, lamps, benches, hedges and trees of the waterfront inside one tile
export function promenade(city, t, f, m, lod, inst, lights, house) {
  const P = city.places;
  if (!P) return;
  const q = P.quay,
    x0 = f.x0,
    z0 = f.z0,
    put = (id, x, y, z, rot, sc = 1, col = 0xffffff, sd) => memorialClear(x, z) || inst.push(id, x, y, z, rot, sc, col, sd ?? hash(Math.round(x * 10), Math.round(z * 10)) * 253 | 0),
    here = p => p.x >= x0 && p.x < x0 + 128 && p.z >= z0 && p.z < z0 + 128;
  if (x0 < P.night.bb[2] + 9 && x0 + 128 > P.night.bb[0] - 9 && z0 < P.night.bb[3] + 9 && z0 + 128 > P.night.bb[1] - 9) nightMarket(P.night, m, lod, put, here, lights);
  for (const c of LOTUS_AT) {
    const p = P.foot.at(c);
    if (here(p)) { lights.push(p.x, p.y + 1.6, p.z, 1, .45, .7, 9, 1); }
  }
  if (x0 > q.bb[2] + 8 || x0 + 128 < q.bb[0] - 34 || z0 > q.bb[3] + 4 || z0 + 128 < q.bb[1] - 12) return;
  const gap = (a, b) => GAPS.some(g => b > g[0] && a < g[1]),
    st = lod ? 5 : 2.5,
    H = .2,
    Q = (b, a, da, ya, db, yb, ...k) => {
      const p = (o, d, y) => [o.x + o.nx * d, y, o.z + o.nz * d];
      m.quad(...p(a, da, ya), ...p(b, da, ya), ...p(b, db, yb), ...p(a, db, yb), ...k);
    };
  for (let s = 2, i = 0; s < q.L - 1; s += st, i++) {
    const e = Math.min(q.L - .5, s + st), a = q.at(s), b = q.at(e), c = q.at((s + e) / 2);
    if (!here(c)) continue;
    const u0 = s / 2, u1 = e / 2;
    m.g = G.DETAIL;
    m.sd = 3;
    m.mat(L.STONE, [226, 218, 208], F.WET);
    Q(b, a, -.12, -.5, -.12, H, u0, 0, u1, .35, 170, 245);
    Q(b, a, -.12, H, 1.14, H, u0, 0, u1, .6);
    Q(a, b, 1.14, H, 1.14, 0, u0, .12, u1, 0, 250, 170);
    m.mat(L.WHITE, [255, 206, 138], F.SIGN, 130);
    Q(b, a, -.135, .02, -.135, .07, 0, 0, 1, 1);
    m.mat(L.STONE, [128, 112, 104], F.WET);
    m.g = G.DECAL;
    if (!lod) {
      Q(b, a, 1.75, .032, 2.1, .032, u0, 0, u1, .17);
      if (P.paved(c.x + c.nx * 9.8, c.z + c.nz * 9.8) > .2) Q(b, a, 8.75, .032, 9.1, .032, u0, 0, u1, .17);
    }
    m.g = G.DETAIL;
    if (!lod && P.paved(c.x + c.nx * 10.4, c.z + c.nz * 10.4) > .3) {
      m.mat(L.STONE, [214, 206, 196], F.WET);
      Q(b, a, 9.4, 0, 9.4, .16, u0, 0, u1, .1, 170, 240);
      Q(b, a, 9.4, .16, 9.62, .16, u0, 0, u1, .1);
      if (i % 12 < 9) {
        m.mat(L.HEDGE, [196, 214, 170]);
        Q(b, a, 9.62, 0, 9.66, .62, u0 * .6, 0, u1 * .6, .3, 150, 240);
        Q(b, a, 9.66, .62, 10.3, .64, u0 * .6, 0, u1 * .6, .3);
        Q(a, b, 10.34, 0, 10.3, .64, u0 * .6, 0, u1 * .6, .3, 150, 240);
      }
    }
    if (gap(s, e)) continue;
    const W = [236, 234, 228];
    if (lod) {
      m.g = G.CUT;
      m.mat(L.RAILC, [214, 216, 218]);
      Q(b, a, .45, H, .45, 1.15, 0, 0, 2, 1);
      Q(a, b, .45, H, .45, 1.15, 0, 0, 2, 1);
      continue;
    }
    const S = new Frame(m, a.x + a.nx * .45, a.z + a.nz * .45, a.nx, a.nz);
    m.mat(L.STONE, W);
    S.box(-.12, .12, H, 1.18, -.12, .12, 'fblr', .5, 190, 255);
    S.box(-.16, .16, 1.18, 1.25, -.16, .16, 'fblrtu', .5);
    m.mat(L.WHITE, [198, 204, 210], F.SHINY);
    for (const [y, r] of [[1.06, .035], [.78, .016], [.58, .016], [.38, .016]]) {
      Q(b, a, .45 - r, y - r, .45 - r, y + r, 0, 0, 1, 1);
      Q(b, a, .45 - r, y + r, .45 + r, y + r, 0, 0, 1, 1);
      Q(a, b, .45 + r, y - r, .45 + r, y + r, 0, 0, 1, 1);
    }
    m.mat(L.WHITE, [255, 214, 150], F.SIGN, 90);
    Q(a, b, .45 - .02, 1.02, .45 + .02, 1.02, 0, 0, 1, 1);
  }
  for (let s = 9, k = 0; s < q.L - 6; s += 15, k++) {
    const p = q.at(s, 2.7), sg = s > 312 && s < 340;
    if (here(p) && !sg && !P.nearFoot(p)) {
      put(M.LAMPB, p.x, .02, p.z, 0);
      lights.push(p.x, 3.9, p.z, 1, .74, .42, 14, 0);
    }
    for (const o of [4.6, 9.6]) {
      const b = q.at(s + o, 7.9);
      if (here(b) && !sg && !P.nearFoot(b) && (s < 28 || s > 106) && P.paved(b.x + b.nx * 2.6, b.z + b.nz * 2.6) > 0) put(M.BENCH, b.x, .02, b.z, Math.atan2(-b.nx, -b.nz));
    }
    if (k % 3 === 1) {
      const b = q.at(s + 7.2, 8.4);
      if (here(b) && !P.nearFoot(b)) put(M.BIN, b.x, .02, b.z, 0);
    }
    if (s > 110) {
      const g = q.at(s + 7.5, 12);
      if (here(g) && !P.nearFoot(g) && P.paved(g.x, g.z) > 1 && !(s > 304.5 && s < 333)) put(M.ROYAL, g.x, 0, g.z, k, .92 + hash(k, 5) * .16);
    }
  }
  if (!lod)
    for (let s = 30; s < q.L - 6; s += 2.1) {
      const g = q.at(s, 10.95);
      if (here(g) && P.paved(g.x, g.z) > .7) put(M.FLOWERBED, g.x, 0, g.z, s, 1 + hash(s | 0, 7) * .3);
      if (s > 114 && s < 545)
        for (const o of [-1.75, 1.75])
          if (hash(s | 0, o > 0, 4) < .5) {
            const p = q.at(s, wind(s) + o);
            if (here(p) && P.paved(p.x, p.z) > .3)
              put(hash(s | 0, o > 0, 6) < .3 ? M.BALL : M.FLOWERBED, p.x, 0, p.z, s * 3, .9);
          }
    }
  for (let s = 112, k = 0; s < q.L - 4; s += 8.2, k++)
    for (const [r, d] of [[0, 15.2], [1, 21], [2, 26]]) {
      const h = hash(k, r, 3), h2 = hash(k, r, 9);
      if ((k + r) % 2 && r < 2 || h > .9) continue;
      const p = q.at(s + h2 * 3, d + h * 1.8);
      if (!here(p) || P.nearFoot(p) || r < 2 && s > 306 && s < 344 || P.paved(p.x, p.z) < 1.5 || Math.hypot(p.x - 63.6, p.z - 12) < 12) continue;
      const S = Math.min(at0(f, f.Ra, p), at0(f, f.Rc, p), at0(f, f.Rp, p));
      if (S < (r === 2 ? 3.6 : 1.3) || house(city, p.x, p.z, 2) !== -1) continue;
      put(r === 2 ? [M.BONG, M.CAU, M.BONG, M.FRUIT][h * 4.4 & 3] : [M.SAO, M.PHUONG, M.ME, M.BANG, M.PHUONG][h * 5.5 | 0] ?? M.SAO, p.x, 0, p.z, h2 * 6, r === 2 ? .95 : .94 + h2 * .24);
    }
  // lotus plaza
  const c = { x: PL.x, z: PL.z };
  if (here(c)) {
    m.sd = 5;
    m.g = G.DECAL;
    for (const [a, b, col] of [[3.1, 3.5, [120, 98, 90]], [6.6, 7, [150, 84, 70]], [11.6, 12.2, [120, 98, 90]]])
      ring(m, c.x, c.z, a, b, .035, L.STONE, col, lod ? 24 : 48);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * 6.2832,
        C = Math.cos(a),
        S = Math.sin(a),
        g = (r, o) => [c.x + C * r - S * o, .036, c.z + S * r + C * o];
      m.mat(L.STONE, i & 1 ? [196, 112, 96] : [214, 150, 128], F.WET);
      m.quad(...g(7.2, 0), ...g(9.2, -.8), ...g(11.4, 0), ...g(9.2, .8), 0, 0, 1, 1);
    }
    m.g = G.SOLID;
    m.mat(L.STONE, [232, 224, 214], F.WET);
    m.cyl(c.x, 0, c.z, 5.6, .5, 5.6, lod ? 16 : 40, false, 17, .25);
    ring(m, c.x, c.z, 5, 5.6, .5, L.STONE, [238, 232, 224], lod ? 16 : 40);
    inner(m, c.x, c.z, 5, .1, .5, lod ? 16 : 40);
    m.mat(L.WHITE, [34, 74, 84], F.SHINY);
    disc(m, c.x, c.z, 5.02, .36, lod ? 16 : 40);
    m.mat(L.WHITE, [90, 220, 255], F.SIGN, 150);
    inner(m, c.x, c.z, 4.98, .4, .46, lod ? 16 : 40, true);
    m.mat(L.STONE, [226, 218, 208], F.WET);
    m.cyl(c.x, .1, c.z, 1.5, .95, 1.1, 20, true, 4, .5);
    put(M.LOTUS, c.x, .9, c.z, 0, 1.55, 0xffffff, 1);
    lights.push(c.x, 2.4, c.z, 1, .45, .62, 13, 1);
    for (let i = 0; i < 8; i++) {
      const a = i * .7854 + .39, x = c.x + Math.cos(a) * 9.6, z = c.z + Math.sin(a) * 9.6, [d] = q.near(x, z);
      if (d < 5) continue;
      put(i & 1 ? M.PLANTER : M.BENCH, x, .02, z, Math.atan2(c.x - x, c.z - z) + (i & 1 ? 0 : 0));
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566 + 1.9, x = c.x + Math.cos(a) * 12.9, z = c.z + Math.sin(a) * 12.9, [d] = q.near(x, z);
      if (d > 10 && Math.hypot(x - 41, z + 19.5) > 8) put(M.ROYAL, x, 0, z, i, 1.05);
    }
  }
  // boats tied up at the pier and along the quay
  const B = (s, d, id, turn, sc = 1, col = 0xffffff) => {
    const p = q.at(s, d);
    if (here(p)) put(id, p.x, -1.3, p.z, Math.atan2(p.ux, p.uz) + turn, sc, col);
  };
  for (let i = 0; i < 3; i++) { B(262 + i * 15, -12.7, M.TOUR, i & 1 ? Math.PI : 0); }
  B(266, -16.6, M.TOUR, .04);
  B(282, -16.8, M.TOUR, 3.1);
  B(236, -2.6, M.TOUR, 0);
  B(220, -2.5, M.TOUR, Math.PI);
  B(150, -2.4, M.VOLAI, 0);
  B(141, -2.2, M.VOLAI, .1);
  B(132, -1.9, M.SAMPAN, 3.1);
  B(332, -2.5, M.TOUR, 0);
  B(348, -2.5, M.TOUR, 0);
  B(372, -1.9, M.SAMPAN, .1);
  B(436, -2.1, M.VOLAI, 3.1);
  B(446, -2, M.SAMPAN, 0);
  B(590, -2.4, M.VOLAI, .2);
  B(20, -3.2, M.GHE, 0);
  B(2, -3.4, M.GHE, 0);
  B(-14, -8, M.GHE, .1);
  if (here(q.at(SHIP.s, SHIP.d)))
    for (let i = -2; i <= 2; i++) {
      const p = q.at(SHIP.s + i * 9, -4);
      lights.push(p.x, 3, p.z, 1, .72, .4, 15, 1);
    }
}
const at0 = (f, A, p) => {
  const i = clamp(Math.round((p.x - f.x0) / f.st), 0, f.N - 1), j = clamp(Math.round((p.z - f.z0) / f.st), 0, f.N - 1);
  return A[j * f.N + i];
};
export function ring(m, x, z, r0, r1, y, ly, col, n, fl = F.WET) {
  m.mat(ly, col, fl);
  let a, b;
  for (let i = 0; i <= n; i++) {
    const t = i / n * 6.2832,
      c = Math.cos(t),
      s = Math.sin(t),
      p = m.v(x + c * r0, y, z + s * r0, 0, 1, 0, c * r0 / 2, s * r0 / 2),
      q = m.v(x + c * r1, y, z + s * r1, 0, 1, 0, c * r1 / 2, s * r1 / 2);
    if (i) {
      m.tri(a, p, q);
      m.tri(a, q, b);
    }
    a = p;
    b = q;
  }
}
export function disc(m, x, z, r, y, n) {
  const c = m.v(x, y, z, 0, 1, 0, .5, .5);
  let q = -1;
  for (let i = 0; i <= n; i++) {
    const t = i / n * 6.2832,
      a = m.v(x + Math.cos(t) * r, y, z + Math.sin(t) * r, 0, 1, 0, .5 + Math.cos(t) * .5, .5 + Math.sin(t) * .5);
    if (i) m.tri(c, a, q);
    q = a;
  }
}
function inner(m, x, z, r, y0, y1, n, keep) {
  if (!keep) m.mat(L.STONE, [200, 194, 186], F.WET);
  let a, b;
  for (let i = 0; i <= n; i++) {
    const t = i / n * 6.2832,
      c = Math.cos(t),
      s = Math.sin(t),
      p = m.v(x + c * r, y0, z + s * r, -c, 0, -s, i / n * 16, 0),
      q = m.v(x + c * r, y1, z + s * r, -c, 0, -s, i / n * 16, .2);
    if (i) {
      m.tri(a, p, q);
      m.tri(a, q, b);
    }
    a = p;
    b = q;
  }
}
function nightMarket(nl, m, lod, put, here, lights) {
  const UM = [0xd8362c, 0x1d64b0, 0xf0b52a, 0x2b8a52, 0xe8743a, 0x8a3fa0, 0xd8362c];
  for (let s = 9, k = 0; s < nl.L - 3; s += 3.5, k++)
    for (const o of [1, -1]) {
      if (k % 9 === 8) continue;
      const p = nl.at(s, o * 3.7);
      if (!here(p)) continue;
      put(M.STALL, p.x, .02, p.z, Math.atan2(-p.nx * o, -p.nz * o), 1, UM[(k * 3 + (o > 0 ? 0 : 2)) % 7]);
      if (k % 2) lights.push(p.x, 2.3, p.z, 1, .8, .5, 7, 1);
    }
  m.sd = 9;
  for (let s = 6, k = 0; s < nl.L; s += 13, k++) {
    const a = nl.at(s, 5.5), b = nl.at(s, -5.5), c = nl.at(s), n = nl.at(Math.min(nl.L, s + 13));
    if (here(c)) {
      m.g = G.SOLID;
      m.mat(L.METAL, [96, 100, 108]);
      for (const p of [a, b]) m.cyl(p.x, 0, p.z, .07, 4.7, .05, 6, true);
      if (!lod)
        for (const [p, q] of [[a, b], [a, nl.at(s + 13, -5.5)], [b, nl.at(s + 13, 5.5)]])
          for (let i = 0; i <= 14; i++) {
            const t = i / 14, y = 4.65 - 2.4 * t * (1 - t) * .9, x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t;
            m.mat(L.WHITE, [[255, 214, 120], [255, 120, 100], [120, 220, 255], [255, 236, 170]][i & 3], F.SIGN, 255);
            m.cyl(x, y - .13, z, .05, y, .05, 4, false);
          }
      lights.push(c.x, 4.3, c.z, 1, .8, .5, 9, 1);
    }
  }
}
