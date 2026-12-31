import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import { WebSocket } from 'ws';
import server from '../api/online.mjs';

function next(socket, matches) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => { socket.off('message', read); reject(new Error('Phòng không trả về sự kiện mong đợi')); }, 3000);
    function read(wire) {
      const event = JSON.parse(wire);
      if (!matches(event)) return;
      clearTimeout(timeout);
      socket.off('message', read);
      resolve(event);
    }
    socket.on('message', read);
  });
}

test('Người ra tay trước bị đánh dấu; nạn nhân và người thứ ba có thể đánh trả', async t => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const sockets = [];
  t.after(async () => {
    for (const socket of sockets) socket.terminate();
    await new Promise(resolve => server.close(resolve));
  });
  async function join(name) {
    const socket = new WebSocket(origin.replace('http:', 'ws:') + '/api/online', { origin });
    sockets.push(socket);
    await once(socket, 'open');
    const joined = next(socket, e => e.type === 'joined');
    const send = msg => socket.send(JSON.stringify(msg));
    send({ type: 'join', name });
    return { socket, send, id: (await joined).id };
  }
  const [a, b, c] = await Promise.all(['Ngọc', 'Khôi', 'Hà'].map(join));
  const move = (p, z, yaw) => p.send({ type: 'move', foot: true, state: [100, 0, z, yaw, 0, 0], attack: ['jab', 1] });
  const ready = next(a.socket, e => e.type === 'players' && e.players.filter(p => p.attack).length === 3);
  move(a, 100, 0); move(b, 101, Math.PI); move(c, 99, 0);
  await ready;
  const hit = async (p, victim) => {
    const struck = next(victim.socket, e => e.type === 'struck');
    p.send({ type: 'strike', move: 'jab', attackId: 1, target: victim.id });
    assert.equal((await struck).damage, 9);
  };
  const flagged = next(c.socket, e => e.type === 'players' && e.players.some(p => p.id === a.id && p.aggressor));
  await hit(a, b);
  await flagged;
  await hit(b, a);
  const status = next(a.socket, e => e.type === 'players');
  await hit(c, a);
  // Request the next room snapshot after both counterattacks.
  c.send({ type: 'move', foot: true, state: [100, 0, 99, 0, 0, 0] });
  assert.deepEqual((await status).players.filter(p => p.aggressor).map(p => p.id), [a.id]);

  const plane = ['airplane0', 0, 1, 0, 0, .04, .34, .40];
  const board = p => p.send({ type: 'move', state: [100, .08, 100, 0, 0, 0], ride: plane });
  const denied = Promise.race([a, b].map(p => next(p.socket, e => e.type === 'planeBusy').then(() => p)));
  board(a); board(b);
  const passenger = await denied, pilot = passenger === a ? b : a;
  const seen = await next(c.socket, e => e.type === 'players' && e.players.some(p => p.ride?.[0] === 'airplane0'));
  assert.deepEqual(seen.players.filter(p => p.ride).map(p => p.id), [pilot.id]);
  const parking = next(c.socket, e => e.type === 'parking');
  pilot.send({ type: 'move', state: [102, .08, 100, 0, 0, 0], foot: true });
  assert.deepEqual((await parking).park, [100, .08, 100, 0]);
  const switched = next(c.socket, e => e.type === 'players' && e.players.some(p => p.id === passenger.id && p.ride));
  board(passenger);
  await switched;
});
