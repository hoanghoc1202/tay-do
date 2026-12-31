// Real renderer, character physics, entry/exit, save and keyboard interactions.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { memorialMesh, memorialStreetDistance, memorialAccess, memorialPaving } from '../src/ninhkieu.js';

const m = memorialMesh({ solid() {}, lamp() {} });
for (let i = 0; i < m.n; i++) {
  const x = m.cx + m.i16[i * 12] / m.sc, z = m.cz + m.i16[i * 12 + 2] / m.sc;
  assert(memorialStreetDistance(x, z) >= -.005, 'Tượng đài lấn qua mép vỉa hè');
}
for (let t = .1; t < .9; t += .025) {
  const x = 74.75 - 36.5 * t, z = -88.1 + 70.1 * t;
  assert.equal(memorialAccess(x, z), null);
  assert(memorialPaving(x, z) > 0, 'Sân phủ lòng đường Hai Bà Trưng');
}
console.log('Mép công viên và đường: ổn');
const pp = createRequire(import.meta.url)('puppeteer-core'), errors = [];
const b = await pp.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--force_high_performance_gpu'] });
try {
  const p = await b.newPage(); p.on('pageerror', e => errors.push(e.message));
  await p.setViewport({ width: 1600, height: 900 });
  await p.goto(pathToFileURL(path.resolve('build/game.html')).href);
  await p.waitForFunction('window.GAME&&GAME.ready', { timeout: 90000 });
  await p.evaluate(() => { GAME.start(true); GAME.flow = 0; GAME.ui.toast = () => {}; });
  for (const id of ['go', 'bank']) {
    // Walk into the exterior entrance, exercising detection and the real fade.
    await p.evaluate(id => {
      const G = GAME, V = G.mall.visits, s = V.sites.find(s => s.id === id);
      G.free = false; G.busy = false; G.ui.close?.(); V.wait = 0;
      G.hero.place(...s.P(0, 6), Math.atan2(-s.fx, -s.fz), .2);
    }, id);
    await new Promise(r => setTimeout(r, 1200));
    await p.keyboard.down('KeyW'); await new Promise(r => setTimeout(r, 4000)); await p.keyboard.up('KeyW');
    if (!await p.evaluate(() => GAME.mall.visits.on || GAME.busy)) {
      console.log(await p.evaluate(id => { const G = GAME, h = G.hero, V = G.mall.visits, s = V.sites.find(s => s.id === id); return { id, position: s.uv(h.x, h.z), y: h.y, mode: G.P.mode, ui: G.ui.open, intro: G.intro, hit: G.W.hit(h.x, h.z, .3, h.y), prop: G.W.prop(h.x, h.z, .3), wait: V.wait }; }, id));
      await p.screenshot({ path: `build/shots/loi-cua-${id}.jpg` });
    }
    await p.waitForFunction(id => GAME.mall.visits.on && GAME.mall.visits.site.id === id, { timeout: 10000 }, id);
    if (id === 'bank') {
      await p.evaluate(() => {
        const V = GAME.mall.visits, s = V.site, lift = V.current.poi.find(p => p.id === 'lift');
        GAME.hero.place(...s.P(lift.u, lift.v), 0, s.y(0));
        if (!V.key('KeyE') || !V.menu) throw Error('Không gọi được thang máy Nam A Bank');
        const floor = V.buttons.find(b => b.textContent.includes('Tầng 9 · SystemEXE Việt Nam'));
        if (!floor) throw Error('Bảng thang máy thiếu tầng 9 SystemEXE');
        floor.click();
      });
      await p.waitForFunction('GAME.mall.visits.k===8&&!GAME.busy', { timeout: 10000 });
      await p.evaluate(() => {
        const G = GAME, V = G.mall.visits, s = V.current.s, h = G.hero;
        if (Math.abs(s.fx + V.site.fx) + Math.abs(s.fz + V.site.fz) > .0001)
          throw Error('Mặt bằng tầng 9 đặt sai hướng Lý Thái Tổ / Quang Trung');
        const walk = (u, v) => {
          const [x, z] = s.P(u, v);
          for (let i = 0; i < 360; i++) {
            if (Math.hypot(x - h.x, z - h.z) < .22) return;
            h.cy = Math.atan2(x - h.x, z - h.z);
            h.onFoot(1 / 60, { f: 1, r: 0 });
          }
          throw Error('Tầng 9 bị chặn khi đi tới ' + [u, v] + ', đang ở ' + s.uv(h.x, h.z));
        };
        for (const point of [[7.2, -13.42], [6.07, -15.38], [6.07, -18.3], [5.53, -20.89], [3.78, -21.83]]) walk(...point);
        const testDoor = (id, u, v) => {
          walk(u, v);
          const q = V.current.poi.find(p => p.id === id);
          if (!q || !V.key('KeyE') || !V.closedDoors.has(id) || !V.hit(...s.P(q.u, q.v), .3, h.y))
            throw Error('Cửa đóng phải chặn lối đi: ' + id);
          if (!V.key('KeyE') || V.closedDoors.has(id) || V.hit(...s.P(q.u, q.v), .3, h.y))
            throw Error('Cửa mở phải thông lối đi: ' + id);
        };
        testDoor('office-door', 3.78, -21.83);
        walk(3.93, -23.8);
        walk(2.1, -23.8);
        walk(-7.38, -23.8);
        walk(-7.29, -16.20);
        walk(-4.22, -16.20);
        testDoor('hall-door', -2.12, -16.20);
        walk(.12, -16.20);
        const sofa = V.current.box.find(b => b[1] - b[0] > 2.25 && b[1] - b[0] < 2.5 && b[5] === .88);
        if (!sofa || sofa[0] < 2.65 || sofa[3] >= -16.88) throw Error('Sofa chưa nằm ngang trong sảnh');
        V.setLevel(0, true);
      });
      console.log('Tầng 9 SystemEXE: thang máy, sảnh, khu làm việc, pantry và cửa hành lang: ổn');
    }
    console.log(await p.evaluate(() => {
      const G = GAME, V = G.mall.visits, s = V.site, h = G.hero, check = (ok, why) => { if (!ok) throw Error(s.id + ': ' + why); };
      G.free = true;
      check(G.W.indoor === V && G.R.indoor && G.mall.on, 'không bật trong nhà');
      check(!V.hit(h.x, h.z, .2, h.y), 'điểm vào bị chặn ' + s.uv(h.x, h.z));
      check(V.hit(...s.P(s.w, -4), .3, s.y(0)), 'thiếu va chạm tường');
      const [a, b, va, vb] = s.stair;
      // Drive the actual onFoot physics at fixed dt, not floor-only assertions.
      for (const up of [true, false]) {
        const u = s.lanes ? (s.lanes[up ? 0 : 1][0] + s.lanes[up ? 0 : 1][1]) / 2 : (a + b) / 2;
        const yaw = Math.atan2(s.fx, s.fz) + (up ? Math.PI : 0);
        h.place(...s.P(u, up ? va + 1 : vb - 1), yaw, s.y(up ? 0 : 1)); h.cy = yaw;
        for (let i = 0; i < 900; i++) {
          h.onFoot(1 / 60, { f: 1, r: 0 }); V.step(1 / 60);
          const v = s.uv(h.x, h.z)[1]; if (up ? v < vb - .6 : v > va + .6) break;
        }
        check(Math.abs(h.y - s.y(up ? 1 : 0)) < .25 && V.k === (up ? 1 : 0), 'kẹt cầu thang ' + (up ? 'lên' : 'xuống') + ': ' + JSON.stringify([s.uv(h.x, h.z), h.y, V.k]));
      }
      for (let k = 0; k < s.levels; k++) { V.setLevel(k, true); check(!V.hit(h.x, h.z, .3, h.y), 'thang máy tới vị trí bị chặn tầng ' + k); }
      V.setLevel(s.id === 'go' ? 1 : 0, true);
      const use = action => { const q = V.current.poi.find(p => p.id === action); check(q, 'thiếu ' + action); h.place(...s.P(q.u, q.v), 0, s.y(V.k)); check(V.key('KeyE'), 'E không nhận'); };
      if (s.id === 'go') { const money = G.quest.s.money; use('cart'); check(V.go.cart === 1, 'không lấy được xe đẩy');
        G.quest.s.money = 5e6; use('basket'); check(V.menu && V.buttons.length > 1, 'không mở bảng chọn món'); V.key('Enter'); V.key('ArrowDown'); V.key('Enter'); V.closeMenu(); check(V.basket === 2, 'không thêm hàng');
        const cost = V.go.cost; check(cost > 0, 'món không có giá'); use('checkout'); V.key('Enter'); check(V.basket === 0 && G.quest.s.money === 5e6 - Math.floor(cost / 500) * 500, 'sai thanh toán'); G.quest.s.money = money;
        // every counter, till and door point can be walked up to, and the escalator carries a man who stands still
        for (let k = 0; k < 2; k++) { V.setLevel(k, true); for (const q of V.current.poi) { let ok = false; for (let i = 0; i < 24 && !ok; i++) { const d = .4 + (i / 8 | 0) * .5; ok = !V.hit(...s.P(q.u + Math.cos(i * .785) * d, q.v + Math.sin(i * .785) * d), .3, s.y(k)); } check(ok || !V.hit(...s.P(q.u, q.v), .3, s.y(k)), 'không tới được ' + q.label + ' ' + [k, q.u, q.v]); } }
        V.setLevel(0, true); h.place(...s.P(-4.14, va - .8), 0, s.y(0)); for (let i = 0; i < 2400 && V.k === 0; i++) { G.free = false; V.go.carry(h, 1 / 60); V.k = V.level(h.y); } check(V.k === 1, 'thang cuốn không chở người'); G.free = true; V.setLevel(1, true); }
      else { use('ticket'); check(V.ticket === 1, 'không lấy số'); use('atm'); }
      V.openMenu(); V.key('ArrowDown'); check(V.choice === (V.k + 1) % s.levels, 'chọn tầng bàn phím'); V.closeMenu();
      h.air = false; G.quest.save(); const out = V.out(); check(Math.hypot(G.quest.s.pos[0] - out[0], G.quest.s.pos[1] - out[1]) < .1, 'lưu sai vị trí ngoài cửa');
      V.setLevel(0, true); G.free = false; h.place(...s.P(0, -1.9), 0, s.y(0)); V.step(.01);
      return s.title + ': cửa, vật cản, cầu thang hai chiều, ' + s.levels + ' tầng, tương tác và lưu: ổn';
    }));
    await p.waitForFunction('!GAME.mall.visits.on&&!GAME.busy', { timeout: 10000 });
    await p.evaluate(() => { if (GAME.W.indoor || GAME.R.indoor || GAME.mall.on) throw Error('Không khôi phục ngoài trời'); });
  }
  await p.evaluate(() => { const G = GAME; G.free = true; G.mall.visits.enter('go'); G.mall.enter(1); if (!G.mall.on || G.mall.visits.on || G.W.indoor !== G.mall) throw Error('Hỏng Vincom'); G.mall.quit(); });
  fs.mkdirSync('build/shots', { recursive: true });
  for (const [id, k, u, v, angle = 0, view = k] of [
    ['go', 0, -22, -30], ['go', 1, -20, -34], ['bank', 0, 0, -7], ['bank', 1, 0, -5], ['bank', 11, 7, -5],
    ['bank', 8, 7.2, -8.0, 0, '9-thang-may'], ['bank', 8, 6.02, -17.47, .45, '9-sanh'],
    ['bank', 8, 3.9, -23.93, -1.24, '9-khu-lam-viec'],
    ['bank', 8, -7.24, -16.2, -Math.PI / 2, '9-pantry']
  ]) {
    await p.evaluate(([id, k, u, v, angle]) => {
      const G = GAME, V = G.mall.visits; V.enter(id, k); G.free = true;
      G.hero.place(...V.site.P(0, -3), 0, V.site.y(k));
      const s = V.current.s, q = s.P(u, v); Object.assign(G.V, { hour: 10, pos: [q[0], s.y(k) + 1.8, q[1]], yaw: Math.atan2(-s.fx, -s.fz) + angle, pitch: 0, fov: 1.2 });
      document.body.classList.add('bare'); document.querySelector('#hint')?.remove();
    }, [id, k, u, v, angle]);
    await new Promise(r => setTimeout(r, 1400));
    await p.screenshot({ path: `build/shots/noi-that-${id}-${view}.jpg`, type: 'jpeg', quality: 88 });
  }
  assert.deepEqual(errors, []); console.log('Vincom và lỗi trình duyệt: ổn');
} finally { await b.close(); }
