// Going inside: shopkeepers, picking things off the shelf, and living at home.
import { ROOMS, Y0, roomAt, furniture } from './rooms.js';
import { SHOP } from './story.js';
import { headM } from './anim.js';
const { sin, cos, abs, hypot, atan2, min, random, round, PI } = Math,
  $ = s => document.querySelector(s),
  pick = a => a[random() * a.length | 0],
  vn = n => round(n).toLocaleString('vi-VN');
const HOME = {
  giuong: ['Giường ngủ', 'Ngủ một giấc cho khỏe'],
  tudo: ['Tủ đồ', 'Thay áo, thay quần'],
  tulanh: ['Tủ lạnh', 'Có sẵn đồ ăn, khỏi tốn tiền'],
  tv: ['Ti vi', 'Đổi đài nghe nhạc'],
  sotay: ['Bàn viết', 'Coi sổ nhiệm vụ, cất bàn chơi'],
  bon: ['Bồn rửa', 'Rửa mặt cho tỉnh'],
  bep: ['Bếp ga', 'Có mì gói với trứng, nấu cái rột'],
  bantho: ['Bàn thờ ông bà', 'Thắp nén nhang'],
  sofa: ['Ghế sa lông', 'Ngồi coi ti vi'],
  ghean: ['Ghế đẩu', 'Ngồi vô bàn'],
  quat: ['Công tắc quạt trần', 'Bật tắt quạt'],
  quayao: ['Quầy phụ kiện', 'Nón, kính, ba lô và áo kiểu'],
  catalog: ['Cuốn danh sách xe', 'Coi hết xe đang bán'],
  ghe: ['Ghế phòng chiếu', 'Có vé rồi thì ngồi xuống coi phim'],
  thang: ['Thang máy', 'Bấm gọi, đợi cửa mở rồi bước vô'],
  phim: ['Vé coi phim', 'Hai tiếng trong rạp, coi xong khỏe re']
},
  DO = {
    giuong: 'Đi ngủ',
    tudo: 'Mở tủ đồ',
    tulanh: 'Mở tủ lấy cơm ăn',
    bon: 'Rửa mặt',
    bep: 'Nấu tô mì',
    bantho: 'Thắp nhang',
    sofa: 'Ngồi xuống',
    ghean: 'Ngồi xuống',
    quat: 'Bật tắt quạt',
    quayao: 'Coi áo kiểu, nón, kính',
    tv: 'Đổi đài',
    sotay: 'Coi sổ',
    catalog: 'Coi danh sách xe',
    ghe: 'Ngồi coi phim',
    thang: 'Gọi thang máy',
    phim: 'Mua vé  ·  80 xu'
  };
