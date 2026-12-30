// The makes and models seen on Vietnamese streets. Shapes only: every body is built from measured lengths, heights and lamp layouts.
import { L } from './layers.js';
import { F, G, Frame } from './mesh.js';
import { lerp } from './util.js';
import { body, build } from './moto.js';
const { sin, cos, abs, max, min, PI, sqrt, sign, pow, hypot } = Math,
  W = [255, 255, 255],
  PNT = F.ATLAS | F.SHINY,
  DARK = [34, 35, 39],
  GREY = [92, 95, 100],
  STEEL = [176, 180, 186],
  AK = .092;
export const BADGES = ['Wave α', 'SIRIUS', 'EXCITER', 'WINNER X', 'Vision', 'SH 160i', 'AIR BLADE', 'LEAD', 'GRANDE', 'Vespa', 'KLARA', 'VIOS', 'ACCENT', 'CITY', 'K3', 'MAZDA 3', 'CAMRY', 'C 200', 'MORNING', 'VF 3', 'VF 5', 'SELTOS', 'CX-5', 'CR-V', 'FORTUNER', 'GLC 300', 'XPANDER', 'INNOVA', 'CARNIVAL', 'TRANSIT', 'RANGER', 'S 450'];
export const buv = t => {
  const i = max(0, BADGES.indexOf(t)), c = i % 2, r = i >> 1;
  return [c / 2 + .004, 1 - (r + 1) / 16 + .004, (c + 1) / 2 - .004, 1 - r / 16 - .004];
};

// made-up number plates: 16 long ones for cars in the upper half, 16 square ones for motorbikes below
export const puv = (k, moto) => {
  let h = 7;
  for (const c of k) h = h * 31 + c.charCodeAt(0) >>> 0;
  h = (h ^ h >>> 7) & 15;
  const n = moto ? 4 : 2, c = h % n, r = h / n | 0, y = moto ? .5 - r / 8 : 1 - r / 16, e = .002;
  return [c / n + e, y - (moto ? 1 / 8 : 1 / 16) + e, (c + 1) / n - e, y - e];
};
buv.has = t => BADGES.includes(t);

