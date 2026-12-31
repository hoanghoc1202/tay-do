// node test/khu-tuong-dai.mjs   khu tượng đài: không đánh, không quăng đồ, xe không vào, người vẫn đi bộ được
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
const pp = createRequire(import.meta.url)('puppeteer-core'), errs = [], wait = ms => new Promise(r => setTimeout(r, ms));
const b = await pp.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--force_high_performance_gpu'] });
try {
  const p = await b.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.setViewport({ width: 1600, height: 900 });
  await p.goto(pathToFileURL(path.resolve('build/game.html')).href);
  await p.waitForFunction('window.GAME&&GAME.ready', { timeout: 120000 });
  await p.evaluate(() => {
    const G = GAME;
    G.start(true); G.flow = 0; G.V.hour = 10;
    const l = Math.hypot(36.5, 70.1), M = window.M = { x: 77 + 70.1 / l * 6.2, z: -57 + 36.5 / l * 6.2, fx: 36.5 / l, fz: -70.1 / l };
    window.at = (u, v) => [M.x + M.fz * u + M.fx * v, M.z - M.fx * u + M.fz * v];
    window.toasts = []; const t = G.ui.toast.bind(G.ui); G.ui.toast = (s, m) => { toasts.push(s); t(s, m); };
    // người đứng thử, máu cao để đếm đòn
    window.dummy = (x, z) => { const m = G.town.men.find(m => !m.ride && !m.cast && !m.cop && !m.job && m.st !== 'fall' && !m.used); m.used = 1; m.q.length = 0; m.plan = null; m.st = 'stay'; m.x = x; m.z = z; m.y = G.W.floor(x, z, .5) ?? 0; m.hp = 50; return m; };
  });
  await wait(5000);
  const say = (ok, t) => { if (!ok) throw Error('HỎNG: ' + t); console.log('ổn:', t); };
  const duel = async (u, v) => {
    await p.evaluate((u, v) => { const h = GAME.hero, a = at(u, v), c = at(u, v + .9); h.place(...a, Math.atan2(M.fx, M.fz), GAME.W.floor(...a, .5) ?? .2); window.foe = dummy(...c); }, u, v);
    for (let i = 0; i < 4; i++) { await p.keyboard.press(i & 1 ? 'KeyK' : 'KeyJ', { delay: 80 }); await wait(450); }
    return p.evaluate(() => ({ hp: foe.hp, st: foe.st, msg: toasts.some(t => /trang nghiêm/.test(t)) }));
  };
  const inside = await duel(3, 16);
  say(inside.hp === 50 && inside.msg, 'trong sân đấm đá không ra đòn, có nhắc ' + JSON.stringify(inside));
  const hp = await p.evaluate(async () => { const G = GAME; foe.st = 'fight'; foe.t = 20; foe.foe = 1; const a = G.hero.hp; await new Promise(r => setTimeout(r, 5000)); foe.foe = 0; return [a, G.hero.hp, foe.st]; });
  say(hp[1] >= hp[0], 'đối thủ trong sân không đánh lại ' + JSON.stringify(hp));
  const out = await p.evaluate(async () => { const G = GAME; G.hero.place(100, -100, 0, .2); return 0; });
  await p.evaluate(() => { const h = GAME.hero, a = at(0, 34), y = GAME.W.floor(...a, .3) ?? 0; h.place(...a, 0, y); window.foe = dummy(a[0], a[1] + .9); });
  for (let i = 0; i < 6; i++) { await p.keyboard.press('KeyJ', { delay: 80 }); await wait(450); }
  const o = await p.evaluate(() => foe.hp);
  say(o < 50, 'ngoài khu vẫn đánh được, máu còn ' + o);
  // xe lao thẳng vào sân từ phía đường, và từ hướng xéo
  for (const kind of ['so', 'sport']) for (const u of [0, 6, -8]) {
    const r = await p.evaluate((kind, u) => {
      const G = GAME, a = at(u, 45), r = G.town.add(kind, a[0], a[1], Math.atan2(-M.fx, -M.fz), [.5, .1, .1]);
      r.y = 0; r.vx = -M.fx * 14; r.vz = -M.fz * 14; r.v = 14;
      let deep = 99, edge = 0;
      for (let i = 0; i < 400; i++) { r.step(1 / 60, { gas: 1, turn: 0 }, G.W, []); if (r.hit?.p[4]) edge = 1; const dx = r.x - M.x, dz = r.z - M.z; deep = Math.min(deep, dx * M.fx + dz * M.fz); }
      r.gone = 1; return { deep: +deep.toFixed(2), edge };
    }, kind, u);
    say(r.deep > 21, `xe ${kind} lao vào ở u=${u} dừng ngoài ranh ` + JSON.stringify(r));
  }
  // xe lỡ nằm trong sân thì ra được
  const esc = await p.evaluate(() => {
    const G = GAME, a = at(0, 20), r = G.town.add('so', a[0], a[1], Math.atan2(M.fx, M.fz), [.5, .1, .1]); r.y = .18;
    for (let i = 0; i < 300; i++) r.step(1 / 60, { gas: .6, turn: 0 }, G.W, []);
    const v = (r.x - M.x) * M.fx + (r.z - M.z) * M.fz; r.gone = 1; return v;
  });
  say(esc > 26, 'xe kẹt trong sân chạy ra được, tới v=' + esc.toFixed(1));
  // đi bộ qua hàng trụ
  const walk = await p.evaluate(() => { const G = GAME; G.free = true; const h = G.hero, yaw = Math.atan2(-M.fx, -M.fz), a = at(.2, 30); h.place(...a, yaw, G.W.floor(...a, .3) ?? 0); h.cy = yaw; for (let i = 0; i < 700; i++) h.onFoot(1 / 60, { f: 1, r: 0 }); return { v: (h.x - M.x) * M.fx + (h.z - M.z) * M.fz, y: h.y }; });
  say(walk.v < 7 && walk.y > 1.2, 'đi bộ vào sân, lên bậc được ' + JSON.stringify(walk));
  fs.mkdirSync('build/shots', { recursive: true });
  for (const [i, u, v, y, hour] of [[1, 9, 37, 2.6, 9.5], [2, -10, 30, 1.7, 9.5], [3, 9, 37, 2.6, 20]]) {
    await p.evaluate((u, v, y, hour) => { const a = at(u, v); document.body.classList.add('bare'); document.querySelector('#hint')?.remove(); const c = at(0, 12); Object.assign(GAME.V, { hour, pos: [a[0], y, a[1]], yaw: Math.atan2(c[0] - a[0], c[1] - a[1]), pitch: 0, fov: 1.1 }); }, u, v, y, hour);
    await wait(2500);
    await p.screenshot({ path: `build/shots/khu-${i}.jpg`, type: 'jpeg', quality: 88 });
  }
  if (errs.length) throw Error(errs.join('\n'));
  console.log('Không lỗi trang');
} finally { await b.close(); }
