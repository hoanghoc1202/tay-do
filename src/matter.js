// What each surface is made of. Two parts: small tileable relief pictures (plaster grain, gravel, brushed steel,
// wood fibre...) and one row per picture layer that says how rough it is, how metallic, and which relief it wears.
import { LN } from './layers.js';
import { fbm } from './textures.js';
import { Rng } from './util.js';
const S = 512, { min, max, abs, sin, floor } = Math;
export const DN = ['STUCCO', 'CONC', 'GRAVEL', 'STEEL', 'PAINT', 'WOOD', 'GLAZE', 'CLOTH'];
const D = Object.fromEntries(DN.map((n, i) => [n, i]));

// height map -> normal in red and green, roughness in blue, tint in alpha (128 = unchanged)
const relief = (h, amp, rough, tint) => {
  const o = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const i = y * S + x,
        dx = h[y * S + (x + 1 & 511)] - h[y * S + (x + 511 & 511)],
        dy = h[(y + 1 & 511) * S + x] - h[(y + 511 & 511) * S + x],
        k = i * 4;
      o[k] = 127.5 + max(-1, min(1, -dx * amp)) * 127;
      o[k + 1] = 127.5 + max(-1, min(1, -dy * amp)) * 127;
      o[k + 2] = max(0, min(255, 128 + rough(i, x, y) * 127));
      o[k + 3] = max(0, min(255, 128 * tint(i, x, y)));
    }
  return o;
};
// thin wandering cracks, drawn into a height map
function cracks(h, R, n, len, deep) {
  for (let c = 0; c < n; c++) {
    let x = R.n() * S, y = R.n() * S, a = R.n() * 6.283;
    for (let i = 0; i < len; i++) {
      a += R.r(-.42, .42);
      x += Math.cos(a);
      y += sin(a);
      const k = (floor(y) & 511) * S + (floor(x) & 511);
      h[k] -= deep;
      h[(k + 1) % h.length] -= deep * .4;
    }
  }
}
const pits = (h, R, n, r0, r1, deep) => {
  for (let i = 0; i < n; i++) {
    const cx = R.n() * S, cy = R.n() * S, r = R.r(r0, r1), q = Math.ceil(r);
    for (let y = -q; y <= q; y++)
      for (let x = -q; x <= q; x++) {
        const d = (x * x + y * y) / (r * r);
        if (d < 1) h[((cy + y | 0) & 511) * S + ((cx + x | 0) & 511)] -= deep * (1 - d);
      }
  }
};
export function paintRelief() {
  const out = [], mk = (n, f) => out[D[n]] = f();
  const fine = fbm(901, 32, 32, 4, .62), mid = fbm(907, 8, 8, 5, .55), big = fbm(911, 3, 3, 4, .5);
  mk('STUCCO', () => {
    const h = new Float32Array(S * S), R = new Rng(31), t = fbm(917, 5, 14, 3);
    for (let i = 0; i < h.length; i++) h[i] = fine[i] * .34 + mid[i] * .4 + t[i] * .35;
    pits(h, R, 160, .8, 1.8, .035);
    cracks(h, R, 2, 170, .05);
    return relief(h, 5.2, i => (mid[i] - .5) * .5, i => .90 + .20 * mid[i] + (fine[i] - .5) * .10 + min(0, h[i] - .38) * 1.1);
  });
  mk('CONC', () => {
    const h = new Float32Array(S * S), R = new Rng(37);
    for (let i = 0; i < h.length; i++) h[i] = fine[(i * 7 + 91) % h.length] * .12 + mid[i] * .5 + fine[i] * .22;
    pits(h, R, 420, .8, 2.6, .10);
    cracks(h, R, 2, 300, .09);
    return relief(h, 4.4, i => (big[i] - .5) * .7, i => .86 + .28 * mid[i] + min(0, h[i] - .34) * 1.0);
  });
  mk('GRAVEL', () => {
    // small stones set in tar: distance to the nearest of many scattered points
    const n = 46, R = new Rng(41), P = [], h = new Float32Array(S * S), id = new Float32Array(S * S);
    for (let i = 0; i < n * n; i++) P.push([R.n(), R.n(), R.n()]);
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const u = x / S * n, v = y / S * n, a = u | 0, b = v | 0;
        let d0 = 9, k = 0;
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++) {
            const p = P[(b + j + n) % n * n + (a + i + n) % n], dx = a + i + p[0] - u, dy = b + j + p[1] - v, d = dx * dx + dy * dy;
            if (d < d0) {
              d0 = d;
              k = p[2];
            }
          }
        h[y * S + x] = max(0, 1 - Math.sqrt(d0) * 1.25) * (.45 + .55 * k);
        id[y * S + x] = k;
      }
    return relief(h, 1.5, i => .15 - h[i] * .5 + (big[i] - .5) * .4, i => .80 + .22 * h[i] + (id[i] - .5) * .34 + (mid[i] - .5) * .16);
  });
  mk('STEEL', () => {
    const l = fbm(921, 3, 128, 2, .6), h = new Float32Array(S * S), R = new Rng(43);
    for (let i = 0; i < h.length; i++) h[i] = l[i] * .16 + big[i] * .9;
    cracks(h, R, 9, 90, .05);
    return relief(h, 3.2, i => (l[i] - .5) * .35 + (mid[i] - .5) * .75, i => .92 + .10 * l[i] + .10 * mid[i]);
  });
  mk('PAINT', () => {
    const h = new Float32Array(S * S), R = new Rng(47);
    for (let i = 0; i < h.length; i++) h[i] = fine[i] * .10 + big[i] * .8;
    pits(h, R, 70, 1.5, 6, .14);
    cracks(h, R, 7, 70, .08);
    return relief(h, 3.4, i => (mid[i] - .5) * .9 + (h[i] < .3 ? .3 : 0), i => .93 + .14 * mid[i] - (mid[i] > .8 ? (mid[i] - .8) * .7 : 0));
  });
  mk('WOOD', () => {
    const g = fbm(927, 72, 2, 3, .6), w = fbm(931, 6, 1, 3), h = new Float32Array(S * S);
    for (let i = 0; i < h.length; i++) h[i] = g[i] * .55 + w[i] * .4;
    return relief(h, 3.4, i => (g[i] - .5) * .6, i => .82 + .26 * g[i] + (w[i] - .5) * .22);
  });
  mk('GLAZE', () => relief(big, 5, i => (mid[i] - .5) * .5 + (big[i] - .5) * .35, i => .95 + .10 * mid[i]));
  mk('CLOTH', () => {
    const h = new Float32Array(S * S), q = Math.PI * 2 * 64 / S;
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) h[y * S + x] = abs(sin(x * q / 2)) * ((y >> 2 & 1) ? 1 : .55) * .25 + big[y * S + x] * 1.5;
    return relief(h, 3, i => (mid[i] - .5) * .3, i => .88 + .24 * mid[i]);
  });
  return out;
}

