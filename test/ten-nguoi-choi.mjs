// node test/ten-nguoi-choi.mjs — real start screen, persistence and older saves.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files']
});
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setViewport({ width: 1280, height: 800 });
  const url = pathToFileURL(path.resolve('build/game.html')).href + '#q=low';
  let loaded = false;
  const load = async () => {
    if (loaded) await page.reload(); else await page.goto(url);
    loaded = true;
    await page.waitForFunction(() => window.GAME?.ready, { timeout: 90000 });
    await page.waitForSelector('#load', { hidden: true });
    await page.evaluate(() => { GAME.pause = true; GAME.sound.open = async () => {}; });
  };
  const field = text => page.$eval('#player-name', (input, value) => {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, text);
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('taydo.save')));

  await load();
  await page.screenshot({ path: 'build/shots/name-entry.png' });
  assert.equal(await page.$eval('#name-entry', e => e.hidden), false);
  await field('   ');
  await page.click('#go-in');
  assert.equal(await page.evaluate(() => GAME.intro), true);
  assert.equal(await page.$eval('#player-name', e => e.getAttribute('aria-invalid')), 'true');
  assert.equal(await saved(), null);
  await field('a'.repeat(25));
  await page.click('#go-in');
  assert.equal(await page.evaluate(() => GAME.intro), true);
  await field('  Thiên   Nguyễn  ');
  await page.focus('#player-name');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => GAME.intro), false);
  assert.equal((await saved()).playerName, 'Thiên Nguyễn');
  await page.evaluate(() => {
    GAME.phone.open();
    GAME.quest.dialog([['H', 'Tôi là {player}.']]);
  });
  assert.equal(await page.$eval('#ph-t', e => e.textContent), 'Điện thoại của Thiên Nguyễn');
  assert.equal(await page.$eval('#say b', e => e.textContent), 'Thiên Nguyễn');
  assert.equal(await page.$eval('#say p', e => e.textContent), 'Tôi là Thiên Nguyễn.');

  await load();
  assert.equal(await page.$eval('#name-entry', e => e.hidden), true);
  assert.equal(await page.$eval('#go-in', e => e.textContent), 'Chơi đơn · Chơi tiếp');
  await page.evaluate(() => { GAME.quest.s.money = 1234; GAME.quest.save(); });
  await page.click('#go-in');
  assert.equal((await saved()).money, 1234);
  assert.equal((await saved()).playerName, 'Thiên Nguyễn');
  await page.evaluate(() => { GAME.ui.panel('set'); GAME.quest.s.money = 1400; });
  await page.click('#return-title');
  await page.waitForFunction(() => window.GAME?.ready && GAME.intro, { timeout: 90000 });
  await page.evaluate(() => { GAME.pause = true; GAME.sound.open = async () => {}; });
  assert.equal(await page.$eval('#go-online', button => button.disabled), false);
  assert.equal((await saved()).money, 1400, 'Về menu chính phải lưu bàn chơi đơn');
  await page.click('#go-in');
  assert.equal(await page.evaluate(() => GAME.ui.spots.some(s => s.id === 'xuan-thuy-3')), false);

  // An older save asks once, retaining progress and an entered name as plain text.
  await page.evaluate(() => {
    delete GAME.quest.s.playerName;
    GAME.quest.s.done = { banh: 1 };
    GAME.quest.save();
  });
  await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true });
  await load();
  assert.equal(await page.$eval('#name-entry', e => e.hidden), false);
  await page.screenshot({ path: 'build/shots/name-entry-mobile.png' });
  assert.equal(await page.$eval('#player-name', e => e.getBoundingClientRect().right <= innerWidth), true);
  const literal = '<b>Thiên $&</b>';
  await field(literal);
  await page.click('#go-in');
  assert.equal((await saved()).money, 1400);
  assert.equal((await saved()).done.banh, 1);
  assert.equal((await saved()).playerName, literal);
  await page.evaluate(() => GAME.phone.open());
  assert.equal(await page.$eval('#ph-t', e => e.textContent), 'Điện thoại của ' + literal);
  assert.equal(await page.$eval('#ph-t', e => e.children.length), 0);

  await load();
  assert.equal(await page.$eval('#intro-story', e => e.children.length), 0);
  await page.click('#go-new');
  assert.equal((await saved()).playerName, literal);
  assert.equal((await saved()).money, 2e9);
  assert.deepEqual((await saved()).done, {});
  assert.deepEqual(errors, []);
  console.log('Tên người chơi: nhập tên, kiểm tra lỗi, Enter, lưu/tải lại, bản lưu cũ, chơi lại và hiển thị văn bản đều ổn.');
} finally {
  await browser.close();
}
