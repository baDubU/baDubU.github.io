// The printing house in Bethany, West Virginia, where Alexander Campbell produced the Millennial Harbinger: the 3D
// model, built in code. A labelled reconstruction.
//
// Units are FEET. Axes: x = east, y = up, z = south. The origin is the middle of the ground floor (y = 0); the front
// (the porch side today) faces south. The house's facing is not recorded: GUESS.
// Sources: the site's page "Printing Houses In Bethany" (SITE: `_states/wv/printinghouses.htm`): the house "which once
// served as the location where Alexander Campbell produced the Millennial Harbinger. It is located at the end of the
// road leading south from the Bethany Church of Christ building", where the guide and historian George F. Miller
// (1922-2009) lived; and its one photograph of the house (PHOTO: `images/printinghse.jpg`), which is all that is known of
// its form. Nothing records its plan, size or inside. Its size is measured on the photograph with the windows as a
// ruler (about 2 ft 10 in. wide; GUESS within a few feet); the back and the ends, which the photograph does not show,
// are GUESS. Robert Richardson (MEMOIRS: Memoirs of Alexander Campbell, vol. 2) tells of the first office, of 1823, "near
// the creek fording, at the foot of the cemetery hill", for which Campbell "purchased the necessary type, presses,
// etc."; he ran the business "for more than forty years", and wrote early "enough of manuscript to keep his printers
// busy during the day". That first building is not this one and is not modelled.
// A switch, `era`:
//   today    the house as photographed (PHOTO): siding, a long front porch, one-over-one sashes; the rooms left empty
//            (it is a private house; its inside is not shown).
//   office   the same house as a printing office (GUESS throughout: no picture of it as one is known): no porch,
//            painted weatherboards, six-over-six sashes and wood shingles, and the ground floor fitted as a hand-press
//            room the way printing offices of the 1830s-60s were: two iron hand presses of the Washington pattern (made
//            from 1821), the compositors' frames with their cases by the windows, an imposing stone, ink tables,
//            printed sheets drying on lines, reams of paper, a stove.
// See planning/3d-models/bethany-printing-house/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, wall, slab, rect, frameP, PLAN, sashWindow, openingFrame, std, meshes, seeded } from '../kit.js';

export const D = {
  L: 44, W: 20, t: 0.45,                 // PHOTO (measured, GUESS within a few feet); the depth GUESS
  ground: -1.0,                          // PHOTO: the floor a foot over the lawn
  upper: 9.5,                            // the upper floor (GUESS)
  eave: 17.0, pitch: 0.5,                // PHOTO: eave (length 2.45 times the height to it) and the low roof
  cross: { x: 2.5, half: 7 },            // PHOTO: the cross-gable over the middle of the front
  over: 1.0, verge: 0.6, th: 0.25,
  door: { x: 3.0, half: 1.55, top: 7.2 },
  // window centres along each wall (u from the wall's start; see the walls below); PHOTO for the front, GUESS elsewhere
  front: { up: [6.5, 13.5, 20.5, 28.5, 34.5, 40.5], down: [6.5, 20.5, 29.5, 35.5, 40.5] },
  back: [7, 17, 27, 37], east: [6, 14],
  winUp: { half: 1.4, v0: 10.9, v1: 15.5 }, winDown: { half: 1.45, v0: 2.4, v1: 7.6 },
  porch: { u0: 10.2, u1: 43.2, depth: 7.4, low: 8.2, high: 9.3 },    // PHOTO (from the west end)
};
const L2 = D.L / 2, W2 = D.W / 2;
const RIDGE = D.eave + D.pitch * W2;
const CP = (RIDGE - D.eave) / D.cross.half;     // the cross-gable's pitch, its ridge level with the main ridge

