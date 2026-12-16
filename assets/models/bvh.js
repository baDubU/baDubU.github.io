// Fast ray tests for the code-built models' large meshes (2026-12-03). three.js tests a ray against every triangle of a
// mesh whose bounds it crosses; a model's walls and trim are merged into a few meshes of tens of thousands of triangles
// each, so the viewer's ray tests (the numbered markers hidden behind walls, the door and floor under the pointer) cost
// tens of milliseconds a frame on Old Main. accelerate(mesh) gives the mesh a bounding volume hierarchy over its
// triangles (boxes within boxes) and a raycast that only tests the triangles in the boxes the ray passes through. The
// results are the same as three.js's own (the same sides culled, the same near and far limits, nearest first after the
// Raycaster's sort); nothing drawn changes. The hierarchy is built once per geometry, and again if its points change.
import * as THREE from 'three';

const LEAF = 8;                                        // triangles in a leaf box at most
const BUILT = new WeakMap();                           // geometry -> { tree, pos version, index version }

// The hierarchy: nodes in flat arrays. box: 6 floats a node (min x y z, max x y z); kid: for an inner node the index of
// its second child (the first follows it) and 0; for a leaf the first triangle in `tris` and the count (as -count).
function build(geo) {
  const pos = geo.attributes.position, idx = geo.index;
  const n = Math.floor((idx ? idx.count : pos.count) / 3);
  const tb = new Float32Array(n * 6), cen = new Float32Array(n * 3), tris = new Uint32Array(n);
  const vi = (i) => (idx ? idx.getX(i) : i);
  for (let t = 0; t < n; t++) {
    tris[t] = t;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let k = 0; k < 3; k++) {
      const v = vi(3 * t + k), x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    tb.set([x0, y0, z0, x1, y1, z1], t * 6);
    cen[3 * t] = (x0 + x1) / 2; cen[3 * t + 1] = (y0 + y1) / 2; cen[3 * t + 2] = (z0 + z1) / 2;
  }
  const maxNodes = Math.max(1, 2 * Math.ceil(n / LEAF) * 2);
  let box = new Float32Array(maxNodes * 6), kid = new Int32Array(maxNodes * 2), count = 0;
  const grow = () => {
    const b = new Float32Array(box.length * 2); b.set(box); box = b;
    const k = new Int32Array(kid.length * 2); k.set(kid); kid = k;
  };
  const stack = [[0, n, -1]];                          // [first, end, parent slot to fill (second child)]
  while (stack.length) {
    const [a, b, parent] = stack.pop();
    if (count * 6 >= box.length) grow();
    const node = count++;
    if (parent >= 0) kid[parent * 2] = node;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    let cx0 = Infinity, cy0 = Infinity, cz0 = Infinity, cx1 = -Infinity, cy1 = -Infinity, cz1 = -Infinity;
    for (let i = a; i < b; i++) {
      const t = tris[i], o = t * 6, c = t * 3;
      if (tb[o] < x0) x0 = tb[o]; if (tb[o + 1] < y0) y0 = tb[o + 1]; if (tb[o + 2] < z0) z0 = tb[o + 2];
      if (tb[o + 3] > x1) x1 = tb[o + 3]; if (tb[o + 4] > y1) y1 = tb[o + 4]; if (tb[o + 5] > z1) z1 = tb[o + 5];
      if (cen[c] < cx0) cx0 = cen[c]; if (cen[c] > cx1) cx1 = cen[c];
      if (cen[c + 1] < cy0) cy0 = cen[c + 1]; if (cen[c + 1] > cy1) cy1 = cen[c + 1];
      if (cen[c + 2] < cz0) cz0 = cen[c + 2]; if (cen[c + 2] > cz1) cz1 = cen[c + 2];
    }
    box.set([x0, y0, z0, x1, y1, z1], node * 6);
    if (b - a <= LEAF) { kid[node * 2] = a; kid[node * 2 + 1] = -(b - a); continue; }
    // split at the middle of the longest side of the centres' box; if every centre falls on one side, at the median
    const dx = cx1 - cx0, dy = cy1 - cy0, dz = cz1 - cz0;
    const ax = dx >= dy && dx >= dz ? 0 : dy >= dz ? 1 : 2, mid = ([cx0, cy0, cz0][ax] + [cx1, cy1, cz1][ax]) / 2;
    let i = a, j = b - 1;
    while (i <= j) {
      if (cen[tris[i] * 3 + ax] < mid) i++;
      else { const s = tris[i]; tris[i] = tris[j]; tris[j] = s; j--; }
    }
    let m = i;
    if (m === a || m === b) {
      m = (a + b) >> 1;
      const part = tris.subarray(a, b), sorted = Array.from(part).sort((p, q) => cen[p * 3 + ax] - cen[q * 3 + ax]);
      part.set(sorted);
    }
    kid[node * 2 + 1] = 0;
    // the first child is made next (it follows its parent); the second's index is filled in when it is made
    stack.push([m, b, node], [a, m, -1]);
  }
  return { box, kid, tris, n };
}

