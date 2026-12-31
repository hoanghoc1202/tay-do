// Screening room one, on the top floor behind the ticket hall: raked velvet seats, a wide screen that really plays,
// house lights that go down, and the light of the picture on every face.
// In shopping centre coordinates (u along the street, v out towards it) the screen stands at u = SU and everybody looks towards -u.
import { vnd } from './money.js';
import { Frame, F, G as MG } from './mesh.js';
import { L } from './layers.js';
import { MK } from './mallkit.js';
import FILM from 'virtual:film';
import { inlineAsset, remoteAsset } from './assets.js';
const { sin, cos, abs, min, max, hypot, atan2, PI, exp, random } = Math,
  $ = s => document.querySelector(s),
  mix = (a, b, t) => a + (b - a) * t,
  clamp = (x, a, b) => max(a, min(b, x)),
  turn = a => atan2(sin(a), cos(a));
export const HALL = { u0: 21.12, u1: 45.6, v0: -44.9, v1: -32.02, top: 8.4, door: [-44.65, -43.2] };
const SU = 22.9, CV = -38.45, SW = 9.2, SH = SW / 1.85, SY = 1.25,
  ROWS = 12, PITCH = 1.2, RISE = .36, R0 = 29.2, SEATS = 16, SP = .62, S0 = CV - SEATS * SP / 2, S1 = CV + SEATS * SP / 2;
export const rake = u => clamp((u - R0) / PITCH, 0, ROWS - 1) * RISE;
const deck = u => clamp(Math.floor((u - R0) / PITCH), 0, ROWS - 1) * RISE;
const inside = (u, v) => u > HALL.u0 - .1 && u < HALL.u1 && v > HALL.v0 && v < HALL.v1;
const LET = 'ABCDEFGHIJKL';
const PRICE = 80000;

