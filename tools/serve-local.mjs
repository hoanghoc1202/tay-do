import { readFile } from 'node:fs/promises';
import server from '../api/online.mjs';

const port = Number(process.argv[2] ?? 4173);
const game = await readFile(new URL('../build/game.html', import.meta.url));
server.prependListener('request', (request, response) => {
  if (request.url !== '/') return;
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(game);
});
server.listen(port, '127.0.0.1', () => {
  console.log('Tây Đô · http://127.0.0.1:' + server.address().port);
});
