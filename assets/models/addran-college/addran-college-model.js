// AddRan College at Thorp Spring, Texas (1877, enlarged to 1892, restored after the fire of 1905, pulled down 1941 and 1946): the 3D model, in code.
//
// Units are FEET. x to the right along the front (east), y up, z out of the front (south); the origin is the middle of the front, on the
// ground, in the plane of the two wings' front walls. The page opens on the building as photographed after the fire, about 1914 to 1924; its Year buttons go
// from the empty lot of 1877 to the empty lot of 1946 (SHOW, near the end). Every year but the photographed ones is a reconstruction.
// REC: Lee Clark, in Ewell, History of Hood County (1895), pp. 119-120. FIT: worked out from three photographs with the recorded sizes held
// (planning/3d-models/addran-thorp-spring/measure_photos.py). PHOTO: seen on them. GUESS: no source. See MODEL-SPEC.md there.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, frameP, wall, roundArc, archPoly, sashWindow, std, meshes, clamp, drape, makeTrees } from '../kit.js';
import { wallFrame, landWithHoles, turned } from '../storeys.js';
import { materials2000, field2000, trees2000 } from './addran-college-2000.js';

export const D = {
  mid: 80, west: 40, deep: 60,                                              // REC: "40x60" and "60x80"; the fit agrees (82.7 left free)
  east: 33.6,                                                               // FIT
  t: 1.8,                                                                   // GUESS (the walls' thickness)
  top: 26.9, eave: 28.4, over: 1.4,                                         // FIT
  apex: 41, rz: [-20, -40],                                                 // FIT, the wings' ridges (the back end, -36 to -40, by symmetry)
  up: { half: 1.4, v0: 17.35, v1: 24.5, rise: 0.42 }, low: { half: 1.4, v0: 3.85, v1: 11.25, rise: 0.42 },      // FIT
  wx: [-10.9, 0, 10.6], sz: [-9.1, -19.25, -29.4, -39.55, -49.7],           // FIT: the west wing's front windows from its middle; its side's
  wide: { half: 2.55, v0: 1.75, v1: 11.3, rise: 0.5, bar: 9.3 },            // FIT: the double doorway in the middle of each wing
  tieX: [-17.7, -11.5, -6.0, -0.4, 4.7, 10.4, 16.6], tieZ: [-2.7, -14.2, -23.9, -35, -45.3, -56.5], tieY: 13.6,     // FIT
  porch: { z: -11, col: 31.5, bay: 9, floor: 0.5, deck: 16.6, band: [12.1, 16.4], rail: 19.05, beam: 24.1, corn: 26.4, eave: 27.1, zc: -0.3 },                     // FIT
  back: { win: [-26.4, -18, -9, 9, 18, 26.4], half: 1.45, low: [2.9, 11.1], up: [17.6, 24.0], door: [1.0, 11.0, 8.7], half2: 1.9, arch: 36.2, ah: 3.1, a0: [0.6, 11.8], a1: [16.7, 24.0] },     // FIT; the upper sills and the west arches (hidden) GUESS
  hip: { x: 33, y: 29.2, z0: -9, z1: -56.5, rx: 16.2, ry: 47, rz: -32.7 },  // FIT; the back slope by symmetry
  link: { y: 40.3, z: -30, y0: 29, z0: -9 },                               // FIT: the long ridge from wing to wing behind the porch roof (40.1 to 40.9 in the three pictures)
  gab: { half: 5.4, span: 8.3, ye: 31.6, yp: 36.1, eye: 32.4 },             // FIT: the stone gable over each wing's front
  side: { x: 78.6, zs: [-23, -36], half: 2.9, span: 4.1, ye: 34.2, yp: 37, eye: 32.2, chim: [-15, -47.3], cx: 78.1, ctop: 36.9 },      // FIT, loosely (two pictures at a slant)
  dorm: { x: 11, z: -11.8, half: 4, span: 5.4, y0: 30.6, ye: 38.6, yp: 42.3, win: [31.8, 36.8] },                 // FIT
  small: { half: 4.2, span: 5.5, ye: 26.9, yp: 31.9, slit: [26.9, 28.3] },  // FIT: the gable over the porch's middle bay
  chim: { x: 21.9, z: -10.6, top: 38.8, w: 1.05 },                          // FIT
  tower: { z: -32.7, b0: 7.5, b1: 6.8, deck: 47.3, d: 8.5, rail: 49.9, r: 4.6, ah: 3.55, a0: 49.7, a1: 58.3, soffit: 59.2, eave: 60.7, e: 6.3, tip: 69.9, rod: 81.5 },     // FIT
  rods: { y: 47.5, z: -2 },                                                 // FIT, loosely
};
const HM = D.mid / 2, XW = -HM - D.west, XE = HM + D.east, ZR = -D.deep, { t } = D, CW = -HM - D.west / 2, CE = HM + D.east / 2;

export const groundAt = (x, z) => {                                         // FIT along the front: about 1.2 ft at the west corner, -1.6 at the east; the rest GUESS
  const far = clamp((Math.hypot(x, z + 25) - 190) / 260, 0, 1);
  return -0.25 - 0.0183 * clamp(x, -130, 130) - 5 * far * far;
};

export const CONFIG = {
  title: 'AddRan College at Thorp Spring',
  file: 'addran-college-thorp-spring',
  stl: { scale: 200, header: 'AddRan College, Thorp Spring TX, 1:200, millimetres' },
  eye: 5.25, ground: 0, center: [0, 0, -28],
  fov: { out: 42, in: 66 }, exposure: { out: 1.0, in: 1.15 },
  fog: [480, 1700],
  sun: { pos: [95, 110, 120], target: [0, 8, -26], box: 112, far: 460, mapSize: 2048, intensity: 2.8 },
  orbit: { min: 26, max: 380, polar: 1.53, low: 4.2, box: [[-90, -3, -90], [86, 80, 70]], safe: 92, safeY: 14 },
  inLights: [],
  horizon: { hills: 1.1 },
  trees: { n: 24, rMin: 230, rMax: 420, seed: 77, at: [[-114, 58, 'broad', 0.4], [-134, 30, 'broad', 0.5], [-112, -40, 'broad', 0.5], [54, 44, 'broad', 0.46], [112, 4, 'broad', 0.46], [116, -40, 'broad', 0.5], [70, -112, 'broad', 0.5], [-142, -76, 'broad', 0.5]] },     // PHOTO: live oaks round the building; their places loosely
  layers: { dark: -1, sheath: -1 },
  cut: [],
  views: {
    outside: { mode: 'out', pos: [-104, 9, 152], target: [-8, 25, -10] },
    front: { mode: 'out', pos: [2, 7, 178], target: [0, 32, 0] },
    west: { mode: 'out', pos: [-172, 8, 10], target: [-58, 22, -24] },
    east: { mode: 'out', pos: [150, 9, 72], target: [16, 24, -14] },
    porch: { mode: 'out', pos: [-28.5, 6.2, -5.2], target: [30, 6.4, -7.2] },
    tower: { mode: 'out', pos: [-50, 50, 58], target: [0, 53, -28] },
    rear: { mode: 'out', pos: [-104, 22, -170], target: [0, 20, -40] },
    above: { mode: 'out', pos: [-90, 150, 130], target: [0, 10, -28] },
    field: { mode: 'out', pos: [44, 11, 86], target: [-22, 5, -20] },         // the ground about 2000, everything on it in sight
  },
  reveal: { stages: 'above' },
  hint: {},
};

