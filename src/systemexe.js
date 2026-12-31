// Nam A Bank, floor 9. Plan coordinates use the approved cutaway as viewed from the lift hall.
import { MB, Frame, F, G } from './mesh.js';
import { L } from './layers.js';
import { MK } from './mallkit.js';

const WHITE = [248, 245, 238], CREAM = [234, 233, 221], INK = [44, 48, 50];
const OAK = [211, 178, 140], BRASS = [158, 126, 79], STEEL = [188, 198, 198];
const RED = [174, 23, 45], GREY = [90, 98, 101], BLUE = [43, 72, 110], GLAZE = [157, 193, 190];
const H = 3.06, DOOR = 2.28, HALF = Math.PI / 2;

// Spread the cutaway along the inside of the tower while keeping its room adjacencies.
const v = z => 1.34 * z - 15.5;
const mid = (a, b) => (a + b) / 2;
const front = -1.03, logoWall = -5.50, jamb = 3.03, latch = 4.53;

export function systemExeInterior(b) {
  const { m, s } = b, P = b.H;
  const g = b.g = new MB(...s.at, 180, 2048);
  const glass = new Frame(g, ...s.at, s.fx, s.fz);
  glass.y = b.y;
  b.doors = [];
  b.height = H;
  b.arrival = [7.2, v(5.55)];
  const part = (a, c, z0, z1, y0, y1, col, layer = L.WHITE, solid = false, flags = 0) =>
    b.block(a, c, v(z0), v(z1), y0, y1, col, layer, solid, flags);
  const wall = (a, c, z, col = WHITE, layer = L.PLASTER) =>
    part(a, c, z - .065, z + .065, 0, H, col, layer, true);
  const side = (x, z0, z1, col = WHITE, layer = L.PLASTER) =>
    part(x - .075, x + .075, z0, z1, 0, H, col, layer, true);
  const floor = (a, c, z0, z1, col, layer = L.EXECARPET, y = .022) => {
    b.mat(col, layer, layer === L.MARBLE ? F.SHINY : 0);
    P.top(a, c, y, v(z0), v(z1), 0, 0, (c - a) * .55, (v(z1) - v(z0)) * .55);
  };
  const glassAt = (x, z, yaw = 0, mesh = glass) => frame(mesh, x, v(z), yaw);
  function frame(base, x, depth, yaw = 0) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    const f = new Frame(base.m, base.X(x, depth), base.Z(x, depth), base.fx * cs + base.rx * sn, base.fz * cs + base.rz * sn);
    f.y = b.y;
    return f;
  }
  function meshPair() {
    const solid = new MB(...s.at, 180, 256), transparent = new MB(...s.at, 180, 32);
    const makeFrame = q => new Frame(q, ...s.at, s.fx, s.fz);
    return [makeFrame(solid), makeFrame(transparent)];
  }
  function pane(S, T, a, c, y = DOOR, trim = INK, frost = true) {
    const sm = S.m;
    sm.mat(L.METAL, trim, F.SHINY);
    for (const x of [a, c]) S.box(x - .025, x + .025, 0, y, -.032, .032);
    for (const h of [.025, y - .025]) S.box(a, c, h - .024, h + .024, -.032, .032, 'fblrtu');
    T.m.mat(L.WHITE, GLAZE); T.front(a, c, .04, y - .04, 0);
    if (frost) {
      sm.g = G.CUT;
      sm.mat(L.EXESIGNS, WHITE);
      for (const [y0, y1] of [[.83, 1.32], [1.37, 1.39], [1.43, 1.45]]) {
        S.front(a + .027, c - .027, y0, y1, .007, .94, .018, .99, .032);
        S.back(a + .027, c - .027, y0, y1, -.007, .94, .018, .99, .032);
      }
      sm.g = G.SOLID;
    }
  }
  function glazed(a, c, z, trim = INK, frost = true) {
    const x = mid(a, c), w = (c - a) / 2;
    pane(glassAt(x, z, 0, P), glassAt(x, z), -w, w, DOOR, trim, frost);
    part(a, c, z - .045, z + .045, DOOR, H, WHITE, L.PLASTER);
    b.box.push([a, c, v(z - .035), v(z + .035), 0, DOOR]);
  }
  function panel(x, z, width, yaw, trim, solid = P, transparent = glass) {
    const S = glassAt(x, z, yaw, solid), T = glassAt(x, z, yaw, transparent);
    pane(S, T, .023, width, DOOR - .045, trim);
    S.m.mat(L.METAL, STEEL, F.SHINY);
    for (const sign of [-1, 1]) {
      const z0 = sign * .095;
      S.box(width - .17, width - .125, .82, 1.35, z0 - .018, z0 + .018);
      for (const y of [.86, 1.31]) S.box(width - .17, width - .125, y - .018, y + .018, Math.min(0, z0), Math.max(0, z0));
    }
  }
  function openLeaf(x, z, width, direction, trim) {
    panel(x, z, width, direction * HALF, trim);
    const depth = v(z) - direction * width;
    b.box.push([x - .09, x + .09, Math.min(depth, v(z)), Math.max(depth, v(z)), 0, DOOR]);
  }
  function header(a, c, z, trim, posts = true) {
    part(a, c, z - .07, z + .07, DOOR, H, WHITE, L.PLASTER);
    part(a, c, z - .035, z + .035, DOOR - .055, DOOR, trim, L.METAL);
    if (posts) for (const x of [a, c])
      part(x - .027, x + .027, z - .035, z + .035, 0, DOOR, trim, L.METAL, true);
  }
  function glassDoor(id, title, x, z, width, yaw, swing, trim) {
    const S = glassAt(x, z, yaw, P);
    const bounds = (frame, a, c, d, e) => {
      const p = s.uv(frame.X(a, d), frame.Z(a, d)), q = s.uv(frame.X(c, e), frame.Z(c, e));
      return [Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1]), 0, DOOR];
    };
    const [u, depth] = s.uv(S.X(width / 2, 0), S.Z(width / 2, 0));
    b.mat(WHITE, L.PLASTER); S.box(0, width, DOOR, H, -.085, .085, 'fblru');
    b.mat(trim, L.METAL); S.box(0, width, DOOR - .048, DOOR, -.04, .04, 'fblru');
    for (const edge of [0, width]) {
      S.box(edge - .026, edge + .026, 0, DOOR, -.044, .044);
      b.box.push(bounds(S, edge - .026, edge + .026, -.044, .044));
    }
    const states = [yaw, yaw + swing].map(angle => {
      const [solid, transparent] = meshPair();
      panel(x, z, width - .034, angle, trim, solid, transparent);
      const mesh = solid.m, paneMesh = transparent.m;
      mesh.orient(); paneMesh.orient();
      return { mesh, glass: paneMesh, box: bounds(glassAt(x, z, angle, P), 0, width - .034, -.091, .091) };
    });
    b.doors.push({ id, title, states });
    b.point(id, u, depth, 'E · Đóng cửa ' + title);
  }
  function sign(S, name, a, c, y0, y1, depth = 0) {
    const uv = name === 'logo' ? [.01, .54, .99, .99] : name === 'work' ? [.01, .01, .92, .20] :
      [(name - 1) / 5 + .005, .22, name / 5 - .005, .48];
    const mesh = S.m;
    mesh.g = G.CUT; mesh.mat(L.EXESIGNS, [255, 255, 255], F.SIGN, name === 'logo' ? 105 : 55);
    S.front(a, c, y0, y1, depth, ...uv);
    mesh.g = G.SOLID;
  }
  function light(x, z, ceiling = H, radius = .105) {
    const X = P.X(x, v(z)), Z = P.Z(x, v(z));
    b.mat(INK); m.cyl(X, b.y + ceiling - .14, Z, radius, b.y + ceiling, radius, 12, true);
    const y = ceiling - .145;
    b.mat([255, 246, 224], L.WHITE, F.SIGN, 228);
    P.under(x - radius * .65, x + radius * .65, y, v(z) - radius * .65, v(z) + radius * .65);
  }
  function furniture(x, z, yaw, a, c, z0, z1, y0, y1, col, layer = L.WHITE) {
    b.mat(col, layer);
    const S = frame(P, x, v(z), yaw);
    S.box(a, c, y0, y1, z0, z1, 'fblrtu', .75, 193, 255);
  }
  function tableRound(x, z, radius, top, col = WHITE, layer = L.MARBLE) {
    const X = P.X(x, v(z)), Z = P.Z(x, v(z));
    b.mat(BRASS, L.METAL, F.SHINY);
    m.cyl(X, b.y, Z, radius * .58, b.y + .038, radius * .58, 24, true);
    m.cyl(X, b.y + .02, Z, .033, b.y + top, .033, 8, false);
    b.mat(col, layer, F.SHINY);
    m.cyl(X, b.y + top - .055, Z, radius, b.y + top, radius - .009, 24, true);
    b.box.push([x - radius, x + radius, v(z) - radius, v(z) + radius, 0, top]);
  }

  // Slab, suspended ceiling, glazing and vertical blinds of the exterior envelope.
  floor(-15.1, 15.1, -9.5, 9.5, WHITE, L.MARBLE, 0);
  floor(-14.98, -6.17, -9.44, 7.72, [113, 120, 125]);
  floor(-6.17, 8.60, -9.44, -5.53, [113, 120, 125]);
  floor(-6.17, 2.65, -5.53, -2.07, [133, 136, 135]);
  floor(-8.10, -6.17, -9.4, 7.60, [192, 160, 126], L.EXECARPET, .035);
  floor(2.65, 8.60, logoWall, front, [131, 128, 121]);
  floor(3.16, 8.58, -4.86, -4.08, [194, 164, 130], L.EXECARPET, .035);
  b.mat(CREAM, L.EXECEIL); P.q([-15.1, H, v(-9.5)], [15.1, H, v(-9.5)], [15.1, H, v(9.5)], [-15.1, H, v(9.5)], 0, 0, 50, 42);
  wall(-15.1, 15.1, 9.46);
  side(15.02, -9.5, 9.46);
  side(8.60, -9.5, front);
  wall(8.60, 15.02, front);
  function windowWall(x, z, width, yaw) {
    const S = glassAt(x, z, yaw, P), half = width / 2;
    b.mat([165, 194, 214], L.BANKGLASS, F.SHINY);
    S.front(-half, half, .58, 2.76, 0);
    b.mat(WHITE, L.PLASTER);
    S.box(-half, half, 0, .59, -.12, .13, 'fblrtu');
    S.box(-half, half, 2.75, H, -.12, .13, 'fblrtu');
    b.mat(INK, L.METAL);
    for (let i = -half; i < half; i += width / Math.ceil(width / 1.45))
      S.box(i, i + .032, .57, 2.78, .01, .055);
    b.mat([218, 209, 180]);
    for (let i = -half + .13; i < half - .05; i += .19) {
      S.q([i, .65, .14], [i + .13, .65, .205], [i + .13, 2.71, .205], [i, 2.71, .14]);
      S.q([i + .13, .65, .204], [i, .65, .139], [i, 2.71, .139], [i + .13, 2.71, .204]);
    }
  }
  windowWall(-3.25, -9.48, 23.58, 0);
  windowWall(11.8, -9.48, 6.41, 0);
  windowWall(-15.04, mid(-9.47, 7.68), 1.34 * (7.68 + 9.47), HALF);
  side(-15.04, 7.70, 9.46);
  b.box.push([-15.24, -15.02, v(-9.5), v(7.73), 0, H], [-15.1, 15.1, v(-9.6), v(-9.44), 0, H]);
  for (const x of [-14.92, -9.06, -3.16, 3.24, 7.33, 14.93])
    part(x - .13, x + .13, -9.48, -9.08, 0, H, WHITE, L.PLASTER, true);
  for (const z of [-5.02, .31, 5.32])
    part(-15.02, -14.64, z - .13, z + .13, 0, H, WHITE, L.PLASTER, true);

  // Corridor behind meeting room 01 deliberately has a solid white wall.
  wall(-6.17, 2.65, -2.04);
  side(2.65, -5.56, front);
  for (const [a, c, number] of [[-6.17, -3.29, 3], [-3.29, -.25, 2], [-.25, 2.65, 1]]) {
    side(a, -5.5, -2.04);
    glazed(a, c - 1.06, logoWall);
    header(c - 1.06, c, logoWall, INK);
    openLeaf(c - .095, logoWall, 1.0, -1, INK);
    sign(glassAt(c - .63, -5.55, Math.PI, P), number, -.19, .19, 2.27, 2.71, .024);
    const x = mid(a, c), z = -3.49;
    if (number === 2) tableRound(x, z, .64, .75, WHITE);
    else {
      part(x - .58, x + .58, z - .57, z + .57, .70, .76, OAK, L.WOOD, true);
      for (const k of [-.45, .45]) part(x + k - .035, x + k + .035, z - .45, z + .45, 0, .72, INK);
    }
    b.chair(x, v(z + .88), Math.PI, GREY);
    b.chair(x, v(z - .87), 0, GREY);
    light(x, z);
  }
  for (const [a, c, n] of [[-15.03, -11.69, 5], [-11.69, -8.29, 4]]) {
    const x = mid(a, c);
    side(c, 7.73, 9.46);
    glazed(a, x - .61, 7.73);
    glazed(x + .61, c, 7.73);
    header(x - .61, x + .61, 7.73, INK);
    openLeaf(x - .55, 7.73, 1.12, -1, INK);
    const S = glassAt(x, 7.67, Math.PI, P);
    sign(S, n, -.22, .22, 2.34, 2.87, .024);
    part(x - .68, x + .68, 8.91, 9.30, .68, .75, OAK, L.WOOD, true);
    b.chair(x, v(8.56), 0, GREY);
    light(x, 8.6);
  }

  // Entry glass, the open/closed glazed door to the left of the logo, and the reception.
  glazed(2.65, 5.06, front, BRASS);
  glazed(6.96, 8.60, front, BRASS);
  header(5.06, 6.96, front, BRASS);
  openLeaf(5.10, front, .91, 1, BRASS);
  openLeaf(6.92, front, .91, 1, BRASS);
  floor(5.32, 6.69, -.93, -.54, RED, L.EXECARPET, .04);
  wall(2.65, jamb, logoWall);
  const wood = [163, 113, 73];
  wall(latch, 8.60, logoWall, [117, 75, 50], L.WOOD);
  for (let x = latch + .028; x < 8.57; x += .112) {
    const shade = (Math.round(x * 47) % 7 - 3) * 2;
    part(x, x + .063, -5.45, -5.37, 0, H, wood.map(c => c + shade), L.WOOD);
  }
  sign(glassAt(6.52, -5.36, 0, P), 'logo', -1.79, 1.79, 1.21, 2.24, .01);
  glassDoor('office-door', 'kính', jamb, logoWall, latch - jamb, 0, -HALF, BRASS);
  const sofa = { x: 4.11, z: -1.67 }; // Long axis follows the horizontal edge of the approved plan.
  const upholstery = [202, 180, 156], seat = [225, 205, 177];
  const back = [214, 193, 169], S = glassAt(sofa.x, sofa.z, Math.PI, P);
  b.mat(upholstery); S.box(-1.19, 1.19, .13, .41, -.42, .42);
  b.mat(back); S.box(-1.13, 1.13, .38, .88, -.445, -.25);
  for (const x of [-.74, 0, .74]) {
    b.mat(seat); S.box(x - .355, x + .355, .40, .52, -.245, .365, 'fblrt', .8, 209, 255);
    S.box(x - .35, x + .35, .52, .83, -.259, -.13, 'fblrt');
  }
  for (const x of [-1.04, 1.04]) {
    b.mat(back); S.box(x - .14, x + .14, .32, .67, -.40, .40);
    b.mat(INK); S.box(x - .08, x + .08, .045, .13, .26, .37);
  }
  b.box.push([sofa.x - 1.19, sofa.x + 1.19, v(sofa.z) - .45, v(sofa.z) + .45, 0, .88]);
  tableRound(4.09, -2.99, .49, .48);
  tableRound(3.19, -2.55, .28, .37, [205, 187, 164], L.WHITE);
  furniture(8.47, -3.76, -HALF, -.63, .63, -.04, .052, 1.19, 1.94, INK);
  const tv = glassAt(8.47, -3.76, -HALF, P);
  b.mat([31, 64, 83], L.WHITE, F.SIGN, 110); tv.front(-.59, .59, 1.23, 1.90, .059);
  sign(tv, 'work', -.53, .53, 1.44, 1.67, .068);
  b.put(MK.TREE, 7.78, v(-4.46), 0, .32);
  b.box.push([7.25, 8.29, v(-4.46) - .48, v(-4.46) + .48, 0, 1.9]);
  part(2.65, 8.59, -5.41, -4.98, 2.82, H, RED);
  [3.4, 5.2, 7.2].forEach(x => light(x, -5.15, 2.82));
  [3.4, 5.6, 7.8].forEach(x => light(x, -2.7));

  // Open-plan desks with two rows of individual computer stations.
  function desk(x, z, seats, yaw = 0) {
    const S = glassAt(x, z, yaw, P), w = seats * .94 / 2;
    b.mat(OAK, L.WOOD); S.box(-w, w, .72, .78, -.67, .67, 'fblrtu', .85, 190, 255);
    b.mat(INK, L.METAL);
    for (const u of [-w + .10, w - .10]) for (const depth of [-.52, .52])
      S.box(u - .030, u + .030, 0, .73, depth - .028, depth + .028);
    const p = s.uv(S.X(-w, -.67), S.Z(-w, -.67)), q = s.uv(S.X(w, .67), S.Z(w, .67));
    b.box.push([Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1]), 0, .78]);
    for (let i = 0; i < seats; i++) for (const dir of [-1, 1]) {
      const u = (i - (seats - 1) / 2) * .94, depth = dir * .21;
      b.mat(INK); S.box(u - .24, u + .24, 1.00, 1.30, depth - .022, depth + .022);
      S.box(u - .026, u + .026, .79, 1.04, depth - .023, depth + .023);
      S.box(u - .10, u + .10, .78, .807, depth - .075, depth + .075);
      b.mat([33, 54, 67], L.WHITE, F.SIGN, 47);
      if (dir > 0) S.front(u - .215, u + .215, 1.025, 1.273, depth + .027);
      else S.back(u - .215, u + .215, 1.025, 1.273, depth - .027);
      b.mat([42, 45, 47]); S.box(u - .18, u + .18, .78, .802, dir * .47 - .056, dir * .47 + .056);
      S.box(u + .25, u + .31, .78, .812, dir * .47 - .038, dir * .47 + .037);
      const [cu, cv] = s.uv(S.X(u, dir * 1.0), S.Z(u, dir * 1.0));
      b.chair(cu, cv, yaw + (dir > 0 ? Math.PI : 0), BLUE);
      const C = frame(P, cu, cv, yaw + (dir > 0 ? Math.PI : 0));
      b.mat(WHITE); C.box(-.28, .28, .51, 1.02, -.33, -.277, 'fblrt');
      b.mat(GREY); C.box(-.23, .23, .60, .965, -.26, -.224, 'fblrt');
    }
  }
  for (const z of [-7.72, -4.92, -2.08, .73, 3.56, 6.38]) desk(-11.89, z, 4);
  for (const x of [-5.65, -2.65, .32, 3.32, 6.34]) desk(x, -7.89, 2, HALF);
  part(-6.06, 8.57, -5.81, -5.38, 2.82, H, RED);
  for (const x of [-5.3, -2.2, .9, 4, 7.1]) light(x, -5.60, 2.82);
  for (const z of [-7.8, -4.3, -.7, 2.8, 6.2]) for (const x of [-12.2, -8.4]) light(x, z);
  for (const x of [-4.5, -.6, 4.2, 7.8]) light(x, -7.7);

  // Pantry photographed from the work aisle, with a second exit to the outer hall.
  const pantryLeft = -6.17, pantryRight = -1.0, pantryBack = -1.91, pantryFace = .62;
  const doorStart = -1.075, doorEnd = .02;
  floor(pantryLeft, pantryRight, pantryBack, pantryFace, [172, 175, 169], L.CEMENT);
  wall(pantryLeft, pantryRight, pantryBack);
  wall(pantryLeft, pantryRight, pantryFace);
  for (const x of [pantryLeft, pantryRight]) {
    side(x, pantryBack, doorStart);
    side(x, doorEnd, pantryFace);
  }
  const pantryDoorWidth = v(doorEnd) - v(doorStart);
  part(pantryLeft - .075, pantryLeft + .075, doorStart, doorEnd, DOOR, H, WHITE, L.PLASTER);
  glassDoor('hall-door', 'hành lang', pantryRight, doorEnd, pantryDoorWidth, HALF, HALF, STEEL);

  part(-6.02, -1.16, -1.84, -1.38, 1.01, 1.076, OAK, L.WOOD, true);
  for (const x of [-5.70, -4.58, -3.45, -2.29, -1.38]) {
    part(x - .035, x + .035, -1.84, -1.57, .89, 1.02, INK, L.METAL);
  }
  for (const x of [-5.57, -4.69, -3.81, -2.93, -2.05]) {
    const X = P.X(x, v(-1.31)), Z = P.Z(x, v(-1.31));
    b.mat(INK, L.METAL);
    for (const dx of [-.13, .13]) for (const dz of [-.12, .12])
      part(x + dx - .019, x + dx + .019, -1.31 + dz - .014, -1.31 + dz + .014, 0, .68, INK, L.METAL);
    part(x - .14, x + .14, -1.19, -1.16, .22, .25, INK, L.METAL);
    b.mat([136, 91, 61], L.WOOD); m.cyl(X, b.y + .66, Z, .179, b.y + .73, .186, 20);
    b.box.push([x - .19, x + .19, v(-1.31) - .19, v(-1.31) + .19, 0, .73]);
  }
  for (const x of [-5.22, -3.65, -2.08]) {
    const X = P.X(x, v(-1.47)), Z = P.Z(x, v(-1.47));
    b.mat(INK, L.METAL);
    m.cyl(X, b.y + 2.27, Z, .011, b.y + H, .011, 8, false);
    m.cyl(X, b.y + 2.15, Z, .245, b.y + 2.29, .052, 20, true);
    b.mat([255, 245, 222], L.WHITE, F.SIGN, 220); m.ball(X, b.y + 2.141, Z, .089, 12, 8);
  }

  // Cabinets, pale worktop, green back panel and two lit shelves on the right.
  part(-5.15, -1.14, .18, .555, 0, .87, OAK, L.WOOD, true);
  part(-5.18, -1.12, .155, .567, .87, .945, WHITE, L.MARBLE);
  part(-5.13, -1.16, .548, .565, .945, 1.63, [186, 208, 198], L.WHITE, false, F.SHINY);
  for (let x = -4.65; x < -1.28; x += .54) {
    part(x, x + .012, .174, .180, .09, .86, [125, 98, 75]);
    part(x - .30, x - .17, .155, .171, .76, .788, STEEL, L.METAL);
  }
  for (const y of [1.61, 2.16]) {
    part(-5.12, -1.17, .36, .566, y, y + .055, [154, 122, 90], L.WOOD);
    b.mat([255, 235, 195], L.WHITE, F.SIGN, 207);
    P.under(-5.09, -1.21, y - .009, v(.375), v(.417));
  }
  part(-5.94, -5.27, .16, .55, 0, 1.83, [43, 47, 48], L.METAL, true, F.SHINY);
  part(-5.91, -5.30, .145, .174, .045, .778, INK, L.METAL, false, F.SHINY);
  part(-5.91, -5.30, .145, .174, .802, 1.81, INK, L.METAL, false, F.SHINY);
  for (const y of [.74, .89]) part(-5.87, -5.48, .127, .156, y, y + .025, STEEL, L.METAL);
  part(-4.97, -4.42, .24, .52, .947, 1.27, INK);
  part(-4.93, -4.58, .227, .244, .985, 1.228, [55, 64, 69], L.METAL);
  part(-4.54, -4.47, .222, .241, 1.155, 1.192, [108, 150, 135], L.WHITE, false, F.SIGN);
  part(-3.55, -2.75, .22, .492, .945, .966, STEEL, L.METAL);
  part(-3.49, -3.11, .237, .468, .966, .973, GREY, L.METAL);
  part(-3.07, -2.80, .237, .468, .966, .973, GREY, L.METAL);
  b.mat(STEEL, L.METAL, F.SHINY);
  m.tube([[0, .967, .46], [0, 1.255, .46], [0, 1.31, .42], [0, 1.31, .36], [0, 1.26, .34]]
    .map(([x, y, z]) => [P.X(-3.1 + x, v(z)), b.y + y, P.Z(-3.1 + x, v(z))]), .022, 10);
  part(-2.51, -1.70, .315, .522, .952, .99, GREY, L.METAL);
  for (const x of [-2.38, -2.22, -2.06, -1.90]) {
    b.mat(WHITE, L.CERAMIC);
    m.cyl(P.X(x, v(.423)), b.y + .99, P.Z(x, v(.423)), .069, b.y + 1.09, .087, 12);
  }
  light(-3.73, -.53);

  // Smaller kitchenette in the service wing of the approved layout.
  function serviceKitchen(z) {
    floor(-6.16, -1.03, z, z + 2.56, [190, 191, 184], L.MARBLE);
    wall(-6.16, -1.03, z);
    part(-6.07, -1.61, z + .06, z + .60, 0, .90, OAK, L.WOOD, true);
    part(-6.10, -1.57, z + .05, z + .63, .90, .97, WHITE, L.MARBLE);
    part(-6.10, -1.62, z + .05, z + .30, 1.68, 1.742, OAK, L.WOOD);
    part(-6.10, -1.62, z + .16, z + .19, 1.657, 1.678, [255, 230, 190], L.WHITE, false, F.SIGN);
    part(-1.62, -1.08, z + .045, z + .61, 0, 1.93, [53, 59, 61], L.METAL, true);
    part(-1.58, -1.54, z + .61, z + .64, 1.11, 1.49, STEEL, L.METAL);
    part(-2.28, -1.71, z + .17, z + .54, .97, 1.27, INK);
    part(-2.23, -1.82, z + .54, z + .551, 1.01, 1.21, [70, 96, 106], L.GLASS2);
    part(-3.19, -2.68, z + .20, z + .53, .97, .992, STEEL, L.METAL);
    part(-3.03, -2.97, z + .14, z + .28, 1.105, 1.142, STEEL, L.METAL);
    part(-3.03, -2.97, z + .14, z + .18, .979, 1.142, STEEL, L.METAL);
    part(-6.08, -4.12, z + 1.93, z + 2.47, .97, 1.03, OAK, L.WOOD, true);
    for (const x of [-5.75, -5.16, -4.57]) {
      tableRound(x, z + 1.70, .17, .68, OAK, L.WOOD);
      light(x, z + 2.12, 2.58, .16);
    }
  }
  serviceKitchen(6.25);
  side(-6.17, 1.65, 8.75);
  side(-1.0, 1.65, 8.75);
  wall(-6.17, -1.0, 1.65);
  wall(-6.17, -1.0, 4.2);
  side(-3.63, 1.65, 4.2);
  side(-2.8, 4.2, 6.25);
  wall(-6.17, -4.12, 8.76);
  wall(-2.48, -1.0, 8.76);

  // Four stainless-steel cars in opposed dark stone portals.
  floor(5.06, 9.43, 2.01, 9.4, [135, 145, 146], L.MARBLE, .027);
  const brown = [113, 78, 62];
  wall(1.38, 5.07, 2.03);
  wall(9.40, 12.50, 2.03);
  glazed(12.50, 15.02, 2.03, INK, false);
  glazed(5.07, 6.27, 2.03, BRASS);
  glazed(8.20, 9.40, 2.03, BRASS);
  header(6.27, 8.20, 2.03, BRASS);
  openLeaf(6.29, 2.03, .93, -1, BRASS);
  openLeaf(8.17, 2.03, .93, -1, BRASS);
  const cars = [[5.06, 3.51, 3, HALF], [5.06, 6.58, 4, HALF],
    [9.43, 3.51, 1, -HALF], [9.43, 6.58, 2, -HALF]];
  side(5.025, 2.03, 9.46, brown, L.MARBLE);
  side(9.46, 2.03, 9.46, brown, L.MARBLE);
  side(12.5, 2.03, 9.46, brown, L.MARBLE);
  for (let i = 0; i < 14; i++) {
    const z = 3.4 + i * .175, y = (i + 1) * .174;
    part(12.77, 14.90, z, z + .178, 0, y, [192, 179, 159], L.MARBLE, true);
    part(12.77, 14.90, z, z + .024, y, y + .011, [128, 118, 108]);
  }
  part(12.77, 14.90, 5.85, 7.35, 2.40, 2.44, [192, 179, 159], L.MARBLE);
  light(13.86, 4.10);
  for (const [x, z, number, yaw] of cars) {
    const S = glassAt(x + .10 * Math.sign(yaw), z, yaw, P);
    b.mat([69, 49, 42], L.MARBLE, F.SHINY); S.box(-1.25, 1.25, 0, 2.75, -.08, .035, 'fblrt');
    b.mat(STEEL, L.METAL, F.SHINY); S.box(-.88, .88, .025, 2.23, .034, .07, 'flrt');
    b.mat([153, 162, 166], L.METAL, F.SHINY); S.front(-.80, -.012, .04, 2.14, .079); S.front(.012, .80, .04, 2.14, .079);
    b.mat(INK); S.front(-.012, .012, .04, 2.14, .08); S.box(-.27, .27, 2.36, 2.62, .03, .072);
    sign(S, number, -.20, .20, 2.38, 2.60, .081);
    b.mat([244, 167, 96], L.WHITE, F.SIGN, 195); S.front(.99, 1.10, 1.16, 1.28, .081);
    b.point('lift', x + Math.sign(yaw) * 1.30, v(z), 'E · Chọn tầng thang máy');
  }
  [3.05, 4.99, 7.14, 8.55].forEach(z => light(7.22, z));
  for (const x of [-1.1, 1.8, 5.9, 9.3, 13]) light(x, .35);
  const pipeRoute = [[-5.8, 8.84], [14.18, 8.84], [14.46, 8.78], [14.54, 8.58], [14.54, 7.21]];
  b.mat(RED, L.METAL, F.SHINY);
  m.tube(pipeRoute.map(([x, z]) => [P.X(x, v(z)), b.y + 2.77, P.Z(x, v(z))]), .105, 10);
  g.orient();
}
