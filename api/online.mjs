import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { createClient } from 'redis';
import { cleanName, validName } from '../src/profile.js';
import { DEFAULT_LOOK, validLook } from '../src/appearance.js';

const peers = new Map();
const visitors = new Map();
const instance = randomUUID();
const channel = 'taydo:public-room:v1:' + (process.env.VERCEL_ENV || 'local');
const redisUrl = process.env.REDIS_URL || process.env.KV_URL;
const MAX_PEERS = 24;
let publisher, subscriber, shared, dirty = false;

const server = http.createServer((request, response) => {
  if (response.writableEnded) return;
  response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify({ room: 'public', shared: !!subscriber?.isReady }));
});

const sockets = new WebSocketServer({
  server,
  path: '/api/online',
  maxPayload: 1024,
  perMessageDeflate: false,
  verifyClient({ origin, req }) {
    if (!origin) return false;
    try { return new URL(origin).host === req.headers.host; } catch { return false; }
  }
});

function getSharedRoom() {
  if (!redisUrl) return Promise.resolve();
  if (!shared) {
    publisher = createClient({
      url: redisUrl,
      RESP: 2,
      disableOfflineQueue: true,
      disableClientInfo: true,
      commandsQueueMaxLength: 128,
      socket: { connectTimeout: 4000, reconnectStrategy: retries => retries > 4 ? false : Math.min(250 * 2 ** retries, 4000) }
    });
    subscriber = publisher.duplicate();
    publisher.on('error', () => {});
    subscriber.on('error', () => {});
    shared = Promise.all([publisher.connect(), subscriber.connect()]).then(() => subscriber.subscribe(channel, wire => {
      const event = JSON.parse(wire);
      if (event.instance === instance) return;
      if (event.leave) visitors.delete(event.leave);
      if (event.player) visitors.set(event.player.id, { player: event.player, expires: Date.now() + 12000 });
      dirty = true;
    })).catch(error => {
      if (publisher.isOpen) publisher.destroy();
      if (subscriber.isOpen) subscriber.destroy();
      shared = null;
      throw error;
    });
  }
  return shared;
}

function publish(event) {
  if (publisher?.isReady) publisher.publish(channel, JSON.stringify({ instance, ...event })).catch(() => {});
}

function send(socket, message) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

function closeWithMessage(socket, message) {
  send(socket, { type: 'error', message });
  socket.close(1013);
}

// Batch updates into one snapshot per tick rather than one broadcast per player input.
const tick = setInterval(() => {
  if (!peers.size) { visitors.clear(); return; }
  for (const [id, visitor] of visitors) {
    if (visitor.expires > Date.now()) continue;
    visitors.delete(id);
    dirty = true;
  }
  for (const peer of peers.values()) {
    if (!peer.player) continue;
    const age = Date.now() - peer.published;
    if (age < (peer.changed ? 170 : 4000)) continue;
    publish({ player: peer.player });
    peer.changed = false;
    peer.published = Date.now();
  }
  if (!dirty) return;
  dirty = false;
  const players = [];
  for (const peer of peers.values()) if (peer.player) players.push(peer.player);
  for (const visitor of visitors.values()) players.push(visitor.player);
  const snapshot = JSON.stringify({ type: 'players', players });
  for (const [socket, peer] of peers) {
    if (!peer.player || socket.readyState !== WebSocket.OPEN) continue;
    if (socket.bufferedAmount > 65536) socket.terminate();
    else socket.send(snapshot);
  }
}, 100);
tick.unref();

const limits = [20000, 330, 20000, 100, 25, 28];
const validState = state => Array.isArray(state) && state.length === limits.length &&
  state.every((v, i) => Number.isFinite(v) && Math.abs(v) <= limits[i]);
const rideLimits = [100, 2, 2, 2, 1, 1, 1];
const validRide = ride => Array.isArray(ride) && ride.length === 8 &&
  typeof ride[0] === 'string' && /^[a-z0-9_]{1,18}$/.test(ride[0]) &&
  ride.slice(1).every((value, i) => Number.isFinite(value) && Math.abs(value) <= rideLimits[i] && (i < 4 || value >= 0));

sockets.on('connection', socket => {
  socket.on('error', () => {});
  if (peers.size >= MAX_PEERS) return closeWithMessage(socket, 'Phòng chung đang đông. Thử lại sau nhé.');
  const peer = { player: null, changed: false, joining: false, published: 0, lastMove: 0, alive: true };
  peers.set(socket, peer);
  const deadline = setTimeout(() => { if (!peer.player) socket.terminate(); }, 7000);
  socket.on('pong', () => { peer.alive = true; });
  socket.on('close', () => {
    clearTimeout(deadline);
    peers.delete(socket);
    if (!peer.player) return;
    publish({ leave: peer.player.id });
    dirty = true;
  });
  socket.on('message', async (wire, isBinary) => {
    if (isBinary) return;
    let message;
    try { message = JSON.parse(wire); } catch { return; }
    if (!message || typeof message !== 'object') return;
    if (!peer.player) {
      if (message.type !== 'join' || peer.joining) return;
      peer.joining = true;
      try { await getSharedRoom(); } catch { return closeWithMessage(socket, 'Phòng chung đang mất kết nối. Thử lại sau nhé.'); }
      if (socket.readyState !== WebSocket.OPEN) return;
      const id = randomUUID(), desired = cleanName(message.name);
      const name = validName(desired) ? desired : `Khách ${id.slice(0, 4).toUpperCase()}`;
      const offset = [...peers.values()].filter(other => other.player).length % 5;
      const spawn = [70.4 + offset * .85, -37.8];
      const look = validLook(message.look) ? message.look : DEFAULT_LOOK;
      peer.player = { id, name, x: spawn[0], y: .15, z: spawn[1], yaw: 1, speed: 0, vy: 0, air: false, look };
      send(socket, { type: 'joined', id, name, spawn });
      peer.changed = dirty = true;
      return;
    }
    const now = Date.now();
    if (message.type !== 'move' || now - peer.lastMove < 60 || !validState(message.state)) return;
    peer.lastMove = now;
    const [x, y, z, yaw, speed, vy] = message.state;
    Object.assign(peer.player, { x, y, z, yaw, speed, vy, air: message.air === true, ride: validRide(message.ride) ? message.ride : null });
    if (validLook(message.look)) peer.player.look = message.look;
    peer.changed = dirty = true;
  });
});

const heartbeat = setInterval(() => {
  for (const [socket, peer] of peers) {
    if (!peer.alive) socket.terminate();
    else if (socket.readyState === WebSocket.OPEN) { peer.alive = false; socket.ping(); }
  }
}, 10000);
heartbeat.unref();

export default server;
