// GO! and Royal / Nam A Bank share the existing indoor renderer and save rules.
import { SYSTEMEXE_LEVEL, visitSites } from './visitdata.js';
import { VisitBuilder } from './visitbuild.js';
import { goFloor } from './gobuild.js';
import { GoLive } from './golive.js';
const { abs, hypot, atan2, max, min } = Math;
const clamp = (x, a, b) => max(a, min(b, x));
const overlaps = (q, u, v, r, y) =>
  u > q[0] - r && u < q[1] + r && v > q[2] - r && v < q[3] + r && y < q[5] && y + 1.65 > q[4];
export class Visits {
  constructor(G, mall) {
    this.G = G; this.mall = mall; this.sites = visitSites(G.W.city); this.on = false;
    this.cache = new Map(); this.wait = 0; this.ticket = 0; this.go = new GoLive(this);
    this.closedDoors = new Set();
    this.hint = document.createElement('div'); this.hint.id = 'visit-hint';
    Object.assign(this.hint.style, { position: 'fixed', bottom: '95px', left: '50%', transform: 'translateX(-50%)', padding: '10px 18px', borderRadius: '10px', color: '#fff5d6', background: '#182027e8', fontWeight: '700', pointerEvents: 'none', zIndex: 15, display: 'none' });
    document.body.append(this.hint);
  }
  get basket() { return this.go.bag.length; }
  get title() { return this.site?.title; }
  get name() { return this.site?.names[this.k] || ''; }
  layout(k) { return k === SYSTEMEXE_LEVEL && this.site.officePlan || this.site; }
  make(k) {
    const key = this.site.id + ':' + k;
    if (!this.cache.has(key)) {
      const go = this.site.id === 'go', s = this.layout(k), b = go ? goFloor(s, k) : new VisitBuilder(s, k);
      const mark = this.mark(b.m, b.g, key, go ? 90 : 100);
      const doors = b.doors?.map(({ id, title, states }) => ({
        id, title, point: b.poi.find(p => p.id === id),
        states: states.map((d, i) => ({ box: d.box, mark: this.mark(d.mesh, d.glass, key + '-' + id + '-' + i, 100) }))
      }));
      this.cache.set(key, { ...b, m: null, H: null, g: null, GH: null, lid: go && b.lid.bind(b), mark, doors });
    }
    return this.cache.get(key);
  }
  mark(mesh, glass, key, r) {
    const o = mesh.out(), R = this.G.R;
    return { m: R.mesh(o), glass: glass && R.mesh(glass.out()), x: o.cx, y: (o.y0 + o.y1) / 2, z: o.cz, r, max: 0, name: 'visit-' + key };
  }
  level(y) {
    let k = 0;
    for (let i = 1; i < this.site.levels; i++) if (y > (this.site.y(i - 1) + this.site.y(i)) / 2) k = i;
    return k;
  }
  floor(x, z, y = .2) {
    const [u, v] = this.site.uv(x, z), [a, b, va, vb] = this.site.stair;
    if (this.k < 2 && u > a - .15 && u < b + .15 && v < va && v > vb)
      return this.site.y(0) + clamp((va - v) / (va - vb), 0, 1) * (this.site.y(1) - this.site.y(0));
    return this.site.y(this.level(y));
  }
  hit(x, z, r = .3, y = .2) {
    const k = this.level(y), s = this.layout(k), [u, v] = s.uv(x, z), ly = y - s.y(k);
    if (abs(u) > s.w - r || v < -s.d + r || v > -1.25 - r) return true;
    const [a, b, va, vb] = s.stair;
    if (k < 2 && u > a - r && u < b + r && v > vb && v < va) {
      if (s.lanes) return !s.lanes.some(([p, q]) => u > p + r * .5 && u < q - r * .5);
      return u < a + r || u > b - r;
    }
    const floor = this.make(k);
    return floor.box.some(q => overlaps(q, u, v, r, ly)) ||
      !!floor.doors?.some(door => overlaps(this.doorState(door).box, u, v, r, ly));
  }
  plane(y) { return this.site.y(this.level(y - .7)); }
  shut(x, y, z) {
    const [u, v] = this.site.uv(x, z), [a, b, va, vb] = this.site.stair;
    if (this.k < 2 && u > a && u < b && v > vb && v < va) return y < this.floor(x, z, y) + .1;
    const k = this.level(y - .6), ly = y - this.site.y(k);
    return ly < .1 || ly > (this.make(k).lid ? this.make(k).lid(u, v) : this.make(k).height) - .1 || this.hit(x, z, .12, y - 1.5);
  }
  detect(dt) {
    this.wait -= dt;
    const G = this.G, h = G.hero;
    if (this.wait > 0 || G.free || G.intro || G.ui.open || G.busy || G.P.mode !== 'walk' || h.st !== 'foot' || h.air) return;
    for (const s of this.sites) {
      if (hypot(h.x - s.at[0], h.z - s.at[1]) > 12) continue;
      const [u, v] = s.uv(h.x, h.z);
      if (abs(u) < 3.2 && v > -.1 && v < 2.6) {
        this.wait = 3;
        if (G.cops.stars) { G.ui.toast('Đang bị truy đuổi, bảo vệ chưa cho vào', 2300); return; }
        if (G.quest.cur?.s?.time) { G.ui.toast('Làm xong nhiệm vụ gấp rồi hãy vào nhé', 2300); return; }
        G.quest.save(); G.quest.fade(s.title, () => this.enter(s.id)); return;
      }
    }
  }
  enter(id, k = 0) {
    if (this.on) this.leave(true);
    if (this.mall.on) this.mall.quit();
    this.site = this.sites.find(s => s.id === id); if (!this.site) throw Error('Unknown interior ' + id);
    document.querySelector('#ask').hidden = true; // the last word from the street
    const G = this.G, W = G.W, T = G.town;
    this.back = { men: T.men, rides: T.rides, talks: T.talks, marks: W.marks, shade: W.shade, still: W.still,
      lift: this.mall.lift, cine: this.mall.cine, room: this.mall.room };
    this.on = this.mall.on = true;
    this.closedDoors.clear();
    this.mall.room = { id: this.site.id, items: [], hi: ['Mời bạn tham quan.'] };
    this.mall.lift = { in: null, key: c => this.key(c), steer: I => { if (this.menu) I.lock = true; }, view() {} };
    this.mall.cine = { key: () => false, camera() {}, film: () => null };
    W.indoor = this; G.R.indoor = true; T.men = []; T.rides = []; T.talks = [];
    if (G.R.pb) G.R.pb.n = 0;
    document.body.classList.add('mall'); this.setLevel(k, true);
    G.ui.toast(this.site.title + ' · ' + this.name + '. Đi tới cửa để ra ngoài.', 4500);
  }
  setLevel(k, spawn = false) {
    this.k = clamp(k, 0, this.site.levels - 1);
    const G = this.G, b = this.current = this.make(this.k);
    G.W.marks = [b.mark]; G.W.shade = [b.mark]; G.W.still = this.ext = new Float32Array(b.inst);
    G.W.extra = this.ext; G.W.nw = 0;
    this.mall.room.items = b.items ? b.items.map(([id, x, y, z, R]) => ({ id, x, y, z, R })) : [];
    G.town.men = [];
    if (this.site.id === 'go') { const o = this.make(1 - this.k); G.W.marks = [b.mark, o.mark]; G.W.shade = this.k ? [o.mark, b.mark] : [b.mark]; G.W.extra = this.ext = this.go.level(); }
    else if (b.doors) this.showDoors();
    else for (const p of b.people) {
      const [x, z] = this.site.P(p.u, p.v), m = G.town.make(p.kind, x, z, atan2(this.site.fx, this.site.fz) + p.yaw);
      m.y = this.site.y(this.k); m.keep = 1; m.st = 'stay'; m.yaw0 = m.yaw;
      if (p.clerk) { m.clerk = 1; m.P[1] = this.site.id === 'bank' ? [.12, .12, .10] : [.52, .05, .04]; }
    }
    if (spawn) {
      const s = b.s, L = (this.k || spawn === 'lift') && s.lift;
      const uv = b.arrival || (L ? [L[0], L[1] + 1.5] : [this.k && s.id !== 'hotel' ? 4.2 : 0, this.k ? -s.d + 3.8 : -4.2]);
      const yaw = atan2(-s.fx, -s.fz) + (!b.arrival && (this.k || L) ? Math.PI : 0);
      G.hero.place(...s.P(...uv), yaw, s.y(this.k)); G.hero.cp = -.06;
    }
    G.W.bump();
  }
  extra(dt) { return this.site.id === 'go' ? this.go.extra(dt || 0) : this.ext || new Float32Array(); }
  out() { const p = this.site.P(0, 4.5); return [...p, atan2(this.site.fx, this.site.fz), .18]; }
  leave(jump = false) {
    if (!this.on) return;
    this.closeMenu(); this.hint.style.display = 'none'; this.go.leave();
    const G = this.G, W = G.W, T = G.town, b = this.back;
    this.on = this.mall.on = false;
    W.indoor = null; W.marks = b.marks; W.shade = b.shade; W.still = b.still; W.extra = null;
    T.men = b.men; T.rides = b.rides; T.talks = b.talks;
    G.R.indoor = false; if (G.R.pb) G.R.pb.n = 0;
    this.mall.lift = b.lift; this.mall.cine = b.cine; this.mall.room = b.room;
    if (!jump) { const [x, z, yaw] = this.out(); G.hero.place(x, z, yaw, W.floor(x, z, .3) ?? .18); }
    this.wait = this.mall.wait = 2.5; W.bump(); W.t0 = 0; document.body.classList.remove('mall');
  }
  nearPoint() {
    const [u, v] = this.current.s.uv(this.G.hero.x, this.G.hero.z);
    return this.current.poi.filter(p => hypot(p.u - u, p.v - v) < 2.0).sort((a, b) => hypot(a.u - u, a.v - v) - hypot(b.u - u, b.v - v))[0];
  }
  key(c) {
    if (!this.on) return false;
    if (this.menu) {
      if (c === 'Escape' || c === 'KeyE') { this.closeMenu(); return true; }
      if (c === 'Enter') { this.buttons[this.choice].click(); return true; }
      if (c === 'ArrowUp' || c === 'ArrowDown') {
        this.choice = (this.choice + (c === 'ArrowUp' ? -1 : 1) + this.buttons.length) % this.buttons.length;
        this.buttons[this.choice].focus(); return true;
      }
      return c === 'Enter' || c.startsWith('Arrow');
    }
    if (c !== 'KeyE') return false;
    const p = this.nearPoint(); if (!p) return false;
    const G = this.G, door = this.current.doors?.find(d => d.point === p);
    if (p.id === 'lift') this.openMenu();
    else if (door) this.toggleDoor(door);
    else if (this.site.id === 'go') this.go.use(p);
    else if (p.id === 'ticket') G.ui.toast('Số thứ tự của bạn: A' + String(++this.ticket).padStart(3, '0') + ' · Mời ngồi chờ gọi số', 4500);
    else if (p.id === 'atm') G.ui.toast('Giao dịch số · Khu trải nghiệm trong game. Không kết nối tài khoản thật.', 3500);
    else G.ui.toast(this.site.id === 'hotel' ? 'Mời bạn tham quan. Thang máy ở cuối sảnh; bấm E chọn tầng. Các cửa phòng mở để bạn đi vào.' : p.id === 'bank' ? 'Mời bạn tham quan khu giao dịch, khu tư vấn tầng 2 và các tầng văn phòng bằng thang máy.' : 'Mời bạn tham quan.', 4000);
    return true;
  }
  doorState(door) { return door.states[Number(!this.closedDoors.has(door.id))]; }
  showDoors() {
    const b = this.current;
    this.G.W.marks = this.G.W.shade = [b.mark, ...b.doors.map(door => this.doorState(door).mark)];
    for (const door of b.doors)
      door.point.label = (this.closedDoors.has(door.id) ? 'E · Mở cửa ' : 'E · Đóng cửa ') + door.title;
  }
  toggleDoor(door) {
    const h = this.G.hero, [u, v] = this.current.s.uv(h.x, h.z);
    const open = this.closedDoors.has(door.id), next = door.states[Number(open)];
    if (overlaps(next.box, u, v, .36, h.y - this.site.y(this.k))) {
      this.G.ui.toast('Lùi khỏi cửa một bước để ' + (open ? 'mở' : 'đóng') + ' cửa', 2200);
      return;
    }
    if (open) this.closedDoors.delete(door.id); else this.closedDoors.add(door.id);
    this.showDoors();
    this.G.W.bump();
  }
  openMenu() { this.list('Chọn tầng · ' + this.site.title, this.site.names.map((n, k) => [(k === this.k ? '● ' : '') + n, () => this.travel(k)]), [], this.k); }
  list(head, rows, notes = [], at = 0) { // side card with buttons; arrows and Enter work too
    this.closeMenu(); const menu = this.menu = document.createElement('div'); this.choice = at; this.buttons = [];
    document.exitPointerLock?.();
    menu.addEventListener('keydown', e => { if (e.code === 'Enter' || e.code.startsWith('Arrow')) e.preventDefault(); });
    Object.assign(menu.style, { position: 'fixed', right: '24px', top: '110px', width: '290px', maxHeight: '70vh', overflow: 'auto', background: '#f6f0de', color: '#242e35', padding: '20px', borderRadius: '14px', zIndex: 45, boxShadow: '0 10px 45px #0009' });
    const title = document.createElement('h3'); title.textContent = head; menu.append(title);
    for (const n of notes) { const d = document.createElement('div'); d.textContent = n; d.style.padding = '3px 0'; menu.append(d); }
    rows.forEach(([n, f], k) => {
      const b = document.createElement('button'); b.textContent = n;
      Object.assign(b.style, { display: 'block', width: '100%', textAlign: 'left', padding: '10px', margin: '5px 0', border: '1px solid #cbbd98', borderRadius: '6px', background: k === at ? '#e5ca75' : '#fffdf6', cursor: 'pointer', color: '#293944' });
      b.onclick = f; b.onfocus = () => { this.choice = k; this.buttons.forEach((q, i) => { q.style.background = i === k ? '#e5ca75' : '#fffdf6'; }); }; menu.append(b); this.buttons.push(b);
    });
    const close = document.createElement('button'); close.textContent = 'Đóng · E / Esc'; close.onclick = () => this.closeMenu(); menu.append(close);
    document.body.append(menu); this.buttons[at].focus();
  }
  travel(k) {
    this.closeMenu(); this.G.quest.fade(this.site.names[k], () => { this.setLevel(k, 'lift'); this.G.ui.toast(this.name, 2200); });
  }
  closeMenu() { this.menu?.remove(); this.menu = null; }
  step(dt) {
    const G = this.G, h = G.hero, [u, v] = this.current.s.uv(h.x, h.z);
    if (abs(u) > this.site.w + 8 || v > 8 || v < -this.site.d - 8) return this.leave(true);
    if (!G.free && !G.busy && !G.ui.open && h.st === 'foot' && v > -2.1 && abs(u) < 3 && this.k === 0)
      return G.quest.fade('Ra ngoài ' + this.site.title, () => this.leave());
    const k = this.level(h.y); if (k !== this.k) this.setLevel(k);
    if (this.site.id === 'go') this.go.step(dt);
    const p = !G.ui.open && !G.busy && this.nearPoint();
    this.hint.textContent = p?.label || ''; this.hint.style.display = p && !this.menu ? 'block' : 'none';
  }
  light(env) {
    Object.assign(env, { dir: [.12, .985, .08], sunC: [.75, .73, .67], top: [.75, .75, .72], bot: [.90, .88, .82], zen: [.5, .5, .5], hor: [.5, .48, .45], glow: [0, 0, 0],
      night: 0, win: .5, fog: .00015, mist: 0, lamp: 0, sign: 1.0, exp: 1.02, sat: 1.1, bloom: .06, bloomT: 2.3, wet: 0, rain: 0, cloud: 0 });
    if (this.site.id === 'bank') { env.top = [.78, .75, .66]; env.bot = [.92, .88, .79]; }
  }
}
