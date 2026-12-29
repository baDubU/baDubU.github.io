// Collin McKinney's house near Van Alstyne, Texas (built 1845-1854, the accounts differ; moved to McKinney 1936; burned 1980): the 3D model, in code.
//
// Units are FEET. x to the right as you face the front (west, as the house stood in Finch Park), y up from the porch floor, z out of the front (north there); the
// origin is the middle of the front. FIT: worked out from six photographs together, a surveyor's rod in two of them the ruler
// (planning/3d-models/mckinney-house/measure_photos.py). PHOTO: seen on them. REC: told by people who knew the house. GUESS: no source. See MODEL-SPEC.md there.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, frameP, PLAN, std, meshes, clamp, seeded, flameCards, flameMaterial } from '../kit.js';
import { wallFrame, window2, singleLeaf, panelLeaf, flight, balustrade, landWithHoles, walker, turned } from '../storeys.js';
import { addFurnitureTextures, furnitureMaterials, place, table, chair, bed, misc } from '../furniture.js';

export const D = {
  hx: 11.5, d: 38.9, t: 0.46,                                               // FIT: 23 ft from gable to gable, 39 from front to back; t GUESS
  zp: 9.04, jx: 3.12, yl: 5.88, yb: -1.28,                                  // FIT: the porch let into the house, 9 ft deep; its opening 5.9 ft high; the foot of the boards
  roof: [[0.53, 6.71], [-12.23, 13.46], [-17.9, 17.22], [-25.77, 12.48], [-39.53, 6.21]], over: 0.17, th: 0.28,   // FIT [z, y], front to back: steep in the middle, easier over the porch and the lean-to
  post: { half: 0.33, xs: [-11.17, -4.31] },                                // FIT
  win: { e1: [-31.25, 1.24, 1.5, 5.53, 0.5], e2: [-17.55, 1.19, 1.82, 5.81, 0.5], w3: [-13.81, 1.2, 1.43, 5.57, 0.51], w4: [-5.4, 1.2, 1.9, 5.0, 0.5], attic: [-17.66, 1.32, 10.72, 14.27, 0.5], f5: [6.76, 1.31, 2.75, 5.0, 0.55] },   // FIT [middle, half, sill, head, where the sashes meet]; w4's sill GUESS (behind a bush)
  back: { x: 1.63, half: 1.3, v0: -0.62, v1: 5.15 }, west: { z: -22.6, half: 1.1, v0: -0.05, v1: 5.2 },   // FIT; the west door's width from its one clear edge
  front: { x: 1.35, half: 1.35, v1: 5.7 },                                  // PHOTO: a knob 3.3 ft up and one edge can just be made out in the dark of the porch; the rest GUESS
  ch: { z: -18.2, lo: 2.87, up: 1.69, pl: 2.05, pu: 1.64, s0: 3.74, s1: 7.23, top: 17.76 },               // FIT: the chimney as it stood in the park, 1978
  ch36: { s0: 3.87, s1: 4.67, top: 18.14 },                                  // FIT to the county booklet of 1936: the first one built after the move, with short shoulders
  part: 26.8, c1: 8.0, f2: 8.35, lean: -0.62,                               // GUESS, from the ridge, the chimney and the porch's back wall all being centred on one room; the lean-to's floor from the back door's sill
  stair: { x: -8.45, w: 2.55, z0: -24.4, n: 11, run: 0.62 }, inner: 1.5,    // GUESS (REC that there was a stairway to the loft)
};
const HX = D.hx, { t } = D, S2 = [-1, 1], smooth = (v) => { const k = clamp(v, 0, 1); return k * k * (3 - 2 * k); };
const roofTop = (z) => { const q = D.roof; for (let i = 0; i < q.length - 1; i++) if (z >= q[i + 1][0] || i === q.length - 2) return q[i][1] + (q[i + 1][1] - q[i][1]) * (z - q[i][0]) / (q[i + 1][0] - q[i][0]); return 0; };
const under = (z) => roofTop(z) - D.th;
export const groundAt = (x, z) => -1.65 - 0.42 * smooth(-z / 32) - 0.6 * smooth((-x) / 14) * smooth((-z - 6) / 18) - 0.006 * clamp(Math.hypot(x, z + 19) - 70, 0, 400);   // FIT close to the walls; GUESS beyond

export const CONFIG = {
  title: 'Collin McKinney’s House',
  file: 'collin-mckinney-house',
  stl: { scale: 75, header: 'Collin McKinney house, Texas, 1:75, millimetres' },
  eye: 4.95, ground: -1.8, center: [0, 0, -19],
  fov: { out: 42, in: 70 }, exposure: { out: 1.0, in: 1.15 },
  fog: [420, 1500],
  sun: { pos: [82, 62, 44], target: [0, 4, -19], box: 62, far: 300, mapSize: 2048, intensity: 2.7 },          // a late afternoon in June: the front looked north
  orbit: { min: 14, max: 240, polar: 1.53, low: 2.5, box: [[-45, -2, -70], [45, 30, 45]], safe: 38, safeY: 10 },
  inLights: [],
  horizon: { hills: 0.3 },
  trees: { n: 0, rMin: 120, rMax: 300, seed: 41, at: [[150, 60, 'broad', 0.8], [-160, 40, 'broad', 0.86], [-140, -120, 'broad', 0.8], [120, -150, 'broad', 0.9], [190, -60, 'broad', 0.8], [-60, -190, 'broad', 0.85], [40, -210, 'broad', 0.75], [-120, 150, 'broad', 0.8], [60, 190, 'broad', 0.85], [-220, -40, 'broad', 0.9], [210, 130, 'broad', 0.8], [-30, 240, 'broad', 0.8], [-30, -46, 'broad', 0.55], [-47, -8, 'broad', 0.5], [36, -52, 'broad', 0.62], [58, -30, 'broad', 0.6], [-62, 34, 'broad', 0.66], [64, 30, 'broad', 0.58], [10, -78, 'broad', 0.7], [-20, -84, 'broad', 0.62]] },   // PHOTO: trees all round it in the park, roughly; on the farm GUESS
  layers: { inner: 1, siding: 1 },
  cut: ['r_roof', 'r_rafters', 'u_floor', 'u_joists', 'f_loft', 'n_ceiling'],
  views: {
    outside: { mode: 'out', pos: [31, 6.5, 37], target: [0.5, 5.6, -13] },
    front: { mode: 'out', pos: [0, 5, 45], target: [0, 6.8, -4] },
    porch: { mode: 'out', pos: [-22, 4.4, 14], target: [-4, 3.6, -5] },
    chimney: { mode: 'out', pos: [40, 5.5, -2], target: [9, 8, -19] },
    back: { mode: 'out', pos: [30, 4.6, -70], target: [2, 5.8, -30] },
    east: { mode: 'out', pos: [-55, 5, -24], target: [0, 7, -19] },
    photo: { mode: 'out', pos: [-41, 5.2, 36.6], target: [-15.9, 7.9, -0.7], fov: 43 },                      // FIT: where the State's photographer stood
    photo2: { mode: 'out', pos: [30.1, 6.6, 22.7], target: [1.3, 8.9, -11.8], fov: 43 },
    road: { mode: 'out', pos: [24, 5, -92], target: [4, 7.5, -28] },
    inside: { mode: 'in', pos: [1.5, 0, -12.9], yaw: -60, pitch: -5 },
    hearth: { mode: 'in', pos: [3.4, 0, -18.2], yaw: -90, pitch: -8 },
    stair: { mode: 'in', pos: [-2.0, 0, -23.4], yaw: 97, pitch: 6 },
    lean: { mode: 'in', pos: [9.4, -0.62, -31.4], yaw: 97, pitch: -5 },
    loft: { mode: 'in', pos: [8.2, 8.35, -18.1], yaw: 90, pitch: -7 },
    plan: { mode: 'out', pos: [0, 62, -17], target: [0, 0, -19.4], cut: true },
  },
  reveal: { furniture: 'inside', frame: 'out', time: (v) => (v === 'park' ? 'out' : null) },
  hint: { out: 'Drag to turn · Scroll or pinch to zoom · Right-drag to move', in: 'Drag to look round. Click the floor to walk.' },
};

function sign(ctx, W, H) {                                                  // PHOTO: the board on the front in the 1970s
  ctx.fillStyle = '#efede4'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = '#26241f'; ctx.lineWidth = 12; ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.fillStyle = '#1d1c19'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const line = (s, y, px, w) => { ctx.font = `700 ${px}px "Arial Narrow", Arial, sans-serif`; ctx.save(); ctx.translate(W / 2, y); ctx.scale(Math.min(1.4, w / ctx.measureText(s).width), 1); ctx.fillText(s, 0, 0); ctx.restore(); };
  line('COLLIN McKINNEY', H * 0.31, 104, W * 0.9); line('1836 HOME 1936', H * 0.71, 104, W * 0.9);
}

