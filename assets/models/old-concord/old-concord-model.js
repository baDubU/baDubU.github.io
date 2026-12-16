// Old Concord Church (near Carlisle, Nicholas County, Kentucky): the 3D model, built in code, in three states: the log
// house of 1793, the frame church of 1860, and the ruins left by a storm.
//
// Units are FEET. Axes: x to the right across the frame church's front, y up, z out of the front; the origin is the centre
// of the floor, y = 0 at the door sills. No measurement of either house was found. FIT: worked out from the site's two
// photographs of the front together (planning/3d-models/old-concord/measure_photos.py), with clapboards and doors as the
// ruler. PHOTO: read off a photograph. CANE RIDGE: taken from the model of Cane Ridge, which the site's page says the log
// house resembled. GUESS: no source. See planning/3d-models/old-concord/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, frameP, PLAN, std, meshes, seeded, logWall, makeCourses, snapToCourses, openingFrame, bench, makeTrees } from '../kit.js';
import { campGround } from '../camp-ground.js';
import { churchWalls, dressWall, doorCase, leafPair, gableRoof, churchPew, landMesh, signTexture } from '../frame-church.js';

export const D = {
  // ---- the frame church, 1860
  LX: 17.5, LZ: 20.5,                   // 35 ft wide (FIT: scale by clapboards and doors); 41 ft long (FIT, +/- 7 ft)
  t: 0.65, plate: 14.4, soffit: 14.35, foot: -0.55,                        // FIT (walls 14 ft 4 in. from the sills)
  roof: { eave: 18.3, yEave: 15.3, yRidge: 26.8, verge: 1.7 },             // FIT: 32 degrees
  door: { xs: [-8.3, 8.3], half: 1.78, head: 7.45, transom: 7.95, top: 9.25, cap: 10.3, side: 0.85 },   // FIT
  win: { zs: [13.6, 0, -13.6], half: 1.9, v0: 2.6, v1: 11.0, cols: 2, rows: 3 },   // PHOTO: one shutter's edge (head about 11 ft, first window about 7 ft back); number and panes GUESS
  plaque: { half: 1.37, v0: 18.7, v1: 20.5 },                              // FIT
  ceiling: 14.2, platform: { half: 8, z: -13, y: 0.9 },                    // GUESS
  // ---- the log house, 1793: "similar to what was built at Cane Ridge" (the site's page)
  log: { LX: 24.3, LZ: 14.9, t: 0.54, wallTop: 12.0, base: -0.55, over: 0.32, pitch: 0.733, eave: 1.6, verge: 0.45,   // CANE RIDGE (plan, logs, pitch); GUESS (height)
    door: { half: 2.0, top: 6.6, b: 0.25 }, win: { xs: [-13, 13], half: 1.35, v0: 3.0, v1: 6.9, b: 0.2 }, high: { half: 1.35, v0: 5.7, v1: 9.6, b: 0.2 } },
};
const { LX, LZ, t } = D, LG = D.log;
const IX = LX - t, IZ = LZ - t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// the ground is near the sills on the left and some 3 ft under them on the right (PHOTO; the foundation corner shows 3 courses)
export const groundAt = (x, z) => -1.9 - 0.06 * clamp(x, -19, 22) - 0.02 * clamp(z - LZ, 0, 40) - 0.0002 * Math.min(5000, Math.max(0, x * x + z * z - 3600));

