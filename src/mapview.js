// Draws the real street map: small round map on screen and the big one you can pan, zoom and jump from.
const LANDC = [[34, 48, 40], [38, 46, 50], [44, 74, 52], [46, 62, 42], [34, 56, 44], [56, 54, 48], [52, 56, 60], [74, 70, 58]],
  ROAD = {
    1: ['#f2c879', '#4b3a22'],
    2: ['#e9d3a4', '#443a2a'],
    4: ['#cfcabd', '#33383a'],
    6: ['#9aa09f', '#2b3234'],
    7: ['#727b7c', '#262d30'],
    8: ['#6f7a72', '#262d30']
  };
const klass = c => c <= 1 ? 1 : c <= 3 ? 2 : c <= 5 ? 4 : c <= 6 ? 6 : c === 7 ? 7 : 8;
export class MapView {
  constructor(city) {
    this.city = city;
    const h = city.h,
      c = this.landC = Object.assign(document.createElement('canvas'), { width: h.LW, height: h.LH }),
      q = c.getContext('2d'),
      im = q.createImageData(h.LW, h.LH);
    for (let i = 0; i < city.land.length; i++) {
      const v = LANDC[city.land[i]] || LANDC[0];
      im.data[i * 4] = v[0];
      im.data[i * 4 + 1] = v[1];
      im.data[i * 4 + 2] = v[2];
      im.data[i * 4 + 3] = 255;
    }
    q.putImageData(im, 0, 0);
  }
  // k = pixels per metre, (cx, cz) = middle of the picture
  draw(...a) { for (const _ of this.paint(...a)); }
  // the same picture in small steps, so that a moving map never costs a whole frame
  *paint(g, W, H, cx, cz, k, o = {}) {
    const c = this.city,
      x0 = cx - W / 2 / k,
      z0 = cz - H / 2 / k,
      x1 = cx + W / 2 / k,
      z1 = cz + H / 2 / k,
      X = x => (x - x0) * k,
      Z = z => (z - z0) * k,
      r = o.dpr || 1;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#26332f';
    g.fillRect(0, 0, W, H);
    g.imageSmoothingEnabled = true;
    g.drawImage(this.landC, X(c.X0), Z(c.Z0), c.NX * c.T * k, c.NZ * c.T * k);
    g.fillStyle = '#1f6a78';
    for (const w of c.W) {
      const b = w.bb;
      if (b[0] > x1 || b[2] < x0 || b[1] > z1 || b[3] < z0) continue;
      g.beginPath();
      for (const p of w.rings) {
        for (let i = 0; i < p.length; i += 2)
          i ? g.lineTo(X(p[i]), Z(p[i + 1])) : g.moveTo(X(p[0]), Z(p[1]));
        g.closePath();
      }
      g.fill('evenodd');
      yield;
    }
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = '#1f6a78';
    for (const w of c.C) {
      const b = w.mb ||= w.p.reduce((q, v, i) => (q[i & 1] = Math.min(q[i & 1], v), q[(i & 1) + 2] = Math.max(q[(i & 1) + 2], v), q), [1e9, 1e9, -1e9, -1e9]), m = w.hw + 2 / k;
      if (b[0] - m > x1 || b[2] + m < x0 || b[1] - m > z1 || b[3] + m < z0) continue;
      g.lineWidth = Math.max(1, w.hw * 2 * k);
      g.beginPath();
      for (let i = 0; i < w.p.length; i += 2)
        i ? g.lineTo(X(w.p[i]), Z(w.p[i + 1])) : g.moveTo(X(w.p[0]), Z(w.p[1]));
      g.stroke();
      yield;
    }
    const T = c.T,
      i0 = Math.max(0, Math.floor((x0 - c.X0) / T)),
      i1 = Math.min(c.NX - 1, Math.floor((x1 - c.X0) / T)),
      j0 = Math.max(0, Math.floor((z0 - c.Z0) / T)),
      j1 = Math.min(c.NZ - 1, Math.floor((z1 - c.Z0) / T)),
      E = new Set(),
      all = (i1 - i0) * (j1 - j0) > 5000;
    if (all) for (const e of c.E) { if (e.cls <= 6) E.add(e); }
    else
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) for (const e of c.tE[j * c.NX + i] || []) E.add(e);
    if (k / r > .42) {
      g.fillStyle = '#4a5557';
      for (let j = j0; j <= j1; j++) {
        g.beginPath();
        for (let i = i0; i <= i1; i++) {
          const t = j * c.NX + i;
          for (const b of c.tB[t] || []) {
            const s = Math.sin(c.ba[b]),
              q = Math.cos(c.ba[b]),
              w = c.bw[b] / 2 * k,
              d = c.bd[b] / 2 * k,
              x = X(c.bx[b]),
              z = Z(c.bz[b]);
            if (c.skip.has(b)) continue;
            g.moveTo(x + q * w + s * d, z - s * w + q * d);
            g.lineTo(x - q * w + s * d, z + s * w + q * d);
            g.lineTo(x - q * w - s * d, z + s * w - q * d);
            g.lineTo(x + q * w - s * d, z - s * w - q * d);
            g.closePath();
          }
          for (const b of c.tG[t] || []) {
            for (let n = 0; n < b.p.length; n += 2)
              n ? g.lineTo(X(b.p[n]), Z(b.p[n + 1])) : g.moveTo(X(b.p[0]), Z(b.p[1]));
            g.closePath();
          }
        }
        g.fill();
        yield;
      }
    }
    const L = {};
    for (const e of E) (L[klass(e.cls)] ||= []).push(e);
    const line = (e, w) => {
      g.lineWidth = w;
      g.beginPath();
      for (let i = 0; i < e.n; i++) i ? g.lineTo(X(e.x[i]), Z(e.z[i])) : g.moveTo(X(e.x[0]), Z(e.z[0]));
      g.stroke();
    };
    const wide = (e, q) => Math.max(e.hw * 2 * k, (q <= 2 ? 2.2 : q === 4 ? 1.5 : q === 6 ? .9 : .5) * r);
    for (const q of [8, 7, 6, 4, 2, 1]) {
      if (!L[q] || (q > 6 && k / r < .16)) continue;
      if (k / r > .22) {
        g.strokeStyle = ROAD[q][1];
        let n = 0;
        for (const e of L[q]) { line(e, wide(e, q) + 2 * r); if (!(++n & 15)) yield; }
      }
      g.strokeStyle = ROAD[q][0];
      let n = 0;
      for (const e of L[q]) { line(e, wide(e, q)); if (!(++n & 15)) yield; }
    }
    {
      const f = c.places.foot;
      g.strokeStyle = '#ff8fb8';
      g.lineWidth = Math.max(2 * r, 7 * k);
      g.beginPath();
      f.P.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1])));
      g.stroke();
    }
    if (!o.labels) return;
    const cand = {};
    for (const e of E) {
      if (!e.name || e.cls > 7) continue;
      for (let i = 1; i < e.n; i++) {
        const ax = X(e.x[i - 1]),
          az = Z(e.z[i - 1]),
          bx = X(e.x[i]),
          bz = Z(e.z[i]),
          l = Math.hypot(bx - ax, bz - az),
          n = Math.max(1, Math.min(6, Math.round(l / (70 * r))));
        let a = Math.atan2(bz - az, bx - ax);
        if (a > 1.571) a -= Math.PI;
        if (a < -1.571) a += Math.PI;
        for (let q = 0; q < n; q++) {
          const t = (q + .5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
          if (x < 0 || x > W || z < 0 || z > H) continue;
          (cand[e.name] ||= { e, c: [] }).c.push([Math.min(l, 260 * r) - Math.hypot(x - W / 2, z - H / 2) * .1, x, z, a]);
        }
      }
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const used = [], keep = o.keep || [];
    for (const [n, b] of Object.entries(cand).sort((p, q) => p[1].e.cls - q[1].e.cls || q[1].c.length - p[1].c.length)) {
      if (b.e.cls > 5 && k / r < .5) continue;
      const t = c.names[n], sz = (b.e.cls <= 3 ? 13.5 : b.e.cls <= 5 ? 12.5 : 11.5) * r;
      g.font = `600 ${sz}px "Be Vietnam Pro",sans-serif`;
      const w = g.measureText(t).width;
      b.c.sort((p, q) => q[0] - p[0]);
      for (const [, x, z, a] of b.c.slice(0, 24)) {
        const C = Math.cos(a), S = Math.sin(a), m = Math.max(3, Math.ceil(w / (12 * r))), P = [];
        let ok = true;
        for (let i = 0; i <= m && ok; i++) {
          const u = (i / m - .5) * w, px = x + C * u, pz = z + S * u;
          P.push(px, pz);
          if (px < 10 * r || px > W - 10 * r || pz < 10 * r || pz > H - 10 * r || keep.some(k => px > k[0] - 7 * r && px < k[2] + 7 * r && pz > k[1] - 5 * r && pz < k[3] + 5 * r)) ok = false;
          for (let j = 0; ok && j < used.length; j += 2)
            if (Math.abs(used[j] - px) < 15 * r && Math.abs(used[j + 1] - pz) < 15 * r) ok = false;
        }
        if (!ok) continue;
        used.push(...P);
        g.save();
        g.translate(x, z);
        g.rotate(a);
        g.lineWidth = 3.6 * r;
        g.strokeStyle = '#172024';
        g.strokeText(t, 0, 0);
        g.fillStyle = '#f3ead9';
        g.fillText(t, 0, 0);
        g.restore();
        break;
      }
    }
    if (k / r >= .5) {
      g.textAlign = 'left'; g.textBaseline = 'middle';
      g.font = `500 ${11 * r}px "Be Vietnam Pro",sans-serif`;
      const accepted = keep.slice();
      for (const [name, kind, px, pz] of c.h.caiRang?.pois || []) {
        const x = X(px), z = Z(pz), width = g.measureText(name).width;
        if (x < 12 * r || x + width > W - 16 * r || z < 14 * r || z > H - 14 * r) continue;
        const box = [x - 4 * r, z - 8 * r, x + width + 12 * r, z + 8 * r];
        if (accepted.some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
        let crowded = false;
        for (let i = 0; i < used.length; i += 2) if (used[i] > box[0] && used[i] < box[2] && Math.abs(used[i + 1] - z) < 13 * r) { crowded = true; break; }
        if (crowded) continue;
        accepted.push(box);
        g.fillStyle = /hospital|clinic|pharmacy/.test(kind) ? '#ffa4ba' : /school|university/.test(kind) ? '#9bc7f4' : '#b7d8ba';
        g.beginPath(); g.arc(x, z, 2.7 * r, 0, 7); g.fill();
        g.strokeStyle = '#172024'; g.lineWidth = 3 * r; g.strokeText(name, x + 7 * r, z); g.fillText(name, x + 7 * r, z);
      }
    }
  }
}
