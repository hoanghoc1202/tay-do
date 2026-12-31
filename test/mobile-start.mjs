import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import puppeteer from 'puppeteer-core';

const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', gz: 'application/gzip', woff: 'font/woff', woff2: 'font/woff2' };
const stage = new URL('../build/vercel-online/public/', import.meta.url);
let server;
const iphone = process.argv.includes('--iphone');
const stalled = process.argv.includes('--stalled-audio');
const origin = process.argv.slice(2).find(arg => arg.startsWith('http'))?.replace(/\/$/, '') || await (async () => {
  server = createServer(async (req, res) => {
    const file = req.url === '/' ? 'index.html' : req.url.slice(1);
    if (file !== 'index.html' && !/^assets\/[\w-]+\.(js|gz|bin|mp4|woff2?)$/.test(file)) return res.writeHead(404).end();
    try {
      const bytes = await readFile(new URL(file, stage));
      res.writeHead(200, { 'Content-Type': types[file.split('.').pop()] || 'application/octet-stream' }).end(bytes);
    } catch { res.writeHead(404).end(); }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return `http://127.0.0.1:${server.address().port}`;
})();

let browser;
try {
  browser = await puppeteer.launch({
    executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
  });
  const page = await browser.newPage(), errors = [], requests = [];
  const waitReady = () => page.waitForFunction(() => window.GAME?.ready, { timeout: 120000 });
  let mapRequests = 0;
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewport(iphone
    ? { width: 430, height: 932, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }
    : { width: 390, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2.5 });
  if (iphone) await page.setUserAgent({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1' });
  await page.evaluateOnNewDocument(() => {
    window.DecompressionStream = undefined;
    window.createImageBitmap = undefined;
    window.OffscreenCanvas = undefined;
    CanvasRenderingContext2D.prototype.roundRect = undefined;
  });
  if (iphone) await page.evaluateOnNewDocument(() => {
    const proto = AudioContext.prototype, decode = proto.decodeAudioData;
    proto.decodeAudioData = function (bytes, ...args) {
      if (new DataView(bytes).getUint32(0) === 0x4f676753) return Promise.reject(new DOMException('Ogg is not supported', 'EncodingError'));
      return decode.call(this, bytes, ...args);
    };
  });
  if (stalled) await page.evaluateOnNewDocument(() => {
    AudioContext.prototype.resume = () => new Promise(() => {});
  });
  await page.setRequestInterception(true);
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/assets/')) requests.push(path);
    if (path.startsWith('/assets/city-') && ++mapRequests === 1) return request.abort();
    return request.continue();
  });
  const response = await page.goto(origin, { timeout: 90000 });
  assert.ok((await response.buffer()).length < 80_000, 'The entry page should not contain embedded fonts or game assets');
  await waitReady();
  assert.ok(mapRequests >= 2, 'The first failed map request should be retried');
  assert.deepEqual(await page.evaluate(() => [GAME.touchy, GAME.R.qn, GAME.R.ts, GAME.W.w.length]), [true, 'low', iphone ? 128 : 256, 1]);
  if (iphone) assert.deepEqual(await page.evaluate(() => [GAME.R.q.sm, GAME.R.q.r1, GAME.R.topSize]), [512, 600, 512]);
  assert.ok(requests.some(path => path.startsWith('/assets/people-')));
  assert.ok(requests.every(path => !/^\/assets\/(sound|film)-/.test(path)), 'Media should wait until play');
  await page.waitForSelector('#load', { hidden: true });
  await page.type('#player-name', 'Thử di động');
  await page.tap('#go-in');
  await page.waitForSelector('#stick', { visible: true });
  await page.waitForFunction(iphone => !GAME.intro && (iphone || GAME.sound.ready), { timeout: 60000 }, iphone);
  if (iphone) {
    assert.equal(await page.evaluate(() => GAME.sound.ctx), undefined, 'iPhone should enter play without starting native audio');
    assert.ok(!requests.some(path => path.startsWith('/assets/sound-')), 'iPhone must not fetch audio during entry');
    assert.equal(await page.evaluate(() => GAME.R.q.dyn), 512);
    await page.evaluate(() => GAME.ui.panel('set'));
    await page.tap('#enable-audio');
    if (stalled) {
      await page.waitForFunction(() => document.querySelector('#enable-audio').textContent === 'Thử bật lại âm thanh', { timeout: 15000 });
      assert.equal(await page.evaluate(() => GAME.sound.ctx), undefined);
    } else await page.waitForFunction(() => GAME.sound.ready, { timeout: 60000 });
    await page.evaluate(() => GAME.ui.panel(null));
  }
  assert.equal(requests.some(path => path.startsWith('/assets/sound-')), !stalled);
  if (iphone) {
    assert.equal(await page.evaluate(() => GAME.sound.L.song === undefined), true);
    await page.evaluate(() => {
      window.sizes = 0;
      const canvas = document.querySelector('#view');
      new MutationObserver(entries => { window.sizes += entries.length; }).observe(canvas, { attributeFilter: ['width', 'height'] });
    });
  }
  await page.waitForFunction(clock => GAME.clock > clock + 1, {}, await page.evaluate(() => GAME.clock));
  assert.deepEqual(errors.slice(0, 3), []);
  if (iphone) assert.equal(await page.evaluate(() => window.sizes), 0, 'Canvas should keep its backing size between frames');

  if (iphone) {
    await page.evaluate(() => localStorage.setItem('taydo.ios-starting', 'true'));
    await page.reload();
    await waitReady();
    await page.waitForSelector('#load', { hidden: true });
    assert.equal(await page.evaluate(() => GAME.recovered && GAME.safe), true, 'Interrupted play should recover automatically');
    assert.match(await page.$eval('#intro-story', e => e.textContent), /Lần vào trước bị gián đoạn/);
    assert.ok(await page.$eval('#enable-audio', e => e.disabled));
    await page.tap('#go-in');
    await page.waitForSelector('#stick', { visible: true });
    assert.equal(await page.evaluate(() => GAME.sound.ctx), undefined);
  }

  await page.$eval('#view', canvas => canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true })));
  await page.waitForSelector('#sorry', { visible: true });
  await page.tap('#sorry button');
  await page.waitForFunction(() => location.hash.includes('safe=1') && window.GAME?.ready && GAME.R.ts === 128, { timeout: 120000 });
  await page.waitForSelector('#load', { hidden: true });
  await page.tap('#go-in');
  await page.waitForSelector('#stick', { visible: true });
  assert.equal(await page.evaluate(() => GAME.sound.ctx), undefined, 'Safe mode should start without audio');
  assert.deepEqual(errors, []);
  console.log('Mobile startup: download retry, browser fallbacks, touch play, delayed audio, and light graphics recovery passed.');
} finally {
  if (browser) await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
}
