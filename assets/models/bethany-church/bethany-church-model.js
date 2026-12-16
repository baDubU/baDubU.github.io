// Old Bethany Church (Bethany Church of Christ, Bethany, West Virginia; built 1852): the 3D model, built in code.
//
// Units are FEET. Axes: x = east, y = up, z = south. The front (west) wall is at x = -32; the origin is the centre of
// the building; the floor is y = 0. There are no measured drawings. Sizes were read off photographs with the brick
// courses as the ruler: in the Historic American Buildings Survey photograph of the west front (HABS WV-213-2, 1979)
// a stretcher and its joint repeat every 58.3 px and a course every 18.1 px, about 8.4 in. and 2.6 in., so the front
// wall is drawn at about 83 px to the foot. The length comes from the side photograph on the site (bethanycc12.jpg),
// in proportion to the height. The features are those described in the National Register nomination (1976): NR.
// PHOTO: from the photographs. GUESS: no source. See planning/3d-models/bethany-church/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, wall, slab, ring, rect, frameP, PLAN, sashWindow, roundArc, std, meshes } from '../kit.js';

export const D = {
  LX: 32, LZ: 40.5 / 2, t: 1.1,          // 64 ft (side photograph) x 40'-6" (front, by bricks); 13 in. walls (GUESS)
  base: -0.25, ground: -1.0, footing: -1.9,   // brick starts just under the floor; stone foundation below (NR, PHOTO)
  eaveWall: 16.95,                       // top of the brick under the roof at the side walls
  cornice: { y0: 15.0, y1: 16.6, out: 1.38 },   // boxed cornice with returns (NR); depth and projection from the photographs
  roof: { eaveZ: 21.55, under: 16.3, pitch: 0.5, th: 0.35, verge: 1.0 },   // "gable roof of moderate pitch" (NR)
  ceiling: 15.0,                         // GUESS: plaster ceiling at about the eave line (interior photographs)
  door: { z: 9.5, half: 2.0, top: 10.6, leafH: 7.6, b: 0.22 },  // two doors, 4'-0" x 10'-7" with 8-light transoms (NR, HABS photo)
  win: { half: 1.55, sill: 2.5, head: 11.3, xs: [-23.2, -11.6, 0, 11.6, 23.2] },  // 5 a side, 12/12 sash (NR); spacing PHOTO
  rearWin: [-9.5, 9.5],                  // "two windows ... placed symmetrically with the entrance doors" (NR)
  vest: { x0: -24.4, x1: -23.95 },       // vestibule across the front (NR); its depth is a GUESS (clear of the first windows)
  innerDoor: { half: 1.75, top: 8.0 },   // interior doors in line with the main doors (NR); size GUESS
  platform: { x1: -17.6, half: 6.5, h: 1.3 },   // raised platform between the doors (NR); size PHOTO and GUESS
  chimX: 14.8,                           // four chimneys, two each side, near the cornice (NR); places PHOTO
  stone: { y: 16.5, half: 4.83, rise: 3.37, ring: 0.32 },   // the semicircular date stone in the west gable (NR, HABS photo)
  aisle: { half: 2.0 },                  // aisles in line with the doors (NR)
  pew: { pitch: 2.95, h: 3.4, seat: 1.45, x0: -14.6, x1: 29.6 },  // box pews (NR, PHOTO); sizes GUESS from photographs
};
const { LX, LZ, t } = D;
const IX = LX - t, IZ = LZ - t;
const ang = Math.atan(D.roof.pitch), SIN = Math.sin(ang), COS = Math.cos(ang);
const underAt = (z) => D.roof.under + D.roof.pitch * (D.roof.eaveZ - Math.abs(z));   // roof underside height

