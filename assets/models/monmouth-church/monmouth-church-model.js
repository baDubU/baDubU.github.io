// Monmouth Christian Church, Polk County, Oregon (1877): the 3D model, in code. Outside only.
//
// Units are FEET. x to the right across the front (north, on its first site), y up from the foot of the walls, z out of the front (east);
// the origin is the middle of the front. MAP: the Sanborn fire insurance map of September 1888. FIT: worked out from two photographs of
// the church and one of Campbell Hall, with the map's sizes as the ruler (planning/3d-models/monmouth-church/measure_photos.py and
// measure_campbell_hall.py). PHOTO: seen on them. GUESS: no source. See MODEL-SPEC.md in that folder.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, PLAN, std, meshes, clamp, roundArc, archPoly, archBand } from '../kit.js';
import { gableRoof } from '../frame-church.js';
import { wallFrame, window2, plainHouse, landWithHoles, turned } from '../storeys.js';

export const D = {
  X: 33.2, Z: 52, t: 0.5,                                                   // MAP 33.2 by 51.6; FIT, left free, 33.2 by 52.6
  eave: 17.75, over: 0.6, ridge: 29.9, verge: 0.95, soffit: 16.9,           // FIT
  win: { half: 1.28, v0: 4.3, v1: 12.95 }, zs: [-8.8, -20.4, -32, -43.6],   // FIT (both sides); the north side's front two hidden by a tree
  door: { half: 2.8, v0: 1.2, head: 8.95, transom: 9.3, top: 11.3 },        // FIT
  tower: { half: 4.3, z: -5.1, y: 38.1, roof: 38.9, proj: 1.7, v0: 30.3, v1: 36.2 },   // MAP 8.4 ft square, FIT 8.8; heights FIT
  spire: { r: 3.45, y: 40.1, tip: 69.4, cap: 71.1, ball: 74.5, top: 80 },   // FIT; REC on the map of 1892: "Spire 80'"
  chim: { x: -0.3, z: -14.6, half: 0.5, top: 33.6 },                       // FIT
  back: { half: 13, depth: 16.3, eave: 15.1, ridge: 26.8 },                 // MAP of 1902 and 1913 (12.6 to 13.4; 15.7 to 16.9); heights FIT, loosely: its near corner is in one photograph
  wing: { x: 26.6, z: -57.9, eave: 10.9, ridge: 15.3, win: [20.4, 0.65, 5.7, 8.9] },   // MAP of 1902 and 1913; heights and window FIT (the other photograph)
  hall: { x: -169.9, z0: -114.0, z1: -42.4, d: 37, eave: 32.5, ridge: 57.7, over: 2, verge: 1.5 },                // MAP; heights FIT (Campbell Hall)
  old: { x0: -312.8, x1: -272.2, z0: -99.5, z1: -42, eave: 24, rise: 10, tower: [-295.7, -288.1, -50.4, -42.9], top: 44.9 },   // MAP; heights FIT (the first building)
};
const HX = D.X / 2;
const lot = () => -0.15;                                                    // the lots taken as level: nothing records the ground (GUESS)
export const groundAt = (x, z) => {                                         // the streets lie lower: the map shows steps up from Monmouth Avenue (how much is a GUESS)
  const s = clamp((z - 11) / 5, 0, 1), n = clamp((x - 44) / 10, 0, 1), m = Math.max(s * s * (3 - 2 * s), n * n * (3 - 2 * n)), f = clamp((Math.hypot(x, z) - 420) / 400, 0, 1);
  return lot(x) * (1 - m) - 2.1 * m - 3 * f;
};

