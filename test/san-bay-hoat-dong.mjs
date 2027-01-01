import assert from 'node:assert/strict';
import test from 'node:test';
import { Airplane } from '../src/airplane.js';
import { AIRPORT_CYCLE, AirportService, BOARDING_END, FARE, flightPhase, flightPose } from '../src/airportservice.js';
import { AIRPORT_GATES, ARRIVALS_EXIT, ARRIVALS_Y, CHECKPOINT, DEPARTURES_Y, TICKET_DESK, TICKET_COUNTERS } from '../src/airportgate.js';
import { airfieldLocal, airportPavementFloor, terminalPoint } from '../src/airfield.js';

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
  service.checkSecurity(service.screening.until);
  assert.equal(service.ticket, 'checked');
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