export const CONFIG = {
  title: 'Old Concord Church',
  file: 'old-concord-church',
  stl: { scale: 100, header: 'Old Concord Church, Nicholas Co. KY, 1:100, millimetres' },
  eye: 5.25, ground: -1.9, center: [0, 0, 0],
  fov: { out: 40, in: 66 },
  exposure: { out: 1.0, in: 1.3 },
  fog: [230, 800],
  sun: { pos: [-55, 90, 75], target: [0, 5, 0], box: 60, far: 300, mapSize: 2048, intensity: 2.7 },
  orbit: { min: 26, max: 160, polar: 1.52, box: [[-76, -2, -36], [36, 28, 60]], safe: 56, safeY: 12 },
  inLights: [[0, 9.5, -11, 0xfff3e2, 62], [0, 9.5, 2, 0xfff3e2, 62], [0, 9.5, 13, 0xfff3e2, 50], [-11, 8, -2, 0xfff3e2, 30], [11, 8, 4, 0xfff3e2, 30]],
  horizon: { hills: 1.1 },
  trees: { n: 18, rMin: 85, rMax: 150, seed: 37, at: [[-40, -4, 'spruce', 0.95], [42, -8, 'spruce', 0.9]],
    keep: (x, z) => !(x < -50 && x > -116 && z > -14 && z < 92) },   // tall evergreens on both sides (PHOTO); how near GUESS
  layers: { roofTop: 1 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: ['frame roof', 'frame cornice', 'frame ceiling', 'log roof', 'log gables'],
  views: {
    outside: { mode: 'out', pos: [28, 4, 66], target: [0, 8, 4] },
    front: { mode: 'out', pos: [0, 3, 62], target: [0, 10, 18] },
    side: { mode: 'out', pos: [58, 5, 34], target: [6, 7, 0] },
    inside: { mode: 'in', pos: [8.3, 0, 12.6], yaw: 22, pitch: 2 },
    pulpit: { mode: 'in', pos: [0, 0, -5.5], yaw: 0, pitch: -2 },
    preacher: { mode: 'in', pos: [0, 0, -8.6], yaw: 180, pitch: -2 },
    stand: { mode: 'out', pos: [-114, 15, 24], target: [-52, 1, 47], preset: '1793' },
    graves: { mode: 'out', pos: [26, 5.5, -13], target: [23, -1.5, -36] },
    plan: { mode: 'out', pos: [0, 92, 0.5], target: [0, 0, 0], cut: true },
  },
  reveal: { building: 'outside', camp: (v) => (v === 'on' ? 'stand' : 'outside'), shutters: 'side' },
  hint: {},
};

function makeMaterials(T) {
  return {
    siding: std({ map: T.clapWhite, color: 0xf2efe6, roughness: 0.8 }),
    sheath: std({ map: T.boards, color: 0xb9a68c, roughness: 0.95 }),
    plaster: std({ map: T.plaster, color: 0xf7f4ec, roughness: 0.95 }),
    trim: std({ color: 0xefece3, roughness: 0.65 }),
    sill: std({ map: T.stone, color: 0xc9c4b6, roughness: 0.9 }),
    door: std({ color: 0xe6e2d6, roughness: 0.6 }), doorIn: std({ color: 0xc9c4b4, roughness: 0.7 }),
    shutter: std({ color: 0x3f4a3c, roughness: 0.7 }),
    roofTop: std({ map: T.shingles, color: 0xb9ada0, roughness: 0.95 }), roofEdge: std({ color: 0x8c8377, roughness: 0.9 }),
    floor: std({ map: T.floorPine, color: 0xd6bb92, roughness: 0.6 }), under: std({ map: T.boards, color: 0x8a7a66, roughness: 1 }),
    stone: std({ map: T.rubble, color: 0xdcd6c6, roughness: 0.95 }), step: std({ map: T.stone, color: 0xb9b4a8, roughness: 0.95 }),
    pew: std({ map: T.timber, color: 0xa87c56, roughness: 0.55 }), pulpit: std({ map: T.timber, color: 0x8e6044, roughness: 0.45 }),
    plaque: std({ map: signTexture(['CONCORD', 'CHRISTIAN'], { bg: '#e8e4d8', ink: '#22201c', font: 'bold 74px Georgia, serif', border: '#7d786c' }), roughness: 0.8 }),
    plaqueWood: std({ color: 0xd9d4c6, roughness: 0.7 }),
    glass: std({ color: 0xbdd0d6, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    log1: std({ map: T.logFace, color: 0xd9cdb8, roughness: 0.95 }), log2: std({ map: T.logFace, color: 0xc8baa2, roughness: 0.95 }), log3: std({ map: T.logFaceDark || T.logFace, color: 0xd2c6b2, roughness: 0.95 }),
    end: std({ map: T.endGrain, color: 0xcdbfa8, roughness: 0.95 }), chink: std({ map: T.chinkMud || T.plaster, color: 0xd8cbb2, roughness: 1 }),
    timber: std({ map: T.timber, color: 0xc4b49c, roughness: 0.9 }), shakes: std({ map: T.shakes, color: 0xd8d2c8, roughness: 0.95 }),
    boards: std({ map: T.boardsGrey, color: 0xc0b5a4, roughness: 0.95 }), puncheon: std({ map: T.timber, color: 0xa89478, roughness: 0.85 }), iron: std({ color: 0x2a2724, roughness: 0.6, metalness: 0.5 }),
    graveLime: std({ map: T.stone, color: 0xd6d4ca, roughness: 0.95 }), graveDark: std({ map: T.stone, color: 0x98968c, roughness: 0.95 }),
    dry: std({ map: T.rubble, color: 0xb9b6ab, roughness: 1 }),
    grass: std({ map: T.grass, roughness: 1 }),
  };
}

export function build(T) {
  const M = makeMaterials(T);
  const root = new THREE.Group();
  root.name = 'Old Concord Church';
  const geos = {}, G = (n) => geos[n] || (geos[n] = new Geo());
  const st = { building: 'frame', shutters: 'open', camp: 'on' };
  const doors = [], only = { frame: [], log: [], ruins: [] };
  const rand = seeded(41);

  // ================================================================ the frame church of 1860
  {
    const F = (n) => G('frame ' + n);
    const roof = gableRoof(F, { LX, LZ, ...D.roof, plate: D.plate, soffit: D.soffit, full: true, rake: 1.15 });
    const walls = churchWalls({ LX, LZ, doors: D.door.xs, left: D.win.zs, right: D.win.zs });
    const front = walls[0];
    for (const w of walls) {
      dressWall(F, w, { LX, t, foot: D.foot, plate: D.plate, ceiling: D.ceiling, under: roof.under, door: D.door, win: D.win, casing: 0.45 });
      for (const u of w.wins) for (const s of [-1, 1]) {                                        // louvered shutters with a middle rail (PHOTO)
        const { half, v0, v1 } = D.win, W = half, H = v1 - v0;
        const open = new Geo(), shut = new Geo();
        for (const [g, P] of [[open, frameP(w.P(u + s * half, v0, -0.1), w.N.clone(), Y, w.T.clone().multiplyScalar(s))],
          [shut, frameP(w.P(u + s * half, v0, -0.12), w.T.clone().multiplyScalar(-s), Y, w.N.clone())]]) {
          const b = (a0, a1, c0, c1) => slab(g, { front: 'shutter' }, P, rect(a0, a1, c0, c1), { w0: 0, w1: 0.11 });
          b(0, 0.24, 0, H); b(W - 0.24, W, 0, H); b(0.24, W - 0.24, 0, 0.35); b(0.24, W - 0.24, H - 0.3, H); b(0.24, W - 0.24, H / 2 - 0.2, H / 2 + 0.2);
          for (const [a, c] of [[0.35, H / 2 - 0.2], [H / 2 + 0.2, H - 0.3]]) for (let v = a + 0.04; v < c - 0.05; v += 0.16) slab(g, { front: 'shutter' }, P, rect(0.22, W - 0.22, v, v + 0.1), { w0: 0.02, w1: 0.09 });
        }
        for (const [g, n] of [[open, 'open'], [shut, 'closed']]) { const m = g.mesh(M, `shutter ${n}`); m.castShadow = m.receiveShadow = true; m.userData.sh = n; root.add(m); only.frame.push(m); }
      }
    }
    for (const x of D.door.xs) {
      const u = x + LX, { half, head, transom, top } = D.door;
      doorCase(F, front, u, t, { ...D.door, capOut: 0.35 });
      const b = 0.05, u0 = u - half + 0.14, u1 = u + half - 0.14, v0 = transom, v1 = top - 0.14, w = 0.25;     // a transom of three lights (PHOTO)
      for (const a of [u0 + 0.06, u0 + (u1 - u0) / 3, u0 + 2 * (u1 - u0) / 3, u1 - 0.06]) slab(F('trim'), { front: 'trim' }, front.P, rect(a - b, a + b, v0, v1), { w0: w - 0.05, w1: w + 0.05 });
      F('glass').face('glass', rect(u0, u1, v0, v1), [], (q) => front.P(q[0], q[1], w), V(0, 0, 1));
      const lp = leafPair(root, M, front, u, { half, head, t, id: x < 0 ? 'left door' : 'right door',
        draws: { p: (g, W, H) => {                               // a tall panel over a short one in each leaf (PHOTO)
          const z = 0.08, e = 0.3;
          g.box('door', [0, 0, -z], [e, H, z]); g.box('door', [W - e, 0, -z], [W, H, z]);
          g.box('door', [e, 0, -z], [W - e, 0.75, z]); g.box('door', [e, 2.0, -z], [W - e, 2.75, z]); g.box('door', [e, H - 0.5, -z], [W - e, H, z]);
          g.box('doorIn', [e - 0.02, 0.7, -0.035], [W - e + 0.02, H - 0.45, 0.035]);
        } },
        route: { out: [x, 0, LZ + 14], mid: [x, 0, LZ - t / 2], in: [x, 0, LZ - 5] },
        hit: (p) => st.building === 'frame' && p.z > LZ - t - 0.3 && p.z < LZ + 0.5 && Math.abs(p.x - x) < half && p.y > -0.2 && p.y < head });
      doors.push({ ...lp.door, enabled: () => st.building === 'frame' });
      only.frame.push(...lp.pivots);
    }
    const p = D.plaque;                                                                          // the name board (PHOTO)
    slab(F('plaque'), { front: 'plaqueWood' }, front.P, rect(LX - p.half - 0.12, LX + p.half + 0.12, p.v0 - 0.12, p.v1 + 0.12), { w0: -0.08, w1: 0 });
    F('plaque').face('plaque', rect(LX - p.half, LX + p.half, p.v0, p.v1), [], (q) => front.P(q[0], q[1], -0.1), V(0, 0, 1), (q) => [(q[0] - LX + p.half) / (2 * p.half), (q[1] - p.v0) / (p.v1 - p.v0)]);
    slab(F('floor'), { front: 'under', back: 'floor', side: 'floor' }, PLAN, rect(-IX + 0.01, IX - 0.01, -IZ + 0.01, IZ - 0.01), { w0: -0.1, w1: 0, front: false });
    slab(F('ceiling'), { front: 'plaster', back: 'under' }, PLAN, rect(-IX, IX, -IZ, IZ), { w0: D.ceiling, w1: D.ceiling + 0.08 });
    // ---- the inside: nothing of it is recorded (GUESS)
    const q = D.platform;
    slab(F('platform'), { front: 'floor', back: 'floor', side: 'pulpit' }, PLAN, rect(-q.half, q.half, -IZ + 0.05, q.z), { w0: 0, w1: q.y, front: false });
    F('platform').box('floor', [-q.half, 0, q.z], [q.half, q.y / 2, q.z + 1]);
    const g = F('pulpit'), y = q.y, z = q.z - 1.6;
    g.box('pulpit', [-1.7, y, z - 0.8], [1.7, y + 0.4, z + 0.8]); g.box('pulpit', [-1.5, y + 0.4, z - 0.65], [1.5, y + 3.3, z + 0.65]);
    for (const x of [-0.95, 0, 0.95]) g.box('pulpit', [x - 0.36, y + 0.7, z + 0.65], [x + 0.36, y + 3.0, z + 0.7]);
    g.box('pulpit', [-1.75, y + 3.3, z - 0.85], [1.75, y + 3.5, z + 0.9]);
    g.beam('pulpit', V(0, y + 3.62, z - 0.5), V(0, y + 3.85, z + 0.5), 1.7, 0.08, { up: Y });
    bench(g, 'pew', V(0, y, -IZ + 1.3), V(0, 0, 1), 7);
    for (let k = 0; k < 8; k++) {
      const zz = 13.4 - k * 2.9;
      for (const [x0, x1] of [[-IX + 0.2, -10.2], [-6.2, 6.2], [10.2, IX - 0.2]]) churchPew(F('pews'), 'pew', x0, x1, zz);
    }
  }
  // ---- the stone foundation and the long stone steps: whole under the church, broken among the ruins (PHOTO: their stones)
  {
    const tops = { frame: () => D.foot, ruin: () => -0.75 - rand() * 0.5 };
    for (const [name, top] of Object.entries(tops)) {
      const g = G(name + ' foundation');
      const runs = [[V(-LX, 0, LZ), V(1, 0, 0), V(0, 0, -1), 2 * LX], [V(LX, 0, -LZ), V(-1, 0, 0), V(0, 0, 1), 2 * LX], [V(LX, 0, LZ), V(0, 0, -1), V(-1, 0, 0), 2 * LZ], [V(-LX, 0, -LZ), V(0, 0, 1), V(1, 0, 0), 2 * LZ]];
      for (const [O, A, C, L] of runs) {
        const P = frameP(O, A, Y, C), n = Math.round(L / 2.4), bot = (u) => { const p = P(u, 0, 0); return groundAt(p.x, p.z) - 0.5; };
        for (let i = 0; i < n; i++) {
          const a = L * i / n, b = L * (i + 1) / n, h = Math.max(top(), (bot(a) + bot(b)) / 2 + 0.75);
          slab(g, { front: 'stone', back: 'stone', side: 'stone' }, P, [[a, bot(a)], [b, bot(b)], [b, h], [a, h]], { w0: 0.02 + (name === 'ruin' ? rand() * 0.12 : 0), w1: 1.4 });
        }
      }
      for (const x of D.door.xs) {                                                                // two or three long steps
        const gy = groundAt(x, LZ + 2), n2 = Math.max(2, Math.round((-0.15 - gy) / 0.65)), h = (-0.15 - gy) / n2, half = D.door.half + 0.9;
        for (let k = 0; k < n2; k++) g.box('step', [x - half, gy - 0.6, LZ + 0.02], [x + half, -0.15 - k * h, LZ + 1.5 + k * 1.1]);
      }
    }
    for (let i = 0; i < 46; i++) {                                                               // fallen stones
      const a = rand() * 4 | 0, u = rand(), off = (rand() - 0.5) * 7, x = a < 2 ? (u - 0.5) * 2 * LX : (a === 2 ? 1 : -1) * (LX + off), z = a < 2 ? (a ? 1 : -1) * (LZ + off) : (u - 0.5) * 2 * LZ;
      const s = 0.3 + rand() * 0.6, yaw = rand() * 3, A = V(Math.cos(yaw), 0.1, Math.sin(yaw)).normalize(), C = A.clone().cross(Y).normalize();
      if (D.door.xs.some((d) => Math.abs(x - d) < 3.5) && z > LZ - 2) continue;
      G('ruin foundation').obox('stone', V(x, groundAt(x, z) + s * 0.2, z), A, C.clone().cross(A), C, [s, s * 0.45, s * 0.7]);
    }
    // print only: the piece of ground the ruins lie on, flat underneath, or the stones would come out loose and in the air
    const gp = G('ruin foundation (print)'), bx = LX + 4.4, bz = LZ + 5.4, m = 16;
    const X = (i) => -bx + 2 * bx * i / m, Z = (j) => -bz + 2 * bz * j / m, top = (i, j) => V(X(i), groundAt(X(i), Z(j)), Z(j));
    let low = Infinity;
    for (let i = 0; i <= m; i++) for (let j = 0; j <= m; j++) low = Math.min(low, top(i, j).y);
    const foot = (i, j) => top(i, j).setY(low - 0.5), uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
      gp.quad('stone', [top(i, j), top(i + 1, j), top(i + 1, j + 1), top(i, j + 1)], uv, Y);
      gp.quad('stone', [foot(i, j), foot(i + 1, j), foot(i + 1, j + 1), foot(i, j + 1)], uv, Y.clone().negate());
    }
    for (let i = 0; i < m; i++) for (const [a, b, n] of [[[i, 0], [i + 1, 0], V(0, 0, -1)], [[i, m], [i + 1, m], V(0, 0, 1)], [[0, i], [0, i + 1], V(-1, 0, 0)], [[m, i], [m, i + 1], V(1, 0, 0)]]) {
      gp.quad('stone', [foot(...a), foot(...b), top(...b), top(...a)], uv, n);
    }
  }

  // ================================================================ the log house of 1793 (GUESS, after Cane Ridge)
  {
    const { LX: X, LZ: Z, t: tl, wallTop, base, over: o } = LG, g = (n) => G('log ' + n);
    const A1 = makeCourses(base, wallTop, 11, { seed: 5, gapFrac: 0.2 }), B1 = [[base, 0.05], ...makeCourses(0.1, wallTop, 10, { seed: 8, gapFrac: 0.2 })];
    const keys = { log: ['log1', 'log2', 'log3'], end: 'end', chink: 'chink' };
    const hole = (kind, uc, d, c) => { const [s, h] = snapToCourses(c, kind === 'door' ? 0 : d.v0, kind === 'door' ? d.top : d.v1); return { kind, uc, d, cut: [uc - d.half, uc + d.half, kind === 'door' ? base - 0.01 : s, h] }; };
    const defs = [
      ['right', V(X, 0, -Z), V(0, 0, 1), V(1, 0, 0), 2 * Z, A1, [hole('door', Z, LG.door, A1)]],
      ['left', V(-X, 0, Z), V(0, 0, -1), V(-1, 0, 0), 2 * Z, A1, [hole('door', Z, LG.door, A1)]],
      ['south', V(-X, 0, Z), V(1, 0, 0), V(0, 0, 1), 2 * X, B1, [hole('door', X, LG.door, B1), ...LG.win.xs.map((x) => hole('win', x + X, LG.win, B1))]],
      ['north', V(X, 0, -Z), V(-1, 0, 0), V(0, 0, -1), 2 * X, B1, [hole('win', X, LG.high, B1), ...LG.win.xs.map((x) => hole('win', X - x, LG.win, B1))]],
    ];
    defs.forEach(([name, O, A, N, L, courses, holes], i) => {
      const P = frameP(O, A, Y, N.clone().negate());
      logWall(g('walls'), P, { courses, t: tl, holes: holes.map((h) => h.cut), keys, ends: [-o, L + o], chink: [0, L], seed: i * 11 + 3, u0: 0, u1: L, bevel: 0.12 });
      const bot = (u) => { const p = P(u, 0, 0); return groundAt(p.x, p.z) - 0.4; };
      slab(g('foundation'), { front: 'stone' }, P, [[0, bot(0)], [L, bot(L)], [L, base], [0, base]], { w0: -0.05, w1: tl + 0.1 });
      for (const h of holes) {
        const [u0, u1, v0, v1] = h.cut, b = h.d.b, door = h.kind === 'door';
        openingFrame(g('frames'), 'timber', P, u0, u1, door ? 0 : v0, v1, tl, { b, sill: !door, face: 0 });
        const W = u1 - u0 - 2 * b, wrap = new THREE.Group(), pivot = new THREE.Group(), q = new Geo();
        const Dh = door ? A.clone() : Y.clone().cross(N).normalize(), at0 = Dh.dot(A) > 0, H = v1 - (door ? 0 : v0) - 2 * b;
        wrap.position.copy(P(at0 ? u0 + b : u1 - b, door ? 0.02 : v0 + b, door ? tl - 0.02 : -0.1));
        wrap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Dh, Y, Dh.clone().cross(Y).normalize()));
        wrap.add(pivot); root.add(wrap); only.log.push(wrap);
        q.box('boards', [0, 0, -0.08], [W, door ? v1 - b - 0.03 : H, 0]);
        for (const y of [0.45, (door ? v1 - b : H) - 0.55]) q.box('boards', [0.06, y - 0.18, -0.15], [W - 0.06, y + 0.18, -0.08]);
        const m = q.mesh(M, `log ${name} ${h.kind}`); m.castShadow = m.receiveShadow = true; pivot.add(m);
        if (door) {
          slab(g('frames'), { front: 'timber' }, P, rect(u0, u1, base, 0), { w0: -0.05, w1: tl + 0.05 });
          const pm = P(h.uc, 0, 0), gy = groundAt(pm.x, pm.z), n = Math.max(1, Math.round((-0.1 - gy) / 0.8));
          for (let k = 0; k < n; k++) slab(g('steps'), { front: 'step' }, P, rect(u0 - 0.3, u1 + 0.3, gy - 0.5, -0.1 - k * (-0.1 - gy) / n), { w0: -1.3 - k * 1.1, w1: 0 });
          const f = (w, y = 0) => { const p = P(h.uc, y, w); return [p.x, y, p.z]; };
          doors.push({ id: `log ${name}`, pivot, sign: Dh.clone().cross(Y).dot(N) > 0 ? 1 : -1, open: 1.5, enabled: () => st.building === 'log',
            route: { out: f(-12), mid: f(tl / 2), in: f(tl + 4) },
            hit: (p) => { const r = p.clone().sub(O); return st.building === 'log' && Math.abs(r.dot(A) - h.uc) < W / 2 + 0.2 && Math.abs(r.dot(N)) < 0.9 && p.y > -0.2 && p.y < v1; } });
        } else pivot.rotation.y = Dh.clone().cross(Y).dot(N) > 0 ? 2.6 : -2.6;                    // board shutters standing open
      }
    });
    slab(g('floor'), { front: 'timber', back: 'puncheon', side: 'timber' }, PLAN, rect(-X + tl, X - tl, -Z + tl, Z - tl), { w0: -0.25, w1: 0, front: false });
    for (const x of [-X * 0.5, 0, X * 0.5]) g('beams').box('timber', [x - 0.4, wallTop - 0.95, -Z - 0.2], [x + 0.4, wallTop, Z + 0.2]);
    const k = LG.pitch, A = Math.atan(k), S = Math.sin(A), C = Math.cos(A), zE = Z + LG.eave, yE = wallTop - k * LG.eave, r = g('roof'), xv = X + LG.verge;
    for (const s of [-1, 1]) {
      const n = V(0, C, s * S), R = (u, q, d) => V(u, yE, s * zE).addScaledVector(V(0, S, -s * C), q).addScaledVector(n, d), L = zE / C;
      r.quad('shakes', [R(-xv, 0, 0.25), R(xv, 0, 0.25), R(xv, L + 0.1, 0.25), R(-xv, L + 0.1, 0.25)], [[-xv, 0], [xv, 0], [xv, L], [-xv, L]], n);
      r.quad('boards', [R(-xv, 0, 0), R(xv, 0, 0), R(xv, L, 0), R(-xv, L, 0)], [[-xv, 0], [xv, 0], [xv, L], [-xv, L]], n.clone().negate());
      r.quad('timber', [R(-xv, 0, 0), R(xv, 0, 0), R(xv, 0, 0.25), R(-xv, 0, 0.25)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, -S, s * C));
      for (const x of [-xv, xv]) r.quad('timber', [R(x, 0, 0), R(x, L, 0), R(x, L, 0.25), R(x, 0, 0.25)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(Math.sign(x), 0, 0));
      for (let x = -X + 0.3; x <= X; x += 2.2) r.beam('timber', R(x, 0.1, -0.2), R(x, L, -0.2), 0.28, 0.36, { up: n });
    }
    for (const s of [-1, 1]) slab(g('gables'), { front: 'boards', back: 'boards', side: 'timber' }, frameP(V(s * (X + 0.02), 0, 0), V(0, 0, 1), Y, V(-s, 0, 0)),
      [[-Z, wallTop], [Z, wallTop], [0, wallTop + k * Z - 0.05]], { w0: -0.06, w1: 0.04 });
    // a raised stand under the high window on the north side, and split-log benches (GUESS, after Cane Ridge and Old Mulkey)
    const p = g('pulpit'), zb = -Z + tl;
    p.box('puncheon', [-3.2, 0, zb], [3.2, 2.2, zb + 4]); p.box('boards', [-3.2, 2.2, zb + 3.75], [3.2, 5.2, zb + 4]); p.box('timber', [-3.35, 5.2, zb + 3.5], [3.35, 5.35, zb + 4.2]);
    for (const s of [-1, 1]) p.box('boards', [Math.min(s * 3.2, s * 3), 2.2, zb + 1.6], [Math.max(s * 3.2, s * 3), 5.2, zb + 4]);
    for (let i = 0; i < 3; i++) p.box('puncheon', [3.2, 0, zb + 0.1], [3.2 + 0.9 * (3 - i), 0.73 * (i + 1) - 0.2, zb + 1.5]);
    for (let i = 0; i < 6; i++) for (const [x0, x1] of [[-X + 1.2, -13.2], [-11.4, -2], [2, 11.4], [13.2, X - 1.2]]) bench(g('benches'), 'timber', V((x0 + x1) / 2, 0, -5.2 + i * 2.9), V(0, 0, -1), x1 - x0, { back: false, seat: 1.5, legs: 3 });
  }

  // ================================================================ the graveyard and its dry-stone wall (PHOTO: the stones; their places GUESS)
  {
    const g = G('graves'), r = seeded(19), x0 = 8, x1 = 46, z0 = -58, z1 = -28;
    const tablet = (w, h, d, arch) => {
      const s = new THREE.Shape(), b = w / 2;
      s.moveTo(-b, 0); s.lineTo(b, 0); s.lineTo(b, h - (arch ? b : 0)); if (arch) s.absarc(0, h - b, b, 0, Math.PI, false); else { s.lineTo(b, h); s.lineTo(-b, h); } s.lineTo(-b, 0);
      return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, -d / 2);
    };
    for (let i = 0; i < 24; i++) {
      const x = x0 + 4 + (i % 6) * 5.6 + (r() - 0.5) * 2.4, z = z1 - 4 - Math.floor(i / 6) * 7 + (r() - 0.5) * 2, h = 1.9 + r() * 1.3, w = 1.2 + r() * 0.5;
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((r() - 0.5) * 0.2, (r() - 0.5) * 0.25, (r() - 0.5) * 0.1)).setPosition(x, groundAt(x, z) - 0.25, z);
      g.addBuffer(r() < 0.65 ? 'graveLime' : 'graveDark', tablet(w, h + 0.25, 0.22, r() < 0.75), m);
    }
    const lx = 12, lz = z1 - 2.2, ly = groundAt(lx, lz);                                        // "Lutie F. A.": a scrolled Victorian stone, simplified
    g.box('graveDark', [lx - 1.05, ly - 0.2, lz - 0.6], [lx + 1.05, ly + 0.6, lz + 0.6]); g.box('graveDark', [lx - 0.85, ly + 0.6, lz - 0.42], [lx + 0.85, ly + 2.6, lz + 0.42]);
    g.addBuffer('graveDark', tablet(2.1, 1.35, 0.75, true), new THREE.Matrix4().makeTranslation(lx, ly + 2.55, lz)); g.addBuffer('graveLime', tablet(1.1, 2.0, 0.1, true), new THREE.Matrix4().makeTranslation(lx, ly + 0.7, lz + 0.43));
    const run = (xa, za, xb, zb) => {
      const L = Math.hypot(xb - xa, zb - za), n = Math.max(1, Math.round(L / 4.6)), A = V((xb - xa) / L, 0, (zb - za) / L), C = V(-A.z, 0, A.x);
      for (let i = 0; i < n; i++) {
        const x = xa + (xb - xa) * (i + 0.5) / n, z = za + (zb - za) * (i + 0.5) / n, h = 2.7 + r() * 0.3, y = groundAt(x, z);
        g.obox('dry', V(x, y + h / 2 - 0.3, z), A, Y, C, [L / n / 2 + 0.03, h / 2 + 0.2, 0.7 + r() * 0.12], { uvOff: [i * 4.6, 0] });
      }
    };
    run(x0, z0, x1, z0); run(x1, z0, x1, z1); run(x1, z1, x0 + 14, z1); run(x0 + 8, z1, x0, z1); run(x0, z1, x0, z0);
  }

  const parts = meshes(geos, M, root);
  if (parts.graves) parts.graves.userData.noPrint = true;
  const land = landMesh(M, groundAt);
  root.add(land);
  // the wood that has grown over the ruins (PHOTO): young trees round and inside the foundation
  const wood = new THREE.Group();
  {
    const r = seeded(5), big = [], low = [], clear = (x, z) => (Math.abs(x - 16) < 20 && z > 14) || (x > 2 && x < 52 && z < -22 && z > -64) || Math.hypot(x - 38, z + 14) < 14;
    for (let i = 0; i < 70; i++) {
      const a = r() * Math.PI * 2, d = 30 + r() * 50, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (!clear(x, z)) big.push([x, z, 'broad', 0.55 + r() * 0.4]);
    }
    for (let i = 0; i < 11; i++) big.push([(r() - 0.5) * 30, (r() - 0.5) * 36, 'broad', 0.2 + r() * 0.2]);
    for (let i = 0; i < 90; i++) {                                                               // undergrowth: crowns close to the ground
      const x = (r() - 0.5) * 70, z = (r() - 0.5) * 72;
      if (!(z > LZ + 1 && Math.abs(x - 12) < 18) && !(x > 4 && z < -24) && Math.abs(Math.abs(x) - LX) > 2.4 && Math.abs(Math.abs(z) - LZ) > 2.4) low.push([x, z, 'broad', 0.07 + r() * 0.06]);
    }
    wood.add(makeTrees({ n: 0, seed: 8, ground: groundAt, at: big }));
    wood.add(makeTrees({ n: 0, seed: 9, ground: (x, z) => groundAt(x, z) - 1.7, at: low }));
  }
  wood.traverse((o) => { o.userData.noPrint = true; });
  wood.name = 'ground: wood'; root.add(wood);

  let cutOn = false;
  // the preaching stand of the June 1801 communion, beside the log house. Only a "tent erected in a neighboring grove" is
  // recorded (Cleveland 1916, p. 96), so the stand follows the one John Rogers saw in Ohio (camp-ground.js); the place, the
  // seats, the fires and the form of the tent are GUESSES. No family tents: the writer says this meeting first showed the
  // need of camping on the ground.
  const camp = campGround(T, { O: V(-44, 0, 38), F: V(-1, 0, 0.12), ground: groundAt, sun: [0.5, -0.7], seed: 23,
    bigTent: { u: 37, f: 17, face: -1, w: 22, l: 18, h: 12 } });
  root.add(camp);

  const apply = () => {
    const b = st.building;
    for (const [n, m] of Object.entries(parts)) {
      const own = n.startsWith('frame ') ? b === 'frame' : n.startsWith('log ') ? b === 'log' : n.startsWith('ruin ') ? b === 'ruins' : true;
      m.visible = own && !(cutOn && CONFIG.cut.includes(n));
    }
    for (const k of ['frame', 'log']) for (const o of only[k]) o.visible = b === k && (!o.userData.sh || o.userData.sh === st.shutters);
    if (parts.graves) parts.graves.visible = b !== 'log';                                         // none of the stones seen is as old as 1793
    wood.visible = b === 'ruins';
    camp.visible = b === 'log' && st.camp === 'on';
  };
  const setFinish = (n, v) => { st[n] = v; apply(); };
  const onCut = (on) => { cutOn = on; apply(); };
  const canStand = (x, z, y, doorOpen) => {
    if (y > 9) return null;
    if (st.building === 'ruins') return Math.abs(x) < LX - 2 && Math.abs(z) < LZ - 2 ? groundAt(x, z) : null;
    if (st.building === 'log') {
      const { LX: X, LZ: Z } = LG;
      if (Math.abs(x) < 3.7 && z < -Z + 5.2) return null;
      if (Math.abs(x) < X - 1 && Math.abs(z) < Z - 1) return 0;
      return doorOpen && ((Math.abs(z) < 1.4 && Math.abs(x) < X + 2.5) || (Math.abs(x) < 1.4 && z > 0 && z < Z + 2.5)) ? 0 : null;
    }
    const q = D.platform;
    if (Math.abs(x) < q.half && z < q.z) return Math.abs(x) < 2.2 && z > q.z - 3 ? null : q.y;
    if (Math.abs(x) < IX - 0.5 && Math.abs(z) < IZ - 0.5) return 0;
    return doorOpen && D.door.xs.some((d) => Math.abs(x - d) < 1.2) && z > 0 && z < LZ + 1.5 ? 0 : null;
  };
  apply();
  return { root, parts, materials: M, setFinish, onCut, doors, canStand, floors: [parts['frame floor'], parts['frame platform'], parts['log floor'], land].filter(Boolean), state: st, noGroundPlane: true, groundAt };
}