export const CONFIG = {
  title: 'Monmouth Christian Church',
  file: 'monmouth-christian-church',
  stl: { scale: 100, header: 'Monmouth Christian Church, Monmouth OR, 1:100, millimetres' },
  eye: 5.25, ground: -0.15, center: [0, 0, -26],
  fov: { out: 42, in: 66 }, exposure: { out: 1.0, in: 1.15 },
  fog: [480, 1600],
  sun: { pos: [70, 95, 105], target: [-10, 12, -24], box: 92, far: 420, mapSize: 2048, intensity: 2.7 },
  orbit: { min: 26, max: 430, polar: 1.53, low: 4.5, box: [[-330, -3, -240], [170, 90, 110]], safe: 34, safeY: 20 },
  inLights: [],
  horizon: { hills: 1.5 },
  trees: { n: 22, rMin: 340, rMax: 520, seed: 61, at: [[-189, -12, 'broad', 0.66], [-234.6, 0.8, 'broad', 0.8], [-150, -106, 'broad', 0.66], [-172, -136, 'broad', 0.7], [46, -78, 'broad', 0.55], [70, 99, 'broad', 0.5], [-90, 100, 'broad', 0.55]] },   // the first three from Campbell Hall's photograph
  layers: { dark: -1, hallDark: -1, door: -1 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: [],
  views: {
    outside: { mode: 'out', pos: [-82, 9, 104], target: [0, 34, -14] },
    front: { mode: 'out', pos: [-3, 6, 128], target: [0, 36, 0] },
    south: { mode: 'out', pos: [-118, 8, 4], target: [0, 33, -22] },
    north: { mode: 'out', pos: [96, 6, 94], target: [2, 32, -16] },
    rear: { mode: 'out', pos: [-58, 12, -142], target: [0, 28, -26] },
    steeple: { mode: 'out', pos: [-44, 50, 52], target: [0, 53, -5] },
    college: { mode: 'out', pos: [-5.1, 5.3, 14.6], target: [-130, 23, -41] },
    above: { mode: 'out', pos: [-120, 250, 250], target: [-130, 0, -50] },
  },
  reveal: { back: 'out:66,15,-14:12,10,-54', college: 'above' },
  hint: {},
};

function makeMaterials(T) {
  return {
    siding: std({ map: T.clapWhite, color: 0xf1f0ea, roughness: 0.8 }),
    sheath: std({ map: T.boards, color: 0xb9a68c, roughness: 0.95 }),
    trim: std({ color: 0xf2f0ea, roughness: 0.65 }),
    door: std({ color: 0x3b3a34, roughness: 0.55 }),                        // dark in both photographs; the colour GUESS
    knob: std({ color: 0x8a7a4a, roughness: 0.35, metalness: 0.6 }),
    dark: std({ color: 0x272d31, roughness: 0.35 }),
    under: std({ color: 0x201f1d, roughness: 1 }),
    roofTop: std({ map: T.shingles, color: 0xa39b8f, roughness: 0.97 }),
    roofEdge: std({ color: 0x8d8578, roughness: 0.95 }),
    spire: std({ map: T.shingles, color: 0x9ba3aa, roughness: 0.95 }),
    chim: std({ map: T.brickRedRun, color: 0xa88d80, roughness: 0.95 }),
    soot: std({ color: 0x1b1816, roughness: 1 }),
    iron: std({ color: 0x2b2926, roughness: 0.5, metalness: 0.5 }),
    walk: std({ map: T.boardsGrey, color: 0xd4cdbf, roughness: 0.95 }),
    glass: std({ color: 0xbdd0d6, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    hallBrick: std({ map: T.brickRedRun, color: 0x9d8072, roughness: 0.95 }),
    hallDark: std({ map: T.brickRedRun, color: 0x6a5850, roughness: 0.95 }),
    yardWall: std({ map: T.clapWhite, color: 0xdcd8cc, roughness: 0.85 }),
    yardRoof: std({ map: T.shingles, color: 0x9d958a, roughness: 0.97 }),
    dirt: std({ map: T.earth, color: 0xfff0d6, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -12 }),   // lies on the grass, even from far off
    grass: std({ map: T.grass, roughness: 1 }),
  };
}

// a pointed arch: half wide at the spring line, rising h to its point
const pointArc = (a, spring, h, n = 12) => {
  const c = (a * a - h * h) / (2 * a), R = a - c, e = Math.atan2(h, -c), r = Array.from({ length: n + 1 }, (_, i) => [c + R * Math.cos(e * i / n), spring + R * Math.sin(e * i / n)]);
  return [...r, ...r.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
};

export function build(T) {
  const M = makeMaterials(T);
  const root = new THREE.Group(); root.name = 'Monmouth';
  const geos = {}, G = (n) => geos[n] || (geos[n] = new Geo()), S = (p, tag = '') => (n) => G(p + n + tag);
  // parts: m_ the church, r_ its roof and steeple, y_ round about; after an @, the switch setting they belong to
  const st = { back: 'off', college: 'on' };
  const bx = (g, P, a, b, c, d, w0, w1, k = 'trim') => slab(g, { front: k }, P, rect(Math.min(a, b), Math.max(a, b), c, d), { w0, w1 });
  const W = { f: wallFrame(-HX, 0, HX, 0), n: wallFrame(HX, 0, HX, -D.Z), b: wallFrame(HX, -D.Z, -HX, -D.Z), s: wallFrame(-HX, -D.Z, -HX, 0) };

  // ---------------- the roof: a plain gable at both ends. (The map of 1892 draws slanting lines at the back as at the front; the photographs show a gable at the front and the same edge at the back)
  const roof = turned(S('r_'), new THREE.Matrix4().makeTranslation(0, 0, -D.Z / 2), (Gx) => gableRoof(Gx, { LX: HX, LZ: D.Z / 2, eave: HX + D.over, yEave: D.eave, yRidge: D.ridge, verge: D.verge, soffit: D.soffit, ret: 0.6, rake: 0.5 }));

  // ---------------- walls: lap boards, corner boards, four tall windows a side, two panes over two
  for (const k of 'fnbs') {
    const { P, L } = W[k], long = k === 'n' || k === 's', g = G('m_walls'), tr = G('m_trim'), w = D.win, d = D.door;
    const us = long ? D.zs.map((z) => (k === 's' ? z + D.Z : -z)) : [], holes = us.map((u) => rect(u - w.half, u + w.half, w.v0, w.v1)), m = L / 2;
    if (k === 'f') holes.push(rect(m - d.half, m + d.half, d.v0, d.top));
    const edge = long ? rect(0, L, -0.9, D.soffit + 0.3) : [[0, -0.9], [L, -0.9], [L, roof.under(HX)], [m, roof.under(0)], [0, roof.under(HX)]];
    slab(g, { front: 'siding', back: 'sheath', side: 'siding', hole: 'trim' }, P, edge, { holes, w0: 0, w1: D.t });
    for (const [a, b] of [[-0.06, 0.42], [L - 0.42, L + 0.06]]) bx(tr, P, a, b, -0.9, D.soffit - 0.1, -0.06, 0);
    for (const u of us) {
      window2(S('m_'), P, u, 0.3, { half: w.half, v0: w.v0, v1: w.v1, cols: 2, rows: 1, casing: 0.42, cap: 0.2, sill: 0.2, inside: false });
      slab(G('m_dark'), { front: 'under' }, P, rect(u - w.half, u + w.half, w.v0, w.v1), { w0: 0.34, w1: D.t });
    }
    if (k === 'f') {                                                       // double doors under a window of two panes
      const b = (a0, a1, c0, c1, w0, w1, key) => bx(tr, P, m + a0, m + a1, c0, c1, w0, w1, key);
      for (const s of [-1, 1]) b(s * d.half, s * (d.half + 0.45), d.v0 - 0.1, d.top + 0.45, -0.09, 0);
      b(-d.half, d.half, d.top, d.top + 0.45, -0.09, 0); b(-d.half - 0.85, d.half + 0.85, d.top + 0.45, d.top + 0.75, -0.34, 0); b(-d.half - 0.7, d.half + 0.7, d.top + 0.3, d.top + 0.45, -0.2, 0);
      b(-d.half, d.half, d.head, d.transom, -0.02, 0.3); b(-0.05, 0.05, d.transom, d.top, 0.14, 0.24); b(-d.half - 0.2, d.half + 0.2, d.v0 - 0.2, d.v0, -0.3, 0.3);
      slab(G('m_glass'), { front: 'glass' }, P, rect(m - d.half, m + d.half, d.transom, d.top), { w0: 0.18, w1: 0.19, back: false, sides: false }); slab(G('m_dark'), { front: 'under' }, P, rect(m - d.half, m + d.half, d.v0, d.top), { w0: 0.34, w1: D.t });
      const g2 = G('m_doors');
      for (const s of [-1, 1]) {
        const at = (p, q) => [m + s * p * d.half, m + s * q * d.half]; bx(g2, P, ...at(0.006, 0.994), d.v0 + 0.02, d.head - 0.02, 0.1, 0.24, 'door');
        for (const [p, q] of [[0.02, 0.16], [0.84, 0.98]]) bx(g2, P, ...at(p, q), d.v0 + 0.02, d.head - 0.02, 0.05, 0.1, 'door'); for (const [c0, c1] of [[0, 0.1], [0.42, 0.5], [0.92, 1]]) { const H = d.head - d.v0 - 0.04; bx(g2, P, ...at(0.16, 0.84), d.v0 + 0.02 + c0 * H, d.v0 + 0.02 + c1 * H, 0.05, 0.1, 'door'); }
      }
      g2.addBuffer('knob', new THREE.SphereGeometry(0.1, 12, 8), new THREE.Matrix4().setPosition(P(m + 0.3, d.v0 + 3, -0.02)));
      // a low boarded platform along the front, longer to the north (PHOTO); the step is a GUESS
      const p = G('m_platform'); p.box('walk', [-6, -0.9, 0.02], [HX + 5, 0.32, 4.6]); p.box('walk', [-3.4, 0.32, 0.02], [3.4, 0.74, 2.2]);
    }
  }

  // ---------------- the steeple: a square tower astride the ridge, a wide flaring cornice, an eight-sided spire with light strips on its corners
  {
    const q = D.tower, s = D.spire, h = q.half, z0 = q.z, g = G('r_tower'), tr = G('r_towertrim'), o = h + q.proj;
    const F = [wallFrame(-h, z0 + h, h, z0 + h), wallFrame(h, z0 + h, h, z0 - h), wallFrame(h, z0 - h, -h, z0 - h), wallFrame(-h, z0 - h, -h, z0 + h)];
    F.forEach((f, i) => {
      const { P, L } = f, m = L / 2, side = i % 2 === 1, a = 1.2, arc = roundArc(a, q.v1 - a, 14), sh = (pts) => pts.map(([x, y]) => [x + m, y]), hole = sh(archPoly(arc, a, q.v0));
      slab(g, { front: 'siding', back: 'sheath', hole: 'trim' }, P, rect(0, L, 23.4, q.y), { holes: side ? [hole] : [], w0: 0, w1: D.t });
      for (const [u0, u1] of [[-0.05, 0.38], [L - 0.38, L + 0.05]]) bx(tr, P, u0, u1, 23.4, q.y - 0.2, -0.06, 0);
      if (side) {                                                          // open north and south: daylight shows through (PHOTO)
        slab(tr, { front: 'trim' }, P, sh(rect(-a - 0.5, a + 0.5, q.v0 - 0.02, q.v1 + 0.4)), { holes: [hole], w0: -0.08, w1: 0 });
        bx(tr, P, m - a - 0.7, m + a + 0.7, q.v1 + 0.4, q.v1 + 0.6, -0.22, 0); bx(tr, P, m - a - 0.65, m + a + 0.65, q.v0 - 0.25, q.v0, -0.22, 0.35);
      } else {                                                             // closed with boards, front (PHOTO) and back (GUESS)
        bx(tr, P, m - 1.75, m + 1.75, q.v0 - 0.2, q.v1 + 0.2, -0.05, 0); for (let k = 0; k < 6; k++) bx(tr, P, m - 1.45 + k * 0.49, m - 1.02 + k * 0.49, q.v0 + 0.1, q.v1 - 0.1, -0.09, -0.05);
        bx(tr, P, m - 2.1, m + 2.1, q.v1 + 0.5, q.v1 + 0.7, -0.22, 0); bx(tr, P, m - 1.9, m + 1.9, q.v0 - 0.42, q.v0 - 0.2, -0.18, 0);
      }
      bx(tr, P, -0.1, L + 0.1, q.y - 0.75, q.y - 0.2, -0.1, 0);
    });
    const R = (x, z, y) => V(x, y, z0 + z), sq = (r) => rect(-r, r, -r, r);
    slab(tr, { front: 'trim' }, R, sq(o - 0.14), { w0: q.y - 0.2, w1: q.y - 0.02 }); slab(tr, { front: 'trim' }, R, sq(o), { w0: q.y - 0.02, w1: q.roof - 0.12 }); slab(tr, { front: 'roofEdge' }, R, sq(o + 0.12), { w0: q.roof - 0.12, w1: q.roof });
    const c8 = Math.SQRT2 - 1, oct = (r) => [[-c8, 1], [c8, 1], [1, c8], [1, -c8], [c8, -1], [-c8, -1], [-1, -c8], [-1, c8]].map(([a, b]) => [a * r, b * r]);
    const loft = (gg, key, A, B, ya, yb, only = () => true) => A.forEach((p, i) => {
      if (!only(i)) return;
      const j = (i + 1) % A.length, e = [R(...p, ya), R(...A[j], ya), R(...B[j], yb), R(...B[i], yb)], n = e[1].clone().sub(e[0]).cross(e[3].clone().sub(e[0]).lengthSq() > 1e-9 ? e[3].clone().sub(e[0]) : e[2].clone().sub(e[0])).normalize();
      const mid = e[0].clone().add(e[1]).multiplyScalar(0.5); if (n.dot(V(mid.x, 0, mid.z - z0)) < 0) n.negate();
      const La = e[0].distanceTo(e[1]), Lb = e[3].distanceTo(e[2]), H = mid.distanceTo(e[2].clone().add(e[3]).multiplyScalar(0.5)); if (La > 1e-4 || Lb > 1e-4) gg.quad(key, e, [[-La / 2 + i * 3, 0], [La / 2 + i * 3, 0], [Lb / 2 + i * 3, H], [-Lb / 2 + i * 3, H]], n);
    });
    const B8 = oct(s.r), e2 = o + 0.1, base = [[-c8 * s.r, e2], [c8 * s.r, e2], [e2, c8 * s.r], [e2, -c8 * s.r], [c8 * s.r, -e2], [-c8 * s.r, -e2], [-e2, -c8 * s.r], [-e2, c8 * s.r]];
    loft(g, 'roofTop', base, B8, q.roof - 0.02, s.y + 0.1, (i) => i % 2 === 0);          // its four sides; the corners are drawn next
    for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {           // the four corners of the skirt roof
      const p = [R(a * e2, b * e2, q.roof - 0.02), R(a * e2, b * c8 * s.r, q.roof - 0.02), R(a * s.r, b * c8 * s.r, s.y + 0.1), R(a * c8 * s.r, b * s.r, s.y + 0.1), R(a * c8 * s.r, b * e2, q.roof - 0.02)];
      for (const t3 of [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) { const [x, y, z] = t3.map((i) => p[i]), n = y.clone().sub(x).cross(z.clone().sub(x)).normalize(); if (n.y < 0) n.negate(); g.tri('roofTop', [x, y, z], [x, y, z].map((v) => [v.x, v.z]), n); }
    }
    const top8 = oct(0.45), sp = G('r_spire'); loft(sp, 'spire', B8, top8, s.y, s.tip - 0.4);
    B8.forEach((p, i) => { const a = R(...p, s.y), b = R(...top8[i], s.tip - 0.4), n = V(p[0], 0, p[1]).normalize(); sp.beam('trim', a, b, 0.24, 0.06, { up: n }); });
    const lathe = (key, pts) => sp.addBuffer(key, new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 20), new THREE.Matrix4().makeTranslation(0, 0, z0));
    lathe('trim', [[0.48, s.tip - 0.5], [0.42, s.tip + 0.7], [0.5, s.cap - 0.7]]);
    lathe('iron', [[0.45, s.cap - 0.75], [0.95, s.cap - 0.1], [0.98, s.cap + 0.15], [0.55, s.cap + 0.4], [0.3, s.cap + 1.1], [0.1, s.cap + 2.2], [0.07, s.ball - 0.45]]);
    sp.addBuffer('iron', new THREE.SphereGeometry(0.5, 16, 12), new THREE.Matrix4().makeTranslation(0, s.ball, z0)); sp.addBuffer('iron', new THREE.CylinderGeometry(0.05, 0.07, s.top - s.ball, 8), new THREE.Matrix4().makeTranslation(0, (s.top + s.ball) / 2, z0));
    const y = s.top - 1.3; sp.beam('iron', V(-1.5, y, z0), V(1.6, y, z0), 0.1, 0.1); slab(sp, { front: 'iron' }, (x, v, w) => V(x, v, z0 + w), [[1.5, y - 0.3], [2.4, y], [1.5, y + 0.3]], { w0: -0.04, w1: 0.04 }); slab(sp, { front: 'iron' }, (x, v, w) => V(x, v, z0 + w), [[-2.1, y - 0.42], [-1.2, y - 0.08], [-1.2, y + 0.08], [-2.1, y + 0.42], [-1.8, y]], { w0: -0.04, w1: 0.04 });
  }
  {
    const c = D.chim, g = G('r_chimney'), b = (r, y0, y1, k = 'chim') => g.box(k, [c.x - r, y0, c.z - r], [c.x + r, y1, c.z + r]);
    b(c.half, D.ridge - 2.2, c.top - 0.7); b(c.half + 0.12, c.top - 0.7, c.top - 0.3); b(c.half, c.top - 0.3, c.top); b(c.half - 0.25, c.top - 0.03, c.top + 0.02, 'soot');
  }

  // ---------------- the room at the back: not on the maps of 1888 and 1892, but on those of 1902 and 1913, with the church on its second site; a corner of it in each photograph
  {
    const q = D.back, z1 = -D.Z - q.depth, g = G('m_back@added'), gr = G('r_back@added'), tr = G('m_backtrim@added');
    const F = [wallFrame(q.half, -D.Z, q.half, z1), wallFrame(q.half, z1, -q.half, z1), wallFrame(-q.half, z1, -q.half, -D.Z)], k = (q.ridge - q.eave) / q.half;
    F.forEach((f, i) => {
      const { P, L } = f, us = i === 1 ? [7, L - 7] : [], holes = us.map((u) => rect(u - 1.28, u + 1.28, 4.3, 10));
      slab(g, { front: 'siding', back: 'sheath', side: 'siding', hole: 'trim' }, P, i === 1 ? [[0, -0.9], [L, -0.9], [L, q.eave], [L / 2, q.ridge - 0.2], [0, q.eave]] : rect(0, L, -0.9, q.eave), { holes, w0: 0, w1: D.t });
      for (const [a, b] of [[-0.06, 0.42], [L - 0.42, L + 0.06]]) if (i === 1 || (i === 0) === (a > 1)) bx(tr, P, a, b, -0.9, q.eave - 0.3, -0.06, 0);
      for (const u of us) { window2((n) => G('m_back' + n + '@added'), P, u, 0.3, { half: 1.28, v0: 4.3, v1: 10, cols: 2, rows: 1, casing: 0.42, cap: 0.2, sill: 0.2, inside: false }); slab(g, { front: 'under' }, P, rect(u - 1.28, u + 1.28, 4.3, 10), { w0: 0.34, w1: D.t }); }
    });
    for (const s of [-1, 1]) {
      const n = V(s * k, 1, 0).normalize(), hw = q.half + 0.9, ye = q.ridge - k * hw + 0.1, e = [V(s * hw, ye, z1 - 0.9), V(s * hw, ye, -D.Z), V(0, q.ridge + 0.1, -D.Z), V(0, q.ridge + 0.1, z1 - 0.9)], sl = Math.hypot(hw, q.ridge - ye), uv = [[0, 0], [q.depth + 0.9, 0], [q.depth + 0.9, sl], [0, sl]];
      gr.quad('roofTop', e, uv, n); gr.quad('sheath', e.map((p) => p.clone().addScaledVector(n, -0.2)), uv, n.clone().negate()); gr.beam('trim', e[0].clone().addScaledVector(n, -0.32), e[3].clone().addScaledVector(n, -0.32), 0.14, 0.5, { up: n }); gr.box('trim', [Math.min(s * hw, s * (hw - 0.14)), ye - 0.5, z1 - 0.9], [Math.max(s * hw, s * (hw - 0.14)), ye - 0.03, -D.Z]);
    }
    // the low wing on the right at the very back (MAP of 1902 and 1913), its roof and one small window in the second photograph; its end and back left plain (GUESS)
    {
      const w = D.wing, zm = (w.z + z1) / 2, wk = (w.ridge - w.eave) / (w.z - zm), [wx, wh, a0, a1] = w.win, kk = { front: 'siding', back: 'sheath', side: 'siding', hole: 'trim' };
      const A = wallFrame(q.half, w.z, w.x, w.z), E = wallFrame(w.x, w.z, w.x, z1), B = wallFrame(w.x, z1, q.half, z1), u = wx - q.half;
      slab(g, kk, A.P, rect(0, A.L, -0.9, w.eave), { holes: [rect(u - wh, u + wh, a0, a1)], w0: 0, w1: D.t }); slab(g, kk, B.P, rect(0, B.L, -0.9, w.eave), { w0: 0, w1: D.t });
      slab(g, kk, E.P, [[0, -0.9], [E.L, -0.9], [E.L, w.eave], [E.L / 2, w.ridge - 0.2], [0, w.eave]], { w0: 0, w1: D.t });
      window2((n) => G('m_back' + n + '@added'), A.P, u, 0.3, { half: wh, v0: a0, v1: a1, cols: 1, rows: 1, casing: 0.3, cap: 0.1, sill: 0.15, inside: false }); slab(g, { front: 'under' }, A.P, rect(u - wh, u + wh, a0, a1), { w0: 0.34, w1: D.t });
      for (const [P, a, b] of [[A.P, A.L - 0.36, A.L + 0.06], [E.P, -0.06, 0.36], [E.P, E.L - 0.36, E.L + 0.06], [B.P, -0.06, 0.36]]) bx(tr, P, a, b, -0.9, w.eave - 0.2, -0.06, 0);
      for (const s of [-1, 1]) {
        const n = V(0, 1, s * wk).normalize(), hd = w.z - zm + 0.7, ye = w.ridge - wk * hd + 0.1, x0 = q.half - 0.3, x1 = w.x + 0.7, e = [V(x0, ye, zm + s * hd), V(x1, ye, zm + s * hd), V(x1, w.ridge + 0.1, zm), V(x0, w.ridge + 0.1, zm)], sl = Math.hypot(hd, w.ridge + 0.1 - ye), uv = [[0, 0], [x1 - x0, 0], [x1 - x0, sl], [0, sl]];
        gr.quad('roofTop', e, uv, n); gr.quad('sheath', e.map((v) => v.clone().addScaledVector(n, -0.2)), uv, n.clone().negate()); gr.beam('trim', e[1].clone().addScaledVector(n, -0.28), e[2].clone().addScaledVector(n, -0.28), 0.14, 0.42, { up: n }); gr.box('trim', [x0, ye - 0.4, Math.min(zm + s * hd, zm + s * (hd - 0.14))], [x1, ye - 0.03, Math.max(zm + s * hd, zm + s * (hd - 0.14))]);
      }
    }
    // a step and a rail in the corner on the left side (PHOTO, small and unclear)
    const p = G('m_backstep@added'), x = -q.half; p.box('walk', [x - 3.2, -0.9, -D.Z - 8], [x, 0.9, -D.Z - 1]); p.box('walk', [x - 3.2, -0.9, -D.Z - 9.2], [x, 0.3, -D.Z - 8]); for (const z of [-D.Z - 8, -D.Z - 1.2]) p.box('trim', [x - 3.2, 0.9, z - 0.1], [x - 3.0, 3.6, z + 0.1]); p.beam('trim', V(x - 3.1, 3.6, -D.Z - 8), V(x - 3.1, 3.6, -D.Z - 1), 0.14, 0.2);
  }

  // ---------------- round about, all from the map of 1888: two streets, the board walk with its white railing, the college to the south, a house to the north
  {
    const d = G('y_streets'), strip = (x0, x1, z0, z1) => {
      const cuts = (a, b, at) => [a, ...at.filter((q) => q > a && q < b), b], xs = cuts(x0, x1, [-420, -135, -80, -25, 54, 96, 420]), zs = cuts(z0, z1, [-420, -100, 11, 16, 80, 420]);
      for (let i = 1; i < xs.length; i++) for (let j = 1; j < zs.length; j++) { const q = [[xs[i - 1], zs[j - 1]], [xs[i - 1], zs[j]], [xs[i], zs[j]], [xs[i], zs[j - 1]]]; d.quad('dirt', q.map(([x, zz]) => V(x, groundAt(x, zz) + 0.07, zz)), q, Y); }
    };
    strip(-420, 420, 20, 74); strip(59, 90, -420, 20);
    const w = G('y_walk'), r = G('y_rail'), X0 = -330, X1 = 42;
    for (let x = X0; x < X1; x += 0.95) { const y = lot(x) + 0.25; w.box('walk', [x, y - 0.14, 5.9], [x + 0.87, y, 10.9]); }
    for (const x of [-298, -18]) { const y = lot(x); r.box('trim', [x - 0.16, y - 0.6, 5.2], [x + 0.16, y + 3.5, 5.52]); }   // the posts at the ends of its two lengths
    for (let x = X0; x < -24; x += 8) { const y = lot(x), y2 = lot(x + 8); if (x > -301 && x < -283) continue; r.box('trim', [x - 0.16, y - 0.6, 5.2], [x + 0.16, y + 3.5, 5.52]); for (const h of [1.2, 2.3]) r.beam('trim', V(x, y + h, 5.6), V(x + 8, y2 + h, 5.6), 0.1, 0.42); r.beam('trim', V(x, y + 3.5, 5.4), V(x + 8, y2 + 3.5, 5.4), 0.5, 0.12, { up: Y }); }
    plainHouse(G('y_house'), [111.5, 150.7, -37.3, -8.5], { y: -1, ground: -2.4, eave: 10, rise: 6, axis: 'x', wins: 4, ends: 2, door: 'x0' });
  }
  {                                                                        // Campbell Hall of 1871-72: its front faced north, toward the church
    const h = D.hall, tag = '@college', y = lot(h.x), g = G('y_hall' + tag), tr = G('y_halltrim' + tag), rf = G('y_hallroof' + tag), L = h.z1 - h.z0, zc = (h.z0 + h.z1) / 2, yy = (v) => y + v;
    const Fr = wallFrame(h.x, h.z1, h.x, h.z0), Ea = wallFrame(h.x - h.d, h.z1, h.x, h.z1), Ba = wallFrame(h.x - h.d, h.z0, h.x - h.d, h.z1), We = wallFrame(h.x, h.z0, h.x - h.d, h.z0), Pq = (f) => (u, v, w) => f.P(u, yy(v), w);
    const at = (pts, u) => pts.map(([a, b]) => [a + u, b]), k = (h.ridge - h.eave) / (h.d / 2 + h.over), gy = 51.6, gh = 11.75, under = (a) => h.ridge - 0.5 - k * Math.abs(a);
    const pointed = (P, u, a, v0, spring, rise, n) => {                    // a pointed window of n lights: dark glass, white frame and tracery
      const arc = pointArc(a, spring, rise), ia = pointArc(a - 0.28, spring, rise - 0.3), b = a / n;
      slab(tr, { front: 'dark' }, P, at(archPoly(arc, a, v0), u), { w0: -0.02, w1: 0.1 }); slab(tr, { front: 'trim' }, P, at(archBand(arc, ia, a, a - 0.28, v0, true), u), { w0: -0.16, w1: 0 }); bx(tr, P, u - a - 0.15, u + a + 0.15, v0 - 0.35, v0, -0.3, 0);
      for (let i = 1; i < n; i++) bx(tr, P, u - a + 2 * i * b - 0.13, u - a + 2 * i * b + 0.13, v0, spring + 0.1, -0.14, 0);
      return (o, sp, hh) => slab(tr, { front: 'trim' }, P, at(archBand(pointArc(b, sp, hh), pointArc(b - 0.2, sp, hh - 0.25), b, b - 0.2, sp, false), u + o), { w0: -0.13, w1: 0 });
    };
    const low = (P, u, a = 3.3) => { bx(tr, P, u - a, u + a, 5, 13.1, -0.04, 0.1, 'dark'); for (const [c0, c1, d0, d1] of [[-a, -a + 0.28, 5, 13.1], [a - 0.28, a, 5, 13.1], [-a, a, 12.8, 13.1], [-0.16, 0.16, 5, 13.1]]) bx(tr, P, u + c0, u + c1, d0, d1, -0.16, 0); bx(tr, P, u - a, u + a, 9.1, 9.25, -0.1, 0); bx(tr, P, u - a - 0.15, u + a + 0.15, 4.65, 5, -0.3, 0); };
    for (const f of [Fr, Ba]) {
      const P = Pq(f), m = f.L / 2;
      slab(g, { front: 'hallBrick', back: 'under' }, P, [[0, -3], [f.L, -3], [f.L, h.eave], [m + gh - 1.2, h.eave], [m, gy - 1.6], [m - gh + 1.2, h.eave], [0, h.eave]], { w0: 0, w1: 1 });
      for (const u of [-27, -13.4, 13.4, 27]) { const put = pointed(P, m + u, 3.3, 18.9, 26.4, 3.9, 2); for (const o of [-1.65, 1.65]) put(o, 26.4, 2.7); low(P, m + u); bx(tr, P, m + u - 3.2, m + u + 3.2, 24, 24.14, -0.08, 0); }
      const put = pointed(P, m, 4.85, 18.9, 38.2, 6.2, 3); bx(tr, P, m - 4.8, m + 4.8, 32.6, 35.8, -0.12, 0); for (const o of [-3.23, 0, 3.23]) { put(o, 38.2, 3.4); slab(tr, { front: 'trim' }, P, at(archBand(pointArc(1.6, 29.6, 2.6), pointArc(1.4, 29.6, 2.3), 1.6, 1.4, 29.6, false), m + o), { w0: -0.13, w1: 0 }); slab(tr, { front: 'trim' }, P, at([[1.6, 32.7], [-1.6, 32.7], ...pointArc(1.6, 29.6, 2.6).reverse()], m + o), { w0: -0.12, w1: 0 }); }
      if (f === Fr) {                                                      // the doorway: double doors, side lights, pilasters, a low brick arch
        bx(tr, P, m - 4.66, m + 4.66, 0.4, 11, -0.03, 0.1, 'dark'); for (const s of [-1, 1]) { bx(tr, P, m + s * 4.66, m + s * 4.1, 0.4, 11, -0.3, 0); bx(tr, P, m + s * 2.75, m + s * 2.35, 0.4, 11, -0.2, 0); bx(tr, P, m + s * 2.75, m + s * 4.1, 0.4, 3.4, -0.12, 0); } bx(tr, P, m - 2.35, m + 2.35, 0.4, 10.5, -0.1, 0, 'door'); bx(tr, P, m - 0.03, m + 0.03, 0.4, 10.5, -0.13, 0, 'dark'); bx(tr, P, m - 4.95, m + 4.95, 11, 11.6, -0.4, 0);
        for (let i = 0; i < 4; i++) g.box('walk', [h.x, yy(-0.8), zc - 4.4 - i * 0.2], [h.x + 2.8 + i * 1.1, yy(0.4 - i * 0.38), zc + 4.4 + i * 0.2]);
      } else low(P, m, 3.3);
      for (const s of [-1, 1]) {                                           // the cross gable's roof runs back into the main one
        const X = f === Fr ? 1 : -1, zf = h.x - h.d / 2, Q = (u, v, w) => V(zf + X * w, yy(v), zc + u), a = Q(s * gh, h.eave, h.d / 2 + h.over), b = Q(0, gy, h.d / 2 + h.over), c = Q(0, gy, (h.ridge - gy) / k), n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); if (n.y < 0) n.negate();
        rf.tri('yardRoof', [a, b, c].map((p) => p.addScaledVector(Y, 0.06)), [[0, 0], [0, 22], [15, 22]], n); tr.beam('trim', a.clone().addScaledVector(n, -0.4), b.clone().addScaledVector(n, -0.4), 0.2, 0.9, { up: n }); tr.beam('trim', a.clone().addScaledVector(n, -0.9).add(V(-X * 0.9, 0, 0)), b.clone().addScaledVector(n, -0.9).add(V(-X * 0.9, 0, 0)), 1.6, 0.16, { up: n });
      }
    }
    for (const f of [Ea, We]) {                                            // the ends: a great window from the second floor into the gable, dark strips beside it (PHOTO, the east end)
      const P = Pq(f), m = f.L / 2; slab(g, { front: 'hallBrick', back: 'under' }, P, [[0, -3], [f.L, -3], [f.L, under(m)], [m, under(0)], [0, under(m)]], { w0: 0, w1: 1 });
      for (const s of [-1, 1]) slab(g, { front: 'hallDark' }, P, [[m + s * 5.6, -1], [m + s * 7.9, -1], [m + s * 7.9, under(7.9) - 2.2], [m + s * 5.6, under(5.6) - 2.2]].sort(() => 0), { w0: -0.03, w1: 0.02 });
      const put = pointed(P, m, 4.6, 18.9, 37.6, 7, 3); bx(tr, P, m - 4.5, m + 4.5, 31.6, 35, -0.12, 0); for (const o of [-3.06, 0, 3.06]) put(o, 37.6, 3.2); low(P, m, 3.0);
    }
    for (const s of [-1, 1]) {
      const x0 = h.x - h.d / 2, hw = h.d / 2 + h.over, n = V(s * k, 1, 0).normalize(), za = h.z0 - h.verge, zb = h.z1 + h.verge, e = [V(x0 + s * hw, yy(h.eave), za), V(x0 + s * hw, yy(h.eave), zb), V(x0, yy(h.ridge), zb), V(x0, yy(h.ridge), za)], sl = Math.hypot(hw, h.ridge - h.eave), uv = [[za, 0], [zb, 0], [zb, sl], [za, sl]];
      rf.quad('yardRoof', e, uv, n); rf.quad('sheath', e.map((p) => p.clone().addScaledVector(n, -0.25)), uv, n.clone().negate()); tr.box('trim', [Math.min(x0 + s * (hw - 0.2), x0 + s * hw), yy(h.eave - 0.75), za], [Math.max(x0 + s * (hw - 0.2), x0 + s * hw), yy(h.eave - 0.03), zc - gh]); tr.box('trim', [Math.min(x0 + s * (hw - 0.2), x0 + s * hw), yy(h.eave - 0.75), zc + gh], [Math.max(x0 + s * (hw - 0.2), x0 + s * hw), yy(h.eave - 0.03), zb]);
      tr.box('trim', [Math.min(x0 + s * (h.d / 2), x0 + s * hw), yy(h.eave - 0.75), za + 0.1], [Math.max(x0 + s * (h.d / 2), x0 + s * hw), yy(h.eave - 0.6), zc - gh]); tr.box('trim', [Math.min(x0 + s * (h.d / 2), x0 + s * hw), yy(h.eave - 0.75), zc + gh], [Math.max(x0 + s * (h.d / 2), x0 + s * hw), yy(h.eave - 0.6), zb - 0.1]);
      for (const z of [za, zb]) tr.beam('trim', V(x0 + s * hw, yy(h.eave), z).addScaledVector(n, -0.5), V(x0, yy(h.ridge), z).addScaledVector(n, -0.5), 0.2, 1, { up: n });
      const zz = s > 0 ? h.z1 + 0.2 : h.z0 - 0.2; g.box('hallDark', [x0 - 1, yy(h.ridge - 3), zz - 1.9], [x0 + 1, yy(62.4), zz + 0.1]); g.box('hallDark', [x0 - 1.25, yy(62.4), zz - 2.15], [x0 + 1.25, yy(63.2), zz + 0.35]);
    }
    g.box('hallDark', [h.x - h.d / 2 - 0.6, yy(h.ridge - 1.5), zc - 0.6], [h.x - h.d / 2 + 0.6, yy(62.8), zc + 0.6]);
    // the first college building of the 1850s, where the church met until it had a house, with its bell tower; the covered walk; two sheds
    const o = D.old, g2 = G('y_old' + tag), t2 = G('y_oldtrim' + tag), [tx0, tx1, tz0, tz1] = o.tower;
    plainHouse(g2, [o.x0, o.x1, o.z0, o.z1], { y, ground: y - 0.6, eave: o.eave, rise: o.rise, axis: 'z', wins: 5, ends: 3, stories: 2, win: [4.9, 9.7], door: 'z1' });
    for (const f of [wallFrame(tx0, tz1, tx1, tz1), wallFrame(tx1, tz1, tx1, tz0), wallFrame(tx1, tz0, tx0, tz0), wallFrame(tx0, tz0, tx0, tz1)]) { const P = Pq(f), m = f.L / 2, a = 0.95, hole = at(archPoly(roundArc(a, 40.6, 12), a, 37.6), m); slab(g2, { front: 'yardWall', back: 'sheath', hole: 'trim' }, P, rect(0, f.L, 25, o.top - 0.6), { holes: [hole], w0: 0, w1: 0.3 }); bx(t2, P, -0.35, f.L + 0.35, o.top - 1, o.top - 0.5, -0.35, 0.2); bx(t2, P, -0.55, f.L + 0.55, o.top - 0.5, o.top, -0.55, 0.2); for (const [a0, a1] of [[0, 0.35], [f.L - 0.35, f.L]]) bx(t2, P, a0, a1, 33, o.top - 1, -0.05, 0); }
    g2.box('yardRoof', [tx0, yy(o.top - 0.35), tz0], [tx1, yy(o.top - 0.15), tz1]);
    const cw = G('y_covered' + tag); cw.box('walk', [o.x1, y - 0.2, -83.8], [h.x - h.d, y + 0.25, -77]); for (const z of [-84.4, -76.4]) for (let x = o.x1 + 1; x < h.x - h.d; x += 9) cw.box('trim', [x - 0.15, y, z + (z < -80 ? 0.3 : -0.3) - 0.15], [x + 0.15, yy(8), z + (z < -80 ? 0.3 : -0.3) + 0.15]);
    for (const s of [-1, 1]) { const n = V(0, 4, s * 2).normalize(), e = [V(o.x1, yy(7.9), -80.4 + s * 4.4), V(h.x - h.d, yy(7.9), -80.4 + s * 4.4), V(h.x - h.d, yy(10), -80.4), V(o.x1, yy(10), -80.4)]; cw.quad('yardRoof', e, [[0, 0], [66, 0], [66, 5], [0, 5]], n); cw.quad('sheath', e.map((p) => p.clone().add(V(0, -0.15, 0))), [[0, 0], [66, 0], [66, 5], [0, 5]], n.clone().negate()); }
    for (const [x0, x1, z0, z1, ht] of [[-218.5, -171, -198, -174, 8.5], [-245.6, -225.3, -165.4, -130.3, 9.5]]) plainHouse(cw, [x0, x1, z0, z1], { y, ground: y - 0.6, eave: ht, rise: 3, axis: x1 - x0 > z1 - z0 ? 'x' : 'z', wins: 0, ends: 0, over: 0.5 });
    const pw = G('y_paths' + tag); for (let z = -41; z < 5.9; z += 0.95) pw.box('walk', [-295.4, y + 0.05, z], [-287.4, y + 0.2, z + 0.87]);
  }

  // ---------------- meshes, ground, switches
  const parts = meshes(geos, M, root);
  for (const [n, o] of Object.entries(parts)) if (n[0] === 'y') o.userData.noPrint = true;
  parts.y_streets.castShadow = false;
  root.add(landWithHoles(M, groundAt, [], { near: 330, cell: 5 }));
  const want = Object.fromEntries(Object.keys(parts).map((n) => [n, n.split('@')[1] || '']));
  const apply = () => { for (const [n, o] of Object.entries(parts)) o.visible = !want[n] || (want[n] === 'added' ? st.back === 'on' : st.college === 'on'); };
  const setFinish = (n, v) => { st[n] = v; apply(); };
  apply();
  return { root, parts, materials: M, setFinish, onCut: () => {}, doors: [], canStand: () => false, via: () => [], floors: [], state: st, noGroundPlane: true, groundAt };
}
