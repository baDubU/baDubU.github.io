// A camp-meeting ground: the preaching stand, log seats, raised fires and tents of the revival years (I-129, 2026-12-12).
// Shared by Cane Ridge (August 1801) and Old Concord (June 1801). No picture of either ground exists. What it rests on:
//
// ROGERS 1889: John Rogers's account of a conference in the woods of Warren County, Ohio (W. C. Rogers, Recollections of Men
//   of Faith, 1889, pp. 170-171): "A rude stand was made, some three or four feet high, with a puncheon or slab floor, some
//   ten feet long and five or six feet wide, with a board in front on which to put a book ... It was covered with a thick
//   layer of green brush. There were three or four rows of seats, with two or [more] aisles between them leading down towards
//   the stand. For lights we had scaffolds erected all round the seats, some half dozen of them. They were set up on forks,
//   some [five] feet high and as many square with a bottom of timber thoroughly covered with dirt. Fires were then built in
//   the middle of these scaffolds". That is Ohio, and no account of Cane Ridge has them.
// DAVIDSON 1847: Robert Davidson, History of the Presbyterian Church in the State of Kentucky, pp. 137-138, on Cane Ridge itself:
//   "The glare of the blazing camp-fires ... reflected back from long ranges of tents": fires on the ground, before the tents.
// ROGERS 1910: James R. Rogers, The Cane Ridge Meeting-House, p. 56, on 1801: "an oblong square with temporary pulpit in the
//   center made of split boards with handrail for its protection, and rough hewn logs at regular intervals for seats. The
//   surrounding grounds were filled with tents in regular street order."
// GUESS: everything else (how many seats and tents, the tents' form, posts, steps, the brush's depth).
//
// Built in its own frame: u to the preacher's left, y up from the ground, f toward the hearers; O is the ground under the
// middle of the stand, F the way it faces. Nothing here casts a real shadow at that distance: soft patches are laid instead.
import * as THREE from 'three';
import { V, Y, Geo, std, seeded, leafTexture, flameCards, flameMaterial } from './kit.js';

export const CAMP = {
  stand: { half: 5, depth: 5.5, floor: 3.5 },                 // ROGERS 1889: 10 ft by "five or six", 3 or 4 ft high
  rail: 2.9, roof: 10.2,                                      // GUESS
  seats: { rows: 8, first: 9, step: 3.1, len: 12, aisle: 3.2 },   // ROGERS 1889: ranges with aisles between; the number GUESS
  light: { h: 5, half: 2.5 },                                 // ROGERS 1889: five feet high, as many square
  tent: { w: 8, l: 9.5, h: 6.8 },                             // GUESS
};

let PATCH = null;
function patchTexture() {                                      // a soft dark patch: the shade under things
  if (PATCH) return PATCH;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 8, 64, 64, 64);
  g.addColorStop(0, 'rgba(22,26,14,.62)'); g.addColorStop(0.55, 'rgba(22,26,14,.42)'); g.addColorStop(1, 'rgba(22,26,14,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return (PATCH = new THREE.CanvasTexture(c));
}

