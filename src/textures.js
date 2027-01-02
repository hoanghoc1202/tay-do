// Every surface in the game is painted here at start-up on 512px canvases.
// Mask meaning on walls: white = takes the building colour, grey = keeps its own colour, black = window glass. On cut-outs the mask is coverage.
import { NAMES as NAMES_M, ROWS, NML } from './malldata.js';
import { BADGES } from './fleet.js';
import { L, LN } from './layers.js';
import { NAMES, lines } from './blockdata.js';
import { Rng, clamp } from './util.js';
import { PDP_SIGNS } from './phandinhphung.js';
import { VISIT_TEXT } from './visitdata.js';
import { paintGo } from './gotex.js';
import { HANG_DUA_SIGNS } from './hangdua.js';
import { CAMP_SIGNS } from './camp.js';
import { SPORTS_SIGNS } from './sports.js';
import { VENUE_SIGNS } from './localvenues.js';
import { CORNER_SIGNS } from './cornerdata.js';
const S = 512, TAU = Math.PI * 2;
const ctx2 = (w = S, h = S) => {
  const options = { willReadFrequently: true };
  let ctx;
  if (typeof OffscreenCanvas === 'function') {
    try { ctx = new OffscreenCanvas(w, h).getContext('2d', options); } catch { }
  }
  ctx ||= Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', options);
  if (!ctx.roundRect) ctx.roundRect = (x, y, width, height, radius) => {
    const max = Math.min(width, height) / 2;
    const [tl, tr, br, bl] = (Array.isArray(radius) ? radius : [radius, radius, radius, radius]).map(r => Math.min(r, max));
    ctx.moveTo(x + tl, y);
    ctx.arcTo(x + width, y, x + width, y + height, tr);
    ctx.arcTo(x + width, y + height, x, y + height, br);
    ctx.arcTo(x, y + height, x, y, bl);
    ctx.arcTo(x, y, x + width, y, tl);
    ctx.closePath();
  };
  return ctx;
};
export function fbm(seed, fx, fy, oct, gain = .5, n = S) {
  const o = new Float32Array(n * n), R = new Rng(seed);
  let amp = 1, tot = 0;
  for (let k = 0; k < oct; k++) {
    const w = fx << k, h = fy << k, l = new Float32Array(w * h);
    for (let i = 0; i < l.length; i++) l[i] = R.n();
    for (let y = 0; y < n; y++) {
      const v = y / n * h, j = v | 0, b = v - j, sb = b * b * (3 - 2 * b), r0 = j * w, r1 = ((j + 1) % h) * w;
      for (let x = 0; x < n; x++) {
        const u = x / n * w, i = u | 0, a = u - i, sa = a * a * (3 - 2 * a), i1 = (i + 1) % w;
        o[y * n + x] += amp * ((l[r0 + i] * (1 - sa) + l[r0 + i1] * sa) * (1 - sb) + (l[r1 + i] * (1 - sa) + l[r1 + i1] * sa) * sb);
      }
    }
    tot += amp;
    amp *= gain;
  }
  let lo = 1e9, hi = -1e9;
  for (const v of o) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  for (let i = 0; i < o.length; i++) o[i] = (o[i] - lo) / (hi - lo);
  return o;
}
const grey = (map, lo, hi, pow = 1) => {
  const n = Math.sqrt(map.length), c = ctx2(n, n), d = c.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const v = lo + (hi - lo) * Math.pow(map[i], pow);
    d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v;
    d.data[i * 4 + 3] = 255;
  }
  c.putImageData(d, 0, 0);
  return c.canvas;
};
const rgb = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`, G5 = '#808080';

const SIGNS = [
  ['PHỞ ÚT MẬP', 'Phở bò · Hủ tiếu · Bò kho', '#c8201e', '#fff', '#ffd23c', '🍜'],
  ['CƠM TẤM CÔ BA', 'Sườn · Bì · Chả · Trứng', '#0a6b3d', '#fff36b', '#fff', '🍚'],
  ['CÀ PHÊ BẾN ĐỢI', 'Cà phê · Sinh tố · Nước ép', '#3b2417', '#f3d9a4', '#fff', '☕'],
  ['NHÀ THUỐC AN LÀNH', 'Bán thuốc theo toa · Tư vấn tận tình', '#0b7a3e', '#fff', '#c8ffd8', '➕'],
  ['TIỆM VÀNG LÚA CHÍN', 'Vàng · Bạc · Đá quý', '#a30d14', '#ffd84a', '#fff', '💍'],
  ['ĐIỆN THOẠI SAO ĐÊM', 'Mua bán · Sửa chữa · Phụ kiện', '#0a3d91', '#fff', '#ffd23c', '📱'],
  ['TẠP HÓA CHỊ HAI', 'Bánh kẹo · Nước ngọt · Gia vị', '#f2c21a', '#b3161b', '#1b3f8b', '🧺'],
  ['SỬA XE ANH TÁM', 'Vá ép · Thay nhớt · Rửa xe', '#1454a4', '#fff', '#ffe14a', '🛵'],
  ['HỦ TIẾU CHÚ SÁU', 'Nam Vang · Khô · Nước', '#e9e4d6', '#b3161b', '#1b3f8b', '🍜'],
  ['BÚN RIÊU DÌ TƯ', 'Bún riêu · Bún mắm · Bún nước lèo', '#b3161b', '#ffe89a', '#fff', '🍲'],
  ['TRÀ SỮA MÂY HỒNG', 'Trân châu · Kem cheese · Trái cây', '#f49ac1', '#fff', '#7c1d4d', '🧋'],
  ['THỜI TRANG MỘNG MƠ', 'Áo dài · Đầm · Đồ bộ', '#5a1e63', '#ffd9f2', '#fff', '👗'],
  ['GIÀY DÉP BƯỚC XANH', 'Nam · Nữ · Trẻ em', '#0c8a7c', '#fff', '#fff4a8', '👟'],
  ['VẢI SỢI THU CÚC', 'Lụa · Gấm · Kate · May đo', '#8d1b4a', '#ffe7a8', '#fff', '🧵'],
  ['MẮT KÍNH TINH ANH', 'Đo mắt miễn phí', '#ffffff', '#0a4d9e', '#d2232a', '👓'],
  ['NHÀ SÁCH TRANG GIẤY', 'Sách · Vở · Văn phòng phẩm', '#1b63b0', '#fff', '#ffe14a', '📚'],
  ['HỚT TÓC THANH NIÊN', 'Cắt · Gội · Uốn · Nhuộm', '#202b3a', '#ff5a4d', '#fff', '✂️'],
  ['BÁNH MÌ LÒ THAN', 'Thịt nướng · Chả · Pate', '#f6a21c', '#7a1410', '#fff', '🥖'],
  ['LẨU MẮM MIỆT VƯỜN', 'Đặc sản miền Tây', '#154c2c', '#ffe07a', '#fff', '🍲'],
  ['CHÈ CÔ LÀI', 'Chè bưởi · Chè thưng · Sâm lạnh', '#f7efd8', '#c23b6b', '#2e7d4f', '🍧'],
  ['TRÁI CÂY VƯỜN NHÀ', 'Sầu riêng · Măng cụt · Vú sữa', '#2e8b37', '#fff', '#ffe14a', '🥭'],
  ['ĐẶC SẢN CHÍN RỒNG', 'Khô · Mắm · Bánh pía · Rượu mận', '#7b2d12', '#ffd77a', '#fff', '🎁'],
  ['NEM NƯỚNG BÀ BẢY', 'Cuốn bánh tráng · Tương đậu', '#d8361f', '#fff', '#ffe89a', '🍢'],
  ['BÁNH CỐNG DÌ CHÍN', 'Giòn rụm · Nóng hổi', '#ffcf33', '#7a1b10', '#7a1b10', '🍤'],
  ['VỊT NẤU CHAO ÔNG HAI', 'Từ 16g đến khuya', '#a3231c', '#ffe07a', '#fff', '🦆'],
  ['ỐC ĐÊM', 'Ốc · Nghêu · Sò · Tôm · Cua', '#112a4d', '#5ee0ff', '#fff', '🐚'],
  ['KHÁCH SẠN SÔNG TRĂNG', 'Hotel · Phòng đẹp nhìn ra sông', '#0c2c54', '#ffe5a0', '#fff', '🌙'],
  ['NHÀ NGHỈ HOA SÚNG', 'Máy lạnh · Nước nóng · Wifi', '#e8f0f4', '#0a6fa8', '#c2185b', '🛏️'],
  ['VĂN PHÒNG PHẨM NÉT CHỮ', 'Photocopy · In màu · Đóng tập', '#ffffff', '#c4161c', '#1b3f8b', '✏️'],
  ['GIẶT ỦI TINH TƯƠM', 'Lấy liền trong ngày', '#1fa3dc', '#fff', '#fff', '👕'],
  ['ĐIỆN LẠNH GIÓ MÁT', 'Máy lạnh · Tủ lạnh · Quạt', '#0a62b5', '#fff', '#a8e6ff', '❄️'],
  ['ĐỒNG HỒ TÍCH TẮC', 'Thay pin · Lau dầu · Bán mới', '#1d1d22', '#ffd36b', '#fff', '⌚'],
  ['HOA TƯƠI NẮNG SỚM', 'Hoa cưới · Lẵng hoa · Giao tận nơi', '#f9dfe8', '#b01f5c', '#2e7d4f', '💐'],
  ['GẠO NGON ĐỒNG BẰNG', 'Nàng Hương · Lài Sữa · Nếp', '#d9a520', '#fff', '#5a2b00', '🌾'],
  ['CỬA SẮT – INOX BA LONG', 'Lan can · Mái che · Cửa cuốn', '#d7dce0', '#c4161c', '#143c7a', '🔧'],
  ['VỎ XE – NHỚT NĂM KHÁNH', 'Thay vỏ lấy liền', '#ffd400', '#111', '#c4161c', '🛞'],
  ['BIDA PHỐ CHỢ', 'Mở cửa tới 23 giờ', '#0c3b2a', '#fff', '#ff5a4d', '🎱'],
  ['KARAOKE ĐÊM TRĂNG', 'Âm thanh xịn · Phòng lạnh', '#3a0d5e', '#ff7ae0', '#7ae7ff', '🎤'],
  ['SPA HƯƠNG TRÀM', 'Gội đầu dưỡng sinh · Massage chân', '#e9f3ec', '#1d6b4a', '#a06a2c', '🌿'],
  ['TÓC ĐẸP HƯƠNG LY', 'Uốn · Duỗi · Nhuộm · Phục hồi', '#1a1a1e', '#ff9ccf', '#fff', '💇'],
  ['TRUNG TÂM ANH NGỮ', 'Thiếu nhi · Giao tiếp · Luyện thi', '#e6382e', '#fff', '#ffe14a', '🔤'],
  ['MẸ VÀ BÉ BI BO', 'Sữa · Tã · Đồ chơi', '#ff9b3d', '#fff', '#17406e', '🍼'],
  ['THÚ CƯNG MƯỚP', 'Thức ăn · Tắm · Cắt tỉa lông', '#7fc6a4', '#22403a', '#fff', '🐾'],
  ['MÁY TÍNH BỐN SÁU', 'Laptop · Linh kiện · Camera', '#123c69', '#6fe3ff', '#fff', '💻'],
  ['VÉ XE – TÀU – MÁY BAY', 'Đặt chỗ nhanh · Giao vé tận nhà', '#f6f6f2', '#0a57a4', '#d2232a', '🎫'],
  ['XÔI CHÁO BÀ TÁM', 'Từ 5 giờ sáng', '#fff0b8', '#a8321c', '#2e6b36', '🥣'],
  ['LÒ BÁNH TÉT LÁ CẨM', 'Nhân đậu · Nhân thịt trứng muối', '#4a1c5c', '#ffd77a', '#fff', '🫔'],
  ['NƯỚC MÍA – RAU MÁ', 'Mát lành · Vệ sinh', '#5fae3c', '#fff', '#ffef7a', '🥤'],
  ['QUÁN NHẬU BỜ KÈ', 'Bia lạnh · Mồi ngon · View sông', '#c23616', '#fff', '#ffe89a', '🍻'],
  ['CÀ PHÊ VÕNG', 'Nghỉ trưa · Wifi · Đá me', '#24603c', '#fff', '#ffe89a', '☕'],
  ['TƯỢNG GỖ TÁM HIỀN', 'Mỹ nghệ · Lộc bình · Tranh gỗ', '#5a3419', '#f3d18a', '#fff', '🪵'],
  ['ĐÈN TRANG TRÍ SÁNG NHÀ', 'Đèn chùm · Đèn led · Ổ cắm', '#1c2f55', '#ffe26b', '#fff', '💡'],
  ['NỘI THẤT NHÀ MỚI', 'Bàn ghế · Tủ · Giường · Nệm', '#8c5a2b', '#fff', '#ffe7b8', '🛋️'],
  ['CHĂN DRAP GỐI NỆM', 'Giá xưởng', '#3e64a8', '#fff', '#ffe14a', '🛏️'],
  ['TIỆM ẢNH NỤ CƯỜI', 'Chụp thẻ lấy liền · Ảnh cưới', '#ffffff', '#d2436b', '#444', '📷'],
  ['PHỤ TÙNG XE MÁY SÁU ĐỨC', 'Sỉ và lẻ', '#0f2c66', '#ffd400', '#fff', '⚙️'],
  ['CÁ KIỂNG ĐẠI DƯƠNG', 'Hồ cá · Thủy sinh', '#08415c', '#7ff0e6', '#fff', '🐠'],
  ['ĐỒ CHƠI CÒ LẢ', 'Lắp ráp · Búp bê · Diều', '#ffcc4d', '#d2232a', '#1b4fa0', '🧸'],
  ['ÁO CƯỚI TƠ HỒNG', 'Thuê · May · Trang điểm', '#fbe9ef', '#c0396f', '#8d6a3b', '👰'],
  ['TRÀ – CÀ PHÊ PHÙ SA', 'Rang xay tại chỗ', '#efe2c8', '#5a2f16', '#8a5a2e', '🫖'],
  ['SỮA HẠT – NGŨ CỐC', 'Tươi mỗi ngày', '#f4f0e0', '#5b7f2b', '#a0692c', '🌰'],
  ['KIM KHÍ ĐIỆN MÁY', 'Dụng cụ · Máy bơm · Dây điện', '#e2e6ea', '#0d3f86', '#c4161c', '🔩'],
  ['CÂU LẠC BỘ THỂ HÌNH', 'Gym · Yoga · Boxing', '#17181c', '#ff4338', '#fff', '🏋️'],
  ['QUÁN CHAY AN NHIÊN', 'Cơm · Bún · Lẩu nấm', '#7a4a12', '#ffe9a8', '#fff', '🪷'],
  // from here on boards are numbered straight: board 64 + n
  ['BÁNH XÈO CỐNG CHÙA', 'Bánh xèo · Gỏi cuốn · Rau rừng', '#f4e3b0', '#8a1f12', '#2e6b36', '🥞', 3],
  ['CÀ PHÊ SÂN VƯỜN', 'Yên tĩnh · Mát mẻ', '#e8e2d2', '#33432c', '#7a5a34', '☕', 7],
  ['VLXD HƯNG THỊNH', 'Cát · Đá · Xi măng · Gạch · Sắt', '#1a4d9c', '#fff', '#ffd400', '🧱', 6],
  ['TÔN – XÀ GỒ BẢY LỰC', 'Cán tôn tại chỗ', '#cfd8dd', '#0d4a8a', '#c4161c', '🏗️', 6],
  ['SƠN NƯỚC BẢY MÀU', 'Pha màu bằng máy', '#ffffff', '#d2232a', '#1b63b0', '🎨', 6],
  ['ĐIỆN NƯỚC ÚT THƠ', 'Sửa nhanh · Có mặt sau 15 phút', '#ffe14a', '#1b3f8b', '#c4161c', '🔌', 6],
  ['RỬA XE TÁM CHƯƠNG', 'Rửa xe · Hút bụi · Thay nhớt', '#0e86c8', '#fff', '#ffe14a', '🚿', 6],
  ['TIỆM MAY ÁO DÀI NGỌC', 'May đo · Lấy gấp', '#7a1238', '#ffe3c0', '#fff', '🪡', 2],
  ['GIÀY BA LÔ TÚI XÁCH', 'Đồng giá 199K', '#e02020', '#fff', '#ffe14a', '🎒', 2],
  ['QUẦN ÁO TRẺ EM BI BI', 'Từ 0 đến 12 tuổi', '#ffe9f0', '#d9467f', '#2a7fb8', '🧒', 2],
  ['ĐỒ LÓT – ĐỒ BỘ CHỊ TƯ', 'Hàng mới mỗi tuần', '#f7c6d6', '#8a1b4d', '#5a1e63', '👚', 2],
  ['TRẠM SẠC ĐIỆN THOẠI', 'Pin · Ốp lưng · Dán màn hình', '#111418', '#39d0ff', '#fff', '🔋', 5],
  ['CAMERA AN TÂM', 'Lắp đặt · Bảo hành tận nơi', '#0c2f66', '#fff', '#ffcf33', '📹', 5],
  ['TỦ THUỐC XANH', 'Thuốc · Thiết bị y tế', '#e8f6ee', '#0b7a3e', '#0a57a4', '💊', 4],
  ['PHÒNG KHÁM MẮT SÁNG', 'Khám từ 17g đến 20g', '#ffffff', '#0a7a8a', '#c4161c', '🩺', 4],
  ['TẠP HÓA NĂM RẠNG', 'Bia · Nước ngọt · Gạo · Gas', '#0f8a4a', '#fff', '#ffe14a', '🥫', 1],
  ['ĐẠI LÝ GAS – NƯỚC SUỐI', 'Gọi là giao', '#1670c0', '#fff', '#ffe14a', '💧', 1],
  ['TRỨNG GÀ TRỨNG VỊT', 'Sỉ và lẻ', '#fbf3d6', '#a8461c', '#5a2b00', '🥚', 1],
  ['CƠM GÀ XỐI MỠ', 'Gà giòn · Canh chua · Trà đá', '#d92a1c', '#fff36b', '#fff', '🍗', 3],
  ['HỦ TIẾU GÕ', 'Từ 17 giờ', '#fff6de', '#c4242b', '#1b3f8b', '🍜', 3],
  ['BÁNH CANH GIÒ HEO', 'Bún · Bánh canh · Cháo lòng', '#0a5f8a', '#fff', '#ffe14a', '🥘', 3],
  ['CƠM CHAY TÂM AN', 'Buffet rằm và mùng một', '#6b3d10', '#ffe9a8', '#fff', '🥗', 3],
  ['TRÀ SỮA NHÀ LÁ', 'Size lớn 25K', '#d8ead0', '#2c5a34', '#a8461c', '🧋', 7],
  ['SINH TỐ CÔ HƯƠNG', 'Bơ · Mãng cầu · Dâu tằm', '#ff8a1f', '#fff', '#5a2b00', '🥑', 7],
  ['KEM BƠ BỜ HỒ', 'Kem bơ · Yaourt dẻo', '#dff2ea', '#2a7a5a', '#c23b6b', '🍨', 7],
  ['NỆM MÚT GIA ĐÌNH', 'Trả góp 0%', '#13408a', '#fff', '#ffd400', '🛏️', 1],
  ['MỸ PHẨM HOA MỘC', 'Hàng có hóa đơn', '#fdeef2', '#b8436a', '#444444', '💄', 4],
  ['SÁCH CŨ ÔNG GIÁO', 'Mua · Bán · Đổi', '#3a2a1c', '#f0d9a8', '#fff', '📖', 1],
  ['IN – PHOTO MINH CHÂU', 'In màu · In bảng hiệu', '#ffffff', '#1b63b0', '#d2232a', '🖨️', 5],
  ['TIỆM GỖ THẦY BA', 'Cửa · Tủ · Bàn thờ', '#5a3419', '#ffe2ae', '#fff', '🪑', 6],
  ['VÀNG BẠC KIM PHÁT ĐẠT', 'Mua bán đúng giá', '#8c0d14', '#ffe07a', '#fff', '💎', 5],
  ['BẢO HIỂM XE – VÉ SỐ', 'Đại lý cấp một', '#ffd23c', '#a30d14', '#1b3f8b', '🎟️', 1]
];
export const signAt = k => k < 64 ? ((k >> 2) * 4 + (k & 3) * 17) % 64 : k;
export const SIGNCAT = '3374551633722251433711333344126511664444411543373765624611277643'.split('').map(Number).concat(SIGNS.slice(64).map(s => s[6]));
const VS = [
  ['KHÁCH SẠN', '#0c2c54', '#ffe5a0'],
  ['NHÀ THUỐC', '#0b7a3e', '#fff'],
  ['CÀ PHÊ', '#4a2a17', '#ffe1a6'],
  ['HOTEL', '#a3131c', '#fff'],
  ['KARAOKE', '#3a0d5e', '#ff8ae6'],
  ['PHỞ', '#c8201e', '#ffe14a'],
  ['TIỆM VÀNG', '#a30d14', '#ffd84a'],
  ['SPA', '#e9f3ec', '#1d6b4a'],
  ['LẨU – NƯỚNG', '#7b1410', '#ffe07a'],
  ['MẮT KÍNH', '#ffffff', '#0a4d9e'],
  ['BIDA', '#0c3b2a', '#fff'],
  ['ĐIỆN THOẠI', '#0a3d91', '#fff'],
  ['HỚT TÓC', '#202b3a', '#ff6a5d'],
  ['CƠM NIÊU', '#c65a12', '#fff'],
  ['NHÀ NGHỈ', '#0a6fa8', '#fff'],
  ['VÉ TÀU XE', '#f6f6f2', '#c4161c']
];
const BIGS = [
  ['ĐIỆN MÁY CHÍN RỒNG', 'Tivi · Tủ lạnh · Máy giặt · Trả góp', '#d2101a', '#e8450f', '#fff', '#ffe14a'],
  ['THỜI TRANG MỘNG MƠ', 'Bộ sưu tập nắng phương Nam', '#7a1e66', '#d9467f', '#fff', '#ffe0ef'],
  ['NGÂN HÀNG PHÙ SA', 'Phòng giao dịch Ninh Kiều', '#0a5a3a', '#12905a', '#fff', '#ffe89a'],
  ['NHÀ HÀNG BÔNG ĐIÊN ĐIỂN', 'Món ngon miền Tây · Tiệc cưới', '#c98a0c', '#f2c12e', '#5a1a08', '#fff'],
  ['CÀ PHÊ BẾN ĐỢI', 'Từ 6 giờ sáng tới 22 giờ', '#2c1a10', '#6b4226', '#f3d9a4', '#fff'],
  ['TRUNG TÂM ANH NGỮ', 'Học thử miễn phí', '#1b4fa0', '#2f86e0', '#fff', '#ffe14a'],
  ['SIÊU THỊ MẸ VÀ BÉ', 'Mọi thứ bé cần', '#ff8a1f', '#ffc24a', '#fff', '#17406e'],
  ['KHÁCH SẠN SÔNG TRĂNG', 'Hotel ★ ★ ★ Rooftop view sông', '#0a1f44', '#1d4d8c', '#ffe5a0', '#fff']
];
const FONTS = ['"Be Vietnam Pro"', '"Paytone One"', '"Lobster"', '"Oswald"', '"Baloo 2"', '"Bungee"'];
export const FONT_CSS = 'family=Baloo+2:wght@800&family=Be+Vietnam+Pro:wght@500;700;900&family=Bungee&family=Lobster&family=Oswald:wght@700&family=Paytone+One';

// K = pixels painted per unit: 2 gives 1024px pictures
export async function paintAll(plates, put, progress, K = 1) {
  const N = S * K, R0 = new Rng(77), white = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) white[i] = R0.n();
  const nFine = grey(white, 70, 186),
    nCloudM = fbm(3, 4, 4, 5),
    nCloud = grey(nCloudM, 40, 215),
    nBlotM = fbm(9, 7, 7, 4),
    nBlot = grey(nBlotM, 20, 235, 1.2),
    nStreak = grey(fbm(5, 48, 3, 3), 30, 225),
    nSoft = grey(fbm(12, 3, 3, 3), 70, 185),
    nMould = grey(fbm(21, 40, 2, 4), 60, 255, .6);
  const c = ctx2(N, N), a = ctx2(N, N), out = new Uint32Array(N * N), buf = new Uint8Array(out.buffer);
  let R, tiled = false;
  const ov = (img, al, mode = 'overlay') => {
    c.globalAlpha = al;
    c.globalCompositeOperation = mode;
    c.drawImage(img, 0, 0, S, S);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  };
  const fill = (col, m = '#fff') => {
    c.fillStyle = col;
    c.fillRect(0, 0, S, S);
    a.fillStyle = m;
    a.fillRect(0, 0, S, S);
  },
    rc = (x, y, w, h, col, m) => {
      if (col) {
        c.fillStyle = col;
        c.fillRect(x, y, w, h);
      }
      if (m) {
        a.fillStyle = m;
        a.fillRect(x, y, w, h);
      }
    };
  const gr = (x, y, w, h, stops, horiz) => {
    const g = horiz ? c.createLinearGradient(x, 0, x + w, 0) : c.createLinearGradient(0, y, 0, y + h);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
  };
  const wrap = (x, y, r, f) => {
    for (const ox of x < r ? [0, S] : x > S - r ? [0, -S] : [0])
      for (const oy of y < r ? [0, S] : y > S - r ? [0, -S] : [0]) f(x + ox, y + oy);
  };
  const speck = (n, r0, r1, cols, al = 1) => {
    c.globalAlpha = al;
    for (let i = 0; i < n; i++) {
      const x = R.n() * S, y = R.n() * S, r = R.r(r0, r1);
      c.fillStyle = R.pick(cols);
      wrap(x, y, r, (X, Y) => {
        c.beginPath();
        c.ellipse(X, Y, r, r * R.r(.6, 1), R.n() * 3, 0, TAU);
        c.fill();
      });
    }
    c.globalAlpha = 1;
  };
  const crack = (n, col, w, len) => {
    c.strokeStyle = col;
    c.lineJoin = 'miter';
    const run = (x, y, t, L, lw, d) => {
      for (let k = 0; k < L; k++) {
        const a = t + R.r(-.75, .75), s = R.r(3, 11), nx = x + Math.cos(a) * s, ny = y + Math.sin(a) * s;
        c.lineWidth = lw * (1 - k / L * .75);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(nx, ny);
        c.stroke();
        x = nx;
        y = ny;
        if (d && R.chance(.09))
          run(x, y, t + (R.chance(.5) ? 1 : -1) * R.r(.6, 1.2), Math.round(L * .35), lw * .6, 0);
      }
    };
    for (let i = 0; i < n; i++) run(R.n() * S, R.n() * S, R.n() * TAU, len, w, 1);
  };
  const fit = (t, w, sz, font, wt = 900) => {
    do {
      c.font = `${wt} ${sz}px ${font}, "Segoe UI", Arial, sans-serif`;
      if (c.measureText(t).width <= w) break;
      sz -= 2;
    } while (sz > 10);
    return sz;
  };
  const layer = async (name, seed, f) => {
    R = new Rng(seed * 131 + 7);
    c.globalAlpha = a.globalAlpha = 1;
    c.globalCompositeOperation = a.globalCompositeOperation = 'source-over';
    c.setTransform(K, 0, 0, K, 0, 0);
    a.setTransform(K, 0, 0, K, 0, 0);
    c.shadowBlur = 0;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    f();
    const p = new Uint32Array(c.getImageData(0, 0, N, N).data.buffer), q = new Uint32Array(a.getImageData(0, 0, N, N).data.buffer);
    for (let y = 0; y < N; y++) {
      let i = y * N, o = (N - 1 - y) * N;
      for (let x = 0; x < N; x++, i++, o++) out[o] = p[i] & 0xffffff | q[i] << 24;
    }
    put(L[name], buf);
  };
  // ---- shared painters
  const goods = (x, y, w, h, cols, bot) => {
    let u = x;
    if (bot) gr(x, y - 8, w, h + 8, ['rgba(20,14,8,.55)', 'rgba(20,14,8,.3)']);
    while (u < x + w - 5) {
      const k = R.r(7, 24), hh = h * R.r(.5, .95), col = R.pick(cols), n = R.i(3) + 1, kind = R.i(3);
      for (let i = 0; i < n && u < x + w - k; i++) {
        c.fillStyle = col;
        if (kind === 0) {
          c.beginPath();
          c.roundRect(u, y + h - hh, k - 2, hh, [k * .4, k * .4, 1, 1]);
          c.fill();
          c.fillStyle = 'rgba(255,255,255,.75)';
          c.fillRect(u + 1, y + h - hh * .55, k - 4, hh * .22);
        } else {
          c.fillRect(u, y + h - hh, k - 1.5, hh);
          c.fillStyle = R.pick(['rgba(255,255,255,.7)', 'rgba(255,230,120,.8)', 'rgba(20,20,40,.35)']);
          c.fillRect(u + 2, y + h - hh * .7, k - 5.5, hh * .3);
        }
        c.fillStyle = 'rgba(0,0,0,.18)';
        c.fillRect(u + k - 3.5, y + h - hh, 2, hh);
        u += k;
      }
      u += R.r(0, 4);
    }
    if (bot) {
      gr(x, y - 8, w, h * .62, ['rgba(14,10,6,.5)', 'rgba(14,10,6,0)']);
      rc(x, y + h, w, bot, 'rgba(236,232,224,1)');
      rc(x, y + h + bot, w, 6, 'rgba(0,0,0,.35)');
    }
  };
  const BR = ['#d8262c', '#f4b81c', '#1f8a4c', '#1c5fb0', '#f0f0ea', '#e8752a', '#7a2f8c', '#26a0b8', '#c93b70', '#6b3a1e', '#94c13d'];
  const glassPane = (x, y, w, h, o = {}) => {
    const top = o.top || '#5c7480', bot = o.bot || '#2e3b42';
    gr(x, y, w, h, [top, bot]);
    if (o.curtain) {
      const cc = R.pick(['#d9cdb6', '#c9b8a0', '#b7c4c4', '#d8c2bc', '#e6dfd0']);
      const cw = w * o.curtain;
      for (let i = 0; i < 2; i++) {
        const cx = i ? x + w - cw : x;
        gr(cx, y, cw, h * .97, [cc, cc]);
        for (let k = 0; k < cw; k += 7) rc(cx + k, y, 3, h * .97, 'rgba(60,45,30,.16)');
      }
    }
    a.fillStyle = o.m || '#000';
    a.fillRect(x, y, w, h);
  };
  const shade = (x, y, w, h, al = .35) => { gr(x, y, w, h, [`rgba(0,0,0,${al})`, 'rgba(0,0,0,0)']); };
  const leafAt = (x, y, len, wid, ang, col, hi, m = 255) => {
    for (const [k, cc] of [[c, col], [a, `rgb(${m},${m},${m})`]]) {
      k.save();
      k.translate(x, y);
      k.rotate(ang);
      k.fillStyle = cc;
      k.beginPath();
      k.moveTo(0, 0);
      k.quadraticCurveTo(len * .4, -wid, len, 0);
      k.quadraticCurveTo(len * .4, wid, 0, 0);
      k.fill();
      if (k === c && hi) {
        k.fillStyle = hi;
        k.beginPath();
        k.moveTo(0, 0);
        k.quadraticCurveTo(len * .4, -wid * .9, len, 0);
        k.quadraticCurveTo(len * .4, -wid * .1, 0, 0);
        k.fill();
      }
      k.restore();
    }
  };
  const green = (h, s, l, al = 1) => `hsla(${h},${s}%,${l}%,${al})`;

  await layer('BANKGLASS', 223, () => fill('#fff', '#282828'));
  await layer('WHITE', 1, () => fill('#fff'));
  await layer('PLASTER', 2, () => {
    fill('#f5f2ec');
    ov(nCloud, .13);
    ov(nStreak, .055);
    ov(nFine, .08);
    crack(2, 'rgba(90,80,70,.13)', .9, 13);
  });
  await layer('CEMENT', 3, () => {
    fill('#e4e1da');
    ov(nCloud, .34);
    ov(nBlot, .2);
    ov(nMould, .13, 'multiply');
    ov(nFine, .2);
    crack(3, 'rgba(60,55,50,.2)', 1.1, 17);
    for (let i = 0; i < 5; i++)
      rc(R.n() * S, R.n() * S, R.r(30, 90), R.r(20, 60), 'rgba(250,248,240,.14)');
  });
  await layer('ASPHALT', 4, () => {
    fill('#68676a');
    ov(nCloud, .13);
    ov(nFine, .42);
    speck(2600, .5, 1.5, ['#9a9a9c', '#7c7c80', '#38383b', '#b3b0aa'], .45);
    crack(3, 'rgba(38,38,40,.34)', 1.1, 20);
    for (let i = 0; i < 4; i++) {
      const x = R.n() * S, y = R.n() * S, r = R.r(20, 60);
      wrap(x, y, r, (X, Y) => {
        const g = c.createRadialGradient(X, Y, 0, X, Y, r);
        g.addColorStop(0, 'rgba(24,24,26,.13)');
        g.addColorStop(1, 'rgba(24,24,26,0)');
        c.fillStyle = g;
        c.fillRect(X - r, Y - r, r * 2, r * 2);
      });
    }
  });
  await layer('CONCRETE', 5, () => {
    fill('#c6c2b8');
    ov(nCloud, .34);
    ov(nBlot, .16);
    ov(nFine, .3);
    crack(4, 'rgba(80,74,66,.45)', 1.2, 18);
    for (const v of [0, 256]) {
      rc(0, v, S, 3, 'rgba(70,64,56,.5)');
      rc(0, v + 3, S, 2, 'rgba(255,255,255,.2)');
    }
    rc(0, 0, 3, S, 'rgba(70,64,56,.5)');
  });
  await layer('PAVE', 6, () => {
    fill('#d9d3c9');
    const k = S / 5;
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 5; i++) {
        const x = i * k, y = j * k, d = R.r(-9, 9), t = (i + j * 2) % 5;
        const b = t === 0 ? [206, 160, 136] : t === 2 ? [226, 202, 158] : [216, 211, 202];
        rc(x, y, k, k, rgb(b[0] + d, b[1] + d, b[2] + d));
        for (let q = 1; q < 4; q++) {
          rc(x + q * k / 4 - 1.5, y + 6, 2.5, k - 12, 'rgba(80,66,56,.2)');
          rc(x + 6, y + q * k / 4 - 1.5, k - 12, 2.5, 'rgba(80,66,56,.2)');
          rc(x + q * k / 4 + 1, y + 6, 1.5, k - 12, 'rgba(255,255,255,.2)');
        }
        rc(x, y, k, 2.4, 'rgba(66,56,48,.5)');
        rc(x, y, 2.4, k, 'rgba(66,56,48,.5)');
        if (R.chance(.12)) rc(x + 2, y + 2, k - 3, k - 3, 'rgba(70,60,50,.13)');
      }
    ov(nCloud, .26);
    ov(nBlot, .16);
    ov(nFine, .22);
  });
  await layer('PLAZA', 7, () => {
    fill('#d6cabd');
    const k = S / 5;
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 5; i++) {
        const x = i * k, y = j * k, d = R.r(-7, 7), edge = i === 0 || j === 0, cross = i === 0 && j === 0;
        const b = cross ? [150, 92, 78] : edge ? [176, 148, 132] : (i + j) % 2 ? [220, 208, 194] : [212, 200, 186];
        rc(x, y, k, k, rgb(b[0] + d, b[1] + d, b[2] + d));
        rc(x, y, k, 1.8, 'rgba(70,56,48,.42)');
        rc(x, y, 1.8, k, 'rgba(70,56,48,.42)');
        rc(x + 1.8, y + 1.8, k - 2, 1.2, 'rgba(255,255,255,.2)');
      }
    speck(2400, .5, 1.3, ['#6b5a50', '#fff', '#a08c80'], .22);
    ov(nCloud, .18);
    ov(nFine, .16);
  });
  await layer('GRASS', 8, () => {
    fill('#66793f');
    ov(nCloud, .34);
    ov(nBlot, .26);
    for (let i = 0; i < 8200; i++) {
      const x = R.n() * S, y = R.n() * S, t = -Math.PI / 2 + R.r(-.9, .9), l = R.r(4, 11), h = R.r(62, 98);
      c.strokeStyle = green(h, R.r(24, 42), R.r(24, 48), .6);
      c.lineWidth = R.r(.8, 1.7);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l);
      c.stroke();
    }
    speck(110, 1, 2, ['#e8e4a0', '#fff', '#c9b36a'], .5);
  });
  await layer('DIRT', 9, () => {
    fill('#a78a68');
    ov(nCloud, .5);
    ov(nBlot, .34);
    ov(nFine, .4);
    speck(700, .8, 3, ['#7d6549', '#c8b08c', '#8f7a5e'], .5);
  });
  await layer('RICE', 10, () => {
    fill('#5a5a34');
    ov(nCloud, .4);
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 26; i++) {
        const x = (i + R.r(.2, .8)) * S / 26, y = (j + .5) * 32 + R.r(-3, 3);
        for (let k = 0; k < 12; k++) {
          const t = R.n() * TAU, l = R.r(7, 17);
          c.strokeStyle = green(R.r(68, 100), R.r(42, 64), R.r(30, 54), .85);
          c.lineWidth = 1.7;
          wrap(x, y, 18, (X, Y) => {
            c.beginPath();
            c.moveTo(X, Y);
            c.lineTo(X + Math.cos(t) * l, Y + Math.sin(t) * l);
            c.stroke();
          });
        }
      }
  });
  await layer('LITTER', 11, () => {
    fill('#665a3c');
    ov(nCloud, .5);
    ov(nFine, .4);
    for (let i = 0; i < 1500; i++) {
      const x = R.n() * S, y = R.n() * S;
      c.fillStyle = R.chance(.45) ? green(R.r(60, 105), R.r(28, 50), R.r(22, 40), .8) : green(R.r(28, 46), R.r(26, 46), R.r(24, 48), .8);
      c.beginPath();
      c.ellipse(x, y, R.r(3, 8), R.r(1.4, 3), R.n() * 3, 0, TAU);
      c.fill();
    }
  });
  await layer('TIN', 12, () => {
    fill('#e6e6e6');
    const p = 64;
    for (let x = 0; x < S; x += p) {
      rc(x, 0, 10, S, '#fbfbfb');
      rc(x + 10, 0, 5, S, '#9d9d9d');
      rc(x - 4 < 0 ? S - 4 : x - 4, 0, 4, S, '#c4c4c4');
      rc(x + 36, 0, 3, S, '#f4f4f4');
      rc(x + 39, 0, 2, S, '#cfcfcf');
    }
    rc(0, 0, S, 3, 'rgba(60,50,40,.5)');
    rc(0, 3, S, 10, 'rgba(60,50,40,.12)');
    ov(nMould, .2, 'multiply');
    ov(nBlot, .16);
    ov(nFine, .1);
    for (let i = 0; i < 26; i++)
      gr(R.n() * S, R.n() * 380, R.r(5, 22), R.r(40, 130), ['rgba(140,84,50,.28)', 'rgba(140,84,50,0)']);
  });
  await layer('TILE', 13, () => {
    fill('#ddd');
    const k = 64;
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        const x = i * k, y = j * k, d = R.r(.82, 1.06) * 235;
        gr(x, y, k, k, [rgb(d * .68, d * .68, d * .68), rgb(d * .92, d * .92, d * .92), rgb(d, d, d)]);
        gr(x, y, k, k, ['rgba(0,0,0,.34)', 'rgba(255,255,255,.16)', 'rgba(0,0,0,.2)'], true);
        rc(x, y + k - 5, k, 3, 'rgba(255,255,255,.35)');
        rc(x, y + k - 2, k, 2, 'rgba(0,0,0,.55)');
      }
    ov(nBlot, .2);
    ov(nMould, .2, 'multiply');
    ov(nFine, .16);
  });
  await layer('BRICK', 14, () => {
    fill('#b9aa98');
    const h = S / 24, w = S / 9;
    for (let j = 0; j < 24; j++)
      for (let i = -1; i < 9; i++) {
        const x = i * w + (j & 1 ? w / 2 : 0), d = R.r(-22, 18);
        rc(x + 1.5, j * h + 1.5, w - 3, h - 3, rgb(176 + d, 96 + d * .7, 70 + d * .5));
      }
    ov(nCloud, .24);
    ov(nFine, .3);
  });
  await layer('WOOD', 15, () => {
    fill('#c9a57c');
    for (let i = 0; i < 8; i++) {
      const x = i * 64, d = R.r(-18, 16);
      rc(x, 0, 64, S, rgb(206 + d, 172 + d, 134 + d));
      for (let k = 0; k < 12; k++) {
        c.strokeStyle = `rgba(80,50,26,${R.r(.08, .26)})`;
        c.lineWidth = R.r(.6, 2);
        const u = x + R.r(4, 60);
        c.beginPath();
        c.moveTo(u, 0);
        c.bezierCurveTo(u + R.r(-6, 6), 170, u + R.r(-6, 6), 340, u, S);
        c.stroke();
      }
      rc(x, 0, 2.5, S, 'rgba(40,24,12,.6)');
    }
    ov(nMould, .24, 'multiply');
    ov(nFine, .12);
  });
  await layer('METAL', 16, () => {
    fill('#ececec');
    for (let x = 0; x < S; x += S / 16) {
      rc(x, 0, 3, S, 'rgba(0,0,0,.2)');
      rc(x + 3, 0, 4, S, 'rgba(255,255,255,.55)');
    }
    ov(nMould, .22, 'multiply');
    ov(nFine, .08);
  });
  await layer('SHUTTER', 17, () => {
    fill('#d0d3d6');
    const n = 30, h = S / n;
    for (let j = 0; j < n; j++) gr(0, j * h, S, h, ['#f0f2f3', '#d2d6d9', '#8d9296']);
    rc(0, S - 26, S, 20, '#a9aeb2');
    rc(0, S - 8, S, 8, '#5d6164');
    rc(250, S - 24, 14, 14, '#333');
    ov(nMould, .3, 'multiply');
    ov(nBlot, .12);
    ov(nFine, .08);
  });
  await layer('GATE', 18, () => {
    fill('#33383b', G5);
    gr(0, 0, S, S, ['#22272a', '#3b4246']);
    const n = 14, w = S / n;
    for (let i = 0; i < n; i++) {
      const x = i * w;
      c.strokeStyle = '#bfc6ca';
      a.strokeStyle = '#fff';
      for (const k of [c, a]) {
        k.lineWidth = 3;
        for (let y = 40; y < S - 20; y += 78) {
          k.beginPath();
          k.moveTo(x, y);
          k.lineTo(x + w, y + 78);
          k.moveTo(x + w, y);
          k.lineTo(x, y + 78);
          k.stroke();
        }
      }
      gr(x + w / 2 - 6, 30, 12, S - 30, ['#eef1f2', '#c9cfd2', '#9aa1a5'], true);
      rc(x + w / 2 - 6, 30, 12, S - 30, null, '#fff');
    }
    gr(0, 0, S, 32, ['#e6eaec', '#aab1b5']);
    rc(0, 0, S, 32, null, '#fff');
    rc(0, S - 14, S, 14, '#70787c', '#fff');
    rc(0, 236, S, 12, '#cdd3d6', '#fff');
    ov(nMould, .18, 'multiply');
  });
  await layer('GLASSDOOR', 19, () => {
    fill('#b4babd', G5);
    const px = [12, 180, 344], pw = 156;
    gr(0, 0, S, S, ['#ded4bf', '#a99a82']);
    for (let r = 0; r < 4; r++) goods(12, 120 + r * 82, 488, 60, BR, 6);
    for (let i = 0; i < 3; i++) {
      const x = 60 + i * 160;
      c.fillStyle = R.pick(BR);
      c.beginPath();
      c.roundRect(x, 250, 70, 150, 18);
      c.fill();
      c.fillStyle = '#e2c0a0';
      c.beginPath();
      c.arc(x + 35, 226, 20, 0, TAU);
      c.fill();
    }
    rc(0, 0, S, S, 'rgba(30,40,46,.34)', '#000');
    const fr = (x, y, w, h) => {
      gr(x, y, w, h, ['#dfe4e7', '#a4abb0'], w < h);
      rc(x, y, w, h, null, G5);
    };
    fr(0, 0, S, 14);
    fr(0, 96, S, 12);
    fr(0, S - 30, S, 30);
    for (const x of [0, 168, 336, S - 12]) fr(x, 0, 12, S);
    rc(158, 280, 7, 70, '#eee', G5);
    rc(183, 280, 7, 70, '#eee', G5);
    c.font = '900 34px "Be Vietnam Pro",Arial';
    c.fillStyle = '#e4232b';
    a.fillStyle = G5;
    c.fillText('GIẢM GIÁ', 356, 330, 140);
    a.font = c.font;
    a.fillText('GIẢM GIÁ', 356, 330, 140);
  });
  const room = (wall, floor) => {
    fill(wall, G5);
    gr(0, 0, S, S, ['rgba(0,0,0,.42)', 'rgba(255,255,255,.12)', 'rgba(0,0,0,.12)']);
    rc(0, 440, S, 72, floor);
    gr(0, 440, S, 40, ['rgba(0,0,0,.45)', 'rgba(0,0,0,0)']);
    for (const x of [120, 370]) {
      rc(x, 16, 100, 9, '#fffef2');
      const g = c.createRadialGradient(x + 50, 20, 4, x + 50, 20, 130);
      g.addColorStop(0, 'rgba(255,252,225,.6)');
      g.addColorStop(1, 'rgba(255,252,225,0)');
      c.fillStyle = g;
      c.fillRect(x - 90, 0, 280, 160);
    }
  };
  await layer('SHOP1', 20, () => {
    room('#cfc4a8', '#8c7a66');
    for (let r = 0; r < 5; r++) goods(8, 74 + r * 66, 496, 50, BR, 5);
    for (let i = 0; i < 9; i++) {
      const x = 20 + i * 54;
      for (let k = 0; k < 4; k++) rc(x, 34 + k * 17, 24, 14, R.pick(BR));
    }
    rc(300, 330, 200, 130, '#7c5a3a');
    goods(306, 292, 188, 40, BR, 4);
    for (let i = 0; i < 4; i++) {
      rc(20 + i * 62, 404, 54, 54, R.pick(['#d8262c', '#1c5fb0', '#f4b81c', '#1f8a4c']));
      goods(22 + i * 62, 380, 50, 26, BR);
    }
  });
  await layer('SHOP2', 21, () => {
    room('#e6dcd0', '#a08c78');
    for (const y of [60, 236]) {
      rc(10, y, 492, 5, '#888');
      for (let x = 14; x < 490; x += 25) {
        const col = R.pick(['#c94a58', '#e8b7a0', '#3d6fa5', '#f2efe6', '#5b8c5a', '#d99a2b', '#7a4a86', '#2c2f3a', '#e87fa3', '#8bc2c9']),
          h = R.r(100, 146);
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(x + 4, y + 8);
        c.lineTo(x + 24, y + 8);
        c.lineTo(x + 30, y + h);
        c.lineTo(x - 2, y + h);
        c.fill();
        rc(x + 20, y + 8, 5, h - 8, 'rgba(0,0,0,.18)');
      }
    }
    for (const x of [70, 210, 420]) {
      c.fillStyle = '#e9cdb2';
      c.beginPath();
      c.arc(x, 258, 17, 0, TAU);
      c.fill();
      c.fillStyle = R.pick(['#c23b5a', '#2f6db0', '#f0c040', '#ffffff']);
      c.beginPath();
      c.moveTo(x - 24, 282);
      c.lineTo(x + 24, 282);
      c.lineTo(x + 44, 452);
      c.lineTo(x - 44, 452);
      c.fill();
    }
  });
  await layer('SHOP3', 22, () => {
    room('#b7b698', '#8f7a64');
    for (let y = 180; y < 440; y += 26)
      for (let x = 0; x < S; x += 26) rc(x + 1, y + 1, 24, 24, 'rgba(255,255,255,.16)');
    rc(26, 50, 190, 96, '#c4242b');
    c.fillStyle = '#ffe9a0';
    c.font = '900 30px "Be Vietnam Pro",Arial';
    c.fillText('THỰC ĐƠN', 40, 82);
    for (let i = 0; i < 3; i++) rc(42, 94 + i * 15, R.r(90, 150), 6, '#fff');
    rc(290, 190, 210, 130, '#a9b2b6');
    rc(290, 190, 210, 10, '#e4eaec');
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#d5dadd';
      c.beginPath();
      c.ellipse(322 + i * 48, 184, 20, 13, 0, 0, TAU);
      c.fill();
    }
    c.fillStyle = 'rgba(255,255,255,.32)';
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.arc(330 + R.r(-10, 130), 150 - R.n() * 70, R.r(12, 26), 0, TAU);
      c.fill();
    }
    for (let i = 0; i < 4; i++) {
      const x = 18 + i * 128;
      rc(x, 366, 96, 9, '#cfd6da');
      rc(x + 8, 375, 5, 76, '#8b9296');
      rc(x + 84, 375, 5, 76, '#8b9296');
      for (const k of [-6, 34, 76]) {
        c.fillStyle = R.pick(['#d8262c', '#1c5fb0', '#1f8a4c']);
        c.beginPath();
        c.moveTo(x + k, 410);
        c.lineTo(x + k + 28, 410);
        c.lineTo(x + k + 33, 456);
        c.lineTo(x + k - 5, 456);
        c.fill();
      }
      goods(x + 12, 346, 70, 20, ['#d8262c', '#f4b81c', '#f0f0ea', '#1f8a4c']);
    }
  });
  await layer('SHOP4', 23, () => {
    room('#e9f1f4', '#aab4b8');
    for (let r = 0; r < 3; r++) {
      rc(10, 70 + r * 84, 492, 70, '#f8fbfc');
      goods(14, 76 + r * 84, 484, 56, ['#e8eef2', '#1c5fb0', '#26a0b8', '#1f8a4c', '#ffffff', '#d8262c', '#c9d6de'], 6);
    }
    gr(20, 340, 472, 120, ['#ffffff', '#b9cbd4']);
    rc(20, 340, 472, 8, '#1f8a4c');
    rc(30, 356, 452, 42, 'rgba(120,170,190,.5)');
    goods(34, 362, 444, 34, ['#1c5fb0', '#fff', '#d8262c', '#1f8a4c', '#222']);
  });
  await layer('GOODS', 24, () => {
    fill('#cbbd9f', G5);
    for (let r = 0; r < 6; r++) goods(4, 26 + r * 76, 504, 60, BR, 6);
    for (const x of [0, 168, 338, 506]) rc(x, 0, 6, 480, '#a49c8e');
    rc(0, 480, S, 32, '#6c5c4a');
    rc(0, 0, S, S, 'rgba(40,30,18,.2)');
  });
  // windows
  const bars = (x, y, w, h, n, col) => {
    for (let i = 1; i < n; i++) rc(x + i * w / n - 2, y, 4, h, col, G5);
    for (const k of [.3, .7]) rc(x, y + h * k - 2, w, 4, col, G5);
  };
  await layer('WINA', 25, () => {
    fill('#f1efe9', G5);
    rc(18, 18, 476, 476, '#dcdad4');
    for (const x of [30, 262]) {
      glassPane(x, 120, 220, 362, { curtain: R.r(.2, .42) });
      shade(x, 120, 220, 46);
    }
    for (const x of [30, 262]) { glassPane(x, 30, 220, 74); }
    bars(30, 120, 452, 362, 9, '#e9e7e2');
    rc(0, 0, S, 10, 'rgba(0,0,0,.22)');
  });
  await layer('WINB', 26, () => {
    fill('#efece4', G5);
    glassPane(26, 26, 460, 460, { top: '#48565d', bot: '#1e272c', curtain: .3 });
    const leaf = (x, w, col) => {
      rc(x, 26, w, 460, col, G5);
      for (let y = 46; y < 470; y += 15) {
        rc(x + 12, y, w - 24, 8, 'rgba(255,255,255,.2)', G5);
        rc(x + 12, y + 8, w - 24, 5, 'rgba(0,0,0,.36)', G5);
      }
      rc(x, 250, w, 12, col);
      rc(x, 26, 5, 460, 'rgba(255,255,255,.18)');
      rc(x + w - 5, 26, 5, 460, 'rgba(0,0,0,.25)');
    };
    leaf(26, 150, '#6d5340');
    leaf(336, 150, '#6d5340');
    rc(253, 26, 7, 460, '#e6e2d8', G5);
    rc(176, 200, 160, 6, '#e6e2d8', G5);
    shade(26, 26, 460, 40);
  });
  await layer('WINC', 27, () => {
    fill('#e9e6de', G5);
    for (let i = 0; i < 4; i++) {
      const x = 14 + i * 122;
      glassPane(x, 128, 112, 330, { curtain: i % 3 ? .12 : .5 });
      glassPane(x, 16, 112, 98);
      rc(x, 420, 112, 74, '#9a8468', G5);
      rc(x + 8, 428, 96, 56, 'rgba(0,0,0,.12)');
    }
    rc(252, 128, 8, 366, '#6b5844', G5);
    rc(240, 300, 6, 40, '#ddd', G5);
    rc(266, 300, 6, 40, '#ddd', G5);
    shade(0, 0, S, 90, .45);
  });
  await layer('WIND', 28, () => {
    fill('#f3ead2', '#fff');
    const p = k => {
      k.beginPath();
      k.moveTo(96, 500);
      k.lineTo(96, 200);
      k.arc(256, 200, 160, Math.PI, 0);
      k.lineTo(416, 500);
      k.closePath();
    };
    c.save();
    p(c);
    c.fillStyle = '#fff8e6';
    c.lineWidth = 26;
    c.strokeStyle = '#fff8e6';
    c.stroke();
    c.clip();
    gr(80, 20, 350, 490, ['#46565e', '#222c31']);
    c.restore();
    a.save();
    p(a);
    a.fillStyle = '#000';
    a.fill();
    a.restore();
    for (const x of [96, 336]) {
      rc(x, 200, 80, 300, '#3f7a68', G5);
      for (let y = 210; y < 494; y += 14) rc(x + 8, y, 64, 5, 'rgba(0,0,0,.34)');
    }
    for (const t of [.25, .5, .75]) {
      const q = Math.PI * (1 + t);
      c.strokeStyle = '#fff8e6';
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(256, 200);
      c.lineTo(256 + Math.cos(q) * 160, 200 + Math.sin(q) * 160);
      c.stroke();
    }
    rc(96, 196, 320, 9, '#fff8e6', G5);
    rc(253, 200, 6, 300, '#fff8e6', G5);
  });
  await layer('DOORB', 29, () => {
    fill('#efece6', '#fff');
    for (let i = 0; i < 4; i++) {
      const x = 8 + i * 125;
      glassPane(x + 8, 14, 105, 70, { top: '#5c6d72' });
      rc(x, 96, 121, 408, '#d8cfc4');
      for (const [y, h] of [[108, 130], [254, 120], [390, 100]]) {
        rc(x + 14, y, 93, h, 'rgba(0,0,0,.18)');
        rc(x + 18, y + 4, 85, h - 8, 'rgba(255,255,255,.22)');
        rc(x + 26, y + 12, 69, h - 24, 'rgba(0,0,0,.08)');
      }
      rc(x + 119, 96, 4, 408, 'rgba(0,0,0,.6)');
    }
    rc(244, 300, 8, 36, '#d9b45a', G5);
    rc(262, 300, 8, 36, '#d9b45a', G5);
    ov(nStreak, .077);
    shade(0, 0, S, 60, .3);
  });
  await layer('FLOORA', 30, () => {
    fill('#f4f1ea');
    ov(nCloud, .12);
    ov(nMould, .045, 'multiply');
    ov(nFine, .06);
    rc(0, 490, S, 22, '#ddd8ce');
    for (const x of [58, 296]) {
      rc(x - 8, 128, 172, 246, '#fff');
      rc(x, 136, 156, 226, '#dcd8d0', G5);
      glassPane(x + 7, 143, 68, 212, { curtain: .3 });
      glassPane(x + 81, 143, 68, 212, { curtain: .3 });
      rc(x - 16, 366, 188, 14, '#fff');
      rc(x - 14, 380, 184, 9, 'rgba(0,0,0,.24)');
      rc(x - 16, 112, 188, 12, '#fbf8f0');
      shade(x, 136, 156, 30, .4);
    }
    rc(210, 398, 92, 62, '#dcdcd8', G5);
    rc(210, 398, 92, 4, '#f4f4f0');
    rc(210, 456, 92, 5, 'rgba(0,0,0,.35)');
    c.fillStyle = '#4c5052';
    c.beginPath();
    c.arc(240, 429, 24, 0, TAU);
    c.fill();
    c.strokeStyle = '#a9adab';
    c.lineWidth = 1.6;
    for (let q = 5; q < 25; q += 5) {
      c.beginPath();
      c.arc(240, 429, q, 0, TAU);
      c.stroke();
    }
    for (let q = 0; q < 5; q++) rc(272, 408 + q * 9, 24, 3, '#9fa3a1');
    rc(302, 300, 4, 130, '#d0ccc2');
  });
  await layer('FLOORB', 31, () => {
    fill('#f4f1ea');
    ov(nCloud, .1);
    ov(nMould, .05, 'multiply');
    shade(0, 0, S, 110, .4);
    rc(60, 90, 392, 402, '#e9e4da', G5);
    for (let i = 0; i < 4; i++) glassPane(68 + i * 95, 98, 88, 390, { curtain: i % 3 ? .1 : .5 });
    for (let x = 2; x < S; x += 17) rc(x, 336, 5, 150, '#7c7f82', G5);
    rc(0, 328, S, 11, '#8b8e91', G5);
    rc(0, 484, S, 28, '#fff');
    rc(0, 506, S, 6, 'rgba(0,0,0,.3)');
  });
  await layer('FLOORC', 32, () => {
    fill('#f2f0ea');
    ov(nCloud, .08);
    rc(24, 100, 464, 270, '#c9ccce', G5);
    for (let i = 0; i < 4; i++)
      glassPane(30 + i * 114, 106, 110, 258, { top: '#7b98a6', bot: '#3e525c', curtain: i === 1 ? .4 : 0 });
    shade(24, 100, 464, 40, .35);
    rc(0, 480, S, 32, '#d9d5cc');
    rc(24, 370, 464, 12, '#fff');
  });
  await layer('OFFICE', 33, () => {
    fill('#8fa6b2', G5);
    for (let i = 0; i < 2; i++) {
      const x = i * 256;
      glassPane(x + 6, 0, 244, 396, { top: '#8fb4c6', bot: '#54727f' });
      if (R.chance(.7))
        for (let y = 0; y < 120; y += 9) rc(x + 6, y, 244, 4, 'rgba(230,236,238,.4)');
      gr(x + 6, 402, 244, 104, ['#5e7683', '#48606c']);
      a.fillStyle = '#2a2a2a';
      a.fillRect(x + 6, 402, 244, 104);
      rc(x, 0, 6, S, '#d4dce0', '#fff');
      rc(x + 250, 0, 6, S, '#8d999f', '#fff');
    }
    rc(0, 396, S, 6, '#e4eaed', '#fff');
    rc(0, 506, S, 6, '#c3ccd1', '#fff');
  });
  await layer('HOTEL', 34, () => {
    fill('#f4f1ea');
    ov(nCloud, .08);
    rc(110, 70, 292, 440, '#dcd6ca', G5);
    for (let i = 0; i < 2; i++)
      glassPane(120 + i * 140, 80, 132, 420, { curtain: .38, top: '#66808c' });
    shade(110, 70, 292, 60, .4);
    rc(0, 488, S, 24, '#fff');
    rc(0, 0, S, 8, 'rgba(0,0,0,.2)');
    rc(86, 56, 340, 14, '#fff');
  });
  await layer('SCHOOL', 35, () => {
    fill('#f6f2e4');
    gr(44, 60, 424, 330, ['#4a4a44', '#8d8a7a']);
    rc(44, 60, 424, 330, null, G5);
    rc(70, 130, 150, 260, '#4d7a6a', G5);
    rc(82, 142, 60, 110, '#8aa39a');
    rc(148, 142, 60, 110, '#8aa39a');
    glassPane(262, 150, 176, 150, { curtain: 0 });
    bars(262, 150, 176, 150, 6, '#cfd3c8');
    rc(0, 0, S, 60, '#fbf7ea');
    c.fillStyle = '#fbf7ea';
    a.fillStyle = '#fff';
    rc(0, 390, S, 122, '#faf6e8', '#fff');
    for (let x = 20; x < S; x += 61) rc(x, 412, 40, 66, 'rgba(0,0,0,.09)');
    rc(0, 384, S, 10, '#fff', '#fff');
    rc(0, 502, S, 10, 'rgba(0,0,0,.2)');
    rc(0, 0, 44, S, '#fffaf0', '#fff');
    rc(468, 0, 44, S, '#fffaf0', '#fff');
    rc(40, 60, 5, 330, 'rgba(0,0,0,.3)');
  });
  await layer('AC', 36, () => {
    fill('#e9e9e4', G5);
    rc(0, 0, S, 14, '#fff');
    c.fillStyle = '#2c3033';
    c.beginPath();
    c.arc(190, 262, 186, 0, TAU);
    c.fill();
    c.strokeStyle = '#c9ccca';
    c.lineWidth = 6;
    for (let r = 24; r < 186; r += 25) {
      c.beginPath();
      c.arc(190, 262, r, 0, TAU);
      c.stroke();
    }
    for (let t = 0; t < 8; t++) {
      c.beginPath();
      c.moveTo(190, 262);
      c.lineTo(190 + Math.cos(t * .785) * 186, 262 + Math.sin(t * .785) * 186);
      c.stroke();
    }
    for (let y = 80; y < 450; y += 22) rc(408, y, 80, 8, '#a8aba8');
    rc(0, 480, S, 32, '#b9bab4');
    ov(nMould, .3, 'multiply');
  });
  // cut-outs: rails and blocks
  const cut = (col = '#fff') => {
    c.fillStyle = col;
    c.fillRect(0, 0, S, S);
    a.fillStyle = '#000';
    a.fillRect(0, 0, S, S);
  },
    both = (f) => {
      for (const k of [c, a]) {
        k.strokeStyle = k === c ? '#f2f2f2' : '#fff';
        k.fillStyle = k.strokeStyle;
        f(k);
      }
    };
  await layer('RAILA', 37, () => {
    cut('#e8e8e8');
    both(k => {
      k.fillRect(0, 8, S, 40);
      k.fillRect(0, 440, S, 26);
      for (let x = 12; x < S; x += 42.67) k.fillRect(x, 8, 17, 450);
    });
    rc(0, 34, S, 12, 'rgba(0,0,0,.25)');
  });
  await layer('RAILB', 38, () => {
    cut('#e8e8e8');
    both(k => {
      k.fillRect(0, 8, S, 34);
      k.fillRect(0, 90, S, 16);
      k.fillRect(0, 440, S, 24);
      k.lineWidth = 14;
      for (let i = 0; i < 4; i++) {
        const x = i * 128 + 64;
        k.fillRect(x - 64, 8, 14, 450);
        k.beginPath();
        k.arc(x, 200, 42, 0, TAU);
        k.stroke();
        k.beginPath();
        k.arc(x, 330, 42, Math.PI * .5, Math.PI * 2);
        k.stroke();
        k.beginPath();
        k.moveTo(x, 106);
        k.lineTo(x, 158);
        k.moveTo(x, 242);
        k.lineTo(x, 288);
        k.moveTo(x, 372);
        k.lineTo(x, 440);
        k.stroke();
      }
    });
  });
  await layer('BALUST', 39, () => {
    cut('#e6e2d8');
    both(k => {
      k.fillStyle = k === c ? '#f4f1e8' : '#fff';
      k.fillRect(0, 0, S, 78);
      k.fillRect(0, 440, S, 72);
      for (let i = 0; i < 5; i++) {
        const x = i * 102.4 + 51;
        k.beginPath();
        k.moveTo(x - 26, 78);
        k.quadraticCurveTo(x - 10, 130, x - 14, 170);
        k.quadraticCurveTo(x - 44, 260, x - 38, 330);
        k.quadraticCurveTo(x - 30, 400, x - 24, 440);
        k.lineTo(x + 24, 440);
        k.quadraticCurveTo(x + 30, 400, x + 38, 330);
        k.quadraticCurveTo(x + 44, 260, x + 14, 170);
        k.quadraticCurveTo(x + 10, 130, x + 26, 78);
        k.fill();
      }
    });
    for (let i = 0; i < 5; i++)
      gr(i * 102.4 + 8, 78, 88, 362, ['rgba(255,255,255,.2)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.42)'], true);
    rc(0, 66, S, 12, 'rgba(0,0,0,.24)');
  });
  await layer('RAILC', 40, () => {
    cut('#e6e6e6');
    both(k => {
      k.fillRect(0, 14, S, 66);
      k.fillRect(0, 200, S, 34);
      k.fillRect(0, 330, S, 34);
      k.fillRect(236, 14, 44, 498);
    });
    gr(0, 14, S, 66, ['rgba(255,255,255,.6)', 'rgba(0,0,0,.4)']);
  });
  await layer('BREEZE', 41, () => {
    cut('#eee8dc');
    a.fillStyle = '#fff';
    a.fillRect(0, 0, S, S);
    a.fillStyle = '#000';
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) {
        const x = i * 256 + 128, y = j * 256 + 128;
        for (let k = 0; k < 4; k++) {
          a.beginPath();
          a.ellipse(x + Math.cos(k * 1.571 + .785) * 58, y + Math.sin(k * 1.571 + .785) * 58, 52, 26, k * 1.571 + .785, 0, TAU);
          a.fill();
        }
        rc(i * 256, j * 256, 256, 8, 'rgba(0,0,0,.2)');
        rc(i * 256, j * 256, 8, 256, 'rgba(0,0,0,.2)');
      }
  });
  await layer('LATTICE', 42, () => {
    cut('#eee');
    both(k => {
      k.lineWidth = 40;
      k.fillRect(0, 0, 44, S);
      k.fillRect(S - 44, 0, 44, S);
      k.beginPath();
      k.moveTo(0, 0);
      k.lineTo(S, S);
      k.moveTo(S, 0);
      k.lineTo(0, S);
      k.stroke();
      k.fillRect(0, 0, S, 26);
    });
  });
  await layer('TANK', 43, () => {
    fill('#f2f4f6');
    for (let y = 0; y < S; y += 52) gr(0, y, S, 52, ['#8f989e', '#ffffff', '#c2c9cd', '#8f989e']);
    gr(0, 0, S, S, ['rgba(255,255,255,.25)', 'rgba(0,0,0,.15)', 'rgba(255,255,255,.35)', 'rgba(0,0,0,.2)', 'rgba(255,255,255,.25)'], true);
  });
  await layer('AWNING', 44, () => {
    fill('#f6f2ea', G5);
    for (let i = 0; i < 8; i += 2) rc(i * 64, 0, 64, S, '#fff', '#fff');
    gr(0, 0, S, S, ['rgba(0,0,0,.1)', 'rgba(255,255,255,.1)', 'rgba(0,0,0,.12)']);
    ov(nMould, .16, 'multiply');
  });
  await layer('STONE', 45, () => {
    fill('#c9c2b6');
    const h = 64;
    for (let j = 0; j < 8; j++) {
      let x = -R.r(0, 60);
      while (x < S) {
        const w = R.r(80, 150), d = R.r(-14, 14);
        rc(x + 2, j * h + 2, w - 4, h - 4, rgb(212 + d, 204 + d, 190 + d));
        rc(x + 2, j * h + 2, w - 4, 3, 'rgba(255,255,255,.3)');
        rc(x + 2, j * h + h - 6, w - 4, 4, 'rgba(0,0,0,.14)');
        x += w;
      }
    }
    ov(nCloud, .3);
    ov(nFine, .3);
  });
  await layer('MARBLE', 246, () => { // two by two polished slabs with soft veins
    fill('#efeae0');
    const h = S / 2;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const d = R.r(-5, 5);
      c.save();
      c.beginPath();
      c.rect(i * h, j * h, h, h);
      c.clip();
      rc(i * h, j * h, h, h, rgb(240 + d, 235 + d, 226 + d));
      for (let n = 0; n < 9; n++) {
        let x = i * h + R.r(-40, h), y = j * h + R.r(-40, h), t = R.r(.3, 1.2);
        c.lineWidth = R.r(.6, 2.6);
        c.strokeStyle = rgb(178, 160, 136, R.r(.10, .34));
        c.beginPath();
        c.moveTo(x, y);
        for (let q = 0; q < 14; q++) {
          t += R.r(-.5, .5);
          c.lineTo(x += Math.cos(t) * 22, y += Math.sin(t) * 22);
        }
        c.stroke();
      }
      c.restore();
    }
    ov(nCloud, .16);
    for (const q of [0, h]) {
      rc(q, 0, 1.5, S, 'rgba(120,108,92,.7)');
      rc(0, q, S, 1.5, 'rgba(120,108,92,.7)');
    }
  });
  await layer('CERAMIC', 46, () => {
    fill('#e8e4da');
    const k = S / 16;
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 16; i++) {
        const d = R.r(-8, 8);
        rc(i * k + 1, j * k + 1, k - 2, k - 2, rgb(238 + d, 236 + d, 228 + d));
        rc(i * k + 1, j * k + 1, k - 2, 2, 'rgba(255,255,255,.6)');
      }
    ov(nCloud, .1);
  });
  const leaves = (n, hue, sat, lig, len, wid, spread, m) => {
    for (let i = 0; i < n; i++) {
      const [x, y, t] = spread(i / n);
      const l = R.r(...lig) * (.55 + .6 * i / n);
      leafAt(x, y, R.r(...len), R.r(...wid), t, green(R.r(...hue), R.r(...sat), l), green(R.r(...hue), R.r(...sat), l + 9, .7), m);
    }
  };
  await layer('HEDGE', 47, () => {
    fill('#2c4a1c');
    ov(nCloud, .5);
    leaves(1500, [80, 118], [34, 58], [26, 46], [14, 26], [4, 8], () => [R.n() * S, R.n() * S, R.n() * TAU]);
  });
  const disc = (r, up = 0) => () => {
    const q = Math.sqrt(R.n()) * r, t = R.n() * TAU;
    return [256 + Math.cos(t) * q, 256 + Math.sin(t) * q, t + R.r(-.9, .9) + up];
  };
  const clumps = (k, r, rr) => {
    const C = Array.from({ length: k }, () => {
      const t = R.n() * TAU, q = Math.sqrt(R.n()) * r;
      return [256 + Math.cos(t) * q, 256 + Math.sin(t) * q];
    });
    return () => {
      const p = R.pick(C), t = R.n() * TAU, q = Math.sqrt(R.n()) * rr;
      return [p[0] + Math.cos(t) * q, p[1] + Math.sin(t) * q, t + R.r(-1, 1)];
    };
  };
  // twigs growing out from the middle, leaves set along both sides: the outline is ragged like a real branch end
  const sprays = (n, r, hue, sat, lig, len, wid) => {
    for (let pass = 0; pass < 3; pass++)
      for (let i = 0; i < n; i++) {
        const t0 = i / n * TAU + pass * .4 + R.r(-.16, .16), L0 = r * [.98, .82, .58][pass] * R.r(.72, 1.04), bend = R.r(-.7, .7), st = R.r(9, 13);
        let x = 256 + Math.cos(t0) * 18, y = 256 + Math.sin(t0) * 18, t = t0;
        const P = [];
        for (let d = 18; d < L0; d += st) {
          t += bend * st / L0 + R.r(-.09, .09);
          x += Math.cos(t) * st;
          y += Math.sin(t) * st;
          P.push([x, y, t, d / L0]);
        }
        for (const [k, cc] of [[c, '#4a3d28'], [a, '#fff']]) {
          k.strokeStyle = cc;
          k.lineWidth = 2.2;
          k.beginPath();
          k.moveTo(256, 256);
          for (const p of P) k.lineTo(p[0], p[1]);
          k.stroke();
        }
        for (const [X, Y, T, q] of P)
          for (const s of [-1, 1, 0]) {
            if (R.chance(.12) || !s && q < .75) continue;
            const l = R.r(...lig) * (.52 + .26 * pass + .16 * q), h = R.r(...hue);
            leafAt(X, Y, R.r(...len) * (1.12 - .35 * q), R.r(...wid), T + s * R.r(.6, 1.25), green(h, R.r(...sat), l), green(h, R.r(...sat), l + 9, .7));
          }
      }
  };
  await layer('LEAF1', 48, () => {
    cut('#3f6427');
    sprays(15, 205, [76, 102], [30, 46], [22, 40], [20, 34], [7, 11]);
  });
  await layer('LEAF2', 49, () => {
    cut('#4c742c');
    const f = clumps(13, 178, 44);
    for (let i = 0; i < 170; i++) {
      const [x, y, t] = f();
      const len = R.r(44, 78), lt = R.r(26, 42) * (.7 + .4 * i / 170), hu = R.r(74, 98);
      for (let k = 4; k < len; k += 5.2) {
        const X = x + Math.cos(t) * k, Y = y + Math.sin(t) * k, q = Math.sin(k / len * Math.PI) * 11 + 5;
        for (const s of [-1, 1])
          leafAt(X, Y, q, 2.9, t + s * 1.1, green(hu, 36, lt), green(hu, 38, lt + 7, .7));
      }
    }
  });
  await layer('LEAF3', 50, () => {
    cut('#436c2a');
    sprays(19, 212, [80, 106], [28, 44], [21, 42], [13, 24], [5, 8.5]);
  });
  await layer('FLOWER', 51, () => {
    cut('#5c6e34');
    leaves(260, [80, 110], [36, 54], [26, 42], [24, 40], [8, 13], disc(200));
    for (let i = 0; i < 520; i++) {
      const [x, y] = disc(222)();
      const col = R.pick(['#e0318c', '#ea4aa0', '#c81f74', '#f47ab8']);
      for (let k = 0; k < 3; k++) leafAt(x, y, R.r(8, 14), 5.6, k * 2.09 + i, col, 'rgba(255,255,255,.2)');
    }
  });
  await layer('BARK', 52, () => {
    fill('#9a948a');
    ov(nStreak, .16);
    ov(nBlot, .5);
    ov(nCloud, .4);
    speck(26, 10, 40, ['rgba(206,208,190,.5)', 'rgba(110,122,86,.45)'], .45);
    for (let i = 0; i < 150; i++) {
      const x = R.n() * S, y = R.n() * S;
      c.strokeStyle = `rgba(48,38,30,${R.r(.2, .5)})`;
      c.lineWidth = R.r(1, 4);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + R.r(-8, 8), y + R.r(30, 90));
      c.stroke();
    }
    ov(nFine, .3);
  });
  await layer('ORNATE', 53, () => {
    fill('#f3efe4');
    rc(0, 0, S, 60, '#fff');
    rc(0, 60, S, 14, 'rgba(0,0,0,.24)');
    rc(0, 440, S, 72, '#fff');
    rc(0, 430, S, 10, 'rgba(0,0,0,.2)');
    c.lineWidth = 20;
    for (const [o, col] of [[7, 'rgba(80,66,48,.34)'], [0, '#fffdf6']]) {
      c.strokeStyle = col;
      for (let i = 0; i < 4; i++) {
        const x = i * 128 + 64 + o, y = 252 + o;
        c.beginPath();
        c.arc(x - 30, y, 40, 0, Math.PI * 1.5);
        c.stroke();
        c.beginPath();
        c.arc(x + 30, y, 40, Math.PI, Math.PI * 2.5);
        c.stroke();
      }
    }
  });
  await layer('RUBBLE', 54, () => {
    fill('#8f887c');
    const w = 128, h = 64;
    for (let j = 0; j < 8; j++)
      for (let i = -1; i < 4; i++) {
        const x = i * w + (j & 1 ? 64 : 0), d = R.r(-16, 14);
        rc(x + 3, j * h + 3, w - 6, h - 6, rgb(190 + d, 184 + d, 172 + d));
        rc(x + 3, j * h + 3, w - 6, 4, 'rgba(255,255,255,.26)');
        rc(x + 3, j * h + h - 8, w - 6, 5, 'rgba(0,0,0,.2)');
      }
    ov(nCloud, .4);
    ov(nMould, .4, 'multiply');
    ov(nFine, .3);
  });
  const frond = (n, L0, W0, droop, hue, li, base = 14) => {
    both(k => {
      k.lineCap = 'round';
      k.strokeStyle = k === c ? '#8a8a3c' : '#fff';
      for (let i = 0; i < 20; i++) {
        k.lineWidth = base * (1 - i / 21) + 2;
        k.beginPath();
        k.moveTo(i * 25, 256);
        k.lineTo(i * 25 + 26, 256);
        k.stroke();
      }
    });
    for (let i = 0; i < n; i++) {
      const t = i / n,
        x = 22 + t * 470,
        l = L0 * Math.pow(Math.sin(Math.PI * (.1 + t * .86)), .7) * R.r(.86, 1.06),
        an = .5 + (1 - t) * .72;
      for (const s of [-1, 1]) {
        const li2 = R.r(...li) - (s > 0 ? 5 : 0);
        leafAt(x, 256, l, W0 * R.r(.8, 1.15), s * (an + R.r(-.07, .07)) * droop, green(R.r(...hue), R.r(36, 54), li2), green(R.r(...hue), 48, li2 + 9, .6));
      }
    }
  };
  await layer('PALM', 55, () => {
    cut('#55702c');
    frond(74, 236, 8.5, 1, [72, 98], [28, 44]);
  });
  await layer('NIPA', 56, () => {
    cut('#4c6a2a');
    frond(46, 236, 13, .92, [76, 100], [26, 42], 20);
  });
  await layer('BANANA', 57, () => {
    cut('#5f8a30');
    for (const k of [c, a]) {
      k.fillStyle = k === c ? '#6f9a36' : '#fff';
      k.beginPath();
      k.moveTo(4, 256);
      k.bezierCurveTo(60, 40, 380, 30, 508, 256);
      k.bezierCurveTo(380, 482, 60, 472, 4, 256);
      k.fill();
    }
    for (let i = 0; i < 90; i++) {
      const x = 20 + i * 5.3;
      c.strokeStyle = i % 2 ? 'rgba(180,210,90,.35)' : 'rgba(40,70,20,.3)';
      c.lineWidth = 2;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(x, 256);
        c.quadraticCurveTo(x + 40, 256 + s * 120, x + 60, 256 + s * 220);
        c.stroke();
      }
    }
    a.strokeStyle = '#000';
    for (let i = 0; i < 13; i++) {
      const x = R.r(60, 440), s = R.chance(.5) ? 1 : -1;
      a.lineWidth = R.r(3, 9);
      a.beginPath();
      a.moveTo(x + 20, 256 + s * R.r(40, 110));
      a.lineTo(x + 66, 256 + s * 240);
      a.stroke();
    }
    rc(0, 250, 500, 12, '#b9cf74', '#fff');
  });
  await layer('TUFT', 58, () => {
    cut('#6a8a3c');
    for (let i = 0; i < 80; i++) {
      const x = 256 + R.r(-70, 70), t = -Math.PI / 2 + (x - 256) / 100 + R.r(-.5, .5), l = R.r(230, 470), li = R.r(28, 54);
      leafAt(x, 508, l, R.r(8, 17), t, green(R.r(74, 104), 46, li), green(R.r(74, 104), 50, li + 9, .7));
    }
  });
  await layer('HYACINTH', 59, () => {
    cut('#4d7a2a');
    for (let i = 0; i < 100; i++) {
      const [x, y] = disc(214)();
      for (let k = 0; k < 6; k++) {
        const t = k * 1.05 + i, r = R.r(17, 27), X = x + Math.cos(t) * r, Y = y + Math.sin(t) * r, li = R.r(26, 44);
        for (const q of [c, a]) {
          q.fillStyle = q === c ? green(R.r(88, 112), 50, li) : '#fff';
          q.beginPath();
          q.ellipse(X, Y, r * .74, r * .58, t, 0, TAU);
          q.fill();
        }
        c.fillStyle = green(96, 50, li + 12, .5);
        c.beginPath();
        c.ellipse(X - 3, Y - 3, r * .4, r * .26, t, 0, TAU);
        c.fill();
      }
      if (R.chance(.26)) speckle(x, y);
    }
    function speckle(x, y) {
      for (let k = 0; k < 9; k++) {
        c.fillStyle = R.pick(['#b79ae0', '#cdb6f0', '#9c7bd0']);
        c.beginPath();
        c.arc(x + R.r(-9, 9), y + R.r(-9, 9), R.r(4, 7), 0, TAU);
        c.fill();
      }
    }
  });
  await layer('CROWN', 60, () => {
    cut('#41672a');
    leaves(900, [84, 112], [36, 54], [20, 42], [22, 38], [8, 13], disc(214));
  });
  await layer('LOTUS', 61, () => {
    fill('#fff', '#fff');
    gr(0, 0, S, S, ['#ff86b8', '#ffb3d2', '#ffe4ef', '#fff6e6']);
    c.strokeStyle = 'rgba(220,70,130,.28)';
    c.lineWidth = 3;
    for (let i = -9; i <= 9; i++) {
      c.beginPath();
      c.moveTo(256 + i * 4, S);
      c.quadraticCurveTo(256 + i * 34, 250, 256 + i * 10, 0);
      c.stroke();
    }
  });
  // street plates
  for (let q = 0; q < 8; q++)
    await layer('PLATE' + q, 70 + q, () => {
      fill('#0b4fa3', G5);
      for (let i = 0; i < 16; i++) {
        const x = (i & 1) * 256, y = (i >> 1) * 64, n = plates[q * 16 + i];
        gr(x, y, 256, 64, ['#1160bd', '#0a4691']);
        c.strokeStyle = '#fff';
        c.lineWidth = 3;
        c.beginPath();
        c.roundRect(x + 5, y + 5, 246, 54, 6);
        c.stroke();
        if (!n) continue;
        c.fillStyle = '#fff';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        fit(n.toUpperCase(), 226, 31, FONTS[0], 700);
        c.fillText(n.toUpperCase(), x + 128, y + 34);
      }
    });
  // shop boards
  const board = (d, x, y, w, h, st) => {
    const [t, sub, bg, fg, f2, ic] = d;
    const lum = q => {
      const h = q.length < 5 ? q.slice(1).replace(/./g, '$&$&') : q.slice(1), n = parseInt(h, 16);
      return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11);
    },
      dark = lum(fg) > 120;
    gr(x, y, w, h, [bg, bg]);
    gr(x, y, w, h, ['rgba(255,255,255,.18)', 'rgba(255,255,255,0)', 'rgba(0,0,0,.16)']);
    if (st % 4 === 1) rc(x, y + h - 30, w, 30, fg);
    if (st % 4 === 2) {
      c.fillStyle = fg;
      c.globalAlpha = .16;
      c.beginPath();
      c.arc(x + 50, y + h / 2, 84, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
    }
    if (st % 5 === 3) {
      c.strokeStyle = fg;
      c.lineWidth = 4;
      c.strokeRect(x + 7, y + 7, w - 14, h - 14);
    }
    const ix = ic ? 92 : 0;
    if (ic) {
      c.font = '66px "Segoe UI Emoji","Noto Color Emoji","Apple Color Emoji",sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = fg;
      c.fillText(ic, x + 52, y + h / 2 + 2);
    }
    const font = FONTS[(st * 7 + 1) % 6 === 5 && t.length > 12 ? 1 : (st * 7 + 1) % 6],
      cx = x + ix + (w - ix) / 2,
      sz = fit(t, w - ix - 26, 62, font, font.includes('Lobster') || font.includes('Paytone') || font.includes('Bungee') ? 400 : 900);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const ty = y + h * .42;
    if (st % 3 === 0) {
      c.lineJoin = 'round';
      c.lineWidth = 9;
      c.strokeStyle = dark ? 'rgba(40,10,10,.62)' : 'rgba(255,255,255,.95)';
      c.strokeText(t, cx, ty);
    } else {
      c.fillStyle = 'rgba(0,0,0,.32)';
      c.fillText(t, cx + 3, ty + 3);
    }
    c.fillStyle = fg;
    c.fillText(t, cx, ty);
    fit(sub, w - ix - 30, 23, FONTS[0], 700);
    c.fillStyle = st % 4 === 1 ? bg : f2;
    c.fillText(sub, cx, y + h - 17);
    rc(x, y, w, 2, 'rgba(0,0,0,.35)');
    rc(x, y + h - 2, w, 2, 'rgba(0,0,0,.35)');
  };
  for (let q = 0; q < 2; q++) {
    await layer('PDP' + q, 210 + q, () => {
      fill('#34372f', G5);
      for (let i = 0; i < 4; i++) board(PDP_SIGNS[q * 4 + i] || PDP_SIGNS[4], 0, i * 128, S, 128, 5);
    });
  }
  await layer('MEMORIAL', 214, () => {
    fill('#997665', G5);
    ov(nCloud, .12);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#e6c572';
    for (const [text, y, size] of [['CHỦ TỊCH', 140, 40], ['HỒ CHÍ MINH', 210, 53], ['(1890 – 1969)', 274, 30]]) {
      fit(text, 470, size, FONTS[0], 700); c.fillText(text, 256, y);
    }
  });
  await layer('BRONZE', 215, () => {
    fill('#eeebe2');
    ov(nFine, .035);
  });
  await layer('MEMSTONE', 216, () => {
    fill('#d8d4cb');
    ov(nFine, .06);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      rc(i * 256 + 1, j * 256 + 1, 254, 254, rgb(214 + R.r(-5, 5), 210 + R.r(-5, 5), 201 + R.r(-5, 5)));
    }
    rc(0, 0, 1, S, '#a29d92'); rc(256, 0, 1, S, '#a29d92');
    rc(0, 0, S, 1, '#a29d92'); rc(0, 256, S, 1, '#a29d92');
  });
  await layer('HOTELCARPET', 285, () => {
    fill('#b3a184', G5);
    for(let i=0;i<S;i+=3){rc(i,0,1,S,'#a8977c');rc(0,i,S,1,'#bdac8f');}
    for(let y=8;y<S;y+=32)for(let x=8;x<S;x+=32){rc(x,y,12,1,'#99886c');rc(x,y,1,12,'#99886c');}
  });
  await layer('AIRFIELD', 307, () => {
    fill('#1f63a3', '#000');
    a.save();
    a.fillStyle = '#fff'; a.textAlign = 'center'; a.textBaseline = 'middle';
    a.translate(256, 0); a.scale(.16, 1);
    a.font = '900 125px Arial, sans-serif';
    a.fillText('CẢNG HÀNG KHÔNG QUỐC TẾ CẦN THƠ', 0, 78, 2980);
    a.font = '800 85px Arial, sans-serif';
    a.fillText('CAN THO INTERNATIONAL AIRPORT', 0, 185, 2980);
    a.restore();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    rc(0, 256, 512, 256, '#535757', G5); c.fillStyle = '#f1f0e5';
    fit('06', 222, 195, FONTS[0], 800);
    c.fillText('06', 128, 384); c.fillText('24', 384, 384);
  });
  await layer('AIRPORTSIGNS', 308, () => {
    fill('#225583', G5);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f6faf8';
    c.font = 'bold 37px Arial';
    for (let i = 0; i < 24; i++) c.fillText(String(i + 1).padStart(2, '0'), (i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 32);
    for (let i = 0; i < 7; i++) {
      rc(i * 64, 192, 64, 64, '#4d5453');
    }
    for (const [i, vi, en] of [
      [3, 'GA ĐẾN', 'ARRIVALS'], [4, 'GA ĐI QUỐC TẾ', 'INTERNATIONAL DEPARTURES'],
      [5, 'GA ĐI QUỐC NỘI', 'DOMESTIC DEPARTURES'], [6, 'PHÒNG CHỜ', 'DEPARTURE LOUNGE']
    ]) {
      c.fillStyle = '#f6faf8';
      fit(vi, 478, 34, FONTS[0], 800); c.fillText(vi, 256, i * 64 + 21);
      fit(en, 478, 18, FONTS[0], 600); c.fillText(en, 256, i * 64 + 47);
    }
    c.fillStyle = '#f8d854'; c.font = 'bold 37px Arial';
    for (let i = 0; i < 7; i++) c.fillText(String(i + 1), i * 64 + 32, 224);
    rc(0, 448, 512, 64, '#15384b');
    for (let i = 0; i < 9; i++) {
      rc(i * 57, 448, 57, 20, '#65aab6');
      rc(i * 57 + 8, 478, 39, 3, '#97bcc5');
      rc(i * 57 + 17, 493, 23, 3, '#72a0b1');
    }
  });
  await layer('AIRPORTOPS', 311, () => {
    fill('#074861', G5);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const [i, vi, en] of [
      [0, 'VÉ MÁY BAY', 'TICKETS'], [1, 'AN NINH', 'SECURITY'], [2, 'LỐI RA', 'EXIT'],
      [3, 'CỬA 4', 'GATE 4'], [4, 'CỬA 5', 'GATE 5'], [5, 'LÊN TẦNG 2', 'DEPARTURES'],
      [6, 'QUẦY 15 · VÉ MÁY BAY', 'TICKETS']
    ]) {
      rc(0, i * 64, 512, 3, '#64b6c7');
      c.fillStyle = '#f7f7ea'; fit(vi, 445, 41, FONTS[0], 800); c.fillText(vi, 256, i * 64 + 24);
      c.fillStyle = '#b8dfe3'; fit(en, 445, 16, FONTS[0], 650); c.fillText(en, 256, i * 64 + 51);
    }
  });
  const lotus = (x, y, size) => {
    c.save(); c.translate(x, y); c.scale(size, size); c.fillStyle = '#eabb57';
    for (const angle of [-1.17, -.64, 0, .64, 1.17]) {
      c.save(); c.rotate(angle);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-.31, -.27, -.15, -.63, 0, -1);
      c.bezierCurveTo(.15, -.63, .31, -.27, 0, 0); c.fill();
      c.restore();
    }
    c.restore();
  };
  const airline = vietjet => {
    const teal = '#106f97', red = '#dc2135', yellow = '#ffce24', milk = '#f4f4ed';
    fill(vietjet ? red : teal, G5);
    for (const [row, mirror] of [[21.5, -1], [212, 1]]) {
      c.save(); c.translate(0, row);
      const patch = (color, points) => {
        c.fillStyle = color; c.beginPath(); c.moveTo(...points[0]);
        for (const p of points.slice(1)) c.lineTo(...p);
        c.closePath(); c.fill();
      };
      if (vietjet) {
        rc(0, 0, 512, 171, milk);
        patch(yellow, [[0, 0], [352, 0], [321, 30], [285, 130], [255, 171], [0, 171]]);
        patch('#f5812b', [[0, 0], [340, 0], [309, 30], [273, 130], [243, 171], [0, 171]]);
        patch(red, [[0, 0], [327, 0], [296, 30], [260, 130], [229, 171], [0, 171]]);
        patch(milk, [[0, 103], [33, 149], [102, 171], [0, 171]]);
      } else {
        rc(0, 0, 512, 171, teal);
        rc(0, 130, 512, 14, '#cda452');
        rc(0, 144, 512, 27, '#e6e9df');
      }
      // Cabin windows, emergency exits and flight deck glazing follow the hull.
      for (let x = 74; x < 446; x += 9) {
        c.fillStyle = '#b0c1c5'; c.beginPath(); c.roundRect(x - .68, 68.8, 5.15, 13.4, 1.8); c.fill();
        c.fillStyle = '#253b4e'; c.beginPath(); c.roundRect(x, 69.6, 3.8, 11.8, 1.55); c.fill();
      }
      for (const x of [66, 168, 330, 430]) {
        c.strokeStyle = vietjet && x > 320 ? '#a7afb0' : '#dbe8e7'; c.lineWidth = 1.05;
        c.beginPath(); c.roundRect(x, 53, 8, 61, 2); c.stroke();
      }
      patch('#1b3345', [[454, 40], [472, 42], [474, 58], [459, 61]]);
      patch('#1b3345', [[475, 42], [487, 46], [492, 60], [477, 59]]);
      patch('#1b3345', [[490, 47], [497, 51], [502, 62], [495, 61]]);
      rc(445, 80, 11, 10, '#da3039');
      c.fillStyle = '#ffe65d'; c.font = 'bold 8px Arial'; c.fillText('★', 447, 88);
      const labelX = vietjet ? 171 : 338;
      c.translate(labelX, 57); c.scale(mirror, 1);
      c.fillStyle = '#fcfcf4'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = vietjet ? 'italic bold 29px Arial' : 'bold 23px Arial';
      c.fillText(vietjet ? 'VietjetAir.com' : 'Vietnam Airlines', 0, 0);
      if (!vietjet) lotus(-103, 10, 17);
      c.restore();
    }
    for (const [u, mirror] of [[0, -1], [256, 1]]) {
      c.save(); c.translate(u, 390);
      rc(0, 0, 256, 122, vietjet ? red : teal);
      if (vietjet) {
        c.fillStyle = yellow; c.beginPath(); c.moveTo(42, 120); c.lineTo(256, 4);
        c.lineTo(256, 122); c.closePath(); c.fill();
        c.translate(89, 70); c.scale(mirror, 1); c.rotate(.45 * mirror);
        c.fillStyle = '#fffdf5'; c.font = 'italic bold 19px Arial'; c.textAlign = 'center';
        c.fillText('VietjetAir.com', 0, 0);
      } else lotus(86, 98, 55);
      c.restore();
    }
  };
  await layer('VNAJET', 309, () => airline(false));
  await layer('VIETJET', 310, () => airline(true));
  await layer('CAMPSIGNS', 312, () => {
    fill('#87332b', G5);
    for (const [i, text] of CAMP_SIGNS.entries()) {
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff0ac';
      fit(text, 488, 42, FONTS[0], 800); c.fillText(text, 256, i * 64 + 32);
    }
  });
  for (let page = 0; page < 2; page++) await layer('SPORTSIGNS' + page, 313 + page, () => {
    fill('#154c46', G5);
    for (let row = 0; row < 8; row++) {
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff1be';
      const text = SPORTS_SIGNS[page * 8 + row] || '';
      fit(text, 488, 42, FONTS[0], 800); c.fillText(text, 256, row * 64 + 32);
    }
  });
  await layer('SPORTNET', 315, () => {
    cut('#e8e8e0');
    both(k => { for (let i = 0; i < 4; i++) { k.fillRect(i * 128, 0, 3, S); k.fillRect(0, i * 128, S, 3); } });
  });
  await layer('LOCALSIGNS', 317, () => {
    fill('#174066', G5);
    for (const [i, text] of VENUE_SIGNS.entries()) {
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffe4a0';
      fit(text, 488, 42, FONTS[0], 800); c.fillText(text, 256, i * 64 + 32);
    }
  });
  await layer('CORNERSIGNS', 320, () => {
    fill('#fff', '#fff');
    for (const [i, text] of CORNER_SIGNS.entries()) {
      rc(0,i*64,512,64,['#e8c42a','#196bb0','#28788d','#1c2730','#303735','#225679','#28788d','#30564c'][i]);
      c.textAlign='center';c.textBaseline='middle';c.fillStyle=i===0?'#202722':'#fff1c4';
      fit(text,488,42,FONTS[0],800);c.fillText(text,256,i*64+32);
    }
  });
  await layer('CLEANWALL', 321, () => {
    fill('#fcfdfb','#fff');
    for(let i=0;i<12000;i++)rc(R.n()*512,R.n()*512,1,1,R.n()>.5?'#f9faf8':'#ffffff');
  });
  await layer('CLEANFLOOR', 322, () => {
    fill('#f1f3f1','#fff');
    for(let i=0;i<4;i++){rc(i*128,0,1.5,512,'#d6ddda');rc(0,i*128,512,1.5,'#d6ddda');}
  });
  await layer('SHOWSCREEN', 323, () => {
    const sky=c.createLinearGradient(0,0,0,512);sky.addColorStop(0,'#298fc2');sky.addColorStop(.65,'#a6dcdf');sky.addColorStop(1,'#e8d4a7');fill('#fff','#fff');c.fillStyle=sky;c.fillRect(0,0,512,512);
    for(let i=0;i<5;i++){c.fillStyle=['#739d9a','#568d86','#38857c','#2d766c','#256656'][i];c.beginPath();c.moveTo(-50,512);c.lineTo(-50,390-i*20);for(let x=0;x<=560;x+=40)c.lineTo(x,320-i*22+Math.sin(x*.015+i)*60);c.lineTo(560,512);c.fill();}
  });
  await layer('SPORTTURF', 318, () => {
    fill('#deded8', '#fff');
    for (let i = 0; i < 24000; i++) {
      const x = R.n() * S, y = R.n() * S;
      rc(x, y, .8, 1 + R.n() * 3, R.n() > .5 ? '#b1b9a8' : '#f1f3da');
    }
  });
  await layer('NGUYENKIM', 284, () => {
    fill('#bc242e', G5);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff9df';
    fit('NGUYỄN KIM',490,90,FONTS[0],800);c.fillText('NGUYỄN KIM',256,128);
    fit('SIÊU THỊ ĐIỆN MÁY',490,55,FONTS[0],800);c.fillText('SIÊU THỊ ĐIỆN MÁY',256,384);
  });
  await layer('APARTMENT', 283, () => {
    fill('#172735', G5);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#a0ec80';
    fit('RTX 3060', 480, 100, FONTS[0], 800); c.fillText('RTX 3060', 256, 256);
  });
  await layer('HANGDUA', 282, () => {
    fill('#862a25', G5);
    for (let i = 0; i < 8; i++) {
      const y = i * 64;
      rc(0, y, S, 64, ['#a53529', '#28746a', '#87652c', '#315a83'][i % 4]);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff4d4';
      fit(HANG_DUA_SIGNS[i], 485, 34, FONTS[0], 800); c.fillText(HANG_DUA_SIGNS[i], 256, y + 32);
    }
  });
  for (let q = 0; q < 8; q++) await layer('VISIT' + q, 270 + q, () => {
    fill('#f4f0df', G5);
    for (let i = 0; i < 8; i++) {
      const n = q * 8 + i, bank = n >= 16 && n < 33 || n >= 48, y = i * 64;
      rc(0, y, S, 64, bank ? '#e3c466' : '#b52b32');
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = bank ? '#244775' : '#fff6d5';
      fit(VISIT_TEXT[n], 490, 38, FONTS[0], 800); c.fillText(VISIT_TEXT[n], 256, y + 33);
    }
  });
  await paintGo(layer, { c, a, fill, rc, gr, fit, FONTS, R: () => R });
  await layer('EXESIGNS', 292, () => {
    fill('#f7f5ed', '#000');
    for (const ctx of [c, a]) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = ctx === a ? '#fff' : '#202125';
      ctx.strokeStyle = '#fff6e8'; ctx.lineJoin = 'round'; ctx.lineWidth = 7;
      ctx.font = '900 77px Arial';
      ctx.strokeText('SystemEXE', 256, 91);
      ctx.fillText('SystemEXE', 256, 91);
      const rightX = 256 + ctx.measureText('SystemEXE').width / 2 - ctx.measureText('E').width;
      ctx.strokeStyle = ctx === a ? '#fff' : '#b31755';
      ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(rightX - 45, 92); ctx.lineTo(rightX - 29, 110); ctx.lineTo(rightX - 3, 60); ctx.stroke();
      ctx.fillStyle = ctx === a ? '#fff' : '#272426';
      ctx.font = 'bold 33px Arial'; ctx.strokeStyle = '#fff5df'; ctx.lineWidth = 4;
      ctx.strokeText('V I Ệ T   N A M', 256, 164); ctx.fillText('V I Ệ T   N A M', 256, 164);
      ctx.fillStyle = ctx === a ? '#fff' : '#b01936';
      ctx.font = '900 78px Arial';
      for (let i = 0; i < 5; i++) ctx.fillText('0' + (i + 1), (i + .5) * S / 5, 329);
      ctx.font = '900 34px Arial';
      ctx.fillText('WE MAKE I.T HAPPEN', 237, 457);
    }
    // Stippled films preserve the sight line through the partitions.
    rc(476, 490, 36, 19, '#dde8e2');
    for (let y = 490; y < 509; y += 2)
      for (let x = 477 + (y % 4) / 2; x < 512; x += 2) rc(x, y, 1, 2, null, '#fff');
  });
  await layer('EXECARPET', 293, () => {
    fill('#eee', '#fff');
    for (let x = 0; x < S; x += 2) {
      const shade = Math.round(190 + R.n() * 51);
      rc(x, 0, 2, S, rgb(shade, shade, shade));
    }
    ov(nFine, .36);
  });
  await layer('EXECEIL', 294, () => {
    fill('#eee', '#fff');
    rc(0, 0, S, 3, '#b1b1b0');
    rc(0, 0, 3, S, '#b1b1b0');
    rc(0, S - 2, S, 2, '#d2d2d1');
    rc(S - 2, 0, 2, S, '#d2d2d1');
    ov(nFine, .10);
  });
  for (let q = 0; q < 24; q++) {
    await layer('SIGN' + q, q < 16 ? 90 + q : 184 + q, () => {
      fill('#222', G5);
      for (let i = 0; i < 4; i++) board(SIGNS[signAt(q * 4 + i)], 0, i * 128, S, 128, q * 4 + i);
    });
    if (q % 4 === 3) await progress();
  }
  for (let q = 0; q < 4; q++)
    await layer('VSIGN' + q, 110 + q, () => {
      fill('#222', G5);
      for (let i = 0; i < 4; i++) {
        const [t, bg, fg] = VS[q * 4 + i], x = i * 128;
        rc(x, 0, 128, S, bg);
        gr(x, 0, 128, S, ['rgba(255,255,255,.16)', 'rgba(0,0,0,.12)'], true);
        c.strokeStyle = fg;
        c.lineWidth = 5;
        c.strokeRect(x + 8, 8, 112, S - 16);
        c.fillStyle = fg;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        if (t.length <= 5) {
          const k = [...t], h = 460 / k.length;
          for (let j = 0; j < k.length; j++) {
            c.font = `900 ${Math.min(92, h * .84)}px ${FONTS[0]}, Arial`;
            c.fillText(k[j], x + 64, 26 + (j + .55) * h);
          }
        } else {
          c.save();
          c.translate(x + 64, 256);
          c.rotate(-Math.PI / 2);
          fit(t, 460, 84, FONTS[0], 900);
          c.fillText(t, 0, 4);
          c.restore();
        }
      }
    });
  // boards of the shops inside Vincom Xuân Khánh
  for (let q = 0; q < NML; q++)
    await layer('MALL' + q, 240 + q, () => {
      fill('#222', G5);
      NAMES_M.slice(q * ROWS, q * ROWS + ROWS).forEach(([t, , bg, fg], i) => {
        c.fillStyle = bg;
        c.fillRect(0, i * 64, S, 64);
        c.fillStyle = fg;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        let z = 46;
        do c.font = `800 ${z}px ${FONTS[0]}, "Segoe UI", Arial`; while (c.measureText(t).width > 480 && (z -= 2) > 14);
        c.fillText(t, 256, i * 64 + 34);
      });
    });
  for (let q = 0; q < 4; q++)
    await layer('BIG' + q, 120 + q, () => {
      fill('#222', G5);
      for (let i = 0; i < 2; i++) {
        const [t, sub, b0, b1, fg, f2] = BIGS[q * 2 + i], y = i * 256;
        const g = c.createLinearGradient(0, y, S, y + 256);
        g.addColorStop(0, b0);
        g.addColorStop(1, b1);
        c.fillStyle = g;
        c.fillRect(0, y, S, 256);
        c.save();
        c.beginPath();
        c.rect(0, y, S, 256);
        c.clip();
        c.globalAlpha = .14;
        c.fillStyle = '#fff';
        for (let k = 0; k < 6; k++) {
          c.beginPath();
          c.arc(R.n() * S, y + R.n() * 256, R.r(30, 110), 0, TAU);
          c.fill();
        }
        c.globalAlpha = 1;
        c.restore();
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        const w = t.split(' '),
          h = Math.ceil(w.length / 2),
          a1 = w.slice(0, h).join(' '),
          a2 = w.slice(h).join(' '),
          font = FONTS[[1, 0, 0, 1, 2, 0, 4, 1][q * 2 + i]];
        const s = Math.min(fit(a1, 440, 84, font), fit(a2, 440, 84, font));
        c.font = `900 ${s}px ${font}, "Segoe UI", Arial`;
        c.fillStyle = 'rgba(0,0,0,.3)';
        c.fillText(a1, 259, y + 71);
        c.fillText(a2, 259, y + 71 + s * 1.08);
        c.fillStyle = fg;
        c.fillText(a1, 256, y + 67);
        c.fillText(a2, 256, y + 67 + s * 1.08);
        fit(sub, 450, 28, FONTS[0], 700);
        c.fillStyle = f2;
        c.fillText(sub, 256, y + 222);
      }
    });
  // lettering for the landmarks: rows of 512x128, top row first
  const lab = (y, t, b, fg, font, wt, sub, edge) => {
    gr(0, y, S, 128, b);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = 5;
      c.strokeRect(8, y + 8, S - 16, 112);
    }
    const sz = fit(t, 456, sub ? 66 : 80, font, wt);
    c.fillStyle = 'rgba(0,0,0,.35)';
    c.fillText(t, 259, y + (sub ? 54 : 68));
    c.fillStyle = fg;
    c.fillText(t, 256, y + (sub ? 50 : 64));
    if (sub) {
      fit(sub, 430, 24, FONTS[0], 700);
      c.fillText(sub, 256, y + 101);
    }
  };
  await layer('LAB0', 130, () => {
    fill('#222', G5);
    lab(0, 'CHỢ CẦN THƠ', ['#f3c566', '#e9b049'], '#8c2317', FONTS[0], 900);
    lab(128, 'DU THUYỀN PHÙ SA', ['#0c1e3a', '#142c52'], '#ffd98a', FONTS[2], 400, 'Nhà hàng nổi trên sông Hậu', '#d9a94a');
    lab(256, 'BẾN TÀU DU LỊCH', ['#0b4f94', '#0a3d78'], '#fff', FONTS[0], 900, 'Chợ nổi · Cồn · Miệt vườn', '#fff');
    lab(384, 'CHỢ ĐÊM NINH KIỀU', ['#b3161b', '#8e0f16'], '#ffe07a', FONTS[1], 400, 'Ẩm thực · Quà lưu niệm · Mua sắm', '#ffd23c');
  });
  await layer('LAB1', 131, () => {
    fill('#222', G5);
    lab(0, 'CẦU ĐI BỘ NINH KIỀU', ['#0d5fae', '#0a4a8c'], '#fff', FONTS[0], 900, '', '#fff');
    lab(128, 'TRUNG TÂM THƯƠNG MẠI', ['#f4f4f2', '#e4e6e8'], '#b3161b', FONTS[0], 900);
    lab(256, 'CHÙA ÔNG', ['#2a0d08', '#1b0805'], '#ffcf5a', FONTS[2], 400, '', '#c9942e');
    lab(384, 'CHÙA PHẬT HỌC', ['#7c1c12', '#64140c'], '#ffdc86', FONTS[0], 900, '', '#d9a94a');
  });
  await layer('LAB2', 132, () => {
    cut('#ffffff');
    both(k => {
      k.fillStyle = '#fff';
      k.textAlign = 'center';
      k.textBaseline = 'middle';
      k.font = `900 104px ${FONTS[0]}, "Segoe UI", Arial`;
      const w = c.measureText('BẾN NINH').width;
      k.font = `900 ${Math.min(104, Math.floor(104 * 500 / Math.max(500, k.measureText('BẾN NINH').width)))}px ${FONTS[0]}, "Segoe UI", Arial`;
      k.textAlign = 'right';
      k.fillText('BẾN NINH', 502, 112);
      k.textAlign = 'left';
      k.fillText('KIỀU', 16, 112 + 192);
      const hx = 16 + k.measureText('KIỀU').width + 86;
      k.beginPath();
      for (let i = 0; i <= 60; i++) {
        const a = i / 60 * TAU,
          x = 16 * Math.sin(a) ** 3,
          y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
        k.lineTo(hx + x * 3.1, 300 - y * 3.1);
      }
      k.fill();
    });
  });
  // big channel letters (white on nothing, tinted by the wall colour), four rows a layer
  const rows = [
    ['VINCOM PLAZA', 'SHERATON', 'LOTTE Mart', 'GO!'],
    ['CÔNG VIÊN', 'LƯU HỮU PHƯỚC', 'MƯỜNG THANH', 'HỒ XÁNG THỔI'],
    ['NHÀ ĐIỀU HÀNH', 'TRƯỜNG ĐẠI HỌC CẦN THƠ', 'ĐẠI HỌC CẦN THƠ', 'CAN THO UNIVERSITY'],
    ['BẢO TÀNG CẦN THƠ', 'CAN THO MUSEUM', 'SÂN VẬN ĐỘNG CẦN THƠ', 'HỘI TRƯỜNG RÙA'],
    ['CÔNG AN', 'CẢNH SÁT', 'TRUNG TÂM HỌC LIỆU', 'KHU II · ĐƯỜNG 3 THÁNG 2']
  ],
    serif = { SHERATON: 1, 'ĐẠI HỌC CẦN THƠ': 1, 'BẢO TÀNG CẦN THƠ': 1, 'CAN THO MUSEUM': 1 };
  for (let q = 0; q < 8; q++)
    await layer('NM' + q, 170 + q, () => {
      cut('#ffffff');
      both(k => {
        k.fillStyle = '#fff';
        k.textAlign = 'center';
        k.textBaseline = 'middle';
        for (let i = 0; i < 4; i++) {
          const n = NAMES[q * 4 + i];
          if (!n) continue;
          const [a1, b1] = lines(n),
            put = (t, y, sz) => {
              do {
                k.font = `800 ${sz}px ${FONTS[0]}, "Segoe UI", Arial`;
                sz -= 2;
              } while (k.measureText(t).width > 494 && sz > 12);
              k.fillText(t, 256, i * 128 + y);
            };
          if (a1) put(a1, 30, 40);
          put(b1, a1 ? 84 : 66, 74);
        }
      });
    });
  for (let q = 0; q < 5; q++)
    await layer('TX' + q, 150 + q, () => {
      cut('#ffffff');
      both(k => {
        k.fillStyle = '#fff';
        k.textAlign = 'center';
        k.textBaseline = 'middle';
        rows[q].forEach((t, i) => {
          const ft = serif[t] ? '"Times New Roman", Georgia, serif' : `${FONTS[0]}, "Segoe UI", Arial`;
          let sz = 118;
          do {
            k.font = `900 ${sz}px ${ft}`;
            sz -= 2;
          } while (k.measureText(t).width > 496 && sz > 12);
          k.fillText(t, 256, i * 128 + 66);
        });
      });
    });
  await layer('GARA', 170, () => {
    rc(0, 0, S, 170, '#f2b01e', G5);
    rc(0, 0, S, 12, '#17191c', G5);
    rc(0, 158, S, 12, '#17191c', G5);
    for (let i = 0; i < 9; i++) {
      c.fillStyle = '#17191c';
      c.beginPath();
      c.moveTo(i * 64 - 10, 12);
      c.lineTo(i * 64 + 14, 12);
      c.lineTo(i * 64 + 2, 26);
      c.lineTo(i * 64 - 22, 26);
      c.fill();
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#c22318';
    c.font = `900 66px ${FONTS[0]}, "Segoe UI", Arial`;
    c.fillText('ĐỘ XE BA LỐP', 256, 78, 480);
    c.fillStyle = '#17191c';
    c.font = `700 27px ${FONTS[0]}, "Segoe UI", Arial`;
    c.fillText('Sơn · Máy · Nitro · Mua xe cũ', 256, 131, 480);
    rc(0, 172, S, 340, '#8d9296', G5);
    for (let i = 0; i < 32; i++) rc(i * 16, 172, 2, 340, '#7a7f84', G5);
    for (const y of [262, 340, 418]) {
      rc(20, y, 472, 8, '#5a4028', G5);
      for (let x = 28; x < 480; x += 14 + Math.random() * 22) {
        const h = 16 + Math.random() * 40, w = 10 + Math.random() * 12;
        rc(x, y - h, w, h, ['#c22318', '#2b6cb0', '#e0a32a', '#2f855a', '#e6e6e0', '#3a3d42', '#8a4a1c'][Math.random() * 7 | 0], G5);
      }
    }
    rc(170, 186, 172, 44, '#f4efe2', G5);
    c.fillStyle = '#17191c';
    c.font = `800 24px ${FONTS[0]}, Arial`;
    c.fillText('KHỎI TRẢ GIÁ', 256, 209, 160);
  });
  await layer('PGREY', 173, () => {
    fill('#a9a8a6');
    const h = S / 8, w = S / 4;
    for (let j = 0; j < 8; j++)
      for (let i = -1; i < 4; i++) {
        const x = i * w + (j & 1 ? w / 2 : 0), d = R.r(-15, 13);
        rc(x, j * h, w, h, rgb(178 + d, 177 + d, 176 + d));
        rc(x, j * h, w, 1.8, 'rgba(48,46,44,.5)');
        rc(x, j * h, 1.8, h, 'rgba(48,46,44,.5)');
        rc(x + 2, j * h + 2, w - 3, 1.1, 'rgba(255,255,255,.18)');
      }
    speck(4200, .5, 1.3, ['#5e5c5a', '#f2f0ee', '#7e7a76'], .34);
    ov(nCloud, .22);
    ov(nBlot, .16);
    ov(nFine, .16);
  });
  await layer('PBRICK', 174, () => {
    fill('#8c5a4c');
    const k = S / 6;
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 6; i++) {
        const x = i * k, y = j * k, d = R.r(-15, 13);
        rc(x, y, k, k, rgb(168 + d, 116 + d * .8, 100 + d * .7));
        for (let q = 0; q < 4; q++)
          for (let p = 0; p < 4; p++) {
            c.fillStyle = 'rgba(255,220,200,.13)';
            c.beginPath();
            c.arc(x + (p + .5) * k / 4, y + (q + .5) * k / 4, 7, 0, TAU);
            c.fill();
          }
        rc(x, y, k, 2.4, 'rgba(58,34,28,.55)');
        rc(x, y, 2.4, k, 'rgba(58,34,28,.55)');
        if (R.chance(.1)) rc(x + 2, y + 2, k - 3, k - 3, 'rgba(210,190,176,.28)');
      }
    speck(2200, .5, 1.3, ['#5a3228', '#e0b8a8', '#3c2a24'], .28);
    ov(nCloud, .3);
    ov(nBlot, .24);
    ov(nFine, .2);
  });
  await layer('PCHECK', 175, () => {
    fill('#c9b48c');
    const k = S / 5;
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 5; i++) {
        const x = i * k,
          y = j * k,
          d = R.r(-11, 9),
          b = [[214, 182, 116], [206, 196, 178], [186, 142, 112], [214, 182, 116], [196, 190, 180]][(i * 2 + j) % 5];
        rc(x, y, k, k, rgb(b[0] + d, b[1] + d, b[2] + d));
        for (let q = 1; q < 3; q++) {
          rc(x + q * k / 3 - 1.5, y + 4, 2.6, k - 8, 'rgba(80,62,44,.26)');
          rc(x + 4, y + q * k / 3 - 1.5, k - 8, 2.6, 'rgba(80,62,44,.26)');
        }
        rc(x, y, k, 2.6, 'rgba(60,48,36,.6)');
        rc(x, y, 2.6, k, 'rgba(60,48,36,.6)');
        if (R.chance(.16)) rc(x + 2, y + 2, k - 3, k - 3, 'rgba(60,54,48,.2)');
      }
    ov(nCloud, .34);
    ov(nBlot, .34);
    ov(nMould, .16, 'multiply');
    ov(nFine, .24);
  });
  await layer('PLOCK', 176, () => {
    fill('#6f7060');
    const w = S / 10, h = S / 20;
    for (let j = 0; j < 20; j++)
      for (let i = -1; i < 10; i++) {
        const x = i * w + (j & 1 ? w / 2 : 0) + 2, y = j * h + 2, d = R.r(-14, 14);
        c.fillStyle = rgb(158 + d, 156 + d, 150 + d);
        c.beginPath();
        c.moveTo(x + 5, y);
        c.lineTo(x + w / 2 - 6, y);
        c.lineTo(x + w / 2, y + 4);
        c.lineTo(x + w / 2 + 6, y);
        c.lineTo(x + w - 9, y);
        c.lineTo(x + w - 4, y + h / 2 - 2);
        c.lineTo(x + w - 9, y + h - 4);
        c.lineTo(x + w / 2 + 6, y + h - 4);
        c.lineTo(x + w / 2, y + h);
        c.lineTo(x + w / 2 - 6, y + h - 4);
        c.lineTo(x + 5, y + h - 4);
        c.lineTo(x, y + h / 2 - 2);
        c.closePath();
        c.fill();
      }
    ov(nCloud, .34);
    ov(nMould, .3, 'multiply');
    ov(nBlot, .2);
    ov(nFine, .28);
  });
  await layer('HEDGER', 177, () => {
    fill('#4a1c1e');
    ov(nCloud, .5);
    leaves(1500, [342, 376], [36, 58], [26, 46], [14, 26], [4, 8], () => [R.n() * S, R.n() * S, R.n() * TAU]);
  });
  await layer('ROOM', 172, () => {
    const Fn = `${FONTS[0]}, "Segoe UI", Arial`,
      T = (t, x, y, px, col, w, wt = 900) => {
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = col;
        let q = px;
        do {
          c.font = `${wt} ${q}px ${Fn}`;
          q -= 1;
        } while (c.measureText(t).width > w && q > 9);
        c.fillText(t, x, y);
      };
    [
      ['TẠP HÓA BẾN SÔNG', 'Bánh mì · Nước mát · Đồ nghề', '#1c7a42', '#ffe36b', '#ffffff'],
      ['THỜI TRANG TƠ TẰM', 'Áo thun · Quần jean', '#7a204e', '#ffe9f2', '#ffc7dd'],
      ['XE PHÙ SA', 'Xe máy · Mô tô · Xe hơi', '#16305c', '#ffffff', '#ffc24a'],
      ['NHÀ CỦA HỌC', 'Mời vô nhà chơi', '#6d3f22', '#ffe9c4', '#f3c98a']
    ].forEach(([t, s, bg, a1, b1], i) => {
      rc(0, i * 100, S, 100, bg, G5);
      gr(0, i * 100, S, 100, ['rgba(255,255,255,.14)', 'rgba(0,0,0,.16)'], true);
      T(t, 256, i * 100 + 41, 56, a1, 484);
      T(s, 256, i * 100 + 80, 22, b1, 460, 700);
    });
    // what is on television, and a painting of the river
    gr(0, 402, 206, 110, ['#123a5e', '#f08a4b'], true);
    c.fillStyle = '#ffe08a';
    c.beginPath();
    c.arc(120, 466, 17, 0, TAU);
    c.fill();
    c.fillStyle = '#0e2a3c';
    c.fillRect(0, 474, 206, 38);
    c.fillStyle = 'rgba(255,214,130,.55)';
    for (let k = 0; k < 7; k++) c.fillRect(104 - k * 3, 478 + k * 4, 32 + k * 6, 1.6);
    c.fillStyle = '#081620';
    c.beginPath();
    c.moveTo(24, 484);
    c.quadraticCurveTo(56, 500, 92, 483);
    c.lineTo(84, 492);
    c.lineTo(32, 492);
    c.fill();
    rc(8, 408, 58, 17, '#d8342c');
    T('TÂY ĐÔ TV', 37, 417, 11, '#fff', 54);
    gr(292, 402, 220, 110, ['#f7c779', '#e98f5c'], true);
    c.fillStyle = '#fff0c0';
    c.beginPath();
    c.arc(430, 446, 14, 0, TAU);
    c.fill();
    c.fillStyle = '#5f8f6a';
    for (let k = 0; k < 14; k++) {
      c.beginPath();
      c.arc(296 + k * 17, 464 + (k % 3) * 2, 10, Math.PI, 0);
      c.fill();
    }
    gr(292, 464, 220, 48, ['#d98a5a', '#4a7f8c'], true);
    c.fillStyle = '#5b3420';
    for (const [x, y, k] of [[340, 490, 1], [410, 480, .7], [470, 496, 1.1]]) {
      c.beginPath();
      c.moveTo(x - 26 * k, y - 6 * k);
      c.quadraticCurveTo(x, y + 9 * k, x + 28 * k, y - 8 * k);
      c.lineTo(x + 16 * k, y + 4 * k);
      c.lineTo(x - 16 * k, y + 4 * k);
      c.fill();
      c.fillRect(x - 1.5 * k, y - 20 * k, 2.4 * k, 18 * k);
      c.beginPath();
      c.arc(x, y - 21 * k, 3.4 * k, 0, TAU);
      c.fill();
    }
  });
  // ---- weathered town surfaces
  await layer('PARTY', 181, () => {
    fill('#b9b4a9');
    ov(nCloud, .5);
    ov(nBlot, .34);
    ov(nMould, .3, 'multiply');
    ov(nFine, .24);
    for (let y = 0; y < S; y += 128) {
      rc(0, y, S, 2, 'rgba(60,56,50,.35)');
      rc(0, y + 2, S, 5, 'rgba(255,255,255,.12)');
    }
    for (let i = 0; i < 7; i++) rc(R.n() * S, R.n() * S, R.r(40, 130), R.r(26, 80), `rgba(${R.chance(.5) ? '214,210,200' : '132,128,120'},.3)`);
    rc(120, 300, 90, 70, 'rgba(214,210,200,.35)');
    crack(4, 'rgba(48,44,40,.4)', 1.3, 22);
    c.strokeStyle = 'rgba(70,66,60,.3)';
    ov(nStreak, .12);
  });
  await layer('PEEL', 182, () => {
    fill('#f1eee6');
    ov(nCloud, .3);
    ov(nStreak, .08);
    ov(nMould, .13, 'multiply');
    for (let i = 0; i < 12; i++) {
      const e = i % 4 / 3, x = R.n() * S, y = R.n() * S, w = R.r(14, 60), h = R.r(10, 34), k = 16, g0 = R.n() * 6;
      wrap(x, y, 66, (X, Y) => {
        for (const [q, col] of [[c, `rgba(${206 - e * 14},${200 - e * 14},${188 - e * 14},.55)`], [a, 'rgba(226,226,226,.8)']]) {
          q.fillStyle = col;
          q.beginPath();
          for (let j = 0; j <= k; j++) {
            const g = g0 + j / k * TAU, z = .72 + .16 * Math.sin(g * 3 + i) + .1 * Math.sin(g * 5 + i * 2);
            q.lineTo(X + Math.cos(g) * w * z, Y + Math.sin(g) * h * z);
          }
          q.fill();
        }
      });
    }
    ov(nFine, .14);
    crack(5, 'rgba(70,62,54,.32)', 1.1, 20);
  });
  await layer('CAGE', 183, () => {
    cut('#dcdcdc');
    both(k => {
      for (let i = 0; i < 9; i++) k.fillRect(i * 56.9 + 22, 0, 11, S);
      for (const y of [6, 176, 346]) k.fillRect(0, y, S, 15);
      k.lineWidth = 7;
      for (let i = 0; i < 9; i += 2)
        for (const y of [98, 268, 438]) {
          k.beginPath();
          k.ellipse(i * 56.9 + 56, y, 24, 34, 0, 0, TAU);
          k.stroke();
        }
    });
  });
  await layer('GATEI', 184, () => {
    cut('#e2e2e2');
    both(k => {
      for (let i = 0; i < 16; i++) {
        const x = i * 32 + 10;
        k.fillRect(x, 26, 11, 270);
        k.beginPath();
        k.moveTo(x - 4, 34);
        k.lineTo(x + 5.5, 2);
        k.lineTo(x + 15, 34);
        k.fill();
      }
      k.fillRect(0, 62, S, 14);
      k.fillRect(0, 282, S, 230);
      k.fillRect(0, 26, 20, 486);
      k.fillRect(246, 26, 20, 486);
      k.fillRect(492, 26, 20, 486);
      k.lineWidth = 9;
      for (const x of [133, 379])
        for (const q of [-1, 1]) {
          k.beginPath();
          k.arc(x + q * 38, 176, 36, 0, TAU);
          k.stroke();
        }
    });
    for (const x of [26, 272]) {
      rc(x, 300, 214, 190, 'rgba(0,0,0,.16)');
      rc(x + 8, 308, 198, 174, 'rgba(255,255,255,.2)');
      for (let i = 1; i < 9; i++) rc(x + 8 + i * 22, 308, 3, 174, 'rgba(0,0,0,.2)');
    }
    rc(255, 26, 3, 486, 'rgba(0,0,0,.7)');
    ov(nMould, .25, 'multiply');
  });
  await layer('ALU', 185, () => {
    fill('#efefee');
    ov(nCloud, .1);
    ov(nStreak, .06);
    for (let i = 0; i < 4; i++) {
      rc(i * 128, 0, 3, S, 'rgba(0,0,0,.42)');
      rc(i * 128 + 3, 0, 2, S, 'rgba(255,255,255,.4)');
    }
    for (let j = 0; j < 2; j++) {
      rc(0, j * 256, S, 3, 'rgba(0,0,0,.42)');
      rc(0, j * 256 + 3, S, 2, 'rgba(255,255,255,.35)');
    }
  });
  await layer('LAUNDRY', 186, () => {
    cut('#fff');
    const pal = ['#c94a58', '#3d6fa5', '#f2efe6', '#5b8c5a', '#d99a2b', '#7a4a86', '#2c2f3a', '#e87fa3', '#8bc2c9', '#f2efe6', '#b9c4cc'];
    both(k => k.fillRect(0, 40, S, 7));
    for (let x = 12; x < 470;) {
      const w = R.r(44, 78), h = R.r(180, 400), col = R.pick(pal), tr = R.chance(.35);
      for (const k of [c, a]) {
        k.fillStyle = k === c ? col : '#fff';
        k.beginPath();
        if (tr) {
          k.moveTo(x + 6, 48);
          k.lineTo(x + w - 6, 48);
          k.lineTo(x + w, h);
          k.lineTo(x + w * .56, h);
          k.lineTo(x + w * .5, 130);
          k.lineTo(x + w * .44, h);
          k.lineTo(x, h);
        } else {
          k.moveTo(x + w * .34, 46);
          k.lineTo(x + w * .66, 46);
          k.lineTo(x + w, 92);
          k.lineTo(x + w * .86, 118);
          k.lineTo(x + w * .84, h * .72);
          k.lineTo(x + w * .16, h * .72);
          k.lineTo(x + w * .14, 118);
          k.lineTo(x, 92);
        }
        k.fill();
      }
      gr(x, 48, w, h, ['rgba(0,0,0,.05)', 'rgba(0,0,0,.25)']);
      rc(x + w * .3, 90, 4, h * .6, 'rgba(0,0,0,.14)');
      x += w + R.r(-4, 14);
    }
  });
  // sliding aluminium window with blue-green glass and a white burglar grille behind it
  await layer('WINE', 187, () => {
    fill('#e6e8e8', G5);
    for (let i = 0; i < 4; i++) {
      const x = 14 + i * 122;
      glassPane(x, 126, 112, 372, { top: '#4f7f86', bot: '#27474e', curtain: i % 3 ? 0 : .3, m: '#141414' });
      glassPane(x, 16, 112, 94, { top: '#5f929a', bot: '#3b646c', m: '#141414' });
      for (let k = 1; k < 4; k++) rc(x + k * 28 - 2, 126, 4, 372, 'rgba(236,240,240,.72)', G5);
      for (let k = 1; k < 5; k++) rc(x, 126 + k * 74, 112, 4, 'rgba(236,240,240,.72)', G5);
    }
    shade(14, 126, 484, 60, .5);
    rc(250, 126, 12, 372, '#c3c8ca', G5);
    rc(0, 0, S, 10, 'rgba(0,0,0,.3)');
    ov(nMould, .1, 'multiply');
  });
  // old timber louvres, one leaf left ajar; the leaves take the colour of the house
  await layer('WINF', 188, () => {
    fill('#e9e4d8', '#fff');
    glassPane(24, 24, 464, 464, { top: '#2c3334', bot: '#15191a' });
    const n = 4, w = 116;
    for (let i = 0; i < n; i++) {
      const x = 24 + i * 116, W1 = i === 2 ? 58 : w;
      rc(x, 24, W1, 464, '#d9d6cc', '#fff');
      for (let y = 44; y < 470; y += 14) {
        if (y > 240 && y < 262) continue;
        rc(x + 12, y, W1 - 24, 6, 'rgba(255,255,255,.35)');
        rc(x + 12, y + 6, W1 - 24, 6, 'rgba(0,0,0,.5)');
      }
      rc(x, 24, 4, 464, 'rgba(255,255,255,.3)');
      rc(x + W1 - 5, 24, 5, 464, 'rgba(0,0,0,.45)');
    }
    shade(24, 24, 464, 50, .5);
    ov(nStreak, .25);
    ov(nMould, .25, 'multiply');
  });
  const seen = (m) => {
    a.fillStyle = m;
    a.fillRect(0, 0, S, S);
  }, frames = (col, xs, top = 84) => {
    rc(0, 0, S, 12, col, G5);
    rc(0, top, S, 9, col, G5);
    rc(0, S - 22, S, 22, col, G5);
    for (const x of xs) rc(x, 0, 9, S, col, G5);
  };
  // cafe seen through its glass front
  await layer('GLASS2', 189, () => {
    room('#7a5a40', '#4c3a2c');
    for (let i = 0; i < 16; i++) rc(i * 32, 60, 2, 260, 'rgba(0,0,0,.25)');
    rc(300, 250, 200, 200, '#3c2a1e');
    rc(300, 244, 200, 12, '#c9a676');
    goods(312, 120, 176, 50, ['#d9c7a4', '#7a3b1c', '#2f4a3a', '#efe6d2', '#a8752c'], 5);
    goods(312, 186, 176, 44, ['#efe6d2', '#c23b2e', '#e0b040', '#354b5a'], 5);
    for (const x of [46, 160]) {
      rc(x, 372, 84, 9, '#c89c6a');
      rc(x + 38, 381, 7, 84, '#2a2220');
      for (const q of [-22, 84]) {
        rc(x + q, 350, 8, 112, '#2a2220');
        rc(x + q, 398, 30, 7, '#8a5e3a');
      }
    }
    for (const x of [70, 190, 380]) {
      rc(x + 9, 12, 2, 100, '#1c1814');
      const g = c.createRadialGradient(x + 10, 122, 3, x + 10, 122, 70);
      g.addColorStop(0, 'rgba(255,226,150,1)');
      g.addColorStop(.2, 'rgba(255,204,120,.55)');
      g.addColorStop(1, 'rgba(255,190,100,0)');
      c.fillStyle = g;
      c.fillRect(x - 60, 52, 140, 140);
    }
    for (let i = 0; i < 26; i++) leafAt(24 + R.r(-10, 26), 330 + R.r(-60, 10), R.r(20, 46), 8, -R.r(.2, 2.9), green(110, 38, R.r(20, 36)), null, 128);
    seen('#2c2c2c');
    frames('#2a2624', [0, 168, 336, S - 9]);
  });
  // bright boutique with mannequins
  await layer('GLASS3', 190, () => {
    room('#efe9e0', '#c9bba6');
    for (const y of [96, 250]) {
      rc(20, y, 180, 4, '#b9a36a');
      rc(312, y, 180, 4, '#b9a36a');
      for (const x0 of [22, 314])
        for (let x = x0; x < x0 + 168; x += 17) {
          rc(x, y + 5, 15, R.r(84, 124), R.pick(['#c94a58', '#e8b7a0', '#3d6fa5', '#f7f4ec', '#5b8c5a', '#d9c49a', '#2c2f3a', '#b98a9c', '#8bb2b9']));
          rc(x + 11, y + 5, 4, 90, 'rgba(0,0,0,.16)');
        }
    }
    for (const x of [92, 256, 420]) {
      c.fillStyle = '#eadfce';
      c.beginPath();
      c.ellipse(x, 196, 13, 18, 0, 0, TAU);
      c.fill();
      rc(x - 5, 210, 10, 16, '#eadfce');
      c.fillStyle = R.pick(['#a8242e', '#26466b', '#1f1f24', '#e6b84a', '#3f6b52']);
      c.beginPath();
      c.moveTo(x - 27, 226);
      c.lineTo(x + 27, 226);
      c.lineTo(x + 18, 296);
      c.lineTo(x + 40, 420);
      c.lineTo(x - 40, 420);
      c.lineTo(x - 18, 296);
      c.fill();
      gr(x - 40, 226, 80, 194, ['rgba(255,255,255,.2)', 'rgba(0,0,0,.2)'], true);
      rc(x - 4, 420, 8, 34, '#999');
      rc(x - 22, 454, 44, 6, '#888');
    }
    seen('#2a2a2a');
    frames('#d8dadb', [0, 168, 336, S - 9]);
    c.font = '900 40px "Be Vietnam Pro",Arial';
    a.font = c.font;
    c.textAlign = a.textAlign = 'center';
    c.fillStyle = '#d8232b';
    a.fillStyle = G5;
    c.fillText('SALE 50%', 256, 150);
    a.fillText('SALE 50%', 256, 150);
  });
  // phones, watches, glasses: lit cabinets
  await layer('SHOP5', 191, () => {
    room('#dfe6ea', '#a9b0b4');
    rc(0, 40, S, 40, '#1b4fa0');
    c.font = '900 26px "Be Vietnam Pro",Arial';
    c.textAlign = 'center';
    c.fillStyle = '#fff';
    c.fillText('TRẢ GÓP 0%  ·  BẢO HÀNH 12 THÁNG', 256, 70, 480);
    for (let r = 0; r < 3; r++) {
      rc(14, 96 + r * 72, 484, 60, '#f4f7f8');
      for (let x = 24; x < 480; x += 30) {
        rc(x, 104 + r * 72, 18, 40, R.pick(['#16181c', '#2a2d33', '#d8dade', '#0f2c66', '#7a1a2a', '#c9b48a']));
        rc(x + 2, 108 + r * 72, 14, 28, R.pick(['#39a0ff', '#ffb03a', '#4bd08a', '#e25aa0', '#9ad0ff']));
      }
      rc(14, 156 + r * 72, 484, 5, 'rgba(0,0,0,.25)');
    }
    gr(14, 330, 484, 130, ['#e9eef0', '#9fb0b8']);
    rc(20, 338, 472, 46, 'rgba(40,60,80,.55)');
    for (let x = 28; x < 480; x += 22) rc(x, 350, 14, 26, R.pick(['#16181c', '#d8dade', '#c9a24a', '#26466b']));
    rc(14, 330, 484, 6, '#fff');
    rc(14, 392, 484, 60, '#1b4fa0');
  });
  // workshop: tyres, tools, engine parts, oil stains
  await layer('SHOP6', 192, () => {
    room('#9a958a', '#5a5650');
    ov(nMould, .4, 'multiply');
    for (let i = 0; i < 7; i++) {
      const x = 30 + i * 38;
      for (const y of [84, 142]) {
        c.strokeStyle = '#1b1b1d';
        c.lineWidth = 9;
        c.beginPath();
        c.ellipse(x, y, 15, 27, 0, 0, TAU);
        c.stroke();
      }
    }
    rc(300, 60, 196, 130, '#6f5a42');
    for (let i = 0; i < 26; i++) rc(308 + (i % 9) * 21, 70 + (i / 9 | 0) * 40, R.r(4, 9), R.r(16, 32), R.pick(['#c9ced2', '#8f969a', '#d8262c', '#e2b020', '#2a2a2c']));
    for (let r = 0; r < 3; r++) goods(10, 200 + r * 62, 270, 44, ['#d8262c', '#1c5fb0', '#2a2a2c', '#e2b020', '#c9ced2', '#1f8a4c', '#8a8f92'], 5);
    rc(300, 330, 196, 12, '#8a6a44');
    rc(308, 342, 10, 110, '#6a5034');
    rc(478, 342, 10, 110, '#6a5034');
    goods(312, 296, 170, 34, ['#2a2a2c', '#c9ced2', '#d8262c', '#5a6a72']);
    rc(330, 380, 60, 72, '#c4242b');
    for (let y = 390; y < 450; y += 15) rc(334, y, 52, 3, 'rgba(0,0,0,.4)');
    speck(20, 5, 26, ['rgba(20,18,16,.4)'], .5);
    gr(0, 0, S, 120, ['rgba(0,0,0,.35)', 'rgba(0,0,0,0)']);
  });
  // open coffee shop: bar counter, plastic chairs, bamboo screen
  await layer('SHOP7', 193, () => {
    room('#c7b48e', '#7d6a54');
    for (let x = 0; x < S; x += 15) rc(x, 40, 3, 280, 'rgba(80,54,26,.28)');
    rc(270, 170, 230, 12, '#d9b27c');
    rc(270, 182, 230, 130, '#5a3c24');
    for (let i = 0; i < 6; i++) rc(278 + i * 37, 190, 30, 114, 'rgba(255,220,170,.1)');
    goods(280, 128, 200, 40, ['#f0f0ea', '#d8262c', '#1f8a4c', '#a8752c', '#f4b81c']);
    goods(280, 66, 200, 40, ['#6b3a1e', '#d9c7a4', '#2f4a3a', '#a8752c'], 5);
    rc(24, 60, 210, 104, '#24402f');
    c.font = '400 30px "Lobster",Arial';
    c.textAlign = 'left';
    c.fillStyle = '#f3e6b8';
    c.fillText('Cà phê sữa đá', 40, 100, 180);
    c.fillText('Trà đào · Sâm dứa', 40, 140, 180);
    for (const x of [30, 150, 290, 410]) {
      rc(x, 392, 70, 8, '#b0402c');
      rc(x + 6, 400, 5, 56, '#8a2f20');
      rc(x + 58, 400, 5, 56, '#8a2f20');
      const cc = R.pick(['#c23a2c', '#1c5fb0', '#2e7d4f', '#d9a02c']);
      for (const q of [-18, 74]) {
        rc(x + q, 360, 22, 48, cc);
        rc(x + q, 408, 22, 7, cc);
        rc(x + q, 415, 4, 40, cc);
        rc(x + q + 18, 415, 4, 40, cc);
      }
    }
    gr(0, 0, S, 90, ['rgba(0,0,0,.4)', 'rgba(0,0,0,0)']);
  });
  await progress();
  await layer('STREET', 171, () => {
    cut('#ffffff');
    const Fn = `${FONTS[0]}, "Segoe UI", Arial`,
      box = (x, y, w, h, col) => rc(x, y, w, h, col, '#fff'),
      T = (t, x, y, px, col, w, wt = 800) => {
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = col;
        c.font = `${wt} ${px}px ${Fn}`;
        c.fillText(t, x, y, w);
      },
      disc = (x, y, r, col) => both(k => {
        if (k === c) k.fillStyle = col;
        k.beginPath();
        k.arc(x, y, r, 0, TAU);
        k.fill();
      });
    disc(64, 64, 60, '#c41d22');
    disc(64, 64, 48, '#1c4fa0');
    c.save();
    c.translate(64, 64);
    c.rotate(-.785);
    rc(-50, -6, 100, 12, '#c41d22');
    c.restore();
    disc(192, 64, 60, '#c41d22');
    disc(192, 64, 47, '#f6f4ee');
    T('50', 192, 67, 58, '#17191c', 90, 900);
    box(262, 6, 116, 116, '#1c4fa0');
    c.fillStyle = '#f6f4ee';
    c.beginPath();
    c.moveTo(320, 20);
    c.lineTo(368, 106);
    c.lineTo(272, 106);
    c.fill();
    c.fillStyle = '#17191c';
    c.beginPath();
    c.arc(320, 50, 6, 0, TAU);
    c.fill();
    c.lineWidth = 6;
    c.strokeStyle = '#17191c';
    c.beginPath();
    c.moveTo(320, 58);
    c.lineTo(319, 78);
    c.lineTo(308, 98);
    c.moveTo(319, 78);
    c.lineTo(331, 98);
    c.moveTo(306, 70);
    c.lineTo(320, 62);
    c.lineTo(334, 72);
    c.stroke();
    disc(448, 64, 60, '#c41d22');
    rc(406, 54, 84, 20, '#f6f4ee');
    [
      ['CÀ PHÊ', 'mang đi', '15K', '#3b2a1c', '#f0c36a'],
      ['BÁNH MÌ', 'nóng giòn', '20K', '#c22318', '#fff3d8'],
      ['NƯỚC MÍA', 'tắc · sầu riêng', '10K', '#1f7a44', '#fdf6c8'],
      ['CƠM TẤM', 'sườn bì chả', '35K', '#f2b01e', '#3a1408']
    ].forEach(([a1, b1, p1, bg, fg], i) => {
      const x = i * 128;
      box(x + 2, 130, 124, 124, bg);
      c.strokeStyle = fg;
      c.lineWidth = 2;
      c.strokeRect(x + 8, 136, 112, 112);
      T(a1, x + 64, 162, 27, fg, 104, 900);
      T(b1, x + 64, 188, 16, fg, 104, 600);
      T(p1, x + 64, 222, 36, fg, 104, 900);
    });
    const sten = (t, x, y, px, col, w) => {
      for (const [k, cc] of [[c, col], [a, '#fff']]) {
        k.textAlign = 'center';
        k.textBaseline = 'middle';
        k.fillStyle = cc;
        k.font = `900 ${px}px ${Fn}`;
        k.fillText(t, x, y, w);
      }
    };
    rc(0, 256, S, 128, '#3a3c40');
    sten('KHOAN CẮT BÊ TÔNG', 128, 288, 28, '#b3201c', 248);
    sten('CẤM ĐỔ RÁC', 384, 288, 38, '#1c3f8c', 248);
    sten('NHÀ CHO THUÊ', 128, 352, 34, '#1c3f8c', 248);
    sten('SỬA ỐNG NƯỚC', 384, 352, 34, '#26282c', 248);
    box(0, 386, 126, 84, '#cf1b20');
    c.fillStyle = '#ffdc1e';
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i & 1 ? 10 : 26, t = i * .6283 - 1.5708;
      c[i ? 'lineTo' : 'moveTo'](63 + Math.cos(t) * r, 429 + Math.sin(t) * r);
    }
    c.fill();
    box(130, 386, 380, 62, '#c4161c');
    c.strokeStyle = '#ffd24a';
    c.lineWidth = 2;
    c.strokeRect(135, 391, 370, 52);
    T('CHÚC MỪNG NĂM MỚI 2027', 320, 418, 31, '#ffd84e', 350, 900);
    box(130, 450, 380, 60, '#12508a');
    T('GIỮ GÌN PHỐ PHƯỜNG XANH SẠCH ĐẸP', 320, 481, 24, '#ffffff', 360, 800);
  });
  await layer('BADGE', 172, () => {
    fill('#17181b');
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    BADGES.forEach((t, i) => {
      c.font = `italic 900 25px ${FONTS[0]}, "Segoe UI", Arial`;
      c.fillStyle = '#e9ecef';
      c.fillText(t, (i % 2) * 256 + 128, (i >> 1) * 32 + 17, 236);
    });
  });
  await layer('BADGEP', 172, () => {
    fill('#ffffff');
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    BADGES.forEach((t, i) => {
      c.font = `italic 900 25px ${FONTS[0]}, "Segoe UI", Arial`;
      c.fillStyle = '#55585f';
      c.fillText(t, (i % 2) * 256 + 128, (i >> 1) * 32 + 17, 236);
    });
  });
  await layer('LANTERN', 247, () => { // red silk on bamboo ribs, one turn across, gold cloud band round the middle
    fill('#d8201c');
    const n = 16, k = S / n;
    for (let i = 0; i < n; i++) {
      const g = c.createLinearGradient(i * k, 0, i * k + k, 0);
      g.addColorStop(0, 'rgba(70,0,4,.55)');
      g.addColorStop(.14, 'rgba(120,0,0,.12)');
      g.addColorStop(.5, 'rgba(255,120,70,.30)');
      g.addColorStop(.86, 'rgba(120,0,0,.12)');
      g.addColorStop(1, 'rgba(70,0,4,.55)');
      rc(i * k, 0, k, S, g);
      rc(i * k - 1.2, 0, 2.4, S, '#8c3a14');
    }
    c.strokeStyle = '#f3c558';
    c.lineCap = 'round';
    for (const y of [S * .3, S * .7]) {
      rc(0, y - 4, S, 8, '#e0a83a');
      rc(0, y - 4, S, 2, '#fbe09a');
    }
    for (let i = 0; i < 4; i++) {
      const x = (i + .5) * S / 4, y = S / 2;
      c.lineWidth = 6;
      for (let p = 0; p < 6; p++) {
        const t = p / 6 * TAU;
        c.beginPath();
        c.ellipse(x + Math.cos(t) * 21, y + Math.sin(t) * 30, 15, 9, t, 0, TAU);
        c.stroke();
      }
      c.fillStyle = '#ffe08a';
      c.beginPath();
      c.arc(x, y, 9, 0, TAU);
      c.fill();
    }
    for (const y of [0, S - 26]) rc(0, y, S, 26, '#d39a32');
  });
  await layer('PLATES', 173, () => {
    fill('#e9eae6');
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const d = n => Array.from({ length: n }, () => R.i(10)).join(''), T = (t, x, y, w, h, sx) => {
      c.save();
      c.translate(x, y);
      c.scale(sx, 1);
      c.font = `700 ${h}px "Oswald", "Arial Narrow", Arial`;
      c.fillStyle = '#17181c';
      c.fillText(t, 0, 0, w / sx);
      c.restore();
    }, edge = (x, y, w, h) => {
      c.strokeStyle = '#2a2c31';
      c.lineWidth = 1.6;
      c.strokeRect(x + 2.5, y + 1.8, w - 5, h - 3.6);
    };
    for (let i = 0; i < 16; i++) {
      const x = i % 2 * 256, y = (i >> 1) * 32;
      edge(x, y, 256, 32);
      T(`65A-${R.i(9) + 1}${d(2)}.${d(2)}`, x + 128, y + 17, 232, 25, 1.75);
      const X = i % 4 * 128, Y = 256 + (i >> 2) * 64;
      edge(X, Y, 128, 64);
      T(`65-${R.pick(['B', 'C', 'D', 'F'])}${R.i(9) + 1}`, X + 64, Y + 18, 100, 25, 1.35);
      T(`${d(3)}.${d(2)}`, X + 64, Y + 46, 112, 28, 1.35);
    }
  });
  await layer('COPS', 170, () => {
    rc(0, 0, S, 128, '#12408f', G5);
    rc(0, 128, S, 128, '#f4f5f6', G5);
    rc(0, 256, S, 256, '#12408f', G5);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `900 96px ${FONTS[0]}, "Segoe UI", Arial`;
    c.fillStyle = '#fff';
    c.fillText('CẢNH SÁT', 256, 70);
    c.fillStyle = '#12408f';
    c.fillText('CẢNH SÁT', 256, 198);
  });
  // curtain wall with thin mullions; stone wall with tall narrow windows
  await layer('FACE1', 160, () => {
    fill('#7f97a4', G5);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        glassPane(i * 128 + 4, j * 128 + 4, 121, 121, {
          top: ['#86aabc', '#7ea2b6', '#94b4c2', '#789cb0'][R.i(4)],
          bot: ['#4e6d7c', '#567888', '#48646f'][R.i(3)],
          curtain: 0
        });
    for (let i = 0; i < 4; i++) {
      rc(i * 128, 0, 5, S, '#c9d2d6', '#fff');
      rc(0, i * 128, S, 5, '#c9d2d6', '#fff');
    }
  });
  await layer('FACE2', 161, () => {
    fill('#efe9df');
    ov(nCloud, .06);
    for (let i = 0; i < 2; i++) {
      const x = i * 256;
      rc(x + 40, 40, 176, 440, '#55504a', G5);
      glassPane(x + 50, 50, 74, 420, { top: '#5d7885', bot: '#2c3b44', curtain: .2 });
      glassPane(x + 132, 50, 74, 420, { top: '#5d7885', bot: '#2c3b44', curtain: .3 });
      rc(x + 0, 0, 14, S, '#fff');
      rc(x + 14, 0, 6, S, 'rgba(0,0,0,.22)');
      rc(x + 40, 472, 176, 14, '#fbf7ef');
    }
  });
  // Chùa Ông: big crimson blocks with white joints, 1.6 m a side
  await layer('GACHD', 171, () => {
    fill('#e9dccb');
    const h = S / 8, w = S / 4;
    for (let j = 0; j < 8; j++)
      for (let i = -1; i < 4; i++) {
        const x = i * w + (j & 1 ? w / 2 : 0), d = R.r(-12, 12);
        rc(x + 3, j * h + 3, w - 6, h - 6, rgb(164 + d, 34 + d * .4, 32 + d * .4), 'rgba(255,190,170,.16)');
      }
    ov(nCloud, .14);
    ov(nFine, .2);
  });
  const HAN = '"Microsoft YaHei","PingFang SC","Noto Sans CJK SC","SimHei","Songti SC",serif';
  // painted panels: rows of 512x128, top first: name board, ridge frieze, two garden scenes, fretwork
  await layer('DEN0', 172, () => {
    fill('#4d565e');
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `900 104px ${HAN}`;
    [...'館會肇廣'].forEach((t, i) => {
      c.fillStyle = 'rgba(0,0,0,.45)';
      c.fillText(t, 67 + i * 126, 71);
      c.fillStyle = '#f6bb3c';
      c.fillText(t, 64 + i * 126, 66);
    });
    const line = (P, col, w) => {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.lineCap = c.lineJoin = 'round';
        c.beginPath();
        P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
        c.stroke();
      },
      dot = (x, y, r, col, sy = 1) => {
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(x, y, r, r * sy, 0, 0, TAU);
        c.fill();
      },
      cloud = (x, y, r, col) => {
        for (const [a, b, q] of [[-1, .1, .7], [0, -.25, 1], [1, .1, .75], [.4, .35, .7], [-.5, .35, .6]]) dot(x + a * r, y + b * r, r * q, col, .75);
      };
    // frieze: framed panels in blue, a dragon in the middle
    rc(0, 128, 512, 128, '#f4ead0');
    const PN = [[6, 88, 0], [98, 60, 1], [162, 30, 2], [196, 120, 3], [320, 30, 2], [354, 60, 1], [418, 88, 0]];
    for (const [x, w, k] of PN) {
      rc(x, 136, w, 112, k === 2 ? '#b63a34' : '#1f5fb0');
      const g = c.createLinearGradient(0, 140, 0, 244);
      g.addColorStop(0, k === 2 ? '#d86a5e' : '#5fb0e6');
      g.addColorStop(1, k === 2 ? '#a83230' : '#d6eef4');
      c.fillStyle = g;
      c.fillRect(x + 4, 140, w - 8, 104);
      c.save();
      c.beginPath();
      c.rect(x + 4, 140, w - 8, 104);
      c.clip();
      if (k === 2) {
        dot(x + w / 2, 192, 10, '#f6e6c0', 1.5);
        dot(x + w / 2, 192, 6, '#2b4a3c', 1.5);
      } else if (k === 1) {
        for (let i = 0; i < 7; i++) cloud(x + R.r(6, w - 6), R.r(158, 236), R.r(9, 15), R.pick(['#2f74bc', '#88b9dc', '#eef6f4', '#3d8f98']));
      } else {
        for (let i = 0; i < 6; i++) cloud(x + R.r(6, w - 6), R.r(214, 246), R.r(10, 16), R.pick(['#3a78a8', '#7fa8b8', '#cfe3e0']));
        const P = [];
        for (let i = 0; i <= 20; i++) P.push([x + 10 + i / 20 * (w - 20), 188 + Math.sin(i * .72) * (k === 3 ? 20 : 14)]);
        line(P, '#5b3d1c', 17);
        line(P, k === 3 ? '#e4a62c' : '#c8b04c', 12);
        line(P.map(p => [p[0], p[1] - 3]), '#fbe08a', 3);
        for (let i = 1; i < 20; i += 2) line([[P[i][0], P[i][1] - 6], [P[i][0] - 4, P[i][1] - 15]], '#3a9a5a', 4);
        dot(P[20][0] - 6, P[20][1] - 3, 13, '#e9b23c');
        dot(P[20][0] - 3, P[20][1] - 6, 3, '#20140c');
      }
      c.restore();
    }
    // two garden scenes, blue sky, a flowering branch, birds
    for (let q = 0; q < 2; q++) {
      const x0 = q * 256;
      rc(x0, 256, 256, 128, '#f4ead0');
      const g = c.createLinearGradient(0, 264, 0, 376);
      g.addColorStop(0, '#2f7fd0');
      g.addColorStop(1, '#c4ecf2');
      c.fillStyle = g;
      c.fillRect(x0 + 8, 264, 240, 112);
      c.save();
      c.beginPath();
      c.rect(x0 + 8, 264, 240, 112);
      c.clip();
      for (let i = 0; i < 7; i++) cloud(x0 + R.r(10, 246), 374, R.r(16, 26), R.pick(['#7c8894', '#9fb0b2', '#5e7a6e']));
      const s = q ? -1 : 1, bx = x0 + (q ? 214 : 42), T = [[bx, 372], [bx + s * 16, 340], [bx + s * 10, 316], [bx + s * 60, 298], [bx + s * 120, 306], [bx + s * 160, 288]];
      line(T, '#4a2c1c', 9);
      line(T.map(p => [p[0] - 1, p[1] - 2]), '#8a5a34', 4);
      line([[bx + s * 60, 298], [bx + s * 84, 276]], '#5a3622', 5);
      line([[bx + s * 120, 306], [bx + s * 146, 326]], '#5a3622', 5);
      for (let i = 0; i < 34; i++) {
        const t = R.n(), k = 2 + Math.floor(t * 3), a = T[k], b = T[k + 1], f = R.n();
        const X = a[0] + (b[0] - a[0]) * f + R.r(-9, 9), Y = a[1] + (b[1] - a[1]) * f + R.r(-16, 14);
        dot(X, Y, R.r(4, 7), R.pick(['#e85a78', '#f6a0b4', '#2f8a4c', '#3fa860', '#fff0f0']));
      }
      for (let i = 0; i < 5; i++) {
        const X = x0 + 60 + R.r(0, 140), Y = 276 + R.r(0, 30);
        line([[X - 7, Y - 4], [X, Y], [X + 7, Y - 5]], '#1e2a38', 2.4);
      }
      c.restore();
    }
    // fretwork: a square spiral repeated
    rc(0, 384, 512, 128, '#f6e4c2');
    for (let i = 0; i < 4; i++) {
      const x = i * 128 + 12, y = 398;
      for (const f of [0, 1]) {
        const M = p => f ? [x + 104 - p[0], y + 100 - p[1]] : [x + p[0], y + p[1]];
        line([[0, 100], [0, 0], [76, 0], [76, 64], [28, 64], [28, 32], [50, 32]].map(M), '#d08a62', 9);
      }
    }
    c.lineCap = c.lineJoin = 'butt';
    c.lineJoin = 'miter';
  });
  // couplets down the left, gold writing on red at the top right, lettering for the market and the two pagodas
  await layer('DEN1', 173, () => {
    const PI2 = Math.PI / 2;
    fill('#4d565e');
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    ['志在春秋功在漢', '忠同日月義同天'].forEach((t, i) => {
      rc(i * 64, 0, 64, S, '#454e57');
      c.strokeStyle = '#d9a43a';
      c.lineWidth = 3;
      c.strokeRect(i * 64 + 5, 5, 54, S - 10);
      c.font = `900 50px ${HAN}`;
      [...t].forEach((q, j) => {
        c.fillStyle = '#f6bb3c';
        c.fillText(q, i * 64 + 32, 48 + j * 69);
      });
    });
    // cement floor tile and painted ceiling panel for the old house
    rc(128, 0, 128, 128, '#efe6d8');
    for (const [x, y] of [[128, 0], [192, 0], [128, 64], [192, 64]]) {
      c.save();
      c.beginPath();
      c.rect(x, y, 64, 64);
      c.clip();
      for (const [a, b] of [[0, 0], [64, 0], [0, 64], [64, 64]]) {
        c.fillStyle = '#8f3f30';
        c.beginPath();
        c.arc(x + a, y + b, 27, 0, TAU);
        c.fill();
        c.fillStyle = '#efe6d8';
        c.beginPath();
        c.arc(x + a, y + b, 19, 0, TAU);
        c.fill();
        c.fillStyle = '#2f3438';
        c.beginPath();
        c.arc(x + a, y + b, 11, 0, TAU);
        c.fill();
      }
      c.fillStyle = '#2f3438';
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.ellipse(x + 32 + Math.cos(i * PI2 + .785) * 12, y + 32 + Math.sin(i * PI2 + .785) * 12, 10, 5, i * PI2 + .785, 0, TAU);
        c.fill();
      }
      c.restore();
      c.strokeStyle = 'rgba(90,70,60,.5)';
      c.lineWidth = 1;
      c.strokeRect(x, y, 64, 64);
    }
    rc(256, 0, 128, 128, '#7aa868');
    rc(262, 6, 116, 116, '#fbf3dc');
    c.strokeStyle = '#e8b54a';
    c.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const a = i * PI2, X = 320 + Math.cos(a) * 34, Y = 64 + Math.sin(a) * 34;
      c.beginPath();
      c.arc(X, Y, 18, a + 1, a + 5.3);
      c.stroke();
      c.fillStyle = '#4f9a4a';
      c.beginPath();
      c.ellipse(320 + Math.cos(a + .785) * 26, 64 + Math.sin(a + .785) * 26, 20, 7, a + .785, 0, TAU);
      c.fill();
    }
    c.fillStyle = '#e07a3c';
    c.beginPath();
    c.arc(320, 64, 9, 0, TAU);
    c.fill();
    rc(384, 0, 128, 256, '#b3231d');
    c.strokeStyle = '#f0bd48';
    c.lineWidth = 7;
    c.strokeRect(390, 6, 116, 244);
    c.font = `900 92px ${HAN}`;
    c.fillStyle = '#ffd35a';
    c.fillText('福', 448, 76);
    c.fillText('壽', 448, 182);
    const strip = (y, t, b, fg, wt = 900, w = 356, sz = 52) => {
      rc(128, y, 384, 64, b);
      fit(t, w, sz, FONTS[0], wt);
      c.fillStyle = fg;
      c.fillText(t, 320, y + 34);
    };
    strip(256, 'CHỢ CẦN THƠ', '#fbecc6', '#a8241c');
    strip(320, 'CHỢ CẦN THƠ KÍNH CHÀO QUÝ KHÁCH', '#4c1a16', '#ffd98a');
    strip(384, 'CHÙA MUNIR ANSAY', '#e9f4f8', '#1d5f9c');
    strip(448, 'PHẬT GIÁO VIỆT NAM', '#7c1c16', '#ffdc86');
  });
}
// small helper textures: tiling noise (R clouds, G blobs, B fine, A streaks) and wave normals
export function noiseTex(n = 256) {
  const r = fbm(31, 4, 4, 6, .55, n),
    g = fbm(37, 8, 8, 5, .5, n),
    b = fbm(41, 32, 32, 3, .6, n),
    w = fbm(43, 2, 2, 3, .5, n),
    o = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    o[i * 4] = r[i] * 255;
    o[i * 4 + 1] = g[i] * 255;
    o[i * 4 + 2] = b[i] * 255;
    o[i * 4 + 3] = w[i] * 255;
  }
  return o;
}
export function waveTex(n = 256) {
  const h = new Float32Array(n * n), R = new Rng(5);
  for (let k = 0; k < 46; k++) {
    const fx = Math.round(R.r(-13, 13)), fy = Math.round(R.r(-13, 13));
    if (!fx && !fy) continue;
    const f = Math.hypot(fx, fy), am = 1 / Math.pow(f, .9), p = R.n() * TAU;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) h[y * n + x] += Math.sin((x * fx + y * fy) / n * TAU + p) * am;
  }
  const o = new Uint8Array(n * n * 4), at = (x, y) => h[((y + n) % n) * n + (x + n) % n];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * 1.6,
        dy = (at(x, y + 1) - at(x, y - 1)) * 1.6,
        l = 1 / Math.hypot(dx, dy, 1),
        i = (y * n + x) * 4;
      o[i] = 127.5 - dx * l * 127;
      o[i + 1] = 127.5 - dy * l * 127;
      o[i + 2] = clamp(127 + at(x, y) * 34, 0, 255);
      o[i + 3] = 255;
    }
  return o;
}
