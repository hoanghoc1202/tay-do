import { area, inside } from './poly.js';
import { APRONS, TAXIWAYS } from './airfielddata.js';

// Published threshold coordinates, projected in the city datum (tools/build-map.mjs).
const project = (lat, lon) => [(lon - 105.788) * 109618, (10.0335 - lat) * 110574];
export const ORIGIN = project(10 + 4 / 60 + 37.01 / 3600, 105 + 41 / 60 + 51.48 / 3600);
const end = project(10 + 5 / 60 + 25.80 / 3600, 105 + 43 / 60 + 16.82 / 3600);
const dx = end[0] - ORIGIN[0], dz = end[1] - ORIGIN[1];
export const RUNWAY_LENGTH = 3000;
export const fx = dx / Math.hypot(dx, dz), fz = dz / Math.hypot(dx, dz);
export const runwayYaw = Math.atan2(fx, fz);
export const airfieldPoint = (u, v) => [ORIGIN[0] + u * fz + v * fx, ORIGIN[1] - u * fx + v * fz];
export function airfieldLocal(x, z) {
  const a = x - ORIGIN[0], b = z - ORIGIN[1];
  return [a * fz - b * fx, a * fx + b * fz];
}
export const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

// The Blender model uses X along the runway and Y toward the apron.
export const TERMINAL = [-407, 1570];
export const terminalPoint = (x, y) => airfieldPoint(TERMINAL[0] + y, TERMINAL[1] + x);
export function terminalLocal(x, z) {
  const [u, v] = airfieldLocal(x, z);
  return [v - TERMINAL[1], u - TERMINAL[0]];
}
export const TERMINAL_CENTER = terminalPoint(0, 0);
export const TERMINAL_PLAN = [-100, -18, -47, -18, -47, -43, 47, -43, 47, -18, 100, -18, 100, 37, -100, 37];
const standAlong = [1506, 1610, 1658];
export const STANDS = standAlong.map(v => airfieldPoint(-302, v));
export const STAND_YAW = runwayYaw + Math.PI / 2;
export const APRON_Y = .08;
export const AIRFIELD_BOUNDS = [-10160, -6510, -7050, -4600];
const inBounds = (x, z) => x >= AIRFIELD_BOUNDS[0] && x <= AIRFIELD_BOUNDS[2] && z >= AIRFIELD_BOUNDS[1] && z <= AIRFIELD_BOUNDS[3];

export const AIRPORT_SPOT = {
  id: 'san-bay', name: 'Sân bay Cần Thơ', sub: 'Bình Thủy · Sân đỗ và máy bay',
  at: [...airfieldPoint(-305.6, standAlong[0] + 5.8), ...STANDS[0], 2], m: STANDS[0]
};
export const TERMINAL_SPOT = {
  id: 'san-bay-nha-ga', name: 'Nhà ga sân bay Cần Thơ', sub: 'Bình Thủy · Sảnh đến và sảnh đi',
  at: [...terminalPoint(32, -46.5), ...terminalPoint(32, -30), 2], m: TERMINAL_CENTER
};

// A mitered ribbon keeps the surface, painted guidance and map geometry aligned.
export function ribbon(points, width) {
  const normals = points.slice(1).map(([x, z], i) => {
    const dx = x - points[i][0], dz = z - points[i][1], d = Math.hypot(dx, dz);
    return [-dz / d, dx / d];
  });
  const side = k => points.map(([x, z], i) => {
    const a = normals[Math.max(0, i - 1)], b = normals[Math.min(i, normals.length - 1)];
    const d = k * width / Math.max(.6, 1 + a[0] * b[0] + a[1] * b[1]);
    return [x + (a[0] + b[0]) * d, z + (a[1] + b[1]) * d];
  });
  return [...side(1), ...side(-1).reverse()];
}

const taxi = TAXIWAYS.map(([width, points]) => ribbon(points, width / 2));
const stopways = [rect(-22.5, 22.5, -150, 0), rect(-22.5, 22.5, RUNWAY_LENGTH, RUNWAY_LENGTH + 150)];
export const AIRFIELD_PAVING = [
  ...stopways.map(points => [points, 'stopway']),
  ...taxi.map(points => [points, 'taxiway']),
  ...APRONS.map(points => [points, 'apron'])
];
const pavement = AIRFIELD_PAVING.map(([p]) => p.flat());
const runway = (u, v, margin = 0) => Math.abs(u) <= 22.5 + margin && v >= -margin && v <= RUNWAY_LENGTH + margin;
const campus = (u, v) => u >= -615 && u <= -354 && v >= 1338 && v <= 1785;

export function airfieldContains(x, z) {
  if (!inBounds(x, z)) return false;
  const [u, v] = airfieldLocal(x, z);
  return runway(u, v, 4) || campus(u, v) || pavement.some(p => inside(u, v, p));
}
export function airfieldClear(x, z) {
  if (!inBounds(x, z)) return false;
  const [u, v] = airfieldLocal(x, z);
  // Mown grass between the civil pavements and along the runway strip.
  return runway(u, v, 68) || u > -375 && u <= 0 && v > 1160 && v < 1720 ||
    u > -348 && u <= 0 && v > 2370 && v < 3110 || airfieldContains(x, z);
}
export function airportPavementFloor(x, z) {
  if (!inBounds(x, z)) return null;
  const [u, v] = airfieldLocal(x, z);
  return runway(u, v) || pavement.some(p => inside(u, v, p)) ? APRON_Y : null;
}

export function airportReplacesBuilding(x, z) {
  if (!inBounds(x, z)) return false;
  const [u, v] = airfieldLocal(x, z);
  const a = v - TERMINAL[1], b = u - TERMINAL[0];
  return Math.abs(u + 401) < 14 && Math.abs(v - 1430) < 14 ||
    a >= -102 && a <= 102 && b >= -137 && b <= 38 ||
    a >= 139 && a <= 173 && b >= -41 && b <= -9;
}

// triangulate expects a counter-clockwise ring in its 2D coordinate system.
export function polygonRing(points) {
  const r = points.flat();
  return area(r) >= 0 ? r : points.slice().reverse().flat();
}
