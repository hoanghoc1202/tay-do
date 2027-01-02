// Ground plan of the big city landmarks: which map buildings they replace, where the forecourts are paved, where trees, lamps and benches stand.
import { parkCar, parkBike } from './fleet.js';
import { segDist, hash } from './util.js';
import { M } from './models.js';
import { GK } from './gokit.js';
import { XUAN_THUY_FOOTPRINT, XUAN_THUY_PAVING, xuanThuyPoint } from './xuanthuy.js';
import { HANG_DUA, HANG_DUA_POLYGON, hangDuaPoint } from './hangdua.js';
import { NGUYEN_KIM_PLOT } from './nguyenkim.js';
import { CAMP_PLOT } from './camp.js';
import { SPORTS, SPORTS_SITES, sportPoint } from './sports.js';
import { LOCAL_VENUES, VENUE_SITES, venuePoint } from './localvenues.js';
import { CORNER_SITES } from './cornerdata.js';
const pip = (x, z, p) => {
  let c = false;
  for (let i = 0, n = p.length, j = n - 2; i < n; j = i, i += 2)
    if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c;
};
export const sd = (x, z, p) => {
  let d = 1e9;
  for (let i = 0, n = p.length, j = n - 2; i < n; j = i, i += 2)
    d = Math.min(d, segDist(x, z, p[j], p[j + 1], p[i], p[i + 1]));
  return pip(x, z, p) ? -d : d;
};
const bbox = (p, g = 0) => {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (let i = 0; i < p.length; i += 2) {
    a = Math.min(a, p[i]);
    c = Math.max(c, p[i]);
    b = Math.min(b, p[i + 1]);
    d = Math.max(d, p[i + 1]);
  }
  return [a - g, b - g, c + g, d + g];
};
export const oval = (cx, cz, ux, uz, L, R, n = 14, dx = 0) => {
  const p = [];
  for (const s of [1, -1])
    for (let i = 0; i <= n; i++) {
      const t = -Math.PI / 2 + i / n * Math.PI, u = s * (L + R * Math.cos(t)) , v = s * R * Math.sin(t);
      p.push(cx + ux * u - uz * v, cz + uz * u + ux * v);
    }
  return p;
};
// stadium axis, park axis
export const ST = { x: 105.5, z: -1720, ux: .2, uz: .98 },
  PARK = { gate: [-661, 191.2], fx: .6749, fz: .7379, statue: [-765.6, 76], ring: [-836.5, -4.5] };
export const GUITAR = [-740.7, 102.3, -730, 95.4, -721.2, 95, -711.1, 100.1, -707.1, 107.7, -706.5, 115.4, -702.2, 123.1, -695, 127.1, -690, 133.3, -689.7, 140.6, -691.3, 145.7, -695.2, 148.8, -697.2, 150.4, -699.9, 152.3, -705.3, 156.8, -712, 158.3, -717.1, 156.6, -720.7, 152.1, -723.8, 147.3, -723.8, 144.6, -727.2, 140.9, -733, 139.1, -739.4, 138.1, -745, 135.8, -749.2, 132.2, -751.2, 126, -750.8, 118.3, -748.1, 110.8];
export const NECK = [-725.3, 116.2, -711.7, 131.1, -706.8, 132.1, -704.3, 135.7, -704.3, 139.4, -695.2, 148.8, -681.8, 163.3, -680, 162.4, -665.5, 179, -672.5, 185.7, -687.7, 168.4, -686.5, 166.9, -699.9, 152.3, -709.4, 142.6, -713.3, 141.9, -716, 138.9, -716.3, 135, -729.9, 120.4],
  BRIDGE = [-723.4, 108, -719.8, 111.6, -734.7, 124.4, -738.3, 121.1];
const HV = [-956.6, -1377.6, -915.3, -1336.1, -911.3, -1325.7, -916, -1314.7, -934.5, -1296.8, -984.8, -1350.2],
  XK = [-1431.3, 937.8, -1391.8, 982.3, -1475.6, 1056.1, -1513.3, 1013.8],
  LM = [-2289.1, -1063, -2246.3, -1019.1, -2311.2, -962.2, -2351.6, -1007.3];
