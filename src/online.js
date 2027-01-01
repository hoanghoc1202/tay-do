import { Body, headM, pal } from './anim.js';
import { KINDS, Ride, seat } from './drive.js';
import { cleanName, validName } from './profile.js';
import { appearanceColors, DEFAULT_LOOK, LOOK_FIELDS, MODELS, randomLook, validLook } from './appearance.js';
import { Airplane } from './airplane.js';
import { STANDS } from './airfield.js';
import { MOVES } from './combatmoves.js';
import { memorialQuiet } from './ninhkieu.js';

const SEND_MS = 100;
const DRAW_DISTANCE = 80;
const LABEL_DISTANCE = 30;

class Visitor {
  constructor(player, labelRoot) {
    const { id, name, x, y, z, yaw } = player;
    Object.assign(this, { id, name, x, y, z, yaw });
    this.target = player;
    this.matrix = new Float32Array(12);
    this.updateLook(player.look);
    this.label = document.createElement('span');
    this.label.textContent = player.name;
    labelRoot.append(this.label);
  }

  updateLook(next) {
    const look = validLook(next) ? next : DEFAULT_LOOK;
    if (this.look && look.every((value, i) => value === this.look[i])) return;
    const model = MODELS[look[0]];
    if (this.model?.rig !== model.rig) this.body = new Body(model.rig, { ph: .1 });
    this.look = look;
    this.model = model;
    this.colors = appearanceColors(look);
  }

  draw(actors, dt, view, aim, night) {
    const target = this.target;
    // Jump directly across a map teleport. Smooth ordinary movement and turns.
    const distance = Math.hypot(target.x - this.x, target.z - this.z);
    const blend = distance > 20 ? 1 : 1 - Math.exp(-14 * dt);
    this.x += (target.x - this.x) * blend;
    this.y += (target.y - this.y) * blend;
    this.z += (target.z - this.z) * blend;
    const turn = target.yaw - this.yaw;
    this.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * blend;
    if (target.attack && this.attackId !== target.attack[1]) {
      const [name, id] = target.attack;
      this.attackId = id;
      this.body.play(name, MOVES[name].d, { in: .05, out: .14 });
    }
    this.body.block = target.block ? 1 : 0;
    this.body.guard = target.block ? 1 : 0;
    const ride = target.ride;
    const kind = ride?.[0];
    const stand = STANDS.findIndex((_, i) => kind === 'airplane' + i || kind === 'airportjet' + i);
    if (stand >= 0) {
      if (this.plane?.stand !== stand) this.plane = new Airplane(stand);
      const [, speed, grounded, pitch, roll] = ride;
      Object.assign(this.plane, { x: this.x, y: this.y, z: this.z, yaw: this.yaw, grounded: !!grounded, v: speed, pitch, roll });
      this.plane.draw(actors);
    } else this.plane = null;
    if (kind && Object.hasOwn(KINDS, kind) && KINDS[kind].type !== 'boat' && Object.hasOwn(actors.rides, kind)) {
      if (this.ride?.kind !== kind) this.ride = new Ride(kind, this.x, this.z, this.yaw, ride.slice(5));
      const vehicle = this.ride;
      const [, speed, steer, pitch, roll] = ride;
      Object.assign(vehicle, { x: this.x, y: this.y, z: this.z, yaw: this.yaw, v: speed, steer, pitch, roll, on: true });
      const radius = vehicle.K.B?.R || vehicle.K.C.R;
      vehicle.spin = (vehicle.spin + dt * speed / radius) % (Math.PI * 2);
      headM(vehicle.yaw, pitch, roll, [0, 0, 0], vehicle.M);
    } else this.ride = null;
    const dx = this.x - view.pos[0], dz = this.z - view.pos[2];
    this.label.hidden = true;
    const radius = this.ride?.K.type === 'car' ? 3 : 1.4;
    if (Math.hypot(dx, dz) > DRAW_DISTANCE || !actors.sees(this.x, this.y + .9, this.z, radius)) return;
    if (!this.plane) {
      if (this.ride) this.ride.draw(actors, night);
      const row = actors.put(actors.kind[this.model.mesh] ?? 0, this.x, this.y, this.z);
      if (row < 0) return;
      if (this.ride) {
        this.body.sit(dt, seat(this.ride));
        this.body.solve(actors.D, row, this.ride.M, dt);
      } else {
        this.body.foot(dt, { v: target.speed, turn: 0, acc: 0, air: target.air, vy: target.vy });
        headM(this.yaw, 0, 0, [0, 0, 0], this.matrix);
        this.body.solve(actors.D, row, this.matrix, dt);
      }
      pal(actors.D, row, this.colors, 0);
    }

    const dy = this.y + (this.ride ? Math.max(2.1, (this.ride.K.C?.top || 1) + .45) : this.plane ? 5 : 2) - view.pos[1];
    const depth = dx * aim.f[0] + dy * aim.f[1] + dz * aim.f[2];
    if (depth < .3 || depth > LABEL_DISTANCE) return;
    const scale = depth * Math.tan(view.fov / 2);
    const x = (dx * aim.rt[0] + dz * aim.rt[2]) / scale / aim.as;
    const y = (dx * aim.up[0] + dy * aim.up[1] + dz * aim.up[2]) / scale;
    if (Math.abs(x) > .99 || Math.abs(y) > .99) return;
    this.label.style.transform = `translate(${(x + 1) * innerWidth / 2}px,${(1 - y) * innerHeight / 2}px) translate(-50%,-100%)`;
    this.label.hidden = false;
  }
}

