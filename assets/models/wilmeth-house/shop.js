// J. B. Wilmeth's blacksmith shop, behind the house, where the McKinney church first met: part of the Wilmeth model (wilmeth-house-model.js has the units and axes).
//
// REC: a blacksmith shop in the back yard, set up in 1846 before the house was begun, "seated with split logs" for the church in 1847; "a complete set of blacksmith
// tools" came in the wagons (_states/texas/wilmeth2.htm, wilmeth,jb.htm, books/MatthewsPapers.pdf). GUESS: everything else. Logs, not boards, because the house's lumber had
// to be hauled from Jefferson by ox team. The tools are the usual ones of a smith of the time; no list of Wilmeth's is known.
import * as THREE from 'three';
import { V, Y, Geo, std, logWall, makeCourses, snapToCourses, openingFrame, roofPlane, slab, rect, seeded } from '../kit.js';
import { wallFrame } from '../storeys.js';

export const shopMaterials = (T) => ({
  log1: std({ map: T.logFace, color: 0xc9bda9, roughness: 0.95 }), log2: std({ map: T.logFace, color: 0xb5a893, roughness: 0.95 }), log3: std({ map: T.logFace, color: 0xa39682, roughness: 0.95 }),
  logEnd: std({ map: T.endGrain, color: 0xc2b093, roughness: 0.95 }), daub: std({ map: T.chinkMud, color: 0xcdb898, roughness: 1 }),
  shake: std({ map: T.shakes, color: 0xb5a995, roughness: 0.96 }), shakeUnder: std({ map: T.shakesUnder, color: 0xa08d75, roughness: 0.96 }), rough: std({ map: T.boards, color: 0xa8967c, roughness: 0.96 }),
  split: std({ map: T.timber, color: 0xd9bd90, roughness: 0.85 }), bark: std({ map: T.logFaceDark, color: 0x8d7a64, roughness: 1 }),
  rubble: std({ map: T.rubble, color: 0xa1968a, roughness: 1 }), smokedStone: std({ map: T.rubble, color: 0x5c534a, roughness: 1 }),
  coal: std({ color: 0x1d1a18, roughness: 1 }), trodden: std({ map: T.earth, color: 0x9d978c, roughness: 1 }),
  steel: std({ color: 0x55534f, roughness: 0.42, metalness: 0.65 }), black: std({ color: 0x2a2826, roughness: 0.6, metalness: 0.45 }),
  hide: std({ color: 0x4a2f20, roughness: 0.75 }), water: std({ color: 0x2f3a3a, roughness: 0.08, metalness: 0.2 }),
});

