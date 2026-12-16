// Parts shared by the models of houses, churches and college buildings (Mars' Hill, Bethel, Hiram and others; 2026-12-12): walls with
// openings, sash windows with their linings and casings, single door leaves, flights of stairs, ground with a hole for the
// basement, and the rules for walking from room to room. Units are feet, y up.
// Every size comes from the model that uses it; nothing here is measured.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, frameP, sashWindow, bench } from './kit.js';

// The frame P(u, v, w) of a straight wall from (x0, z0) to (x1, z1), seen from outside with u running to the right:
// w goes in from the outer face.
export function wallFrame(x0, z0, x1, z1) {
  const T = V(x1 - x0, 0, z1 - z0), L = T.length(); T.normalize();
  const N = T.clone().cross(Y);                      // outward, when the wall is followed with the building on the left
  return { P: frameP(V(x0, 0, z0), T, Y, N.clone().negate()), T, N, L, at: (x, z) => (x - x0) * T.x + (z - z0) * T.z };
}

// A framed wall: boards outside, plaster inside, nothing between (the linings of windows and doors close the gap).
export function framedWall(G, P, { L, v0, v1, p0 = v0, p1 = v1, t = 0.5, holes = [], ends = [0.5, 0.5], siding = 'siding', sheath = 'sheath', plaster = 'plaster', skin = 0.07 }) {
  slab(G('walls'), { front: siding, back: sheath, side: siding, hole: 'trim' }, P, rect(0, L, v0, v1), { holes, w0: 0, w1: skin });
  slab(G('walls (print)'), { front: siding }, P, rect(0, L, v0, v1), { holes, w0: skin, w1: t - 0.06 });     // in the print the wall is solid (T-45): its two faces alone are a fifth of a millimetre thick
  const clip = holes.map((h) => h.map(([u, v]) => [u, Math.max(p0, Math.min(p1, v))]));
  slab(G('inner'), { front: plaster, back: plaster, side: plaster }, P, rect(ends[0], L - ends[1], p0, p1), { holes: clip.map((h) => (h[0][1] <= p0 + 0.001 ? h.map(([u, v], i) => [u, i < 2 ? p0 + 0.001 : v]) : h)), w0: t - 0.06, w1: t, front: false });
}

