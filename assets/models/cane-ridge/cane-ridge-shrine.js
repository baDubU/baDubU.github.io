// Cane Ridge: the stone "shrine" built round the meeting house (cornerstone "MEETING HOUSE / 1791 / SHRINE / 1954";
// "built from 1954-1957", Christian Standard, 2025; "dedicated as a shrine to Christian unity in 1957", Encyclopedia of
// the Stone-Campbell Movement, 2004, p. 163), and the furnishings of the meeting house as it is today.
//
// No drawings of the shrine were found (none at the Library of Congress; no outline on OpenStreetMap). Everything here
// is read off photographs and the tour videos, scaled from the meeting house, whose size the 1934 survey gives:
//   - Wikimedia Commons, Chris Light (CC BY-SA 4.0): "Meeting Hall P6200018/P6200042/P6200051/P6200056", "Meeting House
//     P6200048"; Jim Tingle (CC BY-SA 4.0): 'Cane Ridge "Shrine", built around Cane Ridge Meeting House, 1954'.
//   - The site's Cane Ridge page: images/Cane_Ridge_08a.jpg (outside), images11/CaneRidgeMuseum04.jpg and 05.jpg (inside).
//   - Scott Harp's tours: original-site/video/02CaneRidge01.mp4 (the windows), 03CaneRidge02.mp4 (the cornerstone),
//     images11/Cane Ridge Meetinghouse 2015.mp4 (a walk round inside). Frames: tools/audit/video/video_frames.py.
// What the photographs show: golden rock-faced stone laid in courses; a grey shingled gable roof with small vents, hipped
// at one end; at the other a lower half-octagon apse with round-headed windows under a stone gable; a gabled porch with
// a round-arched opening in the middle of each long side; two tall windows each side of each porch (eight, each with a
// stained-glass panel among plain turquoise panes, after paintings by W. C. Bower: the site's captions); plain windows in
// the hipped end; inside, a flagstone floor, the stone walls bare, white posts carrying white rafters and a white
// board ceiling that follows the roof. GUESS: every dimension (the aisles round the meeting house, about 11 ft at the
// sides and 14 ft at the ends; the wall and roof heights; the porches and windows), which end the apse is at (east here),
// and the pictures in the glass (drawn as plain colour, not copied).
import * as THREE from 'three';
import { V, Y, slab, rect, frameP, wall, roundArc, archPoly, bench } from '../kit.js';

export const S = {
  floor: -1.25,                        // flagstones, about at grade: the meeting-house doors are two steps up (video)
  x0: -38.3, x1: 38.3, z: 25.9,        // inside faces of the hall
  t: 1.5,                              // stone walls
  base: -1.6,                          // wall bottoms, a little below grade
  eave: 14.5,                          // top of the walls at their outer faces (the roof's underside starts there)
  pitch: 0.8,                          // main roof, about 39 degrees
  over: 0.8, verge: 0.5, th: 0.35,     // eaves overhang, verge, roof thickness
  apse: [[0, -20], [11, -9], [11, 9], [0, 20]],                 // inside faces, from the east wall's inside face
  porch: { half: 8, depth: 7, pitch: 1.0, arch: 4.6, spring: 5.9, door: 2.75, doorTop: 6.75 },
  win: { half: 2.25, v0: 1.25, v1: 9.75, xs: [-28, -15, 15, 28], cols: 4, rows: 7 },
  endWin: { half: 2.0, v0: 1.25, v1: 8.75, zs: [-9, 9], cols: 3, rows: 6 },
  apseWin: { half: 2.0, v0: 1.25, spring: 6.5 },
  posts: [-34.5, -21.5, -8.8, 8.8, 21.5, 34.5],
};
const ridgeY = S.eave + S.pitch * (S.z + S.t);
// the roof's underside over the hall (the ceiling): a plane through the outer faces' tops
export const ceilingAt = (z) => S.eave + S.pitch * (S.z + S.t - Math.abs(z));

