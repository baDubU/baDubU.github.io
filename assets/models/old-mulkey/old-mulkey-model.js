// Old Mulkey Meetinghouse (Mill Creek Baptist Church, near Tompkinsville, Monroe County, Kentucky; built 1804): the 3D
// model, built in code.
//
// Units are FEET. Axes: x = east, y = up, z = south. The origin is the centre of the main log rectangle; the floor is
// y = 0. There are no measured drawings. The church's minutes of 1804 call for a house "fifty feet long, thirty feet wide,
// shingled with jointed shingles, with five windows and three doors" (the site's history; the National Register
// nomination, 1973: NR). It was built "in the shape of a cross" with twelve corners: a log rectangle with an offset in
// the middle of each long side, as at Cane Ridge. The offsets' length was worked out from three photographs by the
// cross-ratio of the corners (11.8, 13.1 and 13.3 ft: 12'-6" used); their depth, the heights and the openings were read
// off the site's photographs (PHOTO). GUESS: no source. See planning/3d-models/old-mulkey/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, logWall, makeCourses, snapToCourses, openingFrame, slab, rect, frameP, PLAN, bench, std, meshes, seeded, flameCards, flameMaterial, smokePlume, smokeMaterial } from '../kit.js';

export const D = {
  LX: 25, LZ: 15, t: 0.6,                // 50 ft x 30 ft (the 1804 minutes); half-hewn logs (NR)
  AX: 6.25, A: 2.0,                      // the offsets: 12'-6" long (PHOTO, cross-ratio), 2 ft deep (PHOTO)
  logBase: -0.6, wallTop: 12.0, ground: -1.2, footing: -1.7,
  over: 0.12,                           // the corners are dovetailed nearly flush (PHOTO)
  roof: { pitch: 0.6, eave: 1.0, verge: 0.6, th: 0.3 },   // about 31 degrees (PHOTO)
  gableDoor: { z: -3, half: 1.85, top: 6.0, b: 0.3 },     // "the low door at the west end" (the site's history); place PHOTO
  southDoor: { half: 1.85, top: 6.2, b: 0.3 },            // the third door, in the south offset (PHOTO)
  win: { x: 15.6, half: 1.4, v0: 3.4, v1: 7.0, b: 0.2 },  // two on each side (PHOTO): five windows in all (minutes)
  highWin: { half: 1.1, v0: 7.4, v1: 9.2, b: 0.2 },       // the small high window in the north offset, behind the pulpit
  ties: [-20, -10, 0, 10, 20],                            // "huge cross beams" (NR); places GUESS
};
const { LX, LZ, t, AX, A } = D;
const IX = LX - t, IZ = LZ - t;
const ang = Math.atan(D.roof.pitch), SIN = Math.sin(ang), COS = Math.cos(ang);
const roofAt = (z) => D.wallTop + D.roof.pitch * (LZ - Math.abs(z));     // roof underside over the plates

const WOODS = (() => {
  let k = 7;
  const rnd = () => { k = (k * 16807) % 2147483647; return k / 2147483647; };
  const out = [];
  for (let i = 0; i < 40; i++) {
    const a = rnd() * Math.PI * 2, r = 40 + rnd() * 30, x = Math.cos(a) * r, z = Math.sin(a) * r, d = a * 180 / Math.PI;
    const ad = d > 180 ? d - 360 : d;
    if ((x < 5 && z > 30 && x > -75) || (ad > 112 && ad < 158) || (ad < -122 && ad > -160)) continue;
    out.push([x, z, rnd() < 0.13 ? 'spruce' : 'broad', 1.05 + rnd() * 0.3]);
  }
  return out;
})();

