// Cane Ridge Meeting House (near Paris, Bourbon County, Kentucky; built 1791): the 3D model, built in code.
//
// Units are FEET. Axes: x = east, y = up, z = south. The origin is the centre of the main log rectangle; the main
// floor is y = 0. Dimensions come from the Historic American Buildings Survey drawings (HABS KY-20-8: a title sheet and
// 8 sheets, measured Jan. 29 - Feb. 2, 1934), read off the Library of Congress 400 dpi scans: the plans are at
// 1/4" = 1'-0" (100 px per foot), the elevations and sections at 3/8" = 1'-0" (150 px per foot). Figured dimensions
// are quoted as feet-and-inches; the rest were measured on the scans. HIST: from the HABS data pages (the account of the
// 1932 restoration). GUESS: no source. See planning/3d-models/cane-ridge/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, logWall, makeCourses, snapToCourses, openingFrame, sashWindow, slab, ring, rect, frameP, PLAN, roofPlane, bench, std, meshes, seeded } from '../kit.js';
import { S as SH, buildShrine, shrineMaterials } from './cane-ridge-shrine.js';
import { F as FU, buildFurnishings, furnishingMaterials } from './cane-ridge-furnishings.js';
import { campGround } from '../camp-ground.js';

export const D = {
  // ---- the log rectangle (first floor plan: 29'-9" by 48'-7" over the logs; walls 6 1/2")
  LX: 48.583 / 2, LZ: 29.75 / 2, t: 0.54,
  // ---- the offsets ("alcoves") in the middle of each side wall: 9'-3" long, 1'-11 1/2" out on the north, 1'-10 1/2" south
  AX: 9.25 / 2, AN: 1.96, AS: 1.875,
  logBase: -0.55, wallTop: 14.0,        // bottom of the sill logs; top of the walls = underside of the tie beams (sections)
  over: 0.32,                           // log ends standing past the corners (elevations)
  ground: -1.35,                        // grade (elevations, cross section: the floor stands 1'-4" to 1'-8" above it)
  footing: -1.9,
  // ---- openings (elevations, plan). Sizes over the frames; the clear openings are inside them.
  door: { half: 2.17, top: 6.63, b: 0.33 },                    // 3'-8" clear (plan), about 6'-4" high (elevations)
  upper: { half: 1.83, v0: 7.95, b: 0.33 },                    // gallery doors over the end doors: 3'-0" x 6'-0" (balcony plan)
  win: { at: 10.42, half: 1.375, v0: 3.0, v1: 7.15, b: 0.2 },  // 8'-10" from each end to the 3'-2" opening (plan); size: elevations
  // the side windows as glazed in the years of the weatherboards: taller, with sashes (the plate in Rogers 1910, PDF p. 44:
  // about 2 1/2 ft by 6 ft, the sill some 3 1/2 ft above the ground; the survey noted that the openings had been altered)
  tall: { half: 1.375, v0: 2.3, v1: 8.45, b: 0.2 },
  pulpitWin: { half: 1.37, v0: 5.7, v1: 10.1, b: 0.2 },        // the high window behind the pulpit, 2'-4" (plan, north elevation)
  // ---- roof (cross section): tie beams 10" x 12" oak from 14'-0" to 15'-0"; ridge about 27'-8" above the floor
  tieY: 14.0, tieTop: 15.0, ties: [-23.875, -11.85, 0, 11.85, 23.875],   // trusses at the quarter points (longitudinal section)
  ridge: 27.45,                         // the rafters' tops meet here; laths and shakes add about 3 in.
  pitch: 0.733,                         // rise per foot of run (36 degrees), from the ridge and the eaves in the section
  eaveZ: 17.3,                          // rafter tails
  verge: 0.45,                          // roof beyond the gables
  queenZ: 6.75,                         // queen posts 6'-9" each side of the centre line
  cover: 0.25,
  // ---- gallery (balcony plan, sections): floor 8'-0" up; beams 11'-8" in from the end walls; an open well in front of
  // the pulpit, the north half of the middle bay
  galleryY: 8.0, beamX: 11.85, wellZ: 0, railH: 2.69,          // newel 32 1/4" (detail sheet)
  postZ: 4.0,                                                  // posts 11 ft and 19 ft from the north wall (plan, cross section)
  WB: 0.42,                                                    // weatherboards stood out over the log ends (GUESS)
};
const { LX, LZ, t, AX, AN, AS, WB } = D;
const IX = LX - t, IZ = LZ - t;                                // inner faces of the main walls
const ang = Math.atan(D.pitch), SIN = Math.sin(ang), COS = Math.cos(ang);
const rafterTop = (z) => D.ridge - D.pitch * Math.abs(z);

