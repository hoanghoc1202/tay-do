// Who rents what inside Vincom Plaza Xuân Khánh, floor by floor (public tenant list, 11/2026). Names only, no logos.
// [name, kind, board colour, letter colour]
const S = (n, k, b = '#f6f4ef', t = '#1b1b1e') => [n, k, b, t];
export const FLOORS = [
  { n: 'Tầng hầm B1', C: [S('WinMart', 'sieu', '#c8202c', '#fff')], AR: [S('Photo Objet', 'anh', '#1d1d20', '#f3e6cf')], AL: [], BR: [S('Mr.DIY', 'dogia', '#f2c417', '#1a1a1a')], BL: [S('Việt Nam Roller', 'truot', '#14508c', '#fff')], DR: [], DL: [], K: [] },
  {
    n: 'Tầng 1', AR: [S('Highlands Coffee', 'cafe', '#8d1f24', '#fff')], AL: [S('Charles & Keith', 'tui')], BR: [S('Pandora', 'vang', '#f3dfe0', '#2a2326'), S('MLB', 'ao', '#15161a', '#fff')],
    BL: [S('Pedro', 'giay', '#1a1a1c', '#fff'), S('Lyn', 'tui')], C: [S('Thế Giới Nước Hoa', 'thom', '#1a1719', '#e8c98a'), S('Calvin Klein', 'ao', '#fafafa', '#111'), S('Tommy Hilfiger', 'ao', '#16233f', '#fff')],
    DR: [S('Crystal Jade', 'an', '#1e4d43', '#f0dfb0'), S('U.S. Polo Assn.', 'ao', '#1b2a4e', '#fff')], DL: [S('PNJ', 'vang', '#12397c', '#f4d27a'), S('An Gia Optic', 'kinh', '#0e6a7a', '#fff')],
    K: [S('Casio', 'dongho', '#17181c', '#fff'), S('Havaianas', 'dep', '#c81e2c', '#fff'), S('Tissot', 'dongho', '#b51a22', '#fff'), S('Thế Giới Kim Cương', 'vang', '#1a2b57', '#f1d9a0'), S('Celin Đại Phúc', 'vang', '#5a1430', '#f3d9a4')]
  },
  {
    n: 'Tầng 2', AR: [S('Adidas', 'giay')], AL: [S('Nike', 'giay', '#17171a', '#fff')], BR: [S('Skechers', 'giay', '#1d4f9c', '#fff'), S('Crocs', 'giay', '#3a8f3a', '#fff'), S("Levi's", 'jean', '#b3202a', '#fff')],
    BL: [S('Anta', 'giay', '#c41f2a', '#fff'), S('Li-Ning', 'giay', '#f4f2ee', '#c21f2a'), S('HMT', 'ao')], C: [S('Miniso', 'mini', '#d2232a', '#fff'), S('Samsonite', 'tui', '#14182a', '#fff'), S('Pierre Cardin Shoes', 'giay', '#1b1b1d', '#e9d6a8')],
    DR: [S('IEF', 'ao', '#ece5da', '#3a2d24'), S('OLV', 'ao', '#f3e8e4', '#5a2f36'), S('Mialala', 'mini', '#f4b7c6', '#fff')], DL: [S('Sline', 'ao', '#2a2a2e', '#fff'), S('Thời Trang Hạnh', 'ao', '#f1ece6', '#7a5a3a'), S('Vitimex', 'ao', '#17386b', '#fff')], K: []
  },
  {
    n: 'Tầng 3', AR: [S('My Kingdom', 'choi', '#e03a2e', '#fff')], AL: [S('Min Toys', 'choi', '#2b8fd0', '#fff')], BR: [S('Gyu Shige - Ngưu Phồn', 'an', '#201a18', '#e9b75a')], BL: [S('Som Tum Thai', 'an', '#8c2f1c', '#ffe7b0')],
    C: [S('Giovanni', 'ao', '#15161a', '#e6d3a3'), S('Valentino Creations', 'tui', '#1a1a1c', '#fff'), S('Forever', 'ao')], DR: [S('ILA', 'hoc', '#e4572e', '#fff')], DL: [S('Tian Long', 'an', '#7d1518', '#f2cf7a'), S('Flash Box Photo Booth & Bingsu', 'anh', '#f5a9bd', '#5b2333')], K: []
  },
  {
    n: 'Tầng 4', AR: [S('Dookki', 'an', '#e8b21c', '#1b1b1b')], AL: [S('Cooler City', 'cafe', '#1aa0b8', '#fff')], BR: [S('GoGi House', 'an', '#1c1a1a', '#f0c35a')], BL: [S('King BBQ', 'an', '#9c1c1e', '#fbe1a0')],
    C: [S('Kichi-Kichi', 'an', '#d8261f', '#fff'), S('Manwah', 'an', '#1d1b22', '#e8c27a')], DR: [S('iSushi', 'an', '#23211f', '#fff')], DL: [S('Long Wang', 'an', '#7e1a1a', '#f3cf80'), S('Wolfoo World', 'choi', '#3aa7de', '#fff')], K: []
  },
  { n: 'Tầng 5', C: [S('CGV', 'phim', '#b5121b', '#fff')], AR: [], AL: [], BR: [S('Phòng tập gym', 'gym', '#17181c', '#f3c21a')], BL: [S('Speedbowl', 'bowl', '#2a1450', '#ffd34d')], DR: [], DL: [], K: [] }
];
export const EXTRA = [['Lối ra đường 30 Tháng 4', '', '#0d7a4a', '#fff'], ['Thang máy · Nhà vệ sinh', '', '#26282e', '#fff'], ['Phim đang chiếu', '', '#1a171c', '#ffd98a']];
export const NAMES = [];
for (const f of FLOORS) for (const k of ['C', 'AR', 'AL', 'BR', 'BL', 'DR', 'DL', 'K']) for (const s of f[k]) NAMES.push(s);
NAMES.push(...EXTRA);
export const NUM0 = NAMES.length; // numbers over the lifts
for (const n of ['B1', '1', '2', '3', '4', '5']) NAMES.push([n, '', '#0c0c0f', '#ff9a2e']);
export const ROWS = 8;
export const NML = Math.ceil(NAMES.length / ROWS);
