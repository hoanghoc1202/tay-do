import { F, Frame, MB } from './mesh.js';
import { L } from './layers.js';
import { clamp } from './util.js';
import { TERMINAL_CENTER, TERMINAL_PLAN, terminalLocal, terminalPoint, fx, fz } from './airfield.js';
import { AIRPORT_GATES, ARRIVALS_Y, CHECKPOINT, DEPARTURES_Y, SECURE_EXIT, SECURITY_PASSAGE, TICKET_COUNTERS, TICKET_DESK } from './airportgate.js';
import { inside } from './poly.js';

// Walkable areas and openings measured in Blender's ground plane.
const deck = [
  [-100, -92, -18, 37], [-92, -83, -18, 21], [-92, -83, 35, 37],
  [-83, -11, -18, 37], [-11, 11, -18, -12], [-11, 11, 12, 37],
  [11, 83, -18, 37], [83, 92, -18, 21], [83, 92, 35, 37], [92, 100, -18, 37],
  [-47, -19, -43, -18], [19, 47, -43, -18],
  [-92, -83, 34.09, 35], [83, 92, 34.09, 35],
  ...[-1, 1].flatMap(s => {
    const span = (a, b) => s < 0 ? [-b, -a] : [a, b];
    return [[...span(15, 19), -43, -36], [...span(15, 19), -23, -18], [...span(1.3, 15), -43, -18]];
  }),
  [-1.3, 1.3, -43, -33.5], [-1.3, 1.3, -30.7, -18]
];
const escalators = [
  [-17, -35.39, -23, .87], [17, -35.39, -23, .87],
  ...[-88.5, -86.5, 86.5, 88.5].map(x => [x, 21.71, 34.1, .76])
];
const section = (a, b, v) => [a, b, v - .12, v + .12];
const entrance = [-33.15, -30.74, 30.85, 33.25];
const shell = [
  section(-47, entrance[0], -43.13), section(entrance[1], entrance[2], -43.13), section(entrance[3], 47, -43.13),
  section(-100, -47, -18), section(47, 100, -18), section(-100, 100, 37),
  [-100.1, -99.9, -18, 37], [99.9, 100.1, -18, 37],
  [-47.1, -46.9, -43, -18], [46.9, 47.1, -43, -18]
];
const groundObstacles = [[-7, 7, -9, 9], [-67, -47, 13.7, 20.3], [48, 68, 13.7, 20.3], [-1.26, 1.26, -33.43, -30.84]];
const counters = [-44, 14.08].flatMap(start => Array.from({ length: 12 }, (_, i) => {
  const x = start + 2.72 * i;
  return [x - .87, x + 1.18, 4.25, 5.77];
}));
// The opening between -14 and -8.4 is modelled in the domestic separation wall.
const screeningFixtures = [-60.1, 53.9].flatMap(start => [0, 3.58, 7.15].flatMap(offset => {
  const x = start + offset;
  return [[x - .55, x - .39, -5.01, -4.39], [x + .39, x + .55, -5.01, -4.39],
    [x + 1.02, x + 1.93, -6.22, -3.17]];
}));
const upperObstacles = [
  ...counters, [-30.65, -27.35, -20.45, -19.55], [20.35, 23.65, -20.45, -19.55],
  [-48.12, -47.88, -17.8, 17], [47.88, 48.12, -17.8, -14], [47.88, 48.12, -8.4, 17],
  [48.5, 61.5, 6.65, 6.75], [48.5, 61.5, 17, 17.27],
  [48.5, 48.64, 6.7, 17.1], [61.39, 61.63, 6.7, 17.1],
  ...screeningFixtures,
  [-91.88, -90.12, 17.56, 18.44], [57.12, 58.88, 33.56, 34.44],
  [-11.1, -10.9, -12, 12], [10.9, 11.1, -12, 12], section(-11, 11, -12), section(-11, 11, 12),
  ...[-18.82, -15.18, 15.18, 18.82].map(x => [x - .06, x + .06, -35.8, -23.25]),
  ...[-91.6, -83.4, 83.4, 91.6].map(x => [x - .06, x + .06, 21.2, 34.5]),
  section(-91.6, -83.4, 21.2), section(83.4, 91.6, 21.2),
  [-1.26, 1.26, -33.43, -30.84], section(-55, 56, -53.1)
];
const tower = [148, 168, -39, -19];
const inBox = (x, y, [a, b, c, d], r = 0) => x >= a - r && x <= b + r && y >= c - r && y <= d + r;
const nearCampus = (x, z) => Math.abs(x - TERMINAL_CENTER[0]) < 310 && Math.abs(z - TERMINAL_CENTER[1]) < 310;
const dropoff = [-60, 60, -53.5, -40.5];
const rampLevel = x => ARRIVALS_Y + 5.4 - (Math.abs(x) - 57) * (5.45 / 41.36);

