// Music, effects, engines, the river, the street, and voices.
import DATA from 'virtual:sound';
import { readAsset } from './assets.js';
import { RADIO } from './say.js';
import { clamp, lerp } from './util.js';
const { sin, cos, abs, min, max, hypot, exp, random } = Math, pick = a => a[random() * a.length | 0];
const MUSIC = ['ben-chieu', 'doc-song', 'cho-dem', 'nuoc-rong', 'bolero', 'khuya'];
const audioWait = (promise, ms) => {
  let timer;
  return Promise.race([promise, new Promise((_, reject) => {
    timer = setTimeout(() => { const error = new Error('Audio timeout'); error.name = 'AudioTimeout'; reject(error); }, ms);
  })]).finally(() => clearTimeout(timer));
};
export const key = s => {
  let h = 5381;
  for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0;
  return h.toString(36);
};
const MAP = {
  jump: ['nhay', .5],
  climb: ['boi1', .8],
  fall: ['te', .8],
  body: ['te', .8],
  swing: ['vung', .45],
  door: ['cua', .7],
  doorshut: ['dongcua', .8],
  horncar: ['kenhoi', .55],
  hornbike: ['kenxe', .5],
  coin: ['linh', .5],
  ui: ['bam', .35],
  drum: ['trong', 1],
  boom: ['phao', .8],
  money: ['j-tien', .6],
  shot: ['chup', .8],
  birds: ['vocanh', 1],
  dog: ['sua', .7],
  meow: ['meo', .5]
};
// short noises made on the spot: f(time, noise) for d seconds
const SYN = {
  nhai: [.42, (t, n) => { let v = 0; for (const [a, k] of [[0, 1], [.05, .7], [.17, .8], [.21, .5], [.31, .45]]) if (t > a) v += n() * k * Math.exp(-(t - a) * 55); return v * .8; }],
  hut: [.75, (t, n) => n() * .42 * Math.sin(Math.PI * t / .75) * (.55 + .45 * Math.sin(t * 150 + 9 * Math.sin(t * 23)))],
  vai: [.55, (t, n) => n() * .22 * Math.sin(Math.PI * t / .55) * (.6 + .4 * Math.sin(t * 40))],
  lach: [.13, (t, n) => (n() * .5 + Math.sin(t * 1900) * .4) * Math.exp(-t * 60) + (t > .06 ? n() * .4 * Math.exp(-(t - .06) * 80) : 0)],
  nuoc: [1.4, (t, n) => n() * .24 * Math.min(1, t * 9, (1.4 - t) * 5) * (.8 + .2 * Math.sin(t * 61))],
  xeo: [1.3, (t, n) => n() * (.16 + (Math.random() < .01 ? .6 : 0)) * Math.min(1, t * 12, (1.3 - t) * 4)]
}, SOFT = { nhai: .35, hut: .5, vai: .30, lach: .8, nuoc: .30, xeo: .9 };
const synth = (C, k) => {
  const [d, f] = SYN[k], b = C.createBuffer(1, d * C.sampleRate | 0, C.sampleRate), a = b.getChannelData(0), n = () => Math.random() * 2 - 1;
  for (let i = 0, p = 0; i < a.length; i++) a[i] = p += (f(i / C.sampleRate, n) - p) * SOFT[k];
  return b;
};
export class Sound {
  constructor(G) {
    this.G = G;
    this.B = {};
    this.L = {};
    this.E = [];
    this.vol = { music: .8, sfx: 1, ...(G.store.get('vol', {})) };
    this.wait = {};
    this.failed = new Set();
    this.st = G.store.get('radio', 1);
    this.ear = false;
    this.djT = 40;
    G.snd = (n, v = 1, src, text) => this.ready && this.sfx && this.event(n, v, src, text);
  }
  // must be called from a click or a key
  open() {
    if (this.opening) return this.opening;
    return this.opening = this.init().catch(error => {
      this.ready = false;
      this.ctx?.close().catch(() => 0);
      this.ctx = this.main = this.mus = this.sfx = this.duck = this.amb = undefined;
      this.L = {}; this.E = [];
      throw error;
    }).finally(() => { this.opening = null; });
  }
  async init() {
    if (this.ctx) {
      await audioWait(this.ctx.resume(), 4000);
      return;
    }
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    const C = this.ctx = new Audio({ latencyHint: 'interactive' }),
      g = (to, v) => {
        const n = C.createGain();
        n.gain.value = v;
        n.connect(to);
        return n;
      };
    const lim = C.createDynamicsCompressor();
    lim.threshold.value = -10;
    lim.ratio.value = 5;
    lim.attack.value = .004;
    lim.release.value = .2;
    lim.connect(C.destination);
    this.main = g(lim, .9);
    this.mus = g(this.main, this.vol.music);
    this.sfx = g(this.main, this.vol.sfx);
    this.duck = g(this.mus, 1);
    this.amb = g(this.sfx, .8);
    await audioWait(C.resume(), 4000);
    const first = Object.keys(DATA).filter(k => !/^v|^j-|-/.test(k) && !MUSIC.includes(k));
    first.push('j-xong', 'j-tim', 'j-rot', 'j-tien');
    const batch = this.G.ios ? 1 : this.G.touchy ? 6 : first.length;
    for (let i = 0; i < first.length; i += batch)
      await Promise.all(first.slice(i, i + batch).map(k => this.load(k)));
    {
      const n = C.sampleRate * 1.3 | 0, b = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0);
      let p = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n, f = 640 + 620 * (.5 - .5 * cos(t * 6.28318));
        p += f / C.sampleRate;
        const q = p % 1;
        d[i] = (sin(p * 6.28318) * .6 + (q < .5 ? .22 : -.22) + sin(p * 12.5664) * .15) * .55;
      }
      this.B.coi = b;
    }
    {
      const S = C.sampleRate,
        mk = (k, s, f) => {
          const n = S * s | 0, b = C.createBuffer(1, n, S), d = b.getChannelData(0);
          f(d, n, S);
          this.B[k] = b;
        },
        ns = () => random() * 2 - 1;
      mk('canhquat', 2, (samples, count, rate) => {
        let wind = 0;
        for (let i = 0; i < count; i++) {
          const t = i / rate * 2 * Math.PI;
          wind += (ns() - wind) * .1;
          const pulse = (.5 + .5 * cos(48 * t)) ** 3 + (.5 + .5 * cos(49 * t)) ** 3;
          samples[i] = .12 * sin(48 * t) + .12 * sin(49 * t) + (.13 + .5 * pulse) * wind;
        }
      });
      mk('vut', 1.5, (d, n, S) => {
        let a = 0, b = 0;
        for (let i = 0; i < n; i++) {
          const t = i / S, w = ns(), k = .05 + .4 * min(1, t * 3) * exp(-t * 1.1);
          a += (w - a) * k;
          b += (a - b) * .03;
          d[i] = (a - b) * min(1, t * 18) * exp(-t * 2.2) * 1.5 + sin(t * 6.283 * (70 + 30 * t)) * .25 * exp(-t * 4);
        }
      });
      // knocks: plastic, sheet metal, wood, clay, card, a ball, a tin can, something soft
      const knock = (k, s, F, q, nz, dec) => mk(k, s, (d, n, S) => {
        let l = 0;
        for (let i = 0; i < n; i++) {
          const t = i / S;
          let v = 0;
          F.forEach((f, j) => v += sin(t * 6.283 * f) * exp(-t * q * (1 + j * .45)) / (1 + j * .5));
          l += (ns() - l) * nz;
          d[i] = (v * .5 + l * exp(-t * dec) * .9) * min(1, t * 900);
        }
      });
      knock('nhua', .22, [310, 520, 910], 34, .4, 70);
      knock('sat', .7, [640, 1130, 1870, 2790], 9, .7, 60);
      knock('go', .2, [210, 390, 640], 38, .35, 80);
      knock('dat', .24, [420, 760, 1480], 30, .6, 50);
      knock('giay', .18, [130, 220], 40, .22, 38);
      knock('banh', .2, [165, 330], 22, .2, 90);
      knock('thiec', .3, [1240, 2180, 3350], 22, .8, 60);
      knock('bich', .16, [95, 170], 42, .16, 34);
      mk('tach', .09, (d, n, S) => {
        for (let i = 0; i < n; i++) {
          const t = i / S;
          d[i] = (sin(t * 6.283 * 2900) * .5 + sin(t * 6.283 * 4170) * .35 + ns() * .5) * exp(-t * 110);
        }
      });
      mk('be', .5, (d, n, S) => {
        for (let i = 0; i < n; i++) {
          const t = i / S;
          let e = 0;
          for (const q of [0, .07, .16]) if (t > q) e += exp(-(t - q) * 60);
          d[i] = (sin(t * 6.283 * 1250) * .4 + sin(t * 6.283 * 610) * .5 + ns() * .5) * e * .7;
        }
      });
      mk('hu', 1.2, (d, n, S) => {
        let p = 0;
        for (let i = 0; i < n; i++) {
          const t = i / S, f = (t * 2.5 % 1) < .5 ? 960 : 720;
          p += f / S;
          const q = p % 1;
          d[i] = ((q < .5 ? .5 : -.5) + sin(p * 12.566) * .3) * .5;
        }
      });
      mk('lon', 2, (d, n, S) => {
        const f0 = 52, J = [];
        for (let k = 0; k < 400; k++) J.push(.82 + random() * .36);
        let a = 0;
        for (let i = 0; i < n; i++) {
          const t = i / S, q = t * f0, c = q | 0, u = q - c, e = J[c % (f0 * 2)];
          let v = exp(-u * 5) * sin(u * 6.283 * 2.2) * e * 1.3 + sin(q * 6.283) * .35 + sin(q * 3.1416 + .6) * .4 + sin(q * 9.425) * .18 + ns() * .10 * exp(-u * 3);
          a += (v - a) * .16;
          d[i] = a * .95;
        }
      });
      mk('rit', 2, (d, n, S) => {
        const f0 = 104;
        const J = [];
        for (let k = 0; k < 500; k++) J.push(.9 + random() * .2);
        let a = 0;
        for (let i = 0; i < n; i++) {
          const t = i / S,
            q = t * f0,
            c = q | 0,
            u = q - c,
            v = (exp(-u * 4) * sin(u * 12.566) * J[c % 208] + sin(q * 6.283) * .3 + sin(q * 3.1416) * .35 + sin(q * 18.85) * .14 + ns() * .06);
          a += (v - a) * .30;
          d[i] = a * .8;
        }
      });
      mk('chup', .22, (d, n, S) => {
        let l = 0;
        for (let i = 0; i < n; i++) {
          const t = i / S, e = exp(-t * 190) + (t > .085 ? .8 * exp(-(t - .085) * 150) : 0);
          l += (ns() - l) * .55;
          d[i] = (l + sin(t * 9400) * .25) * e * .9;
        }
      });
      mk('vocanh', 1.9, (d, n, S) => {
        let a = 0, b = 0;
        for (let i = 0; i < n; i++) {
          const t = i / S;
          let e = 0;
          for (let k = 0; k < 6; k++) {
            const q = t - k * .035, r = 9.5 + k * .7;
            if (q > 0) e += max(0, sin(q * r * 6.283)) ** 3 * exp(-q * (1.7 + k * .12));
          }
          const w = ns();
          a += (w - a) * .30;
          b += (a - b) * .06;
          d[i] = (a - b) * e * .5;
        }
      });
      mk('sua', .62, (d, n, S) => {
        let p = 0;
        for (let i = 0; i < n; i++) {
          const t = i / S;
          let s = 0;
          for (const t0 of [0, .30]) {
            const q = t - t0;
            if (q > 0 && q < .19) {
              const f = 300 + 330 * sin(min(1, q / .12) * 3.14) - q * 420, e = min(1, q * 90) * exp(-q * 15);
              p += f / S;
              let v = 0;
              for (let k = 1; k < 9; k++) v += sin(p * 6.283 * k) / k * (k === 2 || k === 3 ? 2.1 : 1);
              s = (v * .30 + ns() * .22) * e;
            }
          }
          d[i] = s * .85;
        }
      });
      mk('mua', 3.1, (d, n, S) => {
        let a = 0, b = 0;
        for (let i = 0; i < n; i++) {
          const w = ns();
          a += (w - a) * .5;
          b += (a - b) * .035;
          d[i] = (a - b) * .16 + (random() > .9992 ? ns() * .35 : 0);
        }
        for (let i = 0; i < 4000; i++) {
          const k = i / 4000;
          d[i] = d[i] * k + d[n - 4000 + i] * (1 - k);
        }
      });
      mk('sam', 5, (d, n, S) => {
        let a = 0, b = 0;
        for (let i = 0; i < n; i++) {
          const t = i / S;
          a += (ns() - a) * .02;
          b += (a - b) * .06;
          const e = (exp(-t * 1.1) + .7 * exp(-(((t - .9) / .35) ** 2)) + .5 * exp(-(((t - 1.9) / .5) ** 2))) * min(1, t * 14);
          d[i] = (b * 5 + a * .9 * exp(-t * 3)) * e * 1.6;
        }
      });
      mk('meo', .8, (d, n, S) => {
        let p = 0;
        for (let i = 0; i < n; i++) {
          const t = i / n, f = 560 + 330 * sin(t * 2.7) - 150 * t, e = min(1, t * 12) * (1 - t) ** .8;
          p += f / S;
          let v = 0;
          for (let k = 1; k < 8; k++)
            v += sin(p * 6.283 * k) / k * (k === 2 ? 1 + 2 * sin(t * 3.14) : k === 3 ? 1.4 : 1);
          d[i] = v * e * .26;
        }
      });
    }
    for (const [k, n] of [['coi', 0], ['mua', 0], ['song', 0], ['pho', 0], ['de', 0], ['chim', 0], ['gio', 0], ['truot', 0]])
      this.loop(k, this.amb, n);
    this.ready = true;
  }
  async load(k) {
    if (this.B[k]) return this.B[k];
    if (this.failed.has(k) || this.decoderStalled) return null;
    const s = DATA[k];
    if (!s) return null;
    return this.wait[k] ||= (async () => {
      try {
        const bytes = await readAsset(s);
        if (bytes.length >= 4 && new DataView(bytes.buffer, bytes.byteOffset, 4).getUint32(0) === 0x4f676753 &&
            !document.createElement('audio').canPlayType('audio/ogg')) {
          this.failed.add(k); return null;
        }
        try { return this.B[k] = await audioWait(this.ctx.decodeAudioData(bytes.buffer), 6000); }
        catch (error) {
          if (error.name === 'AudioTimeout') this.decoderStalled = true;
          this.failed.add(k); return null;
        }
      } catch { return null; } finally { delete this.wait[k]; }
    })();
  }
  loop(k, to, v = 0) {
    const C = this.ctx, b = this.B[k];
    if (!b) return null;
    const s = C.createBufferSource(), g = C.createGain(), p = C.createStereoPanner();
    s.buffer = b;
    s.loop = true;
    g.gain.value = v;
    s.connect(g).connect(p).connect(to);
    s.start(0, random() * b.duration);
    const o = { s, g, p };
    if (to === this.amb) this.L[k] = o;
    return o;
  }
  set(o, v, rate, pan) {
    if (!o) return;
    const t = this.ctx.currentTime;
    o.g.gain.setTargetAtTime(v, t, .08);
    if (rate) o.s.playbackRate.setTargetAtTime(rate, t, .06);
    if (pan != null) o.p.pan.setTargetAtTime(pan, t, .08);
  }
  where(s) {
    const V = this.G.V, x = s.x - V.pos[0], z = s.z - V.pos[2], d = hypot(x, z, (s.y ?? V.pos[1]) - V.pos[1]);
    return [d, clamp((x * -cos(V.yaw) + z * sin(V.yaw)) / max(d, 2.5), -.85, .85)];
  }
  play(k, v = 1, src, rate = 1, far = 40, to = this.sfx) {
    const b = this.B[k] ||= SYN[k] ? synth(this.ctx, k) : undefined;
    if (!b) return null;
    let pan = 0;
    if (src) {
      const [d, p] = this.where(src);
      if (d > far) return null;
      v *= 1 / (1 + (d / 5) ** 1.6);
      pan = p;
    }
    if (v < .004) return null;
    const C = this.ctx, s = C.createBufferSource(), g = C.createGain(), p = C.createStereoPanner();
    s.buffer = b;
    s.playbackRate.value = rate;
    g.gain.value = v;
    p.pan.value = pan;
    s.connect(g).connect(p).connect(to);
    s.start();
    return s;
  }
  event(n, v, src, text) {
    const r = .94 + random() * .12;
    if (n === 'voice') {
      if (text) this.speak(text, src?.fem ? 'f' : 'm', src);
      return;
    }
    if (n === 'land')
      return this.play(v > 7 ? 'te' : 'dap', clamp(.25 + v * .06, .3, 1), null, r);
    if (n === 'splash') return this.play('tum', .9, src, r);
    if (n === 'stroke') return this.play(pick(['boi1', 'boi2']), .5, null, r);
    if (n === 'punch') return this.play(pick(['dam1', 'dam2']), .9, null, r);
    if (n === 'crash')
      return this.play(pick(['tong1', 'tong2']), clamp(v * .09, .15, 1), null, r * (v < 5 ? 1.25 : 1));
    if (n === 'step') return this.play(pick(['go1', 'go2']), .5, null, r);
    if (DATA['j-' + n]) return this.jingle(n);
    const m = MAP[n] || [n, .7];
    return this.play(m[0], m[1] * v, src, /kèn|horn|money/.test(n) ? 1 : r, 60);
  }
  jingle(n) {
    this.duckFor(n === 'xong' ? 3.4 : 1.6, .35);
    return this.play('j-' + n, .75, null, 1, 99, this.main);
  }
  duckFor(s, k = .4) {
    const t = this.ctx.currentTime, g = this.duck.gain;
    this.dk = max(this.dk || 0, t + s);
    g.cancelScheduledValues(t);
    g.setTargetAtTime(k, t, .12);
    g.setTargetAtTime(1, this.dk, .5);
  }
  // a line of speech; resolves with its length in seconds
  async speak(t, who = '', src) {
    if (!this.ctx) return 0;
    const k = 'v' + key(t) + who, b = await this.load(k);
    if (!b) return 0;
    if (src) {
      const [d] = this.where(src);
      if (d > 26) return 0;
    } else {
      try { this.vo?.stop(); } catch { }
      this.duckFor(b.duration, .45);
    }
    const s = this.play(k, src ? 1.15 : 1, src, src?.kid ? 1.28 : src ? .97 + (src.id % 7) * .012 : 1, 28);
    if (!src) this.vo = s;
    return b.duration;
  }
  hush() {
    try { this.vo?.stop(); } catch { }
    this.vo = null;
  }
  // ---- music that follows what you do
  async music(n) {
    if (this.mn === n) return;
    this.mn = n;
    const old = this.mo, t = this.ctx.currentTime;
    if (old) {
      old.g.gain.cancelScheduledValues(t);
      old.g.gain.setTargetAtTime(0, t, .9);
      setTimeout(() => { try { old.s.stop(); } catch { } }, 4500);
      this.mo = null;
    }
    if (!n) return;
    const b = await this.load(n);
    if (this.mn !== n || !b) return;
    const C = this.ctx, s = C.createBufferSource(), g = C.createGain();
    s.buffer = b;
    s.loop = true;
    g.gain.value = 0;
    s.connect(g).connect(this.duck);
    s.start();
    g.gain.setTargetAtTime(.42, C.currentTime, 1.1);
    this.mo = { s, g };
    for (const k of MUSIC)
      if (k !== n && k !== old?.n) delete this.B[k];
    this.mo.n = n;
  }
  // ---- the radio
  next() {
    const h = this.G.hero, r = h.st === 'ride' && h.ride.K.type !== 'boat';
    if (!r && !this.ear) {
      this.G.ui.toast('Lên xe hoặc đeo tai nghe trong điện thoại mới nghe radio được', 2600);
      return;
    }
    this.tune((this.st + 1) % RADIO.length);
  }
  tune(i) {
    this.st = i;
    this.G.store.set('radio', i);
    const r = RADIO[i];
    this.at = 0;
    this.djT = 3.2;
    this.dj = 0;
    this.play('bam', .4);
    this.G.ui.toast(r.f ? `${r.n}  ·  FM ${r.f}` : r.n, 2200);
  }
  station() {
    const G = this.G, h = G.hero;
    return G.P.mode === 'walk' && (this.ear || h.st === 'ride' && h.ride.K.type !== 'boat') ? RADIO[this.st] : null;
  }
  volume(k, v) {
    this.vol[k] = v;
    this.G.store.set('vol', this.vol);
    if (this.ctx)
      this[k === 'music' ? 'mus' : 'sfx'].gain.setTargetAtTime(v, this.ctx.currentTime, .05);
  }
  step(dt) {
    if (!this.ready) return;
    const G = this.G,
      he = G.hero,
      V = G.V,
      P = G.P,
      W = G.W,
      h = V.hour % 24,
      night = h > 18.2 || h < 5.3,
      foot = P.mode === 'walk';
    const r = foot && he.st === 'ride' ? he.ride : null;
    for (const s of he.steps) {
      const [n, k] = W.indoor ? ['buoc', 4] : W.city.places.deck?.(he.x, he.z, he.y) != null || he.y < -.35 ? ['go', 2] : W.grass?.(he.x, he.z) ? ['co', 2] : ['buoc', 4];
      this.play(n + (1 + (random() * k | 0)), (.16 + s * .30), null, .92 + random() * .16);
    }
    if ((this.at = (this.at || 0) - dt) < 0) {
      this.at = .35;
      const x = V.pos[0],
        z = V.pos[2],
        q = W.city.places.quay,
        [d] = q.near(x, z),
        low = W.indoor ? .12 : clamp(1 - (V.pos[1] - 3) / 60, .1, 1),
        river = clamp(1 - max(0, d - 2) / 42, 0, 1),
        wet = foot && (he.st === 'swim' || r?.K.type === 'boat');
      let cars = 0;
      for (const o of G.town.rides) if (o.ai && hypot(o.x - x, o.z - z) < 60) cars++;
      this.set(this.L.song, (wet ? .75 : river * .5) * low);
      this.set(this.L.pho, clamp(.10 + cars * .045, 0, .5) * low * (wet ? .4 : 1));
      this.set(this.L.de, night ? .10 * low : 0);
      this.set(this.L.chim, night ? 0 : (h < 9 ? .3 : .13) * low);
      this.set(this.L.gio, (W.indoor ? .03 : clamp((V.pos[1] - 14) / 50, 0, .7)) + (r ? clamp(abs(r.v) / 26, 0, 1) ** 2 * .5 : 0));
      this.set(this.L.mua, (G.opt?.rain || 0) * (r && r.K.type === 'car' ? .45 : .8) * low);
      {
        const c = G.cops?.near();
        if (c) {
          const [d, p] = this.where(c);
          this.set(this.L.coi, .34 / (1 + (d / 22) ** 1.7), 1 + (c.id % 5) * .01, p);
        } else this.set(this.L.coi, 0);
      }
      const [nd, ns] = W.city.places.night.near(x, z);
      const Q = G.quest;
      const R = G.intro ? null : this.station();
      if (R?.l && !Q?.dl && !G.busy && (this.djT -= .35) < 0) {
        this.djT = 70 + random() * 45;
        this.dj = ((this.dj ?? -1) + 1) % 3;
        if (this.mn === R.t) this.speak(R.l[this.dj]);
      }
      this.music(G.intro ? 'ben-chieu' : Q?.mood || (R ? R.t : night && abs(nd) < 22 && ns > -20 && ns < W.city.places.night.L + 15 ? 'cho-dem' : 'ben-chieu'));
    }
    // your engine and the nearest others
    const slip = r && r.K.type === 'car' ? clamp((abs(r.slip || 0) - 1.4) / 4 + (r.brake && abs(r.acc || 0) > 9 ? .12 : 0), 0, .6) : 0;
    this.set(this.L.truot, slip, .9 + slip * .3);
    const N = [];
    for (const o of G.town.rides)
      if (o !== r && o.ai && abs(o.v) > .5) {
        const [d, p] = this.where(o);
        if (d < 38) N.push([d, p, o]);
      }
    for (const b of G.life.b || [])
      if (b.x != null) {
        const [d, p] = this.where(b);
        if (d < 70) N.push([d * .7, p, { K: { type: 'boat' }, v: 5 }]);
      }
    N.sort((a, b) => a[0] - b[0]);
    const plane = foot && he.plane;
    const want = [r || plane ? [0, 0, r || plane] : null, ...N.slice(0, 4)];
    for (let i = 0; i < 5; i++) {
      const w = want[i];
      let e = this.E[i];
      const kind = !w ? null : w[2] === plane ? 'canhquat' : w[2].kind === 'sampan' ? null : w[2].K.big && w[2].K.type === 'car' ? 'lon' : w[2].K.big ? 'rit' : w[2].K.type === 'car' ? 'hoi' : w[2].K.type === 'boat' ? 'ghe' : 'may';
      if (e && e.k !== kind) {
        this.set(e, 0);
        const o = e;
        setTimeout(() => { try { o.s.stop(); } catch { } }, 400);
        e = this.E[i] = null;
      }
      if (!kind) continue;
      if (!e) {
        e = this.E[i] = this.loop(kind, this.sfx, 0);
        if (!e) continue;
        e.k = kind;
        e.r = 1;
      }
      const o = w[2], sp = abs(o.v || 0), gas = i === 0 ? max(0, G.I.f) : .4;
      let rate;
      if (kind === 'canhquat') rate = .8 + .85 * sp / 88 + .22 * gas;
      else if (i === 0 && o.K.type !== 'boat') {
        const q = o.rpm || .2, big = kind === 'lon' || kind === 'rit';
        rate = (big ? .60 + q * 1.02 : kind === 'hoi' ? .56 + q * 1.02 : .74 + q * 1.5) + gas * .11 + (o.sliding || 0) * .12;
        rate *= (o.cut ? .82 : 1) * (o.nosOn ? 1.08 : 1);
      } else if (kind === 'lon' || kind === 'rit') {
        const B = [0, .15, .30, .46, .63, .81, 1.4], u = sp / o.K.vmax;
        let g = 0;
        while (u > B[g + 1] && g < 5) g++;
        const f = (u - B[g]) / (B[g + 1] - B[g]);
        if (i === 0 && g !== o.gear) {
          if (g > (o.gear || 0)) o.cut = .13;
          o.gear = g;
        }
        o.cut = max(0, (o.cut || 0) - dt);
        rate = (.72 + min(g, 3) * .13 + clamp(f, 0, 1.1) * (g ? .78 - g * .05 : 1.05) + gas * .10) * (o.cut ? .8 : 1) * (o.nosOn ? 1.08 : 1);
      } else if (kind === 'hoi') {
        const g = sp < 7 ? sp / 7 : sp < 14 ? .45 + (sp - 7) / 13 : sp < 21 ? .5 + (sp - 14) / 14 : .55 + (sp - 21) / 16;
        rate = .62 + g * .95 + gas * .12;
      } else if (kind === 'may') {
        const g = sp < 6 ? sp / 6 : sp < 12 ? .5 + (sp - 6) / 12 : .55 + (sp - 12) / 13;
        rate = .8 + g * 1.5 + gas * .22;
      } else rate = .8 + sp * .085 + gas * .25;
      e.r = lerp(e.r, rate, 1 - exp(-dt * 7));
      this.set(e, (i === 0 ? .20 + gas * .16 + min(.12, sp * .008) : .34 / (1 + (w[0] / 5) ** 1.5)), e.r, w[1]);
    }
  }
}
