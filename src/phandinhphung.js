// User-supplied street photos, November 2025. Geometry is photo-estimated;
// the photos themselves are not shipped as textures. Keep the mapped footprints.
import { L } from './layers.js';
import { F, G, Frame } from './mesh.js';

const FX = Math.sin(4.58), FZ = Math.cos(4.58), X = -154.3, Z = 353.2;
// North to south, starting at the Hai Thuong Lan Ong corner. Blank units have
// no board or shop stock; all units share the apartment floors and stairwell.
export const PDP_UNITS = [
  { name: 'Cháo gà Tuyết Vân', sign: 3, width: 5.2, kind: 'food' },
  { name: null, sign: null, width: 4, kind: 'blank' },
  { name: 'Trường An', sign: 0, width: 5.2, kind: 'tools' },
  { name: 'Bích Hằng', sign: 1, width: 4.8, kind: 'copy' },
  { name: 'Mạnh Phát', sign: 2, width: 5.2, kind: 'tools' },
  { name: null, sign: null, width: 4.5, kind: 'blank' },
  { name: 'Quốc Trung', sign: 4, width: 6.5, kind: 'tools' },
  { name: null, sign: null, width: 4.2, kind: 'blank' }
];
const U0 = -8.8, U1 = U0 + PDP_UNITS.reduce((s, u) => s + u.width, 0), FLOOR = 3.75;
const STAIR_A = U0 + PDP_UNITS.slice(0, 3).reduce((s, u) => s + u.width, 0) + .15;
const LANE = 1.2, GAP = .16, STAIR_M = STAIR_A + LANE, STAIR_C = STAIR_M + GAP, STAIR_B = STAIR_C + LANE;
const RUN = 3.2, LANDING = 4.5, RISE = 3.6, MID = RISE / 2;
const PARTITION = -6, BACK = -11.4, GALLERY = -13.1, SIDE = 1.5, REAR_STAIR = GALLERY;
export const PDP_LAYOUT = { X, Z, FX, FZ, U0, U1, FLOOR, RISE, STAIR_A, STAIR_M, STAIR_C, STAIR_B, RUN, LANDING, PARTITION, BACK, GALLERY, SIDE, REAR_STAIR };
let end = U0;
export const PDP_ROOMS = PDP_UNITS.map((unit, i) => {
  const start = end; end += unit.width;
  const a = i === 3 ? STAIR_B + .14 : start + .14, b = end - .14;
  return { a, b, rearA: i === 3 ? STAIR_A + .14 : a, door: (a + b) / 2, number: i + 1 };
});
// Furniture in both rooms shares exact draw/collision bounds. Keep the centre
// door route clear; the smaller Bich Hang studio uses wall-mounted furniture.
const roomFurniture = r => {
  const { a, b, rearA } = r, wide = b - a > 3, bed = 1.6;
  const boxes = [
    [b - bed - .12, b - .12, -10.6, -8.55, 0, .32, L.WHITE, [74, 91, 101]],
    [b - bed - .10, b - .14, -10.57, -8.58, .32, .56, L.WHITE, [221, 229, 227]],
    [b - bed + .02, b - .27, -10.44, -10.05, .56, .69, L.WHITE, [245, 242, 231]],
    [a + .10, Math.min(a + (wide ? 1.65 : .57), r.door - .4), -5.8, -5.15, 0, .88, L.WHITE, [211, 218, 213]],
    [a + .08, Math.min(a + (wide ? 1.67 : .59), r.door - .38), -5.82, -5.12, .88, .95, L.WHITE, [238, 238, 230]],
    [a + .1, Math.min(a + (wide ? 1.5 : .58), r.door - .4), -5.88, -5.58, 1.55, 2.25, L.WHITE, [204, 214, 209]]
  ];
  if (wide) boxes.push(
    [a + .12, a + .92, -4.4, -2.25, 0, .43, L.WHITE, [109, 136, 137]],
    [a + .12, a + .32, -4.4, -2.25, .43, .96, L.WHITE, [109, 136, 137]],
    [a + 1.02, Math.min(a + 1.7, r.door - .4), -3.95, -2.85, 0, .40, L.WOOD, [178, 151, 119]],
    [b - .72, b - .12, -2.35, -1.48, 0, 1.8, L.METAL, [198, 208, 205]],
    [b - .48, b - .12, -4.45, -3.05, 0, .48, L.WHITE, [206, 211, 204]],
    [rearA + .12, rearA + .72, -9.55, -8.3, 0, 2.45, L.WHITE, [193, 206, 201]]
  );
  boxes.push([rearA + .12, rearA + 1.52, -7.35, -6.7, .73, .81, L.WOOD, [180, 157, 126]],
    [rearA + .52, rearA + 1.05, -8.05, -7.55, 0, .92, L.WHITE, [40, 49, 64]]);
  if (!wide) boxes.push([b - .59, b - .12, -2.35, -1.5, 0, 1.8, L.METAL, [198, 208, 205]]);
  return boxes;
};
const PDP_FURNITURE = PDP_ROOMS.map(roomFurniture);
const local = (x, z) => [(x - X) * FZ - (z - Z) * FX, (x - X) * FX + (z - Z) * FZ];
const inRow = (x, z) => x > -175 && x < -125 && z > 335 && z < 395;
export function pdpEntranceClear(x, z) {
  if (!inRow(x, z)) return false;
  const [u, v] = local(x, z);
  // No generated trees, stalls or parked vehicles through the added rooms or
  // the rear stair. Ground-floor shop stock is modelled separately below.
  return u > U0 - .3 && u < U1 + SIDE + .3 && v < -.1 && v > GALLERY - LANDING - .4 ||
    u > STAIR_A - .8 && u < STAIR_B + .8 && v > -LANDING - .2 && v < 4;
}
function stairAccess(u, v, y, pad, base, offset) {
  const q = v - offset;
  if (u <= STAIR_A - .12 || u >= STAIR_B + .12 || q <= -LANDING - .12 || q >= .3) return null;
  const onLanding = q < -RUN;
  const h = onLanding ? MID : u < STAIR_M ? Math.min(1, Math.max(0, -q / RUN)) * MID : MID + Math.min(1, Math.max(0, (q + RUN) / RUN)) * MID;
  const floor = base + h;
  const side = u < STAIR_A + pad || u > STAIR_B - pad || q < -LANDING + pad;
  const divider = q > -RUN - pad && u > STAIR_M - pad && u < STAIR_C + pad;
  const upperGuard = y > base + RISE - .5 && u < STAIR_M + pad && q > -.1 - pad;
  return { floor, blocked: side || divider || upperGuard || y < floor - .5 };
}
export function pdpAccess(x, z, y = 0, pad = 0) {
  if (!inRow(x, z)) return null;
  const [u, v] = local(x, z);
  // Ground -> first floor remains at the original Bich Hang entrance.
  if (y < FLOOR + RISE - .65 && (v < 0 || y < FLOOR - .65)) {
    const stair = stairAccess(u, v, y, pad, .15, 0); if (stair) return stair;
  }
  // First -> second floor is now completely behind the new rear gallery.
  const rear = stairAccess(u, v, y, pad, FLOOR, REAR_STAIR);
  if (rear && y <= FLOOR - .65) return { floor: .15, blocked: true };
  if (rear && y > FLOOR - .65) return rear;
  if (y < FLOOR - .65 || u < U0 - .2 || u > U1 + SIDE + .2 || v < GALLERY - .2 || v > 1.5) return null;
  const floor = y > FLOOR + RISE - .65 ? FLOOR + RISE : FLOOR;
  let blocked = u < U0 + pad || u > U1 + SIDE - pad || v < GALLERY + pad || v > 1.2 - pad;
  // Front shaft ends at the first floor. Its back wall and the guard are solid;
  // second-floor front slab is filled, with no continuation of this stair.
  if (floor === FLOOR && u > STAIR_A - pad && u < STAIR_B + pad && Math.abs(v + LANDING + .1) < .1 + pad) blocked = true;
  if (floor === FLOOR && u > STAIR_A - pad && u < STAIR_M + pad && Math.abs(v) < .1 + pad) blocked = true;
  for (const r of PDP_ROOMS) {
    const ra = v < PARTITION ? r.rearA : r.a;
    if (u < ra - pad - .15 || u > r.b + pad + .15) continue;
    if (v > BACK - .1 - pad && v < -1.05 + pad) {
      if (u < ra + pad || u > r.b - pad) blocked = true;
      if ([-1.15, PARTITION, BACK].some(w => Math.abs(v - w) < .10 + pad) && Math.abs(u - r.door) > .55 - pad) blocked = true;
      for (const [a, b, c, d, y0, y1] of PDP_FURNITURE[r.number - 1])
        if (u > a - pad && u < b + pad && v > c - pad && v < d + pad && y < floor + y1 && y + 1.65 > floor + y0) blocked = true;
      const ba = r.rearA + .08, bb = r.rearA + 1.66;
      if (u > ba - pad && u < bb + pad && Math.abs(v + 9.65) < .06 + pad && (u < r.rearA + .65 + pad || u > r.rearA + 1.65 - pad)) blocked = true;
      if (Math.abs(u - bb) < .06 + pad && v < -9.65 + pad && v > -11.3 - pad) blocked = true;
      if (u > ba - pad && u < ba + .62 + pad && v < -10.6 + pad && v > -11.2 - pad) blocked = true;
    }
  }
  return { floor, blocked };
}

