import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import puppeteer from 'puppeteer-core';

const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', gz: 'application/gzip' };
const stage = new URL('../build/vercel-online/public/', import.meta.url);
let server;
const origin = process.argv[2]?.replace(/\/$/, '') || await (async () => {
  server = createServer(async (req, res) => {
    const file = req.url === '/' ? 'index.html' : req.url.slice(1);
    if (file !== 'index.html' && !/^assets\/[\w-]+\.(js|gz|bin|mp4)$/.test(file)) return res.writeHead(404).end();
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
  await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2.5 });
  await page.evaluateOnNewDocument(() => {
    window.DecompressionStream = undefined;
    window.createImageBitmap = undefined;
    window.OffscreenCanvas = undefined;
    CanvasRenderingContext2D.prototype.roundRect = undefined;
  });
  await page.setRequestInterception(true);
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/assets/')) requests.push(path);
    if (path.startsWith('/assets/city-') && ++mapRequests === 1) return request.abort();
    return request.continue();
  });
  const response = await page.goto(origin, { timeout: 90000 });
  assert.ok((await response.buffer()).length < 600_000, 'The entry page should not contain embedded game assets');
  await waitReady();
  assert.equal(mapRequests, 2, 'The first failed map request should be retried');
  assert.deepEqual(await page.evaluate(() => [GAME.touchy, GAME.R.qn, GAME.R.ts, GAME.W.w.length]), [true, 'low', 256, 1]);
  assert.ok(requests.some(path => path.startsWith('/assets/people-')));
  assert.ok(requests.every(path => !/^\/assets\/(sound|film)-/.test(path)), 'Media should wait until play');
  await page.waitForSelector('#load', { hidden: true });
  await page.type('#player-name', 'Thử di động');
  await page.tap('#go-in');
  await page.waitForSelector('#stick', { visible: true });
  await page.waitForFunction(() => !GAME.intro && GAME.sound.ready, { timeout: 60000 });
  assert.ok(requests.some(path => path.startsWith('/assets/sound-')));

  await page.$eval('#view', canvas => canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true })));
  await page.waitForSelector('#sorry', { visible: true });
  await page.tap('#sorry button');
  await page.waitForFunction(() => location.hash.includes('safe=1') && window.GAME?.ready && GAME.R.ts === 128, { timeout: 120000 });
  assert.deepEqual(errors, []);
  console.log('Mobile startup: download retry, browser fallbacks, touch play, delayed audio, and light graphics recovery passed.');
} finally {
  if (browser) await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
}