export class Rooms {
  constructor(G) {
    this.G = G;
    this.all = ROOMS;
    furniture();
    this.who = {};
    this.cars = {};
    this.t = 0;
    this.in = null;
    this.it = null;
    this.cof = 0;
    this.full = 0;
    this.tag = $('#tag');
  }
  good(id) { return SHOP.find(o => o.id === id); }
  owned(o) {
    const s = this.G.quest.s;
    return o.own ? s.own.includes(o.id) : (o.wear || o.leg || o.gear) && s.closet.includes(o.id);
  }
  // the thing within reach that Học is looking at
  look() {
    const h = this.G.hero, r = this.in;
    if (!r || h.st !== 'foot' || h.air) return null;
    let b = null, m = 9;
    for (const o of r.items) {
      const dx = o.x - h.x, dz = o.z - h.z, d = hypot(dx, dz);
      if (d > o.R || abs(o.y - h.y) > 2.6) continue;
      const f = (dx * sin(h.yaw) + dz * cos(h.yaw)) / (d || 1),
        c = (dx * sin(h.cy) + dz * cos(h.cy)) / (d || 1),
        q = Math.max(f, c);
      if (q < .1 && d > .7) continue;
      const w = d - q * .7;
      if (w < m) {
        m = w;
        b = o;
      }
    }
    return b;
  }
  ask() {
    const o = this.it;
    if (!o) return '';
    if (DO[o.id]) return 'E|' + DO[o.id];
    const g = this.good(o.id), Q = this.G.quest;
    if (!g) return '';
    if (this.owned(g))
      return 'E|' + (g.own ? 'Gọi ' + g.name.toLowerCase() : Q.on(g) ? g.gear ? 'Cất đi' : 'Đang mặc rồi' : g.gear ? 'Đeo vô' : 'Mặc vô');
    return `E|Mua  ·  ${vn(Q.price(g))} xu`;
  }
  use() {
    const G = this.G, h = G.hero, Q = G.quest, o = this.it;
    if (!o || Q.dl || G.busy || G.ui.open || G.P.mode !== 'walk') return false;
    h.yaw = atan2(o.x - h.x, o.z - h.z);
    h.v = 0;
    const g = this.good(o.id);
    if (g) {
      const had = this.owned(g);
      if (g.up && Q.s.up[g.up] >= 1 + g.max) {
        G.ui.toast('Món này đủ bậc rồi', 2000);
        return true;
      }
      if (had && Q.on(g) && !g.gear && !g.own) return true;
      if (Q.buy(g.id)) {
        const dress = g.wear || g.leg || g.gear;
        if (!dress) h.b.play('give', .8, { in: .12 });
        if (g.food) G.after(.7, () => G.hands.take(g.food));
        else if (!had && !g.up && !dress) G.ui.toast(g.use === 'fire' ? 'Đốt lên rồi, chạy ra ngoài ngó lên trời đi!' : 'Xe đậu sẵn ngoài lề rồi đó, ra lấy đi', 3200);
        else if (!had && dress) G.ui.toast('Mua rồi, bận liền: ' + g.name.toLowerCase(), 2600);
        const w = this.who[this.in.id];
        if (!had && w)
          G.town.say(w, pick(['Cảm ơn nghen!', 'Bữa sau ghé nữa nghen.', 'Lựa khéo dữ!', 'Dạ em cảm ơn anh.'].slice(0, w.fem ? 4 : 3)), 2.6);
      }
      return true;
    }
    if (o.id === 'giuong') this.sleep(o);
    else if (o.id === 'phim') G.mall.cine.menu();
    else if (o.id === 'ghe') G.mall.cine.sit();
    else if (o.id === 'thang') G.mall.lift.call(o);
    else if (o.id === 'tudo') {
      Q.view = 'tu';
      if (this.in?.id === 'nha') G.hands.want.tudo = 1;
      G.ui.panel('shop');
      G.snd?.('ui');
    } else if (o.id === 'quayao') {
      Q.view = 'ao';
      G.ui.panel('shop');
      G.snd?.('ui');
    } else if (o.id === 'catalog') {
      Q.view = 'xe';
      G.ui.panel('shop');
      G.snd?.('ui');
    } else if (o.id === 'tv') G.sound.next();
    else if (o.id === 'sotay') {
      Q.save();
      G.ui.act('job');
    } else G.hands.home(o);
    return true;
  }
  sleep(o) {
    const G = this.G, h = G.hero, Q = G.quest, V = G.V;
    if (G.cops.stars) return G.ui.toast('Công an đang kiếm, ngủ sao nổi!', 2400);
    if (Q.cur?.s?.time) return G.ui.toast('Đang làm nhiệm vụ gấp mà', 2200);
    const r = this.in, back = [h.x, h.z], p = r.P(-3.25, -10.75), H = V.hour % 24, day = H >= 5 && H < 16.5;
    G.busy = true;
    h.x = p[0];
    h.z = p[1];
    h.y = Y0 + .56;
    h.yaw = r.yaw;
    h.st = 'lie';
    h.v = 0;
    h.b.fade(.5);
    G.after(1.5, () => Q.fade(day ? 'Chợp mắt tới xế chiều' : 'Ngủ một giấc tới sáng', () => {
      if (!day && H >= 5) this.nights = (this.nights || 0) + 1;
      V.hour = day ? 17.3 : 6;
      h.place(back[0], back[1], r.yaw + PI * .75, Y0);
      h.hp = h.max;
      h.st1 = 100;
      Q.save();
      G.after(1, () => G.ui.toast(day ? 'Dậy rồi. Chiều xuống, ra bến hóng gió đi' : 'Sáng rồi! Đầy máu, bàn chơi đã cất', 3200));
    }));
  }
  step(dt) {
    const G = this.G, h = G.hero, T = G.town, Q = G.quest;
    if (G.intro) return;
    if (this.cof > 0) {
      this.cof -= dt;
      h.st1 = 100;
    }
    this.full -= dt;
    const walk = G.P.mode === 'walk';
    if ((this.t -= dt) < 0 && G.W.marksReady && !G.mall.on) {
      this.t = .4;
      this.crew(T, Q, h);
    }
    const r = walk ? G.mall.on ? G.mall.room : roomAt(h.x, h.z) : null;
    if (r !== this.in) {
      this.in = r;
      if (r && h.st === 'foot') {
        const w = this.who[r.id];
        if (w) T.say(w, pick(r.hi), 3);
        else if (r.id === 'nha')
          G.ui.toast(Q.s.home ? pick(r.hi) : `Nhà của ${Q.name} đó. Lại gần giường, tủ đồ, tủ lạnh, ti vi rồi bấm E`, Q.s.home ? 1800 : 5200);
        if (r.id === 'nha') Q.s.home = 1;
      }
    }
    this.it = walk && !Q.dl && !G.busy && !G.ui.open && !G.mall.lift.in ? this.look() : null;
    this.label();
  }
  crew(T, Q, h) {
    const E = T.eye;
    if (!E) return;
    for (const r of ROOMS) {
      const d = hypot(r.at[0] - E[0], r.at[1] - E[2]), w = this.who[r.id], c = r.clerk;
      if (w && (w.dead || d > 90)) {
        w.dead = 1;
        this.who[r.id] = null;
      } else if (c && !w && d < 70) {
        const p = r.P(c[1], c[2]), m = this.who[r.id] = Q.man(c[0], p[0], p[1], r.yaw + c[3], c[4]);
        m.y = Y0;
        m.clerk = 1;
      }
      const K = this.cars[r.id];
      if (r.rides?.length) {
        if (!K && d < 130)
          this.cars[r.id] = r.rides.map(q => {
            const g = this.good(q.id), o = T.add(g.own, q.x, q.z, q.yaw, g.col);
            o.y = Y0 + .05;
            o.show = 1;
            o.keep = 1;
            headM(o.yaw, 0, 0, [0, 0, 0], o.M);
            return o;
          });
        else if (K && d > 170) {
          for (const o of K) o.gone = 1;
          this.cars[r.id] = null;
        }
      }
      // his own motorbike sleeps inside
      if (r.bike && d < 60 && d > (this.first ? 12 : 0) && (!Q.mine || Q.mine.gone) && T.men) {
        this.first = 1;
        const s = Q.s,
          id = [...s.own].reverse().find(i => {
            const g = this.G.heist.car(i);
            return g && ['so', 'ga', 'pkl'].includes(g.own);
          }),
          g = id && this.G.heist.car(id);
        if (g) {
          const p = r.P(...r.bike), t = s.tune?.[id], o = Q.mine = T.add(g.own, p[0], p[1], r.yaw, t?.col || g.col);
          o.y = Y0;
          o.keep = 1;
          o.hp = 100;
          o.oid = id;
          if (t) o.mod = { eng: t.eng || 0, brk: t.brk || 0, nos: t.nos || 0 };
        }
      }
    }
  }
  label() {
    const e = this.tag, o = this.it, G = this.G;
    if (!e) return;
    if (!o) {
      if (this.on) {
        this.on = null;
        e.style.opacity = 0;
        document.body.classList.remove('tagged');
      }
      return;
    }
    document.body.classList.add('tagged');
    const g = this.good(o.id), Q = G.quest, key = o.id + Q.s.money + Q.s.wear + Q.s.leg + (g ? this.owned(g) : '');
    if (this.on !== key) {
      this.on = key;
      const [n, s] = g ? [g.name + (g.up ? ` bậc ${Q.s.up[g.up]}` : ''), g.sub] : HOME[o.id];
      e.innerHTML = '<b></b><span></span><u></u>';
      e.children[0].textContent = n;
      e.children[1].textContent = s;
      e.children[2].textContent = g ? this.owned(g) ? 'Của mình' : vn(Q.price(g)) + ' xu' : '';
      e.children[2].className = g && !this.owned(g) && Q.s.money < Q.price(g) ? 'no' : '';
    }
    const V = G.V,
      F = G.R.aim(V),
      c = V.pos,
      th = Math.tan(V.fov / 2),
      dx = o.x - c[0],
      dy = o.y + .42 - c[1],
      dz = o.z - c[2],
      w = dx * F.f[0] + dy * F.f[1] + dz * F.f[2];
    if (w < .3) {
      e.style.opacity = 0;
      this.on = null;
      return;
    }
    const x = (dx * F.rt[0] + dz * F.rt[2]) / w / th / F.as, y = (dx * F.up[0] + dy * F.up[1] + dz * F.up[2]) / w / th;
    e.style.opacity = 1;
    e.style.transform = `translate(${Math.max(130, min(innerWidth - 130, (x * .5 + .5) * innerWidth)) | 0}px,${Math.max(120, min(innerHeight - 190, (.5 - y * .5) * innerHeight)) | 0}px) translate(-50%,-100%)`;
  }
  // light of the nearest place, for the shader
  light(env) {
    if (this.G.mall.on) {
      this.G.R.room = null;
      this.G.mall.light(env);
      return;
    }
    const c = this.G.V.pos;
    let b = null, m = 90;
    for (const r of ROOMS) {
      const d = hypot(r.at[0] - c[0], r.at[1] - c[2]);
      if (d < m) {
        m = d;
        b = r;
      }
    }
    const R = this.G.R;
    if (!b || c[1] > 40) {
      R.room = null;
      return;
    }
    R.room = [b.at[0], b.at[1], b.s, b.c, b.w / 2, b.d, b.h + Y0, .80 * b.sky / env.exp];
    if (roomAt(c[0], c[2])) env.rain = 0;
  }
}
