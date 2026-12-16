// Alexander Campbell's Study (Bethany, West Virginia; built 1832, addition 1836): the 3D model, built in code.
//
// Units are FEET. Axes: x = east, y = up, z = south. The centre of the hexagon is at the origin; the floor is y = 0.
// Dimensions come from the Historic American Buildings Survey measured drawing (HABS WV-119, sheet 1, 1976), read off
// the Library of Congress 400 dpi scan (150 px per foot at 3/8" = 1'-0"). Labelled dimensions on the sheet are given
// in feet-and-inches in the comments. Items marked PHOTO come from photographs (HABS 1979; Disciples of Christ
// Historical Society 2024; the c.1858 photograph of Campbell in the study). Items marked GUESS have no source.
// See planning/Alexander Campbell Study/MODEL-SPEC.md.
import * as THREE from 'three';

export const D = {
  // ---- the hexagon (HABS plan; sides face S, N and the four diagonals; corners point E and W)
  R: 8.10,            // outer circumradius = side length, to the brick face (plan; 16'-11 1/2" across the buttresses)
  wall: 1.15,         // wall thickness (plan)
  ground: -0.40,      // grade at the door, below the floor (south elevation)
  footing: -0.90,     // walls run down into the ground to here (hidden)
  wallTop: 9.19,      // 9'-2 1/4": top of the brick, underside of the cornice (section, elevation)
  // ---- cornice and roof (section A-A)
  eaveA: 7.76, eaveY: 9.80,   // roof edge: 9'-9 1/4", ~11" beyond the wall face
  curbY: 11.40,       // 11'-4 3/4": roof meets the cupola
  // ---- cupola (section, elevation; hexagonal, one 4-light sash per face)
  cupA: 2.30, cupT: 0.25, cupBase: 11.0, cupWallTop: 13.66,
  cupTop: 14.0,       // 14'-0": cupola cornice
  peak: 15.56,        // 15'-6 3/4": top of the cupola roof
  cupWin: { half: 0.85, v0: 11.95, v1: 13.55 },
  // ---- interior ceiling (section): a cove from the wall, sloping ceiling planes, then the open well of the cupola
  coveSpring: 8.19,   // 8'-2 1/4"
  coveTop: 9.92, coveIn: 1.0, wellA: 2.05, wellY: 10.80,
  // ---- south door (elevation, plan). The wall opening is the outer edge of the wooden frame: 6'-4" wide.
  door: { half: 3.17, spring: 6.10, apex: 8.07, r1: 1.1, frameIn: 0.33, ringW: 0.32,
          leafHalf: 1.47,   // 2'-11" door
          leafSpring: 6.13, leafApex: 7.73,  // the door has a pointed head reaching the top of the frame (elevation)
          setBack: 0.20 },                  // the door hangs at the inner face of the wall (plan, HABS photo 5)
  sidelight: { u0: 2.24, u1: 2.74, v0: 1.0, spring: 6.02, apex: 6.32, bars: [2.53, 3.80, 5.13] },
  // ---- blind lancet arches on the two faces either side of the door (elevation, plan)
  blind: { half: 1.57, sill: 2.48, spring: 6.45, apex: 8.20, depth: 0.30, ringW: 0.26 },
  // ---- buttresses at the four free corners (plan, elevation, section; sandstone caps: PHOTO 2024)
  butt: { w: 0.95, back: -0.9, p1: 0.45, p2: 0.10, set1: 4.6, set1Top: 5.0, set2: 8.5, capTop: 9.15 },
  // ---- the 1836 addition (plan, section; north wall and chimney: PHOTO 2024; roof shape and eave: GUESS)
  add: { zIn: -13.0, zOut: -14.1, eaveY: 8.60, ridgeY: 9.45, ceil: 7.89, over: 0.35, roofT: 0.10 },
  chimney: { half: 1.2, z0: -14.13, z1: -12.65, y0: 8.2, top: 12.15 },   // top of cap 12'-4 3/4" (section)
  breast: { half: 1.8, z: -12.30 },
  fire: { half: 1.5, h: 2.73, openHalf: 0.735, openSpring: 1.9, openApex: 2.39, depth: 1.25 },  // fireplace elevation, 1" = 1'
  northWin: { u0: 2.06, u1: 2.94, v0: 2.9, v1: 6.6 },  // two narrow windows beside the chimney (plan; heights PHOTO)
  tripleHung: { zc: -8.57, half: 1.46, v1: 6.75 },     // floor to 6'-9" (section)
  hearthZ: -9.87,                                      // brick paving in the north part of the addition (plan)
  // ---- shelving on the four diagonal walls (plan, section; open shelves c.1858: PHOTO; glazed doors 1979: PHOTO)
  cases: { depth: 1.0, gap: 0.98, top: 8.74, board: 0.07, shelves: [0.30, 1.40, 2.50, 3.60, 4.70, 5.75, 6.80, 7.85],
           glazedFrom: 3.03, glazedTo: 8.42 },
};

const COS30 = Math.cos(Math.PI / 6);
export const APO = D.R * COS30;                              // outer apothem (7.015)
export const RIN = D.R - D.wall / COS30;                     // inner circumradius = inner side (6.772)
export const APO_IN = RIN * COS30;                           // inner apothem (5.865)

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0);
const ang = (k) => k * Math.PI / 3;                          // corner k: 0 = E, 1 = SE, 2 = SW, 3 = W, 4 = NW, 5 = NE
export const vtx = (R, k, y = 0) => V(R * Math.cos(ang(k)), y, R * Math.sin(ang(k)));
// face k runs from corner k to corner k+1: 0 = ESE (blind arch), 1 = S (door), 2 = WSW (blind arch), 3 = WNW, 4 = N (open
// to the addition), 5 = ENE
export const faceN = (k) => V(Math.cos(ang(k) + Math.PI / 6), 0, Math.sin(ang(k) + Math.PI / 6));

