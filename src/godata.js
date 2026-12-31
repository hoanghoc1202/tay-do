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
// hanging price cards: goods, price, colour of the goods, shape
export const POSTERS = [
  ['Cải thảo', '9.900', '#bfe08a', 'la'], ['Dưa hấu', '12.900', '#3f8f3a', 'to'], ['Thanh long', '22.500', '#e23a7a', 'tron'], ['Cam sành', '25.900', '#f08a1e', 'tron'],
  ['Ba rọi heo', '119.000', '#e88a8a', 'thit'], ['Cá lóc', '69.000', '#6a7f8c', 'ca'], ['Gạo ST25', '185.000', '#f2e2a8', 'bao'], ['Mứt dừa', '59.000', '#f6d7dd', 'la']
];
export const PRINTS = { FRUIT: 0, WAVE: 1, TET: 2, LUON: 3 };
// what can be put in the basket: [name, coins]
export const GOODS_GO = {
  rau: [['Cải thảo', 10], ['Cà chua', 12], ['Dưa leo', 9], ['Cà rốt', 11], ['Bầu, bí', 10]], trai: [['Thanh long', 22], ['Cam sành', 26], ['Chuối cau', 15], ['Dưa hấu', 25], ['Xoài cát', 35]],
  thit: [['Ba rọi heo', 60], ['Sườn non', 75], ['Đùi gà', 40]], ca: [['Cá lóc', 45], ['Tôm sú', 90], ['Mực ống', 80]], banh: [['Bánh mì đặc ruột', 8], ['Bánh bông lan', 25], ['Bánh sừng bò', 18]],
  chin: [['Gà quay', 95], ['Cơm chiên', 30], ['Chả giò', 25]], sua: [['Sữa tươi', 30], ['Sữa chua', 22], ['Trứng gà', 32]], lanh: [['Kem hộp', 45], ['Há cảo', 38]], tet: [['Hạt điều', 85], ['Mứt dừa', 40], ['Kẹo dẻo', 30], ['Giỏ quà Tết', 300]],
  mi: [['Thùng mì gói', 95], ['Phở gói', 12]], gao: [['Gạo ST25 5 ký', 180], ['Nước mắm', 38], ['Dầu ăn', 45]], snack: [['Bánh snack', 12], ['Bánh quy hộp', 60]], nuoc: [['Nước suối', 6], ['Lốc nước ngọt', 55]],
  tra: [['Cà phê gói', 55], ['Trà lài', 30]], giat: [['Bột giặt', 90], ['Nước xả vải', 75]], goi: [['Dầu gội', 85], ['Kem đánh răng', 32]], nha: [['Chảo chống dính', 160], ['Bộ ly thủy tinh', 90]], may: [['Quạt để bàn', 280], ['Nồi cơm điện', 450]]
};