function stairLevel(y, start, end) {
  // The mesh retains the individual treads, while the player follows their slope.
  return ARRIVALS_Y + 5.5 * clamp((y - start - .4) / (end - start - 1), 0, 1);
}

export function terminalFloor(x, z, y) {
  if (!nearCampus(x, z)) return null;
  const [u, v] = terminalLocal(x, z);
  if (y >= DEPARTURES_Y - .57 && deck.some(b => inBox(u, v, b, .01))) return DEPARTURES_Y;
  if (y >= 5.445 + ARRIVALS_Y - .57 && inBox(u, v, dropoff, .01)) return 5.445 + ARRIVALS_Y;
  if (Math.abs(u) >= 57 && Math.abs(u) <= 98.36 && v >= -50 && v <= -41.8) {
    const level = rampLevel(u);
    if (y >= level - .57) return level;
  }
  for (const [center, start, end, width] of escalators) {
    if (Math.abs(u - center) > width || v < start || v > end) continue;
    const level = stairLevel(v, start, end);
    if (y >= level - .57) return level;
  }
  if (inside(u, v, TERMINAL_PLAN)) return ARRIVALS_Y;
  if (inBox(u, v, [-57, 57, -50, -42.8])) return .104;
  if (inBox(u, v, [-91.5, 91.5, -134.5, -29.5]) || inBox(u, v, [-5.8, 5.8, -207, -122])) return .08;
  return null;
}

export function terminalBlocked(x, z, r, y) {
  if (!nearCampus(x, z)) return false;
  const [u, v] = terminalLocal(x, z);
  if (y < 4.3 && inBox(u, v, tower, r)) return true;
  if (y < 11.55 && shell.some(b => inBox(u, v, b, r))) return true;
  if (y >= 4.9 && y < 8.9 && upperObstacles.some(b => inBox(u, v, b, r))) return true;
  if (y < 1 && groundObstacles.some(b => inBox(u, v, b, r))) return true;
  if (y > rampLevel(u) - .48 && y < rampLevel(u) + .58 && Math.abs(u) > 60 && Math.abs(u) < 98.36 &&
      (Math.abs(v + 50) < r + .08 || Math.abs(v + 41.8) < r + .08)) return true;
  for (const [center, start, end, width] of escalators) {
    const level = stairLevel(v, start, end);
    if (v >= start + .45 && v <= end - .23 && y >= level - .6 && y <= level + .85 &&
        Math.abs(Math.abs(u - center) - width) < r + .035) return true;
  }
  return false;
}

export function terminalFlightBlocked(x, z, y) {
  if (y > 41 || !nearCampus(x, z)) return false;
  const [u, v] = terminalLocal(x, z);
  if (inBox(u, v, tower) && (y < 4.4 || Math.hypot(u - 158, v + 29) < 4.4)) return true;
  return y < 16 && inside(u, v, TERMINAL_PLAN) || y < 9 && y > 4.1 && v >= 37 && v <= 71 &&
    (u >= -47 && u <= -25 || u >= 38 && u <= 60);
}

