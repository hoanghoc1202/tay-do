// Tile and landmark building, run inside a worker (or on the page when workers are blocked).
import { City } from './city.js';
import { tile } from './tilegen.js';
import { adorn } from './places.js';
import { landmarks } from './landmarks.js';
export function makeCore(post) {
  let city;
  return d => {
    if (d.city) {
      city = new City(d.city);
      adorn(city);
      post({ ready: 1 });
      if (d.marks) {
        const M = landmarks(city, d.airport), tr = [];
        for (const m of M.list) tr.push(m.vb, m.ib);
        post({ marks: M }, tr);
      }
      return;
    }
    const r = tile(city, d.t, d.lod);
    r.id = d.id;
    post(r, [r.m.vb, r.m.ib, r.land.vb, r.land.ib, r.inst.buffer, r.lights.buffer]);
  };
}
