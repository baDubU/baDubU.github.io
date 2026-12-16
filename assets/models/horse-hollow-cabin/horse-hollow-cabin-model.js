// The Horse Hollow cabin of "Raccoon" John and Anna Smith in Horse Hollow, Wayne County, Kentucky, where it stood
// until the early 1970s (it now stands beside the First Christian Church in Monticello): the 3D model, built in code.
//
// Units are FEET. Axes: x = east, y = up, z = south. The origin is the middle of the log pen, at the level of the
// standing cabin's board floor. The pen's long walls face south (the front, with the door and window) and north; the
// chimney stands outside the east gable.
//
// Four moments, switched with the Period buttons (st.period):
//   arrive   December 10, 1806, as Anna first saw it: "an undaubed pen of logs", snow drifted onto "the earthy floor",
//            "the little square window ... unshuttered and unglazed", "a stoneless hearth heaped with sooty snow"
//            (John Augustus Williams, Life of Elder John Smith, 1870, pp. 74-75). WILLIAMS.
//   evening  the same day at nightfall: the fire, the bed on sleepers and clapboards in a corner, coverlets hung on the
//            wall, "a great log ... rolled before the hearth" (p. 75). WILLIAMS.
//   winter   that winter, finished: "well chinked and daubed", a shutter, the door "shaped and fitted", a puncheon floor
//            on oaken sleepers, the forked dogwood bedstead (pp. 75-76). WILLIAMS.
//   farm     autumn 1814, the farm he sold: in "the eight or nine years that he had lived on the Little South Fork, he
//            had converted much of the forest into arable; he had built a hewed log-house for his family, put up a good
//            barn" (p. 98); the household goods "thrown into his farm wagon" for Alabama (p. 99). WILLIAMS; the fields,
//            the barn's form and the load are GUESS (horse-hollow-cabin-setting.js, -interior.js).
// All four are reconstructions on the standing cabin's pen (the site's 20 photographs of May 2011). The owner's decision
// (2026-11-21) takes that pen to be the one Williams describes in 1806, with the later parts (porch, shingles, framed
// gables, back door and window, loft, board floor) taken off; the 1814 view takes it to be Smith's "hewed log-house"
// (its logs are hewn, and the marker says Smith built it), the other way of reading the sources. The cabin as it
// stands in Monticello today is not modelled (owner, 2026-11-23). What the sources do not give is GUESS (the roof of
// riven boards under weight poles, the chimney of sticks and clay, which Williams describes for Smith's mother's
// cabin, p. 20). No drawing or measurement exists: sizes are read from the photographs by counting log courses
// (about 10 in.) and doors (MEASURED, within about a foot).
// See planning/3d-models/horse-hollow-cabin/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, logWall, makeCourses, snapToCourses, slab, rect, frameP, PLAN, std, meshes, printOnly, seeded, smokePlume, smokeMaterial } from '../kit.js';
import { addSettingTextures, settingMaterials, buildSetting } from './horse-hollow-cabin-setting.js';
import { addRoomTextures, roomMaterials, furnish, buildFire } from './horse-hollow-cabin-interior.js';

export const D = {
  L: 20.5, W: 16.5, t: 0.55,                   // the pen, outside the logs (MEASURED: 25 courses along the front)
  base: -0.75, plate: 10.0, gableTop: 9.58,     // 13 courses of about 10 in. to the plate (MEASURED: photos 08, 09)
  ridge: 16.2, pitch: 0.75,                     // the rafters' line; about 37 degrees (MEASURED: photos 01, 09)
  grade: -0.9,
  floor: { arrive: -0.7, evening: -0.7, winter: -0.15, farm: -0.15 },
  joist: { bottom: 6.5, top: 7.05, w: 0.42, xs: [-8.7, -6.2, -3.7, -1.2, 1.3, 3.8, 6.3, 8.8] },
  fdoor: { x: -1.45, half: 1.35, top: 5.9 },    // the door (PHOTO 05, 13); the standing cabin's back door is left out
  fwin: { x: 5.75, half: 1.3, v0: 2.8, v1: 5.4 },   // "the little square window" (WILLIAMS; PHOTO 05, 12)
  fire: { half: 1.8, top: 3.1, back: 12.3, hole: 2.7, holeTop: 4.4, face: 4.2, mantel: 5.2 },   // the face about 8 ft 5 in. wide (PHOTO 12)
  chim: { x1: 13.4, half: 3.4, shoulder: 9.0, sx0: 10.6, sx1: 12.9, shalf: 1.55, top: 19.6 },
};
const X0 = -D.L / 2, X1 = D.L / 2, Z0 = -D.W / 2, Z1 = D.W / 2, t = D.t;
const XI0 = X0 + t, XI1 = X1 - t, ZI0 = Z0 + t, ZI1 = Z1 - t;
export const PERIODS = ['arrive', 'evening', 'winter', 'farm'];
// the roof's top surface (rafters and riven boards)
const topOld = (z) => D.ridge + 0.55 - Math.abs(z) * D.pitch;

