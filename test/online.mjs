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

  const enter = async (page, building) => {
    await page.evaluate(building => {
      const { mall, hero } = GAME;
      mall.quit();
      const visit = mall.visits.sites.find(s => s.id === building);
      if (visit) {
        mall.visits.wait = 0;
        hero.place(...visit.P(0, 1.4), Math.atan2(-visit.fx, -visit.fz), .2);
      } else {
        const [x, z, yaw] = mall.out();
        mall.wait = 0;
        hero.place(x - 2.4 * Math.sin(yaw), z - 2.4 * Math.cos(yaw), yaw + Math.PI, .15);
      }
    }, building);
    await page.waitForFunction(building => GAME.online.room()?.startsWith(building + ':') && !GAME.busy, { timeout: 30000 }, building);
  };
  const outsideRoom = (page, id) => page.waitForFunction(id => !GAME.online.players.has(id), { timeout: 20000 }, id);
  const pickBankFloor = async page => {
    await page.evaluate(() => {
      const V = GAME.mall.visits, p = V.current.poi.find(p => p.id === 'lift');
      GAME.hero.place(...V.site.P(p.u, p.v), 0, V.site.y(0));
      GAME.interact();
      const floor = V.buttons?.find(button => button.textContent.includes('Tầng 9 · SystemEXE'));
      if (!floor) throw Error('Thiếu thang máy tầng 9 trong chế độ nhiều người chơi');
      floor.click();
    });
    await page.waitForFunction(() => GAME.online.room() === 'bank:8' && !GAME.busy, { timeout: 20000 });
  };
  await enter(first, 'hotel');
  await outsideRoom(second, firstId);
  await enter(second, 'hotel');
  await waitForPeer(second, firstId);
  await enter(first, 'bank');
  await outsideRoom(second, firstId);
  await enter(second, 'bank');
  await waitForPeer(first, secondId);
  await pickBankFloor(first);
  await outsideRoom(second, firstId);
  await pickBankFloor(second);
  await waitForPeer(first, secondId);
  assert.equal(await first.evaluate(id => GAME.online.players.get(id).target.room, secondId), 'bank:8');
  const duelPosition = (page, right) => page.evaluate(right => {
    const V = GAME.mall.visits, s = V.current.s, u = right ? 7.67 : 6.65, v = -8.80;
    const [x, z] = s.P(u, v), [tx, tz] = s.P(right ? 6.65 : 7.67, v);
    GAME.hero.place(x, z, Math.atan2(tx - x, tz - z), s.y(V.k));
    return [x, z];
  }, right);
  const [left, right] = await Promise.all([duelPosition(first, false), duelPosition(second, true)]);
  const readyToFight = (page, id, [x, z]) => page.waitForFunction((id, x, z) => {
    const p = GAME.online.players.get(id)?.target;
    return p?.foot && Math.hypot(p.x - x, p.z - z) < .15;
  }, { timeout: 12000 }, id, x, z);
  await Promise.all([readyToFight(first, secondId, right), readyToFight(second, firstId, left)]);
  const blow = async (key, hp) => {
    await first.keyboard.down(key);
    try {
      await second.waitForFunction(old => GAME.hero.hp < old, { timeout: 12000 }, hp);
    } finally {
      await first.keyboard.up(key);
    }
    return second.evaluate(() => GAME.hero.hp);
  };
  const hp0 = await second.evaluate(() => GAME.hero.hp);
  const hp1 = await blow('KeyJ', hp0);
  assert.equal(hp0 - hp1, 9, 'J phải gây sát thương khi đấm trúng');
  await second.keyboard.down('KeyL');
  try {
    await first.waitForFunction(id => GAME.online.players.get(id)?.target.block, { timeout: 12000 }, secondId);
    const hp2 = await blow('KeyK', hp1);
    assert(hp1 - hp2 < hp0 - hp1, 'Đỡ phải giảm sát thương của cú đá');
  } finally {
    await second.keyboard.up('KeyL');
  }
  console.log('PvP: phím đấm và đá gây sát thương, đỡ giảm sát thương.');
  await enter(first, 'vincom');
  await outsideRoom(second, firstId);
  await enter(second, 'vincom');
  await waitForPeer(second, firstId);
  await first.evaluate(() => {
    const [x, z, yaw] = GAME.mall.out();
    GAME.hero.place(x - 5.2 * Math.sin(yaw), z - 5.2 * Math.cos(yaw), yaw, GAME.hero.y);
  });
  await first.waitForFunction(() => !GAME.online.room() && !GAME.busy, { timeout: 20000 });
  await second.evaluate(() => { GAME.mall.quit(); GAME.hero.place(71, -37.8, 1, .15); });
  await waitForPeer(first, secondId);
  console.log('Mường Thanh, Nam A Bank, SystemEXE tầng 9 và Vincom: vào/ra và thấy nhau đúng tầng trong phòng chung.');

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
