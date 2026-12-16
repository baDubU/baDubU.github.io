// Harman's Station (eastern Kentucky): the blockhouse of the winter of 1787-88, alone and inside the stockade of summer 1788.
// The 3D model, built in code. The Indians burned it in the winter of 1788-89.
//
// Units are FEET. Axes: x = east, y = up, z = south; the origin is the middle of the blockhouse, y = 0 its lower floor. The river is to the
// west (x about -375), flowing north; the hills "back of the bottom" to the east. Sources:
//   CON    W. E. Connelley, The Founding of Harman's Station (1910), pp. 66-68, 73-77: written from what Adam P. Wiley, Jennie Wiley's
//          son, told him. Every size in it is "about".
//   ART    the drawings in the same book (frontispiece; facing p. 84), by an artist of 1910: how he imagined it, not evidence.
//   PHOTO  the same book's photographs of the bottom (facing pp. 104, 148), about 1910.       GUESS  no source.
// See planning/3d-models/harman-blockhouse/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, frameP, PLAN, std, meshes, seeded, drape, woods, clamp } from '../kit.js';
import { makeLog, drawLog, left, pole, halfLog } from '../round-logs.js';
import { wallFrame, singleLeaf, walker } from '../storeys.js';
import { addSettingTextures } from '../horse-hollow-cabin/horse-hollow-cabin-setting.js';

export const D = {
  A: 10,                                  // half the lower storey: "about twenty feet square" (CON)
  over: 2,                                // "The upper story projected ... about two feet on every side" (CON)
  round: 0.95, r: 0.46, t: 0.92,          // a round of logs, a log's half thickness, the wall's (GUESS)
  F2: 9.25,                               // the upper floor (GUESS: nine rounds of logs, two more for the timbers that carry the overhang)
  eave: 16.15,                            // the roof's underside at the upper wall's face (GUESS)
  pitch: 0.7, drip: 1.3,                  // 35 degrees (read loosely off ART); the eave past the wall (GUESS)
  door: { half: 2, top: 6.65, thick: 0.5 },      // "split oak timbers six inches in thickness" (CON); its width and height GUESS
  loop: 0.28,                             // half a loophole's width: one log cut through (GUESS)
  hatch: [5.6, 9.0, -4.4, -0.4],          // the way up (GUESS)
  yard: 48, pale: 10,                     // the stockade, 96 ft square (ART allows 80 to 135) and 10 ft high (GUESS)
  gate: 4,                                // half the stockade's gateway (GUESS)
  range: 300,                             // "The timber about the fort was cut off close to the ground and burned back the full space of rifle range" (CON): 100 yards (GUESS)
};
const { A, r, t, F2 } = D, B = A + D.over, S = D.yard;
const vA = (k) => D.round * k + 0.005, vB = (k) => D.round * k - 0.47;       // centres of the logs: north and south walls; east and west walls
const K = D.pitch, H = B + D.drip, roofAt = (x, z) => D.eave + K * (B - Math.max(Math.abs(x), Math.abs(z)));

// ------------------------------------------------------------------ the land
// "about one hundred yards back from the east bank of the Louisa River"; "the river runs against the bluff on its west side, leaving a broad
// bottom on the east"; "a small stream flowed from the hills back of the bottom and passed close by the fort" (CON). Heights GUESS, after PHOTO.
const riverX = (z) => -393 + 30 * Math.sin(z / 420 + 0.5);
const streamZ = (x) => 66 + 7 * Math.sin(x / 47 + 0.6) + 3 * Math.sin(x / 19);
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const WATER = -17;
export const groundAt = (x, z) => {
  let y = -1.0 - 0.004 * clamp(-x, -60, 260) - 0.0035 * clamp(z, -200, 200) + 0.12 * Math.sin(x / 31) * Math.sin(z / 27) * smooth(20, 60, Math.hypot(x, z));
  const d = x - riverX(z);
  if (x > -330) y -= 1.5 * Math.exp(-(((z - streamZ(x)) / 3.2) ** 2));                     // the stream's bed
  if (d < 82) y += (-25 - y) * (1 - smooth(46, 80, d)) * (d > -46 ? 1 : 0);
  if (d <= -46) y = -25 + 30 * smooth(46, 78, -d) + Math.max(0, -d - 70) * 0.62 * (1 - 0.3 * smooth(300, 700, -d)) + 9 * Math.sin(z / 90 + x / 140) * smooth(110, 240, -d);   // the bluff
  const e = x - 560 - 50 * Math.sin(z / 260);
  if (e > 0) y += 0.5 * e * (1 - 0.35 * smooth(250, 700, e)) * (0.82 + 0.18 * Math.sin(z / 150 + 1)) * smooth(0, 70, e) ;                              // the hills
  return Math.min(y, 330 + 18 * Math.sin(z / 170) + 12 * Math.sin(x / 130));
};

export const CONFIG = {
  title: 'Harman’s Blockhouse',
  file: 'harman-blockhouse',
  stl: { scale: 100, header: 'Harman\'s blockhouse, Kentucky, 1788, 1:100, millimetres' },
  eye: 5.25, ground: -1, center: [0, 0, 0],
  fov: { out: 40, in: 70 },
  exposure: { out: 1.0, in: 1.3 },
  fog: [700, 3200],
  sun: { pos: [-95, 120, 88], target: [0, 4, 0], box: 92, far: 420, mapSize: 4096, intensity: 2.7 },
  orbit: { min: 22, max: 420, polar: 1.53, low: 3, box: [[-170, -3, -120], [170, 30, 130]], safe: 22, safeY: 26 },
  inLights: [],
  horizon: { hills: 2.2, r: 1650 },
  glbRadius: 90,
  trees: { n: 0, rMin: 600, rMax: 900, seed: 17, at: [] },
  cut: ['roof', 'roof pegs'],
  views: {
    outside: { mode: 'out', pos: [-47, 13, 36], target: [0, 8.2, 0] },
    door: { mode: 'out', pos: [-27, 4.2, 5], target: [-10, 4.6, 0] },
    inside: { mode: 'in', pos: [6.4, 0, 7.4], yaw: 48, pitch: -2 },
    above: { mode: 'in', pos: [8.2, F2, 8.8], yaw: 50, pitch: -9 },
    floor: { mode: 'in', pos: [-8.6, F2, 1.6], yaw: 60, pitch: -52 },
    under: { mode: 'out', pos: [-21, 1.6, 15.5], target: [-9.5, 8.2, 8.5] },
    roof: { mode: 'out', pos: [-30, 33, 34], target: [0, 18, 0] },
    river: { mode: 'out', pos: [-462, 17, 34], target: [-120, -24, 8], fov: 27 },
    stream: { mode: 'out', pos: [34, 9, 98], target: [2, 4, 18] },
    clearing: { mode: 'out', pos: [-150, 62, 150], target: [0, 0, 0] },
    plan: { mode: 'out', pos: [0, 60, 0.5], target: [0, 0, 0], cut: true },
  },
  reveal: { period: 'outside', corners: 'outside' },
  hint: { out: 'Drag to turn · Scroll or pinch to zoom · Right-drag to move · Click the door to step inside' },
};