// ---------- lamp and grille layouts: material, then columns "across,bottom,top". Mirrored left and right.
export const FRONT = {
  roadster: 'K 0,.46,.74 .22,.47,.74 .40,.52,.71;Z 5 .36,.50,.71;C 0,.745,.78 .22,.745,.78 .41,.71,.745;C 0,.43,.465 .22,.44,.475 .41,.49,.525;D .60,.60,.96 .72,.60,1.0 .86,.66,1.0;B .73,.80,.088;K 0,.05,.26 .40,.05,.26 .74,.12,.26;A .60,.38,.45 .74,.41,.48',
  sport: 'K .44,.10,.54 .66,.10,.58 .93,.22,.60;K 0,.06,.30 .40,.06,.30;A .46,.14,.17 .90,.26,.29;Z 3 .38,.08,.28;D .50,.70,.90 .74,.76,.99 .97,.88,1.07;W .52,.86,.895 .75,.945,.985 .95,1.02,1.055;W .52,.715,.74 .60,.74,.765;B .66,.815,.028;B .77,.865,.026;C 0,.015,.035 .60,.02,.04 .92,.13,.15',
  toyota: 'K 0,.80,.90 .30,.78,.87 .45,.76,.83;C 0,.90,.925 .30,.87,.895 .45,.83,.85;D .45,.66,.84 .70,.68,.96 .97,.82,1.06;W .50,.79,.83 .72,.87,.92 .95,.96,1.01;B .60,.745,.036;B .73,.775,.034;K 0,.05,.64 .36,.06,.63 .52,.06,.32;Z 5 .44,.08,.60;K .66,.18,.46 .84,.26,.52;C .64,.17,.46 .665,.17,.47;A .72,.30,.36 .80,.33,.39',
  hyundai: 'K 0,.30,.86 .52,.34,.86 .80,.52,.80 .88,.62,.78;Z 6 .60,.36,.80;W 0,.905,.945 .55,.915,.955 .95,.95,.99;D .56,.40,.70 .84,.52,.76;B .64,.55,.04;B .75,.60,.034;K 0,.05,.22 .5,.05,.22 .72,.12,.24;C .30,.03,.06 .62,.06,.09;A .84,.44,.50 .93,.52,.57',
  honda: 'K 0,.44,.84 .40,.46,.84 .46,.60,.84;Z 4 .42,.48,.76;C 0,.80,.91 .44,.80,.91 .70,.91,.97;D .46,.62,.90 .74,.68,.98 .97,.82,1.05;W .48,.82,.87 .74,.91,.95 .95,.99,1.03;B .57,.71,.034;B .68,.75,.034;K 0,.05,.30 .44,.05,.30 .58,.08,.24;K .64,.12,.44 .84,.24,.48;A .70,.24,.32 .80,.29,.36',
  kia: 'K 0,.64,.90 .14,.61,.93 .30,.62,.88 .46,.68,.95;C 0,.90,.925 .14,.93,.955 .30,.88,.905 .46,.95,.97;C 0,.62,.64 .14,.59,.61 .30,.60,.62 .46,.66,.68;Z 3 .40,.67,.86;D .46,.68,.95 .74,.72,1.0 .98,.86,1.08;W .49,.86,.91 .56,.88,.93;W .60,.88,.93 .67,.90,.95;W .71,.91,.96 .86,.96,1.01;W .80,.62,.98 .835,.65,1.0;B .60,.775,.035;K 0,.05,.44 .46,.06,.44 .68,.18,.36;C .40,.04,.07 .66,.12,.15;A .74,.30,.36 .84,.36,.42',
  mazda: 'K 0,.24,.92 .18,.26,.92 .38,.42,.90 .47,.62,.87;Z 7 .34,.42,.86;C 0,.17,.235 .20,.19,.255 .40,.36,.43 .49,.58,.65 .60,.68,.72;D .49,.70,.86 .74,.74,.93 .97,.85,1.0;W .53,.74,.76 .70,.77,.79;B .60,.80,.03;B .72,.835,.03;K 0,.03,.11 .5,.04,.12 .78,.10,.20;A .70,.30,.34 .84,.36,.40',
  merc: 'K 0,.40,.92 .28,.41,.92 .42,.50,.88 .45,.62,.82;C 0,.92,.945 .28,.92,.945 .42,.88,.905 .46,.80,.83;C 0,.38,.405 .28,.39,.415 .42,.48,.505 .455,.60,.63;C 0,.625,.69 .40,.63,.685;O 0,.66,.092;D .49,.60,.90 .74,.64,1.0 .97,.80,1.08;W .51,.84,.89 .74,.93,.98 .95,1.0,1.05;B .60,.73,.036;B .71,.77,.034;K 0,.05,.28 .50,.06,.28 .80,.16,.34;C 0,.03,.055 .50,.04,.065 .80,.12,.145;A .80,.42,.46 .90,.48,.52',
  vinfast: 'K 0,.60,.80 .20,.72,.86 .60,.80,.90 .94,.90,.99;W 0,.60,.66 .10,.65,.71 .24,.76,.81 .60,.835,.875 .94,.925,.965;O 0,.80,.05;D .56,.38,.62 .82,.46,.66;B .63,.50,.038;B .75,.54,.034;K 0,.06,.36 .54,.06,.36 .74,.16,.34;Z 3 .48,.08,.32;C .30,.03,.06 .64,.07,.10;A .85,.44,.50 .92,.49,.55',
  vf3: 'K 0,.42,.90 .56,.44,.90 .94,.58,.92;W 0,.56,.61 .14,.66,.71 .26,.70,.75;O 0,.76,.045;W .56,.74,.79 .84,.80,.85;W .56,.52,.57 .84,.60,.65;D .57,.58,.73 .83,.66,.79;B .64,.66,.05;G 0,.02,.38 .60,.03,.38 .95,.18,.48;K 0,.10,.28 .42,.10,.28;A .86,.62,.70 .93,.66,.74',
  mitsu: 'K 0,.52,.90 .40,.54,.90;Z 4 .38,.56,.86;W .44,.87,.92 .70,.91,.96 .95,.97,1.02;D .43,.84,.95 .70,.88,.99 .97,.95,1.05;W .46,.88,.91 .70,.915,.95 .94,.975,1.01;K .52,.30,.76 .84,.42,.80;C .40,.24,.88 .435,.20,.88;C .42,.18,.25 .62,.22,.28 .86,.36,.42;B .62,.60,.06;B .74,.52,.045;A .60,.36,.42 .78,.42,.48;K 0,.05,.40 .38,.05,.40',
  ford: 'K 0,.42,.92 .50,.43,.92 .54,.50,.90;P 0,.63,.73 .52,.64,.74;O 0,.68,.055;D .54,.46,.94 .80,.54,.98 .96,.66,1.0;W .55,.46,.94 .585,.47,.94;W .55,.88,.94 .82,.92,.98;W .55,.46,.51 .82,.54,.59;B .69,.72,.045;B .80,.75,.04;G 0,.02,.36 .60,.03,.36 .95,.18,.44;K 0,.10,.30 .46,.10,.30;K .64,.14,.32 .82,.22,.36;A .88,.56,.64 .95,.62,.70',
  bus: 'K 0,.42,.84 .44,.44,.84;Z 4 .42,.46,.80;C 0,.61,.66 .44,.62,.67;O 0,.635,.05;D .48,.50,.86 .74,.56,1.02 .95,.72,1.16;W .50,.52,.56 .74,.58,.62;B .60,.68,.055;B .75,.76,.045;W .50,.50,.92 .525,.51,.92;G 0,.02,.34 .60,.03,.34 .95,.18,.42;K 0,.08,.28 .46,.08,.28;A .90,.72,.82 .96,.78,.88',
  innova: 'K 0,.30,.88 .26,.31,.88 .44,.44,.86;C 0,.88,.91 .28,.88,.91 .46,.86,.89;C 0,.27,.30 .26,.28,.31 .44,.41,.45 .47,.60,.66;Z 6 .36,.36,.84;O 0,.62,.05;D .47,.62,.88 .74,.62,.98 .96,.80,1.06;W .50,.83,.865 .74,.92,.955;B .60,.74,.044;B .74,.78,.044;K .66,.12,.40 .86,.24,.46;B .76,.28,.04;A .70,.40,.44 .84,.44,.48;K 0,.05,.18 .56,.06,.18',
  crv: 'K 0,.28,.90 .34,.30,.90 .48,.44,.88 .52,.62,.86;Z 6 .42,.36,.84;O 0,.68,.05;D .52,.70,.90 .76,.74,.97 .97,.86,1.04;W .54,.84,.885 .76,.90,.95 .95,.96,1.01;B .62,.785,.03;B .72,.80,.03;K 0,.04,.18 .60,.05,.18 .84,.18,.30;C 0,.02,.045 .60,.03,.055 .84,.15,.175;A .82,.40,.45 .92,.47,.52'
};
export const REAR = {
  roadster: 'D .50,.62,.92 .74,.62,.92 .92,.68,.92;R .52,.66,.88 .66,.66,.88;R .69,.66,.88 .90,.71,.88;C 0,.86,.885 .46,.86,.885;K 0,.04,.26 .60,.05,.26 .90,.16,.30;U .46,.14,.040;U .56,.15,.040',
  sport: 'K 0,.52,.90 .60,.54,.90 .95,.62,.92;R 0,.80,.835 .50,.81,.85 .95,.84,.885;R .58,.68,.71 .80,.70,.73 .94,.74,.77;Z 4 .50,.55,.78;K 0,.02,.36 .60,.03,.36 .92,.16,.40;U .34,.44,.044;U .44,.44,.044',
  toyota: 'D .44,.62,.86 .72,.62,.92 .98,.74,1.0;R .46,.72,.83 .72,.74,.88 .96,.82,.95;r .46,.64,.70 .72,.65,.72 .95,.76,.81;K 0,.05,.30 .60,.06,.30 .80,.16,.30;C 0,.80,.83 .42,.80,.83',
  bar: 'D 0,.72,.86 .50,.70,.90 .74,.66,.94 .98,.76,1.0;R 0,.79,.82 .52,.80,.84 .96,.87,.92;R .54,.70,.78 .80,.70,.80;R .82,.72,.82 .95,.80,.88;K 0,.05,.32 .60,.06,.32 .84,.18,.34;C .36,.08,.12 .60,.09,.13',
  round: 'D .44,.68,.90 .72,.68,.94 .97,.80,1.0;Q .56,.79,.045;Q .74,.81,.045;K 0,.04,.34 .60,.05,.34 .84,.18,.34;U .52,.10,.045',
  merc: 'r .36,.68,.88 .70,.64,.94 .97,.78,1.0;R .38,.80,.86 .70,.82,.91 .95,.90,.97;R .40,.70,.74 .70,.68,.73;K 0,.05,.28 .60,.06,.28 .84,.18,.30;C 0,.05,.08 .62,.06,.09;C .40,.10,.19 .60,.11,.20;O 0,.84,.05',
  vinfast: 'D 0,.62,.76 .22,.74,.86 .60,.78,.92 .97,.84,1.0;R 0,.64,.70 .10,.68,.74 .24,.79,.84 .60,.83,.88 .95,.90,.95;R .60,.79,.82 .80,.82,.85;O 0,.82,.05;G 0,.03,.38 .60,.04,.38 .95,.18,.44;r .62,.30,.36 .80,.34,.40',
  tall: 'D .70,.50,1.02 .86,.52,1.12 .97,.62,1.12;R .72,.54,1.0 .80,.55,1.05;R .82,.58,.68 .95,.66,.76;K 0,.04,.32 .60,.05,.32 .90,.18,.36;C 0,.76,.80 .66,.76,.80',
  pick: 'D .80,.40,.94 .97,.46,.96;R .82,.74,.92 .95,.76,.93;R .82,.44,.56 .95,.49,.58;K 0,.72,.80 .20,.72,.80;C 0,.04,.26 .60,.05,.26 .92,.16,.34;K 0,.20,.26 .50,.20,.26',
  bus: 'D .84,.52,1.0 .97,.56,1.0;R .86,.72,.98 .95,.74,.98;A .86,.56,.68 .95,.60,.68;K 0,.04,.26 .60,.05,.26 .92,.16,.32'
};
// half length, half width, body lines from the ground, windscreen foot / rear glass foot, axles, wheel radius, roof
const K0 = { sill: .20, R: .315 },
  BASE = {
    sedan: { belt: .96, hood: .93, nose: .80, boot: 1.05, zh: .98, tf: .16, tr: -.92, tw: .59 },
    hatch: { belt: 1.0, hood: .97, nose: .88, boot: 1.06, zh: .98, tf: .36, tr: -1.3, tw: .60 },
    suv: {
      belt: 1.10,
      hood: 1.09,
      nose: .98,
      boot: 1.16,
      zh: 1.08,
      tf: .42,
      tr: -1.62,
      tw: .66,
      sill: .27,
      clad: 1,
      rail: 1,
      R: .355
    },
    van: { belt: 1.04, hood: 1.02, nose: .92, boot: 1.10, zh: 1.36, tf: .62, tr: -1.9, tw: .68, sill: .23, R: .33 }
  };
