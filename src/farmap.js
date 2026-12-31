// Paints the whole city from above once: far ground, big map and minimap all reuse it.
import { airfieldPoint, RUNWAY_LENGTH } from './airport.js';
import { hash } from './util.js';
export function farMap(city, W = 2048) {
  const h = city.h,
    k = W / (city.NX * city.T),
    H = Math.round(city.NZ * city.T * k),
    mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }),
    c = mk(W, H),
    g = c.getContext('2d'),
    s = mk(h.LW, h.LH),
    q = s.getContext('2d'),
    im = q.createImageData(h.LW, h.LH),
    C = [[66, 88, 40], [148, 140, 124], [88, 122, 54], [128, 146, 62], [58, 84, 36], [150, 130, 98], [176, 160, 142], [118, 122, 72]];
  for (let i = 0; i < city.land.length; i++) {
    const v = C[city.land[i]] || C[0], n = .84 + .32 * hash(i, 3);
    im.data[i * 4] = v[0] * n;
    im.data[i * 4 + 1] = v[1] * n;
    im.data[i * 4 + 2] = v[2] * n;
    im.data[i * 4 + 3] = 255;
  }
  q.putImageData(im, 0, 0);
  g.imageSmoothingEnabled = true;
  g.drawImage(s, 0, 0, W, H);
  const X = x => (x - city.X0) * k, Z = z => (z - city.Z0) * k;
  const roof = ['#987862', '#8f8a80', '#aaa698', '#84909a', '#8c7c6c', '#bab5a6', '#80644f'];
  for (let i = 0; i < city.nb; i++) {
    if (city.skip?.has(i)) continue;
    g.fillStyle = roof[(city.bk[i * 4 + 2]) % 7];
    const w = Math.max(1, Math.sqrt(city.bw[i] * city.bd[i]) * k * 1.05);
    g.fillRect(X(city.bx[i]) - w / 2, Z(city.bz[i]) - w / 2, w, w);
  }
  for (const b of city.G) {
    if (city.skipG?.has(b.i)) continue;
    g.fillStyle = '#b0a898';
    g.beginPath();
    for (let i = 0; i < b.p.length; i += 2) g.lineTo(X(b.p[i]), Z(b.p[i + 1]));
    g.fill();
  }
  g.globalCompositeOperation = 'destination-out';
  for (const w of city.W) {
    g.beginPath();
    for (const r of w.rings) {
      for (let i = 0; i < r.length; i += 2)
        i ? g.lineTo(X(r[i]), Z(r[i + 1])) : g.moveTo(X(r[0]), Z(r[1]));
      g.closePath();
    }
    g.fill('evenodd');
  }
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = '#000';
  for (const w of city.C) {
    g.lineWidth = w.hw * 2 * k;
    g.beginPath();
    for (let i = 0; i < w.p.length; i += 2) g.lineTo(X(w.p[i]), Z(w.p[i + 1]));
    g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
  for (const pass of [7, 6, 4, 2])
    for (const e of city.E) {
      if (e.cls > pass || (pass !== 7 && e.cls <= pass - 2 && pass !== 2) || e.cls > 8) continue;
      g.strokeStyle = e.cls <= 5 ? '#77757a' : '#908c88';
      g.lineWidth = Math.max(.7, e.hw * 2 * k);
      g.beginPath();
      for (let i = 0; i < e.n; i++) g.lineTo(X(e.x[i]), Z(e.z[i]));
      g.stroke();
    }
  g.strokeStyle = '#656968';
  g.lineWidth = 45 * k;
  g.lineCap = 'butt';
  const [rx, rz] = airfieldPoint(0, 0), [ex, ez] = airfieldPoint(0, RUNWAY_LENGTH);
  g.beginPath(); g.moveTo(X(rx), Z(rz)); g.lineTo(X(ex), Z(ez)); g.stroke();
  return { c, k };
}