const GO = [-321.2, 2055, -314.4, 2080.4, -318.2, 2081.5, -309, 2109.9, -306.4, 2108.4, -297.6, 2138.1, -300.3, 2138.8, -297.7, 2147.4, -335.9, 2160.4, -336.7, 2162.4, -365, 2170.6, -367.3, 2168.3, -414.3, 2182, -417.3, 2172.1, -434.6, 2178.1, -442.5, 2165.4, -445.1, 2147.9, -426.7, 2141.4, -433.8, 2115.4, -438.2, 2116.6, -445.1, 2091.3];
const BT = [-150.6, -189, -137.2, -184.7, -135.9, -189.4, -120.8, -185.2, -122.1, -180.2, -107.2, -175.9, -112.3, -139, -146.3, -143.9, -143.2, -167.9, -155.1, -171.8],
  MT = [265.6, -1039.3, 292.5, -994.3, 240.5, -963.6, 213.6, -1008.5],
  RC = [-1907.3, 361.6, -1881.9, 382.5, -1908.9, 414.8, -1934.6, 393.8],
  HL = [-1813.1, 329.5, -1783, 357, -1818.1, 399.5, -1849.3, 375],
  RUA = [-2056.9, 465.2, -2031.8, 446.5, -2029.7, 445.3, -2020.3, 447.8, -2013.5, 451.8, -2010.6, 459.4, -2013.2, 462.8, -2027.8, 487.9, -2045.2, 496.2, -2059.3, 498, -2065.6, 485.6];
export const POLY = { HV, XK, LM, GO, BT, MT, RC, HL, RUA };
const parkP = [-674, 214.9, -630, 174.8, -712.6, 83.3, -730, 64, -775, 104, -757, 124.5],
  parkIn = [-672.5, 208, -636.5, 175, -713.5, 89.5, -731, 71, -767.5, 104.5, -750, 123.5];
