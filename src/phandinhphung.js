// User-supplied street photos, November 2025. Geometry is photo-estimated;
// the photos themselves are not shipped as textures. Keep the mapped footprints.
import { L } from './layers.js';
import { F, G, Frame } from './mesh.js';

const FX = Math.sin(4.58), FZ = Math.cos(4.58), X = -154.3, Z = 353.2;
// North to south, starting at the Hai Thuong Lan Ong corner. Blank units have
// no board or shop stock; they remain part of the same two-storey building.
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
const STAIR_A = U0 + PDP_UNITS.slice(0, 3).reduce((s, u) => s + u.width, 0) + .15, STAIR_B = STAIR_A + 1.2, RUN = 6.05;
const local = (x, z) => [(x - X) * FZ - (z - Z) * FX, (x - X) * FX + (z - Z) * FZ];

export function pdpEntranceClear(x, z) {
  if (x < -170 || x > -135 || z < 340 || z > 389) return false;
  const [u, v] = local(x, z);
  return u > STAIR_A - .8 && u < STAIR_B + .8 && v > -RUN && v < 4;
}

// The common stair and rear landing are usable by the player. Stay within the
// stair walls; the upper rear gallery serves all the apartments in this block.
export function pdpAccess(x, z, y = 0, pad = 0) {
  if (x < -170 || x > -135 || z < 340 || z > 389) return null;
  const [u, v] = local(x, z);
  if (u > STAIR_A + pad && u < STAIR_B - pad && v < .2 && v > -RUN) {
    const h = .15 + Math.min(1, Math.max(0, -v / RUN)) * (FLOOR - .15);
    return { floor: h, blocked: y < h - .5 };
  }
  if (u > U0 + pad && u < U1 - pad && v >= -7.3 + pad && v <= -RUN && y > FLOOR - .65)
    return { floor: FLOOR, blocked: false };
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
  return 7.35;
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
  H.front(a + .16, b - .16, .12, 3.12, -Math.min(d - .2, 3.6));
  m.mat(L.PAVE, [192, 186, 164]);
  H.top(a, b, .13, -Math.min(d, 3.6), .12, 0, 0, w / 2, 2);
  if (k !== null) board(H, a + .05, b - .05, 3.8, k === 0 ? 2.15 : 1.65, k);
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
  H.front(k === 1 ? a + 1.45 : a + .17, b - .17, .3, 2.75, -2.9, 0, 0, Math.max(1, w / 3), 1);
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
      if (k === 1 && x < a + 1.5) continue;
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
  const m = H.m;
  m.g = G.SOLID; m.mat(L.CONCRETE, [181, 181, 160], F.WET);
  // One continuous floor, roof and facade: this is a single apartment block.
  // The stairwell opening is left out of the slab, not hidden behind a wall.
  H.box(U0, STAIR_A, FLOOR - .18, FLOOR, -10, .35);
  H.box(STAIR_B, U1, FLOOR - .18, FLOOR, -10, .35);
  H.box(STAIR_A, STAIR_B, FLOOR - .18, FLOOR, -10, -RUN);
  m.mat(L.PLASTER, [201, 205, 176]);
  H.box(U0, U1, FLOOR, 6.8, -6, -1.15, 'flrt');
  H.back(U0, STAIR_A, FLOOR, 6.8, -6);
  H.back(STAIR_B, U1, FLOOR, 6.8, -6);
  m.mat(L.TIN, [127, 132, 112], F.WET);
  H.q([U0 - .2, 6.85, .55], [U1 + .2, 6.85, .55], [U1 + .2, 7.3, -10.2], [U0 - .2, 7.3, -10.2], 0, 0, 14, 5);
  m.mat(L.CEMENT, [214, 214, 190]);
  H.box(U0, U1, FLOOR, FLOOR + .2, .22, .38);
  m.mat(L.METAL, [149, 159, 146]);
  for (const y of [FLOOR + .35, FLOOR + .65, FLOOR + 1.0]) H.box(U0, U1, y, y + .035, .24, .28);
  for (let u = U0; u <= U1; u += 1.5) H.box(u, u + .035, FLOOR, FLOOR + 1.05, .23, .29);
  if (!lod) for (let u = U0 + .65; u < U1 - .5; u += 3.9) {
    m.mat(L.WINF, [60, 91, 73]); H.front(u, u + 1.1, FLOOR + .22, 6.35, -1.12);
    m.mat(L.WINE, [120, 133, 106]); H.front(u + 1.45, u + 2.65, FLOOR + 1.0, 6.25, -1.12);
    m.mat(L.CEMENT, [218, 217, 194]); H.box(u + 1.37, u + 2.73, FLOOR + .9, FLOOR + 1, -1.2, -.95);
  }
  // Shared entrance at the left edge of Bich Hang, as marked in the photo.
  m.g = G.SOLID; m.mat(L.PLASTER, [138, 145, 127]);
  for (const u of [STAIR_A - .1, STAIR_B]) H.box(u, u + .1, .15, FLOOR - .2, -RUN, .05);
  const n = 22;
  m.mat(L.CONCRETE, [159, 157, 140]);
  for (let i = 0; i < n; i++) {
    const v0 = -(i + 1) * RUN / n, v1 = -i * RUN / n;
    H.box(STAIR_A, STAIR_B, .15, .15 + (i + 1) * (FLOOR - .15) / n, v0, v1);
  }
  m.mat(L.CONCRETE, [174, 174, 151]); H.box(U0, U1, FLOOR - .15, FLOOR, -7.3, -RUN);
  m.mat(L.METAL, [90, 99, 87]);
  for (let i = 0; i < n; i += 3) {
    const v = -(i + .5) * RUN / n, y = .15 + (i + 1) * (FLOOR - .15) / n;
    H.box(STAIR_B - .05, STAIR_B, y, y + .8, v - .025, v + .025);
  }
  H.q([STAIR_B - .05, .95, 0], [STAIR_B - .05, FLOOR + .8, -RUN],
    [STAIR_B - .05, FLOOR + .85, -RUN], [STAIR_B - .05, 1, 0]);
  H.q([STAIR_B - .04, 1, 0], [STAIR_B - .04, FLOOR + .85, -RUN],
    [STAIR_B - .04, FLOOR + .8, -RUN], [STAIR_B - .04, .95, 0]);
}
