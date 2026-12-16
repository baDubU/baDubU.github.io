// Parts shared by the models of weatherboarded country churches (Upper Spencer, Old Concord; 2026-12-12): a gabled box with
// its ridge running front to back, two pairs of doors under transoms in the front gable, sash windows down the sides, boxed
// eaves. Units are feet; x to the right across the front, y up, z out of the front (the front wall at z = +LZ).
// Every size comes from the model that uses it; nothing here is measured.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, frameP, sashWindow } from './kit.js';

// The four walls: { name, O, T, N, L, P, doors: [u...], wins: [u...] }. P(u, v, w): along, up, in from the outer face.
export function churchWalls({ LX, LZ, doors = [], left = [], right = [] }) {
  const ws = [
    { name: 'front', O: V(-LX, 0, LZ), T: V(1, 0, 0), N: V(0, 0, 1), L: 2 * LX, gable: true, doors: doors.map((x) => x + LX), wins: [] },
    { name: 'back', O: V(LX, 0, -LZ), T: V(-1, 0, 0), N: V(0, 0, -1), L: 2 * LX, gable: true, doors: [], wins: [] },
    { name: 'right', O: V(LX, 0, LZ), T: V(0, 0, -1), N: V(1, 0, 0), L: 2 * LZ, doors: [], wins: right.map((z) => LZ - z) },
    { name: 'left', O: V(-LX, 0, -LZ), T: V(0, 0, 1), N: V(-1, 0, 0), L: 2 * LZ, doors: [], wins: left.map((z) => z + LZ) },
  ];
  for (const w of ws) w.P = frameP(w.O, w.T, Y, w.N.clone().negate());
  return ws;
}

// Siding, plaster, window frames and sash for one wall. door/win: { half, top } / { half, v0, v1, cols, rows, rail }.
// under(x): the underside of the roof above x; foot: the bottom of the siding; plate: the top of the side walls.
export function dressWall(G, w, { LX, t, foot, plate, ceiling, under, door, win, casing = 0.5 }) {
  const holes = [...w.doors.map((u) => rect(u - door.half, u + door.half, 0, door.top)), ...w.wins.map((u) => rect(u - win.half, u + win.half, win.v0, win.v1))];
  const outline = w.gable
    ? [[0, foot], [w.L, foot], [w.L, under(LX)], [w.L / 2, under(0)], [0, under(LX)]]
    : [[0, foot], [w.L, foot], [w.L, plate], [0, plate]];
  slab(G('siding'), { front: 'siding', back: 'sheath', side: 'siding', hole: 'trim' }, w.P, outline, { holes, w0: 0, w1: 0.07 });
  slab(G('siding (print)'), { front: 'siding' }, w.P, outline, { holes, w0: 0.07, w1: t - 0.06 });   // in the print the wall is solid
  const pH = holes.map((h) => rect(h[0][0] + 0.02, h[1][0] - 0.02, Math.max(0, h[0][1]), h[2][1]));
  slab(G('plaster'), { front: 'plaster', back: 'plaster', side: 'plaster' }, w.P, rect(t, w.L - t, 0, ceiling), { holes: pH, w0: t - 0.06, w1: t, front: false });
  const tg = G('trim');
  const b = (u0, u1, v0, v1, w0, w1, k = 'trim') => slab(tg, { front: k }, w.P, rect(u0, u1, v0, v1), { w0, w1 });
  for (const [u0, u1] of [[0, 0.5], [w.L - 0.5, w.L]]) b(u0, u1, foot, under(LX) - 0.05, -0.06, 0);       // corner boards
  for (const u of w.wins) {
    const u0 = u - win.half, u1 = u + win.half, { v0, v1 } = win;
    for (const [a0, a1, c0, c1] of [[u0, u0 + 0.08, v0, v1], [u1 - 0.08, u1, v0, v1], [u0, u1, v1 - 0.08, v1], [u0, u1, v0, v0 + 0.08]]) b(a0, a1, c0, c1, 0, t + 0.02);   // linings
    b(u0 - casing, u0, v0, v1 + casing, -0.07, 0); b(u1, u1 + casing, v0, v1 + casing, -0.07, 0); b(u0, u1, v1, v1 + casing, -0.07, 0);
    b(u0 - casing - 0.12, u1 + casing + 0.12, v1 + casing, v1 + casing + 0.12, -0.2, 0);                      // cap
    b(u0 - casing - 0.08, u1 + casing + 0.08, v0 - 0.16, v0, -0.2, 0);                                        // sill
    b(u0 - 0.35, u0, v0 - 0.35, v1 + 0.35, t, t + 0.05); b(u1, u1 + 0.35, v0 - 0.35, v1 + 0.35, t, t + 0.05); // inside
    b(u0, u1, v1, v1 + 0.35, t, t + 0.05); b(u0, u1, v0 - 0.35, v0, t, t + 0.05);
    b(u0 - 0.4, u1 + 0.4, v0 - 0.02, v0 + 0.08, t - 0.1, t + 0.25);                                            // stool
    const m = (v0 + v1) / 2, o = { cols: win.cols, rows: win.rows, frame: 0.16, bar: 0.07, depth: 0.11, key: 'trim' };
    sashWindow(tg, G('glass'), w.P, u0 + 0.08, u1 - 0.08, m - 0.06, v1 - 0.08, 0.22, o);                       // upper sash, outside
    sashWindow(tg, G('glass'), w.P, u0 + 0.08, u1 - 0.08, v0 + 0.08, m + 0.06, 0.34, o);
  }
  return holes;
}