export const CONFIG = {
  title: 'Old Bethany Church',
  file: 'old-bethany-church',
  stl: { scale: 100, header: 'Old Bethany Church, Bethany WV (1852), 1:100, millimetres' },
  eye: 5.25,
  ground: D.ground,
  center: [0, 0, 0],
  fov: { out: 40, in: 64 },
  exposure: { out: 1.0, in: 1.25 },
  fog: [280, 950],
  sun: { pos: [-60, 100, 85], target: [0, 8, 0], box: 58, far: 330, mapSize: 2048, intensity: 2.8 },
  orbit: { min: 30, max: 190, polar: 1.52, box: [[-42, 0, -30], [42, 32, 30]], safe: 66, safeY: 12 },
  inLights: [[-5, 13.5, -9.5, 0xfff1dc, 120], [-5, 13.5, 9.5, 0xfff1dc, 120], [14, 13.5, -9.5, 0xfff1dc, 120], [14, 13.5, 9.5, 0xfff1dc, 120],
    [-21, 10, 0, 0xfff1dc, 60], [-28, 9, 0, 0xfff1dc, 40]],
  horizon: { hills: 1.7 },                     // the hills of the Buffalo Creek valley (far woods: kit.js horizonWoods)
  trees: { n: 18, rMin: 90, rMax: 160, seed: 7 },
  layers: { brick: 1, floor: -1 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: ['roof', 'ceiling', 'cupola'],
  views: {
    outside: { mode: 'out', pos: [-64, 16, 52], target: [0, 9, 0] },
    inside: { mode: 'in', pos: [24, 0, 9.5], yaw: 90, pitch: 3 },
    pulpit: { mode: 'in', pos: [-20.4, 1.3, 0], yaw: -90, pitch: -4 },
    vestibule: { mode: 'in', pos: [-27.6, 0, -17.2], yaw: 180, pitch: -2 },
    stove: { mode: 'in', pos: [-6, 0, 11], yaw: 122, pitch: -6 },
    plan: { mode: 'out', pos: [0, 112, 0.5], target: [0, 0, 0], cut: true },
  },
  reveal: { roof: 'roof', datestone: 'out:-62,17,8:-32,17,0', cupola: 'out:-74,30,34:-24,26,0', doors: 'out:-62,9,-6:-32,6,0', lights: 'inside' },
  hint: {},
};

// ------------------------------------------------------------------ textures this model adds
function addTextures(T) {
  const { makeCanvas, rng, speckle, blotches } = T.helpers;
  // the date stone: sandstone, cut with BETHANY CHURCH OF CHRIST / 1831 - 1852 (HABS photo 2; NR)
  T.add('dateStone', [1024, 360, (ctx, W, H, seed) => {
    const rand = rng(seed);
    ctx.fillStyle = '#c9bea6';
    ctx.fillRect(0, 0, W, H);
    blotches(ctx, W, H, rand, 50, 20, 90, 'rgba(110,95,70,A)', 0.05, 0.16);
    speckle(ctx, W, H, rand, 20000, ['rgba(0,0,0,.12)', 'rgba(255,250,235,.14)'], 1.5);
    const cut = (txt, y, size, spacing) => {
      ctx.font = `600 ${size}px Georgia, "Times New Roman", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if ('letterSpacing' in ctx) ctx.letterSpacing = spacing + 'px';
      ctx.fillStyle = 'rgba(255,250,240,.55)';
      ctx.fillText(txt, W / 2 + 2, y + 2);
      ctx.fillStyle = 'rgba(60,48,32,.85)';
      ctx.fillText(txt, W / 2, y);
    };
    cut('BETHANY CHURCH OF CHRIST', H * 0.52, 40, 4);   // kept inside the curve of the stone
    cut('1831 — 1852', H * 0.74, 40, 8);
  }, [1, 1], 51]);
}

function makeMaterials(T) {
  // the bricks as measured on HABS photograph WV-213-2: a brick and its joint 8.4 in. long, a course 2.6 in. high; laid in
  // running bond, all stretchers (no header course in the photographs)
  const brick = (t) => { const c = t.clone(); c.repeat.set(12 / (4 * 8.4), 12 / (12 * 2.6)); c.needsUpdate = true; return c; };
  const ds = T.dateStone;
  ds.wrapS = ds.wrapT = THREE.ClampToEdgeWrapping;
  ds.repeat.set(1, 1);
  return {
    brick: std({ map: brick(T.brickRedRun), color: 0xd2cabe, bumpMap: brick(T.brickRunBump), bumpScale: 1.6, roughness: 0.9 }),   // a muted, brownish red (PHOTO, 2015)
    found: std({ map: T.rubble, color: 0xd4c4a0, roughness: 0.95 }),
    stone: std({ map: T.stone, color: 0xe2dccb, roughness: 0.85 }),
    dateStone: std({ map: ds, roughness: 0.85 }),
    trim: std({ color: 0xf2efe6, roughness: 0.6 }),
    door: std({ color: 0xf2efe6, roughness: 0.55 }),
    plasterIn: std({ map: T.plasterWarm, color: 0xf3e6c6, roughness: 0.95 }),
    ceil: std({ map: T.plaster, color: 0xf6f1e4, roughness: 0.95 }),
    floor: std({ map: T.floorPine, roughness: 0.55 }),
    roof: std({ map: T.seams, color: 0x9da3a6, roughness: 0.45, metalness: 0.35 }),
    roofUnder: std({ map: T.boards, color: 0xbfae94, roughness: 0.9 }),
    pew: std({ color: 0xf1ead8, roughness: 0.6 }),
    pewCap: std({ map: T.timberDark, color: 0x6e5440, roughness: 0.5 }),
    seat: std({ map: T.floorPine, color: 0xd9c4a4, roughness: 0.6 }),
    pulpit: std({ map: T.timberDark, color: 0x6a4e3a, roughness: 0.5 }),
    pulpitPanel: std({ map: T.timberDark, color: 0x5a4030, roughness: 0.45 }),
    sofa: std({ color: 0x1c1a1b, roughness: 0.45 }),                                            // black upholstery (PHOTO, video)
    table: std({ map: T.timber, color: 0xc89a5e, roughness: 0.5 }),                            // light oak (video)
    iron: std({ color: 0x23211f, roughness: 0.55, metalness: 0.55 }),
    brass: std({ color: 0x8a6d3b, roughness: 0.35, metalness: 0.8 }),
    shade: std({ color: 0xfaf6ea, roughness: 0.3, emissive: 0x3a3428 }),
    dark: std({ color: 0x15120f, roughness: 1 }),
    glass: std({ color: 0xcfe1e6, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    grass: std({ map: T.grass, roughness: 1 }),
  };
}

// ------------------------------------------------------------------ the building
export function build(T) {
  addTextures(T);
  const M = makeMaterials(T);
  const root = new THREE.Group();
  root.name = 'Old Bethany Church';
  const geos = {};
  const G = (name) => geos[name] || (geos[name] = new Geo());
  const st = { roof: 'metal', datestone: 'on', cupola: 'off', lights: 'on', doors: 'white', gutters: 'off', furniture: 'off' };
  const doors = [];

  // ---------------- walls (brick, plastered inside), with their openings
  const winHole = (u) => rect(u - D.win.half, u + D.win.half, D.win.sill, D.win.head);
  const doorHole = (u) => rect(u - D.door.half, u + D.door.half, 0, D.door.top);
  const gableTop = [[0, underAt(LZ) - 0.02], [LZ, underAt(0) - 0.05], [2 * LZ, underAt(LZ) - 0.02]];
  const walls = [
    { name: 'west', O: V(-LX, 0, LZ), T: V(0, 0, -1), N: V(-1, 0, 0), L: 2 * LZ, top: gableTop,
      doors: [LZ - D.door.z, LZ + D.door.z], wins: [] },
    { name: 'east', O: V(LX, 0, -LZ), T: V(0, 0, 1), N: V(1, 0, 0), L: 2 * LZ, top: gableTop,
      doors: [], wins: D.rearWin.map((z) => z + LZ) },
    { name: 'south', O: V(LX, 0, LZ), T: V(-1, 0, 0), N: V(0, 0, 1), L: 2 * LX, top: D.eaveWall, doors: [], wins: D.win.xs.map((x) => LX - x) },
    { name: 'north', O: V(-LX, 0, -LZ), T: V(1, 0, 0), N: V(0, 0, -1), L: 2 * LX, top: D.eaveWall, doors: [], wins: D.win.xs.map((x) => x + LX) },
  ];
  for (const w of walls) {
    const holes = [...w.doors.map(doorHole), ...w.wins.map(winHole)];
    w.P = wall(G('walls'), { O: w.O, T: w.T, N: w.N, t, outer: [0, w.L], inner: [t, w.L - t], v0: D.base, top: w.top, holes,
      k: { outer: 'brick', inner: 'plasterIn', reveal: 'brick', top: 'brick' } });
    // plaster on the inner part of every reveal
    for (const h of holes) {
      const cu = h.reduce((a, q) => a + q[0], 0) / h.length, cv = h.reduce((a, q) => a + q[1], 0) / h.length;
      const s = h.map(([u, v]) => [u + Math.sign(cu - u) * 0.02, v + Math.sign(cv - v) * 0.02]);
      ring(G('walls'), 'plasterIn', s, 0.55, t + 0.005, w.P, true);
    }
    if (w.name === 'east') {                              // a wooden door to the crawl space, in the foundation (NR); size GUESS
      slab(G('trim'), { front: 'roofUnder', back: 'roofUnder', side: 'roofUnder' }, w.P, rect(LZ - 1.2, LZ + 1.2, D.ground + 0.02, D.base - 0.02), { w0: 0.15, w1: 0.3 });
      for (const v of [D.ground + 0.25, D.base - 0.25]) G('anchors').addBuffer('iron', new THREE.BoxGeometry(0.06, 0.12, 1.2), new THREE.Matrix4().makeTranslation(LX - 0.14, v, -0.4));
    }
    // stone foundation: coursed fieldstone and cut sandstone, much of it from the first church (NR)
    const fh = w.name === 'east' ? [rect(LZ - 1.25, LZ + 1.25, D.footing, D.base)] : [];
    slab(G('walls'), { front: 'found', back: 'found', side: 'found' }, w.P, rect(-0.12, w.L + 0.12, D.footing, D.base), { w0: -0.12, w1: t, holes: fh, back: false });
    // windows: 12/12 sash, plain stone lintels and lug sills (NR)
    for (const u of w.wins) {
      const u0 = u - D.win.half, u1 = u + D.win.half;
      slab(G('stone'), { front: 'stone' }, w.P, rect(u0 - 0.45, u1 + 0.45, D.win.head, D.win.head + 0.62), { w0: -0.05, w1: 0.4 });
      slab(G('stone'), { front: 'stone' }, w.P, rect(u0 - 0.35, u1 + 0.35, D.win.sill - 0.3, D.win.sill), { w0: -0.16, w1: 0.55 });
      slab(G('trim'), { front: 'trim' }, w.P, rect(u0, u1, D.win.sill, D.win.head), { holes: [rect(u0 + 0.2, u1 - 0.2, D.win.sill + 0.12, D.win.head - 0.2)], w0: 0.32, w1: 0.5 });
      sashWindow(G('trim'), G('glass'), w.P, u0 + 0.2, u1 - 0.2, D.win.sill + 0.12, D.win.head - 0.2, 0.42, { cols: 3, rows: 8, rails: [4], frame: 0.14, bar: 0.05, depth: 0.08 });
      slab(G('trim'), { front: 'trim' }, w.P, rect(u0 - 0.12, u1 + 0.12, D.win.sill - 0.02, D.win.sill + 0.12), { w0: t - 0.05, w1: t + 0.12 });   // stool inside
    }
    // doors: four-panel doors with eight-light transoms, plain stone lintels (NR); hung to open inward
    for (const u of w.doors) {
      const u0 = u - D.door.half, u1 = u + D.door.half, b = D.door.b;
      slab(G('stone'), { front: 'stone' }, w.P, rect(u0 - 0.52, u1 + 0.52, D.door.top, D.door.top + 0.66), { w0: -0.05, w1: 0.4 });
      slab(G('stone'), { front: 'stone' }, w.P, rect(u0 - 0.4, u1 + 0.4, D.ground, 0), { w0: -1.6, w1: t, front: true });   // step (GUESS)
      for (const [a, c] of [[u0, u0 + b], [u1 - b, u1]]) slab(G('trim'), { front: 'trim' }, w.P, rect(a, c, 0, D.door.top), { w0: -0.06, w1: t - 0.2 });
      slab(G('trim'), { front: 'trim' }, w.P, rect(u0, u1, D.door.top - b, D.door.top), { w0: -0.06, w1: t - 0.2 });
      slab(G('trim'), { front: 'trim' }, w.P, rect(u0 + b, u1 - b, D.door.leafH, D.door.leafH + 0.32), { w0: 0.1, w1: 0.6 });   // transom bar
      sashWindow(G('trim'), G('glass'), w.P, u0 + b, u1 - b, D.door.leafH + 0.32, D.door.top - b, 0.35, { cols: 4, rows: 2, frame: 0.1, bar: 0.05, depth: 0.08 });
      // the leaf, hinged on the jamb toward the corner, at about a third of the wall's depth
      const W = u1 - u0 - 2 * b - 0.02, H = D.door.leafH - 0.02;
      const hingeAtU0 = u < w.L / 2;
      const Dh = hingeAtU0 ? w.T.clone() : w.T.clone().negate();
      const hinge = w.P(hingeAtU0 ? u0 + b + 0.01 : u1 - b - 0.01, 0.01, 0.6);
      const wrap = new THREE.Group();
      wrap.position.copy(hinge);
      wrap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Dh, Y, Dh.clone().cross(Y).normalize()));
      const pivot = new THREE.Group();
      wrap.add(pivot);
      root.add(wrap);
      const g = new Geo();
      // local x along the leaf, y up, z: Dh x up; one of +-z faces out, depending on the hinge side
      const zOut = Dh.clone().cross(Y).dot(w.N) > 0 ? 1 : -1;
      const Pl = frameP(V(0, 0, 0), V(1, 0, 0), Y, V(0, 0, -zOut));     // w in from the outer face
      const pan = (a0, a1, b0, b1) => ({ poly: rect(a0, a1, b0, b1), depth: 0.04 });
      const rec = [pan(0.32, W / 2 - 0.16, 0.6, 3.3), pan(W / 2 + 0.16, W - 0.32, 0.6, 3.3), pan(0.32, W / 2 - 0.16, 3.75, H - 0.45), pan(W / 2 + 0.16, W - 0.32, 3.75, H - 0.45)];
      slab(g, { front: 'door', back: 'door', side: 'door' }, Pl, rect(0, W, 0, H), { recesses: rec, w0: 0, w1: 0.17 });
      g.addBuffer('brass', new THREE.SphereGeometry(0.09, 10, 8), new THREE.Matrix4().makeTranslation(W - 0.3, 3.4, zOut * 0.12));
      const m = g.mesh(M, `${w.name} door leaf`);
      m.castShadow = m.receiveShadow = true;
      pivot.add(m);
      const z = w.O.z + w.T.z * u;
      // which way opens it inward: local z toward the room is -zOut; turning by -a about y swings +x toward +z
      doors.push({ id: z < 0 ? 'north door' : 'south door', pivot, sign: zOut > 0 ? 1 : -1, open: 1.55, leaf: m,
        route: { out: [-LX - 10, 0, z], mid: [-LX + 0.5, 0, z], in: [-19, 0, z] },
        hit: (p) => p.x < -LX + t + 0.3 && p.x > -LX - 0.4 && Math.abs(p.z - z) < D.door.half && p.y < D.door.leafH && p.y > -0.2 });
    }
  }

  // ---------------- boxed cornice along the sides, with returns on the gables; raking cornices (NR, photographs)
  {
    const g = G('cornice'), c = D.cornice, o = c.out;
    const prof = [[0, c.y0], [0.1, c.y0], [0.1, c.y1 - 0.78], [o - 0.23, c.y1 - 0.78], [o - 0.23, c.y1 - 0.3], [o - 0.06, c.y1 - 0.18], [o, c.y1], [0, c.y1]];
    for (const s of [-1, 1]) {
      const P = frameP(V(0, 0, s * LZ), V(1, 0, 0), Y, V(0, 0, s));
      g.sweep('trim', P, prof, -LX - o, LX + o);
      for (const sx of [-1, 1]) {                         // returns on the gable faces
        const Pg = frameP(V(sx * LX, 0, 0), V(0, 0, 1), Y, V(sx, 0, 0));
        const a = s * (LZ + o), b = s * (LZ - 2.6);
        g.sweep('trim', Pg, prof, Math.min(a, b), Math.max(a, b));
        // the return's sloping top
        g.quad('trim', [Pg(b, c.y1, o), Pg(a, c.y1, o), Pg(a, c.y1 + 0.45, 0), Pg(b, c.y1 + 0.45, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(sx, 2.5, 0));
        g.tri('trim', [Pg(b, c.y1, 0), Pg(b, c.y1, o), Pg(b, c.y1 + 0.45, 0)], [[0, 0], [1, 0], [0, 1]], V(0, 0, -s));
      }
    }
    for (const sx of [-1, 1]) for (const s of [-1, 1]) {   // raking cornices: fascia and soffit under the verge
      const x = sx * (LX + 0.5);
      const p0 = V(x, underAt(LZ + 0.6) - 0.42, s * (LZ + 0.6)), p1 = V(x, underAt(0) - 0.42, 0);
      g.beam('trim', p0, p1, 1.0, 0.85, { up: V(0, 1, 0) });
    }
  }

  // ---------------- roof: metal (old photographs) or composition shingles (NR, 1976); laid on boards
  {
    const g = G('roof');
    const sLen = D.roof.eaveZ / COS;
    for (const s of [-1, 1]) {
      const O = V(0, D.roof.under, s * D.roof.eaveZ), S = V(0, SIN, -s * COS), Dn = V(0, COS, s * SIN);
      const R = (u, sl, d) => O.clone().add(V(u, 0, 0)).addScaledVector(S, sl).addScaledVector(Dn, d);
      const x0 = -LX - D.roof.verge, x1 = LX + D.roof.verge;
      g.quad('roof', [R(x0, 0, D.roof.th), R(x1, 0, D.roof.th), R(x1, sLen + 0.2, D.roof.th), R(x0, sLen + 0.2, D.roof.th)], [[x0, 0], [x1, 0], [x1, sLen], [x0, sLen]], Dn);
      g.quad('roofUnder', [R(x0, 0, 0), R(x1, 0, 0), R(x1, sLen, 0), R(x0, sLen, 0)], [[x0, 0], [x1, 0], [x1, sLen], [x0, sLen]], Dn.clone().negate());
      g.quad('trim', [R(x0, 0, 0), R(x1, 0, 0), R(x1, 0, D.roof.th), R(x0, 0, D.roof.th)], [[0, 0], [1, 0], [1, 1], [0, 1]], S.clone().negate());
      for (const x of [x0, x1]) g.quad('trim', [R(x, 0, 0), R(x, sLen, 0), R(x, sLen, D.roof.th), R(x, 0, D.roof.th)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(Math.sign(x), 0, 0));
    }
    g.box('roof', [-LX - D.roof.verge, underAt(0) + D.roof.th / COS - 0.05, -0.25], [LX + D.roof.verge, underAt(0) + D.roof.th / COS + 0.1, 0.25]);   // ridge cap
  }

  // ---------------- chimneys: four, two each side, rising near the cornice, for the four stoves (NR); stacks PHOTO
  for (const sx of [-1, 1]) for (const s of [-1, 1]) {
    const x = sx * D.chimX, zc = s * (LZ - 0.55);
    G('chimneys').box('brick', [x - 1.1, 15.2, zc - 0.7], [x + 1.1, 20.0, zc + 0.7]);
    G('chimneys').box('brick', [x - 1.3, 20.0, zc - 0.9], [x + 1.3, 20.35, zc + 0.9]);
    G('chimneys').box('dark', [x - 0.6, 20.35, zc - 0.4], [x + 0.6, 20.37, zc + 0.4]);
    // inside: the chimney breast, a slight projection from the wall (NR)
    G('inside').box('plasterIn', [x - 1.3, 0, s * IZ - (s > 0 ? 0.45 : 0)], [x + 1.3, D.ceiling, s * IZ + (s < 0 ? 0.45 : 0)]);
  }

  // ---------------- iron anchors: rosettes and an S on the front gable, S-irons near the ends of the sides (PHOTO)
  {
    const g = G('anchors');
    const rosette = (p, n) => {
      const m = new THREE.Matrix4().lookAt(n, V(0, 0, 0), Y).setPosition(p);
      g.addBuffer('iron', new THREE.CylinderGeometry(0.42, 0.42, 0.05, 16).rotateX(Math.PI / 2), m);
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4;
        g.addBuffer('iron', new THREE.SphereGeometry(0.12, 8, 6).scale(1, 1, 0.5).translate(Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0.04), m);
      }
    };
    // An S: two 240-degree arcs meeting at the middle. The top one runs from its upper right over the top and down to
    // the middle (open to the right), the bottom one from the middle down the right side to its lower left (open to the
    // left). Squeezed a little across, as in the HABS photograph of the front.
    const sIron = (p, n) => {
      const m = new THREE.Matrix4().lookAt(n, V(0, 0, 0), Y).setPosition(p);
      const r = 0.28, arc = Math.PI * 4 / 3;
      g.addBuffer('iron', new THREE.TorusGeometry(r, 0.07, 6, 20, arc).rotateZ(Math.PI / 6).translate(0, r, 0).scale(0.8, 1, 1).translate(0, 0, 0.05), m);
      g.addBuffer('iron', new THREE.TorusGeometry(r, 0.07, 6, 20, arc).rotateZ(Math.PI * 7 / 6).translate(0, -r, 0).scale(0.8, 1, 1).translate(0, 0, 0.05), m);
    };
    rosette(V(-LX - 0.02, 16.3, -11.3), V(-1, 0, 0));
    rosette(V(-LX - 0.02, 16.3, 10.8), V(-1, 0, 0));
    sIron(V(-LX - 0.02, 16.4, 6.6), V(-1, 0, 0));
    for (const s of [-1, 1]) for (const x of [-LX + 3.5, LX - 3.5]) sIron(V(x, 14.3, s * (LZ + 0.02)), V(0, 0, s));
  }

  // ---------------- the date stone in the west gable, in a ring of brick (NR: added after the building was built)
  {
    const s = D.stone;
    const arc = roundArc(s.half, s.y, 24, s.rise);
    const poly = [[s.half, s.y], ...arc.slice(1, -1), [-s.half, s.y]];
    const Pw = frameP(V(-LX, 0, 0), V(0, 0, 1), Y, V(1, 0, 0));          // (z, y, w in from the west face)
    G('dateStone').face('dateStone', poly, [], (q) => Pw(q[0], q[1], -0.03), V(-1, 0, 0), (q) => [(q[0] + s.half) / (2 * s.half), (q[1] - s.y) / s.rise]);
    const outer = roundArc(s.half + s.ring, s.y, 24, s.rise + s.ring);
    const band = [[s.half + s.ring, s.y], ...outer.slice(1, -1), [-s.half - s.ring, s.y], [-s.half, s.y], ...arc.slice(1, -1).reverse(), [s.half, s.y]];
    slab(G('dateStone'), { front: 'brick' }, Pw, band, { w0: -0.05, w1: 0.02 });
  }

  // ---------------- inside: floor, ceiling, vestibule partition and its doors
  slab(G('floor'), { front: 'dark', back: 'floor', side: 'floor' }, PLAN, rect(-IX, IX, -IZ, IZ), { w0: -0.1, w1: 0, front: false });
  slab(G('ceiling'), { front: 'ceil', back: 'roofUnder' }, PLAN, rect(-IX, IX, -IZ, IZ), { w0: D.ceiling, w1: D.ceiling + 0.08 });
  {
    const v = D.vest, Pp = frameP(V(v.x0, 0, 0), V(0, 0, 1), Y, V(1, 0, 0));
    const holes = [-D.door.z, D.door.z].map((z) => rect(z - D.innerDoor.half, z + D.innerDoor.half, 0, D.innerDoor.top));
    slab(G('inside'), { front: 'plasterIn', back: 'plasterIn', side: 'plasterIn', hole: 'trim' }, Pp, rect(-IZ, IZ, 0, D.ceiling), { holes, w0: 0, w1: v.x1 - v.x0 });
    for (const h of holes) {
      const [z0, z1] = [h[0][0], h[1][0]];
      for (const w0 of [-0.06, v.x1 - v.x0]) {             // casings both sides
        slab(G('inside'), { front: 'trim' }, Pp, rect(z0 - 0.35, z0, 0, D.innerDoor.top + 0.35), { w0, w1: w0 + 0.06 });
        slab(G('inside'), { front: 'trim' }, Pp, rect(z1, z1 + 0.35, 0, D.innerDoor.top + 0.35), { w0, w1: w0 + 0.06 });
        slab(G('inside'), { front: 'trim' }, Pp, rect(z0, z1, D.innerDoor.top, D.innerDoor.top + 0.35), { w0, w1: w0 + 0.06 });
      }
      // a door leaf standing open against the partition (GUESS: one is open in the site's photograph)
      const zh = z1 > 0 ? z1 : z0, dir = z1 > 0 ? 1 : -1;
      G('inside').box('door', [v.x1 + 0.05, 0.02, Math.min(zh, zh + dir * 3.45)], [v.x1 + 0.2, D.innerDoor.top - 0.05, Math.max(zh, zh + dir * 3.45)]);
    }
    // baseboards round the sanctuary and vestibule
    for (const s of [-1, 1]) G('inside').box('trim', [-IX, 0, s > 0 ? IZ - 0.05 : -IZ], [IX, 0.55, s > 0 ? IZ : -IZ + 0.05]);
  }

  // ---------------- the pulpit platform between the doors (NR); its desk after the site's photographs
  {
    const g = G('pulpit'), p = D.platform, x0 = D.vest.x1;
    slab(g, { front: 'dark', back: 'floor', side: 'pew' }, PLAN, rect(x0, p.x1, -p.half, p.half), { w0: 0, w1: p.h, front: false });
    slab(g, { front: 'dark', back: 'floor', side: 'pew' }, PLAN, rect(p.x1, p.x1 + 1.0, -2.6, 2.6), { w0: 0, w1: p.h / 2, front: false });
    g.box('pewCap', [p.x1 - 0.05, p.h - 0.06, -p.half], [p.x1 + 0.08, p.h + 0.04, p.half]);
    // the desk (the site's photograph bethanycc10 and Scott Harp's tour video 05ThomasCampbell.mp4, 12:10 and 33:10):
    // a panelled box about 3 ft wide on a plinth, pilasters at the corners, a square sunk panel in a raised one on the
    // front, a projecting top and a book rest; sizes GUESS, scaled from the man standing at it
    const xf = -20.05, xb = -21.85, y0 = p.h;
    g.box('pulpit', [xb - 0.12, y0, -1.68], [xf + 0.12, y0 + 0.42, 1.68]);                       // plinth
    g.box('pulpit', [xb, y0 + 0.42, -1.5], [xf, y0 + 3.05, 1.5]);                                // body
    for (const z of [-1.5, 1.5]) g.box('pulpitPanel', [xf - 0.05, y0 + 0.42, z - 0.16], [xf + 0.06, y0 + 3.05, z + 0.16]);   // pilasters
    g.box('pulpitPanel', [xf, y0 + 1.1, -0.85], [xf + 0.05, y0 + 2.6, 0.85]);                   // raised panel
    g.box('pulpit', [xf + 0.05, y0 + 1.5, -0.42], [xf + 0.08, y0 + 2.2, 0.42]);                 // its sunk square
    g.box('pulpitPanel', [xb - 0.2, y0 + 3.05, -1.85], [xf + 0.2, y0 + 3.27, 1.85]);             // the top
    g.box('pulpit', [xb + 0.1, y0 + 3.27, -1.45], [xf - 0.15, y0 + 3.42, 1.45]);                 // book rest
    g.beam('pulpitPanel', V(xb + 0.25, y0 + 3.47, 0), V(xf - 0.25, y0 + 3.62, 0), 2.7, 0.06, { up: Y });
  }

  // ---------------- recent furnishings: the black Victorian sofa behind the desk and the oak communion table in front
  // of the platform (the site's photograph bethanycc10; the tour video, 12:10). Sizes and shapes GUESS from them.
  {
    const g = G('recentFurn'), y0 = D.platform.h, x0 = -23.8, z0 = -1.7, z1 = 4.8;
    for (const [x, z] of [[x0 + 0.15, z0 + 0.2], [x0 + 0.15, z1 - 0.2], [-22.05, z0 + 0.2], [-22.05, z1 - 0.2]]) g.box('pulpit', [x - 0.1, y0, z - 0.1], [x + 0.1, y0 + 0.4, z + 0.1]);
    g.box('pulpit', [x0, y0 + 0.4, z0], [-21.95, y0 + 1.05, z1]);                                // seat rail
    g.box('sofa', [x0 + 0.1, y0 + 1.05, z0 + 0.45], [-22.0, y0 + 1.45, z1 - 0.45]);              // seat
    g.box('sofa', [x0, y0 + 1.05, z0 + 0.35], [x0 + 0.45, y0 + 2.75, z1 - 0.35]);                // back
    g.box('pulpit', [x0 - 0.05, y0 + 2.7, z0 + 0.3], [x0 + 0.5, y0 + 2.9, z1 - 0.3]);           // top rail
    for (const z of [z0 + 0.22, z1 - 0.22]) {                                                    // scrolled arms
      g.box('sofa', [x0, y0 + 1.05, z - 0.22], [-22.15, y0 + 2.0, z + 0.22]);
      g.addBuffer('pulpit', new THREE.CylinderGeometry(0.3, 0.3, 1.75, 14), new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition((x0 - 22.15) / 2 + 0.05, y0 + 2.05, z));
    }
    const t = G('recentFurn'), xa = -16.45, xc = -14.75, h = 2.55;                              // the table
    t.box('table', [xa - 0.08, h - 0.12, -2.6], [xc + 0.08, h, 2.6]);
    for (const x of [xa + 0.1, xc - 0.1]) for (const z of [-2.35, 2.35]) t.box('table', [x - 0.1, 0, z - 0.1], [x + 0.1, h - 0.12, z + 0.1]);
    for (const z of [-2.35, 2.35]) {
      t.box('table', [xa + 0.1, h - 0.5, z - 0.05], [xc - 0.1, h - 0.3, z + 0.05]);
      t.box('table', [xa + 0.1, 0.3, z - 0.05], [xc - 0.1, 0.45, z + 0.05]);
      for (let k = 1; k <= 4; k++) { const x = xa + 0.1 + (xc - xa - 0.2) * k / 5; t.box('table', [x - 0.05, 0.45, z - 0.04], [x + 0.05, h - 0.5, z + 0.04]); }   // slats
    }
    t.box('table', [xa + 0.1, h - 0.45, -2.3], [xa + 0.2, h - 0.15, 2.3]);
    t.box('table', [xc - 0.2, h - 0.45, -2.3], [xc - 0.1, h - 0.15, 2.3]);
  }

  // ---------------- box pews: a double section in the centre, aisles in line with the doors, single sections at the
  // sides (NR). Painted, with dark cap rails (photographs). Rows and sizes: GUESS from the photographs.
  {
    const g = G('pews'), p = D.pew, a = D.aisle.half, dz = D.door.z;
    const sections = [[-dz + a, 0], [0, dz - a], [-IZ + 0.15, -dz - a], [dz + a, IZ - 0.15]];
    const stoveFree = (x0, x1, z0, z1) => !(Math.abs(z0) > dz && [-D.chimX, D.chimX].some((sx) => x1 > sx - 2.6 && x0 < sx + 2.6));
    for (let xb = p.x0 + p.pitch; xb <= p.x1 + 0.01; xb += p.pitch) {
      const xf = xb - p.pitch;
      for (const [z0, z1] of sections) {
        if (!stoveFree(xf, xb, z0, z1)) continue;
        g.box('pew', [xb - 0.09, 0, z0], [xb, p.h, z1]);                                  // back
        g.box('pewCap', [xb - 0.13, p.h, z0 - 0.02], [xb + 0.04, p.h + 0.1, z1 + 0.02]);
        g.box('seat', [xb - 1.3, p.seat - 0.1, z0 + 0.08], [xb - 0.09, p.seat, z1 - 0.08]);
        g.box('pew', [xb - 1.25, 0, z0 + 0.1], [xb - 0.09, p.seat - 0.1, z0 + 0.18]);   // seat ends
        g.box('pew', [xb - 1.25, 0, z1 - 0.18], [xb - 0.09, p.seat - 0.1, z1 - 0.1]);
        for (const z of [z0, z1]) {                                                       // box ends (the doors on the aisles)
          g.box('pew', [xf + 0.02, 0, z - 0.04], [xb - 0.09, p.h - 0.2, z + 0.04]);
          g.box('pewCap', [xf + 0.02, p.h - 0.2, z - 0.07], [xb - 0.09, p.h - 0.12, z + 0.07]);
        }
        if (Math.abs(xf - p.x0) < 0.01) g.box('pew', [xf, 0, z0], [xf + 0.09, p.h - 0.2, z1]);   // front of the first row
      }
    }
  }

  // ---------------- four pot-bellied stoves at the chimney breasts (NR)
  {
    const g = G('stoves');
    for (const sx of [-1, 1]) for (const s of [-1, 1]) {
      const x = sx * D.chimX, z = s * (IZ - 2.6), tr = (a, b, c) => new THREE.Matrix4().makeTranslation(a, b, c);
      g.addBuffer('iron', new THREE.CylinderGeometry(0.75, 0.9, 0.35, 20), tr(x, 0.75, z));
      g.addBuffer('iron', new THREE.SphereGeometry(1.0, 20, 12, 0, Math.PI * 2, 0.35, 2.4).scale(1, 1.15, 1), tr(x, 1.95, z));
      g.addBuffer('iron', new THREE.CylinderGeometry(0.8, 0.95, 0.3, 20), tr(x, 3.05, z));
      g.addBuffer('iron', new THREE.CylinderGeometry(0.45, 0.6, 0.4, 16), tr(x, 3.4, z));
      for (let k = 0; k < 4; k++) g.addBuffer('iron', new THREE.CylinderGeometry(0.07, 0.1, 0.6, 6), tr(x + Math.cos(k * 1.57 + 0.78) * 0.65, 0.3, z + Math.sin(k * 1.57 + 0.78) * 0.65));
      g.addBuffer('iron', new THREE.CylinderGeometry(0.27, 0.27, 5.2, 12), tr(x, 6.2, z));
      g.addBuffer('iron', new THREE.CylinderGeometry(0.27, 0.27, 2.4, 12).rotateX(Math.PI / 2), tr(x, 8.6, z + s * 1.25));
    }
  }

  // ---------------- four chandeliers (gas, then electric) over the main aisles (NR); after the site's photographs
  {
    const g = G('chandeliers');
    for (const x of [-4, 14]) for (const z of [-D.door.z, D.door.z]) {
      const tr = (a, b, c) => new THREE.Matrix4().makeTranslation(a, b, c);
      g.addBuffer('brass', new THREE.CylinderGeometry(0.04, 0.04, 4.4, 6), tr(x, D.ceiling - 2.2, z));
      g.addBuffer('iron', new THREE.SphereGeometry(0.28, 12, 8), tr(x, 10.4, z));
      for (let k = 0; k < 6; k++) {
        const a = k * Math.PI / 3, ex = x + Math.cos(a) * 1.5, ez = z + Math.sin(a) * 1.5;
        g.beam('iron', V(x, 10.4, z), V(ex, 10.7, ez), 0.06, 0.06);
        g.addBuffer('brass', new THREE.CylinderGeometry(0.12, 0.08, 0.3, 8), tr(ex, 10.85, ez));
        g.addBuffer('shade', new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, 2.1), tr(ex, 11.15, ez));
      }
    }
  }

  // ---------------- the bell cupola, at the very front of the ridge: "probably not part of the original building but
  // added somewhat later to house the church bell", since removed (NR). Redrawn 2026-12-12 from the photograph in Power,
  // Life of W. K. Pendleton (1902), PDF p. 95: a square boarded box about 5 1/2 ft each way, flush with the gable, a
  // ledge near its foot, one tall narrow opening a side, a low hipped cap with wide eaves (PHOTO; sizes from
  // planning/3d-models/bethany-church/measure_cupola.py). The south and east sides are not seen: GUESS, the same.
  {
    const g = G('cupola'), h = 2.8, x0 = -LX + 0.05, x1 = x0 + 2 * h, cx = (x0 + x1) / 2;
    const yb = underAt(h) + D.roof.th, y0 = 28.5, y1 = 32.9, yc = 34.2, o = 0.75, w = 0.75;
    g.box('trim', [x0 + 0.2, yb - 1.2, -h + 0.2], [x1 - 0.2, yc, h - 0.2]);                      // the core behind the openings
    for (const s of [-1, 1]) {
      for (const e of [-1, 1]) {                                                              // boards either side of each opening
        g.box('trim', [cx + (e < 0 ? -h : w), yb - 1.2, s > 0 ? h - 0.2 : -h], [cx + (e < 0 ? -w : h), yc, s > 0 ? h : -h + 0.2]);
        g.box('trim', [s > 0 ? x1 - 0.2 : x0, yb - 1.2, e < 0 ? -h + 0.2 : w], [s > 0 ? x1 : x0 + 0.2, yc, e < 0 ? -w : h - 0.2]);
      }
      for (const [a, b] of [[yb - 1.2, y0], [y1, yc]]) {                                        // below and above it
        g.box('trim', [cx - w, a, s > 0 ? h - 0.2 : -h], [cx + w, b, s > 0 ? h : -h + 0.2]);
        g.box('trim', [s > 0 ? x1 - 0.2 : x0, a, -w], [s > 0 ? x1 : x0 + 0.2, b, w]);
      }
      g.box('dark', [cx - w, y0, s * (h - 0.19) - 0.01], [cx + w, y1, s * (h - 0.19) + 0.01]);
      g.box('dark', [(s > 0 ? x1 - 0.19 : x0 + 0.19) - 0.01, y0, -w], [(s > 0 ? x1 - 0.19 : x0 + 0.19) + 0.01, y1, w]);
      for (let y = y0 + 0.12; y < y1 - 0.1; y += 0.36) {                                        // louvres
        g.box('trim', [cx - w, y, s > 0 ? h - 0.16 : -h + 0.02], [cx + w, y + 0.2, s > 0 ? h - 0.02 : -h + 0.16]);
        g.box('trim', [s > 0 ? x1 - 0.16 : x0 + 0.02, y, -w], [s > 0 ? x1 - 0.02 : x0 + 0.16, y + 0.2, w]);
      }
    }
    g.box('trim', [x0 - 0.14, 27.8, -h - 0.14], [x1 + 0.14, 28.0, h + 0.14]);                    // the ledge
    g.box('trim', [x0 - o + 0.1, yc, -h - o + 0.1], [x1 + o - 0.1, yc + 0.22, h + o - 0.1]);       // the cap's eaves
    g.addBuffer('roof', new THREE.ConeGeometry(Math.SQRT2 * (h + o), 2.9, 4, 1).rotateY(Math.PI / 4), new THREE.Matrix4().makeTranslation(cx, yc + 0.2 + 1.45, 0));
  }

  // ---------------- gutters and downspouts (the 2015 photograph; none in the 1979 HABS photograph of the front): a
  // white box gutter along each eave and a downspout down each corner of the side walls, its head carried out under
  // the cornice to the gutter, a short kick-out at its foot (sizes GUESS). The Gutters switch.
  {
    const g = G('gutters'), zE = D.roof.eaveZ + 0.05, yG = D.roof.under - 0.1;
    for (const s of [-1, 1]) {
      g.box('trim', [-LX - 1.1, yG - 0.34, s > 0 ? zE : zE * -1 - 0.36], [LX + 1.1, yG, s > 0 ? zE + 0.36 : -zE]);
      for (const x of [-LX + 0.45, LX - 0.45]) {
        const zw = s * (LZ + 0.18), zg = s * (zE + 0.18), yTop = D.cornice.y0 - 0.2;
        g.box('trim', [x - 0.13, D.ground + 0.6, zw - 0.13], [x + 0.13, yTop, zw + 0.13]);                  // the pipe
        g.beam('trim', V(x, yTop + 0.05, zw), V(x, yG - 0.3, zg), 0.24, 0.24);                              // the head, out to the gutter
        g.beam('trim', V(x, D.ground + 0.75, zw), V(x, D.ground + 0.15, zw + s * 1.1), 0.24, 0.24);        // the kick-out
      }
    }
  }

  // ---------------- meshes
  const parts = meshes(geos, M, root);

  // ---------------- finishes
  const show = (name, on) => { if (parts[name]) parts[name].visible = on; };
  let cutOn = false;
  const apply = () => {
    M.roof.map = st.roof === 'shingles' ? T.shingles : T.seams;
    M.roof.color.setHex(st.roof === 'shingles' ? 0x77787a : 0x9da3a6);
    M.roof.metalness = st.roof === 'shingles' ? 0 : 0.35;
    M.roof.roughness = st.roof === 'shingles' ? 0.95 : 0.45;
    M.roof.needsUpdate = true;
    show('dateStone', st.datestone === 'on');
    show('cupola', st.cupola === 'on' && !cutOn);
    show('chandeliers', st.lights === 'on');
    parts.chandeliers.userData.noPrint = cutOn;       // with the roof off they hang from nothing
    show('gutters', st.gutters === 'on');
    show('recentFurn', st.furniture === 'on');
    M.door.color.setHex(st.doors === 'green' ? 0x2f4a4a : 0xf2efe6);
  };
  const setFinish = (name, value) => { st[name] = value; apply(); };
  const onCut = (on) => { cutOn = on; apply(); };

  // ---------------- where a visitor may stand
  const canStand = (x, z, y, doorOpen) => {
    if (y > 4) return null;
    const p = D.platform;
    if (x > D.vest.x1 && x < p.x1 - 0.3 && Math.abs(z) < p.half - 0.3) return p.h;
    if (x > D.vest.x1 + 0.4 && x < IX - 0.5 && Math.abs(z) < IZ - 0.5) return 0;
    if (x > -IX + 0.5 && x < D.vest.x0 - 0.4 && Math.abs(z) < IZ - 0.5) return 0;
    if (x >= D.vest.x0 - 0.5 && x <= D.vest.x1 + 0.5 && Math.abs(Math.abs(z) - D.door.z) < D.innerDoor.half - 0.4) return 0;
    if (doorOpen && x > -LX - 3 && x < -IX + 0.6 && Math.abs(Math.abs(z) - D.door.z) < D.door.half - 0.5) return 0;
    return null;
  };

  apply();
  const viewFor = (name) => (name === 'outside' && st.cupola === 'on' ? { mode: 'out', pos: [-74, 18, 60], target: [0, 15, 0] } : null);      // far enough off to see the cupola's top
  return { root, parts, materials: M, viewFor, setFinish, onCut, doors, canStand, floors: [parts.floor, parts.pulpit].filter(Boolean), state: st };
}
