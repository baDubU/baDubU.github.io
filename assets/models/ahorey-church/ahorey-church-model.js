// Ahorey Presbyterian Church, County Armagh, Ireland, where Thomas Campbell was minister from 1798 to 1807: the 3D model, in code.
//
// Units are FEET. x to the right across the front as one faces it (west), y up from the floor, z out of the front (north); the origin is the
// middle of the old front gable. REC: recorded ("thirty by sixty feet", 1913). FIT: worked out from four photographs with the church's
// recorded breadth as the ruler (planning/3d-models/ahorey-richhill/measure_photos.py). IN: the same for three photographs of the inside
// (measure_inside.py). MAP: OpenStreetMap's outline. PHOTO: seen on a photograph. GUESS: no source.
// Two states: "now" (July 2011) and "old" (about 1900, before the tower). See planning/3d-models/ahorey-richhill/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, frameP, archPoly, archBand, PLAN, std, meshes, clamp } from '../kit.js';
import { leafPair, churchPew } from '../frame-church.js';
import { wallFrame, window2, innerCase, singleLeaf, panelLeaf, balustrade, landWithHoles, walker } from '../storeys.js';
import { CAMPBELL_WINDOW } from './campbell-window.js';
import { addFurnitureTextures, furnitureMaterials, place, chair } from '../furniture.js';

export const D = {
  X: 29.9, t: 1.65, foot: 0,                                                // FIT (REC 30); the wall's thickness IN
  eave: 13.6, over: 0.5, ridge: 26.9,                                       // FIT
  oldZ: -55.8,                                                              // IN (the far wall's inner face at 54.1); REC "sixty", the old plate 54 to 56
  step: -51.5, back: -64.1, bay: 17.96, bayEave: 11.2,                      // FIT (MAP 36.7 across, about 58 to the step)
  wins: [-8.96, -21.44, -33.41, -46.45], half: 1.58, v0: 3.77, v1: 11.7, spring: 9.0,   // FIT; the spring PHOTO
  inHalf: 2.35, inTop: 12.5, inSill: 2.9,                                   // IN; the sill GUESS
  oldWin: { v0: 4.2, v1: 9.9 },                                             // FIT (the old plate, brought to the scale of the others)
  hall: { x: -0.92, half: 6.06, z: 10.28, eave: 17.0, ridge: 23.6, win: [1.55, 8.4, 16.9, 14.2] },   // FIT
  porch: { x: -14.97, z: 10.2, eave: 8.35, ridge: 14.5, rz: 4.9, door: [6.66, 1.41, 7.0] },   // FIT
  block: { x1: 13.16, z: 8.21, eave: 8.35, top: 12.2 },                     // FIT; the top PHOTO
  tower: { x0: 5.29, x1: 15.48, z0: -2.51, z1: 7.14, set: 22.2, str: 31.3, top: 33.9, pier: 11.2, in: 0.35, bel: [1.9, 24.7, 28.5], win: [0.92, 13.3, 17.4], door: [2.12, 6.6, 9.4] },   // FIT
  ceil: { x: 9.71, wall: 14.95, flat: 18.1 },                               // IN, brought under the slates
  trusses: [-8, -17.6, -27.2, -37.2, -46.3],                                // IN; the first two GUESS
  aisle: 3.18, pew: { z: -38.2, pitch: 2.62, n: 14, top: 2.95 },            // IN
  gal: { z: -14.17, bottom: 7.75, top: 11.35, floor: 8.2, back: 10.4, post: [3.0, -12.1] },   // IN; the floors GUESS from them
  inner: { x: 0.45, half: 2.0, head: 7.4 }, upper: { x: 0.3, half: 1.85, head: 17.1 }, gabWin: { x: 8.79, half: 1.6, v0: 11.6, v1: 17.3, inHalf: 2.39 },   // IN
  far: { door: 11.53, dh: 1.5, dt: 7.0, half: 8.68, flat: 6.89, r0: 14.9, r1: 16.5, zb: -63.1, bh: 5.2, win: [2.4, 7.3, 16.2] },   // IN; the recess's depth held inside the outer wall
  dais: 2.4,                                                                // IN
  stair: { z: 4.2, x1: 1.2, land: 10.4, foot: 13.2, parY: 11.4, par: [[2.7, 11.4], [11.9, 3.8], [14.6, 4.1]], end: -23.9, endY: 6.3, back: -6.4, door: [-0.9, 1.6, 6.3], side: [-15.6, 0.9, 0.5, 5.4] },   // FIT on the old plate, if it stood out 4.2 ft (then its block ends at the church's corner); how far back the east room ran GUESS
  oldGab: { x: 8.11, half: 1.08, v0: 13.1, v1: 16.8 }, oldUpper: { x: 0, half: 1.5, v0: 10.4, head: 15.9 },   // FIT (the old plate)
  rear: { x0: -20, x1: 19.6, z: -73.8, half: 8.2, eave: 11, ridge: 18.2 },   // FIT (the hall behind: rough, plus or minus 4 ft)
};
const HX = D.X / 2, { t } = D, IX = HX - t, IZ = -t, EZ = D.oldZ + t, K = (D.ridge - D.eave) / (HX + D.over), TOP = (x) => D.ridge - K * Math.abs(x), TH = 0.3;
const Hl = D.hall, HL = Hl.x - Hl.half, HR = Hl.x + Hl.half, HW = 0.95;      // the stair hall's wall: thickness GUESS
const TWx = (D.tower.x0 + D.tower.x1) / 2, TWz = (D.tower.z0 + D.tower.z1) / 2;

export const groundAt = (x, z) => {                                         // FIT: the west side stands a foot and more higher than the floor, the east side does not
  const k = clamp((8 - z) / 24, 0, 1), w = clamp((x - 2) / 12, 0, 1), e = clamp((-z - 5) / 50, 0, 1);
  return 0.02 + (0.4 + 1.0 * k) * w + 0.3 * e * (1 - w) - 0.35 * clamp((z - 14) / 30, 0, 1);
};

export const CONFIG = {
  title: 'Ahorey Church, where Thomas Campbell preached',
  file: 'ahorey-church',
  stl: { scale: 100, header: 'Ahorey Presbyterian Church, County Armagh, 1:100, millimetres' },
  eye: 5.25, ground: 0, center: [0, 0, -26],
  fov: { out: 42, in: 68 }, exposure: { out: 1.0, in: 1.15 },
  fog: [300, 1200],
  sun: { pos: [78, 88, 66], target: [0, 8, -24], box: 62, far: 340, mapSize: 2048, intensity: 2.5 },
  orbit: { min: 24, max: 210, polar: 1.52, low: 4, box: [[-40, -1, -90], [40, 40, 40]], safe: 58, safeY: 12 },
  inLights: [[-6, 12.6, -20, 0xfff4e2, 44], [6, 12.6, -20, 0xfff4e2, 44], [-6, 12.6, -42, 0xfff4e2, 48], [6, 12.6, -42, 0xfff4e2, 48], [0, 13, -59, 0xfff4e2, 34], [0, 15.6, -6, 0xfff4e2, 20], [-1, 14.5, 5, 0xfff4e2, 22], [-12.4, 8, -59.5, 0xfff4e2, 9], [12.4, 8, -59.5, 0xfff4e2, 9]],
  horizon: { hills: 1.2 },
  trees: { n: 14, rMin: 170, rMax: 290, seed: 61, at: [[-30, -118, 'conifer', 1], [-20, -122, 'conifer', 1.1], [-9, -117, 'conifer', 0.95], [2, -121, 'conifer', 1.1], [12, -118, 'conifer', 1], [22, -123, 'conifer', 0.9], [-96, -20, 'broad', 0.9], [-90, 52, 'broad', 0.8]] },
  layers: { plaster: 1, gravel: 1 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: ['r_roof', 'r_ceiling'],
  views: {
    outside: { mode: 'out', pos: [56, 11, 52], target: [2, 13, -14] },
    front: { mode: 'out', pos: [-27, 6, 48], target: [3, 14.5, -2] },
    tower: { mode: 'out', pos: [44, 15, 36], target: [9, 17, 1] },
    yard: { mode: 'out', pos: [-74, 13, 30], target: [-3, 10, -24] },
    inside: { mode: 'in', pos: [0, 0, -17.5], yaw: 0, pitch: 3 },
    pulpit: { mode: 'in', pos: [0, 2.4, -57.3], yaw: 180, pitch: -2 },
    gallery: { mode: 'in', pos: [0, 8.3, -12.2], yaw: 0, pitch: -14 },
    hall: { mode: 'in', pos: [3.5, 0, 1.2], yaw: 143, pitch: 10 },
    plan: { mode: 'out', pos: [0, 92, -27.4], target: [0, 0, -28], cut: true },
  },
  reveal: { time: 'out:56,10,50:-2,11,-12', furniture: 'inside' },
  hint: {},
};

const pointArc = (a, spring, h, n = 10) => {
  const c = (a * a - h * h) / (2 * a), R = a - c, e = Math.atan2(h, -c), r = Array.from({ length: n + 1 }, (_, i) => [c + R * Math.cos(e * i / n), spring + R * Math.sin(e * i / n)]);
  return [...r, ...r.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
};
const at = (pts, u) => pts.map(([a, b]) => [a + u, b]);
const pointed = (half, v0, v1, spring) => archPoly(pointArc(half, spring, v1 - spring), half, v0);

function canvasTexture(w, h, draw, rep = null) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 8;
  if (rep) { T.wrapS = T.wrapT = THREE.RepeatWrapping; T.repeat.set(1 / rep[0], 1 / rep[1]); }
  return T;
}
// roughcast: pebbles thrown into wet lime (PHOTO); slates ten inches wide, lichen on the bottom courses (PHOTO); hall tiles (PHOTO)
const rand = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const roughcast = () => canvasTexture(512, 512, (x, w, h) => {
  const r = rand(77); x.fillStyle = '#b4b5b1'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const v = 120 + r() * 100 | 0, s = 1.5 + r() * 3; x.fillStyle = `rgba(${v},${v + 1},${v - 3},.55)`; x.beginPath(); x.ellipse(r() * w, r() * h, s, s * 0.75, r() * 3, 0, 7); x.fill(); }
}, [4, 4]);
const limed = () => canvasTexture(512, 512, (x, w, h) => {
  const r = rand(53), wrap = (X, Yy, a, b, c) => { x.fillStyle = c; for (const i of [-w, 0, w]) for (const j of [-h, 0, h]) { x.beginPath(); x.ellipse(X + i, Yy + j, a, b, 0, 0, 7); x.fill(); } };
  x.fillStyle = '#efede5'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) wrap(r() * w, r() * h, 26 + r() * 40, 14 + r() * 22, r() < 0.5 ? 'rgba(255,255,252,.16)' : 'rgba(190,184,168,.10)');
  for (let i = 0; i < 5200; i++) { const v = 205 + r() * 50 | 0; x.fillStyle = `rgba(${v},${v - 1},${v - 8},.5)`; x.beginPath(); x.ellipse(r() * w, r() * h, 1 + r() * 2.4, 1 + r() * 1.6, r() * 3, 0, 7); x.fill(); }
}, [6, 6]);
const slates = () => canvasTexture(512, 512, (x, w, h) => {
  const r = rand(31), n = 8, cw = w / 8; x.fillStyle = '#6f7478'; x.fillRect(0, 0, w, h);
  for (let j = 0; j < n; j++) for (let i = -1; i < 9; i++) {
    const v = 124 + r() * 22 | 0, X = i * cw + (j % 2) * cw / 2, Yy = j * h / n; x.fillStyle = `rgb(${v},${v + 1},${v + 4})`; x.fillRect(X + 1, Yy, cw - 2, h / n - 2);
    x.fillStyle = 'rgba(25,28,32,.75)'; x.fillRect(X, Yy + h / n - 3, cw, 3); x.fillRect(X, Yy, 1.6, h / n);
    if (r() < 0.2) { x.fillStyle = 'rgba(205,205,190,.25)'; x.beginPath(); x.ellipse(X + r() * cw, Yy + r() * h / n, 8 * r() + 3, 5, 0, 0, 7); x.fill(); }
  }
}, [8, 7]);
const tiles = () => canvasTexture(512, 512, (x, w) => {
  const s = w / 4, dm = (cx, cy, a, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(cx, cy - a); x.lineTo(cx + a, cy); x.lineTo(cx, cy + a); x.lineTo(cx - a, cy); x.fill(); };
  x.fillStyle = '#8c3f2d'; x.fillRect(0, 0, w, w);
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { dm(i * s, j * s, s * 0.46, '#c9b78d'); dm(i * s, j * s, s * 0.26, '#3c4a63'); dm((i + 0.5) * s, (j + 0.5) * s, s * 0.2, '#d8cba6'); }
  x.strokeStyle = 'rgba(30,20,15,.5)'; x.lineWidth = 2; for (let i = -4; i <= 8; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s + w, w); x.moveTo(i * s, w); x.lineTo(i * s + w, 0); x.stroke(); }
}, [3, 3]);
const leaded = () => canvasTexture(256, 1024, (x, w, h) => {                // coloured glass: borders and quarries only, the pictures are not copied (PHOTO, simplified)
  const r = rand(5), pal = ['#d9b24c', '#a8323a', '#2f5d8c', '#3f7d58', '#e7e3c8', '#cfd9d2', '#9fc3c9', '#e9e6d4'];
  x.fillStyle = '#dfe5dc'; x.fillRect(0, 0, w, h);
  for (let j = 0; j < 32; j++) for (const i of [0, 7]) { x.fillStyle = pal[(j * 3 + i) % 4 | 0]; x.fillRect(i * 32, j * 32, 32, 32); }
  for (let j = 0; j < 22; j++) for (let i = 1; i < 7; i++) { x.fillStyle = r() < 0.16 ? pal[r() * 8 | 0] : pal[4 + r() * 4 | 0]; x.fillRect(i * 32, j * 47, 32, 47); }
  x.fillStyle = '#b23a38'; x.beginPath(); x.ellipse(w / 2, h * 0.42, 52, 70, 0, 0, 7); x.fill(); x.fillStyle = '#e9d9a0'; x.fillRect(w / 2 - 24, h * 0.42 - 30, 48, 60);
  x.strokeStyle = '#1d1d1f'; x.lineWidth = 4; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, h); x.stroke(); } for (let j = 0; j <= 22; j++) { x.beginPath(); x.moveTo(0, j * 47); x.lineTo(w, j * 47); x.stroke(); }
});
const fanlight = () => canvasTexture(512, 360, (x, w, h) => {              // the words over the tower door: dark letters on white strips (PHOTO ahorey07)
  x.fillStyle = '#2a302f'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle';
  const strip = (s, cx, cy, len, ht, turn) => { x.save(); x.translate(cx, cy); x.rotate(turn * Math.PI / 180); x.fillStyle = '#cfdcd6'; x.fillRect(-len / 2, -ht / 2, len, ht); x.fillStyle = '#1d2624'; x.font = `bold ${Math.round(ht * 0.92)}px Arial, sans-serif`; x.fillText(s, 0, 2, len - 8); x.restore(); };
  strip('THOMAS', 170, 148, 226, 50, -41); strip('CAMPBELL', 342, 148, 226, 50, 41); strip('1973', 256, 208, 112, 38, 0); strip('MEMORIAL TOWER', 256, 290, 352, 42, 0);
});

