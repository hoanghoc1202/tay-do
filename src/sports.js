// Public map pins are distinct from the centre of a playable, road-clear plot.
// Counts for 116 and Quận Đội supplied by the user; other layouts are estimates.
import DATA from '../data/sports-places.json' with { type: 'json' };
export const SPORTS = DATA;
export const sportPoint = (s, u, v) => [s.x + s.fz * u + s.fx * v, s.z - s.fx * u + s.fz * v];
export const sportLocal = (s, x, z) => [(x - s.x) * s.fz - (z - s.z) * s.fx, (x - s.x) * s.fx + (z - s.z) * s.fz];
export const sportPlot = s => [[-s.width / 2, 0], [s.width / 2, 0], [s.width / 2, -s.depth], [-s.width / 2, -s.depth]].flatMap(p => sportPoint(s, ...p));
export const SPORTS_SITES = SPORTS.map(s => ({ clear: [sportPlot(s), .2], bare: [sportPlot(s), .3], replaceShapes: true }));
export const SPORTS_SPOTS = SPORTS.map(s => ({ id: s.id, name: s.name, sub: `${s.address} · ${s.count} sân mini`, group: s.group || 'Ninh Kiều', at: [...sportPoint(s, 0, -3), ...sportPoint(s, 0, -18), 1], m: sportPoint(s, 0, -s.depth / 2) }));
export const SPORTS_SIGNS = [...SPORTS.map(s => s.name.toLocaleUpperCase('vi')), 'CÀ PHÊ · GIẢI KHÁT', 'LỐI VÀO SÂN', 'BÃI XE', 'SÂN MINI 5 NGƯỜI', 'GIỮ GÌN VỆ SINH', 'LỐI RA', 'KHU THAY ĐỒ'];
export function sportsFloor(x, z) {
  for (const s of SPORTS) {
    if (Math.abs(x - s.x) + Math.abs(z - s.z) > s.width + s.depth) continue;
    const [u, v] = sportLocal(s, x, z);
    if (Math.abs(u) < s.width / 2 && v < 0 && v > -s.depth) return .06;
  }
  return null;
}
