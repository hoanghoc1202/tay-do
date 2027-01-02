// Everything drawn over the 3D picture: start screen, clock, small map, places, big map, settings, touch controls.
import { airfieldContains } from './airfield.js';
import { MapView } from './mapview.js';
import { SPOTS } from './spots.js';
import { clamp } from './util.js';
import { gpu } from './render.js';
import { cleanName, validName, NAME_LIMIT } from './profile.js';
import { caiRangDistrict, caiRangNeighborhood } from './cairang.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const SOLO_SPOTS = SPOTS.filter(s => !s.onlineOnly);
export const touchy = matchMedia('(pointer:coarse)').matches;
const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem('taydo.' + k);
      return v == null ? d : JSON.parse(v);
    } catch { return d; }
  },
  set(k, v) {
    try { localStorage.setItem('taydo.' + k, JSON.stringify(v)); } catch { }
  }
};
export { store };
export class UI {
  constructor(G) {
    this.G = G;
    this.map = new MapView(G.city);
    this.open = null;
    this.mk = document.createElement('canvas');
    this.mx = this.mz = 1e9;
    const ul = $('#spots'), groups = this.spotGroups = [];
    const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
    for (const name of ['Ninh Kiều', 'Cái Răng', 'Bình Thủy', 'Trải nghiệm']) {
      const box = document.createElement('details'), head = document.createElement('summary'), count = document.createElement('span');
      box.className = 'spot-group';
      head.append(document.createTextNode(name), count); box.append(head); ul.append(box);
      groups.push({ name, box, count, items: [], open: box.open });
    }
    for (const s of SPOTS) {
      const b = document.createElement('button');
      b.className = 'spot';
      b.innerHTML = '<b></b><span></span>';
      b.firstChild.textContent = s.name;
      b.lastChild.textContent = s.sub;
      b.onclick = () => {
        this.panel(null);
        G.go(s);
      };
      const group = groups.find(g => g.name === s.group);
      group.box.append(b); group.items.push({ b, spot: s, text: fold(s.name + ' ' + s.sub + ' ' + s.group) });
    }
    const input = $('#spot-search');
    this.filterSpots = () => {
      const query = fold(input.value).trim(), words = query.split(/\s+/).filter(Boolean);
      let total = 0, shown = 0;
      const spots = this.spots;
      for (const g of groups) {
        if (!this.spotQuery && query) g.open = g.box.open;
        let n = 0;
        for (const item of g.items) { item.b.hidden = !spots.includes(item.spot) || !words.every(w => item.text.includes(w)); if (!item.b.hidden) n++; }
        g.box.hidden = !n; g.count.textContent = n;
        if (query || this.spotQuery) g.box.open = query ? true : g.open;
        total += n; if (n) shown++;
      }
      this.spotQuery = query;
      $('#spot-count').textContent = total + ' địa điểm · ' + shown + ' nhóm';
      $('#spot-empty').hidden = total !== 0; $('#spot-clear').hidden = !input.value;
    };
    input.oninput = this.filterSpots;
    $('#spot-clear').onclick = () => { input.value = ''; this.filterSpots(); input.focus(); };
    input.onkeydown = e => {
      if (e.isComposing) return;
      if (e.code === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        if (input.value) { input.value = ''; this.filterSpots(); } else this.panel(null);
      } else if (e.code === 'Enter' || e.code === 'ArrowDown') {
        e.preventDefault();
        if (e.code === 'Enter' && !input.value.trim()) return;
        const first = groups.flatMap(g => g.items).find(item => !item.b.hidden);
        if (first) { if (e.code === 'Enter') first.b.click(); else { first.b.closest('details').open = true; first.b.focus(); } }
      }
    };
    this.filterSpots();
    $$('[data-act]').forEach(b => b.onclick = () => this.act(b.dataset.act));
    $('#return-title').onclick = () => G.online.leave();
    $('#start-form').onsubmit = e => {
      e.preventDefault();
      this.start();
    };
    $('#player-name').oninput = () => {
      $('#player-name').removeAttribute('aria-invalid');
      $('#name-error').textContent = '';
    };
    $$('[data-w]').forEach(b => b.onclick = () => {
      G.sky.set(b.dataset.w);
      this.sync();
    });
    $$('[data-q]').forEach(b => b.onclick = () => {
      G.quality(b.dataset.q);
      this.sync();
    });
    const t = $('#time');
    t.oninput = () => {
      G.V.hour = +t.value;
      G.flow = false;
      this.sync();
    };
    t.onchange = () => t.blur();
    $('#flow').onclick = () => {
      G.flow = !G.flow;
      this.sync();
    };
    this.big();
    if (touchy) {
      document.body.classList.add('touch');
      this.touch();
    }
    this.sync();
  }
  act(a) {
    const G = this.G;
    if (G.online?.active && ['phone', 'job', 'shop'].includes(a)) return;
    if (a === 'phone') {
      if (G.busy || G.quest.dl) return;
      if (this.open !== 'phone') {
        G.phone.open();
        G.snd?.('ui');
      }
      this.panel(this.open === 'phone' ? null : 'phone');
    } else if (a === 'fly') G.toggleFly();
    else if (a === 'spots' || a === 'map' || a === 'set') this.panel(this.open === a ? null : a);
    else if (a === 'close') this.panel(null);
    else if (a === 'hide') this.hide(!document.body.classList.contains('bare'));
    else if (a === 'job') {
      if (this.open !== 'job') G.quest.book();
      this.panel(this.open === 'job' ? null : 'job');
    } else if (a === 'shop') {
      G.quest.view = null;
      this.panel(this.open === 'shop' ? null : 'shop');
    } else if (a === 'start') this.start();
    else if (a === 'fresh') this.start(true);
    else if (a === 'full') {
      const on = !document.fullscreenElement;
      store.set('full', on ? 1 : 0);
      this.full(on);
    }
    this.sync();
  }
  // the whole screen: no title bar, no close button. Esc shuts an open panel first, then leaves
  full(on) {
    const d = document;
    if (!on) return d.fullscreenElement && d.exitFullscreen().catch(() => 0);
    if (d.fullscreenElement || !d.documentElement.requestFullscreen) return;
    d.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => navigator.keyboard?.lock?.(['Escape', 'F11'])).catch(() => 0);
  }
  // which card is drawing, and moving a saved game between browsers
  extra() {
    const G = this.G,
      n = G.touchy ? '' : gpu(),
      nm = (n.match(/(GeForce [RG]TX? ?\d+\w*( Ti)?|Radeon[^,(/]*|Iris[^,(/]*|UHD[^,(/]*|Arc[^,/]*)/i) || [])[0];
    $('#gpu').textContent = G.touchy ? 'Chọn Nhẹ nếu game chạy chậm.' : (nm ? 'Đang vẽ bằng card ' + nm.replace(/\(R\)|\(TM\)/g, '').trim() + '. ' : '') + (G.rtx ? 'Giật thì chọn Đẹp.' : 'Máy có card rời mà ở đây hiện card khác: vào Cài đặt Windows, Màn hình, Đồ họa, thêm trình duyệt này, chọn Hiệu suất cao rồi mở lại trình duyệt. Giật thì chọn Vừa hoặc Nhẹ.');
    const b = $('#blur'), sh = () => b.classList.toggle('on', !!G.R.blur);
    sh();
    b.onclick = () => {
      G.R.blur = G.R.blur ? 0 : 1;
      store.set('blur', G.R.blur);
      sh();
    };
    $('#sv-out').onclick = () => {
      if (!G.intro) G.quest.save();
      const o = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k.startsWith('taydo.')) o[k] = localStorage.getItem(k);
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify({ taydo: 1, o })], { type: 'application/json' }));
      a.download = 'ban-choi-tay-do.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      this.toast('Đã cất bàn chơi vào thư mục Tải xuống', 3000);
    };
    $('#sv-in').onclick = () => {
      const f = document.createElement('input');
      f.type = 'file';
      f.accept = '.json';
      f.onchange = async () => {
        try {
          const d = JSON.parse(await f.files[0].text());
          if (d.taydo !== 1 || !Object.keys(d.o).length) throw 0;
          G.quest.save = () => 0;
          for (const k in d.o)
            if (k.startsWith('taydo.') && !/\.qr?$/.test(k)) localStorage.setItem(k, String(d.o[k]));
          location.reload();
        } catch { this.toast('Tệp này không phải bàn chơi Tây Đô', 3200); }
      };
      f.click();
    };
  }
  first(had) {
    this.extra();
    $('#go-in').textContent = had ? 'Chơi đơn · Chơi tiếp' : 'Chơi đơn';
    $('#go-new').hidden = !had;
    const name = this.G.quest.s.playerName;
    $('#name-entry').hidden = !!name;
    $('#player-name').disabled = !!name;
    $('#intro-story').textContent = name
      ? `${name} về lại bến Ninh Kiều. Đi bộ, chạy xe, lái ghe, kiếm tiền và lần theo bảy bông sen đèn giấu khắp phố.`
      : 'Về lại bến Ninh Kiều. Đi bộ, chạy xe, lái ghe, kiếm tiền và lần theo bảy bông sen đèn giấu khắp phố.';
    if (this.G.ios) {
      $('#intro-story').textContent += this.G.recovered
        ? ' Lần vào trước bị gián đoạn. Game đang mở ở chế độ nhẹ, không tiếng; bàn chơi vẫn được giữ.'
        : ' iPhone khởi động không tiếng. Bạn có thể bật âm thanh sau trong Cài đặt.';
    }
    const audio = $('#mobile-audio'), enable = $('#enable-audio');
    audio.hidden = !this.G.ios;
    enable.disabled = this.G.safe || !!this.G.sound.ready;
    enable.textContent = this.G.safe ? 'Chế độ nhẹ đang tắt âm thanh' : this.G.sound.ready ? 'Âm thanh đã bật' : 'Bật âm thanh';
    enable.onclick = async () => {
      enable.disabled = true; enable.textContent = 'Đang bật âm thanh…';
      try {
        await this.G.sound.open();
        if (!this.G.sound.ready) throw new Error('Audio unavailable');
        enable.textContent = 'Âm thanh đã bật';
      } catch {
        enable.disabled = false; enable.textContent = 'Thử bật lại âm thanh';
        this.toast('Chưa bật được âm thanh. Bạn vẫn chơi tiếp không tiếng được nhé.', 4000);
      }
    };
    for (const k of ['music', 'sfx']) {
      const e = $('#v-' + k);
      e.value = this.G.sound.vol[k];
      e.oninput = () => this.G.sound.volume(k, +e.value);
      e.onchange = () => e.blur();
    }
  }
  start(fresh = false) {
    const input = $('#player-name'), name = input.disabled ? this.G.quest.s.playerName : cleanName(input.value);
    if (!validName(name)) {
      $('#name-error').textContent = name ? `Tên tối đa ${NAME_LIMIT} ký tự.` : 'Bạn nhập tên nhân vật trước khi vào game nhé.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    input.value = name;
    input.blur();
    if (!touchy && store.get('full', 1)) this.full(true);
    this.G.start(fresh, name);
  }
  hide(v) {
    document.body.classList.toggle('bare', v);
    if (v) {
      this.panel(null);
      this.toast(touchy ? 'Chạm hai lần để hiện lại' : 'Bấm H để hiện lại', 2600);
    }
  }
  panel(p) {
    this.open = p;
    document.body.classList.toggle('mapped', p === 'map');
    if (p) $('#toast').classList.remove('show');
    if (p) document.exitPointerLock?.();
    if (p === 'shop') this.G.quest.shop();
    for (const k of ['spots', 'map', 'set', 'job', 'shop', 'phone', 'gara', 'airport', 'corner'])
      $('#p-' + k).hidden = p !== k;
    if (p === 'spots') {
      const input = $('#spot-search'); input.value = ''; this.filterSpots();
      $('#p-spots').scrollTop = 0;
      if (!touchy) input.focus({ preventScroll: true });
    } else if ($('#p-spots').contains(document.activeElement)) document.activeElement.blur();
    if (p === 'airport' && !touchy) $('#p-airport button:not([disabled])')?.focus({ preventScroll: true });
    if (p === 'map') {
      const V = this.G.V;
      this.bx = V.pos[0];
      this.bz = V.pos[2];
      this.bk = 1.15;
      this.pin = null;
      $('#go').hidden = true;
      this.drawBig();
    }
    this.sync();
  }
  get spots() { return this.G.online?.active ? SPOTS : SOLO_SPOTS; }
  sync() {
    const G = this.G, m = G.P.mode;
    $$('[data-w]').forEach(b => b.classList.toggle('on', b.dataset.w === G.sky?.mode));
    $('#fly b').textContent = m === 'walk' ? 'Bay ngắm' : 'Xuống đi bộ';
    $$('[data-act]').forEach(b => b.classList.toggle('on', b.dataset.act === this.open));
    $$('[data-q]').forEach(b => {
      const on = b.dataset.q === G.R.qn;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    });
    $('#flow').textContent = G.flow ? 'Dừng giờ' : 'Cho giờ trôi';
    $('#flow').classList.toggle('on', G.flow);
  }
  toast(t, ms = 3200) {
    if (this.G.phone?.cam && ms > 4000) return;
    const e = $('#toast');
    e.textContent = t;
    e.classList.add('show');
    clearTimeout(this.tt);
    this.tt = setTimeout(() => e.classList.remove('show'), ms);
  }
  // every frame
  tick(now) {
    const G = this.G,
      V = G.V,
      h = ((V.hour % 24) + 24) % 24,
      mm = Math.floor(h * 60 + .01),
      s = String(Math.floor(mm / 60)).padStart(2, '0') + ':' + String(mm % 60).padStart(2, '0');
    if (s !== this.cs) {
      this.cs = s;
      $('#clock').textContent = s;
      $('#ph-c').textContent = s;
      if (document.activeElement !== $('#time')) $('#time').value = h;
    }
    if (document.body.classList.contains('bare')) return;
    const hero = G.hero, hp = Math.ceil(hero.hp), max = hero.max;
    if (hp !== this.hp || max !== this.maxHp) {
      this.hp = hp;
      this.maxHp = max;
      $('#hp-label').textContent = `Máu ${hp}/${max}`;
      $('#hp i').style.transform = `scaleX(${hp / max})`;
    }
    $('#st i').style.transform = `scaleX(${hero.st1 / 100})`;
    $('#st').classList.toggle('low', hero.st1 < 15);
    if (touchy && now - (this.touchAt || 0) >= 140) {
      this.touchAt = now;
      this.updateTouch();
    }
    if (now - (this.flightAt || 0) > 100) {
      this.flightAt = now;
      const el = $('#flight-status'), p = hero.plane;
      const active = !G.intro && !G.busy && !this.open;
      const status = active && (G.localCommerce.status() || G.airport.status() || G.camp.status());
      const text = status || (p ? `${p.grounded ? 'Mặt đất' : 'Đang bay'} · ${Math.round(p.v * 3.6)} km/h · ${Math.round(p.y)} m`
        : active && G.nearPlane() ? (touchy ? 'Chạm Lên máy bay để vào buồng lái' : 'F · Lên máy bay') : '');
      el.hidden = !text || !!this.open;
      if (!el.hidden && el.textContent !== text) el.textContent = text;
    }
    if (now - (this.pt || 0) > 350) {
      this.pt = now;
      let n = '';
      const x = V.pos[0], z = V.pos[2];
      const district = caiRangDistrict(G.city, x, z);
      const neighborhood = caiRangNeighborhood(G.city, x, z);
      $('#place span').textContent = neighborhood ? neighborhood + ' · Hưng Phú, Cần Thơ' : district ? district + ', Cần Thơ' : 'Ninh Kiều, Cần Thơ';
      if (airfieldContains(x, z)) {
        n = 'Sân bay Cần Thơ';
        $('#place span').textContent = 'Bình Thủy, Cần Thơ';
      } else if (G.rooms.in) n = G.rooms.in.name;
      else if (G.P.mode === 'boat') n = 'Sông Cần Thơ';
      else {
        let m = 19;
        for (const p of SPOTS)
          if (p.at) {
            const d = Math.hypot(p.m[0] - x, p.m[1] - z);
            if (d < m) {
              m = d;
              n = p.name;
            }
          }
        if (!n) {
          const P = G.city.places;
          if (P.deck(x, z, V.pos[1] - 1.64) != null) n = 'Cầu đi bộ Ninh Kiều';
          else {
            const [d, q] = P.quay.near(x, z);
            if (d > -3 && d < 24 && q > 5) n = d < 10 ? 'Bến Ninh Kiều' : 'Công viên Ninh Kiều';
          }
        }
        if (!n) n = G.W.street(x, z);
        if (!n && G.W.wet(x, z)) n = 'Sông Cần Thơ';
        if (!n) {
          n = G.W.street(x, z, 120);
          if (n) n = 'Gần ' + n;
        }
      }
      if (!n && district) n = district;
      const region = G.city.h.caiRang;
      if (G.mall.on) n = G.mall.title + ' · ' + G.mall.name;
      if (!G.rooms.in && !G.mall.on && region) {
        if (region.bank && Math.hypot(x - region.bank.point[0], z - region.bank.point[1]) < 70) n = region.bank.name;
        else if (Math.hypot(x - region.market[0], z - region.market[1]) < 420 && G.W.wet(x, z)) n = 'Chợ nổi Cái Răng';
      }
      if (n && n !== this.pn) {
        this.pn = n;
        const e = $('#place b');
        e.textContent = n;
        e.animate?.([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    }
    this.mini(now);
  }
  mini(now) {
    if (now - (this.mt || 0) < (touchy ? 80 : 33)) return;
    this.mt = now;
    const V = this.G.V, cv = $('#mini'), r = Math.min(touchy ? 1.35 : 2, devicePixelRatio || 1), S = Math.round(cv.clientWidth * r);
    if (!S) return;
    if (cv.width !== S) {
      cv.width = cv.height = S;
      this.mx = 1e9;
    }
    const alt = V.pos[1], k = (alt > 25 ? .42 : .72) * r, B = Math.ceil(S * 1.9);
    const off = Math.hypot(V.pos[0] - this.mx, V.pos[2] - this.mz) * k, now1 = off > S * .42 || this.mkk !== k;
    if (now1 || off > S * .16 && !this.mj) { // the next sheet is painted behind the one on show, a millisecond at a time
      const c = this.mk2 ||= document.createElement('canvas'), x = V.pos[0], z = V.pos[2];
      if (c.width !== B) c.width = c.height = B;
      this.mj = { x, z, k, it: this.map.paint(c.getContext('2d'), B, B, x, z, k, { dpr: r }) };
    }
    if (this.mj) {
      const j = this.mj, t = performance.now();
      let end = false;
      while (!end && (now1 || performance.now() - t < .8)) end = j.it.next().done;
      if (end) {
        [this.mk, this.mk2] = [this.mk2, this.mk];
        [this.mx, this.mz, this.mkk] = [j.x, j.z, j.k];
        this.mj = null;
      }
    }
    const g = cv.getContext('2d'), a = V.yaw - Math.PI;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, S, S);
    g.save();
    g.beginPath();
    g.arc(S / 2, S / 2, S / 2, 0, 7);
    g.clip();
    g.translate(S / 2, S / 2);
    g.rotate(a);
    const L = this.G.life;
    g.drawImage(this.mk, -B / 2 - (V.pos[0] - this.mx) * k, -B / 2 - (V.pos[2] - this.mz) * k);
    g.fillStyle = '#ffd9a0';
    if (L)
      for (const b of L.b) {
        if (b.x == null) continue;
        const x = (b.x - V.pos[0]) * k, z = (b.z - V.pos[2]) * k;
        if (x * x + z * z < S * S / 4) {
          g.beginPath();
          g.arc(x, z, 2 * r, 0, 7);
          g.fill();
        }
      }
    for (const p of this.spots) {
      if (!p.at) continue;
      let x = (p.m[0] - V.pos[0]) * k, z = (p.m[1] - V.pos[2]) * k;
      if (Math.hypot(x, z) > S * .47) continue;
      g.fillStyle = '#ff6f9f';
      g.strokeStyle = '#1a2226';
      g.lineWidth = 1.5 * r;
      g.beginPath();
      g.arc(x, z, 4 * r, 0, 7);
      g.fill();
      g.stroke();
    }
    {
      const C = this.G.cops;
      if (C?.stars && C.last && C.unseen > 1.5) {
        g.fillStyle = 'rgba(90,150,255,.24)';
        g.beginPath();
        g.arc((C.last[0] - V.pos[0]) * k, (C.last[1] - V.pos[2]) * k, (55 + C.stars * 9) * k, 0, 7);
        g.fill();
      }
    }
    const Q = this.G.quest;
    if (Q) {
      if (Q.way) {
        g.strokeStyle = '#ffb02e';
        g.lineWidth = 3.4 * r;
        g.lineJoin = g.lineCap = 'round';
        g.globalAlpha = .9;
        g.beginPath();
        Q.way.forEach((p, i) => g[i ? 'lineTo' : 'moveTo']((p[0] - V.pos[0]) * k, (p[1] - V.pos[2]) * k));
        g.stroke();
        g.globalAlpha = 1;
      }
      for (const [x0, z0, c, w] of Q.dots()) {
        let x = (x0 - V.pos[0]) * k, z = (z0 - V.pos[2]) * k;
        const l = Math.hypot(x, z), m = S * .5 - 9 * r;
        if (l > m) {
          x *= m / l;
          z *= m / l;
        }
        g.fillStyle = c;
        g.strokeStyle = '#1a2226';
        g.lineWidth = 1.8 * r;
        g.beginPath();
        g.arc(x, z, w * r, 0, 7);
        g.fill();
        g.stroke();
      }
    }
    const nr = S / 2 - 11 * r;
    g.save();
    g.translate(0, -nr);
    g.rotate(-a);
    g.font = `800 ${12 * r}px "Be Vietnam Pro",sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 3 * r;
    g.strokeStyle = '#172024';
    g.strokeText('B', 0, 0);
    g.fillStyle = '#ffb02e';
    g.fillText('B', 0, 0);
    g.restore();
    g.restore();
    g.translate(S / 2, S / 2);
    g.fillStyle = '#ffb02e';
    g.strokeStyle = '#1a2226';
    g.lineWidth = 2 * r;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(0, -9 * r);
    g.lineTo(6.5 * r, 7 * r);
    g.lineTo(0, 3.6 * r);
    g.lineTo(-6.5 * r, 7 * r);
    g.closePath();
    g.stroke();
    g.fill();
  }
  drawBig() {
    const cv = $('#big'),
      r = Math.min(2, devicePixelRatio || 1),
      W = Math.round(cv.clientWidth * r),
      H = Math.round(cv.clientHeight * r);
    if (!W) return;
    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
    }
    const g = cv.getContext('2d'), k = this.bk * r;
    const X = x => (x - this.bx) * k + W / 2, Z = z => (z - this.bz) * k + H / 2, keep = [];
    g.font = `700 ${13 * r}px "Be Vietnam Pro",sans-serif`;
    for (const p of this.spots)
      if (!p.fly && !p.ride && this.bk >= .28)
        keep.push([X(p.m[0]) - 9 * r, Z(p.m[1]) - 11 * r, X(p.m[0]) + 14 * r + g.measureText(p.name).width, Z(p.m[1]) + 11 * r]);
    this.map.draw(g, W, H, this.bx, this.bz, k, { labels: true, dpr: r, keep });
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    const used = [];
    for (const p of this.spots) {
      if (p.fly || p.ride) continue;
      const x = X(p.m[0]), z = Z(p.m[1]);
      if (x < -80 || x > W + 80 || z < -20 || z > H + 20) continue;
      g.fillStyle = '#ff6f9f';
      g.strokeStyle = '#1a2226';
      g.lineWidth = 2 * r;
      g.beginPath();
      g.arc(x, z, 6 * r, 0, 7);
      g.fill();
      g.stroke();
      if (this.bk < .28 || used.some(u => Math.abs(u[0] - x) < 130 * r && Math.abs(u[1] - z) < 16 * r)) continue;
      used.push([x, z]);
      g.font = `700 ${13 * r}px "Be Vietnam Pro",sans-serif`;
      g.lineWidth = 4 * r;
      g.strokeStyle = '#172024';
      g.strokeText(p.name, x + 11 * r, z);
      g.fillStyle = '#ffd3e2';
      g.fillText(p.name, x + 11 * r, z);
    }
    const Q = this.G.quest;
    if (Q) {
      if (Q.way) {
        g.strokeStyle = '#ffb02e';
        g.lineWidth = 5 * r;
        g.lineJoin = g.lineCap = 'round';
        g.beginPath();
        Q.way.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p[0]), Z(p[1])));
        g.stroke();
      }
      for (const [x0, z0, c, w, t] of Q.dots()) {
        const x = X(x0), z = Z(z0);
        g.fillStyle = c;
        g.strokeStyle = '#1a2226';
        g.lineWidth = 2.5 * r;
        g.beginPath();
        g.arc(x, z, (w + 2) * r, 0, 7);
        g.fill();
        g.stroke();
        if (t) {
          g.lineWidth = 4 * r;
          g.strokeStyle = '#172024';
          g.strokeText(t, x + 13 * r, z);
          g.fillStyle = '#ffe2ab';
          g.fillText(t, x + 13 * r, z);
        }
      }
    }
    const V = this.G.V, x = X(V.pos[0]), z = Z(V.pos[2]);
    g.save();
    g.translate(x, z);
    g.rotate(Math.PI - V.yaw);
    g.fillStyle = '#ffb02e';
    g.strokeStyle = '#1a2226';
    g.lineWidth = 2.5 * r;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(0, -13 * r);
    g.lineTo(9 * r, 10 * r);
    g.lineTo(0, 5 * r);
    g.lineTo(-9 * r, 10 * r);
    g.closePath();
    g.stroke();
    g.fill();
    g.restore();
    if (this.pin) {
      const x = X(this.pin[0]), z = Z(this.pin[1]);
      g.strokeStyle = '#fff';
      g.lineWidth = 2.5 * r;
      g.beginPath();
      g.arc(x, z, 11 * r, 0, 7);
      g.stroke();
      const b = $('#go');
      b.hidden = false;
      b.style.left = clamp(x / r, 80, W / r - 80) + 'px';
      b.style.top = clamp(z / r + 18, 60, H / r - 50) + 'px';
    }
  }
  big() {
    const cv = $('#big'), P = new Map();
    let moved = 0, gap = 0;
    const redraw = () => {
      if (!this.rq)
        this.rq = requestAnimationFrame(() => {
          this.rq = 0;
          this.drawBig();
        });
    },
      zoom = (f, x, y) => {
        const k = clamp(this.bk * f, .06, 4),
          W = cv.clientWidth,
          H = cv.clientHeight,
          wx = this.bx + (x - W / 2) / this.bk,
          wz = this.bz + (y - H / 2) / this.bk;
        this.bx = wx - (x - W / 2) / k;
        this.bz = wz - (y - H / 2) / k;
        this.bk = k;
        redraw();
      };
    const loc = e => {
      const b = cv.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    };
    cv.onpointerdown = e => {
      P.set(e.pointerId, loc(e));
      try { cv.setPointerCapture(e.pointerId); } catch { }
      moved = P.size > 1 ? 99 : 0;
    };
    cv.onpointermove = e => {
      const o = P.get(e.pointerId);
      if (!o) return;
      const n = loc(e);
      if (P.size > 1) {
        P.set(e.pointerId, n);
        const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (gap) zoom(d / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        gap = d;
        return;
      }
      moved += Math.abs(n[0] - o[0]) + Math.abs(n[1] - o[1]);
      this.bx -= (n[0] - o[0]) / this.bk;
      this.bz -= (n[1] - o[1]) / this.bk;
      P.set(e.pointerId, n);
      redraw();
    };
    const up = e => {
      const o = P.get(e.pointerId);
      P.delete(e.pointerId);
      gap = 0;
      if (o && moved < 6 && e.type === 'pointerup') {
        this.pin = [this.bx + (o[0] - cv.clientWidth / 2) / this.bk, this.bz + (o[1] - cv.clientHeight / 2) / this.bk];
        redraw();
      }
    };
    cv.onpointerup = up;
    cv.onpointercancel = up;
    cv.addEventListener('wheel', e => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * .0014), ...loc(e));
    }, { passive: false });
    $('#zin').onclick = () => zoom(1.5, cv.clientWidth / 2, cv.clientHeight / 2);
    $('#zout').onclick = () => zoom(1 / 1.5, cv.clientWidth / 2, cv.clientHeight / 2);
    $('#go').onclick = () => {
      const p = this.pin;
      this.panel(null);
      if (p) this.G.goTo(p[0], p[1]);
    };
    addEventListener('resize', () => { if (this.open === 'map') redraw(); });
  }
  touch() {
    const s = $('#stick'), n = $('#stick i'), I = this.G.I;
    this.touchPad = $('#lift');
    this.touchUse = $('#touch-use');
    this.touchUse.onclick = () => this.G.use();
    $('#touch-punch').onclick = () => { if (!this.G.I.lock && this.G.hero.st === 'foot') {
      if (this.G.camp.equipped && this.G.camp.inventory.rifle) this.G.camp.fire();
      else this.G.fight.hit('p');
    } };
    const weapon = document.createElement('button');
    weapon.id = 'touch-weapon'; weapon.type = 'button'; weapon.textContent = 'Cầm / cất súng'; weapon.hidden = true;
    weapon.onclick = () => this.G.camp.toggle();
    this.touchPad.append(weapon);
    $('#touch-interact').onclick = () => this.G.interact();
    let id = null;
    const mv = e => {
      const b = s.getBoundingClientRect(), r = b.width / 2;
      let x = (e.clientX - b.left - r) / r, y = (e.clientY - b.top - r) / r;
      const l = Math.hypot(x, y);
      if (l > 1) {
        x /= l;
        y /= l;
      }
      I.jr = x;
      I.jf = -y;
      I.jrun = l > 1.25;
      n.style.transform = `translate(${x * r * .55}px,${y * r * .55}px)`;
    };
    s.onpointerdown = e => {
      if (id !== null) return;
      id = e.pointerId;
      s.setPointerCapture(id);
      mv(e);
    };
    s.onpointermove = e => { if (e.pointerId === id) mv(e); };
    const releaseStick = e => {
      if (e && id !== e.pointerId) return;
      id = null;
      I.jr = I.jf = 0;
      I.jrun = false;
      n.style.transform = '';
    };
    s.onpointerup = s.onpointercancel = s.onlostpointercapture = releaseStick;
    addEventListener('blur', () => releaseStick());
    for (const [q, field, value, released] of [
      ['#up', 'ju', 1, 0], ['#down', 'ju', -1, 0],
      ['#touch-gas', 'jgas', 1, 0], ['#touch-brake', 'jbrake', true, false]
    ]) {
      const b = $(q);
      let pointer = null;
      b.onpointerdown = event => {
        if (pointer !== null) return;
        pointer = event.pointerId;
        b.setPointerCapture(pointer);
        I[field] = value;
      };
      const release = event => {
        if (pointer === null || event && event.pointerId !== pointer) return;
        pointer = null;
        if (I[field] === value) I[field] = released;
      };
      b.onpointerup = b.onpointercancel = b.onlostpointercapture = release;
      addEventListener('blur', () => release());
    }
  }
  updateTouch() {
    if (!this.touchPad) return;
    $('#touch-weapon').hidden = !this.G.camp?.inventory.rifle || this.G.hero.st !== 'foot';
    $('#touch-punch').textContent = this.G.camp?.equipped && this.G.camp.inventory.rifle ? 'Bắn' : 'Đấm';
    const G = this.G, hero = G.hero;
    const driving = hero.st === 'ride', flying = G.P.mode !== 'walk', lock = !!G.heist.pk;
    const mode = hero.st === 'passenger' ? 'passenger' : hero.plane ? 'plane' : flying ? 'fly' : driving ? 'drive' : lock ? 'lock' : 'foot';
    if (this.touchPad.dataset.mode !== mode) {
      this.touchPad.dataset.mode = mode;
      $('#up').textContent = flying || hero.plane ? 'Lên' : 'Nhảy';
      if (!driving) { G.I.jgas = 0; G.I.jbrake = false; }
    }
    const vehicle = mode === 'foot' && (hero.st === 'foot' || hero.st === 'swim') && !hero.air ? G.rideNearby() : null;
    const label = hero.st === 'passenger' ? 'Nhận quyền lái' : hero.plane ? 'Xuống máy bay' : G.nearPlane() ? 'Lên máy bay' : driving ? (hero.ride?.K.type === 'boat' ? 'Xuống ghe' : 'Xuống xe')
      : lock ? 'Bẻ khóa' : vehicle?.K.type === 'boat' ? 'Lên ghe'
        : vehicle && (G.heist.locked(vehicle) || vehicle.ai) ? 'Cướp xe' : 'Lên xe';
    if (this.touchUse.textContent !== label) this.touchUse.textContent = label;
    const option = G.localCommerce?.option() || G.airport?.options() || G.camp?.option();
    this.touchPad.toggleAttribute('data-airport', !!option);
    const interact = $('#touch-interact'), action = option?.label ?? (lock ? 'Đập kính' : 'Tương tác');
    if (interact.textContent !== action) interact.textContent = action;
  }
}
