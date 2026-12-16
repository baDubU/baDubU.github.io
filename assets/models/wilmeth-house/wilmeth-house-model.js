// Joseph Brice and Nancy Wilmeth's house, two miles north of McKinney, Texas (late 1840s; razed 1941), where the McKinney church met: the 3D model, in code.
//
// Units are FEET. x to the right along the front (south), y up from the foot of the boards, z out of the front (west); the origin is the middle of the front.
// REC: the family's accounts on this site (_states/texas/wilmeth2.htm and wilmeth,jb.htm). FIT: worked out from the one photograph with the 36-foot beams as the
// ruler (planning/3d-models/wilmeth-house/measure_photo.py). PHOTO: seen on it. GUESS: no source. See MODEL-SPEC.md in that folder.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, std, meshes, clamp, bench } from '../kit.js';
import { wallFrame, window2, doorFrame, singleLeaf, panelLeaf, landWithHoles } from '../storeys.js';
import { buildShop, shopMaterials } from './shop.js';

export const D = {
  X: 36, Z: 19.4, t: 0.5, top: 17.5, ridge: 23.1, over: 0.8,                // REC 36; FIT the rest
  mid: -1, bay: 6.6, win: { half: 1.15, v0: 3.7, v1: 7.45 }, up: { v0: 13.4, v1: 16.2 }, door: { half: 1.2, v0: 0.6, v1: 7.45 },   // FIT
  end: { w: -5.75, d: -12.1, n: -15.5, u: -13.6, v0: 14.6, v1: 17.3 },      // FIT: the south end's windows and door (n: the window beside the door)
  gal: { x0: -9, x1: 6.85, d: 6.7, f0: 0.5, f1: 9.2, top: 15.75, posts: [-9, -4.4, 1.3, 6.85], rail: 2.9 },   // FIT
  back: { x0: -3, x1: 18, z1: -42, porch: 6, low: 8.9, floor: 9.6, eave: 15.7, rise: 4.9, lowRise: 5.2 },     // PHOTO its south side, 15.7 ft eave and porch; its width and length GUESS
  chim: { x: 4, z: -20.6, top: 26.2 },                                      // REC a brick chimney; not in the photograph, so behind the ridge or past the picture's edge (GUESS)
  shop: { x0: -35, x1: -17, z0: -80, z1: -64 },                             // shop.js. REC "an old blacksmith shop in the back yard"; place and size GUESS
};
const HX = D.X / 2, G0 = -0.7, SK = -0.62;                                // SK: the boards run down nearly to the ground (PHOTO)
export const groundAt = (x, z) => G0 - 0.012 * clamp(Math.hypot(x, z) - 60, 0, 400) - 0.5 * clamp((z - 62) / 8, 0, 1);   // open prairie, taken as nearly level (GUESS)

export const CONFIG = {
  title: 'The Wilmeth House-Church',
  file: 'wilmeth-house-church',
  stl: { scale: 100, header: 'The Wilmeth house, McKinney TX, 1:100, millimetres' },
  eye: 5.1, ground: G0, center: [0, 0, -18],
  fov: { out: 42, in: 68 }, exposure: { out: 1.0, in: 1.15 },
  fog: [420, 1500],
  sun: { pos: [75, 80, 70], target: [0, 5, -20], box: 85, far: 320, mapSize: 2048, intensity: 2.7 },
  orbit: { min: 18, max: 260, polar: 1.53, low: 3.5, box: [[-60, -2, -95], [50, 40, 60]], safe: 46, safeY: 14 },
  inLights: [],
  horizon: { hills: 0.25 },
  trees: { n: 0, rMin: 170, rMax: 320, seed: 23, at: [[-50, -22, 'broad', 0.75], [72, -34, 'broad', 0.8], [-62, 44, 'broad', 0.6], [185, 11, 'broad', 0.71], [165, 118, 'broad', 0.71], [162, 240, 'broad', 0.86], [99, 230, 'broad', 0.66], [9, 186, 'broad', 0.64], [-146, 256, 'broad', 0.87], [-150, 131, 'broad', 0.67], [-259, 107, 'broad', 0.89], [-183, -8, 'broad', 0.79], [-230, -86, 'broad', 0.62], [-143, -115, 'broad', 0.92], [-103, -230, 'broad', 0.67], [-11, -256, 'broad', 0.90], [76, -234, 'broad', 0.72], [136, -191, 'broad', 0.61], [231, -179, 'broad', 0.57], [247, -92, 'broad', 0.66]] },   // GUESS: open prairie with a few trees, none of them evergreens
  cut: [],
  views: {
    outside: { mode: 'out', pos: [44, 7, 50], target: [2, 9, -10] },
    photo: { mode: 'out', pos: [53.9, 3.9, 59.9], target: [3.2, 10, -2], fov: 25 },
    front: { mode: 'out', pos: [-1, 6, 58], target: [-1, 10.5, 0] },
    inside: { mode: 'in', pos: [7.6, 9.6, -40.4], yaw: 180, pitch: -6 },
    speaker: { mode: 'in', pos: [7.6, 9.6, -21.9], yaw: 0, pitch: -9 },
    back: { mode: 'out', pos: [48, 14, -74], target: [4, 8, -28] },
    stair: { mode: 'out', pos: [-40, 8, 30], target: [-13, 6, 0] },
    shop: { mode: 'out', pos: [-9, 5.5, -42], target: [-25.5, 3.6, -70] },
    shopin: { mode: 'in', pos: [-26, -0.74, -65.2], yaw: 0, pitch: -8 },
    shopstand: { mode: 'in', pos: [-25, -0.74, -75.2], yaw: 180, pitch: -8 },
    above: { mode: 'out', pos: [52, 62, 52], target: [0, 2, -24] },
  },
  reveal: {},
  hint: { out: 'Drag to turn · Scroll or pinch to zoom · Right-drag to move', in: 'Drag to look round. Click the floor to walk.' },
};