export function buildShop(G, s, groundAt) {
  const t = 0.5, mx = (s.x0 + s.x1) / 2, zc = (s.z0 + s.z1) / 2, y = groundAt(mx, s.z1) + 0.07, H = 7.8, top = y + H, n = 8, rand = seeded(47);
  const W = { f: wallFrame(s.x0, s.z1, s.x1, s.z1), e: wallFrame(s.x1, s.z1, s.x1, s.z0), b: wallFrame(s.x1, s.z0, s.x0, s.z0), w: wallFrame(s.x0, s.z0, s.x0, s.z1) };
  const keys = { log: ['log1', 'log2', 'log3'], end: 'logEnd', chink: 'daub' }, walls = G('y_shop'), DOOR = 2.6;
  // ---------------- log walls: the logs of the ends lie half a log higher than those of the front and back, as notched corners do
  const cF = makeCourses(y, top, n, { seed: 11 }), cS = makeCourses(y, top, n, { seed: 12, offset: 0.5 });
  const head = snapToCourses(cF, y, y + 6.7)[1], uw = s.z1 + 75.6, win = [uw - 1.2, uw + 1.2, ...snapToCourses(cS, y + 3.4, y + 5.6)];
  const run = (w, courses, holes, seed) => logWall(walls, w.P, { courses, t, holes, keys, seed, ends: [-0.55, w.L + 0.55], u0: 0, u1: w.L, chink: [0.12, w.L - 0.12] });
  const mid = W.f.L / 2, dh = [mid - DOOR, mid + DOOR, y - 1, head];
  run(W.f, cF, [dh], 21); run(W.b, cF, [], 22); run(W.e, cS, [win], 23); run(W.w, cS, [], 24);
  const sill = (w, v1, holes = []) => slab(walls, { front: 'rubble', back: 'rubble', side: 'rubble' }, w.P, rect(0.03, w.L - 0.03, y - 0.8, v1), { holes, w0: 0.07, w1: t - 0.05 });
  sill(W.f, y + 0.02); sill(W.b, y + 0.02); sill(W.e, cS[0][0] + 0.03); sill(W.w, cS[0][0] + 0.03);
  openingFrame(walls, 'split', W.f.P, dh[0], dh[1], y, head, t, { b: 0.16, sill: false, face: 0 }); openingFrame(walls, 'split', W.e.P, ...win, t, { b: 0.13, face: 0 });
  // two plank doors standing open against the wall, and the window's shutter
  for (const k of [-1, 1]) { const a = mid + k * (DOOR + 0.05), b = a + k * (DOOR - 0.05), [u0, u1] = [Math.min(a, b), Math.max(a, b)], d = G('y_shopdoors'); slab(d, { front: 'rough', back: 'rough', side: 'rough' }, W.f.P, rect(u0, u1, y + 0.15, head - 0.1), { w0: -0.22, w1: -0.1 }); for (const v of [0.9, 5.4]) slab(d, { front: 'split', back: 'split', side: 'split' }, W.f.P, rect(u0 + 0.1, u1 - 0.1, y + v, y + v + 0.5), { w0: -0.3, w1: -0.22 }); }
  slab(G('y_shopdoors'), { front: 'rough', back: 'rough', side: 'rough' }, W.e.P, rect(win[1] + 0.05, win[1] + 2.4, win[2] + 0.02, win[3] - 0.02), { w0: -0.2, w1: -0.1 });
  // ---------------- a board roof on pole rafters, the gables boarded
  const rise = 5, hw = (s.z1 - s.z0) / 2 + 0.9, ye = cS[n - 1][1] + 0.02 - rise * 0.9 / hw, sl = Math.hypot(hw, rise), roof = G('y_shoproof'), X = [s.x0 - 0.95, s.x1 + 0.95];
  for (const k of [-1, 1]) {
    const U = V(0, rise, -k * hw).divideScalar(sl), N = V(0, hw, k * rise).divideScalar(sl), R = (u, q, d) => V(u, ye, zc + k * hw).addScaledVector(U, q).addScaledVector(N, d);
    roofPlane(roof, { top: 'shake', under: 'shakeUnder', edge: 'rough' }, R, X[0], X[1], 0, sl, 0.14);
    for (let i = 0; i < 8; i++) { const x = s.x0 + 0.5 + i * (s.x1 - s.x0 - 1) / 7; roof.beam('log3', R(x, 0.35, -0.17), R(x, sl - 0.1, -0.17), 0.3, 0.3, { uvOff: [i * 1.3, 0], up: N }); }
  }
  roof.beam('rough', V(X[0], ye + rise + 0.18, zc), V(X[1], ye + rise + 0.18, zc), 0.7, 0.1);
  for (const w of [W.e, W.w]) { const v0 = cS[n - 1][1] - 0.04, pk = ye + rise - 0.12, half = (pk - v0) * hw / rise; slab(walls, { front: 'rough', back: 'rough', side: 'rough' }, w.P, [[w.L / 2 - half, v0], [w.L / 2 + half, v0], [w.L / 2, pk]], { w0: 0.1, w1: 0.2 }); }
  for (const w of [W.f, W.b]) walls.beam('log2', w.P(-0.5, cF[n - 1][1] + 0.26, 0.25), w.P(w.L + 0.5, cF[n - 1][1] + 0.26, 0.25), 0.5, 0.62);          // the plate
  for (const x of [s.x0 + 4.6, mx, s.x1 - 4.6]) roof.beam('log3', V(x, top - 0.1, s.z0 + 0.3), V(x, top - 0.1, s.z1 - 0.3), 0.42, 0.42, { uvOff: [x, 0.3] });
  G('y_shopfloor').box('trodden', [s.x0 + 0.2, y - 0.6, s.z0 + 0.2], [s.x1 - 0.2, y, s.z1 - 0.05]);

  // ---------------- "seated with split logs" (REC): half logs, the flat side up, on pegs. How many, and how set, GUESS
  const f = G('y_shopseats'), rows = [-66.9, -69.1, -71.3], seatX = [[s.x0 + 1.1, mx - 1.45], [mx + 1.45, s.x1 - 1.1]], SH = 1.5;
  for (const z of rows) for (const [a, b] of seatX) {
    const r = 0.5 + rand() * 0.08, e = [a + (rand() - 0.5) * 0.3, b + (rand() - 0.5) * 0.3], dz = (rand() - 0.5) * 0.12, arc = [[-r, 0]];
    for (let i = 1; i < 9; i++) { const q = Math.PI * (1 + i / 9); arc.push([Math.cos(q) * r, Math.sin(q) * r]); } arc.push([r, 0]);
    const P = (u, v, w) => V(u, y + SH + v, z + dz + w), bow = new Geo(); bow.sweep('bark', P, arc, e[0], e[1], { capKey: 'logEnd', capUV: (q) => [q[0] * 0.9 + 0.5, q[1] * 0.9 + 0.5] });
    for (const [k, g] of bow.groups) { const h = f._g(k); h.p.push(...g.p); h.n.push(...g.n); h.u.push(...g.u); }
    f.quad('split', [P(e[0], 0.004, -r), P(e[1], 0.004, -r), P(e[1], 0.004, r), P(e[0], 0.004, r)], [[e[0], 0], [e[1], 0], [e[1], 1], [e[0], 1]].map(([u, v]) => [u + z, v]), Y);
    for (const x of [e[0] + 0.8, e[1] - 0.8]) for (const q of [-1, 1]) f.beam('split', V(x, y, z + dz + q * 0.52), V(x, y + SH - 0.25, z + dz + q * 0.2), 0.17, 0.17);
  }

  // ---------------- the forge, of field stone, with its flue: GUESS
  const g = G('y_shopforge'), fx = [s.x0 + 0.6, s.x0 + 4.6], fz = [s.z0 + 0.55, s.z0 + 3.9], fy = y + 2.6, box = (k, a, b, c, d, e, h) => g.box(k, [a, b, c], [d, e, h]);
  box('rubble', fx[0], y - 0.3, fz[0], fx[1], fy - 0.18, fz[1]); for (const [a, c, d, h] of [[fx[0] - 0.08, fz[0], fx[0] + 0.9, fz[1] + 0.1], [fx[1] - 0.9, fz[0], fx[1] + 0.08, fz[1] + 0.1], [fx[0] + 0.9, fz[1] - 0.75, fx[1] - 0.9, fz[1] + 0.1], [fx[0] + 0.9, fz[0], fx[1] - 0.9, fz[0] + 0.9]]) box('rubble', a, fy - 0.2, c, d, fy + 0.02, h);
  for (let i = 0; i < 70; i++) { const a = rand() * 6.28, q = Math.sqrt(rand()) * 0.95, r = 0.09 + rand() * 0.09; g.obox('coal', V(mx - 6.4 + Math.cos(a) * q * 1.1, fy - 0.12 + (1 - q) * 0.2, fz[0] + 1.75 + Math.sin(a) * q * 0.85), V(Math.cos(a), 0, Math.sin(a)), Y, V(-Math.sin(a), 0, Math.cos(a)), [r, r * 0.7, r * 0.8]); }
  const cx = (fx[0] + fx[1]) / 2; for (const k of [-1, 1]) box('smokedStone', cx + k * 1.35 - 0.3, fy, fz[0], cx + k * 1.35 + 0.3, fy + 2, fz[0] + 1.5); box('smokedStone', cx - 1.1, fy, fz[0], cx + 1.1, fy + 2, fz[0] + 0.45);
  const flare = (k, y0, y1, a, b) => { const c = (q, v) => [V(cx - q[0], v, fz[0]), V(cx + q[0], v, fz[0]), V(cx + q[0], v, fz[0] + q[1]), V(cx - q[0], v, fz[0] + q[1])], A = c(a, y0), B = c(b, y1), O = V(cx, (y0 + y1) / 2, fz[0] + 0.7); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, m = A[i].clone().add(B[j]).multiplyScalar(0.5).sub(O).setY(0), L = A[i].distanceTo(A[j]); g.quad(k, [A[i], A[j], B[j], B[i]], [[0, y0], [L, y0], [L, y1], [0, y1]], m); } g.quad(k, A, [[0, 0], [2, 0], [2, 2], [0, 2]], Y.clone().negate()); };
  flare('rubble', fy + 2, fy + 3.6, [1.65, 1.6], [0.95, 1.4]); const ct = ye + rise + 1.5; box('rubble', cx - 0.95, fy + 3.6, fz[0], cx + 0.95, ct, fz[0] + 1.4); box('coal', cx - 0.5, ct, fz[0] + 0.35, cx + 0.5, ct + 0.03, fz[0] + 1.05);

  // ---------------- the bellows, between two posts, worked by a pole overhead
  const L = G('y_shoptools'), bz = fz[0] + 1.75, by = y + 2.3, out = [[0, 0.13], [0.9, 0.5], [1.9, 1.0], [2.8, 1.22], [3.5, 1.1], [3.95, 0.7], [4.1, 0]];
  const shape = (q) => { const p = [...out.map(([a, b]) => [a, b * q]), ...out.slice(0, -1).reverse().map(([a, b]) => [a, -b * q])], S = new THREE.Shape(); p.forEach(([a, b], i) => (i ? S.lineTo(a, b) : S.moveTo(a, b))); return S; };
  const plate = (k, q, h, dy) => L.addBuffer(k, new THREE.ExtrudeGeometry(shape(q), { depth: h, bevelEnabled: false }), new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(fx[1] + 0.35, by + dy, bz), 0.8);
  plate('split', 1.04, 0.12, 0); for (const i of [0, 1, 2, 3]) { plate('hide', 0.9, 0.16, 0.12 + i * 0.24); plate('hide', 0.99, 0.08, 0.28 + i * 0.24); } plate('split', 1.04, 0.12, 1.08);
  const cyl = (k, a, b, r0, r1 = r0, seg = 12) => { const d = b.clone().sub(a), h = d.length(), m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.normalize())).setPosition(a.clone().add(b).multiplyScalar(0.5)); L.addBuffer(k, new THREE.CylinderGeometry(r1, r0, h, seg), m); };
  cyl('black', V(fx[1] + 0.5, by + 0.35, bz), V(fx[1] - 0.3, by + 0.02, bz), 0.15, 0.09);
  for (const k of [-1, 1]) L.box('rough', [fx[1] + 2.9, y, bz + k * 1.42 - 0.12], [fx[1] + 3.15, y + (k > 0 ? 6 : 3.6), bz + k * 1.42 + 0.12]); L.box('rough', [fx[1] + 2.9, by - 0.25, bz - 1.42], [fx[1] + 3.15, by, bz + 1.42]);
  L.beam('split', V(fx[1] + 4.3, y + 5.5, bz + 1.5), V(fx[1] - 0.9, y + 6.2, bz + 1.72), 0.14, 0.16); cyl('black', V(fx[1] + 4.1, y + 5.45, bz + 1.5), V(fx[1] + 4.0, by + 0.06, bz + 0.2), 0.025, 0.025, 6);

  // ---------------- anvil on a block; the slack tub; a bench with a leg vise; tongs, hammers and bar iron
  const A = [fx[1] + 0.5, s.z0 + 6.1], ay = y + 1.75; cyl('bark', V(A[0], y, A[1]), V(A[0], ay, A[1]), 0.72, 0.66, 16); L.addBuffer('logEnd', new THREE.CircleGeometry(0.66, 20), new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(A[0], ay + 0.004, A[1]));
  const ab = (a, b, c, h0, h1) => L.box('steel', [A[0] - a, ay + h0, A[1] - c], [A[0] + b, ay + h1, A[1] + c]); ab(0.45, 0.45, 0.28, 0, 0.16); ab(0.3, 0.3, 0.2, 0.16, 0.28); ab(0.2, 0.2, 0.14, 0.28, 0.5); ab(0.42, 0.34, 0.17, 0.5, 0.62); ab(0.66, 0.42, 0.19, 0.62, 0.84); cyl('steel', V(A[0] + 0.42, ay + 0.71, A[1]), V(A[0] + 1.12, ay + 0.78, A[1]), 0.15, 0.025);
  const hammer = (c, d, hl = 1.15, sz = 0.085) => { const a = V(Math.cos(d), 0, Math.sin(d)), b = V(-Math.sin(d), 0, Math.cos(d)); L.beam('split', c, c.clone().addScaledVector(a, hl), 0.075, 0.095); L.obox('steel', c, b, Y, a, [sz * 2.4, sz, sz]); };
  hammer(V(A[0] - 0.35, ay + 0.94, A[1] + 0.02), 0.5);
  const tub = [s.x0 + 1.5, s.z0 + 5.2]; { const m = (q) => new THREE.Matrix4().setPosition(tub[0], y + q, tub[1]); L.addBuffer('rough', new THREE.CylinderGeometry(0.85, 0.74, 1.7, 22, 1, true), m(0.85)); const inn = new THREE.CylinderGeometry(0.78, 0.68, 1.68, 22, 1, true); inn.scale(-1, 1, 1); L.addBuffer('rough', inn, m(0.85)); L.addBuffer('water', new THREE.CircleGeometry(0.79, 22), new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(tub[0], y + 1.42, tub[1])); L.addBuffer('rough', new THREE.RingGeometry(0.77, 0.86, 22), new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(tub[0], y + 1.7, tub[1])); for (const q of [0.4, 1.3]) L.addBuffer('black', new THREE.CylinderGeometry(0.775 + q * 0.062, 0.765 + q * 0.062, 0.13, 22, 1, true), m(q)); }
  const wb = { x0: s.x1 - 2.5, x1: s.x1 - 0.6, z0: s.z0 + 0.9, z1: s.z0 + 6.6, h: y + 2.85 }; L.box('split', [wb.x0, wb.h - 0.22, wb.z0], [wb.x1, wb.h, wb.z1]); for (const x of [wb.x0 + 0.2, wb.x1 - 0.2]) for (const z of [wb.z0 + 0.3, wb.z1 - 0.3]) L.box('rough', [x - 0.15, y, z - 0.15], [x + 0.15, wb.h - 0.22, z + 0.15]); L.box('rough', [wb.x0 + 0.1, y + 0.7, wb.z0 + 0.2], [wb.x1, y + 0.8, wb.z1 - 0.2]);
  const vx = wb.x0 - 0.16, vz = wb.z1 - 1.3; L.box('black', [vx - 0.1, y, vz - 0.12], [vx + 0.1, wb.h + 0.35, vz + 0.12]); L.box('black', [vx - 0.36, y + 1.5, vz - 0.1], [vx - 0.18, wb.h + 0.35, vz + 0.1]); for (const [a, b] of [[-0.42, -0.14], [-0.14, 0.14]]) L.box('steel', [vx + a, wb.h + 0.25, vz - 0.22], [vx + b - 0.02, wb.h + 0.45, vz + 0.22]); cyl('steel', V(vx - 0.75, wb.h - 0.1, vz), V(vx, wb.h - 0.1, vz), 0.06); cyl('steel', V(vx - 0.68, wb.h - 0.1, vz - 0.4), V(vx - 0.68, wb.h - 0.1, vz + 0.4), 0.03, 0.03, 8);
  for (const [z, d, l, q] of [[wb.z0 + 0.9, 2.8, 1.2, 0.09], [wb.z0 + 1.9, 3.4, 1.1, 0.07], [wb.z0 + 2.8, 2.9, 1.25, 0.1]]) hammer(V(wb.x1 - 0.5, wb.h + q, z), d, l, q);
  const rz = s.z0 + t + 0.14, ry = y + 5.3, rx = [mx + 0.9, mx + 5.2]; L.beam('split', V(rx[0], ry, rz), V(rx[1], ry, rz), 0.12, 0.3);
  for (let i = 0; i < 5; i++) { const x = rx[0] + 0.45 + i * 0.86, h = 1.7 + rand() * 0.5, z = rz + 0.12; for (const k of [-1, 1]) { L.beam('black', V(x + k * 0.1, ry + 0.22, z), V(x - k * 0.025, ry - h * 0.72, z), 0.05, 0.06); L.beam('black', V(x - k * 0.025, ry - h * 0.72, z), V(x - k * 0.13, ry - h * 0.86, z), 0.06, 0.07); L.beam('black', V(x - k * 0.13, ry - h * 0.86, z), V(x - k * 0.02, ry - h, z), 0.06, 0.07); } L.box('black', [x - 0.16, ry + 0.15, rz - 0.02], [x + 0.16, ry + 0.2, rz + 0.16]); }
  for (let i = 0; i < 5; i++) L.beam('black', V(s.x1 - 0.95 - i * 0.2, y, s.z0 + 1.6 + (i % 2) * 0.12 - 0.75), V(s.x1 - 0.72 - i * 0.14, y + 5.2 + (i * 37 % 10) / 9, s.z0 + 0.62), 0.06, 0.06);
  const bin = [mx + 0.2, s.z0 + 0.75, mx + 2, s.z0 + 2.2]; L.box('rough', [bin[0], y, bin[1]], [bin[2], y + 1.15, bin[3]]); for (let i = 0; i < 60; i++) { const r = 0.1 + rand() * 0.08; L.obox('coal', V(bin[0] + 0.15 + rand() * 1.5, y + 1.15 + rand() * 0.1, bin[1] + 0.15 + rand() * 1.15), V(1, 0, 0), Y, V(0, 0, 1), [r, r * 0.7, r * 0.8]); }

  // ---------------- where a visitor may stand; the way in and out
  const inIt = (x, z) => x > s.x0 - 0.5 && x < s.x1 + 0.5 && z < s.z1 + 3 && z > s.z0 - 0.5;
  const canStand = (x, z) => {
    if (Math.abs(x - mx) < DOOR - 0.8 && z > s.z1 - 1.5 && z < s.z1 + 1) return y;
    if (x < s.x0 + 1.3 || x > s.x1 - 1.3 || z < s.z0 + 1.4 || z > s.z1 - 1.3) return null;
    if (rows.some((r) => Math.abs(z - r) < 0.75) && seatX.some(([a, b]) => x > a - 0.4 && x < b + 0.4)) return null;
    if ((x < fx[1] + 4.9 && z < fz[1] + 0.6) || (x > wb.x0 - 1 && z < wb.z1 + 0.5) || (x > bin[0] - 0.5 && x < bin[2] + 0.5 && z < bin[3] + 0.5)) return null;
    return Math.hypot(x - A[0], z - A[1]) < 1.5 || Math.hypot(x - tub[0], z - tub[1]) < 1.3 ? null : y;
  };
  const row = (z) => z > rows[2] - 0.8, eye = (x, z, h) => [x, h, z];
  const via = (a, b) => ((row(a.z) || row(b.z)) && Math.abs(a.z - b.z) > 0.9 ? [eye(mx, Math.max(a.z, rows[2] - 1.3), a.y), eye(mx, Math.max(b.z, rows[2] - 1.3), b.y)] : []);     // by the aisle, not over the seats
  const door = { id: 'the blacksmith shop', pivot: new THREE.Group(), angle: 1.6, closeAfter: false, view: 'shopin', outside: 'shop', hit: (p, cam) => (inIt(cam.x, cam.z) ? p.z > s.z1 + 0.1 : cam.z > s.z1 && p.y < head && p.z > s.z0 && p.z < s.z1 + 0.4 && (p.z < s.z1 - 0.1 ? p.x > s.x0 && p.x < s.x1 : Math.abs(p.x - mx) < DOOR * 2)),       // what is seen through the doorway, or the open doors; from inside, whatever lies out of doors
    route: { out: [mx, y, s.z1 + 8], mid: [mx, y, s.z1], in: [mx, y, s.z1 - 1.6] } };
  return { y, inIt, canStand, via, door, lamps: [[mx, y + 5.6, s.z1 - 3.2, 20], [s.x1 - 3.4, y + 5.4, s.z0 + 5, 15], [mx - 3.2, y + 6, s.z0 + 5.6, 14]] };
}
