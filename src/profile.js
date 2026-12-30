// A player's name is plain text, kept in the same save as their progress.
export const NAME_LIMIT = 24;
export const cleanName = value => typeof value === 'string'
  ? value.normalize('NFC').replace(/\s+/gu, ' ').replace(/[\p{Cc}\p{Cf}]/gu, '').trim()
  : '';
export const validName = name => !!name && [...name].length <= NAME_LIMIT;
export const playerText = (text, name) => text.replaceAll('{player}', () => name || 'Học');