const paint = ({ rng, grain, blotches }) => (ctx, W, H, seed) => {                                           // white paint on boards, a little worn, with the grain showing (PHOTO: the back porch, 1978)
  const r = rng(seed); ctx.fillStyle = '#f1eee4'; ctx.fillRect(0, 0, W, H);
  blotches(ctx, W, H, r, 26, 12, 46, 'rgba(120,112,94,A)', 0.03, 0.1); grain(ctx, W, H, r, 70, 'rgba(92,82,64,A)', 0.08, 0.3, 2);
};

function makeMaterials(T) {
  addFurnitureTextures(T);
  T.add('mckSign', [1024, 256, sign, [1, 1], 3]); T.add('mckPaint', [256, 256, paint(T.helpers), [2, 1.2], 5]);
  return {
    ...furnitureMaterials(T),
    siding: std({ map: T.clapGrey, color: 0xd6cfc2, roughness: 0.95 }),
    boardIn: std({ map: T.boardsGrey, color: 0xd9c7a9, roughness: 0.95 }), inner: std({ map: T.boardsGrey, color: 0xd9c7a9, roughness: 0.95 }),
    porchWall: std({ map: T.boardsGrey, color: 0xa9977c, roughness: 0.95 }),
    trim: std({ map: T.fuGrain, color: 0xbfb29c, roughness: 0.9 }), white: std({ map: T.mckPaint, color: 0xf6ecd6, roughness: 0.8 }), whiteWorn: std({ map: T.mckPaint, color: 0xdbd0b8, roughness: 0.9 }),
    deck: std({ map: T.boardsGrey, color: 0xb7a88f, roughness: 0.95 }),
    floor: std({ map: T.boards, color: 0xd9b88c, roughness: 0.85 }),                       // REC: wide planks from the farm's hardwoods
    sheath: std({ map: T.boards, color: 0xb59f83, roughness: 0.95 }),
    timber: std({ map: T.timber, color: 0xc9ae88, roughness: 0.95 }),
    walnut: std({ map: T.fuGrain, color: 0x5d3d28, roughness: 0.5 }), batten: std({ map: T.fuGrain, color: 0x8d7d66, roughness: 0.95 }),
    knob: std({ color: 0x6b5a34, roughness: 0.35, metalness: 0.6 }), iron: std({ color: 0x2b2926, roughness: 0.55, metalness: 0.5 }),
    roofTop: std({ map: T.shingles, color: 0xa89e92, roughness: 0.97 }),
    brick: std({ map: T.brickRedRun, color: 0xb99a88, roughness: 0.95 }), soot: std({ color: 0x201b18, roughness: 1 }), stone: std({ map: T.stone, color: 0xb9b0a0, roughness: 0.95 }),
    dark: std({ color: 0x20262a, roughness: 0.4 }), under: std({ color: 0x25211c, roughness: 1 }),
    glass: std({ color: 0xbdd0d6, transparent: true, opacity: 0.24, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    log: std({ map: T.timber, color: 0xb3aca2, roughness: 1 }), sign: std({ map: T.mckSign, roughness: 0.7 }), bronze: std({ color: 0x6d5a35, roughness: 0.45, metalness: 0.6 }), plaque: std({ color: 0x8f8876, roughness: 0.8 }), hide: std({ color: 0x9c7a56, roughness: 0.95 }), hide2: std({ color: 0x6f5238, roughness: 0.95 }), leather: std({ color: 0x3f2c1e, roughness: 0.7 }),
    ash: std({ color: 0x3a3632, roughness: 1 }), ember: std({ color: 0x3a1a0c, emissive: 0xff4a10, emissiveIntensity: 1.6, roughness: 1 }), flame: flameMaterial(T),
    bush: std({ map: T.grass, color: 0x8d9a72, roughness: 1 }),
    dirt: std({ map: T.earth, color: 0xe9dcc4, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -12 }), gravel: std({ map: T.earth, color: 0xf2ecdf, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -12 }),
    grass: std({ map: T.grass, color: 0xf0ecc6, roughness: 1 }),
  };
}

// Lapped boards on a wall frame P, each leaning out at its foot, over the outline poly less the rectangles in holes [u0, u1, v0, v1] (PHOTO; FIT: about 4 1/2 in. to the weather).
function clapboards(g, key, P, poly, holes, rand, e = 0.375) {
  const v0 = Math.min(...poly.map((p) => p[1])), v1 = Math.max(...poly.map((p) => p[1])), n = Math.ceil((v1 - v0) / e);
  const cross = (v) => { const xs = []; for (let i = 0; i < poly.length; i++) { const [a, b] = poly[i], [c, d] = poly[(i + 1) % poly.length]; if ((b <= v) !== (d <= v)) xs.push(a + (c - a) * (v - b) / (d - b)); } return xs.sort((p, q) => p - q); };
  for (let k = 0; k < n; k++) {
    const a = v0 + k * e, b = Math.min(v1, a + e + 0.03), lo = cross(a + 0.004), hi = cross(b - 0.004), mid = cross((a + b) / 2);
    const L = lo.length === hi.length ? lo : mid, H = lo.length === hi.length ? hi : mid;
    for (let i = 0; i + 1 < L.length; i += 2) {
      let runs = [[L[i], L[i + 1], H[i], H[i + 1]]];
      for (const h of holes) if (h[2] < b - 0.05 && h[3] > a + 0.05) runs = runs.flatMap(([p, q, r, s]) => (h[0] >= q || h[1] <= p ? [[p, q, r, s]] : [...(h[0] - p > 0.08 ? [[p, h[0], r, h[0]]] : []), ...(q - h[1] > 0.08 ? [[h[1], q, h[1], s]] : [])]));
      for (const [p, q, r, s] of runs) {
        let u = p, first = true;
        while (u < q - 0.05) {
          let w = u + 7 + rand() * 9; if (q - w < 2.5) w = q; w = Math.min(w, q); const last = w === q, c = Math.floor(rand() * 5) * 0.4, o = rand() * 40, j = (rand() - 0.5) * 0.02, out = 0.075 + rand() * 0.02;
          const A = first ? p : u + 0.012, B = last ? q : w, C = first ? r : A, E = last ? s : B;
          const n3 = P(0, e, 0).sub(P(0, 0, 0)).cross(P(1, 0, 0).sub(P(0, 0, 0))).normalize(), N = P(0, 0, -1).sub(P(0, 0, 0)); if (n3.dot(N) < 0) n3.negate();
          g.quad(key, [P(A, a + j, -out), P(B, a + j, -out), P(E, b + j, -0.028), P(C, b + j, -0.028)], [[A + o, c + 0.03], [B + o, c + 0.03], [E + o, c + 0.39], [C + o, c + 0.39]], N);
          g.quad(key, [P(A, a + j, 0), P(B, a + j, 0), P(B, a + j, -out), P(A, a + j, -out)], [[A + o, c + 0.03], [B + o, c + 0.03], [B + o, c + 0.06], [A + o, c + 0.06]], V(0, -1, 0));
          u = w; first = false;
        }
      }
    }
  }
}

export function build(T) {
  const M = makeMaterials(T), root = new THREE.Group(); root.name = 'McKinney house';
  // parts: w_ walls, r_ roof, n_ inside, u_ the loft, f_ furniture, k_ the frame, y_ round about; after an @, the time they belong to
  const geos = {}, G = (n) => geos[n] || (geos[n] = new Geo()), S = (p) => (n) => G(p + n), doors = [], rand = seeded(1766);
  const st = { time: 'farm', frame: 'off', furniture: 'on' };
  const bx = (g, P, a, b, c, d, w0, w1, k = 'trim') => slab(g, { front: k }, P, rect(Math.min(a, b), Math.max(a, b), c, d), { w0, w1, ...(d - c > Math.abs(b - a) ? { uv: (q) => [q[1], q[0]] } : {}) });     // the grain runs the long way of the board
  const box = (g, k, x0, x1, y0, y1, z0, z1, o) => g.box(k, [Math.min(x0, x1), y0, Math.min(z0, z1)], [Math.max(x0, x1), y1, Math.max(z0, z1)], o);
  const flat = { uv: (q) => [q[1], q[0]] };                                 // boards laid level

  // ================ the outer walls, seen from outside with u to the right
  const F = { e: wallFrame(-HX, -D.d, -HX, 0), w: wallFrame(HX, 0, HX, -D.d), f: wallFrame(D.jx, 0, HX, 0), b: wallFrame(HX, -D.d, -HX, -D.d), p: wallFrame(-HX, -D.zp, D.jx, -D.zp), j: wallFrame(D.jx, -D.zp, D.jx, 0) };
  const ue = (z) => z + D.d, uw = (z) => -z, prof = D.roof.slice(1, -1).map((p) => p[0]);       // where the roof changes its slope
  const W = D.win, wall = (name, f, poly, wins, drs, { closed = [], skip = [] } = {}) => {
    const g = G('w_walls'), hs = [...wins, ...drs].map(([u, h, a, b]) => rect(u - h, u + h, a, b)), cs = 0.34;
    slab(g, { front: 'siding', side: 'siding', hole: 'trim' }, f.P, poly, { holes: [...hs, ...skip], w0: 0, w1: t, back: false }); g.face('inner', poly, [...hs, ...skip], (q) => f.P(q[0], q[1], t), f.P(0, 0, t).sub(f.P(0, 0, 0)), flat.uv);     // the face inside, its boards level; the edges of the openings are drawn once, or the print does not close
    clapboards(G('w_boards'), 'siding', f.P, poly, [...wins, ...drs].map(([u, h, a, b]) => [u - h - cs, u + h + cs, a - (a > 0.5 ? 0.2 : 0), b + cs]), rand);
    wins.forEach(([u, h, a, b, meet], i) => {
      window2(S('w_'), f.P, u, t, { half: h, v0: a, v1: b, cols: 3, rows: name === 'f' ? 1 : 2, meet, casing: cs, cap: 0, sill: 0.18, depth: 0.16, proud: 0.1, inside: !closed.includes(i) });
      if (closed.includes(i)) bx(G('w_dark'), f.P, u - h, u + h, a, b, t - 0.04, t - 0.01, 'dark');
    });
    for (const [u, h, a, b] of drs) { for (const s of S2) { bx(G('w_trim'), f.P, u + s * h, u + s * (h + cs), a - 0.1, b + cs, -0.1, 0); bx(G('w_trim'), f.P, u + s * h, u + s * (h - 0.09), a, b, 0, t + 0.02); bx(G('w_trim'), f.P, u + s * h, u + s * (h + 0.34), a, b + 0.34, t, t + 0.06); } bx(G('w_trim'), f.P, u - h, u + h, b, b + cs, -0.1, 0); bx(G('w_trim'), f.P, u - h, u + h, b - 0.09, b, 0, t + 0.02); bx(G('w_trim'), f.P, u - h, u + h, b, b + 0.34, t, t + 0.06); bx(G('w_trim'), f.P, u - h, u + h, a - 0.12, a + 0.02, -0.14, t, 'deck'); }
  };
  const R0 = under(0), RB = under(-D.d), E0 = ue(-D.zp), fire = { half: 1.95, top: 3.3 };
  wall('e', F.e, [[0, D.yb], [E0, D.yb], [E0, D.yl], [D.d, D.yl], [D.d, R0], ...prof.map((z) => [ue(z), under(z)]), [0, RB]], [W.e1, W.e2, W.attic].map(([z, ...q]) => [ue(z), ...q]), []);
  wall('w', F.w, [[0, D.yb], [D.d, D.yb], [D.d, RB], ...[...prof].reverse().map((z) => [uw(z), under(z)]), [0, R0]], [W.w3, W.w4].map(([z, ...q]) => [uw(z), ...q]), [[uw(D.west.z), D.west.half, D.west.v0, D.west.v1]], { closed: [1], skip: [rect(uw(D.ch.z) - fire.half, uw(D.ch.z) + fire.half, 0, fire.top)] });
  wall('f', F.f, rect(0, F.f.L, D.yb, R0), [[W.f5[0] - D.jx, ...W.f5.slice(1)]], [], { closed: [0] });
  wall('b', F.b, rect(0, F.b.L, D.yb, RB), [], [[HX - D.back.x, D.back.half, D.back.v0, D.back.v1]]);
  // the porch's two walls, of smooth boards laid level (PHOTO), and the room beside it
  {
    const g = G('w_walls'), U = D.front.x + HX, q = D.front;
    slab(g, { front: 'porchWall', back: 'inner', side: 'inner', hole: 'walnut' }, F.p.P, [[0.01, D.yb], [U - q.half, D.yb], [U - q.half, D.yb + 0.001], [F.p.L + HX - D.jx - t, D.yb + 0.001], [F.p.L + HX - D.jx - t, under(-D.zp) - 0.02], [0.01, under(-D.zp) - 0.02]], { holes: [rect(U - q.half, U + q.half, 0, q.v1)], w0: 0, w1: t, ...flat });
    slab(g, { front: 'porchWall', back: 'inner', side: 'inner' }, F.j.P, rect(0, D.zp, D.yb, D.yl + 0.5), { w0: 0, w1: t, ...flat });
    const tr = G('w_trim'); for (const s of S2) { bx(tr, F.p.P, U + s * q.half, U + s * (q.half + 0.36), 0, q.v1 + 0.2, -0.07, 0); bx(tr, F.p.P, U + s * q.half, U + s * (q.half - 0.09), 0, q.v1, 0, t + 0.02); bx(tr, F.p.P, U + s * q.half, U + s * (q.half + 0.36), 0, q.v1 + 0.36, t, t + 0.06); } bx(tr, F.p.P, U - q.half, U + q.half, q.v1 - 0.09, q.v1 + 0.2, -0.07, t + 0.02); bx(tr, F.p.P, U - q.half, U + q.half, q.v1, q.v1 + 0.36, t, t + 0.06); bx(tr, F.p.P, U - q.half, U + q.half, -0.02, 0.05, -0.1, t, 'deck');
    // floor, front beam, ceiling, posts with blocks at head and foot (PHOTO, FIT)
    const p = G('w_porch'), y0 = -0.17; box(p, 'deck', -HX - 0.1, D.jx, y0, 0, -D.zp, 0.08); box(p, 'trim', -HX, D.jx, -0.95, y0, -0.2, 0); box(p, 'trim', -HX, -HX + 0.2, -0.95, y0, -D.zp, -0.2);
    box(p, 'trim', -HX, D.jx + 0.1, D.yl, R0 - 0.02, -0.34, 0.0); box(p, 'sheath', -HX + t, D.jx, D.yl + 0.28, D.yl + 0.36, -D.zp, -0.3); box(p, 'trim', -HX, -HX + t, D.yl - 0.02, D.yl + 0.3, -D.zp, -0.3);
    for (const x of D.post.xs) { const h = D.post.half, z = -h; box(p, 'trim', x - h + 0.07, x + h - 0.07, 0, D.yl, z - h + 0.07, z + h - 0.07); for (const [a, b, o] of [[0, 0.62, 0], [D.yl - 0.62, D.yl - 0.42, -0.02], [D.yl - 0.3, D.yl, 0.02]]) box(p, 'trim', x - h - o, x + h + o, a, b, z - h - o, z + h + o); }
    box(p, 'trim', D.jx - 0.04, D.jx + 0.33, D.yb, D.yl, -0.05, 0.1); box(p, 'trim', -HX - 0.1, -HX + 0.05, D.yb, D.yl, -D.zp - 0.33, -D.zp + 0.02);
  }
  {                                                                          // corner boards, the board under the front eave; dark under the floor; posts to stand on (PHOTO)
    const g = G('w_trim'), h = 0.4; for (const [x, z, y0, y1] of [[HX, 0, D.yb, R0], [HX, -D.d, D.yb, RB], [-HX, -D.d, D.yb, RB]]) { const sx = Math.sign(x), sz = z === 0 ? 1 : -1; box(g, 'trim', x + sx * 0.11, x - sx * h, y0, y1 - 0.02, z, z + sz * 0.11); box(g, 'trim', x, x + sx * 0.11, y0, y1 - 0.02, z + sz * 0.0, z - sz * h); }
    box(g, 'trim', D.jx, HX, R0 - 0.85, R0 - 0.02, 0, 0.13);
    const u = G('w_under'), zs = [-0.7, -8.6, -17.6, -22.5, -26.9, -38.2]; box(u, 'under', -HX + 1.6, HX - 1.6, -3.4, D.yb + 0.3, -D.d + 1.4, -1.4); box(u, 'under', -HX + 0.3, HX - 0.3, D.yb + 0.02, -0.7, -D.d + 0.3, -0.3);
    for (const s of S2) for (const z of zs) { const x = s * (HX - 0.55), y = groundAt(x, z); if (s > 0 && Math.abs(z - D.ch.z) < 3.4) continue; u.addBuffer('log', new THREE.CylinderGeometry(0.42, 0.46, D.yb + 0.06 - y + 0.5, 12), new THREE.Matrix4().makeTranslation(x, (D.yb + 0.06 + y - 0.5) / 2, z)); }
    for (const x of [-5.6, 0.2, 5.8]) for (const z of [-0.8, -38.1]) { const y = groundAt(x, z); u.addBuffer('log', new THREE.CylinderGeometry(0.42, 0.46, D.yb + 0.06 - y + 0.5, 12), new THREE.Matrix4().makeTranslation(x, (D.yb + 0.06 + y - 0.5) / 2, z)); }
  }

  // ================ the roof: one solid along the house, shingled, with ridge boards (PHOTO)
  {
    const g = G('r_roof'), q = D.roof, X = HX + D.over, lo = q.map(([z, y]) => [z, y - D.th]);
    for (let i = 0; i < q.length - 1; i++) { const [za, ya] = q[i], [zb, yb] = q[i + 1], L = Math.hypot(zb - za, yb - ya), up = yb > ya, s0 = i * 7.3, N = V(0, za - zb, 0).set(0, za - zb, yb - ya).normalize(), uv = up ? [[-X, s0], [X, s0], [X, s0 + L], [-X, s0 + L]] : [[X, s0 + L], [-X, s0 + L], [-X, s0], [X, s0]]; g.quad('roofTop', [V(-X, ya, za), V(X, ya, za), V(X, yb, zb), V(-X, yb, zb)], uv, N); g.quad('sheath', [V(-X, ya - D.th, za), V(X, ya - D.th, za), V(X, yb - D.th, zb), V(-X, yb - D.th, zb)], uv.map(([a, b]) => [b, a]), N.clone().negate()); }
    const P = frameP(V(-X, 0, 0), V(0, 0, 1), Y, V(1, 0, 0)), out = [...q, ...lo.reverse()]; slab(g, { front: 'trim' }, P, out, { w0: 0, w1: 2 * X, sides: false });
    for (const i of [0, q.length - 1]) { const [z, y] = q[i]; g.quad('trim', [V(-X, y - D.th, z), V(X, y - D.th, z), V(X, y, z), V(-X, y, z)], [[-X, 0], [X, 0], [X, 0.3], [-X, 0.3]], V(0, 0, i ? -1 : 1)); }
    for (const [i, s] of [[1, 1], [3, -1]]) { const [zr, yr] = q[2], [zo, yo] = q[i], k = 0.5 / Math.hypot(zo - zr, yo - yr), n = V(0, Math.abs(zo - zr), s * (yr - yo)).normalize(), a = V(0, yr, zr).addScaledVector(n, 0.05), b = V(0, yr + (yo - yr) * k, zr + (zo - zr) * k).addScaledVector(n, 0.05); g.beam('trim', V(-X - 0.05, (a.y + b.y) / 2, (a.z + b.z) / 2), V(X + 0.05, (a.y + b.y) / 2, (a.z + b.z) / 2), 0.09, 0.5, { up: b.clone().sub(a).normalize() }); }
    const rf = G('r_rafters'); for (let i = 0; i <= 11; i++) { const x = -HX + 0.6 + i * (2 * HX - 1.2) / 11; for (const [a, b] of [[1, 2], [2, 3]]) { const A = V(x, q[a][1] - D.th - 0.17, q[a][0]), B = V(x, q[b][1] - D.th - 0.17, q[b][0]); if (a === 1) { const z = -D.zp - t; A.set(x, under(z) - 0.17, z); rf.beam('timber', A, V(x, q[1][1] - D.th - 0.17, q[1][0]), 0.24, 0.32); A.set(x, q[1][1] - D.th - 0.17, q[1][0]); } rf.beam('timber', A, B, 0.24, 0.32); } }
  }

  // ================ the chimney (FIT, PHOTO), and the hearth behind it (REC a carved mantel; the rest GUESS)
  {
    const c = D.ch, x0 = HX - 0.02;
    for (const [g, c] of [[G('w_chimney@park'), D.ch], [G('w_chimney@farm'), { ...D.ch, ...D.ch36 }]]) {
    const tier = (y, h, p, o = 0) => ({ y, z0: c.z - h - o, z1: c.z + h + o, x1: HX + p + o });
    const lv = [tier(-3.2, c.lo, c.pl), tier(c.s0, c.lo, c.pl), tier(c.s1, c.up, c.pu), tier(c.top - 0.75, c.up, c.pu)], run = (a, b) => {
      const uv = (w0, w1) => [[w0, a.y], [w1, a.y], [w1, b.y], [w0, b.y]], dy = b.y - a.y;
      g.quad('brick', [V(a.x1, a.y, a.z0), V(a.x1, a.y, a.z1), V(b.x1, b.y, b.z1), V(b.x1, b.y, b.z0)], [[a.z0, a.y], [a.z1, a.y], [b.z1, b.y], [b.z0, b.y]], V(dy, a.x1 - b.x1, 0).normalize());
      for (const s of S2) { const za = s > 0 ? a.z1 : a.z0, zb = s > 0 ? b.z1 : b.z0; g.quad('brick', [V(x0, a.y, za), V(a.x1, a.y, za), V(b.x1, b.y, zb), V(x0, b.y, zb)], [[0, a.y], [a.x1 - x0, a.y], [b.x1 - x0, b.y], [0, b.y]], V(0, s * (za - zb), s * dy).setY(Math.abs(za - zb)).normalize()); }
      g.quad('brick', [V(x0, a.y, a.z0), V(x0, a.y, a.z1), V(x0, b.y, b.z1), V(x0, b.y, b.z0)], uv(0, 5), V(-1, 0, 0));
    };
    for (let i = 0; i < lv.length - 1; i++) if (i === 0) { run(lv[0], { ...lv[0], y: -0.12 }); run({ ...lv[0], y: fire.top + 0.1 }, lv[1]); } else run(lv[i], lv[i + 1]);
    { const a = lv[0], y0 = -0.12, y1 = fire.top + 0.1, w = 0.42; box(g, 'brick', a.x1 - w, a.x1, y0, y1, a.z0, a.z1); for (const s of S2) box(g, 'brick', x0, a.x1 - w, y0, y1, s > 0 ? a.z1 - 0.9 : a.z0, s > 0 ? a.z1 : a.z0 + 0.9); }      // hollow at the fireplace
    box(g, 'brick', x0 - 0.13, HX + c.pu + 0.13, c.top - 0.75, c.top - 0.27, c.z - c.up - 0.13, c.z + c.up + 0.13); box(g, 'brick', x0, HX + c.pu, c.top - 0.27, c.top, c.z - c.up, c.z + c.up); box(g, 'soot', x0 + 0.4, HX + c.pu - 0.4, c.top - 0.02, c.top + 0.02, c.z - c.up + 0.4, c.z + c.up - 0.4);
    }
    const h = G('n_hearth'), xi = HX - t, o = 1.55, oh = 2.75, P = frameP(V(xi - 0.05, 0, c.z), V(0, 0, 1), Y, V(1, 0, 0)), xb = HX + c.pl - 0.44;
    slab(h, { front: 'brick', hole: 'brick' }, P, rect(-2.3, 2.3, 0, 4.1), { holes: [rect(-o, o, 0.001, oh)], w0: 0, w1: 0.42 });
    h.quad('soot', [V(xb, 0, c.z - 1.15), V(xb, 0, c.z + 1.15), V(xb, 3.3, c.z + 1.15), V(xb, 3.3, c.z - 1.15)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(-1, 0, 0)); for (const s of S2) h.quad('soot', [V(xi + 0.3, 0, c.z + s * o), V(xb, 0, c.z + s * 1.15), V(xb, 3.3, c.z + s * 1.15), V(xi + 0.3, 3.3, c.z + s * o)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, 0, -s)); h.quad('soot', [V(xi + 0.3, 3.25, c.z - o), V(xb, 3.25, c.z - 1.15), V(xb, 3.25, c.z + 1.15), V(xi + 0.3, 3.25, c.z + o)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, -1, 0));
    box(h, 'stone', xi - 1.75, xb, -0.12, 0.05, c.z - 2.5, c.z + 2.5);
    const m = G('n_mantel'), k = (a, b, y0, y1, d, d0 = 0.05) => slab(m, { front: 'walnut' }, P, rect(a, b, y0, y1), { w0: -d, w1: -d0 + 0.05 }); for (const s of S2) { k(...(s > 0 ? [1.72, 2.5] : [-2.5, -1.72]), 0.05, 3.55, 0.16); k(...(s > 0 ? [1.66, 2.56] : [-2.56, -1.66]), 0.05, 0.5, 0.22); k(...(s > 0 ? [1.66, 2.56] : [-2.56, -1.66]), 3.3, 3.55, 0.22); }
    k(-2.5, 2.5, 3.55, 4.4, 0.16); k(-2.62, 2.62, 4.4, 4.52, 0.3); k(-2.75, 2.75, 4.52, 4.66, 0.62);
    for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * Math.PI, O = P(0, 3.72, -0.17); m.beam('walnut', O.clone().add(V(0, Math.sin(a) * 0.1, -Math.cos(a) * 0.1)), O.clone().add(V(0, Math.sin(a) * 0.52, -Math.cos(a) * 0.62)), 0.07, 0.07); }     // a half sun, a carver's usual device (GUESS)
    for (const s of S2) { const O = P(s * 2.11, 3.98, -0.17); m.addBuffer('walnut', new THREE.CylinderGeometry(0.24, 0.24, 0.06, 20).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(O.x, O.y, O.z)); }
  }

  // ================ inside: floors, the wall to the lean-to, the loft over the big room (REC: a big family room, a lean-to at the rear, a stairway to a loft)
  const zi = -D.zp - t, XI = HX - t, PZ = D.part, sc = D.stair, zTop = sc.z0 + (sc.n - 1) * sc.run, well = [[-XI, sc.z0 + 1.35], [sc.x, sc.z0 + 1.35], [sc.x, zTop], [-XI, zTop]];
  {
    const g = G('n_floor'), pl = (y, z0, z1, k = 'floor') => slab(g, { front: 'under', back: k, side: k }, PLAN, rect(-XI, XI, z0, z1), { w0: y - 0.2, w1: y, uv: (q) => [q[1] * 0.8, q[0]] });
    pl(0, -PZ, zi); slab(g, { front: 'under', back: 'floor', side: 'floor' }, PLAN, rect(D.jx + t, XI, -D.zp, -t), { w0: -0.2, w1: 0, uv: (q) => [q[1] * 0.8, q[0]] }); pl(D.lean, -D.d + t, -PZ); box(g, 'floor', D.inner - 1.3, D.inner + 1.3, D.lean, D.lean + 0.32, -PZ - 1.1, -PZ - 0.2);
    slab(G('u_floor'), { front: 'sheath', back: 'floor', side: 'floor', hole: 'floor' }, PLAN, rect(-XI, XI, -PZ + 0.2, zi), { holes: [well], w0: D.f2 - 0.14, w1: D.f2, uv: (q) => [q[1] * 0.8, q[0]] });
    const j = G('u_joists'); for (let i = 0; i < 9; i++) { const x = -XI + 0.35 + i * (2 * XI - 0.7) / 8, inW = x < sc.x + 0.1; if (inW) { j.box('timber', [x - 0.17, D.c1 - 0.42, zTop + 0.32], [x + 0.17, D.f2 - 0.14, zi]); j.box('timber', [x - 0.17, D.c1 - 0.42, -PZ + 0.2], [x + 0.17, D.f2 - 0.14, sc.z0 + 1.35]); } else j.box('timber', [x - 0.17, D.c1 - 0.42, -PZ + 0.2], [x + 0.17, D.f2 - 0.14, zi]); }
    box(j, 'timber', -XI, sc.x + 0.17, D.c1 - 0.42, D.f2 - 0.14, zTop + 0.08, zTop + 0.32); box(j, 'timber', -XI, sc.x + 0.17, D.c1 - 0.42, D.f2 - 0.14, sc.z0 + 1.05, sc.z0 + 1.35);
    const pw = wallFrame(-XI, -PZ + 0.2, XI, -PZ + 0.2), U = D.inner + XI, dh = 5.75, w = G('n_wall'); slab(w, { front: 'boardIn', back: 'boardIn', side: 'boardIn', hole: 'trim' }, pw.P, rect(0, pw.L, -0.9, under(-PZ + 0.2) - 0.03), { holes: [rect(U - 1.3, U + 1.3, -0.04, dh)], w0: 0, w1: 0.4, ...flat });
    for (const [a, b] of [[-0.06, 0], [0.4, 0.46]]) { for (const s of S2) bx(G('n_trim'), pw.P, U + s * 1.3, U + s * 1.64, a < 0 ? 0 : D.lean, dh + 0.34, a, b); bx(G('n_trim'), pw.P, U - 1.3, U + 1.3, dh, dh + 0.34, a, b); }
    box(G('n_ceiling'), 'sheath', -XI, XI, 6.0, 6.1, -D.d + t, -PZ - 0.2);
  }
  const sm = new THREE.Matrix4().makeTranslation(sc.x, 0, sc.z0).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2));     // the flight runs along its own x: here that is +z, toward the front; its z is -x
  const flightAt = turned(S('n_'), sm, (Gx) => flight(Gx('stair'), { xf: 0, dir: 1, z0: 0.05, z1: sc.w - 0.02, y0: 0, y1: D.f2, n: sc.n, run: sc.run, tread: 'floor', riser: 'sheath', string: 'sheath', under: 'sheath' }));
  balustrade(G('u_rail'), [V(sc.x + 0.05, D.f2, zTop + 0.02), V(sc.x + 0.05, D.f2, sc.z0 + 1.3)], { h: 2.5, step: 1.4, key: 'timber', rail: 'timber', post: 0.24 }); balustrade(G('u_rail'), [V(-XI + 0.15, D.f2, sc.z0 + 1.3), V(sc.x + 0.05, D.f2, sc.z0 + 1.3)], { h: 2.5, step: 1.2, key: 'timber', rail: 'timber', posts: false });

  // ---------------- doors: the front one opens, the one to the lean-to stands open, both walnut (REC "two very fine walnut doors"; which two, GUESS); plain batten doors west and at the back
  {
    const six = (g, w, h) => panelLeaf(g, w, h, { key: 'walnut', panels: [[0.13, 0.46, 0.07, 0.36], [0.54, 0.87, 0.07, 0.36], [0.13, 0.46, 0.43, 0.76], [0.54, 0.87, 0.43, 0.76], [0.13, 0.46, 0.82, 0.94], [0.54, 0.87, 0.82, 0.94]], z: 0.06 }), q = D.front;
    const d = singleLeaf(root, M, F.p, q.x + HX - q.half + 0.09, 0.05, { W: 2 * q.half - 0.18, H: q.v1 - 0.15, s: 1, w: 0.2, id: 'front door', angle: 1.5, draw: six, route: { pre: [[-3, groundAt(0, 24), 24]], out: [1.2, 0, -3.6], mid: [1.35, 0, -9.2], in: [1.3, 0, -12.2] }, hit: (p) => Math.abs(p.x - q.x) < 1.7 && Math.abs(p.z + D.zp) < 1 && p.y > -0.2 && p.y < 6.1 }); doors.push(d);
    const pw = wallFrame(-XI, -PZ + 0.2, XI, -PZ + 0.2), i = singleLeaf(root, M, pw, D.inner + XI - 1.26, 0.03, { W: 2.5, H: 5.65, s: 1, w: 0.34, id: 'inner door', draw: six }); i.pivot.rotation.y = i.sign * 1.72; doors.inner = i;
    const batten = (f, u, h, v0, v1) => { const g = G('w_doors'); for (let k = 0; k < 4; k++) bx(g, f.P, u - h + 0.09 + k * (2 * h - 0.18) / 4 + 0.012, u - h + 0.09 + (k + 1) * (2 * h - 0.18) / 4 - 0.012, v0 + 0.03, v1 - 0.1, 0.1, 0.22, 'batten'); for (const v of [v0 + 0.7, (v0 + v1) / 2, v1 - 0.9]) bx(g, f.P, u - h + 0.2, u + h - 0.2, v, v + 0.42, 0.22, 0.3, 'batten'); g.addBuffer('knob', new THREE.SphereGeometry(0.09, 10, 8), new THREE.Matrix4().makeTranslation(...f.P(u + h - 0.38, v0 + 3.0, 0.02).toArray())); };
    batten(F.w, uw(D.west.z), D.west.half, D.west.v0, D.west.v1); batten(F.b, HX - D.back.x, D.back.half, D.back.v0, D.back.v1);
    const [z4, h4, a4, b4] = W.w4, g = G('w_shutter@park'); for (let k = 0; k < 4; k++) bx(g, F.w.P, uw(z4) - h4 + k * h4 / 2 + 0.012, uw(z4) - h4 + (k + 1) * h4 / 2 - 0.012, a4, b4, -0.13, -0.05, 'batten'); for (const v of [a4 + 0.4, b4 - 0.7]) bx(g, F.w.P, uw(z4) - h4 + 0.08, uw(z4) + h4 - 0.08, v, v + 0.34, -0.2, -0.13, 'batten');     // PHOTO of 1978: this window was boarded over; the booklet of 1936 shows its sashes
  }

  // ---------------- the frame: sills hewn square, corner posts, studs, plates, rafters. PHOTO of 1936: studs behind missing boards; REC: hand-hewn sills; their sizes and spacing GUESS
  {
    const g = G('k_frame'), b = (a, c, w = 0.34, h = 0.34, up) => g.beam('timber', a, c, w, h, up ? { up } : {}), ys = -0.75, xo = HX - 0.36, zf = -0.36, zb = -D.d + 0.36, zp = -D.zp - 0.2;
    for (const x of [-xo, 0, xo]) b(V(x, ys, zb - 0.3), V(x, ys, zf + 0.3), 0.75, 0.78); for (const z of [zf, zp, -PZ, zb]) b(V(-xo, ys, z), V(xo, ys, z), 0.75, 0.78);
    const post = (x, z, w = 0.3, y0 = -0.36, y1 = under(z) - 0.3) => { if (y1 > y0 + 0.3) box(g, 'timber', x - w / 2, x + w / 2, y0, y1, z - w / 2, z + w / 2, { uvOff: [x + z, z] }); };
    const cut = (z, holes) => holes.find(([a, h]) => Math.abs(z - a) < h + 0.1);
    for (const s of S2) { const hs = s < 0 ? [W.e1, W.e2] : [W.w3, W.w4, [D.west.z, D.west.half, -0.3, D.west.v1], [D.ch.z, fire.half, -0.3, fire.top]]; for (let z = zb; z < zf + 0.1; z += (zf - zb) / 19) { if (s < 0 && z > zp + 0.3 && z < zf - 0.1) { post(s * xo, z, 0.28, D.yl + 0.3); continue; } const h = cut(z, hs); if (!h) post(s * xo, z, 0.28); else { if (h[2] > 0.5) post(s * xo, z, 0.28, -0.36, h[2] - 0.1); post(s * xo, z, 0.28, h[3] + 0.15); } }
      for (const [z, h, a, c] of hs) { for (const q of S2) post(s * xo, z + q * (h + 0.14), 0.28); for (const y of [a > 0.5 ? a - 0.08 : null, c + 0.1]) if (y !== null) b(V(s * xo, y, z - h), V(s * xo, y, z + h), 0.28, 0.2); }
      if (s < 0) { const [z, h, a, c] = W.attic; for (const q of S2) post(-xo, z + q * (h + 0.14), 0.28); for (const y of [a - 0.08, c + 0.1]) b(V(-xo, y, z - h), V(-xo, y, z + h), 0.28, 0.2); }
      for (const z of [zf, zp, -PZ, zb]) if (!(s < 0 && z === zf)) post(s * xo, z, 0.62); b(V(s * xo, D.f2 - 0.45, -PZ), V(s * xo, D.f2 - 0.45, zp), 0.3, 0.6); if (s < 0) b(V(-xo, D.yl + 0.15, zp), V(-xo, D.yl + 0.15, zf), 0.4, 0.5); }
    const line = (z, x0, x1, gap) => { for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.round((x1 - x0) / 2)) if (Math.abs(x - gap[0]) > gap[1]) post(x, z, 0.28); else post(x, z, 0.28, gap[2] + 0.2); if (gap[1]) for (const q of S2) post(gap[0] + q * (gap[1] + 0.05), z, 0.28); };
    line(zp, -xo, xo, [D.front.x, D.front.half, D.front.v1]); line(-PZ, -xo, xo, [D.inner, 1.4, 5.8]); line(zb, -xo, xo, [D.back.x, D.back.half + 0.1, D.back.v1]); line(zf, D.jx + 0.2, xo, [W.f5[0], W.f5[1], W.f5[3]]);
    for (const x of D.post.xs) post(x, zf, 0.6, -0.5, under(zf) - 0.2); for (const z of [zf, zp, -PZ, zb]) b(V(-xo, under(z) - 0.36, z), V(xo, under(z) - 0.36, z), 0.45, 0.45);
    for (let i = 0; i <= 11; i++) { const x = -HX + 0.6 + i * (2 * HX - 1.2) / 11; for (let k = 0; k < D.roof.length - 1; k++) { const [z0, y0] = D.roof[k], [z1, y1] = D.roof[k + 1]; b(V(x, y0 - D.th - 0.1, z0), V(x, y1 - D.th - 0.1, z1), 0.24, 0.32); } if (i % 1 === 0) b(V(x, D.f2 - 0.45, -PZ), V(x, D.f2 - 0.45, zp), 0.24, 0.5); b(V(x, -0.55, zb), V(x, -0.55, zf), 0.3, 0.35); }
    box(g, 'under', -xo, xo, -3.4, D.yb + 0.1, zb, zf);
  }

  // ================ furniture: GUESS, plain pieces of the time, but for his own chair and trunk
  {
    const g = G('f_room'), k = 'fuPine'; table.work(place(g, 6.7, 0, -12.8, 's'), { L: 4.4, Wd: 2.5, key: k }); for (const [x, z, f] of [[5.7, -10.7, 's'], [7.7, -10.7, 's'], [5.8, -14.8, 'n'], [7.8, -14.8, 'n']]) chair.ladder(place(g, x, 0, z, f), { key: 'fuOak' });
    misc.candle(place(g, 6.3, 0, -12.9, 's'), { y: 2.47 }); box(g, 'fuPaintBlack', 7.05, 7.7, 2.46, 2.66, -13.25, -12.4); box(g, 'fuIvory', 7.07, 7.72, 2.485, 2.635, -13.23, -12.42);      // a Bible
    {     // PHOTO and caption, McKinney Weekly Democrat-Gazette, June 4, 1936, page 8: a chair he "built from walnut trees which grew on his nearby farm", slat-backed, with a "woven cowhide seat"; and his "rawhide trunk". Sizes GUESS
      const c = place(g, 6.9, 0, -20.9, Math.PI * 0.68), sy = 1.42, w = 'fuWalnut'; for (const [x, z, h] of [[-0.66, 0.56, sy + 0.06], [0.66, 0.56, sy + 0.06], [-0.6, -0.54, 3.35], [0.6, -0.54, 3.35]]) c.cyl(w, 0.08, 0.075, 0, h, x, z, 8);
      for (const y of [2.05, 2.75]) c.box(w, [-0.6, y, -0.58], [0.6, y + 0.36, -0.51]); for (const y of [0.45, 0.85]) c.beam(w, [-0.66, y, 0.56], [0.66, y, 0.56], 0.06, 0.06).beam(w, [-0.6, y, -0.54], [-0.66, y, 0.56], 0.06, 0.06).beam(w, [0.6, y, -0.54], [0.66, y, 0.56], 0.06, 0.06); c.beam(w, [-0.6, 0.65, -0.54], [0.6, 0.65, -0.54], 0.06, 0.06);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const x = -0.64 + i * 1.28 / 6, z = -0.52 + j * 1.06 / 5, up = (i + j) % 2; c.box(up ? 'hide' : 'hide2', [x + 0.008, sy - 0.09, z + 0.008], [x + 1.28 / 6 - 0.008, sy - (up ? 0 : 0.025), z + 1.06 / 5 - 0.008]); } c.box('hide2', [-0.64, sy - 0.1, -0.52], [0.64, sy - 0.05, 0.54]);
      const x0 = 9.72, x1 = 10.88, z0 = -15.0, z1 = -12.8, xm = (x0 + x1) / 2; box(g, 'hide', x0, x1, 0.03, 0.88, z0, z1); g.addBuffer('hide', new THREE.CylinderGeometry(0.58, 0.58, z1 - z0, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).scale(1, 0.55, 1), new THREE.Matrix4().makeTranslation(xm, 0.9, (z0 + z1) / 2));
      box(g, 'leather', x0 - 0.02, x1 + 0.02, 0.84, 0.92, z0 - 0.02, z1 + 0.02); for (const z of [z0 + 0.45, z1 - 0.53]) box(g, 'leather', x0 - 0.03, x0, 0.05, 1.0, z, z + 0.09); box(g, 'fuIron', x0 - 0.05, x0 - 0.02, 0.72, 0.98, (z0 + z1) / 2 - 0.1, (z0 + z1) / 2 + 0.1);
    }
    table.wheel(place(g, 7.4, 0, -25.0, 's'));
    bed.rope(place(g, -8.6, 0, -12.95, 's'), { Wd: 4.2, L: 6.2, key: 'fuWalnut' }); table.blanket(place(g, -2.2, 0, -25.6, 's'), { L: 3.6, key: 'fuPaintGreen' }); misc.pot(place(g, XI - 0.75, 0.05, D.ch.z + 1.95, 's'), { r: 0.42 });
    for (let i = 0; i < 6; i++) g.beam('fuOak', V(-3.2 + i * 0.75, 5.35, zi - 0.02), V(-3.2 + i * 0.75, 5.5, zi - 0.42), 0.07, 0.07); box(g, 'fuPine', -3.7, 1 - 0.1 - 0.1 - 0.45, 5.2, 5.6, zi, zi - 0.09);
    const l = G('f_lean'), y = D.lean; table.work(place(l, -4.6, y, -30.0, 's'), { L: 4.6, Wd: 2.2, key: k }); for (const [x, z] of [[-9.9, -28.1], [-9.7, -36.9], [-7.6, -37.1]]) { l.addBuffer('fuOak', new THREE.CylinderGeometry(0.8, 0.8, 2.5, 16), new THREE.Matrix4().makeTranslation(x, y + 1.25, z)); for (const v of [0.35, 0.9, 1.65, 2.2]) l.addBuffer('fuIron', new THREE.CylinderGeometry(0.825, 0.825, 0.12, 16), new THREE.Matrix4().makeTranslation(x, y + v, z)); }
    for (const v of [2.4, 3.7, 5.0]) box(l, 'fuPine', 5.2, 10.6, y + v, y + v + 0.09, -D.d + t, -D.d + t + 0.9); for (const x of [5.2, 7.9, 10.5]) box(l, 'fuPine', x, x + 0.1, y, y + 5.1, -D.d + t, -D.d + t + 0.9); for (const [x, v, r] of [[5.9, 2.49, 0.3], [6.7, 2.49, 0.24], [8.7, 2.49, 0.34], [9.7, 2.49, 0.26], [6.2, 3.79, 0.24], [9.2, 3.79, 0.28]]) l.addBuffer(r > 0.28 ? 'fuWicker' : 'fuChina', new THREE.CylinderGeometry(r * 0.8, r, r * 2.4, 14), new THREE.Matrix4().makeTranslation(x, y + v + r * 1.2, -D.d + t + 0.45)); misc.pot(place(l, -5.6, y + 2.47, -30.0, 's'), { r: 0.34 });
    const u = G('f_loft'), yb = D.f2; bed.rope(place(u, 5.6, yb, -13.7, 'w'), { Wd: 3.6, L: 6.0 }); for (const [x, z] of [[-3.0, -13.6], [3.2, -23.4]]) { box(u, 'fuLinen', x - 2.7, x + 2.7, yb, yb + 0.42, z - 1.3, z + 1.3); box(u, 'fuCoverlet', x - 1.6, x + 2.75, yb + 0.42, yb + 0.5, z - 1.35, z + 1.35); u.addBuffer('fuLinen', new THREE.SphereGeometry(0.5, 12, 8).scale(0.8, 0.35, 1.5), new THREE.Matrix4().makeTranslation(x - 2.1, yb + 0.56, z)); } table.blanket(place(u, 8.6, yb, -22.9, 'w'), { L: 3.2, key: k });
    const h = G('f_fire'), cz = D.ch.z, fx = HX + 0.55; for (const s of S2) { h.beam('iron', V(fx - 0.7, 0.32, cz + s * 0.72), V(fx + 0.6, 0.32, cz + s * 0.72), 0.1, 0.1); h.beam('iron', V(fx - 0.7, 0.05, cz + s * 0.72), V(fx - 0.7, 1.0, cz + s * 0.72), 0.1, 0.1); }
    for (const [dx, y, r] of [[0.25, 0.55, 0.24], [-0.2, 0.52, 0.2], [0.05, 0.92, 0.18]]) h.addBuffer('ash', new THREE.CylinderGeometry(r, r, 2.3, 10).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(fx + dx, y, cz)); box(h, 'ember', fx - 0.5, fx + 0.5, 0.05, 0.14, cz - 0.9, cz + 0.9); flameCards(G('f_flames'), 'flame', V(fx, 0.35, cz), { n: 5, w: 1.7, h: 1.9, spread: 0.8, rand });
  }

  // ================ in Finch Park (PHOTO: about 1941 to 1978): the sign, a medallion, a bench, white back steps, the rail fence, the stone walk, the drive
  {
    const at = (x, z) => groundAt(x, z), s = G('w_sign@park'); slab(s, { front: 'sign', back: 'white', side: 'white' }, F.f.P, rect(3.6 - D.jx, 9.95 - D.jx, 5.0, 6.55), { w0: -0.24, w1: -0.13, uv: (q) => [(q[0] - 3.6 + D.jx) / 6.35, (q[1] - 5.0) / 1.55] });
    s.addBuffer('bronze', new THREE.CylinderGeometry(0.55, 0.55, 0.1, 28).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(-HX - 0.13, 7.35, -5.63));
    const p = G('w_bench@park'); box(p, 'trim', -10.7, -0.8, 1.02, 1.25, -D.zp + 0.14, -D.zp + 1.32); box(p, 'trim', -10.7, -0.8, 0.76, 1.02, -D.zp + 1.18, -D.zp + 1.28); for (const x of [-10.2, -5.75, -1.3]) box(p, 'trim', x - 0.1, x + 0.1, 0, 1.02, -D.zp + 0.2, -D.zp + 1.18); box(p, 'trim', -11.0, -0.4, 2.0, 2.2, -D.zp, -D.zp + 0.1); box(p, 'trim', -6.65, -4.7, 3.45, 4.95, -D.zp, -D.zp + 0.07); box(p, 'plaque', -6.5, -4.85, 3.6, 4.8, -D.zp + 0.05, -D.zp + 0.09);     // a thick plank on upright boards; a rail; a framed board
    // the back porch, FIT from the State's photograph from the southwest: floor boards lying along the house over a skirt, three posts, two rails, two steps at the west end
    const w = G('y_steps@park'), rp = seeded(77), y = -0.72, z0 = -D.d - 0.1, z1 = -43.7, x0 = -1.8, x1 = 4.45, wb = (k, a, b, c, d, e, f) => box(w, k, a, b, c, d, e, f, { uvOff: [rp() * 9, rp() * 9] });
    const planks = (a, b, top, n, along) => { for (let i = 0; i < n; i++) { const k = rp() < 0.4 ? 'whiteWorn' : 'white', dy = rp() * 0.015, L = along ? b - a : z0 - z1, q = (v) => along ? a + L * v / n : z0 - L * v / n, g = 0.012; along ? wb(k, q(i) + g, q(i + 1) - g, top - 0.12 - dy, top - dy, z1, z0) : wb(k, a, b - rp() * 0.03, top - 0.1 - dy, top - dy, q(i + 1) + g, q(i) - g); } };
    planks(x0, x1, y, 8, false); wb('white', x0 + 0.13, x1 - 0.1, y - 0.54, y - 0.1, z1 + 0.08, z1 + 0.2); for (const x of [x0 + 0.13, x1 - 0.22]) wb('white', x, x + 0.12, y - 0.54, y - 0.1, z1 + 0.2, z0);
    for (const [x, z] of [[4.05, z1 + 0.1], [-1.33, z1 + 0.1], [-1.4, z0 - 0.3]]) wb('white', x, x + 0.26, at(x, z) - 0.4, 1.55, z, z + 0.26);
    wb('white', -1.0, 5.05, 1.55, 1.68, z1, z1 + 0.42); wb('white', -1.5, -1.0, 1.55, 1.68, z1, z0);
    const st = (a, b, top) => { planks(a, b, top, 2, true); wb('white', b - 0.2, b - 0.09, -2.5, top - 0.12, z1 + 0.09, z0); wb('whiteWorn', a, b - 0.2, -2.5, top - 0.12, z1 + 0.09, z1 + 0.2); }; st(x1 - 0.1, 5.6, y - 0.1); st(5.51, 6.3, y - 0.7);
    const fence = (f, pts) => { const c = []; let side = 1; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx2, bz] = pts[i + 1], L = Math.hypot(bx2 - ax, bz - az), n = Math.max(1, Math.round(L / 8.5)); for (let q = i ? 1 : 0; q <= n; q++) { c.push([ax + (bx2 - ax) * q / n - (bz - az) / L * 1.3 * side, az + (bz - az) * q / n + (bx2 - ax) / L * 1.3 * side]); side = -side; } }
      for (let i = 0; i < c.length - 1; i++) { const [ax, az] = c[i], [bx2, bz] = c[i + 1], L = Math.hypot(bx2 - ax, bz - az), ux = (bx2 - ax) / L, uz = (bz - az) / L; for (let k = 0; k < 5; k++) { const h = 0.3 + k * 0.66 + (i % 2) * 0.33; f.beam('log', V(ax - ux * 0.8, at(ax, az) + h + (rand() - 0.5) * 0.12, az - uz * 0.8), V(bx2 + ux * 0.8, at(bx2, bz) + h + (rand() - 0.5) * 0.16, bz + uz * 0.8), 0.36, 0.3, { uvOff: [rand() * 4, rand() * 4], up: V(0.2 * (rand() - 0.5), 1, 0) }); } } };
    const pf = G('y_fence@park'); fence(pf, [[-42, -62], [-42, -34], [-41, -12], [-38, 5]]); fence(pf, [[-31.5, 14.5], [-14, 19.5], [4, 18.5], [13, 12]]); for (const [x, z] of [[-37.4, 7.6], [-32.8, 12.8]]) pf.beam('log', V(x, at(x, z) - 0.6, z), V(x, at(x, z) + 4.3, z), 0.55, 0.55, { up: V(1, 0, 0) });
    const ff = G('y_fence@farm'); fence(ff, [[-3.5, 18], [-27, 18], [-28, -20], [-27, -57], [-3, -58]]); fence(ff, [[5, 18], [27, 18], [28, -20], [27, -57], [6, -58]]);     // REC (newspaper, June 4, 1936): "the old wooden fence which surrounded it in pioneer days"; its kind from the copy in the booklet's picture, its line GUESS
    const strip = (g, k, pts, h) => { const N = pts.slice(1).map(([x, z], i) => { const a = x - pts[i][0], b = z - pts[i][1], l = Math.hypot(a, b); return [-b / l, a / l]; }), J = pts.map((_, i) => { const p = N[Math.max(0, i - 1)], q = N[Math.min(N.length - 1, i)], f = 1 + p[0] * q[0] + p[1] * q[1]; return [(p[0] + q[0]) / f, (p[1] + q[1]) / f]; });     // mitred at each bend
      for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx2, bz] = pts[i + 1], L = Math.hypot(bx2 - ax, bz - az), n = Math.ceil(L / 3), m = Math.max(1, Math.round(h / 2)); for (let j = 0; j < n; j++) for (let e = -m; e < m; e++) { const q = [[j / n, e], [j / n, e + 1], [(j + 1) / n, e + 1], [(j + 1) / n, e]].map(([a, c]) => { const x = ax + (bx2 - ax) * a + (J[i][0] + (J[i + 1][0] - J[i][0]) * a) * h * c / m, z = az + (bz - az) * a + (J[i][1] + (J[i + 1][1] - J[i][1]) * a) * h * c / m; return V(x, at(x, z) + 0.07, z); }); g.quad(k, q, q.map((v) => [v.x, v.z]), Y); } } };
    strip(G('y_walk@park'), 'stone', [[-35.5, 10.4], [-31.6, 2.9], [-23.6, -4.6], [-13.4, -5.6]], 1.25); strip(G('y_drive@park'), 'gravel', [[30, 40], [22, 6], [21.5, -24], [24, -46], [12, -57], [-34, -72]], 5);
    box(G('w_porch'), 'log', -13.0, -11.38, -2.6, -0.85, -9.0, -0.6);                                          // PHOTO: a squared log for a step at the porch's east end
    const b = G('y_bushes@park'), bush = (x, z, r, h) => { for (let i = 0; i < 7; i++) { const a = i * 2.4, q = i ? r * 0.55 : 0, rr = r * (0.55 + rand() * 0.2); b.addBuffer('bush', new THREE.IcosahedronGeometry(1, 3).scale(rr, h * 0.42, rr), new THREE.Matrix4().makeTranslation(x + Math.cos(a) * q, at(x, z) + h * (0.3 + 0.18 * rand()), z + Math.sin(a) * q)); } }; for (const q of [[-15.5, -21, 2.4, 3.0], [-15, -14.5, 2.2, 3.2], [-3.5, 4.4, 2.6, 2.6], [13.5, 2.6, 2.4, 3.0], [15, -8.5, 1.8, 2.2], [16, -29, 2.6, 3.4]]) bush(...q);
    strip(G('y_path@farm'), 'dirt', [[1.2, 1], [0.6, 26], [-16, 72], [-22, 420]], 1.8); box(G('y_step@farm'), 'log', -0.4, 3.0, -2.4, -0.98, 0.12, 1.5); box(G('y_step@farm'), 'log', 0.1, 3.2, -2.6, -1.35, -D.d - 1.5, -D.d - 0.14);
  }

  // ---------------- meshes, ground, switches
  const parts = meshes(geos, M, root);
  for (const [n, o] of Object.entries(parts)) if (/^(y_|f_)/.test(n) || n === 'w_boards') o.userData.noPrint = true;
  for (const n of ['y_walk@park', 'y_drive@park', 'y_path@farm', 'f_flames']) parts[n].castShadow = false;
  parts.f_flames.receiveShadow = false; parts.f_flames.renderOrder = 3; parts.k_frame.userData.noPrint = false;
  root.add(landWithHoles(M, groundAt, [], { near: 120, cell: 4 }));
  const lamp = (x, y, z, c, i) => { const l = new THREE.PointLight(c, i, 0, 2); l.position.set(x, y, z); root.add(l); return l; };
  const day = [[0, 6.6, -13.5, 17], [4, 6.6, -22, 17], [-6, 6.4, -17, 11], [-5, 4.6, -33, 11], [6, 4.6, -33, 11], [4, 13.4, -18, 13], [-6, 13.4, -18, 13]].map(([x, y, z, i]) => lamp(x, y, z, 0xf8f0e2, i)), glow = lamp(HX - 1.1, 1.7, D.ch.z, 0xff9448, 26);
  const LOOK = { farm: { siding: 0xbab1a2, trim: 0x86847f, porchWall: 0xb9a88c, deck: 0xb0a28a, batten: 0x7a7772 }, park: { siding: 0xb58a5e, trim: 0x7e6044, porchWall: 0x8a6c4c, deck: 0x9b8468, batten: 0x7d6244 } };       // farm GUESS: bare boards gone gray, as they were in 1936; park: a tinted postcard of 1941
  let inside = false, cutOn = false;
  const apply = () => {
    const fr = st.frame === 'on';
    for (const [n, o] of Object.entries(parts)) { const w = n.split('@')[1]; o.visible = (!w || w === st.time) && !(n[0] === 'k' && !fr) && !(fr && /^[wrnuf]_/.test(n) && !n.startsWith('w_chimney')) && !(n[0] === 'f' && (st.furniture !== 'on' || st.time !== 'farm')) && !(cutOn && CONFIG.cut.includes(n)); }
    for (const d of [...doors, doors.inner]) d.wrap.visible = !fr; for (const l of [...day, glow]) l.visible = inside; glow.intensity = st.furniture === 'on' ? 26 : 0;
    for (const [k, c] of Object.entries(LOOK[st.time])) M[k].color.setHex(c);
  };
  const setFinish = (n, v) => { const was = st[n]; st[n] = v; let also; if (n === 'frame' && v === 'on' && was !== v && cutOn) also = undefined; refresh(); apply(); return also; };

  // ---------------- walking: in by the front door; through to the lean-to; up the stairs to the loft
  const rm = (id, x0, x1, z0, z1, y) => ({ id, r: [x0, x1, z0, z1], y }), rooms = [rm('room', -XI, XI, -PZ + 0.2, zi, 0), rm('lean', -XI, XI, -D.d + t, -PZ - 0.2, D.lean), rm('loft', -XI, XI, -24.0, -12.8, D.f2)];
  const blocks = [], refresh = () => { blocks.length = 0; blocks.push([-XI, sc.x, sc.z0, zTop, 0], [-XI, sc.x + 0.1, sc.z0 - 1, zTop, D.f2], [XI - 1.4, HX, D.ch.z - 2.4, D.ch.z + 2.4, 0]); if (st.furniture === 'on') blocks.push([9.6, 11, -15.1, -12.7, 0], [-10.8, -6.4, -16.1, -9.6, 0], [4.4, 9.1, -15.7, -9.8, 0], [5.6, 8.1, -22, -19.8, 0], [5.2, 9.6, -26.4, -23.8, 0], [-4.1, -0.3, -26.5, -24.8, 0], [-7, -2.2, -31.2, -28.8, D.lean], [-10.8, -6.8, -38, -36, D.lean], [5.1, 10.7, -38.4, -37.3, D.lean], [2.5, 8.7, -15.6, -11.8, D.f2], [-5.7, -0.3, -15, -12, D.f2], [0.4, 6, -24.8, -22, D.f2], [7.8, 9.5, -24.6, -21.2, D.f2]); };
  const xs = sc.x - sc.w / 2, stairs = [{ a: 'room', b: 'loft', at: (x, z) => flightAt(z - sc.z0, sc.x - x), r: [-XI, sc.x, sc.z0, zTop], path: [[sc.x + 1.4, 0, sc.z0 - 0.9], [xs, 0.3, sc.z0 - 0.5], [xs, D.f2 / 2, (sc.z0 + zTop) / 2], [xs, D.f2, zTop - 0.1], [xs, D.f2, zTop + 1.2], [sc.x + 1.2, D.f2, zTop + 1.2]] }];
  const walk = walker({ eye: CONFIG.eye, rooms, links: [['room', 'lean', D.inner, -PZ, 'z', 1.0]], stairs, blocks, m: 0.5, level: 3 });
  const onMode = (m) => { inside = m === 'in'; apply(); };
  refresh(); apply();
  return { root, parts, materials: M, setFinish, onCut: (on) => { cutOn = on; apply(); }, onMode, doors, canStand: walk.canStand, via: walk.via, floors: [parts.n_floor, parts.u_floor, parts.n_stair].filter(Boolean), state: st, insideFinish: { time: 'farm', frame: 'off' }, noGroundPlane: true, groundAt };
}
