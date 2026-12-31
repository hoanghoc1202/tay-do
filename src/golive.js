// What moves inside GO!: the escalators, the shoppers, the trolley in your hands, the basket and the till.
import { MK } from './mallkit.js';
import { GK } from './gokit.js';
const { sin, cos, atan2, hypot, max, min, random, PI } = Math, pick = a => a[random() * a.length | 0];
const KIND = ['nam1', 'nam1', 'nam3', 'tay', 'nu1', 'nu1', 'nu4', 'nu4', 'nu5', 'nu5'], STEP = .41, SPEED = .8;
const CLERK = ['GO! xin chào!', 'Hàng Tết đang giảm giá đó nha', 'Mình cần tìm món gì ạ?', 'Trái cây mới về sáng nay', 'Quầy tự tính tiền ở bên kia, nhanh lắm'];
export class GoLive {
  constructor(V) { this.V = V; this.bag = []; this.cart = 0; this.run = 0; this.tk = 3; this.toys = 0; }
  get cost() { return this.bag.reduce((s, q) => s + q[1], 0); }
  level() { // furniture of this floor, and of the other one where the well opens on it
    const V = this.V, s = V.site, o = [...V.current.inst], [a, b, va, vb] = s.stair;
    const I = V.make(1 - V.k).inst;
    for (let i = 0; i < I.length; i += 8) { const [u, v] = s.uv(I[i + 1], I[i + 3]); if (u > a - 9 && u < b + 7 && v < va + 5 && v > vb - 5) for (let j = 0; j < 8; j++) o.push(I[i + j]); }
    this.n = Math.floor((va - vb - 1.6) / STEP); this.i0 = o.length;
    const yaw = atan2(s.fx, s.fz); for (let l = 0; l < 2; l++) for (let n = 0; n < this.n; n++) o.push(MK.STEP, 0, 0, 0, yaw, 1.2, 0xffffff, 0);
    this.i1 = o.length; this.ext = new Float32Array(this.i1 + 8 * 40).fill(-1); this.ext.set(o);
    V.G.W.still = new Float32Array(V.current.inst); this.crowd(); return this.ext;
  }
  extra(dt) {
    const V = this.V, s = V.site, [, , va, vb] = s.stair, E = this.ext; if (!E) return new Float32Array();
    this.run = (this.run + dt * SPEED) % STEP; let i = this.i0; const L = this.n * STEP;
    for (let l = 0; l < 2; l++) for (let n = 0; n < this.n; n++, i += 8) { const d = n * STEP + (l ? STEP - this.run : this.run), v = va - .6 - d, [x, z] = s.P((s.lanes[l][0] + s.lanes[l][1]) / 2, v); E[i + 1] = x; E[i + 2] = s.y(0) + max(0, min(1, (va - v) / (va - vb))) * 5.2 - (d < .1 || d > L - .1 ? .06 : 0); E[i + 3] = z; }
    E.fill(-1, this.i1); i = this.i1;
    const put = (x, y, z, yaw) => { if (i < E.length) { E.set([GK.CART, x, y, z, yaw, 1, 0xffffff, 0], i); i += 8; } }, h = V.G.hero;
    if (this.cart && h.st === 'foot') put(h.x + sin(h.yaw) * .86, h.y, h.z + cos(h.yaw) * .86, h.yaw);
    for (const m of V.G.town.men) if (m.cart && !m.dead) put(m.x + sin(m.yaw) * .86, m.y, m.z + cos(m.yaw) * .86, m.yaw);
    return E;
  }
  crowd() {
    const V = this.V, T = V.G.town, s = V.site, f = V.current, q = { low: .4, med: .65, high: .9, ultra: 1.1 }[V.G.R.qn] || 1, mix = a => a.slice().sort(() => random() - .5),
      man = (kind, u, v, yaw) => { const m = T.make(kind, ...s.P(u, v), yaw); m.y = s.y(V.k); m.keep = 1; m.yaw0 = m.yaw; m.st = 'stay'; m.mask &= ~12; return m; };
    T.men = []; const base = atan2(s.fx, s.fz);
    const clerk = (kind, u, v, yaw, red) => { const m = man(kind, u, v, yaw); m.clerk = 1; m.P[1] = red ? [.62, .05, .07] : [.10, .16, .30]; };
    f.people.forEach((p, i) => clerk(p.kind, p.u, p.v, p.yaw, i % 3));
    for (const p of f.stand) if (p[3] === 'ban') clerk(pick(['nu1', 'nu4', 'nu5', 'nam3']), p[0], p[1], p[4] ?? base, 0);
    for (const p of mix(f.stand.filter(p => p[3] !== 'ban')).slice(0, 30 * q | 0)) { const m = man(pick(KIND), p[0], p[1], p[4] ?? base); T.idle(m, pick(['text', 'photo', 'talk'])); m.st = 'stay'; }
    for (const [u, v, d, h, act, yaw] of mix(f.seats).slice(0, 26 * q | 0)) { const m = man(pick(KIND), u, v, yaw ?? base + (d < 0 ? PI : 0)); m.st = 'sit'; m.h = h; m.act0 = act; }
    const N = 24 * q | 0; for (let i = 0; i < N; i++) {
      const R = f.routes[i % f.routes.length], a = random() * R.length | 0, j = () => random() * 1.1 - .55, m = man(pick(KIND), R[a][0] + j(), R[a][1] + j(), random() * 6.28);
      m.sp *= .7; m.at = a; m.dir = random() < .5 ? 1 : R.length - 1; m.cart = V.k && i % 3 === 1; m.plan = () => { m.at = (m.at + m.dir) % R.length; m.q.push(s.P(R[m.at][0] + j(), R[m.at][1] + j())); }; m.st = 'walk';
    }
  }
  lane(u) { return this.V.site.lanes.findIndex(([a, b]) => u > a - .12 && u < b + .12); }
  hands(b, on) { // on the handle of a trolley, and off it again
    if (on && !b.act) b.play('carry', 9, { loop: 1, in: .2, w: .17, cart: 1 }); else if (!on && b.act?.cart) b.act = null;
  }
  carry(o, dt) {
    const s = this.V.site, [, , va, vb] = s.stair, [u, v] = s.uv(o.x, o.z), l = this.lane(u); if (l < 0 || v > va - .15 || v < vb - .7) return;
    const d = (l ? 1 : -1) * SPEED * dt; o.x += s.fx * d; o.z += s.fz * d; o.y = this.V.floor(o.x, o.z, o.y);
  }
  step(dt) {
    const V = this.V, G = V.G, h = G.hero, s = V.site; if (!h.air && !G.free) this.carry(h, dt);
    this.hands(h.b, this.cart && h.st === 'foot'); for (const m of G.town.men) if (m.cart) this.hands(m.b, m.st === 'walk');
    const [u, v] = s.uv(h.x, h.z), [a, b, va, vb] = s.stair;
    if (this.cart && u > a && u < b && v < va && v > vb) { this.cart = 0; G.ui.toast('Xe đẩy để lại ở đầu thang, món đã chọn vẫn còn', 2400); }
    if (this.bag.length && V.k === 0 && !this.warned) { this.warned = 1; G.ui.toast('Còn ' + this.bag.length + ' món chưa tính tiền, quầy tính tiền ở tầng trên', 3200); }
    if ((this.tk -= dt) < 0) { this.tk = 9; const m = G.town.men.find(o => o.clerk && hypot(o.x - h.x, o.z - h.z) < 4.2); if (m) G.town.say(m, pick(CLERK), 3); }
  }
  leave() { this.cart = 0; this.hands(this.V.G.hero.b, 0); if (this.bag.length) { this.bag = []; this.V.G.ui.toast('Bạn đã trả lại hàng chưa tính tiền', 2600); } }
  // ---- things to do: true when handled here
  use(p) {
    const V = this.V, G = V.G, q = G.quest.s;
    if (p.id === 'cart') { this.cart = 1 - this.cart; G.ui.toast(this.cart ? 'Đã lấy xe đẩy. Bấm E ở bãi xe để trả' : 'Đã trả xe đẩy', 2200); return true; }
    if (p.id === 'basket') { V.list('Chọn món · còn ' + q.money + ' xu', p.set.map(([n, c]) => [n + ' · ' + c + ' xu', () => { if (!this.cart && this.bag.length >= 6) return G.ui.toast('Tay cầm hết nổi rồi, lấy xe đẩy ở cổng nha', 2400); this.bag.push([n, c]); this.warned = 0; G.ui.toast('Đã lấy ' + n + ' · ' + this.bag.length + ' món, tạm tính ' + this.cost + ' xu', 2200); }])); return true; }
    if (p.id === 'checkout') {
      if (!this.bag.length) { G.ui.toast('Giỏ đang trống, chọn hàng trước nha', 2400); return true; }
      const n = {}; for (const [a, c] of this.bag) (n[a] ||= [0, c])[0]++;
      V.list('Hoá đơn · ' + this.cost + ' xu', [['Trả ' + this.cost + ' xu', () => { const c = this.cost; if (q.money < c) return G.ui.toast('Chưa đủ xu, cần ' + c + ' xu', 2400); q.money -= c; G.hero.hp = min(G.hero.max, G.hero.hp + 15); this.bag = []; V.closeMenu(); G.quest.save(); G.ui.toast('Đã trả ' + c + ' xu. Cảm ơn bạn đã mua hàng!', 2800); }], ['Bỏ lại hết, không mua nữa', () => { this.bag = []; V.closeMenu(); }]], Object.entries(n).map(([a, [k, c]]) => k + ' × ' + a + ' · ' + k * c + ' xu')); return true;
    }
    if (p.id === 'game') { if (q.money < 10) G.ui.toast('Cần 10 xu để gắp', 2000); else { q.money -= 10; const w = random() < .3; if (w) this.toys++; G.quest.save(); G.ui.toast(w ? 'Gắp trúng rồi! Bạn có ' + this.toys + ' con thú bông' : 'Hụt rồi, càng gắp tuột ra mất', 2600); } return true; }
    if (p.id === 'phim') { G.ui.toast('Ở đây mới có sảnh rạp. Muốn ngồi xem phim thì qua rạp trên tầng cao Vincom', 3600); return true; }
    if (p.id === 'info') { G.ui.toast('Tầng trệt: tiệm và ẩm thực. Tầng trên: siêu thị, rạp phim, khu trò chơi. Thang cuốn ngay giữa sảnh', 4600); return true; }
  }
}
