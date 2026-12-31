import { SRC } from './shaders.js';
import { LN, L } from './layers.js';
import { clamp, lerp } from './util.js';
import { Actors } from './actors.js';
import { DN, paintRelief, matterRows } from './matter.js';
const ST = 24;
// ---- small matrix kit (column major)
export const mul = (a, b) => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
};
export const inv = m => {
  const a = m, o = new Float32Array(16), b = [];
  const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = a;
  b[0] = a00 * a11 - a01 * a10;
  b[1] = a00 * a12 - a02 * a10;
  b[2] = a00 * a13 - a03 * a10;
  b[3] = a01 * a12 - a02 * a11;
  b[4] = a01 * a13 - a03 * a11;
  b[5] = a02 * a13 - a03 * a12;
  b[6] = a20 * a31 - a21 * a30;
  b[7] = a20 * a32 - a22 * a30;
  b[8] = a20 * a33 - a23 * a30;
  b[9] = a21 * a32 - a22 * a31;
  b[10] = a21 * a33 - a23 * a31;
  b[11] = a22 * a33 - a23 * a32;
  const d = 1 / (b[0] * b[11] - b[1] * b[10] + b[2] * b[9] + b[3] * b[8] - b[4] * b[7] + b[5] * b[6]);
  o[0] = (a11 * b[11] - a12 * b[10] + a13 * b[9]) * d;
  o[1] = (a02 * b[10] - a01 * b[11] - a03 * b[9]) * d;
  o[2] = (a31 * b[5] - a32 * b[4] + a33 * b[3]) * d;
  o[3] = (a22 * b[4] - a21 * b[5] - a23 * b[3]) * d;
  o[4] = (a12 * b[8] - a10 * b[11] - a13 * b[7]) * d;
  o[5] = (a00 * b[11] - a02 * b[8] + a03 * b[7]) * d;
  o[6] = (a32 * b[2] - a30 * b[5] - a33 * b[1]) * d;
  o[7] = (a20 * b[5] - a22 * b[2] + a23 * b[1]) * d;
  o[8] = (a10 * b[10] - a11 * b[8] + a13 * b[6]) * d;
  o[9] = (a01 * b[8] - a00 * b[10] - a03 * b[6]) * d;
  o[10] = (a30 * b[4] - a31 * b[2] + a33 * b[0]) * d;
  o[11] = (a21 * b[2] - a20 * b[4] - a23 * b[0]) * d;
  o[12] = (a11 * b[7] - a10 * b[9] - a12 * b[6]) * d;
  o[13] = (a00 * b[9] - a01 * b[7] + a02 * b[6]) * d;
  o[14] = (a31 * b[1] - a30 * b[3] - a32 * b[0]) * d;
  o[15] = (a20 * b[3] - a21 * b[1] + a22 * b[0]) * d;
  return o;
};
const persp = (fy, as, n, f) => {
  const t = 1 / Math.tan(fy / 2), o = new Float32Array(16);
  o[0] = t / as;
  o[5] = t;
  o[10] = -(f + n) / (f - n);
  o[11] = -1;
  o[14] = -2 * f * n / (f - n);
  return o;
};
const planes = m => {
  const P = [], r = i => [m[i], m[4 + i], m[8 + i], m[12 + i]], w = r(3);
  for (let i = 0; i < 3; i++) {
    const a = r(i);
    for (const s of [1, -1]) {
      const p = [w[0] + s * a[0], w[1] + s * a[1], w[2] + s * a[2], w[3] + s * a[3]], l = Math.hypot(p[0], p[1], p[2]);
      P.push(p.map(v => v / l));
    }
  }
  return P;
};
const boxIn = (P, x0, y0, z0, x1, y1, z1) => {
  for (const p of P)
    if (p[0] * (p[0] > 0 ? x1 : x0) + p[1] * (p[1] > 0 ? y1 : y0) + p[2] * (p[2] > 0 ? z1 : z0) + p[3] < 0) return false;
  return true;
};
const sphIn = (P, x, y, z, r) => {
  for (const p of P) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false;
  return true;
};

export const QUAL = {
  low: {
    name: 'Nhẹ',
    scale: .75,
    msaa: 0,
    sm: 1024,
    soft: 0,
    bump: 0,
    ao: 0,
    refl: .33,
    r0: 200,
    r1: 900,
    casc: [16, 60, 220, 700],
    prop: .7,
    dyn: 768
  },
  med: {
    name: 'Vừa',
    scale: 1,
    msaa: 2,
    sm: 1536,
    soft: 1,
    bump: 0,
    ao: 0,
    refl: .4,
    r0: 250,
    r1: 1200,
    casc: [14, 52, 190, 700],
    prop: .85,
    dyn: 1024
  },
  ultra: {
    name: 'Siêu nét',
    scale: 1,
    msaa: 2,
    sm: 3072,
    soft: 1,
    bump: 1,
    ao: 1,
    refl: .7,
    r0: 400,
    r1: 1750,
    casc: [16, 56, 210, 800],
    prop: 1.4,
    dyn: 2048,
    tex: 1024,
    hq: 1
  },
  high: {
    name: 'Đẹp',
    scale: 1,
    msaa: 4,
    sm: 2048,
    soft: 1,
    bump: 1,
    ao: 1,
    refl: .5,
    r0: 300,
    r1: 1500,
    casc: [14, 48, 180, 700],
    prop: 1,
    dyn: 1536
  }
};
// the card this page really runs on
export const gpu = (() => {
  let n;
  return () => {
    if (n != null) return n;
    try {
      const g = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' }),
        e = g.getExtension('WEBGL_debug_renderer_info');
      n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER));
      g.getExtension('WEBGL_lose_context')?.loseContext();
    } catch { n = ''; }
    return n;
  };
})();
export const weak = () => /Intel|Radeon(\(TM\))? (Vega|Graphics|\d{3}M)|SwiftShader|Basic Render/i.test(gpu()) && !strong(); // graphics built into the processor
export const strong = () => /RTX|GTX 1[06]|GeForce [34]0|Radeon RX|Arc\(TM\) [AB]\d/i.test(gpu());
const RAD = { tree: 9 }, FARP = [26, 70, 120]; // prop detail distances

