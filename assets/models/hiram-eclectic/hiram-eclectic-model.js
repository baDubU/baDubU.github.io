// The Western Reserve Eclectic Institute at Hiram, Ohio (opened 27 November 1850; now Hiram College): the 3D model, in code.
//
// Units are FEET. x to the right across the front, y up, z out of the front; the origin is the middle of the front at the main
// floor. The front faces east, so +x is north. REC: the Institute's first catalogue, quoted in Green, Hiram College (1901), pp. 20-25.
// FIT: worked out from an early photograph, an engraving and J. E. Dean's drawing with the recorded 84 ft front as the ruler
// (planning/3d-models/hiram-eclectic/measure_photos.py). PHOTO: seen on them. GUESS: no source. See MODEL-SPEC.md there.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, frameP, PLAN, std, meshes, clamp, bench } from '../kit.js';
import { gableRoof, leafPair } from '../frame-church.js';
import { wallFrame, window2, innerCase, singleLeaf, panelLeaf, flight, balustrade, stove, schoolDesk, landWithHoles, walker, turned } from '../storeys.js';
import { addFurnitureTextures, furnitureMaterials, place, table, chair } from '../furniture.js';

export const D = {
  W: 84, c: 18, set: 3, back: 25, deep: 64,                                 // REC, and FIT for how to read it: wings 24 along the front by 22, a centre 36 wide and 64 deep in all
  t: 1.1, part: 1.0,                                                        // GUESS (the walls' thickness)
  f2: 12.9, c1: 12.0, c2: 24.4,                                             // FIT (sill above sill); GUESS
  belt: -0.36, brick: 24.6, soffit: 28.3, eave: 29.4, over: 1.15,           // FIT
  ridge: 39.2, ridgeW: 37.2,                                                // FIT, centre and wings (REC: 9 ft above the eaves)
  win: { half: 1.36, v0: 3.6, v1: 10.15 }, up: { half: 1.36, v0: 16.5, v1: 22.85 },   // FIT
  wx: [-36.1, -29.2, -22.4], cx: [-13.6, -6.95, 6.95, 13.6], sz: [-9.9, -18.6],       // FIT; mirrored for the north wing (measured there: 22.3, 29.4, 36.4)
  xz: [-31.7, -40.2, -48.8, -57.3],                                         // the rear part's sides: the last FIT (engraving), the others GUESS
  base: { half: 1.3, v0: -5.1, v1: -1.25 },                                 // FIT (engraving)
  door: { half: 2.05, head: 7.95, transom: 8.35, top: 9.9 },                // FIT
  chim: { out: 38.9, in: 25.6, z: -5.2, zb: -22.8, w: 1.75, d: 1.1, top: 39.8, rear: [-16.4, -60.2] },   // PHOTO, engraving
  cup: { z: -15, q: 9.8, deck: 40.1, rail: 42.5, r: 6.57, o0: 43.9, o1: 50.6, ent: 55.0, corn: 57.2, cr: 8.5, dome: 6, rise: 7.5 },     // FIT; the dome REC (12 ft across, 7 1/2 high)
};
const HX = D.W / 2, C = D.c, ZF = -D.set, ZB = -D.back, ZR = -D.deep, { t } = D, ZM = (ZF + ZB) / 2, IC = C - t, HW = D.part / 2, ZP = ZB + HW;

export const groundAt = (x, z) => {                                         // FIT at the front and along the south side; GUESS: falling to the north-west, where the walls would stand 41 ft (REC)
  const b = clamp((ZF + 6 - z) / 18, 0, 1), s = b * b * (3 - 2 * b), n = clamp((x + 30) / 60, 0, 1) * clamp((-z - 20) / 40, 0, 1), far = clamp((Math.hypot(x, z + 25) - 70) / 160, 0, 1);
  return -2.7 - 4.2 * s * (1 - clamp((x - 10) / 30, 0, 1) * 0.6 * (1 - clamp((-z - 20) / 30, 0, 1))) - 4.6 * n - 5 * far * far;
};

