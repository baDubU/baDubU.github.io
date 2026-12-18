// Shared geometry kit for the code-built 3D building models (/3d/*.html).
// Units are FEET. Axes: x = east, y = up, z = south. A model builds its meshes from these helpers, one Geo per part
// (one draw call per part, one geometry group per material key). Taken from the Alexander Campbell Study model
// (tools/demo_assets/study/study-model.js) and extended with boxes, swept profiles, hewn-log walls and roofs.
import * as THREE from 'three';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const Y = V(0, 1, 0);
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const ft = (feet, inches = 0) => feet + inches / 12;          // ft(29, 9) = 29'-9"

export function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

// ------------------------------------------------------------------ geometry accumulator (one group per material)
export class Geo {
  constructor() { this.groups = new Map(); }
  _g(key) {
    let g = this.groups.get(key);
    if (!g) { g = { p: [], n: [], u: [] }; this.groups.set(key, g); }
    return g;
  }
  get empty() { return this.groups.size === 0; }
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
  // An oriented box: centre C, unit axes A, B, Cc (right-handed or not), half sizes [a, b, c]. Texture u runs along the
  // longest of the two edges of each face, in feet; uvOff shifts it (so repeated timbers do not all look the same).
  obox(key, C, A, B, Cc, [a, b, c], { skip = '', uvOff = [0, 0], keys = null } = {}) {
    const axes = [A, B, Cc], half = [a, b, c];
    const corner = (sa, sb, sc) => C.clone().addScaledVector(A, sa * a).addScaledVector(B, sb * b).addScaledVector(Cc, sc * c);
    const faces = [['+a', 0, 1], ['-a', 0, -1], ['+b', 1, 1], ['-b', 1, -1], ['+c', 2, 1], ['-c', 2, -1]];
    for (const [name, ax, s] of faces) {
      if (skip.includes(name)) continue;
      const k = keys && keys[name] ? keys[name] : key;
      const o1 = (ax + 1) % 3, o2 = (ax + 2) % 3;
      const pts = [], uvs = [];
      const long = half[o1] >= half[o2];
      for (const [s1, s2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const sg = [0, 0, 0]; sg[ax] = s; sg[o1] = s1; sg[o2] = s2;
        pts.push(corner(sg[0], sg[1], sg[2]));
        const u = s1 * half[o1], v = s2 * half[o2];
        uvs.push(long ? [u + uvOff[0], v + uvOff[1]] : [v + uvOff[0], u + uvOff[1]]);
      }
      this.quad(k, pts, uvs, axes[ax].clone().multiplyScalar(s));
    }
  }
  // An axis-aligned box from min to max corners.
  box(key, [x0, y0, z0], [x1, y1, z1], opts = {}) {
    this.obox(key, V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), V(1, 0, 0), V(0, 1, 0), V(0, 0, 1),
      [Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2], opts);
  }
  // A beam between two points (its centre line), cross-section w (across, horizontal-ish) x h (the other way).
  beam(key, p0, p1, w, h, { up = Y, uvOff = [0, 0], skip = '' } = {}) {
    const d = p1.clone().sub(p0), L = d.length();
    if (L < 1e-6) return;
    const A = d.clone().normalize();
    let B = up.clone().sub(A.clone().multiplyScalar(up.dot(A)));
    if (B.lengthSq() < 1e-8) B = V(1, 0, 0).sub(A.clone().multiplyScalar(A.x));
    B.normalize();
    const Cc = A.clone().cross(B).normalize();
    this.obox(key, p0.clone().add(p1).multiplyScalar(0.5), A, B, Cc, [L / 2, h / 2, w / 2], { uvOff, skip });
  }
  // Merge a three.js geometry (cylinder, sphere, lathe...) under a key, after applying matrix m (optional).
  addBuffer(key, geometry, m = null, uvScale = 1) {
    const geo = geometry.index ? geometry.toNonIndexed() : geometry;
    if (m) geo.applyMatrix4(m);
    const pos = geo.attributes.position, nrm = geo.attributes.normal, uv = geo.attributes.uv;
    const g = this._g(key);
    for (let i = 0; i < pos.count; i++) {
      g.p.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      g.n.push(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
      g.u.push(uv ? uv.getX(i) * uvScale : 0, uv ? uv.getY(i) * uvScale : 0);
    }
  }
  // Sweep a closed profile [[w, v], ...] (counter-clockwise when w points right and v up) along u from u0 to u1, in a
  // frame P(u, v, w). Caps at each end with capKey (null = no cap). Profile u-texture runs along the sweep.
  sweep(key, P, prof, u0, u1, { capKey = key, caps = [true, true], uvOff = [0, 0], capUV = null } = {}) {
    const n = prof.length;
    let s = 0;
    const along = P(1, 0, 0).sub(P(0, 0, 0)).normalize();
    for (let i = 0; i < n; i++) {
      const a = prof[i], b = prof[(i + 1) % n];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 1e-9) continue;
      // outward normal of the edge (profile is CCW in (w, v)): rotate the edge direction by -90 degrees
      const ew = (b[0] - a[0]) / L, ev = (b[1] - a[1]) / L;
      const nW = ev, nV = -ew;
      const nrm = P(0, nV, nW).sub(P(0, 0, 0)).normalize();
      this.quad(key, [P(u0, a[1], a[0]), P(u1, a[1], a[0]), P(u1, b[1], b[0]), P(u0, b[1], b[0])],
        [[u0 + uvOff[0], s + uvOff[1]], [u1 + uvOff[0], s + uvOff[1]], [u1 + uvOff[0], s + L + uvOff[1]], [u0 + uvOff[0], s + L + uvOff[1]]], nrm);
      s += L;
    }
    if (capKey) {
      const cuv = capUV || ((q) => q);
      if (caps[0]) this.face(capKey, prof, [], (q) => P(u0, q[1], q[0]), along.clone().negate(), cuv);
      if (caps[1]) this.face(capKey, prof, [], (q) => P(u1, q[1], q[0]), along.clone(), cuv);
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
    geo.computeBoundingBox();
    const missing = keys.filter((k) => !materials[k]);
    if (missing.length) throw new Error(`${name}: no material for ${missing.join(', ')}`);
    const m = new THREE.Mesh(geo, keys.map((k) => materials[k]));
    m.name = name;
    return m;
  }
}

export const area = (poly) => {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
};

// side walls of a polygon swept from w0 to w1. inward = normals point into the polygon (the reveal of a hole).
export function ring(geo, key, poly, w0, w1, P, inward) {
  const ccw = area(poly) > 0;
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv);
    if (L < 1e-9) continue;
    let nu = -dv / L, nv = du / L;
    if (ccw !== inward) { nu = -nu; nv = -nv; }
    const n3 = P(a[0] + nu, a[1] + nv, w0).sub(P(a[0], a[1], w0));
    geo.quad(key, [P(a[0], a[1], w0), P(b[0], b[1], w0), P(b[0], b[1], w1), P(a[0], a[1], w1)],
      [[s, w0], [s + L, w0], [s + L, w1], [s, w1]], n3);
    s += L;
  }
}

// A slab: contour (with holes and blind recesses) in a plane (u, v), thickness from w0 to w1.
// P(u, v, w) maps to world. The front face (at w0) faces toward smaller w.
export function slab(geo, k, P, contour, { holes = [], recesses = [], w0 = 0, w1 = 0.1, front = true, back = true, sides = true, uv = (q) => q } = {}) {
  const nF = P(0, 0, w0 - 1).sub(P(0, 0, w0));
  if (front) geo.face(k.front, contour, holes.concat(recesses.map((r) => r.poly)), (q) => P(q[0], q[1], w0), nF, uv);
  if (back) geo.face(k.back || k.front, contour, holes, (q) => P(q[0], q[1], w1), nF.clone().negate(), uv);
  if (sides) ring(geo, k.side || k.front, contour, w0, w1, P, false);
  for (const h of holes) ring(geo, k.hole || k.side || k.front, h, w0, w1, P, true);
  for (const r of recesses) {
    const key = k.recess || k.front;
    ring(geo, key, r.poly, w0, w0 + r.depth, P, true);
    geo.face(key, r.poly, [], (q) => P(q[0], q[1], w0 + r.depth), nF, uv);
  }
}

// A frame for slabs: point = O + A*a + B*b + C*c
export const frameP = (O, A, B, C) => (a, b, c) => O.clone().addScaledVector(A, a).addScaledVector(B, b).addScaledVector(C, c);
export const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
export const PLAN = frameP(V(0, 0, 0), V(1, 0, 0), V(0, 0, 1), Y);      // (x, z, y): horizontal slabs, w = height

