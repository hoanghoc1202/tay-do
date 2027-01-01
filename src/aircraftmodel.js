import { F, Frame } from './mesh.js';
import { L } from './layers.js';

export const AIRCRAFT_RADIUS = 26;
export const AIRCRAFT_MODELS = ['vietnam-airlines', 'vietjet-air'];
// Engine collision in game coordinates: side offset, radius, trailing and forward extents.
export const ENGINE_BOUNDS = {
  'vietnam-airlines': [6.48, 1.35, 2.47, 7.10],
  'vietjet-air': [5.45, 1.4, -1.67, 4.2]
};

// Blender export contains the same packed vertices as MB.out(), with 16-bit
// indices on disk. Renderer.mesh() expects the indices in a 32-bit buffer.
export const a350Meshes = buffer => aircraftMeshes(buffer, 0x41333530, 'A350');
export const a321Meshes = buffer => aircraftMeshes(buffer, 0x41333231, 'A321neo');

function aircraftMeshes(buffer, magic, model) {
  const header = new DataView(buffer);
  const invalid = () => new Error(`Dữ liệu mô hình Airbus ${model} không hợp lệ.`);
  if (buffer.byteLength < 8 || header.getUint32(0) !== magic) throw invalid();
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

const tau = Math.PI * 2;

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