// -> a group named 'ground: camp' (left out of 3D prints and of the shade round the house's walls). sun: the way the light
// falls, as [x, z]. tents: rows of tents each side, each [u, f from, f to]. ground(x, z): the height of the land.
// campFires: fires on the ground at [u, f] (Cane Ridge, 2026-12-18); none given = the raised ones of ROGERS 1889.
export function campGround(T, { O, F, ground = () => 0, sun = [0, -1], tents = [], bigTent = null, campFires = null, seed = 11 }) {
  const M = {
    cLog: std({ color: 0x8f7a62, roughness: 1 }), cCut: std({ map: T.timber, color: 0xe2cca4, roughness: 0.85 }),
    cEnd: std({ map: T.endGrain, color: 0xdcc6a0, roughness: 0.95 }), cBoard: std({ map: T.timber, color: 0xf0dcb8, roughness: 0.9 }),
    cPole: std({ color: 0x6d5946, roughness: 1 }), cEarth: std({ map: T.earth, color: 0xb09a80, roughness: 1 }),
    cCanvas: std({ color: 0xe9e2cf, roughness: 1, side: THREE.DoubleSide }), cDark: std({ color: 0x3a342b, roughness: 1, side: THREE.DoubleSide }),
    cChar: std({ color: 0x241e19, roughness: 1 }),
    cBook: std({ color: 0x3c2418, roughness: 0.7 }), cPage: std({ color: 0xeee6d0, roughness: 0.9 }),
    cLeaf: new THREE.MeshStandardMaterial({ map: leafTexture(), color: 0xc9d6ae, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }),
    cCore: std({ color: 0x26331a, roughness: 1 }), cFlame: flameMaterial(T),
    cShade: new THREE.MeshBasicMaterial({ map: patchTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  };
  const g = new Geo(), shade = new Geo(), fire = new Geo(), r = seeded(seed);
  const Fh = F.clone().setY(0).normalize(), U = V(Fh.z, 0, -Fh.x);
  const gy = (u, f) => { const p = O.clone().addScaledVector(U, u).addScaledVector(Fh, f); return ground(p.x, p.z); };
  const y0 = gy(0, 0);
  const at = (u, y, f) => O.clone().addScaledVector(U, u).addScaledVector(Fh, f).setY(y);            // y: world height
  const round = (key, a, b, r0, r1 = r0, seg = 9) => {                                                // a pole from a to b
    const d = b.clone().sub(a), q = new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize());
    g.addBuffer(key, new THREE.CylinderGeometry(r1, r0, d.length(), seg), new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, V(1, 1, 1)));
  };
  // a log split in half, flat side up, its top at height `top` (world), along the direction A, centre (u, f)
  const half = (u, f, top, A, L, R) => {
    const C = at(u, top, f), B = A.clone().cross(Y), n = 7, prof = Array.from({ length: n + 1 }, (_, i) => [Math.cos(Math.PI * i / n) * R, -Math.sin(Math.PI * i / n) * R * 0.85]);
    const p = (q, s) => C.clone().addScaledVector(B, q[0]).addScaledVector(Y, q[1]).addScaledVector(A, s * L / 2);
    g.quad('cCut', [p([-R, 0], -1), p([R, 0], -1), p([R, 0], 1), p([-R, 0], 1)], [[0, 0], [2 * R, 0], [2 * R, L], [0, L]], Y);
    for (let i = 0; i < n; i++) {
      const a = prof[i], b = prof[i + 1], nrm = B.clone().multiplyScalar(a[0] + b[0]).addScaledVector(Y, a[1] + b[1]).normalize();
      g.quad('cLog', [p(a, -1), p(b, -1), p(b, 1), p(a, 1)], [[i * 0.3, 0], [i * 0.3 + 0.3, 0], [i * 0.3 + 0.3, L], [i * 0.3, L]], nrm);
      for (const s of [-1, 1]) g.tri('cEnd', [C.clone().addScaledVector(A, s * L / 2), p(a, s), p(b, s)], [[0.5, 0.5], [0.5 + a[0] / R / 2, 0.5 + a[1] / R / 2], [0.5 + b[0] / R / 2, 0.5 + b[1] / R / 2]], A.clone().multiplyScalar(s));
    }
  };
  const patch = (u, f, wu, wf, k = 1) => {                                                            // shade, drawn out away from the sun
    const c = at(u, 0, f).add(V(sun[0], 0, sun[1]).multiplyScalar(k)), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const p = c.clone().addScaledVector(U, a * wu).addScaledVector(Fh, b * wf); return p.setY(ground(p.x, p.z) + 0.05); });
    shade.quad('cShade', q, [[0, 0], [1, 0], [1, 1], [0, 1]], Y);
  };
  const brush = (u0, u1, f0, f1, y, n, deep) => {                                                     // cut branches heaped on poles
    for (let i = 0; i < n / 5; i++) {
      const C = at(u0 + r() * (u1 - u0), y + deep * 0.3, f0 + r() * (f1 - f0)), s = 0.8 + r() * 0.6;
      g.addBuffer('cCore', new THREE.IcosahedronGeometry(1, 1).scale(s * 1.5, deep * 0.24, s * 1.1), new THREE.Matrix4().makeRotationY(r() * 6).setPosition(C));
    }
    for (let i = 0; i < n; i++) {
      const C = at(u0 - 0.5 + r() * (u1 - u0 + 1), y - 0.15 + r() * deep, f0 - 0.5 + r() * (f1 - f0 + 1)), s = 0.9 + r() * 0.7, a = r() * 6.28, tilt = (r() - 0.5) * 1.5;
      const A = V(Math.cos(a), 0, Math.sin(a)), B = V(-Math.sin(a) * Math.cos(tilt), Math.sin(tilt), Math.cos(a) * Math.cos(tilt)), N = A.clone().cross(B); if (N.y < 0) N.negate();
      g.quad('cLeaf', [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => C.clone().addScaledVector(A, p * s).addScaledVector(B, q * s)), [[0, 0], [1, 0], [1, 1], [0, 1]], N.lerp(Y, 0.5).normalize());
    }
  };

  // ---------------- the stand
  {
    const { half: h, depth, floor } = CAMP.stand, fl = y0 + floor, b = depth / 2, top = y0 + CAMP.roof;
    const posts = [[-h, -b], [0, -b], [h, -b], [-h, b], [h, b]];
    for (const [u, f] of posts) {
      const s = u ? Math.sign(u) : 1, foot = at(u + s * 0.1, gy(u, f) - 0.3, f), head = at(u, top, f);
      round('cPole', foot, head, 0.24, 0.17);
      for (const k of [-1, 1]) round('cPole', head.clone().add(V(0, -0.25, 0)), head.clone().addScaledVector(U, k * 0.35).add(V(0, 0.45, 0)), 0.11, 0.08, 6);   // the fork
    }
    for (const u of [-h * 0.5, h * 0.5]) for (const f of [-b + 0.2, b - 0.2]) round('cPole', at(u, gy(u, f) - 0.3, f), at(u, fl - 0.5, f), 0.22, 0.2);
    for (const f of [-b + 0.2, b - 0.2]) round('cPole', at(-h - 0.4, fl - 0.62, f), at(h + 0.4, fl - 0.62, f), 0.2, 0.18);
    const n = 10;                                                                                      // "a puncheon or slab floor"
    for (let i = 0; i < n; i++) half(-h + (i + 0.5) * 2 * h / n, 0, fl + (r() - 0.5) * 0.05, Fh, depth + 0.3 + r() * 0.3, h / n - 0.02);
    // split boards up the front and sides, a handrail on top (ROGERS 1910), the book board in front (ROGERS 1889)
    const rail = fl + CAMP.rail;
    const boards = (p0, p1, hgt) => {
      const L = p0.distanceTo(p1), A = p1.clone().sub(p0).normalize(), C = A.clone().cross(Y), m = Math.round(L / 0.62);
      for (let i = 0; i < m; i++) { const hh = hgt + (r() - 0.5) * 0.12; g.obox('cBoard', p0.clone().addScaledVector(A, (i + 0.5) * L / m).setY(fl - 0.25 + hh / 2), A, Y, C, [L / m / 2 - 0.02, hh / 2, 0.04], { uvOff: [r() * 5, r() * 3] }); }
    };
    boards(at(-h, 0, b + 0.1), at(h, 0, b + 0.1), CAMP.rail + 0.1);
    for (const s of [-1, 1]) {
      boards(at(s * h, 0, -b + 1.9), at(s * h, 0, b), CAMP.rail - 0.5);
      round('cPole', at(s * (h + 0.05), rail, -b), at(s * (h + 0.05), rail, b + 0.2), 0.12, 0.11, 7);
    }
    round('cPole', at(-h - 0.3, rail, b + 0.15), at(h + 0.3, rail, b + 0.15), 0.13, 0.12, 7);
    g.obox('cBoard', at(0, rail + 0.2, b), U, Y.clone().addScaledVector(Fh, 0.25).normalize(), Fh.clone().addScaledVector(Y, -0.25).normalize(), [1.7, 0.05, 0.62]);
    g.obox('cBook', at(0, rail + 0.31, b - 0.05), U, Y.clone().addScaledVector(Fh, 0.25).normalize(), Fh.clone().addScaledVector(Y, -0.25).normalize(), [0.52, 0.03, 0.36]);
    g.obox('cPage', at(0, rail + 0.37, b - 0.05), U, Y.clone().addScaledVector(Fh, 0.25).normalize(), Fh.clone().addScaledVector(Y, -0.25).normalize(), [0.47, 0.035, 0.32]);
    half(0, -b + 0.75, fl + 1.5, U, 7, 0.45);                                                          // a seat along the back for the other preachers
    for (const u of [-2.6, 2.6]) round('cPole', at(u, fl, -b + 0.75), at(u, fl + 1.2, -b + 0.75), 0.15, 0.15, 7);
    for (let k = 0; k < 4; k++) half(h * 0.68, -b - 0.5 - (3 - k) * 0.9, gy(h * 0.68, -b - 2) + floor * (k + 1) / 5, U, 2.8, 0.45);   // log steps behind
    for (const u of [-2.2 + h, -0.1 + h * 0.84]) g.beam('cPole', at(u - 0.4, gy(u, -b - 3.2), -b - 3.6), at(u - 0.4, fl - 0.5, -b + 0.1), 0.2, 0.3);
    for (const f of [-b, b]) round('cPole', at(-h - 1.1, top + 0.15, f), at(h + 1.1, top + 0.15, f), 0.17, 0.13);
    for (let i = 0; i <= 9; i++) round('cPole', at(-h - 0.8 + i * (2 * h + 1.6) / 9, top + 0.4, -b - 1.2), at(-h - 0.8 + i * (2 * h + 1.6) / 9 + (r() - 0.5) * 0.4, top + 0.4, b + 1.4), 0.1, 0.07, 6);
    brush(-h - 1, h + 1, -b - 1.1, b + 1.4, top + 0.5, 520, 1.5);                                      // "a thick layer of green brush"
    brush(-h - 1.2, h + 1.2, b + 1.2, b + 1.6, top + 0.35, 90, 0.9); brush(-h - 1.2, h + 1.2, -b - 1.4, -b - 1, top + 0.35, 90, 0.9);       // its ragged edges
    for (const s of [-1, 1]) brush(s * (h + 1.2) - 0.2, s * (h + 1.2) + 0.2, -b - 1, b + 1.2, top + 0.35, 60, 0.9);
    patch(0, 0, h + 4, b + 4, 2.5); patch(0, 0, h + 1.5, b + 1.5, 0);
  }

  // ---------------- "rough hewn logs at regular intervals for seats", in three ranges with two aisles
  {
    const { rows, first, step, len, aisle } = CAMP.seats;
    for (let k = 0; k < rows; k++) for (const c of [-1, 0, 1]) {
      const u = c * (len + aisle) + (r() - 0.5) * 0.4, f = first + k * step + Math.abs(c) * -0.8 + (r() - 0.5) * 0.3, gg = gy(u, f), R = 0.55 + r() * 0.1, L = len - r() * 0.9;
      const A = U.clone().addScaledVector(Fh, -c * 0.1 + (r() - 0.5) * 0.03).normalize();
      half(u, f, gg + 1.35, A, L, R);
      for (const s of [-1, 1]) g.obox('cPole', at(u + s * L * 0.36, gg + 0.36, f - s * c * 0.4), Fh, Y, U, [0.75, 0.5, 0.28]);          // set on short blocks
      patch(u, f, len / 2 + 0.6, 1.5, 0.5);
    }
  }

  // ---------------- the fires: burning wood leaned together, its foot at height y
  const burn = (u, f, y) => {
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + r() * 0.4; round('cChar', at(u + Math.cos(a) * 1.15, y + 0.1, f + Math.sin(a) * 1.15), at(u - Math.cos(a) * 0.12, y + 0.73, f - Math.sin(a) * 0.12), 0.13, 0.1, 6); }
    flameCards(fire, 'cFlame', at(u, y, f), { n: 5, w: 1.9, h: 2.5, spread: 0.6, rand: r });
  };
  // on the ground, on a bed of ash and bare earth (DAVIDSON 1847; how many and where: GUESS)
  for (const [u, f] of campFires || []) {
    const gg = gy(u, f);
    g.addBuffer('cEarth', new THREE.CylinderGeometry(1.45, 1.9, 0.3, 16), new THREE.Matrix4().makeTranslation(...at(u, gg + 0.02, f).toArray()));
    burn(u, f, gg + 0.12);
  }
  // or raised, half a dozen round the seats (ROGERS 1889)
  const deepF = CAMP.seats.first + CAMP.seats.rows * CAMP.seats.step, wideU = 1.5 * CAMP.seats.len + CAMP.seats.aisle + 5;
  for (const [u, f] of campFires ? [] : [[-13, 2], [13, 2], [-wideU, deepF * 0.5], [wideU, deepF * 0.5], [-13, deepF + 4.5], [13, deepF + 4.5]]) {
    const { h, half: q } = CAMP.light, gg = gy(u, f), t = gg + h;
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      round('cPole', at(u + a * q * 1.02, gg - 0.3, f + b * q * 0.85), at(u + a * q, t - 0.55, f + b * q * 0.85), 0.2, 0.16, 7);
      for (const s of [-1, 1]) round('cPole', at(u + a * q, t - 0.7, f + b * q * 0.85), at(u + a * q, t - 0.2, f + b * q * 0.85 + s * 0.28), 0.1, 0.07, 6);
    }
    for (const b of [-1, 1]) round('cPole', at(u - q - 0.5, t - 0.42, f + b * q * 0.85), at(u + q + 0.5, t - 0.42, f + b * q * 0.85), 0.17, 0.14, 7);
    for (let i = 0; i < 9; i++) round('cLog', at(u - q + (i + 0.5) * 2 * q / 9, t - 0.06, f - q - 0.2 * r()), at(u - q + (i + 0.5) * 2 * q / 9, t - 0.06, f + q + 0.2 * r()), 0.28, 0.25, 8);
    g.addBuffer('cEarth', new THREE.CylinderGeometry(q * 0.8, q * 1.12, 0.5, 14), new THREE.Matrix4().makeTranslation(...at(u, t + 0.42, f).toArray()));
    burn(u, f, t + 0.62);
    patch(u, f, q + 1.8, q + 1.8, 1.8);
  }

  // ---------------- tents "in regular street order": plain canvas over a ridge pole, open toward the seats (form GUESS)
  const tent = (u, f, A, { w, l, h }) => {                                                            // A: the way its mouth faces
    const B = A.clone().cross(Y), C0 = at(u, 0, f), ps = (b, a, y) => { const p = C0.clone().addScaledVector(B, b).addScaledVector(A, a); return p.setY(ground(p.x, p.z) + y); };
    const top = [ps(0, -l / 2, h), ps(0, l / 2, h)], sag = ps(0, 0, h - 0.28);
    for (const s of [-1, 1]) {
      const n = B.clone().multiplyScalar(s * h).addScaledVector(Y, w / 2).normalize(), lo = [ps(s * w / 2, -l / 2, 0.1), ps(s * w / 2, 0, 0.15), ps(s * w / 2, l / 2, 0.1)];
      g.quad('cCanvas', [lo[0], lo[1], sag, top[0]], [[0, 0], [1, 0], [1, 1], [0, 1]], n); g.quad('cCanvas', [lo[1], lo[2], top[1], sag], [[0, 0], [1, 0], [1, 1], [0, 1]], n);
      g.tri('cCanvas', [ps(s * w * 0.47, l / 2 + 0.02, 0.1), ps(s * w * 0.18, l / 2 + 0.3, 0.1), ps(0, l / 2, h)], [[0, 0], [1, 0], [1, 1]], A);       // the flaps, tied back
    }
    g.tri('cCanvas', [ps(-w / 2, -l / 2, 0.1), ps(w / 2, -l / 2, 0.1), top[0]], [[0, 0], [1, 0], [1, 1]], A.clone().negate());
    g.tri('cDark', [ps(-w * 0.44, l / 2 - 1.2, 0.1), ps(w * 0.44, l / 2 - 1.2, 0.1), ps(0, l / 2 - 1.2, h - 0.5)], [[0, 0], [1, 0], [1, 1]], A);       // the dark inside
    round('cPole', ps(0, -l / 2 - 0.5, h), ps(0, l / 2 + 0.6, h), 0.1, 0.08, 6); round('cPole', ps(0, l / 2 + 0.1, -0.2), ps(0, l / 2 + 0.1, h + 0.25), 0.1, 0.08, 6);
    const c = C0.clone().sub(O); patch(c.dot(U), c.dot(Fh), w / 2 + 2, l / 2 + 2, 1.5);
  };
  for (const [u, f0, f1] of tents) {
    const n = Math.max(1, Math.round((f1 - f0) / 12.5));
    for (let i = 0; i < n; i++) tent(u + (r() - 0.5) * 1.2, f0 + (i + 0.5) * (f1 - f0) / n, U.clone().multiplyScalar(-Math.sign(u)).addScaledVector(Fh, (r() - 0.5) * 0.14).normalize(), { w: CAMP.tent.w * (0.92 + r() * 0.16), l: CAMP.tent.l * (0.92 + r() * 0.16), h: CAMP.tent.h * (0.94 + r() * 0.12) });
  }
  if (bigTent) tent(bigTent.u, bigTent.f, bigTent.face ? U.clone().multiplyScalar(bigTent.face) : Fh.clone(), bigTent);

  const group = new THREE.Group(); group.name = 'ground: camp';
  for (const [geo, name] of [[shade, 'ground: camp shade'], [g, 'ground: camp'], [fire, 'ground: camp fires']]) {
    const m = geo.mesh(M, name); m.castShadow = name === 'ground: camp'; m.receiveShadow = name === 'ground: camp'; m.userData.noPrint = true;
    if (name !== 'ground: camp') m.renderOrder = name.endsWith('shade') ? 1 : 3;
    group.add(m);
  }
  return group;
}
