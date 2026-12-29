// Cane Ridge: the stone "shrine" built round the meeting house (cornerstone "MEETING HOUSE / 1791 / SHRINE / 1954";
// "built from 1954-1957", Christian Standard, 2025; "dedicated as a shrine to Christian unity in 1957", Encyclopedia of
// the Stone-Campbell Movement, 2004, p. 163), and the furnishings of the meeting house as it is today.
//
// No drawings of the shrine were found (none at the Library of Congress; no outline on OpenStreetMap). Its shape is fitted to
// four photographs together (planning/3d-models/cane-ridge/measure_photos.py, 2026-12-28; typical error 0.2 per cent of the
// picture); the size rests on one number, the length (GUESS, 79.6 ft outside), which makes the porch's door leaves 7.2 to 7.4 ft high:
//   - Wikimedia Commons, Chris Light (CC BY-SA 4.0): "Meeting Hall P6200018/P6200042/P6200051/P6200056", "Meeting House
//     P6200048"; Jim Tingle (CC BY-SA 4.0): 'Cane Ridge "Shrine", built around Cane Ridge Meeting House, 1954' (both ends).
//   - The site's Cane Ridge page: images/Cane_Ridge_08a.jpg (outside), images11/CaneRidgeMuseum04.jpg and 05.jpg (inside).
//   - Scott Harp's tours: original-site/video/02CaneRidge01.mp4 (the windows), 03CaneRidge02.mp4 (the cornerstone),
//     images11/Cane Ridge Meetinghouse 2015.mp4 (a walk round inside). Frames: tools/audit/video/video_frames.py.
// What the photographs show: golden rock-faced stone laid in courses; a pale grey slate roof with three round-topped vents each
// side; a stone gable at BOTH ends, each with a lower half-octagon apse against it (until 2026-12-28 the west end was wrongly
// hipped: in P6200048 the far gable's rake, seen slantwise, looks like a hip); round-headed windows in the apse's three outer faces
// and a plain window each side of it; a gabled porch with a round-arched opening in the middle of each long side; two tall
// windows each side of each porch (eight, each with a stained-glass panel among plain turquoise panes, after paintings by W. C.
// Bower: the site's captions); inside, a flagstone floor, the stone walls bare, a round arch through each gable wall to its apse,
// white posts carrying white rafters and lengthwise purlins, and a white ceiling that follows the roof. GUESS: the overall size,
// the inside of the apses, and the pictures in the glass (drawn as plain colour, not copied).
import * as THREE from 'three';
import { V, Y, slab, rect, frameP, wall, roundArc, archPoly, bench } from '../kit.js';

