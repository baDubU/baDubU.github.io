// The first Bethany College (1841-42; burned December 10, 1857) with the Steward's Inn and one wing of the Mansion House: the 3D model, in code.
//
// Units are FEET. The origin is the middle of the college, at its first floor: x to the right along its front, y up, z out of its front. These are the
// directions of the picture, not of the compass. REC: Campbell's figures in the Millennial Harbinger, July 1842, p. 319, and "L." in the May number, p. 213.
// PICT: the wood engraving in Howe, Historical Collections of Virginia (1845), p. 194. FIT: worked out from it with one camera for all three buildings and
// the college's 83 by 45 ft as the ruler (planning/3d-models/first-bethany-college/measure_engraving.py). GUESS: no source. See MODEL-SPEC.md there.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, PLAN, std, meshes, clamp, woods, drape } from '../kit.js';
import { wallFrame, window2, doorFrame, singleLeaf, panelLeaf, stove, landWithHoles, plainHouse, balustrade, turned } from '../storeys.js';

export const D = {
  col: { X: 83, Z: 45, t: 1.5, g: -1, eave: 29.2, rise: 12.9, over: 1.5, bays: 10, half: 1.75, rows: [[1.6, 8.4], [11.7, 18.1], [20.9, 26.8]] },   // REC 83 by 45, the hall "80 by 42 in the clear" inside 1 1/2 ft walls; heights FIT
  cup: { half: 6, base: 43.8, body: 52.4, top: 54.4, x: -12 },               // FIT
  colChim: [[-30, 15, 40], [30, 15, 40], [-33, 0.5, 41.5], [-30, -15, 40], [30, -15, 40]],   // FIT; the last one GUESS
  porch: { w: 11.6, d: 6, h: 10.4 },                                        // FIT
  // As 107 by 36 the inn fits the engraving only if it stood turned 12 degrees from the college (FIT), so the long one is built so.
  // The inn's near corner, its front running back along -z (9 windows), its end along +x (6 windows). "Equal to 107 feet by 36" (REC) = 3,852 square feet = 76 by 50.7
  inn: { x: -343, z: 141.3, g: -4, t: 1.3, eave: 22.2, rise: 9, inset: 13, over: 1.2, rows: [[-0.8, 5.2], [7.8, 12.8], [15.4, 20.2]], half: 1.45,
    drawn: { F: 76, E: 50.7, chim: [[18.7, 5.5], [47.4, 5.5], [71, 25], [18.7, 45.2], [47.4, 45.2], [5, 30.3]] }, long: { F: 107, E: 36, chim: [[26, 5], [67, 5], [100, 18], [26, 31], [67, 31], [5, 21.5]], at: [-323, 123], turn: -12 } },
  wing: { x: -338, z: -36, g: -9, F: 73, E: 24, eave: 8.1, rise: 8.2, gal: 5.5, floor: 0.1 },   // REC 73 by 24, two stories; galleries, stairs and chimneys PICT; heights FIT; the galleries' depth GUESS
  house: { x: 178, z: 60, g: 13, F: 34, E: 26 },                            // PICT, FIT loosely
  hall: { y: 0, top: 10, wain: 3 },                                         // the Common Hall: 80 by 42 REC; which storey, and all that is in it, GUESS
};
const A = 51 * Math.PI / 180, RX = Math.cos(A), RZ = Math.sin(A), CX = -41.5, CZ = 22.5;
// the engraving's own directions: u to the right, v away from the artist, from the college's near corner
const pict = (x, z) => [(x - CX) * RX + (z - CZ) * RZ, (x - CX) * RZ - (z - CZ) * RX];
const at = (u, v) => [CX + u * RX + v * RZ, CZ + u * RZ - v * RX];
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const creekV = (u) => -665 + 26 * Math.sin(u / 170) + 12 * Math.sin(u / 61);
const PADS = [[-42, 42, -23, 23, -1], [-343, -270, 22, 142, D.inn.g], [-344, -308, -110, -31, D.wing.g]];
export const groundAt = (x, z) => {                                         // FIT at the buildings, the creek's bank and the house on the rise; the rest PICT by eye
  const [u, v] = pict(x, z), c = v - creekV(u);
  let y = -1 - 0.034 * clamp(-u - 60, 0, 500) - 0.0065 * clamp(-v, 0, 420);
  y += 118 * ss(70, 800, u + 0.2 * v) + 84 * ss(200, 780, v) - 40 * ss(900, 1900, v) + 46 * ss(420, 1100, -u + 0.2 * v);
  y -= 27 * ss(-225, -70, -c) * (1 - ss(430, 880, -c));
  y -= 9 * (1 - ss(28, 62, Math.abs(c)));
  y += 32 * ss(560, 880, -c);
  for (const [x0, x1, z0, z1, g] of PADS) { const d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)), k = 1 - ss(5, 46, d); y += (g - y) * k; }   // level ground round each building
  return y;
};

