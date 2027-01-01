import { Airplane, aircraftOverlap } from './airplane.js';
import { AIRCRAFT_MODELS } from './aircraftmodel.js';
import { airfieldPoint, APRON_Y, STAND_YAW, TERMINAL_CENTER, terminalPoint } from './airfield.js';
import { AIRPORT_GATES, ARRIVALS_EXIT, ARRIVALS_Y, CHECKED_ENTRY, CHECKPOINT, DEPARTURES_Y, gateDistance, PUBLIC_EXIT, SECURE_EXIT, TICKET_COUNTERS } from './airportgate.js';
import { AirportTraffic } from './airporttraffic.js';
import { vnd } from './money.js';

export const FARE = 350000;
export const BOARDING_END = 25;

// Time, metres across/along RWY 06 and height above the airport.
const circuit = stand => [
  [0, -299, stand, APRON_Y], [BOARDING_END, -299, stand, APRON_Y],
  [32, -230, stand, APRON_Y], [37, -182, 1565, APRON_Y], [45, -45, 1565, APRON_Y],
  [46, -41, 1565, APRON_Y], [47.2, -31, 1567, APRON_Y], [48.4, -21, 1572, APRON_Y],
  [49.6, -13, 1578, APRON_Y], [51, -6, 1588, APRON_Y], [52.4, -2, 1598, APRON_Y], [55, 0, 1630, APRON_Y], [63, 0, 1950, APRON_Y],
  [69, 0, 2350, APRON_Y], [76, 0, 2780, 35], [86, -100, 3490, 104],
  [96, -575, 4000, 195], [107, -1420, 3820, 248], [119, -1975, 2850, 267],
  [132, -1960, 1550, 254], [144, -1420, 520, 225], [155, -630, -235, 152],
  [164, 0, -690, 96], [170, 0, -390, 56], [179, 0, 540, APRON_Y],
  [187, 0, 1100, APRON_Y]
];
const rolledOut = stand => [
  [0, 0, 1100, APRON_Y], [6, 0, 1450, APRON_Y], [8, 0, 1515, APRON_Y],
  [10, -4, 1539, APRON_Y], [11.4, -10, 1548, APRON_Y], [13, -20, 1558, APRON_Y],
  [14.4, -31, 1563, APRON_Y], [16, -41, 1565, APRON_Y], [19, -65, 1565, APRON_Y], [25, -193, 1565, APRON_Y],
  ...(stand > 1400 ? [[34, -310, 1565, APRON_Y], [42, -320, stand - 8, APRON_Y]] :
    [[36, -193, stand, APRON_Y], [42, -320, stand - 10, APRON_Y]]),
  [45, -313, stand, APRON_Y], [49, -299, stand, APRON_Y]
];
// A full circuit includes turning off the runway and returning to the gate.
const TAXI_IN_START = 187;
const cycleData = stand => [...circuit(stand), ...rolledOut(stand).slice(1).map(([t, ...p]) => [TAXI_IN_START + t, ...p])];
const routes = [cycleData(1568), cycleData(1280)];
export const AIRPORT_CYCLE = TAXI_IN_START + 49;
// Arrivals and departures use the same taxiway. Stagger them by half a full circuit.
export const FLIGHT_OFFSETS = [0, AIRPORT_CYCLE / 2];

function slope(a, b, c, i) {
  if (!a || !c) return 0;
  const left = (b[i] - a[i]) / (b[0] - a[0]), right = (c[i] - b[i]) / (c[0] - b[0]);
  return left * right > 0 ? 2 * left * right / (left + right) : 0;
}
function flightPoint(route, time) {
  const i = route.findIndex(p => p[0] > time);
  if (i < 1) return route[i < 0 ? route.length - 1 : 0].slice(1);
  const a = route[i - 1], b = route[i], d = b[0] - a[0], q = (time - a[0]) / d, q2 = q * q, q3 = q2 * q;
  return [1, 2, 3].map(k =>
    a[k] * (2 * q3 - 3 * q2 + 1) + b[k] * (-2 * q3 + 3 * q2) +
      d * ((q3 - 2 * q2 + q) * slope(route[i - 2], a, b, k) + (q3 - q2) * slope(a, b, route[i + 1], k))
  );
}
export const flightPhase = time => time < BOARDING_END ? 'boarding' : time < 55 ? 'taxi-out'
  : time < 73 ? 'takeoff' : time < 164 ? 'cruise' : time < TAXI_IN_START ? 'landing' : 'taxi-in';

