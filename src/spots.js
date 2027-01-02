// Places you can jump to. at = [x, z, look-at x, look-at z, pitch°] on foot, or fly = [x, y, z, yaw°, pitch°].
import { AIRPORT_SPOT, TERMINAL_SPOT } from './airfield.js';
import { CAMP_SPOT } from './camp.js';
import { SPORTS_SPOTS } from './sports.js';
import { VENUE_SPOTS } from './localvenues.js';
import { CORNER_SPOTS } from './cornerdata.js';
import { ROOMS } from './rooms.js';
import { MEMORIAL } from './ninhkieu.js';
import { xuanThuyPoint } from './xuanthuy.js';
import { hangDuaPoint } from './hangdua.js';
import CAI_RANG_SPOTS from '../data/cai-rang-places.json' with { type: 'json' };
export const SPOTS = [
  ...[3, 0, 1, 2].map(i => ROOMS[i]).map(r => ({ id: r.id, name: r.name, sub: r.sub, at: [...r.P(0, 2.4), ...r.P(0, -4), 1], m: r.P(0, -1), room: 1 })),
  {
    id: 'ben',
    name: 'Bến Ninh Kiều',
    sub: 'Quảng trường hoa sen bên sông',
    at: [70.4, -37.8, 81.1, -31.8, 5],
    m: [56.5, -13.5]
  },
  { id: 'tau', name: 'Bến tàu du lịch', sub: 'Xuống cầu phao xem ghe', at: [46, 9, 64, 12, 4], m: [68, 12] },
  { id: 'hang-dua', name: 'Chợ đêm Hàng Dừa', sub: 'Hai dãy phố ăn vặt Phan Bội Châu – Phan Chu Trinh', at: [...hangDuaPoint(4, 10), ...hangDuaPoint(65, 5), 3], m: hangDuaPoint(55, 0) },
  { id: 'toa-an-cu', name: 'Tòa án cũ Ninh Kiều', sub: '61 Phan Đình Phùng · Đầu Hàng Dừa', at: [...hangDuaPoint(115, 0), ...hangDuaPoint(95, 0), 5], m: hangDuaPoint(96, 0) },
  { id: 'nguyen-kim', name: 'Siêu thị điện máy Nguyễn Kim', sub: 'Đường 30 Tháng 4 · Cạnh công viên Lưu Hữu Phước', at: [-696, 245, -704, 232, 5], m: [-704, 233] },
  { id: 'tuong-bac', name: 'Tượng đài Bác Hồ', sub: 'Quảng trường bên bến Ninh Kiều', at: [MEMORIAL.x + MEMORIAL.fx * 14, MEMORIAL.z + MEMORIAL.fz * 14, MEMORIAL.x, MEMORIAL.z, 12], m: [MEMORIAL.x, MEMORIAL.z] },
  { id: 'cau', name: 'Cầu đi bộ Ninh Kiều', sub: 'Đẹp nhất sau 18 giờ', at: [262, -332, 300, -347, 4], m: [355, -392] },
  { id: 'cho', name: 'Chợ cổ Cần Thơ', sub: 'Nhà lồng mái ngói bên sông', at: [17, 176, 11, 223, 5], m: [7.4, 222.9] },
  {
    id: 'dem',
    name: 'Chợ đêm Ninh Kiều',
    sub: 'Cổng đỏ, gian hàng lên đèn',
    at: [-10, 143.5, -60, 153, 4],
    m: [-60, 153]
  },
  {
    id: 'ong',
    name: 'Chùa Ông',
    sub: 'Hội quán người Hoa, đường Hai Bà Trưng',
    at: [60.4, -52.2, 50, -57.4, 7],
    m: [44, -61]
  },
  {
    id: 'hb',
    name: 'Đại lộ Hòa Bình',
    sub: 'Trục đường lớn giữa trung tâm',
    at: [-126, -256, -190, -170, 2],
    m: [-160, -210]
  },
  {
    id: 'munir',
    name: 'Chùa Munir Ansay',
    sub: 'Chùa Khmer giữa trung tâm',
    at: [-424, 3, -448, -24, 12],
    m: [-450, -22]
  },
  AIRPORT_SPOT, TERMINAL_SPOT, CAMP_SPOT,
  { id: 'nhaco', name: 'Nhà cổ Bình Thủy', sub: 'Vườn lan, cầu thang cong, đường Bùi Hữu Nghĩa', at: [-4196.6, -3697.6, -4213, -3715, 4], m: [-4213, -3715] },
  { id: 'xuan-thuy-3', name: 'Góc Xuân Thủy – Đường số 3', sub: 'Dãy nhà trắng, ban công cong và sân cây', at: [...xuanThuyPoint(2, 10), ...xuanThuyPoint(-20, -4), 8], m: xuanThuyPoint(-9, -4), onlineOnly: true },
  { id: 'phat', name: 'Chùa Phật Học', sub: 'Đại lộ Hòa Bình', at: [-429, 14, -416.5, 28.4, 13], m: [-416, 30] },
  {
    id: 'nhatho',
    name: 'Nhà thờ Chánh tòa',
    sub: 'Tháp chuông giữa phố',
    at: [-322, 746, -343, 705, 12],
    m: [-343, 705]
  },
  {
    id: 'lhp',
    name: 'Công viên Lưu Hữu Phước',
    sub: 'Cổng chữ lớn, sân hình cây đàn',
    at: [-644, 210, -661, 191.2, 5],
    m: [-665, 187]
  },
  {
    id: 'vxk',
    name: 'Vincom Xuân Khánh',
    sub: 'Trung tâm thương mại và tháp Sheraton',
    at: [-1500, 947, -1472, 976, 16],
    m: [-1484, 963]
  },
  {
    id: 'vhv',
    name: 'Vincom Hùng Vương',
    sub: 'Mặt kính cong bên bùng binh',
    at: [-884, -1322, -927, -1325, 14],
    m: [-900, -1322]
  },
  {
    id: 'dhct',
    name: 'Đại học Cần Thơ',
    sub: 'Cổng A, khu II đường 3 Tháng 2',
    at: [-1731, 370, -1752, 356, 4],
    m: [-1744, 362]
  },
  {
    id: 'ndh',
    name: 'Nhà điều hành ĐHCT',
    sub: 'Tòa nhà cao giữa khuôn viên',
    at: [-1868, 340, -1894, 372, 12],
    m: [-1884, 360]
  },
  { id: 'rua', name: 'Hội trường Rùa', sub: 'Mái ngói hình mai rùa', at: [-1997, 419, -2020, 449, 6], m: [-2008, 434] },
  {
    id: 'btct',
    name: 'Bảo tàng Cần Thơ',
    sub: 'Cột trắng, bậc thềm cao',
    at: [-120.5, -212, -128, -187, 7],
    m: [-124, -199]
  },
  {
    id: 'lotte',
    name: 'Lotte Mart',
    sub: 'Tháp tròn mái đĩa, đường Mậu Thân',
    at: [-2326, -935, -2314, -976, 10],
    m: [-2320, -950]
  },
  { id: 'go', name: 'GO! Cần Thơ', sub: 'Siêu thị đỏ, bãi xe rộng', at: [-262, 2108, -302, 2121, 5], m: [-280, 2114] },
  {
    id: 'svd',
    name: 'Sân vận động Cần Thơ',
    sub: 'Đường chạy đỏ, khán đài mái xanh',
    at: [140, -1736, 60, -1700, 1],
    m: [106, -1720]
  },
  { id: 'mt', name: 'Mường Thanh', sub: 'Vào sảnh · Thang máy 27 tầng · Phòng nghỉ', at: [270, -973.1, 266.96, -978.23, 3], m: [274, -962] },
  {
    id: 'xang',
    name: 'Hồ Xáng Thổi',
    sub: 'Bờ hồ, hoa đăng sáng ban đêm',
    at: [-826, -174, -826, -200, 0],
    m: [-826, -182]
  },
  { id: 'di', name: 'Ngồi tàu dạo sông', sub: 'Một vòng sông Cần Thơ', ride: true, m: [118, 30] },
  { id: 'tren', name: 'Ngắm từ trên cao', sub: 'Bay phía trên bến sông', fly: [205, 78, 62, -118, -19], m: [205, 62] },
  ...CAI_RANG_SPOTS,
  ...SPORTS_SPOTS,
  ...VENUE_SPOTS,
  ...CORNER_SPOTS
].map(s => ({ ...s, group: s.group || (s.id.startsWith('cr-') || s.id === 'go' ? 'Cái Răng' : ['nhaco', 'san-bay', 'san-bay-nha-ga', 'doanh-trai'].includes(s.id) ? 'Bình Thủy' : s.ride || s.fly ? 'Trải nghiệm' : 'Ninh Kiều') }));
