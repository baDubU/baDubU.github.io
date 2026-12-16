// The Alexander Campbell Mansion (Bethany, West Virginia; built in stages from before 1795 to 1840): the 3D model of the
// whole house, built in code.
//
// The house is laid out here in "house" coordinates read straight off the Historic American Buildings Survey drawings of
// 1980 (HABS WV-212): X feet east from the west wall of Strangers' Hall, Z feet south from its north wall, Y feet up from
// its floor. Everything is built in a group shifted by (-OX, 0, -OZ) so that the viewer's origin is near the middle of
// the house. Sources: sheet 2 (first floor plan), sheet 3 (second floor plan), sheet 4 (south elevation), sheet 5 (east
// elevation), sheet 6 (section A-A): HABS. What has changed since 1980, from recent photographs: PHOTO. GUESS: no source.
// No north or west elevations were drawn: those sides follow the plans (window places) and are otherwise GUESS.
// See planning/3d-models/campbell-mansion/MODEL-SPEC.md.
//
// Strangers' Hall, the west wing, is built in its own module (campbell-mansion-strangers-hall.js); until 2026-11-23 it
// was also a model of its own, now merged into this one.
import * as THREE from 'three';
import { V, Y, Geo, wall, slab, rect, frameP, PLAN, sashWindow, openingFrame, std, meshes, seeded } from '../kit.js';
import { buildWing, addTextures as addWingTextures, makeMaterials as wingMaterials, D as SH } from './campbell-mansion-strangers-hall.js';
import { addInteriorTextures, interiorMaterials, lineRooms, fittings, furnish, PERIODS, spans as spansC } from './campbell-mansion-interior.js';
import { buildGrounds, groundsMaterials, SURVEY_TREES } from './campbell-mansion-grounds.js';
import { buildStudy } from '../../study/study-model.js';
import { makeTextures as makeStudyTextures } from '../../study/study-textures.js';

const OX = 50, OZ = 4;                         // house coordinates of the viewer's origin
const MF = -2.3;                               // main first floor: 2'-6" below Strangers' Hall (HABS section; "UP" on the plan)
const UP = MF + 9.0;                           // second floor (HABS section: first floor 8'-6", second floor 17'-6")
const KF = -3.8;                               // kitchen wing floor: down a few steps from the hall ("DN", HABS plan); GUESS
const TOP2 = MF + 16.2;
// Strangers' Hall's door to the dining hall: its head just under the floor of the room above the dining hall, where HABS
// section A-A draws it (the dining hall's ceiling slopes up to it); the threshold at Strangers' Hall's floor runs through
// both walls (its own east wall and the dining hall's west wall, back to back on the plan); three steps below it
const SHD = { top: MF + 8.6, lining: 25.3, soffit: 27.8 };
const BF = MF - 8.6;                           // the cellar floor under the east part: the ground at the east end (HABS sheet 6)                        // top of the two-storey walls, under the cornice (HABS sheets 4, 5)

export const D = {
  // ground: level at Strangers' Hall, falling east about 1 in 8.5 (HABS sheets 4-6: the first floor is 8'-6" above the
  // ground at the east end)
  // Behind the house it also falls to the north-east, into the hollow round the kitchen wing's north end and east
  // gallery, where a full storey of basement shows (1991 HABS site plan, 1-ft contours: 845 ft passes the wing's
  // south-west corner, the ground drops about 8 ft to its north-east; PHOTO). Z defaults to the front of the house.
  // East of the house the hollow begins further south: the schoolhouse's footing stands about 3½ ft out of the ground on
  // its north side and less than 1 ft at its door (the site's mansion17.jpg; HABS photograph 1, 1979). The hollow stops
  // at -17; the ravine itself falls on to -24 (until 2026-11-23 the -17 also stopped the ravine, level from X 145)
  groundAt: (X, Z = 20) => {
    const base = X < 5 ? -0.5 : Math.max(-24, -0.5 - 0.118 * (X - 5));          // to the ravine east of the house (site plan)
    const zh = 8 - 4 * smooth((X - 85) / 10);
    return Math.min(base, Math.max(-17, base - 5.5 * smooth((-Z - zh) / 20) * smooth((X - 40) / 20)));
  },
  sh: { X: SH.LX, Z: SH.LZ },                  // Strangers' Hall's centre in house coordinates
  // the two-storey house: the "connector" over the west end of the dining hall, the west part of the main block (higher
  // roof) and the east part (lower, saltbox roof over the rooms behind the parlor) (HABS sheets 2-6)
  con: { X0: SH.LX * 2, X1: 40.9, Z0: 7.3, Z1: 19.6, ridge: MF + 19.4 },
  mw: { X0: 40.9, X1: 70.3, Z0: 7.3, Z1: 37.6, ridge: MF + 27.3, ridgeZ: 22.45 },
  me: { X0: 70.3, X1: 93.7, Z0: 7.3, Z1: 37.6, ridge: MF + 24.0, ridgeZ: 27.8, northWall: MF + 8.4 },
  eave: { Y: MF + 16.0, out: 1.0 },            // eave edge (HABS sheet 4)
  office: { X0: 24.7, X1: 35.4, Z0: -8.9, Z1: 7.3, top: MF + 15.0, ridge: MF + 21.0 },   // brick; two storeys (sheet 3); roof GUESS
  ca: { X0: 49.2, X1: 68.9, Z0: -10.0, Z1: 7.3, top: KF + 9.0, ridge: KF + 13.6 },          // the caretaker's apartment, frame
  kw: { X0: 45.4, X1: 62.9, Z0: -36.0, Z1: -10.0, top: KF + 8.2, ridge: KF + 13.5, roofX0: 44.6, roofX1: 71.0, eave: KF + 7.8 },  // brick kitchen wing
  kporch: { X0: 62.9, X1: 70.2, Z0: -35.8, Z1: -10.1 },
  terrace: { X0: 39.4, X1: 45.4, Z0: -18.0, Z1: -6.1 },
  passage: { X0: SH.LX * 2, X1: 40.9, Z0: 19.6, Z1: 38.2, floor: MF - 0.1, posts: [31.2, 39.8] },
  mporch: { X0: 53.9, X1: 79.6, Z0: 37.6, Z1: 45.4, posts: [55.3, 62.9, 70.5, 78.1], roof: MF + 9.6, steps: [54.6, 62.6] },
  win1: { half: 1.4, v0: MF + 2.9, v1: MF + 7.0 },   // main block windows, 2'-10" x 4'-1" (HABS sheets 4, 5)
  win2: { half: 1.4, v0: UP + 2.1, v1: UP + 5.6 },
  south1: [45.7, 52.2, 58.9, 75.1, 81.3, 87.9], south2: [44.4, 52.2, 58.9, 66.3, 74.6, 81.3, 87.9],   // HABS sheet 4
  front: { X: 67.5, half: 2.3, top: MF + 7.4 },      // the hall's double door (HABS plan, sheet 4)
  // chimneys above the roofs: [X, Z, top, width, depth, base]; the base just under the roof over the stack (the rooms'
  // chimney breasts are built with the rooms). The kitchen wing's north one rises inside its gable (mansion17.jpg)
  chimneys: [[41.9, 25.0, MF + 29.5, 2.2, 3.0, MF + 24.0], [92.6, 24.5, MF + 26.0, 2.2, 3.2, MF + 20.1], [32.1, 13.4, MF + 21.2, 1.8, 2.4, MF + 17.4],
    [69.4, 22.6, MF + 29.2, 1.6, 2.6, MF + 25.8], [54.3, -24.5, KF + 15.5, 3.0, 2.2, KF + 10.8], [57.0, -35.1, KF + 16.6, 2.4, 1.6, KF + 12.1]],
};
const H = D.groundAt;
function smooth(t) { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }
// a point in Strangers' Hall's own coordinates (feet from the middle of the wing, its parlor floor 0) in the viewer's
const shAt = (x, y, z) => [x + SH.LX - OX, y, z + SH.LZ - OZ];

export const CONFIG = {
  title: 'Alexander Campbell Mansion',
  file: 'alexander-campbell-mansion',
  stl: { scale: 150, header: 'Alexander Campbell Mansion, Bethany WV, 1:150, millimetres' },
  // Strangers' Hall on its own at 1:50, as its own page printed it until 2026-11-23: the ground falls about 2 ft under
  // the wing here, so everything below its west footing (1.1 ft under the floor) is pressed level for a flat base
  prints: { sh: { scale: 50, header: "Strangers' Hall, Campbell Mansion, Bethany WV (1840), 1:50, millimetres",
    file: 'strangers-hall-campbell-mansion', floor: -1.1 } },
  eye: 5.25,
  ground: H(OX),
  center: [0, 0, 0],
  fov: { out: 42, in: 66 },
  exposure: { out: 1.0, in: 1.3 },
  fog: [320, 1100],
  sky: { top: 0x8fb6dc, horizon: 0xdfe7e6 },
  sun: { pos: [-70, 120, 110], target: [0, 0, 5], box: 85, far: 420, mapSize: 4096, intensity: 2.7 },
  // the target may go out to the study (west) and the spring house (east), and south to the greenhouse foundation in
  // the front yard (until 2026-11-23 the box ended at x -60 and 50; widened again 2026-11-25)
  orbit: { min: 30, max: 260, polar: 1.5, box: [[-190, -25, -50], [115, 30, 90]], safe: 95, safeY: 14 },
  // a lamp in each room (house coordinates, moved to the viewer's), on when the visitor is inside
  inLights: [[12.3, 9, 21, 40], [12.3, 9, 9, 25], [36, MF + 7, 14, 30], [52, MF + 7, 14, 35], [52, MF + 7, 28, 40], [67.5, MF + 7, 30, 30],
    [67.5, MF + 7, 14, 22], [82, MF + 7, 28, 40], [85, MF + 7, 12.5, 22], [30, MF + 7, -1, 22], [59, KF + 7, -1, 30], [54, KF + 6.5, -16.5, 28],
    [54, KF + 6.5, -29, 24], [82, UP + 6, 27, 40], [67, UP + 6, 29, 22], [52, UP + 6, 27, 34], [50, UP + 6, 13, 26], [83, BF + 6.3, 25, 30]].map(([X, y, Z, i]) => [X - OX, y, Z - OZ, 0xfff1dc, i]),
  // the trees the 1991 survey drew near the house (campbell-mansion-grounds.js), and woods further out, off the road
  horizon: { hills: 1.7 },                     // the hills round Bethany (far woods: kit.js horizonWoods)
  trees: { n: 18, rMin: 175, rMax: 270, seed: 21, at: SURVEY_TREES.map(([X, Z, k, s]) => [X - OX, Z - OZ, k, s]),
    keep: (x, z) => Math.abs(z + OZ - (104 + 0.148 * (x + OX + 60))) > 20 },
  layers: { plaster: 2, brickW: 1, found: 1, fuBraid: -1, inGreenFloor: -1 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: [],
  views: {
    outside: { mode: 'out', pos: [-55, 22, 108], target: [-2, 3, 12] },
    inside: { mode: 'in', pos: [66.6 - OX, MF, 31.0 - OZ], yaw: 0, pitch: 2, door: 'front door' },
    parlor: { mode: 'in', pos: [75.5 - OX, MF, 34.5 - OZ], yaw: -60, pitch: 1 },
    dining: { mode: 'in', pos: [60.5 - OX, MF, 14.2 - OZ], yaw: 90, pitch: 1 },
    strangers: { mode: 'in', pos: [18.8 - OX, 0, 27.6 - OZ], yaw: 38, pitch: 3 },
    // Strangers' Hall's own views (its page's until 2026-11-23, in the wing's coordinates); the bay is there only in 1980
    shOutside: { mode: 'out', pos: shAt(-38, 12, 50), target: shAt(1, 7, 4) },
    shMantel: { mode: 'in', pos: shAt(0.2, 0, 8.0), yaw: 0, pitch: 5 },
    shBay: { mode: 'in', pos: shAt(-2.5, 0, 6.5), yaw: 90, pitch: 2, preset: '1980' },
    // the bedroom from its east end, toward the bed (its page stood in the north-west corner, where the bed is now)
    shBedroom: { mode: 'in', pos: shAt(9.0, 0, -7.5), yaw: 62, pitch: -4 },
    shPorch: { mode: 'in', pos: shAt(-8.5, -0.05, 18.6), yaw: -90, pitch: 2 },
    kitchen: { mode: 'in', pos: [54.0 - OX, KF, -12.5 - OZ], yaw: 0, pitch: 2 },
    clock: { mode: 'in', pos: [59.0 - OX, MF, 23.2 - OZ], yaw: 124, pitch: -5 },
    thomas: { mode: 'in', pos: [82.4 - OX, MF, 16.4 - OZ], yaw: -58, pitch: -5 },
    upstairs: { mode: 'in', pos: [73.4 - OX, UP, 19.8 - OZ], yaw: -128, pitch: -4 },
    cellar: { mode: 'in', pos: [75.0 - OX, BF, 23.5 - OZ], yaw: -85, pitch: -2, door: 'cellar door' },
    east: { mode: 'out', pos: [140 - OX, 10, 26 - OZ], target: [80 - OX, 2, 14 - OZ] },
    north: { mode: 'out', pos: [20 - OX, 26, -95 - OZ], target: [50 - OX, -2, -10 - OZ] },
    plan: { mode: 'out', pos: [0, 150, 0.5], target: [0, 0, 0], cut: true },
  },
  reveal: { period: 'roof', porch: 'out', shutters: 'out', chimney: 'roof', fence: 'out' },     // the furnishings' date (rooms) keeps the view
  hint: {},
};

function addTextures(T) {
  const { rng } = T.helpers;
  addWingTextures(T);
  addInteriorTextures(T);
  T.add('lattice', [256, 256, (ctx, W, Hh, seed) => {          // the 1980 porch skirt: diagonal lattice on shadow
    const r = rng(seed);
    ctx.fillStyle = '#2a2622'; ctx.fillRect(0, 0, W, Hh);
    ctx.strokeStyle = '#ece8de'; ctx.lineWidth = 14;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath(); ctx.moveTo(k * W / 2, 0); ctx.lineTo(k * W / 2 + Hh, Hh); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(k * W / 2 + W, 0); ctx.lineTo(k * W / 2 + W - Hh, Hh); ctx.stroke();
    }
    for (let i = 0; i < 400; i++) { ctx.fillStyle = `rgba(0,0,0,${r() * 0.08})`; ctx.fillRect(r() * W, r() * Hh, 3, 3); }
  }, [1.2, 1.2], 81]);
}

