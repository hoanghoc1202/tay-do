// Reads the packed city file and builds the lookup grids.
export class City {
  constructor(buf) {
    const dv = new DataView(buf),
      hl = dv.getUint32(4, true),
      h = this.h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
    let o = 8 + hl;
    o += (4 - o % 4) % 4;
    const A = { Uint8Array, Uint16Array, Uint32Array, Int32Array, Float32Array }, S = {};
    for (const [n, t, off, len] of h.sec)
      S[n] = new A[t](buf.slice(o + off, o + off + len * A[t].BYTES_PER_ELEMENT));
    const { X0, Z0, T, NX, NZ, Q } = h;
    this.X0 = X0;
    this.Z0 = Z0;
    this.T = T;
    this.NX = NX;
    this.NZ = NZ;
    this.land = S.land;
    this.landKnown = S.caiRangLand;
    this.names = h.names;
    this.sig = S.sig;
    this.trees = S.trees;
    // edges
    const n = S.eCnt.length, E = this.E = new Array(n);
    let p = 0, hp = 0;
    for (let i = 0; i < n; i++) {
      const c = S.eCnt[i],
        m = S.eMeta.subarray(i * 12, i * 12 + 12),
        x = new Float32Array(c),
        z = new Float32Array(c),
        s = new Float32Array(c);
      let ax = 0, az = 0;
      for (let k = 0; k < c; k++, p++) {
        ax += S.eX[p];
        az += S.eZ[p];
        x[k] = ax / Q + X0;
        z[k] = az / Q + Z0;
        if (k) s[k] = s[k - 1] + Math.hypot(x[k] - x[k - 1], z[k] - z[k - 1]);
      }
      let hh = null;
      if (m[1] & 16) {
        hh = new Float32Array(c);
        for (let k = 0; k < c; k++) hh[k] = S.eH[hp++] / 100;
      }
      E[i] = {
        i,
        cls: m[0],
        ow: m[1] & 1,
        br: m[1] & 2,
        link: m[1] & 4,
        rb: m[1] & 8,
        custom: m[1] & 32,
        lanes: m[2],
        hw: m[3] / 10,
        swL: m[4] / 10,
        swR: m[5] / 10,
        med: m[6] / 10,
        capA: m[7],
        capB: m[8],
        dens: m[9] / 255,
        name: S.eName[i],
        a: S.eA[i],
        b: S.eB[i],
        strand: S.eStrand[i],
        n: c,
        x,
        z,
        s,
        h: hh,
        L: s[c - 1]
      };
    }
    for (const e of E)
      if (e.med > 4.6 && e.ow && !e.h && !e.custom) {
        const D = Math.min(1.35, (e.med - 3.4) / 4), n = e.n, ox = e.x.slice(), oz = e.z.slice();
        for (let k = 0; k < n; k++) {
          const a = Math.max(0, k - 1),
            b = Math.min(n - 1, k + 1),
            dx = ox[b] - ox[a],
            dz = oz[b] - oz[a],
            l = Math.hypot(dx, dz) || 1;
          e.x[k] = ox[k] + dz / l * D;
          e.z[k] = oz[k] - dx / l * D;
        }
        for (let k = 1; k < n; k++)
          e.s[k] = e.s[k - 1] + Math.hypot(e.x[k] - e.x[k - 1], e.z[k] - e.z[k - 1]);
        e.L = e.s[n - 1];
        e.hw += D;
        e.med -= 4 * D;
      } // wide boulevards: grow the carriageway into the median
    let nn = 0;
    for (const e of E) nn = Math.max(nn, e.a + 1, e.b + 1);
    this.node = Array.from({ length: nn }, () => []);
    for (const e of E) {
      this.node[e.a].push(e);
      this.node[e.b].push(e);
    }
    // water
    const W = this.W = [];
    let r = 0, q = 0;
    for (const c of S.wPoly) {
      const rings = [];
      let bb = [1e9, 1e9, -1e9, -1e9];
      for (let k = 0; k < c; k++, r++) {
        const m = S.wRing[r], a = new Float32Array(m * 2);
        let ax = 0, az = 0;
        for (let j = 0; j < m; j++, q++) {
          ax += S.wX[q];
          az += S.wZ[q];
          const x = a[j * 2] = ax / Q + X0, z = a[j * 2 + 1] = az / Q + Z0;
          if (x < bb[0]) bb[0] = x;
          if (x > bb[2]) bb[2] = x;
          if (z < bb[1]) bb[1] = z;
          if (z > bb[3]) bb[3] = z;
        }
        rings.push(a);
      }
      W.push({ rings, bb });
    }
    const C = this.C = [];
    q = 0;
    S.cCnt.forEach((c, i) => {
      const a = new Float32Array(c * 2);
      let ax = 0, az = 0;
      for (let j = 0; j < c; j++, q++) {
        ax += S.cX[q];
        az += S.cZ[q];
        a[j * 2] = ax / Q + X0;
        a[j * 2 + 1] = az / Q + Z0;
      }
      C.push({ p: a, hw: S.cHw[i] / 10 });
    });
    // buildings
    const nb = S.bX.length;
    this.nb = nb;
    this.bx = new Float32Array(nb);
    this.bz = new Float32Array(nb);
    this.ba = new Float32Array(nb);
    this.bw = new Float32Array(nb);
    this.bd = new Float32Array(nb);
    this.bk = S.bK;
    for (let i = 0; i < nb; i++) {
      this.bx[i] = S.bX[i] / Q + X0;
      this.bz[i] = S.bZ[i] / Q + Z0;
      this.ba[i] = S.bA[i] / 65535 * Math.PI * 2;
      this.bw[i] = S.bW[i] / 50;
      this.bd[i] = S.bD[i] / 50;
    }
    // ground marked as built-up with no building near it is really an empty plot: earth and wild grass
    {
      const { LW, LH, LC } = h, g = new Uint8Array(LW * LH), N = 3;
      for (let i = 0; i < nb; i++) {
        const r = Math.max(this.bw[i], this.bd[i]) / 2, a = Math.floor((this.bx[i] - r - X0) / LC) - N, b = Math.floor((this.bx[i] + r - X0) / LC) + N;
        const c = Math.floor((this.bz[i] - r - Z0) / LC) - N, d = Math.floor((this.bz[i] + r - Z0) / LC) + N;
        for (let y = Math.max(0, c); y <= Math.min(LH - 1, d); y++) g.fill(1, y * LW + Math.max(0, a), y * LW + Math.min(LW - 1, b) + 1);
      }
      this.land = this.land.slice();
      for (let i = 0; i < g.length; i++) if (!g[i] && (this.land[i] === 1 || this.land[i] === 5)) this.land[i] = 7;
    }
    const G = this.G = [];
    q = 0;
    S.gCnt.forEach((c, i) => {
      const a = new Float32Array(c * 2);
      let ax = 0, az = 0, mx = 0, mz = 0;
      for (let j = 0; j < c; j++, q++) {
        ax += S.gX[q];
        az += S.gZ[q];
        a[j * 2] = ax / Q + X0;
        a[j * 2 + 1] = az / Q + Z0;
        mx += a[j * 2];
        mz += a[j * 2 + 1];
      }
      G.push({ i, p: a, x: mx / c, z: mz / c, k: S.gK.subarray(i * 4, i * 4 + 4) });
    });
    // tile lists
    const NT = NX * NZ,
      mk = () => Array.from({ length: NT }, () => null),
      put = (g, x0, z0, x1, z1, v) => {
        const a = Math.max(0, Math.floor((x0 - X0) / T)),
          b = Math.min(NX - 1, Math.floor((x1 - X0) / T)),
          c = Math.max(0, Math.floor((z0 - Z0) / T)),
          d = Math.min(NZ - 1, Math.floor((z1 - Z0) / T));
        for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) (g[j * NX + i] ||= []).push(v);
      };
    this.tE = mk();
    this.tW = mk();
    this.tC = mk();
    this.tB = mk();
    this.tG = mk();
    for (const e of E) {
      let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
      const m = e.hw + 14;
      if (e.n > 30 || e.L > 300) {
        const hit = new Set();
        for (let k = 1; k < e.n; k++) {
          const x0 = Math.min(e.x[k], e.x[k - 1]) - m,
            x1 = Math.max(e.x[k], e.x[k - 1]) + m,
            z0 = Math.min(e.z[k], e.z[k - 1]) - m,
            z1 = Math.max(e.z[k], e.z[k - 1]) + m;
          for (let j = Math.max(0, Math.floor((z0 - Z0) / T)); j <= Math.min(NZ - 1, Math.floor((z1 - Z0) / T)); j++)
            for (let i = Math.max(0, Math.floor((x0 - X0) / T)); i <= Math.min(NX - 1, Math.floor((x1 - X0) / T)); i++)
              hit.add(j * NX + i);
        }
        for (const t of hit) (this.tE[t] ||= []).push(e);
        continue;
      }
      for (let k = 0; k < e.n; k++) {
        if (e.x[k] < a) a = e.x[k];
        if (e.x[k] > c) c = e.x[k];
        if (e.z[k] < b) b = e.z[k];
        if (e.z[k] > d) d = e.z[k];
      }
      put(this.tE, a - m, b - m, c + m, d + m, e);
    }
    for (const w of W) put(this.tW, w.bb[0] - 14, w.bb[1] - 14, w.bb[2] + 14, w.bb[3] + 14, w);
    for (const c of C) {
      let a = 1e9, b = 1e9, e = -1e9, d = -1e9;
      for (let k = 0; k < c.p.length; k += 2) {
        a = Math.min(a, c.p[k]);
        e = Math.max(e, c.p[k]);
        b = Math.min(b, c.p[k + 1]);
        d = Math.max(d, c.p[k + 1]);
      }
      const m = c.hw + 14;
      put(this.tC, a - m, b - m, e + m, d + m, c);
    }
    for (let i = 0; i < nb; i++) put(this.tB, this.bx[i], this.bz[i], this.bx[i], this.bz[i], i);
    for (const g of G) put(this.tG, g.x, g.z, g.x, g.z, g);
  }
  tileOf(x, z) {
    const i = Math.floor((x - this.X0) / this.T), j = Math.floor((z - this.Z0) / this.T);
    return i < 0 || j < 0 || i >= this.NX || j >= this.NZ ? -1 : j * this.NX + i;
  }
  landAt(x, z) {
    const h = this.h, i = Math.floor((x - h.X0) / h.LC), j = Math.floor((z - h.Z0) / h.LC);
    return i < 0 || j < 0 || i >= h.LW || j >= h.LH ? 4 : this.land[j * h.LW + i];
  }
}
