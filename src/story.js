// People, talk and missions. w = who speaks: L Linh, B chú Bảy, T dì Tư, S thầy Sáu, K Khang, H Học.
export const CAST = {
  L: {
    name: 'Linh',
    kind: 'nu5',
    role: 'Hướng dẫn viên du lịch',
    at: [81, -47],
    look: [70, -38],
    P: { 1: [.90, .88, .84], 3: [.060, .034, .024] },
    idle: 'text'
  },
  B: {
    name: 'Chú Bảy',
    kind: 'nam2',
    role: 'Lái đò bến Ninh Kiều',
    at: [57, 17],
    look: [48, 14],
    P: { 1: [.16, .22, .30], 2: [.10, .10, .11], 3: [.16, .155, .15] }
  },
  T: {
    name: 'Dì Tư',
    kind: 'nu3',
    role: 'Bán bánh cống ở chợ đêm',
    at: [-14, 139],
    look: [-6, 146],
    mask: 8,
    idle: 'sell'
  },
  S: {
    name: 'Thầy Sáu',
    kind: 'nam2',
    role: 'Người giữ chuyện xưa',
    at: [55, -50],
    look: [64, -44],
    P: { 1: [.36, .22, .14], 2: [.10, .09, .08], 3: [.42, .41, .40] }
  },
  K: {
    name: 'Khang Đen',
    kind: 'nam3',
    role: 'Tay đua đất Hòa Bình',
    at: [-104, -262],
    look: [-120, -262],
    P: { 1: [.05, .05, .06], 2: [.10, .10, .11] }
  }
};
const HB = [-126, -256];
export const MISSIONS = [
  {
    id: 'chao',
    by: 'L',
    name: 'Cuốn sổ của ngoại',
    pay: 100000,
    xp: 60,
    ask: [
      ['L', 'Anh {player}! Lâu quá mới thấy anh dìa bến Ninh Kiều.'],
      ['H', 'Ừa, đi xa miết cũng nhớ. Em đang kiếm gì mà lo dữ vậy?'],
      ['L', 'Cuốn sổ của ngoại em. Trong đó ngoại ghi chỗ giấu bảy bông sen đèn, coi như báu vật của xứ mình.'],
      ['L', 'Em làm rớt đâu đó từ công viên ra tới bến tàu. Anh kiếm phụ em nghen?']
    ],
    steps: [
      { pick: [94, -62], text: 'Tìm trang giấy ở lối đi dọc bờ sông' },
      { pick: [58, -22], text: 'Tìm trang giấy gần bông sen giữa quảng trường' },
      { pick: [52, 34], text: 'Tìm cuốn sổ phía bến tàu' },
      { back: 'L', text: 'Đem sổ về cho Linh' }
    ],
    end: [['L', 'Trời ơi, đúng cuốn này rồi! Cảm ơn anh nhiều lắm.'], ['L', 'Mà nè, chữ ngoại viết toàn câu đố. Anh giữ sổ đi, đi tới đâu dòm chừng tới đó. Đủ bảy bông thì quay lại kiếm em.']],
    gift: 'book'
  },
  {
    id: 'banh',
    by: 'T',
    need: ['chao'],
    name: 'Bánh cống nóng giòn',
    pay: 200000,
    xp: 90,
    ask: [
      ['T', '{player} đó hả con? Lại đây dì nhờ chút. Bánh mới vớt mà thằng giao hàng bỏ dì đi nhậu mất tiêu.'],
      ['H', 'Dì để con chạy cho. Mấy chỗ dì?'],
      ['T', 'Ba chỗ thôi. Lấy chiếc xe tay ga của dì kìa. Lẹ lẹ nghen, bánh nguội là hết ngon!']
    ],
    steps: [
      { give: 'ga', at: [-8, 134], text: 'Lên xe tay ga của dì Tư' },
      { drop: [[-214, -49.4], [-424, 3], [30.5, -98.8]], time: 230, by: 'bike', text: 'Giao bánh cho khách' },
      { back: 'T', text: 'Quay lại chỗ dì Tư' }
    ],
    end: [['T', 'Lẹ dữ thần! Khách khen quá trời nè con.'], ['T', 'Từ rày rảnh thì ghé dì lấy bánh đi giao, dì trả công đàng hoàng.']]
  },
  {
    id: 'do',
    by: 'B',
    need: ['chao'],
    name: 'Con nước chiều',
    pay: 250000,
    xp: 110,
    ask: [
      ['B', 'Ê {player}, còn nhớ cầm lái vỏ lãi hông đó?'],
      ['H', 'Nhớ chớ chú Bảy. Tay này quên sao được.'],
      ['B', 'Vậy chạy thử một vòng cho chú coi. Mấy cái phao đèn chú thả sẵn ngoài sông, qua hết trước khi con nước rút là được.']
    ],
    steps: [
      { ride: 'volai', text: 'Xuống chiếc vỏ lãi ở bến tàu' },
      {
        ring: [[120, 0], [150, -70], [205, -130], [270, -190], [330, -250], [250, -205], [170, -100], [112, 10]],
        time: 150,
        by: 'boat',
        text: 'Lái ghe qua hết các phao đèn'
      }
    ],
    end: [['B', 'Khá! Bẻ lái còn ngọt hơn chú hồi trẻ.'], ['B', 'Chiếc vỏ này chú để ở bến, bữa nào thích thì cứ lấy chạy.']]
  },
  {
    id: 'dep',
    by: 'T',
    need: ['banh'],
    name: 'Yên chợ',
    pay: 300000,
    xp: 140,
    ask: [['T', 'Con ơi, mấy thằng du thủ lại tới chợ cổ quậy bà con bán hàng nữa rồi.'], ['H', 'Dì ở yên đây. Để con ra nói chuyện với tụi nó.']],
    steps: [
      { go: [20, 190], r: 14, text: 'Tới chợ cổ Cần Thơ' },
      { say: [['K1', 'Mày là đứa nào? Khôn hồn thì đi chỗ khác chơi!'], ['H', 'Chợ của bà con, tụi bây mới là đứa phải đi.']] },
      { fight: 3, at: [16, 196], text: 'Đuổi ba tên quậy phá: chuột trái đấm, K đá, L đỡ, Q né' },
      { back: 'T', text: 'Báo tin cho dì Tư' }
    ],
    end: [['T', 'Trời đất, có sao hông con? Ngồi xuống ăn miếng bánh cho lại sức nè.'], ['H', 'Con khỏe re. Từ nay chắc tụi nó hổng dám tới nữa.']]
  },
  {
    id: 'tay',
    by: 'L',
    need: ['banh'],
    name: 'Ông Tây đi lạc',
    pay: 300000,
    xp: 130,
    ask: [
      ['L', 'Anh {player}, em có ông khách Tây đi lạc rồi. Ổng nói đang đứng gần chùa Khmer.'],
      ['H', 'Ổng tính đi đâu?'],
      ['L', 'Ổng muốn coi nhà thờ Chánh tòa. Anh chở ổng tới đó giùm em nghen, chạy xe máy cho ổng mát.']
    ],
    steps: [{
      fare: { from: [-420, 8], to: [-322, 746], kind: 'tay' },
      by: 'bike',
      text: 'Lái xe máy tới đón ông khách gần chùa Munir Ansay',
      text2: 'Chở khách tới nhà thờ Chánh tòa'
    }],
    end: [['L', 'Ổng nhắn lại nè, ổng nói Cần Thơ is number one! Cảm ơn anh nghen.']]
  },
  {
    id: 'dua',
    by: 'K',
    need: ['do', 'banh'],
    name: 'Khang Đen thách đấu',
    pay: 2000000,
    xp: 180,
    ask: [
      ['K', 'Nghe đồn ông mới dìa mà nổi tiếng lắm hả? Dám chạy với tui một vòng hông?'],
      ['H', 'Chạy thì chạy. Mà coi chừng người ta, đừng có ẩu.'],
      ['K', 'Một vòng quanh trung tâm. Ai dìa trước người đó ăn!']
    ],
    steps: [{
      race: [HB, [-240, -110], [-416, 14], [-215, 60], [-30, 60], [40, -70], [-60, -180], HB],
      text: 'Thắng Khang Đen quanh trung tâm'
    }],
    end: [['K', 'Hay! Lần đầu tui thua mà thấy nể.'], ['K', 'Từ nay ông là anh Hai của tui. Có đứa nào ăn hiếp thì nói tui một tiếng.']],
    gift: 'boost'
  },
  {
    id: 'ruong',
    by: 'B',
    need: ['do'],
    night: 1,
    name: 'Đèn dưới đáy sông',
    pay: 500000,
    xp: 160,
    ask: [
      ['B', 'Chuyện này chú hổng nói với ai. Đêm qua chú thấy có đốm sáng dưới nước, ngay giữa sông.'],
      ['H', 'Chắc đèn ghe người ta rớt?'],
      ['B', 'Hổng phải. Nó chớp chớp như con mắt. Con bơi giỏi, ra dòm thử coi. Mà cẩn thận nghen.']
    ],
    steps: [
      { night: 1 },
      { pick: [142, -18], r: 5, glow: 1, text: 'Ra giữa sông, tìm đốm sáng dưới nước' },
      { say: [['H', 'Một cái rương cũ. Trên nắp khắc hình bông sen, giống trong sổ của ngoại Linh.']] },
      { back: 'B', text: 'Đem rương về cho chú Bảy' }
    ],
    end: [['B', 'Cái rương này của ông nội Linh đó con. Hồi xưa ổng thả đèn mỗi đêm rằm.'], ['B', 'Trong rương có tấm bản đồ. Con đem hỏi thầy Sáu ở Chùa Ông thử coi.']]
  },
  {
    id: 'trong',
    by: 'S',
    need: ['ruong'],
    night: 1,
    name: 'Tiếng trống Chùa Ông',
    pay: 500000,
    xp: 200,
    ask: [
      ['S', 'Tấm bản đồ này, sáu mươi năm rồi tôi mới thấy lại.'],
      ['H', 'Thầy biết nó chỉ đi đâu hông thầy?'],
      ['S', 'Nửa đêm nghe tiếng trống thì đi theo đốm lửa. Đừng để mất dấu, cũng đừng gọi nó.']
    ],
    steps: [
      { night: 1 },
      {
        follow: [[46, -46], [22, -30], [10, 20], [2, 70], [-14, 120], [-60, 137], [-112, 130]],
        text: 'Đi theo đốm lửa, đừng để nó đi xa'
      },
      { say: [['H', 'Đốm lửa tắt rồi. Có miếng gỗ ghi chữ: sen về một chỗ, đèn thả giữa dòng.']] },
      { back: 'S', text: 'Kể lại cho thầy Sáu' }
    ],
    end: [['S', 'Vậy là ổng chịu chỉ đường cho con rồi đó.'], ['S', 'Gom đủ bảy bông sen, rồi cùng con bé Linh thả đèn giữa sông. Xứ này sẽ yên.']]
  },
  {
    id: 'den',
    by: 'L',
    need: ['trong', 'dua', 'dep', 'tay'],
    lotus: 7,
    night: 1,
    name: 'Bảy đóa sen Tây Đô',
    pay: 5000000,
    xp: 400,
    ask: [['L', 'Đủ bảy bông rồi hả anh? Em không dám tin luôn.'], ['H', 'Đi, mình ra giữa sông thả đèn cho ngoại em coi.']],
    steps: [
      { night: 1 },
      { ride: 'volai', with: 'L', text: 'Cùng Linh xuống vỏ lãi ở bến tàu' },
      {
        ring: [[118, -20], [146, -66], [180, -112], [214, -150], [250, -186], [286, -222], [322, -262]],
        by: 'boat',
        lantern: 1,
        text: 'Thả bảy ngọn đèn sen giữa sông'
      }
    ],
    end: [
      ['L', 'Đẹp quá anh {player} ơi. Ngoại mà thấy chắc cười hoài.'],
      ['H', 'Đi đâu cho xa, rồi cũng muốn quay dìa chỗ này.'],
      ['L', 'Vậy ở lại luôn đi. Cần Thơ còn nhiều chuyện lắm, anh chưa biết hết đâu.']
    ],
    final: 1
  }
];
// seven hidden lotus lamps, with riddles from the notebook
export const LOTUS = [
  { at: [77, 21], hint: 'Chỗ ghe tàu rước khách, bông nằm sát mép nước.' },
  { at: [331, -365], y: 5, hint: 'Giữa cây cầu nở hai đóa sen, đứng lại mà ngó.' },
  { at: [22, -76], hint: 'Sau lưng mái ngói xanh, nơi khói nhang bay lên trời.' },
  { at: [9, 252], hint: 'Nhà lồng trăm tuổi bên sông, vòng ra phía sau.' },
  { at: [-452, 8], hint: 'Tháp vàng nhiều ngọn giữa phố, dòm quanh sân.' },
  { at: [-347, 742], hint: 'Chuông đổ mỗi chiều, bông nằm dưới tháp.' },
  { at: [205, -62], y: -1.3, hint: 'Giữa dòng, chỗ lục bình hay ghé.' }
];
export const COINS = [
  [86, -70],
  [140, -128],
  [178, -200],
  [232, -268],
  [268, -300],
  [40, 120],
  [33, 160],
  [24, 208],
  [47, 60],
  [110, -90],
  [-50, 137],
  [-100, 128],
  [-85, -290],
  [-200, -92],
  [-440, 20],
  [-420, 60],
  [420, -436],
  [290, -346],
  [70, -8],
  [-330, 720]
];
export const SHOP = [
  { id: 'banhmi', name: 'Ổ bánh mì thịt', sub: 'Ăn vô khỏe liền, đầy máu', cost: 20000, use: 'eat', food: 'banhmi' },
  { id: 'nuocmia', name: 'Ly nước mía', sub: 'Hết mệt, đầy hơi', cost: 10000, use: 'eat', food: 'mia' },
  { id: 'caphe', name: 'Cà phê sữa lon', sub: 'Một phút chạy hoài không mệt', cost: 15000, use: 'eat', food: 'lon' },
  { id: 'noan', name: 'Một phần lẩu nướng', sub: 'No tới chiều, đầy máu', cost: 120000, use: 'eat', food: 'mi' },
  { id: 'phaobong', name: 'Bó pháo bông', sub: 'Bắn sáng trời bến sông', cost: 150000, use: 'fire' },
  { id: 'chay', name: 'Tập chạy bến sông', sub: 'Chạy nhanh hơn, lâu mệt hơn', cost: 500000, up: 'run', max: 3 },
  { id: 'boi', name: 'Lớp bơi sông', sub: 'Bơi nhanh hơn', cost: 800000, up: 'swim', max: 3 },
  { id: 'vo', name: 'Lớp võ cổ truyền', sub: 'Ra đòn mạnh hơn', cost: 600000, up: 'hit', max: 3 },
  {
    id: 'donghe',
    name: 'Bộ đồ nghề bẻ khóa',
    sub: 'Khoảng bấm rộng hơn, mở khóa dễ hơn',
    cost: 350000,
    up: 'pick',
    max: 3
  },
  { id: 'aopolo', name: 'Áo polo đen', sub: 'Bận lên là ra dáng', cost: 0, nu: 1, wear: [.021, .021, .024] },
  { id: 'aoden', name: 'Áo thun đen', sub: 'Bận vô thấy ngầu', cost: 120000, wear: [.035, .035, .04] },
  { id: 'aotrang', name: 'Áo thun trắng', sub: 'Sạch sẽ, sáng sủa', cost: 120000, wear: [.90, .90, .90] },
  { id: 'aoxanh', name: 'Áo thun xanh sông Hậu', sub: 'Mát mắt', cost: 130000, wear: [.10, .26, .40] },
  { id: 'aodo', name: 'Áo thun đỏ đô', sub: 'Nổi bật giữa chợ đêm', cost: 130000, wear: [.36, .03, .04] },
  { id: 'aokem', name: 'Áo thun kem', sub: 'Cái áo lúc mới về', cost: 0, wear: [.86, .82, .74] },
  { id: 'aoxam', name: 'Áo thun xám khói', sub: 'Đơn giản mà gọn', cost: 120000, wear: [.24, .25, .27] },
  { id: 'aohong', name: 'Áo thun hồng sen', sub: 'Màu bông sen đất Tây Đô', cost: 140000, wear: [.78, .22, .34] },
  { id: 'aovang', name: 'Áo thun vàng nghệ', sub: 'Sáng nhất đám đông', cost: 140000, wear: [.80, .42, .04] },
  { id: 'aola', name: 'Áo thun xanh lá dừa', sub: 'Mát như vườn cây', cost: 130000, wear: [.06, .28, .13] },
  // nu: hangs in the catalogue, not on the shelf. fourth number of wear: cloth pattern (1 stripes, 2 checks, 3 flag, 4 flowers, 5 two-tone, 6 shirt with buttons)
  { id: 'aosoc', name: 'Áo sọc thủy thủ', sub: 'Đứng mũi ghe là hết ý', cost: 180000, nu: 1, wear: [.03, .06, .16, 1] },
  { id: 'aocaro', name: 'Áo ca rô đỏ', sub: 'Phượt miền Tây', cost: 220000, nu: 1, wear: [.52, .05, .05, 2] },
  { id: 'aoco', name: 'Áo cờ đỏ sao vàng', sub: 'Đi bão là phải có', cost: 100000, nu: 1, wear: [.66, .02, .02, 3] },
  { id: 'aobong', name: 'Áo bông đi chơi', sub: 'Rực rỡ như vườn hoa Sa Đéc', cost: 250000, nu: 1, wear: [.03, .22, .30, 4] },
  { id: 'aophoi', name: 'Áo phối tay', sub: 'Thân trắng tay đen', cost: 180000, nu: 1, wear: [.88, .88, .87, 5] },
  { id: 'aosomi', name: 'Áo sơ mi trắng', sub: 'Đi ăn cưới', cost: 320000, nu: 1, wear: [.90, .91, .93, 6] },
  { id: 'nonla', name: 'Nón lá', sub: 'Che nắng che mưa', cost: 50000, gear: 'dau', show: [232, 212, 160] },
  { id: 'nonden', name: 'Nón kết đen', sub: 'Ngầu mà gọn', cost: 90000, gear: 'dau', show: [34, 35, 40] },
  { id: 'nondo', name: 'Nón kết đỏ', sub: 'Nhìn từ xa cũng thấy', cost: 90000, gear: 'dau', show: [186, 36, 34] },
  { id: 'kinh', name: 'Kính mát', sub: 'Chạy xe khỏi chói', cost: 150000, gear: 'mat', show: [22, 23, 26] },
  { id: 'baloden', name: 'Ba lô xanh', sub: 'Đi xa cho gọn', cost: 350000, gear: 'lung', show: [44, 78, 112] },
  { id: 'balonau', name: 'Ba lô nâu', sub: 'Dân phượt', cost: 390000, gear: 'lung', show: [122, 82, 48] },
  { id: 'tayden', name: 'Quần tây đen', sub: 'Đi với áo polo', cost: 0, nu: 1, leg: [.54, .40, .23], show: [32, 32, 35] },
  { id: 'jeanxanh', name: 'Quần jean xanh', sub: 'Cái quần lúc mới về', cost: 0, leg: [1, 1, 1], show: [58, 82, 124] },
  { id: 'jeanden', name: 'Quần jean đen', sub: 'Đi đâu cũng hợp', cost: 350000, leg: [.34, .27, .20], show: [38, 38, 44] },
  {
    id: 'jeannhat',
    name: 'Quần jean xanh nhạt',
    sub: 'Bụi bụi, trẻ trung',
    cost: 350000,
    leg: [3.0, 2.6, 2.2],
    show: [134, 164, 196]
  },
  {
    id: 'jeannau',
    name: 'Quần kaki nâu',
    sub: 'Lịch sự đi chơi phố',
    cost: 380000,
    leg: [4.4, 2.2, .85],
    show: [150, 116, 78]
  },
  { id: 'jeanxam', name: 'Quần jean xám', sub: 'Không kén áo', cost: 350000, leg: [1.7, 1.25, .85], show: [104, 108, 114] },
  { id: 'xecu', name: 'Xe số cũ của tía', sub: 'Có sẵn ở nhà', cost: 0, own: 'so', col: [.30, .035, .03] },
  { id: 'xeso', name: 'Xe số mới', sub: 'Honda Wave Alpha, bấm G là có', cost: 18000000, own: 'so', col: [.02, .03, .05] },
  { id: 'xega', name: 'Xe tay ga', sub: 'Honda Vision, êm, lướt ngọt', cost: 32000000, own: 'ga', col: [.75, .76, .78] },
  { id: 'sedan', name: 'Xe hơi bốn chỗ', sub: 'Toyota Vios, khỏi lo mưa nắng', cost: 458000000, own: 'sedan', col: [.03, .10, .30] },
  { id: 'suv', name: 'Xe gầm cao', sub: 'Toyota Fortuner, leo lề nhẹ tênh', cost: 1055000000, own: 'suv', col: [.03, .03, .035] },
  {
    id: 'pkl',
    name: 'Mô tô phân khối lớn',
    sub: 'Bốc đầu gió, nghiêng cua',
    cost: 265000000,
    own: 'pkl',
    col: [.02, .10, .46]
  },
  {
    id: 'roadster',
    name: 'Xe mui trần',
    sub: 'Chạy ven sông lúc chiều là hết ý',
    cost: 3100000000,
    own: 'roadster',
    col: [.62, .02, .03]
  },
  { id: 'lux', name: 'Xe sang', sub: 'Mercedes S 450, dài, êm, bóng loáng', cost: 5039000000, own: 'lux', col: [.012, .013, .016] },
  {
    id: 'sport',
    name: 'Siêu xe',
    sub: 'Nhanh nhất Tây Đô, hơn 200 km/h',
    cost: 18000000000,
    own: 'sport',
    col: [.78, .40, .01]
  },
  { id: 'cano', name: 'Ca nô cao tốc', sub: 'Đứng gần sông rồi bấm G', cost: 650000000, own: 'cano', col: [.02, .10, .46] }
];
export const TALK = {
  L: ['Chiều nay bến Ninh Kiều đẹp ghê anh hen.', 'Anh kiếm được bông sen nào chưa? Coi trong sổ của ngoại đó.', 'Tối lên cầu đi bộ đi anh, đèn đẹp lắm.'],
  B: ['Nước lớn rồi đó con. Muốn chạy ghe thì chạy lúc này.', 'Sông này nuôi mấy đời nhà chú rồi.'],
  T: ['Ăn bánh cống hông con? Dì mới chiên nè.', 'Chợ đêm lên đèn là đông nghẹt luôn đó.'],
  S: ['Chuyện xưa thì nhiều, người nghe thì ít.', 'Đi chậm thôi con, mới thấy hết xứ mình.'],
  K: ['Bữa nào chạy vòng nữa hông anh Hai?', 'Đường Hòa Bình tối vắng xe, chạy đã lắm.']
};
export const FARE = {
  hail: ['Xe ôm! Chở tui đi cái coi.', 'Anh ơi, chở em một cuốc đi!', 'Đi hông anh, tui trễ rồi nè.'],
  ok: ['Tới rồi hả? Cảm ơn anh nghen, gởi anh tiền nè.', 'Chạy êm dữ. Khỏi thối nghen.', 'Cảm ơn anh, bữa sau gặp kêu nữa.'],
  bad: ['Chạy gì thấy ghê, tui đi bộ còn sướng hơn!']
};
// strange places: hour = [from, to], only there at that time
export const SECRETS = [
  {
    id: 'ruong',
    name: 'Cái rương trôi dưới chân cầu',
    hint: 'Dưới cầu đi bộ, lúc chiều xuống từ 16 giờ tới 20 giờ.',
    at: [383, -406],
    y: -1.3,
    hour: [16, 20],
    r: 5,
    text: 'Rương gỗ mắc vô chân cầu. Bên trong toàn đồng xu cũ, còn mới tinh như vừa đúc.'
  },
  {
    id: 'trong',
    name: 'Tiếng trống sau Chùa Ông',
    hint: 'Sau lưng Chùa Ông, từ 22 giờ tới 3 giờ.',
    at: [27, -70],
    hour: [22, 3],
    r: 3.5,
    drum: 1,
    text: 'Tiếng trống ngưng ngay khi bạn bước tới. Trên nền gạch có mười dấu tay còn ướt.'
  },
  {
    id: 'ham',
    name: 'Cửa hầm chợ cổ',
    hint: 'Phía sau nhà lồng chợ cổ, đêm khuya mới hé.',
    at: [27, 236],
    hour: [21, 4],
    r: 3,
    tunnel: [46, 9],
    text: 'Nắp hầm hé ra. Bạn lần theo bậc đá, đi mãi trong tiếng nước nhỏ, rồi ngoi lên ngay bến tàu.'
  },
  {
    id: 'xuong',
    name: 'Chiếc xuồng không người',
    hint: 'Giữa sông, từ nửa đêm tới 4 giờ sáng.',
    at: [214, -92],
    y: -1.3,
    hour: [0, 4],
    r: 9,
    boat: 1,
    text: 'Xuồng tự trôi ngược nước, mái chèo còn ấm. Bạn vừa chạm mũi xuồng thì nó tan vào sương.'
  },
  {
    id: 'chuong',
    name: 'Tiếng chuông không người kéo',
    hint: 'Nhà thờ Chánh tòa, lúc 3 tới 5 giờ sáng.',
    at: [-336, 737],
    hour: [3, 5],
    r: 5,
    bell: 1,
    text: 'Chuông ngân đúng bảy tiếng. Dây kéo chuông thì cuộn gọn, bụi còn nguyên.'
  },
  {
    id: 'ca',
    name: 'Giọng ca cuối bến',
    hint: 'Cuối bến Ninh Kiều phía bắc, từ 20 giờ tới 23 giờ.',
    at: [268, -334],
    hour: [20, 23],
    r: 4,
    song: 1,
    text: 'Tiếng sáo vọng lên từ mặt nước, mỗi đêm một câu, chưa ai nghe hết bài.'
  },
  {
    id: 'long',
    name: 'Lồng đèn trên trời',
    hint: 'Bay lên cao phía trung tâm thương mại, sau 19 giờ.',
    at: [-215, -85],
    y: 62,
    hour: [19, 5],
    r: 14,
    fly: 1,
    text: 'Lồng đèn giấy lơ lửng, không dây, không gió. Trong đèn có tên của người vừa nhìn thấy nó.'
  }
];
export const FOUND = ['Một bông sen đèn ấm trong lòng tay.', 'Bông sen sáng lên khi bạn chạm vào.', 'Có chữ ngoại viết trên cánh sen: giữ giùm ngoại.'];
