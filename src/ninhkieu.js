// Ninh Kieu memorial: user street photograph and Can Tho Tourism's published
// 7.2 m bronze figure / 3.6 m pedestal. Layout and sculpted details are estimates.
import { MB, Frame, F, G } from './mesh.js';
import { L } from './layers.js';

// Keep the north-facing direction, but align the entire monument, stairs and
// forecourt with Hai Ba Trung rather than clipping a skewed block to the road.
const AXIS_LEN = Math.hypot(36.5, 70.1);
export const MEMORIAL = { x: 77 + 70.1 / AXIS_LEN * 6.2, z: -57 + 36.5 / AXIS_LEN * 6.2,
  fx: 36.5 / AXIS_LEN, fz: -70.1 / AXIS_LEN, deck: 1.35 };
const COURT_W = 14.7;
// Last mapped Thu Khoa Huan segment, with 3.3 m carriageway half-width and
// 1.9 m sidewalk. End the court at the park-side outer edge of that sidewalk.
const ROAD = { a: [-6, -116.5], b: [74.75, -88.1], setback: 5.2 };
const ROAD_LEN = Math.hypot(ROAD.b[0] - ROAD.a[0], ROAD.b[1] - ROAD.a[1]);
const ROAD_NX = -(ROAD.b[1] - ROAD.a[1]) / ROAD_LEN, ROAD_NZ = (ROAD.b[0] - ROAD.a[0]) / ROAD_LEN;
// Hai Ba Trung runs beside the memorial. Clip the park to its outer sidewalk
// edge too; extending only to Thu Khoa Huan created a wedge across this street.
const HBT_A = [74.75, -88.1], HBT_B = [38.25, -18], HBT_L = Math.hypot(HBT_B[0] - HBT_A[0], HBT_B[1] - HBT_A[1]);
const HBT_NX = (HBT_B[1] - HBT_A[1]) / HBT_L, HBT_NZ = -(HBT_B[0] - HBT_A[0]) / HBT_L;
export const memorialStreetDistance = (x, z) => (x - HBT_A[0]) * HBT_NX + (z - HBT_A[1]) * HBT_NZ - 7.5;
const streetLocal = (u, v) => memorialStreetDistance(MEMORIAL.x + MEMORIAL.fz * u + MEMORIAL.fx * v, MEMORIAL.z - MEMORIAL.fx * u + MEMORIAL.fz * v);
export function memorialCourtEnd(u) {
  const { x, z, fx, fz } = MEMORIAL;
  return (ROAD.setback - ROAD_NX * (x - ROAD.b[0] + fz * u) - ROAD_NZ * (z - ROAD.b[1] - fx * u)) / (ROAD_NX * fx + ROAD_NZ * fz);
}
const COURT_CORNERS = [[-COURT_W, -9.3], [COURT_W, -9.3], [COURT_W, memorialCourtEnd(COURT_W)], [-COURT_W, memorialCourtEnd(-COURT_W)]]
  .map(([u, v]) => [MEMORIAL.x + MEMORIAL.fz * u + MEMORIAL.fx * v, MEMORIAL.z - MEMORIAL.fx * u + MEMORIAL.fz * v]);
export const MEMORIAL_BOUNDS = [Math.min(...COURT_CORNERS.map(p => p[0])) - 1, Math.min(...COURT_CORNERS.map(p => p[1])) - 1,
  Math.max(...COURT_CORNERS.map(p => p[0])) + 1, Math.max(...COURT_CORNERS.map(p => p[1])) + 1];