export function flightPose(index, time) {
  const route = routes[index];
  const [u, s, y] = flightPoint(route, time), [x, z] = airfieldPoint(u, s);
  const [u0, s0, y0] = flightPoint(route, time - .13), [u1, s1, y1] = flightPoint(route, time + .13);
  const [a, b] = airfieldPoint(u0, s0), [c, d] = airfieldPoint(u1, s1);
  const speed = Math.hypot(d - b, c - a) / .26, climb = (y1 - y0) / .26, grounded = y <= APRON_Y + .006;
  return {
    x, z, y, v: speed, grounded, climb,
    yaw: speed > .05 ? Math.atan2(c - a, d - b) : STAND_YAW,
    pitch: grounded ? 0 : -Math.atan2(climb, Math.max(12, speed)),
    roll: 0
  };
}
const phaseLabel = { boarding: 'Đang lên máy bay', 'taxi-out': 'Đang lăn ra đường băng', takeoff: 'Đang cất cánh', cruise: 'Đang bay qua Cần Thơ', landing: 'Đang tiếp cận và hạ cánh', 'taxi-in': 'Đang lăn về nhà ga' };
const closeTo = (h, p) => gateDistance(h, p) < 2.65;
const seconds = t => {
  const n = Math.max(0, Math.ceil(t));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
};

export class AirportService {
  constructor(G) {
    this.G = G;
    this.time = 0;
    this.flights = FLIGHT_OFFSETS.map((offset, index) => ({ index, offset, cycle: -1, time: offset, plane: null }));
    this.traffic = new AirportTraffic(G);
    this.onlinePass = { money: 1500000 };
    this.passenger = null;
    this.privatePlane = null;
    this.panel = document.querySelector('#p-airport');
    this.panel.querySelector('[data-buy-flight]').onclick = () => this.buy();
    this.panel.querySelector('[data-close-flight]').onclick = () => G.ui.panel(null);
    this.board = this.panel.querySelector('[data-flight-board]');
  }
  get wallet() { return this.G.online.active ? this.onlinePass : this.G.quest.s; }
  get ticket() { return this.wallet.airportPass; }
  near(h = this.G.hero) {
    return Math.hypot(h.x - TERMINAL_CENTER[0], h.z - TERMINAL_CENTER[1]) < 160;
  }
  options(h = this.G.hero) {
    const G = this.G;
    if (G.mall.on || G.P.mode !== 'walk' || h.st !== 'foot' || h.air || !this.near(h) || Math.abs(h.y - DEPARTURES_Y) > .7) return null;
    if (TICKET_COUNTERS.some(p => closeTo(h, p))) return { kind: 'desk', label: this.ticket ? 'Xem vé và lịch bay' : 'Mua vé máy bay' };
    if (closeTo(h, CHECKPOINT)) return { kind: 'security', label: 'Qua cổng an ninh' };
    if (closeTo(h, SECURE_EXIT)) return { kind: 'exit', label: 'Ra lại sảnh đi' };
    const gate = AIRPORT_GATES.findIndex(g => closeTo(h, g.point));
    if (gate >= 0) return { kind: 'gate', gate, label: 'Lên máy bay' };
    return null;
  }
  moveTo(point, y = DEPARTURES_Y, direction = -1) {
    const [x, z] = terminalPoint(...point);
    const [tx, tz] = terminalPoint(point[0], point[1] + direction);
    this.G.P.put(x, z, Math.atan2(tx - x, tz - z), -.03, y);
  }
  interact() {
    const option = this.options(), G = this.G;
    if (!option) return false;
    if (option.kind === 'desk') {
      this.updateBoard();
      G.ui.panel('airport');
    } else if (option.kind === 'security') {
      if (!this.ticket) G.ui.toast('Mua vé tại quầy trước khi qua cổng an ninh.');
      else if (!this.screening) {
        this.screening = { until: performance.now() + 2250, wallet: this.wallet };
        G.ui.toast('Đang kiểm tra vé. Xin chờ tại cổng an ninh.');
      }
    } else if (option.kind === 'exit') {
      this.moveTo(PUBLIC_EXIT);
    } else this.boardFlight(option.gate);
    return true;
  }
  checkSecurity(now = performance.now()) {
    const scan = this.screening, G = this.G;
    if (!scan) return;
    const h = G.hero;
    // Walking into the scanner during the check is allowed.
    if (G.mall.on || G.P.mode !== 'walk' || h.st !== 'foot' || Math.abs(h.y - DEPARTURES_Y) > .7 ||
        gateDistance(h, CHECKPOINT) > 3.9 || scan.wallet !== this.wallet || !this.ticket) {
      this.screening = null;
      return;
    }
    if (now < scan.until) return;
    this.screening = null;
    scan.wallet.airportPass = 'checked';
    this.moveTo(CHECKED_ENTRY, DEPARTURES_Y, 1);
    G.quest.save();
    G.ui.toast('Đã kiểm tra vé. Đi đến cửa 4 hoặc 5 khi bảng báo lên máy bay.');
  }