// A window in a wall of depth t: linings, outside casing with a cap and a sill, inside casing and stool, two sashes.
// win: { half, v0, v1, cols, rows (of each sash; rows2: of the lower one, where it differs, with meet: the rail's place), pair: the width of the post between two windows in one opening,
// head: a function (u0, u1, v) giving the curve of the upper light's head from left to right above v (the rest of the
// opening is filled with wood), rise: how much of the opening that takes, cap, casing, depth: how far in the sash stands, glass: its material }
export function window2(G, P, u, t, win, key = 'trim') {
  const g = G('trim'), gl = G('glass'), { half, v0, v1, cols = 2, rows = 2, rows2 = rows, casing = 0.42, cap = 0.18, pair = 0, depth = 0.18, inside = true, sill = 0.16, proud = 0.07 } = win;
  const u0 = u - half, u1 = u + half;
  const b = (a0, a1, c0, c1, w0, w1, k = key) => slab(g, { front: k }, P, rect(a0, a1, c0, c1), { w0, w1 });
  b(u0, u0 + 0.07, v0, v1, 0, t + 0.02); b(u1 - 0.07, u1, v0, v1, 0, t + 0.02); b(u0, u1, v1 - 0.07, v1, 0, t + 0.02); b(u0, u1, v0, v0 + 0.07, 0, t + 0.02);
  if (casing) {
    b(u0 - casing, u0, v0, v1 + casing, -proud, 0); b(u1, u1 + casing, v0, v1 + casing, -proud, 0); b(u0, u1, v1, v1 + casing, -proud, 0);
    if (cap) b(u0 - casing - 0.14, u1 + casing + 0.14, v1 + casing, v1 + casing + cap, -0.22, 0);
  }
  if (sill) b(u0 - casing - 0.08, u1 + casing + 0.08, v0 - sill, v0, -0.2, 0);
  if (inside) {
    b(u0 - 0.36, u0, v0 - 0.4, v1 + 0.36, t, t + 0.06); b(u1, u1 + 0.36, v0 - 0.4, v1 + 0.36, t, t + 0.06);
    b(u0, u1, v1, v1 + 0.36, t, t + 0.06); b(u0, u1, v0 - 0.4, v0, t, t + 0.06); b(u0 - 0.42, u1 + 0.42, v0 - 0.02, v0 + 0.07, t - 0.1, t + 0.25);
  }
  const spans = pair ? [[u0 + 0.07, u - pair / 2], [u + pair / 2, u1 - 0.07]] : [[u0 + 0.07, u1 - 0.07]];
  if (pair) b(u - pair / 2, u + pair / 2, v0, v1, -proud * 0.6, t * 0.8);
  const m = v0 + (v1 - v0) * (win.meet ?? 0.5), o = { cols, rows, frame: 0.16, bar: 0.07, depth: 0.1, key, glass: win.glass ?? 'glass' };
  for (const [a, c] of spans) {
    sashWindow(g, gl, P, a, c, m - 0.06, v1 - 0.07, depth, o);
    sashWindow(g, gl, P, a, c, v0 + 0.07, m + 0.06, depth + 0.12, { ...o, rows: rows2 });
    if (win.head) {
      const base = v1 - 0.07 - win.rise, arc = win.head(a + 0.14, c - 0.14, base);
      slab(g, { front: key }, P, [[a, base], ...arc, [c, base], [c, v1 - 0.07], [a, v1 - 0.07]], { w0: depth - 0.09, w1: depth + 0.07 });
    }
  }
}

// The frame of an outside doorway in a wall of depth t: jambs, flat casings inside and out, a small cap, a sill.
export function doorFrame(G, P, u, t, { half, v0 = 0, v1, casing = 0.45, cap = 0.16, sill = 'stone', drop = 0.12, key = 'trim' }) {
  const tg = G('trim'), b = (a0, a1, c0, c1, w0, w1, k = key) => slab(tg, { front: k }, P, rect(a0, a1, c0, c1), { w0, w1 });
  for (const s of [-1, 1]) {
    const a = u + s * half, q = (x, y) => [Math.min(x, y), Math.max(x, y)];
    b(...q(a, a - s * 0.1), v0, v1, -0.05, t + 0.03); b(...q(a, a + s * casing), v0, v1 + casing, -0.08, 0); b(...q(a, a + s * 0.4), v0, v1 + 0.4, t, t + 0.07);
  }
  b(u - half, u + half, v1 - 0.1, v1, -0.05, t + 0.03); b(u - half, u + half, v1, v1 + casing, -0.08, 0); b(u - half, u + half, v1, v1 + 0.4, t, t + 0.07);
  if (cap) b(u - half - casing - 0.14, u + half + casing + 0.14, v1 + casing, v1 + casing + cap, -0.24, 0);
  b(u - half, u + half, v0 - drop, v0 + 0.03, -0.2, t, sill);
}

// The casings of a doorway through an inside wall: P with w = 0 in the middle of a wall 2 * hw thick.
export function innerCase(g, P, u, half, v0, v1, hw = 0.22, w = 0.42, key = 'trim') {
  for (const f of [-1, 1]) {
    const b = (a0, a1, c0, c1) => slab(g, { front: key }, P, rect(a0, a1, c0, c1), f < 0 ? { w0: -hw - 0.07, w1: -hw } : { w0: hw, w1: hw + 0.07 });
    b(u - half - w, u - half, v0, v1 + w); b(u + half, u + half + w, v0, v1 + w); b(u - half, u + half, v1, v1 + w);
  }
}

