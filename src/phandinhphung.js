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
export const PDP_LAYOUT = { X, Z, FX, FZ, U0, U1, FLOOR, RISE, STAIR_A, STAIR_M, STAIR_C, STAIR_B, RUN, LANDING };
let end = U0;
export const PDP_ROOMS = PDP_UNITS.map((unit, i) => {
  const start = end; end += unit.width;
  const a = i === 3 ? STAIR_B + .14 : start + .14, b = end - .14;
  return { a, b, door: (a + b) / 2, number: i + 1 };
});
// The same boxes describe furniture for drawing and walking collision.
const roomFurniture = r => {
  const { a, b } = r, wide = b - a > 3, bed = Math.min(1.45, (b - a) * .52);
  const boxes = [
    [b - bed - .12, b - .12, -5.72, -3.65, 0, .38, L.WOOD, [119, 85, 57]],
    [b - bed - .10, b - .14, -5.69, -3.68, .38, .56, L.WHITE, [204, 217, 190]],
    [b - bed + .04, b - .28, -5.56, -5.15, .56, .68, L.WHITE, [239, 229, 201]],
    [a + .10, a + (wide ? 1.4 : .65), -5.78, -5.15, 0, .9, L.WOOD, [159, 132, 89]],
    [a + .08, a + (wide ? 1.42 : .67), -5.8, -5.13, .9, .96, L.STONE, [205, 205, 186]]
  ];
  if (wide) boxes.push(
    [a + .12, a + .88, -3.65, -2.0, 0, .45, L.WHITE, [91, 125, 111]],
    [a + .12, a + .32, -3.65, -2.0, .45, .95, L.WHITE, [91, 125, 111]],
    [b - .72, b - .12, -2.35, -1.48, 0, 1.75, L.METAL, [199, 205, 192]],
    [a + .1, a + 1.0, -4.9, -4.2, 1.4, 2.1, L.WOOD, [160, 132, 91]]
  );
  return boxes;
};
const PDP_FURNITURE = PDP_ROOMS.map(roomFurniture);
const local = (x, z) => [(x - X) * FZ - (z - Z) * FX, (x - X) * FX + (z - Z) * FZ];

export function pdpEntranceClear(x, z) {
  if (x < -170 || x > -135 || z < 340 || z > 389) return false;
  const [u, v] = local(x, z);
  return u > STAIR_A - .8 && u < STAIR_B + .8 && v > -LANDING - .2 && v < 4;
}

// Two opposing flights per storey, linked by a full-width half-height landing.
// Headroom between stacked flights is 3.6 m; floors have real stair openings.
export function pdpAccess(x, z, y = 0, pad = 0) {
  if (x < -170 || x > -135 || z < 340 || z > 389) return null;
  const [u, v] = local(x, z);
  if (u > STAIR_A - .1 && u < STAIR_B + .1 && (v < 0 || y < FLOOR - .65 && v < .3) && v > -LANDING - .1) {
    let h;
    if (v < -RUN) h = MID;
    else if (u < STAIR_M) h = Math.min(1, Math.max(0, -v / RUN)) * MID;
    else h = MID + Math.min(1, Math.max(0, (v + RUN) / RUN)) * MID;
    const low = .15 + h, high = FLOOR + h;
    const floor = Math.abs(y - low) <= Math.abs(y - high) ? low : high;
    const side = u < STAIR_A + pad || u > STAIR_B - pad || v < -LANDING + pad;
    const divider = v > -RUN && u > STAIR_M - pad && u < STAIR_C + pad;
    return { floor, blocked: side || divider || y < floor - .5 };
  }
  if (y < FLOOR - .65) return null;
  if (u < U0 - .2 || u > U1 + .2 || v < -7.5 || v > 1.5) return null;
  const floor = y > FLOOR + RISE - .65 ? FLOOR + RISE : FLOOR;
  let blocked = u < U0 + pad || u > U1 - pad || v < -7.3 + pad || v > 1.2 - pad;
  if (u > STAIR_A - pad && u < STAIR_B + pad && Math.abs(v + LANDING + .1) < .1 + pad) blocked = true;
  if (floor > FLOOR && u > STAIR_A - pad && u < STAIR_M + pad && v < .06 + pad && v > -.1 - pad) blocked = true;
  for (const r of PDP_ROOMS) {
    if (u < r.a - pad - .15 || u > r.b + pad + .15) continue;
    if (v > -6.1 - pad && v < -1.05 + pad) {
      if (u < r.a + pad || u > r.b - pad) blocked = true;
      // Front and rear doors are open apertures, not painted door textures.
      if ((Math.abs(v + 1.15) < .10 + pad || Math.abs(v + 6) < .10 + pad) && Math.abs(u - r.door) > .53 - pad) blocked = true;
      for (const [a, b, c, d, y0, y1] of PDP_FURNITURE[r.number - 1])
        if (u > a - pad && u < b + pad && v > c - pad && v < d + pad && y < floor + y1 && y + 1.65 > floor + y0) blocked = true;
    }
  }
  return { floor, blocked };
  return null;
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
  return u + ru > U0 + .1 && u - ru < U1 - .1 && v + rv > -9.9 && v - rv < -.1;
}

