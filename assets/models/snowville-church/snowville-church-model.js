// Snowville Christian Church (Pulaski County, Virginia; built 1864): the 3D model, built in code.
//
// Units are FEET. Axes: x to the right across the front as one faces it (southwest), y up, z out of the front (northwest); the origin is the
// middle of the front wall's outer face, y = 0 the floor. One enters beside the pulpit and faces the people.
// NR: the National Register nomination, 1986. FIT: worked out from five outside photographs of 1986 to 2026 (planning/3d-models/snowville/
// measure_photos.py). IN: from four inside photographs (measure_inside.py). PHOTO: read off a photograph. GUESS: no source.
// See planning/3d-models/snowville/MODEL-SPEC.md. Part names: "@now" today, "@old" 1864; r_ roof (goes with "Roof off"), f_ furniture, y_ yard.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, frameP, PLAN, std, meshes, sashWindow, clamp } from '../kit.js';
import { wallFrame, singleLeaf, panelLeaf, innerCase, walker, turned, plainHouse, stove } from '../storeys.js';
import { gableRoof, signTexture } from '../frame-church.js';
import { addFurnitureTextures, furnitureMaterials, place, sofa } from '../furniture.js';
import { LEVELS } from './snowville-levels.js';

export const D = {
  HW: 20, L: 60, t: 0.6,                                                    // NR: forty by sixty feet; t GUESS
  foot: -0.53, frieze: 15.15, soffit: 16.95, ceiling: 16.75,                // FIT; ceiling IN
  roof: { eave: 21.59, yEave: 17.68, yRidge: 30.56, verge: 1.2 },           // FIT: 31 degrees
  pil: 1.51,                                                                // FIT
  board: 0.406,                                                             // FIT: 4.9 in. to the weather, at nine places in two photographs
  door: { x: 7.25, half: 1.91, head: 6.95, side: 2.77, cap: 3.16, y0: 7.41, y1: 8.19 },      // FIT
  win: { x: 7.25, half: 1.38, v0: 9.07, v1: 14.83, shut: [2.0, 3.57, 8.78, 15.02] },         // FIT
  side: { zs: [14.06, 30.27, 47.25], half: 1.49, v0: 2.84, m0: 8.79, m1: 11.76, v1: 15.09, shut: [1.86, 3.23, 2.73, 9.08, 15.28] },   // FIT
  tower: { z: -5.03, top: 4.69, bot: 5.47, by: 31.41, a: 4.14, y0: 32.18, y1: 39.18, eave: 5.25, ye: 40.28, yd: 44.82 },               // FIT
  chimney: { x: 12.6, z: -9.6, half: 1.0, top: 27.6 },                      // FIT, where two photographs meet
  pw: { z: -10.21, t: 0.5 },                                                // IN: the pulpit wall's face to the room
  inner: { x: 9.29, half: 1.6, head: 6.97, side: 0.49 },                    // IN
  upper: { x: 17.45, half: 1.38, sill: 9.18, head: 15.85, side: 0.41 },     // IN
  gal: { x: 11.0, z: -50.1, bot: 7.45, top: 10.29, out: 0.73, y0: 7.95, rise: 1.6, deep: 8.4 },   // IN; the floor's slope NR, its amount GUESS
  col: { x: 11.21, zs: [-23.48, -36.95, -50.09], mid: 0.29, ped: 2.61, top: 7.45, r: 0.32 },      // IN
  plat: { half: 7.0, z: -21.4, y: 0.6 }, dais: { half: 4.5, z: -17.0, y: 1.92 },                  // IN
  pew: { z: -30.8, pitch: 3.08, n: 7, back: 2.5, x0: -7.35, x1: 8.2, side: 10.5 },                // IN
  stair: { x0: 11.2, x1: 15.9, run: 0.78, z: -4.1, n: 13 },                 // IN (its start, slope and head); the steps GUESS
};
const { HW, L, t } = D, IX = HW - t, IZ = -L + t, PZ = D.pw.z, HZ = D.pw.z + D.pw.t, UZ = -t, S2 = [1, -1];
const G0 = D.gal, ST = D.stair, RISE = D.upper.sill / ST.n;
const between = (pts, q) => { if (q <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (q <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return a[1] + (b[1] - a[1]) * (q - a[0]) / (b[0] - a[0]); } return pts[pts.length - 1][1]; };
const lidar = (x, z) => {
  const i = clamp((x + 200) / 20, 0, 19.999), j = clamp((z + 180) / 20, 0, 16.999), a = Math.floor(i), b = Math.floor(j), u = i - a, v = j - b;
  return (LEVELS[b][a] * (1 - u) + LEVELS[b][a + 1] * u) * (1 - v) + (LEVELS[b + 1][a] * (1 - u) + LEVELS[b + 1][a + 1] * u) * v;
};
// Near the church: FIT along the southwest side, the lidar along the northeast; in front the bank with its two low walls (PHOTO; places +/- 3 ft)
const WALL = { z1: 30, z2: 34.2, x: 25 }, WALK = -15.6;
const UPPER = { z: 9, y: -2.3, n: 7, r: 0.6 }, LOWER = { z: 21.5, y: -7.55, n: 13, r: 0.62 };      // the two flights: 7 and 13 risers counted in the picture of 2010
const LEFT = [[-90, 3.3], [-60, 2.7], [-30, 2.1], [-12, 1.1], [-5, -0.4], [0, -0.95]], RIGHT = [[-90, 3.4], [-64, 1.8], [-55, 1.3], [-33, -0.2], [-15, -1.2], [0, -1.55]];
const BANK = [[0, 0], [8, -0.35], [9, -1.05], [16, -5.25], [21.5, -6.1], [WALL.z1 - 0.12, -8.35], [WALL.z1 + 0.12, -11.85], [WALL.z2 - 0.12, -11.95], [WALL.z2 + 0.12, WALK + 1.25], [300, WALK + 1.25]];
const inFlight = (f, x, z) => Math.abs(x) < 4.02 && z > f.z + 0.02 && z < f.z + f.n - 0.02;
const nearAt = (x, z) => { const k = clamp((x + 20) / 40, 0, 1), side = between(LEFT, z) * (1 - k) + between(RIGHT, z) * k; for (const f of [UPPER, LOWER]) if (inFlight(f, x, z)) return f.y - (z - f.z + 1) * f.r - 0.5; return z <= 0 ? side : Math.max(WALK, side + between(BANK, z)); };
const smooth = (v) => { const k = clamp(v, 0, 1); return k * k * (3 - 2 * k); };
export const groundAt = (x, z) => {
  const w = Math.max(smooth((Math.abs(x) - 25) / 20), smooth((-z - 66) / 16), smooth((z - 42) / 14));
  const far = () => lidar(x, z) - 1.4 * smooth((z - 10) / 30) * smooth((150 - Math.abs(x)) / 60);           // the pictures put the road 1 to 4 ft lower than the lidar does
  return w >= 1 ? far() : w <= 0 ? nearAt(x, z) : nearAt(x, z) * (1 - w) + far() * w;
};

export const CONFIG = {
  title: 'Snowville Christian Church',
  file: 'snowville-church',
  stl: { scale: 100, header: 'Snowville Christian Church, Pulaski County VA, 1:100, millimetres' },
  eye: 5.25, ground: -1.2, center: [0, 0, -30],
  fov: { out: 40, in: 68 }, exposure: { out: 1.0, in: 1.15 },
  fog: [300, 1200],
  sun: { pos: [70, 92, 74], target: [0, 8, -26], box: 66, far: 340, mapSize: 2048, intensity: 2.6 },
  orbit: { min: 24, max: 200, polar: 1.62, low: -12, box: [[-60, -12, -100], [60, 46, 60]], safe: 62, safeY: 12 },
  inLights: [[0, 13.5, -23, 0xfff1da, 54], [0, 12, -39, 0xfff1da, 60], [0, 13.5, -54, 0xfff1da, 34], [-15, 6.2, -30, 0xfff1da, 24], [15, 6.2, -30, 0xfff1da, 24], [0, 12, -5, 0xfff1da, 30], [-15, 13.5, -30, 0xfff1da, 20], [15, 13.5, -30, 0xfff1da, 20]],
  horizon: { hills: 1.6 },
  trees: { n: 16, rMin: 150, rMax: 260, seed: 41, at: [[-38, 44, 'broad', 1.05], [70, 22, 'broad', 1.1], [52, -58, 'broad', 1.0], [54, -80, 'broad', 1.15], [30, -112, 'broad', 1.05], [-5, -122, 'broad', 1.1], [-34, -128, 'broad', 1.0], [78, -96, 'broad', 1.0], [-92, 100, 'broad', 1.1], [-130, 92, 'broad', 1.0], [20, 104, 'broad', 1.1], [62, 98, 'broad', 1.0], [110, 100, 'broad', 1.15], [-30, 108, 'broad', 0.95]] },   // PHOTO and the aerial, roughly
  layers: { plaster: 1, stoneWalk: 1, road: 1 },
  cut: ['r_roof', 'r_cornice', 'r_ceiling@now', 'r_ceiling@old', 'r_chimney', 'r_tower', 'r_spike@now', 'r_frame', 'r_lamps@now'],
  views: {
    outside: { mode: 'out', pos: [54, 1, 68], target: [2, 15, -12] },
    front: { mode: 'out', pos: [0, -4, 74], target: [0, 13.5, 0] },
    belfry: { mode: 'out', pos: [27, 24, 36], target: [0, 35, -5] },
    side: { mode: 'out', pos: [74, 9, -20], target: [8, 12, -30] },
    rear: { mode: 'out', pos: [-88, 15, -122], target: [-18, 10, -52] },
    inside: { mode: 'in', pos: [-9.1, 0, -12.6], yaw: -7, pitch: -1 },
    pulpit: { mode: 'in', pos: [0, 1.92, -13.0], yaw: 0, pitch: -3 },
    pews: { mode: 'in', pos: [-8.9, 0, -48], yaw: 192, pitch: 1 },
    gallery: { mode: 'in', pos: [5.5, 9.1, -56.8], yaw: 171, pitch: -13 },
    hall: { mode: 'in', pos: [-4.6, 0, -7.4], yaw: 112, pitch: 9 },
    plan: { mode: 'out', pos: [0, 98, -29.4], target: [0, 0, -30], cut: true },
  },
  reveal: { time: 'outside', furniture: 'inside', frame: 'out:46,42,34:0,18,-28' },
  hint: {},
};

function canvasTexture(w, h, draw, rep = null) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 8;
  if (rep) { T.wrapS = T.wrapT = THREE.RepeatWrapping; T.repeat.set(1 / rep[0], 1 / rep[1]); }
  return T;
}
const flushBoards = () => canvasTexture(64, 256, (x, w, h) => { x.fillStyle = '#f7f6f1'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(70,70,64,.42)'; x.fillRect(0, i * 64, w, 2); } }, [4, 3]);
const clapboards = () => canvasTexture(512, 512, (x, w, h) => {                                     // five boards in 2 ft, with a sharper shadow under each than the shared texture has (PHOTO 2026)
  for (let i = 0; i < 5; i++) {
    const y = i * h / 5, b = h / 5, g = x.createLinearGradient(0, y, 0, y + b);
    g.addColorStop(0, '#e6e5df'); g.addColorStop(0.2, '#f6f5f0'); g.addColorStop(1, '#fbfaf6'); x.fillStyle = g; x.fillRect(0, y, w, b + 1);
    x.fillStyle = 'rgba(58,58,54,.72)'; x.fillRect(0, y + b - 11, w, 11);
    x.fillStyle = 'rgba(80,80,74,.35)'; x.fillRect((i * 197 + 60) % w, y, 2, b);
  }
}, [4, 2]);
const uprights = () => canvasTexture(256, 64, (x, w, h) => { x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(80,78,70,.5)'; x.fillRect(i * 64, 0, 2, h); } }, [2.6, 2]);
const tiles = () => canvasTexture(256, 256, (x, w) => { x.fillStyle = '#f0eee6'; x.fillRect(0, 0, w, w); x.fillStyle = 'rgba(120,116,104,.5)'; for (let i = 0; i < 2; i++) { x.fillRect(i * 128, 0, 2, w); x.fillRect(0, i * 128, w, 2); } let s = 9; for (let i = 0; i < 700; i++) { s = (s * 16807) % 2147483647; const a = s % 256; s = (s * 16807) % 2147483647; x.fillStyle = 'rgba(130,126,112,.28)'; x.fillRect(a, s % 256, 2, 2); } }, [2, 2]);
const slatted = () => canvasTexture(64, 128, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(0, i * 16, 0, i * 16 + 16); g.addColorStop(0, '#8a8a8a'); g.addColorStop(0.3, '#ffffff'); g.addColorStop(0.8, '#c4c4c4'); g.addColorStop(1, '#3a3a3a'); x.fillStyle = g; x.fillRect(0, i * 16, w, 16); } }, [1, 1.1]);

function makeMaterials(T) {
  return {
    ...furnitureMaterials(T),
    siding: std({ map: clapboards(), color: 0xf8f7f2, roughness: 0.75 }), sheath: std({ map: T.boards, color: 0xb9a68c, roughness: 0.95 }),
    flush: std({ map: flushBoards(), color: 0xf6f5ef, roughness: 0.7 }), trim: std({ color: 0xf3f2ec, roughness: 0.6 }),
    plaster: std({ map: T.plasterWarm || T.plaster, color: 0xf6ecc6, roughness: 0.92 }), ceilOld: std({ map: T.plaster, color: 0xf6f3ea, roughness: 0.92 }), ceilNow: std({ map: tiles(), roughness: 0.9 }),
    boardW: std({ map: uprights(), color: 0xf3f2ec, roughness: 0.65 }),
    green: std({ map: slatted(), color: 0x2c5b47, roughness: 0.65 }), greenP: std({ color: 0x2c5b47, roughness: 0.6 }), dark: std({ color: 0x14160f, roughness: 1 }),
    roofTop: std({ map: T.seams, color: 0x85843f, roughness: 0.95, metalness: 0 }), roofEdge: std({ color: 0x35503f, roughness: 0.6, metalness: 0.2 }), wingTop: std({ map: T.seams, color: 0x2f5a42, roughness: 0.95, metalness: 0 }),
    bell: std({ color: 0x7f8c58, roughness: 0.65, metalness: 0.1, flatShading: true }), tinW: std({ color: 0xe9e8e1, roughness: 0.55, metalness: 0.15 }),
    floor: std({ map: T.floorPine, color: 0xc98a5a, roughness: 0.42 }), galFloor: std({ map: T.floorPine, color: 0x8d6248, roughness: 0.7 }), under: std({ map: T.boards, color: 0x8a7a66, roughness: 1 }),
    walnut: std({ map: T.fuGrain, color: 0x6b3a26, roughness: 0.4 }), rail: std({ map: T.fuGrain, color: 0x5a3627, roughness: 0.45 }), timber: std({ map: T.fuGrain, color: 0xb08a5e, roughness: 0.9 }),
    pewW: std({ color: 0xeceae3, roughness: 0.55 }), carpet: std({ color: 0x571a26, roughness: 1 }), leather: std({ color: 0x1d2421, roughness: 0.5 }),
    gilt: std({ color: 0xb98a43, roughness: 0.32, metalness: 0.8 }), lampG: std({ color: 0xfff6e2, emissive: 0xffe2a8, emissiveIntensity: 0.7, roughness: 0.3 }),
    iron: std({ color: 0x26241f, roughness: 0.55, metalness: 0.5 }), bronze: std({ color: 0x5b3a28, roughness: 0.4, metalness: 0.6 }), brick: std({ map: T.brickRed, color: 0xf0d8cc, roughness: 0.95 }), blocks: std({ map: T.rubble, color: 0x6f6054, roughness: 0.95 }),
    stone: std({ map: T.rubble, color: 0xbdb5a4, roughness: 0.95 }), step: std({ color: 0x77736a, roughness: 1 }), concrete: std({ color: 0x74706a, roughness: 1 }), stoneWalk: std({ map: T.stone, color: 0xb5b0a4, roughness: 0.95 }),
    road: std({ color: 0x77766f, roughness: 1 }), gravel: std({ color: 0xa8a49a, roughness: 1 }), knob: std({ color: 0x3a3026, roughness: 0.35, metalness: 0.6 }), piano: std({ color: 0x3c2219, roughness: 0.22 }), keys: std({ color: 0xf2efe6, roughness: 0.3 }),
    bush: std({ map: T.grass, color: 0x5f7a4a, roughness: 1 }),
    sign: std({ map: signTexture(['Snowville', 'Christian Church', 'The Jerusalem', 'Of the Southwest'], { w: 512, h: 512, font: 'bold 54px Georgia, serif', border: '#2a2a2a' }), roughness: 0.7 }),
    glass: std({ color: 0xbdd0d6, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    grass: std({ map: T.grass, roughness: 1 }),
  };
}

export function build(T) {
  addFurnitureTextures(T);
  const M = makeMaterials(T), root = new THREE.Group(); root.name = 'Snowville Christian Church';
  const geos = {}, G = (n) => geos[n] || (geos[n] = new Geo()), st = { time: 'now', furniture: 'on', frame: 'off' }, doors = [];
  const bar = (g, P, u0, u1, v0, v1, w0, w1, k = 'trim') => slab(g, { front: k }, P, rect(Math.min(u0, u1), Math.max(u0, u1), v0, v1), { w0, w1 });
  const box = (g, k, x0, x1, y0, y1, z0, z1) => g.box(k, [Math.min(x0, x1), y0, Math.min(z0, z1)], [Math.max(x0, x1), y1, Math.max(z0, z1)]);
  const lap = (q) => [q[0], q[1] * 0.4 / D.board];                                                       // the shared clapboards are 0.4 ft; these are 0.406

  // ================ walls: clapboards outside, plaster within
  const F = wallFrame(-HW, 0, HW, 0), R = wallFrame(HW, 0, HW, -L), B = wallFrame(HW, -L, -HW, -L), Lf = wallFrame(-HW, -L, -HW, 0);
  const dr = D.door, wn = D.win, sw = D.side, rf = D.roof;
  const roofY = (x) => rf.yRidge - (rf.yRidge - rf.yEave) / rf.eave * Math.abs(x), under = (x) => roofY(x) - 0.33;
  const REAR = { u: 25.5, half: 1.6, head: 7.0 };                                                        // the way to the rear rooms: today only (NR: no door there before); its place GUESS
  const wall = (P, len, poly, holes, inner = true) => {
    slab(G('m_walls'), { front: 'siding', back: 'sheath', side: 'siding', hole: 'trim' }, P, poly, { holes, w0: 0, w1: 0.07, uv: lap });
    slab(G('m_walls (print)'), { front: 'siding' }, P, poly, { holes, w0: 0.07, w1: t - 0.06 });
    if (inner) slab(G('m_plaster'), { front: 'plaster', back: 'plaster', side: 'plaster' }, P, rect(t, len - t, 0, D.ceiling), { holes: holes.map((h) => rect(h[0][0], h[1][0], Math.max(0.001, h[0][1]), h[2][1])), w0: t - 0.06, w1: t, front: false });
  };
  const fh = S2.flatMap((s) => [rect(HW + s * dr.x - dr.half, HW + s * dr.x + dr.half, 0, dr.head), rect(HW + s * wn.x - wn.half, HW + s * wn.x + wn.half, wn.v0, wn.v1)]);
  wall(F.P, F.L, rect(0, F.L, D.foot, D.soffit), fh);
  const sideHoles = (f) => sw.zs.map((z) => { const u = f === R ? z : L - z; return rect(u - sw.half, u + sw.half, sw.v0, sw.v1); });
  for (const f of [R, Lf]) wall(f.P, f.L, rect(0, f.L, D.foot, D.soffit), sideHoles(f));
  wall(B.P, B.L, [[0, D.foot], [B.L, D.foot], [B.L, under(HW)], [HW, under(0)], [0, under(HW)]], []);
  { const g = G('m_trim'), a = HW - 6.4; for (const [u0, u1, v0, v1, w] of [[a - 1.45, a + 1.45, 20.0, 24.3, -0.06], [a - 1.2, a + 1.2, 20.2, 24.1, -0.1]]) bar(g, B.P, u0, u1, v0, v1, w, 0.02); }   // a small shuttered opening high in the back gable (PHOTO)
  {                                                                                                      // the front: pilasters, entablature, a pediment filled with flush boards (NR, FIT)
    const g = G('m_trim');
    slab(G('m_walls'), { front: 'flush', back: 'sheath', side: 'flush' }, F.P, [[0, D.soffit], [F.L, D.soffit], [F.L, under(HW)], [HW, under(0)], [0, under(HW)]], { w0: 0.02, w1: 0.1 });
    slab(G('m_walls (print)'), { front: 'flush' }, F.P, [[0, D.soffit], [F.L, D.soffit], [F.L, under(HW)], [HW, under(0)], [0, under(HW)]], { w0: 0.1, w1: t - 0.06 });
    for (const s of S2) {
      const e = HW + s * HW, i = HW + s * (HW - D.pil);
      bar(g, F.P, i, e + s * 0.1, D.foot, D.frieze, -0.13, 0.02); bar(g, F.P, i - s * 0.08, e + s * 0.2, D.frieze - 0.42, D.frieze - 0.3, -0.2, 0.02); bar(g, F.P, i - s * 0.13, e + s * 0.26, D.frieze - 0.14, D.frieze, -0.27, 0.02);
      const sf = s > 0 ? R : Lf, u = s > 0 ? 0 : L, d = s > 0 ? 1 : -1;                                  // the pilaster turns the corner
      bar(g, sf.P, u - d * 0.13, u + d * 0.55, D.foot, D.frieze, -0.1, 0.02); bar(g, sf.P, u - d * 0.2, u + d * 0.62, D.frieze - 0.14, D.frieze, -0.26, 0.02);
      const ub = s > 0 ? L : 0; bar(g, sf.P, ub - d * 0.5, ub, D.foot, D.soffit, -0.07, 0.02); bar(g, B.P, s > 0 ? 0 : B.L, s > 0 ? 0.5 : B.L - 0.5, D.foot, under(HW) - 0.05, -0.07, 0.02);
      bar(g, sf.P, 0, L, D.frieze, D.soffit, -0.1, 0.02); bar(g, sf.P, 0, L, D.soffit - 0.32, D.soffit, -0.32, 0.02);
    }
    bar(g, F.P, -0.1, F.L + 0.1, D.frieze, 16.55, -0.13, 0.02); bar(g, F.P, -0.2, F.L + 0.2, 16.0, 16.1, -0.2, 0.02); bar(g, F.P, -0.4, F.L + 0.4, 16.55, 16.95, -0.42, 0.02); bar(g, F.P, -1.05, F.L + 1.05, 16.95, 17.3, -0.8, 0.02); bar(g, F.P, -1.4, F.L + 1.4, 17.3, 17.52, -1.1, 0.02);
    g.quad('roofEdge', [V(-21.4, 17.53, 1.12), V(21.4, 17.53, 1.12), V(21.4, 17.75, 0), V(-21.4, 17.75, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, 1, 0.2));
  }

  // ================ windows. Front: six over six above each door. Sides: six over six, a panel, and a fixed six-light sash for the gallery (NR, FIT)
  const shutter = (P, u0, u1, v0, v1) => {
    const g = G('m_shutters'), r = 0.2, m = (v0 + v1) / 2, uv = (q) => q;
    slab(g, { front: 'greenP' }, P, rect(u0, u1, v0, v1), { holes: [rect(u0 + r, u1 - r, v0 + r, m - r / 2), rect(u0 + r, u1 - r, m + r / 2, v1 - r)], w0: -0.2, w1: -0.07 });
    slab(g, { front: 'green', back: 'greenP', side: 'greenP' }, P, rect(u0 + r - 0.02, u1 - r + 0.02, v0 + r - 0.02, v1 - r + 0.02), { w0: -0.17, w1: -0.07, uv });
  };
  const opening = (P, u, h, v0, v1, caseW) => {
    const g = G('m_trim'), a = u - h, c = u + h, b = (...q) => bar(g, P, ...q);
    b(a, a + 0.07, v0, v1, 0, t + 0.02); b(c - 0.07, c, v0, v1, 0, t + 0.02); b(a, c, v1 - 0.07, v1, 0, t + 0.02); b(a, c, v0, v0 + 0.07, 0, t + 0.02);
    b(a - caseW, a, v0, v1 + 0.3, -0.07, 0.02); b(c, c + caseW, v0, v1 + 0.3, -0.07, 0.02); b(a, c, v1, v1 + 0.3, -0.07, 0.02); b(a - caseW - 0.08, c + caseW + 0.08, v0 - 0.18, v0, -0.22, 0.02);
    for (const [e, f] of [[a - 0.38, a], [c, c + 0.38]]) b(e, f, v0 - 0.38, v1 + 0.38, t, t + 0.06);
    b(a, c, v1, v1 + 0.38, t, t + 0.06); b(a, c, v0 - 0.38, v0, t, t + 0.06); b(a - 0.44, c + 0.44, v0 - 0.03, v0 + 0.06, t - 0.1, t + 0.24);
  };
  const o6 = { cols: 3, rows: 2, frame: 0.16, bar: 0.07, depth: 0.1, key: 'trim' }, gl = G('m_glass');
  for (const s of S2) {
    const u = HW + s * wn.x, m = (wn.v0 + wn.v1) / 2, [a, c, y0, y1] = wn.shut;
    opening(F.P, u, wn.half, wn.v0, wn.v1, 0.5);
    sashWindow(G('m_trim'), gl, F.P, u - wn.half + 0.07, u + wn.half - 0.07, m - 0.06, wn.v1 - 0.07, 0.18, o6); sashWindow(G('m_trim'), gl, F.P, u - wn.half + 0.07, u + wn.half - 0.07, wn.v0 + 0.07, m + 0.06, 0.3, o6);
    for (const q of S2) shutter(F.P, Math.min(u + q * a, u + q * c), Math.max(u + q * a, u + q * c), y0, y1);
  }
  for (const f of [R, Lf]) for (const z of sw.zs) {
    const u = f === R ? z : L - z, h = sw.half, m = (sw.v0 + sw.m0) / 2, [a, c, y0, ym, y1] = sw.shut, g = G('m_trim');
    opening(f.P, u, h, sw.v0, sw.v1, 0.36);
    sashWindow(g, gl, f.P, u - h + 0.07, u + h - 0.07, m - 0.06, sw.m0 - 0.07, 0.18, o6); sashWindow(g, gl, f.P, u - h + 0.07, u + h - 0.07, sw.v0 + 0.07, m + 0.06, 0.3, o6); sashWindow(g, gl, f.P, u - h + 0.07, u + h - 0.07, sw.m1 + 0.07, sw.v1 - 0.07, 0.18, o6);
    bar(g, f.P, u - h + 0.07, u + h - 0.07, sw.m0 - 0.07, sw.m1 + 0.07, 0.1, t); bar(g, f.P, u - h - 0.4, u + h + 0.4, sw.m0 - 0.05, sw.m0 + 0.12, -0.18, 0.02);
    for (const q of S2) for (const [p, r] of [[y0, ym - 0.03], [ym + 0.03, y1]]) shutter(f.P, Math.min(u + q * a, u + q * c), Math.max(u + q * a, u + q * c), p, r);
  }

  // ================ the two front doors: pilasters, a frieze with dentils, a cap (NR, PHOTO 2026)
  const two = [[0.15, 0.45, 0.18, 0.92], [0.55, 0.85, 0.18, 0.92]];
  for (const s of S2) {
    const u = HW + s * dr.x, g = G('m_trim'), b = (...q) => bar(g, F.P, ...q);
    for (const q of S2) {
      const a = u + q * dr.half, c = u + q * dr.side;
      b(a, a - q * 0.1, 0, dr.head, -0.05, t + 0.03); b(a, c, 0, dr.head, -0.16, 0.02); b(a + q * 0.18, c - q * 0.18, 0.7, dr.head - 0.15, -0.2, 0); b(a - q * 0.05, c + q * 0.07, dr.head, dr.head + 0.12, -0.24, 0.02); b(a, c + q * 0.02, 0, 0.55, -0.22, 0.02); b(a, a + q * 0.42, 0, dr.head + 0.42, t, t + 0.07);
    }
    b(u - dr.half, u + dr.half, dr.head - 0.1, dr.head, -0.05, t + 0.03); b(u - dr.half, u + dr.half, dr.head, dr.head + 0.42, t, t + 0.07);
    b(u - dr.side, u + dr.side, dr.head + 0.12, dr.y0, -0.16, 0.02); b(u - dr.side, u + dr.side, dr.y0, dr.y1 - 0.42, -0.12, 0.02); b(u - dr.side - 0.05, u + dr.side + 0.05, dr.y0 - 0.08, dr.y0, -0.22, 0.02);
    for (let i = 0; i < 22; i++) { const a = u - dr.side + 0.06 + i * (2 * dr.side - 0.12) / 22; b(a, a + 0.14, dr.y1 - 0.42, dr.y1 - 0.28, -0.24, -0.1); }
    b(u - dr.side, u + dr.side, dr.y1 - 0.43, dr.y1 - 0.27, -0.13, 0.02); b(u - dr.cap + 0.12, u + dr.cap - 0.12, dr.y1 - 0.28, dr.y1 - 0.14, -0.5, 0.02); b(u - dr.cap, u + dr.cap, dr.y1 - 0.14, dr.y1, -0.7, 0.02);
    bar(g, F.P, u - dr.half, u + dr.half, -0.16, 0.03, -0.25, t, 'step');
    const x = s * dr.x, W = 2 * dr.half - 0.24;
    doors.push(singleLeaf(root, M, F, u + s * (W / 2), 0.04, { W, H: dr.head - 0.16, s: -s, w: 0.32, angle: 1.5, id: s > 0 ? 'right front door' : 'left front door',
      draw: (q, w, h) => panelLeaf(q, w, h, { panels: two, key: 'pewW' }), route: { out: [x, groundAt(x, 11), 11], mid: [x, 0, -0.3], in: [x, 0, -5.6] }, hit: (p) => p.z > -0.8 && p.z < 0.6 && Math.abs(p.x - x) < dr.half && p.y > -0.2 && p.y < dr.head }));
    const y = G('m_steps'), gy = groundAt(x, 3);                                                          // stone steps (PHOTO; number GUESS)
    box(y, 'step', x - 2.7, x + 2.7, gy - 0.7, -0.17, 0.16, 1.7); box(y, 'step', x - 3.0, x + 3.0, gy - 0.7, -0.78, 1.7, 2.8);
    const lt = G('m_fittings@now'); box(lt, 'iron', x - 0.05, x + 0.05, 7.85, 7.95, 0.1, 0.75); lt.addBuffer('iron', new THREE.CylinderGeometry(0.28, 0.2, 0.5, 6), new THREE.Matrix4().makeTranslation(x, 7.45, 0.75));
  }
  box(G('m_fittings@now'), 'bronze', 10.15, 11.5, 5.2, 6.2, 0.01, 0.12);                               // the register's plaque, its words left off (PHOTO)

  // ================ foundation: coursed rubble (NR). In front a strip shows; toward the rear the ground covers it
  { const g = G('m_base'), b = (x0, x1, z0, z1) => box(g, 'stone', x0, x1, -3.2, D.foot, z0, z1); b(-HW + 0.12, HW - 0.12, -1.6, -0.12); b(-HW + 0.12, HW - 0.12, -L + 0.12, -L + 1.6); for (const s of S2) b(s * (HW - 0.12), s * (HW - 1.6), -L + 0.12, -0.12); }

  // ================ roof, eaves, chimney; the frame under it
  turned(G, new THREE.Matrix4().makeTranslation(0, 0, -L / 2), (g) => gableRoof((n) => g(n === 'roof' ? 'r_roof' : 'r_cornice'), { LX: HW, LZ: L / 2, ...rf, plate: D.soffit, soffit: D.soffit, ret: 2.0, rake: 0.8 }));
  { const c = D.chimney, g = G('r_chimney'); box(g, 'brick', c.x - c.half, c.x + c.half, 17.2, c.top - 0.5, c.z - c.half, c.z + c.half); box(g, 'brick', c.x - c.half - 0.12, c.x + c.half + 0.12, c.top - 0.5, c.top, c.z - c.half - 0.12, c.z + c.half + 0.12); }
  {                                                                                                      // five kingpost trusses, iron rods, a beam from end to end (NR; sizes and places GUESS)
    const g = G('r_frame'), y0 = 17.05, y1 = 17.95, k = (rf.yRidge - rf.yEave) / rf.eave, up = V(0, 1, 0);
    for (const z of [-10, -20, -30, -40, -50]) {
      box(g, 'timber', -HW + 0.3, HW - 0.3, y0, y1, z - 0.35, z + 0.35); box(g, 'timber', -0.4, 0.4, y1, roofY(0) - 1.6, z - 0.35, z + 0.35);
      for (const s of S2) { g.beam('timber', V(s * (HW - 0.9), roofY(HW - 0.9) - 0.95, z), V(s * 0.3, roofY(0.3) - 1.0, z), 0.6, 0.65, { up }); g.beam('timber', V(s * 0.35, y1 + 0.9, z), V(s * 10, roofY(10) - 1.4, z), 0.5, 0.5, { up }); for (const x of [6.5, 13]) g.beam('iron', V(s * x, y0 - 0.1, z), V(s * x, roofY(x) - 0.9, z), 0.09, 0.09, { up: V(1, 0, 0) }); }
    }
    box(g, 'timber', -0.45, 0.45, y1, y1 + 0.8, -L + 0.4, -0.4); box(g, 'timber', -0.12, 0.12, roofY(0) - 1.7, roofY(0) - 0.4, -L + 0.3, -0.3); for (const s of S2) box(g, 'timber', s * (HW - 0.85), s * (HW - 0.15), 16.9, 18.4, -L + 0.3, -0.3);
    for (let z = -L + 1; z < 0; z += 2.02) for (const s of S2) g.beam('timber', V(s * (HW + 0.6), roofY(HW + 0.6) - 0.5, z), V(s * 0.06, roofY(0.06) - 0.5, z), 0.24, 0.42, { up });
    for (const s of S2) for (const q of S2) box(g, 'timber', s * 3.4, s * 4.0, y1, 31.3, D.tower.z + q * 3.4, D.tower.z + q * 4.0);
  }

  // ================ the belfry: a square base with leaning sides, a louvered octagon, a bell-shaped roof, a sawn bracket at each corner (NR, FIT)
  {
    const g = G('r_tower'), w = D.tower, hy = (y) => w.top + (w.bot - w.top) * (w.by - y) / (w.by - roofY(w.bot)), H = w.by - roofY(w.bot), lean = Math.atan((w.bot - w.top) / H), c = 1 / Math.cos(lean), cz = w.z;
    const face = (N, A, poly) => { const Up = V(-N.x * Math.sin(lean), Math.cos(lean), -N.z * Math.sin(lean)), In = A.clone().cross(Up).negate(); if (In.dot(N) > 0) In.negate(); const O = V(N.x * w.top, w.by, cz + N.z * w.top); slab(g, { front: 'tinW' }, (a, y, d) => O.clone().addScaledVector(A, a).addScaledVector(Up, (y - w.by) * c).addScaledVector(In, d), poly, { w0: 0, w1: 0.18 }); };
    for (const s of S2) { const yb = roofY(w.bot) - 0.15; face(V(0, 0, s), V(s, 0, 0), [[-hy(yb), yb], [0, roofY(0) - 0.15], [hy(yb), yb], [w.top, w.by], [-w.top, w.by]]); face(V(s, 0, 0), V(0, 0, -s), [[-hy(yb), yb], [hy(yb), yb], [w.top, w.by], [-w.top, w.by]]); }
    box(g, 'roofEdge', -w.top - 0.12, w.top + 0.12, w.by, w.by + 0.14, cz - w.top - 0.12, cz + w.top + 0.12);
    const r = w.a / Math.cos(Math.PI / 8), pt = (k, q = r) => { const A = Math.PI / 8 + k * Math.PI / 4; return [q * Math.sin(A), cz + q * Math.cos(A)]; };
    for (let k = 0; k < 8; k++) {
      const a = pt(k - 1), b = pt(k), f = wallFrame(a[0], a[1], b[0], b[1]), l = f.L, p = 0.74;
      slab(g, { front: 'trim' }, f.P, rect(0, l, w.by + 0.1, w.ye - 0.1), { holes: [rect(p, l - p, w.y0, w.y1)], w0: 0, w1: 0.3 }); slab(g, { front: 'dark' }, f.P, rect(p - 0.05, l - p + 0.05, w.y0 - 0.05, w.y1 + 0.05), { w0: 0.42, w1: 0.5 });
      for (const [u0, u1] of [[-0.04, p], [l - p, l + 0.04]]) { bar(g, f.P, u0, u1, w.by + 0.14, w.y1, -0.1, 0); bar(g, f.P, u0, u1, w.y1 - 0.28, w.y1 - 0.12, -0.18, 0); bar(g, f.P, u0, u1, w.y1 - 0.08, w.y1 + 0.1, -0.24, 0); bar(g, f.P, u0, u1, w.by + 0.14, w.y0, -0.18, 0); }
      bar(g, f.P, 0, l, w.ye - 0.42, w.ye - 0.12, -0.12, 0);
      const n = 17, dy = (w.y1 - w.y0) / n, up = f.N.clone().multiplyScalar(0.62).addScaledVector(Y, 0.78);
      for (let i = 0; i < n; i++) g.beam('greenP', f.P(p - 0.02, w.y0 + (i + 0.5) * dy, 0.2), f.P(l - p + 0.02, w.y0 + (i + 0.5) * dy, 0.2), 0.42, 0.045, { up });
      const A = Math.PI / 8 + k * Math.PI / 4, Q = V(Math.sin(A), 0, Math.cos(A)), PB = frameP(V(0, 0, cz), Q, Y, Q.clone().cross(Y));      // the sawn bracket
      slab(g, { front: 'trim' }, PB, [[r + 0.02, 39.3], [r + 0.2, 39.22], [r + 0.34, 39.4], [r + 0.26, 39.62], [r + 0.5, 39.6], [r + 0.86, 39.86], [r + 0.9, 40.12], [r + 0.02, 40.12]], { w0: -0.09, w1: 0.09 });
    }
    const q = 1 / Math.cos(Math.PI / 8), prof = [[0, w.ye - 0.2], [w.eave, w.ye - 0.2], [w.eave, w.ye], [4.35, 40.82], [3.45, 41.55], [2.85, 42.25], [2.45, 42.95], [2.12, 43.6], [1.65, 44.2], [1.0, 44.62], [0, w.yd]];
    g.addBuffer('bell', new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a * q, b)), 8, Math.PI / 8).toNonIndexed(), new THREE.Matrix4().makeTranslation(0, 0, cz));
    G('r_spike@now').beam('iron', V(0, w.yd - 0.1, cz), V(0, w.yd + 3, cz), 0.07, 0.07, { up: V(1, 0, 0) });
  }

  // ================ floors, ceilings, the pulpit wall
  slab(G('m_floor'), { front: 'under', back: 'floor', side: 'floor' }, PLAN, rect(-IX + 0.01, IX - 0.01, IZ + 0.01, UZ - 0.01), { w0: -0.12, w1: 0, front: false });
  slab(G('m_floor (print)'), { front: 'floor' }, PLAN, rect(-IX - 0.1, IX + 0.1, IZ - 0.1, UZ + 0.1), { w0: -3.2, w1: -0.12 });
  for (const [k, m] of [['now', 'ceilNow'], ['old', 'ceilOld']]) slab(G('r_ceiling@' + k), { front: m, back: 'under' }, PLAN, rect(-IX, IX, IZ, UZ), { w0: D.ceiling, w1: D.ceiling + 0.1 });
  const W = { P: frameP(V(0, 0, HZ), V(1, 0, 0), Y, V(0, 0, -1)) }, nd = D.inner, ud = D.upper;          // w = 0 the hall's side, 0.5 the room's
  slab(G('m_plaster'), { front: 'plaster', hole: 'trim' }, W.P, rect(-IX, IX, 0, D.ceiling), { holes: S2.flatMap((s) => [rect(s * nd.x - nd.half, s * nd.x + nd.half, 0.001, nd.head), rect(s * ud.x - ud.half, s * ud.x + ud.half, ud.sill, ud.head)]), w0: 0, w1: D.pw.t });
  const Wm = frameP(V(0, 0, HZ - D.pw.t / 2), V(1, 0, 0), Y, V(0, 0, -1));
  for (const s of S2) {
    innerCase(G('m_trim'), Wm, s * nd.x, nd.half, 0, nd.head, D.pw.t / 2, nd.side); innerCase(G('m_trim'), Wm, s * ud.x, ud.half, ud.sill, ud.head, D.pw.t / 2, ud.side);
    // the leaves stand open so that one can walk through: the lower ones into the hall, the upper ones into the gallery
    const leaf = (x, y, z, w, h, ang) => turned(G, new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ang)), (g) => panelLeaf(g('m_inner'), w, h, { panels: two, key: 'pewW' }));
    leaf(s * (nd.x + nd.half + 0.02), 0.03, HZ + 0.1, 2 * nd.half - 0.06, nd.head - 0.06, -Math.PI / 2 - s * 0.06); leaf(s * (ud.x - ud.half), ud.sill + 0.45, PZ - 0.1, 2 * ud.half - 0.06, ud.head - ud.sill - 0.5, Math.PI / 2 + s * 0.1);
  }
  {                                                                                                      // skirting 13 inches high (NR), a small cornice
    const g = G('m_trim'), h = 1.08, sk = (P, a, b, w, holes = []) => { let u = a; for (const [p, q] of [...holes, [b, b]]) { if (p > u) { bar(g, P, u, p, 0, h, w - 0.09, w); bar(g, P, u, p, h, h + 0.1, w - 0.05, w); } u = q; } };
    const room = [wallFrame(IX, PZ, IX, IZ), wallFrame(-IX, IZ, -IX, PZ), wallFrame(IX, IZ, -IX, IZ), wallFrame(-IX, PZ, IX, PZ)];   // wallFrame looks at them from behind: w < 0 is outside, so use w = 0..0.09 inward
    for (const [i, f] of room.entries()) { const hs = i === 3 ? S2.slice().reverse().map((s) => [IX + s * nd.x - nd.half - nd.side, IX + s * nd.x + nd.half + nd.side]) : []; sk(f.P, 0, f.L, 0.09, hs); bar(g, f.P, 0, f.L, D.ceiling - 0.32, D.ceiling, 0, 0.16); }
    const hall = [wallFrame(-IX, UZ, IX, UZ), wallFrame(IX, HZ, -IX, HZ)];
    sk(hall[0].P, 0, hall[0].L, 0.09, [-1, 1].map((s) => [IX + s * dr.x - dr.half - 0.42, IX + s * dr.x + dr.half + 0.42])); sk(hall[1].P, 0, hall[1].L, 0.09, [1, -1].map((s) => [IX - s * nd.x - nd.half - nd.side, IX - s * nd.x + nd.half + nd.side]));
    for (const f of hall) bar(g, f.P, 0, f.L, D.ceiling - 0.32, D.ceiling, 0, 0.16);
  }
  { const g = G('m_rear@now'), a = REAR.u, P = B.P; bar(g, P, a - REAR.half, a + REAR.half, 0.03, REAR.head, t, t + 0.05, 'pewW'); for (const q of S2) bar(g, P, a + q * REAR.half, a + q * (REAR.half + 0.42), 0, REAR.head + 0.42, t, t + 0.08); bar(g, P, a - REAR.half, a + REAR.half, REAR.head, REAR.head + 0.42, t, t + 0.08); for (const q of S2) bar(g, P, a + q * 0.25, a + q * 1.2, 1.2, 6.4, t + 0.05, t + 0.08); }

  // ================ the winding stair at each end of the hall, a closet under each (NR; its foot, slope and white board side IN)
  for (const s of S2) {
    const g = G('m_stair'), { x0, x1, run, z, n } = ST, bx = (k, a, b, y0, y1, za, zb) => box(g, k, s * a, s * b, y0, y1, za, zb), poly = (k, pts, y) => slab(g, { front: k, side: 'trim' }, PLAN, pts.map(([a, b]) => [s * a, b]), { w0: y - 0.14, w1: y });
    for (let i = 0; i < 6; i++) { const y = (i + 1) * RISE; bx('floor', x0 + i * run - 0.08, x0 + (i + 1) * run + 0.04, y - 0.14, y, z, UZ); bx('boardW', x0 + i * run, x0 + i * run + 0.06, y - RISE, y - 0.14, z, UZ); }
    const xe = x0 + 6 * run, c = [xe, z], T3 = Math.tan(Math.PI / 6) * (IX - xe);
    poly('floor', [c, [xe, UZ], [xe + T3, UZ]], 7 * RISE); poly('floor', [c, [xe + T3, UZ], [IX, UZ], [IX, z + T3]], 8 * RISE); poly('floor', [c, [IX, z + T3], [IX, z]], 9 * RISE);
    const ris = (a, b, y) => { const P = wallFrame(s * a[0], a[1], s * b[0], b[1]); bar(g, P.P, 0, P.L, y, y + RISE - 0.14, -0.03, 0.03, 'boardW'); };
    ris(c, [xe, UZ], 6 * RISE); ris(c, [xe + T3, UZ], 7 * RISE); ris(c, [IX, z + T3], 8 * RISE); ris(c, [IX, z], 9 * RISE);
    for (let i = 0; i < 3; i++) { const y = (10 + i) * RISE; bx('floor', xe, IX, y - 0.14, y, z - (i + 1) * run - 0.04, z - i * run + 0.08); bx('boardW', xe, IX, y - RISE, y - 0.14, z - i * run - 0.06, z - i * run); }
    bx('boardW', xe, IX, 12 * RISE, n * RISE - 0.14, z - 3 * run - 0.06, z - 3 * run); bx('floor', xe, IX, n * RISE - 0.16, n * RISE, HZ, z - 3 * run + 0.08);
    const PA = frameP(V(0, 0, z), V(s, 0, 0), Y, V(0, 0, 1)), PC = frameP(V(s * xe, 0, 0), V(0, 0, -1), Y, V(s, 0, 0)), k = RISE / run, r = 2.55, yt = (x) => (x - x0) * k + RISE * 0.6 + r;
    slab(g, { front: 'boardW' }, PA, [[x0 - 0.1, 0], [xe + 0.06, 0], [xe + 0.06, yt(xe)], [x0 - 0.1, yt(x0 - 0.1)]], { w0: -0.06, w1: 0.06 });
    const zt = -z + 3 * run, y9 = 9 * RISE + r; slab(g, { front: 'boardW' }, PC, [[-z - 0.06, 0], [-HZ, 0], [-HZ, n * RISE + 2.9], [zt + 0.4, n * RISE + 2.9], [-z - 0.06, Math.max(yt(xe), y9 - 0.9)]], { w0: -0.06, w1: 0.06 });
    g.beam('trim', V(s * (x0 - 0.1), yt(x0 - 0.1) + 0.05, z), V(s * (xe + 0.05), yt(xe) + 0.05, z), 0.24, 0.12); g.beam('trim', V(s * xe, Math.max(yt(xe), y9 - 0.9) + 0.05, z), V(s * xe, n * RISE + 2.95, -zt - 0.4), 0.24, 0.12); g.beam('trim', V(s * xe, n * RISE + 2.95, -zt - 0.4), V(s * xe, n * RISE + 2.95, HZ), 0.24, 0.12);
    bx('trim', x0 - 0.28, x0 + 0.02, 0, 3.25, z - 0.15, z + 0.15);
    const cz = HZ + 2.3; for (const [a, b, c0, c1] of [[-1.3, -1.12, 0, 6.2], [1.12, 1.3, 0, 6.2], [-1.12, 1.12, 6.02, 6.2]]) box(g, 'trim', s * (xe - 0.06), s * (xe - 0.12), c0, c1, cz + a, cz + b); box(g, 'pewW', s * (xe - 0.06), s * (xe - 0.09), 0.05, 6.02, cz - 1.12, cz + 1.12);   // the closet door: GUESS
    slab(G('m_stair (print)'), { front: 'boardW' }, PA, [[x0, 0], [xe, 0], [xe, 6 * RISE - 0.1], [x0, RISE - 0.1]], { w0: 0, w1: UZ - z }); slab(G('m_stair (print)'), { front: 'boardW' }, PC, [[-UZ, 0], [-HZ, 0], [-HZ, n * RISE - 0.1], [zt, n * RISE - 0.1], [-UZ, 6 * RISE]], { w0: 0, w1: IX - xe });
  }

  // ================ the gallery on three sides: its front is a cornice running right round; floors and undersides slope (NR, IN)
  const galY = (x, z) => G0.y0 + G0.rise * clamp(Math.max((Math.abs(x) - G0.x) / G0.deep, (G0.z - z) / (IZ * -1 + G0.z)), 0, 1);
  {
    const g = G('m_gallery'), a = G0.x + 0.05, z = G0.z - 0.05, dn = 0.5, UP = V(0, 1, 0), q = (k, p, off, N) => g.quad(k, p.map(([x, zz]) => V(x, galY(x, zz) + off, zz)), p, N);
    const shapes = [...S2.map((s) => [[s * a, PZ], [s * IX, PZ], [s * IX, IZ], [s * a, z]]), [[-a, z], [a, z], [IX, IZ], [-IX, IZ]]];
    for (const p of shapes) { q('galFloor', p, 0, UP); q('plaster', p, -dn, V(0, -1, 0)); }
    const pr = G('m_gallery (print)'), solid = (pts) => { for (const [A, B2, C, E] of pts) pr.quad('galFloor', [A, B2, C, E], [[0, 0], [1, 0], [1, 1], [0, 1]], B2.clone().sub(A).cross(C.clone().sub(A)).normalize()); };
    const top = (x, zz) => V(x, galY(x, zz) - 0.01, zz), low = (x, zz) => V(x, galY(x, zz) - dn + 0.01, zz);
    for (const p of shapes) { const A = area2(p) > 0 ? p : p.slice().reverse(), e = A.length; solid([[...A].reverse().map(([x, zz]) => top(x, zz)), A.map(([x, zz]) => low(x, zz)), ...A.map((v, i) => { const w = A[(i + 1) % e]; return [low(...w), low(...v), top(...v), top(...w)]; })]); }
    // the front, as steps of one cornice: [from y, to y, how far out toward the room, key]
    const steps = [[G0.bot - 0.08, G0.bot + 0.02, 0.03, 'rail'], [G0.bot, 8.32, 0, 'trim'], [8.32, 8.45, 0.07, 'trim'], [8.45, 9.3, 0.02, 'trim'], [9.3, 9.42, 0.1, 'trim'], [9.42, 9.62, 0.24, 'trim'], [9.62, 9.98, 0.5, 'trim'], [9.98, 10.2, 0.66, 'trim'], [10.2, G0.top, G0.out, 'rail']];
    for (const [y0, y1, o, k] of steps) { for (const s of S2) box(g, k, s * (G0.x - o), s * (G0.x + 0.28), y0, y1, PZ + 0.01, G0.z - 0.28); box(g, k, -G0.x + o, G0.x - o, y0, y1, G0.z + o, G0.z - 0.28); }
    // seven walnut columns on white pedestals (NR, IN)
    const c = D.col, cg = G('m_columns');
    for (const [x, zc] of [...S2.flatMap((s) => c.zs.map((v) => [s * c.x, v])), [c.mid, c.zs[2]]]) {
      const b = (h, y0, y1, k = 'trim') => box(cg, k, x - h, x + h, y0, y1, zc - h, zc + h), m = (y) => new THREE.Matrix4().makeTranslation(x, y, zc);
      b(0.56, 0, 0.45); b(0.46, 0.45, c.ped - 0.26); b(0.52, c.ped - 0.26, c.ped - 0.16); b(0.62, c.ped - 0.16, c.ped);
      const H = c.top - c.ped, r = c.r, pf = [[0, 0], [r * 1.35, 0], [r * 1.35, 0.1], [r * 1.12, 0.18], [r, 0.26], [r, H * 0.33], [r * 0.86, H - 0.52], [r * 1.0, H - 0.5], [r * 1.0, H - 0.44], [r * 0.88, H - 0.42], [r * 0.9, H - 0.3], [r * 1.4, H - 0.18], [r * 1.4, H - 0.12], [0, H - 0.12]];
      cg.addBuffer('walnut', new THREE.LatheGeometry(pf.map(([p, v]) => new THREE.Vector2(p, v)), 20), m(c.ped)); b(r * 1.55, c.top - 0.13, c.top - 0.06, 'walnut');
    }
  }

  // ================ the platform in front of the pulpit wall: a round-fronted step, a second step with a panelled front (IN)
  {
    const g = G('m_platform'), p = D.plat, d = D.dais, arc = [[7, -17.5], [6.75, -18.8], [6.2, -19.7], [5.0, -20.55], [3.4, -21.05], [1.7, -21.33], [0, p.z]], out = [[7, PZ], ...arc, ...arc.slice(0, -1).reverse().map(([x, z]) => [-x, z]), [-7, PZ]];
    slab(g, { front: 'under', back: 'floor', side: 'trim' }, PLAN, out, { w0: 0, w1: p.y - 0.07 }); slab(g, { front: 'floor' }, PLAN, out.map(([x, z]) => [x * 1.012, z === PZ ? z : z - 0.08]), { w0: p.y - 0.07, w1: p.y });
    box(g, 'trim', -d.half, d.half, p.y, d.y - 0.08, PZ, d.z); box(g, 'floor', -d.half - 0.07, d.half + 0.07, d.y - 0.08, d.y, PZ, d.z - 0.08);
    for (let i = 0; i < 5; i++) { const a = -d.half + 0.2 + i * 1.78; for (const [u0, u1, y0, y1] of [[a, a + 1.6, 0.7, 0.78], [a, a + 1.6, 1.62, 1.7], [a, a + 0.08, 0.78, 1.62], [a + 1.52, a + 1.6, 0.78, 1.62]]) box(g, 'trim', u0, u1, y0, y1, d.z - 0.05, d.z); }
    for (const s of S2) { box(g, 'trim', s * d.half, s * 5.85, p.y, 1.2, -12.4, -14.9); box(g, 'floor', s * d.half, s * 5.92, 1.2, 1.27, -12.33, -14.97); }                                // the end steps (PHOTO 1986)
  }
  {                                                                                                      // walnut pulpit, two stands and the table (NR, IN); their backs GUESS
    const g = G('f_pulpit'), y = D.dais.y, W0 = 'walnut', bx = (...q) => box(g, W0, ...q);
    bx(-1.95, 1.95, y, y + 0.28, -13.95, -16.35); bx(-1.78, 1.78, y + 0.28, 4.5, -14.1, -16.18); bx(-2.0, 2.0, 4.5, 4.66, -13.95, -16.4); bx(-2.12, 2.12, 4.66, 4.93, -13.85, -16.5);
    for (const s of S2) { bx(s * 1.78, s * 1.55, 2.3, 4.45, -16.18, -16.26); bx(s * 0.95, s * 1.75, 4.93, 5.18, -14.3, -15.9); }
    // each face is cut in a low diamond (NR: diagonally faceted panels)
    const facet = (O, A, h0, h1, v0, v1, dp) => { const m = [0, (v0 + v1) / 2], c = [[-h0, v0], [h1, v0], [h1, v1], [-h0, v1]], In = A.clone().cross(Y), pt = (q, d) => O.clone().addScaledVector(A, q[0]).addScaledVector(Y, q[1]).addScaledVector(In, d); for (let i = 0; i < 4; i++) { const a = pt(c[i], 0.01), b = pt(c[(i + 1) % 4], 0.01), e = pt(m, dp); g.quad(W0, [a, b, e, e], [[0, 0], [1.5, 0], [0.75, 1], [0.75, 1]], b.clone().sub(a).cross(e.clone().sub(a)).normalize()); } };
    facet(V(0, 0, -16.18), V(-1, 0, 0), 1.45, 1.45, 2.45, 4.35, 0.14); for (const s of S2) facet(V(s * 1.78, 0, -15.14), V(0, 0, -s), 0.85, 0.85, 2.45, 4.35, 0.1);
    slab(g, { front: W0 }, frameP(V(0, 0, 0), V(0, 0, 1), Y, V(1, 0, 0)), [[-15.6, 4.93], [-14.1, 4.93], [-14.1, 5.95], [-14.5, 5.95], [-15.6, 5.55]], { w0: -0.95, w1: 0.95 });
    for (const x of [4.95, -5.15]) { const z = -16.4, q = (h, y0, y1) => bx(x - h, x + h, y0, y1, z - h, z + h); q(0.72, 0.6, 0.82); q(0.6, 0.82, 3.2); q(0.72, 3.2, 3.32); q(0.86, 3.32, 3.62); facet(V(x, 0, z - 0.6), V(-1, 0, 0), 0.42, 0.42, 1.0, 3.05, 0.08); for (const s of S2) facet(V(x + s * 0.6, 0, z), V(0, 0, -s), 0.42, 0.42, 1.0, 3.05, 0.08); }
    const cx = -0.62, tz = -20.0; bx(cx - 1.05, cx + 1.05, 0.6, 0.85, tz - 0.85, tz + 0.85); bx(cx - 0.94, cx + 0.94, 0.85, 3.0, tz - 0.74, tz + 0.74); bx(cx - 1.62, cx + 1.62, 3.0, 3.18, tz - 1.1, tz + 1.1); facet(V(cx, 0, tz - 0.74), V(-1, 0, 0), 0.72, 0.72, 1.05, 2.8, 0.09);
  }
  {
    const n = 'f_now@now', g = G(n);                                                                     // today: chairs, cross, carpets, piano, a sofa in the hall (NR: mid-19th century)
    for (const [x, h] of [[0, 3.95], [2.75, 3.6], [-2.75, 3.6]]) { const p = place(g, x, D.dais.y, -11.7, 'n'), k = 'walnut'; p.box(k, [-0.85, 1.3, -0.75], [0.85, 1.45, 0.8]).box('leather', [-0.72, 1.45, -0.6], [0.72, 1.62, 0.75]).box(k, [-0.85, 1.4, -0.85], [-0.68, h, -0.68]).box(k, [0.68, 1.4, -0.85], [0.85, h, -0.68]).box(k, [-0.95, h, -0.9], [0.95, h + 0.13, -0.62]).box('leather', [-0.68, 1.6, -0.82], [0.68, h, -0.7]); for (const s of S2) p.box(k, [s * 0.95, 0, 0.6], [s * 0.78, 2.35, 0.76]).box(k, [s * 0.95, 0, -0.85], [s * 0.78, 1.4, -0.68]).box(k, [s * 1.0, 2.35, -0.8], [s * 0.74, 2.45, 0.85]); }
    for (const [x, a] of [[2.35, Math.PI + 0.35], [-3.45, Math.PI - 0.35]]) {                              // two low walnut chairs by the table (PHOTO)
      const p = place(g, x, D.plat.y, -18.9, a), k = 'walnut'; p.box(k, [-0.72, 1.38, -0.68], [0.72, 1.48, 0.72]); for (const s of S2) { p.beam(k, [s * 0.62, 0, 0.72], [s * 0.55, 1.4, 0.55], 0.11, 0.11).beam(k, [s * 0.6, 0, -0.85], [s * 0.55, 1.42, -0.55], 0.11, 0.11).beam(k, [s * 0.55, 1.42, -0.55], [s * 0.68, 2.9, -0.92], 0.11, 0.13).beam(k, [s * 0.59, 0.55, 0.66], [s * 0.58, 0.55, -0.74], 0.07, 0.07); }
      p.beam(k, [-0.68, 2.8, -0.92], [0.68, 2.8, -0.92], 0.1, 0.32).beam(k, [-0.6, 2.15, -0.76], [0.6, 2.15, -0.76], 0.07, 0.17).beam(k, [-0.58, 0.8, 0.64], [0.58, 0.8, 0.64], 0.07, 0.07);
    }
    box(g, 'walnut', -0.22, 0.24, 7.55, 13.7, PZ, PZ - 0.16); box(g, 'walnut', -2.0, 2.02, 11.45, 11.93, PZ, PZ - 0.17);
    box(g, 'carpet', -7.45, -10.35, 0, 0.03, PZ - 0.1, -58.4); box(g, 'carpet', 8.35, 10.35, 0, 0.03, PZ - 0.1, -58.4);
    sofa.empire(place(g, 0, 0, HZ + 1.3, 's'), { key: 'fuWalnut', up: 'fuUpGold' });
    const px = 14.6, pz = -27.2, body = [[-2.4, 0], [2.4, 0], [2.4, -2.6], [2.1, -4.6], [1.2, -5.6], [0.2, -5.5], [-0.6, -4.4], [-1.4, -3.4], [-2.4, -2.7]].map(([a, b]) => [px + a, pz - b * 1.0]);   // the piano, roughly in its place of 2017
    slab(g, { front: 'piano' }, PLAN, body, { w0: 2.2, w1: 3.15 }); box(g, 'piano', px - 2.4, px + 2.4, 2.1, 2.35, pz, pz - 0.85); box(g, 'keys', px - 2.1, px + 2.1, 2.35, 2.42, pz - 0.05, pz - 0.75); for (const [a, b] of [[-2.0, 0.4], [2.0, 0.4], [0.9, 4.7]]) box(g, 'piano', px + a - 0.17, px + a + 0.17, 0, 2.2, pz + b - 0.17, pz + b + 0.17); box(g, 'piano', px - 1.4, px + 1.4, 1.45, 1.65, pz - 1.6, pz - 2.7); for (const a of S2) for (const b of [-1.7, -2.6]) box(g, 'piano', px + a * 1.3, px + a * 1.18, 0, 1.45, pz + b, pz + b + 0.12);
  }
  // ================ pews: white, with dark rails and scrolled arms; they face the doors one came in by (IN)
  const pew = (g, x0, x1, z, { body = 'pewW', y = 0 } = {}) => {                                          // z: the back rail; the seat is toward +z
    const c = D.pew.back; g.beam(body, V((x0 + x1) / 2, y + 0.12, z + 0.12), V((x0 + x1) / 2, y + c - 0.1, z), x1 - x0 - 0.16, 0.08, { up: V(0, 0, 1) });
    box(g, 'rail', x0, x1, y + c - 0.12, y + c, z - 0.12, z + 0.1); box(g, 'rail', x0 + 0.08, x1 - 0.08, y + 1.36, y + 1.46, z + 0.06, z + 1.32); box(g, body, x0 + 0.08, x1 - 0.08, y + 0.9, y + 1.36, z + 1.14, z + 1.2);
    for (const x of [x0 + 0.04, x1 - 0.12, ...(x1 - x0 > 9 ? [(x0 + x1) / 2] : [])]) { const m = x === (x0 + x1) / 2; slab(g, { front: body }, frameP(V(x, y, z), V(0, 0, 1), Y, V(1, 0, 0)), m ? [[0.05, 0], [1.2, 0], [1.2, 1.36], [0.05, 1.36]] : [[-0.05, 0], [1.34, 0], [1.34, 2.0], [0.9, 2.08], [0.4, 2.3], [-0.05, c - 0.1]], { w0: 0, w1: 0.09 }); if (!m) { g.beam('rail', V(x + 0.045, y + c - 0.06, z + 0.02), V(x + 0.045, y + 2.1, z + 0.85), 0.17, 0.1); g.beam('rail', V(x + 0.045, y + 2.1, z + 0.8), V(x + 0.045, y + 2.05, z + 1.42), 0.17, 0.12); } }
  };
  const rowZ = Array.from({ length: D.pew.n + 1 }, (_, i) => (i < D.pew.n ? D.pew.z - i * D.pew.pitch : -53.5));                                                           // the last row under the rear gallery: GUESS
  {
    const g = G('f_pews');
    rowZ.forEach((z, i) => { pew(g, D.pew.x0, D.pew.x1, z); for (const s of S2) { if (s > 0 && i < 2) continue; const near = D.col.zs.some((c) => c > z - 0.75 && c < z + 1.95), a = near ? 11.9 : D.pew.side; pew(g, s > 0 ? a : -IX + 0.1, s > 0 ? IX - 0.1 : -a, z); } });
    const across = (x, z, len, face, y = 0, body = 'rail') => turned(G, new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(face * Math.PI / 2)), (g2) => pew(g2(y ? 'f_galpews' : 'f_pews'), -len / 2, len / 2, 0, { body }));
    for (const x of [-12.0, -14.9, -17.8]) across(x, -15.9, 8.4, 1); for (const x of [13.2, 16.3]) across(x, -15.9, 8.4, -1);        // brown benches facing the platform (IN at x < 0; the two at x > 0 roughly)
    for (const s of S2) for (const z of [-20, -31.5, -43]) across(s * 18.6, z, 11, -s, galY(18.0, z) - 0.05);                       // old brown pews along the gallery walls (PHOTO)
  }
  {                                                                                                      // 1864: a stove. GUESS; only the chimney is known
    const g = G('f_old@old'), x = D.chimney.x; stove(g, x, 0, -13.6, 6.6, { r: 0.7 }); g.beam('iron', V(x, 6.5, -13.7), V(x, 6.5, PZ), 0.42, 0.42);
  }
  {                                                                                                      // gilt lamps hung from the ceiling (NR: late 19th century; IN), globes under the gallery
    const g = G('r_lamps@now'), lamp = (yr, z, R0, n) => {
      g.beam('gilt', V(0, D.ceiling, z), V(0, yr + 1.9, z), 0.06, 0.06, { up: V(1, 0, 0) }); g.addBuffer('gilt', new THREE.LatheGeometry([[0, -0.75], [0.12, -0.6], [0.3, -0.2], [0.16, 0.15], [0.1, 0.8], [0.24, 1.2], [0.1, 1.6], [0.05, 2.0], [0, 2.0]].map(([a, b]) => new THREE.Vector2(a, b)), 14), new THREE.Matrix4().makeTranslation(0, yr, z));
      for (let i = 0; i < n; i++) { const A = (i + 0.5) / n * Math.PI * 2, d = V(Math.sin(A), 0, Math.cos(A)), at = (r, y) => V(d.x * r, yr + y, z + d.z * r); g.beam('gilt', at(0.15, -0.1), at(R0 * 0.6, -0.42), 0.07, 0.07); g.beam('gilt', at(R0 * 0.6, -0.42), at(R0, -0.12), 0.07, 0.07); const m = (y) => new THREE.Matrix4().makeTranslation(d.x * R0, yr + y, z + d.z * R0); g.addBuffer('gilt', new THREE.CylinderGeometry(0.2, 0.1, 0.24, 12), m(0)); g.addBuffer('lampG', new THREE.SphereGeometry(0.21, 14, 10), m(0.27)); g.addBuffer('lampG', new THREE.CylinderGeometry(0.07, 0.09, 0.34, 10), m(0.6)); }
    };
    lamp(7.85, -39.2, 1.35, 6); lamp(10.1, -22.4, 0.95, 6);
    for (const s of S2) for (const z of [-17, -30, -43.5]) { const x = s * 14.2; g.addBuffer('lampG', new THREE.SphereGeometry(0.27, 14, 10), new THREE.Matrix4().makeTranslation(x, galY(x, z) - 0.86, z)); g.addBuffer('gilt', new THREE.CylinderGeometry(0.2, 0.2, 0.1, 14), new THREE.Matrix4().makeTranslation(x, galY(x, z) - 0.56, z)); }
  }

  // ================ outdoors: the bank, its walls and steps, the walk and the road (PHOTO, lidar, aerial)
  {
    const g = G('y_steps');
    for (const f of [UPPER, LOWER]) for (let i = 0; i < f.n; i++) box(g, 'step', -4.1, 4.1, f.y - (i + 1) * f.r - 1.3, f.y - i * f.r - (i ? 0 : 0.02), f.z + i, f.z + i + 1.06);
    const rl = G('y_rails@now'), pipe = (x, z0, y0, z1, yb) => { rl.beam('iron', V(x, y0 + 2.9, z0), V(x, yb + 2.9, z1), 0.13, 0.13); rl.beam('iron', V(x, y0 + 1.6, z0), V(x, yb + 1.6, z1), 0.1, 0.1); for (const [z, y] of [[z0, y0], [z1, yb]]) box(rl, 'iron', x - 0.07, x + 0.07, y - 0.6, y + 2.95, z - 0.07, z + 0.07); };
    for (const s of S2) for (const f of [UPPER, LOWER]) pipe(s * 4.3, f.z + 0.2, f.y, f.z + f.n, f.y - f.n * f.r);
    const wl = (n, k, k2) => { const q = G(n); for (const s of S2) { const cut = (z, y0, y1b, th, kk) => { const N = 6; for (let i = 0; i < N; i++) { const a = 4.35 + (WALL.x + 14 - 4.35) * i / N, b = 4.35 + (WALL.x + 14 - 4.35) * (i + 1) / N, f = Math.max(0, (i - 2) / 6) * (s > 0 ? -0.5 : 0.6); box(q, kk, s * a, s * b, y0, y1b - f, z - th, z); } }; cut(WALL.z1 + 0.35, -14.6, -9.35, 0.8, k); cut(WALL.z2 + 0.3, -17, -13.05, 0.75, k2); } };
    wl('y_walls@now', 'blocks', 'concrete'); wl('y_walls@old', 'stone', 'stone');                        // 1864: rubble in their place, GUESS
    const strip = (n, k, pts, h, off) => { const q = G(n); for (let i = 1; i < pts.length; i++) { const A = pts[i - 1], B2 = pts[i], len = Math.hypot(B2[0] - A[0], B2[1] - A[1]), m = Math.max(1, Math.round(len / 2.5)), W5 = Math.max(1, Math.round(h / 1.6)), nx = -(B2[1] - A[1]) / len, nz = (B2[0] - A[0]) / len; for (let j = 0; j < m; j++) { const c = (f, w) => { const x = A[0] + (B2[0] - A[0]) * f + nx * w, z = A[1] + (B2[1] - A[1]) * f + nz * w; return V(x, groundAt(x, z) + off, z); }; for (let e = -W5; e < W5; e++) { const w0 = h * e / W5, w1 = h * (e + 1) / W5; q.quad(k, [c(j / m, w0), c((j + 1) / m, w0), c((j + 1) / m, w1), c(j / m, w1)], [[0, 0], [1, 0], [1, 1], [0, 1]], Y); } } } };
    strip('y_road', 'road', [[-190, 62], [-91, 57], [-38, 63], [55, 69], [148, 70], [198, 69]], 10, 0.12); strip('y_walk', 'stoneWalk', [[-7.25, 4.2], [7.25, 4.2]], 1.3, 0.06); strip('y_drive@now', 'road', [[-70, 52], [-75, 11], [-96, -10], [-157, -30]], 5, 0.1); strip('y_lane@now', 'road', [[50, 62], [40, 34], [34.5, 6], [33.5, -30], [34, -62]], 4.6, 0.22); strip('y_lot@now', 'gravel', [[34, -61], [28, -114], [-90, -114]], 12, 0.16);
    const s = G('y_sign@now'), sx = -8.6, sz = 28.2, sy = groundAt(sx, sz); slab(s, { front: 'sign', back: 'trim', side: 'trim' }, frameP(V(sx - 1.35, sy + 2.2, sz + 0.08), V(1, 0, 0), Y, V(0, 0, -1)), rect(0, 2.7, 0, 2.7), { w0: 0, w1: 0.16, uv: (q) => [q[0] / 2.7, q[1] / 2.7] }); for (const q of S2) box(s, 'iron', sx + q * 1.4, sx + q * 1.55, sy - 0.5, sy + 5.3, sz - 0.08, sz + 0.08); const lx = -6.2, lz = 23.5, ly = groundAt(lx, lz); box(s, 'iron', lx - 0.09, lx + 0.09, ly - 0.5, ly + 7.4, lz - 0.09, lz + 0.09); s.addBuffer('lampG', new THREE.CylinderGeometry(0.36, 0.26, 0.8, 6), new THREE.Matrix4().makeTranslation(lx, ly + 7.8, lz)); s.addBuffer('iron', new THREE.ConeGeometry(0.46, 0.35, 6), new THREE.Matrix4().makeTranslation(lx, ly + 8.35, lz));
    const b = G('y_bushes@now'), bush = (x, z, r, h) => b.addBuffer('bush', new THREE.SphereGeometry(1, 18, 12).scale(r, h, r), new THREE.Matrix4().makeTranslation(x, groundAt(x, z) + h * 0.35, z)); for (const [x, z, r, h] of [[-13.4, 3.4, 2.5, 2.7], [-0.9, 4.0, 2.6, 2.5], [13.6, 3.6, 2.6, 2.9], [-14.5, 23, 2.8, 3.0], [8.6, 26.6, 2.5, 2.6], [13.4, 26.2, 2.6, 2.7], [18.4, 25.6, 2.8, 3.0]]) bush(x, z, r, h);
  }
  // ---------------- the rooms at the back (NR: the 1970s), a shelter, the house beside: outlines from the map, shapes from one photograph, 3 ft either way
  {
    const g = G('y_rear@now'), w4 = (x0, x1, z0, z1, eave, wins) => { for (const [f, n] of [[wallFrame(x0, z1, x1, z1), 0], [wallFrame(x1, z1, x1, z0), wins[1]], [wallFrame(x1, z0, x0, z0), wins[2]], [wallFrame(x0, z0, x0, z1), wins[3]]]) { slab(g, { front: 'siding', back: 'sheath', side: 'siding' }, f.P, rect(0, f.L, 0.5, eave), { w0: 0, w1: 0.4 }); for (let i = 0; i < n; i++) { const u = f.L * (i + 0.5) / n; bar(g, f.P, u - 1.6, u + 1.6, 4.1, 8.2, -0.08, 0); bar(g, f.P, u - 1.25, u + 1.25, 4.45, 7.85, -0.1, -0.06, 'dark'); bar(g, f.P, u - 1.25, u + 1.25, 6.1, 6.25, -0.14, -0.06); bar(g, f.P, u - 0.05, u + 0.05, 4.45, 7.85, -0.13, -0.06); } } };
    const roof2 = (x0, x1, z0, z1, eave, rise, axis, key = 'siding', oz = 0.9) => { const alongZ = axis === 'z', o = 0.9, zm = (z0 + z1) / 2, xm = (x0 + x1) / 2, h = (alongZ ? x1 - x0 : z1 - z0) / 2, k = rise / h, y0 = eave - o * k; for (const s of S2) { const p = alongZ ? [V(xm + s * (h + o), y0, z0 - o), V(xm + s * (h + o), y0, z1 + oz), V(xm, eave + rise, z1 + oz), V(xm, eave + rise, z0 - o)] : [V(x0 - o, y0, zm + s * (h + o)), V(x1 + o, y0, zm + s * (h + o)), V(x1 + o, eave + rise, zm), V(x0 - o, eave + rise, zm)], N = alongZ ? V(s * k, 1, 0).normalize() : V(0, 1, s * k).normalize(), l = alongZ ? z1 - z0 : x1 - x0, uv = [[0, 0], [l, 0], [l, h * 1.2], [0, h * 1.2]]; g.quad('wingTop', p, uv, N); g.quad('trim', p.map((q) => q.clone().add(V(0, -0.3, 0))), uv, N.clone().negate()); g.beam('trim', p[0].clone().add(V(0, -0.15, 0)), p[1].clone().add(V(0, -0.15, 0)), 0.1, 0.34); for (const [a, b] of [[0, 3], [1, 2]]) g.beam('trim', p[a].clone().add(V(0, -0.17, 0)), p[b].clone().add(V(0, -0.17, 0)), 0.12, 0.42); }
      for (const [a, b] of alongZ ? [[[x1, z0], [x0, z0]], [[x0, z1], [x1, z1]]] : [[[x1, z1], [x1, z0]], [[x0, z0], [x0, z1]]]) { const f = wallFrame(...a, ...b); slab(g, { front: key, back: 'sheath' }, f.P, [[0, eave - 0.01], [f.L, eave - 0.01], [f.L / 2, eave + rise - 0.1]], { w0: 0, w1: 0.3 }); } };
    w4(-10, 18.4, -96, -60, 8.9, [0, 3, 2, 2]); roof2(-10, 18.4, -96, -60, 8.9, 4.6, 'z', 'siding', 0);
    w4(-59, -49, -97, -67, 9.0, [0, 0, 1, 3]); roof2(-59, -49, -97, -67, 9.0, 3.3, 'z'); w4(-41.7, -20.5, -97, -68, 9.0, [0, 0, 2, 0]); roof2(-41.7, -20.5, -97, -68, 9.0, 4.6, 'z');
    w4(-49.2, -41.5, -91, -71, 8.4, [0, 0, 1, 0]); roof2(-54, -33, -91, -71, 8.4, 2.6, 'x'); w4(-20.7, -9.8, -88, -64, 8.4, [0, 0, 1, 0]); roof2(-29, 2, -88, -64, 8.4, 3.6, 'x');
    for (const x of [-77, -66, -55, -46]) for (const z of [-63, -43]) box(g, 'trim', x - 0.25, x + 0.25, groundAt(x, z) - 0.5, 8.4, z - 0.25, z + 0.25); roof2(-78, -45, -64, -42, 8.4, 4.2, 'x', 'siding'); box(g, 'brick', -67.4, -62, 1, 16.5, -42.2, -39.8);
    const hy = groundAt(103, -10) + 0.8; plainHouse(G('y_house'), [89, 117, -28, 6], { y: hy, ground: hy - 3, eave: 13, rise: 7, axis: 'z', stories: 2, wins: 3, ends: 2, keys: { wall: 'siding', roof: 'roofEdge' } });
  }

  // ---------------- meshes, ground, switches
  const parts = meshes(geos, M, root);
  for (const [n, o] of Object.entries(parts)) if (n[0] === 'y') o.userData.noPrint = true;
  for (const n of ['y_road', 'y_walk', 'y_drive@now', 'y_lane@now', 'y_lot@now']) if (parts[n]) parts[n].castShadow = false;
  const land = landMesh(M); root.add(land);
  const when = Object.fromEntries(Object.keys(parts).map((n) => [n, n.split('@')[1]]));
  let cutOn = false;
  const apply = () => {
    const now = st.time === 'now', frame = st.frame === 'on';
    for (const [n, o] of Object.entries(parts)) o.visible = !(n[0] === 'r' && cutOn) && !(n[0] === 'f' && st.furniture === 'off') && (!when[n] || when[n] === st.time) && !(n === 'r_roof' && frame) && !(n === 'r_frame' && !frame);
    M.roofTop.map = now ? T.seams : T.shingles; M.roofTop.color.setHex(now ? 0x85843f : 0xb7a68c); M.roofTop.needsUpdate = true;
    M.roofEdge.color.setHex(now ? 0x35503f : 0x85775f); M.bell.color.setHex(now ? 0x7f8c58 : 0xa39478); M.bell.metalness = now ? 0.1 : 0;
  };

  // ---------------- walking: in by either front door, through beside the pulpit; up either stair to the gallery
  const xe = ST.x0 + 6 * ST.run, zs3 = ST.z - 3 * ST.run, rm = (id, x0, x1, z0, z1, y = 0) => ({ id, r: [x0, x1, z0, z1], y });
  const rooms = [rm('hall', -ST.x0, ST.x0, HZ, UZ), rm('hall2', -xe, xe, HZ, ST.z), rm('room', -IX, IX, IZ, PZ), rm('gal', -IX, IX, IZ, G0.z, 8.3), rm('landR', xe, IX, HZ, zs3 + 0.5, ud.sill), rm('landL', -IX, -xe, HZ, zs3 + 0.5, ud.sill)];
  const links = [['hall', 'hall2', 0, ST.z, 'z', 10], ...S2.map((s) => ['hall2', 'room', s * nd.x, (HZ + PZ) / 2, 'z', 1.25])];
  const stairAt = (s) => (x0, z) => {
    const x = x0 * s; if (x < ST.x0 - 0.1 || x > IX - 0.3 || z > UZ - 0.2 || z < HZ + 0.2) return null;
    if (z > ST.z) { if (x < xe) return z < ST.z + 0.3 ? null : RISE * clamp(Math.floor((x - ST.x0) / ST.run) + 1, 1, 6); return RISE * (7 + clamp(Math.floor(Math.atan2(x - xe, z - ST.z) / (Math.PI / 6)), 0, 2)); }
    return x < xe + 0.3 ? null : RISE * Math.min(ST.n, 10 + Math.floor((ST.z - z) / ST.run));
  };
  const onGal = (x, z) => { const a = Math.abs(x); return a < IX - 0.4 && z > IZ + 0.4 && ((a > G0.x + 0.6 && z < PZ - 0.2) || z < G0.z - 0.6) ? galY(x, z) : (Math.abs(a - ud.x) < 1.1 && z <= HZ + 0.3 && z >= PZ - 0.3) ? ud.sill : null; };
  const zf = (ST.z + UZ) / 2, xf = (xe + IX) / 2;
  const stairs = S2.flatMap((s) => { const n = s > 0 ? 'landR' : 'landL'; return [
    { a: 'hall', b: n, at: stairAt(s), path: [[s * (ST.x0 - 1.2), 0, zf], [s * ST.x0, 0.4, zf], [s * xe, 6 * RISE, zf], [s * xf, 8 * RISE, zf], [s * xf, 9 * RISE, ST.z], [s * xf, ud.sill, zs3], [s * ud.x, ud.sill, HZ + 1]] },
    { a: n, b: 'gal', at: onGal, path: [[s * ud.x, ud.sill, HZ + 0.8], [s * ud.x, ud.sill, PZ - 1.2], [s * 15, galY(15, -30), -30], [s * 15, galY(15, -52), -52]] }]; });
  const blocks = [], refresh = () => {
    blocks.length = 0; for (const [x, z] of [...S2.flatMap((s) => D.col.zs.map((v) => [s * D.col.x, v])), [D.col.mid, D.col.zs[2]]]) blocks.push([x - 0.6, x + 0.6, z - 0.6, z + 0.6, 0]);
    if (st.furniture === 'off') return;
    blocks.push([-2.1, 2.1, -16.5, -13.9, 0], [-2.3, 1.1, -21.1, -18.9, 0], [D.pew.x0, D.pew.x1, -53.8, D.pew.z + 1.4, 0], [-IX, -D.pew.side, -53.8, D.pew.z + 1.4, 0], [D.pew.side, IX, -53.8, D.pew.z - 4.7, 0], [-IX, -10.6, -20.3, -11.5, 0], [11.7, IX, -20.3, -11.5, 0]);
    if (st.time === 'now') blocks.push([12, 17.2, -29, -21.3, 0], [-3.4, 3.4, HZ, HZ + 2.4, 0]);
  };
  const walk = walker({ eye: CONFIG.eye, rooms, links, stairs, blocks, m: 0.5, level: 2.2, raised: () => [[-4.5, 4.5, -17, PZ, D.dais.y, 'room'], [-6.9, 6.9, -20.4, PZ, D.plat.y, 'room']] });
  const setFinish = (n, v) => { st[n] = v; refresh(); apply(); };
  refresh(); apply();
  return { root, parts, materials: M, setFinish, onCut: (on) => { cutOn = on; apply(); }, doors, canStand: walk.canStand, via: walk.via,
    floors: [parts.m_floor, parts.m_platform, parts.m_stair, parts.m_gallery].filter(Boolean), state: st, noGroundPlane: true, groundAt };
}

