// Học's phone: own vehicles, side jobs, camera and album, radio, contacts.
import { vnd, to } from './money.js';
import { SPOTS } from './spots.js';
import { RADIO, CALL } from './say.js';
import { SHOP } from './story.js';
import { route, nearRoad } from './route.js';
import { waterAt, KINDS } from './drive.js';
import { clamp } from './util.js';
const $ = s => document.querySelector(s),
  { sin, cos, abs, min, max, hypot, atan2, PI, random, round } = Math,
  rr = (a, b) => a + random() * (b - a),
  pick = a => a[random() * a.length | 0],
  JOB = { mon: 55000, taxi: 20000, chup: 300000, gio: 200000, rac: 250000 };
const IC = {
  san: 'M14.5 4a5.5 5.5 0 1 0 .1 0M10.5 13.5L4 20v-3M6.5 17.5l2 2M15.5 8.5h.1',
  xe: 'M3 15h18v-4l-2.5-5h-13L3 11zM6 15v3M18 15v3M4 11h16',
  viec: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  anh: 'M4 8h4l1.5-2.5h5L16 8h4v11H4zM12 10.2a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4',
  album: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.1',
  radio: 'M4 9h16v10H4zM7 9l9-5M8 14.5a1.8 1.8 0 1 0 .1 0M14 12.5h4M14 15.5h4',
  goi: 'M6 4h3l1.6 4-2 1.6a11 11 0 0 0 5.8 5.8l1.6-2 4 1.6v3a2 2 0 0 1-2 2A16 16 0 0 1 4 6a2 2 0 0 1 2-2',
  job: 'M6 4h12v17l-6-4-6 4zM9 9h6M9 12.5h6',
  shop: 'M4 9l1.5-4h13L20 9M5 9v11h14V9M4 9h16M10 20v-6h4v6',
  map: 'M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14'
};
const APPS = [
  ['xe', 'Gọi xe', '#2f7fd1'],
  ['viec', 'Việc làm', '#d9822b'],
  ['san', 'Săn xe', '#2b2f36'],
  ['anh', 'Máy ảnh', '#3f4a52'],
  ['album', 'Album', '#b3477f'],
  ['radio', 'Radio', '#c0413a'],
  ['goi', 'Danh bạ', '#2f9a62'],
  ['map', 'Bản đồ', '#3c8f93'],
  ['job', 'Nhiệm vụ', '#b8902c'],
  ['shop', 'Mua đồ', '#6a62c4']
];
export class Phone {
  constructor(G) {
    this.G = G;
    this.at = 'home';
    this.cam = 0;
    this.album = G.store.get('album', []);
    this.full = null;
    $('#ph-back').onclick = () => { if (this.at === 'home') G.ui.panel(null); else this.show('home'); };
    $('#snap-self').onclick = () => this.flip();
    $('#snap-go').onclick = () => this.shoot();
    $('#snap-x').onclick = () => this.shut();
  }
  open() { this.show('home'); }
  el(t, c, txt) {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (txt != null) e.textContent = txt;
    return e;
  }
  row(a, b, right, fn, dim) {
    const e = this.el(fn ? 'button' : 'div', 'pr' + (dim ? ' dim' : '')), d = this.el('div');
    d.append(this.el('b', '', a), this.el('span', '', b));
    e.append(d);
    if (right) e.append(this.el('u', '', right));
    if (fn) e.onclick = fn;
    this.box.append(e);
    return e;
  }
  show(at) {
    const G = this.G, Q = G.quest, s = Q.s;
    this.at = at;
    const B = this.box = $('#ph-in');
    B.textContent = '';
    B.scrollTop = 0;
    $('#ph-back').textContent = at === 'home' ? 'Cất máy' : 'Quay lại';
    $('#ph-t').textContent = at === 'home' ? 'Điện thoại của ' + Q.name : APPS.find(a => a[0] === at)?.[1] || 'Hình đã chụp';
    B.className = at === 'home' ? 'home' : at === 'album' ? 'album' : '';
    if (at === 'home') {
      for (const [id, n, c] of APPS) {
        const b = this.el('button', 'app');
        b.innerHTML = `<i style="background:${c}"><svg viewBox="0 0 24 24"><path d="${IC[id]}"/></svg></i><span></span>`;
        b.lastChild.textContent = n;
        b.onclick = () => {
          G.snd?.('ui');
          if (id === 'anh') this.camera();
          else if (id === 'map') G.ui.panel('map');
          else if (id === 'job') {
            Q.book();
            G.ui.panel('job');
          } else if (id === 'shop') G.ui.panel('shop'); else this.show(id);
        };
        B.append(b);
      }
    }
    if (at === 'xe') {
      if (!s.own.length)
        this.row('Chưa có xe riêng', 'Vô mục Mua đồ, mua rồi thì gọi lúc nào cũng có', 'Mua', () => G.ui.panel('shop'));
      for (const id of s.own) {
        const o = G.heist.car(id);
        if (!o) continue;
        this.row(o.name, 'Đậu sát lề gần chỗ bạn đứng', 'Gọi', () => {
          G.ui.panel(null);
          Q.bring(id);
        });
      }
      this.row('Xe ôm đưa đi', 'Chọn chỗ trên danh sách địa điểm, tới liền', 'Chọn', () => G.ui.panel('spots'));
    }
    if (at === 'viec') {
      const c = Q.cur;
      if (c)
        this.row(c.m.name, 'Đang làm việc này. Xong hoặc bỏ rồi mới nhận việc khác.', 'Bỏ', () => {
          Q.drop();
          this.show('viec');
        });
      const go = J => () => {
        if (Q.cur) {
          G.ui.toast('Đang dở một việc rồi, làm xong đã nghen', 2400);
          return;
        }
        const m = J();
        if (!m) {
          G.ui.toast('Chỗ này vắng quá, ra gần đường rồi thử lại', 2600);
          return;
        }
        G.ui.panel(null);
        Q.start(m);
      };
      this.row('Chạy xe ôm', Q.app ? 'App đang bật. Lên xe máy chạy vòng vòng, khách sẽ vẫy.' : 'Bật app rồi lên xe máy, khách vẫy liên tục', Q.app ? 'Tắt' : 'Bật', () => {
        Q.app = !Q.app;
        Q.cabT = .5;
        this.show('viec');
      });
      this.row('Giao đồ ăn', 'Lấy món ở quán, chạy ba nhà trước khi nguội', vnd(JOB.mon), go(() => this.food()), c);
      this.row('Chạy taxi', 'Hãng giao xe, đón khách rồi đưa tới nơi', 'từ ' + vnd(JOB.taxi), go(() => this.taxi()), c);
      this.row('Chụp hình thuê', 'Báo cần hình một địa điểm nổi tiếng', vnd(JOB.chup), go(() => this.photo()), c);
      this.row('Chạy tính giờ', 'Qua hết cột sáng, còn dư giờ thì thêm tiền', 'từ ' + vnd(JOB.gio), go(() => this.dash()), c);
      this.row('Vớt rác trên sông', 'Lái vỏ lãi gom mười bao rác trôi', vnd(JOB.rac), go(() => this.trash()), c);
      this.row('Câu cá', 'Ra sát mép sông, bấm E để thả câu. Cá ngon bán được giá.', '');
    }
    if (at === 'san') {
      const c = Q.cur;
      if (c)
        this.row(c.m.name, 'Đang làm việc này, xong mới nhận đơn khác', 'Bỏ', () => {
          Q.drop();
          this.show('san');
        });
      G.heist.orders().forEach((o, i) => this.row(`${KINDS[o.kind].name} màu ${o.cn}`, 'Hay đậu gần ' + o.near, vnd(o.pay), () => {
        if (Q.cur) return G.ui.toast('Đang dở một việc rồi, làm xong đã nghen', 2400);
        G.ui.panel(null);
        Q.start(G.heist.take(i));
      }, c));
      this.row('Bán xe lẻ', 'Xe nào lấy được cũng đem tới tiệm Ba Lốp trên đại lộ Hòa Bình. Hết sao mới bán được.', '');
    }
    if (at === 'album') {
      if (!this.album.length)
        this.row('Chưa có tấm nào', 'Mở máy ảnh, đi chụp Ninh Kiều đi', 'Chụp', () => this.camera());
      this.album.forEach((p, i) => {
        const b = this.el('button', 'pic');
        b.style.backgroundImage = `url(${p.u})`;
        b.append(this.el('span', '', p.n));
        b.onclick = () => this.look(i);
        B.append(b);
      });
    }
    if (at === 'radio') {
      const S = G.sound;
      this.row('Nghe cả khi đi bộ', S.ear ? 'Đang đeo tai nghe' : 'Chỉ nghe trên xe', S.ear ? 'Tháo ra' : 'Đeo tai nghe', () => {
        S.ear = !S.ear;
        S.at = 0;
        this.show('radio');
      });
      RADIO.forEach((r, i) => this.row(r.n, r.f ? 'FM ' + r.f : 'Chỉ nghe tiếng phố', i === S.st ? 'Đang mở' : '', () => {
        S.tune(i);
        this.show('radio');
      }));
    }
    if (at === 'goi') {
      const st = G.cops.stars;
      this.row('Linh', 'Hướng dẫn viên', 'Gọi', () => this.say('L', pick(CALL.L)));
      this.row('Dì Tư', 'Kêu đồ ăn, đầy máu liền', vnd(40000), () => {
        if (s.money < 40000) return G.ui.toast('Không đủ tiền rồi', 2000);
        Q.gain(-40000, 0);
        this.say('T', CALL.T[0]);
        G.after(4, () => {
          G.hero.hp = G.hero.max;
          G.snd?.('coin');
          G.hands.pay(40000);
          G.ui.toast('Bánh cống tới rồi. Ăn xong khỏe re!', 2600);
        });
      });
      this.row('Chú Bảy', 'Mượn vỏ lãi, phải đứng gần sông', 'Gọi', () => this.boat());
      this.row('Khang Đen', st ? 'Nhờ dụ công an đi chỗ khác' : 'Bạn đua xe, nhiều chiêu', st ? vnd(st * 2000000) : 'Gọi', () => {
        if (!st) return this.say('K', CALL.K[1]);
        if (!s.done.dua)
          return G.ui.toast('Khang chưa thân tới mức đó. Thắng cuộc đua với Khang trước đã.', 3000);
        if (s.money < st * 2000000) return G.ui.toast('Không đủ tiền rồi', 2000);
        Q.gain(-st * 2000000, 0);
        this.say('K', CALL.K[0]);
        G.after(3.5, () => { if (G.cops.stars) G.cops.clear(); });
      });
    }
  }
  say(k, t) {
    const G = this.G;
    t = G.quest.text(t);
    G.ui.panel(null);
    const n = { L: 'Linh', T: 'Dì Tư', B: 'Chú Bảy', K: 'Khang Đen' }[k];
    G.sound?.speak(t);
    G.ui.toast(`${n}: ${t}`, 5200);
  }
  water() {
    const G = this.G, h = G.hero, W = G.W;
    for (let r = 5; r < 34; r += 2)
      for (let i = 0; i < 16; i++) {
        const a = i * .3927, x = h.x + sin(a) * r, z = h.z + cos(a) * r;
        if ([[0, 0], [3.6, 0], [-3.6, 0], [0, 3.6], [0, -3.6]].every(q => waterAt(W, x + q[0], z + q[1])) && !G.town.rides.some(o => !o.gone && hypot(o.x - x, o.z - z) < 7)) return [x, z, a];
      }
    return null;
  }
  boat() {
    const G = this.G, h = G.hero, W = G.W;
    let b = null;
    for (let r = 4; r < 30 && !b; r += 2)
      for (let i = 0; i < 16; i++) {
        const a = i * .3927, x = h.x + sin(a) * r, z = h.z + cos(a) * r;
        if ([[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].every(q => waterAt(W, x + q[0], z + q[1])) && !G.town.rides.some(o => !o.gone && hypot(o.x - x, o.z - z) < 7)) {
          b = [x, z, a];
          break;
        }
      }
    if (!b) return G.ui.toast('Đứng gần sông hơn rồi gọi chú Bảy nghen', 2600);
    const r = G.town.add('volai', b[0], b[1], b[2] + 1.57, [.10, .26, .40]);
    r.y = -1.3;
    r.keep = 1;
    if (this.loan && !this.loan.rider) this.loan.gone = 1;
    this.loan = r;
    G.quest.mark = r;
    this.say('B', CALL.B[0]);
  }
  // ---- jobs from the app
  pt(x0, z0, a, b) {
    const G = this.G;
    for (let i = 0; i < 60; i++) {
      const q = rr(0, 6.283), d = rr(a, b), x = x0 + sin(q) * d, z = z0 + cos(q) * d, n = nearRoad(G.city, x, z, 1);
      if (!n || n.d > 40 || n.e.h || n.e.custom || n.e.cls > 7 || G.W.wet(n.x, n.z)) continue;
      const p = [n.x - n.uz * (n.e.hw + 1.3), n.z + n.ux * (n.e.hw + 1.3)];
      if (!G.W.hit(p[0], p[1], .5, 0)) return p;
    }
    return null;
  }
  len(P) {
    let l = 0;
    for (let i = 1; i < P.length; i++) {
      const R = route(this.G.city, ...P[i - 1], ...P[i]);
      for (let k = 1; k < R.length; k++) l += hypot(R[k][0] - R[k - 1][0], R[k][1] - R[k - 1][1]);
    }
    return l;
  }
  food() {
    const h = this.G.hero, a = this.pt(h.x, h.z, 60, 220);
    if (!a) return;
    const D = [];
    let c = a;
    for (let i = 0; i < 3; i++) {
      const p = this.pt(...c, 140, 380);
      if (!p) return;
      D.push(p);
      c = p;
    }
    const t = round(this.len([a, ...D]) / 6.2 + 45);
    return {
      id: 'mon',
      rep: 1,
      name: 'Giao đồ ăn',
      pay: JOB.mon,
      xp: 50,
      steps: [{ go: a, r: 5, text: 'Ghé quán lấy đồ ăn' }, { drop: D, time: t, text: 'Giao trước khi nguội' }]
    };
  }
  taxi() {
    const h = this.G.hero, a = this.pt(h.x, h.z, 90, 260);
    if (!a) return;
    const S = SPOTS.filter(s => s.at && hypot(s.at[0] - a[0], s.at[1] - a[1]) > 350), s = pick(S);
    return {
      id: 'taxi',
      rep: 1,
      name: 'Chạy taxi',
      pay: to(JOB.taxi + hypot(s.at[0] - a[0], s.at[1] - a[1]) * 17),
      xp: 60,
      steps: [
        { give: 'taxi', at: [h.x, h.z], text: 'Lên chiếc taxi hãng giao' },
        {
          fare: { from: a, to: [s.at[0], s.at[1]], kind: pick(['nu1', 'nu4', 'nam2', 'tay']), car: 1 },
          by: 'car',
          text: 'Tới đón khách',
          text2: 'Đưa khách tới ' + s.name
        }
      ]
    };
  }
  photo() {
    const s = this.G.quest.s,
      L = SPOTS.filter(p => p.at),
      p = pick(L.filter(q => !s.shots.includes(q.id)).length ? L.filter(q => !s.shots.includes(q.id)) : L);
    return {
      id: 'chup',
      rep: 1,
      name: 'Chụp hình thuê',
      pay: JOB.chup,
      xp: 50,
      steps: [{ photo: p.id, text: `Tới ${p.name}, bấm T mở điện thoại, chọn Máy ảnh rồi chụp` }]
    };
  }
  dash() {
    const h = this.G.hero, D = [];
    let c = [h.x, h.z], a = rr(0, 6.28);
    for (let i = 0; i < 8; i++) {
      a += rr(.4, 1);
      const p = this.pt(c[0] + sin(a) * 160, c[1] + cos(a) * 160, 0, 70);
      if (!p) continue;
      const n = nearRoad(this.G.city, ...p, 1);
      D.push([n.x, n.z]);
      c = [n.x, n.z];
    }
    if (D.length < 5) return;
    return {
      id: 'gio',
      rep: 1,
      name: 'Chạy tính giờ',
      pay: JOB.gio,
      xp: 60,
      steps: [{ dash: D, time: round(this.len([[h.x, h.z], ...D]) / 9 + 22), text: 'Chạy qua các cột sáng' }]
    };
  }
  trash() {
    const G = this.G, L = G.life.l, h = G.hero, [, u] = L.near(clamp(h.x, 90, 420), clamp(h.z, -330, 200)), P = [];
    for (let i = 0; i < 80 && P.length < 10; i++) {
      const p = L.at(u + rr(-170, 170), rr(-58, 58));
      if (waterAt(G.W, p.x, p.z) && [[7, 0], [-7, 0], [0, 7], [0, -7]].every(q => waterAt(G.W, p.x + q[0], p.z + q[1])) && P.every(q => hypot(q[0] - p.x, q[1] - p.z) > 22)) P.push([p.x, p.z]);
    }
    if (P.length < 6) return;
    P.sort((a, b) => L.near(...a)[1] - L.near(...b)[1]);
    return {
      id: 'rac',
      rep: 1,
      name: 'Vớt rác trên sông',
      pay: JOB.rac,
      xp: 80,
      steps: [{ ride: 'volai', text: 'Xuống vỏ lãi ở bến tàu' }, { ring: P, by: 'boat', trash: 1, text: 'Gom bao rác trôi trên sông' }]
    };
  }
  // ---- the camera
  camera() {
    const G = this.G, h = G.hero;
    if (G.P.mode !== 'walk' || h.st !== 'foot') {
      G.ui.toast('Đứng dưới đất rồi mới chụp hình được', 2400);
      return;
    }
    G.ui.panel(null);
    this.cam = 1;
    this.self = 0;
    this.fov = 1.0;
    h.cp = clamp(h.cp, -.25, .4);
    document.body.classList.add('snap');
    this.tip();
  }
  tip() {
    $('#snap-tip').textContent = this.G.touchy ? '' : 'Bấm chuột để chụp, lăn chuột để phóng gần, E để tự chụp mình, T để thoát';
  }
  shut() {
    if (!this.cam) return;
    this.cam = 0;
    document.body.classList.remove('snap');
    this.G.hero.b.act = null;
  }
  flip() {
    this.self = this.self ? 0 : 1;
    const h = this.G.hero;
    if (this.self) {
      this.fov = .95;
      h.cp = -.04;
      h.b.play('wave', 30, { loop: 1, in: .3 });
    } else h.b.act = null;
  }
  zoom(d) { this.fov = clamp(this.fov * Math.exp(d * .0008), .22, 1.25); }
  view(dt, V) {
    const h = this.G.hero,
      p = clamp(h.cp, -.9, 1.1),
      y = h.cy,
      f = [sin(y) * cos(p), sin(p), cos(y) * cos(p)],
      k = this.self ? -1.05 : .22,
      hy = h.y + (this.self ? 1.5 : 1.62);
    if (h.st !== 'foot') return this.shut();
    let d = k;
    if (this.self) {
      h.yaw = y + PI;
      for (let q = .3; q < 1.05; q += .1)
        if (this.G.W.hit(h.x - f[0] * q, h.z - f[2] * q, .15, h.y)) {
          d = -max(.35, q - .1);
          break;
        }
    }
    const r = [-cos(y), sin(y)], o = this.self ? .16 : 0;
    V.pos = [h.x + f[0] * d + r[0] * o, hy + f[1] * d, h.z + f[2] * d + r[1] * o];
    V.yaw = y;
    V.pitch = p;
    V.fov = this.fov;
    V.near = .1;
  }
  shoot() {
    if (this.cam && !(this.cd > this.G.clock)) {
      this.cd = this.G.clock + .5;
      this.want = 1;
    }
  }
  // called right after the frame is drawn
  take(cv) {
    if (!this.want) return;
    this.want = 0;
    const G = this.G,
      c = document.createElement('canvas'),
      W = c.width = 960,
      H = c.height = 540,
      k = max(W / cv.width, H / cv.height),
      w = W / k,
      h = H / k;
    c.getContext('2d').drawImage(cv, (cv.width - w) / 2, (cv.height - h) / 2, w, h, 0, 0, W, H);
    const u = c.toDataURL('image/jpeg', .76);
    let sp = null, bd = 1e9;
    const V = G.V;
    for (const p of SPOTS) {
      if (!p.at) continue;
      const d = hypot(p.m[0] - V.pos[0], p.m[1] - V.pos[2]);
      if (d > 130) continue;
      const q = G.quest.project(p.m[0], 4, p.m[1]);
      if (d < 48 || q[2] > 0 && abs(q[0]) < .95) if (d < bd) {
        bd = d;
        sp = p;
      }
    }
    const e = $('#flash');
    e.animate?.([{ opacity: .9 }, { opacity: 0 }], { duration: 380 });
    G.snd?.('shot');
    this.album.unshift({ u, n: sp ? sp.name : $('#place b').textContent });
    this.album.length = min(this.album.length, 18);
    G.store.set('album', this.album);
    if (!localStorage.getItem('taydo.album')?.includes(u.slice(-40))) {
      this.album.length = min(this.album.length, 8);
      G.store.set('album', this.album);
    }
    const Q = G.quest, s = Q.s, cur = Q.cur;
    if (sp && cur?.s?.photo === sp.id) {
      this.shut();
      Q.next();
    } else if (sp && !s.shots.includes(sp.id)) {
      s.shots.push(sp.id);
      Q.gain(50000, 30, `Tấm đẹp! ${sp.name} vô album`);
    } else G.ui.toast('Đã lưu vào album', 1500);
  }
  look(i) {
    const p = this.album[i];
    this.box.textContent = '';
    this.box.className = 'one';
    $('#ph-t').textContent = p.n;
    const im = this.el('img');
    im.src = p.u;
    im.alt = p.n;
    this.box.append(im);
    this.row('Lưu về máy tính', 'Tải tấm hình này xuống', 'Lưu', () => {
      const a = document.createElement('a');
      a.href = p.u;
      a.download = 'tay-do.jpg';
      a.click();
    });
    this.row('Xóa tấm này', '', 'Xóa', () => {
      this.album.splice(i, 1);
      this.G.store.set('album', this.album);
      this.show('album');
    });
    this.at = 'pic';
    $('#ph-back').textContent = 'Quay lại';
  }
}
