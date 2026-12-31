// Vietnamese money: how a sum is written, which notes make it up, and what a note looks like.
// The notes are plain drawings of our own (colour, number, a lotus), not copies of real ones.
const { round, floor, ceil, max } = Math;
export const START = 2e9; // what Học sets out with
export const NOTES = [500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000, 500];
const LOOK = { 500000: ['#2f8fa6', '#d5eef0'], 200000: ['#b0533a', '#f6dccb'], 100000: ['#4c8f58', '#dcefd6'], 50000: ['#b0517f', '#f6dbe6'], 20000: ['#2f6fb4', '#d8e7f6'], 10000: ['#a9862c', '#f3ebc4'], 5000: ['#3a5a94', '#dbe1f0'], 2000: ['#7c5a46', '#ece0d4'], 1000: ['#6c6480', '#e6e2ec'], 500: ['#b04a52', '#f5dcda'] };
export const vn = n => round(n).toLocaleString('vi-VN');
export const vnd = n => vn(n) + '\u00a0đ';
export const to = (n, k = 1000) => round(n / k) * k; // rounded to notes that exist
export const cash = n => floor(n / 500) * 500; // at a till the odd hundreds are let go
// the fewest notes for a sum: [[note, how many], ...]
export function split(n) {
  const o = [];
  for (const v of NOTES) { const k = floor(n / v); if (k) { o.push([v, k]); n -= k * v; } }
  return o;
}
// what a person would hand over for it: one note a little too big, or a few round ones
export function tender(n) {
  n = ceil(n / 500) * 500;
  if (n > 1e7) return n;
  for (const v of [...NOTES].reverse()) if (v >= n && v <= n * 1.7) return v;
  const b = NOTES.find(v => v <= n) || 500, s = { 500000: 100000, 200000: 50000, 100000: 20000, 50000: 10000, 20000: 10000, 10000: 5000, 5000: 1000, 2000: 1000 }[b] || 500;
  return ceil(n / s) * s;
}
export function paintNote(c, v, x, y, w, h) {
  const [d, l] = LOOK[v], T = Math.PI * 2;
  c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, l); g.addColorStop(.5, '#fffdf6'); g.addColorStop(1, l);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = d; c.globalAlpha = .25; c.lineWidth = max(.6, h * .012);
  for (let i = 0; i < 9; i++) { c.beginPath(); for (let q = 0; q <= 24; q++) c.lineTo(w * q / 24, h * (.1 + i * .1) + Math.sin(q * .8 + i) * h * .05); c.stroke(); }
  c.globalAlpha = 1; c.fillStyle = d; c.fillRect(0, 0, w, h * .07); c.fillRect(0, h * .93, w, h * .07);
  const a = w * .17, b = h * .60; // lotus on the left
  for (const q of [-1.1, 1.1, -.6, .6, 0]) { c.save(); c.translate(a, b); c.rotate(q); c.globalAlpha = q ? .6 : 1; c.beginPath(); c.ellipse(0, -h * .16, h * .075, h * .19, 0, 0, T); c.fill(); c.restore(); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${h * .36}px "Be Vietnam Pro",Arial`;
  c.fillText(vn(v), w * .63, h * .47, w * .66); c.font = `700 ${h * .15}px "Be Vietnam Pro",Arial`; c.fillText('ĐỒNG', w * .63, h * .77);
  c.lineWidth = max(1, h * .025); c.strokeStyle = d; c.strokeRect(0, 0, w, h);
  c.restore();
}
const pics = {};
export function pic(v) { // the same drawing as a picture for the page
  if (pics[v]) return pics[v];
  const c = document.createElement('canvas'); c.width = 232; c.height = 104; paintNote(c.getContext('2d'), v, 0, 0, 232, 104);
  return pics[v] = c.toDataURL();
}
export function noteEl(v, k = 1) {
  const e = document.createElement('span'), n = Math.min(3, k); e.className = 'note';
  for (let i = 0; i < n; i++) { const m = document.createElement('img'); m.src = pic(v); m.alt = i ? '' : vnd(v); m.style.marginLeft = i ? '-62px' : 0; e.append(m); }
  if (k > 1) { const b = document.createElement('b'); b.textContent = '×' + vn(k); e.append(b); }
  return e;
}
// big sums come as bundles of a hundred notes
const pile = n => { const o = []; for (const [v, k] of split(n)) { const b = v === 500000 ? floor(k / 100) : 0; if (b) o.push([v, b, 1]); if (k - b * 100) o.push([v, k - b * 100, 0]); } return o; };
let box, hide = 0;
// a strip at the foot of the screen: what is handed over, what comes back
export function strip(cost, given, got) {
  if (!box) { box = document.createElement('div'); box.id = 'cash'; document.body.append(box); }
  box.textContent = '';
  const row = (t, n) => {
    const r = document.createElement('div'), s = document.createElement('em'); s.textContent = `${t} ${vnd(n)}`; r.append(s);
    for (const [v, k, b] of pile(n)) { const e = noteEl(v, b ? 3 : k); if (b) { e.lastChild.textContent = `${vn(k)} cọc`; } r.append(e); }
    box.append(r); return r;
  };
  if (got) row('Nhận', got); else { row('Đưa', given); if (given > cost) row('Thối lại', given - cost).className = 'back'; }
  box.classList.add('on'); clearTimeout(hide); hide = setTimeout(() => box.classList.remove('on'), given > cost ? 4200 : 3200);
}