export const CONFIG = {
  title: 'The Printing House, Bethany',
  file: 'bethany-printing-house',
  stl: { scale: 96, header: 'The printing house, Bethany WV, reconstruction, 1:96, millimetres' },
  eye: 5.25,
  ground: D.ground,
  center: [0, 9, 0],
  fov: { out: 42, in: 70 },
  exposure: { out: 1.0, in: 1.35 },
  sky: { top: 0x93b4d6, horizon: 0xe0e6e6 },
  fog: [240, 900],
  sun: { pos: [55, 85, 70], target: [0, 8, 0], box: 60, far: 300, mapSize: 2048, intensity: 2.6 },
  orbit: { min: 15, max: 240, polar: 1.5, box: [[-60, -1, -60], [60, 40, 60]], safe: 50, safeY: 22 },
  inLights: [[-10, 8, 0, 0xfff0dc, 16], [8, 8, 0, 0xfff0dc, 16]],
  horizon: { hills: 2.2 },
  trees: { n: 22, rMin: 55, rMax: 135, seed: 1830, keep: (x, z) => (z < 22 || z > 50) && Math.abs(x + 42) > 14 },
  layers: { inner: 1 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: [],
  views: {
    outside: { mode: 'out', pos: [16, 10, 58], target: [1, 9, 0] },
    inside: { mode: 'in', pos: [-16, 0, 2], yaw: -95, pitch: -4 },
    presses: { mode: 'in', pos: [3, 0, 4.5], yaw: 15, pitch: -14 },
    cases: { mode: 'in', pos: [-8, 0, 2.5], yaw: 125, pitch: -18 },
    stone: { mode: 'in', pos: [-5, 0, 0.5], yaw: 70, pitch: -20 },
    back: { mode: 'out', pos: [-46, 16, -42], target: [0, 9, 0] },
    plan: { mode: 'out', pos: [0, 95, 0.5], target: [0, 0, 0], cut: true },
  },
  reveal: {},
  hint: {},
};

// The compositors' cases, drawn: an upper case of equal boxes, a lower case of boxes of three sizes, each holding type
function caseTexture(lower) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const x = c.getContext('2d'), r = seeded(lower ? 7 : 3);
  x.fillStyle = '#8a6a48'; x.fillRect(0, 0, 512, 256);
  const cell = (a, b, w, h) => {
    x.fillStyle = '#3a3532'; x.fillRect(a + 3, b + 3, w - 6, h - 6);
    for (let i = 0; i < w * h / 40; i++) {               // the type, lead-grey, catching the light
      const g = 70 + r() * 70 | 0;
      x.fillStyle = `rgb(${g},${g},${g + 6})`;
      x.fillRect(a + 4 + r() * (w - 9), b + 4 + r() * (h - 9), 2, 2);
    }
  };
  if (!lower) {
    for (let i = 0; i < 14; i++) for (let j = 0; j < 7; j++) cell(4 + i * 36, 4 + j * 35.4, 36, 35.4);
  } else {
    const rows = [[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], [1, 1, 2, 2, 1, 1, 2, 1, 1, 1, 1], [1, 1, 2, 2, 2, 1, 2, 1, 2],
      [2, 2, 4, 2, 2, 2], [1, 1, 2, 2, 2, 2, 2, 2]];
    let b = 4;
    for (const row of rows) {
      const sum = row.reduce((s, v) => s + v, 0), h = 248 / rows.length;
      let a = 4;
      for (const v of row) { const w = 504 * v / sum; cell(a, b, w, h); a += w; }
      b += h;
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeMaterials(T) {
  return {
    sidingNow: std({ map: T.clapWhite, color: 0xeeeeea, roughness: 0.7 }),
    clapOld: std({ map: T.clapWhite, color: 0xf2ebdc, roughness: 0.85 }),
    trimNow: std({ color: 0xf4f4f0, roughness: 0.55 }),
    trimOld: std({ color: 0xeee6d6, roughness: 0.7 }),
    roofNow: std({ map: T.shingles, color: 0x6a6460, roughness: 0.9 }),
    roofOld: std({ map: T.shingles, color: 0xb0a698, roughness: 0.95 }),
    under: std({ map: T.boards, color: 0xc8b89e, roughness: 0.9 }),
    inner: std({ map: T.plaster, color: 0xf0ebe0, roughness: 0.95 }),
    floor: std({ map: T.floorPine, color: 0xc4a682, roughness: 0.75 }),
    ceiling: std({ map: T.boards, color: 0xe4dccc, roughness: 0.9 }),
    joist: std({ map: T.timber, color: 0xc0ab8e, roughness: 0.85 }),
    found: std({ map: T.rubble, color: 0xbab2a2, roughness: 0.95 }),
    brickNow: std({ map: T.brickPainted, color: 0xf0eee8, roughness: 0.85 }),
    brickOld: std({ map: T.brickRed, color: 0xc09888, roughness: 0.9 }),
    door: std({ map: T.boards, color: 0xd6ccbc, roughness: 0.75 }),
    glass: std({ color: 0xcfe1e6, transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    porch: std({ map: T.floorPine, color: 0x9a948c, roughness: 0.85 }),
    stone: std({ map: T.stone, color: 0xc4beb2, roughness: 0.85 }),
    iron: std({ color: 0x2c2a28, roughness: 0.55, metalness: 0.6 }),
    ironBright: std({ color: 0x8a8884, roughness: 0.35, metalness: 0.8 }),
    wood: std({ map: T.timberDark, color: 0xcbb596, roughness: 0.8 }),
    pale: std({ map: T.boards, color: 0xe6dac4, roughness: 0.85 }),
    parchment: std({ color: 0xe8dcc0, roughness: 0.8, side: THREE.DoubleSide }),
    sheet: std({ color: 0xf4efe2, roughness: 0.9, side: THREE.DoubleSide }),
    ink: std({ color: 0x141414, roughness: 0.25, metalness: 0.1 }),
    marble: std({ map: T.stone, color: 0xe0ddd6, roughness: 0.35 }),
    type: std({ color: 0x5a5a60, roughness: 0.4, metalness: 0.7 }),
    caseUp: std({ map: caseTexture(false), roughness: 0.7 }),
    caseLow: std({ map: caseTexture(true), roughness: 0.7 }),
    street: std({ map: T.earth, color: 0x6c6a68, roughness: 0.95 }),
    lane: std({ map: T.earth, color: 0xb09c82, roughness: 1 }),
    curb: std({ map: T.stone, color: 0xbab6ac, roughness: 0.9 }),
    line: std({ color: 0x8a7a62, roughness: 1 }),
  };
}

// An iron hand press of the Washington pattern (GUESS: the type used in American offices from the 1820s). C: the
// middle of the frame on the floor; F: the way the bed runs out toward the pressman. About 6 ft high, 3 ft 6 in. wide
// across the frame, 7 ft along the rails. The bed is run out and the tympan raised, as between two pulls.
function handPress(g, C, F) {
  const Fh = F.clone().setY(0).normalize(), U = V(-Fh.z, 0, Fh.x);
  const at = (u, y, f) => C.clone().addScaledVector(U, u).addScaledVector(Fh, f).setY(C.y + y);
  const box = (key, u, y, f, [hu, hy, hf]) => g.obox(key, at(u, y, f), U, Y, Fh, [hu, hy, hf]);
  for (const s of [-1, 1]) {
    box('iron', s * 1.55, 3.0, 0, [0.16, 2.9, 0.2]);                  // the two staples (side pillars)
    box('iron', s * 1.55, 0.18, 0, [0.22, 0.18, 0.9]);                // their feet
    box('iron', s * 0.72, 2.72, 0.9, [0.09, 0.1, 3.15]);              // the rails (ribs), from behind the frame to the front
  }
  box('iron', 0, 5.7, 0, [1.75, 0.3, 0.26]);                          // the head
  box('iron', 0, 2.35, 0, [1.75, 0.25, 0.26]);                        // the winter, under the bed
  for (const f of [-2.1, 3.9]) for (const s of [-1, 1]) box('iron', s * 0.72, 1.3, f, [0.09, 1.3, 0.09]);   // rail legs
  box('iron', 0, 4.53, 0, [0.2, 0.89, 0.2]);                          // the toggle under the head, down to the platen (until 2026-12-13 the platen hung in the air)
  box('iron', 0, 3.6, 0, [1.05, 0.07, 0.85]);                         // the platen
  box('ironBright', 0, 3.53, 0, [1.0, 0.01, 0.8]);
  // the carriage, run out toward the pressman, with a forme of type locked in its chase
  box('iron', 0, 2.92, 2.3, [1.15, 0.1, 1.25]);
  box('iron', 0, 3.07, 2.3, [0.95, 0.05, 0.75]);
  box('type', 0, 3.14, 2.3, [0.85, 0.03, 0.65]);
  // the tympan (a parchment-covered frame hinged at the outer end of the carriage) raised, and the frisket beyond it
  const hinge = at(0, 3.05, 3.55);
  const up1 = Y.clone().multiplyScalar(Math.sin(1.95)).addScaledVector(Fh, Math.cos(1.95) * -1);   // leaning out toward the pressman
  const tyC = hinge.clone().addScaledVector(up1, 1.25);
  const n1 = U.clone().cross(up1).normalize();
  g.obox('iron', tyC, U, up1, n1, [1.0, 1.25, 0.04]);
  g.obox('parchment', tyC.clone().addScaledVector(n1, 0.05), U, up1, n1, [0.92, 1.17, 0.01]);
  const up2 = Y.clone().multiplyScalar(Math.sin(1.2)).addScaledVector(Fh, Math.cos(1.2) * -1);     // the frisket back over the press
  const fr = tyC.clone().addScaledVector(up1, 1.25).addScaledVector(up2, 1.2);
  const n2 = U.clone().cross(up2).normalize();
  for (const s of [-1, 1]) g.obox('iron', fr.clone().addScaledVector(U, s * 0.92), U, up2, n2, [0.04, 1.2, 0.03]);
  for (const s of [-1, 1]) g.obox('iron', fr.clone().addScaledVector(up2, s * 1.18), U, up2, n2, [0.94, 0.04, 0.03]);
  // the rounce: the handle that runs the carriage in and out
  g.addBuffer('iron', new THREE.CylinderGeometry(0.14, 0.14, 0.5, 10).rotateZ(Math.PI / 2), new THREE.Matrix4().makeBasis(U, Y, Fh).setPosition(at(1.1, 2.75, 1.0)));
  g.beam('iron', at(1.35, 2.75, 1.0), at(1.35, 3.35, 1.25), 0.06, 0.06);
  g.beam('wood', at(1.35, 3.35, 1.25), at(1.6, 3.35, 1.25), 0.1, 0.1);
  // the bar the pressman pulls: from the toggle out past the near staple, with a wooden handle
  g.beam('iron', at(0.2, 4.55, 0), at(1.75, 4.5, 0.05), 0.12, 0.1);
  g.beam('iron', at(1.75, 4.5, 0.05), at(2.35, 4.35, 1.5), 0.1, 0.1);
  g.beam('wood', at(2.35, 4.35, 1.5), at(2.45, 4.32, 2.2), 0.16, 0.16);
}

// One version of the house (era = 'today' | 'office'). Returns its group, parts, door.
function buildHouse(M, era) {
  const old = era === 'office', t = D.t;
  const group = new THREE.Group();
  group.name = `printing house (${era})`;
  const geos = {};
  const G = (n) => geos[n] || (geos[n] = new Geo());
  const rand = seeded(old ? 1830 : 2003);
  const skin = old ? 'clapOld' : 'sidingNow', trim = old ? 'trimOld' : 'trimNow', roofK = old ? 'roofOld' : 'roofNow';
  const walls = [];
  const win = (u, d) => ({ kind: 'win', u, d, poly: rect(u - d.half, u + d.half, d.v0, d.v1) });
  const mk = (name, O, T_, N, len, top, holes, ends) => {
    const P = wall(G('walls'), { O, T: T_, N, t, outer: [0, len], inner: [t, len - t], v0: -0.6, top,
      holes: holes.map((h) => h.poly), k: { outer: skin, inner: 'inner', reveal: trim, top: trim } });
    // where the gable rises over the long wall's corner: the sliver of its end that the mitred corner leaves open
    if (!ends) for (const [a, s] of [[0, 1], [len, -1]]) { const y0 = top[0][1], y1 = y0 + (top[1][1] - y0) * t / top[1][0];
      G('walls').tri('inner', [P(a, y0, 0), P(a + s * t, y0, t), P(a + s * t, y1, t)], [[0, 0], [t, 0], [t, y1 - y0]], T_.clone().multiplyScalar(-s)); }
    walls.push({ name, O, T: T_, N, len, P, holes });
  };
  // the front (south), from its west corner; its cross-gable rises over the middle (PHOTO)
  const cu = D.cross.x + L2;
  const frontTop = [[0, D.eave], [cu - D.cross.half, D.eave], [cu, RIDGE - 0.25], [cu + D.cross.half, D.eave], [D.L, D.eave]];
  const du = D.door.x + L2;
  mk('south', V(-L2, 0, W2), V(1, 0, 0), V(0, 0, 1), D.L, frontTop,
    [...D.front.up.map((u) => win(u, D.winUp)), ...D.front.down.map((u) => win(u, D.winDown)),
      { kind: 'door', u: du, poly: rect(du - D.door.half, du + D.door.half, -0.05, D.door.top) }], true);
  mk('north', V(L2, 0, -W2), V(-1, 0, 0), V(0, 0, -1), D.L, D.eave, D.back.flatMap((u) => [win(u, D.winUp), win(u, D.winDown)]), true);
  const gTop = [[0, D.eave], [W2, RIDGE - 0.25], [D.W, D.eave]];
  mk('east', V(L2, 0, W2), V(0, 0, -1), V(1, 0, 0), D.W, gTop, D.east.flatMap((u) => [win(u, D.winUp), win(u, D.winDown)]), false);
  mk('west', V(-L2, 0, -W2), V(0, 0, 1), V(-1, 0, 0), D.W, gTop, [], false);

  for (const w of walls) {
    slab(G('found'), { front: 'found' }, w.P, rect(-0.1, w.len + 0.1, D.ground - 0.3, -0.6), { w0: -0.1, w1: t + 0.05 });
    for (const h of w.holes) {
      if (h.kind === 'win') {
        const d = h.d, u0 = h.u - d.half, u1 = h.u + d.half;
        openingFrame(G('trim'), trim, w.P, u0, u1, d.v0, d.v1, t, { b: 0.12, face: 0.32, proud: 0.03 });
        sashWindow(G('trim'), G('glass'), w.P, u0 + 0.12, u1 - 0.12, d.v0 + 0.12, d.v1 - 0.12, t * 0.45,
          old ? { cols: 3, rows: 4, rails: [2], frame: 0.1, bar: 0.04, key: trim } : { cols: 1, rows: 2, rails: [1], frame: 0.12, bar: 0.05, key: trim });
      } else {
        openingFrame(G('trim'), trim, w.P, h.poly[0][0], h.poly[1][0], 0, D.door.top, t, { b: 0.15, face: 0.4, sill: false });
      }
    }
  }
  // corner boards; the frieze board under the eaves, carried across the foot of the cross-gable (PHOTO)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * L2, z = sz * W2;
    G('trim').box(trim, [Math.min(x, x + sx * 0.08), -0.6, Math.min(z, z - sz * 0.5)], [Math.max(x, x + sx * 0.08), D.eave, Math.max(z, z - sz * 0.5)]);
    G('trim').box(trim, [Math.min(x, x - sx * 0.5), -0.6, Math.min(z, z + sz * 0.08)], [Math.max(x, x - sx * 0.5), D.eave, Math.max(z, z + sz * 0.08)]);
  }
  for (const s of [-1, 1]) G('trim').box(trim, [-L2 - 0.05, D.eave - 0.9, s > 0 ? W2 : -W2 - 0.08], [L2 + 0.05, D.eave - 0.2, s > 0 ? W2 + 0.08 : -W2]);

  // the chimney outside the west end, rising past the ridge (PHOTO: painted today; GUESS: plain brick before)
  {
    const g = G('chimney'), k = old ? 'brickOld' : 'brickNow', x0 = -L2 - 2.0;
    g.box(k, [x0, D.ground - 0.3, -1.8], [-L2, D.eave - 1.0, 1.8]);
    for (let i = 0; i < 3; i++) g.box(k, [x0 + 0.2 + i * 0.12, D.eave - 1.0 + i * 0.4, -1.8 + i * 0.4], [-L2, D.eave - 0.6 + i * 0.4, 1.8 - i * 0.4]);
    g.box(k, [x0 + 0.45, D.eave, -1.0], [-L2 + 0.3, RIDGE + 2.6, 1.0]);
    g.box(k, [x0 + 0.35, RIDGE + 2.4, -1.1], [-L2 + 0.4, RIDGE + 2.75, 1.1]);
  }

  // floors: the ground floor on joists; the upper floor, its boards over the ground floor's ceiling; a stair up the
  // north wall from the east (GUESS)
  slab(G('floor'), { front: 'joist', back: 'floor', side: 'joist' }, PLAN, rect(-L2 + t, L2 - t, -W2 + t, W2 - t), { w0: -0.15, w1: 0 });
  const stairHole = rect(8.0, 21.0, -W2 + t, -W2 + t + 3.2);
  slab(G('upper'), { front: 'ceiling', back: 'floor', side: 'joist' }, PLAN, rect(-L2 + t, L2 - t, -W2 + t, W2 - t), { w0: D.upper - 0.55, w1: D.upper, holes: old ? [stairHole] : [] });
  for (let x = -L2 + 2; x < L2 - 1; x += 3.0) if (!(old && x > 7.5 && x < 21.5)) G('upper').box('joist', [x - 0.15, D.upper - 1.2, -W2 + t], [x + 0.15, D.upper - 0.55, W2 - t]);
  if (old) {
    const g = G('fit'), n = 16, run = 0.78, rise = D.upper / n;
    for (let i = 0; i < n; i++) {
      const x1 = L2 - t - 0.3 - i * run;
      g.box('wood', [x1 - run - 0.05, i * rise + rise - 0.12, -W2 + t + 0.05], [x1, i * rise + rise, -W2 + t + 3.1]);
      g.box('wood', [x1 - 0.06, i * rise, -W2 + t + 0.05], [x1, i * rise + rise - 0.1, -W2 + t + 3.1]);
    }
    g.beam('wood', V(L2 - t - 0.3, 3.0, -W2 + t + 3.15), V(L2 - t - 0.3 - n * run, D.upper + 2.9, -W2 + t + 3.15), 0.12, 0.12);
    for (let i = 0; i <= n; i += 3) {
      const x = L2 - t - 0.3 - i * run - 0.4;
      g.box('wood', [x - 0.06, i * rise, -W2 + t + 3.09], [x + 0.06, i * rise + 3.0, -W2 + t + 3.21]);
    }
  }

  // the roof: rafters, boards and shingles (PHOTO: a low roof; today asphalt, before wood shingles: GUESS), and the
  // cross-gable's own roof, its ridge level with the main ridge
  {
    const g = G('roof'), ang = Math.atan(D.pitch), SIN = Math.sin(ang), COS = Math.cos(ang);
    const x0 = -L2 - D.verge, x1 = L2 + D.verge, zE = W2 + D.over, yE = D.eave - D.pitch * D.over, sLen = zE / COS;
    for (const s of [-1, 1]) {
      const O = V(0, yE, s * zE), S = V(0, SIN, -s * COS), Dn = V(0, COS, s * SIN);
      const R = (u, sl, d) => O.clone().add(V(u, 0, 0)).addScaledVector(S, sl).addScaledVector(Dn, d);
      g.quad(roofK, [R(x0, 0, D.th), R(x1, 0, D.th), R(x1, sLen + 0.1, D.th), R(x0, sLen + 0.1, D.th)], [[x0, 0], [x1, 0], [x1, sLen], [x0, sLen]], Dn);
      g.quad('under', [R(x0, 0, 0), R(x1, 0, 0), R(x1, sLen, 0), R(x0, sLen, 0)], [[x0, 0], [x1, 0], [x1, sLen], [x0, sLen]], Dn.clone().negate());
      g.quad(trim, [R(x0, 0, -0.35), R(x1, 0, -0.35), R(x1, 0, D.th), R(x0, 0, D.th)], [[0, 0], [1, 0], [1, 1], [0, 1]], S.clone().negate());   // fascia
      for (const x of [x0, x1]) g.quad(trim, [R(x, 0, -0.2), R(x, sLen, -0.2), R(x, sLen, D.th), R(x, 0, D.th)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(Math.sign(x), 0, 0));
      for (let x = -L2 + 0.4; x <= L2 - 0.3; x += 2.0) g.beam('joist', R(x, D.over / COS + 0.3, -0.2), R(x, sLen - 0.05, -0.2), 0.16, 0.4, { up: Dn, uvOff: [rand() * 5, 0] });
      // soffit under the overhang
      g.quad(trim, [V(x0, D.eave - 0.2, s * W2), V(x1, D.eave - 0.2, s * W2), V(x1, D.eave - 0.2, s * zE), V(x0, D.eave - 0.2, s * zE)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, -1, 0));
    }
    g.box(roofK, [x0, RIDGE + D.th / COS - 0.05, -0.25], [x1, RIDGE + D.th / COS + 0.1, 0.25]);
    // the cross-gable roof: each side a plane from its ridge down to the eave over the front, meeting the main roof
    // along the valley
    const xc = D.cross.x, hw = D.cross.half, o = 0.7, Zf = W2 + 0.8, ca = Math.atan(CP), CC = Math.cos(ca);
    for (const s of [-1, 1]) {
      const A = V(xc, RIDGE, 0), B = V(xc, RIDGE, Zf), C = V(xc + s * (hw + o), RIDGE - CP * (hw + o), Zf), Vv = V(xc + s * hw, D.eave, W2);
      const n = V(s * Math.sin(ca), CC, 0);
      const lift = (p) => p.clone().addScaledVector(n, D.th);
      g.quad(roofK, [lift(A), lift(B), lift(C), lift(Vv)], [[0, 0], [Zf, 0], [Zf, hw + o], [W2, hw]], n);
      g.quad('under', [A, B, C, Vv], [[0, 0], [Zf, 0], [Zf, hw + o], [W2, hw]], n.clone().negate());
      g.quad(trim, [B, C, lift(C), lift(B)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, 0, 1));    // the rake board
    }
    g.box(roofK, [xc - 0.25, RIDGE + D.th / CC - 0.05, 0], [xc + 0.25, RIDGE + D.th / CC + 0.1, Zf]);
  }

  // today: the long front porch with its low hipped roof on posts (PHOTO)
  if (!old) {
    const g = G('porch'), p = D.porch, xa = -L2 + p.u0, xb = -L2 + p.u1, Zp = W2 + p.depth;
    g.box('porch', [xa, D.ground + 0.2, W2], [xb, -0.3, Zp]);
    g.box('found', [xa, D.ground - 0.1, Zp - 0.3], [xb, D.ground + 0.25, Zp + 0.03]);
    for (let x = xa + 0.3; x <= xb - 0.2; x += (xb - xa - 0.5) / 4) g.box('trimNow', [x - 0.2, -0.3, Zp - 0.6], [x + 0.2, p.low, Zp - 0.2]);
    const a = V(xa - 0.4, p.low, Zp + 0.4), b = V(xb + 0.4, p.low, Zp + 0.4), c = V(xb + 0.4, p.low, W2), d = V(xa - 0.4, p.low, W2);
    const hiA = V(xa + p.depth * 0.6, p.high, W2 + 0.05), hiB = V(xb - p.depth * 0.6, p.high, W2 + 0.05);
    g.quad('roofNow', [a, b, hiB, hiA], [[xa, 0], [xb, 0], [xb, 8], [xa, 8]], V(0, 1, 0.25));
    g.tri('roofNow', [b, c, hiB], [[0, 0], [8, 0], [4, 4]], V(1, 1, 0));
    g.tri('roofNow', [d, a, hiA], [[0, 0], [8, 0], [4, 4]], V(-1, 1, 0));
    g.quad('pale', [V(xa, p.low - 0.02, W2), V(xb, p.low - 0.02, W2), V(xb, p.low - 0.02, Zp), V(xa, p.low - 0.02, Zp)], [[0, 0], [30, 0], [30, 7], [0, 7]], V(0, -1, 0));
    g.box('trimNow', [xa - 0.4, p.low - 0.55, Zp - 0.2], [xb + 0.4, p.low, Zp + 0.4]);
    g.box('found', [D.door.x - 2.4, D.ground, Zp], [D.door.x + 2.4, -0.55, Zp + 1.1]);    // the step
  } else {
    G('found').box('stone', [D.door.x - 2.2, D.ground - 0.2, W2 + 0.05], [D.door.x + 2.2, -0.3, W2 + 1.8]);   // a stone step (GUESS)
  }

  // the office (GUESS: as printing offices of the time were fitted)
  if (old) {
    const g = G('office');
    handPress(g, V(-1.5, 0, -4.5), V(0, 0, 1));
    handPress(g, V(7.0, 0, -4.5), V(0, 0, 1));
    // an ink table beside each press, with its slab of ink and a composition roller
    for (const x of [-1.5 + 3.6, 7.0 + 3.6]) {
      g.box('wood', [x - 1.0, 2.75, -3.6], [x + 1.0, 2.9, -1.9]);
      for (const [a, b] of [[-0.85, -3.45], [0.85, -3.45], [-0.85, -2.05], [0.85, -2.05]]) g.box('wood', [x + a - 0.08, 0, b - 0.08], [x + a + 0.08, 2.75, b + 0.08]);
      g.box('ink', [x - 0.8, 2.9, -3.4], [x + 0.8, 2.97, -2.1]);
      g.addBuffer('ink', new THREE.CylinderGeometry(0.17, 0.17, 1.2, 12).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(x, 3.14, -2.75));
      for (const s of [-1, 1]) g.beam('wood', V(x + s * 0.6, 3.14, -2.75), V(x + s * 0.95, 3.14, -2.75), 0.08, 0.08);
    }
    // the compositors' frames by the front windows: the lower case sloping, the upper case above and behind it
    for (const x of [-15.5, -11.6, -1.5 - 3.6, D.door.x + 6.3]) {
      const zf = W2 - t - 2.6, zb = W2 - t - 0.35;
      for (const s of [-1, 1]) {
        g.box('wood', [x + s * 1.55 - 0.1, 0, zf - 0.1], [x + s * 1.55 + 0.1, 3.3, zf + 0.1]);
        g.box('wood', [x + s * 1.55 - 0.1, 0, zb - 0.1], [x + s * 1.55 + 0.1, 4.6, zb + 0.1]);
      }
      g.box('wood', [x - 1.65, 0.5, zf - 0.1], [x + 1.65, 0.65, zb + 0.1]);
      const lc = [V(x - 1.5, 3.35, zf), V(x + 1.5, 3.35, zf), V(x + 1.5, 3.7, zf + 1.4), V(x - 1.5, 3.7, zf + 1.4)];
      g.quad('caseLow', lc, [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, 1, -0.25));
      const uc = [V(x - 1.5, 3.85, zf + 1.5), V(x + 1.5, 3.85, zf + 1.5), V(x + 1.5, 4.6, zb), V(x - 1.5, 4.6, zb)];
      g.quad('caseUp', uc, [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, 1, -0.9));
      g.quad('wood', [V(x - 1.55, 3.2, zf - 0.05), V(x + 1.55, 3.2, zf - 0.05), V(x + 1.55, 3.4, zf - 0.05), V(x - 1.55, 3.4, zf - 0.05)], [[0, 0], [3, 0], [3, 0.2], [0, 0.2]], V(0, 0, -1));
      g.box('wood', [x - 1.6, 3.2, zf - 0.08], [x + 1.6, 3.32, zf + 1.45]);           // the case's bottom board
      g.box('wood', [x - 1.6, 3.72, zf + 1.42], [x + 1.6, 3.85, zf + 1.62]);
      for (let i = 0; i < 6; i++) g.box('wood', [x - 1.55, 0.7 + i * 0.4, zf + 0.1], [x + 1.55, 0.75 + i * 0.4, zb - 0.1]);   // spare cases below
      // a composing stick and a galley on the frame (GUESS)
      g.box('ironBright', [x + 0.4, 3.62, zf + 0.6], [x + 1.1, 3.7, zf + 0.85]);
    }
    // the imposing stone, a marble slab on a frame, with a forme being locked up in its chase
    {
      const x = -10.5, z = -4.0;
      g.box('wood', [x - 3.0, 0.3, z - 1.6], [x + 3.0, 2.85, z + 1.6]);
      for (const a of [-2.8, 2.8]) g.box('wood', [x + a - 0.2, 0, z - 1.55], [x + a + 0.2, 0.32, z + 1.55]);   // its feet (until 2026-12-13 it hung above the floor)
      g.box('marble', [x - 3.1, 2.85, z - 1.7], [x + 3.1, 3.05, z + 1.7]);
      g.box('iron', [x - 1.9, 3.05, z - 1.1], [x + 0.1, 3.15, z + 1.1]);
      g.box('type', [x - 1.75, 3.05, z - 0.95], [x - 0.05, 3.13, z + 0.95]);
      g.box('iron', [x + 0.6, 3.05, z - 1.1], [x + 2.6, 3.15, z + 1.1]);
      g.box('type', [x + 0.75, 3.05, z - 0.95], [x + 2.45, 3.13, z + 0.95]);
      for (let i = 0; i < 4; i++) g.box('wood', [x - 2.8, 0.5 + i * 0.6, z + 1.6], [x + 2.8, 0.56 + i * 0.6, z + 1.65]);
    }
    // reams of paper on a bench by the west wall; printed sheets drying on lines under the ceiling
    {
      g.box('wood', [-L2 + t + 0.2, 1.5, -7.5], [-L2 + t + 2.4, 1.65, 2.0]);
      for (const z of [-7.3, -2.3]) for (const sx of [-1, 1]) g.box('wood', [-L2 + t + 1.3 + sx * 0.9 - 0.08, 0, z], [-L2 + t + 1.3 + sx * 0.9 + 0.08, 1.5, z + 0.16]);
      for (let i = 0; i < 8; i++) {
        const z = -7.0 + i * 1.1, h = 0.4 + rand() * 0.7;
        g.box('sheet', [-L2 + t + 0.4, 1.65, z], [-L2 + t + 2.2, 1.65 + h, z + 0.95]);
      }
      const lineY = D.upper - 1.45;
      for (const z of [-1.6, -0.4, 0.8, 2.0]) {
        G('lines').beam('line', V(-L2 + t, lineY, z), V(-4.0, lineY, z), 0.02, 0.02);
        for (let x = -L2 + t + 1.2; x < -4.6; x += 1.55) {
          const a = V(x, lineY, z), d = 0.75;
          G('sheets').quad('sheet', [V(x - 0.7, lineY, z), V(x + 0.7, lineY, z), V(x + 0.7, lineY - d, z - 0.12), V(x - 0.7, lineY - d, z - 0.12)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, 0, -1));
          G('sheets').quad('sheet', [V(x - 0.7, lineY, z), V(x + 0.7, lineY, z), V(x + 0.7, lineY - d, z + 0.12), V(x - 0.7, lineY - d, z + 0.12)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, 0, 1));
          void a;
        }
      }
    }
    // the stove, its pipe into the chimney
    {
      const x = -L2 + t + 2.4, z = 0;
      g.box('iron', [x - 1.0, 0.5, z - 0.8], [x + 1.0, 2.7, z + 0.8]);
      for (const [a, b] of [[-0.85, -0.65], [0.85, -0.65], [-0.85, 0.65], [0.85, 0.65]]) g.box('iron', [x + a - 0.08, 0, z + b - 0.08], [x + a + 0.08, 0.5, z + b + 0.08]);
      g.addBuffer('iron', new THREE.CylinderGeometry(0.28, 0.28, 4.6, 12, 1, true), new THREE.Matrix4().makeTranslation(x, 2.7 + 2.3, z));
      g.addBuffer('iron', new THREE.CylinderGeometry(0.28, 0.28, x - (-L2 + t) + 0.1, 12, 1, true).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation((x + (-L2 + t)) / 2, 7.3, z));
    }
  }

  // the front door: a panelled leaf, opening in
  const doors = [];
  {
    const w = walls[0], h = w.holes.find((x) => x.kind === 'door');
    const u0 = h.poly[0][0] + 0.15, u1 = h.poly[1][0] - 0.15, Hh = D.door.top - 0.17;
    const g = new Geo();
    const Pl = frameP(V(0, 0, 0.07), V(1, 0, 0), Y, V(0, 0, -1));
    slab(g, { front: 'door', back: 'door', side: 'door' }, Pl, rect(0, u1 - u0, 0, Hh), { w0: 0, w1: 0.15 });
    for (const [a, b] of [[0.35, 3.2], [3.75, Hh - 0.35]]) for (const [c, e] of [[0.3, (u1 - u0) / 2 - 0.12], [(u1 - u0) / 2 + 0.12, u1 - u0 - 0.3]]) {
      g.box(trim, [c, a, -0.03], [e, b, 0.0]);
      g.box(trim, [c, a, 0.15], [e, b, 0.18]);
    }
    g.addBuffer('ironBright', new THREE.SphereGeometry(0.09, 8, 6), new THREE.Matrix4().makeTranslation(u1 - u0 - 0.3, 3.3, 0.25));
    const m = g.mesh(M, `door (${era})`);
    m.castShadow = m.receiveShadow = true;
    const wrap = new THREE.Group();
    wrap.position.copy(w.P(u0, 0.02, t - 0.1));
    const Dh = w.T.clone();
    wrap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Dh, Y, Dh.clone().cross(Y).normalize()));
    const pivot = new THREE.Group();
    wrap.add(pivot); pivot.add(m); group.add(wrap);
    const out = Dh.clone().cross(Y).dot(w.N) > 0 ? 1 : -1;
    const zOut = W2 + (old ? 9 : D.porch.depth + 6);
    doors.push({ id: `the front door (${era})`, pivot, sign: out > 0 ? 1 : -1, open: 1.6,
      route: { out: [D.door.x, D.ground, zOut], mid: [D.door.x, 0, W2 - t / 2], in: [D.door.x, 0, W2 - 4.5] },
      hit: (p) => Math.abs(p.x - D.door.x) < D.door.half && p.z > W2 - t - 0.3 && p.z < W2 + 0.4 && p.y > -0.3 && p.y < D.door.top,
      enabled: () => group.visible });
  }

  const parts = meshes(geos, M, group);
  for (const [k, m] of Object.entries(parts)) m.name = `${k} (${era})`;
  for (const k of ['lines', 'sheets']) if (parts[k]) parts[k].userData.noPrint = true;   // the sheets drying on their lines: too thin
  return { group, parts, doors };
}

export function build(T) {
  const M = makeMaterials(T);
  const root = new THREE.Group();
  root.name = 'The printing house, Bethany';
  const st = { era: 'office' };
  const versions = { today: buildHouse(M, 'today'), office: buildHouse(M, 'office') };
  for (const v of Object.values(versions)) root.add(v.group);

  // the street in front and the one round the west corner (PHOTO: a corner lot; today paved with a stone curb, before
  // an earth lane: GUESS), in short lengths
  const geos = {};
  const G = (n) => geos[n] || (geos[n] = new Geo());
  const street = (k, pts, w) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 20);
      for (let j = 0; j < n; j++) {
        const p = V(ax + (bx - ax) * j / n, D.ground + 0.02, az + (bz - az) * j / n), q = V(ax + (bx - ax) * (j + 1) / n, D.ground + 0.02, az + (bz - az) * (j + 1) / n);
        G(k).beam(k === 'now' ? 'street' : 'lane', p, q, w, 0.04);
      }
    }
  };
  const path = [[220, 36], [60, 36], [-30, 34], [-40, 26], [-42, 0], [-42, -220]];
  street('now', path, 20);
  street('old', path, 12);
  for (let i = 0; i < path.length - 1; i++) {        // the curb on the house side, today
    const [ax, az] = path[i], [bx, bz] = path[i + 1];
    const d = V(bx - ax, 0, bz - az).normalize(), nrm = V(-d.z, 0, d.x).multiplyScalar(10);
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 20);
    for (let j = 0; j < n; j++) {
      const p = V(ax + (bx - ax) * j / n, D.ground + 0.2, az + (bz - az) * j / n).add(nrm), q = V(ax + (bx - ax) * (j + 1) / n, D.ground + 0.2, az + (bz - az) * (j + 1) / n).add(nrm);
      G('nowCurb').beam('curb', p, q, 0.5, 0.4);
    }
  }
  const shared = meshes(geos, M, root);
  for (const m of Object.values(shared)) m.userData.noPrint = true;

  let cutOn = false;
  const apply = () => {
    for (const [k, v] of Object.entries(versions)) {
      v.group.visible = k === st.era;
      for (const p of ['roof', 'upper']) if (v.parts[p]) v.parts[p].visible = !cutOn;
    }
    shared.now.visible = shared.nowCurb.visible = st.era === 'today';
    shared.old.visible = st.era === 'office';
  };
  const setFinish = (name, value) => { st[name] = value; apply(); };
  const onCut = (on) => { cutOn = on; apply(); };
  const canStand = (x, z, y, doorOpen) => {
    if (y > 4) return null;
    const m = 0.45, t = D.t;
    const inside = x > -L2 + t + m && x < L2 - t - m && z > -W2 + t + m && z < W2 - t - m;
    if (inside) {
      if (st.era === 'office' && x > 7.5 && z < -W2 + t + 3.4) return null;      // the stair
      return 0;
    }
    if (doorOpen && Math.abs(x - D.door.x) < D.door.half - 0.4 && z > W2 - 1 && z < W2 + 3) return 0;
    return null;
  };
  apply();
  const allParts = {};
  for (const v of Object.values(versions)) for (const m of Object.values(v.parts)) allParts[m.name] = m;
  const doors = Object.values(versions).flatMap((v) => v.doors);
  const floors = Object.values(versions).map((v) => v.parts.floor).filter(Boolean);
  return { root, parts: { ...allParts, roof: { get visible() { return !cutOn; } }, ...shared }, materials: M, setFinish, onCut, doors, canStand, floors, state: st };
}
