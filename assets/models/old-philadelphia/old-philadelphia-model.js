// Old Philadelphia Meetinghouse (Philadelphia Church of Christ, Vervilla, near Viola, Warren County, Tennessee; built
// about 1830-35): the 3D model, built in code.
//
// Units are FEET. Axes: x = east, y = up, z = south. The origin is the centre of the building; the floor is y = 0. The
// front, with the two doors, is the south gable end (z = +20). There are no measured drawings. The National Register
// nomination (1988) gives the 40 ft hewn oak sills, the 8 x 8 in. posts and plates, the openings, the two rows of
// posts inside, the floors, ceiling and pews: NR. The width, heights and openings were measured on the nomination's
// photographs (1988) taking the 40 ft side as the ruler: PHOTO. GUESS: no source.
// See planning/3d-models/old-philadelphia/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, slab, ring, rect, frameP, PLAN, sashWindow, std, meshes, seeded } from '../kit.js';

export const D = {
  LX: 13, LZ: 20,                        // 26 ft (PHOTO: front width / wall height) x 40 ft (NR: sills 8" x 8" x 40')
  t: 0.74,                               // weatherboard + 8 in. posts + lath and plaster
  sill: { y0: -1.3, y1: -0.63 },         // 8" x 8" white oak sills (NR); height above the piers PHOTO
  plate: { y0: 7.83, y1: 8.5 },          // 8" x 8" red oak posts and plates (NR); wall height PHOTO
  ceiling: 8.5, ground: -2.1,            // three stone steps to each door (PHOTO)
  roof: { pitch: 0.6, eaveX: 14.0, under: 8.35, th: 0.25, verge: 0.6 },   // PHOTO: about 31 degrees; ridge about 17 ft
  door: { x: 4.75, half: 1.85, top: 5.85, b: 0.25 },   // two doors in the south end (NR); 3'-2" x 5'-6" clear (PHOTO)
  win: { zs: [-12.5, 0, 12.5], half: 1.5, v0: 2.6, v1: 7.2, b: 0.2 },  // three a side (NR), 2'-7" x 4'-2" clear, 6/6 (NR, PHOTO)
  posts: { x: 4.3, zs: [-10, 0, 10] },   // two rows of square posts (NR); their spacing GUESS
  pew: { pitch: 2.8, z0: 17.0, rows: 11 },
};
const { LX, LZ, t } = D;
const IX = LX - t, IZ = LZ - t;
const ang = Math.atan(D.roof.pitch), SIN = Math.sin(ang), COS = Math.cos(ang);
const underAt = (x) => D.roof.under + D.roof.pitch * (D.roof.eaveX - Math.abs(x));

export const CONFIG = {
  title: 'Old Philadelphia Meetinghouse',
  file: 'old-philadelphia-meetinghouse',
  stl: { scale: 75, header: 'Old Philadelphia Meetinghouse, Warren Co. TN, 1:75, millimetres' },
  eye: 5.25,
  ground: D.ground,
  center: [0, 0, 0],
  fov: { out: 40, in: 66 },
  exposure: { out: 1.0, in: 1.3 },
  fog: [220, 800],
  sun: { pos: [55, 85, 70], target: [0, 5, 0], box: 38, far: 260, mapSize: 2048, intensity: 2.8 },
  orbit: { min: 22, max: 140, polar: 1.52, box: [[-26, 0, -30], [26, 20, 30]], safe: 46, safeY: 10 },
  inLights: [[0, 6.3, -10, 0xfff1dc, 44], [0, 6.3, 2, 0xfff1dc, 44], [0, 6.3, 13, 0xfff1dc, 36],   // kept 2 ft under the boards: 0.9 ft burned a hot spot on them (pass 5)
    [-9, 6, -4, 0xfff1dc, 25], [9, 6, 6, 0xfff1dc, 25]],
  horizon: { hills: 1.2 },                     // toward the Cumberland Plateau (far woods: kit.js horizonWoods)
  trees: { n: 18, rMin: 70, rMax: 130, seed: 13 },
  cut: ['roof', 'ceiling'],
  views: {
    outside: { mode: 'out', pos: [36, 14, 46], target: [0, 5, 0] },
    inside: { mode: 'in', pos: [0, 0, 18.4], yaw: 0, pitch: 0 },
    pulpit: { mode: 'in', pos: [0, 0, -18.2], yaw: 180, pitch: -6 },
    corner: { mode: 'in', pos: [-11.2, 0, -18.4], yaw: -152, pitch: -8 },
    north: { mode: 'out', pos: [-30, 12, -38], target: [0, 4, -4] },
    plan: { mode: 'out', pos: [0, 78, 0.5], target: [0, 0, 0], cut: true },
  },
  reveal: { roof: 'roof', shutters: 'out', modern: 'out:16,6,40:0,2,20', walls: 'out:-30,12,-38:0,4,-4' },
  hint: {},
};