function makeMaterials(T) {
  const M = wingMaterials(T);
  return Object.assign(M, interiorMaterials(T), groundsMaterials(T, std), {
    brickW: std({ map: T.brickRed, color: 0xc49a88, roughness: 0.9 }),
    brickPaint: std({ map: T.brickPainted, color: 0xf6f3ec, roughness: 0.9 }),
    stoneW: std({ map: T.stone, color: 0xd2cabb, roughness: 0.85 }),
    stoneLime: std({ map: T.rubbleLime, color: 0xffffff, roughness: 0.9 }),     // whitewashed rubble, the stones showing through (PHOTO: the 2019 south front)
    lattice: std({ map: T.lattice, roughness: 0.9 }),
    stepGrey: std({ map: T.boardsGrey, color: 0xa4b0bc, roughness: 0.75 }),   // the front steps, painted blue-grey (2019 photograph; until 2026-11-23 bare pine)
    cloth: std({ color: 0xf4f2ec, roughness: 0.9 }),
    chair: std({ color: 0x1d1a17, roughness: 0.5 }),
    sideboard: std({ color: 0x4a2716, roughness: 0.45 }),
    oak: std({ map: T.floorOak, color: 0xb08d68, roughness: 0.6 }),
    timber: std({ map: T.timberDark, color: 0x9a8268, roughness: 0.85 }),
    ground: std({ map: T.grass, roughness: 1 }),
    gravel: std({ map: T.earth, color: 0xb8ad9a, roughness: 1 }),
    porchGrey: std({ color: 0x858d93, roughness: 0.75 }),                     // painted grey porch floor and steps (video 09)
    skirtDark: std({ color: 0x2b2927, roughness: 1 }),                        // the shadow behind the skirt's slats (video 09)
    paneDark: std({ color: 0x26323a, roughness: 0.15, metalness: 0.3 }),
  });
}