  buy() {
    const G = this.G, wallet = this.wallet;
    if (this.options()?.kind !== 'desk' || wallet.airportPass) return;
    if (wallet.money < FARE) {
      G.ui.toast('Bạn chưa đủ tiền mua vé.');
      return;
    }
    wallet.money -= FARE;
    wallet.airportPass = 'paid';
    G.quest.save();
    if (!G.online.active) G.quest.bars(1);
    G.snd?.('money');
    G.ui.panel(null);
    G.ui.toast('Đã mua vé. Đi theo biển An ninh để vào khu chờ.');
  }
  updateBoard() {
    for (const [i, el] of [...this.board.children].entries()) {
      const flight = this.flights[i], open = this.canBoard(flight);
      const wait = flight.plane ? (flight.time < BOARDING_END ? 0 : AIRPORT_CYCLE - flight.time) : AIRPORT_CYCLE - flight.time;
      const t = open ? `Đang lên máy bay · Còn ${seconds(BOARDING_END - flight.time)}` : `Chuyến kế tiếp sau ${seconds(wait)}`;
      if (el.lastElementChild.textContent !== t) el.lastElementChild.textContent = t;
    }
    const buy = this.panel.querySelector('[data-buy-flight]');
    const label = this.ticket ? 'Đã có vé' : `Mua vé · ${vnd(FARE)}`;
    buy.disabled = !!this.ticket || this.wallet.money < FARE;
    if (buy.textContent !== label) buy.textContent = label;
  }
  canBoard(flight) { return !!flight.plane && flight.time < BOARDING_END; }
  boardFlight(index) {
    const G = this.G, flight = this.flights[index];
    if (this.options()?.gate !== index) return;
    if (this.ticket !== 'checked') return G.ui.toast('Bạn cần vé và phải qua cổng an ninh trước khi lên máy bay.');
    if (!this.canBoard(flight)) return G.ui.toast('Cửa chưa mở. Hãy đợi chuyến kế tiếp trong phòng chờ.');
    this.passenger = { flight, wallet: this.wallet };
    flight.plane.attach(G.hero, 'passenger');
    G.ui.toast(G.touchy ? 'Bạn đang ngồi ghế cửa sổ. Chạm Nhận quyền lái để tự lái.' :
      'Bạn đang ngồi ghế cửa sổ. Bấm F nếu muốn nhận quyền lái.');
  }
  takeControl() {
    const G = this.G, p = this.passenger;
    if (G.hero.st !== 'passenger' || p?.flight.plane !== G.hero.plane) return false;
    this.privatePlane = p.flight.plane;
    this.privatePlane.pilotOwned = true;
    p.flight.plane = null;
    this.finishTicket(p.wallet);
    this.passenger = null;
    this.privatePlane.board(G.hero);
    return true;
  }
  finishTicket(wallet) {
    delete wallet.airportPass;
    this.G.quest.save();
  }
  landPassenger() {
    const p = this.passenger;
    if (!p || this.G.hero.st !== 'passenger') return;
    // Detach before placing the hero so the scheduled airframe stays at its gate.
    this.G.hero.plane = null;
    this.passenger = null;
    this.moveTo(ARRIVALS_EXIT, ARRIVALS_Y);
    this.finishTicket(p.wallet);
    this.G.ui.toast('Đã đến Cần Thơ. Mời bạn ra sảnh đến.');
  }
  otherAircraft() {
    const { online, planes } = this.G;
    const others = planes.filter(plane => !online.occupied(plane));
    if (this.privatePlane && !this.privatePlane.retired) others.push(this.privatePlane);
    if (online.active)
      for (const player of online.players.values()) if (player.plane) others.push(player.plane);
    return others;
  }
  aircraftBlocked(moving, pose) {
    return this.otherAircraft().some(plane => plane !== moving && aircraftOverlap(pose, plane)) ||
      this.flights.some(({ plane }) => plane && plane !== moving && aircraftOverlap(pose, plane));
  }
  stepFlights(dt) {
    const next = this.time + dt, others = this.otherAircraft();
    const updates = this.flights.map(f => {
      const clock = next + f.offset, cycle = Math.floor(clock / AIRPORT_CYCLE), time = clock % AIRPORT_CYCLE;
      const pose = f.plane || f.cycle !== cycle ? flightPose(f.index, time) : null;
      if (pose) pose.model = AIRCRAFT_MODELS[f.index];
      return { f, cycle, time, pose };
    });
    if (updates.some(({ pose }) => pose && others.some(plane => aircraftOverlap(pose, plane)))) {
      for (const { plane } of this.flights) if (plane) plane.v = plane.climb = 0;
      return;
    }
    this.time = next;
    for (const { f, cycle, time, pose } of updates) {
      if (f.cycle !== cycle) {
        if (this.passenger?.flight === f) this.landPassenger();
        f.cycle = cycle;
        f.plane = new Airplane(f.index);
        f.plane.service = true;
      }
      f.time = time;
      if (f.plane) Object.assign(f.plane, pose);
    }
  }
  step(dt) {
    const G = this.G;
    if (G.intro) return;
    this.checkSecurity();
    this.stepFlights(dt);
    if (G.hero.st !== 'passenger') this.passenger = null;
    if (this.privatePlane?.retired) this.privatePlane = null;
    if (G.ui.open === 'airport') this.updateBoard();
    const c = G.V.pos;
    if (Math.hypot(c[0] - TERMINAL_CENTER[0], c[2] - TERMINAL_CENTER[1]) < 850)
      this.traffic.step(dt, G.clock, this.flights.map(f => this.canBoard(f)));
  }
  status() {
    if (this.passenger && this.G.hero.st === 'passenger') {
      const { time } = this.passenger.flight;
      const control = this.G.touchy ? 'Chạm Nhận quyền lái' : 'F · Nhận quyền lái';
      return phaseLabel[flightPhase(time)] + ' · ' + control;
    }
    if (this.screening) return 'Đang kiểm tra vé tại cổng an ninh…';
    const a = this.options();
    if (a) {
      const key = this.G.touchy ? '' : 'E · ';
      if (a.kind !== 'gate') return key + a.label;
      const f = this.flights[a.gate], gate = AIRPORT_GATES[a.gate].number;
      return this.canBoard(f) ? key + 'Lên máy bay · Cửa ' + gate :
        `Cửa ${gate} · Chuyến kế tiếp sau ${seconds(AIRPORT_CYCLE - f.time)}`;
    }
    const h = this.G.hero;
    if (h.st === 'foot' && this.G.P.mode === 'walk' && this.near(h)) {
      if (this.ticket === 'paid') return 'Đã có vé · Đi theo biển An ninh';
      if (this.ticket === 'checked') {
        const f = this.flights.find(f => this.canBoard(f));
        return f ? `Mời lên máy bay · Cửa ${AIRPORT_GATES[f.index].number}` : 'Phòng chờ · Đợi cửa 4 hoặc 5 mở';
      }
      if (h.y < 1.0) return 'Đi thang cuốn lên tầng 2 · Mua vé tại quầy 15';
    }
    return '';
  }
  blocks(x, z, r, y) {
    return this.flights.some(f => f.plane?.blocks(x, z, r, y)) || !!this.privatePlane?.blocks(x, z, r, y);
  }
  draw(A, dt, env) {
    const h = this.G.hero;
    for (const { plane } of this.flights) if (plane && plane !== h.plane) plane.draw(A);
    if (h.st === 'passenger') h.plane.draw(A, true);
    if (this.privatePlane) this.privatePlane.draw(A);
    this.traffic.draw(A, dt, env);
  }
}
