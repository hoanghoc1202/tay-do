// Real public buildings of central Ninh Kiều the open map leaves blank. Measured from above, wing by wing, as centre lines on numbered frames.
// frame: centre of the measuring sheet in game metres; 1 step = .3667 m from (640, 400)
import { YARDS } from './yards.js';
const FR = {
  A: [-416.5, -265.4],
  B: [-482.3, 55.3],
  C: [-591.9, 331.7],
  D: [21.9, -342.8],
  F: [-438.5, -530.8],
  G: [-131.5, -641.3],
  I: [-712.5, 530.7],
  J: [-153.5, -99.5],
  K: [-197.3, 221.1],
  H: [-909.8, 33.2],
  L: [-1200.3, 800.1, .7334],
  O: [99.8, -1100.2, .7334],
  N: [-700.5, -900, .7334],
  E: [-274, -22, .734]
};
export const at0 = (f, x, y) => {
  const [a, b, k = .3667] = FR[f];
  return [a + (x - 640) * k, b + (y - 400) * k];
};
// f frame, l wings [x0, y0, x1, y1, width m, floors], k kind, r roof: tile / red (sheet metal) / teal / flat, c roof colour
export const BLOCKS = [
  { id: 'ubnd', name: 'ỦY BAN NHÂN DÂN THÀNH PHỐ CẦN THƠ', f: 'D', k: 'civic', r: 'flat', l: [] },
  {
    id: 'cvl',
    name: 'TRƯỜNG THPT CHÂU VĂN LIÊM',
    f: 'A',
    k: 'school',
    r: 'tile',
    c: [176, 120, 84],
    wall: 0,
    l: [
      [474, 214, 598, 392, 11, 2],
      [596.64, 392, 700.64, 292, 11, 2],
      [702, 292, 556, 134, 11, 2],
      [560.09, 138.09, 478.09, 218.09, 11, 2],
      [738, 236, 814, 158, 14, 2],
      [601.45, 117.45, 697.45, 13.45, 12, 2],
      [742, -8, 838, 94, 8, 2]
    ]
  },
  {
    id: 'dtd',
    name: 'TRƯỜNG THCS ĐOÀN THỊ ĐIỂM',
    f: 'A',
    k: 'school',
    r: 'tile',
    c: [214, 128, 104],
    wall: 1,
    l: [[662, 424, 760, 334, 10, 3], [764, 340, 866, 484, 11, 3], [672, 452, 858, 528, 11, 3]]
  },
  {
    id: 'nq',
    name: 'TRƯỜNG TIỂU HỌC NGÔ QUYỀN',
    f: 'E',
    k: 'school',
    r: 'teal',
    wall: 2,
    l: [[340, 264, 382, 204, 12, 3], [382, 204, 460, 254, 12, 3], [460, 254, 432, 308, 12, 3]]
  },
  {
    id: 'lqd',
    name: 'TRƯỜNG TIỂU HỌC LÊ QUÝ ĐÔN',
    f: 'B',
    k: 'school',
    r: 'tile',
    c: [160, 96, 76],
    wall: 0,
    l: [[372, 452, 482, 362, 10, 2], [482, 362, 544, 406, 10, 2], [544, 406, 424, 506, 10, 2], [424, 506, 372, 452, 10, 2]]
  },
  {
    id: 'nk',
    name: 'TRƯỜNG TIỂU HỌC NINH KIỀU',
    f: 'F',
    k: 'school',
    r: 'tile',
    c: [196, 104, 88],
    wall: 1,
    l: [[889.36, 611.36, 963.36, 549.36, 11, 3], [962, 548, 1104, 704, 12, 3], [1104, 704, 1042, 782, 11, 3]]
  },
  {
    id: 'gdtx',
    name: 'TRUNG TÂM GIÁO DỤC THƯỜNG XUYÊN',
    f: 'F',
    k: 'school',
    r: 'red',
    wall: 2,
    l: [[604, 742, 736, 626, 12, 3]]
  },
  {
    id: 'pnh',
    name: 'TRƯỜNG THPT PHAN NGỌC HIỂN',
    f: 'F',
    k: 'school',
    r: 'red',
    wall: 0,
    l: [[374, 262, 462, 372, 12, 3]]
  },
  {
    id: 'bvdk',
    name: 'BỆNH VIỆN ĐA KHOA THÀNH PHỐ CẦN THƠ',
    f: 'C',
    k: 'hospital',
    r: 'flat',
    l: [[446, 286, 640, 308, 24, 2], [800, 262, 810, 440, 14, 5], [416, 342, 600, 372, 17, 5], [660, 388, 780, 410, 17, 6], [512, 396, 606, 422, 8, 4], [612, 385, 660, 385, 22, 8]],
    hall: [687, 303, 40, 27]
  },
  { id: 'ung', name: 'BỆNH VIỆN UNG BƯỚU', f: 'C', k: 'hospital', r: 'flat', l: [[802, 252, 868, 276, 14, 4]] },
  { id: 'cc', f: 'C', k: 'office', r: 'red', l: [[208, 560, 268, 616, 24, 4]] },
  { id: 'tm', f: 'C', k: 'mall', r: 'flat', l: [[66, 312, 134, 250, 28, 4]] },
  {
    id: 'tu',
    name: 'THÀNH ỦY CẦN THƠ',
    f: 'I',
    k: 'civic',
    r: 'flat',
    rc: [178, 104, 88],
    l: [[510, 262, 536, 374, 27, 4]]
  },
  { id: 'ht', name: 'HỘI TRƯỜNG THÀNH ỦY', f: 'I', k: 'civic', r: 'flat', l: [[604, 500, 752, 466, 21, 3]] },
  {
    id: 'tu2',
    f: 'I',
    k: 'civic',
    r: 'flat',
    l: [[730, 214, 772, 278, 17, 2], [768, 290, 766, 368, 18, 2], [500, 170, 636, 146, 13, 3]]
  },
  { id: 'tu3', f: 'I', k: 'civic', r: 'red', l: [[366, 612, 386, 740, 17, 2], [404, 612, 522, 582, 17, 2]] },
  { id: 'tu4', f: 'I', k: 'civic', r: 'teal', l: [[556, 580, 562, 682, 15, 1], [650, 656, 800, 626, 17, 3]] },
  {
    id: 'qy',
    name: 'BỆNH VIỆN QUÂN Y 121',
    f: 'I',
    k: 'hospital',
    r: 'tile',
    c: [196, 92, 80],
    l: [[968, 356, 1150, 318, 15, 3], [976, 364, 992, 444, 16, 3], [1134, 336, 1152, 410, 17, 3]]
  },
  { id: 'qy1', f: 'I', k: 'hospital', r: 'flat', l: [[1000, 484, 1176, 452, 18, 3]] },
  {
    id: 'qy2',
    f: 'I',
    k: 'hospital',
    r: 'tile',
    c: [180, 88, 78],
    l: [[1102, 104, 1122, 220, 14, 2], [986, 616, 1080, 600, 17, 2], [1116, 596, 1200, 580, 17, 2]]
  },
  {
    id: 'qy3',
    f: 'I',
    k: 'hospital',
    r: 'tile',
    c: [214, 140, 88],
    l: [[1222, 286, 1240, 402, 10, 1], [890, 470, 906, 536, 11, 1]]
  },
  { id: 'qy4', f: 'I', k: 'civic', r: 'flat', l: [[824, 420, 832, 470, 12, 1], [846, 482, 870, 642, 11, 1]] },
  {
    id: 'kl',
    name: 'KHÁM LỚN CẦN THƠ',
    f: 'D',
    k: 'old',
    r: 'tile',
    c: [186, 110, 74],
    l: [[652, 540, 728, 596, 5, 1], [731.91, 585.27, 795.91, 489.27, 7, 1], [676, 486, 722, 512, 9, 1]]
  },
  { id: 'ks1', f: 'D', k: 'hotel', r: 'flat', l: [[806, 637.36, 884, 509.36, 15, 7]] },
  {
    id: 'gm',
    name: 'TÒA GIÁM MỤC CẦN THƠ',
    f: 'G',
    k: 'old',
    r: 'tile',
    c: [206, 128, 88],
    l: [[440, 312, 512, 266, 9, 2]]
  },
  { id: 'nt1', f: 'G', k: 'office', r: 'flat', l: [[526, 402, 640, 312, 14, 3], [552, 310, 606, 266, 10, 2]] },
  { id: 'nt2', name: 'SỞ NÔNG NGHIỆP VÀ MÔI TRƯỜNG', f: 'G', k: 'civic', r: 'teal', l: [[592, 484, 720, 380, 13, 3]] },
  { id: 'dl', name: 'ĐIỆN LỰC CẦN THƠ', f: 'G', k: 'office', r: 'flat', l: [[798, 536, 884, 632, 20, 5]] },
  { id: 'dl2', f: 'G', k: 'civic', r: 'red', l: [[822, 430, 910, 502, 12, 2], [862, 400, 948, 452, 9, 1]] },
  { id: 'nt3', f: 'G', k: 'office', r: 'teal', l: [[972, 548, 1082, 492, 20, 3]] },
  { id: 'vv', f: 'B', k: 'hotel', r: 'flat', l: [[662, 544, 734, 522, 16, 8], [764, 572, 800, 520, 14, 7]] },
  { id: 'xanh', f: 'J', k: 'mall', r: 'teal', l: [[626, 492, 726, 478, 30, 3]] },
  { id: 'ct', f: 'J', k: 'office', r: 'flat', l: [[572, 686, 712, 670, 46, 4]] },
  { id: 'wink', f: 'E', k: 'hotel', r: 'flat', l: [[800, 482, 832, 476, 18, 12]] },
  { id: 'nh1', f: 'J', k: 'office', r: 'flat', l: [[702, 334, 768, 356, 19, 9]] },
  { id: 'nh2', f: 'J', k: 'office', r: 'flat', l: [[849.27, 234.73, 925.27, 216.73, 24, 4]] },
  { id: 'nh3', f: 'J', k: 'office', r: 'flat', l: [[880, 352, 924, 344, 16, 6]] },
  { id: 'd30', f: 'N', k: 'mall', r: 'flat', l: [[1072, 452, 1175, 360, 50, 2]] },
  // Parallel to Phan Dinh Phung, entirely behind its eastern sidewalk.
  { id: 'goc', f: 'K', k: 'office', r: 'flat', l: [[836, 398, 825.24, 478, 14, 8]] },
  // Former court at 61 Phan Dinh Phung, west end of the Hang Dua island.
  // Facade details are an estimate; see docs/TOA-AN-CU.md.
  { id: 'toa-an-cu', name: 'TÒA ÁN CŨ · NINH KIỀU', f: 'K', k: 'old', r: 'tile', l: [[912, 363, 850, 352, 9.2, 2]] },
  { id: 'goc2', f: 'K', k: 'mall', r: 'flat', l: [[868, 194, 858.32, 266, 20, 4]] }
];
// footprint of one wing: corners in order
export const quad = (f, [x0, y0, x1, y1, w]) => {
  const a = at0(f, x0, y0),
    b = at0(f, x1, y1),
    l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    ux = (b[0] - a[0]) / l,
    uz = (b[1] - a[1]) / l,
    h = w / 2;
  return [a[0] - uz * h, a[1] + ux * h, b[0] - uz * h, b[1] + ux * h, b[0] + uz * h, b[1] - ux * h, a[0] + uz * h, a[1] - ux * h];
};