const ARTIST = [-1294, 34, 944];                                            // FIT: across the creek, about 1,600 feet from the college, with a narrow view (18 degrees across)
export const CONFIG = {
  title: 'The First Bethany College',
  file: 'first-bethany-college',
  stl: { scale: 150, header: 'The first Bethany College, 1842, 1:150, millimetres' },
  eye: 5.25, ground: -1, center: [0, 0, 0],
  fov: { out: 42, in: 66 }, exposure: { out: 1.0, in: 1.15 },
  fog: [2300, 9000],
  sun: { pos: [120, 170, 170], target: [-150, 0, 20], box: 330, far: 900, mapSize: 4096, intensity: 2.7 },
  orbit: { min: 30, max: 1500, polar: 1.54, low: 4.5, box: [[-520, -12, -260], [260, 170, 420]], safe: 70, safeY: 24 },
  inLights: [],
  horizon: { hills: 2.2, r: 2450 },
  glbRadius: 430,
  trees: { n: 0, rMin: 600, rMax: 900, seed: 42, at: [] },
  layers: { back: 1, door: -1, stone: -1, trim: -2, lit: 1 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: ['r_colroof', 'r_cupola', 'm_upper'],
  views: {
    outside: { mode: 'out', pos: [-112, 22, 152], target: [-6, 15, 4] },
    engraving: { mode: 'out', pos: ARTIST, target: [ARTIST[0] + 1480 * RZ, ARTIST[1] - 12, ARTIST[2] - 1480 * RX], fov: 11.8 },
    front: { mode: 'out', pos: [0, 6, 112], target: [0, 18, 0] },
    inside: { mode: 'in', pos: [33, 0, 2], yaw: 88, pitch: -3, door: 'front door' },
    desk: { mode: 'in', pos: [-36, 1, 0], yaw: -90, pitch: -4 },
    cupola: { mode: 'out', pos: [-52, 55, 60], target: [-2, 45, 0] },
    plan: { mode: 'out', pos: [-34, 74, 52], target: [-3, 0, 1], cut: true },
    inn: { mode: 'out', pos: [-446, 12, 205], target: [-322, 5, 112] },
    wing: { mode: 'out', pos: [-424, 6, 8], target: [-330, 0, -66] },
    house: { mode: 'out', pos: [96, 16, 130], target: [186, 20, 54] },
    above: { mode: 'out', pos: [-470, 330, 470], target: [-150, 0, 30] },
  },
  reveal: {},
  hint: { in: 'Drag to look round. Click the floor to walk.' },
};
{                                                                           // the bushes and trees of the creek's bank (PICT by eye)
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), t = CONFIG.trees.at;
  for (let i = 0; i < 11; i++) { const u = -540 + i * 98 + rnd() * 60, v = creekV(u) + 80 + rnd() * 62, [x, z] = at(u, v); t.push([x, z, 'broad', 0.42 + rnd() * 0.3]); }
}