// the Campbell window's glass: plain coloured panes until the photograph has been read from its data, then the photograph
const campbell = { map: null, changed: null };
function campbellGlass() {
  const base = leaded(), c = base.image; campbell.map = base;
  const im = new Image(); im.onload = () => { c.width = 336; c.height = 912; c.getContext('2d').drawImage(im, 0, 0); base.dispose(); base.needsUpdate = true; if (campbell.changed) campbell.changed(); }; im.src = CAMPBELL_WINDOW;
}

function makeMaterials(T) {
  campbellGlass();
  addFurnitureTextures(T);
  return {
    ...furnitureMaterials(T),
    harl: std({ map: roughcast(), color: 0xc2c0ba, roughness: 1 }),         // grey roughcast, today (PHOTO)
    lime: std({ map: limed(), color: 0xffffff, roughness: 0.97 }),            // white walls, about 1900 (PHOTO); the rough limewash GUESS
    smooth: std({ color: 0xa9a7a1, roughness: 0.92 }),                       // smooth cement bands, quoins and hoods, today
    slate: std({ map: slates(), color: 0xd0c7ba, roughness: 0.75 }),
    gutter: std({ color: 0x1c1d1f, roughness: 0.5 }),
    sheath: std({ map: T.boards, color: 0x8d7a64, roughness: 0.95 }),
    plaster: std({ map: T.plaster, color: 0xf3f0e6, roughness: 0.94 }),
    trim: std({ color: 0xf0ede4, roughness: 0.65 }),
    brown: std({ color: 0x4a2b22, roughness: 0.6 }),                         // the window frames and doors (PHOTO)
    door: std({ color: 0x4f211d, roughness: 0.55 }),
    redDoor: std({ color: 0x7d2a24, roughness: 0.6 }),
    louvre: std({ color: 0x33201d, roughness: 0.85 }),
    dark: std({ color: 0x23282b, roughness: 0.3 }),
    ceil: std({ map: T.boards, color: 0x75503c, roughness: 0.6 }),           // varnished boards (PHOTO)
    rib: std({ color: 0x3a241c, roughness: 0.5 }),
    pew: std({ map: T.fuGrain, color: 0x6e3f27, roughness: 0.42 }),
    oak: std({ map: T.fuGrain, color: 0xb98148, roughness: 0.45 }),
    carpet: std({ color: 0x1b4780, roughness: 1 }),
    cushion: std({ color: 0x3f7f9f, roughness: 0.95 }),
    tile: std({ map: tiles(), roughness: 0.6 }),
    floor: std({ map: T.floorPine, color: 0x9c7a56, roughness: 0.75 }),
    pipe: std({ color: 0x9a6a3c, roughness: 0.35, metalness: 0.4 }),
    marble: std({ color: 0xeeece4, roughness: 0.4 }),
    slab: std({ color: 0x3b3f42, roughness: 0.6 }),
    stone: std({ map: T.stone, color: 0xb9b6ab, roughness: 0.95 }),
    step: std({ map: T.stone, color: 0x77756e, roughness: 0.95 }),             // dark against the white wall (PHOTO)
    grave: std({ color: 0x8d8f8c, roughness: 0.9 }),
    graveDark: std({ color: 0x1c1d20, roughness: 0.25 }),
    gravel: std({ color: 0xd5d3cb, roughness: 1 }),
    under: std({ color: 0x2a2621, roughness: 1 }),
    knob: std({ color: 0xb08d4a, roughness: 0.35, metalness: 0.6 }),
    shade: std({ color: 0xf5f3ea, roughness: 0.4, emissive: 0x55534a }),
    glass: std({ color: 0xbdd0d6, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    oldglass: std({ color: 0x51605f, transparent: true, opacity: 0.5, roughness: 0.08, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }),
    leaded: std({ map: leaded(), transparent: true, opacity: 0.94, roughness: 0.25, side: THREE.DoubleSide, emissive: 0x3a3a34 }),
    campbell: std({ map: campbell.map, emissiveMap: campbell.map, emissive: 0x9a9a92, roughness: 0.3, side: THREE.DoubleSide }),
    fan: std({ map: fanlight(), roughness: 0.3 }),
    tar: std({ color: 0x6d6f70, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -12 }),
    grass: std({ map: T.grass, color: 0xeaffd8, roughness: 1 }),
  };
}

export function build(T) {
  const M = makeMaterials(T), root = new THREE.Group(); root.name = 'Ahorey';
  const geos = {}, G = (n) => geos[n] || (geos[n] = new Geo()), S = (p, tag = '') => (n) => G(p + n + tag);
  // parts: m_ the church, mf_ its furniture, r_ what the roof carries, b_ below the floor, y_ round about; after an @, the state they belong to
  const st = { time: 'now', furniture: 'on' }, doors = [];
  const bx = (g, P, a, b, c, d, w0, w1, k = 'trim') => slab(g, { front: k }, P, rect(Math.min(a, b), Math.max(a, b), c, d), { w0, w1 });
  // the slanting sides of a window opening, from the glass to the room: two outlines with the same number of points
  const splay = (g, P, A, B, w0, w1, key = 'plaster') => A.forEach((p, i) => { const j = (i + 1) % A.length; g.quad(key, [P(p[0], p[1], w0), P(A[j][0], A[j][1], w0), P(B[j][0], B[j][1], w1), P(B[i][0], B[i][1], w1)], [[0, 0], [1, 0], [1, 1], [0, 1]]); });

  // in the print the wall is one solid from the outside to the plaster, its window openings square-sided (T-45): the plaster and the slanted sides on the
  // page are sheets with a hollow behind them, and are left out
  const solidLining = (tag, P, outline, holes) => slab(G('m_lining@' + tag + ' (print)'), { front: 'plaster' }, P, outline, { holes, w0: 1.04, w1: t });

  // ---------------- one pointed window of today: brown frame, hood mould and sill of smooth cement (PHOTO)
  const lancet = (gt, gl, P, u, half, v0, v1, spring, { w = 0.95, hood = 0.5, glass = 'glass', sill = true, bars = 3 } = {}) => {
    const o = pointArc(half, spring, v1 - spring), i = pointArc(half - 0.16, spring, v1 - spring - 0.22);
    slab(gt, { front: 'brown' }, P, at(archBand(o, i, half, half - 0.16, v0, true), u), { w0: w - 0.1, w1: w + 0.05 }); bx(gt, P, u - half, u + half, v0, v0 + 0.16, w - 0.1, w + 0.05, 'brown');
    for (let k = 1; k < bars; k++) bx(gt, P, u - half + 0.05, u + half - 0.05, v0 + (spring - v0) * k / (bars - 1) - 0.04, v0 + (spring - v0) * k / (bars - 1) + 0.04, w - 0.06, w + 0.02, 'brown');
    slab(gl, { front: glass }, P, at(archPoly(i, half - 0.16, v0 + 0.1), u), { w0: w - 0.01, w1: w, back: false, sides: false, uv: ([a, b]) => [(glass === 'campbell' ? u + half - a : a - u + half) / (2 * half), (b - v0) / (v1 - v0)] });
    if (hood) {
      slab(gt, { front: 'smooth' }, P, at(archBand(pointArc(half + hood, spring, v1 - spring + hood * 1.25), o, half + hood, half, v0, true), u), { w0: -0.06, w1: 0 });
      slab(gt, { front: 'smooth' }, P, at(archBand(pointArc(half + hood + 0.16, spring, v1 - spring + hood * 1.25 + 0.2), pointArc(half + hood - 0.02, spring, v1 - spring + hood * 1.25 - 0.02), half + hood + 0.16, half + hood - 0.02, spring - 0.3, true), u), { w0: -0.2, w1: 0 });
      for (const s of [-1, 1]) bx(gt, P, u + s * (half + hood - 0.08), u + s * (half + hood + 0.28), spring - 0.6, spring - 0.28, -0.22, 0, 'smooth');
    }
    if (sill) bx(gt, P, u - half - hood - 0.1, u + half + hood + 0.1, v0 - 0.36, v0, -0.26, 0.9, 'smooth');
  };
  const quoins = (g, P, u, s, y0, y1, w = -0.05) => { for (let y = y0, i = 0; y < y1 - 0.2; y += 1.05, i++) bx(g, P, u, u + s * (i % 2 ? 0.85 : 1.45), y, Math.min(y + 1.05, y1), w, 0, 'smooth'); };
  const gutter = (g, a, b) => { g.beam('gutter', a, b, 0.36, 0.3); };
  const spout = (g, x, z, y0, y1) => { g.addBuffer('gutter', new THREE.CylinderGeometry(0.13, 0.13, y1 - y0, 10), new THREE.Matrix4().makeTranslation(x, (y0 + y1) / 2, z)); g.box('gutter', [x - 0.24, y1 - 0.5, z - 0.24], [x + 0.24, y1, z + 0.24]); };
  // a slated slope with boards under it: four corners, the weather side up
  const slope = (g, q, key = 'slate', th = TH) => {
    const n = q[1].clone().sub(q[0]).cross(q[q.length - 1].clone().sub(q[0])).normalize(); if (n.y < 0) n.negate();
    const a = q[1].clone().sub(q[0]).normalize(), b = n.clone().cross(a); if (b.y < 0) b.negate(); const uv = q.map((p) => { const d = p.clone().sub(q[0]); return [d.dot(a), d.dot(b)]; }), low = q.map((p) => p.clone().addScaledVector(n, -th));
    for (let i = 1; i < q.length - 1; i++) { g.tri(key, [q[0], q[i], q[i + 1]], [uv[0], uv[i], uv[i + 1]], n); g.tri('sheath', [low[0], low[i], low[i + 1]], [uv[0], uv[i], uv[i + 1]], n.clone().negate()); }
    q.forEach((p, i) => { const j = (i + 1) % q.length, o = q[j].clone().sub(p).cross(n).normalize(), c = q.reduce((s, v) => s.add(v), V(0, 0, 0)).multiplyScalar(1 / q.length); if (o.dot(p.clone().sub(c)) < 0) o.negate(); g.quad('gutter', [p, q[j], low[j], low[i]], [[0, 0], [1, 0], [1, 1], [0, 1]], o); });
  };

  // ================ the nave: its walls are the same in both states, their openings are not
  const sideU = (k, z) => (k === 'w' ? -z : z - D.oldZ), wallOf = { w: wallFrame(HX, 0, HX, D.oldZ), e: wallFrame(-HX, D.oldZ, -HX, 0) };
  for (const k of ['w', 'e']) {
    const { P } = wallOf[k], us = D.wins.map((z) => sideU(k, z)), L = -D.oldZ, yT = TOP(HX) - 0.15;
    const now = (u) => at(pointed(D.half, D.v0, D.v1, D.spring), u), inN = (u) => at(pointed(D.inHalf, D.inSill, D.inTop, D.spring + 0.1), u);
    const old = (u) => rect(u - D.half, u + D.half, D.oldWin.v0, D.oldWin.v1), inO = (u) => rect(u - D.inHalf, u + D.inHalf, D.inSill + 0.6, D.oldWin.v1 + 0.5);
    slab(G('m_walls@now'), { front: 'harl', back: 'harl', side: 'harl', hole: 'smooth' }, P, rect(0, L, -1.5, yT), { holes: us.map(now), w0: 0, w1: 1.05 });
    slab(G('m_walls@old'), { front: 'lime', back: 'lime', side: 'lime', hole: 'lime' }, P, rect(0, L, -1.5, yT), { holes: us.map(old), w0: 0, w1: 1.05 });
    for (const [tag, A, B] of [['now', now, inN], ['old', old, inO]]) {
      const g = G('m_lining@' + tag); slab(g, { front: 'plaster' }, P, rect(t, L - t, 0, D.ceil.wall + 0.1), { holes: us.map(B), w0: t - 0.06, w1: t, front: false });
      solidLining(tag, P, rect(0, L, 0, D.ceil.wall + 0.1), us.map(B));
      for (const u of us) splay(g, P, A(u), B(u), 1.05, t);
    }
    us.forEach((u, i) => {
      lancet(G('m_trim@now'), G('m_glass@now'), P, u, D.half, D.v0, D.v1, D.spring, { glass: (k === 'e' ? ['glass', 'leaded', 'leaded', 'campbell'] : ['glass', 'glass', 'leaded', 'glass'])[i], bars: k === 'e' && i === 3 ? 0 : 3 });   // which windows have coloured glass: PHOTO; the Campbell window's border and bars match the east window nearest the pulpit (photograph ahorey13)
      window2(S('m_', '@old'), P, u, 1.05, { half: D.half, v0: D.oldWin.v0, v1: D.oldWin.v1, cols: 3, rows: 2, casing: 0, cap: 0, sill: 0.2, depth: 0.3, inside: false, glass: 'oldglass' });
    });
    const a = k === 'w' ? -D.tower.z0 : sideU(k, D.step), b = k === 'w' ? -D.step : L; bx(G('m_trim@now'), P, a, b, -1.5, k === 'w' ? 2.0 : 1.15, -0.1, 0, 'smooth');
  }

  // ---------------- the front wall of the nave (today mostly hidden behind the stair hall and the tower)
  {
    const { P } = wallFrame(-HX, 0, HX, 0), U = (x) => x + HX, I = D.inner, Q = D.upper, W = D.gabWin, R = [[0, -1.5], [D.X, -1.5], [D.X, TOP(HX) - 0.15], [U(0), D.ridge - 0.15], [0, TOP(HX) - 0.15]];
    const lower = rect(U(I.x - I.half), U(I.x + I.half), 0, I.head), upN = rect(U(Q.x - Q.half), U(Q.x + Q.half), D.gal.back, Q.head), sp = 14.6, hole = (x) => at(pointed(W.half, W.v0, W.v1, sp), U(x)), inh = (x) => at(pointed(W.inHalf, W.v0 - 0.2, W.v1 + 0.5, sp + 0.1), U(x));
    const g = G('m_front@now'); slab(g, { front: 'harl', back: 'harl', side: 'harl', hole: 'smooth' }, P, R, { holes: [lower, upN, hole(-W.x), hole(W.x)], w0: 0, w1: 1.05 });
    const ceil = [[t, 0], [D.X - t, 0], [D.X - t, D.ceil.wall], [U(D.ceil.x), D.ceil.flat], [U(-D.ceil.x), D.ceil.flat], [t, D.ceil.wall]];
    slab(G('m_lining@now'), { front: 'plaster', hole: 'plaster' }, P, ceil, { holes: [lower, upN, inh(-W.x), inh(W.x)], w0: t - 0.06, w1: t, front: false });
    solidLining('now', P, ceil, [lower, upN, inh(-W.x), inh(W.x)]);
    for (const h of [lower, upN]) splay(G('m_lining@now'), P, h, h, 1.05, t);
    for (const s of [-1, 1]) { splay(G('m_lining@now'), P, hole(s * W.x), inh(s * W.x), 1.05, t); lancet(G('m_trim@now'), G('m_glass@now'), P, U(s * W.x), W.half, W.v0, W.v1, sp, { glass: s > 0 ? 'leaded' : 'glass', hood: s > 0 ? 0 : 0.4 }); }
    for (const [d, v0, v1] of [[I, 0, I.head], [Q, D.gal.back, Q.head]]) for (const s of [-1, 1]) { bx(G('m_trim@now'), P, U(d.x + s * d.half), U(d.x + s * (d.half + 0.35)), v0, v1 + 0.35, t, t + 0.07, 'brown'); if (s > 0) bx(G('m_trim@now'), P, U(d.x - d.half), U(d.x + d.half), v1, v1 + 0.35, t, t + 0.07, 'brown'); }
    // about 1900: the plain gable, a little sash window each side of the gallery's outer door (the old plate)
    const O = D.oldGab, OU = D.oldUpper, sh = (x) => rect(U(x - O.half), U(x + O.half), O.v0, O.v1), si = (x) => rect(U(x - O.half - 0.6), U(x + O.half + 0.6), O.v0 - 0.3, O.v1 + 0.35), up = rect(U(OU.x - OU.half), U(OU.x + OU.half), OU.v0, OU.head), low = rect(U(I.x - 1.65), U(I.x + 1.65), 0, 6.4);
    slab(G('m_walls@old'), { front: 'lime', back: 'lime', side: 'lime', hole: 'lime' }, P, R, { holes: [low, up, sh(-O.x), sh(O.x)], w0: 0, w1: 1.05 });
    slab(G('m_lining@old'), { front: 'plaster', hole: 'plaster' }, P, ceil, { holes: [low, up, si(-O.x), si(O.x)], w0: t - 0.06, w1: t, front: false });
    solidLining('old', P, ceil, [low, up, si(-O.x), si(O.x)]);
    for (const h of [low, up]) splay(G('m_lining@old'), P, h, h, 1.05, t);
    for (const s of [-1, 1]) { splay(G('m_lining@old'), P, sh(s * O.x), si(s * O.x), 1.05, t); window2(S('m_', '@old'), P, U(s * O.x), 1.05, { half: O.half, v0: O.v0, v1: O.v1, cols: 2, rows: 2, casing: 0, cap: 0, sill: 0.16, depth: 0.3, inside: false, glass: 'oldglass' }); }
    const ud = G('m_trim@old'); bx(ud, P, U(OU.x - OU.half), U(OU.x + OU.half), OU.v0, OU.head, 0.55, 0.7, 'door'); for (const x of [-0.75, 0, 0.75]) bx(ud, P, U(OU.x + x) - 0.02, U(OU.x + x) + 0.02, OU.v0, OU.head, 0.53, 0.55, 'under');
  }

  // ---------------- the far end. Today: a wide recess for the pulpit with a door each side, in an extension; about 1900 a plain wall (GUESS)
  {
    const F = D.far, { P } = wallFrame(HX, D.oldZ, -HX, D.oldZ), U = (x) => HX - x, yT = TOP(HX) - 0.15;
    const full = (a, b) => [[a, 0], [D.X - a, 0], [D.X - a, D.ceil.wall], [U(-D.ceil.x), b], [U(D.ceil.x), b], [a, D.ceil.wall]];
    const gabR = [[0, -1.5], [D.X, -1.5], [D.X, yT], [U(0), D.ridge - 0.15], [0, yT]];
    slab(G('m_walls@old'), { front: 'lime', back: 'lime', side: 'lime' }, P, gabR, { w0: 0, w1: 1.05 });
    slab(G('m_lining@old'), { front: 'plaster' }, P, full(t, D.ceil.flat), { w0: t - 0.06, w1: t, front: false });
    solidLining('old', P, full(t, D.ceil.flat), []);
    const rec = [[U(F.half), D.dais - 0.03], [U(-F.half), D.dais - 0.03], [U(-F.half), F.r0], [U(-F.flat), F.r1], [U(F.flat), F.r1], [U(F.half), F.r0]], dr = [1, -1].map((s) => rect(U(s * F.door) - F.dh, U(s * F.door) + F.dh, 0, F.dt));
    slab(G('m_inner@now'), { front: 'plaster', hole: 'plaster' }, P, full(t, D.ceil.flat), { holes: [rec, ...dr], w0: 0.65, w1: t });
    for (const s of [1, -1]) innerCase(G('m_trim@now'), (u, v, w) => P(u, v, w + 1.15), U(s * F.door), F.dh, 0, F.dt, 0.5, 0.28, 'brown');
    // the recess: canted sides, flat top, a pointed window in the back wall (IN)
    const g = G('m_inner@now'), z0 = D.oldZ + 0.65, q = (a, b, c, d, n) => g.quad('plaster', [a, b, c, d], [[0, 0], [8, 0], [8, 14], [0, 14]], n), b1 = F.r1;
    for (const s of [1, -1]) { q(V(s * F.half, D.dais, z0), V(s * F.bh, D.dais, F.zb), V(s * F.bh, b1, F.zb), V(s * F.half, b1, z0), V(-s, 0, 0.35).normalize()); }
    q(V(-F.half, b1, z0), V(F.half, b1, z0), V(F.bh, b1, F.zb), V(-F.bh, b1, F.zb), V(0, -1, 0));
    const B = frameP(V(F.bh, 0, F.zb), V(-1, 0, 0), Y, V(0, 0, 1)), [wh, w0, w1] = F.win; slab(g, { front: 'plaster', hole: 'plaster' }, B, rect(0, 2 * F.bh, D.dais, b1), { holes: [at(pointed(wh + 0.3, w0 - 0.2, w1 + 0.05, 12.6), F.bh)], w0: -0.05, w1: 0, front: false });
    // a pointed frame with organ pipes on each canted side, flat cases of pipes over the doors, a hymn board (IN)
    const og = G('mf_organ@now'), pipes = (P2, u, n, w, y0, h) => { for (let i = 0; i < n; i++) { const k = 1 - Math.abs(i - (n - 1) / 2) / n, r = w / n * 0.42, c = P2(u - w / 2 + (i + 0.5) * w / n, y0 + h * k / 2, 0.22); og.addBuffer('pipe', new THREE.CylinderGeometry(r, r, h * k, 10), new THREE.Matrix4().makeTranslation(c.x, c.y, c.z)); } };
    for (const s of [1, -1]) {
      const a = V(s * F.half, 0, z0), b = V(s * F.bh, 0, F.zb), d = b.clone().sub(a), L = d.length(); d.normalize(); const n = V(-d.z, 0, d.x); if (n.x * s > 0) n.negate(); const C = frameP(a, d, Y, n);
      slab(og, { front: 'brown' }, C, at(archBand(pointArc(1.75, 12.2, 3.1), pointArc(1.58, 12.2, 2.9), 1.75, 1.58, 8.2, true), L * 0.5), { w0: 0, w1: 0.16 }); bx(og, C, L * 0.5 - 1.9, L * 0.5 + 1.9, 7.9, 8.25, 0, 0.5, 'oak'); pipes(C, L * 0.5 + 0.3, 5, 1.1, 8.3, 7.2);
      const E = frameP(V(s * 11.4, 0, EZ), V(1, 0, 0), Y, V(0, 0, 1)); bx(og, E, -1.3, 1.3, 8.1, 9.0, 0, 0.5, 'pew'); for (const x of [-1.25, 1.15]) bx(og, E, x, x + 0.1, 8.1, 11.2, 0, 0.45, 'pew'); pipes(E, 0, 9, 2.2, 9.0, 5.4);
      const H = frameP(V(s * 9.35, 0, EZ), V(1, 0, 0), Y, V(0, 0, 1)); bx(og, H, -0.55, 0.55, 8.3, 11.0, 0, 0.1, 'pew'); for (const y of [8.7, 9.4, 10.1]) bx(og, H, -0.3, 0.3, y, y + 0.4, 0.1, 0.12, 'marble');
    }
    // the extension's outer walls: both sides step out three feet, the roof carried down over them (FIT, MAP)
    const W = wallFrame(D.bay, D.step, D.bay, D.back), E = wallFrame(-D.bay, D.back, -D.bay, D.step), R = wallFrame(D.bay, D.back, -D.bay, D.back), gw = G('m_bays@now'), gt = G('m_trim@now'), y1 = TOP(D.bay) - 0.15, th = 1.0;
    const wd = 7.4, wz = 1.6, wh2 = 1.25, west = at(pointed(wh2, 0.9, 9.6, 7.4), wd), east = rect(W.L - 7.6, W.L - 4.8, 0.2, 7.2);
    slab(gw, { front: 'harl', back: 'plaster', side: 'harl', hole: 'smooth' }, W.P, rect(0, W.L, -1.5, y1), { holes: [west], w0: 0, w1: th });
    slab(gw, { front: 'harl', back: 'plaster', side: 'harl', hole: 'smooth' }, E.P, rect(0, E.L, -1.5, y1), { holes: [east], w0: 0, w1: th }); void wz;
    slab(gt, { front: 'brown' }, W.P, at(pointed(wh2, 0.9, 9.6, 7.4), wd), { w0: 0.4, w1: 0.5 }); bx(gt, W.P, wd - wh2, wd + wh2, 0.9, 7.2, 0.32, 0.4, 'door'); slab(gt, { front: 'marble' }, W.P, at(archPoly(pointArc(wh2 - 0.2, 7.5, 1.8), wh2 - 0.2, 7.35), wd), { w0: 0.36, w1: 0.4 });
    slab(gt, { front: 'smooth' }, W.P, at(archBand(pointArc(wh2 + 0.45, 7.4, 2.75), pointArc(wh2, 7.4, 2.2), wh2 + 0.45, wh2, 0.9, true), wd), { w0: -0.12, w1: 0 });
    bx(gt, E.P, W.L - 7.6, W.L - 4.8, 0.2, 7.2, 0.35, 0.5, 'redDoor'); bx(gt, E.P, W.L - 7.9, W.L - 4.5, 7.2, 7.5, -0.06, 0.4, 'smooth');
    for (const s of [1, -1]) { const N = wallFrame(...(s > 0 ? [HX - 0.02, D.step, D.bay, D.step] : [-D.bay, D.step, -HX + 0.02, D.step])); slab(gw, { front: 'harl', back: 'plaster', side: 'harl' }, N.P, [[0, -1.5], [N.L, -1.5], [N.L, TOP(s > 0 ? D.bay : HX) - 0.15], [0, TOP(s > 0 ? HX : D.bay) - 0.15]], { w0: 0, w1: th }); bx(gt, N.P, 0, N.L, -1.5, s > 0 ? 2.0 : 1.3, -0.1, 0, 'smooth'); }
    const Ur = (x) => D.bay - x, bw = [[0, -1.5], [2 * D.bay, -1.5], [2 * D.bay, y1], [Ur(0), D.ridge - 0.15], [0, y1]];
    slab(gw, { front: 'harl', back: 'plaster', side: 'harl', hole: 'smooth' }, R.P, bw, { holes: [at(pointed(wh, w0, w1, 12.6), Ur(0)), ...[-13, 13].map((x) => rect(Ur(x) - 1.2, Ur(x) + 1.2, 3.4, 6.4))], w0: 0, w1: th });
    lancet(gt, G('m_glass@now'), R.P, Ur(0), wh, w0, w1, 12.6, { w: 0.6 });
    for (const x of [-13, 13]) window2(S('m_', '@now'), R.P, Ur(x), th, { half: 1.2, v0: 3.4, v1: 6.4, cols: 2, rows: 1, casing: 0, cap: 0, sill: 0.2, depth: 0.4 });
    for (const [f, a] of [[W, 2.0], [E, 1.3], [R, 1.7]]) { bx(gt, f.P, 0, f === W ? wd - wh2 - 0.4 : f === E ? f.L - 7.6 : f.L, -1.5, a, -0.1, 0, 'smooth'); if (f !== R) bx(gt, f.P, f === W ? wd + wh2 + 0.4 : f.L - 4.8, f.L, -1.5, a, -0.1, 0, 'smooth'); quoins(gt, f.P, 0, 1, a, y1); quoins(gt, f.P, f.L, -1, a, y1); }
    // the little rooms behind the two doors
    for (const s of [1, -1]) { const x0 = 9.4, x1 = D.bay - th, z1 = D.oldZ + 0.65, z2 = D.back + th, gi = G('m_inner@now'); g.box('floor', [Math.min(s * x0, s * x1), -0.1, z2], [Math.max(s * x0, s * x1), 0, z1]); gi.box('plaster', [Math.min(s * x0, s * x1), 10.0, z2], [Math.max(s * x0, s * x1), 10.15, z1]); gi.box('plaster', [Math.min(s * (x0 - 0.2), s * x0), 0, z2], [Math.max(s * (x0 - 0.2), s * x0), 10, z1]); }
    slab(gi2(), { front: 'under', back: 'carpet', side: 'carpet' }, PLAN, [[-F.half, z0], [F.half, z0], [F.bh, F.zb], [-F.bh, F.zb]], { w0: D.dais - 0.15, w1: D.dais });
  }
  function gi2() { return G('m_floor@now'); }

  // ---------------- roof: slates; today coped gables, about 1900 the slates running to the gable's edge (the old plate)
  {
    const ye = TOP(HX + D.over), xe = HX + D.over, xb = D.bay + D.over, yb = TOP(xb);
    for (const s of [1, -1]) {
      const g = G('r_roof@now'), cp = G('r_cope@now');
      slope(g, [V(s * xe, ye, -0.9), V(s * xe, ye, D.step), V(0, D.ridge, D.step), V(0, D.ridge, -0.9)]); slope(g, [V(s * xb, yb, D.step - 0.0), V(s * xb, yb, D.back + 0.9), V(0, D.ridge, D.back + 0.9), V(0, D.ridge, D.step)]);
      gutter(g, V(s * (xe + 0.14), ye - 0.16, s > 0 ? D.tower.z0 : 0), V(s * (xe + 0.14), ye - 0.16, D.step)); gutter(g, V(s * (xb + 0.14), yb - 0.16, D.step), V(s * (xb + 0.14), yb - 0.16, D.back));
      for (const [z, x] of [[-0.45, HX + 0.2], [D.back + 0.45, D.bay + 0.2]]) {   // coping, with a block at the foot and one like a little gable at the top (PHOTO)
        if (z > -1 && s > 0) cp.beam('smooth', V(D.tower.x0, TOP(D.tower.x0) + 0.28, z), V(0, D.ridge + 0.28, z), 1.15, 0.6); else cp.beam('smooth', V(s * x, TOP(x) + 0.28, z), V(0, D.ridge + 0.28, z), 1.15, 0.6);
        if (!(z > -1 && s > 0)) cp.box('smooth', [Math.min(s * (x - 0.9), s * (x + 0.25)), TOP(x) - 0.5, z - 0.6], [Math.max(s * (x - 0.9), s * (x + 0.25)), TOP(x) + 0.75, z + 0.6]);
      }
      slope(G('r_roof@old'), [V(s * xe, ye, 0.3), V(s * xe, ye, D.oldZ - 0.3), V(0, D.ridge, D.oldZ - 0.3), V(0, D.ridge, 0.3)]);
    }
    for (const z of [-0.45, D.back + 0.45]) { const P = frameP(V(0, 0, z - 0.62), V(1, 0, 0), Y, V(0, 0, 1)), g = G('r_cope@now'); slab(g, { front: 'smooth' }, P, [[-1.05, D.ridge - 0.9], [1.05, D.ridge - 0.9], [1.05, D.ridge + 1.15], [-1.05, D.ridge + 1.15]], { w0: 0, w1: 1.24 }); slab(g, { front: 'smooth' }, P, [[-1.35, D.ridge + 1.15], [1.35, D.ridge + 1.15], [0, D.ridge + 2.5]], { w0: -0.2, w1: 1.44 }); }
    for (const [tag, a, b] of [['now', -0.9, D.back + 0.9], ['old', 0.3, D.oldZ - 0.3]]) for (const s of [1, -1]) G('r_roof@' + tag).beam('slab', V(s * 0.28, D.ridge - 0.13, a), V(s * 0.28, D.ridge - 0.13, b), 0.7, 0.1, { up: V(s * K, 1, 0).normalize() });
    // the ceiling: dark varnished boards following the roof, a flat middle, dark ribs (IN); in the old church it is kept as a GUESS
    const c = G('r_ceiling'), C = D.ceil, z0 = IZ, z1 = EZ, q = (a, b, n) => c.quad('ceil', [V(a[0], a[1], z0), V(b[0], b[1], z0), V(b[0], b[1], z1), V(a[0], a[1], z1)], [[0, 0], [0, 4.5], [z0 - z1, 4.5], [z0 - z1, 0]].map(([u, v]) => [v, u]), n);
    q([-IX, C.wall], [-C.x, C.flat], V(1, -1, 0).normalize()); q([C.x, C.flat], [IX, C.wall], V(-1, -1, 0).normalize());
    c.quad('ceil', [V(-C.x, C.flat, z0), V(C.x, C.flat, z0), V(C.x, C.flat, z1), V(-C.x, C.flat, z1)], [[0, 0], [2 * C.x, 0], [2 * C.x, z0 - z1], [0, z0 - z1]], V(0, -1, 0));
    for (const s of [1, -1]) { c.beam('rib', V(s * C.x, C.flat - 0.06, z0), V(s * C.x, C.flat - 0.06, z1), 0.3, 0.24); c.beam('rib', V(s * (IX - 0.1), C.wall - 0.1, z0), V(s * (IX - 0.1), C.wall - 0.1, z1), 0.26, 0.4); }
    c.beam('rib', V(0, C.flat - 0.06, z0), V(0, C.flat - 0.06, z1), 0.16, 0.16);
    for (const z of D.trusses) {
      c.beam('rib', V(-C.x, C.flat - 0.08, z), V(C.x, C.flat - 0.08, z), 0.34, 0.26); for (const s of [1, -1]) c.beam('rib', V(s * C.x, C.flat - 0.08, z), V(s * IX, C.wall - 0.08, z), 0.34, 0.26);
      c.obox('rib', V(0, C.flat - 0.1, z), V(1, 0, 1).normalize(), Y, V(1, 0, -1).normalize(), [0.8, 0.1, 0.8]);
    }
    const lm = G('r_lamps@now'); for (const [z, y] of [[-17.6, 15.2], [-28.1, 14.5], [-38.1, 14.5], [-47, 14.5]]) for (const s of [1, -1]) { const x = s * 5.75; lm.beam('rib', V(x, y + 0.4, z), V(x, 18.1, z), 0.05, 0.05); lm.addBuffer('rib', new THREE.CylinderGeometry(0.14, 0.34, 0.4, 12), new THREE.Matrix4().makeTranslation(x, y + 0.45, z)); lm.addBuffer('shade', new THREE.CylinderGeometry(0.85, 0.75, 0.55, 20), new THREE.Matrix4().makeTranslation(x, y, z)); }   // IN
  }

  // ================ today's front: stair hall, side porch, little hipped block, and the memorial tower of 1973
  {
    const g = G('m_hall@now'), tr = G('m_trim@now'), gl = G('m_glass@now'), [wh, w0, w1, sp] = Hl.win, kh = (Hl.ridge - Hl.eave) / (Hl.half + D.over), topH = (x) => Hl.ridge - kh * Math.abs(x - Hl.x);
    const N = wallFrame(HL, Hl.z, HR, Hl.z), E = wallFrame(HL, 0, HL, Hl.z), W = wallFrame(HR, Hl.z, HR, 0), o = { front: 'harl', back: 'plaster', side: 'harl', hole: 'smooth' }, yw = topH(HL) - 0.12;
    const pd = [2.0, 1.3, 6.9], win = at(pointed(wh, w0, w1, sp), Hl.half);
    slab(g, o, N.P, [[0, -1.5], [N.L, -1.5], [N.L, yw], [Hl.half, Hl.ridge - 0.12], [0, yw]], { holes: [win], w0: 0, w1: HW });
    slab(g, o, E.P, rect(0, E.L, -1.5, yw), { holes: [rect(pd[0] - pd[1], pd[0] + pd[1], 0, pd[2])], w0: 0, w1: HW });
    slab(g, o, W.P, rect(0, W.L, -1.5, yw), { holes: [rect(W.L - pd[0] - pd[1], W.L - pd[0] + pd[1], 0, pd[2])], w0: 0, w1: HW });
    lancet(tr, gl, N.P, Hl.half, wh, w0, w1, sp, { glass: 'leaded', w: 0.55, hood: 0.62 });
    quoins(tr, N.P, 0, 1, D.porch.eave + 0.3, yw); quoins(tr, N.P, N.L, -1, D.block.eave + 0.3, yw); quoins(tr, E.P, E.L, -1, D.porch.eave + 5, yw); quoins(tr, W.P, 0, 1, D.block.eave + 0.6, yw);
    const r = G('r_hallroof@now'), xe = Hl.half + D.over, ye = Hl.eave;
    for (const s of [1, -1]) {
      slope(r, [V(Hl.x + s * xe, ye, 0), V(Hl.x + s * xe, ye, Hl.z - 0.9), V(Hl.x, Hl.ridge, Hl.z - 0.9), V(Hl.x, Hl.ridge, 0)]); gutter(r, V(Hl.x + s * (xe + 0.12), ye - 0.14, s > 0 ? D.tower.z1 : 0), V(Hl.x + s * (xe + 0.12), ye - 0.14, Hl.z));
      r.beam('smooth', V(Hl.x + s * (xe - 0.1), ye + 0.25, Hl.z - 0.44), V(Hl.x, Hl.ridge + 0.2, Hl.z - 0.44), 1.05, 0.5); r.beam('slab', V(Hl.x + s * 0.25, Hl.ridge - 0.1, 0), V(Hl.x + s * 0.25, Hl.ridge - 0.1, Hl.z - 0.9), 0.6, 0.1, { up: V(s * kh, 1, 0).normalize() });
      r.quad('plaster', [V(Hl.x, Hl.ridge - 0.9, 0), V(Hl.x + s * (Hl.half - HW), topH(HR) - 0.5 + HW * kh, 0), V(Hl.x + s * (Hl.half - HW), topH(HR) - 0.5 + HW * kh, Hl.z - HW), V(Hl.x, Hl.ridge - 0.9, Hl.z - HW)], [[0, 0], [8, 0], [8, 9], [0, 9]], V(-s * kh, -1, 0).normalize());
    }
    spout(r, HR + 0.9, Hl.z - 1.2 + 0.0, D.block.eave + 1.6, ye - 0.3); spout(tr, HL - 0.45, Hl.z + 0.2, 0, D.porch.eave - 0.1); spout(tr, HR + 0.2, D.block.z + 0.22, 0, D.block.eave - 0.1);

    // the porch on the east: its gable and plain door face east (PHOTO)
    const p = D.porch, pw = 0.9, Pe = wallFrame(p.x, 0, p.x, p.z), Pn = wallFrame(p.x, p.z, HL, p.z), kp = (p.ridge - p.eave) / (p.z - p.rz + 0.35), topP = (z) => p.ridge - kp * Math.abs(z - p.rz), [dz, dh, dt] = p.door, gp = G('m_porch@now');
    slab(gp, { ...o }, Pe.P, [[0, -1.5], [p.z, -1.5], [p.z, topP(p.z) - 0.1], [p.rz, p.ridge - 0.1], [0, topP(0) - 0.1]], { holes: [rect(dz - dh, dz + dh, 0, dt)], w0: 0, w1: pw }); slab(gp, { ...o }, Pn.P, rect(0, Pn.L, -1.5, topP(p.z) - 0.1), { w0: 0, w1: pw });
    quoins(tr, Pn.P, 0, 1, 1.15, p.eave); quoins(tr, Pe.P, p.z, -1, 1.15, p.eave); bx(tr, Pe.P, dz - dh, dz + dh, 0, dt, 0.45, 0.6, 'redDoor'); bx(tr, Pe.P, dz - dh - 0.35, dz + dh + 0.35, dt, dt + 0.35, -0.05, 0.4, 'smooth');
    for (const [a, b] of [[0, dz - dh], [dz + dh, p.z]]) bx(tr, Pe.P, a, b, -1.5, 1.1, -0.1, 0, 'smooth'); bx(tr, Pn.P, -0.1, Pn.L, -1.5, 1.1, -0.1, 0, 'smooth'); bx(tr, N.P, -0.1, N.L + 0.1, -1.5, 1.1, -0.1, 0, 'smooth');
    const rp = G('r_porch@now'); for (const [z, q] of [[p.z + 0.35, p.eave], [0, topP(0)]]) slope(rp, [V(p.x + 0.8, q, z), V(HL, q, z), V(HL, p.ridge, p.rz), V(p.x + 0.8, p.ridge, p.rz)]);
    rp.beam('smooth', V(p.x + 0.35, p.eave + 0.25, p.z + 0.3), V(p.x + 0.35, p.ridge + 0.25, p.rz), 1.05, 0.5); rp.beam('smooth', V(p.x + 0.35, topP(0) + 0.25, 0), V(p.x + 0.35, p.ridge + 0.25, p.rz), 1.05, 0.5); rp.box('smooth', [p.x - 0.2, p.eave - 0.35, p.z - 0.2], [p.x + 0.9, p.eave + 0.6, p.z + 0.5]); gutter(rp, V(p.x + 0.6, p.eave - 0.14, p.z + 0.48), V(HL + 0.3, p.eave - 0.14, p.z + 0.48));
    g.box('tile', [p.x + pw, -0.1, 0], [HL + 0.02, 0.01, p.z - pw]); g.box('plaster', [p.x + pw, 8.6, 0], [HL, 8.75, p.z - pw]);

    // the little hipped block in front of the tower (PHOTO)
    const q = D.block, Bn = wallFrame(HR, q.z, q.x1, q.z), Bw = wallFrame(q.x1, q.z, q.x1, D.tower.z1), gb = G('m_porch@now'); slab(gb, { ...o }, Bn.P, rect(0, Bn.L, -1.5, q.eave), { w0: 0, w1: 0.6 }); slab(gb, { ...o }, Bw.P, rect(0, Bw.L, -1.5, q.eave), { w0: 0, w1: 0.6 }); quoins(tr, Bn.P, Bn.L, -1, 1.6, q.eave); bx(tr, Bn.P, 0, Bn.L + 0.1, -1.5, 1.4, -0.1, 0, 'smooth');
    const e = 0.4, ev = q.eave, hx = q.x1 - 3.6; slope(rp, [V(HR, ev, q.z + e), V(q.x1 + e, ev, q.z + e), V(hx, q.top, D.tower.z1), V(HR, q.top, D.tower.z1)], 'slate', 0.12); slope(rp, [V(q.x1 + e, ev, q.z + e), V(q.x1 + e, ev, D.tower.z1), V(hx, q.top, D.tower.z1)], 'slate', 0.12); gutter(rp, V(HR, ev - 0.12, q.z + e + 0.1), V(q.x1 + e, ev - 0.12, q.z + e + 0.1));
  }
  {                                                                        // the tower (FIT): clasping piers at the foot, two weathered set-offs, louvred openings, battlements
    const w = D.tower, g = G('m_tower@now'), tr = G('m_towertrim@now'), gl = G('m_glass@now'), o = { front: 'harl', back: 'plaster', side: 'harl', hole: 'smooth' }, th = 0.95, X = w.x1 - w.x0, Z = w.z1 - w.z0;
    const ring = (d) => [wallFrame(w.x0 + d, w.z1 - d, w.x1 - d, w.z1 - d), wallFrame(w.x1 - d, w.z1 - d, w.x1 - d, w.z0 + d), wallFrame(w.x1 - d, w.z0 + d, w.x0 + d, w.z0 + d), wallFrame(w.x0 + d, w.z0 + d, w.x0 + d, w.z1 - d)], lowR = ring(0), upR = ring(w.in);
    lowR.forEach((f, i) => {
      const m = f.L / 2, [h, a, b] = w.win, dr = at(pointed(w.door[0], 0.25, w.door[2], w.door[1]), m), holes = i < 2 ? [rect(m - h, m + h, a, b)] : []; if (i === 1) holes.push(dr);
      const y0 = i === 2 ? TOP(w.x0) - 4 : i === 3 ? 10.2 : -1.5; if (i === 1) slab(g, o, f.P, rect(0, f.L, -1.5, w.set), { holes, w0: 0, w1: th }); else if (i === 0) slab(g, o, f.P, rect(0, f.L, -1.5, w.set), { holes, w0: 0, w1: th }); else slab(g, o, f.P, i === 3 ? [[-w.z0 + 0.1, y0], [f.L, y0], [f.L, w.set], [0, w.set], [0, 18.8], [-w.z0 + 0.1, 18.8]] : rect(0, f.L, y0, w.set), { w0: 0, w1: th });
      if (i < 2) { bx(tr, f.P, m - h, m + h, a, b, 0.5, 0.56, 'dark'); for (const [c0, c1, d0, d1] of [[-h, -h + 0.12, a, b], [h - 0.12, h, a, b], [-h, h, a, a + 0.12], [-h, h, b - 0.12, b]]) bx(tr, f.P, m + c0, m + c1, d0, d1, 0.4, 0.52, 'brown'); for (const [c0, c1, d0, d1] of [[-h - 0.4, -h, a, b + 0.35], [h, h + 0.4, a, b + 0.35], [-h, h, b, b + 0.35]]) bx(tr, f.P, m + c0, m + c1, d0, d1, -0.06, 0, 'smooth'); bx(tr, f.P, m - h - 0.55, m + h + 0.55, a - 0.28, a, -0.2, 0.4, 'smooth'); }
      if (i < 2) for (const s of [0, 1]) { const u = s ? f.L : 0, k = s ? -1 : 1; bx(tr, f.P, u - k * 0.3, u + k * 1.5, -1.5, w.pier, -0.3, 0, 'smooth'); bx(tr, f.P, u - k * 0.5, u + k * 1.65, -1.5, 2.0, -0.5, 0, 'smooth'); tr.quad('smooth', [f.P(u - k * 0.3, w.pier, -0.3), f.P(u + k * 1.5, w.pier, -0.3), f.P(u + k * 1.5, w.pier + 0.5, 0), f.P(u - k * 0.3, w.pier + 0.5, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]], f.N.clone().add(Y).normalize()); bx(tr, f.P, u, u + k * 0.95, w.pier + 0.4, w.set, -0.04, 0, 'smooth'); }
      if (i === 1 || i === 0) { const u0 = i ? 1.5 : HR - w.x0 + 0.1; if (i) { bx(tr, f.P, u0, m - w.door[0] - 0.9, -1.5, 1.6, -0.12, 0, 'smooth'); bx(tr, f.P, m + w.door[0] + 0.9, f.L - 1.5, -1.5, 1.6, -0.12, 0, 'smooth'); } }
    });
    const P1 = lowR[1].P, m1 = Z / 2, [dh, ds, dt] = w.door;                // the west door: broad smooth surround, hood mould, the words in the glass over it
    slab(tr, { front: 'smooth' }, P1, at(archBand(pointArc(dh + 0.95, ds, dt - ds + 0.9), pointArc(dh, ds, dt - ds), dh + 0.95, dh, 0.25, true), m1), { w0: -0.08, w1: 0 }); slab(tr, { front: 'smooth' }, P1, at(archBand(pointArc(dh + 1.25, ds, dt - ds + 1.3), pointArc(dh + 0.95, ds, dt - ds + 0.9), dh + 1.25, dh + 0.95, ds - 0.4, true), m1), { w0: -0.26, w1: 0 });
    slab(tr, { front: 'smooth' }, P1, at(pointed(dh, 0.25, dt, ds), m1), { holes: [at(pointed(dh - 0.35, 0.25, dt - 0.45, ds), m1)], w0: 0.3, w1: 0.6 }); slab(tr, { front: 'fan' }, P1, at(archPoly(pointArc(dh - 0.35, ds + 0.02, dt - ds - 0.47), dh - 0.35, ds - 0.02), m1), { w0: 0.5, w1: 0.56, uv: ([a, b]) => [(a - m1 + dh - 0.35) / (2 * dh - 0.7), (b - ds + 0.2) / (dt - ds - 0.1)] }); bx(tr, P1, m1 - dh + 0.35, m1 + dh - 0.35, ds - 0.16, ds + 0.02, 0.42, 0.6, 'brown');
    tr.box('stone', [w.x1 - 0.2, -0.4, TWz - 2.6], [w.x1 + 1.0, 0.25, TWz + 2.6]);
    // upper stage
    for (const [a, b, y] of [[0, w.in, w.set]]) lowR.forEach((f, i) => { const u = upR[i]; tr.quad('smooth', [f.P(0, y, 0), f.P(f.L, y, 0), u.P(u.L, y + 0.75, 0), u.P(0, y + 0.75, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]], f.N.clone().add(Y).normalize()); bx(tr, f.P, -0.05, f.L + 0.05, y - 0.22, y, -0.05, 0.2, 'smooth'); void a; void b; });
    upR.forEach((f, i) => {
      const m = f.L / 2, [h, a, b] = w.bel; slab(g, o, f.P, rect(0, f.L, w.set, w.top - 1.2), { holes: [rect(m - h, m + h, a, b)], w0: 0, w1: 0.8 });
      for (const [c0, c1, d0, d1] of [[-h - 0.4, -h, a, b + 0.38], [h, h + 0.4, a, b + 0.38], [-h, h, b, b + 0.38]]) bx(tr, f.P, m + c0, m + c1, d0, d1, -0.06, 0, 'smooth'); bx(tr, f.P, m - h - 0.55, m + h + 0.55, a - 0.28, a, -0.2, 0.4, 'smooth');
      for (let y = a + 0.25; y < b; y += 0.5) tr.beam('louvre', f.P(m - h, y, 0.35), f.P(m + h, y, 0.35), 0.06, 0.55, { up: f.N.clone().multiplyScalar(-0.7).add(V(0, 0.7, 0)) }); bx(tr, f.P, m - 0.06, m + 0.06, a, b, 0.1, 0.2, 'louvre'); bx(tr, f.P, m - h, m + h, a, b, 0.7, 0.76, 'under');
      for (const s of [0, 1]) { const u = s ? f.L : 0, k = s ? -1 : 1; bx(tr, f.P, u, u + k * 0.8, w.set + 0.75, w.str - 0.2, -0.04, 0, 'smooth'); }
      bx(tr, f.P, -0.28, f.L + 0.28, w.str - 0.16, w.str + 0.16, -0.28, 0, 'smooth');
      const n = 4, mw = 1.45, gap = (f.L - n * mw) / (n - 1);               // four merlons a side, counting the corners, with sloped caps (PHOTO)
      for (let j = 0; j < n; j++) { const u = j * (mw + gap); bx(g, f.P, u, u + mw, w.top - 1.2, w.top - 0.15, 0, 0.8, 'smooth'); bx(tr, f.P, u - 0.12, u + mw + 0.12, w.top - 0.15, w.top + 0.05, -0.12, 0.92, 'smooth'); if (j < n - 1) bx(tr, f.P, u + mw, u + mw + gap, w.top - 1.2, w.top - 1.05, -0.1, 0.9, 'smooth'); }
      bx(g, f.P, 0, f.L, w.str + 0.16, w.top - 1.2, -0.02, 0, 'smooth');
    });
    g.box('slab', [w.x0 + 1, w.str - 0.6, w.z0 + 1], [w.x1 - 1, w.str - 0.3, w.z1 - 1]); g.box('plaster', [HR, 9.9, 0.0], [w.x1 - th, 10.1, w.z1 - th]);
    const inn = G('m_inner@now'), z1 = w.z1 - th; inn.box('tile', [HR - HW - 0.02, -0.1, 0], [w.x1 - th, 0.01, z1]);
    const pair = leafPair(root, M, { ...lowR[1], P: (u, v, ww) => lowR[1].P(u, v + 0.25, ww + 0.2) }, m1, { half: dh - 0.35 + 0.14, head: ds - 0.4, t: th, id: 'tower door', draws: { board: (gg, W, H) => { gg.box('door', [0, 0, -0.07], [W, H, 0.07]); for (let i = 1; i < 5; i++) gg.box('under', [W * i / 5 - 0.012, 0.1, -0.078], [W * i / 5 + 0.012, H - 0.1, 0.078]); gg.addBuffer('knob', new THREE.SphereGeometry(0.1, 10, 8), new THREE.Matrix4().makeTranslation(W - 0.2, 3.3, 0.13)); } },
      route: { pre: [[30, groundAt(30, 14), 14]], out: [w.x1 + 4.5, groundAt(w.x1 + 4, TWz), TWz], mid: [w.x1 - 0.4, 0.1, TWz], in: [11, 0, 2.6] }, hit: (p) => Math.abs(p.x - w.x1) < 1.5 && Math.abs(p.z - TWz) < 2.2 && p.y > -0.5 && p.y < 9.5 });
    pair.door.enabled = () => st.time === 'now'; doors.push(pair.door); for (const pv of pair.pivots) pv.parent.name = 'nowdoor'; void X; void gl;
    const lin = (x0, x1, y1, holes = []) => slab(inn, { front: 'plaster', hole: 'plaster' }, frameP(V(0, 0, 0.05), V(1, 0, 0), Y, V(0, 0, -1)), rect(x0, x1, 0, y1), { holes, w0: 0, w1: 0.04, back: false, sides: false });
    lin(HL + HW, HR - HW, 17.6, [rect(D.inner.x - D.inner.half, D.inner.x + D.inner.half, 0.001, D.inner.head), rect(D.upper.x - D.upper.half, D.upper.x + D.upper.half, D.gal.back, D.upper.head)]); lin(D.porch.x + 0.9, HL, 8.7); lin(HR, w.x1 - th, 9.9);
    for (const [x, n, za, zb, y1, dx] of [[HR + 0.05, 1, 0, z1 + 0.1, 9.9], [HL - 0.05, -1, 0, D.porch.z - 0.8, 8.7]]) slab(inn, { front: 'plaster' }, frameP(V(x, 0, 0), V(0, 0, 1), Y, V(-n, 0, 0)), rect(za, zb, 0, y1), { holes: [rect(0.7, 3.3, 0.001, 6.9)], w0: 0, w1: 0.04, back: false, sides: false });
    // the marble tablet inside the tower (PHOTO; its place GUESS)
    const tb = G('mf_tablets@now'), Nt = frameP(V(9.9, 0, z1), V(-1, 0, 0), Y, V(0, 0, -1)); slab(tb, { front: 'slab' }, Nt, [[-1.65, 4.6], [1.65, 4.6], [1.65, 6.6], [0, 7.1], [-1.65, 6.6]], { w0: 0, w1: 0.06 }); slab(tb, { front: 'marble' }, Nt, [[-1.5, 4.72], [1.5, 4.72], [1.5, 6.5], [0, 6.95], [-1.5, 6.5]], { w0: 0.06, w1: 0.1 });
  }

  // ---------------- the stair up to the gallery in the hall (PHOTO ahorey11: turned balusters, ball newel, tiles; its run GUESS)
  const SA = { x0: 2.2, dx: -0.68, n: 9, z: [6.6, Hl.z - HW] }, SB = { x0: -3.24, dx: 0.68, n: 9, z: [3.9, 6.5] }, H0 = 5.5, XH = [HL + HW, HR - HW];
  {
    const g = G('m_stair@now'), h = H0 / 9, step = (f, y) => { for (let i = 0; i < f.n; i++) { const a = f.x0 + f.dx * i, b = a + f.dx, yy = y + (i + 1) * h; if (i < f.n - 1) { g.box('oak', [Math.min(a, b), yy - h, f.z[0]], [Math.max(a, b), yy, f.z[1]], { keys: { '+b': 'carpet' } }); } else g.box('oak', [a - 0.04, yy - h, f.z[0]], [a + 0.04, yy, f.z[1]]); } };
    step(SA, 0); step(SB, H0); g.box('oak', [XH[0], H0 - 0.5, SB.z[0]], [SA.x0 + SA.dx * 8, H0, SA.z[1]], { keys: { '+b': 'carpet' } });
    const gb = D.gal.back; g.box('oak', [XH[0] + 2.6, gb - 0.45, -IZ * 0], [XH[1], gb, 3.8], { keys: { '+b': 'carpet' } }); g.box('oak', [SB.x0 + SB.dx * 8, gb - 0.45, 3.8], [XH[1], gb, SB.z[1]], { keys: { '+b': 'carpet' } });
    const P = (x, y, z) => V(x, y, z), B = (pts) => balustrade(g, pts, { h: 2.8, step: 0.45, key: 'oak', rail: 'oak', post: 0.36, w: 0.13 }); g.box('oak', [SA.x0 + SA.dx * 8, 0, 6.5], [SA.x0, 0.2, 6.6]);
    B([P(SA.x0 + 0.1, 0, 6.55), P(SA.x0 + SA.dx * 8, H0, 6.55)]); B([P(SB.x0, H0, 6.55), P(SB.x0 + SB.dx * 8, gb, 6.55)]); B([P(SB.x0 + 0.1, H0, 3.84), P(SB.x0 + SB.dx * 8, gb, 3.84)]); B([P(SB.x0 + SB.dx * 8, gb, 3.8), P(XH[0] + 2.7, gb, 3.8)]); B([P(XH[0] + 2.7, gb, 3.7), P(XH[0] + 2.7, gb, 0.1)]);
    for (const p of [[SA.x0 + 0.1, 0], [SB.x0, H0]]) g.addBuffer('oak', new THREE.SphereGeometry(0.26, 14, 10), new THREE.Matrix4().makeTranslation(p[0], p[1] + 3.35, 6.55));
    g.box('tile', [XH[0] - 0.02, -0.1, 0], [XH[1] + 0.02, 0.01, Hl.z - HW]);
    const nb = G('mf_tablets@now'); nb.box('pew', [XH[0], 3.6, 4.1], [XH[0] + 0.08, 5.0, 6.2]); nb.box('carpet', [XH[0] + 0.08, 3.7, 4.2], [XH[0] + 0.1, 4.9, 6.1]); for (const [z, y] of [[4.4, 4.2], [4.9, 4.0], [5.5, 4.3]]) nb.box('marble', [XH[0] + 0.1, y - 0.2, z], [XH[0] + 0.12, y + 0.4, z + 0.4]);
  }

  // ================ about 1900: "a stone stairway on the outside, over the front door, leads into the gallery" (REC 1913; FIT on the old plate)
  {
    const s = D.stair, g = G('m_stair@old'), N = frameP(V(0, 0, s.z), V(1, 0, 0), Y, V(0, 0, -1)), [dx, dh, dt] = s.door, [sx, sh, s0, s1] = s.side, n = 16, h = (s.land - 0.6) / n, run = (s.foot - s.x1) / n, cx = -HX, lx = -2.8, pe = s.par[2][0];
    // the white front wall: the room east of the church's corner, the passage over the front door, the parapet going down with the steps
    slab(g, { front: 'lime', back: 'lime', side: 'lime', hole: 'lime' }, N, [[s.end, -1.5], [pe, -1.5], [...s.par[2]], [...s.par[1]], [...s.par[0]], [lx, s.parY], [cx, s.parY], [s.end, s.endY]], { holes: [rect(dx - dh, dx + dh, 0, dt), rect(sx - sh, sx + sh, s0, s1)], w0: 0, w1: 0.95 });
    for (let i = 0; i < n; i++) { const x = s.x1 + i * run, y = s.land - i * h; g.box('step', [x - 0.02, Math.max(-0.6, y - h - 0.9), 0.02], [x + run + 0.1, y - 0.0, s.z - 0.94]); }
    g.box('lime', [s.x1 + 0.2, -1, 0.02], [s.x1 + 5.5, 4.6, s.z - 0.95]); g.box('step', [lx - 0.3, s.land - 0.45, 0.02], [s.x1 + 0.02, s.land, s.z - 0.94]); g.box('lime', [1.6, 0, 0.02], [2.4, s.land - 0.45, s.z - 0.95]); g.box('lime', [lx - 0.9, 0, 0.02], [lx - 0.3, s.parY + 0.8, s.z - 0.95]);
    // a low slated roof over the passage, and the east room's roof sloping down from the church's corner: the plate shows their outline only
    slope(g, [V(cx - 0.05, s.parY + 0.12, s.z + 0.25), V(lx - 0.3, s.parY + 0.12, s.z + 0.25), V(lx - 0.3, s.parY + 1.15, 0), V(cx - 0.05, s.parY + 1.15, 0)], 'slate', 0.2);
    slope(g, [V(s.end - 0.4, s.endY + 0.02, s.z + 0.25), V(cx, s.parY + 0.25, s.z + 0.25), V(cx, s.parY + 0.25, s.back - 0.25), V(s.end - 0.4, s.endY + 0.02, s.back - 0.25)], 'slate', 0.2);
    const Eb = wallFrame(s.end, s.back, s.end, s.z - 0.9), Es = wallFrame(cx + 0.1, s.back, s.end, s.back); bx(g, Eb.P, 0, Eb.L, -1.5, s.endY, 0, 0.9, 'lime'); slab(g, { front: 'lime', back: 'lime' }, Es.P, [[0, -1.5], [Es.L, -1.5], [Es.L, s.endY], [0, s.parY]], { w0: 0, w1: 0.9 });
    const tr = G('m_trim@old'); bx(tr, N, sx - sh, sx + sh, s0, s1, 0.5, 0.6, 'under');
    g.box('stone', [lx - 0.3, -0.1, 0], [1.6, 0.02, s.z]);
    const W = { P: frameP(V(dx - dh, 0, s.z), V(1, 0, 0), Y, V(0, 0, -1)), T: V(1, 0, 0), N: V(0, 0, 1) };
    const d = singleLeaf(root, M, W, 0.05, 0.03, { W: 2 * dh - 0.1, H: dt - 0.1, s: 1, w: 0.7, id: 'front door, about 1900', draw: (gg, w, H) => { gg.box('door', [0, 0, -0.08], [w, H, 0.08]); for (let i = 1; i < 6; i++) gg.box('under', [w * i / 6 - 0.015, 0.05, -0.09], [w * i / 6 + 0.015, H - 0.05, 0.09]); for (const y of [0.8, 3, 5.2]) gg.box('gutter', [0.05, y, 0.08], [w * 0.8, y + 0.2, 0.11]); },
      route: { pre: [[6, groundAt(6, 34), 34]], out: [-0.9, 0, 9.4], mid: [-0.6, 0, 2.6], in: [0.3, 0, -3.6] }, hit: (p) => Math.abs(p.x + 0.9) < 2.4 && Math.abs(p.z - s.z) < 1.6 && p.y > -0.5 && p.y < 6.6 });
    d.enabled = () => st.time !== 'now'; doors.push(d); d.wrap.name = 'olddoor';      // each period's own door only (a click or the nearest door never finds the other's)
  }

  // ---------------- floor, gallery, pews (today's: IN; kept in the old church as a GUESS)
  {
    slab(G('m_floor'), { front: 'under', back: 'floor', side: 'floor' }, PLAN, rect(-IX, IX, EZ, 0.05), { w0: -0.3, w1: 0 });
    const c = G('mf_carpet@now'), cc = (x0, x1, z0, z1) => slab(c, { front: 'carpet', back: 'carpet' }, PLAN, rect(x0, x1, z0, z1), { w0: 0.004, w1: 0.03 }); cc(-D.aisle + 0.05, D.aisle - 0.05, -39.5, IZ); cc(-IX + 0.05, IX - 0.05, EZ + 0.02, -39.5);
    const g = G('m_gallery'), q = D.gal, d = 3.2, zf = q.z, ti = 4, tier = (IZ - 3.0 - zf) / ti;
    g.box('pew', [-IX, q.bottom, zf - 0.02], [IX, q.bottom + 0.7, zf + 0.3]); g.box('pew', [-IX, q.bottom + 0.7, zf + 0.06], [IX, q.top - 0.2, zf + 0.22]); g.box('pew', [-IX, q.top - 0.2, zf - 0.18], [IX, q.top, zf + 0.42]); g.box('pew', [-IX, q.bottom + 0.55, zf - 0.14], [IX, q.bottom + 0.75, zf + 0.1]);
    const nb = 34; for (let i = 0; i <= nb; i++) { const x = -IX + 2 * IX * i / nb; g.box('rib', [x - 0.03, q.bottom + 0.75, zf + 0.03], [x + 0.03, q.top - 0.45, zf + 0.06]); if (i < nb) { const m = x + IX / nb; g.addBuffer('rib', new THREE.CylinderGeometry(0.27, 0.27, 0.05, 12, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(m, q.top - 0.28, zf + 0.04)); g.box('rib', [m - 0.09, q.bottom - 0.22, zf + 0.02], [m + 0.09, q.bottom + 0.1, zf + 0.5]); } }
    g.addBuffer('marble', new THREE.CylinderGeometry(0.55, 0.55, 0.1, 24).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(0, 9.85, zf - 0.02)); g.addBuffer('rib', new THREE.TorusGeometry(0.57, 0.08, 8, 24), new THREE.Matrix4().makeTranslation(0, 9.85, zf - 0.04)); g.box('rib', [-0.02, 9.85, zf - 0.1], [0.02, 10.25, zf - 0.07]); g.box('rib', [-0.02, 9.83, zf - 0.1], [0.3, 9.87, zf - 0.07]);
    for (let i = 0; i < ti; i++) { const y = q.floor + (q.back - q.floor) * i / ti, z0 = zf + 0.2 + i * tier; for (const s of [1, -1]) { g.box('floor', [Math.min(s * 1.6, s * IX), y - 0.2, z0], [Math.max(s * 1.6, s * IX), y, z0 + tier + 0.02]); g.box('floor', [Math.min(s * 1.6, s * IX), y, z0 + tier - 0.04], [Math.max(s * 1.6, s * IX), y + 0.7, z0 + tier + 0.04]); } }
    g.box('floor', [-IX, q.back - 0.2, IZ - 2.9], [IX, q.back, IZ + 0.02]); const ns = 8, zs0 = zf + 0.2 + tier; g.box('floor', [-1.6, q.floor - 0.2, zf + 0.2], [1.6, q.floor, zs0]); for (let i = 1; i <= ns; i++) { const a = zs0 + (i - 1) * (IZ - 2.9 - zs0) / ns, b = zs0 + i * (IZ - 2.9 - zs0) / ns, y = q.floor + (q.back - q.floor) * i / ns; g.box('floor', [-1.6, y - 0.35, a], [1.6, y, b + 0.02]); }
    g.quad('ceil', [V(-IX, q.bottom, zf), V(IX, q.bottom, zf), V(IX, q.back - 0.5, IZ), V(-IX, q.back - 0.5, IZ)], [[0, 0], [26, 0], [26, 13], [0, 13]], V(0, -1, 0.2).normalize());
    for (const s of [1, -1]) { g.box('oak', [s * q.post[0] - 0.18, 0, q.post[1] - 0.18], [s * q.post[0] + 0.18, 8.4, q.post[1] + 0.18]); g.box('oak', [s * q.post[0] - 0.28, 7.6, q.post[1] - 0.28], [s * q.post[0] + 0.28, 7.95, q.post[1] + 0.28]); }
    const gs = G('mf_galleryseats'); for (let i = 0; i < ti; i++) { const y = q.floor + (q.back - q.floor) * i / ti, z = zf + 0.2 + i * tier + tier * 0.62; for (const s of [1, -1]) { const a = Math.min(s * 1.7, s * (IX - 0.05)), b = Math.max(s * 1.7, s * (IX - 0.05)); gs.box('pew', [a, y + 1.35, z - 0.55], [b, y + 1.45, z + 0.5]); gs.box('pew', [a, y + 1.45, z + 0.48], [b, y + 2.7, z + 0.56]); for (const x of [a + 0.06, (a + b) / 2, b - 0.06]) gs.box('pew', [x - 0.05, y, z - 0.5], [x + 0.05, y + 1.4, z + 0.5]); } } void d;

    // the pews: two blocks to the side walls, a boarded front along the aisle with a capped rail (IN)
    const p = G('mf_pews'), w = D.pew, zl = w.z + (w.n - 1) * w.pitch, B = D.aisle;
    for (const s of [1, -1]) {
      const a = s * B, e = s * (IX - 0.03), lo = Math.min(a, e), hi = Math.max(a, e);
      p.box('pew', [Math.min(a, a + s * 0.12), 0, w.z - 0.1], [Math.max(a, a + s * 0.12), w.top - 0.1, zl + 0.1]); p.box('pew', [Math.min(a - s * 0.08, a + s * 0.2), w.top - 0.1, w.z - 0.18], [Math.max(a - s * 0.08, a + s * 0.2), w.top + 0.02, zl + 0.18]); for (let z = w.z + 0.45; z < zl; z += 0.55) p.box('rib', [Math.min(a - s * 0.012, a), 0.12, z - 0.012], [Math.max(a - s * 0.012, a), w.top - 0.15, z + 0.012]);
      p.box('pew', [Math.min(s * (IX - 0.06), s * IX), 0, EZ + 0.1], [Math.max(s * (IX - 0.06), s * IX), w.top + 0.1, IZ]);
      for (let i = 0; i < w.n; i++) { const z = w.z + i * w.pitch; p.box('pew', [lo, 0, z - 0.06], [hi, w.top - 0.08, z + 0.06]); p.box('pew', [lo, w.top - 0.08, z - 0.12], [hi, w.top, z + 0.12]); if (i) { p.box('pew', [lo, 1.3, z - 1.2], [hi, 1.4, z - 0.06]); p.box('pew', [lo, 0, z - 0.3], [hi, 1.3, z - 0.24]); } }
      p.box('pew', [lo + 0.1, 0, w.z - 1.25], [hi - 0.1, 1.2, w.z - 0.06]); G('mf_cushions@now').box('cushion', [lo + 0.1, 1.2, w.z - 1.3], [hi - 0.1, 1.5, w.z - 0.08]);
    }
  }

  // ---------------- pulpit, table, choir chairs, font, organ, piano today (IN); about 1900 a plain high pulpit against the far wall (GUESS; its place REC, "the further end")
  {
    const g = G('mf_pulpit@now'), F = D.far, st3 = [[0, -50.6], [1, -51.6], [2, -52.6], [3, -53.6]], y = D.dais;
    for (const [i, z] of st3) for (const s of [1, -1]) G('m_floor@now').box('carpet', [Math.min(s * 3.1, s * (F.half - 0.02)), i * y / 4, EZ - 1.05], [Math.max(s * 3.1, s * (F.half - 0.02)), (i + 1) * y / 4, z]);
    G('m_floor@now').box('carpet', [-3.1, 0, EZ - 1.05], [3.1, y, -54.15]);
    g.box('pew', [-2.6, 0, -54.0], [2.6, 2.5, -52.0]); g.box('oak', [-2.8, 2.5, -54.1], [2.8, 2.65, -51.85]); for (const x of [-1.7, 0, 1.7]) g.box('oak', [x - 0.7, 0.4, -52], [x + 0.7, 2.2, -51.94]);
    const pts = [[-4.3, -58.2], [-4.3, -56.9], [-2.6, -55.7], [2.6, -55.7], [4.3, -56.9], [4.3, -58.2]], top = 5.0;
    for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], f = wallFrame(a[0], a[1], b[0], b[1]), n = Math.round(f.L / 1.5) || 1; bx(g, f.P, 0, f.L, y, top, 0, 0.14, 'oak'); bx(g, f.P, -0.05, f.L + 0.05, top, top + 0.14, -0.16, 0.5, 'oak'); bx(g, f.P, 0, f.L, y, y + 0.3, -0.08, 0, 'oak'); for (let j = 0; j < n; j++) bx(g, f.P, f.L * (j + 0.14) / n, f.L * (j + 0.86) / n, y + 0.55, top - 0.35, -0.05, 0, 'pew'); }
    g.box('carpet', [-1.1, top - 1.9, -55.52], [1.1, top + 0.3, -55.46]); g.beam('oak', V(0, top + 0.35, -55.9), V(0, top + 0.7, -56.7), 2.2, 0.1); g.box('oak', [-0.22, y, -56.5], [0.22, top + 0.5, -56.1]);   // the desk's foot: GUESS
    for (const [z, yy] of [[-59.9, 0], [-61.8, 0.5]]) { if (yy) g.box('carpet', [-F.bh - 0.4, y, F.zb], [F.bh + 0.4, y + yy, z + 1.0]); for (let i = 0; i < 6; i++) chair.windsor(place(g, -3.9 + i * 1.56, y + yy, z, 's'), { key: 'fuOak' }); }
    const f = G('mf_font@now'), oc = (r, y0, y1, k, r2 = r) => f.addBuffer(k, new THREE.CylinderGeometry(r2, r, y1 - y0, 8).rotateY(Math.PI / 8), new THREE.Matrix4().makeTranslation(6.2, (y0 + y1) / 2, -45.6)); oc(0.75, 0, 0.25, 'oak'); oc(0.5, 0.25, 2.5, 'oak'); oc(0.6, 2.5, 2.75, 'oak', 0.92); oc(0.92, 2.75, 3.5, 'oak'); oc(0.98, 3.5, 3.65, 'oak'); oc(0.35, 3.64, 3.67, 'marble');
    const o = G('mf_organ@now'); o.box('oak', [8.4, 0, -47.6], [10.4, 3.9, -43.0]); o.box('oak', [8.25, 3.9, -47.75], [10.55, 4.05, -42.85]); o.box('oak', [10.4, 0, -47.2], [11.9, 2.5, -43.4]); o.box('oak', [11.9, 1.5, -46.4], [12.7, 1.62, -44.2]);
    o.box('graveDark', [-11.6, 0, -47.8], [-7.6, 3.3, -46.2]); o.box('graveDark', [-11.2, 2.2, -46.2], [-8.0, 2.5, -44.9]); o.box('marble', [-11.0, 2.5, -46.1], [-8.2, 2.56, -45.1]); for (const x of [-11.1, -8.2]) o.box('graveDark', [x, 0, -45.2], [x + 0.15, 2.2, -45.0]); o.box('carpet', [-10.6, 1.5, -44.2], [-8.6, 1.7, -43.2]); for (const x of [-10.5, -8.8]) o.box('graveDark', [x, 0, -44], [x + 0.12, 1.5, -43.4]);
    const tb = G('mf_tablets@now'), tab = (s, z, pts2, k2) => { const P = frameP(V(s * IX, 0, z), V(0, 0, 1), Y, V(-s, 0, 0)); slab(tb, { front: k2 }, P, pts2.map(([a, b]) => [a * 1.12, 6.8 + (b - 6.8) * 1.1]), { w0: 0, w1: 0.07 }); slab(tb, { front: 'marble' }, P, pts2, { w0: 0.07, w1: 0.12 }); };
    tab(-1, -26.5, [[-1.25, 5.3], [1.25, 5.3], [1.25, 8], [0, 8.4], [-1.25, 8]], 'slab'); tab(-1, -39.4, [[0, 5.2], [0.95, 6.7], [0, 8.2], [-0.95, 6.7]], 'slab'); tab(1, -39.8, [[-1, 5.2], [1, 5.2], [1, 7.1], [0, 7.5], [-1, 7.1]], 'slab');

    const u = G('mf_pulpit@old'), z = EZ, fy = 4.2;                        // the old pulpit: GUESS
    u.box('pew', [-1.9, 0, z], [1.9, fy, z + 3.2]); u.box('pew', [-2.1, fy, z], [2.1, fy + 0.18, z + 3.4]); for (const s of [1, -1]) u.box('pew', [Math.min(s * 1.75, s * 1.9), fy, z], [Math.max(s * 1.75, s * 1.9), fy + 3.1, z + 3.2]); u.box('pew', [-1.9, fy, z + 3.05], [1.9, fy + 3.1, z + 3.2]); u.box('pew', [-2.05, fy + 3.1, z + 2.6], [2.05, fy + 3.25, z + 3.5]); for (const x of [-0.95, 0.95]) u.box('rib', [x - 0.7, fy + 0.5, z + 3.2], [x + 0.7, fy + 2.7, z + 3.24]);
    for (let i = 0; i < 7; i++) u.box('floor', [1.9 + i * 0.75, 0, z + 0.1], [1.9 + (i + 1) * 0.75, fy * (7 - i) / 8, z + 2.6]); u.box('pew', [1.9, 0, z + 2.6], [7.15, fy * 0.2, z + 2.75]); u.beam('pew', V(1.9, fy + 2.7, z + 2.68), V(7.1, 3.1, z + 2.68), 0.14, 0.2); u.box('pew', [7.0, 0, z + 2.58], [7.2, 3.3, z + 2.78]);
    u.box('pew', [-3.4, 0, z + 5.2], [3.4, 0.1, z + 5.4]); u.box('pew', [-2, 2.3, z + 5.6], [2, 2.42, z + 7.6]); for (const x of [-1.8, 1.8]) for (const zz of [5.8, 7.4]) u.box('pew', [x - 0.08, 0, z + zz - 0.08], [x + 0.08, 2.3, z + zz + 0.08]);
  }

  // ================ round about: the hall behind, the graveyard, the path and the road (PHOTO, MAP); the stones' places are only like the photographs
  {
    const r = D.rear, g = G('y_rearhall@now'), W = wallFrame(r.x1, r.z + r.half, r.x1, r.z - r.half), E = wallFrame(r.x0, r.z - r.half, r.x0, r.z + r.half), N = wallFrame(r.x0, r.z + r.half, r.x1, r.z + r.half), S2 = wallFrame(r.x1, r.z - r.half, r.x0, r.z - r.half), k = (r.ridge - r.eave) / (r.half + 0.4);
    for (const f of [W, E]) slab(g, { front: 'harl', back: 'sheath', side: 'harl' }, f.P, [[0, -1], [f.L, -1], [f.L, r.eave], [r.half, r.ridge - 0.1], [0, r.eave]], { w0: 0, w1: 0.6 }); for (const f of [N, S2]) slab(g, { front: 'harl', back: 'sheath' }, f.P, rect(0, f.L, -1, r.eave), { w0: 0, w1: 0.6 });
    const wp = at(pointed(1.2, 3.6, 10.6, 8.4), r.half); slab(g, { front: 'dark' }, W.P, wp, { w0: -0.03, w1: 0 }); slab(g, { front: 'smooth' }, W.P, at(archBand(pointArc(1.65, 8.4, 2.75), pointArc(1.2, 8.4, 2.2), 1.65, 1.2, 3.6, true), r.half), { w0: -0.12, w1: 0 }); bx(g, W.P, r.half - 1.8, r.half + 1.8, 3.25, 3.6, -0.25, 0, 'smooth'); bx(g, E.P, r.half - 3.4, r.half + 3.4, 0, 7.2, -0.05, 0, 'redDoor');
    for (const s of [1, -1]) { slope(g, [V(r.x0, r.eave - 0.1, r.z + s * (r.half + 0.4)), V(r.x1 - 0.9, r.eave - 0.1, r.z + s * (r.half + 0.4)), V(r.x1 - 0.9, r.ridge, r.z), V(r.x0, r.ridge, r.z)]); for (const x of [r.x0 + 0.4, r.x1 - 0.45]) g.beam('smooth', V(x, r.eave + 0.2, r.z + s * (r.half + 0.3)), V(x, r.ridge + 0.25, r.z), 1, 0.5); } void k;
    const rnd = rand(19), stone = (x, z, w, h, key, round) => { const y = G(key === 'grave' ? 'y_graves' : 'y_graves@now'), yy = groundAt(x, z), P = frameP(V(x, yy, z), V(0, 0, 1), Y, V(1, 0, 0)); if (round) slab(y, { front: key }, P, [[-w / 2, -0.3], [w / 2, -0.3], [w / 2, h * 0.8], ...Array.from({ length: 9 }, (_, i) => [Math.cos(i * Math.PI / 8) * w / 2, h * 0.8 + Math.sin(i * Math.PI / 8) * h * 0.22]).slice(1, 8), [-w / 2, h * 0.8]], { w0: -0.15, w1: 0.15 }); else slab(y, { front: key }, P, rect(-w / 2, w / 2, -0.3, h), { w0: -0.15, w1: 0.15 }); };
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) if (rnd() > 0.22) { const x = -24 - j * 8.5 - rnd() * 2, z = 24 - i * 8.5 + rnd() * 2, dark = rnd() < 0.4; stone(x, z, 2.2 + rnd() * 0.9, 2.2 + rnd() * 2, dark ? 'graveDark' : 'grave', rnd() < 0.6); if (j < 2 && rnd() < 0.5) { const y = G('y_graves@now'), a = [x + 0.4, z - 1.9], b = [x + 7.2, z + 1.9], yy = groundAt(x, z); for (const [p0, p1] of [[[a[0], a[1]], [b[0], a[1] + 0.35]], [[a[0], b[1] - 0.35], [b[0], b[1]]], [[b[0] - 0.35, a[1]], [b[0], b[1]]]]) y.box(dark ? 'graveDark' : 'grave', [p0[0], yy - 0.2, p0[1]], [p1[0], yy + 0.45, p1[1]]); y.box('gravel', [a[0], yy - 0.2, a[1]], [b[0], yy + 0.2, b[1]]); } }
    for (const [x, z] of [[22, 20], [27, 28], [33, 22], [38, 31], [24, 35], [31, 40]]) stone(x, z, 2.6, 2.4 + rnd(), rnd() < 0.5 ? 'graveDark' : 'grave', rnd() < 0.5);
    const y = G('y_graves'), mz = 9.9, mx = 17.6, my = groundAt(mx, mz); y.box('grave', [mx - 1.3, my - 0.3, mz + 1.4], [mx + 1.3, my + 0.5, mz + 3.4]); y.box('grave', [mx - 0.95, my + 0.5, mz + 1.7], [mx + 0.95, my + 5.6, mz + 3.1]); y.box('grave', [mx - 1.2, my + 5.6, mz + 1.5], [mx + 1.2, my + 6.1, mz + 3.3]);   // the tall stone by the tower (PHOTO ahorey03)
    const p = G('y_paths@now'), strip = (x0, x1, z0, z1) => { const cut = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), xs = cut(x0, x1, Math.max(1, Math.round((x1 - x0) / 4))), zs = cut(z0, z1, Math.max(1, Math.round((z1 - z0) / 4))); for (let i = 1; i < xs.length; i++) for (let j = 1; j < zs.length; j++) { const q = [[xs[i - 1], zs[j - 1]], [xs[i - 1], zs[j]], [xs[i], zs[j]], [xs[i], zs[j - 1]]]; p.quad('tar', q.map(([a, b]) => V(a, groundAt(a, b) + 0.05, b)), q, Y); } };
    strip(-20.5, -15.0, -66, 14.4); strip(-15, 21, 10.4, 14.4); strip(16, 20.5, -52, 10.4); strip(18.2, 24, -66, -51);
  }

  // ---------------- meshes, ground, switches
  const parts = meshes(geos, M, root);
  for (const [n, o] of Object.entries(parts)) if (n[0] === 'y') o.userData.noPrint = true;
  for (const k of ['now', 'old']) parts['m_lining@' + k].userData.noPrint = true;
  if (parts['y_paths@now']) parts['y_paths@now'].castShadow = false;
  const room = [-IX - 0.6, IX + 0.6, D.oldZ + 0.6, -0.4], land = {                           // a ground for each state: what is indoors today was outdoors then
    now: landWithHoles(M, groundAt, [room, [D.porch.x + 0.5, D.tower.x1 - 0.6, -0.4, D.tower.z1 - 0.6], [D.porch.x + 0.5, HR - 0.6, D.tower.z1 - 0.6, 9.6], [-D.bay + 0.6, D.bay - 0.6, D.back + 0.6, D.oldZ + 0.6]], { near: 110, cell: 2.75 }),
    old: landWithHoles(M, groundAt, [room, [-2.9, 1.5, -0.4, 3.6]], { near: 110, cell: 2.75 }) };
  root.add(land.now, land.old);
  const want = Object.fromEntries(Object.keys(parts).map((n) => [n, (n.split('@')[1] || '').split('+').filter(Boolean)])), leaves = { now: [], old: [] };
  root.traverse((o) => { if (o.name === 'nowdoor') leaves.now.push(o); if (o.name === 'olddoor') leaves.old.push(o); });
  let cutOn = false;
  const apply = () => {
    for (const [n, o] of Object.entries(parts)) o.visible = (n[0] !== 'r' || !cutOn) && (n[1] !== 'f' || st.furniture === 'on') && want[n].every((x) => x === st.time);
    for (const k of ['now', 'old']) { land[k].visible = st.time === k; for (const o of leaves[k]) o.visible = st.time === k; }
  };

  // ---------------- walking: today in by the tower door, about 1900 by the front door; the gallery by the inside stair (today)
  const rm = (id, x0, x1, z0, z1, y = 0) => ({ id, r: [x0, x1, z0, z1], y }), w = D.tower, gb = D.gal.back, gf = D.gal.floor, zg1 = D.gal.z + 3.6;
  const rooms = [rm('tower', HR, w.x1 - 0.95, 0.0, w.z1 - 0.95), rm('hall', XH[0], XH[1], 0, 3.9), rm('foot', 2.1, XH[1], 3.0, Hl.z - HW), rm('porchway', -2.9, 1.5, 0, D.stair.z - 0.9), rm('room', -IX, IX, EZ, IZ), rm('half', XH[0], SA.x0 + SA.dx * 8, SB.z[0], SA.z[1], H0), rm('top', XH[0] + 2.7, XH[1], 0, 3.7, gb), rm('toplink', SB.x0 + SB.dx * 8, XH[1], 2.6, SB.z[1], gb), rm('galback', -IX, IX, IZ - 2.9, IZ, gb), rm('galfront', -1.6, 1.6, D.gal.z + 0.4, zg1, gf), rm('dais', -5.4, 5.4, -59.6, -53.6, D.dais), rm('westroom', 9.6, D.bay - 1, D.back + 1, D.oldZ + 0.6), rm('eastroom', -D.bay + 1, -9.6, D.back + 1, D.oldZ + 0.6)];
  const now = new Set(['tower', 'hall', 'foot', 'half', 'top', 'toplink', 'westroom', 'eastroom', 'dais']), E1 = (D.oldZ + EZ) / 2;
  const links = [['tower', 'hall', HR - HW / 2, 2.0, 'x'], ['hall', 'foot', 3.1, 3.45, 'z', 0.8], ['hall', 'room', D.inner.x, IZ / 2, 'z', 1.5], ['porchway', 'room', D.inner.x, IZ / 2, 'z', 1.2], ['top', 'toplink', 3.1, 3.1, 'z', 0.8], ['top', 'galback', D.upper.x, IZ / 2, 'z', 1.3], ['room', 'westroom', D.far.door, E1, 'z', 1.1], ['room', 'eastroom', -D.far.door, E1, 'z', 1.1]];
  const along = (z0, z1, a, b, f) => (x, z) => (z > z0 + 0.3 && z < z1 - 0.3 && x > Math.min(a, b) && x < Math.max(a, b) ? f(x) : null), zA = (SA.z[0] + SA.z[1]) / 2, zB = (SB.z[0] + SB.z[1]) / 2, ax = SA.x0 + SA.dx * 8, bxx = SB.x0 + SB.dx * 8;
  const stairs = [
    { a: 'foot', b: 'half', at: along(...SA.z, SA.x0, ax, (x) => clamp((SA.x0 - x) / (SA.x0 - ax), 0, 1) * H0), path: [[SA.x0 + 1, 0, zA], [SA.x0, 0.3, zA], [ax, H0, zA], [ax - 0.8, H0, zA]] },
    { a: 'half', b: 'toplink', at: along(...SB.z, SB.x0, bxx, (x) => H0 + clamp((x - SB.x0) / (bxx - SB.x0), 0, 1) * (gb - H0)), path: [[SB.x0 - 0.8, H0, zB], [SB.x0, H0 + 0.3, zB], [bxx, gb, zB], [bxx + 0.8, gb, zB]] },
    { a: 'galfront', b: 'galback', at: (x, z) => (Math.abs(x) < 1.3 && z > zg1 - 0.4 && z < IZ - 2.6 ? gf + (gb - gf) * clamp((z - zg1) / (IZ - 2.9 - zg1), 0, 1) : null), path: [[0, gf, zg1 - 0.6], [0, gf + 0.2, zg1], [0, gb, IZ - 2.9], [0, gb, IZ - 2.0]] },
    { a: 'room', b: 'dais', at: (x, z) => (Math.abs(Math.abs(x) - 6.4) < 1.6 && z < -50.2 && z > -56.4 ? D.dais * clamp((-50.4 - z) / 3.4, 0, 1) : null), path: [[6.4, 0, -49.6], [6.4, 0.3, -50.6], [6.4, D.dais, -54], [5.0, D.dais, -56.6], [3.4, D.dais, -58.6], [0, D.dais, -57.6]] }];
  const blocks = [], fixed = [], z0 = D.pew.z - 1.3, z1 = D.pew.z + (D.pew.n - 1) * D.pew.pitch + 0.2;
  const SEATS = { both: [[-IX, -D.aisle, z0, z1, 0], [D.aisle, IX, z0, z1, 0]], now: [[-2.8, 2.8, -54.1, -51.8, 0], [5.4, 7, -46.4, -44.8, 0], [8.2, 12.6, -47.8, -42.8, 0], [-11.7, -7.5, -47.9, -43, 0], [-4.4, 4.4, -56.4, -55.6, D.dais]], old: [[-2.1, 7.2, EZ, EZ + 3.4, 0], [-2.1, 2.1, EZ + 5.5, EZ + 7.7, 0]] };
  const walk = walker({ eye: CONFIG.eye, rooms, links, stairs, blocks, level: 2.2 });
  walk.ok.room = (id) => (st.time === 'now' ? id !== 'porchway' : !now.has(id));
  const refresh = () => { blocks.length = 0; blocks.push(...fixed, ...(st.furniture === 'on' ? [...SEATS.both, ...SEATS[st.time]] : [])); };
  const setFinish = (n, v) => { st[n] = v; refresh(); apply(); };
  refresh(); apply(); void churchPew; void panelLeaf; void TWx;
  return { root, parts, materials: M, setFinish, onCut: (on) => { cutOn = on; apply(); }, doors, canStand: walk.canStand, via: walk.via,
    floors: [parts.m_floor, parts['m_floor@now'], parts['m_stair@now'], parts.m_gallery, parts['m_inner@now']].filter(Boolean), state: st, noGroundPlane: true, groundAt, ui: (v) => { campbell.changed = v.redraw; v.redraw(); } };
}