// [relief, metres per repeat, depth, roughness, metal]
const P = {
  BRONZE: ['PAINT', 1, .12, .50, .65],
  MEMSTONE: ['CONC', 1.2, .15, .72, 0],
  BANKGLASS: ['PAINT', 1, 0, .14, .1],
  WHITE: ['PAINT', 1.1, .45, .52, 0], PLASTER: ['STUCCO', 1.15, .42, .90, 0], CEMENT: ['CONC', .9, .6, .92, 0], ASPHALT: ['GRAVEL', .62, .85, .88, 0],
  CONCRETE: ['CONC', 1.9, .85, .88, 0], PAVE: ['CONC', .9, .6, .80, 0], PLAZA: ['CONC', 1.1, .45, .66, 0], TIN: ['STEEL', 1.4, .8, .46, .55], TILE: ['CONC', .8, .8, .78, 0],
  GACHD: ['CONC', .7, .5, .62, 0], BRICK: ['CONC', .7, .9, .90, 0], WOOD: ['WOOD', .9, .9, .62, 0], METAL: ['PAINT', .9, .6, .44, .45], SHUTTER: ['PAINT', 1.6, .7, .46, .30], GATE: ['PAINT', 1.3, .6, .44, .20],
  FLOORA: ['GLAZE', 1.2, .5, .24, 0], FLOORB: ['GLAZE', 1.2, .5, .24, 0], FLOORC: ['GLAZE', 1.2, .5, .26, 0], DOORB: ['WOOD', .8, .6, .5, 0], AC: ['PAINT', .8, .4, .48, 0],
  BALUST: ['STUCCO', .7, .6, .84, 0], TANK: ['STEEL', .9, .55, .20, .95], BREEZE: ['CONC', .8, .7, .86, 0], AWNING: ['CLOTH', .5, .32, .84, 0], STONE: ['CONC', 1.1, .7, .60, 0],
  MARBLE: ['GLAZE', .5, .25, .16, 0], CERAMIC: ['GLAZE', .8, .7, .22, 0], BARK: ['WOOD', .5, 1, .95, 0], ORNATE: ['PAINT', .7, .5, .5, .2], RUBBLE: ['CONC', .8, 1, .95, 0], GOODS: ['PAINT', .7, .3, .5, 0],
  PGREY: ['CONC', .8, .7, .84, 0], PBRICK: ['CONC', .7, .8, .88, 0], PCHECK: ['CONC', .9, .45, .58, 0], PLOCK: ['CONC', .8, .75, .86, 0], PARTY: ['CONC', 1.0, .55, .94, 0],
  PLATES: ['PAINT', 1, .15, .42, 0], LANTERN: ['CLOTH', .3, .12, .62, 0],
  PEEL: ['STUCCO', 1.1, 1, .93, 0], GATEI: ['PAINT', 1, .6, .42, .3], ALU: ['STEEL', 1.1, .45, .30, .80], OFFICE: ['CONC', 1.4, .4, .7, 0], HOTEL: ['STUCCO', 1.2, .6, .85, 0],
  SCHOOL: ['STUCCO', 1.2, .7, .88, 0], WINA: ['STUCCO', 1.15, .7, .88, 0], WINB: ['STUCCO', 1.15, .7, .88, 0], WINC: ['STUCCO', 1.15, .7, .88, 0], WIND: ['STUCCO', 1.15, .7, .88, 0],
  WINE: ['STUCCO', 1.15, .7, .88, 0], WINF: ['STUCCO', 1.15, .7, .88, 0], DIRT: ['GRAVEL', .8, .9, .95, 0], ROOM: ['STUCCO', 1.2, .4, .85, 0], COPS: ['PAINT', 1, .4, .5, 0], GARA: ['PAINT', 1.2, .5, .5, 0]
};
const BOARD = ['CLOTH', 1.3, .42, .46, 0];
export const isBoard = n => /^(V?SIGN|BIG|PLATE|LAB|DEN)\d/.test(n);
// 3 rows of RGBA: rough, metal, depth, relief / repeats per metre, board flag, -, -
export function matterRows() {
  const n = LN.length, o = new Uint8Array(n * 2 * 4);
  LN.forEach((k, i) => {
    const b = isBoard(k), [d, s, a, r, m] = P[k] || (b ? BOARD : ['PAINT', 1, .25, .6, 0]);
    o.set([r * 255, m * 255, a * 255, D[d]], i * 4);
    o.set([255 / (s * 4), b ? 255 : 0, 0, 255], (n + i) * 4);
  });
  return o;
}
