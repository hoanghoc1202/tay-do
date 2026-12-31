// Use the same deck footprint for the road mesh, its surface, and street placement.
export const bridgeShoulder = e => e.cls <= 4 ? 1.3 : .25;

export function roadSample(e, k, x, z) {
  const dx = e.x[k] - e.x[k - 1], dz = e.z[k] - e.z[k - 1];
  const ax = x - e.x[k - 1], az = z - e.z[k - 1];
  const t = Math.max(0, Math.min(1, (ax * dx + az * dz) / (dx * dx + dz * dz || 1)));
  return [Math.hypot(ax - dx * t, az - dz * t), e.h ? e.h[k - 1] + (e.h[k] - e.h[k - 1]) * t : 0, dx * az - dz * ax];
}

export function bridgeSpans(city, t) {
  const x = city.X0 + t % city.NX * city.T, z = city.Z0 + Math.floor(t / city.NX) * city.T;
  const spans = [];
  for (const e of city.tE[t] || []) {
    if (!e.h || e.custom) continue;
    const width = e.hw + bridgeShoulder(e), pad = width + 5;
    for (let k = 1; k < e.n; k++) {
      if ((!e.br && Math.max(e.h[k - 1], e.h[k]) < .05) ||
          Math.max(e.x[k - 1], e.x[k]) < x - pad || Math.min(e.x[k - 1], e.x[k]) > x + city.T + pad ||
          Math.max(e.z[k - 1], e.z[k]) < z - pad || Math.min(e.z[k - 1], e.z[k]) > z + city.T + pad) continue;
      spans.push([e, k, width]);
    }
  }
  return spans;
}

export function underBridge(spans, x, z, y = 0, pad = 0) {
  for (const [e, k, width] of spans) {
    if (Math.max(e.h[k - 1], e.h[k]) + .04 < y) continue;
    const [distance, height] = roadSample(e, k, x, z);
    if (distance < width + pad && (e.br || height > .04) && height + .04 >= y) return true;
  }
  return false;
}