export const CONFIG = {
  title: 'Horse Hollow Cabin',
  file: 'horse-hollow-cabin',
  stl: { scale: 48, header: 'Horse Hollow Cabin (Raccoon John Smith), Wayne County KY, 1:48, millimetres' },
  eye: 5.25,
  ground: D.grade,
  center: [0, 0, 0],
  fov: { out: 42, in: 70 },
  exposure: { out: 1.0, in: 1.25 },
  sky: { top: 0x9db4c9, horizon: 0xe3e7e8 },
  fog: [260, 1000],
  sun: { pos: [-40, 70, 60], target: [0, 5, 0], box: 42, far: 260, mapSize: 2048, intensity: 2.6 },
  orbit: { min: 12, max: 240, polar: 1.5, box: [[-40, -2, -40], [40, 24, 40]], safe: 42, safeY: 11 },
  inLights: [[-4, 5.6, 1, 0xffe4c0, 9], [4, 5.6, -1, 0xffe4c0, 9]],
  trees: null,
  layers: { pole: -1, soot: -1 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: [],
  views: {
    outside: { mode: 'out', pos: [-34, 13, 42], target: [0, 6, 2] },
    inside: { mode: 'in', pos: [-2.2, 0, 4.6], yaw: -62, pitch: -4 },
    hearth: { mode: 'in', pos: [3.2, 0, 1.6], yaw: -80, pitch: -9 },
    bed: { mode: 'in', pos: [3.0, 0, 3.6], yaw: 58, pitch: -9 },
    front: { mode: 'out', pos: [-4, 6.2, 31], target: [-1, 4.5, 9] },
    back: { mode: 'out', pos: [9, 10, -38], target: [0, 5.5, -2] },
    chimney: { mode: 'out', pos: [40, 9, 12], target: [11, 8, 0] },
    setting: { mode: 'out', pos: [-80, 100, 135], target: [0, 6, 0] },
    farm: { mode: 'out', pos: [-105, 88, 152], target: [28, 2, -4], preset: 'farm' },
    plan: { mode: 'out', pos: [0, 62, 0.5], target: [0, 0, 0], cut: true },
  },
  reveal: { chimney: 'out', fire: 'hearth' },
  hint: {},
};

function makeMaterials(T) {
  addSettingTextures(T);
  addRoomTextures(T);
  const logs = [0xf4e6d2, 0xe6d2b8, 0xd8c2a4].map((c) => std({ map: T.logFace, color: c, roughness: 0.93 }));
  return {
    log1: logs[0], log2: logs[1], log3: logs[2],
    end: std({ map: T.endGrain, color: 0xd8c4a4, roughness: 0.95 }),
    chink: std({ map: T.chinkMud, color: 0xc8a47e, roughness: 1 }),
    clapRoof: std({ map: T.riven, color: 0xd2c2a8, roughness: 0.95 }),
    underOld: std({ map: T.riven, color: 0x8f7c64, roughness: 0.95 }),
    doorOld: std({ map: T.riven, color: 0xb8a78e, roughness: 0.95 }),
    timberOld: std({ map: T.timber, color: 0xc8b496, roughness: 0.9 }),
    pole: std({ map: T.logFace, color: 0xc4b6a2, roughness: 0.95 }),
    rail: std({ map: T.logFace, color: 0xa89c8a, roughness: 0.9 }),
    puncheon: std({ map: T.timber, color: 0xcdb898, roughness: 0.85 }),
    earth: std({ map: T.earth, color: 0x8c7c68, roughness: 1 }),
    stone: std({ map: T.chimStone, color: 0xa69c8e, roughness: 0.95 }),
    stoneIn: std({ map: T.chimStone, color: 0xe2d8c6, roughness: 0.95 }),
    soot: std({ map: T.chimStone, color: 0x3c3632, roughness: 1 }),
    lintel: std({ map: T.chimStone, color: 0xd8ccb6, roughness: 0.9 }),
    found: std({ map: T.rubble, color: 0xb2a998, roughness: 0.95 }),
    clay: std({ map: T.stickClay, color: 0xd0b08c, roughness: 1 }),
    clayIn: std({ map: T.earth, color: 0xd0a888, roughness: 1 }),
    sootClay: std({ map: T.earth, color: 0x403630, roughness: 1 }),
    iron: std({ color: 0x2a2826, roughness: 0.6, metalness: 0.5 }),
    snow: std({ map: T.snow, color: 0xffffff, roughness: 0.92 }),
    sootSnow: std({ map: T.snow, color: 0x5c5854, roughness: 0.95 }),
    smoke: smokeMaterial(T),
    ...roomMaterials(T),
    ...settingMaterials(T),
  };
}

// A wall's frame: outer-face line from O along T, outward normal N; w runs in from the outer face.
const wallP = (O, T, N) => frameP(O, T, Y, N.clone().negate());

// ------------------------------------------------------------------ the cabin
export function build(T) {
  const M = makeMaterials(T);
  const root = new THREE.Group();
  root.name = 'Horse Hollow Cabin';
  const geos = {};
  const G = (name) => geos[name] || (geos[name] = new Geo());
  const rand = seeded(1806);
  const st = { period: 'arrive', fire: 'out', chimney: 'sticks', furniture: 'on' };

  // ---------------- the log pen: the long walls (front, back) and the gables interleave, half a course apart
  const A = makeCourses(D.base, D.plate, 13, { seed: 3, gapFrac: 0.2, jitter: 0.05 });
  const B = [[D.base, -0.42], ...makeCourses(-0.34, D.gableTop, 12, { seed: 5, gapFrac: 0.2, jitter: 0.05 })];
  // the windows are cut between log courses (sill on a log, head under one), or the logs they touch leave slots by the
  // frames and shutters (until 2026-11-25): snapped to the long walls' courses (the same every build)
  { const w = D.fwin; [w.v0, w.v1] = snapToCourses(A, w.v0, w.v1); }   // the one window (the back one went with Today)
  const keys = { log: ['log1', 'log2', 'log3'], end: 'end', chink: 'chink' };
  const o = 0.28;                                            // the log ends stand past the corners (PHOTO 06, 09)
  const walls = {};
  const addWall = (geo, name, O, T_, N, len, courses, holes, seed) => {
    const P = wallP(O, T_, N);
    walls[name] = { O, T: T_, N, len, P };
    logWall(geo, P, { courses, t, holes, keys, ends: [-o, len + o], chink: [0, len], seed, u0: 0, u1: len, bevel: 0.1 });
    return P;
  };
  const fw = D.fwin, fd = D.fdoor;
  // the opening a hole really makes: logWall takes out every course the hole touches, so the opening runs from the top
  // of the last whole log below it to the bottom of the first whole log above it. The shutter and the door are fitted
  // to that (they were fitted to the hole asked for, and left a gap under the log above)
  const opening = (v0, v1) => [Math.max(-Infinity, ...A.filter(([, b]) => b <= v0).map(([, b]) => b)), Math.min(...A.filter(([a]) => a >= v1).map(([a]) => a))];
  const [wv0, wv1] = opening(fw.v0, fw.v1), dTop = opening(-0.08, fd.top)[1];
  // front (south): the door and "the little square window"; the logs are cut down to the sill log at the door
  addWall(G('logs'), 'front', V(X0, 0, Z1), V(1, 0, 0), V(0, 0, 1), D.L, A,
    [[fd.x - fd.half - X0, fd.x + fd.half - X0, -0.08, fd.top], [fw.x - fw.half - X0, fw.x + fw.half - X0, fw.v0, fw.v1]], 11);
  // east gable: the fireplace opening, with a log lintel over it
  addWall(G('logs'), 'east', V(X1, 0, Z1), V(0, 0, -1), V(1, 0, 0), D.W, B,
    [[Z1 - D.fire.hole, Z1 + D.fire.hole, -0.5, D.fire.holeTop]], 23);
  addWall(G('logs'), 'west', V(X0, 0, Z0), V(0, 0, 1), V(-1, 0, 0), D.W, B, [], 37);
  // back (north): whole. Williams names one entrance and one window, so the standing cabin's back door and back
  // window are left out
  addWall(G('logs'), 'back', V(X1, 0, Z0), V(-1, 0, 0), V(0, 0, -1), D.L, A, [], 51);
  // the chinking is the 'chink' key of the walls' geometry: split it out so it can be hidden ("undaubed")
  splitKey(geos, 'logs', 'chink', 'chinkMain');

  // the gables carried up in logs, each course shorter, with ribs (purlins) on their ends to carry the roof boards: the
  // usual way to roof a pen without nails (GUESS)
  {
    const g = G('gableLogs'), gc = [];
    for (let k = 0, v = D.gableTop + 0.08; v + 0.66 < D.ridge + 0.1; k++, v += 0.827) gc.push([v, v + 0.66]);   // to the ridge rib
    for (const [name, x, sgn, seed] of [['east', X1, 1, 61], ['west', X0, -1, 67]]) {
      const N = V(sgn, 0, 0), T_ = V(0, 0, -sgn), O = V(x, 0, sgn * Z1);
      const P = wallP(O, T_, N);
      gc.forEach(([v0, v1], i) => {
        const half = (D.ridge + 0.1 - v1) / D.pitch + 0.2;           // the course's ends follow the roof slope
        logWall(g, P, { courses: [[v0, v1]], t, keys: { ...keys, chink: null }, u0: Z1 - half, u1: Z1 + half, seed: seed + i, bevel: 0.1 });
        if (i < gc.length - 1) {                                     // daubing between gable courses (from that winter)
          const [n0] = gc[i + 1], h2 = (D.ridge + 0.1 - n0) / D.pitch;
          slab(G('chinkGable'), { front: 'chink' }, P, rect(Z1 - h2, Z1 + h2, v1 - 0.03, n0 + 0.03), { w0: 0.1, w1: t - 0.1 });
        }
      });
      if (name === 'east') walls.eastUp = { P, gc };
    }
    const r = G('ribs');
    gc.forEach(([, v1], i) => {
      if (i % 2) return;
      const half = (D.ridge + 0.1 - v1) / D.pitch;
      for (const s of [-1, 1]) r.beam('pole', V(X0 - 1.0, v1 + 0.2, s * half), V(X1 + 0.35, v1 + 0.2, s * half), 0.42, 0.4, { uvOff: [rand() * 5, 0] });
    });
    r.beam('pole', V(X0 - 1.0, D.ridge + 0.2, 0), V(X1 + 0.35, D.ridge + 0.2, 0), 0.4, 0.38);
  }

  // ---------------- foundation stones under the sill logs, and the joists through the long walls (PHOTO 08, 09)
  for (const w of [walls.front, walls.east, walls.west, walls.back]) {
    slab(G('found'), { front: 'found' }, w.P, rect(-0.15, w.len + 0.15, D.base - 0.5, D.base + 0.02), { w0: -0.06, w1: t + 0.04 });
  }
  const J = D.joist;
  for (const x of J.xs) G('joists').box('timberOld', [x - J.w / 2, J.bottom, Z0 - 0.15], [x + J.w / 2, J.top, Z1 + 0.15]);   // the ends stand out about 2 in.

  // ---------------- floors: earth (December 1806), puncheons on oaken sleepers (that winter, and in 1814)
  slab(G('floorEarth'), { front: 'earth' }, PLAN, rect(XI0 - 0.05, XI1 + 0.05, ZI0 - 0.05, ZI1 + 0.05), { w0: D.floor.arrive - 0.2, w1: D.floor.arrive, front: false });
  geos.floorEarth.box('earth', [XI0, D.floor.arrive - 0.2, Z1 - t], [fd.x + fd.half + 0.1, D.floor.arrive, Z1]);   // under the door
  {
    // puncheons: split logs, flat face up and smoothed with the adze, laid east-west on sleepers running north-south
    const g = G('floorPuncheon'), y1 = D.floor.winter;
    for (const x of [-8.6, -4.4, -0.2, 4.0, 8.2]) g.beam('timberOld', V(x, y1 - 0.42, ZI0), V(x, y1 - 0.42, ZI1), 0.6, 0.5);   // sleepers
    let z = ZI0;
    while (z < ZI1 - 0.05) {
      const w = Math.min(ZI1 - z, 0.95 + rand() * 0.55), k = rand() * 0.04;
      const x1 = z > -D.fire.half - 1.0 && z + w < D.fire.half + 1.0 ? XI1 - 1.6 : XI1;   // the clay hearth before the fire
      g.box('puncheon', [XI0, y1 - 0.24 - k, z + 0.03], [x1, y1 - k, z + w - 0.03]);
      z += w;
    }
    g.box('clayIn', [XI1 - 1.6, D.floor.arrive, -D.fire.half - 1.0], [XI1, y1 - 0.1, D.fire.half + 1.0]);
    g.box('puncheon', [fd.x - fd.half, y1 - 0.24, ZI1 - 0.02], [fd.x + fd.half, y1, Z1 - 0.05]);    // the threshold
  }

  // ---------------- the fireplace and chimney: of sticks and clay (GUESS), or of stone (moved with the cabin)
  buildStoneChimney(G('chimneyStone'), G('fireplaceStone'));
  buildStickChimney(G('chimneyStick'), G('fireplaceClay'), walls);

  // ---------------- the door and the window
  const doors = [];
  const leaf = (name, hinge, Dh) => {               // a hinged leaf: wrapper at the hinge (local x along the leaf)
    const wrap = new THREE.Group();
    wrap.name = name;
    wrap.position.copy(hinge);
    wrap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Dh, Y, Dh.clone().cross(Y).normalize()));
    const pivot = new THREE.Group();
    wrap.add(pivot);
    return { wrap, pivot };
  };
  // a ledged board door W x H in its leaf frame (x along the leaf from the hinge, y up); s = +1 when the leaf's local
  // +z points out of the house: the boards fill the opening, the ledges, brace, hinges and latch are inside
  const boardLeaf = (W, H, s, { key = 'doorOld', rough = false } = {}) => {
    const g = new Geo();
    const z = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    const n = rough ? 4 : 5;
    for (let i = 0; i < n; i++) {                     // boards; the rough door's are uneven, with gaps between
      const a = W * i / n, b = W * (i + 1) / n - (rough ? 0.06 : 0.005), hh = H - (rough ? rand() * 0.3 : 0);
      const [z0, z1] = z(0.02, 0.13);
      g.box(key, [a + 0.01, rough ? rand() * 0.12 : 0, z0], [b, hh, z1]);
    }
    const [l0, l1] = z(-0.08, 0.02);
    for (const y of [0.6, H - 0.7]) g.box(key, [0.1, y - 0.22, l0], [W - 0.1, y + 0.22, l1]);
    g.beam(key, V(0.3, 0.9, (l0 + l1) / 2), V(W - 0.3, H - 1.0, (l0 + l1) / 2), 0.36, 0.09, { up: V(0, 0, 1) });
    const [h0, h1] = z(-0.11, -0.08);
    if (!rough) for (const y of [0.6, H - 0.7]) g.box('iron', [0, y - 0.06, h0], [W * 0.55, y + 0.06, h1]);
    const [c0, c1] = z(-0.15, 0.03);                            // through to the boards
    g.box(key, [W - 0.6, H * 0.5, c0], [W - 0.12, H * 0.5 + 0.14, c1]);                  // wooden latch
    return g;
  };
  // the front door, hung on the jamb at the west side of the opening
  const addDoor = (id, group, { x, half, top, sill, rough, key, outY, inY }) => {
    const w = walls.front, u0 = x - half - X0;
    const W = 2 * half - 0.3, H = top - sill - 0.12;
    const Dh = w.T.clone();
    const hinge = w.P(u0 + 0.15, sill + 0.02, t - 0.02);
    const s = Dh.clone().cross(Y).dot(w.N) > 0 ? 1 : -1;
    const lg = leaf(id, hinge, Dh);
    const m = boardLeaf(W, H, s, { key, rough }).mesh(M, id);
    m.castShadow = m.receiveShadow = true;
    lg.pivot.add(m);
    group.add(lg.wrap);
    const post = new Geo();                          // print only: what the leaf hangs on (on the page a gap shows there)
    slab(post, { front: key }, w.P, rect(u0 - 0.1, u0 + 0.4, sill - 0.1, top + 0.1), { w0: t - 0.2, w1: t + 0.02 });
    printOnly(post, M, root, `${id} (print)`, m);
    doors.push({ id, pivot: lg.pivot, sign: s, open: rough ? 1.25 : 1.6,
      route: { out: [x, outY, Z1 + 6.5], mid: [x, sill, Z1 - t / 2], in: [x, inY, Z1 - 4.5] },
      hit: (p) => Math.abs(p.x - x) < half && p.y > sill - 0.3 && p.y < top && p.z > Z1 - t - 0.3 && p.z < Z1 + 0.4,
      enabled: () => group.visible });
    return lg;
  };
  const doorGroups = { arrive: new THREE.Group(), fitted: new THREE.Group() };
  for (const [k, gr] of Object.entries(doorGroups)) { gr.name = `door ${k}`; root.add(gr); }
  addDoor('front door 1806 (the awkward door)', doorGroups.arrive, { ...fd, top: dTop, sill: -0.08, rough: true, key: 'doorOld', outY: D.grade, inY: D.floor.arrive });
  addDoor('front door (fitted that winter)', doorGroups.fitted, { ...fd, top: dTop, sill: -0.08, key: 'doorOld', outY: D.grade, inY: D.floor.winter });
  // that winter: a board shutter made for the window, shut against the storms (WILLIAMS); December: the bare opening
  {
    const g = G('shutterOld'), u0 = fw.x - fw.half - X0;
    for (let i = 0; i < 3; i++) slab(g, { front: 'doorOld' }, walls.front.P, rect(u0 + 0.04 + i * (2 * fw.half - 0.08) / 3, u0 + 0.04 + (i + 1) * (2 * fw.half - 0.08) / 3 - 0.03, wv0 + 0.03, wv1 - 0.03), { w0: t - 0.16, w1: t - 0.04 });
    for (const v of [wv0 + 0.5, wv1 - 0.5]) slab(g, { front: 'doorOld' }, walls.front.P, rect(u0 + 0.15, u0 + 2 * fw.half - 0.15, v - 0.15, v + 0.15), { w0: t - 0.04, w1: t + 0.06 });
  }

  // ---------------- the roof of riven boards under weight poles (GUESS)
  buildRoofOld(G, rand);

  // ---------------- snow drifted in through the crevices onto the earthy floor, and in the hearth (arrive)
  {
    const g = G('snowInside'), fy = D.floor.arrive;
    const drift = (x, z, rx, rz, h) => g.addBuffer('snow', new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(rx, h, rz), new THREE.Matrix4().makeTranslation(x, fy - 0.02, z));
    for (let x = XI0 + 1.2; x < XI1 - 1; x += 2.1 + rand()) drift(x, ZI0 + 0.5, 1.1 + rand() * 0.6, 0.6 + rand() * 0.3, 0.25 + rand() * 0.25);
    for (let z = ZI0 + 1.3; z < ZI1 - 1; z += 2.2 + rand()) drift(XI0 + 0.5, z, 0.6 + rand() * 0.3, 1.0 + rand() * 0.5, 0.2 + rand() * 0.3);
    for (let x = XI0 + 1.5; x < XI1 - 2; x += 2.6 + rand()) if (Math.abs(x - fd.x) > 2) drift(x, ZI1 - 0.5, 0.9 + rand() * 0.5, 0.55, 0.15 + rand() * 0.2);
    drift(fd.x, ZI1 - 1.0, 1.4, 1.2, 0.35);
    drift(fw.x, ZI1 - 0.9, 1.0, 0.9, 0.3);
    g.addBuffer('sootSnow', new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.3, 0.8, 1.4), new THREE.Matrix4().makeTranslation(XI1 + 1.1, fy, 0));
  }

  // ---------------- smoke from the chimney while the fire burns, from the top of whichever chimney is shown
  smokePlume(G('smokeStick'), 'smoke', V(12.0, D.ridge + 1.1, 0), { h: 17, w: 8, rand });
  smokePlume(G('smokeStone'), 'smoke', V((D.chim.sx0 + D.chim.sx1) / 2, D.chim.top - 0.1, 0), { h: 17, w: 8, rand });

  // ---------------- meshes; the furniture, the fire and the setting
  const parts = meshes(geos, M, root);
  for (const k of ['snowInside', 'smokeStick', 'smokeStone']) if (parts[k]) parts[k].userData.noPrint = true;
  // the print always has the chinking, shown or not: without it the logs would be loose sticks
  parts.chinkMain.userData.printWith = parts.logs;
  parts.chinkGable.userData.printWith = parts.gableLogs;
  for (const k of ['smokeStick', 'smokeStone']) if (parts[k]) { parts[k].castShadow = parts[k].receiveShadow = false; parts[k].renderOrder = 4; }
  if (parts.snowInside) parts.snowInside.castShadow = false;
  const rooms = furnish(M, { D, root, rand });
  const fire = buildFire(M, { D, root });
  const setting = buildSetting(M, T, { D, root });
  for (const g of [rooms.group, setting.group]) g.traverse((m) => { if (m.isMesh) m.userData.noPrint = true; });
  fire.group.traverse((m) => { if (m.isMesh) m.userData.noPrint = true; });

  // ---------------- what each period shows
  let cutOn = false;
  const show = (name, on) => { if (parts[name]) parts[name].visible = on; };
  // the logs fresh in 1806, weathered greyer by 1814
  const LOG_TINT = { fresh: [0xf4e6d2, 0xe6d2b8, 0xd8c2a4], weathered: [0xddd3c4, 0xcfc3b0, 0xc0b29c] };
  const apply = () => {
    const p = st.period, dec = p === 'arrive' || p === 'evening', done = !dec;   // done: daubed, floored, shuttered
    const upper = !cutOn, stone = st.chimney === 'stone';
    const vis = {
      logs: true, found: true, joists: true, floorEarth: true,
      chinkMain: done, gableLogs: upper, chinkGable: upper && done, ribs: upper,
      floorPuncheon: done, shutterOld: done,
      chimneyStone: stone, fireplaceStone: stone, chimneyStick: !stone, fireplaceClay: !stone,
      roofOld: upper, snowRoof: p === 'arrive' && upper,
      smokeStick: !stone && st.fire === 'lit', smokeStone: stone && st.fire === 'lit',
      snowInside: p === 'arrive',
    };
    for (const [k, v] of Object.entries(vis)) show(k, v);
    doorGroups.arrive.visible = dec;
    doorGroups.fitted.visible = done;
    LOG_TINT[p === 'farm' ? 'weathered' : 'fresh'].forEach((c, i) => M['log' + (i + 1)].color.setHex(c));
    M.end.color.setHex(p === 'farm' ? 0xc8b8a0 : 0xd8c4a4);
    rooms.apply(p, st.furniture === 'on');
    fire.apply(st.fire === 'lit', !stone);
    setting.apply(p);
    // ?debug=1&hide=name,name: hide parts by name (meshes and groups), to find a stray shape
    const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
    if (q && q.get('debug') === '1' && q.get('hide')) {
      const names = q.get('hide').split(',');
      root.traverse((o) => { if (names.some((n) => o.name && o.name.startsWith(n))) o.visible = false; });
    }
  };
  const FIRE = { arrive: 'out', evening: 'lit', winter: 'lit', farm: 'out' };
  const setFinish = (name, value) => {
    st[name] = value;
    let extra;
    if (name === 'period') { st.fire = FIRE[value]; extra = { fire: st.fire }; }
    apply();
    return extra;
  };
  const onCut = (on) => { cutOn = on; apply(); };

  // ---------------- where a visitor may stand: the one room, and through the door when it is open
  const inPen = (x, z, m = 0.45) => x > XI0 + m && x < XI1 - m && z > ZI0 + m && z < ZI1 - m;
  const blocked = (x, z) => {
    const p = st.period;
    if (x > XI1 - 0.9 && Math.abs(z) < 2.6) return true;                                  // the hearth
    if ((p === 'evening' || p === 'winter') && st.furniture === 'on' && x < -3.2 && z < -2.9) return true;   // the bed
    return false;
  };
  const canStand = (x, z, y, doorOpen) => {
    const fl = D.floor[st.period];
    if (inPen(x, z) && !blocked(x, z)) return fl;
    if (doorOpen && Math.abs(x - fd.x) < fd.half - 0.35 && z > ZI1 - 0.6 && z < Z1 + 0.6) return fl;
    return null;
  };

  // ---------------- the light: "When the evening came on, the fire was replenished" (WILLIAMS p. 75): the evening is
  // dusk outside, a low sun in the south-west, the sky deepening, the room lit by its fire (the viewer's atmosphere hook)
  const DUSK = { top: 0x1f2c46, horizon: 0xb4876e, fog: 0x6e6a70, cloudLight: 0.42, sun: [-150, 14, 70], sunColor: 0xff9256,
    sunIntensity: 0.75, hemi: 0.3, env: 0.32, exposure: 1.3, envIn: 0.18, exposureIn: 1.3 };
  const HAZE = { fog: 0xb3bec6 };                        // October: the far hills fade into the sky behind them, not to white like snow
  const atmosphere = () => (st.period === 'evening' ? DUSK : st.period === 'farm' ? HAZE : null);

  apply();
  const floors = [parts.floorPuncheon, parts.floorEarth, parts.snowInside].filter(Boolean);
  return { root, parts, materials: M, setFinish, onCut, doors, canStand, floors, state: st, atmosphere,
    noGroundPlane: true, groundAt: setting.groundAt };
}