export const S = {
  floor: -1.25,                        // flagstones, about at grade: the meeting-house doors are two steps up (video)
  x0: -38.3, x1: 38.3, z: 27.4,        // inside faces of the hall (length: GUESS, sets the size; width fitted, 57.8 ft outside)
  t: 1.5,                              // stone walls
  base: -1.6,                          // wall bottoms, a little below grade
  eave: 15.2,                          // top of the walls at their outer faces (the roof's underside starts there)
  pitch: 0.79,                         // main roof, about 38 degrees (fitted; the apses' and porches' roofs the same within 0.02)
  over: 1.36, verge: 0.54, th: 0.35,   // eaves overhang, verge, roof thickness
  // inside corners of an apse, dx from the gable wall's inside face (its first corner is at the gable's outer face): fitted,
  // a half octagon 31.4 ft across and 15.3 ft deep outside, its faces 11.9 to 13.8 ft
  apse: [[1.5, -14.2], [6.45, -14.2], [15.31, -5.31], [15.31, 5.31], [6.45, 14.2], [1.5, 14.2]],
  apseEave: 16.2, apseApex: 28.45,     // underside of its roof, at the walls' outer faces and against the gable
  arch: { half: 8.7, spring: 6.7 },    // the round arch from the hall into each apse (panorama CaneRidgeMuseum04)
  porch: { half: 10.7, depth: 4.28, eave: 12.1, pitch: 0.77, over: 0.84, arch: 4.93, spring: 5.06, door: 2.75, doorTop: 6.75 },
  win: { half: 2.25, v0: 1.25, v1: 9.9, xs: [-30.8, -18.3, 18.3, 30.8], cols: 4, rows: 7 },
  endWin: { half: 2.2, v0: 1.1, v1: 10.6, zs: [-21.9, 21.9], cols: 3, rows: 6 },
  apseWin: { half: 2.25, v0: 1.5, spring: 8.9 },
  posts: [-21.5, -8.8, 8.8, 21.5],     // none in the corners: the gable walls carry the ends (panorama 04, video 2015 at 2:34)
  vents: { xs: [-25.4, 0, 25.4], y: 27.4, half: 2.1, h: 1.85 },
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

// slates: a pale grey, some greener, some purplish, two courses of 8 in. to a 4 ft tile (photographs P6200048 and P6200051)
function drawSlate(ctx, W, H, seed, { rng, hsl, blotches }) {
  const r = rng(seed), courses = 4, ch = H / courses;
  ctx.fillStyle = '#4b4b4c'; ctx.fillRect(0, 0, W, H);
  for (let c = 0; c < courses; c++) {
    const n = 5, off = (c % 2) * 0.5 + (r() - 0.5) * 0.2;
    for (let i = 0; i < n; i++) {
      const x = ((i + off) / n) * W, w = W / n, k = r(), l = 51 + (r() - 0.5) * 13, drop = r() * ch * 0.05;
      const [h, s] = k < 0.25 ? [330 + r() * 30, 5] : k < 0.4 ? [110 + r() * 40, 4] : [40 + r() * 30, 4];
      const col = hsl(h, s, l);
      for (const dx of [0, -W]) {
        ctx.fillStyle = col; ctx.fillRect(x + dx + 1.2, c * ch, w - 2.4, ch - 2.5 - drop);
        ctx.fillStyle = 'rgba(40,42,48,.55)'; ctx.fillRect(x + dx + 1.2, c * ch + ch - 4 - drop, w - 2.4, 2.5);
      }
    }
  }
  blotches(ctx, W, H, r, 26, 15, 70, 'rgba(60,62,66,A)', 0.03, 0.09);
}
// white-painted boards: wide, with thin grey joints (the ceiling in panorama 04; the porch doors)
function drawWhiteBoards(ctx, W, H, seed, { rng, hsl }) {
  const r = rng(seed), n = 3;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = hsl(45, 8, 93 + r() * 3); ctx.fillRect(i * W / n, 0, W / n + 1, H);
    ctx.fillStyle = 'rgba(110,110,108,.55)'; ctx.fillRect(i * W / n, 0, 2, H);
  }
}

