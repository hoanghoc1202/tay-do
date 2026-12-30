// How a car or a motorbike answers the wheel, the gas and the brakes: tyres that grip and let go, weight that shifts, gears, drifts.
const { sin, cos, abs, min, max, hypot, atan2, atan, exp, sign, tan, sqrt, PI } = Math,
  cl = (v, a, b) => v < a ? a : v > b ? b : v,
  ss = (a, b, v) => {
    const t = cl((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
const tyre = (a, B, C) => sin(C * atan(B * a));
// gears by share of top speed: r.gear 0.., r.rpm 0..1
const G6 = [0, .15, .29, .45, .63, .82, 9], G4 = [0, .24, .48, .74, 9];
export function gears(r, K, dt, v) {
  const T = K.type === 'bike' && !K.big ? G4 : G6, u = abs(v) / K.vmax;
  let g = r.gear || 0;
  while (u > T[g + 1] * 1.02) g++;
  while (g && u < T[g] * .90) g--;
  if (g !== r.gear) {
    if (g > (r.gear || 0)) r.cut = K.big ? .10 : .15;
    r.gear = g;
  }
  r.cut = max(0, (r.cut || 0) - dt);
  const hi = g === T.length - 2 ? 1.12 : T[g + 1];
  r.rpm = cl(.24 + .76 * (g ? (u - T[g] * .62) / (hi - T[g] * .62) : u / hi), .18, 1.05);
  return r.cut ? .35 : 1;
}
// c: gas, turn, hb.  Gives speed forward, speed to the left and the turn made in this step
export function carStep(r, K, dt, c, vf, vl, top, acc, brk) {
  const L = K.wb,
    b = L * .52,
    a = L - b,
    wet = c.wet || 0,
    mu = (K.grip || 10.2) * 1.3 * (1 - .16 * wet) * (c.rough ? .74 : 1) * (1 + .07 * (r.mod?.brk || 0)),
    hb = !!c.hb,
    gas = c.gas,
    n = max(1, Math.ceil(dt / .004)),
    h = dt / n;
  let yr = r.yr, turned = 0, sl = 0;
  const v0 = hypot(vf, vl), k6 = gears(r, K, dt, vf);
  const lim = min(.60, atan(L * mu / max(1, v0 * v0)) + (hb ? .24 : .115)), want = c.turn * lim;
  r.sw = (r.sw || 0) + (want - (r.sw || 0)) * (1 - exp(-dt * 20));
  for (let i = 0; i < n; i++) {
    const sp = abs(vf), be = sp > 1.5 ? atan2(vl, sp) : 0, slide = ss(.07, .24, abs(be));
    let ax = 0;
    r.brake = 0;
    if (gas > 0 && vf > -.4) ax = acc * k6 * gas * max(0, 1 - (max(0, vf) / top) ** 1.8);
    else if (gas > 0) ax = brk;
    else if (gas < 0 && vf > .4) {
      ax = brk * gas;
      r.brake = 1;
    } else if (gas < 0) ax = vf > -9 ? 4.2 * gas : 0;
    else ax = -sign(vf) * min(sp / h, .8 + sp * .045 + sp * sp * .0016);
    if (c.rough) ax -= sign(vf) * min(sp / h, .5 + sp * .13);
    if (hb) {
      ax -= sign(vf) * min(sp / h, gas > 0 ? 2.2 : 6.6);
      if (gas > 0) ax -= max(0, acc * gas * .35 * (sp > 3 ? 1 : 0));
      r.brake = 1;
    }
    // wheels turn into the slide by themselves, like a good driver would
    const de = cl(r.sw + (vf > 2 ? be * slide * .86 : 0), -.75, .75);
    r.steer = de;
    const tf = cl((ax / 9.8) * .20, -.16, .13),
      nf = b / L - tf,
      nr = a / L + tf,
      drive = K.big && gas > 0 ? min(.86, acc * k6 * gas / (mu * 1.35)) : 0;
    let gr = nr * (hb ? .40 : (1.10 + (gas <= 0 ? .06 : 0)) * sqrt(1 - drive * drive * .55));
    if (gas > 0 && !hb && c.turn * be < 0) gr *= 1 - .40 * ss(.14, .34, abs(be)) * abs(c.turn) * gas;
    const q = max(sp, 2.5),
      af = atan2(vl + a * yr, q) - de * sign(vf || 1),
      ar = atan2(vl - b * yr, q),
      Ff = -mu * nf * tyre(af, 11, 1.42),
      Fr = -mu * gr * tyre(ar, 13, 1.30);
    let ay = Ff * cos(de) + Fr, dy = (a * Ff * cos(de) - b * Fr) / (a * b * .78);
    // steady hands: too much spin is caught, a long slide is held at a good angle
    const most = mu / max(sp, 3) * (hb ? 1.9 : 1.25 + slide * .9);
    if (abs(yr) > most) dy -= (yr - sign(yr) * most) * 9;
    if (vf > 3) {
      const into = gas > 0 && c.turn * be < 0 && sp > 6.5;
      r.dft = into && (r.dft || abs(be) > .24) ? 1 : 0;
      if (r.dft && !hb) {
        const e = abs(be) - (.20 + .32 * abs(c.turn));
        dy += sign(be) * e * 34 - (yr - ay / sp) * 6.5;
      }
      const x = abs(be) - (hb ? .66 : .62);
      if (x > 0) dy += sign(be) * x * 26 - yr * 3 * min(1, x * 4);
      if (!hb && !slide) dy -= yr * .35;
    }
    let ex = ax;
    if (slide > .15 && gas > 0) ex += (1.5 + acc * .38) * slide * gas;
    ex -= abs(Ff * sin(de)) * .45;
    const nv = vf + (ex + yr * vl) * h;
    if (gas <= 0 && vf * nv < 0 && !(gas < 0 && abs(vf) <= .4)) vf = 0; else vf = nv;
    vl += (ay - yr * vf) * h;
    yr += dy * h;
    // creeping: the wheels simply roll where they point
    const w = 1 - ss(2.2, 6, sp), y1 = vf * tan(de) / L;
    if (w > 0) {
      const m = 1 - exp(-h * 22 * w);
      yr += (y1 - yr) * m;
      vl += (y1 * b * .5 - vl) * m * (hb ? .35 : 1);
    }
    turned += yr * h;
    sl = max(sl, slide);
  }
  r.yr = yr;
  r.sliding = sl;
  return [vf, vl, turned];
}
export function bikeStep(r, K, dt, c, vf, vl, top, acc, brk) {
  const mu = (K.grip || 9.4) * 1.18 * (1 - .18 * (c.wet || 0)) * (c.rough ? .78 : 1) * (1 + .07 * (r.mod?.brk || 0)),
    gas = c.gas,
    sp = abs(vf),
    hb = !!c.hb,
    k6 = gears(r, K, dt, vf);
  r.brake = 0;
  if (gas > 0 && vf > -.3) vf += acc * k6 * gas * max(0, 1 - (max(0, vf) / top) ** 1.8) * dt;
  else if (gas > 0) vf = min(0, vf + brk * dt);
  else if (gas < 0 && vf > .35) {
    vf = max(0, vf + brk * gas * dt);
    r.brake = 1;
  } else if (gas < 0) vf = max(-1.8, vf - 2.2 * dt);
  else vf -= sign(vf) * min(sp, (.7 + sp * .05 + sp * sp * .002) * dt);
  if (c.rough) vf -= sign(vf) * min(abs(vf), (.4 + sp * .14) * dt);
  if (hb) {
    vf -= sign(vf) * min(abs(vf), 6.6 * dt);
    r.brake = 1;
  }
  // leaning is what turns a motorbike: the lean swings over quickly and settles without wobble
  const w = K.big ? 8.2 : 9.6,
    n = max(1, Math.ceil(dt / .008)),
    h = dt / n,
    want = c.turn * mu * (hb ? 1.12 : 1) * ss(1.2, 7, sp);
  r.la = r.la || 0;
  r.lv = r.lv || 0;
  for (let i = 0; i < n; i++) {
    r.lv += ((want - r.la) * w * w - 1.75 * w * r.lv) * h;
    r.la += r.lv * h;
  }
  const s = ss(2.5, 7.5, sp), y0 = vf * tan(c.turn * .60) / K.wb, y1 = r.la / max(sp, 2.5) * sign(vf || 1);
  let yr = cl(y0, -mu / max(sp, 1.6), mu / max(sp, 1.6)) * (1 - s) + y1 * s;
  r.yr += (yr - r.yr) * (1 - exp(-dt * (12 + 14 * s)));
  const st = sp > 1 ? cl(atan(r.yr * K.wb / max(sp, 1)), -.6, .6) : c.turn * .5;
  r.steer += (st - r.steer) * (1 - exp(-dt * 14));
  const slip = hb && sp > 4 ? 2.4 : 14;
  r.gr = slip < r.gr ? slip : r.gr + (slip - r.gr) * (1 - exp(-dt * 5));
  vl *= exp(-dt * r.gr);
  return [vf, vl, r.yr * dt];
}