// The walls' stone: pale limestone with a rough face, in uneven courses of 7 to 13 inches (PHOTO, the picture of about 1924). Tile 12 by 8.4 ft
const LIME = [12, 8.4];
function addLimestone(T) {
  const { rng, speckle, blotches, hsl } = T.helpers;
  T.add('limeCourses', [1024, 717, (ctx, W, H, seed) => {
    const rand = rng(seed), pf = W / LIME[0], hs = Array.from({ length: 10 }, () => 0.62 + rand() * 0.5), sum = hs.reduce((a, b) => a + b, 0), jt = Math.max(2, pf * 0.028);
    ctx.fillStyle = '#968a73'; ctx.fillRect(0, 0, W, H); speckle(ctx, W, H, rand, 5000, ['rgba(60,45,25,.14)', 'rgba(255,250,235,.16)'], 1.4);
    let y0 = 0;
    for (const q of hs) {
      const h = q / sum * H, y = y0 + jt / 2, bh = h - jt; let x = -rand() * pf * 1.5; const x0 = x;
      while (x < x0 + W) {
        let w = Math.min(pf * (0.65 + rand() * rand() * 2.1), x0 + W - x); if (x0 + W - x - w < pf * 0.6) w = x0 + W - x;
        const l = 77 + (rand() - 0.5) * 11 - (rand() < 0.16 ? 9 : 0), hue = 37 + rand() * 8, sat = 14 + rand() * 13, up = (rand() - 0.5) * bh * 0.16, bits = Array.from({ length: Math.ceil(w * bh / 110) }, () => [rand(), rand(), 1.5 + rand() * 5, rand(), rand(), rand()]);
        for (const dx of [0, -W, W]) {
          const bx = x + dx + jt / 2, bw = w - jt; if (bx > W || bx + bw < 0) continue;
          ctx.save(); ctx.beginPath(); ctx.moveTo(bx, y + Math.max(0, up)); ctx.lineTo(bx + bw, y + Math.max(0, -up)); ctx.lineTo(bx + bw, y + bh); ctx.lineTo(bx, y + bh); ctx.closePath(); ctx.clip();
          ctx.fillStyle = hsl(hue, sat, l); ctx.fillRect(bx, y, bw, bh);
          const g = ctx.createLinearGradient(0, y, 0, y + bh); g.addColorStop(0, 'rgba(255,252,240,.22)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(70,52,30,.2)'); ctx.fillStyle = g; ctx.fillRect(bx, y, bw, bh);
          for (const [a, b, s, c, d, e] of bits) { ctx.fillStyle = c < 0.55 ? `rgba(80,62,38,${0.05 + d * 0.13})` : `rgba(255,253,244,${0.06 + d * 0.16})`; const px = bx + a * bw, py = y + b * bh; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + s, py + d * s * 0.6); ctx.lineTo(px + e * s * 0.5, py + s); ctx.closePath(); ctx.fill(); }
          ctx.fillStyle = 'rgba(50,36,18,.45)'; ctx.fillRect(bx, y + bh - 2.5, bw, 2.5); ctx.restore();
        }
        x += w;
      }
      y0 += h;
    }
    blotches(ctx, W, H, rand, 26, 20, 90, 'rgba(120,96,60,A)', 0.03, 0.09);
  }, LIME, 91, { relief: [1.9, 0.4] }]);
  T.add('scorch', [128, 128, (ctx, W, H, seed) => {                           // soot above a window: thick at the head, thinning upward and to the sides
    const rand = rng(seed);
    for (let i = 0; i < 90; i++) { const v = rand() * rand(), x = W * (0.5 + (rand() - 0.5) * (0.5 - v * 0.12)), y = H * (1 - v * 0.72), r0 = W * (0.1 + rand() * 0.1), g = ctx.createRadialGradient(x, y, 0, x, y, r0); g.addColorStop(0, `rgba(20,15,12,${0.34 * (1 - v * 0.8)})`); g.addColorStop(1, 'rgba(24,19,15,0)'); ctx.fillStyle = g; ctx.fillRect(x - r0, y - r0, r0 * 2, r0 * 2); }
  }, [1, 1], 33]);
}

