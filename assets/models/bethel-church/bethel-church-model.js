// Bethel church and college, Polk County, Oregon (raised 4 July 1855, dedicated 22 October 1855): the 3D model, in code.
//
// Units are FEET. x to the right across the front, y up, z out of the front; the origin is the middle of the house at the
// main floor. Which way the house faced is not recorded, so there is no compass here.
// REC: recorded (36 by 44 ft, two storeys, ceilings 12 and 10 ft, 29 windows; a church room 36 ft square). FIT: worked out
// from its two photographs with the recorded 36 by 44 ft as the ruler (planning/3d-models/bethel-church/measure_photos.py).
// PHOTO: seen on a photograph. GUESS: no source. See planning/3d-models/bethel-church/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, frameP, PLAN, std, meshes, clamp } from '../kit.js';
import { gableRoof } from '../frame-church.js';
import { wallFrame, framedWall, window2, doorFrame, innerCase, singleLeaf, panelLeaf, flight, balustrade, stove, schoolDesk, landWithHoles, walker } from '../storeys.js';
import { bench } from '../kit.js';
import { addFurnitureTextures, furnitureMaterials, place, table, chair, misc } from '../furniture.js';

export const D = {
  X: 36, Z: 44,                                                             // REC
  t: 0.5, foot: -0.62,                                                      // GUESS; FIT (the door sills above the foot of the boards)
  f2: 12, c1: 11.2, c2: 21.4,                                               // REC ("12 and 10 ft"): they fit the photographs only as floor to floor
  eave: 22.2, over: 1.09, ridge: 34.19, soffit: 21.35,                      // FIT
  door: { x: [-9.67, 10.18], half: 1.83, v1: 7.54 },                        // FIT
  up: { x: [-9.98, -0.11, 9.76], half: 1.66, v0: 14.74, v1: 19.87 },        // FIT
  gab: { x: [-5.01, 4.75], half: 1.28, v0: 22.75, v1: 28.18 },              // FIT
  side: { half: 1.23, v0: 4.01, v1: 10.04, left: [17.36, 5.57, -6.03, -16.37], right: [12.14, 1.48, -9.04, -18.79] },   // FIT
  chim: [[1.7, 6.0], [0.5, -11.6]], chimW: 1.45, chimTop: 37.95,            // PHOTO: where the sight lines of the two photographs cross
  part: 14,                                                                 // REC (44 ft less a room 36 ft square)
  mid: -3.5,                                                                // GUESS: halfway between the chimneys, clear of every window
};
const HX = D.X / 2, HZ = D.Z / 2, { t } = D, IX = HX - t, IZ = HZ - t, HW = 0.22;

export const groundAt = (x, z) => {                                         // level by the house, falling to where both photographers stood (FIT)
  const r = Math.max(Math.hypot(x, z) - 26, 0), k = clamp(r / 75, 0, 1);
  return -1.25 - 1.8 * k * k * (3 - 2 * k);
};