// ------------------------------------------------------------------ materials
function makeMaterials(T) {
  addSettingTextures(T);                          // bark, riven boards (the Horse Hollow cabin's)
  const { rng, speckle, blotches } = T.helpers;
  // ground burned over: black in the middle, broken and fading at the edge
  T.add('scorch', [512, 512, (ctx, W, Hh, seed) => {
    const q = rng(seed); ctx.clearRect(0, 0, W, Hh);
    for (let i = 0; i < 2600; i++) {
      const a = q() * 6.283, d = Math.pow(q(), 0.75), x = W / 2 + Math.cos(a) * d * W * 0.47, y = Hh / 2 + Math.sin(a) * d * Hh * 0.47, s = 5 + q() * 20;
      ctx.fillStyle = `hsla(${24 + q() * 14},${8 + q() * 12}%,${9 + q() * 20}%,${0.34 * (1 - d * d)})`;
      ctx.beginPath(); ctx.ellipse(x, y, s, s * (0.5 + q() * 0.5), q() * 3, 0, 7); ctx.fill();
    }
    for (let i = 0; i < 1500; i++) { const a = q() * 6.283, d = Math.sqrt(q()) * 0.44; ctx.fillStyle = `rgba(${q() < 0.6 ? '20,17,15' : '168,160,150'},${0.25 + q() * 0.4})`; ctx.fillRect(W / 2 + Math.cos(a) * d * W, Hh / 2 + Math.sin(a) * d * Hh, 1 + q() * 4, 1 + q() * 3); }
  }, [1, 1], 2201]);
  T.add('mudHand', [512, 512, (ctx, W, Hh, seed) => {
    const q = rng(seed); ctx.fillStyle = '#a08a6c'; ctx.fillRect(0, 0, W, Hh);
    blotches(ctx, W, Hh, q, 60, 16, 70, 'rgba(112,88,62,A)', 0.1, 0.32); blotches(ctx, W, Hh, q, 40, 14, 60, 'rgba(198,182,152,A)', 0.1, 0.3);
    speckle(ctx, W, Hh, q, 12000, ['rgba(0,0,0,.16)', 'rgba(255,244,220,.14)'], 2);
  }, [3, 3], 2202]);
  const onGround = (o) => std({ ...o, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, transparent: true, depthWrite: false });
  return {
    log1: std({ map: T.logFace, color: 0xd8c3a0, roughness: 0.95 }), log2: std({ map: T.logFace, color: 0xc7b08d, roughness: 0.95 }), log3: std({ map: T.logFace, color: 0xb39c7c, roughness: 0.95 }),
    end: std({ map: T.endGrain, color: 0xd9c29a, roughness: 0.95 }), pole: std({ map: T.logFace, color: 0xb7a281, roughness: 0.95 }),
    seat: std({ map: T.timber, color: 0xd9b985, roughness: 0.8 }), seatBark: std({ map: T.bark, color: 0xb39c80, roughness: 0.95 }),
    clay: std({ map: T.mudHand, color: 0xc2ac8c, roughness: 1 }),
    oak: std({ map: T.timber, color: 0xd4b68a, roughness: 0.9 }), oakDark: std({ map: T.timber, color: 0xa98d66, roughness: 0.9 }),
    slab: std({ map: T.riven, color: 0xd2bd98, roughness: 0.95 }), slab2: std({ map: T.riven, color: 0xbda680, roughness: 0.95 }), slabUnder: std({ map: T.riven, color: 0xa28c6c, roughness: 0.95 }),
    floor: std({ map: T.timber, color: 0xb59c78, roughness: 0.9 }), peg: std({ color: 0x6e5638, roughness: 0.9 }),
    pale: std({ map: T.bark, color: 0xc4b294, roughness: 0.95 }), pale2: std({ map: T.logFace, color: 0xc2ab86, roughness: 0.95 }), paleTop: std({ map: T.endGrain, color: 0xe0cba4, roughness: 0.95 }),
    stumpBark: std({ map: T.bark, color: 0x4a433c, roughness: 1 }), stumpTop: std({ map: T.endGrain, color: 0x9c8666, roughness: 1 }),
    scorch: onGround({ map: T.scorch, roughness: 1 }), trod: onGround({ map: T.scorch, color: 0xffffff, roughness: 1, opacity: 0.55 }),
    stone: std({ map: T.stone, color: 0xa9a294, roughness: 0.95 }), water: std({ color: 0x46534a, roughness: 0.3, metalness: 0, envMapIntensity: 0.6 }), stream: std({ color: 0x3a4034, roughness: 0.42, metalness: 0, envMapIntensity: 0.5 }),
    dark: std({ color: 0x1d1915, roughness: 1 }),
    grass: std({ map: T.grass, color: 0xf0c08c, roughness: 1, vertexColors: true }),
  };
}

// The ground as a net: fine round the fort, coarser to the river and the hills, then out to the horizon
function landNet(M) {
  const line = () => { const a = []; for (let v = -105; v <= 105; v += 3) a.push(v); for (let v = 117; v < 720; v += 12) a.push(v, -v); for (const v of [760, 840, 960, 1120, 1320, 1560, 1850, 2200]) a.push(v, -v); return a.sort((p, q) => p - q); };
  const xs = line(), n = xs.length, pos = [], uv = [], idx = [];
  for (const z of xs) for (const x of xs) { pos.push(x, groundAt(x, z), z); uv.push(x, z); }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  // burned over inside rifle range; leaf mould and shade under the woods
  const col = [], wave = (x, z) => 0.5 + 0.25 * Math.sin(x / 13 + 2 * Math.sin(z / 29)) + 0.25 * Math.sin(z / 11 + 2.3 * Math.sin(x / 23));
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], z = pos[i + 2], d = Math.hypot(x, z) + 18 * Math.sin(Math.atan2(z, x) * 7), w = smooth(D.range - 12, D.range + 40, d), b = wave(x, z);
    const a = [0.8 - 0.3 * b, 0.69 - 0.24 * b, 0.6 - 0.22 * b], c = [0.5, 0.48, 0.42];
    for (let k = 0; k < 3; k++) col.push(a[k] + (c[k] - a[k]) * w);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, M.grass); m.receiveShadow = true; m.name = 'ground'; return m;
}

