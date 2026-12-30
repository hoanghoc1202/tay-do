// A silk lantern hanging at (x, y, z): y is the middle of the belly, r its radius, up = length of the cord above it.
import { L } from './layers.js';
import { F } from './mesh.js';
const { cos, sin, PI } = Math;
export function lantern(m, x, y, z, r, { up = .3, glow = 210, seg = 32 } = {}) {
  const sd = m.sd, rows = 9, h = r * .82;
  m.mat(L.LANTERN, [255, 255, 255], F.SIGN, glow);
  m.sd = 0;
  let pre = null;
  for (let j = 0; j <= rows; j++) {
    const f = (j / rows - .5) * PI * .82, row = [];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg * PI * 2, k = cos(f) * (1 + .022 * cos(t * 16 + PI)), c = cos(t), s = sin(t);
      row.push(m.v(x + c * r * k, y + sin(f) * h * 1.04, z + s * r * k, c * cos(f), sin(f), s * cos(f), i / seg, j / rows));
    }
    if (pre) for (let i = 0; i < seg; i++) {
      m.tri(pre[i], row[i + 1], pre[i + 1]);
      m.tri(pre[i], row[i], row[i + 1]);
    }
    pre = row;
  }
  // gold rims, cord, knot and tassel
  m.mat(L.WHITE, [226, 170, 62], F.SHINY);
  for (const s of [-1, 1]) m.cyl(x, y + s * h * .98 - r * .07, z, r * .34, y + s * h * .98 + r * .07, r * .34, 16, true);
  m.cyl(x, y + h, z, .008, y + h + up, .008, 4, false);
  m.ball(x, y - h - r * .2, z, r * .1, 8, 6);
  m.mat(L.WHITE, [214, 40, 30]);
  m.cyl(x, y - h - r * .95, z, r * .13, y - h - r * .26, r * .07, 10, true);
  m.mat(L.WHITE, [226, 170, 62], F.SHINY);
  m.cyl(x, y - h - r * .4, z, r * .1, y - h - r * .33, r * .1, 10, false);
  m.sd = sd;
}
