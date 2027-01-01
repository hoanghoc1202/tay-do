import { terminalPoint } from './airfield.js';

export const ARRIVALS_Y = .12;
export const DEPARTURES_Y = ARRIVALS_Y + 5.5;
export const TICKET_DESK = [19.52, 2.65];
export const TICKET_COUNTERS = [TICKET_DESK, [-29, -22.25], [22, -22.25]];
export const CHECKPOINT = [63.8, -1];
export const CHECKED_ENTRY = [63.8, 12];
export const SECURE_EXIT = [70, 12];
export const PUBLIC_EXIT = [70, 5.2];
export const AIRPORT_GATES = [{ number: 4, point: [-91, 16.25] }, { number: 5, point: [58, 31.95] }];
export const ARRIVALS_EXIT = [29, -34.8];

export function gateDistance(h, point) {
  const [x, z] = terminalPoint(...point);
  return Math.hypot(h.x - x, h.z - z);
}
