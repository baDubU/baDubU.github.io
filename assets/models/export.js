// The two files a visitor can download from a 3D page, made from the model as it is shown (viewer.js and the Campbell
// Study's study-viewer.js both use this; 2026-12-13, before that each viewer had its own copy):
//   stlBlob: "3D Printing (.stl)", one colour, millimetres, Z up, at the model's print scale.
//   glbBlob: "3D Modeling (.glb)", metres, Y up, with the materials and textures.
// On the page a model only has to look right, so its parts are often surfaces with nothing behind them: a floor with no
// underside, a ceiling that is a single sheet, a roof slope without its end. A printer needs solids. stlBlob closes them
// (solid(), below); what cannot be worked out from the surfaces a model says itself:
//   userData.noPrint    leave this mesh out (the ground, trees, furniture, anything standing loose on the ground);
//   userData.printWith  another mesh: this one prints whenever that one is shown, whether or not it is itself on the screen.
//                       For a mesh made for the print alone (kit.js printOnly: the inside of a framed wall, whose boards are
//                       too thin to print), and for one the print cannot do without (the chinking that holds logs together).
// Check every print with tools/audit/3d/print3d.py (procedures/3d-models.md, "The downloads").
import * as THREE from 'three';

const MIN_WALL = 0.8;                                  // mm: two lines of a 0.4 mm nozzle; what a bare sheet is thickened to
const CELL = 5e-4;                                     // ft: corners closer than this are the same corner

const shown = (o, top) => { for (let p = o; p && p !== top; p = p.parent) if (!p.visible) return false; return true; };
// whether a mesh goes into the print
function prints(o, top) {
  if (!o.isMesh || o.name === 'ground' || o.userData.noPrint) return false;
  return shown(o.userData.printWith || o, top);
}

// ------------------------------------------------------------------ the print: triangles, then solids
// The triangles of one mesh in feet, Y up, as a flat list (9 numbers each). Glass and flames (transparent) are left out; a
// mirrored mesh has its triangles turned the right way round.
function triangles(o, floor) {
  const pos = o.geometry.attributes.position, idx = o.geometry.index, out = [];
  const total = idx ? idx.count : pos.count;
  const many = Array.isArray(o.material);
  const groups = many && o.geometry.groups.length ? o.geometry.groups : [{ start: 0, count: total, materialIndex: 0 }];
  const v = new THREE.Vector3(), mi = new THREE.Matrix4(), mw = new THREE.Matrix4();
  for (let c = 0, n = o.isInstancedMesh ? o.count : 1; c < n; c++) {
    if (o.isInstancedMesh) { o.getMatrixAt(c, mi); mw.multiplyMatrices(o.matrixWorld, mi); } else mw.copy(o.matrixWorld);
    const order = mw.determinant() < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const g of groups) {
      const mat = many ? o.material[g.materialIndex ?? 0] : o.material;
      if (!mat || mat.transparent) continue;
      const end = Math.min(g.start + g.count, total);
      for (let i = g.start; i + 2 < end; i += 3) {
        for (const k of order) {
          v.fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k).applyMatrix4(mw);
          out.push(v.x, Math.max(v.y, floor), v.z);
        }
      }
    }
  }
  return out;
}