function board(H, a, b, y, height, k, v = .08) {
  const m = H.m, r = k & 3;
  m.g = G.SOLID; m.mat(L.METAL, [86, 86, 78]);
  H.box(a, b, y, y + height, v - .12, v);
  m.mat(L.PDP0 + (k >> 2), [255, 255, 255], F.SIGN, 65);
  H.front(a, b, y, y + height, v + .012, .002, (3 - r) / 4 + .002, .998, (4 - r) / 4 - .002);
}

export function pdpBuilding(H, w, d, lod) {
  // One existing mapped building owns the whole block mesh. The other old
  // simulated houses in this footprint are replaced, without duplicate fronts.
  if (H.fx < -.9 && H.z >= 351 && H.z < 356) {
    const row = new Frame(H.m, X, Z, FX, FZ);
    let u = U0;
    for (const unit of PDP_UNITS) {
      const f = new Frame(H.m, row.X(u + unit.width / 2, 0), row.Z(u + unit.width / 2, 0), FX, FZ);
      shop(f, unit.width, 10, unit.sign, lod, true, unit.kind);
      u += unit.width;
    }
    const corner = new Frame(H.m, row.X(U0 - .02, -4), row.Z(U0 - .02, -4), -row.rx, -row.rz);
    board(corner, -3.6, 3.6, 3.8, 1.65, 3);
    apartmentBlock(row, lod);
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

function apartmentBlock(H, lod) {
  const m = H.m, top = FLOOR + RISE + 3.05;
  m.g = G.SOLID;
  for (const base of [FLOOR, FLOOR + RISE]) {
    m.mat(L.CONCRETE, [188, 187, 165], F.WET);
    H.box(U0, STAIR_A, base - .18, base, -7.3, 1.25, 'fblrtu');
    H.box(STAIR_B, U1, base - .18, base, -7.3, 1.25, 'fblrtu');
    H.box(STAIR_A, STAIR_B, base - .18, base, -7.3, -LANDING - .1, 'fblrtu');
    H.box(STAIR_A, STAIR_B, base - .18, base, 0, 1.25, 'fblrtu');
    for (const r of PDP_ROOMS) apartment(H, r, base, lod);
    // Front balcony and rear shared gallery, both protected by steel rails.
    for (const v of [1.25, -7.3]) {
      m.mat(L.CEMENT, [211, 209, 184]); H.box(U0, U1, base, base + .12, v - .05, v + .05);
      m.mat(L.METAL, [104, 116, 103]);
      for (const y of [.42, .73, 1.04]) H.box(U0, U1, base + y, base + y + .035, v - .025, v + .025);
      for (let u = U0; u <= U1; u += 1.15) H.box(u, u + .035, base, base + 1.08, v - .025, v + .025);
    }
    for (const u of [U0, U1]) {
      m.mat(L.METAL, [104, 116, 103]);
      for (const y of [.42, .73, 1.04]) H.box(u - .025, u + .025, base + y, base + y + .035, -7.3, 1.25);
    }
  }
  m.mat(L.PLASTER, [177, 183, 156]);
  for (const u of [STAIR_A - .12, STAIR_B]) H.box(u, u + .12, .15, top, -LANDING - .1, -.06, 'fblrtu');
  H.box(STAIR_A, STAIR_B, .15, top, -LANDING - .2, -LANDING - .1, 'fblrtu');
  for (const base of [.15, FLOOR]) stairPair(H, base);
  // No third flight: a guard closes the lower flight opening at the top floor.
  m.mat(L.METAL, [87, 99, 85]);
  for (const y of [.45, .78, 1.06]) H.box(STAIR_A, STAIR_M, FLOOR + RISE + y, FLOOR + RISE + y + .035, -.04, 0);
  m.mat(L.TIN, [127, 132, 112], F.WET);
  H.q([U0 - .2, top + .05, 1.6], [U1 + .2, top + .05, 1.6], [U1 + .2, top + .48, -7.6], [U0 - .2, top + .48, -7.6], 0, 0, 14, 5);
  H.q([U0 - .2, top, -7.6], [U1 + .2, top, -7.6], [U1 + .2, top, 1.6], [U0 - .2, top, 1.6], 0, 0, 14, 5);
}

function stairPair(H, base) {
  const m = H.m, steps = 12;
  for (const back of [false, true]) {
    const a = back ? STAIR_C : STAIR_A, b = back ? STAIR_B : STAIR_M;
    for (let i = 0; i < steps; i++) {
      const v0 = back ? -RUN + i * RUN / steps : -(i + 1) * RUN / steps;
      const v1 = v0 + RUN / steps, y = base + (back ? MID : 0) + (i + 1) * MID / steps;
      m.mat(L.CONCRETE, [162, 163, 143]); H.box(a, b, base + (back ? MID : 0) - .13, y, v0, v1, 'fblrtu');
      m.mat(L.STONE, [210, 205, 182]); H.top(a, b, y + .006, v0, v1);
      if (i % 3 === 0) {
        m.mat(L.METAL, [83, 96, 82]); H.box(back ? a : b - .04, back ? a + .04 : b, y, y + .88, (v0 + v1) / 2 - .025, (v0 + v1) / 2 + .025);
      }
    }
    const u = back ? a : b - .04, y0 = base + (back ? RISE : 0) + .95, y1 = base + MID + .95;
    m.mat(L.METAL, [83, 96, 82]);
    H.q([u, y0, 0], [u, y1, -RUN], [u, y1 + .05, -RUN], [u, y0 + .05, 0]);
    H.q([u + .04, y0 + .05, 0], [u + .04, y1 + .05, -RUN], [u + .04, y1, -RUN], [u + .04, y0, 0]);
  }
  m.mat(L.CONCRETE, [175, 174, 151]); H.box(STAIR_A, STAIR_B, base + MID - .16, base + MID, -LANDING, -RUN, 'fblrtu');
}

function apartment(H, r, base, lod) {
  const m = H.m, { a, b, door } = r, hi = base + 3.0;
  m.mat(L.PLASTER, r.number % 2 ? [215, 213, 180] : [201, 211, 190]);
  for (const u of [a - .12, b]) H.box(u, u + .12, base, hi, -6.1, -1.05, 'fblrtu');
  for (const v of [-1.15, -6]) {
    H.box(a, door - .53, base, hi, v - .06, v + .06, 'fblrtu');
    H.box(door + .53, b, base, hi, v - .06, v + .06, 'fblrtu');
    H.box(door - .53, door + .53, base + 2.3, hi, v - .06, v + .06, 'fblrtu');
    m.mat(L.WOOD, [109, 95, 67]);
    // Door leaves are opened inward against the wall, with a clear threshold.
    H.box(door - .53, door - .49, base + .02, base + 2.25, v - .95, v - .03, 'fblrtu');
    m.mat(L.PLASTER, r.number % 2 ? [215, 213, 180] : [201, 211, 190]);
  }
  m.mat(L.PAVE, [215, 207, 178]); H.top(a, b, base + .008, -5.92, -1.23, 0, 0, (b - a) / .5, 9.4);
  m.mat(L.CEMENT, [220, 217, 190]); H.under(a, b, hi, -6, -1.15);
  if (lod) return;
  for (const [u0, u1, v0, v1, y0, y1, layer, col] of PDP_FURNITURE[r.number - 1]) {
    m.mat(layer, col); H.box(u0, u1, base + y0, base + y1, v0, v1, 'fblrtu');
  }
  // Framed wall picture and warm ceiling light; furniture stays inside walls.
  m.mat(L.WOOD, [108, 85, 60]); H.box(b - .08, b - .035, base + 1.45, base + 2.15, -3.5, -2.5, 'fblrtu');
  m.mat(L.WHITE, [216, 202, 142]); H.box(b - .09, b - .08, base + 1.5, base + 2.1, -3.45, -2.55, 'fblrtu');
  m.mat(L.WHITE, [245, 231, 190], F.SIGN, 105); H.box(door - .28, door + .28, hi - .06, hi, -3.5, -3.25, 'fblrtu');
}
