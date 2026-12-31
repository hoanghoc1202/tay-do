// Duration, impact time, reach and power shared by the simulation and the online room.
export const MOVES = {
  jab: { d: .34, at: .36, r: 1.0, p: .75, push: 1.4 },
  cross: { d: .38, at: .36, r: 1.05, p: 1, push: 1.9 },
  hook: { d: .44, at: .36, r: .95, p: 1.15, push: 2.2 },
  upper: { d: .58, at: .40, r: .95, p: 1.8, push: 2.6, end: 1, down: 1 },
  kick: { d: .56, at: .42, r: 1.2, p: 1.2, push: 4.2, gut: 1 },
  round: { d: .62, at: .44, r: 1.2, p: 1.6, push: 3.4 },
  spin: { d: .82, at: .52, r: 1.3, p: 2.3, push: 4.5, end: 1, down: 1 },
  fly: { d: .62, at: .3, r: 1.35, p: 2.1, push: 5, end: 1, down: 1 },
  ram: { d: .55, at: .28, r: 1.15, p: 1.5, push: 4.5, end: 1, down: 1 },
  sweep: { d: .6, at: .42, r: 1.2, p: .8, push: 1.2, end: 1, down: 1 }
};

export const strikeRadius = name => name === 'spin' || name === 'sweep' ? 1.25 : MOVES[name].r * .82;
