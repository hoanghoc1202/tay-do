// Real browser smoke test and review screenshots for the district expansion.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.log('PAGE ERROR', e.message); });
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(pathToFileURL(path.resolve('build/game.html')).href + '#q=low');
  await page.waitForFunction(() => window.GAME?.ready, { timeout: 90000 });
  await page.waitForSelector('#load', { hidden: true });
  await page.evaluate(() => { GAME.sound.open = async () => {}; GAME.start(false, 'Người kiểm tra'); GAME.ui.act('spots'); });
  const names = await page.$$eval('#spots button b', elements => elements.map(e => e.textContent));
  for (const name of ['Chợ nổi Cái Răng', 'Cảng Cái Cui', 'Ba Láng', 'Thường Thạnh', 'Cầu Cái Chanh', 'Nam A Bank Cần Thơ']) assert.ok(names.includes(name));
  await page.evaluate(() => {
    [...document.querySelectorAll('#spots button')].find(b => b.querySelector('b')?.textContent === 'Cầu Cái Chanh').click();
  });
  assert.ok(await page.evaluate(() => GAME.hero.z > 8000), 'Southern destination was not reached through the UI');
  fs.mkdirSync('build/shots', { recursive: true });
  for (const [id, x, y, z, targetX, targetZ, hour = 8, targetY = 12] of [
    ['hung-phu-nam-a-bank', -671, 2.3, 1740, -635, 1658, 8, 23],
    ['hung-phu-nam-a-ly-thai-to', -580, 2.3, 1704, -633, 1660, 8, 23],
    ['hung-phu-nam-a-aerial', -732, 85, 1756, -621, 1648, 8, 15],
    ['hung-phu-nam-a-night', -671, 9, 1740, -635, 1658, 19.4, 23],
    ['hung-phu-streets', -260, 38, 1770, -250, 1590],
    ['cai-rang-market', -4435, 45, 3315, -4604, 3151],
    ['cai-rang-ba-lang', -5010, 48, 6685, -5120, 6575],
    ['cai-rang-south', -2780, 48, 8430, -2890, 8330],
    ['cai-rang-port', 5070, 80, 5920, 5240, 5750]
  ].filter(shot => !process.argv[2] || shot[0].includes(process.argv[2]))) {
    await page.evaluate(({ x, y, z, targetX, targetZ, hour, targetY }) => {
      if (y < 3 && GAME.W.hit(x, z, .2, y)) throw Error('Street review camera is inside an obstruction');
      GAME.free = true; GAME.ui.panel(null); GAME.flow = false; GAME.V.hour = hour;
      GAME.P.fly(x, y, z, Math.atan2(targetX - x, targetZ - z), -Math.atan2(y - targetY, Math.hypot(targetX - x, targetZ - z)));
      GAME.W.t0 = 0;
    }, { x, y, z, targetX, targetZ, hour, targetY });
    await page.waitForFunction(() => {
      const t = GAME.city.tileOf(GAME.V.pos[0], GAME.V.pos[2]);
      return GAME.W.T.get(t)?.[0] && GAME.W.left < 8;
    }, { timeout: 60000 });
    await new Promise(resolve => setTimeout(resolve, 900));
    await page.evaluate(() => GAME.ui.tick(performance.now() + 1000));
    await page.screenshot({ path: 'build/shots/' + id + '.png' });
    console.log(id, await page.evaluate(() => ({ fps: Math.round(GAME.fps), tiles: GAME.W.T.size, boats: GAME.city.caiRang.boats.length })));
  }
  assert.equal(await page.evaluate(() => GAME.W.mask.length === GAME.city.NX * GAME.city.NZ && GAME.R.maskWidth === GAME.city.NX && GAME.R.maskHeight === GAME.city.NZ), true, 'Expanded terrain mask does not match the map');
  assert.equal(await page.evaluate(() => GAME.R.gl.getError()), 0, 'WebGL error while rendering the extended map');
  await page.evaluate(() => { GAME.ui.panel('map'); GAME.ui.bx = -2900; GAME.ui.bz = 4900; GAME.ui.bk = .105; GAME.ui.drawBig(); });
  await page.screenshot({ path: 'build/shots/cai-rang-map.png' });
  assert.deepEqual(errors, []);
  console.log('Cái Răng: đi bằng giao diện tới phía nam, kiểm tra Hưng Phú / Nam Á Bank ngày đêm và bản đồ không có lỗi JavaScript hoặc WebGL.');
} finally { await browser.close(); }
