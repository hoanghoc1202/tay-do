import { Frame, F, G, MB } from './mesh.js';
import { L } from './layers.js';
import { clamp } from './util.js';
import { BRIDGE_ROOTS } from './airfielddata.js';
import { airfieldLocal, airfieldPoint, terminalPoint, TERMINAL, TOWER, fx, fz } from './airfield.js';

import { AIRPORT_GATES, CHECKPOINT, DEPARTURES_Y as UPPER, SECURE_EXIT, SECURE_WALLS, TICKET_DESK } from './airportgate.js';

const GROUND = .12, DROPOFF = 8.2;
const roofMetal = [191, 208, 211], steel = [135, 151, 157], glazing = [99, 148, 151];
const ramps = [-77, 77], rampWidth = 3;
const deck = [
  [-100, 100, 0, 18], [-74, 74, 18, 55],
  [-100, -80, 18, 55], [80, 100, 18, 55],
  [-44, 49, 55, 80], [-80, -74, 52, 55], [74, 80, 52, 55]
];
const inBox = (u, v, [a, b, c, d], r = 0) => u >= a - r && u <= b + r && v >= c - r && v <= d + r;
const wall = (v, ranges) => ranges.map(([a, b]) => [a, b, v - .16, v + .16]);
const wings = [[-100, -44], [49, 100]];
const facade = [
  ...wall(80, [[-44, -6], [6, 49]]),
  ...wall(55, [[-100, -81], [-73, -44], [49, 73], [81, 100]]),
  ...wall(0, [[-100, -5], [5, 100]]),
  [-100, -99.7, 0, 55], [99.7, 100, 0, 55], [-44.2, -43.9, 55, 80], [48.8, 49.1, 55, 80]
];
const upperFacade = [
  ...facade.filter(b => b[3] < 70 && b[1] - b[0] < 10),
  ...wall(80, [[-44, -8], [8, 49]]), ...wall(55, wings), ...wall(0, [[-100, 100]]),
  [-44, -43.75, 80, 87.5], [48.75, 49, 80, 87.5],
  [-44, -8.2, 87.3, 87.55], [8.2, 49, 87.3, 87.55]
];
const counters = [];
for (const side of [-1, 1]) for (let i = 0; i < 12; i++) {
  const u = side < 0 ? -65 + i * 4 : 21 + i * 4;
  counters.push([u - 1.45, u + 1.45, 27.5, 29.3]);
}
const garden = [-6, 6, 37, 47];
const belts = [[-63, -28, 9, 15], [28, 63, 9, 15]];
const seats = [[-64, -45, 6, 7.1], [-40, -23, 6, 7.1], [23, 40, 6, 7.1], [45, 64, 6, 7.1]];
const rampEdges = ramps.flatMap(u => [u - rampWidth, u + rampWidth].map(x => [x - .08, x + .08, 18, 52]));
const towerSize = 7;
function nearTerminal(x, z) {
  return x > -8550 && x < -8180 && z > -5470 && z < -5120;
}
function terminalLocal(x, z) {
  const [u, v] = airfieldLocal(x, z);
  return [v - TERMINAL[1], TERMINAL[0] - u];
}
const dropoffBox = [-8, 8, 80, 95];
const dropoffY = v => UPPER + (DROPOFF - UPPER) * clamp((v - 80) / 15, 0, 1);
const rampHeight = v => GROUND + (UPPER - GROUND) * clamp((52 - v) / 34, 0, 1);

export function terminalFloor(x, z, y) {
  if (!nearTerminal(x, z)) return null;
  const [u, v] = terminalLocal(x, z);
  if (v >= 80 && v <= 87.5 && u >= -44 && u <= 49 && Math.abs(u) > 8 && y >= UPPER - .63) return UPPER;
  if (inBox(u, v, dropoffBox) && y >= dropoffY(v) - .63) return dropoffY(v);
  if (y >= UPPER - .63 && deck.some(b => inBox(u, v, b))) return UPPER;
  if (v >= 18 && v <= 52 && ramps.some(a => Math.abs(u - a) <= rampWidth)) {
    const h = rampHeight(v);
    if (y >= h - .63) return h;
  }
  return inBox(u, v, [-102, 102, -1, 55]) || inBox(u, v, [-45, 50, 55, 89]) ? GROUND : null;
}

