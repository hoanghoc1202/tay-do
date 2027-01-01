import { MB, Frame, F } from './mesh.js';
import { L } from './layers.js';
import { triangulate } from './poly.js';
import { PARKING_LINES, TAXIWAYS } from './airfielddata.js';
import { terminalMeshes } from './airportterminal.js';
import { airfieldPoint, AIRFIELD_PAVING, ORIGIN, polygonRing, rect, ribbon, RUNWAY_LENGTH, TERMINAL, TERMINAL_PLAN, fx, fz } from './airfield.js';

const paints = {
  stopway: [L.ASPHALT, [112, 115, 115], .059, '#606668'],
  taxiway: [L.ASPHALT, [157, 158, 156], .058, '#898c8a'],
  apron: [L.CONCRETE, [164, 180, 191], .080, '#b7b4a7'],
  forecourt: [L.PAVE, [178, 181, 176], .052, '#969d91'],
  parking: [L.ASPHALT, [119, 124, 122], .057, '#757b78'],
  terminal: [L.CONCRETE, [198, 209, 211], .052, '#bfcdcd'],
  runway: [L.ASPHALT, [138, 143, 146], .080, '#656968']
};
const white = [238, 240, 223], yellow = [245, 193, 51];
const apronLane = rect(-366, -350, 1470, 1670);

function polygon(m, points, y) {
  const { P, T } = triangulate({ o: polygonRing(points), h: [] });
  const V = [];
  for (let i = 0; i < P.length; i += 2) {
    const a = P[i], b = P[i + 1], [x, z] = airfieldPoint(a, b);
    V.push(m.v(x, y, z, 0, 1, 0, a * .13, b * .13));
  }
  for (let i = 0; i < T.length; i += 3) m.tri(V[T[i]], V[T[i + 2]], V[T[i + 1]]);
}
function meshFor(points) {
  const X = points.map(p => p[0]), Z = points.map(p => p[1]);
  const p = airfieldPoint((Math.min(...X) + Math.max(...X)) / 2, (Math.min(...Z) + Math.max(...Z)) / 2);
  const r = Math.max(...points.map(a => {
    const [x, z] = airfieldPoint(...a);
    return Math.max(Math.abs(x - p[0]), Math.abs(z - p[1]));
  }));
  return new MB(...p, Math.min(170, Math.floor(31000 / Math.max(1, r))));
}
function mark(m, points, width, color, y = .108) {
  m.mat(L.WHITE, color, F.WET);
  polygon(m, ribbon(points, width / 2), y);
}
function surface(m, points, kind, offset = 0) {
  const [layer, color, y] = paints[kind];
  m.mat(layer, color, F.WET | F.ROAD);
  polygon(m, points, y + offset);
}
const paintRect = (H, a, b, c, d, y = .112) => H.top(a, b, y, c, d);

export function drawAirportMap(g, X, Z) {
  const fill = (points, kind) => {
    g.fillStyle = paints[kind][3];
    g.beginPath();
    for (const [i, uv] of points.entries()) {
      const [x, z] = airfieldPoint(...uv);
      i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z));
    }
    g.closePath();
    g.fill();
  };
  for (const [p, k] of AIRFIELD_PAVING) fill(p, k);
  fill(rect(-22.5, 22.5, 0, RUNWAY_LENGTH), 'runway');
  fill(apronLane, 'parking');
  const [u, v] = TERMINAL;
  fill(rect(u - 135, u - 43, v - 92, v + 92), 'forecourt');
  fill(rect(u - 112, u - 57, v - 67, v + 67), 'parking');
  const outline = [];
  for (let i = 0; i < TERMINAL_PLAN.length; i += 2) outline.push([u + TERMINAL_PLAN[i + 1], v + TERMINAL_PLAN[i]]);
  fill(outline, 'terminal');
}

