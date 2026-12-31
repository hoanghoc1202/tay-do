// Run the deployed build on a PC, including a network that cuts off large responses.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import puppeteer from 'puppeteer-core';

const remote = process.argv[2], ranges = new Map();
let server, retried = false;
const origin = remote || await (async () => {
  const root = new URL('../build/vercel-online/public/', import.meta.url);
  server = createServer(async (req, res) => {
    const file = req.url === '/' ? 'index.html' : req.url.slice(1);
    if (file !== 'index.html' && !/^assets\/[\w-]+\.(js|gz|bin|mp4|woff2?)$/.test(file)) return res.writeHead(404).end();
    try {
      const data = await readFile(new URL(file, root));
      const type = file.endsWith('.html') ? 'text/html; charset=utf-8' : file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream';
      const range = /^bytes=(\d+)-(\d+)$/.exec(req.headers.range || '');
      if (!range) {
        res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length });
        // Reproduce the observed interrupted transfers; smaller requests work.
        if (data.length > 192 * 1024) { res.write(data.subarray(0, 192 * 1024)); return setTimeout(() => res.destroy(), 50); }
        return res.end(data);
      }
      const start = +range[1], end = Math.min(+range[2], data.length - 1);
      ranges.set(file, (ranges.get(file) || 0) + 1);
      if (!retried && file.startsWith('assets/city-') && start > 0) { retried = true; return res.writeHead(503).end(); }
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${data.length}` }).end(data.subarray(start, end + 1));
    } catch { res.writeHead(404).end(); }
  });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  return `http://127.0.0.1:${server.address().port}`;
})();
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setViewport({ width: 1365, height: 768 });
  await page.goto(origin + '/#q=low', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => window.GAME?.ready, { timeout: 120000 });
  await page.waitForSelector('#load', { hidden: true });
  assert.equal(await page.evaluate(() => GAME.touchy), false);
  await page.type('#player-name', 'Thử PC'); await page.click('#go-in');
  await page.waitForFunction(() => !GAME.intro && GAME.clock > 2, { timeout: 30000 });
  await page.waitForFunction(() => GAME.W.w.every(w => w.ok), { timeout: 30000 });
  assert.equal(await page.evaluate(() => GAME.W.w.some(w => w.local)), false, 'Downloaded Blob workers should run normally');
  assert.equal(await page.$eval('#sorry', e => e.hidden), true);
  assert.deepEqual(errors, []);
  if (!remote) {
    for (const name of ['game', 'worker', 'city', 'people']) assert([...ranges].some(([file, n]) => file.startsWith('assets/' + name + '-') && n > 1), name + ' should use multiple small ranges');
    assert(retried, 'The interrupted chunk should be retried');
  }
  await page.screenshot({ path: 'build/shots/web-start-pc.png' });
  console.log('PC web startup: menu, enter play, no page errors' + (remote ? ' on production' : ', range-only network and chunk retry') + ' PASS');
} finally { await browser.close(); if (server) await new Promise(resolve => server.close(resolve)); }
