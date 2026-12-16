// Upper Spencer Meetinghouse (Upper Spencer Church of Christ, Montgomery County, Kentucky; "Erected in 1845"): the 3D
// model, built in code.
//
// Units are FEET. Axes: x to the right across the front, y up, z out of the front; the origin is the centre of the church's
// floor, y = 0 at the door sills, the front wall at z = +23. Which way the front faces is not recorded here.
// No measurement of the building was found. FIT: worked out from the site's five photographs of 2011 together
// (planning/3d-models/upper-spencer/measure_photos.py), with clapboards and door height as the ruler. PHOTO: read off a
// photograph. GUESS: no source. See planning/3d-models/upper-spencer/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, frameP, PLAN, std, meshes } from '../kit.js';
import { churchWalls, dressWall, doorCase, leafPair, gableRoof, churchPew, landMesh, signTexture } from '../frame-church.js';

export const D = {
  LX: 17, LZ: 23,                       // 34 x 46 ft (FIT: the length is 2.68 half widths, +/- 1 ft beyond the scale's own error)
  t: 0.6,                               // GUESS: 4 in. studs, boards and plaster
  plate: 10.6, soffit: 10.55, foot: -1.0,                                  // FIT
  roof: { eave: 18.56, yEave: 11.4, yRidge: 22.7, verge: 1.36 },           // FIT: 31 degrees
  door: { xs: [-6.3, 6.3], half: 2.04, head: 6.65, transom: 7.35, top: 9.75, cap: 10.75, side: 0.75 },   // FIT
  win: { zs: [12.4, 0, -12.4], half: 1.45, v0: 1.0, v1: 8.6, cols: 2, rows: 2 },                         // FIT (sizes, places); GUESS (panes)
  ceiling: 11.2,                        // GUESS
  deck: { x0: -8.6, x1: 9.3, y: -0.35, out: 4.5, steps: 6, tread: 0.85 },  // FIT
  ramp: { x1: 24.7, y1: -2.3, z0: 1.1, z1: 4.5 },                          // FIT
  wing: { x1: 34.5, z0: 12, z1: -6, plate: 6.2, yEave: 5.75, yRidge: 10.4, doorX: 25.3 },   // FIT (front and length +/- 2 ft); GUESS (depth)
  platform: { half: 7.5, z: -13.5, y: 0.67 },                              // GUESS
};
const { LX, LZ, t } = D;
const IX = LX - t, IZ = LZ - t;
// the hilltop falls to the left and the front (FIT at the corners, the steps' foot and the ramp's)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const groundAt = (x, z) => {
  const zf = Math.max(0, clamp(z, -60, 14 + LZ) - LZ);
  return -2.7 + 0.09 * clamp(x, -34, 14) - 0.03 * clamp(x - 14, 0, 30) - 0.12 * zf - 0.00035 * Math.min(4000, Math.max(0, x * x + z * z - 3600));
};

