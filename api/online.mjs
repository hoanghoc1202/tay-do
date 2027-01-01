import http from 'node:http';
import { Airframes, planeStand } from '../src/airframes.mjs';
import { randomUUID } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { createClient } from 'redis';
import { cleanName, validName } from '../src/profile.js';
import { DEFAULT_LOOK, validLook } from '../src/appearance.js';
import { MOVES, strikeRadius } from '../src/combatmoves.js';
import { memorialQuiet } from '../src/ninhkieu.js';

const peers = new Map();
const visitors = new Map();
const instance = randomUUID();
const channel = 'taydo:public-room:v1:' + (process.env.VERCEL_ENV || 'local');
const redisUrl = process.env.REDIS_URL || process.env.KV_URL;
const MAX_PEERS = 24;
let publisher, subscriber, shared, dirty = false;

const airframes = new Airframes(channel, () => publisher);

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
      if (event.strike) deliverStrike(event.strike);
      if (event.aggressor) markAggressor(event.aggressor);
      if (event.parking) broadcastParking(event.parking);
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

function broadcastParking(parking) {
  for (const [socket, peer] of peers) if (peer.player) send(socket, { type: 'parking', ...parking });
}

async function leavePlane(peer) {
  const i = peer.stand, p = peer.player;
  if (i == null) return;
  peer.stand = null;
  const park = planeStand(p.ride) === i && p.ride[2] === 1 && p.ride[1] <= 1 ? [p.x, p.y, p.z, p.yaw] : null;
  if (await airframes.release(i, p.id, park)) {
    const parking = { stand: i, park };
    broadcastParking(parking);
    publish({ parking });
  }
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
    if (peer.player.aggressor && peer.aggressorUntil <= Date.now()) {
      peer.player.aggressor = false;
      peer.changed = dirty = true;
    }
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
  const rooms = new Map();
  for (const player of players) {
    const room = player.room ?? null;
    if (!rooms.has(room)) rooms.set(room, []);
    rooms.get(room).push(player);
  }
  const snapshots = new Map([...rooms].map(([room, list]) => [
    room, JSON.stringify({ type: 'players', players: list, total: players.length })
  ]));
  for (const [socket, peer] of peers) {
    if (!peer.player || socket.readyState !== WebSocket.OPEN) continue;
    if (socket.bufferedAmount > 65536) socket.terminate();
    else socket.send(snapshots.get(peer.player.room ?? null));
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
const roomLevels = { bank: 12, hotel: 27, vincom: 6, go: 2 };
const validRoom = room => {
  if (room == null) return true;
  const name = typeof room === 'string' && /^(bank|hotel|vincom|go):(0|[1-9]\d?)$/.exec(room);
  return !!name && Number(name[2]) < roomLevels[name[1]];
};
const validAttack = value => Array.isArray(value) && value.length === 2 &&
  typeof value[0] === 'string' && Object.hasOwn(MOVES, value[0]) &&
  Number.isSafeInteger(value[1]) && value[1] > 0;

// The instance that owns the victim validates contact. Only an unprovoked hit
// marks its attacker: anyone in the room may defend against a marked player.
function markAggressor({ id, time }) {
  for (const peer of peers.values()) {
    if (peer.player?.id !== id) continue;
    if (time <= (peer.lastRespawn || 0)) return true;
    peer.aggressorUntil = Math.max(peer.aggressorUntil || 0, time + 20000);
    peer.player.aggressor = true;
    peer.changed = dirty = true;
    return true;
  }
  return false;
}

function deliverStrike({ target, attacker, move, time }) {
  if (Date.now() - time > 1300) return false;
  for (const [socket, peer] of peers) {
    const victim = peer.player;
    if (victim?.id !== target) continue;
    const room = victim.room ?? null;
    if (!victim.foot || room !== (attacker.room ?? null) || Math.abs(victim.y - attacker.y) > 1.35 ||
        memorialQuiet(victim.x, victim.z) < 0) return true;
    const dx = victim.x - attacker.x, dz = victim.z - attacker.z;
    const reach = MOVES[move].r * .7;
    if (Math.hypot(dx - Math.sin(attacker.yaw) * reach, dz - Math.cos(attacker.yaw) * reach) > strikeRadius(move) + .34)
      return true;
    const blocked = !!victim.block && move !== 'sweep' &&
      -(dx * Math.sin(victim.yaw) + dz * Math.cos(victim.yaw)) >= .30 * Math.hypot(dx, dz);
    const damage = Math.max(1, Math.round(12 * MOVES[move].p * (blocked ? .25 : 1)));
    if (!(peer.aggressorUntil > time)) {
      const aggressor = { id: attacker.id, time };
      if (!markAggressor(aggressor)) publish({ aggressor });
    }
    send(socket, { type: 'struck', room, x: attacker.x, y: attacker.y, z: attacker.z, damage, blocked });
    return true;
  }
  return false;
}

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
    leavePlane(peer).catch(() => {}); // an expired lease can also be reclaimed after a disconnect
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
      let parked;
      try { await getSharedRoom(); parked = await airframes.parked(); } catch { return closeWithMessage(socket, 'Phòng chung đang mất kết nối. Thử lại sau nhé.'); }
      if (socket.readyState !== WebSocket.OPEN) return;
      const id = randomUUID(), desired = cleanName(message.name);
      const name = validName(desired) ? desired : `Khách ${id.slice(0, 4).toUpperCase()}`;
      const offset = [...peers.values()].filter(other => other.player).length % 5;
      const spawn = [70.4 + offset * .85, -37.8];
      const look = validLook(message.look) ? message.look : DEFAULT_LOOK;
      peer.player = { id, name, x: spawn[0], y: .15, z: spawn[1], yaw: 1, speed: 0, vy: 0, air: false, look };
      send(socket, { type: 'joined', id, name, spawn, parked });
      peer.changed = dirty = true;
      return;
    }
    const now = Date.now();
    if (message.type === 'respawn' && !peer.player.foot) {
      peer.lastRespawn = now;
      peer.aggressorUntil = 0;
      peer.player.aggressor = false;
      peer.changed = dirty = true;
      return;
    }
    if (message.type === 'strike') {
      const attacker = peer.player, [move, attackId] = attacker.attack || [];
      if (!attacker.foot || !move || message.move !== move || message.attackId !== attackId ||
          attackId <= (peer.lastAttack || 0) || now - (peer.lastStrike || 0) < 180 ||
          now - peer.lastMove > 550 || memorialQuiet(attacker.x, attacker.z) < 0 ||
          typeof message.target !== 'string' || message.target.length !== 36 || message.target === attacker.id) return;
      peer.lastAttack = attackId;
      peer.lastStrike = now;
      const strike = { target: message.target, attacker, move, time: now };
      if (!deliverStrike(strike) && visitors.has(strike.target)) publish({ strike });
      return;
    }
    if (message.type !== 'move' || peer.changingPlane || now - peer.lastMove < 60 || !validState(message.state) || !validRoom(message.room)) return;
    peer.lastMove = now;
    const [x, y, z, yaw, speed, vy] = message.state;
    const room = message.room ?? null;
    const ride = !room && validRide(message.ride) ? message.ride : null;
    const stand = planeStand(ride);
    if (stand !== (peer.stand ?? null) || stand != null && now - peer.renewed > 3000) {
      peer.changingPlane = true;
      try {
        if (stand !== peer.stand) await leavePlane(peer);
        if (stand != null) {
          if (!await airframes.claim(stand, peer.player.id, now)) {
            peer.stand = null;
            peer.player.ride = null;
            peer.changed = dirty = true;
            send(socket, { type: 'planeBusy', stand });
            return;
          }
          peer.stand = stand;
          peer.renewed = now;
          if (socket.readyState !== WebSocket.OPEN) { await leavePlane(peer); return; }
        }
      } catch {
        socket.close(1013);
        return;
      } finally { peer.changingPlane = false; }
    }
    const foot = !ride && message.foot === true;
    Object.assign(peer.player, {
      x, y, z, yaw, speed, vy, room, ride, foot, air: message.air === true,
      attack: foot && validAttack(message.attack) ? message.attack : null,
      block: foot && message.block === true
    });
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