const inv = new THREE.Matrix4(), lray = new THREE.Ray(), A = new THREE.Vector3(), B = new THREE.Vector3(), Cc = new THREE.Vector3();
const P = new THREE.Vector3(), W = new THREE.Vector3(), sphere = new THREE.Sphere();
// the slab test: does the ray (origin o, 1/direction d) cross the node's box at a distance >= 0?
function hitsBox(box, i, ox, oy, oz, dx, dy, dz) {
  const o = i * 6;
  let t0 = ((dx >= 0 ? box[o] : box[o + 3]) - ox) * dx, t1 = ((dx >= 0 ? box[o + 3] : box[o]) - ox) * dx;
  const ty0 = ((dy >= 0 ? box[o + 1] : box[o + 4]) - oy) * dy, ty1 = ((dy >= 0 ? box[o + 4] : box[o + 1]) - oy) * dy;
  if (t0 > ty1 || ty0 > t1) return false;
  if (ty0 > t0 || t0 !== t0) t0 = ty0;
  if (ty1 < t1 || t1 !== t1) t1 = ty1;
  const tz0 = ((dz >= 0 ? box[o + 2] : box[o + 5]) - oz) * dz, tz1 = ((dz >= 0 ? box[o + 5] : box[o + 2]) - oz) * dz;
  if (t0 > tz1 || tz0 > t1) return false;
  if (tz1 < t1 || t1 !== t1) t1 = tz1;
  return t1 >= 0;
}

function tree(geo) {
  const pos = geo.attributes.position, idx = geo.index, have = BUILT.get(geo);
  if (have && have.pv === pos.version && have.iv === (idx ? idx.version : -1)) return have.tree;
  const t = build(geo);
  BUILT.set(geo, { tree: t, pv: pos.version, iv: idx ? idx.version : -1 });
  return t;
}

// The material of triangle t (a material list follows the geometry's groups, as three.js does), or undefined.
function materialOf(mesh, t) {
  const mat = mesh.material;
  if (!Array.isArray(mat)) return mat;
  for (const g of mesh.geometry.groups) if (3 * t >= g.start && 3 * t < g.start + g.count) return mat[g.materialIndex];
  return undefined;
}

function raycast(raycaster, out) {
  const geo = this.geometry, mat = this.material;
  if (mat === undefined) return;
  if (geo.boundingSphere === null) geo.computeBoundingSphere();
  sphere.copy(geo.boundingSphere).applyMatrix4(this.matrixWorld);
  if (!sphere.containsPoint(raycaster.ray.origin) && !raycaster.ray.intersectsSphere(sphere)) return;
  const T = tree(geo), pos = geo.attributes.position, idx = geo.index;
  inv.copy(this.matrixWorld).invert();
  lray.copy(raycaster.ray).applyMatrix4(inv);
  const ox = lray.origin.x, oy = lray.origin.y, oz = lray.origin.z;
  const dx = 1 / lray.direction.x, dy = 1 / lray.direction.y, dz = 1 / lray.direction.z;
  const vi = (i) => (idx ? idx.getX(i) : i);
  const dr = geo.drawRange, lo = Math.max(0, dr.start), hi = Math.min(idx ? idx.count : pos.count, dr.start + dr.count);
  const stack = [0];
  while (stack.length) {
    const node = stack.pop();
    if (!hitsBox(T.box, node, ox, oy, oz, dx, dy, dz)) continue;
    const c = T.kid[node * 2 + 1];
    if (c >= 0) { stack.push(T.kid[node * 2], node + 1); continue; }
    for (let k = T.kid[node * 2], e = k - c; k < e; k++) {
      const t = T.tris[k];
      if (3 * t < lo || 3 * t + 3 > hi) continue;
      const m = materialOf(this, t);
      if (m === undefined) continue;
      const a = vi(3 * t), b = vi(3 * t + 1), cc = vi(3 * t + 2);
      A.fromBufferAttribute(pos, a); B.fromBufferAttribute(pos, b); Cc.fromBufferAttribute(pos, cc);
      const hit = m.side === THREE.BackSide ? lray.intersectTriangle(Cc, B, A, true, P) : lray.intersectTriangle(A, B, Cc, m.side === THREE.FrontSide, P);
      if (!hit) continue;
      W.copy(P).applyMatrix4(this.matrixWorld);
      const distance = raycaster.ray.origin.distanceTo(W);
      if (distance < raycaster.near || distance > raycaster.far) continue;
      const normal = new THREE.Vector3();
      THREE.Triangle.getNormal(A, B, Cc, normal);
      out.push({ distance, point: W.clone(), object: this, faceIndex: t,
        face: { a, b, c: cc, normal, materialIndex: Array.isArray(mat) ? mat.indexOf(m) : 0 } });
    }
  }
}

// Gives a mesh the fast raycast (meshes of at least minTris triangles; instanced, skinned and morphing meshes keep
// three.js's own). Returns true if it did. build: make the hierarchy now (else on the first ray test).
export function accelerate(mesh, { minTris = 512, build: now = false } = {}) {
  if (!mesh.isMesh || mesh.isInstancedMesh || mesh.isSkinnedMesh || mesh.morphTargetInfluences || !mesh.geometry) return false;
  const g = mesh.geometry, n = (g.index ? g.index.count : g.attributes.position?.count || 0) / 3;
  if (n < minTris || g.attributes.position?.isInterleavedBufferAttribute) return false;
  mesh.raycast = raycast;
  if (now) tree(g);
  return true;
}