// An axis-aligned box whose side faces keep the texture level (u round the box, v = height), for coursed masonry:
// Geo.box runs u along each face's longer edge, which stands the courses on end on a tall, narrow face.
function levelBox(g, key, [x0, y0, z0], [x1, y1, z1]) {
  const sides = [[[x0, z1], [x1, z1], V(0, 0, 1)], [[x1, z1], [x1, z0], V(1, 0, 0)], [[x1, z0], [x0, z0], V(0, 0, -1)], [[x0, z0], [x0, z1], V(-1, 0, 0)]];
  let u = x0 + z0;
  for (const [[ax, az], [bx, bz], n] of sides) {
    const L = Math.hypot(bx - ax, bz - az);
    g.quad(key, [V(ax, y0, az), V(bx, y0, bz), V(bx, y1, bz), V(ax, y1, az)], [[u, y0], [u + L, y0], [u + L, y1], [u, y1]], n);
    u += L;
  }
  g.quad(key, [V(x0, y1, z0), V(x1, y1, z0), V(x1, y1, z1), V(x0, y1, z1)], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], Y);
  g.quad(key, [V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1)], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], V(0, -1, 0));
}

// Moves one material key's triangles from geos[from] into a Geo of their own (geos[to]).
function splitKey(geos, from, key, to) {
  const g = geos[from];
  if (!g || !g.groups.has(key)) return;
  const n = new Geo();
  n.groups.set(key, g.groups.get(key));
  g.groups.delete(key);
  geos[to] = n;
}