export function terminalBlocked(x, z, r, y) {
  if (!nearTerminal(x, z)) return false;
  const [u, v] = terminalLocal(x, z);
  if (v < -1 || v > 96 || Math.abs(u) > 102) return false;
  if (y > UPPER - .65 && y < 12 && SECURE_WALLS.some(b => inBox(u, v, b, r))) return true;
  if (y > 9.2) return false;
  if (v > 80 && v < 95 && Math.abs(Math.abs(u) - 8) < .11 + r && y > dropoffY(v) - .46) return true;
  const upper = y > UPPER - .65;
  if ((upper ? upperFacade : facade).some(b => inBox(u, v, b, r))) return true;
  if ((upper ? [...counters, ...seats] : belts).some(b => inBox(u, v, b, r))) return true;
  if (inBox(u, v, garden, r)) return true;
  return Math.abs(y - rampHeight(v)) < .9 && rampEdges.some(b => inBox(u, v, b, r));
}

export function terminalFlightBlocked(x, z, y) {
  if (y > 36 || !nearTerminal(x, z)) return false;
  const [u, v] = terminalLocal(x, z);
  if (Math.abs(u - (TOWER[1] - TERMINAL[1])) < towerSize && Math.abs(v - (TERMINAL[0] - TOWER[0])) < towerSize) return true;
  return y < 20 && (inBox(u, v, [-103, 103, -6, 57]) || inBox(u, v, [-54, 54, 57, 91]) ||
    v < 0 && v > -45 && BRIDGE_ROOTS.some(([b]) => Math.abs(u - (b[1] - TERMINAL[1])) < 29));
}

function roof(m, H, u0, u1, profile, color, skylight = false) {
  const v0 = profile[0][0], v1 = profile.at(-1)[0];
  for (let i = 1; i < profile.length; i++) {
    const [a, ya] = profile[i - 1], [b, yb] = profile[i];
    m.mat(L.METAL, color, skylight ? F.SHINY : 0);
    H.q([u0, yb, b], [u1, yb, b], [u1, ya, a], [u0, ya, a], 0, a * .3, (u1 - u0) * .3, b * .3);
    m.mat(L.METAL, skylight ? [122, 173, 171] : [161, 176, 181]);
    H.q([u0, ya - .35, a], [u1, ya - .35, a], [u1, yb - .35, b], [u0, yb - .35, b], 0, a * .3, (u1 - u0) * .3, b * .3);
    H.q([u0, ya - .35, a], [u0, yb - .35, b], [u0, yb, b], [u0, ya, a], 0, 0, 1, 1);
    H.q([u1, yb - .35, b], [u1, ya - .35, a], [u1, ya, a], [u1, yb, b], 0, 0, 1, 1);
  }
  m.mat(L.WHITE, [207, 223, 224]);
  H.back(u0, u1, profile[0][1] - .35, profile[0][1], v0);
  H.front(u0, u1, profile.at(-1)[1] - .35, profile.at(-1)[1], v1);
}
const xy = (H, [u, y, v]) => [H.X(u, v), y, H.Z(u, v)];
const beam = (m, H, a, b, radius) => m.tube([xy(H, a), xy(H, b)], radius, 7);

function curtain(m, H, u0, u1, v, y0, y1) {
  m.mat(L.BANKGLASS, glazing, F.SHINY);
  H.front(u0, u1, y0, y1, v, 0, 0, 1, 1);
  m.mat(L.WHITE, [83, 107, 115]);
  for (let u = u0; u <= u1; u += 2.6) H.box(u - .041, u + .041, y0, y1, v - .10, v + .10);
  for (let y = y0; y < y1; y += 1.65) H.box(u0, u1, y - .04, y + .04, v - .10, v + .10);
}