// The case round a doorway with a transom: wide flat side boards and frieze under a projecting cap, inside and out.
export function doorCase(G, w, u, t, { half, head, transom, top, cap, side, capOut = 0.3, proud = 0.1 }) {
  const g = G('trim'), b = (u0, u1, v0, v1, w0, w1) => slab(g, { front: 'trim' }, w.P, rect(u0, u1, v0, v1), { w0, w1 });
  for (const s of [-1, 1]) {
    const a = u + s * half, c = u + s * (half + side), e = u + s * (half - 0.14);
    b(Math.min(a, c), Math.max(a, c), 0, top, -proud, 0);
    b(Math.min(a, e), Math.max(a, e), 0, top, -proud + 0.03, t + 0.03);                                       // jambs
    b(Math.min(a, a + s * 0.45), Math.max(a, a + s * 0.45), 0, top + 0.45, t, t + 0.06);                      // inside casing
  }
  b(u - half, u + half, top - 0.14, top, -proud + 0.03, t + 0.03);
  b(u - half, u + half, top, top + 0.45, t, t + 0.06);
  b(u - half - side, u + half + side, top, cap - 0.16, -proud, 0);                                            // frieze
  b(u - half - side - capOut, u + half + side + capOut, cap - 0.16, cap, -0.5, 0);                            // cap
  b(u - half - side - capOut * 0.5, u + half + side + capOut * 0.5, cap - 0.3, cap - 0.16, -0.3, 0);
  b(u - half, u + half, head, transom, 0.02, t);                                                              // transom bar
  slab(g, { front: 'sill' }, w.P, rect(u - half, u + half, -0.16, 0.02), { w0: -0.2, w1: t });
}

// A pair of leaves hung on the jambs, opening in, as one door for the viewer. draw(g, W, H, zIn, s) draws a leaf in local
// coordinates (x from the hinge, y up, the room on the side of zIn); it may return nothing. Several draws = leaf styles,
// shown one at a time with style(name).
export function leafPair(root, M, w, u, { half, head, t, id, draws, route, hit }) {
  const styles = {};
  const leaf = (s) => {
    const Dh = w.T.clone().multiplyScalar(-s), W = half - 0.14 - 0.01, H = head - 0.04;
    const wrap = new THREE.Group(), pivot = new THREE.Group(), Z = Dh.clone().cross(Y).normalize();
    wrap.position.copy(w.P(u + s * (half - 0.14), 0.03, 0.3));
    wrap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Dh, Y, Z));
    wrap.add(pivot); root.add(wrap);
    const zIn = Z.dot(w.N) < 0 ? 1 : -1;
    for (const [name, draw] of Object.entries(draws)) {
      const g = new Geo(); draw(g, W, H, zIn, s);
      const m = g.mesh(M, `${id} leaf ${s} ${name}`);
      m.castShadow = m.receiveShadow = true;
      pivot.add(m); (styles[name] = styles[name] || []).push(m);
    }
    return { pivot, zIn };
  };
  const A = leaf(-1), B = leaf(1), cb = A.pivot.rotation._onChangeCallback;
  A.pivot.rotation._onChange(() => { cb(); B.pivot.rotation.y = -A.pivot.rotation.y; });     // the other leaf goes with it
  return { pivots: [A.pivot, B.pivot], door: { id, pivot: A.pivot, sign: -A.zIn, open: 1.5, route, hit }, style: (n) => { for (const [k, ms] of Object.entries(styles)) for (const m of ms) m.visible = k === n; } };
}

