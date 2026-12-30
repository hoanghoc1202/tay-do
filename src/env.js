// Sun, sky and lamp settings for any hour, tuned for Can Tho at the end of December.
import { clamp, lerp, sstep } from './util.js';
const K = [ // sun height in degrees: sun colour, zenith, horizon, glow, exposure
  [-18, [0, 0, 0], [.0035, .006, .017], [.017, .019, .032], [.0, .0, .0], 2.6],
  [-9, [0, 0, 0], [.012, .02, .06], [.075, .06, .10], [.10, .03, .03], 2.3],
  [-4, [.0, .0, .0], [.035, .06, .15], [.31, .20, .23], [.56, .21, .10], 1.75],
  [0, [1.35, .44, .17], [.055, .145, .42], [1.12, .47, .19], [1.75, .52, .14], 1.24],
  [4, [4.0, 1.78, .72], [.050, .180, .56], [1.14, .64, .28], [1.65, .62, .17], 1.03],
  [10, [4.1, 2.42, 1.16], [.050, .185, .60], [.90, .74, .54], [1.05, .52, .2], .98],
  [22, [4.15, 3.40, 2.46], [.050, .175, .60], [.42, .66, .92], [.38, .30, .2], .98],
  [40, [4.6, 4.05, 3.24], [.036, .150, .60], [.33, .59, .92], [.22, .2, .16], .98],
  [90, [4.7, 4.2, 3.42], [.030, .138, .58], [.30, .56, .92], [.2, .18, .15], .98]
];
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export function envAt(h, o = {}) {
  const H = (h - 11.95) * Math.PI / 12,
    sd = -.3955,
    cd = .9184,
    sp = .1736,
    cp = .9848,
    up = sp * sd + cp * cd * Math.cos(H),
    e = -cd * Math.sin(H),
    s = -(cp * sd - sp * cd * Math.cos(H)),
    al = Math.asin(up) * 57.2958;
  let i = 0;
  while (i < K.length - 2 && al > K[i + 1][0]) i++;
  const t = clamp((al - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1), a = K[i], b = K[i + 1];
  let sunC = mix(a[1], b[1], t);
  const zen = mix(a[2], b[2], t), hor = mix(a[3], b[3], t), glow = mix(a[4], b[4], t), night = 1 - sstep(-9, 0, al);
  let dir = [e, up, s];
  if (al < -1.2) {
    const m = (h < 12 ? h + 24 : h) - 24, M = m * .16, md = [-.45 + M * .25, .74, .5];
    const l = Math.hypot(...md), k = sstep(-3, -11, al);
    dir = md.map(v => v / l);
    sunC = [.075 * k, .1 * k, .16 * k];
  } else {
    const k = sstep(-1.2, .5, al);
    sunC = sunC.map(v => v * k);
    dir[1] = Math.max(dir[1], .035);
    const l = Math.hypot(...dir);
    dir = dir.map(v => v / l);
  }
  const gr = o.gray || 0;
  if (gr) {
    const k = 1 - .86 * gr;
    sunC = sunC.map(v => v * k);
    for (const [v, d] of [[zen, .82], [hor, .62]]) {
      const l = (v[0] * .3 + v[1] * .5 + v[2] * .2) * d;
      const g = [l * .84, l * 1.0, l * 1.22];
      for (let i = 0; i < 3; i++) v[i] = lerp(v[i], g[i] + (v === zen ? l * .55 : 0), gr * .9);
    }
    for (let i = 0; i < 3; i++) glow[i] *= 1 - .9 * gr;
    if (o.flash)
      for (const v of [zen, hor]) for (let i = 0; i < 3; i++) v[i] += o.flash * (night > .5 ? .30 : .5);
  }
  const top = zen.map((v, i) => v * .85 + hor[i] * .92 + sunC[i] * .03 + [.0046, .0049, .0062][i] * night * 11),
    bot = hor.map((v, i) => v * .36 + sunC[i] * Math.max(dir[1], .12) * [.17, .15, .12][i] + zen[i] * .1 + [.0046, .0041, .0035][i] * night * 10);
  for (const v of [top, bot]) {
    const l = v[0] * .3 + v[1] * .5 + v[2] * .2;
    const day = sstep(6, 24, al) * (1 - gr * .8);
    for (let i = 0; i < 3; i++) v[i] = lerp(l, v[i], lerp(.62, .27, day)) * lerp(1, .80, day);
  }
  const hh = h % 24,
    win = night * (hh > 12 ? lerp(.62, .2, sstep(21.3, 23.6, hh)) : lerp(.1, .34, sstep(4.2, 5.6, hh))) + .015;
  // mist lies on the streets at dawn, thins out by mid-morning, comes back a little at night and after rain
  const dawn = Math.exp(-(((hh - 6.2) / 1.5) ** 2)), sg = o.mist || 0,
    mist = lerp(.0006 + .0105 * dawn + .0018 * night + .0030 * (o.wet || 0) * (1 - (o.rain || 0) * .5), .034, sg);
  const cloud = o.cloud ?? lerp(lerp(.575, .36, o.cl ?? .3), .02, Math.min(1, gr * 1.15));
  return {
    dir,
    sunC,
    zen,
    hor: hor.map((v, i) => v + [.042, .028, .016][i] * night),
    glow,
    night,
    top,
    bot,
    win,
    fog: (o.fog ?? lerp(.00034, .00046, night)) + .0016 * (o.rain || 0) + .0003 * gr + .0011 * dawn + .0075 * sg,
    mist,
    mistH: lerp(.085, .042, sg),
    mistS: lerp(.42, .30, sg) * (1 - .6 * gr),
    fogH: .0055,
    lamp: sstep(2.5, -3.5, al) * 1.95,
    sign: lerp(.05, 1.35, sstep(8, -3, al)),
    exp: lerp(a[5], b[5], t) * (1 + .12 * gr),
    wet: o.wet || 0,
    rain: o.rain || 0,
    cloud,
    bloom: lerp(.055, .13, night),
    bloomT: lerp(2.6, .75, night),
    sat: lerp(1.04, 1.12, sstep(6, 22, al)),
    wind: [.78, .62, .55],
    water: -1.3,
    time: 0,
    alt: al
  };
}