// ------------------------------------------------------------------ the stone chimney and fireplace (PHOTO)
// A great stack of roughly squared sandstone outside the east gable: a firebox base about 6 ft 9 in. wide rising to
// shoulders at the eaves, then a stack standing clear of the gable to some 3 ft above the ridge, with a cap course
// (PHOTO 01, 07, 08). Inside, a stone face with a huge lintel stone, a board mantel shelf (PHOTO 12, 15).
function buildStoneChimney(g, f) {
  const C = D.chim, F = D.fire, x0 = X1, z = C.half, yb = D.grade - 0.6;
  // the base, round the firebox (open toward the room through the log wall)
  levelBox(g, 'stone', [x0, yb, -z], [C.x1, 0, z]);
  levelBox(g, 'stone', [x0, 0, -z], [C.x1, C.shoulder, -F.half]);
  levelBox(g, 'stone', [x0, 0, F.half], [C.x1, C.shoulder, z]);
  levelBox(g, 'stone', [F.back, 0, -F.half], [C.x1, C.shoulder, F.half]);
  levelBox(g, 'stone', [x0, F.top + 0.6, -F.half], [F.back, C.shoulder, F.half]);
  // the shoulders slope in to the stack
  for (const s of [-1, 1]) {
    const P = frameP(V(x0 + 0.35, 0, 0), V(0, 0, s), Y, V(1, 0, 0));
    slab(g, { front: 'stone' }, P, [[C.shalf, C.shoulder], [z, C.shoulder], [C.shalf, C.shoulder + 1.6]], { w0: 0, w1: C.x1 - x0 - 0.35 });
  }
  levelBox(g, 'stone', [x0 + 0.35, C.shoulder, -C.shalf], [C.x1, C.shoulder + 1.6, C.shalf]);
  levelBox(g, 'stone', [C.sx0, C.shoulder + 1.6, -C.shalf], [C.sx1, C.top - 0.4, C.shalf]);
  levelBox(g, 'stone', [C.sx0 - 0.15, C.top - 0.4, -C.shalf - 0.15], [C.sx1 + 0.15, C.top, C.shalf + 0.15]);    // cap course
  // inside: the stone face, the lintel stone, the firebox (sides, back, ceiling), the mantel shelf
  const xi = XI1 - 0.25;
  slab(f, { front: 'stoneIn' }, frameP(V(xi, 0, -F.face), V(0, 0, 1), Y, V(1, 0, 0)), rect(0, 2 * F.face, 0, F.mantel),
    { holes: [rect(F.face - F.half, F.face + F.half, 0, F.top).reverse()], w0: 0, w1: X1 - xi });
  f.box('lintel', [xi - 0.08, F.top, -F.half - 1.1], [xi + 0.2, F.top + 1.25, F.half + 1.0]);        // the great lintel stone
  for (const s of [-1, 1]) f.quad('soot', [V(X1, 0, s * F.half), V(F.back, 0, s * (F.half - 0.4)), V(F.back, F.top + 0.6, s * (F.half - 0.4)), V(X1, F.top + 0.6, s * F.half)],
    [[0, 0], [2, 0], [2, 3.6], [0, 3.6]], V(0, 0, -s));
  f.quad('soot', [V(F.back, 0, -F.half), V(F.back, 0, F.half), V(F.back, F.top + 0.6, F.half), V(F.back, F.top + 0.6, -F.half)], [[0, 0], [3.6, 0], [3.6, 3.6], [0, 3.6]], V(-1, 0, 0));
  f.quad('soot', [V(xi, F.top, -F.half), V(F.back, F.top + 0.6, -F.half), V(F.back, F.top + 0.6, F.half), V(xi, F.top, F.half)], [[0, 0], [2, 0], [2, 3.6], [0, 3.6]], V(0, -1, 0));
  f.box('stone', [xi, -0.05, -F.half], [F.back, 0.01, F.half]);                         // the firebox floor
  f.box('timberOld', [xi - 0.55, F.mantel, -F.face - 0.25], [xi + 0.02, F.mantel + 0.16, F.face + 0.25]);   // mantel shelf
}