export const PDP_SIGNS = [
  ['TRƯỜNG AN 1', 'Thiết bị xây dựng · Cơ khí · Điện máy', '#e9bc45', '#a52b27', '#253e70', '', 6],
  ['BÍCH HẰNG', 'PHOTOCOPY · IN VI TÍNH · 89A', '#eee9d2', '#254c91', '#ba352e', '', 5],
  ['MẠNH PHÁT', 'ĐIỆN CƠ · Máy bơm · Phụ tùng', '#e9c76c', '#b43c32', '#284679', '', 6],
  ['CHÁO GÀ TUYẾT VÂN', 'Cháo gà · Gỏi gà', '#ece7ce', '#ab3228', '#375e43', '', 3],
  ['QUỐC TRUNG', 'ĐIỆN CƠ · Mô tơ · Máy bơm', '#5687b5', '#b52b27', '#fff2c7', '', 6]
];

// Only fronts facing Phan Dinh Phung between its two junctions. Cross-street
// houses and the rest of this long street retain their existing architecture.
export function pdpFront(H, w, d) {
  const [u, v] = local(H.X(0, -d / 2), H.Z(0, -d / 2));
  const ru = Math.abs(H.rx * FZ - H.rz * FX) * w / 2 + Math.abs(H.fx * FZ - H.fz * FX) * d / 2;
  const rv = Math.abs(H.rx * FX + H.rz * FZ) * w / 2 + Math.abs(H.fx * FX + H.fz * FZ) * d / 2;
  return u + ru > U0 + .1 && u - ru < U1 + SIDE - .1 && v + rv > GALLERY - LANDING - .3 && v - rv < -.1;
}