export const CONFIG = {
  title: 'Bethel Church and College',
  file: 'bethel-church-oregon',
  stl: { scale: 100, header: 'Bethel church and college, Polk County OR, 1:100, millimetres' },
  eye: 5.25, ground: -1.25, center: [0, 0, 0],
  fov: { out: 40, in: 66 }, exposure: { out: 1.0, in: 1.2 },
  fog: [300, 1000],
  sun: { pos: [-70, 80, 85], target: [0, 6, 0], box: 52, far: 300, mapSize: 2048, intensity: 2.7 },
  orbit: { min: 26, max: 190, polar: 1.52, low: 4.5, box: [[-30, -2, -30], [30, 28, 40]], safe: 52, safeY: 12 },
  inLights: [[-9, 9, 17.8, 0xfff6e8, 35], [-9, 9.6, 5, 0xfff6e8, 45], [9, 9.6, 5, 0xfff6e8, 45], [0, 9.6, -13, 0xfff6e8, 50], [-6, 20, 17.8, 0xfff6e8, 32], [-9, 20, 5, 0xfff6e8, 42], [9, 20, 5, 0xfff6e8, 36], [0, 20, -12.5, 0xfff6e8, 48]],
  horizon: { hills: 1.7 },
  trees: { n: 22, rMin: 170, rMax: 280, seed: 31, at: [[74, -62, 'broad', 1.05], [-88, -70, 'broad', 1], [96, -20, 'broad', 0.9], [-118, 30, 'broad', 1.1]] },
  layers: { floor: -1 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: ['r_roof', 'r_cornice'],
  views: {
    outside: { mode: 'out', pos: [-53, 9, 74], target: [0, 9.5, 4] },
    front: { mode: 'out', pos: [0, 10, 92], target: [0, 10, 22] },
    right: { mode: 'out', pos: [78, 9, 34], target: [4, 10, 0] },
    entry: { mode: 'in', pos: [-5.4, 0, 19.4], yaw: -82, pitch: 0 },
    inside: { mode: 'in', pos: [-6.1, 0, 11.6], yaw: -10, pitch: -3 },
    pulpit: { mode: 'in', pos: [-3.4, 0.9, -18.8], yaw: 188, pitch: -5 },
    stair: { mode: 'in', pos: [-1.5, 12, 19.6], yaw: -76, pitch: -10 },
    upstairs: { mode: 'in', pos: [-16, 12, 12.6], yaw: -66, pitch: -6 },
    rear: { mode: 'in', pos: [16.2, 12, -5], yaw: 56, pitch: -7 },
    plan: { mode: 'out', pos: [0, 78, 0.6], target: [0, 0, 0], cut: true },
  },
  reveal: { furniture: 'inside', cutaway: 'out:-30,50,44:0,4,0' },
  hint: {},
};

function makeMaterials(T) {
  addFurnitureTextures(T);
  return {
    ...furnitureMaterials(T),
    siding: std({ map: T.clapWhite, color: 0xefeee8, roughness: 0.8 }),
    sheath: std({ map: T.boards, color: 0xb9a68c, roughness: 0.95 }),
    plaster: std({ map: T.plaster, color: 0xf1ecdf, roughness: 0.94 }),
    trim: std({ color: 0xf0efe9, roughness: 0.65 }),
    door: std({ color: 0xdedbd0, roughness: 0.6 }),
    knob: std({ color: 0x5b5040, roughness: 0.4, metalness: 0.5 }),
    roofTop: std({ map: T.shingles, color: 0xb3aca0, roughness: 0.97 }),
    roofEdge: std({ color: 0x8d8578, roughness: 0.95 }),
    floor: std({ map: T.floorPine, color: 0xc2a27a, roughness: 0.65 }),
    stone: std({ map: T.stone, color: 0xa9a294, roughness: 0.95 }),
    under: std({ color: 0x2a2621, roughness: 1 }),
    brick: std({ map: T.brickRedRun, color: 0x9c8577, roughness: 0.95 }),
    soot: std({ color: 0x1b1816, roughness: 1 }),
    iron: std({ color: 0x2b2926, roughness: 0.55, metalness: 0.5 }),
    bench: std({ map: T.fuGrain, color: 0xb98a58, roughness: 0.65 }),
    post: std({ color: 0xe6dfcf, roughness: 0.75 }),
    board: std({ color: 0x23282a, roughness: 0.8 }),
    wood: std({ map: T.timber, color: 0xcdbfa8, roughness: 0.95 }),
    glass: std({ color: 0xbdd0d6, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    grass: std({ map: T.grass, roughness: 1 }),
  };
}

export function build(T) {
  const M = makeMaterials(T);
  const root = new THREE.Group(); root.name = 'Bethel';
  const geos = {}, G = (n) => geos[n] || (geos[n] = new Geo());
  const S = (p) => (n) => G(p + n);                                     // m_ main floor, u_ second floor, r_ roof; mf_, uf_ their furniture
  const st = { furniture: 'on', cutaway: 'main' };
  const doors = [];

  // four walls seen from outside, u to the right: f front, r right, b back, l left
  const W = { f: wallFrame(-HX, HZ, HX, HZ), r: wallFrame(HX, HZ, HX, -HZ), b: wallFrame(HX, -HZ, -HX, -HZ), l: wallFrame(-HX, -HZ, -HX, HZ) };
  const U = { f: (x) => x + HX, b: (x) => HX - x, r: (z) => HZ - z, l: (z) => z + HZ };
  const L = { f: D.X, b: D.X, r: D.Z, l: D.Z }, hole = (u, q) => rect(u - q.half, u + q.half, q.v0, q.v1);
  // panes of one size throughout, about 10 by 14 in: the lower side windows nine over six, the rest six over six, the wide ones in front eight over eight (PHOTO)
  const low = { ...D.side, cols: 3, rows: 3, rows2: 2, meet: 0.4, casing: 0.34, cap: 0.1 }, upS = { half: D.side.half, v0: D.up.v0, v1: D.up.v1, cols: 3, rows: 2, casing: 0.34, cap: 0.1 };
  const upF = { ...D.up, cols: 4, rows: 2, casing: 0.34, cap: 0.1 }, gab = { ...D.gab, cols: 3, rows: 2, casing: 0.34, cap: 0.1, inside: false }, dr = { half: D.door.half, v0: 0, v1: D.door.v1 };
  const backX = [-9.9, 0, 9.9];                                         // GUESS: the back's eight windows in the pattern of the front, three, three and two

  // ---------------- the walls, storey by storey
  {
    const g = S('m_'), plan = { f: [[], D.door.x.map(U.f)], b: [backX.map(U.b), []], l: [D.side.left.map(U.l), []], r: [D.side.right.map(U.r), []] };
    for (const [k, [wins, drs]] of Object.entries(plan)) {
      framedWall(g, W[k].P, { L: L[k], v0: D.foot, v1: D.f2 - 0.1, p0: 0, p1: D.c1, t, holes: [...wins.map((u) => hole(u, low)), ...drs.map((u) => hole(u, dr))] });
      for (const u of wins) window2(g, W[k].P, u, t, low);
      for (const u of drs) doorFrame(g, W[k].P, u, t, { ...dr, sill: 'wood', casing: 0.4, cap: 0 });
    }
  }
  {
    const g = S('u_'), plan = { f: [D.up.x.map(U.f), upF], b: [backX.map(U.b), upS], l: [D.side.left.map(U.l), upS], r: [D.side.right.map(U.r), upS] };
    for (const [k, [wins, q]] of Object.entries(plan)) {
      framedWall(g, W[k].P, { L: L[k], v0: D.f2 - 0.1, v1: D.soffit + 0.2, p0: D.f2, p1: D.c2, t, holes: wins.map((u) => hole(u, q)) });
      for (const u of wins) window2(g, W[k].P, u, t, q);
    }
  }
  for (const [pre, v0, v1] of [['m_', D.foot, D.f2 - 0.1], ['u_', D.f2 - 0.1, D.soffit]]) for (const k of 'fblr') for (const [a, c] of [[-0.05, 0.45], [L[k] - 0.45, L[k] + 0.05]]) slab(G(pre + 'trim'), { front: 'trim' }, W[k].P, rect(a, c, v0, v1), { w0: -0.06, w1: 0 });

  // ---------------- the roof, a closed gable front and back; chimneys on the ridge
  const roof = gableRoof(S('r_'), { LX: HX, LZ: HZ, eave: HX + D.over, yEave: D.eave, yRidge: D.ridge, verge: D.over, soffit: D.soffit, full: true, rake: 0.7 });
  for (const k of 'fb') {
    const g = S('r_'), us = D.gab.x.map((x) => U[k](x)), y0 = D.soffit;
    slab(g('walls'), { front: 'siding', back: 'sheath', side: 'siding', hole: 'trim' }, W[k].P, [[0, y0], [D.X, y0], [D.X, roof.under(HX)], [HX, roof.under(0)], [0, roof.under(HX)]], { holes: us.map((u) => hole(u, gab)), w0: 0, w1: 0.3 });
    for (const u of us) window2(g, W[k].P, u, 0.3, gab);
  }
  for (const [x, z] of D.chim) {
    const g = G('r_chimneys'), h = D.chimW / 2, top = D.chimTop;
    g.box('brick', [x - h, D.c2 + 0.2, z - h], [x + h, top - 0.5, z + h]); g.box('brick', [x - h - 0.12, top - 0.75, z - h - 0.12], [x + h + 0.12, top - 0.25, z + h + 0.12]);
    g.box('brick', [x - h, top - 0.25, z - h], [x + h, top, z + h]); g.box('soot', [x - h + 0.35, top - 0.02, z - h + 0.35], [x + h - 0.35, top + 0.02, z + h - 0.35]);
  }

  // ---------------- what it stands on: blocks under the sills, with daylight between them on the left side (PHOTO)
  {
    const g = G('b_foot');
    for (const x of [-HX, HX]) g.box('under', [x - Math.sign(x) * 1.3 - 0.1, -2.2, -HZ + 1.3], [x - Math.sign(x) * 1.3 + 0.1, -0.2, HZ - 1.3]);
    for (const z of [-HZ, HZ]) g.box('under', [-HX + 1.3, -2.2, z - Math.sign(z) * 1.3 - 0.1], [HX - 1.3, -0.2, z - Math.sign(z) * 1.3 + 0.1]);
    for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) { const z = -HZ + 1 + i * (D.Z - 2) / 6; g.box('stone', [s * HX - 0.62 - s * 0.7, -2.4, z - 0.85], [s * HX + 0.62 - s * 0.7, D.foot + 0.05, z + 0.85]); }
    for (let i = 1; i < 5; i++) for (const s of [-1, 1]) { const x = -HX + 1 + i * (D.X - 2) / 5; g.box('stone', [x - 0.85, -2.4, s * HZ - 0.62 - s * 0.7], [x + 0.85, D.foot + 0.05, s * HZ + 0.62 - s * 0.7]); }
    g.box('wood', [-HX + 0.1, D.foot - 0.05, -HZ + 0.1], [HX - 0.1, -0.2, HZ - 0.1]);
  }

  // ---------------- floors and ceilings; the stair in the right-hand front corner, where there is no window on either floor (GUESS)
  const P0 = D.part, ST = { x0: 14.0, z0: P0 + HW, z1: 17.6, run: 0.82, n1: 3, n2: 14 }, rise = D.f2 / (ST.n1 + ST.n2), yl = ST.n1 * rise, xt = ST.x0 - (ST.n2 - 1) * ST.run;
  const well = [xt - 0.05, ST.x0, ST.z0, ST.z1], wellP = [[well[0], well[2]], [well[1], well[2]], [well[1], well[3]], [well[0], well[3]]];
  slab(G('m_floor'), { front: 'under', back: 'floor', side: 'floor' }, PLAN, rect(-IX, IX, -IZ, IZ), { w0: -0.2, w1: 0 });
  slab(G('u_floor'), { front: 'plaster', back: 'floor', side: 'floor', hole: 'trim' }, PLAN, rect(-IX, IX, -IZ, IZ), { holes: [wellP], w0: D.c1, w1: D.f2 });
  slab(G('r_ceiling'), { front: 'plaster', back: 'sheath' }, PLAN, rect(-IX, IX, -IZ, IZ), { w0: D.c2, w1: D.c2 + 0.2 });

  // ---------------- inside walls: an entry eight feet deep, which leaves the church a room 36 ft square (REC); the rest GUESS
  const IH = 7.1, four = (g, w, h) => panelLeaf(g, w, h, { panels: [[0.12, 0.46, 0.07, 0.4], [0.54, 0.88, 0.07, 0.4], [0.12, 0.46, 0.48, 0.94], [0.54, 0.88, 0.48, 0.94]] });
  const still = [];
  const cross = (pre, z, y0, y1, xs, swing) => {
    const P = frameP(V(-IX, 0, z), V(1, 0, 0), Y, V(0, 0, 1)), g = G(pre + 'inner');
    slab(g, { front: 'plaster', hole: 'trim' }, P, rect(0, 2 * IX, y0, y1), { holes: xs.map((x) => rect(x + IX - 1.5, x + IX + 1.5, y0, y0 + IH)), w0: -HW, w1: HW });
    for (const x of xs) {
      innerCase(G(pre + 'trim'), P, x + IX, 1.5, y0, y0 + IH, HW);
      const wl = { P: (u, v, w) => P(u, v, -w), T: V(1, 0, 0), N: V(0, 0, 1) }, s = swing === 0 ? 1 : x < 0 ? -1 : 1;   // standing open, against the wall beyond
      const d = singleLeaf(root, M, wl, x + IX - s * 1.46, y0 + 0.04, { W: 2.92, H: IH - 0.06, s, w: HW - 0.08, id: 'inner', draw: four });
      d.pivot.rotation.y = d.sign * 2.88; d.wrap.userData.storey = pre[0]; still.push(d.wrap);
    }
    for (const s of [-1, 1]) { let a = 0; for (const [p, q] of [...xs.map((x) => [x + IX - 1.92, x + IX + 1.92]), [2 * IX, 2 * IX]]) { if (p > a) slab(G(pre + 'trim'), { front: 'trim' }, P, rect(a, p, y0, y0 + 0.55), s < 0 ? { w0: -HW - 0.06, w1: -HW } : { w0: HW, w1: HW + 0.06 }); a = q; } }
  };
  cross('m_', P0, 0, D.c1, [-6.1, 6.1]); cross('u_', P0, D.f2, D.c2, [-6.1]); cross('u_', D.mid, D.f2, D.c2, [12.6], 0);
  for (const [pre, y] of [['m_', 0], ['u_', D.f2]]) {                    // skirtings on the outer walls
    const g = G(pre + 'trim'), b = (x0, x1, z0, z1) => g.box('trim', [x0, y, z0], [x1, y + 0.55, z1]);
    b(-IX, IX, -IZ, -IZ + 0.06); b(-IX, -IX + 0.06, -IZ, IZ); b(IX - 0.06, IX, -IZ, IZ);
    let a = -IX; for (const x of pre === 'm_' ? [...D.door.x, 99] : [99]) { const e = Math.min(IX, x - D.door.half - 0.4); if (e > a) b(a, e, IZ - 0.06, IZ); a = x + D.door.half + 0.4; }
  }

  // ---------------- the stair: three steps back from the front, a corner landing, then up along the inside wall
  const atUp = flight(G('m_stair'), { xf: ST.x0, dir: -1, z0: ST.z0, z1: ST.z1 - 0.1, y0: yl, y1: D.f2, n: ST.n2, run: ST.run });
  {
    const g = G('m_stair'), x0 = ST.x0, x1 = IX, o = { keys: { '+b': 'floor' } };
    g.box('trim', [x0, 0, ST.z0], [x1, yl, ST.z1], o);
    for (let i = 1; i < ST.n1; i++) g.box('trim', [x0, 0, ST.z1], [x1, yl - i * rise, ST.z1 + i * ST.run], o);
    const zr = ST.z1 - 0.2, r = G('m_rails');
    for (let i = 0; i < ST.n2 - 1; i++) for (const q of [0.28, 0.75]) { const x = ST.x0 - (i + q) * ST.run, y = yl + (i + 1) * rise; if (y < D.f2 - 0.4) r.box('trim', [x - 0.05, y, zr - 0.05], [x + 0.05, y + 2.45 + q * rise, zr + 0.05]); }
    r.beam('bench', V(ST.x0, yl + rise + 2.45, zr), V(xt, D.f2 + 2.45, zr), 0.2, 0.17);
    r.box('bench', [ST.x0 - 0.18, 0, zr - 0.18], [ST.x0 + 0.18, yl + 3.5, zr + 0.18]);
    balustrade(r, [V(ST.x0 + 0.1, yl, zr), V(ST.x0 + 0.1, rise, ST.z1 + 1.64)], { h: 2.6, rail: 'bench', step: 0.5 });
    const u = G('u_rails');
    balustrade(u, [V(well[0], D.f2, ST.z1 + 0.1), V(well[1] + 0.1, D.f2, ST.z1 + 0.1)], { h: 2.7, rail: 'bench', step: 0.5 });
    balustrade(u, [V(well[1] + 0.1, D.f2, ST.z0 + 0.1), V(well[1] + 0.1, D.f2, ST.z1 + 0.1)], { h: 2.7, rail: 'bench', step: 0.5, posts: false });
  }

  // ---------------- the front doors
  {
    const near = (x) => (p) => Math.abs(p.x - x) < 2 && Math.abs(p.z - HZ) < 1.2 && p.y > -0.7 && p.y < 7.7;
    D.door.x.forEach((x, i) => {
      const s = i ? 1 : -1;                                             // each hung on its outer side (GUESS)
      const d = singleLeaf(root, M, W.f, U.f(x) + s * (D.door.half - 0.11), 0.04, { W: 2 * D.door.half - 0.22, H: D.door.v1 - 0.16, s: -s, w: 0.24, id: i ? 'right door' : 'left door', draw: four,
        route: { pre: [[x, groundAt(x, 46), 44]], out: [x, -1.2, 26], mid: [x, 0, HZ - 0.3], in: [x - s * 0.6, 0, 19.2] }, hit: near(x) });
      d.wrap.userData.storey = 'm'; still.push(d.wrap); doors.push(d);
    });
  }

  // ---------------- furniture: all of it GUESS, after plain country churches and schools of the 1850s
  const rows = [11, 8.1, 5.2, 2.3, -0.6, -3.5, -6.4, -9.3, -12.2];
  {
    const g = G('mf_seats'), F = V(0, 0, -1);
    for (const z of rows) { for (const s of [-1, 1]) bench(g, 'bench', V(s * 12.4, 0, z), F, 9.2, { seat: 1.45, depth: 1.1, backTop: 2.9, legs: 3 }); if (D.chim.every((c) => Math.abs(c[1] - z) > 2.5)) bench(g, 'bench', V(0, 0, z), F, 8.6, { seat: 1.45, depth: 1.1, backTop: 2.9, legs: 3 }); }
    const p = G('mf_pulpit');
    p.box('trim', [-6.5, 0, -IZ], [6.5, 0.9, -17.2], { keys: { '+b': 'floor' } }); p.box('trim', [-2, 0, -17.2], [2, 0.45, -16.3], { keys: { '+b': 'floor' } });
    p.box('bench', [-1.5, 0.9, -18.3], [1.5, 4.4, -17.5]); p.box('bench', [-1.75, 4.4, -18.5], [1.75, 4.52, -17.35]); p.box('bench', [-1.65, 0.9, -18.4], [1.65, 1.35, -17.42]);
    for (const x of [-0.75, 0.75]) p.box('trim', [x - 0.55, 1.8, -17.5], [x + 0.55, 3.9, -17.46]);
    p.beam('bench', V(0, 4.6, -18.35), V(0, 4.95, -17.55), 1.7, 0.08); p.beam('fuIvory', V(0, 4.72, -18.22), V(0, 5.0, -17.7), 1.1, 0.14);
    table.work(place(p, 0, 0, -14.9, 's'), { L: 3.6, Wd: 2 });
    for (const x of [-2.9, 2.9]) chair.windsor(place(p, x, 0.9, -20.3, 's'), { key: 'fuOak' });
    const so = G('mf_stoves');
    for (const [, z] of D.chim) stove(so, 0, 0, z, D.c1);
    const po = G('m_posts'); for (const z of [0.95, -8]) { po.box('post', [-0.3, 0, z - 0.3], [0.3, D.c1 - 0.8, z + 0.3]); po.box('post', [-0.75, D.c1 - 1.1, z - 0.3], [0.75, D.c1 - 0.8, z + 0.3]); }
    po.box('post', [-0.4, D.c1 - 0.8, -IZ], [0.4, D.c1, P0 - HW]);
  }
  {
    const g = G('uf_desks'), y = D.f2, E = V(1, 0, 0), so = G('uf_stoves');
    const room = (zs, xs, zt) => {
      for (const x of xs) for (const z of zs) schoolDesk(g, V(x, y, z), E, 4.4);
      g.box('trim', [12.9, y, zt - 4], [IX, y + 0.5, zt + 4], { keys: { '+b': 'floor' } });
      table.work(place(g, 14.2, y + 0.5, zt, 'w'), { L: 3.8, Wd: 2, key: 'fuOak' }); chair.windsor(place(g, 16.2, y + 0.5, zt, 'w'), { key: 'fuOak' });
      g.box('board', [IX - 0.12, y + 3.4, zt - 3.4], [IX - 0.02, y + 7, zt + 3.4]); for (const [a, b, c, d] of [[3.25, 3.4, -3.55, 3.55], [7, 7.15, -3.55, 3.55], [3.25, 7.15, -3.55, -3.4], [3.25, 7.15, 3.4, 3.55]]) g.box('bench', [IX - 0.18, y + a, zt + c], [IX - 0.02, y + b, zt + d]);
    };
    room([10.9, -0.6], [-12.6, -8.4, -4.2, 4.4, 8.6], 6.8); room([5.2], [-12.6, -8.4, -4.2], 6.8);
    room([-7.0, -18.6], [-12.6, -8.4, -4.2, 4.4, 8.6], -13.9); room([-12.6], [-12.6, -8.4, -4.2], -13.9);
    for (const [, z] of D.chim) { stove(so, 1.9, y, z, D.c2); so.addBuffer('iron', new THREE.CylinderGeometry(0.25, 0.25, D.c2 - y, 12), new THREE.Matrix4().makeTranslation(0, (D.c2 + y) / 2, z)); }
    table.bookcase(place(g, -9.9, y, -IZ + 0.72, 's'), { L: 4.2, D: 1.3, H: 7.4, key: 'fuPine' });   // "a well-selected library, and choice apparatus" (Bancroft, in Rushford p. 226)
    const gl = place(g, -5.6, y, -IZ + 1.1, 's'); table.work(gl, { L: 3, Wd: 1.6, key: 'fuPine' });
    g.addBuffer('fuPaintGreen', new THREE.SphereGeometry(0.55, 20, 14), new THREE.Matrix4().makeTranslation(-5.9, y + 3.35, -IZ + 1.1)); g.addBuffer('fuBrass', new THREE.CylinderGeometry(0.08, 0.35, 0.35, 12), new THREE.Matrix4().makeTranslation(-5.9, y + 2.65, -IZ + 1.1));
  }

  // ---------------- a crooked post with an arm, and something small hanging from it, 23 ft in front of the left door (PHOTO; perhaps a bell)
  {
    const g = G('y_post'), gy = groundAt(-12.3, 45), o = { up: V(0, 0, 1) };
    g.beam('wood', V(-12.3, gy - 1, 45), V(-12.0, 3.6, 45), 0.55, 0.6, o); g.beam('wood', V(-12.0, 3.5, 45), V(-9.6, 8.6, 45), 0.42, 0.45, o);
    g.beam('wood', V(-9.9, 7.7, 45), V(-8.3, 2.6, 45), 0.2, 0.22, o); g.beam('wood', V(-9.8, 8.55, 45), V(-5.3, 8.75, 45), 0.25, 0.3, o);
    const bell = [[0.06, 0.62], [0.2, 0.58], [0.28, 0.4], [0.33, 0.18], [0.46, 0.02], [0.47, 0]].map(([r, y]) => new THREE.Vector2(r, y));
    g.addBuffer('iron', new THREE.LatheGeometry(bell, 18), new THREE.Matrix4().makeTranslation(-7.65, 7.3, 45)); g.beam('iron', V(-7.65, 7.9, 45), V(-7.65, 8.6, 45), 0.07, 0.07);
  }

  // ---------------- meshes, ground
  const parts = meshes(geos, M, root);
  parts.y_post.userData.noPrint = true;
  root.add(landWithHoles(M, groundAt, [[-HX + 0.9, HX - 0.9, -HZ + 0.9, HZ - 0.9]]));

  let cutOn = false;
  const need = { b: 0, m: 1, u: 2, r: 3, y: 0 };
  const lvl = () => (!cutOn ? 3 : st.cutaway === 'second' ? 2 : 1);
  const apply = () => {
    for (const [n, o] of Object.entries(parts)) o.visible = lvl() >= need[n[0]] && (n[1] !== 'f' || st.furniture === 'on');
    for (const o of still) o.visible = lvl() >= need[o.userData.storey];
  };

  // ---------------- walking
  const rm = (id, x0, x1, z0, z1, y) => ({ id, r: [x0, x1, z0, z1], y }), F2 = D.f2;
  const rooms = [rm('entry', -IX, IX, P0 + HW, IZ, 0), rm('church', -IX, IX, -IZ, P0 - HW, 0), rm('hall', -IX, IX, P0 + HW, IZ, F2), rm('schoolA', -IX, IX, D.mid + HW, P0 - HW, F2), rm('schoolB', -IX, IX, -IZ, D.mid - HW, F2)];
  const links = [['entry', 'church', -6.1, P0, 'z'], ['entry', 'church', 6.1, P0, 'z'], ['hall', 'schoolA', -6.1, P0, 'z'], ['schoolA', 'schoolB', 12.6, D.mid, 'z']];
  const xm = (ST.x0 + IX) / 2, zm = (ST.z0 + ST.z1) / 2;
  const at = (x, z) => {
    if (x > ST.x0 + 0.1 && x < IX - 0.4) { if (z > ST.z0 + 0.3 && z <= ST.z1) return yl; for (let i = 1; i < ST.n1; i++) if (z > ST.z1 + (i - 1) * ST.run && z <= ST.z1 + i * ST.run) return yl - i * rise; }
    return x <= ST.x0 + 0.1 ? atUp(x, z) : null;
  };
  const stairs = [{ a: 'entry', b: 'hall', at, path: [[xm - 0.6, 0, ST.z1 + 2.6], [xm, 2 * rise, ST.z1 + 0.4], [xm, yl, zm], [ST.x0 - 0.4, yl + rise, zm], [xt, F2, zm], [xt - 1.6, F2, zm + 0.6], [xt - 1.6, F2, 19.6]] }];
  const seats = [[-17.2, -7.6, -13.2, 12.4, 0], [7.6, 17.2, -13.2, 12.4, 0], [-4.5, 4.5, -7.4, 3.4, 0], [-4.5, 4.5, 10, 12.4, 0], [-1.2, 1.2, 4.6, 7.4, 0], [-1.2, 1.2, -13, -10.2, 0], [-1.9, 1.9, -18.5, -17.4, 0], [-2, 2, -16, -13.9, 0]];
  const desks = [[10.9, -15.6, -3.2], [10.9, 1.8, 9.6], [-0.6, -15.6, -3.2], [-0.6, 1.8, 9.6], [5.2, -15.6, -3.2], [-7, -15.6, -3.2], [-7, 1.8, 9.6], [-18.6, -15.6, -3.2], [-18.6, 1.8, 9.6], [-12.6, -15.6, -3.2]].map(([z, x0, x1]) => [x0, x1, z - 2.2, z + 2.2, F2]);
  const fixed = [[8.6, 13.8, ST.z0, ST.z1, 0], [well[0] + 0.5, well[1], ST.z0, ST.z1, F2], ...D.chim.map(([, z]) => [-0.3, 2.9, z - 1, z + 1, F2])], blocks = [...fixed, ...seats, ...desks];
  const walk = walker({ eye: CONFIG.eye, rooms, links, stairs, blocks,
    raised: () => (st.furniture === 'off' ? [] : [[-6.5, 6.5, -IZ, -17.2, 0.9, 'church'], [-2, 2, -17.2, -16.3, 0.45, 'church']]) });
  const upper = new Set(['hall', 'schoolA', 'schoolB']); walk.ok.room = (id) => !upper.has(id) || lvl() >= 2;
  const setFinish = (n, v) => { st[n] = v; blocks.length = 0; blocks.push(...fixed, ...(st.furniture === 'on' ? [...seats, ...desks] : [])); apply(); };
  apply();
  return { root, parts, materials: M, setFinish, onCut: (on) => { cutOn = on; apply(); }, doors, canStand: walk.canStand, via: walk.via,
    floors: [parts.m_floor, parts.u_floor, parts.m_stair, parts.mf_pulpit].filter(Boolean), state: st, noGroundPlane: true, groundAt };
}
