import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';

let server;
const origin = process.argv[2]?.replace(/\/$/, '') || await (async () => {
  server = (await import('../api/online.mjs')).default;
  const html = await readFile(new URL('../build/game.html', import.meta.url));
  server.prependListener('request', (request, response) => {
    if (request.url === '/') response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${server.address().port}`;
})();
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
});
const wait = (p, fn, ...args) => p.waitForFunction(fn, { timeout: 20000 }, ...args);

try {
  const errors = [];
  const open = async (mobile) => {
    const ctx = await browser.createBrowserContext();
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.stack || e.message));
    await p.setViewport(mobile
      ? { width: 870, height: 278, isMobile: true, hasTouch: true, deviceScaleFactor: 2.5, isLandscape: true }
      : { width: 960, height: 640 });
    await p.goto(origin + '/#q=low', { timeout: 90000 });
    await p.waitForFunction(() => window.GAME?.ready, { timeout: 120000 });
    await p.waitForSelector('#load', { hidden: true });
    return p;
  };
  const player = await open(true);
  const guest = await open(false);
  assert.equal(await player.evaluate(() => GAME.touchy), true);
  await player.tap('.look-options summary');
  await player.select('#online-look-start select:nth-child(1)', '5');
  await player.evaluate(() => document.querySelector('.look-options').open = false);
  await player.tap('#go-online');
  await guest.click('#go-online');
  await Promise.all([player, guest].map(p => wait(p, () => GAME.online.active && GAME.online.players.size >= 1)));
  const id = await player.evaluate(() => GAME.online.id);
  await wait(guest, id => GAME.online.players.get(id)?.model.mesh === 'nu4', id);
  assert.equal(await player.evaluate(() => GAME.hero.onlineMesh), 'nu4');
  const checkLayout = () => {
    const selectors = ['#place', '#mini', '#vit', '#day', '#online-hud', '#stick', '#lift', '#menu'];
    const rects = selectors.map(selector => [selector, document.querySelector(selector).getBoundingClientRect()]);
    return rects.flatMap(([name, a], i) => rects.slice(i + 1)
      .filter(([, b]) => a.x < b.right && a.right > b.x && a.y < b.bottom && a.bottom > b.y)
      .map(([other]) => name + '/' + other));
  };
  assert.deepEqual(await player.evaluate(checkLayout), [], 'Landscape HUD overlaps');

  const position = await player.evaluate(() => {
    const G = GAME;
    // Put an empty, locally simulated car on a clear stretch of road, facing along it.
    const road = G.city.E.find(e => G.city.names[e.name] === 'Võ Văn Tần' && e.hw > 4 && e.L > 100 && e.x[0] > -150 && e.x[0] < -100);
    if (!road) throw Error('Driving test road unavailable');
    const x = (road.x[0] + road.x[1]) / 2, z = (road.z[0] + road.z[1]) / 2;
    const yaw = Math.atan2(road.x[1] - road.x[0], road.z[1] - road.z[0]);
    G.P.put(x + Math.cos(yaw) * 1.6, z - Math.sin(yaw) * 1.6, yaw);
    const car = G.town.add('sedan', x, z, yaw, [.25, .52, .85]);
    car.locked = true;
    return [x, z];
  });
  await guest.evaluate(([x, z]) => GAME.P.put(x, z - 10, 0), position);
  await wait(player, () => document.querySelector('#touch-use').textContent === 'Cướp xe');
  await player.tap('#touch-use');
  await wait(player, () => GAME.hero.st === 'ride');
  await wait(guest, id => GAME.online.players.get(id)?.ride?.kind === 'sedan', id);
  await player.waitForSelector('#touch-gas', { visible: true });
  const gas = await player.$('#touch-gas');
  const bounds = await gas.boundingBox();
  const press = await player.touchscreen.touchStart(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  try {
    await wait(player, () => GAME.hero.ride.v > .6);
    await wait(guest, id => GAME.online.players.get(id)?.target.ride?.[1] > .5, id);
  } finally {
    await press.end();
  }
  await wait(player, () => GAME.I.jgas === 0);
  await player.tap('#touch-use');
  await wait(player, () => GAME.hero.st === 'foot');
  await wait(guest, id => !GAME.online.players.get(id)?.target.ride, id);
  await player.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2.5 });
  await player.waitForSelector('#touch-use', { visible: true });
  assert.deepEqual(await player.evaluate(checkLayout), [], 'Portrait HUD overlaps');
  await player.tap('#menu [data-act="set"]');
  await player.tap('#online-look-panel summary');
  await player.select('#online-look-settings label:nth-child(2) select', '4');
  await wait(guest, id => GAME.online.players.get(id)?.look[1] === 4, id);
  await player.tap('#menu [data-act="set"]');
  assert.deepEqual(await player.evaluate(() => JSON.parse(localStorage.getItem('taydo.online.look')).slice(0, 2)), [5, 4]);
  assert.equal(await player.evaluate(() => localStorage.getItem('taydo.save')), null);
  assert.deepEqual(errors, []);
  assert.equal(await player.evaluate(() => GAME.R.gl.getError()), 0);
  await player.screenshot({ path: 'build/shots/mobile-portrait.png' });
  console.log('Mobile ngang/dọc: HUD, lái xe bằng chạm và đổi ngoại hình đã đồng bộ sang máy khác.');
} finally {
  await browser.close();
  if (server) server.close();
}
