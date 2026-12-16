// Mars' Hill, the home and college of T. B. Larimore (Florence, Alabama; built 1870, burned 2018): the 3D model, in code.
//
// Units are FEET. x east, y up, z south; the origin is the middle of the house at the main floor. The front faces WEST
// (the wall x = -19.08), as the National Register nomination says.
// NR: the nomination of 1974. FIT: worked out from the photographs of 1900 and 1972 together, with the surveyed 48 ft by
// 38 ft 2 in as the ruler (planning/3d-models/mars-hill/measure_photos.py). PHOTO: read off one photograph. ENGR: the
// bird's-eye engraving "Mars' Hill, Alabama-1876". GUESS: no source. See planning/3d-models/mars-hill/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, frameP, PLAN, std, meshes, clamp, lerp } from '../kit.js';
import { wallFrame, framedWall, window2, singleLeaf, panelLeaf, flight, balustrade, landWithHoles, walker } from '../storeys.js';

export const D = {
  X: 38 + 2 / 12, Z: 48,                                                    // NR
  t: 0.5, tb: 1.15,                                                         // GUESS: frame and basement walls
  hall: 5,                                                                  // Srygley: halls "ten by forty feet"
  part: 1.2,                                                                // FIT: the chimneys stand here, so the wall between the rooms does
  f2: 10.8, c1: 9.95, c2: 19.5, bf: -8.6, bc: -1.25,                        // FIT (porch deck); GUESS (basement, ceilings)
  roof: { over: 2.01, eave: 20.27, ridge: 28.31, fx: -8.03, rx: 10.6, rz: 14.3 },   // FIT
  porch: { d: 5.78, rear: 5.0, posts: [4.45, 13.2, 21.88], beam: 9.04, deck: 10.8, end: 22.3, top: 18.16 },   // FIT; rear depth weak
  pair: { z: 13.7, half: 2.1, v0: 1.3, v1: 7.75 },                          // FIT; sill PHOTO
  up: { half: 1.2, v0: 12.05, v1: 17.7 },                                   // FIT
  door: { half: 2.6, head: 8.0, leaf: 1.55, leafTop: 7.45 },                // FIT
  side: { w1: -8.5, w2: 10.4, door: 4.5, win: 9.9 },                        // FIT (upstairs); PHOTO 1910 (door, second window)
  base: { z: 17.9, half: 2.2, v0: -3.95, v1: -1.78, nx: [-6.5, -13.5] },    // FIT (front); PHOTO 1910 (north)
  rearDoor: 13.6,                                                           // FIT
  chim: { z: 15.04, hw: 2.73, x: 1.17, hx: 0.95, top: 34.8 },               // FIT
  tower: { x: 61.2, z: 2.15, yaw: -0.34, base: 5.0, top: 3.1, legs: 9.6, deck: 15.9, eave: 24.1, peak: 27.8, wheel: 3.6 },   // PHOTO: from the 1900 back view, a man 5 ft 9 in as the ruler
};
const HX = D.X / 2, HZ = D.Z / 2, { t } = D, W2 = D.up;
const IX = HX - t, IZ = HZ - t;

// The lawn: about 5 ft below the floor at the front, higher at the back, falling away east and north (FIT at the piers and
// at the three photographers' feet)
export const groundAt = (x, z) => {
  const s = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  return -4.75 + 0.02 * clamp(x, -26, 26) - 0.012 * clamp(z, -30, 24) + 1.6 * s(-32, -80, x) * s(-60, -10, z)
    - 1.6 * s(26, 60, x) - 5.4 * s(62, 115, x) - 3.2 * s(-30, -75, z);
};

