// The Campbell Mansion's grounds: the outbuildings, walks and road round the house, used by campbell-mansion-model.js.
// Places and sizes from the HABS landscape survey of June 1991 (WV-212 addendum, sheet 4: "Campbell Mansion Site Plan,
// Existing Plant Material", 1" = 20', read on crops put into house coordinates with Strangers' Hall's outline); what
// they look like from the site's photographs (the spring house, the schoolhouse, the study) and the National Historic
// Landmark nomination (1993). House coordinates: X east from Strangers' Hall's west wall, Z south from its north wall,
// feet. GUESS where marked. See planning/3d-models/campbell-mansion/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, wall, slab, rect, frameP, PLAN, sashWindow, openingFrame } from '../kit.js';

// A small gabled frame building on a stone footing. ridge: 'x' (gables east and west) or 'z' (gables north and south).
// openings: [{ side: 'n'|'s'|'e'|'w', at: (feet along that side from its right-hand end seen from outside), w, v0, v1,
// door }]. Clapboard with corner boards; on the eave sides a frieze board and a boxed cornice (HABS photograph 1, 1979)
function outbuilding(G, H, { x0, x1, z0, z1, floor, h, rise, ridge, over = 0.9, openings = [], footing = 'found' }) {
  const g = G('grounds'), t = 0.45;
  const sides = { s: [[x1, z1], [x0, z1]], w: [[x0, z1], [x0, z0]], n: [[x0, z0], [x1, z0]], e: [[x1, z0], [x1, z1]] };
  const gable = (k) => (ridge === 'x' ? k === 'e' || k === 'w' : k === 'n' || k === 's');
  const along = ridge === 'x', a0 = along ? x0 - over * 0.6 : z0 - over * 0.6, a1 = along ? x1 + over * 0.6 : z1 + over * 0.6;
  const c0 = along ? z0 : x0, c1 = along ? z1 : x1, cm = (c0 + c1) / 2, eY = floor + h - over * rise / ((c1 - c0) / 2), rY = floor + h + rise;
  const sY = eY - 0.3;                                   // the soffit of the boxed cornice
  for (const [k, [a, b]] of Object.entries(sides)) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), T = V((b[0] - a[0]) / L, 0, (b[1] - a[1]) / L), N = V(T.z, 0, -T.x), O = V(a[0], 0, a[1]);
    const top = gable(k) ? [[0, floor + h - 0.2], [L / 2, floor + h + rise - 0.3], [L, floor + h - 0.2]] : floor + h;   // under the roof's skin
    const ops = openings.filter((o) => o.side === k);
    const P = wall(g, { O, T, N, t, outer: [0, L], inner: [t, L - t], v0: floor - 0.3, top,
      holes: ops.map((o) => rect(o.at - o.w / 2, o.at + o.w / 2, floor + o.v0, floor + o.v1)), k: { outer: 'clap', inner: 'plaster', reveal: 'trim', top: 'trim' } });
    for (const o of ops) {
      const u0 = o.at - o.w / 2, u1 = o.at + o.w / 2;
      openingFrame(g, 'trim', P, u0, u1, floor + o.v0, floor + o.v1, t, { b: 0.12, face: 0.3, sill: !o.door });
      if (o.door) slab(g, { front: 'door', side: 'trim' }, P, rect(u0 + 0.12, u1 - 0.12, floor + o.v0, floor + o.v1 - 0.12), { w0: 0.1, w1: 0.24 });
      else sashWindow(g, G('glass'), P, u0 + 0.12, u1 - 0.12, floor + o.v0 + 0.12, floor + o.v1 - 0.12, t * 0.4, { cols: 3, rows: 4, frame: 0.1, rails: [2] });
    }
    // corner boards, and the frieze board under the eaves
    slab(g, { front: 'trim' }, P, rect(-0.08, 0.36, floor - 0.3, sY), { w0: -0.08, w1: 0 });
    slab(g, { front: 'trim' }, P, rect(L - 0.36, L + 0.08, floor - 0.3, sY), { w0: -0.08, w1: 0 });
    if (!gable(k)) slab(g, { front: 'trim' }, P, rect(0.36, L - 0.36, sY - 0.7, sY), { w0: -0.07, w1: 0 });
    // the footing: stone, down to the lowest ground along this side
    let low = Infinity;
    for (let s = 0; s <= 4; s++) low = Math.min(low, H(a[0] + (b[0] - a[0]) * s / 4, a[1] + (b[1] - a[1]) * s / 4));
    slab(g, { front: footing }, P, rect(-0.1, L + 0.1, low - 0.5, floor - 0.3), { w0: -0.1, w1: t });
  }
  slab(g, { front: 'floor', back: 'floor' }, PLAN, rect(x0 + t, x1 - t, z0 + t, z1 - t), { w0: floor - 0.3, w1: floor, front: false, sides: false });
  // the roof: two planes of standing-seam metal, eaves `over` beyond the walls
  const pt = (a, c, y) => (along ? V(a, y, c) : V(c, y, a));
  const E = along ? V(1, 0, 0) : V(0, 0, 1);
  // the boxed cornice: a level soffit from each eave wall out to the fascia, closed at the gable ends
  for (const [cw, ce] of [[c0, c0 - over], [c1, c1 + over]]) {
    const [p, q] = [Math.min(cw, ce), Math.max(cw, ce)];
    slab(g, { front: 'trim' }, PLAN, along ? rect(a0, a1, p, q) : rect(p, q, a0, a1), { w0: sY, w1: sY + 0.06 });
    for (const [a, sg] of [[a0, -1], [a1, 1]]) {
      g.quad('trim', [pt(a, cw, sY), pt(a, ce, sY), pt(a, ce, eY - 0.25), pt(a, cw, floor + h - 0.32)], [[0, 0], [1, 0], [1, 1], [0, 1]], E.clone().multiplyScalar(sg));
    }
  }
  for (const [ce, cr] of [[c0 - over, cm], [c1 + over, cm]]) {
    const q = [pt(a0, ce, eY), pt(a1, ce, eY), pt(a1, cr, rY), pt(a0, cr, rY)];
    const n = new THREE.Vector3().subVectors(q[1], q[0]).cross(new THREE.Vector3().subVectors(q[2], q[0])).normalize();
    if (n.y < 0) n.negate();
    const S = n.clone().cross(E).normalize();
    const uv = (p) => [p.dot(E), p.dot(S)];
    for (const tri of [[0, 1, 2], [0, 2, 3]]) {
      g.tri('roof', tri.map((i) => q[i]), tri.map((i) => uv(q[i])), n);
      g.tri('roofUnder', tri.map((i) => q[i].clone().addScaledVector(n, -0.25)), tri.map((i) => uv(q[i])), n.clone().negate());
    }
    g.quad('trim', [q[0], q[1], q[1].clone().addScaledVector(n, -0.25), q[0].clone().addScaledVector(n, -0.25)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, -0.3, 0).add(along ? V(0, 0, ce < cm ? -1 : 1) : V(ce < cm ? -1 : 1, 0, 0)).normalize());
    // rake boards along the gable edges, closing the roof's thickness
    for (const [i, j, sg] of [[0, 3, -1], [1, 2, 1]]) {
      const lo = q[i].clone().addScaledVector(n, -0.4), hi = q[j].clone().addScaledVector(n, -0.4);
      g.quad('trim', [q[i], q[j], hi, lo], [[0, 0], [1, 0], [1, 1], [0, 1]], E.clone().multiplyScalar(sg));
    }
  }
}

