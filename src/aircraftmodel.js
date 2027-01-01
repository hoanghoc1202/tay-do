import { F, Frame } from './mesh.js';
import { L } from './layers.js';

export const AIRCRAFT_RADIUS = 26;
export const AIRCRAFT_MODELS = ['vietnam-airlines', 'vietjet-air'];
// Engine collision in game coordinates: side offset, radius, trailing and forward extents.
export const ENGINE_BOUNDS = {
  'vietnam-airlines': [6.48, 1.35, 2.47, 7.10],
  'vietjet-air': [5.45, 1.16, -1.8, 4]
};

// Blender export contains the same packed vertices as MB.out(), with 16-bit
// indices on disk. Renderer.mesh() expects the indices in a 32-bit buffer.
export function a350Meshes(buffer) {
  const header = new DataView(buffer);
  const invalid = () => new Error('Dữ liệu mô hình Airbus A350 không hợp lệ.');
  if (buffer.byteLength < 8 || header.getUint32(0) !== 0x41333530) throw invalid(); // 'A350'
  const scale = header.getUint16(4, true);
  const levels = header.getUint16(6, true);
  if (!scale || levels !== 3) throw invalid();
  const meshes = [];
  let offset = 8;
  for (let level = 0; level < levels; level++) {
    if (offset + 12 > buffer.byteLength) throw invalid();
    const nv = header.getUint32(offset, true);
    const ni = header.getUint32(offset + 4, true);
    const y0 = header.getInt16(offset + 8, true) / scale;
    const y1 = header.getInt16(offset + 10, true) / scale;
    offset += 12;
    const indexStart = offset + nv * 24;
    const end = indexStart + ni * 2;
    if (!nv || nv >= 65536 || !ni || ni % 3 || end > buffer.byteLength) throw invalid();
    const vb = buffer.slice(offset, indexStart);
    const ib = Uint32Array.from(new Uint16Array(buffer, indexStart, ni)).buffer;
    meshes.push({ vb, ib, cnt: [ni, 0, 0, 0], nv, cx: 0, cz: 0, sc: 1 / scale, y0, y1 });
    offset = end;
  }
  if (offset !== buffer.byteLength) throw invalid();
  return meshes;
}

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

export function vietjetMesh(m, lod, { pod, loft }) {
  const H = new Frame(m, 0, 0, 0, 1);
  const layer = L.VIETJET;
  const accent = [208, 32, 47];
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

// Local window-seat view. The side panels leave real openings to the scenery.
export function airplaneCabin(m) {
  const H = new Frame(m, 0, 0, 0, 1), wall = [211, 222, 228];
  m.mat(L.FLOORB, [145, 155, 163]);
  H.top(-1.8, 1.8, 2.38, -12, 13, 0, 0, 2, 14);
  m.mat(L.WHITE, [217, 227, 230]);
  H.under(-1.62, 1.62, 4.72, -12, 13);
  H.front(-1.79, 1.79, 2.38, 4.72, -12);
  H.back(-1.79, 1.79, 2.38, 4.72, 13);
  for (const sign of [-1, 1]) {
    const a = sign === 1 ? 1.78 : -1.84, b = a + .055;
    m.mat(L.WHITE, wall);
    H.box(a, b, 2.38, 3.36, -12, 13);
    H.box(a, b, 4.02, 4.72, -12, 13);
    const side = sign === 1 ? a + .004 : b - .004;
    for (let z = -12; z < 12.9; z += .96) {
      const width = Math.min(.96, 13 - z), center = z + width / 2;
      const shell = [], rim = [], hole = [];
      const corner = Math.atan2(width / 2, .33);
      const angles = Array.from({ length: 16 }, (_, i) => i * tau / 16)
        .concat(corner, Math.PI - corner, Math.PI + corner, tau - corner).sort((a, b) => a - b);
      for (const angle of angles) {
        const c = Math.cos(angle), d = Math.sin(angle);
        const edge = Math.min(.33 / Math.abs(c), width * .5 / Math.abs(d));
        shell.push([side, 3.69 + edge * c, center + edge * d]);
        rim.push([side, 3.69 + .272 * c, center + width * .278 * d]);
        hole.push([side + sign * .048, 3.69 + .249 * c, center + width * .248 * d]);
      }
      for (let i = 0; i < shell.length; i++) {
        const j = (i + 1) % shell.length;
        m.mat(L.WHITE, wall);
        if (sign === 1) H.q(shell[j], shell[i], rim[i], rim[j], 0, 0, 1, 1);
        else H.q(shell[i], shell[j], rim[j], rim[i], 0, 0, 1, 1);
        m.mat(L.WHITE, [162, 184, 195]);
        if (sign === 1) H.q(rim[j], rim[i], hole[i], hole[j], 0, 0, 1, 1);
        else H.q(rim[i], rim[j], hole[j], hole[i], 0, 0, 1, 1);
      }
    }
    m.mat(L.WHITE, [167, 186, 197]);
    if (sign === 1) H.box(.98, 1.78, 4.28, 4.59, -12, 13, 'fblru');
    else H.box(-1.78, -.98, 4.28, 4.59, -12, 13, 'fblru');
  }
  for (let z = -10.6; z < 12.5; z += .96) for (const x of [-1.54, -1.09, -.64, .64, 1.09, 1.54]) {
    const skip = x === 1.54 && Math.abs(z - 2.2) < .49;
    m.mat(L.METAL, [112, 127, 145]);
    H.box(x - .16, x + .16, 2.39, 2.72, z - .21, z + .15);
    m.mat(L.WHITE, [53, 79, 102]);
    H.box(x - .204, x + .204, 2.68, 2.82, z - .28, z + .25);
    if (!skip) {
      H.box(x - .204, x + .204, 2.77, 3.63, z - .30, z - .11);
      m.mat(L.WHITE, [112, 156, 170]);
      H.back(x - .153, x + .153, 3.20, 3.5, z - .306);
    }
  }
  m.mat(L.METAL, [219, 225, 227], F.SHINY);
  H.q([1.86, 2.88, 2.85], [17.1, 4.04, -5.9], [17.1, 4.04, -7.5], [1.86, 2.88, -4.67], 0, 0, 2, 1);
  m.mat(L.WHITE, [244, 249, 251], F.SIGN, 202);
  for (const x of [-.64, .64]) H.under(x - .045, x + .045, 4.71, -12, 13);
}