const nearMemorial = (x, z) => x > MEMORIAL_BOUNDS[0] && z > MEMORIAL_BOUNDS[1] && x < MEMORIAL_BOUNDS[2] && z < MEMORIAL_BOUNDS[3];
const local = (x, z) => {
  const { x: a, z: b, fx, fz } = MEMORIAL;
  return [(x - a) * fz - (z - b) * fx, (x - a) * fx + (z - b) * fz];
};
export function memorialClear(x, z) {
  if (!nearMemorial(x, z)) return false;
  const [u, v] = local(x, z);
  return Math.abs(u) < COURT_W + .5 && v > -9.8 && v < memorialCourtEnd(u) + .35 && memorialStreetDistance(x, z) > -.1;
}
export function memorialPaving(x, z) {
  const [u, v] = local(x, z);
  return Math.max(Math.abs(u) - COURT_W, -9.3 - v, v - memorialCourtEnd(u), -memorialStreetDistance(x, z));
}
// Quiet ground: nobody fights here and no vehicle comes in. Negative = metres inside, positive = outside.
export function memorialQuiet(x, z, pad = 0) {
  const B = MEMORIAL_BOUNDS;
  if (x < B[0] - pad || z < B[1] - pad || x > B[2] + pad || z > B[3] + pad) return 99;
  return memorialPaving(x, z);
}
export function memorialAccess(x, z, y = 0, pad = 0) {
  if (!nearMemorial(x, z)) return null;
  if (memorialStreetDistance(x, z) < pad) return null;
  const [u, v] = local(x, z);
  if (Math.abs(u) < 9 - pad && v >= 7 && v < 11.1) {
    const h = .15 + Math.max(0, Math.min(1, (11 - v) / 4)) * 1.2;
    return { floor: h, blocked: y < h - .32 };
  }
  if (Math.abs(u) < 12.3 + pad && v > -8.3 - pad && v < 7 + pad)
    return { floor: MEMORIAL.deck, blocked: y < MEMORIAL.deck - .32 };
  if (Math.abs(u) < COURT_W - pad && v >= 11 && v <= memorialCourtEnd(u))
    return { floor: .18, blocked: false };
  return null;
}