export function buildGrounds(G, H, D) {
  const g = G('grounds');

  // ---------------- the schoolhouse: "a one-room frame building originally built in the 1820s near the northeast corner
  // of the house, was reconstructed on its same site in 1950-60, using the original floorboards" (NHL). 16'-5" x 14'-10"
  // on the 1991 site plan, which draws its ridge east-west with a chimney at its east end; the photographs show eaves to
  // the north and south, the chimney of red brick (Commons, Nyttend 2011). White clapboard, red standing-seam roof,
  // whitewashed stone footing (the site's mansion17.jpg). The door is in the south wall where the brick walk ends (HABS
  // photograph 1, 1979: a plain white door at the walk; the site plan), a six-over-six window east of it (Nyttend 2011)
  // and one in the north wall, west of the middle (mansion17.jpg). No photograph shows the gable ends: left without
  // openings (GUESS). Until 2026-11-23 the ridge ran north-south and the door was in the west gable, facing the well
  {
    const x0 = 95.2, x1 = 111.6, z0 = -12.8, z1 = 2.0, floor = H(103.4, -5.4) + 1.2, h = 8.6, rise = 6.0;
    const doorX = 100.4;                                   // on the walk (its centre X 99.4, 4.6 ft wide)
    outbuilding(G, H, { x0, x1, z0, z1, floor, h, rise, ridge: 'x', footing: 'stoneLime', openings: [
      { side: 's', at: x1 - doorX, w: 2.9, v0: 0, v1: 6.6, door: true }, { side: 's', at: x1 - 104.8, w: 2.3, v0: 2.7, v1: 6.5 },
      { side: 'n', at: 101.0 - x0, w: 2.3, v0: 2.7, v1: 6.5 }] });
    g.box('brickW', [109.2, floor + 7.6, -6.2], [110.8, floor + h + rise + 2.3, -4.6]);
    g.box('brickW', [109.1, floor + h + rise + 2.1, -6.3], [110.9, floor + h + rise + 2.4, -4.5]);
    // a stone step from the walk up to the sill
    const yg = H(doorX, z1 + 0.8);
    if (floor - yg > 0.5) g.box('stoneW', [doorX - 1.8, yg - 0.3, z1 + 0.1], [doorX + 1.8, (floor + yg) / 2, z1 + 1.3]);
  }

  // ---------------- the spring house: "reconstructed in 1951-63, although it rests over the old stone trough" (NHL); 13'-7"
  // x 13'-10" on the 1991 site plan, east of the house down in the ravine, its ridge north-south and a short stair, about
  // 4 ft long, out from its west side (site plan). The site's photograph "The Spring House Rebuilt In The 1950's"
  // (mansion16.jpg, from the south-west): white clapboard on a base of coursed fieldstone, not whitewashed, about 3½ ft
  // high; a red standing-seam roof; the door in the west wall, north of its middle, with an open wooden stair straight
  // down from the sill; a small opening high in the base's south face; no window in the south gable. Until 2026-11-23 the
  // ridge ran east-west, with the door in the west gable and the steps along the wall
  {
    const x0 = 148.6, x1 = 162.2, z0 = 33.4, z1 = 47.2;
    const floor = H(155.4, 40.3) + 4.2, doorZ = 39.6;
    outbuilding(G, H, { x0, x1, z0, z1, floor, h: 8.0, rise: 5.6, ridge: 'z', footing: 'fieldStone', openings: [
      { side: 'w', at: z1 - doorZ, w: 2.6, v0: 0, v1: 6.4, door: true }] });
    // the opening in the base's south face, over the old trough
    g.box('firebox', [153.8, floor - 1.9, z1 + 0.1], [155.6, floor - 0.5, z1 + 0.14]);
    // the stair: open treads between two stringers, straight out from the door
    const tr = 0.78, za = doorZ - 1.4, zb = doorZ + 1.4, xs = x0 - 0.1;
    const yb = H(xs - 3.2, doorZ), n = Math.max(3, Math.round((floor - yb) / 0.7)), rs = (floor - yb) / n;
    for (let k = 1; k < n; k++) g.box('greyWood', [xs - k * tr - 0.08, floor - rs * k - 0.12, za + 0.12], [xs - (k - 1) * tr, floor - rs * k, zb - 0.12]);
    const run = (floor - 0.45 - yb) * tr / rs;
    for (const z of [za + 0.06, zb - 0.06]) g.beam('greyWood', V(xs + 0.05, floor - 0.38, z), V(xs - run, yb + 0.05, z), 0.12, 0.72);
  }

  // ---------------- the stone foundation of "a former greenhouse/summer house located southeast of the main house in the
  // front yard" (NHL); 12 by 11 ft on the site plan, a dry-stone wall drawn stone by stone
  {
    const x0 = 111.6, x1 = 123.6, z0 = 75.0, z1 = 86.0, t = 1.3;
    for (const [a, b] of [[[x0, z0], [x1, z0 + t]], [[x0, z1 - t], [x1, z1]], [[x0, z0], [x0 + t, z1]], [[x1 - t, z0], [x1, z1]]]) {
      const yl = Math.min(H(a[0], a[1]), H(b[0], b[1]));
      g.box('found', [a[0], yl - 0.5, a[1]], [b[0], Math.max(H(a[0], a[1]), H(b[0], b[1])) + 1.4, b[1]]);
    }
  }

  // ---------------- the well, "located between the main house and school house" (NHL). Its place from the 1991 site plan
  // (sheet 4, read at 10 px/ft on a crop put into house coordinates by the schoolhouse's outline): a square about 4'-5"
  // by 4'-6" in the kitchen court, 3'-9" west of the schoolhouse, at the end of the flagstone path round the oak. Its form
  // GUESS: no photograph shows it; a square whitewashed stone curb about 2'-6" high with a board lid. (Until 2026-12-02
  // it was a round curb at (88, -1), place and form both GUESS; until 2026-11-25 it stood against the schoolhouse door.)
  {
    const x0 = 87.0, x1 = 91.4, z0 = -9.8, z1 = -5.3, t = 0.9;
    const yl = Math.min(H(x0, z0), H(x1, z0), H(x0, z1), H(x1, z1)), top = Math.max(H(x0, z0), H(x1, z0), H(x0, z1), H(x1, z1)) + 2.5;
    for (const [a, b] of [[[x0, z0], [x1, z0 + t]], [[x0, z1 - t], [x1, z1]], [[x0, z0 + t], [x0 + t, z1 - t]], [[x1 - t, z0 + t], [x1, z1 - t]]]) {
      g.box('stoneLime', [a[0], yl - 0.5, a[1]], [b[0], top, b[1]]);
    }
    g.box('firebox', [x0 + t, yl - 0.5, z0 + t], [x1 - t, top - 1.2, z1 - t]);                         // the dark shaft
    g.box('porchFloor', [x0 - 0.1, top, z0 - 0.1], [x1 + 0.1, top + 0.15, z1 + 0.1]);                   // the board lid
    for (const z of [z0 + 0.6, z1 - 0.6]) g.box('porchFloor', [x0 + 0.2, top + 0.15, z - 0.15], [x1 - 0.2, top + 0.27, z + 0.15]);
  }

  // ---------------- the road fence and its gate, today only (the "Road fence" switch): a white fence of four boards on
  // square posts along Route 67, and a white picket gate at the foot of the front walk between two posts with ball
  // finials (PHOTO: Commons, Nyttend 2011, the front from the road; the Clio photograph of the 1963 marker, the boards
  // close up). The gate as the 1991 survey drew its "Mansion gate" from a photograph of about 1860 (HABS addendum sheet
  // 10): 5 ft wide and 4 ft high, 1x3 pickets with pointed heads on 3x3 rails, 6x8 posts with turned balls; the fence
  // boards 1x6 on 4x4 posts. Neither the 1991 site plan nor the survey's photographs of 1979 show a road fence (the
  // survey proposed one), so the 1980 period has none. The posts' spacing (8 ft), the boards' heights and the fence's
  // two ends (X -190 and 140) GUESS, read off the two photographs.
  {
    const gf = G('groundsFence');
    const zf = (X) => 104 + 0.148 * (X + 60) - 14;                // 3 ft inside the road's north edge
    const len = Math.hypot(1, 0.148), ux = 1 / len, uz = 0.148 / len, nx = -uz, nz = ux;   // along the fence; south
    const gx = (D.mporch.steps[0] + D.mporch.steps[1]) / 2, gw = 5.0, pw = 0.5, pd = 0.67;
    const at = (X, off = 0) => [X + nx * off, zf(X) + nz * off];
    const post = (X, s, h) => {
      const [x, z] = at(X), y = H(x, z);
      gf.obox('trim', V(x, y + (h - 0.6) / 2, z), V(ux, 0, uz), Y, V(nx, 0, nz), [s[0] / 2, (h + 0.6) / 2, s[1] / 2]);
      return y;
    };
    const boardTops = [1.3, 2.25, 3.2, 4.15];
    const run = (a, b) => {                                       // posts from X a to X b, boards on the road side
      const n = Math.max(1, Math.round((b - a) / 8));
      const xs = Array.from({ length: n + 1 }, (_, k) => a + (b - a) * k / n);
      for (const X of xs) post(X, [0.33, 0.33], 4.2);
      for (let k = 0; k < n; k++) {
        const [xa, za] = at(xs[k], 0.21), [xb, zb] = at(xs[k + 1], 0.21);
        const ya = H(...at(xs[k])), yb = H(...at(xs[k + 1]));
        for (const t of boardTops) gf.beam('trim', V(xa - ux * 0.2, ya + t - 0.25, za - uz * 0.2), V(xb + ux * 0.2, yb + t - 0.25, zb + uz * 0.2), 0.08, 0.5);
      }
    };
    run(-190, gx - gw / 2 - pw);
    run(gx + gw / 2 + pw, 140);
    // the gate posts with their turned balls
    for (const X of [gx - gw / 2 - pw / 2, gx + gw / 2 + pw / 2]) {
      const y = post(X, [pw, pd], 4.9), [x, z] = at(X);
      gf.addBuffer('trim', new THREE.CylinderGeometry(0.2, 0.2, 0.15, 14), new THREE.Matrix4().makeTranslation(x, y + 4.97, z));
      gf.addBuffer('trim', new THREE.SphereGeometry(0.3, 14, 10), new THREE.Matrix4().makeTranslation(x, y + 5.3, z));
    }
    // the gate, shut: two rails and a brace behind the pickets (on the house side), pickets with pointed heads
    {
      const [xa, za] = at(gx - gw / 2 + 0.05, -0.05), [xb, zb] = at(gx + gw / 2 - 0.05, -0.05), y = H(...at(gx));
      for (const h of [0.75, 3.1]) gf.beam('trim', V(xa, y + h, za), V(xb, y + h, zb), 0.25, 0.25);
      gf.beam('trim', V(xa, y + 0.9, za), V(xb, y + 2.95, zb), 0.2, 0.25);
      const np = 10;
      for (let k = 0; k < np; k++) {
        const X = gx - gw / 2 + (k + 0.5) * gw / np, [x, z] = at(X, 0.12);
        gf.obox('trim', V(x, y + 0.3 + 3.4 / 2, z), V(ux, 0, uz), Y, V(nx, 0, nz), [0.125, 3.4 / 2, 0.04]);
        const tip = new THREE.ConeGeometry(0.18, 0.4, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.25);
        gf.addBuffer('trim', tip, new THREE.Matrix4().makeRotationY(-Math.atan2(uz, ux)).setPosition(x, y + 3.9, z));
      }
    }
  }

  // ---------------- Alexander Campbell's study, about 130 ft west of the house (site plan): its own model is set there by
  // campbell-mansion-model.js (until 2026-11-21 an outline stood here, turned the wrong way)

  // ---------------- walks (site plan): a flagstone walk from the study along the front of Strangers' Hall to the front
  // steps; a brick walk from the steps round the east end of the house to the kitchen court
  const walkInto = (gg, key, pts, wd, lift = 0.06) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 3));
      const tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz * wd / 2, nz = tx * wd / 2;
      for (let k = 0; k < n; k++) {
        const p0 = [ax + (bx - ax) * k / n, az + (bz - az) * k / n], p1 = [ax + (bx - ax) * (k + 1) / n, az + (bz - az) * (k + 1) / n];
        const q = [[p0[0] - nx, p0[1] - nz], [p1[0] - nx, p1[1] - nz], [p1[0] + nx, p1[1] + nz], [p0[0] + nx, p0[1] + nz]].map(([x, z]) => V(x, H(x, z) + lift, z));
        gg.quad(key, q, q.map((p) => [p.x, p.z]), Y);
      }
    }
  };
  const walk = (key, pts, wd, lift) => walkInto(g, key, pts, wd, lift);
  walk('stoneW', [[-121, 38], [-104, 47], [-80, 51], [-50, 51], [-20, 49], [10, 47.5], [40, 47], [54.2, 46.5]], 4.2);
  walk('inBrick', [[58.6, 46.4], [58.6, 55], [64, 58.5], [76, 58.5], [88, 53], [96, 44], [99.4, 32], [99.4, 4]], 4.6);
  // Route 67 below the front lawn (site plan): about 22 ft wide, on the slope
  {
    const zr = (X) => 104 + 0.148 * (X + 60);
    const pts = [];
    for (let X = -320; X <= 330; X += 10) pts.push([X, zr(X)]);
    const g0 = g;
    void g0;
    walkInto(G('groundRoad'), 'road', pts, 22, 0.1);
  }
  void D; void PLAN; void frameP;
}

