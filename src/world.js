// Streams map tiles from the workers and answers "what is around here" questions.
import { airportPavementFloor } from './airfield.js';
import { terminalFloor, terminalBlocked, terminalFlightBlocked } from './airportterminal.js';
import { PARKED, AUTO } from './fleet.js';
import { segDist } from './util.js';
import { bridgeShoulder, roadSample } from './bridges.js';
import { houseAt } from './tilegen.js';
import { pip2, bulge, LOTUS_AT, GAPS } from './places.js';
import { sd } from './sites.js';
import { roomAt, bump, Y0 } from './rooms.js';
import { pdpAccess } from './phandinhphung.js';
import { memorialAccess } from './ninhkieu.js';
import { inCamp, campLocal } from './camp.js';
import { sportsFloor } from './sports.js';
import { venueFloor } from './localvenues.js';
import { cornerFloor } from './cornerdata.js';
const SIZE = {
  20: .16,
  21: .2,
  22: .2,
  23: .24,
  24: [.8, .3],
  25: .28,
  26: [.3, .85],
  27: [.3, .85],
  28: [.9, 2.1],
  29: [.8, .4],
  30: .5,
  31: .5,
  32: [.9, .45],
  33: .25,
  34: .14,
  40: [1.3, .9],
  42: [1, 2.5],
  66: .18,
  92: .22,
  99: .15,
  103: [.3, .2],
  104: .17,
  107: .15,
  108: [.56, .22],
  109: [.46, .26],
  110: [1.75, .12],
  67: .12,
  ...Object.fromEntries(PARKED.map(([k, id, c]) => [id, c ? [AUTO[k].w + .05, AUTO[k].L + .05] : [.3, .85]]))
};
export class World {
  constructor(city, R, make, n, buf, airport) {
    this.city = city;
    this.R = R;
    this.vers = [0, 0, 0, 0, 0];
    this.cam = [0, 0, 0];
    this.T = new Map();
    this.marks = [];
    this.extra = null;
    this.mask = new Uint8Array(city.NX * city.NZ);
    this.maskDirty = false;
    this.done = [];
    this.busy = 0;
    this.pend = new Set();
    this.w = [];
    const add = (i, local) => {
      const w = make(local);
      w.jobs = 9;
      w.onmessage = e => {
        w.ok = true;
        this.msg(w, e.data);
      };
      w.onerror = e => {
        console.warn('worker', e.message || 'blocked');
        if (!w.ok && !local) {
          this.w = this.w.filter(q => q !== w);
          if (i === 0) add(0, true);
        }
      };
      w.postMessage({ city: buf.slice(0), marks: i === 0, airport: i === 0 ? airport : undefined });
      this.w.push(w);
    };
    for (let i = 0; i < n; i++) add(i);
    this.t0 = 0;
  }
  msg(w, d) {
    if (d.ready) {
      w.jobs = 0;
      return;
    }
    if (d.marks) {
      this.marks = d.marks.list.map(o => ({ m: this.R.mesh(o), x: o.cx, y: (o.y0 + o.y1) / 2, z: o.cz, r: o.rad, max: o.max, name: o.name }));
      const S = d.marks.solids;
      this.solids = S;
      this.floors = d.marks.floors;
      const L = d.marks.lights;
      if (L.length) this.markLights = this.R.instSet(L);
      this.bump();
      this.marksReady = true;
      return;
    }
    w.jobs--;
    this.done.push(d);
  }
  bump(x, z, r = 0, far) {
    const R = [14, 48, 180, 700, 420], c = this.cam;
    for (let k = 0; k < 5; k++)
      if (x == null || Math.hypot(x - c[0], z - c[2]) - r < R[k] * 1.3 + 12 && !(far && k < 2)) this.vers[k]++;
  }
  key(t, l) { return t * 2 + l; }
  update(cam, dir, q) {
    const c = this.city, T = c.T, now = performance.now();
    let n = 0;
    const t1 = now;
    this.cam = cam;
    if (this.done.length > 1) this.done.sort((a, b) => a.lod - b.lod);
    const warm = this.marksReady && this.T.size > 60;
    let left = warm ? this.bud ?? 1.6e6 : 4e7;
    if (warm && (this.skip = (this.skip || 0) + 1) % (this.gap || 1) && this.done.length < 24) n = 99;
    else
      while (this.done.length && (n < 1 || left > 0 && performance.now() - t1 < 3)) {
        const o = this.done.shift();
        left -= o.m.nv * 24;
        this.take(o);
        n++;
      }
    if (now - this.t0 < 120) return;
    this.t0 = now;
    const cx = cam[0],
      cz = cam[2],
      r1 = q.r1,
      r0 = q.r0,
      i0 = Math.max(0, Math.floor((cx - r1 - c.X0) / T)),
      i1 = Math.min(c.NX - 1, Math.floor((cx + r1 - c.X0) / T)),
      j0 = Math.max(0, Math.floor((cz - r1 - c.Z0) / T)),
      j1 = Math.min(c.NZ - 1, Math.floor((cz + r1 - c.Z0) / T)),
      J = [];
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const t = j * c.NX + i,
          x0 = c.X0 + i * T,
          z0 = c.Z0 + j * T,
          dx = Math.max(x0 - cx, 0, cx - x0 - T),
          dz = Math.max(z0 - cz, 0, cz - z0 - T),
          d = Math.hypot(dx, dz);
        if (d > r1) continue;
        const e = this.T.get(t), f = (x0 + 64 - cx) * dir[0] + (z0 + 64 - cz) * dir[2] > -60 ? 1 : 1.8;
        if (!e?.[1] && !this.pend.has(this.key(t, 1))) J.push([d * f + (d < 200 ? 0 : 60), t, 1]);
        if (d < r0 + 30 && !e?.[0] && !this.pend.has(this.key(t, 0))) J.push([d * f * 1.2 + 40, t, 0]);
      }
    J.sort((a, b) => a[0] - b[0]);
    let k = 0;
    for (const w of this.w)
      while (w.jobs < (w.local ? 1 : 3) && k < J.length) {
        const [, t, lod] = J[k++];
        w.jobs++;
        this.pend.add(this.key(t, lod));
        w.postMessage({ t, lod });
      }
    this.left = J.length - k + this.pend.size;
    for (const [t, e] of this.T) {
      const x0 = c.X0 + (t % c.NX) * T,
        z0 = c.Z0 + Math.floor(t / c.NX) * T,
        d = Math.hypot(Math.max(x0 - cx, 0, cx - x0 - T), Math.max(z0 - cz, 0, cz - z0 - T));
      if (e[0] && d > r0 + 190) {
        this.drop(e[0]);
        e[0] = null;
      }
      if (e[1] && d > r1 + 260) {
        this.drop(e[1]);
        e[1] = null;
      }
      if (!e[0] && !e[1]) {
        this.T.delete(t);
        this.mask[t] = 0;
        this.maskDirty = true;
      }
    }
  }
  take(d) {
    const R = this.R, c = this.city, x0 = c.X0 + (d.t % c.NX) * 128, z0 = c.Z0 + Math.floor(d.t / c.NX) * 128, tr = [];
    for (let i = 0; i < d.inst.length; i += 8)
      if (d.inst[i] < 20)
        tr.push(d.inst[i + 1], d.inst[i + 2], d.inst[i + 3], 0, d.inst[i], d.inst[i + 5], 0, d.inst[i + 7]);
    const o = {
      t: d.t,
      lod: d.lod,
      x0,
      z0,
      y0: Math.min(d.m.nv ? d.m.y0 : 0, 0),
      y1: Math.max(d.m.nv ? d.m.y1 : 0, 1),
      m: d.m.nv ? R.mesh(d.m) : null,
      land: d.land.nv ? R.mesh(d.land) : null,
      inst: d.inst,
      trees: tr.length ? R.instSet(new Float32Array(tr)) : null,
      lights: d.lights.length ? R.instSet(d.lights) : null,
      d: 0,
      wet: !!(c.tW[d.t] || c.tC[d.t])
    };
    let e = this.T.get(d.t);
    if (!e) this.T.set(d.t, e = [null, null]);
    e[d.lod] = o;
    this.pend.delete(this.key(d.t, d.lod));
    this.bump(x0 + 64, z0 + 64, 91, !!d.lod);
    if (this.mask[d.t] !== 255) {
      this.mask[d.t] = 255;
      this.maskDirty = true;
    }
  }
  drop(o) {
    const R = this.R;
    if (o.m) R.free(o.m);
    if (o.land) R.free(o.land);
    if (o.trees) R.freeSet(o.trees);
    if (o.lights) R.freeSet(o.lights);
  }
  pick(cam, far, r0) {
    if (this.indoor) return [];
    const L = [];
    for (const e of this.T.values()) {
      const o = e[1] || e[0];
      const d = Math.hypot(Math.max(o.x0 - cam[0], 0, cam[0] - o.x0 - 128), Math.max(o.z0 - cam[2], 0, cam[2] - o.z0 - 128));
      if (d > far) continue;
      const p = d < r0 && e[0] ? e[0] : o;
      p.d = d;
      L.push(p);
    }
    return L.sort((a, b) => a.d - b.d);
  }
  waterNear(cam, P) {
    if (this.indoor) return false;
    for (const e of this.T.values()) {
      const o = e[1] || e[0];
      if (!o.wet) continue;
      const x0 = o.x0 - cam[0], z0 = o.z0 - cam[2];
      if (Math.hypot(x0 + 64, z0 + 64) > 900) continue;
      let ok = true;
      for (const p of P)
        if (p[0] * (p[0] > 0 ? x0 + 128 : x0) + p[1] * (-1.3 - cam[1]) + p[2] * (p[2] > 0 ? z0 + 128 : z0) + p[3] < 0) {
          ok = false;
          break;
        }
      if (ok) return true;
    }
    return false;
  }
  // ---- walking
  cell(x, z) {
    const i = Math.floor(x / 16), j = Math.floor(z / 16), key = i * 65536 + j, M = this.cells ||= new Map();
    let o = M.get(key);
    if (o) return o;
    const cx = (i + .5) * 16, cz = (j + .5) * 16, c = this.city;
    o = { wet: null, E: [], decks: [], S: null, at: null };
    let edge = false;
    const T = new Set([[0, 0], [8, 8], [-8, 8], [8, -8], [-8, -8]].map(q => c.tileOf(cx + q[0] * .999, cz + q[1] * .999)));
    if (T.has(-1) || T.size > 1) edge = true;
    for (const t of T) {
      for (const w of c.tW[t] || [])
        for (const r of w.rings)
          for (let k = 0, n = r.length, p = n - 2; k < n && !edge; p = k, k += 2)
            if (segDist(cx, cz, r[p], r[p + 1], r[k], r[k + 1]) < 11.6) edge = true;
      for (const w of c.tC[t] || [])
        for (let k = 2; k < w.p.length && !edge; k += 2)
          if (Math.abs(segDist(cx, cz, w.p[k - 2], w.p[k - 1], w.p[k], w.p[k + 1]) - w.hw) < 11.6) edge = true;
    }
    if (!edge) o.wet = this.wet0(cx, cz);
    for (const t of T)
      for (const e of c.tE[t] || []) {
        if (e.custom) continue;
        const m = e.hw + (e.h ? bridgeShoulder(e) : Math.max(e.swL, e.swR));
        for (let k = 1; k < e.n; k++) {
          if (segDist(cx, cz, e.x[k - 1], e.z[k - 1], e.x[k], e.z[k]) >= m + 11.6 || o.E.some(q => q[0] === e && q[1] === k)) continue;
          const span = [e, k, m];
          o.E.push(span);
          if (e.h) o.decks.push(span);
        }
      }
    M.set(key, o);
    return o;
  }
  bridgeFloor(x, z, y) {
    let deck = null, best = Infinity;
    for (const [e, k, width] of this.cell(x, z).decks) {
      const [d, height] = roadSample(e, k, x, z);
      if (d > width || !e.br && height < .05) continue;
      const floor = height + (d > e.hw ? .2 : 0);
      // Compare heights first where two decks cross, then prefer the nearer lane.
      const score = Math.abs(y - floor) + (d / width) ** 2 * .16;
      if (floor <= y + 1.12 && score < best) { best = score; deck = floor; }
    }
    return deck;
  }
  wet(x, z) {
    if (this.indoor) return false;
    const o = this.cell(x, z);
    return o.wet ?? this.wet0(x, z);
  }
  wet0(x, z) {
    const c = this.city, t = c.tileOf(x, z);
    if (t < 0) return false;
    if (c.tW[t])
      for (const w of c.tW[t]) {
        let k = false;
        for (const r of w.rings) if (pip2(x, z, r)) k = !k;
        if (k) return true;
      }
    if (c.tC[t])
      for (const w of c.tC[t])
        for (let i = 2; i < w.p.length; i += 2)
          if (segDist(x, z, w.p[i - 2], w.p[i - 1], w.p[i], w.p[i + 1]) < w.hw) return true;
    return false;
  }
  floor(x, z, y) {
    if (this.indoor) return this.indoor.floor(x, z, y);
    const sport = sportsFloor(x, z);
    if (sport != null) return sport;
    const venue = venueFloor(x, z);
    if (venue != null) return venue;
    const corner = cornerFloor(x,z);
    if (corner != null) return corner;
    if (inCamp(x, z)) {
      const [u, v] = campLocal(x, z);
      return u > 29 && u < 59 && v > -111 && v < -84 ? .13 : .06;
    }
    const airport = terminalFloor(x, z, y) ?? airportPavementFloor(x, z);
    if (airport != null) return airport;
    const access = pdpAccess(x, z, y) || memorialAccess(x, z, y);
    if (access && !access.blocked) return access.floor;
    if (roomAt(x, z)) return Y0;
    const c = this.city, b = c.places.deck(x, z, y);
    if (b != null) return b;
    const pr = c.places.pier(x, z);
    if (pr != null) return pr;
    let g = 0, road = false;
    const Q = this.floors;
    if (Q) { // raised floors and steps of the landmarks
      let h = 0;
      for (let i = 0; i < Q.length; i += 7) {
        const dx = x - Q[i], dz = z - Q[i + 1];
        if (dx > 40 || dx < -40 || dz > 40 || dz < -40 || Q[i + 6] < h) continue;
        if (Math.abs(dx * Q[i + 3] - dz * Q[i + 2]) < Q[i + 4] && Math.abs(dx * Q[i + 2] + dz * Q[i + 3]) < Q[i + 5]) h = Q[i + 6];
      }
      if (h > 0) return h;
    }
    const deck = this.bridgeFloor(x, z, y);
    if (deck !== null) return deck;
    for (const [e, k, m] of this.cell(x, z).E) {
      const [d, height, side] = roadSample(e, k, x, z);
      if (d > m || height > .05 || e.br) continue;
      if (d < e.hw) road = true;
      else if (d < e.hw + (side > 0 ? e.swR : e.swL)) g = .15;
    }
    return this.wet(x, z) && !road ? null : road ? 0 : g;
  }
  // moored boats, the ship and boats passing by
  berth(x, z) {
    const c = this.city,
      box = (dx, dz, a, w, l) => {
        const C = Math.cos(a), S = Math.sin(a);
        return Math.abs(dx * C - dz * S) < w && Math.abs(dx * S + dz * C) < l;
      },
      D = { 35: [1.9, 6.8], 36: [2, 7.6], 37: [.9, 3.8], 38: [.7, 2.7], 45: [4.4, 23.5] };
    const t = c.tileOf(x, z);
    for (const [ox, oz] of [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]]) {
      const u = c.tileOf(x + ox, z + oz);
      if ((ox || oz) && u === t) continue;
      const I = this.T.get(u)?.[0]?.inst;
      if (I)
        for (let i = 0; i < I.length; i += 8) {
          const d = D[I[i]];
          if (d && Math.abs(I[i + 1] - x) < 9 && Math.abs(I[i + 3] - z) < 9 && box(x - I[i + 1], z - I[i + 3], I[i + 4], d[0], d[1])) return true;
        }
    }
    const E = this.extra;
    if (E)
      for (let i = 0; i < E.length; i += 8) {
        const d = D[E[i]];
        if (d && Math.abs(E[i + 1] - x) < 25 && Math.abs(E[i + 3] - z) < 25 && box(x - E[i + 1], z - E[i + 3], E[i + 4], d[0], d[1])) return true;
      }
    return false;
  }
  near(x, z) {
    const o = this.cell(x, z), S = this.solids;
    if (o.at !== S || !o.S) {
      const cx = (Math.floor(x / 16) + .5) * 16, cz = (Math.floor(z / 16) + .5) * 16;
      o.at = S;
      o.S = [];
      if (S)
        for (let i = 0; i < S.length; i += 6) {
          const R = S[i + 4] + S[i + 5] + 3 + 11.4;
          if ((S[i] - cx) ** 2 + (S[i + 1] - cz) ** 2 < R * R) o.S.push(i);
        }
      o.B = (this.city.blocks || []).filter(b => cx + 8 >= b.bb[0] && cx - 8 <= b.bb[2] && cz + 8 >= b.bb[1] && cz - 8 <= b.bb[3]);
    }
    return o;
  }
  flightBlocked(x, y, z) {
    if (y > 170) return false;
    if (terminalFlightBlocked(x, z, y)) return true;
    const building = houseAt(this.city, x, z, 1);
    if (building >= 0) return y < 2 + 3.6 * this.city.bk[building * 4 + 1];
    if (building === -2 && y < 14) return true;
    return y < 23 && this.solid(x, z, 1, y) || y < 4 && this.prop(x, z, 1, y);
  }
  hit(x, z, r, y) {
    if (this.indoor) return this.indoor.hit(x, z, r, y);
    if (terminalBlocked(x, z, r, y)) return true;
    if (y > .55) {
      const deck = this.bridgeFloor(x, z, y);
      if (deck > .55 && Math.abs(deck - y) < 1.55) return false;
    }
    const access = pdpAccess(x, z, y, r) || memorialAccess(x, z, y, r);
    if (access) return access.blocked || this.solid(x, z, r, y);
    return houseAt(this.city, x, z, r) !== -1 || this.solid(x, z, r, y);
  }
  solid(x, z, r, y = 0) {
    const S = this.solids, P = this.city.places, near = r <= 3 ? this.near(x, z) : null;
    if (S)
      for (let n = 0, N = near ? near.S.length : S.length / 6; n < N; n++) {
        const i = near ? near.S[n] : n * 6;
        const dx = x - S[i], dz = z - S[i + 1];
        const R2 = S[i + 4] + S[i + 5] + r;
        if (dx * dx + dz * dz > R2 * R2) continue;
        const u = dx * S[i + 3] - dz * S[i + 2], v = dx * S[i + 2] + dz * S[i + 3];
        if (Math.abs(u) < S[i + 4] + r && Math.abs(v) < S[i + 5] + r) return true;
      }
    for (const b of near ? near.B : this.city.blocks || []) {
      if (x < b.bb[0] || x > b.bb[2] || z < b.bb[1] || z > b.bb[3]) continue;
      if (sd(x, z, b.p) < r) return true;
    }
    const pr = P.pier(x, z);
    if (pr != null) return P.pierEdge(x, z, r);
    if (P.deck(x, z, y) != null && y > .4) {
      const [d, s] = P.foot.near(x, z);
      return Math.abs(d) > bulge(P.foot, s) - r || LOTUS_AT.some(c => Math.hypot(s - c, d) < 1 + r);
    }
    const b = P.quay.bb;
    if (x > b[0] - 4 && x < b[2] + 4 && z > b[1] - 4 && z < b[3] + 4) {
      const [d, s] = P.quay.near(x, z);
      if (s > 2 && s < P.quay.L - 1 && d < .5 + r && d > -1.5 && !(s > GAPS[0][0] + r && s < GAPS[0][1] - r)) return true;
    }
    return false;
  }
  prop(x, z, r, y = 0) {
    if (this.indoor) return false;
    // Apartment furniture/walls are handled by pdpAccess in hit(). Ground
    // street furniture below the raised galleries must not block upstairs.
    const apartment = pdpAccess(x, z, y);
    if (apartment && !apartment.blocked && apartment.floor > 3) return false;
    if (y < .65 && bump(x, z, r)) return true;
    const c = this.city, T = c.T;
    for (const [ox, oz] of [[0, 0], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]]) {
      const t = c.tileOf(x + ox, z + oz);
      if (ox || oz) { if (t === c.tileOf(x, z)) continue; }
      const e = this.T.get(t)?.[0];
      if (!e) continue;
      const I = e.inst;
      for (let i = 0; i < I.length; i += 8) {
        if (y > .65 && I[i + 2] < y - .65) continue;
        const dx = x - I[i + 1], dz = z - I[i + 3];
        if (dx > 3 || dx < -3 || dz > 3 || dz < -3) continue;
        const id = I[i],
          q = id < 16 ? (id === 15 ? .45 * I[i + 5] : id === 6 || id === 8 || id === 12 ? 0 : .3 * I[i + 5]) : SIZE[id];
        if (!q) continue;
        if (q.length) {
          const a = I[i + 4], C = Math.cos(a), S = Math.sin(a);
          if (Math.abs(dx * C - dz * S) < q[0] + r && Math.abs(dx * S + dz * C) < q[1] + r) return true;
        } else if (dx * dx + dz * dz < (q + r) * (q + r)) return true;
      }
    }
    return false;
  }
  street(x, z, m = 26) {
    const c = this.city;
    let n = '';
    const t = c.tileOf(x, z);
    for (const e of c.tE[t] || []) {
      if (!e.name) continue;
      for (let k = 1; k < e.n; k++) {
        const d = segDist(x, z, e.x[k - 1], e.z[k - 1], e.x[k], e.z[k]) - e.hw;
        if (d < m) {
          m = d;
          n = c.names[e.name];
        }
      }
    }
    return n;
  }
}
