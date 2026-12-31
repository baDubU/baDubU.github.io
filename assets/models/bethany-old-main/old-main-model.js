// Bethany College "Old Main" (Bethany, West Virginia; 1858-1871, Oglebay Hall 1911-12): the outside, built in code.
//
// Units are FEET. Axes: x = east, y = up, z = south. The building's long axis runs north-south; its front faces east.
// x = 0 is the front wall of the four connecting sections; z = 0 is the axis of the central entrance and the tower;
// y = 0 is the first floor.
//
// Source: the Historic American Buildings Survey, HABS WV-118 (Library of Congress wv0057), 1976 (West Virginia
// project; drawn by A. Dean Knott and Timothy Allanbrook): 30 sheets at 1/8" = 1'-0". SURVEY: from the sheets, read on
// the 400-dpi scans at 50 px to the foot (12.5 at the quarter size used): plan dimensions from the first-floor plans
// (sheets 5, 6), heights and the places of the windows from the front elevations (sheets 17, 18) and the rear
// elevation of the south wing (sheet 21). DATA: the HABS data pages (1981): overall 416'-2 1/2" by 129'-6 1/2"; the
// tower 22 ft square, "rising over 140 feet"; red brick in common bond, buff sandstone trim, grey slate; the rear arcade
// 301 ft long, of four-centred arches. SIMPLIFIED: the carved work (tracery, cusping, cresting, finials) is drawn in
// outline only. See planning/3d-models/bethany-old-main/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, frameP, PLAN, std, meshes, seeded, placeTrees, treeMeshes, tudorArc, pointedArc, roundArc, archPoly } from '../kit.js';
import { buildInterior, interiorMaterials, LV } from './old-main-interior.js';

// ------------------------------------------------------------------ the plan (sheets 5, 6; DATA)
// along the front from south to north: Commencement Hall 50'-4 3/4" (with its stair turret, 7'-2"), the south
// connecting sections 120'-1", the central section 61'-3", the north connecting sections 119'-10 1/2", Oglebay Hall
// 64'-7 1/4": together 416'-2 1/2", the data pages' overall length.
const Z = {
  turret: [193.94, 201.1], hall: [150.71, 193.94], s1: [96.63, 150.71], s2: [30.63, 96.63], c: [-30.63, 30.63],
  n2: [-97.63, -30.63], n1: [-150.5, -97.63], og: [-215.1, -150.5],
};
export const D = {
  room: -27.7, arcade: -44.9, cRear: -66,                     // the classrooms' rear wall; the arcade line; the central section's rear
  hallFront: 4.9, hallRear: -105.9,                            // Commencement Hall: 109'-8" over all, its front 4'-11" before the rest
                                                               // (until 2026-12-02 -92.8: the plan's 97'-8" runs only to the inner screen)
  ogFront: 0, ogBar: -49.4, ogRear: -115.2, ogNorth: -203.8,  // Oglebay Hall: the front part's depth; the rear wall; the rear part's
                                                               // north wall (sheet 6, 2026-12-02; was a T to -121.6)
  tower: { x0: -67.5, x1: -44, half: 11 },                    // it stands 1 1/2 ft proud of the rear wall
  t: 1.6,                                                      // the walls (brick, common bond: DATA)
};
// the ground (SURVEY, elevations): the front lawn falls to the south (8 ft below the floor at the centre, 15 1/2 at
// Commencement Hall, 1 at Oglebay Hall); behind the south wing the basement stands clear (16 1/2 ft below the floor:
// sheet 21), behind the north wing the ground is near the floor (sheet 20), and at the tower's rear door it lies level
// 6 ft 4 in. below the sill, the first floor (sheet 21: nine risers), falling away south of the tower to the wing
const towerRearG = -6.3;
const frontG = (z) => (z > 0 ? -8.4 - 7.2 * Math.min(1, z / 200) : -8.4 + 7.4 * Math.min(1, -z / 215));
const rearG = (z) => (z >= 30 ? -16.6 : z <= -35 ? -2.0 : z < -24 ? -2.0 - 3.8 * (z + 35) / 11
  : z < -12 ? -5.8 + (towerRearG + 5.8) * (z + 24) / 12 : z <= 12 ? towerRearG : towerRearG + (-16.6 - towerRearG) * (z - 12) / 18);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function ground(x, z) {
  const k = sm(-30, -50, x);
  let y = frontG(z) * (1 - k) + rearG(z) * k;
  const r = Math.hypot(Math.max(0, Math.abs(z) - 230), Math.max(0, x - 60, -150 - x));
  y -= 0.09 * r;                                                // the hill falls away beyond
  y += 130 * sm(520, 1250, Math.hypot(x, z));                   // the hills round Bethany
  return y;
}