export class Renderer {
  constructor(canvas, q, compact = false) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('nogl');
    this.cv = canvas;
    this.compact = compact;
    this.q = this.quality(q);
    this.qn = q;
    this.fl = !!gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');
    this.an = gl.getExtension('EXT_texture_filter_anisotropic');
    this.par = gl.getExtension('KHR_parallel_shader_compile');
    this.HDR = this.fl ? [gl.R11F_G11F_B10F, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
    this.stat = { calls: 0, tris: 0 };
    this.progs = {};
    this.ubo = [0, 1, 2, 3].map(() => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.UNIFORM_BUFFER, b);
      gl.bufferData(gl.UNIFORM_BUFFER, 704, gl.DYNAMIC_DRAW);
      return b;
    });
    this.U = new Float32Array(176);
    const quad = this.quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.empty = gl.createVertexArray();
    this.big = this.plane(16000);
    this.dyn = gl.createBuffer();
    this.dynS = gl.createBuffer();
    this.sun = [0, 1, 0];
    this.casc = [0, 1, 2, 3].map(() => ({ ok: false, c: [0, 0, 0], m: new Float32Array(16) }));
    this.lr = { x: 1e9, z: 1e9, S: 512, ver: -1 };
    this.mk();
    // the view from above is kept twice: one is shown while the other is being painted
    const topSize = this.topSize = compact ? 512 : 1024;
    this.tops = [0, 1].map(() => {
      const lampT = this.tex2(topSize, topSize, ...this.HDR, gl.LINEAR, gl.CLAMP_TO_EDGE),
        lampF = this.fbo(lampT),
        hgtT = this.tex2(topSize, topSize, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE),
        hgtF = this.fbo(hgtT),
        rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, topSize, topSize);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      return { lampT, lampF, hgtT, hgtF };
    });
    Object.assign(this, this.tops[0]);
    this.shadowAlloc();
    this.models = {};
    this.sz = new Float32Array(64);
    this.W = this.H = 0;
    this.act = new Actors(this);
  }
  plane(s) {
    const gl = this.gl, v = gl.createVertexArray(), b = gl.createBuffer(), P = [];
    const n = 24;
    const g = i => {
      const t = i / n * 2 - 1;
      return Math.sign(t) * Math.pow(Math.abs(t), 2.6) * s;
    };
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = g(i), c = g(i + 1), d = g(j), e = g(j + 1);
        P.push(a, d, a, e, c, e, a, d, c, e, c, d);
      }
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return { v, n: P.length / 2 };
  }
  tex2(w, h, i, f, t, min, wrap, data = null) {
    const gl = this.gl, x = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, x);
    if (data && data.width) {
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texImage2D(gl.TEXTURE_2D, 0, i, f, t, data);
    } else {
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, data);
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, min === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    if (min === gl.LINEAR_MIPMAP_LINEAR) gl.generateMipmap(gl.TEXTURE_2D);
    return x;
  }
  fbo(t, dep) {
    const gl = this.gl, f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    if (t)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    if (dep)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dep, 0);
    return f;
  }
  shadowAlloc() {
    const gl = this.gl, n = this.q.sm;
    if (this.shT) gl.deleteTexture(this.shT);
    this.shT = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.shT);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT16, n, n, 5);
    const p = (k, v) => gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    p(gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    p(gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    p(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    p(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    p(gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    p(gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.lay = [0, 1, 2, 3, 4];
    this.jobs = [];
    this.shF = this.lay.map(i => {
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, this.shT, 0, i);
      gl.drawBuffers([gl.NONE]);
      return f;
    });
    for (const c of this.casc) c.ok = false;
  }
  // ---- programs
  prog(key, vs, fs, defs = '') {
    const gl = this.gl,
      D = defs.split(' ').filter(Boolean).map(d => '#define ' + d + '\n').join(''),
      src = s => s.replace('#version 300 es\n', '#version 300 es\n' + D),
      p = gl.createProgram(),
      sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => {
        const o = gl.createShader(t);
        gl.shaderSource(o, src(s));
        gl.compileShader(o);
        gl.attachShader(p, o);
        return o;
      });
    gl.linkProgram(p);
    this.progs[key] = { p, sh, key, u: null };
  }
  // moving picture on a flat screen (m = 0) or the light of its projector (m = 1)
  film(f, m) {
    const gl = this.gl, u = this.use('scr');
    gl.activeTexture(gl.TEXTURE14);
    if (!this.filmT) {
      this.filmT = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.filmT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      f.up = 1;
    } else gl.bindTexture(gl.TEXTURE_2D, this.filmT);
    if (f.up) {
      f.up = 0;
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f.src);
        gl.generateMipmap(gl.TEXTURE_2D);
      } catch { }
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    }
    gl.uniform1i(u.uF, 14);
    gl.uniform3fv(u.uA, f.a);
    gl.uniform3fv(u.uB, f.b);
    gl.uniform3fv(u.uE, f.eye);
    gl.uniform1f(u.uM, m);
    gl.uniform4f(u.uP, f.fit[0], f.fit[1], f.gain, .012 * f.beam);
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, m ? 288 : 6);
    this.stat.calls++;
  }
  use(key) {
    const gl = this.gl, P = this.progs[key];
    if (!P.u) {
      if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) {
        const log = P.sh.map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(P.p);
        console.error('shader ' + key + ': ' + log);
        throw new Error('shader ' + key + ' ' + log.slice(0, 400));
      }
      P.u = {};
      const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const a = gl.getActiveUniform(P.p, i), nm = a.name.replace(/\[0\]$/, '');
        P.u[nm] = gl.getUniformLocation(P.p, a.name);
      }
      const b = gl.getUniformBlockIndex(P.p, 'Frame');
      if (b !== gl.INVALID_INDEX && b < 1e6) gl.uniformBlockBinding(P.p, b, 0);
      gl.useProgram(P.p);
      const T = {
        uTex: 0,
        uShT: 1,
        uLampT: 2,
        uHgtT: 3,
        uNoi: 4,
        uLand: 5,
        uImp: 6,
        uRef: 7,
        uWav: 8,
        uMap: 9,
        uA: 10,
        uB: 11,
        uAO: 12,
        uZ: 13,
        uMask: 14,
        uBone: 15,
        uPC: 16,
        uPN: 17,
        uShDT: 18,
        uDet: 19,
        uMat: 20,
        uShR: 21,
        uVo: 22,
        uPb0: 23,
        uPb1: 24,
        uHi: 25
      };
      for (const k in T) if (P.u[k]) gl.uniform1i(P.u[k], T[k]);
    }
    gl.useProgram(P.p);
    this.cur = P;
    return P.u;
  }
  mk() {
    const S = SRC,
      q = this.q,
      m = (q.soft ? 'SOFT ' : '') + (q.bump ? 'BUMP ' : '') + (q.hq ? 'HQ ' : ''),
      x = q.bump ? 'MATS ' : '',
      a = q.msaa ? 'A2C ' : '';
    const P = (k, v, f, d) => this.prog(k, v, f, d);
    P('ws', S.VS_WORLD, S.FS_WORLD, m + x);
    P('wc', S.VS_WORLD, S.FS_WORLD, m + a + 'CUT');
    P('wl', S.VS_WORLD, S.FS_WORLD, m + 'LANDM');
    P('is', S.VS_WORLD, S.FS_WORLD, m + x + 'INST INSTF');
    P('ic', S.VS_WORLD, S.FS_WORLD, m + a + 'INST INSTF CUT');
    P('rs', S.VS_WORLD, S.FS_WORLD, 'CLIP');
    P('rc', S.VS_WORLD, S.FS_WORLD, 'CLIP CUT');
    P('rl', S.VS_WORLD, S.FS_WORLD, 'CLIP LANDM');
    P('ris', S.VS_WORLD, S.FS_WORLD, 'CLIP INST INSTF');
    P('ric', S.VS_WORLD, S.FS_WORLD, 'CLIP INST INSTF CUT');
    P('ds', S.VS_WORLD, S.FS_DEPTH, 'DEPTH');
    P('dc', S.VS_WORLD, S.FS_DEPTH, 'DEPTH CUT');
    P('dis', S.VS_WORLD, S.FS_DEPTH, 'DEPTH INST');
    P('dic', S.VS_WORLD, S.FS_DEPTH, 'DEPTH INST CUT');
    P('hs', S.VS_WORLD, S.FS_HEIGHT, 'DEPTH');
    if (q.hq) {
      P('hl', S.VS_WORLD, S.FS_HEIGHT, 'DEPTH LANDM');
      P('gra', S.VS_GRASS, S.FS_GRASS, m);
    }
    P('ms', S.VS_MAN, S.FS_MAN, m);
    P('rms', S.VS_MAN, S.FS_MAN, 'CLIP NOSHADOW');
    P('mds', S.VS_MAN, S.FS_MAND, 'DEPTH');
    P('cs', S.VS_WORLD, S.FS_WORLD, m + 'PARTS');
    P('rcs', S.VS_WORLD, S.FS_WORLD, 'CLIP PARTS');
    P('cds', S.VS_WORLD, S.FS_DEPTH, 'DEPTH PARTS');
    P('spd', S.VS_SPOT, S.FS_SPOT, 'DARK');
    P('spl', S.VS_SPOT, S.FS_SPOT);
    P('col', S.VS_COL, S.FS_COL);
    P('gls', S.VS_WORLD, S.FS_GLASS, m);
    P('scr', S.VS_SCR, S.FS_SCR);
    P('sky', S.VS_FULL, S.FS_SKY);
    P('wat', S.VS_WATER, S.FS_WATER, m);
    P('far', S.VS_FAR, S.FS_FAR);
    P('bb', S.VS_BB, S.FS_BB, '');
    P('rbb', S.VS_BB, S.FS_BB, 'CLIP NOSHADOW');
    P('dbb', S.VS_BB, S.FS_BB, 'DEPTH');
    P('imp', S.VS_IMP, S.FS_IMP);
    P('lm', S.VS_LMAP, S.FS_LMAP);
    P('glow', S.VS_GLOW, S.FS_GLOW);
    P('puf', S.VS_PUFF, S.FS_PUFF);
    P('dn', S.VS_FULL, S.FS_DOWN);
    if (q.hq) P('eye', S.VS_FULL, S.FS_EYE);
    P('up', S.VS_FULL, S.FS_UP);
    P('ao', S.VS_FULL, S.FS_AO, q.hq ? 'HQ' : '');
    if (q.hq) {
      P('fx', S.VS_FULL, S.FS_FX);
      P('taa', S.VS_FULL, S.FS_TAA);
      P('vol', S.VS_FULL, S.FS_VOL);
      P('volb', S.VS_FULL, S.FS_VOLB);
    }
    P('aob', S.VS_FULL, S.FS_AOB, q.hq ? 'HQ' : '');
    P('post', S.VS_FULL, S.FS_POST, q.hq ? 'HQ' : q.msaa ? '' : 'FXAA');
  }
  quality(name) {
    const q = { ...QUAL[name] };
    if (this.compact) Object.assign(q, { sm: 512, dyn: 512, r0: 150, r1: 600, hq: 0, msaa: 0, ao: 0, bump: 0, soft: 0 });
    return q;
  }
  setQuality(name) {
    const old = this.q;
    this.q = this.quality(name);
    this.qn = name;
    for (const k in this.progs) this.gl.deleteProgram(this.progs[k].p);
    this.progs = {};
    this.mk();
    if (old.sm !== this.q.sm) this.shadowAlloc();
    this.jobs = [];
    if (old.dyn !== this.q.dyn) this.act.alloc();
    for (const c of this.casc) c.ok = false;
    this.W = 0;
  }
  // ---- data
  initTextures(n, limit = Infinity) {
    const gl = this.gl, S = this.ts = Math.min(this.q.tex || 512, limit);
    this.texA = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texA);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(S) + 1, gl.SRGB8_ALPHA8, S, S, n);
    const p = (k, v) => gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    p(gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    p(gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    p(gl.TEXTURE_WRAP_S, gl.REPEAT);
    p(gl.TEXTURE_WRAP_T, gl.REPEAT);
    if (this.an)
      gl.texParameterf(gl.TEXTURE_2D_ARRAY, this.an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(this.qn === 'low' ? 2 : 8, gl.getParameter(this.an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }
  putLayer(i, data) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texA);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, this.ts, this.ts, 1, gl.RGBA, gl.UNSIGNED_BYTE, data);
  }
  finishTextures(noise, wave, land, lw, lh, map) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texA);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    const M = gl.LINEAR_MIPMAP_LINEAR;
    this.matter();
    this.noiT = this.tex2(256, 256, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, M, gl.REPEAT, noise);
    this.wavT = this.tex2(256, 256, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, M, gl.REPEAT, wave);
    if (this.an)
      gl.texParameterf(gl.TEXTURE_2D, this.an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    this.landT = this.tex2(lw, lh, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.NEAREST, gl.CLAMP_TO_EDGE, land);
    this.maskWidth = this.maskHeight = 1;
    this.maskT = this.tex2(1, 1, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.NEAREST, gl.CLAMP_TO_EDGE, new Uint8Array(1));
    this.mapT = this.tex2(0, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, M, gl.CLAMP_TO_EDGE, map);
  }
  // relief pictures and the table of what every surface is made of
  matter() {
    const gl = this.gl, A = gl.TEXTURE_2D_ARRAY, t = this.detT = gl.createTexture();
    gl.bindTexture(A, t);
    gl.texStorage3D(A, 10, gl.RGBA8, 512, 512, DN.length);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    paintRelief().forEach((d, i) => gl.texSubImage3D(A, 0, 0, 0, i, 512, 512, 1, gl.RGBA, gl.UNSIGNED_BYTE, d));
    gl.generateMipmap(A);
    gl.texParameteri(A, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(A, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (this.an) gl.texParameterf(A, this.an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    const r = matterRows();
    this.matT = this.tex2(r.length / 8, 2, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST, gl.CLAMP_TO_EDGE, r);
    // the shadow maps read as plain depth, to find how far away the thing is that throws the shadow
    const s = this.raw = gl.createSampler();
    gl.samplerParameteri(s, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.samplerParameteri(s, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.samplerParameteri(s, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.samplerParameteri(s, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.samplerParameteri(s, gl.TEXTURE_COMPARE_MODE, gl.NONE);
    gl.bindSampler(21, s);
  }
  mesh(o) {
    const gl = this.gl, v = gl.createVertexArray(), b = gl.createBuffer(), i = gl.createBuffer();
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, o.vb, gl.STATIC_DRAW);
    this.attr();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i);
    const s = o.nv < 65536, ib = s ? new Uint16Array(new Uint32Array(o.ib)) : new Uint32Array(o.ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ib, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const c = o.cnt, of = [0, c[0], c[0] + c[1], c[0] + c[1] + c[2]];
    return {
      v,
      b,
      i,
      ty: s ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT,
      bs: s ? 2 : 4,
      c,
      of,
      x: o.cx,
      z: o.cz,
      sc: o.sc,
      y0: o.y0,
      y1: o.y1,
      n: ib.length
    };
  }
  attr() {
    const gl = this.gl;
    for (let k = 0; k < 5; k++) gl.enableVertexAttribArray(k);
    gl.vertexAttribPointer(0, 4, gl.SHORT, false, ST, 0);
    gl.vertexAttribPointer(1, 4, gl.BYTE, true, ST, 8);
    gl.vertexAttribPointer(2, 2, gl.SHORT, false, ST, 12);
    gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, ST, 16);
    gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_BYTE, ST, 20);
  }
  free(m) {
    const gl = this.gl;
    m.dead = true;
    gl.deleteVertexArray(m.v);
    gl.deleteBuffer(m.b);
    gl.deleteBuffer(m.i);
  }
  quads(buf, own) {
    const gl = this.gl, v = gl.createVertexArray();
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    for (const k of [5, 6]) {
      gl.enableVertexAttribArray(k);
      gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, (k - 5) * 16);
      gl.vertexAttribDivisor(k, 1);
    }
    gl.bindVertexArray(null);
    return { v, b: own ? buf : null };
  }
  instSet(data) {
    const gl = this.gl, b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const q = this.quads(b, 1);
    q.n = data.length / 8;
    return q;
  }
  freeSet(q) {
    q.dead = true;
    this.gl.deleteVertexArray(q.v);
    this.gl.deleteBuffer(q.b);
  }
  addModel(o) {
    const gl = this.gl, m = this.mesh(o);
    gl.bindVertexArray(m.v);
    for (const k of [5, 6]) {
      gl.enableVertexAttribArray(k);
      gl.vertexAttribDivisor(k, 1);
    }
    gl.bindVertexArray(null);
    const e = this.models[o.id] ||= { l: [], tree: o.tree, id: o.id };
    e.l[o.lod] = m;
    if (!o.lod) {
      const p = new Int16Array(o.vb), s = o.sc;
      let r = 0;
      for (let i = 0; i < o.nv; i++)
        r = Math.max(r, Math.abs(p[i * 12]) * s, Math.abs(p[i * 12 + 2]) * s);
      e.r = Math.max(r, (o.y1 - o.y0) / 2);
      e.hw = r;
      e.y0 = o.y0;
      e.y1 = o.y1;
    }
  }
  impostors() {
    const gl = this.gl, N = this.compact ? 128 : this.ts > 512 ? 512 : 256;
    this.impT = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.impT);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(N) + 1, gl.SRGB8_ALPHA8, N, N, 16);
    const p = (k, v) => gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    p(gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    p(gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    p(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    p(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const rb = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, N, N);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    gl.viewport(0, 0, N, N);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.clearColor(0, 0, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texA);
    const u = this.use('imp');
    for (let id = 0; id < 16; id++) {
      const m = this.models[id];
      if (!m || !m.tree) continue;
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.impT, 0, id);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const w = m.hw * 1.02, y0 = Math.max(m.y0, -.9) - .05, y1 = m.y1 + .1;
      this.sz.set([w, y0, y1, 0], id * 4);
      gl.uniform4f(u.uBox, w, y0, y1, 0);
      gl.uniform1f(u.uS, m.l[0].sc);
      gl.bindVertexArray(m.l[0].v);
      gl.vertexAttrib4f(5, 0, 0, 0, 0);
      for (const k of [5, 6]) gl.disableVertexAttribArray(k);
      gl.drawElements(gl.TRIANGLES, m.l[0].n, m.l[0].ty, 0);
      for (const k of [5, 6]) gl.enableVertexAttribArray(k);
    }
    gl.bindVertexArray(null);
    gl.deleteFramebuffer(f);
    gl.deleteRenderbuffer(rb);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.impT);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  }
  size(w, h, scale) {
    const gl = this.gl, q = this.q;
    if (this.cv.width !== w) this.cv.width = w;
    if (this.cv.height !== h) this.cv.height = h;
    const W = Math.max(16, Math.round(w * scale)), H = Math.max(16, Math.round(h * scale));
    if (this.W === W && this.H === H) return;
    this.W = W;
    this.H = H;
    const D = this.res;
    if (D) {
      D.t.forEach(t => gl.deleteTexture(t));
      D.f.forEach(f => gl.deleteFramebuffer(f));
      D.r.forEach(r => gl.deleteRenderbuffer(r));
    }
    const R = this.res = { t: [], f: [], r: [] },
      T = (w, h, fm = this.HDR, min = gl.LINEAR) => {
        const t = this.tex2(w, h, ...fm, min, gl.CLAMP_TO_EDGE);
        R.t.push(t);
        return t;
      },
      FB = (t, d) => {
        const f = this.fbo(t, d);
        R.f.push(f);
        return f;
      };
    const DZ = [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT];
    R.a = T(W, H);
    R.z = T(W, H, DZ, gl.NEAREST);
    R.af = FB(R.a, R.z);
    if (q.msaa) {
      const s = Math.min(q.msaa, gl.getParameter(gl.MAX_SAMPLES));
      const rb = fm => {
        const r = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, r);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, fm, W, H);
        R.r.push(r);
        return r;
      };
      const c = rb(this.HDR[0]), d = rb(gl.DEPTH_COMPONENT24);
      R.mf = gl.createFramebuffer();
      R.f.push(R.mf);
      gl.bindFramebuffer(gl.FRAMEBUFFER, R.mf);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    }
    const rw = R.rw = Math.max(8, W * q.refl | 0), rh = R.rh = Math.max(8, H * q.refl | 0);
    R.rt = T(rw, rh);
    R.rz = T(rw, rh, DZ, gl.NEAREST);
    R.rf = FB(R.rt, R.rz);
    R.bl = [];
    let bw = W >> 1, bh = H >> 1;
    for (let i = 0; i < 6 && bw > 6 && bh > 6; i++) {
      const t = T(bw, bh);
      R.bl.push({ t, f: FB(t), w: bw, h: bh });
      bw >>= 1;
      bh >>= 1;
    }
    if (q.ao) {
      const aw = R.aw = W >> 1, ah = R.ah = H >> 1, fm = !q.hq ? [gl.RG8, gl.RG, gl.UNSIGNED_BYTE] : this.fl ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
      R.ao = [T(aw, ah, fm), T(aw, ah, fm)];
      R.aof = R.ao.map(t => FB(t));
    }
    if (q.hq) {
      R.b = T(W, H);
      R.bf = FB(R.b);
      const vw = R.vw = W >> 1, vh = R.vh = H >> 1, fm = this.fl ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
      R.vo = [T(vw, vh, fm), T(vw, vh, fm)];
      R.vof = R.vo.map(t => FB(t));
      R.hi = [T(W, H, fm), T(W, H, fm)];
      R.hif = R.hi.map(t => FB(t));
      R.gq = T(W >> 2, H >> 2);
      R.gqf = FB(R.gq);
      R.ex = T(1, 1, fm);
      R.exf = FB(R.ex);
      this.eyeT = 0;
      this.hist = null;
    }
  }
  // where the car we drive stands (x, y, z of its middle, yaw, half sizes) and how far it went since the last frame
  carBox(u, cam) {
    const gl = this.gl, c = this.car, p = this.carP;
    if (!c) return gl.uniform4f(u.uBv, 0, 0, 0, 0);
    gl.uniform4f(u.uBx, c[0] - cam[0], c[1] - cam[1], c[2] - cam[2], Math.cos(c[3]));
    gl.uniform4f(u.uBh, c[4], c[5], c[6], Math.sin(c[3]));
    const q = p || c, o = p && this.pv ? this.pv.c : cam;
    gl.uniform4f(u.uBv, q[0] - o[0], q[1] - o[1], q[2] - o[2], 1);
    gl.uniform4f(u.uBr, Math.cos(q[3]), Math.sin(q[3]), 0, 0);
  }
  // ---- frame
  frame(i, vp, cam, env, clip = -99, skyz = 1) {
    const U = this.U, gl = this.gl;
    U.set(vp, 0);
    for (let k = 0; k < 4; k++) {
      const c = this.casc[k];
      U.set(c.ok ? this.shMat(c, cam) : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9, 9, 9, 1], 16 + k * 16);
    }
    const lr = this.indoor ? { x: 1e6, z: 1e6, S: this.lr.S } : this.lr;
    U.set([
      ...cam,
      env.time,
      ...this.sun,
      0,
      ...env.sunC,
      1,
      ...env.top,
      env.night,
      ...env.bot,
      env.win,
      env.fog,
      env.fogH,
      env.lamp,
      env.sign,
      ...this.casc.map((c, k) => this.q.casc[k] * 2 / this.q.sm),
      lr.x - cam[0],
      lr.z - cam[2],
      1 / lr.S,
      this.q.hq ? this.fno % 64 : 0,
      env.wind[0],
      env.wind[1],
      env.wind[2],
      0,
      env.exp,
      env.wet,
      this.W,
      this.H,
      ...env.zen,
      env.rain || 0,
      ...env.hor,
      env.cab || 0,
      ...env.glow,
      env.cloud,
      this.w0[0],
      this.w0[1],
      this.w0[2],
      this.w0[3],
      clip,
      skyz,
      this.lay[2],
      this.lay[3]
    ], 80);
    {
      const a = this.act, c = a.c;
      if (c.ok && i < 2) {
        U.set(this.shMat(c, cam), 140);
        U.set([1, a.span * 2 / a.res, 0, 0], 156);
      } else U[156] = 0;
    }
    if (this.indoor) U.set([this.mirrorY || 0, i === 0 && this.mirrorY ? 1 : 0, 0, -1], 164);
    else if (this.room) U.set(this.room, 160);
    else U[167] = 0;
    const p = this.pb;
    if (p && p.n > 5 && i === 0) {
      const a = p.at[p.a], b = p.at[p.b];
      U.set([a[0] - cam[0], a[1] - cam[1], a[2] - cam[2], 1, b[0] - cam[0], b[1] - cam[1], b[2] - cam[2], p.k], 168);
    } else U.fill(0, 168);
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo[i]);
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, U);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo[i]);
  }
  shMat(c, cam) {
    const m = c.m, dx = cam[0] - c.c[0], dy = cam[1] - c.c[1], dz = cam[2] - c.c[2], o = new Float32Array(16);
    for (let r = 0; r < 3; r++) {
      o[r] = m[r] * .5;
      o[4 + r] = m[4 + r] * .5;
      o[8 + r] = m[8 + r] * .5;
      o[12 + r] = (m[r] * dx + m[4 + r] * dy + m[8 + r] * dz + m[12 + r]) * .5 + .5;
    }
    o[15] = 1;
    return o;
  }
  draw(m, g0, g1) {
    let n = 0;
    for (let g = g0; g <= g1; g++) n += m.c[g];
    if (!n) return;
    this.gl.drawElements(this.gl.TRIANGLES, n, m.ty, m.of[g0] * m.bs);
    this.stat.calls++;
    this.stat.tris += n / 3;
  }
  tiles(list, cam, u, pick, g0, g1) {
    const gl = this.gl;
    for (const t of list) {
      const m = pick(t);
      if (!m || m.dead || !(m.c[g0] || m.c[g1])) continue;
      gl.uniform4f(u.uOrg, m.x - cam[0], -cam[1], m.z - cam[2], m.sc);
      gl.bindVertexArray(m.v);
      this.draw(m, g0, g1);
    }
  }
  // sort nearby props into per-model batches
  gather(tiles, cam, P, near, far, prop, mode, extra) {
    const B = {};
    let tot = 0;
    const add = (id, l, d, i) => {
      const e = (B[id] ||= [[], []])[l];
      e.push(d, i);
      tot++;
    },
      md = this.models,
      nn = near * near,
      ff = far * far;
    const one = d => {
      for (let i = 0; i < d.length; i += 8) {
        const id = d[i], m = md[id];
        if (!m) continue;
        const x = d[i + 1] - cam[0], y = d[i + 2] - cam[1], z = d[i + 3] - cam[2], q = x * x + z * z, sc = d[i + 5];
        if (m.tree) {
          if (q > ff) continue;
          if (P && !sphIn(P, x, y + m.y1 * sc * .5, z, m.r * 1.15 * sc)) continue;
          add(id, q < nn && !mode ? 0 : 1, d, i);
        } else {
          const r = m.r,
            D = (id === 44 || id === 45 ? 1700 : id > 112 && id < 116 ? 230 : id > 115 && id < 120 ? 48 : id > 119 ? 85 : id > 45 && id < 57 ? 90 : r > 3.5 ? 420 : r > 2 ? 260 : r > 1 ? 150 : 95) * prop;
          if (q > D * D || (mode && q > ff)) continue;
          if (P && !sphIn(P, x, y + r * .6, z, r * 1.5)) continue;
          const near0 = (id === 44 || id === 45 ? 130 : id > 170 ? 12 : id > 119 ? 21 : id > 45 && id < 57 ? 26 : r > 2 ? 70 : r > .9 ? 24 : 34) * prop;
          add(id, q < near0 * near0 && !mode ? 0 : 1, d, i);
        }
      }
    };
    for (const t of tiles) if (t.inst) one(t.inst);
    if (extra) one(extra);
    const data = new Float32Array(tot * 8), out = [];
    let o = 0;
    for (const id in B)
      for (let l = 0; l < 2; l++) {
        const a = B[id][l];
        if (!a.length) continue;
        const s = o;
        for (let k = 0; k < a.length; k += 2) {
          const d = a[k], i = a[k + 1];
          data[o++] = d[i + 1];
          data[o++] = d[i + 2];
          data[o++] = d[i + 3];
          data[o++] = d.tilt ? d.tilt[i >> 3] : 0;
          data[o++] = d[i + 4];
          data[o++] = d[i + 5];
          data[o++] = d[i + 6];
          data[o++] = d[i + 7];
        }
        out.push({ m: md[id].l[l], off: s * 4, n: a.length / 2 });
      }
    return { data, out };
  }
  batches(S, buf, u, g0, g1) {
    const gl = this.gl;
    for (const e of S.out) {
      const m = e.m;
      let n = 0;
      for (let g = g0; g <= g1; g++) n += m.c[g];
      if (!n) continue;
      gl.uniform4f(u.uOrg, 0, 0, 0, m.sc);
      gl.bindVertexArray(m.v);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 32, e.off);
      gl.vertexAttribPointer(6, 4, gl.FLOAT, false, 32, e.off + 16);
      gl.drawElementsInstanced(gl.TRIANGLES, n, m.ty, m.of[g0] * m.bs, e.n);
      this.stat.calls++;
      this.stat.tris += n / 3 * e.n;
    }
  }
  upload(buf, d) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, d, gl.STREAM_DRAW);
  }
  // Four shadow maps round the camera. The two small ones are drawn at once, the two big ones are painted
  // on a spare layer a few tiles per frame and shown when finished, so no single frame has to pay for all.
  shadows(w, cam, env) {
    const L = this.sun, q = this.q, now = performance.now();
    let did = 0;
    for (let k = 0; k < 4; k++) {
      const c = this.casc[k],
        R = q.casc[k],
        mv = Math.hypot(cam[0] - c.c[0], (cam[1] - c.c[1]) * .7, cam[2] - c.c[2]),
        sd = c.s ? c.s[0] * L[0] + c.s[1] * L[1] + c.s[2] * L[2] : 0;
      const stale = !c.ok || mv > R * .13 || sd < [1 - 2e-7, 1 - 5e-7, 1 - 4e-6, 1 - 2e-5][k] || c.ver !== w.vers[k] && (k > 1 ? now - c.at > (k > 2 ? 1500 : 600) : true);
      if (!stale) continue;
      const far = k > 1 && c.ok && mv < R * .6;
      if (far) {
        if (!this.jobs.some(j => j.k === k || j.k > 1 && j.k < 4)) this.jobs.push({ k, run: this.cascade(k, w, cam, env, 4) });
        continue;
      }
      if (did && c.ok) continue;
      did++;
      this.jobs = this.jobs.filter(j => j.k !== k);
      for (const _ of this.cascade(k, w, cam, env, this.lay[k])) this.stat.calls++;
    }
    return did;
  }
  // one step of the slow painting. The next job waits until this one is done.
  chores(busy) {
    const j = this.jobs[0];
    if (!j || busy && (j.wait = (j.wait || 0) + 1) < 3) return;
    j.wait = 0;
    if (j.run.next().done) this.jobs.shift();
  }
  *cascade(k, w, cam, env, slot) {
    const gl = this.gl, L = this.sun.slice(), q = this.q, c = this.casc[k], R = q.casc[k], ver = w.vers[k], spread = slot === 4;
    const up = Math.abs(L[1]) > .99 ? [0, 0, 1] : [0, 1, 0];
    let r = [up[1] * L[2] - up[2] * L[1], up[2] * L[0] - up[0] * L[2], up[0] * L[1] - up[1] * L[0]];
    const l = Math.hypot(...r);
    r = r.map(v => v / l);
    const u = [L[1] * r[2] - L[2] * r[1], L[2] * r[0] - L[0] * r[2], L[0] * r[1] - L[1] * r[0]];
    const tx = R * 2 / q.sm,
      a = Math.round((cam[0] * r[0] + cam[1] * r[1] + cam[2] * r[2]) / tx) * tx,
      b = Math.round((cam[0] * u[0] + cam[1] * u[1] + cam[2] * u[2]) / tx) * tx,
      d = cam[0] * L[0] + cam[1] * L[1] + cam[2] * L[2],
      C = [0, 1, 2].map(i => r[i] * a + u[i] * b + L[i] * d),
      zr = R + 190,
      m = new Float32Array([r[0] / R, u[0] / R, -L[0] / zr, 0, r[1] / R, u[1] / R, -L[1] / zr, 0, r[2] / R, u[2] / R, -L[2] / zr, 0, 0, 0, 0, 1]);
    const show = () => Object.assign(c, { c: C, m, ok: true, s: L, ver, at: performance.now() });
    if (!spread) show();
    const P = planes(m),
      ls = w.pick(C, R * 1.6 + 60, k < 2 ? q.r0 : k === 2 ? 70 : 0).filter(t => boxIn(P, t.x0 - C[0], -6 - C[1], t.z0 - C[2], t.x0 + 128 - C[0], t.y1 - C[1], t.z0 + 128 - C[2]));
    const on = cull => {
      this.frame(2, m, C, env);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shF[slot]);
      gl.viewport(0, 0, q.sm, q.sm);
      gl.colorMask(false, false, false, false);
      gl.depthMask(true);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.7, 3);
      if (cull) {
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.BACK);
      } else gl.disable(gl.CULL_FACE);
    };
    const off = () => {
      gl.disable(gl.CULL_FACE);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.colorMask(true, true, true, true);
    };
    const use = n => {
      const U = this.use(n);
      gl.uniformMatrix4fv(U.uLVP, false, m);
      return U;
    };
    on(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const g1 = k < 2 ? 1 : 0, solid = ls.concat((w.shade || w.marks).filter(q => sphIn(P, q.x - C[0], q.y - C[1], q.z - C[2], q.r)));
    for (let i = 0; i < solid.length;) {
      const U = use('ds');
      let n = 0;
      const from = i;
      while (i < solid.length && (!spread || n < 9e5)) n += solid[i].m ? solid[i].m.c[0] + solid[i++].m.c[1] * g1 : +!++i;
      this.tiles(solid.slice(from, i), C, U, t => t.m, 0, g1);
      if (spread) {
        off();
        yield;
        on(true);
      }
    }
    gl.disable(gl.CULL_FACE);
    if (k < 2) this.tiles(ls, C, use('dc'), t => t.m, 3, 3);
    if (k < 3) {
      const S = this.gather(ls, C, P, k ? 0 : 18, k < 2 ? 95 : 200, .8, k ? 1 : 0, w.still || w.extra);
      this.upload(this.dynS, S.data);
      this.batches(S, this.dynS, use('dis'), 0, 1);
      this.batches(S, this.dynS, use('dic'), 3, 3);
    }
    if (k > 1) {
      const U = use('dbb');
      gl.uniform4fv(U.uSz, this.sz);
      gl.uniform4f(U.uCut, k === 2 ? 200 : 0, 0, 0, 0);
      const h = Math.hypot(L[0], L[2]) || 1;
      gl.uniform3f(U.uFace, L[0] / h, 0, L[2] / h);
      this.boards(ls);
    }
    off();
    if (spread) {
      [this.lay[k], this.lay[4]] = [this.lay[4], this.lay[k]];
      [this.shF[k], this.shF[4]] = [this.shF[4], this.shF[k]];
      show();
    }
  }
  boards(ls) {
    const gl = this.gl;
    for (const t of ls)
      if (t.trees && t.trees.n && !t.trees.dead) {
        gl.bindVertexArray(t.trees.v);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, t.trees.n);
        this.stat.calls++;
        this.stat.tris += t.trees.n * 2;
      }
  }
  topDown(w, cam, env) {
    if (w.indoor) return;
    const lr = this.lr, x = Math.round(cam[0] / 8) * 8 - 256, z = Math.round(cam[2] / 8) * 8 - 256, far = Math.hypot(x - lr.x, z - lr.z);
    if (far < 40 && (lr.ver === w.vers[4] || performance.now() - lr.at < 1200)) return;
    if (far < 150) {
      if (!this.jobs.some(j => j.k === 9)) this.jobs.push({ k: 9, run: this.above(w, x, z, env, true) });
      return;
    }
    this.jobs = this.jobs.filter(j => j.k !== 9);
    for (const _ of this.above(w, x, z, env, false)) this.stat.calls++;
  }
  *above(w, x, z, env, spread) {
    const gl = this.gl, ver = w.vers[4], hq = this.q.hq, to = this.tops.find(t => t.hgtT !== this.hgtT);
    const C = [x + 256, 0, z + 256], ls = w.pick(C, 420, hq ? 64 : 0);
    const m = new Float32Array([1 / 256, 0, 0, 0, 0, 0, -1 / 200, 0, 0, 1 / 256, 0, 0, 0, 0, 0, 1]);
    const on = n => {
      this.frame(2, m, C, env);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.hgtF);
      gl.viewport(0, 0, this.topSize, this.topSize);
      gl.depthMask(true);
      gl.disable(gl.CULL_FACE);
      const U = this.use(n);
      gl.uniformMatrix4fv(U.uLVP, false, m);
      return U;
    };
    on('hs');
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const part = function* (list, name, pick, g0, g1) {
      for (let i = 0; i < list.length;) {
        const from = i;
        let n = 0;
        while (i < list.length && (!spread || n < 9e5)) {
          const q = pick(list[i++]);
          if (q) for (let g = g0; g <= g1; g++) n += q.c[g];
        }
        this.tiles(list.slice(from, i), C, on(name), pick, g0, g1);
        if (spread) yield;
      }
    }.bind(this);
    if (hq) yield* part(ls, 'hl', t => t.land, 1, 1);
    yield* part(ls.concat(w.marks.filter(q => Math.abs(q.x - C[0]) < 400 && Math.abs(q.z - C[2]) < 400)), 'hs', t => t.m, 0, hq ? 1 : 0);
    this.frame(2, m, C, env);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, to.hgtT);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.lampF);
    gl.viewport(0, 0, this.topSize, this.topSize);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    this.use('lm');
    for (const t of hq ? w.pick(C, 420, 0) : ls)
      if (t.lights && !t.lights.dead) {
        gl.bindVertexArray(t.lights.v);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, t.lights.n);
      }
    if (w.markLights) {
      gl.bindVertexArray(w.markLights.v);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w.markLights.n);
    }
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    Object.assign(this, to);
    Object.assign(this.lr, { x, z, ver, at: performance.now() });
  }
  bindAll() {
    const gl = this.gl,
      B = (u, t, x) => {
        gl.activeTexture(gl.TEXTURE0 + u);
        gl.bindTexture(t, x);
      },
      A = gl.TEXTURE_2D_ARRAY,
      T = gl.TEXTURE_2D;
    B(0, A, this.texA);
    B(1, A, this.shT);
    B(2, T, this.lampT);
    B(3, T, this.hgtT);
    B(4, T, this.noiT);
    B(5, T, this.landT);
    B(6, A, this.impT);
    B(8, T, this.wavT);
    B(9, T, this.mapT);
    const a = this.act;
    B(15, T, a.t);
    B(18, T, a.sh);
    B(19, A, this.detT);
    B(20, T, this.matT);
    B(21, A, this.shT);
    if (a.pc) {
      B(16, A, a.pc);
      B(17, A, a.pn);
    }
  }
  scene(w, cam, P, env, refl, near) {
    const gl = this.gl,
      q = this.q,
      pre = refl ? 'r' : '',
      far = refl ? q.r1 * .8 : q.r1,
      ls = w.pick(cam, far, refl ? 90 : q.r0).filter(t => boxIn(P, t.x0 - cam[0], Math.min(-4, t.y0) - cam[1], t.z0 - cam[2], t.x0 + 128 - cam[0], Math.max(t.y1, 14) - cam[1], t.z0 + 128 - cam[2]));
    const mk = w.marks.filter(m => (!m.max || Math.hypot(m.x - cam[0], m.z - cam[2]) < m.max + m.r) && sphIn(P, m.x - cam[0], m.y - cam[1], m.z - cam[2], m.r)),
      TR = refl ? 60 : near;
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    let U = this.use(refl ? 'rs' : 'ws');
    this.tiles(ls, cam, U, t => t.m, 0, refl ? 0 : 1);
    this.tiles(mk, cam, U, t => t.m, 0, 1);
    const S = this.gather(ls.filter(t => t.d < 340), cam, P, 38 * q.prop, TR, q.prop * (refl ? .8 : 1), 0, w.extra);
    this.upload(this.dyn, S.data);
    U = this.use(pre + 'is');
    this.batches(S, this.dyn, U, 0, 1);
    U = this.use(refl ? 'rl' : 'wl');
    this.tiles(ls, cam, U, t => t.land, 1, 1);
    if (!refl) {
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(-1.5, -6);
      U = this.use('ws');
      this.tiles(ls, cam, U, t => t.m, 2, 2);
      this.tiles(mk, cam, U, t => t.m, 2, 2);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    gl.disable(gl.CULL_FACE);
    if (q.msaa && !refl) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    U = this.use(refl ? 'rc' : 'wc');
    if (!refl) this.tiles(ls, cam, U, t => t.m, 3, 3);
    this.tiles(mk, cam, U, t => t.m, 3, 3);
    U = this.use(pre + 'ic');
    this.batches(S, this.dyn, U, 3, 3);
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    U = this.use(pre + 'bb');
    gl.uniform4f(U.uCut, TR, 0, 0, 0);
    gl.uniform4fv(U.uSz, this.sz);
    this.boards(ls);
    return ls;
  }
  // the street around us painted into a small cube, one side per frame, for windows, paint and wet stone to mirror.
  // Three cubes take turns: the last two blend into each other while the third is being painted.
  probe(w, cam, env) {
    const gl = this.gl, N = 128;
    let p = this.pb;
    if (!p) {
      p = this.pb = { t: [], f: [], at: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], a: 0, b: 1, c: 2, i: 0, n: 0, k: 1 };
      const rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, N, N);
      for (let j = 0; j < 3; j++) {
        const t = gl.createTexture(), P = (k, v) => gl.texParameteri(gl.TEXTURE_CUBE_MAP, k, v);
        gl.bindTexture(gl.TEXTURE_CUBE_MAP, t);
        gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 8, this.HDR[0], N, N);
        P(gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        P(gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        p.t.push(t);
        p.f.push([0, 1, 2, 3, 4, 5].map(s => {
          const f = gl.createFramebuffer();
          gl.bindFramebuffer(gl.FRAMEBUFFER, f);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + s, t, 0);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
          return f;
        }));
      }
    }
    // a jump far away starts all over at once
    const o = p.at[p.b], jump = !p.n || Math.hypot(o[0] - cam[0], o[2] - cam[2]) > 60;
    let left = jump ? 6 : 1;
    if (jump) p.i = 0;
    while (left--) {
      if (!p.i) p.at[p.c] = [cam[0], Math.max(cam[1], this.floor0(w, cam) + 1.6), cam[2]];
      const s = p.i, C = p.at[p.c],
        f = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]][s],
        up = s === 2 ? [0, 0, 1] : s === 3 ? [0, 0, -1] : [0, -1, 0],
        rt = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]],
        vp = mul(persp(Math.PI / 2, 1, .25, 9000), new Float32Array([rt[0], up[0], -f[0], 0, rt[1], up[1], -f[1], 0, rt[2], up[2], -f[2], 0, 0, 0, 0, 1])),
        P = planes(vp);
      this.frame(3, vp, C, env, -99, .99999);
      gl.bindFramebuffer(gl.FRAMEBUFFER, p.f[p.c][s]);
      gl.viewport(0, 0, N, N);
      gl.depthMask(true);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      const ls = w.pick(C, 240, 30).filter(t => boxIn(P, t.x0 - C[0], Math.min(-4, t.y0) - C[1], t.z0 - C[2], t.x0 + 128 - C[0], Math.max(t.y1, 14) - C[1], t.z0 + 128 - C[2])),
        mk = w.marks.filter(m => Math.hypot(m.x - C[0], m.z - C[2]) < 240 + m.r && sphIn(P, m.x - C[0], m.y - C[1], m.z - C[2], m.r));
      let U = this.use('rs');
      this.tiles(ls, C, U, t => t.m, 0, 1);
      this.tiles(mk, C, U, t => t.m, 0, w.indoor ? 2 : 1);
      U = this.use('rl');
      this.tiles(ls, C, U, t => t.land, 1, 1);
      gl.disable(gl.CULL_FACE);
      U = this.use('rbb');
      gl.uniform4f(U.uCut, 4, 0, 0, 0);
      gl.uniform4fv(U.uSz, this.sz);
      this.boards(ls);
      const u = this.use('sky');
      gl.uniformMatrix4fv(u.uIVP, false, inv(vp));
      this.tri();
      p.n++;
      if (++p.i > 5) {
        p.i = 0;
        gl.activeTexture(gl.TEXTURE23);
        gl.bindTexture(gl.TEXTURE_CUBE_MAP, p.t[p.c]);
        gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
        [p.a, p.b, p.c] = [p.b, p.c, p.a];
        p.k = jump ? 1 : 0;
      }
    }
    if (p.k < 1) p.k = Math.min(1, p.k + 1 / 6);
    gl.activeTexture(gl.TEXTURE23);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, p.t[p.a]);
    gl.activeTexture(gl.TEXTURE24);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, p.t[p.b]);
  }
  floor0(w, c) {
    return w.floor?.(c[0], c[2], c[1]) ?? 0;
  }
  full(key, fbo, w, h) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, w, h);
    return this.use(key);
  }
  tri() {
    this.gl.bindVertexArray(this.empty);
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
    this.stat.calls++;
  }
  // camera matrix and its six planes, also used by the game to decide what to animate
  aim(v) {
    const cam = v.pos,
      n = clamp((v.near || 0) || cam[1] * .02, .12, 3),
      as = this.cv.width / this.cv.height || 1.6,
      pr = persp(v.fov, as, n, 18000),
      cy = Math.cos(v.yaw),
      sy = Math.sin(v.yaw),
      cp = Math.cos(v.pitch),
      sp = Math.sin(v.pitch),
      f = [sy * cp, sp, cy * cp],
      rt = [-cy, 0, sy],
      up = [-sy * sp, cp, -cy * sp];
    const view = new Float32Array([rt[0], up[0], -f[0], 0, rt[1], up[1], -f[1], 0, rt[2], up[2], -f[2], 0, 0, 0, 0, 1]),
      vp = mul(pr, view);
    return { pr, vp, view, f, rt, up, as, P: planes(vp) };
  }
  render(w, v, env) {
    const gl = this.gl, q = this.q, R = this.res, cam = v.pos;
    this.stat.calls = this.stat.tris = 0;
    const { pr, vp, view, f, rt, up, as, P } = this.aim(v);
    // every frame looks through the pixel at a slightly different spot
    let vj = vp;
    if (q.hq) {
      const n = this.fno = (this.fno || 0) + 1, hal = (i, b) => {
        let r = 0, k = 1;
        for (; i; i = i / b | 0) r += (k /= b) * (i % b);
        return r;
      }, pj = pr.slice();
      pj[8] = -(hal(n % 16 + 1, 2) * 2 - 1) / this.W;
      pj[9] = -(hal(n % 16 + 1, 3) * 2 - 1) / this.H;
      vj = mul(pj, view);
    }
    this.vp = vp;
    this.fwd = f;
    if (Math.abs(env.dir[0] - this.sun[0]) + Math.abs(env.dir[1] - this.sun[1]) + Math.abs(env.dir[2] - this.sun[2]) > 1e-9) this.sun = env.dir.slice();
    gl.disable(gl.BLEND);
    this.bindAll();
    const A = this.act;
    if (A.ready) A.upload();
    const busy = this.shadows(w, cam, env);
    if (A.ready) A.shadow(env);
    this.topDown(w, cam, env);
    this.chores(busy);
    this.bindAll();
    if (q.hq && this.boxT !== 0) this.probe(w, cam, env);
    const ind = w.indoor, wy = ind ? ind.plane(cam[1]) : env.water, wet = ind ? q.refl > .35 : w.waterNear(cam, P);
    this.mirrorY = ind && wet && cam[1] > wy ? wy : 0;
    let has = 0;
    if (wet && cam[1] > wy) {
      const rc = [cam[0], 2 * wy - cam[1], cam[2]],
        fl = new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
        rv = mul(vp, fl);
      this.frame(1, rv, rc, env, wy + (ind ? .02 : -.05), .99999);
      gl.bindFramebuffer(gl.FRAMEBUFFER, R.rf);
      gl.viewport(0, 0, R.rw, R.rh);
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.frontFace(gl.CW);
      this.scene(w, rc, planes(rv), env, true, 60);
      if (A.ready) A.draw(1);
      gl.frontFace(gl.CCW);
      const u = this.use('sky');
      gl.uniformMatrix4fv(u.uIVP, false, inv(rv));
      this.tri();
      gl.activeTexture(gl.TEXTURE7);
      gl.bindTexture(gl.TEXTURE_2D, R.rt);
      has = 1;
    }
    this.frame(0, vj, cam, env, -99, 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.mf || R.af);
    gl.viewport(0, 0, this.W, this.H);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const ls = this.scene(w, cam, P, env, false, 110 * q.prop);
    if (q.hq && cam[1] < 26 && !this.nograss && !w.indoor) {
      const U = this.use('gra'), F = A.focus || cam;
      gl.uniform4f(U.uFt, this.foot ? this.foot[0] : 1e6, this.foot ? this.foot[1] : 1e6, .42, 0);
      gl.disable(gl.CULL_FACE);
      gl.bindVertexArray(this.empty);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, 190 * 190);
      this.stat.calls++;
      this.stat.tris += 190 * 190 * 12;
    }
    if (A.ready) {
      A.draw(0);
      A.spots();
    }
    gl.disable(gl.CULL_FACE);
    let u;
    const film = ind?.film?.();
    if (film) this.film(film, 0);
    if (ind) {
      u = this.use('gls');
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      if (film?.beam > .01) {
        gl.blendFunc(gl.ONE, gl.ONE);
        this.film(film, 1);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        u = this.use('gls');
      }
      this.tiles(w.marks, cam, u, t => t.glass, 0, 0);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    if (!ind && (wet || cam[1] > 25)) {
      u = this.use('wat');
      gl.uniform1f(u.uY, wy);
      gl.uniform1i(u.uNb, w.nw || 0);
      if (w.nw) gl.uniform4fv(u.uBt, w.wakes);
      gl.uniform1f(u.uHasR, has);
      gl.uniformMatrix4fv(u.uRVP, false, vp);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1, 60);
      gl.bindVertexArray(this.big.v);
      gl.drawArrays(gl.TRIANGLES, 0, this.big.n);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    if (!w.indoor) {
    u = this.use('far');
    gl.activeTexture(gl.TEXTURE14);
    gl.bindTexture(gl.TEXTURE_2D, this.maskT);
    if (this.maskWidth !== w.city.NX || this.maskHeight !== w.city.NZ) {
      this.maskWidth = w.city.NX; this.maskHeight = w.city.NZ;
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, this.maskWidth, this.maskHeight, 0, gl.RED, gl.UNSIGNED_BYTE, w.mask);
      w.maskDirty = false;
    } else if (w.maskDirty) {
      w.maskDirty = false;
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.maskWidth, this.maskHeight, gl.RED, gl.UNSIGNED_BYTE, w.mask);
    }
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(-1, -120);
    gl.bindVertexArray(this.big.v);
    gl.drawArrays(gl.TRIANGLES, 0, this.big.n);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    u = this.use('sky');
    gl.uniformMatrix4fv(u.uIVP, false, inv(vj));
    gl.depthMask(false);
    this.tri();
    if (env.lamp > .01) {
      u = this.use('glow');
      gl.uniform3f(u.uRt, ...rt);
      gl.uniform3f(u.uUp, ...up);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      for (const t of ls)
        if (t.lights && t.d < 1100) {
          gl.bindVertexArray(t.lights.v);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, t.lights.n);
          this.stat.calls++;
        }
      if (w.markLights && !w.indoor) {
        gl.bindVertexArray(w.markLights.v);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w.markLights.n);
      }
      A.lights();
      gl.disable(gl.BLEND);
    }
    A.columns();
    A.puffs(rt, up);
    gl.depthMask(true);
    if (R.mf) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.mf);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.af);
      gl.blitFramebuffer(0, 0, this.W, this.H, 0, 0, this.W, this.H, gl.COLOR_BUFFER_BIT | (q.ao ? gl.DEPTH_BUFFER_BIT : 0), gl.NEAREST);
    }
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    const tx = (un, t) => {
      gl.activeTexture(gl.TEXTURE0 + un);
      gl.bindTexture(gl.TEXTURE_2D, t);
    };
    if (q.ao) {
      if (q.hq) {
        tx(10, R.a);
        u = this.full('dn', R.gqf, this.W >> 2, this.H >> 2);
        gl.uniform4f(u.uP, 1 / this.W, 1 / this.H, 0, 0);
        this.tri();
        tx(10, R.gq);
      }
      tx(13, R.z);
      u = this.full('ao', R.aof[0], R.aw, R.ah);
      gl.uniform4f(u.uP, 1 / this.W, 1 / this.H, 0, 1 / as);
      gl.uniform4f(u.uPj, 1 / pr[0], 1 / pr[5], pr[10], pr[14]);
      gl.uniform4f(u.uPj, 1 / pr[0], 1 / pr[5], pr[10], pr[14]);
      this.tri();
      tx(10, R.ao[0]);
      u = this.full('aob', R.aof[1], R.aw, R.ah);
      gl.uniform4f(u.uP, 1 / R.aw, 1 / R.ah, 0, 0);
      if (q.hq) gl.uniform4f(u.uPj, 1 / pr[0], 1 / pr[5], pr[10], pr[14]);
      this.tri();
      tx(12, R.ao[1]);
    }
    let src = R.a;
    const VW = [rt[0], rt[1], rt[2], up[0], up[1], up[2], f[0], f[1], f[2]];
    if (q.hq) {
      const PJ = [1 / pr[0], 1 / pr[5], pr[10], pr[14]];
      u = this.full('vol', R.vof[0], R.vw, R.vh);
      gl.uniform4f(u.uPj, ...PJ);
      gl.uniformMatrix3fv(u.uVw, false, VW);
      gl.uniform4f(u.uMs, env.mist, env.mistH, env.mistS, 170);
      this.tri();
      tx(10, R.vo[0]);
      u = this.full('volb', R.vof[1], R.vw, R.vh);
      gl.uniform4f(u.uP, 1 / R.vw, 1 / R.vh, 0, 0);
      gl.uniform4f(u.uPj, ...PJ);
      this.tri();
      tx(22, R.vo[1]);
      tx(10, R.a);
      tx(13, R.z);
      u = this.full('fx', R.bf, this.W, this.H);
      gl.uniform4f(u.uP, 1 / this.W, 1 / this.H, 0, 0);
      gl.uniform4f(u.uPj, 1 / pr[0], 1 / pr[5], pr[10], pr[14]);
      gl.uniformMatrix3fv(u.uVw, false, VW);
      const S = this.sun,
        zf = S[0] * f[0] + S[1] * f[1] + S[2] * f[2],
        xr = S[0] * rt[0] + S[1] * rt[1] + S[2] * rt[2],
        yu = S[0] * up[0] + S[1] * up[1] + S[2] * up[2];
      gl.uniform4f(u.uSs, xr / Math.max(zf, .05) * pr[0] * .5 + .5, yu / Math.max(zf, .05) * pr[5] * .5 + .5, as, zf > .05 && env.night < .5 ? .11 * Math.min(1, zf * 2 - .1) * (1 - (env.gray || 0)) : 0);
      this.tri();
      const o = this.pv, n = this.fno & 1,
        ok = o && this.hist === R && performance.now() - o.t < 250 && Math.hypot(cam[0] - o.c[0], cam[1] - o.c[1], cam[2] - o.c[2]) < 6;
      tx(10, R.b);
      tx(25, R.hi[1 - n]);
      u = this.full('taa', R.hif[n], this.W, this.H);
      gl.uniform4f(u.uP, 1 / this.W, 1 / this.H, this.W, this.H);
      gl.uniform4f(u.uPj, ...PJ);
      gl.uniformMatrix3fv(u.uVw, false, VW);
      gl.uniformMatrix4fv(u.uPV, false, ok ? o.vp : vp);
      gl.uniform4f(u.uMv, ok ? cam[0] - o.c[0] : 0, ok ? cam[1] - o.c[1] : 0, ok ? cam[2] - o.c[2] : 0, ok ? 1 : 0);
      this.carBox(u, cam);
      this.tri();
      this.hist = R;
      src = R.hi[n];
    }
    tx(10, src);
    const B = R.bl;
    for (let i = 0; i < B.length; i++) {
      u = this.full('dn', B[i].f, B[i].w, B[i].h);
      const s = i ? B[i - 1] : { w: this.W, h: this.H };
      gl.uniform4f(u.uP, 1 / s.w, 1 / s.h, i ? 0 : env.bloomT, 0);
      this.tri();
      tx(10, B[i].t);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = B.length - 1; i > 0; i--) {
      tx(10, B[i].t);
      u = this.full('up', B[i - 1].f, B[i - 1].w, B[i - 1].h);
      gl.uniform4f(u.uP, 1 / B[i].w, 1 / B[i].h, .85, 0);
      this.tri();
    }
    gl.disable(gl.BLEND);
    if (q.hq) {
      const now = performance.now(), c = this.eyeC, far = !this.eyeT || !c || Math.hypot(cam[0] - c[0], cam[1] - c[1], cam[2] - c[2]) > 14;
      tx(10, R.gq);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      u = this.full('eye', R.exf, 1, 1);
      gl.uniform4f(u.uP, far ? 1 : 1 - Math.exp(-Math.min(.2, (now - this.eyeT) / 1000) * 1.7), 0, Math.max(0, 1 - env.night * 1.6), 0);
      this.tri();
      gl.disable(gl.BLEND);
      this.eyeT = now;
      this.eyeC = cam.slice();
      tx(25, R.ex);
    }
    tx(10, src);
    tx(11, B[0].t);
    u = this.full('post', null, this.cv.width, this.cv.height);
    gl.uniform4f(u.uP, 1 / this.W, 1 / this.H, q.ao && !q.hq ? 1 : 0, q.hq ? this.H / 1080 : 0);
    if (q.hq) {
      const o = this.pv,
        now = performance.now(),
        dt = o ? now - o.t : 0,
        ok = o && dt < 90 && Math.hypot(cam[0] - o.c[0], cam[1] - o.c[1], cam[2] - o.c[2]) < 6;
      gl.uniform4f(u.uPj, 1 / pr[0], 1 / pr[5], pr[10], pr[14]);
      gl.uniformMatrix3fv(u.uVw, false, VW);
      gl.uniformMatrix4fv(u.uPV, false, ok ? o.vp : vp);
      gl.uniform4f(u.uMv, ok ? cam[0] - o.c[0] : 0, ok ? cam[1] - o.c[1] : 0, ok ? cam[2] - o.c[2] : 0, ok && !this.still ? Math.min(1.4, 9 / Math.max(dt, 1)) * (this.blur ?? 1) : 0);
      this.carBox(u, cam);
      this.carP = this.car ? this.car.slice(0, 4) : null;
      this.pv = { t: now, c: cam.slice(), vp: vp.slice() };
    }
    gl.uniform4f(u.uGr, env.bloom, env.sat, .42, 1);
    this.tri();
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.bindVertexArray(null);
  }
}
