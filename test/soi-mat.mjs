// node test/soi-mat.mjs   tìm mặt bị dựng ngược (nhìn từ ngoài thì mất) trong mọi mô hình: so hướng tam giác với hướng sáng đã ghi ở đỉnh.
import { MB } from '../src/mesh.js';
import { TREES, PROPS, M } from '../src/models.js';
import { KITS2, MK } from '../src/mallkit.js';
import { KITS, KIT } from '../src/shopkit.js';
import { Rng } from '../src/util.js';
const names = Object.fromEntries([...Object.entries(M), ...Object.entries(KIT), ...Object.entries(MK)].map(([k, v]) => [v, k]));
export function flipped(m) {
  let bad = 0, all = 0;
  const A = m.i16, B = m.i8, C = m.u8, by = {};
  for (const g of [0, 1, 2]) {
    const I = m.ix[g];
    for (let k = 0; k < I.n; k += 3) {
      const [a, b, c] = [I.a[k], I.a[k + 1], I.a[k + 2]], P = i => [A[i * 12], A[i * 12 + 1], A[i * 12 + 2]], [p, q, r] = [P(a), P(b), P(c)];
      const u = q.map((v, i) => v - p[i]), w = r.map((v, i) => v - p[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
      if (l < 1) continue;
      const N = [0, 1, 2].map(i => B[a * 24 + 8 + i] + B[b * 24 + 8 + i] + B[c * 24 + 8 + i]), d = (n[0] * N[0] + n[1] * N[1] + n[2] * N[2]) / l / (Math.hypot(...N) || 1);
      all++;
      if (d < -.25) { bad++; const y = C[a * 24 + 20]; by[y] = (by[y] || 0) + 1; }
    }
  }
  return { bad, all, by };
}
const run = (id, f) => {
  const m = new MB(0, 0, 1000, 4096);
  try { f(m, new Rng(7), 0); } catch (e) { return console.log(names[id] || id, 'loi', e.message); }
  const r = flipped(m);
  if (r.bad) console.log((names[id] || id).padEnd(12), 'nguoc', r.bad, '/', r.all, JSON.stringify(r.by));
};
for (const S of [TREES, PROPS, KITS, KITS2]) for (const id in S) run(+id, S[id]);
