// Pass two URLs to exercise separate server instances sharing Redis.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';

const urls = process.argv.slice(2);
let server;
if (!urls.length) {
  server = (await import('../api/online.mjs')).default;
  const build = await readFile(new URL('../build/game.html', import.meta.url));
  server.prependListener('request', serveGame);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  urls.push(`http://127.0.0.1:${server.address().port}`);
  function serveGame(request, response) {
    if (request.url !== '/') return;
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(build);
  }
}

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
});
try {
  const errors = [];
  const open = async (url, name) => {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewport({ width: 1000, height: 650 });
    await page.goto(url + '#q=low', { timeout: 90000 });
    await page.waitForFunction(() => window.GAME?.ready, { timeout: 120000 });
    if (name) await page.type('#player-name', name);
    await page.click('#go-online');
    await page.waitForFunction(() => GAME.online.active, { timeout: 20000 });
    assert.equal(await page.evaluate(() => localStorage.getItem('taydo.save')), null);
    return page;
  };
  const first = await open(urls[0], 'Thiên thử');
  const second = await open(urls[1] || urls[0]);
  const [firstId, secondId] = await Promise.all([first, second].map(p => p.evaluate(() => GAME.online.id)));
  const waitForPeer = (page, id) => page.waitForFunction(id => GAME.online.players.has(id), { timeout: 20000 }, id);
  await Promise.all([waitForPeer(first, secondId), waitForPeer(second, firstId)]);
  assert.match(await first.$eval('#online-hud', el => el.textContent), /2 người/);
  assert.equal(await second.evaluate(id => GAME.online.players.get(id).name, firstId), 'Thiên thử');

  const old = await first.evaluate(() => [GAME.hero.x, GAME.hero.z]);
  await first.keyboard.down('KeyW');
  await first.waitForFunction(([x, z]) => Math.hypot(GAME.hero.x - x, GAME.hero.z - z) > 1, { timeout: 12000 }, old);
  await first.keyboard.up('KeyW');
  await second.waitForFunction((id, [x, z]) => {
    const other = GAME.online.players.get(id);
    return other && Math.hypot(other.x - x, other.z - z) > .8;
  }, { timeout: 12000 }, firstId, old);

  await first.evaluate(() => GAME.online.socket.close());
  await first.waitForFunction(id => GAME.online.id && GAME.online.id !== id, { timeout: 20000 }, firstId);
  const newId = await first.evaluate(() => GAME.online.id);
  await waitForPeer(second, newId);
  await second.waitForFunction(id => !GAME.online.players.has(id), { timeout: 15000 }, firstId);
  await first.click('#online-hud button');
  await first.waitForFunction(() => window.GAME?.ready && GAME.intro && !GAME.online.active, { timeout: 120000 });
  await second.waitForFunction(id => !GAME.online.players.has(id), { timeout: 15000 }, newId);
  assert.equal(await first.evaluate(() => localStorage.getItem('taydo.save')), null);
  assert.equal(await second.evaluate(() => GAME.R.gl.getError()), 0);
  assert.deepEqual(errors, []);
  console.log('Hai trình duyệt vào chung phòng, thấy tên và di chuyển, kết nối lại, rời phòng và giữ riêng bàn chơi đơn.');
} finally {
  await browser.close();
  if (server) server.close();
}