// One mesh's triangles made into closed solids; mm: millimetres per foot at the print's scale. Each connected piece is
// looked at on its own:
//  - closed already: kept as it is;
//  - a sheet, flat or bent (a ceiling, a roof's two slopes): thickened to MIN_WALL behind its face;
//  - anything else (a floor box without its underside, a wall without its top): its openings are capped.
export function solid(tris, mm) {
  const n = tris.length / 9, P = [], id = new Int32Array(n * 3);
  // corners welded, so that neighbouring triangles know each other
  let x0 = Infinity, y0 = Infinity, z0 = Infinity;
  for (let i = 0; i < tris.length; i += 3) { x0 = Math.min(x0, tris[i]); y0 = Math.min(y0, tris[i + 1]); z0 = Math.min(z0, tris[i + 2]); }
  const cols = new Map(), cells = new Map(), q = (x, o) => Math.floor((x - o) / CELL + 0.3819);
  for (let i = 0; i < n * 3; i++) {
    const x = tris[i * 3], y = tris[i * 3 + 1], z = tris[i * 3 + 2], kc = q(x, x0) * 2 ** 26 + q(z, z0);
    let c = cols.get(kc);
    if (c === undefined) cols.set(kc, c = cols.size);
    const k = c * 2 ** 26 + q(y, y0);
    let p = cells.get(k);
    if (p === undefined) { cells.set(k, p = P.length); P.push([x, y, z]); }
    id[i] = p;
  }
  const T = [];                                        // [a, b, c] corner numbers, without the triangles of no area
  for (let t = 0; t < n; t++) { const a = id[t * 3], b = id[t * 3 + 1], c = id[t * 3 + 2]; if (a !== b && b !== c && a !== c) T.push([a, b, c]); }
  const N = P.length, edges = new Map();               // edge -> [triangle, +1 or -1, ...]
  const ek = (a, b) => (a < b ? a * N + b : b * N + a);
  T.forEach((t, i) => { for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], key = ek(a, b); let e = edges.get(key); if (!e) edges.set(key, e = []); e.push(i, a < b ? 1 : -1); } });
  // pieces: triangles joined across every edge that exactly two of them share, one each way
  const up = T.map((_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (const e of edges.values()) if (e.length === 4 && e[1] !== e[3]) { const a = find(e[0]), b = find(e[2]); if (a !== b) up[a] = b; }
  const pieces = new Map();
  T.forEach((t, i) => { const r = find(i); if (!pieces.has(r)) pieces.set(r, { t: [], open: [] }); pieces.get(r).t.push(t); });
  // open edges, each given to the piece it belongs to, in the direction that piece runs along it
  for (const [key, e] of edges) {
    let net = 0;
    for (let i = 1; i < e.length; i += 2) net += e[i];
    if (!net) continue;
    const s = Math.sign(net), lo = Math.floor(key / N), hi = key % N, own = new Map();
    for (let i = 0; i < e.length; i += 2) { const r = find(e[i]); own.set(r, (own.get(r) || 0) + e[i + 1]); }
    let left = Math.abs(net);
    for (const [r, k] of own) for (let j = 0; j < k * s && left > 0; j++, left--) pieces.get(r).open.push(s > 0 ? [lo, hi] : [hi, lo]);
  }
  const V = P.map((p) => new THREE.Vector3(...p).multiplyScalar(mm)), out = [], caps = [], tubes = [];
  const put = (a, b, c) => out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const cross = (a, b, c) => new THREE.Vector3().crossVectors(e1.subVectors(V[b], V[a]), e2.subVectors(V[c], V[a]));
  // a sheet given a thickness: its face, the same face again MIN_WALL behind it, and the strip between their edges
  const thicken = (ts, open) => {
    const at = new Map();
    for (const t of ts) {
      const f = cross(...t);
      if (f.lengthSq() < 1e-12) continue;
      f.normalize();
      for (let k = 0; k < 3; k++) {
        const a = V[t[k]], w = new THREE.Vector3().subVectors(V[t[(k + 1) % 3]], a).angleTo(e1.subVectors(V[t[(k + 2) % 3]], a));
        if (!at.has(t[k])) at.set(t[k], []);
        at.get(t[k]).push([f, w]);
      }
    }
    const back = new Map(), B = (i) => {
      if (back.has(i)) return back.get(i);
      const sum = new THREE.Vector3(), fs = at.get(i) || [];
      for (const [f, w] of fs) sum.addScaledVector(f, w);
      if (sum.lengthSq() > 1e-9) sum.normalize();
      let c = 0, W = 0;
      for (const [f, w] of fs) { c += f.dot(sum) * w; W += w; }
      const p = V[i].clone().addScaledVector(sum, -MIN_WALL / Math.max(0.55, W ? c / W : 1));
      back.set(i, p);
      return p;
    };
    for (const [a, b, c] of ts) { put(V[a], V[b], V[c]); put(B(a), B(c), B(b)); }
    for (const [a, b] of open) { put(V[b], V[a], B(a)); put(V[b], B(a), B(b)); }
  };
  for (const { t, open } of pieces.values()) {
    const nrm = new THREE.Vector3(), o = V[t[0][0]];
    let big = 0;
    for (const x of t) { const f = cross(...x), l = f.lengthSq(); if (l > big) { big = l; nrm.copy(f); } }
    if (big < 1e-12) continue;
    nrm.normalize();
    const flat = t.every((x) => x.every((i) => Math.abs(e1.subVectors(V[i], o).dot(nrm)) < 0.01));
    if (!open.length) {
      // (a flat piece facing one way only is the face of a block that other blocks meet along all its edges)
      if (!flat || !t.some((x) => cross(...x).dot(nrm) < 0)) for (const x of t) put(V[x[0]], V[x[1]], V[x[2]]);
      else {                                             // a sheet with its own back: one face of it, thickened
        const face = t.filter((x) => cross(...x).dot(nrm) > 0), run = new Map();
        for (const x of face) for (let k = 0; k < 3; k++) { const a = x[k], b = x[(k + 1) % 3]; if (run.has(b * N + a)) run.delete(b * N + a); else run.set(a * N + b, [a, b]); }
        thicken(face, [...run.values()]);
      }
      continue;
    }
    const loops = flat ? [] : chain(open).map((l) => measure(l, V)).filter((l) => l.width > 0.02);
    for (const l of loops) if (!l.flat) l.fill = patch(l.ids, V);
    if (flat || loops.some((l) => !l.flat && !l.fill)) { thicken(t, open); continue; }
    // the volume it has with its openings closed. Next to nothing: the closing only lies back on the surface (two roof
    // slopes), so it is a sheet. Less than nothing: it faces inward (a ceiling that rises into a lantern), which is a hollow in
    // something solid or, with nothing solid round it, a sheet too.
    const box = new THREE.Box3(), six = (a, b, c) => e1.copy(V[a]).sub(o).cross(e2.copy(V[b]).sub(o)).dot(nrm.copy(V[c]).sub(o)) / 6;
    let vol = 0, area = 0;
    for (const x of t) { vol += six(...x); area += cross(...x).length() / 2; for (const i of x) box.expandByPoint(V[i]); }
    for (const { ids, fill } of loops) {
      if (fill) for (const x of fill) vol += six(...x);
      else for (let i = 1; i + 1 < ids.length; i++) vol -= six(ids[0], ids[i], ids[i + 1]);
    }
    if (loops.some((l) => l.fill) && Math.abs(vol) < area * MIN_WALL / 4) { thicken(t, open); continue; }
    tubes.push({ t, open, loops, vol, box });
  }
  for (const x of tubes) {
    if (x.vol < 0 && !tubes.some((y) => y.vol > -x.vol && y.box.containsBox(x.box))) { thicken(x.t, x.open); continue; }
    for (const y of x.t) put(V[y[0]], V[y[1]], V[y[2]]);
    for (const l of x.loops) if (l.fill) for (const y of l.fill) put(V[y[0]], V[y[1]], V[y[2]]); else caps.push(l);
  }
  cap(caps, V, put);
  return out;
}

// Open edges strung into closed loops of corner numbers.
function chain(open) {
  const next = new Map(), loops = [];
  for (const [a, b] of open) { if (!next.has(a)) next.set(a, []); next.get(a).push(b); }
  for (const a0 of next.keys()) {
    while (next.get(a0).length) {
      const path = [a0], at = new Map([[a0, 0]]);
      for (let c = a0; ;) {
        const b = next.get(c)?.pop();
        if (b === undefined) break;                      // cannot happen while every corner has as many ways in as out
        if (at.has(b)) {
          const loop = path.splice(at.get(b) + 1);
          for (const x of loop) at.delete(x);
          loops.push([b, ...loop]);
          if (path.length === 1 && !next.get(b).length) break;
        } else { at.set(b, path.length); path.push(b); }
        c = b;
      }
    }
  }
  return loops;
}

// An opening whose edge does not lie flat (the top of a wall that rises into a gable), closed with the least surface that
// spans it: the triangles, facing out, or null if its edge is too long to work out quickly.
function patch(ids, V) {
  const n = ids.length;
  if (n > 160) return null;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), best = new Float64Array(n * n), at = new Int16Array(n * n), out = [];
  for (let d = 2; d < n; d++) for (let i = 0; i + d < n; i++) {
    const j = i + d;
    let m = Infinity, k0 = 0;
    for (let k = i + 1; k < j; k++) {
      const w = best[i * n + k] + best[k * n + j] + a.subVectors(V[ids[k]], V[ids[i]]).cross(b.subVectors(V[ids[j]], V[ids[i]])).length() / 2;
      if (w < m) { m = w; k0 = k; }
    }
    best[i * n + j] = m; at[i * n + j] = k0;
  }
  const todo = [[0, n - 1]];
  while (todo.length) {
    const [i, j] = todo.pop();
    if (j - i < 2) continue;
    const k = at[i * n + j];
    out.push([ids[i], ids[j], ids[k]]);
    todo.push([i, k], [k, j]);
  }
  return out;
}