// A wall panel whose outer and inner faces may differ in length (mitred corners), with through-holes and blind recesses.
// u along the wall, v = height, w = depth in from the outer face. top: a number or a polyline [[u, v], ...].
export function wall(geo, s) {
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
  if (k.outer) geo.face(k.outer, contour(s.outer), holes.concat(recs.map((r) => r.poly)), (q) => P(q[0], q[1], 0), s.N);
  if (k.inner) geo.face(k.inner, contour(s.inner), holes, (q) => P(q[0], q[1], s.t), s.N.clone().negate());
  for (const h of holes) ring(geo, k.reveal, h, 0, s.t, P, true);
  for (const r of recs) {
    ring(geo, k.recess || k.outer, r.poly, 0, r.depth, P, true);
    geo.face(k.recess || k.outer, r.poly, [], (q) => P(q[0], q[1], r.depth), s.N);
  }
  const [o0, o1] = s.outer, [i0, i1] = s.inner;
  if (k.top !== null) {
    const us = [o0, ...breaks.filter((u) => u > o0 + 1e-6 && u < o1 - 1e-6).sort((a, b) => a - b), o1];
    for (let i = 0; i < us.length - 1; i++) {
      const a = us[i], b = us[i + 1];
      const ai = Math.min(i1, Math.max(i0, a)), bi = Math.min(i1, Math.max(i0, b));
      geo.quad(k.top || k.reveal, [P(a, topAt(a), 0), P(b, topAt(b), 0), P(bi, topAt(bi), s.t), P(ai, topAt(ai), s.t)],
        [[a, 0], [b, 0], [bi, s.t], [ai, s.t]], Y);
    }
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

// ------------------------------------------------------------------ arch outlines, in (u, v) of a wall
export function pointedArc(half, spring, apex, n = 14) {
  const h = apex - spring, r = (half * half + h * h) / (2 * half), cx = half - r;
  const phi = Math.atan2(h, -cx);
  const right = [];
  for (let i = 0; i <= n; i++) { const a = phi * i / n; right.push([cx + r * Math.cos(a), spring + r * Math.sin(a)]); }
  return right.concat(right.slice(0, -1).reverse().map(([u, v]) => [-u, v]));
}
export function roundArc(half, spring, n = 16, rise = half) {          // semicircle (rise = half) or segmental (rise < half)
  const r = (half * half + rise * rise) / (2 * rise), cy = spring + rise - r, a0 = Math.asin(clamp(half / r, -1, 1));
  // from the right springer (u = +half) over the top to the left (u = -half)
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (Math.PI / 2 - a0) + (2 * a0) * i / n;          // angle from +u axis
    return [r * Math.cos(a), cy + r * Math.sin(a)];
  });
}
export function tudorArc(half, spring, apex, r1, n = 10) {
  const cx = half - r1, dx = -cx, dy = apex - spring, L = Math.hypot(dx, dy);
  const beta = Math.atan2(dy, dx) - Math.acos(r1 / L);
  const right = [];
  for (let i = 0; i <= n; i++) { const a = beta * i / n; right.push([cx + r1 * Math.cos(a), spring + r1 * Math.sin(a)]); }
  right.push([0, apex]);
  return right.concat(right.slice(0, -2).reverse().map(([u, v]) => [-u, v]));
}
export const archPoly = (arc, half, base) => [[-half, base], [half, base], ...arc, [-half, base + 1e-9]].filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-6).slice(0, -1);
export function archBand(outerArc, innerArc, outerHalf, innerHalf, base, jambs) {
  const outer = jambs ? [[outerHalf, base], ...outerArc, [-outerHalf, base]] : outerArc;
  const inner = (jambs ? [[innerHalf, base], ...innerArc, [-innerHalf, base]] : innerArc).slice().reverse();
  return outer.concat(inner);
}

// ------------------------------------------------------------------ windows and frames
// A sash window in a wall frame P(u, v, w): frame bars, muntins and glass, centred on depth w.
export function sashWindow(geoT, geoG, P, u0, u1, v0, v1, w, { cols = 2, rows = 2, frame = 0.12, bar = 0.045, depth = 0.1, rails = [], key = 'trim', glass = 'glass' } = {}) {
  const d0 = w - depth / 2, d1 = w + depth / 2;
  const bars = [rect(u0, u0 + frame, v0, v1), rect(u1 - frame, u1, v0, v1), rect(u0 + frame, u1 - frame, v0, v0 + frame), rect(u0 + frame, u1 - frame, v1 - frame, v1)];
  const iu0 = u0 + frame, iu1 = u1 - frame, iv0 = v0 + frame, iv1 = v1 - frame;
  for (let c = 1; c < cols; c++) { const u = iu0 + (iu1 - iu0) * c / cols; bars.push(rect(u - bar / 2, u + bar / 2, iv0, iv1)); }
  for (let r = 1; r < rows; r++) {
    const v = iv0 + (iv1 - iv0) * r / rows, b = rails.includes(r) ? 0.11 : bar;
    bars.push(rect(iu0, iu1, v - b / 2, v + b / 2));
  }
  for (const b of bars) slab(geoT, { front: key }, P, b, { w0: d0, w1: d1 });
  if (geoG) geoG.face(glass, rect(iu0, iu1, iv0, iv1), [], (q) => P(q[0], q[1], w), P(0, 0, w - 1).sub(P(0, 0, w)));
}
// A board frame lining a rectangular opening (u0..u1, v0..v1) through a wall of depth t in frame P(u, v, w): jambs, head
// and sill boards of thickness b, standing proud of both faces by `proud`.
export function openingFrame(geo, key, P, u0, u1, v0, v1, t, { b = 0.12, proud = 0.04, sill = true, head = true, face = 0.33 } = {}) {
  const w0 = -proud, w1 = t + proud;
  const box = (a0, a1, c0, c1, e0, e1) => slab(geo, { front: key }, P, rect(a0, a1, c0, c1), { w0: e0, w1: e1 });
  box(u0, u0 + b, v0, v1, w0, w1);
  box(u1 - b, u1, v0, v1, w0, w1);
  if (head) box(u0, u1, v1 - b, v1, w0, w1);
  if (sill) box(u0, u1, v0, v0 + b, w0, w1);
  // casings on the outer face (wider boards round the opening)
  if (face > 0) {
    box(u0 - face + b, u0 + b, v0, v1 + face - b, w0 - 0.04, w0);
    box(u1 - b, u1 + face - b, v0, v1 + face - b, w0 - 0.04, w0);
    if (head) box(u0 - face + b, u1 + face - b, v1 - b, v1 + face - b, w0 - 0.04, w0);
  }
}

// ------------------------------------------------------------------ hewn-log walls
// A straight wall of hand-hewn logs laid in courses, with recessed chinking between them and the log ends left
// standing past the corners. Openings cut the logs. Frame P(u, v, w): u along the wall, v up, w in from the outer face.
//  courses: [[v0, v1], ...] the bottom and top of each log; u0/u1: where the logs end (beyond the corners if they project);
//  chink: [c0, c1] the u range of the chinking (between the corner logs); holes: [[ua, ub, va, vb], ...];
//  keys: { log: [keys...] (picked per log), end, chink }; t: thickness; bevel: the waney edge.
export function logWall(geo, P, s) {
  const { courses, t, holes = [], keys } = s;
  const rand = seeded(s.seed || 7);
  const logKeys = Array.isArray(keys.log) ? keys.log : [keys.log];
  const cut = (ua, ub, va, vb) => {                      // the u-segments of [ua, ub] left after the holes at [va, vb]
    let segs = [[ua, ub]];
    for (const [h0, h1, hv0, hv1] of holes) {
      if (vb <= hv0 + 1e-6 || va >= hv1 - 1e-6) continue;
      const next = [];
      for (const [a, b] of segs) {
        if (h1 <= a || h0 >= b) { next.push([a, b]); continue; }
        if (h0 > a) next.push([a, h0]);
        if (h1 < b) next.push([h1, b]);
      }
      segs = next;
    }
    return segs.filter(([a, b]) => b - a > 0.02);
  };
  courses.forEach(([v0, v1], i) => {
    const e = Math.min(s.bevel ?? 0.09, (v1 - v0) / 4);
    const bulge = (rand() - 0.5) * 0.04;                 // logs are not dressed to a line: each one sits a little in or out
    const w0 = -0.015 + bulge, w1 = t + 0.015 + bulge;
    const prof = [[w0 + e, v0], [w1 - e, v0], [w1, v0 + e], [w1, v1 - e], [w1 - e, v1], [w0 + e, v1], [w0, v1 - e], [w0, v0 + e]];
    // profile is CCW in (w, v)? edges go +w along the bottom, then up the inner face: that is CCW with w right, v up
    const ua = (s.ends?.[0] ?? s.u0) + (rand() - 0.5) * 0.06, ub = (s.ends?.[1] ?? s.u1) + (rand() - 0.5) * 0.06;
    const key = logKeys[Math.floor(rand() * logKeys.length)];
    const vc = (v0 + v1) / 2, wc = (w0 + w1) / 2;
    const capUV = (q) => [(q[0] - wc) * 0.9 + 0.5, (q[1] - vc) * 0.9 + 0.5];
    for (const [a, b] of cut(ua, ub, v0, v1)) {
      geo.sweep(key, P, prof, a, b, { capKey: keys.end, uvOff: [rand() * 8, rand()], capUV });
    }
    // chinking up to the next log
    const nx = courses[i + 1];
    if (nx && keys.chink && nx[0] > v1 + 0.01) {
      const inset = s.chinkInset ?? 0.1;
      const [c0, c1] = s.chink || [s.u0, s.u1];
      for (const [a, b] of cut(c0, c1, v1 - 0.02, nx[0] + 0.02)) {
        const cp = [[inset, v1 - 0.03], [t - inset, v1 - 0.03], [t - inset, nx[0] + 0.03], [inset, nx[0] + 0.03]];
        geo.sweep(keys.chink, P, cp, a, b, { capKey: keys.chink, uvOff: [rand() * 4, 0] });
      }
    }
  });
}

