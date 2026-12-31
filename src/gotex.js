// Pictures printed inside GO!: red bands with outline drawings, aisle boards, price cards, table skirts, floor tiles.
// All drawn here from scratch in our own type.
import { BANDS, BOARDS, POSTERS, GONAMES, GR, STANDS, GOODS_GO, TAGS } from './godata.js';
import { NOTES, paintNote, vn } from './money.js';
const S = 512, TAU = Math.PI * 2, RED = '#d5202b';
export const GOLAYERS = ['GOA0', 'GOA1', 'GOB0', 'GOB1', 'GOB2', 'GOP0', 'GOS', 'GOD', 'GOF', 'GOT', 'GON0', 'GON1', 'GON2', 'GON3', 'GON4', 'GOT1'];
const dood = (c, k, x, y, r) => { // outline drawings, about r wide
  c.save(); c.translate(x, y); c.scale(r / 50, r / 50); c.lineCap = c.lineJoin = 'round'; c.beginPath();
  if (k === 'carot') { c.moveTo(-34, -8); c.quadraticCurveTo(10, -30, 40, 34); c.quadraticCurveTo(-24, 24, -34, -8); for (const [a, b] of [[-10, -4], [2, 8], [16, 12]]) { c.moveTo(a, b - 6); c.lineTo(a - 8, b + 8); } for (const q of [-22, 0, 20]) { c.moveTo(-30, -10); c.quadraticCurveTo(-46 + q * .3, -22, -44 + q, -42); } }
  else if (k === 'thit') { c.ellipse(0, 0, 46, 32, -.2, 0, TAU); c.moveTo(24, 0); c.ellipse(6, -2, 26, 15, -.2, 0, TAU); c.moveTo(-22, 8); c.ellipse(-28, 8, 6, 6, 0, 0, TAU); }
  else if (k === 'ca') { c.moveTo(-44, 0); c.quadraticCurveTo(-6, -38, 28, 0); c.quadraticCurveTo(-6, 38, -44, 0); c.moveTo(28, 0); c.lineTo(48, -20); c.lineTo(44, 0); c.lineTo(48, 20); c.closePath(); c.moveTo(-24, -4); c.arc(-28, -4, 3, 0, TAU); for (const q of [-8, 4, 14]) { c.moveTo(q, -12); c.quadraticCurveTo(q + 8, 0, q, 12); } }
  else if (k === 'banh') { c.ellipse(0, 0, 48, 22, -.5, 0, TAU); for (const q of [-20, 0, 20]) { c.moveTo(q - 7, 6 - q * .5); c.lineTo(q + 9, -14 - q * .5); } }
  else if (k === 'ga') { c.ellipse(-8, 4, 32, 26, 0, 0, TAU); c.moveTo(16, -10); c.quadraticCurveTo(34, -30, 40, -30); c.moveTo(20, 0); c.lineTo(42, -22); c.moveTo(48, -30); c.arc(43, -30, 6, 0, TAU); c.moveTo(-20, 0); c.quadraticCurveTo(-4, 18, 12, 0); }
  else if (k === 'sua') { c.moveTo(-16, 40); c.lineTo(-16, -10); c.lineTo(-8, -26); c.lineTo(-8, -40); c.lineTo(10, -40); c.lineTo(10, -26); c.lineTo(18, -10); c.lineTo(18, 40); c.closePath(); c.moveTo(-16, 4); c.lineTo(18, 4); c.moveTo(-16, 24); c.lineTo(18, 24); }
  else if (k === 'tao') { c.moveTo(0, -18); c.bezierCurveTo(-50, -40, -50, 40, 0, 34); c.bezierCurveTo(50, 40, 50, -40, 0, -18); c.moveTo(0, -18); c.quadraticCurveTo(0, -34, 10, -42); }
  else for (let i = 0; i < 6; i++) { const a = i * TAU / 6, p = (r, b = 0) => [Math.cos(a + b) * r, Math.sin(a + b) * r]; c.moveTo(0, 0); c.lineTo(...p(42)); c.moveTo(...p(38, .28)); c.lineTo(...p(26)); c.lineTo(...p(38, -.28)); }
  c.stroke(); c.restore();
};
export async function paintGo(layer, { c, a, fill, rc, gr, fit, FONTS, R }) {
  const G5 = '#808080', mid = () => { c.textAlign = 'center'; c.textBaseline = 'middle'; };
  const rnd = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  for (let q = 0; q < 2; q++) await layer('GOA' + q, 470 + q, () => {
    fill(RED, G5);
    for (let i = 0; i < 4; i++) {
      const [t, k] = BANDS[q * 4 + i], y = i * 128;
      gr(0, y, S, 128, ['#de2a33', '#c91a26']);
      c.strokeStyle = '#fff'; c.lineWidth = 3.4; dood(c, k, 72, y + 64, 48);
      mid(); fit(t, 350, 62, FONTS[0], 900); c.lineJoin = 'round';
      c.strokeStyle = '#fff'; c.lineWidth = 17; c.strokeText(t, 316, y + 66); c.strokeStyle = RED; c.lineWidth = 9; c.strokeText(t, 316, y + 66); c.fillStyle = '#fff'; c.fillText(t, 316, y + 66);
    }
  });
  for (let q = 0; q < 3; q++) await layer('GOB' + q, 474 + q, () => {
    fill(RED, G5);
    BOARDS.slice(q * 8, q * 8 + 8).forEach(([t, k], i) => {
      const y = i * 64, [bg, fg] = [[RED, '#fff'], ['#4c8a34', '#fff'], ['#33343a', '#fff'], ['#fff', RED], ['#c4161f', '#ffe07a'], ['#ffd21e', '#c4161f'], ['#0d7a4a', '#fff']][k];
      rc(0, y, S, 64, bg); mid();
      const n = /^\d/.test(t) && t[0], s = n ? t.slice(3) : t;
      if (n) { rnd(8, y + 6, 58, 52, 10, '#fff'); c.fillStyle = RED; fit(n, 60, 46, FONTS[0], 900); c.fillText(n, 37, y + 35); }
      if (k === 3) { c.strokeStyle = RED; c.lineWidth = 5; c.strokeRect(4, y + 4, S - 8, 56); }
      c.fillStyle = fg; fit(s, n ? 420 : 480, 38, FONTS[k === 4 ? 1 : 0], 800); c.fillText(s, n ? 288 : 256, y + 35);
    });
  });
  await layer('GOP0', 478, () => {
    fill('#fff', G5);
    POSTERS.forEach(([t, p, col, k], i) => {
      const x = (i % 4) * 128, y = (i >> 2) * 256;
      rc(x, y, 128, 256, '#fff'); gr(x, y, 128, 62, ['#e52a33', '#c4161f']);
      mid(); c.fillStyle = '#ffe01e'; fit('GIÁ RẺ HƠN', 116, 26, FONTS[0], 900); c.fillText('GIÁ RẺ HƠN', x + 64, y + 22);
      c.fillStyle = '#fff'; fit(t, 114, 19, FONTS[0], 800); c.fillText(t, x + 64, y + 46);
      const ball = (u, v, r, f = col) => { const g = c.createRadialGradient(u - r * .3, v - r * .35, r * .1, u, v, r); g.addColorStop(0, '#fff'); g.addColorStop(.28, f); g.addColorStop(1, f); c.fillStyle = g; c.beginPath(); c.arc(u, v, r, 0, TAU); c.fill(); };
      const Y = y + 126;
      if (k === 'tron') for (const [u, v] of [[-24, 14], [24, 14], [0, -18]]) { ball(x + 64 + u, Y + v, 25); c.fillStyle = '#4b9a3a'; c.beginPath(); c.ellipse(x + 64 + u + 6, Y + v - 24, 10, 4, -.5, 0, TAU); c.fill(); }
      else if (k === 'to') { ball(x + 64, Y, 44); c.strokeStyle = '#1f5a26'; c.lineWidth = 5; for (const q of [-24, -8, 10, 26]) { c.beginPath(); c.ellipse(x + 64, Y, Math.abs(q), 42, 0, q < 0 ? TAU / 4 : -TAU / 4, q < 0 ? TAU * .75 : TAU / 4); c.stroke(); } }
      else if (k === 'la') for (let j = 0; j < 9; j++) { c.save(); c.translate(x + 64, Y + 34); c.rotate((j - 4) * .24); c.fillStyle = j % 2 ? col : '#e9f3cf'; c.beginPath(); c.ellipse(0, -38, 14, 40, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -70); c.stroke(); c.restore(); }
      else if (k === 'thit') for (let j = 0; j < 4; j++) { rnd(x + 24, Y - 40 + j * 20, 80, 18, 8, ['#e27a7a', '#fbe3dc', '#d86a6a', '#fff0ea'][j]); }
      else if (k === 'ca') { c.fillStyle = col; c.beginPath(); c.ellipse(x + 56, Y, 42, 17, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x + 92, Y); c.lineTo(x + 118, Y - 18); c.lineTo(x + 118, Y + 18); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 28, Y - 4, 4, 0, TAU); c.fill(); }
      else { rnd(x + 34, Y - 44, 60, 86, 10, col); rnd(x + 40, Y - 20, 48, 34, 4, '#c4161f'); }
      rc(x, y + 186, 128, 70, '#ffd21e'); c.fillStyle = '#c4161f'; fit(p, 116, 42, FONTS[3], 700); c.fillText(p, x + 64, y + 216); c.font = '700 13px "Be Vietnam Pro",Arial'; c.fillText('đồng', x + 64, y + 244);
      c.strokeStyle = '#d8d8d4'; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, 126, 254);
    });
  });
  await layer('GOS', 480, () => { // four strips 512 x 128
    fill('#fff', G5);
    const put = (f, x) => { for (const o of [0, -S, S]) f(x + o); };
    for (let i = 0; i < 30; i++) {
      const y = 14 + (i * 37 % 100), k = i % 6, r = 11 + (i * 7 % 9), a0 = i * 1.7;
      put(x => {
        c.save(); c.beginPath(); c.rect(0, 0, S, 128); c.clip(); c.translate(x, y); c.rotate(a0);
        const el = (w, h, f, u = 0, v = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(u, v, w, h, 0, 0, TAU); c.fill(); };
        if (k === 0) { el(r, r, '#7fb83a'); el(r * .8, r * .8, '#c9e58a'); el(r * .25, r * .25, '#fff'); for (let q = 0; q < 8; q++) el(1.4, 2.4, '#2c3a18', Math.cos(q) * r * .45, Math.sin(q * 2.3) * r * .45); }
        else if (k === 1) { el(r, r, '#f08a1e'); el(r * .82, r * .82, '#ffc15a'); c.strokeStyle = '#fff3d8'; c.lineWidth = 2; for (let q = 0; q < 4; q++) { c.beginPath(); c.moveTo(Math.cos(q * .785) * r * .8, Math.sin(q * .785) * r * .8); c.lineTo(-Math.cos(q * .785) * r * .8, -Math.sin(q * .785) * r * .8); c.stroke(); } }
        else if (k === 2) { el(r, r * .92, '#d8262c'); el(r * .3, r * .2, '#ff8a80', -r * .3, -r * .35); el(r * .5, r * .18, '#3f8a34', 0, -r * .85); }
        else if (k === 3) { el(r * .42, r * 1.4, '#f0791e'); el(r * .5, r * .3, '#57a03a', 0, -r * 1.45); }
        else if (k === 4) { el(r * .9, r * .5, '#58a83c'); el(r * .5, r * .3, '#8ccf5a', -2, -2); }
        else { el(r * .42, r * 1.3, '#6b2a78'); el(r * .4, r * .22, '#4f8f3a', 0, -r * 1.25); }
        c.restore();
      }, i * 71 % S);
    }
    rc(0, 128, S, 128, '#1c62ac'); c.strokeStyle = '#fff';
    c.save(); c.beginPath(); c.rect(0, 128, S, 128); c.clip();
    for (let j = 4; j >= 0; j--) for (let i = -1; i < 9; i++) for (const [r, f] of [[32, '#fff'], [27, '#1c62ac'], [20, '#fff'], [15, '#1c62ac'], [8, '#fff']]) { c.fillStyle = f; c.beginPath(); c.arc(i * 64 + (j & 1 ? 32 : 0), 262 - j * 28, r, 0, TAU); c.fill(); }
    c.restore();
    gr(0, 256, S, 128, ['#d81f2a', '#b5121c']);
    for (let i = 0; i < 9; i++) for (let q = 0; q < 5; q++) { const x = 30 + i * 57, y = 272 + (i * 47 % 96), f = q * TAU / 5; c.fillStyle = i & 1 ? 'rgba(255,214,90,.9)' : 'rgba(255,150,160,.55)'; for (const o of [0, -S]) { c.beginPath(); c.ellipse(x + o + Math.cos(f) * 7, y + Math.sin(f) * 7, 7, 5, f, 0, TAU); c.fill(); } }
    mid(); fit('TẾT TRỌN VỊ NHÀ', 380, 60, FONTS[1], 400); c.lineJoin = 'round'; c.strokeStyle = '#8c0c14'; c.lineWidth = 12; c.strokeText('TẾT TRỌN VỊ NHÀ', 256, 322); c.fillStyle = '#ffe27a'; c.fillText('TẾT TRỌN VỊ NHÀ', 256, 322);
    rc(0, 384, S, 128, '#ffd21e'); rc(0, 384, S, 12, RED); rc(0, 500, S, 12, RED);
    c.fillStyle = RED; fit('GIÁ LUÔN LUÔN RẺ HƠN', 470, 50, FONTS[0], 900); c.fillText('GIÁ LUÔN LUÔN RẺ HƠN', 256, 450);
  });
  await layer('GOD', 482, () => { // big black outline drawings for the white walls, and the lit words
    fill('#fff', G5);
    c.strokeStyle = '#1a1a1c'; c.lineWidth = 6;
    ['banh', 'ca', 'carot', 'ga'].forEach((k, i) => dood(c, k, 64 + i * 128, 64, 52));
    ['tao', 'thit', 'sua', 'tuyet'].forEach((k, i) => dood(c, k, 64 + i * 128, 192, 52));
    mid(); c.lineJoin = 'round';
    for (const [t, y] of [['GO!  xin chào!', 320], ['Bánh mì nóng', 448]]) {
      rc(0, y - 64, S, 128, y < 400 ? '#4a0a10' : '#fff');
      fit(t, 440, 84, FONTS[1], 400);
      if (y < 400) { c.strokeStyle = '#ff2d3c'; c.lineWidth = 26; c.strokeText(t, 256, y); c.strokeStyle = '#5c0c14'; c.lineWidth = 15; c.strokeText(t, 256, y); c.fillStyle = '#ff5964'; c.fillText(t, 256, y); }
      else { c.strokeStyle = RED; c.lineWidth = 18; c.strokeText(t, 256, y); c.fillStyle = '#fff'; c.fillText(t, 256, y); }
    }
  });
  await layer('GOF', 484, () => { // pale floor tiles, no two quite alike
    fill('#b9b3a8', '#5a5a5a');
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const k = ((i * 73 + j * 151 + i * j * 37) % 97) / 97, v = k > .9 ? 250 : k < .12 ? 214 : 232 + k * 8;
      rc(i * 64 + 1, j * 64 + 1, 62, 62, `rgb(${v | 0},${v - 4 | 0},${v - 13 | 0})`, k > .5 ? '#969696' : '#8a8a8a');
      for (let q = 0; q < 26; q++) rc(i * 64 + 3 + R().r(0, 57), j * 64 + 3 + R().r(0, 57), R().r(1, 3), R().r(1, 2), `rgba(${q & 1 ? '255,252,244' : '150,140,126'},.28)`);
    }
  });
  await layer('GOT', 486, () => { // price strips for the shelf edges, one row to a trade
    fill('#ffd21e', G5);
    TAGS.forEach((k, r) => { for (let i = 0; i < 8; i++) {
      const x = i * 64, y = r * 32, w = (i + r) % 3, g = GOODS_GO[k];
      rc(x, y, 64, 32, w === 1 ? RED : w ? '#fff' : '#ffd21e'); rc(x, y, 2, 32, 'rgba(0,0,0,.25)');
      const p = vn(g[i % g.length][1]); mid();
      c.fillStyle = w === 1 ? '#fff' : '#c4161f'; fit(p, 56, 20, FONTS[3], 700); c.fillText(p, x + 33, y + 14);
      c.fillStyle = w === 1 ? 'rgba(255,255,255,.7)' : 'rgba(0,0,0,.45)'; c.fillRect(x + 8, y + 26, 36, 2);
    } });
  });
  await layer('GOT1', 487, () => { // slates of the stands with the goods on them, two counter cards, and the bank notes
    fill('#ffd21e', G5);
    [...STANDS, GOODS_GO.thit[0], GOODS_GO.ca[0]].forEach(([n, p, u], i) => {
      const x = i % 4 * 128, y = (i >> 2) * 64; rc(x, y, 128, 64, '#ffd21e'); rc(x, y, 128, 21, '#c4161f'); mid();
      c.fillStyle = '#fff'; fit(n, 118, 17, FONTS[0], 800); c.fillText(n, x + 64, y + 11.5);
      c.fillStyle = '#c4161f'; fit(vn(p), 84, 34, FONTS[3], 700); c.fillText(vn(p), x + 46, y + 44);
      c.font = '700 13px "Be Vietnam Pro",Arial'; c.fillText('đ/' + u, x + 108, y + 50);
    });
    NOTES.forEach((v, k) => paintNote(c, v, (22 + k) % 4 * 128, (22 + k >> 2) * 64, 128, 64));
  });
  for (let q = 0; q < 5; q++) await layer('GON' + q, 488 + q, () => {
    fill('#222', G5);
    GONAMES.slice(q * GR, q * GR + GR).forEach(([t, , bg, fg], i) => {
      rc(0, i * 64, S, 64, bg); c.fillStyle = fg; mid(); fit(t, 470, 46, FONTS[t === 'tiNiWorld' || t === 'Kubo' ? 4 : 0], 800); c.fillText(t, 256, i * 64 + 34);
    });
  });
}