// A plain round iron stove on legs, its pipe going straight up to `top`.
export function stove(g, x, y, z, top, { r = 0.8, key = 'iron', pipe = 0.25 } = {}) {
  const at = (h) => new THREE.Matrix4().makeTranslation(x, y + h, z), cyl = (a, b, h, c, n = 18) => g.addBuffer(key, new THREE.CylinderGeometry(a, b, h, n), at(c));
  cyl(r * 0.95, r * 1.08, 0.3, 0.7); cyl(r * 0.78, r * 0.95, 1.1, 1.4); cyl(r * 0.92, r * 0.78, 0.2, 2.05); cyl(r * 0.62, r * 0.78, 1.0, 2.6); cyl(r * 0.8, r * 0.7, 0.2, 3.2); cyl(pipe * 1.1, r * 0.62, 0.3, 3.45);
  for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.785; g.beam(key, V(x + Math.cos(a) * r * 0.7, y + 0.62, z + Math.sin(a) * r * 0.7), V(x + Math.cos(a) * r * 1.15, y, z + Math.sin(a) * r * 1.15), 0.12, 0.12); }
  cyl(pipe, pipe, top - y - 3.5, (top - y + 3.5) / 2, 12); cyl(pipe * 1.5, pipe * 1.5, 0.08, top - y - 0.05, 12);
}

// A plain school desk for two or more with its bench, the scholar facing F (a unit vector in plan). C: the desk's middle on the floor.
export function schoolDesk(g, C, F, L, { key = 'bench', H = 2.5, seat = 1.4, D = 1.25 } = {}) {
  const U = V(-F.z, 0, F.x), at = (u, y, f) => C.clone().addScaledVector(U, u).addScaledVector(F, f).add(V(0, y, 0));
  g.beam(key, at(0, H, D / 2), at(0, H - 0.16, -D / 2), L, 0.09, { up: Y });                                  // the top, sloping to the scholar
  for (const s of [-1, 1]) { g.obox(key, at(s * (L / 2 - 0.14), (H - 0.1) / 2, 0.05), U, Y, F, [0.05, (H - 0.1) / 2, D * 0.36]); }
  g.obox(key, at(0, H - 0.5, 0.1), U, Y, F, [L / 2 - 0.15, 0.04, D * 0.36]);
  bench(g, key, at(0, 0, -D / 2 - 0.75), F, L, { seat, depth: 0.95, back: true, backTop: seat + 1.15, legs: 2 });
}

// One door leaf hung on a jamb. u: the hinge edge; s: +1 if the leaf runs to larger u, -1 the other way. draw(g, W, H) in
// local coordinates (x from the hinge, y up, z across its thickness). Returns a viewer door, opening into the building.
export function singleLeaf(root, M, wall, u, v, { W, H, s = 1, w = 0.3, id, draw, route, hit, angle = 1.6, parent = null }) {
  const Dh = wall.T.clone().multiplyScalar(s), Z = Dh.clone().cross(Y).normalize();
  const wrap = new THREE.Group(), pivot = new THREE.Group();
  wrap.position.copy(wall.P(u, v, w));
  wrap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Dh, Y, Z));
  wrap.add(pivot); (parent || root).add(wrap);
  const g = new Geo(); draw(g, W, H);
  const m = g.mesh(M, `${id} leaf`); m.castShadow = m.receiveShadow = true; pivot.add(m);
  return { id, pivot, sign: Z.dot(wall.N) < 0 ? -1 : 1, open: angle, route, hit, wrap };
}

