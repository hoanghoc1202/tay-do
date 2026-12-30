// Packs people models and pictures into one binary for the game: data/people.bin  (json header length u32, json, then blobs)
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
// node tools/pack-people.mjs --only hoc    swaps just this person (model and pictures) into data/people.bin
const ONLY = process.argv[2] === '--only' ? process.argv[3] : null;
if (ONLY) {
  const f = fs.readFileSync('data/people.bin'), n = f.readUInt32LE(0), h = JSON.parse(f.subarray(4, 4 + n)), D = f.subarray(4 + n), dir = 'build/people/', out = []; let at = 0;
  const put = b => { const o = [at, b.length]; out.push(b); at += b.length; const p = (4 - at % 4) % 4; if (p) { out.push(Buffer.alloc(p)); at += p; } return o; }, old = ([a, l]) => put(Buffer.from(D.subarray(a, a + l)));
  const j = JSON.parse(fs.readFileSync(dir + ONLY + '.json')), mine = new Set(j.tex.filter(t => t !== 'atlasf')), k = h.kinds.find(q => q.name === ONLY);
  fs.writeFileSync('build/pack1.py', `
import sys
from PIL import Image
import numpy as np
for n in sys.argv[1:]:
    s=np.array(Image.open('build/people/'+n+'.png').convert('RGBA'))
    Image.fromarray(s[...,:3]).save('build/people/'+n+'.webp',quality=94,method=6)
    Image.fromarray(s[...,3]).save('build/people/'+n+'a.webp',quality=84,method=6)
`);
  const jobs = [...mine].flatMap(t => ['c', 'n'].filter(q => fs.existsSync(dir + t + '-' + q + '.png')).map(q => t + '-' + q));
  execFileSync(process.env.PYTHON || 'python', ['-P', 'build/pack1.py', ...jobs]);
  const b = Buffer.from(fs.readFileSync(dir + ONLY + '.bin')), map = j.tex.map(t => h.tex.findIndex(q => q.name === t)); let o = 0;
  if (map.includes(-1)) throw Error('new picture: run the full packer');
  for (const [nv, ni] of j.lods) { for (let v = 0; v < nv; v++) { const p = o + v * 24 + 20; if (b[p] >= 200) b[p] = 200 + map[b[p] - 200]; } o += nv * 32 + ni * 2; }
  const kinds = h.kinds.map(q => q === k ? { ...q, sk: j.sk, sc: j.sc, lods: j.lods, bin: put(b) } : { ...q, bin: old(q.bin) });
  const tex = h.tex.map(t => { const r = { name: t.name }; for (const [q, e] of [['c', '-c'], ['ca', '-ca'], ['n', '-n'], ['na', '-na']]) if (t[q]) r[q] = mine.has(t.name) ? put(fs.readFileSync(dir + t.name + e + '.webp')) : old(t[q]); return r; });
  const H = Buffer.from(JSON.stringify({ ...h, kinds, tex })), hp = Buffer.alloc((4 - H.length % 4) % 4, 32), L = Buffer.alloc(4); L.writeUInt32LE(H.length + hp.length);
  fs.writeFileSync('data/people.bin', Buffer.concat([L, H, hp, ...out])); console.log('people.bin', (at / 1e6).toFixed(2), 'MB, swapped', ONLY); process.exit(0);
}
const NAMES = ['hoc', 'nam1', 'nam2', 'nam3', 'tay', 'nu1', 'nu2', 'nu3', 'nu4', 'nu5'], D = 'build/people/', layers = [], kinds = [], blobs = []; let at = 0;
const put = b => { const o = [at, b.length]; blobs.push(b); at += b.length; const pad = (4 - at % 4) % 4; if (pad) { blobs.push(Buffer.alloc(pad)); at += pad; } return o; };
const J = NAMES.map(n => JSON.parse(fs.readFileSync(D + n + '.json')));
for (const j of J) for (const t of j.tex) if (!layers.includes(t)) layers.push(t);
const PY = process.env.PYTHON || 'python';
// colour keeps its alpha (tint mask) exactly, so rgb and alpha travel as two pictures
fs.writeFileSync('build/pack.py', `
import sys
from PIL import Image
import numpy as np
for a in sys.argv[1:]:
    n,k=a.split(':')
    im=Image.open('build/people/'+n+'-'+k+'.png').convert('RGBA'); s=np.array(im)
    q=90 if k=='c' else 86
    if n.startswith('hoc') or n.startswith('atlas') or (n.startswith('nu') and n.endswith('-0')): q+=2
    size=1024
    Image.fromarray(s[...,:3]).save('build/people/'+n+'-'+k+'.webp',quality=q,method=6)
    Image.fromarray(s[...,3]).save('build/people/'+n+'-'+k+'a.webp',quality=80,method=6)
`);
const jobs = []; for (const l of layers) for (const k of ['c', 'n']) if (fs.existsSync(D + l + '-' + k + '.png')) jobs.push(l + ':' + k); execFileSync(PY, ['-I', 'build/pack.py', ...jobs]);
J.forEach((j, i) => { const map = j.tex.map(t => layers.indexOf(t)), src = fs.readFileSync(D + NAMES[i] + '.bin'), b = Buffer.from(src); let o = 0; for (const [nv, ni] of j.lods) { for (let v = 0; v < nv; v++) { const p = o + v * 24 + 20; if (b[p] >= 200) b[p] = 200 + map[b[p] - 200]; } o += nv * 32 + ni * 2; } kinds.push({ name: NAMES[i], sk: j.sk, sc: j.sc, lods: j.lods, bin: put(b) }); });
const tex = layers.map(l => ({ name: l, c: put(fs.readFileSync(D + l + '-c.webp')), ca: put(fs.readFileSync(D + l + '-ca.webp')), ...(fs.existsSync(D + l + '-n.webp') && jobs.includes(l + ':n') ? { n: put(fs.readFileSync(D + l + '-n.webp')), na: put(fs.readFileSync(D + l + '-na.webp')) } : {}) }));
const h = Buffer.from(JSON.stringify({ kinds, tex })), hp = Buffer.alloc((4 - h.length % 4) % 4, 32), L = Buffer.alloc(4); L.writeUInt32LE(h.length + hp.length); fs.writeFileSync('data/people.bin', Buffer.concat([L, h, hp, ...blobs])); console.log('people.bin', (at / 1e6).toFixed(2), 'MB', layers.length, 'layers'); for (const t of tex) console.log(t.name, [t.c, t.ca, t.n, t.na].map(v => v ? (v[1] / 1024 | 0) + 'k' : '-').join(' ')); for (const k of kinds) console.log(k.name, k.lods.map(l => l[1] / 3 | 0).join('/'), (k.bin[1] / 1024 | 0) + 'k');
