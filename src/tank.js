import { Frame, F } from './mesh.js';
import { L } from './layers.js';

// Original game vehicle, deliberately not a specific real tank model.
export const TANK_BODY = { w: 1.75, L: 3.05, top: 2.7, sill: 1.0, sy: 1.7, wf: 1.9, wr: -1.9, R: .51, nose: 1.25, open: false };
export function tankMesh(m, lod) {
  const H = new Frame(m, 0, 0, 0, 1);
  m.part = 0;
  m.mat(L.METAL, [80, 99, 59]);
  H.box(-1.35, 1.35, .63, 1.35, -2.9, 2.8);
  H.box(-1.56, 1.56, 1.15, 1.40, -2.94, 2.7);
  m.mat(L.METAL, [65, 78, 47]);
  H.box(-1.02, 1.02, 1.36, 2.23, -1.35, .95);
  H.box(-.78, .78, 2.22, 2.38, -1.1, .72);
  m.tube([[0, 1.94, .75], [0, 1.94, 4.85]], .105, lod ? 6 : 10);
  m.mat(L.WHITE, [32, 36, 30]);
  H.box(-.44, .44, 2.38, 2.46, -.7, -.08);
  H.box(-.25, .25, 2.03, 2.16, .953, .98);
  for (const s of [-1, 1]) {
    const x = s * 1.43;
    m.mat(L.METAL, [38, 42, 35]);
    H.box(x - .25, x + .25, .16, .42, -2.8, 2.8);
    H.box(x - .25, x + .25, .93, 1.12, -2.8, 2.8);
    H.box(x - .25, x + .25, .35, .95, -2.94, -2.73);
    H.box(x - .25, x + .25, .35, .95, 2.73, 2.94);
    m.mat(L.METAL, [75, 88, 58]);
    for (let i = 0; i < 6; i++) {
      const z = -2.22 + i * .88;
      m.part = 1 + (s > 0 ? 0 : 6) + i;
      m.tube([[x - .26, .62, z], [x + .26, .62, z]], .37, lod ? 8 : 12);
      m.mat(L.METAL, [43, 52, 38]);
      m.tube([[s * 1.7, .62, z], [s * 1.73, .62, z]], .14, 8);
      m.mat(L.METAL, [75, 88, 58]);
    }
    m.part = 0;
    if (!lod) {
      m.mat(L.METAL, [110, 119, 92]);
      for (let z = -2.65; z < 2.8; z += .27) {
        H.box(x - .27, x + .27, .13, .18, z, z + .075);
        H.box(x - .27, x + .27, 1.10, 1.15, z, z + .075);
      }
    }
    m.mat(L.WHITE, [239, 218, 150], F.SIGN, 50);
    H.box(s * 1.1 - .12, s * 1.1 + .12, 1.2, 1.35, 2.8, 2.84);
  }
  m.mat(L.METAL, [43, 55, 36]);
  for (let z = -2.6; z < -1.4; z += .15) H.box(-.8, .8, 1.4, 1.43, z, z + .065);
  m.tube([[-.85, 2.3, -.9], [-.85, 3.2, -.9]], .013, 4);
}

export function rifleMesh(m, H = new Frame(m, 0, 0, 0, 1)) {
  m.mat(L.METAL, [45, 51, 49]);
  H.box(-.038, .038, -.045, .045, -.22, .20);
  H.box(-.018, .018, 0, .036, .15, .59);
  H.box(-.025, .025, -.20, -.035, -.025, .045);
  H.box(-.032, .032, -.13, -.04, -.16, -.11);
  m.mat(L.METAL, [88, 101, 66]);
  H.box(-.045, .045, -.055, .04, -.43, -.19);
  H.box(-.045, .045, -.045, .06, .12, .33);
  m.mat(L.WHITE, [17, 22, 24]);
  H.box(-.02, .02, .045, .08, -.10, .12);
}