// A panelled leaf: rails and stiles round panels given as [x0, x1, y0, y1] in parts of the leaf; glazed ones take glass.
export function panelLeaf(g, W, H, { panels = [], lights = [], key = 'door', z = 0.07, panelKey = key, glass = 'glass', cols = 1, rows = 1 }) {
  const P = frameP(V(0, 0, 0), V(1, 0, 0), Y, V(0, 0, 1)), r = ([a, b, c, d]) => rect(a * W, b * W, c * H, d * H);
  slab(g, { front: key }, P, rect(0, W, 0, H), { holes: [...panels, ...lights].map(r), w0: -z, w1: z });
  for (const p of panels) {
    const [a, b, c, d] = [p[0] * W, p[1] * W, p[2] * H, p[3] * H];
    g.box(panelKey, [a, c, -z * 0.4], [b, d, z * 0.4]);
    if (b - a > 0.5 && d - c > 0.5) g.box(panelKey, [a + 0.16, c + 0.16, -z * 0.75], [b - 0.16, d - 0.16, z * 0.75]);
  }
  for (const p of lights) {
    const [a, b, c, d] = [p[0] * W, p[1] * W, p[2] * H, p[3] * H];
    g.quad(glass, [P(a, c, 0), P(b, c, 0), P(b, d, 0), P(a, d, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, 0, 1));
    for (let i = 1; i < cols; i++) { const x = a + (b - a) * i / cols; g.box(key, [x - 0.035, c, -0.05], [x + 0.035, d, 0.05]); }
    for (let i = 1; i < rows; i++) { const y = c + (d - c) * i / rows; g.box(key, [a, y - 0.035, -0.05], [b, y + 0.035, 0.05]); }
  }
  for (const s of [-1, 1]) g.addBuffer('knob', new THREE.SphereGeometry(0.09, 10, 8), new THREE.Matrix4().makeTranslation(W - 0.22, H * 0.43, s * (z + 0.08)));
}

// A straight flight along +x or -x (dir), between z0 and z1, from (xf, y0) up to y1. Returns where one stands on it.
export function flight(g, { xf, dir = 1, z0, z1, y0, y1, n, run, tread = 'floor', riser = 'trim', string = 'trim', under = 'plaster' }) {
  const h = (y1 - y0) / n, zm0 = Math.min(z0, z1), zm1 = Math.max(z0, z1), xs = (k) => xf + dir * k * run;
  const bx = (k, a, b, y, yy, za, zb) => g.box(k, [Math.min(a, b), y, za], [Math.max(a, b), yy, zb]);
  for (let i = 0; i < n; i++) {
    bx(riser, xs(i), xs(i) + dir * 0.06, y0 + i * h, y0 + (i + 1) * h - 0.1, zm0, zm1);
    if (i < n - 1) bx(tread, xs(i) - dir * 0.08, xs(i + 1) + dir * 0.06, y0 + (i + 1) * h - 0.1, y0 + (i + 1) * h, zm0, zm1);
  }
  const xe = xs(n - 1), k = h / run, off = 0.85;
  for (const z of [zm0 - 0.06, zm1 - 0.02]) {                                              // strings
    const P = frameP(V(0, 0, z), V(1, 0, 0), Y, V(0, 0, 1));
    const poly = [[xs(0), y0], [xs(0) + dir * Math.min(off / k, (n - 1) * run), y0], [xe + dir * 0.05, y1 - h - off + 0.3], [xe + dir * 0.05, y1 - 0.05], [xs(0), y0 + h + 0.12]];
    slab(g, { front: string }, P, dir > 0 ? poly : poly.slice().reverse(), { w0: 0, w1: 0.08 });
  }
  const A = V(xs(0) + dir * (off / k), y0, 0), B = V(xe, y1 - h - off + 0.25, 0);          // the sloping underside
  if ((B.x - A.x) * dir > 0.2) g.quad(under, [V(A.x, A.y, zm0), V(B.x, B.y, zm0), V(B.x, B.y, zm1), V(A.x, A.y, zm1)], [[0, 0], [8, 0], [8, zm1 - zm0], [0, zm1 - zm0]], V(dir * k, -1, 0).normalize());
  return (x, z) => {
    const q = (x - xs(0)) * dir;
    if (z < zm0 + 0.2 || z > zm1 - 0.2 || q < -0.1 || q > (n - 1) * run + 0.2) return null;
    return y0 + h * Math.min(n - 1, Math.max(0, Math.floor(q / run) + 1));
  };
}

// A handrail on plain balusters along a line of points (each at floor or tread level).
export function balustrade(g, pts, { h = 2.7, step = 0.5, key = 'trim', rail = 'rail', post = 0.3, w = 0.09, posts = true } = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(L / step));
    for (let j = 1; j < n; j++) { const p = a.clone().lerp(b, j / n); g.box(key, [p.x - w / 2, p.y, p.z - w / 2], [p.x + w / 2, p.y + h, p.z + w / 2]); }
    g.beam(rail, a.clone().add(V(0, h, 0)), b.clone().add(V(0, h, 0)), 0.22, 0.17);
  }
  if (posts) for (const p of [pts[0], pts[pts.length - 1]]) g.box(rail, [p.x - post / 2, p.y - 0.2, p.z - post / 2], [p.x + post / 2, p.y + h + 0.25, p.z + post / 2]);
}

