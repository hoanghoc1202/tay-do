// Furniture layouts are reconstructions from public interior photos, not plans.
import { MB, Frame, F, G } from './mesh.js';
import { L } from './layers.js';
import { KIT } from './shopkit.js';
import { MK, SOLIDK } from './mallkit.js';
import { hotelInterior } from './hotelbuild.js';
const W = [255, 255, 255], RED = [196, 36, 42], GOLD = [218, 175, 67];

export class VisitBuilder {
  constructor(site, k) {
    this.s = site; this.k = k; this.y = site.y(k);
    this.m = new MB(...site.at, 180, 60000);
    this.H = new Frame(this.m, ...site.at, site.fx, site.fz); this.H.y = this.y;
    this.inst = []; this.box = []; this.people = []; this.poi = [];
    if (site.id === 'hotel') hotelInterior(this);
    else { this.shell(); site.id === 'go' ? this.go() : this.bank(); }
    this.elevator(); this.m.orient();
  }
  mat(c, ly = L.WHITE, flags = 0, glow = 0) { this.m.g = G.SOLID; this.m.mat(ly, c, flags, glow); }
  block(a, b, c, d, y0, y1, color, ly = L.WHITE, solid = true, flags = 0) {
    this.mat(color, ly, flags); this.H.box(a, b, y0, y1, c, d);
    if (solid) this.box.push([a, b, c, d, y0, y1]);
  }
  text(id, u, y, width, v, height = width / 8, H = this.H) {
    const r = id % 8;
    this.mat(W, L.VISIT0 + (id / 8 | 0), F.SIGN, 65);
    H.front(u - width / 2, u + width / 2, y, y + height, v, .002, 1 - (r + .98) / 8, .998, 1 - (r + .02) / 8);
  }
  put(id, u, v, yaw = 0, scale = 1, color = 0xffffff) {
    const [x, z] = this.s.P(u, v), a = Math.atan2(this.s.fx, this.s.fz) + yaw;
    this.inst.push(id, x, this.y, z, a, scale, color, (u * 7 + v * 11) & 255);
    const b = SOLIDK[id];
    if (b) {
      const cs = Math.cos(yaw), sn = Math.sin(yaw), P = [[-b[0], b[1]], [b[0], b[1]], [b[0], b[2]], [-b[0], b[2]]].map(([x, z]) => [u + (x * cs + z * sn) * scale, v + (-x * sn + z * cs) * scale]);
      this.box.push([Math.min(...P.map(p => p[0])), Math.max(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[1])), 0, b[3] * scale]);
    }
  }
  person(u, v, kind = 'nu4', clerk = false, yaw = 0) { this.people.push({ u, v, kind, clerk, yaw }); }
  point(id, u, v, label) { this.poi.push({ id, u, v, label }); }
  chair(u, v, yaw = 0, c = [73, 81, 88]) {
    const H = this.H.sub(u, v), cs = Math.cos(yaw), sn = Math.sin(yaw);
    H.fx = this.H.fx * cs + this.H.rx * sn; H.fz = this.H.fz * cs + this.H.rz * sn; H.rx = H.fz; H.rz = -H.fx;
    this.mat([146, 154, 155], L.METAL);
    for (const x of [-.24, .24]) for (const z of [-.22, .22]) H.box(x - .025, x + .025, 0, .43, z - .025, z + .025);
    this.mat(c); H.box(-.32, .32, .43, .51, -.29, .29); H.box(-.32, .32, .5, 1.0, -.30, -.24);
    this.box.push([u - .32, u + .32, v - .32, v + .32, 0, 1]);
  }
  monitor(u, v, yaw = 0) {
    const H = this.H.sub(u, v); if (yaw) { H.fx = -H.fx; H.fz = -H.fz; H.rx = -H.rx; H.rz = -H.rz; }
    this.mat([186, 190, 186]); H.box(-.25, .25, 1.02, 1.05, -.15, .12); H.box(-.04, .04, 1.03, 1.28, -.03, .03); H.box(-.37, .37, 1.23, 1.7, -.05, .01);
    this.mat([35, 83, 111], L.WHITE, F.SIGN, 65); H.front(-.34, .34, 1.26, 1.67, .02);
    this.mat([200, 219, 219], L.WHITE, F.SIGN, 70); H.front(-.29, .10, 1.45, 1.50, .024); H.front(-.29, .25, 1.33, 1.38, .024);
    this.mat([83, 89, 91]); H.box(-.3, .3, 1.02, 1.06, .2, .39);
  }
  table(u, v) {
    this.block(u - .8, u + .8, v - .6, v + .6, .73, .8, [214, 187, 135], L.WOOD);
    for (const x of [-.65, .65]) for (const z of [-.45, .45]) this.block(u + x - .03, u + x + .03, v + z - .03, v + z + .03, 0, .73, [104, 111, 109], L.METAL, false);
    for (const x of [-.4, .4]) {
      this.mat([242, 238, 220]); this.m.cyl(this.H.X(u + x, v), this.y + .81, this.H.Z(u + x, v), .20, this.y + .84, .20, 12, true);
      this.mat([192, 131, 68]); this.m.cyl(this.H.X(u + x, v + .3), this.y + .8, this.H.Z(u + x, v + .3), .07, this.y + 1.01, .09, 8, true);
    }
  }
  shell() {
    const { w, d } = this.s, bank = this.s.id === 'bank', h = this.height = bank ? this.k < 2 ? 4.15 : 3.55 : 4.9;
    this.mat(bank ? [230, 227, 214] : [235, 234, 227], L.MARBLE, F.SHINY);
    const [a, b, va, vb] = this.s.stair;
    if (this.k === 1) {
      // Stair opening is genuinely absent from the upper floor.
      this.H.box(-w, a - .2, -.18, 0, -d, -1, 't'); this.H.box(b + .2, w, -.18, 0, -d, -1, 't');
      this.H.box(a - .2, b + .2, -.18, 0, -d, vb, 't'); this.H.box(a - .2, b + .2, -.18, 0, va, -1, 't');
    } else this.H.box(-w, w, -.18, 0, -d, -1, 't');
    const col = bank ? [225, 202, 155] : [237, 236, 231];
    this.block(-w - .15, -w, -d, -1, 0, h, col, L.PLASTER);
    this.block(w, w + .15, -d, -1, 0, h, col, L.PLASTER);
    this.block(-w, w, -d - .15, -d, 0, h, col, L.PLASTER);
    this.block(-w, -3, -1.15, -1, 0, h, col, L.PLASTER);
    this.block(3, w, -1.15, -1, 0, h, col, L.PLASTER);
    this.mat(bank ? [250, 244, 222] : [219, 221, 219]);
    if (this.k === 0) {
      this.H.under(-w, a - .2, h, -d, -1); this.H.under(b + .2, w, h, -d, -1);
      this.H.under(a - .2, b + .2, h, -d, vb); this.H.under(a - .2, b + .2, h, va, -1);
    } else this.H.under(-w, w, h, -d, -1);
    // Open joists and linear lights in GO; recessed light trays in the bank.
    for (let v = -5; v > -d; v -= bank ? 4 : 4.5) {
      this.mat(bank ? [237, 229, 200] : [192, 199, 198], L.WHITE);
      if (this.k === 0 && v < va && v > vb) {
        this.H.box(-w, a - .2, h - .18, h, v - .06, v + .06);
        this.H.box(b + .2, w, h - .18, h, v - .06, v + .06);
      } else this.H.box(-w, w, h - .18, h, v - .06, v + .06);
      for (let u = -w + 4; u < w - 1; u += bank ? 5 : 7) {
        if (this.k === 0 && v < va && v > vb && u > a - 2 && u < b + 2) continue;
        this.mat([252, 249, 234], L.WHITE, F.SIGN, 170);
        this.H.box(u - (bank ? .14 : 1.8), u + (bank ? .14 : 1.8), h - .23, h - .18, v - .07, v + .07);
      }
    }
    for (let u = -w + 1; u < w; u += bank ? 7.5 : 11) {
      if (Math.abs(u) < 4) continue;
      if (this.k === 0 && u > a - .4 && u < b + .4) continue;
      this.mat(bank ? [242, 232, 207] : [219, 224, 222]); this.H.box(u, u + .18, h - .12, h, -d, -1);
    }
    this.text(1, 0, 2.7, 4.8, -1.19, .6);
    // The climb is real geometry and the same incline is used by collision.
    if (this.k < 2) this.stairs();
  }
  stairs() {
    const [a, b, va, vb] = this.s.stair, rise = this.s.y(1) - this.s.y(0), y = this.s.y(0) - this.y, steps = 30;
    this.mat([172, 181, 183], L.METAL);
    for (let i = 0; i < steps; i++) {
      const v = va + (vb - va) * i / steps, v1 = va + (vb - va) * (i + 1) / steps;
      this.H.box(a, b, y - .15 + rise * i / steps, y + rise * (i + 1) / steps, v1, v);
      this.mat([226, 186, 48]); this.H.box(a, b, y + rise * (i + 1) / steps, y + rise * (i + 1) / steps + .012, v - .03, v);
      this.mat([172, 181, 183], L.METAL);
    }
    for (const u of [a - .1, b + .1]) {
      this.mat([62, 71, 72]);
      const H = this.H, p = (v, yy) => [u, y + yy, v];
      H.q(p(va, 1), p(vb, rise + 1), [u + .1, y + rise + 1, vb], [u + .1, y + 1, va]);
      for (let i = 0; i <= 10; i++) {
        const t = i / 10, v = va + (vb - va) * t;
        H.box(u, u + .05, y + rise * t, y + rise * t + 1, v - .025, v + .025);
      }
    }
  }
  elevator() {
    const v = -this.s.d + 1.1, h = this.s.id === 'hotel' ? 2.45 : 2.85;
    this.block(-2.3, 2.3, v - .55, v, 0, h + .25, [186, 177, 154], L.METAL);
    this.mat([123, 137, 140], L.METAL); this.H.front(-1.7, 1.7, .05, h, v + .02);
    this.mat([42, 46, 46]); this.H.box(-.018, .018, .05, h, v, v + .03);
    this.text(22, 0, h + .1, 3.2, v + .04, .25);
    this.mat([49, 64, 63]); this.H.box(2.45, 2.7, 1.05, 1.55, v, v + .1);
    this.point('lift', 2.55, v + 1, 'E · Chọn tầng thang máy');
  }
  go() {
    const w = this.s.w, d = this.s.d;
    this.text(0, 0, 3.45, 14, -d + .16, 1.1);
    if (this.k === 0) {
      this.block(-24, -12, -7, -5.7, 0, 1.05, RED);
      this.block(-24.2, -11.8, -7.1, -5.6, 1.05, 1.13, W, L.WHITE, false);
      this.text(2, -18, 1.55, 11, -7.15, .8); this.person(-17, -7.8, 'nu4', true);
      this.point('info', -17, -4.7, 'E · Hỏi thông tin siêu thị');
      for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) {
        const u = 16 + i * 1.1, v = -4;
        this.block(u, u + 1.02, v - .5, v, j * .6, j * .6 + .56, [196, 204, 197], L.METAL);
        this.mat([74, 80, 80]); this.H.box(u + .73, u + .78, j * .6 + .19, j * .6 + .30, v, v + .03);
      }
      this.text(34, 20, 2.0, 9, -3.95, .65);
      this.text(13, -26, 3.7, 18, -17, 1.1); this.text(11, 28, 3.7, 16, -17, 1.1);
      for (let j = 0; j < 4; j++) {
        const v = -22 - j * 10;
        this.block(-43, -28, v - 4.6, v + 4.6, 0, .12, [201, 176, 143], L.PAVE, false);
        this.block(-42, -40, v - 3.8, v + 3.8, 0, 2.8, [112 + j * 25, 53, 45], L.WOOD);
        this.put(KIT.KITCHEN, -40, v, Math.PI / 2, 1.5);
        this.block(-39, -38.2, v - 3.8, v + 3.8, 0, 1.0, j % 2 ? RED : [147, 103, 61]);
        const S = new Frame(this.m, ...this.s.P(-38, v), this.H.rx, this.H.rz); S.y = this.y;
        this.text(j % 2 ? 13 : 37, 0, 2.8, 7.8, 0, .8, S);
        for (const a of [-35, -30.5]) for (const b of [-2.2, 2.2]) {
          this.table(a, v + b);
          this.chair(a - 1.05, v + b + .3, Math.PI / 2, [153, 54, 40]); this.chair(a + 1.05, v + b + .3, -Math.PI / 2, [153, 54, 40]);
        }
        this.person(-37.4, v, 'nam3', true, Math.PI / 2);
        this.block(28, 42.5, v - 4.6, v + 4.6, 0, .08, [214, 208, 193], L.PAVE, false);
        const S2 = new Frame(this.m, ...this.s.P(27.5, v), -this.H.rx, -this.H.rz); S2.y = this.y;
        this.text([11, 38, 46, 12][j], 0, 2.85, 8, 0, .8, S2);
        for (let n = 0; n < 4; n++) this.put(j % 2 ? MK.TOYW : KIT.RAIL, 41, v - 3 + n * 1.9, -Math.PI / 2);
        if (j === 3) for (let n = 0; n < 5; n++) this.arcade(31 + n * 2, v);
        else this.put(j === 2 ? MK.DESK : MK.CASE, 32, v, -Math.PI / 2, 1.1);
      }
      for (const u of [-16, 17]) for (const v of [-16, -38, -56]) {
        this.put(MK.SEAT, u, v, u < 0 ? Math.PI / 2 : -Math.PI / 2, 1.2);
        this.put(MK.POT, u, v - 2.5, 0, 1.2);
      }
      // Small concessions break up the central gallery; leave the stair and
      // entrance axes open for pedestrians and the camera.
      for (const [u, v] of [[14, -29], [-12, -47], [12, -57]]) {
        this.block(u - 2.8, u + 2.8, v - 1.1, v + 1.1, 0, 1.02, [157, 110, 63], L.WOOD);
        this.block(u - 2.9, u + 2.9, v - 1.15, v + 1.15, 1.02, 1.1, [238, 231, 211], L.WHITE, false);
        this.text(37, u, 2.65, 5.5, v - 1, .6); this.monitor(u + 1.9, v);
        for (const dx of [-2.6, 2.6]) this.block(u + dx - .04, u + dx + .04, v - .95, v - .87, 1.1, 3.0, [84, 72, 57], L.METAL, false);
        this.block(u - 2.9, u + 2.9, v - 1.2, v + 1.2, 3.0, 3.12, RED, L.WHITE, false);
        for (let i = 0; i < 7; i++) this.block(u - 2.2 + i * .48, u - 2.0 + i * .48, v - .5, v - .25, 1.1, 1.4, [195, 126 + i * 8, 55], L.WHITE, false);
        this.person(u, v - 2, 'nu4', true);
        for (const dx of [-4.7, 4.7]) { this.table(u + dx, v + 1.5); this.chair(u + dx, v + 2.6, Math.PI, [147, 61, 48]); }
      }
      this.text(35, -5, 3.0, 7, -16, .7);
      for (const [u, v] of [[0, -10], [17, -24], [-17, -40], [17, -54], [2, -48]]) this.person(u, v, 'nu1');
    } else {
      // Supermarket: open trusses, wide aisles, eight checkout lanes.
      this.text(3, 0, 3.4, 16, -5, 1.0);
      for (const [i, u] of [-35, -27, -19, -11, 11, 19, 27, 35].entries()) {
        this.block(u - .65, u + .65, -11, -6, 0, .8, [54, 61, 62], L.METAL);
        this.block(u - .62, u + .62, -10.7, -7.3, .8, .85, [35, 39, 39]);
        this.block(u - 1.1, u + 1.1, -7, -5.7, 0, 1.05, RED);
        this.monitor(u, -6.2); this.text(24 + i, u, 2.65, 2.5, -7.2, .45);
        this.person(u + 1.7, -6.1, 'nu4', true); this.point('checkout', u, -4.4, 'E · Thanh toán giỏ hàng');
      }
      for (const [i, u] of [-36, -28, -20, -12, 12, 20, 28, 36].entries()) {
        this.text([4, 5, 7, 47, 8, 9, 10, 6][i], u, 3.55, 7.1, -21.0, .75);
        for (const v of [-27, -42, -57]) {
          if (i < 2 && v < -30) { this.produce(u, v, i === 1); continue; }
          if (i === 7) { this.freezer(u, v); continue; }
          for (let j = 0; j < 4; j++) {
            this.put(KIT.SHELF, u - .25, v + j * 1.5, Math.PI / 2);
            this.put(KIT.SHELF, u + .25, v + j * 1.5, -Math.PI / 2);
          }
        }
      }
      this.text(14, 0, 3.4, 17, -44, 1.2);
      this.produce(-4, -48); this.produce(4, -48);
      this.point('basket', -4, -44, 'E · Thêm thực phẩm vào giỏ');
      this.point('basket', 4, -44, 'E · Thêm thực phẩm vào giỏ');
      for (const u of [-37, -29, -21, -13, 13, 21, 29, 37]) {
        this.block(u - 3.1, u + 3.1, -66.5, -65.3, 0, 2.4, [215, 222, 219]);
        this.mat([114, 168, 174], L.GLASS2, F.SHINY); this.H.front(u - 3, u + 3, .3, 2.25, -65.28);
        for (const dx of [-1, 1]) this.block(u + dx - .025, u + dx + .025, -65.3, -65.24, .25, 2.3, [190, 199, 199], L.METAL, false);
      }
      for (const [u, v] of [[-24, -23], [24, -39], [-4, -43], [5, -57], [32, -55]]) this.person(u, v, 'nu1');
    }
    // Clear circulation route around the stair on both floors.
    for (const [u, v] of [[-22, -16], [22, -16], [-22, -38], [22, -38], [-22, -59], [22, -59]]) {
      this.block(u - .32, u + .32, v - .32, v + .32, 0, this.height, [232, 235, 230]);
      this.block(u - .34, u + .34, v - .34, v + .34, 1.9, 2.5, RED, L.WHITE, false);
    }
    this.text(15, -12, 2.75, 7, -66, .7);
  }
  arcade(u, v) {
    this.block(u - .65, u + .65, v - .55, v + .55, 0, .65, [235, 143, 174]);
    this.block(u - .65, u + .65, v - .55, v + .55, 1.9, 2.1, [235, 143, 174]);
    this.mat([175, 210, 212], L.GLASS2, F.SHINY); this.H.front(u - .6, u + .6, .65, 1.9, v + .56);
    for (let j = 0; j < 6; j++) { const x = u - .42 + j % 3 * .4; this.mat([210, 163 + j * 9, 110 + j * 15]); this.m.ball(this.H.X(x, v), this.y + .85 + (j / 3 | 0) * .25, this.H.Z(x, v), .18, 7, 5); }
  }
  produce(u, v, meat = false) {
    this.block(u - 2.5, u + 2.5, v - 2.4, v + 2.4, 0, .8, RED);
    this.block(u - 2.4, u + 2.4, v - 2.3, v + 2.3, .8, .88, [161, 121, 78], L.WOOD, false);
    for (const dx of [-2.4, -.8, .8, 2.4]) this.block(u + dx - .035, u + dx + .035, v - 2.3, v + 2.3, .88, 1.04, [135, 99, 61], L.WOOD, false);
    this.block(u - 2.4, u + 2.4, v - .04, v + .04, .88, 1.04, [135, 99, 61], L.WOOD, false);
    const colors = meat ? [[194, 102, 92], [220, 173, 142], [205, 205, 181]] : [[164, 189, 57], [224, 131, 39], [72, 139, 58], [214, 193, 67]];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) {
      this.mat(colors[(i + (j / 2 | 0)) % colors.length]);
      this.m.ball(this.H.X(u - 2.0 + i * .49, v - 1.8 + j * .55), this.y + .99 + (i % 2) * .05, this.H.Z(u - 2.0 + i * .49, v - 1.8 + j * .55), meat ? .20 : .21, 7, 5, meat ? .42 : .85);
    }
    this.text(meat ? 5 : 4, u, 1.02, 4.5, v + 2.42, .48);
    this.point('basket', u, v + 3.3, 'E · Chọn hàng vào giỏ');
  }
  freezer(u, v) {
    this.block(u - 2.4, u + 2.4, v - 2.7, v + 2.7, 0, .9, [210, 220, 217]);
    this.mat([115, 177, 184], L.GLASS2, F.SHINY); this.H.top(u - 2.2, u + 2.2, .95, v - 2.5, v + 2.5);
    for (let j = 0; j < 8; j++) this.block(u - 2, u + 2, v - 2.4 + j * .6, v - 2.35 + j * .6, .94, 1, [233, 235, 230], L.METAL, false);
  }
  bank() {
    const k = this.k;
    // Light oak panels, oval-like recessed cove, warm gold and white counters.
    for (let u = -16; u < 16; u += 1.1) this.block(u, u + .025, -29.85, -29.81, 0, this.height, [183, 153, 99], L.WOOD, false);
    for (const z of [-4, -24]) this.block(-12, 12, z, z + .08, this.height - .24, this.height - .15, [245, 204, 85], L.WHITE, false, F.SIGN);
    for (const u of [-12, 12]) this.block(u, u + .08, -24, -4, this.height - .24, this.height - .15, [245, 204, 85], L.WHITE, false, F.SIGN);
    this.text(k < 2 ? 16 : 21, -6, 2.8, 17, -29.79, .95);
    if (k === 0) {
      for (let i = 0; i < 8; i++) {
        const u = -13 + i * 3.3;
        this.block(u - 1.52, u + 1.52, -19, -17.8, 0, .98, [223, 183, 72]);
        this.block(u - 1.58, u + 1.58, -19.05, -17.7, .98, 1.05, [247, 245, 228], L.WHITE, false);
        this.monitor(u, -18.25); this.text(24 + i, u, .67, 2.5, -17.68, .3);
        this.chair(u, -20.1, 0, [45, 51, 53]); this.chair(u, -16.4, Math.PI, [113, 112, 89]);
        this.person(u, -20.05, 'nu4', true); if (i % 2) this.person(u, -15.4, 'nam3', false, Math.PI);
        this.mat([237, 235, 225]); this.H.box(u + .65, u + 1.1, 1.06, 1.09, -18.1, -17.82);
        this.H.box(u - 1.12, u - .66, 1.06, 1.13, -18.7, -18.1);
        this.mat([72, 94, 114]); this.H.box(u + .9, u + 1.2, 1.06, 1.3, -18.9, -18.6);
      }
      for (const u of [-6, 3]) for (const v of [-7, -11]) for (let j = 0; j < 4; j++) this.chair(u + j * .85, v, Math.PI, [87, 91, 90]);
      this.text(42, -1, 2.8, 9, -12.5, .65);
      this.kiosk('ticket', 10.5, -4.5, 17);
      for (const u of [-13, -9.8, -6.6]) this.kiosk('atm', u, -3.8, 32);
      this.point('bank', 0, -14.8, 'E · Xem thông tin giao dịch');
    } else if (k === 1) {
      this.text(19, -4, 2.8, 17, -20.7, .8);
      for (const u of [-9, -1, 7]) for (const v of [-11, -20]) this.desk(u, v);
      for (let i = 0; i < 4; i++) this.put(MK.SEAT, -9 + i * 3.4, -4.5, Math.PI, 1.0);
      this.point('bank', -1, -8.7, 'E · Tư vấn dịch vụ khách hàng');
    } else if (k === 11) {
      this.text(20, 0, 2.5, 13, -21, .9);
      this.block(-1.7, 1.7, -21, -9, .67, .85, [121, 78, 43], L.WOOD);
      for (let v = -10; v > -21; v -= 1.8) { this.chair(-2.6, v, -Math.PI / 2); this.chair(2.6, v, Math.PI / 2); }
      this.chair(0, -22, 0); this.chair(0, -8, Math.PI);
      this.block(-2.3, 2.3, -25.2, -25, 1.15, 3.0, [42, 48, 52]);
      this.mat([194, 213, 217], L.WHITE, F.SIGN, 55); this.H.front(-2.15, 2.15, 1.3, 2.85, -24.98);
      for (let j = 0; j < 5; j++) this.block(-1.5 + j * .6, -1.15 + j * .6, -24.98, -24.96, 1.5, 1.7 + j * .16, [75, 118, 146], L.WHITE, false);
      this.desk(-10, -10); this.desk(9, -20);
    } else {
      for (const u of [-9, -2, 6]) for (const v of [-8, -16, -23]) this.desk(u, v, false);
      this.text(21, -4, 2.7, 17, -26, .8);
    }
    for (const u of [-14.5, 10.5]) for (const v of [-8, -25]) this.put(MK.POT, u, v, 0, 1.5);
    this.text(15, -12, 2.65, 5, -28, .6);
  }
  desk(u, v, staff = true) {
    this.block(u - 1.3, u + 1.3, v - .6, v + .6, .78, .9, [206, 174, 118], L.WOOD);
    this.block(u - 1.2, u - 1.0, v - .5, v + .5, 0, .78, [214, 205, 183]);
    this.block(u + 1.0, u + 1.2, v - .5, v + .5, 0, .78, [214, 205, 183]);
    this.monitor(u + .3, v - .1); this.chair(u, v - 1.35); this.chair(u - .7, v + 1.4, Math.PI); this.chair(u + .7, v + 1.4, Math.PI);
    this.block(u - 1.15, u - .6, v - .35, v + .35, .91, .96, [238, 235, 217], L.WHITE, false);
    for (let j = 0; j < 3; j++) this.block(u - 1.18, u - .7, v - .5, v + .4, .12 + j * .2, .29 + j * .2, [185, 157, 116], L.WOOD, false);
    if (staff) this.person(u, v - 1.35, 'nu4', true);
  }
  kiosk(id, u, v, label) {
    this.block(u - .52, u + .52, v - .5, v + .5, 0, 1.45, [234, 219, 163]);
    this.block(u - .58, u + .58, v - .48, v + .45, 1.45, 2.0, [232, 229, 209]);
    this.mat([44, 99, 126], L.WHITE, F.SIGN, 70); this.H.front(u - .42, u + .42, 1.28, 1.85, v + .46);
    this.text(label, u, 2.10, 2.8, v + .47, .35);
    this.mat([72, 74, 71]); this.H.box(u - .24, u + .24, .95, 1.04, v + .46, v + .53);
    this.point(id, u, v + 1.6, id === 'ticket' ? 'E · Lấy số thứ tự' : 'E · Xem màn hình giao dịch số');
  }
}
