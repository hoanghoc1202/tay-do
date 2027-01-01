export const MODELS = [
  { mesh: 'hoc', rig: 'm', label: 'Học' },
  { mesh: 'nam1', rig: 'm', label: 'Nam · Tóc ngắn' },
  { mesh: 'nam2', rig: 'm', label: 'Nam · Áo sơ mi' },
  { mesh: 'nam3', rig: 'm', label: 'Nam · Quần lửng' },
  { mesh: 'nu1', rig: 'f', label: 'Nữ · Tóc buộc' },
  { mesh: 'nu4', rig: 'f', label: 'Nữ · Tóc bob' },
  { mesh: 'nu5', rig: 'f', label: 'Nữ · Tóc xoăn' }
];

const color = (label, hex) => ({
  label,
  rgb: [0, 2, 4].map(offset => (parseInt(hex.slice(offset, offset + 2), 16) / 255) ** 2.2)
});
const SHIRTS = [
  color('Trắng kem', 'ebe4da'), color('Xanh biển', '5799d8'), color('Đỏ gạch', 'd55a49'),
  color('Xanh lá', '68ad81'), color('Vàng', 'eeba4d'), color('Tím', 'af84d8'), color('Than chì', '555861'), color('Đen', '343437')
];
const PANTS = [color('Jean xanh', 'a1b6e5'), color('Đen', '55545c'), color('Be', 'dbbc91'), color('Nâu', 'a2846c')];
const HAIR = [color('Đen', '342b29'), color('Nâu', '694738'), color('Nâu sáng', 'a87346'), color('Bạc', 'afaaa6')];

export const LOOK_FIELDS = [
  { label: 'Kiểu nhân vật', options: MODELS },
  { label: 'Màu áo', options: SHIRTS },
  { label: 'Màu quần', options: PANTS },
  { label: 'Màu tóc', options: HAIR }
];
export const DEFAULT_LOOK = [0, 7, 1, 0];

export function validLook(look) {
  return Array.isArray(look) && look.length === LOOK_FIELDS.length &&
    look.every((value, i) => Number.isInteger(value) && value >= 0 && value < LOOK_FIELDS[i].options.length);
}

export function randomLook() {
  return [Math.floor(Math.random() * MODELS.length), Math.floor(Math.random() * SHIRTS.length), 0, 0];
}

export function appearanceColors(look) {
  return [[1, 1, 1], SHIRTS[look[1]].rgb, PANTS[look[2]].rgb, HAIR[look[3]].rgb,
    [1, 1, 1], [1, 1, 1], [.45, .03, .04], [.5, .6, .7]];
}