// An opening in a log wall is cut between courses: its sill on the top of a log and its head under the bottom of one.
// Given the wall's courses and the opening's nominal sill and head, the nearest such heights. (logWall cuts every log
// the opening touches over its whole height, so an opening that stops partway up a log leaves a slot above or below its
// frame unless it is snapped first.) The opening keeps at least its nominal size, give or take 3 in.
export function snapToCourses(courses, v0, v1) {
  const tops = courses.map((c) => c[1]).filter((x) => x <= v0 + 0.25), bottoms = courses.map((c) => c[0]).filter((x) => x >= v1 - 0.25);
  return [tops.length ? Math.max(...tops) : v0, bottoms.length ? Math.min(...bottoms) : v1];
}

// Courses from a base height up to a top height with logs of about `logH` and chinking of about `gap`; jitter in feet.
export function makeCourses(base, top, n, { gapFrac = 0.2, jitter = 0.06, seed = 3, offset = 0 } = {}) {
  const rand = seeded(seed);
  const step = (top - base) / n, out = [];
  for (let i = 0; i < n; i++) {
    const c0 = base + (i + offset) * step, c1 = c0 + step;
    const g = step * gapFrac * (0.6 + rand() * 0.8);
    const v0 = c0 + g / 2 + (i === 0 && offset === 0 ? -g / 2 : 0) + (rand() - 0.5) * jitter * 0.5;
    const v1 = c1 - g / 2 + (rand() - 0.5) * jitter;
    out.push([v0, Math.max(v0 + 0.3, v1)]);
  }
  return out;
}

// ------------------------------------------------------------------ roofs
// A sloping roof plane given in a frame: R(u, s, d): u along the eave, s up the slope from the eave edge, d out of the
// plane (toward the weather). Covering on top, underside below, thickness th; edges (fascia/verge) as `edge`.
export function roofPlane(geo, keys, R, u0, u1, s0, s1, th, { underUV = null } = {}) {
  const out = R(0, 0, 1).sub(R(0, 0, 0)).normalize();
  geo.quad(keys.top, [R(u0, s0, th), R(u1, s0, th), R(u1, s1, th), R(u0, s1, th)], [[u0, s0], [u1, s0], [u1, s1], [u0, s1]], out);
  if (keys.under) geo.quad(keys.under, [R(u0, s0, 0), R(u1, s0, 0), R(u1, s1, 0), R(u0, s1, 0)], [[u0, s0], [u1, s0], [u1, s1], [u0, s1]], out.clone().negate());
  const ek = keys.edge || keys.top;
  const along = R(1, 0, 0).sub(R(0, 0, 0)).normalize(), up = R(0, 1, 0).sub(R(0, 0, 0)).normalize();
  geo.quad(ek, [R(u0, s0, 0), R(u1, s0, 0), R(u1, s0, th), R(u0, s0, th)], [[u0, 0], [u1, 0], [u1, th], [u0, th]], up.clone().negate());
  geo.quad(ek, [R(u0, s0, 0), R(u0, s1, 0), R(u0, s1, th), R(u0, s0, th)], [[s0, 0], [s1, 0], [s1, th], [s0, th]], along.clone().negate());
  geo.quad(ek, [R(u1, s0, 0), R(u1, s1, 0), R(u1, s1, th), R(u1, s0, th)], [[s0, 0], [s1, 0], [s1, th], [s0, th]], along.clone());
}

