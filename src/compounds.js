// Schools, hospitals and offices of central Ninh Kiều, set where they really stand: long wings round a yard, boundary wall, gate with the name, old trees.
import { BLOCKS, GATES, TAGS, OPEN, FOUNTS, NAMES, quad, at0 } from './blockdata.js';
import { YARDS } from './yards.js';
import { sd, oval } from './sites.js';
import { segDist, hash, Rng } from './util.js';
import { M } from './models.js';
import { L } from './layers.js';
import { MB, Frame, F, G } from './mesh.js';
import { hip, gable } from './house.js';
import { houseAt } from './tilegen.js';
import { triangulate } from './poly.js';
const bbox = (p, g = 0) => {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (let i = 0; i < p.length; i += 2) {
    a = Math.min(a, p[i]);
    c = Math.max(c, p[i]);
    b = Math.min(b, p[i + 1]);
    d = Math.max(d, p[i + 1]);
  }
  return [a - g, b - g, c + g, d + g];
};
const MET = .3667;
// wings as world rectangles; ends that meet another wing reach into the corner so the block closes
function wings(b) {
  const W = b.l.map(l => {
    const [x0, z0] = at0(b.f, l[0], l[1]), [x1, z1] = at0(b.f, l[2], l[3]);
    return { x0, z0, x1, z1, w: l[4], fl: l[5] };
  });
  for (const a of W) {
    const L0 = Math.hypot(a.x1 - a.x0, a.z1 - a.z0), ux = (a.x1 - a.x0) / L0, uz = (a.z1 - a.z0) / L0;
    for (const e of [0, 1]) {
      const x = e ? a.x1 : a.x0, z = e ? a.z1 : a.z0;
      let g = 0;
      for (const o of W)
        if (o !== a && Math.min(Math.hypot(o.x0 - x, o.z0 - z), Math.hypot(o.x1 - x, o.z1 - z)) < 1.2) g = o.w / 2 - .07;
      if (e) {
        a.X1 = x + ux * g;
        a.Z1 = z + uz * g;
      } else {
        a.X0 = x - ux * g;
        a.Z0 = z - uz * g;
      }
    }
    a.ux = ux;
    a.uz = uz;
    a.L = Math.hypot(a.X1 - a.X0, a.Z1 - a.Z0);
    a.x = (a.X0 + a.X1) / 2;
    a.z = (a.Z0 + a.Z1) / 2;
    const h = a.w / 2;
    a.p = [a.X0 - uz * h, a.Z0 + ux * h, a.X1 - uz * h, a.Z1 + ux * h, a.X1 + uz * h, a.Z1 - ux * h, a.X0 + uz * h, a.Z0 - ux * h];
  }
  return W;
}
const all = () => BLOCKS.map(b => {
  const W = wings(b);
  let x = 0, z = 0, n = 0;
  for (const w of W) {
    x += w.x * w.L;
    z += w.z * w.L;
    n += w.L;
  }
  if (!n) {
    const q = bbox(YARDS[b.id]);
    x = (q[0] + q[2]) / 2;
    z = (q[1] + q[3]) / 2;
    n = 1;
  }
  return {
    ...b,
    W,
    x: x / n,
    z: z / n,
    hp: b.hall && oval(...at0(b.f, b.hall[0], b.hall[1]), 1, 0, (b.hall[2] - b.hall[3]) * MET, b.hall[3] * MET, 10)
  };
});
// distance to the nearest kerb line
const road = (city, x, z) => {
  let m = 60, r = null;
  const t = city.tileOf(x, z);
  for (const e of city.tE[t] || []) {
    if (e.cls > 7) continue;
    for (let k = 1; k < e.n; k++) {
      const d = segDist(x, z, e.x[k - 1], e.z[k - 1], e.x[k], e.z[k]) - e.hw;
      if (d < m) {
        m = d;
        r = [e, k];
      }
    }
  }
  return [m, r];
};
export function compounds(city) {
  // the piece from the roundabout to the bridge is Nguyễn Trãi on the ground
  {
    const nt = city.names.indexOf('Nguyễn Trãi');
    if (nt >= 0)
      for (const e of city.E)
        if (city.names[e.name] === 'Hòa Bình' && e.z[0] < -305 && e.z[e.n - 1] < -305 && e.x[0] > -110) e.name = nt;
  }
  const A = city.cmp = all(), skip = city.skip, sg = city.skipG;
  for (const b of A)
    for (const p of [...b.W.map(w => w.p), ...(b.hp ? [b.hp] : [])]) {
      const bb = bbox(p, 14);
      for (let i = 0; i < city.nb; i++) {
        const x = city.bx[i], z = city.bz[i];
        if (x < bb[0] || x > bb[2] || z < bb[1] || z > bb[3]) continue;
        const c = Math.cos(city.ba[i]), q = Math.sin(city.ba[i]), w = city.bw[i] / 2 - .5, d = city.bd[i] / 2 - .5;
        let hit = sd(x, z, p) < .4;
        for (const [u, v] of [[w, d], [-w, d], [w, -d], [-w, -d], [0, d], [0, -d]])
          hit ||= sd(x + u * c + v * q, z - u * q + v * c, p) < .3;
        if (hit) skip.add(i);
      }
      (city.blocks ||= []).push({ p, bb: bbox(p, 1) });
      city.special.push({ bb: bbox(p, 1), bare: true, fn: (x, z) => sd(x, z, p) < 1 });
    }
  // grounds: no houses inside, schoolyards of concrete, lawns for hospitals and offices, only the trees planted here
  const land = (p, ty, m) => {
    const h = city.h, bb = bbox(p);
    for (let z = bb[1]; z < bb[3]; z += h.LC / 2)
      for (let x = bb[0]; x < bb[2]; x += h.LC / 2)
        if (sd(x, z, p) < m) {
          const i = Math.floor((x - h.X0) / h.LC), j = Math.floor((z - h.Z0) / h.LC);
          if (i >= 0 && j >= 0 && i < h.LW && j < h.LH && city.land[j * h.LW + i] !== 4) city.land[j * h.LW + i] = ty;
        }
  };
  const inside = (i, p, g) => {
    const x = city.bx[i],
      z = city.bz[i],
      c = Math.cos(city.ba[i]),
      q = Math.sin(city.ba[i]),
      w = city.bw[i] * .3,
      d = city.bd[i] * .3;
    return [[0, 0], [w, d], [-w, d], [w, -d], [-w, -d]].filter(([u, v]) => sd(x + u * c + v * q, z - u * q + v * c, p) < g).length > 2;
  };
  for (const [ty, p] of OPEN) {
    const bb = bbox(p, 4);
    for (let i = 0; i < city.nb; i++)
      if (city.bx[i] > bb[0] && city.bx[i] < bb[2] && city.bz[i] > bb[1] && city.bz[i] < bb[3] && inside(i, p, 0)) skip.add(i);
    land(p, ty === 9 ? 5 : ty, -1);
    if (ty !== 2)
      city.special.push({ bb: bbox(p), bare: true, fn: (x, z) => sd(x, z, p) < -.5 });
  }
  for (const [x, z, r] of FOUNTS) {
    const p = oval(x, z, 1, 0, 0, r, 10);
    city.special.push({ bb: bbox(p), bare: true, fn: (a, b) => (a - x) ** 2 + (b - z) ** 2 < r * r });
    city.blocks.push({ p: oval(x, z, 1, 0, 0, 3, 8), bb: [x - 4, z - 4, x + 4, z + 4] });
  }
  {
    const h = city.h;
    for (const id in YARDS) {
      const p = YARDS[id], b = A.find(o => o.id === id), bb = bbox(p, 12), ty = b?.k === 'school' || id === 'qy' ? 5 : 2;
      for (let i = 0; i < city.nb; i++) {
        const x = city.bx[i], z = city.bz[i];
        if (x < bb[0] || x > bb[2] || z < bb[1] || z > bb[3]) continue;
        if (sd(x, z, p) < (id === 'tu' || id === 'ubnd' ? -1 : -5)) skip.add(i);
      }
      for (let z = bb[1]; z < bb[3]; z += h.LC / 2)
        for (let x = bb[0]; x < bb[2]; x += h.LC / 2)
          if (sd(x, z, p) < -h.LC * .4) {
            const i = Math.floor((x - h.X0) / h.LC), j = Math.floor((z - h.Z0) / h.LC);
            if (i >= 0 && j >= 0 && i < h.LW && j < h.LH && city.land[j * h.LW + i] !== 4) city.land[j * h.LW + i] = ty;
          }
      city.special.push({ bb: bbox(p), bare: true, fn: (x, z) => sd(x, z, p) < -1 });
    }
  }
  const P = A.flatMap(b => [...b.W.map(w => w.p), ...(b.hp ? [b.hp] : [])]).map(p => ({ p, bb: bbox(p) }));
  for (const g of city.G) {
    if (sg.has(g.i) || g.k[0] >> 4) continue;
    const q = bbox(g.p), near = P.filter(o => o.bb[0] < q[2] && o.bb[2] > q[0] && o.bb[1] < q[3] && o.bb[3] > q[1]);
    if (!near.length) continue;
    let n = 0, h = 0;
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        const x = q[0] + (q[2] - q[0]) * (i + .5) / 12, z = q[1] + (q[3] - q[1]) * (j + .5) / 12;
        if (sd(x, z, g.p) > 0) continue;
        n++;
        if (near.some(o => sd(x, z, o.p) < .3)) h++;
      }
    if (n && h / n > .3) sg.add(g.i);
  }
  // trees of the yards: rows of shade trees with room to walk, none on the way in from the gate
  city.walls = {};
  const out = city.plant ||= new Map(),
    put = (id, x, z, rot = 0, sc = 1) => {
      const t = city.tileOf(x, z);
      if (!out.has(t)) out.set(t, []);
      out.get(t).push([id, x, .02, z, rot, sc, 0xffffff, hash(Math.round(x * 10), Math.round(z * 10)) * 253 | 0]);
    };
  for (const id in YARDS) {
    const p = YARDS[id], g = GATES[id], bb = bbox(p);
    if (!g) continue;
    const fz = FOUNTS.map(f => ({ bb: [f[0] - f[2], f[1] - f[2], f[0] + f[2], f[1] + f[2]] })),
      cx = A.find(b => b.id === id)?.x ?? (bb[0] + bb[2]) / 2,
      cz = A.find(b => b.id === id)?.z ?? (bb[1] + bb[3]) / 2,
      big = id === 'tu' || id === 'ubnd' ? .74 : id === 'qy' || id === 'bvdk' ? .4 : .5;
    for (let x = bb[0] + 4, i = 0; x < bb[2]; x += 9.5, i++)
      for (let z = bb[1] + 4, j = 0; z < bb[3]; z += 9.5, j++) {
        const h = hash(i, j, id.length + 3), X = x + h * 3, Z = z + hash(j, i, 8) * 3;
        if (h > big || sd(X, Z, p) > -3.5 || segDist(X, Z, g[0], g[1], cx, cz) < 5 || fz.some(o => X > o.bb[0] - 2 && X < o.bb[2] + 2 && Z > o.bb[1] - 2 && Z < o.bb[3] + 2) || P.some(o => X > o.bb[0] - 5 && X < o.bb[2] + 5 && Z > o.bb[1] - 5 && Z < o.bb[3] + 5 && sd(X, Z, o.p) < 3.2) || houseAt(city, X, Z, 3) !== -1 || road(city, X, Z)[0] < 3.5) continue;
        put([M.PHUONG, M.SAO, M.BANG, M.ME, M.SAO][h * 97 % 5 | 0], X, Z, h * 6, .8 + hash(i, j, 5) * .35);
        if (hash(i, j, 9) < .22) put(M.BENCH, X + 1.6, Z, h * 6);
      }
  }
  OPEN.forEach(([ty, p], n) => {
    if (ty === 9) return;
    const bb = bbox(p), k = ty === 2 ? .62 : ty === 5 ? .24 : .14;
    for (let x = bb[0] + 3, i = 0; x < bb[2]; x += 8.5, i++)
      for (let z = bb[1] + 3, j = 0; z < bb[3]; z += 8.5, j++) {
        const h = hash(i, j, n + 40), X = x + h * 3, Z = z + hash(j, i, n) * 3;
        if (h > k || sd(X, Z, p) > -1.5 || P.some(o => sd(X, Z, o.p) < 3) || houseAt(city, X, Z, 3) !== -1 || road(city, X, Z)[0] < 3.5) continue;
        put([M.PHUONG, M.SAO, M.BANG, M.ME, M.SAO][h * 97 % 5 | 0], X, Z, h * 6, .8 + hash(i, j, 5) * .35);
      }
  });
  for (const [x, z, r] of FOUNTS)
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * 6.283;
      if (i % 5)
        put(i % 5 === 2 ? M.BALL : M.FLOWERBED, x + Math.cos(a) * (r - 3.4), z + Math.sin(a) * (r - 3.4), a, 1.1);
    }
}
let K;
const C = (a, k) => a.map(v => Math.min(255, v * k | 0));
const text = (H, name, u, y, w, v, col, g = 120) => {
  const i = NAMES.indexOf(name), m = H.m, r = i & 3, c = .998 - r * .25;
  if (i < 0) return;
  m.g = G.CUT;
  m.sd = 0;
  m.mat(L.NM0 + (i >> 2), col, F.SIGN, g);
  H.front(u - w / 2, u + w / 2, y, y + w / 4, v, .002, c - .246, .998, c);
  m.g = G.SOLID;
};
const board = (H, name, u, y, w, v, bg, fg) => {
  const m = H.m, h = w / 4 + .16;
  m.g = G.SOLID;
  m.mat(L.WHITE, bg, F.SHINY);
  H.box(u - w / 2 - .14, u + w / 2 + .14, y - .08, y + h - .08, v - .16, v, 'fblrtu');
  text(H, name, u, y, w, v + .025, fg);
};
const LOOK = {
  school: { wall: [[246, 218, 140], [250, 236, 196], [244, 224, 164]], trim: [252, 248, 236], base: [168, 92, 70] },
  old: { wall: [[240, 208, 128]], trim: [250, 244, 226], base: [150, 96, 70] },
  hospital: { wall: [[240, 242, 240]], trim: [120, 176, 196], base: [170, 180, 184] },
  civic: { wall: [[248, 236, 200]], trim: [255, 253, 246], base: [186, 176, 160] },
  office: { wall: [[232, 234, 234], [214, 222, 228], [240, 232, 214]], trim: [250, 250, 248], base: [128, 132, 136] },
  hotel: { wall: [[242, 238, 228], [250, 246, 238], [226, 220, 208]], trim: [255, 255, 252], base: [120, 106, 94] },
  mall: { wall: [[236, 238, 240]], trim: [210, 60, 50], base: [90, 96, 102] }
};
// one long side of a wing: windows floor by floor, or an open gallery with columns and parapet for schools
function side(H, l, fl, fh, k, S, col, gal) {
  const m = H.m, u = l / 2, n = Math.max(1, Math.round(l / (k === 'hotel' ? 3.2 : 3.7))), s = l / n, top = fl * fh;
  if (gal) {
    const d = -2.2;
    m.mat(L.SCHOOL, col, F.LIT);
    for (let f = 0; f < fl; f++) H.front(-u, u, f * fh, (f + 1) * fh, d, 0, 0, n, 1, 150, 235);
    m.mat(L.CERAMIC, [214, 170, 140], F.WET);
    for (let f = 0; f < fl; f++) H.top(-u, u, f * fh + (f ? 0 : .16), d, 0, 0, 0, l, 2, 210);
    m.mat(L.PLASTER, S.trim);
    for (let f = 1; f <= fl; f++) {
      H.box(-u, u, f * fh - .42, f * fh, -.12, .16, 'ftu', .3);
      m.mat(L.PLASTER, [236, 232, 220]);
      H.under(-u, u, f * fh - .04, d, -.1, 150);
      m.mat(L.PLASTER, S.trim);
    }
    for (let f = 1; f < fl; f++) {
      m.mat(L.PLASTER, col);
      H.box(-u, u, f * fh, f * fh + .92, -.14, .04, 'fb', .33, 215, 255);
      m.mat(L.PLASTER, S.trim);
      H.box(-u, u, f * fh + .92, f * fh + 1.02, -.2, .1, 'ftb', .3);
    }
    m.mat(L.PLASTER, S.trim);
    for (let i = 0; i <= n; i++) {
      const c = Math.max(-u + .18, Math.min(u - .18, -u + i * s));
      H.box(c - .18, c + .18, 0, top, -.3, .06, 'fblr', .3, 200, 255);
    }
    m.mat(L.STONE, [190, 184, 174]);
    H.box(-u, u, 0, .16, 0, .5, 'ft', .5);
    return;
  }
  if (k === 'mall') {
    m.mat(L.GLASSDOOR, [230, 236, 240], F.LIT);
    H.front(-u, u, 0, fh, 0, 0, 0, n, 1, 190, 255);
    m.mat(L.METAL, col);
    H.front(-u, u, fh, top, 0, 0, 0, l / 4, (fl - 1) * fh / 4, 220, 255);
    m.mat(L.WHITE, S.trim, F.SHINY);
    H.box(-u, u, fh - .3, fh + .5, 0, .35, 'ftu', .3);
    return;
  }
  if (k === 'office' && fl > 4 || k === 'glass') {
    m.mat(L.OFFICE, [236, 242, 246], F.LIT | F.SHINY);
    H.front(-u, u, 0, top, 0, 0, 0, n / 2 | 0 || 1, fl, 205, 255);
    m.mat(L.PLASTER, col);
    for (const c of [-u + .6, u - .6]) H.box(c - .6, c + .6, 0, top, -.1, .25, 'flr', .3);
    return;
  }
  m.mat(L.PLASTER, col);
  H.front(-u, u, 0, top, 0, 0, 0, l / 3, top / 3, 195, 255);
  m.mat(L.PLASTER, S.base);
  H.box(-u, u, 0, .55, 0, .07, 'ft', .3);
  const wd = k === 'hospital' ? s * .82 : Math.min(1.9, s * .56),
    ly = k === 'hotel' ? L.HOTEL : k === 'old' ? L.WINA : k === 'hospital' ? L.WINB : L.WINC;
  for (let f = 0; f < fl; f++) {
    for (let i = 0; i < n; i++) {
      const c = -u + (i + .5) * s, y = f * fh + .95, h = fh * .5;
      if (k === 'hotel' && f) {
        m.mat(L.DOORB, [214, 220, 222], F.LIT);
        H.front(c - 1, c + 1, f * fh + .1, f * fh + 2.5, .04, 0, 0, 1, 1);
        m.mat(L.WHITE, [236, 240, 242]);
        H.box(c - 1.3, c + 1.3, f * fh - .1, f * fh + .06, 0, .9, 'ftulr', .3);
        m.g = G.CUT;
        m.mat(L.RAILC, [120, 124, 130]);
        H.front(c - 1.3, c + 1.3, f * fh + .06, f * fh + 1.05, .88, 0, 0, 2, 1);
        m.g = G.SOLID;
      } else {
        m.mat(L.WINC === ly || ly === L.HOTEL ? L.WINC : ly, [228, 234, 234], F.LIT);
        H.front(c - wd / 2, c + wd / 2, y, y + h, .04, 0, 0, Math.max(1, Math.round(wd / 1.8)), 1);
        m.mat(L.PLASTER, S.trim);
        H.box(c - wd / 2 - .12, c + wd / 2 + .12, y + h, y + h + .12, 0, .42, 'ftulr', .3);
        H.box(c - wd / 2 - .08, c + wd / 2 + .08, y - .1, y, 0, .16, 'ftu', .3);
      }
    }
    m.mat(L.PLASTER, S.trim);
    H.box(-u, u, (f + 1) * fh - .2, (f + 1) * fh + .04, 0, .14, 'ftu', .3);
  }
  if (k !== 'hospital') {
    m.mat(L.PLASTER, S.trim);
    for (let i = 0; i <= n; i += k === 'civic' ? 1 : 2) {
      const c = Math.max(-u + .2, Math.min(u - .2, -u + i * s));
      H.box(c - .2, c + .2, 0, top, 0, .2, 'flr', .3);
    }
  }
}
function entry(H, name, w, fh, S, k) { // porch in the middle of the front
  const m = H.m;
  m.mat(L.STONE, [206, 200, 190], F.WET);
  H.box(-w, w, 0, .3, 0, 4.4, 'flrt', .5);
  H.box(-w - .5, w + .5, 0, .15, 0, 4.9, 'flrt', .5);
  m.mat(L.GLASSDOOR, [226, 232, 232], F.LIT);
  H.front(-w * .62, w * .62, .3, fh - .5, .09, 0, 0, 2, 1);
  m.mat(L.PLASTER, S.trim);
  for (const s of [-1, 1])
    for (const q of [.94, .34])
      m.cyl(H.X(s * w * q, 3.7), .3, H.Z(s * w * q, 3.7), .24, fh, .22, 10, false);
  H.box(-w - .2, w + .2, fh, fh + .7, 0, 4.3, 'flrtu', .3);
  if (name)
    board(H, name, 0, fh + .8, Math.min(9, w * 1.7), 4.25, k === 'hospital' ? [236, 244, 248] : [178, 30, 32], k === 'hospital' ? [20, 92, 168] : [255, 226, 120]);
  K.lamp(H.X(0, 2.5), fh - .4, H.Z(0, 2.5), 9);
  K.solid(H, -w, -w + .4, 3.4, 4.0);
  K.solid(H, w - .4, w, 3.4, 4.0);
}
const flagpole = (H, u, v) => {
  const m = H.m;
  m.mat(L.STONE, [206, 200, 190]);
  H.box(u - 1.2, u + 1.2, 0, .3, v - 1.2, v + 1.2, 'fblrt');
  m.mat(L.METAL, [214, 218, 220]);
  m.cyl(H.X(u, v), .3, H.Z(u, v), .05, 9, .035, 6, false);
  m.mat(L.WHITE, [214, 26, 34]);
  m.g = G.DETAIL;
  for (const k of [0, 1]) {
    const a = [u + .05, 7.5, v], b = [u + 1.8, 7.35, v + .3], c = [u + 1.85, 8.55, v + .1], d = [u + .05, 8.8, v];
    k ? H.q(b, a, d, c, 0, 0, 1, 1) : H.q(a, b, c, d, 0, 0, 1, 1);
  }
  m.g = G.SOLID;
};
function block(city, b) {
  const m = new MB(b.x, b.z, 120, 30000),
    R = new Rng(b.id.charCodeAt(0) * 977 + b.id.length * 31 + b.W.length),
    S = LOOK[b.k],
    col = S.wall[b.wall ?? R.i(S.wall.length)] || S.wall[0],
    fh = b.k === 'mall' ? 4.6 : b.k === 'old' ? 4.4 : 3.6,
    gt = GATES[b.id],
    ring = b.W.length > 2 && b.k === 'school';
  let best = null;
  m.g = G.SOLID;
  m.sd = R.i(255);
  for (const w of b.W) {
    const h = w.w / 2, l = w.L, top = w.fl * fh; // front looks at the gate or street, galleries look into the yard
    let nx = -w.uz, nz = w.ux;
    const T = b.k === 'school' ? ring ? [b.x, b.z] : gt || [b.x, b.z] : gt;
    let sg = 1;
    if (T) sg = (T[0] - w.x) * nx + (T[1] - w.z) * nz >= 0 ? 1 : -1;
    else {
      const a = road(city, w.x + nx * h, w.z + nz * h)[0], c = road(city, w.x - nx * h, w.z - nz * h)[0];
      sg = a <= c ? 1 : -1;
    }
    nx *= sg;
    nz *= sg;
    const H = new Frame(m, w.x + nx * h, w.z + nz * h, nx, nz),
      B = H.sub(0, -w.w, 0, -1),
      E = new Frame(m, H.X(l / 2, -h), H.Z(l / 2, -h), H.rx, H.rz),
      D = new Frame(m, H.X(-l / 2, -h), H.Z(-l / 2, -h), -H.rx, -H.rz);
    side(H, l, w.fl, fh, b.k, S, col, b.k === 'school');
    side(B, l, w.fl, fh, b.k, S, col);
    for (const e of [E, D]) side(e, w.w, w.fl, fh, b.k === 'school' ? 'civic' : b.k, S, col);
    if (b.r === 'flat') {
      m.mat(L.CEMENT, b.rc || [186, 186, 180]);
      H.top(-l / 2, l / 2, top + .02, -w.w, 0, 0, 0, l / 4, w.w / 4);
      m.mat(L.PLASTER, S.trim);
      for (const [e, q] of [[H, l], [B, l], [E, w.w], [D, w.w]])
        H.m === m && e.box(-q / 2, q / 2, top, top + 1, -.25, .12, 'fbtu', .3);
      m.mat(L.METAL, [198, 202, 204]);
      for (let i = 0; i < Math.min(8, l / 7); i++) {
        const u = (hash(i, w.fl, 1) - .5) * (l - 5), v = -2 - hash(i, w.fl, 2) * (w.w - 4);
        H.box(u - 1, u + 1, top, top + 1.5, v - .8, v + .8, 'fblrt', .5);
      }
      if (w.fl > 4) {
        m.mat(L.PLASTER, col);
        H.box(-3, 3, top, top + 3, -h - 2.5, -h + 2.5, 'fblrt', .3);
      }
      if (b.id === 'dl') {
        m.mat(L.WHITE, [32, 48, 86], F.SHINY);
        for (let i = 0; i < 6; i++)
          H.q([-l / 2 + 2, top + .5, -2 - i * 2.8], [l / 2 - 2, top + .5, -2 - i * 2.8], [l / 2 - 2, top + 1.2, -4.2 - i * 2.8], [-l / 2 + 2, top + 1.2, -4.2 - i * 2.8], 0, 0, 12, 1);
      }
    }
    else {
      const c = b.r === 'tile' ? b.c || [186, 110, 78] : b.r === 'red' ? [158, 74, 66] : [116, 164, 152];
      m.mat(L.PLASTER, S.trim);
      for (const [e, q] of [[H, l], [B, l], [E, w.w], [D, w.w]])
        e.box(-q / 2 - .1, q / 2 + .1, top - .1, top + .28, -.2, .35, 'ftu', .3);
      hip(H, -l / 2, l / 2, top + .26, -w.w, 0, Math.min(3.6, w.w * (b.r === 'tile' ? .3 : .2)), b.r === 'tile' ? L.TILE : L.TIN, c, .75);
      m.g = G.SOLID;
    }
    const q = gt ? Math.hypot(H.x - gt[0], H.z - gt[1]) : 0;
    if (!best || q < best.q - (w.fl > best.w.fl ? 20 : 0)) best = { H, w, q };
  }
  if (b.hall) {
    const [cx, cz] = at0(b.f, b.hall[0], b.hall[1]), rx = b.hall[2] * MET, rz = b.hall[3] * MET, n = 28;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.2832,
        c = (i + 1) / n * 6.2832,
        p = [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz],
        q = [cx + Math.cos(c) * rx, cz + Math.sin(c) * rz];
      m.mat(L.OFFICE, [230, 240, 246], F.LIT | F.SHINY);
      m.quad(q[0], 0, q[1], p[0], 0, p[1], p[0], 6.4, p[1], q[0], 6.4, q[1], i, 0, i + 1, 2);
      m.mat(L.WHITE, [246, 248, 248]);
      m.quad(q[0], 6.4, q[1], p[0], 6.4, p[1], p[0], 7.4, p[1], q[0], 7.4, q[1], 0, 0, 1, 1);
      m.quad(q[0], 7.4, q[1], p[0], 7.4, p[1], cx, 8.6, cz, cx, 8.6, cz, 0, 0, 1, 1);
    }
  }
  if (b.id === 'toa-an-cu') {
    // Put the porch on the short western end, inside the island courtyard.
    // A normal long-side porch would project into Phan Chu Trinh.
    const w = b.W[0], H = new Frame(m, ...at0(b.f, 850, 352), w.ux, w.uz);
    entry(H, b.name, 3.3, fh, S, b.k);
  }
  else if (best && b.name && !(b.k === 'school')) entry(best.H, b.name, Math.min(6, best.w.L * .22), fh, S, b.k);
  else if (best && b.name) {
    const o = best.H;
    board(o, b.name, 0, best.w.fl * fh - .1, Math.min(10, best.w.L * .4), .55, [24, 92, 158], [255, 255, 255]);
    flagpole(o, 0, 9);
  }
  if (gt && YARDS[b.id]) fence(city, m, b, S);
  return K.fin(m, 'k-' + b.id, 1100);
}
// boundary wall along the real outline, open at the gate and wherever houses or streets already close it
function fence(city, m, b, S) {
  const p = YARDS[b.id],
    n = p.length,
    gt = GATES[b.id],
    cx = (() => {
      const q = bbox(p);
      return [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2];
    })();
  let gd = 1e9, ge = 0;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n, d = segDist(gt[0], gt[1], p[i], p[i + 1], p[j], p[j + 1]);
    if (d < gd) {
      gd = d;
      ge = i;
    }
  }
  const wall = b.k === 'hospital' ? [226, 232, 230] : b.k === 'civic' ? [246, 232, 190] : [248, 224, 156],
    iron = b.k === 'school' ? [36, 104, 78] : b.k === 'civic' ? [70, 78, 76] : [120, 138, 150];
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n;
    let ax = p[i], az = p[i + 1], bx = p[j], bz = p[j + 1];
    const l = Math.hypot(bx - ax, bz - az);
    if (l < 2.5) continue;
    const ux = (bx - ax) / l, uz = (bz - az) / l;
    let nx = uz, nz = -ux;
    if (sd((ax + bx) / 2 + nx * .5, (az + bz) / 2 + nz * .5, p) < 0) {
      nx = -nx;
      nz = -nz;
    } // step back from the carriageway
    let push = 0;
    for (let t = 1; t < l; t += 4) {
      const d = road(city, ax + ux * t, az + uz * t)[0];
      if (d < 2.6) push = Math.max(push, 2.6 - d);
    }
    push = Math.min(push, 6.5);
    const H = new Frame(m, (ax + bx) / 2 - nx * push, (az + bz) / 2 - nz * push, nx, nz),
      sgn = H.rx * ux + H.rz * uz > 0 ? 1 : -1,
      near = d => {
        const x = H.X(d, 0), z = H.Z(d, 0);
        return road(city, x, z)[0];
      },
      street = near(0) < 26;
    let g = null;
    if (i === ge) {
      g = Math.max(-l / 2 + 4.6, Math.min(l / 2 - 4.6, (gt[0] - H.x) * H.rx + (gt[1] - H.z) * H.rz));
    }
    const s = l / Math.max(1, Math.round(l / 3)), cnt = Math.round(l / s);
    for (let k = 0; k < cnt; k++) {
      const u0 = -l / 2 + k * s, u1 = u0 + s, u = (u0 + u1) / 2, x = H.X(u, 0), z = H.Z(u, 0);
      if (g != null && u1 > g - 3.9 && u0 < g + 3.9) continue;
      if (near(u) < .9 || houseAt(city, x, z, .6) !== -1 || b.W.some(w => sd(x, z, w.p) < 1.4)) continue;
      if (!street) {
        m.mat(L.CEMENT, [206, 200, 186]);
        H.box(u0, u1, 0, 2.1, -.1, .1, 'fbt', .4);
        K.solid(H, u0, u1, -.1, .1);
        continue;
      }
      m.mat(L.PLASTER, wall);
      H.box(u0, u1, 0, .72, -.13, .13, 'fbt', .33, 190, 250);
      H.box(u0 - .2, u0 + .2, 0, 2.25, -.2, .2, 'fblr', .33, 190, 255);
      m.mat(L.PLASTER, S.trim);
      H.box(u0 - .28, u0 + .28, 2.25, 2.4, -.28, .28, 'fblrtu', .3);
      m.g = G.CUT;
      m.mat(L.RAILC, iron);
      H.front(u0 + .2, u1 - .2, .72, 2, 0, 0, 0, 2, 1);
      H.back(u0 + .2, u1 - .2, .72, 2, 0, 0, 0, 2, 1);
      m.g = G.SOLID;
      K.solid(H, u0, u1, -.13, .13);
    }
    if (g != null) {
      m.mat(L.PLASTER, wall);
      for (const q of [-3.6, 3.6]) {
        m.mat(L.PLASTER, wall);
        H.box(g + q - .42, g + q + .42, 0, 4.1, -.42, .42, 'fblr', .33, 190, 255);
        m.mat(L.STONE, [150, 84, 66]);
        H.box(g + q - .46, g + q + .46, 0, .9, -.46, .46, 'fblrt', .4);
        K.solid(H, g + q - .42, g + q + .42, -.42, .42);
      }
      m.mat(L.PLASTER, S.trim);
      H.box(g - 4.4, g + 4.4, 4.1, 4.5, -.7, .7, 'fblrtu', .3);
      board(H, b.name, g, 4.62, 7.4, .3, b.k === 'school' ? [22, 84, 156] : b.k === 'hospital' ? [240, 246, 248] : [176, 28, 30], b.k === 'hospital' ? [18, 88, 166] : b.k === 'school' ? [255, 255, 255] : [255, 224, 112]);
      m.g = G.CUT;
      m.mat(L.GATE, iron);
      for (const q of [-1, 1]) {
        const u = g + q * 3.15;
        H.left(u, .06, 2.3, -3.1, 0, 0, 0, 1, 1);
        H.right(u, .06, 2.3, -3.1, 0, 0, 0, 1, 1);
      }
      m.g = G.SOLID;
      for (const q of [-3.4, 3.4]) K.lamp(H.X(g + q, .8), 3.9, H.Z(g + q, .8), 9);
      (city.gates ||= {})[b.id] = [H.X(g, 3), H.Z(g, 3)];
    }
  }
}
// shopping centre on Hòa Bình: glazed street floor, pale panels with slim coloured fins, sun panels on the roof
export function senseCity(m, P, k) {
  K = k;
  const n = P.length,
    fl = 5,
    fh = 4.8,
    top = fl * fh,
    FC = [[238, 92, 120], [250, 170, 60], [96, 186, 214], [150, 200, 96]];
  let big = null;
  m.g = G.SOLID;
  m.sd = 9;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n, l = Math.hypot(P[j] - P[i], P[j + 1] - P[i + 1]);
    if (l < .4) continue;
    let nx = (P[j + 1] - P[i + 1]) / l, nz = -(P[j] - P[i]) / l;
    const X = (P[i] + P[j]) / 2, Z = (P[i + 1] + P[j + 1]) / 2;
    if (sd(X + nx * .3, Z + nz * .3, P) < 0) {
      nx = -nx;
      nz = -nz;
    }
    const H = new Frame(m, X, Z, nx, nz), u = l / 2, c = Math.max(1, Math.round(l / 4.2)), s = l / c;
    m.mat(L.GLASSDOOR, [226, 236, 240], F.LIT);
    H.front(-u, u, 0, fh, 0, 0, 0, c, 1, 190, 255);
    m.mat(L.WHITE, [246, 247, 248], F.SHINY);
    H.box(-u, u, fh - .5, fh + .35, 0, 1.6, 'ftu', .3);
    m.mat(L.WHITE, [240, 242, 244], F.SHINY);
    H.front(-u, u, fh + .35, top, 0, 0, 0, l / 5, (top - fh) / 5, 215, 255);
    m.mat(L.WHITE, [196, 202, 208]);
    for (let y = fh + 3.2; y < top - 1; y += 3.2) H.box(-u, u, y, y + .07, 0, .05, 'ftu', .3);
    for (let q = 0; q <= c; q += 2)
      H.box(-u + q * s - .04, -u + q * s + .04, fh, top, 0, .05, 'flr', .3);
    m.mat(L.WHITE, [214, 220, 226]);
    H.box(-u, u, top, top + 1.1, -.3, .2, 'fbtu', .3);
    for (let q = 0; q < c; q++) {
      const a = -u + q * s;
      if (q % 9 > 5) {
        m.mat(L.OFFICE, [232, 240, 246], F.LIT | F.SHINY);
        H.front(a, a + s, fh + 1, top - 1.2, .06, 0, 0, 1, 3);
      } else {
        m.mat(L.WHITE, FC[((q / 2 | 0) + i / 2) % 4], F.LIT);
        if (hash(q, i, 3) < .5)
          H.box(a + s * .5 - .16, a + s * .5 + .16, fh + 1 + hash(q, i) * 4, top - .6 - hash(q, i, 5) * 5, 0, .34, 'flrtu', .3);
      }
    }
    if (l > 24) {
      m.mat(L.WHITE, [196, 30, 80], F.SHINY);
      H.box(-9, 9, top - 6.4, top - 1.2, .05, .4, 'ftulr', .3);
      text(H, 'SENSE CITY', 0, top - 7.1, 16, .44, [255, 255, 255], 210);
      for (const q of [-u * .6, 0, u * .6]) k.lamp(H.X(q, 3), 4, H.Z(q, 3), 12);
    }
  }
  const T = (() => {
    const q = bbox(P);
    return q;
  })();
  m.mat(L.CEMENT, [190, 190, 186]);
  roofCap(m, P, top + .02);
  m.mat(L.WHITE, [34, 48, 82], F.SHINY);
  for (let x = T[0] + 4; x < T[2] - 6; x += 7)
    for (let z = T[1] + 4; z < T[3] - 5; z += 5)
      if ([[0, 0], [6, 0], [0, 4], [6, 4]].every(([a, b]) => sd(x + a, z + b, P) < -2.5))
        m.quad(x, top + .5, z + 4, x + 6, top + .5, z + 4, x + 6, top + 1.1, z, x, top + 1.1, z, 0, 0, 3, 2);
}
const roofCap = (m, p, y) => {
  const T = triangulate({ o: p, h: [] }), Q = T.P || T[0], I = T.T || T.I || T[1], ix = [];
  for (let i = 0; i < Q.length / 2; i++)
    ix.push(m.v(Q[i * 2], y, Q[i * 2 + 1], 0, 1, 0, Q[i * 2] * .25 % 64, Q[i * 2 + 1] * .25 % 64));
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i],
      b = I[i + 1],
      c = I[i + 2],
      s = (Q[b * 2] - Q[a * 2]) * (Q[c * 2 + 1] - Q[a * 2 + 1]) - (Q[b * 2 + 1] - Q[a * 2 + 1]) * (Q[c * 2] - Q[a * 2]);
    s < 0 ? m.tri(ix[a], ix[b], ix[c]) : m.tri(ix[a], ix[c], ix[b]);
  }
};
// ring gardens with a basin and a jet; tin hoardings round the empty plots
function grounds(city) {
  const O = [];
  let m;
  const disc = (x, z, r, y, ly, c, k = .3, fg = 0) => {
    m.mat(ly, c, fg);
    const o = m.v(x, y, z, 0, 1, 0, x * k % 64, z * k % 64);
    let q = -1;
    for (let i = 0; i <= 32; i++) {
      const a = i / 32 * 6.28319,
        X = x + Math.cos(a) * r,
        Z = z + Math.sin(a) * r,
        v = m.v(X, y, Z, 0, 1, 0, x * k % 64 + Math.cos(a) * r * k, z * k % 64 + Math.sin(a) * r * k);
      if (i) m.tri(o, v, q);
      q = v;
    }
  };
  for (const [x, z, r] of FOUNTS) {
    m = new MB(x, z, 900, 6000);
    m.g = G.SOLID;
    disc(x, z, r, .05, L.PLAZA, [226, 218, 204]);
    disc(x, z, r - 2.2, .09, L.GRASS, [255, 255, 255]);
    disc(x, z, 4.6, .13, L.PLAZA, [232, 224, 210]);
    m.mat(L.STONE, [222, 214, 200], F.WET);
    m.cyl(x, 0, z, 3, .7, 3, 24, false);
    disc(x, z, 2.98, .55, L.WHITE, [70, 140, 160], .3, F.SHINY);
    m.mat(L.STONE, [232, 226, 214]);
    m.cyl(x, 0, z, .5, 1.7, .35, 12, false);
    m.cyl(x, 1.7, z, .4, 2.1, 1.3, 16, true);
    m.mat(L.WHITE, [226, 240, 248], F.LIT);
    for (let i = 0; i < 10; i++) {
      const a = i * .628;
      m.tube([[x, 2.1, z], [x + Math.cos(a) * .7, 3.3, z + Math.sin(a) * .7], [x + Math.cos(a) * 1.7, 2.6, z + Math.sin(a) * 1.7], [x + Math.cos(a) * 2.3, .6, z + Math.sin(a) * 2.3]], .035, 3);
    }
    K.lamp(x, 2.6, z, 9);
    O.push(K.fin(m, 'k-fountain', 500));
  }
  for (const [ty, p] of OPEN) {
    if (ty !== 9) continue;
    m = new MB(p[0], p[1], 250, 8000);
    m.g = G.SOLID;
    for (let i = 0, n = p.length; i < n; i += 2) {
      const j = (i + 2) % n,
        l = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]),
        H = new Frame(m, (p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2, (p[j + 1] - p[i + 1]) / l, -(p[j] - p[i]) / l),
        c = Math.round(l / 3);
      for (let k = 0; k < c; k++) {
        const a = -l / 2 + k * l / c, b = a + l / c, x = H.X((a + b) / 2, 0), z = H.Z((a + b) / 2, 0);
        if (road(city, x, z)[0] < 2.4 || houseAt(city, x, z, .4) !== -1) continue;
        m.mat(L.TIN, k % 6 === 5 ? [230, 232, 234] : [70, 132, 190]);
        H.box(a, b, .05, 2.3, -.04, .04, 'fbt', .5);
        K.solid(H, a, b, -.06, .06);
      }
    }
    O.push(K.fin(m, 'k-lot', 600));
  }
  return O;
}
// names on buildings that were on the map already
function tags(city) {
  const O = [];
  for (const [name, x, z] of TAGS) {
    const m = new MB(x, z, 400, 3000);
    let b = null;
    for (const g of city.G) {
      if (city.skipG.has(g.i)) continue;
      const d = Math.max(0, sd(x, z, g.p));
      if (d < 26 && (!b || d < b.d)) b = { d, g };
    }
    if (!b) continue;
    const p = b.g.p, n = p.length;
    let e = null;
    for (let i = 0; i < n; i += 2) {
      const j = (i + 2) % n, l = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]);
      if (l < 6.5) continue;
      const X = (p[i] + p[j]) / 2, Z = (p[i + 1] + p[j + 1]) / 2, r = road(city, X, Z)[0] - Math.min(l, 24) * .5;
      let nx = (p[j + 1] - p[i + 1]) / l, nz = -(p[j] - p[i]) / l;
      if (sd(X + nx * .4, Z + nz * .4, p) < 0) {
        nx = -nx;
        nz = -nz;
      }
      if (!e || r < e.r) e = { r, X, Z, nx, nz, l };
    }
    if (e) {
      const H = new Frame(m, e.X, e.Z, e.nx, e.nz), w = Math.min(9, e.l * .7);
      board(H, name, 0, 3.9, w, .6, [172, 28, 30], [255, 226, 120]);
      m.mat(L.METAL, [120, 124, 128]);
      H.box(-w / 2, w / 2, 3.95, 4.05, 0, .45, 'fut', .3);
      O.push(K.fin(m, 'k-name', 500));
    }
  }
  return O;
}
export function blockMarks(city, k) {
  K = k;
  const A = city.cmp.map(b => block(city, b));
  A.push(...tags(city), ...grounds(city));
  return A;
}