function board(H, a, b, y, height, k, v = .08) {
  const m = H.m, r = k & 3;
  m.g = G.SOLID; m.mat(L.METAL, [86, 86, 78]);
  H.box(a, b, y, y + height, v - .12, v);
  m.mat(L.PDP0 + (k >> 2), [255, 255, 255], F.SIGN, 65);
  H.front(a, b, y, y + height, v + .012, .002, (3 - r) / 4 + .002, .998, (4 - r) / 4 - .002);
}

export function pdpBuilding(H, w, d, lod, lights = []) {
  // One existing mapped building owns the whole block mesh. The other old
  // simulated houses in this footprint are replaced, without duplicate fronts.
  if (H.fx < -.9 && H.x < -150 && H.z >= 351 && H.z < 356) {
    const row = new Frame(H.m, X, Z, FX, FZ);
    let u = U0;
    for (const unit of PDP_UNITS) {
      const f = new Frame(H.m, row.X(u + unit.width / 2, 0), row.Z(u + unit.width / 2, 0), FX, FZ);
      shop(f, unit.width, 10, unit.sign, lod, true, unit.kind);
      u += unit.width;
    }
    const corner = new Frame(H.m, row.X(U0 - .02, -4), row.Z(U0 - .02, -4), -row.rx, -row.rz);
    board(corner, -3.6, 3.6, 3.8, 1.65, 3);
    apartmentBlock(row, lod, lights);
  }
  return FLOOR + RISE + 3.6;
}

