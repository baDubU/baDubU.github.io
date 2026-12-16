// Cane Ridge: how the inside was furnished before 1932 (I-117, 2026-12-12), from James R. Rogers, The Cane Ridge
// Meeting-House (1910; content/site/books/cane-ridge-meeting-house-rogers-1910.pdf). Rogers's grandfather William Rogers was
// an officer of the church for fifty years and remembered the house from 1798.
//   R31/R32/R37/R38: printed pages 31, 32, 37, 38 (PDF pages 35, 36, 41, 42). PHOTO: the plate "Auditorium View" (PDF page 19),
//   the room looking east along the aisle, by 1910. Its scale: the room's width on the end wall gives about 52 px per foot
//   there, the line of the pew tops the eye's height (about 5 ft). Sizes from it are good to about 10 per cent.
//   GUESS: no source. See planning/3d-models/cane-ridge/MODEL-SPEC.md, "The furnishings".
// Same axes as cane-ridge-model.js: feet, x east, y up, z south, the main floor y = 0.
import * as THREE from 'three';
import { V, Y, slab, rect, frameP, PLAN, roundArc, archPoly, bench, seeded } from '../kit.js';
import { place, chair } from '../furniture.js';

export const F = {
  // ---- the first boxed pulpit: "boxed up, with entrance at the side reached by several steps, and its elevation was so
  // considerable that the speaker literally looked down upon his audience" (R31); "eight feet in width and six in height" (R38)
  pulpit: { half: 4.0, top: 6.0, floor: 3.0, front: -11.6, door: [-14.15, -12.35], rise: 0.6 },   // floor, depth, steps: GUESS
  // ---- "an open square with the communion table near the center" (R38)
  square: { x: 0, z: -6.2 },
  // ---- "The pair of chandeliers ... about twenty feet apart" (R37)
  chandelier: { xs: [-10, 10], y: 8.7, arms: 6 },                                                  // height, number of arms: GUESS
  // ---- 1882-1932, the plate: aisle about 7 1/2 ft; stove near the middle; table, pulpit and panel at the east end
  east: { aisle: 3.75, pewL: 10.2, firstPew: 9.4, stove: 0.4, table: 13.4, platform: 18.2, pulpit: 20.9, lamp: 10.5 },
};

export const furnishingMaterials = (T, std) => ({
  puncheon: std({ map: T.timber, color: 0xc2a67e, roughness: 0.85 }),                              // split ash, hewn with the broadaxe
  clapOak: std({ map: T.timber, color: 0xd6bf98, roughness: 0.92 }),
  clapDark: std({ map: T.timber, color: 0xb89d78, roughness: 0.92 }), lap: std({ color: 0x33271b, roughness: 1 }),
  plank: std({ map: T.timber, color: 0xc08c58, roughness: 0.6 }),
  cream: std({ color: 0xe9e3d2, roughness: 0.6 }), creamDark: std({ color: 0x54402e, roughness: 0.5 }),
  carpet: std({ color: 0x5f5144, roughness: 1 }),
  pewOld: std({ map: T.timber, color: 0x7d5a3e, roughness: 0.6 }), pewOldEnd: std({ map: T.timber, color: 0xa98460, roughness: 0.6 }),   // PHOTO: dark seats, paler ends
  stove: std({ color: 0x6f6d69, roughness: 0.42, metalness: 0.65 }), pipe: std({ color: 0x3c3a37, roughness: 0.6, metalness: 0.45 }),
  zinc: std({ color: 0x9d9a90, roughness: 0.65, metalness: 0.25 }),
  white: std({ color: 0xf1efe6, roughness: 0.6 }), tin: std({ color: 0xbcbdb8, roughness: 0.35, metalness: 0.8 }), tallow: std({ color: 0xf0e6c8, roughness: 0.5 }),
  cord: std({ color: 0x8d7a58, roughness: 1 }),
  fuOak: std({ map: T.timberDark, color: 0xb08a62, roughness: 0.55 }), fuRush: std({ color: 0xb59a62, roughness: 0.9 }),
  linen: std({ color: 0xf6f3ea, roughness: 0.95, side: THREE.DoubleSide }), brass: std({ color: 0xa08040, roughness: 0.35, metalness: 0.8 }),
  shadeGlass: std({ color: 0xf4f1e6, roughness: 0.3, transparent: true, opacity: 0.75, depthWrite: false }),
  wick: std({ color: 0xffedc0, emissive: 0xffcf80, emissiveIntensity: 1.1 }),
});

