// Tiny raster canvas + PNG writer for debugging and land-cover grids.
import zlib from 'node:zlib'; import fs from 'node:fs';
export class Raster {
  constructor(w, h, ch = 1) { this.w = w; this.h = h; this.ch = ch; this.d = new Uint8Array(w * h * ch); }
  px(x, y, c) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const o = (y * this.w + x) * this.ch; if (this.ch === 1) this.d[o] = c; else for (let i = 0; i < this.ch; i++) this.d[o + i] = c[i]; }
  poly(rings, c) { // even-odd scanline, rings in pixel units
    let y0 = 1e9, y1 = -1e9; for (const r of rings) for (const p of r) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    for (let y = Math.max(0, Math.ceil(y0 - .5)); y <= Math.min(this.h - 1, Math.floor(y1 - .5)); y++) {
      const yc = y + .5, xs = []; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > yc) !== (b[1] > yc)) xs.push((b[0] - a[0]) * (yc - a[1]) / (b[1] - a[1]) + a[0]); }
      xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil(xs[i] - .5)); x <= Math.min(this.w - 1, Math.floor(xs[i + 1] - .5)); x++) this.px(x, y, c);
    }
  }
  line(ax, ay, bx, by, hw, c) {
    const x0 = Math.floor(Math.min(ax, bx) - hw), x1 = Math.ceil(Math.max(ax, bx) + hw), y0 = Math.floor(Math.min(ay, by) - hw), y1 = Math.ceil(Math.max(ay, by) + hw), dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    for (let y = Math.max(0, y0); y <= Math.min(this.h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(this.w - 1, x1); x++) { let t = ((x + .5 - ax) * dx + (y + .5 - ay) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = ax + dx * t - x - .5, qy = ay + dy * t - y - .5; if (qx * qx + qy * qy <= hw * hw) this.px(x, y, c); }
  }
  png(file) {
    const { w, h, ch } = this, raw = Buffer.alloc((w * ch + 1) * h); for (let y = 0; y < h; y++) Buffer.from(this.d.buffer, y * w * ch, w * ch).copy(raw, y * (w * ch + 1) + 1);
    const T = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }); const crc = b => { let c = ~0; for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };
    const ck = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
    const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = ch === 1 ? 0 : ch === 3 ? 2 : 6;
    fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ck('IHDR', ih), ck('IDAT', zlib.deflateSync(raw, { level: 6 })), ck('IEND', Buffer.alloc(0))]));
  }
}