// gate in the boundary wall: [x, z] on the street side; way = width
export const GATES = {
  ubnd: null,
  cvl: [-489, -273],
  dtd: [-388, -228],
  nq: [-492, -140],
  lqd: [-537, 88],
  nk: [-332, -416],
  gdtx: [-385, -452],
  pnh: [-491, -582],
  bvdk: [-600, 240],
  ung: [-510, 249],
  qy: [-733, 319],
  tu: [-851, 510]
};
// buildings already on the map that only need their name over the door: [name, x, z]
export const TAGS = [
  ['BƯU ĐIỆN THÀNH PHỐ CẦN THƠ', -162, -281],
  ['NGÂN HÀNG NHÀ NƯỚC', 109, -206],
  ['KHO BẠC NHÀ NƯỚC', 4, -242],
  ['THƯ VIỆN THÀNH PHỐ CẦN THƠ', -32, -279],
  ['SỞ KHOA HỌC VÀ CÔNG NGHỆ', -11, -194],
  ['BẢO TÀNG HỒ CHÍ MINH', -236, -249],
  ['BẢO TÀNG QUÂN KHU 9', -302, -278],
  ['NHÀ VĂN HÓA THIẾU NHI', -628, 107],
  ['TRƯỜNG THCS CHU VĂN AN', -374, 5],
  ['BỆNH VIỆN MẮT RĂNG HÀM MẶT', -201, -593],
  ['QUẬN ỦY NINH KIỀU', -132, -649]
];
export const NAMES = [...new Set(['SENSE CITY', ...BLOCKS.map(b => b.name).filter(Boolean), ...TAGS.map(t => t[0])])];
// a name on two lines: the kind of place, then its own name
export const lines = n => {
  for (const h of ['TRƯỜNG THPT', 'TRƯỜNG THCS', 'TRƯỜNG TIỂU HỌC', 'BỆNH VIỆN ĐA KHOA', 'BỆNH VIỆN', 'ỦY BAN NHÂN DÂN', 'BẢO TÀNG', 'BƯU ĐIỆN', 'THƯ VIỆN', 'TRUNG TÂM', 'SỞ', 'HỘI TRƯỜNG', 'NGÂN HÀNG', 'KHO BẠC', 'NHÀ VĂN HÓA'])
    if (n.startsWith(h + ' ')) return [h, n.slice(h.length + 1)];
  return ['', n];
};

