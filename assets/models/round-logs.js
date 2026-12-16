// Round logs, drawn one by one: a little crooked and tapered, cut where a door or a loophole meets them, round poles, and logs
// split in halves. Made for the Rock Creek meeting-house (2026-12-13) and shared since Harman's blockhouse (2026-12-15).
// Material keys used: log1, log2, log3 (a log's round side, picked by makeLog), end (its cut end); halfLog also seat and seatBark.
import { V, Y } from './kit.js';

// One log, a little crooked and tapered: shape(u) gives its centre (v up, w in from the wall's face) and radius at u.
export function makeLog(rand, v, w, r) {
  const a = rand() * 6.3, b = rand() * 6.3, taper = (rand() - 0.5) * 0.0026, wob = 0.022, key = 1 + Math.floor(rand() * 3), off = [rand() * 8, rand() * 1.25], r0 = r * (0.95 + rand() * 0.09);
  return { key, off, at: (u) => ({ v: v + wob * Math.sin(u * 0.31 + a), w: w + wob * 1.4 * Math.sin(u * 0.23 + b), r: r0 * (1 + taper * (u - 12) * 10) }) };
}
// the piece of it from u = a to b, in a wall's frame P(u, v, w), closed at both ends
export function drawLog(g, P, log, a, b, { key = null, ends = ['end', 'end'], n = 12 } = {}) {
  if (b - a < 0.05) return;
  const steps = Math.max(1, Math.ceil((b - a) / 4)), rings = [], O = P(0, 0, 0);
  for (let i = 0; i <= steps; i++) {
    const u = a + (b - a) * i / steps, q = log.at(u), ring = [];
    for (let k = 0; k <= n; k++) {
      const th = (k % n) / n * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      ring.push([P(u, q.v + q.r * s, q.w + q.r * c), P(0, s, c).sub(O), u + log.off[0], k / n * 2.5 + log.off[1]]);
    }
    rings.push([ring, q, u]);
  }
  const kk = key || 'log' + log.key;
  for (let i = 0; i < steps; i++) for (let k = 0; k < n; k++) {
    const [A, B, C, E] = [rings[i][0][k], rings[i + 1][0][k], rings[i + 1][0][k + 1], rings[i][0][k + 1]];
    g.quad(kk, [A[0], B[0], C[0], E[0]], [A, B, C, E].map((q) => [q[2], q[3]]), [A[1], B[1], C[1], E[1]]);
  }
  for (const [e, s] of [[0, -1], [steps, 1]]) {
    const [ring, q, u] = rings[e], nrm = P(s, 0, 0).sub(O);
    for (let k = 1; k < n - 1; k++) g.tri(ends[s < 0 ? 0 : 1], [ring[0][0], ring[k][0], ring[k + 1][0]],
      [0, k, k + 1].map((j) => { const th = j / n * Math.PI * 2; return [0.5 + 0.48 * Math.cos(th), 0.5 + 0.48 * Math.sin(th)]; }), nrm);
    void q; void u;
  }
}
// the stretches of [a, b] left by the holes that a log at height v meets
export function left(a, b, v, r, holes) {
  let segs = [[a, b]];
  for (const [h0, h1, v0, v1] of holes) {
    if (v + r * 0.8 <= v0 || v - r * 0.8 >= v1) continue;
    segs = segs.flatMap(([p, q]) => (h1 <= p || h0 >= q ? [[p, q]] : [[p, h0], [h1, q]].filter(([c, d]) => d - c > 0.05)));
  }
  return segs;
}
// a round pole between two points
export function pole(g, key, p0, p1, r, { r1 = r, n = 8, cap = 'end', off = 0 } = {}) {
  const A = p1.clone().sub(p0), len = A.length(); A.normalize();
  let B = Math.abs(A.y) > 0.9 ? V(1, 0, 0) : Y.clone(); B.addScaledVector(A, -B.dot(A)).normalize();
  const C = A.clone().cross(B), P = (u, v, w) => p0.clone().addScaledVector(A, u).addScaledVector(B, v).addScaledVector(C, w);
  drawLog(g, P, { key: 1, off: [off, 0], at: (u) => ({ v: 0, w: 0, r: r + (r1 - r) * u / len }) }, 0, len, { key, ends: [cap, cap], n });
}
// half a log, its flat split face up, from C along U (a seat, a step)
export function halfLog(g, C, U, len, r, { top = 'seat', bark = 'seatBark', off = 0 } = {}) {
  const W = V(-U.z, 0, U.x), n = 8, at = (u, k) => { const th = Math.PI * k / n; return C.clone().addScaledVector(U, u).addScaledVector(W, Math.cos(th) * r).addScaledVector(Y, -Math.sin(th) * r * 0.82); };
  g.quad(top, [at(0, 0), at(len, 0), at(len, n), at(0, n)], [[off, 0], [off + len, 0], [off + len, 2 * r], [off, 2 * r]], Y);
  for (let k = 0; k < n; k++) {
    const nm = [k, k + 1].map((j) => { const th = Math.PI * j / n; return W.clone().multiplyScalar(Math.cos(th)).addScaledVector(Y, -Math.sin(th)); });
    g.quad(bark, [at(0, k), at(len, k), at(len, k + 1), at(0, k + 1)], [[k * 0.2, off], [k * 0.2, off + len], [k * 0.2 + 0.2, off + len], [k * 0.2 + 0.2, off]], [nm[0], nm[0], nm[1], nm[1]]);
  }
  for (const [u, s] of [[0, -1], [len, 1]]) for (let k = 1; k < n; k++) g.tri('end', [at(u, 0), at(u, k), at(u, k + 1)],
    [0, k, k + 1].map((j) => [0.5 + 0.46 * Math.cos(Math.PI * j / n), 0.5 - 0.4 * Math.sin(Math.PI * j / n)]), U.clone().multiplyScalar(s));
}