export function build(T) {
  addTextures(T);
  const M = makeMaterials(T);
  const root = new THREE.Group();
  root.name = 'Alexander Campbell Mansion';
  const house = new THREE.Group();
  house.position.set(-OX, 0, -OZ);
  root.add(house);
  // rooms: the furnishings' date (1866, 1979, today) or 'off'; cutaway: what "Roof off" shows (the first or second floor)
  const st = { period: 'today', porch: 'today', shutters: 'panelled', chimney: 'on', fence: 'today', furniture: 'on', rooms: 'today', cutaway: 'first', doors: 'open' };
  const geos = {};
  const G = (name) => geos[name] || (geos[name] = new Geo());
  const rand = seeded(5);
  const doors = [];
  const wallP = (O, T_, N) => frameP(O, T_, Y, N.clone().negate());

  // ---------------- Strangers' Hall, the west wing (campbell-mansion-strangers-hall.js), its east door open to the dining hall
  const wingGroup = new THREE.Group();
  wingGroup.position.set(SH.LX, 0, SH.LZ);
  house.add(wingGroup);
  const wing = buildWing(T, M, wingGroup, st, { prefix: 'sh ', eastOpen: true, ground: (x, z) => H(x + SH.LX, z + SH.LZ), eDoorH: SHD.top });

  // ---------------- walls. A wall is given by its outer face: from (X0, Z0) to (X1, Z1), the outside on the left
  // (looking from the start to the end); w goes in. Each storey separately, so that "Roof off" can lift the upper storey.
  const walls = [];
  const mkWall = (part, a, b, { v0, top, t = 0.6, outer = 'clap', inner = 'plaster', holes = [], ends = [0, 0], innerEnds = null, name = '' }) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const Tt = V((b[0] - a[0]) / L, 0, (b[1] - a[1]) / L), N = V(Tt.z, 0, -Tt.x);
    const O = V(a[0], 0, a[1]);
    const ie = innerEnds || [ends[0] ? t : 0, ends[1] ? t : 0];
    const P = wall(G(part), { O, T: Tt, N, t, outer: [0, L], inner: [ie[0], L - ie[1]], v0, top,
      holes: holes.map((h) => h.poly), k: { outer, inner, reveal: 'trim', top: 'trim' } });
    const w = { name, part, O, T: Tt, N, L, P, t, holes, outer, v0 };
    walls.push(w);
    return w;
  };
  const win = (u, d, kind = 'win') => ({ kind, u, d, poly: rect(u - d.half, u + d.half, d.v0, d.v1) });
  const door = (u, half, v0, top, kind = 'door') => ({ kind, u, half, v0, top, poly: rect(u - half, u + half, v0 - 0.05, top) });
  const at = (X0, X) => X - X0;                      // u along a wall that runs east from X0
  const atW = (X1, X) => X1 - X;                     // u along a wall that runs west from X1

  // --- the main block: south front (two storeys), east end (saltbox gable), west end of the south half, north side
  const { mw, me, con } = D;
  const southBase = Math.min(H(mw.X0), H(me.X1)) - 0.6;
  mkWall('walls', [me.X1, me.Z1], [mw.X0, me.Z1], { v0: MF - 0.3, top: UP, name: 'south1', ends: [1, 1],
    holes: [...D.south1.map((X) => win(atW(me.X1, X), D.win1)), door(atW(me.X1, D.front.X), D.front.half, MF, D.front.top, 'front')] });
  mkWall('upper', [me.X1, me.Z1], [mw.X0, me.Z1], { v0: UP, top: TOP2, name: 'south2', ends: [1, 1],
    holes: D.south2.map((X) => win(atW(me.X1, X), D.win2)) });
  // east end: the saltbox gable rises to the east part's ridge (HABS sheet 5)
  const eTop = (Z) => (Z >= me.ridgeZ ? me.ridge - (D.eave.Y + 0.6 - (me.ridge - 0.3)) * 0 - 0.74 * (Z - me.ridgeZ) - 0.3 : me.ridge - 0.70 * (me.ridgeZ - Z) - 0.3);
  const eastU = (Z) => Z - me.Z0;                    // the east wall runs south from the north-east corner
  mkWall('walls', [me.X1, me.Z0], [me.X1, me.Z1], { v0: MF - 0.3, top: UP, name: 'east1', ends: [1, 1],
    holes: [win(eastU(11.3), D.win1), win(eastU(33.3), D.win1)] });
  mkWall('upper', [me.X1, me.Z0], [me.X1, me.Z1], { v0: UP, name: 'east2', ends: [1, 1],
    top: [[0, Math.min(TOP2, eTop(me.Z0 + 0.0))], [eastU(me.ridgeZ), me.ridge - 0.3], [eastU(me.Z1), TOP2]].map(([u, v]) => [u, Math.min(v, Math.max(UP + 0.1, eTop(me.Z0 + u)))]),
    holes: [win(eastU(33.1), D.win2), win(eastU(18.7), D.win2), win(eastU(11.3), { half: 0.9, v0: UP + 1.0, v1: UP + 2.8 })] });
  // west wall of the main block's south half, facing the passage: a window into the west bedroom (HABS plan); the upper
  // storey and the gable above the connector's roof
  mkWall('walls', [mw.X0, mw.Z1], [mw.X0, con.Z1], { v0: MF - 0.3, top: UP, name: 'west1', ends: [1, 0],
    holes: [win(mw.Z1 - 32.0, D.win1)] });
  const wTop = (Z) => mw.ridge - 0.70 * Math.abs(Z - mw.ridgeZ) - 0.3;
  mkWall('upper', [mw.X0, mw.Z1], [mw.X0, mw.Z0], { v0: UP, name: 'west2', ends: [1, 1],
    top: [[0, TOP2], [mw.Z1 - mw.ridgeZ, mw.ridge - 0.3], [mw.Z1 - mw.Z0, TOP2]].map(([u, v]) => [u, Math.max(TOP2, Math.min(v, wTop(mw.Z1 - u)))]),
    holes: [win(mw.Z1 - 32.0, D.win2)] });
  // the east part's north wall: one storey, under the long slope of the saltbox roof
  mkWall('walls', [mw.X1, me.Z0], [me.X1, me.Z0], { v0: MF - 0.3, top: me.northWall, name: 'north-e', ends: [0, 1],
    holes: [win(at(mw.X1, 76.0), D.win1), win(at(mw.X1, 89.0), D.win1)] });
  // the north wall of the dining hall and the main block's west part (two storeys); the office and the caretaker's
  // apartment stand against it (HABS sheet 2)
  mkWall('walls', [con.X0, mw.Z0], [mw.X1, mw.Z0], { v0: MF - 0.3, top: UP, name: 'north1', t: 1.2, outer: 'brickW', ends: [0, 0],
    holes: [win(at(con.X0, 38.6), D.win1), door(at(con.X0, 28.8), 1.4, MF, MF + 7.0, 'office'), door(at(con.X0, 56.6), 1.5, MF, MF + 7.0, 'ca'),
      door(at(con.X0, 65.3), 1.4, MF, MF + 7.0, 'hallN')] });
  mkWall('upper', [con.X0, mw.Z0], [mw.X1, mw.Z0], { v0: UP, top: TOP2, name: 'north2', ends: [0, 0],
    holes: [win(at(con.X0, 38.0), D.win2), win(at(con.X0, 45.5), D.win2), door(at(con.X0, 28.8), 1.3, UP, UP + 6.4, 'office2')] });
  // the connector's south wall, over the passage: a door and a window to the dining hall below, two small windows above
  mkWall('walls', [mw.X0, con.Z1], [con.X0, con.Z1], { v0: MF - 0.3, top: UP, name: 'con-s', ends: [0, 0],
    holes: [door(atW(mw.X0, 29.3), 1.45, MF, MF + 6.8, 'passage'), win(atW(mw.X0, 36.2), { half: 1.6, v0: MF + 2.6, v1: MF + 7.0 })] });
  mkWall('upper', [mw.X0, con.Z1], [con.X0, con.Z1], { v0: UP, top: TOP2, name: 'con-s2', ends: [0, 0],
    holes: [win(atW(mw.X0, 29.0), { half: 1.2, v0: 11.1, v1: 13.2 }), win(atW(mw.X0, 36.0), { half: 1.2, v0: 11.1, v1: 13.2 })] });
  // above Strangers' Hall's roof, the connector's west end
  mkWall('upper', [con.X0 + 0.02, con.Z1], [con.X0 + 0.02, con.Z0], { v0: UP, name: 'con-w', ends: [0, 0],
    top: [[0, TOP2], [con.Z1 - (con.Z0 + con.Z1) / 2, con.ridge - 0.3], [con.Z1 - con.Z0, TOP2]] });

  // --- office (brick, two storeys), caretaker's apartment (frame), kitchen wing (brick): HABS sheets 2, 3, 5
  const { office: of, ca, kw } = D;
  const box4 = (part, B, opts, holes = {}) => {
    const sides = { s: [[B.X1, B.Z1], [B.X0, B.Z1]], w: [[B.X0, B.Z1], [B.X0, B.Z0]], n: [[B.X0, B.Z0], [B.X1, B.Z0]], e: [[B.X1, B.Z0], [B.X1, B.Z1]] };
    for (const k of opts.sides || 'swne') mkWall(part, sides[k][0], sides[k][1], { ...opts, holes: holes[k] || [], name: (opts.name || '') + k, ends: [1, 1] });
  };
  const ofW = { half: 1.3, v0: MF + 2.8, v1: MF + 7.0 };
  box4('walls', of, { v0: MF - 0.3, top: UP, t: 0.9, outer: 'brickW', sides: 'wne', name: 'office1' },
    { w: [win(of.Z1 - (-2.0), ofW)], e: [win((-2.0) - of.Z0, ofW)], n: [win(at(of.X0, 30.05), ofW)] });
  box4('upper', of, { v0: UP, top: of.top, t: 0.9, outer: 'brickW', sides: 'wne', name: 'office2' },
    { w: [win(of.Z1 - (-2.0), D.win2)], e: [win((-2.0) - of.Z0, D.win2)], n: [win(at(of.X0, 30.05), D.win2)] });
  const caW = { half: 1.45, v0: KF + 2.8, v1: KF + 7.3 };
  box4('walls', ca, { v0: KF - 0.3, top: ca.top, t: 0.55, sides: 'wne', name: 'ca' },
    { w: [win(ca.Z1 - 3.5, caW), win(ca.Z1 - (-5.0), caW)], e: [win((-4.5) - ca.Z0, caW), win(2.5 - ca.Z0, caW)], n: [door(at(ca.X0, 54.85), 1.3, KF, KF + 6.8, 'caKit2')] });
  const kW = { half: 1.4, v0: KF + 2.8, v1: KF + 7.0 };
  box4('walls', kw, { v0: KF - 0.3, top: kw.top, t: 1.0, outer: 'brickPaint', sides: 'wnes', name: 'kw' },
    { w: [win(kw.Z1 - (-30.0), kW), win(kw.Z1 - (-16.5), kW), door(kw.Z1 - (-12.6), 1.3, KF, KF + 6.8, 'terrace')],
      n: [win(at(kw.X0, 53.5), kW)],
      e: [door((-29.2) - kw.Z0, 1.3, KF, KF + 6.8, 'kpBed'), win((-24.5) - kw.Z0, kW), door((-15.4) - kw.Z0, 1.3, KF, KF + 6.8, 'kpKit'), win((-12.2) - kw.Z0, kW)],
      s: [door(atW(kw.X1, 54.85), 1.3, KF, KF + 6.8, 'caKit')] });

  // ---------------- interior partitions (first floor; HABS sheet 2)
  const part = (a, b, Yf, top, holes, t = 0.45, k = 'plaster') => mkWall('inner', a, b, { v0: Yf - 0.2, top, t, outer: k, inner: k, holes, ends: [0, 0] });
  const CEIL = MF + 8.4, KCEIL = KF + 7.6;
  part([63.2, 37.0], [63.2, 8.5], MF, CEIL, [door(37.0 - 28.9, 1.4, MF, MF + 7.0, 'hb'), door(37.0 - 15.6, 1.4, MF, MF + 7.0, 'hd')]);   // hall / west rooms
  part([71.4, 8.5], [71.4, 37.0], MF, CEIL, [door(28.9 - 8.5, 1.4, MF, MF + 7.0, 'hp'), door(10.0 - 8.5, 1.3, MF, MF + 7.0, 'hbath')]);   // hall / east rooms
  part([41.3, 19.6], [63.2, 19.6], MF, CEIL, [door(61.5 - 41.3, 1.3, MF, MF + 7.0, 'db')], 0.55);                                        // dining / west bedroom
  part([93.2, 17.8], [71.4, 17.8], MF, CEIL, [door(93.2 - 79.3, 1.3, MF, MF + 7.0, 'pn')]);   // the door to Thomas Campbell's room: HABS photo 7 (1979), plan                                                                                          // parlor / back rooms
  part([77.6, 8.0], [77.6, 17.8], MF, CEIL, [door(15.6 - 8.0, 1.2, MF, MF + 7.0, 'bb')]);                                               // bath / NE bedroom
  part([62.0, -22.7], [46.4, -22.7], KF, KCEIL, [door(62.0 - 59.9, 1.2, KF, KF + 6.8, 'kb'), { kind: 'open', u: 62.0 - 54.3, half: 2.5, v0: KF, top: KF + 4.2, poly: rect(62.0 - 56.8, 62.0 - 51.8, KF - 0.05, KF + 4.2) }]);   // the hearth's opening                                          // kitchen / north bedroom
  part([SHD.lining, 8.5], [SHD.lining, 19.6], MF, UP - 0.3, [door(SH.LZ + SH.eDoor.z - 8.5, SH.eDoor.half, 0, SHD.top, 'shDoor')], SHD.lining - SH.LX * 2);   // dining / Strangers' Hall: the dining hall's west wall, against Strangers' Hall's east wall (HABS plan)
  // ---------------- the second floor's partitions (HABS sheet 3, second floor plan): the room over the dining hall's west
  // end, the long north room, the south-west bedroom (with its own fireplace), the stair hall and the small room at the
  // top of the stairs, the east bedroom (the students' room) and the garret under the saltbox roof behind it
  const UCEIL = TOP2 - 0.6;
  const part2 = (a, b, holes, t = 0.4) => mkWall('inner2', a, b, { v0: UP - 0.05, top: UCEIL, t, outer: 'plaster', inner: 'plaster', holes, ends: [0, 0] });
  const d2 = (u, half = 1.3) => door(u, half, UP, UP + 6.4, 'in2');
  part2([41.35, 7.9], [41.35, 19.6], [d2(16.0 - 7.9)]);                       // west room / north room
  part2([41.5, 18.0], [63.0, 18.0], []);                                       // north room / south-west bedroom
  part2([63.0, 37.0], [63.0, 7.9], [d2(37.0 - 15.6), d2(37.0 - 22.5)]);       // the stair hall's west side
  part2([63.4, 24.0], [70.95, 24.0], [d2(66.6 - 63.4, 1.25)]);                 // stair hall / the small room
  part2([71.4, 7.9], [71.4, 37.0], [d2(22.6 - 7.9)], 0.45);                    // stair hall / east part
  part2([71.4, 17.0], [93.1, 17.0], [d2(77.2 - 71.4, 1.2)]);                   // the students' room / garret

  // ---------------- doors, windows and their trim
  for (const w of walls) for (const h of w.holes) {
    if (h.kind === 'open') continue;                  // a plain opening (the kitchen hearth's): no frame, no leaf
    const U = w.part === 'upper' || w.part === 'inner2' ? 'up ' : '';        // upper-storey windows lift off with their walls ("Roof off")
    if (h.kind === 'win') {
      const d = h.d, u0 = h.u - d.half, u1 = h.u + d.half, isBrick = w.outer === 'brickW' || w.outer === 'brickPaint';
      openingFrame(G(U + 'trimOut'), 'trim', w.P, u0, u1, d.v0, d.v1, w.t, { b: 0.13, face: isBrick ? 0 : 0.38, proud: 0.03 });
      const small = d.v1 - d.v0 < 2.5;
      sashWindow(G(U + 'sash80'), G(U + 'glass'), w.P, u0 + 0.13, u1 - 0.13, d.v0 + 0.13, d.v1 - 0.13, w.t * 0.35, { cols: small ? 2 : 2, rows: small ? 2 : 2, frame: 0.1, rails: [1] });
      sashWindow(G(U + 'sashNow'), null, w.P, u0 + 0.13, u1 - 0.13, d.v0 + 0.13, d.v1 - 0.13, w.t * 0.35, { cols: small ? 2 : 3, rows: small ? 2 : 4, frame: 0.1, bar: 0.04, rails: small ? [1] : [2] });
      slab(G(U + 'trimOut'), { front: isBrick ? 'stoneW' : 'trim' }, w.P, rect(u0 - 0.2, u1 + 0.2, d.v0 - 0.16, d.v0), { w0: -0.2, w1: 0.05 });
      slab(G(U + 'trimIn'), { front: 'trimIn' }, w.P, rect(u0 - 0.1, u1 + 0.1, d.v0 - 0.08, d.v0), { w0: w.t - 0.15, w1: w.t + 0.15 });
      if (isBrick) slab(G(U + 'trimOut'), { front: 'stoneW' }, w.P, rect(u0 - 0.3, u1 + 0.3, d.v1, d.v1 + 0.45), { w0: -0.04, w1: 0.3 });   // lintel GUESS
      if (w.part !== 'inner' && !small && !isBrick) {          // shutters, open against the wall: louvred 1980, panelled today
        for (const s of [-1, 1]) {
          const ua = s < 0 ? u0 - 0.38 - d.half : u1 + 0.38, ub = ua + d.half, wv = -0.1;
          slab(G(U + 'shut80'), { front: 'shutter80' }, w.P, rect(ua, ub, d.v0, d.v1), { w0: wv - 0.08, w1: wv });
          for (let v = d.v0 + 0.3; v < d.v1 - 0.25; v += 0.2) slab(G(U + 'shut80'), { front: 'shutter80' }, w.P, rect(ua + 0.12, ub - 0.12, v, v + 0.07), { w0: wv - 0.14, w1: wv - 0.08 });
          slab(G(U + 'shutNow'), { front: 'shutter' }, w.P, rect(ua, ub, d.v0, d.v1), { w0: wv - 0.08, w1: wv });
          for (const [c0, c1] of [[d.v0 + 0.3, (d.v0 + d.v1) / 2 - 0.15], [(d.v0 + d.v1) / 2 + 0.15, d.v1 - 0.3]]) slab(G(U + 'shutNow'), { front: 'shutter' }, w.P, rect(ua + 0.15, ub - 0.15, c0, c1), { w0: wv - 0.12, w1: wv - 0.08 });
        }
      }
    } else {
      const u0 = h.u - h.half, u1 = h.u + h.half;
      const ext = !/^inner/.test(w.part);
      openingFrame(G(U + (ext ? 'trimOut' : 'trimIn')), ext ? 'trim' : 'trimIn', w.P, u0, u1, h.v0, h.top, w.t, { b: 0.12, face: 0, sill: false, proud: 0.02 });
      // casings; Strangers' Hall's door has them on the dining hall's face only (its own wall carries the other), the head
      // stopping at the sloped ceiling
      const sh = h.kind === 'shDoor', hc = sh ? UP - 0.3 : h.top + 0.35;
      for (const r of [rect(u0 - 0.35, u0, h.v0, hc), rect(u1, u1 + 0.35, h.v0, hc), rect(u0, u1, h.top, hc)]) {
        if (!sh) slab(G(U + 'trimIn'), { front: 'trimIn' }, w.P, r, { w0: w.t, w1: w.t + 0.06 });
        if (!ext) slab(G(U + 'trimIn'), { front: 'trimIn' }, w.P, r, { w0: -0.06, w1: 0 });
      }
      if (h.kind === 'front') continue;                  // the front door is hung below
      // the doors between rooms stand open, or are shut with the "Inside doors" switch; outside doors are shut (the
      // visitor goes in at the front door). Shut or open, the visitor still walks through (the switch is a view).
      const leafW = u1 - u0 - 0.24, leafH = h.top - h.v0 - 0.12;
      if (h.kind === 'shDoor') continue;                   // Strangers' Hall's own door hangs on its side
      const open = !ext || ['office', 'ca', 'hallN', 'caKit', 'caKit2', 'passage'].includes(h.kind);
      const hinge = w.P(u0 + 0.12, h.v0, w.t - 0.1);
      // the leaf: from the hinge along the wall (shut), or square to it into the room (open)
      const leaf = (g, isOpen) => {
        const Pd = frameP(hinge, isOpen ? w.N.clone().negate() : w.T.clone(), Y, isOpen ? w.T.clone() : w.N.clone().negate());
        slab(g, { front: 'door' }, Pd, rect(0, leafW, 0, leafH), { w0: -0.08, w1: 0.08, recesses: [{ poly: rect(0.3, leafW - 0.3, 0.5, leafH / 2 - 0.2), depth: 0.03 }, { poly: rect(0.3, leafW - 0.3, leafH / 2 + 0.2, leafH - 0.4), depth: 0.03 }] });
      };
      if (!open) { leaf(G(U + 'doorsOut'), false); continue; }
      leaf(G(U + 'doorsOpen'), true);
      leaf(G(U + 'doorsShut'), false);
    }
  }
  // the front door: a pair of leaves; the viewer swings them together
  {
    const w = walls.find((x) => x.name === 'south1'), u = atW(me.X1, D.front.X), hw = D.front.half;
    const leaf = (sign) => {
      const g = new Geo(), Wd = hw - 0.14, Hh = D.front.top - MF - 0.14;
      const P = frameP(V(0, 0, 0), V(1, 0, 0), Y, V(0, 0, 1));
      slab(g, { front: 'door', back: 'door', side: 'door' }, P, rect(0, Wd, 0, Hh), { w0: -0.08, w1: 0.08,
        recesses: [rect(0.25, Wd - 0.25, 0.5, 3.0), rect(0.25, Wd - 0.25, 3.4, Hh - 0.4)].map((poly) => ({ poly, depth: 0.03 })) });
      const m = g.mesh(M, `front door leaf ${sign}`);
      m.castShadow = m.receiveShadow = true;
      const wrap = new THREE.Group();
      const hingeU = sign < 0 ? u - hw + 0.12 : u + hw - 0.12;
      wrap.position.copy(w.P(hingeU, MF + 0.02, w.t - 0.15));
      const Dh = sign < 0 ? w.T.clone() : w.T.clone().negate();
      wrap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Dh, Y, Dh.clone().cross(Y).normalize()));
      const pivot = new THREE.Group();
      wrap.add(pivot); pivot.add(m); house.add(wrap);
      return { pivot, out: Dh.clone().cross(Y).dot(w.N) > 0 ? 1 : -1 };
    };
    const L = leaf(-1), R = leaf(1);
    const cb = L.pivot.rotation._onChangeCallback;          // turning the left leaf turns the right one the other way
    L.pivot.rotation._onChange(() => { cb(); R.pivot.rotation.y = L.pivot.rotation.y * L.out * R.out; });
    const c = wv(D.front.X, me.Z1);
    doors.push({ id: 'front door', pivot: L.pivot, sign: L.out > 0 ? 1 : -1, open: 1.55,
      route: { out: [c.x, MF + 0.0, c.z + 16], mid: [c.x, MF, c.z - 0.3], in: [c.x, MF, c.z - 4] },
      hit: (p) => Math.abs(p.x - c.x) < hw && Math.abs(p.z - c.z) < 0.9 && p.y > MF - 0.2 && p.y < D.front.top });
  }
  function wv(X, Z) { return { x: X - OX, z: Z - OZ }; }

  // ---------------- floors, ceilings (first floor), the second floor and its rooms, the attic floor
  const rooms = [
    { id: 'dining', r: [25.3, 63.2, 8.5, 19.6], y: MF, ceil: CEIL },
    { id: 'westBed', r: [41.5, 63.2, 19.6, 37.0], y: MF, ceil: CEIL },
    { id: 'hall', r: [63.2, 71.4, 8.5, 37.0], y: MF, ceil: CEIL },
    { id: 'parlor', r: [71.4, 93.1, 17.8, 37.0], y: MF, ceil: CEIL },
    { id: 'bath', r: [71.4, 77.6, 8.0, 17.8], y: MF, ceil: CEIL },
    { id: 'neBed', r: [77.6, 93.1, 8.0, 17.8], y: MF, ceil: CEIL },
    { id: 'office', r: [25.6, 34.5, -8.0, 6.1], y: MF, ceil: CEIL },
    { id: 'ca', r: [49.75, 68.35, -9.45, 6.1], y: KF, ceil: KCEIL + 0.8 },
    { id: 'kitchen', r: [46.4, 61.9, -22.7, -11.0], y: KF, ceil: KCEIL },
    { id: 'northBed', r: [46.4, 61.9, -35.0, -22.7], y: KF, ceil: KCEIL },
  ].map((rm) => ({ ...rm, lvl: 1 }));
  // the second floor's rooms (HABS sheet 3; sizes as marked there): r is the room's inside
  const rooms2 = [
    { id: 'upWest', r: [25.1, 40.95, 7.9, 19.0] }, { id: 'upOffice', r: [25.6, 34.5, -8.0, 6.1] },
    { id: 'upNorth', r: [41.35, 63.0, 7.9, 18.0] }, { id: 'upSW', r: [41.5, 63.0, 18.4, 37.0] },
    { id: 'upHall', r: [63.4, 70.95, 7.9, 24.0] }, { id: 'upNurse', r: [63.4, 70.95, 24.4, 37.0] },
    { id: 'upEast', r: [71.4, 93.1, 17.4, 37.0] }, { id: 'upGarret', r: [71.4, 93.1, 7.9, 17.0] },
  ].map((rm) => ({ ...rm, y: UP, ceil: UCEIL, lvl: 2 }));
  // the stair (HABS sheets 2, 3): a flight up the east side of the hall to a landing across its north end, then two
  // steps back south along the west side to the second floor. 13 risers; the landing clears the north door
  const ST = { x0: 67.5, x1: 70.9, zb: 19.8, tread: 0.84, rise: (UP - MF) / 13, wx0: 63.65, wx1: 66.4, zl: 8.5 };
  ST.zt = ST.zb - 11 * ST.tread; ST.land = MF + 11 * ST.rise; ST.zu = ST.zt + 2 * ST.tread;
  // the attic stair: GUESS, drawn only as a dotted outline. HABS sheet 3 draws its foot at "UP" by the stairwell and
  // winders turning north at X 68.0-71.0, Z 14.4-17.2, which lies over the main stair's lower flight (sheet 2) with about
  // 4 1/2 ft of headroom under it, so one of the drawings is wrong. The outline is the usual answer, a stair stacked above
  // the main flight: from the upper hall's floor south of the stairwell north over the flight to the attic, 2 ft 6 in.
  // wide (clear of the gable wall above), 10 risers of 8 in. on 9 in. treads, through sheet 3's square
  const AS = { x0: ST.x0, x1: 70.05, zs: 21.0, tread: 0.75, n: 10 };
  AS.rise = (TOP2 - 0.4 - UP) / AS.n; AS.ztop = AS.zs - (AS.n - 1) * AS.tread;
  const well = [[63.4, 7.9], [70.95, 7.9], [70.95, ST.zb], [66.4, ST.zb], [66.4, ST.zu], [63.4, ST.zu]];   // the opening
  for (const rm of rooms) {
    const [x0, x1, z0, z1] = rm.r;
    const fk = rm.id === 'ca' ? 'floor' : ['kitchen', 'northBed'].includes(rm.id) ? 'inBrick' : 'inWideOak';
    slab(G('floors'), { front: fk, back: fk, side: 'trim' }, PLAN, rect(x0 - 0.2, x1 + 0.2, z0 - 0.2, z1 + 0.2), { w0: rm.y - 0.25, w1: rm.y, front: false });
    if (rm.id === 'hall') {                                       // the hall's ceiling, round the stairwell
      for (const r of [rect(x0, x1, ST.zb, z1), rect(x0, 66.4, ST.zu, ST.zb)]) slab(G('ceilings'), { front: 'ceil', back: 'floor', side: 'trimIn' }, PLAN, r, { w0: rm.ceil, w1: rm.ceil + 0.3, sides: false });
      continue;
    }
    if (rm.id === 'dining') {                                     // sloping up at the west end to Strangers' Hall's door head
      const a = V(x0, UP - 0.3, z0), b = V(x0, UP - 0.3, z1), c = V(SHD.soffit, rm.ceil, z1), d = V(SHD.soffit, rm.ceil, z0);
      const n = new THREE.Vector3(rm.ceil - (UP - 0.3), -(SHD.soffit - x0), 0).normalize();
      G('ceilings').quad('ceil', [a, b, c, d], [[z0, 0], [z1, 0], [z1, 2.5], [z0, 2.5]], n);
      G('ceilings').quad('floor', [a, b, c, d].map((p) => p.clone().addScaledVector(n, -0.05)), [[z0, 0], [z1, 0], [z1, 2.5], [z0, 2.5]], n.clone().negate());
      slab(G('ceilings'), { front: 'ceil', back: 'floor', side: 'trimIn' }, PLAN, rect(SHD.soffit, x1, z0, z1), { w0: rm.ceil, w1: rm.ceil + 0.3, sides: false });
      continue;
    }
    slab(G('ceilings'), { front: rm.id === 'parlor' ? 'inBoardWhite' : 'ceil', back: 'floor', side: 'trimIn' }, PLAN, rect(x0, x1, z0, z1), { w0: rm.ceil, w1: rm.ceil + 0.3, sides: false });
  }
  // the museum room's floor is painted green today (PHOTO "Toward Kitchen Area")
  slab(G('1lin today'), { front: 'inGreenFloor' }, PLAN, rect(49.75, 68.35, -9.45, 6.1), { w0: KF + 0.004, w1: KF + 0.006, front: false, sides: false });
  // the second floor, with the stairwell
  slab(G('floor2'), { front: 'ceil', back: 'inWideOak' }, PLAN, rect(con.X0, mw.X0, con.Z0, con.Z1), { w0: UP - 0.3, w1: UP, sides: false });
  slab(G('floor2'), { front: 'ceil', back: 'inWideOak' }, PLAN, rect(mw.X0, me.X1, mw.Z0, me.Z1), { w0: UP - 0.3, w1: UP, sides: false, holes: [well] });
  slab(G('floor2'), { front: 'ceil', back: 'inWideOak' }, PLAN, rect(of.X0, of.X1, of.Z0, of.Z1), { w0: UP - 0.3, w1: UP, sides: false });
  // the attic floors. Over the east part only where its saltbox roof is above them: the north slope comes down to the
  // first-floor ceiling, and a full slab poked out through it as a board deck (seen from the East view)
  const atticY = TOP2 - 0.4, eZn = mw.Z0 - D.eave.out, eYn = me.northWall + 0.4, eP = (me.ridge - eYn) / (me.ridgeZ - eZn);
  const eAtticZ0 = eZn + (atticY + 0.6 - eYn) / eP;
  for (const r of [rect(con.X0, mw.X0, con.Z0, con.Z1), rect(mw.X0, mw.X1, mw.Z0, me.Z1), rect(mw.X1, me.X1, eAtticZ0, me.Z1)]) {
    slab(G('attic'), { front: 'ceil', back: 'roofUnder' }, PLAN, r, { w0: atticY - 0.2, w1: atticY, sides: false });
  }
  // the rooms' wall finishes for each date, and the fixed fittings
  lineRooms(G, walls, [...rooms, ...rooms2.filter((rm) => rm.id !== 'upGarret')]);
  fittings(G, { MF });

  // ---------------- the stair: treads on solid strings, a landing, balusters and rails (HABS sheets 2, 3)
  {
    const g = G('stair'), { x0, x1, zb, tread, rise } = ST;
    for (let i = 0; i < 11; i++) g.box('inWideOak', [x0, MF, zb - tread * (i + 1)], [x1, MF + rise * (i + 1), zb - tread * i + 0.05]);
    g.box('inWideOak', [ST.wx0, ST.land - 0.5, ST.zl], [x1, ST.land, ST.zt + 0.05]);                        // the landing
    for (let i = 0; i < 2; i++) g.box('inWideOak', [ST.wx0, ST.land - 0.5, ST.zt + tread * i - 0.05], [ST.wx1, ST.land + rise * (i + 1), ST.zt + tread * (i + 1)]);
    const r = G('stairRail'), xr = x0 - 0.06;
    r.beam('rosewood', V(xr, MF + 3.0, zb + 0.3), V(xr, ST.land + 3.0, ST.zt), 0.18, 0.2);                   // the handrail
    for (let i = 0; i <= 11; i++) { const z = zb - tread * i + 0.2; r.box('trimIn', [xr - 0.05, MF + rise * i, z - 0.05], [xr + 0.05, MF + rise * i + 2.9, z + 0.05]); }
    r.box('rosewood', [xr - 0.18, MF, zb + 0.15], [xr + 0.18, MF + 3.7, zb + 0.5]);                              // newel
    // round the stairwell on the second floor
    const r2 = G('stairRail2');
    for (const [a, b] of [[[66.35, ST.zu], [66.35, zb]], [[66.35, zb], [70.95, zb]]]) {
      r2.beam('rosewood', V(a[0], UP + 2.9, a[1]), V(b[0], UP + 2.9, b[1]), 0.18, 0.2);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let s = 0; s <= L; s += 0.42) { const x = a[0] + (b[0] - a[0]) * s / L, z = a[1] + (b[1] - a[1]) * s / L; r2.box('trimIn', [x - 0.05, UP, z - 0.05], [x + 0.05, UP + 2.85, z + 0.05]); }
    }
    r2.box('rosewood', [66.17, UP, zb - 0.18], [66.53, UP + 3.4, zb + 0.18]);
    for (let k = 0; k < 3; k++) {                                // three steps down from the hall's north door
      const zz = 7.3 - 0.1 - (k + 1) * 0.9;
      g.box('inWideOak', [64.0, KF, zz], [66.7, MF - (k + 1) * (MF - KF) / 3.5, zz + 0.9]);
    }
    // up into Strangers' Hall: four risers of about 7 in., three steps in the dining hall and the threshold, which runs at
    // Strangers' Hall's floor through both walls (HABS plan and section A-A)
    const zc = SH.LZ + SH.eDoor.z;
    for (let k = 0; k < 3; k++) g.box('inWideOak', [SHD.lining + k * 0.95, MF, zc - 1.5], [SHD.lining + (k + 1) * 0.95, MF * (k + 1) / 4, zc + 1.5]);
    g.box('inWideOak', [SH.LX * 2 - SH.t + 0.02, MF / 4, zc - SH.eDoor.half], [SHD.lining + 0.03, 0, zc + SH.eDoor.half]);
  }

  // ---------------- fireplaces: the chimney masses on the plan, each with a mantel (HABS sheet 2); mantels GUESS
  const fireplace = (X0, X1, Z0, Z1, face, yf, ceil, mw_ = 5.2, wide = 0, noMantel = false) => {
    const g = G('fireplaces');
    if (!(wide && face === 's')) g.box('plaster', [X0, yf, Z0], [X1, ceil, Z1]);
    const n = { w: V(-1, 0, 0), e: V(1, 0, 0), n: V(0, 0, -1), s: V(0, 0, 1) }[face];
    const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
    const fx = face === 'w' ? X0 : face === 'e' ? X1 : cx, fz = face === 'n' ? Z0 : face === 's' ? Z1 : cz;
    const along = V(-n.z, 0, n.x);
    const P = frameP(V(fx, yf, fz), along, Y, n.clone().negate());
    if (wide) {                                         // a cooking hearth: a wide, tall opening and a plain lintel
      if (face === 's') {                                // the opening goes back 2.4 ft into the mass: brick jambs and back
        const a = cx - wide / 2, b = cx + wide / 2, d = Z1 - 2.4;
        g.box('plaster', [X0, yf, Z0], [a - 0.6, ceil, Z1]);
        g.box('plaster', [b + 0.6, yf, Z0], [X1, ceil, Z1]);
        g.box('plaster', [a - 0.6, yf + 4.2, Z0], [b + 0.6, ceil, Z1]);
        g.box('plaster', [a, yf, Z0], [b, yf + 4.2, d]);
        g.box('brickW', [a - 0.6, yf, d], [a, yf + 4.2, Z1]);
        g.box('brickW', [b, yf, d], [b + 0.6, yf + 4.2, Z1]);
        g.box('firebox', [a, yf, d - 0.02], [b, yf + 4.2, d]);
        g.box('firebox', [a, yf + 4.18, d], [b, yf + 4.2, Z1]);
        g.box('inBrick', [a, yf, d], [b, yf + 0.06, Z1]);
      } else slab(g, { front: 'firebox' }, P, rect(-wide / 2, wide / 2, 0, 4.2), { w0: -0.01, w1: 0.6 });
      slab(g, { front: 'timber' }, P, rect(-wide / 2 - 0.5, wide / 2 + 0.5, 4.2, 4.9), { w0: -0.2, w1: 0 });
      slab(g, { front: 'hearth' }, frameP(V(fx, yf, fz), along, n, Y), rect(-wide / 2 - 0.4, wide / 2 + 0.4, 0, 2.2), { w0: 0, w1: 0.06 });
      return;
    }
    slab(g, { front: 'firebox' }, P, rect(-1.3, 1.3, 0, 2.8), { w0: -0.01, w1: 0.6 });
    if (noMantel) { slab(g, { front: 'hearth' }, frameP(V(fx, yf, fz), along, n, Y), rect(-mw_ / 2 + 0.2, mw_ / 2 - 0.2, 0, 1.5), { w0: 0, w1: 0.05 }); return; }
    for (const [a, b] of [[-mw_ / 2, -mw_ / 2 + 0.5], [mw_ / 2 - 0.5, mw_ / 2]]) slab(g, { front: 'trimIn' }, P, rect(a, b, 0, 4.0), { w0: -0.25, w1: 0 });
    slab(g, { front: 'trimIn' }, P, rect(-mw_ / 2, mw_ / 2, 3.4, 4.0), { w0: -0.22, w1: 0 });
    slab(g, { front: 'trimIn' }, P, rect(-mw_ / 2 - 0.2, mw_ / 2 + 0.2, 4.0, 4.15), { w0: -0.5, w1: 0 });
    slab(g, { front: 'hearth' }, frameP(V(fx, yf, fz), along, n, Y), rect(-mw_ / 2 + 0.2, mw_ / 2 - 0.2, 0, 1.5), { w0: 0, w1: 0.05 });
  };
  fireplace(89.1, 93.2, 20.8, 28.1, 'w', MF, CEIL, 6.0, 0, true);            // parlor, east wall
  fireplace(41.5, 43.9, 22.0, 27.6, 'e', MF, CEIL, 5.6);            // west bedroom, west wall
  fireplace(80.5, 85.0, 8.0, 9.6, 's', MF, CEIL, 4.6);              // NE bedroom, north wall
  fireplace(50.6, 58.0, -26.1, -22.7, 's', KF, KCEIL, 7.0, 5.0);    // kitchen: the cooking hearth (GUESS: faces the kitchen)
  fireplace(30.6, 33.6, 7.3, 8.6, 's', MF, CEIL, 4.4);
  // upstairs (HABS sheet 3): the south-west bedroom's fireplace; the students' room's chimney is bare stone (PHOTO)
  {
    const g0 = geos.fireplaces;
    geos.fireplaces = G('up fireplaces');
    fireplace(41.5, 43.4, 21.3, 26.6, 'e', UP, UCEIL, 4.6);
    geos.fireplaces = g0;
    G('up fireplaces').box('found', [89.9, UP, 19.5], [93.15, UCEIL, 27.0]);
    G('up fireplaces').box('firebox', [89.88, UP, 22.0], [89.92, UP + 2.6, 24.6]);
  }              // dining hall, at the connector's chimney (GUESS)

  // ---------------- roofs: standing-seam metal (HABS material notes), red (PHOTO)
  const rf = (pts, E, edges = [0]) => roofQuad(G('roof'), pts, E, 0.3, edges);
  const eY = D.eave.Y, eo = D.eave.out;
  {
    // main block, west part: ridge east-west (HABS sheets 4-6)
    const zs = me.Z1 + eo, zn = mw.Z0 - eo, x0 = mw.X0 - 0.4, x1 = mw.X1;
    const ridgeY = mw.ridge, pS = (ridgeY - eY) / (zs - mw.ridgeZ), yN = ridgeY - pS * (mw.ridgeZ - zn);
    rf([V(x0, eY, zs), V(x1, eY, zs), V(x1, ridgeY, mw.ridgeZ), V(x0, ridgeY, mw.ridgeZ)], V(1, 0, 0), [0, 3]);
    // the north slope runs on past the east gable as a verge, with a board along its edge: the gable stands clear of the
    // east part's roof all the way down this side (sheet 5)
    const xv = x1 + 0.6;
    rf([V(xv, yN, zn), V(x0, yN, zn), V(x0, ridgeY, mw.ridgeZ), V(xv, ridgeY, mw.ridgeZ)], V(1, 0, 0), [0, 1, 3]);
    // and the south slope's verge, down to where the east part's roof rises above it
    const zv = 27.3, yv = ridgeY - pS * (zv - mw.ridgeZ);
    rf([V(x1 - 0.02, yv, zv), V(xv, yv, zv), V(xv, ridgeY, mw.ridgeZ), V(x1 - 0.02, ridgeY, mw.ridgeZ)], V(1, 0, 0), [0, 1]);
    // the east gable of the west part, above the east part's roof (sheet 5), with its attic window
    const gx = mw.X1 + 0.02, gP = frameP(V(gx, 0, 0), V(0, 0, -1), Y, V(-1, 0, 0));
    const eRoof = (Z) => (Z >= me.ridgeZ ? me.ridge - 0.74 * (Z - me.ridgeZ) : me.ridge - 0.70 * (me.ridgeZ - Z));
    const gl = [];
    for (let Z = zn + 0.6; Z <= zs - 0.6; Z += 0.5) gl.push([-Z, Math.min(ridgeY - 0.3 - pS * Math.abs(Z - mw.ridgeZ), ridgeY - 0.3)]);
    const bottom = [];
    for (let Z = zs - 0.6; Z >= zn + 0.6; Z -= 0.5) bottom.push([-Z, Math.min(eRoof(Z) - 0.2, ridgeY - 0.3 - pS * Math.abs(Z - mw.ridgeZ) - 0.05)]);
    // the attic window: measured on sheet 5 (1/4 in. = 1 ft): sashes about 2 ft 5 in. by 3 ft 9 in., one light each,
    // centred 19.5 ft from the house's north wall line, the sill some 17.6 ft above Strangers' Hall's floor
    const aw = { u: -19.5, half: 1.2, v0: 17.6, v1: 21.4 }, au0 = aw.u - aw.half, au1 = aw.u + aw.half;
    slab(G('roof'), { front: 'clap', back: 'roofUnder', side: 'trim' }, gP, gl.concat(bottom), { w0: -0.05, w1: 0.1, holes: [rect(au0, au1, aw.v0, aw.v1)] });
    openingFrame(G('roof'), 'trim', gP, au0, au1, aw.v0, aw.v1, 0.1, { b: 0.12, face: 0.35, proud: 0.07 });
    sashWindow(G('roof'), G('roof'), gP, au0 + 0.12, au1 - 0.12, aw.v0 + 0.12, aw.v1 - 0.12, 0.05, { cols: 1, rows: 2, frame: 0.1, rails: [1] });
    // main block, east part: the saltbox, its north slope carried down over the rooms behind the parlor (sheet 5)
    const ex0 = mw.X1 - 0.3, ex1 = me.X1 + 0.8, pSe = (me.ridge - eY) / (zs - me.ridgeZ);
    const ynE = me.northWall + 0.4, pNe = (me.ridge - ynE) / (me.ridgeZ - zn);
    rf([V(ex0, eY, zs), V(ex1, eY, zs), V(ex1, me.ridge, me.ridgeZ), V(ex0, me.ridge, me.ridgeZ)], V(1, 0, 0), [0, 1]);
    rf([V(ex1, ynE, zn), V(ex0, ynE, zn), V(ex0, me.ridge, me.ridgeZ), V(ex1, me.ridge, me.ridgeZ)], V(1, 0, 0), [0, 3]);
    void pNe;
    // the connector: a lower roof, ridge east-west (sheet 4), from Strangers' Hall to the main block
    const cz = (con.Z0 + con.Z1) / 2, czs = con.Z1 + eo, czn = con.Z0 - eo, pc = (con.ridge - eY) / (czs - cz);
    const cx0 = con.X0 + 0.1, cx1 = mw.X0 + 0.2;
    rf([V(cx0, con.ridge - pc * (czs - cz), czs), V(cx1, con.ridge - pc * (czs - cz), czs), V(cx1, con.ridge, cz), V(cx0, con.ridge, cz)], V(1, 0, 0));
    rf([V(cx1, con.ridge - pc * (cz - czn), czn), V(cx0, con.ridge - pc * (cz - czn), czn), V(cx0, con.ridge, cz), V(cx1, con.ridge, cz)], V(1, 0, 0));
    // the office (GUESS: a gable roof, ridge north-south)
    const oxc = (of.X0 + of.X1) / 2, po = (of.ridge - of.top) / ((of.X1 - of.X0) / 2 + 0.8);
    for (const s of [-1, 1]) {
      const xe = oxc + s * ((of.X1 - of.X0) / 2 + 0.8), ye = of.ridge - po * Math.abs(xe - oxc);
      rf([V(xe, ye, of.Z0 - 0.8), V(xe, ye, of.Z1 - 0.2), V(oxc, of.ridge, of.Z1 - 0.2), V(oxc, of.ridge, of.Z0 - 0.8)].slice(s < 0 ? 0 : 0), V(0, 0, 1), [0, 3]);
    }
    for (const Zg of [of.Z0]) slab(G('roof'), { front: 'brickW', back: 'plaster' }, frameP(V(0, 0, Zg + 0.01), V(1, 0, 0), Y, V(0, 0, 1)), [[of.X0, of.top], [of.X1, of.top], [oxc, of.ridge - 0.3]], { w0: 0, w1: 0.9 });
    // caretaker's apartment and kitchen wing: ridges north-south (sheet 3), the kitchen wing's east slope over its porch
    const kx = (kw.roofX0 + kw.roofX1) / 2, pk = (kw.ridge - kw.eave) / (kx - kw.roofX0);
    for (const [xa, xb] of [[kw.roofX0, kx], [kw.roofX1, kx]]) {
      rf([V(xa, kw.eave, kw.Z0 - 0.9), V(xa, kw.eave, kw.Z1 + 0.2), V(xb, kw.ridge, kw.Z1 + 0.2), V(xb, kw.ridge, kw.Z0 - 0.9)], V(0, 0, 1), [0, 3]);
    }
    // the north gable: brick, its parapet stepped above the roof ("crow steps"; PHOTO: the site's photographs of the
    // kitchen wing, about 2010). Steps about 1.7 ft wide, each standing 0.8 ft above the roof at its inner end
    {
      const roofY = (X) => kw.ridge - pk * Math.abs(X - kx);
      const steps = (xa, xb) => {                  // from the eave end xa toward the ridge end xb
        const n = Math.max(1, Math.round(Math.abs(xb - xa) / 1.7)), pts = [];
        for (let k = 0; k < n; k++) {
          const a = xa + (xb - xa) * k / n, b = xa + (xb - xa) * (k + 1) / n, top = roofY(b) + 0.8;
          pts.push([a, top], [b, top]);
        }
        return pts;
      };
      const poly = [[kw.X0, kw.top], ...steps(kw.X0, kx - 0.9), [kx - 0.9, kw.ridge + 1.0], [kx + 0.9, kw.ridge + 1.0],
        ...steps(kw.X1, kx + 0.9).reverse(), [kw.X1, kw.top]];
      slab(G('roof'), { front: 'brickPaint', back: 'plaster', side: 'stoneW' }, frameP(V(0, 0, kw.Z0 - 0.02), V(1, 0, 0), Y, V(0, 0, 1)), poly, { w0: 0, w1: 1.0 });
      // a stone coping on each step
      for (let i = 1; i + 1 < poly.length - 1; i++) {
        const [a, ya] = poly[i], [b, yb] = poly[i + 1];
        if (Math.abs(ya - yb) < 1e-6 && Math.abs(a - b) > 0.2) G('roof').box('stoneW', [Math.min(a, b) - 0.05, ya, kw.Z0 - 0.08], [Math.max(a, b) + 0.05, ya + 0.12, kw.Z0 + 1.06]);
      }
    }
    const cxm = (ca.X0 + ca.X1) / 2, pca = (ca.ridge - ca.top) / ((ca.X1 - ca.X0) / 2 + 0.8);
    for (const s of [-1, 1]) {
      const xe = cxm + s * ((ca.X1 - ca.X0) / 2 + 0.8), ye = ca.ridge - pca * Math.abs(xe - cxm);
      rf([V(xe, ye, ca.Z0 - 0.6), V(xe, ye, ca.Z1), V(cxm, ca.ridge, ca.Z1), V(cxm, ca.ridge, ca.Z0 - 0.6)], V(0, 0, 1), [0, 3]);
    }
    slab(G('roof'), { front: 'clap', back: 'plaster' }, frameP(V(0, 0, ca.Z0 + 0.01), V(1, 0, 0), Y, V(0, 0, 1)), [[ca.X0, ca.top], [ca.X1, ca.top], [cxm, ca.ridge - 0.3]], { w0: 0, w1: 0.5 });
    // the kitchen wing's open gable over its porch, north end
    slab(G('roof'), { front: 'clap' }, frameP(V(0, 0, kw.Z0 - 0.02), V(1, 0, 0), Y, V(0, 0, 1)), [[kw.X1, kw.top], [kw.roofX1 - 0.5, kw.eave + 0.1], [kw.X1, kw.eave + 0.1 + pk * (kw.roofX1 - 0.5 - kw.X1)]], { w0: 0, w1: 0.1 });
  }
  // cornice: frieze and soffit along the two-storey walls; scroll brackets in 1980 (HABS sheets 4, 5), plain today (PHOTO)
  {
    const g = G('cornice'), ys = eY - 0.35;
    for (const [x0, x1, z, s] of [[mw.X0 - 0.3, me.X1 + 0.3, me.Z1, 1], [con.X0, mw.X1, mw.Z0, -1]]) {
      g.box('trim', [x0, ys - 0.9, Math.min(z, z + s * 0.14)], [x1, ys, Math.max(z, z + s * 0.14)]);
      g.box('trim', [x0, ys - 0.06, Math.min(z, z + s * eo)], [x1, ys + 0.04, Math.max(z, z + s * eo)]);
      for (let x = x0 + 1.2; x < x1 - 0.5; x += 3.4) for (const dx of [0, 0.5]) bracket80(G('cornice80'), V(x + dx, ys - 0.05, z + s * 0.14), V(0, 0, s), 0.95);
    }
  }
  // chimneys (HABS sheets 4, 5; places from the plan's chimney masses)
  for (const [X, Z, top, w_, d_, y0] of D.chimneys) {
    const g = G('chimneys');
    stack(g, X - w_ / 2, X + w_ / 2, Z - d_ / 2, Z + d_ / 2, y0, top);
    g.box('brickW', [X - w_ / 2 - 0.15, top - 0.45, Z - d_ / 2 - 0.15], [X + w_ / 2 + 0.15, top - 0.2, Z + d_ / 2 + 0.15]);
    g.box('firebox', [X - w_ / 2 + 0.3, top - 0.05, Z - d_ / 2 + 0.3], [X + w_ / 2 - 0.3, top + 0.01, Z + d_ / 2 - 0.3]);
  }

  // ---------------- foundations: stone, down to the falling ground (HABS: "Foundation - stone"); the basement door and
  // window in the east end (sheet 5)
  for (const w of walls) {
    if (w.part !== 'walls') continue;
    let yLow = Infinity;
    for (let k = 0; k <= 6; k++) { const q = w.O.clone().addScaledVector(w.T, w.L * k / 6); yLow = Math.min(yLow, H(q.x, q.z) - 0.6); }
    const yTop = (w.name.startsWith('ca') || w.name.startsWith('kw')) ? KF - 0.3 : MF - 0.3;
    const fh = w.name === 'east1' ? [rect(9.6 - me.Z0, 13.1 - me.Z0, BF, BF + 6.8), rect(32.0 - me.Z0, 34.6 - me.Z0, BF + 1.6, BF + 5.4)] : [];
    // the stone foundations, whitewashed (PHOTO: the 2019 south front; the kitchen wing's basement)
    if (yLow < yTop) slab(G('found'), { front: 'stoneLime', hole: 'stoneLime' }, w.P, rect(-0.1, w.L + 0.1, yLow, yTop), { w0: -0.15, w1: w.t, sides: true, holes: fh });
  }
  // ---------------- the cellar under the east part, John Brown's house: "three rooms on the ground level, which were used
  // as kitchen, pantry, and bedroom. The limestone walls were later plastered" (NHL nomination, 1993); "a large, old-
  // fashioned kitchen, with a room and cellar adjoining" (Selina Campbell, 1882). The door and window in the east end
  // (HABS sheet 5); the great arched stone hearth under the parlor's chimney, brick floor, whitewashed walls, plank
  // partitions (PHOTO: the site's basement photographs). The rooms, north to south (2026-12-02, from the photographs):
  // the kitchen round the hearth (brick floor, mansion25-26.jpg), a plank partition just south of the hearth with a door
  // by the hearth's south side (mansion25.jpg), and beyond it a room with a board floor, a dark board wainscot and the
  // east window (mansion27.jpg): the bedroom. North of the kitchen, by the outside door, the pantry or cellar (NHL's
  // "pantry", Selina Campbell's "cellar"). The north partition's place GUESS. (Until 2026-12-02 the kitchen was the
  // south half, with a room and a cellar side by side to the north: GUESS.)
  const cel = { x0: 71.5, x1: me.X1 - 0.6, z0: me.Z0 + 0.6, z1: me.Z1 - 0.6, top: MF - 0.85 };
  const CBZ = 29.2;                                               // the kitchen / bedroom partition, just south of the hearth (PHOTO)
  {
    const g = G('cellar');
    // floor, the west wall (against the earth under the hall), joists under the first floor
    slab(g, { front: 'inBrick', back: 'inBrick' }, PLAN, rect(cel.x0, cel.x1, cel.z0, cel.z1), { w0: BF - 0.3, w1: BF, front: false });
    g.box('stoneW', [70.3, BF - 0.3, cel.z0], [cel.x0, MF - 0.3, cel.z1]);
    for (let x = cel.x0 + 0.8; x < cel.x1; x += 2.0) g.box('timber', [x, cel.top, cel.z0], [x + 0.3, MF - 0.27, cel.z1]);
    slab(g, { front: 'roofUnder' }, PLAN, rect(70.3, me.X1, me.Z0, me.Z1), { w0: MF - 0.27, w1: MF - 0.26, back: false, sides: false });
    // whitewash on the stone walls
    const lime = (P, a, b, holes = []) => {
      for (const r of spansC(a, b, BF, cel.top, holes)) slab(g, { front: 'inLime' }, P, rect(...r), { w0: -0.01, w1: 0, back: false, sides: false });
    };
    lime(frameP(V(cel.x0 + 0.01, 0, 0), V(0, 0, 1), Y, V(-1, 0, 0)), cel.z0, cel.z1);                       // west, facing east
    lime(frameP(V(0, 0, cel.z0 + 0.01), V(-1, 0, 0), Y, V(0, 0, -1)), -cel.x1, -cel.x0);                   // north, facing south
    lime(frameP(V(0, 0, cel.z1 - 0.01), V(1, 0, 0), Y, V(0, 0, 1)), cel.x0, cel.x1);                       // south, facing north
    lime(frameP(V(cel.x1 - 0.01, 0, 0), V(0, 0, -1), Y, V(1, 0, 0)), -cel.z1, -cel.z0,                      // east, facing west
      [[-13.1, -9.6, BF - 0.1, BF + 6.8], [-34.6, -32.0, BF + 1.6, BF + 5.4], [-28.4, -20.5, BF - 0.1, MF]]);
    // the great hearth: a stone mass on the east wall with a wide segmental arch (PHOTO), the crane, a brick hearth
    {
      const zc = 24.45, hw = 4.0, ow = 3.0, spring = BF + 3.6, rise = 1.0, depth = 3.2, xf = cel.x1 - depth;
      const arc = [];
      for (let i = 0; i <= 12; i++) { const t = -1 + 2 * i / 12; arc.push([t * ow, spring + rise * (1 - t * t)]); }
      const face = [[-hw, BF], [-ow, BF], [-ow, spring], ...arc.slice(1, -1), [ow, spring], [ow, BF], [hw, BF], [hw, MF - 0.3], [-hw, MF - 0.3]];
      const P = frameP(V(xf, 0, zc), V(0, 0, 1), Y, V(1, 0, 0));
      slab(g, { front: 'found', side: 'found' }, P, face, { w0: 0, w1: 0.6 });
      g.box('found', [xf + 0.6, BF, zc - hw], [cel.x1, MF - 0.3, zc - ow]);
      g.box('found', [xf + 0.6, BF, zc + ow], [cel.x1, MF - 0.3, zc + hw]);
      g.box('found', [xf + 0.6, spring + rise, zc - ow], [cel.x1, MF - 0.3, zc + ow]);
      g.box('firebox', [cel.x1 - 0.15, BF, zc - ow], [cel.x1 - 0.1, spring + rise, zc + ow]);
      g.box('found', [xf + 0.6, BF, zc - ow], [cel.x1, BF + 0.15, zc + ow]);
      g.box('inBrick', [xf - 1.6, BF, zc - hw], [xf, BF + 0.08, zc + hw]);
      g.box('fuIron', [cel.x1 - 0.5, BF + 0.3, zc - ow + 0.3], [cel.x1 - 0.4, BF + 3.4, zc - ow + 0.4]);   // the crane
      g.box('fuIron', [cel.x1 - 2.4, BF + 3.2, zc - ow + 0.3], [cel.x1 - 0.4, BF + 3.3, zc - ow + 0.4]);
      for (const [dz, r] of [[-1.0, 0.5], [1.2, 0.4]]) {
        g.addBuffer('fuIron', new THREE.LatheGeometry([[0.15, 0], [r, r * 0.6], [r * 0.95, r * 1.2], [r * 0.8, r * 1.45]].map(([a, b]) => new THREE.Vector2(a, b)), 14), new THREE.Matrix4().makeTranslation(cel.x1 - 1.4, BF + 0.2, zc + dz));
      }
    }
    // the east door (opens in; hung below) and window: frames in the openings
    const P = frameP(V(me.X1, 0, me.Z0), V(0, 0, 1), Y, V(-1, 0, 0));                               // u = Z - Z0, w in from the face
    openingFrame(g, 'trim', P, 9.6 - me.Z0, 13.1 - me.Z0, BF, BF + 6.8, 0.6, { b: 0.15, face: 0, sill: false });
    openingFrame(g, 'trim', P, 32.0 - me.Z0, 34.6 - me.Z0, BF + 1.6, BF + 5.4, 0.6, { b: 0.14, face: 0 });
    sashWindow(g, G('glass'), P, 32.14 - me.Z0, 34.46 - me.Z0, BF + 1.74, BF + 5.26, 0.3, { cols: 2, rows: 3, frame: 0.1 });
  }
  // plank partitions: the pantry to the north (GUESS where), the bedroom to the south (PHOTO: mansion25.jpg)
  const partB = (a, b, holes) => mkWall('innerB', a, b, { v0: BF - 0.05, top: cel.top, t: 0.15, outer: 'inBoardsNat', inner: 'inBoardsNat', holes, ends: [0, 0] });
  partB([cel.x0, 17.6], [cel.x1, 17.6], [door(86.5 - cel.x0, 1.3, BF, BF + 6.3, 'cel')]);
  partB([cel.x0, CBZ], [cel.x1, CBZ], [door(88.0 - cel.x0, 1.4, BF, BF + 6.3, 'cel')]);
  // the bedroom: a board floor over the bricks and a dark board wainscot on its west and south walls (PHOTO: mansion27.jpg;
  // its height GUESS)
  {
    const g = G('cellar');
    g.box('inWideOak', [cel.x0, BF, CBZ + 0.08], [cel.x1, BF + 0.06, cel.z1]);
    g.box('timber', [cel.x0, BF, CBZ + 0.08], [cel.x0 + 0.06, BF + 2.8, cel.z1]);
    g.box('timber', [cel.x0, BF, cel.z1 - 0.06], [cel.x1, BF + 2.8, cel.z1]);
    g.box('trim', [cel.x0, BF + 2.8, CBZ + 0.08], [cel.x0 + 0.1, BF + 2.95, cel.z1]);
    g.box('trim', [cel.x0, BF + 2.8, cel.z1 - 0.1], [cel.x1, BF + 2.95, cel.z1]);
  }
  // the east door's leaf: shut from outside, swung in when the visitor goes in
  {
    const m = new Geo();
    slab(m, { front: 'timber', back: 'timber', side: 'timber' }, frameP(V(0, 0, 0), V(1, 0, 0), Y, V(0, 0, 1)), rect(0, 3.3, 0, 6.6), { w0: -0.08, w1: 0.08 });
    const leaf = m.mesh(M, 'cellar door leaf');
    leaf.castShadow = leaf.receiveShadow = true;
    const wrap = new THREE.Group();
    wrap.position.set(me.X1 - 0.45, BF + 0.05, 9.75);
    wrap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 1), Y, V(-1, 0, 0)));
    const pivot = new THREE.Group();
    wrap.add(pivot); pivot.add(leaf); house.add(wrap);
    const c = wv(me.X1, 11.35);
    doors.push({ id: 'cellar door', pivot, sign: -1, open: 1.55,
      route: { out: [c.x + 9, H(me.X1 + 9, 11.35), c.z], mid: [c.x, BF, c.z], in: [c.x - 4, BF, c.z] },
      hit: (p) => Math.abs(p.x - c.x) < 0.9 && Math.abs(p.z - c.z) < 1.8 && p.y > BF - 0.2 && p.y < BF + 6.8 });
  }

  // ---------------- porches. Main porch: 1980, sawn brackets, valance, spindle rail, finials and lattice (HABS sheet 4);
  // today, round columns, a flat roof, a plain rail and a slatted skirt (PHOTO). The passage roof joins Strangers' Hall's
  // porch to the main block (HABS sheets 2, 4). The kitchen wing's porch on the east (HABS sheets 2, 5).
  const mp = D.mporch, base = H(mp.X1) - 0.3;
  {
    for (const [gname, now] of [['mporch80', false], ['mporchNow', true]]) {
      const g = G(gname);
      const fl = now ? 'porchGrey' : 'porchFloor';
      slab(g, { front: fl, side: 'trim', back: fl }, PLAN, rect(mp.X0, mp.X1, mp.Z0, mp.Z1), { w0: MF - 0.35, w1: MF - 0.05 });
      const zc = mp.Z1 - 0.45;
      for (const x of mp.posts) {
        if (now) {
          g.addBuffer('trim', new THREE.CylinderGeometry(0.3, 0.36, mp.roof - MF - 0.7, 18), new THREE.Matrix4().makeTranslation(x, (MF + mp.roof - 0.7) / 2 + 0.0, zc));
          g.box('trim', [x - 0.42, MF - 0.05, zc - 0.42], [x + 0.42, MF + 0.3, zc + 0.42]);
          g.box('trim', [x - 0.4, mp.roof - 1.15, zc - 0.4], [x + 0.4, mp.roof - 0.85, zc + 0.4]);   // Tuscan capital (video 09, 6:40)
        } else {
          g.box('trim', [x - 0.2, MF, zc - 0.2], [x + 0.2, mp.roof + 1.2, zc + 0.2]);
          g.addBuffer('trim', new THREE.ConeGeometry(0.2, 0.9, 8), new THREE.Matrix4().makeTranslation(x, mp.roof + 1.65, zc));
          for (const s of [-1, 1]) bracket80(g, V(x + s * 0.2, mp.roof - 0.35, zc), V(s, 0, 0), 1.2);
        }
      }
      // roof: flat, with a deep fascia today; a low slope and valance in 1980
      const yIn = now ? mp.roof + 0.5 : mp.roof + 0.9;
      roofQuad(G(gname + 'Roof'), [V(mp.X0 - 0.3, mp.roof + 0.2, mp.Z1 + 0.3), V(mp.X1 + 0.3, mp.roof + 0.2, mp.Z1 + 0.3), V(mp.X1 + 0.3, yIn, mp.Z0), V(mp.X0 - 0.3, yIn, mp.Z0)], V(1, 0, 0), 0.25, [0, 1, 3]);
      g.box('trim', [mp.X0 - 0.3, mp.roof - (now ? 0.9 : 0.4), mp.Z1 - 0.1], [mp.X1 + 0.3, mp.roof + 0.2, mp.Z1 + 0.32]);
      for (const xe of [mp.X0 - 0.3, mp.X1 + 0.05]) g.box('trim', [xe, mp.roof - (now ? 0.9 : 0.4), mp.Z0], [xe + 0.25, mp.roof + 0.2, mp.Z1 + 0.3]);
      // the porch ceiling goes with the roof ("Roof off": it floated over the porch)
      slab(G(gname + 'Roof'), { front: 'trim' }, PLAN, rect(mp.X0, mp.X1, mp.Z0, mp.Z1), { w0: mp.roof - 0.4, w1: mp.roof - 0.35, sides: false });
      if (!now) {
        const val = [[mp.X0 - 0.3, mp.roof - 0.4]];
        for (let x = mp.X0 - 0.3; x < mp.X1 + 0.29; x += 0.5) for (let k = 1; k <= 5; k++) val.push([x + 0.5 * k / 5, mp.roof - 0.8 - Math.sin(Math.PI * k / 5) * 0.12]);
        val.push([mp.X1 + 0.3, mp.roof - 0.4]);
        slab(g, { front: 'trim' }, frameP(V(0, 0, mp.Z1 + 0.33), V(1, 0, 0), Y, V(0, 0, -1)), val.reverse(), { w0: 0, w1: 0.05 });
      }
      // railing, open in front of the steps
      const rail = (a, b) => {
        const L = a.distanceTo(b), dd = new THREE.Vector3().subVectors(b, a).normalize();
        g.beam('trim', a.clone().setY(MF + 2.8), b.clone().setY(MF + 2.8), 0.3, 0.14);
        g.beam('trim', a.clone().setY(MF + 0.35), b.clone().setY(MF + 0.35), 0.22, 0.14);
        for (let s = 0.3; s < L - 0.15; s += now ? 0.42 : 0.3) {
          const q = a.clone().addScaledVector(dd, s);
          if (now) g.box('trim', [q.x - 0.06, MF + 0.4, q.z - 0.06], [q.x + 0.06, MF + 2.7, q.z + 0.06]);
          else g.addBuffer('trim', new THREE.CylinderGeometry(0.06, 0.1, 2.3, 6), new THREE.Matrix4().makeTranslation(q.x, MF + 1.55, q.z));
        }
      };
      const [p0, p1, p2, p3] = mp.posts;
      rail(V(p1 + 0.3, 0, zc), V(p2 - 0.3, 0, zc));
      rail(V(p2 + 0.3, 0, zc), V(p3 - 0.3, 0, zc));
      rail(V(p3, 0, zc - 0.3), V(p3, 0, mp.Z0 + 0.3));
      rail(V(p0, 0, zc - 0.3), V(p0, 0, mp.Z0 + 0.3));
      // the skirt under the floor
      const Pk = frameP(V(0, 0, mp.Z1 - 0.1), V(1, 0, 0), Y, V(0, 0, -1));
      // today the skirt is spaced upright boards with shadow between them (video 09 at 6:40): a dark backing behind slats
      slab(g, { front: now ? 'skirtDark' : 'lattice' }, Pk, rect(mp.X0 + (now ? 0 : 0), mp.X1, base - 0.5, MF - 0.35), { w0: 0, w1: 0.08 });
      const Pe = frameP(V(mp.X1 - 0.1, 0, 0), V(0, 0, -1), Y, V(-1, 0, 0));
      slab(g, { front: now ? 'skirtDark' : 'lattice' }, Pe, rect(-mp.Z1, -mp.Z0, base - 0.5, MF - 0.35), { w0: 0, w1: 0.08 });
      if (now) for (let z = mp.Z0 + 0.2; z < mp.Z1 - 0.2; z += 0.45) g.box('trimIn', [mp.X1 - 0.05, base - 0.4, z], [mp.X1, MF - 0.4, z + 0.3]);
      const Pw = frameP(V(mp.X0 + 0.1, 0, 0), V(0, 0, 1), Y, V(1, 0, 0));          // and its west end (it was open)
      slab(g, { front: now ? 'trim' : 'lattice' }, Pw, rect(mp.Z0, mp.Z1, base - 0.5, MF - 0.35), { w0: 0, w1: 0.08 });
      if (now) for (let x = mp.X0 + 0.2; x < mp.X1; x += 0.45) g.box('trimIn', [x, base - 0.4, mp.Z1 - 0.05], [x + 0.3, MF - 0.4, mp.Z1]);
      // a five-light transom over the front door (video 09 at 6:40), drawn on the wall's face (no opening is cut)
      if (now) {
        const fx = D.front.X, hw = D.front.half, y0 = D.front.top + 0.08, y1 = D.front.top + 1.15, zf = mp.Z0 + 0.03;
        g.box('paneDark', [fx - hw, y0, zf - 0.02], [fx + hw, y1, zf + 0.02]);
        for (const [a, b] of [[fx - hw - 0.15, fx - hw + 0.1], [fx + hw - 0.1, fx + hw + 0.15]]) g.box('trim', [a, y0 - 0.1, zf], [b, y1 + 0.15, zf + 0.08]);
        for (const [a, b] of [[y0 - 0.1, y0 + 0.08], [y1 - 0.06, y1 + 0.15]]) g.box('trim', [fx - hw - 0.15, a, zf], [fx + hw + 0.15, b, zf + 0.08]);
        for (let k = 1; k < 5; k++) { const x = fx - hw + 2 * hw * k / 5; g.box('trim', [x - 0.05, y0, zf], [x + 0.05, y1, zf + 0.07]); }
      }
    }
    // the steps down to the south, in front of the porch's west bay (HABS plan; PHOTO), stone
    const [sx0, sx1] = mp.steps, drop = MF - H((sx0 + sx1) / 2), n = Math.max(3, Math.round(drop / 0.55)), rs = drop / n;
    // painted grey wooden steps with an iron handrail each side (PHOTO: the 2019 south front)
    for (let k = 0; k < n; k++) G('steps').box('stepGrey', [sx0, H((sx0 + sx1) / 2) - 0.6, mp.Z1 + k * 1.0], [sx1, MF - 0.05 - rs * (k + 1), mp.Z1 + (k + 1) * 1.0]);
    for (const x of [sx0 + 0.12, sx1 - 0.12]) {
      const zb = mp.Z1 + n * 1.0 - 0.3, yb = MF - drop + 0.1;
      G('steps').beam('iron', V(x, MF + 2.9, mp.Z1 + 0.1), V(x, yb + 2.9, zb), 0.08, 0.08);
      for (const [z, y] of [[mp.Z1 + 0.1, MF], [zb, yb]]) G('steps').box('iron', [x - 0.04, y, z - 0.04], [x + 0.04, y + 2.95, z + 0.04]);
    }
  }
  {
    // the passage roof, from Strangers' Hall's porch to the main block, over the stone-paved passage
    const p = D.passage, g = G('passage');
    slab(g, { front: 'stoneW', side: 'stoneW' }, PLAN, rect(p.X0 + 0.02, p.X1 - 0.02, p.Z0, p.Z1 - 0.4), { w0: H(p.X1) - 0.5, w1: p.floor });
    roofQuad(G('roof'), [V(p.X0, 10.6, p.Z1 + 0.3), V(p.X1 + 0.2, 10.6, p.Z1 + 0.3), V(p.X1 + 0.2, 10.9, p.Z0), V(p.X0, 10.9, p.Z0)], V(1, 0, 0), 0.2, [0, 1]);
    slab(G('roof'), { front: 'trim' }, PLAN, rect(p.X0, p.X1, p.Z0, p.Z1), { w0: 10.0, w1: 10.06, sides: false });   // ceiling, off with the roof
    g.box('trim', [p.X0, 9.9, p.Z1 - 0.15], [p.X1 + 0.2, 10.75, p.Z1 + 0.32]);
    for (const x of p.posts) {
      g.box('trim', [x - 0.22, p.floor, p.Z1 - 0.5], [x + 0.22, 9.9, p.Z1 - 0.06]);
      g.box('stoneW', [x - 0.4, H(x) - 0.3, p.Z1 - 0.7], [x + 0.4, p.floor + 0.02, p.Z1 + 0.1]);
    }
  }
  {
    // the kitchen wing's east gallery, under the main slope: square posts and a plain rail (HABS sheet 5). The ground
    // falls away below it, so it stands on posts a storey high over the wing's whitewashed basement, with an open
    // wooden stair down to the yard at each end (PHOTO: the site's photographs, about 2010; HABS plan "DN" at the south)
    const p = D.kporch, g = G('kporch'), xf = p.X1 - 0.35;
    slab(g, { front: 'porchFloor', side: 'trim', back: 'roofUnder' }, PLAN, rect(p.X0, p.X1, p.Z0, p.Z1), { w0: KF - 0.35, w1: KF - 0.05 });
    const posts = [];
    for (let z = p.Z0 + 0.4; z <= p.Z1 - 0.3; z += (p.Z1 - p.Z0 - 0.7) / 4) posts.push(z);
    for (const z of posts) {
      g.box('trim', [xf - 0.2, KF, z - 0.2], [xf + 0.2, kw.eave + 0.4, z + 0.2]);
      g.box('trim', [xf - 0.22, H(xf, z) - 0.3, z - 0.22], [xf + 0.22, KF - 0.35, z + 0.22]);              // below the floor
      g.box('stoneW', [xf - 0.4, H(xf, z) - 0.4, z - 0.4], [xf + 0.4, H(xf, z) + 0.25, z + 0.4]);
    }
    g.box('trim', [p.X0 + 0.1, KF - 0.75, p.Z0 + 0.2], [xf + 0.15, KF - 0.35, p.Z0 + 0.5]);                    // beams under the floor
    g.box('trim', [xf - 0.2, KF - 0.8, p.Z0 + 0.2], [xf + 0.2, KF - 0.35, p.Z1 - 0.2]);
    const railZ = [p.Z0 + 2.6, p.Z1 - 2.6];                                                                   // open at the stairs
    for (const y of [KF + 0.35, KF + 2.8]) g.box('trim', [xf - 0.08, y - 0.07, railZ[0]], [xf + 0.08, y + 0.07, railZ[1]]);
    for (let z = railZ[0] + 0.3; z < railZ[1] - 0.1; z += 0.45) g.box('trim', [xf - 0.05, KF + 0.4, z], [xf + 0.05, KF + 2.75, z + 0.1]);
    // the two stairs: down east from the gallery's ends, open treads on two strings, a rail on posts each side (PHOTO:
    // mansion17.jpg, mansion18.jpg). The foot is found where the stair lands (the ground falls east under it); until
    // 2026-11-23 it was taken 6 ft out, and the rails hung in the air with no posts
    for (const [z0, z1] of [[p.Z0 + 0.3, p.Z0 + 2.4], [p.Z1 - 2.4, p.Z1 - 0.3]]) {
      const zc = (z0 + z1) / 2, run = 0.8, gs = G('kstair');
      let n = 3, yb0 = H(p.X1 + 4, zc);
      for (let it = 0; it < 8; it++) { n = Math.max(3, Math.round((KF - yb0) / 0.62)); yb0 = H(p.X1 + (n - 0.5) * run, zc); }
      const rs = (KF - yb0) / n, xb = p.X1 + n * run;
      for (let k = 1; k <= n; k++) gs.box('porchFloor', [p.X1 + (k - 1) * run, KF - rs * k - 0.08, z0], [p.X1 + k * run, KF - rs * k, z1]);
      for (const z of [z0, z1 - 0.15]) gs.beam('porchFloor', V(p.X1, KF - 0.1, z + 0.075), V(xb, yb0 - 0.1, z + 0.075), 0.15, 0.6);
      const railY = (X) => KF + 2.9 - (X - p.X1) * rs / run, xt = p.X1 + 0.15, xe = xb - 0.35;
      for (const z of [z0 - 0.1, z1 + 0.1]) {
        const posts = [xt, xe], m = Math.floor((xe - xt) / 4);
        for (let i = 1; i <= m; i++) posts.push(xt + (xe - xt) * i / (m + 1));
        for (const X of posts) gs.box('trim', [X - 0.15, KF - rs * Math.max(0, Math.floor((X - p.X1) / run)) - 0.6, z - 0.15], [X + 0.15, railY(X) + 0.2, z + 0.15]);
        gs.beam('trim', V(xt, railY(xt), z), V(xe, railY(xe), z), 0.14, 0.16);
        gs.beam('trim', V(xt, railY(xt) - 1.4, z), V(xe, railY(xe) - 1.4, z), 0.1, 0.12);
      }
      G('kporch').box('inBrick', [xb - 0.5, yb0 - 0.05, z0 - 0.6], [xb + 5, yb0 + 0.04, z1 + 0.6]);   // brick path
    }
    // the north end's basement: a door and a small window in the whitewashed wall (PHOTO); the two vents under the
    // gallery (mansion18.jpg). On the foundation's face, 0.15 ft out from the wall (until 2026-11-23 they were behind it)
    {
      // the door east of the middle, under the window above; the window west of it, its head level with the door's
      // (mansion17.jpg; until 2026-11-23 the other way round)
      const P = frameP(V(0, 0, kw.Z0 - 0.02), V(1, 0, 0), Y, V(0, 0, 1)), yg = H(57.25, kw.Z0 - 0.4), hd = yg + 6.3;
      const wb = Math.max(H(50.8, kw.Z0 - 0.4) + 1.0, hd - 4.3);
      slab(g, { front: 'trim' }, P, rect(55.75, 58.75, yg, hd + 0.25), { w0: -0.19, w1: -0.1 });
      slab(g, { front: 'door', side: 'trim' }, P, rect(56.0, 58.5, yg, hd), { w0: -0.23, w1: -0.1 });
      slab(g, { front: 'trim' }, P, rect(49.6, 52.0, wb - 0.2, hd + 0.2), { w0: -0.19, w1: -0.1 });
      sashWindow(g, G('glass'), P, 49.8, 51.8, wb, hd, -0.2, { cols: 2, rows: 3, frame: 0.1, depth: 0.06 });
      for (const z of [-30.0, -18.0]) {
        const Pe = frameP(V(kw.X1 + 0.03, 0, 0), V(0, 0, 1), Y, V(-1, 0, 0));
        slab(g, { front: 'trim' }, Pe, rect(z - 0.8, z + 0.8, KF - 2.3, KF - 1.4), { w0: -0.17, w1: -0.1 });
        slab(g, { front: 'firebox' }, Pe, rect(z - 0.68, z + 0.68, KF - 2.18, KF - 1.52), { w0: -0.19, w1: -0.17 });
      }
    }
    // the stone terrace west of the kitchen (HABS plan)
    const t = D.terrace;
    slab(G('kporch'), { front: 'stoneW', side: 'stoneW' }, PLAN, rect(t.X0, t.X1, t.Z0, t.Z1), { w0: H(t.X0) - 0.4, w1: KF - 0.4 });
  }

  // ---------------- furniture for each date (campbell-mansion-interior.js)
  furnish(G, { MF, UP, KF, BF });

  // ---------------- the ground, falling to the east (HABS sheets 4-6); a gravel walk to the front steps (PHOTO)
  {
    // squares of about 7 ft within 450 ft of the house, then a few wide ones out to 1,500 ft, beyond the fog (1,100 ft),
    // so the ground's far edge never shows (it did from the East view, as a strip floating over the kitchen wing's
    // roof). Extra grid lines on the cellar's outer and inner wall faces: inside the cellar the ground is dropped below
    // its floor, the drop falling within the thickness of the stone walls (it showed as grass on the cellar floor)
    const warp = (t) => Math.sign(t) * (Math.abs(t) <= 0.75 ? Math.abs(t) / 0.75 * 450 : 450 + (Math.abs(t) - 0.75) / 0.25 * 1050);
    const lines = (extra) => {
      const base = Array.from({ length: 181 }, (_, i) => warp(-1 + 2 * i / 180));
      return [...base.filter((v) => extra.every((e) => Math.abs(v - e) > 0.4)), ...extra].sort((a, b) => a - b);
    };
    const xs = lines([70.3, cel.x0, cel.x1, me.X1].map((X) => X - OX)), zs = lines([me.Z0, cel.z0, cel.z1, me.Z1].map((Z) => Z - OZ));
    const inCellar = (x, z) => x >= cel.x0 - OX - 1e-6 && x <= cel.x1 - OX + 1e-6 && z >= cel.z0 - OZ - 1e-6 && z <= cel.z1 - OZ + 1e-6;
    const nx = xs.length, nz = zs.length, P_ = new Float32Array(nx * nz * 3), U_ = new Float32Array(nx * nz * 2), idx = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = xs[i], z = zs[j], k = j * nx + i;
      P_.set([x, inCellar(x, z) ? BF - 1.2 : H(x + OX, z + OZ) - 0.02, z], k * 3);
      U_.set([x, z], k * 2);
    }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + nx, c = a + 1, d = b + 1;
      idx.push(a, b, c, c, b, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P_, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(U_, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, M.ground);
    m.position.set(OX, 0, OZ);
    m.receiveShadow = true;
    m.name = 'ground';
    house.add(m);
    buildGrounds(G, H, D);
    const gw = G('walk');
    const [sx0, sx1] = D.mporch.steps;
    // the walk is laid level across, the ground falling east under it (about 10 in. over its width): cut into the slope
    // on the uphill (west) side and carried on a dry-stone edge on the downhill side (GUESS: how it is built)
    const wx0 = sx0 + 0.5, wx1 = sx1 - 0.5;
    for (let z = D.mporch.Z1 + 8; z < D.mporch.Z1 + 70; z += 2) {
      const top = H(wx0, z) + 0.03, low = H(wx1, z);
      gw.box('gravel', [wx0, top - 0.08, z], [wx1, top, z + 2.05]);
      gw.box('stoneW', [wx1 - 0.55, low - 0.3, z], [wx1 + 0.05, top - 0.04, z + 2.05]);       // the edge, its face to the east
      gw.box('gravel', [wx0 + 0.1, low - 0.3, z + 0.01], [wx1 - 0.5, top - 0.08, z + 2.04]);  // the fill
    }
  }

  // ---------------- Alexander Campbell's study in the garden west of the house: its own model (/campbell-study.html,
  // from HABS WV-119), with its own textures, set where the 1991 site plan has it, the door facing south as on the
  // drawing. It replaces the outline that stood there (2026-11-21). Scenery here: not walkable, not printed.
  const study = buildStudy(makeStudyTextures());
  {
    const sx = -128, sz = 34;
    study.root.position.set(sx, H(sx, sz) + 0.4, sz);           // its grade at the door is 0.4 ft below its floor
    study.root.traverse((o) => { if (o.isMesh) o.userData.noPrint = true; });
    study.root.name = 'grounds: the study (its own model)';
    house.add(study.root);
  }

  // ---------------- meshes, lights, switches
  const parts = meshes(geos, M, house);
  for (const k of Object.keys(parts)) if (/^(furniture|walk|grounds|groundRoad|\dlin |\dfur |fittings)/.test(k)) parts[k].userData.noPrint = true;
  {                                                              // the attic stair's dotted outline (GUESS, see AS)
    const pts = [], { x0, x1, zs, tread, rise, n } = AS;
    const seg = (a, b) => pts.push(V(...a), V(...b));
    for (const x of [x0, x1]) {                                  // each side: the steps' profile and the soffit
      let z = zs, y = UP;
      for (let i = 0; i < n; i++) { seg([x, y, z], [x, y + rise, z]); if (i < n - 1) { seg([x, y + rise, z], [x, y + rise, z - tread]); z -= tread; } y += rise; }
      seg([x, UP, zs], [x, UP + rise * (n - 1) - 0.8, AS.ztop]);
    }
    for (let i = 0; i < n; i++) seg([x0, UP + rise * (i + 1), zs - tread * i], [x1, UP + rise * (i + 1), zs - tread * i]);   // nosings
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const line = new THREE.LineSegments(geo, new THREE.LineDashedMaterial({ color: 0x5a3a1a, dashSize: 0.35, gapSize: 0.25 }));
    line.computeLineDistances(); line.name = 'stair2'; line.raycast = () => {};
    house.add(line); parts.stair2 = line;
  }
  let cutOn = false;
  const show = (name, on) => { if (parts[name]) parts[name].visible = on; };
  const apply = () => {
    st.furniture = st.rooms === 'today' ? 'on' : 'off';      // Strangers' Hall is furnished as photographed today
    wing.apply();
    study.setFinish('exterior', st.period === '1980' ? 'painted' : 'brick');   // white in 1979, bare brick in 2024 (its spec)
    // "Roof off": the roofs and attic floor go; with cutaway 'first' the second floor goes too
    const top = !cutOn, second = !cutOn || st.cutaway === 'second';
    const vis = {
      roof: top, attic: top, chimneys: top, cornice: top, ceilings: second, upper: second, inner2: second, floor2: second,
      stairRail2: second, stair2: second,
      cornice80: !cutOn && st.period === '1980',
      mporch80: st.porch === '1980', mporchNow: st.porch === 'today',
      mporch80Roof: st.porch === '1980' && !cutOn, mporchNowRoof: st.porch === 'today' && !cutOn,
      sash80: st.shutters === 'louvred', sashNow: st.shutters === 'panelled',
      shut80: st.shutters === 'louvred', shutNow: st.shutters === 'panelled',
      furniture: st.furniture === 'on',
      doorsOpen: st.doors === 'open', doorsShut: st.doors === 'closed',
      groundsFence: st.fence === 'today',
    };
    for (const p of PERIODS) for (const lvl of [1, 2]) {
      vis[`${lvl}fur ${p}`] = st.rooms === p && (lvl === 1 || second);
      vis[`${lvl}lin ${p}`] = (st.rooms === p || (st.rooms === 'off' && p === 'today')) && (lvl === 1 || second);
    }
    // "up <part>": the same part on the upper storey, which lifts off with the upper walls
    for (const name of Object.keys(parts)) {
      const up = name.startsWith('up '), base = up ? name.slice(3) : name;
      if (up || base in vis) show(name, (vis[base] ?? true) && !(up && !second));
    }
  };
  const setFinish = (name, value) => { st[name] = value; apply(); };
  const onCut = (on) => { cutOn = on; wing.onCut(on); apply(); };

  // ---------------- where a visitor may stand, and the way from room to room (both floors and the stair)
  const masses = [[89.1, 93.2, 20.8, 28.1], [41.5, 43.9, 22.0, 27.6], [80.5, 85.0, 8.0, 9.6], [50.6, 58.0, -26.1, -22.7], [30.6, 33.6, 7.3, 8.6],
    [ST.x0, 71.4, ST.zt, ST.zb + 0.2], [89.15, 93.1, 17.8, 20.8]];
  const masses2 = [[41.5, 43.4, 21.3, 26.6], [89.9, 93.15, 19.5, 27.0], [66.4, 70.95, 7.9, ST.zb], [63.4, 66.4, 7.9, ST.zu]];   // chimneys; the stairwell
  const free = (X, Z, ms = masses) => !ms.some(([a, b, c, d]) => X > a - 0.35 && X < b + 0.35 && Z > c - 0.35 && Z < d + 0.35);
  const inR = (X, Z, [a, b, c, d], m = 0.45) => X > a + m && X < b - m && Z > c + m && Z < d - m;
  const shLocal = (X, Z) => [X - SH.LX, Z - SH.LZ];
  const steps = { r: [SH.LX * 2 - 0.1, SHD.lining + 2.85, SH.LZ + SH.eDoor.z - 1.1, SH.LZ + SH.eDoor.z + 1.1] };
  const gaps = [                                                 // doorways: [X, Z, axis ('x': the wall runs north-south), floor]
    [63.2, 28.9, 'x', MF], [63.2, 15.6, 'x', MF], [71.4, 28.9, 'x', MF], [71.4, 10.0, 'x', MF], [61.5, 19.6, 'z', MF], [77.6, 15.6, 'x', MF],
    [28.8, 7.9, 'z', MF], [56.6, 7.9, 'z', MF], [54.85, -10.0, 'z', KF], [59.9, -22.7, 'z', KF], [62.9, -15.4, 'x', KF], [62.9, -29.2, 'x', KF],
    [79.3, 17.6, 'z', MF],
  ];
  const gaps2 = [[41.15, 16.0], [63.2, 15.6], [63.2, 22.5], [66.6, 24.2], [71.2, 22.6], [77.2, 17.2], [28.8, 7.6]];
  const upper = (fy) => fy > MF + 4.6;                          // a floor height on the second floor (or the landing)
  const below = (fy) => fy < (BF + KF) / 2;                     // in the cellar
  const roomsB = [{ id: 'bKitchen', r: [cel.x0, cel.x1, 17.75, CBZ - 0.15] }, { id: 'bBed', r: [cel.x0, cel.x1, CBZ + 0.15, cel.z1] }, { id: 'bCellar', r: [cel.x0, cel.x1, cel.z0, 17.45] }];
  const massesB = [[cel.x1 - 3.2, cel.x1, 20.45, 28.45]];
  const stairAt = (X, Z) => {                                    // the stair's tread height at (X, Z), or null
    if (X > ST.x0 && X < ST.x1 && Z > ST.zt && Z < ST.zb + 0.3) return MF + ST.rise * Math.min(11, Math.max(0, Math.ceil((ST.zb - Z) / ST.tread)));
    if (X > ST.wx0 && X < ST.x1 && Z > ST.zl && Z <= ST.zt) return ST.land;
    if (X > ST.wx0 && X < ST.wx1 && Z > ST.zt && Z < ST.zu) return ST.land + ST.rise * Math.min(2, Math.max(1, Math.ceil((Z - ST.zt) / ST.tread)));
    return null;
  };
  const canStand = (x, z, y, doorOpen) => {
    const X = x + OX, Z = z + OZ;
    const sy = stairAt(X, Z);
    if (sy !== null && Math.abs(sy - y) < 2.2) return sy;
    if (below(y)) {                                              // the cellar
      for (const rm of roomsB) if (inR(X, Z, rm.r, 0.4) && free(X, Z, massesB)) return BF;
      for (const [gx, gz] of [[86.5, 17.6], [88.0, CBZ]]) if (Math.abs(X - gx) < 0.9 && Math.abs(Z - gz) < 0.9) return BF;
      if (doorOpen && X > cel.x1 - 0.5 && X < me.X1 + 0.4 && Z > 9.9 && Z < 12.8) return BF;
      return null;
    }
    if (upper(y)) {                                              // the second floor
      if (y > UP + 3) return null;
      for (const rm of rooms2) if (inR(X, Z, rm.r, 0.4) && free(X, Z, masses2)) return UP;
      for (const [gx, gz] of gaps2) if (Math.abs(X - gx) < 0.9 && Math.abs(Z - gz) < 0.9) return UP;
      return null;
    }
    const [lx, lz] = shLocal(X, Z);
    const s = wing.canStand(lx, lz, y, doorOpen);
    if (s !== null && s !== undefined) return s;
    if (X > steps.r[0] && X < steps.r[1] && Z > steps.r[2] && Z < steps.r[3]) { const k = Math.floor((X - SHD.lining) / 0.95); return k < 0 ? 0 : k < 3 ? MF * (k + 1) / 4 : MF; }
    for (const rm of rooms) if (inR(X, Z, rm.r) && free(X, Z)) return rm.y;
    for (const [gx, gz, ax, fy] of gaps) if ((ax === 'x' ? Math.abs(X - gx) < 0.9 && Math.abs(Z - gz) < 0.9 : Math.abs(Z - gz) < 0.9 && Math.abs(X - gx) < 0.9)) return fy;
    if (X > 64.1 && X < 66.6 && Z > 4.5 && Z < 8.6) return MF - (8.6 - Z) / 4.1 * (MF - KF);                     // the steps down north
    const mpo = D.mporch;
    if (inR(X, Z, [mpo.X0, mpo.X1, mpo.Z0, mpo.Z1], 0.5)) return MF - 0.05;
    if (inR(X, Z, [D.kporch.X0, D.kporch.X1 - 0.3, D.kporch.Z0, D.kporch.Z1], 0.4)) return KF - 0.05;
    if (doorOpen && Math.abs(X - D.front.X) < 1.6 && Z > 36.6 && Z < 38.2) return MF;
    return null;
  };
  // the room graph: rooms and the doors between them, for walking round corners instead of through walls; the stair
  // joins the hall to the stair hall above by a path of its own
  const links = [                                                // [a, b, door X, door Z, 'x' if the wall runs north-south]
    ['sh', 'dining', SH.LX * 2, SH.LZ + SH.eDoor.z, 'x'], ['dining', 'hall', 63.2, 15.6, 'x'], ['dining', 'westBed', 61.5, 19.6, 'z'],
    ['hall', 'westBed', 63.2, 28.9, 'x'], ['hall', 'parlor', 71.4, 28.9, 'x'], ['hall', 'bath', 71.4, 10.0, 'x'], ['bath', 'neBed', 77.6, 15.6, 'x'],
    ['parlor', 'neBed', 79.3, 17.6, 'z'],
    ['dining', 'office', 28.8, 7.9, 'z'], ['dining', 'ca', 56.6, 7.9, 'z'], ['hall', 'ca', 65.3, 7.9, 'z'], ['ca', 'kitchen', 54.85, -10.0, 'z'],
    ['kitchen', 'northBed', 59.9, -22.7, 'z'], ['kitchen', 'kporch', 62.4, -15.4, 'x'], ['northBed', 'kporch', 62.4, -29.2, 'x'], ['hall', 'porch', D.front.X, 37.6, 'z'],
    ['upHall', 'upNorth', 63.2, 15.6, 'x'], ['upHall', 'upSW', 63.2, 22.5, 'x'], ['upHall', 'upNurse', 66.6, 24.2, 'z'], ['upHall', 'upEast', 71.2, 22.6, 'x'],
    ['upEast', 'upGarret', 77.2, 17.2, 'z'], ['upNorth', 'upWest', 41.15, 16.0, 'x'], ['upWest', 'upOffice', 28.8, 7.6, 'z'],
    ['hall', 'upHall', 0, 0, 'stair'],
    ['bCellar', 'bKitchen', 86.5, 17.6, 'z'], ['bKitchen', 'bBed', 88.0, CBZ, 'z'],
  ];
  const stairPath = [[69.2, MF, 21.2], [69.2, ST.land, ST.zt - 0.3], [65.0, ST.land, 9.4], [65.0, UP, ST.zu + 0.2], [65.0, UP, ST.zu + 1.8]];
  const centres = { sh: [SH.LX, SH.LZ], porch: [66.7, 41.5], kporch: [66.5, -23] };
  for (const rm of [...rooms, ...rooms2, ...roomsB]) centres[rm.id] = [(rm.r[0] + rm.r[1]) / 2, (rm.r[2] + rm.r[3]) / 2];
  const roomOf = (X, Z, fy) => {
    if (below(fy)) {
      for (const rm of roomsB) if (inR(X, Z, rm.r, -0.2)) return rm.id;
      return null;
    }
    if (upper(fy)) {
      if (stairAt(X, Z) !== null) return 'hall';
      for (const rm of rooms2) if (inR(X, Z, rm.r, -0.2)) return rm.id;
      return null;
    }
    const [lx, lz] = shLocal(X, Z);
    if (Math.abs(lx) < SH.LX + 4.5 && lz > -SH.LZ && lz < SH.LZ + 7) return 'sh';
    for (const rm of rooms) if (inR(X, Z, rm.r, -0.2)) return rm.id;
    if (inR(X, Z, [D.mporch.X0, D.mporch.X1, D.mporch.Z0, D.mporch.Z1], -0.3)) return 'porch';
    if (inR(X, Z, [D.kporch.X0, D.kporch.X1, D.kporch.Z0, D.kporch.Z1], -0.3)) return 'kporch';
    return null;
  };
  const floorOf = (id) => (id === 'sh' ? 0 : roomsB.some((rm) => rm.id === id) ? BF : rooms2.some((rm) => rm.id === id) ? UP : ['ca', 'kitchen', 'northBed', 'kporch'].includes(id) ? KF : MF);
  const via = (a, b) => {
    const ra = roomOf(a.x + OX, a.z + OZ, a.y - CONFIG.eye), rb = roomOf(b.x + OX, b.z + OZ, b.y - CONFIG.eye);
    if (!ra || !rb || ra === rb) return [];
    const prev = { [ra]: null }, q = [ra];
    while (q.length) {
      const n = q.shift();
      if (n === rb) break;
      for (const l of links) for (const [p, o] of [[l[0], l[1]], [l[1], l[0]]]) if (p === n && !(o in prev)) { prev[o] = { from: n, l }; q.push(o); }
    }
    if (!(rb in prev)) return [];
    const path = [];
    for (let n = rb; prev[n]; n = prev[n].from) path.unshift({ from: prev[n].from, to: n, l: prev[n].l });
    const pts = [];
    const eyeV = ([X, fy, Z]) => new THREE.Vector3(X - OX, fy + CONFIG.eye, Z - OZ);
    for (const { from, to, l } of path) {
      const [, , X, Z, ax] = l;
      if (ax === 'stair') { pts.push(...(from === 'hall' ? stairPath : [...stairPath].reverse()).map(eyeV)); continue; }
      const p = (r) => {
        const c = centres[r], s = ax === 'x' ? Math.sign(c[0] - X) : Math.sign(c[1] - Z);
        const off = 1.4 + ((r === 'dining' && (from === 'sh' || to === 'sh')) ? 2.4 : 0);
        return new THREE.Vector3((ax === 'x' ? X + s * off : X) - OX, floorOf(r) + CONFIG.eye, (ax === 'x' ? Z : Z + s * off) - OZ);
      };
      pts.push(p(from), p(to));
    }
    return pts;
  };

  const origDoors = doors.concat(wing.doors.map((d) => {
    const tr = (p) => [p[0] + SH.LX - OX, p[1], p[2] + SH.LZ - OZ];
    return { ...d, route: { out: tr(d.route.out), mid: tr(d.route.mid), in: tr(d.route.in) }, hit: (p) => d.hit(new THREE.Vector3(p.x + OX - SH.LX, p.y, p.z + OZ - SH.LZ)) };
  }));
  apply();
  const floors = [parts.floors, parts.floor2, parts.cellar, parts.stair, parts.mporch80, parts.mporchNow, parts.kporch, parts.passage, ...wing.floors].filter(Boolean);
  return { root, parts: { ...parts, ...wing.parts }, materials: M, setFinish, onCut, doors: origDoors, canStand, via, floors, state: st,
    noGroundPlane: true, groundAt: (x, z) => H(x + OX, z + OZ), printRoots: { sh: wingGroup } };
}