// The roof: two slopes, ridge front to back. top(x): the weather face's height; eave: x of its lower edge. full: the eave
// cornice runs straight across the front (a closed pediment), otherwise it turns the corner a short way (returns). stop: the
// front's verge ends that far either side of the middle, where something else stands on the gable (Salem's hood).
export function gableRoof(G, { LX, LZ, eave, yEave, yRidge, verge, plate, soffit, th = 0.28, full = false, ret = 2.6, rake = 0.95, stop = 0 }) {
  const k = (yRidge - yEave) / eave, A = Math.atan(k), S = Math.sin(A), C = Math.cos(A), top = (x) => yRidge - k * Math.abs(x);
  const g = G('roof'), tr = G('cornice'), z0 = -LZ - verge, z1 = LZ + verge, L = eave / C;
  for (const s of [-1, 1]) {
    const O = V(s * eave, yEave, 0), Su = V(-s * C, S, 0), Dn = V(s * S, C, 0);
    const R = (z, sl, d) => O.clone().add(V(0, 0, z)).addScaledVector(Su, sl).addScaledVector(Dn, d);
    const Lf = L - stop / C;
    for (const [a, b, len] of stop ? [[z0, LZ, L], [LZ, z1, Lf]] : [[z0, z1, L]]) {
      g.quad('roofTop', [R(a, 0, 0), R(b, 0, 0), R(b, len, 0), R(a, len, 0)], [[a, 0], [b, 0], [b, len], [a, len]], Dn);
      g.quad('sheath', [R(a, 0, -th), R(b, 0, -th), R(b, len, -th), R(a, len, -th)], [[a, 0], [b, 0], [b, len], [a, len]], Dn.clone().negate());
    }
    g.quad('roofEdge', [R(z0, 0, -th), R(z1, 0, -th), R(z1, 0, 0), R(z0, 0, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]], Su.clone().negate());
    for (const z of [z0, z1]) {
      const n = V(0, 0, Math.sign(z)), zi = Math.sign(z) * LZ, L1 = z > 0 ? Lf : L;
      g.quad('roofEdge', [R(z, 0, -0.1), R(z, L1, -0.1), R(z, L1, 0), R(z, 0, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]], n);
      // rake: the moulded board at the edge, the slanting soffit behind it, the frieze board on the wall
      const inset = Math.sign(z) * 0.12;
      const bd = (d0, d1, zz0, zz1) => {
        const a = Math.min(zz0, zz1), b = Math.max(zz0, zz1);
        for (const [zz, nn] of [[a, V(0, 0, -1)], [b, V(0, 0, 1)]]) tr.quad('trim', [R(zz, 0.2, d0), R(zz, L1, d0), R(zz, L1, d1), R(zz, 0.2, d1)], [[0, 0], [L1, 0], [L1, 1], [0, 1]], nn);
        tr.quad('trim', [R(a, 0.2, d0), R(b, 0.2, d0), R(b, L1, d0), R(a, L1, d0)], [[0, 0], [0, 1], [L1, 1], [L1, 0]], Dn.clone().negate());
      };
      bd(-0.62, -0.1, z - inset, z - inset * 3);
      bd(-0.8, -th + 0.02, z - inset * 3, zi);
      bd(-rake - 0.6, -0.7, zi + Math.sign(z) * 0.08, zi);
    }
    // eaves: fascia, level soffit, frieze board down the side wall
    const xo = s * (eave - 0.12);
    tr.box('trim', [Math.min(s * LX, xo), soffit, z0 + 0.14], [Math.max(s * LX, xo), soffit + 0.12, z1 - 0.14]);
    tr.box('trim', [Math.min(xo, xo - s * 0.14), soffit, z0 + 0.14], [Math.max(xo, xo - s * 0.14), yEave - 0.08, z1 - 0.14]);
    tr.box('trim', [Math.min(s * LX, s * (LX + 0.08)), soffit - 0.55, -LZ], [Math.max(s * LX, s * (LX + 0.08)), soffit, LZ]);
    if (!full) for (const z of [-1, 1]) {                                                                     // cornice returns
      const a = z * LZ, b = z * (LZ + verge - 0.14), x1 = s * (LX - ret + 0.6);
      tr.box('trim', [Math.min(x1, xo), soffit, Math.min(a, b)], [Math.max(x1, xo), soffit + 0.62, Math.max(a, b)]);
      tr.quad('roofEdge', [V(x1, soffit + 0.64, b), V(xo, soffit + 0.64, b), V(xo, soffit + 0.95, a), V(x1, soffit + 0.95, a)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, 1, z * 0.3));
    }
  }
  if (full) for (const z of [-1, 1]) {                                                                         // a closed pediment
    const a = z * LZ, b = z * (LZ + verge - 0.14), xo = eave - 0.12, q = (p, r) => [Math.min(p, r), Math.max(p, r)];
    const [za, zb] = q(a, b), [zc, zd] = q(a, b - z * 0.45);
    tr.box('trim', [-xo, yEave - 0.5, za], [xo, yEave - 0.08, zb]);
    tr.box('trim', [-xo + 0.3, soffit, zc], [xo - 0.3, yEave - 0.5, zd]);
    tr.quad('roofEdge', [V(-xo, yEave - 0.07, b), V(xo, yEave - 0.07, b), V(xo, yEave + 0.14, a), V(-xo, yEave + 0.14, a)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, 1, z * 0.2));
    tr.box('trim', [-LX, soffit - 0.6, Math.min(a, a + z * 0.07)], [LX, soffit, Math.max(a, a + z * 0.07)]);
  }
  g.box('roofTop', [-0.35, yRidge - 0.16, z0], [0.35, yRidge + 0.07, stop ? LZ : z1]);
  void plate;
  return { top, under: (x) => top(x) - th / C, pitch: k };
}