function shop(H, w, d, k, lod, shared, kind) {
  const m = H.m, h = shared ? 3.6 : 6, a = -w / 2, b = w / 2;
  const wall = [[201, 204, 175], [187, 201, 181], [209, 197, 157], [202, 207, 192]][k % 4];
  m.g = G.SOLID; m.mat(L.PLASTER, wall);
  H.box(a, b, -.1, h, -d, 0, 'blrt');
  H.front(a, a + .16, 0, h, .01); H.front(b - .16, b, 0, h, .01);
  H.front(a, b, 3.1, h, 0, 0, 0, w / 3, 1);
  // Low, continuous corrugated roofs, with a shallow slope and exposed eaves.
  if (!shared) {
    m.mat(L.TIN, [121, 132, 119], F.WET);
    H.q([a - .08, h, .18], [b + .08, h, .18], [b + .08, h + .65, -d], [a - .08, h + .65, -d], 0, 0, w / 2, d / 2);
  }
  m.mat(L.PLASTER, [95, 101, 89]);
  H.front(k === 1 ? a + 2.9 : a + .16, b - .16, .12, 3.12, -Math.min(d - .2, 3.6));
  m.mat(L.PAVE, [192, 186, 164]);
  H.top(a, b, .13, -Math.min(d, 3.6), .12, 0, 0, w / 2, 2);
  if (k !== null) board(H, a + .05, b - .05, 3.8, k === 0 ? 2.15 : 1.65, k, 1.4);
  // Fabric drops with the shop name, in front of a ribbed striped awning.
  const edge = 1.7, ay = 3.05;
  m.g = G.SOLID; m.mat(L.AWNING, k === 0 ? [221, 215, 183] : [142, 158, 146]);
  H.q([a, ay, edge], [b, ay, edge], [b, 3.7, .08], [a, 3.7, .08], 0, 0, w / 1.3, 1);
  H.q([b, ay - .04, edge], [a, ay - .04, edge], [a, 3.66, .08], [b, 3.66, .08], 0, 0, w / 1.3, 1);
  if (k !== null) board(H, a + .02, b - .02, 2.66, .38, k, edge);
  if (kind === 'blank') {
    m.mat(L.SHUTTER, [166, 169, 151]);
    H.front(a + .17, b - .17, .13, 3.1, -.12, 0, 0, w / 3, 1);
    return h + .65;
  }
  if (lod) return h + .65;
  m.mat(L.METAL, [97, 103, 96]);
  for (const x of [a + .1, b - .1]) {
    H.box(x - .025, x + .025, .13, ay, edge - .12, edge - .07);
    H.box(x - .025, x + .025, ay - .05, ay + .02, .1, edge);
  }
  // Dark shop recesses with shelves and visible, individually modelled stock.
  m.mat(kind === 'food' ? L.SHOP3 : L.SHOP6, [230, 221, 202], F.SIGN, 22);
  H.front(k === 1 ? a + 2.9 : a + .17, b - .17, .3, 2.75, -2.9, 0, 0, Math.max(1, w / 3), 1);
  if (kind === 'food') {
    m.g = G.DETAIL; m.mat(L.METAL, [184, 191, 187], F.SHINY);
    H.box(a + .3, a + 1.7, .13, .85, .05, .8);
    for (const x of [a + .65, a + 1.3]) {
      m.cyl(H.X(x, .4), .85, H.Z(x, .4), .23, 1.17, .23, 10, true);
      H.box(x - .28, x + .28, 1.17, 1.21, .13, .67);
    }
    m.mat(L.METAL, [128, 45, 37]);
    for (const x of [b - 1.4, b - .65]) H.box(x - .22, x + .22, .13, .48, .1, .55);
  } else {
    for (let i = 0; i < Math.max(2, Math.floor(w / .8)); i++) {
      const x = a + .42 + i * .78, v = i % 2 ? .65 : -.35;
      if (k === 1 && x < a + 2.9) continue;
      if (x > b - .3 || Math.abs(x) < .6) continue;
      m.g = G.DETAIL; m.mat(L.METAL, [66, 79, 78], F.SHINY);
      H.box(x - .28, x + .28, .13, .42, v - .24, v + .24);
      // Motors, pump housings and red/orange cases rather than food counters.
      m.mat(L.METAL, i % 2 ? [193, 71, 39] : [56, 111, 133], F.SHINY);
      m.cyl(H.X(x, v), .42, H.Z(x, v), .21, .73, .21, 8, true);
      H.box(x + .12, x + .28, .45, .64, v - .18, v + .18);
    }
    if (k === 1) {
      m.g = G.DETAIL; m.mat(L.WHITE, [208, 209, 198]);
      H.box(b - 1.05, b - .25, .13, 1.1, .15, .8);
      m.mat(L.METAL, [66, 70, 67]); H.box(b - 1.02, b - .28, .86, .92, .14, .82);
    }
  }
  m.g = G.SOLID;
  return h + .65;
}