// ------------------------------------------------------------------ geometry accumulator (one group per material)
class Geo {
  constructor() { this.groups = new Map(); }
  _g(key) {
    let g = this.groups.get(key);
    if (!g) { g = { p: [], n: [], u: [] }; this.groups.set(key, g); }
    return g;
  }
  // P: 3 points; U: 3 [u,v]; N: one normal (also fixes the winding) or 3 per-vertex normals
  tri(key, P, U, N) {
    const e1 = new THREE.Vector3().subVectors(P[1], P[0]);
    const e2 = new THREE.Vector3().subVectors(P[2], P[0]);
    const fn = e1.cross(e2);
    if (fn.lengthSq() < 1e-14) return;
    const per = Array.isArray(N);
    const ref = per ? N[0].clone().add(N[1]).add(N[2]) : N;
    const flip = ref ? fn.dot(ref) < 0 : false;
    const order = flip ? [0, 2, 1] : [0, 1, 2];
    const flat = per ? null : (N ? N.clone().normalize() : fn.clone().normalize());
    const g = this._g(key);
    for (const i of order) {
      const p = P[i], n = per ? N[i] : flat;
      g.p.push(p.x, p.y, p.z); g.n.push(n.x, n.y, n.z); g.u.push(U[i][0], U[i][1]);
    }
  }
  quad(key, P, U, N) {
    const per = Array.isArray(N);
    this.tri(key, [P[0], P[1], P[2]], [U[0], U[1], U[2]], per ? [N[0], N[1], N[2]] : N);
    this.tri(key, [P[0], P[2], P[3]], [U[0], U[2], U[3]], per ? [N[0], N[2], N[3]] : N);
  }
  // a flat polygon with holes; map([a,b]) -> Vector3, uv([a,b]) -> [u,v]
  face(key, contour, holes, map, n, uv = (q) => q) {
    const c2 = contour.map((p) => new THREE.Vector2(p[0], p[1]));
    const h2 = holes.map((h) => h.map((p) => new THREE.Vector2(p[0], p[1])));
    const all = contour.concat(...holes);
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(c2, h2)) {
      this.tri(key, [map(all[a]), map(all[b]), map(all[c])], [uv(all[a]), uv(all[b]), uv(all[c])], n);
    }
  }
  mesh(materials, name) {
    const keys = [...this.groups.keys()];
    let count = 0;
    for (const k of keys) count += this.groups.get(k).p.length / 3;
    const pos = new Float32Array(count * 3), nrm = new Float32Array(count * 3), uv = new Float32Array(count * 2);
    const geo = new THREE.BufferGeometry();
    let at = 0;
    keys.forEach((k, mi) => {
      const g = this.groups.get(k), n = g.p.length / 3;
      pos.set(g.p, at * 3); nrm.set(g.n, at * 3); uv.set(g.u, at * 2);
      geo.addGroup(at, n, mi);
      at += n;
    });
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, keys.map((k) => materials[k]));
    m.name = name;
    return m;
  }
}

const area = (poly) => {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
};

// side walls of a polygon swept from w0 to w1. inward = normals point into the polygon (the reveal of a hole).
function ring(geo, key, poly, w0, w1, P, inward) {
  const ccw = area(poly) > 0;
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv);
    if (L < 1e-9) continue;
    let nu = -dv / L, nv = du / L;                        // left normal: inside of a CCW polygon
    if (ccw !== inward) { nu = -nu; nv = -nv; }
    const n3 = P(a[0] + nu, a[1] + nv, w0).sub(P(a[0], a[1], w0));
    geo.quad(key, [P(a[0], a[1], w0), P(b[0], b[1], w0), P(b[0], b[1], w1), P(a[0], a[1], w1)],
      [[s, w0], [s + L, w0], [s + L, w1], [s, w1]], n3);
    s += L;
  }
}

// A slab: contour (with holes and blind recesses) in a plane (u, v), thickness from w0 to w1.
// P(u, v, w) maps to world. The front face (at w0) faces toward smaller w.
function slab(geo, k, P, contour, { holes = [], recesses = [], w0 = 0, w1 = 0.1, front = true, back = true, sides = true } = {}) {
  const nF = P(0, 0, w0 - 1).sub(P(0, 0, w0));
  if (front) geo.face(k.front, contour, holes.concat(recesses.map((r) => r.poly)), (q) => P(q[0], q[1], w0), nF);
  if (back) geo.face(k.back || k.front, contour, holes, (q) => P(q[0], q[1], w1), nF.clone().negate());
  if (sides) ring(geo, k.side || k.front, contour, w0, w1, P, false);
  for (const h of holes) ring(geo, k.hole || k.side || k.front, h, w0, w1, P, true);
  for (const r of recesses) {
    const key = k.recess || k.front;
    ring(geo, key, r.poly, w0, w0 + r.depth, P, true);
    geo.face(key, r.poly, [], (q) => P(q[0], q[1], w0 + r.depth), nF);
  }
}

// A frame for slabs: point = O + A*a + B*b + C*c
const frameP = (O, A, B, C) => (a, b, c) => O.clone().addScaledVector(A, a).addScaledVector(B, b).addScaledVector(C, c);
const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

// A wall panel whose outer face and inner face have different lengths (mitred corners), with through-holes and blind
// recesses. u along the wall, v = height, w = depth in from the outer face. top: a number or a polyline [[u, v], ...].
function wall(geo, s) {
  const P = frameP(s.O, s.T, Y, s.N.clone().negate());
  const topAt = typeof s.top === 'number' ? () => s.top : (u) => {
    const t = s.top;
    for (let i = 0; i < t.length - 1; i++) {
      if (u >= t[i][0] - 1e-9 && u <= t[i + 1][0] + 1e-9) return t[i][1] + (t[i + 1][1] - t[i][1]) * (u - t[i][0]) / (t[i + 1][0] - t[i][0]);
    }
    return u < t[0][0] ? t[0][1] : t[t.length - 1][1];
  };
  const breaks = typeof s.top === 'number' ? [] : s.top.map((p) => p[0]);
  const contour = ([u0, u1]) => {
    const pts = [[u0, s.v0], [u1, s.v0], [u1, topAt(u1)]];
    for (const u of [...breaks].sort((a, b) => b - a)) if (u < u1 - 1e-6 && u > u0 + 1e-6) pts.push([u, topAt(u)]);
    pts.push([u0, topAt(u0)]);
    return pts;
  };
  const k = s.k, holes = s.holes || [], recs = s.recesses || [];
  geo.face(k.outer, contour(s.outer), holes.concat(recs.map((r) => r.poly)), (q) => P(q[0], q[1], 0), s.N);
  geo.face(k.inner, contour(s.inner), holes, (q) => P(q[0], q[1], s.t), s.N.clone().negate());
  for (const h of holes) ring(geo, k.reveal, h, 0, s.t, P, true);
  for (const r of recs) {
    ring(geo, k.recess || k.outer, r.poly, 0, r.depth, P, true);
    geo.face(k.recess || k.outer, r.poly, [], (q) => P(q[0], q[1], r.depth), s.N);
  }
  // top (possibly sloped)
  const [o0, o1] = s.outer, [i0, i1] = s.inner;
  const us = [o0, ...breaks.filter((u) => u > o0 + 1e-6 && u < o1 - 1e-6).sort((a, b) => a - b), o1];
  for (let i = 0; i < us.length - 1; i++) {
    const a = us[i], b = us[i + 1];
    const ai = Math.min(i1, Math.max(i0, a)), bi = Math.min(i1, Math.max(i0, b));
    geo.quad(k.top || k.reveal, [P(a, topAt(a), 0), P(b, topAt(b), 0), P(bi, topAt(bi), s.t), P(ai, topAt(ai), s.t)],
      [[a, 0], [b, 0], [bi, s.t], [ai, s.t]], Y);
  }
  if (s.bottom) {
    geo.quad(k.bottom || k.reveal, [P(o0, s.v0, 0), P(o1, s.v0, 0), P(i1, s.v0, s.t), P(i0, s.v0, s.t)],
      [[o0, 0], [o1, 0], [i1, s.t], [i0, s.t]], Y.clone().negate());
  }
  if (s.ends) {
    geo.quad(k.ends || k.inner, [P(o0, s.v0, 0), P(o0, topAt(o0), 0), P(i0, topAt(i0), s.t), P(i0, s.v0, s.t)],
      [[0, s.v0], [0, topAt(o0)], [s.t, topAt(i0)], [s.t, s.v0]], s.T.clone().negate());
    geo.quad(k.ends || k.inner, [P(o1, s.v0, 0), P(o1, topAt(o1), 0), P(i1, topAt(i1), s.t), P(i1, s.v0, s.t)],
      [[0, s.v0], [0, topAt(o1)], [s.t, topAt(i1)], [s.t, s.v0]], s.T.clone());
  }
  return P;
}