function terminalShell(m, H, lamp) {
  m.mat(L.MARBLE, [225, 228, 220], F.SHINY);
  H.top(-100, 100, GROUND, 0, 55, 0, 0, 120, 33);
  H.top(-44, 49, GROUND, 55, 88, 0, 0, 55, 20);
  for (const [u0, u1, v0, v1] of deck) {
    m.mat(L.CEMENT, [204, 206, 201]); H.box(u0, u1, UPPER - .44, UPPER, v0, v1, 'fblru');
    m.mat(L.MARBLE, [217, 226, 220], F.SHINY);
    H.top(u0, u1, UPPER, v0, v1, u0 * .55, v0 * .55, u1 * .55, v1 * .55);
  }
  for (const [u0, u1, v0, v1] of facade) {
    const v = (v0 + v1) / 2;
    if (u1 - u0 > 3) {
      const f = v < 1 ? H.sub((u0 + u1) / 2, v, 0, -1) : H.sub((u0 + u1) / 2, v);
      curtain(m, f, (u0 - u1) / 2, (u1 - u0) / 2, 0, .2, 4.95);
    } else {
      m.mat(L.CEMENT, [211, 217, 214]); H.box(u0, u1, .12, 12.4, v0, v1);
    }
  }
  curtain(m, H.sub(0, 0, 0, -1), -100, 100, 0, 5.7, 12.35);
  for (const [a, b] of wings) curtain(m, H, a, b, 55, 5.7, 12.35);
  curtain(m, H, -44, -8, 80, 5.7, 14.65);
  curtain(m, H, 8, 49, 80, 5.7, 14.65);
  curtain(m, H, -8, 8, 80, 8.25, 14.65);

  const rise = [[20, 13.5], [34, 14.5], [47, 15.35], [62, 15.8], [76, 15.8], [86, 15.95], [96, 16.2]];
  for (const [a, b] of [[-104, -50], [51, 104]]) roof(m, H, a, b, [[-7, 13.2], [6, 13.1], [37, 12.9], [58, 12.65]], roofMetal);
  roof(m, H, -50, 51, [[-7, 13.2], [6, 13.1], [20, 13.4]], roofMetal);
  for (let i = 0; i < 4; i++) {
    const u = -50 + i * 27;
    roof(m, H, u, u + 20, rise, roofMetal);
    if (i < 3) roof(m, H, u + 20, u + 27, rise.map(([v, h]) => [v, h - .5]), [160, 204, 197], true);
    m.mat(L.WHITE, steel);
    for (const v of [34, 78]) {
      const p = [u + 10, 10, v];
      beam(m, H, [p[0], v === 78 ? GROUND : UPPER, v], p, .48);
      beam(m, H, p, [u + 1, 15, v + 7], .22);
      beam(m, H, p, [u + 19, 15, v + 7], .22);
      beam(m, H, p, [u + 10, 15, v - 9], .22);
      m.mat(L.WHITE, [240, 245, 235], F.SIGN, 110);
      H.box(u + 1, u + 19, 13.22, 13.29, v - .09, v + .09, 'u');
      lamp(H.X(u + 10, v), 11.5, H.Z(u + 10, v), 17, [.78, .89, 1]);
      m.mat(L.WHITE, steel);
    }
  }
  m.mat(L.CEMENT, [208, 210, 199]);
  for (const [a, b] of [[-53, -8], [8, 54]]) H.box(a, b, 4.95, UPPER, 80, 87.5, 'fblrtu');
  H.q([-8, DROPOFF, 95], [8, DROPOFF, 95], [8, UPPER, 80], [-8, UPPER, 80], 0, 0, 8, 7.5);
  H.q([-8, UPPER - .45, 80], [8, UPPER - .45, 80], [8, DROPOFF - .45, 95], [-8, DROPOFF - .45, 95], 0, 0, 8, 7.5);
  for (const u of [-8, 8]) {
    beam(m, H, [u, UPPER + 1, 80], [u, DROPOFF + 1, 95], .05);
    for (let v = 81; v < 95; v += 1.3) H.box(u - .032, u + .032, dropoffY(v) - .33, dropoffY(v) + 1, v, v + .07);
  }
  for (let u = -50; u <= 50; u += 10) if (u) m.cyl(H.X(u, 86.8), .12, H.Z(u, 86.8), .38, 4.95, .38, 10);
  m.mat(L.WHITE, [213, 223, 223]);
  for (const [a, b] of [[-44, -8], [8, 49]]) H.box(a, b, 6.46, 6.56, 87.32, 87.48);
  for (let u = -44; u <= 49; u += 2) if (Math.abs(u) >= 8) H.box(u, u + .055, 5.6, 6.48, 87.32, 87.42);
  m.mat(L.METAL, steel);
  for (const u of [-22, -12, 12, 22]) H.box(u, u + .10, 5.6, 11.3, 88.78, 88.94);
  m.mat(L.AIRFIELD, [255, 255, 255], F.SIGN, 68);
  m.g = G.CUT;
  H.front(-25, 25, 8.82, 12.18, 89, .002, .505, .998, .999);
  H.sub(0, -7.05, 0, -1).front(-25, 25, 12.8, 16.15, 0, .002, .505, .998, .999);
  m.g = G.SOLID;
}