export const CONFIG = {
  title: 'Upper Spencer Meetinghouse',
  file: 'upper-spencer-meetinghouse',
  stl: { scale: 100, header: 'Upper Spencer Meetinghouse, Montgomery Co. KY, 1:100, millimetres' },
  eye: 5.25,
  ground: -2.7,
  center: [0, 0, 0],
  fov: { out: 40, in: 66 },
  exposure: { out: 1.0, in: 1.25 },
  fog: [260, 900],
  sun: { pos: [-45, 90, 80], target: [4, 4, 0], box: 62, far: 300, mapSize: 2048, intensity: 2.7 },
  orbit: { min: 26, max: 170, polar: 1.52, box: [[-30, -2, -36], [40, 24, 40]], safe: 60, safeY: 12 },
  inLights: [[0, 7.4, -12, 0xfff6e8, 50], [0, 7.4, 2, 0xfff6e8, 50], [0, 7.4, 15, 0xfff6e8, 40], [-11, 8, -4, 0xfff6e8, 26], [11, 8, 8, 0xfff6e8, 26]],
  horizon: { hills: 1.4 },
  trees: { n: 13, rMin: 130, rMax: 210, seed: 21 },        // an open hilltop, woods beyond (PHOTO); the trees' places GUESS
  layers: { siding: 1 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: ['roof', 'cornice', 'ceiling'],
  views: {
    outside: { mode: 'out', pos: [-27, 5, 67], target: [3, 5, 6] },
    doors: { mode: 'out', pos: [-3, 4, 45], target: [0, 5.5, 20] },
    side: { mode: 'out', pos: [-56, 4, 34], target: [-10, 5, 0] },
    inside: { mode: 'in', pos: [6.3, 0, 20.6], yaw: 20, pitch: -2 },
    pulpit: { mode: 'in', pos: [0, 0, -7.6], yaw: 0, pitch: -6 },
    preacher: { mode: 'in', pos: [0, 0.67, -18.8], yaw: 180, pitch: -5 },
    wing: { mode: 'out', pos: [52, 8, 46], target: [18, 4, 4] },
    plan: { mode: 'out', pos: [6, 92, 0.5], target: [6, 0, 0], cut: true },
  },
  reveal: { roof: 'out:-34,26,56:0,12,4', wing: 'wing', front: 'out:-3,4,45:0,5.5,20', doors: 'doors', fittings: 'out:0,10,52:0,12,20' },
  hint: {},
};

function makeMaterials(T) {
  const clap = T.clapWhite;
  return {
    siding: std({ map: clap, color: 0xf6f5f0, roughness: 0.75 }),
    sheath: std({ map: T.boards, color: 0xb9a68c, roughness: 0.95 }),
    plaster: std({ map: T.plasterWarm || T.plaster, color: 0xfbf6e6, roughness: 0.92 }),           // cream (VIDEO)
    trim: std({ color: 0xf2f1ec, roughness: 0.6 }),
    sill: std({ color: 0x8d8f8d, roughness: 0.8 }),
    doorGrey: std({ color: 0xb3b3ae, roughness: 0.6 }),
    doorWhite: std({ color: 0xeceae2, roughness: 0.6 }),
    lace: std({ color: 0xd9d2bf, roughness: 0.95, side: THREE.DoubleSide }),
    amber: std({ color: 0xd9a728, roughness: 0.25, transparent: true, opacity: 0.8, side: THREE.DoubleSide }),
    roofTop: std({ map: T.seams, color: 0x8f9396, roughness: 0.45, metalness: 0.4 }),
    roofEdge: std({ color: 0x6b6f72, roughness: 0.6, metalness: 0.2 }),
    floor: std({ map: T.floorPine, color: 0xd9bf95, roughness: 0.55 }),
    under: std({ map: T.boards, color: 0x8a7a66, roughness: 1 }),
    deck: std({ map: T.boardsGrey, color: 0xb4bac2, roughness: 0.85 }),                            // grey paint (PHOTO)
    rail: std({ map: T.boardsGrey, color: 0xffeccd, roughness: 0.9 }),                                 // bare new rails (PHOTO)
    stone: std({ map: T.rubbleLime, color: 0xd2cdbf, roughness: 0.95 }),
    step: std({ map: T.stone, color: 0xd0cbbe, roughness: 0.9 }),
    pew: std({ map: T.timber, color: 0xb98a62, roughness: 0.5 }),
    pulpit: std({ map: T.timber, color: 0x96583a, roughness: 0.4 }),
    chair: std({ map: T.timber, color: 0x5a4138, roughness: 0.4 }),
    iron: std({ color: 0x2a2825, roughness: 0.55, metalness: 0.5 }),
    tin: std({ color: 0xd8dad8, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide }),
    signBoard: std({ map: signTexture(['UPPER SPENCER', 'CHURCH of CHRIST'], { font: 'bold 38px Arial, sans-serif' }), roughness: 0.7 }),
    glass: std({ color: 0xbdd0d6, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    grass: std({ map: T.grass, roughness: 1 }),
  };
}

export function build(T) {
  const M = makeMaterials(T);
  const root = new THREE.Group();
  root.name = 'Upper Spencer Meetinghouse';
  const geos = {}, G = (n) => geos[n] || (geos[n] = new Geo());
  const st = { roof: 'metal', wing: 'on', front: 'deck', doors: 'glazed', fittings: 'on' };
  const doors = [], pairs = [];

  // ---------------- roof, walls
  const roof = gableRoof(G, { LX, LZ, ...D.roof, plate: D.plate, soffit: D.soffit, ret: 2.6 });
  const walls = churchWalls({ LX, LZ, doors: D.door.xs, left: D.win.zs, right: [-12.4] });   // right side: unseen behind the wing; one window GUESS
  for (const w of walls) {
    dressWall(G, w, { LX, t, foot: D.foot, plate: D.plate, ceiling: D.ceiling, under: roof.under, door: D.door, win: D.win });
    // skirting of the same boards down to the sloping ground (PHOTO, left front corner)
    const g0 = (u) => { const p = w.P(u, 0, 0); return groundAt(p.x, p.z) - 0.5; };
    slab(G('skirt'), { front: 'siding', back: 'under', side: 'siding' }, w.P, [[0.05, g0(0)], [w.L - 0.05, g0(w.L)], [w.L - 0.05, D.foot], [0.05, D.foot]], { w0: 0.06, w1: 0.2 });
  }
  const front = walls[0];

  // ---------------- two pairs of doors under transoms with a border of small panes, some of them amber (PHOTO)
  for (const x of D.door.xs) {
    const u = x + LX, { half, head, transom, top } = D.door;
    doorCase(G, front, u, t, D.door);
    const u0 = u - half + 0.14, u1 = u + half - 0.14, v0 = transom, v1 = top - 0.14, n = 0.36, w = 0.18, b = 0.045;
    const us = [u0, u0 + n, u, u1 - n, u1], vs = [v0, v0 + n, (v0 + v1) / 2, v1 - n, v1];
    for (const a of us) slab(G('trim'), { front: 'trim' }, front.P, rect(a - b, a + b, v0, v1), { w0: w - 0.05, w1: w + 0.05 });
    for (const a of vs) slab(G('trim'), { front: 'trim' }, front.P, rect(u0, u1, a - b, a + b), { w0: w - 0.05, w1: w + 0.05 });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const corner = (i === 0 || i === 3) && (j === 0 || j === 3);
      G('glass').face(corner ? 'amber' : 'glass', rect(us[i], us[i + 1], vs[j], vs[j + 1]), [], (q) => front.P(q[0], q[1], w), V(0, 0, 1));
    }
    const frameLeaf = (key, g, W, H, low) => {
      const z = 0.07, st0 = 0.22;
      g.box(key, [0, 0, -z], [st0, H, z]); g.box(key, [W - st0, 0, -z], [W, H, z]);
      g.box(key, [st0, 0, -z], [W - st0, low, z]); g.box(key, [st0, H - 0.24, -z], [W - st0, H, z]);
    };
    pairs.push(leafPair(root, M, front, u, { half, head, t, id: x < 0 ? 'left door' : 'right door',
      draws: {
        glazed: (g, W, H) => {                                   // two lights over a panel, lace curtains behind (PHOTO)
          frameLeaf('doorGrey', g, W, H, 1.35);
          g.box('doorGrey', [0.22, 4.0, -0.07], [W - 0.22, 4.14, 0.07]);
          g.box('lace', [0.2, 1.35, -0.012], [W - 0.2, H - 0.22, 0.012]);
        },
        panelled: (g, W, H) => {                                 // GUESS: the doors of 1845 are not recorded
          frameLeaf('doorWhite', g, W, H, 0.6);
          g.box('doorWhite', [0.22, 3.0, -0.07], [W - 0.22, 3.4, 0.07]);
          g.box('doorWhite', [0.2, 0.5, -0.035], [W - 0.2, H - 0.2, 0.035]);
        },
      },
      route: { out: [x, -0.35, LZ + 14], mid: [x, 0, LZ - t / 2], in: [x, 0, LZ - 5] },
      hit: (p) => p.z > LZ - t - 0.3 && p.z < LZ + 0.5 && Math.abs(p.x - x) < half && p.y > -0.2 && p.y < head }));
  }
  for (const p of pairs) doors.push(p.door);

  // ---------------- the gable: cross, lamp on its pipe, sign board (PHOTO: their places are FIT)
  {
    const g = G('fittings'), z = LZ;
    g.box('trim', [-0.42, 14.6, z], [0.02, 19.0, z + 0.14]); g.box('trim', [-1.65, 17.15, z + 0.02], [1.2, 17.75, z + 0.16]);
    g.beam('iron', V(0.1, 11.95, z), V(0.1, 12.0, z + 1.9), 0.07, 0.07);
    g.addBuffer('tin', new THREE.CylinderGeometry(0.1, 0.55, 0.35, 16, 1, true), new THREE.Matrix4().makeTranslation(0.1, 11.75, z + 2.0));
    slab(g, { front: 'signBoard', back: 'trim', side: 'trim' }, frameP(V(0, 0, z), V(1, 0, 0), Y, V(0, 0, -1)),
      [[-1.05, 9.35], [0.85, 9.35], [1.15, 10.55], [-0.75, 10.55]], { w0: -0.1, w1: 0, uv: (q) => [(q[0] + 1.15) / 2.3, (q[1] - 9.35) / 1.2] });
  }

  // ---------------- 2011: a grey wooden deck and steps across the front, with three rails, and a ramp to the right (FIT)
  {
    const g = G('deck'), d = D.deck, z1 = LZ + d.out, nR = d.steps + 1, foot = -4.15, rise = (d.y - foot) / nR;
    g.box('deck', [d.x0, d.y - 0.12, LZ + 0.02], [d.x1, d.y, z1]);
    for (let z = LZ + 0.6; z < z1; z += 0.5) g.box('under', [d.x0, d.y - 0.001, z], [d.x1, d.y + 0.002, z + 0.02]);
    for (let k = 1; k <= d.steps; k++) {
      const y = d.y - k * rise, za = z1 + (k - 1) * d.tread;
      g.box('deck', [d.x0, y - 0.12, za], [d.x1, y, za + d.tread + 0.08]);
      g.box('deck', [d.x0, y, za + 0.0], [d.x1, y + rise - 0.12, za + 0.06]);
    }
    const zf = z1 + d.steps * d.tread;
    g.box('deck', [d.x0, foot, zf], [d.x1, foot + rise - 0.12, zf + 0.06]);
    for (const x of [d.x0, d.x1]) {                                                                    // strings
      const sgn = x < 0 ? -1 : 1, P = frameP(V(x, 0, 0), V(0, 0, 1), Y, V(sgn, 0, 0));
      slab(g, { front: 'deck' }, P, [[LZ + 0.05, foot - 0.4], [zf + 0.1, foot - 0.4], [zf + 0.1, foot + rise], [z1, d.y - 0.1], [LZ + 0.05, d.y - 0.1]], { w0: -0.04, w1: 0.06 });
    }
    for (const x of [d.x0 + 0.1, 0.4, d.x1 - 0.1]) {                                                   // handrails
      g.box('deck', [x - 0.15, d.y - 0.6, z1 - 0.5], [x + 0.15, 2.9, z1 - 0.2]);
      g.box('deck', [x - 0.15, foot - 0.4, zf - 0.35], [x + 0.15, -1.3, zf - 0.05]);
      g.beam('rail', V(x, 3.15, z1 - 0.75), V(x, -1.55, zf + 0.35), 0.45, 0.14);
    }
    g.box('deck', [d.x0 - 0.05, d.y, LZ + 0.1], [d.x0 + 0.2, 2.9, LZ + 0.4]); g.beam('deck', V(d.x0 + 0.1, 2.95, LZ + 0.1), V(d.x0 + 0.1, 2.95, z1 - 0.2), 0.3, 0.12);
    const r = D.ramp, za = LZ + r.z0, zb = LZ + r.z1;                                                  // ramp
    const at = (x) => d.y + (r.y1 - d.y) * (x - d.x1) / (r.x1 - d.x1);
    for (let x = d.x1; x < r.x1 - 0.4; x += 0.5) g.beam('deck', V(x + 0.25, at(x + 0.25) - 0.06, za), V(x + 0.25, at(x + 0.25) - 0.06, zb), 0.47, 0.12);
    for (const z of [za, zb]) g.beam('deck', V(d.x1, at(d.x1) - 0.42, z), V(r.x1, at(r.x1) - 0.3, z), 0.12, 0.75);
    for (const z of [za + 0.1, zb - 0.1]) {
      for (const x of [17, r.x1 - 0.2]) g.box('deck', [x - 0.16, groundAt(x, z) - 0.4, z - 0.16], [x + 0.16, at(x) + 2.9, z + 0.16]);
      g.beam('deck', V(d.x1 - 0.1, 3.0, z), V(r.x1, at(r.x1) + 3.0, z), 0.35, 0.12);
    }
  }
  // GUESS (before the deck): a flight of stone steps at each door, on the falling ground
  for (const x of D.door.xs) {
    const g = G('stoneSteps'), gy = groundAt(x, LZ + 3), n = Math.ceil((-0.1 - gy) / 0.62);
    for (let k = 0; k < n; k++) g.box('step', [x - 2.7, gy - 0.6, LZ + 0.05], [x + 2.7, -0.12 - k * 0.62, LZ + 1.6 + k * 1.0]);
  }

  // ---------------- the side wing: low, white boards, a metal roof with the rafter ends showing, its own door (PHOTO)
  {
    const g = G('wing'), w = D.wing, zm = (w.z0 + w.z1) / 2, hz = (w.z0 - w.z1) / 2, k = (w.yRidge - w.yEave) / (hz + 1);
    const top = (z) => w.yRidge - k * Math.abs(z - zm);
    const Pf = frameP(V(LX, 0, w.z0), V(1, 0, 0), Y, V(0, 0, -1)), L = w.x1 - LX, du = w.doorX - LX;
    const bot = (x, z) => groundAt(x, z) - 0.6;
    slab(g, { front: 'siding', back: 'sheath' }, Pf, [[0, bot(LX, w.z0)], [L, bot(w.x1, w.z0)], [L, w.plate], [0, w.plate]], { w1: 0.4, holes: [rect(du - 1.35, du + 1.35, -1.65, 5.1)] });
    const b = (u0, u1, v0, v1, a, c, key = 'trim') => slab(g, { front: key }, Pf, rect(u0, u1, v0, v1), { w0: a, w1: c });
    b(du - 1.8, du - 1.35, -1.65, 5.55, -0.06, 0.1); b(du + 1.35, du + 1.8, -1.65, 5.55, -0.06, 0.1); b(du - 1.35, du + 1.35, 5.1, 5.55, -0.06, 0.1);
    b(du - 1.35, du + 1.35, -1.65, 1.6, 0.08, 0.2, 'doorGrey'); b(du - 1.35, du + 1.35, 4.65, 5.1, 0.08, 0.2, 'doorGrey');
    b(du - 1.35, du - 0.9, 1.6, 4.65, 0.08, 0.2, 'doorGrey'); b(du + 0.9, du + 1.35, 1.6, 4.65, 0.08, 0.2, 'doorGrey'); b(du - 0.9, du + 0.9, 1.6, 4.65, 0.14, 0.17, 'lace');
    const Pb = frameP(V(w.x1, 0, w.z1), V(-1, 0, 0), Y, V(0, 0, 1));
    slab(g, { front: 'siding', back: 'sheath' }, Pb, [[0, bot(w.x1, w.z1)], [L, bot(LX, w.z1)], [L, w.plate], [0, w.plate]], { w1: 0.4 });
    const Pe = frameP(V(w.x1, 0, w.z0), V(0, 0, -1), Y, V(-1, 0, 0));
    slab(g, { front: 'siding', back: 'sheath' }, Pe, [[0, bot(w.x1, w.z0)], [2 * hz, bot(w.x1, w.z1)], [2 * hz, w.plate], [hz, top(zm) - 0.3], [0, w.plate]], { w1: 0.4 });
    for (const [z, s] of [[w.z0, 1], [w.z1, -1]]) g.box('trim', [w.x1 - 0.4, bot(w.x1, z), z - 0.05], [w.x1 + 0.05, w.plate, z + 0.05 * s + 0.01]);
    const A = Math.atan(k), S = Math.sin(A), C = Math.cos(A), sl = (hz + 1) / C;
    for (const s of [-1, 1]) {
      const R = (x, q, d) => V(x, w.yEave, zm + s * (hz + 1)).addScaledVector(V(0, S, -s * C), q).addScaledVector(V(0, C, s * S), d), n = V(0, C, s * S);
      const xa = LX - 0.02, xb = w.x1 + 0.9, q4 = [[xa, 0], [xb, 0], [xb, sl], [xa, sl]];
      g.quad('wingTop', [R(xa, 0, 0), R(xb, 0, 0), R(xb, sl, 0), R(xa, sl, 0)], q4, n);
      g.quad('under', [R(xa, 0, -0.12), R(xb, 0, -0.12), R(xb, sl, -0.12), R(xa, sl, -0.12)], q4, n.clone().negate());
      g.quad('roofEdge', [R(xa, 0, -0.12), R(xb, 0, -0.12), R(xb, 0, 0), R(xa, 0, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, 0, s));
      g.quad('trim', [R(xb, 0, -0.5), R(xb, sl, -0.5), R(xb, sl, 0), R(xb, 0, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(1, 0, 0));
      for (let x = LX + 0.9; x < w.x1; x += 2) g.beam('trim', R(x, 0.12, -0.34), R(x, 2.0, -0.34), 0.17, 0.4, { up: n });   // rafter tails
    }
    g.box('wingTop', [LX, w.yRidge - 0.08, zm - 0.3], [w.x1 + 0.9, w.yRidge + 0.06, zm + 0.3]);
  }
  M.wingTop = std({ map: T.seams, color: 0x8f9396, roughness: 0.45, metalness: 0.4 });

  // ---------------- inside. Only the wall behind the pulpit, the pulpit and two chairs are known (VIDEO); the rest GUESS
  slab(G('floor'), { front: 'under', back: 'floor', side: 'floor' }, PLAN, rect(-IX + 0.01, IX - 0.01, -IZ + 0.01, IZ - 0.01), { w0: -0.1, w1: 0, front: false });
  slab(G('ceiling'), { front: 'plaster', back: 'under' }, PLAN, rect(-IX, IX, -IZ, IZ), { w0: D.ceiling, w1: D.ceiling + 0.08 });
  {
    const g = G('recess'), zw = -IZ + 2.4, a = 4.3, b = 2.4, H = D.ceiling;                   // the canted recess: about 5 ft of flat wall (VIDEO)
    for (const s of [-1, 1]) {
      g.quad('plaster', [V(s * IX, 0, zw), V(s * a, 0, zw), V(s * a, H, zw), V(s * IX, H, zw)], [[0, 0], [IX - a, 0], [IX - a, H], [0, H]], V(0, 0, 1));
      g.quad('plaster', [V(s * a, 0, zw), V(s * b, 0, -IZ + 0.08), V(s * b, H, -IZ + 0.08), V(s * a, H, zw)], [[0, 0], [3, 0], [3, H], [0, H]], V(-s * 2.32, 0, 1.9).normalize());
      G('trim').box('trim', [Math.min(s * a, s * IX), 0, zw], [Math.max(s * a, s * IX), 0.55, zw + 0.07]);
    }
    for (const s of [-1, 1]) G('trim').box('trim', [Math.min(s * IX, s * (IX - 0.07)), 0, zw], [Math.max(s * IX, s * (IX - 0.07)), 0.55, IZ]);
    // platform
    const p = D.platform;
    slab(G('platform'), { front: 'floor', back: 'floor', side: 'pulpit' }, PLAN, [[-p.half, zw], [-a, zw], [-b, -IZ + 0.1], [b, -IZ + 0.1], [a, zw], [p.half, zw], [p.half, p.z], [-p.half, p.z]], { w0: 0, w1: p.y, front: false });
    G('platform').box('floor', [-1.8, 0, p.z], [1.8, p.y / 2, p.z + 1]);
  }
  {
    // the pulpit: "Old Pulpit Lectern Used By 'Raccoon' John Smith" (the site's caption); a panelled desk with scrolled
    // brackets, a moulded top about 3 ft 5 in. wide and a lectern box (VIDEO; sizes against the standing speaker)
    const g = G('pulpit'), y = D.platform.y, z = -16.4;
    g.box('pulpit', [-1.25, y, z - 0.85], [1.25, y + 0.22, z + 0.85]); g.box('pulpit', [-1.12, y + 0.22, z - 0.72], [1.12, y + 0.48, z + 0.72]);
    g.box('pulpit', [-0.95, y + 0.48, z - 0.55], [0.95, y + 2.95, z + 0.55]);
    for (const s of [-1, 1]) g.box('pulpit', [Math.min(s * 0.95, s * 0.62), y + 0.48, z + 0.55], [Math.max(s * 0.95, s * 0.62), y + 2.95, z + 0.6]);
    for (const [a, b, c] of [[0.45, 0.55, 0.6], [0.36, 0.64, 0.55], [0.25, 0.72, 0.62]]) g.box('pulpit', [-a, y + b, z + 0.55], [a, y + 3.4 - b, z + c]);
    // scroll-cut brackets at the four corners, flat to the sides
    const br = [[0, 0.55], [0.12, 0.55], [0.2, 0.75], [0.14, 0.95], [0.3, 1.05], [0.36, 1.25], [0.24, 1.42], [0.14, 1.5], [0.2, 1.75], [0.42, 1.78], [0.55, 1.95],
      [0.5, 2.15], [0.34, 2.2], [0.36, 2.4], [0.56, 2.5], [0.66, 2.7], [0.66, 2.95], [0, 2.95]];
    for (const s of [-1, 1]) for (const zz of [-0.42, 0.42]) slab(g, { front: 'pulpit' }, frameP(V(s * 0.95, y, z + zz), V(s, 0, 0), Y, V(0, 0, -1)), br, { w0: -0.08, w1: 0.08 });
    g.box('pulpit', [-1.55, y + 2.95, z - 0.78], [1.55, y + 3.12, z + 0.8]); g.box('pulpit', [-1.72, y + 3.12, z - 0.9], [1.72, y + 3.3, z + 0.95]);
    const Pb = frameP(V(0, y + 3.3, z), V(0, 0, 1), Y, V(1, 0, 0));
    slab(g, { front: 'pulpit' }, Pb, [[-0.6, 0], [0.62, 0], [0.62, 0.5], [-0.6, 0.3]], { w0: -0.68, w1: 0.68 });
    g.box('pulpit', [-0.78, y + 3.3, z - 0.7], [0.78, y + 3.37, z + 0.72]);
    // two dark chairs with arched, spindled backs, against the wall (VIDEO)
    for (const x of [-3.1, 3.1]) {
      const zc = -IZ + 2.6, c = G('chairs'), P = (u, v, w) => V(x + u, y + v, zc + w);
      for (const sx of [-1, 1]) {
        c.beam('chair', P(sx * 0.62, 0, 0.6), P(sx * 0.62, 1.45, 0.6), 0.13, 0.13);
        c.beam('chair', P(sx * 0.6, 0, -0.62), P(sx * 0.55, 1.4, -0.5), 0.13, 0.13);
        c.beam('chair', P(sx * 0.56, 1.4, -0.5), P(sx * 0.6, 3.2, -0.8), 0.2, 0.12);
      }
      c.box('chair', [x - 0.75, y + 1.4, zc - 0.62], [x + 0.75, y + 1.55, zc + 0.75]);
      const arch = []; for (let i = 0; i <= 8; i++) arch.push([0.7 * Math.cos(Math.PI * i / 8), 3.15 + 0.45 * Math.sin(Math.PI * i / 8)]);
      const back = [[-0.7, 2.75], ...Array.from({ length: 7 }, (_, i) => [0.5 * Math.cos(Math.PI * (7 - i) / 8), 2.75 + 0.22 * Math.sin(Math.PI * (7 - i) / 8)]), [0.7, 2.75], ...arch];
      slab(c, { front: 'chair' }, frameP(V(x, y, zc - 0.76), V(1, 0, 0), Y, V(0, 0, 1)), back, { w0: -0.04, w1: 0.05 });
      for (let i = -3; i <= 3; i++) c.beam('chair', P(i * 0.14, 1.55, -0.53), P(i * 0.15, 2.95, -0.75), 0.05, 0.05);
    }
  }
  {                                                                                           // plain pews in three blocks, an aisle in from each door (GUESS)
    const g = G('pews');
    for (let k = 0; k < 10; k++) {
      const z = 15.4 - k * 2.85;
      for (const [x0, x1] of [[-IX + 0.2, -8.3], [-4.4, 4.4], [8.3, IX - 0.2]]) churchPew(g, 'pew', x0, x1, z);
    }
  }

  // ---------------- meshes, ground
  const parts = meshes(geos, M, root);
  const land = landMesh(M, groundAt);
  root.add(land);

  let cutOn = false;
  const show = (n, on) => { if (parts[n]) parts[n].visible = on; };
  const apply = () => {
    const r = st.roof;
    M.roofTop.map = r === 'metal' ? T.seams : T.shingles;
    M.roofTop.color.setHex(r === 'metal' ? 0x8f9396 : r === 'dark' ? 0x6a6763 : 0xc9b8a0);
    M.roofTop.metalness = r === 'metal' ? 0.4 : 0; M.roofTop.roughness = r === 'metal' ? 0.45 : 0.95;
    M.roofEdge.color.setHex(r === 'metal' ? 0x6b6f72 : r === 'dark' ? 0x45423e : 0x8d7d68);
    M.roofTop.needsUpdate = true;
    show('wing', st.wing === 'on'); show('deck', st.front === 'deck'); show('stoneSteps', st.front === 'stone');
    show('fittings', st.fittings === 'on'); show('ceiling', !cutOn);
    for (const p of pairs) p.style(st.doors);
  };
  const setFinish = (n, v) => { st[n] = v; apply(); };
  const onCut = (on) => { cutOn = on; apply(); };
  const canStand = (x, z, y, doorOpen) => {
    if (y > 8) return null;
    const p = D.platform;
    if (Math.abs(x) < p.half - 0.3 && z < p.z - 0.2 && z > -IZ + 2.8) return Math.abs(x) < 2.3 && z > -17.4 ? null : p.y;
    if (Math.abs(x) < IX - 0.5 && z < IZ - 0.5 && z > -IZ + 3) return 0;
    if (doorOpen && D.door.xs.some((d) => Math.abs(x - d) < 1.4) && z >= IZ - 0.6 && z < LZ + 4) return 0;
    return null;
  };
  apply();
  return { root, parts, materials: M, setFinish, onCut, doors, canStand, floors: [parts.floor, parts.platform].filter(Boolean), state: st, noGroundPlane: true, groundAt };
}
