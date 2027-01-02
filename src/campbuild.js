import { MB, Frame, F } from './mesh.js';
import { L } from './layers.js';
import { CAMP, campPoint, TANK_STANDS, ARMORY } from './camp.js';
import { rifleMesh } from './tank.js';

export function campMesh({ solid, lamp }) {
  const m = new MB(...campPoint(0, -85), 100, 18000), H = new Frame(m, CAMP.x, CAMP.z, CAMP.fx, CAMP.fz);
  const box = (a, b, y0, y1, c, d, col, block = false, layer = L.PLASTER) => {
    m.mat(layer, col); H.box(a, b, y0, y1, c, d);
    if (block) solid(H, a, b, c, d);
  };
  const sign = (row, a, b, y, v, h = .8) => {
    m.mat(L.CAMPSIGNS, [255, 255, 255], F.SIGN, 50);
    H.front(a, b, y, y + h, v, 0, 1 - (row + 1) / 8, 1, 1 - row / 8);
  };
  box(-75, 75, -.09, .06, -170, 0, [178, 181, 163], false, L.CONCRETE);
  for (const [a, b, c, d] of [[-75, -74.5, -170, 0], [74.5, 75, -170, 0], [-75, 75, -170, -169.5], [-75, -7, -.5, 0], [7, 75, -.5, 0]]) {
    box(a, b, 0, 2.45, c, d, [191, 192, 152], true);
    box(a - .05, b + .05, 2.45, 2.6, c - .05, d + .05, [118, 131, 96]);
  }
  for (const u of [-7.8, 7.8]) box(u - .65, u + .65, 0, 6.25, -1.3, .3, [204, 197, 143], true);
  box(-8.5, 8.5, 5, 6.3, -1.3, .3, [137, 31, 30]);
  sign(0, -7.4, 7.4, 5.18, .315, .90);
  sign(1, 13, 28, 1.25, .02, .9);
  sign(4, -34, -10, 1.15, .02, .8);
  for (const u of [-12, 12]) {
    box(u - 2.2, u + 2.2, 0, 3.4, -9, -4, [224, 215, 178], true);
    box(u - 2.55, u + 2.55, 3.4, 3.65, -9.3, -3.7, [85, 111, 81]);
    box(u - 1.6, u + 1.6, 1.2, 2.8, -3.99, -3.95, [64, 100, 104], false, L.BANKGLASS);
  }
  sign(6, -14, -10, 2.8, -3.93, .5);
  // Wide central drive and two parking bays. Every wall stays behind the kerb.
  box(-6, 6, .065, .08, -160, 0, [108, 116, 105], false, L.CONCRETE);
  for (const u of [-40, -23]) {
    box(u - 5, u + 5, .06, .075, -78, -56, [117, 128, 112], false, L.CONCRETE);
    for (const s of [-1, 1]) box(u + s * 5 - .04, u + s * 5 + .04, .08, .09, -78, -56, [235, 222, 166]);
  }
  for (const [u, v] of TANK_STANDS) for (const s of [-1, 1]) box(u + s * 6 - .1, u + s * 6 + .1, 0, 4.4, v - 10, v + 9, [106, 118, 90], true);
  box(-47, -16, 4.4, 4.65, -79, -58, [79, 100, 70], false, L.TIN);
  sign(3, -42, -21, 3.45, -57.98, .8);
  // Enterable armoury, with a four metre doorway facing the courtyard.
  box(29, 59, 0, .13, -111, -84, [151, 158, 142], false, L.CONCRETE);
  for (const [a, b, c, d] of [[29, 29.3, -111, -84], [58.7, 59, -111, -84], [29, 59, -111, -110.7], [29, 42, -84.3, -84], [46, 59, -84.3, -84]]) box(a, b, .1, 4.5, c, d, [212, 204, 167], true);
  box(42, 46, 3.4, 4.5, -84.3, -84, [212, 204, 167]);
  box(28.5, 59.5, 4.5, 4.75, -111.5, -83.5, [83, 111, 83], false, L.TIN);
  m.mat(L.PLASTER, [206, 204, 174]);
  H.under(28.5, 59.5, 4.5, -111.5, -83.5);
  sign(2, 33, 55, 3.55, -83.98, .8);
  for (const u of [31, 55]) for (const y of [.25, 1.1, 1.95]) {
    box(u, u + 2, y, y + .12, -108, -90, [74, 86, 65], y === .25, L.METAL);
    for (let v = -106; v < -90; v += 3) box(u + .15, u + 1.8, y + .12, y + .62, v, v + 1.9, [96, 108, 66], false, L.WOOD);
  }
  box(39, 49, .13, .95, -100, -97, [91, 104, 72], true, L.METAL);
  for (const u of [40, 42, 44, 46, 48]) {
    const R = new Frame(m, H.X(u, -98.5), H.Z(u, -98.5), CAMP.fx, CAMP.fz);
    R.y = 1.08;
    rifleMesh(m, R);
  }
  // Barracks and mess hall, kept separate from the drive.
  for (const [a, b] of [[-65, -12], [13, 65]]) {
    box(a, b, 0, 7.2, -158, -138, [223, 214, 167], true);
    box(a - .7, b + .7, 7.2, 7.55, -159, -137, [145, 65, 43], false, L.TILE);
    for (let u = a + 3; u < b - 1; u += 5) for (const y of [1.3, 4.8]) box(u, u + 2.6, y, y + 1.5, -137.99, -137.95, [67, 105, 105], false, L.BANKGLASS);
  }
  sign(5, -56, -21, 3.3, -137.93, .85);
  for (const v of [-24, -56, -92, -125]) for (const u of [-8, 8]) {
    box(u - .08, u + .08, .1, 5.8, v - .08, v + .08, [75, 87, 76], true, L.METAL);
    box(u - .5, u + .5, 5.7, 5.85, v - .3, v + .3, [249, 238, 187]);
    lamp(...[H.X(u, v), 5.6, H.Z(u, v)], 13, [1, .9, .68]);
  }
  lamp(H.X(...ARMORY), 3.6, H.Z(...ARMORY), 18, [1, .93, .76]);
  // Planted islands and flag courtyard.
  for (const u of [-53, 48]) {
    box(u - 9, u + 9, .06, .22, -46, -23, [107, 134, 70], false, L.GRASS);
    for (const v of [-41, -28]) {
      const x = H.X(u, v), z = H.Z(u, v);
      m.mat(L.BARK, [117, 93, 57]); m.cyl(x, .1, z, .22, 4, .16, 8);
      m.mat(L.LEAF1, [105, 139, 69]); m.ball(x, 5, z, 2.5, 10, 6);
      solid(H, u - .25, u + .25, v - .25, v + .25);
    }
  }
  box(-.9, .9, .08, .35, -123, -121, [203, 196, 158]);
  const fp = campPoint(0, -122);
  m.mat(L.METAL, [187, 193, 175]); m.cyl(fp[0], .35, fp[1], .06, 11, .04, 8);
  box(0, 3, 9, 10.9, -122.05, -122, [181, 32, 32]);
  return m;
}
