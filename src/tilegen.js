// One 128 m map tile: ground, houses, trees, poles, wires, street furniture and light sources.
import { parkCar, parkBike } from './fleet.js';
import { fields, ground, kerbs, paint, bridges, at, pointAt, clear, isA } from './ground.js';
import { building, shapedBuilding, freshSigns, LIGHTS, INSIDE } from './house.js';
import { MB, Frame, F, G } from './mesh.js';
import { M } from './models.js';
import { L } from './layers.js';
import { Rng, hash, clamp, noise2 } from './util.js';
import { style, facing } from './streets.js';
import { median, whitewash, arches } from './kerbside.js';
import { pip2, plateList, promenade } from './places.js';
import { caiRangTile } from './cairang.js';
import { pdpEntranceClear } from './phandinhphung.js';
import { memorialClear } from './ninhkieu.js';
import { hangDuaClear } from './hangdua.js';
import { bridgeSpans, underBridge } from './bridges.js';

// houses near a 16 m cell, worked out once; the test itself stays exact
function nearHouses(city, i, j, key) {
  const { T, X0, Z0, NX, NZ } = city,
    cx = (i + .5) * 16,
    cz = (j + .5) * 16,
    B = [],
    P = [],
    a = Math.max(0, Math.floor((cx - 32 - X0) / T)),
    b = Math.min(NX - 1, Math.floor((cx + 32 - X0) / T)),
    c = Math.max(0, Math.floor((cz - 32 - Z0) / T)),
    d = Math.min(NZ - 1, Math.floor((cz + 32 - Z0) / T));
  for (let z = c; z <= d; z++)
    for (let x = a; x <= b; x++) {
      for (const k of city.tB[z * NX + x] || [])
        if (!city.skip?.has(k)) {
          const R = Math.hypot(city.bw[k], city.bd[k]) / 2 + 3 + 11.4;
          if ((city.bx[k] - cx) ** 2 + (city.bz[k] - cz) ** 2 < R * R)
            B.push(city.bx[k], city.bz[k], Math.sin(city.ba[k]), Math.cos(city.ba[k]), city.bw[k] / 2, city.bd[k] / 2, k);
        }
      for (const g of city.tG[z * NX + x] || [])
        if (!city.skipG?.has(g.i)) {
          let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
          for (let q = 0; q < g.p.length; q += 2) {
            x0 = Math.min(x0, g.p[q]);
            x1 = Math.max(x1, g.p[q]);
            z0 = Math.min(z0, g.p[q + 1]);
            z1 = Math.max(z1, g.p[q + 1]);
          }
          if (!(x0 < 1e8) || x1 > cx - 8 && x0 < cx + 8 && z1 > cz - 8 && z0 < cz + 8) P.push(g.p);
        }
    }
  const o = { B, P };
  city.hc.set(key, o);
  return o;
}
export function houseAt(city, x, z, pad) {
  if (pad > 3) pad = 3;
  const i = Math.floor(x / 16),
    j = Math.floor(z / 16),
    key = i * 65536 + j,
    o = (city.hc ||= new Map()).get(key) || nearHouses(city, i, j, key),
    B = o.B;
  for (let k = 0; k < B.length; k += 7) {
    const dx = x - B[k], dz = z - B[k + 1], s = B[k + 2], q = B[k + 3];
    if (Math.abs(dx * q - dz * s) < B[k + 4] + pad && Math.abs(dx * s + dz * q) < B[k + 5] + pad) return B[k + 6];
  }
  for (const p of o.P) if (pip2(x, z, p)) return -2;
  return -1;
}
const sub = f => {
  if (f.st === 1) return f;
  const N = (f.N - 1) / 2 + 1, o = { x0: f.x0, z0: f.z0, N, st: f.st * 2, E: f.E, any: f.any };
  for (const k of ['Ra', 'Rc', 'Rp', 'W', 'S']) {
    const a = new Float32Array(N * N), s = f[k];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) a[j * N + i] = s[j * 2 * f.N + i * 2];
    o[k] = a;
  }
  return o;
};
export function wire(m, a, b, sag, r, seg = 6) {
  let pr = null;
  const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg,
      x = a[0] + dx * t,
      z = a[2] + dz * t,
      y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t),
      row = [];
    for (const [u, v] of [[0, 1], [.87, -.5], [-.87, -.5]])
      row.push(m.v(x + nx * u * r, y + v * r, z + nz * u * r, nx * u, v, nz * u, 0, 0));
    if (pr)
      for (let k = 0; k < 3; k++) {
        const q = (k + 1) % 3;
        m.tri(pr[k], pr[q], row[q]);
        m.tri(pr[k], row[q], row[k]);
      }
    pr = row;
  }
}
const BIKECOL = [0xc8282c, 0x1c4f9c, 0xf2f2f0, 0x202226, 0x8d1420, 0xb9bec4, 0x2e7d6a, 0xe7a52a, 0x4d5a66, 0xf2f2f0, 0x202226, 0xe3b7c4],
  CARCOL = [0xf4f4f2, 0xf4f4f2, 0x1e2024, 0x9aa1a8, 0xb01c20, 0x274a7c, 0xc9ccd0, 0x6b4c38],
  UMB = [0xd8362c, 0x1d64b0, 0xf0b52a, 0x2b8a52, 0xf4f0e6, 0xe8743a];