export const CONFIG = {
  title: 'Bethany College Old Main',
  file: 'bethany-old-main',
  stl: { scale: 600, header: 'Bethany College Old Main, Bethany WV, 1:600, millimetres' },
  eye: 5.25,
  ground: 0,
  center: [-30, 30, -5],
  fov: { out: 40, in: 64 },
  exposure: { out: 1.0, in: 1.0 },
  envOut: 1.4,
  sky: { top: 0x8fb3d6, horizon: 0xe1e7e8 },
  fog: [420, 1500],
  sun: { pos: [140, 160, 70], target: [-30, 20, -5], box: 260, far: 700, mapSize: 2048, intensity: 2.6 },
  orbit: { min: 20, max: 700, polar: 1.5, box: [[-160, -10, -260], [120, 140, 240]], safe: 300, safeY: 60 },
  // the inside (2026-12-03): lamps where the rooms' pendants hang (PHOTO 11-22)
  inLights: [[-13.5, 9.5, 0, 0xfff1dc, 70, 60], [-35.5, 10.5, 0, 0xfff1dc, 80, 70], [-56, 24, 0, 0xfff1dc, 260, 90],
    [-22.5, 25, -10, 0xfff1dc, 320, 110], [-22.5, 25, 10, 0xfff1dc, 320, 110],
    [-35.5, 12.5, 70, 0xfff1dc, 70, 70], [-35.5, 12.5, -70, 0xfff1dc, 70, 70],
    [-67, 20, 172.3, 0xfff1dc, 380, 140], [-30, 20, 172.3, 0xfff1dc, 380, 140], [-90.5, 13, 181, 0xfff1dc, 60, 60]],
  trees: null,
  layers: { brickIn: 2, plaster: 1, floorWood: -1, slate: -1, doorIn: -1, door: -2, stone: -1, walk: -2 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: [],
  views: {
    outside: { mode: 'out', pos: [300, 70, 230], target: [-30, 30, -5] },
    inside: { mode: 'in', pos: [-4, 0, 0], yaw: 90, pitch: 6 },              // the passage from the front door (2026-12-03)
    lawn: { mode: 'in', pos: [60, frontG(0) - 0.6, 12], yaw: 82, pitch: 16 },
    corridor: { mode: 'in', pos: [-36, 0, 25], yaw: 0, pitch: 3 },
    stair: { mode: 'in', pos: [-38.5, 0, 0], yaw: 90, pitch: 16 },
    chapel: { mode: 'in', pos: [-40, 15.1, 0], yaw: -90, pitch: 8 },
    gallery: { mode: 'in', pos: [-35.5, 0, 40], yaw: 180, pitch: 2 },
    hall: { mode: 'in', pos: [-31.5, -2.4, 162.2], yaw: 84, pitch: 9 },          // the north aisle, about where PHOTO 22 was taken
    stage: { mode: 'in', pos: [-86.4, 1.7, 169.4], yaw: -90, pitch: 4 },
    balcony: { mode: 'in', pos: [-13.6, 8.15, 172.3], yaw: 90, pitch: -6 },
    entrance: { mode: 'in', pos: [22, frontG(0) - 0.6, 0], yaw: 90, pitch: 24 },
    tower: { mode: 'out', pos: [120, 95, 60], target: [-45, 85, 0] },
    commencement: { mode: 'out', pos: [122, 25, 216], target: [-30, 17, 168] },
    oglebay: { mode: 'out', pos: [140, 30, -290], target: [-40, 18, -183] },
    arcade: { mode: 'out', pos: [-150, 18, 95], target: [-40, 2, 90] },
    rear: { mode: 'out', pos: [-330, 90, -60], target: [-40, 30, 0] },
    above: { mode: 'out', pos: [260, 330, -120], target: [-30, 10, -5] },
    plan: { mode: 'out', pos: [-30, 720, 0.5], target: [-30, 0, 0] },
  },
  reveal: {},
  hint: { out: 'Drag to turn · Scroll or pinch to zoom · Right-drag to move · Click the front lawn to walk there' },
};

function makeMaterials(T) {
  const brick = (t) => { const c = t.clone(); c.repeat.set(12 / (4 * 8.4), 12 / (12 * 2.6)); c.needsUpdate = true; return c; };
  return {
    brick: std({ map: brick(T.brickRed), color: 0xa26f64, bumpMap: brick(T.brickBump), bumpScale: 1.4, roughness: 0.9 }),   // dark red (HABS colour photographs)
    brickIn: std({ color: 0x3a2a24, roughness: 1 }),
    stone: std({ map: T.stone, color: 0xe9dcc0, roughness: 0.85 }),      // buff sandstone (DATA)
    found: std({ map: T.rubble, color: 0xcfc8b8, roughness: 0.95 }),    // limestone foundations (DATA)
    slate: std({ map: T.shingles, color: 0x7b8088, roughness: 0.75 }),  // grey slate (DATA)
    soffit: std({ color: 0x3b3530, roughness: 0.9 }),
    glass: std({ color: 0x1d2329, roughness: 0.12, metalness: 0.6 }),
    sash: std({ color: 0xece6da, roughness: 0.6 }),
    oriel: std({ map: T.boards, color: 0xa29d92, roughness: 0.7 }),
    door: std({ color: 0x4a3426, roughness: 0.6 }),
    louvre: std({ color: 0x5b4e43, roughness: 0.8 }),
    iron: std({ color: 0x24221f, roughness: 0.5, metalness: 0.5 }),
    clock: std({ color: 0xf4efe2, roughness: 0.5 }),
    hands: std({ color: 0x15130f, roughness: 0.5 }),
    glassBrick: std({ color: 0xbfc9c9, roughness: 0.3, metalness: 0.2 }),
    pot: std({ color: 0xa4553a, roughness: 0.8 }),
    grass: std({ map: T.grass, roughness: 1 }),
    walk: std({ map: T.stone, color: 0xd0cabd, roughness: 0.95 }),
  };
}

// ------------------------------------------------------------------ building blocks
// A wall face: outward normal N, running from (x0, z0) to (x1, z1) as seen from outside, left to right. P(u, v, w):
// u along it from the left end, v = height, w = depth in from the outer face.
const face = (x0, z0, x1, z1) => {
  const L = Math.hypot(x1 - x0, z1 - z0), T = V((x1 - x0) / L, 0, (z1 - z0) / L);
  const N = V(-T.z, 0, T.x);                                    // the outward normal (T x up): toward the viewer outside
  return { L, T, N, P: frameP(V(x0, 0, z0), T, Y, N.clone().negate()), x0, z0 };
};
// u on a face of a world point's x (or z)
const uOf = (f, x, z) => (x - f.x0) * f.T.x + (z - f.z0) * f.T.z;

export function build(T) {
  const M = makeMaterials(T);
  interiorMaterials(M, T);
  const root = new THREE.Group();
  root.name = 'Bethany College Old Main';
  const geos = {};
  const G = (n) => geos[n] || (geos[n] = new Geo());
  const rand = seeded(1858);
  void rand;
  const HI = T.quality !== 'low';                               // desktop-class screens: the carved detail (2026-12-02)

  // ---- a wall with its window openings; top: a number, or a gable [eave, ridge] (apex at the middle)
  const walls = [];
  // back: the inside face (2026-12-03, the interior: plaster in the rooms, brick in the corridors; brickIn, a dark face,
  // where no room is drawn); reveal: the sides of the openings
  const wallFace = (f, v0, top, openings, { t = D.t, key = 'brick', back = 'brickIn', reveal = 'stone' } = {}) => {
    const L = f.L;
    const contour = Array.isArray(top) ? [[0, v0], [L, v0], [L, top[0]], [L / 2, top[1]], [0, top[0]]] : rect(0, L, v0, top);
    const holes = openings.map((o) => o.poly);
    slab(G('walls'), { front: key, back, side: key, hole: reveal }, f.P, contour, { holes: holes.map((h) => h.slice().reverse()), w0: 0, w1: t, uv: (q) => q });
    for (const o of openings) o.fill(f);
    walls.push(f);
  };
  // openings: a window of n lights, u0..u1 (along the face), v0..v1; arch: 'flat' | 'tudor' | 'pointed' | 'segment'
  // head: the carved head of each light (2026-12-02, sheets 26 and 27): 'ogee' (a cusped ogee under a square head with
  // sunk spandrels: the wings, the central section, Oglebay Hall), 'pointed' (Commencement Hall's pointed lights in a
  // square frame), or null; the default is 'ogee' for a flat-headed glazed window with a label. blind: lights filled
  // with stone instead of glass ([index, ...]: the rear bay's outer lights in Commencement Hall, sheet 22).
  // bricked: the opening filled with brick from this height up, behind its tracery (the hall's west windows; 2026-12-31).
  // mtop: where the mullions stop, under tracery
  // open: an opening with nothing in it (a doorway inside, the arcade's arches; 2026-12-03)
  const win = (u0, u1, v0, v1, { lights = 2, arch = 'flat', hood = true, sill = true, louvre = false, door = false, glassBrick = false, gw = 0.75, head, panel = null, panelN = 3, rows = [], blind = [], bricked = null, mtop = null, open = false, rise: riseIn = null } = {}) => {
    if (head === undefined) head = arch === 'flat' && hood && !door && !louvre && !glassBrick && v1 - v0 > 4 ? 'ogee' : null;
    if (!HI) head = null;
    const half = (u1 - u0) / 2, uc = (u0 + u1) / 2;
    let top;
    // (the haunches' radius no more than the rise: wider than about 11 ft the head folded in on itself; 2026-12-03)
    const rz = riseIn ?? Math.min(half * 0.55, 2.2);        // rise: a four-centred head's height (the tower's broad arch, PHOTO 11)
    if (arch === 'tudor') top = tudorArc(half, v1 - rz, v1, Math.min(half * 0.4, rz * 0.9), 6).map(([u, v]) => [u + uc, v]);
    else if (arch === 'pointed') top = pointedArc(half, v1 - half * 1.15, v1, 8).map(([u, v]) => [u + uc, v]);
    else if (arch === 'round') top = roundArc(half, v1 - half, 16).map(([u, v]) => [u + uc, v]);   // a semicircle (2026-12-03)
    else top = null;
    const poly = top ? archPoly(top.map(([u, v]) => [u - uc, v]), half, v0).map(([u, v]) => [u + uc, v]) : rect(u0, u1, v0, v1);
    return {
      poly,
      fill: (f) => {
        if (open) {
          if (hood && top) slab(G('trim'), { front: 'stone' }, f.P, archBandPoly(top, 0.5), { w0: -0.25, w1: 0.1 });
          return;
        }
        const g = G(door ? 'doors' : louvre ? 'louvres' : 'glass');
        const k = door ? 'door' : louvre ? 'louvre' : glassBrick ? 'glassBrick' : 'glass';
        g.face(k, poly, [], (q) => f.P(q[0], q[1], gw), f.N, (q) => q);
        if (bricked !== null) {
          g.face('brick', archPoly(top.map(([u, v]) => [u - uc, v]), half, bricked).map(([u, v]) => [u + uc, v]), [], (q) => f.P(q[0], q[1], gw - 0.12), f.N, (q) => q);
          slab(G('trim'), { front: 'stone' }, f.P, rect(u0, u1, bricked - 0.3, bricked + 0.3), { w0: gw - 0.35, w1: gw - 0.02 });
        }
        // mullions (stone) and a transom between the lights
        if (!door && lights > 1) for (let i = 1; i < lights; i++) {
          const u = u0 + (u1 - u0) * i / lights;
          slab(G('trim'), { front: 'stone' }, f.P, rect(u - 0.18, u + 0.18, v0, mtop ?? (top ? v1 - half * 0.6 : v1)), { w0: Math.min(0.15, gw - 0.2), w1: gw });
        }
        if (!door && !louvre && v1 - v0 > 6 && !panel && bricked === null) slab(G('trim'), { front: 'sash' }, f.P, rect(u0, u1, (v0 + v1) / 2 - 0.08, (v0 + v1) / 2 + 0.08), { w0: gw - 0.15, w1: gw - 0.05 });
        // the carved heads of the lights, in stone just before the glass (sheets 26 F, G; 27 J)
        const lightAt = (i) => [u0 + (u1 - u0) * i / lights + (i > 0 ? 0.18 : 0), u0 + (u1 - u0) * (i + 1) / lights - (i < lights - 1 ? 0.18 : 0)];
        if (head) for (let i = 0; i < lights; i++) {
          const [la, lb] = lightAt(i);
          slab(G('trim'), { front: 'stone' }, f.P, headPlate(head, la, lb, v1), { w0: gw - 0.32, w1: gw - 0.04 });
        }
        // a stone transom panel across the window with three sunk panels (Commencement Hall: sheet 27 J, the shield
        // between two linenfold panels); panel = [va, vb]
        if (panel) {
          const [va, vb] = panel, n = panelN, du = (u1 - u0) / n;
          const holes = [];
          for (let i = 0; i < n; i++) holes.push({ poly: rect(u0 + du * i + 0.35, u0 + du * (i + 1) - 0.35, va + 0.4, vb - 0.4), depth: 0.18 });
          slab(G('trim'), { front: 'stone' }, f.P, rect(u0, u1, va, vb), { w0: gw - 0.4, w1: gw - 0.02, recesses: holes });
        }
        for (const v of rows) slab(G('trim'), { front: 'stone' }, f.P, rect(u0, u1, v - 0.13, v + 0.13), { w0: gw - 0.32, w1: gw - 0.02 });
        for (const i of blind) { const [la, lb] = lightAt(i); slab(G('trim'), { front: 'stone' }, f.P, rect(la, lb, panel ? panel[1] : v0, head ? v1 - 1.2 : v1), { w0: gw - 0.25, w1: gw - 0.02 }); }
        if (louvre) for (let v = v0 + 0.5; v < v1 - 0.8; v += 0.7) slab(G('trim'), { front: 'louvre' }, f.P, rect(u0, u1, v, v + 0.12), { w0: 0.3, w1: 0.9 });
        if (sill && !door) slab(G('trim'), { front: 'stone' }, f.P, rect(u0 - 0.35, u1 + 0.35, v0 - 0.45, v0), { w0: -0.35, w1: 0.6 });
        if (hood) {                                                // the label moulding over the head, with its returns
          if (top) {
            slab(G('trim'), { front: 'stone' }, f.P, archBandPoly(top, 0.5), { w0: -0.25, w1: 0.1 });
          } else {
            slab(G('trim'), { front: 'stone' }, f.P, rect(u0 - 0.5, u1 + 0.5, v1 + 0.15, v1 + 0.7), { w0: -0.25, w1: 0.1 });
            // the returns run down to about the springing of the heads, each ending in a carved stop (sheet 26 F, G)
            const drop = head ? Math.min(2.4, (v1 - v0) * 0.3) : 0.8;
            for (const u of [u0 - 0.5, u1 + 0.1]) slab(G('trim'), { front: 'stone' }, f.P, rect(u, u + 0.4, v1 - drop, v1 + 0.15), { w0: -0.25, w1: 0.1 });
            if (head) for (const u of [u0 - 0.62, u1 + 0.02]) slab(G('trim'), { front: 'stone' }, f.P, rect(u, u + 0.6, v1 - drop - 0.55, v1 - drop + 0.05), { w0: -0.4, w1: 0.1 });
          }
        }
      },
    };
  };
  // a band of stone (a stringcourse, water table or coping) along a face
  const band = (f, v0, v1, out = 0.25, u0 = 0, u1 = null) => slab(G('trim'), { front: 'stone' }, f.P, rect(u0, u1 ?? f.L, v0, v1), { w0: -out, w1: 0.2 });

  // ---- a gable roof over x0..x1, z0..z1, its ridge along z ('z') or x ('x'); eave and ridge heights; overhang o
  const roof = (x0, x1, z0, z1, eave, ridge, axis = 'z', { o = 1.0, ends = 0.9, key = 'slate', name = 'roofs' } = {}) => {
    const g = G(name), th = 0.55;
    if (axis === 'z') {
      const xm = (x0 + x1) / 2, h = ridge - eave, half = (x1 - x0) / 2, k = h / half;
      for (const s of [-1, 1]) {
        const xe = s > 0 ? x1 + o : x0 - o, ye = eave - o * k;
        const A = V(xe, ye, z0 - ends), B = V(xe, ye, z1 + ends), C = V(xm, ridge, z1 + ends), Dd = V(xm, ridge, z0 - ends);
        const n = V(s * h, half, 0).normalize();
        const Ls = Math.hypot(half + o, h + o * k);
        g.quad(key, [A, B, C, Dd], [[z0, 0], [z1, 0], [z1, Ls], [z0, Ls]], n);
        const d = n.clone().multiplyScalar(-th);
        g.quad('soffit', [A.clone().add(d), B.clone().add(d), C.clone().add(d), Dd.clone().add(d)], [[0, 0], [1, 0], [1, 1], [0, 1]], n.clone().negate());
        g.quad('stone', [A, B, B.clone().add(d), A.clone().add(d)], [[z0, 0], [z1, 0], [z1, th], [z0, th]], V(s, 0, 0));
        for (const [P0, P1, zz] of [[A, Dd, z0 - ends], [B, C, z1 + ends]]) g.quad('stone', [P0, P1, P1.clone().add(d), P0.clone().add(d)], [[0, 0], [1, 0], [1, th], [0, th]], V(0, 0, Math.sign(zz - (z0 + z1) / 2)));
      }
      g.box('slate', [xm - 0.35, ridge - 0.1, z0 - ends], [xm + 0.35, ridge + 0.3, z1 + ends]);
    } else {
      const zm = (z0 + z1) / 2, h = ridge - eave, half = (z1 - z0) / 2, k = h / half;
      for (const s of [-1, 1]) {
        const ze = s > 0 ? z1 + o : z0 - o, ye = eave - o * k;
        const A = V(x0 - ends, ye, ze), B = V(x1 + ends, ye, ze), C = V(x1 + ends, ridge, zm), Dd = V(x0 - ends, ridge, zm);
        const n = V(0, half, s * h).normalize();
        const Ls = Math.hypot(half + o, h + o * k);
        g.quad(key, [A, B, C, Dd], [[x0, 0], [x1, 0], [x1, Ls], [x0, Ls]], n);
        const d = n.clone().multiplyScalar(-th);
        g.quad('soffit', [A.clone().add(d), B.clone().add(d), C.clone().add(d), Dd.clone().add(d)], [[0, 0], [1, 0], [1, 1], [0, 1]], n.clone().negate());
        g.quad('stone', [A, B, B.clone().add(d), A.clone().add(d)], [[x0, 0], [x1, 0], [x1, th], [x0, th]], V(0, 0, s));
        for (const [P0, P1, xx] of [[A, Dd, x0 - ends], [B, C, x1 + ends]]) g.quad('stone', [P0, P1, P1.clone().add(d), P0.clone().add(d)], [[0, 0], [1, 0], [1, th], [0, th]], V(Math.sign(xx - (x0 + x1) / 2), 0, 0));
      }
      g.box('slate', [x0 - ends, ridge - 0.1, zm - 0.35], [x1 + ends, ridge + 0.3, zm + 0.35]);
    }
  };
  // a box of walls with gable ends (ridge along 'z': the gables face north and south; along 'x': east and west)
  // ops: openings per face { E, W, N, S }: [[a, b, v0, v1, opts], ...] with a, b in world z (E, W faces) or x (N, S)
  const block = (x0, x1, z0, z1, v0, eave, ridge, axis, ops = {}, skip = '', { back = 'brickIn', reveal = 'stone', table = true } = {}) => {
    const faces = {
      E: face(x1, z1, x1, z0), W: face(x0, z0, x0, z1), N: face(x1, z0, x0, z0), S: face(x0, z1, x1, z1),
    };
    for (const [k, f] of Object.entries(faces)) {
      if (skip.includes(k)) continue;
      const gable = (axis === 'z' && (k === 'N' || k === 'S')) || (axis === 'x' && (k === 'E' || k === 'W'));
      const list = (ops[k] || []).map(([a, b, va, vb, opt]) => {
        const ua = k === 'E' || k === 'W' ? uOf(f, f.x0, a) : uOf(f, a, f.z0), ub = k === 'E' || k === 'W' ? uOf(f, f.x0, b) : uOf(f, b, f.z0);
        return win(Math.min(ua, ub), Math.max(ua, ub), va, vb, opt || {});
      });
      wallFace(f, v0, gable ? [eave, ridge] : eave, list, { back: typeof back === 'string' ? back : back[k] || 'brickIn', reveal });
      band(f, v0, v0 + 1.0, 0.18);                                 // the limestone foundation
      if (v0 < -2 && table) band(f, -1.1, -0.5, 0.2);                       // the water table under the first floor
    }
    if (ridge > eave) roof(x0, x1, z0, z1, eave, ridge, axis);
    return faces;
  };
  // battlements on a wall top (merlons), along a face from u0 to u1 at height v
  const battlements = (f, u0, u1, v, { h = 1.4, w = 1.5, gap = 1.4, t = 1.4, key = 'brick' } = {}) => {
    slab(G('trim'), { front: 'stone' }, f.P, rect(u0, u1, v - 0.4, v), { w0: -0.3, w1: t });
    for (let u = u0; u + w <= u1 + 0.01; u += w + gap) slab(G('walls'), { front: key, side: key }, f.P, rect(u, u + w, v, v + h), { w0: 0, w1: t });
    for (let u = u0; u + w <= u1 + 0.01; u += w + gap) slab(G('trim'), { front: 'stone' }, f.P, rect(u - 0.1, u + w + 0.1, v + h, v + h + 0.3), { w0: -0.1, w1: t + 0.1 });
  };
  // a projecting bay before a front wall (x = x0 face), z0..z1, out ft, from v0 to top, with battlements; windows by floor
  const bayFront = (x, z0, z1, out, v0, top, floors, key = 'brick') => {
    const xo = x + out;
    const fE = face(xo, z1, xo, z0), fN = face(xo, z0, x, z0), fS = face(x, z1, xo, z1);
    const L = z1 - z0;
    const ops = floors.map(([va, vb, lights]) => win(0.9, L - 0.9, va, vb, { lights, hood: false }));
    wallFace(fE, v0, top, ops, { key });
    wallFace(fN, v0, top, [], { key });
    wallFace(fS, v0, top, [], { key });
    for (const [va] of floors.slice(1)) band(fE, va - 2.2, va - 1.2, 0.2);
    G('roofs').box('slate', [x, top - 0.4, z0], [xo, top - 0.1, z1]);
    battlements(fE, -0.2, L + 0.2, top, { key });
    return fE;
  };
  // a front cross gable rising from the eave: a gable wall in the plane x, z0..z1, apex; its roof back to the main ridge
  const crossGable = (x, z0, z1, eave, apex, back, { window: w = null, finial = true, base = null, t = D.t } = {}) => {
    const f = face(x, z1, x, z0), L = z1 - z0;
    const ops = w ? [w] : [];
    wallFace(f, base ?? eave - 0.6, [eave, apex], ops, { t });
    slab(G('trim'), { front: 'stone' }, f.P, [[-0.5, eave - 0.2], [0, eave - 0.2], [L / 2, apex], [L, eave - 0.2], [L + 0.5, eave - 0.2], [L + 0.5, eave + 0.4], [L / 2, apex + 0.75], [-0.5, eave + 0.4]], { w0: -0.3, w1: 0.9 });
    roof(back, x, z0, z1, eave, apex, 'x', { o: 0.7, ends: 0.6 });
    wallFace(face(back, z0, back, z1), eave - 0.6, [eave, apex], []);   // closes the roof's inner end (2026-12-02)
    if (finial) { const p = f.P(L / 2, apex + 0.6, -0.1); pinnacle(p.x, p.y, p.z, 3.2); }
    return f;
  };
  // octagonal buttress / turret shaft (8 sides), centre (x, z), radius r, from v0 to v1
  const inFeet = (geo, across, high) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * across, uv.getY(i) * high); return geo; };   // the brick at its size (2026-12-31: it was stretched over the shaft)
  const octShaft = (key, x, z, r, v0, v1, g = G('walls')) => {
    let geo = new THREE.CylinderGeometry(r, r, v1 - v0, 8, 1);
    geo.rotateY(Math.PI / 8);
    geo = inFeet(geo.toNonIndexed(), 2 * Math.PI * r, v1 - v0);
    geo.computeVertexNormals();                                  // flat faces: an octagon, not a round column
    g.addBuffer(key, geo, new THREE.Matrix4().makeTranslation(x, (v0 + v1) / 2, z));
  };
  const spire = (key, x, z, r, v0, v1, sides = 8) => {
    let geo = new THREE.ConeGeometry(r, v1 - v0, sides, 1);
    geo.rotateY(Math.PI / sides);
    geo = geo.toNonIndexed();
    geo.computeVertexNormals();
    G('roofs').addBuffer(key, geo, new THREE.Matrix4().makeTranslation(x, (v0 + v1) / 2, z));
  };
  // a gable's finial (sheets 17, 21, 28): on desktop screens a gabled pinnacle (a square shaft, four little gables, a
  // spirelet with crockets up its edges and a knob); otherwise the plain block drawn before 2026-12-02
  const pinnacle = (x, y, z, h = 3.6) => {
    const g = G('trim');
    if (!HI) { g.box('stone', [x - 0.35, y, z - 0.35], [x + 0.35, y + Math.min(h, 3.4), z + 0.35]); return; }
    const r = Math.max(0.35, h * 0.1), y1 = y + h * 0.42, y2 = y1 + h * 0.12, y3 = y + h;
    g.box('stone', [x - r, y, z - r], [x + r, y1, z + r]);
    for (const [ax, az] of [[1, 0], [0, 1]]) {                       // the little gables, crossing over the shaft
      const a = V(x - ax * (r + 0.08), y1, z - az * (r + 0.08)), b = V(x + ax * (r + 0.08), y1, z + az * (r + 0.08));
      for (const s of [-1, 1]) {
        const off = V(az * s * (r + 0.1), 0, ax * s * (r + 0.1)), top = V(x, y2 + r * 0.6, z).add(off);
        g.tri('stone', [a.clone().add(off), b.clone().add(off), top], [[0, 0], [2 * r, 0], [r, r]], off.clone().normalize());
      }
      g.beam('stone', V(x, y2 + r * 0.6, z).addScaledVector(V(az, 0, ax), -r - 0.1), V(x, y2 + r * 0.6, z).addScaledVector(V(az, 0, ax), r + 0.1), 0.12, 0.12);
    }
    spire('stone', x, z, r * 0.95, y1, y3, 4);
    for (let k = 1; k <= 3; k++) {                                  // crockets up the spirelet's four edges
      const yk = y1 + (y3 - y1) * k / 4.2, rk = r * 0.95 * (1 - (yk - y1) / (y3 - y1));
      for (const [sx, sz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) g.box('stone', [x + sx * rk - 0.11, yk - 0.1, z + sz * rk - 0.11], [x + sx * rk + 0.11, yk + 0.12, z + sz * rk + 0.11]);
    }
    g.addBuffer('stone', new THREE.SphereGeometry(r * 0.45, 8, 6), new THREE.Matrix4().makeTranslation(x, y3 + r * 0.3, z));
  };
  // cast-iron cresting along a line at height y (sheet 28, N "Roof Cresting": a base bar, a fleury cross every 2 ft
  // joined by scrolls, a small fleur between; about 1'-3" high). k scales it (the tower's crown is larger). Low tier: a
  // rail on posts, as before 2026-12-02.
  const cresting = (a, b, y, k = 1) => {
    const g = G('iron'), L = a.distanceTo(b), d = b.clone().sub(a).normalize(), side = V(-d.z, 0, d.x);
    const at = (s, h) => a.clone().addScaledVector(d, s).setY(y + h);
    if (!HI) {
      g.beam('iron', at(0, 1.2 * k), at(L, 1.2 * k), 0.08, 0.08);
      for (let s = 0; s <= L; s += 1.1) g.beam('iron', at(s, 0), at(s, 1.5 * k), 0.07, 0.07);
      return;
    }
    const m = 2.0 * k, n = Math.max(1, Math.round(L / m)), step = L / n, t = 0.06 * k;
    g.beam('iron', at(0, 0.17 * k), at(L, 0.17 * k), t, 0.34 * k, { up: Y });
    for (let i = 0; i <= n; i++) {
      const s = i * step;                                            // a fleury cross
      g.beam('iron', at(s, 0.3 * k), at(s, 1.12 * k), 0.09 * k, t, { up: side });
      g.beam('iron', at(s - 0.2 * k, 0.86 * k), at(s + 0.2 * k, 0.86 * k), t, 0.08 * k, { up: Y });
      g.addBuffer('iron', new THREE.OctahedronGeometry(0.11 * k), new THREE.Matrix4().makeTranslation(...at(s, 1.2 * k).toArray()));
      for (const sg of [-1, 1]) {                                    // the scrolls each side, rising from the bar to the cross
        if ((i === 0 && sg < 0) || (i === n && sg > 0)) continue;
        g.beam('iron', at(s + sg * 0.62 * k, 0.34 * k), at(s + sg * 0.3 * k, 0.6 * k), 0.07 * k, t, { up: side });
        g.beam('iron', at(s + sg * 0.3 * k, 0.6 * k), at(s + sg * 0.1 * k, 0.5 * k), 0.07 * k, t, { up: side });
      }
      if (i < n) {                                                   // the small fleur between
        const sm = s + step / 2;
        g.beam('iron', at(sm, 0.3 * k), at(sm, 0.72 * k), 0.07 * k, t, { up: side });
        g.addBuffer('iron', new THREE.OctahedronGeometry(0.08 * k), new THREE.Matrix4().makeTranslation(...at(sm, 0.78 * k).toArray()));
      }
    }
  };
  // a roof rising at 45 degrees from all four eaves to a flat top at `top` (Oglebay Hall, 2026-12-02), with its eave
  // overhang o, soffit and stone fascia as roof() draws them
  const deckRoof = (x0, x1, z0, z1, eave, top, { o = 1.0 } = {}) => {
    const g = G('roofs'), th = 0.55, i = Math.min(top - eave, (x1 - x0) / 2 - 0.5, (z1 - z0) / 2 - 0.5), yT = eave + i;
    const lo = [V(x0 - o, eave - o, z0 - o), V(x1 + o, eave - o, z0 - o), V(x1 + o, eave - o, z1 + o), V(x0 - o, eave - o, z1 + o)];
    const hi = [V(x0 + i, yT, z0 + i), V(x1 - i, yT, z0 + i), V(x1 - i, yT, z1 - i), V(x0 + i, yT, z1 - i)];
    const nrm = [V(0, 1, -1), V(1, 1, 0), V(0, 1, 1), V(-1, 1, 0)].map((n) => n.normalize());
    // the quads' corners run so that each faces outward (the north slope's from west to east, and so on round)
    const order = [[1, 0], [2, 1], [3, 2], [0, 3]];
    for (let s = 0; s < 4; s++) {
      const [a, b] = order[s], n = nrm[s], d = n.clone().multiplyScalar(-th), L = lo[a].distanceTo(lo[b]);
      g.quad('slate', [lo[a], lo[b], hi[b], hi[a]], [[0, 0], [L, 0], [L - i, i * 1.41], [i, i * 1.41]], n);
      g.quad('soffit', [lo[b].clone().add(d), lo[a].clone().add(d), hi[a].clone().add(d), hi[b].clone().add(d)], [[0, 0], [1, 0], [1, 1], [0, 1]], n.clone().negate());
      const down = V(0, -th, 0);
      g.quad('stone', [lo[b], lo[a], lo[a].clone().add(down), lo[b].clone().add(down)], [[0, 0], [L, 0], [L, th], [0, th]], V(n.x, 0, n.z).normalize());
    }
    g.quad('slate', [hi[3], hi[2], hi[1], hi[0]], [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], Y);
  };
  // a gable on a side face ('N', 'S' or 'W'), over a0..a1 (x for N and S, z for W), the wall in the plane p (z or x),
  // rising from the eave to the apex, its roof running `depth` ft in and closed there by a brick gable; w: a window in it
  // as [a, b, v0, v1, opts] in world terms (2026-12-02, Oglebay Hall's side and rear gables)
  const sideGable = (side, p, a0, a1, eave, apex, depth, w) => {
    const lo = Math.min(a0, a1), hi = Math.max(a0, a1);
    let f, back, u = (a) => a;
    if (side === 'N') { f = face(hi, p, lo, p); u = (a) => hi - a; back = face(lo, p + depth, hi, p + depth); roof(lo, hi, p, p + depth, eave, apex, 'z', { o: 0.7, ends: 0.6 }); }
    else if (side === 'S') { f = face(lo, p, hi, p); u = (a) => a - lo; back = face(hi, p - depth, lo, p - depth); roof(lo, hi, p - depth, p, eave, apex, 'z', { o: 0.7, ends: 0.6 }); }
    else { f = face(p, lo, p, hi); u = (a) => a - lo; back = face(p + depth, hi, p + depth, lo); roof(p, p + depth, lo, hi, eave, apex, 'x', { o: 0.7, ends: 0.6 }); }
    const ops = w ? [win(Math.min(u(w[0]), u(w[1])), Math.max(u(w[0]), u(w[1])), w[2], w[3], w[4] || {})] : [];
    wallFace(f, eave - 0.6, [eave, apex], ops);
    wallFace(back, eave - 0.6, [eave, apex], []);
    const L = f.L;
    slab(G('trim'), { front: 'stone' }, f.P, [[-0.5, eave - 0.2], [0, eave - 0.2], [L / 2, apex], [L, eave - 0.2], [L + 0.5, eave - 0.2], [L + 0.5, eave + 0.4], [L / 2, apex + 0.75], [-0.5, eave + 0.4]], { w0: -0.3, w1: 0.9 });
    const q = f.P(L / 2, apex + 0.6, -0.1);
    pinnacle(q.x, q.y, q.z, 2.6);
    return f;
  };
  // a chimney with its terra cotta pots, set in a row along its longer side (DATA: "a file of four terra cotta chimney pots")
  const chimney = (x, z, v0, v1, w = 2.2, d = 3.2, pots = 2) => {
    G('walls').box('brick', [x - w / 2, v0, z - d / 2], [x + w / 2, v1, z + d / 2]);
    G('trim').box('stone', [x - w / 2 - 0.25, v1, z - d / 2 - 0.25], [x + w / 2 + 0.25, v1 + 0.45, z + d / 2 + 0.25]);
    for (let i = 0; i < pots; i++) {
      const k = (i + 0.5) / pots, px = w >= d ? x - w / 2 + w * k : x, pz = w >= d ? z : z - d / 2 + d * k;
      G('pots').addBuffer('pot', new THREE.CylinderGeometry(0.32, 0.42, 2.2, 10, 1), new THREE.Matrix4().makeTranslation(px, v1 + 1.55, pz));
    }
  };

  // ================= the central section (sheet 17; DATA: 61'-3" front; the tower 22 ft square at the rear)
  {
    const [z0, z1] = Z.c, x1 = 0, x0 = D.room, v0 = frontG(0) - 1.2;
    const W2 = (a, b) => [[a, b, 4, 13.2, { lights: 3 }], [a, b, 18.8, 31.2, { lights: 3 }], [a, b, -6.6, -2.2, { lights: 3, hood: false }]];
    block(x0, x1, z0, z1, v0, 37.2, 50.8, 'z', {
      E: [...W2(14.4, 25.6), ...W2(-25.6, -14.4), [-5.6, 5.6, 0, 13.2, { lights: 1, arch: 'tudor', open: true, gw: 1.5 }],
        [-5.7, 5.7, LV.F2, 30.7, { lights: 1, arch: 'round', open: true, hood: false }]],   // Room 204's opening into the oriel (sheet 30; PHOTO 16, 17)
      // inside (2026-12-03): the arch from the passage to the corridor (sheet 5: about 17 ft wide, four-centred), and on the
      // second floor nothing: Room 204 runs from the front wall to the rear over the corridor (section B-B)
      W: [[-8.4, 8.4, 0, 12.6, { lights: 1, arch: 'tudor', open: true, hood: false }], [-29.0, 29.0, 14.9, LV.C2, { open: true, hood: false }]],
    }, 'NS', { back: 'plaster', reveal: 'plaster' });
    // the steps up from the lawn to the central entrance (sandstone: DATA). Sheet 5 (plan) and sheet 17 (elevation): a
    // landing about 3 ft deep before the door, then a flight of risers of about 8 1/4 in. on treads of about 12 in.
    // between low cheek walls, the three lowest steps running out past the walls (the flight about 9 ft 11 in. wide
    // between them, 12 ft over them); an iron lamp post with a globe on each wall's front end. The drawings show ten
    // risers down to a grade about 7 ft below the floor; the model's ground here is 8.4 ft down, so the flight has twelve
    // of the same size. (Until 2026-11-25: six steps of 1 ft 5 in., far too steep.)
    {
      const g = G('trim'), drop = -frontG(0), n = Math.round(drop / 0.69), rise = drop / n, tread = 1.03, land = 3.0;
      const yb = frontG(0) - 0.6, hw = 4.95, hwo = 6.05, xOf = (k) => land + k * tread;   // step k's front edge
      g.box('stone', [0, yb, -hwo], [land, 0, hwo]);                                    // the landing
      for (let k = 1; k < n; k++) {
        const h = k >= n - 3 ? hwo : hw;
        g.box('stone', [xOf(k - 1), yb, -h], [xOf(k), -rise * k, h]);
      }
      const kc = n - 4;                                                                 // the cheek walls' last tread
      for (const sgn of [-1, 1]) {
        const za = sgn * hw, zb = sgn * hwo, z0 = Math.min(za, zb), z1 = Math.max(za, zb);
        g.box('stone', [0, yb, z0], [land, 0.35, z1]);
        for (let k = 1; k <= kc; k++) g.box('stone', [xOf(k - 1), yb, z0], [xOf(k), -rise * k + 1.7, z1]);
        const xp = xOf(kc) - 0.55, yp = -rise * kc + 1.7, zp = sgn * (hw + hwo) / 2;    // the lamp post and its globe
        g.box('stone', [xp - 0.5, yp, zp - 0.5], [xp + 0.5, yp + 0.3, zp + 0.5]);
        g.beam('iron', V(xp, yp + 0.3, zp), V(xp, yp + 3.6, zp), 0.22, 0.22);
        g.addBuffer('sash', new THREE.SphereGeometry(0.45, 14, 10), new THREE.Matrix4().makeTranslation(xp, yp + 4.0, zp));
      }
    }
    // the oriel over the entrance: wood on a corbelled stone base (DATA). Sheet 26, H "Central Oriel" (1/2" = 1'-0", 2026-12-02):
    // canted, 12 ft 6 in. wide at the wall, its front face 4 ft 8 in. and 3 ft 5 in. out; on each face two lights a storey
    // with cusped ogee heads, a band of sunk panels (carved with shields) below, a moulded sill, a transom between the
    // storeys, a cornice and battlements; the stepped corbel beneath. (Until then a square bay, 3.2 ft out.)
    {
      const out = 3.4, hw = 6.25, fw = 2.35;
      const ps = [[0, hw], [out, fw], [out, -fw], [0, -hw]];          // the plan, south to north (as seen from the lawn, left to right)
      const fs = [face(ps[0][0], ps[0][1], ps[1][0], ps[1][1]), face(ps[1][0], ps[1][1], ps[2][0], ps[2][1]), face(ps[2][0], ps[2][1], ps[3][0], ps[3][1])];
      for (const f of fs) {
        const L = f.L, m = 0.42;
        wallFace(f, 12.1, 32.8, [win(m, L - m, 17.2, 23.6, { lights: 2, hood: false, sill: false, gw: 0.3, head: 'ogee' }), win(m, L - m, 25.0, 31.45, { lights: 2, hood: false, sill: false, gw: 0.3, head: 'ogee' })], { t: 0.5, key: 'oriel', back: 'plaster' });
        slab(G('trim'), { front: 'oriel' }, f.P, rect(0.22, L - 0.22, 13.3, 15.8), { w0: -0.14, w1: 0, recesses: [{ poly: rect(0.4, L / 2 - 0.12, 13.55, 15.55), depth: 0.09 }, { poly: rect(L / 2 + 0.12, L - 0.4, 13.55, 15.55), depth: 0.09 }] });
        for (const [va, vb, o] of [[11.7, 12.4, 0.35], [16.2, 17.15, 0.3], [23.6, 25.0, 0.22], [31.8, 32.8, 0.35]]) band(f, va, vb, o, -0.05, L + 0.05);
        battlements(f, -0.05, L + 0.05, 32.8, { h: 2.2, w: 1.35, gap: Math.max(0.6, (L + 0.1 - 3 * 1.35) / 2), t: 0.5, key: 'oriel' });
      }
      const plan = (k, dx = 0) => ps.map(([x, z]) => [x * k + dx, z * k]);
      slab(G('roofs'), { front: 'slate' }, PLAN, plan(1), { w0: 32.45, w1: 32.8 });
      // the stepped corbel (three tiers narrowing downward, a carved boss band in the top one: sheet 26 H)
      for (const [y0, y1, k] of [[10.6, 12.1, 1.04], [9.6, 10.6, 0.72], [8.6, 9.6, 0.42]]) slab(G('trim'), { front: 'stone' }, PLAN, plan(k), { w0: y0, w1: y1 });
      if (HI) for (const f of fs) for (let u = 0.6; u < f.L - 0.3; u += 1.15) { const p = f.P(u, 11.15, -0.2); G('trim').box('stone', [p.x - 0.22, p.y - 0.22, p.z - 0.22], [p.x + 0.22, p.y + 0.22, p.z + 0.22]); }
    }
    // the central cross gable and its window; the octagonal buttresses framing the centre bay, with pinnacles
    crossGable(0.02, -11, 11, 37.2, 52.4, -12, { window: win(9.4, 12.6, 40.5, 46.5, { lights: 1, arch: 'pointed' }) });
    for (const z of [11.1, -11.1]) {
      octShaft('brick', 0.9, z, 1.55, v0, 46.5);
      octShaft('stone', 0.9, z, 1.75, 46.5, 47.2, G('trim'));
      spire('stone', 0.9, z, 1.5, 47.2, 52.2);
    }
    // two dormers each side of the cross gable, front and rear (wood: DATA)
    for (const z of [20.4, -20.4]) for (const [xd, s] of [[-6.6, 1], [-21.1, -1]]) {
      const zc = z, hw = 2.6, xf = xd + s * 2.2;
      const f = face(xf, zc + hw * s, xf, zc - hw * s);
      wallFace(f, 40.0, [45.2, 49.4], [win(0.6, 2 * hw - 0.6, 41.0, 46.6, { lights: 2, arch: 'pointed', hood: false })], { t: 0.5, key: 'sash' });
      roof(Math.min(xf, xd - s * 6), Math.max(xf, xd - s * 6), zc - hw, zc + hw, 45.2, 49.4, 'x', { o: 0.4, ends: 0.3 });
      G('walls').box('sash', [Math.min(xf, xd - s * 6), 40, zc - hw], [Math.max(xf, xd - s * 6), 45.2, zc - hw + 0.4]);
      G('walls').box('sash', [Math.min(xf, xd - s * 6), 40, zc + hw - 0.4], [Math.max(xf, xd - s * 6), 45.2, zc + hw]);
    }
    // end chimneys on the ridge line, four flues each (DATA)
    for (const z of [z0 + 1.2, z1 - 1.2]) chimney(-13.85, z, 45, 56, 4.6, 2.2, 4);
    // the rear part (sheet 21, the rear elevation; sheet 5, the plan; 2026-12-02): a wall of the front part's full height
    // on the arcade's line, with a second-floor window of three lights either side of the tower, roofed flat behind its
    // eaves; and below it, either side of the tower, the one-storey rear rooms (M-RM 106, 107) under lean-to roofs falling
    // from 17 ft at that wall to 15 ft at the rear, each with a three-light window over a basement window. (Before: one
    // block, its gables facing north and south, two storeys of two-light windows.)
    // Inside (2026-12-03; sheets 5, 7, 24): the corridor's brick walls; through its rear wall the tower stairhall's arch
    // (17 ft, four-centred), the double doors of the rear rooms, and upstairs the doors from the tower to Room 204; at its
    // ends the pointed arches into the arcade, and over them the rear doorways of Room 204
    const O = { lights: 1, open: true, hood: false };
    block(D.arcade, D.room, z0, z1, -16.6, 37.2, 37.2, 'z', {
      W: [[14.7, 25.5, 18.7, 29.8, { lights: 3 }], [-25.6, -14.2, 18.7, 29.8, { lights: 3 }],
        [-8.5, 8.5, 0, 13.0, { ...O, arch: 'tudor', rise: 5.5 }], [17.6, 23.2, 0, 9.2, { ...O, arch: 'tudor' }], [-23.6, -18.0, 0, 9.2, { ...O, arch: 'tudor' }],
        [-2.6, 2.6, LV.F2, 23.6, { ...O, arch: 'tudor' }]],
      N: [[-42.6, -29.9, 0, 12.2, { ...O, arch: 'pointed' }], [-35.5, -29.9, LV.F2, LV.F2 + 10.2, O]],
      S: [[-42.6, -29.9, 0, 12.2, { ...O, arch: 'pointed' }], [-35.5, -29.9, LV.F2, LV.F2 + 10.2, O]],
    }, 'E', { back: 'brick', reveal: 'brick' });
    G('roofs').box('slate', [D.arcade - 0.6, 36.9, z0], [D.room, 37.35, z1]);
    for (const [za, zb, win1, win0] of [[z0, -D.tower.half, [-25.3, -14.5], [-25.0, -16.0]], [D.tower.half, z1, [14.9, 25.7], [15.4, 24.2]]]) {
      const xa = D.cRear, xb = D.arcade, hiY = 17.0, loY = 14.9, k = (hiY - loY) / (xb - xa);
      block(xa, xb, za, zb, -16.6, loY, loY, 'z', {
        W: [[win1[0], win1[1], 2.9, 13.2, { lights: 3 }], [win0[0], win0[1], -5.6, -1.8, { lights: 3, hood: false }]],
      }, 'E' + (za < 0 ? 'S' : 'N'), { back: 'plaster' });
      // the end walls' slope under the lean-to, and the roof (standing-seam metal on sheet 21, drawn here in slate)
      for (const z of [za, zb]) if (Math.abs(z) > D.tower.half + 0.1) {
        const f = z < 0 ? face(xb, z, xa, z) : face(xa, z, xb, z);
        slab(G('walls'), { front: 'brick', back: 'brickIn', side: 'brick' }, f.P, z < 0 ? [[0, loY], [f.L, loY], [0, hiY]] : [[0, loY], [f.L, loY], [f.L, hiY]], { w0: 0, w1: D.t });
      }
      const o = 0.8, A = V(xa - o, loY - o * k, za - 0.3), B = V(xa - o, loY - o * k, zb + 0.3), C = V(xb, hiY, zb + 0.3), Dd = V(xb, hiY, za - 0.3);
      G('roofs').quad('slate', [A, B, C, Dd], [[za, 0], [zb, 0], [zb, xb - xa], [za, xb - xa]], V(-k, 1, 0).normalize());
      G('roofs').quad('soffit', [A.clone().setY(A.y - 0.4), Dd.clone().setY(Dd.y - 0.4), C.clone().setY(C.y - 0.4), B.clone().setY(B.y - 0.4)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(k, -1, 0).normalize());
      G('roofs').quad('stone', [A, B, B.clone().setY(B.y - 0.4), A.clone().setY(A.y - 0.4)], [[za, 0], [zb, 0], [zb, 0.4], [za, 0.4]], V(-1, 0, 0));
    }
    // the gable ends of the front part, over the connecting sections' roofs
    for (const [z, sgn] of [[z0, -1], [z1, 1]]) {
      const f = sgn < 0 ? face(x1, z, x0, z) : face(x0, z, x1, z);
      wallFace(f, 30, [37.2, 50.8], []);
    }
  }

  // ================= the tower (sheets 17, 21; DATA: 22 ft square, the principal stair; clock; over 140 ft)
  {
    const { x0, x1, half } = D.tower, xc = (x0 + x1) / 2;
    const base = -16.6, top = 90;
    const fs = [face(x1, half, x1, -half), face(x0, -half, x0, half), face(x1, -half, x0, -half), face(x0, half, x1, half)];
    for (const [i, f] of fs.entries()) {
      const ops = [win(7.2, 14.8, 62.4, 79.2, { lights: 2, arch: 'segment', louvre: true }), win(8.0, 14.0, 46.5, 56.5, { lights: 2 })];
      if (i === 1) ops.push(win(7, 15, 0, 13, { lights: 1, arch: 'tudor', open: true, hood: true }));   // the rear entrance (DATA: a broad four-centred arch); its doors swing (below)
      // inside (2026-12-03): the stairhall opens to the corridor under a 17-ft arch, and upstairs a pair of doors leads to Room 204
      if (i === 0) ops.push(win(2.45, 19.55, 0, 13.05, { lights: 1, arch: 'tudor', open: true, hood: false, rise: 5.5 }), win(8.35, 13.65, LV.F2, 23.65, { lights: 1, arch: 'tudor', open: true, hood: false }));
      wallFace(f, base, top, ops, { t: 2.0, back: 'plaster', reveal: i === 0 ? 'plaster' : 'stone' });
      band(f, 61.0, 61.8, 0.3); band(f, 44.5, 45.3, 0.3);
      // corner pilasters
      for (const u of [-0.6, 21.4]) slab(G('walls'), { front: 'brick', side: 'brick' }, f.P, rect(u, u + 1.2, base, top), { w0: -0.6, w1: 0 });
    }
    // the rear steps down from the tower door to the ground behind (sandstone: DATA). Sheet 21 (elevation) and sheet 5
    // (plan): nine risers of about 8 1/2 in. down to a grade 6 ft 4 in. below the sill; a landing about 2 ft 11 in. deep
    // outside the wall, then treads of about 11 in., 10 ft out in all. The two top steps run 6 ft 10 in. wide between
    // stone cheek blocks (8 in. above the sill), the third is wider (7 ft 11 in.), three more between lower cheeks
    // (level with the third step's top), and the three lowest run out to 11 ft 2 in. (Until 2026-11-29: eight steps
    // of 1 ft 5 in. to a ground drawn 10 1/2 ft down, far too steep.)
    {
      const g = G('trim'), n = 9, rise = -towerRearG / n, tread = 0.89, land = 2.9, yb = towerRearG - 0.6;
      const xOf = (k) => x0 - (land + k * tread), hw = 3.4, hwc = 5.1;     // step k's front edge; the cheeks' outer face
      const hwOf = (k) => (k >= n - 3 ? 5.6 : k === 2 ? 3.95 : hw);
      g.box('stone', [xOf(0), yb, -hw], [x0, 0, hw]);                       // the landing, level with the sill
      for (let k = 1; k < n; k++) g.box('stone', [xOf(k), yb, -hwOf(k)], [xOf(k - 1), -rise * k, hwOf(k)]);
      for (const sgn of [-1, 1]) {
        const z0 = Math.min(sgn * hw, sgn * hwc), z1 = Math.max(sgn * hw, sgn * hwc);
        g.box('stone', [xOf(1), yb, z0], [x0, 0.7, z1]);                     // the upper cheek blocks
        g.box('stone', [xOf(n - 4), yb, z0], [xOf(1), -rise * 3, z1]);       // the lower cheeks
      }
    }
    // the cornice and the iron balcony round the top. On desktop screens (2026-12-02): the carved brackets under the
    // cornice (sheet 29 P; sheets 17-19 draw a row of them, about 2 ft apart), and the railing as sheet 28 draws it:
    // panels about 3 ft 9 in. long between posts with spear-and-scroll tops, spear pickets hanging from the top rail and two
    // scrolled stems meeting in an inverted heart in each panel. Otherwise the plain rail of posts drawn before.
    G('trim').box('stone', [x0 - 1.4, top, -half - 1.4], [x1 + 1.4, top + 1.1, half + 1.4]);
    const rail = G('iron');
    const sides = [[[x0 - 1.3, -half - 1.3], [x1 + 1.3, -half - 1.3]], [[x1 + 1.3, -half - 1.3], [x1 + 1.3, half + 1.3]], [[x1 + 1.3, half + 1.3], [x0 - 1.3, half + 1.3]], [[x0 - 1.3, half + 1.3], [x0 - 1.3, -half - 1.3]]];
    for (const [a, b] of sides) {
      const A = V(a[0], 0, a[1]), B = V(b[0], 0, b[1]), L = A.distanceTo(B), d = B.clone().sub(A).normalize(), out = V(d.z, 0, -d.x);
      const at = (s, y) => A.clone().addScaledVector(d, s).setY(y);
      if (!HI) {
        rail.beam('iron', at(0, top + 3.6), at(L, top + 3.6), 0.18, 0.18);
        for (let s = 0; s <= L; s += 1.1) rail.beam('iron', at(s, top + 1.1), at(s, top + 3.6), 0.07, 0.07);
        continue;
      }
      for (let s = 0.9; s < L - 0.5; s += 1.85) {                     // the brackets under the cornice
        const p = at(s, top).addScaledVector(out, -1.4);
        G('trim').obox('stone', p.clone().addScaledVector(out, 0.35).setY(top - 0.55), d, Y, out, [0.18, 0.55, 0.35]);
        G('trim').obox('stone', p.clone().addScaledVector(out, 0.16).setY(top - 1.45), d, Y, out, [0.16, 0.35, 0.16]);
      }
      const yb = top + 1.35, yt = top + 3.45, n = Math.max(1, Math.round(L / 3.75)), P = L / n;
      rail.beam('iron', at(0, yt), at(L, yt), 0.14, 0.14);
      rail.beam('iron', at(0, yb), at(L, yb), 0.12, 0.12);
      for (let i = 0; i <= n; i++) {                                 // the posts and their spear tops
        const s = i * P;
        rail.beam('iron', at(s, top + 1.1), at(s, yt + 0.5), 0.12, 0.12);
        rail.addBuffer('iron', new THREE.ConeGeometry(0.12, 0.6, 4, 1), new THREE.Matrix4().makeTranslation(...at(s, yt + 0.8).toArray()));
        for (const sg of [-1, 1]) rail.beam('iron', at(s, yt + 0.25), at(s + sg * 0.32, yt + 0.55), 0.07, 0.05, { up: out });
      }
      for (let i = 0; i < n; i++) {
        const s0 = i * P;
        for (let s = s0 + 0.3; s < s0 + P - 0.2; s += 0.3) rail.beam('iron', at(s, yt), at(s, yt - 0.55), 0.05, 0.05);   // pickets
        // the two scrolled stems: from the top rail's middle out and down, curling in near the bottom rail
        const pts = [[0.5, 1.0], [0.4, 0.86], [0.24, 0.62], [0.13, 0.36], [0.17, 0.14], [0.3, 0.07], [0.42, 0.14], [0.45, 0.3], [0.38, 0.38]];
        for (const sg of [-1, 1]) for (let k = 0; k < pts.length - 1; k++) {
          const [u0, h0] = pts[k], [u1, h1] = pts[k + 1];
          const sa = s0 + P * (0.5 + sg * (u0 - 0.5)), sb = s0 + P * (0.5 + sg * (u1 - 0.5));
          rail.beam('iron', at(sa, yb + (yt - 0.55 - yb) * h0), at(sb, yb + (yt - 0.55 - yb) * h1), 0.08, 0.06, { up: out });
        }
      }
    }
    // the steep slate roof (a straight-sided pyramid, cut flat at the top, with iron cresting: DATA "steep pyramidal roof
    // with straight sides"), a clock gable on each face
    const r0 = half - 0.5, r1 = 3.6, y0 = top + 1.1, y1 = 112;
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const lo = c.map(([s, t]) => V(xc + s * r0, y0, t * r0)), hi = c.map(([s, t]) => V(xc + s * r1, y1, t * r1));
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, mid = lo[i].clone().add(lo[j]).multiplyScalar(0.5).sub(V(xc, y0, 0)).setY(0).normalize().add(V(0, 0.45, 0)).normalize();
      G('roofs').quad('slate', [lo[i], lo[j], hi[j], hi[i]], [[0, 0], [2 * r0, 0], [r0 + r1, 21], [r0 - r1, 21]], mid);
    }
    G('roofs').quad('slate', hi, [[0, 0], [1, 0], [1, 1], [0, 1]], Y);
    for (let i = 0; i < 4; i++) cresting(hi[i], hi[(i + 1) % 4], y1, 2.0);   // the iron crown (sheets 17-19; the pattern of sheet 28)
    // the clock gables: one on each face, with the dial
    for (const [i, f] of fs.entries()) {
      void i;
      const L = f.L, slope = (y1 - y0) / (r0 - r1);
      const p = (u, v, w) => f.P(u, v, w);
      const g = G('roofs');
      const a = p(L / 2 - 4.6, y0, -0.6), b = p(L / 2 + 4.6, y0, -0.6), apex = p(L / 2, y0 + 14, -0.6);
      g.tri('slate', [a, b, apex], [[0, 0], [9.2, 0], [4.6, 14]], f.N);
      const back = (q) => q.clone().addScaledVector(f.N, -(q.y - y0) / slope - 0.6);
      g.quad('slate', [a, apex, back(apex), back(a)], [[0, 0], [14, 0], [14, 1], [0, 1]], f.T.clone().negate());
      g.quad('slate', [b, back(b), back(apex), apex], [[0, 0], [1, 0], [1, 14], [0, 14]], f.T);
      const fc = p(L / 2, y0 + 6.3, -0.75);
      const dial = new THREE.CircleGeometry(2.6, 32);
      const m = new THREE.Matrix4().makeBasis(f.T, Y, f.N).setPosition(fc);
      G('clock').addBuffer('clock', dial, m);
      G('clock').beam('hands', fc.clone().addScaledVector(f.N, 0.06), fc.clone().addScaledVector(f.N, 0.06).addScaledVector(Y, 1.9), 0.18, 0.05, { up: f.N });
      G('clock').beam('hands', fc.clone().addScaledVector(f.N, 0.07), fc.clone().addScaledVector(f.N, 0.07).addScaledVector(f.T, 1.3), 0.22, 0.05, { up: f.N });
      G('trim').beam('stone', fc.clone().addScaledVector(Y, -3.1).addScaledVector(f.N, 0.05), fc.clone().addScaledVector(Y, -3.1).addScaledVector(f.N, 0.05), 0.1, 0.1);
    }
    // the stair turret on the tower's south side, rising above it to a spire with the weather vane (sheets 17, 21)
    const tx = x0 + 2.4, tz = half + 1.0;
    octShaft('brick', tx, tz, 2.9, base, 107.8);
    octShaft('brick', tx, tz, 3.5, 107.8, 109.6);
    octShaft('stone', tx, tz, 3.8, 109.6, 110.6, G('trim'));
    for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; G('trim').box('stone', [tx + Math.cos(a) * 3.3 - 0.3, 110.6, tz + Math.sin(a) * 3.3 - 0.3], [tx + Math.cos(a) * 3.3 + 0.3, 111.6, tz + Math.sin(a) * 3.3 + 0.3]); }
    spire('slate', tx, tz, 3.2, 110.6, 122.4);
    G('iron').beam('iron', V(tx, 122.4, tz), V(tx, 135.2, tz), 0.15, 0.15);
    G('iron').beam('iron', V(tx - 2.6, 131.5, tz), V(tx + 2.6, 131.5, tz), 0.1, 0.25);   // the vane's arrow
    G('iron').beam('iron', V(tx, 129.4, tz - 1.2), V(tx, 129.4, tz + 1.2), 0.08, 0.08);
    // slit windows up the turret
    for (let v = 20; v < 100; v += 16) G('glass').box('glass', [tx - 3.36, v, tz - 0.3], [tx - 3.2, v + 3.5, tz + 0.3]);
  }

  // ================= the connecting sections (sheets 17, 18, 21; DATA): two-storey units next to the centre, one-storey
  // units next to the end halls; classrooms in front, a corridor behind, the open arcade on the rear line
  const two = (a, b) => [[a, b, 3.8, 15, { lights: 2 }], [a, b, 18.6, 30.2, { lights: 2 }], [a, b, -6.4, -2.4, { lights: 2, hood: false }]];
  const one = (a, b, lights = 2) => [[a, b, 3.8, 15.2, { lights }], [a, b, -6.4, -2.4, { lights, hood: false }]];
  const conn = (zr, kind, ops, bay, porch, gableApex, cupola, chimneys) => {
    const [z0, z1] = zr, tall = kind === 'two';
    const eave = tall ? 32 : 20.4, ridge = tall ? 45 : 33, v0 = Math.min(-9, frontG(z0), frontG(z1)) - 1;
    const rearOps = tall ? ops.filter((o) => o[2] > 16) : [];
    block(D.room, 0, z0, z1, v0, eave, ridge, 'z', { E: ops, W: rearOps.map(([a, b, va, vb, o]) => [a, b, va, vb, o]) }, 'NS');
    if (tall) {                                                    // its outer gable end, above the one-storey unit's roof
      const zo = z1 > 0 ? z1 : z0;
      wallFace(z1 > 0 ? face(D.room, zo, 0, zo) : face(0, zo, D.room, zo), 19, [eave, ridge], []);
    }
    // the crenellated bay window (five lights: DATA) and the cross gable over it
    const [b0, b1] = bay;
    bayFront(0, b0, b1, 3.0, v0, tall ? 33.2 : 20.9, tall ? [[3.8, 15, 5], [18.6, 30.2, 5]] : [[3.8, 15.2, 5]]);
    crossGable(0.02, b0 - 1.5, b1 + 1.5, eave, gableApex, -15, {
      window: tall ? win((b1 - b0) / 2 + 1.5 - 1.6, (b1 - b0) / 2 + 1.5 + 1.6, eave + 5.5, eave + 8.7, { lights: 1, hood: false }) : win((b1 - b0) / 2 + 1.5 - 1.1, (b1 - b0) / 2 + 1.5 + 1.1, eave + 2.0, eave + 5.6, { lights: 1, arch: 'pointed', hood: false }),
    });
    // the entrance porch at the outer end of a two-storey unit (DATA): gabled masonry round a pointed door about 10 ft
    // high, its eaves 11.1 ft and its gable's peak 16.3 ft above the door's sill (sheets 17, 18). up: the sill above the
    // ground in front. The south porch opens at grade into the ground storey (the ground falls away south: sheet 17,
    // its door between the basement windows); the north one stands about 4 ft up, on five splayed steps of about 10 in.
    // (sheet 18). Until 2026-11-25 both stood a storey too high, at the first floor, over steps up to 2 ft high.
    if (porch) {
      const [p0, p1, up] = porch, pw = p1 - p0, x1 = 8, zc = (p0 + p1) / 2, gy = ground(x1 + 2, zc), sill = gy + up;
      const fE = face(x1, p1, x1, p0), fN = face(x1, p0, 0, p0), fS = face(0, p1, x1, p1);
      wallFace(fE, v0, [sill + 11.1, sill + 16.3], [win(pw / 2 - 2.6, pw / 2 + 2.6, sill, sill + 9.9, { lights: 1, arch: 'tudor', door: true })]);
      wallFace(fN, v0, sill + 11.1, []); wallFace(fS, v0, sill + 11.1, []);
      roof(0, x1, p0, p1, sill + 11.1, sill + 16.3, 'x', { o: 0.6, ends: 0.5 });
      const n = Math.max(1, Math.round(up / 0.83)), rise = up / n;
      for (let k = 0; k < n; k++) G('trim').box('stone', [x1 + k * 1.1, gy - 0.5, zc - 3.3 - k * 0.45], [x1 + (k + 1) * 1.1, sill - rise * k, zc + 3.3 + k * 0.45]);
    }
    if (cupola) {                                                  // the slate cupola on the south two-storey ridge (DATA)
      const zc = cupola, xc = D.room / 2;
      G('roofs').box('slate', [xc - 3, ridge - 2, zc - 3], [xc + 3, ridge + 5, zc + 3]);
      for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) G('roofs').box('stone', [xc + dx * 1.01 - (dz ? 2 : 0.1), ridge + 3, zc + dz * 1.01 - (dx ? 2 : 0.1)], [xc + dx * 1.01 + (dz ? 2 : 0.1), ridge + 5.4, zc + dz * 1.01 + (dx ? 2 : 0.1)]);
      spire('slate', xc, zc, 3.4, ridge + 5, ridge + 13.5, 4);
      spire('stone', xc, zc, 0.6, ridge + 13.5, ridge + 16.2, 8);
    }
    for (const z of chimneys) chimney(-6.5, z, ridge - 9, ridge + 3.2);
    // cast-iron cresting along the ridge (DATA: "can still be seen along the ridges of the roofs of the south connecting
    // sections"; sheets 17, 18 draw it on both wings), drawn as posts with a top rail
    cresting(V(D.room / 2, 0, z0 + 0.5), V(D.room / 2, 0, z1 - 0.5), ridge + 0.25);
  };
  conn(Z.s2, 'two', [...two(32.4, 39.6), ...two(47.2, 54.4), ...two(77.6, 84.8), [87.2, 94.8, 18.6, 30.2, { lights: 2 }], [87.2, 94.8, 3.8, 15, { lights: 2 }]], [60.8, 72.8], [85.4, 96.4, 0.15], 45.4, 66.2, [49, 82]);
  conn(Z.s1, 'one', [...one(139.6, 146), ...one(128.4, 132.8, 1), ...one(99.2, 103.6, 1)], [110, 122], null, 33.6, null, [134.5]);
  conn(Z.n2, 'two', [...two(-41.4, -34.2), ...two(-55, -47.4), [-95.8, -88.6, 18.6, 30.2, { lights: 2 }]], [-77.8, -64.2], [-97.6, -86.6, 4.15], 45.4, null, [-56.2, -86]);
  conn(Z.n1, 'one', [...one(-140.6, -131.4, 3), ...one(-106, -101.4, 1)], [-123.1, -110.3], null, 27.8, null, [-128]);

  // the open arcade along the rear (DATA: 301 ft, four-centred arches, eight on the north and nine on the south; diamond
  // iron railings; the basement arches on the south filled with glass brick in 1937), and the corridor behind it
  const arcade = (z0, z1, n, glass, lower) => {
    const x = D.arcade, base = lower ? -16.6 : -4, top = 15.5, L = z1 - z0, bay = L / n;
    const f = face(x, z0, x, z1);
    const holes = [];
    for (let i = 0; i < n; i++) {
      const u0 = i * bay + 0.9, u1 = (i + 1) * bay - 0.9;
      // the heads four-centred as the data pages say, but high: sheet 21 draws them rising about 4 1/2 ft from the springing
      // (3 1/2 below), which is why the photographs read them as pointed (2026-12-03, I-102; until then 2.2 ft, too flat)
      holes.push(win(u0, u1, 2.0, 13.4, { lights: 1, arch: 'tudor', hood: true, sill: false, open: true, rise: 4.4 }));   // open (2026-12-03: the corridor is drawn)
      if (lower) holes.push(win(u0, u1, base + 0.6, -3.0, { lights: 1, arch: 'tudor', hood: false, sill: false, glassBrick: glass, rise: 3.6 }));
    }
    // the openings show the corridor above (2026-12-03; until then a dark fill) and glass brick or dark below
    wallFace(f, base, top, holes, { back: 'brick', reveal: 'stone' });
    band(f, 1.3, 2.0, 0.3);
    band(f, top - 0.5, top + 0.2, 0.35);
    for (let i = 0; i < n; i++) {                                     // the railings across the upper arches
      const za = z0 + i * bay + 1.0, zb = z0 + (i + 1) * bay - 1.0;
      G('iron').beam('iron', V(x + 0.4, 5.2, za), V(x + 0.4, 5.2, zb), 0.12, 0.12);
      G('iron').beam('iron', V(x + 0.4, 2.2, za), V(x + 0.4, 2.2, zb), 0.12, 0.12);
      for (let k = 0; k < 6; k++) {
        const a = za + (zb - za) * k / 6, b = za + (zb - za) * (k + 1) / 6;
        G('iron').beam('iron', V(x + 0.4, 2.2, a), V(x + 0.4, 5.2, b), 0.06, 0.06);
        G('iron').beam('iron', V(x + 0.4, 5.2, a), V(x + 0.4, 2.2, b), 0.06, 0.06);
      }
    }
    // the corridor's flat roof (behind a stone coping), and its floor at the first-floor level
    G('roofs').box('slate', [x, top - 0.3, z0], [D.room, top + 0.1, z1]);
    G('walls').box('brickIn', [x + 0.3, -0.9, z0], [D.room, 0, z1]);
    if (lower) G('walls').box('brickIn', [x + 0.3, -16.6, z0], [D.room, -15.9, z1]);
  };
  arcade(Z.s2[0], Z.s1[1], 9, true, true);          // the south: the basement arches stand clear (sheet 21)
  arcade(Z.n1[0], Z.n2[1], 8, false, false);        // the north: the ground near the floor (sheet 20)

  // ================= Commencement Hall (sheets 5, 17, 21, 22, 24; DATA: completed 1871; the stained-glass windows; a
  // front vestibule c. 1924; the stair turret at its south-east corner, square below and octagonal above). Sheet 5 (plan)
  // and sheet 22 (south side) agree: the hall runs 109'-8" from its front to its west gable, its side walls in six bays of
  // about 15 ft between buttresses, the turret's 9 ft at the front (2026-12-02; it was 13 ft short at the rear).
  {
    const [z0, z1] = Z.hall, x0 = D.hallRear, x1 = D.hallFront, v0 = -17.4, eave = 18.4, apex = 42;
    // the six bays (centres, rear to front; sheet 22 and sheet 5 averaged) and the buttresses between them
    const WX = [-97.5, -81.8, -67.2, -52.4, -37.1, -22.0], BX = [-89.2, -74.4, -60.0, -44.7, -29.5, -14.5];
    // the windows: three pointed lights in a square frame, a stone transom of three carved panels (a shield between two
    // linenfold panels) about two-thirds down (sheet 27 J); the rear bay's outer upper lights are blind (sheet 22: the
    // platform's end of the hall)
    const big = (c, o = {}) => [c - 4.4, c + 4.4, -11.4, 14.6, { lights: 3, head: 'pointed', panel: [-3.6, 1.0], ...o }];
    const S = WX.map((c, i) => big(c, i === 0 ? { blind: [0, 2] } : {}));
    S.push([-6.9, -0.9, -2.4, 13.3, { open: true, hood: false, lights: 1 }]);      // into the turret's stair (sheets 5, 7), hidden by the turret outside
    // the north side, west of the arcade (sheet 5; sheet 24, section B-B, draws the two westmost bays): the rear bay as on
    // the south; the next has the gabled porch of the north door below its window (the window stops above the porch); then
    // two plain bays
    // (2026-12-03) and east of the arcade's wall, the doorway from the arcade into the hall (sheet 5: the hall's floor some
    // steps down)
    const N = [big(-97.5, { blind: [0, 2] }), [-86.2, -77.4, -2.4, 14.6, { lights: 3, head: 'pointed' }], big(-67.2), big(-52.4),
      [-39.7, -34.9, 0, 8.6, { lights: 1, arch: 'tudor', open: true, hood: false }]];
    // the west gable (sheet 21): a tall pointed window of three lights between two pointed lancets, a traceried rose (a
    // cusped circle) in the gable, a small pointed window low at the north end
    // (DATA: "bricked up above the first-floor level"; sheet 21 draws glass only in the lowest 7 1/2 ft; 2026-12-31)
    const W = [[168.2, 176.3, -11.0, 20.4, { lights: 3, arch: 'pointed', bricked: -3.4, mtop: 12.2 }], [162.0, 166.1, -11.0, 14.6, { lights: 1, arch: 'pointed', bricked: -3.4 }],
      [178.4, 182.6, -11.0, 14.6, { lights: 1, arch: 'pointed', bricked: -3.4 }], [155.9, 158.3, -7.4, -2.7, { lights: 1, arch: 'pointed', hood: false }]];
    block(x0, x1, z0, z1, v0, eave, apex, 'x', {
      E: [[164.73, 179.93, 3.9, 26.2, { lights: 5, arch: 'pointed', mtop: 16.4 }], [185.3, 187.4, -11.3, -6.6, { lights: 1, arch: 'pointed' }], [157.25, 159.35, -11.3, -6.6, { lights: 1, arch: 'pointed' }]],   // sheet 17 (2026-12-31)
      W, S, N,
    }, '', { back: 'plaster', table: false });                     // (no water table: sheets 17, 21, 22)
    // the west gable's rose (sheet 21: a circle
    // about 6 ft across, cusped inside, its centre 32 ft above the floor)
    const rose = (x, v, z, r, sgn) => {
      const m = (dz, dv) => new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x + sgn * 0.15, v + dv, z + dz);
      G('trim').addBuffer('stone', new THREE.TorusGeometry(r, 0.32, 6, 24), m(0, 0));
      if (HI) for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; G('trim').addBuffer('stone', new THREE.TorusGeometry(r * 0.38, 0.14, 5, 16), m(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42)); }
      G('glass').addBuffer('glass', new THREE.CircleGeometry(r, 24), new THREE.Matrix4().makeRotationY(sgn * Math.PI / 2).setPosition(x + sgn * 0.04, v, z));
    };
    // the great window's tracery (sheet 17; PHOTO 6; "culminating in Decorated Gothic tracery", DATA; 2026-12-31): five pointed
    // lights, a larger arch over each outer pair, and over the middle light a wheel of eight lobes round a quatrefoil
    {
      const at = (u, v) => V(x1 - 0.42, v, 172.33 - u), line = (pts, w = 0.2) => { for (let i = 0; i < pts.length - 1; i++) G('trim').beam('stone', at(...pts[i]), at(...pts[i + 1]), 0.3, w, { up: V(0, 0, 1) }); };
      const arc = (c, half, spring, apex, n = HI ? 7 : 3) => pointedArc(half, spring, apex, n).map(([u, v]) => [u + c, v]);
      const ring = (u, v, rad, n, w) => line(Array.from({ length: n + 1 }, (_, i) => [u + rad * Math.cos(2 * Math.PI * i / n), v + rad * Math.sin(2 * Math.PI * i / n)]), w);
      for (let i = -2; i <= 2; i++) line(arc(i * 3.04, 1.52, 15.6, 17.6));
      for (const s of [1, -1]) {
        line(arc(s * 4.56, 3.04, 15.9, 21.2), 0.26);
        if (HI) { ring(s * 4.56, 18.8, 0.95, 12, 0.14); line([[s * 1.52, 16.4], [s * 1.3, 18.6], [s * 1.7, 19.9]], 0.24); line([[s * 4.56, 21.2], [s * 3.6, 22.8]], 0.2); }
      }
      ring(0, 22.4, 2.95, 24, 0.28); ring(0, 22.4, 1.0, 12, 0.2);
      if (HI) {
        for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; ring(1.98 * Math.cos(a), 22.4 + 1.98 * Math.sin(a), 0.78, 10, 0.12); }
        for (let k = 0; k < 4; k++) ring(0.42 * Math.cos(k * Math.PI / 2), 22.4 + 0.42 * Math.sin(k * Math.PI / 2), 0.36, 8, 0.1);
      }
    }
    rose(x0, 32.1, 172.1, 3.0, -1);
    // the west windows' tracery, before their brick (sheet 21): pointed heads to the lights, a tall lobe over each pair
    {
      const line = (c, pts) => { for (let i = 0; i < pts.length - 1; i++) G('trim').beam('stone', V(x0 + 0.5, pts[i][1], c + pts[i][0]), V(x0 + 0.5, pts[i + 1][1], c + pts[i + 1][0]), 0.24, 0.18, { up: V(0, 0, 1) }); };
      const n = HI ? 6 : 3;
      for (const k of [-1, 0, 1]) line(172.25 + k * 2.7, pointedArc(1.35, 11.2, 13.0, n));
      for (const k of [-1, 1]) line(172.25 + k * 1.35, pointedArc(1.35, 13.2, 16.6, n));
      for (const c of [164.05, 180.5]) line(c, pointedArc(2.05, 9.4, 11.4, n));
    }
    // buttresses at the front corners, the rear corners (sheet 21: a set-off about 2 ft below the floor and one at the
    // eaves) and along the sides between the bays
    for (const [x, z] of [[x1 + 0.9, z0 + 0.6], [x1 + 0.9, z1 - 0.6]]) {
      G('walls').box('brick', [x - 0.9, v0, z - 1.2], [x + 1.2, eave + 2, z + 1.2]);
      G('trim').box('stone', [x - 0.9, eave + 2, z - 1.3], [x + 1.3, eave + 2.6, z + 1.3]);
    }
    for (const z of [z0 + 1.3, z1 - 1.3]) {
      G('walls').box('brick', [x0 - 2.4, v0, z - 1.3], [x0, -2, z + 1.3]);
      G('walls').box('brick', [x0 - 1.4, -2, z - 1.1], [x0, eave + 1.5, z + 1.1]);
      G('trim').box('stone', [x0 - 2.5, -2.4, z - 1.4], [x0, -2, z + 1.4]);
      G('trim').box('stone', [x0 - 1.5, eave + 1.5, z - 1.2], [x0, eave + 2.0, z + 1.2]);
    }
    for (const x of [...BX, x0 + 1.0]) for (const [z, s] of [[z1, 1], [z0, -1]]) {
      if (s < 0 && x > D.arcade - 1) continue;                      // the arcade and the south wing join the north side there
      G('walls').box('brick', [x - 0.9, v0, Math.min(z, z + s * 2.2)], [x + 0.9, eave - 2, Math.max(z, z + s * 2.2)]);
      G('trim').box('stone', [x - 1.0, eave - 2, Math.min(z, z + s * 2.3)], [x + 1.0, eave - 1.4, Math.max(z, z + s * 2.3)]);
    }
    // the gabled porch of the north door (sheet 5: about 10 by 8 ft; sheet 24: a pointed door under a steep gable, the
    // window above it stopping short): its height and the door's GUESS, from the section's small drawing
    {
      const za = z0 - 7.8, xa = -86.9, xb = -76.7, g0 = ground(-81.8, za - 2), eaveP = g0 + 8.5, apexP = g0 + 13.0;
      const fN = face(xb, za, xa, za), fE = face(xb, z0, xb, za), fW = face(xa, za, xa, z0);
      wallFace(fN, g0 - 0.6, [eaveP, apexP], [win(fN.L / 2 - 1.8, fN.L / 2 + 1.8, g0, g0 + 7.2, { lights: 1, arch: 'pointed', door: true })]);
      wallFace(fE, g0 - 0.6, eaveP, []); wallFace(fW, g0 - 0.6, eaveP, []);
      roof(xa, xb, za, z0, eaveP, apexP, 'z', { o: 0.5, ends: 0.4 });
    }
    // the gables' finials (sheets 17, 21: a gabled pinnacle on each apex)
    pinnacle(x1, apex + 0.4, 172.3, 4.2);
    pinnacle(x0, apex + 0.4, 172.1, 6.8);
    // the vestibule (c. 1924; sheets 5, 17, 22; PHOTO 6; redrawn 2026-12-31: it had been given a gable): a front wall 2 ft thick
    // under a flat parapet that steps up over a stone tablet, buttressed below, a low gabled roof behind it, a pointed doorway
    // under a broad stone label and an iron lamp each side
    {
      const xa = x1, xm = x1 + 8.2, xb = x1 + 10.3, zc = 172.33, sill = -14.5;
      const fE = face(xb, zc + 7.5, xb, zc - 7.5), u = (o) => 7.5 + o;
      const prof = [[0, v0], [15, v0], [15, 2.0], [u(2.9), 2.0], [u(2.9), 3.4], [u(-2.9), 3.4], [u(-2.9), 2.0], [0, 2.0]];
      const door = win(u(-2.9), u(2.9), sill, -4.7, { lights: 1, arch: 'pointed', door: true, hood: false, gw: 1.0 });
      slab(G('walls'), { front: 'brick', side: 'brick', hole: 'stone' }, fE.P, prof, { holes: [door.poly.slice().reverse()], w0: 0, w1: 2.1 });
      door.fill(fE); walls.push(fE);
      // the pair of doors: two panels a leaf, a fan light over them (PHOTO 6, 21)
      const P = fE.P, tr = G('trim');
      for (const s of [1, -1]) for (const [va, vb] of [[sill + 0.9, sill + 2.7], [sill + 3.2, sill + 6.1]]) slab(tr, { front: 'iron' }, P, rect(u(s * 1.4 - 0.95), u(s * 1.4 + 0.95), va, vb), { w0: 0.94, w1: 1.0, holes: [rect(u(s * 1.4 - 0.85), u(s * 1.4 + 0.85), va + 0.1, vb - 0.1).slice().reverse()] });
      G('glass').face('glass', [[u(-2.6), -7.7], [u(2.6), -7.7], ...pointedArc(2.6, -7.6, -5.0, 8).map(([a, b]) => [u(a), b])], [], (q) => P(q[0], q[1], 0.95), fE.N, (q) => q);
      slab(tr, { front: 'door' }, P, rect(u(-2.9), u(2.9), -8.1, -7.7), { w0: 0.85, w1: 1.0 });
      for (const a of [0.2, 0.36, 0.5, 0.64, 0.8]) { const c = Math.cos(Math.PI * a), d = Math.sin(Math.PI * a); tr.beam('door', P(u(0.5 * c), -7.7 + 0.5 * d, 0.9), P(u(2.35 * c), -7.7 + 2.5 * d * (0.86 + 0.14 * d), 0.9), 0.08, 0.1); }
      // the stone arch and its label, stopped on corbels
      for (const [h0, h1, a0, a1, w] of [[2.9, 3.9, -4.7, -3.7, 0.12], [4.6, 5.5, -2.9, -1.8, 0.4]]) {
        const inn = pointedArc(h0, -8.0, a0, 10).map(([a, b]) => [u(a), b]), out = pointedArc(h1, -8.0, a1, 10).map(([a, b]) => [u(a), b]);
        slab(tr, { front: 'stone' }, P, [[u(h0), -8.4], [u(h1), -8.4], ...out, [u(-h1), -8.4], [u(-h0), -8.4], ...inn.slice().reverse()], { w0: -w, w1: 0.1 });
      }
      for (const s of [1, -1]) {
        slab(tr, { front: 'stone' }, P, rect(u(s * 5.6 - 1.0), u(s * 5.6 + 1.0), -9.0, -8.4), { w0: -0.5, w1: 0.1 });
        slab(tr, { front: 'stone' }, P, rect(u(s * 3.4 - 0.5), u(s * 3.4 + 0.5), sill, -8.4), { w0: -0.12, w1: 0.1 });
        // the buttress each side, its sloped top at -2.8 to -1.3
        const f2 = s > 0 ? face(xm, zc + 7.5, xb, zc + 7.5) : face(xb, zc - 7.5, xm, zc - 7.5);
        G('walls').box('brick', [xm, v0, Math.min(zc + s * 7.5, zc + s * 8.76)], [xb, -2.8, Math.max(zc + s * 7.5, zc + s * 8.76)]);
        const zi = zc + s * 7.5, zo = zc + s * 8.95, z2 = zc + s * 7.4;
        slab(tr, { front: 'stone' }, frameP(V(xb + 0.05, 0, 0), V(0, 0, 1), Y, V(-1, 0, 0)), [[zo, -2.9], [z2, -2.9], [z2, -1.2], [zi, -1.2]], { w0: 0, w1: 2.2 });
        void f2;
        // the lamps: a fluted post on a block, a white globe
        const zl = zc + s * 4.95, xl = xb + 1.1;
        G('trim').box('stone', [xl - 0.9, v0, zl - 0.9], [xl + 0.9, sill + 0.35, zl + 0.9]);
        G('lamps').addBuffer('iron', new THREE.CylinderGeometry(0.17, 0.3, 4.9, 10, 1), new THREE.Matrix4().makeTranslation(xl, sill + 0.3 + 2.45, zl));
        G('lamps').addBuffer('iron', new THREE.CylinderGeometry(0.3, 0.2, 0.3, 10, 1), new THREE.Matrix4().makeTranslation(xl, sill + 5.3, zl));
        G('lamps').addBuffer('sash', new THREE.SphereGeometry(0.52, 16, 12), new THREE.Matrix4().makeTranslation(xl, sill + 5.85, zl));
      }
      G('trim').box('stone', [xb - 0.6, v0, zc - 4.0], [xb + 1.9, sill, zc + 4.0]);           // the sill step
      // the parapet's coping, and the tablet ("COMMENCEMENT HALL / A.D. 1871", sheet 17; PHOTO 6)
      for (const [a, b, v] of [[-7.85, -2.9, 2.0], [2.9, 7.85, 2.0], [-3.1, 3.1, 3.4]]) slab(tr, { front: 'stone' }, P, rect(u(a), u(b), v - 0.35, v + 0.12), { w0: -0.25, w1: 2.2 });
      slab(tr, { front: 'stone' }, P, rect(u(-2.1), u(2.1), -0.9, 2.5), { w0: -0.12, w1: 0.1 });
      {
        const c = document.createElement('canvas'); c.width = 384; c.height = 300;
        const g = c.getContext('2d'); g.fillStyle = '#e6d9bd'; g.fillRect(0, 0, 384, 300); g.strokeStyle = g.fillStyle = '#54452f'; g.lineWidth = 5; g.strokeRect(10, 10, 364, 280);
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 42px serif';
        [...'COMMENCEMENT'].forEach((ch, i) => { const a = -0.62 + 1.24 * i / 11; g.save(); g.translate(192 + Math.sin(a) * 270, 350 - Math.cos(a) * 270); g.rotate(a); g.fillText(ch, 0, 0); g.restore(); });
        g.fillText('+ HALL +', 192, 172); g.font = 'bold 34px serif'; g.fillText('A.D. 1871', 192, 236);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
        M.tablet = std({ map: t, roughness: 0.85 });
        tr.quad('tablet', [P(u(-1.85), -0.65, -0.14), P(u(1.85), -0.65, -0.14), P(u(1.85), 2.25, -0.14), P(u(-1.85), 2.25, -0.14)], [[0, 0], [1, 0], [1, 1], [0, 1]], fE.N);
      }
      // behind the front wall: the side walls, a small round window in each (sheet 22: four lobes), the low roof
      const fN = face(xm, zc - 7.5, xa, zc - 7.5), fS = face(xa, zc + 7.5, xm, zc + 7.5);
      for (const f of [fN, fS]) {
        wallFace(f, v0, -2.4, []);
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, q = f.P(4.1 + 0.55 * Math.cos(a), -6.6 + 0.55 * Math.sin(a), 0), m = new THREE.Matrix4().makeRotationY(f.N.z > 0 ? 0 : Math.PI);
          G('trim').addBuffer('stone', new THREE.TorusGeometry(0.62, 0.16, 6, 14), m.clone().setPosition(q)); G('glass').addBuffer('glass', new THREE.CircleGeometry(0.6, 14), m.clone().setPosition(q.clone().addScaledVector(f.N, 0.03 + 0.004 * k))); }
      }
      roof(xa, xm, zc - 7.5, zc + 7.5, -2.4, 1.2, 'x', { o: 0.5, ends: 0 });
    }
    // the stair turret (sheets 5, 17, 21, 22; redrawn 2026-12-31: it had stood flush with the front, square to 35 ft): 8 ft square and
    // 4 ft back from the front, a stringcourse at 9.7 ft; from 13.5 an octagon, its corners broached in stone, with a cross-shaped slit in
    // each face, a stringcourse at 35, a cornice at 41, and a dome of ogee outline with a finial
    {
      const [ta, tb] = Z.turret, xa = x1 - 12, xb = x1 - 4, xc = (xa + xb) / 2, zc = 197.0, R = 4.1 / Math.cos(Math.PI / 8), g = G('trim');
      const fE = face(xb, tb, xb, z1 - 0.2), fS = face(xa, tb, xb, tb), fW = face(xa, z1 - 0.2, xa, tb);
      void ta;
      for (const [f, w] of [[fE, 1], [fS, 1], [fW, 0]]) wallFace(f, v0, 13.5, w ? [win(f.L / 2 - 0.85, f.L / 2 + 0.85, 2.6, 7.4, { lights: 1, hood: false, head: null, gw: 0.3 })] : [], { t: 0.2 });
      for (const f of [fE, fS]) slab(g, { front: 'stone' }, f.P, rect(f.L / 2 - 1.35, f.L / 2 + 1.35, 7.4, 8.1), { w0: -0.15, w1: 0.2 });
      g.box('stone', [xa - 0.35, 9.2, z1 - 0.2], [xb + 0.35, 9.9, tb + 0.35]);
      octShaft('brick', xc, zc, R, 13.4, 41);
      for (const sx of [1, -1]) {                                      // the broaches over the outer corners
        const c = V(xc + sx * 4.0, 13.5, tb), a = V(xc + sx * 4.0, 13.5, tb - 2.4), b = V(xc + sx * 1.6, 13.5, tb), a2 = a.clone().setY(15.1), b2 = b.clone().setY(15.1);
        for (const [p, q, t] of [[c, a2, b2], [c, a, a2], [c, b, b2]]) { const n = q.clone().sub(p).cross(t.clone().sub(p)).normalize(); if (n.dot(V(sx, 1, 1)) < 0) n.negate(); g.tri('stone', [p, q, t], [[0, 0], [2.4, 0], [2.4, 1.6]], n); }
      }
      for (let k = 0; k < 8; k++) {                                    // the cross slits
        const a = k * Math.PI / 4, n = V(Math.cos(a), 0, Math.sin(a)), t = V(-Math.sin(a), 0, Math.cos(a)), c = V(xc, 0, zc).addScaledVector(n, 4.1);
        G('glass').obox('glass', c.clone().setY(28.3), t, Y, n, [0.36, 3.5, 0.04]); G('glass').obox('glass', c.clone().setY(29.4), t, Y, n, [1.05, 0.33, 0.05]);
      }
      octShaft('stone', xc, zc, R + 0.4, 34.9, 35.4, g); octShaft('stone', xc, zc, R + 0.4, 40.8, 41.4, g);
      const dome = new THREE.LatheGeometry([[4.35, 0], [4.25, 1.2], [3.75, 2.5], [2.8, 3.6], [1.7, 4.5], [0.95, 5.2], [0.5, 5.9], [0.3, 6.4], [0, 6.4]].map(([a, b]) => new THREE.Vector2(a, b)), 8).rotateY(Math.PI / 8).toNonIndexed();
      inFeet(dome, 27, 9).computeVertexNormals();
      G('roofs').addBuffer('slate', dome, new THREE.Matrix4().makeTranslation(xc, 41.4, zc));
      g.box('stone', [xc - 0.45, 47.6, zc - 0.45], [xc + 0.45, 47.9, zc + 0.45]); g.box('stone', [xc - 0.18, 47.5, zc - 0.18], [xc + 0.18, 49.8, zc + 0.18]);
      g.box('stone', [xc - 0.7, 48.7, zc - 0.18], [xc + 0.7, 49.1, zc + 0.18]); g.box('stone', [xc - 0.18, 48.7, zc - 0.7], [xc + 0.18, 49.1, zc + 0.7]);
    }
  }

  // ================= Oglebay Hall (1911-12, Edward Bates Franzheim; DATA: Tudor Gothic, the windows carved of buff
  // sandstone). Rebuilt 2026-12-02 from the first-floor plan (sheet 6) and the north, rear and south elevations (sheets 19,
  // 20; sheet 25, section C-C, draws the south side): the front part 64'-7" wide and about 49 ft deep; behind it the
  // rear part, 53 ft wide (its south wall in line with the front part's, its north wall 11 1/2 ft in), to 115 ft from the
  // front; the square tower in the angle on the north. The roofs rise from every eave to a flat top (all four elevations
  // show a level top line), with gables: the great window's on the front, one over each side of the front part (the north
  // one over the window wall), one on each side of the rear part, and the west gable over the rear window wall; the parts
  // between are battlemented. (Before: a T, the front bar with a north-south ridge and a narrower stem set in 8 ft each
  // side, to 121.6 ft, its north, south and west sides drawn roughly.)
  {
    const [z0, z1] = Z.og, v0 = frontG(-183) - 0.8, eave = 31.4, top = 43.5;
    const zOf = (qx) => -150.5 - (qx - 2100) / 12.5;                  // sheet 18's quarter-size x to z
    const xm = D.ogBar, xr = D.ogRear, zn = D.ogNorth, v0r = -9;
    // the window walls (sheet 27 K: seven lights, four tiers of panes with a band of carved shields across the middle)
    const wall7 = (a, b, va, vb) => [a, b, va, vb, { lights: 7, head: null, rows: [0.27, 0.72].map((k) => va + (vb - va) * k), panel: [va + (vb - va) * 0.45, va + (vb - va) * 0.56], panelN: 7 }];
    const front = block(xm, D.ogFront, z0, z1, v0, eave, eave, 'z', {
      E: [[zOf(2220), zOf(2130), 4.8, 13.6, { lights: 2 }], [zOf(2220), zOf(2130), 17.6, 26.4, { lights: 2 }],
        [zOf(2690), zOf(2600), 4.8, 13.6, { lights: 2 }], [zOf(2690), zOf(2600), 17.6, 26.4, { lights: 2 }],
        [zOf(2880), zOf(2740), 19.5, 27, { lights: 3 }], [zOf(2860), zOf(2745), 3.5, 15.2, { lights: 3 }]],
      // sheet 19: the corner part's two windows, the window wall under its gable, the basement windows below it
      N: [[-9.2, -19.3, 17.2, 24.6, { lights: 3 }], [-7.8, -18.9, 2.4, 12.3, { lights: 4 }], wall7(-26.3, -47.7, 2, 25.8),
        [-26.8, -34.2, -6.2, -1.7, { lights: 2, hood: false }], [-39.6, -47.0, -6.2, -1.7, { lights: 2, hood: false }]],
      // sheet 25: under the south gable a pointed window of three lights, a smaller window below it over the corridor's roof
      S: [[-36.2, -44.8, 22.4, 30.6, { lights: 3, arch: 'pointed' }], [-36.2, -44.8, 13.8, 17.4, { lights: 3, hood: false }]],
    }, 'W');
    const rear = block(xr, xm, zn, z1, v0r, eave, eave, 'x', {
      // sheet 19, east to west: the north door (down to the ground, under a two-light window), the gable's four-light
      // window over two pairs, the west bay's two windows
      N: [[-63.3, -70.3, 15.6, 23.8, { lights: 2 }], [-64.0, -70.7, -2.0, 8.6, { lights: 1, arch: 'tudor', door: true }],
        [-79.4, -96.6, 15.2, 26.3, { lights: 4 }], [-79.0, -86.3, 2.4, 11.0, { lights: 2 }], [-89.6, -97.0, 2.4, 11.0, { lights: 2 }],
        [-104.9, -111.8, 15.6, 23.8, { lights: 2 }], [-104.9, -111.8, 2.4, 11.0, { lights: 2 }]],
      // sheet 25, west to east: the west bay's pair; the gable's four lights over two pairs; five lights over five, with
      // two basement windows
      S: [[-104.4, -111.7, 15.2, 24.3, { lights: 2 }], [-104.4, -111.7, 2.4, 11.0, { lights: 2 }],
        [-78.9, -96.2, 14.7, 26.5, { lights: 4 }], [-88.9, -96.2, 2.4, 11.5, { lights: 2 }], [-78.5, -85.8, 2.4, 11.5, { lights: 2 }],
        [-52.6, -69.9, 15.2, 24.3, { lights: 5 }], [-52.6, -69.9, 2.4, 11.5, { lights: 5 }],
        [-53.4, -60.4, -5.8, -1.2, { lights: 2, hood: false }], [-61.8, -68.6, -5.8, -1.2, { lights: 2, hood: false }]],
      // sheet 20: the rear window wall (as sheet 27 K) under the west gable
      W: [wall7(-187.9, -166.4, 2, 27)],
    }, 'E');
    deckRoof(xm, D.ogFront, z0, z1, eave, top);
    deckRoof(xr, xm, zn, z1, eave, top);
    // the gables
    const ga = zOf(2545), gb = zOf(2245);
    crossGable(0.6, ga, gb, eave, 46.2, -27, { base: v0, t: 0.6, window: win(1.6, gb - ga - 1.6, 19, 36.6, { lights: 4, arch: 'tudor', gw: 0.3 }) });
    sideGable('N', z0, -49.4, -22.5, eave, 45, 16, [-32.5, -41.1, 30.0, 36.1, { lights: 3, hood: false }]);
    sideGable('S', z1, -49.4, -22.5, eave, 45.2, 16, null);
    sideGable('N', zn, -101.2, -74.0, eave, 44, 15, [-85.1, -90.9, 30.0, 35.7, { lights: 2, hood: false }]);
    sideGable('S', z1, -100.3, -74.6, eave, 43.5, 15, [-84.8, -89.8, 29.7, 35.6, { lights: 2, hood: false }]);
    sideGable('W', xr, -191.05, -163.25, eave, 45.7, 15, [-181.3, -173.0, 31.2, 37.9, { lights: 3, hood: false }]);
    // battlements on the parts between the gables (sheets 18, 19, 20, 25)
    const fE = face(D.ogFront, z1, D.ogFront, z0);
    battlements(fE, uOf(fE, 0, zOf(2160)), uOf(fE, 0, zOf(2290)), eave + 0.4, { h: 1.6, w: 1.6, gap: 1.6 });
    battlements(fE, uOf(fE, 0, zOf(2620)), uOf(fE, 0, zOf(2770)), eave + 0.4, { h: 1.6, w: 1.6, gap: 1.6 });
    const crenel = (f, a, b, isX) => { const ua = isX ? uOf(f, a, f.z0) : uOf(f, f.x0, a), ub = isX ? uOf(f, b, f.z0) : uOf(f, f.x0, b); battlements(f, Math.min(ua, ub), Math.max(ua, ub), eave + 0.4, { h: 1.6, w: 1.6, gap: 1.6 }); };
    crenel(front.N, -0.5, -22.5, true); crenel(front.S, -0.5, -22.5, true);
    crenel(rear.N, -60, -74, true); crenel(rear.N, -101.2, -115.2, true);
    crenel(rear.S, -49.4, -74.6, true); crenel(rear.S, -100.3, -115.2, true);
    crenel(rear.W, zn, -191.05, false); crenel(rear.W, -163.25, z1, false);
    // the corner turrets at the front (octagonal, with pinnacles)
    for (const z of [z1 + 0.4, z0 - 0.4]) {
      octShaft('brick', 0.6, z, 1.4, v0, 45.5);
      octShaft('stone', 0.6, z, 1.6, 45.5, 46.2, G('trim'));
      spire('stone', 0.6, z, 1.3, 46.2, 49.4);
    }
    // buttresses with two set-offs (sheet 25: "Buttress cap - Oglebay Hall") at the rear part's corners and between its bays
    const butt = (x, z, nx, nz) => {
      const w = 1.1, a = V(x, 0, z), n = V(nx, 0, nz), t = V(-nz, 0, nx);
      const at = (o, h0, h1, d) => G('walls').obox('brick', a.clone().addScaledVector(n, d / 2).setY((h0 + h1) / 2), n, Y, t, [d / 2, (h1 - h0) / 2, w]);
      at(0, v0r, 12, 2.4); at(0, 12, 24, 1.6); at(0, 24, eave - 0.6, 0.9);
      for (const [h, d] of [[12, 2.5], [24, 1.7], [eave - 0.6, 1.0]]) G('trim').obox('stone', a.clone().addScaledVector(n, d / 2).setY(h + 0.15), n, Y, t, [d / 2, 0.18, w + 0.08]);
    };
    for (const x of [xr + 0.6, -74.0, -101.2]) { butt(x, zn, 0, -1); butt(x, z1, 0, 1); }
    for (const z of [zn + 0.6, -191.05, -163.25, z1 - 0.6]) butt(xr, z, -1, 0);
    // the porch with its crenellated top below the front gable
    {
      const pa = zOf(2490), pb = zOf(2300), xb = 8;
      const fE = face(xb, pb, xb, pa), fN = face(xb, pa, 0.6, pa), fS = face(0.6, pb, xb, pb);
      wallFace(fE, v0, 16.6, [win((pb - pa) / 2 - 2.7, (pb - pa) / 2 + 2.7, 2.6, 11.8, { lights: 1, arch: 'tudor', door: true })]);
      wallFace(fN, v0, 16.6, []); wallFace(fS, v0, 16.6, []);
      battlements(fE, 0, pb - pa, 16.6, { h: 1.2 });
      G('roofs').box('slate', [0.6, 16.4, pa], [xb, 16.8, pb]);
      for (let k = 0; k < 4; k++) G('trim').box('stone', [xb + k * 1.1, v0 - 0.4, (pa + pb) / 2 - 4 - k * 0.3], [xb + (k + 1) * 1.1, 2.6 - k * (2.6 - v0) / 4, (pa + pb) / 2 + 4 + k * 0.3]);
      // the name over the door: "OGLEBAY HALL / AGRICULTURE" (sheet 18): a stone panel
      G('trim').box('stone', [xb, 13.2, (pa + pb) / 2 - 3.2], [xb + 0.15, 15.4, (pa + pb) / 2 + 3.2]);
    }
    // the north door's steps down (sheet 6: an outside stair at the north door)
    for (let k = 0; k < 4; k++) G('trim').box('stone', [-70.9, -2.6 - k * 0.6, zn - 1.0 - k * 1.0], [-63.8, -2.0 - k * 0.6, zn - k * 1.0]);
    // the square crenellated tower in the angle on the north (sheets 6, 19, 20: about 10 1/2 by 11 1/2 ft, to 56 ft and its
    // battlements)
    {
      const za = -213.4, zb = -202.0, xa = -58.8, xb = -48.2, b0 = frontG(-205) - 1.5;
      const fs = [face(xb, zb, xb, za), face(xa, za, xa, zb), face(xb, za, xa, za), face(xa, zb, xb, zb)];
      for (const f of fs) wallFace(f, b0, 56, [win(f.L / 2 - 0.9, f.L / 2 + 0.9, 36, 42, { lights: 1, hood: false })]);
      G('trim').box('stone', [xa - 0.5, 56, za - 0.5], [xb + 0.5, 57, zb + 0.5]);
      for (const f of fs) battlements(f, 0, f.L, 57.2, { h: 2.2, w: 2.6, gap: 2.0, t: 1.6 });
      G('roofs').box('slate', [xa + 1.5, 56.4, za + 1.5], [xb - 1.5, 56.8, zb - 1.5]);
    }
  }

  // ================= the grounds: lawn, walks to the doors, a few of the campus's trees (GUESS, from the site plan's
  // trees, sheet 2, not placed one by one)
  let land;
  {
    const axis = (lo, hi, step) => { const a = []; for (let v = -1100; v < lo; v += 40) a.push(v); for (let v = lo; v < hi; v += step) a.push(v); for (let v = hi; v <= 1100; v += 40) a.push(v); return a; };
    const xs = axis(-260, 200, 4), zs = axis(-330, 330, 4);
    const pos = [], uv = [], idx = [];
    for (const z of zs) for (const x of xs) { pos.push(x, ground(x, z), z); uv.push(x, -z); }
    const n = xs.length;
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    land = new THREE.Mesh(geo, M.grass);
    land.name = 'ground';
    land.receiveShadow = true;
    land.userData.noPrint = true;
    root.add(land);
    // walks from the lawn to the central steps and the two porches
    const walk = G('walk');
    for (const [z, w] of [[0, 9], [91, 6], [-92, 6], [172.3, 8], [-174.1, 8]]) {
      for (let x = 12; x < 95; x += 3) walk.quad('walk', [V(x, ground(x, z - w / 2) + 0.08, z - w / 2), V(x + 3, ground(x + 3, z - w / 2) + 0.08, z - w / 2), V(x + 3, ground(x + 3, z + w / 2) + 0.08, z + w / 2), V(x, ground(x, z + w / 2) + 0.08, z + w / 2)],
        [[x, z - w / 2], [x + 3, z - w / 2], [x + 3, z + w / 2], [x, z + w / 2]], Y);
    }
  }
  const trees = treeMeshes(placeTrees({ n: 0, ground, at: [
    [70, -60, 'broad', 1.1], [85, 40, 'broad', 1.2], [110, 140, 'broad', 1.0], [95, -150, 'broad', 1.1], [140, -20, 'spruce', 0.9],
    [-120, 60, 'broad', 1.0], [-110, -60, 'broad', 1.1], [-170, 150, 'broad', 1.2], [-180, -160, 'broad', 1.1], [60, 230, 'broad', 1.0],
    [40, -260, 'broad', 0.9], [-90, 230, 'spruce', 0.9], [-80, -255, 'broad', 1.0], [190, 90, 'broad', 1.1], [200, -110, 'broad', 1.0],
  ] }), { detail: 2, seed: 1840 });
  trees.traverse((o) => { if (o.isMesh) { o.name = 'ground ' + o.name; o.userData.noPrint = true; } });
  root.add(trees);

  // ================= the inside (2026-12-03, I-86): old-main-interior.js
  const IN = buildInterior({ G, M, D, Z, ground });

  // ---------------- meshes and walking
  const parts = meshes(geos, M, root);
  const inner = Object.entries(parts).filter(([n]) => n.startsWith('in ')).map(([, m]) => m);
  for (const [n, m] of Object.entries(parts)) if (n.startsWith('in ') || n.startsWith('arc ')) m.userData.noPrint = true;   // the print is the shell
  const onMode = (m) => { for (const o of inner) o.visible = m === 'in'; };
  onMode('out');
  if (parts.walk) { parts.walk.userData.noPrint = true; parts.walk.name = 'ground: walks'; parts.walk.castShadow = false; }
  const footprint = [[D.ogRear - 2, Z.og[0] - 4, 12, Z.og[1]], [D.arcade - 2, Z.n1[0], 12, Z.s1[1]], [D.cRear - 12, -16, 4, 16], [D.hallRear - 2, Z.hall[0], 18, Z.turret[1] + 2]];
  const inside = (x, z) => footprint.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);
  // the front steps and the tower's rear steps (2026-12-03: walked through to the doors), as in their drawing above
  const steps = (x, z) => {
    if (Math.abs(z) < 4.6 && x > -2.3 && x < 15.4) {
      const n = Math.round(-frontG(0) / 0.69), rise = -frontG(0) / n;
      return x < 3.0 ? 0 : -rise * Math.min(n, Math.ceil((x - 3.0) / 1.03));
    }
    if (Math.abs(z) < 3.2 && x < D.tower.x0 + 2.1 && x > D.tower.x0 - 2.9 - 9 * 0.89) {
      const rise = -towerRearG / 9, s = D.tower.x0 - 2.9 - x;
      return s < 0 ? 0 : -rise * Math.min(9, Math.ceil(s / 0.89));
    }
    return null;
  };
  const canStand = (x, z, y = null) => {
    if (y !== null) { const f = IN.canStandIn(x, z, y); if (f !== null) return f; }
    { const f = steps(x, z); if (f !== null) return f; }
    if (Math.hypot(x + 30, z) > 420) return null;
    if (inside(x, z)) return null;
    return ground(x, z);
  };
  // the doors (2026-12-03): pairs of leaves, one pivot each turned by the viewer, its partner turning the other way with it.
  // hinge: [x, z] of the pivot's hinge; w, h: a leaf; dir: the leaf runs from its hinge along +z or -z; the fixed panel of
  // the arched head above h, to the top of the opening
  const pair = (name, x, zc, w, h, head, key = 'door') => {
    const mk = (s) => {
      const g = new Geo(), z0 = 0, z1 = -s * w;
      g.box(key, [-0.09, 0, Math.min(z0, z1)], [0.09, h, Math.max(z0, z1)]);
      for (const [va, vb] of [[0.6, h * 0.42], [h * 0.5, h - 0.6]]) for (const xx of [-0.13, 0.09]) {
        g.box('stone' === key ? key : 'doorIn', [xx, va, Math.min(z0, z1) + 0.4], [xx + 0.04, vb, Math.max(z0, z1) - 0.4]);
      }
      const m = g.mesh(M, name);
      m.castShadow = m.receiveShadow = true;
      const pv = new THREE.Group();
      pv.position.set(x, 0, zc + s * w);
      pv.add(m);
      root.add(pv);
      return pv;
    };
    const a = mk(1), b = mk(-1);
    // the partner follows: three.js calls this whenever the pivot's rotation is set
    a.rotation._onChange(() => { a.quaternion.setFromEuler(a.rotation, false); b.rotation.y = -a.rotation.y; });
    if (head) for (const k of [0, -0.12]) G2.face(key, head.poly, [], (q) => head.map(q).addScaledVector(head.n, k), k ? head.n.clone().negate() : head.n);   // seen from both sides (2026-12-31)
    return a;
  };
  const G2 = new Geo();
  // the front door: two leaves in the four-centred doorway (11 ft 2 in. by 13 ft 2 in.), its head a fixed panel
  const fHead = tudorArc(5.6, 13.2 - Math.min(5.6 * 0.55, 2.2), 13.2, 5.6 * 0.4, 6);
  const frontPivot = pair('doors: front', -1.5, 0, 5.6, 11.0, { poly: [[-5.6, 11.0], [5.6, 11.0], ...fHead.filter(([, v]) => v > 11.0)], map: (q) => V(-1.5, q[1], -q[0]), n: V(1, 0, 0) });
  // the tower's rear door: two leaves of 4 ft under the stair's landing
  const tHead = tudorArc(4, 13 - Math.min(4 * 0.55, 2.2), 13, 1.6, 6);
  const rearPivot = pair('doors: rear', D.tower.x0 + 0.75, 0, 4, 10.4, { poly: [[-4, 10.4], [4, 10.4], ...tHead.filter(([, v]) => v > 10.4)], map: (q) => V(D.tower.x0 + 0.75, q[1], q[0]), n: V(-1, 0, 0) });
  if (!G2.empty) { const m = G2.mesh(M, 'doors: heads'); root.add(m); }
  rearPivot.rotation.y = 0;
  const lawn = new THREE.Group();
  root.add(lawn);
  const doors = [
    { id: 'the front lawn', pivot: lawn, open: 0.02, closeAfter: false,
      route: { out: [90, ground(90, 0), 0], mid: [60, ground(60, 0), 0], in: [34, ground(34, 0), 0] },
      hit: (p) => p.x > 8 && p.x < 140 && Math.abs(p.z) < 230 && Math.abs(p.y - ground(p.x, p.z)) < 1.5 },
    { id: 'the front door', pivot: frontPivot, open: 1.45, sign: 1,
      route: { out: [16.6, ground(16.6, 0), 0], mid: [1.6, 0, 0], in: [-9, 0, 0] } },
    { id: 'the tower door', pivot: rearPivot, open: 1.45, sign: -1,
      route: { out: [-80, ground(-80, 0), 0], mid: [-69, 0, 0], in: [-56, 0, 0] } },
  ];
  // the way between rooms (old-main-interior.js), and from the lawn in by the front door
  const via = (a, b) => {
    const E = LV, eye = CONFIG.eye, out = (p) => inside(p.x, p.z) ? null : true;
    const fd = doors[1].route;
    const pts = (r) => [r.out, r.mid, r.in].map(([x, y, z]) => new THREE.Vector3(x, y + eye, z));
    void E;
    if (out(a) && !out(b)) return [...pts(fd), ...IN.via(new THREE.Vector3(-9, eye, 0), b, eye)];
    if (!out(a) && out(b)) return [...IN.via(a, new THREE.Vector3(-9, eye, 0), eye), ...pts(fd).reverse()];
    if (out(a) && out(b)) return [];
    return IN.via(a, b, eye);
  };
  const doorFor = (p) => (inside(p.x, p.z) ? 'the front door' : 'the front lawn');
  const floorMeshes = Object.entries(parts).filter(([n]) => n.startsWith('in floors') || n.startsWith('arc floor') || n.startsWith('in stair')).map(([, m]) => m);
  const setFinish = () => {};
  return { root, parts, materials: M, setFinish, doors, canStand, via, doorFor, onMode, floors: [land, ...floorMeshes], state: {}, noGroundPlane: true, groundAt: ground };
}