export function shrineMaterials(T, std) {
  T.add('shrineSlate', [640, 426, (c, w, h, s) => drawSlate(c, w, h, s, T.helpers), [4, 2.66], 61, { relief: [1.1, 0.2] }]);
  T.add('shrineWhite', [384, 256, (c, w, h, s) => drawWhiteBoards(c, w, h, s, T.helpers), [4, 4], 62, { relief: [0.4, 0.1] }]);
  const sg = stainedGlass();
  return {
    sStone: std({ map: T.ashlarRock, color: 0xe6c08a, roughness: 0.9 }),
    sStoneIn: std({ map: T.ashlarRock, color: 0xd9b27e, roughness: 0.92 }),
    sTrim: std({ color: 0xf2f0ea, roughness: 0.55 }),
    sCeil: std({ map: T.shrineWhite, color: 0xf5f3ee, roughness: 0.8 }),
    sRoof: std({ map: T.shrineSlate, roughness: 0.85 }),                       // pale grey slate (photographs)
    sFloor: std({ map: T.stone, color: 0xb8b2a8, roughness: 0.95 }),
    sGlassOut: std({ color: 0x33444f, roughness: 0.12, metalness: 0.45 }),
    sGlassIn: std({ map: sg, emissiveMap: sg, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.35 }),
    dGlassIn: std({ color: 0xeaf1f1, emissive: 0xe4eeee, emissiveIntensity: 0.75, roughness: 0.3 }),
    sDoor: std({ map: T.shrineWhite, color: 0xf1efe8, roughness: 0.6 }),
    sBench: std({ map: T.timber, color: 0x8a3a44, roughness: 0.6 }),          // maroon benches along the walls (video 02)
    sIron: std({ color: 0x1e1d1c, roughness: 0.5, metalness: 0.5 }),
    sLamp: std({ color: 0xfff4dc, emissive: 0xffe2a8, emissiveIntensity: 1.1, roughness: 0.3 }),
    sVent: std({ color: 0xa9b1b3, roughness: 0.7 }),                            // lead hoods
    sLouvre: std({ color: 0x26332f, roughness: 0.8 }),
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
    const P = wall(G(sp.key || 'shrineWalls'), { O, T: s.T, N: s.N, t: S.t, v0: S.base, top: sp.top ?? sp.level ?? S.eave, outer: [-e0, s.L + e1], inner: [0, s.L],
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
    // both ends: a stone gable, a round arch through it to the apse, and a plain window each side of the arch
    const arc = roundArc(S.arch.half, S.arch.spring, 24);
    return { top: [[-t, S.eave], [Z, ridgeY], [2 * Z + t, S.eave]],
      holes: [archPoly(arc, S.arch.half, S.floor).map(([u, v]) => [u + Z, v]), ...E.zs.map((z) => rect(z + Z - E.half, z + Z + E.half, E.v0, E.v1))] };
  }, { closed: true });
  for (const w of walls) {
    const sp = w.sp;
    for (const h of sp.holes || []) {
      const [u0, , v0] = [h[0][0], h[1][0], h[0][1]], u1 = h[1][0], v1 = h[2][1];
      if (v0 <= S.floor + 0.01) continue;              // the porch doors (below) and the arches to the apses
      const long = Math.abs(w.T.x) > 0.5;
      if (long) sash(w.P, w.N, u0, u1, v0, v1, W.cols, W.rows, 'sGlassIn', true);
      else sash(w.P, w.N, u0, u1, v0, v1, E.cols, E.rows, 'dGlassIn', false);
    }
  }

  // ---- an apse at each end: a half octagon against the gable, with a round-headed window in each of its three outer faces
  const apses = [1, -1].map((sx) => {
    const pts = S.apse.map(([dx, z]) => V(sx * (x1 + dx), 0, z));
    const ws = wallChain(G, pts, V(sx * (x1 + 6), 0, 0), (i, L) => {
      if (i === 0 || i === 4) return { level: S.apseEave };   // the short side walls are blank
      const A = S.apseWin, poly = archPoly(roundArc(A.half, A.spring, 14), A.half, A.v0).map(([u, v]) => [u + L / 2, v]);
      return { level: S.apseEave, holes: [poly], arch: poly };
    });
    return { sx, pts, ws };
  });
  for (const w of apses.flatMap((a) => a.ws)) {
    const poly = w.sp.arch;
    if (!poly) continue;
    G('shrineGlass').face('sGlassOut', poly, [], (q) => w.P(q[0], q[1], 0.55), w.N);
    G('shrineGlass').face('dGlassIn', poly, [], (q) => w.P(q[0], q[1], 0.62), w.N.clone().negate());
    const uc = w.L / 2, A = S.apseWin, h = A.half - 0.05, b = 0.035, r = A.half * 0.5;
    const bars = [-0.5, 0, 0.5].map((k) => rect(uc + k * A.half - b, uc + k * A.half + b, A.v0, A.spring));
    for (let k = 1; k <= 6; k++) { const v = A.v0 + (A.spring - A.v0) * k / 6; bars.push(rect(uc - h, uc + h, v - b, v + b)); }
    const ring = (R0, R1, base) => {                         // a half ring of trim: the frame's head, and the fan's inner arc
      const o = roundArc(R1, base, 14).map(([u, v]) => [u + uc, v]), i = roundArc(R0, base, 14).map(([u, v]) => [u + uc, v]);
      return o.concat(i.reverse());
    };
    bars.push(ring(A.half - 0.2, A.half - 0.002, A.spring), ring(r - 0.05, r + 0.05, A.spring));
    bars.push(rect(uc - A.half + 0.002, uc - A.half + 0.2, A.v0, A.spring), rect(uc + A.half - 0.2, uc + A.half - 0.002, A.v0, A.spring));
    for (const a of [Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4]) {   // the fan's spokes
      const [c, s] = [Math.cos(a), Math.sin(a)], R = A.half - 0.1;
      bars.push([[uc + r * c + b * s, A.spring + r * s - b * c], [uc + R * c + b * s, A.spring + R * s - b * c], [uc + R * c - b * s, A.spring + R * s + b * c], [uc + r * c - b * s, A.spring + r * s + b * c]]);
    }
    for (const p of bars) slab(G('shrineTrim'), { front: 'sTrim' }, w.P, p, { w0: 0.5, w1: 0.68 });
    slab(G('shrineTrim'), { front: 'sTrim' }, w.P, rect(uc - A.half - 0.25, uc + A.half + 0.25, A.v0 - 0.4, A.v0), { w0: -0.25, w1: 0 });
  }

  // ---- porches, one in the middle of each long side: a gabled stone porch with a round-arched opening
  for (const sz of [1, -1]) {
    const zi = sz * (Z + t), zf = sz * (Z + t + pp.depth - t);   // porch inside: from the hall's outer face to the front wall's inside
    const h = pp.half - t;
    const chain = [V(-h, 0, zi), V(-h, 0, zf), V(h, 0, zf), V(h, 0, zi)];
    if (sz < 0) chain.reverse();
    const pw = wallChain(G, chain, V(0, 0, (zi + zf) / 2), (i, L) => {
      if (i !== 1) return { level: pp.eave };
      const gable = [[-t, pp.eave], [L / 2, pp.eave + pp.pitch * pp.half], [L + t, pp.eave]];
      const arc = roundArc(pp.arch, pp.spring, 18);
      return { top: gable, holes: [archPoly(arc, pp.arch, S.floor).map(([u, v]) => [u + L / 2, v])] };
    });
    // floor and a flat ceiling inside the porch
    slab(G('shrineFloor'), { front: 'sFloor', back: 'sFloor', side: 'sFloor' }, frameP(V(0, 0, 0), V(1, 0, 0), V(0, 0, 1), Y),
      rect(-h, h, Math.min(zi, zf + sz * t), Math.max(zi, zf + sz * t)), { w0: S.floor - 0.3, w1: S.floor });
    slab(G('shrineCeil'), { front: 'sCeil', back: 'sCeil' }, frameP(V(0, 0, 0), V(1, 0, 0), V(0, 0, 1), Y),
      rect(-h, h, Math.min(zi, zf), Math.max(zi, zf)), { w0: 10.6, w1: 10.75 });
    // roof: two planes rising to a ridge over the porch's middle. Their eaves are lower than the hall's, so each stops at the
    // hall's wall below and runs back over the main roof above
    const zo = sz * (Z + t + pp.depth + 0.4), ry = pp.eave + pp.pitch * pp.half, zw = sz * (Z + t);
    const ye = S.eave - S.over * S.pitch, xe = pp.half - (ye - pp.eave) / pp.pitch;      // where it passes the hall's eaves
    const zv = sz * (Z + t - (ry - S.eave) / S.pitch);                 // where the porch ridge meets the main roof
    for (const sx of [-1, 1]) {
      const xt = sx * (pp.half + pp.over), yt = pp.eave - pp.over * pp.pitch;
      polySlab(G('shrineRoof'), { front: 'sRoof', back: 'sCeil', side: 'sTrim' },
        [V(xt, yt, zo), V(xt, yt, zw), V(sx * xe, ye, zw), V(sx * xe, ye, sz * (Z + t + S.over)), V(0, ry, zv), V(0, ry, zo)], Y, S.th);
    }
    const zc = zv + sz * 1.2;                            // the cap stops short of the main roof
    G('shrineRoof').box('sRoof', [-0.3, ry + 0.2, Math.min(zc, zo)], [0.3, ry + 0.55, Math.max(zc, zo)]);
    // the door in the hall's wall, behind the arch: a white panelled door, opened inward (viewer door)
    const wz = sz * Z;                                   // hall wall inside face
    doors.push({ id: sz > 0 ? 'porchS' : 'porchN', hingeAt: V(-pp.door, S.floor, wz), along: V(1, 0, 0), into: V(0, 0, -sz), w: 2 * pp.door, h: pp.doorTop - S.floor,
      route: { out: [0, S.floor, sz * (Z + t + pp.depth + 7)], mid: [0, S.floor, sz * (Z + t / 2)], in: [0, S.floor, sz * (Z - 4)] } });
  }

  // ---- the roof: one plane each side from gable to gable; each apse's own roof, a half pyramid, leans on its gable
  const ye = S.eave - S.over * S.pitch, ze = Z + t + S.over, xg = x1 + t + S.verge;
  const RK = { front: 'sRoof', back: 'sCeil', side: 'sTrim' };
  for (const sz of [1, -1]) polySlab(G('shrineRoof'), RK, [V(-xg, ye, sz * ze), V(xg, ye, sz * ze), V(xg, ridgeY, 0), V(-xg, ridgeY, 0)], Y, S.th);
  G('shrineRoof').box('sRoof', [-xg, ridgeY + S.th * 1.28 - 0.05, -0.35], [xg, ridgeY + S.th * 1.28 + 0.12, 0.35]);   // ridge
  // round-topped vents, three each side, evenly spaced about the porch: a lead hood running back into the slope, louvres in front
  for (const sz of [1, -1]) for (const x of S.vents.xs) {
    const { y, half, h } = S.vents;
    const zf = sz * (Z + t - (y - S.th * 1.28 - S.eave) / S.pitch);     // its foot on the slates
    const N = V(0, 0, sz), P = frameP(V(x, y, zf), V(1, 0, 0), Y, N), Pin = frameP(V(x, y, zf), V(1, 0, 0), Y, N.clone().negate());
    // the hood: each line of its curve runs back level until it is just inside the slates (and so never shows in the ceiling)
    const arc = roundArc(1, 0, 18).map(([u, v]) => [u * half, v * h]), pos = [], nor = [];
    const back = ([u, v]) => P(u, v, -v / S.pitch - 0.1), nrm = ([u, v]) => V(u / half ** 2, v / h ** 2, 0).normalize();
    for (let k = 0; k < arc.length - 1; k++) {
      const a = arc[k], b = arc[k + 1], q = [P(...a, 0), P(...b, 0), back(b), back(a)], n = [nrm(a), nrm(b), nrm(b), nrm(a)];
      const out = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).dot(n[0]) > 0;
      for (const e of out ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(...q[e].toArray()); nor.push(...n[e].toArray()); }
    }
    const hood = new THREE.BufferGeometry();
    hood.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    hood.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    G('shrineRoof').addBuffer('sVent', hood);
    G('shrineRoof').face('sVent', arc, [], (q) => P(q[0], q[1], 0), N);
    const face = roundArc(1, 0, 18).map(([u, v]) => [u * (half - 0.22), 0.06 + v * (h - 0.24)]);
    G('shrineRoof').face('sLouvre', face, [], (q) => P(q[0], q[1], 0.03), N);
    for (let k = 1; k <= 4; k++) {
      const v = k * (h - 0.24) / 5, u = (half - 0.26) * Math.sqrt(1 - (v / (h - 0.24)) ** 2);
      slab(G('shrineRoof'), { front: 'sVent' }, Pin, rect(-u, u, v, v + 0.09), { w0: -0.12, w1: 0 });
    }
  }
  for (const { sx, pts, ws } of apses) {
    const n = pts.length, k = t + S.over, yA = S.apseEave - S.over * S.pitch;
    const out = pts.map((p, i) => {
      if (i === 0 || i === n - 1) return V(sx * (x1 + t), yA, p.z + Math.sign(p.z) * k);
      const a = ws[i - 1].N, mN = a.clone().add(ws[i].N).normalize();
      return p.clone().addScaledVector(mN, k / mN.dot(a)).setY(yA);
    });
    const apex = V(sx * (x1 + t), S.apseApex, 0);
    for (let i = 0; i < n - 1; i++) polySlab(G('shrineRoof'), RK, [out[i], out[i + 1], apex], Y, S.th);
  }

  // ---- inside: flagstone floor, white posts, rafters with curved braces, and a white board along the wall tops
  const F = frameP(V(0, 0, 0), V(1, 0, 0), V(0, 0, 1), Y);
  const FK = { front: 'sFloor', back: 'sFloor', side: 'sFloor' }, fl = { w0: S.floor - 0.3, w1: S.floor };
  slab(G('shrineFloor'), FK, F, rect(x0, x1, -Z, Z), fl);
  for (const { sx, pts } of apses) {
    slab(G('shrineFloor'), FK, F, pts.map((p) => [p.x, p.z]), fl);
    slab(G('shrineFloor'), FK, F, rect(Math.min(sx * x1, sx * (x1 + t)), Math.max(sx * x1, sx * (x1 + t)), -S.arch.half, S.arch.half), fl);   // under the arch
  }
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
      // the rafter, just under the ceiling, up to the ridge
      const r0 = V(x, ceilingAt(Z - 0.5) - 0.45, sz * (Z - 0.5)), r1 = V(x, ceilingAt(0) - 0.5, 0);
      tr.beam('sTrim', r0, r1, 0.5, 0.7, { up: V(0, 1, sz * S.pitch).normalize() });
      // a curved brace from the post into the rafter
      const pts = [];
      for (let k = 0; k <= 4; k++) {
        const yTop = ceilingAt(Z - 4.6) - 0.6;
        const a = (k / 4) * Math.PI / 2, zz = Z - 0.4 - 4.2 * (1 - Math.cos(a)), yy = 10.3 + (yTop - 10.3) * Math.sin(a);
        pts.push(V(x, yy, sz * zz));
      }
      for (let k = 0; k < 4; k++) tr.beam('sTrim', pts[k], pts[k + 1], 0.45, 0.45, { up: V(1, 0, 0) });
    }
  }
  // lengthwise: two purlins on each slope and a ridge beam, from gable to gable; a white board up each gable (panorama 04)
  tr.box('sTrim', [x0, ridgeY - 1.0, -0.25], [x1, ridgeY - 0.2, 0.25]);
  for (const sz of [1, -1]) {
    const up = V(0, 1, sz * S.pitch).normalize();
    for (const k of [1 / 3, 2 / 3]) { const z = Z * k, y = ceilingAt(z) - 0.33; tr.beam('sTrim', V(x0, y, sz * z), V(x1, y, sz * z), 0.4, 0.55, { up }); }
    for (const sx of [1, -1]) tr.beam('sTrim', V(sx * (x1 - 0.12), ceilingAt(Z) - 0.45, sz * Z), V(sx * (x1 - 0.12), ceilingAt(0) - 0.45, 0), 0.24, 0.8, { up });
  }

  // benches along the long walls under the windows (video 02, 1:00-8:30: a long maroon bench against the wall); places GUESS
  for (const sz of [1, -1]) for (const x of [-30, -17, 17, 30]) bench(G('shrineTrim'), 'sBench', V(x, S.floor, sz * (Z - 1.05)), V(0, 0, -sz), 7.5);

  // where a visitor may stand: the hall (round the meeting house), the apse, the porches
  const inHall = (x, z) => Math.abs(x) < x1 - 0.5 && Math.abs(z) < Z - 0.5;
  const [, a1, a2] = S.apse;                             // the end of the apse's side wall, and its end face
  const inApse = (x, z) => {
    const d = Math.abs(x) - x1, az = Math.abs(z);
    if (d < -0.6 || d > a2[0] - 0.6) return false;
    if (d < t + 0.4) return az < S.arch.half - 0.5;      // under the arch
    return az < -a1[1] - 0.6 - Math.max(0, d - a1[0] + 0.4);
  };
  const inPorch = (x, z) => Math.abs(x) < pp.half - t - 0.4 && Math.abs(z) >= Z - 0.6 && Math.abs(z) < Z + pp.depth - 0.4;
  return { doors, walls, stand: (x, z) => inHall(x, z) || inApse(x, z) || inPorch(x, z) };
}