// room kept free for the bus shelter of an avenue
const busAt = (e, s, q) => e.cls <= 3 && !e.h && e.L > 90 && Math.abs(q - e.L * (s > 0 ? .62 : .36)) < 3.6;
const KEEP = new Set([M.LAMPA, M.LAMPB, M.POLE, M.POLET, M.LAMP2, M.LAMPS]);
export function dress(city, t, f, m, lod, inst, lights, spans = bridgeSpans(city, t)) {
  const here = (x, z) => city.tileOf(x, z) === t,
    put = (id, x, y, z, rot, sc = 1, col = 0xffffff) => pdpEntranceClear(x, z) || memorialClear(x, z) || hangDuaClear(x, z) || (id < 20 || !KEEP.has(id)) && city.clear?.some(c => (x - c[0]) ** 2 + (z - c[1]) ** 2 < c[2] * c[2]) || inst.push(id, x, y, z, rot, sc, col, hash(Math.round(x * 10), Math.round(z * 10)) * 255 | 0),
    Ps = city.special || [];
  const special = (x, z) => {
    for (const s of Ps)
      if (x > s.bb[0] && x < s.bb[2] && z > s.bb[1] && z < s.bb[3] && (s.fn ? s.fn(x, z) : pip2(x, z, s.poly))) return s;
    return null;
  };
  const okS = (x, z, r) => here(x, z) && at(f, f.Ra, x, z) > r && at(f, f.Rc, x, z) > r && at(f, f.W, x, z) > .6 && !special(x, z)?.bare;
  for (const e of f.E) {
    if (e.cls > 7 || e.custom) continue;
    const R = new Rng(e.i * 31 + 9),
      big = e.cls <= 4,
      hn = hash(e.name, 5),
      [ca] = clear(city, e, e.a),
      [cb] = clear(city, e, e.b),
      s0 = ca + 3,
      s1 = e.L - cb - 3,
      span = s1 - s0,
      Z = style(city, e),
      dir = facing(city, e, Z);
    // trees along the kerb
    if (e.cls <= 6 && !e.h && span > 4)
      for (const s of [1, -1]) {
        const sw = s > 0 ? e.swR : e.swL;
        if (sw < 1.5) continue;
        const kind = Z.tr[s * dir > 0 ? 0 : 1], step = Z.ts || 10.5, p = Z.tp;
        if (kind == null) continue;
        for (let q = s0 + step * .3, k = 0; q < s1; q += step, k++) {
          if (hash(e.i, s, k, 7) > p || busAt(e, s, q)) continue;
          const a = pointAt(e, q), off = (e.hw + .95) * s, x = a.x - a.uz * off, z = a.z + a.ux * off;
          if (!okS(x, z, .55) || houseAt(city, x, z, .5) !== -1) continue;
          const sz = Z.tz * (.88 + hash(e.i, k, 3) * .26);
          put(kind, x, .12, z, hash(k, e.i) * 6.28, sz);
          // fallen leaves collect round the trunk and in the gutter
          if (!lod && kind !== M.CAU && hash(e.i, s, k, 21) < .7) {
            const g = hash(e.i, k, s, 22), w = Math.min(sw - .3, .4 + g * 1.6), q2 = (g - .5) * 5, b = pointAt(e, Math.max(0, Math.min(e.L, q + q2)));
            put(M.LEAVES, b.x - b.uz * (e.hw + w) * s, .152, b.z + b.ux * (e.hw + w) * s, g * 6.28, .8 + g * .5);
            if (g > .45) put(M.LEAVES, b.x - b.uz * (e.hw - .45) * s, .02, b.z + b.ux * (e.hw - .45) * s, g * 9, .55);
          }
          if (Z.wb && !lod && kind !== M.CAU && kind !== M.BONG)
            whitewash(m, x, z, sz * (kind === M.SAO ? 1.08 : kind === M.BANG ? .82 : 1));
          if (!lod) {
            m.g = G.DETAIL;
            const H = new Frame(m, x, z, a.ux, a.uz);
            m.mat(L.DIRT, [150, 128, 104]);
            H.top(-.5, .5, .168, -.5, .5, 0, 0, .5, .5);
            m.mat(L.CEMENT, [214, 208, 198]);
            for (const [p, q, r, s] of [[-.58, .58, .5, .58], [-.58, .58, -.58, -.5], [-.58, -.5, -.5, .5], [.5, .58, -.5, .5]])
              H.box(p, q, .1, .215, r, s, 'fblrt', .5);
          }
        }
      }
    // lamps
    if (e.med > 1.7 && !e.h && Z.ml) { } else if (Z.lp === 'slim' && !e.h && !e.med) {
      for (let q = Math.max(6, ca), k = 0; q < e.L - Math.max(4, cb); q += 21, k++) {
        const s = dir, a = pointAt(e, q), off = (e.hw + .4) * s, x = a.x - a.uz * off, z = a.z + a.ux * off;
        if (!here(x, z) || at(f, f.Ra, x, z) < .2 || underBridge(spans, x, z, .12, .6)) continue;
        const rot = Math.atan2(a.uz * s, -a.ux * s);
        put(M.LAMPS, x, .12, z, rot);
        lights.push(x + Math.sin(rot) * 1.4, 6.5, z + Math.cos(rot) * 1.4, 1, .82, .58, 15, 0);
      }
    } else if (big || e.cls === 5 || !Z.wr && e.cls === 6)
      for (let q = Math.max(6, ca), k = 0; q < e.L - Math.max(4, cb); q += e.med ? 24 : 17, k++) {
        const s = e.med ? 1 : k & 1 ? 1 : -1,
          a = pointAt(e, q),
          off = (e.hw + (e.h && a.y > .6 ? .95 : .45)) * s,
          x = a.x - a.uz * off,
          z = a.z + a.ux * off;
        if (!here(x, z) || (a.y < .3 && (at(f, f.Ra, x, z) < .3 || underBridge(spans, x, z, .12, .6)))) continue;
        const rot = Math.atan2(a.uz * s, -a.ux * s), y = a.y > .3 ? a.y + .2 : .12;
        put(M.LAMPA, x, y, z, rot);
        lights.push(x + Math.sin(rot) * 2.3, y + 8.4, z + Math.cos(rot) * 2.3, 1, .74, .44, e.med ? 20 : 16, 0);
      }
    // poles and wires
    if ((e.cls >= 4 && !e.med || Z.wr === 2) && e.cls <= 7 && !e.h && e.L > 9 && e.dens > .12 && Z.wr && (!e.med || e.swR > 1)) {
      const lane = e.cls === 7,
        n = Math.max(1, Math.round(e.L / (lane ? 26 : 31))),
        P = [],
        off = lane ? -(e.hw - .12) : e.med ? e.hw + .42 : -(e.hw + (e.swL > 1 ? .42 : .3)),
        NW = Z.wr === 2 ? 9 : 5;
      for (let k = 0; k <= n; k++) {
        const q = clamp(e.L * k / n, Math.min(e.L * .4, ca * .7 + .6), e.L - Math.min(e.L * .4, cb * .7 + .6)),
          a = pointAt(e, q);
        P.push([a.x - a.uz * off, a.z + a.ux * off, Math.atan2(-a.uz, a.ux), a]);
      }
      P.forEach(([x, z, r, a], k) => {
        if (!here(x, z) || underBridge(spans, x, z, 0, .6)) return;
        if (at(f, f.Ra, x, z) < .12 && !lane) return;
        if (k === n && city.node[e.b].length === 2) return;
        put(hash(e.i, k) < .1 && !lane ? M.POLET : M.POLE, x, 0, z, r + Math.PI, lane ? .86 : 1);
        if (lane || !big && e.cls === 6) {
          lights.push(x + a.uz * -1.1, 6, z + a.ux * 1.1, .86, .84, .8, lane ? 9 : 14, 0);
          if (!lod) {
            m.g = G.DETAIL;
            m.mat(L.WHITE, [255, 250, 236], F.SIGN, 255);
            const H = new Frame(m, x, z, -a.uz, a.ux);
            H.box(-.1, .1, 5.95, 6.05, .3, .95, 'flrtu');
            m.mat(L.METAL, [150, 150, 150]);
            H.box(-.02, .02, 6.02, 6.07, 0, .4, 'flrtu');
          }
        }
      });
      if (!lod)
        for (let k = 1; k < P.length; k++) {
          const [ax, az, , A] = P[k - 1], [bx, bz, , B] = P[k];
          if (!here((ax + bx) / 2, (az + bz) / 2)) continue;
          if (underBridge(spans, ax, az, 0, .6) || underBridge(spans, bx, bz, 0, .6) ||
              underBridge(spans, (ax + bx) / 2, (az + bz) / 2, 0, .6)) continue;
          const sc = lane ? .86 : 1;
          m.g = G.DETAIL;
          m.mat(L.WHITE, [34, 34, 38]);
          for (const u of [-.9, -.3, .3, .9])
            wire(m, [ax - A.uz * u, 8.8 * sc, az + A.ux * u], [bx - B.uz * u, 8.8 * sc, bz + B.ux * u], .4, .011);
          m.mat(L.WHITE, [20, 20, 22]);
          for (let q = 0; q < NW; q++) {
            const u = .16 + (q % 3) * .07, y = (6.7 - q * (NW > 5 ? .14 : .24)) * sc;
            wire(m, [ax - A.uz * u, y, az + A.ux * u], [bx - B.uz * u, y + R.r(-.1, .1), bz + B.ux * u], R.r(.45, 1.05), q === 2 ? NW > 5 ? .05 : .03 : NW > 5 && q % 3 === 0 ? .03 : .017);
          }
          for (let q = 0; q < 3; q++) {
            const g = pointAt(e, clamp(e.L * k / n + R.r(-11, 11), 0, e.L)),
              o = off - (lane ? .25 : e.swL * .82) * 1,
              hx = g.x - g.uz * o,
              hz = g.z + g.ux * o;
            if (houseAt(city, hx, hz, 1.6) >= 0) wire(m, [bx, 6.3 * sc, bz], [hx, R.r(3.9, 4.6), hz], .35, .014, 4);
            const o2 = e.hw + (lane ? .1 : e.swR * .94), ix = g.x - g.uz * o2, iz = g.z + g.ux * o2;
            if (q && houseAt(city, ix, iz, 1.6) >= 0) wire(m, [bx, 6.4 * sc, bz], [ix, R.r(4.1, 4.8), iz], .5, .014, 5);
          }
        }
    }
    if (!lod && !e.h && span > 5)
      street(city, t, f, m, e, { put, here, lights, okS, s0, s1, ca, cb, hn, big, Z, dir });
    if (!e.link) median(city, e, Z, f, m, lod, { put, here, lights });
    if (!lod && Z.ar && !e.h && span > 20) arches(city, e, Z, m, here, s0, s1, lights);
    if (lod || e.h || span < 5) continue;
    // life on the pavement: parked bikes, carts, tables, bins, pots
    if (e.cls <= 6)
      for (const s of [1, -1]) {
        const sw = s > 0 ? e.swR : e.swL;
        if (sw < 1.6) continue;
        for (let q = s0; q < s1; q += R.r(5, 9)) {
          const a = pointAt(e, q),
            n = R.n(),
            pt = (d, o = 0) => [a.x - a.uz * (e.hw + d) * s + a.ux * o, a.z + a.ux * (e.hw + d) * s + a.uz * o],
            face = Math.atan2(a.uz * s, -a.ux * s);
          if (busAt(e, s, q)) continue;
          const D = e.dens;
          if (n < .46 * D + .06) {
            const k = 2 + R.i(sw > 2.6 ? 6 : 3), d = sw - (sw > 2.6 ? 1.35 : 1.0), al = R.chance(.75);
            for (let i = 0; i < k; i++) {
              const [x, z] = pt(d, (i - k / 2) * .72);
              if (!okS(x, z, .8) || houseAt(city, x, z, .55) !== -1) continue;
              put(parkBike(R.n()), x, .15, z, face + (al ? 0 : Math.PI) + .5 * s + R.r(-.08, .08), R.r(.96, 1.03), R.pick(BIKECOL));
            }
          } else if (n < .55 && sw > 2.4) {
            const [x, z] = pt(sw * .42);
            if (okS(x, z, .8) && houseAt(city, x, z, .8) === -1) {
              put(M.CART, x, .15, z, face, 1);
              lights.push(x, 2.2, z, 1, .8, .55, 6, 1);
            }
          } else if (n < .64 && sw > 2.4) {
            for (let i = 0; i < 2 + R.i(2); i++) {
              const [x, z] = pt(sw * .5, i * 1.9);
              if (okS(x, z, .9) && houseAt(city, x, z, .6) === -1)
                put(R.chance(.4) ? M.PARASOL : M.TABLE, x, .15, z, R.n() * 6, 1, R.pick(UMB));
            }
            const [x, z] = pt(sw - .5, -1.5);
            if (okS(x, z, .5) && houseAt(city, x, z, .3) === -1) put(M.ICEBOX, x, .15, z, face + R.r(-.3, .3));
          } else if (n < .68) {
            const [x, z] = pt(.5);
            if (okS(x, z, .3)) put(M.BIN, x, .15, z, face);
          } else if (n < .74) {
            // odds and ends left by the shops
            const c = R.i(6), [x, z] = pt(c === 2 ? .6 : sw - .5);
            if (okS(x, z, .5) && houseAt(city, x, z, .28) === -1)
              for (let i = 0; i < 1 + R.i(3); i++) {
                const [u, v] = pt((c === 2 ? .6 : sw - .5) - R.n() * .25, i * .56);
                put([M.CARTON, M.JUG, M.BAG, M.CHAIR, M.GAS, M.CARTON][c], u, .15, v, face + (c === 3 ? 0 : R.r(-.5, .5)), R.r(.94, 1.06), c === 3 ? R.pick([0xb8322a, 0x2a62a8, 0x2b7d52]) : 0xffffff);
              }
          } else if (n < .84) {
            const [x, z] = pt(sw - .35);
            if (okS(x, z, .6) && houseAt(city, x, z, .1) === -1)
              for (let i = 0; i < 1 + R.i(3); i++) {
                const [u, v] = pt(sw - .35, i * .6);
                put(M.POT, u, .15, v, i, R.r(.8, 1.2));
              }
          }
        }
      }
    if (e.cls === 7 || e.cls === 8)
      for (const s of [1, -1])
        for (let q = s0 + R.r(0, 5); q < s1; q += R.r(3.5, 9)) {
          const a = pointAt(e, q), pt = o => [a.x - a.uz * o * s, a.z + a.ux * o * s];
          let o = e.hw * .5;
          for (; o < e.hw + 4; o += .25) if (houseAt(city, ...pt(o), 0) !== -1) break;
          const room = o - e.hw, n = R.n(), [x, z] = pt(o - .42);
          if (room > 4 || room < .15 || !here(x, z)) continue;
          const along = Math.atan2(a.ux, a.uz);
          if (n < .4 && room > .55) put(parkBike(R.n()), ...[pt(o - .5)[0], .02, pt(o - .5)[1]], along + (R.chance(.5) ? Math.PI : 0) + R.r(-.12, .12), R.r(.96, 1.03), R.pick(BIKECOL));
          else if (n < .62) put(R.chance(.5) ? M.BONSAI : M.POT, x, .02, z, n * 9, R.r(.8, 1.15));
          else if (n < .72 && room > .6) put(M.CRATES, x, .02, z, along, .85);
          else if (n < .745 && room > .5) put([M.CARTON, M.BAG, M.BALLP, M.CHAIR][n * 1000 & 3], x, .02, z, n * 90, 1, 0xb8322a);
          else if (n < .78 && room > .6) put(M.BIN, x, .02, z, along + Math.PI / 2);
        }
    if (e.cls <= 5 && e.hw > 3.6)
      for (let q = s0 + 6; q < s1 - 4; q += R.r(18, 46)) {
        if (R.chance(.45)) continue;
        const a = pointAt(e, q), o = e.hw - 1.05, x = a.x - a.uz * o, z = a.z + a.ux * o;
        if (here(x, z) && at(f, f.Ra, x, z) < -.75)
          put(parkCar(R.n()), x, .01, z, Math.atan2(a.ux, a.uz), 1, R.pick(CARCOL));
      }
  }
  // lawns, orchards, river banks
  const { NX, X0, Z0, T } = city, LC = city.h.LC, ci = Math.round((f.x0 - X0) / LC), cj = Math.round((f.z0 - Z0) / LC);
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 16; i++) {
      const ty = city.land[(cj + j) * city.h.LW + ci + i];
      if (ty === 3) continue;
      const n = ty === 0 || ty === 4 ? 3 : 1;
      for (let k = 0; k < n; k++) {
        const h = hash(ci + i, cj + j, k),
          h2 = hash(cj + j, ci + i, k, 3),
          x = f.x0 + (i + h) * LC,
          z = f.z0 + (j + h2) * LC,
          r = hash(ci + i, cj + j, k, 11),
          sp = special(x, z);
        if (sp?.bare) continue;
        const S = at(f, f.S, x, z), W = at(f, f.W, x, z);
        if (S < 1.6 || W < .8) {
          if (W > -2.4 && W < .3 && (ty === 0 || ty === 4) && r < .8 && S > 3 && Math.max(at(f, f.W, x + 5, z), at(f, f.W, x - 5, z), at(f, f.W, x, z + 5), at(f, f.W, x, z - 5)) > .8) put(M.NIPA, x, -.75, z, h * 6, .75 + h2 * .4);
          continue;
        }
        if (ty === 1 || ty === 5 || ty === 6) {
          if (r > (ty === 1 ? .1 : .16) || S < 2.6 || houseAt(city, x, z, 1.3) !== -1) continue;
          put([M.FRUIT, M.CAU, M.BONG, M.BANANA, M.COCO, M.FRUIT][h * 6 | 0], x, 0, z, h2 * 6, .7 + h2 * .35);
          continue;
        }
        if (houseAt(city, x, z, ty === 2 ? 2 : 1.2) !== -1) continue;
        if (ty === 2) {
          if (r < .42)
            put([M.SAO, M.BANG, M.ME, M.PHUONG, M.ROYAL, M.COCO, M.SAO][h * 7 | 0], x, 0, z, h2 * 6, .75 + h2 * .3);
          else if (r < .62)
            put([M.BUSH, M.BONG, M.FLOWERBED, M.BALL][h2 * 4 | 0], x, 0, z, h * 6, .9 + h * .4);
          continue;
        }
        const g = noise2(x * .013, z * .013);
        if (ty === 7) { // empty plot: clumps of bushes, a few trees that seeded themselves
          const q = noise2(x * .045 + 7, z * .045);
          if (r < .06 + q * .3) put(q > .55 ? [M.SHRUB, M.BANANA, M.SHRUB, M.FRUIT, M.BUSH, M.SHRUB][h * 6 | 0] : [M.SHRUB, M.COCO, M.BUSH, M.ME][h * 4 | 0], x, 0, z, h2 * 6, .75 + h2 * .5);
          continue;
        }
        if (r > (ty === 4 ? .86 : .62)) continue;
        const c = h * 10 + g * 5 | 0;
        put([M.FRUIT, M.BANANA, M.FRUIT, M.COCO, M.FRUIT, M.BANANA, M.ME, M.COCO, M.CAU, M.FRUIT, M.COCO, M.BANANA, M.FRUIT, M.FRUIT, M.ME, M.COCO][c & 15], x, 0, z, h2 * 6, .8 + h2 * .45);
      }
    }
  junctions(city, t, f, m, put, here, lights, lod);
}
// what makes a street look lived in: signs, stands, plants, flags, banners, strings of bulbs
function street(city, t, f, m, e, { put, here, lights, okS, s0, s1, hn, Z, dir }) {
  const R = new Rng(e.i * 57 + 3),
    D = e.dens,
    free = (x, z, r, p) => okS(x, z, r) && houseAt(city, x, z, p) === -1,
    at2 = (q, s, d) => {
      const a = pointAt(e, q);
      return [a.x - a.uz * (e.hw + d) * s, a.z + a.ux * (e.hw + d) * s, Math.atan2(a.uz * s, -a.ux * s), a];
    };
  if (e.cls > 6) return;
  for (const s of [1, -1]) {
    const sw = s > 0 ? e.swR : e.swL;
    if (sw < 1.5) continue;
    for (let q = s0 + R.r(1, 5), k = 0; q < s1; q += R.r(4, 7.5) / (.45 + D), k++) {
      const n = R.n(), g = R.n();
      if (busAt(e, s, q)) continue;
      if (Z.fr && R.n() < Z.fr) {
        const [x, z, a] = at2(q, s, sw * .5);
        if (free(x, z, .9, .9)) {
          put(M.FRUITS, x, .15, z, a, 1, UMB[hash(e.i, k, s, 41) * 6 | 0]);
          if (g < .4) {
            const [u, v] = at2(q + 1.6, s, sw * .45);
            if (free(u, v, .9, .6)) put(M.PARASOL, u, .15, v, g * 9, .9, UMB[g * 14 | 0] ?? UMB[1]);
          }
        }
      } else if (n < .22) {
        const [x, z, a] = at2(q, s, sw - .55);
        if (R.n() < Z.brd && free(x, z, .7, .15)) put(g < .5 ? M.BOARD : M.BOARD2, x, .15, z, a + R.r(-.5, .5));
      } else if (n < .42 && sw > 2.2) {
        const [x, z, a] = at2(q, s, sw * .45);
        if (R.n() < Z.stl && free(x, z, 1.0, 1.0)) {
          put(g < .2 ? M.FRUITS : M.CAFE, x, .15, z, a, 1, UMB[hash(e.i, k, s, 41) * 6 | 0]);
          lights.push(x, 1.9, z, 1, .82, .55, 6.5, 1);
          if (g > .2) {
            const [u, v] = at2(q + 2.1, s, sw * .55);
            if (free(u, v, .9, .6)) put(M.TABLE, u, .15, v, g * 9);
          }
        }
      } else if (n < .62) {
        const [x, z, a] = at2(q, s, sw - .42);
        if (R.n() < Z.pot && free(x, z, .6, .12))
          put(e.name % 3 ? [M.POT, M.PLANTER][e.name % 2] : M.BONSAI, x, .15, z, e.name % 3 && e.name % 2 ? a : g * 6, .8 + g * .35);
      } else if (n < .72) {
        const [x, z, a] = at2(q, s, sw - .4);
        if (free(x, z, .6, .12)) put(M.CRATES, x, .15, z, a, 1);
      } else if (n < .79 && sw > 2) {
        const [x, z, a] = at2(q, s, .8);
        if (free(x, z, .5, .4)) put(M.TROUGH, x, .15, z, a);
      } else if (n < .83 && D > .3) {
        const [x, z, a] = at2(q + 1.3, s, .55);
        if (okS(x, z, .3)) put(g < .5 ? M.HYDRANT : M.CABINET, x, .15, z, a);
      } else if (n < .87) {
        const [x, z] = at2(q, s, g < .5 ? -.3 : sw * .6);
        if (at(f, f.W, x, z) > .6 && here(x, z)) put(M.CAN, x, g < .5 ? .02 : .15, z, g * 40, 1, [0xc02a22, 0x1f7a44, 0x2460b4, 0xd8a028][g * 4 | 0]);
      } else if (n < .90 && e.cls <= 5) {
        for (let i = 0; i < 3; i++) {
          const [x, z] = at2(q + i * 1.7, s, -.7);
          if (here(x, z) && at(f, f.Ra, x, z) < -.4) put(M.CONEP, x, .01, z, g * 6 + i);
        }
      }
      // new year flags by the doors
      if (k % 3 === 1 && D > .35 && hash(e.i, k, s, 31) < .55) {
        const [x, z, a] = at2(q, s, sw - .06);
        if (here(x, z) && houseAt(city, x, z, .5) !== -1 && houseAt(city, x, z, -.1) === -1) put(M.FLAGV, x, 3.05, z, a, .8);
      }
      if (k % 6 === 2 && D > .3) {
        const [x, z, , a] = at2(q, s, .32);
        if (okS(x, z, .2))
          put(g < .6 ? M.SIGNP : M.SIGNS, x, .15, z, Math.atan2(-a.ux * s, -a.uz * s));
      }
    }
  }
  // a bus shelter on the wide avenues
  if (e.cls <= 3 && !e.h && e.L > 90)
    for (const s of [1, -1]) {
      const sw = s > 0 ? e.swR : e.swL, q = e.L * (s > 0 ? .62 : .36), [x, z, a] = at2(q, s, Math.min(sw - .5, 1.25));
      if (sw > 2.4 && [-1.8, 0, 1.8].every(o => { const [u, v] = at2(q + o, s, 1.25); return free(u, v, .7, .5); })) put(M.BUSSTOP, x, .15, z, a);
    }
  // walk signs by the crossings
  if (e.cls <= 4 && D > .4)
    for (const [q, s] of [[s0 + 3.6, -1], [s1 - 3.6, 1]]) {
      const [x, z, , a] = at2(q, s, .3);
      if (okS(x, z, .15)) put(M.SIGNW, x, .15, z, Math.atan2(a.ux * -s, a.uz * -s));
    }
  if (Z.pk)
    for (let q = s0 + 3; q < s1 - 3; q += R.r(9, 20)) {
      const s = dir, n = 4 + R.i(7);
      for (let i = 0; i < n; i++) {
        const [x, z, a] = at2(q + i * .78, s, -.95);
        if (here(x, z) && at(f, f.Ra, x, z) < -.4)
          put(parkBike(R.n()), x, .01, z, a + .75, R.r(.96, 1.03), R.pick(BIKECOL));
      }
      q += n * .78;
    }
  if (hash(e.name, 21) > .4) return;
  if (e.cls < 3 || D < .32 || e.med > 1) {
    if (e.med > 1 && D > .3 && e.a < e.b) flags(20, 1);
    return;
  }
  flags(24, 0);
  function flags(st, md) {
    for (let q = s0 + 6, k = 0; q < s1 - 3; q += st, k++) {
      const s = md ? 1 : k & 1 ? 1 : -1, sw = s > 0 ? e.swR : e.swL;
      if (!md && sw < .8) continue;
      const [x, z, , a] = at2(q, s, .36);
      if (!here(x, z) || at(f, f.Ra, x, z) < .15) continue;
      m.g = G.SOLID;
      m.mat(L.WHITE, [226, 226, 222]);
      m.cyl(x, .1, z, .028, 3.9, .022, 5, true);
      m.g = G.DETAIL;
      m.mat(L.STREET, [255, 255, 255], F.SIGN | F.SWAY, 20);
      const n = 3, w = 1.15, dx = a.ux * w / n, dz = a.uz * w / n;
      for (let i = 0; i < n; i++) {
        const u = .002 + .242 * i / n, v = .002 + .242 * (i + 1) / n, y0 = 3.05 - i * .05, y1 = 3.82 - i * .05;
        m.sw = 0;
        const P = [[x + dx * i, y0, z + dz * i], [x + dx * (i + 1), y0 - .05, z + dz * (i + 1)], [x + dx * (i + 1), y1 - .05, z + dz * (i + 1)], [x + dx * i, y1, z + dz * i]];
        m.sw = 10 + i * 9;
        m.quad(...P[0], ...P[1], ...P[2], ...P[3], u, .085, v, .243);
        m.quad(...P[1], ...P[0], ...P[3], ...P[2], v, .085, u, .243);
      }
      m.sw = 0;
    }
  }
  // banner across the road, then strings of bulbs on the livelier streets
  const mid = (s0 + s1) / 2,
    W2 = e.hw + .5,
    over = (q, y, fn) => {
      const a = pointAt(e, q);
      if (!here(a.x, a.z)) return;
      fn(a, [a.x - a.uz * W2, y, a.z + a.ux * W2], [a.x + a.uz * W2, y, a.z - a.ux * W2]);
    };
  if (s1 - s0 > 46 && hash(e.i, 77) < .5)
    over(mid, 6.3, (a, A, B) => {
      m.g = G.SOLID;
      m.mat(L.METAL, [150, 154, 158]);
      for (const P of [A, B]) m.cyl(P[0], 0, P[2], .05, 6.4, .04, 5, true);
      m.g = G.DETAIL;
      m.mat(L.WHITE, [30, 30, 32]);
      wire(m, A, B, .12, .012, 4);
      const w = Math.min(W2 - .4, 4), v0 = hash(e.i, 5) < .7 ? .127 : .006, v1 = v0 + .115;
      m.mat(L.STREET, [255, 255, 255], F.SIGN, 70);
      for (const s of [1, -1]) {
        const H = new Frame(m, a.x + a.ux * .01 * s, a.z + a.uz * .01 * s, a.ux * s, a.uz * s);
        H.front(-w, w, 6.15 - w * .32, 6.15, 0, .256, v0, .994, v1);
      }
    });
  if (Z.bulb && e.cls >= 4) {
    const C = [[255, 206, 120], [255, 120, 90], [120, 220, 255], [255, 206, 120], [150, 255, 160]];
    for (let q = s0 + 5, k = 0; q < s1 - 3; q += 11, k++)
      over(q, 5.7, (a, A, B) => {
        const e2 = pointAt(e, Math.min(e.L, q + (k & 1 ? 5 : -5)));
        B = [e2.x + e2.uz * W2, 5.7, e2.z - e2.ux * W2];
        m.g = G.DETAIL;
        m.mat(L.WHITE, [26, 26, 28]);
        const n = Math.round(W2 * 2 / .75);
        wire(m, A, B, .55, .01, 6);
        for (let i = 1; i < n; i++) {
          const u = i / n,
            x = A[0] + (B[0] - A[0]) * u,
            z = A[2] + (B[2] - A[2]) * u,
            y = 5.7 - .55 * 4 * u * (1 - u) - .09,
            r = .065;
          m.mat(L.WHITE, C[(i + k) % 5], F.SIGN, 255);
          const N = [[r, 0], [0, r], [-r, 0], [0, -r]].map(([p, o]) => m.v(x + p, y, z + o, p / r, 0, o / r, .5, .5)),
            T = m.v(x, y + r, z, 0, 1, 0, .5, .5),
            O = m.v(x, y - r * 1.2, z, 0, -1, 0, .5, .5);
          for (let j = 0; j < 4; j++) {
            m.tri(T, N[(j + 1) % 4], N[j]);
            m.tri(O, N[j], N[(j + 1) % 4]);
          }
        }
        lights.push(a.x, 6, a.z, 1, .76, .5, 14, 0);
      });
  }
}
function junctions(city, t, f, m, put, here, lights, lod) {
  const seen = new Set(), pl = city.plates ||= new Map(plateList(city).map((n, i) => [n, i]));
  for (const e0 of f.E)
    for (const nd of [e0.a, e0.b]) {
      if (seen.has(nd)) continue;
      seen.add(nd);
      const N = city.node[nd];
      if (N.length < 3) continue;
      const e = N[0], end = e.a === nd ? 0 : e.n - 1, x = e.x[end], z = e.z[end];
      if (!here(x, z)) continue;
      {
        let d = 0, w = 0;
        for (const q of N) if (q.cls <= 6 && !q.h) {
          d = Math.max(d, q.dens);
          w = Math.max(w, q.hw);
        }
        if (w && d > .25) lights.push(x, 8.5, z, 1, .76, .48, 12 + w * 1.1, 0);
        if (lod) continue;
      }
      const arms = [];
      for (const q of N) {
        if (q.cls > 7 || q.h || q.custom) continue;
        const at0 = q.a === nd, i = at0 ? 0 : q.n - 1, p = pointAt(q, at0 ? Math.min(q.L, 9) : Math.max(0, q.L - 9));
        const dx = p.x - q.x[i], dz = p.z - q.z[i], l = Math.hypot(dx, dz) || 1;
        arms.push({ e: q, a: Math.atan2(dz, dx), dx: dx / l, dz: dz / l, out: at0 });
      }
      if (arms.length < 2) continue;
      arms.sort((p, q) => p.a - q.a);
      const nm = new Set(arms.map(q => q.e.name).filter(Boolean));
      if (nm.size >= 2) {
        let best = null;
        arms.forEach((p, i) => {
          const q = arms[(i + 1) % arms.length];
          let g = q.a - p.a;
          if (g <= 0) g += 6.2832;
          if (p.e.name === q.e.name || g > 2.7 || g < .6) return;
          const w = Math.abs(g - 1.57);
          if (!best || w < best.w) best = { p, q, a: p.a + g / 2, w };
        });
        if (best) {
          let r = 3, X, Z;
          for (; r < 24; r += .4) {
            X = x + Math.cos(best.a) * r;
            Z = z + Math.sin(best.a) * r;
            if (Math.min(at(f, f.Ra, X, Z), at(f, f.Rc, X, Z)) > .55) break;
          }
          if (r < 24 && here(X, Z)) {
            m.g = G.DETAIL;
            m.mat(L.METAL, [170, 176, 180]);
            m.cyl(X, 0, Z, .035, 3.05, .035, 6, true);
            [best.p, best.q].forEach((p, i) => {
              const id = pl.get(city.names[p.e.name]);
              if (id == null) return;
              const H = new Frame(m, X, Z, -p.dz, p.dx), y = 2.62 - i * .28, c = id & 1, rw = (id & 15) >> 1;
              m.mat(L.PLATE0 + (id >> 4), [255, 255, 255], F.SIGN, 30);
              H.front(-.06, .98, y, y + .26, .03, c * .5, (7 - rw) / 8, c * .5 + .5, (8 - rw) / 8);
              H.back(-.06, .98, y, y + .26, .015, c * .5, (7 - rw) / 8, c * .5 + .5, (8 - rw) / 8);
            });
          }
        }
      }
      if (arms.filter(q => q.e.hw >= 3 && q.e.cls <= 4).length >= 3 && arms.some(q => q.e.dens > .4))
        for (const p of arms) {
          if (p.e.cls > 4 || p.e.hw < 3 || (p.e.ow && p.out)) continue;
          const o = p.e.hw + .5, d = clear(city, p.e, nd)[0] + 2.6, X = x + p.dx * d + p.dz * o, Z = z + p.dz * d - p.dx * o;
          if (here(X, Z) && at(f, f.Ra, X, Z) > .2) put(M.TLIGHT, X, .12, Z, Math.atan2(-p.dz, p.dx), .92);
        }
    }
}
export function tile(city, t, lod) {
  const f = fields(city, t, lod ? 129 : 257, lod ? 1 : .5),
    cx = f.x0 + 64,
    cz = f.z0 + 64,
    m = new MB(cx, cz, 100, lod ? 8192 : 49152),
    land = new MB(cx, cz, 100, 512),
    inst = [],
    lights = [],
    ty = city.tileType?.(t);
  LIGHTS.length = INSIDE.length = 0;
  ground(city, f, m, land, lod);
  if (!lod) {
    kerbs(city, f, m);
    paint(city, t, f, m);
  }
  bridges(city, t, f, m, lod);
  freshSigns();
  for (const i of city.tB[t] || [])
    if (!city.skip?.has(i)) building(city, i, m, lod, at(f, f.W, city.bx[i], city.bz[i]) < 1, f);
  for (const g of city.tG[t] || []) if (!city.skipG?.has(g.i)) shapedBuilding(g, m, lod);
  const g = sub(f);
  const spans = bridgeSpans(city, t);
  dress(city, t, g, m, lod, inst, lights, spans);
  promenade(city, t, g, m, lod, inst, lights, houseAt);
  caiRangTile(city, t, m, lod, inst, lights);
  for (const p of city.plant?.get(t) || []) if (!lod || p[0] < 20) inst.push(...p);
  for (let i = 0, q = city.plantL || []; i < q.length; i += 8)
    if (city.tileOf(q[i], q[i + 2]) === t) lights.push(...q.slice(i, i + 8));
  for (const v of LIGHTS) lights.push(v);
  for (const v of INSIDE) inst.push(v);
  if (spans.length) {
    let n = 0;
    for (let i = 0; i < inst.length; i += 8) {
      const id = inst[i], x = inst[i + 1], y = inst[i + 2], z = inst[i + 3];
      const pad = id <= M.CONE ? Math.min(5, 3.25 * inst[i + 5]) :
        KEEP.has(id) || id === M.TLIGHT || id === M.BONSAI || id === M.PLANTER ? .6 : 0;
      if (pad && underBridge(spans, x, z, y <= .2 ? 0 : y, pad)) continue;
      if (n !== i) for (let j = 0; j < 8; j++) inst[n + j] = inst[i + j];
      n += 8;
    }
    inst.length = n;
  }
  m.orient();
  return { t, lod, m: m.out(), land: land.out(), inst: new Float32Array(inst), lights: new Float32Array(lights) };
}
