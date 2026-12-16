// The "Little Brick Church" of the Christian Church at Salem, Oregon (dedicated 22 September 1867): the 3D model, in code.
//
// Units are FEET. x to the right across the front, y up, z out of the front; the origin is the middle of the brick part at
// the main floor. The front faces west onto High Street, so +x is south, and Center Street runs along the north side (-x).
// REC: recorded (36 by 55 ft, a room 20 by 36 ft behind). MAP: scaled from the Sanborn fire insurance map of July 1890. FIT: worked out
// from two photographs with that plan as the ruler (planning/3d-models/salem-church/measure_photos.py). PHOTO: seen on a photograph.
// GUESS: no source. See planning/3d-models/salem-church/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, frameP, roundArc, archPoly, archBand, PLAN, std, meshes, clamp } from '../kit.js';
import { gableRoof, leafPair } from '../frame-church.js';
import { wallFrame, window2, innerCase, singleLeaf, panelLeaf, stove, plainHouse, landWithHoles, walker } from '../storeys.js';
import { addFurnitureTextures, furnitureMaterials, place, table, chair } from '../furniture.js';

export const D = {
  X: 36.4, Z: 55.2, t: 1.1,                                                 // MAP (REC 36 by 55); the wall's thickness GUESS
  foot: -1.7,                                                               // FIT (the door sill above the ground)
  eave: 20.9, over: 1.7, verge: 1.27, ridge: 32.1, soffit: 20.0, frieze: 18.6,   // FIT
  ceiling: 16.5,                                                            // GUESS: between the window heads and the foot of the gable windows
  side: { half: 1.6, v0: 3.2, v1: 12.9, north: [-17.4, -0.1, 17.5], south: [-18.9, -6.4, 7.6, 19.6] },   // FIT; the south side's places MAP
  pier: { north: [[-27.6, -25], [-8.4, -7.2], [9.5, 10.6], [25.1, 27.6]], south: [[-27.6, -25], [-13.25, -12.05], [0, 1.2], [13, 14.2], [25.1, 27.6]] },   // FIT; GUESS
  front: { x: [-10.32, 10.32], half: 1.8, v0: 3.2, v1: 11.9, spring: 12.15, r: 1.95, meet: 0.58 },   // FIT
  door: { half: 1.9, head: 9.2, transom: 9.83, top: 11.3, arch: 2.9, spring: 11.87, ring: 4.0 },   // FIT, from the sharper copy of the photograph (2026-12-13)
  gab: { in: 0.37, out: 2.17, v0: 17.6, top: 25.9 },                        // FIT
  hood: { r: 3.72, spring: 29.25, foot: 26.6, fwd: 0.6 },                   // FIT, sharper copy: the arch through the foot of the tower's front; how far it stands out GUESS
  tower: { half: 4.75, depth: 10.7, dentil: 33.35, corn: 34.9, proj: 0.8, arch: 2.1 },   // FIT; depth MAP (11)
  belfry: { c: 3.7, f: 1.9, foot: 39.2, eave: 51.2, tip: 54.8, open: [40.2, 49.7], half: 1.4 },   // FIT
  spire: 74.6,                                                              // FIT (76.3 above the ground)
  chim: [-17.6, -15.2, 19.5, 22.1], chimTop: 28.4,                          // FIT (photograph A)
  wing: { x0: -16.75, x1: 17.1, z: -47.6, eave: 13.8, ridge: 24.7, wins: [-41.4, -36.5, -31.1], half: 1.4, v0: 3.1, v1: 10.3 },   // MAP, FIT
  small: { x0: 1.7, x1: 16.2, z: -63.3, eave: 9.5 },                        // MAP; the height GUESS
  fold: { x: -2.5, half: 4, head: 9 }, rear: { x: 9, half: 1.5, head: 7 },  // MAP (where the two doors are); their widths GUESS
  parsonage: { x0: 27.9, x1: 48.2, z0: -0.3, z1: 35.2, back: -11.8, porch: [39.4, 48.2, 41.5] },   // MAP
};
const HX = D.X / 2, HZ = D.Z / 2, { t } = D, IX = HX - t, IZ = HZ - t, ZT = HZ - D.tower.depth, ZC = HZ - D.tower.depth / 2, TW = 0.4;

export const groundAt = (x, z) => {                                         // up about two thirds of a foot from front to back (FIT), falling a little to the streets
  const k = clamp((27 - z) / 55, 0, 1), s = clamp(Math.max((z - 34) / 14, (-x - 24) / 6), 0, 1);
  return -1.7 + 0.65 * k - 0.45 * s;
};

export const CONFIG = {
  title: 'Salem’s Little Brick Church',
  file: 'salem-little-brick-church',
  stl: { scale: 100, header: 'The Little Brick Church, Salem OR, 1:100, millimetres' },
  eye: 5.25, ground: -1.7, center: [0, 0, 0],
  fov: { out: 42, in: 66 }, exposure: { out: 1.0, in: 1.15 },
  fog: [300, 1100],
  sun: { pos: [55, 85, 95], target: [0, 10, 0], box: 66, far: 340, mapSize: 2048, intensity: 2.7 },
  orbit: { min: 28, max: 230, polar: 1.52, low: 4.5, box: [[-36, -2, -60], [50, 60, 50]], safe: 64, safeY: 14 },
  inLights: [[-9, 13, 8, 0xfff4e2, 50], [9, 13, 8, 0xfff4e2, 50], [-9, 13, -13, 0xfff4e2, 50], [9, 13, -13, 0xfff4e2, 50], [0, 10, 21.5, 0xfff4e2, 16], [0, 9.6, -37.6, 0xfff4e2, 46]],
  horizon: { hills: 1.4 },
  trees: { n: 18, rMin: 190, rMax: 300, seed: 47, at: [[62, -70, 'broad', 1], [-96, -84, 'broad', 1.1], [78, -24, 'broad', 0.85], [20, -104, 'broad', 1]] },
  cut: ['r_roof', 'r_cornice'],
  views: {
    outside: { mode: 'out', pos: [-82, 12, 118], target: [3, 29, 4] },
    front: { mode: 'out', pos: [-14, 9, 140], target: [4, 31, 24] },
    north: { mode: 'out', pos: [-140, 9, 40], target: [0, 31, -4] },
    steeple: { mode: 'out', pos: [-38, 44, 62], target: [0, 47, 22] },
    inside: { mode: 'in', pos: [-6.1, 0, 14.8], yaw: -9, pitch: 1 },
    pulpit: { mode: 'in', pos: [0, 1, -23.6], yaw: 180, pitch: -2 },
    door: { mode: 'in', pos: [-6.1, 0, 7.4], yaw: 152, pitch: 0 },
    rear: { mode: 'in', pos: [-14.2, 0, -45.6], yaw: 216, pitch: -1 },
    plan: { mode: 'out', pos: [0, 96, 0.6], target: [0, 0, -9], cut: true },
  },
  reveal: { steeple: 'steeple', time: 'out:-104,20,-58:4,12,-14', pulpit: 'plan', furniture: 'inside' },
  hint: {},
};