const area2 = (p) => p.reduce((a, [x, z], i) => { const [u, v] = p[(i + 1) % p.length]; return a + x * v - u * z; }, 0) / 2;

// The ground, with the building's floor left out and lines on both sides of each low wall, so that the drop stays behind its face.
function landMesh(M) {
  const line = (a, b, step, keep) => { const q = []; for (let v = a; v <= b + 1e-6; v += step) q.push(v); for (let k = 1; k <= 14; k++) { const d = (k / 14) ** 2 * 1700; q.push(a - d, b + d); } return [...q.filter((v) => keep.every((w) => Math.abs(v - w) > 0.45)), ...keep].sort((p, r) => p - r); };
  const x0 = HW - 0.4, z0 = -L + 0.4, xs = line(-132, 132, 3, [-x0, -4.06, -4, 4, 4.06, x0]), zs = line(-132, 132, 3, [z0, -0.4, ...[UPPER, LOWER].flatMap((f) => [f.z, f.z + 0.06, f.z + f.n - 0.06, f.z + f.n]), WALL.z1 - 0.12, WALL.z1 + 0.12, WALL.z2 - 0.12, WALL.z2 + 0.12]), pos = [], uv = [], idx = [], W = xs.length;
  for (const z of zs) for (const x of xs) { pos.push(x, groundAt(x, z), z); uv.push(x, z); }
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < W - 1; i++) { const x = (xs[i] + xs[i + 1]) / 2, z = (zs[j] + zs[j + 1]) / 2; if (Math.abs(x) < x0 && z > z0 && z < -0.4) continue; const a = j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, M.grass); m.receiveShadow = true; m.name = 'ground'; return m;
}
