// Everything that moves with bones or parts: people and vehicles. One row of a float picture holds one body.
import { clamp } from './util.js';
const WD = 96, ROWS = 288, IS = 16;
const inP = (P, x, y, z, r) => {
  for (const p of P) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false;
  return true;
};
export class Actors {
  constructor(R) {
    const gl = R.gl;
    this.R = R;
    this.gl = gl;
    this.D = new Float32Array(WD * 4 * ROWS);
    this.t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE15);
    gl.bindTexture(gl.TEXTURE_2D, this.t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, WD, ROWS);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.men = [];
    this.rides = {};
    this.ib = [0, 1, 2].map(() => gl.createBuffer());
    this.L = [];
    this.n = 0;
    this.dark = new Float32Array(512 * 8);
    this.nd = 0;
    this.lite = new Float32Array(256 * 8);
    this.nl = 0;
    this.glow = new Float32Array(512 * 8);
    this.ng = 0;
    this.cols = new Float32Array(32 * 8);
    this.nc = 0;
    this.pf = new Float32Array(480 * 8);
    this.np = 0;
    this.qb = [0, 1, 2, 3, 4].map(() => gl.createBuffer());
    this.qv = this.qb.map(b => R.quads(b).v);
    this.focus = [0, 0, 0];
    this.span = 26;
    this.c = { ok: false, c: [0, 0, 0], m: new Float32Array(16) };
    this.alloc();
  }
  alloc() {
    const gl = this.gl, n = this.R.q.dyn;
    this.res = n;
    if (this.sh) {
      gl.deleteTexture(this.sh);
      gl.deleteFramebuffer(this.sf);
    }
    this.sh = gl.createTexture();
    gl.activeTexture(gl.TEXTURE18);
    gl.bindTexture(gl.TEXTURE_2D, this.sh);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT16, n, n);
    const p = (k, v) => gl.texParameteri(gl.TEXTURE_2D, k, v);
    p(gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    p(gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    p(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    p(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    p(gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    p(gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.sf = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.sh, 0);
    gl.drawBuffers([gl.NONE]);
  }
  // people meshes and pictures out of the packed file
  async load(ab) {
    const gl = this.gl,
      dv = new DataView(ab),
      hl = dv.getUint32(0, true),
      J = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, hl))),
      base = 4 + hl;
    for (const k of J.kinds) {
      const o = { name: k.name, sk: k.sk, sc: k.sc, l: [] };
      let at = base + k.bin[0];
      for (const [nv, ni] of k.lods) {
        const va = gl.createVertexArray();
        gl.bindVertexArray(va);
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(ab, at, nv * 32), gl.STATIC_DRAW);
        this.R.attr();
        gl.enableVertexAttribArray(7);
        gl.vertexAttribIPointer(7, 4, gl.UNSIGNED_BYTE, 8, nv * 24);
        gl.enableVertexAttribArray(8);
        gl.vertexAttribPointer(8, 4, gl.UNSIGNED_BYTE, true, 8, nv * 24 + 4);
        gl.enableVertexAttribArray(5);
        gl.vertexAttribDivisor(5, 1);
        at += nv * 32;
        const ib = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(ab, at, ni * 2), gl.STATIC_DRAW);
        at += ni * 2;
        o.l.push({ va, n: ni });
      }
      this.men.push(o);
    }
    gl.bindVertexArray(null);
    this.kind = Object.fromEntries(this.men.map((m, i) => [m.name, i]));
    const N = J.tex.length,
      S = this.R.ts < 512 ? this.R.ts : this.R.qn === 'low' ? 512 : 1024,
      mk = (unit, f) => {
        const t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
        gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(S) + 1, f, S, S, N);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (this.R.an)
          gl.texParameterf(gl.TEXTURE_2D_ARRAY, this.R.an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        return t;
      };
    this.pc = mk(16, gl.SRGB8_ALPHA8);
    this.pn = mk(17, gl.RGBA8);
    const cv = [0, 1].map(() => {
      const c = document.createElement('canvas');
      c.width = c.height = S;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.setTransform(1, 0, 0, -1, 0, S);
      return x;
    }),
      pic = async (x, r) => {
        const blob = new Blob([new Uint8Array(ab, base + r[0], r[1])], { type: 'image/webp' });
        let bitmap;
        if (typeof createImageBitmap === 'function') {
          try { bitmap = await createImageBitmap(blob, { colorSpaceConversion: 'none' }); } catch { }
        }
        if (bitmap) {
          x.drawImage(bitmap, 0, 0, S, S);
          bitmap.close();
        } else {
          const image = new Image(), url = URL.createObjectURL(blob);
          try {
            image.src = url;
            await image.decode();
            x.drawImage(image, 0, 0, S, S);
          } finally { URL.revokeObjectURL(url); }
        }
        return x.getImageData(0, 0, S, S).data;
      };
    for (let i = 0; i < N; i++) {
      const t = J.tex[i];
      for (const [a, b, unit, tx] of [[t.c, t.ca, 16, this.pc], [t.n, t.na, 17, this.pn]]) {
        if (!a) continue;
        const [p, q] = [await pic(cv[0], a), await pic(cv[1], b)];
        for (let k = 3; k < p.length; k += 4) p[k] = q[k - 3];
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, tx);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, S, S, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(p.buffer));
      }
    }
    for (const [u, t] of [[16, this.pc], [17, this.pn]]) {
      gl.activeTexture(gl.TEXTURE0 + u);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    }
    this.ready = true;
  }
  // vehicle: out() results of MB per level of detail
  addRide(name, outs, r) {
    const gl = this.gl;
    this.rides[name] = {
      l: outs.map(o => {
        const m = this.R.mesh(o);
        gl.bindVertexArray(m.v);
        gl.enableVertexAttribArray(5);
        gl.vertexAttribDivisor(5, 1);
        gl.bindVertexArray(null);
        return m;
      }),
      r
    };
  }
  begin(cam, P) {
    this.cam = cam;
    this.P = P;
    this.n = 0;
    this.L.length = 0;
    this.nd = this.nl = this.ng = this.nc = this.np = 0;
  }
  sees(x, y, z, r) {
    const c = this.cam;
    return !this.P || inP(this.P, x - c[0], y - c[1], z - c[2], r);
  }
  // returns the start of a free row in this.D, or -1
  put(o, x, y, z, big = 0) {
    if (this.n >= ROWS) return -1;
    const row = this.n++, c = this.cam, d = Math.hypot(x - c[0], y - c[1], z - c[2]);
    this.L.push({ o, x, y, z, row, d, big, vis: this.sees(x, y + (big ? .7 : .9), z, big || 1.25) });
    return row * WD * 4;
  }
  shade(x, y, z, yaw, hw, hl, k, kind = 0) {
    if (this.nd >= 512) return;
    this.dark.set([x, y, z, yaw, hw, hl, k, kind], this.nd++ * 8);
  }
  beam(x, y, z, yaw, hw, hl, k, kind = 1) {
    if (this.nl >= 256) return;
    this.lite.set([x, y, z, yaw, hw, hl, k, kind], this.nl++ * 8);
  }
  lamp(x, y, z, r, g, b, s) {
    if (this.ng >= 512) return;
    this.glow.set([x, y, z, r, g, b, 0, -s], this.ng++ * 8);
  }
  puff(x, y, z, s, r, g, b, a) {
    if (this.np >= 480) return;
    this.pf.set([x, y, z, s, r, g, b, a], this.np++ * 8);
  }
  column(x, y, z, kind, w, h, k) {
    if (this.nc >= 32) return;
    this.cols.set([x, y, z, kind, w, h, k, 0], this.nc++ * 8);
  }
  upload() {
    const gl = this.gl;
    if (this.n) {
      gl.activeTexture(gl.TEXTURE15);
      gl.bindTexture(gl.TEXTURE_2D, this.t);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, WD, this.n, gl.RGBA, gl.FLOAT, this.D, 0);
    }
    [[this.dark, this.nd], [this.lite, this.nl], [this.glow, this.ng], [this.cols, this.nc], [this.pf, this.np]].forEach(([a, n], i) => {
      if (!n) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.qb[i]);
      gl.bufferData(gl.ARRAY_BUFFER, a.subarray(0, n * 8), gl.STREAM_DRAW);
    });
    this.plan = [null, null, null];
  }
  // which level of detail to draw in each pass: 0 picture, 1 mirror in the water, 2 shadow
  sort(pass) {
    const B = new Map(), q = this.R.q, k = q.prop, R2 = this.span * 1.25;
    for (const e of this.L) {
      let l;
      const ride = !!e.big;
      if (pass === 0) {
        if (!e.vis) continue;
        l = ride ? (e.d < 16 * k ? 0 : e.d < 55 * k ? 1 : 2) : e.o === 0 ? (e.d < 12 ? 0 : e.d < 40 ? 1 : 2) : e.d < 7 * k ? 0 : e.d < 26 * k ? 1 : 2;
      } else if (pass === 1) {
        if (e.d > 75) continue;
        l = ride ? 1 : e.d < 14 ? 1 : 2;
      } else {
        const f = this.focus;
        if (Math.hypot(e.x - f[0], e.z - f[2]) > R2 + 3) continue;
        l = ride ? (e.d < 12 ? 0 : 1) : e.d < 12 ? 1 : 2;
      }
      const m = ride ? e.o.l : this.men[e.o].l, g = m[Math.min(l, m.length - 1)];
      let a = B.get(g);
      if (!a) B.set(g, a = { g, ride, sc: ride ? g.sc : this.men[e.o].sc, a: [] });
      a.a.push(e.x, e.y, e.z, e.row);
    }
    const list = [...B.values()], tot = list.reduce((s, b) => s + b.a.length, 0), D = new Float32Array(tot);
    let o = 0;
    for (const b of list) {
      D.set(b.a, o);
      b.off = o * 4;
      b.n = b.a.length / 4;
      o += b.a.length;
    }
    const gl = this.gl;
    if (tot) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.ib[pass]);
      gl.bufferData(gl.ARRAY_BUFFER, D, gl.STREAM_DRAW);
    }
    return list;
  }
  draw(pass, lvp) {
    const gl = this.gl, R = this.R;
    if (!this.ready || !this.n) return;
    const list = this.sort(pass), KEY = [['cs', 'ms'], ['rcs', 'rms'], ['cds', 'mds']][pass];
    for (const ride of [true, false]) {
      const L = list.filter(b => b.ride === ride);
      if (!L.length) continue;
      const U = R.use(KEY[ride ? 0 : 1]);
      if (lvp) gl.uniformMatrix4fv(U.uLVP, false, lvp);
      if (ride) {
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.BACK);
      } else gl.disable(gl.CULL_FACE);
      for (const b of L) {
        gl.bindVertexArray(ride ? b.g.v : b.g.va);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.ib[pass]);
        gl.vertexAttribPointer(5, 4, gl.FLOAT, false, IS, b.off);
        const n = ride ? b.g.n : b.g.n;
        if (ride) gl.uniform4f(U.uOrg, 0, 0, 0, b.sc); else gl.uniform1f(U.uS, b.sc);
        gl.drawElementsInstanced(gl.TRIANGLES, n, ride ? b.g.ty : gl.UNSIGNED_SHORT, 0, b.n);
        R.stat.calls++;
        R.stat.tris += n / 3 * b.n;
      }
    }
    gl.disable(gl.CULL_FACE);
  }
  // shadow picture that only holds moving things, redone every frame
  shadow(env) {
    const gl = this.gl, R = this.R, L = R.sun, c = this.c, S = this.span, n = this.res;
    const up = Math.abs(L[1]) > .99 ? [0, 0, 1] : [0, 1, 0];
    let r = [up[1] * L[2] - up[2] * L[1], up[2] * L[0] - up[0] * L[2], up[0] * L[1] - up[1] * L[0]];
    const l = Math.hypot(...r);
    r = r.map(v => v / l);
    const u = [L[1] * r[2] - L[2] * r[1], L[2] * r[0] - L[0] * r[2], L[0] * r[1] - L[1] * r[0]],
      f = this.focus,
      tx = S * 2 / n,
      d3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
      a = Math.round(d3(f, r) / tx) * tx,
      b = Math.round(d3(f, u) / tx) * tx,
      d = d3(f, L),
      zr = S + 34;
    c.c = [0, 1, 2].map(i => r[i] * a + u[i] * b + L[i] * d);
    c.m = new Float32Array([r[0] / S, u[0] / S, -L[0] / zr, 0, r[1] / S, u[1] / S, -L[1] / zr, 0, r[2] / S, u[2] / S, -L[2] / zr, 0, 0, 0, 0, 1]);
    c.ok = this.ready && this.n > 0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf);
    gl.viewport(0, 0, n, n);
    gl.colorMask(false, false, false, false);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    if (c.ok) {
      R.frame(2, c.m, c.c, env);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.6, 2.5);
      this.draw(2, c.m);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    gl.colorMask(true, true, true, true);
  }
  spots() {
    const gl = this.gl, R = this.R;
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    if (this.nd) {
      R.use('spd');
      gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
      gl.bindVertexArray(this.qv[0]);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.nd);
      R.stat.calls++;
    }
    if (this.nl) {
      R.use('spl');
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(this.qv[1]);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.nl);
      R.stat.calls++;
    }
    gl.disable(gl.BLEND);
    gl.depthMask(true);
  }
  lights() {
    if (!this.ng) return;
    const gl = this.gl;
    gl.bindVertexArray(this.qv[2]);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.ng);
    this.R.stat.calls++;
  }
  puffs(rt, up) {
    if (!this.np) return;
    const gl = this.gl, u = this.R.use('puf');
    gl.uniform3f(u.uRt, ...rt);
    gl.uniform3f(u.uUp, ...up);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.qv[4]);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.np);
    gl.disable(gl.BLEND);
    this.R.stat.calls++;
  }
  columns() {
    if (!this.nc) return;
    const gl = this.gl;
    this.R.use('col');
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindVertexArray(this.qv[3]);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.nc);
    gl.disable(gl.BLEND);
    this.R.stat.calls++;
  }
}
export const ROWW = WD * 4;
