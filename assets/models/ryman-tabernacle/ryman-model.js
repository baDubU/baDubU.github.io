// The Union Gospel Tabernacle (Ryman Auditorium), Nashville, Tennessee (built 1889-92; balcony 1897; stage 1901): the
// 3D model of its auditorium as at N. B. Hardeman's Tabernacle Meetings of 1922, built in code.
//
// Units are FEET. Axes: x = east, y = up, z = south. The origin is the middle of the building at the level of the front
// rows of the main floor. HABS made photographs (1970-72) and written data (1979) but no measured drawings (HABS TN-23):
// "120' (twelve-bay front) by 175'"; the stage "along the south side of the 120' by 140' auditorium"; "concentric rows of
// benches extend all the way to the north wall"; "a semicircular balcony curves around the auditorium, beginning above
// the tenth row"; "balcony supported by iron posts"; "the main auditorium ceiling consists of boards running east-west";
// "the underside of the balcony consists of novelty siding, laid across the sectors between the radiating beams"; pine
// benches whose "ends have incised pointed arches and applied roundels"; lobbies across the west and east ends with an
// iron stair in each corner: HABS. The rest is read off the HABS photographs and the photograph of the meeting on
// Sunday afternoon, April 9, 1922 (Hardeman Tabernacle Sermons, vol. 1; on the site): PHOTO. GUESS: no source.
// See planning/3d-models/ryman-tabernacle/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, wall, slab, rect, frameP, PLAN, pointedArc, archPoly, std, meshes, seeded } from '../kit.js';

export const D = {
  LX: 87.5, LZ: 60, t: 2.0,                 // 175 x 120 ft (HABS)
  AX: 69.25,                                 // the auditorium, 140 ft east-west (HABS), between the lobbies
  zc: 26, stageZ: 27.5, stage: { half: 38, top: 4.5, back: 55 },   // rows centred on the stage front; stage size PHOTO, GUESS
  row: { r0: 14, pitch: 3.0 },               // main-floor rows (PHOTO); the tenth row is under the balcony front (HABS)
  rake: { r0: 20, k: 0.06, max: 3.5 },       // the main floor rises toward the back (PHOTO); lobby at the top (GUESS)
  bal: { r0: 41, y0: 15.5, k: 0.42, front: 4.0 },   // balcony front above the tenth row (HABS); its rise PHOTO
  posts: { rings: [41, 63], step: 12 },     // iron posts at the front and under the balcony (HABS, PHOTO)
  aisles: [-62, -31, 0, 31, 62],             // radiating aisles, degrees from north (PHOTO)
  ceiling: 48, eave: 52, pitch: 0.42,       // board ceiling (HABS); heights PHOTO, GUESS
  lancet: { half: 1.6, gap: 1.4 },          // pointed windows in pairs (PHOTO)
  ground: -1.6,
  // the ground falls to the south along Fifth Avenue: "the water table on the south side of the building is eight feet
  // above grade" (NHL nomination, 2000; HABS photograph 5). Water table at 3.3; the north side's grade as before (PHOTO)
  grade: { n: -1.6, s: 3.3 - 8 },
};
const { LX, LZ, t, AX, zc } = D;
const IZ = LZ - t;
const rad = Math.PI / 180;
const fMain = (r) => Math.min(D.rake.max, Math.max(0, (r - D.rake.r0) * D.rake.k));
const gBal = (r) => D.bal.y0 + Math.max(0, r - D.bal.r0) * D.bal.k;
const gAt = (z) => D.grade.n + (D.grade.s - D.grade.n) * (Math.max(-90, Math.min(90, z)) + LZ) / (2 * LZ);
const polar = (r, phi) => [r * Math.sin(phi), zc - r * Math.cos(phi)];      // phi from north, + to the east

export const CONFIG = {
  title: 'Union Gospel Tabernacle (Ryman Auditorium)',
  file: 'ryman-auditorium-1922',
  stl: { scale: 300, header: 'Union Gospel Tabernacle (Ryman Auditorium), Nashville, 1:300, millimetres' },
  eye: 5.25,
  ground: D.ground,
  center: [0, 0, 0],
  fov: { out: 42, in: 70 },
  exposure: { out: 1.0, in: 1.25 },
  fog: [500, 1600],
  sun: { pos: [-150, 210, 170], target: [0, 20, 0], box: 125, far: 600, mapSize: 4096, intensity: 2.6 },
  orbit: { min: 60, max: 420, polar: 1.5, box: [[-90, 0, -60], [90, 70, 60]], safe: 190, safeY: 30 },
  inLights: [[-35, 40, -20, 0xfff0d8, 2600], [35, 40, -20, 0xfff0d8, 2600], [0, 40, -40, 0xfff0d8, 2200], [0, 30, 10, 0xfff0d8, 2200],
    [-45, 28, 20, 0xfff0d8, 1600], [45, 28, 20, 0xfff0d8, 1600], [0, 14, 40, 0xfff0d8, 900], [-78, 12, 0, 0xfff0d8, 500], [78, 12, 0, 0xfff0d8, 500]],
  trees: null,
  layers: { pavement: -3 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: [],
  views: {
    outside: { mode: 'out', pos: [-205, 52, 150], target: [0, 22, 0] },
    inside: { mode: 'in', pos: [0, fMain(62), zc - 62], yaw: 180, pitch: 2 },
    meeting: { mode: 'in', pos: [57, gBal(57.5), 17], yaw: 74, pitch: -16 },
    balcony: { mode: 'in', pos: [0, gBal(76), zc - 76], yaw: 180, pitch: -13 },
    stage: { mode: 'in', pos: [0, D.stage.top, 31.5], yaw: 0, pitch: 7 },
    under: { mode: 'in', pos: [-34, fMain(52), -12], yaw: 140, pitch: 4 },
    plan: { mode: 'out', pos: [0, 330, 0.5], target: [0, 0, 0], cut: true },
  },
  reveal: { period: (v) => (v === '1922' || v === '1972' ? 'inside' : null) },
  hint: {},
};

// ------------------------------------------------------------------ textures this model adds
function addTextures(T) {
  const { rng, speckle } = T.helpers;
  // the balcony's sign (HABS photo 26: "1897 CONFEDERATE GALLERY", light letters on a dark band)
  T.add('gallerySign', [2048, 128, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#2b2a2c'; ctx.fillRect(0, 0, W, H);
    speckle(ctx, W, H, r, 3000, ['rgba(255,255,255,.04)'], 1.5);
    ctx.font = '600 84px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '14px';
    ctx.fillStyle = '#e9e2cf';
    ctx.fillText('1897  CONFEDERATE  GALLERY', W / 2, H / 2 + 4);
  }, [1, 1], 91]);
  // the limestone panel on the front (HABS: "bearing the inscription 'Union Gospel Tabernacle'")
  T.add('frontPanel', [1024, 256, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#d6cdb8'; ctx.fillRect(0, 0, W, H);
    speckle(ctx, W, H, r, 12000, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.1)'], 1.5);
    ctx.font = '600 70px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(70,60,45,.85)';
    ctx.fillText('UNION GOSPEL', W / 2, H * 0.34); ctx.fillText('TABERNACLE', W / 2, H * 0.72);
  }, [1, 1], 92]);
}