// A loop's plane and size: n (its normal, by the way it runs), area, whether it lies flat, and how wide it is (a loop of no
// width is two runs of edges along one line, which needs nothing)
function measure(ids, V) {
  const n = new THREE.Vector3(), o = V[ids[0]], a = new THREE.Vector3(), b = new THREE.Vector3();
  let len = 0;
  ids.forEach((i, k) => { const j = ids[(k + 1) % ids.length]; n.add(a.subVectors(V[i], o).cross(b.subVectors(V[j], o))); len += V[i].distanceTo(V[j]); });
  const area = n.length() / 2;
  let flat = area > 1e-9;
  let width = area / Math.max(1e-9, len) * 2;
  if (flat) { n.normalize(); flat = ids.every((i) => Math.abs(a.subVectors(V[i], o).dot(n)) < 0.02); }
  if (!flat) width = Math.max(width, ids.reduce((m, i) => Math.max(m, off(V[i], o, V[ids[ids.length >> 1]])), 0));
  return { ids, n, area, flat, width };
}
const off = (p, a, b) => { const d = b.clone().sub(a), l = d.length(); return l < 1e-9 ? p.distanceTo(a) : p.clone().sub(a).cross(d).length() / l; };

// Flat openings filled. Openings in one plane are taken together, so the foot of a hollow wall is filled between its outer
// and inner faces, and not across the room.
function cap(loops, V, put) {
  const planes = [];
  for (const l of loops) {
    const p = planes.find((x) => Math.abs(x.n.dot(l.n)) > 0.99995 && Math.abs(V[l.ids[0]].clone().sub(x.o).dot(x.n)) < 0.02);
    if (p) p.loops.push(l); else planes.push({ n: l.n, o: V[l.ids[0]], loops: [l] });
  }
  for (const { n, loops: ls } of planes) {
    const u = new THREE.Vector3(Math.abs(n.x) < 0.6 ? 1 : 0, Math.abs(n.x) < 0.6 ? 0 : 1, 0).cross(n).normalize(), w = n.clone().cross(u);
    for (const l of ls) { l.s = Math.sign(l.n.dot(n)); l.q = l.ids.map((i) => new THREE.Vector2(V[i].dot(u), V[i].dot(w))); }
    ls.sort((a, b) => b.area - a.area);
    ls.forEach((l, i) => {
      let p = null;
      for (let j = 0; j < i; j++) if (ls[j].area > l.area * 1.0001 && inside(l, ls[j])) p = ls[j];
      l.holes = [];
      l.hole = !!(p && p.s !== l.s && !p.hole);
      if (l.hole) p.holes.push(l);
    });
    for (const l of ls) {
      if (l.hole) continue;
      const ids = l.ids.concat(...l.holes.map((h) => h.ids));
      const want = l.n.clone().negate(), f = new THREE.Vector3(), g = new THREE.Vector3();
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(l.q.slice(), l.holes.map((h) => h.q.slice()))) {
        const A = V[ids[a]], B = V[ids[b]], C = V[ids[c]];
        if (f.subVectors(B, A).cross(g.subVectors(C, A)).dot(want) > 0) put(A, B, C); else put(A, C, B);
      }
    }
  }
}
const inside = (l, big) => { const c = l.q.reduce((a, p) => a.add(p), new THREE.Vector2()).divideScalar(l.q.length); return [l.q[0].clone().lerp(c, 1e-3), l.q[l.q.length >> 1].clone().lerp(c, 1e-3)].every((p) => within(p, big.q)); };
const within = (p, poly) => { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) r = !r; } return r; };