// Sweep a profile [[apothem, y], ...] around the hexagon (roofs, cornices, the cove ceiling).
// side +1: normals to the right of the direction of travel along the profile; -1: to the left.
function hexSweep(geo, key, prof, side, { smooth = false } = {}) {
  const n = prof.length;
  const seg = [];
  for (let i = 0; i < n - 1; i++) {
    const da = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], L = Math.hypot(da, dy) || 1;
    seg.push([side * dy / L, -side * da / L]);
  }
  const len = [0];
  for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const nAt = (j, s) => {                                 // profile normal at vertex j of segment s
    if (!smooth) return seg[s];
    const a = seg[Math.max(0, j - 1)], b = seg[Math.min(n - 2, j)];
    if (a[0] * b[0] + a[1] * b[1] < Math.cos(0.6)) return seg[s];   // a crease: keep it sharp
    const x = a[0] + b[0], y = a[1] + b[1], L = Math.hypot(x, y) || 1;
    return [x / L, y / L];
  };
  for (let k = 0; k < 6; k++) {
    const nk = faceN(k), tk = V(-nk.z, 0, nk.x);
    for (let i = 0; i < n - 1; i++) {
      const P = [], U = [], N = [];
      for (const [j, kk] of [[i, k], [i, k + 1], [i + 1, k + 1], [i + 1, k]]) {
        const p = vtx(prof[j][0] / COS30, kk, prof[j][1]);
        P.push(p);
        U.push([p.dot(tk), len[j]]);
        const q = nAt(j, i);
        N.push(nk.clone().multiplyScalar(q[0]).add(V(0, q[1], 0)).normalize());
      }
      geo.quad(key, P, U, N);
    }
  }
}

// ------------------------------------------------------------------ arch outlines, in (u, v) of a wall
// Two-centred pointed arch: points from the right springer over the apex to the left springer.
function pointedArc(half, spring, apex, n = 14) {
  const h = apex - spring, r = (half * half + h * h) / (2 * half), cx = half - r;
  const phi = Math.atan2(h, -cx);
  const right = [];
  for (let i = 0; i <= n; i++) {
    const a = phi * i / n;
    right.push([cx + r * Math.cos(a), spring + r * Math.sin(a)]);
  }
  return right.concat(right.slice(0, -1).reverse().map(([u, v]) => [-u, v]));
}
// Four-centred ("Tudor") arch: a small arc at each springer, then straight to the apex.
function tudorArc(half, spring, apex, r1, n = 10) {
  const cx = half - r1, dx = -cx, dy = apex - spring, L = Math.hypot(dx, dy);
  const beta = Math.atan2(dy, dx) - Math.acos(r1 / L);
  const right = [];
  for (let i = 0; i <= n; i++) {
    const a = beta * i / n;
    right.push([cx + r1 * Math.cos(a), spring + r1 * Math.sin(a)]);
  }
  right.push([0, apex]);
  return right.concat(right.slice(0, -2).reverse().map(([u, v]) => [-u, v]));
}
// closed outline: base line, right jamb, arch, left jamb (CCW)
const archPoly = (arc, half, base) => [[-half, base], [half, base], ...arc, [-half, base + 1e-9]].filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-6).slice(0, -1);
// a band between two arches (an architrave or a ring of voussoirs). jambs: include the vertical sides down to base.
function archBand(outerArc, innerArc, outerHalf, innerHalf, base, jambs) {
  const outer = jambs ? [[outerHalf, base], ...outerArc, [-outerHalf, base]] : outerArc;
  const inner = (jambs ? [[innerHalf, base], ...innerArc, [-innerHalf, base]] : innerArc).slice().reverse();
  return outer.concat(inner);
}

// ------------------------------------------------------------------ windows
// A sash window in a wall frame P(u, v, w): frame bars, muntins and glass, centred on depth w.
function sashWindow(geoT, geoG, P, u0, u1, v0, v1, w, { cols = 2, rows = 2, frame = 0.12, bar = 0.045, depth = 0.1, rails = [] } = {}) {
  const d0 = w - depth / 2, d1 = w + depth / 2;
  const bars = [rect(u0, u0 + frame, v0, v1), rect(u1 - frame, u1, v0, v1), rect(u0 + frame, u1 - frame, v0, v0 + frame), rect(u0 + frame, u1 - frame, v1 - frame, v1)];
  const iu0 = u0 + frame, iu1 = u1 - frame, iv0 = v0 + frame, iv1 = v1 - frame;
  for (let c = 1; c < cols; c++) { const u = iu0 + (iu1 - iu0) * c / cols; bars.push(rect(u - bar / 2, u + bar / 2, iv0, iv1)); }
  for (let r = 1; r < rows; r++) {
    const v = iv0 + (iv1 - iv0) * r / rows, b = rails.includes(r) ? 0.11 : bar;
    bars.push(rect(iu0, iu1, v - b / 2, v + b / 2));
  }
  for (const b of bars) slab(geoT, { front: 'trim' }, P, b, { w0: d0, w1: d1 });
  geoG.face('glass', rect(iu0, iu1, iv0, iv1), [], (q) => P(q[0], q[1], w), P(0, 0, w - 1).sub(P(0, 0, w)));
}