const poly = (f, ...v) => {
  const o = [];
  for (let i = 0; i < v.length; i += 2) o.push(...at0(f, v[i], v[i + 1]));
  return o;
};
YARDS.ubnd = poly('D', 472, 48, 560, 24, 848, 36, 940, 144, 912, 232, 848, 344, 768, 400, 672, 472, 576, 512, 448, 376, 436, 304);
GATES.ubnd = at0('D', 500, 432);
// open ground the house filler must leave alone. kind: 2 lawn with trees, 5 yard, 6 paved forecourt, 9 fenced building plot
export const OPEN = [
  [2, poly('L', 344, 696, 432, 640, 544, 588, 590, 604, 448, 672, 304, 768, 272, 768)],
  [2, poly('L', 592, 560, 712, 524, 716, 564, 576, 608)],
  [2, poly('L', 488, 432, 528, 432, 568, 480, 512, 512)],
  [2, poly('O', 330, 460, 425, 405, 560, 585, 500, 610, 390, 520)],
  [2, poly('O', 525, 410, 640, 340, 690, 330, 800, 265, 845, 350, 720, 420, 590, 500)],
  [2, poly('O', 480, 640, 580, 580, 720, 500, 710, 560, 780, 640, 860, 690, 915, 690, 915, 800, 620, 800, 480, 680)],
  [5, poly('O', 850, 420, 880, 400, 990, 560, 945, 600, 925, 680, 880, 680, 850, 625, 905, 590, 900, 520)],
  [2, poly('O', 370, 120, 400, 60, 470, 60, 520, 160, 560, 230, 470, 300, 410, 250)],
  [2, poly('O', 925, 400, 1225, 235, 1240, 262, 950, 422)],
  [2, poly('N', 565, 115, 620, 150, 625, 200, 580, 200)],
  [2, poly('D', 358, 380, 400, 380, 420, 420, 492, 430, 500, 520, 430, 572, 340, 662, 306, 640, 328, 560, 354, 500)],
  [5, poly('D', 552, 520, 672, 472, 808, 480, 724, 632)],
  [9, poly('D', 384, 560, 480, 500, 560, 576, 560, 640, 448, 650, 384, 616)],
  [5, poly('A', 984, 448, 1040, 400, 1152, 528, 1120, 576, 1040, 592)],
  [2, poly('G', 704, 144, 848, 264, 848, 416, 800, 480, 720, 448, 768, 352, 696, 200)],
  [5, poly('G', 616, 512, 704, 456, 768, 512, 768, 560, 864, 656, 808, 680, 712, 616)],
  [5, poly('G', 888, 304, 920, 304, 1040, 432, 1000, 464)],
  [5, poly('G', 896, 520, 960, 500, 984, 580, 910, 620)],
  [2, poly('G', 1040, 570, 1100, 560, 1170, 600, 1080, 660)],
  [2, poly('I', 215, 228, 284, 228, 350, 560, 356, 770, 312, 770, 250, 480)],
  [6, poly('J', 176, 488, 448, 272, 480, 316, 688, 396, 762, 444, 754, 562, 560, 562, 190, 504)],
  [6, poly('J', 448, 268, 608, 124, 784, 172, 768, 316, 688, 308, 624, 324, 512, 280)],
  [9, poly('J', 850, -10, 978, 26, 966, 140, 850, 118)],
  [5, poly('J', 808, 302, 868, 326, 862, 380, 804, 372)],
  [5, poly('J', 565, 578, 722, 588, 722, 612, 568, 628)],
  [6, poly('H', 738, 196, 806, 196, 806, 262, 738, 262)],
  [2, poly('B', 146, 552, 208, 508, 264, 468, 320, 552, 380, 586, 276, 694, 238, 668)],
  [2, poly('B', 748, 384, 795, 356, 798, 420, 770, 430)],
  [2, poly('B', 598, 524, 650, 474, 694, 482, 640, 502, 600, 550)],
  [2, poly('B', 925, 160, 1010, 116, 1024, 138, 940, 204)],
  [2, poly('C', 484, 122, 526, 126, 526, 156, 484, 156)]
];
// round gardens with a fountain: [x, z, radius]
export const FOUNTS = [[...at0('D', 590, 310), 15], [...at0('I', 538, 515), 13], [...at0('I', 410, 330), 12]];