// The .stl: root is the group printed (the whole model, or one part of it at a larger scale). floor (feet): every point
// below it is pressed up to it, so a part standing on falling ground prints on a level base. The lowest point sits at Z = 0.
// parts (optional): filled with [mesh name, triangles] in the file's order, for the checker.
export function stlBlob(root, { scale, header = '', floor = -Infinity, parts = null } = {}) {
  const mm = 304.8 / scale, top = topOf(root), chunks = [];
  top.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!prints(o, top.parent)) return;
    const t = triangles(o, floor);
    if (!t.length) return;
    const s = solid(t, mm);
    chunks.push(s);
    if (parts) parts.push([o.name || o.parent?.name || '?', s.length / 9]);
  });
  let n = 0, minY = Infinity;
  for (const c of chunks) { n += c.length / 9; for (let i = 1; i < c.length; i += 3) minY = Math.min(minY, c[i]); }
  const buf = new ArrayBuffer(84 + n * 50), dv = new DataView(buf), head = String(header).slice(0, 79);
  for (let i = 0; i < head.length; i++) dv.setUint8(i, head.charCodeAt(i) & 0x7f);
  dv.setUint32(80, n, true);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nrm = new THREE.Vector3(), e = new THREE.Vector3();
  let at = 84;
  for (const t of chunks) {
    const pt = (i, v) => v.set(t[i], -t[i + 2], t[i + 1] - minY);   // Y up -> Z up (a quarter turn)
    for (let i = 0; i < t.length; i += 9) {
      pt(i, a); pt(i + 3, b); pt(i + 6, c);
      nrm.subVectors(b, a).cross(e.subVectors(c, a)).normalize();
      for (const x of [nrm, a, b, c]) { dv.setFloat32(at, x.x, true); dv.setFloat32(at + 4, x.y, true); dv.setFloat32(at + 8, x.z, true); at += 12; }
      at += 2;
    }
  }
  return new Blob([buf], { type: 'model/stl' });
}
// the model's own root: the last group below the scene
function topOf(o) { let t = o; while (t.parent && !t.parent.isScene) t = t.parent; return t; }

