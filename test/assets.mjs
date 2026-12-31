import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { gzipSync } from 'node:zlib';
import { readAsset, inflateAsset } from '../src/assets.js';

const bytes = Uint8Array.from({ length: 850321 }, (_, i) => (i * 31 + (i >> 8)) & 255);
const packed = gzipSync(bytes), calls = new Map();
let active = 0, peak = 0;
const server = createServer((req, res) => {
  const data = req.url === '/assets/compressed.gz' ? packed : bytes;
  const match = /^bytes=(\d+)-(\d+)$/.exec(req.headers.range || '');
  const start = +(match?.[1] || 0), end = Math.min(+(match?.[2] || data.length - 1), data.length - 1);
  const key = req.url + ':' + start;
  calls.set(key, (calls.get(key) || 0) + 1);
  if (req.url === '/assets/ignored.bin') return res.writeHead(200).end(data);
  if (req.url === '/assets/bad.bin') return res.writeHead(206, { 'Content-Range': 'bytes 1-3/4' }).end('bad');
  if (start === 131072 && calls.get(key) === 1) return res.writeHead(503).end();
  active++; peak = Math.max(active, peak);
  setTimeout(() => {
    active--;
    res.writeHead(206, { 'Content-Range': `bytes ${start}-${end}/${data.length}` }).end(data.subarray(start, end + 1));
  }, 10);
});
server.listen(0, '127.0.0.1'); await once(server, 'listening');
const realFetch = globalThis.fetch;
globalThis.fetch = (url, options) => realFetch(`http://127.0.0.1:${server.address().port}${url}`, options);
try {
  assert.deepEqual(await readAsset('/assets/data.bin'), bytes);
  assert.equal(calls.get('/assets/data.bin:0'), 1, 'A failed later chunk must not restart the full download');
  assert.equal(calls.get('/assets/data.bin:131072'), 2, 'Retry only the failed chunk');
  assert(peak > 1 && peak <= 3, 'Bound simultaneous downloads');
  assert.deepEqual(await readAsset('/assets/ignored.bin'), bytes, 'Keep servers without Range support working');
  assert.deepEqual(new Uint8Array(await inflateAsset('/assets/compressed.gz')), bytes);
  await assert.rejects(readAsset('/assets/bad.bin'), /Không tải được dữ liệu game/);
  assert.equal(calls.get('/assets/bad.bin:0'), 2, 'Reject incorrect or truncated range responses');
  assert.equal(new TextDecoder().decode(await readAsset('aGVsbG8=')), 'hello', 'Standalone builds keep embedded assets');
  console.log('Assets: ranged download, independent retry, bounded concurrency, full-response fallback, gzip and invalid ranges PASS');
} finally {
  globalThis.fetch = realFetch;
  await new Promise(resolve => server.close(resolve));
}
