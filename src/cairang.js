// OSM supplies geography; boats, produce and small props are a visual simulation.
import { M } from './models.js';
import { L } from './layers.js';
import { F, G, Frame } from './mesh.js';
import { hash, segDist } from './util.js';

const contains = (x, z, points) => {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i], b = points[j];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
};
export function caiRangDistrict(city, x, z) {
  return city.h.caiRang?.districts.find(d => d.rings.some(r => contains(x, z, r)))?.name || '';
}
export function caiRangNeighborhood(city, x, z) {
  return city.h.caiRang?.focusAreas?.find(d => d.rings.some(r => contains(x, z, r)))?.name || '';
}
export const CAI_RANG_ROADS = ['Lý Thái Tổ', 'Trần Văn Trà', 'Nguyễn Ngọc Bích', 'Hoàng Thế Thiện', 'Võ Nguyên Giáp', 'Đường Nam Sông Hậu', 'Quốc lộ 1', 'Quốc lộ 61C', 'Quang Trung', 'Võ Tánh', 'Nguyễn Việt Dũng', 'Trần Chiên', 'Lê Bình', 'Nguyễn Thị Sáu', 'Nguyễn Văn Quy', 'Bùi Quang Trinh', 'Nguyễn Văn Quang', 'Trần Hưng Đạo'];
export function caiRangWater(city, x, z, margin = 0) {
  const t = city.tileOf(x, z);
  for (const water of city.tW[t] || []) {
    let wet = false;
    for (const r of water.rings) {
      const points = Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]]);
      if (contains(x, z, points)) wet = !wet;
    }
    if (!wet) continue;
    if (margin) {
      let close = false;
      for (const r of water.rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
        if (segDist(x, z, r[j], r[j + 1], r[i], r[i + 1]) < margin) { close = true; break; }
      if (close) continue;
    }
    return true;
  }
  return false;
}
export function caiRangAdorn(city) {
  const data = city.h.caiRang;
  if (!data) return;
  const piersByTile = new Map(), boatsByTile = new Map();
  for (const p of data.piers) {
    const xs = p.points.map(p => p[0]), zs = p.points.map(p => p[1]);
    const x0 = Math.floor((Math.min(...xs) - p.width - city.X0) / city.T), x1 = Math.floor((Math.max(...xs) + p.width - city.X0) / city.T);
    const z0 = Math.floor((Math.min(...zs) - p.width - city.Z0) / city.T), z1 = Math.floor((Math.max(...zs) + p.width - city.Z0) / city.T);
    for (let z = Math.max(0, z0); z <= Math.min(city.NZ - 1, z1); z++) for (let x = Math.max(0, x0); x <= Math.min(city.NX - 1, x1); x++) {
      const t = z * city.NX + x;
      if (!piersByTile.has(t)) piersByTile.set(t, []);
      piersByTile.get(t).push(p);
    }
  }
  city.caiRang = { piersByTile, boatsByTile };
  if (data.bank) {
    const bank = data.bank, xs = bank.lot.map(p => p[0]), zs = bank.lot.map(p => p[1]);
    city.special.push({ bare: true, bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], fn: (x, z) => contains(x, z, bank.lot) });
  }
  const pier = city.places.pier, edge = city.places.pierEdge;
  const onPier = (x, z, inset = 0) => (piersByTile.get(city.tileOf(x, z)) || []).some(p => p.area ? contains(x, z, p.points)
    : p.points.some((b, i) => i && segDist(x, z, ...p.points[i - 1], ...b) < Math.max(.2, p.width / 2 - inset)));
  city.places.pier = (x, z) => onPier(x, z) ? .16 : pier(x, z);
  city.places.pierEdge = (x, z, r) => onPier(x, z) ? !onPier(x, z, r) : edge(x, z, r);
  // Stable moorings follow the actual mapped river centreline at the market.
  const route = data.riverRoutes.find(r => r.name === 'Sông Cần Thơ' && r.points.some(p => Math.hypot(p[0] - data.market[0], p[1] - data.market[1]) < 500));
  const boats = city.caiRang.boats = [];
  if (route) {
    let along = 0;
    for (let i = 1; i < route.points.length; i++) {
      const a = route.points[i - 1], b = route.points[i], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      if (len < .1) continue;
      for (let s = along; s < len; s += 29) {
        const cx = a[0] + dx * s / len, cz = a[1] + dz * s / len;
        if (Math.hypot(cx - data.market[0], cz - data.market[1]) > 410) continue;
        for (const side of [-1, 1]) {
          const d = side * (17 + hash(Math.round(cx), side) * 17), x = cx + dz / len * d, z = cz - dx / len * d;
          const yaw = Math.atan2(dx, dz) + (side < 0 ? Math.PI : 0);
          // Check the bow and stern too; a wet centre does not guarantee a boat fits.
          if (![[-8, 0], [8, 0], [0, -2.5], [0, 2.5]].every(([u, v]) => caiRangWater(city, x + dx / len * u + dz / len * v, z + dz / len * u - dx / len * v, 2))) continue;
          boats.push({ x, z, yaw, seed: Math.floor(hash(x, z) * 253), small: hash(z, x) < .25 });
        }
      }
      along = ((along - len) % 29 + 29) % 29;
    }
  }
  for (const boat of boats) {
    const t = city.tileOf(boat.x, boat.z);
    if (!boatsByTile.has(t)) boatsByTile.set(t, []);
    boatsByTile.get(t).push(boat);
  }
}
export function caiRangTile(city, t, m, lod, inst, lights) {
  const data = city.h.caiRang;
  if (!data) return;
  if (data.bank && city.tileOf(data.bank.x, data.bank.z) === t) bankBuilding(data.bank, m, lod, inst, lights);
  for (const p of city.caiRang?.piersByTile.get(t) || []) {
    // Tile-local strips avoid overflowing the renderer's 16-bit vertex coordinates.
    const points = p.area ? [...p.points, p.points[0]] : p.points;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(len / 4));
      if (len < .05) continue;
      for (let k = 0; k < n; k++) {
        const x = a[0] + dx * (k + .5) / n, z = a[1] + dz * (k + .5) / n;
        if (city.tileOf(x, z) !== t) continue;
        const frame = new Frame(m, x, z, dx / len, dz / len), half = p.area ? .4 : p.width / 2;
        m.g = G.SOLID; m.mat(L.CONCRETE, [175, 166, 146], F.WET);
        frame.box(-half, half, -.14, .16, -len / n / 2 - .01, len / n / 2 + .01);
        if (!lod) { m.mat(L.CEMENT, [130, 123, 108], F.WET); frame.box(-.12, .12, -2.6, -.14, -.12, .12); }
      }
    }
    if (p.area) {
      // Fill the mapped pier deck, including concave outlines, in its own tiles.
      const x0 = city.X0 + t % city.NX * city.T, z0 = city.Z0 + Math.floor(t / city.NX) * city.T;
      const step = lod ? 2 : 1;
      m.mat(L.CONCRETE, [175, 166, 146], F.WET);
      for (let z = z0; z < z0 + city.T; z += step) for (let x = x0; x < x0 + city.T; x += step)
        if (contains(x + step / 2, z + step / 2, p.points)) new Frame(m, x, z, 0, 1).top(0, step, .16, 0, step);
    }
  }
  for (const boat of city.caiRang?.boatsByTile.get(t) || []) {
    if (city.tileOf(boat.x, boat.z) !== t) continue;
    const { x, z, yaw, seed, small } = boat;
    inst.push(small ? M.SAMPAN : M.GHE, x, -1.3, z, yaw, 1, 0xffffff, seed);
    if (lod) continue;
    const frame = new Frame(m, x, z, Math.sin(yaw), Math.cos(yaw));
    // Bamboo cay beo displays the kind of produce sold by this boat.
    m.g = G.SOLID; m.mat(L.BARK, [190, 170, 100]);
    frame.box(-.84, -.78, -.5, small ? 2.3 : 3.7, -1.8, -1.73);
    frame.box(-.8, .6, small ? 2.0 : 3.4, small ? 2.05 : 3.45, -1.8, -1.74);
    const col = [0xdaa22f, 0x5b962e, 0xd17427, 0x6eaa39][seed % 4];
    inst.push(M.BASKET, x, -.33, z, yaw, small ? .9 : 1.5, col, seed);
    for (let k = 0; k < (small ? 3 : 12); k++) {
      const u = (k % 3 - 1) * .45, v = (Math.floor(k / 3) - 1) * .6;
      inst.push(M.TRAI, frame.X(u, v), -.22 + (k % 2) * .06, frame.Z(u, v), yaw, 1.2, col, seed);
    }
    inst.push(M.TRAI, frame.X(.45, -1.77), small ? 1.83 : 3.23, frame.Z(.45, -1.77), 0, 1.8, col, seed);
  }
}