// Ground following gAt(x, z) with rectangular holes [x0, x1, z0, z1] left in it (a basement, the pit of its steps).
export function landWithHoles(M, gAt, holes, { near = 130, cell = 3, far = 1800, key = 'grass' } = {}) {
  const line = (i0, i1) => {
    const a = [];
    for (let x = -near; x <= near; x += cell) a.push(x);
    for (let k = 1; k <= 14; k++) { const d = near + (k / 14) ** 2 * (far - near); a.push(d, -d); }
    const keep = holes.flatMap((h) => [h[i0], h[i1]]);
    return [...a.filter((x) => keep.every((q) => Math.abs(x - q) > 0.5)), ...new Set(keep)].sort((p, q) => p - q);
  };
  const xs = line(0, 1), zs = line(2, 3), pos = [], uv = [], idx = [];
  for (const z of zs) for (const x of xs) { pos.push(x, gAt(x, z), z); uv.push(x, z); }
  const W = xs.length;
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < W - 1; i++) {
    const x = (xs[i] + xs[i + 1]) / 2, z = (zs[j] + zs[j + 1]) / 2;
    if (holes.some((h) => x > h[0] && x < h[1] && z > h[2] && z < h[3])) continue;
    const a = j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, M[key]); m.receiveShadow = true; m.name = 'ground';
  return m;
}