// ------------------------------------------------------------------ viewer settings
export const CONFIG = {
  title: 'Cane Ridge Meeting House',
  file: 'cane-ridge-meeting-house',
  stl: { scale: 100, header: 'Cane Ridge Meeting House, HABS KY-20-8, 1:100, millimetres' },
  eye: 5.25,
  ground: D.ground,
  center: [0, 0, 0],
  fov: { out: 40, in: 64 },
  exposure: { out: 1.0, in: 1.35 },
  fog: [260, 900],
  sun: { pos: [70, 105, 90], target: [0, 8, 0], box: 48, far: 320, mapSize: 2048, intensity: 2.8 },
  orbit: { min: 26, max: 170, polar: 1.52, box: [[-34, 0, -84], [34, 26, 26]], safe: 52, safeY: 14 },
  inLights: [[0, 12.5, -7, 0xfff3e2, 170], [-15, 6.5, 0, 0xfff1de, 90], [15, 6.5, 0, 0xfff1de, 90], [0, 6.2, 9, 0xfff1de, 80], [0, 21, 0, 0xfff3e2, 120]],
  horizon: { hills: 0.45 },                    // the gently rolling Bluegrass (far woods: kit.js horizonWoods)
  // the trees keep clear of the camp ground on the north side (2026-12-12)
  trees: { n: 20, rMin: 82, rMax: 150, seed: 31, keep: (x, z) => !(z < -50 && z > -116 && Math.abs(x) < 62) },
  layers: { end: -1, sFloor: -1 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: ['roof', 'ceiling', 'shrineRoof', 'shrineCeil', 'shrineFrame'],
  views: {
    outside: { mode: 'out', pos: [-50, 15, 54], target: [0, 10, 0] },
    inside: { mode: 'in', pos: [0, 0, 1.2], yaw: 0, pitch: 6 },
    pulpit: { mode: 'in', pos: [0, 1.6, -14.6], yaw: 180, pitch: 2 },
    gallery: { mode: 'in', pos: [17.5, 8, 0], yaw: 50, pitch: -15 },
    roof: { mode: 'in', pos: [-4, 0, -6], yaw: 70, pitch: 58 },
    camp: { mode: 'out', pos: [25, 9, -124], target: [2, 4, -66], preset: '1801' },
    plan: { mode: 'out', pos: [0, 92, 0.5], target: [0, 0, 0], cut: true },
  },
  reveal: {
    exterior: 'out', chinking: 'out', shutters: 'out', ladder: 'out:-64,16,24:-20,7,0',
    eastdoor: 'out:60,14,28:20,6,0', interior: 'inside', gallery: 'inside', floor: 'inside',
    pulpit: (v) => (v === 'east' ? 'in:-13,1.2,-92,0' : 'inside'),
    camp: (v) => (v === 'on' ? 'camp' : 'outside'), seats: 'inside', stairs: 'in:-6,6,118,6', shrine: 'out',
  },
  hint: {},
};

// ------------------------------------------------------------------ materials
function makeMaterials(T) {
  const logs = [0xecdcc4, 0xdecbb0, 0xceba9c].map((c) => std({ map: T.logFace, color: c, roughness: 0.92 }));
  return {
    log1: logs[0], log2: logs[1], log3: logs[2],
    end: std({ map: T.endGrain, color: 0xc8b9a2, roughness: 0.95 }),
    chink: std({ map: T.chinkMud, color: 0xc9b9a0, roughness: 1 }),
    rubble: std({ map: T.rubble, color: 0xb0a898, roughness: 0.95 }),
    timber: std({ map: T.timber, color: 0xd9cdb9, roughness: 0.85 }),
    frame: std({ map: T.boardsGrey, color: 0xd8cfc2, roughness: 0.9 }),
    door: std({ map: T.boardsGrey, color: 0xc9c0b2, roughness: 0.9 }),
    doorIn: std({ map: T.boards, color: 0xd9c8b0, roughness: 0.85 }),
    floor: std({ map: T.floorOak, color: 0xe0d2bf, roughness: 0.75 }),
    earth: std({ map: T.earth, color: 0xa49482, roughness: 1 }),
    shakes: std({ map: T.shakes, roughness: 0.95 }),
    under: std({ map: T.shakesUnder, color: 0xd6c8b4, roughness: 1 }),
    gable: std({ map: T.shakes, roughness: 0.95 }),
    clap: std({ map: T.clapWhite, roughness: 0.8 }),
    trim: std({ color: 0xece8de, roughness: 0.7 }),
    plaster: std({ map: T.plaster, roughness: 0.95 }),
    rail: std({ map: T.timber, color: 0xa4644a, roughness: 0.55 }),
    bench: std({ map: T.timberDark, color: 0xc4b39c, roughness: 0.8 }),
    pulpit: std({ map: T.boards, color: 0xc7b49a, roughness: 0.8 }),
    iron: std({ color: 0x2f2c29, roughness: 0.6, metalness: 0.5 }),
    grass: std({ map: T.grass, roughness: 1 }),
    pew: std({ map: T.timberDark, color: 0x5a4030, roughness: 0.5 }),
    stepStone: std({ map: T.stone, color: 0xc4bdb1, roughness: 0.95 }),
    lampShade: std({ color: 0xf2f0ea, roughness: 0.45, side: THREE.DoubleSide }),
    bulb: std({ color: 0xffffff, emissive: 0xfff0d0, emissiveIntensity: 1.4 }),
    glassPane: std({ color: 0xb9ccd2, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    ...shrineMaterials(T, std), ...furnishingMaterials(T, std),
  };
}

// A wall's frame: outer-face line from O along T, outward normal N. P(u, v, w): w in from the outer face.
const wallP = (O, T, N) => frameP(O, T, Y, N.clone().negate());

// ------------------------------------------------------------------ the building
export function build(T) {
  const M = makeMaterials(T);
  const root = new THREE.Group();
  root.name = 'Cane Ridge Meeting House';
  const geos = {};
  const G = (name) => geos[name] || (geos[name] = new Geo());
  const st = { exterior: 'logs', interior: 'logs', gallery: 'on', pulpit: 'raised', eastdoor: 'open', ladder: 'on', shutters: 'open', chinking: 'mud', floor: 'puncheon', camp: 'on',
    seats: 'puncheon', stairs: 'off', shrine: 'off' };
  const rand = seeded(17);

  // ---------------- log courses: the walls running east-west (sides, offsets) and north-south (ends, returns) interleave
  const A = makeCourses(D.logBase, D.wallTop, 10, { seed: 3, gapFrac: 0.22 });
  const B = [[D.logBase, 0.12], ...makeCourses(0.18, D.wallTop, 9, { seed: 5, gapFrac: 0.22 })];
  const keys = { log: ['log1', 'log2', 'log3'], end: 'end', chink: 'chink' };
  const o = D.over, ins = 0;                                // log ends showing inside, at the openings into the offsets

  // Every wall: outer-face start O, direction T, outward N, length L, courses, log ends, chinking, openings. Kept for the
  // foundation, plaster and weatherboard: inner = the plastered u range; wb = the weatherboarded u range; fd = foundation.
  const walls = [];
  const addWall = (name, O, T, N, L, courses, ends, chink, holes, extra) => {
    const P = wallP(O, T, N);
    walls.push({ name, O, T, N, L, P, holes, ...extra });
    // the side walls are cut twice: with the survey's window openings, and with the taller ones of the glazed years
    const two = holes.some((h) => h.tall), seed = walls.length * 13 + 1;
    for (const [part, cut] of two ? [['logsWin', 'cut'], ['logsTall', 'tall']] : [['logs', 'cut']]) logWall(G(part), P, { courses, t, holes: holes.map((h) => h[cut]), keys, ends, chink, seed, u0: 0, u1: L });
  };
  const doorHole = (uc) => ({ kind: 'door', uc, cut: [uc - D.door.half, uc + D.door.half, D.logBase - 0.01, D.door.top] });
  const upperHole = (uc) => ({ kind: 'upper', uc, cut: [uc - D.upper.half, uc + D.upper.half, D.upper.v0, D.wallTop + 0.01] });
  // windows are cut between log courses (the side walls and offsets are all B courses): snapped, or the logs they touch
  // leave a slot under the sill (until 2026-11-25)
  const winHole = (uc, w = D.win) => {
    const cut = (o) => { const [s0, h1] = snapToCourses(B, o.v0, o.v1); return [uc - o.half, uc + o.half, s0, h1]; };
    return { kind: 'win', uc, cut: cut(w), tall: w === D.win ? cut(D.tall) : null, w };
  };

  // end walls (east, west): A courses; their logs stand past the side walls at both corners
  for (const [name, O, T, N] of [['east', V(LX, 0, -LZ), V(0, 0, 1), V(1, 0, 0)], ['west', V(-LX, 0, LZ), V(0, 0, -1), V(-1, 0, 0)]]) {
    addWall(name, O, T, N, 2 * LZ, A, [-o, 2 * LZ + o], [0, 2 * LZ], [doorHole(LZ), upperHole(LZ)],
      { inner: [t, 2 * LZ - t], wb: [-WB, 2 * LZ + WB], fd: [-0.12, 2 * LZ + 0.12] });
  }
  // side walls in three parts each: two main runs and the offset between them
  const run = LX - AX;                                         // from a corner to the offset's outer face
  for (const side of [-1, 1]) {                                // -1 north, +1 south
    const z0 = side * LZ, a = side < 0 ? AN : AS, za = side * (LZ + a), N = V(0, 0, side);
    for (const [nm, O, T] of [['e', V(LX, 0, z0), V(-1, 0, 0)], ['w', V(-LX, 0, z0), V(1, 0, 0)]]) {
      addWall(`side${side}${nm}`, O, T, N, run, B, [-o, run + t + ins], [0, run + t], [winHole(D.win.at)],
        { inner: [t, run + t], wb: [-WB, run - WB], fd: [-0.12, run + t] });
    }
    for (const [nm, x, Nx] of [['e', AX, 1], ['w', -AX, -1]]) {
      addWall(`ret${side}${nm}`, V(x, 0, za), V(0, 0, -side), V(Nx, 0, 0), a, A, [-o, a + t + ins], [0, a + t], [],
        { inner: [t, a + t], wb: [-WB, a - WB], fd: [0, a + t] });
    }
    addWall(`alc${side}`, V(side < 0 ? AX : -AX, 0, za), V(side < 0 ? -1 : 1, 0, 0), N, 2 * AX, B, [-o, 2 * AX + o], [0, 2 * AX],
      side < 0 ? [winHole(AX, D.pulpitWin)] : [], { inner: [t, 2 * AX - t], wb: [-WB, 2 * AX + WB], fd: [-0.12, 2 * AX + 0.12] });
  }

  // ---------------- foundation: native stone under the logs (HABS data pages; new rock above the ground in 1932: HIST)
  for (const w of walls) slab(G('found'), { front: 'rubble' }, w.P, rect(w.fd[0], w.fd[1], D.footing, D.logBase), { w0: -0.14, w1: t + 0.1 });

  // ---------------- frames, door sills, doors, shutters
  const doors = [];
  const shutters = [];
  // a hinged leaf: wrapper at the hinge with local axes (Dh along the leaf, up, Dh x up); the inner pivot turns about y
  const leafGroup = (name, hinge, Dh) => {
    const wrap = new THREE.Group();
    wrap.name = name;
    wrap.position.copy(hinge);
    const Z = Dh.clone().cross(Y).normalize();
    wrap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Dh, Y, Z));
    const pivot = new THREE.Group();
    pivot.name = name + ' (hinge)';
    wrap.add(pivot);
    root.add(wrap);
    return { wrap, pivot };
  };
  // a ledged board door W x H: boards toward the opening (local z < 0), battens, braces, hinges and latch inside
  const boardLeaf = (W, H) => {
    const g = new Geo();
    g.box('door', [0.02, 0, -0.1], [W - 0.02, H, -0.01]);
    for (const y of [0.55, H / 2, H - 0.6]) g.box('doorIn', [0.08, y - 0.25, -0.01], [W - 0.08, y + 0.25, 0.08]);
    for (const [y0, y1] of [[0.8, H / 2 - 0.25], [H / 2 + 0.25, H - 0.85]]) g.beam('doorIn', V(0.35, y0, 0.035), V(W - 0.35, y1, 0.035), 0.42, 0.09, { up: V(0, 0, 1) });
    for (const y of [0.55, H - 0.6]) g.box('iron', [0.0, y - 0.07, 0.08], [W * 0.62, y + 0.07, 0.11]);    // strap hinges
    g.box('doorIn', [W - 0.55, H * 0.52, 0.08], [W - 0.1, H * 0.52 + 0.15, 0.16]);                       // wooden latch
    return g;
  };
  for (const w of walls) {
    for (const h of w.holes) {
      const [u0, u1, v0, v1] = h.cut;
      if (h.kind === 'door') {
        openingFrame(G('frames'), 'frame', w.P, u0, u1, 0, v1, t, { b: D.door.b, sill: false, face: 0 });
        slab(G('frames'), { front: 'timber' }, w.P, rect(u0, u1, D.logBase, 0.0), { w0: -0.1, w1: t + 0.05 });   // sill timber
        // the door hangs at the inner face and opens into the room (plan; HABS cross section shows its inside)
        const clearW = (u1 - u0) - 2 * D.door.b, H = v1 - D.door.b - 0.02;
        const lg = leafGroup(`${w.name} door`, w.P(u0 + D.door.b, 0.01, t - 0.03), w.T.clone());
        const m = boardLeaf(clearW, H).mesh(M, `${w.name} door leaf`);
        m.castShadow = m.receiveShadow = true;
        lg.pivot.add(m);
        const out = w.P(h.uc, 0, -9), mid = w.P(h.uc, 0, t / 2), inn = w.P(h.uc, 0, t + 5.5);
        doors.push({ id: w.name, pivot: lg.pivot, sign: -1, open: 1.62, leaf: m,
          route: { out: [out.x, 0, out.z], mid: [mid.x, 0, mid.z], in: [inn.x, 0, inn.z] },
          hit: (p) => {
            const r = p.clone().sub(w.O), dn = r.dot(w.N), du = r.dot(w.T);
            return dn > -t - 0.3 && dn < 0.4 && Math.abs(du - h.uc) < clearW / 2 && p.y > -0.2 && p.y < H;
          },
          enabled: () => !(w.name === 'east' && st.eastdoor === 'closed') });
      } else if (h.kind === 'upper') {
        openingFrame(G('frames'), 'frame', w.P, u0, u1, v0, v1 - 0.01, t, { b: D.upper.b, face: 0 });
        const clearW = (u1 - u0) - 2 * D.upper.b, H = (v1 - v0) - 2 * D.upper.b;
        const lg = leafGroup(`${w.name} gallery door`, w.P(u0 + D.upper.b, v0 + D.upper.b, t - 0.03), w.T.clone());
        const m = boardLeaf(clearW, H).mesh(M, `${w.name} gallery door leaf`);
        m.castShadow = m.receiveShadow = true;
        lg.pivot.add(m);
        lg.pivot.rotation.y = -0.35;                         // left ajar (GUESS)
        w.upperLeaf = lg.wrap;
      } else {
        const ww = h.w;
        openingFrame(G('framesWin'), 'frame', w.P, u0, u1, v0, v1, t, { b: ww.b, face: 0 });
        {                                                    // the glazed sash of the weatherboarded years (its panes: the plate, as near as it can be read)
          const [a0, a1, c0, c1] = h.tall || h.cut, b = h.tall ? 0.1 : ww.b;
          openingFrame(G('framesTall'), 'trim', w.P, a0, a1, c0, c1, t, { b, face: 0 });
          sashWindow(G('sash'), G('sashGlass'), w.P, a0 + b, a1 - b, c0 + b, c1 - b, 0.2, { cols: 3, rows: h.tall ? 6 : 4, rails: [h.tall ? 3 : 2], key: 'trim', glass: 'glassPane' });
        }
        // a board shutter hung outside on strap hinges (elevations), swinging out (plan). Dh x up = N: local z points out.
        const clearW = (u1 - u0) - 2 * ww.b, H = (v1 - v0) - 2 * ww.b + 0.04;
        const Dh = Y.clone().cross(w.N).normalize();
        const hu = Dh.dot(w.T) > 0 ? u0 + ww.b - 0.02 : u1 - ww.b + 0.02;
        const lg = leafGroup(`${w.name} shutter`, w.P(hu, v0 + ww.b - 0.02, -0.12), Dh);
        const g = new Geo();
        g.box('door', [0, 0, 0], [clearW + 0.04, H, 0.09]);
        for (const y of [0.45, H - 0.45]) g.box('iron', [-0.02, y - 0.05, 0.09], [clearW * 0.7, y + 0.05, 0.12]);
        const m = g.mesh(M, `${w.name} shutter leaf`);
        m.castShadow = m.receiveShadow = true;
        lg.pivot.add(m);
        shutters.push({ ...lg, wall: w, home: lg.wrap.position.clone() });
      }
    }
  }

  // ---------------- floors: oak boards over the room and the two offsets (HABS: "new wood floor", 1932)
  const outline = [[-IX, -IZ], [-AX + t, -IZ], [-AX + t, -(LZ + AN - t)], [AX - t, -(LZ + AN - t)], [AX - t, -IZ], [IX, -IZ],
    [IX, IZ], [AX - t, IZ], [AX - t, LZ + AS - t], [-AX + t, LZ + AS - t], [-AX + t, IZ], [-IX, IZ]];
  slab(G('floor'), { front: 'timber', back: 'floor', side: 'timber' }, PLAN, outline, { w0: -0.12, w1: 0, front: false });
  // or a floor of packed earth, "dirt floor at completion" (Encyclopedia of the Stone-Campbell Movement, 2004, p. 163),
  // filled up to the sill so the benches, posts and doors stand as before (the level: GUESS)
  slab(G('floorEarth'), { front: 'earth', back: 'earth', side: 'earth' }, PLAN, outline, { w0: -0.5, w1: 0, front: false, uv: (q) => [q[0] * 0.8, q[1] * 0.8] });

  // ---------------- pulpit platforms (plan: in the north offset) and desks (GUESS: a plain board desk)
  const platform = (name, poly, h) => slab(G(name), { front: 'timber', back: 'floor', side: 'pulpit' }, PLAN, poly, { w0: 0, w1: h, front: false });
  const zb = -(LZ + AN - t);
  platform('platformN', [[-3.8, zb], [3.8, zb], [3.8, -11.7], [2.8, -10.7], [-2.8, -10.7], [-3.8, -11.7]], 0.5);
  const desk = (g, cx, cz, F, w = 3.0, d = 1.5) => {
    const U = V(-F.z, 0, F.x);
    const at = (u, y, f) => V(cx, 0, cz).addScaledVector(U, u).addScaledVector(F, f).setY(y);
    g.obox('pulpit', at(0, 0.5 + 1.75, 0), U, Y, F, [w / 2, 1.75, d / 2]);
    g.obox('timber', at(0, 4.08, 0.1), U, Y, F, [w / 2 + 0.12, 0.08, d / 2 + 0.2]);
    g.beam('pulpit', at(0, 4.2, -0.35), at(0, 4.45, 0.35), w - 0.3, 0.06, { up: Y });
  };
  desk(G('platformN'), 0, -13.0, V(0, 0, 1));
  platform('platformE', [[19.6, -3.6], [IX, -3.6], [IX, 3.6], [19.6, 3.6]], 0.5);
  desk(G('platformE'), 21.4, 0, V(-1, 0, 0));

  // ---------------- benches after the HABS detail (sheet 8): slab seat on splayed legs, rail-and-board back. The bench
  // drawn is 11'-7" long; these are 11'-0" to clear the gallery posts. Their number and layout are a GUESS.
  const north = V(0, 0, -1), eastF = V(1, 0, 0);
  for (const z of [-3.1, -5.8, -8.5]) for (const x of [-5.85, 5.85]) bench(G('benchesN'), 'bench', V(x, 0, z), north, 11.0);
  for (const z of [-3.1, -5.8, -8.5, -11.2]) for (const x of [-18.0, 18.0]) bench(G('benchesN'), 'bench', V(x, 0, z), north, 11.0);
  for (const z of [2.9, 5.6, 8.3, 11.0, 13.3]) for (const x of [-18.0, -5.85, 5.85, 18.0]) bench(G('benchesN'), 'bench', V(x, 0, z), north, 11.0);
  for (let x = 17.2; x > -23; x -= 2.75) for (const z of [-8.1, 8.1]) bench(G('benchesE'), 'bench', V(x, 0, z), eastF, 11.58);

  // ---------------- pews (backed, closed ends, dark stained): "new pews were built" in 1882 and "the 1882 floor and pews
  // were retained" in 1932, "arranged in a 'U' configuration around the boxed pulpit" (Encyclopedia of the
  // Stone-Campbell Movement, 2004, p. 163). Their form and the U: the tour videos and the site's panorama from the pulpit
  // (images11/CaneRidgeMuseum05.jpg): rows facing the pulpit in the middle, rows facing the middle in each end bay.
  // Sizes: GUESS from the photographs.
  const pew = (g, C, F, L, k = 'pew', kEnd = k) => {
    const Fh = F.clone().normalize(), U = V(-Fh.z, 0, Fh.x);
    const at = (u, y, f) => C.clone().addScaledVector(U, u).addScaledVector(Fh, f).setY(C.y + y);
    g.obox(k, at(0, 1.45, 0.05), U, Y, Fh, [L / 2 - 0.1, 0.07, 0.62]);                       // seat
    g.obox(k, at(0, 2.3, -0.68), U, Y, Fh, [L / 2 - 0.1, 0.85, 0.05]);                       // back
    g.obox(k, at(0, 3.18, -0.7), U, Y, Fh, [L / 2, 0.05, 0.11]);                             // cap
    g.obox(k, at(0, 0.7, -0.6), U, Y, Fh, [L / 2 - 0.1, 0.7, 0.04]);                         // board under the back
    for (const e of [-1, 1]) g.obox(kEnd, at(e * (L / 2 - 0.05), 1.6, -0.08), U, Y, Fh, [0.06, 1.6, 0.8]);   // ends
  };
  for (const z of [-3.1, -5.8, -8.5]) for (const x of [-5.85, 5.85]) pew(G('pewsU'), V(x, 0, z), north, 10.6);
  for (const z of [2.9, 5.6, 8.3, 11.0, 13.25]) for (const x of [-5.85, 5.85]) pew(G('pewsU'), V(x, 0, z), north, 10.6);
  for (const sx of [-1, 1]) for (const x of [13.4, 16.1, 18.8, 21.5]) {
    pew(G('pewsU'), V(sx * x, 0, -7.9), V(-sx, 0, 0), 10.6);                                      // north of the door
    pew(G('pewsU'), V(sx * x, 0, 6.3), V(-sx, 0, 0), 8.0);                                        // south of it, short of the stairs
  }
  // 1882-1932: both sides of a wide centre aisle, from the communion table back (the plate in Rogers 1910, PDF p. 19)
  { const E = FU.east; for (let x = E.firstPew; x > -22.5; x -= 2.75) for (const s of [-1, 1]) pew(G('pewsE'), V(x, 0, s * (E.aisle + E.pewL / 2)), eastF, E.pewL, 'pewOld', 'pewOldEnd'); }

  // ---------------- the boxed pulpit in the north offset: "a raised boxed pulpit was set in the north alcove" (1791) and
  // was removed in 1882 (Encyclopedia, p. 163). Its form here is the one there today (the tour videos, 03CaneRidge02 at
  // 0:31, and the site's photographs): a front of upright boards across the offset, about 5 1/2 ft high, a book board on
  // top, a cross on the front; the platform inside about 1 1/2 ft up. Sizes GUESS; the 1791 pulpit's form is not recorded.
  {
    const g = G('pulpitBox'), hw = AX - t, zf = -12.95, top = 5.6;
    g.box('pulpit', [-hw, 0, zf - 0.14], [hw, top, zf]);                                          // front boards
    g.box('timber', [-hw - 0.12, top, zf - 0.42], [hw + 0.12, top + 0.13, zf + 0.12]);            // book board
    for (const sx of [-1, 1]) g.box('pulpit', [sx * hw - 0.07, 0, -IZ], [sx * hw + 0.07, top, zf]);   // sides, to the wall line
    for (const sx of [-1, 1]) g.box('timber', [sx * hw - 0.1, 0, zf - 0.1], [sx * hw + 0.1, top + 0.13, zf + 0.06]);   // corner posts
    slab(G('pulpitBox'), { front: 'timber', back: 'floor', side: 'pulpit' }, PLAN, rect(-hw, hw, -(LZ + AN - t), zf - 0.14), { w0: 0, w1: 1.6, front: false });
    // the communion table and two ladder-backed chairs in front of it (videos; with the pews)
    const tb = G('table');
    tb.box('timber', [-0.13, 2.25, zf], [0.13, 4.85, zf + 0.12]);                                 // the cross on the front (today)
    tb.box('timber', [-0.8, 4.0, zf], [0.8, 4.25, zf + 0.12]);
    tb.box('pulpit', [-2.6, 2.45, -11.6], [2.6, 2.6, -10.2]);
    for (const [x, z] of [[-2.4, -11.45], [2.4, -11.45], [-2.4, -10.35], [2.4, -10.35]]) tb.box('timber', [x - 0.12, 0, z - 0.12], [x + 0.12, 2.45, z + 0.12]);
    tb.box('timber', [-2.35, 2.1, -11.5], [2.35, 2.45, -10.3]);
    for (const sx of [-1, 1]) {
      const cx = sx * 3.6, cz = -11.2;
      tb.box('pulpit', [cx - 0.75, 1.45, cz - 0.7], [cx + 0.75, 1.55, cz + 0.7]);
      for (const [dx, dz, h] of [[-0.65, -0.6, 3.9], [0.65, -0.6, 3.9], [-0.65, 0.6, 1.45], [0.65, 0.6, 1.45]]) tb.box('timber', [cx + dx - 0.07, 0, cz + dz - 0.07], [cx + dx + 0.07, h, cz + dz + 0.07]);
      for (const y of [2.2, 2.8, 3.4]) tb.box('timber', [cx - 0.62, y, cz - 0.64], [cx + 0.62, y + 0.22, cz - 0.56]);
    }
  }

  // ---------------- stairs to the gallery: "Stairs for the gallery were built" in the 1932 restoration (Encyclopedia,
  // p. 163); HABS photo 4 (Feb. 1934) shows one rising under the gallery, the panorama from the pulpit one in each end bay.
  // Not on the survey's plans: their places (along the south wall, rising toward the end walls) are a GUESS.
  const STAIR = { x0: 12.6, x1: 21.6, z0: IZ - 2.65, z1: IZ - 0.05, n: 11 };
  for (const sx of [-1, 1]) {
    const g = G('stairs'), { x0, x1, z0, z1, n } = STAIR, rise = D.galleryY / n, go = (x1 - x0) / n;
    for (let k = 0; k < n - 1; k++) {
      const xa = sx * (x0 + go * k), xb = sx * (x0 + go * (k + 1.15));
      g.box('timber', [Math.min(xa, xb), rise * (k + 1) - 0.12, z0 + 0.12], [Math.max(xa, xb), rise * (k + 1), z1 - 0.12]);
    }
    for (const z of [z0 + 0.06, z1 - 0.06]) g.beam('timber', V(sx * (x0 - 0.3), 0.3, z), V(sx * (x1 + 0.1), D.galleryY - 0.25, z), 0.14, 0.85, { up: V(0, 0, 1) });
    g.beam('rail', V(sx * x0, 3.1, z0 - 0.05), V(sx * (x1 - 0.6), D.galleryY + 2.6, z0 - 0.05), 0.2, 0.15, { up: V(0, 0, 1) });
    g.box('rail', [sx * x0 - 0.12, 0, z0 - 0.17], [sx * x0 + 0.12, 3.3, z0 + 0.07]);
  }

  // ---------------- steps of stone to the end doors, with iron handrails (the shrine's floor is below the sill: videos)
  for (const sx of [-1, 1]) {
    const g = G('steps');
    for (const [k, y] of [[0, -0.83], [1, -0.42]]) g.box('stepStone', [sx > 0 ? LX : -LX - 2.3 + k * 1.1, SH.floor - 0.05, -2.6], [sx > 0 ? LX + 2.3 - k * 1.1 : -LX, y, 2.6]);
    for (const z of [-2.45, 2.45]) {
      g.box('iron', [sx * (LX + 2.1) - 0.05, SH.floor, z - 0.05], [sx * (LX + 2.1) + 0.05, SH.floor + 3.0, z + 0.05]);
      g.beam('iron', V(sx * (LX + 2.1), SH.floor + 2.95, z), V(sx * (LX + 0.15), 2.9, z), 0.08, 0.08);
    }
  }

  // ---------------- electric lamps hung from the tie beams, white shades (today: videos, panorama)
  for (const x of [-D.ties[1], 0, D.ties[1]]) for (const z of [-7, 7]) {
    const g = G('lamps');
    g.box('iron', [x - 0.02, 12.6, z - 0.02], [x + 0.02, D.tieY, z + 0.02]);
    g.addBuffer('lampShade', new THREE.CylinderGeometry(0.15, 0.75, 0.45, 18, 1, true), new THREE.Matrix4().makeTranslation(x, 12.4, z));
    g.addBuffer('bulb', new THREE.SphereGeometry(0.18, 12, 8), new THREE.Matrix4().makeTranslation(x, 12.2, z));
  }

  // ---------------- the gallery: beams, joists, posts, floor, cherry rail, benches (balcony plan, sections, details)
  {
    const g = G('gallery'), gy = D.galleryY, bt = gy - 0.08;  // floor boards on the beams and joists
    const bx = D.beamX;
    for (const x of [-bx, bx]) g.box('timber', [x - 0.33, bt - 1.17, -IZ], [x + 0.33, bt, IZ]);           // 8" x 14" beams
    for (const x of [-IX + 0.33, IX - 0.33]) g.box('timber', [x - 0.33, bt - 1.0, -IZ], [x + 0.33, bt, IZ]); // beams at the end walls
    g.box('timber', [-bx, bt - 1.0, D.wellZ], [bx, bt, D.wellZ + 0.58]);                                   // 7" x 12" beam at the well
    g.box('timber', [-0.31, bt - 1.0, D.wellZ + 0.58], [0.31, bt, IZ]);                                   // 7 1/2" x 12" beam
    for (let z = -IZ + 0.9; z < IZ - 0.3; z += 2.0) for (const s of [-1, 1]) {                            // 3" x 10" joists, end bays
      if (z > IZ - 2.9) continue;                         // trimmed over the 1932 stairs (GUESS), a header instead
      g.box('timber', [s > 0 ? bx + 0.33 : -IX + 0.66, bt - 0.75, z - 0.13], [s > 0 ? IX - 0.66 : -bx - 0.33, bt, z + 0.13]);
    }
    for (let z = D.wellZ + 2.0; z < IZ - 0.3; z += 2.0) for (const s of [-1, 1]) {                        // 3" x 8" joists, south bay
      g.box('timber', [s > 0 ? 0.31 : -bx + 0.33, bt - 0.67, z - 0.13], [s > 0 ? bx - 0.33 : -0.31, bt, z + 0.13]);
    }
    const post = (x, z) => {                                  // "solid oak posts" on plinths (cross section)
      g.box('timber', [x - 0.29, 0, z - 0.29], [x + 0.29, bt - 1.17, z + 0.29]);
      g.box('timber', [x - 0.38, 0, z - 0.38], [x + 0.38, 0.45, z + 0.38]);
      g.box('timber', [x - 0.36, bt - 1.45, z - 0.36], [x + 0.36, bt - 1.17, z + 0.36]);
    };
    for (const x of [-bx, bx]) for (const z of [-D.postZ, D.postZ]) post(x, z);
    post(0, D.postZ);
    for (const x of [-bx, bx]) for (const z of [-IZ + 0.3, IZ - 0.3]) g.box('timber', [x - 0.29, 0, z - 0.25], [x + 0.29, bt - 1.17, z + 0.25]);
    // the floor: a U round the open well
    const e = bx - 0.33;
    // the end bays' floors have a well over the 1932 stairs, closed by boards when the stairs are not shown
    const sw = (sx) => rect(Math.min(sx * 14.3, sx * STAIR.x1), Math.max(sx * 14.3, sx * STAIR.x1), STAIR.z0, IZ - 0.02);
    for (const [r, hole] of [[[e, -IZ, IX, IZ], sw(1)], [[-IX, -IZ, -e, IZ], sw(-1)], [[-e, D.wellZ, e, IZ], null]]) {
      slab(G('galleryFloor'), { front: 'doorIn', back: 'floor', side: 'timber' }, PLAN, rect(r[0], r[2], r[1], r[3]), { w0: bt, w1: gy, holes: hole ? [hole] : [] });
      if (hole) slab(G('stairCover'), { front: 'doorIn', back: 'floor', side: 'timber' }, PLAN, hole, { w0: bt, w1: gy });
    }
    for (const sx of [-1, 1]) g.box('timber', [Math.min(sx * 14.3, sx * IX), bt - 0.75, STAIR.z0 - 0.25], [Math.max(sx * 14.3, sx * IX), bt, STAIR.z0]);   // header
    // the rail: "new balcony rail of solid cherry, said to be very similar to the original rail" (longitudinal section);
    // newels 4" square, 32 1/4" high; balusters at about 9 in.
    const rl = G('rail'), top = gy + D.railH;
    const runs = [[V(e, gy, -IZ), V(e, gy, D.wellZ)], [V(e, gy, D.wellZ), V(-e, gy, D.wellZ)], [V(-e, gy, D.wellZ), V(-e, gy, -IZ)]];
    for (const [a, b] of runs) {
      const L2 = a.distanceTo(b), d = b.clone().sub(a).normalize();
      rl.beam('rail', a.clone().setY(top - 0.1), b.clone().setY(top - 0.1), 0.26, 0.19);
      rl.beam('rail', a.clone().setY(gy + 0.2), b.clone().setY(gy + 0.2), 0.22, 0.13);
      for (let s = 0.6; s < L2 - 0.3; s += 0.75) {
        const p = a.clone().addScaledVector(d, s);
        rl.box('rail', [p.x - 0.1, gy + 0.26, p.z - 0.1], [p.x + 0.1, top - 0.19, p.z + 0.1]);
      }
    }
    for (const p of [V(e, 0, -IZ + 0.2), V(e, 0, D.wellZ), V(0, 0, D.wellZ), V(-e, 0, D.wellZ), V(-e, 0, -IZ + 0.2)]) {
      rl.box('rail', [p.x - 0.17, gy, p.z - 0.17], [p.x + 0.17, top + 0.06, p.z + 0.17]);
      rl.box('rail', [p.x - 0.2, top + 0.06, p.z - 0.2], [p.x + 0.2, top + 0.16, p.z + 0.2]);
    }
    // gallery benches (GUESS): facing the pulpit across the well
    const gb = G('galleryBenches');
    for (const z of [1.6, 4.25, 6.9, 9.55, 12.2]) for (const x of [-5.6, 5.6]) bench(gb, 'bench', V(x, gy, z), north, 10.6);
    for (const s of [-1, 1]) for (const k of [0, 1, 2, 3]) {
      bench(gb, 'bench', V(s * (13.4 + 2.7 * k), gy, -7.75), V(-s, 0, 0), 11.0);
      bench(gb, 'bench', V(s * (13.4 + 2.7 * k), gy, 6.6), V(-s, 0, 0), 8.6);          // short of the stairs' well
    }
  }

  // ---------------- roof framing: tie beams, queen posts, collars, braces, purlins (cross and longitudinal sections)
  {
    const g = G('trusses');
    const span = D.eaveZ - 0.35;
    const qTop = rafterTop(D.queenZ) - 0.39 - 0.75;          // under the 7" x 9" purlins
    for (const x of D.ties) {
      const end = Math.abs(x) > 20;
      g.box('timber', [x - 0.42, D.tieY, -span], [x + 0.42, D.tieTop, span], { uvOff: [rand() * 6, 0] });   // 10" x 12" oak
      for (const s of [-1, 1]) {
        const qz = s * D.queenZ;
        g.box('timber', [x - 0.23, D.tieTop, qz - 0.25], [x + 0.23, qTop, qz + 0.25]);                     // 5 1/2" x 6" posts
        g.beam('timber', V(x, 18.5, qz - s * 0.25), V(x, D.tieTop + 0.05, s * 3.1), 0.33, 0.5, { up: V(1, 0, 0) });   // 6" x 4" braces
        if (end) g.beam('timber', V(x, 18.5, qz + s * 0.25), V(x, D.tieTop + 0.05, s * 11.2), 0.33, 0.5, { up: V(1, 0, 0) });  // "at gable only"
      }
      g.box('timber', [x - 0.25, qTop - 0.55, -D.queenZ], [x + 0.25, qTop - 0.05, D.queenZ]);              // 6" x 6" collar
    }
    for (const s of [-1, 1]) g.box('timber', [-LX + 0.1, qTop, s * D.queenZ - 0.29], [LX - 0.1, qTop + 0.75, s * D.queenZ + 0.29]);
    // eave plates on the offsets and the tie-beam ends; a soffit under the eaves along the main runs (GUESS: how the
    // eaves were closed over the main walls is not drawn)
    for (const s of [-1, 1]) {
      const a = s < 0 ? AN : AS, zc = s * (LZ + a - 0.34);
      g.box('timber', [-LX - 0.05, D.tieY, zc - 0.34], [LX + 0.05, D.tieTop, zc + 0.34]);
      const zw = s * LZ, zo = zc + s * 0.34;
      for (const [x0, x1] of [[-LX, -AX], [AX, LX]]) g.box('frame', [x0, D.tieY - 0.06, Math.min(zw, zo)], [x1, D.tieY, Math.max(zw, zo)]);
    }
  }

  // ---------------- roof: hand-hewn rafters 3 1/4" x 3 1/2" at 30" centres, 1" x 6" laths, hand-split oak shakes four
  // feet long (sections, details, data pages)
  {
    const g = G('roof');
    const sLen = D.eaveZ / COS;
    for (const s of [-1, 1]) {
      const O = V(0, rafterTop(D.eaveZ), s * D.eaveZ), S = V(0, SIN, -s * COS), Dn = V(0, COS, s * SIN);
      const R = (u, sl, d) => O.clone().add(V(u, 0, 0)).addScaledVector(S, sl).addScaledVector(Dn, d);
      roofPlane(g, { top: 'shakes', under: 'under', edge: 'timber' }, R, -LX - D.verge, LX + D.verge, 0, sLen + 0.12, D.cover);
      for (let x = -LX + 0.25; x <= LX - 0.2; x += 2.5) g.beam('timber', R(x, -0.05, -0.17), R(x, sLen - 0.02, -0.17), 0.27, 0.29, { up: Dn, uvOff: [rand() * 6, 0] });
      for (let sl = 0.6; sl < sLen - 0.4; sl += 2.0) g.beam('frame', R(-LX - D.verge + 0.05, sl, -0.02), R(LX + D.verge - 0.05, sl, -0.02), 0.5, 0.06, { up: Dn });
      for (const x of [-LX - D.verge, LX + D.verge]) g.beam('timber', R(x, 0, D.cover / 2 - 0.1), R(x, sLen, D.cover / 2 - 0.1), 0.1, 0.5, { up: Dn });
    }
    g.box('shakes', [-LX - D.verge, D.ridge + D.cover * COS - 0.08, -0.32], [LX + D.verge, D.ridge + D.cover * COS + 0.12, 0.32]);
  }

  // ---------------- gables: 4" x 4" studs and 1" x 6" boards, clad with shakes (sections, elevations, details)
  for (const sx of [-1, 1]) {
    const g = G('gables');
    const zMax = (D.ridge - D.tieTop) / D.pitch;
    const Pg = frameP(V(sx * (LX + 0.02), 0, 0), V(0, 0, 1), Y, V(-sx, 0, 0));       // (z, y, w in)
    slab(g, { front: 'gable', back: 'under', side: 'timber' }, Pg, [[-zMax, D.tieTop], [zMax, D.tieTop], [0, D.ridge]], { w0: -0.1, w1: 0.04 });
    for (let z = -zMax + 1.2; z < zMax - 0.6; z += 2.3) {
      const top = rafterTop(z) - 0.4;
      if (top > D.tieTop + 0.3) g.box('timber', [sx * (LX - 0.32) - 0.17, D.tieTop, z - 0.17], [sx * (LX - 0.32) + 0.17, top, z + 0.17]);
    }
    for (let y = D.tieTop + 1.2; y < D.ridge - 1; y += 1.6) {
      const zz = (D.ridge - 0.4 - y) / D.pitch;
      g.box('frame', [sx * (LX - 0.12) - 0.04, y, -zz], [sx * (LX - 0.12) + 0.04, y + 0.5, zz]);
    }
  }

  // ---------------- 1829-1932: weatherboarded outside, lathed and plastered inside, a plastered ceiling (HIST); the east
  // door closed in 1882 (HIST). Not drawn anywhere: the boards' paint, the corner boards and casings are GUESSES.
  for (const w of walls) {
    const outHoles = w.holes.filter((h) => h.kind !== 'upper').map((h) => h.tall || h.cut).map((c) => rect(c[0], c[1], Math.max(c[2], D.logBase), c[3]));
    slab(G('weather'), { front: 'clap', back: 'trim', side: 'trim' }, w.P, rect(w.wb[0], w.wb[1], D.logBase, D.tieY), { holes: outHoles, w0: -WB, w1: -WB + 0.06 });
    for (const h of outHoles) ring(G('weather'), 'trim', h, -WB, 0, w.P, true);
    for (const u of [w.wb[0], w.wb[1] - 0.5]) slab(G('weather'), { front: 'trim' }, w.P, rect(u, u + 0.5, D.logBase, D.tieY), { w0: -WB - 0.06, w1: -WB });
    const [i0, i1] = w.inner;
    const inHoles = w.holes.filter((h) => h.kind !== 'upper').map((h) => h.tall || h.cut).map((c) => rect(Math.max(i0 + 0.01, c[0]), Math.min(i1 - 0.01, c[1]), Math.max(0, c[2]), c[3]));
    slab(G('plaster'), { front: 'plaster', back: 'plaster', side: 'plaster' }, w.P, rect(i0, i1, 0, D.tieY), { holes: inHoles, w0: t - 0.02, w1: t + 0.08, front: false });
    if (w.name === 'east') {
      const h = w.holes.find((x) => x.kind === 'door');
      slab(G('eastShutOut'), { front: 'clap', back: 'trim' }, w.P, rect(h.cut[0], h.cut[1], D.logBase, h.cut[3]), { w0: -WB, w1: -WB + 0.06 });
      slab(G('eastShutLogs'), { front: 'door', back: 'doorIn' }, w.P, rect(h.cut[0] + 0.3, h.cut[1] - 0.3, 0, h.cut[3] - 0.3), { w0: 0.15, w1: t - 0.1 });
      slab(G('eastShutIn'), { front: 'plaster', back: 'plaster' }, w.P, rect(h.cut[0], h.cut[1], 0, h.cut[3]), { w0: t + 0.05, w1: t + 0.1, front: false });
    }
  }
  // the gables weatherboarded white to the peak and a white boxed cornice under the eaves (the plate in Rogers 1910, PDF p. 44)
  for (const sx of [-1, 1]) {
    const zMax = (D.ridge - D.tieTop) / D.pitch + 0.35;
    slab(G('weather'), { front: 'clap', back: 'trim', side: 'trim' }, frameP(V(sx * (LX + 0.02), 0, 0), V(0, 0, 1), Y, V(-sx, 0, 0)), [[-zMax, D.tieY], [zMax, D.tieY], [zMax, D.tieTop - 0.1], [0, D.ridge + 0.1], [-zMax, D.tieTop - 0.1]], { w0: -WB, w1: -WB + 0.06 });
  }
  for (const s of [-1, 1]) {
    G('weather').box('trim', [-LX - WB, D.tieY - 0.02, s > 0 ? LZ : -D.eaveZ + 0.05], [LX + WB, D.tieY + 0.04, s > 0 ? D.eaveZ - 0.05 : -LZ]);
    // the cornice stops at the offset, where the roof carries on lower (the same plate, south side; the north side: GUESS)
    const X = AX + 0.55;
    for (const [a, b] of [[-LX - WB, -X], [X, LX + WB]]) G('weather').box('trim', [a, D.tieY - 0.1, s * (D.eaveZ - 0.02) - 0.05], [b, rafterTop(D.eaveZ) + 0.05, s * (D.eaveZ - 0.02) + 0.05]);
    const O = V(0, rafterTop(D.eaveZ), s * D.eaveZ), S = V(0, SIN, -s * COS), Dn = V(0, COS, s * SIN);
    const R = (u, sl, d) => O.clone().add(V(u, 0, 0)).addScaledVector(S, sl).addScaledVector(Dn, d);
    roofPlane(G('offsetRoof'), { top: 'shakes', under: 'trim', edge: 'trim' }, R, -X, X, -1.9, 0.1, D.cover);
    {                                                                                        // boxed in below and at its ends
      const g = G('offsetRoof'), q = R(0, -1.9, 0), zl = Math.abs(q.z), zE = D.eaveZ - 0.05, p = (x, y, z) => V(x, y, s * z);
      g.quad('trim', [p(-X, q.y, LZ), p(X, q.y, LZ), p(X, q.y, zl), p(-X, q.y, zl)], [[0, 0], [2 * X, 0], [2 * X, 2], [0, 2]], V(0, -1, 0));
      for (const sx of [-1, 1]) g.face('trim', [[LZ, q.y], [zl, q.y], [zE, rafterTop(zE)], [LZ, rafterTop(zE)]], [], ([z, y]) => p(sx * X, y, z), V(sx, 0, 0));
    }
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {                                      // the corners of the offsets, where the logs showed through
    G('plaster').box('plaster', [sx * (AX - t - 0.09), 0, sz * (IZ - 0.09)], [sx * (AX - t + 0.4), D.tieY, sz * (IZ + 0.4)]);
  }
  slab(G('ceiling'), { front: 'plaster', back: 'timber' }, PLAN, outline, { w0: D.tieY - 0.01, w1: D.tieY + 0.05 });

  // ---------------- a ladder to the gallery door: "the only entrance to the balcony was by means of a ladder placed on
  // the outside of the church" (HIST). Which end, and its form: GUESS.
  {
    const g = G('ladder'), x0 = -LX - 4.4, x1 = -LX - 0.25, y0 = D.ground, y1 = D.upper.v0 + 0.8;
    for (const z of [-0.85, 0.85]) g.beam('timber', V(x0, y0, z), V(x1, y1, z), 0.25, 0.25, { up: V(0, 0, 1) });
    for (let k = 0.08; k < 1; k += 1 / 9.5) {
      const p = V(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 0);
      g.addBuffer('timber', new THREE.CylinderGeometry(0.08, 0.08, 1.9, 8), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(p));
    }
    // print only: the rails held to the wall under the door's sill, or the ladder would come out as a loose piece
    const yb = D.upper.v0 - 1.1, xb = x0 + (x1 - x0) * (yb - y0) / (y1 - y0);
    for (const z of [-0.85, 0.85]) G('ladder (print)').box('timber', [xb - 0.1, yb - 0.5, z - 0.12], [-LX + 0.3, yb + 0.5, z + 0.12]);
  }

  // ---------------- the stone shrine (1954-57) round the meeting house: cane-ridge-shrine.js
  const sh = buildShrine(G);
  // its porch doors (white, panelled: GUESS), hung at the hall wall's inside face, opening into the hall
  for (const d of sh.doors) {
    const lg = leafGroup(`shrine ${d.id} door`, d.hingeAt.clone(), d.along.clone());
    const g = new Geo();
    g.box('sDoor', [0.02, 0, -0.06], [d.w - 0.02, d.h - 0.05, 0.06]);
    for (const [y0, y1] of [[0.6, d.h / 2 - 0.3], [d.h / 2 + 0.3, d.h - 0.6]]) for (const [u0, u1] of [[0.35, d.w / 2 - 0.2], [d.w / 2 + 0.2, d.w - 0.35]]) g.box('sTrim', [u0, y0, -0.1], [u1, y1, 0.1]);
    g.box('iron', [d.w - 0.5, d.h * 0.45, -0.15], [d.w - 0.35, d.h * 0.45 + 0.12, 0.15]);
    const m = g.mesh(M, `${d.id} leaf`);
    m.castShadow = m.receiveShadow = true;
    lg.pivot.add(m);
    const wz = d.hingeAt.z;
    doors.push({ id: d.id, pivot: lg.pivot, sign: wz > 0 ? 1 : -1, open: 1.45, leaf: m, wrap: lg.wrap, route: d.route,
      // a click anywhere on the porch (its arch, walls or the door) goes in
      hit: (p) => Math.sign(p.z) === Math.sign(wz) && Math.abs(p.x) < SH.porch.half + 0.4 && Math.abs(p.z) > SH.z - 0.5
        && Math.abs(p.z) < SH.z + SH.t + SH.porch.depth + 0.5 && p.y > SH.floor - 0.4 && p.y < SH.eave,
      enabled: () => st.shrine === 'on' });
  }
  // with the shrine, the way in to the meeting house's end doors is through the south porch and round the aisle
  const preFor = (sx) => [[0, SH.floor, SH.z + SH.t + SH.porch.depth + 7], [0, SH.floor, SH.z + SH.t / 2], [0, SH.floor, SH.z - 4], [sx * (LX + 7), SH.floor, LZ + 5.5]];

  // ---------------- the furnishings before 1932: cane-ridge-furnishings.js
  buildFurnishings(G, D, { t, IX, IZ, AX, LZ, AN, AS });

  // ---------------- meshes
  const parts = meshes(geos, M, root);

  // ---------------- finishes (each switch picks between states the sources describe)
  // the camp ground of August 1801, on the north side; a witness put the stand "about 100 yards from the meeting-house"
  // (Cleveland 1916, p. 77): it is drawn here about 40 ft off, so that both can be seen together. Its fires burn on the ground before
  // the tents (Davidson 1847, p. 138), not on the raised platforms of an Ohio meeting (until 2026-12-18)
  const camp = campGround(T, { O: V(0, 0, -62), F: V(0, 0, -1), ground: () => D.ground, sun: [-0.5, -0.8], tents: [[-35, -4, 46], [35, -4, 46], [-50, -4, 46], [50, -4, 46]],
    campFires: [-1, 1].flatMap((s) => [2.25, 14.75, 27.25].map((f) => [s * 25.8, f])) });
  root.add(camp);

  const doorOf = (id) => doors.find((d) => d.id === id);
  const show = (name, on) => { if (parts[name]) parts[name].visible = on; };
  let cutOn = false;
  const apply = () => {
    const weather = st.exterior === 'weather', plaster = st.interior === 'plaster', gal = st.gallery === 'on', closed = st.eastdoor === 'closed';
    show('weather', weather);
    show('plaster', plaster);
    show('ceiling', plaster && !cutOn);
    for (const n of ['gallery', 'galleryFloor', 'rail']) show(n, gal);
    const pews = st.seats === 'pews', east = st.pulpit === 'east', shr = st.shrine === 'on';
    const punch = st.seats === 'puncheon' && !east, raised = st.pulpit === 'raised', glazed = weather || plaster;
    show('benchesPuncheon', punch); show('benchesBacked', st.seats === 'benches' && raised);
    show('benchesN', st.seats === 'benches' && !east && !raised); show('benchesE', !pews && east);
    show('galleryBenches', gal && st.seats !== 'puncheon'); show('galleryPuncheon', gal && st.seats === 'puncheon');
    show('pulpitRaised', raised); show('pulpitClap', raised && !plaster); show('pulpitPlank', raised && plaster);
    show('square', raised && st.seats === 'benches'); show('chandeliers', raised && plaster && !gal);
    show('east1882', east && pews); show('eastLamp', east && pews && plaster && !gal);
    for (const k of ['chandeliers', 'eastLamp']) if (parts[k]) parts[k].userData.noPrint = cutOn;   // with the roof off they hang from nothing
    show('offsetRoof', weather && !cutOn);
    show('logsWin', !glazed); show('logsTall', glazed); show('framesWin', !glazed); show('framesTall', glazed);
    show('sash', glazed); show('sashGlass', glazed);
    camp.visible = st.camp === 'on' && !shr;
    show('pewsU', pews && !east); show('pewsE', pews && east);
    show('platformN', st.pulpit === 'north'); show('platformE', east && !pews);
    show('pulpitBox', st.pulpit === 'box'); show('table', st.pulpit === 'box' && pews);
    show('stairs', gal && st.stairs === 'on'); show('stairCover', gal && st.stairs !== 'on');
    for (const n of ['shrineWalls', 'shrineGlass', 'shrineTrim', 'shrineFloor', 'steps', 'lamps']) show(n, shr);
    for (const n of ['shrineRoof', 'shrineCeil', 'shrineFrame']) show(n, shr && !cutOn);
    for (const d of doors) if (d.wrap) d.wrap.visible = shr;
    for (const [id, sx] of [['west', -1], ['east', 1]]) { const r = doorOf(id).route; if (shr) r.pre = preFor(sx); else delete r.pre; }
    show('ladder', st.ladder === 'on');
    show('floor', st.floor === 'boards'); show('floorEarth', st.floor === 'earth'); show('floorPuncheon', st.floor === 'puncheon');
    show('eastShutOut', closed && weather);
    show('eastShutLogs', closed && !weather);
    show('eastShutIn', closed && plaster);
    const ed = doorOf('east');
    ed.leaf.visible = !closed;
    if (closed) { ed.angle = 0; ed.pivot.rotation.y = 0; }
    for (const w of walls) if (w.upperLeaf) w.upperLeaf.visible = !weather;
    M.chink.visible = st.chinking !== 'none';
    M.chink.map = st.chinking === 'cement' ? T.chinkCement : T.chinkMud;
    M.chink.needsUpdate = true;
    for (const s of shutters) {
      s.wrap.visible = !glazed;                              // none in the plate of the glazed years
      s.pivot.rotation.y = st.shutters === 'closed' ? 0 : -(Math.PI - 0.12);
      s.wrap.position.copy(s.home).addScaledVector(s.wall.N, weather ? WB - 0.06 : 0);
    }
  };
  const setFinish = (name, value) => { st[name] = value; apply(); };
  const onCut = (on) => { cutOn = on; apply(); };

  // ---------------- where a visitor may stand: the room and offsets, the platforms, the gallery, the open doorways
  const inRoom = (x, z) => (Math.abs(x) < IX - 0.45 && Math.abs(z) < IZ - 0.45)
    || (Math.abs(x) < AX - t - 0.45 && z < 0 && z > -(LZ + AN - t - 0.45))
    || (Math.abs(x) < AX - t - 0.45 && z > 0 && z < (LZ + AS - t - 0.45));
  const onPlatN = (x, z) => Math.abs(x) < 3.6 && z < -10.9 && z > -(LZ + AN - t - 0.4);
  const onPlatE = (x, z) => x > 19.8 && Math.abs(z) < 3.4;
  const onGallery = (x, z) => (Math.abs(x) > D.beamX + 0.25 || z > D.wellZ + 0.6) && Math.abs(x) < IX - 0.45 && Math.abs(z) < IZ - 0.45;
  const onPlatBox = (x, z) => Math.abs(x) < AX - t - 0.4 && z < -13.3 && z > -(LZ + AN - t - 0.4);
  // the meeting house and its offsets in plan (with a margin): inside the shrine, the rest is the aisle round it
  const inLogBox = (x, z, m = 0.5) => (Math.abs(x) < LX + m && Math.abs(z) < LZ + m) || (Math.abs(x) < AX + m && Math.abs(z) < LZ + Math.max(AN, AS) + m);
  const canStand = (x, z, y, doorOpen) => {
    if (y > 4) return st.gallery === 'on' && onGallery(x, z) ? D.galleryY : null;
    if (st.pulpit === 'raised' && Math.abs(x) < 4.3 && z < FU.pulpit.front + 0.5) return Math.abs(x) < 3.5 && z < FU.pulpit.front - 0.7 && z > -(LZ + AN - t - 0.5) ? FU.pulpit.floor : null;
    if (st.pulpit === 'raised' && x < -4 && x > -8.4 && z < -11.9) return null;                       // its steps
    if (st.pulpit === 'raised' && st.seats === 'benches' && Math.abs(x - FU.square.x) < 2.9 && Math.abs(z - FU.square.z) < 1.7) return null;   // the table
    if (st.pulpit === 'box' && onPlatBox(x, z)) return 1.6;
    if (st.pulpit === 'east' && st.seats === 'pews') {                                                // round the stove, the table and the pulpit
      const E = FU.east;
      if (Math.hypot(x - E.stove, z) < 1.7 || (Math.abs(x - E.table) < 1.8 && Math.abs(z) < 3) || (Math.abs(x - E.pulpit) < 1.3 && Math.abs(z) < 2.6)) return null;
      if (x > E.platform + 0.3 && Math.abs(z) < 4.5 && x < IX - 0.5) return 0.5;
    }
    if (st.pulpit === 'north' && onPlatN(x, z)) return 0.5;
    if (st.pulpit === 'east' && onPlatE(x, z)) return 0.5;
    if (inRoom(x, z)) return 0;
    if (doorOpen && Math.abs(z) < 1.2 && Math.abs(x) > IX - 0.6 && Math.abs(x) < LX + 3) return 0;
    if (st.shrine === 'on' && !inLogBox(x, z) && sh.stand(x, z)) return SH.floor;
    return null;
  };
  // moves between the floor and the gallery rise and fall in the open well, clear of the rail; with the shrine, moves
  // between the aisle round the meeting house and its inside go through the nearer end door, and moves along the aisle
  // go round the corners
  const EYE = CONFIG.eye;
  const well = (a, b) => {
    const wx = THREE.MathUtils.clamp((a.x + b.x) / 2, -8, 8), wz = -6.5;
    return [V(wx, a.y, wz), V(wx, b.y, wz)];
  };
  const roundStove = (a, b) => {                              // 1882: the aisle passes on either side of the stove
    if (!(st.pulpit === 'east' && st.seats === 'pews') || a.y - EYE > 2) return [];
    const x = FU.east.stove, k = (x - a.x) / ((b.x - a.x) || 1e-6);
    if (k <= 0 || k >= 1 || Math.abs(a.z + (b.z - a.z) * k) > 1.8) return [];
    const z = a.z + (b.z - a.z) * k >= 0 ? 2.7 : -2.7;
    return [V(x, a.y, z)];
  };
  const region = (p) => (p.y - EYE > 4 ? 'gal' : inLogBox(p.x, p.z, 0) ? 'room' : 'aisle');
  const RX = LX + 7, RZ = LZ + 5.5, corners = [V(RX, 0, RZ), V(RX, 0, -RZ), V(-RX, 0, -RZ), V(-RX, 0, RZ)];
  const wrapA = (e) => { while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI; return e; };
  const around = (a, b) => {
    let hits = false;
    for (let k = 1; k < 20; k++) { const q = a.clone().lerp(b, k / 20); if (inLogBox(q.x, q.z, 1.2)) { hits = true; break; } }
    if (!hits) return [];
    const t0 = Math.atan2(a.z, a.x), d = wrapA(Math.atan2(b.z, b.x) - t0);
    return corners.map((c) => ({ c, e: wrapA(Math.atan2(c.z, c.x) - t0) }))
      .filter(({ e }) => (d > 0 ? e > 0 && e < d : e < 0 && e > d))
      .sort((p, q) => Math.abs(p.e) - Math.abs(q.e))
      .map(({ c }) => V(c.x, a.y, c.z));
  };
  // out of (or into) one of the shrine's apses: through the round arch in its gable wall
  const apseOf = (p) => (Math.abs(p.x) < SH.x1 ? 0 : Math.sign(p.x));      // 1 the east apse, -1 the west one, 0 neither
  const archway = (p) => {
    if (!apseOf(p)) return [];
    const s = Math.sign(p.x), z = THREE.MathUtils.clamp(p.z, -(SH.arch.half - 1.5), SH.arch.half - 1.5);
    return [V(s * (SH.x1 + 3), p.y, z), V(s * (SH.x1 - 1.5), p.y, z)];
  };
  const via = (a, b) => {
    if (st.shrine === 'on' && apseOf(a) !== apseOf(b)) {
      const out = archway(a), into = archway(b).reverse();
      return [...out, ...via(out.length ? out[1] : a, into.length ? into[0] : b), ...into];
    }
    if (st.shrine !== 'on') {
      const la = a.y - EYE > 4, lb = b.y - EYE > 4;
      return la === lb ? roundStove(a, b) : well(a, b);
    }
    const ra = region(a), rb = region(b);
    if (ra === rb) return ra === 'aisle' ? around(a, b) : [];
    if (ra !== 'aisle' && rb !== 'aisle') return well(a, b);
    const ai = ra === 'aisle' ? a : b, other = ra === 'aisle' ? b : a;
    const sx = (st.eastdoor === 'closed' ? -1 : (ai.x >= 0 ? 1 : -1));
    const o = V(sx * (LX + 3.5), SH.floor + EYE, 0), m = V(sx * (LX - t / 2), EYE, 0), i = V(sx * (IX - 3), EYE, 0);
    const pts = [...around(ai, o), o, m, i];
    if (region(other) === 'gal') pts.push(...well(i, other));
    return ra === 'aisle' ? pts : pts.reverse();
  };
  // the door to arrive by for a place in the shrine's aisle
  const doorFor = (p) => (st.shrine === 'on' && p.y - EYE < 4 && !inLogBox(p.x, p.z, 0) ? (p.z >= 0 ? 'porchS' : 'porchN') : null);

  // a named view that depends on the period (viewer.js): the pulpit's height and place, the 1882 room down its aisle as in
  // the plate
  const viewFor = (name) => {
    const old = st.pulpit === 'east';
    if (name === 'outside' && st.shrine === 'on') return { mode: 'out', pos: [-84, 27, 86], target: [-7, 12, 0] };      // the whole shrine in the picture
    if (name === 'pulpit') {
      if (old) return { mode: 'in', pos: [22.35, 0.5, 0], yaw: 90, pitch: -4 };
      if (st.pulpit === 'raised') return { mode: 'in', pos: [0, FU.pulpit.floor, -13.0], yaw: 180, pitch: -6 };
      if (st.pulpit === 'north') return { mode: 'in', pos: [0, 0.5, -14.6], yaw: 180, pitch: 2 };
    }
    if (name === 'inside' && old && st.seats === 'pews') return { mode: 'in', pos: [-13.6, 0, 0.9], yaw: -92, pitch: -1 };
    return null;
  };

  apply();
  return {
    root, parts, viewFor, materials: M, setFinish, onCut, doors, canStand, via, doorFor, state: st,
    floors: [parts.floor, parts.floorEarth, parts.floorPuncheon, parts.pulpitRaised, parts.east1882, parts.platformN, parts.platformE, parts.galleryFloor, parts.pulpitBox, parts.shrineFloor].filter(Boolean),
  };
}
