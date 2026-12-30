// Compact vertex builder. 24 bytes per vertex: pos i16*3 (cm) + sway i16, normal i8*4, uv i16*2 (1/256), colour+ao u8*4, layer/flags/glow/seed u8*4.
export const F = { ROAD: 1, LIT: 2, SIGN: 4, SWAY: 8, ATLAS: 16, WET: 32, LEAF: 64, SHINY: 128 };
export const G = { SOLID: 0, DETAIL: 1, DECAL: 2, CUT: 3 };
export class MB {
  constructor(cx = 0, cz = 0, scale = 100, cap = 4096) {
    this.cx = cx;
    this.cz = cz;
    this.sc = scale;
    this.cap = cap;
    this.n = 0;
    this.alloc(cap);
    this.ix = [0, 1, 2, 3].map(() => ({ a: new Uint32Array(4096), n: 0 }));
    this.g = 0;
    this.r = this.gr = this.b = 255;
    this.ao = 255;
    this.ly = 0;
    this.fl = 0;
    this.em = 0;
    this.sd = 0;
    this.sw = 0;
    this.part = 0;
    this.y0 = 1e9;
    this.y1 = -1e9;
  }
  alloc(cap) {
    const nb = new ArrayBuffer(cap * 24);
    if (this.buf) new Uint8Array(nb).set(new Uint8Array(this.buf, 0, this.n * 24));
    this.buf = nb;
    this.i16 = new Int16Array(nb);
    this.i8 = new Int8Array(nb);
    this.u8 = new Uint8Array(nb);
    this.cap = cap;
  }
  mat(layer, color, flags = 0, glow = 0) {
    this.ly = layer;
    this.r = color[0];
    this.gr = color[1];
    this.b = color[2];
    this.fl = flags;
    this.em = glow;
    return this;
  }
  v(x, y, z, nx, ny, nz, u, v, ao = this.ao) {
    if (this.n >= this.cap) this.alloc(this.cap * 2);
    const n = this.n++, i = n * 12, b = n * 24, s = this.sc, A = this.i16, B = this.i8, C = this.u8;
    if (y < this.y0) this.y0 = y;
    if (y > this.y1) this.y1 = y;
    A[i] = Math.round((x - this.cx) * s);
    A[i + 1] = Math.round(y * s);
    A[i + 2] = Math.round((z - this.cz) * s);
    A[i + 3] = this.sw;
    B[b + 8] = Math.round(nx * 127);
    B[b + 9] = Math.round(ny * 127);
    B[b + 10] = Math.round(nz * 127);
    B[b + 11] = this.part;
    A[i + 6] = Math.round(u * 256);
    A[i + 7] = Math.round(v * 256);
    C[b + 16] = this.r;
    C[b + 17] = this.gr;
    C[b + 18] = this.b;
    C[b + 19] = ao;
    C[b + 20] = this.ly;
    C[b + 21] = this.fl;
    C[b + 22] = this.em;
    C[b + 23] = this.sd;
    return n;
  }
  tri(a, b, c, g = this.g) {
    const I = this.ix[g];
    if (I.n + 3 > I.a.length) {
      const q = new Uint32Array(I.a.length * 2);
      q.set(I.a);
      I.a = q;
    }
    I.a[I.n++] = a;
    I.a[I.n++] = b;
    I.a[I.n++] = c;
  }
  // a bottom-left, b bottom-right, c top-right, d top-left as seen from the front
  quad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, u0 = 0, v0 = 0, u1 = 1, v1 = 1, aoB = this.ao, aoT = aoB) {
    let ex = bx - ax, ey = by - ay, ez = bz - az, fx = dx - ax, fy = dy - ay, fz = dz - az;
    if (ex * ex + ey * ey + ez * ez < 1e-9) {
      ex = cx - dx;
      ey = cy - dy;
      ez = cz - dz;
    }
    if (fx * fx + fy * fy + fz * fz < 1e-9) {
      fx = cx - bx;
      fy = cy - by;
      fz = cz - bz;
    }
    let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    const a = this.v(ax, ay, az, nx, ny, nz, u0, v0, aoB),
      b = this.v(bx, by, bz, nx, ny, nz, u1, v0, aoB),
      c = this.v(cx, cy, cz, nx, ny, nz, u1, v1, aoT),
      d = this.v(dx, dy, dz, nx, ny, nz, u0, v1, aoT);
    this.tri(a, b, c);
    this.tri(a, c, d);
  }
  // round post / tank; r0 bottom radius, r1 top radius
  // round ball, y = centre
  ball(x, y, z, r, seg = 12, rings = 7, sy = 1) {
    let prev = null;
    for (let j = 0; j <= rings; j++) {
      const f = j / rings * Math.PI - Math.PI / 2, cy = Math.sin(f), cr = Math.cos(f), row = [];
      for (let i = 0; i <= seg; i++) {
        const t = i / seg * Math.PI * 2, c = Math.cos(t) * cr, s = Math.sin(t) * cr;
        row.push(this.v(x + c * r, y + cy * r * sy, z + s * r, c, cy, s, i / seg, j / rings));
      }
      if (prev)
        for (let i = 0; i < seg; i++) {
          this.tri(prev[i], row[i + 1], prev[i + 1]);
          this.tri(prev[i], row[i], row[i + 1]);
        }
      prev = row;
    }
  }
  cyl(x, y0, z, r0, y1, r1 = r0, seg = 8, cap = true, u = 1, v = 1) {
    let pa = -1, pb = -1;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg * Math.PI * 2,
        c = Math.cos(t),
        s = Math.sin(t),
        a = this.v(x + c * r0, y0, z + s * r0, c, 0, s, i / seg * u, 0),
        b = this.v(x + c * r1, y1, z + s * r1, c, 0, s, i / seg * u, v);
      if (i) {
        this.tri(pa, pb, b);
        this.tri(pa, b, a);
      }
      pa = a;
      pb = b;
    }
    if (cap) {
      const m = this.v(x, y1, z, 0, 1, 0, .5, .5);
      let q = -1;
      for (let i = 0; i <= seg; i++) {
        const t = i / seg * Math.PI * 2,
          a = this.v(x + Math.cos(t) * r1, y1, z + Math.sin(t) * r1, 0, 1, 0, .5 + Math.cos(t) * .5, .5 + Math.sin(t) * .5);
        if (i) this.tri(m, a, q);
        q = a;
      }
    }
  }
  // tube along points [[x,y,z],...] with radius (number or function of 0..1)
  tube(P, R, seg = 6, u = 1, vs = 1, ao0 = this.ao) {
    const n = P.length;
    let prev = null, pu = null, L = 0;
    for (let i = 0; i < n; i++) {
      const p = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
      const l = Math.hypot(tx, ty, tz) || 1;
      tx /= l;
      ty /= l;
      tz /= l;
      let ux = -tz, uy = 0, uz = tx;
      if (pu) [ux, uy, uz] = pu; else if (Math.hypot(ux, uz) < .05) {
        ux = 1;
        uz = 0;
      }
      {
        const q = ux * tx + uy * ty + uz * tz;
        ux -= tx * q;
        uy -= ty * q;
        uz -= tz * q;
      }
      let m = Math.hypot(ux, uy, uz);
      if (m < 1e-4) {
        ux = ty;
        uy = -tx;
        uz = 0;
        m = Math.hypot(ux, uy) || 1;
      }
      ux /= m;
      uy /= m;
      uz /= m;
      pu = [ux, uy, uz];
      const wx = uy * tz - uz * ty,
        wy = uz * tx - ux * tz,
        wz = ux * ty - uy * tx,
        r = typeof R === 'function' ? R(i / (n - 1)) : R;
      if (i)
        L += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1], p[2] - P[i - 1][2]);
      const ring = [];
      for (let k = 0; k <= seg; k++) {
        const t = k / seg * Math.PI * 2,
          c = Math.cos(t),
          s = Math.sin(t),
          nx = ux * c + wx * s,
          ny = uy * c + wy * s,
          nz = uz * c + wz * s;
        ring.push(this.v(p[0] + nx * r, p[1] + ny * r, p[2] + nz * r, nx, ny, nz, k / seg * u, L * vs, i ? this.ao : ao0));
      }
      if (prev)
        for (let k = 0; k < seg; k++) {
          this.tri(prev[k], ring[k + 1], prev[k + 1]);
          this.tri(prev[k], ring[k], ring[k + 1]);
        }
      prev = ring;
    }
  }
  // turn round every triangle whose winding disagrees with the normals written at its corners (they are drawn one-sided)
  orient() {
    const A = this.i16, B = this.i8;
    let turned = 0;
    for (const g of [0, 1, 2]) {
      const I = this.ix[g];
      for (let k = 0; k < I.n; k += 3) {
        const a = I.a[k], b = I.a[k + 1], c = I.a[k + 2], p = a * 12, q = b * 12, r = c * 12;
        const ux = A[q] - A[p], uy = A[q + 1] - A[p + 1], uz = A[q + 2] - A[p + 2], wx = A[r] - A[p], wy = A[r + 1] - A[p + 1], wz = A[r + 2] - A[p + 2];
        const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, e = a * 24 + 8, f = b * 24 + 8, h = c * 24 + 8;
        const sx = B[e] + B[f] + B[h], sy = B[e + 1] + B[f + 1] + B[h + 1], sz = B[e + 2] + B[f + 2] + B[h + 2], d = nx * sx + ny * sy + nz * sz;
        if (d < 0 && d * d > .04 * (nx * nx + ny * ny + nz * nz) * (sx * sx + sy * sy + sz * sz)) {
          I.a[k + 1] = c;
          I.a[k + 2] = b;
          turned++;
        }
      }
    }
    return turned;
  }
  out() {
    const n = this.ix.map(i => i.n), tot = n[0] + n[1] + n[2] + n[3], ix = new Uint32Array(tot);
    let o = 0;
    for (const i of this.ix) {
      ix.set(i.a.subarray(0, i.n), o);
      o += i.n;
    }
    return {
      vb: this.buf.slice(0, this.n * 24),
      ib: ix.buffer,
      cnt: n,
      nv: this.n,
      cx: this.cx,
      cz: this.cz,
      sc: 1 / this.sc,
      y0: this.y0,
      y1: this.y1
    };
  }
}
// Local frame: u to the right along the street front, y up, v out towards the street.
export class Frame {
  constructor(m, x, z, fx, fz) {
    this.m = m;
    this.x = x;
    this.z = z;
    this.fx = fx;
    this.fz = fz;
    this.rx = fz;
    this.rz = -fx;
    this.y = 0;
  }
  X(u, v) { return this.x + this.rx * u + this.fx * v; }
  Z(u, v) { return this.z + this.rz * u + this.fz * v; }
  q(p, q, r, s, u0, v0, u1, v1, a, b) {
    const Y = this.y;
    this.m.quad(this.X(p[0], p[2]), p[1] + Y, this.Z(p[0], p[2]), this.X(q[0], q[2]), q[1] + Y, this.Z(q[0], q[2]), this.X(r[0], r[2]), r[1] + Y, this.Z(r[0], r[2]), this.X(s[0], s[2]), s[1] + Y, this.Z(s[0], s[2]), u0, v0, u1, v1, a, b);
  }
  front(u0, u1, y0, y1, v, a = 0, b = 0, c = 1, d = 1, p, q) {
    this.q([u0, y0, v], [u1, y0, v], [u1, y1, v], [u0, y1, v], a, b, c, d, p, q);
  }
  back(u0, u1, y0, y1, v, a = 0, b = 0, c = 1, d = 1, p, q) {
    this.q([u1, y0, v], [u0, y0, v], [u0, y1, v], [u1, y1, v], a, b, c, d, p, q);
  }
  right(u, y0, y1, v0, v1, a = 0, b = 0, c = 1, d = 1, p, q) {
    this.q([u, y0, v1], [u, y0, v0], [u, y1, v0], [u, y1, v1], a, b, c, d, p, q);
  }
  left(u, y0, y1, v0, v1, a = 0, b = 0, c = 1, d = 1, p, q) {
    this.q([u, y0, v0], [u, y0, v1], [u, y1, v1], [u, y1, v0], a, b, c, d, p, q);
  }
  top(u0, u1, y, v0, v1, a = 0, b = 0, c = 1, d = 1, p) {
    this.q([u0, y, v1], [u1, y, v1], [u1, y, v0], [u0, y, v0], a, b, c, d, p, p);
  }
  under(u0, u1, y, v0, v1, p) {
    this.q([u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1], 0, 0, 1, 1, p, p);
  }
  // faces: f front, b back, l left, r right, t top, u underside; texture scaled in metres by k
  box(u0, u1, y0, y1, v0, v1, faces = 'fblrt', k = .5, aoB, aoT) {
    const w = (u1 - u0) * k, h = (y1 - y0) * k, d = (v1 - v0) * k;
    for (const c of faces)
      c === 'f' ? this.front(u0, u1, y0, y1, v1, 0, 0, w, h, aoB, aoT) : c === 'b' ? this.back(u0, u1, y0, y1, v0, 0, 0, w, h, aoB, aoT) : c === 'l' ? this.left(u0, y0, y1, v0, v1, 0, 0, d, h, aoB, aoT) : c === 'r' ? this.right(u1, y0, y1, v0, v1, 0, 0, d, h, aoB, aoT) : c === 't' ? this.top(u0, u1, y1, v0, v1, 0, 0, w, d, aoT) : this.under(u0, u1, y0, v0, v1, aoB);
  }
  sub(u, v, y = 0, flip = 1) {
    const f = new Frame(this.m, this.X(u, v), this.Z(u, v), this.fx * flip, this.fz * flip);
    f.y = this.y + y;
    return f;
  }
}
