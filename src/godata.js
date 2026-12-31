// GO! Cần Thơ: who trades where, what hangs over which aisle, what things cost. Names are plain type, never logos.
// Sources and what is guessed: docs/NOI-THAT.md.
const S = (n, k, b = '#f6f4ef', t = '#1b1b1e') => [n, k, b, t];
export const GOSHOPS = {
  FL: [S('KFC', 'an', '#b3141c', '#fff'), S('Jollibee', 'an', '#e02a2f', '#fff'), S('Pizza Hut', 'an', '#1e1a1a', '#ff5a48')],
  FR: [S('Tous Les Jours', 'cafe', '#1d4a3a', '#f4ecd8'), S('Lotteria', 'an', '#d8232f', '#fff'), S('Trung Nguyên', 'cafe', '#3b1f14', '#f2c25a')],
  FOOD: [S('Hủ tiếu · Phở', 'q', '#c8202c', '#fff'), S('Cơm tấm · Cơm gà', 'q', '#c9803a', '#fff'), S('Bánh xèo miền Tây', 'q', '#2f7d3a', '#fff6d0'), S('Lẩu · Nướng', 'q', '#7a1d18', '#ffd98a'), S('Bún · Mì cay', 'q', '#c23a1c', '#fff'), S('Trà sữa · Chè', 'q', '#7a5a8c', '#fff')],
  BL: [S('PNJ', 'vang', '#12397c', '#f4d27a'), S('The Face Shop', 'thom', '#2f7a4c', '#fff'), S('Blue Exchange', 'ao', '#1c62ac', '#fff'), S('Ninomaxx', 'jean', '#17171a', '#fff')],
  BR: [S('John Henry', 'ao', '#1b2a4e', '#fff'), S('Supersports', 'giay', '#d8232f', '#fff'), S('Samsung', 'dt', '#14286e', '#fff'), S('FPT Shop', 'dt', '#d4252b', '#fff')],
  IL: [S('Mắt kính', 'kinh', '#0e6a7a', '#fff'), S('Mỹ phẩm', 'thom', '#c8486e', '#fff'), S('Nhà sách', 'sach', '#e4a11c', '#3a2408'), S('Giày dép', 'giay', '#28282c', '#fff')],
  IR: [S('Túi xách', 'tui', '#8a5a34', '#fff'), S('Đồng hồ', 'dho', '#17181c', '#f3d9a4'), S('Quà lưu niệm', 'mini', '#2f8f86', '#fff'), S('Đồ em bé', 'ao', '#f3a6bb', '#5b2333')],
  R: [S('tiNiWorld', 'tini', '#f58a1f', '#fff'), S('Kubo', 'choi', '#3aa7de', '#fff'), S('Look Kool', 'ao', '#f0c21e', '#1b1b1b')],
  UP: [S('Vua Nệm', 'nem', '#1a3f94', '#fff'), S('LUG.vn', 'vali', '#f07a1c', '#fff'), S('Nhà thuốc', 'thuoc', '#168a4a', '#fff')],
  CINE: [S('Lotte Cinema', 'rap', '#b3141c', '#fff')], GAME: [S('GAMES', 'game', '#0f3a1c', '#9cff6a')]
};
export const GONAMES = Object.values(GOSHOPS).flat();
GONAMES.push(S('Kem · Nước ép', '', '#f07a9a', '#fff'), S('Phụ kiện điện thoại', '', '#26282e', '#fff'), S('Hạt dinh dưỡng', '', '#8a5a2c', '#ffe9c0'));
export const GR = 8;
// red bands over the fresh counters, 4:1, four to a picture; second word picks the outline drawing beside the letters
export const BANDS = [['Rau củ quả', 'carot'], ['Thịt các loại', 'thit'], ['Thủy hải sản', 'ca'], ['Bánh mì tươi', 'banh'], ['Đồ ăn chín', 'ga'], ['Sữa · Trứng', 'sua'], ['Trái cây', 'tao'], ['Đông lạnh', 'tuyet']];
// 8:1 boards, eight to a picture: aisle numbers, green and black sub bands over the chillers, ways
export const BOARDS = [
  ['1  Mì · Phở · Cháo', 0], ['2  Gạo · Gia vị · Dầu ăn', 0], ['3  Bánh kẹo · Snack', 0], ['4  Nước ngọt · Bia', 0], ['5  Sữa · Cà phê · Trà', 0], ['6  Bột giặt · Nước xả', 0], ['7  Dầu gội · Mỹ phẩm', 0], ['8  Gia dụng · Nhà bếp', 0],
  ['9  Điện máy · Đồ chơi', 0], ['Rau củ quả các loại   ·   Nấm   ·   Đậu hũ', 1], ['Thịt viên   ·   Đóng vỉ các loại   ·   Xúc xích', 2], ['Sữa tươi   ·   Sữa chua   ·   Phô mai', 1], ['Tôm   ·   Cá   ·   Mực   ·   Nghêu sò', 2], ['Tính tiền', 0], ['Tự tính tiền', 3], ['Chăm sóc khách hàng', 3],
  ['Tết trọn vị nhà', 4], ['Giá luôn luôn rẻ hơn', 5], ['Siêu thị ↑ Tầng trên', 3], ['Khu ẩm thực ←', 3], ['Thang máy · Nhà vệ sinh', 3], ['Rạp phim · Khu trò chơi', 3], ['Tủ gửi đồ miễn phí', 0], ['Lối ra', 6]
];
// what can be bought: [name, price in đồng, sold by]. Every price seen in GO! is read from here, so tag, card and till agree
export const STANDS = [ // the fruit and vegetable stands, in the order gobuild.js sets them out
  ['Cải thảo', 9900, 'ký'], ['Cải ngọt', 14900, 'ký'], ['Cà chua', 19900, 'ký'], ['Dưa leo', 15900, 'ký'], ['Cà rốt', 17900, 'ký'], ['Rau muống', 12900, 'ký'],
  ['Thanh long', 22500, 'ký', 1], ['Cam sành', 25900, 'ký', 1], ['Chuối già', 16900, 'ký', 1], ['Dưa hấu', 12900, 'ký', 1], ['Táo đỏ', 49900, 'ký', 1], ['Quýt đường', 39900, 'ký', 1],
  ['Cà tím', 17900, 'ký'], ['Khoai tây', 22900, 'ký'], ['Bí đỏ', 16900, 'ký'], ['Củ cải trắng', 13900, 'ký'], ['Rau dền', 12500, 'ký'], ['Ổi xanh', 19500, 'ký', 1], ['Dưa lưới', 45900, 'ký', 1], ['Bắp Mỹ', 9500, 'trái']
];
export const GOODS_GO = {
  rau: STANDS.filter(q => !q[3]), trai: STANDS.filter(q => q[3]),
  thit: [['Ba rọi heo', 119000, 'ký'], ['Sườn non', 159000, 'ký'], ['Đùi gà', 62900, 'ký']], ca: [['Cá lóc', 69000, 'ký'], ['Tôm sú', 245000, 'ký'], ['Mực ống', 189000, 'ký']], banh: [['Bánh mì đặc ruột', 6500, 'ổ'], ['Bánh bông lan', 35000, 'hộp'], ['Bánh sừng bò', 12000, 'cái']],
  chin: [['Gà quay', 119000, 'con'], ['Cơm chiên', 35000, 'hộp'], ['Chả giò', 45000, 'hộp']], sua: [['Sữa tươi', 33500, 'lốc 4'], ['Sữa chua', 28900, 'lốc 4'], ['Trứng gà', 33900, 'hộp 10']], lanh: [['Kem hộp', 79000, 'hộp'], ['Há cảo', 58900, 'gói']],
  tet: [['Hạt điều', 159000, 'hũ'], ['Mứt dừa', 59000, 'hộp'], ['Kẹo dẻo', 35900, 'gói'], ['Giỏ quà Tết', 499000, 'giỏ']],
  mi: [['Thùng mì gói', 118000, 'thùng 30'], ['Phở gói', 9500, 'gói']], gao: [['Gạo ST25', 185000, 'bao 5 ký'], ['Nước mắm', 45900, 'chai'], ['Dầu ăn', 52900, 'chai 1 lít']], snack: [['Bánh snack', 11900, 'gói'], ['Bánh quy hộp', 89000, 'hộp']], nuoc: [['Nước suối', 5500, 'chai'], ['Nước ngọt', 62900, 'lốc 6']],
  tra: [['Cà phê gói', 64900, 'bịch'], ['Trà lài', 32500, 'hộp']], giat: [['Bột giặt', 139000, 'bịch'], ['Nước xả vải', 98500, 'túi']], goi: [['Dầu gội', 129000, 'chai'], ['Kem đánh răng', 36900, 'tuýp']], nha: [['Chảo chống dính', 199000, 'cái'], ['Bộ ly thủy tinh', 119000, 'bộ 6']], may: [['Quạt để bàn', 389000, 'cái'], ['Nồi cơm điện', 690000, 'cái']]
};
export const PRICE_GO = Object.fromEntries(Object.values(GOODS_GO).flat().map(q => [q[0], q[1]]));
export const TAGS = ['mi', 'gao', 'snack', 'nuoc', 'tra', 'giat', 'goi', 'nha', 'sua', 'lanh', 'chin', 'banh', 'thit', 'ca', 'tet', 'rau']; // rows of shelf-edge tags
// hanging price cards: goods, colour of the goods, shape
export const POSTERS = [
  ['Cải thảo', '#bfe08a', 'la'], ['Dưa hấu', '#3f8f3a', 'to'], ['Thanh long', '#e23a7a', 'tron'], ['Cam sành', '#f08a1e', 'tron'],
  ['Ba rọi heo', '#e88a8a', 'thit'], ['Cá lóc', '#6a7f8c', 'ca'], ['Gạo ST25', '#f2e2a8', 'bao'], ['Mứt dừa', '#f6d7dd', 'la']
].map(([n, c, k]) => [n, PRICE_GO[n].toLocaleString('vi-VN'), c, k]);
export const PRINTS = { FRUIT: 0, WAVE: 1, TET: 2, LUON: 3 };
