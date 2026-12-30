// Conservative repair of simulated rectangular houses crossing named roads.
// The repaired footprint stays inside the old one: it cannot invade a neighbour.
import { segDist } from './util.js';
export function fitRoadBuildings(city) {
  if (city.roadFits) return;
  const changes = city.roadFits = [];
  for (let i = 0; i < city.nb; i++) {
    if (city.skip.has(i) || city.bk[i * 4] >> 4) continue;
    const x = city.bx[i], z = city.bz[i], a = city.ba[i], w = city.bw[i], d = city.bd[i],
      fx = Math.sin(a), fz = Math.cos(a), radius = Math.hypot(w, d) / 2, lines = [];
    let worst = 0, nearest;
    for (const e of city.tE[city.tileOf(x, z)] || []) {
      if (!e.name || e.cls > 6 || e.hw < 2.5 || e.br) continue;
      for (let j = 1; j < e.n; j++) {
        const ax = e.x[j - 1], az = e.z[j - 1], bx = e.x[j], bz = e.z[j];
        if (segDist(x, z, ax, az, bx, bz) > radius + e.hw + 1) continue;
        const l = Math.hypot(bx - ax, bz - az);
        if (l < .001) continue;
        const nx = -(bz - az) / l, nz = (bx - ax) / l;
        let intrusion = 0;
        for (const [u, v] of [[-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, -d / 2], [w / 2, d / 2], [0, 0]])
          intrusion = Math.max(intrusion, e.hw + .3 - segDist(x + fz * u + fx * v, z - fx * u + fz * v, ax, az, bx, bz));
        const q = { ax, az, bx, bz, nx, nz, hw: e.hw };
        lines.push(q);
        if (intrusion > worst) { worst = intrusion; nearest = q; }
      }
    }
    if (worst <= .5) continue;
    let angle = a;
    const dot = fx * nearest.nx + fz * nearest.nz;
    if (Math.abs(dot) > Math.cos(Math.PI / 9)) angle = Math.atan2(nearest.nx * Math.sign(dot), nearest.nz * Math.sign(dot));
    const sx = Math.sin(angle), sz = Math.cos(angle), da = angle - a;
    // First contain the rotated rectangle within the original rectangle.
    let scale = Math.min(1, w / (Math.abs(Math.cos(da)) * w + Math.abs(Math.sin(da)) * d),
      d / (Math.abs(Math.sin(da)) * w + Math.abs(Math.cos(da)) * d));
    for (const q of lines) {
      const t = ((x - q.ax) * (q.bx - q.ax) + (z - q.az) * (q.bz - q.az)) / ((q.bx - q.ax) ** 2 + (q.bz - q.az) ** 2);
      if (t < 0 || t > 1) continue;
      const gap = Math.abs((x - q.ax) * q.nx + (z - q.az) * q.nz) - q.hw - .8,
        reach = Math.abs(sz * q.nx - sx * q.nz) * w / 2 + Math.abs(sx * q.nx + sz * q.nz) * d / 2;
      scale = Math.min(scale, gap / reach);
    }
    // Rounded road ends at junctions also need clearance, not just their lines.
    const clear = k => lines.every(q => [[-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, -d / 2], [w / 2, d / 2], [0, 0]].every(([u, v]) =>
      segDist(x + (sz * u + sx * v) * k, z + (-sx * u + sz * v) * k, q.ax, q.az, q.bx, q.bz) >= q.hw + .65));
    if (!clear(scale)) {
      let lo = 0, hi = Math.max(0, scale);
      for (let j = 0; j < 18; j++) { const mid = (lo + hi) / 2; if (clear(mid)) lo = mid; else hi = mid; }
      scale = lo;
    }
    if (scale < .55 || w * scale < 2 || d * scale < 3) city.skip.add(i);
    else { city.ba[i] = angle; city.bw[i] = w * scale; city.bd[i] = d * scale; }
    changes.push({ i, removed: city.skip.has(i), angle, scale });
  }
}