export class Online {
  constructor(game) {
    this.game = game;
    this.players = new Map();
    this.joinButton = document.querySelector('#go-online');
    this.entryStatus = document.querySelector('#online-entry');
    this.hud = document.querySelector('#online-hud');
    this.hudStatus = this.hud.querySelector('span');
    this.labels = document.querySelector('#online-labels');
    const saved = game.store.get('online.look', null);
    this.look = validLook(saved) ? saved : randomLook();
    this.pickers = [
      document.querySelector('#online-look-start'),
      document.querySelector('#online-look-settings')
    ].map(root => this.buildPicker(root));
    this.retry = 500;
    this.lastSent = 0;
    this.joinButton.onclick = () => this.join();
    this.hud.querySelector('button').onclick = () => this.leave();
    addEventListener('pagehide', () => this.disconnect());
    addEventListener('pageshow', event => { if (event.persisted && this.active && !this.socket) this.connect(); });
  }

  buildPicker(root) {
    return LOOK_FIELDS.map(({ label, options }, i) => {
      const field = document.createElement('label');
      const select = document.createElement('select');
      field.append(label, select);
      for (const [index, option] of options.entries()) select.add(new Option(option.label, index));
      select.value = this.look[i];
      select.onchange = () => {
        const look = [...this.look];
        look[i] = +select.value;
        this.setLook(look);
      };
      root.append(field);
      return select;
    });
  }

  setLook(look) {
    const previous = MODELS[this.look[0]];
    const model = MODELS[look[0]];
    this.look = look;
    this.game.store.set('online.look', look);
    for (const picker of this.pickers) picker.forEach((select, i) => { select.value = look[i]; });
    if (!this.active) return;
    const hero = this.game.hero;
    if (!hero.onlineMesh || previous.rig !== model.rig) hero.b = new Body(model.rig, { ph: .1 });
    hero.onlineMesh = model.mesh;
    hero.pal = appearanceColors(look);
    hero.pal.hero = 1;
  }

  join() {
    if (this.socket || !this.game.ready || !this.game.intro) return;
    if (location.protocol === 'file:') {
      location.href = 'https://tay-do.vercel.app/#online=1';
      return;
    }
    const name = cleanName(this.game.quest.s.playerName || document.querySelector('#player-name').value);
    this.name = validName(name) ? name : '';
    this.joinButton.disabled = true;
    document.querySelector('#go-in').disabled = true;
    document.querySelector('#go-new').disabled = true;
    this.entryStatus.textContent = 'Đang vào phòng chung…';
    this.connect();
  }

