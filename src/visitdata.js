// Public references and accuracy notes: docs/NOI-THAT.md.
// Plain typography only; no downloaded photographs, logos or textures.
export const SYSTEMEXE_LEVEL = 8;
export const VISIT_TEXT = [
  'GO! CẦN THƠ', 'LỐI RA', 'DỊCH VỤ KHÁCH HÀNG', 'THANH TOÁN',
  'RAU CỦ · TRÁI CÂY', 'THỊT · CÁ TƯƠI', 'ĐÔNG LẠNH', 'BÁNH MÌ · THỨC ĂN CHÍN',
  'ĐỒ UỐNG · SỮA', 'HÓA MỸ PHẨM', 'ĐỒ DÙNG GIA ĐÌNH', 'THỜI TRANG',
  'KHU VUI CHƠI', 'KHU ẨM THỰC', 'GIÁ TỐT MỖI NGÀY', 'NHÀ VỆ SINH',
  'NAM A BANK CẦN THƠ', 'LẤY SỐ THỨ TỰ', 'GIAO DỊCH KHÁCH HÀNG', 'KHÁCH HÀNG ƯU TIÊN',
  'PHÒNG HỌP', 'VĂN PHÒNG', 'THANG MÁY', 'LỐI THOÁT',
  'QUẦY 01', 'QUẦY 02', 'QUẦY 03', 'QUẦY 04', 'QUẦY 05', 'QUẦY 06', 'QUẦY 07', 'QUẦY 08',
  'ONEBANK · GIAO DỊCH SỐ', 'BÃI XE', 'TỦ GỬI ĐỒ', 'THANG CUỐN',
  'TIẾP KHÁCH', 'CÀ PHÊ', 'ĐỒ CHƠI · PHỤ KIỆN', 'CHĂM SÓC KHÁCH HÀNG',
  'TẦNG TRỆT', 'TẦNG TRÊN', 'KHU GHẾ CHỜ', 'HỒ SƠ · TƯ VẤN',
  'BẢO VỆ', 'KHU PHỤC VỤ', 'ĐIỆN MÁY · GIA DỤNG', 'THỰC PHẨM ĐÓNG GÓI',
  'MƯỜNG THANH LUXURY', 'LỄ TÂN', 'DELUXE KING', 'DELUXE TWIN', 'EXECUTIVE SUITE', 'NHÀ HÀNG TÂY ĐÔ', 'SẢNH HỘI NGHỊ', 'MỜI BẠN THAM QUAN',
  'PHÒNG 01', 'PHÒNG 02', 'PHÒNG 03', 'PHÒNG 04', 'PHÒNG 05', 'PHÒNG 06', 'SẢNH THANG MÁY', 'PHÒNG TẮM'
];
const withFrame = s => ({
  ...s,
  P: (u, v) => [s.at[0] + s.fz * u + s.fx * v, s.at[1] - s.fx * u + s.fz * v],
  uv: (x, z) => [(x - s.at[0]) * s.fz - (z - s.at[1]) * s.fx, (x - s.at[0]) * s.fx + (z - s.at[1]) * s.fz]
});

export function visitSites(city) {
  const b = city.h.caiRang.bank, n = Math.hypot(.955, -.296);
  const bank = withFrame({
    id: 'bank', title: 'Nam A Bank Cần Thơ',
    at: [b.x + b.front[0] * b.podiumDepth / 2, b.z + b.front[1] * b.podiumDepth / 2], fx: b.front[0], fz: b.front[1],
    w: 16, d: 30, levels: 12, y: k => .2 + (k < 2 ? k * 4.4 : 8.8 + (k - 2) * 3.8),
    names: ['Tầng trệt · Sảnh giao dịch', 'Tầng 2 · Tư vấn khách hàng', ...Array.from({ length: 10 }, (_, i) => {
      const k = i + 2;
      return `Tầng ${k + 1} · ${k === SYSTEMEXE_LEVEL ? 'SystemEXE Việt Nam' : k === 11 ? 'Phòng họp và văn phòng' : 'Văn phòng'}`;
    })], stair: [12, 15, -5, -16]
  });
  // On the supplied plan, -v faces Lý Thái Tổ and +u faces Quang Trung.
  bank.officePlan = withFrame({ ...bank, at: bank.P(0, -b.towerDepth - b.towerSetback), fx: -bank.fx, fz: -bank.fz });
  return [
    { id: 'hotel', title: 'Mường Thanh Luxury Cần Thơ', at: [266.5 + .509 * .9, -979 + .861 * .9], fx: .509 / Math.hypot(.509, .861), fz: .861 / Math.hypot(.509, .861),
      w: 9.5, d: 29.7, levels: 27, y: k => k === 0 ? .2 : 6.2 + (k - 1) * 3.05,
      names: ['Tầng trệt · Sảnh lễ tân', 'Tầng 2 · Nhà hàng Tây Đô', 'Tầng 3 · Sảnh hội nghị', ...Array.from({length:24}, (_, i) => `Tầng ${i + 4} · ${i >= 21 ? 'Executive Suite' : 'Phòng Deluxe'}`)], stair: [20, 22, -4, -12] },
    { id: 'go', title: 'GO! Cần Thơ', at: [-302.5 + .955 * 2.9, 2121 - .296 * 2.9], fx: .955 / n, fz: -.296 / n,
      w: 44, d: 68, levels: 2, y: k => .2 + k * 5.2, names: ['Tầng trệt · Gian hàng và ẩm thực', 'Tầng trên · Đại siêu thị'], stair: [-6.5, -3.3, -17, -31], lanes: [[-4.8, -3.48], [-6.32, -5.0]], lift: [-10, -19] },
    bank
  ].map(withFrame);
}
