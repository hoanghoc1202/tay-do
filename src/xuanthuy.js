// Xuan Thuy / Duong So 3: facade estimates from the user's two street photos.
// No photographs or identifying residential name plates are used as textures.
import { MB, Frame, F, G } from './mesh.js';
import { L } from './layers.js';
// User correction: rotate the row 180 degrees about the road junction so it
// occupies the diagonally opposite corner. Every yard/tree/spot shares P().
const len = Math.hypot(175.45, 167.6), fx = -167.6 / len, fz = -175.45 / len;
export const XUAN_THUY = { x: -4445.15 - fx * 5.6, z: 998.1 - fz * 5.6, fx, fz };
export const xuanThuyPoint = (u, v) => [XUAN_THUY.x + fz * u + fx * v, XUAN_THUY.z - fx * u + fz * v];
const polygon = a => a.flatMap(([u, v]) => xuanThuyPoint(u, v));
export const XUAN_THUY_FOOTPRINT = polygon([[-39, -18], [-5.65, -18], [-5.65, .15], [-39, .15]]);
export const XUAN_THUY_PAVING = polygon([[-39, -18], [-5.55, -18], [-5.55, -4], [-3.35, -4], [-3.35, 2.25], [-39, 2.25]]);
const WHITE = [225, 228, 219], GRAY = [158, 169, 165], DARK = [65, 74, 69];