function carpetTexture() {                                                  // Brussels carpet, woven 27 inches wide: a small figure on red (the red is recorded, the figure a GUESS)
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'), dot = (u, v, a, b, col, r = 0) => { for (const i of [-256, 0, 256]) for (const j of [-256, 0, 256]) { x.fillStyle = col; x.beginPath(); x.ellipse(u + i, v + j, a, b, r, 0, 7); x.fill(); } };
  x.fillStyle = '#7d1f1d'; x.fillRect(0, 0, 256, 256);
  for (const [u, v] of [[64, 64], [192, 192]]) {
    for (let k = 0; k < 8; k++) dot(u + 34 * Math.cos(k * 0.785), v + 34 * Math.sin(k * 0.785), 17, 8, k % 2 ? '#9c3a2c' : '#56201c', k * 0.785);
    dot(u, v, 15, 15, '#c9a15c'); dot(u, v, 9, 9, '#4a1513');
  }
  for (const [u, v] of [[192, 64], [64, 192]]) { for (let k = 0; k < 4; k++) dot(u + 18 * Math.cos(k * 1.571), v + 18 * Math.sin(k * 1.571), 12, 5, '#4d4a2a', k * 1.571); dot(u, v, 7, 7, '#b98b4e'); }
  x.fillStyle = 'rgba(40,10,8,.5)'; x.fillRect(0, 0, 2, 256);
  const T = new THREE.CanvasTexture(c); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.repeat.set(1 / 2.25, 1 / 2.25); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 8;
  return T;
}

