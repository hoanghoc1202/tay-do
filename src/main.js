import { nearRoad } from './route.js';
import CITY from 'virtual:city';
import PEOPLE from 'virtual:people';
import A350 from 'virtual:a350';
import VIETJET from 'virtual:vietjet';
import AIRPORT from 'virtual:airport';
import WORKER from 'virtual:worker';
import { inflateAsset, readAsset, remoteAsset } from './assets.js';
import { City } from './city.js';
import { Renderer, QUAL, strong, weak } from './render.js';
import { World } from './world.js';
import { envAt } from './env.js';
import { paintAll, noiseTex, waveTex, FONT_CSS } from './textures.js';
import { LN } from './layers.js';
import { buildModels } from './models.js';
import { farMap } from './farmap.js';
import { plateList, adorn } from './places.js';
import { clamp, lerp } from './util.js';
import { makeCore } from './core.js';
import { Life } from './life.js';
import { Hero } from './hero.js';
import { Airplane } from './airplane.js';
import { AirportService } from './airportservice.js';
import { STANDS } from './airfield.js';
import { Town } from './town.js';
import { buildRides, parked, PARKED } from './rides.js';
import { Player } from './player.js';
import { UI, store, touchy } from './ui.js';
import { SPOTS } from './spots.js';
import { Sound } from './sound.js';
import { Quest } from './quest.js';
import { Cops } from './cops.js';
import { Phone } from './phone.js';
import { Signals } from './signals.js';
import { Critters } from './critters.js';
import { Ambient } from './ambient.js';
import { Weather } from './weather.js';
import { Mall } from './mall.js';
import { Puffs } from './puffs.js';
import { Heist } from './heist.js';
import { Fight } from './fight.js';
import { Camp } from './camplive.js';
import { LocalCommerce } from './localcommerce.js';
import { Rooms } from './shops.js';
import { Loose } from './loose.js';
import { Hands } from './hands.js';
import { Online } from './online.js';
import { route, smooth } from './route.js';
import { mobileSession } from './mobile-session.js';
const $ = s => document.querySelector(s),
  G = window.GAME = { ready: false, flow: true },
  cv = $('#view'),
  H = Object.fromEntries(new URLSearchParams(location.hash.slice(1))),
  ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1),
  mobile = mobileSession(store, ios, H.safe === '1'),
  safe = mobile.safe,
  compact = ios || safe,
  D = Math.PI / 180;