  connect() {
    const url = new URL('/api/online', location.href);
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = this.socket = new WebSocket(url);
    const timeout = setTimeout(() => socket.close(), 8000);
    let reason = '';
    socket.addEventListener('open', () => socket.send(JSON.stringify({ type: 'join', name: this.name, look: this.look })));
    socket.addEventListener('message', event => {
      if (socket !== this.socket) return;
      let message;
      try { message = JSON.parse(event.data); } catch { return; }
      if (message.type === 'error') {
        reason = message.message;
        socket.close();
      } else if (message.type === 'joined') {
        clearTimeout(timeout);
        this.name = message.name;
        this.id = message.id;
        this.spawn = message.spawn;
        message.parked?.forEach((park, i) => this.parkPlane(i, park));
        this.retry = 500;
        this.lastSent = 0;
        this.previous = null;
        this.hudStatus.textContent = 'Đang chơi online';
        if (!this.active) {
          this.active = true;
          this.game.startOnline(this.name, message.spawn);
          this.setLook(this.look);
          document.querySelector('#online-look-panel').hidden = false;
          this.hud.hidden = false;
          this.labels.hidden = false;
        }
      } else if (message.type === 'parking') {
        this.parkPlane(message.stand, message.park);
      } else if (message.type === 'planeBusy' && !this.game.hero.plane?.service && this.game.hero.plane?.stand === message.stand) {
        const h = this.game.hero, plane = h.plane;
        const [x, z] = plane.boardedAt;
        this.game.P.put(x, z, plane.yaw);
        this.game.ui.toast('Máy bay này đã có phi công. Chọn chiếc bên cạnh nhé.', 2200);
      } else if (message.type === 'players' && this.active && this.id) {
        this.receive(message.players, message.total);
      } else if (message.type === 'struck' && this.active && this.id) {
        this.takeStrike(message);
      }
    });
    socket.addEventListener('close', () => {
      clearTimeout(timeout);
      if (socket !== this.socket) return;
      this.socket = null;
      this.id = null;
      this.receive([]);
      if (this.active) {
        this.hudStatus.textContent = 'Mất kết nối. Đang kết nối lại…';
        this.retryTimer = setTimeout(() => this.connect(), this.retry);
        this.retry = Math.min(8000, this.retry * 2);
      } else {
        this.entryStatus.textContent = reason || 'Chưa vào được phòng chung. Bạn có thể thử lại hoặc chơi đơn.';
        this.joinButton.disabled = false;
        document.querySelector('#go-in').disabled = false;
        document.querySelector('#go-new').disabled = false;
      }
    });
  }

  receive(players, total = players.length) {
    const seen = new Set();
    for (const player of players) {
      if (player.id === this.id) {
        if (player.aggressor && !this.aggressor) this.game.ui.toast('Bạn đã ra tay trước. Người khác có thể đánh trả trong 20 giây.', 3200);
        this.aggressor = !!player.aggressor;
        continue;
      }
      seen.add(player.id);
      let visitor = this.players.get(player.id);
      if (!visitor) this.players.set(player.id, visitor = new Visitor(player, this.labels));
      const previous = visitor.target, kind = player.ride?.[0], type = KINDS[kind];
      if (type && ['car', 'bike'].includes(type.type) && previous.ride?.[0] === kind &&
          !this.game.intro && this.game.P.mode === 'walk' && !this.room() &&
          Math.hypot(previous.x - player.x, previous.z - player.z) < 20)
        this.game.hero.trafficImpact(visitor, player.x, player.y, player.z, player.yaw, player.ride[1], type.half, previous.x, previous.z);
      visitor.target = player;
      const label = player.name + (player.aggressor ? ' · Có thể đánh trả' : '');
      if (visitor.label.textContent !== label) visitor.label.textContent = label;
      visitor.updateLook(player.look);
    }
    for (const [id, visitor] of this.players) {
      if (seen.has(id)) continue;
      visitor.label.remove();
      this.players.delete(id);
    }
    if (this.id) {
      const status = `Phòng chung · ${Math.max(seen.size + 1, total)} người${this.aggressor ? ' · Đang gây sự' : ''}`;
      if (this.hudStatus.textContent !== status) this.hudStatus.textContent = status;
    }
  }

  room() {
    const mall = this.game.mall;
    if (!mall.on) return null;
    const visit = mall.visits;
    return visit.on ? visit.site.id + ':' + visit.k : 'vincom:' + mall.k;
  }

  parkPlane(stand, park) {
    const plane = this.game.planes[stand];
    if (!plane || plane === this.game.hero.plane) return;
    plane.park();
    if (park) [plane.x, plane.y, plane.z, plane.yaw] = park;
  }

  occupied(plane) {
    if (!this.active) return false;
    for (const player of this.players.values())
      if (player.target.ride?.[0] === 'airplane' + plane.stand) return true;
    return false;
  }

  canFight() {
    const { hero, busy, P, mall } = this.game;
    return hero.st === 'foot' && hero.hp > 0 && !busy && P.mode === 'walk' &&
      !mall.lift.in && !(hero.invulnerableUntil > this.game.clock);
  }

  clearTo(x, y, z) {
    const { hero, W } = this.game;
    for (const t of [.25, .5, .75]) {
      if (W.hit(hero.x + t * (x - hero.x), hero.z + t * (z - hero.z), .10, hero.y + t * (y - hero.y)))
        return false;
    }
    return true;
  }

