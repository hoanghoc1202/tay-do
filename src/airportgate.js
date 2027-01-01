import { terminalPoint } from './airfield.js';

export const DEPARTURES_Y = 5.6;
export const TICKET_DESK = [30, 33];
export const CHECKPOINT = [16, 24.8];
export const CHECKED_ENTRY = [16, 19.8];
export const SECURE_EXIT = [26, 19.7];
export const PUBLIC_EXIT = [26, 24.8];
export const AIRPORT_GATES = [{ number: 4, point: [35, 3.4] }, { number: 5, point: [67, 3.4] }];
export const ARRIVALS_EXIT = [8, 20];
export const SECURE_WALLS = [
  [10, 73, 22, 22.24], [9.85, 10.1, .24, 22], [72.9, 73.15, .24, 22]
];

export function gateDistance(h, point) {
  const [x, z] = terminalPoint(...point);
  return Math.hypot(h.x - x, h.z - z);
}