// D: the model's table of sizes. outline: the floor's plan. Parts made (each shown or hidden by cane-ridge-model.js):
// floorPuncheon, benchesPuncheon, galleryPuncheon, benchesBacked, pulpitRaised, pulpitClap, pulpitPlank, square, chandeliers,
// east1882, eastLamp (its pews: pewsE in cane-ridge-model.js).
export function buildFurnishings(G, D, { t, IX, IZ, AX, LZ, AN, AS }) {
  const r = seeded(29), north = V(0, 0, -1), zb = -(LZ + AN - t);

  // ---------------- "the floors and seats were of puncheons smoothed with broadax" (William Rogers of 1798, R32)
  {
    const g = G('floorPuncheon');
    for (let x = -IX; x < IX - 0.05;) {
      const w = Math.min(0.85 + r() * 0.5, IX - x), c = x + w / 2, a = Math.abs(c) < AX - t - 0.3, y = -r() * 0.035;
      g.box('puncheon', [x + 0.012, -0.4, a ? zb : -IZ], [x + w - 0.012, y, a ? LZ + AS - t : IZ], { uvOff: [r() * 9, r() * 4], skip: '' });
      x += w;
    }
    slab(g, { front: 'puncheon' }, PLAN, rect(-IX, IX, -IZ, IZ), { w0: -0.45, w1: -0.08, front: false });   // the dark between them
  }
  const seat = (name, x, z, L, F0 = north, y = 0) => bench(G(name), 'puncheon', V(x, y, z), F0, L, { back: false, seat: 1.5, depth: 1.05, legs: L > 9 ? 3 : 2 });
  for (const z of [-3.3, -6.0, -8.7]) for (const x of [-5.85, 5.85]) seat('benchesPuncheon', x, z, 11.0);
  for (const z of [-3.3, -6.0, -8.7, -11.4]) for (const x of [-18.0, 18.0]) seat('benchesPuncheon', x, z, 11.0);
  for (const z of [2.9, 5.6, 8.3, 11.0, 13.3]) for (const x of [-18.0, -5.85, 5.85, 18.0]) seat('benchesPuncheon', x, z, 11.0);
  for (const z of [1.6, 4.25, 6.9, 9.55, 12.2]) for (const x of [-5.6, 5.6]) seat('galleryPuncheon', x, z, 10.6, north, D.galleryY);
  for (const s of [-1, 1]) for (const k of [0, 1, 2, 3]) {
    seat('galleryPuncheon', s * (13.4 + 2.7 * k), -7.75, 11.0, V(-s, 0, 0), D.galleryY);
    seat('galleryPuncheon', s * (13.4 + 2.7 * k), 6.6, 11.0, V(-s, 0, 0), D.galleryY);
  }

  // ---------------- 1829: "benches with ample supports, both in rear and in front" (R37): the backed bench the survey drew,
  // the open square before the pulpit left clear, the end bays turned toward it (the layout: GUESS)
  for (const z of [2.9, 5.6, 8.3, 11.0, 13.3]) for (const x of [-18.0, -5.85, 5.85, 18.0]) bench(G('benchesBacked'), 'bench', V(x, 0, z), north, 11.0);
  for (const s of [-1, 1]) for (const x of [12.6, 15.5, 18.4, 21.3]) bench(G('benchesBacked'), 'bench', V(s * x, 0, -7.9), V(-s, 0, 0), 10.4);

  // ---------------- the boxed pulpit in the north offset, 1791-1882
  {
    const P = F.pulpit, h = P.half, g = G('pulpitRaised');
    slab(g, { front: 'timber', back: 'plank', side: 'timber' }, PLAN, rect(-h, h, zb, P.front - 0.1), { w0: P.floor - 0.18, w1: P.floor, front: false });
    for (const s of [-1, 1]) for (const z of [P.front - 0.12, P.door[0], P.door[1]]) if (!(s > 0 && z !== P.front - 0.12)) g.box('timber', [s * h - 0.11, 0, z - 0.11], [s * h + 0.11, P.top, z + 0.11]);
    g.box('timber', [-h - 0.16, P.top, P.front - 0.75], [h + 0.16, P.top + 0.12, P.front + 0.14]);                                    // the book board
    for (const s of [-1, 1]) g.box('timber', [s * h - 0.14, P.top, s < 0 ? P.door[1] : -IZ], [s * h + 0.14, P.top + 0.1, P.front]);
    const n = Math.round(P.floor / P.rise);                                                                                        // "several steps", at the west side (which side: GUESS)
    for (let k = 1; k < n; k++) g.box('puncheon', [-h - 0.1 - (n - k) * 0.95, 0, P.door[0] + 0.05], [-h - 0.1, k * P.rise, P.door[1] - 0.05], { uvOff: [k * 2, 0] });
    g.beam('timber', V(-h - 0.1 - (n - 1) * 0.95, 3.1, P.door[1]), V(-h, P.floor + 2.9, P.door[1]), 0.14, 0.14); g.box('timber', [-h - 0.2 - (n - 1) * 0.95, 0, P.door[1] - 0.08], [-h - 0.04 - (n - 1) * 0.95, 3.2, P.door[1] + 0.08]);
    bench(g, 'puncheon', V(0, P.floor, zb + 0.85), V(0, 0, 1), 5.2, { back: false, seat: 1.5, depth: 1.0 });
    g.box('creamDark', [-0.5, P.top + 0.12, P.front - 0.62], [0.5, P.top + 0.3, P.front - 0.02]);                                     // the Bible
    // its boards: clapboards at first ("the roof and pulpit being of clapboards", R32), tongue and grooved plank after 1829 (R38)
    const c = G('pulpitClap'), p = G('pulpitPlank');
    for (let y = 0.02; y < P.top - 0.05; y += 0.5) {
      const y1 = Math.min(y + 0.56, P.top), o = (r() - 0.5) * 0.03, oak = r() < 0.45 ? 'clapDark' : 'clapOak';
      c.box('lap', [-h - 0.04, y - 0.03, P.front - 0.1], [h + 0.04, y + 0.01, P.front + 0.02]);
      c.beam(oak, V(-h, (y + y1) / 2, P.front - 0.02 + o), V(h, (y + y1) / 2, P.front - 0.02 + o), y1 - y, 0.07, { up: V(0, 0.2, 1).normalize(), uvOff: [r() * 8, r() * 3] });
      for (const s of [-1, 1]) if (s > 0) c.beam(oak, V(s * h, (y + y1) / 2, -IZ), V(s * h, (y + y1) / 2, P.front - 0.1), y1 - y, 0.07, { up: V(s, 0.12, 0).normalize(), uvOff: [r() * 8, r() * 3] });
      c.beam(oak, V(-h, (y + y1) / 2, P.door[1]), V(-h, (y + y1) / 2, P.front - 0.1), y1 - y, 0.07, { up: V(-1, 0.12, 0).normalize(), uvOff: [r() * 8, r() * 3] });
    }
    const w = 0.42, m = Math.round(2 * h / w);
    for (let i = 0; i < m; i++) p.box('plank', [-h + i * 2 * h / m + 0.008, 0, P.front - 0.09], [-h + (i + 1) * 2 * h / m - 0.008, P.top, P.front], { uvOff: [r() * 8, r() * 3] });
    p.box('creamDark', [-h, 0, P.front - 0.1], [h, P.top, P.front - 0.085]);
    p.box('plank', [h - 0.08, 0, -IZ], [h + 0.02, P.top, P.front]); p.box('plank', [-h - 0.02, 0, P.door[1]], [-h + 0.08, P.top, P.front]);
    for (const y of [0.35, P.top - 0.3]) p.box('timber', [-h - 0.05, y - 0.22, P.front], [h + 0.05, y + 0.1, P.front + 0.07]);
  }

  // ---------------- the table in the square, "the officers of the church and the senior sisters, seated in high-back, antique
  // chairs arranged irregularly about it" (R38)
  {
    const g = G('square'), { x, z } = F.square;
    g.box('plank', [x - 2.4, 2.42, z - 1.2], [x + 2.4, 2.54, z + 1.2]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.box('plank', [x + a * 2.15 - 0.1, 0, z + b * 0.95 - 0.1], [x + a * 2.15 + 0.1, 2.42, z + b * 0.95 + 0.1]);
    g.box('plank', [x - 2.1, 2.05, z - 0.98], [x + 2.1, 2.42, z + 0.98]);
    g.box('linen', [x - 1.5, 2.54, z - 1.22], [x + 1.5, 2.565, z + 1.22]); for (const s of [-1, 1]) g.box('linen', [x - 1.5, 1.7, z + s * 1.22 - 0.012], [x + 1.5, 2.56, z + s * 1.22 + 0.012]);
    g.addBuffer('tin', new THREE.CylinderGeometry(0.2, 0.14, 0.5, 14), new THREE.Matrix4().makeTranslation(x + 0.3, 2.82, z)); g.addBuffer('tin', new THREE.CylinderGeometry(0.42, 0.36, 0.06, 20), new THREE.Matrix4().makeTranslation(x - 0.5, 2.6, z + 0.1));
    for (const [dx, dz, a] of [[-4.4, -0.9, 1.25], [-4.6, 1.5, 1.9], [4.3, 0.2, -1.5], [4.8, -2.1, -1.1], [-2.6, -3.1, 0.35], [2.7, -3.0, -0.3], [-1.5, 3.5, 2.9], [1.7, 3.3, 3.4]]) chair.ladder(place(g, x + dx, 0, z + dz, a), {});
  }

  // ---------------- the pair of chandeliers: a white wooden base "oval in shape ... about ten inches in diameter, finished with a
  // well-rounded knob"; wires "the size of a lead pencil, bent in the shape of the letter S inverted ... three feet in length", each
  // with "a small tin pan with corrugated edges" and an open cup for a tallow candle; hung on "a cord running through the ceiling
  // over pulleys" (R37)
  for (const x of F.chandelier.xs) {
    const g = G('chandeliers'), { y, arms } = F.chandelier, m4 = (a, b, c) => new THREE.Matrix4().makeTranslation(a, b, c);
    g.addBuffer('white', new THREE.SphereGeometry(0.42, 20, 14).scale(1, 1.35, 1), m4(x, y, 0)); g.addBuffer('white', new THREE.SphereGeometry(0.15, 14, 10), m4(x, y - 0.68, 0)); g.addBuffer('white', new THREE.CylinderGeometry(0.07, 0.1, 0.2, 10), m4(x, y - 0.54, 0));
    g.box('cord', [x - 0.025, y + 0.5, -0.025], [x + 0.025, D.tieY, 0.025]);
    for (let k = 0; k < arms; k++) {
      const a = (k + 0.5) * 2 * Math.PI / arms, p = (q, h) => V(x + Math.cos(a) * q, y + h, Math.sin(a) * q);
      g.addBuffer('iron', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p(0.36, 0.05), p(0.62, 0.34), p(0.98, 0.3), p(1.2, -0.06), p(1.5, -0.28), p(1.82, -0.1), p(1.92, 0.22)]), 22, 0.03, 6));
      const c = p(1.92, 0.22), n = 16, e = [];
      for (let i = 0; i < n; i++) { const b = i * 2 * Math.PI / n, q = 0.24 + (i % 2) * 0.05; e.push(V(c.x + Math.cos(b) * q, c.y + 0.07 + (i % 2) * 0.03, c.z + Math.sin(b) * q)); }
      for (let i = 0; i < n; i++) g.tri('tin', [c, e[i], e[(i + 1) % n]], [[0, 0], [1, 0], [1, 1]], Y);
      for (let i = 0; i < n; i++) g.tri('tin', [c.clone().setY(c.y - 0.01), e[i].clone().setY(e[i].y - 0.01), e[(i + 1) % n].clone().setY(e[(i + 1) % n].y - 0.01)], [[0, 0], [1, 0], [1, 1]], V(0, -1, 0));
      g.addBuffer('tin', new THREE.CylinderGeometry(0.065, 0.065, 0.13, 10), m4(c.x, c.y + 0.07, c.z)); g.addBuffer('tallow', new THREE.CylinderGeometry(0.042, 0.045, 0.5, 8), m4(c.x, c.y + 0.32, c.z)); g.addBuffer('wick', new THREE.SphereGeometry(0.035, 8, 8).scale(1, 2.2, 1), m4(c.x, c.y + 0.63, c.z));
    }
  }

  // ---------------- 1882-1932: the east end as the plate shows it (PHOTO)
  {
    const E = F.east, g = G('east1882'), m4 = (a, b, c) => new THREE.Matrix4().makeTranslation(a, b, c), wall = IX - 0.08;
    const lathe = (key, prof, x, y, z, seg = 24) => g.addBuffer(key, new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(Math.max(a, 0.001), b)), seg), m4(x, y, z));
    slab(g, { front: 'timber', back: 'carpet', side: 'cream' }, PLAN, [[E.platform, -4.8], [IX, -4.8], [IX, 4.8], [E.platform, 4.8]], { w0: 0, w1: 0.5, front: false });
    // the framed panel on the end wall behind the pulpit, 6 ft wide, its top about 6 ft 10 in. up
    g.box('cream', [wall - 0.12, 0.5, -3.0], [wall, 6.7, 3.0]);
    for (const s of [-1, 1]) g.box('creamDark', [wall - 0.24, 0.5, s * 2.85 - 0.16], [wall - 0.1, 6.7, s * 2.85 + 0.16]);
    g.box('creamDark', [wall - 0.34, 6.6, -3.2], [wall, 6.85, 3.2]);
    for (const [y0, y1] of [[4.75, 6.05]]) { for (const y of [y0, y1]) g.box('creamDark', [wall - 0.17, y - 0.05, -2.2], [wall - 0.11, y + 0.05, 2.2]); for (const z of [-2.2, 2.2]) g.box('creamDark', [wall - 0.17, y0, z - 0.05], [wall - 0.11, y1, z + 0.05]); }
    // the pulpit: a light box with two round-arched panels on its front under a dark moulded top
    const px = E.pulpit, hz = 2.15;
    g.box('cream', [px - 0.75, 0.5, -hz], [px + 0.75, 4.15, hz]); g.box('creamDark', [px - 0.85, 0.5, -hz - 0.1], [px + 0.85, 0.8, hz + 0.1]);
    g.box('creamDark', [px - 1.0, 4.15, -hz - 0.28], [px + 0.95, 4.4, hz + 0.28]);
    const P = frameP(V(px - 0.75, 0, 0), V(0, 0, 1), Y, V(1, 0, 0));
    for (const z of [-1.02, 1.02]) slab(g, { front: 'creamDark', side: 'creamDark' }, (u, v, w) => P(u + z, v, w), archPoly(roundArc(0.78, 3.0, 18), 0.78, 1.1), { holes: [archPoly(roundArc(0.68, 3.0, 18), 0.68, 1.2)], w0: -0.05, w1: 0, back: false });
    g.box('creamDark', [px - 0.75, 4.4, -0.7], [px + 0.1, 4.62, 0.7]); g.box('linen', [px - 0.7, 4.62, -0.62], [px + 0.05, 4.68, 0.62]);              // the Bible
    // a lamp on a bracket shelf each side, about 7 ft up
    for (const s of [-1, 1]) {
      const z = s * 3.75, y = 7.15;
      g.box('creamDark', [wall - 0.95, y, z - 0.65], [wall, y + 0.1, z + 0.65]); g.box('creamDark', [wall - 0.3, y - 1.3, z - 0.18], [wall, y, z + 0.18]); g.beam('creamDark', V(wall - 0.12, y - 1.1, z), V(wall - 0.75, y - 0.04, z), 0.2, 0.12);
      lathe('brass', [[0.24, 0], [0.25, 0.05], [0.08, 0.14], [0.07, 0.3], [0.22, 0.42], [0.22, 0.58], [0.09, 0.68]], wall - 0.5, y + 0.1, z, 16); lathe('shadeGlass', [[0.09, 0], [0.18, 0.2], [0.1, 0.45], [0.08, 0.75]], wall - 0.5, y + 0.78, z, 14); g.addBuffer('wick', new THREE.SphereGeometry(0.04, 8, 8).scale(1, 2, 1), m4(wall - 0.5, y + 0.95, z));
    }
    // two tall spindle-backed armchairs beside the pulpit
    for (const s of [-1, 1]) {
      const f = place(g, px + 0.9, 0.5, s * 3.55, 'w'), k = 'fuOak', sy = 1.45;
      f.box(k, [-0.8, sy - 0.12, -0.7], [0.8, sy, 0.75]);
      for (const [a, b] of [[-0.68, 0.6], [0.68, 0.6]]) f.cyl(k, 0.06, 0.06, 0, sy + 0.8, a, b, 8);
      for (const a of [-0.7, 0.7]) { f.beam(k, [a, 0, -0.6], [a * 1.02, 4.3, -0.95], 0.1, 0.1).beam(k, [a * 1.1, sy + 0.8, 0.7], [a * 1.02, sy + 0.85, -0.78], 0.14, 0.07); }
      for (let i = -3; i <= 3; i++) f.beam(k, [i * 0.17, sy + 0.2, -0.72], [i * 0.17, 3.95, -0.92], 0.05, 0.05);
      f.box(k, [-0.76, 3.85, -1.0], [0.76, 4.22, -0.86]).box(k, [-0.7, sy + 0.12, -0.78], [0.7, sy + 0.3, -0.68]); for (const z of [0.55, -0.55]) f.beam(k, [-0.66, 0.5, z], [0.66, 0.5, z], 0.06, 0.06);
    }
    // the table under a white cloth, ladder-backed chairs round it
    const tx = E.table;
    g.box('plank', [tx - 1.15, 2.4, -2.4], [tx + 1.15, 2.5, 2.4]); for (const a of [-1, 1]) for (const b of [-1, 1]) lathe('fuOak', [[0.07, 0], [0.1, 0.3], [0.07, 0.8], [0.13, 1.5], [0.1, 2.4]], tx + a * 0.9, 0, b * 2.05, 10);
    g.box('linen', [tx - 1.2, 2.5, -2.5], [tx + 1.2, 2.53, 2.5]); for (const s of [-1, 1]) { g.box('linen', [tx + s * 1.2 - 0.012, 1.35, -2.5], [tx + s * 1.2 + 0.012, 2.53, 2.5]); g.box('linen', [tx - 1.2, 1.35, s * 2.5 - 0.012], [tx + 1.2, 2.53, s * 2.5 + 0.012]); }
    for (const [x, z, a] of [[tx - 2.7, 2.7, 1.45], [tx - 2.5, -2.75, 1.75], [tx - 0.4, 4.3, 2.9], [tx + 0.1, -4.35, 0.2], [tx + 2.5, 2.6, -1.4]]) chair.ladder(place(g, x, 0, z, a), {});
    // the stove on its board near the middle of the aisle, its pipe rising through the ceiling
    const sx = E.stove;
    g.box('zinc', [sx - 1.75, 0, -2.4], [sx + 1.75, 0.06, 2.4]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { g.beam('stove', V(sx + a * 0.72, 0.72, b * 0.8), V(sx + a * 0.95, 0.3, b * 1.06), 0.22, 0.16); g.beam('stove', V(sx + a * 0.95, 0.32, b * 1.06), V(sx + a * 0.88, 0.06, b * 1.0), 0.14, 0.12); }
    g.box('stove', [sx - 0.8, 0.68, -0.88], [sx + 0.8, 1.35, 0.88]); g.box('pipe', [sx - 0.86, 0.66, -0.94], [sx + 0.86, 0.75, 0.94]); g.box('pipe', [sx - 0.83, 0.85, -0.4], [sx - 0.78, 1.2, 0.4]);
    lathe('stove', [[0.55, 1.35], [0.7, 1.45], [0.72, 1.6], [0.93, 2.15], [0.98, 2.3], [0.95, 2.36], [0.95, 3.25], [0.99, 3.32], [0.94, 3.4], [0.86, 4.15], [0.84, 4.25]], sx, 0, 0, 32); lathe('pipe', [[0.84, 4.22], [1.08, 4.3], [1.1, 4.42], [0.9, 4.52], [0.5, 4.56]], sx, 0, 0, 32);
    lathe('pipe', [[0.5, 4.54], [0.33, 7.9], [0.33, D.tieY]], sx, 0, 0, 20); lathe('pipe', [[0.37, 7.8], [0.37, 8.0]], sx, 0, 0, 20); lathe('zinc', [[0.6, 13.97], [0.34, 13.94]], sx, 0, 0, 20);
    // the hanging lamp with four arms (a part of its own: it hangs from the plaster ceiling)
    const gl = G('eastLamp'), hang = (key, prof, x, y, z, seg) => gl.addBuffer(key, new THREE.LatheGeometry(prof.map(([q, h]) => new THREE.Vector2(Math.max(q, 0.001), h)), seg), m4(x, y, z));
    const lx = E.lamp, ly = 8.7;
    gl.box('brass', [lx - 0.03, ly, -0.03], [lx + 0.03, D.tieY, 0.03]); hang('brass', [[0.02, -0.35], [0.1, -0.28], [0.05, -0.16], [0.2, -0.02], [0.18, 0.12], [0.05, 0.25]], lx, ly, 0, 16);
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + k * Math.PI / 2, p = (q, h) => V(lx + Math.cos(a) * q, ly + h, Math.sin(a) * q), c = p(1.2, 0.05);
      gl.addBuffer('brass', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p(0.12, 0), p(0.4, -0.38), p(0.85, -0.48), p(1.16, -0.2), c]), 18, 0.035, 6));
      hang('brass', [[0.05, 0], [0.2, 0.06], [0.22, 0.2], [0.1, 0.3]], c.x, c.y, c.z, 14); hang('shadeGlass', [[0.1, 0.28], [0.34, 0.45], [0.36, 0.62], [0.24, 0.8]], c.x, c.y, c.z, 16); gl.addBuffer('wick', new THREE.SphereGeometry(0.045, 8, 8).scale(1, 2, 1), m4(c.x, c.y + 0.45, c.z));
    }
  }
}