function makeMaterials(T) {
  const brick = { roughness: 0.95 };
  return {
    brick: std({ map: T.brickRedRun, color: 0xd9b7a2, ...brick }),
    chim: std({ map: T.brickRedRun, color: 0xc2a493, ...brick }),
    back: std({ color: 0x4a3d36, roughness: 1 }),
    stone: std({ map: T.plaster, color: 0xcfc8b8, roughness: 0.95 }),
    trim: std({ color: 0xf0ede4, roughness: 0.65 }),
    sheath: std({ map: T.boards, color: 0xb9a68c, roughness: 0.95 }),
    deck: std({ map: T.boardsGrey, color: 0xd0c8b9, roughness: 0.95 }),
    roofTop: std({ map: T.shingles, color: 0x9b9288, roughness: 0.97 }),
    lead: std({ color: 0x67625c, roughness: 0.9 }),
    louvre: std({ color: 0x55604f, roughness: 0.8 }),
    door: std({ color: 0x3d4a3c, roughness: 0.55 }),
    knob: std({ color: 0x8a7a4a, roughness: 0.35, metalness: 0.6 }),
    dark: std({ color: 0x23292d, roughness: 0.3 }),
    lit: std({ color: 0x23292d, roughness: 0.3, emissive: 0xffa544, emissiveIntensity: 0 }),
    soot: std({ color: 0x1b1816, roughness: 1 }),
    iron: std({ color: 0x2b2926, roughness: 0.5, metalness: 0.5 }),
    glass: std({ color: 0xbdd0d6, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    plaster: std({ map: T.plaster, color: 0xf0ebdf, roughness: 0.95 }),
    floor: std({ map: T.floorPine, color: 0xc7ab84, roughness: 0.9 }),
    bench: std({ map: T.boards, color: 0xdcb488, roughness: 0.75 }),
    paper: std({ color: 0xf3efe2, roughness: 0.9 }),
    leather: std({ color: 0x3a2116, roughness: 0.6 }),
    flame: new THREE.MeshBasicMaterial({ color: 0xffd58a }),
    yardWall: std({ map: T.clapWhite, color: 0xd9d4c6, roughness: 0.85 }),
    yardRoof: std({ map: T.shingles, color: 0x91887c, roughness: 0.97 }),
    plank: std({ map: T.boardsGrey, color: 0xb5a893, roughness: 0.97 }),
    dirt: std({ map: T.earth, color: 0xfff0d6, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -12 }),
    water: std({ color: 0x55686a, roughness: 0.42 }),
    grass: std({ map: T.grass, roughness: 1 }),
  };
}

export function build(T) {
  const M = makeMaterials(T);
  const root = new THREE.Group(); root.name = 'First Bethany College';
  const geos = {}, G = (n) => geos[n] || (geos[n] = new Geo());
  const st = { inn: 'drawn', light: 'day', furniture: 'on' }, doors = [];
  const bx = (g, P, a, b, c, d, w0, w1, k = 'trim') => slab(g, { front: k }, P, rect(Math.min(a, b), Math.max(a, b), c, d), { w0, w1 });
  let pane = 5; const litPane = () => ((pane = (pane * 16807) % 2147483647) % 100) < 55;      // which of the students' windows have a candle (GUESS)

  // a brick wall with rows of sash windows between a flat stone lintel and a sill; dark behind the glass where no room is modelled
  const brickWall = (S, P, L, y0, y1, t, us, rows, half, { openRow = -1, holes = [], skip = () => false, seed = true } = {}) => {
    const hs = [...holes], list = [];
    rows.forEach(([v0, v1], r) => us.forEach((u) => { if (!skip(u, r)) { hs.push(rect(u - half, u + half, v0, v1)); list.push([u, v0, v1, r]); } }));
    slab(S('walls'), { front: 'brick', back: 'back', side: 'brick', hole: 'brick' }, P, rect(0, L, y0, y1), { holes: hs, w0: 0, w1: t });
    for (const [u, v0, v1, r] of list) {
      window2(S, P, u, t, { half, v0, v1, cols: 3, rows: 2, casing: 0, cap: 0, sill: 0, depth: 0.42, inside: r === openRow });
      bx(S('stone'), P, u - half - 0.45, u + half + 0.45, v1, v1 + 0.75, -0.04, 0.35, 'stone'); bx(S('stone'), P, u - half - 0.25, u + half + 0.25, v0 - 0.35, v0, -0.16, 0.4, 'stone');
      if (r !== openRow) bx(S('dark'), P, u - half, u + half, v0, v1, 0.72, t - 0.02, seed && litPane() ? 'lit' : 'dark');
    }
  };
  // a columned porch on the front of a brick building: two steps, four square posts, an entablature and a flat roof (PICT; its details GUESS)
  const porch = (S, P, u, { w, d, h }, g) => {
    const tr = S('trim'); bx(S('deck'), P, u - w / 2, u + w / 2, g - 0.6, -0.04, -d, 0, 'stone'); for (let i = 0; i < 2; i++) bx(S('deck'), P, u - w / 2 + 1, u + w / 2 - 1, g - 0.6, -0.04 + (g + 0.04) * (i + 1) / 3, -d - 1 - i, -d - i, 'stone');
    for (const a of [-0.5, -0.2, 0.2, 0.5]) { const c = u + a * (w - 1.2); bx(tr, P, c - 0.42, c + 0.42, -0.04, h - 1.6, -d + 0.25, -d + 1.09); bx(tr, P, c - 0.56, c + 0.56, -0.04, 0.4, -d + 0.11, -d + 1.23); bx(tr, P, c - 0.56, c + 0.56, h - 1.95, h - 1.6, -d + 0.11, -d + 1.23); }
    for (const a of [-0.5, 0.5]) { const c = u + a * (w - 1.2); bx(tr, P, c - 0.42, c + 0.42, -0.04, h - 1.6, -0.35, 0); }
    bx(tr, P, u - w / 2, u + w / 2, h - 1.6, h - 0.35, -d, 0); bx(tr, P, u - w / 2 - 0.5, u + w / 2 + 0.5, h - 0.35, h, -d - 0.5, 0); bx(S('deck'), P, u - w / 2 - 0.4, u + w / 2 + 0.4, h, h + 0.08, -d - 0.4, 0, 'lead');
  };
  // a hipped roof on the rectangle x0..x1, z0..z1 (outside the eaves): rising `rise` over `run`, to a ridge or to a flat top
  const hip = (S, x0, x1, z0, z1, ye, rise, run, over) => {
    const g = S('roof'), a = [x0 - over, x1 + over, z0 - over, z1 + over], r = run + over, yt = ye + rise, b = [a[0] + r, a[1] - r, a[2] + r, a[3] - r], k = Math.hypot(r, rise), f = 0.55;
    const face = (p, n, L) => { const i = r; g.quad('roofTop', p, [[0, 0], [L, 0], [L - i, k], [i, k]], n); };
    face([V(a[0], ye, a[3]), V(a[1], ye, a[3]), V(b[1], yt, b[3]), V(b[0], yt, b[3])], V(0, r, rise).normalize(), a[1] - a[0]); face([V(a[1], ye, a[2]), V(a[0], ye, a[2]), V(b[0], yt, b[2]), V(b[1], yt, b[2])], V(0, r, -rise).normalize(), a[1] - a[0]);
    face([V(a[1], ye, a[3]), V(a[1], ye, a[2]), V(b[1], yt, b[2]), V(b[1], yt, b[3])], V(rise, r, 0).normalize(), a[3] - a[2]); face([V(a[0], ye, a[2]), V(a[0], ye, a[3]), V(b[0], yt, b[3]), V(b[0], yt, b[2])], V(-rise, r, 0).normalize(), a[3] - a[2]);
    if (b[3] - b[2] > 0.05) g.quad('lead', [V(b[0], yt, b[3]), V(b[1], yt, b[3]), V(b[1], yt, b[2]), V(b[0], yt, b[2])], [[0, 0], [1, 0], [1, 1], [0, 1]], Y);
    g.quad('sheath', [V(a[0], ye, a[2]), V(a[1], ye, a[2]), V(a[1], ye, a[3]), V(a[0], ye, a[3])], [[0, 0], [8, 0], [8, 8], [0, 8]], V(0, -1, 0));
    const c = S('cornice'); for (const [p, q, e] of [[0, 1, 2], [0, 1, 3]]) { const s = e === 2 ? -1 : 1; c.box('trim', [a[p] - 0.02, ye - f, Math.min(a[e], a[e] - s * (over + 0.02))], [a[q] + 0.02, ye - 0.01, Math.max(a[e], a[e] - s * (over + 0.02))]); }
    for (const [e, s] of [[0, -1], [1, 1]]) c.box('trim', [Math.min(a[e], a[e] - s * (over + 0.02)), ye - f, a[2] + over], [Math.max(a[e], a[e] - s * (over + 0.02)), ye - 0.01, a[3] - over]);
  };
  const chimney = (g, x, z, y0, top, hx = 1.25, hz = 1.25) => { g.box('chim', [x - hx, y0, z - hz], [x + hx, top - 0.7, z + hz]); g.box('chim', [x - hx - 0.15, top - 0.7, z - hz - 0.15], [x + hx + 0.15, top - 0.2, z + hz + 0.15]); g.box('chim', [x - hx, top - 0.2, z - hz], [x + hx, top, z + hz]); g.box('soot', [x - hx + 0.35, top - 0.05, z - hz + 0.35], [x + hx - 0.35, top + 0.02, z + hz - 0.35]); };

  // ================ the college
  const C = D.col, HX = C.X / 2, HZ = C.Z / 2, t = C.t, IX = HX - t, IZ = HZ - t, p = D.porch, us = Array.from({ length: C.bays }, (_, i) => C.X * (i + 0.5) / C.bays), dh = 2.1, dt = 8.2;
  {
    const F = wallFrame(-HX, HZ, HX, HZ), E = wallFrame(HX, HZ, HX, -HZ), B = wallFrame(HX, -HZ, -HX, -HZ), Wl = wallFrame(-HX, -HZ, -HX, HZ), low = (n) => G('m_' + n), up = (n) => G(n === 'walls' || n === 'stone' || n === 'dark' || n === 'trim' || n === 'glass' ? 'm_upper' : 'm_' + n);
    const cutY = 10.4, r0 = [C.rows[0]], r1 = C.rows.slice(1), behind = (u) => Math.abs(u - HX) < p.w / 2 + 0.4;
    for (const f of [F, B]) {                                              // ten windows a floor (PICT); the same at the back is a GUESS. The porch covers where two would be
      const door = f === F;
      brickWall(low, f.P, f.L, C.g - 1.2, cutY, t, us, r0, C.half, { openRow: 0, skip: (u) => door && behind(u), holes: door ? [rect(HX - dh, HX + dh, 0, dt)] : [] });
      brickWall(up, f.P, f.L, cutY, C.eave - 0.02, t, us, r1, C.half, { openRow: -1 });
    }
    for (const f of [E, Wl]) {                                             // "no windows": the end toward the artist is blank (PICT); the other end a GUESS
      slab(G('m_walls'), { front: 'brick', back: 'back', side: 'brick' }, f.P, rect(0.02, f.L - 0.02, C.g - 1.2, cutY), { w0: 0, w1: t }); slab(G('m_upper'), { front: 'brick', back: 'back', side: 'brick' }, f.P, rect(0.02, f.L - 0.02, cutY, C.eave - 0.02), { w0: 0, w1: t });
    }
    doorFrame((n) => G('m_' + n), F.P, HX, t, { half: dh, v0: 0, v1: dt, casing: 0.5 });
    porch((n) => G('m_porch' + n), F.P, HX, p, C.g);
    const pair = [-1, 1].map((s) => singleLeaf(root, M, F, HX + s * dh, 0.04, { W: dh - 0.04, H: dt - 0.16, s: -s, w: 0.5, id: s < 0 ? 'front door' : 'front door, right leaf', angle: 1.5,
      draw: (g, W, H) => panelLeaf(g, W, H, { key: 'door', panels: [[0.16, 0.84, 0.07, 0.34], [0.16, 0.84, 0.41, 0.68], [0.16, 0.84, 0.75, 0.95]] }),
      route: { out: [0, C.g, HZ + p.d + 5], mid: [0, 0, HZ - t / 2], in: [0, 0, HZ - 6] }, hit: (q) => Math.abs(q.x) < p.w / 2 + 0.6 && q.z > HZ - 2 && q.z < HZ + p.d + 2.5 && q.y < p.h + 0.2 && q.y > -0.9 }));
    const cb = pair[0].pivot.rotation._onChangeCallback; pair[0].pivot.rotation._onChange(() => { cb(); pair[1].pivot.rotation.y = -pair[0].pivot.rotation.y; });     // the other leaf goes with it
    doors.push(pair[0]);

    // the roof, its cupola and chimneys
    const R = (n) => G(n === 'roof' ? 'r_colroof' : 'r_col' + n); hip(R, -HX, HX, -HZ, HZ, C.eave, C.rise, HZ, C.over);
    for (const [x, z, top] of D.colChim) chimney(G('r_colchim'), x, z, C.eave + 1, top);
    const q = D.cup, cg = G('r_cupola'), x0 = q.x, yr = C.eave + C.rise; cg.box('trim', [x0 - q.half - 0.9, yr - 4.5, -q.half - 0.9], [x0 + q.half + 0.9, q.base, q.half + 0.9]);
    for (const f of [wallFrame(x0 - q.half, q.half, x0 + q.half, q.half), wallFrame(x0 + q.half, q.half, x0 + q.half, -q.half), wallFrame(x0 + q.half, -q.half, x0 - q.half, -q.half), wallFrame(x0 - q.half, -q.half, x0 - q.half, q.half)]) {
      const m = f.L / 2, a = 1.75, c0 = q.base + 1.7, c1 = q.base + 7; slab(cg, { front: 'trim', back: 'sheath', side: 'trim', hole: 'trim' }, f.P, rect(0, f.L, q.base, q.body), { holes: [rect(m - a, m + a, c0, c1)], w0: 0, w1: 0.4 });
      for (let y = c0 + 0.15; y < c1; y += 0.42) cg.beam('louvre', f.P(m - a, y, 0.2), f.P(m + a, y, 0.2), 0.06, 0.46, { up: f.N.clone().multiplyScalar(-0.7).add(V(0, 0.7, 0)) }); bx(cg, f.P, m - a, m + a, c0, c1, 0.42, 0.5, 'dark');
      for (const [b0, b1] of [[0, 0.6], [f.L - 0.6, f.L]]) bx(cg, f.P, b0, b1, q.base, q.body, -0.12, 0);
    }
    cg.box('trim', [x0 - q.half - 0.5, q.body, -q.half - 0.5], [x0 + q.half + 0.5, q.body + 0.6, q.half + 0.5]); cg.box('trim', [x0 - q.half - 1.3, q.body + 0.6, -q.half - 1.3], [x0 + q.half + 1.3, q.top - 0.5, q.half + 1.3]); cg.box('lead', [x0 - q.half - 1.1, q.top - 0.5, -q.half - 1.1], [x0 + q.half + 1.1, q.top, q.half + 1.1]);
  }
  // ---------------- the Common Hall: "a Room of 80 by 42 in the clear" (REC). That it was on the first floor, and all its furnishing, is a GUESS
  const H = D.hall, plat = { x0: -IX, x1: -IX + 9, half: 9, y: 1 };
  {
    const g = G('m_floor'); g.box('floor', [-IX, -0.35, -IZ], [IX, 0, IZ], { keys: { '-b': 'sheath' } }); slab(g, { front: 'stone' }, PLAN, rect(-dh, dh, IZ, HZ), { w0: -0.3, w1: 0.01 });
    G('r_hallceiling').box('plaster', [-IX, H.top, -IZ], [IX, H.top + 0.4, IZ]);
    const F = wallFrame(-HX, HZ, HX, HZ), B = wallFrame(HX, -HZ, -HX, -HZ), behind = (u) => Math.abs(u - HX) < p.w / 2 + 0.4, [v0, v1] = C.rows[0];
    for (const f of [F, B]) slab(G('m_plaster'), { front: 'plaster', back: 'plaster', hole: 'plaster' }, f.P, rect(t, C.X - t, 0, H.top), { holes: [...us.filter((u) => f === B || !behind(u)).map((u) => rect(u - C.half, u + C.half, v0, v1)), ...(f === F ? [rect(HX - dh, HX + dh, 0, dt)] : [])], w0: t - 0.04, w1: t + 0.02, front: false, sides: false });
    for (const s of [-1, 1]) { const E = s < 0 ? wallFrame(-HX, -HZ, -HX, HZ) : wallFrame(HX, HZ, HX, -HZ); slab(G('m_plaster'), { front: 'plaster', back: 'plaster' }, E.P, rect(t, C.Z - t, 0, H.top), { w0: t - 0.04, w1: t + 0.02, front: false, sides: false }); }
    const tr = G('m_halltrim'); for (const s of [-1, 1]) { tr.box('trim', [-IX, 0, Math.min(s * IZ, s * (IZ - 0.1))], [s > 0 ? -dh - 0.5 : IX, 0.7, Math.max(s * IZ, s * (IZ - 0.1))]); if (s > 0) tr.box('trim', [dh + 0.5, 0, IZ - 0.1], [IX, 0.7, IZ]); tr.box('trim', [Math.min(s * IX, s * (IX - 0.1)), 0, -IZ], [Math.max(s * IX, s * (IX - 0.1)), 0.7, IZ]); }
    for (const z of [-7.6, 7.6]) { for (let i = 0; i < 6; i++) { const x = -30 + i * 12.6; tr.box('trim', [x - 0.35, 0, z - 0.35], [x + 0.35, H.top - 0.9, z + 0.35]); tr.box('trim', [x - 0.5, 0, z - 0.5], [x + 0.5, 0.5, z + 0.5]); tr.box('trim', [x - 0.5, H.top - 1.15, z - 0.5], [x + 0.5, H.top - 0.9, z + 0.5]); } tr.box('trim', [-IX, H.top - 0.9, z - 0.42], [IX, H.top, z + 0.42]); }   // posts under beams: no timber of those years would carry three floors over 42 ft (GUESS)
    const f = G('mf_hall'), P = plat; f.box('floor', [P.x0, 0, -P.half], [P.x1, P.y, P.half]); f.box('floor', [P.x1, 0, -2.4], [P.x1 + 1, P.y / 2, 2.4]);
    f.box('bench', [P.x1 - 3.2, P.y, -2.5], [P.x1 - 1.4, P.y + 2.9, 2.5]); f.box('bench', [P.x1 - 3.5, P.y + 2.9, -2.75], [P.x1 - 1.1, P.y + 3.05, 2.75]); f.box('leather', [P.x1 - 2.7, P.y + 3.05, -0.5], [P.x1 - 1.9, P.y + 3.3, 0.45]); f.box('paper', [P.x1 - 2.66, P.y + 3.3, -0.46], [P.x1 - 1.94, P.y + 3.36, 0.41]);
    for (const z of [-6.6, -5, 5, 6.6]) { const x = P.x0 + 2.2; f.box('bench', [x - 0.75, P.y + 1.4, z - 0.72], [x + 0.75, P.y + 1.52, z + 0.72]); for (const [a, b] of [[-0.65, -0.62], [0.65, -0.62], [-0.65, 0.62], [0.65, 0.62]]) f.box('bench', [x + a - 0.06, P.y, z + b - 0.06], [x + a + 0.06, P.y + (a < 0 ? 3.1 : 1.4), z + b + 0.06]); for (const y of [2.1, 2.9]) f.box('bench', [x - 0.71, P.y + y, z - 0.62], [x - 0.62, P.y + y + 0.22, z + 0.62]); }
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) {                // plain benches with a back rail, a middle aisle: about two hundred seats
      const x = -25.6 + i * 4.3; if (s > 0 && Math.abs(x) < 4.4) continue; const z0 = s > 0 ? 2.6 : -18.6, z1 = s > 0 ? (Math.abs(x) < 8.4 ? 12 : 18.6) : -2.6;
      f.box('bench', [x - 0.55, 1.36, z0], [x + 0.55, 1.5, z1]); f.box('bench', [x + 0.5, 2.45, z0], [x + 0.62, 2.9, z1]); for (const z of [z0 + 0.4, (z0 + z1) / 2, z1 - 0.4]) { f.box('bench', [x - 0.5, 0, z - 0.07], [x + 0.5, 1.36, z + 0.07]); f.box('bench', [x + 0.5, 0, z - 0.07], [x + 0.62, 2.45, z + 0.07]); }
    }
    stove(G('mf_stoves'), -30, 0, 17.4, H.top); stove(G('mf_stoves'), 30, 0, -17.6, H.top);
    for (const [x, z, y] of [[P.x1 - 2.3, -2, P.y + 3.05], [P.x1 - 2.3, 2, P.y + 3.05]]) { const c = G('mf_candles'); c.box('iron', [x - 0.22, y, z - 0.22], [x + 0.22, y + 0.06, z + 0.22]); c.box('paper', [x - 0.05, y + 0.06, z - 0.05], [x + 0.05, y + 0.6, z + 0.05]); G('mf_flames').box('flame', [x - 0.03, y + 0.62, z - 0.03], [x + 0.03, y + 0.78, z + 0.03]); }
  }

  // ================ the Steward's Inn, two ways: as drawn (76 by 51), and 107 by 36 read as its outline
  for (const way of ['drawn', 'long']) {
    const I = D.inn, { F: f, E: e, chim, at: spot, turn } = I[way], S0 = (n) => G((n === 'roof' || n === 'cornice' ? 'r_inn' : 'm_inn') + n + '@' + way), x0 = I.x, x1 = I.x + e, z1 = I.z, z0 = I.z - f, y0 = I.g - 1.5;
    const W = [wallFrame(x0, z0, x0, z1), wallFrame(x0, z1, x1, z1), wallFrame(x1, z1, x1, z0), wallFrame(x1, z0, x0, z0)], mid = f / 2, pw = 10.8;
    const draw = (S) => {
    W.forEach((w, i) => {                                                  // front: nine windows a floor; end: six (PICT). Back and far end the same (GUESS)
      const n = i % 2 ? 6 : 9, u = Array.from({ length: n }, (_, k) => w.L * (k + 0.5) / n), front = i === 0;
      brickWall(S, (a, b, c) => w.P(a, b, c), w.L, y0, I.eave - 0.02, I.t, u, I.rows, Math.min(I.half, w.L / n * 0.27), { skip: (q, r) => front && r === 0 && Math.abs(q - mid) < 1, holes: front ? [rect(mid - 1.9, mid + 1.9, -3.4, 4.4)] : [] });
      if (front) {
        const P = (a, b, c) => w.P(a, b - 3.4, c); doorFrame((q) => S(q), P, mid, I.t, { half: 1.9, v0: 0, v1: 7.8, casing: 0.45 }); bx(S('dark'), P, mid - 1.9, mid + 1.9, 0, 7.8, 0.5, 0.7, 'door'); bx(S('dark'), P, mid - 0.05, mid + 0.05, 0, 7.8, 0.44, 0.5, 'dark');
        porch((q) => S('porch' + q), P, mid, { w: pw, d: 5, h: 10 }, -0.6);
      }
    });
    hip(S, x0, x1, z0, z1, I.eave, I.rise * (way === 'long' ? 12 / 13 : 1), way === 'long' ? 12 : I.inset, I.over);
    for (const [a, b] of chim) { const cz = z1 - a, cx = x0 + b; chimney(S('chim'), cx, cz, I.eave + 1, 32.6, 1.1, 1.1); }
    };
    if (turn) turned(S0, new THREE.Matrix4().makeTranslation(spot[0], 0, spot[1]).multiply(new THREE.Matrix4().makeRotationY(turn * Math.PI / 180)).multiply(new THREE.Matrix4().makeTranslation(-I.x, 0, -I.z)), draw); else draw(S0);
  }

  // ================ "one wing of a Mansion House, 73 feet by 24, two stories" (REC): galleries before and behind, four chimneys, stairs at the end down from both galleries to the middle (PICT)
  {
    const w = D.wing, g = G('m_wing'), tr = G('m_wingtrim'), x0 = w.x, x1 = x0 + w.E, z1 = w.z, z0 = z1 - w.F, y0 = w.g, y1 = w.floor, e = w.eave, gl = w.gal, xm = (x0 + x1) / 2, R = e + w.rise, k = w.rise / (w.E / 2 + gl + 0.6);
    const F = wallFrame(x0, z0, x0, z1), N = wallFrame(x0, z1, x1, z1), B = wallFrame(x1, z1, x1, z0), Sx = wallFrame(x1, z0, x0, z0), under = (d) => R - 0.4 - k * d;
    for (const f of [F, B]) {
      const u = Array.from({ length: 8 }, (_, i) => f.L * (i + 0.5) / 8), wins = [[y1 + 2.4, y1 + 6.7], [y0 + 2.6, y0 + 7]], S = (n) => G('m_wing' + n);
      const holes = []; u.forEach((q, i) => wins.forEach(([a, b], r) => holes.push((i % 4 === 1 || i % 4 === 2) && i % 2 === (r ? 0 : 1) ? rect(q - 1.35, q + 1.35, r ? y0 + 0.2 : y1, b + 0.1) : rect(q - 1.25, q + 1.25, a, b))));
      slab(g, { front: 'brick', back: 'back', hole: 'brick' }, f.P, rect(0, f.L, y0 - 1.2, under(w.E / 2)), { holes, w0: 0, w1: 1 });
      for (const h of holes) { const a = h[0][0], b = h[1][0], c = h[0][1], d = h[2][1], dr = b - a > 2.6; if (dr) { bx(tr, f.P, a, b, c, d, 0.3, 0.5, 'door'); bx(tr, f.P, a, a + 0.2, c, d, 0.02, 0.5); bx(tr, f.P, b - 0.2, b, c, d, 0.02, 0.5); bx(tr, f.P, a, b, d - 0.2, d, 0.02, 0.5); } else { window2(S, f.P, (a + b) / 2, 1, { half: (b - a) / 2, v0: c, v1: d, cols: 3, rows: 2, casing: 0, cap: 0, sill: 0.2, depth: 0.3, inside: false }); bx(S('dark'), f.P, a, b, c, d, 0.6, 0.95, litPane() ? 'lit' : 'dark'); } }
      const o = f === F ? -1 : 1, xw = o < 0 ? x0 : x1, xo = xw + o * gl, X = (a, b) => [Math.min(a, b), Math.max(a, b)], [a, b] = X(xw, xo);     // the gallery on this side
      tr.box('deck', [a, y1 - 0.16, z0], [b, y1 - 0.02, z1 + 0.6]); tr.box('trim', [...[Math.min(xo, xo - o * 0.35)], y1 - 1.1, z0], [Math.max(xo, xo - o * 0.35), y1 - 0.16, z1 + 0.6]); tr.box('trim', [Math.min(xo, xo - o * 0.35), under(w.E / 2 + gl) - 0.75, z0], [Math.max(xo, xo - o * 0.35), under(w.E / 2 + gl) - 0.05, z1 + 0.6]);
      tr.box('stone', [a, y0 - 1, z0], [b, y0 + 0.12, z1 + 0.6]);
      for (let i = 0; i <= 8; i++) { const z = z0 + 0.25 + (w.F + 0.1) * i / 8; tr.box('trim', [Math.min(xo, xo - o * 0.45), y0 + 0.12, z - 0.22], [Math.max(xo, xo - o * 0.45), under(w.E / 2 + gl) - 0.1, z + 0.22]); }
      balustrade(tr, [V(xo - o * 0.22, y1 - 0.02, z0 + 0.3), V(xo - o * 0.22, y1 - 0.02, z1 + 0.35)], { h: 2.8, step: 0.6, key: 'trim', rail: 'trim', posts: false });
    }
    for (const f of [N, Sx]) slab(g, { front: 'brick', back: 'back' }, f.P, [[0.02, y0 - 1.2], [w.E - 0.02, y0 - 1.2], [w.E - 0.02, under(w.E / 2)], [w.E / 2, under(0)], [0.02, under(w.E / 2)]], { w0: 0, w1: 1 });
    const hw = w.E / 2 + gl + 0.6, rf = G('r_wing'), za = z0 - 0.8, zb = z1 + 1.4, sl = Math.hypot(hw, w.rise), ye = R - k * hw;
    for (const s of [-1, 1]) { const n = V(s * w.rise, hw, 0).normalize(), q = [V(xm + s * hw, ye, za), V(xm + s * hw, ye, zb), V(xm, R, zb), V(xm, R, za)], uv = [[0, 0], [zb - za, 0], [zb - za, sl], [0, sl]]; rf.quad('roofTop', q, uv, n); rf.quad('sheath', q.map((v) => v.clone().addScaledVector(n, -0.3)), uv, n.clone().negate()); for (const z of [za, zb]) rf.beam('trim', V(xm + s * hw, ye, z).addScaledVector(n, -0.25), V(xm, R, z).addScaledVector(n, -0.25), 0.14, 0.5, { up: n }); rf.box('trim', [Math.min(xm + s * hw, xm + s * (hw - 0.14)), ye - 0.45, za], [Math.max(xm + s * hw, xm + s * (hw - 0.14)), ye - 0.02, zb]); }
    for (const a of [0.14, 0.4, 0.64, 0.86]) chimney(G('r_wingchim'), xm, z1 - a * w.F, R - 2.4, R + 3.6, 0.9, 1.5);
    for (const s of [-1, 1]) {                                             // the two outside stairs, meeting at the foot
      const X0 = xm + s * (w.E / 2 + gl), X1 = xm + s * 3.4, n = 13, H2 = y1 - y0, z = z1 + 0.65, G2 = G('m_wingstair'); for (let i = 1; i < n; i++) { const a = X0 + (X1 - X0) * (i - 1) / (n - 1), b = X0 + (X1 - X0) * i / (n - 1), y = y1 - H2 * i / n; G2.box('deck', [Math.min(a, b) - 0.08, y - 0.14, z], [Math.max(a, b) + 0.08, y, z + 3.2]); }
      for (const zz of [z + 0.05, z + 3.1]) { G2.beam('trim', V(X0, y1 - 0.5, zz), V(X1, y0 + 0.3, zz), 0.16, 0.9); G2.beam('trim', V(X0, y1 + 2.7, zz), V(X1, y0 + 3.3, zz), 0.18, 0.2); for (let i = 0; i <= 4; i++) { const a = i / 4; const x = X0 + (X1 - X0) * a, y = y1 + (y0 - y1) * a; G2.box('trim', [x - 0.12, i === 4 ? y0 - 0.5 : y - 0.5, zz - 0.1], [x + 0.12, y + 3 + (i === 4 ? 0.4 : 0), zz + 0.1]); } }
      G2.box('trim', [X0 - 0.2, y0 - 0.8, z + 2.9], [X0 + 0.2, y1, z + 3.3]); G2.box('deck', [Math.min(X0, X0 - s * 1.2), y1 - 0.16, z1], [Math.max(X0, X0 - s * 1.2), y1 - 0.02, z + 3.2]);
    }
  }

  // ================ round about (PICT, the places FIT loosely): a house on the rise with its fenced garden, two small buildings toward the creek, the paths
  {
    const h = D.house, hy = groundAt(h.x, h.z - 10) + 1;
    plainHouse(G('y_house'), [h.x, h.x + h.E, h.z - h.F, h.z], { y: hy, ground: hy - 2.5, eave: 18.5, rise: 7, axis: 'z', wins: 3, ends: 0, stories: 2, hip: true, door: 'x0', win: [2.4, 7], keys: { wall: 'brick', roof: 'yardRoof' }, over: 1.2 });
    for (const [x, z] of [[h.x + 4, h.z - 4], [h.x + 4, h.z - h.F + 4], [h.x + h.E - 4, h.z - h.F / 2]]) chimney(G('y_house'), x, z, hy + 18, hy + 29, 1, 1);
    const small = (u, v, L, Wd, eave, rise, axis) => { const [x, z] = at(u, v), y = groundAt(x, z) + 0.6; plainHouse(G('y_small'), axis === 'x' ? [x, x + L, z - Wd, z] : [x, x + Wd, z - L, z], { y, ground: y - 2.2, eave, rise, axis, wins: 0, ends: 0, keys: { wall: 'plank' }, over: 0.8 }); return [x, y, z]; };
    const s1 = small(62, -392, 24, 17, 9, 6, 'x'); chimney(G('y_small'), s1[0] + 20, s1[2] - 8.5, s1[1] + 12, s1[1] + 19, 0.9, 0.9); small(98, -470, 30, 20, 13, 8, 'x'); small(80, -478, 12, 10, 7, 3, 'x');
    const pl = G('y_fence'), fence = (pts) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 0.95), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; for (let j = 0; j < n; j++) { const x = a[0] + dx * L * (j + 0.5) / n, z = a[1] + dz * L * (j + 0.5) / n, y = groundAt(x, z); pl.obox('trim', V(x, y + 1.9, z), V(dx, 0, dz), Y, V(-dz, 0, dx), [0.3, 2, 0.04]); if (j % 9 === 0) { const x2 = a[0] + dx * L * Math.min(1, (j + 9) / n), z2 = a[1] + dz * L * Math.min(1, (j + 9) / n); for (const q of [1, 3.1]) pl.beam('trim', V(a[0] + dx * L * j / n, groundAt(a[0] + dx * L * j / n, a[1] + dz * L * j / n) + q, a[1] + dz * L * j / n), V(x2, groundAt(x2, z2) + q, z2), 0.1, 0.25); } } } };
    fence([[HX + 1, 20], [h.x - 26, 92], [h.x - 14, 64]]); fence([[HX + 1, 6], [h.x - 30, 34], [h.x - 14, 64]]);
    const path = (pts, w, tag = '') => { const d = G('ground: paths' + tag); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 7), nx = -(b[1] - a[1]) / L * w / 2, nz = (b[0] - a[0]) / L * w / 2; for (let j = 0; j < n; j++) { const P2 = (q, s) => { const x = a[0] + (b[0] - a[0]) * q + s * nx, z = a[1] + (b[1] - a[1]) * q + s * nz; return V(x, groundAt(x, z) + 0.09, z); }, q = [P2(j / n, -1), P2(j / n, 1), P2((j + 1) / n, 1), P2((j + 1) / n, -1)]; d.quad('dirt', q, q.map((v) => [v.x, v.z]), Y); } } };
    path([[0, HZ + p.d + 2], [-8, 60], [-60, 88], [-170, 128], [-300, 168], [-372, 158], [-372, 100]], 7); path([[-372, 106], [-351, 104]], 6, '@drawn'); path([[-372, 76], [-319, 72]], 6, '@long'); path([[-372, 100], [-372, -20], [-362, -60]], 6); path([[-8, 60], [40, 78], [h.x - 22, 88], [h.x - 3, 44]], 6); path([[-170, 128], [-210, 260], [-268, 420]], 9);
    const wt = G('ground: creek'); for (let u = -1300; u < 1300; u += 40) { const q = [[u, -75], [u + 40, -75], [u + 40, 75], [u, 75]].map(([a, b]) => { const [x, z] = at(a, creekV(clamp(a, -1300, 1300)) + b); return V(x, -37.6, z); }); wt.quad('water', q, q.map((v) => [v.x, v.z]), Y); }
  }

  // ---------------- meshes, ground, switches
  const parts = meshes(geos, M, root);
  for (const [n, o] of Object.entries(parts)) if (/^(y_|ground|[mr]_(inn|wing))/.test(n)) o.userData.noPrint = true;      // the print is the college alone: the others stand too far off for one piece
  for (const n of ['mf_flames', 'mf_candles']) parts[n].userData.noPrint = true;
  for (const n of ['ground: paths', 'ground: paths@drawn', 'ground: paths@long', 'ground: creek', 'mf_flames']) parts[n].castShadow = false;
  const c0 = [-IX - 0.6, IX + 0.6, -IZ - 0.6, IZ + 0.6];
  const land = landWithHoles(M, groundAt, [c0], { near: 820, cell: 12, far: 2600 });
  root.add(land);
  for (const n of ['ground: paths', 'ground: paths@drawn', 'ground: paths@long']) drape(parts[n], land, { step: 5 });
  // "the hills": thick woods behind the college, right down to the level, and a bare slope at the right with the woods above it (PICT by eye)
  {
    let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), spots = [], bank = [], N = T.quality === 'low' ? 40 : 25;
    for (let u = -1050; u < 1000; u += N) for (let v = 120; v < 1100; v += N) {
      const a = u + (rnd() - 0.5) * N, b = v + (rnd() - 0.5) * N, edge = a < 40 ? 165 + 16 * Math.sin(a / 47) : 165 + (a - 40) * 1.25 + 18 * Math.sin(a / 39);
      if (b < edge || b > Math.max(edge + 300, 830) || rnd() < 0.06) continue;
      const [x, z] = at(a, b); spots.push([x, z, (T.quality === 'low' ? 1.3 : 0.95) + rnd() * 0.4]);
    }
    for (let u = -620; u < 560; u += T.quality === 'low' ? 13 : 6) { const b = creekV(u) + 46 + rnd() * 105, [x, z] = at(u + rnd() * 9, b); bank.push([x, z, 0.42 + rnd() * 0.4]); }   // the thicket along the creek's bank

    root.add(woods(spots, { ground: groundAt, seed: 5 }), woods(bank, { ground: groundAt, seed: 9, sink: 21 }));
  }
  const lamp = (x, y, z, c, i, dist = 0) => { const l = new THREE.PointLight(c, i, dist, 2); l.position.set(x, y, z); root.add(l); return l; };
  const day = [-27, -9, 9, 27].flatMap((x) => [lamp(x, 7.6, 12, 0xf6efe2, 26), lamp(x, 7.6, -12, 0xf6efe2, 26)]), cand = [lamp(plat.x1 - 2.3, 5.4, -2, 0xffc070, 34, 60), lamp(plat.x1 - 2.3, 5.4, 2, 0xffc070, 34, 60)];
  const want = Object.fromEntries(Object.keys(parts).map((n) => [n, n.split('@')[1] || '']));
  let cutOn = false, inside = false;
  const apply = () => {
    const eve = st.light === 'evening';
    for (const [n, o] of Object.entries(parts)) o.visible = (!want[n] || want[n] === st.inn) && !(n[1] === 'f' && st.furniture !== 'on') && !(cutOn && (n.startsWith('r_col') || n === 'r_cupola' || n === 'm_upper' || n === 'r_hallceiling'));
    parts.mf_flames.visible = eve && st.furniture === 'on';
    M.lit.emissiveIntensity = eve ? 0.95 : 0;
    for (const l of day) l.visible = inside && !eve; for (const l of cand) l.visible = inside && eve && st.furniture === 'on';
  };
  const setFinish = (n, v) => { st[n] = v; apply(); };
  const room = () => { const b = inside || cutOn ? 1 : 0.16; M.plaster.color.setRGB(0.871 * b, 0.831 * b, 0.738 * b); };      // from outside by day a room behind glass looks dark
  const onCut = (on) => { cutOn = on; room(); apply(); }, onMode = (m) => { inside = m === 'in'; room(); apply(); };
  const NIGHT = { top: 0x141d33, horizon: 0x56536a, fog: 0x3b3d4e, cloudLight: 0.3, sun: [-120, 150, 120], sunColor: 0x9db2e0, sunIntensity: 0.55, hemi: 0.24, env: 0.28, exposure: 1.45, envIn: 0.12, exposureIn: 1.5 };
  const atmosphere = () => (st.light === 'evening' ? NIGHT : null);
  const canStand = (x, z, y, open) => {
    if (open && Math.abs(x) < dh - 0.4 && z > IZ - 1.5 && z < HZ + p.d) return 0;
    if (Math.abs(x) > IX - 0.6 || Math.abs(z) > IZ - 0.6) return null;
    if (st.furniture === 'on') {
      if (x < plat.x1 && Math.abs(z) < plat.half) return x > plat.x1 - 4 && Math.abs(z) < 3.2 ? (x < plat.x1 - 3.4 ? plat.y : null) : plat.y;
      for (let i = 0; i < 12; i++) { const bxx = -25.6 + i * 4.3; if (Math.abs(x - bxx) < 0.95) { if (z < -2.2 && z > -19) return null; if (z > 2.2 && Math.abs(bxx) >= 4.4 && z < (Math.abs(bxx) < 8.4 ? 12.4 : 19)) return null; } }
    }
    return 0;
  };
  apply();
  return { root, parts, materials: M, setFinish, onCut, onMode, doors, canStand, atmosphere, via: () => [], floors: [parts.m_floor, parts.mf_hall].filter(Boolean), state: st, noGroundPlane: true, groundAt };
}