export const CONFIG = {
  title: "Mars' Hill, the Larimore Home",
  file: 'mars-hill-larimore-home',
  stl: { scale: 100, header: "Mars' Hill, Larimore home, Florence AL, 1:100, millimetres" },
  eye: 5.25, ground: -5, center: [0, 0, 0],
  fov: { out: 40, in: 66 }, exposure: { out: 1.0, in: 1.2 },
  fog: [300, 1000],
  sun: { pos: [-85, 80, 55], target: [0, 5, 0], box: 66, far: 320, mapSize: 2048, intensity: 2.7 },
  orbit: { min: 26, max: 230, polar: 1.52, low: 4.5, box: [[-40, -4, -40], [80, 26, 60]], safe: 62, safeY: 14 },
  inLights: [[-10, 8, -14, 0xfff6e8, 45], [10, 8, 14, 0xfff6e8, 45], [0, 8.4, 1.5, 0xfff6e8, 40], [0, 18, 1.5, 0xfff6e8, 40], [-10, 17.6, 14, 0xfff6e8, 40], [0, -2.4, 1.5, 0xffe8c8, 30], [-10, -2.6, 14, 0xffe8c8, 30]],
  horizon: { hills: 1.2 },
  trees: { n: 26, rMin: 215, rMax: 300, seed: 12, at: [[-35, 6.3, 'broad', 1.0], [-36, 62, 'broad', 1.1], [-24, 104, 'broad', 1], [-52, 96, 'broad', 1.05], [58, 62, 'broad', 0.95], [-120, 40, 'broad', 1], [30, -52, 'broad', 1.1], [96, -40, 'broad', 1.15]] },
  layers: { floor: -1, dark: -1, door: -1 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: ['r_roof', 'r_trim'],
  views: {
    outside: { mode: 'out', pos: [-75, 11, -54], target: [-4, 8, 1] },
    front: { mode: 'out', pos: [-74, 7.5, -15], target: [-19, 7, 0.5] },
    back: { mode: 'out', pos: [106, 4, -36], target: [26, 3.5, 8] },
    side: { mode: 'out', pos: [10, 6, 82], target: [0, 8, 0] },
    inside: { mode: 'in', pos: [-16, 0, 1.4], yaw: -90, pitch: -2 },
    room: { mode: 'in', pos: [-16.4, 0, 21.6], yaw: -62, pitch: -3 },
    stair: { mode: 'in', pos: [6.5, 10.8, 1.2], yaw: 78, pitch: -8 },
    upstairs: { mode: 'in', pos: [-5, 10.8, 20.6], yaw: 40, pitch: -4 },
    basement: { mode: 'in', pos: [-15.6, -8.6, 21], yaw: -62, pitch: 0 },
    bell: { mode: 'out', pos: [100, 9, -30], target: [58, 8.6, 3] },
    yard: { mode: 'out', pos: [-128, 88, 196], target: [30, -4, 50] },
    plan: { mode: 'out', pos: [0, 84, 0.6], target: [0, 0, 0], cut: true },
  },
  reveal: { porch: 'out:-75,11,-54:-4,8,1', yard: 'yard', cutaway: 'out:-34,52,36:0,4,0' },
  hint: {},
};

function makeMaterials(T) {
  return {
    siding: std({ map: T.clapWhite, color: 0xf7f6f1, roughness: 0.75 }),
    sheath: std({ map: T.boards, color: 0xb9a68c, roughness: 0.95 }),
    plaster: std({ map: T.plaster, color: 0xf4efe2, roughness: 0.94 }),
    trim: std({ color: 0xf3f2ed, roughness: 0.6 }),
    rail: std({ color: 0xf0efe9, roughness: 0.6 }),
    door: std({ color: 0xd8d3c2, roughness: 0.55 }),
    knob: std({ color: 0x6b5a3a, roughness: 0.35, metalness: 0.6 }),
    roofTop: std({ map: T.shingles, color: 0xe2ded6, roughness: 0.95 }),
    floor: std({ map: T.floorPine, color: 0xc9a77c, roughness: 0.6 }),
    deckTop: std({ map: T.boardsGrey, color: 0xd6d6d0, roughness: 0.85 }),
    slabs: std({ map: T.stone, color: 0xc8c1b0, roughness: 0.95 }),
    brick: std({ map: T.brickRedRun, color: 0xb9a79b, roughness: 0.95 }),
    brickIn: std({ map: T.brickDarkRun, color: 0xa99c90, roughness: 0.95 }),
    beam: std({ map: T.timberDark, color: 0xa58b6c, roughness: 0.9 }),
    stone: std({ map: T.stone, color: 0xb9b2a4, roughness: 0.95 }),
    hearth: std({ map: T.stone, color: 0x9d968a, roughness: 0.9 }),
    soot: std({ color: 0x1b1816, roughness: 1 }),
    mantel: std({ color: 0xe6dfcf, roughness: 0.55 }),
    timber: std({ map: T.timber, color: 0xfff6ea, roughness: 0.95 }),
    bronze: std({ color: 0x5c5136, roughness: 0.45, metalness: 0.7 }),
    iron: std({ color: 0x2b2926, roughness: 0.6, metalness: 0.5 }),
    rope: std({ color: 0xa8956e, roughness: 1 }),
    dark: std({ color: 0x23272a, roughness: 0.3 }),
    yardWall: std({ map: T.clapWhite, color: 0xe6e3da, roughness: 0.85 }),
    yardRoof: std({ map: T.shingles, color: 0x9c9488, roughness: 0.95 }),
    glass: std({ color: 0xbdd0d6, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    grass: std({ map: T.grass, roughness: 1 }),
  };
}

// The arched windows' heads: shoulders, a step in, then an ogee to a rounded point (PHOTO, marshill02 and the 1900 plates)
const HEAD = [[0, 0], [0, 0.22], [0.14, 0.3], [0.14, 0.45], [0.2, 0.62], [0.36, 0.72], [0.52, 0.78], [0.6, 0.9], [0.8, 0.98], [1, 1]];
const scallop = (u0, u1, v) => {
  const m = (u0 + u1) / 2, h = (u1 - u0) / 2, r = 0.82, L = HEAD.map(([a, b]) => [m - h + a * h, v + b * r]);
  return [...L, ...HEAD.slice(0, -1).reverse().map(([a, b]) => [m + h - a * h, v + b * r])];
};

export function build(T) {
  const M = makeMaterials(T);
  const root = new THREE.Group(); root.name = "Mars' Hill";
  const geos = {}, G = (n) => geos[n] || (geos[n] = new Geo());
  const st = { porch: 'deck', yard: 'on', cutaway: 'main' };
  const doors = [];

  // four walls, seen from outside, u to the right: w (front), s, e (back), n. at(x or z) gives u
  const W = { w: wallFrame(-HX, -HZ, -HX, HZ), s: wallFrame(-HX, HZ, HX, HZ), e: wallFrame(HX, HZ, HX, -HZ), n: wallFrame(HX, -HZ, -HX, -HZ) };
  const uz = { w: (z) => z + HZ, e: (z) => HZ - z }, ux = { s: (x) => x + HX, n: (x) => HX - x };
  const S = (p) => (n) => G(p + n);                                     // m_ main floor, u_ second floor, b_ basement, r_ roof

  // ---------------- the main floor's walls
  {
    const g = S('m_'), p = D.pair, d = D.door, s = D.side, pairWin = { ...p, cols: 1, rows: 2, pair: 0.55, head: scallop, rise: 0.82 };
    const hole = (u, q) => rect(u - q.half, u + q.half, q.v0, q.v1);
    const dh = { half: d.half, v0: 0, v1: d.head }, sd = { half: 1.55, v0: 0, v1: 7.5 }, rd = { half: 1.6, v0: 0, v1: 7.5 };
    const plan = {
      w: { L: D.Z, wins: [-p.z, p.z].map(uz.w), drs: [[uz.w(0), dh]] },
      e: { L: D.Z, wins: [], drs: [[uz.e(0), dh], [uz.e(D.rearDoor), rd], [uz.e(-D.rearDoor), rd]] },
      s: { L: D.X, wins: [s.w1, s.win].map(ux.s), drs: [[ux.s(s.door), sd]] },
      n: { L: D.X, wins: [s.w1, s.win].map(ux.n), drs: [[ux.n(s.door), sd]] },
    };
    for (const [k, q] of Object.entries(plan)) {
      framedWall(g, W[k].P, { L: q.L, v0: -0.85, v1: D.f2 - 0.02, p0: 0, p1: D.c1, t, holes: [...q.wins.map((u) => hole(u, p)), ...q.drs.map(([u, o]) => hole(u, o))] });
      for (const u of q.wins) window2(g, W[k].P, u, t, pairWin);
      for (const [u, o] of q.drs) doorway(g, W[k].P, u, o, o === dh);
    }
  }
  // ---------------- the second floor's
  {
    const g = S('u_'), w = { ...W2, cols: 3, rows: 2 }, d = { half: D.door.half, v0: D.f2, v1: 17.7 }, hole = (u, q) => rect(u - q.half, u + q.half, q.v0, q.v1);
    const plan = { w: [D.Z, [-D.pair.z, D.pair.z].map(uz.w), uz.w(0)], e: [D.Z, [-D.rearDoor, D.rearDoor].map(uz.e), uz.e(0)], s: [D.X, [D.side.w1, D.side.w2].map(ux.s)], n: [D.X, [D.side.w1, D.side.w2].map(ux.n)] };
    for (const [k, [L, wins, dr]] of Object.entries(plan)) {
      framedWall(g, W[k].P, { L, v0: D.f2 - 0.02, v1: D.roof.eave - 0.3, p0: D.f2, p1: D.c2, t, holes: [...wins.map((u) => hole(u, w)), ...(dr === undefined ? [] : [hole(dr, d)])] });
      for (const u of wins) window2(g, W[k].P, u, t, w);
      if (dr !== undefined) doorway(g, W[k].P, dr, d, true);
    }
  }
  // corner boards and the frieze under the eaves
  for (const [pre, v0, v1] of [['m_', -0.85, D.f2], ['u_', D.f2, D.roof.eave - 0.4]]) for (const k of 'wsen') {
    const L = k === 'w' || k === 'e' ? D.Z : D.X, g = G(pre + 'trim');
    for (const [a, c] of [[-0.06, 0.6], [L - 0.6, L + 0.06]]) slab(g, { front: 'trim' }, W[k].P, rect(a, c, v0, v1), { w0: -0.07, w1: 0 });
    if (pre === 'u_') slab(g, { front: 'trim' }, W[k].P, rect(0, L, v1 - 1.0, v1), { w0: -0.09, w1: 0 });
    else slab(g, { front: 'trim' }, W[k].P, rect(0, L, -0.95, -0.15), { w0: -0.1, w1: 0 });
  }
  // the front and back doorways: a single door, "four panes above and wood panels below", with "three-pane sidelights" (NR)
  function doorway(g, P, u, o, sidelights) {
    const tg = g('trim'), { half, v0, v1 } = o, b = (a0, a1, c0, c1, w0, w1) => slab(tg, { front: 'trim' }, P, rect(a0, a1, c0, c1), { w0, w1 });
    b(u - half, u - half + 0.1, v0, v1, -0.05, t + 0.03); b(u + half - 0.1, u + half, v0, v1, -0.05, t + 0.03); b(u - half, u + half, v1 - 0.12, v1, -0.05, t + 0.03);
    b(u - half - 0.45, u - half, v0, v1 + 0.45, -0.08, 0); b(u + half, u + half + 0.45, v0, v1 + 0.45, -0.08, 0); b(u - half, u + half, v1, v1 + 0.45, -0.08, 0);
    b(u - half - 0.6, u + half + 0.6, v1 + 0.45, v1 + 0.63, -0.24, 0);
    b(u - half - 0.4, u - half, v0, v1 + 0.4, t, t + 0.07); b(u + half, u + half + 0.4, v0, v1 + 0.4, t, t + 0.07); b(u - half, u + half, v1, v1 + 0.4, t, t + 0.07);
    slab(tg, { front: 'stone' }, P, rect(u - half, u + half, v0 - 0.12, v0 + 0.03), { w0: -0.25, w1: t });
    if (!sidelights) return;
    const l = D.door.leaf, top = v1 - 0.12;
    for (const s of [-1, 1]) {
      const a = u + s * l, c = u + s * (half - 0.1), [p0, p1] = [Math.min(a, c), Math.max(a, c)], m0 = p0 + (s > 0 ? 0.22 : 0.06), m1 = p1 - (s > 0 ? 0.06 : 0.22);
      b(s > 0 ? p0 : p1 - 0.22, s > 0 ? p0 + 0.22 : p1, v0, top, 0.0, t);                                   // the post
      b(m0, m1, v0, v0 + 2.5, 0.14, 0.3); b(m0 + 0.1, m1 - 0.1, v0 + 0.35, v0 + 2.2, 0.1, 0.14);
      const n = 3, y0 = v0 + 2.5;
      for (let i = 0; i <= n; i++) { const y = lerp(y0, top, i / n); b(m0, m1, Math.max(y0, y - 0.05), Math.min(top, y + 0.05), 0.16, 0.28); }
      g('glass').face('glass', rect(m0, m1, y0, top), [], (q) => P(q[0], q[1], 0.22), V(0, 0, 1));
    }
    b(u - l, u + l, v0 + D.door.leafTop, top, 0.05, t - 0.05);
  }
  {                                                                     // the leaves
    const four = (g, w, h) => panelLeaf(g, w, h, { lights: [[0.14, 0.86, 0.43, 0.94]], cols: 2, rows: 2, panels: [[0.12, 0.46, 0.07, 0.37], [0.54, 0.88, 0.07, 0.37]] });
    const six = (g, w, h) => panelLeaf(g, w, h, { panels: [[0.12, 0.46, 0.08, 0.36], [0.54, 0.88, 0.08, 0.36], [0.12, 0.46, 0.43, 0.75], [0.54, 0.88, 0.43, 0.75], [0.12, 0.46, 0.81, 0.94], [0.54, 0.88, 0.81, 0.94]] });
    const l = D.door.leaf, near = (x, z, y0) => (p) => Math.abs(p.x - x) < 1 && Math.abs(p.z - z) < 1.7 && p.y > y0 - 0.2 && p.y < y0 + 7.6;
    const put = (wall, u, half, v, H, id, draw, route, hit) => doors.push(singleLeaf(root, M, wall, u - half + 0.02, v + 0.04, { W: 2 * half - 0.04, H: H - 0.08, w: 0.26, id, draw, route, hit }));
    put(W.w, uz.w(0), l, 0, D.door.leafTop, 'front door', four, { pre: [[-33, groundAt(-33, 0.6) + 0.2, 0.6]], out: [-22.5, 0, 0], mid: [-HX + 0.3, 0, 0], in: [-HX + 4, 0, 0.6] }, near(-HX, 0, 0));
    put(W.e, uz.e(0), l, 0, D.door.leafTop, 'back door', four, { pre: [[33, groundAt(33, -0.6) + 0.2, -0.6]], out: [22.5, 0, 0], mid: [HX - 0.3, 0, 0], in: [HX - 4, 0, 0.6] }, near(HX, 0, 0));
    const still = (wall, u, half, v, H, draw, par) => singleLeaf(root, M, wall, u - half + 0.02, v + 0.04, { W: 2 * half - 0.04, H: H - 0.08, w: 0.26, id: 'still', draw }).wrap.userData.storey = par;
    for (const z of [-D.rearDoor, D.rearDoor]) still(W.e, uz.e(z), 1.5, 0, 7.38, six, 'm');
    still(W.s, ux.s(D.side.door), 1.45, 0, 7.38, four, 'm'); still(W.n, ux.n(D.side.door), 1.45, 0, 7.38, four, 'm');
    still(W.w, uz.w(0), l, D.f2, 17.58 - D.f2 - 0.2, four, 'u'); still(W.e, uz.e(0), l, D.f2, 17.58 - D.f2 - 0.2, four, 'u');
  }

  // ---------------- the basement: solid brick, limestone slabs, hewn beams; casements of two panes with inside shutters (NR)
  const pit = { s: { x0: -3.4, x1: 0.2, run: 9.5 }, n: { x0: 8.6, x1: 12.2, run: 9.5 } };   // NR: steps to the southwest and northeast rooms; their places GUESS
  {
    const g = S('b_'), b = D.base, tb = D.tb, hole = (u) => rect(u - b.half, u + b.half, b.v0, b.v1);
    const low = Math.min(groundAt(-20, 24), groundAt(20, -24)) - 4.6;
    const dr = (u) => rect(u - 1.5, u + 1.5, D.bf, D.bf + 6.6);
    const plan = {
      w: [D.Z, [-b.z, b.z].map(uz.w), []], e: [D.Z, [], []],
      n: [D.X, b.nx.map(ux.n), [ux.n(10.4)]], s: [D.X, [-13.2].map(ux.s), [ux.s(-1.6)]],
    };
    for (const [k, [L, wins, drs]] of Object.entries(plan)) {
      slab(g('walls'), { front: 'brick', back: 'brickIn', side: 'brick', hole: 'brick' }, W[k].P, rect(0.04, L - 0.04, low, -0.85), { holes: [...wins.map(hole), ...drs.map(dr)], w0: 0.04, w1: tb });
      for (const u of wins) {
        const tg = g('trim'), bx = (a0, a1, c0, c1, w0, w1, key = 'trim') => slab(tg, { front: key }, W[k].P, rect(a0, a1, c0, c1), { w0, w1 });
        for (const [a0, a1, c0, c1] of [[u - b.half, u - b.half + 0.16, b.v0, b.v1], [u + b.half - 0.16, u + b.half, b.v0, b.v1], [u - 0.08, u + 0.08, b.v0, b.v1], [u - b.half, u + b.half, b.v1 - 0.16, b.v1], [u - b.half - 0.1, u + b.half + 0.1, b.v0 - 0.1, b.v0 + 0.14]]) bx(a0, a1, c0, c1, 0.16, 0.5);
        g('glass').face('glass', rect(u - b.half, u + b.half, b.v0, b.v1), [], (q) => W[k].P(q[0], q[1], 0.34), V(0, 0, 1));
        for (const s of [-1, 1]) bx(Math.min(u + s * b.half, u + s * (b.half + 2)), Math.max(u + s * b.half, u + s * (b.half + 2)), b.v0 - 0.1, b.v1 + 0.1, tb, tb + 0.1, 'sheath');   // the shutters, folded back
      }
      for (const u of drs) {
        const bx = (a0, a1, c0, c1, w0, w1, key = 'trim') => slab(g('trim'), { front: key }, W[k].P, rect(a0, a1, c0, c1), { w0, w1 });
        bx(u - 1.5, u - 1.3, D.bf, D.bf + 6.6, 0.1, 0.6); bx(u + 1.3, u + 1.5, D.bf, D.bf + 6.6, 0.1, 0.6); bx(u - 1.5, u + 1.5, D.bf + 6.4, D.bf + 6.6, 0.1, 0.6);
        bx(u - 1.3, u + 1.3, D.bf + 0.05, D.bf + 6.4, 0.25, 0.4, 'door');
      }
    }
    const ix = HX - tb, iz = HZ - tb, h = D.hall;
    g('floor').box('slabs', [-ix, D.bf - 0.3, -iz], [ix, D.bf, iz]);
    for (let x = -ix + 1.4; x < ix; x += 2.3) g('beams').box('beam', [x - 0.38, D.bc, -iz], [x + 0.38, -0.2, iz]);   // "hand-hewn beams" (NR); their spacing GUESS
    for (const s of [-1, 1]) {
      const P = wallFrame(-ix, s * h - 0.35, ix, s * h - 0.35);
      const dz = s < 0 ? [-13.5, 10.5] : [-11, 10];
      slab(g('walls'), { front: 'brickIn' }, P.P, rect(0, 2 * ix, D.bf, -0.2), { holes: dz.map((x) => rect(x + ix - 1.5, x + ix + 1.5, D.bf, D.bf + 6.5)), w0: -0.7, w1: 0 });
    }
    for (const s of [-1, 1]) g('walls').box('brickIn', [D.part - 0.4, D.bf, Math.min(s * h, s * iz)], [D.part + 0.4, -0.2, Math.max(s * h, s * iz)]);
    for (const [k, q] of Object.entries(pit)) {                          // the outside steps down, between stone cheeks
      const sg = k === 's' ? 1 : -1, gy = groundAt((q.x0 + q.x1) / 2, sg * 33) + 0.05, n = 7, z0 = sg * HZ, zz = (d) => z0 + sg * d, G2 = g('pit');
      const bz = (key, x0, x1, y0, y1, d0, d1) => G2.box(key, [x0, y0, Math.min(zz(d0), zz(d1))], [x1, y1, Math.max(zz(d0), zz(d1))]);
      bz('stone', q.x0, q.x1, D.bf - 0.4, D.bf, -0.1, 2.6);
      for (let i = 0; i < n; i++) bz('stone', q.x0, q.x1, D.bf - 0.4, D.bf + (gy - D.bf) * (i + 1) / n, 2.6 + i * (q.run - 2.6) / n, q.run);
      for (const x of [q.x0 - 0.7, q.x1]) bz('stone', x, x + 0.7, D.bf - 0.5, gy + 0.35, 0, q.run);
    }
  }
  // chimneys and their fireplaces: "chimneys between the rooms serving six fireplaces" each (NR)
  for (const s of [-1, 1]) {
    const c = D.chim, z0 = s * c.z - c.hw, z1 = s * c.z + c.hw, f = 1.6, x0 = D.part - 1.75, x1 = D.part + 1.75;
    const cut = { b_: [D.bf, -0.2, 'brickIn', 3.4], m_: [0, D.c1, 'plaster', 3.1], u_: [D.f2, D.c2, 'plaster', 2.8] };
    for (const [pre, [y0, y1, key, fh]] of Object.entries(cut)) {
      const g = G(pre + 'hearths'), gb = G(pre + 'breast'), zc = s * c.z;
      {                                                                    // in the print the breast is one solid with its two fireboxes cut in (T-45): its faces on the page have no backs
        const pr = G(pre + 'breast (print)'), b = (xa, xb, ya, yb, za, zb) => pr.box(key, [xa, ya, za], [xb, yb, zb]);
        b(x0, x1, y0, y1, z0, zc - f); b(x0, x1, y0, y1, zc + f, z1); b(x0, x1, y0 + fh, y1, zc - f, zc + f); b(x0 + 1.55, x1 - 1.55, y0, y0 + fh, zc - f, zc + f);
      }
      for (const [xa, sx] of [[x0, -1], [x1, 1]]) {
        const P = frameP(V(xa, y0, zc), V(0, 0, 1), Y, V(-sx, 0, 0)), H = y1 - y0;
        slab(gb, { front: key, hole: 'soot' }, P, rect(-c.hw, c.hw, 0, H), { holes: [rect(-f, f, 0, fh)], w0: 0, w1: 1.6, back: false, sides: false });
        gb.quad('soot', [P(-f, 0, 1.5), P(f, 0, 1.5), P(f, fh, 1.5), P(-f, fh, 1.5)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(sx, 0, 0));
        g.box('hearth', [Math.min(xa, xa - sx * 1.6), y0, zc - f], [Math.max(xa, xa - sx * 1.6), y0 + 0.05, zc + f]);
        g.box('hearth', [Math.min(xa, xa + sx * 1.5), y0, zc - 2.5], [Math.max(xa, xa + sx * 1.5), y0 + 0.06, zc + 2.5]);
        const bx = (a0, a1, b0, b1, w0, w1, k2 = 'mantel') => slab(g, { front: k2 }, P, rect(a0, a1, b0, b1), { w0: -w1, w1: -w0 });
        if (pre === 'b_') { bx(-f - 0.8, f + 0.8, fh, fh + 0.7, 0, 0.12, 'beam'); continue; }
        for (const q of [-1, 1]) {                                       // "hand-carved mantels" on the first floor (NR); their pattern GUESS
          const a = q * f, e = q * (f + 0.75), lo = Math.min(a, e), hi = Math.max(a, e);
          bx(lo, hi, 0, fh + 0.95, 0, 0.22); bx(lo - 0.06, hi + 0.06, 0, 0.5, 0.22, 0.3); bx(lo - 0.06, hi + 0.06, fh - 0.1, fh + 0.12, 0.22, 0.3);
          if (pre === 'm_') for (let i = 0; i < 4; i++) bx(lo + 0.11 + i * 0.16, lo + 0.17 + i * 0.16, 0.6, fh - 0.2, 0.22, 0.25);
        }
        bx(-f, f, fh, fh + 0.95, 0, 0.16); if (pre === 'm_') { bx(-0.75, 0.75, fh + 0.22, fh + 0.74, 0.16, 0.24); for (let i = -9; i <= 9; i++) bx(i * 0.25 - 0.07, i * 0.25 + 0.07, fh + 0.8, fh + 0.95, 0.16, 0.36); }
        bx(-f - 0.95, f + 0.95, fh + 0.95, fh + 1.12, 0, 0.75); bx(-f - 0.85, f + 0.85, fh + 0.86, fh + 0.95, 0, 0.5);
      }
      gb.box('brick', [x0 + 0.02, y1 - 0.04, z0 + 0.02], [x1 - 0.02, y1 - 0.02, z1 - 0.02]);
      for (const [z, n] of [[z0, -1], [z1, 1]]) gb.quad(key, [V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)], [[0, 0], [3.5, 0], [3.5, y1 - y0], [0, y1 - y0]], V(0, 0, n));
    }
    const g = G('r_chimneys'), zc = s * c.z;
    g.box('brick', [c.x - c.hx, D.c2, zc - c.hw], [c.x + c.hx, c.top - 0.75, zc + c.hw]);
    g.box('brick', [c.x - c.hx - 0.12, c.top - 0.95, zc - c.hw - 0.12], [c.x + c.hx + 0.12, c.top - 0.5, zc + c.hw + 0.12]);
    g.box('brick', [c.x - c.hx - 0.22, c.top - 0.5, zc - c.hw - 0.22], [c.x + c.hx + 0.22, c.top, zc + c.hw + 0.22]);
    g.box('soot', [c.x - c.hx + 0.4, c.top - 0.02, zc - c.hw + 0.5], [c.x + c.hx - 0.4, c.top + 0.02, zc + c.hw - 0.5]);
  }

  // ---------------- floors, ceilings, the hall and the walls between the rooms; the stair on the hall's north wall (NR)
  const stairW = [-4.85, -1.55], ST = { xf: -10, n: 16, run: 0.86 };     // the foot's place and the steps GUESS
  const xt = ST.xf + (ST.n - 1) * ST.run, well = [ST.xf + 4.6, xt + 0.05, stairW[0], stairW[1]];
  const BST = { xf: -8.5, n: 13, run: 0.82 }, bxt = BST.xf + (BST.n - 1) * BST.run, bwell = [bxt - 7.2, bxt + 0.05, stairW[0], stairW[1]];
  const wellPoly = (w) => [[w[0], w[2]], [w[1], w[2]], [w[1], w[3]], [w[0], w[3]]];
  slab(G('m_floor'), { front: 'sheath', back: 'floor', side: 'floor' }, PLAN, rect(-IX, IX, -IZ, IZ), { holes: [wellPoly(bwell)], w0: -0.2, w1: 0 });
  slab(G('u_floor'), { front: 'plaster', back: 'floor', side: 'floor', hole: 'trim' }, PLAN, rect(-IX, IX, -IZ, IZ), { holes: [wellPoly(well)], w0: D.c1, w1: D.f2 });
  slab(G('r_ceiling'), { front: 'plaster', back: 'sheath' }, PLAN, rect(-IX, IX, -IZ, IZ), { w0: D.c2, w1: D.c2 + 0.2 });
  const inDoors = { n: [-13.6, 9.6], s: [-11, 10] }, IH = 7.1;           // GUESS: two doors a side, clear of the stair
  for (const [pre, y0, y1] of [['m_', 0, D.c1], ['u_', D.f2, D.c2]]) {
    const g = G(pre + 'inner'), tg = G(pre + 'trim');
    for (const [k, sg] of [['n', -1], ['s', 1]]) {
      const P = frameP(V(-IX, 0, sg * D.hall), V(1, 0, 0), Y, V(0, 0, 1));
      const hs = inDoors[k].map((x) => rect(x + IX - 1.5, x + IX + 1.5, y0, y0 + IH));
      slab(g, { front: 'plaster', hole: 'trim' }, P, rect(0, 2 * IX, y0, y1), { holes: hs, w0: -0.22, w1: 0.22 });
      for (const x of inDoors[k]) for (const f of [-1, 1]) {
        const u = x + IX, b = (a0, a1, c0, c1) => slab(tg, { front: 'trim' }, P, rect(a0, a1, c0, c1), f < 0 ? { w0: -0.3, w1: -0.22 } : { w0: 0.22, w1: 0.3 });
        b(u - 1.95, u - 1.5, y0, y0 + IH + 0.5); b(u + 1.5, u + 1.95, y0, y0 + IH + 0.5); b(u - 1.5, u + 1.5, y0 + IH, y0 + IH + 0.5);
      }
      for (const x of inDoors[k]) {                                       // doors standing open into the rooms
        const wl = { P: (u, v, w) => P(u, v, sg * w), T: V(1, 0, 0), N: V(0, 0, -sg) };
        const d = singleLeaf(root, M, wl, x + IX - 1.46, y0 + 0.04, { W: 2.92, H: IH - 0.06, w: 0.1, id: 'inner', draw: (gg, w, h) => panelLeaf(gg, w, h, { panels: [[0.12, 0.46, 0.08, 0.42], [0.54, 0.88, 0.08, 0.42], [0.12, 0.46, 0.5, 0.94], [0.54, 0.88, 0.5, 0.94]] }) });
        d.pivot.rotation.y = d.sign * 1.45; d.wrap.userData.storey = pre[0];
      }
    }
    for (const s of [-1, 1]) {
      const [a, c] = [Math.min(s * D.hall, s * IZ), Math.max(s * D.hall, s * IZ)];
      slab(g, { front: 'plaster' }, frameP(V(D.part, 0, a), V(0, 0, 1), Y, V(-1, 0, 0)), rect(0, c - a, y0, y1), { w0: -0.22, w1: 0.22 });
    }
    const bb = (x0, x1, z0, z1) => tg.box('trim', [x0, y0, z0], [x1, y0 + 0.6, z1]);                        // skirtings, left out of the doorways
    for (const s of [-1, 1]) for (const [x0, x1] of [[-IX, D.part - 0.22], [D.part + 0.22, IX]]) bb(x0, x1, s > 0 ? IZ - 0.07 : -IZ, s > 0 ? IZ : -IZ + 0.07);
  }
  const at1 = flight(G('m_stair'), { xf: ST.xf, z0: stairW[0], z1: stairW[1], y0: 0, y1: D.f2, n: ST.n, run: ST.run });
  const at0 = flight(G('b_stair'), { xf: BST.xf, z0: stairW[0], z1: stairW[1], y0: D.bf, y1: 0, n: BST.n, run: BST.run, riser: 'beam', string: 'beam', under: 'sheath', tread: 'sheath' });
  {
    const g = G('m_rails'), h1 = D.f2 / ST.n, zr = stairW[1] - 0.15;
    for (let i = 0; i < ST.n - 1; i++) for (const q of [0.25, 0.7]) { const x = ST.xf + (i + q) * ST.run, y = (i + 1) * h1; if (y < D.f2 - 0.5) g.box('trim', [x - 0.045, y, zr - 0.045], [x + 0.045, y + 2.35 + q * h1, zr + 0.045]); }
    g.beam('beam', V(ST.xf, h1 + 2.45, zr), V(xt, D.f2 + 2.45, zr), 0.2, 0.17);
    g.addBuffer('beam', new THREE.CylinderGeometry(0.16, 0.2, 3.5, 12), new THREE.Matrix4().makeTranslation(ST.xf - 0.1, 1.75, zr));
    g.addBuffer('beam', new THREE.SphereGeometry(0.2, 12, 8), new THREE.Matrix4().makeTranslation(ST.xf - 0.1, 3.6, zr));
    balustrade(G('u_rails'), [V(well[0], D.f2, stairW[1]), V(well[1], D.f2, stairW[1])], { h: 2.6, rail: 'beam', step: 0.45 });
    balustrade(G('u_rails'), [V(well[0], D.f2, stairW[0] + 0.1), V(well[0], D.f2, stairW[1])], { h: 2.6, rail: 'beam', step: 0.45, posts: false });
    balustrade(g, [V(bwell[0], 0, stairW[1]), V(bwell[1], 0, stairW[1])], { h: 2.6, rail: 'beam', step: 0.45 });
  }

  // ---------------- the roof: a hipped range along the front and one running back over each pair of rooms, a valley between (FIT)
  {
    const g = G('r_roof'), r = D.roof, X0 = HX + r.over, Z0 = HZ + r.over, e = r.eave, R = r.ridge;
    const F = (s) => V(r.fx, R, s * r.rz), B = (s) => V(r.rx, R, s * r.rz), q = (x, y, z) => V(x, y, z);
    const xv = r.fx + (X0 + r.fx);                                        // where the front range's back slope comes down to the eaves' level
    const faces = [[q(-X0, e, -Z0), q(-X0, e, Z0), F(1), F(-1)], [F(-1), F(1), q(xv, e, 0)]];
    for (const s of [-1, 1]) faces.push([q(-X0, e, s * Z0), q(X0, e, s * Z0), B(s), F(s)], [q(X0, e, s * Z0), q(X0, e, 0), B(s)], [F(s), B(s), q(X0, e, 0), q(xv, e, 0)]);
    for (const f of faces) {
      const n = f[1].clone().sub(f[0]).cross(f[2].clone().sub(f[0])).normalize(); if (n.y < 0) n.negate();
      const U = V(n.z, 0, -n.x).normalize(), Vv = n.clone().cross(U).normalize(); if (Vv.y < 0) { Vv.negate(); }
      for (const [key, d, nn] of [['roofTop', 0, n], ['sheath', -0.25, n.clone().negate()]]) {
        const p = f.map((a) => a.clone().addScaledVector(Y, d)), uv = f.map((a) => [a.dot(U), a.dot(Vv)]);
        if (p.length === 3) g.tri(key, p, uv, nn); else g.quad(key, p, uv, nn);
      }
    }
    const cap = (a, b) => g.beam('roofTop', a.clone().add(V(0, 0.02, 0)), b.clone().add(V(0, 0.02, 0)), 0.5, 0.1);
    cap(F(-1), F(1)); for (const s of [-1, 1]) { cap(F(s), B(s)); cap(q(-X0, e, s * Z0), F(s)); cap(q(X0, e, s * Z0), B(s)); }
    const c = G('r_trim');                                                // boxed eaves: a gutter board, a level soffit, a moulding on the wall
    const ringBox = (key, o0, o1, y0, y1) => {
      const [a, b, zA, zB] = [HX + o0, HX + o1, HZ + o0, HZ + o1];
      c.box(key, [-b, y0, -zB], [-a, y1, zB]); c.box(key, [a, y0, -zB], [b, y1, zB]); c.box(key, [-a, y0, -zB], [a, y1, -zA]); c.box(key, [-a, y0, zA], [a, y1, zB]);
    };
    ringBox('trim', r.over - 0.28, r.over - 0.06, e - 0.62, e - 0.02); ringBox('trim', -0.02, r.over - 0.28, e - 0.62, e - 0.5); ringBox('trim', -0.02, 0.28, e - 0.95, e - 0.62);
  }

  // ---------------- porches, front and back: five bays of 8 ft 9 in on brick piers (FIT)
  const zs = [...D.porch.posts.map((z) => -z).reverse(), ...D.porch.posts];
  for (const [sx, depth, name] of [[-1, D.porch.d, 'front'], [1, D.porch.rear, 'rear']]) {
    const p = D.porch, xw = sx * HX, xp = sx * (HX + depth), xo = sx * (HX + depth + 0.42), e = p.end, X3 = (a, b) => [Math.min(a, b), Math.max(a, b)];
    const g = G('m_porch');
    const bx = (gg, key, xa, xb, y0, y1, z0, z1, o) => { const [a, b] = X3(xa, xb); gg.box(key, [a, y0, z0], [b, y1, z1], o); };
    bx(G('m_porchfloor'), 'trim', xw, xo, -0.14, 0, -e - 0.12, e + 0.12, { keys: { '+b': 'deckTop' } });
    bx(g, 'trim', xp - sx * 0.25, xp + sx * 0.3, -0.85, -0.14, -e, e); for (const z of [-e, e - 0.5]) bx(g, 'trim', xw, xp, -0.85, -0.14, z, z + 0.5);
    for (const z of zs) {
      const gy = groundAt(xp, z), zc = clamp(z, -e + 1.0, e - 1.0);
      bx(G('b_piers'), 'brick', xp - sx * 1.1, xp + sx * 0.5, gy - 0.6, -0.85, zc - 1.05, zc + 1.05);
      g.box('trim', [xp - 0.32, 0, z - 0.32], [xp + 0.32, p.beam, z + 0.32]);                                   // square posts with a small base and cap
      g.box('trim', [xp - 0.42, 0, z - 0.42], [xp + 0.42, 0.55, z + 0.42]); g.box('trim', [xp - 0.42, p.beam - 0.75, z - 0.42], [xp + 0.42, p.beam - 0.62, z + 0.42]); g.box('trim', [xp - 0.46, p.beam - 0.28, z - 0.46], [xp + 0.46, p.beam, z + 0.46]);
    }
    for (const z of [-e + 0.1, e - 0.1]) g.box('trim', [Math.min(xw, xw + sx * 0.2), 0, z - 0.3], [Math.max(xw, xw + sx * 0.2), p.beam, z + 0.3]);
    // the entablature, ceiling and upper deck
    const g2 = G('m_beam');
    bx(g2, 'trim', xp - sx * 0.35, xp + sx * 0.35, p.beam, 10.2, -e, e); bx(g2, 'trim', xp - sx * 0.35, xp + sx * 0.75, 10.2, 10.5, -e - 0.45, e + 0.45);
    for (const s of [-1, 1]) { const [za, zb] = X3(s * e, s * (e - 0.7)); bx(g2, 'trim', xw, xp, p.beam, 10.2, za, zb); const [zc, zd] = X3(s * (e + 0.45), s * (e - 0.7)); bx(g2, 'trim', xw, xp, 10.2, 10.5, zc, zd); }
    bx(g2, 'sheath', xw, xp, 10.2, 10.3, -e + 0.7, e - 0.7);
    bx(G('u_deck'), 'trim', xw, xp + sx * 0.85, 10.5, p.deck, -e - 0.55, e + 0.55, { keys: { '+b': 'deckTop' } });
    // railings. 1900: crossed below (PHOTO), close plain balusters between capped posts above
    const step = name === 'front' ? [-4.4, 5.9] : [-6.1, 4.6], bays = [];
    for (let i = 0; i < 5; i++) if (i !== 2) bays.push([zs[i], zs[i + 1]]);
    const gx = G('m_railsX'), gt = G('m_railsT');
    const crossed = (A, B) => {                                         // a panel: top and bottom rails, posts, saltires (PHOTO 1900)
      const L = A.distanceTo(B), n = Math.max(1, Math.round(L / 2.9)), v = (a, y) => a.clone().add(V(0, y, 0));
      gx.beam('rail', v(A, 2.75), v(B, 2.75), 0.28, 0.14); gx.beam('rail', v(A, 0.72), v(B, 0.72), 0.16, 0.14);
      for (let i = 0; i < n; i++) {
        const a = A.clone().lerp(B, i / n), b = A.clone().lerp(B, (i + 1) / n);
        gx.beam('rail', v(a, 0.75), v(b, 2.7), 0.09, 0.12); gx.beam('rail', v(a, 2.7), v(b, 0.75), 0.09, 0.12);
        if (i) gx.beam('rail', v(a, 0.72), v(a, 2.75), 0.12, 0.12);
      }
    };
    const turned = (gg, A, B, h0, h1) => {                              // turned balusters (1910, 1972)
      const v = (a, y) => a.clone().add(V(0, y, 0)), L = A.distanceTo(B), n = Math.round(L / 0.62), H = h1 - h0;
      gg.beam('rail', v(A, h1), v(B, h1), 0.26, 0.16); gg.beam('rail', v(A, h0), v(B, h0), 0.16, 0.14);
      for (let i = 1; i < n; i++) { const c = A.clone().lerp(B, i / n); gg.addBuffer('rail', turnedGeo(H).clone(), new THREE.Matrix4().makeTranslation(c.x, c.y + h0 + H / 2, c.z)); }
    };
    const low = bays.map(([a, b]) => [V(xp, 0, a), V(xp, 0, b)]); for (const z of [zs[0], zs[5]]) low.push([V(xw + sx * 0.2, 0, z), V(xp, 0, z)]);
    for (const [a, b] of low) { crossed(a, b); turned(gt, a, b, 0.35, 2.34); }
    const gu = G('u_railsP'), gv = G('u_railsT'), gw = G('u_veranda'), P2 = (z, y = p.deck) => V(xp, y, z);
    const high = []; for (let i = 0; i < 5; i++) high.push([P2(zs[i]), P2(zs[i + 1])]); for (const z of [zs[0], zs[5]]) high.push([V(xw + sx * 0.2, p.deck, z), P2(z)]);
    for (const [a, b] of high) { balustrade(gu, [a, b], { h: 2.95, step: 0.42, key: 'rail', posts: false, w: 0.1 }); gu.beam('rail', a.clone().add(V(0, 0.35, 0)), b.clone().add(V(0, 0.35, 0)), 0.14, 0.12); turned(gv, a, b, 0.35, 2.34); }
    for (const z of zs) {
      gu.box('trim', [xp - 0.3, p.deck, z - 0.3], [xp + 0.3, p.deck + 3.2, z + 0.3]); gu.box('trim', [xp - 0.42, p.deck + 3.2, z - 0.42], [xp + 0.42, p.deck + 3.36, z + 0.42]);
      const gp = G('u_posts'); gp.box('trim', [xp - 0.3, p.deck, z - 0.3], [xp + 0.3, p.top, z + 0.3]); gp.box('trim', [xp - 0.4, p.top - 0.28, z - 0.4], [xp + 0.4, p.top, z + 0.4]);
    }
    // the roofed upper porch: a beam and a low roof coming out from under the main eaves (PHOTO 1972)
    bx(gw, 'trim', xp - sx * 0.35, xp + sx * 0.35, p.top, 18.9, -e, e); for (const s of [-1, 1]) { const [za, zb] = X3(s * e, s * (e - 0.6)); bx(gw, 'trim', xw, xp, p.top, 18.9, za, zb); }
    bx(gw, 'sheath', xw, xp, 18.8, 18.9, -e + 0.6, e - 0.6);
    const xa = sx * (HX + 1.4), xb = xp + sx * 1.5, ye = 19.25, yt = D.roof.eave + 0.28, ze = e + 1.0;
    bx(gw, 'trim', xw, xb, 18.9, 19.05, -ze, ze); bx(gw, 'trim', xb - sx * 0.2, xb, 18.9, ye, -ze, ze); for (const s of [-1, 1]) { const [za, zb] = X3(s * ze, s * (ze - 0.2)); bx(gw, 'trim', xw, xb, 18.9, ye, za, zb); }
    const hp = 2.4; gw.quad('roofTop', [V(xb, ye, -ze), V(xb, ye, ze), V(xa, yt, ze - hp), V(xa, yt, -ze + hp)], [[0, 0], [48, 0], [46, 6], [2, 6]], V(sx * 0.2, 1, 0));
    for (const s of [-1, 1]) gw.tri('roofTop', [V(xb, ye, s * ze), V(xa, ye, s * ze), V(xa, yt, s * (ze - hp))], [[0, 0], [6, 0], [6, 2.4]], V(0, 1, s * 0.6));
    gw.quad('sheath', [V(xb, ye, -ze), V(xb, ye, ze), V(xa, ye, ze), V(xa, ye, -ze)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, -1, 0));                    // its underside and its back, out of sight: so that it closes in the print (T-45)
    gw.quad('sheath', [V(xa, ye, -ze), V(xa, ye, ze), V(xa, yt, ze - hp), V(xa, yt, -ze + hp)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(-sx, 0, 0));
    // steps: stone at both, front wider to the south (FIT); the nomination dates the stone steps 1886
    const sg = G('b_steps'), gy = groundAt(xp + sx * 5, 0), n = 7, h = -gy / n;
    for (let i = 1; i < n; i++) bx(sg, 'stone', xp + sx * 0.2, xp + sx * (0.5 + i * 0.95), gy - 0.5, -i * h, step[0], step[1]);
  }
  // short flights to the two side doors (NR)
  for (const s of [-1, 1]) {
    const g = G('b_steps'), x = D.side.door, gy = groundAt(x, s * 29), n = 7, h = -gy / n, zz = (d) => s * (HZ + d);
    for (let i = 1; i < n; i++) g.box('stone', [x - 1.9, gy - 0.4, Math.min(zz(0.05), zz(2.2 + i * 0.8))], [x + 1.9, -i * h, Math.max(zz(0.05), zz(2.2 + i * 0.8))]);
    g.box('stone', [x - 1.9, gy - 0.4, Math.min(zz(0.05), zz(2.2))], [x + 1.9, -0.12, Math.max(zz(0.05), zz(2.2))]);
  }

  // ---------------- the bell tower behind the house (PHOTO 1900): splayed timber legs on sills, a floor for the bell, its wheel
  {
    // drawn round its own centre, then turned and set in place with its mesh (below)
    const g = G('y_bell'), d = D.tower, gy = groundAt(d.x, d.z), P = (sx, sz, k) => { const a = lerp(d.base, d.top + 0.7, k); return V(sx * a, lerp(gy + 0.5, d.legs, k), sz * a); }, B = d.base, T1 = d.top;
    for (const s of [-1, 1]) { g.box('timber', [-B - 0.9, gy - 0.6, s * B - 0.55], [B + 0.9, gy + 0.5, s * B + 0.55]); g.box('timber', [s * B - 0.5, gy - 0.6, -B - 0.5], [s * B + 0.5, gy + 0.45, B + 0.5]); }
    for (const a of [-1, 1]) for (const c of [-1, 1]) {
      g.beam('timber', P(a, c, 0), P(a, c, 1), 0.95, 0.95);                                                      // the raking outer legs
      g.box('timber', [a * T1 - 0.4, gy + 0.2, c * T1 - 0.4], [a * T1 + 0.4, d.deck, c * T1 + 0.4]);              // upright posts inside them
      g.box('timber', [a * T1 - 0.25, d.deck, c * T1 - 0.25], [a * T1 + 0.25, d.eave, c * T1 + 0.25]);
    }
    for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) {
      g.beam('timber', P(...p, 0.52), P(...q, 0.52), 0.35, 0.65);
      g.beam('timber', P(...p, 0.02), P(...q, 0.5), 0.3, 0.55); g.beam('timber', P(...q, 0.02), P(...p, 0.5), 0.3, 0.55);
      const U = (c, y) => V(c[0] * T1, y, c[1] * T1);                                                             // braces and rails between the posts
      g.beam('timber', U(p, 2.6), U(q, 9.4), 0.3, 0.5); g.beam('timber', U(q, 2.6), U(p, 9.4), 0.3, 0.5); g.beam('timber', U(p, 11.2), U(q, 11.2), 0.35, 0.7);
    }
    const e = T1 + 0.45, w = d.wheel;
    g.box('timber', [-e, d.deck - 0.1, -e], [e, d.deck + 0.15, e]);
    for (const s of [-1, 1]) { g.box('timber', [-e - 0.2, d.deck - 1.0, s * e - 0.2], [e + 0.2, d.deck - 0.1, s * e + 0.2]); g.box('timber', [s * e - 0.2, d.deck - 1.0, -e], [s * e + 0.2, d.deck - 0.1, e]); g.box('timber', [-e - 0.4, d.eave - 0.5, s * T1 - 0.22], [e + 0.4, d.eave, s * T1 + 0.22]); }
    const o = e + 1.0, rise = d.peak - d.eave, sl = Math.hypot(o, rise + 0.7);                                   // a small gabled roof
    for (const s of [-1, 1]) {
      const n = V(0, o, s * (rise + 0.7)).normalize(), f = [V(-o, d.eave - 0.7, s * o), V(o, d.eave - 0.7, s * o), V(o, d.peak, 0), V(-o, d.peak, 0)], uv = [[0, 0], [2 * o, 0], [2 * o, sl], [0, sl]];
      g.quad('roofTop', f, uv, n); g.quad('timber', f.map((a) => a.clone().add(V(0, -0.15, 0))), uv, n.clone().negate());
    }
    const bell = [[0.12, 1.9], [0.62, 1.82], [0.86, 1.5], [0.95, 1.0], [1.1, 0.5], [1.45, 0.08], [1.5, 0], [1.38, 0.02]].map(([r, y]) => new THREE.Vector2(r, y)), ya = d.deck + 4.4;
    g.addBuffer('bronze', new THREE.LatheGeometry(bell, 24), new THREE.Matrix4().makeTranslation(0, ya - 2.1, 0));
    g.beam('iron', V(0, ya, -T1 - 0.75), V(0, ya, 2.2), 0.3, 0.3); for (const s of [-1, 1]) for (const q of [-1, 1]) g.beam('timber', V(q * 1.7, d.deck + 0.1, s * 2.1), V(0, ya + 0.1, s * 2.1), 0.3, 0.35);
    g.addBuffer('timber', new THREE.TorusGeometry(w, 0.14, 8, 40), new THREE.Matrix4().makeTranslation(0, ya, -T1 - 0.6));                // the wheel
    for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 4, c = V(w * Math.cos(a), w * Math.sin(a), 0), m = V(0, ya, -T1 - 0.6); g.beam('timber', m.clone().add(c), m.clone().sub(c), 0.12, 0.24); }
    g.beam('rope', V(-w + 0.1, ya, -T1 - 0.65), V(-5.2, -0.6, -8.0), 0.07, 0.07);
  }

  // ---------------- the school yard of the engraving of 1876 (ENGR): places and sizes about one part in five
  {
    const g = G('y_yard');
    const house = (x0, x1, z0, z1, eave, rise, axis, { wins = 3, door = 'z0', hip = false, wv = [2.6, 6.2], y = null } = {}) => {
      const gy = y ?? Math.min(groundAt(x0, z0), groundAt(x1, z0), groundAt(x0, z1), groundAt(x1, z1)), fy = Math.max(groundAt(x0, z0), groundAt(x1, z1), groundAt((x0 + x1) / 2, (z0 + z1) / 2)) + 0.8, e = fy + eave, R = e + rise, o = 0.9;
      const F = { z1: wallFrame(x0, z1, x1, z1), x1: wallFrame(x1, z1, x1, z0), z0: wallFrame(x1, z0, x0, z0), x0: wallFrame(x0, z0, x0, z1) };
      for (const [k, f] of Object.entries(F)) {
        const end = (axis === 'x') === (k[0] === 'x') && !hip, poly = [[0, gy - 0.8], [f.L, gy - 0.8], [f.L, e], ...(end ? [[f.L / 2, R - 0.15]] : []), [0, e]];
        slab(g, { front: 'yardWall', back: 'sheath' }, f.P, poly, { w0: 0, w1: 0.3 });
        const n = k[0] === axis ? 1 : wins, isDoor = (i) => k === door && i === Math.floor(n / 2);
        for (let i = 0; i < n; i++) {
          const u = f.L * (i + 0.5) / n, dr = isDoor(i), v0 = dr ? fy : fy + wv[0], v1 = dr ? fy + 6.8 : fy + wv[1];
          slab(g, { front: 'trim' }, f.P, rect(u - 1.75, u + 1.75, v0 - 0.2, v1 + 0.35), { w0: -0.08, w1: 0 });
          slab(g, { front: dr ? 'door' : 'dark' }, f.P, rect(u - 1.4, u + 1.4, v0, v1), { w0: -0.1, w1: -0.07 });
          if (!dr) { slab(g, { front: 'trim' }, f.P, rect(u - 0.05, u + 0.05, v0, v1), { w0: -0.14, w1: -0.09 }); slab(g, { front: 'trim' }, f.P, rect(u - 1.4, u + 1.4, (v0 + v1) / 2 - 0.06, (v0 + v1) / 2 + 0.06), { w0: -0.14, w1: -0.09 }); }
        }
        if (k === door) for (let i = 1; i <= 3; i++) slab(g, { front: 'sheath' }, f.P, rect(f.L / 2 - 2.2, f.L / 2 + 2.2, gy - 0.6, fy - i * 0.35), { w0: -i * 0.9, w1: 0 });
      }
      const ax = axis === 'x', a0 = (ax ? x0 : z0) - o, a1 = (ax ? x1 : z1) + o, c = ax ? (z0 + z1) / 2 : (x0 + x1) / 2, hw = (ax ? z1 - z0 : x1 - x0) / 2 + o, k2 = rise / (hw - o), ye = e - k2 * o + 0.1, in0 = hip ? hw : 0;
      const Q = (a, b, yy) => (ax ? V(a, yy, b) : V(b, yy, a));
      for (const s of [-1, 1]) {
        const n = Q(0, s * rise, hw).normalize(), f = [Q(a0, c + s * hw, ye), Q(a1, c + s * hw, ye), Q(a1 - in0, c, R), Q(a0 + in0, c, R)], sl = Math.hypot(hw, R - ye), uv = [[a0, 0], [a1, 0], [a1 - in0, sl], [a0 + in0, sl]];
        g.quad('yardRoof', f, uv, n); g.quad('sheath', f.map((p) => p.clone().add(V(0, -0.18, 0))), uv, n.clone().negate());
        if (hip) { const aa = s > 0 ? a1 : a0, n2 = Q(s * rise, 0, hw).normalize(); g.tri('yardRoof', [Q(aa, c - hw, ye), Q(aa, c + hw, ye), Q(aa - s * hw, c, R)], [[0, 0], [2 * hw, 0], [hw, sl]], n2); }
      }
      return { fy, e, R };
    };
    house(30, 56, 15.5, 30, 8.6, 4.5, 'x', { door: 'x0', wins: 3, hip: true });                                          // the cottage behind the house (its corner PHOTO 1900)
    house(92, 124, 16, 28, 9, 5, 'x', { door: 'z1' }); house(136, 149, 32, 58, 9, 5, 'z', { door: 'x0' }); house(72, 100, 82, 96, 9, 5, 'x', { door: 'x0' }); house(112, 138, 76, 90, 9, 5, 'x', { door: 'x0' });
    house(126, 154, -142, -126, 9, 5, 'x', { door: 'z1' });
    house(-52, 84, -168, -142, 13, 9, 'x', { wins: 11, door: 'z1', wv: [3.5, 8.5] });                               // the long building over the road
    const hall = house(-8, 92, 142, 175, 17, 12, 'x', { wins: 9, door: 'z0', wv: [4, 12.5] });                        // the college hall
    for (const z of [150.5, 166.5]) { slab(g, { front: 'trim' }, frameP(V(-8, hall.fy, z), V(0, 0, 1), Y, V(1, 0, 0)), rect(-3, 3, 0, 11), { w0: -0.12, w1: 0 }); slab(g, { front: 'door' }, frameP(V(-8, hall.fy, z), V(0, 0, 1), Y, V(1, 0, 0)), [[-2.3, 0], [2.3, 0], [2.3, 7.5], [1.6, 9.2], [0, 10], [-1.6, 9.2], [-2.3, 7.5]], { w0: -0.17, w1: -0.11 }); }
    for (let i = 1; i <= 6; i++) g.box('sheath', [-8 - i * 2.2, groundAt(-16, 158) - 1, 143], [-8, hall.fy - i * 0.62, 174]);
    const wing = house(106, 130, 157, 183, 16, 9, 'x', { wins: 3, door: 'x1', wv: [4, 11] });
    const tw = { x0: 92, x1: 106, z0: 146, z1: 160 }, ty = 33;                                                        // the square tower between them
    for (const f of [wallFrame(tw.x0, tw.z1, tw.x1, tw.z1), wallFrame(tw.x1, tw.z1, tw.x1, tw.z0), wallFrame(tw.x1, tw.z0, tw.x0, tw.z0), wallFrame(tw.x0, tw.z0, tw.x0, tw.z1)]) {
      slab(g, { front: 'yardWall', back: 'sheath' }, f.P, rect(0, f.L, wing.fy - 4, wing.fy + ty), { w0: 0, w1: 0.3 });
      for (const u of [3.6, 7, 10.4]) { slab(g, { front: 'trim' }, f.P, rect(u - 1.25, u + 1.25, wing.fy + ty - 8.4, wing.fy + ty - 1.6), { w0: -0.08, w1: 0 }); slab(g, { front: 'dark' }, f.P, rect(u - 0.95, u + 0.95, wing.fy + ty - 8, wing.fy + ty - 2), { w0: -0.1, w1: -0.07 }); }
    }
    const cx = 99, cz = 153, hw = 8.6, yb = wing.fy + ty, yp = yb + 10; for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) g.tri('yardRoof', [V(cx + a[0] * hw, yb - 0.3, cz + a[1] * hw), V(cx + b[0] * hw, yb - 0.3, cz + b[1] * hw), V(cx, yp, cz)], [[0, 0], [17, 0], [8.6, 13]], V(a[0] + b[0], 1.4, a[1] + b[1]));
    g.beam('trim', V(cx, yp - 1, cz), V(cx, yp + 8, cz), 0.25, 0.25);
    const fence = (pts) => {                                                                                          // post and rail along the road
      for (let i = 0; i < pts.length - 1; i++) {
        const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 8), at = (k) => { const x = lerp(a[0], b[0], k), z = lerp(a[1], b[1], k); return V(x, groundAt(x, z), z); };
        for (let j = 0; j < n; j++) { const p = at(j / n), q = at((j + 1) / n); g.box('yardWall', [p.x - 0.18, p.y - 0.4, p.z - 0.18], [p.x + 0.18, p.y + 3.6, p.z + 0.18]); for (const h of [1.2, 2.3, 3.3]) g.beam('yardWall', p.clone().add(V(0, h, 0)), q.clone().add(V(0, h, 0)), 0.1, 0.42); }
      }
    };
    fence([[-95, 2], [-110, 60], [-112, 129], [-81, 182], [-20, 205]]); fence([[-95, 2], [-60, -60], [-20, -96], [60, -112]]);
  }

  // ---------------- meshes, ground
  const parts = meshes(geos, M, root);
  parts.y_bell.position.set(D.tower.x, 0, D.tower.z); parts.y_bell.rotation.y = D.tower.yaw;
  for (const k of 'bmu') parts[k + '_breast'].userData.noPrint = true;
  parts.b_piers.userData.printWith = parts.b_steps.userData.printWith = parts.m_porch;         // nothing holds them in the print of the basement alone
  parts.y_yard.userData.noPrint = parts.y_bell.userData.noPrint = true;                       // the 3D print is the house
  const holes = [[-HX + 0.3, HX - 0.3, -HZ + 0.3, HZ - 0.3], [pit.s.x0 - 0.5, pit.s.x1 + 0.5, HZ - 0.3, HZ + pit.s.run], [pit.n.x0 - 0.5, pit.n.x1 + 0.5, -HZ - pit.n.run, -HZ + 0.3]];
  root.add(landWithHoles(M, groundAt, holes));
  const still = []; root.traverse((o) => { if (o.userData.storey) still.push(o); });

  let cutOn = false;
  const apply = () => {
    const lvl = !cutOn ? 3 : st.cutaway === 'second' ? 2 : st.cutaway === 'main' ? 1 : 0;       // what is left: 3 all, 2 no roof, 1 no second floor, 0 the basement
    const need = { b: 0, m: 1, u: 2, r: 3, y: 0 };
    for (const [n, o] of Object.entries(parts)) o.visible = lvl >= need[n[0]];
    const on = (n, v) => { if (parts[n]) parts[n].visible = parts[n].visible && v; };
    const roofed = st.porch === 'roofed';
    on('m_railsX', !roofed); on('u_railsP', !roofed); on('m_railsT', roofed); on('u_railsT', roofed); on('u_veranda', roofed && lvl === 3); on('u_posts', roofed);
    if (parts.u_railsT && roofed && lvl === 2) parts.u_railsT.visible = true;
    on('y_yard', st.yard === 'on');
    for (const o of still) o.visible = lvl >= need[o.userData.storey];
    for (const d of doors) d.wrap.visible = lvl >= 1;
  };
  const setFinish = (n, v) => { st[n] = v; apply(); };
  const onCut = (on) => { cutOn = on; apply(); };

  // ---------------- walking
  const h = D.hall, p0 = D.part, B = D.bf, U = D.f2, tb = D.tb, rm = (id, x0, x1, z0, z1, y) => ({ id, r: [x0, x1, z0, z1], y });
  const set = (k, y, x, z) => [rm(`${k}NW`, -x, p0 - 0.2, -z, -h - 0.2, y), rm(`${k}NE`, p0 + 0.2, x, -z, -h - 0.2, y), rm(`${k}SW`, -x, p0 - 0.2, h + 0.2, z, y), rm(`${k}SE`, p0 + 0.2, x, h + 0.2, z, y)];
  const rooms = [rm('hall', -IX, IX, -1.5, h - 0.2, 0), rm('hallW', -IX, ST.xf - 0.6, -h + 0.2, h - 0.2, 0), rm('hallE', bwell[1], IX, -h + 0.2, h - 0.2, 0), ...set('m', 0, IX, IZ),
    rm('up', -IX, IX, -1.5, h - 0.2, U), rm('upW', -IX, well[0] - 0.1, -h + 0.2, h - 0.2, U), rm('upE', well[1], IX, -h + 0.2, h - 0.2, U), ...set('u', U, IX, IZ),
    rm('low', -HX + tb, HX - tb, -1.5, h - 0.4, B), rm('lowW', -HX + tb, BST.xf - 0.4, -h + 0.4, h - 0.4, B), ...set('b', B, HX - tb, HZ - tb),
    { ...rm('porch', -HX - D.porch.d, -HX, -21.8, 21.8, 0), open: true }, { ...rm('rear', HX, HX + D.porch.rear, -21.8, 21.8, 0), open: true }];
  const links = [['hall', 'hallW', -14.5, -1.5, 'z', 4], ['hall', 'hallE', 11, -1.5, 'z', 6], ['up', 'upW', -12, -1.5, 'z', 5], ['up', 'upE', 11, -1.5, 'z', 6], ['low', 'lowW', -13, -1.5, 'z', 3],
    ['hallW', 'mNW', inDoors.n[0], -h, 'z'], ['hallE', 'mNE', inDoors.n[1], -h, 'z'], ['hall', 'mSW', inDoors.s[0], h, 'z'], ['hall', 'mSE', inDoors.s[1], h, 'z'],
    ['upW', 'uNW', inDoors.n[0], -h, 'z'], ['upE', 'uNE', inDoors.n[1], -h, 'z'], ['up', 'uSW', inDoors.s[0], h, 'z'], ['up', 'uSE', inDoors.s[1], h, 'z'],
    ['lowW', 'bNW', -13.5, -h, 'z'], ['low', 'bSW', -11, h, 'z'], ['low', 'bSE', 10, h, 'z'],
    ['hall', 'porch', -HX + 0.25, 0, 'x'], ['hall', 'rear', HX - 0.25, 0, 'x']];
  const zm = (stairW[0] + stairW[1]) / 2;
  const stairs = [
    { a: 'hallW', b: 'upE', at: (x, z) => at1(x, z), path: [[ST.xf - 1.5, 0, zm], [ST.xf + 0.4, 0.7, zm], [xt, U, zm], [xt + 1.8, U, zm]] },
    { a: 'lowW', b: 'hallE', at: (x, z) => at0(x, z), path: [[BST.xf - 1.5, B, zm], [BST.xf + 0.4, B + 0.7, zm], [bxt, 0, zm], [bxt + 1.8, 0, zm]] },
  ];
  const blocks = []; for (const s of [-1, 1]) for (const y of [0, U, B]) blocks.push([p0 - 1.75, p0 + 1.75, s * D.chim.z - D.chim.hw, s * D.chim.z + D.chim.hw, y]);
  const walk = walker({ eye: CONFIG.eye, rooms, links, stairs, blocks });
  walk.ok.room = (id) => { const lvl = !cutOn ? 3 : st.cutaway === 'second' ? 2 : st.cutaway === 'main' ? 1 : 0, c = id[0]; return c === 'u' ? lvl >= 2 : c === 'l' || c === 'b' ? true : lvl >= 1; };
  apply();
  return { root, parts, materials: M, setFinish, onCut, doors, canStand: walk.canStand, via: walk.via,
    floors: [parts.m_floor, parts.u_floor, parts.b_floor, parts.m_stair, parts.b_stair, parts.m_porchfloor].filter(Boolean), state: st, noGroundPlane: true, groundAt };
}

// one turned baluster, made once for a height
let TURNED = {};
function turnedGeo(H) {
  if (TURNED[H]) return TURNED[H];
  const p = [[0.07, -0.5], [0.07, -0.36], [0.035, -0.33], [0.085, -0.12], [0.05, 0.1], [0.035, 0.3], [0.07, 0.34], [0.07, 0.5]].map(([r, y]) => new THREE.Vector2(r, y * H));
  return (TURNED[H] = new THREE.LatheGeometry(p, 6));
}