function apartmentBlock(H, lod, lights) {
  const m = H.m, top = FLOOR + RISE + 3.05, edge = U1 + SIDE;
  m.g = G.SOLID;
  for (const base of [FLOOR, FLOOR + RISE]) {
    m.mat(L.WHITE, [222, 228, 224]);
    if (base === FLOOR) {
      H.box(U0, STAIR_A, base - .18, base, GALLERY, 1.25, 'fblrtu');
      H.box(STAIR_B, edge, base - .18, base, GALLERY, 1.25, 'fblrtu');
      H.box(STAIR_A, STAIR_B, base - .18, base, GALLERY, -LANDING - .1, 'fblrtu');
      H.box(STAIR_A, STAIR_B, base - .18, base, 0, 1.25, 'fblrtu');
    } else H.box(U0, edge, base - .18, base, GALLERY, 1.25, 'fblrtu');
    for (const r of PDP_ROOMS) {
      apartment(H, r, base, lod);
      if (!lod) for (const v of [-3.7, -8.2]) lights.push(H.X(r.door, v), base + 2.68, H.Z(r.door, v), 1, .87, .7, 3.7, 1);
    }
    // A continuous side gallery links the street balcony to the new rear hall,
    // so reaching the upstairs stair never requires entering a private flat.
    balconyRail(H, U0, edge, base, 1.25);
    balconyRail(H, U0, STAIR_A, base, GALLERY);
    balconyRail(H, STAIR_B, edge, base, GALLERY);
    for (const u of [U0, edge]) {
      m.mat(L.METAL, [78, 96, 99]);
      for (const y of [.45, 1.02]) H.box(u - .025, u + .025, base + y, base + y + .04, GALLERY, 1.25);
      for (let v = GALLERY; v < 1.25; v += 1.15) H.box(u - .025, u + .025, base, base + 1.06, v, v + .03);
    }
  }
  // The original front stair now stops at the first floor.
  stairEnclosure(H, 0, .15, FLOOR + 3.0);
  stairPair(H, .15);
  topGuard(H, FLOOR, 0);
  // The only first-to-second-floor flight is behind the enlarged apartments.
  const rear = H.sub(0, REAR_STAIR);
  stairEnclosure(H, REAR_STAIR, .15, top);
  stairPair(rear, FLOOR);
  topGuard(H, FLOOR + RISE, REAR_STAIR);
  m.mat(L.WHITE, [217, 225, 221]); H.box(STAIR_A, STAIR_B, .15, FLOOR - .18, GALLERY - .12, GALLERY, 'fblrtu');
  // Flat roof, pale facade and charcoal trims replace the old corrugated cap.
  m.mat(L.WHITE, [224, 230, 225]);
  H.box(U0 - .15, edge + .15, top, top + .2, GALLERY - .2, 1.55, 'fblrtu');
  H.box(STAIR_A - .15, STAIR_B + .15, top, top + .2, GALLERY - LANDING - .2, GALLERY, 'fblrtu');
  H.box(U0 - .15, edge + .15, top + .2, top + .58, 1.35, 1.5, 'fblrtu');
  m.mat(L.METAL, [85, 105, 105]); H.box(U0, edge, top + .2, top + .25, 1.5, 1.58);
  if (!lod) {
    lights.push(H.X((STAIR_A + STAIR_B) / 2, -3.8), 4.5, H.Z((STAIR_A + STAIR_B) / 2, -3.8), 1, .86, .67, 3.4, 1);
    lights.push(H.X((STAIR_A + STAIR_B) / 2, GALLERY - 3.8), 8.2, H.Z((STAIR_A + STAIR_B) / 2, GALLERY - 3.8), 1, .86, .67, 3.4, 1);
  }
}
function balconyRail(H, a, b, base, v) {
  const m = H.m;
  m.mat(L.METAL, [78, 96, 99]);
  for (const y of [.12, 1.02]) H.box(a, b, base + y, base + y + .04, v - .025, v + .025);
  for (let u = a; u < b; u += 1.15) {
    H.box(u, Math.min(u + .035, b), base, base + 1.06, v - .025, v + .025);
    const end = Math.min(u + 1.1, b);
    if (end > u + .08) {
      m.mat(L.BANKGLASS, [188, 211, 210], F.SHINY);
      H.front(u + .05, end, base + .18, base + .98, v);
      H.back(u + .05, end, base + .18, base + .98, v);
      m.mat(L.METAL, [78, 96, 99]);
    }
  }
}
function stairEnclosure(H, offset, lo, hi) {
  H.m.mat(L.WHITE, [218, 225, 221]);
  for (const u of [STAIR_A - .12, STAIR_B]) H.box(u, u + .12, lo, hi, offset - LANDING - .1, offset - .06, 'fblrtu');
  H.box(STAIR_A, STAIR_B, lo, hi, offset - LANDING - .2, offset - LANDING - .1, 'fblrtu');
}
function topGuard(H, base, offset) {
  H.m.mat(L.METAL, [78, 96, 99]);
  for (const y of [.45, .78, 1.06]) H.box(STAIR_A, STAIR_M, base + y, base + y + .035, offset - .04, offset);
}
function stairPair(H, base) {
  const m = H.m, steps = 12;
  for (const back of [false, true]) {
    const a = back ? STAIR_C : STAIR_A, b = back ? STAIR_B : STAIR_M;
    for (let i = 0; i < steps; i++) {
      const v0 = back ? -RUN + i * RUN / steps : -(i + 1) * RUN / steps;
      const v1 = v0 + RUN / steps, y = base + (back ? MID : 0) + (i + 1) * MID / steps;
      m.mat(L.WHITE, [188, 202, 201]); H.box(a, b, base + (back ? MID : 0) - .13, y, v0, v1, 'fblrtu');
      m.mat(L.WHITE, [227, 231, 222]); H.top(a, b, y + .006, v0, v1);
      if (i % 3 === 0) {
        m.mat(L.METAL, [78, 96, 99]); H.box(back ? a : b - .04, back ? a + .04 : b, y, y + .88, (v0 + v1) / 2 - .025, (v0 + v1) / 2 + .025);
      }
    }
    const u = back ? a : b - .04, y0 = base + (back ? RISE : 0) + .95, y1 = base + MID + .95;
    m.mat(L.METAL, [78, 96, 99]);
    H.q([u, y0, 0], [u, y1, -RUN], [u, y1 + .05, -RUN], [u, y0 + .05, 0]);
    H.q([u + .04, y0 + .05, 0], [u + .04, y1 + .05, -RUN], [u + .04, y1, -RUN], [u + .04, y0, 0]);
  }
  m.mat(L.WHITE, [212, 221, 216]); H.box(STAIR_A, STAIR_B, base + MID - .16, base + MID, -LANDING, -RUN, 'fblrtu');
}
function apartment(H, r, base, lod) {
  const m = H.m, { a, b, door } = r, hi = base + 3.0;
  const wall = r.number % 2 ? [224, 231, 225] : [217, 229, 227];
  m.mat(L.WHITE, wall);
  H.box(a - .12, a, base, hi, PARTITION, -1.05, 'fblrtu');
  H.box(r.rearA - .12, r.rearA, base, hi, BACK - .1, PARTITION, 'fblrtu');
  H.box(b, b + .12, base, hi, BACK - .1, -1.05, 'fblrtu');
  for (const v of [-1.15, PARTITION, BACK]) {
    m.mat(L.WHITE, wall);
    H.box(v === -1.15 ? a : r.rearA, door - .55, base, hi, v - .06, v + .06, 'fblrtu');
    H.box(door + .55, b, base, hi, v - .06, v + .06, 'fblrtu');
    H.box(door - .55, door + .55, base + 2.35, hi, v - .06, v + .06, 'fblrtu');
    m.mat(L.WOOD, [180, 156, 121]);
    H.box(v === PARTITION ? door + .51 : door - .55, v === PARTITION ? door + .55 : door - .51, base + .02, base + 2.3, v - .95, v - .03, 'fblrtu');
    m.mat(L.METAL, [71, 91, 95]);
    for (const u of [door - .59, door + .55]) H.box(u, u + .04, base, base + 2.4, v - .09, v + .09, 'fblrtu');
  }
  m.mat(L.MARBLE, [228, 233, 227], F.SHINY);
  H.top(a, b, base + .008, BACK + .08, -1.23, 0, 0, (b - a) / 1.1, (11.4 - 1.23) / 1.1);
  if (r.rearA < a) H.top(r.rearA, a, base + .008, BACK + .08, PARTITION, 0, 0, 2, 5);
  m.mat(L.WHITE, [235, 236, 229]); H.under(a, b, hi, BACK, -1.15);
  if (r.rearA < a) H.under(r.rearA, a, hi, BACK, PARTITION);
  // Simple aluminium-framed facade windows keep the renovated row light.
  if (door - .68 > a + .2) {
    m.mat(L.BANKGLASS, [180, 205, 206], F.SHINY); H.front(a + .2, door - .68, base + .95, base + 2.2, -1.077);
    m.mat(L.METAL, [89, 109, 112]); H.box(a + .15, door - .63, base + .88, base + .94, -1.12, -.98);
  }
  if (lod) return;
  for (const [u0, u1, v0, v1, y0, y1, layer, col] of PDP_FURNITURE[r.number - 1]) {
    if (col[0] === 40 && col[1] === 49) continue; // detailed gaming chair below
    m.mat(layer, col); H.box(u0, u1, base + y0, base + y1, v0, v1, 'fblrtu');
  }
  apartmentEquipment(H, r, base);
  // Wall-mounted TV, a modern bedroom headboard and two ceiling fittings.
  m.mat(L.METAL, [39, 48, 54]); H.box(b - .10, b - .03, base + 1.05, base + 1.95, -4.5, -3.05, 'fblrtu');
  m.mat(L.WHITE, [39, 73, 87], F.SIGN, 30); H.left(b - .11, base + 1.1, base + 1.9, -4.45, -3.10);
  m.mat(L.WHITE, [132, 154, 158]); H.box(b - 1.75, b - .10, base + .30, base + 1.12, -10.68, -10.58, 'fblrtu');
  for (const v of [-3.7, -8.2]) {
    m.mat(L.WHITE, [252, 242, 215], F.SIGN, 130); H.box(door - .35, door + .35, hi - .07, hi, v - .2, v + .2, 'fblrtu');
  }
}

