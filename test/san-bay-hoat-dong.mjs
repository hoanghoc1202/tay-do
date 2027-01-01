import assert from 'node:assert/strict';
import test from 'node:test';
import { Airplane, aircraftOverlap } from '../src/airplane.js';
import { AIRPORT_CYCLE, AirportService, BOARDING_END, FARE, FLIGHT_OFFSETS, flightPhase, flightPose } from '../src/airportservice.js';
import { AIRPORT_GATES, ARRIVALS_EXIT, ARRIVALS_Y, CHECKED_ENTRY, CHECKPOINT, DEPARTURES_Y, SECURITY_PASSAGE, TICKET_DESK, TICKET_COUNTERS, TICKET_STAFF } from '../src/airportgate.js';
import { airfieldLocal, airportPavementFloor, terminalPoint } from '../src/airfield.js';
import { terminalBlocked, terminalFloor } from '../src/airportterminal.js';

test('Hai chuyến nối lên máy bay, đường lăn, cất cánh, hạ cánh và về cửa', () => {
  for (let index = 0; index < AIRPORT_GATES.length; index++) {
    const start = flightPose(index, 0), end = flightPose(index, AIRPORT_CYCLE);
    assert.equal(flightPhase(3), 'boarding');
    assert.equal(flightPhase(BOARDING_END + 2), 'taxi-out');
    assert(start.grounded && start.v === 0);
    assert(flightPose(index, 108).y > 200);
    const touchdown = flightPose(index, 179);
    assert(touchdown.grounded && touchdown.v > 40);
    const [across, along] = airfieldLocal(touchdown.x, touchdown.z);
    assert(Math.abs(across) < 1 && along > 0 && along < 3000);
    assert.equal(end.x, start.x);
    assert.equal(end.z, start.z);
    for (let t = 0; t < AIRPORT_CYCLE; t += .25) {
      const p = flightPose(index, t);
      if (p.grounded) assert(airportPavementFloor(p.x, p.z) != null, `Chuyến ${index} giây ${t} đi ra khỏi mặt đường`);
    }
  }
});

test('Lịch bay chạy hết cả vòng, giữ khoảng cách trên sân đỗ và đường lăn', () => {
  const G = { planes: [0, 1, 2].map(i => new Airplane(i)), online: { occupied: () => false } };
  const service = Object.assign(Object.create(AirportService.prototype), {
    G, time: 0, flights: FLIGHT_OFFSETS.map((offset, index) => ({ offset, index, cycle: -1 }))
  });
  // Exercise the actual scheduler with the three flyable planes parked at their stands.
  for (let i = 0; i < AIRPORT_CYCLE * 2 * 20; i++) {
    const time = service.time;
    service.stepFlights(.05);
    assert(service.time > time, `Lịch bay bị kẹt ở giây ${time}`);
    assert(!aircraftOverlap(service.flights[0].plane, service.flights[1].plane), `Máy bay chạm nhau ở giây ${time}`);
  }
  const f = service.flights[0];
  const pose = flightPose(0, f.time);
  service.privatePlane = Object.assign(new Airplane(0), pose);
  assert(service.aircraftBlocked(f.plane, f.plane));
  assert(!service.aircraftBlocked(f.plane, { ...f.plane, y: f.plane.y + 30 }));
  const time = service.time;
  service.stepFlights(.05);
  assert.equal(service.time, time);
  service.privatePlane.retired = true;
  service.stepFlights(.05);
  assert(service.time > time);
});