const STONE = 0xfff9ec, STAGE = { W: 0xe7b765, M: 0x9fc0d8, E: 0xb3cf95 };  // the colours of the three stages (a switch)
function makeMaterials(T) {
  addLimestone(T);
  const stone = () => std({ map: T.limeCourses, color: STONE, roughness: 0.96 });
  return {
    stoneW: stone(), stoneM: stone(), stoneE: stone(),
    dressed: std({ map: T.plaster, color: 0xe0d6c1, roughness: 0.93 }),
    chim: std({ map: T.brickRedRun, color: 0x9a8f8a, roughness: 0.95 }),
    soot: std({ color: 0x1b1816, roughness: 1 }),
    siding: std({ map: T.clapWhite, color: 0xe9e6dc, roughness: 0.8 }),
    band: std({ map: T.plaster, color: 0xe6e0d0, roughness: 0.94 }),
    trim: std({ color: 0xf2efe6, roughness: 0.68 }),
    door: std({ color: 0xcfc8b8, roughness: 0.6 }),
    sheath: std({ map: T.boards, color: 0xa3937c, roughness: 0.95 }),
    ceil: std({ map: T.boards, color: 0xf2e6d2, roughness: 0.9 }),
    paving: std({ map: T.stone, color: 0xf3e9d6, roughness: 0.95 }),
    dark: std({ color: 0x20262a, roughness: 0.45 }),
    roofTop: std({ map: T.shingles, color: 0xb4b6b4, roughness: 0.97 }),
    roofEdge: std({ color: 0x857d70, roughness: 0.95 }),
    iron: std({ color: 0x2b2926, roughness: 0.55, metalness: 0.5 }),
    floor: std({ map: T.boardsGrey, color: 0xcbbfa6, roughness: 0.85 }),
    glass: std({ color: 0x9fb0b6, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    inner: std({ map: T.limeCourses, color: 0xd8ccb6, roughness: 1 }),
    timber: std({ color: 0xa98a5e, roughness: 0.95 }),
    char: std({ map: T.boards, color: 0x3a322c, roughness: 1 }),
    ash: std({ map: T.earth, color: 0x8d8780, roughness: 1 }),
    rubble: std({ map: T.stone, color: 0xc9bca4, roughness: 1 }),
    bare: std({ map: T.earth, color: 0xe0cda6, roughness: 1 }),
    scorch: std({ map: T.scorch, color: 0xffffff, roughness: 1, transparent: true, depthWrite: false }),
    lane: std({ map: T.plaster, color: 0xc9b690, roughness: 1 }),
    fence: std({ map: T.boardsGrey, color: 0xcfc8b8, roughness: 0.95 }),
    grass: std({ map: T.grass, color: 0xe6e0bf, roughness: 1 }),
    ...materials2000(T),
  };
}

export function build(T) {
  const M = makeMaterials(T), high = T.quality !== 'low';
  const root = new THREE.Group(); root.name = 'AddRan';
  // Every part belongs to a section, the end of its name ('b_walls.W'); SHOW says in which years each section stands. G: the stone of the section
  // being drawn (sec), which outlasts the fire; GF: its wood, glass and roofs (the section's name with an f), which do not.
  let sec = 'M';
  const geos = {}, GS = (n, s) => geos[`${n}.${s}`] || (geos[`${n}.${s}`] = new Geo()), G = (n) => GS(n, sec), GF = (n) => GS(n, sec + 'f'), st = { stages: 'off', year: 'photo' }, sooty = [];
  const bx = (g, P, a, b, c, d, w0, w1, k = 'trim') => slab(g, { front: k }, P, rect(Math.min(a, b), Math.max(a, b), c, d), { w0, w1 });
  const cyl = (g, k, x, y0, y1, z, r0, r1 = r0, n = 24) => g.addBuffer(k, new THREE.CylinderGeometry(r1, r0, y1 - y0, n), new THREE.Matrix4().makeTranslation(x, (y0 + y1) / 2, z));
  const F = (x0, z0, x1, z1) => wallFrame(x0, z0, x1, z1);

  // ---------------- openings: a window or a door under a flat arch of cut stones
  const arcOf = (u, q) => roundArc(q.half, q.v1 - q.rise, 12, q.rise).map(([a, v]) => [u + a, v]);
  const holeOf = (u, q) => (q.rise ? archPoly(roundArc(q.half, q.v1 - q.rise, 12, q.rise), q.half, q.v0).map(([a, v]) => [u + a, v]) : rect(u - q.half, u + q.half, q.v0, q.v1));
  const voussoirs = (g, P, u, q, n = 7, h = 0.95) => {                      // the wedge-shaped stones over the opening
    const r = (q.half ** 2 + q.rise ** 2) / (2 * q.rise), cy = q.v1 - r, a = Math.asin(Math.min(1, q.half / r)), at = (k, R) => { const b = -a * 1.04 + 2.08 * a * k; return [u + R * Math.sin(b), cy + R * Math.cos(b)]; };
    for (let i = 0; i < n; i++) { const k0 = (i + 0.05) / n, k1 = (i + 0.95) / n; slab(g, { front: 'dressed' }, P, [at(k0, r), at(k1, r), at(k1, r + h), at(k0, r + h)], { w0: i % 2 ? -0.07 : -0.045, w1: 0.05 }); }
  };
  const backing = (g, P, u, q, w = 1.35) => slab(g, { front: 'dark' }, P, rect(u - q.half, u + q.half, q.v0, q.v1), { w0: w, w1: w + 0.05 });
  const fill = (g, P, u, q, w) => slab(g, { front: 'trim' }, P, [[u - q.half, q.v1 - q.rise], [u + q.half, q.v1 - q.rise], ...arcOf(u, q).slice(1, -1)], { w0: w, w1: w + 0.14 });
  const window4 = (P, u, q, { sill = true, arch = true } = {}) => {        // four panes in each sash, two across (PHOTO)
    if (/^[WME]$/.test(sec)) sooty.push([P, u, q]);
    const g = GF('b_trim'), gl = GF('b_glass'), s = q.v1 - q.rise, m = (q.v0 + s) / 2, o = { cols: 2, rows: 2, frame: 0.17, bar: 0.08, depth: 0.12 };
    bx(g, P, u - q.half, u - q.half + 0.16, q.v0, s, 0.42, 0.95); bx(g, P, u + q.half - 0.16, u + q.half, q.v0, s, 0.42, 0.95);
    sashWindow(g, gl, P, u - q.half + 0.16, u + q.half - 0.16, m - 0.07, s, 0.58, o); sashWindow(g, gl, P, u - q.half + 0.16, u + q.half - 0.16, q.v0, m + 0.07, 0.72, o);
    if (q.rise) fill(g, P, u, q, 0.5);
    backing(GF('b_dark'), P, u, q);
    if (arch && q.rise) voussoirs(G('b_dressed'), P, u, q);
    if (sill) bx(G('b_dressed'), P, u - q.half - 0.35, u + q.half + 0.35, q.v0 - 0.42, q.v0 + 0.03, -0.28, 0.6, 'dressed');
  };
  const doorway = (P, u, q) => {                                            // a pair of doors, glass above and a panel below, under a light of two panes (PHOTO)
    const g = GF('b_trim'), gl = GF('b_glass'), s = q.v1 - q.rise, a = u - q.half, b = u + q.half;
    bx(g, P, a, a + 0.2, q.v0, s, 0.4, 0.95); bx(g, P, b - 0.2, b, q.v0, s, 0.4, 0.95); bx(g, P, a, b, q.bar - 0.2, q.bar + 0.15, 0.36, 0.95);
    if (q.rise) fill(g, P, u, q, 0.5);
    sashWindow(g, gl, P, a + 0.2, b - 0.2, q.bar + 0.15, s, 0.62, { cols: 2, rows: 1, frame: 0.12, bar: 0.1, depth: 0.12 });
    for (const [c, d] of [[a + 0.2, u - 0.03], [u + 0.03, b - 0.2]]) {
      const gate = rect(c + 0.34, d - 0.34, q.v0 + 2.75, q.bar - 0.55), pan = rect(c + 0.42, d - 0.42, q.v0 + 0.45, q.v0 + 2.3), dg = GF('b_doors');
      slab(dg, { front: 'door' }, P, rect(c, d, q.v0, q.bar - 0.2), { holes: [gate], recesses: [{ poly: pan, depth: 0.05 }], w0: 0.6, w1: 0.76 });
      bx(dg, P, c + 0.34, d - 0.34, q.v0 + 5.0, q.v0 + 5.12, 0.63, 0.73, 'door'); slab(gl, { front: 'glass' }, P, gate, { w0: 0.68, w1: 0.69, back: false, sides: false });
    }
    backing(GF('b_dark'), P, u, q);
    if (q.rise) voussoirs(G('b_dressed'), P, u, q, 9, 1.1);
    bx(G('b_dressed'), P, a - 0.4, b + 0.4, q.v0 - 0.4, q.v0 + 0.03, -0.45, 0.8, 'dressed');
  };
  // a stone wall, mitred at its ends; qs: its openings [u, shape]
  const stoneWall = (f, key, qs, { v0 = -4, top = D.top + 0.4, in0 = t, in1 = t } = {}) => {
    const O = f.P(0, 0, 0);
    wall(G('b_walls'), { O, T: f.T, N: f.N, t, v0, top, outer: [0, f.L], inner: [in0, f.L - in1], holes: qs.map(([u, q]) => holeOf(u, q)), k: { outer: 'stone' + key, inner: 'inner', reveal: 'stone' + key, ends: 'stone' + key }, bottom: true, ends: true });
  };
  const plate = (P, u, v) => { const g = GS('b_iron', 'tie'), r = 0.42; slab(g, { front: 'iron' }, P, Array.from({ length: 8 }, (_, i) => [u + r * Math.cos(i * 0.785 + 0.39), v + r * Math.sin(i * 0.785 + 0.39)]), { w0: -0.12, w1: 0 }); slab(g, { front: 'iron' }, P, rect(u - 0.14, u + 0.14, v - 0.14, v + 0.14), { w0: -0.22, w1: -0.12 }); };

  // ---------------- the two wings
  const wing = (key, x0, x1, cx, wx) => {
    sec = key;
    const L = x1 - x0, front = F(x0, 0, x1, 0), left = F(x0, ZR, x0, 0), right = F(x1, 0, x1, ZR), rear = F(x1, ZR, x0, ZR), c = cx - x0;
    const fq = [[c + wx[0], D.low], [c + wx[2], D.low], ...wx.map((u) => [c + u, D.up])];
    stoneWall(front, key, [...fq, [c, D.wide]]); fq.forEach(([u, q]) => window4(front.P, u, q)); doorway(front.P, c, D.wide);
    const outer = key === 'W' ? left : right, inner = key === 'W' ? right : left, us = D.sz.map((z) => (key === 'W' ? D.deep + z : -z)), sq = us.flatMap((u) => [[u, D.low], [u, D.up]]);
    stoneWall(outer, key, sq); sq.forEach(([u, q]) => window4(outer.P, u, q));       // the east wing's side is copied from the west's (GUESS)
    const rq = wx.flatMap((u) => [[L - c - u, D.low], [L - c - u, D.up]]);
    stoneWall(rear, key, rq); rq.forEach(([u, q]) => window4(rear.P, u, q));                                  // GUESS
    const dq = { half: 1.6, v0: 2.2, v1: 10.6, rise: 0, bar: 9.0 };         // the door at the head of the steps under the porch (PHOTO: steps going up to the west); its size GUESS
    sec = key + 'i'; stoneWall(inner, key === 'W' ? 'W' : 'M', key === 'W' ? [[6, dq]] : []); if (key === 'W') doorway(inner.P, 6, dq);
    if (key === 'W') { sec = 'W1'; const wq = D.sz.flatMap((z) => [[-z, D.low], [-z, D.up]]); stoneWall(inner, key, wq); wq.forEach(([u, q]) => window4(inner.P, u, q)); }       // the first building alone: its east side, like its west (GUESS)
    sec = key;
    for (const u of D.tieX) plate(front.P, c + u * L / D.west, D.tieY); for (const z of D.tieZ) plate(outer.P, key === 'W' ? D.deep + z : -z, D.tieY - 1.5);
    // the wooden cornice, broken on the front where the stone gable goes up through it (PHOTO)
    const g = GF('r_cornice'), o = D.over, run = (P, a, b, cut) => {
      for (const [v0, v1, w] of [[D.top - 0.05, D.top + 0.85, 0.16], [D.top + 0.75, D.eave - 0.2, o - 0.35], [D.eave - 0.34, D.eave + 0.02, o]]) for (const [p, q] of cut ? [[a - w, c - 2.3], [c + 2.3, b + w]] : [[a - w, b + w]]) bx(g, P, p, q, v0, v1, -w, 0.4);
    };
    run(front.P, 0, L, true); run(left.P, 0, D.deep); run(right.P, 0, D.deep); run(rear.P, 0, L);
    // the hipped roof, hollowed toward the eaves
    hipRoof(GF('r_roof'), { x0: x0 - o, x1: x1 + o, z0: ZR - o, z1: o, y: D.eave }, { x0: cx, x1: cx, z0: D.rz[1], z1: D.rz[0], y: D.apex }, BELL, [cx - D.gab.half, cx + D.gab.half]);
    // the stone gable, with a small opening
    const q = D.gab, P = frameP(V(cx, 0, 0), V(1, 0, 0), Y, V(0, 0, -1)), hole = rect(-0.6, 0.6, q.eye - 0.75, q.eye + 0.65);
    slab(G('b_walls'), { front: 'stone' + key }, P, [[-q.half, D.top - 0.3], [q.half, D.top - 0.3], [q.half, q.ye - 0.2], [0, q.yp - 0.7], [-q.half, q.ye - 0.2]], { holes: [hole], w0: 0.002, w1: 1.4 });
    for (const s of [-1, 1]) slab(GF('b_walls'), { front: 'stone' + key }, frameP(V(cx + s * q.half, 0, -1.4), V(0, 0, -1), Y, V(-s, 0, 0)), rect(0, 9, D.top, q.ye), { w0: 0, w1: 1 });
    backing(GF('b_dark'), P, 0, { half: 0.6, v0: q.eye - 0.75, v1: q.eye + 0.65 }, 0.6);
    for (const [a, b, c0, d] of [[-0.85, 0.85, q.eye + 0.65, q.eye + 0.95], [-0.85, 0.85, q.eye - 1.0, q.eye - 0.75], [-0.85, -0.6, q.eye - 0.75, q.eye + 0.65], [0.6, 0.85, q.eye - 0.75, q.eye + 0.65]]) bx(GF('b_trim'), P, a, b, c0, d, -0.1, 0.1);
    turned(GF, new THREE.Matrix4().makeTranslation(cx, 0, 0), (Gx) => gablet(Gx, { ...q, L: 16, over: 1.5, gap: 2.3 }));
    // a lightning rod on the gable's ridge (PHOTO)
    cyl(GS('r_rods', 'rod'), 'iron', cx, q.yp - 0.4, D.rods.y, D.rods.z, 0.09, 0.05, 6); GS('r_rods', 'rod').addBuffer('iron', new THREE.SphereGeometry(0.22, 10, 8), new THREE.Matrix4().makeTranslation(cx, q.yp + 1.4, D.rods.z));
  };

  // ---------------- roofs. BELL: how far in from the eave, and how far up, in parts of the whole (FIT to the hips' curve)
  const BELL = [[0, 0], [0.12, 0.045], [0.24, 0.115], [0.36, 0.215], [0.5, 0.345], [0.62, 0.475], [0.8, 0.71], [1, 1]], SLACK = [[0, 0], [0.12, 0.08], [0.3, 0.245], [0.6, 0.56], [1, 1]];
  function hipRoof(g, A, B, curve, notch = null) {
    const at = ([f, h]) => ({ x0: A.x0 + (B.x0 - A.x0) * f, x1: A.x1 + (B.x1 - A.x1) * f, z0: A.z0 + (B.z0 - A.z0) * f, z1: A.z1 + (B.z1 - A.z1) * f, y: A.y + (B.y - A.y) * h }), R = curve.map(at), key = 'roofTop';
    let s = { z1: 0, z0: 0, x0: 0, x1: 0 };
    for (let i = 0; i < R.length - 1; i++) {
      const p = R[i], q = R[i + 1], dy = q.y - p.y, e = {};
      for (const k of ['z1', 'z0', 'x0', 'x1']) e[k] = s[k] + Math.hypot(dy, q[k] - p[k]);
      const N = (x, z) => V(x, 0, z), nz = Math.abs(q.z1 - p.z1), nx = Math.abs(q.x1 - p.x1), nzb = Math.abs(q.z0 - p.z0);
      const front = (a0, a1, b0, b1) => g.quad(key, [V(a0, p.y, p.z1), V(a1, p.y, p.z1), V(b1, q.y, q.z1), V(b0, q.y, q.z1)], [[a0, s.z1], [a1, s.z1], [b1, e.z1], [b0, e.z1]], N(0, dy).add(V(0, nz, 0)));
      if (notch && p.z1 > -5) { front(p.x0, notch[0], q.x0, notch[0]); front(notch[1], p.x1, notch[1], q.x1); } else front(p.x0, p.x1, q.x0, q.x1);
      g.quad(key, [V(p.x1, p.y, p.z0), V(p.x0, p.y, p.z0), V(q.x0, q.y, q.z0), V(q.x1, q.y, q.z0)], [[p.x1, s.z0], [p.x0, s.z0], [q.x0, e.z0], [q.x1, e.z0]], V(0, nzb, -dy));
      g.quad(key, [V(p.x0, p.y, p.z0), V(p.x0, p.y, p.z1), V(q.x0, q.y, q.z1), V(q.x0, q.y, q.z0)], [[p.z0, s.x0], [p.z1, s.x0], [q.z1, e.x0], [q.z0, e.x0]], V(-dy, nx, 0));
      g.quad(key, [V(p.x1, p.y, p.z1), V(p.x1, p.y, p.z0), V(q.x1, q.y, q.z0), V(q.x1, q.y, q.z1)], [[p.z1, s.x1], [p.z0, s.x1], [q.z0, e.x1], [q.z1, e.x1]], V(dy, nx, 0));
      for (const [a, b] of [['x0', 'z1'], ['x1', 'z1'], ['x0', 'z0'], ['x1', 'z0']]) g.beam('trim', V(p[a], p.y + 0.04, p[b]), V(q[a], q.y + 0.04, q[b]), 0.42, 0.2);       // white boards down the hips (PHOTO)
      s = e;
    }
    const e = R[R.length - 1]; if (e.x1 - e.x0 > 0.1 || e.z1 - e.z0 > 0.1) g.beam('roofEdge', V(e.x0, e.y + 0.08, e.z1), V(e.x1, e.y + 0.08, e.z0), 0.6, 0.24);
    const zf = notch ? -0.3 : A.z1; g.quad('sheath', [V(A.x0, A.y - 0.02, A.z0), V(A.x1, A.y - 0.02, A.z0), V(A.x1, A.y - 0.02, zf), V(A.x0, A.y - 0.02, zf)], [[0, 0], [9, 0], [9, 9], [0, 9]], V(0, -1, 0));       // closes the roof below
  }

  // A small gabled roof with hollow slopes, its face in the plane z = 0 looking to +z, running back L. gap: the cornice's two ends stop this far from the middle
  function gablet(Gx, { half, span, ye, yp, L, over = 0.9, gap = 1.5, pre = 'r_', rake = 0.55, corn = 0.62 }) {
    const g = Gx(pre + 'dormroof'), tr = Gx(pre + 'dormtrim'), C = [[0, 0], [0.2, 0.27], [0.42, 0.53], [0.65, 0.765], [0.84, 0.915], [1, 1]].map(([a, b]) => [a * span, yp - (yp - ye) * b]);
    for (const s of [-1, 1]) {
      let u = 0;
      for (let i = 0; i < C.length - 1; i++) {
        const [a, b] = C[i], [c, d] = C[i + 1], l = Math.hypot(c - a, d - b), n = V(s * (b - d), c - a, 0).normalize();
        g.quad('roofTop', [V(s * a, b, over), V(s * c, d, over), V(s * c, d, -L), V(s * a, b, -L)], [[over, -u], [over, -u - l], [-L, -u - l], [-L, -u]], n);
        g.quad('trim', [V(s * a, b - 0.2, over), V(s * c, d - 0.2, over), V(s * c, d - 0.2, -L), V(s * a, b - 0.2, -L)], [[0, 0], [1, 0], [1, 1], [0, 1]], n.clone().negate());
        u += l;
      }
      const P = frameP(V(0, 0, over + 0.06), V(s, 0, 0), Y, V(0, 0, -1)), low = C.slice().reverse().map(([a, b]) => [Math.max(0, a - (a > span - 0.01 ? 0 : 0)), b - rake]);
      slab(tr, { front: 'trim' }, P, [...C.map(([a, b]) => [a, b + 0.07]), ...low], { w0: 0, w1: 0.22 });
      const bb = (x0, x1, y0, y1, z0, z1) => tr.box('trim', [Math.min(s * x0, s * x1), y0, z0], [Math.max(s * x0, s * x1), y1, z1]);
      bb(half, span - 0.12, ye - corn, ye - 0.12, -L, over - 0.05);                            // the eaves along the side
      bb(gap, span, ye - corn - 0.05, ye - 0.1, 0, over); bb(gap, span + 0.05, ye - 0.22, ye + 0.02, 0, over + 0.12);      // and their ends turned in across the front
    }
    g.beam('trim', V(0, yp + 0.05, over + 0.05), V(0, yp + 0.05, -L), 0.4, 0.2);
  }

  wing('W', XW, -HM, CW, D.wx); wing('E', HM, XE, CE, [-9.6, 0.3, 9.7]);     // the east wing's window places: FIT, loosely (a tree is in front)

  // ---------------- the west side's two dormers and its two chimneys (PHOTO)
  for (const z of D.side.zs) for (const s1 of ['W', 'W1']) {                  // W1: the same on the east side while the first building stood alone (GUESS)
    sec = s1; const q = D.side, e = s1 === 'W' ? -1 : 1, m = new THREE.Matrix4().makeTranslation(e < 0 ? -q.x : 2 * CW + q.x, 0, z).multiply(new THREE.Matrix4().makeRotationY(e * Math.PI / 2));
    turned(GF, m, (Gx) => {
      const P = frameP(V(0, 0, 0), V(1, 0, 0), Y, V(0, 0, -1)), oct = (r) => Array.from({ length: 20 }, (_, i) => [r * Math.cos(i * Math.PI / 10), q.eye + r * Math.sin(i * Math.PI / 10)]);
      slab(Gx('r_dormwalls'), { front: 'stoneW', side: 'siding' }, P, [[-q.half, 28], [q.half, 28], [q.half, q.ye - 0.1], [0, q.yp - 0.5], [-q.half, q.ye - 0.1]], { holes: [oct(0.62)], w0: 0, w1: 0.9 });
      for (const s of [-1, 1]) slab(Gx('r_dormwalls'), { front: 'siding' }, frameP(V(s * q.half, 0, -0.9), V(0, 0, -1), Y, V(-s, 0, 0)), rect(0, 10, 28, q.ye), { w0: 0, w1: 0.4 });
      slab(Gx('r_dormtrim'), { front: 'trim' }, P, oct(0.95), { holes: [oct(0.62)], w0: -0.1, w1: 0.05 }); slab(Gx('b_dark'), { front: 'dark' }, P, oct(0.7), { w0: 0.5, w1: 0.55 });
      gablet(Gx, { half: q.half, span: q.span, ye: q.ye, yp: q.yp, L: 12, gap: 1.1, rake: 0.42, corn: 0.5 });
    });
  }
  const stack = (x, z, w, d, y0, top) => {
    const c = GF('r_chimneys'); c.box('chim', [x - w, y0, z - d], [x + w, top - 0.7, z + d]); c.box('chim', [x - w - 0.16, top - 0.85, z - d - 0.16], [x + w + 0.16, top - 0.3, z + d + 0.16]); c.box('chim', [x - w, top - 0.3, z - d], [x + w, top, z + d]);
    c.box('soot', [x - w + 0.35, top - 0.02, z - d + 0.35], [x + w - 0.35, top + 0.02, z + d - 0.35]);
  };
  sec = 'W'; for (const z of D.side.chim) stack(-D.side.cx, z, 1.0, 1.5, 27, D.side.ctop);
  sec = 'M'; for (const s of [-1, 1]) stack(s * D.chim.x, D.chim.z, D.chim.w, D.chim.w, 27, D.chim.top);

  // ---------------- the middle: its front wall stands 11 ft back, behind the porch
  {
    const b = D.back, f = F(-HM, D.porch.z, HM, D.porch.z), P = f.P, U = (x) => x + HM, q0 = { half: b.half, v0: b.low[0], v1: b.low[1], rise: 0.35 }, q1 = { half: b.half, v0: b.up[0], v1: b.up[1], rise: 0.35 };
    const dl = { half: b.half2, v0: b.door[0], v1: b.door[1], rise: 0, bar: b.door[2] }, du = { ...dl, v0: D.porch.deck + 0.05, v1: 24.0, bar: 23.0 };
    const archQ = (v) => ({ half: b.ah, v0: v[0], v1: v[1], rise: b.ah * 0.98 }), qs = [[HM, dl], [HM, du], ...b.win.flatMap((x) => [[U(x), q0], [U(x), q1]]), ...[-1, 1].flatMap((s) => [[U(s * b.arch), archQ(b.a0)], [U(s * b.arch), archQ(b.a1)]])];
    stoneWall(f, 'M', qs, { in0: 0, in1: 0 });
    for (const x of b.win) { window4(P, U(x), q0); window4(P, U(x), q1); }
    doorway(P, HM, dl); doorway(P, HM, du);
    for (const s of [-1, 1]) for (const v of [b.a0, b.a1]) {                 // the arched openings in the end bays: dark in every picture, so nothing is shown behind them
      const q = archQ(v); voussoirs(G('b_dressed'), P, U(s * b.arch), q, 13, 0.9); const k = GF('b_passage'), x = s * b.arch, zz = D.porch.z - t;
      k.box('dark', [x - q.half - 0.2, v[0] - 0.4, zz - 5.2], [x + q.half + 0.2, v[1] + 0.4, zz - 5]); for (const e of [-1, 1]) k.box('sheath', [x + e * (q.half + 0.2) - 0.1, v[0] - 0.4, zz - 5], [x + e * (q.half + 0.2) + 0.1, v[1] + 0.4, zz]);
      k.box('sheath', [x - q.half - 0.2, v[1] + 0.3, zz - 5], [x + q.half + 0.2, v[1] + 0.4, zz]); k.box('floor', [x - q.half - 0.2, v[0] - 0.3, zz - 5], [x + q.half + 0.2, v[0] - 0.05, zz + t]);
    }
    const r = F(HM, ZR, -HM, ZR), rq = [-31.5, -22.5, -13.5, -4.5, 4.5, 13.5, 22.5, 31.5].flatMap((x) => [[HM - x, D.low], [HM - x, D.up]]);           // GUESS: the back
    stoneWall(r, 'M', rq, { in0: 0, in1: 0 }); rq.forEach(([u, q]) => window4(r.P, u, q));
    for (const [v0, v1, w] of [[D.top - 0.05, D.top + 0.85, 0.16], [D.top + 0.75, D.eave - 0.2, D.over - 0.35], [D.eave - 0.34, D.eave + 0.02, D.over]]) bx(GF('r_cornice'), r.P, 0, D.mid, v0, v1, -w, 0.4);
  }

  // ---------------- the porch: eight round columns, two storeys high, with a deep band and a railing between them (PHOTO)
  {
    const p = D.porch, z = p.zc, g = GF('p_columns'), fl = GF('p_floors'), tr = GF('p_trim'), pl = GF('p_band');
    G('p_base').box('dressed', [-HM, -4, p.z], [HM, p.floor, z + 1.0], { keys: { '+b': 'paving' } });
    for (let i = 0; i < 8; i++) {
      const x = -p.col + i * p.bay, gy = groundAt(x, 1);
      G('p_base').box('dressed', [x - 1.55, gy - 2, z - 1.55], [x + 1.55, p.floor + 0.55, z + 1.55]);
      const prof = [[1.42, 1.05], [1.45, 1.25], [1.36, 1.45], [1.1, 1.52], [1.08, 1.68], [1.2, 1.78], [1.18, 1.94], [0.95, 2.05], [0.93, 2.4], [0.92, 9], [0.8, 17], [0.66, 22.6], [0.76, 22.7], [0.76, 22.85], [0.67, 22.95], [0.68, 23.2], [0.95, 23.5], [0.98, 23.62]].map(([r, y]) => new THREE.Vector2(r, y));
      g.addBuffer('trim', new THREE.LatheGeometry(prof, high ? 28 : 16), new THREE.Matrix4().makeTranslation(x, 0, z)); g.box('trim', [x - 1.12, 23.6, z - 1.12], [x + 1.12, p.beam + 0.02, z + 1.12]);
    }
    // upstairs: the floor, its band, the railing
    fl.box('floor', [-HM, p.deck - 0.2, p.z], [HM, p.deck, z - 1.38]); fl.box('ceil', [-HM, p.band[0] + 0.05, p.z], [HM, p.band[0] + 0.2, z - 1.3]);
    pl.box('band', [-HM, p.band[0], z - 1.35], [HM, p.band[1], z - 0.85]); tr.box('trim', [-HM, p.band[1] - 0.05, z - 1.4], [HM, p.deck + 0.03, z - 0.55]);
    const zr = z - 0.95, xs = [-HM, ...Array.from({ length: 8 }, (_, i) => -p.col + i * p.bay), HM], turn = [[0.09, 0], [0.09, 0.16], [0.055, 0.24], [0.105, 0.62], [0.115, 0.78], [0.055, 1.25], [0.09, 1.36], [0.09, 1.5]].map(([r, y]) => new THREE.Vector2(r, y));
    tr.box('trim', [-HM, p.rail - 0.22, zr - 0.2], [HM, p.rail, zr + 0.2]); tr.box('trim', [-HM, p.deck + 0.3, zr - 0.14], [HM, p.deck + 0.5, zr + 0.14]);
    const ba = GF('p_balusters');
    for (let i = 0; i < 9; i++) for (let k = 0; k < 12; k++) {              // twelve to a bay (PHOTO)
      const a = xs[i] + (i ? 0.95 : 0.1), b = xs[i + 1] - (i < 8 ? 0.95 : 0.1), x = a + (b - a) * (k + 0.5) / 12, y = p.deck + 0.5, h = p.rail - 0.22 - y;
      if (high) ba.addBuffer('trim', new THREE.LatheGeometry(turn.map((v) => new THREE.Vector2(v.x, v.y * h / 1.5)), 8), new THREE.Matrix4().makeTranslation(x, y, zr)); else ba.box('trim', [x - 0.09, y, zr - 0.09], [x + 0.09, y + h, zr + 0.09]);
    }
    // the beam, the cornice, the ceiling and the low roof behind it
    const e = GF('p_entab'); e.box('trim', [-HM, p.beam, z - 0.85], [HM, p.beam + 1.1, z + 0.75]); e.box('trim', [-HM, p.beam + 1.1, z - 0.8], [HM, p.corn - 0.05, z + 0.85]); e.box('trim', [-HM, p.corn - 0.1, z - 0.8], [HM, p.eave - 0.32, z + 1.25]); e.box('trim', [-HM, p.eave - 0.36, z - 0.8], [HM, p.eave, z + 1.6]);
    e.box('ceil', [-HM, p.beam + 0.25, p.z], [HM, p.beam + 0.4, z - 0.7]);
    // the steps under the west end of the porch, going up to a door in the wing (PHOTO)
    const s = G('p_steps'); s.box('dressed', [-HM, 0, -9], [-HM + 4, 2.2, -3]); [1.78, 1.36, 0.94].forEach((y, i) => s.box('dressed', [-HM + 4 + i * 1.05, 0, -9], [-HM + 5.05 + i * 1.05, y, -3]));
  }

  // ---------------- the middle's roof, its dormers, the little gable, the tower
  {
    const h = D.hip, p = D.porch, g = GF('r_roof'), y1 = D.eave, z1 = ZR - D.over, zf = p.zc + 1.6;
    const Q = (a, b, c, d, n, uv) => g.quad('roofTop', [a, b, c, d], uv, n), c = [V(-HM, p.eave, zf), V(HM, p.eave, zf), V(HM, y1, z1), V(-HM, y1, z1)], i = [V(-h.x, h.y, h.z0), V(h.x, h.y, h.z0), V(h.x, h.y, h.z1), V(-h.x, h.y, h.z1)];
    Q(c[0], c[1], i[1], i[0], V(0, 1, 0.15), [[-HM, 0], [HM, 0], [h.x, 10.6], [-h.x, 10.6]]); Q(c[2], c[3], i[3], i[2], V(0, 1, -0.15), [[HM, 0], [-HM, 0], [-h.x, 5], [h.x, 5]]);
    Q(c[1], c[2], i[2], i[1], V(0.2, 1, 0), [[1, 0], [-61, 0], [-56, 7], [-9, 7]]); Q(c[3], c[0], i[0], i[3], V(-0.2, 1, 0), [[-61, 0], [1, 0], [-9, 7], [-56, 7]]);
    hipRoof(g, { x0: -h.x, x1: h.x, z0: h.z1, z1: h.z0, y: h.y }, { x0: -h.rx, x1: h.rx, z0: h.rz, z1: h.rz, y: h.ry }, SLACK);
    { // the roof that joins the wings to the middle: one long ridge, running into the hipped roofs at each end
      const l = D.link, zb = 2 * l.z - l.z0, sl = Math.hypot(l.y - l.y0, l.z0 - l.z), dy = l.y - l.y0, dz = l.z0 - l.z;
      for (const [a, b, s1] of [[CW + 4, -h.rx + 2, 'LW'], [h.rx - 2, CE - 4, 'LE']]) {
        const g = GS('r_roof', s1);
        g.quad('roofTop', [V(a, l.y0, l.z0), V(b, l.y0, l.z0), V(b, l.y, l.z), V(a, l.y, l.z)], [[a, 0], [b, 0], [b, sl], [a, sl]], V(0, dz, dy)); g.quad('roofTop', [V(b, l.y0, zb), V(a, l.y0, zb), V(a, l.y, l.z), V(b, l.y, l.z)], [[b, 0], [a, 0], [a, sl], [b, sl]], V(0, dz, -dy));
        g.quad('sheath', [V(a, l.y0 - 0.02, zb), V(b, l.y0 - 0.02, zb), V(b, l.y0 - 0.02, l.z0), V(a, l.y0 - 0.02, l.z0)], [[0, 0], [9, 0], [9, 9], [0, 9]], V(0, -1, 0));
        for (const x of [a, b]) g.tri('sheath', [V(x, l.y0, l.z0), V(x, l.y0, zb), V(x, l.y, l.z)], [[0, 0], [9, 0], [4, 5]], V(x === a ? -1 : 1, 0, 0));
        g.beam('roofEdge', V(a, l.y + 0.08, l.z), V(b, l.y + 0.08, l.z), 0.6, 0.24);
      }
    }
    for (const s of [-1, 1]) {
      const d = D.dorm, P = frameP(V(s * d.x, 0, d.z), V(1, 0, 0), Y, V(0, 0, -1)), w = GF('r_dormwalls'), tr = GF('r_dormtrim'), ho = [rect(-2.35, -0.2, ...d.win), rect(0.2, 2.35, ...d.win)];
      slab(w, { front: 'trim' }, P, [[-d.half, d.y0], [d.half, d.y0], [d.half, d.ye - 0.1], [0, d.yp - 0.5], [-d.half, d.ye - 0.1]], { holes: ho, w0: 0, w1: 0.5 });
      for (const e of [-1, 1]) slab(w, { front: 'siding' }, frameP(V(s * d.x + e * d.half, 0, d.z - 0.5), V(0, 0, -1), Y, V(-e, 0, 0)), rect(0, 11, d.y0 - 1.5, d.ye), { w0: 0, w1: 0.4 });
      for (const e of [-1, 1]) { bx(tr, P, e * 2.85, e * 3.95, d.y0 + 0.3, d.ye - 0.75, -0.12, 0); bx(tr, P, e * 2.7, e * 4.1, d.ye - 1.05, d.ye - 0.72, -0.2, 0); }
      bx(tr, P, -4.1, 4.1, d.y0, d.y0 + 0.4, -0.25, 0); bx(tr, P, -2.75, 2.75, d.win[0] - 0.3, d.win[0], -0.22, 0); bx(tr, P, -2.7, 2.7, d.win[1], d.win[1] + 0.4, -0.12, 0);
      for (const e of [-1, 1]) { const a = e < 0 ? -2.35 : 0.2, m = (d.win[0] + d.win[1]) / 2, o = { cols: 1, rows: 1, frame: 0.16, depth: 0.1 }; sashWindow(tr, GF('r_glass'), P, a, a + 2.15, m - 0.06, d.win[1], 0.14, o); sashWindow(tr, GF('r_glass'), P, a, a + 2.15, d.win[0], m + 0.06, 0.26, o); slab(GF('r_dark'), { front: 'dark' }, P, rect(a, a + 2.15, ...d.win), { w0: 0.45, w1: 0.49 }); }
      turned(GF, new THREE.Matrix4().makeTranslation(s * d.x, 0, d.z), (Gx) => gablet(Gx, { half: d.half, span: d.span, ye: d.ye, yp: d.yp, L: 15, over: 1, gap: 1.75, rake: 0.5, corn: 0.7 }));
    }
    { // the little gable over the middle bay, with a slit for air
      const q = D.small, z = p.zc + 1.0, P = frameP(V(0, 0, z), V(1, 0, 0), Y, V(0, 0, -1)), sl = rect(-0.32, 0.32, ...q.slit);
      slab(GF('r_dormwalls'), { front: 'trim' }, P, [[-q.span + 0.4, q.ye - 0.4], [q.span - 0.4, q.ye - 0.4], [0, q.yp - 0.5]], { holes: [sl], w0: 0, w1: 0.4 }); slab(GF('r_dark'), { front: 'dark' }, P, sl, { w0: 0.3, w1: 0.34 });
      turned(GF, new THREE.Matrix4().makeTranslation(0, 0, z), (Gx) => gablet(Gx, { half: q.half, span: q.span, ye: q.ye, yp: q.yp, L: 16, over: 0.6, gap: 5.2, rake: 0.75, corn: 0.3 }));
    }
    { // the tower: a base that spreads downward, a deck with a railing, a square belfry with louvred arches, a hollow pointed roof
      const q = D.tower, w = GF('r_tower'), tr = GF('r_towertrim'), zc = q.z, sq = (r) => [F(-r, zc + r, r, zc + r), F(r, zc + r, r, zc - r), F(r, zc - r, -r, zc - r), F(-r, zc - r, -r, zc + r)];
      const y0 = 38, y1b = q.deck - 1.7, k0 = q.b0 + (q.b0 - q.b1) * 0.5;
      for (const [sx, sz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {            // the spreading base
        const A = V(sz, 0, -sx), at = (r, u, y) => V(sx * r, y, zc + sz * r).addScaledVector(A, u);
        w.quad('siding', [at(k0, -k0, y0), at(k0, k0, y0), at(q.b1, q.b1, y1b), at(q.b1, -q.b1, y1b)], [[-k0, y0], [k0, y0], [q.b1, y1b], [-q.b1, y1b]], V(sx, 0.15, sz));
        tr.beam('trim', at(k0, k0, y0), at(q.b1, q.b1, y1b), 0.5, 0.5);
      }
      w.quad('sheath', [V(-k0, y0, zc - k0), V(k0, y0, zc - k0), V(k0, y0, zc + k0), V(-k0, y0, zc + k0)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, -1, 0));
      const box = (r, a, b, k = 'trim', gg = tr) => gg.box(k, [-r, a, zc - r], [r, b, zc + r]);
      box(q.b1 + 0.15, y1b - 0.2, y1b + 0.5); box(q.b1 + 0.55, y1b + 0.5, y1b + 1.05); box(q.d - 0.35, y1b + 1.05, q.deck - 0.3); box(q.d, q.deck - 0.3, q.deck);
      for (const f of sq(q.d - 0.55)) {                                       // the railing round the deck: gone in the latest picture
        const L = f.L, tr = GS('r_towertrim', 'rail'); for (const u of [0, L]) bx(tr, f.P, u - 0.17, u + 0.17, q.deck, q.rail + 0.35, -0.17, 0.17);
        bx(tr, f.P, 0, L, q.rail - 0.18, q.rail, -0.1, 0.1); bx(tr, f.P, 0, L, q.deck + 0.2, q.deck + 0.36, -0.08, 0.08); const n = high ? 40 : 20; for (let i = 1; i < n; i++) bx(tr, f.P, i * L / n - 0.05, i * L / n + 0.05, q.deck + 0.36, q.rail - 0.18, -0.04, 0.04);
      }
      const aq = { half: q.ah, v0: q.a0, v1: q.a1, rise: q.ah * 0.97 }, hole = holeOf(q.r, aq), big = roundArc(q.ah + 0.35, q.a1 - aq.rise, 20, aq.rise + 0.35).map(([a, v]) => [q.r + a, v]), arc = roundArc(q.ah, q.a1 - aq.rise, 20, aq.rise).map(([a, v]) => [q.r + a, v]);
      for (const f of sq(q.r)) {
        wall(w, { O: f.P(0, 0, 0), T: f.T, N: f.N, t: 0.5, v0: q.deck, top: q.soffit + 0.6, outer: [0, f.L], inner: [0.5, f.L - 0.5], holes: [hole], k: { outer: 'trim', inner: 'sheath', reveal: 'trim' }, bottom: true });
        for (const u of [0, f.L - 0.55]) bx(tr, f.P, u, u + 0.55, q.deck, q.soffit, -0.1, 0);
        slab(tr, { front: 'trim' }, f.P, [[q.r + q.ah + 0.35, q.a0], ...big, [q.r - q.ah - 0.35, q.a0], [q.r - q.ah, q.a0], ...arc.slice().reverse(), [q.r + q.ah, q.a0]], { w0: -0.08, w1: 0.02 });
        for (let v = q.a0 + 0.25; v < q.a1 - 0.3; v += high ? 0.5 : 0.75) {   // the louvres
          const d = v - (q.a1 - aq.rise), hw = d <= 0 ? q.ah : q.ah * Math.sqrt(Math.max(0.02, 1 - (d / aq.rise) ** 2)); GS('r_tower', 'louv').obox('siding', f.P(q.r, v, 0.25), f.T, V(0, 0.8, 0).addScaledVector(f.N, -0.6), V(0, 0.6, 0).addScaledVector(f.N, 0.8), [hw, 0.27, 0.03]);
        }
        slab(GF('r_dark'), { front: 'dark' }, f.P, rect(q.r - q.ah, q.r + q.ah, q.a0, q.a1), { w0: 0.55, w1: 0.6 });
      }
      box(q.r + 0.25, q.soffit - 0.35, q.soffit + 0.15); box(q.r + 0.75, q.soffit + 0.15, q.soffit + 0.75); box(q.e - 0.3, q.soffit + 0.75, q.eave - 0.25); box(q.e, q.eave - 0.3, q.eave);
      hipRoof(GF('r_towerroof'), { x0: -q.e, x1: q.e, z0: zc - q.e, z1: zc + q.e, y: q.eave }, { x0: 0, x1: 0, z0: zc, z1: zc, y: q.tip }, BELL);
      cyl(GS('r_rods', 'rod'), 'iron', 0, q.tip - 0.5, q.rod, zc, 0.12, 0.05, 6); for (const y of [q.tip + 0.2, q.tip + 1.6]) GS('r_rods', 'rod').addBuffer('iron', new THREE.SphereGeometry(0.26, 10, 8), new THREE.Matrix4().makeTranslation(0, y, zc));
    }
  }

  // ---------------- the other years. None of this is on any picture (GUESS, from the words quoted on the page)
  { // the ends of the middle's roof while no wing stood against them
    const p = D.porch, zf = p.zc + 1.6, z1 = ZR - D.over, w = 2.5, y = (z) => p.eave + (D.eave - p.eave) * (zf - z) / (zf - z1) + 0.42;
    for (const [s, k] of [[1, 'Ve'], [-1, 'Vw']]) {
      const g = GS('r_verge', k), a = s * (HM - 0.6), b = s * (HM + w);
      g.quad('roofTop', [V(a, y(zf), zf), V(b, y(zf), zf), V(b, y(z1), z1), V(a, y(z1), z1)], [[0, 0], [3, 0], [3, 60], [0, 60]], Y); g.quad('sheath', [V(a, y(zf) - 0.14, zf), V(b, y(zf) - 0.14, zf), V(b, y(z1) - 0.14, z1), V(a, y(z1) - 0.14, z1)], [[0, 0], [3, 0], [3, 60], [0, 60]], V(0, -1, 0));
      g.beam('trim', V(b, y(zf) - 0.36, zf), V(b, y(z1) - 0.36, z1), 0.3, 0.85); for (const z of [zf, z1]) g.beam('trim', V(a, y(z) - 0.36, z), V(b + s * 0.15, y(z) - 0.36, z), 0.3, 0.85);
    }
  }
  const rnd = ((k) => () => (k = (k * 16807) % 2147483647) / 2147483647)(1877), ri = (a, b) => a + rnd() * (b - a);
  { // 1877, going up: the first story of stone, higher at the corners, where masons begin
    sec = 'R';
    const top = (L) => { const h = [[2.4, 16.2], [4.6, 15.3], [6.9, 14.4], [9.4, 13.6]], a = [[0, 16.2]]; h.forEach(([u, v], i) => { a.push([u, v]); a.push([u + 0.02, i < 3 ? h[i + 1][1] : 12.9]); }); return [...a, ...a.slice().reverse().map(([u, v]) => [L - u, v])]; };
    const x0 = XW, x1 = -HM, c = CW - x0, front = F(x0, 0, x1, 0), left = F(x0, ZR, x0, 0), right = F(x1, 0, x1, ZR), rear = F(x1, ZR, x0, ZR), fq = [D.wx[0], D.wx[2]].map((u) => [c + u, D.low]), sd = (m) => D.sz.map((z) => [m(z), D.low]);
    for (const [f, qs] of [[front, [...fq, [c, D.wide]]], [left, sd((z) => D.deep + z)], [right, sd((z) => -z)], [rear, D.wx.map((u) => [f0(u), D.low])]]) {
      stoneWall(f, 'W', qs, { top: top(f.L) });
      for (const [u, q] of qs) { voussoirs(G('b_dressed'), f.P, u, q, q === D.wide ? 9 : 7); bx(G('b_dressed'), f.P, u - q.half - 0.35, u + q.half + 0.35, q.v0 - 0.42, q.v0 + 0.03, -0.28, 0.6, 'dressed'); }
    }
    function f0(u) { return D.west - c - u; }
    const g = G('x_timber'); g.box('bare', [x0 + 1, -3, ZR + 1], [x1 - 1, 1.3, -1]);
    for (let z = -4; z > -36; z -= 2) g.box('timber', [x0 + 1.2, 12.0, z - 0.13], [x1 - 1.2, 12.8, z + 0.13]);        // the upper floor's joists, laid from the front
    g.box('timber', [CW - 0.4, 11.2, -37], [CW + 0.4, 12, -1.4]); for (const z of [-12, -24, -36]) g.box('timber', [CW - 0.4, 1.2, z - 0.4], [CW + 0.4, 11.2, z + 0.4]);
    for (const z of [3.2, 6.4]) for (let i = 0; i < 6; i++) { const x = x0 + 1 + i * 7.6, y = groundAt(x, z); cyl(g, 'timber', x, y - 0.5, 17 + rnd() * 1.6, z, 0.17, 0.13, 8); }       // scaffold poles
    for (const y of [5.6, 11.6]) { for (const z of [3.2, 6.4]) g.beam('timber', V(x0 - 0.6, y, z), V(x1 + 0.6, y, z), 0.24, 0.24); for (let i = 0; i < 6; i++) { const x = x0 + 1 + i * 7.6; g.beam('timber', V(x, y + 0.2, 7), V(x, y + 0.2, 0.3), 0.22, 0.22); } }
    for (let k = 0; k < 3; k++) g.box('timber', [x0 + 0.2 + k * 0.4, 11.92, 3.4 + k * 0.98], [x1 - 0.4 - k * 0.6, 12.07, 4.3 + k * 0.98]);
    const b = GS('y_blocks', 'R'); for (const [cx, cz, n] of [[-88, 17, 26], [-66, 19, 34], [-46, 16, 22], [-30, -14, 26]]) for (let i = 0; i < n; i++) {      // stone waiting to be laid
      const lay = i < n * 0.55 ? 0 : i < n * 0.86 ? 1 : 2, s = [ri(0.7, 1.35), ri(0.36, 0.5), ri(0.5, 0.75)], x = cx + ri(-5.4, 5.4) * (1 - lay * 0.28), z = cz + ri(-2.6, 2.6) * (1 - lay * 0.3), a = ri(-0.35, 0.35), A = V(Math.cos(a), 0, Math.sin(a));
      b.obox('stoneW', V(x, groundAt(x, z) + 0.35 + lay * 0.82, z), A, Y, V(-A.z, 0, A.x), s, { uvOff: [ri(0, 12), ri(0, 8)] });
    }
  }
  { // 1905, after the fire: ash and burned beams between the bare walls, and soot over the windows
    sec = 'F';
    const g = G('x_ash'), rooms = [[XW + t - 0.1, -HM - t + 0.1, -t + 0.1, 1.45], [-HM, HM, D.porch.z - t + 0.1, 0.62], [HM + t - 0.1, XE - t + 0.1, -t + 0.1, 0.25]];
    rooms.forEach(([a, b, z0, y], k) => {
      g.box('ash', [a, -4, ZR + t - 0.1], [b, y, z0]);
      const c = G('x_beams'), n = k === 1 ? 26 : 13;
      for (let i = 0; i < n; i++) { const L = ri(8, 19), an = ri(0, 6.28), x = ri(a + 3, b - 3), z = ri(ZR + 5, z0 - 3), cl = (v, lo, hi) => clamp(v, lo, hi), p0 = V(x, y - ri(0, 0.3), z), p1 = V(cl(x + Math.cos(an) * L, a + 0.6, b - 0.6), y + ri(0.2, 1) + (rnd() < 0.3 ? ri(3, 9) : 0), cl(z + Math.sin(an) * L, ZR + t + 0.6, z0 - 0.6)); c.beam('char', p0, p1, ri(0.4, 0.75), ri(0.5, 0.9)); }
      const h = G('x_rubble'); for (let i = 0; i < n * 5; i++) { const s = ri(0.25, 0.8), x = ri(a + 1, b - 1), z = ri(ZR + t + 1, z0 - 1); h.addBuffer('rubble', new THREE.DodecahedronGeometry(s, 0), new THREE.Matrix4().makeRotationY(rnd() * 6).setPosition(x, y + s * 0.25, z).scale(V(1.3, 0.8, 1))); }
    });
    const s = G('x_soot'); for (const [P, u, q] of sooty) {
      const k = q.half + ri(0.5, 1.1), v0 = q.v1 + 0.02, v1 = Math.min(v0 + ri(4, 6.5), D.top + 0.35), n = P(0, 0, -1).sub(P(0, 0, 0));
      s.quad('scorch', [P(u - k, v0, -0.11), P(u + k, v0, -0.11), P(u + k, v1, -0.11), P(u - k, v1, -0.11)], [[0.02, 0.02], [0.98, 0.02], [0.98, 0.98], [0.02, 0.98]], n);
    }
  }

  field2000((n) => GS(n, 'now'), { groundAt, high, cyl, rnd });                // the ground about 2000

  // ---------------- meshes, ground, the lane along the front (PHOTO)
  const parts = meshes(geos, M, root);
  for (const [n, m] of Object.entries(parts)) if (/^(r_rods|y_|x_soot|m_)/.test(n)) m.userData.noPrint = true;
  const land = landWithHoles(M, groundAt, [], { near: 200, cell: 5 }); root.add(land);
  const ribbon = (name, pts, w, key = 'lane') => {                                       // a strip w wide along points [x, z]
    const g = new Geo(); let s = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const n = (k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2]; };
      const [p, q, m, o] = [pts[i], pts[i + 1], n(i), n(i + 1)], e = s + Math.hypot(q[0] - p[0], q[1] - p[1]);
      g.quad(key, [V(p[0] - m[0], 0, p[1] - m[1]), V(q[0] - o[0], 0, q[1] - o[1]), V(q[0] + o[0], 0, q[1] + o[1]), V(p[0] + m[0], 0, p[1] + m[1])], [[s, 0], [e, 0], [e, w], [s, w]], Y); s = e;
    }
    const mesh = g.mesh(M, name); drape(mesh, land); mesh.receiveShadow = true; mesh.castShadow = false; mesh.userData.noPrint = true; root.add(mesh); parts[name] = mesh;
  };
  ribbon('y_lane.road', [[-190, 27], [-130, 26], [-70, 25], [0, 24.5], [70, 25], [130, 27], [190, 30]], 11);                                                                  // PHOTO, its width loosely
  ribbon('y_street.now', [[190, 142], [60, 140], [-90, 140], [-172, 137], [-198, 122], [-206, 92], [-208, 20], [-208, -60], [-206, -190]], 20, 'asphalt');                       // PHOTO: a road to the front and one to the side, their distances loosely
  ribbon('y_drive.road', [[-6, 25], [-22, 40], [-40, 64], [-60, 88], [-88, 124], [-116, 162], [-138, 192]], 11);
  { // two rows of stones beside the drive (PHOTO: the picture of about 1924)
    const rows = [[[-59, 75], [-78, 93], [-97, 112], [-117, 132], [-128, 145]], [[-63, 82], [-83, 104], [-103, 128], [-117, 145], [-125, 154]]], g = new Geo(); let k = 7; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647;
    for (const row of rows) for (let i = 0; i < row.length - 1; i++) { const [a, b] = [row[i], row[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < L; d += 0.9 + rnd() * 0.8) { const x = a[0] + (b[0] - a[0]) * d / L + rnd() - 0.5, z = a[1] + (b[1] - a[1]) * d / L + rnd() - 0.5, s = 0.22 + rnd() * 0.28; g.addBuffer('paving', new THREE.DodecahedronGeometry(s, 0), new THREE.Matrix4().makeRotationY(rnd() * 6).setPosition(x, groundAt(x, z) + s * 0.35, z).scale(V(1.35, 0.75, 1))); } }
    const m = g.mesh(M, 'y_stones.stones'); m.castShadow = m.receiveShadow = true; m.userData.noPrint = true; root.add(m); parts['y_stones.stones'] = m;
  }

  { // where the walls had stood: a strip of bare ground, with a few stones left in it (GUESS)
    const line = (k, i, pts) => {
      ribbon(`y_foot${i}.${k}`, pts, 2.2, 'bare'); const g = new Geo();
      for (let j = 0; j < pts.length - 1; j++) { const [a, b] = [pts[j], pts[j + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 1; d < L; d += ri(1.2, 5)) { const x = a[0] + (b[0] - a[0]) * d / L + ri(-0.6, 0.6), z = a[1] + (b[1] - a[1]) * d / L + ri(-0.6, 0.6), s = ri(0.22, 0.6); g.addBuffer('rubble', new THREE.DodecahedronGeometry(s, 0), new THREE.Matrix4().makeRotationY(rnd() * 6).setPosition(x, groundAt(x, z) + s * 0.1, z).scale(V(1.4, 0.7, 1))); } }
      const m = g.mesh(M, `y_left${i}.${k}`); m.castShadow = m.receiveShadow = true; m.userData.noPrint = true; root.add(m); parts[m.name] = m;
    }, e = 0.9;
    line('OW', 0, [[-HM - e, -e], [XW + e, -e], [XW + e, ZR + e], [-HM - e, ZR + e]]); line('OE', 0, [[HM + e, -e], [XE - e, -e], [XE - e, ZR + e], [HM + e, ZR + e]]);
    line('OM', 0, [[-HM - e, -e], [-HM - e, ZR + e], [HM + e, ZR + e], [HM + e, -e]]); line('OM', 1, [[-HM, D.porch.z - e], [HM, D.porch.z - e]]);
  }
  { // the live oaks grown up in front of the east half (PHOTO: the plate in Hall; their places and sizes loosely)
    const oaks = new THREE.Group();
    [[14, 24, 0.72, 1.6, 12], [30, 15, 0.8, 1.7, 21], [57, 18, 0.72, 1.45, 33]].forEach(([x, z, k, wide, seed]) => { const o = makeTrees({ n: 0, seed, ground: 0, detail: high ? 2 : 1, at: [[0, 0, 'broad', k]] }); o.scale.set(wide, 1, wide); o.position.set(x, groundAt(x, z) - 0.3, z); oaks.add(o); });       // live oaks are as wide as they are tall
    oaks.traverse((o) => { o.name = `trees: ${o.name}`; o.userData.noPrint = true; }); root.add(oaks); parts['y_oaks.oak'] = oaks;
  }

  { const o = trees2000(groundAt, high); o.traverse((m) => { m.name = `trees: ${m.name}`; m.userData.noPrint = true; }); root.add(o); parts['y_woods.now'] = o; }

  // ---------------- the years (the page's buttons), and what stands in each
  const JOINED = ['middle', 'whole', 'bertha', 'fire', 'photo', 'late', 'remnant'], ROOFED = JOINED.filter((y) => y !== 'fire'), EAST = ['whole', 'bertha', 'fire', 'photo', 'late'], EASTF = ['whole', 'bertha', 'photo', 'late'];
  const SHOW = {
    R: ['rise'], W: ['first', ...EAST, 'middle'], Wf: ['first', 'middle', ...EASTF], W1: ['first'], W1f: ['first'], Wi: JOINED, Wif: ROOFED, M: JOINED, Mf: ROOFED, Ei: JOINED, E: EAST, Ef: EASTF,
    LW: ['middle', ...EASTF], LE: EASTF, Ve: ['middle', 'remnant'], Vw: ['remnant'], rail: ['middle', 'whole', 'bertha', 'photo'], louv: ['middle', 'whole', 'bertha', 'photo'], rod: ['photo'], tie: ['photo', 'late'], F: ['fire'],
    road: ['first', ...JOINED, 'gone'], stones: ['photo'], OW: ['remnant', 'gone'], OE: ['remnant', 'gone'], OM: ['gone'], oak: ['late', 'remnant', 'gone'], now: ['modern'],
  };
  const stand = () => { for (const [n, m] of Object.entries(parts)) { const s = SHOW[n.split('.').pop()]; if (!s) throw new Error(`${n}: in no year`); m.visible = s.includes(st.year); } };
  const setFinish = (n, v) => { st[n] = v; if (n === 'year') { stand(); if (v === 'modern') M.grass.color.setRGB(4.3, 1.95, 1.9); else M.grass.color.setHex(0xe6e0bf); } for (const k of ['W', 'M', 'E']) M['stone' + k].color.setHex(st.stages === 'on' ? STAGE[k] : STONE); };
  setFinish('stages', 'off'); setFinish('year', 'photo');
  return { root, parts, materials: M, setFinish, onCut: () => {}, doors: [], canStand: () => false, via: () => [], floors: [], state: st, noGroundPlane: true, groundAt };
}