const stad = oval(ST.x, ST.z, ST.ux, ST.uz, 42, 60);
// p polygon, g grow: clear = houses go away, pave = tiled forecourt, bare = no wild trees, block = you cannot walk through
const SITE = [
  ...SPORTS_SITES,
  ...VENUE_SITES,
  ...CORNER_SITES,
  { clear: [CAMP_PLOT, .5], pave: [CAMP_PLOT, 0], bare: [CAMP_PLOT, .5], replaceShapes: true },
  {clear:[NGUYEN_KIM_PLOT,.05],bare:[NGUYEN_KIM_PLOT,.1],replaceShapes:true},
  { clear: [HANG_DUA_POLYGON, .05], pave: [HANG_DUA_POLYGON, 0], bare: [HANG_DUA_POLYGON, .1], replaceShapes: true },
  { clear: [XUAN_THUY_FOOTPRINT, .2], pave: [XUAN_THUY_PAVING, 0], bare: [XUAN_THUY_PAVING, .2], replaceShapes: true },
  {
    G: XK,
    clear: [[-1445, 922, -1543, 1009, -1473, 1078, -1475.6, 1056.1, -1513.3, 1013.8, -1431.3, 937.8, -1426, 938], 1],
    pave: [[-1443, 921, -1545, 1011, -1473, 1080, -1473.6, 1054.1, -1511.3, 1013.8, -1431.3, 939.8, -1424, 938], 0],
    block: XK
  },
  { G: HV, clear: [HV, 13], pave: [HV, 12], block: HV },
  {
    G: LM,
    clear: [[-2351.6, -1007.3, -2311.2, -962.2, -2300, -958, -2338, -924, -2384, -978], 5],
    pave: [[-2347, -1010, -2307, -965, -2303, -958, -2338, -926, -2385, -979], 0],
    block: LM
  },
  {
    G: GO,
    clear: [GO, 9],
    pave: [[-316, 2056, -247, 2040, -221, 2106, -250, 2140, -290, 2156, -302, 2150, -311, 2110], 0],
    block: GO
  },
  {
    G: BT,
    clear: [[-163, -209, -97, -192, -104, -172, -155, -186], 1.5],
    pave: [[-160, -206, -98, -190, -105, -174, -152, -187], 0],
    block: BT
  },
  {
    G: MT,
    clear: [[213, -1008, 240, -963, 292, -994, 298, -980, 294, -948, 270, -938, 240, -944, 206, -998], 2],
    pave: [[240, -962, 250, -944, 272, -939, 291, -948, 298, -972, 294, -994], 0],
    block: MT
  },
  {
    G: RC,
    clear: [RC, 5],
    pave: [[-1912, 366, -1905, 357, -1878, 379, -1886, 389], 1],
    block: RC,
    bare: [[-1912, 362, -1882, 385, -1850, 352, -1880, 322], 0]
  },
  {
    G: HL,
    clear: [HL, 5],
    pave: [[-1815, 332, -1808, 324, -1776, 351, -1783, 360], 0],
    block: HL,
    bare: [[-1818, 330, -1782, 362, -1762, 342, -1795, 314], 0]
  },
  { G: RUA, clear: [RUA, 4], pave: [[-2036, 451, -2010, 463, -1996, 440, -2016, 428], 0], block: RUA },
  { clear: [stad, 14], bare: [stad, 26], ST: 1 },
  { clear: [[0, -1745, 36, -1751, 62, -1650, 22, -1638], 8], bare: [[-8, -1745, 36, -1751, 62, -1650, 12, -1632], 6] },
  { clear: [parkP, 0], pave: [parkIn, 0], bare: [parkP, 0] },
  {
    pave: [oval(-836.5, -4.5, 1, 0, 0, 16.5), 0],
    bare: [oval(-836.5, -4.5, 1, 0, 0, 19), 0],
    clear: [oval(-836.5, -4.5, 1, 0, 0, 24), 0]
  },
  { pave: [oval(-765.6, 76, 1, 0, 0, 11), 0], bare: [oval(-765.6, 76, 1, 0, 0, 13), 0] },
  {
    bare: [[-1757, 340, -1732, 352, -1771, 401, -1796, 386], 0],
    clear: [[-1757, 330, -1722, 356, -1771, 408, -1796, 386], 2]
  }
];
export function sites(city) {
  const skip = city.skip ||= new Set(), sg = city.skipG ||= new Set(), P = city.places;
  city.blocks = [];
  const pv = [];
  skip.add(132303); // Imaginary narrow tower on the park corner, user photo #1.
  city.special ||= [];
  for (const s of SITE) {
    if (s.G) { // the map holds some large roofs twice
      const i = near(city, s.G), a = city.G.find(g => g.i === i);
      for (const g of city.G) if (Math.hypot(g.x - a.x, g.z - a.z) < 2) sg.add(g.i);
    }
    if (s.replaceShapes) for (const g of city.G) if (sd(g.x, g.z, s.clear[0]) < 0) sg.add(g.i);
    if (s.ST)
      for (const g of city.G) {
        const d = Math.hypot(g.x - ST.x, g.z - ST.z);
        if (d > 20 && d < 125) sg.add(g.i);
      }
    if (s.clear) {
      const [p, gr] = s.clear, b = bbox(p, gr + 14);
      for (let i = 0; i < city.nb; i++) {
        const x = city.bx[i], z = city.bz[i];
        if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) continue;
        const c = Math.cos(city.ba[i]), q = Math.sin(city.ba[i]), w = city.bw[i] / 2 - .4, d = city.bd[i] / 2 - .4;
        let hit = sd(x, z, p) < gr;
        for (const [u, v] of [[w, d], [-w, d], [w, -d], [-w, -d], [0, d], [0, -d]])
          hit ||= sd(x + u * c + v * q, z - u * q + v * c, p) < gr;
        if (hit) skip.add(i);
      }
    }
    if (s.pave)
      pv.push({ p: s.pave[0], g: s.pave[1], bb: bbox(s.pave[0], s.pave[1] + 6) });
    if (s.bare) {
      const [p, g] = s.bare;
      city.special.push({ bb: bbox(p, g), bare: true, fn: (x, z) => sd(x, z, p) < g });
    }
    if (s.block) city.blocks.push({ p: s.block, bb: bbox(s.block, 1) });
    if (s.pave && s.G) {
      const [p, g] = s.pave;
      city.special.push({ bb: bbox(p, g + 1), bare: true, fn: (x, z) => sd(x, z, p) < g + 1 });
    }
  }
  P.extra = pv;
  P.pave2 = (x, z) => {
    let r = 60;
    for (const q of pv)
      if (x > q.bb[0] && x < q.bb[2] && z > q.bb[1] && z < q.bb[3]) r = Math.min(r, sd(x, z, q.p) - q.g);
    return r;
  };
  (city.clear ||= []).push([-651, 202, 17], [-640, 214, 13], [-908, -1322, 12], [-897, -1310, 11], [-2322, -952, 17], [-2326, -936, 14], [280, -956, 20], [292, -938, 16], [-1737, 361, 13], [-1752, 369, 9], [-1758, 380, 8], [-122, -208, 15], [-1508, 958, 14], [-1490, 942, 14], [-1525, 975, 14], [-1470, 925, 14]);
  plant(city);
}
const cen = p => {
  let x = 0, z = 0;
  const n = p.length / 2;
  for (let i = 0; i < n; i++) {
    x += p[i * 2] / n;
    z += p[i * 2 + 1] / n;
  }
  return [x, z];
};
const near = (city, p) => {
  const [x, z] = cen(p);
  let b = 1e9, r = -1;
  for (const g of city.G) {
    const d = Math.hypot(g.x - x, g.z - z);
    if (d < b) {
      b = d;
      r = g.i;
    }
  }
  return r;
};
function plant(city) {
  const out = city.plant = new Map(),
    put = (id, x, z, rot = 0, sc = 1, col = 0xffffff, y = .02) => {
      const t = city.tileOf(x, z);
      if (!out.has(t)) out.set(t, []);
      out.get(t).push([id, x, y, z, rot, sc, col, hash(Math.round(x * 10), Math.round(z * 10)) * 253 | 0]);
    },
    lights = city.plantL = [],
    lamp = (x, z, id = M.LAMPB) => {
      put(id, x, z);
      lights.push(x, 3.9, z, 1, .78, .5, 13, 0);
    };
  const row = (x0, z0, x1, z1, st, f) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / st));
    for (let i = 0; i <= n; i++) f(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, i);
  };
  for (const [index, s] of [...SPORTS, ...LOCAL_VENUES.filter(s => s.kind === 'cafe')].entries()) {
    const point = s.kind ? venuePoint : sportPoint;
    for (let u = 4; u < s.width / 2 - 1; u += 1.15)
      put(parkBike(hash(index, Math.round(u * 10), 3)), ...point(s, u, -2.5), Math.atan2(s.fx, s.fz), 1, [0x375c74, 0xa53436, 0xe1ded0, 0x333638][Math.round(u * 10) % 4], .08);
  }
  for (const [u, v, sc, id] of [[-34, 1.15, .67, M.SAO], [-23, 1.2, .67, M.SAO], [-8.4, -2.2, .46, M.BANG], [-4.5, -1.8, .6, M.SAO]]) {
    put(id, ...xuanThuyPoint(u, v), .4, sc);
  }
  for (const u of [-37, -30, -26.5, -19]) put(M.POT, ...xuanThuyPoint(u, .5), 0, .8);
  for (const y of [3.63, 7.08, 10.53]) for (const u of [-10.6, -8.6, -7]) put(M.POT, ...xuanThuyPoint(u, -3.9), 0, .55, 0xffffff, y);
  for (let u = 12, i = 0; u < 77; u += 10.5, i++) for (const v of [-1.7, 1.7])
    put(M.COCO, ...hangDuaPoint(u, v), i * .7 + v, .56 + (i % 3) * .025);
  // Lưu Hữu Phước park: two double rows of trees along both streets, benches, lamps, round planters
  {
    const fx = PARK.fx, fz = PARK.fz;
    for (const [a, b, c, d, s] of [[-676, 203, -754, 118.5, -1], [-640.5, 171, -716, 87, 1]]) {
      row(a, b, c, d, 9, (x, z, i) => put(i % 5 === 2 ? M.PHUONG : M.SAO, x, z, i, .92 + hash(i, s) * .16));
      const ox = fz * -s * 6, oz = fx * s * 6;
      // ox/oz point into the park. Reversing them put the furniture in traffic.
      row(a + ox - fx * 4, b + oz - fz * 4, c + ox - fx * 4, d + oz - fz * 4, 11, (x, z, i) => {
        if (i % 2) put(M.BENCH, x, z, Math.atan2(-ox, -oz)); else put(M.PLANTER, x, z, i);
        if (i % 3 === 0) lamp(x - ox * .35, z - oz * .35);
      });
    }
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * 6.283, x = -765.6 + Math.cos(a) * 14, z = 76 + Math.sin(a) * 14;
      if (Math.abs(Math.sin(a - Math.atan2(fz, fx))) > .28) put(i & 1 ? M.FLOWERBED : M.BALL, x, z, a, 1.2);
    }
    for (const s of [-1, 1])
      for (const v of [16, 24]) {
        put(M.BENCH, -765.6 + fx * v + fz * s * 4.4, 76 + fz * v - fx * s * 4.4, Math.atan2(-fz * s, fx * s));
        lamp(-765.6 + fx * v * 1.2 + fz * s * 5.6, 76 + fz * v * 1.2 - fx * s * 5.6);
      }
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * 6.283 + .3;
      put(i & 1 ? M.BENCH : M.POT, -836.5 + Math.cos(a) * 8.6, -4.5 + Math.sin(a) * 8.6, Math.atan2(-Math.cos(a), -Math.sin(a)));
      if (i % 3 === 0) lamp(-836.5 + Math.cos(a) * 15.4, -4.5 + Math.sin(a) * 15.4);
    }
  }
  // malls: palms and lamps in front, parked bikes in rows, cars
  const pal = (x0, z0, x1, z1, st, id = M.ROYAL, sc = .9) => row(x0, z0, x1, z1, st, (x, z, i) => i & 1 ? lamp(x, z) : put(id, x, z, i, sc));
  pal(-1452, 933.5, -1521, 997, 8.5);
  pal(-906.5, -1346, -944, -1384, 9);
  pal(-2330, -931, -2377, -983, 8);
  pal(-150, -203, -106, -191.5, 9, M.CAU, 1.1);
  const COL = [0xb52025, 0xf2f2f0, 0x26282c, 0x4a6ea8, 0x9aa0a6, 0xe9e6df, 0x3c4a3f],
    bikes = (x, z, dx, dz, n, a) => {
      for (let i = 0; i < n; i++)
        put(parkBike(hash(i, x | 0, 3)), x + dx * i * .78, z + dz * i * .78, a + hash(i, n) * .1, 1, COL[i * 5 % 7], .05);
    };
  bikes(-2356, -985, .667, .745, 26, .84);
  bikes(-2362, -980, .667, .745, 26, .84 + 3.14);
  bikes(-1520, 1012, .667, .745, 24, 2.3);
  bikes(-160, -199.5, .96, .27, 14, .3);
  { // GO!: cars in the painted bays, bikes under the sheds, palms along the walk, New Year trees at the door
    const P = (u, v) => [-302.5 - .296 * u + .955 * v, 2121 - .955 * u - .296 * v];
    for (let r = 1; r < 4; r++) for (let i = 0; i < (r === 1 ? 10 : 17); i++) {
      if (hash(i, r, 6) < (i < 6 ? .22 : .5)) continue;
      put(parkCar(hash(i, r, 9)), ...P(49 - r * 19.2, 21 + i * 2.8 - r * .5), .3 + (r & 1 ? 0 : Math.PI), 1, COL[(i * 3 + r) % 7], .1);
    }
    for (const v of [14, 22, 30]) for (const s of [-.95, .95]) for (let i = 0; i < 20; i++) if (hash(i, v, s) > .14) put(parkBike(hash(i, v, 3)), ...P(-31 + i * .78, v + s), 1.87 + (s > 0 ? 0 : Math.PI) + hash(i, v) * .1, 1, COL[i * 5 % 7], .1);
    for (const v of [17, 52]) for (let r = 1; r < 4; r++) lamp(...P(39.4 - r * 19.2 + 4.4, v));
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) put(M.ROYAL, ...P(s * (10 + i * 5.2) + (s > 0 ? 2 : -1), 10.6), i, .92);
    for (const s of [-1, 1]) { put(GK.MAI, ...P(s * 6.2, 7.6), s, 1.15, 0xffffff, .1); for (const i of [0, 1]) put(GK.CARTS, ...P(s * (16 + i), 8.2), 1.87, 1, 0xffffff, .1); }
  }
  for (let i = 0; i < 6; i++)
    put(M.CAR, 262 + i * 5.6, -957.6 + Math.abs(i - 2) * -1.6, .55, 1, COL[i], .05);
  for (let i = 0; i < 5; i++) put(M.ROYAL, 251 + i * 9.5, -945 - (i > 2 ? (i - 2) * 6 : 0), i, .9);
  lamp(257, -950);
  lamp(281, -953);
  // university gate and gardens
  for (let i = 0; i < 9; i++) put(M.SAO, -1764 - i * 4.4, 371 + i * 5.6, i, .95);
  for (let i = 0; i < 9; i++) put(M.BALL, -1896 + i * 3.1, 349 + i * 2.55, i, 1.15);
  for (const [x, z, k] of [[-1902, 336, M.PHUONG], [-1846, 372, M.SAO], [-1890, 338, M.BONG], [-1860, 366, M.BONG], [-1800, 318, M.PHUONG], [-1772, 342, M.SAO]])
    put(k, x, z, x);
  lamp(-1893, 354);
  lamp(-1873, 370);
  lamp(-1802, 326);
  lamp(-1778, 346);
  for (let i = 0; i < 8; i++)
    put(i & 1 ? M.CAU : M.BALL, -2008 - Math.cos(i * .785) * 11, 440 + Math.sin(i * .785) * 11, i);
  // Hồ Xáng Thổi: lamps, trees and benches round the lake, lotus lights on the water
  const lk = city.lake = lakeRing(city);
  if (lk) {
    const [cx, cz] = [-826, -284];
    let L = 0, k = 0;
    for (let i = 0, n = lk.length, j = n - 2; i < n; j = i, i += 2) {
      const ax = lk[j], az = lk[j + 1], dx = lk[i] - ax, dz = lk[i + 1] - az, l = Math.hypot(dx, dz);
      if (l < .1) continue;
      let nx = dz / l, nz = -dx / l;
      if ((ax - cx) * nx + (az - cz) * nz < 0) {
        nx = -nx;
        nz = -nz;
      }
      for (; L < l; L += 9, k++) {
        const x = ax + dx * L / l + nx * 2.7, z = az + dz * L / l + nz * 2.7;
        if (city.landAt(x, z) === 4 && 0) continue;
        k % 3 === 0 ? lamp(x, z) : k % 3 === 1 ? put(k % 2 ? M.PHUONG : M.BANG, x, z, k, .62) : put(M.BENCH, x, z, Math.atan2(-nx, -nz));
      }
      L -= l;
    }
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * 6.283, r = 34 + (i % 3) * 17, x = cx + Math.cos(a) * r * 1.4, z = cz + Math.sin(a) * r;
      put(M.LOTUS, x, z, a, .8, [0xffffff, 0xffe08a, 0x9ad8ff][i % 3], -1.28);
      lights.push(x, .6, z, ...[[1, .35, .6], [1, .75, .3], [.4, .7, 1]][i % 3], 9, 1);
    }
  }
}
function lakeRing(city) {
  let b = 0, r = null;
  for (const w of city.W)
    for (const p of w.rings) {
      let a = 0, x = 0, z = 0;
      const n = p.length;
      if (p[0] < -960 || p[0] > -680 || p[1] < -400 || p[1] > -160) continue;
      for (let i = 0; i < n; i += 2) { a += p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1]; }
      a = Math.abs(a) / 2;
      if (a > 15000 && a < 60000 && a > b) {
        b = a;
        r = p;
      }
    }
  return r;
}