export function groundsMaterials(T, std) {
  return {
    studyWall: std({ map: T.brickPainted, color: 0xfaf8f2, roughness: 0.9 }),
    road: std({ map: T.earth, color: 0x6a6866, roughness: 0.95 }),
    fieldStone: std({ map: T.rubble, color: 0xb4aa9a, roughness: 0.95 }),      // the spring house's base, not whitewashed (mansion16.jpg)
    greyWood: std({ map: T.boardsGrey, color: 0xc4c0b8, roughness: 0.9 }),     // its weathered stair
  };
}

// The surveyed trees near the house (site plan; plant schedule, sheet 11), in house coordinates: [X, Z, kind, size]. PA:
// Norway spruces (the "evergreens" of 1836 between the house and the study, Selina Campbell), LD: a larch, AS: sugar
// maples, QBM: the great oak in the kitchen court, CC: a redbud, PC: fruit trees east of the house, RP: a black locust,
// JN: a black walnut. Two spruces the survey drew south of the house (PA-2, PA-3) are left out: the recent photographs
// from the drive show none there, and they hid the house from the page's first view; nor two fruit trees east of the
// house (PC-2, PC-3) that stood in front of the East end view (no recent photograph of that side)
export const SURVEY_TREES = [
  [-50, 22, 'spruce', 1.05], [-44, 38, 'spruce', 1.1], [-82, 38, 'spruce', 1.0], [-110, 56, 'spruce', 1.05], [-110, 80, 'spruce', 0.95],
  [-122, 2, 'spruce', 1.0], [-186, 92, 'spruce', 0.9], [130, 40, 'spruce', 0.9],
  [-4, -24, 'broad', 1.15], [98, 56, 'broad', 1.0], [40, 56, 'broad', 0.4], [81, -6, 'broad', 1.35],
  [132, -10, 'broad', 0.5], [134, 60, 'broad', 0.5], [158, 54, 'broad', 0.55],
  [-58, -38, 'broad', 0.9], [-36, -64, 'broad', 1.0], [-14, -38, 'broad', 0.4],
];
