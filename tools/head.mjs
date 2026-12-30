// The head, in millimetres. x to the person's left, y up from the eye line, z forward from the ear canal.
import { clamp, lerp, ss, smin, smax, sph, ell, cone, table, fb3, n3 } from './sdf.mjs';
const { abs, sin, cos, atan2, hypot, max, min, sqrt, PI, exp, pow } = Math;
const G = (d, s) => exp(-d * d / (2 * s * s)); // soft brush
// distance to a chain of points [x,y,z,r]
const chain = (x, y, z, P, k) => { let d = 99; for (let i = 0; i < P.length - 1; i++) d = smin(d, cone(x, y, z, P[i], P[i + 1], P[i][3], P[i + 1][3]), k); return d; };
const fine = (P, n = 4) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(i - 1, 0)], b = P[i], c = P[i + 1], d = P[Math.min(i + 2, P.length - 1)]; for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; o.push(b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); } } o.push(P[P.length - 1]); return o; };
export function makeHead(o = {}) {
  const c = { skull: 1, wide: 1, cheek: 1, bone: 1, jaw: 1, chin: 1, chinZ: 0, nose: 1, noseW: 1, bridge: 0, lip: 1, mouthW: 25.5, smile: .6, eyeH: .9, eyeR: 15.2, ex: 31.4, ear: 1, earOut: 18, neck: 53, tilt: 0, eyeW: 1, tight: 0, straight: 0, tip: 1, browY: 0, sock: 0, adam: 1, age: 0, cord: 1, long: 0, hollow: 0, trap: 0, iris: 6.05, irisX: -.5, irisY: .35, fem: 0, noseY: 0, ...o };
  // ---- eyes
  const E = [c.ex, -.3, 66.6], R = c.eyeR, HW = 14.9 * c.eyeW, U = x => (x - E[0]) / HW, base = u => lerp(-2.1, .9 + c.tilt, (u + 1) / 2);
  const yu = u => { const q = max(0, 1 - pow(abs(u), 2.1)); return base(u) + 4.75 * c.eyeH * pow(q, .8) * (1 + .04 * u) * lerp(.72, 1, ss(-1, -.45, u)); }, yl = u => { const q = max(0, 1 - pow(abs(u), 2.5)); return base(u) - 3.75 * pow(q, .85) * (1 + .2 * u); };
  const crease = u => yu(clamp(u, -1, 1)) + 1.1 + 2.0 * pow(max(0, 1 - ((u - .1) / 1.25) ** 2), .8) + (c.crease || 0);
  // ---- mouth
  const MW = c.mouthW, my = x => { const s = min(abs(x) / MW, 1.15); return -65.4 - .75 * G(x, 3.6) + .5 * G(abs(x) - 9, 5) + c.smile * 1.6 * pow(s, 2.6); }, mt = x => { const s = min(abs(x) / MW, 1); return my(x) + (8.4 * c.lip) * pow(1 - pow(s, 1.6), 1) - 1.7 * G(x, 2.5) + .5 * G(abs(x) - 5.6, 2.6); }, mb = x => { const s = min(abs(x) / MW, 1); return my(x) - 12.6 * c.lip * pow(max(0, 1 - pow(s, 2.1)), .72); }, arch = x => 98.2 - (c.mz || 0) - .0185 * x * x;
  // ---- ear frame: a = backwards, b = up, n = outwards
  const ao = c.earOut * PI / 180, tl = 11 * PI / 180, A = [sin(ao), -sin(tl) * cos(ao), -cos(ao) * cos(tl)], Bv = [.05, cos(tl), -sin(tl)], Nn = [Bv[1] * A[2] - Bv[2] * A[1], Bv[2] * A[0] - Bv[0] * A[2], Bv[0] * A[1] - Bv[1] * A[0]].map(v => -v), EO = [71.5 * c.wide, -27, -1], ek = c.ear;
  const HX = fine([[7, 0, 1.5, 1.6], [3, 6, 3.6, 2.0], [1.2, 14, 4.2, 2.3], [4.5, 22.5, 4.4, 2.6], [12, 28, 4.6, 2.8], [20.5, 27.4, 4.8, 2.9], [27.4, 21, 5.4, 2.8], [30.6, 11, 6.2, 2.6], [30.2, 0, 6.2, 2.4], [26.6, -10, 5.2, 2.3], [21, -18, 3.6, 2.5]]), AX = fine([[11, 19.5, 2.6, 1.7], [18.5, 15.5, 4.0, 2.2], [22.5, 7, 4.8, 2.5], [22, -3, 4.6, 2.4], [17.5, -11, 3.6, 2.3], [11, -14.2, 3.2, 2.2]]);
  const ear = (x, y, z) => { const px = x - EO[0], py = y - EO[1], pz = z - EO[2], q = hypot(px - 6, py, pz + 15); if (q > 52) return max(q - 40, 9); const a = (px * A[0] + py * A[1] + pz * A[2]) / ek, b = (px * Bv[0] + py * Bv[1] + pz * Bv[2]) / ek, n = (px * Nn[0] + py * Nn[1] + pz * Nn[2]) / ek; let d = ell(a, b, n, 14.8, 4, 1.4, 15.2, 24.2, 3.0); d = smin(d, ell(a, b, n, 10.5, -20.5, 2.2, 9.6, 9.6, 3.1), 6); d = smin(d, chain(a, b, n, HX, 1.2), 1.8); d = smin(d, chain(a, b, n, AX, 1.5), 2.2); d = smax(d, -ell(a, b, n, 10.8, -1.5, 5.6, 8.6, 11.5, 6.2), 2.4); d = smin(d, ell(a, b, n, 1.6, -3.5, 3.2, 3.2, 5.4, 3.4), 2.2); d = smin(d, ell(a, b, n, 8, -4, -6, 12, 17, 6), 5); return d * ek; };
  // ---- neck
  const neck = (x0, y, z) => { const x = sqrt(x0 * x0 + 49); const t = clamp((-y - 45) / 110, 0, 1), r = lerp(c.neck * .985, c.neck * 1.07, t * t), zc = lerp(-17, -30, t); let d = hypot(x0, (z - zc) * .955) - r; if (c.cord > .5) d = smin(d, cone(x, y, z, [50, -50, -14], [15, -168, 22], 9 * c.cord, 8 * c.cord), 18); else d = smin(d, cone(x, y, z, [44, -60, -20], [22, -172, 6], 8, 9), 40); d = smin(d, cone(x, y, z, [22, -62, -52], [30, -150, -60], c.fem ? 15 : 20 - 5 * c.trap, c.fem ? 21 : 26 - 5 * c.trap), 34); d = smin(d, cone(x, y, z, [30, c.fem ? -142 : -128 - 14 * c.trap, -50], [128, c.fem ? -198 : -186 - 12 * c.trap, -40], 22, 30), 38); if (c.adam) d -= 1.7 * c.adam * G(x, 6) * G(y + 126, 7) * ss(0, 25, z); return smax(d, y + 26, 30); };
  // ---- skull and face
  const face = (X, y, z) => {
    const x = abs(X), w = c.wide; let d = ell(x, y, z, 0, 33, -3, 76.5 * w * c.skull, 74.5 * c.skull, 91 * c.skull);
    d = smin(d, ell(x, y, z, 0, 40, 33, 60 * w, 41, 57.5), 24); // forehead
    d = smin(d, ell(x, y, z, 0, -24, 27, 63.5 * w, 58, 60.5), 30); // middle of the face
    d = smin(d, ell(x, y, z, 48.5 * w, -15.5, 45, 21.5 * c.bone, 16, 26), 24); // cheekbones
    d = c.fem ? smin(d, ell(x, y, z, 32 * w, -36, 50, 23.5 * c.cheek, 24, 30), 26) : smin(d, ell(x, y, z, 36.5 * w, -43, 47, 26 * c.cheek, 26, 31.5 * lerp(1, c.cheek, .5)), 24); // cheeks
    d = smin(d, cone(x, y, z, [47.5 * c.jaw, -60, 10], [(c.fem ? 13 : 18) * c.jaw, c.fem ? -88 : -90.5 - c.long, 63 + c.chinZ], c.fem ? 13 : 15, c.fem ? 12.5 : 13.5), 26 - 9 * c.tight); // jaw bone
    d = smin(d, ell(x, y, z, 0, -69, 45, 48 * c.jaw - 4 * c.tight, 29, 44), 24);
    d = smin(d, ell(x, y, z, 0, -92.5 - c.long, 74.5 + c.chinZ, 19.5 * c.chin, 13.8, 17.2), 13); // chin
    d += 1.3 * G(hypot(x - 59 * w, y - 26, (z - 46) * .7), 13); // temples
    d += .9 * G(hypot(x - 54, y + 48, (z - 45) * .7), 11) * (2 - c.cheek + 1.1 * c.tight);
    if (c.hollow) d += c.hollow * G(hypot((x - 50) * .9, (y + 50) * .8, (z - 42) * .5), 13);
    d = smin(d, ell(x, y, z, 23, 16.5 + c.browY, c.fem ? 75.5 : 77.5, 29, 8.2, 13.5), 15); // brow bone
    d = smax(d, -ell(x, y, z, 31.5, -1.5, 104 - c.sock, 19.5, 11.5, 22), 13); // sockets
    d = smin(d, sph(x, y, z, E[0], E[1], E[2], R + 1.75), 5.5); // lids over the eyeball
    const u = U(x);
    if (z > 55 && x < 62 && abs(y) < 26) { const f = ss(60, 70, z); d -= .75 * f * G(y - crease(u) - 3.6, 2.7) * ss(1.5, .7, abs(u)); d += .95 * f * G(y - crease(u), .75) * ss(1.25, .8, abs(u - .08)); d += .55 * f * G(y - yl(clamp(u, -1, 1)) + 4.9, 1.2) * ss(1.05, .5, abs(u + .15)); d -= .35 * f * G(y - yl(clamp(u, -1, 1)) + 2.4, 1.3) * ss(1, .5, abs(u)); }
    // nose
    { const y1 = y; y = y1 - c.noseY * ss(8, -26, y1) * ss(-62, -48, y1);
    const nw = c.noseW, b0 = c.bridge; d = smin(d, cone(x, y, z, [0, 7, 78.5 + b0], [0, -27, 99.5], 7.4, 8.8 * nw), 12); d = smin(d, sph(x, y, z, 0, -32.4 + 1.5 * (1 - c.tip) * 4, 101.8 + b0 * .35 - 14 * (1 - c.tip), 10.6 * lerp(1, nw, .7) * c.tip), 9); d = smin(d, ell(x, y, z, 11.6 * nw, -35.6, 92.5, 7.4, 7.3, 11.2), 6.8); d = smin(d, cone(x, y, z, [0, -38.5, 104 - 16 * (1 - c.tip)], [0, -46, 95.5], 4.4 * c.tip, 4.6 * lerp(1, c.tip, c.fem)), 5);
    d += (c.fem ? .4 : .7) * G(hypot(x - 19.4 * nw, (y + 33) * .7, z - 88), 2.8); // crease behind the wing
    { const nx = x - 7.6 * nw, ny = y + 44.3, nz = z - 98.5, a = .32, p = nx * cos(a) + nz * sin(a), q = -nx * sin(a) + nz * cos(a); d = smax(d, -ell(p, ny, q, 0, 0, 0, 3.4 * (c.fem ? .8 : 1), 3.5 * (c.fem ? .8 : 1), 6.2), 1.8); } y = y1; }
    // mouth
    d = smin(d, ell(x, y, z, 0, -62, 69.5, 30.5, 21.5, 27.6 - (c.mz || 0)), 14);
    if (z > 60 && y < -40 && y > -96 && x < 45) {
      const m = my(x), az = arch(x), L = c.lip; let l = ell(x, y, z, 0, m + 4.2 * L, az - 3, 7, 4.4 * L, 7.6); l = smin(l, ell(x, y, z, 10.6, m + 3.6 * L, az - 1.9, 12.6, 4.1 * L, 7.0), 3.2); d = smin(d, l, 3.6); d = smin(d, c.fem ? ell(x, y, z, 0, m - 5.7 * L, az - 3.6, 18.5, 5.9 * L, 8.4) : ell(x, y, z, 6.8, m - 5.9 * L, az - 4.4, 13.8, 6.0 * L, 8.7), 3.8);
      const cg = hypot(y - m, max(0, az + 3.2 - z) * .22 + max(0, x - MW + 2) * .6) - 1.05 * ss(MW + 2.5, MW - 6, x); d = smax(d, -cg, 1.5);
      d += .8 * G(x, 2.3) * G(y + 51.5, 4.6); d -= .45 * G(x - 4.8, 1.5) * G(y + 52, 4.6); d += .45 * G(hypot(x - MW - 2.2, y - m), 2.6); d += 1.6 * G(y + 83, 4.2) * G(x, 15); // philtrum, corners, fold under the lip
    }
    d += .65 * G((x - 21) * .8 - (-y - 40) * .42, 2.6) * ss(-38, -46, y) * ss(-68, -56, y) * ss(60, 75, z) * (1 + c.age); // laugh line
    d += c.age * (.5 * G(y - 46 - 1.2 * sin(x * .07), .8) + .5 * G(y - 57, .8)) * ss(48, 20, x) * ss(60, 80, z);
    // eye openings
    if (z > 58 && x < 50 && abs(y) < 14) { const op = max(y - yu(clamp(u, -1, 1)), yl(clamp(u, -1, 1)) - y, (abs(u) - 1) * HW); d = smax(d, -max(op, 62 - z), .8); }
    return d;
  };
  const skin = (X, y, z) => { let d = smin(face(X, y, z), neck(abs(X), y, z), lerp(11, 30, ss(25, -30, z))); const e = ear(abs(X), y, z); return e < 14 ? smin(d, e, 7) : min(d, e); };
  const brow = t => [14.5 + 40 * t, table1(BY, t) + c.browY - c.straight * (3.2 * ss(.05, .55, t) * ss(1.1, .6, t)), table1(BH, t) * (c.browW ?? 1)], BY = [[0, 19.2], [.18, 20.8], [.42, 23.4], [.65, 24.6], [.84, 21.6], [1, 16.8]], BH = [[0, 3.6], [.15, 4.4], [.4, 4.8], [.62, 4.4], [.82, 3.0], [1, 1.2]];
  return { c, skin, face, neck, ear, E, R, HW, U, yu, yl, crease, my, mt, mb, MW, arch, brow };
}
const TT = new Map(); const table1 = (rows, t) => { let f = TT.get(rows); if (!f) TT.set(rows, f = table(rows)); return f(t)[0]; };
// ---- colour of the skin at a point (sRGB 0-255)
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], band = (x, c, w) => ss(w, w * .35, abs(x - c));
export const skinPaint = (H, o = {}, hair) => (X, y, z) => {
  const x = abs(X), f = ss(20, 60, z), base = o.skin || [209, 160, 137]; let c = base; const n = fb3(X * .05 + 9, y * .05, z * .05, 3) - .5, fine = n3(X * .9, y * .9, z * .9) - .5; c = mul(c, 1 + .07 * n + .025 * fine);
  c = mix(c, [base[0] * .99, base[1] * .80, base[2] * .74], f * (.42 * G(hypot(x - 42, y + 26), 15) + .5 * G(hypot(x * .8, y + 34), 9.5) + .22 * G(hypot(x, y + 93), 12))); // blood under cheeks, nose, chin
  if (o.fem) c = mix(c, [246, 150, 142], f * o.fem * (.34 * G(hypot((x - 44) * .8, y + 25), 13) + .22 * G(hypot(x, y + 33), 7) + .16 * G(hypot(x, y + 94), 9)));
  c = mix(c, [base[0] * 1.02, base[1] * 1.02, base[2] * .97], f * .5 * G(hypot(x * .6, y - 48), 20)); // forehead a little yellow
  c = mix(c, [base[0] * .98, base[1] * .82, base[2] * .77], .5 * ss(12, 0, H.ear(x, y, z))); // ears
  c = mix(c, mul(base, .86), .7 * ss(-96, -112, y)); // under the chin
  if (o.beard) { const bz = max(band(y, -52.5, 7.5) * ss(31, 22, x) * ss(60, 75, z), ss(-80, -88, y) * ss(-112, -98, y) * ss(20, 60, z) * .8); c = mix(c, [base[0] * .74, base[1] * .74, base[2] * .78], o.beard * bz * (.6 + .4 * n3(X * 2.3, y * 2.3, z * 2.3))); }
  if (z > 50 && x < 60 && abs(y) < 40) {
    const u = H.U(x), uc = clamp(u, -1, 1), up = H.yu(uc), dn = H.yl(uc), cr = H.crease(u);
    c = mix(c, [base[0] * .88, base[1] * .75, base[2] * .69], (o.fem ? .16 : .5) * ss(1.5, .8, abs(u)) * (.75 * ss(cr + 8, cr, y) * ss(up - 1, up + 1, y) + .8 * band(y, dn - 4, 5.5))); // darker lids
    c = mix(c, [base[0] * .62, base[1] * .44, base[2] * .38], (o.fem ? .42 : .55) * band(y, cr, .9) * ss(1.2, .85, abs(u - .05)));
    if (o.fem) { c = mix(c, [206, 128, 118], .34 * ss(-.7, .9, u) * ss(1.35, 1.0, u) * ss(cr + 5, cr - 1, y) * ss(up - .5, up + .6, y)); c = mix(c, [250, 214, 200], .35 * band(y, dn - 3.2, 2.2) * ss(.95, .5, abs(u))); const wx = u - 1, wy = y - H.yu(.96) - 7.5 * (u - .96); c = mix(c, [40, 26, 24], .9 * ss(-.06, .02, wx) * ss(.24, .10, wx) * ss(1.1 - 3.4 * max(0, wx), .3 - 1.2 * max(0, wx), abs(wy))); }
    c = mix(c, [44, 28, 24], (o.rim ? .8 * ss(1.02, .80, u) : .9) * ss(1.09, .99, abs(u)) * ss(-1.3, -.4, y - up) * ss(1.15 + (o.lash || 0), .5, y - up)); // upper lash line
    c = mix(c, [150, 92, 80], .75 * (o.rim ?? 1) * ss(1.05, .95, abs(u)) * ss(.6, .1, y - dn) * ss(-.9, -.35, y - dn)); c = mix(c, [88, 58, 50], .3 * (o.rim ?? 1) * ss(1.03, .9, abs(u)) * ss(-.35, -.7, y - dn) * ss(-1.7, -1, y - dn));
    if (u < -.86 && u > -1.12 && y < up + .6 && y > dn - .6) c = mix(c, [214, 128, 118], .8);
    const t = (x - 14.5) / 40; if (t > -.12 && t < 1.06) { const [, by, bh] = H.brow(clamp(t, 0, 1)), v = (y - by) / bh; if (o.fem) { const st = n3(X * 1.1 + y * 2.6, y * 1.1 - X * .5, 3); c = mix(c, o.browCol, (o.browA ?? 1) * ss(1.05, .45, abs(v + .12)) * ss(-.06, .30, t) * ss(1.03, .90, t) * (.62 + .5 * st)); } else c = mix(c, o.browCol || [52, 38, 33], .6 * (o.browA ?? 1) * ss(1.25, .2, abs(v)) * ss(-.08, .2, t) * ss(1.04, .82, t)); } // soft shade under the brow hairs
  }
  if (z > 60 && x < H.MW + 3 && y < -48 && y > -90) { const m = H.my(x), t = H.mt(x), b = H.mb(x), up = ss(t + .55, t - .75, y) * ss(m - .2, m + .3, y), lo = ss(b - .7, b + .9, y) * ss(m + .2, m - .3, y), e = ss(H.MW + 1.5, H.MW - 1.5, x), k = max(up, lo) * e, L = o.lip || [190, 110, 103]; let l = mul(L, (up > lo ? .90 : 1.04) * (1 + .10 * (n3(X * 1.9, y * .22, 5) - .5))); l = mix(l, mul(L, 1.16), .5 * lo * G(hypot(x * .55, y - m + 5.2), 2.6)); if (o.fem) { const inr = G(y - m, 3.6); l = mix(mix(l, base, .16), mul(L, .92), inr); l = mix(l, [255, 222, 214], .20 * lo * G(hypot((x - 3) * .4, y - m + 5.4), 1.5)); } c = mix(c, l, (o.fem ? .88 : .82) * k); c = mix(c, [96, 42, 40], .8 * G(y - m, .75) * ss(H.MW + .5, H.MW - 6, x)); }
  { const q = hypot(x - 7.8 * (o.fem ? H.c.noseW / .84 : 1), (y + 43.6 - H.c.noseY) * 1.25) * (o.fem ? 1.25 : 1); c = mix(c, [92, 50, 40], (o.fem ? .6 : .8) * ss(4.2, 2.4, q) * ss(88, 95, z)); }
  if (hair) { const k = hair.cover(X, y, z); if (k > 0) c = mix(c, o.hairCol || [34, 28, 27], k * .97); }
  if (o.age) c = mul(c, 1 - .16 * o.age * f * (band(y, 46 + 1.2 * sin(x * .07), 1.1) + band(y, 57, 1)) * ss(46, 22, x));
  return c;
};