// ---- the room itself
export function buildHall(b) {
  const { m, H } = b, { u0, u1, v0, v1, top } = HALL, dk = [58, 44, 48], W = [255, 255, 255];
  m.g = MG.SOLID;
  // carpet: flat front, then steps
  const rug = [116, 34, 40], rug2 = [88, 28, 34];
  m.mat(L.WHITE, rug);
  H.top(u0 - .14, R0, .004, v0, v1, 0, 0, 6, 9, 235);
  for (let i = 0; i < ROWS; i++) {
    const u = R0 + i * PITCH, y = i * RISE, e = i === ROWS - 1 ? u1 : u + PITCH;
    m.mat(L.WHITE, i % 2 ? rug : rug2);
    H.top(u, e, y + .004, v0, v1, 0, 0, 1, 9, 235);
    if (!i) continue;
    m.mat(L.WHITE, [70, 24, 30]);
    H.right(u, y - RISE, y + .004, v0, v1); // risers seen from the screen
    H.left(u, y - RISE, y + .004, v0, v1);
    for (const [a, c] of [[v0, S0 - .06], [S1 + .06, v1]]) { // a half step in each aisle, with a line of light on the edge
      m.mat(L.WHITE, rug);
      H.box(u - PITCH / 2, u, y - RISE, y - RISE / 2, a, c, 'lrt');
      m.g = MG.DETAIL;
      b.led([255, 190, 110], 170);
      H.box(u - .012, u + .004, y - .03, y + .008, a + .05, c - .05, 'lt');
      H.box(u - PITCH / 2 - .012, u - PITCH / 2 + .004, y - RISE / 2 - .03, y - RISE / 2 + .006, a + .05, c - .05, 'lt');
      m.g = MG.SOLID;
    }
  }
  // side walls: fabric panels of three depths between slim gold lights
  for (const [v, s] of [[v0, 1], [v1, -1]]) {
    const Q = new Frame(m, H.X(0, v), H.Z(0, v), H.fx * s, H.fz * s);
    Q.y = H.y;
    m.mat(L.WHITE, [40, 30, 34]);
    s > 0 ? H.front(u0, u1, 0, top, v, 0, 0, 1, 1, 210, 235) : H.back(u0, u1, 0, top, v, 0, 0, 1, 1, 210, 235);
    let n = 0;
    for (let u = SU + 1.2; u < u1 - .6; u += 1.13, n++) {
      const y = rake(u) + .25, d = [.06, .12, .09][n % 3], c = [[92, 34, 42], [66, 40, 48], [112, 44, 46]][n % 3];
      const a = s > 0 ? u : -u - 1.05;
      m.mat(L.WHITE, c);
      Q.box(a, a + 1.05, y, top - .5, .0, d, 'flrtu');
      m.g = MG.DETAIL;
      m.mat(L.WHITE, c.map(q => q * .82));
      for (let h = y + 1; h < top - .8; h += 1.02) Q.box(a, a + 1.05, h, h + .018, d - .01, d + .004, 'f');
      if (n % 3 === 1) {
        b.led([255, 176, 92], 215);
        Q.box(a + .50, a + .55, y + 1.5, y + 3.3, d, d + .03, 'flrtu');
        m.mat(L.WHITE, [188, 146, 82], F.SHINY);
        Q.box(a + .44, a + .61, y + 1.42, y + 1.5, d, d + .06, 'flrtu');
        Q.box(a + .44, a + .61, y + 3.3, y + 3.38, d, d + .06, 'flrtu');
      }
      if (n % 5 === 2) { // surround loudspeakers
        m.mat(L.WHITE, [22, 22, 26], F.SHINY);
        Q.box(a + .25, a + .8, top - 1.9, top - 1.1, d, d + .3, 'flrtu');
        m.mat(L.WHITE, [52, 52, 58]);
        Q.front(a + .29, a + .76, top - 1.86, top - 1.14, d + .304);
      }
      m.g = MG.SOLID;
    }
    // skirting light along the flat part
    b.led([255, 150, 80], 130);
    Q.box(s > 0 ? SU + .1 : -R0, s > 0 ? R0 : -SU - .1, .08, .11, 0, .02, 'fu');
  }
  // back wall with the projection window
  m.mat(L.WHITE, [70, 34, 42]);
  H.left(u1, 0, top, v0, v1, 0, 0, 1, 1, 220, 235);
  m.mat(L.WHITE, [24, 22, 26], F.SHINY);
  H.box(u1 - .1, u1, 6.75, 7.75, CV - 1.5, CV + 1.5, 'lftbu');
  b.led([190, 214, 255], 215);
  H.left(u1 - .104, 7.02, 7.34, CV - .35, CV + .05);
  // ceiling: dark, with stepped ribs and small stars of light
  m.mat(L.WHITE, [34, 28, 32]);
  H.under(u0 - .14, u1, top, v0, v1);
  for (let u = 26; u < u1 - 1; u += 3.2) {
    m.mat(L.WHITE, [54, 42, 46]);
    H.box(u, u + 1.7, top - .28, top, v0 + .8, v1 - .8, 'fblru');
    b.led([255, 206, 140], 165);
    H.box(u + 1.7, u + 1.73, top - .1, top - .05, v0 + .8, v1 - .8, 'rfu');
  }
  m.g = MG.DETAIL;
  for (let i = 0; i < 90; i++) {
    const u = 24.6 + b.R.n() * 20, v = v0 + .4 + b.R.n() * 12, r = .012 + b.R.n() * .016;
    b.led(i % 5 ? [255, 236, 206] : [180, 210, 255], 235);
    H.under(u - r, u + r, top - .29, v - r, v + r);
  }
  m.g = MG.SOLID;
  // screen wall, black frame, red light behind it, stage and front loudspeakers
  const pw = HALL.door[1] + .08;
  m.mat(L.WHITE, [30, 24, 28]);
  H.right(SU, 0, top, pw, v1);
  H.right(u0 - .13, 2.4, top, v0, pw); // over the way in
  H.front(u0 - .14, SU, 0, top, v0 + .001);
  H.back(u0 - .14, SU, 0, top, pw);
  H.right(SU, 2.4, top, v0, pw);
  H.under(u0 - .14, SU, 2.4, v0, pw);
  const A = CV - SW / 2, B = CV + SW / 2, T = SY + SH;
  m.mat(L.WHITE, [10, 10, 12]);
  H.box(SU, SU + .10, SY - .16, T + .16, A - .10, B + .14, 'rfbtu');
  b.led([255, 46, 40], 190);
  for (const [a, c, y, z] of [[A - .10, B + .14, SY - .2, SY - .17], [A - .10, B + .14, T + .17, T + .2]]) H.box(SU, SU + .03, y, z, a, c, 'rtu');
  m.mat(L.WHITE, [26, 20, 22], F.SHINY);
  H.box(SU, SU + 1.3, 0, .55, pw, v1, 'rft', .5);
  b.led([255, 120, 60], 150);
  H.box(SU + 1.3, SU + 1.31, .44, .47, pw, v1, 'r');
  for (const v of [A + 1.2, CV, B - 1.2]) {
    m.mat(L.WHITE, [18, 18, 20], F.SHINY);
    H.box(SU + .2, SU + .8, .55, 1.02, v - .7, v + .7, 'rfbt');
    m.mat(L.WHITE, [48, 48, 54]);
    H.right(SU + .804, .59, .98, v - .66, v + .66);
  }
  // way out sign over the passage
  b.led([40, 220, 110], 220);
  H.box(SU, SU + .05, 2.52, 2.80, v0 + .3, pw - .3, 'rfbtu');
  m.mat(L.WHITE, [232, 255, 240], F.SIGN, 235);
  for (const [a, c, y, z] of [[.42, .52, 2.58, 2.74], [.52, .72, 2.64, 2.68], [.78, .98, 2.58, 2.74]]) H.right(SU + .054, y, z, v0 + a, v0 + c);
  // seats
  const yaw = atan2(-H.X(1, 0) + H.X(0, 0), -H.Z(1, 0) + H.Z(0, 0));
  b.hall = [];
  for (let i = 0; i < ROWS; i++) for (let j = 0; j < SEATS; j++) {
    const u = R0 + i * PITCH + .78, v = S0 + (j + .5) * SP;
    b.inst.push(MK.CSEAT, H.X(u, v), H.y + i * RISE, H.Z(u, v), yaw, 1, 0xffffff, 0);
    b.hall.push([u, v, i * RISE, i, j]);
  }
  // the side towards the gallery: marble, a row of posters and the way to the tickets
  m.mat(L.MARBLE, [222, 206, 188], F.SHINY);
  H.left(20.96, 0, 3.9, -40.1, -31, 0, 0, 2.9, 1.25);
  m.mat(L.MARBLE, [104, 74, 60], F.SHINY);
  H.box(20.9, 20.96, 0, .16, -40.1, -31, 'lt', .55);
  const Q = new Frame(m, H.X(20.95, -35.5), H.Z(20.95, -35.5), -H.X(1, 0) + H.X(0, 0), -H.Z(1, 0) + H.Z(0, 0));
  Q.y = H.y;
  [[60, 110, 170], [180, 60, 60], [96, 70, 130], [206, 150, 70], [60, 130, 110]].forEach((c, i) => b.put(Q, MK.SCREEN, (i - 2) * 1.6, .03, 0, c));
  b.sign(Q, 'Phim đang chiếu', 0, 3.25, 4.4, .03);
  b.wall(20.9, 21.1, -40.1, -31);
  // solid parts: seats, stage and the screen wall
  b.wall(R0 + .2, R0 + ROWS * PITCH - .12, S0 - .02, S1 + .02);
  b.wall(SU - 2, SU + 1.3, pw - .06, v1);
  b.wall(u0 - .2, u1, v0 - 1, v0);
  b.wall(u0 - .2, u1, v1, v1 + .4);
  b.wall(u1, u1 + 1, v0, v1);
  // one spot per row on both aisles, so the key works anywhere on the stairs
  for (let i = 0; i < ROWS; i++) for (const v of [S0 + .5, S1 - .5]) {
    const u = R0 + i * PITCH + .78;
    b.items.push(['ghe', H.X(u, v), H.y + rake(u) + .9, H.Z(u, v), 2.4]);
  }
}