// ------------------------------------------------------------------ the 3D model file
// The .glb: what is shown, in metres. Written from a copy of the tree (the meshes and textures are shared, not copied), so
// the model on the screen is never touched. Three things are put right on the way:
//  - repeated parts drawn as instances (the Study's books) become ordinary meshes: the glTF extension for instances is
//    marked "required", and programs without it refuse the whole file;
//  - land (a mesh named 'ground', a lane or a street) is cut off `radius` feet from `center`: it runs half a mile to the horizon on
//    the page, and a program that frames the whole file would show the building as a dot;
//  - texture coordinates that are not numbers are set to 0 (a file with them is not valid).
export async function glbBlob(root, { center = [0, 0, 0], radius = null } = {}) {
  const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
  const top = topOf(root);
  top.updateMatrixWorld(true);
  const box = new THREE.Box3(), b = new THREE.Box3(), c = new THREE.Vector3(...center);
  if (radius === null) {                               // as far again as the building, and at least 60 ft past it
    root.traverse((o) => { if (prints(o, top.parent)) box.union(b.setFromObject(o)); });
    const r = box.isEmpty() ? 100 : Math.hypot(Math.max(box.max.x - c.x, c.x - box.min.x), Math.max(box.max.z - c.z, c.z - box.min.z));
    radius = Math.max(r + 60, r * 2);
  }
  const copy = (o) => {
    if (!o.visible || o.userData.noGlb) return null;       // noGlb: scenery too heavy for the file (woods() in kit.js)
    let g;
    if (o.isMesh) {
      let geo = o.isInstancedMesh ? expanded(o) : o.geometry;
      if (LAND.test(o.name)) geo = trimmed(geo, o.matrixWorld, c, radius);
      if (!geo || !geo.attributes.position.count) return null;
      g = new THREE.Mesh(sound(geo), o.material);
    } else g = o.isLight || o.isLine ? o.clone(false) : new THREE.Group();
    g.name = o.name;
    o.updateMatrix();
    g.matrixAutoUpdate = false;
    g.matrix.copy(o.matrix);
    for (const k of o.children) { const x = copy(k); if (x) g.add(x); }
    return g;
  };
  const metres = new THREE.Group();
  metres.name = root.name;
  metres.scale.setScalar(0.3048);
  const m = copy(root);
  if (m) metres.add(m);
  const glb = await new GLTFExporter().parseAsync(metres, { binary: true, onlyVisible: true, maxTextureSize: 1024 });
  return new Blob([glb], { type: 'model/gltf-binary' });
}
const LAND = /^(ground|groundRoad|street|trees: far|grounds: rocks)/;

