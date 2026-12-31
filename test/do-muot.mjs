// node test/do-muot.mjs [muc-hinh] [giay] [xe]   lái xuyên phố bằng phím, tìm những khung hình bị khựng và phần nào gây ra.
// Biến môi trường: RTX=1 dùng card rời, GIO=15.5 giờ trong game, VSYNC=0 mở hết tốc độ (card hình bị dồn việc nên hay khựng giả, đừng dùng để tìm khựng)
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const pp = createRequire(import.meta.url)('puppeteer-core');
const [q = 'ultra', sec = 20, kind = 'sport'] = process.argv.slice(2);
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const args = ['--no-sandbox', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files'];
if (process.env.VSYNC === '0') args.push('--disable-frame-rate-limit', '--disable-gpu-vsync');
if (process.env.RTX) args.push('--force_high_performance_gpu');
const b = await pp.launch({ executablePath: chrome, headless: true, args });
const p = await b.newPage(), errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.setViewport({ width: 1920, height: 1080 });
await p.goto(pathToFileURL(path.resolve('build/game.html')) + '#q=' + q);
await p.waitForFunction('window.GAME&&GAME.ready', { timeout: 90000 });
await p.evaluate((kind, hour) => {
  const G = GAME, h = G.hero, way = [[-126, -256], [-430, -40]];
  G.start(true);
  G.V.hour = hour;
  G.sky.set('nang');
  G.sky.r = 0;
  // stopwatch round every big part
  const cost = window.COST = {}, wrap = (o, name, tag) => {
    const f = o?.[name];
    if (typeof f !== 'function') return;
    o[name] = function (...a) {
      const t = performance.now(), r = f.apply(this, a), d = performance.now() - t;
      cost[tag] = (cost[tag] || 0) + d;
      return r;
    };
  };
  wrap(G.W, 'update', 'pho.update');
  wrap(G.W, 'take', 'pho.take');
  wrap(G.W, 'pick', 'pho.pick');
  wrap(G.R, 'mesh', 'pho.mesh');
  wrap(G.R, 'size', 'size');
  wrap(G.R, 'render', 'render');
  wrap(G.R, 'shadows', 'render.bong');
  wrap(G.R, 'upload', 'render.upload');
  wrap(G.town, 'step', 'town.step');
  wrap(G.town, 'draw', 'town.draw');
  wrap(G.town, 'bubbles', 'town.bubbles');
  wrap(h, 'step', 'hoc.step');
  wrap(h, 'camera', 'hoc.camera');
  wrap(G.quest, 'step', 'quest.step');
  wrap(G.cops, 'step', 'cops.step');
  wrap(G.heist, 'step', 'heist.step');
  wrap(G.rooms, 'step', 'rooms.step');
  wrap(G.pets, 'step', 'pets.step');
  wrap(G.sound, 'step', 'sound.step');
  wrap(G.ui, 'tick', 'ui.tick');
  wrap(G, 'step', 'TONG');
  const P = G.way0(...way[0], ...way[1]), a = P[1], c = P[3];
  const r = window.r = G.town.add(kind, a[0], a[1], Math.atan2(c[0] - a[0], c[1] - a[1]));
  r.keep = 1;
  h.place(r.x, r.z, 0, 0);
  h.cy = r.yaw;
  h.board(r);
  h.go.ph = 1;
  window.FR = [];
  let i = 0, dir = 1, last = performance.now();
  const f = now => {
    const K = G.K, ms = now - last;
    last = now;
    while (i < P.length - 1 && Math.hypot(P[i][0] - r.x, P[i][1] - r.z) < 6 + Math.abs(r.v) * .45) i++;
    if (i >= P.length - 1) { P.reverse(); i = 0; }
    const d = Math.atan2(P[i][0] - r.x, P[i][1] - r.z) - r.yaw, al = Math.atan2(Math.sin(d), Math.cos(d)), v = Math.abs(al) > .5 ? 7 : 24;
    K.KeyW = r.v < v ? 1 : 0;
    K.KeyS = r.v > v + 3 ? 1 : 0;
    K.KeyA = al > .06 ? 1 : 0;
    K.KeyD = al < -.06 ? 1 : 0;
    r.hp = 100;
    FR.push({ ms, at: now, dyn: G.dyn, done: G.W.done.length, tris: G.R.stat.tris, cost: { ...cost } });
    for (const k in cost) cost[k] = 0;
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}, kind, +(process.env.GIO || 15.5));
await new Promise(r => setTimeout(r, 2500));
if (process.env.THU) await p.evaluate(process.env.THU);
await p.evaluate(() => { FR.length = 0; });
if (process.env.VET) await b.target().createCDPSession().then(async c => { globalThis.C = c; await c.send('Tracing.start', { transferMode: 'ReturnAsStream', traceConfig: { includedCategories: ['toplevel', 'gpu', 'v8', 'devtools.timeline', 'blink', 'cc', 'viz', 'disabled-by-default-devtools.timeline'] } }); });
await new Promise(r => setTimeout(r, sec * 1000));
if (process.env.VET) {
  const done = new Promise(r => C.once('Tracing.tracingComplete', r));
  await C.send('Tracing.end');
  const { stream } = await done, out = (await import('node:fs')).createWriteStream(process.env.VET);
  for (;;) {
    const { data, eof } = await C.send('IO.read', { handle: stream, size: 1 << 22 });
    out.write(data);
    if (eof) break;
  }
  await new Promise(r => out.end(r));
}
const F = await p.evaluate(() => FR), S = F.map(f => f.ms).sort((x, y) => x - y), at = k => S[Math.min(S.length - 1, S.length * k | 0)].toFixed(1);
console.log(`${q} ${kind}: ${F.length} khung, giữa ${at(.5)} ms, 95% ${at(.95)}, 99% ${at(.99)}, chậm nhất ${at(1)}; quá 33 ms: ${S.filter(v => v > 33).length}, quá 50 ms: ${S.filter(v => v > 50).length}, nét ${F.at(-1).dyn}`);
const V = F.map(f => f.tris / 1e6).sort((x, y) => x - y), va = k => V[Math.min(V.length - 1, V.length * k | 0)].toFixed(1);
console.log(`triệu tam giác mỗi khung: giữa ${va(.5)}, 95% ${va(.95)}, 99% ${va(.99)}, nhiều nhất ${va(1)}`);
const sum = {};
for (const f of F) for (const k in f.cost) sum[k] = (sum[k] || 0) + f.cost[k];
console.log('trung bình mỗi khung:', Object.entries(sum).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${(v / F.length).toFixed(2)}`).join(' | '));
// cost of frame i shows up in the gap measured at frame i and i+1
F.map((f, i) => ({ ...f, i })).sort((x, y) => y.ms - x.ms).slice(0, 14).forEach(f => {
  const g = F[f.i], big = Object.entries(g.cost).filter(e => e[1] > 1.5).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ');
  console.log(`  khung ${f.i}: ${f.ms.toFixed(0)} ms, chờ dựng ${f.done}, nét ${f.dyn} | ${big}`);
});
if (errs.length) console.log('LỖI TRANG', errs.slice(0, 3));
await b.close();