// ------------------------------------------------------------------ fire
// Crossed cards of flame (textures.js 'flame', drawn with an additive, depth-write-off material) standing on a fire's
// bed at C: n cards turned evenly round, each about w wide and h high. rand: a seeded random function.
export function flameCards(geo, key, C, { n = 5, w = 2.6, h = 2.9, spread = 0.8, rand = Math.random } = {}) {
  for (let k = 0; k < n; k++) {
    const a = k * Math.PI / n + rand() * 0.3, ww = w * (0.9 + rand() * 0.25), hh = h * (0.85 + rand() * 0.3);
    const x = C.x + (rand() - 0.5) * spread * 0.5, z = C.z + (rand() - 0.5) * spread, y = C.y + 0.15;
    const dx = Math.sin(a) * ww / 2, dz = Math.cos(a) * ww / 2;
    geo.quad(key, [V(x - dx, y, z - dz), V(x + dx, y, z + dz), V(x + dx, y + hh, z + dz), V(x - dx, y + hh, z - dz)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(dz, 0, -dx));
  }
}
// The material for flameCards.
export const flameMaterial = (T) => new THREE.MeshBasicMaterial({ map: T.flame, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
// Smoke rising from a chimney or a fire: three crossed cards of the drawn plume (textures.js 'smoke'), its foot at C,
// h tall and w wide (pass 5, 2026-11-23). Lit by the sky, soft, never written to the depth buffer.
export function smokePlume(geo, key, C, { h = 14, w = 7, rand = Math.random } = {}) {
  for (let k = 0; k < 3; k++) {
    const a = k * Math.PI / 3 + rand() * 0.4, dx = Math.sin(a) * w / 2, dz = Math.cos(a) * w / 2;
    geo.quad(key, [V(C.x - dx, C.y, C.z - dz), V(C.x + dx, C.y, C.z + dz), V(C.x + dx, C.y + h, C.z + dz), V(C.x - dx, C.y + h, C.z - dz)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(dz, 0, -dx));
  }
}
export const smokeMaterial = (T) => new THREE.MeshLambertMaterial({ map: T.smoke, color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide });

// ------------------------------------------------------------------ furniture
// A plank bench after the HABS detail of the Cane Ridge benches: a 3 in. slab seat on splayed legs, with a back of a
// rail and a board on posts. Centre C (floor level), facing direction F (unit, horizontal), length L.
export function bench(geo, key, C, F, L, { seat = 1.83, depth = 1.27, back = true, legs = 2, backTop = 3.1 } = {}) {
  const Fh = F.clone().setY(0).normalize(), U = V(-Fh.z, 0, Fh.x);    // U along the bench
  const at = (u, y, f) => C.clone().addScaledVector(U, u).addScaledVector(Fh, f).setY(C.y + y);
  geo.obox(key, at(0, seat - 0.125, 0), U, Y, Fh, [L / 2, 0.125, depth / 2]);
  const legU = L / 2 - 1.73;
  const legSet = legs === 3 ? [-legU, 0, legU] : [-legU, legU];
  for (const u of legSet) for (const s of [-1, 1]) {
    geo.beam(key, at(u, 0, s * 1.0), at(u, seat - 0.25, s * 0.42), 0.29, 0.125, { up: U });
  }
  if (back) {
    const bf = -depth / 2 + 0.06;
    for (const u of [-L / 2 + 0.1, 0, L / 2 - 0.1]) geo.beam(key, at(u, seat - 0.1, bf), at(u, backTop, bf - 0.22), 0.19, 0.19, { up: Fh });
    geo.obox(key, at(0, backTop - 0.09, bf - 0.21), U, Y, Fh, [L / 2, 0.095, 0.095]);
    geo.obox(key, at(0, seat + 0.62, bf - 0.09), U, Y, Fh, [L / 2 - 0.08, 0.17, 0.04]);
  }
}

// ------------------------------------------------------------------ scenery
// A ring of generic spruces and broad-leaved trees (scenery only), kept outside rMin; keep(x, z) false skips a place.
// placeTrees decides where each tree stands and its size (the random draws are those the models have always used, so
// the trees stay where they were); treeMeshes builds them. The Campbell Study places its own and uses treeMeshes.
export function makeTrees({ seed = 99, detail = 1, ...o } = {}) {
  return treeMeshes(placeTrees({ seed, ...o }), { detail, seed });
}
// -> [{ kind: 'spruce', x, z, gy, h, w, scale, cones: [5 turns] } | { kind: 'broad', ..., blobs: [{ rr, an, d, yk, ry }] }]
// at: trees at given places as well, [[x, z, 'spruce' | 'broad', size], ...] (a survey's trees), size scaling the height
export function placeTrees({ n = 18, rMin = 70, rMax = 120, seed = 99, ground = 0, keep = () => true, scale = 1, at = [], clear = [], clearAt = false } = {}) {
  const rand = seeded(seed), out = [];
  const tree = (x, z, spruce, k) => {
    const gy = typeof ground === 'function' ? ground(x, z) : ground;
    if (spruce) {
      const h = (42 + rand() * 22) * k, w = (9 + rand() * 4) * k;
      out.push({ kind: 'spruce', x, z, gy, h, w, scale: k, cones: Array.from({ length: 5 }, () => rand() * 3) });
    } else {
      const h = (34 + rand() * 18) * k, w = (11 + rand() * 5) * k, blobs = [];
      for (let t = 0; t < 7; t++) {
        const rr = w * (0.45 + rand() * 0.35), an = rand() * Math.PI * 2, d = t ? w * 0.55 * rand() : 0;
        blobs.push({ rr, an, d, yk: 0.62 + rand() * 0.28, ry: rand() * 3 });
      }
      out.push({ kind: 'broad', x, z, gy, h, w, scale: k, blobs });
    }
  };
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (rand() - 0.5) * 0.3;
    const r = rMin + rand() * (rMax - rMin), x = Math.cos(a) * r, z = Math.sin(a) * r;
    const kind = rand();
    if (!keep(x, z)) continue;
    tree(x, z, kind < 0.4, scale);
  }
  // clear: the views' sight lines, [[camera, what it looks at], ...]; the trees in them are left out. Those of `at` stay
  // (they stand where a survey or a photograph has them) unless clearAt says their places are guesses too.
  const seen = (t) => !clear.some(([a, b]) => inSight(t, a, b)), kept = out.filter(seen);
  out.length = 0;
  for (const [x, z, kind, k = 1] of at) tree(x, z, kind === 'spruce', k * scale);
  return kept.concat(clearAt ? out.filter(seen) : out);
}
// whether a tree stands at a view's camera (a) or between it and what it looks at (b): its crown, or under it the trunk,
// in the middle of the picture (a sixth of the way out on each side)
function inSight(t, a, b) {
  const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
  const along = (t.x - a.x) * ux + (t.z - a.z) * uz, off = Math.abs((t.x - a.x) * uz - (t.z - a.z) * ux);
  const y = a.y + (b.y - a.y) * Math.min(1, Math.max(0, along / L)) - t.gy, f = y / t.h;
  if (f > 1.1) return false;
  const r = t.kind === 'spruce' ? (f < 0.1 ? 1.2 * t.scale : t.w * 1.1 * Math.max(0.1, 1 - f)) : f < 0.45 ? 1.6 * t.scale : t.w * 1.1;
  if (along < 0) return Math.hypot(along, off) < r + 2;
  return along < L * 0.92 && off < r + 2 + along * 0.13;
}
// A cluster of leaves on a transparent square: dense in the middle, ragged at the edge, light and dark greens (the
// broad-leaved trees' crowns are clad in cards of it). Made once.
let LEAF_TEX = null;
export function leafTexture() {
  if (LEAF_TEX) return LEAF_TEX;
  const W = 256, c = document.createElement('canvas');
  c.width = c.height = W;
  const ctx = c.getContext('2d'), r = seeded(777);
  ctx.strokeStyle = 'rgba(60,48,34,.8)'; ctx.lineCap = 'round';
  for (let k = 0; k < 7; k++) {                     // twigs under the leaves
    const a = r() * Math.PI * 2;
    ctx.lineWidth = 1.5 + r() * 1.5;
    ctx.beginPath(); ctx.moveTo(W / 2, W / 2); ctx.lineTo(W / 2 + Math.cos(a) * W * 0.42, W / 2 + Math.sin(a) * W * 0.42); ctx.stroke();
  }
  for (let i = 0; i < 340; i++) {
    const a = r() * Math.PI * 2, d = Math.pow(r(), 0.7) * W * 0.45;
    const x = W / 2 + Math.cos(a) * d, y = W / 2 + Math.sin(a) * d;
    const len = 11 + r() * 10, wid = len * (0.38 + r() * 0.16), rot = a + (r() - 0.5) * 1.6;
    const l = 30 + r() * 34 - (d / W) * 10;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = `hsl(${82 + r() * 34},${34 + r() * 26}%,${l}%)`;
    ctx.beginPath(); ctx.moveTo(-len / 2, 0); ctx.quadraticCurveTo(0, -wid, len / 2, 0); ctx.quadraticCurveTo(0, wid, -len / 2, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(20,34,10,.3)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-len / 2, 0); ctx.lineTo(len / 2, 0); ctx.stroke();
    ctx.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return (LEAF_TEX = t);
}
// Broad-leaved crowns are a dark core of lumpy lobes clad in cards of leaves, each tree its own green, darker
// underneath, lighter on top. Spruces are tiers of ragged, drooping boughs. detail: 1 = fewer cards and tiers (phones),
// 2 = more of them, and limbs (desktop). The shapes and colours come from their own random stream (seed), apart from
// the placing.
export function treeMeshes(trees, { detail = 1, seed = 99 } = {}) {        // detail 0: a light tree for thick woods far off
  const g = new THREE.Group();
  g.name = 'trees (scenery)';
  const shape = seeded(seed * 31 + 7);
  const parts = { trunk: [], spruce: [], leaf: [] };
  const cards = { p: [], n: [], c: [], u: [] };
  const fine = detail >= 2;
  const add = (geo, key, x, y, z, ry = 0) => {
    geo.rotateY(ry); geo.translate(x, y, z);
    parts[key].push(geo.index ? geo.toNonIndexed() : geo);
  };
  const paint = (geo, fn) => {                       // per-vertex colour from position (shared corners match)
    const p = geo.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const [r, gg, b] = fn(p.getX(i), p.getY(i), p.getZ(i)); c[3 * i] = r; c[3 * i + 1] = gg; c[3 * i + 2] = b; }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return geo;
  };
  const hsl = (h, s, l) => { const c = new THREE.Color().setHSL(h, s, l, THREE.SRGBColorSpace); return [c.r, c.g, c.b]; };
  // a lumpy blob: an icosphere pushed in and out by a smooth function of direction, with normals worked out from it
  const blob = (rr, ph) => {
    const geo = new THREE.IcosahedronGeometry(1, fine ? 2 : detail ? 1 : 0);
    const p = geo.attributes.position, nr = geo.attributes.normal;
    const f = (x, y, z) => 1 + 0.13 * Math.sin(3.1 * x + ph) * Math.sin(2.7 * y + 1.3 * ph) + 0.09 * Math.sin(5.3 * z + 2.1 * x + ph * 0.7)
      + (fine ? 0.05 * Math.sin(9.7 * x + 8.3 * y + ph) * Math.sin(7.9 * z + ph) : 0);
    const d = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    const at = (v, out) => out.copy(v).normalize().multiplyScalar(rr * f(v.x / v.length(), v.y / v.length(), v.z / v.length()));
    for (let i = 0; i < p.count; i++) {
      d.set(p.getX(i), p.getY(i), p.getZ(i)).normalize();
      t1.set(-d.z, 0, d.x); if (t1.lengthSq() < 1e-6) t1.set(1, 0, 0); t1.normalize(); t2.crossVectors(d, t1);
      const e = 0.04;
      at(d.clone().addScaledVector(t1, e), a).sub(at(d.clone().addScaledVector(t1, -e), new THREE.Vector3()));
      at(d.clone().addScaledVector(t2, e), b).sub(at(d.clone().addScaledVector(t2, -e), new THREE.Vector3()));
      const n3 = a.cross(b).normalize();
      if (n3.dot(d) < 0) n3.negate();
      const q = at(d, new THREE.Vector3());
      p.setXYZ(i, q.x, q.y, q.z); nr.setXYZ(i, n3.x, n3.y, n3.z);
    }
    return geo;
  };
  for (const { kind, x, z, gy, h, w, scale = 1, cones, blobs } of trees) {
    const hue = shape(), lit = shape();
    if (kind === 'spruce') {
      // a tall trunk and tiers of boughs, each tier a cone whose hem is ragged (the boughs' tips) and droops lower at
      // the tips than between them; more, shorter tiers on desktop screens
      const bark = hsl(0.07, 0.25, 0.2 + 0.05 * hue);
      add(paint(new THREE.CylinderGeometry(0.45 * scale, 1.1 * scale, h * 0.92, fine ? 10 : 7), () => bark), 'trunk', x, gy + h * 0.46, z);
      const tiers = fine ? 11 : 6;
      for (let t = 0; t < tiers; t++) {
        const f = t / tiers, cw = w * (1.05 - f * 0.9), ch = h * (fine ? 0.2 : 0.3), ph = t < 5 ? cones[t] * 2.1 : shape() * 6.28;
        const geo = new THREE.ConeGeometry(cw, ch, fine ? 20 : 11, 1);   // one height segment: three r169 leaves holes in cones with more
        const p = geo.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const px = p.getX(k), py = p.getY(k), pz = p.getZ(k), rim = px * px + pz * pz > 0.01;
          if (!rim) continue;
          const an = Math.atan2(pz, px), j = 0.74 + 0.34 * Math.abs(Math.sin(an * (fine ? 4.5 : 3.5) + ph)) + (shape() - 0.5) * 0.1;
          p.setXYZ(k, px * j, py - (j - 0.8) * ch * 0.45, pz * j);   // the tips reach out and droop
        }
        geo.computeVertexNormals();
        const base = cw;
        paint(geo, (px, py, pz) => {
          const out = Math.min(1, Math.hypot(px, pz) / base), up = py / ch + 0.5;
          return hsl(0.36 + 0.03 * hue, 0.3 + 0.08 * lit, 0.09 + 0.05 * lit + 0.09 * out * up + 0.03 * f);
        });
        add(geo, 'spruce', x, gy + h * 0.14 + f * h * 0.8 + ch / 2, z, cones[t % 5] + t);
      }
    } else {
      const bark = hsl(0.08, 0.15, 0.22 + 0.05 * hue);
      add(paint(new THREE.CylinderGeometry(0.9 * scale, 1.5 * scale, h * 0.6, fine ? 10 : 7), () => bark), 'trunk', x, gy + h * 0.3, z);
      for (let k = 0; k < (fine ? 5 : detail ? 3 : 0); k++) {          // limbs from the trunk up into the crown
        const an = shape() * Math.PI * 2, len = w * (0.5 + shape() * 0.3);
        const limb = new THREE.CylinderGeometry(0.25 * scale, 0.55 * scale, len, 6);
        limb.translate(0, len / 2, 0);
        limb.rotateZ(-0.75 - shape() * 0.3);
        add(paint(limb, () => bark), 'trunk', x, gy + h * (0.42 + 0.07 * k), z, an);
      }
      // the crown: a dark core of lobes, clad in cards of leaves (each lit as if it were the crown's surface, so the
      // crown is light on top and dark below, but its edge is ragged with leaves)
      const cy = gy + h * 0.76, top = h * 0.3, leafHue = 0.22 + 0.06 * hue, sat = 0.38 + 0.12 * lit;
      const tint = new THREE.Color().setHSL(0.25 + 0.05 * (hue - 0.5), 0.25 + 0.15 * lit, 0.62 + 0.08 * lit, THREE.SRGBColorSpace);
      for (const { rr, an, d, yk, ry } of blobs) {
        const bx = x + Math.cos(an) * d, by = gy + h * yk, bz = z + Math.sin(an) * d;
        const geo = blob(rr * 0.48, shape() * 6.28);
        paint(geo, (px, py, pz) => {                      // the core: dark, a little lighter on top
          const wy = by + py, up = Math.max(0, Math.min(1, (wy - (cy - top)) / (2 * top)));
          return hsl(leafHue, sat * 0.8, 0.15 + 0.03 * lit + 0.1 * up);
        });
        add(geo, 'leaf', bx, by, bz, ry);
        const n = fine ? 40 : detail ? 18 : 12;
        for (let k = 0; k < n; k++) {
          // a point on the lobe's surface (fewer underneath), the card facing out from the crown, turned at random
          const u = shape() * 2 - 1, phi = shape() * Math.PI * 2, s0 = Math.sqrt(1 - u * u);
          const dir = V(s0 * Math.cos(phi), u < -0.5 ? u * 0.7 : u, s0 * Math.sin(phi)).normalize();
          const c = V(bx, by, bz).addScaledVector(dir, rr * (0.4 + 0.45 * Math.sqrt(shape())));   // the crown keeps its old size (pass 5 audit)
          const sz = rr * (0.6 + 0.35 * shape());
          const nrm = c.clone().sub(V(x, cy - top * 0.2, z)).normalize();
          const face = dir.clone().add(V(shape() - 0.5, shape() - 0.5, shape() - 0.5).multiplyScalar(1.2)).normalize();
          let ax = new THREE.Vector3().crossVectors(face, Y);
          if (ax.lengthSq() < 1e-4) ax.set(1, 0, 0);
          ax.normalize().applyAxisAngle(face, shape() * Math.PI * 2);
          const ay = new THREE.Vector3().crossVectors(face, ax).normalize();
          const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => c.clone().addScaledVector(ax, a * sz / 2).addScaledVector(ay, b * sz / 2));
          const up = Math.max(0, Math.min(1, (c.y - (cy - top)) / (2 * top))), out = Math.min(1, Math.hypot(c.x - x, c.z - z) / w);
          const shade = 0.5 + 0.38 * up + 0.12 * out;
          const col = [tint.r * shade, tint.g * shade, tint.b * shade];
          for (const i of [0, 1, 2, 0, 2, 3]) {
            const q = corners[i], qn = q.clone().sub(V(x, cy - top * 0.2, z)).normalize().lerp(nrm, 0.5).normalize();
            cards.p.push(q.x, q.y, q.z); cards.n.push(qn.x, qn.y, qn.z); cards.c.push(...col);
            cards.u.push(i === 0 || i === 3 ? 0 : 1, i < 2 ? 0 : 1);
          }
        }
      }
    }
  }
  if (cards.p.length) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(cards.p, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(cards.n, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cards.c, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(cards.u, 2));
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: leafTexture(), vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 }));
    m.receiveShadow = true;
    m.name = 'trees: leaves';
    g.add(m);
  }
  const mats = { trunk: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
    spruce: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
    leaf: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }) };
  for (const [k, list] of Object.entries(parts)) {
    if (!list.length) continue;
    let cnt = 0;
    for (const geo of list) cnt += geo.attributes.position.count;
    const pos = new Float32Array(cnt * 3), nrm = new Float32Array(cnt * 3), col = new Float32Array(cnt * 3);
    let at = 0;
    for (const geo of list) {
      pos.set(geo.attributes.position.array, at * 3); nrm.set(geo.attributes.normal.array, at * 3);
      col.set(geo.attributes.color.array, at * 3);
      at += geo.attributes.position.count;
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    merged.setAttribute('color', new THREE.BufferAttribute(col, 3));
    merged.computeBoundingSphere();
    const m = new THREE.Mesh(merged, mats[k]);
    m.receiveShadow = true;
    m.name = 'trees: ' + k;
    g.add(m);
  }
  return g;
}

