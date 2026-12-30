// Hang Dua food market: public aerial photograph and food-counter references
// are listed in docs/HANG-DUA.md. Only original procedural meshes are shipped.
import { MB, Frame, F, G } from './mesh.js';
import { L } from './layers.js';
const length = Math.hypot(116, 21.5), ux = -116 / length, uz = -21.5 / length;
export const HANG_DUA = { x: -14, z: 223, fx: -uz, fz: ux, length };
export const hangDuaPoint = (u, v) => [-14 + ux * u - uz * v, 223 + uz * u + ux * v];
export const HANG_DUA_POLYGON = [[-.5, -6.8], [length + .5, -6.8], [length + .5, 6.8], [-.5, 6.8]].flatMap(p => hangDuaPoint(...p));
export function hangDuaClear(x, z) {
  if (x < -148 || x > 7 || z < 180 || z > 252) return false;
  const dx = x + 14, dz = z - 223, u = dx * ux + dz * uz, v = Math.abs(-uz * dx + ux * dz);
  return u > -1 && u < length + 1 && v < 6.9 || u > 9 && u < length - 8 && v > 13.9 && v < 16.6;
}
export const HANG_DUA_SIGNS = ['XIÊN QUE · CÁ VIÊN', 'XÔI GÀ · BÁNH BAO', 'BÁNH TRÁNG NƯỚNG', 'HẢI SẢN NƯỚNG', 'CHÈ · TÀU HŨ', 'SINH TỐ · TRÁI CÂY', 'BÁNH MÌ NƯỚNG', 'NƯỚC MÍA · RAU MÁ'];
export const HANG_DUA_CARTS = [];
for (let u = 12, i = 0; u < length - 10; u += 6.6, i++) for (const side of [-1, 1]) for (const outer of [false, true])
  HANG_DUA_CARTS.push({ u, v: side * (outer ? 15.25 : 5.35), face: side * (outer ? -1 : 1), kind: (i + (side > 0 ? 3 : 0) + (outer ? 2 : 0)) % 8 });

