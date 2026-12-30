// node test/chup-canh.mjs [ten]   chụp mười góc cố định của game (nắng, mây, mưa, chiều, đêm, đang lái xe) để so trước và sau khi sửa hình.
// Hình nằm ở build/shots/<ten>-1.jpg... Biến môi trường: MUC=ultra|high|med|low, CHROME=đường dẫn trình duyệt, CHI=1,4 chỉ chụp vài góc
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const pp = createRequire(import.meta.url)('puppeteer-core'), name = process.argv[2] || 'canh';
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
// giờ, vị trí máy [x, cao, z], hướng, ngước, trời
const VIEWS = [
  ['bến, trời trong', 9.5, [44, 1.6, -47], .9, -.1, { cl: .12 }],
  ['vỉa hè quán cà phê', 9.5, [96, 1.7, -62], -.6, -.02, { cl: .2 }],
  ['đường lớn giữa trưa', 12, [-126, 3, -256], -1.35, .1, { cl: .35 }],
  ['phố nhiều cây', 14.5, [-717, 1.7, -1158], .5, -.02, { cl: .3 }],
  ['phố chợ hẹp', 9, [-709, 1.7, -149], .9, -.02, { cl: .3 }],
  ['trời nhiều mây', 11, [-430, 1.7, 10], 1.2, 0, { cl: .95, gray: .36 }],
  ['mưa', 15, [-126, 1.8, -250], -1.35, 0, { rain: 1, gray: 1, wet: 1 }],
  ['hoàng hôn trên bến', 17.4, [112, 3, -70], -1.2, .05, { cl: .3 }],
  ['đêm', 20, [-126, 2.2, -256], -1.35, .02, { cl: .3 }]
];
const pickd = process.env.CHI?.split(',').map(Number), wait = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync('build/shots', { recursive: true });
const b = await pp.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox', '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--force_high_performance_gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] });
const p = await b.newPage(), errs = [];
p.on('pageerror', e => errs.push(e.message));
p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 300)));
await p.setViewport({ width: 1600, height: 900 });
await p.goto(pathToFileURL(path.resolve('build/game.html')) + '#q=' + (process.env.MUC || 'ultra'));
await p.waitForFunction('window.GAME&&GAME.ready', { timeout: 120000 });
await p.evaluate(() => {
  const G = GAME;
  localStorage.clear();
  G.start(true);
  G.ui.toast = () => {};
  document.body.classList.add('bare');
  G.flow = 0;
  G.free = true;
  G.hero.place(100, -60, 0, .3);
});
const shot = async (i, label) => {
  const f = `build/shots/${name}-${i}.jpg`;
  await p.screenshot({ path: f, type: 'jpeg', quality: 92 });
  console.log(f, label);
};
for (const [i, [label, hour, pos, yaw, pitch, sky]] of VIEWS.entries()) {
  if (pickd && !pickd.includes(i + 1)) continue;
  await p.evaluate((hour, pos, yaw, pitch, sky) => {
    const V = GAME.V;
    Object.assign(V, { hour, yaw, pitch, fov: 58 / 57.3 });
    V.pos = pos;
    Object.assign(GAME.opt, { cl: .3, gray: 0, wet: 0, rain: 0, mist: 0 }, sky);
  }, hour, pos, yaw, pitch, sky);
  await wait(1200);
  await p.waitForFunction(() => GAME.W.left === 0 && !GAME.W.done.length, { timeout: 30000 }).catch(() => 0);
  await wait(900);
  await shot(i + 1, label);
}
if (!pickd || pickd.includes(10)) {
  // lái xe thật bằng phím, chụp lúc đang chạy nhanh
  await p.evaluate(() => {
    const G = GAME, h = G.hero;
    G.free = false;
    document.body.classList.remove('bare');
    G.V.hour = 9.5;
    G.sky.set('nang');
    G.sky.r = G.sky.wet = 0;
    const P = G.way0(-126, -256, -430, -40), a = P[1], c = P[3], r = window.r = G.town.add('sport', a[0], a[1], Math.atan2(c[0] - a[0], c[1] - a[1]), [.62, .06, .015]);
    r.keep = 1;
    h.place(r.x, r.z, 0, 0);
    h.cy = r.yaw;
    h.board(r);
    h.go.ph = 1;
    let i = 0;
    const f = () => {
      const K = G.K;
      while (i < P.length - 1 && Math.hypot(P[i][0] - r.x, P[i][1] - r.z) < 6 + Math.abs(r.v) * .45) i++;
      const d = Math.atan2(P[i][0] - r.x, P[i][1] - r.z) - r.yaw, al = Math.atan2(Math.sin(d), Math.cos(d)), v = Math.abs(al) > .5 ? 7 : 30;
      K.KeyW = r.v < v ? 1 : 0;
      K.KeyS = r.v > v + 3 ? 1 : 0;
      K.KeyA = al > .06 ? 1 : 0;
      K.KeyD = al < -.06 ? 1 : 0;
      r.hp = 100;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await p.waitForFunction('r.v>24', { timeout: 25000 }).catch(() => 0);
  await shot(10, 'đang lái xe');
}
await b.close();
if (errs.length) {
  console.log('LỖI TRANG', [...new Set(errs)].slice(0, 4));
  process.exit(1);
}