function makeMaterials(T) {
  const sign = T.gallerySign, panel = T.frontPanel;
  for (const tx of [sign, panel]) { tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping; tx.repeat.set(1, 1); }
  return {
    brick: std({ map: T.brickDarkRun, color: 0xb88a78, roughness: 0.9 }),   // stretcher bond (NHL nomination)
    stone: std({ map: T.stone, color: 0xd9d2c2, roughness: 0.85 }),
    ashlar: std({ map: T.ashlarRock, color: 0xe4ded2, roughness: 0.92 }),   // rock-faced limestone (NHL nomination)
    rubble: std({ map: T.rubble, color: 0xd6d0c4, roughness: 0.95 }),
    plaster: std({ map: T.plasterWarm, color: 0xe9dcc2, roughness: 0.95 }),
    ceiling: std({ map: T.boards, color: 0xe6dccb, roughness: 0.85 }),
    siding: std({ map: T.boards, color: 0xf2ece0, roughness: 0.85 }),        // painted light (HABS photographs)
    floor: std({ map: T.floorPine, color: 0xa88a66, roughness: 0.7 }),
    pew: std({ map: T.floorOak, color: 0x9b7650, roughness: 0.55 }),
    pewEnd: std({ map: T.timberDark, color: 0x8a6646, roughness: 0.55 }),
    iron: std({ color: 0x8c8a86, roughness: 0.5, metalness: 0.5 }),
    beam: std({ color: 0xd8d2c4, roughness: 0.7 }),                       // painted (HABS photographs)
    fascia: std({ map: T.plaster, color: 0xd8d0be, roughness: 0.8 }),
    sign: std({ map: sign, roughness: 0.7 }),
    panel: std({ map: panel, roughness: 0.8 }),
    trim: std({ color: 0xe8e2d4, roughness: 0.6 }),
    door: std({ map: T.boards, color: 0x8a6a4a, roughness: 0.7 }),
    stageFloor: std({ map: T.floorOak, color: 0xb08a5e, roughness: 0.6 }),
    drop: std({ color: 0xece6d8, roughness: 0.95, side: THREE.DoubleSide }),
    curtain: std({ color: 0x3c3634, roughness: 0.95, side: THREE.DoubleSide }),
    roof: std({ map: T.shingles, color: 0x7a7570, roughness: 0.95 }),
    roofUnder: std({ map: T.boards, color: 0xa89880, roughness: 0.95 }),
    chair: std({ color: 0x3b2a1e, roughness: 0.6 }),
    piano: std({ color: 0x1c1410, roughness: 0.35 }),
    lamp: std({ color: 0xfff6dc, emissive: 0xffe9b0, emissiveIntensity: 0.8, roughness: 0.4 }),
    glass: std({ color: 0xcfe1e6, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    pavement: std({ map: T.earth, color: 0x9a948a, roughness: 1 }),
    grass: std({ map: T.earth, color: 0x8d8a84, roughness: 1 }),     // a town lot, not a lawn
  };
}

export function build(T) {
  addTextures(T);
  const M = makeMaterials(T);
  const root = new THREE.Group();
  root.name = 'Union Gospel Tabernacle';
  const geos = {};
  const G = (n) => geos[n] || (geos[n] = new Geo());
  const st = { period: '1922' };
  const rand = seeded(9);
  const doors = [];

  // ---------------- outer walls: brick, plaster inside, pointed windows in pairs, two storeys of them (HABS, PHOTO)
  const lancet = (uc, v0, v1, half = D.lancet.half) => archPoly(pointedArc(half, v1 - half * 1.4, v1), half, v0).map(([u, v]) => [u + uc, v]);
  const pair = (uc, v0, v1) => [lancet(uc - D.lancet.half - D.lancet.gap / 2, v0, v1), lancet(uc + D.lancet.half + D.lancet.gap / 2, v0, v1)];
  const bays = Array.from({ length: 12 }, (_, i) => -LX + (2 * LX / 12) * (i + 0.5));
  const walls = [];
  const mk = (name, O, T_, N, L, top, holes, inner = 'plaster') => {
    const P = wall(G('walls'), { O, T: T_, N, t, outer: [0, L], inner: [t, L - t], v0: D.grade.s - 0.5, top, holes, k: { outer: 'brick', inner, reveal: 'stone', top: 'stone' } });
    walls.push({ name, O, T: T_, N, L, P, holes });
    return P;
  };
  // the long sides: lower windows (sill 7, head 18) and upper (sill 35, head 46) in each bay; none behind the stage below
  for (const s of [-1, 1]) {
    const O = s < 0 ? V(-LX, 0, -LZ) : V(LX, 0, LZ), Tt = s < 0 ? V(1, 0, 0) : V(-1, 0, 0);
    const u = (x) => (s < 0 ? x + LX : LX - x);
    const holes = [];
    for (const x of bays) {
      holes.push(...pair(u(x), 35, 46.5));
      if (!(s > 0 && Math.abs(x) < D.stage.half + 2)) holes.push(...pair(u(x), 8, 19));
    }
    mk(s < 0 ? 'north' : 'south', O, Tt, V(0, 0, s), 2 * LX, D.eave, holes);
  }
  // the east end (rear): windows in pairs; the west front: two entry arches, the stepped gable with its great Gothic
  // window (panelled over in 1957: HABS), lancets
  const gableTop = (L) => [[0, D.eave], [L / 2, D.eave + D.pitch * LZ + 1], [L, D.eave]];
  {
    const L = 2 * LZ, holesE = [];
    for (const z of [-40, -20, 20, 40]) holesE.push(...pair(LZ - z, 8, 19), ...pair(LZ - z, 35, 46.5));
    holesE.push(rect(LZ - 4.5, LZ + 4.5, 3.5, 12.5));                      // rear doors (HABS: six pairs; one shown)
    mk('east', V(LX, 0, -LZ), V(0, 0, 1), V(1, 0, 0), L, gableTop(L), holesE);
    const holesW = [];
    for (const z of [-24, 24]) holesW.push(archPoly(pointedArc(5.5, 13, 19.5), 5.5, 3.45).map(([u, v]) => [u + LZ - z, v]));   // the entry arches (HABS)
    holesW.push(archPoly(pointedArc(11, 58, 72), 11, 46).map(([u, v]) => [u + LZ, v]));                                      // the great Gothic window (HABS)
    for (const z of [-48, -38, 38, 48]) holesW.push(...pair(LZ - z, 8, 19), ...pair(LZ - z, 28, 40));
    for (const z of [-10, 10]) holesW.push(lancet(LZ - z, 28, 40));
    // the stepped gable of the front (HABS: "the stepped gables"; PHOTO)
    mk('west', V(-LX, 0, LZ), V(0, 0, -1), V(-1, 0, 0), L, [[0, D.eave + 4], [8, D.eave + 4], [8.01, D.eave + 9], [L / 2 - 14, D.eave + 23], [L / 2 - 13.99, D.eave + 26], [L / 2, D.eave + 33],
      [L / 2 + 13.99, D.eave + 26], [L / 2 + 14, D.eave + 23], [L - 8.01, D.eave + 9], [L - 8, D.eave + 4], [L, D.eave + 4]], holesW);
  }
  // the crockets along the front gable's rakes and the finial at its apex: there until 1957 (HABS data pages), seen in the
  // nomination's photograph of the 1890s (its figure 9). Spacing about 3 ft and sizes from that photograph, GUESS.
  {
    const E = D.eave, g = G('trimOut');
    for (const [u0, v0, u1, v1] of [[8.01, 9, LZ - 14, 23], [LZ - 13.99, 26, LZ, 33]]) {
      const n = Math.max(2, Math.round((u1 - u0) / 3));
      for (let k = 0; k < n; k++) {
        const u = u0 + (u1 - u0) * (k + 0.5) / n, v = E + v0 + (v1 - v0) * (k + 0.5) / n;
        for (const side of [1, -1]) {
          const z = side * (LZ - u);
          g.box('stone', [-LX + 0.6, v - 0.3, z - 0.35], [-LX + 1.4, v + 0.8, z + 0.35]);
        }
      }
    }
    g.box('stone', [-LX + 0.4, E + 32.6, -0.6], [-LX + 1.6, E + 34.2, 0.6]);
    g.addBuffer('stone', new THREE.CylinderGeometry(0, 0.55, 6.5, 4).rotateY(Math.PI / 4), new THREE.Matrix4().makeTranslation(-LX + 1, E + 34.2 + 3.25, 0));
  }
  // glazing, sills and the Gothic window's mullions
  for (const w of walls) for (const h of w.holes) {
    const us = h.map((p) => p[0]), vs = h.map((p) => p[1]);
    const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
    if (v0 < 4 && v1 < 21) {                                   // a doorway: double wood doors (HABS: "originally ... a double wood door")
      if (w.name !== 'west') slab(G('doors'), { front: 'door' }, w.P, rect(u0, u1, v0, Math.min(v1, 12.5)), { w0: t * 0.5, w1: t * 0.5 + 0.25 });
      else slab(G('doors'), { front: 'door', back: 'door' }, w.P, rect((u0 + u1) / 2 - 0.2, u1, v0, 12.5), { w0: t * 0.5 - 0.12, w1: t * 0.5 + 0.13 });   // the leaf that stays shut
      if (v1 > 13) G('glass').face('glass', h.map(([u, v]) => [u, Math.max(v, 12.5)]), [], (q) => w.P(q[0], q[1], t * 0.5), w.N);
      continue;
    }
    G('glass').face('glass', h, [], (q) => w.P(q[0], q[1], t * 0.6), w.N);
    slab(G('trimOut'), { front: 'stone' }, w.P, rect(u0 - 0.35, u1 + 0.35, v0 - 0.4, v0), { w0: -0.3, w1: 0.2 });
    const mid = (v0 + v1) / 2 - (v1 - v0) * 0.1;
    slab(G('trimOut'), { front: 'trim' }, w.P, rect(u0, u1, mid - 0.1, mid + 0.1), { w0: t * 0.5, w1: t * 0.7 });
    if (u1 - u0 > 10) for (let k = 1; k < 5; k++) { const u = u0 + (u1 - u0) * k / 5; slab(G('trimOut'), { front: 'stone' }, w.P, rect(u - 0.25, u + 0.25, v0, v1 - 3), { w0: t * 0.3, w1: t * 0.8 }); }
  }
  // pilaster buttresses between the bays, the stringcourse and the front's stone panel (HABS, PHOTO)
  // The foundation (NHL nomination): "rock-faced limestone coursed ashlar" on the front and the first three bays of the
  // south side, "rock-faced limestone coursed rubble" elsewhere, under "a smooth-dressed limestone water table". It is
  // drawn as a plinth standing out 1.2 ft, down to the sloping ground; the piers stand on it (HABS photographs 5, 8).
  const WT = 3.3, PR = 1.2;
  const base = (g, key, [x0, z0], [x1, z1], bottom) => {
    g.box(key, [x0, bottom, z0], [x1, WT - 0.55, z1], { uvOff: [0, (bottom + WT - 0.55) / 2] });   // v in feet above datum
    g.box('stone', [x0 - 0.12, WT - 0.55, z0 - 0.12], [x1 + 0.12, WT, z1 + 0.12]);           // the water table
  };
  {
    const g = G('trimOut');
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 12; i++) {
        const x = -LX + (2 * LX / 12) * i;
        g.box('brick', [x - 1.1, WT, s * LZ - (s < 0 ? 1.0 : 0)], [x + 1.1, D.eave - 1.5, s * LZ + (s > 0 ? 1.0 : 0)]);
      }
      // the eaves (HABS photographs 8, 14): each bay's panel ends under a corbel table, two rows of brick dentils broken on
      // each other under a projecting course; above it plain brick, then a light moulded cornice (limestone or pressed
      // metal: nomination) that the pilasters run into. Sizes PHOTO, GUESS.
      const zf = (d) => s * (LZ + d), zr = (d0, d1) => [Math.min(zf(d0), zf(d1)), Math.max(zf(d0), zf(d1))];
      for (let i = 0; i < 12; i++) {
        const xa = -LX + (2 * LX / 12) * i + 1.1, xb = xa + 2 * LX / 12 - 2.2;
        for (const [row, y0] of [[0, D.eave - 4.4], [1, D.eave - 4.05]]) {
          const n = Math.floor((xb - xa) / 0.7), x0 = xa + ((xb - xa) - n * 0.7) / 2 + (row ? 0.35 : 0);
          for (let k = 0; k < n - row; k++) { const [za, zb] = zr(-0.05, 0.22); g.box('brick', [x0 + k * 0.7 + 0.1, y0, za], [x0 + k * 0.7 + 0.45, y0 + 0.3, zb]); }
        }
        const [za, zb] = zr(-0.05, 0.3);
        g.box('brick', [xa, D.eave - 3.7, za], [xb, D.eave - 3.45, zb]);
      }
      { const [za, zb] = zr(-0.3, 0.12); g.box('brick', [-LX, D.eave - 1.6, za], [LX, D.eave + 1.6, zb]); }   // fills to the roof
      { const [za, zb] = zr(-0.1, 0.75); g.box('stone', [-LX, D.eave - 1.5, za], [LX, D.eave - 0.9, zb]); }    // bed moulding
      { const [za, zb] = zr(-0.1, 1.35); g.box('stone', [-LX, D.eave - 0.9, za], [LX, D.eave + 0.85, zb]); }   // cornice
      g.box('stone', [-LX - 0.5, 24, s * LZ - (s < 0 ? 0.5 : 0)], [LX + 0.5, 24.6, s * LZ + (s > 0 ? 0.5 : 0)]);
      const zi = s * LZ, zo = s * (LZ + PR), bot = gAt(zo) - 0.4, za = Math.min(zi, zo), zb = Math.max(zi, zo);
      if (s > 0) {                                       // south: ashlar for the first three bays from the front
        const xa = -LX + 3 * (2 * LX / 12);
        base(g, 'ashlar', [-LX - PR, za], [xa, zb], bot);
        base(g, 'rubble', [xa, za], [LX + PR, zb], bot);
      } else base(g, 'rubble', [-LX - PR, za], [LX + PR, zb], bot);
    }
    // the front (west, ashlar) and the rear (east, rubble): the ground falls along them, so they go down to the south end's
    base(g, 'ashlar', [-LX - PR, -LZ - PR], [-LX, LZ + PR], gAt(LZ + PR) - 0.4);
    base(g, 'rubble', [LX, -LZ - PR], [LX + PR, LZ + PR], gAt(LZ + PR) - 0.4);
    for (const sz of [-1, 1]) {                         // the front's corner piers, on ashlar
      const za = sz * LZ - 4, zb = sz * LZ + 4;
      g.box('ashlar', [-LX - 2.7, gAt(zb) - 0.4, za - 0.2], [-LX + 2, WT - 0.55, zb + 0.2], { uvOff: [0, (gAt(zb) - 0.4 + WT - 0.55) / 2] });
      g.box('stone', [-LX - 2.82, WT - 0.55, za - 0.32], [-LX + 2, WT, zb + 0.32]);
      g.box('brick', [-LX - 2.5, WT, za], [-LX + 2, D.eave + 12, zb]);
    }
    slab(G('panel'), { front: 'panel', side: 'stone' }, frameP(V(-LX - 0.1, 0, 0), V(0, 0, -1), Y, V(1, 0, 0)), rect(-9, 9, 25.5, 33.5), { w0: -0.6, w1: 0, back: false, uv: (q) => [(9 - q[0]) / 18, (q[1] - 25.5) / 8] });
  }
  // the front steps up to the lobby (HABS: "two sets of fire steps"), under the entry arches
  // (the street falls to the south, so the south door has more of them; risers about 7 in., GUESS)
  for (const z of [-24, 24]) {
    const g0 = gAt(z), n = Math.round((3.5 - g0) / 0.6), x0 = -LX - PR;
    for (let k = 0; k < n; k++) G('trimOut').box('stone', [x0 - (n - k) * 1.0, g0 - 0.4, z - 7], [x0 - (n - 1 - k) * 1.0, g0 + (k + 1) * (3.5 - g0) / n, z + 7]);
  }

  // ---------------- roof: a gable over the auditorium, shingled (HABS: asphalt shingles by 1979; 1922 GUESS)
  {
    const g = G('roof'), ridge = D.eave + D.pitch * LZ, ang = Math.atan(D.pitch), COS = Math.cos(ang);
    for (const s of [-1, 1]) {
      const E = [V(-LX + 1, D.eave + 1.2, s * (LZ + 1.5)), V(LX + 1, D.eave + 1.2, s * (LZ + 1.5))], R = [V(LX + 1, ridge + 1.2, 0), V(-LX + 1, ridge + 1.2, 0)];
      const n = new THREE.Vector3(0, 1, s * D.pitch).normalize();
      g.quad('roof', [E[0], E[1], R[0], R[1]], [[E[0].x, 0], [E[1].x, 0], [R[0].x, LZ / COS], [R[1].x, LZ / COS]], n);
      g.quad('roofUnder', [E[0].clone().setY(E[0].y - 0.4), E[1].clone().setY(E[1].y - 0.4), R[0].clone().setY(R[0].y - 0.4), R[1].clone().setY(R[1].y - 0.4)], [[0, 0], [1, 0], [1, 1], [0, 1]], n.clone().negate());
    }
    for (const sz of [-1, 1]) G('roof').box('brick', [LX - 6, D.eave, sz * (LZ - 3) - 2], [LX - 2, ridge + 4, sz * (LZ - 3) + 2]);   // chimneys (HABS)
  }

  // ---------------- inside: lobby walls with doors to the auditorium on both floors (HABS)
  for (const s of [-1, 1]) {
    const x = s * AX, P = frameP(V(x + s * 0.75, 0, LZ - t), V(0, 0, -1), Y, V(-s, 0, 0));
    const holes = [];
    for (const z of [-24, 24]) holes.push(archPoly(pointedArc(3.5, 9.5, 13), 3.5, 3.4).map(([u, v]) => [u + (LZ - t) - z, v]), rect((LZ - t) - z - 3.5, (LZ - t) - z + 3.5, gBal(70) + 0.2, gBal(70) + 8));
    slab(G('inner'), { front: 'plaster', back: 'plaster', side: 'trim' }, P, rect(0, 2 * (LZ - t), 0, D.ceiling), { holes, w0: 0, w1: 1.5 });
    slab(G('lobby'), { front: 'floor', back: 'floor', side: 'trim' }, PLAN, rect(Math.min(s * AX, s * (LX - t)), Math.max(s * AX, s * (LX - t)), -IZ, IZ), { w0: 3.2, w1: 3.5, front: false });
    slab(G('lobby'), { front: 'plaster', back: 'floor' }, PLAN, rect(Math.min(s * AX, s * (LX - t)), Math.max(s * AX, s * (LX - t)), -IZ, IZ), { w0: 24, w1: 25, sides: false });
    slab(G('lobby'), { front: 'plaster' }, PLAN, rect(Math.min(s * AX, s * (LX - t)), Math.max(s * AX, s * (LX - t)), -IZ, IZ), { w0: D.ceiling, w1: D.ceiling + 0.3, sides: false });
    // the iron stairs in the corners (HABS: open-well, two-run, by the National Foundry & Machine Co.)
    for (const sz of [-1, 1]) {
      const xs = s * (AX + 2.5), zs = sz * (IZ - 9);
      for (let k = 0; k < 18; k++) G('lobby').box('iron', [Math.min(xs, xs + s * 4.5), 3.5 + k * 1.15, zs + sz * (k * 0.5) - 0.3], [Math.max(xs, xs + s * 4.5), 3.5 + (k + 1) * 1.15, zs + sz * (k * 0.5) + 0.3]);
    }
  }
  // ceiling: boards running east-west (HABS); a cove down to the walls
  slab(G('ceiling'), { front: 'ceiling', back: 'roofUnder' }, PLAN, rect(-AX, AX, -IZ, IZ), { w0: D.ceiling, w1: D.ceiling + 0.4, sides: false });
  for (const s of [-1, 1]) G('ceiling').box('trim', [-AX, D.ceiling - 1.2, s * IZ - (s > 0 ? 0.5 : 0)], [AX, D.ceiling, s * IZ + (s < 0 ? 0.5 : 0)]);

  // ---------------- the main floor: raked, rising from the stage to the back (PHOTO); level beside the stage
  {
    const g = G('mainFloor');
    const rF = 112, nR = 78, nA = 90, clampXZ = ([x, z]) => [Math.max(-AX + 0.05, Math.min(AX - 0.05, x)), Math.max(-IZ + 0.05, Math.min(zc, z))];
    const pt = (r, phi) => { const [x, z] = clampXZ(polar(r, phi)); return V(x, fMain(r), z); };
    for (let i = 0; i < nR; i++) for (let j = 0; j < nA; j++) {
      const r0 = rF * i / nR, r1 = rF * (i + 1) / nR, a0 = (-90 + 180 * j / nA) * rad, a1 = (-90 + 180 * (j + 1) / nA) * rad;
      const P = [pt(r0, a0), pt(r1, a0), pt(r1, a1), pt(r0, a1)];   // to the room's back corners, 105 ft off (until 2026-12-13 to 100 ft: the corners had no floor)
      g.quad('floor', P, P.map((p) => [p.x, p.z]), Y);
    }
    for (const s of [-1, 1]) {
      slab(g, { front: 'floor' }, PLAN, rect(Math.min(s * D.stage.half, s * AX), Math.max(s * D.stage.half, s * AX), zc, IZ), { w0: -0.2, w1: 0, front: false });
      // the step down from the raked floor to the level floor beside the stage
      const n = 24;
      for (let k = 0; k < n; k++) {
        const xa = s * (D.stage.half + (AX - D.stage.half) * k / n), xb = s * (D.stage.half + (AX - D.stage.half) * (k + 1) / n);
        const ha = fMain(Math.abs(xa)), hb = fMain(Math.abs(xb));
        g.quad('pewEnd', [V(xa, 0, zc), V(xb, 0, zc), V(xb, hb, zc), V(xa, ha, zc)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, 0, 1));
      }
    }
  }

  // ---------------- benches in concentric rows, facing the stage, with radiating aisles (HABS, PHOTO)
  const inRoom = (x, z, m = 1.0) => Math.abs(x) < AX - m && z > -IZ + m && z < zc - 0.6;
  const pewArc = (g, r, yAt, phiMin = -90, phiMax = 90) => {
    const cuts = D.aisles.map((a) => a * rad), half = 2.0 / r;
    const spans = [];
    let a = phiMin * rad;
    for (const c of cuts) { if (c - half > a) spans.push([a, c - half]); a = Math.max(a, c + half); }
    if (phiMax * rad > a) spans.push([a, phiMax * rad]);
    for (const [s0, s1] of spans) {
      const n = Math.max(1, Math.ceil((s1 - s0) * r / 2.6));
      let open = false;
      for (let k = 0; k < n; k++) {
        const p0 = s0 + (s1 - s0) * k / n, p1 = s0 + (s1 - s0) * (k + 1) / n;
        const [x0, z0] = polar(r, p0), [x1, z1] = polar(r, p1);
        const ok = inRoom(x0, z0) && inRoom(x1, z1);
        if (!ok) { if (open) pewEnd(g, r, p0, yAt(r)); open = false; continue; }
        if (!open) pewEnd(g, r, p0, yAt(r));
        open = true;
        const pm = (p0 + p1) / 2, Lc = Math.hypot(x1 - x0, z1 - z0), y = yAt(r);
        const A = V(Math.cos(pm), 0, Math.sin(pm)), Rn = V(Math.sin(pm), 0, -Math.cos(pm));   // along the row; outward (to the back)
        const C = V((x0 + x1) / 2, y, (z0 + z1) / 2);
        g.obox('pew', C.clone().add(V(0, 1.45, 0)).addScaledVector(Rn, -0.1), A, Y, Rn, [Lc / 2 + 0.02, 0.07, 0.62]);
        const bk = C.clone().add(V(0, 2.35, 0)).addScaledVector(Rn, 0.62);
        const tilt = Rn.clone().multiplyScalar(0.18).add(Y).normalize();
        g.obox('pew', bk, A, tilt, Rn.clone().multiplyScalar(1).sub(Y.clone().multiplyScalar(0.18)).normalize(), [Lc / 2 + 0.02, 0.95, 0.06]);
        g.obox('pew', C.clone().add(V(0, 0.7, 0)).addScaledVector(Rn, 0.45), A, Y, Rn, [Lc / 2, 0.7, 0.05]);
      }
      if (open) pewEnd(g, r, s1, yAt(r));
    }
  };
  // the bench ends: pointed-arch panels with a roundel (HABS)
  const pewEnd = (g, r, p, y) => {
    const [x, z] = polar(r, p), A = V(Math.cos(p), 0, Math.sin(p)), Rn = V(Math.sin(p), 0, -Math.cos(p));
    const P = frameP(V(x, y, z).addScaledVector(A, -0.06), Rn, Y, A);
    slab(g, { front: 'pewEnd' }, P, [[-0.75, 0], [0.85, 0], [0.85, 2.0], [0.95, 3.25], [0.5, 3.4], [0.1, 2.6], [-0.75, 1.6]], { w0: 0, w1: 0.12 });
  };
  for (let r = D.row.r0; r < 110; r += D.row.pitch) pewArc(G('pews'), r, fMain);

  // ---------------- the balcony: semicircular, on iron posts, radiating beams under it (HABS, PHOTO)
  {
    const b = D.bal, g = G('balcony'), u = G('balconyUnder');
    const nR = 30, nA = 90;
    const clampXZ = ([x, z]) => [Math.max(-AX + 0.05, Math.min(AX - 0.05, x)), Math.max(-IZ + 0.05, Math.min(zc, z))];
    const pt = (r, phi, dy = 0) => { const [x, z] = clampXZ(polar(r, phi)); return V(x, gBal(r) + dy, z); };
    for (let i = 0; i < nR; i++) for (let j = 0; j < nA; j++) {
      const r0 = b.r0 + 70 * i / nR, r1 = b.r0 + 70 * (i + 1) / nR, a0 = (-90 + 180 * j / nA) * rad, a1 = (-90 + 180 * (j + 1) / nA) * rad;
      const P = [pt(r0, a0), pt(r1, a0), pt(r1, a1), pt(r0, a1)];
      g.quad('floor', P, P.map((p) => [p.x, p.z]), Y);
      const Q = [pt(r0, a0, -1.6), pt(r1, a0, -1.6), pt(r1, a1, -1.6), pt(r0, a1, -1.6)];
      u.quad('siding', Q, Q.map((p) => [Math.hypot(p.x, p.z - zc), (Math.atan2(p.x, zc - p.z)) * 40]), Y.clone().negate());
    }
    // the front: a curved fascia, with the sign in the middle
    const nF = 120;
    for (let j = 0; j < nF; j++) {
      const a0 = (-90 + 180 * j / nF) * rad, a1 = (-90 + 180 * (j + 1) / nF) * rad;
      const [x0, z0] = polar(b.r0, a0), [x1, z1] = polar(b.r0, a1);
      const yb = b.y0 - 2.2, yt = b.y0 + b.front, n = V(-Math.sin((a0 + a1) / 2), 0, Math.cos((a0 + a1) / 2));
      const signHere = Math.abs(a0) < 24 * rad && Math.abs(a1) < 24 * rad + 1e-6;
      g.quad('fascia', [V(x0, yb, z0), V(x1, yb, z1), V(x1, yt, z1), V(x0, yt, z0)], [[j, 0], [j + 1, 0], [j + 1, 1], [j, 1]], n);
      if (signHere) {
        const s0 = (a0 / rad + 24) / 48, s1 = (a1 / rad + 24) / 48, o = n.clone().multiplyScalar(0.05);
        g.quad('sign', [V(x0, yb + 0.3, z0).add(o), V(x1, yb + 0.3, z1).add(o), V(x1, yb + 1.9, z1).add(o), V(x0, yb + 1.9, z0).add(o)], [[s0, 0], [s1, 0], [s1, 1], [s0, 1]], n);
      }
      g.quad('trim', [V(x0, yt, z0), V(x1, yt, z1), V(x1, yt, z1).addScaledVector(n, -0.8), V(x0, yt, z0).addScaledVector(n, -0.8)], [[0, 0], [1, 0], [1, 1], [0, 1]], Y);
    }
    // iron posts with capitals, and the radiating beams (HABS: iron posts; PHOTO)
    for (const ring of D.posts.rings) for (let a = -84; a <= 84; a += D.posts.step) {
      const [x, z] = polar(ring, a * rad);
      if (!inRoom(x, z, 0.8)) continue;
      const y0 = fMain(ring), y1 = gBal(ring) - 1.6;
      G('iron').addBuffer('iron', new THREE.CylinderGeometry(0.33, 0.38, y1 - y0, 14), new THREE.Matrix4().makeTranslation(x, (y0 + y1) / 2, z));
      G('iron').addBuffer('iron', new THREE.CylinderGeometry(0.6, 0.35, 0.8, 14), new THREE.Matrix4().makeTranslation(x, y1 - 0.4, z));
      G('iron').addBuffer('iron', new THREE.CylinderGeometry(0.5, 0.5, 0.5, 14), new THREE.Matrix4().makeTranslation(x, y0 + 0.25, z));
    }
    for (let a = -84; a <= 84; a += D.posts.step / 2) {
      const p0 = polar(b.r0, a * rad);
      let r1 = 110;
      for (let r = b.r0; r < 110; r += 0.5) { const [x, z] = polar(r, a * rad); if (!inRoom(x, z, 0.3)) { r1 = r; break; } }
      const [x1, z1] = polar(r1, a * rad);
      G('iron').beam('beam', V(p0[0], gBal(b.r0) - 2.2, p0[1]), V(x1, gBal(r1) - 2.2, z1), 0.6, 1.1);
    }
    // the bench rows on the balcony
    for (let r = b.r0 + 2.6; r < 110; r += 3.0) pewArc(G('balconyPews'), r, gBal);
  }

  // ---------------- the stage (1901), as at the meeting of 1922: a platform with a rail along its front, the speaker's
  // stand, chairs for the singers and a piano (PHOTO, 1922; the furniture GUESS); or as in 1972 (HABS photographs): Opry
  // curtains and lighting
  {
    const s = D.stage, g = G('stage');
    slab(g, { front: 'stageFloor', back: 'stageFloor', side: 'pewEnd' }, PLAN, rect(-s.half, s.half, D.stageZ, s.back), { w0: 0, w1: s.top, front: false });
    slab(g, { front: 'plaster', back: 'plaster' }, frameP(V(0, 0, s.back), V(1, 0, 0), Y, V(0, 0, 1)), rect(-s.half - 6, s.half + 6, s.top - 0.2, D.ceiling), { w0: 0, w1: 1.0, holes: [rect(-s.half + 4, s.half - 4, s.top, 34)] });
    const m = G('stage1922');
    for (let x = -s.half + 0.5; x <= s.half - 0.5; x += 0.6) m.box('trim', [x - 0.06, s.top, D.stageZ + 0.2], [x + 0.06, s.top + 2.7, D.stageZ + 0.32]);
    m.box('pewEnd', [-s.half, s.top + 2.7, D.stageZ + 0.1], [s.half, s.top + 3.0, D.stageZ + 0.45]);
    m.box('pewEnd', [-1.6, s.top, D.stageZ + 2.2], [1.6, s.top + 4.0, D.stageZ + 3.6]);            // the speaker's stand
    m.box('pewEnd', [-1.9, s.top + 4.0, D.stageZ + 2.0], [1.9, s.top + 4.2, D.stageZ + 3.8]);
    for (let row = 0; row < 6; row++) for (let x = -24; x <= 24; x += 2.4) {
      if (Math.abs(x) < 5 && row < 2) continue;
      const z = D.stageZ + 8 + row * 3.0, y = s.top;
      m.box('chair', [x - 0.75, y + 1.45, z - 0.7], [x + 0.75, y + 1.6, z + 0.7]);
      m.box('chair', [x - 0.75, y + 1.6, z + 0.6], [x + 0.75, y + 3.2, z + 0.72]);
      for (const [a, c] of [[-0.65, -0.6], [0.65, -0.6], [-0.65, 0.6], [0.65, 0.6]]) m.box('chair', [x + a - 0.05, y, z + c - 0.05], [x + a + 0.05, y + 1.45, z + c + 0.05]);
    }
    m.box('piano', [-30, s.top, D.stageZ + 4], [-24.5, s.top + 4.3, D.stageZ + 6.2]);
    slab(m, { front: 'drop' }, frameP(V(0, 0, s.back - 1.2), V(1, 0, 0), Y, V(0, 0, 1)), rect(-s.half + 4, s.half - 4, s.top, 34), { w0: 0, w1: 0.05 });
    const n = G('stage1972');
    const n2 = 60;
    for (let k = 0; k < n2; k++) {
      const x0 = -s.half + 2 * s.half * k / n2, x1 = -s.half + 2 * s.half * (k + 1) / n2, zf = s.back - 2.5 + (k % 2 ? 0.5 : 0), zg = s.back - 2.5 + ((k + 1) % 2 ? 0.5 : 0);
      n.quad('curtain', [V(x0, s.top, zf), V(x1, s.top, zg), V(x1, 40, zg), V(x0, 40, zf)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, 0, -1));
    }
    n.addBuffer('iron', new THREE.CylinderGeometry(0.15, 0.15, 2 * s.half, 8).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(0, 30, D.stageZ + 3));
    for (let x = -s.half + 4; x < s.half - 3; x += 5) n.addBuffer('iron', new THREE.CylinderGeometry(0.6, 0.8, 1.6, 10), new THREE.Matrix4().makeTranslation(x, 29, D.stageZ + 3));
  }

  // ---------------- hanging lamps (PHOTO, 1922: bare globes on cords); scenery outside: the street
  for (let r = 22; r < 100; r += 26) for (let a = -75; a <= 75; a += 30) {
    const [x, z] = polar(r, a * rad);
    if (!inRoom(x, z, 3)) continue;
    const yTop = r > D.bal.r0 ? gBal(r) - 1.6 : D.ceiling, yb = r > D.bal.r0 ? gBal(r) - 4 : 30;
    G('lamps').addBuffer('iron', new THREE.CylinderGeometry(0.03, 0.03, yTop - yb, 4), new THREE.Matrix4().makeTranslation(x, (yTop + yb) / 2, z));
    G('lamps').addBuffer('lamp', new THREE.SphereGeometry(0.55, 12, 8), new THREE.Matrix4().makeTranslation(x, yb - 0.5, z));
  }
  // the street (Fifth Avenue) and the ground, both falling to the south (gAt); 8-ft squares near the building, a few
  // wide ones out past the fog
  {
    const zs = [-150, -90, -60, -30, 0, 30, 60, 90, 150];
    for (let i = 0; i + 1 < zs.length; i++) {
      const [za, zb] = [zs[i], zs[i + 1]], ya = gAt(za) + 0.04, yb = gAt(zb) + 0.04, xa = -LX - 40, xb = -LX - 14;
      G('street').quad('pavement', [V(xa, ya, za), V(xa, yb, zb), V(xb, yb, zb), V(xb, ya, za)], [[xa, za], [xa, zb], [xb, zb], [xb, za]],
        new THREE.Vector3(0, 1, -(yb - ya) / (zb - za)).normalize());
    }
    const geo = new THREE.PlaneGeometry(2, 2, 100, 100);
    geo.rotateX(-Math.PI / 2);
    const warp = (v) => Math.sign(v) * (Math.abs(v) <= 0.8 ? Math.abs(v) / 0.8 * 400 : 400 + (Math.abs(v) - 0.8) / 0.2 * 1400);
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = warp(pos.getX(i)), z = warp(pos.getZ(i));
      pos.setXYZ(i, x, gAt(z) - 0.02, z);
      uv.setXY(i, x, z);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, M.grass);
    m.receiveShadow = true;
    m.name = 'ground';
    root.add(m);
  }

  const parts = meshes(geos, M, root);
  for (const k of ['stage1922', 'stage1972', 'lamps', 'street']) if (parts[k]) parts[k].userData.noPrint = true;
  void rand;

  let cutOn = false;
  const show = (n, on) => { if (parts[n]) parts[n].visible = on; };
  const apply = () => {
    show('roof', !cutOn);
    show('ceiling', !cutOn);
    show('stage1922', st.period === '1922');
    show('stage1972', st.period === '1972');
  };
  const setFinish = (name, value) => { st[name] = value; apply(); };
  const onCut = (on) => { cutOn = on; apply(); };

  // the front doors: one of each pair is the viewer's door (it opens in)
  for (const z of [-24, 24]) {
    const gl = new Geo();
    slab(gl, { front: 'door', back: 'door', side: 'door' }, frameP(V(0, 0, -0.12), V(1, 0, 0), Y, V(0, 0, 1)), rect(0, 4.4, 0, 9.0), { w0: 0, w1: 0.25 });
    const m = gl.mesh(M, `front door ${z}`);
    const wrap = new THREE.Group();
    wrap.position.set(-LX + t * 0.5, 3.5, z + 4.6);
    wrap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, -1), Y, V(0, 0, -1).cross(Y).normalize()));
    const pivot = new THREE.Group();
    wrap.add(pivot); pivot.add(m); root.add(wrap);
    doors.push({ id: `front door ${z < 0 ? 'north' : 'south'}`, pivot, sign: -1, open: 1.5,
      route: { out: [-LX - 16, 3.5, z + 2.3], mid: [-LX + 1, 3.5, z + 2.3], in: [-AX + 6, 3.5, z + 2.3] },
      hit: (p) => p.x < -LX + t + 0.5 && p.x > -LX - 0.8 && Math.abs(p.z - z) < 5 && p.y > 3 && p.y < 13 });
  }
  const canStand = (x, z, y, doorOpen) => {
    const r = Math.hypot(x, z - zc), inside = Math.abs(x) < AX - 0.6 && Math.abs(z) < IZ - 0.6;
    if (inside) {
      if (y > 10 && r >= D.bal.r0 + 0.8 && z < zc - 0.5) return gBal(r);
      if (y > 3 && Math.abs(x) < D.stage.half - 0.5 && z > D.stageZ + 0.5 && z < D.stage.back - 2) return D.stage.top;
      if (y > 10) return null;
      if (z <= zc) return fMain(r);
      return Math.abs(x) > D.stage.half + 0.5 ? 0 : null;
    }
    if (Math.abs(x) > AX + 1.0 && Math.abs(x) < LX - t - 0.6 && Math.abs(z) < IZ - 0.6 && y < 14) return 3.5;
    if (Math.abs(Math.abs(x) - AX) < 1.6 && Math.abs(Math.abs(z) - 24) < 2.8 && y < 14) return 3.5;
    if (doorOpen && x < -LX + t + 0.5 && x > -LX - 8 && Math.abs(Math.abs(z) - 24) < 3.5) return 3.5;
    return null;
  };
  apply();
  const floors = [parts.mainFloor, parts.balcony, parts.stage, parts.lobby].filter(Boolean);
  return { root, parts, materials: M, setFinish, onCut, doors, canStand, floors, state: st, noGroundPlane: true, groundAt: (x, z) => gAt(z) };
}