function terminalInterior(m, H, lamp) {
  for (const u of ramps) {
    const a = u - rampWidth, b = u + rampWidth;
    m.mat(L.MARBLE, [202, 211, 208], F.SHINY);
    H.q([a, GROUND, 52], [b, GROUND, 52], [b, UPPER, 18], [a, UPPER, 18], 0, 0, 4, 20);
    m.mat(L.METAL, steel);
    for (const e of [a, b]) {
      beam(m, H, [e, GROUND + 1, 52], [e, UPPER + 1, 18], .055);
      for (let v = 18; v <= 52; v += 2) H.box(e - .025, e + .025, rampHeight(v), rampHeight(v) + 1, v - .03, v + .03);
    }
  }
  for (const u of [-48, -17, 17, 48]) {
    m.mat(L.STONE, [102, 137, 133]);
    H.top(u - .24, u + .24, UPPER + .016, 32, 54, 0, 0, 1, 10);
  }
  m.mat(L.CEMENT, [175, 187, 186]); H.box(...garden.slice(0, 2), UPPER, UPPER + .6, ...garden.slice(2));
  m.mat(L.DIRT, [105, 98, 83]); H.top(-5.7, 5.7, UPPER + .62, 37.3, 46.7);
  for (const [u, v, h] of [[-4, 40, 2.2], [1.8, 43, 2.7], [4, 39, 1.75], [-2, 45, 1.5]]) {
    m.mat(L.BARK, [158, 122, 82]); m.cyl(H.X(u, v), UPPER + .6, H.Z(u, v), .12, UPPER + .60 + h, .09, 7);
    m.mat(L.WHITE, [82, 122, 66]); m.ball(H.X(u, v), UPPER + .35 + h, H.Z(u, v), .87, 10, 6);
  }

  for (const [i, [a, b, c, d]] of counters.entries()) {
    m.mat(L.METAL, [82, 159, 164]); H.box(a, b, UPPER, UPPER + 1.06, c, d);
    m.mat(L.WHITE, [187, 208, 207]); H.box(a - .06, b + .06, UPPER + 1.05, UPPER + 1.14, c - .05, d + .05);
    m.mat(L.WHITE, [52, 76, 94]); H.box(a + .24, b - .24, UPPER + 2.05, UPPER + 2.78, c + .33, c + .51);
    m.mat(L.AIRPORTSIGNS, [255, 255, 255], F.SIGN, 105);
    H.front(a + .28, b - .28, UPPER + 2.09, UPPER + 2.73, c + .515, .003, .004, .997, .123);
    const tx = (i % 8) / 8, ty = i < 8 ? .875 : i < 16 ? .75 : .625;
    H.front(a, b, UPPER + 3.06, UPPER + 3.56, d + .05, tx + .002, ty + .003, tx + .123, ty + .122);
    m.mat(L.WHITE, [164, 175, 178]);
    for (const v of [d + 2.3, d + 5, d + 7.6])
      m.cyl(H.X(a - .2, v), UPPER, H.Z(a - .2, v), .046, UPPER + .95, .046, 6);
    m.mat(L.WHITE, [115, 42, 50]);
    beam(m, H, [a - .2, UPPER + .87, d + 2.3], [a - .2, UPPER + .87, d + 7.6], .026);
  }
  for (const [a, b, c, d] of seats) {
    for (let u = a + .3; u < b - .5; u += 1.05) {
      m.mat(L.METAL, steel); H.box(u + .2, u + .38, UPPER, UPPER + .48, c + .22, d - .19);
      m.mat(L.WHITE, [81, 108, 120]); H.box(u, u + .88, UPPER + .45, UPPER + .56, c, d - .1);
      H.box(u, u + .88, UPPER + .52, UPPER + 1.02, c, c + .11);
    }
  }
  for (const [a, b, c, d] of belts) {
    m.mat(L.METAL, [157, 181, 182]); H.box(a, b, GROUND, 1, c, d);
    m.mat(L.WHITE, [48, 55, 61]); H.top(a + .18, b - .18, 1.015, c + .18, d - .18, 0, 0, 20, 4);
    m.mat(L.CONCRETE, [167, 181, 174]); H.box(a + 1.5, b - 1.5, 1, 1.29, c + 1.35, d - 1.35);
  }
  for (const [a, b, v, y, row] of [
    [-19, 19, 76, 2.65, 4], [-46, -13, 37, 9.6, 3], [15, 48, 37, 9.6, 2], [-11, 11, 11, 8.5, 1]
  ]) {
    m.mat(L.AIRPORTSIGNS, [255, 255, 255], F.SIGN, 100);
    H.front(a, b, y, y + 1.45, v, 0, row / 8 + .002, 1, (row + 1) / 8 - .002);
  }
  for (let u = -91; u < 95; u += 14) {
    m.mat(L.WHITE, [246, 245, 220], F.SIGN, 115);
    H.under(u, u + 4, UPPER - .45, 32, 32.21);
    lamp(H.X(u + 2, 33), UPPER - .7, H.Z(u + 2, 33), 13, [.86, .9, 1]);
  }
}

