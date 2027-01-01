// VVCT runway 06/24, projected with the same origin as tools/build-map.mjs.
// Threshold positions and paved width from OurAirports (public domain).
import { MB, Frame, F } from './mesh.js';
import { L } from './layers.js';

const x0 = -9426.8, z0 = -5108.5, dx = 2082.5, dz = -1205.3;
export const RUNWAY_LENGTH = Math.hypot(dx, dz);
const fx = dx / RUNWAY_LENGTH, fz = dz / RUNWAY_LENGTH;
export const runwayYaw = Math.atan2(fx, fz);
export const airfieldPoint = (across, along) => [x0 + across * fz + along * fx, z0 - across * fx + along * fz];
const apron = [-130, -20, 920, 1090];
export const STANDS = [965, 1005, 1045].map(along => airfieldPoint(-68, along));
export const AIRPORT_SPOT = {
  id: 'san-bay', name: 'Sân bay Cần Thơ', sub: 'Bình Thủy · Lên máy bay ở sân đỗ',
  at: [...airfieldPoint(-73, 1005), ...STANDS[1], 2], m: STANDS[1]
};
export function airfieldContains(x, z) {
  const a = (x - x0) * fz - (z - z0) * fx, v = (x - x0) * fx + (z - z0) * fz;
  return Math.abs(a) <= 27 && v >= -4 && v <= RUNWAY_LENGTH + 4 ||
    a >= apron[0] - 48 && a <= 0 && v >= apron[2] - 8 && v <= apron[3] + 8;
}

export function airportMeshes({ fin, solid }) {
  const list = [];
  const surface = (m, H, a, b, v, w, y, layer, rgb) => {
    m.mat(layer, rgb, F.WET);
    H.top(a, b, y, v, w, 0, 0, (b - a) / 5, (w - v) / 5);
  };
  // Separate sections keep centimetre detail in the 16-bit terrain meshes.
  const sections = 8;
  for (let i = 0; i < sections; i++) {
    const v = i * RUNWAY_LENGTH / sections, end = (i + 1) * RUNWAY_LENGTH / sections;
    const m = new MB(...airfieldPoint(0, (v + end) / 2), 120);
    const H = new Frame(m, x0, z0, fx, fz);
    surface(m, H, -22.5, 22.5, v, end, .08, L.ASPHALT, [145, 148, 151]);
    for (const side of [-1, 1]) {
      const u = side * 21;
      surface(m, H, u - .15, u + .15, v, end, .10, L.WHITE, [222, 224, 215]);
    }
    m.mat(L.WHITE, [241, 243, 232], F.SIGN, 160);
    for (let p = v + 12; p < end; p += 48)
      for (const u of [-23, 23]) m.cyl(H.X(u, p), .08, H.Z(u, p), .22, .32, .14, 6);
    for (let p = Math.ceil(v / 52) * 52; p < end; p += 52) {
      if (p < 95 || p > RUNWAY_LENGTH - 95) continue;
      surface(m, H, -.45, .45, p, p + 22, .11, L.WHITE, [228, 228, 214]);
    }
    if (i === 0 || i === sections - 1) {
      const end06 = !i, k = end06 ? 1 : -1, start = end06 ? 0 : RUNWAY_LENGTH;
      const T = new Frame(m, ...airfieldPoint(0, start), k * fx, k * fz);
      for (const side of [-1, 1]) for (const u of [3, 6, 9, 12, 15, 18])
        surface(m, T, side * u - .7, side * u + .7, 8, 35, .11, L.WHITE, [235, 234, 223]);
      m.mat(L.AIRFIELD, [255, 255, 255]);
      T.top(-6, 6, .12, 47, 65, end06 ? 0 : .5, 0, end06 ? .5 : 1, .5);
    }
    list.push(fin(m, 'duong-bang-' + i, 3500));
  }
  const m = new MB(...airfieldPoint(-83, 1005), 160);
  const H = new Frame(m, x0, z0, fx, fz);
  surface(m, H, ...apron.slice(0, 2), ...apron.slice(2), .07, L.CONCRETE, [191, 192, 188]);
  for (const v of [965, 1005, 1045]) {
    surface(m, H, -76, -20, v - .12, v + .12, .10, L.WHITE, [236, 181, 47]);
    surface(m, H, -68.3, -68, v - 2.8, v + 2.8, .11, L.WHITE, [236, 181, 47]);
  }
  // Glass-fronted terminal, broad canopy, columns and a glazed control tower.
  const T = new Frame(m, ...airfieldPoint(-134, 1005), fz, -fx);
  m.mat(L.CEMENT, [226, 227, 213]); T.box(-55, 55, .04, 8, -22, 0);
  solid(T, -55, 55, -22, 0);
  m.mat(L.BANKGLASS, [115, 180, 197], F.SHINY); T.front(-54, 54, .5, 7.6, .08, 0, 0, 18, 2);
  m.mat(L.METAL, [229, 235, 232]);
  for (let u = -54; u <= 54; u += 6) {
    T.box(u - .09, u + .09, .2, 7.9, .1, .24);
    if (u % 12 === 0) T.box(u - .2, u + .2, 0, 6.3, 4.6, 5);
  }
  T.box(-56, 56, 6.25, 6.65, -.2, 6.5);
  T.box(-56, 56, 8, 8.5, -23, .9);
  m.mat(L.AIRFIELD, [255, 255, 255], F.SIGN, 90); T.front(-18, 18, 6.7, 8.55, 1, 0, .5, 1, 1);
  m.mat(L.CEMENT, [212, 208, 190]); T.box(62, 67, 0, 20, -13, -8);
  solid(T, 61, 68, -14, -7);
  m.mat(L.BANKGLASS, [100, 164, 183], F.SHINY); T.box(60, 69, 19, 22, -15, -6);
  m.mat(L.METAL, [230, 231, 222]); T.box(59.6, 69.4, 22, 22.6, -15.4, -5.6);
  list.push(fin(m, 'san-do-can-tho', 2400));
  return list;
}