export class Cinema {
  constructor(mall, PT, UV, Y5) {
    Object.assign(this, { mall, PT, UV, Y: Y5 });
    this.w = 0; // inside the room
    this.dim = 0; // house lights down
    this.avg = [0, 0, 0];
    this.view3 = 0;
    const e = this.box = document.createElement('div');
    e.className = 'choose';
    e.hidden = true;
    e.innerHTML = `<b>Mua vé coi phim</b><div></div><button class="out">Thôi, để sau</button><small>Vé ${vnd(PRICE)}. Phim trong máy chỉ chiếu trên máy bạn, không gửi đi đâu hết</small><input type="file" accept="video/*" hidden>`;
    [['Chuyến đò cuối năm', 'Phim ngắn của Tây Đô', () => this.buy('tet')], ['Phim trong máy của bạn', 'Chọn một tệp video để chiếu', () => this.box.querySelector('input').click()]].forEach(([a, c, f], i) => {
      const b = document.createElement('button');
      b.innerHTML = '<i></i><span><u></u><em></em></span>';
      b.firstChild.textContent = i + 1;
      b.querySelector('u').textContent = a;
      b.querySelector('em').textContent = c;
      b.onclick = f;
      e.children[1].append(b);
    });
    e.querySelector('.out').onclick = () => this.menu(false);
    e.querySelector('input').onchange = v => {
      const f = v.target.files[0];
      if (!f) return;
      if (this.own) URL.revokeObjectURL(this.own);
      this.own = URL.createObjectURL(f);
      this.ownName = f.name.replace(/\.[^.]+$/, '').slice(0, 60);
      v.target.value = '';
      this.buy('own');
    };
    document.body.append(e);
  }
  // ---- floors and walls, asked by the shopping centre
  has(u, v, y) { return y > this.Y - 1 && inside(u, v); }
  floor(u) { return this.Y + rake(u); }
  shut(u, v, y) {
    const r = .15;
    if (v < HALL.v0 + r || v > HALL.v1 - r || u > HALL.u1 - r || y > this.Y + HALL.top - .4) return true;
    if (u < SU + .3) return v > HALL.door[1] - r || y > this.Y + 2.25;
    return y < this.Y + deck(u) + .15;
  }
  // ---- tickets
  menu(on = true) {
    const G = this.mall.G;
    this.box.hidden = !on;
    G.busy = on;
    if (on) {
      document.exitPointerLock?.();
      G.snd?.('ui');
    }
  }
  buy(id) {
    const G = this.mall.G, Q = G.quest, s = Q.s;
    if (s.money < PRICE && !this.ticket) {
      this.menu(false);
      return G.ui.toast(`Còn thiếu ${vnd(PRICE - s.money)} nữa`, 2400);
    }
    const fresh = !this.ticket; // changing one's mind costs nothing
    if (fresh) s.money -= PRICE;
    this.menu(false);
    G.snd?.('money');
    if (fresh) G.hands.pay(PRICE);
    Q.bars(1);
    Q.save();
    const i = 5 + (random() * 3 | 0), j = 6 + (random() * 4 | 0);
    this.ticket = { id, i, j };
    G.ui.toast(`Phòng chiếu 1, ghế ${LET[i]}${j + 1}. Đi qua cửa bên tay phải, đèn xanh lá`, 5200);
  }
  // ---- the picture
  slate() {
    const c = this.cv = document.createElement('canvas'), W = c.width = 1280, H = c.height = 692, g = c.getContext('2d'), f = getComputedStyle(document.body).fontFamily;
    const q = g.createLinearGradient(0, 0, W, H);
    q.addColorStop(0, '#3b0714');
    q.addColorStop(.5, '#8e1524');
    q.addColorStop(1, '#2a0510');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    g.textAlign = 'center';
    g.fillStyle = '#ffd98a';
    g.font = `800 92px ${f}`;
    g.fillText('Phòng chiếu 1', W / 2, 290);
    g.fillStyle = '#fff';
    g.font = `600 44px ${f}`;
    g.fillText('Mời quý khách ổn định chỗ ngồi', W / 2, 392);
    g.fillStyle = 'rgba(255,255,255,.72)';
    g.font = `500 34px ${f}`;
    g.fillText('Nhớ tắt chuông điện thoại nghen', W / 2, 462);
    this.pic = c;
    this.fresh = 1;
  }
  // what the renderer needs: where the screen is, its picture and its strength
  film() {
    if (this.w < .02) return null;
    if (!this.cv) this.slate();
    const v = this.vid, on = v && v.readyState >= 2, P = this.PT, y = this.Y;
    let up = 0;
    if (on) {
      if (v.currentTime !== this.at || this.src !== v) up = 1;
      this.at = v.currentTime;
      this.src = v;
    } else if (this.src !== this.cv || this.fresh) {
      this.src = this.cv;
      this.fresh = 0;
      up = 1;
    }
    const a = P(SU + .112, CV + SW / 2), b = P(SU + .112, CV - SW / 2), e = P(HALL.u1 - .15, CV - .15);
    // keep the shape of whatever film is shown
    const r = on && v.videoWidth ? v.videoWidth / v.videoHeight : 1.85, k = [min(1, r / 1.85), min(1, 1.85 / r)];
    return { src: this.src, up, a: [a[0], y + SY, a[1]], b: [b[0], y + SY + SH, b[1]], eye: [e[0], y + 7.18, e[1]], fit: k, gain: this.gain ?? 1, beam: this.view3 === 1 && this.seat ? 0 : on ? this.dim * .55 : this.dim * .2 };
  }
  play(id) {
    this.stop();
    const v = this.vid = document.createElement('video'), G = this.mall.G, S = G.sound;
    v.playsInline = true;
    v.preload = 'auto';
    if (id === 'own') v.src = this.own;
    else {
      this.url ||= remoteAsset(FILM) ? FILM : URL.createObjectURL(new Blob([inlineAsset(FILM)], { type: 'video/mp4' }));
      v.src = this.url;
    }
    if (S.ctx) { // a big room: the straight sound and two soft echoes
      const C = S.ctx, s = C.createMediaElementSource(v), o = this.out = C.createGain();
      o.gain.value = .95;
      s.connect(o);
      for (const [t, a] of [[.043, .16], [.089, .09]]) {
        const d = C.createDelay(.2), q = C.createGain(), l = C.createBiquadFilter();
        d.delayTime.value = t;
        q.gain.value = a;
        l.type = 'lowpass';
        l.frequency.value = 2600;
        s.connect(d).connect(l).connect(q).connect(o);
      }
      o.connect(S.main);
      S.mus.gain.setTargetAtTime(0, C.currentTime, .5);
    }
    v.onended = () => this.over();
    v.onerror = () => {
      G.ui.toast('Tệp này trình duyệt không mở được, bạn thử tệp mp4 khác nghen', 4200);
      this.over(1);
    };
    v.play().catch(() => 0);
  }
  stop() {
    const v = this.vid, S = this.mall.G.sound;
    if (!v) return;
    v.onended = v.onerror = null;
    v.pause();
    v.removeAttribute('src');
    v.load();
    this.vid = null;
    this.fresh = 1;
    this.out?.disconnect();
    this.out = null;
    if (S.ctx) S.mus.gain.setTargetAtTime(S.vol.music, S.ctx.currentTime, 1.2);
  }
  // ---- sitting down, watching, getting up
  sit() {
    const G = this.mall.G, h = G.hero, t = this.ticket;
    if (!t) return G.ui.toast('Chưa có vé. Ra quầy mua vé trước đã', 2600);
    G.quest.fade(`Ghế ${LET[t.i]}${t.j + 1}`, () => {
      const u = R0 + t.i * PITCH + .78, v = S0 + (t.j + .5) * SP, p = this.PT(u, v), T = G.town;
      for (const m of T.men) if (m.st === 'sit' && hypot(m.x - p[0], m.z - p[1]) < .5) m.dead = 1;
      this.back = [h.x, h.z, h.yaw];
      h.x = p[0];
      h.z = p[1];
      h.y = this.Y + t.i * RISE;
      h.yaw = this.face();
      h.cy = h.yaw;
      h.cp = 0;
      h.v = 0;
      h.st = 'sit';
      G.loose.sit = { y: .46, t: 0 };
      this.seat = t;
      this.ticket = null;
      this.view3 = 0;
      this.wait = 2.6;
      this.hud = document.body.classList.contains('bare');
      document.body.classList.add('bare');
      G.ui.toast('V đổi góc nhìn · E đứng dậy', 4200);
    });
  }
  face() {
    const a = this.PT(0, 0), b = this.PT(-1, 0);
    return atan2(b[0] - a[0], b[1] - a[1]);
  }
  over(bad) {
    const G = this.mall.G, h = G.hero;
    this.stop();
    if (!this.seat || bad) return;
    G.V.hour = (G.V.hour + 2) % 24;
    h.hp = h.max;
    h.st1 = 100;
    G.quest.save();
    G.ui.toast('Hết phim rồi, đèn sáng lên. Bấm E để đứng dậy', 5200);
  }
  rise(now) {
    const G = this.mall.G, h = G.hero, b = this.back;
    if (!this.seat) return;
    const go = () => {
      this.stop();
      this.seat = null;
      G.loose.sit = null;
      if (!this.hud) document.body.classList.remove('bare');
      if (h.st === 'sit') h.st = 'foot';
      if (now) return;
      h.place(b[0], b[1], this.face(), this.floor(this.UV(b[0], b[1])[0]));
    };
    this.wait = 0;
    now ? go() : G.quest.fade('', go);
  }
  key(c) {
    if (!this.box.hidden) {
      if (c === 'Digit1' || c === 'Numpad1') this.buy('tet');
      else if (c === 'Digit2' || c === 'Numpad2') this.box.querySelector('input').click();
      else if (c === 'Escape' || c === 'KeyE') this.menu(false);
      return true;
    }
    if (!this.seat) return false;
    if (this.mall.G.busy) return true;
    if (c === 'KeyE' || c === 'Escape') this.rise();
    else if (c === 'KeyV') {
      this.view3 = (this.view3 + 1) % 3;
      this.mall.G.hero.cy = this.face();
      this.mall.G.hero.cp = 0;
    }
    return true;
  }
  step(dt) {
    const G = this.mall.G, h = G.hero, [u, v] = this.UV(h.x, h.z), f = G.free ? this.UV(G.V.pos[0], G.V.pos[2]) : null,
      in1 = f ? inside(...f) && G.V.pos[1] > this.Y : this.has(u, v, h.y) && u > SU - .9, k = 1 - exp(-dt * 3.2);
    this.w += ((in1 ? 1 : 0) - this.w) * k;
    if (!in1 && this.w < .02) this.w = 0;
    if (this.seat && this.wait > 0 && (this.wait -= dt) <= 0 && !this.vid) this.play(this.seat.id);
    const down = this.seat && (this.vid || this.wait > 0) ? 1 : 0;
    this.dim += (down - this.dim) * (1 - exp(-dt * (down ? 1.1 : 1.6)));
    if (this.seat) {
      h.yaw = this.face();
      if (this.vid) {
        const stop = G.ui.open || document.hidden;
        if (stop && !this.vid.paused) this.vid.pause();
        else if (!stop && this.vid.paused && !this.vid.ended) this.vid.play().catch(() => 0);
      }
    }
    if (this.w > .4 !== !!this.dark) { // walls no longer throw shadows: the light comes from the picture
      this.dark = this.w > .4;
      if (this.dark) {
        this.shade = G.W.shade;
        G.W.shade = [];
      } else if (this.shade) G.W.shade = this.shade;
      G.W.bump();
    }
    // mean colour of the picture, for the light it throws into the room
    if (this.w > .02 && (this.tk = (this.tk || 0) - dt) < 0) {
      this.tk = .08;
      const c = this.sm ||= Object.assign(document.createElement('canvas'), { width: 8, height: 4 }), g = this.sg ||= c.getContext('2d', { willReadFrequently: true });
      try {
        g.drawImage(this.vid && this.vid.readyState >= 2 ? this.vid : this.cv || (this.slate(), this.cv), 0, 0, 8, 4);
        const d = g.getImageData(0, 0, 8, 4).data, s = [0, 0, 0];
        for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) s[j] += (d[i + j] / 255) ** 2.2 / 32;
        this.to = s;
      } catch { this.to = [.2, .2, .22]; }
    }
    if (this.to) for (let j = 0; j < 3; j++) this.avg[j] += (this.to[j] - this.avg[j]) * (1 - exp(-dt * 9));
  }
  camera(V) {
    if (!this.seat) return;
    const h = this.mall.G.hero, f = this.face(), a = this.view3, d = clamp(turn(h.cy - f), -.7, .7), p = clamp(h.cp, -.4, .4),
      u = R0 + this.seat.i * PITCH + .78, y = this.Y + this.seat.i * RISE, v = S0 + (this.seat.j + .5) * SP;
    let q;
    if (a === 0) q = [u + 1.9, mix(v, CV, .55), y + 1.98, f + d, -.03 + p, .62];
    else if (a === 1) q = [SU + 6.6, CV, this.Y + SY + SH / 2, f + d, p, 2 * Math.atan(SH / 2 / 6.5) * 1.02];
    else q = [u - 2.0, v - .95, y + 1.42, f + PI - .42 + d, -.10 + p, .95];
    const c = this.PT(q[0], q[1]);
    V.pos = [c[0], q[2], c[1]];
    V.yaw = q[3];
    V.pitch = q[4];
    V.fov = q[5];
  }
  light(env) {
    const w = this.w, d = this.dim, A = this.avg;
    if (!w) return;
    const P = this.PT, a = P(0, 0), b = P(-1, 0), s = [b[0] - a[0], b[1] - a[1]],
      set = (k, v) => { env[k] = Array.isArray(v) ? v.map((x, i) => mix(env[k][i], x, w)) : mix(env[k], v, w); },
      lamp = mix(1.05, .010, d), g = mix(.25, 1.6, d);
    env.dir = w > .4 ? [s[0] * .93, .36, s[1] * .93] : env.dir;
    set('sunC', A.map((x, i) => x * g * 1.15 + [.5, .40, .32][i] * (1 - d)));
    set('top', A.map((x, i) => [1, .80, .66][i] * lamp + x * .10 * g));
    set('bot', A.map((x, i) => [1, .74, .62][i] * lamp * .8 + x * .16 * g));
    set('zen', [.02, .018, .02]);
    set('hor', [.03, .024, .024]);
    set('sign', mix(.95, .16, d));
    set('sat', 1.12);
    set('bloom', .06);
    env.night = mix(env.night, .7, w);
  }
}