G.touchy = touchy;
G.ios = ios; G.safe = safe; G.recovered = mobile.recovered;
G.store = store;
let graphicsLost = false;
cv.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  graphicsLost = true;
  $('#sorry').hidden = false;
});
// a worker, or the same code on the page when the browser refuses workers
const maker = url => local => {
  if (!local) try { return new Worker(url); } catch { }
  const w = { local: true, terminate() { } }, core = makeCore(m => setTimeout(() => w.onmessage({ data: m }), 0));
  w.postMessage = d => setTimeout(() => core(d), 0);
  return w;
};
async function start() {
  const say = (t, p) => {
    $('#msg').textContent = t;
    $('#bar i').style.transform = `scaleX(${p})`;
    return new Promise(r => setTimeout(r, 0));
  };
  await say('Mở bản đồ Cần Thơ', .05);
  const [buf, airport] = await Promise.all([inflateAsset(CITY), inflateAsset(AIRPORT)]);
  const city = new City(buf);
  adorn(city);
  G.city = city;
  const rtx = G.rtx = !touchy && !compact && strong(),
    qk = ios ? 'qios' : rtx ? 'qr' : 'q',
    own = H.q || store.get(qk, null), // picked by the player; otherwise the game finds what the machine can carry
    q = safe ? 'low' : own || store.get(qk + 'a', touchy || ios ? 'low' : rtx ? 'ultra' : weak() ? 'med' : 'high');
  G.autoQ = !own && !safe;
  const R = G.R = new Renderer(cv, QUAL[q] ? q : 'high', compact);
  R.w0 = [city.X0, city.Z0, 1 / (city.NX * city.T), 1 / (city.NZ * city.T)];
  const workerCode = remoteAsset(WORKER) ? await readAsset(WORKER) : WORKER;
  const url = URL.createObjectURL(new Blob([workerCode], { type: 'text/javascript' })),
    nw = touchy || compact ? 1 : clamp((navigator.hardwareConcurrency || 4) - 2, 1, 3);
  const W = G.W = new World(city, R, maker(url), nw, buf, airport);
  await say('Sơn nhà, treo bảng hiệu', .2);
  const F = ['900 40px "Be Vietnam Pro"', '700 40px "Be Vietnam Pro"', '400 40px "Paytone One"', '400 40px "Lobster"', '700 40px "Oswald"', '800 40px "Baloo 2"', '400 40px "Bungee"'];
  await Promise.race([Promise.all(F.map(f => document.fonts.load(f, 'Phở Ạ Ế Ữ Đ ơ ư'))).catch(() => 0), new Promise(r => setTimeout(r, 3500))]);
  R.initTextures(LN.length, compact ? 128 : touchy ? 256 : Infinity);
  let k = 0;
  await paintAll(plateList(city), (i, b) => {
    R.putLayer(i, b);
    k++;
  }, () => say('Sơn nhà, treo bảng hiệu', .2 + .5 * k / LN.length), R.ts / 512);
  await say('Trồng cây, thắp đèn', .75);
  const fm = farMap(city, compact ? 1024 : 2048);
  G.map = fm;
  R.finishTextures(noiseTex(), waveTex(), city.land, city.h.LW, city.h.LH, fm.c);
  let CAR_, BIKE_;
  for (const o of buildModels()) {
    R.addModel(o);
    if (o.lod === 1) {
      if (o.id === 28) CAR_ = o;
      if (o.id === 26) BIKE_ = o;
    }
  }
  R.impostors();
  await say('Gọi mọi người ra phố', .78);
  {
    const [people, a350, vietjet] = await Promise.all([inflateAsset(PEOPLE), inflateAsset(A350), inflateAsset(VIETJET)]);
    await R.act.load(people);
    const RD = buildRides(a350, vietjet);
    for (const r of RD) R.act.addRide(r.name, r.outs, r.r);
    for (const [n, id, car] of PARKED) {
      const r = RD.find(v => v.name === n);
      const c = car ? CAR_ : BIKE_;
      R.addModel({ ...c, id, lod: 1 });
      R.addModel({ ...parked(n, r.outs[R.qn === 'ultra' ? 0 : 1]), id, lod: 0, tree: 0 });
    }
  }
  const V = G.V = {
    pos: [+(H.x ?? 205), +(H.y ?? 70), +(H.z ?? 62)],
    yaw: +(H.yaw ?? -118 * D),
    pitch: +(H.pitch ?? -.3),
    fov: +(H.fov ?? 62) * D,
    hour: +(H.h ?? 16.9)
  };
  const P = G.P = new Player(W, V);
  P.calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const life = G.life = new Life(city);
  W.still = life.still;
  const I = G.I = { f: 0, r: 0, up: 0, run: false, jump: false, jf: 0, jr: 0, ju: 0 };
  const K = G.K = {};
  const hero = G.hero = new Hero(G), town = G.town = new Town(G);
  G.planes = STANDS.map((_, i) => new Airplane(i));
  G.nearPlane = () => hero.st === 'foot' && !hero.air && P.mode === 'walk' && !G.mall.on &&
    (G.planes.find(p => p.nearby(hero) && !G.online?.occupied(p)) ??
      (G.airport?.privatePlane?.nearby(hero) ? G.airport.privatePlane : null));
  const Q = [];
  G.clock = 0;
  G.after = (s, f) => Q.push([G.clock + s, f]);
  P.hero = hero;
  G.use = () => {
    if (G.intro || P.mode !== 'walk' || ui.open || G.busy) return;
    if (G.heist.pk) return G.heist.hit();
    if (hero.st === 'passenger') return G.airport.takeControl();
    if (hero.plane) return hero.plane.leave(hero);
    const plane = G.nearPlane();
    if (plane) return plane.board(hero);
    if (hero.st === 'ride') {
      if (Math.abs(hero.ride.v) < 7) hero.leave();
      else
        ui.toast(hero.ride.K.type === 'boat' ? 'Thả ga cho ghe chậm lại rồi mới xuống' : 'Chậm lại rồi mới xuống xe được', 1600);
      return;
    }
    if (hero.st !== 'foot' && hero.st !== 'swim' || hero.air) return;
    const r = G.rideNearby();
    if (!r) {
      if (touchy) ui.toast('Đến gần xe đang đỗ hoặc chạy chậm để lên xe.', 1600);
      return;
    }
    if (!G.online.active && G.heist.locked(r)) {
      if (hero.st === 'foot') G.heist.begin(r);
      return;
    }
    const v = town.grab(r);
    if (v) {
      if (hero.st === 'swim' && v.K.type !== 'boat') return;
      hero.board(v);
    }
  };
  G.rideNearby = () => town.ride(hero.x, hero.z, G.online?.active ? r => r.K.type !== 'boat' : undefined);
  G.interact = () => {
    if (G.intro || ui.open || G.busy || P.mode !== 'walk') return;
    if (G.heist.pk) return G.heist.smash();
    if (hero.plane) return;
    if (G.mall.on && (G.mall.lift.key('KeyE') || G.mall.cine.key('KeyE'))) return;
    if (G.localCommerce.interact() || G.airport.interact() || G.camp.interact() || G.online?.active) return;
    if (G.quest.dl || !G.rooms.use() && (G.mall.on || !G.heist.enter())) G.talk?.();
  };
  G.go = s => {
    if (hero.st === 'passenger') return ui.toast('Bạn đang ở trên máy bay. Hãy chờ máy bay về nhà ga.');
    if (G.online?.active ? !s.at : s.onlineOnly) return;
    G.mall.quit();
    if (s.fly) P.fly(...s.fly.slice(0, 3), s.fly[3] * D, s.fly[4] * D);
    else if (s.ride) {
      P.ride(life.call());
      ui.toast('Kéo chuột để nhìn quanh. Bấm B để rời tàu.', 4200);
    } else
      P.put(s.at[0], s.at[1], Math.atan2(s.at[2] - s.at[0], s.at[3] - s.at[1]), s.at[4] * D);
    W.t0 = 0;
    ui.sync();
  };
  G.goTo = (x, z) => {
    if (hero.st === 'passenger') return ui.toast('Bạn đang ở trên máy bay. Hãy chờ máy bay về nhà ga.');
    G.mall.quit();
    const q = G.quest?.cur?.s;
    if (q && (q.time || q.race || q.follow || q.fare)) {
      ui.toast('Đang làm nhiệm vụ gấp, không nhảy chỗ được', 2600);
      return;
    }
    if (P.mode === 'fly') {
      V.pos[0] = x;
      V.pos[2] = z;
    } else P.put(x, z, null);
    W.t0 = 0;
  };
  G.toggleFly = () => {
    if (G.online?.active) return;
    if (G.mall.on) return ui.toast('Ra ngoài trời rồi mới bay được', 2000);
    if (hero.plane) return ui.toast('Hạ cánh và xuống máy bay trước đã.', 1800);
    if (P.mode === 'walk') P.fly();
    else if (P.mode === 'boat') {
      const p = city.places.quay.at(272, 3);
      P.put(p.x, p.z, 0);
    } else
      P.put(V.pos[0], V.pos[2], null, clamp(V.pitch, -.2, .2), V.pos[1] - 1.64);
    ui.sync();
  };
  G.quality = n => {
    if (n === R.qn) return;
    R.setQuality(n);
    G.dyn = 1;
    G.bad = 0;
    G.autoQ = false;
    store.set(qk, n);
    W.t0 = 0;
  };
  const startSound = () => {
    // Do not start native audio decoding alongside the first playable frame on
    // iPhone. The player can explicitly enable it later in Settings.
    if (!safe && !ios) G.sound.open().catch(error => console.warn('Âm thanh:', error));
  };
  G.start = (fresh, name) => {
    mobile.begin();
    document.body.classList.remove('intro');
    G.intro = false;
    startSound();
    if (name) G.quest.s.playerName = name;
    if (fresh) G.quest.reset();
    const s = G.quest.s;
    if (!fresh && G.quest.had && s.pos) {
      P.put(s.pos[0], s.pos[1], s.pos[2], -.05, s.pos[3]);
      V.hour = s.hour ?? 16.9;
      W.t0 = 0;
      ui.sync();
      ui.toast(`Chào mừng ${G.quest.name} quay lại. Bấm O để coi nhiệm vụ`, 4200);
    } else {
      G.go(SPOTS[0]);
      V.hour = 16.4;
      ui.toast(touchy ? 'Cần bên trái để đi, vuốt bên phải để nhìn' : 'W A S D để đi, Shift để chạy, giữ X để bứt tốc, phím cách để nhảy. Bấm chuột vào màn hình để nhìn quanh', 6500);
      G.after(7.5, () => {
        if (!G.quest.cur && !G.quest.dl) ui.toast('Linh đang đợi ngoài bến. Đi theo dấu vàng rồi bấm E', 5200);
      });
    }
    G.quest.save();
    G.quest.had = true;
  };
  G.respawn = () => {
    G.loose.drop();
    const spot = G.online.active ? { at: [...G.online.spawn, ...SPOTS.find(s => s.id === 'ben').at.slice(2)] } : SPOTS[0];
    G.go(spot);
    hero.hp = hero.max;
    hero.st1 = 100;
    hero.b.act = null;
    hero.b.guard = hero.b.block = 0;
    G.fight.buf = null;
    G.fight.safe = 0;
    hero.invulnerableUntil = G.clock + 1.2;
  };
  G.startOnline = (name, [x, z]) => {
    mobile.begin();
    const pier = SPOTS.find(spot => spot.id === 'ben');
    G.quest.s.playerName = name;
    G.quest.reset();
    document.body.classList.remove('intro');
    document.body.classList.add('online');
    G.intro = false;
    startSound();
    G.go({ at: [x, z, ...pier.at.slice(2)] });
    V.hour = 16.4;
    ui.toast('Đã vào phòng chung. Bấm P để chọn địa điểm.', 4000);
  };
  const ui = G.ui = new UI(G);
  G.sound = new Sound(G);
  G.quest = new Quest(G);
  G.cops = new Cops(G);
  G.phone = new Phone(G);
  G.sig = new Signals(city);
  G.pets = new Critters(G);
  G.amb = new Ambient(G);
  G.fx = new Puffs(G);
  G.heist = new Heist(G);
  G.fight = new Fight(G);
  G.rooms = new Rooms(G);
  G.mall = new Mall(G);
  G.loose = new Loose(G);
  G.hands = new Hands(G);
  G.online = new Online(G);
  G.airport = new AirportService(G);
  G.camp = new Camp(G);
  G.localCommerce = new LocalCommerce(G);
  W.grass = (x, z) => {
    const t = W.city.landAt(x, z);
    if (t !== 0 && t !== 2 && t !== 4) return false;
    const n = nearRoad(W.city, x, z, 1);
    return !n || n.d > n.e.hw + 2.6;
  };
  G.way0 = (a, b, c, d) => smooth(route(city, a, b, c, d, false), 1.5, 3);
  G.sky = new Weather(G);
  R.blur = store.get('blur', 1);
  ui.first(G.quest.had);
  // keyboard, mouse, finger
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const c = e.code;
    if (c === 'F11') {
      e.preventDefault();
      if (!e.repeat) ui.act('full');
      return;
    }
    if (e.target.matches?.('input,textarea') || e.target.isContentEditable) return;
    if (G.intro) {
      if (c === 'Enter' && !e.isComposing && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') {
        e.preventDefault();
        ui.start();
      }
      return;
    }
    if (G.mall.on && !e.repeat && !ui.open && (G.mall.lift.key(c) || G.mall.cine.key(c))) return;
    if (G.phone.cam) {
      if (e.repeat) return;
      if (c === 'KeyE') G.phone.flip();
      else if (c === 'KeyT' || c === 'KeyF' || c === 'Escape') G.phone.shut();
      else if (c === 'Space' || c === 'Enter') {
        e.preventDefault();
        G.phone.shoot();
      }
      return;
    }
    if (G.heist.pk) {
      if (e.repeat) return;
      if (c === 'KeyF' || c === 'Space' || c === 'Enter') {
        e.preventDefault();
        G.heist.hit();
      } else if (c === 'KeyE') G.heist.smash();
      else if (/KeyS|KeyW|KeyA|KeyD|Escape|Arrow/.test(c)) G.heist.stop();
      return;
    }
    if (!e.repeat) {
      if (c === 'KeyT') ui.act('phone');
      else if (c === 'KeyR') G.sound.next();
      else if (c === 'KeyB') ui.act('fly');
      else if (c === 'KeyF') G.use?.();
      else if (c === 'KeyE') G.interact();
      else if (c === 'KeyU' && !ui.open && !G.busy) G.camp.toggle();
      else if (c === 'KeyV') {
        if (hero.st === 'ride' && !hero.ride.K.tank && hero.ride.K.type !== 'boat' && (hero.hood || hero.ck > 1.3)) { // far, driver's seat, bonnet, near
          hero.hood = !hero.hood ? 2 : hero.hood === 2 ? 1 : 0;
          if (!hero.hood) hero.ck = .62;
          ui.toast(['Sát sau xe', 'Trên mui xe', hero.ride.K.type === 'car' ? 'Ngồi trong xe. Kéo chuột để nhìn quanh' : 'Nhìn từ mắt người lái'][hero.hood], 1800);
        }
        else {
          hero.hood = 0;
          hero.ck = hero.ck > 1.3 ? .62 : hero.ck < .8 ? 1 : 1.6;
        }
      } else if (c === 'KeyM') ui.act('map');
      else if (c === 'KeyP') { e.preventDefault(); ui.act('spots'); }
      else if (c === 'KeyO' || c === 'Tab') {
        e.preventDefault();
        ui.act('job');
      } else if (c === 'KeyN') ui.act('shop');
      else if (c === 'KeyG' && !G.online.active) G.quest.bring();
      else if (c === 'Enter' && G.quest.dl) G.quest.talk();
      else if (c === 'KeyH') ui.act('hide');
      else if (c === 'KeyZ') {
        G.always = !G.always;
        ui.toast(G.always ? 'Bật luôn chạy. Giữ X để bứt tốc, bấm Z để tắt' : 'Đi bộ lại bình thường', 2600);
      } else if (c === 'Escape') {
        if (ui.open) ui.act('close');
        else ui.full(false);
      }
    }
    K[c] = 1;
    if (/^(Space|Arrow)/.test(c) && e.target.tagName !== 'BUTTON') e.preventDefault();
  });
  addEventListener('keyup', e => K[e.code] = 0);
  addEventListener('blur', () => { for (const k in K) K[k] = 0; });
  const look = G.look = (x, y) => { if (P.mode === 'walk') hero.turn2(x, y); else P.turn(x, y); };
  let drag = null, tap = 0;
  const locked = () => document.pointerLockElement === cv, sens = () => .0026 * (V.fov / 1.08);
  cv.addEventListener('pointerdown', e => {
    if (G.heist.pk) {
      G.heist.hit();
      return;
    }
    if (G.quest?.dl) {
      G.quest.talk();
      return;
    }
    if (locked() && e.pointerType === 'mouse') {
      if (e.button === 0) { if (G.phone.cam) G.phone.shoot(); else K.hit = 1; } else if (e.button === 2) K.guard = 1;
      else if (e.button === 1) {
        e.preventDefault();
        K.mid = 1;
      }
      return;
    }
    cv.focus?.();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    if (ui.open) {
      ui.panel(null);
      return;
    }
    if (e.pointerType === 'touch') {
      const n = performance.now();
      if (n - tap < 320 && document.body.classList.contains('bare')) ui.hide(false);
      tap = n;
    }
    if (drag) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0, t: e.pointerType };
    try { cv.setPointerCapture(e.pointerId); } catch { }
  });
  cv.addEventListener('pointermove', e => {
    if (locked()) {
      look(e.movementX * sens(), e.movementY * sens());
      return;
    }
    if (!drag || drag.id !== e.pointerId || G.intro) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, k = drag.t === 'touch' ? 2.1 : 1.5;
    drag.m += Math.abs(dx) + Math.abs(dy);
    look(dx * sens() * k, dy * sens() * k);
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  addEventListener('contextmenu', e => { if (e.target === cv || locked()) e.preventDefault(); });
  addEventListener('mouseup', e => {
    if (e.button === 2) K.guard = 0;
    else if (e.button === 1) K.mid = 0; else if (e.button === 0) K.hit = 0;
  });
  addEventListener('mousedown', e => {
    if (!locked()) return;
    if (e.button === 0 && !G.phone.cam && !G.heist.pk) K.hit = 1;
    else if (e.button === 2) K.guard = 1;
    else if (e.button === 1) {
      e.preventDefault();
      K.mid = 1;
    }
  });
  const end = e => {
    if (e.pointerType !== 'mouse' || e.type === 'pointercancel') K.hit = 0;
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    if (e.type === 'pointerup' && d.m < 5 && d.t === 'mouse' && !G.intro && !locked())
      try { Promise.resolve(cv.requestPointerLock?.()).catch(() => 0); } catch { }
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  document.addEventListener('pointerlockchange', () => {
    drag = null;
    if (locked()) ui.toast('Bấm Esc để hiện lại con chuột', 2600);
  });
  cv.addEventListener('wheel', e => {
    if (G.phone.cam) G.phone.zoom(e.deltaY);
    else if (P.mode === 'walk') hero.ck = clamp(hero.ck * Math.exp(e.deltaY * .0008), .3, 2.4);
    else if (!G.intro) V.fov = clamp(V.fov * Math.exp(e.deltaY * .0007), 22 * D, 78 * D);
  }, { passive: true });
  // a game controller, when one is plugged in
  const was = {},
    NOPAD = { x: 0, y: 0 },
    gamepad = dt => {
      const g = navigator.getGamepads && [...navigator.getGamepads()].find(q => q && q.connected && q.mapping === 'standard');
      if (!g) return NOPAD;
      const z = v => Math.abs(v) < .14 ? 0 : (v - Math.sign(v) * .14) / .86,
        B = i => g.buttons[i]?.value || 0,
        ride = hero.st === 'ride' || !!hero.plane,
        x = z(g.axes[0]),
        rx = z(g.axes[2]),
        ry = z(g.axes[3]),
        press = (i, f) => {
          const d = B(i) > .5;
          if (d && !was[i]) f();
          was[i] = d;
        };
      if (rx || ry) look(rx * Math.abs(rx) * dt * 3, ry * Math.abs(ry) * dt * 2);
      press(3, () => G.use());
      press(2, () => { if (!ride) G.interact(); });
      press(8, () => ui.act('map'));
      press(9, () => ui.act('job'));
      press(11, () => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyV' })));
      return {
        x: ride ? x * (.55 + .45 * Math.abs(x)) : x,
        y: ride ? B(7) - B(6) : -z(g.axes[1]),
        a: B(0) > .5,
        b: B(1) > .5 || ride && B(5) > .5,
        hit: !ride && B(7) > .5
      };
    };
  let last = performance.now(), fps = 60, acc = 0, n = 0;
  G.dyn = 1;
  G.bad = 0;
  G.step = (dt, now) => {
    if (!G.free) {
      if (G.intro) {
        const a = now * .000045 + 1.02, r = 172;
        V.pos = [62 + Math.sin(a) * r, 46, -8 + Math.cos(a) * r];
        V.yaw = a + Math.PI + .1;
        V.pitch = -.17;
        V.hour = 17.35;
      } else {
        I.f = clamp((K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) + I.jf, -1, 1);
        const wheel = (hero.st === 'ride' || !!hero.plane) && P.mode === 'walk', pad = gamepad(dt);
        I.r = clamp((K.KeyD || wheel && K.ArrowRight ? 1 : 0) - (K.KeyA || wheel && K.ArrowLeft ? 1 : 0) + I.jr + pad.x, -1, 1);
        I.f = clamp(I.f + pad.y + (wheel ? I.jgas || 0 : 0), -1, 1);
        I.up = (K.Space || K.KeyE ? 1 : 0) - (K.KeyC || K.KeyQ ? 1 : 0) + I.ju;
        if (hero.plane) {
          if (I.jbrake) I.f = -1;
          I.up = clamp(I.up + (pad.a ? 1 : 0) - (pad.b ? 1 : 0), -1, 1);
        }
        I.jump = !!K.Space || (wheel ? I.jbrake === true : I.ju > 0) || !!pad.a;
        I.run = !!(K.ShiftLeft || pad.b || K.ShiftRight || I.jrun || G.always && hero.st !== 'ride');
        I.bolt = !!K.KeyX;
        const t = wheel ? 0 : (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0);
        if (t) look(t * dt * 1.9, 0);
        I.hit = !!K.hit || !!K.KeyJ || !!pad.hit;
        I.kick = !!K.KeyK || !!K.mid;
        I.block = !!K.guard || !!K.KeyL;
        I.dodge = !!K.KeyQ;
        I.back = !!K.KeyC;
        I.slow = !!K.AltLeft;
        I.lock = !!(ui.open || G.busy || G.phone.cam || G.heist.pk || G.hands.lock > 0);
        if (G.flow && !ui.open) V.hour = (V.hour + dt / 60) % 24;
      }
    }
    const ind = G.mall.on;
    W.extra = ind ? G.mall.extra(dt) : life.step(dt, now / 1000, V.hour % 24);
    W.nw = ind ? 0 : life.nw;
    W.wakes = life.w;
    if (hero.ride?.K.type === 'boat' && P.mode === 'walk') {
      const b = hero.ride,
        k = Math.min(life.nw, 15),
        sp = Math.max(.6, Math.abs(b.v)),
        s = Math.sin(b.yaw),
        c = Math.cos(b.yaw),
        l = b.K.half[1] * .8;
      W.wakes.set([b.x - s * l, b.z - c * l, s * sp, c * sp], k * 4);
      W.nw = k + 1;
    }
    G.clock += dt;
    for (let i = Q.length; i--;) if (Q[i][0] <= G.clock) Q.splice(i, 1)[0][1]();
    G.airport.step(dt);
    G.camp.step(dt, I);
    G.localCommerce.step(dt);
    if (!G.free && !G.intro) {
      if (P.mode === 'walk') {
        if (G.mall.on) G.mall.lift.steer(I);
        hero.step(dt, I);
        hero.camera(dt, V, I);
        if (G.mall.on) {
          G.mall.lift.view(V);
          G.mall.cine.camera(V);
        }
        if (G.phone.cam) G.phone.view(dt, V);
      } else P.step(dt, I);
    }
    if (!G.free && !G.intro && !ind) G.cops.step(dt);
    town.step(dt, now / 1000);
    if (!ind && !G.online.active) {
      G.quest.step(dt);
      G.heist.step(dt);
    }
    if (!G.online.active) G.rooms.step(dt);
    G.hands.step(dt);
    G.mall.step(dt);
    G.online.send(now);
    if (!ind && !G.mall.on) {
      G.loose.step(dt);
      G.sig.step(dt, V.pos, town.traffic.near);
      const q = G.quest.inst.concat(G.pets.step(dt)), T = [];
      G.loose.inst(q, T);
      G.amb.step(dt, q, T);
      if (q.length) {
        const a = W.extra, b = new Float32Array(a.length + q.length);
        b.tilt = new Float32Array(b.length / 8);
        for (const i in T) b.tilt[a.length / 8 + +i] = T[i];
        b.set(a);
        b.set(q, a.length);
        W.extra = b;
      }
    }
    const f = [Math.sin(V.yaw), Math.cos(V.yaw)];
    if (!G.mall.on) W.update(V.pos, [f[0], 0, f[1]], R.q);
    G.sky.step(dt);
    const env = envAt(V.hour, G.opt || {});
    env.time = now / 1000;
    if (hero.inCab && hero.ride?.K.C && !hero.ride.K.C.open && P.mode === 'walk' && !G.free) { // inside a car: no rain on the seats, eyes used to the shade
      env.cab = 1;
      env.exp *= 1.14;
    }
    if (hero.st === 'passenger') env.cab = 1;
    G.rooms.light(env);
    G.localCommerce.light(env);
    const pr = G.dpr || Math.min(devicePixelRatio || 1, compact ? 1 : touchy ? (R.qn === 'low' ? 1.2 : 1.35) : 1.5);
    R.size(innerWidth * pr | 0, innerHeight * pr | 0, R.q.scale * G.dyn);
    const A = R.act, aim = R.aim(V);
    A.begin(V.pos, aim.P);
    A.focus = P.mode === 'walk' && !G.free ? [hero.x + f[0] * 8, hero.y + 1, hero.z + f[1] * 8] : [V.pos[0] + f[0] * 14, 1, V.pos[2] + f[1] * 14];
    if (!G.intro && P.mode === 'walk' && !(G.phone.cam && !G.phone.self)) hero.draw(A, dt);
    if (!G.mall.on) {
      for (const plane of G.planes)
        if (hero.plane === plane || !G.online.occupied(plane)) plane.draw(A);
      G.airport.draw(A, dt, env);
    }
    if (G.online.active) G.online.draw(A, dt, aim, env.night);
    town.draw(A, dt, env);
    G.hands.draw(A);
    G.camp.draw(A);
    G.localCommerce.draw(A);
    if (!G.mall.on && !G.online.active) {
      G.quest.draw(A, env);
      G.cops.draw(A, env);
      G.heist.draw(A, env);
    }
    G.fx.step(dt);
    G.fx.draw(A);
    if (!G.mall.on) {
      G.amb.draw(A);
      G.sig.draw(A, env);
    }
    G.sound.step(dt);
    R.foot = P.mode === 'walk' && !G.free && hero.st === 'foot' ? [hero.x, hero.z] : null;
    {
      const r = P.mode === 'walk' && !G.free && !G.intro && hero.st === 'ride' && hero.hood !== 1 ? hero.ride : null, K = r?.K;
      R.car = K && K.type !== 'boat' ? K.type === 'car' ? [r.x, r.y + K.C.top * .5 + .15, r.z, r.yaw, K.half[0] + .14, K.C.top * .5 + .11, K.half[1] + .16] : [r.x, r.y + .92, r.z, r.yaw, .5, .90, K.half[1] + .15] : null;
    }
    R.render(W, V, env);
    G.phone.take(cv);
    town.bubbles();
  };
  // when the machine cannot keep up: a little less sharp, then fewer effects, and never down to a blur
  const tune = ms => {
    acc += ms;
    if (++n < 75) return;
    const a = acc / n;
    acc = n = 0;
    if (a > 3) G.hz = Math.min(G.hz || 99, a);
    const top = R.q.hq ? 17.5 : 25, up = R.q.hq ? Math.max(G.hz * 1.15, 11.5) : 17.6;
    if (G.free || document.hidden || W.left > 6) return;
    G.slowN = a > top ? (G.slowN || 0) + 1 : 0;
    const less = G.autoQ && { ultra: 'high', high: 'med', med: 'low' }[R.qn];
    if ((G.slowN > 1 || a > 38) && G.dyn > (less ? .86 : .71)) {
      G.dyn = +(G.dyn - .15).toFixed(2);
      G.bad++;
      G.slowN = 0;
    } else if (G.slowN > 1 && less && (less !== 'low' || a > 34)) { // the lightest look only when it really crawls
      R.setQuality(less);
      G.dyn = 1;
      G.bad = G.slowN = 0;
      store.set(qk + 'a', less);
      W.t0 = 0;
      ui.sync();
    } else if (a < up && G.dyn < 1 && G.bad < 3) G.dyn = Math.min(1, +(G.dyn + .12).toFixed(2));
  };
  const loop = now => {
    if (graphicsLost) return;
    const raw = now - last;
    let dt = Math.min(.1, raw / 1000);
    {
      const m = G.mdt || dt;
      if (Math.abs(dt - m) < m * .6) {
        G.mdt = lerp(m, dt, .12);
        G.owe = (G.owe || 0) + dt - G.mdt;
        const p = clamp(G.owe * .15, -.003, .003);
        G.owe -= p;
        dt = G.mdt + p;
      } else {
        G.mdt = lerp(m, dt, .3);
        G.owe = 0;
      }
    }
    last = now;
    dt *= G.fight.time(raw / 1000);
    fps = lerp(fps, 1000 / Math.max(raw, 1), .05);
    G.fps = fps;
    if (raw < 400) tune(raw);
    requestAnimationFrame(loop);
    if (!G.pause) {
      G.step(dt, now);
      if (!G.intro) mobile.frame(dt);
      if (!G.free) ui.tick(now);
    }
  };
  G.free = H.shot ? 1 : 0;
  G.intro = !G.free;
  if (G.free) document.body.classList.add('bare');
  else document.body.classList.add('intro');
  requestAnimationFrame(loop);
  if (!G.free) {
    const t0 = performance.now();
    const tileTarget = touchy || compact ? 24 : 60;
    while (!graphicsLost && performance.now() - t0 < 14000 && !(W.marksReady && W.T.size > tileTarget && (W.left < 60 || performance.now() - t0 > 6000))) {
      await say('Dựng phố, thả ghe xuống sông', .8 + .19 * clamp(W.T.size / 340, 0, 1));
      await new Promise(r => setTimeout(r, 60));
    }
  }
  if (graphicsLost) return;
  $('#load').classList.add('gone');
  setTimeout(() => $('#load')?.remove(), 900);
  G.ready = true;
  if (H.online === '1') G.online.join();
}
start().catch(e => {
  console.error(e);
  if (!graphicsLost)
    window.gameLoadFailed(e.message === 'nogl' ? 'Game cần WebGL 2. Hãy thử mở bằng Safari hoặc Chrome đã cập nhật.' : `Có lỗi khi mở game. ${e.message}`);
});