// The stone head of one light (u from la to lb, the light's top at vt), as the polygon of stone left above the opening
// (2026-12-02). 'ogee': the cusped ogee of sheet 26 F and G (a lower lobe from the springing to a cusp, an upper lobe, then
// the reversed curve to the point; about 1.7 times the half-width high, the point a little below the square head);
// 'pointed': a two-centred arch springing about 2.4 ft below the head (Commencement Hall, sheet 27 J).
function headPlate(kind, la, lb, vt) {
  const h = (lb - la) / 2, c = (la + lb) / 2;
  const q = (a, b, k, n) => { const out = []; for (let i = 1; i <= n; i++) { const t = i / n; out.push([(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * k[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * k[1] + t * t * b[1]]); } return out; };
  let left;                                                       // the opening's outline, from the left springing to the point
  if (kind === 'pointed') {
    left = pointedArc(h, vt - Math.min(2.4, 1.6 * h), vt - 0.12, 8).slice(8).reverse();
  } else {
    const H = Math.min(2.0, 1.7 * h + 0.1);
    const P0 = [-h, vt - H], C1 = [-0.6 * h, vt - 0.58 * H], P2 = [-0.3 * h, vt - 0.3 * H], A = [0, vt - 0.07 * H];
    left = [P0, ...q(P0, C1, [-h, vt - 0.6 * H], 4), ...q(C1, P2, [-0.72 * h, vt - 0.22 * H], 4), ...q(P2, A, [-0.04 * h, vt - 0.3 * H], 4)];
  }
  const curve = left.concat(left.slice(0, -1).reverse().map(([u, v]) => [-u, v]));   // left springing, the point, right springing
  return [[-h, vt], [h, vt], ...curve.slice().reverse()].map(([u, v]) => [u + c, v])
    .filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-6);
}

// A label moulding following an arched head: the arch offset outward by d (a band between the head and the offset).
function archBandPoly(top, d) {
  const outer = top.map(([u, v], i) => {
    const a = top[Math.max(0, i - 1)], b = top[Math.min(top.length - 1, i + 1)];
    const tu = b[0] - a[0], tv = b[1] - a[1], L = Math.hypot(tu, tv) || 1;
    return [u - (tv / L) * d * -1, v + (tu / L) * d * -1];
  });
  return outer.concat(top.slice().reverse());
}
