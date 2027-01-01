import { F, Frame } from './mesh.js';
import { L } from './layers.js';

export const AIRCRAFT_RADIUS = 25;
export const AIRCRAFT_MODELS = ['vietnam-airlines', 'vietjet-air'];
const body = [
  [-22.25, 3.95, .16, .18], [-21, 3.9, .39, .38], [-19, 3.55, .73, .88],
  [-16, 3.29, 1.31, 1.48], [-12.5, 3.33, 1.94, 2.0], [12.7, 3.34, 1.99, 2.05],
  [15.1, 3.35, 1.94, 2.03], [17.25, 3.33, 1.8, 1.89], [18.38, 3.24, 1.68, 1.71],
  [19.45, 3.08, 1.46, 1.35], [20.45, 2.95, 1.13, .94], [21.43, 2.93, .64, .55], [22.25, 2.96, .044, .078]
];
const white = [224, 230, 229], silver = [161, 175, 181], dark = [36, 46, 52];
const tau = Math.PI * 2;
const atZ = z => (z + 22.25) / 44.5 * .984 + .008;

// The two curved sides share paint boundaries. Each side has outward-readable titles.
function fuselage(m, n, layer) {
  m.mat(layer, [255, 255, 255], F.SHINY);
  for (let k = 0; k < n; k++) {
    const a = k * tau / n, b = (k + 1) * tau / n;
    const top = Math.cos((a + b) / 2) > 0 ? .042 : .414;
    const rings = body.map(([z, h, rx, ry]) => [a, b].map(t => {
      const x = Math.cos(t), y = Math.sin(t);
      return m.v(rx * x, h + ry * y, z, x, y, 0, atZ(z), 1 - top - (.5 - .46 * y) * .33);
    }));
    for (let j = 1; j < rings.length; j++) {
      const [a, b] = rings[j - 1], [c, d] = rings[j];
      m.tri(a, b, d); m.tri(a, d, c);
    }
  }
}

export function airplaneMesh(m, lod, { pod, loft }, airline) {
  const H = new Frame(m, 0, 0, 0, 1);
  const layer = airline ? L.VIETJET : L.VNAJET;
  const accent = airline ? [208, 32, 47] : [20, 104, 143];
  const mat = (rgb, flags = F.SHINY) => m.mat(L.WHITE, rgb, flags);
  fuselage(m, lod ? 20 : 32, layer);

  const foil = (x, y, z, c, t) => [
    [x, y, z + c * .43], [x, y + t, z + c * .18],
    [x, y + t * .42, z - c * .35], [x, y, z - c * .57],
    [x, y - t * .38, z + c * .05]
  ];
  for (const side of [-1, 1]) {
    const s = side;
    mat(white);
    loft(m, [foil(s * 1.55, 2.83, -.1, 7.8, .52), foil(s * 5.15, 2.94, -.64, 6.3, .43),
      foil(s * 10.8, 3.45, -3.74, 3.98, .29), foil(s * 16.93, 4.05, -6.55, 1.53, .12)], true, true, true);
    mat(accent);
    loft(m, [foil(s * 16.68, 4.0, -6.49, 1.62, .11), foil(s * 17.28, 5.17, -6.92, 1.05, .09),
      foil(s * 17.7, 5.78, -7.15, .55, .04)], true, true, true);
    mat(white);
    loft(m, [foil(s * .2, 3.7, -16.7, 5.9, .3), foil(s * 6.2, 4.25, -19.25, 2.05, .14)], true, true, true);

    // Underwing pylon, nacelle, intake lip and recessed fan.
    const x = side * 5.45, y = 1.92;
    mat(silver);
    pod(m, [[x, 2.87, -.8, .44, .21], [x, 2.86, 1.65, .35, .45], [x, 2.82, 3.35, .2, .24]], 'z', 10);
    mat(accent);
    pod(m, [[x, y, -.95, .76, .73], [x, y, .35, 1.03, .96],
      [x, y, 2.25, 1.17, 1.15], [x, y, 3.53, 1.15, 1.13], [x, y, 3.93, 1.05, 1.03]], 'z', lod ? 14 : 24);
    mat(silver);
    const rim = (z, r) => Array.from({ length: 24 }, (_, i) => [x + Math.cos(i * tau / 24) * r, y + Math.sin(i * tau / 24) * r, z]);
    loft(m, [rim(3.76, 1.1), rim(3.99, 1.06), rim(4.02, .98), rim(3.71, .94)], false, false, true);
    mat(dark); pod(m, [[x, y, 3.61, .95, .95], [x, y, 3.72, .94, .94]], 'z', lod ? 12 : 24);
    mat(silver); pod(m, [[x, y, 3.74, .25, .25], [x, y, 3.99, .062, .062]], 'z', 12);
    if (!lod) {
      mat([108, 119, 124]);
      for (let i = 0; i < 16; i++) {
        const t = i * tau / 16;
        const p = (r, a, z) => [x + r * Math.cos(t + a), y + r * Math.sin(t + a), z];
        m.tube([p(.23, 0, 3.8), p(.54, .21, 3.78), p(.89, .42, 3.76)], .036, 4);
      }
    }
    mat([97, 106, 110]);
    pod(m, [[x, y, -1.77, .27, .27], [x, y, -1.25, .58, .58], [x, y, -.83, .74, .72]], 'z', 12);
    m.mat(L.WHITE, side > 0 ? [71, 224, 146] : [239, 51, 53], F.SIGN, 160);
    m.ball(side * 17.31, 5.16, -6.8, .09, 7, 4);
  }

  const fin = [[-22.2, 4.0, .06], [-22.0, 10.8, .09], [-21.26, 11.75, .09], [-18.42, 11.75, .12], [-13.31, 6.45, .23], [-10.25, 4.7, .25]];
  for (const s of [-1, 1]) {
    m.mat(layer, [255, 255, 255], F.SHINY);
    const o = s === 1 ? .006 : .506;
    const vtx = ([z, y, w]) => m.v(s * w, y, z, s, 0, 0, o + .488 * (z + 22.2) / 11.95, .01 + .226 * (y - 4) / 7.75);
    const V = fin.map(vtx), c = vtx([-18.4, 7.35, .25]);
    for (let i = 0; i < V.length; i++) {
      const j = (i + 1) % V.length;
      s === 1 ? m.tri(c, V[j], V[i]) : m.tri(c, V[i], V[j]);
    }
  }
  mat(accent);
  const hull = fin.map(([z, y, w]) => [[-w, y, z], [w, y, z]]);
  for (let i = 0; i < hull.length; i++) {
    const [a, b] = hull[i], [c, d] = hull[(i + 1) % hull.length];
    m.quad(...a, ...b, ...d, ...c);
  }
  for (const [x, z, w, r] of [[-3.25, -3.5, .25, .60], [3.25, -3.5, .25, .60], [0, 15.35, .16, .4]]) {
    mat(silver);
    m.tube([[x * .7, 2.57, z + .46], [x, r, z]], .12, 8);
    m.tube([[x - w - .16, r, z], [x + w + .16, r, z]], .11, 8);
    for (const offset of [-w, w]) {
      const t = x + offset;
      mat(dark); pod(m, [[t - .155, r, z, r * .85, r * .85], [t - .1, r, z, r, r],
        [t + .1, r, z, r, r], [t + .155, r, z, r * .85, r * .85]], 'x', lod ? 10 : 16);
      mat(silver); m.tube([[t - .159, r, z], [t + .159, r, z]], r * .44, 10);
    }
  }
  mat(white);
  H.box(-.07, .07, 5.24, 5.63, 1.8, 2.17);
}