// ------------------------------------------------------------------ the 1806 chimney of sticks and clay (GUESS)
// "A broad hearth was laid at each end of the house, and from the arches above the low chimneys were carried up with
// sticks and clay" (Williams, p. 20, of Smith's mother's cabin in Stockton's Valley). A firebox of logs daubed with
// clay, the stack of split sticks laid up like a crib and daubed inside and out, leaning a little from the gable and
// propped with a pole, so that it could be pushed away if it caught fire (the usual practice; GUESS).
function buildStickChimney(g, f, walls) {
  const F = D.fire, x0 = X1, yb = D.grade - 0.1;
  const fx1 = 13.0, fz = 3.0, ftop = 5.6;
  // the firebox crib: logs laid up three sides, daubed over with clay
  for (let v = yb, k = 0; v < ftop; v += 0.62, k++) {
    const r = 0.27;
    g.beam('pole', V(fx1, v + r, -fz - 0.3), V(fx1, v + r, fz + 0.3), 2 * r, 2 * r, { uvOff: [k * 1.7, 0] });
    for (const s of [-1, 1]) g.beam('pole', V(x0 - 0.1, v + r + 0.3, s * fz), V(fx1 + 0.35, v + r + 0.3, s * fz), 2 * r, 2 * r, { uvOff: [k * 2.3, 0] });
  }
  g.box('clay', [fx1 - 0.1, yb, -fz - 0.3], [fx1 + 0.2, ftop, fz + 0.3]);                // daubed over, outside
  for (const s of [-1, 1]) g.box('clay', [x0, yb, s > 0 ? fz - 0.14 : -fz - 0.2], [fx1 + 0.2, ftop, s > 0 ? fz + 0.2 : -fz + 0.14]);
  // the stack: a tapering crib of sticks, daubed (a square frustum)
  const levels = [[ftop, 10.75, 12.7, 2.4], [D.ridge + 1.2, 11.0, 12.3, 1.45]];
  const [[y0, a0, b0, h0], [y1, a1, b1, h1]] = levels;
  const lean = 0.35;                                                                     // leaning out at the top
  const P0 = [[a0, -h0], [b0, -h0], [b0, h0], [a0, h0]], P1 = [[a1 + lean, -h1], [b1 + lean, -h1], [b1 + lean, h1], [a1 + lean, h1]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, A0 = V(P0[i][0], y0, P0[i][1]), B0 = V(P0[j][0], y0, P0[j][1]), A1 = V(P1[i][0], y1, P1[i][1]), B1 = V(P1[j][0], y1, P1[j][1]);
    const n = new THREE.Vector3().subVectors(B0, A0).cross(new THREE.Vector3().subVectors(A1, A0)).normalize().negate();
    const L = A0.distanceTo(B0);
    g.quad('clay', [A0, B0, B1, A1], [[0, y0], [L, y0], [L, y1], [0, y1]], n);
  }
  // the sticks' ends at the corners, every course
  for (let y = y0 + 0.25; y < y1; y += 0.45) {
    const k = (y - y0) / (y1 - y0), a = a0 + (a1 + lean - a0) * k, b = b0 + (b1 + lean - b0) * k, h = h0 + (h1 - h0) * k;
    for (const s of [-1, 1]) g.box('pole', [a - 0.12, y - 0.08, s * h - 0.1], [b + 0.12, y + 0.08, s * h + 0.1]);
  }
  g.box('clay', [10.25, ftop - 0.2, -2.2], [12.9, ftop + 0.4, 2.2]);
  // the prop pole, leaning against the stack's east face
  g.beam('pole', V(16.5, D.grade, 0.4), V(12.5, 12.5, 0.2), 0.3, 0.3);
  // inside: the firebox lined with clay, the hearth of earth before it (no hearthstone)
  const xi = XI1;
  for (const s of [-1, 1]) f.quad('clayIn', [V(xi, D.floor.arrive, s * F.hole), V(fx1 - 0.3, D.floor.arrive, s * (F.hole - 0.6)), V(fx1 - 0.3, ftop - 0.3, s * (F.hole - 0.6)), V(xi, F.holeTop, s * F.hole)],
    [[0, 0], [3, 0], [3, 5], [0, 5]], V(0, 0, -s));
  f.quad('sootClay', [V(fx1 - 0.3, D.floor.arrive, -F.hole + 0.6), V(fx1 - 0.3, D.floor.arrive, F.hole - 0.6), V(fx1 - 0.3, ftop, F.hole - 0.6), V(fx1 - 0.3, ftop, -F.hole + 0.6)],
    [[0, 0], [4, 0], [4, 5], [0, 5]], V(-1, 0, 0));
  f.quad('clayIn', [V(xi, F.holeTop, -F.hole), V(fx1 - 0.3, ftop - 0.3, -F.hole + 0.6), V(fx1 - 0.3, ftop - 0.3, F.hole - 0.6), V(xi, F.holeTop, F.hole)],
    [[0, 0], [3, 0], [3, 5], [0, 5]], V(0, -1, 0));
  f.box('earth', [xi - 0.1, D.floor.arrive - 0.1, -F.hole], [fx1 - 0.3, D.floor.arrive + 0.02, F.hole]);
  void walls;
}