function importedMeshes(buffer) {
  const invalid = () => new Error('Dữ liệu mô hình sân bay Cần Thơ không hợp lệ.');
  const header = new DataView(buffer);
  if (buffer.byteLength < 8 || header.getUint32(0) !== 0x56435431) throw invalid(); // VCT1
  const count = header.getUint32(4, true), meshes = [];
  let offset = 8;
  for (let i = 0; i < count; i++) {
    if (offset + 20 > buffer.byteLength) throw invalid();
    const [cx, cz] = terminalPoint(header.getFloat32(offset, true), header.getFloat32(offset + 4, true));
    const scale = header.getUint16(offset + 8, true), group = header.getUint16(offset + 10, true);
    const nv = header.getUint32(offset + 12, true), ni = header.getUint32(offset + 16, true);
    offset += 20;
    const index = offset + nv * 24, end = index + ni * 4;
    if (!scale || !nv || !ni || ni % 3 || end > buffer.byteLength) throw invalid();
    const vb = buffer.slice(offset, index), ib = buffer.slice(index, end), p = new Int16Array(vb), n = new Int8Array(vb);
    let y0 = Infinity, y1 = -Infinity, radius2 = 0;
    for (let j = 0; j < p.length; j += 12) {
      const x = p[j], y = p[j + 1], z = p[j + 2];
      p[j] = Math.round(x * fx + z * fz);
      p[j + 2] = Math.round(x * fz - z * fx);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      radius2 = Math.max(radius2, x * x + z * z);
      const k = j * 2 + 8, nx = n[k], nz = n[k + 2];
      n[k] = Math.round(nx * fx + nz * fz);
      n[k + 2] = Math.round(nx * fz - nz * fx);
    }
    const exterior = group <= 2 || group >= 10;
    const rad = Math.hypot(Math.sqrt(radius2), (y1 - y0) / 2) / scale + 1;
    meshes.push({ vb, ib, cnt: [ni, 0, 0, 0], nv, cx, cz, sc: 1 / scale, y0: y0 / scale, y1: y1 / scale,
      rad, max: exterior ? 3400 : 320, name: (exterior ? 'san-bay-2026-' : 'noi-that-san-bay-2026-') + i });
    offset = end;
  }
  if (offset !== buffer.byteLength) throw invalid();
  return meshes;
}

export function terminalMeshes({ fin, lamp }, buffer) {
  const m = new MB(...TERMINAL_CENTER, 240);
  const H = new Frame(m, ...TERMINAL_CENTER, -fz, fx);
  const signs = [
    [TICKET_DESK, 4.2, 7.48, 6, 1.7], [CHECKPOINT, -5.15, 8.0, 1, 1.7], [SECURE_EXIT, 11.55, 8.15, 2, 1.35],
    ...TICKET_COUNTERS.slice(1).map(point => [point, -20.45, 8, 0, 1.42]),
    ...AIRPORT_GATES.map(({ point }, i) => [point, point[1] + 2.3, 8.1, 3 + i, 1.5]),
    [[17], -29, 3.9, 5, 1.45], [[-17], -29, 3.9, 5, 1.45]
  ];
  m.mat(L.AIRPORTOPS, [255, 255, 255], F.SIGN, 135);
  for (const [[x], depth, y, row, w] of signs) {
    const top = 1 - row / 8, bottom = top - .125;
    const face = row === 2 ? 'back' : 'front';
    H[face](x - w, x + w, y, y + .63, -depth, .002, bottom + .002, .998, top - .002);
  }
  H.left(SECURITY_PASSAGE[0] - .13, 7.68, 8.31, 14.13, 17.23, .002, .752, .998, .873);
  for (const x of [-83, -63, -42, -23, 0, 23, 42, 63, 83]) {
    lamp(...lightAt(x, -6, 4.59), 15, [.9, .88, .76]);
    lamp(...lightAt(x, 24, 4.59), 15, [.9, .88, .76]);
    lamp(...lightAt(x, 25, 10.45), 20, [.85, .89, 1]);
  }
  for (const x of [-36, -17, 0, 17, 36]) {
    lamp(...lightAt(x, -34, 4.62), 14, [.94, .9, .8]);
    lamp(...lightAt(x, -28, 10.4), 20, [.86, .91, 1]);
  }
  for (const x of [-60, -36, -12, 12, 36, 60]) lamp(...lightAt(x, -119, 6.52), 23, [1, .89, .72]);
  return [...importedMeshes(buffer), fin(m, 'bien-chi-dan-san-bay', 220)];
}

function lightAt(x, z, y) {
  const [a, b] = terminalPoint(x, z);
  return [a, y, b];
}
