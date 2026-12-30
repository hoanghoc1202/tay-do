import fs from 'node:fs'; import { City } from '../src/city.js'; const b = fs.readFileSync('data/city.bin'), c = new City(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
for (const [k, v] of Object.entries(c.h.shapes)) console.log(k, JSON.stringify(v).replace(/(\.\d)\d+/g, '$1').slice(0, 900));
console.log('special', c.G.filter(g => g.k[0] >> 4).map(g => [g.k[0] >> 4, [...g.p].map(v => Math.round(v * 10) / 10).join(',')]));