test('Từ các quầy vé đi qua lối mở và máy soi đến cửa 4 hoặc 5', () => {
  const corridors = [
    [TICKET_DESK, [42, -11.2], SECURITY_PASSAGE, [CHECKPOINT[0], -11.2], CHECKPOINT, CHECKED_ENTRY, [64, 2], [64, 24]],
    ...TICKET_COUNTERS.slice(1).map(point => [point, [42, -22.25], [42, -11.2]]),
    [[64, 24], [58, 24], AIRPORT_GATES[1].point],
    [[64, 24], [-81, 24], [-82, 16.25], AIRPORT_GATES[0].point]
  ];
  for (const points of corridors)
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points.slice(i - 1, i + 1);
      const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 8);
      for (let j = 0; j <= steps; j++) {
        const position = terminalPoint(...a.map((n, k) => n + (b[k] - n) * j / steps));
        assert.equal(terminalFloor(...position, DEPARTURES_Y), DEPARTURES_Y);
        assert(!terminalBlocked(...position, .3, DEPARTURES_Y), `Lối đi bị chặn giữa ${a} và ${b} ở bước ${j}`);
      }
    }
  assert(terminalBlocked(...terminalPoint(48, -15.5), .3, DEPARTURES_Y));
  assert(terminalBlocked(...terminalPoint(CHECKPOINT[0] + .48, -4.7), .1, DEPARTURES_Y));
  for (const [i, point] of TICKET_STAFF.entries()) {
    assert(!terminalBlocked(...terminalPoint(...point), .3, DEPARTURES_Y));
    assert(point[1] > TICKET_COUNTERS[i][1]);
  }
});

function airport() {
  const messages = [], hero = { st: 'foot', b: {}, y: DEPARTURES_Y };
  const G = {
    hero, mall: { on: false }, online: { active: false }, loose: { drop() {} },
    quest: { s: { money: 2 * FARE }, save() {}, bars() {} },
    ui: { toast: s => messages.push(s), panel() {} },
    P: { mode: 'walk', put(x, z, _, __, y) { Object.assign(hero, { x, z, y, st: 'foot' }); } }
  };
  hero.G = G;
  const service = Object.assign(Object.create(AirportService.prototype), {
    G, time: 0, flights: [{ index: 0, plane: new Airplane(0), time: BOARDING_END + 1 }]
  });
  service.flights[0].plane.service = true;
  const at = place => service.moveTo(place);
  return { service, G, at, messages };
}

test('Thu tiền một lần, kiểm tra an ninh và cho lên chuyến đang mở cửa', () => {
  const { service, G, at, messages } = airport();
  at(CHECKPOINT); service.interact();
  assert.match(messages.at(-1), /Mua vé/);
  for (const point of TICKET_COUNTERS) {
    at(point);
    assert.equal(service.options()?.kind, 'desk');
  }
  at(TICKET_DESK); service.buy(); service.buy();
  assert.equal(G.quest.s.money, FARE);
  assert.equal(service.ticket, 'paid');
  at(AIRPORT_GATES[0].point); service.interact();
  assert.equal(G.hero.st, 'foot');
  at(CHECKPOINT); service.interact();
  assert.match(messages.at(-1), /Đang kiểm tra vé/);
  assert.equal(service.ticket, 'paid');
  at([CHECKPOINT[0], -3.3]);
  service.checkSecurity(service.screening.until);
  assert.equal(service.ticket, 'checked');
  assert.deepEqual([G.hero.x, G.hero.z], terminalPoint(...CHECKED_ENTRY));
  at(AIRPORT_GATES[0].point); service.interact();
  assert.match(messages.at(-1), /Cửa chưa mở/);
  service.flights[0].time = 6;
  service.interact();
  assert.equal(G.hero.st, 'passenger');
  service.landPassenger();
  assert.equal(G.hero.st, 'foot');
  assert.equal(G.hero.y, ARRIVALS_Y);
  assert.equal(service.ticket, undefined);
  assert.deepEqual([G.hero.x, G.hero.z], terminalPoint(...ARRIVALS_EXIT));
});

test('Nhận quyền lái giữ nguyên chiếc máy bay và kết thúc vé', () => {
  const { service, G, at } = airport();
  G.quest.s.airportPass = 'checked';
  const flight = service.flights[0];
  flight.time = 5;
  at(AIRPORT_GATES[0].point); service.interact();
  const plane = G.hero.plane;
  assert(service.takeControl());
  assert.equal(G.hero.st, 'pilot');
  assert.equal(G.hero.plane, plane);
  assert.equal(service.privatePlane, plane);
  assert.equal(flight.plane, null);
  assert.equal(service.ticket, undefined);
  assert.equal(service.takeControl(), false);
});