function apartmentEquipment(H, r, y) {
  const m = H.m, a = r.rearA, b = r.b, C = H.sub(0, 0); C.y = y;
  const mat = (l, c, f = 0, g = 0) => m.mat(l, c, f, g);
  // Gaming desk: monitor, keyboard, mouse pad, speakers, glass-sided tower.
  mat(L.METAL, [35, 42, 54]);
  for (const u of [a + .2, a + 1.45]) C.box(u, u + .035, 0, .74, -7.3, -6.75);
  C.box(a + .46, a + 1.12, 1, 1.44, -6.86, -6.8);
  C.box(a + .76, a + .82, .8, 1.03, -6.85, -6.8);
  C.box(a + .62, a + .97, .81, .83, -6.98, -6.73);
  mat(L.WHITE, [27, 62, 111], F.SIGN, 75); C.back(a + .48, a + 1.10, 1.02, 1.42, -6.865);
  mat(L.METAL, [27, 34, 43]); C.box(a + .47, a + 1.13, .82, .84, -7.30, -7.05);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 12; i++) {
    mat(L.WHITE, [[52, 190, 232], [158, 65, 229], [231, 55, 139]][i % 3], F.SIGN, 150);
    C.box(a + .49 + i * .052, a + .53 + i * .052, .84, .85, -7.28 + row * .07, -7.23 + row * .07);
  }
  // High-back gaming chair with a pedestal and castors.
  mat(L.METAL, [55, 65, 75]); C.box(a + .75, a + .81, .07, .47, -7.84, -7.77);
  C.box(a + .46, a + 1.10, .07, .11, -7.85, -7.76); C.box(a + .75, a + .81, .07, .11, -8.11, -7.5);
  for (const [u,v] of [[a+.48,-7.81],[a+1.08,-7.81],[a+.78,-8.09],[a+.78,-7.52]]) m.ball(C.X(u,v),y+.07,C.Z(u,v),.065,7,5);
  mat(L.WHITE, [35, 43, 57]); C.box(a + .5, a + 1.08, .45, .53, -8.04, -7.53);
  C.box(a + .53, a + 1.05, .53, 1.34, -8.05, -7.97); C.box(a + .63, a + .95, 1.34, 1.46, -8.05, -7.96);
  for(const u of[a+.5,a+1.03]){C.box(u,u+.04,.53,.75,-7.9,-7.61);C.box(u-.025,u+.065,.75,.79,-7.94,-7.58);}
  mat(L.WHITE, [61, 149, 177]);for(const u of[a+.55,a+.99])C.box(u,u+.035,.65,1.31,-7.965,-7.95);
  mat(L.METAL, [28, 35, 43]); C.box(a + 1.14, a + 1.39, .81, .825, -7.28, -7.02);
  mat(L.WHITE, [94, 156, 184]); m.ball(C.X(a + 1.26, -7.14), y + .85, C.Z(a + 1.26, -7.14), .045, 8, 5, .55);
  for (const u of [a + .22, a + 1.3]) { mat(L.WHITE, [34, 43, 52]); C.box(u, u + .12, .81, .99, -6.91, -6.8); }
  const T = C.sub(a + .12, -7.32);
  mat(L.METAL, [22, 30, 41]); T.box(0, .29, .82, 1.37, 0, .43);
  mat(L.WHITE, [59, 76, 85], F.ATLAS | F.SHINY); T.box(.012, .022, .86, 1.32, .03, .4);
  mat(L.METAL, [102, 113, 119]); T.box(.045, .25, 1.03, 1.10, .08, .35);
  for (let i = 0; i < 3; i++) {
    const cy = 1.28 - i * .16;
    mat(L.WHITE, [[45, 203, 233], [150, 72, 240], [239, 64, 139]][i], F.SIGN, 180);
    m.ball(T.X(.145, -.012), y + cy, T.Z(.145, -.012), .063, 12, 7);
    mat(L.METAL, [25, 33, 43]); m.ball(T.X(.145, -.04), y + cy, T.Z(.145, -.04), .032, 8, 5);
  }
  mat(L.APARTMENT, [255, 255, 255], F.SIGN, 55); T.back(.025, .27, .86, .97, -.014, 0, 0, 1, 1);
  // Fridge: separate freezer, refrigerator doors, handles and rubber seam.
  mat(L.METAL, [167, 182, 187], F.SHINY); C.box(b - .59, b - .13, 0, 1.8, -2.35, -1.49);
  mat(L.WHITE, [217, 225, 224], F.SHINY); C.box(b - .58, b - .14, .08, 1.79, -1.5, -1.46);
  mat(L.METAL, [55, 65, 69]); C.box(b - .58, b - .14, 1.32, 1.34, -1.46, -1.45);
  for (const h of [.96, 1.48]) C.box(b - .23, b - .20, h, h + .18, -1.46, -1.42);
  // Split air conditioner high on the bedroom wall, with a dark outlet.
  mat(L.WHITE, [235, 240, 236]); C.box(b - .22, b - .07, 2.37, 2.72, -8.05, -6.85);
  mat(L.METAL, [57, 70, 73]); C.box(b - .225, b - .215, 2.40, 2.46, -7.98, -6.92);
  mat(L.WHITE, [91, 203, 173], F.SIGN, 80); C.left(b - .23, 2.61, 2.65, -7.07, -6.98);
  // Private wet room, entered from the bedroom through an open 1 m doorway.
  const A = a + .08, B = a + 1.66;
  mat(L.CERAMIC, [213, 227, 225], F.SHINY); C.top(A, B, .018, -11.28, -9.65, 0, 0, 5, 5);
  mat(L.WHITE, [221, 232, 230]); C.box(A, a + .65, 0, 2.7, -9.71, -9.59);
  C.box(a + .65, B, 2.25, 2.7, -9.71, -9.59);
  C.box(B - .06, B + .06, 0, 2.7, -11.3, -9.65);
  // Open door folds along the wall; does not block the doorway.
  mat(L.WHITE, [150, 174, 172]); C.box(B + .08, B + .15, .04, 2.23, -9.65, -8.77);
  mat(L.WHITE, [241, 242, 231], F.SHINY);
  C.box(A + .12, A + .5, .4, .88, -11.25, -11.08);
  m.cyl(C.X(A + .32, -10.86), y + .04, C.Z(A + .32, -10.86), .16, y + .36, .2, 12, true);
  m.ball(C.X(A + .32, -10.86), y + .4, C.Z(A + .32, -10.86), .25, 12, 7, .22);
  mat(L.WHITE, [97, 120, 126]); m.ball(C.X(A + .32, -10.84), y + .445, C.Z(A + .32, -10.84), .15, 12, 7, .12);
  mat(L.WHITE, [237, 242, 234], F.SHINY); C.box(A + .2, A + .78, .76, .86, -9.97, -9.73);
  mat(L.METAL, [167, 188, 190], F.SHINY); C.box(A + .46, A + .49, .85, 1.02, -9.82, -9.78);
  // Framed reflective glass mirror above the basin.
  mat(L.METAL, [66, 88, 93]); C.box(A + .17, A + .81, 1.1, 1.92, -9.74, -9.70);
  mat(L.WHITE, [208, 224, 231], F.ATLAS | F.SHINY); C.back(A + .21, A + .77, 1.14, 1.88, -9.745);
  mat(L.METAL, [177, 192, 191], F.SHINY); C.box(A + 1.03, A + 1.06, .8, 2.2, -11.27, -11.23);
  C.box(A + .93, A + 1.16, 2.16, 2.2, -11.24, -11.02);
  mat(L.METAL, [94, 115, 118]); C.top(A + .98, A + 1.13, .025, -11.03, -10.88);
}
