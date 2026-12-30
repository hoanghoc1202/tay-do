// The fancy ones: big sport bike and speedboat. Same part numbers as the plain bike and boat.
import { L } from './layers.js';
import { F, G, Frame } from './mesh.js';
import { loft, hull } from './models.js';
import { lerp } from './util.js';
const { sin, cos, abs, max, min, PI, pow } = Math,
  W = [255, 255, 255],
  PNT = F.ATLAS | F.SHINY,
  BLK = [24, 25, 28],
  STEEL = [176, 180, 186],
  GOLD = [206, 160, 74],
  AK = .092;
export const PKL = {
  fork: [0, .84, .44],
  ax: [0, .91, -.414],
  fw: [0, .315, .74],
  rw: [0, .315, -.70],
  R: .315,
  hip: [0, .925, -.20],
  hip2: [0, 1.03, -.60],
  peg: [.175, .47, -.20],
  peg2: [.18, .56, -.46],
  grip: [.285, .965, .33]
};
export function pkl(m, lod, { pod, tyre, fender }) {
  const B = PKL,
    H = new Frame(m, 0, 0, 0, 1),
    n = lod ? 8 : 16,
    P = (S, ax) => pod(m, S, ax, n),
    paint = () => m.mat(L.WHITE, W, PNT),
    dk = (c = BLK, f = 0) => m.mat(L.WHITE, c, f),
    T = (Q, r, s = 7) => m.tube(Q, r, lod ? 4 : s),
    both = f => { for (const s of [1, -1]) f(s); };
  m.g = G.SOLID;
  m.part = 0;
  // engine, frame spars, swing arm
  dk([46, 48, 53]);
  P([[0, .42, -.22, .13, .12, 4], [0, .44, 0, .165, .18, 4], [0, .46, .20, .15, .17, 4], [0, .50, .30, .10, .10, 4]]);
  dk([120, 124, 130], F.SHINY);
  P([[-.19, .40, -.02, .07, .07], [-.165, .40, -.02, .10, .10], [.165, .40, -.02, .10, .10], [.19, .40, -.02, .07, .07]], 'x');
  both(s => {
    dk([150, 154, 160], F.SHINY);
    T([[s * .06, .86, .40], [s * .15, .80, .20], [s * .165, .68, -.05], [s * .13, .50, -.24]], .032, 8);
    T([[s * .115, .46, -.22], [s * .13, .36, -.46], [s * .125, .315, -.70]], .030, 8);
    dk(BLK);
    T([[s * .13, B.peg[1] - AK, B.peg[2] - .02], [s * (B.peg[0] + .07), B.peg[1] - AK, B.peg[2] - .02]], .012, 5);
    T([[s * .10, .78, -.40], [s * .14, .56, -.44], [s * (B.peg2[0] + .05), B.peg2[1] - AK, B.peg2[2]]], .011, 5);
  });
  // belly and side fairing
  paint();
  both(s => {
    const S = [[.30, .52, .10, .17], [.24, .52, .20, .20], [.10, .50, .24, .215], [-.06, .46, .20, .21], [-.20, .40, .12, .17]].map(([z, y, h, x]) => [-1, -.6, 0, .6, 1].map(u => [s * (x - .05 * u * u), y + h * u, z + .03 * u]));
    loft(m, s > 0 ? S : S.map(r => r.slice().reverse()), false, false, false);
    loft(m, s > 0 ? S.map(r => r.slice().reverse()) : S, false, false, false);
  });
  P([[0, .245, -.30, .05, .03, 3], [0, .24, -.18, .13, .055, 3], [0, .25, .06, .16, .07, 3], [0, .29, .26, .13, .07, 3], [0, .34, .36, .06, .05, 3]]);
  // tank, seat, raised tail
  paint();
  P([[0, .86, -.14, .07, .06, 2.6], [0, .885, -.04, .13, .10, 2.8], [0, .90, .10, .175, .125, 2.8], [0, .90, .22, .17, .12, 2.8], [0, .87, .34, .11, .08, 2.6]]);
  dk([30, 31, 35]);
  P([[0, .845, -.46, .10, .035, 3], [0, .835, -.32, .145, .045, 3], [0, .835, -.18, .115, .05, 3], [0, .85, -.10, .06, .04, 3]]);
  paint();
  P([[0, .80, -.30, .09, .05, 3], [0, .85, -.48, .125, .07, 3], [0, .93, -.68, .11, .06, 3], [0, .985, -.86, .07, .04, 3], [0, 1.0, -.95, .03, .02, 3]]);
  dk([30, 31, 35]);
  P([[0, .93, -.52, .08, .03, 3], [0, .965, -.62, .10, .03, 3], [0, 1.005, -.76, .07, .02, 3]]);
  m.mat(L.WHITE, [190, 14, 18], F.SIGN | F.SHINY, 110);
  m.sd = 2;
  P([[0, .955, -.965, .06, .016], [0, .955, -.90, .075, .02]]);
  both(s => {
    m.mat(L.WHITE, [235, 120, 20], F.SIGN, 90);
    m.sd = s > 0 ? 3 : 4;
    P([[s * .15, .87, -.86, .016, .012], [s * .15, .87, -.80, .03, .018]]);
  });
  m.sd = 0;
  // exhaust, high on the right
  dk(STEEL, F.SHINY);
  T([[-.08, .34, .24], [-.14, .24, .10], [-.17, .27, -.20], [-.19, .38, -.40]], .024, 8);
  dk([58, 60, 66], F.SHINY);
  T([[-.195, .40, -.42], [-.21, .50, -.62], [-.215, .58, -.80]], t => .042 + .012 * sin(t * PI), 10);
  dk(GOLD, F.SHINY);
  T([[-.215, .575, -.79], [-.217, .60, -.835]], .046, 10);
  // plate and rear guard
  dk(BLK);
  fender(m, B.rw[1], B.rw[2], B.R + .035, -1.1, .2, .085, lod ? 4 : 8);
  T([[0, .90, -.88], [0, .70, -1.02]], .014, 5);
  m.mat(L.WHITE, [240, 241, 238]);
  H.q([.10, .60, -1.03], [-.10, .60, -1.03], [-.10, .74, -1.01], [.10, .74, -1.01]);
  // steering: upside-down fork, clip-ons, nose with two lamps, screen, mirrors
  m.part = 1;
  const fy = B.fw[1], fz = B.fw[2];
  both(s => {
    dk(GOLD, F.SHINY);
    T([[s * .10, .88, .42], [s * .10, fy + .20, lerp(.44, fz, .62)]], .028, 8);
    dk([90, 93, 99], F.SHINY);
    T([[s * .10, fy + .22, lerp(.44, fz, .60)], [s * .10, fy, fz]], .019, 8);
    dk(BLK);
    T([[s * .10, .965, .40], [s * .22, .965, .37], [s * .345, .955, .315]], .018, 7);
    if (!lod) {
      T([[s * .16, .97, .41], [s * .24, .965, .41], [s * .33, .95, .37]], .006, 4);
    }
  });
  paint();
  P([[0, .93, .34, .12, .06, 3], [0, .92, .46, .17, .11, 3], [0, .89, .60, .165, .12, 3], [0, .84, .74, .12, .08, 3], [0, .80, .82, .05, .035, 3]]);
  fender(m, fy, fz, B.R + .03, -.9, 1.0, .075, lod ? 4 : 9);
  both(s => {
    m.mat(L.WHITE, [246, 248, 250], F.SIGN | F.SHINY, 130);
    m.sd = 1;
    P([[s * .09, .875, .66, .062, .034, 3], [s * .072, .855, .765, .044, .022, 3]]);
    m.mat(L.WHITE, [240, 140, 30], F.SIGN | F.SHINY, 90);
    m.sd = s > 0 ? 3 : 4;
    P([[s * .175, .90, .50, .02, .014], [s * .17, .895, .57, .014, .01]]);
    m.sd = 0;
    dk(BLK);
    T([[s * .14, .98, .48], [s * .25, 1.09, .44]], .009, 5);
    P([[s * .285, 1.10, .405, .045, .024, 2.6], [s * .285, 1.10, .425, .062, .034, 2.6], [s * .275, 1.10, .46, .03, .016, 2.6]]);
  });
  m.mat(L.WHITE, [34, 40, 48], F.SHINY);
  {
    const S = [[.44, 1.13, .085], [.52, 1.075, .125], [.60, 1.0, .14], [.66, .945, .12]].map(([z, y, w]) => [-1, -.5, 0, .5, 1].map(u => [u * w, y - .07 * u * u, z - .02 * u * u]));
    loft(m, S, false, false, false);
    loft(m, S.map(r => r.slice().reverse()), false, false, false);
  }
  m.mat(L.WHITE, [70, 190, 230], F.SIGN, 70);
  if (!lod)
    H.q([-.05, 1.0, .43], [.05, 1.0, .43], [.045, 1.03, .47], [-.045, 1.03, .47]);
  m.part = 2;
  tyre(m, B.R, .062, lod, { spokes: 5, rim: B.R * .72, col: [40, 41, 46] });
  m.part = 3;
  tyre(m, B.R, .095, lod, { spokes: 5, rim: B.R * .70, col: [40, 41, 46] });
  m.part = 0;
}
// fibreglass speedboat with two outboards (part 1 turns)
export function cano(m, lod, { pod }) {
  const H = new Frame(m, 0, 0, 0, 1), P = (S, ax) => pod(m, S, ax, lod ? 8 : 14);
  m.part = 0;
  m.g = G.SOLID;
  hull(m, 6.8, 1.12, -.26, .52, .42, [246, 247, 248], [216, 206, 186], .92, L.WHITE);
  // painted flank, following the hull
  const prof = t => {
    const k = t < .5 ? lerp(.92, 1, min(1, t * 3)) : pow(1 - pow((t - .5) * 2, 2.6), .6),
      up = pow(max(0, t - .55) / .45, 2) * .42 + pow(max(0, .2 - t) / .2, 2) * .126;
    return [max(.05, 1.12 * k), .52 + up, (t - .5) * 6.8];
  };
  m.g = G.SOLID;
  m.mat(L.WHITE, W, PNT);
  for (const s of [1, -1]) {
    const S = Array.from({ length: 14 }, (_, i) => {
      const [w, y, z] = prof(i / 13);
      return [[s * (w + .015), y - .02, z], [s * (w * .985 + .02), y - .17, z], [s * (w * .95 + .02), y - .27, z]];
    });
    loft(m, s > 0 ? S : S.map(r => r.slice().reverse()), false, false, false);
    loft(m, s > 0 ? S.map(r => r.slice().reverse()) : S, false, false, false);
    m.mat(L.WHITE, STEEL, F.SHINY);
    m.tube(Array.from({ length: 12 }, (_, i) => {
      const [w, y, z] = prof(i / 11);
      return [s * w, y + .01, z];
    }), .028, 6);
    m.mat(L.WHITE, W, PNT);
  }
  // front deck
  {
    const S = Array.from({ length: 7 }, (_, i) => {
      const [w, y, z] = prof(lerp(.62, .985, i / 6));
      return [-1, -.5, 0, .5, 1].map(u => [u * w * .97, y + .05 * (1 - u * u), z]);
    });
    m.mat(L.WHITE, [246, 247, 248], F.SHINY);
    loft(m, S, false, false, false);
    m.mat(L.WHITE, W, PNT);
    if (!lod) H.box(-.10, .10, .70, .735, 1.5, 2.6, 't');
  }
  // floor, console, screen, seats
  m.mat(L.WOOD, [196, 152, 104]);
  H.box(-.86, .86, .06, .10, -3.0, .85, 't');
  m.mat(L.WHITE, [240, 241, 242], F.SHINY);
  H.box(-.95, .95, .10, .72, .62, .92, 'fbt');
  m.mat(L.WHITE, [32, 34, 38]);
  H.box(.18, .72, .66, .82, .46, .66, 'fblrt');
  m.mat(L.WHITE, [60, 84, 100], F.SHINY);
  {
    const S = [[.90, .74, .98], [.70, 1.06, .84]].map(([z, y, w]) => [-1, -.55, 0, .55, 1].map(u => [u * w, y, z + .16 * (1 - u * u) - .34 * max(0, abs(u) - .55)]));
    loft(m, S, false, false, false);
    loft(m, S.map(r => r.slice().reverse()), false, false, false);
  }
  m.mat(L.WHITE, STEEL, F.SHINY);
  m.tube([-1, -.55, 0, .55, 1].map(u => [u * .84, 1.065, .70 + .16 * (1 - u * u) - .34 * max(0, abs(u) - .55)]), .016, 5);
  m.mat(L.WHITE, [28, 29, 32]);
  m.tube(Array.from({ length: 13 }, (_, i) => {
    const t = i / 12 * 2 * PI;
    return [.45 + cos(t) * .17, .84 + sin(t) * .15, .40 - sin(t) * .07];
  }), .015, 5);
  for (const s of [1, -1]) {
    m.mat(L.WHITE, [236, 232, 222]);
    H.box(s * .45 - .27, s * .45 + .27, .10, .46, -.55, .0, 'fblrt');
    H.box(s * .45 - .27, s * .45 + .27, .46, .98, -.62, -.46, 'fblrt');
    m.mat(L.WHITE, W, PNT);
    H.box(s * .45 - .15, s * .45 + .15, .465, .475, -.44, -.04, 't');
    H.box(s * .45 - .15, s * .45 + .15, .52, .92, -.455, -.45, 'f');
  }
  m.mat(L.WHITE, [236, 232, 222]);
  H.box(-.86, .86, .10, .44, -2.6, -2.05, 'fblrt');
  H.box(-.86, .86, .44, .80, -2.72, -2.56, 'fblrt');
  m.mat(L.WHITE, [246, 246, 238], F.SIGN | F.SHINY, 120);
  m.sd = 1;
  for (const s of [1, -1]) P([[s * .42, .80, 2.58, .05, .03], [s * .36, .80, 2.70, .03, .02]]);
  m.sd = 0;
  m.part = 1;
  for (const s of [1, -1]) {
    m.mat(L.WHITE, [30, 31, 35], F.SHINY);
    P([[s * .40, .72, -.34, .10, .10, 4], [s * .40, .80, -.18, .17, .20, 4], [s * .40, .80, .04, .17, .20, 4], [s * .40, .74, .16, .10, .12, 4]]);
    m.mat(L.WHITE, W, PNT);
    P([[s * .40, .985, -.22, .10, .03, 3], [s * .40, .99, -.06, .13, .04, 3], [s * .40, .98, .08, .08, .03, 3]]);
    m.mat(L.WHITE, [60, 62, 68], F.SHINY);
    P([[s * .40, -.42, -.08, .05, .12, 4], [s * .40, .1, -.08, .06, .11, 4], [s * .40, .62, -.08, .08, .13, 4]], 'y');
  }
  m.part = 0;
}