function passengerFacilities(m, H) {
  const [entry] = CHECKPOINT, [exit] = SECURE_EXIT;
  const partition = SECURE_WALLS[0], slots = [entry, exit];
  m.mat(L.BANKGLASS, [92, 139, 154], F.SHINY);
  H.box(partition[0], entry - 1.3, UPPER, UPPER + 3.25, 22, 22.12, 'fb');
  H.box(entry + 1.3, exit - 1.05, UPPER, UPPER + 3.25, 22, 22.12, 'fb');
  H.box(exit + 1.05, partition[1], UPPER, UPPER + 3.25, 22, 22.12, 'fb');
  for (const [a, b, v0, v1] of SECURE_WALLS.slice(1)) H.box(a, b, UPPER, UPPER + 3.25, v0, v1, 'lr');
  m.mat(L.METAL, [164, 192, 203]);
  for (let u = 10; u <= 73; u += 2.1) {
    if (slots.some(a => Math.abs(u - a) < 1.12)) continue;
    H.box(u - .035, u + .035, UPPER, UPPER + 3.26, 21.91, 22.19);
  }
  for (const [i, u] of slots.entries()) {
    const r = i ? 1.05 : 1.3;
    H.box(u - r - .17, u - r, UPPER, UPPER + 2.7, 21.65, 22.43);
    H.box(u + r, u + r + .17, UPPER, UPPER + 2.7, 21.65, 22.43);
    H.box(u - r - .17, u + r + .17, UPPER + 2.6, UPPER + 2.77, 21.65, 22.43);
  }
  const signs = [
    [TICKET_DESK[0], 32, UPPER + 2.85, 0, 3.4],
    [entry, 22.44, UPPER + 2.78, 1, 2.3],
    [exit, 21.64, UPPER + 2.78, 2, 1.4],
    ...AIRPORT_GATES.map(({ point: [u] }, i) => [u, 2, UPPER + 2.43, i + 3, 2.15])
  ];
  m.mat(L.AIRPORTOPS, [255, 255, 255], F.SIGN, 127);
  for (const [u, v, y, row, w] of signs) {
    const top = 1 - row / 8, bottom = top - .125;
    if (row === 2) H.back(u - w, u + w, y, y + .62, v, .002, bottom + .002, .998, top - .002);
    else H.front(u - w, u + w, y, y + .72, v, .002, bottom + .002, .998, top - .002);
  }
}