// an instanced mesh as one ordinary geometry
function expanded(o) {
  const src = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, n = src.attributes.position.count, out = new THREE.BufferGeometry();
  const m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), col = new THREE.Color();
  for (const k of ['position', 'normal', 'uv']) if (src.attributes[k]) out.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * o.count * src.attributes[k].itemSize), src.attributes[k].itemSize));
  if (o.instanceColor) out.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * o.count * 3), 3));
  for (let c = 0; c < o.count; c++) {
    o.getMatrixAt(c, m); nm.getNormalMatrix(m);
    if (o.instanceColor) o.getColorAt(c, col);
    for (let i = 0; i < n; i++) {
      const at = c * n + i;
      v.fromBufferAttribute(src.attributes.position, i).applyMatrix4(m); out.attributes.position.setXYZ(at, v.x, v.y, v.z);
      if (src.attributes.normal) { v.fromBufferAttribute(src.attributes.normal, i).applyMatrix3(nm).normalize(); out.attributes.normal.setXYZ(at, v.x, v.y, v.z); }
      if (src.attributes.uv) out.attributes.uv.setXY(at, src.attributes.uv.getX(i), src.attributes.uv.getY(i));
      if (o.instanceColor) out.attributes.color.setXYZ(at, col.r, col.g, col.b);
    }
    for (const g of src.groups) out.addGroup(c * n + g.start, Math.min(g.count, n - g.start), g.materialIndex);
  }
  return out;
}

// a geometry without the triangles that lie more than r from c (on the plan)
function trimmed(geo, mw, c, r) {
  const g = geo.index ? geo.toNonIndexed() : geo, pos = g.attributes.position, n = pos.count, v = new THREE.Vector3(), keep = [];
  const groups = g.groups.length ? g.groups : [{ start: 0, count: n, materialIndex: 0 }], out = new THREE.BufferGeometry();
  for (const gr of groups) {
    const from = keep.length, end = Math.min(n, gr.start + gr.count);
    for (let i = gr.start; i + 2 < end; i += 3) {
      let x = 0, z = 0;
      for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, i + k).applyMatrix4(mw); x += v.x / 3; z += v.z / 3; }
      if (Math.hypot(x - c.x, z - c.z) <= r) keep.push(i, i + 1, i + 2);
    }
    if (keep.length > from) out.addGroup(from, keep.length - from, gr.materialIndex);
  }
  if (keep.length === n) return geo;
  for (const [k, a] of Object.entries(g.attributes)) {
    const arr = new a.array.constructor(keep.length * a.itemSize);
    keep.forEach((i, j) => { for (let s = 0; s < a.itemSize; s++) arr[j * a.itemSize + s] = a.array[i * a.itemSize + s]; });
    out.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize, a.normalized));
  }
  return out;
}

// a geometry safe to write: normals present, no texture coordinate that is not a number
function sound(geo) {
  const uv = geo.attributes.uv, bad = uv && uv.array.some((x) => !Number.isFinite(x));
  if (!bad && geo.attributes.normal) return geo;
  const g = geo.clone();
  if (bad) { const a = g.attributes.uv.array; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) a[i] = 0; }
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}