function makeMaterials(T) {
  return {
    siding: std({ map: T.clapGrey, color: 0x8e8a84, roughness: 0.95 }),
    sidingIn: std({ map: T.boardsGrey, color: 0xa69d92, roughness: 0.95 }),
    plaster: std({ map: T.plaster, color: 0xf7f4ec, roughness: 0.95 }),
    timber: std({ map: T.timberDark, color: 0xb9a48c, roughness: 0.8 }),
    rough: std({ map: T.timber, color: 0xc4b49c, roughness: 0.9 }),
    frame: std({ map: T.boardsGrey, color: 0xa29b92, roughness: 0.9 }),   // weathered like the siding (Commons photograph, 2014)
    door: std({ map: T.boardsGrey, color: 0xd0c6b8, roughness: 0.9 }),
    floor: std({ map: T.floorPine, color: 0xf0e2c6, roughness: 0.6 }),
    ceil: std({ map: T.floorPine, color: 0xfff6e2, roughness: 0.85 }),
    roofTop: std({ map: T.shakes, color: 0xd8d2c8, roughness: 0.95 }),
    under: std({ map: T.boards, color: 0xb9a68c, roughness: 0.95 }),
    stone: std({ map: T.rubble, color: 0xd8d3c6, roughness: 0.95 }),
    step: std({ map: T.stone, color: 0xd4cfc2, roughness: 0.9 }),
    pew: std({ map: T.timberDark, color: 0x8c6e56, roughness: 0.6 }),
    pulpit: std({ map: T.timberDark, color: 0x6e5644, roughness: 0.55 }),
    trim: std({ color: 0xf1ede4, roughness: 0.6 }),
    iron: std({ color: 0x2a2724, roughness: 0.55, metalness: 0.5 }),
    brass: std({ color: 0x8a6d3b, roughness: 0.35, metalness: 0.8 }),
    plaque: std({ map: T.stone, color: 0xb9b6ae, roughness: 0.6 }),
    brick: std({ map: T.brickRed, color: 0xc8a898, roughness: 0.9 }),
    dark: std({ color: 0x14110e, roughness: 1 }),
    earth: std({ map: T.earth, color: 0x8a7a66, roughness: 1 }),
    glass: std({ color: 0xcfe1e6, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    grass: std({ map: T.grass, roughness: 1 }),
  };
}

export function build(T) {
  const M = makeMaterials(T);
  const root = new THREE.Group();
  root.name = 'Old Philadelphia Meetinghouse';
  const geos = {};
  const G = (name) => geos[name] || (geos[name] = new Geo());
  const st = { roof: 'shakes', shutters: 'closed', modern: 'on', walls: 'finished' };
  const rand = seeded(29);
  const doors = [], shutters = [];

  // ---------------- the four walls: weatherboard outside, posts and studs, lath and plaster inside
  const gableTop = (L) => [[0, underAt(LX) - 0.02], [L / 2, underAt(0) - 0.04], [L, underAt(LX) - 0.02]];
  const walls = [
    { name: 'south', O: V(LX, 0, LZ), T: V(-1, 0, 0), N: V(0, 0, 1), L: 2 * LX, gable: true,
      doors: [LX - D.door.x, LX + D.door.x], wins: [] },
    { name: 'north', O: V(-LX, 0, -LZ), T: V(1, 0, 0), N: V(0, 0, -1), L: 2 * LX, gable: true, doors: [], wins: [] },
    { name: 'east', O: V(LX, 0, -LZ), T: V(0, 0, 1), N: V(1, 0, 0), L: 2 * LZ, gable: false, doors: [], wins: D.win.zs.map((z) => z + LZ) },
    { name: 'west', O: V(-LX, 0, LZ), T: V(0, 0, -1), N: V(-1, 0, 0), L: 2 * LZ, gable: false, doors: [], wins: D.win.zs.map((z) => LZ - z) },
  ];
  const doorHole = (u) => rect(u - D.door.half, u + D.door.half, 0, D.door.top);
  const winHole = (u) => rect(u - D.win.half, u + D.win.half, D.win.v0, D.win.v1);
  for (const w of walls) {
    w.P = frameP(w.O, w.T, Y, w.N.clone().negate());
    const holes = [...w.doors.map(doorHole), ...w.wins.map(winHole)];
    const outline = w.gable
      ? [[-0.07, D.sill.y0], [w.L + 0.07, D.sill.y0], ...gableTop(w.L).slice().reverse().map(([u, v], i, a) => [i === 0 ? w.L + 0.07 : i === a.length - 1 ? -0.07 : u, v])]
      : [[-0.07, D.sill.y0], [w.L + 0.07, D.sill.y0], [w.L + 0.07, underAt(LX) - 0.05], [-0.07, underAt(LX) - 0.05]];
    // weatherboards ("weatherboard", NR; about 40% original, the rest old boards from buildings of the same period)
    slab(G('siding'), { front: 'siding', back: 'sidingIn', side: 'siding' }, w.P, outline, { holes, w0: 0, w1: 0.07 });
    slab(G('siding (print)'), { front: 'siding' }, w.P, outline, { holes, w0: 0.07, w1: t - 0.06 });   // in the print the wall is solid
    // lath and plaster between the timbers ("the walls have been replastered", NR), floor to plate
    const [i0, i1] = [t, w.L - t];
    const pH = holes.map((h) => rect(Math.max(i0, h[0][0]), Math.min(i1, h[1][0]), Math.max(0, h[0][1]), h[2][1]));
    slab(G('plaster'), { front: 'plaster', back: 'plaster', side: 'plaster' }, w.P, rect(i0, i1, 0, D.plate.y0), { holes: pH, w0: t - 0.06, w1: t - 0.04, front: false });
    // timber frame: sill, posts, plate (or end girt). Posts at the corners, between the windows, beside the doors.
    const tg = G('timbers');
    const box = (g, k, u0, u1, v0, v1, w0 = 0.07, w1 = t - 0.02) => slab(g, { front: k }, w.P, rect(u0, u1, v0, v1), { w0, w1 });
    const e = 0.07;                                   // each wall's timbers stop behind the next wall's boards (they showed through them at the corners, 2026-12-14)
    box(tg, 'rough', e, w.L - e, D.sill.y0, D.sill.y1);
    box(tg, 'timber', w.gable ? t : e, w.gable ? w.L - t : w.L - e, D.plate.y0, D.plate.y1);
    const postsU = w.gable ? [] : [0, w.L - 0.67];
    if (w.name === 'south') postsU.push(...w.doors.flatMap((u) => [u - D.door.half - 0.67, u + D.door.half]));
    if (w.name === 'north') postsU.push(w.L / 2 - 0.33, w.L / 2 - 6.83, w.L / 2 + 6.17);
    if (!w.gable) postsU.push(LZ - 6.25 - 0.33, LZ + 6.25 - 0.33);
    for (const u of postsU) box(tg, 'timber', Math.max(e, u), Math.min(w.L - e, u + 0.67), D.sill.y1, D.plate.y0);
    // studs and braces inside the walls (shown with "Walls: frame"); sizes and spacing GUESS
    const sg = G('studs');
    for (let u = 1.0; u < w.L - 0.8; u += 2.0) {
      if (postsU.some((p) => u > p - 0.3 && u < p + 0.97)) continue;
      const inHole = holes.find((h) => u > h[0][0] - 0.15 && u < h[1][0] + 0.15);
      const top = w.gable ? Math.min(D.plate.y0, 100) : D.plate.y0;
      if (inHole) {
        box(sg, 'rough', u, u + 0.25, D.sill.y1, inHole[0][1] - 0.02, 0.1, 0.43);
        box(sg, 'rough', u, u + 0.25, inHole[2][1] + 0.02, top, 0.1, 0.43);
      } else box(sg, 'rough', u, u + 0.25, D.sill.y1, top, 0.1, 0.43);
    }
    for (const h of holes) {                              // headers and sills of the openings
      box(sg, 'rough', h[0][0] - 0.3, h[1][0] + 0.3, h[2][1], h[2][1] + 0.33, 0.1, 0.43);
      if (h[0][1] > 0.5) box(sg, 'rough', h[0][0] - 0.3, h[1][0] + 0.3, h[0][1] - 0.33, h[0][1], 0.1, 0.43);
    }
    if (!w.gable) for (const [ua, ub] of [[0.67, 3.6], [w.L - 0.67, w.L - 3.6]]) {   // corner braces
      sg.beam('rough', w.P(ua, D.plate.y0 - 0.1, 0.27), w.P(ub, D.plate.y0 - 2.9, 0.27), 0.33, 0.33);
    }
    if (w.gable) {                                        // gable studs above the end girt
      for (let u = 1.5; u < w.L - 1; u += 2.0) {
        const top = underAt(Math.abs(u - LX)) - 0.45;
        if (top > D.plate.y1 + 0.4) box(sg, 'rough', u, u + 0.25, D.plate.y1, top, 0.1, 0.43);
      }
    }
    // openings: plain board frames (NR); doors and shutters
    for (const u of w.doors) {
      const u0 = u - D.door.half, u1 = u + D.door.half, b = D.door.b;
      slab(G('frames'), { front: 'frame' }, w.P, rect(u0, u0 + b, 0, D.door.top), { w0: -0.04, w1: t + 0.03 });
      slab(G('frames'), { front: 'frame' }, w.P, rect(u1 - b, u1, 0, D.door.top), { w0: -0.04, w1: t + 0.03 });
      slab(G('frames'), { front: 'frame' }, w.P, rect(u0, u1, D.door.top - b, D.door.top), { w0: -0.04, w1: t + 0.03 });
      slab(G('frames'), { front: 'rough' }, w.P, rect(u0, u1, D.sill.y0, 0), { w0: -0.04, w1: t });
      // three stone steps (PHOTO)
      for (let k = 0; k < 3; k++) {
        const y1 = -k * 0.7, y0 = y1 - 0.7;
        slab(G('steps'), { front: 'step' }, w.P, rect(u0 - 0.35, u1 + 0.35, Math.max(D.ground - 0.3, y0 - (k === 2 ? 0.3 : 0)), y1), { w0: -1.05 * (k + 1), w1: 0 });
      }
      // a board-and-batten door hung inside, opening inward (nomination photograph 7)
      const W = u1 - u0 - 2 * b - 0.02, H = D.door.top - b - 0.03;
      const xAt = (uu) => Math.abs(w.O.x + w.T.x * uu);                // hinge on the jamb toward the middle
      const hingeAtU0 = xAt(u0) < xAt(u1);
      const hingeU = hingeAtU0 ? u0 + b + 0.01 : u1 - b - 0.01;
      const Dh = hingeAtU0 ? w.T.clone() : w.T.clone().negate();
      const wrap = new THREE.Group();
      wrap.position.copy(w.P(hingeU, 0.02, t - 0.12));
      const Z = Dh.clone().cross(Y).normalize();
      wrap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Dh, Y, Z));
      const pivot = new THREE.Group();
      wrap.add(pivot);
      root.add(wrap);
      const g = new Geo();
      const zIn = Z.dot(w.N) < 0 ? 1 : -1;                 // +1 when local +z points into the room
      g.box('door', [0, 0, -zIn * 0.06 - 0.045], [W, H, -zIn * 0.06 + 0.045]);
      for (const y of [0.45, H - 0.5]) g.box('door', [0.06, y - 0.22, zIn > 0 ? 0 : -0.1], [W - 0.06, y + 0.22, zIn > 0 ? 0.1 : 0]);
      g.beam('door', V(0.25, 0.75, zIn * 0.05), V(W - 0.25, H - 0.8, zIn * 0.05), 0.38, 0.08, { up: V(0, 0, 1) });
      for (const y of [0.45, H - 0.5]) g.box('iron', [0, y - 0.06, zIn > 0 ? 0.1 : -0.13], [W * 0.6, y + 0.06, zIn > 0 ? 0.13 : -0.1]);
      const m = g.mesh(M, `${w.name} door leaf ${u}`);
      m.castShadow = m.receiveShadow = true;
      pivot.add(m);
      const x = w.O.x + w.T.x * u;
      doors.push({ id: x < 0 ? 'west door' : 'east door', pivot, sign: -zIn, open: 1.6, leaf: m,
        route: { out: [x, 0, LZ + 9], mid: [x, 0, LZ - t / 2], in: [x, 0, LZ - 5] },
        hit: (p) => p.z > LZ - t - 0.3 && p.z < LZ + 0.4 && Math.abs(p.x - x) < D.door.half && p.y > -0.2 && p.y < D.door.top });
    }
    for (const u of w.wins) {
      const u0 = u - D.win.half, u1 = u + D.win.half, b = D.win.b, v0 = D.win.v0, v1 = D.win.v1;
      for (const r of [rect(u0, u0 + b, v0, v1), rect(u1 - b, u1, v0, v1), rect(u0, u1, v1 - b, v1), rect(u0, u1, v0, v0 + b)]) {
        slab(G('frames'), { front: 'frame' }, w.P, r, { w0: -0.04, w1: t + 0.03 });
      }
      slab(G('frames'), { front: 'frame' }, w.P, rect(u0 - 0.1, u1 + 0.1, v0 - 0.08, v0 + 0.02), { w0: t - 0.05, w1: t + 0.2 });   // stool
      sashWindow(G('frames'), G('glass'), w.P, u0 + b, u1 - b, v0 + b, v1 - b, t - 0.25, { cols: 3, rows: 4, rails: [2], frame: 0.12, bar: 0.04, depth: 0.07, key: 'trim' });
      // vertical board shutter on the outside (NR: "covered by vertical board shutters"), hinged at one side
      const Dh = Y.clone().cross(w.N).normalize(), hu = Dh.dot(w.T) > 0 ? u0 : u1;
      const wrap = new THREE.Group();
      wrap.position.copy(w.P(hu, v0 - 0.02, -0.06));
      wrap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Dh, Y, Dh.clone().cross(Y).normalize()));
      const pivot = new THREE.Group();
      wrap.add(pivot);
      root.add(wrap);
      const g = new Geo(), SW = u1 - u0, SH = v1 - v0 + 0.04;
      g.box('door', [0, 0, 0], [SW, SH, 0.09]);
      for (const y of [0.5, SH - 0.5]) g.box('door', [0.1, y - 0.2, 0.09], [SW - 0.1, y + 0.2, 0.17]);
      for (const y of [0.5, SH - 0.5]) g.box('iron', [-0.03, y - 0.05, 0.17], [SW * 0.6, y + 0.05, 0.2]);
      const m = g.mesh(M, `${w.name} shutter ${u}`);
      m.castShadow = m.receiveShadow = true;
      pivot.add(m);
      shutters.push({ pivot });
    }
  }

  // ---------------- the foundation: large limestone rocks under the sills (NR), on piers (c.1977 photograph, NR)
  {
    const g = G('found');
    const piers = [];
    for (const z of [-LZ + 0.4, -13.2, -6.6, 0, 6.6, 13.2, LZ - 0.4]) for (const x of [-LX + 0.4, LX - 0.4]) piers.push([x, z]);
    for (const x of [-6.5, 0, 6.5]) for (const z of [-LZ + 0.4, LZ - 0.4]) piers.push([x, z]);
    for (const [x, z] of piers) {
      const s = 0.65 + rand() * 0.25;
      g.box('stone', [x - s, D.ground - 0.6, z - s], [x + s, D.sill.y0, z + s], { uvOff: [rand() * 3, rand() * 3] });
    }
    // under the floor: the dark crawl space, and the old stumps "still visible under the church floor" (NR)
    slab(g, { front: 'earth' }, PLAN, rect(-LX + 0.1, LX - 0.1, -LZ + 0.1, LZ - 0.1), { w0: D.ground - 0.05, w1: D.ground + 0.02, front: false });
    for (const [x, z, r] of [[-6, -9, 0.9], [5, 3, 1.1], [-2, 11, 0.8]]) {
      g.addBuffer('rough', new THREE.CylinderGeometry(r * 0.9, r, 0.9, 12), new THREE.Matrix4().makeTranslation(x, D.ground + 0.4, z));
    }
  }

  // ---------------- floor: yellow poplar boards on oak puncheons (NR)
  slab(G('floor'), { front: 'dark', back: 'floor', side: 'floor' }, PLAN, rect(-IX + 0.02, IX - 0.02, -IZ + 0.02, IZ - 0.02), { w0: -0.08, w1: 0, front: false });
  for (let z = -LZ + 2; z < LZ - 1; z += 2.2) {
    G('timbers').addBuffer('rough', new THREE.CylinderGeometry(0.33, 0.33, 2 * LX - 0.3, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI),
      new THREE.Matrix4().makeTranslation(0, -0.08, z));
  }

  // ---------------- inside: two rows of square posts carrying girders, which support the roof (NR); the ceiling of
  // poplar boards laid "in a board and batten pattern" (NR)
  {
    const g = G('timbers');
    for (const x of [-D.posts.x, D.posts.x]) {
      for (const z of D.posts.zs) g.box('timber', [x - 0.33, 0, z - 0.33], [x + 0.33, D.plate.y0, z + 0.33], { uvOff: [rand() * 6, 0] });
      g.box('timber', [x - 0.33, D.plate.y0, -IZ], [x + 0.33, D.plate.y1, IZ]);
    }
    const c = G('ceiling');
    slab(c, { front: 'ceil', back: 'under' }, PLAN, rect(-IX, IX, -IZ, IZ), { w0: D.ceiling, w1: D.ceiling + 0.06 });
    for (let x = -IX + 0.6; x < IX; x += 0.85) c.box('ceil', [x - 0.12, D.ceiling - 0.06, -IZ], [x + 0.12, D.ceiling, IZ]);
    // ceiling joists above, on the plates and girders
    for (let z = -IZ + 1; z < IZ; z += 2.0) c.box('rough', [-IX, D.ceiling + 0.06, z - 0.12], [IX, D.ceiling + 0.7, z + 0.12]);
  }

  // ---------------- roof: rafters, boards and covering: split shakes (original; again in the 1980s) or tin (about
  // 1900 to the 1980s) (NR)
  {
    const g = G('roof'), r = G('rafters');
    const sLen = D.roof.eaveX / COS;
    for (const s of [-1, 1]) {
      const O = V(s * D.roof.eaveX, D.roof.under, 0), S = V(-s * COS, SIN, 0), Dn = V(s * SIN, COS, 0);
      const R = (u, sl, d) => O.clone().add(V(0, 0, u)).addScaledVector(S, sl).addScaledVector(Dn, d);
      const z0 = -LZ - D.roof.verge, z1 = LZ + D.roof.verge;
      g.quad('roofTop', [R(z0, 0, D.roof.th), R(z1, 0, D.roof.th), R(z1, sLen + 0.15, D.roof.th), R(z0, sLen + 0.15, D.roof.th)], [[z0, 0], [z1, 0], [z1, sLen], [z0, sLen]], Dn);
      g.quad('under', [R(z0, 0, 0), R(z1, 0, 0), R(z1, sLen, 0), R(z0, sLen, 0)], [[z0, 0], [z1, 0], [z1, sLen], [z0, sLen]], Dn.clone().negate());
      g.quad('frame', [R(z0, 0, -0.35), R(z1, 0, -0.35), R(z1, 0, D.roof.th), R(z0, 0, D.roof.th)], [[0, 0], [1, 0], [1, 1], [0, 1]], S.clone().negate());   // fascia
      for (const z of [z0, z1]) g.quad('frame', [R(z, 0, -0.35), R(z, sLen, -0.35), R(z, sLen, D.roof.th), R(z, 0, D.roof.th)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, 0, Math.sign(z)));
      for (let z = -LZ + 0.3; z <= LZ - 0.2; z += 2.0) r.beam('rough', R(z, 0.05, -0.18), R(z, sLen - 0.02, -0.18), 0.25, 0.33, { up: Dn });
    }
    g.box('roofTop', [-0.3, underAt(0) + D.roof.th / COS - 0.06, -LZ - D.roof.verge], [0.3, underAt(0) + D.roof.th / COS + 0.08, LZ + D.roof.verge]);
  }

  // ---------------- the original pews: plain benches with backs and scrolled ends (NR, nomination photograph 5),
  // in three rows separated by the posts. Their number and spacing: GUESS.
  {
    const g = G('pews');
    const endProf = [[-0.72, 0], [0.62, 0], [0.62, 1.38], [0.74, 1.7], [0.7, 2.02], [0.52, 2.2], [0.3, 2.14], [0.16, 1.92], [-0.28, 1.98],
      [-0.5, 2.55], [-0.6, 3.05], [-0.78, 3.05], [-0.78, 0]];
    const pew = (x0, x1, z) => {                         // facing north (-z); ends at x0 and x1
      for (const x of [x0, x1 - 0.12]) {
        const P = frameP(V(x, 0, z), V(0, 0, -1), Y, V(1, 0, 0));   // (forward, up, across)
        slab(g, { front: 'pew' }, P, endProf, { w0: 0, w1: 0.12 });
      }
      g.box('pew', [x0 + 0.1, 1.33, z - 0.62], [x1 - 0.1, 1.45, z + 0.6]);                     // seat
      g.box('pew', [x0 + 0.1, 0.25, z - 0.55], [x1 - 0.1, 1.33, z - 0.5]);                     // apron
      g.beam('pew', V((x0 + x1) / 2, 1.5, z + 0.66), V((x0 + x1) / 2, 2.95, z + 0.86), x1 - x0 - 0.2, 0.08, { up: V(0, 0, 1) });   // back
      g.box('pew', [x0 + 0.1, 2.95, z + 0.76], [x1 - 0.1, 3.08, z + 0.98]);
    };
    const blocks = [[-IX + 0.25, -D.posts.x - 0.75], [-D.posts.x + 0.95, D.posts.x - 0.95], [D.posts.x + 0.75, IX - 0.25]];
    for (let k = 0; k < D.pew.rows; k++) {
      const z = D.pew.z0 - k * D.pew.pitch;
      for (const [x0, x1] of blocks) pew(x0, x1, z);                // the posts stand in the aisles
    }
  }

  // ---------------- the "simple wood pulpit" (NR); after the site's photographs
  {
    const g = G('pulpit');
    g.box('pulpit', [-1.5, 0, -16.9], [1.5, 3.7, -15.6]);
    g.box('pulpit', [-1.65, 3.7, -17.05], [1.65, 3.85, -15.4]);
    g.beam('pulpit', V(0, 3.95, -16.6), V(0, 4.2, -15.7), 2.9, 0.07, { up: Y });
  }

  // ---------------- 1980s additions: electric wall lamps, handrails at the steps, stone tablets (NR, photographs)
  {
    const g = G('modern');
    const lamp = (p, n) => {
      const m = new THREE.Matrix4().lookAt(n, V(0, 0, 0), Y).setPosition(p);
      g.addBuffer('iron', new THREE.BoxGeometry(0.3, 0.06, 0.6).translate(0, 0, 0.3), m);
      g.addBuffer('brass', new THREE.CylinderGeometry(0.12, 0.16, 0.2, 10).translate(0, 0.13, 0.55), m);
      g.addBuffer('trim', new THREE.CylinderGeometry(0.1, 0.13, 0.45, 10).translate(0, 0.45, 0.55), m);
    };
    for (const z of [-6.25, 6.25, -18.2]) for (const s of [-1, 1]) lamp(V(s * (IX - 0.02), 5.6, z), V(-s, 0, 0));
    for (const x of [-9, 9]) lamp(V(x, 5.6, -IZ + 0.02), V(0, 0, 1));
    for (const sx of [-1, 1]) for (const side of [-1, 1]) {                       // handrails beside each flight of steps
      const x = sx * D.door.x + side * (D.door.half + 0.45);
      g.beam('rough', V(x, D.ground + 2.8, LZ + 3.3), V(x, 2.7, LZ + 0.2), 0.16, 0.2);
      for (const z of [LZ + 3.3, LZ + 0.3]) g.box('rough', [x - 0.12, D.ground, z - 0.12], [x + 0.12, z > LZ + 1 ? D.ground + 2.9 : 2.8, z + 0.12]);
    }
    for (const x of [-9.2, 0, 9.2]) {                                              // tablets at the front (nomination photograph 1)
      g.beam('plaque', V(x, D.ground + 0.35, LZ + 1.5), V(x, D.ground + 0.85, LZ + 1.1), 2.6, 0.18, { up: V(0, 0, 1) });
    }
    // the tablet of ministers known to have served, 1805-1940, in a brick frame (the site's photograph)
    g.box('brick', [-12.4, D.ground, LZ + 4.4], [-8.6, D.ground + 2.4, LZ + 5.2]);
    g.box('plaque', [-12.0, D.ground + 0.35, LZ + 4.3], [-9.0, D.ground + 2.05, LZ + 4.42]);
  }

  // ---------------- meshes
  const parts = meshes(geos, M, root);
  parts.modern.userData.noPrint = true;                // lamps, handrails and tablets: too fine, or standing loose on the ground

  // ---------------- finishes
  const show = (name, on) => { if (parts[name]) parts[name].visible = on; };
  let cutOn = false;
  const apply = () => {
    const tin = st.roof === 'tin';
    M.roofTop.map = tin ? T.seams : T.shakes;
    M.roofTop.color.setHex(tin ? 0x8d8a82 : 0xd8d2c8);
    M.roofTop.metalness = tin ? 0.4 : 0;
    M.roofTop.roughness = tin ? 0.5 : 0.95;
    M.roofTop.needsUpdate = true;
    const frame = st.walls === 'frame';
    show('siding', !frame); show('plaster', !frame); show('studs', frame); show('rafters', true);
    show('ceiling', !frame && !cutOn);
    show('modern', st.modern === 'on');
    for (const s of shutters) s.pivot.rotation.y = st.shutters === 'open' ? -(Math.PI - 0.15) : 0;
  };
  const setFinish = (name, value) => { st[name] = value; apply(); };
  const onCut = (on) => { cutOn = on; apply(); };

  const canStand = (x, z, y, doorOpen) => {
    if (y > 4) return null;
    if (Math.abs(x) < IX - 0.45 && Math.abs(z) < IZ - 0.45) return 0;
    if (doorOpen && Math.abs(Math.abs(x) - D.door.x) < D.door.half - 0.5 && z >= IZ - 0.5 && z < LZ + 3.2) return 0;
    return null;
  };

  apply();
  return { root, parts, materials: M, setFinish, onCut, doors, canStand, floors: [parts.floor].filter(Boolean), state: st };
}
