// Poses for the studio preview. Angles in radians per bone (x, y, z).
import { B, NB, REST, reach, redo, world } from '../src/rig.js';
const S = (o, p = [0, 0, 0]) => { const a = new Float32Array(NB * 3); for (const [k, v] of Object.entries(o)) a.set(v, B[k] * 3); return [a, p]; };
export function get(n) {
  if (n === 'rest') return S({ ARL: [0, 0, REST], ARR: [0, 0, -REST] });
  if (n === 'stand') return S({ PEL: [0, .06, .035], SPI: [.02, -.03, -.03], CHE: [-.03, -.05, -.03], NEK: [.05, .05, 0], HED: [-.03, .1, .02], CLL: [0, 0, -.04], CLR: [0, 0, .05], ARL: [.03, .1, .16], FOL: [-.28, 0, 0], HAL: [-.05, -.1, -.04], FIL: [.25, 0, 0], ARR: [.05, -.1, -.13], FOR: [-.22, 0, 0], HAR: [-.05, .1, .04], FIR: [.3, 0, 0], THL: [-.1, .14, .035], SHL: [.16, 0, 0], FTL: [-.05, 0, -.03], THR: [.015, -.12, -.075], SHR: [.02, 0, 0], FTR: [-.03, 0, .04] }, [0, -.006, 0]);
  if (n === 'walk') return S({ PEL: [.03, .1, 0], CHE: [.02, -.18, 0], NEK: [0, .08, 0], ARL: [.42, 0, .13], FOL: [-.25, 0, 0], ARR: [-.38, 0, -.13], FOR: [-.42, 0, 0], THL: [-.45, 0, 0], SHL: [.12, 0, 0], FTL: [.1, 0, 0], THR: [.38, 0, 0], SHR: [.35, 0, 0], FTR: [.15, 0, 0], TOR: [-.4, 0, 0] }, [0, -.035, 0]);
  if (n === 'run') return S({ PEL: [.12, .14, 0], CHE: [.1, -.28, 0], NEK: [-.12, .1, 0], ARL: [.75, 0, .2], FOL: [-1.55, 0, 0], ARR: [-.7, 0, -.2], FOR: [-1.6, 0, 0], FIL: [.9, 0, 0], FIR: [.9, 0, 0], THL: [-1.0, 0, 0], SHL: [1.2, 0, 0], THR: [.45, 0, 0], SHR: [.55, 0, 0], FTR: [.4, 0, 0], TOR: [-.3, 0, 0] }, [0, .02, 0]);
  if (n === 'ride') return S({ PEL: [.12, 0, 0], SPI: [.12, 0, 0], CHE: [.12, 0, 0], NEK: [-.15, 0, 0], ARL: [-.75, 0, .22], FOL: [-.75, 0, 0], ARR: [-.75, 0, -.22], FOR: [-.75, 0, 0], THL: [-1.35, 0, .2], SHL: [1.45, 0, 0], THR: [-1.35, 0, -.2], SHR: [1.45, 0, 0], FIL: [1.1, 0, 0], FIR: [1.1, 0, 0] }, [0, -.05, 0]);
  if (n === 'down') return S({ ARL: [0, 0, .1], ARR: [0, 0, -.1] });
  if (n === 'up') return S({ ARL: [-2.6, 0, .1], ARR: [-1.5, 0, -.1] });
  return S({});
}
export function fix() { }