export function hangDuaMesh({ solid, lamp }) {
  const c = hangDuaPoint(length / 2, 0), m = new MB(...c, 180, 60000), H = new Frame(m, -14, 223, HANG_DUA.fx, HANG_DUA.fz);
  const mat = (ly, color, flags = 0, glow = 0) => { m.g = G.SOLID; m.mat(ly, color, flags, glow); };
  // Replace the accidental island houses with a low landscaped coconut island.
  mat(L.PAVE, [205, 194, 164], F.WET); H.top(0, length, .16, -6.8, 6.8, 0, 0, length / 2, 6.8);
  for (let a = 5; a < length - 8; a += 23) {
    const b = Math.min(length - 5, a + 20);
    mat(L.STONE, [161, 157, 132]); H.box(a, b, .15, .42, -3.7, 3.7);
    mat(L.GRASS, [180, 196, 132]); H.top(a + .1, b - .1, .425, -3.6, 3.6, 0, 0, (b - a) / 2, 3.6);
    solid(H, a, b, -3.7, 3.7);
    for (let u = a + .8; u < b - .5; u += 1.4) for (const v of [-3.2, 3.2]) {
      mat(L.HEDGE, [119, 157, 93]); m.ball(H.X(u, v), .65, H.Z(u, v), .44, 8, 5, .65);
    }
  }
  for (const q of HANG_DUA_CARTS) {
    const C = H.sub(q.u, q.v, 0, q.face), k = q.kind, roof = [[190, 54, 43], [35, 116, 106], [221, 171, 52], [61, 100, 154]][k % 4];
    mat(L.METAL, [160, 177, 174]); C.box(-1.3, 1.3, .24, .90, -.6, .55);
    mat(L.WHITE, [219, 213, 189]); C.box(-1.31, 1.31, .90, .97, -.62, .58);
    mat(L.METAL, [53, 62, 62]);
    for (const u of [-1.15, 1.15]) for (const v of [-.45, .4]) {
      C.box(u - .045, u + .045, .1, .9, v - .045, v + .045);
      m.ball(C.X(u, v), .16, C.Z(u, v), .13, 7, 5);
    }
    for (const u of [-1.27, 1.27]) C.box(u - .025, u + .025, .94, 2.55, -.54, -.49);
    mat(L.AWNING, roof); C.box(-1.48, 1.48, 2.5, 2.58, -.95, 1.0);
    mat(L.METAL, [190, 198, 191]);
    C.box(-1.35, 1.35, 1.95, 2.02, -.58, -.52);
    for (const u of [-1.34, 1.3]) C.box(u, u + .04, .97, 1.95, -.55, .55);
    // Lit menu strips and a bright white counter light, matching the references.
    mat(L.HANGDUA, [255, 255, 255], F.SIGN, 110);
    C.front(-1.4, 1.4, 2.06, 2.45, 1.005, .002, 1 - (k + .98) / 8, .998, 1 - (k + .02) / 8);
    C.front(-1.25, 1.25, .32, .75, .565, .002, 1 - (k + .98) / 8, .998, 1 - (k + .02) / 8);
    mat(L.WHITE, [255, 244, 213], F.SIGN, 180); C.box(-1.18, 1.18, 2.44, 2.48, .15, .23);
    lamp(C.X(0, .15), 2.35, C.Z(0, .15), 5.2, [1, .90, .72]);
    // Six shallow steel trays with individually modelled skewers or dumplings.
    for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) {
      const u = -.86 + col * .86, v = -.27 + row * .48;
      mat(L.METAL, [193, 203, 195]); C.box(u - .38, u + .38, .98, 1.015, v - .20, v + .20);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
        const x = u - .24 + i * .24, z = v - .1 + j * .20;
        const colors = [[203, 151, 64], [172, 75, 51], [220, 209, 161], [112, 153, 67], [197, 171, 135]];
        mat(L.WHITE, colors[(k + row + col + j) % 5]);
        m.ball(C.X(x, z), 1.10 + row * .04, C.Z(x, z), .105, 7, 5, k === 1 ? 1 : .75);
        if (k < 4 || k === 6) { mat(L.WOOD, [183, 156, 105]); C.box(x - .008, x + .008, 1.04, 1.055, z, z + .24); }
      }
    }
    // Cooking pot, drink bottles and preparation shelf behind the counter.
    mat(L.METAL, [142, 162, 160]); m.cyl(C.X(-.85, -.85), .75, C.Z(-.85, -.85), .22, 1.25, .24, 12, true);
    mat(L.WHITE, [242, 234, 203]); C.box(.1, 1.2, .73, .81, -1.0, -.65);
    for (let i = 0; i < 5; i++) {
      mat(L.WHITE, [[214, 109, 43], [182, 196, 80], [156, 72, 60]][i % 3]);
      m.cyl(C.X(.2 + i * .2, -.8), .81, C.Z(.2 + i * .2, -.8), .045, 1.12, .035, 6, true);
    }
    solid(C, -1.35, 1.35, -.65, .62);
    if (k % 3 === 0) {
      mat(L.WHITE, [180, 77, 57]); C.box(1.7, 2.7, .65, .72, -.75, .05);
      mat(L.METAL, [97, 109, 106]); for (const u of [1.77, 2.6]) for (const v of [-.65, -.05]) C.box(u, u + .04, .15, .65, v, v + .04);
      solid(C, 1.7, 2.7, -.75, .05);
    }
  }
  // Festoon strings span each street, above a clear carriageway.
  for (let u = 15; u < length - 12; u += 20) for (const side of [-1, 1]) {
    const points = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, v = side * (5.3 + t * 10), y = 3.8 - .35 * Math.sin(t * Math.PI);
      points.push([H.X(u, v), y, H.Z(u, v)]);
      mat(L.WHITE, [[255, 210, 118], [245, 130, 103], [128, 206, 223]][i % 3], F.SIGN, 210);
      m.ball(H.X(u, v), y - .10, H.Z(u, v), .055, 6, 4);
    }
    mat(L.METAL, [70, 75, 74]); m.tube(points, .012, 4);
  }
  return m;
}