const A = (base, name, b, len, wid, top, wb, fo, f, r, o = {}) => {
  const L = len / 2, B = BASE[base];
  return {
    ...K0,
    ...B,
    L,
    w: wid / 2,
    top,
    wf: L - fo,
    wr: L - fo - wb,
    zb: base === 'sedan' ? -L + .52 : -L + .10,
    f,
    r,
    name,
    badge: b,
    base,
    ...o
  };
};
const wht = [.80, .81, .82],
  slv = [.42, .44, .47],
  gry = [.11, .12, .135],
  blk = [.012, .013, .016],
  red = [.42, .012, .02],
  blu = [.02, .075, .26],
  crm = [.72, .66, .52],
  brn = [.12, .055, .03],
  grn = [.03, .13, .09],
  cya = [.01, .42, .42],
  yel = [.80, .50, .02],
  org = [.62, .14, .015],
  pnk = [.72, .28, .34],
  sky = [.22, .46, .62],
  mint = [.36, .62, .52],
  sand = [.38, .31, .22];
export const AUTO = {
  sedan: A('sedan', 'Toyota Vios', 'VIOS', 4.425, 1.73, 1.475, 2.55, .88, 'toyota', 'toyota', { spokes: 10, col: [wht, wht, slv, blk, red, crm] }),
  accent: A('sedan', 'Hyundai Accent', 'ACCENT', 4.535, 1.765, 1.485, 2.67, .87, 'hyundai', 'bar', { spokes: 5, tr: -1.0, col: [wht, wht, gry, red, blk, blu] }),
  city: A('sedan', 'Honda City', 'CITY', 4.58, 1.748, 1.467, 2.60, .92, 'honda', 'toyota', { spokes: 8, col: [wht, red, blu, gry, blk] }),
  k3: A('sedan', 'KIA K3', 'K3', 4.64, 1.80, 1.45, 2.70, .87, 'kia', 'bar', { spokes: 5, R: .325, tr: -1.05, col: [wht, red, blu, gry, blk] }),
  mazda3: A('sedan', 'Mazda 3', 'MAZDA 3', 4.66, 1.795, 1.435, 2.725, .90, 'mazda', 'round', { spokes: 9, R: .325, hood: .91, tr: -1.05, col: [red, red, wht, gry, blk] }),
  camry: A('sedan', 'Toyota Camry', 'CAMRY', 4.92, 1.84, 1.445, 2.825, .97, 'toyota', 'toyota', { spokes: 10, R: .335, tr: -1.1, col: [blk, blk, wht, brn, red] }),
  cclass: A('sedan', 'Mercedes C 200', 'C 200', 4.751, 1.82, 1.437, 2.865, .82, 'merc', 'merc', { spokes: 10, R: .33, tr: -1.1, chrome: 1, col: [blk, wht, gry, blu, slv] }),
  hatch: A('hatch', 'KIA Morning', 'MORNING', 3.595, 1.595, 1.495, 2.385, .69, 'kia', 'toyota', { spokes: 6, R: .285, sill: .18, tf: .34, tr: -1.22, tw: .57, zh: .92, col: [wht, red, mint, yel, slv, blu] }),
  vf3: A('hatch', 'VinFast VF 3', 'VF 3', 3.19, 1.679, 1.622, 2.075, .55, 'vf3', 'vinfast', {
    spokes: 4,
    R: .32,
    sill: .24,
    belt: 1.05,
    hood: 1.04,
    nose: .99,
    zh: .74,
    tf: .42,
    tr: -1.26,
    tw: .66,
    clad: 1,
    roof2: 2,
    dark: 1,
    col: [yel, pnk, sky, wht, red, mint, crm]
  }),
  vf5: A('hatch', 'VinFast VF 5', 'VF 5', 3.965, 1.72, 1.58, 2.514, .74, 'vinfast', 'vinfast', {
    spokes: 5,
    R: .32,
    sill: .22,
    tf: .38,
    tr: -1.38,
    tw: .62,
    clad: 1,
    roof2: 1,
    rail: 1,
    col: [wht, red, sky, yel, org, gry]
  }),
  seltos: A('suv', 'KIA Seltos', 'SELTOS', 4.365, 1.80, 1.645, 2.63, .84, 'kia', 'bar', {
    spokes: 5,
    R: .34,
    belt: 1.04,
    hood: 1.04,
    nose: .95,
    boot: 1.10,
    tw: .64,
    tr: -1.5,
    roof2: 1,
    col: [wht, red, org, gry, blu, blk]
  }),
  cx5: A('suv', 'Mazda CX-5', 'CX-5', 4.59, 1.845, 1.68, 2.70, .92, 'mazda', 'round', {
    spokes: 10,
    R: .355,
    belt: 1.05,
    hood: 1.04,
    nose: .94,
    boot: 1.12,
    tr: -1.55,
    rail: 0,
    col: [red, red, wht, gry, blk, blu]
  }),
  crv: A('suv', 'Honda CR-V', 'CR-V', 4.691, 1.866, 1.68, 2.70, .95, 'crv', 'tall', { spokes: 5, R: .36, belt: 1.06, hood: 1.05, nose: .96, tr: -1.66, col: [wht, blk, gry, red, blu] }),
  suv: A('suv', 'Toyota Fortuner', 'FORTUNER', 4.795, 1.855, 1.80, 2.745, .95, 'toyota', 'toyota', {
    spokes: 6,
    R: .385,
    sill: .32,
    belt: 1.17,
    hood: 1.17,
    nose: 1.05,
    boot: 1.24,
    tr: -1.86,
    col: [wht, wht, blk, brn, slv, gry]
  }),
  glc: A('suv', 'Mercedes GLC 300', 'GLC 300', 4.716, 1.89, 1.64, 2.888, .85, 'merc', 'merc', {
    spokes: 5,
    R: .365,
    belt: 1.05,
    hood: 1.04,
    nose: .95,
    tr: -1.5,
    clad: 0,
    chrome: 1,
    col: [blk, wht, gry, blu, red]
  }),
  xpander: A('van', 'Mitsubishi Xpander', 'XPANDER', 4.595, 1.75, 1.73, 2.775, .86, 'mitsu', 'tall', { spokes: 5, clad: 1, zh: 1.26, tf: .54, tr: -1.76, col: [wht, wht, slv, blk, brn, red] }),
  van: A('van', 'Toyota Innova', 'INNOVA', 4.735, 1.83, 1.795, 2.75, .90, 'innova', 'tall', { spokes: 5, belt: 1.08, hood: 1.06, nose: .95, zh: 1.26, tf: .56, tr: -1.92, col: [slv, slv, wht, crm, brn] }),
  carnival: A('van', 'KIA Carnival', 'CARNIVAL', 5.155, 1.995, 1.775, 3.09, .95, 'kia', 'bar', {
    spokes: 7,
    R: .36,
    w: .985,
    belt: 1.10,
    hood: 1.10,
    nose: 1.0,
    zh: 1.44,
    tf: .74,
    tr: -2.1,
    tw: .75,
    rail: 1,
    col: [blk, wht, gry, blu, brn]
  }),
  transit: A('van', 'Ford Transit', 'TRANSIT', 5.78, 2.0, 2.50, 3.75, .94, 'bus', 'bus', {
    spokes: 6,
    R: .34,
    sill: .28,
    belt: 1.24,
    hood: 1.24,
    nose: 1.08,
    boot: 1.24,
    zh: 2.04,
    tf: 1.42,
    tr: -2.72,
    tw: .80,
    zb: -2.80,
    col: [wht, wht, slv, gry]
  }),
  ranger: A('suv', 'Ford Ranger', 'RANGER', 5.362, 1.918, 1.86, 3.27, .92, 'ford', 'pick', {
    spokes: 6,
    R: .39,
    sill: .34,
    belt: 1.20,
    hood: 1.20,
    nose: 1.10,
    boot: 1.20,
    zh: 1.16,
    zb: -.86,
    tf: .52,
    tr: -.62,
    tw: .68,
    bed: 1,
    rail: 0,
    col: [org, wht, blk, gry, blu, slv]
  }),
  lux: {
    ...A('sedan', 'Mercedes S 450', 'S 450', 5.289, 1.954, 1.503, 3.216, .87, 'merc', 'merc', {
      spokes: 16,
      R: .36,
      belt: 1.0,
      hood: .97,
      nose: .84,
      boot: 1.06,
      zh: 1.16,
      tf: .30,
      tr: -1.22,
      tw: .66,
      chrome: 1,
      col: [blk, blk, wht, gry]
    }),
    lux: 1
  }
};
// the dream car is built like the others but is not part of the everyday lists
Object.defineProperty(AUTO, 'sport', { value: A('sedan', 'Siêu xe', 'TÂY ĐÔ GT', 4.56, 1.96, 1.17, 2.65, .98, 'sport', 'sport', { spokes: 10, R: .335, tw: .60, sport: 1, sy: .45 }) });
Object.defineProperty(AUTO, 'roadster', { value: A('sedan', 'Xe mui trần', '', 4.24, 1.80, 1.24, 2.58, .78, 'roadster', 'roadster', { spokes: 9, R: .325, tw: .62, open: 1, sy: .46 }) });
const PTS = [[0, .955], [.16, 1], [.45, 1], [.72, .985], [.90, .945], [.985, .86], [1.001, .80]];
export const wide = (v, w) => {
  let i = 1;
  while (i < PTS.length - 1 && PTS[i][0] < v) i++;
  const a = PTS[i - 1], b = PTS[i];
  return w * lerp(a[1], b[1], min(1, max(0, (v - a[0]) / (b[0] - a[0]))));
};
// a patch lying on a curved body: grid of points, facing `out`
export function sheet(m, P, out, uv) {
  const n = P.length,
    k = P[0].length,
    sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    N = P.map((r, i) => r.map((p, j) => {
      const a = sub(P[min(n - 1, i + 1)][j], P[max(0, i - 1)][j]), b = sub(r[min(k - 1, j + 1)], r[max(0, j - 1)]);
      let c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const l = hypot(...c) || 1, o = out(p);
      if (c[0] * o[0] + c[1] * o[1] + c[2] * o[2] < 0) c = c.map(q => -q);
      return c.map(q => q / l);
    }));
  const I = P.map((r, i) => r.map((p, j) => m.v(p[0], p[1], p[2], ...N[i][j], uv ? lerp(uv[0], uv[2], i / (n - 1)) : .5, uv ? lerp(uv[1], uv[3], j / (k - 1)) : .5)));
  (m.keep ||= []).push(I[0][0], m.n);
  for (let i = 1; i < n; i++)
    for (let j = 1; j < k; j++) {
      const q = [[i - 1, j - 1], [i, j - 1], [i, j], [i - 1, j]],
        p = q.map(([a, b]) => P[a][b]),
        c = p.reduce((s, v) => [s[0] + v[0] / 4, s[1] + v[1] / 4, s[2] + v[2] / 4], [0, 0, 0]),
        a = sub(p[1], p[0]),
        b = sub(p[3], p[0]),
        g = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        o = out(c),
        d = q.map(([a, b]) => I[a][b]);
      if (g[0] * o[0] + g[1] * o[1] + g[2] * o[2] > 0) {
        m.tri(d[0], d[1], d[2]);
        m.tri(d[0], d[2], d[3]);
      } else {
        m.tri(d[0], d[2], d[1]);
        m.tri(d[0], d[3], d[2]);
      }
    }
  return I;
}
export function ink(m, k, s) {
  m.sd = 0;
  switch (k) {
    case 'D': return m.mat(L.WHITE, [15, 16, 20], F.SHINY);
    case 'K': return m.mat(L.WHITE, [19, 20, 22]);
    case 'G': return m.mat(L.WHITE, [52, 54, 58]);
    case 'C': return m.mat(L.WHITE, STEEL, F.SHINY);
    case 'P': return m.mat(L.WHITE, W, PNT);
    case 'r': return m.mat(L.WHITE, [92, 8, 13], F.SHINY);
    case 'S': return m.mat(L.WHITE, [206, 208, 212]);
    case 'W': m.mat(L.WHITE, [252, 252, 248], F.SIGN | F.SHINY, 130); m.sd = 1; return;
    case 'R': m.mat(L.WHITE, [186, 9, 15], F.SIGN | F.SHINY, 100); m.sd = 2; return;
    case 'A':
      m.mat(L.WHITE, [240, 130, 24], F.SIGN | F.SHINY, 90);
      m.sd = s > 0 ? 3 : 4;
      return;
  }
}
// ---------- motorbikes: shapes come from motodata.js
export const MOTO = {
  so: {
    name: 'Honda Wave Alpha',
    badge: 'Wave α',
    like: 'so',
    B: body('so'),
    col: [[.02, .06, .28], red, red, blk, [.60, .61, .63]]
  },
  sirius: {
    name: 'Yamaha Sirius',
    badge: 'SIRIUS',
    like: 'so',
    B: body('sirius'),
    col: [blk, red, [.02, .10, .42], [.62, .63, .65]]
  },
  exciter: {
    name: 'Yamaha Exciter 155',
    badge: 'EXCITER',
    like: 'so',
    B: body('exciter'),
    col: [[.01, .06, .42], [.01, .06, .42], blk, red, [.05, .36, .34]],
    v: 1.25,
    rim: [34, 35, 39]
  },
  winner: {
    name: 'Honda Winner X',
    badge: 'WINNER X',
    like: 'so',
    B: body('winner'),
    col: [red, blk, [.60, .61, .63], [.02, .10, .42]],
    v: 1.22
  },
  ga: {
    name: 'Honda Vision',
    badge: 'Vision',
    like: 'ga',
    B: body('ga'),
    col: [wht, red, [.02, .05, .16], blk, slv, [.30, .22, .17]]
  },
  sh: { name: 'Honda SH 160i', badge: 'SH 160i', like: 'ga', B: body('sh'), col: [wht, blk, red, gry, [.30, .31, .33]] },
  ab: {
    name: 'Honda Air Blade',
    badge: 'AIR BLADE',
    like: 'ga',
    B: body('ab'),
    col: [blk, [.03, .08, .24], red, gry, slv],
    v: 1.08
  },
  lead: {
    name: 'Honda Lead',
    badge: 'LEAD',
    like: 'ga',
    B: body('lead'),
    col: [wht, [.02, .05, .16], red, slv, crm],
    rim: [196, 170, 104]
  },
  grande: {
    name: 'Yamaha Grande',
    badge: 'GRANDE',
    like: 'ga',
    B: body('grande'),
    col: [mint, wht, [.28, .04, .06], [.05, .10, .20], pnk]
  },
  vespa: {
    name: 'Vespa Sprint',
    badge: 'Vespa',
    like: 'ga',
    B: body('vespa'),
    col: [mint, [.72, .70, .60], red, yel, [.10, .22, .32], pnk]
  },
  klara: {
    name: 'VinFast Klara',
    badge: 'KLARA',
    like: 'ga',
    B: body('klara'),
    col: [wht, sky, red, blk, mint],
    rim: [34, 35, 39]
  }
};
const letters = (m, tint, s, at, name) => {
  m.mat(tint ? L.BADGEP : L.BADGE, W, tint ? PNT : 0);
  sheet(m, [0, .2, .4, .6, .8, 1].map(t => {
    const f = at(t);
    return [-1, 0, 1].map(f);
  }), () => [s, 0, 0], buv(name));
};
export const moto = (m, id, lod, o) => build(m, id, MOTO[id], lod, { ...o, sheet, ink, puv, badge: letters });
// props standing at the kerb: ride name, prop number, what it stands in for
export const PARKED = [
  ['so', 26, 0],
  ['ga', 27, 0],
  ['sirius', 41, 0],
  ['exciter', 70, 0],
  ['winner', 71, 0],
  ['sh', 72, 0],
  ['ab', 73, 0],
  ['lead', 74, 0],
  ['grande', 75, 0],
  ['vespa', 76, 0],
  ['klara', 77, 0],
  ['sedan', 28, 1],
  ['van', 42, 1],
  ['hatch', 68, 1],
  ['suv', 69, 1],
  ['accent', 80, 1],
  ['k3', 81, 1],
  ['cx5', 82, 1],
  ['seltos', 83, 1],
  ['vf5', 84, 1],
  ['vf3', 85, 1],
  ['ranger', 86, 1],
  ['cclass', 87, 1],
  ['xpander', 88, 1],
  ['city', 89, 1],
  ['crv', 90, 1]
];
export const KIND = Object.fromEntries(PARKED.map(([k, id]) => [id, k]));
const lot = o => {
  const a = [];
  for (const k in o) for (let i = 0; i < o[k]; i++) a.push(k);
  return a;
};
// how often each one is seen
export const BIKES = lot({ so: 9, ga: 8, sirius: 4, exciter: 4, winner: 2, sh: 4, ab: 5, lead: 3, grande: 2, vespa: 1, klara: 4 });
export const CARS_ = lot({
  sedan: 4,
  accent: 3,
  city: 2,
  k3: 2,
  mazda3: 2,
  camry: 1,
  cclass: 1,
  hatch: 3,
  vf3: 4,
  vf5: 4,
  seltos: 2,
  cx5: 3,
  crv: 2,
  suv: 3,
  glc: 1,
  xpander: 4,
  van: 2,
  carnival: 1,
  transit: 2,
  ranger: 3,
  taxi: 6
});
const PB = BIKES.filter(k => PARKED.some(p => p[0] === k)),
  PC = CARS_.filter(k => PARKED.some(p => p[0] === k)),
  ID = Object.fromEntries(PARKED.map(([k, id]) => [k, id]));
export const parkBike = r => ID[PB[r * PB.length | 0]], parkCar = r => ID[PC[r * PC.length | 0]];
export const coat = k => (k === 'taxi' ? [cya, cya, cya, wht, [.02, .30, .16]] : MOTO[k]?.col || AUTO[k]?.col);