export function xuanThuyMesh({ solid, lamp }) {
  const { x, z } = XUAN_THUY, m = new MB(x, z, 300, 35000), H = new Frame(m, x, z, fx, fz);
  m.g = G.SOLID;
  const mat = (ly, col, flags = 0) => m.mat(ly, col, flags);
  const box = (a, b, c, d, lo, hi, col = WHITE, ly = L.PLASTER) => { mat(ly, col); H.box(a, b, lo, hi, c, d, 'fblrtu'); };
  const gate = (a, b, v, white = false, cross = false) => {
    const col = white ? [215, 224, 216] : [64, 74, 68];
    box(a, b, v - .04, v + .04, .2, .55, col, L.METAL);
    for (const y of [.55, 1.1, 1.7, 2.35]) box(a, b, v - .045, v + .045, y, y + .045, col, L.METAL);
    for (let u = a; u < b; u += .14) box(u, u + .025, v - .025, v + .025, .3, 2.4, col, L.METAL);
    if (!white) for (let u = a; u < b; u += .28) { mat(L.METAL, col); m.cyl(H.X(u, v), 2.4, H.Z(u, v), .04, 2.55, 0, 4, false); }
    box((a + b) / 2 - .025, (a + b) / 2 + .025, v - .05, v + .05, .2, 2.4, col, L.METAL);
    if (cross) {
      mat(L.METAL, col);
      for (const s of [-1, 1]) {
        const mid = (a + b) / 2, end = s < 0 ? a + .12 : b - .12;
        H.q([mid, 1.1, v + .06], [end, 2.35, v + .06], [end, 2.53, v + .06], [mid, 1.28, v + .06]);
      }
    }
    solid(H, a, b, v - .10, v + .10);
  };
  const window = (a, b, base, v, ly = L.WINF) => {
    mat(ly, WHITE, F.SHINY); H.front(a, b, base + .65, base + 2.7, v + .025, 0, 0, 1, 1);
    box(a - .08, b + .08, v - .04, v + .10, base + .55, base + .66, WHITE, L.CEMENT);
    for (const u of [a - .06, b]) box(u, u + .06, v, v + .08, base + .6, base + 2.8);
    if (ly === L.BANKGLASS) {
      for (let u = a; u <= b; u += (b - a) / 4) box(u, u + .05, v + .03, v + .10, base + .65, base + 2.7);
      for (const y of [base + 1.3, base + 2.1]) box(a, b, v + .03, v + .10, y, y + .05);
    }
  };
  const rail = (a, b, y, v) => {
    for (const h of [.3, .65, 1]) box(a, b, v - .02, v + .02, y + h, y + h + .035, DARK, L.METAL);
    for (let u = a; u <= b; u += .22) box(u, u + .025, v - .02, v + .02, y, y + 1.04, DARK, L.METAL);
  };
  const widths = [[-39, -32.5, 11.0], [-32.5, -26, 11.8], [-26, -19.5, 14.0], [-19.5, -12.5, 14.4], [-12.5, -5.65, 14.2]];
  for (const [a, b, h] of widths) {
    const corner = b === -5.65, gray = a === -26;
    box(a, b, -17.8, -4.8, 0, h, gray ? GRAY : WHITE);
    solid(H, a, b, -17.8, -4.8);
    for (let base = 0; base < h - 2; base += 3.45) {
      window(a + .55, b - .55, base, -4.8, corner ? L.BANKGLASS : L.WINF);
      // White horizontal facade grooves and the grey framed projecting bay.
      for (const y of [base + 2.9, base + 3.02, base + 3.14]) box(a + .15, b - .15, -4.82, -4.73, y, y + .04, gray ? [126, 138, 134] : [195, 202, 193], L.CEMENT);
      if (!corner && base > 0 && a !== -19.5) {
        box(a + .14, b - .14, -4.85, -3.8, base, base + .16, gray ? GRAY : WHITE, L.CONCRETE);
        rail(a + .2, b - .2, base + .16, -3.85);
      }
    }
    box(a - .08, b + .08, -18, -4.5, h, h + .26, WHITE, L.CEMENT);
    if (!corner) box(a + .1, b - .1, -4.9, -4.65, h + .25, h + .75, WHITE);
    if (gray) {
      box(a + .4, a + .72, -4.75, -4.35, 3.6, 13.8, [111, 127, 125], L.STONE);
      box(b - .72, b - .4, -4.75, -4.35, 3.6, 13.8, [111, 127, 125], L.STONE);
    }
  }
  // Corner house: two visible sides, bowed balconies and paired columns.
  for (const base of [3.45, 6.9, 10.35]) {
    const center = -9.075, radius = 3.17, n = 28;
    for (let i = 0; i < n; i++) {
      const t = i * Math.PI / n, t1 = (i + 1) * Math.PI / n;
      const p = [center + Math.cos(t) * radius, -4.75 + Math.sin(t) * 1.5], q = [center + Math.cos(t1) * radius, -4.75 + Math.sin(t1) * 1.5];
      mat(L.CONCRETE, WHITE);
      H.q([p[0], base, p[1]], [q[0], base, q[1]], [q[0], base + .18, q[1]], [p[0], base + .18, p[1]]);
      H.q([center, base + .18, -4.8], [p[0], base + .18, p[1]], [q[0], base + .18, q[1]], [center, base + .18, -4.8]);
      H.q([center, base, -4.8], [q[0], base, q[1]], [p[0], base, p[1]], [center, base, -4.8]);
      mat(L.METAL, [106, 107, 79]);
      m.tube([[H.X(...p), base + 1.18, H.Z(...p)], [H.X(...q), base + 1.18, H.Z(...q)]], .028, 5);
      m.tube([[H.X(...p), base + .55, H.Z(...p)], [H.X(...q), base + .55, H.Z(...q)]], .022, 5);
      m.cyl(H.X(...p), base + .18, H.Z(...p), .014, base + 1.18, .014, 5, false);
    }
    for (const u of [-11.5, -6.65]) {
      mat(L.STONE, WHITE); m.cyl(H.X(u, -4.1), base + .18, H.Z(u, -4.1), .12, base + 3.25, .12, 10, true);
      H.box(u - .19, u + .19, base + 3.0, base + 3.22, -4.28, -3.92);
    }
    mat(L.WINF, WHITE, F.SHINY); H.right(-5.62, base + .65, base + 2.75, -14.5, -6.2, 0, 0, 3, 1);
    box(-5.8, -5.5, -17.9, -4.8, base, base + .16, WHITE, L.CEMENT);
  }
  // Front yards, contrasting gates, perforated white panels and tiled lintels.
  mat(L.PAVE, [195, 186, 162], F.WET); H.top(-39, -5.65, .12, -4.8, 2.25, 0, 0, 22, 5);
  for (const [a, b] of [[-39, -32.5], [-32.5, -26], [-26, -19.5], [-19.5, -12.5]]) {
    const white = a === -19.5, gateEnd = white ? a + 4.3 : b - .55;
    for (const u of [a, gateEnd]) box(u, u + .45, -.3, .25, 0, 2.95, white ? WHITE : [164, 168, 148], white ? L.STONE : L.CEMENT);
    gate(a + .5, gateEnd, .02, white || a === -26, white);
    box(a, b, -.4, .35, 2.8, 3.1, white ? WHITE : [127, 139, 126], white ? L.STONE : L.TILE);
    if (white) {
      mat(L.BREEZE, WHITE); H.front(gateEnd + .45, b, .2, 2.8, .04, 0, 0, 1, 2);
      solid(H, gateEnd, b, -.15, .15);
    }
    if (a < -19.5) {
      mat(L.TILE, [108, 121, 114]); H.q([a - .08, 3.1, .6], [b + .08, 3.1, .6], [b + .08, 3.75, -.2], [a - .08, 3.75, -.2], 0, 0, 4, 1);
    }
  }
  // Narrow white side wall separating the clinic frontage and the corner yard.
  box(-14.1, -12.5, -.3, .12, .1, 2.6);
  mat(L.BREEZE, WHITE); H.front(-14, -12.55, .35, 2.4, .14, 0, 0, 1, 2);
  gate(-12.5, -5.65, .02, false);
  box(-5.8, -5.62, -17.8, .1, .15, .65, [120, 128, 105], L.STONE);
  for (let v = -17.7; v < .1; v += .2) box(-5.8, -5.76, v, v + .025, .65, 2, [99, 104, 76], L.METAL);
  solid(H, -5.85, -5.55, -17.8, .1); solid(H, -14.1, -12.5, -.15, .2);
  for (const v of [-17.6, -8, 0]) box(-6, -5.5, v - .2, v + .2, 0, 2.5, WHITE, L.STONE);
  // White stone benches, wall lanterns and low green planters in the photos.
  for (const u of [-25, -22.8, -8.4]) {
    box(u - .8, u + .8, .65, 1.2, .42, .55, [211, 215, 196], L.STONE);
    box(u - .8, u + .8, .65, .75, .55, 1.05, [211, 215, 196], L.STONE);
    for (const du of [-.6, .6]) box(u + du - .09, u + du + .09, .7, 1.1, .1, .43, [195, 202, 188], L.STONE);
    solid(H, u - .8, u + .8, .65, 1.2);
  }
  for (let u = -14; u < -5.8; u += .8) {
    mat(L.HEDGE, [104, 146, 89]); m.ball(H.X(u, -.45), .47, H.Z(u, -.45), .43, 9, 6, .7);
  }
  for (const u of [-19.3, -12.4, -5.8]) {
    box(u - .10, u + .10, .05, .25, 2.2, 2.55, DARK, L.METAL);
    lamp(H.X(u, .25), 2.4, H.Z(u, .25), 5, [1, .87, .64]);
  }
  return m;
}