function makeMaterials(T) {
  addFurnitureTextures(T);
  return {
    ...furnitureMaterials(T),
    brick: std({ map: T.brickRedRun, color: 0xcfc0b0, roughness: 0.95 }),
    chim: std({ map: T.brickRedRun, color: 0xa88d80, roughness: 0.95 }),
    soot: std({ color: 0x1b1816, roughness: 1 }),
    siding: std({ color: 0xece8dc, roughness: 0.75 }),
    rearWall: std({ map: T.clapWhite, color: 0xe9e6dc, roughness: 0.8 }),
    yardWall: std({ map: T.clapWhite, color: 0xd9d4c4, roughness: 0.85 }),
    yardRoof: std({ map: T.shingles, color: 0xa29a8e, roughness: 0.97 }),
    sheath: std({ map: T.boards, color: 0xb9a68c, roughness: 0.95 }),
    plaster: std({ map: T.plaster, color: 0xf3eee2, roughness: 0.94 }),
    trim: std({ color: 0xf0ede4, roughness: 0.65 }),
    louvre: std({ color: 0xb9b5a8, roughness: 0.8 }),
    hood: std({ color: 0xb7a994, roughness: 0.8 }),                           // darker than the other woodwork (PHOTO); the colour GUESS
    dark: std({ color: 0x2b3033, roughness: 0.35 }),
    door: std({ color: 0xcbc3b0, roughness: 0.6 }),
    brickMould: std({ color: 0x7d3b30, roughness: 0.9 }),                     // bricks on edge round the arches; a touch lighter in the photograph
    frontDoor: std({ color: 0x86735a, roughness: 0.6 }),                      // a middle grey in the photograph, much darker than the frames (PHOTO); the colour GUESS
    knob: std({ color: 0x5b5040, roughness: 0.4, metalness: 0.5 }),
    roofTop: std({ map: T.shingles, color: 0xaca497, roughness: 0.97 }),
    roofEdge: std({ color: 0x8d8578, roughness: 0.95 }),
    floor: std({ map: T.floorPine, color: 0xc2a27a, roughness: 0.65 }),
    carpet: std({ map: carpetTexture(), color: 0xc2b4ac, roughness: 1 }),
    cushion: std({ color: 0x6d1c1f, roughness: 0.95 }),
    stone: std({ map: T.stone, color: 0xbab3a4, roughness: 0.95 }),
    under: std({ color: 0x2a2621, roughness: 1 }),
    iron: std({ color: 0x2b2926, roughness: 0.55, metalness: 0.5 }),
    bench: std({ map: T.fuGrain, color: 0x8a5a36, roughness: 0.5 }),
    glass: std({ color: 0xbdd0d6, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    dirt: std({ map: T.earth, color: 0xfff0d6, roughness: 1 }),
    grass: std({ map: T.grass, roughness: 1 }),
  };
}

export function build(T) {
  const M = makeMaterials(T);
  const root = new THREE.Group(); root.name = 'Salem';
  const geos = {}, G = (n) => geos[n] || (geos[n] = new Geo()), S = (p, tag = '') => (n) => G(p + n + tag);
  // parts: m_ the church, mf_ its furniture, r_ what the roof carries, b_ below the floor, y_ round about; after an @, the switch settings they belong to
  const st = { steeple: 'spire', time: 'map', pulpit: 'far', furniture: 'on' };
  const doors = [];
  const W = { f: wallFrame(-HX, HZ, HX, HZ), r: wallFrame(HX, HZ, HX, -HZ), b: wallFrame(HX, -HZ, -HX, -HZ), l: wallFrame(-HX, -HZ, -HX, HZ) };
  const shift = (f, d) => ({ ...f, P: (u, v, w) => f.P(u, v, w + d) }), bx = (g, P, a, b, c, d, w0, w1, k = 'trim') => slab(g, { front: k }, P, rect(a, b, c, d), { w0, w1 });

  // ---------------- roof; on the front its edges stop at the round hood in the middle of the gable (PHOTO)
  const roof = gableRoof(S('r_'), { LX: HX, LZ: HZ, eave: HX + D.over, yEave: D.eave, yRidge: D.ridge, verge: D.verge, soffit: D.soffit, ret: 1.4, rake: 0.75, stop: D.tower.half + 0.02 });
  const gable = (u0, u1) => [[u1, roof.under(HX)], [HX, roof.under(0)], [u0, roof.under(HX)]];

  // ---------------- long sides: brick piers carrying a frieze, the windows between them under heavy flaring hoods (PHOTO)
  for (const [k, side] of [['l', 'north'], ['r', 'south']]) {
    const P = W[k].P, U = (z) => (k === 'l' ? z + HZ : HZ - z), us = D.side[side].map(U), { half, v0, v1 } = D.side, g = G('m_walls'), tr = G('m_hoods');
    slab(g, { front: 'brick', back: 'brick', hole: 'brick' }, P, rect(0, D.Z, -2.6, D.soffit + 0.3), { holes: us.map((u) => rect(u - half, u + half, v0, v1)), w0: 0, w1: t - 0.06 });
    slab(G('m_inner'), { front: 'plaster' }, P, rect(t, D.Z - t, 0, D.ceiling), { holes: us.map((u) => rect(u - half, u + half, v0, v1)), w0: t - 0.06, w1: t, front: false });
    for (const [a, b] of D.pier[side]) slab(g, { front: 'brick', back: 'brick' }, P, rect(Math.min(U(a), U(b)), Math.max(U(a), U(b)), -2.6, D.frieze), { w0: -0.33, w1: 0, back: false });
    slab(g, { front: 'brick' }, P, rect(0, D.Z, D.frieze, D.soffit + 0.1), { w0: -0.33, w1: 0, back: false });
    for (const u of us) {
      window2(S('m_'), P, u, t, { half, v0, v1, cols: 3, rows: 3, casing: 0, cap: 0, sill: 0, depth: 0.4 });
      bx(tr, P, u - 2.0, u + 2.0, 2.15, v0, -0.28, 0.3, 'hood');
      bx(tr, P, u - 2.0, u + 2.0, v1, v1 + 0.95, -0.2, 0, 'hood'); bx(tr, P, u - 2.25, u + 2.25, v1 + 0.95, v1 + 1.25, -0.5, 0, 'hood'); bx(tr, P, u - 2.55, u + 2.55, v1 + 1.25, v1 + 1.6, -0.82, 0, 'hood'); bx(tr, P, u - 2.7, u + 2.7, v1 + 1.6, v1 + 1.85, -0.95, 0, 'hood');
      for (const s of [-1, 1]) bx(tr, P, ...[u + s * 1.62, u + s * 2.0].sort((a, b) => a - b), v1 - 0.9, v1, -0.2, 0, 'hood');   // the ends turn down
    }
  }

  // ---------------- the front: outer skin with the arched recesses, inner skin with the openings
  {
    const P = W.f.P, U = (x) => x + HX, F = D.front, d = D.door, H = D.hood, Gb = D.gab, g = G('m_walls'), in1 = 0.8;
    const at = (pts, x) => pts.map(([a, b]) => [a + U(x), b]);
    const winHole = (x) => at(archPoly(roundArc(F.r, F.spring), F.r, F.v0), x), doorHole = at(archPoly(roundArc(d.arch, d.spring), d.arch, 0), 0);
    const c0 = U(-2.7), c1 = U(2.7), yn = Gb.v0 - 0.45;                  // the gable windows start below the eaves, so that piece goes with the gable
    slab(g, { front: 'brick', back: 'brick', hole: 'brick' }, P, [[0, -2.6], [D.X, -2.6], [D.X, D.soffit], [c1, D.soffit], [c1, yn], [c0, yn], [c0, D.soffit], [0, D.soffit]], { holes: [...F.x.map(winHole), doorHole], w0: 0, w1: in1 });
    const doorR = rect(U(0) - d.half, U(0) + d.half, 0, d.top), wins = F.x.map((x) => rect(U(x) - F.half, U(x) + F.half, F.v0, F.v1));
    slab(g, { front: 'brick', back: 'brick', hole: 'trim' }, P, rect(0.05, D.X - 0.05, 0, D.soffit), { holes: [doorR, ...wins], w0: in1, w1: t - 0.06, front: false });
    slab(G('m_inner'), { front: 'plaster' }, P, rect(t, D.X - t, 0, D.ceiling), { holes: [doorR, ...wins], w0: t - 0.06, w1: t, front: false });
    // the gable: brick up to the rakes and on up inside the hood
    const gw = (s) => archPoly(roundArc((Gb.out - Gb.in) / 2, Gb.top - (Gb.out - Gb.in) / 2, 12), (Gb.out - Gb.in) / 2, Gb.v0).map(([a, b]) => [a + U(s * (Gb.in + Gb.out) / 2), b]);
    const edge = [[0, D.soffit], [c0, D.soffit], [c0, yn], [c1, yn], [c1, D.soffit], [D.X, D.soffit], [D.X, roof.under(HX)], [U(0), roof.under(0)], [0, roof.under(HX)]];
    slab(G('r_gable'), { front: 'brick', back: 'sheath', side: 'brick', hole: 'brick' }, P, edge, { holes: [gw(-1), gw(1)], w0: 0, w1: 0.6 });
    const tr = G('r_trim');
    for (const s of [-1, 1]) {                                           // closed with boards, white (PHOTO)
      const c = U(s * (Gb.in + Gb.out) / 2), q = gw(s); slab(tr, { front: 'trim' }, P, q, { w0: 0.22, w1: 0.3 });
      bx(tr, P, c - 0.03, c + 0.03, Gb.v0, Gb.top - 0.1, 0.17, 0.22); for (const y of [Gb.v0 + 2.6, Gb.v0 + 5.2]) bx(tr, P, c - 0.88, c + 0.88, y, y + 0.1, 0.17, 0.22);
    }
    bx(tr, P, U(-2.5), U(2.5), Gb.v0 - 0.3, Gb.v0, -0.22, 0.2);
    // windows: plain sashes; panes in the half-round head too, with something white behind them; a thin moulding over the brick arch, its ends dropping (PHOTO)
    for (const x of F.x) {
      window2(S('m_'), P, U(x), t, { half: F.half, v0: F.v0, v1: F.v1, cols: 3, rows: 2, rows2: 3, meet: F.meet, casing: 0, cap: 0, sill: 0, depth: 0.45 });
      slab(G('m_trim'), { front: 'trim' }, P, at(archPoly(roundArc(F.r - 0.02, F.spring), F.r - 0.02, F.v1 - 0.05), x), { w0: 0.42, w1: 0.5 });
      slab(G('m_glass'), { front: 'glass' }, P, at(archPoly(roundArc(F.r - 0.3, F.spring), F.r - 0.3, F.v1 + 0.2), x), { w0: 0.33, w1: 0.34, back: false, sides: false });
      bx(G('m_trim'), P, U(x) - F.r + 0.1, U(x) + F.r - 0.1, F.v1 - 0.02, F.v1 + 0.3, 0.22, 0.42); for (const s of [-1, 1]) bx(G('m_trim'), P, U(x) + s * 0.6 - 0.05, U(x) + s * 0.6 + 0.05, F.v1 + 0.3, F.spring + Math.sqrt((F.r - 0.3) ** 2 - 0.36), 0.28, 0.42);
      slab(g, { front: 'brickMould', side: 'brickMould' }, P, at(archBand(roundArc(2.58, F.spring), roundArc(2.4, F.spring), 2.58, 2.4, F.spring - 0.12, true), x), { w0: -0.12, w1: 0 }); for (const s of [-1, 1]) bx(g, P, U(x) + s * 2.49 - 0.16, U(x) + s * 2.49 + 0.16, F.spring - 0.35, F.spring - 0.1, -0.15, 0, 'brickMould');
      slab(G('m_trim'), { front: 'trim' }, P, at(archBand(roundArc(F.r - 0.02, F.spring), roundArc(F.r - 0.35, F.spring), F.r - 0.02, F.r - 0.35, F.v1 + 0.1, false), x), { w0: 0.18, w1: 0.32 });
      for (const s of [-1, 1]) bx(G('m_trim'), P, ...[U(x) + s * (F.half - 0.02), U(x) + s * F.r].sort((a, b) => a - b), F.v0, F.v1 + 0.2, 0.2, 0.8);
      bx(G('m_trim'), P, U(x) - F.r - 0.35, U(x) + F.r + 0.35, F.v0 - 0.4, F.v0, -0.28, 0.8, 'stone');
    }
    // the doorway: a brick arch standing a little proud, on stepped blocks; in it a plain half-round panel, a moulding, four lights and a white bar (PHOTO)
    slab(g, { front: 'brickMould', side: 'brickMould' }, P, at(archBand(roundArc(d.ring, d.spring, 24), roundArc(d.arch, d.spring, 24), d.ring, d.arch, d.spring, false), 0), { w0: -0.12, w1: 0 });
    for (const s of [-1, 1]) for (const [b, y0, y1, w] of [[4.25, 10.8, 11.1, -0.2], [4.35, 11.1, 11.5, -0.3], [4.5, 11.5, 11.87, -0.42]]) bx(g, P, ...[U(s * d.arch), U(s * b)].sort((m, n) => m - n), y0, y1, w, 0, 'brickMould');
    const dg = G('m_trim'), fill = archPoly(roundArc(d.arch, d.spring), d.arch, 0);
    slab(dg, { front: 'trim', hole: 'trim' }, P, at(fill, 0), { holes: [doorR], w0: 0.62, w1: 0.8 });
    for (const s of [-1, 1]) { const q = (a, b) => [U(s * a), U(s * b)].sort((m, n) => m - n); bx(dg, P, ...q(d.half, d.half + 0.2), 0, d.top, 0.5, 0.62); bx(dg, P, ...q(d.arch - 0.25, d.arch), 0, d.top, 0.42, 0.62); }
    bx(dg, P, U(-d.arch + 0.02), U(d.arch - 0.02), d.top, d.top + 0.3, 0.4, 0.62); bx(dg, P, U(-d.arch + 0.02), U(d.arch - 0.02), d.top + 0.3, d.spring, 0.2, 0.62);
    bx(dg, P, U(-d.half), U(d.half), d.head, d.transom, 0.5, t); for (const x of [-0.95, 0, 0.95]) bx(dg, P, U(x) - 0.07, U(x) + 0.07, d.transom, d.top, 0.7, 0.85);
    slab(G('m_glass'), { front: 'glass' }, P, rect(U(-d.half), U(d.half), d.transom, d.top), { w0: 0.77, w1: 0.78, back: false, sides: false });
    for (const s of [-1, 1]) bx(dg, P, ...[U(s * d.half), U(s * (d.half + 0.4))].sort((a, b) => a - b), 0, d.top + 0.4, t, t + 0.07);
    bx(dg, P, U(-d.half), U(d.half), d.top, d.top + 0.4, t, t + 0.07);
    bx(G('m_steps'), P, U(-d.arch - 0.15), U(d.arch + 0.15), -0.14, 0.02, -0.1, t, 'stone');
    const sg = G('m_steps'); for (const [i, h] of [[0, 4.7], [1, 5.3], [2, 5.9]]) sg.box('stone', [-h, -2.4, HZ], [h, -0.14 - i * 0.52, HZ + 1.3 + i * 1.1]);
    const nb = G('m_notice'); bx(nb, P, U(-7.0), U(-4.85), 4.1, 5.8, -0.1, 0, 'bench'); slab(nb, { front: 'fuIvory' }, P, at(archPoly(roundArc(0.95, 4.65), 0.95, 4.22), -5.925), { w0: -0.13, w1: -0.1 });   // a small framed sign, light below and dark in its upper corners (PHOTO); its words cannot be read
    const leaf = (q, w, h) => {                                          // two tall round-topped panels over a plain foot
      const Pq = frameP(V(0, 0, 0), V(1, 0, 0), Y, V(0, 0, 1)), a = w * 0.15, ho = [0.28, 0.72].map((c) => archPoly(roundArc(a, h * 0.955 - a, 10), a, h * 0.15).map(([u, v]) => [u + c * w, v]));
      slab(q, { front: 'frontDoor', hole: 'frontDoor' }, Pq, rect(0, w, 0, h), { holes: ho, w0: -0.08, w1: 0.08 }); for (const p of ho) slab(q, { front: 'frontDoor' }, Pq, p, { w0: -0.02, w1: 0.02, sides: false });
      for (const s of [-1, 1]) q.addBuffer('knob', new THREE.SphereGeometry(0.09, 10, 8), new THREE.Matrix4().makeTranslation(w - 0.14, h * 0.36, s * 0.16));
    };
    const pair = leafPair(root, M, shift(W.f, 0.72), U(0), { half: d.half + 0.08, head: d.head, t, id: 'front doors', draws: { panel: leaf },
      route: { pre: [[0, groundAt(0, 46), 44]], out: [0, -1.7, 33], mid: [0, 0, HZ - 0.4], in: [-0.6, 0, 22] }, hit: (p) => Math.abs(p.x) < 3 && Math.abs(p.z - HZ) < 1.6 && p.y > -1 && p.y < 11.6 });
    doors.push(pair.door);
  }

  // ---------------- the back: plain brick (GUESS); the folding doors to the added room stand just north of the middle (MAP)
  {
    const P = W.b.P, U = (x) => HX - x, f = D.fold, hole = rect(U(f.x) - f.half, U(f.x) + f.half, 0, f.head);
    slab(G('m_walls'), { front: 'brick', back: 'brick', hole: 'trim' }, P, rect(0, D.X, -2.6, D.soffit), { holes: [hole], w0: 0, w1: t - 0.06 });
    slab(G('m_inner'), { front: 'plaster' }, P, rect(t, D.X - t, 0, D.ceiling), { holes: [hole], w0: t - 0.06, w1: t, front: false });
    slab(G('r_gable'), { front: 'brick', back: 'sheath', side: 'brick' }, P, [[0, D.soffit], [D.X, D.soffit], ...gable(0, D.X)], { w0: 0, w1: 0.6 });
    const plug = G('m_plug@first'); slab(plug, { front: 'brick', back: 'plaster' }, P, hole, { w0: 0, w1: t });
    const c = G('m_fold@map'), wl = { P, T: W.b.T, N: W.b.N };
    for (const w of [0, 1]) for (const s of [-1, 1]) bx(c, P, ...[U(f.x) + s * f.half, U(f.x) + s * (f.half + 0.42)].sort((a, b) => a - b), 0, f.head + 0.42, w ? t : -0.07, w ? t + 0.07 : 0);
    for (const w of [0, 1]) bx(c, P, U(f.x) - f.half, U(f.x) + f.half, f.head, f.head + 0.42, w ? t : -0.07, w ? t + 0.07 : 0);
    bx(c, P, U(f.x) - f.half, U(f.x) + f.half, f.head - 0.1, f.head, 0, t);
    // four leaves, hinged in pairs: shut behind the pulpit, or folded back into the rear room when the seats face the other way
    const leaf = (g, u0, u1, w) => { const n = u1 - u0; bx(g, P, u0, u1, 0.04, f.head - 0.1, w, w + 0.12, 'door'); for (const [a, b] of [[0.5, 3.6], [4.2, f.head - 0.6]]) { bx(g, P, u0 + 0.28, u1 - 0.28, a, b, w - 0.03, w + 0.15, 'door'); } void n; };
    const shut = G('m_foldshut@map+far'); for (let i = 0; i < 4; i++) leaf(shut, U(f.x) - f.half + i * 2 + 0.02, U(f.x) - f.half + (i + 1) * 2 - 0.02, 0.5);
    const open = G('m_foldopen@map+near');
    for (const s of [-1, 1]) for (const w of [0, 0.22]) { const x = f.x + s * (f.half - 0.12 - w), z = -HZ - 0.05; open.box('door', [x - 0.06, 0.04, z - 1.94], [x + 0.06, f.head - 0.1, z]); }
    void wl;
  }

  // ---------------- the tower: a wooden box standing on the entry, inside the front wall (MAP), its cornice arching up on each face (PHOTO)
  {
    const q = D.tower, h = q.half, g = G('r_tower'), tr = G('r_trim'), zb = ZT, zf = HZ + D.hood.fwd, H = D.hood, ho = G('r_hood');
    const F = [wallFrame(-h, zf, h, zf), wallFrame(h, zf - 0.12, h, zb), wallFrame(h, zb, -h, zb), wallFrame(-h, zb, -h, zf - 0.12)];
    F.forEach((f, i) => {
      const L = f.L, m = L / 2, y0 = i === 2 ? D.ceiling + 0.4 : H.foot, P = f.P, a = i % 2 ? q.arch * 1.0 : q.arch;
      if (i) slab(g, { front: 'siding', back: 'sheath' }, P, rect(0, L, y0, q.corn), { w0: 0, w1: 0.3 });
      else {                                                             // the front: a smooth white face with a round arch through its foot, on stepped brackets; the gable's peak shows inside (PHOTO)
        const A = (rr) => roundArc(rr, H.spring, 24).map(([x, y]) => [x + m, y]);
        slab(ho, { front: 'trim', back: 'under', side: 'trim' }, P, [[L, H.foot], [L, q.corn], [0, q.corn], [0, H.foot], [m - H.r, H.foot], ...A(H.r).reverse(), [m + H.r, H.foot]], { w0: 0, w1: H.fwd - 0.02 });
        slab(ho, { front: 'trim', side: 'trim' }, P, archBand(A(H.r + 0.28), A(H.r + 0.16), 0, 0, 0, false), { w0: -0.05, w1: 0 });
        slab(ho, { front: 'under' }, P, A(H.r), { w0: H.fwd + 0.3, w1: H.fwd + 0.34, back: false, sides: false });
        for (const s of [-1, 1]) for (const [a, b, v0, v1, w] of [[H.r - 0.06, q.half + 0.08, H.foot - 0.35, H.foot, -0.12], [H.r + 0.1, q.half, H.foot - 0.75, H.foot - 0.35, 0.05], [H.r + 0.28, q.half - 0.15, H.foot - 1.1, H.foot - 0.75, 0.25]]) bx(ho, P, ...[m + s * a, m + s * b].sort((c, e) => c - e), v0, v1, w, H.fwd);
      }
      for (const [u0, u1] of [[0, 0.45], [L - 0.45, L]]) bx(tr, P, u0, u1, y0, q.corn - 0.4, -0.08, 0);
      const arc = (r) => roundArc(r, q.corn - 0.05, 20).map(([x, y]) => [x + m, y]);
      bx(tr, P, 0, L, q.dentil - 0.3, q.dentil, -0.12, 0); const n = Math.round(L / 0.5); for (let k = 0; k < n; k++) { const u = (k + 0.5) * L / n; bx(tr, P, u - 0.13, u + 0.13, q.dentil, q.dentil + 0.42, -0.3, 0); }
      for (const [w, y, yy] of [[0.45, q.corn - 1.0, q.corn - 0.65], [q.proj * 0.8, q.corn - 0.65, q.corn - 0.3], [q.proj, q.corn - 0.3, q.corn]]) { bx(tr, P, -w, m - a, y + 0.0, yy, -w, 0.1); bx(tr, P, m + a, L + w, y, yy, -w, 0.1); }
      slab(g, { front: 'siding' }, P, [[m - a, q.corn - 1.1], [m + a, q.corn - 1.1], ...arc(a)], { w0: -q.proj + 0.05, w1: 1.6 });
      slab(tr, { front: 'trim' }, P, archBand(arc(a + 0.12), arc(a - 0.3), 0, 0, 0, false), { w0: -q.proj, w1: 0.2 });
      slab(tr, { front: 'roofEdge' }, P, archBand(arc(a + 0.2), arc(a + 0.1), 0, 0, 0, false), { w0: -q.proj - 0.06, w1: 1.9 });
      bx(tr, P, m - a - 0.12, m - a + 0.3, q.corn - 1.0, q.corn, -q.proj, 0.1); bx(tr, P, m + a - 0.3, m + a + 0.12, q.corn - 1.0, q.corn, -q.proj, 0.1);
    });
  }
  // the belfry: eight sides, round-headed openings in four of them, a steep gablet over each opening (PHOTO)
  const oct = (c, f) => [[f, c], [c, f], [c, -f], [f, -c], [-f, -c], [-c, -f], [-c, f], [-f, c]];
  {
    const b = D.belfry, q = D.tower, g = G('r_tower'), tr = G('r_trim'), r = G('r_spire@spire'), rt = G('r_tower'), at = ([x, z], y) => V(x, y, ZC + z), ring = (pts, y) => pts.map((p) => at(p, y));
    const loft = (gg, key, A, B) => A.forEach((p, i) => { const j = (i + 1) % A.length, m = p.clone().add(A[j]).multiplyScalar(0.5), n = A[j].clone().sub(p).cross(B[i].clone().sub(p)); if (n.lengthSq() < 1e-9) return; n.normalize(); if (n.dot(V(m.x, 0, m.z - ZC)) < 0) n.negate(); const L = p.distanceTo(A[j]), H = B[i].distanceTo(p); if (B[i].distanceTo(B[j]) < 1e-4) gg.tri(key, [p, A[j], B[i]], [[0, 0], [L, 0], [L / 2, H]], n); else gg.quad(key, [p, A[j], B[j], B[i]], [[0, 0], [L, 0], [L, H], [0, H]], n); });
    const eo = q.half + q.proj - 0.14, zo = q.depth / 2 + q.proj - 0.14, zf = zo + D.hood.fwd, sq = [[b.f + 1, zf], [eo, zf], [eo, -zo], [b.f + 1, -zo], [-b.f - 1, -zo], [-eo, -zo], [-eo, zf], [-b.f - 1, zf]];
    loft(rt, 'roofTop', ring(sq, q.corn - 0.02), ring(oct(b.c + 0.05, b.f + 0.02), b.foot)); loft(rt, 'under', ring(sq, q.corn - 0.02), ring(sq, q.corn - 0.2));
    const pts = oct(b.c, b.f);
    pts.forEach((p, i) => {
      const n = pts[(i + 1) % 8], f = wallFrame(p[0], ZC + p[1], n[0], ZC + n[1]), P = f.P, L = f.L, m = L / 2, open = Math.abs(p[0]) === Math.abs(n[0]) || Math.abs(p[1]) === Math.abs(n[1]);
      const hole = archPoly(roundArc(b.half, b.open[1] - b.half, 14), b.half, b.open[0]).map(([a, y]) => [a + m, y]);
      slab(g, { front: 'siding', back: 'sheath', hole: 'trim' }, P, rect(0, L, b.foot - 0.6, b.eave), { holes: open ? [hole] : [], w0: 0, w1: 0.35 });
      for (const [a, c] of [[0, 0.22], [L - 0.22, L]]) bx(tr, P, a, c, b.foot - 0.2, b.eave - 0.6, -0.07, 0);
      bx(tr, P, 0, L, b.foot - 0.2, b.foot + 0.35, -0.12, 0);
      if (open) {
        slab(tr, { front: 'trim' }, P, archBand(roundArc(b.half + 0.25, b.open[1] - b.half, 14), roundArc(b.half, b.open[1] - b.half, 14), b.half + 0.25, b.half, b.open[0], true).map(([a, y]) => [a + m, y]), { w0: -0.09, w1: 0 });
        bx(tr, P, m - b.half - 0.35, m + b.half + 0.35, b.open[0] - 0.22, b.open[0], -0.2, 0);
        for (let y = b.open[0] + 0.3; y < b.open[1] - 0.2; y += 0.4) { const dy = y - (b.open[1] - b.half), hw = dy > 0 ? Math.sqrt(Math.max(0, b.half ** 2 - dy * dy)) : b.half; if (hw > 0.3) g.beam('louvre', P(m - hw, y, 0.18), P(m + hw, y, 0.18), 0.05, 0.36, { up: f.N.clone().multiplyScalar(0.7).add(V(0, 0.7, 0)) }); }
        slab(g, { front: 'under' }, P, hole, { w0: 0.4, w1: 0.45 });
        // the gablet, its little roof running back to the middle
        const tip = P(m, b.tip, -0.4), A = P(-0.12, b.eave, -0.4), C = P(L + 0.12, b.eave, -0.4), back = (v, k) => v.clone().addScaledVector(f.N, -k);
        slab(tr, { front: 'trim' }, P, [[0.1, b.eave - 0.1], [L - 0.1, b.eave - 0.1], [m, b.tip - 0.45]], { w0: -0.22, w1: -0.05 });
        for (const [e, s] of [[A, -1], [C, 1]]) {
          const nn = tip.clone().sub(e).cross(f.N).normalize(); if (nn.dot(f.T) * s < 0) nn.negate();
          rt.quad('roofTop', [e, tip, back(tip, 2.6), back(e, 0.9)], [[0, 0], [4, 0], [4, 2.6], [0, 0.9]], nn); rt.quad('sheath', [e, tip, back(tip, 2.6), back(e, 0.9)].map((v) => v.clone().addScaledVector(nn, -0.12)), [[0, 0], [4, 0], [4, 2.6], [0, 0.9]], nn.clone().negate());
          const dir = tip.clone().sub(e).normalize(); tr.beam('trim', e.clone().addScaledVector(nn, -0.14), tip.clone().addScaledVector(nn, -0.14).addScaledVector(dir, 0.1), 0.14, 0.3, { up: nn });
          for (let k = 1; k < 9; k++) { const c = e.clone().lerp(tip, k / 9.5).addScaledVector(nn, -0.36); tr.addBuffer('trim', new THREE.CylinderGeometry(0.17, 0.17, 0.1, 10), new THREE.Matrix4().makeBasis(f.T, f.N, f.T.clone().cross(f.N)).setPosition(c.addScaledVector(f.N, -0.1))); }   // a scalloped edge under it (PHOTO)
        }
      } else bx(tr, P, 0.5, L - 0.5, b.foot + 0.8, b.eave - 1.2, -0.05, 0);
    });
    for (const [o, y0, y1] of [[0.14, b.eave - 0.6, b.eave - 0.3], [0.34, b.eave - 0.3, b.eave]]) slab(tr, { front: 'trim' }, (x, z, y) => V(x, y, ZC + z), oct(b.c + o, b.f + o * 0.6), { w0: y0, w1: y1 });
    slab(rt, { front: 'roofEdge' }, (x, z, y) => V(x, y, ZC + z), oct(b.c + 0.2, b.f + 0.1), { w0: b.eave, w1: b.eave + 0.12 });
    loft(r, 'roofTop', ring(oct(b.c - 0.1, b.f - 0.2), b.eave + 0.1), ring(oct(0.06, 0.03), D.spire - 0.6));
    r.addBuffer('iron', new THREE.SphereGeometry(0.16, 12, 8), new THREE.Matrix4().makeTranslation(0, D.spire - 0.55, ZC)); r.addBuffer('iron', new THREE.CylinderGeometry(0.03, 0.05, 0.7, 8), new THREE.Matrix4().makeTranslation(0, D.spire - 0.3, ZC));
  }

  // ---------------- chimney, floor, ceiling, the entry under the tower
  {
    const [x0, x1, z0, z1] = D.chim, g = G('r_chimney'), top = D.chimTop;
    g.box('chim', [x0, D.ceiling + 0.4, z0], [x1, top - 0.6, z1]); g.box('chim', [x0 - 0.13, top - 0.9, z0 - 0.13], [x1 + 0.13, top - 0.3, z1 + 0.13]); g.box('chim', [x0, top - 0.3, z0], [x1, top, z1]); g.box('soot', [x0 + 0.4, top - 0.02, z0 + 0.4], [x1 - 0.4, top + 0.02, z1 - 0.4]);
    slab(G('m_floor'), { front: 'under', back: 'floor', side: 'floor' }, PLAN, rect(-HX + 0.05, HX - 0.05, -HZ + 0.05, HZ - 0.05), { w0: -0.3, w1: 0 });
    slab(G('r_ceiling'), { front: 'plaster', back: 'sheath' }, PLAN, rect(-IX, IX, -IZ, IZ), { w0: D.ceiling, w1: D.ceiling + 0.2 });
    // GUESS: boarded partitions under the tower, with a door each side into the room
    const h = D.tower.half, tr = G('m_trim'), still = [];
    for (const s of [-1, 1]) {
      const P = frameP(V(s * h, 0, ZT), V(0, 0, 1), Y, V(s, 0, 0)), L = IZ - ZT, u = 5.1, four = (g, w, H) => panelLeaf(g, w, H, { panels: [[0.12, 0.46, 0.07, 0.4], [0.54, 0.88, 0.07, 0.4], [0.12, 0.46, 0.48, 0.94], [0.54, 0.88, 0.48, 0.94]] });
      slab(G('m_entry'), { front: 'plaster', hole: 'trim' }, P, rect(0, L, 0, D.ceiling), { holes: [rect(u - 1.5, u + 1.5, 0, 7.4)], w0: -TW / 2, w1: TW / 2 });
      innerCase(tr, P, u, 1.5, 0, 7.4, TW / 2);
      const wl = { P: (a, v, w) => P(a, v, w), T: V(0, 0, 1), N: V(-s, 0, 0) }, d = singleLeaf(root, M, wl, u + 1.46, 0.04, { W: 2.92, H: 7.3, s: -1, w: TW / 2 - 0.08, id: 'inner', draw: four });
      d.pivot.rotation.y = d.sign * 2.88; still.push(d.wrap);
    }
    slab(G('m_entry'), { front: 'plaster' }, frameP(V(0, 0, ZT), V(1, 0, 0), Y, V(0, 0, 1)), rect(-h - TW / 2, h + TW / 2, 0, D.ceiling), { w0: -TW / 2, w1: TW / 2 });
    slab(G('m_entry'), { front: 'plaster', back: 'sheath' }, PLAN, rect(-h + TW / 2, h - TW / 2, ZT + TW / 2, IZ), { w0: 12.6, w1: 12.8 });
    const sk = (a, b, c, d) => tr.box('trim', [a, 0, c], [b, 0.6, d]);
    sk(-IX, -IX + 0.07, -IZ, IZ); sk(IX - 0.07, IX, -IZ, IZ); sk(-IX, D.fold.x - D.fold.half - 0.45, -IZ, -IZ + 0.07); sk(D.fold.x + D.fold.half + 0.45, IX, -IZ, -IZ + 0.07); sk(-IX, -h - 0.2, IZ - 0.07, IZ); sk(h + 0.2, IX, IZ - 0.07, IZ);
  }

  // ---------------- furniture: carpet and padded pews are recorded, their pattern and every place are GUESS
  {
    const h = D.tower.half + TW / 2, c = G('mf_carpet'), slabC = (x0, x1, z0, z1) => slab(c, { front: 'carpet', back: 'carpet' }, PLAN, rect(x0, x1, z0, z1), { w0: 0.005, w1: 0.05 });
    slabC(-IX + 0.07, IX - 0.07, -IZ + 0.07, ZT - TW / 2); slabC(-IX + 0.07, -h, ZT - TW / 2, IZ - 0.07); slabC(h, IX - 0.07, ZT - TW / 2, IZ - 0.07); slabC(-h + TW, h - TW, ZT + TW / 2, IZ - 0.1);
    const END = [[-0.62, 0], [0.62, 0], [0.62, 1.45], [0.5, 1.75], [0.1, 1.72], [-0.36, 1.95], [-0.62, 3.05], [-0.8, 3.05], [-0.72, 1.4]];
    const pew = (g, x0, x1, z, d) => {                                     // facing d (-1: the back of the church, +1: its front)
      const zz = (a, b) => [Math.min(z + d * a, z + d * b), Math.max(z + d * a, z + d * b)], box = (k, y0, y1, a, b, i = 0.12) => { const [p, q] = zz(a, b); g.box(k, [x0 + i, y0, p], [x1 - i, y1, q]); };
      for (const x of [x0, x1 - 0.12]) slab(g, { front: 'bench' }, frameP(V(x, 0, z), V(0, 0, d), Y, V(1, 0, 0)), END, { w0: 0, w1: 0.12 });
      box('bench', 1.22, 1.32, -0.62, 0.6); box('cushion', 1.32, 1.55, -0.5, 0.58); box('bench', 2.93, 3.03, -0.86, -0.66);
      g.beam('bench', V((x0 + x1) / 2, 1.4, z - d * 0.68), V((x0 + x1) / 2, 2.95, z - d * 0.79), x1 - x0 - 0.24, 0.07, { up: V(0, 0, 1) }); g.beam('cushion', V((x0 + x1) / 2, 1.6, z - d * 0.6), V((x0 + x1) / 2, 2.75, z - d * 0.69), x1 - x0 - 0.3, 0.09, { up: V(0, 0, 1) });
    };
    const stage = (tag, zb, d, zs) => {                                    // the platform against the wall at zb, the pews at zs; d: the way the preacher faces
      const p = G('mf_pulpit@' + tag), Z = (a) => zb + d * a, bb = (k, x0, x1, y0, y1, a, b, o) => p.box(k, [x0, y0, Math.min(Z(a), Z(b))], [x1, y1, Math.max(Z(a), Z(b))], o), top = { keys: { '+b': 'carpet' } };
      bb('trim', -7, 7, 0, 1, 0, 6, top); bb('trim', -2.2, 2.2, 0, 0.5, 6, 7, top);
      bb('bench', -1.3, 1.3, 1, 4.5, 4.3, 5.1); bb('bench', -1.6, 1.6, 4.5, 4.65, 4.05, 5.3); bb('bench', -1.5, 1.5, 1, 1.4, 4.2, 5.2); for (const x of [-0.65, 0.65]) bb('cushion', x - 0.45, x + 0.45, 1.8, 4.1, 5.1, 5.14);
      p.beam('fuIvory', V(0, 4.75, Z(4.25)), V(0, 4.95, Z(4.95)), 1.1, 0.16);
      table.work(place(p, 0, 0, Z(8.6), d < 0 ? 'n' : 's'), { L: 4, Wd: 2, cloth: true });
      for (const x of [-3.4, 0, 3.4]) chair.windsor(place(p, x, 1, Z(1.5), d < 0 ? 'n' : 's'), { key: 'fuOak' });
      const g = G('mf_pews@' + tag); for (const z of zs) { pew(g, -4.6, 4.6, z, -d); pew(g, -16.9, -7.6, z, -d); pew(g, 7.6, 16.9, z, -d); }
      const lid = G('mf_baptistery@map+' + tag), y = 1.06;               // a baptistery is recorded; that it lay under the platform is a GUESS
      for (const [x0, x1, a, b] of [[-6.6, -2.6, 0.5, 0.62], [-6.6, -2.6, 5.2, 5.32], [-6.6, -6.48, 0.5, 5.32], [-2.72, -2.6, 0.5, 5.32], [-4.66, -4.54, 0.5, 5.32]]) lid.box('fuBrass', [x0, 1, Math.min(Z(a), Z(b))], [x1, y, Math.max(Z(a), Z(b))]);
    };
    const row = (a, n) => Array.from({ length: n }, (_, i) => a + i * 2.9);
    stage('far', -IZ, 1, row(-15.2, 11)); stage('near', ZT - TW / 2, -1, row(-23.0, 10));
    const cor = G('mf_corner@far'); for (const z of [19.6, 22.6]) pew(cor, 6.6, 16.9, z, -1);
    stove(G('mf_stove'), -13.4, 0.04, 20.8, D.ceiling);
  }

  // ---------------- the rooms added behind, of wood (MAP)
  {
    const w = D.wing, q = D.small, fy = 0, tag = '@map', y0 = -2, P0 = { n: wallFrame(w.x0, w.z, w.x0, -HZ), e: wallFrame(w.x1, w.z, w.x0, w.z), s: wallFrame(w.x1, -HZ, w.x1, w.z) }, Lz = -HZ - w.z, mx = (w.x0 + w.x1) / 2, hw = (w.x1 - w.x0) / 2;
    const win = { half: w.half, v0: w.v0, v1: w.v1, cols: 3, rows: 2, casing: 0.4, cap: 0.14 }, sw = (f, us, holes, outline) => {
      slab(G('m_rear' + tag), { front: 'rearWall', back: 'sheath', side: 'rearWall', hole: 'trim' }, f.P, outline || rect(0, f.L, y0, w.eave - 0.2), { holes: [...us.map((u) => rect(u - w.half, u + w.half, w.v0, w.v1)), ...holes], w0: 0, w1: 0.07 });
      slab(G('m_rear' + tag + ' (print)'), { front: 'rearWall' }, f.P, outline || rect(0, f.L, y0, w.eave - 0.2), { holes: [...us.map((u) => rect(u - w.half, u + w.half, w.v0, w.v1)), ...holes], w0: 0.07, w1: 0.5 });   // in the print the wall is solid (T-45)
      slab(G('m_rearin' + tag), { front: 'plaster' }, f.P, rect(0.4, f.L - 0.1, 0, 12), { holes: [...us.map((u) => rect(u - w.half, u + w.half, w.v0, w.v1)), ...holes], w0: 0.44, w1: 0.5, front: false });
      for (const u of us) window2((n) => G('m_rear' + n + tag), f.P, u, 0.5, win);
    };
    const zs = w.wins.map((z) => z - w.z); sw(P0.n, zs, []); sw(P0.s, zs.map((u) => Lz - u), []);
    const rd = D.rear, uR = w.x1 - rd.x, rise = w.ridge - w.eave;
    sw(P0.e, [uR + 13, uR + 20.5].filter((u) => u < P0.e.L - 2.4), [rect(uR - rd.half, uR + rd.half, 0, rd.head)], [[0, y0], [P0.e.L, y0], [P0.e.L, w.eave - 0.2], [hw, w.ridge - 0.5], [0, w.eave - 0.2]]);
    innerCase(G('m_reartrim' + tag), (u, v, ww) => P0.e.P(u, v, ww + 0.25), uR, rd.half, 0, rd.head, 0.25);
    for (const f of [P0.n, P0.e, P0.s]) for (const [a, b] of [[-0.05, 0.45], [f.L - 0.45, f.L + 0.05]]) bx(G('m_reartrim' + tag), f.P, a, b, y0, w.eave - 0.2, -0.07, 0);
    const g = G('r_rear' + tag), o = 1.0, ye = w.eave - rise / hw * o + 0.1, th = 0.22;
    for (const s of [-1, 1]) {
      const n = V(s * rise, hw, 0).normalize(), e = [V(mx + s * (hw + o), ye, w.z - o), V(mx + s * (hw + o), ye, -HZ), V(mx, w.ridge, -HZ), V(mx, w.ridge, w.z - o)], sl = Math.hypot(hw + o, w.ridge - ye), uv = [[0, 0], [Lz + o, 0], [Lz + o, sl], [0, sl]];
      g.quad('roofTop', e, uv, n); g.quad('sheath', e.map((p) => p.clone().addScaledVector(n, -th)), uv, n.clone().negate());
      g.beam('trim', e[0].clone().addScaledVector(n, -0.35), e[3].clone().addScaledVector(n, -0.35), 0.16, 0.6, { up: n }); g.box('trim', [Math.min(mx + s * (hw + o - 0.16), mx + s * (hw + o)), ye - 0.55, w.z - o], [Math.max(mx + s * (hw + o - 0.16), mx + s * (hw + o)), ye - 0.04, -HZ]);
      g.box('trim', [Math.min(mx + s * hw, mx + s * (hw + o)), ye - 0.55, w.z - o + 0.1], [Math.max(mx + s * hw, mx + s * (hw + o)), ye - 0.43, -HZ]);
    }
    slab(G('m_rearfloor' + tag), { front: 'under', back: 'floor' }, PLAN, rect(w.x0 + 0.1, w.x1 - 0.1, w.z + 0.1, -HZ), { w0: -0.3, w1: 0 }); slab(G('r_rearceil' + tag), { front: 'plaster', back: 'sheath' }, PLAN, rect(w.x0 + 0.1, w.x1 - 0.1, w.z + 0.1, -HZ), { w0: 12, w1: 12.15 });
    plainHouse(G('y_small' + tag), [q.x0, q.x1, q.z, w.z - 0.02], { y: 0, ground: -1.4, eave: q.eave, rise: 4.6, axis: 'z', wins: 2, ends: 1, over: 0.7, keys: { wall: 'rearWall', roof: 'roofTop' } });
    const bg = G('mf_rear' + tag);                                         // benches, GUESS
    for (const z of [-32.5, -36.2, -39.9]) for (const [x0, x1] of [[-14.8, -7.6], [2.4, 13.6]]) { bg.box('bench', [x0, 1.4, z - 0.55], [x1, 1.5, z + 0.55]); for (const x of [x0 + 0.5, x1 - 0.5]) bg.box('bench', [x - 0.06, 0, z - 0.5], [x + 0.06, 1.4, z + 0.5]); bg.beam('bench', V((x0 + x1) / 2, 1.7, z - 0.6), V((x0 + x1) / 2, 2.8, z - 0.76), x1 - x0, 0.08, { up: V(0, 0, 1) }); for (const x of [x0 + 0.5, (x0 + x1) / 2, x1 - 0.5]) bg.beam('bench', V(x, 1.4, z - 0.47), V(x, 2.75, z - 0.68), 0.14, 0.14, { up: V(0, 0, 1) }); }
  }

  // ---------------- round about: the parsonage ten feet to the south and the two streets (MAP); the parsonage's look is a GUESS
  {
    const p = D.parsonage, g = G('y_parsonage@map');
    plainHouse(g, [p.x0, p.x1, p.z0, p.z1], { y: 0, ground: -1.8, eave: 18, rise: 6, axis: 'z', wins: 3, ends: 2, stories: 2, win: [2.6, 6.8] });
    plainHouse(g, [p.x0, p.x1, p.back, p.z0 - 0.02], { y: 0, ground: -1.6, eave: 9, rise: 4, axis: 'z', wins: 1, ends: 2, over: 0.6 });
    const [a, b, z] = p.porch; g.box('floor', [a, -0.5, p.z1], [b, -0.15, z]); g.box('yardRoof', [a - 0.4, 8.6, p.z1], [b + 0.4, 8.85, z + 0.4]); for (const x of [a + 0.3, b - 0.3]) g.box('trim', [x - 0.2, -1.9, z - 0.5], [x + 0.2, 8.6, z - 0.1]);
    g.box('trim', [42.3, -0.1, p.z1], [45.3, 7.2, p.z1 + 0.1]); g.box('door', [42.6, -0.1, p.z1 + 0.1], [45, 6.8, p.z1 + 0.14]);
    const d = G('y_streets'), strip = (x0, x1, z0, z1) => {          // cut where the ground bends, so that they lie on it
      const cuts = (a, b, at) => [a, ...at.filter((q) => q > a && q < b), b], xs = cuts(x0, x1, [-200, -117, -42, 0, 200]), zs = cuts(z0, z1, [-200, -28, 27, 60, 135, 300]);
      for (let i = 1; i < xs.length; i++) for (let j = 1; j < zs.length; j++) { const q = [[xs[i - 1], zs[j - 1]], [xs[i - 1], zs[j]], [xs[i], zs[j]], [xs[i], zs[j - 1]]]; d.quad('dirt', q.map(([x, zz]) => V(x, groundAt(x, zz) + 0.06, zz)), q, Y); }
    };
    strip(-560, 560, 48.3 + 12, 48.3 + 87); strip(-30 - 87, -30 - 12, -560, 48.3 + 12); strip(-30 - 87, -30 - 12, 48.3 + 87, 560);
  }

  // ---------------- meshes, ground, switches
  const parts = meshes(geos, M, root);
  for (const [n, o] of Object.entries(parts)) if (n[0] === 'y' && !n.startsWith('y_small')) o.userData.noPrint = true;
  parts.y_streets.castShadow = false;
  root.add(landWithHoles(M, groundAt, [[-HX + 0.4, HX - 0.4, -HZ + 0.4, HZ - 0.4]]));
  const want = Object.fromEntries(Object.keys(parts).map((n) => [n, (n.split('@')[1] || '').split('+').filter(Boolean)]));
  let cutOn = false;
  const apply = () => {
    const on = new Set([st.steeple, st.time, st.pulpit]);
    for (const [n, o] of Object.entries(parts)) o.visible = (n[0] !== 'r' || !cutOn) && (n[1] !== 'f' || st.furniture === 'on') && want[n].every((x) => on.has(x));
  };

  // ---------------- walking
  const rm = (id, x0, x1, z0, z1) => ({ id, r: [x0, x1, z0, z1], y: 0 }), h = D.tower.half, w = D.wing;
  const rooms = [rm('entry', -h + TW / 2, h - TW / 2, ZT + TW / 2, IZ), rm('room', -IX, IX, -IZ, ZT - TW / 2), rm('north', -IX, -h - TW / 2, ZT - 2, IZ), rm('south', h + TW / 2, IX, ZT - 2, IZ), rm('rear', w.x0 + 0.5, w.x1 - 0.5, w.z + 0.5, -HZ)];
  const zd = ZT + 5.1, links = [['entry', 'north', -h, zd, 'x'], ['entry', 'south', h, zd, 'x'], ['room', 'north', -6.3, ZT - 1.4, 'z', 1.2], ['room', 'south', 6.3, ZT - 1.4, 'z', 1.2], ['room', 'rear', D.fold.x, -HZ + t / 2, 'z', 3.2]];
  const fixed = [[-14.6, -12.2, 19.6, 22, 0]], blocks = [...fixed];
  const pewB = (z0, z1) => [[-4.6, 4.6], [-16.9, -7.6], [7.6, 16.9]].map(([a, b]) => [a, b, z0, z1, 0]);
  const SEATS = { far: [...pewB(-16, 14.8), [6.6, 16.9, 18.7, 23.3, 0], [-1.6, 1.6, -22.3, -21, 0], [-2, 2, -18.6, -17.2, 0]], near: [...pewB(-23.8, 4.1), [-1.6, 1.6, 11, 12.5, 0], [-2, 2, 7, 8.7, 0]] };
  const ZN = ZT - TW / 2, RAISED = { far: [[-7, 7, -IZ, -IZ + 6, 1, 'room'], [-2.2, 2.2, -IZ + 6, -IZ + 7, 0.5, 'room']], near: [[-7, 7, ZN - 6, ZN, 1, 'room'], [-2.2, 2.2, ZN - 7, ZN - 6, 0.5, 'room']] };
  const walk = walker({ eye: CONFIG.eye, rooms, links, blocks, raised: () => (st.furniture === 'on' ? RAISED[st.pulpit] : []) });
  walk.ok.room = (id) => id !== 'rear' || st.time === 'map';
  walk.ok.link = (a, b) => b !== 'rear' || st.pulpit === 'near';          // the folding doors are shut while the pulpit stands before them
  const refresh = () => { blocks.length = 0; blocks.push(...fixed, ...(st.furniture === 'on' ? SEATS[st.pulpit] : [])); };
  const setFinish = (n, v) => { st[n] = v; refresh(); apply(); };
  refresh(); apply();
  return { root, parts, materials: M, setFinish, onCut: (on) => { cutOn = on; apply(); }, doors, canStand: walk.canStand, via: walk.via,
    floors: [parts.m_floor, parts['m_rearfloor@map'], parts['mf_pulpit@far'], parts['mf_pulpit@near']].filter(Boolean), state: st, noGroundPlane: true, groundAt };
}