// ------------------------------------------------------------------ materials
export const ROOF_COLORS = { red: 0x8a3226, grey: 0x7d8387 };
export function makeMaterials(T) {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  return {
    brick: std({ map: T.brickPainted, bumpMap: T.brickBump, bumpScale: 1.2, roughness: 0.92 }),
    stoneExt: std({ map: T.plaster, roughness: 0.85 }),
    wallIn: std({ map: T.wallpaper, roughness: 0.92 }),
    ceil: std({ map: T.plaster, roughness: 0.95 }),
    trim: std({ color: 0xefebe2, roughness: 0.55 }),
    floor: std({ map: T.wood, roughness: 0.62 }),
    brickFloor: std({ map: T.brickRed, color: 0xc0a090, roughness: 0.95 }),
    stone: std({ map: T.stone, roughness: 0.9 }),
    roof: std({ map: T.seams, color: ROOF_COLORS.red, roughness: 0.5, metalness: 0.3 }),
    iron: std({ color: 0x3a3734, roughness: 0.45, metalness: 0.55 }),
    soot: std({ map: T.brickRed, color: 0x4d3f38, roughness: 1 }),
    dark: std({ color: 0x151311, roughness: 1 }),
    glass: std({ color: 0xcfe1e6, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    grass: std({ map: T.grass, roughness: 1 }),
    book: std({ map: T.book, roughness: 0.78 }),
  };
}

// ------------------------------------------------------------------ the building
export function buildStudy(T) {
  const M = makeMaterials(T);
  const root = new THREE.Group();
  root.name = 'Alexander Campbell Study';
  const geos = {};
  const G = (name) => geos[name] || (geos[name] = new Geo());
  const { R, wall: t } = D;

  // ---------------- hexagon walls
  const doorArc = tudorArc(D.door.half, D.door.spring, D.door.apex, D.door.r1);
  const doorPoly = archPoly(doorArc, D.door.half, 0);
  const b = D.blind;
  const blindArc = pointedArc(b.half, b.spring, b.apex);
  const blindPoly = archPoly(blindArc, b.half, b.sill);
  let southP = null;
  for (let k = 0; k < 6; k++) {
    const A = vtx(R, k), B = vtx(R, k + 1), N = faceN(k);
    const spec = { O: A.clone().add(B).multiplyScalar(0.5), T: B.clone().sub(A).normalize(), N, t,
      outer: [-R / 2, R / 2], inner: [-RIN / 2, RIN / 2], v0: D.footing, top: D.wallTop,
      k: { outer: 'brick', inner: 'wallIn', reveal: 'brick', recess: 'brick', top: 'brick' } };
    if (k === 1) { spec.holes = [doorPoly]; spec.k.reveal = 'trim'; }
    if (k === 0 || k === 2) spec.recesses = [{ poly: blindPoly, depth: b.depth }];
    if (k === 4) { spec.v0 = D.add.ceil; spec.bottom = true; spec.k.inner = 'ceil'; spec.k.bottom = 'ceil'; }
    const P = wall(G('shell'), spec);
    if (k === 1) southP = P;
    if (k === 0 || k === 2) {
      // ring of brick round the blind arch, and a sill
      const outerArc = pointedArc(b.half + b.ringW, b.spring, b.apex + b.ringW * 1.1);
      slab(G('shell'), { front: 'brick' }, P, archBand(outerArc, blindArc, b.half + b.ringW, b.half, b.sill, true), { w0: -0.04, w1: 0.01 });
      slab(G('shell'), { front: 'stoneExt' }, P, rect(-b.half - 0.3, b.half + 0.3, b.sill - 0.22, b.sill), { w0: -0.12, w1: b.depth });
    }
  }

  // ---------------- south door: outer wooden architrave, brick voussoirs, the door frame with sidelights, the door
  {
    const d = D.door, P = southP;
    const inArc = tudorArc(d.half - d.frameIn, d.spring, d.apex - d.frameIn * 1.03, d.r1 - d.frameIn);
    slab(G('shell'), { front: 'trim' }, P, archBand(doorArc, inArc, d.half, d.half - d.frameIn, 0, true), { w0: -0.06, w1: 0.2 });
    const ringArc = tudorArc(d.half + d.ringW, d.spring, d.apex + d.ringW * 1.03, d.r1 + d.ringW);
    slab(G('shell'), { front: 'brick' }, P, archBand(ringArc, doorArc, d.half + d.ringW, d.half, 0, false), { w0: -0.035, w1: 0.01 });
    // the frame that fills the opening at the inner face: a notch for the door, two lancet sidelights
    const sl = D.sidelight;
    const lancet = (sgn) => {
      const half = (sl.u1 - sl.u0) / 2, c = sgn * (sl.u0 + sl.u1) / 2;
      return archPoly(pointedArc(half, sl.spring, sl.apex, 8), half, sl.v0).map(([u, v]) => [u + c, v]);
    };
    const lh = d.leafHalf + 0.01;
    const leafArc = pointedArc(lh, d.leafSpring, d.leafApex + 0.01, 12);
    const contour = [[-d.half, 0], [-lh, 0], ...leafArc.slice().reverse(), [lh, 0], [d.half, 0], ...doorArc];
    const w0 = t - d.setBack, w1 = t - 0.05;
    const panel = (u0, u1, base, spring, apex) => archPoly(pointedArc((u1 - u0) / 2, spring, apex, 6), (u1 - u0) / 2, base).map(([u, v]) => [u + (u0 + u1) / 2, v]);
    const recesses = [];
    for (const sg of [-1, 1]) {
      const m = sg < 0 ? [-2.0, -1.59] : [1.59, 2.0], g = sg < 0 ? [-sl.u1, -sl.u0] : [sl.u0, sl.u1];
      recesses.push({ poly: panel(m[0], m[1], 1.1, 5.55, 5.84), depth: 0.03 }, { poly: panel(g[0], g[1], 0.15, 0.62, 0.86), depth: 0.03 });
    }
    slab(G('shell'), { front: 'trim' }, P, contour, { holes: [lancet(-1), lancet(1)], recesses, w0, w1 });
    for (const sgn of [-1, 1]) {
      const poly = lancet(sgn), wm = (w0 + w1) / 2;
      G('glass').face('glass', poly, [], (q) => P(q[0], q[1], wm), P(0, 0, wm - 1).sub(P(0, 0, wm)));
      const c = sgn * (sl.u0 + sl.u1) / 2, h = (sl.u1 - sl.u0) / 2;
      for (const v of sl.bars) slab(G('shell'), { front: 'trim' }, P, rect(c - h, c + h, v - 0.03, v + 0.03), { w0: wm - 0.04, w1: wm + 0.04 });
    }
  }

  // ---------------- the door leaf, hinged on the west side so it swings into the room (plan)
  const doorPivot = new THREE.Group();
  doorPivot.name = 'door';
  {
    const d = D.door, w = 2 * d.leafHalf - 0.01, th = 0.15;
    const hinge = southP(d.leafHalf, 0, t - 0.05);                // west jamb, inner face of the frame
    doorPivot.position.copy(hinge);
    const geo = new Geo();
    const P = (u, v, ww) => V(u, v, th - ww);                     // ww = 0 at the outside face
    const panel = (c) => archPoly(pointedArc(0.315, 6.06, 6.5, 8), 0.315, 1.0).map(([u, v]) => [u + c, v]);
    const hl = d.leafHalf - 0.005;
    const leaf = archPoly(pointedArc(hl, d.leafSpring, d.leafApex, 14), hl, 0).map(([u, v]) => [u + d.leafHalf, v]);
    slab(geo, { front: 'trim' }, P, leaf, { recesses: [{ poly: panel(d.leafHalf - 0.745), depth: 0.035 }, { poly: panel(d.leafHalf + 0.745), depth: 0.035 }], w0: 0, w1: th });
    const c = d.leafHalf;
    slab(geo, { front: 'trim' }, P, [[c, 6.72], [c + 0.19, 6.91], [c, 7.1], [c - 0.19, 6.91]], { w0: -0.05, w1: 0 });
    for (const ww of [-0.08, th + 0.0]) slab(geo, { front: 'iron' }, P, rect(w - 0.32, w - 0.2, 3.05, 3.17), { w0: ww, w1: ww + 0.08 });
    const m = geo.mesh(M, 'door leaf');
    doorPivot.add(m);
    root.add(doorPivot);
  }

  // ---------------- buttresses at the corners E, SE, SW, W
  const bu = D.butt;
  for (const k of [0, 1, 2, 3]) {
    const O = vtx(R, k), r = O.clone().normalize(), tg = V(-r.z, 0, r.x);
    const plan = frameP(O, r, tg, Y);
    const side = frameP(O, r, Y, tg);
    const hw = bu.w / 2;
    slab(G('shell'), { front: 'brick' }, plan, rect(bu.back, bu.p1, -hw, hw), { w0: D.footing, w1: bu.set1 });
    slab(G('shell'), { front: 'stoneExt' }, side, [[bu.back, bu.set1], [bu.p1 + 0.05, bu.set1], [bu.p1 + 0.05, bu.set1 + 0.08], [bu.p2, bu.set1Top], [bu.back, bu.set1Top]], { w0: -hw - 0.03, w1: hw + 0.03 });
    slab(G('shell'), { front: 'brick' }, plan, rect(bu.back, bu.p2, -hw, hw), { w0: bu.set1Top, w1: bu.set2 });
    slab(G('shell'), { front: 'stoneExt' }, side, [[bu.back, bu.set2], [bu.p2 + 0.04, bu.set2], [bu.p2 + 0.04, bu.set2 + 0.06], [-0.5, bu.capTop], [bu.back, bu.capTop]], { w0: -hw - 0.02, w1: hw + 0.02 });
  }

  // ---------------- cornice, roof, cupola (the 'roof' part is hidden by the cutaway)
  const cav = (a0, y0, r, n = 5) => Array.from({ length: n + 1 }, (_, i) => {
    const th = Math.PI - (Math.PI / 2) * i / n;                   // concave quarter round from the wall face
    return [a0 + r + r * Math.cos(th), y0 + r * Math.sin(th)];
  });
  hexSweep(G('roof'), 'trim', [...cav(APO, D.wallTop, 0.25), [APO + 0.31, D.wallTop + 0.25], [APO + 0.31, 9.72], [D.eaveA - 0.02, 9.72], [D.eaveA, D.eaveY]], 1);
  hexSweep(G('roof'), 'roof', [[D.eaveA, D.eaveY], [D.cupA, D.curbY]], 1);
  const cR = D.cupA / COS30, cRi = (D.cupA - D.cupT) / COS30;
  for (let k = 0; k < 6; k++) {
    const A = vtx(cR, k), B = vtx(cR, k + 1), N = faceN(k);
    const cw = D.cupWin;
    const P = wall(G('roof'), { O: A.clone().add(B).multiplyScalar(0.5), T: B.clone().sub(A).normalize(), N, t: D.cupT,
      outer: [-cR / 2, cR / 2], inner: [-cRi / 2, cRi / 2], v0: D.cupBase, top: D.cupWallTop,
      holes: [rect(-cw.half, cw.half, cw.v0, cw.v1)], k: { outer: 'trim', inner: 'trim', reveal: 'trim' } });
    sashWindow(G('roof'), G('roofGlass'), P, -cw.half, cw.half, cw.v0, cw.v1, 0.1, { cols: 2, rows: 2, frame: 0.09, depth: 0.08 });
  }
  hexSweep(G('roof'), 'trim', [...cav(D.cupA, D.cupWallTop, 0.14, 4), [D.cupA + 0.2, D.cupWallTop + 0.14], [D.cupA + 0.2, 13.93], [D.cupA + 0.38, 13.93], [D.cupA + 0.40, D.cupTop]], 1);
  hexSweep(G('roof'), 'roof', [[D.cupA + 0.40, D.cupTop], [0.0001, D.peak]], 1);

  // ---------------- interior ceiling: cove, sloping planes, the cupola well; the cupola ceiling
  {
    const prof = [];
    for (let i = 0; i <= 8; i++) {
      const a = (Math.PI / 2) * i / 8;
      prof.push([APO_IN - D.coveIn * (1 - Math.cos(a)), D.coveSpring + (D.coveTop - D.coveSpring) * Math.sin(a)]);
    }
    prof.push([D.wellA, D.wellY], [D.wellA, D.cupBase]);
    hexSweep(G('ceiling'), 'ceil', prof, -1, { smooth: true });
    const hex = Array.from({ length: 6 }, (_, k) => { const p = vtx(cRi, k); return [p.x, p.z]; });
    G('ceiling').face('ceil', hex, [], (q) => V(q[0], D.cupWallTop - 0.04, q[1]), V(0, -1, 0));
    // the addition's flat ceiling
    const h = RIN / 2;
    G('ceiling').face('ceil', rect(-h, h, D.add.zIn, -APO_IN), [], (q) => V(q[0], D.add.ceil, q[1]), V(0, -1, 0));
  }

  // ---------------- floors
  {
    const hex = Array.from({ length: 6 }, (_, k) => { const p = vtx(RIN, k); return [p.x, p.z]; });
    const up = V(0, 1, 0), at0 = (q) => V(q[0], 0, q[1]);
    G('floor').face('floor', hex, [], at0, up);
    const h = RIN / 2;
    G('floor').face('floor', rect(-h, h, D.hearthZ, -APO_IN), [], at0, up);
    G('floor').face('brickFloor', rect(-h, h, D.add.zIn, D.hearthZ), [], at0, up);
  }

  // ---------------- the 1836 addition
  const a = D.add, ho = R / 2, hi = RIN / 2;
  {
    const tw = ho - hi;
    const th = D.tripleHung;
    const eastP = wall(G('shell'), { O: V(ho, 0, 0), T: V(0, 0, -1), N: V(1, 0, 0), t: tw, outer: [APO, -a.zOut], inner: [APO_IN, -a.zIn],
      v0: D.footing, top: a.eaveY, holes: [rect(-th.zc - th.half, -th.zc + th.half, 0, th.v1)],
      k: { outer: 'brick', inner: 'wallIn', reveal: 'trim', top: 'brick' } });
    sashWindow(G('shell'), G('glass'), eastP, -th.zc - th.half + 0.06, -th.zc + th.half - 0.06, 0.02, th.v1 - 0.06, 0.22,
      { cols: 3, rows: 6, frame: 0.13, rails: [2, 4], depth: 0.12 });
    wall(G('shell'), { O: V(-ho, 0, 0), T: V(0, 0, -1), N: V(-1, 0, 0), t: tw, outer: [APO, -a.zOut], inner: [APO_IN, -a.zIn],
      v0: D.footing, top: a.eaveY, k: { outer: 'brick', inner: 'wallIn', reveal: 'brick', top: 'brick' } });
    const nw = D.northWin;
    const northP = wall(G('shell'), { O: V(0, 0, a.zOut), T: V(1, 0, 0), N: V(0, 0, -1), t: a.zIn - a.zOut, outer: [-ho, ho], inner: [-hi, hi],
      v0: D.footing, top: [[-ho, a.eaveY], [0, a.ridgeY], [ho, a.eaveY]],
      holes: [rect(-nw.u1, -nw.u0, nw.v0, nw.v1), rect(nw.u0, nw.u1, nw.v0, nw.v1)],
      k: { outer: 'brick', inner: 'wallIn', reveal: 'trim', top: 'brick' } });
    for (const s of [-1, 1]) {
      const u0 = s < 0 ? -nw.u1 : nw.u0, u1 = s < 0 ? -nw.u0 : nw.u1;
      sashWindow(G('shell'), G('glass'), northP, u0 + 0.03, u1 - 0.03, nw.v0 + 0.03, nw.v1 - 0.03, 0.3, { cols: 1, rows: 6, frame: 0.1, rails: [3] });
    }
    // roof: a low gable, ridge running north-south at 9'-5 1/2" (section); eaves and pitch GUESS
    const m = (a.ridgeY - a.eaveY) / ho, xo = ho + a.over;
    const z0 = a.zOut - 0.08, z1 = -6.4;
    const yTop = (x) => a.ridgeY + a.roofT - m * Math.abs(x), yBot = (x) => a.ridgeY - m * Math.abs(x);
    const sl = Math.hypot(xo, m * xo);
    for (const s of [-1, 1]) {
      const g = G('roof');
      g.quad('roof', [V(0, yTop(0), z0), V(0, yTop(0), z1), V(s * xo, yTop(xo), z1), V(s * xo, yTop(xo), z0)],
        [[z0, 0], [z1, 0], [z1, sl], [z0, sl]], V(s * m, 1, 0));
      g.quad('trim', [V(0, yBot(0), z0), V(0, yBot(0), z1), V(s * xo, yBot(xo), z1), V(s * xo, yBot(xo), z0)],
        [[z0, 0], [z1, 0], [z1, sl], [z0, sl]], V(-s * m, -1, 0));
      g.quad('trim', [V(s * xo, yBot(xo) - 0.08, z0), V(s * xo, yBot(xo) - 0.08, z1), V(s * xo, yTop(xo), z1), V(s * xo, yTop(xo), z0)],
        [[z0, 0], [z1, 0], [z1, 0.3], [z0, 0.3]], V(s, 0, 0));
      g.quad('trim', [V(0, yBot(0) - 0.08, z0), V(s * xo, yBot(xo) - 0.08, z0), V(s * xo, yTop(xo), z0), V(0, yTop(0), z0)],
        [[0, 0], [sl, 0], [sl, 0.3], [0, 0.3]], V(0, 0, -1));
    }
    slab(G('roof'), { front: 'roof' }, frameP(V(0, 0, 0), V(1, 0, 0), V(0, 0, 1), Y), rect(-0.12, 0.12, z0, z1), { w0: yTop(0) - 0.02, w1: yTop(0) + 0.07 });
    // chimney stack and cap
    const c = D.chimney;
    const plan = frameP(V(0, 0, 0), V(1, 0, 0), V(0, 0, 1), Y);
    slab(G('shell'), { front: 'brick' }, plan, rect(-c.half, c.half, c.z0, c.z1), { w0: c.y0, w1: c.top });
    slab(G('shell'), { front: 'brick' }, plan, rect(-c.half - 0.12, c.half + 0.12, c.z0 - 0.12, c.z1 + 0.12), { w0: c.top, w1: c.top + 0.25 });
    G('shell').face('dark', rect(-0.45, 0.45, -13.8, -13.0), [], (q) => V(q[0], c.top + 0.252, q[1]), Y);
  }

  // ---------------- fireplace: chimney breast, firebox, cast-iron surround (fireplace elevation and Section B-B)
  {
    const f = D.fire, bz = D.breast.z;
    const fireArc = tudorArc(f.openHalf, f.openSpring, f.openApex, 0.35, 6);
    const P = wall(G('shell'), { O: V(0, 0, bz), T: V(1, 0, 0), N: V(0, 0, 1), t: a.zIn - bz < 0 ? bz - a.zIn : 0.7,
      outer: [-D.breast.half, D.breast.half], inner: [-D.breast.half, D.breast.half], v0: -0.05, top: a.ceil, ends: true,
      recesses: [{ poly: archPoly(fireArc, f.openHalf, 0), depth: f.depth }],
      k: { outer: 'wallIn', inner: 'wallIn', reveal: 'wallIn', recess: 'soot', top: 'wallIn', ends: 'wallIn' } });
    const plate = [[-f.half, 0], [-f.openHalf, 0], ...fireArc.slice().reverse(), [f.openHalf, 0], [f.half, 0], [f.half, f.h], [-f.half, f.h]];
    slab(G('shell'), { front: 'iron' }, P, plate, { w0: -0.06, w1: 0 });
    for (const s of [-1, 1]) slab(G('shell'), { front: 'iron' }, P, rect(s > 0 ? 1.24 : -1.4, s > 0 ? 1.4 : -1.24, 0, 2.36), { w0: -0.12, w1: -0.06 });
    slab(G('shell'), { front: 'iron' }, P, rect(-1.58, 1.58, 2.36, 2.5), { w0: -0.17, w1: -0.06 });
    // inner frame with a low gabled head round the opening (fireplace elevation)
    const g0 = [[-1.08, 0.12], [-0.86, 0.12], [-0.86, 1.82], [0, 2.1], [0.86, 1.82], [0.86, 0.12], [1.08, 0.12], [1.08, 1.9], [0, 2.22], [-1.08, 1.9]];
    slab(G('shell'), { front: 'iron' }, P, g0, { w0: -0.1, w1: -0.06 });
    for (const sg of [-1, 1]) {
      const ball = new THREE.SphereGeometry(0.07, 12, 8).translate(sg * 1.32, 2.57, D.breast.z + 0.12);
      const g = G('shell')._g('iron'), pos = ball.attributes.position, nrm = ball.attributes.normal, uv = ball.attributes.uv, idx = ball.index;
      for (let i = 0; i < idx.count; i++) { const j = idx.getX(i); g.p.push(pos.getX(j), pos.getY(j), pos.getZ(j)); g.n.push(nrm.getX(j), nrm.getY(j), nrm.getZ(j)); g.u.push(uv.getX(j), uv.getY(j)); }
    }
    slab(G('shell'), { front: 'iron' }, P, rect(-1.16, 1.16, 0.12, 0.5), { w0: -0.34, w1: -0.28 });
    for (const s of [-1, 1]) slab(G('shell'), { front: 'iron' }, P, rect(s * 1.2 - 0.06, s * 1.2 + 0.06, 0, 0.62), { w0: -0.38, w1: -0.24 });
    for (const v of [0.35, 0.5, 0.65, 0.8]) slab(G('shell'), { front: 'iron' }, P, rect(-0.6, 0.6, v, v + 0.035), { w0: 0.12, w1: 0.55 });
    for (const s of [-0.55, 0.55]) slab(G('printGrate'), { front: 'iron' }, P, rect(s - 0.07, s + 0.07, -0.05, 0.83), { w0: 0.14, w1: 0.53 });   // print only: what the bars stand on
  }

  // ---------------- step, path, ground
  {
    const plan = frameP(V(0, 0, 0), V(1, 0, 0), V(0, 0, 1), Y);
    slab(G('ground'), { front: 'stone' }, plan, rect(-3.35, 3.35, APO - 0.05, APO + 1.25), { w0: D.ground - 0.3, w1: -0.03 });
    let z = APO + 1.45, rnd = 7;
    const rand = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
    while (z < 34) {                                              // flagstone path to the south (HABS photos 1, 2)
      const l = 1.1 + rand() * 0.9, w = 1.2 + rand() * 1.1, x = (rand() - 0.5) * 0.8;
      const pts = Array.from({ length: 7 }, (_, i) => {
        const an = (i / 7) * Math.PI * 2, rr = 0.85 + rand() * 0.25;
        return [x + Math.cos(an) * w / 2 * rr, z + l / 2 + Math.sin(an) * l / 2 * rr];
      });
      slab(G('ground'), { front: 'stone' }, plan, pts, { w0: D.ground - 0.1, w1: D.ground + 0.04 });
      z += l + 0.15 + rand() * 0.2;
    }
  }

  // ---------------- shelving on the four diagonal walls
  const cs = D.cases;
  const caseFaces = [{ k: 0, corner: 'lo' }, { k: 2, corner: 'hi' }, { k: 3, corner: 'lo' }, { k: 5, corner: 'hi' }];
  const caseFrames = [];
  for (const { k, corner } of caseFaces) {
    const I0 = vtx(RIN, k), I1 = vtx(RIN, k + 1), Tt = I1.clone().sub(I0).normalize(), Nin = faceN(k).negate();
    const Pc = frameP(I0, Tt, Nin, Y);                            // (u along the wall, d out from the wall, y up)
    const Li = RIN, mit = Math.tan(Math.PI / 6);                  // the front recedes 0.577 ft per ft of depth at the corner
    const lo = corner === 'lo' ? 0 : cs.gap, hi = corner === 'lo' ? Li - cs.gap : Li;
    const poly = (d0, d1) => corner === 'lo'
      ? [[d0 * mit, d0], [hi, d0], [hi, d1], [d1 * mit, d1]]
      : [[lo, d0], [Li - d0 * mit, d0], [Li - d1 * mit, d1], [lo, d1]];
    const free = corner === 'lo' ? hi : lo, inward = corner === 'lo' ? -1 : 1;
    const um = (lo + hi) / 2 + (corner === 'lo' ? 0.3 : -0.3);
    caseFrames.push({ Pc, Tt, Nin, lo, hi, corner, free, inward, um, mit, Li });
    const g = G('shelves');
    const end = free === hi ? rect(hi - 0.07, hi, 0, cs.depth) : rect(lo, lo + 0.07, 0, cs.depth);
    slab(g, { front: 'trim' }, Pc, end, { w0: 0, w1: cs.top });
    slab(g, { front: 'trim' }, Pc, poly(cs.depth - 0.06, cs.depth - 0.01), { w0: 0, w1: cs.shelves[0] });
    for (const h of cs.shelves) slab(g, { front: 'trim' }, Pc, poly(0, cs.depth - 0.02), { w0: h - cs.board, w1: h });
    slab(g, { front: 'trim' }, Pc, poly(0, cs.depth), { w0: 8.52, w1: 8.6 });
    slab(g, { front: 'trim' }, Pc, poly(0, cs.depth + 0.12), { w0: 8.6, w1: cs.top });
    slab(g, { front: 'trim' }, Pc, rect(um - 0.035, um + 0.035, 0, cs.depth - 0.02), { w0: cs.shelves[0], w1: 8.52 });
    // 1979: glazed doors over the upper shelves, on a projecting ledge (HABS photos 4, 5)
    const gl = G('glazed');
    slab(gl, { front: 'trim' }, Pc, poly(0, cs.depth + 0.08), { w0: cs.glazedFrom - 0.06, w1: cs.glazedFrom + 0.02 });
    const fu0 = corner === 'lo' ? cs.depth * mit + 0.02 : lo + 0.07, fu1 = corner === 'lo' ? hi - 0.07 : Li - cs.depth * mit - 0.02;
    const Pd = frameP(I0.clone().addScaledVector(Nin, cs.depth + 0.04), Tt, Y, Nin.clone().negate());   // (u, v=y, w toward the wall)
    const mid = (fu0 + fu1) / 2;
    for (const [u0, u1] of [[fu0, mid], [mid, fu1]]) {
      sashWindow(gl, G('glazedGlass'), Pd, u0 + 0.005, u1 - 0.005, cs.glazedFrom + 0.02, cs.glazedTo, 0, { cols: 3, rows: 5, frame: 0.12, depth: 0.06, bar: 0.035 });
    }
  }

  // ---------------- books (c.1858 photograph: open shelves crowded with books; titles, sizes and colours GUESS)
  const books = (() => {
    const max = 2600;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const face = Math.floor(i / 4);                            // +x, -x, +y, -y, +z (spine), -z
      if (face === 4) uv.setX(i, 0.5 + uv.getX(i) * 0.5);
      else uv.setXY(i, 0.25, 0.5);
    }
    const mesh = new THREE.InstancedMesh(geo, M.book, max);
    mesh.name = 'books';
    let n = 0, s = 12345;
    const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const palette = [[0.36, 0.22, 0.13], [0.42, 0.26, 0.15], [0.29, 0.18, 0.11], [0.45, 0.17, 0.12], [0.5, 0.21, 0.15],
      [0.19, 0.24, 0.16], [0.16, 0.14, 0.12], [0.62, 0.52, 0.36], [0.3, 0.12, 0.1], [0.24, 0.2, 0.18]];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
    for (const f of caseFrames) {
      const Tp = Y.clone().cross(f.Nin).normalize();
      const rot = new THREE.Matrix4().makeBasis(Tp, Y, f.Nin);
      q.setFromRotationMatrix(rot);
      const frontAt = (u) => Math.min(cs.depth - 0.03, (f.corner === 'lo' ? u : f.Li - u) / f.mit - 0.03);
      const segs = f.corner === 'lo' ? [[0.05, f.um - 0.04], [f.um + 0.04, f.hi - 0.08]] : [[f.lo + 0.08, f.um - 0.04], [f.um + 0.04, f.Li - 0.05]];
      cs.shelves.forEach((h, si) => {
        const ceilH = (si + 1 < cs.shelves.length ? cs.shelves[si + 1] - cs.board : 8.52) - h;
        for (const [ua, ub] of segs) {
          let u = ua + 0.01;
          while (u < ub && n < max) {
            if (rand() < 0.04) { u += 0.08 + rand() * 0.3; continue; }
            const thick = rand() < 0.08 ? 0.2 + rand() * 0.1 : 0.06 + rand() * 0.11;
            if (u + thick > ub) break;
            const height = Math.min(ceilH - 0.05, ceilH * (0.6 + rand() * 0.32));
            const front = Math.min(frontAt(u), frontAt(u + thick));
            const depth = Math.min(0.48 + rand() * 0.3, front - 0.02);
            if (depth < 0.32) { u += thick; continue; }
            const p = f.Pc(u + thick / 2, front - depth / 2, h + height / 2);
            m4.compose(p, q, V(thick - 0.004, height, depth));
            mesh.setMatrixAt(n, m4);
            const c = palette[Math.floor(rand() * palette.length)], j = 0.85 + rand() * 0.3;
            col.setRGB(c[0] * j, c[1] * j, c[2] * j, THREE.SRGBColorSpace);
            mesh.setColorAt(n, col);
            n++;
            u += thick;
          }
        }
      });
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh;
  })();

  // ---------------- meshes
  const parts = {};
  for (const [name, geo] of Object.entries(geos)) {
    const mesh = geo.mesh(M, name);
    const isGlass = name.toLowerCase().includes('glass');
    mesh.castShadow = !isGlass && name !== 'ground';
    mesh.receiveShadow = !isGlass;
    if (isGlass) mesh.renderOrder = 2;
    parts[name] = mesh;
    root.add(mesh);
  }
  parts.printGrate.visible = false;                    // goes into the print with the walls, never drawn (models/export.js)
  parts.printGrate.userData.printWith = parts.shell;
  doorPivot.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  books.castShadow = true; books.receiveShadow = true;
  root.add(books);
  parts.books = books;
  parts.door = doorPivot;

  // ---------------- finishes (each switch picks between states that the sources disagree on)
  const setFinish = (name, value) => {
    switch (name) {
      case 'exterior':                       // 'painted' (HABS 1979 photos) | 'brick' (2024 photos)
        M.brick.map = value === 'brick' ? T.brickStripped : T.brickPainted;
        M.brick.bumpScale = value === 'brick' ? 2.2 : 1.2;
        M.stoneExt.map = value === 'brick' ? T.stone : T.plaster;
        break;
      case 'floor':                          // 'wood' (2024 photo) | 'concrete' (1979 photos)
        M.floor.map = value === 'concrete' ? T.concrete : T.wood;
        M.floor.roughness = value === 'concrete' ? 0.92 : 0.62;
        break;
      case 'walls':                          // 'paper' (c.1858 photo) | 'plaster' (1979, 2024)
        M.wallIn.map = value === 'plaster' ? T.plaster : T.wallpaper;
        break;
      case 'shelves':                        // 'open' (c.1858) | 'glazed' (1979)
        parts.glazed.visible = parts.glazedGlass.visible = value === 'glazed';
        break;
      case 'books':
        books.visible = value !== 'off';
        break;
      case 'roof':                           // 'red' (2024 photo) | 'grey' (unpainted metal: GUESS)
        M.roof.color.setHex(ROOF_COLORS[value] || ROOF_COLORS.red);
        break;
    }
    for (const m of Object.values(M)) m.needsUpdate = true;
  };

  return { root, parts, materials: M, setFinish, doorPivot };
}

// Where a visitor may stand inside (for walking): the hexagon clear of the shelves, the addition clear of the hearth,
// and the doorway when the door is open.
export function canStand(x, z, doorOpen) {
  if (z > -5.6) {
    for (let k = 0; k < 6; k++) {
      const n = faceN(k), lim = k === 1 ? APO_IN - 0.55 : k === 4 ? 99 : APO_IN - D.cases.depth - 0.45;
      if (n.x * x + n.z * z > lim) {
        return doorOpen && Math.abs(x) < 1.1 && z > 4.5 && z < 12;
      }
    }
    return true;
  }
  return Math.abs(x) < RIN / 2 - 0.5 && z > D.breast.z + 0.9 && z <= -5.0;
}