// Clip architectural faces, including the raised platform, to the street line.
// Interpolate UVs and ambient occlusion so the cut does not distort materials.
class ParkFrame extends Frame {
  q(p, q, r, s, a = 0, b = 0, c = 1, d = 1, ao0 = this.m.ao, ao1 = ao0) {
    const input = [p, q, r, s].map((v, i) => [...v, i === 0 || i === 3 ? a : c, i < 2 ? b : d, i < 2 ? ao0 : ao1]);
    if (input.every(p => streetLocal(p[0], p[2]) >= 0)) return super.q(p, q, r, s, a, b, c, d, ao0, ao1);
    const out = [];
    for (let i = 0; i < input.length; i++) {
      const p = input[i], q = input[(i + 1) % input.length], dp = streetLocal(p[0], p[2]), dq = streetLocal(q[0], q[2]);
      if (dp >= 0) out.push(p);
      if ((dp >= 0) !== (dq >= 0)) { const t = dp / (dp - dq); out.push(p.map((v, i) => v + (q[i] - v) * t)); }
    }
    if (out.length < 3) return;
    const A = [this.X(p[0], p[2]), p[1], this.Z(p[0], p[2])], B = [this.X(q[0], q[2]), q[1], this.Z(q[0], q[2])], C = [this.X(r[0], r[2]), r[1], this.Z(r[0], r[2])];
    const u = B.map((v, i) => v - A[i]), v = C.map((v, i) => v - A[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], len = Math.hypot(...n);
    if (len < 1e-8) return;
    const I = out.map(p => this.m.v(this.X(p[0], p[2]), p[1] + this.y, this.Z(p[0], p[2]), ...n.map(v => v / len), p[3], p[4], p[5]));
    for (let i = 1; i < I.length - 1; i++) this.m.tri(I[0], I[i], I[i + 1]);
  }
}

// Smooth ellipsoid with correct transformed normals, used for sculpted bronze
// anatomy and topiary. All geometry is built here, with no downloaded model.
function ellipsoid(H, u, y, v, a, b, c, seg = 20, rings = 12) {
  const m = H.m, rows = [];
  for (let j = 0; j <= rings; j++) {
    const t = -Math.PI / 2 + j / rings * Math.PI, ct = Math.cos(t), st = Math.sin(t), row = [];
    for (let i = 0; i <= seg; i++) {
      const q = i / seg * Math.PI * 2, nx = Math.cos(q) * ct, nz = Math.sin(q) * ct;
      const dx = nx / a, dy = st / b, dz = nz / c, l = Math.hypot(dx, dy, dz);
      row.push(m.v(H.X(u + nx * a, v + nz * c), y + st * b, H.Z(u + nx * a, v + nz * c),
        (H.rx * dx + H.fx * dz) / l, dy / l, (H.rz * dx + H.fz * dz) / l, i / seg, j / rings));
    }
    if (j) for (let i = 0; i < seg; i++) {
      m.tri(rows[j - 1][i], rows[j - 1][i + 1], row[i + 1]);
      m.tri(rows[j - 1][i], row[i + 1], row[i]);
    }
    rows.push(row);
  }
}
function tube(H, p, radius, seg = 12) {
  H.m.tube(p.map(([u, y, v]) => [H.X(u, v), y, H.Z(u, v)]), radius, seg);
}
function bronzeFigure(H, base) {
  const m = H.m, gold = [189, 148, 75], dark = [135, 98, 44];
  const E = (u, y, v, a, b, c, seg, rings) => ellipsoid(H, u, base + y, v, a, b, c, seg, rings);
  const T = (p, r) => tube(H, p.map(([u, y, v]) => [u, base + y, v]), r);
  m.g = G.SOLID; m.mat(L.BRONZE, gold);
  // Shoes and separate trouser legs, with a relaxed, upright stance.
  for (const s of [-1, 1]) {
    E(s * .35, .15, .12, .26, .15, .49);
    T([[s * .35, .28, 0], [s * .36, 1.55, -.06], [s * .32, 2.95, -.02]], t => .23 + .07 * t);
  }
  // Tailored tunic: elliptical rings preserve its flat hem and broad shoulders.
  const rings = [[2.65, .74, .38], [2.8, .76, .4], [3.35, .65, .36], [4.2, .71, .4], [4.85, .85, .38], [5.12, .72, .32], [5.32, .32, .25]];
  let prev;
  for (const [y, w, d] of rings) {
    const row = [];
    for (let i = 0; i <= 28; i++) {
      const a = i / 28 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      row.push(m.v(H.X(c * w, s * d), base + y, H.Z(c * w, s * d), H.rx * c + H.fx * s, .02, H.rz * c + H.fz * s, i / 28, y / 3));
    }
    if (prev) for (let i = 0; i < 28; i++) { m.tri(prev[i], prev[i + 1], row[i + 1]); m.tri(prev[i], row[i + 1], row[i]); }
    prev = row;
  }
  E(0, 5.4, 0, .25, .27, .24);
  E(0, 5.98, .03, .4, .59, .38, 28, 18);
  // Brow, nose, cheeks, ears, moustache and the short pointed beard.
  E(0, 6.03, .414, .10, .17, .145);
  for (const s of [-1, 1]) {
    E(s * .39, 5.96, .01, .075, .16, .11);
    E(s * .20, 5.92, .34, .16, .16, .08);
    E(s * .17, 6.15, .35, .17, .045, .07);
  }
  m.mat(L.BRONZE, dark);
  for (const s of [-1, 1]) E(s * .16, 6.09, .382, .065, .027, .022, 12, 6);
  E(0, 5.84, .407, .18, .045, .035);
  m.mat(L.BRONZE, [177, 135, 69]);
  E(0, 5.68, .30, .15, .17, .10);
  // Right arm raised in greeting; the left hand rests at the tunic front.
  m.mat(L.BRONZE, gold);
  T([[-.73, 4.91, 0], [-1.22, 5.28, .04], [-1.49, 5.86, .12]], t => .30 - .08 * t);
  T([[-1.49, 5.86, .12], [-1.40, 6.40, .19], [-1.28, 6.7, .23]], t => .21 - .07 * t);
  E(-1.27, 6.81, .23, .17, .24, .10);
  for (let i = 0; i < 4; i++) {
    const u = -1.40 + i * .085;
    T([[u, 6.92, .23], [u + .06, 7.15 - Math.abs(i - 1.5) * .045, .24]], .037);
  }
  T([[-1.12, 6.74, .24], [-.99, 6.91, .23]], .05);
  T([[.75, 4.94, 0], [1.02, 4.12, .03], [.65, 3.64, .37]], t => .29 - .13 * t);
  E(.56, 3.61, .42, .14, .25, .095);
  // Small relief details in the same metal, not painted clothing.
  m.mat(L.BRONZE, [153, 112, 51]);
  for (let y = 3.3; y < 5.05; y += .32) E(0, y, .407, .035, .035, .023, 8, 5);
  H.front(.25, .62, base + 4.22, base + 4.27, .405);
  H.q([-.32, base + 5.26, .28], [0, base + 4.95, .44], [-.10, base + 4.80, .425], [-.42, base + 5.13, .32]);
  H.q([.32, base + 5.26, .28], [.42, base + 5.13, .32], [.10, base + 4.80, .425], [0, base + 4.95, .44]);
}

export function memorialMesh({ solid, lamp }) {
  const { x, z, fx, fz, deck } = MEMORIAL, m = new MB(x, z, 500, 22000), H = new ParkFrame(m, x, z, fx, fz);
  m.g = G.SOLID; m.mat(L.MEMSTONE, [244, 239, 229], F.WET);
  H.box(-COURT_W, COURT_W, -.04, .18, -9.3, 11);
  const endL = memorialCourtEnd(-COURT_W), endR = memorialCourtEnd(COURT_W);
  // The diagonal end follows the real street edge; it stops before the road.
  H.q([-COURT_W, .18, endL], [COURT_W, .18, endR], [COURT_W, .18, 11], [-COURT_W, .18, 11], 0, 0, COURT_W, (endL + endR - 22) / 4);
  H.q([-COURT_W, -.04, endL], [COURT_W, -.04, endR], [COURT_W, .18, endR], [-COURT_W, .18, endL]);
  H.left(-COURT_W, -.04, .18, 11, endL);
  H.right(COURT_W, -.04, .18, 11, endR);
  m.mat(L.STONE, [170, 125, 108], F.WET);
  H.box(-12.3, 12.3, .15, deck, -8.3, 7);
  m.mat(L.MEMSTONE, [239, 228, 215], F.WET);
  H.top(-12, 12, deck + .012, -8, 7, 0, 0, 12, 7.5);
  // Broad stair, pale nosings and the central red-granite strip in the photo.
  for (let i = 0; i < 10; i++) {
    const v = 10.6 - i * .4, y = .15 + (i + 1) * .12;
    m.mat(L.STONE, [196, 184, 162], F.WET); H.box(-9, 9, .15, y, v, v + .4);
    m.mat(L.STONE, [164, 125, 113], F.WET); H.top(-.65, .65, y + .005, v, v + .4);
    m.mat(L.STONE, [220, 208, 183], F.WET); H.box(-9, 9, y - .025, y + .008, v + .35, v + .4);
  }
  m.mat(L.STONE, [154, 114, 103], F.WET);
  H.q([-.65, .187, memorialCourtEnd(-.65)], [.65, .187, memorialCourtEnd(.65)], [.65, .187, 11], [-.65, .187, 11], 0, 0, 1, (memorialCourtEnd(0) - 11) / 2);
  for (const s of [-1, 1]) {
    const a = s < 0 ? -12.3 : 9.25, b = s < 0 ? -9.25 : 12.3;
    if (streetLocal((a + b) / 2, 9) < 2) continue;
    m.mat(L.BRICK, [159, 107, 88], F.WET); H.box(a, b, .15, .65, 7, 10.9);
    m.mat(L.STONE, [180, 143, 126], F.WET); H.box(a - .08, b + .08, .65, .73, 7, 10.9);
    solid(H, a, b, 7, 10.9);
  }
  // Red-brown granite pedestal, 3.6 metres above the raised platform.
  m.mat(L.STONE, [163, 123, 108], F.WET);
  H.box(-2.05, 2.05, deck, deck + .24, -2, 2);
  H.box(-1.65, 1.65, deck + .24, deck + 3.4, -1.55, 1.55);
  H.box(-1.8, 1.8, deck + 3.4, deck + 3.6, -1.7, 1.7);
  solid(H, -2.05, 2.05, -2, 2);
  m.mat(L.MEMORIAL, [255, 255, 255], F.SIGN, 25);
  H.front(-1.5, 1.5, deck + .3, deck + 3.25, 1.562);
  bronzeFigure(H, deck + 3.6);
  // Bronze incense burner standing in front of the pedestal.
  m.mat(L.BRONZE, [180, 133, 54]);
  for (const u of [-.42, .42]) H.box(u - .10, u + .10, deck, deck + .35, 2.7, 3.1);
  m.cyl(H.X(0, 2.9), deck + .3, H.Z(0, 2.9), .35, deck + .85, .62, 16, true);
  for (const s of [-1, 1]) tube(H, [[s * .55, deck + .65, 2.9], [s * .78, deck + 1.0, 2.9], [s * .68, deck + 1.12, 2.9]], .065);
  // Open metal lotus ornament behind the pedestal, with silver outlines and
  // restrained pink petals as in the supplied street photograph.
  for (const s of [-1, 1]) for (const [u0, h, r] of [[3.3, 4.7, 1.25], [5.7, 2.5, 1.1], [2.5, 2.2, .85]]) {
    const u = s * u0, y = deck + h, v = -2.3;
    m.mat(L.METAL, [181, 188, 174], F.SHINY);
    tube(H, [[s * 2.3, deck + .1, v], [s * (u0 - .8), deck + h * .45, v], [u, y, v]], .035, 7);
    for (let j = 0; j < 5; j++) {
      const a = Math.PI * (.12 + j * .19), dx = Math.cos(a) * r, dy = Math.sin(a) * r;
      const p = [[u, y, v], [u + dx * .45 - dy * .26, y + dy * .45 + dx * .26, v],
        [u + dx, y + dy, v], [u + dx * .45 + dy * .26, y + dy * .45 - dx * .26, v], [u, y, v]];
      m.mat(L.METAL, j & 1 ? [192, 122, 145] : [197, 203, 188], F.SHINY);
      tube(H, p, .025, 6);
      tube(H, [[u, y, v], [u + dx, y + dy, v]], .012, 5);
    }
  }
  // Symmetrical tall conifers behind the statue.
  for (const u of [-10, -7.5, -5, -2.5, 0, 2.5, 5, 7.5, 10]) {
    if (streetLocal(u, -6.2) < 1.2) continue;
    m.mat(L.BARK, [107, 100, 74]);
    m.cyl(H.X(u, -6.2), deck, H.Z(u, -6.2), .16, deck + 8.2, .05, 8, true);
    m.mat(L.HEDGE, [145, 166, 126]);
    for (let j = 0; j < 10; j++) {
      const y = deck + 1.6 + j * .79, r = .92 - j * .075;
      ellipsoid(H, u, y + .35, -6.2, r * .65, .85, r * .65, 8, 5);
      for (let k = 0; k < 5; k++) {
        const a = k * Math.PI * 2 / 5 + j * .4;
        ellipsoid(H, u + Math.cos(a) * r * .65, y, -6.2 + Math.sin(a) * r * .65,
          Math.max(.13, r * .4), .55, Math.max(.13, r * .4), 7, 5);
      }
    }
    solid(H, u - .23, u + .23, -6.43, -5.97);
  }
  for (const s of [-1, 1]) for (const v of [-4.5, 0, 4.5, 9.5]) {
    const u = s * 11.1, y0 = v > 7 ? .15 : deck;
    if (streetLocal(u, v) < .6) continue;
    m.mat(L.METAL, [46, 67, 59]);
    m.cyl(H.X(u, v), y0, H.Z(u, v), .16, y0 + .45, .10, 10, true);
    m.cyl(H.X(u, v), y0 + .45, H.Z(u, v), .065, y0 + 4.3, .045, 10, true);
    for (const [du, dv, h] of [[0, 0, 4.65], [-.45, 0, 4.3], [.45, 0, 4.3], [0, -.45, 4.3], [0, .45, 4.3]]) {
      m.mat(L.METAL, [46, 67, 59]); tube(H, [[u, y0 + 3.85, v], [u + du, y0 + h - .2, v + dv]], .035);
      m.mat(L.WHITE, [242, 238, 216], F.SIGN, 160);
      ellipsoid(H, u + du, y0 + h, v + dv, .23, .27, .23, 12, 8);
    }
    lamp(H.X(u, v), y0 + 4.4, H.Z(u, v), 9, [1, .86, .62]);
    m.mat(L.WHITE, [184, 35, 31]);
    H.front(u - .33, u + .33, y0 + 1.4, y0 + 3.6, v + .14);
    H.back(u - .33, u + .33, y0 + 1.4, y0 + 3.6, v + .14);
    m.mat(L.WHITE, [239, 196, 48]);
    for (const depth of [v + .145, v + .135]) for (let i = 0; i < 10; i++) {
      const P = j => { const a = j / 10 * Math.PI * 2 + Math.PI / 2, r = j % 2 ? .09 : .22; return [u + Math.cos(a) * r, y0 + 2.85 + Math.sin(a) * r, depth]; };
      const a = P(i), b = P((i + 1) % 10), c = [u, y0 + 2.85, depth];
      depth > v + .14 ? H.q(c, a, b, b) : H.q(c, b, a, a);
    }
    solid(H, u - .19, u + .19, v - .19, v + .19);
  }
  // Large terracotta pots, round clipped shrubs and side flower beds.
  for (const s of [-1, 1]) for (const v of [-4, 3.8, 11.8]) {
    const u = s * (v > 10 ? 10.6 : 9.4), y = v > 10 ? .15 : deck;
    if (streetLocal(u, v) < 1.2) continue;
    m.mat(L.CERAMIC, [144, 65, 46]);
    m.cyl(H.X(u, v), y, H.Z(u, v), .53, y + .68, .85, 16, true);
    m.mat(L.HEDGE, [180, 198, 137]); ellipsoid(H, u, y + 1.3, v, 1.1, .85, 1.1);
    solid(H, u - .72, u + .72, v - .72, v + .72);
  }
  // Low stone posts mark the edge that vehicles may not cross; people walk between them.
  const post = (u, v) => {
    if (streetLocal(u, v) < .3) return;
    m.mat(L.STONE, [186, 160, 146], F.WET);
    m.cyl(H.X(u, v), .15, H.Z(u, v), .15, .78, .12, 12, true);
    ellipsoid(H, u, .84, v, .15, .13, .15, 12, 8);
    solid(H, u - .13, u + .13, v - .13, v + .13);
  };
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
    const u = s * (1.3 + i * 1.8);
    post(u, memorialCourtEnd(u) - .45);
  }
  for (const s of [-1, 1]) {
    const end = memorialCourtEnd(s * COURT_W);
    for (let v = 12; v < end - 1.4; v += 1.9) post(s * (COURT_W - .4), v);
  }
  lamp(H.X(0, 6), 4, H.Z(0, 6), 17, [1, .82, .47]);
  return m;
}
