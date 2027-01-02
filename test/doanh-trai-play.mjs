import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { campPoint } from '../src/camp.js';
const touch = process.argv.includes('--touch');

const browser = await puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox', '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--force_high_performance_gpu', '--use-angle=d3d11'] });
let page;
try {
  const p = await browser.newPage(), errors = [], wait = ms => new Promise(r => setTimeout(r, ms));
  page = p;
  p.on('pageerror', e => { errors.push(e.message); console.error('PAGEERROR', e.message); });
  await p.setViewport({ width: touch ? 932 : 1440, height: touch ? 430 : 900, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
  if (touch) await p.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');
  await p.goto(pathToFileURL(path.resolve('build/game.html')).href + '#q=high');
  await p.waitForFunction(() => window.GAME?.ready, { timeout: 120000 });
  await p.evaluate(() => { GAME.start(true, 'Thử doanh trại'); GAME.flow = 0; GAME.ui.act('spots'); GAME.V.hour = 10; });
  await p.type('#spot-search', 'doanh trai');
  await p.waitForSelector('#spots .spot:not([hidden])', { visible: true });
  assert.match(await p.$eval('#spots .spot:not([hidden])', e => e.closest('details').querySelector('summary').textContent), /Bình Thủy/);
  await p.click('#spots .spot:not([hidden])');
  await wait(4500);
  await p.waitForFunction(() => GAME.W.marksReady && GAME.camp.tanks.length === 2);
  // Use actual movement through the gate and armoury door.
  const walk = async (u, v, distance = 1) => {
    const target = campPoint(u, v);
    await p.evaluate(target => { const h = GAME.hero; h.cy = h.yaw = Math.atan2(target[0] - h.x, target[1] - h.z); }, target);
    await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft');
    try { await p.waitForFunction(([x, z, d]) => Math.hypot(GAME.hero.x - x, GAME.hero.z - z) < d, { timeout: 14000, polling: 40 }, [...target, distance]); }
    finally { await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft'); }
  };
  await walk(0, -18, 1.5);
  await p.evaluate(pos => GAME.P.put(...pos, 0, -.08), campPoint(44, -80));
  await walk(44, -95, .55);
  await wait(150);
  console.log('Đến kho', await p.evaluate(() => ({ option: GAME.camp.option(), pos: [GAME.hero.x, GAME.hero.y, GAME.hero.z], air: GAME.hero.air, ui: GAME.ui.open })));
  if (touch) await p.tap('#touch-interact'); else await p.keyboard.press('KeyE');
  await p.waitForFunction(() => GAME.camp.inventory.rifle && GAME.camp.inventory.ammo === 60);
  if (touch) await p.tap('#touch-punch');
  else { await p.keyboard.down('KeyJ'); await wait(150); await p.keyboard.up('KeyJ'); }
  await p.waitForFunction(() => GAME.camp.inventory.ammo < 60);
  if (touch) { await p.waitForSelector('#touch-weapon', { visible: true }); await p.tap('#touch-weapon'); }
  else await p.keyboard.press('KeyU');
  assert.equal(await p.evaluate(() => GAME.camp.equipped), false);
  await p.evaluate(() => { GAME.cops.clear(1); for (const m of GAME.camp.guards) { m.st = 'stay'; m.foe = false; } const r = GAME.camp.tanks[0]; const a = r.at(r.K.C.w + .55, 0, .52); GAME.P.put(a[0], a[2], r.yaw, -.1, a[1]); GAME.hero.hood = 2; });
  await p.keyboard.press('KeyF');
  await p.waitForFunction(() => !!GAME.heist.pk);
  // Hit the real lock minigame's timing window for every pin.
  for (let pin = 0; pin < 4; pin++) {
    await p.waitForFunction(() => !GAME.heist.pk || GAME.heist.pk.t > .3 && Math.abs(GAME.heist.pk.x - GAME.heist.pk.c) < GAME.heist.pk.w * .18, { polling: 10 });
    if (!await p.evaluate(() => !!GAME.heist.pk)) break;
    await p.keyboard.press('KeyF');
    await wait(80);
  }
  await p.waitForFunction(() => GAME.hero.st === 'ride', { timeout: 14000 });
  assert.equal(await p.evaluate(() => [...GAME.V.pos, ...GAME.hero.ride.M].every(Number.isFinite)), true, 'Góc nhìn từ ô tô không được làm hỏng camera xe tăng');
  fs.mkdirSync('build/shots', { recursive: true });
  await wait(600);
  await p.screenshot({ path: 'build/shots/doanh-trai-xe-tang.jpg', type: 'jpeg', quality: 90 });
  await p.keyboard.down('KeyW'); await wait(1500); await p.keyboard.up('KeyW');
  assert(await p.evaluate(() => GAME.hero.ride.kind === 'tank' && GAME.hero.ride.v > 1));
  await p.keyboard.down('Space'); await wait(1800); await p.keyboard.up('Space');
  await p.keyboard.press('KeyF');
  await p.waitForFunction(() => GAME.hero.st === 'foot', { timeout: 15000 });
  assert.equal(await p.evaluate(() => GAME.camp.tanks[0].theftReported), true);
  fs.mkdirSync('build/shots', { recursive: true });
  // Review the new geometry under all required lighting conditions.
  for (const [label, hour, weather] of [['nang', 10, 'nang'], ['may', 12, 'may'], ['mua', 15, 'mua'], ['chieu', 17.4, 'nang'], ['dem', 21, 'nang']]) {
    await p.evaluate(({ hour, weather, pos, target }) => {
      GAME.free = true; GAME.V.hour = hour; GAME.sky.set(weather); document.body.classList.add('bare');
      Object.assign(GAME.opt, { rain: weather === 'mua' ? 1 : 0, wet: weather === 'mua' ? 1 : 0, gray: weather === 'mua' ? 1 : weather === 'may' ? .42 : 0, cl: weather === 'nang' ? .12 : .95 });
      GAME.V.pos = [pos[0], 35, pos[1]]; GAME.V.yaw = Math.atan2(target[0] - pos[0], target[1] - pos[1]); GAME.V.pitch = -.26;
    }, { hour, weather, pos: campPoint(85, 43), target: campPoint(0, -75) });
    await wait(1500); await p.screenshot({ path: `build/shots/doanh-trai-${label}.jpg`, type: 'jpeg', quality: 88 });
  }
  await p.evaluate(({ pos, target }) => { GAME.V.pos = [pos[0], 1.8, pos[1]]; GAME.V.yaw = Math.atan2(target[0] - pos[0], target[1] - pos[1]); GAME.V.pitch = -.02; GAME.V.hour = 10; Object.assign(GAME.opt, { rain: 0, wet: 0, gray: 0, cl: .12 }); }, { pos: campPoint(44, -87), target: campPoint(44, -104) });
  await wait(1800); await p.screenshot({ path: 'build/shots/doanh-trai-kho.jpg', type: 'jpeg', quality: 90 });
  assert.deepEqual(errors, []);
  console.log('PASS: tìm địa điểm, đi qua cổng và cửa kho, lấy/bắn/cất súng, bẻ khóa F, lái/dừng/xuống xe tăng; 7 ảnh và không có pageerror. Cảm ứng:', touch);
} catch (error) {
  if (page) {
    console.error(await page.evaluate(() => ({ st: GAME.hero.st, hp: GAME.hero.hp, busy: GAME.busy, intro: GAME.intro, free: GAME.free, ui: GAME.ui.open, mode: GAME.P.mode, input: GAME.I, inv: GAME.camp.inventory, equipped: GAME.camp.equipped, cooldown: GAME.camp.cooldown, lock: GAME.heist.pk && { n: GAME.heist.pk.n, miss: GAME.heist.pk.miss }, pos: [GAME.hero.x, GAME.hero.y, GAME.hero.z] })));
    await page.screenshot({ path: 'build/shots/doanh-trai-error.jpg', type: 'jpeg' });
  }
  throw error;
} finally { await browser.close(); }
