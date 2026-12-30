// What each street really looks like, noted street by street from recent street photographs. Streets without a note get a believable mix of their own.
import { M } from './models.js';
import { hash } from './util.js';
const T = M, D = T.DAU, S = T.SAO, B = T.BANG, E = T.ME;
/* tr: kerb trees [one side, other side], ts: step, tp: how full the row is, tz: size, wb: whitewashed trunks
   pv: pavement, med: what stands in the median, mh: hedge colour, ml: lamps in the median, rw: red and white kerb (1 at the ends, 2 all along)
   ln: centre line yd yellow dashes, yy double yellow, wd white dashes, no; ed: white edge lines
   wr: overhead cables 0 none 1 some 2 heavy, lp: lamp, fr: fruit sellers, pk: bikes parked on the road, ar: strings of light figures, gr: drain grates, wet patches pt
   hs: houses { st: fronts 0 modern 1 usual 2 windows 3 colonial 4 glass, fl: floors, aw: awnings, sg: trades, pal, arc } */
const HOTEL = [26, 26, 27, 37, 2], CLOTH = [11, 12, 13, 14, 58], EAT = [0, 1, 8, 9, 17, 22, 23, 45];
const COL = {
  sun: [[244, 212, 130], [240, 200, 112], [248, 228, 178], [250, 246, 236]],
  sea: [[186, 218, 208], [170, 208, 214], [246, 244, 238], [206, 223, 190]],
  pale: [[246, 244, 238], [226, 226, 222], [212, 214, 212], [250, 246, 236]],
  old: [[222, 204, 160], [206, 196, 176], [190, 188, 178], [226, 196, 130]],
  pink: [[238, 204, 196], [234, 178, 152], [250, 236, 206], [246, 244, 238]]
};
export const STREETS = {
  'Lý Thái Tổ': { tr: [D, S], ts: 13, tp: .65, tz: .8, pv: 'grey', med: 'round', ml: 2, ed: 1, wr: 0, hs: { st: [0, 1, 4], fl: [3, 4], aw: .35, pal: COL.pale, sg: [2, 5, 11, 26] } },
  'Trần Văn Trà': { tr: [B, S], ts: 12, tp: .6, tz: .72, pv: 'beige', med: 'kerb', ml: 1, ed: 0, wr: 1, hs: { st: [0, 1], fl: [2, 4], aw: .45, pal: COL.sea, sg: [0, 8, 17, 25] } },
  'Nguyễn Ngọc Bích': { tr: [S, B], ts: 13, tp: .6, tz: .7, pv: 'grey', med: 'kerb', ml: 1, ed: 0, wr: 1, hs: { st: [0, 1, 2], fl: [2, 4], aw: .4, pal: COL.pale, sg: [2, 5, 11, 18] } },
  'Hoàng Thế Thiện': { tr: [D, B], ts: 12, tp: .65, tz: .7, pv: 'cement', med: 'kerb', ml: 1, ed: 0, wr: 1, hs: { st: [0, 1], fl: [2, 4], aw: .5, sg: [0, 1, 8, 25] } },
  // Regional appearance is inferred; alignment and tagged dimensions come from OSM.
  'Võ Nguyên Giáp': { tr: [S, S], ts: 16, tp: .7, tz: .8, pv: 'grey', med: 'palm', ml: 2, ed: 1, wr: 0, hs: { st: [0, 4], fl: [2, 5], aw: .25, sg: [2, 5, 26, 43] } },
  'Đường Nam Sông Hậu': { tr: [D, B], ts: 18, tp: .45, tz: .7, pv: 'cement', med: 'low', ml: 2, ed: 1, wr: 1, hs: { st: [0, 1], fl: [1, 3], aw: .45, sg: [18, 28, 40, 5] } },
  'Võ Tánh': { tr: [B, null], ts: 14, tp: .45, pv: 'cement', med: 'kerb', ml: 1, ed: 0, wr: 2, fr: .7, hs: { st: [1, 2], fl: [1, 3], aw: .8, pal: COL.old, sg: [0, 1, 8, 22, 48] } },
  'Nguyễn Việt Dũng': { tr: [B, D], ts: 13, tp: .5, pv: 'cement', med: 'kerb', ml: 1, ed: 0, wr: 2, hs: { st: [1, 0], fl: [1, 3], aw: .7, sg: [18, 48, 2, 10, 22] } },
  'Trần Chiên': { tr: [D, B], ts: 15, tp: .55, pv: 'cement', med: 'kerb', ml: 1, ed: 0, wr: 1, hs: { st: [1, 0, 2], fl: [1, 3], aw: .65, sg: [0, 8, 18, 25, 48] } },
  'Hòa Bình': {
    tr: [D, S],
    tp: .8,
    tz: .78,
    pv: 'grey',
    med: 'hedge',
    mh: [150, 196, 96],
    ml: 2,
    rw: 1,
    ed: 1,
    wr: 1,
    ar: 90,
    hs: { st: [0, 4, 1], fl: [3, 7], aw: .5, sg: [2, 5, 14, 11, 43, 26] }
  },
  'Đường 30 Tháng 4': {
    tr: [S, B],
    tp: .7,
    tz: .72,
    pv: 'brick',
    med: 'topiary',
    ml: 2,
    ed: 1,
    wr: 1,
    hs: { st: [0, 1, 4], fl: [3, 6], aw: .5, sg: [43, 5, 40, 3, 26, 2] }
  },
  'Đường 3 Tháng 2': {
    tr: [B, D],
    tp: .8,
    tz: .75,
    pv: 'brick',
    med: 'topiary',
    ml: 2,
    ed: 1,
    wr: 1,
    hs: { st: [0, 1, 2], fl: [2, 5], aw: .6, sg: [18, 48, 15, 28, 10, 40] }
  },
  'Trần Văn Hoài': {
    as: [186, 186, 192],
    tr: [null, B],
    tp: .3,
    tz: .5,
    pv: 'beige',
    med: 'low',
    ml: 2,
    wk: 1,
    ed: 1,
    wr: 1,
    hs: { st: [0, 1], fl: [2, 5], aw: .4, sg: [18, 48, 2, 10, 22] }
  },
  'Nguyễn An Ninh': {
    tr: [null, null],
    pv: 'grey',
    med: 'cone',
    ml: 2,
    ed: 1,
    wr: 0,
    hs: { st: [1, 2], fl: [3, 4], aw: .7, sg: [28, 3, 14, 26] }
  },
  'Châu Văn Liêm': {
    stl: 0,
    pot: .5,
    brd: .1,
    tr: [S, B],
    tp: .45,
    tz: .75,
    pv: 'grey',
    med: 'big',
    ml: 1,
    ed: 0,
    wr: 0,
    hs: { st: [0, 4, 3], fl: [4, 8], aw: .35, sg: HOTEL }
  },
  'Võ Văn Tần': {
    tr: [null, null],
    pv: 'grey',
    med: 'round',
    ml: 2,
    rw: 1,
    ed: 1,
    wr: 1,
    ar: 120,
    hs: { st: [3, 3, 0], fl: [2, 4], arc: .7, pal: COL.sun, aw: .45, sg: [17, 2, 11, 12, 31, 5] }
  },
  'Nguyễn Thái Học': {
    tr: [B, S],
    tp: .5,
    tz: .8,
    pv: 'cement',
    med: 'round',
    mz: 1.35,
    ml: 2,
    ed: 1,
    wr: 1,
    hs: { st: [1, 0, 4], fl: [3, 7], aw: .55, sg: [26, 6, 2, 27] }
  },
  'Trần Phú': {
    tr: [E, B],
    tp: .75,
    tz: .6,
    pv: 'brick',
    med: 'phuong',
    mh: [196, 84, 74],
    ml: 1,
    wk: 1,
    ed: 0,
    wr: 0,
    hs: { st: [1, 0, 2], fl: [2, 4], aw: .5, sg: [48, 18, 2, 25] }
  },
  'Hùng Vương': {
    tr: [B, S],
    tp: .45,
    tz: .62,
    pv: 'brick',
    med: 'rail',
    ed: 0,
    wr: 1,
    hs: { st: [1, 2, 0], fl: [2, 5], aw: .6, sg: [27, 44, 61, 35, 26] }
  },
  'Trần Hưng Đạo': {
    tr: [S, B],
    tp: .72,
    tz: .95,
    pv: 'cement',
    med: 'paint',
    ed: 1,
    wr: 2,
    hs: { st: [1, 0, 2], fl: [2, 5], aw: .6, sg: [7, 55, 35, 61, 30, 0] }
  },
  'Cách Mạng Tháng 8': {
    tr: [S, B],
    tp: .4,
    tz: .85,
    pv: 'cement',
    med: 'kerb',
    rw: 2,
    ed: 1,
    wr: 2,
    hs: { st: [1, 2, 1], fl: [1, 4], aw: .85, sg: [5, 7, 55, 30, 61, 14] }
  },
  'Mậu Thân': {
    tr: [S, B],
    tp: .5,
    tz: .82,
    pv: 'cement',
    med: 'paint',
    ed: 1,
    wr: 2,
    hs: { st: [1, 2, 0], fl: [2, 4], aw: .75, sg: [43, 5, 15, 28, 41, 3, 17] }
  },
  'Hai Bà Trưng': {
    park: 1,
    tr: [D, null],
    tp: .9,
    tz: .95,
    pv: 'grey',
    ln: 'yd',
    ed: 0,
    wr: 0,
    lp: 'slim',
    pk: 1,
    hs: { st: [0, 3, 1], fl: [3, 6], aw: .95, sg: [26, 21, 2, 48, 26, 6] }
  },
  'Ngô Quyền': {
    stl: .7,
    tr: [B, S],
    ts: 9,
    tp: .85,
    tz: .5,
    pv: 'brick',
    ln: 'yd',
    ed: 1,
    wr: 1,
    fr: .5,
    hs: { st: [1, 2, 3], fl: [2, 4], aw: 1, ac: 1, sg: [2, 20, 17, 1, 0] }
  },
  'Phan Đình Phùng': {
    stl: 0,
    pot: 0,
    brd: .2,
    tr: [null, null],
    pv: 'grey',
    ln: 'yd',
    ed: 1,
    wr: 0,
    lp: 'slim',
    hs: { st: [1, 0, 1], fl: [3, 5], aw: .2, pal: COL.sea, sg: [0, 11, 5, 28, 31, 10] }
  },
  'Nguyễn Trãi': {
    stl: .1,
    pot: .2,
    tr: [D, D],
    ts: 9,
    tp: .92,
    tz: 1.12,
    pv: 'beige',
    ln: 'yd',
    ed: 1,
    wr: 1,
    ar: 48,
    hs: { st: [3, 0, 2], fl: [2, 4], aw: .3, pal: COL.pale, sg: [11, 2, 14, 38, 39, 58] }
  },
  'Xô Viết Nghệ Tĩnh': {
    stl: .7,
    brd: .9,
    tr: [null, null],
    pv: 'cement',
    ln: 'yd',
    ed: 1,
    wr: 2,
    fr: .35,
    hs: { st: [1, 2], fl: [1, 3], aw: .95, sg: [59, 20, 33, 6, 59, 60] }
  },
  'Ngô Gia Tự': {
    stl: 0,
    pot: .5,
    brd: .1,
    tr: [null, D],
    ts: 9,
    tp: .85,
    tz: .95,
    pv: 'brick',
    ln: 'yd',
    ed: 0,
    wr: 0,
    lp: 'slim',
    hs: { st: [0, 4, 3], fl: [3, 6], aw: .3, pal: COL.pink, sg: [38, 26, 3, 37] }
  },
  'Lý Tự Trọng': {
    stl: 1,
    park: 1,
    tr: [D, B],
    ts: 9,
    tp: .85,
    tz: .95,
    wb: 1,
    pv: 'cement',
    ln: 'wd',
    ed: 1,
    wr: 1,
    pk: 1,
    hs: { st: [1, 2], fl: [2, 4], aw: .85, sg: [24, 1, 17, 47, 22, 10] }
  },
  'Trần Văn Khéo': {
    as: [198, 198, 204],
    stl: 1,
    brd: 1,
    tr: [S, S],
    ts: 8.5,
    tp: .95,
    tz: 1,
    pv: 'grey',
    ln: 'yd',
    l4: 1,
    ed: 1,
    wr: 2,
    hs: { st: [1, 0, 2], fl: [3, 5], aw: .6, sg: [42, 38, 2, 10, 25, 39] }
  },
  'Lê Lợi': {
    tr: [B, null],
    tp: .7,
    tz: .5,
    pv: 'brick',
    ln: 'yy',
    ed: 1,
    wr: 1,
    hs: { st: [0, 1], fl: [1, 4], aw: .6, sg: [48, 25, 10, 37] }
  },
  'Phạm Ngũ Lão': {
    tr: [B, B],
    ts: 13,
    tp: .7,
    tz: .62,
    pv: 'check',
    ln: 'yd',
    ed: 1,
    wr: 1,
    gr: 1,
    hs: { st: [1, 1, 2], fl: [2, 3], aw: .85, sg: [2, 27, 6, 5, 45] }
  },
  'Nguyễn Việt Hồng': {
    stl: 1,
    brd: 1,
    pot: .4,
    tr: [B, E],
    ts: 8,
    tp: .85,
    tz: .5,
    pv: 'brick',
    ln: 'no',
    ed: 0,
    wr: 2,
    hs: { st: [0, 1, 2], fl: [2, 4], aw: .4, sg: [14, 2, 10, 39, 11] }
  },
  'Đề Thám': {
    as: [204, 200, 196],
    tr: [E, D],
    ts: 12,
    tp: .75,
    tz: .62,
    pv: 'check',
    ln: 'no',
    wr: 2,
    fr: 1,
    pt: 1,
    gr: 1,
    hs: { st: [1, 1, 2], fl: [2, 4], aw: 1, ac: 1, pal: COL.sea, sg: [20, 19, 9, 23, 45, 17, 47] }
  },
  'Đồng Khởi': {
    stl: .1,
    pot: .2,
    tr: [null, null],
    pv: 'brick',
    ln: 'no',
    wr: 2,
    gr: 1,
    mh2: 1,
    hs: { st: [1, 0], fl: [2, 4], aw: .55, sg: CLOTH }
  },
  'Tân Trào': {
    stl: .1,
    pot: .1,
    tr: [null, null],
    pv: 'beige',
    ln: 'no',
    wr: 1,
    gr: 1,
    lp: 'slim',
    hs: { st: [1, 0, 2], fl: [3, 5], aw: .7, sg: [5, 37, 11, 31, 12] }
  },
  'Ngô Đức Kế': { tr: [null, null], pv: 'lock', ln: 'no', wr: 2, mh2: 1, hs: { st: [1, 2], fl: [2, 3], aw: .7, sg: [29, 16, 6, 27] } },
  'Phan Bội Châu': {
    tr: [null, null],
    pv: 'cement',
    ln: 'yd',
    wr: 1,
    mh2: 1,
    hs: { st: [3, 2, 1], fl: [2, 4], aw: .9, ac: 1, pal: COL.old, sg: [6, 12, 53, 21, 13] }
  },
  'Phan Chu Trinh': {
    tr: [null, null],
    pv: 'cement',
    ln: 'yd',
    wr: 1,
    hs: { st: [3, 2, 1], fl: [2, 4], aw: .9, ac: 1, pal: COL.old, sg: [6, 12, 53, 21, 13] }
  },
  'Thủ Khoa Huân': {
    stl: .4,
    pot: .2,
    tr: [null, null],
    pv: 'lock',
    ln: 'no',
    wr: 1,
    lp: 'slim',
    gr: 1,
    hs: { st: [2, 1, 3], fl: [2, 4], aw: .7, pal: COL.old, sg: [2, 1, 29, 27] }
  },
  'Võ Thị Sáu': {
    stl: .5,
    pot: 0,
    tr: [D, D],
    ts: 7.5,
    tp: .92,
    tz: .9,
    pv: 'lock',
    ln: 'yd',
    ed: 1,
    wr: 2,
    hs: { st: [3, 2], fl: [2, 3], aw: .2, pal: COL.sun }
  },
  'Ngô Hữu Hạnh': {
    tr: [null, D],
    ts: 8,
    tp: .9,
    tz: .92,
    pv: 'cement',
    ln: 'yd',
    ed: 1,
    wr: 1,
    hs: { st: [2, 3], fl: [1, 3], aw: .5, pal: COL.old }
  },
  'Nam Kỳ Khởi Nghĩa': {
    pot: 1,
    stl: .1,
    tr: [D, D],
    ts: 9,
    tp: .9,
    tz: .98,
    pv: 'brick',
    ln: 'yd',
    ed: 1,
    wr: 1,
    hs: { st: [1, 0], fl: [3, 5], aw: .5, sg: [4, 13, 4, 11, 5, 58] }
  },
  'Điện Biên Phủ': {
    pot: 1,
    stl: .3,
    tr: [null, B],
    ts: 16,
    tp: .4,
    tz: .5,
    pv: 'cement',
    ln: 'no',
    wr: 2,
    mh2: 1,
    hs: { st: [2, 1], fl: [2, 4], aw: .85, pal: COL.old, sg: [29, 16, 6, 7] }
  },
  'Huỳnh Cương': {
    as: [214, 206, 194],
    tr: [B, E],
    ts: 10,
    tp: .7,
    tz: .62,
    pv: 'cement',
    ln: 'no',
    wr: 1,
    pt: 1,
    hs: { st: [0, 2, 1], fl: [1, 3], aw: .7, sg: [2, 48, 25, 10, 22, 48] }
  }
};
const cache = new Map(), any = (h, a) => a[Math.min(a.length - 1, h * a.length | 0)];
export function style(city, e) {
  if (e.Z) return e.Z;
  const n = city.names[e.name] || '', k = n + '|' + e.cls + (e.med > 1.7 ? 'm' : e.med > .3 ? 's' : '');
  let Z = cache.get(k);
  if (!Z) {
    const h = q => hash(e.name || e.cls * 77, q, 41), big = e.cls <= 4;
    Z = {
      tr: big ? any(h(1), [[S, S], [D, D], [B, S], [E, B], [D, B], [B, B]]) : any(h(1), [[null, null], [B, null], [null, null], [D, D], [E, B], [T.BONG, T.BONG], [T.CAU, null]]),
      ts: 9 + h(2) * 6,
      tp: .4 + h(3) * .5,
      tz: (big ? .62 : .5) + h(4) * .25,
      pv: any(h(5), ['grey', 'brick', 'cement', 'beige', 'check', 'lock', 'cement']),
      med: e.med > 1.7 ? any(h(6), ['palm', 'cone', 'round', 'topiary', 'low', 'phuong']) : any(h(6), ['kerb', 'rail', 'paint']),
      ml: 1,
      ln: big ? 'yd' : any(h(7), ['yd', 'no', 'no', 'wd']),
      ed: h(8) < .5 ? 1 : 0,
      wr: any(h(9), [1, 2, 1, 1, 0]),
      gr: h(10) < .5 ? 1 : 0,
      mh2: !big && h(11) < .4 ? 1 : 0,
      fr: h(12) < .16 ? .5 : 0,
      wb: h(13) < .2 ? 1 : 0,
      bulb: h(14) < .22 && !big ? 1 : 0,
      stl: h(20) * .9,
      pot: h(21) * h(21),
      brd: h(22) * .8,
      as: h(23) < .3 ? [202, 202, 206] : null,
      hs: {
        st: any(h(15), [[1], [1, 0], [2, 1], [0, 4, 1], [3, 1], [1, 2, 0]]),
        aw: .3 + h(16) * .65,
        ac: h(17) < .35 ? 1 : 0,
        pal: any(h(18), [null, COL.sea, COL.pale, null, COL.old, COL.pink, COL.sun])
      }
    };
    const O = STREETS[n];
    if (O) {
      Z = { ...Z, bulb: 0, mh2: 0, gr: 0, fr: 0, wb: 0, ed: 0, stl: .35, pot: .3, brd: .4, as: null, hs: {}, ...O };
      if (e.med <= 1.7 && !['rail', 'paint', 'kerb'].includes(Z.med)) Z.med = 'kerb';
      if (e.med > 1.7 && ['rail', 'paint', 'kerb'].includes(Z.med)) Z.med = 'round';
    }
    if (e.link || e.cls === 7 || e.cls === 8) Z = { ...Z, tr: [null, null] };
    cache.set(k, Z);
  }
  if (n === 'Phan Đình Phùng' && e.z.every(z => z >= 342 && z <= 390)) {
    Z = { ...Z, tr: [T.BANG, T.BANG], ts: 17, tp: .65, tz: .48, wr: 2, stl: 0, brd: 0 };
  }
  const bank = city.h.caiRang?.bank;
  if (bank && (n === 'Quang Trung' || n === 'Lý Thái Tổ') && e.x.some((x, i) => Math.hypot(x - bank.x, e.z[i] - bank.z) < 145)) {
    // The supplied corner photos show an open frontage with palms, not dense
    // broad-canopy trees or a simulated street market. Leave other blocks alone.
    Z = { ...Z, tr: [T.CAU, T.CAU], ts: 20, tp: .45, tz: .62, med: 'palm', ml: 2, fr: 0, stl: 0, brd: 0, pot: 0, bulb: 0, pk: 0 };
  }
  return e.Z = Z;
}
// which side is "first": the park or river side where there is one, else the side facing away from the river mouth
export function facing(city, e, Z) {
  if (e.fc) return e.fc;
  const d = (e.x[e.n - 1] - e.x[0]) * .3 + (e.z[e.n - 1] - e.z[0]) > 0 ? 1 : -1;
  if (!Z.park) return e.fc = d;
  let n = 0;
  for (let k = 1; k < e.n; k++)
    for (const t of [.25, .75]) {
      const dx = e.x[k] - e.x[k - 1],
        dz = e.z[k] - e.z[k - 1],
        l = Math.hypot(dx, dz) || 1,
        x = e.x[k - 1] + dx * t,
        z = e.z[k - 1] + dz * t;
      for (const s of [1, -1])
        for (const o of [14, 24, 36]) {
          const v = city.landAt(x - dz / l * o * s, z + dx / l * o * s);
          if (v === 2 || v === 4) n += s * l;
        }
    }
  return e.fc = n ? Math.sign(n) : d;
}
export const flatMed = Z => Z.med === 'rail' || Z.med === 'paint';
