// Mekong showers: they come fast, soak the street, and pass.
import { clamp, lerp } from './util.js';
const { random, exp, max } = Math, rr = (a, b) => a + random() * (b - a);
export class Weather {
  constructor(G) {
    this.G = G;
    this.mode = G.store.get('troi', 'auto');
    this.r = 0;
    this.wet = 0;
    this.on = this.mode === 'mua' ? 1 : 0;
    this.t = rr(260, 420);
    this.th = 9;
    this.flash = 0;
    this.m = this.mode === 'suong' ? 1 : 0;
    this.c = this.mode === 'may' ? .95 : .3; // how much of the sky the clouds take
    this.ct = this.c;
    this.cn = rr(60, 140);
    G.opt = { rain: 0, wet: 0, flash: 0, gray: 0, mist: 0, cl: this.c };
  }
  set(m) {
    this.mode = m;
    this.G.store.set('troi', m);
    if (m !== 'auto') { this.on = m === 'mua' ? 1 : 0; } else this.t = this.on ? rr(60, 120) : rr(200, 400);
  }
  step(dt) {
    const G = this.G, o = G.opt;
    if (G.intro || G.free) return;
    if (this.mode === 'auto' && (this.t -= dt) < 0) {
      this.on = this.on ? 0 : 1;
      this.t = this.on ? rr(80, 160) : rr(300, 560);
      if (this.on && !G.quest?.dl) G.ui.toast('Trời kéo mây, sắp mưa rồi', 2600);
    }
    // the sky changes over the day: clear blue, fair-weather puffs, a heavy lid now and then, and it piles up before a shower
    if (this.mode === 'auto') {
      if ((this.cn -= dt) < 0) {
        this.cn = rr(90, 220);
        this.ct = random() < .4 ? rr(0, .2) : random() < .7 ? rr(.25, .55) : rr(.75, 1);
      }
      if (!this.on && this.t < 45) this.ct = 1;
      if (this.on) this.cn = 0;
    } else this.ct = this.mode === 'nang' ? .12 : this.mode === 'may' ? .95 : .5;
    this.c = lerp(this.c, this.ct, 1 - exp(-dt * (this.mode === 'auto' ? .07 : .35)));
    o.cl = this.c;
    this.m = lerp(this.m, this.mode === 'suong' ? 1 : 0, 1 - exp(-dt * .5));
    o.mist = this.m < .004 ? 0 : this.m;
    this.r = lerp(this.r, this.on, 1 - exp(-dt * (this.on ? .16 : .10)));
    if (this.r < .004 && !this.on) this.r = 0;
    this.wet = this.r > .35 ? Math.min(1, this.wet + dt * .06) : max(0, this.wet - dt * .012);
    if (this.r > .7 && (this.th -= dt) < 0) {
      this.th = rr(14, 38);
      this.flash = 1;
      G.after(rr(.7, 2.4), () => G.snd?.('sam', rr(.5, .9)));
    }
    this.flash = max(0, this.flash - dt * 3.2);
    o.rain = clamp((this.r - .25) / .6, 0, 1);
    o.gray = max(this.r, this.m * .45, clamp((this.c - .6) / .4, 0, 1) * .42);
    o.wet = this.wet;
    o.flash = this.flash > .6 || this.flash > .2 && this.flash < .4 ? this.flash : 0;
  }
}