// Walking: rooms { id, r: [x0, x1, z0, z1], y, open: true if reached only through an open outer door }, doorways
// [roomA, roomB, x, z, 'x' if one walks through along x, else 'z'], stairs { a, b, at(x, z), path: [[x, y, z]...] from a to
// b, r: [x0, x1, z0, z1] where the flight is }, blocks [x0, x1, z0, z1, y] (hearths, desks). m: how near a wall one may stand.
// raised(): the low platforms that can be stood on, [[x0, x1, z0, z1, height above the room's floor, room id], ...]
export function walker({ eye, rooms, links, stairs = [], blocks = [], m = 0.55, level = 4, raised = () => [] }) {
  const inR = (x, z, r, d = 0) => x > r[0] + d && x < r[1] - d && z > r[2] + d && z < r[3] - d;
  const byId = Object.fromEntries(rooms.map((r) => [r.id, r]));
  const ok = { room: () => true, link: () => true };                                                         // a model may shut rooms off (its switches)
  const canStand = (x, z, y, doorOpen) => {
    for (const s of stairs) { const sy = s.at(x, z); if (sy !== null && Math.abs(sy - y) < 2.2 && ok.room(s.a) && ok.room(s.b)) return sy; }
    for (const r of rooms) {
      if (Math.abs(y - r.y) > level || (r.open && !doorOpen) || !ok.room(r.id)) continue;
      if (inR(x, z, r.r, m) && !blocks.some((b) => Math.abs(b[4] - r.y) < 1 && inR(x, z, b, -0.35))) { const up = raised().find((q) => q[5] === r.id && inR(x, z, q, -0.05)); return r.y + (up ? up[4] : 0); }
    }
    for (const [a, b, gx, gz, ax, hw = 1] of links) {
      const ra = byId[a], rb = byId[b];
      if (Math.abs(y - ra.y) > level || ((ra.open || rb.open) && !doorOpen) || !ok.room(a) || !ok.room(b) || !ok.link(a, b)) continue;
      if (ax === 'x' ? Math.abs(x - gx) < 1.2 && Math.abs(z - gz) < hw : Math.abs(z - gz) < 1.2 && Math.abs(x - gx) < hw) return Math.abs(ra.y - rb.y) < 0.5 ? ra.y : ((ax === 'x' ? x - gx : z - gz) * ((ax === 'x' ? (ra.r[0] + ra.r[1]) / 2 - gx : (ra.r[2] + ra.r[3]) / 2 - gz)) > 0 ? ra.y : rb.y);
    }
    return null;
  };
  const roomOf = (x, z, fy) => {
    for (const s of stairs) { const sy = s.at(x, z); if (sy !== null && Math.abs(sy - fy) < 2) return Math.abs(fy - byId[s.a].y) < Math.abs(fy - byId[s.b].y) ? s.a : s.b; }
    const r = rooms.find((q) => Math.abs(fy - q.y) < level * 0.75 && inR(x, z, q.r, -0.3));
    return r ? r.id : null;
  };
  const via = (a, b) => {
    const ra = roomOf(a.x, a.z, a.y - eye), rb = roomOf(b.x, b.z, b.y - eye);
    if (!ra || !rb || ra === rb) return [];
    const edges = [...links.filter((l) => ok.link(l[0], l[1])).map((l) => ({ a: l[0], b: l[1], l })), ...stairs.map((s) => ({ a: s.a, b: s.b, s }))];
    const prev = { [ra]: null }, q = [ra];
    while (q.length) {
      const n = q.shift(); if (n === rb) break;
      for (const e of edges) for (const [p, o] of [[e.a, e.b], [e.b, e.a]]) if (p === n && !(o in prev)) { prev[o] = { from: n, e }; q.push(o); }
    }
    if (!(rb in prev)) return [];
    const path = []; for (let n = rb; prev[n]; n = prev[n].from) path.unshift({ from: prev[n].from, to: n, e: prev[n].e });
    const pts = [];
    for (const { from, to, e } of path) {
      if (e.s) { pts.push(...(from === e.s.a ? e.s.path : [...e.s.path].reverse()).map(([x, y, z]) => V(x, y + eye, z))); continue; }
      const [, , gx, gz, ax] = e.l;
      for (const id of [from, to]) {
        const r = byId[id], s = ax === 'x' ? Math.sign((r.r[0] + r.r[1]) / 2 - gx) : Math.sign((r.r[2] + r.r[3]) / 2 - gz);
        pts.push(V(ax === 'x' ? gx + s * 1.3 : gx, r.y + eye, ax === 'x' ? gz : gz + s * 1.3));
      }
    }
    return pts;
  };
  return { canStand, via, roomOf, ok };
}