export const CONFIG = {
  title: 'Old Mulkey Meetinghouse',
  file: 'old-mulkey-meetinghouse',
  stl: { scale: 100, header: 'Old Mulkey Meetinghouse (1804), Monroe Co. KY, 1:100, millimetres' },
  eye: 5.25,
  ground: D.ground,
  center: [0, 0, 0],
  fov: { out: 40, in: 66 },
  exposure: { out: 1.0, in: 1.4 },
  fog: [240, 820],
  sun: { pos: [60, 95, 75], target: [0, 6, 0], box: 50, far: 300, mapSize: 2048, intensity: 2.7 },
  orbit: { min: 26, max: 160, polar: 1.52, box: [[-36, 0, -26], [36, 22, 30]], safe: 52, safeY: 11 },
  inLights: [[-5, 8.5, -9, 0xfff1dc, 55], [5, 8.5, -9, 0xfff1dc, 55], [-15, 8, 3, 0xfff1dc, 55], [15, 8, 3, 0xfff1dc, 55], [5, 8, 10, 0xfff1dc, 45]],
  // no trees between the graveyard view and the house
  // no trees between the graveyard view and the house. Closer in, the park's woods as the photographs (2011, 2015) show
  // them, mostly tall hardwoods with a few cedars, from 40 ft out: kept clear of the graveyard view, the Outside view
  // and the view of the outdoor fire (places GUESS; see WOODS below)
  horizon: { hills: 1.0 },                     // the knobs of south-central Kentucky (far woods: kit.js horizonWoods)
  trees: { n: 26, rMin: 60, rMax: 120, seed: 41, at: WOODS, clearAt: true, keep: (x, z) => {
    const a = Math.atan2(z, x) * 180 / Math.PI;
    return !(x < 5 && z > 30 && x > -75) && !(a < -122 && a > -160);              // the graveyard and fire views
  } },
  layers: { end: -1 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: ['roof', 'gables'],
  views: {
    outside: { mode: 'out', pos: [-50, 14, 50], target: [0, 6, 0] },
    inside: { mode: 'in', pos: [0, 0, 12], yaw: 0, pitch: 4 },
    pulpit: { mode: 'in', pos: [0, 1.4, -14.4], yaw: 180, pitch: -6 },
    westdoor: { mode: 'in', pos: [-8, 0, -3], yaw: 90, pitch: 0 },  // inside, facing the west door Mulkey led them out of
    graveyard: { mode: 'out', pos: [-30, 9, 66], target: [-18, 2, 34] },
    plan: { mode: 'out', pos: [0, 95, 0.5], target: [0, 0, 0], cut: true },
  },
  reveal: { fire: 'out:-66,12,-54:-30,3,-16', shutters: 'out' },
  hint: {},
};

function makeMaterials(T) {
  const logs = [0xf2eee8, 0xe2ddd6, 0xd3cdc5].map((c) => std({ map: T.logFace, color: c, roughness: 0.92 }));
  return {
    log1: logs[0], log2: logs[1], log3: logs[2],
    end: std({ map: T.endGrain, color: 0xb7aa96, roughness: 0.95 }),
    chink: std({ map: T.chinkMud, color: 0xf0e8dc, roughness: 1 }),
    rubble: std({ map: T.rubble, color: 0xb9b1a2, roughness: 0.95 }),
    timber: std({ map: T.timber, color: 0xcbbfac, roughness: 0.85 }),
    frame: std({ map: T.boardsGrey, color: 0xcfc6b8, roughness: 0.9 }),
    door: std({ map: T.boardsGrey, color: 0xd6b892, roughness: 0.9 }),
    doorIn: std({ map: T.boards, color: 0xd9c8b0, roughness: 0.85 }),
    puncheon: std({ map: T.floorDark, color: 0xd8ccbc, roughness: 0.9 }),
    shingle: std({ map: T.shingles, color: 0xb4b0aa, roughness: 0.95 }),
    under: std({ map: T.boards, color: 0xb8a68c, roughness: 0.95 }),
    gable: std({ map: T.clapGrey, color: 0x8a847c, roughness: 0.95 }),
    bench: std({ map: T.timberDark, color: 0xc2b29c, roughness: 0.85 }),
    pulpit: std({ map: T.boards, color: 0xbba88e, roughness: 0.85 }),
    iron: std({ color: 0x2f2c29, roughness: 0.6, metalness: 0.5 }),
    stone: std({ map: T.stone, color: 0xb9b5ac, roughness: 0.85 }),
    graveLime: std({ map: T.stone, color: 0xd6d4ce, roughness: 0.9 }),    // grey limestone, weathered
    graveSand: std({ map: T.stone, color: 0xaea08a, roughness: 0.95 }),   // brown sandstone and fieldstone
    graveDark: std({ map: T.stone, color: 0x8c877c, roughness: 0.95 }),   // stones darkened with lichen and age
    ember: std({ color: 0x5a1c08, emissive: 0xff5a14, emissiveIntensity: 1.6, roughness: 1 }),
    flame: flameMaterial(T),
    smoke: smokeMaterial(T),
    ash: std({ color: 0x3a3632, roughness: 1 }),
    grass: std({ map: T.grass, roughness: 1 }),
  };
}

const wallP = (O, T, N) => frameP(O, T, Y, N.clone().negate());

export function build(T) {
  const M = makeMaterials(T);
  const root = new THREE.Group();
  root.name = 'Old Mulkey Meetinghouse';
  const geos = {};
  const G = (name) => geos[name] || (geos[name] = new Geo());
  const st = { fire: 'on', shutters: 'open' };
  const rand = seeded(23);

  // ---------------- log courses: half-hewn logs chinked with rocks and mud (NR). East-west walls and north-south walls
  // interleave at the corners.
  const A1 = makeCourses(D.logBase, D.wallTop, 12, { seed: 4, gapFrac: 0.2 });
  const B1 = [[D.logBase, 0.05], ...makeCourses(0.1, D.wallTop, 11, { seed: 6, gapFrac: 0.2 })];
  const offTop = D.wallTop - D.roof.pitch * A;             // the offsets' outer walls stop under the lower eave
  const cap = (courses, top) => courses.filter(([v0]) => v0 < top - 0.4).map(([v0, v1]) => [v0, Math.min(v1, top)]);
  const keys = { log: ['log1', 'log2', 'log3'], end: 'end', chink: 'chink' };
  const o = D.over;
  const walls = [];
  const addWall = (name, O, Tt, N, L, courses, ends, chink, holes, extra = {}) => {
    const P = wallP(O, Tt, N);
    walls.push({ name, O, T: Tt, N, L, P, holes, ...extra });
    logWall(G('logs'), P, { courses, t, holes: holes.map((h) => h.cut), keys, ends, chink, seed: walls.length * 11 + 3, u0: 0, u1: L, bevel: 0.12 });
  };
  // openings are cut between log courses (sill on a log, head under a log): snapped to this wall's courses, or the logs
  // they touch leave slots above and below the frames (until 2026-11-25)
  const hole = (kind, uc, d, courses) => {
    const [sill, head] = snapToCourses(courses, kind === 'door' ? 0 : d.v0, kind === 'door' ? d.top : d.v1);
    return { kind, uc, d, cut: [uc - d.half, uc + d.half, kind === 'door' ? D.logBase - 0.01 : sill, head] };
  };
  // ends: doors "at the west end" and the east end (the site's history), north of the middle (PHOTO)
  addWall('east', V(LX, 0, -LZ), V(0, 0, 1), V(1, 0, 0), 2 * LZ, A1, [-o, 2 * LZ + o], [0, 2 * LZ], [hole('door', LZ + D.gableDoor.z, D.gableDoor, A1)], { fd: [-0.1, 2 * LZ + 0.1] });
  addWall('west', V(-LX, 0, LZ), V(0, 0, -1), V(-1, 0, 0), 2 * LZ, A1, [-o, 2 * LZ + o], [0, 2 * LZ], [hole('door', LZ - D.gableDoor.z, D.gableDoor, A1)], { fd: [-0.1, 2 * LZ + 0.1] });
  const run = LX - AX;
  for (const side of [-1, 1]) {                            // -1 north, +1 south
    const z0 = side * LZ, za = side * (LZ + A), N = V(0, 0, side);
    for (const [nm, O, Tt] of [['e', V(LX, 0, z0), V(-1, 0, 0)], ['w', V(-LX, 0, z0), V(1, 0, 0)]]) {
      addWall(`side${side}${nm}`, O, Tt, N, run, B1, [-o, run + t], [0, run + t], [hole('win', LX - D.win.x, D.win, B1)], { fd: [-0.1, run + t] });
    }
    for (const [nm, x, Nx] of [['e', AX, 1], ['w', -AX, -1]]) {
      addWall(`ret${side}${nm}`, V(x, 0, za), V(0, 0, -side), V(Nx, 0, 0), A, cap(A1, offTop + 0.3), [-o, A + t], [0, A + t], [], { fd: [0, A + t] });
    }
    const alcC = cap(B1, offTop), holes = side < 0 ? [hole('win', AX, D.highWin, alcC)] : [hole('door', AX, D.southDoor, alcC)];
    addWall(`alc${side}`, V(side < 0 ? AX : -AX, 0, za), V(side < 0 ? -1 : 1, 0, 0), N, 2 * AX, alcC, [-o, 2 * AX + o], [0, 2 * AX], holes, { fd: [-0.1, 2 * AX + 0.1] });
  }
  for (const w of walls) slab(G('found'), { front: 'rubble' }, w.P, rect(w.fd[0], w.fd[1], D.footing, D.logBase), { w0: -0.12, w1: t + 0.08 });

  // ---------------- doors (board doors) and shutters ("clapboard shutters", the state parks' description)
  const doors = [], shutters = [];
  const leafGroup = (hinge, Dh) => {
    const wrap = new THREE.Group();
    wrap.position.copy(hinge);
    wrap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Dh, Y, Dh.clone().cross(Y).normalize()));
    const pivot = new THREE.Group();
    wrap.add(pivot);
    root.add(wrap);
    return { wrap, pivot };
  };
  for (const w of walls) for (const h of w.holes) {
    const [u0, u1, v0, v1] = h.cut, b = h.d.b;
    if (h.kind === 'door') {
      openingFrame(G('frames'), 'frame', w.P, u0, u1, 0, v1, t, { b, sill: false, face: 0 });
      slab(G('frames'), { front: 'timber' }, w.P, rect(u0, u1, D.logBase, 0), { w0: -0.1, w1: t + 0.05 });
      slab(G('frames'), { front: 'stone' }, w.P, rect(u0 - 0.3, u1 + 0.3, D.ground, D.logBase + 0.05), { w0: -1.4, w1: 0 });   // step stone (GUESS)
      const W = (u1 - u0) - 2 * b, H = v1 - b - 0.02;
      const lg = leafGroup(w.P(u0 + b, 0.01, t - 0.03), w.T.clone());     // hinged at the inner face, opening in
      const g = new Geo();
      g.box('door', [0.02, 0, -0.1], [W - 0.02, H, -0.01]);
      for (const y of [0.5, H / 2, H - 0.55]) g.box('doorIn', [0.08, y - 0.24, -0.01], [W - 0.08, y + 0.24, 0.08]);
      for (const y of [0.5, H - 0.55]) g.box('iron', [0, y - 0.06, 0.08], [W * 0.6, y + 0.06, 0.11]);
      const m = g.mesh(M, `${w.name} door leaf`);
      m.castShadow = m.receiveShadow = true;
      lg.pivot.add(m);
      const out = w.P(h.uc, 0, -9), mid = w.P(h.uc, 0, t / 2), inn = w.P(h.uc, 0, t + 4.5);
      doors.push({ id: w.name, pivot: lg.pivot, sign: -1, open: 1.6,
        route: { out: [out.x, 0, out.z], mid: [mid.x, 0, mid.z], in: [inn.x, 0, inn.z] },
        hit: (p) => { const r = p.clone().sub(w.O), dn = r.dot(w.N), du = r.dot(w.T); return dn > -t - 0.3 && dn < 0.4 && Math.abs(du - h.uc) < W / 2 && p.y > -0.2 && p.y < H; } });
    } else {
      openingFrame(G('frames'), 'frame', w.P, u0, u1, v0, v1, t, { b, face: 0 });
      const W = (u1 - u0) - 2 * b + 0.04, H = (v1 - v0) - 2 * b + 0.04;
      const Dh = Y.clone().cross(w.N).normalize();
      const lg = leafGroup(w.P(Dh.dot(w.T) > 0 ? u0 + b - 0.02 : u1 - b + 0.02, v0 + b - 0.02, -0.12), Dh);
      const g = new Geo();
      g.box('door', [0, 0, 0], [W, H, 0.08]);
      for (const y of [0.35, H - 0.35]) g.box('door', [0.06, y - 0.15, 0.08], [W - 0.06, y + 0.15, 0.14]);
      const m = g.mesh(M, `${w.name} shutter`);
      m.castShadow = m.receiveShadow = true;
      lg.pivot.add(m);
      shutters.push(lg);
    }
  }

  // ---------------- floor: puncheons, split logs with the flat side up (NR: "puncheon floor", a replacement)
  const outline = [[-IX, -IZ], [-AX + t, -IZ], [-AX + t, -(LZ + A - t)], [AX - t, -(LZ + A - t)], [AX - t, -IZ], [IX, -IZ],
    [IX, IZ], [AX - t, IZ], [AX - t, LZ + A - t], [-AX + t, LZ + A - t], [-AX + t, IZ], [-IX, IZ]];
  slab(G('floor'), { front: 'timber', back: 'puncheon', side: 'timber' }, PLAN, outline, { w0: -0.25, w1: 0, front: false });

  // ---------------- "huge cross beams" (NR) across the room at the plates; plates on the offsets (GUESS: places)
  {
    const g = G('beams');
    for (const x of D.ties) g.box('timber', [x - 0.5, D.wallTop - 1.0, -LZ - 0.2], [x + 0.5, D.wallTop, LZ + 0.2], { uvOff: [rand() * 6, 0] });
    for (const s of [-1, 1]) g.box('timber', [-LX, D.wallTop - 0.55, s * (LZ - 0.3) - 0.3], [LX, D.wallTop, s * (LZ - 0.3) + 0.3]);
  }

  // ---------------- roof: wood shingles on rafters and boards; the eaves step down over the offsets (PHOTO)
  {
    const g = G('roof');
    const zE = LZ + D.roof.eave, zEo = LZ + A + D.roof.eave, x0 = -LX - D.roof.verge, x1 = LX + D.roof.verge;
    for (const s of [-1, 1]) {
      const yE = D.wallTop - D.roof.pitch * D.roof.eave;
      const O = V(0, yE, s * zE), S = V(0, SIN, -s * COS), Dn = V(0, COS, s * SIN);
      const R = (u, sl, d) => O.clone().add(V(u, 0, 0)).addScaledVector(S, sl).addScaledVector(Dn, d);
      const sLen = zE / COS;
      const plane = (xa, xb, sa, sb) => {
        g.quad('shingle', [R(xa, sa, D.roof.th), R(xb, sa, D.roof.th), R(xb, sb, D.roof.th), R(xa, sb, D.roof.th)], [[xa, sa], [xb, sa], [xb, sb], [xa, sb]], Dn);
        g.quad('under', [R(xa, sa, 0), R(xb, sa, 0), R(xb, sb, 0), R(xa, sb, 0)], [[xa, sa], [xb, sa], [xb, sb], [xa, sb]], Dn.clone().negate());
        g.quad('timber', [R(xa, sa, 0), R(xb, sa, 0), R(xb, sa, D.roof.th), R(xa, sa, D.roof.th)], [[0, 0], [1, 0], [1, 1], [0, 1]], S.clone().negate());
      };
      plane(x0, x1, 0, sLen + 0.12);
      for (const x of [x0, x1]) g.quad('timber', [R(x, 0, 0), R(x, sLen, 0), R(x, sLen, D.roof.th), R(x, 0, D.roof.th)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(Math.sign(x), 0, 0));
      // over the offset the same plane runs on down past the offset's wall
      const ext = A / COS, xa = -AX - 0.8, xb = AX + 0.8;
      plane(xa, xb, -ext, 0);
      for (const x of [xa, xb]) {
        g.quad('timber', [R(x, -ext, 0), R(x, 0, 0), R(x, 0, D.roof.th), R(x, -ext, D.roof.th)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(Math.sign(x), 0, 0));
        // the triangle between the main eave and the extended roof, closed with boards
        const pA = V(x, yE, s * zE), pB = V(x, yE - D.roof.pitch * A, s * zEo), pC = V(x, yE - D.roof.pitch * A, s * zE);
        g.tri('gable', [pA, pB, pC], [[0, 0], [A, 0], [A, 1]], V(Math.sign(x), 0, 0));
      }
      // rafters, 2 ft apart (GUESS)
      for (let x = -LX + 0.3; x <= LX - 0.2; x += 2.0) g.beam('timber', R(x, -0.1, -0.2), R(x, sLen - 0.02, -0.2), 0.25, 0.36, { up: Dn, uvOff: [rand() * 6, 0] });
    }
    g.box('shingle', [x0, roofAt(0) + D.roof.th / COS - 0.07, -0.3], [x1, roofAt(0) + D.roof.th / COS + 0.1, 0.3]);
    // gables: boards above the end walls up to the roof
    for (const sx of [-1, 1]) {
      const Pg = frameP(V(sx * (LX + 0.02), 0, 0), V(0, 0, 1), Y, V(-sx, 0, 0));
      slab(G('gables'), { front: 'gable', back: 'under', side: 'timber' }, Pg, [[-LZ - 0.4, D.wallTop - 0.05], [LZ + 0.4, D.wallTop - 0.05], [0, roofAt(0) - 0.02]].map(([z, y]) => [z, Math.min(y, roofAt(z) - 0.02)]), { w0: -0.08, w1: 0.04 });
    }
  }

  // ---------------- "the long pulpit that stood on the north side" (the site's history): a long stand in the north
  // offset; "a rough handmade pulpit" (NR). Form and size GUESS.
  {
    const g = G('pulpit'), zb = -(LZ + A - t);
    slab(g, { front: 'timber', back: 'puncheon', side: 'pulpit' }, PLAN, rect(-AX + t + 0.1, AX - t - 0.1, zb, -12.6), { w0: 0, w1: 1.4, front: false });
    g.box('pulpit', [-4.6, 1.4, -13.6], [4.6, 5.0, -13.15]);                // the long desk front
    g.box('timber', [-4.8, 5.0, -13.9], [4.8, 5.15, -12.95]);
    g.box('pulpit', [-1.2, 0, -12.6], [1.2, 0.7, -11.6]);                    // a step
    bench(g, 'bench', V(0, 1.4, -15.6), V(0, 0, 1), 7.0, { back: false });
  }

  // ---------------- "peg-leg benches" (NR): split-log slab seats on pegged legs; their number and layout GUESS
  {
    const g = G('benches');
    const peg = (x0, x1, z) => {
      const L = x1 - x0, xm = (x0 + x1) / 2;
      g.box('bench', [x0, 1.32, z - 0.55], [x1, 1.58, z + 0.55], { uvOff: [rand() * 6, 0] });    // the split face up
      g.box('bench', [x0 + 0.1, 1.18, z - 0.4], [x1 - 0.1, 1.32, z + 0.4]);                       // the round back under it
      for (const xl of [x0 + 0.6, xm, x1 - 0.6]) for (const s of [-1, 1]) {
        g.beam('bench', V(xl, 0, z + s * 0.55), V(xl, 1.45, z + s * 0.22), 0.16, 0.16);
      }
    };
    const blocks = [[-IX + 0.6, -13.0], [-12.4, -1.8], [1.8, 12.4], [13.0, IX - 0.6]];
    for (const z of [-6.0, -8.8, -11.6]) for (const [x0, x1] of blocks) peg(x0, x1, z);
    for (const z of [-0.2, 2.6, 5.4, 8.2, 11.0, 13.4]) for (const [x0, x1] of blocks) peg(x0, x1, z);
  }

  // ---------------- the graveyard round the meetinghouse: Hannah Boone Pennington, Revolutionary soldiers, early members
  // (NR). The stones' number and places: GUESS (scenery). Their kinds are those of an early country graveyard (GUESS,
  // pass 5): rough uncut fieldstones, and cut tablets with arched, shouldered or square heads, in grey limestone and
  // brown sandstone; many lean or have sunk, some have a small footstone; a few lie flat in the grass.
  {
    const g = G('graves');
    const r2 = seeded(77);
    const outline = (kind, w, h) => {                // the stone's face, from its foot (y 0) up
      const s = new THREE.Shape(), hw = w / 2;
      if (kind === 'field') {                        // rough and uneven, wider at the foot
        const n = 9, pts = [];
        for (let k = 0; k <= n; k++) {
          const a = Math.PI * (k / n);
          pts.push([Math.cos(a) * hw * (0.85 + r2() * 0.3), h * 0.55 + Math.sin(a) * h * (0.35 + r2() * 0.2)]);
        }
        s.moveTo(hw * 1.05, 0);
        for (const [px, py] of pts) s.lineTo(px, py);
        s.lineTo(-hw * 1.05, 0);
      } else if (kind === 'arch') {
        s.moveTo(-hw, 0); s.lineTo(hw, 0); s.lineTo(hw, h - hw); s.absarc(0, h - hw, hw, 0, Math.PI, false); s.lineTo(-hw, 0);
      } else if (kind === 'shoulder') {              // shoulders, and a round head between them
        const sh = h - w * 0.32, hr = w * 0.3;
        s.moveTo(-hw, 0); s.lineTo(hw, 0); s.lineTo(hw, sh); s.quadraticCurveTo(hw, sh + w * 0.12, hr, sh + w * 0.1);
        s.absarc(0, sh + w * 0.1, hr, 0, Math.PI, false);
        s.quadraticCurveTo(-hw, sh + w * 0.12, -hw, sh); s.lineTo(-hw, 0);
      } else {                                       // square head, its corners worn
        const c = 0.08;
        s.moveTo(-hw, 0); s.lineTo(hw, 0); s.lineTo(hw, h - c); s.lineTo(hw - c, h); s.lineTo(-hw + c, h); s.lineTo(-hw, h - c); s.lineTo(-hw, 0);
      }
      return s;
    };
    const slabGeo = (kind, w, h, t) => new THREE.ExtrudeGeometry(outline(kind, w, h), { depth: t, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 1, curveSegments: 8 }).translate(0, 0, -t / 2);
    for (let i = 0; i < 52; i++) {
      const x = -34 + r2() * 30, z = 26 + r2() * 24, roll = r2();
      const kind = roll < 0.36 ? 'field' : roll < 0.62 ? 'arch' : roll < 0.8 ? 'shoulder' : 'square';
      const w = kind === 'field' ? 0.9 + r2() * 0.9 : 1.1 + r2() * 0.7, h = kind === 'field' ? 0.8 + r2() * 1.0 : 1.4 + r2() * 1.5;
      const t = kind === 'field' ? 0.3 + r2() * 0.2 : 0.2 + r2() * 0.1;
      const key = kind === 'field' ? (r2() < 0.6 ? 'graveSand' : 'graveDark') : (r2() < 0.55 ? 'graveLime' : r2() < 0.6 ? 'graveSand' : 'graveDark');
      const yaw = (r2() - 0.5) * 0.3, lean = (r2() - 0.5) * (kind === 'field' ? 0.4 : 0.22), tilt = (r2() - 0.5) * 0.1, sunk = 0.1 + r2() * 0.35;
      if (r2() < 0.05 && kind !== 'field') {         // fallen, lying in the grass
        g.addBuffer(key, slabGeo(kind, w, h, t), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.PI / 2, yaw, 0, 'YXZ')).setPosition(x, D.ground + t / 2 - 0.02, z));
        continue;
      }
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(lean, yaw, tilt, 'YXZ')).setPosition(x, D.ground - sunk, z);
      g.addBuffer(key, slabGeo(kind, w, h + sunk, t), m);
      if (kind !== 'field' && r2() < 0.35) {        // the footstone, some 5 ft beyond it
        const fm = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((r2() - 0.5) * 0.25, yaw, 0, "YXZ")).setPosition(x + 0.2, D.ground - 0.1, z + 5.2);
        g.addBuffer(key, slabGeo('square', 0.55, 0.55 + r2() * 0.2, 0.16), fm);
      }
    }
  }

  // ---------------- the outdoor fire: "No provision was made for heating the Church, but a fire was built outside for
  // warmth. The men of the congregation took turns keeping the fire burning" (NR). Place GUESS.
  {
    const g = G('fire'), cx = -36, cz = -24;
    for (let k = 0; k < 11; k++) {
      const a = k / 11 * Math.PI * 2;
      g.addBuffer('stone', new THREE.DodecahedronGeometry(0.45 + rand() * 0.2, 0), new THREE.Matrix4().makeTranslation(cx + Math.cos(a) * 2.6, D.ground + 0.25, cz + Math.sin(a) * 2.6));
    }
    g.addBuffer('ash', new THREE.CylinderGeometry(2.2, 2.3, 0.15, 18), new THREE.Matrix4().makeTranslation(cx, D.ground + 0.05, cz));
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2 + 0.3;
      g.beam('timber', V(cx + Math.cos(a) * 1.9, D.ground + 0.2, cz + Math.sin(a) * 1.9), V(cx + Math.cos(a) * 0.2, D.ground + 1.3, cz + Math.sin(a) * 0.2), 0.35, 0.35);
    }
    g.addBuffer('ember', new THREE.CircleGeometry(1.3, 16).rotateX(-Math.PI / 2), new THREE.Matrix4().makeTranslation(cx, D.ground + 0.16, cz));
    flameCards(G('flames'), 'flame', V(cx, D.ground, cz), { n: 5, w: 3.0, h: 3.6, rand });   // flames (shared drawn texture, 2026-11-21)
    smokePlume(G('smoke'), 'smoke', V(cx, D.ground + 2.4, cz), { h: 16, w: 8, rand });                // and its smoke (pass 5)
  }

  const parts = meshes(geos, M, root);
  parts.graves.userData.noPrint = true;
  parts.fire.userData.noPrint = true;
  if (parts.smoke) { parts.smoke.userData.noPrint = true; parts.smoke.castShadow = parts.smoke.receiveShadow = false; parts.smoke.renderOrder = 4; }
  parts.flames.userData.noPrint = true;
  parts.flames.castShadow = parts.flames.receiveShadow = false;
  parts.flames.renderOrder = 3;
  const fireLight = new THREE.PointLight(0xff8a3c, 60, 40, 2);
  fireLight.position.set(-36, D.ground + 2.2, -24);
  root.add(fireLight);

  const apply = () => {
    parts.fire.visible = st.fire === 'on';
    parts.flames.visible = st.fire === 'on';
    if (parts.smoke) parts.smoke.visible = st.fire === 'on';
    fireLight.visible = st.fire === 'on';
    for (const s of shutters) s.pivot.rotation.y = st.shutters === 'open' ? -(Math.PI - 0.12) : 0;
  };
  const setFinish = (name, value) => { st[name] = value; apply(); };

  const inRoom = (x, z) => (Math.abs(x) < IX - 0.45 && Math.abs(z) < IZ - 0.45)
    || (Math.abs(x) < AX - t - 0.45 && Math.abs(z) < LZ + A - t - 0.45);
  const canStand = (x, z, y, doorOpen) => {
    if (y > 4) return null;
    if (Math.abs(x) < AX - t - 0.3 && z < -12.7 && z > -(LZ + A - t - 0.4)) return 1.4;
    if (inRoom(x, z)) return 0;
    if (doorOpen && Math.abs(z - D.gableDoor.z) < 1.2 && Math.abs(x) > IX - 0.6 && Math.abs(x) < LX + 3) return 0;
    if (doorOpen && Math.abs(x) < 1.2 && z > IZ && z < LZ + A + 3) return 0;
    return null;
  };

  apply();
  return { root, parts, materials: M, setFinish, doors, canStand, floors: [parts.floor, parts.pulpit].filter(Boolean), state: st };
}