  aim(score) {
    const room = this.room(), hero = this.game.hero;
    let target = null, best = Infinity;
    for (const { target: player } of this.players.values()) {
      if (!player.foot || (player.room ?? null) !== room || Math.abs(player.y - hero.y) > 1.35 ||
          memorialQuiet(player.x, player.z) < 0) continue;
      const value = score(player);
      if (value >= best || !this.clearTo(player.x, player.y, player.z)) continue;
      target = player;
      best = value;
    }
    return target;
  }

  strike(x, z, reach, move) {
    const socket = this.socket, attackId = this.game.hero.b.act?.attackId;
    if (socket?.readyState !== WebSocket.OPEN || !this.canFight() || !attackId) return false;
    const target = this.aim(p => {
      const distance = Math.hypot(p.x - x, p.z - z);
      return distance <= reach + .16 ? distance : Infinity;
    });
    if (!target) return false;
    socket.send(JSON.stringify({ type: 'strike', target: target.id, move, attackId }));
    return true;
  }

  takeStrike({ room, x, y, z, damage, blocked }) {
    const G = this.game, h = G.hero;
    if (room !== this.room() || !this.canFight() || G.fight.safe > 0 || Math.abs(h.y - y) > 1.4 ||
        Math.hypot(h.x - x, h.z - z) > 2.65 || memorialQuiet(h.x, h.z) < 0 || !this.clearTo(x, y, z)) return;
    h.damage(damage);
    if (h.hp > 0 && !blocked) {
      G.fight.buf = null;
      h.b.play('flinch', .32, { s: 1 });
    }
    G.snd?.('punch', blocked ? .55 : 1);
    G.quest.bars(1);
  }

  respawn() {
    if (this.respawning) return;
    const G = this.game, h = G.hero;
    this.respawning = true;
    if (h.st === 'foot') h.knock(1, true);
    G.quest.fade('Bị hạ gục · Quay lại bến Ninh Kiều', () => {
      G.respawn();
      if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify({ type: 'respawn' }));
      this.respawning = false;
    });
  }

  send(now) {
    const socket = this.socket;
    if (!this.active || !this.id || socket?.readyState !== WebSocket.OPEN || now - this.lastSent < SEND_MS || socket.bufferedAmount > 4096) return;
    const hero = this.game.hero;
    const plane = hero.plane;
    const vehicle = plane || (hero.st === 'ride' ? hero.ride : null);
    const round = v => Math.round(v * 100) / 100;
    const yaw = vehicle?.yaw ?? hero.yaw;
    const heading = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    const state = vehicle
      ? [vehicle.x, vehicle.y, vehicle.z, heading, 0, 0].map(round)
      : [hero.x, hero.y, hero.z, heading, hero.v, hero.vy].map(round);
    const ride = plane ? [(plane.service ? 'airportjet' : 'airplane') + plane.stand, round(Math.min(100, plane.v)), Number(plane.grounded), round(plane.pitch), round(plane.roll), 1, 1, 1] : vehicle
      ? [vehicle.kind, ...[vehicle.v, vehicle.steer, vehicle.pitch, vehicle.roll, ...vehicle.col].map(round)]
      : null;
    const foot = this.canFight(), act = hero.b.act;
    const attack = foot && act?.attackId ? [act.name, act.attackId] : null;
    const data = JSON.stringify({
      type: 'move', state, air: hero.air, ride, look: this.look, room: this.room(),
      foot, attack, block: foot && !!this.game.fight.blocking
    });
    if (data === this.previous && now - this.lastSent < 3000) return;
    this.lastSent = now;
    this.previous = data;
    socket.send(data);
  }

  draw(actors, dt, aim, night) {
    const room = this.room();
    for (const player of this.players.values()) {
      if ((player.target.room ?? null) !== room) player.label.hidden = true;
      else player.draw(actors, dt, this.game.V, aim, night);
    }
  }

  disconnect() {
    clearTimeout(this.retryTimer);
    const socket = this.socket;
    this.socket = null;
    this.id = null;
    socket?.close();
    this.receive([]);
  }

  leave() {
    if (!this.active) this.game.quest.save();
    this.disconnect();
    const url = new URL(location.href);
    const settings = new URLSearchParams(url.hash.slice(1));
    settings.delete('online');
    url.hash = settings.toString();
    history.replaceState(null, '', url);
    location.reload();
  }
}