function bridges(m) {
  const segment = (a, b, w) => {
    const [x, z] = airfieldPoint(...a), [ex, ez] = airfieldPoint(...b), d = Math.hypot(ex - x, ez - z);
    const J = new Frame(m, x, z, (ex - x) / d, (ez - z) / d);
    m.mat(L.METAL, [202, 211, 209]);
    J.box(-w, w, 4.6, 4.98, 0, d, 'fblrtu'); J.box(-w, w, 7.15, 7.56, 0, d, 'fblrtu');
    m.mat(L.BANKGLASS, [80, 145, 149], F.SHINY);
    J.left(-w, 4.98, 7.15, 0, d); J.right(w, 4.98, 7.15, 0, d);
    m.mat(L.WHITE, [197, 216, 213]);
    for (let i = 0; i + 3 < d; i += 3) for (const u of [-w, w])
      beam(m, J, [u, 5, i], [u, 7.12, i + 3], .06);
    J.box(-w, w, 4.98, 7.15, d - .18, d, 'f');
  };
  for (const [a, b, c, d] of BRIDGE_ROOTS) {
    segment(a, b, 1.8); segment(b, c, 1.32); segment(b, d, 1.32);
    for (const [u, v] of [b, c, d]) {
      m.mat(L.CONCRETE, [196, 201, 197]);
      const [x, z] = airfieldPoint(u, v);
      m.cyl(x, .08, z, .45, 4.6, .34, 9);
    }
  }
}

export function terminalMeshes({ fin, solid, lamp }) {
  const p = terminalPoint(0, 38), m = new MB(...p, 160);
  const H = new Frame(m, ...terminalPoint(0, 0), -fz, fx);
  terminalShell(m, H, lamp);
  terminalInterior(m, H, lamp);
  passengerFacilities(m, H);
  bridges(m);
  const tower = new MB(...airfieldPoint(...TOWER), 145);
  const T = new Frame(tower, ...airfieldPoint(...TOWER), fx, fz);
  tower.mat(L.CONCRETE, [187, 197, 192]);
  T.box(-5.8, 5.8, .08, 3.2, -5.8, 5.8);
  tower.cyl(T.x, 3.2, T.z, 3.4, 28.4, 2.45, 12);
  solid(T, -5.8, 5.8, -5.8, 5.8);
  tower.mat(L.METAL, roofMetal); tower.cyl(T.x, 28.3, T.z, 2.5, 30.6, 5, 10);
  tower.mat(L.BANKGLASS, [85, 145, 145], F.SHINY); tower.cyl(T.x, 30.55, T.z, 4.7, 33.8, 5.4, 10);
  tower.mat(L.METAL, roofMetal); tower.cyl(T.x, 33.7, T.z, 5.55, 34.4, 5.2, 10);
  tower.mat(L.WHITE, [219, 225, 223]); tower.cyl(T.x, 34.3, T.z, .1, 36.45, .08, 6);
  return [fin(m, 'nha-ga-can-tho', 3400), fin(tower, 'dai-kiem-soat-can-tho', 3000)];
}