// ------------------------------------------------------------------ the model
export function build(T) {
  const M = makeMaterials(T), fine = T.quality === 'high', N = fine ? 12 : 8;
  const root = new THREE.Group(); root.name = 'Harman’s Blockhouse';
  const geos = {}, G = (n) => geos[n] || (geos[n] = new Geo());
  const st = { period: 'alone', corners: 'plain' };
  const rand = seeded(1787);
  const jut = () => 0.55 + rand() * 0.25;                                         // the log ends past the corners (GUESS)

  // ================================================================ walls. A wall's frame: u along it, v up, w in from its outer face.
  // one ring of log walls, half: half its outside width; ew, ns: the rounds of the north and south walls, of the east and west ones
  const L = 2 * A, frames = (h) => ({
    south: frameP(V(-h, 0, h), V(1, 0, 0), Y, V(0, 0, -1)), north: frameP(V(-h, 0, -h), V(1, 0, 0), Y, V(0, 0, 1)),
    west: frameP(V(-h, 0, -h), V(0, 0, 1), Y, V(1, 0, 0)), east: frameP(V(h, 0, -h), V(0, 0, 1), Y, V(-1, 0, 0)),
  });
  const ring = (part, h, ew, ns, holes, [y0, y1]) => {
    const P = frames(h), len = 2 * h;
    for (const side of ['south', 'north', 'west', 'east']) {
      const isNS = side === 'west' || side === 'east', [k0, k1] = isNS ? ns : ew, at = isNS ? vB : vA;
      for (let k = k0; k <= k1; k++) {
        const log = makeLog(rand, at(k), t / 2, r);
        for (const [a, b] of left(-jut(), len + jut(), at(k), r, holes[side] || [])) drawLog(G(part), P[side], log, a, b, { n: N });
      }
      // the daubing between the rounds: a thin wall of clay behind the logs' faces (GUESS); it also makes the print solid
      const hs = (holes[side] || []).map((q) => rect(q[0] - 0.03, q[1] + 0.03, Math.max(q[2], y0 + 0.02), q[3]));      // a hair wider than the logs' cut, so that the two do not shimmer
      slab(G(part), { front: 'clay', hole: 'oakDark' }, P[side], rect(0.2, len - 0.2, y0, y1), { holes: hs, w0: 0.22, w1: t - 0.22 });
    }
    return P;
  };
  const loops = (us, v) => us.map((u) => [u - D.loop, u + D.loop, v - 0.42, v + 0.42]);

  // ---------------- the lower storey, "about twenty feet square" (CON)
  const lv = { ew: vA(5), ns: vB(5) };                                              // the loopholes' heights: one log cut (GUESS)
  const lowHoles = {
    west: [[A - D.door.half, A + D.door.half, -0.05, D.door.top], ...loops([3.6, L - 3.6], lv.ns)],
    east: loops([3.4, 7.8, 12.2, 16.6], lv.ns), south: loops([3.4, 7.8, 12.2, 16.6], lv.ew), north: loops([3.4, 7.8, 12.2, 16.6], lv.ew),
  };
  const PL = ring('lower walls', A, [-1, 8], [0, 8], lowHoles, [-0.95, 8.2]);
  {                                                                                 // posts and head of the doorway: split oak
    const g = G('lower walls'), dr = D.door;
    for (const u of [A - dr.half, A + dr.half - 0.22]) slab(g, { front: 'oak' }, PL.west, rect(u, u + 0.22, -0.02, dr.top), { w0: -0.03, w1: t + 0.03 });
    slab(g, { front: 'oak' }, PL.west, rect(A - dr.half, A + dr.half, dr.top - 0.22, dr.top), { w0: -0.03, w1: t + 0.03 });
    slab(g, { front: 'oak' }, PL.west, rect(A - dr.half, A + dr.half, -0.16, 0.02), { w0: -0.06, w1: t });
  }

  // ---------------- the timbers of the overhang (GUESS: the plain way to do it). One layer runs north and south, its ends carrying the upper north and
  // south walls; the next lies across it, its ends carrying the east and west ones.
  {
    const g = G('overhang'), y1 = vB(9), y2 = vA(9), h = D.hatch, reach = B + 0.28;
    for (const x of [-A + t / 2, -4.9, 0.1, 5.1, A - t / 2]) pole(g, 'pole', V(x, y1, -reach), V(x, y1, reach), 0.45, { n: N, off: x });
    for (const z of [-A + t / 2, -7.2, -4.85, -2.4, 0.05, 2.5, 4.9, 7.2, A - t / 2]) {
      const cut = z > h[2] && z < h[3];
      for (const [a, b] of cut ? [[-reach, h[0] - 0.1], [h[1] + 0.05, reach]] : [[-reach, reach]]) pole(g, 'pole', V(a, y2, z), V(b, y2, z), 0.42, { n: N, off: z * 1.7 });
    }
  }

  // ---------------- the upper storey, two feet wider every way (CON)
  const uv2 = { ew: vA(14), ns: vB(15) }, uu = [3.2, 7.6, 12, 16.4, 20.8];
  const upHoles = { south: loops(uu, uv2.ew), north: loops(uu, uv2.ew), west: loops(uu, uv2.ns), east: loops(uu, uv2.ns) };
  ring('upper walls', B, [9, 16], [10, 17], upHoles, [8.75, 15.75]);
  {
    const g = G('upper walls'), y = D.eave;                                         // the plates the rafters stand on
    for (const s of [-1, 1]) { const zz = s * (B - t / 2); g.box('oakDark', [-B - 0.3, y - 0.62, zz - 0.4], [B + 0.3, y - 0.14, zz + 0.4]); g.box('oakDark', [zz - 0.4, y - 0.62, -B + t], [zz + 0.4, y - 0.14, B - t]); }
  }

  // ================================================================ floors
  {
    const f = G('floor');                                                            // puncheons below (GUESS: no floor is mentioned)
    for (let z = -A + t, w; z < A - t - 0.02; z += w) {
      w = Math.min(A - t - z, 0.9 + rand() * 0.6); if (A - t - z - w < 0.5) w = A - t - z;
      const m = -2 + rand() * 4;
      for (const [a, b] of [[-A + t, m], [m, A - t]]) { const d = rand() * 0.03; f.box('floor', [a + 0.015, -0.3 - d, z + 0.015], [b - 0.015, -d, z + w - 0.02], { uvOff: [rand() * 6, rand()] }); }
    }
    f.box('dark', [-A + t, -0.5, -A + t], [A - t, -0.32, A - t]);
  }
  {
    // above: puncheons over the room, and round the edge "this extra space was floored with heavy timbers in which loop-holes were cut
    // through which to fire down" (CON): a heavy plank over each side of the overhang, with five holes (how many, and their size: GUESS)
    const f = G('upper floor'), h = D.hatch, e = A - 0.12, i = B - t + 0.04, y0 = 8.95;
    for (let z = -e, w; z < e - 0.02; z += w) {
      w = 0.9 + rand() * 0.6;
      for (const q of [h[2], h[3], e]) if (z < q - 0.01 && z + w > q - 0.45) { w = q - z; break; }
      const inH = z >= h[2] - 0.01 && z < h[3] - 0.01, m = -3 + rand() * 6;
      for (const [a, b] of inH ? [[-e, 0.1], [0.1, h[0]], [h[1], e]] : [[-e, m], [m, e]]) { const d = rand() * 0.025; f.box('floor', [a + 0.015, y0 - d * 0.5, z + 0.015], [b - 0.015, F2 - d, z + w - 0.02], { uvOff: [rand() * 6, rand()] }); }
    }
    const strip = (P, u0, u1, us, w0, w1) => slab(f, { front: 'oak', hole: 'oakDark' }, P, rect(u0, u1, w0, w1), { holes: us.map((u) => rect(u - 0.5, u + 0.5, (w0 + w1) / 2 - 0.2, (w0 + w1) / 2 + 0.2)), w0: y0 - 0.02, w1: F2 + 0.02 });
    const flat = (O, U, W) => (a, b, c) => O.clone().addScaledVector(U, a).addScaledVector(W, b).setY(c);
    const us = [-8.6, -3.7, 1.28, 3.7, 8.6];
    for (const s of [-1, 1]) {
      strip(flat(V(0, 0, 0), V(0, 0, 1), V(s, 0, 0)), -i, i, us, e, i);               // west and east
      strip(flat(V(0, 0, 0), V(1, 0, 0), V(0, 0, s)), -e, e, [-7.4, -2.4, 2.6, 7.6], e, i);       // north and south
    }
  }

  // ---------------- the ladder and its hatch (GUESS)
  {
    const g = G('ladder'), h = D.hatch, xs = [6.55, 8.05], p0 = [0, 1.5], p1 = [12.4, -3.25], at = (x, k) => V(x, p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k);
    for (const x of xs) pole(g, 'pole', at(x, 0), at(x, 1), 0.13, { n: 8, r1: 0.1 });
    for (let k = 0.075; k < 0.95; k += 0.078) pole(g, 'pole', at(xs[0] - 0.12, k), at(xs[1] + 0.12, k), 0.07, { n: 6 });
    const f = G('upper floor');                                                       // a curb round the hole
    f.box('oakDark', [h[0] - 0.02, 8.4, h[2] - 0.12], [h[1] + 0.02, F2 - 0.05, h[2]]); f.box('oakDark', [h[0] - 0.02, 8.4, h[3]], [h[1] + 0.02, F2 - 0.05, h[3] + 0.12]);
  }

  // ================================================================ the roof: "sloped up from each of the four sides of the fort to a point in the center, and was made of thick
  // slabs of white oak timber 'pinned' to the log 'ribs' or rafters with long wooden pins" (CON)
  {
    const g = G('roof'), pg = G('roof pegs'), ang = Math.atan(K), C = Math.cos(ang), Si = Math.sin(ang), SL = H / C, yE = D.eave - K * D.drip, top = yE + K * H;
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pole(g, 'pole', V(sx * (H - 0.5), yE + K * 0.5 - 0.42, sz * (H - 0.5)), V(sx * 0.15, top - 0.5, sz * 0.15), 0.3, { r1: 0.22, n: N });      // a rafter up each corner
    const faces = [[V(0, 0, 1), V(1, 0, 0)], [V(0, 0, -1), V(-1, 0, 0)], [V(1, 0, 0), V(0, 0, -1)], [V(-1, 0, 0), V(0, 0, 1)]];
    const len = 6.1, show = (SL - 0.5) / 3, ribQ = [1.95, 5.6, 9.2, 12.6];
    for (const [O, U] of faces) {
      const up = O.clone().multiplyScalar(-C).addScaledVector(Y, Si), nn = O.clone().multiplyScalar(Si).addScaledVector(Y, C), base = O.clone().multiplyScalar(H).setY(yE);
      const R = (u, q, d) => base.clone().addScaledVector(U, u).addScaledVector(up, q).addScaledVector(nn, d), wide = (q) => H * (1 - q / SL);
      for (const q of ribQ) { const hw = wide(q) - 0.25; pole(g, 'pole', R(-hw, q, -0.27), R(hw, q, -0.27), 0.23, { n: N, off: q }); }       // the log ribs
      for (let c = 0; c < 3; c++) {
        const q0 = c * show, q1 = Math.min(SL - 0.02, q0 + len), W0 = wide(q0);
        for (let u = -W0 - rand() * 0.4, w; u < W0; u += w) {
          w = 0.75 + rand() * 0.5;                                                     // a slab 9 to 15 in. wide and 2 in. thick (GUESS)
          const a = Math.max(u + 0.012, -W0), b = Math.min(u + w - 0.012, W0), e = q0 + (c ? rand() * 0.14 : rand() * 0.1), th = 0.15 + rand() * 0.04;
          if (b - a < 0.06) continue;
          // clipped at the corners of the roof
          const lim = (x) => SL * (1 - Math.abs(x) / H), qa = Math.min(q1, lim(a)), qb = Math.min(q1, lim(b)), poly = [[a, Math.min(e, qa)], [b, Math.min(e, qb)], [b, qb]];
          const brk = H * (1 - q1 / SL);
          if (a < brk && b > brk) poly.push([brk, q1]);
          if (a < 0 && b > 0 && q1 >= SL - 0.05) poly.push([0, SL - 0.03]);
          if (a < -brk && b > -brk) poly.push([-brk, q1]);
          poly.push([a, qa]);
          const cl = poly.filter((p, i, l) => { const q = l[(i + l.length - 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.01; });
          if (cl.length < 3) continue;
          const lift = c ? 0.24 : 0.02, uo = [rand() * 2.4, rand() * 4], P = (x, q, d) => R(x, q, lift * (1 - (q - q0) / len) + 0.02 - d);
          slab(g, { front: rand() < 0.5 ? 'slab' : 'slab2', back: 'slabUnder', side: 'slab2' }, P, cl, { w0: -th, w1: 0, uv: (p) => [p[0] + uo[0], p[1] + uo[1]] });
          if (fine) for (const q of ribQ) if (q > e + 0.3 && q < Math.min(qa, qb) - 0.3 && (c === 0 || q > q0) && (c === 2 || q < q0 + show)) {
            const p = R((a + b) / 2 + (rand() - 0.5) * 0.3, q, 0.02 + lift * (1 - (q - q0) / len) + th);
            pg.addBuffer('peg', new THREE.CylinderGeometry(0.05, 0.055, 0.14, 6), new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(Y, nn), V(1, 1, 1)));
          }
        }
      }
    }
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const k of [0, 1, 2]) {       // slabs down each corner over the joint (GUESS)
      const a = k / 3, b = Math.min(1, (k + 1) / 3 + 0.04), q = (f, d) => V(sx * (H + 0.02) * (1 - f), yE + K * H * f + d, sz * (H + 0.02) * (1 - f)), o = V(sx, 0, sz).normalize(), nd = V(o.x * 0.44, 1, o.z * 0.44).normalize();
      g.beam('slab2', q(a, 0.34), q(b, 0.28), 0.95, 0.13, { up: nd, uvOff: [k * 2.1, 0] });
    }
    g.addBuffer('slab2', new THREE.ConeGeometry(0.85, 0.62, 4, 1).rotateY(Math.PI / 4), new THREE.Matrix4().makeTranslation(0, top + 0.42, 0));
  }

  // ================================================================ at the door: a split log to step up by, the bar, its keepers
  {
    const g = G('step'), y = groundAt(-A - 1.2, 0);
    halfLog(g, V(-A - 1.05, -0.42, -1.9), V(0, 0, 1), 3.8, 0.62); g.box('oakDark', [-A - 1.45, y - 0.25, -1.5], [-A - 0.65, -0.75, -1.0]); g.box('oakDark', [-A - 1.45, y - 0.25, 1.0], [-A - 0.65, -0.75, 1.5]);
    const b = G('bar');                                                                // "secured by an immense beam of oak" (CON): standing by, the door being open
    b.beam('oak', V(-A + t + 0.55, 0.02, 3.35), V(-A + t + 0.3, 6.55, 3.15), 0.62, 0.5, { up: V(1, 0, 0) });
    const kp = G('bar keepers');
    for (const z of [-2.75, 2.45]) { kp.box('oakDark', [-A + t - 0.05, 2.55, z - 0.2], [-A + t + 0.95, 2.95, z + 0.2]); kp.box('oakDark', [-A + t + 0.66, 2.95, z - 0.2], [-A + t + 0.95, 3.65, z + 0.2]); }
  }

  // ================================================================ the stockade: "The settlers surrounded it with a stockade" (CON p. 77). Everything else about it: GUESS
  const turretAt = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  {
    const g = G('stockade'), n = fine ? 8 : 6, q = new THREE.Quaternion(), m = new THREE.Matrix4();
    const post = (x, z, h = D.pale + (rand() - 0.5) * 0.7) => {
      const y = groundAt(x, z), rr = 0.4 + rand() * 0.07, c = new THREE.CylinderGeometry(rr * 0.93, rr, h + 0.6, n, 1, true), a = rand() * 6.28, uv = c.attributes.uv;
      const peeled = rand() < 0.28;                                                  // a few with the bark off: that picture's grain runs the other way
      for (let i = 0; i < uv.count; i++) { const p = uv.getX(i) * 2.6 + a, l = uv.getY(i) * h + a; if (peeled) uv.setXY(i, l, p); else uv.setXY(i, p, l); }
      q.setFromEuler(new THREE.Euler((rand() - 0.5) * 0.015, a, (rand() - 0.5) * 0.015));
      g.addBuffer(peeled ? 'pale2' : 'pale', c, m.compose(V(x, y + h / 2 - 0.3, z), q, V(1, 1, 1)));
      g.addBuffer('paleTop', new THREE.ConeGeometry(rr * 0.94, 0.75, n, 1, false), m.compose(V(x, y + h + 0.375, z), q, V(1, 1, 1)));
    };
    const step = 0.84;
    for (let u = -S; u < S - 0.1; u += step) { post(u, -S); post(S, u); post(-u, S); if (Math.abs(u) > D.gate + 0.2) post(-S, -u); }
    for (const z of [-D.gate - 0.15, D.gate + 0.15]) post(-S, z, D.pale + 2.4);
    g.beam('oak', V(-S, D.pale + 0.55 + groundAt(-S, 0), -D.gate - 0.7), V(-S, D.pale + 0.55 + groundAt(-S, 0), D.gate + 0.7), 0.6, 0.6);
    // rails pinned along the inside
    for (const y of [3, 7.4]) for (const [a, b] of [[V(-S + 0.55, y, -S + 0.5), V(-S + 0.55, y, -D.gate - 0.2)], [V(-S + 0.55, y, D.gate + 0.2), V(-S + 0.55, y, S - 0.5)], [V(-S + 0.5, y, -S + 0.55), V(S - 0.5, y, -S + 0.55)], [V(S - 0.55, y, -S + 0.5), V(S - 0.55, y, S - 0.5)], [V(-S + 0.5, y, S - 0.55), V(S - 0.5, y, S - 0.55)]]) {
      a.y += groundAt(a.x, a.z); b.y += groundAt(b.x, b.z); g.beam('oakDark', a, b, 0.3, 0.4);
    }
    // the gate's two leaves, standing open
    const l = G('gate');
    for (const s of [-1, 1]) {
      const O = V(-S + 0.5, groundAt(-S, 0) + 0.25, s * (D.gate - 0.2)), U = V(Math.cos(0.22), 0, s * Math.sin(0.22)), Nn = V(-U.z, 0, U.x);
      for (let k = 0; k < 5; k++) l.obox('oak', O.clone().addScaledVector(U, 0.38 + k * 0.74).setY(O.y + 4.3), U, Y, Nn, [0.355, 4.3 + rand() * 0.1, 0.16], { uvOff: [rand() * 5, rand()] });
      for (const y of [1.2, 4.2, 7.4]) l.obox('oakDark', O.clone().addScaledVector(U, 1.85).addScaledVector(Nn, -s * -0.26).setY(O.y + y), U, Y, Nn, [1.9, 0.26, 0.12]);
    }
    const gp = G('stockade (print)');                                                  // print only: one wall behind the poles
    const pb = (a, b) => gp.box('pale', a, b);
    pb([-S, -2.2, -S], [S, -0.92, S]);                                                 // and one slab of ground, so that the blockhouse, the gate and the walls hold together
    pb([-S, -2, -S - 0.25], [S, 8.4, -S + 0.25]); pb([-S, -2, S - 0.25], [S, 8.4, S + 0.25]); pb([S - 0.25, -2, -S], [S + 0.25, 8.4, S]); pb([-S - 0.25, -2, -S], [-S + 0.25, 8.4, -D.gate]); pb([-S - 0.25, -2, D.gate], [-S + 0.25, 8.4, S]);
  }
  // ---------------- the corner turrets of the book's drawings (ART)
  for (const [sx, sz] of turretAt) {
    const g = G('turrets'), cx = sx * S, cz = sz * S, y0 = groundAt(cx, cz), h = 3, yb = y0 + 8.6, yt = y0 + 15.2;
    for (const [a, b] of turretAt) pole(g, 'pole', V(cx + a * (h - 0.4), y0 - 0.5, cz + b * (h - 0.4)), V(cx + a * (h - 0.4), yb, cz + b * (h - 0.4)), 0.36, { n: N });
    g.box('floor', [cx - h, yb, cz - h], [cx + h, yb + 0.3, cz + h]);
    for (let k = 0; k < 7; k++) {
      const y = yb + 0.72 + k * 0.84;
      for (const s of [-1, 1]) {
        const cutE = k === 4 ? [[-h - 0.5, -0.3], [0.3, h + 0.5]] : [[-h - 0.5, h + 0.5]];
        for (const [a, b] of cutE) { pole(g, 'pole', V(cx + a, y, cz + s * (h - 0.4)), V(cx + b, y, cz + s * (h - 0.4)), 0.41, { n: 8, off: k * 1.3 + a }); pole(g, 'pole', V(cx + s * (h - 0.4), y - 0.42, cz + a), V(cx + s * (h - 0.4), y - 0.42, cz + b), 0.41, { n: 8, off: k * 2.1 + a }); }
      }
    }
    const e = h + 0.9, ap = V(cx, yt + 3.1, cz), cs = [[-e, -e], [e, -e], [e, e], [-e, e]].map(([a, b]) => V(cx + a, yt - 0.35, cz + b));
    for (let i = 0; i < 4; i++) { const p = cs[i], c = cs[(i + 1) % 4], mid = p.clone().add(c).multiplyScalar(0.5).sub(V(cx, yt - 4, cz)); g.tri('slab', [p, c, ap], [[0, 0], [2 * e, 0], [e, 5]], mid); }
    g.quad('slabUnder', cs, [[0, 0], [2 * e, 0], [2 * e, 2 * e], [0, 2 * e]], Y.clone().negate());
  }

  // ================================================================ "some cabins which the settlers had erected in the vicinity" (CON p. 77): three; number, place and look GUESS
  const cabin = (cx, cz, hx, hz, dir) => {                                          // ridge along x; door in the side facing dir (+1 south, -1 north)
    const g = G('cabins'), y0 = groundAt(cx, cz) + 0.35, R0 = 0.9, rows = 8, wt = y0 + rows * R0;
    for (let k = 0; k < rows; k++) {
      const y = y0 + (k + 0.5) * R0;
      for (const s of [-1, 1]) {
        const open = s === dir && k < 7 ? [[-hx - 0.6, -1.4], [1.4, hx + 0.6]] : [[-hx - 0.6, hx + 0.6]];
        for (const [a, b] of open) pole(g, 'pole', V(cx + a, y, cz + s * (hz - 0.4)), V(cx + b, y, cz + s * (hz - 0.4)), 0.42, { n: 8, off: rand() * 7 });
        pole(g, 'pole', V(cx + s * (hx - 0.4), y - 0.45, cz - hz - 0.6), V(cx + s * (hx - 0.4), y - 0.45, cz + hz + 0.6), 0.42, { n: 8, off: rand() * 7 });
      }
    }
    for (const s of [-1, 1]) {
      const dz = s * (hz - 0.4);
      if (s === dir) for (const [a, b] of [[-hx + 0.4, -1.4], [1.4, hx - 0.4]]) g.box('clay', [cx + a, y0 - 0.4, cz + dz - 0.16], [cx + b, wt, cz + dz + 0.16]); else g.box('clay', [cx - hx + 0.4, y0 - 0.4, cz + dz - 0.16], [cx + hx - 0.4, wt, cz + dz + 0.16]);
      g.box('clay', [cx + s * (hx - 0.4) - 0.16, y0 - 0.4, cz - hz + 0.4], [cx + s * (hx - 0.4) + 0.16, wt, cz + hz - 0.4]);
    }
    const z = cz + dir * (hz - 0.75); g.box('dark', [cx - 1.4, y0 - 0.3, Math.min(z, z - dir * 0.1)], [cx + 1.4, y0 + 6.2, Math.max(z, z - dir * 0.1)]);          // dark inside: not for stepping into
    const kk = 0.62, ye = wt - 0.1, ov = 1.1, rid = ye + kk * hz;
    for (const s of [-1, 1]) {
      for (let j = 1; j * R0 < kk * hz - 0.3; j++) { const half = hz - (j * R0 + 0.2) / kk; if (half > 0.4) pole(g, 'pole', V(cx + s * (hx - 0.4), ye + (j - 0.5) * R0 + 0.1, cz - half), V(cx + s * (hx - 0.4), ye + (j - 0.5) * R0 + 0.1, cz + half), 0.42, { n: 8 }); }
      g.tri('clay', [V(cx + s * (hx - 0.4), ye - 0.1, cz - hz + 0.3), V(cx + s * (hx - 0.4), ye - 0.1, cz + hz - 0.3), V(cx + s * (hx - 0.4), rid - 0.1, cz)], [[0, 0], [2 * hz, 0], [hz, 4]], V(s, 0, 0));
      const nrm = V(0, 1, s * kk).normalize(), dn = V(0, -kk, s).normalize(), LL = (hz + ov) * Math.hypot(1, kk);
      for (let c = 0; c < 3; c++) for (let x = -hx - 0.7, w; x < hx + 0.7; x += w) {                                 // riven boards, three courses
        w = 0.6 + rand() * 0.35; const x1 = Math.min(hx + 0.7, x + w), q0 = c * LL / 3 - (c ? 0.5 : 0), q1 = (c + 1) * LL / 3, lf = 0.1 + (2 - c) * 0.09, pt = (q) => V(cx, rid, cz).addScaledVector(dn, q).addScaledVector(nrm, lf);
        const a = pt(q0), b = pt(q1 + rand() * 0.12); a.x = b.x = cx + (x + x1) / 2; g.beam(rand() < 0.5 ? 'slab' : 'slab2', a, b, x1 - x - 0.02, 0.09, { up: nrm, uvOff: [rand() * 4, rand()] });
      }
    }
    for (let y = y0 - 0.6, k = 0; y < rid + 2.4; y += 0.5, k++) { const w = y < y0 + 5 ? 2.6 : 1.5, dd = y < y0 + 5 ? 1.3 : 0.95, x0 = cx + hx + 0.1; for (const s of [-1, 1]) { pole(g, 'pole', V(x0, y, cz + s * w), V(x0 + 2 * dd + 0.3, y, cz + s * w), 0.2, { n: 6 }); } pole(g, 'pole', V(x0 + 2 * dd, y + 0.25, cz - w - 0.3), V(x0 + 2 * dd, y + 0.25, cz + w + 0.3), 0.2, { n: 6 }); }
    g.box('clay', [cx + hx, y0 - 0.8, cz - 2.5], [cx + hx + 2.55, y0 + 5, cz + 2.5]); g.box('clay', [cx + hx, y0 + 4.9, cz - 1.42], [cx + hx + 1.95, rid + 2.5, cz + 1.42]); g.box('dark', [cx + hx + 0.35, rid + 2.45, cz - 1], [cx + hx + 1.6, rid + 2.52, cz + 1]);   // a chimney of sticks and clay
  };
  cabin(-14, -92, 8, 7, 1); cabin(34, -104, 7.5, 6.5, 1); cabin(82, -58, 8, 7, 1);

  // ================================================================ the clearing: timber "cut off close to the ground and burned back the full space of rifle range" (CON)
  {
    const g = G('stumps'), sc = G('ground: burnt'), n = fine ? 520 : 260;
    const spot = (x, z, s, key) => { const a = rand() * 6.28, c = Math.cos(a) * s, d = Math.sin(a) * s, q = [[-c + d, -d - c], [c + d, d - c], [c - d, d + c], [-c - d, -d + c]].map(([p, o]) => V(x + p, groundAt(x + p, z + o) + 0.05, z + o)); sc.quad(key, q, [[0, 0], [1, 0], [1, 1], [0, 1]], Y); };
    for (let i = 0; i < n; i++) {
      const a = rand() * 6.283, d = 26 + Math.sqrt(rand()) * (D.range - 30), x = Math.cos(a) * d, z = Math.sin(a) * d;
      const big = rand() < 0.07, rr = big ? 2.2 + rand() * 1.6 : 0.5 + rand() * 1.0, h = 0.45 + rand() * 0.6;
      if (x < riverX(z) + 90 || Math.abs(z - streamZ(x)) < 6 + rr) continue;
      if (Math.max(Math.abs(x), Math.abs(z)) < S + 4 && Math.max(Math.abs(x), Math.abs(z)) > S - 4) continue;
      if ((x < -8 && Math.abs(z) < 9) || (z < -44 && z > -125 && x > -36 && x < 104)) continue;                       // the way to the river; the cabins
      const y = groundAt(x, z), sides = fine ? 12 : 8;
      g.addBuffer('stumpBark', new THREE.CylinderGeometry(rr, rr * 1.25, h + 0.6, sides, 1, true), new THREE.Matrix4().makeTranslation(x, y + h / 2 - 0.3, z), 3);
      g.addBuffer('stumpTop', new THREE.CircleGeometry(rr, sides).rotateX(-Math.PI / 2), new THREE.Matrix4().makeTranslation(x, y + h, z));
      if (i % 3 === 0 || big) spot(x + rand() * 2, z + rand() * 2, 3 + rr * 2 + rand() * 7, 'scorch');
    }
    for (let x = -14; x > -262; x -= 7) spot(x + rand() * 2, 4 * Math.sin(x / 40) * smooth(14, 80, -x) * -1 + (rand() - 0.5) * 2, 5.5 + rand() * 2, 'trod');                // trodden ground from the door to the river
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; spot(Math.cos(a) * 15, Math.sin(a) * 15, 6 + rand() * 3, 'trod'); }
  }

  // ---------------- water
  {
    const w = G('ground: river');
    for (let z = -2100; z < 2100; z += 60) { const q = [[-1, z], [1, z], [1, z + 60], [-1, z + 60]].map(([s, zz]) => V(riverX(zz) + s * 74, WATER, zz)); w.quad('water', q, q.map((p) => [p.x, p.z]), Y); }
    const c = G('ground: stream');
    for (let x = 620; x > -322; x -= 5) { const q = [[x, -1], [x - 5, -1], [x - 5, 1], [x, 1]].map(([xx, s]) => { const z = streamZ(xx); return V(xx, groundAt(xx, z) + 0.45, z + s * (1.15 + 0.35 * Math.sin(xx / 9) + 0.2 * Math.sin(xx / 4))); }); c.quad('stream', q, q.map((p) => [p.x, p.z]), Y); }
  }

  // ================================================================ put together
  const parts = meshes(geos, M, root);
  for (const n of ['cabins', 'roof pegs', 'ladder', 'bar', 'bar keepers', 'step', 'stumps', 'ground: burnt', 'ground: river', 'ground: stream']) if (parts[n]) parts[n].userData.noPrint = true;
  for (const n of ['ground: burnt', 'ground: river', 'ground: stream']) parts[n].castShadow = false;
  const land = landNet(M); root.add(land);
  {                                                                                   // the woods: on the bottom beyond rifle range, on the hills, on the bluff
    const spots = [], rnd = seeded(41), n = fine ? 1500 : 620;
    for (let i = 0; i < n * 3 && spots.length < n; i++) {
      const a = rnd() * 6.283, d = D.range + 14 + Math.pow(rnd(), 0.8) * 1150, x = Math.cos(a) * d, z = Math.sin(a) * d, q = x - riverX(z);
      if (Math.abs(q) < 84 || (q > 0 && Math.abs(z - streamZ(x)) < 8 && x < 560)) continue;
      if (Math.abs(q) < 190 && Math.abs(z - 30) < 46 + Math.max(0, -q) * 0.14) continue;                                 // the landing, and the view from across the river
      spots.push([x, z, 0.85 + rnd() * 0.75]);
    }
    root.add(woods(spots, { ground: groundAt, seed: 7, sink: 6 }));
  }

  // ---------------- the door: six inches of split oak on wooden hinges, opening inward (CON)
  const WF = wallFrame(-A, -A, -A, A), dr = D.door;
  const draw = (g, W, Hh) => {
    const n = 4;
    for (let i = 0; i < n; i++) g.box('oak', [i * W / n + 0.01, 0, -0.06], [(i + 1) * W / n - 0.01, Hh - rand() * 0.02, 0.25], { uvOff: [rand() * 6, rand()] });    // upright timbers
    for (const y of [0.35, 1.5, 2.6, 3.7, 4.8]) g.box('oakDark', [0.02, y, -0.25], [W - 0.02, Math.min(Hh - 0.05, y + 1.08), -0.06], { uvOff: [rand() * 6, rand()] });      // and crosswise ones, pinned to them (GUESS)
    for (const y of [1.0, 5.0]) { g.box('oakDark', [-0.16, y, -0.42], [W * 0.82, y + 0.42, -0.25]); g.addBuffer('oakDark', new THREE.CylinderGeometry(0.2, 0.2, 0.62, 10), new THREE.Matrix4().makeTranslation(-0.06, y + 0.2, -0.36)); }      // the wooden hinges
    for (const x of [0.35, 1.25, 2.2, 3.1]) for (const y of [0.9, 3.1, 5.3]) g.addBuffer('peg', new THREE.CylinderGeometry(0.055, 0.055, 0.05, 6).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(x, y, 0.26));
  };
  // u runs so that the wall is followed with the building on its left; the hinge is at the north jamb
  const flip = WF.N.x < 0 ? WF : wallFrame(-A, A, -A, -A), zN = -dr.half + 0.26, uN = flip.at(-A, zN);
  const leaf = singleLeaf(root, M, flip, uN, 0.04, { W: 2 * dr.half - 0.52, H: dr.top - 0.3, s: flip.T.z > 0 ? 1 : -1, w: t - 0.32, id: 'door', draw, angle: 1.45,
    route: { out: [-A - 8, groundAt(-A - 8, 0), 0], mid: [-A, 0, 0], in: [-A + 4.4, 0, 0.4] },
    hit: (p) => Math.abs(p.x + A) < 1.4 && Math.abs(p.z) < dr.half && p.y > -0.3 && p.y < dr.top });

  // ---------------- light inside: what comes in by the door, the loopholes and the chinks of the roof
  const lamp = (x, y, z, i) => { const l = new THREE.PointLight(0xf4ead8, i, 0, 2); l.position.set(x, y, z); l.visible = false; root.add(l); return l; };
  const day = [lamp(-5.5, 5.4, 1.4, 24), lamp(4.5, 5.6, -4.5, 15), lamp(-5, F2 + 5.2, -4.5, 24), lamp(5, F2 + 5.2, 5, 24)];
  let cutOn = false, inside = false;
  const apply = () => {
    const two = st.period === 'stockade';
    const only = { stockade: two, gate: two, cabins: two, turrets: two && st.corners === 'drawn' };
    for (const [n, m] of Object.entries(parts)) m.visible = (only[n] ?? true) && !(cutOn && CONFIG.cut.includes(n));
    for (const l of day) l.visible = inside;
    leaf.route.pre = two ? [[-S - 12, groundAt(-S - 12, 0), 0], [-S + 8, groundAt(-S + 8, 0), 0]] : [];
  };
  const setFinish = (n, v) => {
    st[n] = v; let also;
    if (n === 'corners' && v === 'drawn' && st.period !== 'stockade') { st.period = 'stockade'; also = { period: 'stockade' }; }          // the turrets stand on the stockade
    apply(); return also;
  };

  const h = D.hatch, w = walker({ eye: CONFIG.eye, m: 0.6,
    rooms: [{ id: 'lower', r: [-A + t, A - t, -A + t, A - t], y: 0 }, { id: 'upper', r: [-B + t, B - t, -B + t, B - t], y: F2 }], links: [],
    stairs: [{ a: 'lower', b: 'upper', at: () => null, r: [h[0], h[1], h[2], 2], path: [[7.3, 0, 3.2], [7.3, 2.6, 1.4], [7.3, F2 - 1.2, -1.7], [7.3, F2 + 0.6, -2.6], [4.6, F2, -2.6]] }],
    blocks: [[h[0], h[1], h[2], h[3], F2], [6.3, 8.3, -1.6, 1.7, 0]] });
  // with the stockade up, the outside views stand farther off or inside it
  const WITH = { outside: { mode: 'out', pos: [-112, 36, 78], target: [-4, 4, -2] }, river: { mode: 'out', pos: [-462, 17, 34], target: [-120, -24, 8], fov: 27 }, stream: { mode: 'out', pos: [66, 24, 124], target: [0, 2, 14] },
    plan: { mode: 'out', pos: [0, 170, 0.5], target: [0, 0, 0], cut: true } };
  const viewFor = (name) => (st.period === 'stockade' ? WITH[name] || null : null);
  apply();
  drape(parts['ground: stream'], land, { lift: 0.35, step: 4 });
  return { root, parts, materials: M, setFinish, onCut: (on) => { cutOn = on; apply(); }, onMode: (m) => { inside = m === 'in'; apply(); }, doors: [leaf], canStand: w.canStand, via: w.via, viewFor,
    floors: [parts.floor, parts['upper floor']], state: st, noGroundPlane: true, groundAt };
}