// A plain pew with a sloped back and shaped ends.
export function churchPew(g, key, x0, x1, z, { seat = 1.45, back = 2.95 } = {}) {       // facing the back wall (-z)
  const end = [[-0.62, 0], [0.62, 0], [0.62, 1.45], [0.5, 1.75], [0.1, 1.72], [-0.36, 1.95], [-0.62, back + 0.12], [-0.8, back + 0.12], [-0.72, 1.4]];
  for (const x of [x0, x1 - 0.12]) slab(g, { front: key }, frameP(V(x, 0, z), V(0, 0, -1), Y, V(1, 0, 0)), end, { w0: 0, w1: 0.12 });
  g.box(key, [x0 + 0.12, seat - 0.1, z - 0.6], [x1 - 0.12, seat, z + 0.6]);
  const xm = (x0 + x1) / 2, w = x1 - x0 - 0.24;
  g.beam(key, V(xm, seat + 0.2, z + 0.62), V(xm, back, z + 0.76), w, 0.07, { up: V(0, 0, 1) });
  g.box(key, [x0 + 0.12, back, z + 0.68], [x1 - 0.12, back + 0.09, z + 0.86]);
  if (w > 7) g.box(key, [xm - 0.05, 0, z - 0.45], [xm + 0.05, seat - 0.1, z + 0.55]);
}

// Ground that follows gAt(x, z): fine squares near the building, wide ones out past the fog.
export function landMesh(M, gAt) {
  const geo = new THREE.PlaneGeometry(2, 2, 120, 120).rotateX(-Math.PI / 2);
  const warp = (v) => Math.sign(v) * (Math.abs(v) <= 0.8 ? Math.abs(v) / 0.8 * 120 : 120 + ((Math.abs(v) - 0.8) / 0.2) ** 2 * 1700);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = warp(pos.getX(i)), z = warp(pos.getZ(i));
    pos.setXYZ(i, x, gAt(x, z), z); uv.setXY(i, x, z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, M.grass);
  m.receiveShadow = true; m.name = 'ground';
  return m;
}

// Painted lettering on a small board: a canvas texture.
export function signTexture(lines, { w = 512, h = 256, bg = '#f4f2ec', ink = '#2a2a2a', font = 'bold 64px Georgia, serif', border = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  if (border) { x.strokeStyle = border; x.lineWidth = 10; x.strokeRect(12, 12, w - 24, h - 24); }
  x.fillStyle = ink; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((s, i) => x.fillText(s, w / 2, h * (i + 0.5 + (lines.length === 1 ? 0 : (0.5 - (i + 0.5) / lines.length) * 0.25 * lines.length)) / lines.length, w - 40));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