// A brick chimney stack: four sides with the courses level (u round the stack, v up), in feet.
function stack(g, x0, x1, z0, z1, y0, y1) {
  const c = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
  let u = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, az] = c[i], [bx, bz] = c[(i + 1) % 4], L = Math.hypot(bx - ax, bz - az);
    const n = V(-(bz - az), 0, bx - ax).normalize();         // outward (until 2026-11-23 inward: the far faces showed)
    g.quad('brickW', [V(ax, y0, az), V(bx, y0, bz), V(bx, y1, bz), V(ax, y1, az)], [[u, y0], [u + L, y0], [u + L, y1], [u, y1]], n);
    u += L;
  }
}

// A planar roof face (as in Strangers' Hall): top and underside, and the listed edges closed.
function roofQuad(g, pts, E, th, edges = [0]) {
  const n = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[2], pts[0])).normalize();
  if (n.y < 0) n.negate();
  const S = n.clone().cross(E).normalize();
  const uv = (p) => [p.dot(E), p.dot(S)];
  const down = (p) => p.clone().addScaledVector(n, -th);
  for (let i = 1; i < pts.length - 1; i++) {
    g.tri('roof', [pts[0], pts[i], pts[i + 1]], [uv(pts[0]), uv(pts[i]), uv(pts[i + 1])], n);
    g.tri('roofUnder', [down(pts[0]), down(pts[i]), down(pts[i + 1])], [uv(pts[0]), uv(pts[i]), uv(pts[i + 1])], n.clone().negate());
  }
  for (const i of edges) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const out = new THREE.Vector3().subVectors(b, a).cross(n).normalize();
    g.quad('trim', [a, b, down(b), down(a)], [[0, 0], [a.distanceTo(b), 0], [a.distanceTo(b), th], [0, th]], out);
  }
}

// A sawn scroll bracket hanging under a cornice or porch beam, from A reaching out along F.
function bracket80(g, A, F, size) {
  const pts = [[0, 0], [size, 0]];
  for (let k = 1; k < 10; k++) { const a = Math.PI / 2 * k / 10; pts.push([size - size * Math.sin(a), -size + size * Math.cos(a)]); }
  pts.push([0, -size * 1.3]);
  const side = V(-F.z, 0, F.x);
  slab(g, { front: 'trim' }, frameP(A.clone().addScaledVector(side, -0.06), F, Y, side), pts, { w0: 0, w1: 0.12 });
}
