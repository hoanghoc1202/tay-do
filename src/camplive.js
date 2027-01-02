import { CAMP, ARMORY, campPoint, campLocal, inCamp, TANK_STANDS } from './camp.js';
import { MB } from './mesh.js';
import { rifleMesh } from './tank.js';
import { headM } from './anim.js';
import { memorialQuiet } from './ninhkieu.js';

export class Camp {
  constructor(G) {
    this.G = G;
    this.tanks = [];
    this.guards = [];
    this.equipped = false;
    this.cooldown = 0;
    this.lootAt = -Infinity;
    this.alarmUntil = 0;
    this.onlineInventory = {};
  }
  get inventory() { return this.G.online.active ? this.onlineInventory : (this.G.quest.s.armory ||= {}); }
  option() {
    const G = this.G, h = G.hero, p = campPoint(...ARMORY);
    return G.P.mode === 'walk' && !G.mall.on && h.st === 'foot' && !h.air && Math.abs(h.y - .13) < .8 &&
      Math.hypot(h.x - p[0], h.z - p[1]) < 3.7 ? { label: 'Lấy súng và đạn' } : null;
  }
  interact() {
    if (!this.option()) return false;
    const G = this.G;
    if (G.clock - this.lootAt < 90) {
      G.ui.toast('Thùng đã lấy rồi. Quay lại sau ' + Math.ceil(90 - (G.clock - this.lootAt)) + ' giây.');
      return true;
    }
    this.lootAt = G.clock;
    const inv = this.inventory;
    inv.rifle = true;
    inv.ammo = Math.min(180, (Number.isFinite(inv.ammo) ? inv.ammo : 0) + 60);
    this.equipped = true;
    G.quest.save();
    this.alarm('Báo động: kho vũ khí bị đột nhập!');
    G.ui.toast('Đã lấy súng và 60 viên đạn. J / nút Đánh để bắn; U để cất súng.', 4800);
    return true;
  }
  toggle() {
    if (!this.inventory.rifle) return this.G.ui.toast('Bạn chưa có súng. Tìm kho trong doanh trại.');
    this.equipped = !this.equipped;
    this.G.ui.toast(this.equipped ? 'Đã cầm súng · J để bắn' : 'Đã cất súng');
  }
  alarm(message) {
    const G = this.G;
    this.alarmUntil = G.clock + 45;
    if (!G.online.active) {
      G.cops.crime(2, message);
      for (const m of this.guards) if (m.hp > 0 && m.st !== 'fall') {
        m.foe = true; m.st = 'fight'; m.t = 45;
      }
    }
  }
  spawn() {
    const G = this.G;
    this.tanks = TANK_STANDS.map(([u, v]) => {
      const r = G.town.add('tank', ...campPoint(u, v), Math.atan2(CAMP.fx, CAMP.fz), [.18, .25, .12]);
      r.keep = 1; r.locked = 1; r.campTank = true;
      return r;
    });
    // Game guards, with invented placement and behaviour.
    if (!G.online.active) for (const u of [-19, 19]) {
      const m = G.town.make('nam2', ...campPoint(u, -17), Math.atan2(CAMP.fx, CAMP.fz));
      m.st = 'stay'; m.keep = true; m.hp = 6; m.pow = 5; m.P[1] = [.18, .28, .12]; m.P[2] = [.12, .19, .09];
      this.guards.push(m);
    }
  }
  step(dt, input) {
    const G = this.G, h = G.hero;
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (G.intro || G.free || G.P.mode !== 'walk' || G.mall.on) return;
    const near = Math.hypot(h.x - CAMP.x, h.z - CAMP.z) < 240;
    if (!this.tanks.length && near) this.spawn();
    for (const r of this.tanks) if ((r.stolen || r.rider === h) && !r.theftReported) {
      r.theftReported = true;
      this.alarm('Báo động: xe tăng đang bị lấy!');
    }
    for (const m of this.guards) {
      if (G.online.active) { m.dead = true; continue; }
      if (!inCamp(h.x, h.z, 20) || G.clock > this.alarmUntil) {
        m.foe = false;
        if (m.st === 'fight') { m.st = 'stay'; m.b.act = null; }
      }
    }
    if (!input.lock && !G.ui.open && !G.busy && h.hp > 0 && h.st === 'foot' && !h.air && this.equipped && this.inventory.rifle) {
      if (input.hit) this.fire();
      input.hit = false; // firing must not also punch
    }
  }
  fire() {
    if (this.cooldown > 0) return;
    const G = this.G, h = G.hero, inv = this.inventory;
    this.cooldown = .22;
    if (!(inv.ammo > 0)) {
      this.cooldown = 1;
      G.ui.toast('Hết đạn. Quay lại kho để lấy thêm.');
      return;
    }
    if (memorialQuiet(h.x, h.z) < 0) return G.ui.toast('Cất vũ khí trong khu tượng đài.');
    inv.ammo--;
    const yaw = h.cy, pitch = h.cp || 0, c = Math.cos(pitch), fx = Math.sin(yaw) * c, fz = Math.cos(yaw) * c, fy = Math.sin(pitch);
    const from = [h.x, h.y + 1.3, h.z];
    let hit = from, victim = null;
    for (let d = 1; d < 70; d += .5) {
      const p = [from[0] + fx * d, from[1] + fy * d, from[2] + fz * d];
      hit = p;
      if (p[1] < (G.W.floor(p[0], p[2], p[1]) ?? -2) || G.W.hit(p[0], p[2], .06, p[1])) break;
      if (!G.online.active) victim = G.town.men.find(m => !m.cast && !m.kid && !m.ride && m.st !== 'fall' && m.hp > 0 &&
        Math.hypot(p[0] - m.x, p[2] - m.z) < .4 && p[1] > m.y + .1 && p[1] < m.y + 1.85 && memorialQuiet(m.x, m.z) > 0);
      if (victim) break;
    }
    G.fx.sparks(...hit, 4, .5);
    G.snd?.('tach');
    h.shake = Math.max(h.shake || 0, .09);
    this.flash = { until: G.clock + .07, x: h.x + fx * .7, y: h.y + 1.3 + fy * .7, z: h.z + fz * .7 };
    if (victim) G.fight.land(victim, [fx, fz], 'cross', { p: 1.1, push: 1.4, down: true }, 2);
    if (!G.online.active) { G.cops.crime(.7, 'Có tiếng súng!'); G.town.panic(h.x, h.z, 35); }
    G.quest.save();
  }
  status() {
    const G = this.G, h = G.hero, option = this.option();
    if (option) return (G.touchy ? 'Chạm Tương tác' : 'E') + ' · ' + option.label;
    if (h.ride?.campTank) return 'Xe tăng · W/S ga và phanh · A/D rẽ · F xuống xe';
    if (this.equipped && this.inventory.rifle && h.st === 'foot') return `Súng · ${this.inventory.ammo || 0} viên · J / Đánh: bắn · U: cất`;
    if (inCamp(h.x, h.z)) return G.clock < this.alarmUntil ? 'BÁO ĐỘNG · Rời doanh trại để thoát truy đuổi' : 'Doanh trại · F bẻ khóa xe tăng · E lấy đồ trong kho';
    return '';
  }
  draw(A) {
    const G = this.G, h = G.hero;
    if (!G.intro && !G.mall.on && G.clock < this.alarmUntil && (Math.floor(G.clock * 6) & 1)) {
      for (const u of [-7.8, 7.8]) { const p = campPoint(u, 0); A.lamp(p[0], 6.4, p[1], 3, .08, .02, .24); }
    }
    if (G.intro || G.mall.on || G.P.mode !== 'walk' || h.st !== 'foot' || !this.equipped || !this.inventory.rifle) return;
    if (!A.rides['camp-rifle']) {
      const m = new MB(0, 0, 12000, 512);
      rifleMesh(m); m.orient(); A.addRide('camp-rifle', [m.out()], 1);
    }
    const yaw = h.cy, p = [h.x + Math.cos(yaw) * .23, h.y + 1.27, h.z - Math.sin(yaw) * .23];
    const at = A.put(A.rides['camp-rifle'], ...p, 1);
    if (at >= 0) A.D.set(headM(yaw, -(h.cp || 0), 0, [0, 0, 0], new Float32Array(12)), at);
    if (this.flash?.until > G.clock) A.lamp(this.flash.x, this.flash.y, this.flash.z, 3, 1.7, .45, .16);
  }
}