// Thick woods on a hillside: the same broad-leaved trees, four of them drawn over and over, so that a thousand cost about as much to
// build as four. spots: [x, z, size]; ground: the height of the land. Scenery only: no shadows, not in the downloads. (The first Bethany College, 2026-12-14)
export function woods(spots, { ground = 0, seed = 5, kinds = 4, sink = 9 } = {}) {
  const g = new THREE.Group(), rand = seeded(seed * 17 + 3), m = new THREE.Matrix4(), q = new THREE.Quaternion(), tint = new THREE.Color();
  g.name = 'trees (woods)'; g.userData.noGlb = true;
  for (let k = 0; k < kinds; k++) {
    const mine = spots.filter((_, i) => i % kinds === k), one = treeMeshes(placeTrees({ n: 0, seed: seed + k * 7, at: [[0, 0, 'broad', 1.15]] }), { detail: 0, seed: seed + k });
    const put = mine.map(([x, z, s]) => { const y = typeof ground === 'function' ? ground(x, z) : ground, h = s * (0.9 + rand() * 0.25); return { m: m.compose(V(x, y - sink * s, z), q.setFromAxisAngle(Y, rand() * 6.283), V(s, h, s)).clone(), l: 0.72 + rand() * 0.4, w: rand() * 0.14 }; });
    for (const o of one.children) {
      const im = new THREE.InstancedMesh(o.geometry, o.material, mine.length);
      put.forEach((p, i) => { im.setMatrixAt(i, p.m); im.setColorAt(i, tint.setRGB(p.l + p.w, p.l + p.w * 0.6, p.l)); });
      im.name = o.name; im.userData.noPrint = true; im.raycast = () => {}; im.computeBoundingSphere(); g.add(im);
    }
  }
  return g;
}