// A simple neighbouring building: boarded walls, a gabled (or hipped) roof, windows and one door painted on. Scenery, or a house known
// only by its outline on a map. [x0, x1, z0, z1]; floor y; eave and rise above it; axis: the way the ridge runs; door: the wall it is on;
// stories: rows of windows. keys: { wall, roof, trim, dark, door, under }.
export function plainHouse(g, [x0, x1, z0, z1], { y = 0, ground = y - 1, eave = 9, rise = 5, axis = 'x', wins = 3, ends = 1, door = null, hip = false, stories = 1, win = [2.6, 6.2], keys = {}, over = 0.9 } = {}) {
  const K = { wall: 'yardWall', roof: 'yardRoof', trim: 'trim', dark: 'dark', door: 'door', under: 'sheath', ...keys }, e = y + eave, R = e + rise, h = eave / stories;
  const F = { z1: wallFrame(x0, z1, x1, z1), x1: wallFrame(x1, z1, x1, z0), z0: wallFrame(x1, z0, x0, z0), x0: wallFrame(x0, z0, x0, z1) };
  for (const [k, f] of Object.entries(F)) {
    const end = (axis === 'x') === (k[0] === 'x') && !hip, n = k[0] === axis ? ends : wins;
    slab(g, { front: K.wall, back: K.under }, f.P, [[0, ground - 0.5], [f.L, ground - 0.5], [f.L, e], ...(end ? [[f.L / 2, R - 0.15]] : []), [0, e]], { w0: 0, w1: 0.3 });
    for (let j = 0; j < stories; j++) for (let i = 0; i < n; i++) {
      const u = f.L * (i + 0.5) / n, dr = k === door && j === 0 && i === Math.floor(n / 2), v0 = y + j * h + (dr ? 0 : win[0]), v1 = y + j * h + (dr ? 6.8 : win[1]), b = (a, c, d, q, w0, w1, key) => slab(g, { front: key }, f.P, rect(a, c, d, q), { w0, w1 });
      b(u - 1.75, u + 1.75, v0 - 0.2, v1 + 0.35, -0.08, 0, K.trim); b(u - 1.4, u + 1.4, v0, v1, -0.1, -0.07, dr ? K.door : K.dark);
      if (!dr) { b(u - 0.05, u + 0.05, v0, v1, -0.14, -0.09, K.trim); b(u - 1.4, u + 1.4, (v0 + v1) / 2 - 0.06, (v0 + v1) / 2 + 0.06, -0.14, -0.09, K.trim); }
    }
  }
  const ax = axis === 'x', a0 = (ax ? x0 : z0) - over, a1 = (ax ? x1 : z1) + over, c = ax ? (z0 + z1) / 2 : (x0 + x1) / 2, half = (ax ? z1 - z0 : x1 - x0) / 2, hw = half + over, ye = e - (rise / half) * over + 0.1, in0 = hip ? hw : 0;
  const Q = (a, b, yy) => (ax ? V(a, yy, b) : V(b, yy, a));
  for (const s of [-1, 1]) {
    const n = Q(0, s * rise, half).normalize(), f = [Q(a0, c + s * hw, ye), Q(a1, c + s * hw, ye), Q(a1 - in0, c, R), Q(a0 + in0, c, R)], sl = Math.hypot(hw, R - ye), uv = [[a0, 0], [a1, 0], [a1 - in0, sl], [a0 + in0, sl]];
    g.quad(K.roof, f, uv, n); g.quad(K.under, f.map((p) => p.clone().add(V(0, -0.18, 0))), uv, n.clone().negate());
    if (hip) { const aa = s > 0 ? a1 : a0; g.tri(K.roof, [Q(aa, c - hw, ye), Q(aa, c + hw, ye), Q(aa - s * hw, c, R)], [[0, 0], [2 * hw, 0], [hw, sl]], Q(s * rise, 0, hw).normalize()); }
  }
  return { e, R };
}

// Draw something in its own place and set it down moved or turned by the matrix m: turned(G, m, (G2) => gableRoof(G2, ...)) for parts made
// with G(name), where G2 stands in for G. (Hiram's wing roofs and its two stairs.)
export function turned(G, m, draw) {
  const tmp = {}, nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), r = draw((n) => tmp[n] || (tmp[n] = new Geo()));
  for (const [name, t] of Object.entries(tmp)) for (const [key, s] of t.groups) {
    const d = G(name)._g(key);
    for (let i = 0; i < s.p.length; i += 3) {
      v.set(s.p[i], s.p[i + 1], s.p[i + 2]).applyMatrix4(m); d.p.push(v.x, v.y, v.z);
      v.set(s.n[i], s.n[i + 1], s.n[i + 2]).applyMatrix3(nm).normalize(); d.n.push(v.x, v.y, v.z);
    }
    for (const u of s.u) d.u.push(u);
  }
  return r;
}