// ------------------------------------------------------------------ stained glass: four windows side by side, 4 x 7
// panes of mottled turquoise with a picture panel in the upper middle, each a different set of colours (GUESS: the
// pictures are not copied, only their place and colouring)
function stainedGlass() {
  const W = 1024, H = 512, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pals = [['#c9433c', '#e2b23b', '#3f7d3a', '#5a79c6', '#f0e6d0', '#7a4a2a'], ['#3c8a46', '#9ccf5b', '#7d5a36', '#e9d9b0', '#4d6fb5', '#b8463d'],
    ['#6e4ba0', '#d95f6e', '#f3c54b', '#2f6f8f', '#e8e0c8', '#3f8a52'], ['#b84a2e', '#f0b64a', '#5a8f3a', '#8a5fb0', '#f2e9d4', '#2f5f9a']];
  for (let k = 0; k < 4; k++) {
    const x0 = k * 256;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) {
      const px = x0 + i * 64, py = j * (H / 7);
      const grd = g.createLinearGradient(px, py, px + 64, py + H / 7);
      const l = 62 + r() * 14;
      grd.addColorStop(0, `hsl(${178 + r() * 8}, 78%, ${l - 8}%)`);
      grd.addColorStop(1, `hsl(${182 + r() * 8}, 82%, ${l - 18 - r() * 8}%)`);
      g.fillStyle = grd;
      g.fillRect(px, py, 64, H / 7);
      for (let n = 0; n < 6; n++) {
        g.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.08})`;
        g.beginPath(); g.ellipse(px + r() * 64, py + r() * 73, 4 + r() * 12, 3 + r() * 8, r() * 3, 0, Math.PI * 2); g.fill();
      }
    }
    // the picture panel: columns 2 and 3, from the second row to the middle of the fifth
    const pxa = x0 + 64, pya = H / 7 * 1.05, pw = 128, ph = H / 7 * 3.4;
    g.fillStyle = '#20262a'; g.fillRect(pxa - 3, pya - 3, pw + 6, ph + 6);
    const pal = pals[k];
    g.fillStyle = pal[3]; g.fillRect(pxa, pya, pw, ph * 0.45);
    g.fillStyle = pal[2]; g.fillRect(pxa, pya + ph * 0.6, pw, ph * 0.4);
    for (let n = 0; n < 26; n++) {
      g.fillStyle = pal[Math.floor(r() * pal.length)];
      g.beginPath();
      const cx = pxa + r() * pw, cy = pya + r() * ph;
      for (let q = 0; q < 3 + Math.floor(r() * 3); q++) g.lineTo(cx + (r() - 0.5) * 50, cy + (r() - 0.5) * 60);
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(30,30,30,0.85)'; g.lineWidth = 2; g.stroke();
    }
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 4; g.strokeRect(pxa, pya, pw, ph);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function shrineMaterials(T, std) {
  const sg = stainedGlass();
  return {
    sStone: std({ map: T.ashlarRock, color: 0xe6c08a, roughness: 0.9 }),
    sStoneIn: std({ map: T.ashlarRock, color: 0xd9b27e, roughness: 0.92 }),
    sTrim: std({ color: 0xf2f0ea, roughness: 0.55 }),
    sCeil: std({ map: T.boards, color: 0xf5f3ee, roughness: 0.8 }),
    sRoof: std({ map: T.shingles, color: 0xb2b8be, roughness: 0.92 }),         // pale grey (photographs)
    sFloor: std({ map: T.stone, color: 0xb8b2a8, roughness: 0.95 }),
    sGlassOut: std({ color: 0x33444f, roughness: 0.12, metalness: 0.45 }),
    sGlassIn: std({ map: sg, emissiveMap: sg, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.35 }),
    dGlassIn: std({ color: 0xeaf1f1, emissive: 0xe4eeee, emissiveIntensity: 0.75, roughness: 0.3 }),
    sDoor: std({ map: T.boards, color: 0xf1efe8, roughness: 0.6 }),
    sBench: std({ map: T.timber, color: 0x8a3a44, roughness: 0.6 }),          // maroon benches along the walls (video 02)
    sIron: std({ color: 0x1e1d1c, roughness: 0.5, metalness: 0.5 }),
    sLamp: std({ color: 0xfff4dc, emissive: 0xffe2a8, emissiveIntensity: 1.1, roughness: 0.3 }),
    sVent: std({ color: 0x55585b, roughness: 0.8 }),
  };
}

// a slab from a flat 3D polygon (pts, in order) of thickness th on the side of `up`: the top face gets keys.front
function polySlab(g, keys, pts, up, th) {
  const O = pts[0], A = pts[1].clone().sub(O).normalize();
  let n = pts[1].clone().sub(O).cross(pts[2].clone().sub(O)).normalize();
  if (n.dot(up) < 0) n.negate();
  const B = n.clone().cross(A).normalize();
  const C = n.clone().negate();                        // slab's w runs down: front (w0 = -th) is the upper face
  const P = frameP(O, A, B, C);
  const contour = pts.map((p) => { const d = p.clone().sub(O); return [d.dot(A), d.dot(B)]; });
  // keep the contour counter-clockwise in (A, B)
  let area = 0;
  for (let i = 0; i < contour.length; i++) { const [a, b] = contour[i], [c, d] = contour[(i + 1) % contour.length]; area += a * d - c * b; }
  if (area < 0) contour.reverse();
  slab(g, keys, P, contour, { w0: -th, w1: 0 });
}

// walls along an inner outline (open chain): each segment gets mitred outer ends where it turns, butt ends elsewhere.
// spec(i, L) returns { holes, top, glass } for segment i of length L. Returns the frames for windows.
function wallChain(G, pts, centre, spec, { closed = false } = {}) {
  const n = pts.length, segs = [], out = [];
  const count = closed ? n : n - 1;
  for (let i = 0; i < count; i++) {
    const a = pts[i], b = pts[(i + 1) % n], T = b.clone().sub(a).setY(0), L = T.length();
    T.normalize();
    let N = V(T.z, 0, -T.x);
    if (N.dot(a.clone().add(b).multiplyScalar(0.5).sub(centre)) < 0) N.negate();
    segs.push({ a, b, T, N, L });
  }
  const turn = (s0, s1) => Math.acos(THREE.MathUtils.clamp(s0.T.dot(s1.T), -1, 1));
  segs.forEach((s, i) => {
    const prev = closed || i > 0 ? segs[(i - 1 + count) % count] : null, next = closed || i < count - 1 ? segs[(i + 1) % count] : null;
    const e0 = prev ? S.t * Math.tan(turn(prev, s) / 2) : 0, e1 = next ? S.t * Math.tan(turn(s, next) / 2) : 0;
    const O = s.a.clone().addScaledVector(s.N, S.t).setY(0);
    const sp = spec(i, s.L, s);
    const P = wall(G(sp.key || 'shrineWalls'), { O, T: s.T, N: s.N, t: S.t, v0: S.base, top: sp.top ?? S.eave, outer: [-e0, s.L + e1], inner: [0, s.L],
      holes: sp.holes || [], k: { outer: 'sStone', inner: 'sStoneIn', reveal: 'sStone', top: 'sStone' }, ends: true });   // each a closed block: the corners' meeting faces are inside the stone
    out.push({ P, ...s, sp });
  });
  return out;
}

// ------------------------------------------------------------------ the building. G(name) gives a Geo per part.
// Returns the porch doors (for the viewer), the frames of the long walls, and the places a visitor may stand.
export function buildShrine(G) {
  const doors = [];
  const { x0, x1, z: Z, t } = S;
  const flatTop = S.eave;
  const pp = S.porch;

  // ---- glass in an opening of a wall frame P (outer face w = 0): sash bars, a dark outer face and a lit inner face
  let sgIndex = 0;
  const glaze = (P, N, poly, inner, uvq, bars) => {
    G('shrineGlass').face('sGlassOut', poly, [], (q) => P(q[0], q[1], 0.55), N);
    G('shrineGlass').face(inner, poly, [], (q) => P(q[0], q[1], 0.62), N.clone().negate(), uvq);
    for (const b of bars) slab(G('shrineTrim'), { front: 'sTrim' }, P, b, { w0: 0.5, w1: 0.68 });
  };
  const sash = (P, N, u0, u1, v0, v1, cols, rows, inner, stained) => {
    const k = sgIndex++ % 4;
    const uvq = stained ? (q) => [(k + (q[0] - u0) / (u1 - u0)) / 4, (q[1] - v0) / (v1 - v0)] : (q) => q;
    const fr = 0.2, bar = 0.07, bars = [rect(u0, u0 + fr, v0, v1), rect(u1 - fr, u1, v0, v1), rect(u0 + fr, u1 - fr, v0, v0 + fr), rect(u0 + fr, u1 - fr, v1 - fr, v1)];
    for (let c = 1; c < cols; c++) { const u = u0 + fr + (u1 - u0 - 2 * fr) * c / cols; bars.push(rect(u - bar / 2, u + bar / 2, v0 + fr, v1 - fr)); }
    for (let r = 1; r < rows; r++) { const v = v0 + fr + (v1 - v0 - 2 * fr) * r / rows; bars.push(rect(u0 + fr, u1 - fr, v - bar / 2, v + bar / 2)); }
    glaze(P, N, rect(u0 + fr, u1 - fr, v0 + fr, v1 - fr), inner, uvq, bars);
    slab(G('shrineTrim'), { front: 'sTrim' }, P, rect(u0 - 0.25, u1 + 0.25, v0 - 0.35, v0), { w0: -0.25, w1: 0 });      // stone-coloured sill: trim
  };

  // ---- the hall's four walls (inside outline, counter-clockwise from the south-west corner)
  const hall = [V(x0, 0, Z), V(x1, 0, Z), V(x1, 0, -Z), V(x0, 0, -Z)];
  const W = S.win, E = S.endWin;
  const walls = wallChain(G, hall, V(0, 0, 0), (i, L, s) => {
    if (i === 0 || i === 2) {                          // long sides: four windows and the porch door
      const ux = (x) => (i === 0 ? x - x0 : x1 - x);
      const holes = W.xs.map((x) => rect(ux(x) - W.half, ux(x) + W.half, W.v0, W.v1));
      holes.push(rect(ux(0) - pp.door, ux(0) + pp.door, S.floor, pp.doorTop));
      return { holes };
    }
    if (i === 1) {                                     // east: the stone gable, open below to the apse
      return { top: [[-t, S.eave], [Z, ridgeY], [2 * Z + t, S.eave]], holes: [rect(Z - 20, Z + 20, S.floor, S.eave - 1.6)] };
    }
    const uz = (z) => z + Z;                           // west, the hipped end: two plain windows
    return { holes: E.zs.map((z) => rect(uz(z) - E.half, uz(z) + E.half, E.v0, E.v1)) };
  }, { closed: true });
  for (const w of walls) {
    const sp = w.sp;
    for (const h of sp.holes || []) {
      const [u0, , v0] = [h[0][0], h[1][0], h[0][1]], u1 = h[1][0], v1 = h[2][1];
      if (v1 - v0 > 12) continue;                      // the apse opening
      if (v0 <= S.floor + 0.01) continue;              // the porch doors (below)
      const long = Math.abs(w.T.x) > 0.5;
      if (long) sash(w.P, w.N, u0, u1, v0, v1, W.cols, W.rows, 'sGlassIn', true);
      else sash(w.P, w.N, u0, u1, v0, v1, E.cols, E.rows, 'dGlassIn', false);
    }
  }
  // the east gable's top: its rake follows the roof (wall() drew it); the opening to the apse has a stone lintel (it is
  // the wall above the hole)

  // ---- the apse: a half octagon east of the hall, with a round-headed window in each face
  const AX0 = x1;
  const apsePts = S.apse.map(([dx, z]) => V(AX0 + dx, 0, z));
  const apseC = V(AX0 + 4, 0, 0);
  const apseWalls = wallChain(G, apsePts, apseC, (i, L) => {
    const A = S.apseWin, uc = L / 2;
    const arc = roundArc(A.half, A.spring, 14);
    const poly = archPoly(arc, A.half, A.v0).map(([u, v]) => [u + uc, v]);
    return { holes: [poly], arch: poly };
  });
  for (const w of apseWalls) {
    const poly = w.sp.arch;
    G('shrineGlass').face('sGlassOut', poly, [], (q) => w.P(q[0], q[1], 0.55), w.N);
    G('shrineGlass').face('dGlassIn', poly, [], (q) => w.P(q[0], q[1], 0.62), w.N.clone().negate());
    const uc = w.L / 2, A = S.apseWin;
    const bars = [rect(uc - 0.04, uc + 0.04, A.v0, A.spring + A.half - 0.1)];
    for (let v = A.v0 + 1.3; v < A.spring; v += 1.3) bars.push(rect(uc - A.half + 0.05, uc + A.half - 0.05, v - 0.035, v + 0.035));
    for (const b of bars) slab(G('shrineTrim'), { front: 'sTrim' }, w.P, b, { w0: 0.5, w1: 0.68 });
  }

  // ---- porches, one in the middle of each long side: a gabled stone porch with a round-arched opening
  for (const sz of [1, -1]) {
    const zi = sz * (Z + t), zf = sz * (Z + t + pp.depth - t);   // porch inside: from the hall's outer face to the front wall's inside
    const h = pp.half - t;
    const chain = [V(-h, 0, zi), V(-h, 0, zf), V(h, 0, zf), V(h, 0, zi)];
    if (sz < 0) chain.reverse();
    const pw = wallChain(G, chain, V(0, 0, (zi + zf) / 2), (i, L) => {
      if (i !== 1) return {};
      const gable = [[-t, S.eave], [L / 2, S.eave + pp.pitch * pp.half], [L + t, S.eave]];
      const arc = roundArc(pp.arch, pp.spring, 18);
      return { top: gable, holes: [archPoly(arc, pp.arch, S.floor).map(([u, v]) => [u + L / 2, v])] };
    });
    // floor and a flat ceiling inside the porch
    slab(G('shrineFloor'), { front: 'sFloor', back: 'sFloor', side: 'sFloor' }, frameP(V(0, 0, 0), V(1, 0, 0), V(0, 0, 1), Y),
      rect(-h, h, Math.min(zi, zf + sz * t), Math.max(zi, zf + sz * t)), { w0: S.floor - 0.3, w1: S.floor });
    slab(G('shrineCeil'), { front: 'sCeil', back: 'sCeil' }, frameP(V(0, 0, 0), V(1, 0, 0), V(0, 0, 1), Y),
      rect(-h, h, Math.min(zi, zf), Math.max(zi, zf)), { w0: 10.2, w1: 10.35 });
    // roof: two planes rising to a ridge over the porch's middle, running back into the main roof
    const zo = sz * (Z + t + pp.depth + 0.4), ry = S.eave + pp.pitch * pp.half;
    const zv = sz * (Z + t - (ry - S.eave) / S.pitch);                 // where the porch ridge meets the main roof
    for (const sx of [-1, 1]) {
      const xe = sx * (pp.half + 0.5), ye = S.eave - 0.5 * pp.pitch;
      const zb = sz * (Z + t + (S.eave - ye) / S.pitch);              // the valley's foot, under the main eaves
      polySlab(G('shrineRoof'), { front: 'sRoof', back: 'sCeil', side: 'sTrim' }, [V(xe, ye, zo), V(xe, ye, zb), V(0, ry, zv), V(0, ry, zo)], Y, S.th);
    }
    const zc = zv + sz * 1.2;                            // the cap stops short of the main roof
    G('shrineRoof').box('sRoof', [-0.3, ry + 0.2, Math.min(zc, zo)], [0.3, ry + 0.55, Math.max(zc, zo)]);
    // the door in the hall's wall, behind the arch: a white panelled door, opened inward (viewer door)
    const wz = sz * Z;                                   // hall wall inside face
    doors.push({ id: sz > 0 ? 'porchS' : 'porchN', hingeAt: V(-pp.door, S.floor, wz), along: V(1, 0, 0), into: V(0, 0, -sz), w: 2 * pp.door, h: pp.doorTop - S.floor,
      route: { out: [0, S.floor, sz * (Z + t + pp.depth + 7)], mid: [0, S.floor, sz * (Z + t / 2)], in: [0, S.floor, sz * (Z - 4)] } });
  }

  // ---- the roof: hipped at the west end, a gable at the east over the apse; the apse's own roof leans on the gable
  const ye = S.eave - S.over * S.pitch, ze = Z + t + S.over, xw = x0 - t - S.over, xg = x1 + t + S.verge;
  const xr = xw + (ze);                                 // where the hips meet the ridge (equal pitches)
  const RK = { front: 'sRoof', back: 'sCeil', side: 'sTrim' };
  for (const sz of [1, -1]) polySlab(G('shrineRoof'), RK, [V(xw, ye, sz * ze), V(xg, ye, sz * ze), V(xg, ridgeY, 0), V(xr, ridgeY, 0)], Y, S.th);
  polySlab(G('shrineRoof'), RK, [V(xw, ye, ze), V(xr, ridgeY, 0), V(xw, ye, -ze)], Y, S.th);
  G('shrineRoof').box('sRoof', [xr, ridgeY + S.th * 1.28 - 0.05, -0.35], [xg, ridgeY + S.th * 1.28 + 0.3, 0.35]);   // ridge cap
  // small round-topped vents in the roof, three each side (photographs)
  for (const sz of [1, -1]) for (const x of [-4, 12, 28]) {
    const zc = sz * 14, yc = ceilingAt(zc) + S.th * 1.28;
    // a half cylinder lying down the slope, its round face to the eaves
    const m = new THREE.Matrix4().makeRotationZ(Math.PI / 2).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).setPosition(x, yc - 0.2, zc);
    G('shrineRoof').addBuffer('sVent', new THREE.CylinderGeometry(0.9, 0.9, 2.2, 12, 1, false, 0, Math.PI), m);
  }
  // the apse roof: a half pyramid from the apse's eaves to a point on the gable
  {
    const out = [];
    const oPts = apseWalls.map((w) => w.a.clone().addScaledVector(w.N, t + S.over)).concat([apseWalls[apseWalls.length - 1].b.clone().addScaledVector(apseWalls[apseWalls.length - 1].N, t + S.over)]);
    // the middle corners: mitre the offsets of neighbouring faces
    for (let i = 0; i < apsePts.length; i++) {
      if (i === 0 || i === apsePts.length - 1) { const p = oPts[i]; p.x = x1 + t; out.push(p); continue; }
      const a = apseWalls[i - 1], b = apseWalls[i];
      const mN = a.N.clone().add(b.N).normalize(), k = (t + S.over) / mN.dot(a.N);
      out.push(apsePts[i].clone().addScaledVector(mN, k));
    }
    const apex = V(x1 + t, S.eave + S.pitch * (S.apse[1][0] + t), 0);
    for (const p of out) p.y = ye;
    for (let i = 0; i < out.length - 1; i++) polySlab(G('shrineRoof'), RK, [out[i], out[i + 1], apex], Y, S.th);
  }

  // ---- inside: flagstone floor, white posts, rafters with curved braces, and a white board along the wall tops
  const F = frameP(V(0, 0, 0), V(1, 0, 0), V(0, 0, 1), Y);
  slab(G('shrineFloor'), { front: 'sFloor', back: 'sFloor', side: 'sFloor' }, F, rect(x0, x1 + 0.5, -Z, Z), { w0: S.floor - 0.3, w1: S.floor });
  slab(G('shrineFloor'), { front: 'sFloor', back: 'sFloor', side: 'sFloor' }, F, apsePts.map((p) => [p.x, p.z]), { w0: S.floor - 0.3, w1: S.floor });
  const tr = G('shrineFrame');
  for (const sz of [1, -1]) {
    tr.box('sTrim', [x0, ceilingAt(Z) - 1.5, sz > 0 ? Z - 0.45 : -Z], [x1, ceilingAt(Z) + 0.1, sz > 0 ? Z : -Z + 0.45]);   // wall plate
    for (const x of S.posts) {
      const zi = sz * (Z - 0.7);
      // the post (stays with Roof off) and a lantern on it (video 02 at 13:05: black lanterns with lit glass)
      G('shrineTrim').box('sTrim', [x - 0.4, S.floor, Math.min(zi, sz * Z)], [x + 0.4, S.eave - 0.1, Math.max(zi, sz * Z)]);   // up to the plate
      const zl = sz * (Z - 0.95);
      G('shrineTrim').box('sIron', [x - 0.28, 7.0, zl - 0.28], [x + 0.28, 7.15, zl + 0.28]);
      G('shrineTrim').box('sLamp', [x - 0.22, 7.15, zl - 0.22], [x + 0.22, 7.95, zl + 0.22]);
      G('shrineTrim').box('sIron', [x - 0.3, 7.95, zl - 0.3], [x + 0.3, 8.1, zl + 0.3]);
      G('shrineTrim').box('sIron', [x - 0.05, 7.4, Math.min(zl, zi)], [x + 0.05, 7.5, Math.max(zl, zi)]);
      // the rafter, just under the ceiling, to the ridge (or, under the hipped end, to where the hip comes down)
      const hipY = S.eave + S.pitch * (x - (x0 - t));
      const zTop = hipY < ridgeY ? Math.max(0, Z + t - (hipY - S.eave) / S.pitch) : 0;
      const r0 = V(x, ceilingAt(Z - 0.5) - 0.45, sz * (Z - 0.5)), r1 = V(x, ceilingAt(zTop) - 0.5, sz * zTop);
      tr.beam('sTrim', r0, r1, 0.5, 0.7, { up: V(0, 1, sz * S.pitch).normalize() });
      // a curved brace from the post into the rafter
      const pts = [];
      for (let k = 0; k <= 4; k++) {
        const yTop = Math.min(ceilingAt(Z - 4.6), hipY) - 0.6;
        const a = (k / 4) * Math.PI / 2, zz = Z - 0.4 - 4.2 * (1 - Math.cos(a)), yy = 10.3 + (yTop - 10.3) * Math.sin(a);
        pts.push(V(x, yy, sz * zz));
      }
      for (let k = 0; k < 4; k++) tr.beam('sTrim', pts[k], pts[k + 1], 0.45, 0.45, { up: V(1, 0, 0) });
    }
  }
  tr.box('sTrim', [x0, ceilingAt(Z) - 1.5, -Z], [x0 + 0.45, ceilingAt(Z) + 0.1, Z]);        // west wall plate
  for (const w of apseWalls) {                                                                 // plates round the apse
    const a = w.a.clone().addScaledVector(w.N, -0.22), b = w.b.clone().addScaledVector(w.N, -0.22);
    tr.beam('sTrim', a.setY(15.1), b.setY(15.1), 0.45, 1.6, { up: Y });
  }

  // benches along the long walls under the windows (video 02, 1:00-8:30: a long maroon bench against the wall); places GUESS
  for (const sz of [1, -1]) for (const x of W.xs) bench(G('shrineTrim'), 'sBench', V(x, S.floor, sz * (Z - 1.05)), V(0, 0, -sz), 7.5);

  // where a visitor may stand: the hall (round the meeting house), the apse, the porches
  const inHall = (x, z) => x > x0 + 0.5 && x < x1 + 0.5 && Math.abs(z) < Z - 0.5;
  const inApse = (x, z) => x >= x1 && x < x1 + 10.4 && Math.abs(z) < 19.4 - (x - x1) * (11 / 11);
  const inPorch = (x, z) => Math.abs(x) < pp.half - t - 0.4 && Math.abs(z) >= Z - 0.6 && Math.abs(z) < Z + pp.depth - 0.4;
  return { doors, walls, stand: (x, z) => inHall(x, z) || inApse(x, z) || inPorch(x, z) };
}