export function airportMeshes({ fin, lamp }, buffer) {
  const list = [];
  // Small meshes retain centimetre precision and can be culled individually.
  for (let v = 0, i = 0; v < RUNWAY_LENGTH; v += 250, i++) {
    const end = Math.min(v + 250, RUNWAY_LENGTH);
    const p = rect(-22.5, 22.5, v, end), m = meshFor(p);
    const H = new Frame(m, ...ORIGIN, fx, fz);
    surface(m, p, 'runway');
    m.mat(L.WHITE, white, F.WET);
    for (const side of [-1, 1]) paintRect(H, side * 21 - .38, side * 21 + .38, v, end);
    for (let t = Math.max(108, Math.ceil(v / 54) * 54); t < Math.min(end, RUNWAY_LENGTH - 93); t += 54)
      paintRect(H, -.42, .42, t, t + 26);
    if (!i || end === RUNWAY_LENGTH) {
      const first = !i, dir = first ? 1 : -1;
      const T = new Frame(m, ...airfieldPoint(0, first ? 0 : RUNWAY_LENGTH), dir * fx, dir * fz);
      for (const side of [-1, 1]) {
        for (const u of [3, 6, 9, 12, 15, 18]) paintRect(T, side * u - .82, side * u + .82, 6, 35);
        paintRect(T, side * 10 - 1.1, side * 10 + 1.1, 150, 168);
        paintRect(T, side * 11 - 3, side * 11 + 3, 245, 274);
      }
      m.mat(L.AIRFIELD, [255, 255, 255]);
      T.top(-6, 6, .127, 47, 66, first ? .002 : .502, .002, first ? .498 : .998, .498);
      for (let u = -21; u <= 21; u += 3.5) {
        m.mat(L.WHITE, [118, 241, 150], F.SIGN, 180);
        m.cyl(T.X(u, .7), .085, T.Z(u, .7), .17, .205, .13, 6);
      }
    }
    m.mat(L.WHITE, [245, 238, 208], F.SIGN, 165);
    for (let t = v + 15; t < end; t += 52)
      for (const u of [-23.4, 23.4]) m.cyl(H.X(u, t), .065, H.Z(u, t), .23, .195, .15, 6);
    list.push(fin(m, 'duong-bang-' + i, 4000));
  }

  for (const [i, [p, kind]] of AIRFIELD_PAVING.entries()) {
    const m = meshFor(p);
    surface(m, p, kind, kind === 'taxiway' ? (i % 8) * .001 : 0);
    list.push(fin(m, 'mat-duong-san-bay-' + i, 3500));
  }
  for (const [i, [width, path]] of TAXIWAYS.entries()) {
    const m = meshFor(path);
    // Keep the approach curves off the runway paint.
    const taxi = path.filter(([u]) => u < -25);
    if (taxi.length < 2) continue;
    mark(m, taxi, .24, yellow);
    m.mat(L.WHITE, [84, 142, 243], F.SIGN, 160);
    for (let j = 1; j < taxi.length; j++) {
      const [u, v] = taxi[j], [a, b] = taxi[j - 1], d = Math.hypot(u - a, v - b);
      if (d < 18) continue;
      const count = Math.ceil(d / 36);
      for (let k = 0; k < count; k++) for (const side of [-1, 1]) {
        const t = (k + .5) / count, w = side * width / 2;
        const [x, z] = airfieldPoint(a + (u - a) * t - (v - b) / d * w, b + (v - b) * t + (u - a) / d * w);
        m.cyl(x, .07, z, .15, .22, .11, 6);
      }
    }
    list.push(fin(m, 'den-duong-lan-' + i, 2500));
  }

  const a = new MB(...airfieldPoint(-316, 1450), 105), A = new Frame(a, ...ORIGIN, fx, fz);
  surface(a, apronLane, 'taxiway', .031);
  a.mat(L.WHITE, [177, 176, 167], F.WET);
  for (let v = 1200; v < 1665; v += 10) paintRect(A, -349, v < 1510 ? -185 : -250, v, v + .052, .092);
  PARKING_LINES.forEach((points, i) => {
    mark(a, points, .25, yellow);
    const [u, v] = points.reduce((x, y) => y[0] < x[0] ? y : x);
    a.mat(L.WHITE, yellow);
    paintRect(A, u + 3.6, u + 3.87, v - 2.2, v + 2.2);
    a.mat(L.AIRPORTSIGNS, [255, 255, 255]);
    A.top(u - 1, u + 1, .118, v - 1.1, v + 1.1, i / 8 + .002, .502, (i + 1) / 8 - .002, .623);
  });
  a.mat(L.WHITE, white);
  for (let v = 1472; v < 1668; v += 7) paintRect(A, -358.15, -357.85, v, v + 3);
  a.mat(L.METAL, [155, 168, 170]);
  for (const v of [1253, 1370, 1480, 1565, 1665]) {
    const [x, z] = airfieldPoint(-349, v);
    a.cyl(x, .08, z, .33, 18.08, .18, 9);
    a.mat(L.WHITE, [242, 240, 218], F.SIGN, 195);
    A.box(-350.3, -347.7, 17.8, 18.24, v - .23, v + .23);
    lamp(x, 17.8, z, 42, [.89, .92, 1]);
    a.mat(L.METAL, [155, 168, 170]);
  }
  list.push(fin(a, 'san-do-can-tho', 2800));

  list.push(...terminalMeshes({ fin, lamp }, buffer));
  return list;
}