function makeMaterials(T) {
  return {
    siding: std({ map: T.clapWhite, color: 0xd9d4c8, roughness: 0.88 }),       // weathered: white or bare, the photograph does not say (GUESS)
    plaster: std({ map: T.boardsGrey, color: 0xe4dccb, roughness: 0.95 }),     // boarded walls inside (GUESS)
    sheath: std({ map: T.boards, color: 0xb59f83, roughness: 0.95 }),
    trim: std({ color: 0xe9e5da, roughness: 0.75 }),
    deck: std({ map: T.boardsGrey, color: 0xc6bcab, roughness: 0.95 }),
    floor: std({ map: T.floorPine, color: 0xc9ac86, roughness: 0.9 }),
    door: std({ color: 0x4a4238, roughness: 0.6 }), knob: std({ color: 0x8a7a4a, roughness: 0.35, metalness: 0.6 }),
    dark: std({ color: 0x23292d, roughness: 0.35 }), under: std({ color: 0x2b2722, roughness: 1 }),
    roofTop: std({ map: T.shingles, color: 0xa89d8f, roughness: 0.97 }),
    chim: std({ map: T.brickRedRun, color: 0xc4a593, roughness: 0.95 }), soot: std({ color: 0x1b1816, roughness: 1 }),
    iron: std({ color: 0x2b2926, roughness: 0.5, metalness: 0.5 }),
    chair: std({ map: T.boards, color: 0xb98f62, roughness: 0.75 }), seat: std({ color: 0xa08a60, roughness: 0.95 }),
    bench: std({ map: T.boards, color: 0xb59a78, roughness: 0.9 }), leather: std({ color: 0x3a2116, roughness: 0.6 }), paper: std({ color: 0xf3efe2, roughness: 0.9 }),
    plank: std({ map: T.boardsGrey, color: 0xa99a84, roughness: 0.97 }),
    glass: std({ color: 0xbdd0d6, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    dirt: std({ map: T.earth, color: 0xe9dcc4, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -12 }),
    grass: std({ map: T.grass, color: 0xf3ecc0, roughness: 1 }),
    ...shopMaterials(T),
  };
}

export function build(T) {
  const M = makeMaterials(T), root = new THREE.Group(); root.name = 'Wilmeth house';
  const geos = {}, G = (n) => geos[n] || (geos[n] = new Geo()), doors = [];
  // parts: m_ the house, b_ its back part, r_ roofs, f_ furniture, s_ stairs, y_ round about. After an @, the switch setting they belong to
  const st = { period: 'church', stair: 'front', furniture: 'on' };
  const bx = (g, P, a, b, c, d, w0, w1, k = 'trim') => slab(g, { front: k }, P, rect(Math.min(a, b), Math.max(a, b), c, d), { w0, w1 });
  const t = D.t, HZ = D.Z;
  // a boarded wall, solid, with windows [u, half, v0, v1] and doorways [u, half, v0, v1]; open: a room is modelled behind it
  const board = (S, f, outline, wins = [], drs = [], { open = false, ow = [0, f.L] } = {}) => {
    const hs = [...wins, ...drs].map(([u, h, a, b]) => rect(u - h, u + h, a, b));
    slab(S('walls'), { front: 'siding', back: open ? 'plaster' : 'under', side: 'siding', hole: 'trim' }, f.P, outline, { holes: hs, w0: 0, w1: t });
    for (const [u, h, a, b] of wins) { window2(S, f.P, u, t, { half: h, v0: a, v1: b, cols: 3, rows: 2, casing: 0.38, cap: 0.12, sill: 0.14, depth: 0.12, inside: open }); if (!open) bx(S('dark'), f.P, u - h, u + h, a, b, 0.36, t - 0.01, 'dark'); }
    for (const [u, h, a, b] of drs) { doorFrame(S, f.P, u, t, { half: h, v0: a, v1: b, casing: 0.38, sill: 'deck' }); if (!open) { bx(S('dark'), f.P, u - h, u + h, a, b, 0.2, 0.42, 'door'); bx(S('dark'), f.P, u - h * 0.62, u + h * 0.62, a + 0.5, a + (b - a) * 0.46, 0.16, 0.2, 'door'); bx(S('dark'), f.P, u - h * 0.62, u + h * 0.62, a + (b - a) * 0.54, b - 0.5, 0.16, 0.2, 'door'); } }
    for (const q of ow) bx(S('trim'), f.P, q === 0 ? -0.06 : f.L - 0.36, q === 0 ? 0.36 : f.L + 0.06, outline[0][1], outline.reduce((m, p) => Math.min(m, p[1] > 3 ? p[1] : 99), 99) - 0.05, -0.06, 0);
  };
  // two slopes with the ridge along a (0: x, 1: z), from a0 to a1 at height yr, down to ye at the distance hw each side of c; hold: how far each end of the ridge is moved
  const gable = (g, ax, c, a0, a1, hw, ye, yr, { ridge0 = a0, ridge1 = a1 } = {}) => {
    const Q = (a, b, y) => (ax === 'x' ? V(a, y, c + b) : V(c + b, y, a));
    for (const s of [-1, 1]) {
      const n = Q(0, s * (yr - ye), 0).sub(Q(0, 0, 0)).setY(hw); n.copy(ax === 'x' ? V(0, hw, s * (yr - ye)) : V(s * (yr - ye), hw, 0)).normalize();
      const e = [Q(a0, s * hw, ye), Q(a1, s * hw, ye), Q(ridge1, 0, yr), Q(ridge0, 0, yr)], sl = Math.hypot(hw, yr - ye), uv = [[a0, 0], [a1, 0], [ridge1, sl], [ridge0, sl]];
      g.quad('roofTop', e, uv, n); g.quad('sheath', e.map((p) => p.clone().addScaledVector(n, -0.22)), uv, n.clone().negate());
      for (const [p, q] of [[0, 3], [1, 2]]) g.beam('trim', e[p].clone().addScaledVector(n, -0.2), e[q].clone().addScaledVector(n, -0.2), 0.12, 0.42, { up: n });
      const m = Q(0, s * (hw - 0.06), 0), lo = ax === 'x' ? [a0, ye - 0.42, m.z - 0.06] : [m.x - 0.06, ye - 0.42, a0], hi = ax === 'x' ? [a1, ye - 0.02, m.z + 0.06] : [m.x + 0.06, ye - 0.02, a1]; g.box('trim', lo, hi);
    }
  };

  // ================ the house: 36 by 19 ft, two storeys, five windows wide
  {
    const S = (n) => G('m_' + n), W = { f: wallFrame(-HX, 0, HX, 0), s: wallFrame(HX, 0, HX, -HZ), b: wallFrame(HX, -HZ, -HX, -HZ), n: wallFrame(-HX, -HZ, -HX, 0) }, w = D.win, u = D.up, d = D.door, box = (L) => rect(0, L, SK, D.top);
    const us = [-2, -1, 0, 1, 2].map((i) => HX + D.mid + i * D.bay), kz = (D.ridge - D.top) / (HZ / 2 + D.over), gabled = [[0, SK], [HZ, SK], [HZ, D.top], [HZ / 2, D.ridge - 0.3], [0, D.top]];
    board(S, W.f, box(D.X), [...us.filter((_, i) => i !== 2).map((q) => [q, w.half, w.v0, w.v1]), ...us.filter((_, i) => i !== 2).map((q) => [q, w.half, u.v0, u.v1])], [[us[2], d.half, d.v0, d.v1], [us[2], 1.3, D.gal.f1 + 0.1, D.gal.f1 + 6.6]]);   // the upper door onto the porch GUESS; the window beside it at the north GUESS
    const e = D.end, sl = (z) => -z;
    board(S, W.s, gabled, [[sl(e.w), w.half, w.v0, w.v1], [sl(e.n), 1.05, w.v0, w.v1], [sl(e.w), w.half, e.v0, e.v1], [sl(e.u), w.half, e.v0, e.v1]], [[sl(e.d), d.half, d.v0, d.v1]]);
    board(S, W.n, gabled, [[HZ + e.w, w.half, w.v0, w.v1], [HZ + e.w, w.half, e.v0, e.v1], [HZ + e.u, w.half, w.v0, w.v1], [HZ + e.u, w.half, e.v0, e.v1]]);
    board(S, W.b, box(D.X), [[D.X - 6, w.half, w.v0, w.v1], [D.X - 6, w.half, u.v0, u.v1]]);      // the back wall north of the back part GUESS
    const g = S('walls'); g.box('under', [-HX + 0.25, G0 - 0.5, -HZ + 0.25], [HX - 0.25, 0.02, -0.25]);
    const st2 = S('steps'); st2.box('deck', [HX + 0.02, G0 - 0.4, D.end.d - 1.9], [HX + 2.2, 0.1, D.end.d + 1.9]);
    gable(G('r_main'), 'x', -HZ / 2, -HX - D.over, HX + D.over, HZ / 2 + D.over, D.top - kz * 0 - 0.1, D.ridge);
    const c = D.chim, cg = G('m_chimney'); cg.box('chim', [c.x - 1.3, G0 - 0.5, c.z - 1], [c.x + 1.3, c.top - 0.6, c.z + 1]); cg.box('chim', [c.x - 1.45, c.top - 0.6, c.z - 1.15], [c.x + 1.45, c.top, c.z + 1.15]); cg.box('soot', [c.x - 0.8, c.top - 0.05, c.z - 0.6], [c.x + 0.8, c.top + 0.02, c.z + 0.6]);
  }
  // ---------------- the two-storey porch over the middle three bays, boarded in below the rail (PHOTO, FIT)
  {
    const q = D.gal, g = G('m_porch'), zo = q.d, open = -1;
    g.box('deck', [q.x0 - 0.3, q.f0 - 0.2, 0.02], [q.x1 + 0.3, q.f0, zo + 0.3]); g.box('trim', [q.x0 - 0.2, G0 - 0.5, zo - 0.3], [q.x1 + 0.2, q.f0 - 0.2, zo]); for (const x of [q.x0 - 0.2, q.x1]) g.box('trim', [x, G0 - 0.5, 0.02], [x + 0.2, q.f0 - 0.2, zo]);
    g.box('deck', [-3.2 + D.mid, G0 - 0.4, zo - 0.1], [3.2 + D.mid, -0.1, zo + 1.4]);
    g.box('deck', [q.x0 - 0.15, q.f1 - 0.15, 0.02], [q.x1 + 0.15, q.f1, zo + 0.15]); g.box('trim', [q.x0 - 0.2, q.f1 - 1.0, zo - 0.25], [q.x1 + 0.2, q.f1 - 0.15, zo + 0.2]); for (const x of [q.x0 - 0.2, q.x1 - 0.05]) g.box('trim', [x, q.f1 - 1.0, 0.02], [x + 0.25, q.f1 - 0.15, zo]);
    for (const x of q.posts) for (const [a, b] of [[q.f0, q.f1 - 1.0], [q.f1, q.top]]) g.box('trim', [x - 0.19, a, zo - 0.24], [x + 0.19, b, zo + 0.14]);
    const F = wallFrame(q.x0, zo + 0.02, q.x1, zo + 0.02), Sx = wallFrame(q.x1, zo, q.x1, 0.1), N = wallFrame(q.x0, 0.1, q.x0, zo);
    const par = (g2, f, a, b) => { slab(g2, { front: 'siding', back: 'siding', side: 'trim' }, f.P, rect(a, b, q.f1, q.f1 + q.rail - 0.1), { w0: 0, w1: 0.24 }); bx(g2, f.P, a, b, q.f1 + q.rail - 0.1, q.f1 + q.rail, -0.12, 0.36); };
    par(g, F, 0, F.L); par(g, Sx, 0, Sx.L); par(G('m_porchrail@back'), N, 0, N.L); par(G('m_porchrail@front'), N, 3.5, N.L);
    g.box('trim', [q.x0 - 0.35, q.top - 0.5, zo - 0.3], [q.x1 + 0.35, q.top, zo + 0.2]); for (const x of [q.x0 - 0.25, q.x1 - 0.1]) g.box('trim', [x, q.top - 0.4, 0.02], [x + 0.35, q.top, zo]);
    const r = G('r_porch'), a = [q.x0 - 0.9, q.x1 + 0.9], y0 = q.top + 0.1, y1 = D.top - 0.05, z0 = zo + 0.9, z1 = -0.2, n = V(0, z0 - z1, y1 - y0).normalize(), e = [V(a[0], y0, z0), V(a[1], y0, z0), V(a[1], y1 + 0.35, z1), V(a[0], y1 + 0.35, z1)], uv = [[a[0], 0], [a[1], 0], [a[1], 8], [a[0], 8]];
    r.quad('roofTop', e, uv, n); r.quad('sheath', e.map((p) => p.clone().addScaledVector(n, -0.2)), uv, n.clone().negate()); r.box('trim', [a[0], y0 - 0.35, z0 - 0.12], [a[1], y0 - 0.02, z0]); for (const i of [0, 1]) r.beam('trim', e[i].clone().addScaledVector(n, -0.18), e[3 - i].clone().addScaledVector(n, -0.18), 0.12, 0.36, { up: n });
  }

  // ================ the back part: first one storey, then raised "to allow room for church services" (REC). Its south side, eave and porch PHOTO; its size GUESS
  const B = D.back, bz0 = -HZ, bz1 = B.z1, BL = bz0 - bz1, BW = B.x1 - B.x0, xw = B.x1 - B.porch, cx = (B.x0 + B.x1) / 2, RM = { x0: B.x0 + t, x1: B.x1 - t, z0: bz1 + t, z1: bz0 - 1 };
  {
    const S = (n) => G('b_' + n), low = B.low, w = D.win, d = D.door;
    board(S, wallFrame(xw, bz0, xw, bz1), rect(0, BL, SK, low), [[BL * 0.3, w.half, w.v0, w.v1]], [[BL * 0.68, d.half, d.v0, d.v1]], { ow: [1] });
    board(S, wallFrame(xw, bz1, B.x0, bz1), rect(0, xw - B.x0, SK, low), [[(xw - B.x0) / 2, w.half, w.v0, w.v1]]);
    board(S, wallFrame(B.x0, bz1, B.x0, bz0), rect(0, BL, SK, low), [[BL * 0.3, w.half, w.v0, w.v1], [BL * 0.72, w.half, w.v0, w.v1]], [], { ow: [0] });
    S('walls').box('under', [B.x0 + 0.25, G0 - 0.5, bz1 + 0.25], [xw - 0.25, 0.02, bz0 + 0.1]);
    const g = S('porch'); g.box('deck', [xw, 0.7, bz1], [B.x1, 0.95, bz0]); g.box('trim', [B.x1 - 0.25, G0 - 0.5, bz1], [B.x1, 0.7, bz0]); g.box('trim', [xw, G0 - 0.5, bz1], [B.x1, 0.7, bz1 + 0.25]); g.box('deck', [B.x1 - 0.05, G0 - 0.4, bz0 - 8.6], [B.x1 + 1.2, 0.1, bz0 - 4.6]);
    for (let i = 0; i < 4; i++) { const z = bz1 + 0.25 + (BL - 0.6) * i / 3; g.box('trim', [B.x1 - 0.42, 0.95, z - 0.19], [B.x1 - 0.04, low - 0.3, z + 0.19]); } g.box('trim', [B.x1 - 0.45, low - 0.35, bz1], [B.x1, low, bz0]); g.box('trim', [xw, low - 0.35, bz1], [B.x1, low, bz1 + 0.3]);
  }
  // ---------------- as first built: a one-storey roof, and a plain gable
  {
    const y1 = B.low + B.lowRise, hw = BW / 2 + 0.7, f = wallFrame(B.x1, bz1, B.x0, bz1); gable(G('r_back@first'), 'z', cx, bz1 - 0.8, bz0 - 0.02, hw, B.low, y1);
    slab(G('b_gable@first'), { front: 'siding', back: 'under', side: 'siding' }, f.P, [[0, B.low - 0.02], [f.L, B.low - 0.02], [f.L / 2, y1 - 0.5]], { w0: 0, w1: t }); G('b_gable@first').box('sheath', [B.x0 + 0.1, B.low - 0.02, bz1 + 0.2], [B.x1 - 0.1, B.low + 0.1, bz0]);
  }
  // ---------------- the church room above it
  const yf = B.floor, RC = { d: 6.5, y: B.eave + 2.3 }, rz = -15, zi = bz0 - 1;                // d: how far in the sloping part of the ceiling runs; zi: the room's inner wall, clear of the old back eave
  const doorU = 5.2;                                                        // the outside door, in the far end, when the stair is there
  {
    const tag = '@church', S = (n) => G('b_up' + n + tag), yr = B.eave + B.rise, up = (z) => [z, 1.15, yf + 2.2, yf + 5.6], SS = wallFrame(B.x1, bz0, B.x1, bz1), NN = wallFrame(B.x0, bz1, B.x0, bz0), EE = wallFrame(B.x1, bz1, B.x0, bz1), sides = rect(0, BL, B.low, B.eave);
    board(S, SS, sides, [0.2, 0.5, 0.8].map((q) => up(BL * q)), [], { open: true, ow: [1] }); board(S, NN, sides, [0.2, 0.5, 0.8].map((q) => up(BL * q)), [], { open: true, ow: [0] });
    const end = [[0, B.low], [BW, B.low], [BW, B.eave], [BW / 2, yr - 0.3], [0, B.eave]];
    const E1 = (n) => G('b_end' + n + '@church+front'), E2 = (n) => G('b_end' + n + '@church+back');
    board(E1, EE, end, [up(doorU), up(BW - doorU)], [], { open: true }); board(E2, EE, end, [up(BW - doorU)], [[doorU, 1.3, yf, yf + 6.4]], { open: true });
    const g = S('floor'); g.box('floor', [B.x0 + 0.1, yf - 0.6, bz1 + 0.1], [B.x1 - 0.1, yf, bz0], { keys: { '-b': 'sheath' } }); S('ceil').box('plaster', [B.x0 + RC.d, RC.y, bz1 + 0.3], [B.x1 - RC.d, RC.y + 0.15, zi]);
    const ks = B.rise / (BW / 2 + 0.7);                                     // the ceiling follows the rafters, with a flat strip in the middle: the walls are only six feet high (the eave's height is FIT)
    for (const s of [-1, 1]) { const xo = s > 0 ? B.x1 - 0.4 : B.x0 + 0.4, xi = s > 0 ? B.x1 - RC.d : B.x0 + RC.d, n = V(-s * (RC.y - B.eave + 0.3), -Math.abs(xo - xi), 0).normalize(), q = [V(xo, B.eave - 0.15, bz1 + 0.3), V(xo, B.eave - 0.15, zi), V(xi, RC.y, zi), V(xi, RC.y, bz1 + 0.3)]; S('ceil').quad('plaster', q, [[0, 0], [BL, 0], [BL, 5], [0, 5]], n); S('ceil').quad('sheath', q.map((p) => p.clone().addScaledVector(n, -0.12)), [[0, 0], [BL, 0], [BL, 5], [0, 5]], n.clone().negate()); }
    const dw = wallFrame(B.x0 + t - 0.06, zi, B.x1 - t + 0.06, zi), L = dw.L, rI = RC.d - t + 0.06, top = [[0, yf], [L, yf], [L, B.eave - 0.05], [L - rI, RC.y + 0.08], [rI, RC.y + 0.08], [0, B.eave - 0.05]];     // the wall toward the house, with a closed door
    slab(S('inner'), { front: 'plaster', back: 'plaster', side: 'plaster' }, dw.P, top, { w0: -0.12, w1: 0 }); const dr = S('trim'), P = (u, v, w2) => dw.P(u, v, w2), du = 17;
    bx(dr, P, du - 1.6, du + 1.6, yf, yf + 6.3, 0, 0.08, 'trim'); bx(dr, P, du - 1.25, du + 1.25, yf + 0.02, yf + 6, 0.08, 0.14, 'door');
    gable(G('r_back@church'), 'z', cx, bz1 - 0.8, bz0 + 0.1, BW / 2 + 0.7, B.eave - 0.02, yr, { ridge1: rz });
    // "This he seated with chairs" (REC): how many, and the table, GUESS
    const f = G('f_chairs' + tag), chair = (x, z, s = 1) => { for (const [a, b] of [[-0.62, -0.6], [0.62, -0.6], [-0.62, 0.6], [0.62, 0.6]]) { const bk = b * s > 0; f.box('chair', [x + a - 0.07, yf, z + b - 0.07], [x + a + 0.07, yf + (bk ? 3 : 1.45), z + b + 0.07]); } f.box('seat', [x - 0.68, yf + 1.36, z - 0.66], [x + 0.68, yf + 1.47, z + 0.66]); for (const y of [1.95, 2.4, 2.82]) f.box('chair', [x - 0.6, yf + y, z + s * 0.6 - 0.05], [x + 0.6, yf + y + 0.22, z + s * 0.6 + 0.05]); for (const y of [0.5]) for (const b of [-0.6, 0.6]) f.box('chair', [x - 0.6, yf + y, z + b - 0.04], [x + 0.6, yf + y + 0.1, z + b + 0.04]); };
    for (let r = 0; r < 4; r++) for (const x of [1.6, 3.6, 5.6, 9.6, 11.6, 13.6]) chair(x, bz1 + 16 - r * 3.4, -1);
    const tb = G('f_table' + tag), tx = 7.6, tz = bz0 - 5.2; tb.box('chair', [tx - 1.5, yf + 2.4, tz - 0.95], [tx + 1.5, yf + 2.52, tz + 0.95]); for (const a of [-1.35, 1.35]) for (const b of [-0.8, 0.8]) tb.box('chair', [tx + a - 0.09, yf, tz + b - 0.09], [tx + a + 0.09, yf + 2.4, tz + b + 0.09]); tb.box('leather', [tx - 0.45, yf + 2.52, tz - 0.35], [tx + 0.45, yf + 2.74, tz + 0.35]); tb.box('paper', [tx - 0.4, yf + 2.74, tz - 0.3], [tx + 0.4, yf + 2.78, tz + 0.3]);
  }
  // ---------------- "a stairway on the outside": told two ways. Both stairs' places and steps GUESS
  const flight = (g, x0, x1, z0, z1, y0, y1, n) => {                        // along x, between z0 and z1
    for (let i = 1; i < n; i++) { const a = x0 + (x1 - x0) * (i - 1) / (n - 1), b = x0 + (x1 - x0) * i / (n - 1), y = y0 + (y1 - y0) * i / n; g.box('deck', [Math.min(a, b) - 0.08, y - 0.15, z0], [Math.max(a, b) + 0.08, y, z1]); }
    for (const z of [z0 + 0.06, z1 - 0.06]) g.beam('trim', V(x0, y0 + 0.1, z), V(x1, y1 - 0.45, z), 0.14, 0.85);
  };
  const rail = (g, x0, x1, z, y0, y1) => { g.beam('trim', V(x0, y0 + 3, z), V(x1, y1 + 2.9, z), 0.16, 0.2); for (let i = 0; i <= 3; i++) { const x = x0 + (x1 - x0) * i / 3, y = y0 + (y1 - y0) * i / 3; g.box('trim', [x - 0.11, i === 0 ? G0 - 0.5 : y - 0.4, z - 0.1], [x + 0.11, y + 3.05, z + 0.1]); } };
  { const g = G('s_stair@church+front'), q = D.gal; flight(g, -19.2, q.x0 + 0.1, 0.12, 3.4, G0, q.f1, 14); rail(g, -19.2, q.x0 - 0.15, 3.35, G0, q.f1); }
  const exd = B.x1 - doorU, LZ = [bz1 - 4.2, bz1];
  { const g = G('s_stair@church+back'); g.box('deck', [exd - 2.1, yf - 0.35, LZ[0]], [exd + 2.1, yf - 0.12, LZ[1] - 0.02]); for (const x of [exd - 2, exd + 1.95]) g.box('trim', [x - 0.1, G0 - 0.5, LZ[0]], [x + 0.15, yf - 0.35, LZ[0] + 0.25]); flight(g, exd - 14, exd - 2, LZ[0] + 0.3, LZ[1] - 0.5, G0, yf - 0.12, 15); rail(g, exd - 14, exd - 2.1, LZ[0] + 0.35, G0, yf - 0.12);
    for (const y of [1.5, 2.9]) { g.box('trim', [exd - 2.1, yf + y - 0.1, LZ[0]], [exd + 2.1, yf + y, LZ[0] + 0.12]); g.box('trim', [exd + 2, yf + y - 0.1, LZ[0]], [exd + 2.12, yf + y, LZ[1]]); } for (const x of [exd - 2.05, exd + 2.0]) g.box('trim', [x, yf - 0.3, LZ[0]], [x + 0.12, yf + 3, LZ[0] + 0.14]);
    const EE = wallFrame(B.x1, bz1, B.x0, bz1), leaf = singleLeaf(root, M, EE, doorU - 1.2, yf + 0.04, { W: 2.4, H: 6.22, s: 1, w: 0.3, id: 'door of the church room', angle: 1.5, draw: (g2, W, H) => panelLeaf(g2, W, H, { key: 'door', z: 0.06, panels: [[0.16, 0.45, 0.08, 0.44], [0.55, 0.84, 0.08, 0.44], [0.16, 0.45, 0.54, 0.93], [0.55, 0.84, 0.54, 0.93]] }),
      route: { out: [exd, yf, bz1 - 3], mid: [exd, yf, bz1 + 0.2], in: [exd, yf, bz1 + 2.6] }, hit: (p) => st.period === 'church' && st.stair === 'back' && Math.abs(p.x - exd) < 1.7 && p.z < bz1 + 0.8 && p.z > bz1 - 1 && p.y > yf && p.y < yf + 7 });
    leaf.enabled = () => st.period === 'church' && st.stair === 'back'; leaf.wrapRef = leaf.wrap; doors.push(leaf);
  }

  // ================ round about: the blacksmith shop where the church first met (shop.js); the road (REC: the house fronted west on it)
  const shop = buildShop(G, D.shop, groundAt); { root.add(shop.door.pivot); doors.push(shop.door); }
  {
    const d = G('ground: paths'), strip = (a, b, w) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 8), nx = -(b[1] - a[1]) / L * w / 2, nz = (b[0] - a[0]) / L * w / 2; for (let j = 0; j < n; j++) { const q = [[j / n, -1], [j / n, 1], [(j + 1) / n, 1], [(j + 1) / n, -1]].map(([k, e]) => { const x = a[0] + (b[0] - a[0]) * k + e * nx, z = a[1] + (b[1] - a[1]) * k + e * nz; return V(x, groundAt(x, z) + 0.07, z); }); d.quad('dirt', q, q.map((v) => [v.x, v.z]), Y); } };
    strip([-420, 78], [420, 78], 16); strip([D.mid, 70], [D.mid, 8.2], 5); strip([-22, -18], [-26, -63.6], 3.5); strip([D.mid - 4, 9], [-20, 5], 3.5); strip([-21, 5], [-22, -18], 3.5);
  }

  // ---------------- meshes, ground, switches
  const parts = meshes(geos, M, root);
  for (const [n, o] of Object.entries(parts)) if (/^(y_|ground|f_)/.test(n)) o.userData.noPrint = true;
  parts['ground: paths'].castShadow = false;
  root.add(landWithHoles(M, groundAt, [], { near: 120, cell: 5 }));
  const lamp = (x, y, z, c, i) => { const l = new THREE.PointLight(c, i, 0, 2); l.position.set(x, y, z); root.add(l); return l; };
  const day = [[3.5, -25], [12, -25], [3.5, -36], [12, -36]].map(([x, z]) => lamp(x, yf + 6, z, 0xf6efe2, 17)).concat(shop.lamps.map(([x, y, z, i]) => lamp(x, y, z, 0xf8efdf, i)));
  let inside = false;
  const apply = () => {
    const on = { first: st.period === 'first', church: st.period === 'church', 'church+front': st.period === 'church' && st.stair === 'front', 'church+back': st.period === 'church' && st.stair === 'back', front: st.period === 'church' && st.stair === 'front', back: !(st.period === 'church' && st.stair === 'front') };
    for (const [n, o] of Object.entries(parts)) { const w = n.split('@')[1]; o.visible = (!w || on[w]) && !(n[0] === 'f' && st.furniture !== 'on'); }
    for (const d of doors) if (d.wrap) d.wrap.visible = on['church+back'];
    for (const l of day) l.visible = inside;
  };
  const setFinish = (n, v) => { const was = st[n]; st[n] = v; let also; if (n === 'stair' && v !== was && st.period !== 'church') { st.period = 'church'; also = { period: 'church' }; } apply(); return also; };
  const onMode = (m) => { inside = m === 'in'; apply(); };
  const canStand = (x, z, y) => {
    if (shop.inIt(x, z)) return shop.canStand(x, z);
    if (st.period !== 'church') return null;
    if (doors[0].pivot.rotation.y !== 0 && Math.abs(x - exd) < 0.9 && z > bz1 - 3.6 && z < bz1 + 1.4) return yf;
    if (x < RM.x0 + 0.9 || x > RM.x1 - 0.9 || z < RM.z0 + 0.6 || z > RM.z1 - 0.7) return null;
    if (st.furniture === 'on') { if (Math.abs(x - 7.6) < 2 && Math.abs(z - (bz0 - 5.2)) < 1.4) return null; const zz = z - (bz1 + 16); for (let r = 0; r < 4; r++) if (Math.abs(zz + r * 3.4) < 1.0 && ((x > 0.6 && x < 6.6) || (x > 8.6 && x < 14.6))) return null; }
    return yf;
  };
  // two places can be entered, the church's room and the blacksmith shop: from one to the other the way leads out of the shop's door, or in by it
  const inShop = (p) => shop.inIt(p.x, p.z), rt = shop.door.route, steps = [rt.in, rt.mid, rt.out].map(([x, y, z]) => [x, y + CONFIG.eye, z]);
  const via = (a, b) => { const p = inShop(a), q = inShop(b); return p && q ? shop.via(a, b) : p ? steps : q ? [...steps].reverse() : []; };
  const doorFor = (p) => (inShop(p) ? shop.door.id : st.stair === 'back' ? doors[0].id : false);     // false: no door to open on the way to the church's room (the front stairs end at the porch)
  apply();
  return { root, parts, materials: M, setFinish, onCut: () => {}, onMode, doors, canStand, via, doorFor, floors: [parts['b_upfloor@church'], parts.y_shopfloor], state: st, insideFinish: (p) => (inShop(p) ? {} : { period: 'church' }), noGroundPlane: true, groundAt };
}