// The sky: its gradient from the horizon up, with soft fair-weather clouds (a little noise projected on a high, flat
// layer, thinning toward the horizon, pale with greyer bellies). clouds: 0 clear to 1 overcast (pass 5, 2026-11-23).
export function skyDome(R, { top = 0x8fb6dc, horizon = 0xdfe7e6, clouds = 0.45 } = {}) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, horizon: { value: new THREE.Color(horizon) }, cover: { value: 0.78 - 0.3 * (clouds ?? 0.45) }, cloudLight: { value: 1 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform float cover; uniform float cloudLight; varying vec3 vP;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return v; }
void main(){
  vec3 d = normalize(vP); float h = clamp(d.y * 2.2, 0.0, 1.0); vec3 c = mix(horizon, top, pow(h, 0.7));
  if (d.y > 0.0) {
    vec2 p = d.xz / (d.y + 0.1) * 1.6 + vec2(3.1, 7.7);
    float n = fbm(p), cl = smoothstep(cover - 0.12, cover + 0.1, n) * smoothstep(0.02, 0.3, d.y);
    vec3 lit = mix(mix(vec3(0.96, 0.96, 0.97), horizon, 0.3), vec3(0.8, 0.82, 0.86), smoothstep(cover + 0.05, cover + 0.25, n)) * cloudLight;
    c = mix(c, lit, cl * 0.82);
  }
  gl_FragColor = vec4(c, 1.0);
}`,
  }));
  sky.renderOrder = -1;
  sky.name = 'sky';
  return sky;
}

// A far edge of wooded hills round the field, so the ground does not end in a ruled line at the horizon (pass 5,
// 2026-11-23). One ring of upright quads at radius r, its top following a few slow hills (hills: 0 flat country,
// 1 rolling, 2 steep), clad in a strip of tree crowns drawn in code (dense below, ragged tops). Unlit: the fog makes it
// paler and bluer with distance, as distant woods are.
let WOODS_TEX = null;
function woodsTexture() {
  if (WOODS_TEX) return WOODS_TEX;
  const W = 1024, H = 256, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d'), r = seeded(4711);
  const crown = (x, y, rad, col) => { for (const dx of [-W, 0, W]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + dx, y, rad, 0, Math.PI * 2); ctx.fill(); } };
  ctx.fillStyle = '#26321f'; ctx.fillRect(0, H * 0.42, W, H);
  for (let i = 0; i < 520; i++) {                   // crowns: the tallest at the top edge, smaller and darker below
    const y = H * (0.2 + Math.pow(r(), 1.6) * 0.75), rad = 10 + r() * 26 * (1 - (y / H) * 0.4);
    crown(r() * W, y, rad, `hsl(${85 + r() * 50},${16 + r() * 16}%,${13 + r() * 13 - (y / H) * 6}%)`);
  }
  for (let i = 0; i < 26; i++) {                    // a few spires of conifers above the broad crowns
    const x = r() * W, h = H * (0.12 + r() * 0.12), w = 10 + r() * 8, y0 = H * 0.32;
    for (const dx of [-W, 0, W]) {
      ctx.fillStyle = `hsl(${140 + r() * 20},${18 + r() * 10}%,${11 + r() * 6}%)`;
      ctx.beginPath(); ctx.moveTo(x + dx - w, y0); ctx.lineTo(x + dx, y0 - h); ctx.lineTo(x + dx + w, y0); ctx.closePath(); ctx.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  t.anisotropy = 4;
  return (WOODS_TEX = t);
}
export function horizonWoods({ r = 560, ground = 0, hills = 1, seed = 1 } = {}) {
  const n = 240, rand = seeded(seed * 13 + 5), ph = [rand() * 6.28, rand() * 6.28, rand() * 6.28, rand() * 6.28];
  const height = (a) => Math.max(18, 30 + 16 * hills + hills * (18 * Math.sin(2 * a + ph[0]) + 11 * Math.sin(3 * a + ph[1]) + 7 * Math.sin(7 * a + ph[2])) + 4 * Math.sin(17 * a + ph[3]));
  const pos = [], uv = [], idx = [], rep = (2 * Math.PI * r) / 110;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, h = height(a);
    const gy = typeof ground === 'function' ? ground(x, z) : ground;
    pos.push(x, gy - 4, z, x, gy + h, z);
    uv.push((i / n) * rep, 0, (i / n) * rep, 1);
  }
  for (let i = 0; i < n; i++) { const a = 2 * i; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: woodsTexture(), alphaTest: 0.5, side: THREE.DoubleSide, fog: true }));
  m.name = 'far woods (scenery)';
  m.renderOrder = -0.5;
  return m;
}

// The light that comes from all round, outdoors: the viewer's own sky gradient over a dim, grassy ground, made into a
// prefiltered environment map (for the soft light on every surface and what a metal roof or a window reflects).
// Indoors the viewers keep three.js's RoomEnvironment, which suits lamplit rooms.
export function skyEnvironment(pmrem, { top = 0x8fb6dc, horizon = 0xdfe7e6, ground = 0x5c5d4c } = {}) {
  const s = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color(top) }, horizon: { value: new THREE.Color(horizon) }, ground: { value: new THREE.Color(ground) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 horizon; uniform vec3 ground; varying vec3 vP; void main(){ float y = normalize(vP).y; '
      + 'vec3 c = y >= 0.0 ? mix(horizon, top, pow(clamp(y * 2.2, 0.0, 1.0), 0.7)) : mix(horizon, ground, clamp(-y * 6.0, 0.0, 1.0)); '
      + 'gl_FragColor = vec4(c, 1.0); }',
  });
  const geo = new THREE.SphereGeometry(10, 48, 24);
  s.add(new THREE.Mesh(geo, mat));
  const tex = pmrem.fromScene(s, 0, 0.1, 100).texture;
  geo.dispose(); mat.dispose();
  return tex;
}

// Contact shadow: the darkening of the ground where walls, foundations, steps and posts meet it (the sky is hidden
// there), which the sun's shadow does not give on the sunny side. Made once, at load: the model is drawn from below
// and from above into two small height maps; a spot counts as building where something comes within `height` feet
// of the ground there and also rises at least half a foot above it (so paths and stepping stones laid flush do not).
// That footprint is blurred and laid on the ground round it (not under it), following the ground's slope.
//   ground: a height, or a function (x, z) -> height. Returns a mesh to add to the scene, or null. The viewer makes it
//   again when a switch changes what stands there (the log house for the frame one, 2026-12-14).
export function contactShadow(renderer, root, { ground = 0, height = 1.6, blur = 3, strength = 0.6, margin = 8, ftPerPx = 0.2 } = {}) {
  const gAt = typeof ground === 'function' ? ground : () => ground;
  const size = new THREE.Vector3(), v = new THREE.Vector3(), shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  // Two kinds of thing are told apart by where they lie, not by name (2026-12-14). The land: whatever lies on the ground
  // or below it nearly all over (the terrain itself, paths, a creek, a snowfield), and what casts no shadow of the sun
  // either. It is not drawn into the height maps: seen from
  // below it would join every tree's crown to the ground. And the scenery: not printed, so not the building. The maps
  // take in the building, and scenery only as far as they stay fine enough (Horse Hollow's woods and fields made a spot
  // a foot wide and the snow was striped with it).
  root.updateMatrixWorld(true);
  const isLand = (o) => {
    const p = o.geometry.attributes.position, n = p.count, by = Math.max(1, Math.floor(n / 300));
    let up = 0, all = 0;
    if (o.isInstancedMesh) return false;
    for (let i = 0; i < n; i += by) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); all++; if (v.y > gAt(v.x, v.z) + 0.6) up++; }
    return up < all * 0.1;
  };
  const box = new THREE.Box3(), land = [], scenery = [];
  root.traverse((o) => {
    if (!o.isMesh || !shown(o)) return;
    if (o.name === 'ground' || isLand(o)) { land.push(o); return; }
    if (!o.castShadow) land.push(o);
    let extra = false;
    for (let p = o; p && p !== root.parent; p = p.parent) if (p.userData.noPrint || /^(ground|trees)/.test(p.name)) extra = true;
    if (!extra) box.expandByObject(o); else if (!/trees/.test(o.name)) scenery.push(new THREE.Box3().setFromObject(o));
  });
  if (box.isEmpty()) for (const b of scenery.splice(0)) box.union(b);
  if (box.isEmpty()) return null;
  const across = (b) => { b.getSize(size); return Math.max(size.x, size.z); };
  for (const b of scenery.sort((a, b) => across(a) - across(b))) {
    const u = box.clone().union(b);
    if (across(u) <= Math.max(across(box), 1024 * 0.4 - 2 * margin)) box.copy(u);
  }
  const x0 = box.min.x - margin, x1 = box.max.x + margin, z0 = box.min.z - margin, z1 = box.max.z + margin;
  const W = Math.min(1024, Math.ceil((x1 - x0) / ftPerPx)), H = Math.min(1024, Math.ceil((z1 - z0) / ftPerPx));
  const yLo = box.min.y - 2, yHi = box.max.y + 2;
  // heights as 8 bits over [yLo, yHi]: plenty for a test against a foot and a half
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { lo: { value: yLo }, hi: { value: yHi } },
    vertexShader: 'varying float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float lo; uniform float hi; varying float vY; void main(){ gl_FragColor = vec4(clamp((vY - lo) / (hi - lo), 0.0, 1.0), 0.0, 0.0, 1.0); }',
  });
  const rt = new THREE.WebGLRenderTarget(W, H);
  const tmp = new THREE.Scene();
  tmp.overrideMaterial = mat;
  const parent = root.parent, hidden = [];
  for (const o of land) { o.visible = false; hidden.push(o); }
  tmp.add(root);
  const cam = new THREE.OrthographicCamera(x0, x1, -z0, -z1, 0.1, yHi - yLo + 20);
  const read = (fromBelow) => {
    // looking straight down (or up) the y axis. Either way x runs to the right; from above the image's up is -z (its
    // bottom row is z1), from below it is +z (its bottom row is z0).
    cam.position.set(0, fromBelow ? yLo - 5 : yHi + 5, 0);
    cam.up.set(0, 0, fromBelow ? 1 : -1);
    cam.lookAt(0, fromBelow ? yHi : yLo, 0);
    cam.left = x0; cam.right = x1;
    if (fromBelow) { cam.top = z1; cam.bottom = z0; } else { cam.top = -z0; cam.bottom = -z1; }
    cam.updateProjectionMatrix();
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(tmp, cam);
    const px = new Uint8Array(W * H * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
    return px;
  };
  const prevClear = renderer.getClearColor(new THREE.Color()), prevAlpha = renderer.getClearAlpha();
  let low, high;
  try { low = read(true); high = read(false); } finally {
    renderer.setRenderTarget(null);
    renderer.setClearColor(prevClear, prevAlpha);
    tmp.remove(root);
    if (parent) parent.add(root);
    hidden.forEach((o) => { o.visible = true; });
    rt.dispose(); mat.dispose();
  }
  // readback rows start at the image's bottom: row j is z = z1 - ... from above, z = z0 + ... from below
  const toY = (v) => yLo + (v / 255) * (yHi - yLo);
  const mask = new Float32Array(W * H);
  for (let j = 0; j < H; j++) {
    const z = z1 - (j + 0.5) * (z1 - z0) / H;
    for (let i = 0; i < W; i++) {
      const x = x0 + (i + 0.5) * (x1 - x0) / W, g = gAt(x, z);
      const a = (j * W + i) * 4, b = ((H - 1 - j) * W + i) * 4;
      const seenUp = high[a + 3] > 0, seenDown = low[b + 3] > 0;
      if (seenUp && seenDown && toY(low[b]) < g + height && toY(high[a]) > g + 0.5) mask[j * W + i] = 1;
    }
  }
  // three box blurs (close to a Gaussian), radius in pixels from `blur` feet
  const r = Math.max(1, Math.round(blur / ((x1 - x0) / W) / 2));
  let m = mask;
  const pass = (src, horiz) => {
    const out = new Float32Array(W * H), n = 2 * r + 1;
    if (horiz) for (let j = 0; j < H; j++) {
      let s = 0;
      for (let k = -r; k <= r; k++) s += src[j * W + Math.min(W - 1, Math.max(0, k))];
      for (let i = 0; i < W; i++) {
        out[j * W + i] = s / n;
        s += src[j * W + Math.min(W - 1, i + r + 1)] - src[j * W + Math.max(0, i - r)];
      }
    } else for (let i = 0; i < W; i++) {
      let s = 0;
      for (let k = -r; k <= r; k++) s += src[Math.min(H - 1, Math.max(0, k)) * W + i];
      for (let j = 0; j < H; j++) {
        out[j * W + i] = s / n;
        s += src[Math.min(H - 1, j + r + 1) * W + i] - src[Math.max(0, j - r) * W + i];
      }
    }
    return out;
  };
  for (let k = 0; k < 3; k++) m = pass(pass(m, true), false);
  const data = new Uint8Array(W * H * 4);
  for (let p = 0; p < W * H; p++) {
    const a = mask[p] ? 0 : Math.min(1, m[p] * 2) * strength;     // outside the footprint only
    data[4 * p] = data[4 * p + 1] = data[4 * p + 2] = Math.round(a * 255); data[4 * p + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.flipY = false;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  // a grid over the area, lifted just off the ground (and bent to it when it slopes); uv v runs from z1 to z0 to match
  const bent = typeof ground === 'function', seg = (d) => (bent ? Math.min(160, Math.max(48, Math.ceil(d / 2))) : 1);
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, seg(x1 - x0), seg(z1 - z0)).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k), z = pos.getZ(k);
    pos.setY(k, gAt(x, z) + 0.03);
    uv.setXY(k, (x - x0) / (x1 - x0), (z1 - z) / (z1 - z0));
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, alphaMap: tex, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  mesh.name = 'contact shadow';
  mesh.renderOrder = 1;
  mesh.userData.noPrint = true;
  let foot = 0;
  for (let p = 0; p < W * H; p++) foot += mask[p];
  mesh.userData.ftPerPx = Math.max((x1 - x0) / W, (z1 - z0) / H);
  mesh.userData.stats = `${W}x${H} px, ${mesh.userData.ftPerPx.toFixed(2)} ft each, footprint ${Math.round(foot * ((x1 - x0) / W) * ((z1 - z0) / H))} sq ft`;
  return mesh;
}

// Standard material shorthand.
export const std = (o) => new THREE.MeshStandardMaterial(o);
// Copy a texture with its own offset (so two materials can show the same pattern shifted).
export function shifted(tex, du, dv) { const t = tex.clone(); t.offset.set(du, dv); t.needsUpdate = true; return t; }

// Lay a path, a lane or a trodden track on the land as it is drawn. A model's ground is a net of flat triangles, up to a
// dozen feet wide, under the smooth surface its heights come from, so a strip set a little above those heights went
// under the net on one side of a hump and showed in shreds (God's Acre's lane, 2026-12-14). The strip is cut finer and
// each corner set `lift` above the net itself. land: the ground's mesh or meshes, untransformed, as the strip.
export function drape(mesh, land, { lift = 0.1, step = 2.5 } = {}) {
  const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry, names = Object.keys(geo.attributes), lands = [land].flat();
  // the land's triangles near the strip, sorted into squares of the plan (a ray through the whole ground for each corner took seconds)
  const known = new Map(), cells = new Map(), C = 8, box = new THREE.Box3().setFromBufferAttribute(geo.attributes.position), cell = (v) => Math.floor(v / C);
  for (const l of lands) {
    const q = l.geometry.attributes.position.array, ix = l.geometry.index && l.geometry.index.array, n = ix ? ix.length : q.length / 3;
    for (let i = 0; i < n; i += 3) {
      const [a, b, c] = ix ? [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3] : [i * 3, i * 3 + 3, i * 3 + 6];
      const x0 = Math.max(box.min.x, Math.min(q[a], q[b], q[c])), x1 = Math.min(box.max.x, Math.max(q[a], q[b], q[c])), z0 = Math.max(box.min.z, Math.min(q[a + 2], q[b + 2], q[c + 2])), z1 = Math.min(box.max.z, Math.max(q[a + 2], q[b + 2], q[c + 2]));
      if (x0 > x1 || z0 > z1) continue;
      for (let u = cell(x0); u <= cell(x1); u++) for (let v = cell(z0); v <= cell(z1); v++) { const k = u + ',' + v; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(q, a, b, c); }
    }
  }
  const top = (x, z, y) => {
    const k = x.toFixed(2) + ',' + z.toFixed(2);
    if (!known.has(k)) {
      const t = cells.get(cell(x) + ',' + cell(z)) || [];
      let best = -Infinity;
      for (let i = 0; i < t.length; i += 4) {
        const q = t[i], a = t[i + 1], b = t[i + 2], c = t[i + 3], ux = q[b] - q[a], uz = q[b + 2] - q[a + 2], vx = q[c] - q[a], vz = q[c + 2] - q[a + 2], d = ux * vz - uz * vx;
        if (Math.abs(d) < 1e-9) continue;
        const r = ((x - q[a]) * vz - (z - q[a + 2]) * vx) / d, w = (ux * (z - q[a + 2]) - uz * (x - q[a])) / d;
        if (r < -1e-5 || w < -1e-5 || r + w > 1 + 1e-5) continue;
        const h = q[a + 1] + r * (q[b + 1] - q[a + 1]) + w * (q[c + 1] - q[a + 1]);
        if (h > best && h < y + 60) best = h;
      }
      known.set(k, best > -Infinity ? best + lift : y);
    }
    return known.get(k);
  };
  const size = names.map((n) => geo.attributes[n].itemSize), read = (i) => names.map((n, a) => Array.from({ length: size[a] }, (_, c) => geo.attributes[n].array[i * size[a] + c]));
  const pi = names.indexOf('position'), mid = (a, b) => a.map((v, k) => v.map((x, c) => (x + b[k][c]) / 2)), out = names.map(() => []), groups = [];
  const far = (a, b) => Math.hypot(a[pi][0] - b[pi][0], a[pi][2] - b[pi][2]);
  const put = (A, B, C) => {
    const ab = far(A, B), bc = far(B, C), ca = far(C, A), m = Math.max(ab, bc, ca);
    if (m > step) {                                  // the longest side halved: neighbours cut a shared side alike
      if (m === ab) { const M = mid(A, B); put(A, M, C); put(M, B, C); } else if (m === bc) { const M = mid(B, C); put(A, B, M); put(A, M, C); } else { const M = mid(C, A); put(A, B, M); put(M, B, C); }
      return;
    }
    for (const v of [A, B, C]) v.forEach((x, k) => (k === pi ? out[k].push(x[0], top(x[0], x[2], x[1]), x[2]) : out[k].push(...x)));
  };
  const n = geo.attributes.position.count;
  for (const g of geo.groups.length ? geo.groups : [{ start: 0, count: n, materialIndex: 0 }]) {
    const start = out[pi].length / 3;
    for (let i = g.start; i < g.start + Math.min(g.count, n - g.start); i += 3) put(read(i), read(i + 1), read(i + 2));
    groups.push([start, out[pi].length / 3 - start, g.materialIndex]);
  }
  const done = new THREE.BufferGeometry();
  names.forEach((nm, k) => done.setAttribute(nm, new THREE.Float32BufferAttribute(out[k], size[k])));
  if (geo.groups.length) for (const g of groups) done.addGroup(...g);
  mesh.geometry.dispose();
  mesh.geometry = done;
  return mesh;
}

// Build meshes from a map of Geos: { name: Geo } -> { name: Mesh }, added to root. Glass parts get no shadows.
export function meshes(geos, M, root) {
  const parts = {};
  for (const [name, geo] of Object.entries(geos)) {
    if (geo.empty || name.endsWith(PRINT)) continue;
    const mesh = geo.mesh(M, name);
    const isGlass = name.toLowerCase().includes('glass');
    mesh.castShadow = !isGlass && name !== 'ground';
    mesh.receiveShadow = !isGlass;
    if (isGlass) mesh.renderOrder = 2;
    parts[name] = mesh;
    root.add(mesh);
  }
  for (const [name, geo] of Object.entries(geos)) if (name.endsWith(PRINT)) printOnly(geo, M, root, name, parts[name.slice(0, -PRINT.length)]);
  return parts;
}
const PRINT = ' (print)';                            // a part named 'siding (print)' goes into the print with 'siding': see printOnly

// A solid that goes into the 3D print and is never drawn (export.js): made where the page's own surfaces leave nothing a
// printer can hold, such as the inside of a framed wall whose boards are an inch thick. It prints when the mesh `like` is shown.
// The material is any one of the model's; no one sees it.
export function printOnly(geo, M, root, name, like) {
  if (!geo || geo.empty) return null;
  const m = geo.mesh(M, name);
  m.visible = false;
  m.userData.printWith = like;
  root.add(m);
  return m;
}

// ------------------------------------------------------------------ viewer page: full screen
// Full screen for the whole viewer (.cs-app: the model with its controls under it). Where the browser cannot put an
// element full screen (iPhone Safari), the viewer is pinned over the page instead (.cs-full-fake, with the page's own
// scrolling locked). Either way the app gets .cs-full, which study.css lays out for the screen, and the model gets an
// "Exit full screen" button in its corner. Esc leaves the pinned view (the browser handles Esc in real full screen)
// unless a key handler has already used it (preventDefault: closing a caption, stepping outside). Returns { on() }.
export function fullScreen(app, stage, { button, onChange = () => {} } = {}) {
  let fake = false;
  const exit = document.createElement('button');
  exit.type = 'button';
  exit.className = 'cs-exit-full';
  exit.textContent = 'Exit full screen';
  // on a touch screen, a second way in, in the model's own corner (study.css shows it there only), since full screen
  // is where one finger turns the model (shareTouch below; 2026-12-17)
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'cs-open-full';
  open.textContent = 'Full screen';
  stage.append(exit, open);
  const on = () => fake || document.fullscreenElement === app;
  function sync() {
    app.classList.toggle('cs-full', on());
    app.classList.toggle('cs-full-fake', fake);
    document.documentElement.classList.toggle('cs-full-lock', fake);
    button?.setAttribute('aria-pressed', String(on()));
    onChange(on());
  }
  const setFake = (v) => { fake = v; sync(); };
  function toggle() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (fake) setFake(false);
    else if (app.requestFullscreen && document.fullscreenEnabled !== false) app.requestFullscreen().catch(() => setFake(true));
    else setFake(true);
  }
  button?.addEventListener('click', toggle);
  exit.addEventListener('click', toggle);
  open.addEventListener('click', toggle);
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && fake && !e.defaultPrevented) setFake(false); });
  return { on };
}

// ------------------------------------------------------------------ viewer page: touch, shared with the page
// Outside the building and not in full screen, the model shares a touch screen with the page it sits in (owner,
// 2026-12-17: a pinch zoomed the model and scrolled the page at once). As on a map in a page: one finger always
// scrolls the page, two fingers belong to the model (pinch to zoom, drag to turn and tilt), a tap still opens a door,
// and a one-finger drag over the model says "Use two fingers to turn the model" for a moment. In full screen, or
// inside, every finger moves the camera (one turns, two zoom and move). shared(): whether the page has the model now.
// Returns { sync(): call on every change of mode or full screen, shared }.
export function shareTouch(canvas, controls, stage, shared) {
  const note = document.createElement('div');
  note.className = 'cs-touch-note';
  note.setAttribute('aria-hidden', 'true');           // the hint line under the model says the same in words
  note.textContent = 'Use two fingers to turn the model';
  stage.append(note);
  let start = null, timer = 0;
  function show(v) {
    clearTimeout(timer);
    note.classList.toggle('cs-on', v);
    if (v) timer = setTimeout(() => note.classList.remove('cs-on'), 1600);
  }
  function sync() {
    const on = shared();
    canvas.style.touchAction = on ? 'pan-x pan-y' : 'none';   // one finger scrolls; the page itself never zooms here
    controls.touches.ONE = on ? null : THREE.TOUCH.ROTATE;
    controls.touches.TWO = on ? THREE.TOUCH.DOLLY_ROTATE : THREE.TOUCH.DOLLY_PAN;
    if (!on) show(false);
  }
  // Pointer events cannot stop a scroll: the second finger's touch events do (not passive, so preventDefault holds)
  const claim = (e) => {
    if (!shared()) return;
    if (e.touches.length > 1) { if (e.cancelable) e.preventDefault(); start = null; show(false); return; }
    const t = e.touches[0];
    if (e.type === 'touchstart') start = { x: t.clientX, y: t.clientY };
    else if (start && Math.hypot(t.clientX - start.x, t.clientY - start.y) > 12) { start = null; show(true); }
  };
  canvas.addEventListener('touchstart', claim, { passive: false });
  canvas.addEventListener('touchmove', claim, { passive: false });
  canvas.addEventListener('touchend', (e) => { if (!e.touches.length) start = null; });
  canvas.addEventListener('gesturestart', (e) => { if (shared()) e.preventDefault(); });   // Safari's own page zoom
  return { sync, shared };
}