export const CONFIG = {
  title: 'The Eclectic Institute at Hiram',
  file: 'hiram-eclectic-institute',
  stl: { scale: 125, header: 'Western Reserve Eclectic Institute, Hiram OH, 1:125, millimetres' },
  eye: 5.25, ground: -2.7, center: [0, 0, -30],
  fov: { out: 42, in: 66 }, exposure: { out: 1.0, in: 1.15 },
  fog: [340, 1300],
  sun: { pos: [-90, 110, 120], target: [0, 6, -28], box: 84, far: 420, mapSize: 2048, intensity: 2.7 },
  orbit: { min: 30, max: 280, polar: 1.52, low: 4.5, box: [[-50, -6, -80], [50, 60, 60]], safe: 84, safeY: 16 },
  inLights: [[0, 9.5, -12, 0xfff4e2, 46], [-30, 9.5, -14, 0xfff4e2, 40], [30, 9.5, -14, 0xfff4e2, 40], [0, 9.5, -36, 0xfff4e2, 50], [0, 9.5, -52, 0xfff4e2, 50], [0, 21.5, -12, 0xfff4e2, 34], [-30, 21.5, -14, 0xfff4e2, 36], [30, 21.5, -14, 0xfff4e2, 36], [0, 21.5, -36, 0xfff4e2, 46], [0, 21.5, -52, 0xfff4e2, 46]],
  horizon: { hills: 1.6 },
  trees: { n: 20, rMin: 210, rMax: 330, seed: 53, at: [[-26, 13, 'broad', 0.3], [24, 22, 'broad', 0.24], [54, 18, 'broad', 0.36], [-64, 8, 'broad', 0.28], [78, -14, 'broad', 0.42], [92, 12, 'broad', 0.4], [74, -44, 'broad', 0.44], [98, -34, 'broad', 0.4], [108, 34, 'broad', 0.42]]   /* PHOTO: young trees in front; REC: the edge of an old apple orchard on the north */ },
  layers: { floor: -1, siding: 1 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: ['r_roof', 'r_cornice'],
  views: {
    outside: { mode: 'out', pos: [-92, 14, 118], target: [0, 24, -14] },
    front: { mode: 'out', pos: [-2, 11, 148], target: [0, 26, 0] },
    south: { mode: 'out', pos: [-122, 6, 26], target: [-14, 22, -24] },
    rear: { mode: 'out', pos: [-96, 22, -134], target: [0, 18, -34] },
    cupola: { mode: 'out', pos: [-34, 49, 42], target: [0, 48, -15] },
    inside: { mode: 'in', pos: [0, 0, -3.4], yaw: 0, pitch: 0 },
    school: { mode: 'in', pos: [-3.2, 0, -27.6], yaw: -10, pitch: -5 },
    primary: { mode: 'in', pos: [-19.8, 0, -22.6], yaw: 116, pitch: -6 },
    recitation: { mode: 'in', pos: [19.8, 0, -22.6], yaw: -116, pitch: -6 },
    library: { mode: 'in', pos: [8.6, 12.9, -18.6], yaw: 152, pitch: -4 },
    chapel: { mode: 'in', pos: [-3.2, 12.9, -27.6], yaw: -10, pitch: -4 },
    society: { mode: 'in', pos: [19.8, 12.9, -22.6], yaw: -122, pitch: -7 },
    plan: { mode: 'out', pos: [0, 128, -30], target: [0, 0, -30.6], cut: true },
  },
  reveal: { furniture: 'school', cutaway: 'out:-58,74,52:0,4,-28' },
  hint: {},
};

function makeMaterials(T) {
  addFurnitureTextures(T);
  return {
    ...furnitureMaterials(T),
    brick: std({ map: T.brickRedRun, color: 0xcdb8a8, roughness: 0.95 }),
    stoneRed: std({ map: T.ashlarRock, color: 0xb98a74, roughness: 0.95 }),
    belt: std({ map: T.stone, color: 0xc08f7a, roughness: 0.95 }),
    stone: std({ map: T.stone, color: 0xbf9a86, roughness: 0.95 }),
    chim: std({ map: T.brickRedRun, color: 0xa88d80, roughness: 0.95 }),
    soot: std({ color: 0x1b1816, roughness: 1 }),
    siding: std({ color: 0xeeebe1, roughness: 0.75 }),
    sheath: std({ map: T.boards, color: 0xb9a68c, roughness: 0.95 }),
    plaster: std({ map: T.plaster, color: 0xf1ebdd, roughness: 0.94 }),
    trim: std({ color: 0xf1eee6, roughness: 0.65 }),
    door: std({ color: 0xd9d3c4, roughness: 0.6 }),
    knob: std({ color: 0x5b5040, roughness: 0.4, metalness: 0.5 }),
    dark: std({ color: 0x23282b, roughness: 0.5 }),
    roofTop: std({ map: T.shingles, color: 0xa59d92, roughness: 0.97 }),
    roofEdge: std({ color: 0x8d8578, roughness: 0.95 }),
    tin: std({ color: 0xaeb6b9, roughness: 0.34, metalness: 0.6, side: THREE.DoubleSide }),
    floor: std({ map: T.floorPine, color: 0xbf9f78, roughness: 0.7 }),
    under: std({ color: 0x2a2621, roughness: 1 }),
    iron: std({ color: 0x2b2926, roughness: 0.55, metalness: 0.5 }),
    bronze: std({ color: 0x7a6232, roughness: 0.4, metalness: 0.7 }),
    bench: std({ map: T.fuGrain, color: 0xb98a58, roughness: 0.65 }),
    rail: std({ map: T.fuGrain, color: 0x7d5232, roughness: 0.5 }),
    board: std({ color: 0x23282a, roughness: 0.8 }),
    fence: std({ map: T.boardsGrey, color: 0xd8d3c6, roughness: 0.95 }),
    walk: std({ map: T.boardsGrey, color: 0xc9c2b2, roughness: 0.95 }),
    glass: std({ color: 0xbdd0d6, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    grass: std({ map: T.grass, roughness: 1 }),
  };
}

export function build(T) {
  const M = makeMaterials(T);
  const root = new THREE.Group(); root.name = 'Hiram';
  const geos = {}, G = (n) => geos[n] || (geos[n] = new Geo()), S = (p) => (n) => G(p + n);
  // b_ the stone storey, m_ the main floor, u_ the second, r_ the roof; mf_, uf_ their furniture; y_ round about
  const st = { furniture: 'on', cutaway: 'main' };
  const doors = [], still = [];
  const bx = (g, P, a, b, c, d, w0, w1, k = 'trim') => slab(g, { front: k }, P, rect(Math.min(a, b), Math.max(a, b), c, d), { w0, w1 });

  // ---------------- the outer walls, each seen from outside with u to the right: where its windows are, and how far its plaster runs
  const N = (a) => a.map((v) => -v), F = (x0, z0, x1, z1) => wallFrame(x0, z0, x1, z1);
  const W = {
    front: { f: F(-C, 0, C, 0), xs: D.cx, in: [t, t] }, retS: { f: F(-C, ZF, -C, 0), xs: [], in: [0, t] }, retN: { f: F(C, 0, C, ZF), xs: [], in: [t, 0] },
    southF: { f: F(-HX, ZF, -C, ZF), xs: D.wx, in: [t, 0], ext: [0, 0.6] }, northF: { f: F(C, ZF, HX, ZF), xs: N(D.wx), in: [0, t], ext: [0.6, 0] },
    southE: { f: F(-HX, ZB, -HX, ZF), xs: D.sz, axis: 'z', in: [t, t], base: true }, northE: { f: F(HX, ZF, HX, ZB), xs: D.sz, axis: 'z', in: [t, t], base: true },
    southB: { f: F(-C, ZB, -HX, ZB), xs: [D.wx[0], D.wx[2]], in: [0, t], ext: [0.6, 0], base: true }, northB: { f: F(HX, ZB, C, ZB), xs: N([D.wx[0], D.wx[2]]), in: [t, 0], ext: [0, 0.6], base: true },   // GUESS
    sideS: { f: F(-C, ZR, -C, ZB), xs: D.xz, axis: 'z', in: [t, 0], base: true }, sideN: { f: F(C, ZB, C, ZR), xs: D.xz, axis: 'z', in: [0, t], base: true },
    rear: { f: F(C, ZR, -C, ZR), xs: [-10.5, 10.5], in: [t, t], base: true },                        // GUESS
  };
  for (const [name, w] of Object.entries(W)) {
    const { P, L } = w.f, us = w.xs.map((v) => (w.axis === 'z' ? w.f.at(w.f.T.x ? 0 : (name === 'sideS' || name === 'sideN' ? Math.sign(w.f.N.x) * C : Math.sign(w.f.N.x) * HX), v) : w.f.at(v, 0)));
    const a = w.in[0], b = L - w.in[1], isF = name === 'front', U0 = w.f.at(0, 0), dr = D.door, [e0, e1] = w.ext || [0, 0];   // ext: run on into the corner behind the next wall
    // the stone storey with its belt
    const hb = w.base ? us.map((u) => rect(u - D.base.half, u + D.base.half, D.base.v0, D.base.v1)) : [];
    slab(G('b_walls'), { front: 'stoneRed', back: 'under', hole: 'stoneRed' }, P, rect(-e0, L + e1, -14, D.belt - 0.5), { holes: hb, w0: -0.12, w1: 0.8 });
    slab(G('b_walls'), { front: 'belt' }, P, rect(-0.22, L + 0.22, D.belt - 0.5, D.belt + 0.02), { w0: -0.24, w1: 0.8 });
    for (const u of hb.length ? us : []) {
      window2(S('b_'), P, u, 0.5, { half: D.base.half, v0: D.base.v0, v1: D.base.v1, cols: 3, rows: 1, casing: 0, cap: 0, sill: 0, inside: false });
      slab(G('b_walls'), { front: 'under' }, P, rect(u - D.base.half, u + D.base.half, D.base.v0, D.base.v1), { w0: 0.7, w1: 0.75 });
      bx(G('b_walls'), P, u - 1.6, u + 1.6, D.base.v0 - 0.4, D.base.v0, -0.28, 0.2, 'belt');
    }
    // brick, storey by storey
    for (const [pre, v0, v1, p0, p1, q] of [['m_', D.belt, D.f2 - 0.45, 0, D.c1, D.win], ['u_', D.f2 - 0.45, D.brick + 0.1, D.f2, D.c2, D.up]]) {
      const us2 = isF && pre === 'u_' ? [...us, U0] : us, holes = us2.map((u) => rect(u - q.half, u + q.half, q.v0, q.v1)), g = S(pre);
      const hd = isF && pre === 'm_' ? [rect(U0 - dr.half, U0 + dr.half, D.belt, dr.top)] : [], hi = hd.length ? [rect(U0 - dr.half, U0 + dr.half, 0.001, dr.top)] : [];
      if (hd.length) hd[0][0][1] = hd[0][1][1] = D.belt + 0.001;
      slab(g('walls'), { front: 'brick', back: 'plaster', hole: 'brick' }, P, rect(-e0, L + e1, v0, v1), { holes: [...holes, ...hd], w0: 0, w1: t - 0.06 });
      if (b > a && !name.startsWith('ret')) slab(g('inner'), { front: 'plaster' }, P, rect(a, b, p0, p1), { holes: [...us2.map((u) => rect(u - q.half - 0.04, u + q.half + 0.04, q.v0 - 0.04, q.v1 + 0.04)), ...hi], w0: t - 0.06, w1: t, front: false });
      for (const u of us2) {
        window2(g, P, u, t, { half: q.half, v0: q.v0, v1: q.v1, cols: 3, rows: 2, casing: 0.17, cap: 0, sill: 0, depth: 0.4, proud: 0.04 });
        bx(g('trim'), P, u - 1.95, u + 1.95, q.v1 + 0.1, q.v1 + 0.72, -0.17, 0); bx(g('trim'), P, u - 1.72, u + 1.72, q.v0 - 0.42, q.v0, -0.2, 0);
      }
    }
  }

  // ---------------- the front doorway: a plain white frame with a line of small lights over the doors (PHOTO), stone steps
  {
    const { f } = W.front, P = f.P, U = f.at(0, 0), d = D.door, tr = G('m_trim');
    for (const s of [-1, 1]) { bx(tr, P, U + s * d.half, U + s * (d.half - 0.12), 0, d.top, -0.05, t + 0.03); bx(tr, P, U + s * d.half, U + s * (d.half + 0.62), D.belt, d.top + 0.02, -0.1, 0); bx(tr, P, U + s * d.half, U + s * (d.half + 0.42), 0, d.top + 0.42, t, t + 0.07); }
    bx(tr, P, U - d.half - 0.95, U + d.half + 0.95, d.top, d.top + 0.75, -0.24, 0); bx(tr, P, U - d.half, U + d.half, d.top, d.top + 0.42, t, t + 0.07); bx(tr, P, U - d.half, U + d.half, d.top - 0.1, d.top, 0, t + 0.03);
    bx(tr, P, U - d.half, U + d.half, d.head, d.transom, 0.1, t); for (let i = 1; i < 6; i++) bx(tr, P, U - d.half + i * d.half / 3 - 0.04, U - d.half + i * d.half / 3 + 0.04, d.transom, d.top - 0.1, 0.36, 0.46);
    slab(G('m_glass'), { front: 'glass' }, P, rect(U - d.half + 0.1, U + d.half - 0.1, d.transom, d.top - 0.1), { w0: 0.4, w1: 0.41, back: false, sides: false });
    bx(G('m_steps'), P, U - d.half - 0.3, U + d.half + 0.3, D.belt - 0.1, 0.02, -0.1, t, 'stone');
    const sg = G('m_steps'); [[3.4, D.belt, 2.6], [3.8, -0.95, 3.7], [4.2, -1.55, 4.8], [4.6, -2.15, 5.9]].forEach(([h, y, z]) => sg.box('stone', [-h, -3.4, 0], [h, y, z]));
    const shifted = { ...f, P: (u, v, w) => P(u, v, w + 0.35) };
    const pair = leafPair(root, M, shifted, U, { half: d.half + 0.02, head: d.head, t, id: 'front doors', draws: { panel: (g, w, h) => panelLeaf(g, w, h, { panels: [[0.16, 0.84, 0.06, 0.3], [0.16, 0.84, 0.36, 0.64], [0.16, 0.84, 0.7, 0.95]] }) },
      route: { pre: [[0, groundAt(0, 40), 40]], out: [0, -2.7, 12], mid: [0, 0, -0.5], in: [0, 0, -5] }, hit: (p) => Math.abs(p.x) < 3.2 && Math.abs(p.z) < 1.6 && p.y > -1 && p.y < 10.4 });
    for (const p of pair.pivots) { p.parent.userData.storey = 'm'; still.push(p.parent); }
    doors.push(pair.door);
  }

  // ---------------- the entablature of wood all round, and the roofs: the centre's front to back, the wings' across it (PHOTO)
  {
    const tr = G('r_entab');
    for (const w of Object.values(W)) {
      const { P, L } = w.f, e = (o) => [-o, L + o], Bk = D.brick, short = L < 4;
      const run = (o, v0, v1) => { const [a, b] = short ? [0, L] : e(o); bx(tr, P, a, b, v0, v1, -o, 0.3); };
      run(0.1, Bk, Bk + 0.62); run(0.18, Bk + 0.62, Bk + 1.3); run(0.3, Bk + 1.3, Bk + 1.5); run(0.1, Bk + 1.5, Bk + 2.75); run(0.28, Bk + 2.75, Bk + 3.0); run(0.5, Bk + 3.0, Bk + 3.4); run(0.1, Bk + 3.4, D.soffit + 0.3);
    }
    const opt = { eave: 0, yEave: D.eave, verge: D.over, soffit: D.soffit, full: true, rake: 0.75 };
    const pedim = (Gx, LX, LZ, r, win) => {                              // the brick inside the two gables, closed above the cornice
      for (const s of [-1, 1]) {
        const P = s > 0 ? frameP(V(-LX, 0, LZ), V(1, 0, 0), Y, V(0, 0, -1)) : frameP(V(LX, 0, -LZ), V(-1, 0, 0), Y, V(0, 0, 1)), y0 = D.soffit + 0.2, hole = rect(LX - 1.6, LX + 1.6, y0 + 3.0, y0 + 4.45), has = win && (win === 2 || s > 0);
        slab(Gx('gables'), { front: 'brick', back: 'sheath', hole: 'trim' }, P, [[0, y0], [2 * LX, y0], [2 * LX, r.under(LX)], [LX, r.under(0)], [0, r.under(LX)]], { holes: has ? [hole] : [], w0: 0, w1: 0.6 });
        if (has) { const k = Gx('gabletrim'); for (const [a, b, c, d] of [[-2.1, 2.1, 4.45, 4.95], [-1.95, 1.95, 2.65, 3.0], [-1.85, -1.6, 3, 4.45], [1.6, 1.85, 3, 4.45]]) bx(k, P, LX + a, LX + b, y0 + c, y0 + d, -0.1, 0); for (let i = 1; i < 6; i++) bx(k, P, LX - 1.6 + i * 3.2 / 6 - 0.04, LX - 1.6 + i * 3.2 / 6 + 0.04, y0 + 3, y0 + 4.45, 0.1, 0.18); slab(k, { front: 'dark' }, P, hole, { w0: 0.2, w1: 0.25 }); }
      }
    };
    turned(S('r_'), new THREE.Matrix4().makeTranslation(0, 0, ZR / 2), (Gx) => { const r = gableRoof(Gx, { ...opt, LX: C, LZ: D.deep / 2, eave: C + D.over, yRidge: D.ridge }); pedim(Gx, C, D.deep / 2, r, 1); });
    const half = (D.back - D.set) / 2;
    turned(S('r_'), new THREE.Matrix4().makeTranslation(0, 0, ZM).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)), (Gx) => { const r = gableRoof(Gx, { ...opt, LX: half, LZ: HX, eave: half + D.over, yRidge: D.ridgeW }); pedim(Gx, half, HX, r, 2); });
    const k = D.chim, ch = G('r_chimneys'), one = (x, z, w, d) => {
      ch.box('chim', [x - w, D.c2 + 0.5, z - d], [x + w, k.top - 0.8, z + d]); ch.box('chim', [x - w - 0.14, k.top - 0.95, z - d - 0.14], [x + w + 0.14, k.top - 0.35, z + d + 0.14]); ch.box('chim', [x - w, k.top - 0.35, z - d], [x + w, k.top, z + d]);
      ch.box('soot', [x - w + 0.4, k.top - 0.02, z - d + 0.4], [x + w - 0.4, k.top + 0.02, z + d - 0.4]);
    };
    for (const s of [-1, 1]) { one(s * k.out, k.z, k.w, k.d); one(s * k.in, k.z, k.w, k.d); one(s * k.out, k.zb, k.w, k.d); one(-s * k.rear[0], k.rear[1], k.d, k.w); }   // the rear ones: the engraving shows the southern two
  }

  // ---------------- the cupola: a square base with a railing, an eight-sided lantern, a round dome of tin (PHOTO; REC)
  {
    const q = D.cup, g = G('r_cupola'), tr = G('r_cuptrim'), zc = q.z, b = q.q, sq = [F(-b, zc + b, b, zc + b), F(b, zc + b, b, zc - b), F(b, zc - b, -b, zc - b), F(-b, zc - b, -b, zc + b)];
    for (const f of sq) { slab(g, { front: 'siding', back: 'sheath' }, f.P, rect(0, 2 * b, D.eave + 1, q.deck), { w0: 0, w1: 0.3 }); bx(tr, f.P, -0.35, 2 * b + 0.35, q.deck - 0.35, q.deck, -0.35, 0.3); bx(tr, f.P, -0.15, 2 * b + 0.15, q.deck - 0.75, q.deck - 0.35, -0.15, 0.3); }
    slab(g, { front: 'sheath', back: 'roofEdge' }, PLAN, rect(-b, b, zc - b, zc + b), { w0: q.deck - 0.2, w1: q.deck });
    for (const f of sq) {
      for (let i = 0; i <= 4; i++) bx(tr, f.P, i * b / 2 - 0.22, i * b / 2 + 0.22, q.deck, q.rail + 0.2, -0.22, 0.22);
      for (let i = 0; i < 38; i++) bx(tr, f.P, (i + 0.5) * b / 19 - 0.06, (i + 0.5) * b / 19 + 0.06, q.deck + 0.3, q.rail - 0.15, -0.06, 0.06);
      bx(tr, f.P, 0, 2 * b, q.deck + 0.2, q.deck + 0.38, -0.12, 0.12); bx(tr, f.P, 0, 2 * b, q.rail - 0.2, q.rail, -0.15, 0.15);
    }
    const ring8 = (r) => Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * Math.PI / 4, R = r / Math.cos(Math.PI / 8); return [R * Math.sin(a), R * Math.cos(a)]; });
    const PX = (x, z, y) => V(x, y, zc + z), disc = (r, y0, y1, k = 'trim', gg = tr) => slab(gg, { front: k }, PX, ring8(r), { w0: y0, w1: y1 });
    const pts = ring8(q.r);
    pts.forEach((p, i) => {
      const n = pts[(i + 7) % 8], f = F(n[0], zc + n[1], p[0], zc + p[1]), fr = f.N.dot(V((p[0] + n[0]) / 2, 0, (p[1] + n[1]) / 2)) > 0 ? f : F(p[0], zc + p[1], n[0], zc + n[1]), L = fr.L, m = L / 2, P = fr.P;
      slab(g, { front: 'siding', back: 'siding', hole: 'trim' }, P, rect(0, L, q.deck, q.ent), { holes: [rect(m - 1.65, m + 1.65, q.o0, q.o1)], w0: 0, w1: 0.45 });
      for (const s of [-1, 1]) { bx(tr, P, m + s * 1.7, m + s * 2.55, q.o0 - 0.5, q.o1 + 0.25, -0.2, 0); bx(tr, P, m + s * 1.62, m + s * 2.63, q.o1 + 0.1, q.o1 + 0.45, -0.3, 0); bx(tr, P, m + s * 1.62, m + s * 2.63, q.o0 - 0.75, q.o0 - 0.4, -0.3, 0); }
      bx(tr, P, 0, L, q.o0 - 0.95, q.o0 - 0.72, -0.12, 0.45); bx(tr, P, m - 1.65, m + 1.65, q.o0 - 0.1, q.o0 + 0.05, -0.05, 0.5);
    });
    disc(q.r + 0.3, q.o1 + 0.45, q.o1 + 1.2); disc(q.r + 0.42, q.o1 + 1.2, q.o1 + 1.9); disc(q.r + 0.2, q.o1 + 1.9, q.o1 + 3.4); disc(q.r + 0.55, q.o1 + 3.4, q.ent - 0.5); disc(q.r + 1.1, q.ent - 0.5, q.ent + 0.1); disc(q.cr - 0.25, q.ent + 0.1, q.ent + 0.9); disc(q.cr, q.ent + 0.9, q.ent + 1.4);
    disc(q.dome + 0.8, q.ent + 1.4, q.corn - 0.2, 'trim'); disc(q.r - 0.2, q.deck + 0.02, q.deck + 0.1, 'floor', g);
    const prof = Array.from({ length: 15 }, (_, i) => { const a = i / 14 * Math.PI / 2; return new THREE.Vector2(Math.max(0.02, q.dome * Math.cos(a)), q.rise * Math.sin(a)); });
    G('r_dome').addBuffer('tin', new THREE.LatheGeometry(prof, 48), new THREE.Matrix4().makeTranslation(0, q.corn - 0.2, zc));
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; for (let j = 0; j < 13; j++) { const at = (v) => V(Math.sin(a) * (v.x + 0.03), q.corn - 0.2 + v.y, zc + Math.cos(a) * (v.x + 0.03)); G('r_dome').beam('tin', at(prof[j]), at(prof[j + 1]), 0.1, 0.1, { up: V(Math.sin(a), 0.3, Math.cos(a)) }); } }
    // the bell (REC: Garfield rang it as janitor); that it hung here is a GUESS
    const be = G('r_bell'), y = 46.2, bell = [[0.1, 2.0], [0.75, 1.85], [0.95, 1.2], [1.1, 0.6], [1.5, 0.05], [1.55, 0]].map(([r, h]) => new THREE.Vector2(r, h));
    be.addBuffer('bronze', new THREE.LatheGeometry(bell, 28), new THREE.Matrix4().makeTranslation(0, y, zc)); be.beam('bench', V(-2.4, y + 2.35, zc), V(2.4, y + 2.35, zc), 0.4, 0.5);
    for (const s of [-1, 1]) { be.beam('bench', V(s * 2.4, q.deck, zc - 1.6), V(s * 2.4, y + 2.4, zc), 0.35, 0.35); be.beam('bench', V(s * 2.4, q.deck, zc + 1.6), V(s * 2.4, y + 2.4, zc), 0.35, 0.35); }
  }

  // ---------------- floors and ceilings; two stairs against the ends of the hall, a room between them upstairs (REC: "a room between the two staircases looking out to the eastward")
  const SX = [13.2, IC], ST = { n: 20, run: 0.84, z0: -4.6 }, rise = D.f2 / ST.n, zTop = ST.z0 - (ST.n - 1) * ST.run;
  const box4 = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const wells = [-1, 1].map((s) => (s < 0 ? box4(-SX[1], -SX[0], zTop, ST.z0 + 0.3) : box4(SX[0], SX[1], zTop, ST.z0 + 0.3)));
  const shape = [[-HX + t, ZB + t], [-C + 0.02, ZB + t], [-C + 0.02, ZR + t], [C - 0.02, ZR + t], [C - 0.02, ZB + t], [HX - t, ZB + t], [HX - t, ZF - t], [C - t, ZF - t], [C - t, -t], [-C + t, -t], [-C + t, ZF - t], [-HX + t, ZF - t]];
  const inset = shape.map(([x, z]) => [Math.abs(x) === C - 0.02 ? Math.sign(x) * (C - 0.02) : x, z]);
  slab(G('m_floor'), { front: 'under', back: 'floor', side: 'floor' }, PLAN, inset, { w0: -0.3, w1: 0 });
  slab(G('u_floor'), { front: 'plaster', back: 'floor', side: 'floor', hole: 'trim' }, PLAN, inset, { holes: wells, w0: D.c1, w1: D.f2 });
  slab(G('r_ceiling'), { front: 'plaster', back: 'sheath' }, PLAN, inset, { w0: D.c2, w1: D.c2 + 0.2 });

  // ---------------- inside walls: brick ones under the centre's side walls and across the back of the hall
  const IH = 7.2, four = (g, w, h) => panelLeaf(g, w, h, { panels: [[0.12, 0.46, 0.07, 0.4], [0.54, 0.88, 0.07, 0.4], [0.12, 0.46, 0.48, 0.94], [0.54, 0.88, 0.48, 0.94]] });
  // along: a wall whose middle line runs from (x0, z0) to (x1, z1); us: door middles along it; into: +1 or -1, the side the leaf folds back on; s: the side of the door it is hung on
  const inner = (pre, [x0, z0, x1, z1], y0, y1, drs, hw = HW, key = 'plaster') => {
    const A = V(x1 - x0, 0, z1 - z0), L = A.length(); A.normalize(); const B = A.clone().cross(Y).negate(), P = frameP(V(x0, 0, z0), A, Y, B), g = G(pre + 'part'), tr = G(pre + 'trim');
    slab(g, { front: key, hole: 'trim' }, P, rect(0, L, y0, y1), { holes: drs.map(({ u, half = 1.6 }) => rect(u - half, u + half, y0, y0 + IH)), w0: -hw, w1: hw });
    for (const { u, half = 1.6, into = 1, s = 1 } of drs) {
      innerCase(tr, P, u, half, y0, y0 + IH, hw);
      const wl = into > 0 ? { P: (a, v, w) => P(a, v, -w), T: A.clone(), N: B.clone() } : { P, T: A.clone(), N: B.clone().negate() };
      const d = singleLeaf(root, M, wl, u - s * (half - 0.05), y0 + 0.04, { W: 2 * half - 0.1, H: IH - 0.06, s, w: hw - 0.08, id: 'inner', draw: four });
      d.pivot.rotation.y = d.sign * 2.86; d.wrap.userData.storey = pre[0]; still.push(d.wrap);
    }
    for (const f of [-1, 1]) { let a = 0; for (const [p, q] of [...drs.map(({ u, half = 1.6 }) => [u - half - 0.42, u + half + 0.42]), [L, L]]) { if (p > a) bx(tr, P, a, p, y0, y0 + 0.6, f < 0 ? -hw - 0.07 : hw, f < 0 ? -hw : hw + 0.07); a = q; } }
  };
  const zd = -22.1, xw = C - t / 2;                                       // the wing doors, under the head of each stair
  for (const s of [-1, 1]) {
    inner('m_', [s * xw, ZF - 0.02, s * xw, ZB], 0, D.c1, [{ u: ZF - zd, into: 1, s: -1 }], t / 2); inner('u_', [s * xw, ZF - 0.02, s * xw, ZB], D.f2, D.c2, [{ u: ZF - zd, into: 1, s: -1 }], t / 2);
  }
  inner('m_', [-IC, ZP, IC, ZP], 0, D.c1, [{ u: IC, half: 1.9, into: -1, s: -1 }]); inner('u_', [-IC, ZP, IC, ZP], D.f2, D.c2, [{ u: IC, half: 1.9, into: -1, s: -1 }]);
  const LX = SX[0] - 0.7, LZ = zTop - 0.2;                                 // the library upstairs: GUESS for its walls, REC for its place
  inner('u_', [-LX, -t, -LX, LZ], D.f2, D.c2, [], 0.22); inner('u_', [LX, -t, LX, LZ], D.f2, D.c2, [], 0.22); inner('u_', [-LX - 0.22, LZ, LX + 0.22, LZ], D.f2, D.c2, [{ u: LX + 0.22, into: 1, s: 1 }], 0.22);
  for (const [pre, y] of [['m_', 0], ['u_', D.f2]]) {                      // skirtings along the outer walls
    const g = G(pre + 'trim'), b = (x0, x1, z0, z1) => g.box('trim', [Math.min(x0, x1), y, Math.min(z0, z1)], [Math.max(x0, x1), y + 0.6, Math.max(z0, z1)]);
    for (const s of [-1, 1]) { b(s * (HX - t), s * (HX - t - 0.07), ZB + t, ZF - t); b(s * C, s * (HX - t), ZF - t, ZF - t - 0.07); b(s * C, s * (HX - t), ZB + t, ZB + t + 0.07); b(s * IC, s * (IC - 0.07), ZR + t, ZB); b(s * (pre === 'm_' ? 2.5 : 0), s * IC, -t, -t - 0.07); }
    b(-IC, IC, ZR + t, ZR + t + 0.07);
  }

  // ---------------- the stairs: straight flights toward the back
  const atUp = [-1, 1].map((s) => {
    const m = new THREE.Matrix4().makeTranslation(s < 0 ? -SX[1] : SX[0], 0, ST.z0).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)), w = SX[1] - SX[0];   // local x runs to -z, local z to +x
    const at = turned(S('m_'), m, (Gx) => flight(Gx('stair'), { xf: 0, dir: 1, z0: 0.05, z1: w - 0.05, y0: 0, y1: D.f2, n: ST.n, run: ST.run }));
    const xr = s * (SX[0] + 0.12), r = G('m_rails'), N2 = ST.n - 1;
    for (let i = 0; i < N2; i++) for (const q of [0.28, 0.76]) { const z = ST.z0 - (i + q) * ST.run, y = (i + 1) * rise, top = y + 2.35 + q * rise; if (y < D.f2 - 2.2) r.box('trim', [xr - 0.05, y, z - 0.05], [xr + 0.05, Math.min(top, D.c1 - 0.1), z + 0.05]); }
    r.beam('rail', V(xr, rise + 2.4, ST.z0), V(xr, D.f2 - 1.9 + 2.4 - 1.6, ST.z0 - (D.f2 - 1.9 - 1.6 - rise) / rise * ST.run), 0.2, 0.17); r.box('rail', [xr - 0.2, 0, ST.z0 + 0.0], [xr + 0.2, rise + 2.9, ST.z0 + 0.4]);
    const u = G('u_rails'); balustrade(u, [V(s * (SX[0] - 0.1), D.f2, ST.z0 + 0.4), V(s * (IC - 0.1), D.f2, ST.z0 + 0.4)], { h: 2.7, rail: 'rail' });
    return (x, z) => at(ST.z0 - z, x - (s < 0 ? -SX[1] : SX[0]));
  });

  // ---------------- furniture. REC: double desks in five rows, a stove in the north-east corner, the bookcase in the south-west one, a room called the library without books. The rest GUESS
  {
    const E = V(0, 0, -1), g = G('mf_desks'), so = G('mf_stoves');
    for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) if (!(i === 2 && j === 0)) schoolDesk(g, V((i - 2) * 6.45, 0, -31.2 - j * 2.95), E, 4.1);
    const stand = (pre, y, zw) => {                                       // a raised stand with a breastwork in front of it ("piled up on the breastwork in front of the stand")
      const p = G(pre + 'f_stand'); p.box('trim', [-7, y, zw], [7, y + 1, zw + 6.2], { keys: { '+b': 'floor' } });
      p.box('bench', [-5, y + 1, zw + 5.5], [5, y + 3.6, zw + 5.75]); p.box('bench', [-5.15, y + 3.6, zw + 5.2], [5.15, y + 3.75, zw + 6.0]); for (let i = 0; i < 4; i++) p.box('bench', [-4.6 + i * 2.4, y + 1.4, zw + 5.75], [-2.6 + i * 2.4, y + 3.2, zw + 5.8]);
      for (const x of [-2.4, 0, 2.4]) chair.windsor(place(p, x, y + 1, zw + 2, 's'), { key: 'fuOak' });
      for (const s of [-1, 1]) { p.box('trim', [s * 8.4 - 1.2, y, zw + 1.8], [s * 8.4 + 1.2, y + 0.5, zw + 4.2], { keys: { '+b': 'floor' } }); }
    };
    stand('m', 0, ZR + t); stand('u', D.f2, ZR + t);
    table.bookcase(place(G('mf_library'), -14.2, 0, ZR + t + 0.75, 's'), { L: 4, D: 1.3, H: 7.2, key: 'fuPine' });   // REC: "a bookcase with glass doors that stood in the southwest corner of the Lower Chapel", from 1854
    stove(so, 13.8, 0, -28.4, D.c1);
    // the Primary Department: low benches and small desks; the recitation room: benches and a blackboard
    const pd = G('mf_primary'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) schoolDesk(pd, V(-23.4 - i * 3.0, 0, -7.6 - j * 4.5), V(-1, 0, 0), 3.6, { H: 2.0, seat: 1.05, D: 1.1 });
    const teach = (gg, x, z, y, face) => { table.work(place(gg, x, y, z, face), { L: 3.6, Wd: 2, key: 'fuOak' }); };
    const sx = -HX + t; pd.box('trim', [sx, 0, -18.2], [sx + 4, 0.5, -9.8], { keys: { '+b': 'floor' } }); teach(pd, sx + 2.9, -14, 0.5, 'e'); chair.windsor(place(pd, sx + 1.1, 0.5, -14, 'e'), { key: 'fuOak' });
    const bb = (gg, x, y, s) => { gg.box('board', [Math.min(x, x + s * 0.1), y + 3.2, -16], [Math.max(x, x + s * 0.1), y + 6.8, -12]); for (const [a, b, c, d] of [[3.05, 3.2, -16.15, -11.85], [6.8, 6.95, -16.15, -11.85], [3.05, 6.95, -16.15, -16], [3.05, 6.95, -12, -11.85]]) gg.box('bench', [Math.min(x, x + s * 0.16), y + a, c], [Math.max(x, x + s * 0.16), y + b, d]); };
    bb(pd, sx, 0.2, 1); const rc = G('mf_recitation'); bb(rc, -sx, 0, -1); teach(rc, -sx - 4, -14, 0, 'w'); chair.windsor(place(rc, -sx - 1.8, 0, -14, 'w'), { key: 'fuOak' });
    for (let i = 0; i < 5; i++) for (const z of [-8.6, -17.2]) bench(rc, 'bench', V(21.4 + i * 2.75, 0, z), V(1, 0, 0), 6.6, { seat: 1.45, depth: 1, backTop: 2.9, legs: 2 });
    stove(so, -36.6, 0, -20.6, D.c1); stove(so, 36.6, 0, -20.6, D.c1); stove(G('uf_stoves'), -36.6, D.f2, -20.6, D.c2); stove(G('uf_stoves'), 36.6, D.f2, -20.6, D.c2); stove(G('uf_stoves'), 13.8, D.f2, -28.4, D.c2);
    // the hall, "designed for the loose garments, etc., of the pupils": rows of pegs
    const pg = G('mf_pegs'), peg = (z, x0, x1) => { pg.box('bench', [x0, 5.4, z], [x1, 5.85, z + 0.1]); for (let x = x0 + 0.4; x < x1; x += 0.75) pg.beam('bench', V(x, 5.6, z + 0.1), V(x, 5.75, z + 0.5), 0.09, 0.09); };
    peg(ZP + HW, -12.2, -2.9); peg(ZP + HW, 2.9, 12.2);
    // upstairs: benches in the great room, a class room in the south wing, a society's meeting room in the north
    const ub = G('uf_benches'), F2 = D.f2; for (let j = 0; j < 9; j++) for (const x of [-9.4, 9.4]) if (!(j === 0 && x > 0)) bench(ub, 'bench', V(x, F2, -31 - j * 2.75), E, 12.6, { seat: 1.45, depth: 1, backTop: 2.9, legs: 3 });
    const us = G('uf_class'); bb(us, sx, F2, 1); teach(us, sx + 4, -14, F2, 'e'); chair.windsor(place(us, sx + 1.8, F2, -14, 'e'), { key: 'fuOak' }); for (let i = 0; i < 5; i++) for (const z of [-8.6, -17.2]) bench(us, 'bench', V(-21.4 - i * 2.75, F2, z), V(-1, 0, 0), 6.6, { seat: 1.45, depth: 1, backTop: 2.9, legs: 2 });
    const so2 = G('uf_society'); table.work(place(so2, 37.2, F2, -8.2, 'w'), { L: 4, Wd: 2, key: 'fuOak' }); chair.windsor(place(so2, 39.4, F2, -8.2, 'w'), { key: 'fuOak' });
    for (const [dx, dz] of [[-0.5, -1.5], [0.3, -0.9], [-0.2, 0.9], [0.5, 1.5]]) { const p = place(so2, 37.2 + dx, F2 + 2.6, -8.2 + dz, 'w'); p.cyl('iron', 0.16, 0.12, 0, 0.1, 0, 0); p.cyl('fuIvory', 0.05, 0.05, 0.1, 0.75, 0, 0); p.cyl('fuBrass', 0.02, 0.005, 0.75, 0.87, 0, 0); }   // "four or five candles" in one corner, and the "budget-box"
    so2.box('bench', [36.9, F2 + 2.6, -8.5], [37.6, F2 + 3.1, -7.9]);
    for (let i = 0; i < 4; i++) for (const z of [-8.2, -16.4]) bench(so2, 'bench', V(22 + i * 3.1, F2, z), V(1, 0, 0), 6.4, { seat: 1.45, depth: 1, backTop: 2.9, legs: 2 });
    const li = G('uf_library'); for (const x of [-9.4, 9.4]) { for (let i = 0; i < 6; i++) li.box('fuPine', [x - 2.4, F2 + 0.3 + i * 1.3, LZ + 0.24], [x + 2.4, F2 + 0.4 + i * 1.3, LZ + 1.2]); for (const s of [-1, 1]) li.box('fuPine', [x + s * 2.4 - 0.06, F2, LZ + 0.24], [x + s * 2.4 + 0.06, F2 + 7, LZ + 1.2]); }   // empty shelves
  }

  // ---------------- round about: a board walk to the door (engraving), a board fence along the road (PHOTO)
  {
    const g = G('y_walk'); for (let i = 0; i < 173; i++) { const z = 6.4 + i * 0.95, y = groundAt(0, z) + 0.12; g.box('walk', [-2.6, y - 0.14, z], [2.6, y, z + 0.86]); }
    const f = G('y_fence'), z = 172; for (let x = -152; x <= 152; x += 7.6) { const y = groundAt(x, z); f.box('fence', [x - 0.25, y - 1, z - 0.25], [x + 0.25, y + 4.1, z + 0.25]); if (x + 7.6 <= 152 && Math.abs(x + 3.8) > 4) for (const h of [1.0, 2.3, 3.6]) f.beam('fence', V(x, y + h, z + 0.3), V(x + 7.6, groundAt(x + 7.6, z) + h, z + 0.3), 0.1, 0.5); }
  }

  // ---------------- meshes, ground
  const parts = meshes(geos, M, root);
  for (const n of ['y_walk', 'y_fence']) parts[n].userData.noPrint = true;
  root.add(landWithHoles(M, groundAt, [[-HX + 0.5, HX - 0.5, ZB + 0.5, ZF - 0.5], [-C + 0.5, C - 0.5, ZR + 0.5, -0.5]]));

  let cutOn = false;
  const need = { b: 0, m: 1, u: 2, r: 3, y: 0 }, lvl = () => (!cutOn ? 3 : st.cutaway === 'second' ? 2 : 1);
  const apply = () => {
    for (const [n, o] of Object.entries(parts)) o.visible = lvl() >= need[n[0]] && (n[1] !== 'f' || st.furniture === 'on');
    for (const o of still) o.visible = lvl() >= need[o.userData.storey];
  };

  // ---------------- walking
  const rm = (id, x0, x1, z0, z1, y) => ({ id, r: [x0, x1, z0, z1], y }), F2 = D.f2, H0 = ZP + HW;
  const two = (id, y) => [rm(id + 'S', -HX + t, -C, ZB + t, ZF - t, y), rm(id + 'N', C, HX - t, ZB + t, ZF - t, y), rm(id + 'W', -IC, IC, ZR + t, ZP - HW, y)];
  const rooms = [rm('hall', -IC, IC, H0, -t, 0), ...two('m', 0), rm('land', -IC, IC, H0, LZ - 0.22, F2), rm('lib', -LX + 0.22, LX - 0.22, LZ + 0.22, -t, F2), ...two('u', F2)];
  const links = [['hall', 'mS', -xw, zd, 'x'], ['hall', 'mN', xw, zd, 'x'], ['hall', 'mW', 0, ZP, 'z', 1.3], ['land', 'uS', -xw, zd, 'x'], ['land', 'uN', xw, zd, 'x'], ['land', 'uW', 0, ZP, 'z', 1.3], ['land', 'lib', 0, LZ, 'z']];
  const xs = (SX[0] + SX[1]) / 2, stairs = [-1, 1].map((s, i) => ({ a: 'hall', b: 'land', at: (x, z) => (s * x > SX[0] + 0.1 && s * x < IC - 0.1 && z < ST.z0 + 0.2 && z > zTop - 0.2 ? atUp[i](x, z) : null),
    path: [[s * xs, 0, ST.z0 + 1.6], [s * xs, rise, ST.z0 - 0.4], [s * xs, F2, zTop - 0.1], [s * xs, F2, zTop - 1.6]] }));
  const under = [-1, 1].map((s) => [s < 0 ? -IC : SX[0], s < 0 ? -SX[0] : IC, -17, ST.z0, 0]);
  const dk = []; for (let i = 0; i < 5; i++) dk.push([(i - 2) * 6.45 - 2.1, (i - 2) * 6.45 + 2.1, -54.4, i === 2 ? -33 : -30.2, 0]);
  const furn = [...dk, [-5.2, 5.2, -57.8, -57, 0], [12.6, 15, -29.6, -27.2, 0], [-33.8, -22.4, -22.4, -6.6, 0], [-41, -36.8, -18.2, -9.8, 0], [20.4, 33.4, -12, -5.3, 0], [20.4, 33.4, -20.6, -13.8, 0], [36, 38.2, -16, -12, 0], [-38, -35.2, -22, -19.2, 0], [35.2, 38, -22, -19.2, 0],
    [-15.8, -3, -54, -30, F2], [3, 15.8, -54, -32.8, F2], [-5.2, 5.2, -57.8, -57, F2], [12.6, 15, -29.6, -27.2, F2], [-33.4, -20.4, -12, -5.3, F2], [-33.4, -20.4, -20.6, -13.8, F2], [-38.2, -36, -16, -12, F2], [21, 32.4, -11.6, -4.9, F2], [21, 32.4, -19.8, -13.1, F2], [36, 38.4, -10.4, -6, F2], [-38, -35.2, -22, -19.2, F2], [35.2, 38, -22, -19.2, F2]];
  const blocks = [...under, ...furn], walk = walker({ eye: CONFIG.eye, rooms, links, stairs, blocks });
  const upper = new Set(['land', 'lib', 'uS', 'uN', 'uW']); walk.ok.room = (id) => !upper.has(id) || lvl() >= 2;
  const setFinish = (n, v) => { st[n] = v; blocks.length = 0; blocks.push(...under, ...(st.furniture === 'on' ? furn : [])); apply(); };
  apply();
  return { root, parts, materials: M, setFinish, onCut: (on) => { cutOn = on; apply(); }, doors, canStand: walk.canStand, via: walk.via,
    floors: [parts.m_floor, parts.u_floor, parts.m_stair, parts.mf_stand, parts.uf_stand].filter(Boolean), state: st, noGroundPlane: true, groundAt };
}