// ------------------------------------------------------------------ the 1806 roof (GUESS: the usual kind)
// Riven boards ("clap-boards", of which Smith found a pile in the woods: WILLIAMS p. 75) laid in courses on the ribs and
// held down by weight poles with short knees between them; no nails. This is the clapboard roof of the frontier cabin as
// John S. Williams describes his family's of 1800 in Ohio ("Our Cabin; or, Life in the Woods", American Pioneer, Oct.
// 1843): eave-bearers carrying the butting poles, the lowest course of clapboards resting against them, the trap logs of
// the gables carrying the ribs, weight poles laid on each course with knees between them. Williams of Smith's cabin
// names no roof; the "crevices" the snow drifted through were the undaubed walls'. The same whole roof in all three 1806
// views. Snow lies on it in December (arrive).
function buildRoofOld(G, rand) {
  const r = G('roofOld'), sn = G('snowRoof'), x0 = X0 - 1.1, x1 = X1 + 0.4, zE = Z1 + 1.2, th = 0.1;
  for (const s of [-1, 1]) {
    const S = V(0, D.pitch, -s).normalize();                    // up the slope
    const N = V(0, 1, s * D.pitch).normalize();                 // out of the roof
    const at = (x, l, d = 0) => V(x, topOld(zE), s * zE).addScaledVector(S, l).addScaledVector(N, d);
    const len = Math.hypot(zE, topOld(0) - topOld(zE)) + 0.25;
    // courses of boards, each about 2 ft 6 in. to the weather, the boards' butts a little uneven. Each course is two
    // thicknesses laid close, the upper boards over the joints of the lower, so that no light or rain comes through
    // (until 2026-11-25 the boards were laid with gaps between them, which showed as holes in the roof)
    for (let l = 0, c = 0; l < len; l += 2.3, c++) {
      const l1 = Math.min(len, l + 3.4);
      for (const k of [0, 1]) {
        const lift = k * 0.07;
        for (let x = x0 - (k ? 0.3 : 0) - (c % 2) * 0.17, w = 0; x < x1 - 0.02; x += w) {
          w = 0.5 + rand() * 0.25;
          const xa = Math.max(x0, x), xb = Math.min(x1, x + w) - 0.01;
          if (xb - xa < 0.08) continue;
          const b0 = l + rand() * 0.12, b1 = l + rand() * 0.12;
          const a0 = at(xa, b0, th * 1.5 + lift), a1 = at(xb, b1, th * 1.5 + lift);
          r.quad('clapRoof', [a0, a1, at(xb, l1, 0.02 + lift), at(xa, l1, 0.02 + lift)], [[xa, l], [xb, l], [xb, l1], [xa, l1]], N);
          r.quad('clapRoof', [a0, a1, at(xb, b1, 0), at(xa, b0, 0)], [[xa, 0], [xb, 0], [xb, 0.15], [xa, 0.15]], S.clone().negate());
        }
      }
      // the weight pole for this course, and its knees
      const lp = l + 2.6;
      if (lp < len - 0.4) {
        r.beam('pole', at(x0 - 0.2, lp, 0.32), at(x1 + 0.2, lp, 0.32), 0.42, 0.38, { up: N, uvOff: [rand() * 5, 0] });
        for (const x of [x0 + 1.5, 0, x1 - 1.5]) r.beam('pole', at(x, lp - 2.3 + 0.3, 0.3), at(x, lp - 0.25, 0.3), 0.25, 0.3, { up: N });
      }
    }
    r.quad('underOld', [at(x0, 0, 0), at(x1, 0, 0), at(x1, len, 0), at(x0, len, 0)], [[x0, 0], [x1, 0], [x1, len], [x0, len]], N.clone().negate());
    // the butting pole at the eave, the boards' first course resting against it
    r.beam('pole', at(x0 - 0.2, 0.1, 0.25), at(x1 + 0.2, 0.1, 0.25), 0.45, 0.42, { up: N });
    // December's snow, lying between the poles (arrive)
    sn.quad('snow', [at(x0 + 0.1, 0.05, 0.45), at(x1 - 0.1, 0.05, 0.45), at(x1 - 0.1, len - 0.1, 0.42), at(x0 + 0.1, len - 0.1, 0.42)], [[x0, 0], [x1, 0], [x1, len], [x0, len]], N);
    sn.quad('snow', [at(x0 + 0.1, 0.05, 0.1), at(x1 - 0.1, 0.05, 0.1), at(x1 - 0.1, 0.05, 0.45), at(x0 + 0.1, 0.05, 0.45)], [[x0, 0], [x1, 0], [x1, 0.4], [x0, 0.4]], S.clone().negate());
    for (const x of [x0 + 0.1, x1 - 0.1]) sn.quad('snow', [at(x, 0.05, 0.1), at(x, len - 0.1, 0.1), at(x, len - 0.1, 0.42), at(x, 0.05, 0.45)], [[0, 0], [len, 0], [len, 0.4], [0, 0.4]], V(Math.sign(x), 0, 0));
  }
  // the ridge: the top course of the windward (north) side stands past the ridge, as a comb
  r.box('clapRoof', [x0, topOld(0) + 0.05, -0.15], [x1, topOld(0) + 0.6, 0.02]);
}
