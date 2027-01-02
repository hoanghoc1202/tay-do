// Fictional playable compound near Vo Van Kiet. No real military interior data.
export const CAMP = { x: -3330, z: -1710, fx: -.562, fz: Math.sqrt(1 - .562 ** 2), width: 150, depth: 170 };
export const campPoint = (u, v) => [CAMP.x + CAMP.fz * u + CAMP.fx * v, CAMP.z - CAMP.fx * u + CAMP.fz * v];
export const campLocal = (x, z) => [(x - CAMP.x) * CAMP.fz - (z - CAMP.z) * CAMP.fx, (x - CAMP.x) * CAMP.fx + (z - CAMP.z) * CAMP.fz];
export const CAMP_PLOT = [[-75, 0], [75, 0], [75, -170], [-75, -170]].flatMap(p => campPoint(...p));
export const CAMP_SPOT = { id: 'doanh-trai', name: 'Doanh trại Võ Văn Kiệt', sub: 'Bình Thủy · Khu quân sự trong game · Xe tăng và kho vũ khí', at: [...campPoint(0, 7), ...campPoint(0, -35), 3], m: campPoint(0, -65) };
export const TANK_STANDS = [[-40, -68], [-23, -68]];
export const ARMORY = [44, -95.5];
export const CAMP_SIGNS = ['DOANH TRẠI', 'KHU VỰC QUÂN SỰ', 'KHO VŨ KHÍ', 'NHÀ XE', 'KHÔNG PHẬN SỰ MIỄN VÀO', 'KHU HUẤN LUYỆN', 'PHÒNG TRỰC BAN', 'LỐI RA'];
export const inCamp = (x, z, margin = 0) => {
  const [u, v] = campLocal(x, z);
  return Math.abs(u) < 75 + margin && v < margin && v > -170 - margin;
};