const GLYPHS = {
  N: [[[0, 0], [0, 1], [.7, 0], [.7, 1]]],
  A: [[[0, 0], [.35, 1], [.7, 0]], [[.15, .4], [.55, .4]]],
  M: [[[0, 0], [0, 1], [.35, .45], [.7, 1], [.7, 0]]],
  B: [[[0, 0], [0, 1], [.5, 1], [.7, .85], [.7, .65], [.5, .5], [0, .5]], [[.5, .5], [.7, .35], [.7, .15], [.5, 0], [0, 0]]],
  K: [[[0, 0], [0, 1]], [[.7, 1], [0, .45], [.7, 0]]]
};
// Plain geometric letters, not a copied logo or a downloaded font/texture.
function bankLetters(frame, y, z, width, height) {
  const text = 'NAM A BANK', step = width / text.length;
  for (let i = 0; i < text.length; i++) for (const path of GLYPHS[text[i]] || []) for (let j = 1; j < path.length; j++) {
    const a = path[j - 1], b = path[j], x0 = -width / 2 + i * step + a[0] * step, x1 = -width / 2 + i * step + b[0] * step;
    const y0 = y + a[1] * height, y1 = y + b[1] * height, l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * .12, ny = (x1 - x0) / l * .12;
    frame.q([x0 - nx, y0 - ny, z], [x1 - nx, y1 - ny, z], [x1 + nx, y1 + ny, z], [x0 + nx, y0 + ny, z]);
    frame.q([x0 + nx, y0 + ny, z - .08], [x1 + nx, y1 + ny, z - .08], [x1 - nx, y1 - ny, z - .08], [x0 - nx, y0 - ny, z - .08]);
  }
}
function bankBuilding(bank, m, lod, inst, lights) {
  const [fx, fz] = bank.front, w = bank.podiumWidth, d = bank.podiumDepth, tw = bank.towerWidth, td = bank.towerDepth;
  const frame = new Frame(m, bank.x + fx * d / 2, bank.z + fz * d / 2, fx, fz), base = 8.6, top = base + (bank.floors - bank.podiumFloors) * 3.4;
  m.g = G.SOLID; m.mat(L.STONE, [216, 216, 208], F.WET);
  frame.box(-w / 2, w / 2, .16, base, -d, 0);
  m.mat(L.BANKGLASS, [90, 102, 101], F.SHINY);
  frame.front(-w / 2 + 1, w / 2 - 1, .6, base - .7, .035);
  frame.left(-w / 2 - .025, .6, base - .7, -d + 1, -1);
  m.mat(L.STONE, [228, 228, 220], F.WET);
  for (let x = -w / 2; x <= w / 2; x += w / 8) frame.box(x - .32, x + .32, .16, base, -.45, .2);
  frame.box(-w / 2, w / 2, 4.25, 4.55, -.2, .15);
  // Tower set back from the two-storey podium: gold-grey glazing with pale bands.
  const front = -3.2;
  m.mat(L.BANKGLASS, [196, 193, 150], F.SHINY | F.WET);
  frame.box(-tw / 2, tw / 2, base, top, front - td, front);
  m.mat(L.METAL, [211, 217, 216], F.SHINY);
  for (let y = base; y <= top + .01; y += 3.4) {
    frame.box(-tw / 2 - .15, tw / 2 + .15, y, y + .17, front - td - .15, front + .15, 'fblr');
  }
  if (!lod) {
    m.mat(L.METAL, [184, 183, 160], F.SHINY);
    for (let x = -tw / 2; x <= tw / 2; x += tw / 20) {
      frame.box(x - .045, x + .045, base, top, front - .01, front + .07, 'flrt');
      frame.box(x - .045, x + .045, base, top, front - td - .07, front - td + .01, 'blrt');
    }
    for (let z = front - td; z <= front; z += td / 18) {
      frame.box(-tw / 2 - .07, -tw / 2 + .01, base, top, z - .045, z + .045, 'fblt');
      frame.box(tw / 2 - .01, tw / 2 + .07, base, top, z - .045, z + .045, 'fbrt');
    }
    m.mat(L.WHITE, [58, 80, 172], F.SIGN, 110);
    for (const x of [-tw / 2 - .18, tw / 2 + .18]) frame.box(x - .035, x + .035, base, top, front - .05, front + .08);
  }
  m.mat(L.CEMENT, [213, 216, 207]);
  frame.box(-tw / 2 - .25, tw / 2 + .25, top, top + .45, front - td - .25, front + .25);
  m.mat(L.WHITE, [242, 211, 100], F.SIGN, 150);
  frame.box(-tw / 2 - .27, tw / 2 + .27, top + .26, top + .38, front - td - .27, front + .27, 'fblr');
  m.mat(L.WHITE, [237, 193, 64], F.SIGN | F.LIT, 100);
  bankLetters(frame, top + .55, front, tw * .88, 2.3);
  bankLetters(frame, 5.65, .1, 20, 1.35);
  m.mat(L.METAL, [173, 181, 176], F.SHINY);
  frame.box(-5.5, 5.5, 3.1, 3.35, -.1, 2.8);
  m.mat(L.CONCRETE, [197, 192, 177], F.WET);
  frame.box(-6, 6, 0, .18, 0, 3.2);
  if (!lod) {
    for (const u of [-21, -14, 14, 21]) inst.push(M.PLANTER, frame.X(u, 2), .12, frame.Z(u, 2), Math.atan2(fx, fz), 1.15, 0xffffff, 17);
    for (const u of [-18, 18]) {
      inst.push(M.CAU, frame.X(u, 4), .12, frame.Z(u, 4), 0, .9, 0xffffff, 20);
      lights.push(frame.X(u, 1.5), 4, frame.Z(u, 1.5), 1, .84, .48, 16, 1);
    }
  }
}
