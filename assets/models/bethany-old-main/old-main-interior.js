// Bethany College "Old Main": the inside (I-86, 2026-12-03), as the Historic American Buildings Survey found it in 1976.
//
// The key spaces in full: the central section (the passage from the front door, the two rooms either side of it, the
// corridor, the two rooms behind it, the tower stairhall and its pair of stairs, and the large second-floor room behind
// the oriel, the college chapel of 1860-1924, "Room 204"), the arcaded rear corridor, and Commencement Hall (its
// floor, stage, trusses, seating and balcony). Same axes and units as old-main-model.js (feet; x east, y up, z south;
// y = 0 the first floor).
//
// SURVEY: HABS WV-118 (1976), read at 12.5 px to the foot on the quarter-size scans: the first- and second-floor plans
// (sheets 5, 7) and their annotated copies with each room's finishes and size (sheets 12, 14); section B-B through the
// central section and tower (sheet 24: the floor and ceiling heights, the stair, the chapel's cove); the east wall of
// Room 204 and its beam (sheet 30, 1/2" = 1'-0"); the stair, door and bracket details (sheets 24, 29). PHOTO: HABS
// photographs 11-22 (1976). DATA: the HABS data pages (1981), "Description of Interior". GUESS: marked where used and
// listed on the page. See planning/3d-models/bethany-old-main/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, frameP, PLAN, std, pointedArc, tudorArc, archPoly } from '../kit.js';

// ------------------------------------------------------------------ levels (sheet 24, section B-B; sheet 22)
// the first floor 0; the second floor 15.1 (section B-B: 189 px over the first); the first-floor ceilings 13.9; Room 204's
// ceiling 35.0 (a room 19.9 ft high; sheet 30 draws 20.6 to the top of the cornice); Commencement Hall's floor 2.4 ft
// below the first floor (GUESS within a foot: the transom panels of its side windows, sheets 22 and 24, mark the floor;
// the plan has a short flight "DN" into it from the arcade)
export const LV = { F1: 0, F2: 15.1, C1: 13.9, C2: 35.0, HF: -2.4 };
const { F1, F2, C1, C2, HF } = LV;

// the central section, inner faces (sheets 5, 7, 12, 14; the outside model's walls are 1.6 ft thick)
const XF = -1.6, XR = -26.1, XW = -27.7, XA = -43.3;      // front wall; the front rooms' rear wall (room side, corridor side); the arcade line
const ZE = 29.03, ZH = 9.2, ZH1 = 10.8;                   // the end partitions; the passage's side walls
const TW = { x0: -65.5, x1: -46, z: 9 };                   // the tower stairhall (22 ft square outside, 2 ft walls)
const LX0 = -64.4, LX1 = -44.9;                            // the two rooms behind the corridor (M-RM 106, 107), x
// Commencement Hall, inner faces (the outside model: 109'-8" over all, 43'-2 3/4" wide)
const CH = { x0: -104.3, x1: 3.3, z0: 152.31, z1: 192.34, zc: 172.33 };
const PRO = -90.0;                                         // the proscenium wall's front face (sheet 5: the line across at the stage stairs)
const STAGE = HF + 4.1;                                    // the stage: six risers on the plan's side stairs; 4.1 to 4.2 ft in PHOTO 22
const PART = -7.5;                                         // the stud partition between the hall and the stairhall under the balcony (sheet 12)

// ------------------------------------------------------------------ materials
export function interiorMaterials(M, T) {
  const tex = (draw, w, h, tile, srgb = true) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / tile[0], 1 / tile[1]);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
    return t;
  };
  const rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  // quarry tile of the rear corridor (DATA, 1937; PHOTO 12, 13: oblong red tiles laid in pairs, a basket weave), 2 ft repeat
  const quarry = tex((g, w, h) => {
    const r = rnd(7); g.fillStyle = '#b9aa98'; g.fillRect(0, 0, w, h);
    const s = w / 4;                                        // a 6-in. unit
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const across = (i + j) % 2 === 0;
      for (let k = 0; k < 2; k++) {
        const l = 110 + r() * 40, a = 0.75 + r() * 0.2;
        g.fillStyle = `rgb(${l + 25 | 0},${l * a * 0.62 | 0},${l * a * 0.48 | 0})`;
        if (across) g.fillRect(i * s + 2, j * s + k * s / 2 + 2, s - 4, s / 2 - 4); else g.fillRect(i * s + k * s / 2 + 2, j * s + 2, s / 2 - 4, s - 4);
      }
    }
  }, 256, 256, [2, 2]);
  // vinyl tile, 12-in. squares, mottled (DATA: "now covered with vinyl tile")
  const vinyl = tex((g, w, h) => {
    const r = rnd(11), s = w / 4;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const l = 168 + r() * 22; g.fillStyle = `rgb(${l | 0},${l * 0.97 | 0},${l * 0.9 | 0})`; g.fillRect(i * s, j * s, s, s);
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(90,80,70,${0.08 + r() * 0.1})`; g.fillRect(i * s + r() * s, j * s + r() * s, 2 + r() * 4, 1 + r() * 3); }
      g.strokeStyle = 'rgba(70,60,50,0.35)'; g.strokeRect(i * s + 0.5, j * s + 0.5, s - 1, s - 1);
    }
  }, 256, 256, [4, 4]);
  // suspended acoustical tile, 2 by 4 ft in a white grid (sheet 12: M-RM 101, 113)
  const acoustic = tex((g, w, h) => {
    const r = rnd(5); g.fillStyle = '#e9e6df'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(120,115,105,${0.15 + r() * 0.25})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
    g.fillStyle = '#f7f6f2'; g.fillRect(0, 0, w, 4); g.fillRect(0, 0, 4, h); g.fillRect(0, h / 2 - 2, w, 4);
  }, 128, 256, [2, 4]);
  // composition board paneling, 4-ft sheets with a V-joint (sheet 12)
  const panel = tex((g, w, h) => {
    const r = rnd(3); g.fillStyle = '#b79a72'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(80,55,30,${0.05 + r() * 0.08})`; g.fillRect(r() * w, 0, 1 + r() * 2, h); }
    g.fillStyle = 'rgba(50,35,20,0.6)'; g.fillRect(0, 0, 3, h);
  }, 128, 128, [4, 8]);
  // the stained glass of Room 204 (DATA: the upper sash of its four corner windows and of the oriel; PHOTO 18, colour
  // 570622c; sheet 30: under a pointed cusped canopy a field of lead lines, a shield or the Evangelist's emblem). The
  // emblems are not drawn: one pattern for all, tinted as the colour photograph shows (amber, blue, ruby, green).
  const stained = tex((g, w, h) => {
    // PHOTO 18 (the north-east window, its three upper sashes): a field of pale leaded quarries, a coloured border, a cusped
    // ogee canopy across the top with foliage and a quatrefoil over it, and a small shield below the canopy
    g.fillStyle = '#e9e2c6'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(60,50,40,0.45)'; g.lineWidth = 1.5;
    for (let k = -h; k < w + h; k += 22) { g.beginPath(); g.moveTo(k, h); g.lineTo(k + h * 0.5, 0); g.stroke(); g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h * 0.5, h); g.stroke(); }
    const bw = 9;
    g.fillStyle = '#3f5d86'; g.fillRect(0, 0, bw, h); g.fillRect(w - bw, 0, bw, h); g.fillRect(0, 0, w, bw);
    // the canopy: its field above the ogee in deep blue, the ogee's line in amber, cusps
    const tip = h * 0.13, foot = h * 0.44;
    const ogee = () => {
      g.beginPath(); g.moveTo(bw, foot);
      g.bezierCurveTo(bw, foot - h * 0.16, w * 0.5 - 6, foot - h * 0.12, w * 0.5, tip);
      g.bezierCurveTo(w * 0.5 + 6, foot - h * 0.12, w - bw, foot - h * 0.16, w - bw, foot);
    };
    g.fillStyle = '#2f4f86'; ogee(); g.lineTo(w - bw, bw); g.lineTo(bw, bw); g.closePath(); g.fill();
    g.fillStyle = '#a8322e';                                     // a quatrefoil in the head
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { g.beginPath(); g.arc(w * 0.5 + dx * 9, h * 0.08 + dy * 9, 8, 0, 7); g.fill(); }
    g.fillStyle = '#c9952e'; g.beginPath(); g.arc(w * 0.5, h * 0.08, 5, 0, 7); g.fill();
    g.strokeStyle = '#d8a83a'; g.lineWidth = 6; ogee(); g.stroke();
    g.strokeStyle = '#2a2520'; g.lineWidth = 2.5; ogee(); g.stroke();
    g.fillStyle = '#5c8a4a';                                     // the cusps and the foliage under the ogee
    for (const t of [0.22, 0.4, 0.6, 0.78]) { g.beginPath(); g.arc(w * t, foot - h * 0.075 - (t > 0.3 && t < 0.7 ? h * 0.06 : 0), 7, 0, 7); g.fill(); }
    // the shield (the Evangelist's emblem or the college's arms in the middle light: one shield for all)
    const sx = w * 0.5, sy = h * 0.6, sw = 20, sh = 26;
    g.fillStyle = '#f2ecd6'; g.strokeStyle = '#2a2520'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(sx - sw, sy - sh / 2); g.lineTo(sx + sw, sy - sh / 2); g.lineTo(sx + sw, sy + sh * 0.1); g.quadraticCurveTo(sx + sw * 0.8, sy + sh * 0.8, sx, sy + sh); g.quadraticCurveTo(sx - sw * 0.8, sy + sh * 0.8, sx - sw, sy + sh * 0.1); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#a8322e'; g.fillRect(sx - sw + 3, sy - sh / 2 + 3, sw - 3, sh * 0.55);
    g.fillStyle = '#3f5d86'; g.fillRect(sx + 1, sy + 1, sw - 4, sh * 0.35);
    g.strokeStyle = '#2a2520'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
  }, 128, 256, [1, 1]);
  // the inscription on the keystone of the arch from the passage to the corridor (DATA)
  const keystone = tex((g, w, h) => {
    g.fillStyle = '#e3d6b8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5a4a34'; g.textAlign = 'center'; g.font = 'bold 22px serif';
    ['THIS BUILDING', 'WAS BEGUN 1858', 'FINISHED 1871', 'JOHN TAYLOR', 'SUPT.'].forEach((s, i) => g.fillText(s, w / 2, 40 + i * 30));
  }, 256, 200, [1, 1]);
  // the pierced grilles beside the stage (PHOTO 22: rows of four-lobed openings), and the college's seal on the curtain: its two
  // legends as they read in the photograph; the figures between them are not drawn
  const grille = tex((g, w, h) => {
    g.fillStyle = '#efeae0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2825';
    const s = w / 4;
    for (let j = 0; j < 10; j++) for (let i = 0; i < 4; i++) for (const [a, b] of [[0, -1], [1, 0], [0, 1], [-1, 0], [0, 0]]) { g.beginPath(); g.arc((i + 0.5) * s + a * s * 0.17, (j + 0.5) * s + b * s * 0.17, s * 0.15, 0, 7); g.fill(); }
  }, 128, 320, [1, 1]);
  const seal = tex((g, w) => {
    const c = w / 2;
    g.fillStyle = '#ece6d6'; g.fillRect(0, 0, w, w); g.strokeStyle = g.fillStyle = '#3a342c';
    for (const [r, l] of [[0.485, 5], [0.36, 3], [0.25, 2]]) { g.lineWidth = l; g.beginPath(); g.arc(c, c, w * r, 0, 7); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const round = (t, r, px, from, to) => { g.font = `bold ${px}px serif`; [...t].forEach((ch, i) => { const a = from + (to - from) * i / (t.length - 1); g.save(); g.translate(c + Math.sin(a) * r, c - Math.cos(a) * r); g.rotate(a); g.fillText(ch, 0, 0); g.restore(); }); };
    round('COLLEGII BETHANIENSIS SIGILLUM', w * 0.425, w * 0.07, -2.6, 2.6);
    round('VERITATI ARCUM SCIENTIA DONAT', w * 0.305, w * 0.045, -2.1, 2.1);
  }, 512, 512, [1, 1]);
  const once = (t) => { t.repeat.set(1, 1); return t; };
  Object.assign(M, {
    plaster: std({ map: T.plaster, color: 0xf3eee4, roughness: 0.95 }),
    plasterDim: std({ map: T.plaster, color: 0xd8d2c6, roughness: 0.95 }),
    ceil: std({ map: T.plaster, color: 0xf6f3ec, roughness: 0.95 }),
    floorWood: std({ map: T.floorOak, color: 0xc49a6c, roughness: 0.62 }),
    floorStage: std({ map: T.floorPine, color: 0xa8784c, roughness: 0.6 }),
    quarry, vinyl: std({ map: vinyl, roughness: 0.5 }),
    concrete: std({ map: T.stone, color: 0x9d9a92, roughness: 0.92 }),
    acoustic: std({ map: acoustic, roughness: 0.95 }),
    compBoard: std({ map: panel, roughness: 0.7 }),
    woodDark: std({ map: T.timberDark, color: 0x6a4a32, roughness: 0.55 }),   // grained "in imitation of oak" (DATA)
    woodMid: std({ map: T.timber, color: 0x9a7650, roughness: 0.6 }),
    truss: std({ map: T.timber, color: 0xb59872, roughness: 0.7 }),           // PHOTO 22: lighter than the boards
    roofBoards: std({ map: T.boards, color: 0x5c4432, roughness: 0.8 }),
    ceilBoards: std({ map: T.boardsGrey, color: 0xfbf8f0, roughness: 0.85 }),  // Room 204's panels: boards running east-west, painted pale (PHOTO 16, 17)
    beam204: std({ map: T.timberDark, color: 0x5d4330, roughness: 0.55 }),
    doorIn: std({ map: T.boards, color: 0x6e4d34, roughness: 0.6 }),
    seat: std({ color: 0x5e3a33, roughness: 0.85 }),
    curtainGrey: std({ color: 0x8b8a86, roughness: 1 }),
    chair: std({ map: T.timber, color: 0xc9a877, roughness: 0.6 }),
    lead: std({ color: 0x3a3c3e, roughness: 0.6 }),
    grille: std({ map: once(grille), roughness: 0.9 }),
    sealFace: std({ map: once(seal), roughness: 0.7 }),
    sealRim: std({ color: 0xd9d2c0, roughness: 0.7 }),
    seatFrame: std({ color: 0x3b3936, roughness: 0.5, metalness: 0.4 }),
    curtain: std({ color: 0x6b3434, roughness: 1 }),
    curtainDark: std({ color: 0x3a2b2f, roughness: 1 }),
    glassIn: new THREE.MeshBasicMaterial({ color: 0xdde6ea }),                 // daylight seen from inside
    stained: new THREE.MeshBasicMaterial({ map: once(stained), color: 0xe8e8e8 }),
    keystone: std({ map: once(keystone), roughness: 0.8 }),
    lamp: new THREE.MeshBasicMaterial({ color: 0xfff4de }),
    quarryM: std({ map: quarry, roughness: 0.8 }),
  });
  delete M.quarry;
}

// ------------------------------------------------------------------ the build
// K: { G (geo by name), M, D, Z, ground } from old-main-model.js. Returns what the model needs for walking and doors.
export function buildInterior(K) {
  const { G } = K;
  const IN = (n) => G('in ' + n);                              // hidden from outside (the viewer's mode)
  const AR = (n) => G('arc ' + n);                             // the arcade: seen through its open arches, always shown
  const up = (g, key, x0, x1, z0, z1, y) => g.quad(key, [V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0)], [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]], Y);
  const down = (g, key, x0, x1, z0, z1, y) => g.quad(key, [V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1)], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], V(0, -1, 0));
  // an opening's outline in a wall's (u, v): flat, 'tudor' (four-centred) or 'pointed'
  const hole = (u0, u1, v0, v1, arch = 'flat', riseIn = null) => {
    const half = (u1 - u0) / 2, uc = (u0 + u1) / 2;
    let top = null;
    if (arch === 'tudor') { const rise = riseIn ?? Math.min(half * 0.55, 2.4); top = tudorArc(half, v1 - rise, v1, Math.min(half * 0.4, rise * 0.9), 8); }
    else if (arch === 'pointed') top = pointedArc(half, v1 - half * 1.15, v1, 10);
    else if (arch === 'seg') top = Array.from({ length: 11 }, (_, i) => { const a = Math.PI * i / 10; return [half * Math.cos(a), v1 - half * 0.35 + half * 0.35 * Math.sin(a)]; });
    return top ? archPoly(top, half, v0).map(([u, v]) => [u + uc, v]) : rect(u0, u1, v0, v1);
  };
  // walls: in the plane x = xc from z za to zb (u = z - za), or in the plane z = zc from x xa to xb (u = x - xa)
  const wallX = (g, keys, xc, za, zb, v0, v1, holes = [], t = 0.5, contour = null) => {
    const P = frameP(V(xc - t / 2, 0, za), V(0, 0, 1), Y, V(1, 0, 0));
    slab(g, keys, P, contour || rect(0, zb - za, v0, v1), { holes: holes.map((h) => h.slice().reverse()), w0: 0, w1: t });
  };
  const wallZ = (g, keys, zc, xa, xb, v0, v1, holes = [], t = 0.5, contour = null) => {
    const P = frameP(V(xa, 0, zc - t / 2), V(1, 0, 0), Y, V(0, 0, 1));
    slab(g, keys, P, contour || rect(0, xb - xa, v0, v1), { holes: holes.map((h) => h.slice().reverse()), w0: 0, w1: t });
  };
  const K1 = (k) => ({ front: k, back: k, side: k, hole: k });
  const PL = K1('plaster');
  // a skirting board along a run of wall (x0, z0) to (x1, z1), on the side given by the inward normal (nx, nz)
  const skirt = (g, x0, z0, x1, z1, y, nx, nz, h = 0.6) => {
    const t = 0.06, a = V(Math.min(x0, x1) + (nx > 0 ? 0 : nx < 0 ? -t : 0), y, Math.min(z0, z1) + (nz > 0 ? 0 : nz < 0 ? -t : 0));
    g.box('woodDark', [a.x, y, a.z], [Math.max(x0, x1) + (nx > 0 ? t : 0), y + h, Math.max(z0, z1) + (nz > 0 ? t : 0)]);
  };
  // a straight flight: from (x0, z0) along the unit direction (dx, dz), w wide (centred), n risers of `rise` on treads of
  // `tread`, starting at floor y0 (the top riser lands on the floor above: n - 1 treads). Solid under the treads.
  const ramps = [];
  const flight = (g, key, x0, z0, dx, dz, w, n, rise, tread, y0, { solid = true, nose = 0.08 } = {}) => {
    const ax = -dz, az = dx;                                    // across
    for (let k = 1; k < n; k++) {
      const s0 = (k - 1) * tread, s1 = k * tread + nose, yk = y0 + k * rise;
      const pa = [x0 + dx * s0 - ax * w / 2, z0 + dz * s0 - az * w / 2], pb = [x0 + dx * s1 + ax * w / 2, z0 + dz * s1 + az * w / 2];
      g.box(key, [Math.min(pa[0], pb[0]), solid ? y0 : yk - rise - 0.1, Math.min(pa[1], pb[1])], [Math.max(pa[0], pb[0]), yk, Math.max(pa[1], pb[1])]);
    }
    const r = { x0, z0, dx, dz, w, n, rise, tread, y0 };
    ramps.push(r);
    return r;
  };
  const rampY = (r, x, z) => {
    const s = (x - r.x0) * r.dx + (z - r.z0) * r.dz, c = (x - r.x0) * -r.dz + (z - r.z0) * r.dx;
    if (Math.abs(c) > r.w / 2 - 0.25 || s < -0.3 || s > (r.n - 1) * r.tread + 0.3) return null;
    return r.y0 + r.rise * Math.min(r.n - 1, Math.max(1, Math.floor(s / r.tread) + 1));
  };
  // turned balusters and a rail along a line from p0 to p1 (both at tread or floor level y), height h
  const balustrade = (g, p0, p1, h = 2.8, { every = 0.55, newel = true, key = 'woodDark' } = {}) => {
    const L = Math.hypot(p1.x - p0.x, p1.z - p0.z), n = Math.max(1, Math.round(L / every));
    for (let i = 1; i < n; i++) {
      const p = p0.clone().lerp(p1, i / n);
      g.addBuffer(key, new THREE.CylinderGeometry(0.07, 0.09, h - 0.2, 6, 1), new THREE.Matrix4().makeTranslation(p.x, p.y + (h - 0.2) / 2, p.z));
    }
    g.beam(key, p0.clone().setY(p0.y + h), p1.clone().setY(p1.y + h), 0.3, 0.22);
    g.beam(key, p0.clone().setY(p0.y + 0.15), p1.clone().setY(p1.y + 0.15), 0.18, 0.18);
    if (newel) for (const p of [p0, p1]) {                       // square newels with chamfered corners (DATA; PHOTO 14)
      g.addBuffer(key, new THREE.CylinderGeometry(0.42, 0.42, h + 0.6, 8, 1).rotateY(Math.PI / 8), new THREE.Matrix4().makeTranslation(p.x, p.y + (h + 0.6) / 2, p.z));
      g.box(key, [p.x - 0.38, p.y + h + 0.6, p.z - 0.38], [p.x + 0.38, p.y + h + 0.85, p.z + 0.38]);
    }
  };
  // a door leaf of panels (u from 0 to W, v from 0 to H, in frame P), or glazed panels (glass key)
  const leaf = (g, P, W, H, { key = 'doorIn', w0 = 0, w1 = 0.18, rows = 2, cols = 2, glass = null, outline = null } = {}) => {
    const rec = [];
    const m = 0.38, pw = (W - m * (cols + 1)) / cols, ph = (H - m * (rows + 1)) / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) rec.push({ poly: rect(m + i * (pw + m), m + i * (pw + m) + pw, m + j * (ph + m), m + j * (ph + m) + ph), depth: 0.05 });
    if (glass) {
      slab(g, { front: key }, P, outline || rect(0, W, 0, H), { holes: rec.map((r) => r.poly.slice().reverse()), w0, w1 });
      for (const r of rec) g.face(glass, r.poly, [], (q) => P(q[0], q[1], (w0 + w1) / 2), P(0, 0, -1).sub(P(0, 0, 0)));
      for (const r of rec) g.face(glass, r.poly, [], (q) => P(q[0], q[1], (w0 + w1) / 2), P(0, 0, 1).sub(P(0, 0, 0)));
    } else slab(g, { front: key }, P, outline || rect(0, W, 0, H), { w0, w1, recesses: rec });
  };
  const lampAt = (g, x, y, z, drop = 4) => {                     // a pendant globe on a rod (PHOTO 16, 22)
    g.beam('seatFrame', V(x, y, z), V(x, y - drop, z), 0.06, 0.06);
    g.addBuffer('lamp', new THREE.SphereGeometry(0.75, 14, 10), new THREE.Matrix4().makeTranslation(x, y - drop - 0.6, z));
  };

  // ======================================================== the central section, first floor
  {
    const g = IN('central'), fl = IN('floors');
    // floors: the passage, the corridor and the stairhall hardwood; the four rooms vinyl tile (DATA; sheet 12)
    up(fl, 'floorWood', XR, XF, -ZH, ZH, F1);
    up(fl, 'floorWood', XA, XR, -ZE, ZE, F1);
    up(fl, 'floorWood', TW.x0, LX1 + 0.2, -TW.z, TW.z, F1);
    up(fl, 'floorWood', LX1 + 0.2, XA, -ZE, ZE, F1);                    // the thresholds through the corridor's rear wall
    for (const s of [1, -1]) {
      up(fl, 'vinyl', XR, XF, s > 0 ? ZH1 : -ZE, s > 0 ? ZE : -ZH1, F1);
      up(fl, 'vinyl', LX0, LX1, s > 0 ? 11 : -ZE, s > 0 ? ZE : -11, F1);
    }
    // ceilings: plaster in the passage and the two rear rooms; suspended acoustical tile in M-RM 101 and 113 (its height
    // GUESS); the corridor's exposed joists (DATA: "Ceilings for the entire length of the rear corridor are unfinished,
    // showing the exposed joists"; joists 12 in. deep on 12-in. centres in the 1858 specifications)
    down(g, 'ceil', XR, XF, -ZH, ZH, C1);
    for (const s of [1, -1]) {
      down(g, 'acoustic', XR, XF, s > 0 ? ZH1 : -ZE, s > 0 ? ZE : -ZH1, 12.0);
      down(g, 'ceil', LX0, LX1, s > 0 ? 11 : -ZE, s > 0 ? ZE : -11, C1);
    }
    down(g, 'roofBoards', XA, XW, -ZE, ZE, F2 - 0.15);
    for (let z = -ZE + 0.6; z < ZE; z += 1.0) g.box('woodMid', [XA, C1 + 0.1, z - 0.1], [XW, F2 - 0.15, z + 0.1]);
    // the passage's side walls, with the arched double doors into M-RM 101 and 113 (DATA: "arched double doors lead into
    // the two rooms on either side of the passageway"; sheet 5: 4 ft 10 in. wide, centred 14.9 ft back), open
    for (const s of [1, -1]) {
      const zc = s * (ZH + ZH1) / 2;
      wallZ(g, PL, zc, XR, XF, F1 - 0.2, C1 + 0.1, [hole(8.75, 13.6, F1, 8.6, 'seg')], 1.6);
      // the two leaves standing open into the room
      for (const [ux, sg] of [[XR + 8.8, 1], [XR + 13.6, -1]]) {
        const zf = zc + s * 0.8;
        slab(g, { front: 'doorIn' }, frameP(V(ux, 0, zf), V(0, 0, s), Y, V(sg, 0, 0)), rect(0, 2.35, 0, 7.6), { w0: -0.08, w1: 0.08, recesses: [{ poly: rect(0.35, 2.0, 0.4, 3.6), depth: 0.04 }, { poly: rect(0.35, 2.0, 4.0, 7.2), depth: 0.04 }] });
      }
      // the composition board paneling of M-RM 101 / 113 (sheet 12), to the suspended ceiling, on its four sides
      const zi = s > 0 ? ZH1 : -ZE, zo = s > 0 ? ZE : -ZH1;
      // its four walls lined to the suspended ceiling, round the window, the door from the passage and the door to M-RM 102
      // (or 114); the windows' heads stand above the suspended ceiling (sheet 12; GUESS its height)
      const CB = K1('compBoard'), ws = s > 0 ? [14.4, 25.6] : [-25.6, -14.4];
      wallX(g, CB, XF - 0.05, zi, zo, F1, 12, [hole(ws[0] - zi, ws[1] - zi, 4.0, 11.9)], 0.06);
      wallX(g, CB, XR + 0.05, zi, zo, F1, 12, [], 0.06);
      wallZ(g, CB, s > 0 ? ZH1 + 0.05 : -ZH1 - 0.05, XR, XF, F1, 12, [hole(8.75, 13.6, F1, 8.6, 'seg')], 0.06);
      wallZ(g, CB, s > 0 ? ZE - 0.05 : -ZE + 0.05, XR, XF, F1, 12, [hole(-7.7 - XR, -4.5 - XR, F1, 8.4)], 0.06);
      skirt(g, XR, zi, XF, zi, F1, 0, 1); skirt(g, XR, zo - 0.06, XF, zo - 0.06, F1, 0, -1);
    }
    // the end partitions between the central section and the connecting sections (the outside model has none: its
    // blocks meet there), z ±(29.03..30.63), from the basement to the second-floor ceiling, front part (x -27.7..0):
    // on the first floor the door from M-RM 101 to M-RM 102 (sheet 5), on the second the doorways of Room 204 (section
    // B-B: about 6 ft wide and 10 ft 8 in. high, pointed; sheet 14: on the south the front one "DOORWAY CLOSED")
    for (const s of [1, -1]) {
      const zc = s * (ZE + 0.8), holes = [hole(-7.7 - XW, -4.5 - XW, F1, 8.4)];
      if (s < 0) holes.push(hole(-14.7 - XW, -8.7 - XW, F2, F2 + 10.7, 'pointed'));
      wallZ(g, PL, zc, XW, 0, -1.2, C2 + 0.6, holes, 1.6);
      // the door to M-RM 102, shut
      slab(g, { front: 'doorIn' }, frameP(V(-7.7, 0, zc), V(1, 0, 0), Y, V(0, 0, 1)), rect(0, 3.2, 0, 8.4), { w0: -0.1, w1: 0.1, recesses: [{ poly: rect(0.35, 2.85, 0.45, 3.9), depth: 0.04 }, { poly: rect(0.35, 2.85, 4.3, 8.0), depth: 0.04 }] });
      // Room 204's front doorways: the north a pair of glazed doors under a pointed transom (section B-B), shut; the south
      // closed up (sheet 14), its architrave left on the wall
      if (s < 0) {
        const P = frameP(V(-14.7, F2, zc), V(1, 0, 0), Y, V(0, 0, 1));
        leaf(g, P, 3.0, 8.2, { cols: 1, rows: 3, glass: 'glassIn' });
        leaf(g, frameP(V(-11.7, F2, zc), V(1, 0, 0), Y, V(0, 0, 1)), 3.0, 8.2, { cols: 1, rows: 3, glass: 'glassIn' });
        for (const P2 of [P]) void P2;
        g.face('doorIn', hole(0, 6.0, 8.2 + F2, F2 + 10.7, 'pointed').filter((p) => p[1] >= F2 + 8.2 - 1e-6), [], (q) => V(-14.7 + q[0], q[1], zc), V(0, 0, 1));
      } else {
        const P = frameP(V(-14.7, 0, zc - 0.85), V(1, 0, 0), Y, V(0, 0, -1));
        slab(g, { front: 'woodDark' }, P, hole(-0.4, 6.4, F2, F2 + 11.1, 'pointed'), { w0: 0, w1: 0.06, holes: [hole(0, 6.0, F2 + 0.01, F2 + 10.7, 'pointed').slice().reverse()] });
      }
    }
    // the corridor ends: the pointed arches into the arcade (outside model; section B-B), their doors standing open
    // against the walls; skirting
    for (const s of [1, -1]) {
      skirt(g, XA, s * ZE - (s > 0 ? 0.06 : 0), XW, s * ZE - (s > 0 ? 0.06 : 0), F1, 0, -s);
      for (const [xh, sg] of [[-42.6, 1], [-29.9, -1]]) {
        slab(g, { front: 'doorIn' }, frameP(V(xh, 0, s * (ZE - 0.1)), V(0, 0, -s), Y, V(sg, 0, 0)), rect(0, 3.0, 0, 8.6), { w0: 0, w1: 0.16, recesses: [{ poly: rect(0.35, 2.65, 0.4, 4.0), depth: 0.04 }, { poly: rect(0.35, 2.65, 4.4, 8.2), depth: 0.04 }] });
      }
    }
    // the brick rings of the corridor's arches (PHOTO 11: the stairhall's broad arch, its ring of headers and stretchers and
    // its sliding doors pushed back to the jambs; PHOTO 12: the pointed arches at the corridor's ends)
    const ring = (P, u0, u1, v0, v1, arch, wd = 1.25, rise = null) => {
      const inner = hole(u0, u1, v0, v1, arch, rise), outer = hole(u0 - wd, u1 + wd, v0, v1 + wd, arch, rise && rise + wd * 0.6);
      const lift = (poly) => poly.filter((p) => p[1] > v0 + 0.01);
      const o = lift(outer), i = lift(inner);
      slab(g, { front: 'brick', side: 'brick' }, P, [[u0 - wd, v0], [u0, v0], ...i.slice().reverse(), [u1, v0], [u1 + wd, v0], ...o].filter((p, k, a) => k === 0 || Math.hypot(p[0] - a[k - 1][0], p[1] - a[k - 1][1]) > 1e-6), { w0: -0.12, w1: 0, back: false });
    };
    ring(frameP(V(XA, 0, -8.5), V(0, 0, 1), Y, V(-1, 0, 0)), 0, 17.0, F1, 13.0, 'tudor', 1.25, 5.5);
    for (const s of [1, -1]) {
      ring(frameP(V(-42.6, 0, s * ZE), V(1, 0, 0), Y, V(0, 0, s)), 0, 12.7, F1, 12.2, 'pointed', 1.1);
      for (const zz of [s * 6.95]) g.box('woodDark', [-45.4, F1, zz - 1.45], [-45.2, 11.6, zz + 1.45]);   // a sliding door's leaf
    }
    // the keystone of the arch from the passage to the corridor, with its inscription (DATA: "This building was begun 1858/
    // finished 1871/ John Taylor/ Supt."): drawn on the passage side, where the front door looks onto it (GUESS which face)
    {
      const xk = XR + 0.02;
      g.quad('keystone', [V(xk, 10.0, 1.3), V(xk, 10.0, -1.3), V(xk, 12.4, -1.6), V(xk, 12.4, 1.6)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(1, 0, 0));
      // the arch's moulded architrave on the passage side
      const P = frameP(V(XR + 0.0, 0, 8.6), V(0, 0, -1), Y, V(-1, 0, 0));
      const inner = hole(0.2, 17.0, F1, 12.6, 'tudor'), outer = hole(-0.5, 17.7, F1, 13.3, 'tudor');
      slab(g, { front: 'woodDark' }, P, outer, { holes: [inner.slice().reverse()], w0: -0.12, w1: 0 });
    }
    // skirting in the passage and the stairhall; the passage's lamp
    skirt(g, XR, ZH - 0.06, XF, ZH - 0.06, F1, 0, -1); skirt(g, XR, -ZH, XF, -ZH, F1, 0, 1);
    lampAt(g, -13.5, C1, 0, 3.4);
    lampAt(g, -35.5, F2 - 0.15, 0, 4.2);
    // M-RM 106 and 107: plaster over the rear block's brick face (x -44.9) round their double doors (open)
    for (const s of [1, -1]) {
      const za = s > 0 ? 11 : -ZE, zb = s > 0 ? ZE : -11, d0 = s > 0 ? 17.6 : -23.6, d1 = s > 0 ? 23.2 : -18.0;
      wallX(g, PL, LX1 - 0.05, za, zb, F1, C1 + 0.1, [hole(d0 - za, d1 - za, F1, 9.2, 'tudor')], 0.1);
      for (const [zz, sg] of [[d0, 1], [d1, -1]]) slab(g, { front: 'doorIn' }, frameP(V(LX1 - 0.2, 0, zz), V(-1, 0, 0), Y, V(0, 0, sg)), rect(0, 2.7, 0, 7.6), { w0: 0, w1: 0.16, recesses: [{ poly: rect(0.35, 2.35, 0.4, 3.6), depth: 0.04 }, { poly: rect(0.35, 2.35, 4.0, 7.2), depth: 0.04 }] });
      skirt(g, LX0, za, LX0, zb, F1, 1, 0);
    }
  }

  // ======================================================== the tower stairhall (sheets 5, 7, 24; DATA; PHOTO 11, 14)
  // "The main staircase in the tower contains a pair of quarter-landing stairs, which share their second landing (on axis
  // with the front and rear doorways) and rise together to the second-floor level. The newel posts are square, with
  // chamfered corners, and the balusters are turned. The wainscots of the first-floor hall rise with the stairs to the first
  // quarter landing." Each flight rises from the front of the hall along a side wall to a quarter landing in a rear
  // corner, turns along the rear wall to the shared landing over the rear door, and one flight rises from there toward the
  // front to the second floor. 21 risers of 8 5/8 in.: 14 up each side, 2 along the rear wall, 5 in the middle flight;
  // treads of 11 5/8 in. (sheet 5's flights, about 12 1/2 ft long; section B-B: the shared landing about 11 1/2 ft up).
  const ST = { r: F2 / 21, t: 0.97, foot: -47.5, w: 3.6, land: -60.1, rear: TW.x0, mid: 3.4 };
  {
    const g = IN('stair'), w = IN('wainscot');
    const { r, t, foot, land, rear, mid } = ST;
    const yQ = r * 14, yS = r * 16;
    for (const s of [1, -1]) {
      const zc = s * (TW.z - ST.w / 2);
      flight(g, 'woodMid', foot, zc, -1, 0, ST.w, 15, r, t, F1);              // 14 risers to the quarter landing
      g.box('woodMid', [rear, F1, Math.min(s * TW.z, s * (TW.z - ST.w))], [land, yQ, Math.max(s * TW.z, s * (TW.z - ST.w))]);   // the quarter landing
      ramps.push({ x0: (land + rear) / 2, z0: s * (TW.z - ST.w), dx: 0, dz: -s, w: land - rear, n: 1, rise: 0, tread: 0.01, y0: yQ, flat: true, r: [rear, land, Math.min(s * TW.z, s * (TW.z - ST.w)), Math.max(s * TW.z, s * (TW.z - ST.w))] });
      flight(g, 'woodMid', (land + rear) / 2, s * (TW.z - ST.w), 0, -s, land - rear, 3, r, (TW.z - ST.w - mid) / 2, yQ);   // two risers along the rear wall
      // the balustrade up the open side of each flight and round its landing; the wainscot up the wall side
      const open = s * (TW.z - ST.w);
      balustrade(g, V(foot - 0.4, F1, open), V(land + 0.2, yQ, open), 2.8);
      g.box('woodDark', [foot - 0.3, F1, Math.min(open, open - s * 0.35)], [land, F1 + 0.2, Math.max(open, open - s * 0.35)]);   // the string
      for (let k = 0; k < 14; k++) {                                            // the closed string's panel under the flight
        const xa = foot - k * t, xb = foot - (k + 1) * t;
        w.quad('woodDark', [V(xa, F1, open - s * 0.02), V(xb, F1, open - s * 0.02), V(xb, F1 + (k + 1) * r, open - s * 0.02), V(xa, F1 + k * r, open - s * 0.02)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(0, 0, -s));
      }
      // wainscot, 4 ft on the hall's walls, rising with the flight along the side wall to the landing (sheet 24, detail B)
      const zw = s * (TW.z - 0.05), pts = [[TW.x1, 4], [foot, 4], [land, yQ + 3.2], [rear, yQ + 3.2]];
      for (let i = 0; i < pts.length - 1; i++) {
        const [xa, ha] = pts[i], [xb, hb] = pts[i + 1];
        w.quad('woodDark', [V(xa, F1, zw), V(xb, F1, zw), V(xb, hb, zw), V(xa, ha, zw)], [[xa, 0], [xb, 0], [xb, hb], [xa, ha]], V(0, 0, -s));
        w.beam('woodMid', V(xa, ha, zw - s * 0.05), V(xb, hb, zw - s * 0.05), 0.18, 0.1, { up: V(0, 0, -s) });
      }
    }
    // the shared landing over the rear door, and the middle flight up toward the front to the second floor
    g.box('woodMid', [rear, yS - 0.9, -mid], [land, yS, mid]);
    ramps.push({ flat: true, r: [rear, land, -mid, mid], y0: yS });
    flight(g, 'woodMid', land, 0, 1, 0, 2 * mid, 6, r, t, yS, { solid: false });
    for (const s of [1, -1]) balustrade(g, V(land - 0.1, yS, s * mid), V(land + 4 * t + 0.2, F2, s * mid), 2.8);
    // the rear wall's wainscot under the landing, and the floor's front wainscot
    // (either side of the rear door: until 2026-12-31 it ran across the doorway)
    for (const [za, zb] of [[-TW.z, -4.1], [4.1, TW.z]]) w.quad('woodDark', [V(rear + 0.05, F1, za), V(rear + 0.05, F1, zb), V(rear + 0.05, 4, zb), V(rear + 0.05, 4, za)], [[za, 0], [zb, 0], [zb, 4], [za, 4]], V(1, 0, 0));
    // the second-floor hall over the front of the stairhall, its floor and the plaster under it; the balustrade round the
    // well (sheet 7: posts and balusters along its edge, open where the middle flight arrives)
    const xe = land + 4 * t + 0.1;
    IN('floors').box('floorWood', [xe, F2 - 1.0, -TW.z], [TW.x1 + 0.3, F2, TW.z]);
    down(g, 'ceil', xe, TW.x1, -TW.z, TW.z, F2 - 1.03);
    for (const s of [1, -1]) balustrade(g, V(xe, F2, s * (mid + 0.1)), V(xe, F2, s * (TW.z - 0.1)), 2.8);
    // the tower's ceiling over the stairhall (section B-B: the next floor about 35 ft up) and a lamp
    down(g, 'ceil', TW.x0, TW.x1, -TW.z, TW.z, 34.5);
    lampAt(g, -56, 34.5, 0, 8);
  }

  // ======================================================== Room 204, the chapel of 1860-1924 (sheets 7, 14, 24, 30; DATA; PHOTO 16-18)
  {
    const g = IN('r204'), fl = IN('floors');
    up(fl, 'floorWood', XA, XF, -ZE, ZE, F2);
    // plaster over the rear wall (the rear block's brick face, x -43.3) round its two windows and the tower doors, and
    // over the rear parts of the end walls (x -43.3..-27.7) round the rear doorways
    wallX(g, PL, XA + 0.05, -ZE, ZE, F2, C2, [hole(-25.6 + ZE, -14.2 + ZE, 18.7, 29.8), hole(14.7 + ZE, 25.5 + ZE, 18.7, 29.8), hole(-2.6 + ZE, 2.6 + ZE, F2, 23.6, 'tudor')], 0.1);
    for (const s of [1, -1]) wallZ(g, PL, s * (ZE - 0.05), XA, XW, F2, C2, [hole(-35.5 - XA, -29.9 - XA, F2, F2 + 10.2)], 0.1);
    // the rear doorways' doors: north a pair with a transom (section B-B), south "NEW DOORS" (sheet 14): both shut
    for (const s of [1, -1]) {
      const P = frameP(V(-35.5, F2, s * (ZE - 0.12)), V(1, 0, 0), Y, V(0, 0, s));
      leaf(g, P, 2.8, 7.8, { cols: 1, rows: 2 }); leaf(g, frameP(V(-32.7, F2, s * (ZE - 0.12)), V(1, 0, 0), Y, V(0, 0, s)), 2.8, 7.8, { cols: 1, rows: 2 });
      g.face('glassIn', rect(-35.5, -29.9, F2 + 8.2, F2 + 10.0), [], (q) => V(q[0], q[1], s * (ZE - 0.12)), V(0, 0, -s));
      g.box('woodDark', [-35.5, F2 + 7.8, s * (ZE - 0.2) - 0.06], [-29.9, F2 + 8.2, s * (ZE - 0.2) + 0.06]);
    }
    // the tower doors stand open (sheet 7)
    for (const [zz, sg] of [[2.6, -1], [-2.6, 1]]) slab(g, { front: 'doorIn' }, frameP(V(XA + 0.15, 0, zz), V(1, 0, 0), Y, V(0, 0, sg)), rect(0, 2.5, F2, F2 + 7.8), { w0: 0, w1: 0.16, recesses: [{ poly: rect(0.3, 2.2, F2 + 0.4, F2 + 3.6), depth: 0.04 }, { poly: rect(0.3, 2.2, F2 + 4.0, F2 + 7.4), depth: 0.04 }] });
    // the paneled ceiling: "sections 9' wide and 10' deep arranged six across and four deep. The major beams framing the
    // panels are about 12" deep in section, and the recessed panel surfaces have 3" to 5" boards running east-west. The
    // beams running east-west terminate, on both the front and rear walls, in brackets" (DATA; sheet 30 V, the east wall)
    down(g, 'ceilBoards', XA, XF, -ZE, ZE, C2);
    const BZ = [1, 2, 3, 4, 5].map((k) => -ZE + k * (2 * ZE / 6)), BX = [1, 2, 3].map((k) => XF + k * (XA - XF) / 4);
    for (const z of BZ) g.box('beam204', [XA, C2 - 1.0, z - 0.42], [XF, C2, z + 0.42]);
    for (const x of BX) g.box('beam204', [x - 0.42, C2 - 1.0, -ZE], [x + 0.42, C2, ZE]);
    // the cornice round the walls (sheet 30: a moulded band about 1 1/2 ft deep under the ceiling)
    for (const [a, b] of [[[XA, -ZE], [XA, ZE]], [[XF, ZE], [XF, -ZE]], [[XA, ZE], [XF, ZE]], [[XF, -ZE], [XA, -ZE]]]) {
      const A = V(a[0], 0, a[1]), B = V(b[0], 0, b[1]), d = B.clone().sub(A).normalize(), n = V(d.z, 0, -d.x);
      const inward = n.clone().multiplyScalar(n.dot(V(-22 - A.x, 0, -A.z)) > 0 ? 1 : -1);
      g.obox('beam204', A.clone().add(B).multiplyScalar(0.5).addScaledVector(inward, 0.35).setY(C2 - 0.75), d, Y, inward, [A.distanceTo(B) / 2, 0.75, 0.35]);
      g.obox('beam204', A.clone().add(B).multiplyScalar(0.5).addScaledVector(inward, 0.55).setY(C2 - 1.45), d, Y, inward, [A.distanceTo(B) / 2, 0.12, 0.2]);
    }
    // the brackets at the ends of the east-west beams (sheet 30, V and the east wall: a curved brace about 3 ft down the
    // wall ending in a turned drop), and the pendants where the beams cross (PHOTO 16, 17)
    for (const z of BZ) for (const [xw, sx] of [[XF, -1], [XA, 1]]) {
      for (let i = 0; i < 6; i++) {
        const a0 = Math.PI / 2 * i / 6, a1 = Math.PI / 2 * (i + 1) / 6, R = 2.4;
        const p = (a) => V(xw + sx * (R - R * Math.cos(a)), C2 - 1.0 - R * Math.sin(a) * 1.05, z);
        g.beam('beam204', p(a0), p(a1), 0.55, 0.35, { up: V(0, 0, 1) });
      }
      g.box('beam204', [Math.min(xw, xw + sx * 0.5), C2 - 3.7, z - 0.3], [Math.max(xw, xw + sx * 0.5), C2 - 1.0, z + 0.3]);
      g.addBuffer('beam204', new THREE.CylinderGeometry(0.22, 0.05, 0.9, 8, 1), new THREE.Matrix4().makeTranslation(xw + sx * 0.3, C2 - 4.1, z));
    }
    for (const z of BZ) for (const x of BX) g.addBuffer('beam204', new THREE.CylinderGeometry(0.2, 0.05, 0.8, 8, 1), new THREE.Matrix4().makeTranslation(x, C2 - 1.4, z));
    // the platform, 17 in. high, 19 ft wide and 6 ft deep, set into the oriel (DATA); it runs on into the oriel's bay
    fl.box('floorStage', [XF - 6.0, F2, -9.5], [XF + 0.05, F2 + 1.42, 9.5]);
    fl.box('floorStage', [XF, F2, -6.25], [3.0, F2 + 1.42, 6.25]);
    // the opening into the oriel: the arch of the east wall (sheet 30: its moulding springs from carved corbels about 11 ft
    // up, a shield on the keystone at about 18 1/2 ft; PHOTO 17: square pilasters on the platform, a plaster reveal)
    {
      // PHOTO 16, 17 and sheet 30: a broad moulded rib, a segmental arch about 21 ft across springing from carved corbels
      // with drops 10.9 ft over the floor and rising to the shield on its keystone under the ceiling's beam (18.6 ft); inside
      // it the plain wall and the round-headed opening into the oriel (11 ft 5 in.; the outside model's E face), square
      // pilasters at its foot on the platform
      const arc = (half, spring, rise, n = 18) => {
        const r = (half * half + rise * rise) / (2 * rise), cy = spring + rise - r, a0 = Math.asin(Math.min(1, half / r));
        return Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI / 2 + a0 - 2 * a0 * i / n; return [r * Math.cos(a), cy + r * Math.sin(a)]; });
      };
      const P = frameP(V(XF - 0.02, 0, 0), V(0, 0, -1), Y, V(-1, 0, 0));
      const sp = F2 + 10.9, outer = arc(10.4, sp, 7.7), inner = arc(9.6, sp, 7.1).reverse();
      slab(g, { front: 'beam204' }, P, [[-10.4, sp], ...outer.slice(1, -1), [10.4, sp], [9.6, sp], ...inner.slice(1, -1), [-9.6, sp]], { w0: -0.35, w1: 0 });
      for (const u of [-10.0, 10.0]) {
        const c = P(u, sp - 0.4, -0.3);
        g.box('beam204', [c.x - 0.35, c.y - 0.5, c.z - 0.5], [c.x + 0.35, c.y + 0.4, c.z + 0.5]);
        g.addBuffer('beam204', new THREE.CylinderGeometry(0.28, 0.05, 1.0, 8, 1), new THREE.Matrix4().makeTranslation(c.x, c.y - 1.0, c.z));
      }
      const k = P(0, sp + 7.7, -0.4);
      g.box('beam204', [k.x - 0.25, k.y - 1.6, k.z - 0.75], [k.x + 0.2, C2 - 1.0, k.z + 0.75]);
      for (const zz of [6.15, -6.15]) {                                       // the pilasters each side of the opening
        g.box('plaster', [XF - 0.45, F2 + 1.42, zz - 0.45], [XF + 0.05, F2 + 9.6, zz + 0.45]);
        g.box('plaster', [XF - 0.6, F2 + 9.6, zz - 0.6], [XF + 0.05, F2 + 10.0, zz + 0.6]);
      }
    }
    // the oriel's inside: its floor (the platform), a ceiling under its roof, plaster
    down(g, 'ceil', 0, 3.2, -6.25, 6.25, 32.3);
    // the stage curtain in the oriel (PHOTO 16, 17: a dark curtain hung across the opening, drawn back)
    for (const zz of [4.9, -4.9]) g.box('curtainDark', [XF + 0.3, F2 + 1.42, zz - 0.8], [XF + 0.6, F2 + 15.8, zz + 0.8]);
    // the stained upper sashes of the corner windows (DATA; sheet 30; PHOTO 18), seen from inside: the front pair in the
    // front wall (glass 0.75 ft in), the rear pair in the rear wall; and the oriel's upper lights
    for (const [za, zb] of [[14.4, 25.6], [-25.6, -14.4]]) {
      const n = 3, du = (zb - za) / n;
      for (let i = 0; i < n; i++) g.quad('stained', [V(-0.8, 25.2, za + du * i + 0.2), V(-0.8, 25.2, za + du * (i + 1) - 0.2), V(-0.8, 30.0, za + du * (i + 1) - 0.2), V(-0.8, 30.0, za + du * i + 0.2)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(-1, 0, 0));
    }
    for (const [za, zb] of [[14.7, 25.5], [-25.6, -14.2]]) {
      const n = 3, du = (zb - za) / n;
      for (let i = 0; i < n; i++) g.quad('stained', [V(-44.1, 24.4, za + du * i + 0.2), V(-44.1, 24.4, za + du * (i + 1) - 0.2), V(-44.1, 28.6, za + du * (i + 1) - 0.2), V(-44.1, 28.6, za + du * i + 0.2)], [[1, 0], [0, 0], [0, 1], [1, 1]], V(1, 0, 0));
    }
    // skirting
    for (const [a, b, nx, nz] of [[[XA + 0.1, -ZE], [XA + 0.1, ZE], 1, 0], [[XF - 0.06, -ZE], [XF - 0.06, -9.5], -1, 0], [[XF - 0.06, 9.5], [XF - 0.06, ZE], -1, 0]]) skirt(g, a[0], a[1], b[0], b[1], F2, nx, nz);
    // a pair of pendant lamps (PHOTO 17: a flat glass shade on a rod)
    for (const z of [-ZE + 2 * ZE / 3, ZE - 2 * ZE / 3]) lampAt(g, (XA + XF) / 2, C2 - 1.0, z, 9);
  }

  // ======================================================== the arcaded rear corridor (DATA; sheet 12; PHOTO 12, 13)
  // "ARCADE 14'-0" x 120'-1", brick walls and piers, stone sills, quarry tile floor, beamed ceiling" (sheet 12). The
  // floor was relaid in quarry tile in 1937. The doors from the corridor: four-centred arches with transoms over
  // rectangular doors of vertical panels (DATA); where they stand: sheets 5, 6 (the end classrooms and the stairhalls).
  {
    const g = AR('arcade'), fl = AR('floor');
    for (const [z0, z1] of [[30.63, 150.71], [-150.5, -30.63]]) {
      up(fl, 'quarryM', XA, XW, z0, z1, F1 + 0.01);
      down(g, 'roofBoards', XA, XW, z0, z1, 14.9);
      for (let z = z0 + 0.7; z < z1; z += 1.25) g.box('woodMid', [XA, 13.95, z - 0.1], [XW, 14.9, z + 0.1]);
    }
    // the doors in the classrooms' rear wall (the connecting sections' W faces, x -27.7), shut
    const doorAt = (zc, w = 3.4, dbl = false) => {
      const P = frameP(V(XW - 0.02, 0, zc + w / 2), V(0, 0, -1), Y, V(1, 0, 0));
      slab(g, { front: 'woodDark' }, P, hole(-0.45, w + 0.45, F1, 10.9, 'tudor'), { w0: -0.12, w1: 0, holes: [hole(0, w, F1 + 0.01, 10.5, 'tudor').slice().reverse()] });
      g.face('woodDark', hole(0, w, F1, 10.5, 'tudor'), [], (q) => P(q[0], q[1], 0.15), V(-1, 0, 0));
      if (dbl) { leaf(g, P, w / 2, 7.6, { cols: 1, rows: 3, key: 'doorIn', w0: 0.02, w1: 0.1 }); leaf(g, frameP(V(XW - 0.02, 0, zc), V(0, 0, -1), Y, V(1, 0, 0)), w / 2, 7.6, { cols: 1, rows: 3, key: 'doorIn', w0: 0.02, w1: 0.1 }); }
      else leaf(g, P, w, 7.6, { cols: 2, rows: 2, key: 'doorIn', w0: 0.02, w1: 0.1 });
      g.face('glassIn', rect(0.2, w - 0.2, 8.0, 10.1), [], (q) => P(q[0], q[1], 0.12), V(-1, 0, 0));
    };
    for (const s of [1, -1]) { doorAt(s * 40.5); doorAt(s * 91.7, 5.2, true); doorAt(s * 145.5); }
    // a notice board (PHOTO 12)
    g.box('woodDark', [XW - 0.15, 4.2, 58], [XW, 7.6, 64]);
    for (const z of [-120, -60, 60, 120]) lampAt(g, -35.5, 14.9, z, 1.5);
  }

  // ======================================================== Commencement Hall (sheets 5, 7, 12, 14, 21, 22; DATA; PHOTO 22)
  // Redrawn 2026-12-31 (the audit). "COMMENCEMENT HALL, concrete floor, plaster walls, wood ceiling with arched trusses,
  // 82'-7" x 39'-2""; "STAGE, wood floor, plaster walls and ceiling, 20'-2 1/2" x 39'-1 1/4"" (sheet 12). Plans read at 50 px
  // to the foot: `o` below is the distance north of the hall's axis. PHOTO 22 (August 1979, looking west) was measured from its
  // trusses' corbels, 14 1/2 ft apart: the camera 9.4 ft north of the axis, just before the balcony, about 8.3 ft over the floor.
  const { x0: CX0, x1: CX1, z0: CZ0, z1: CZ1, zc: CZC } = CH;
  const nz = (o) => CZC - o;                                                  // o ft north of the axis, as z
  const roofIn = (z) => 18.4 + 1.0926 * (21.6 - Math.abs(z - CZC)) - 1.2;     // the boards under the roof (its slope from the outside model)
  // the stage's front (sheet 5): a bow 22.4 ft wide, 6.7 ft before the proscenium in the middle, 3.1 at its ends, then
  // straight to the side stairs 12.8 ft from the axis
  const stageEdge = (z) => { const d = Math.abs(z - CZC); return d < 11.2 ? -83.3 - 3.6 * (d / 11.2) ** 2 : -86.9; };
  // the balcony (its heights GUESS: no section through it was drawn): a lobby along the front wall 10 ft over the hall's
  // floor, three risers up to the back tier, nine tiers of 2 1/2 ft down to the rail (the lines of sheets 7 and 14)
  const BAL = { lob: HF + 10, n: 9, front: -27.3, back: -4.6, drop: 0.45 };
  BAL.top = BAL.lob + 1.9;
  BAL.w = (BAL.back - BAL.front) / BAL.n;
  BAL.tierY = (i) => BAL.top - i * BAL.drop;                                  // tier i = 0..8 from the back
  BAL.tierX = (i) => [BAL.back - (i + 1) * BAL.w, BAL.back - i * BAL.w];
  const SCREEN = -10.5, HALFDOOR = 8.5;                                       // the middle of the partition stands forward (sheet 5)
  const box2 = (g, key, xa, xb, y0, y1, za, zb) => g.box(key, [Math.min(xa, xb), y0, Math.min(za, zb)], [Math.max(xa, xb), y1, Math.max(za, zb)]);
  const seatAt = (g, x, y, z) => {                                            // PHOTO 22: upholstered, round-shouldered backs, on standards
    box2(g, 'seat', x - 0.1, x + 1.3, y + 1.3, y + 1.6, z - 0.8, z + 0.8);
    const back = [[-0.8, 1.55], [0.8, 1.55], [0.84, 2.45], [0.7, 2.75], [0.42, 2.88], [-0.42, 2.88], [-0.7, 2.75], [-0.84, 2.45]];
    slab(g, { front: 'seat' }, (u, v, w) => V(x + 1.22 + (v - 1.55) * 0.24 + w, y + v, z + u), back, { w0: 0, w1: 0.2 });
    box2(g, 'seatFrame', x, x + 1.35, y, y + 2.1, z + 0.86, z + 0.94);
  };
  {
    const g = IN('chall'), fl = IN('floors'), tr = IN('trusses'), se = IN('seats'), cu = IN('curtains');
    up(fl, 'concrete', PRO, SCREEN, CZ0, CZ1, HF); up(fl, 'concrete', SCREEN, PART, CZ0, nz(HALFDOOR), HF); up(fl, 'concrete', SCREEN, PART, nz(-HALFDOOR), CZ1, HF);
    // ---- the stage: 4.1 ft over the hall's floor (six risers on the plan's side stairs; PHOTO 22 gives 4.1 to 4.2). A slab's
    // `front` is its lower face here and `back` the upper: until 2026-12-31 the upper one was left out, and there was no stage
    const edge = [];
    for (let i = 0; i <= 24; i++) { const z = nz(11.2) + 22.4 * i / 24; edge.push([stageEdge(z), z]); }
    const wellS = [[CX0 + 0.01, nz(13)], [CX0 + 0.01, CZ0 + 0.01], [-98.6, CZ0 + 0.01], [-98.6, CZ0 + 2.8], [-100.5, CZ0 + 2.8], [-100.5, nz(13)]];   // the stair down behind the curtain (sheet 5)
    slab(fl, { front: 'floorStage', back: 'floorStage', side: 'plaster', hole: 'plaster' }, PLAN,
      [[CX0, CZ1], [CX0, CZ0], [PRO - 0.3, CZ0], [PRO - 0.3, nz(12.8)], [-86.9, nz(12.8)], ...edge, [-86.9, nz(-12.8)], [PRO - 0.3, nz(-12.8)], [PRO - 0.3, CZ1]],
      { w0: HF, w1: STAGE, front: false, holes: [wellS] });
    // its edge: a narrow board over the white front
    for (let i = 0; i < edge.length - 1; i++) fl.beam('floorStage', V(edge[i][0], STAGE - 0.08, edge[i][1]), V(edge[i + 1][0], STAGE - 0.08, edge[i + 1][1]), 0.16, 0.16);
    // the side stairs along the proscenium wall, up toward the middle, each behind a cheek wall as high as the stage
    for (const s of [1, -1]) {
      flight(fl, 'floorStage', PRO + 1.6, nz(s * 16.9), 0, s, 2.8, 6, (STAGE - HF) / 6, 0.82, HF);
      box2(g, 'plaster', -87.05, -86.75, HF, STAGE, nz(s * 11.2), nz(s * 16.7));
      box2(fl, 'floorStage', PRO, -87.0, STAGE - 0.1, STAGE, nz(s * 11.2), nz(s * 12.8));
    }
    // the stair down to the basement in the north-west corner: five treads north along the rear wall, a corner, three east
    for (let k = 0; k < 5; k++) box2(g, 'woodMid', CX0, -100.5, STAGE - (k + 1) * 0.7 - 0.12, STAGE - (k + 1) * 0.7, nz(13 + k * 0.85), nz(13 + (k + 1) * 0.85));
    box2(g, 'woodMid', CX0, -100.5, STAGE - 4.4, STAGE - 4.2, nz(17.2), CZ0);
    up(g, 'woodDark', CX0, -98.6, CZ0, nz(13), HF + 0.02);
    balustrade(g, V(-100.4, STAGE, nz(11.9)), V(-100.4, STAGE, CZ0 + 2.8), 2.8); balustrade(g, V(-98.6, STAGE, CZ0 + 2.8), V(-98.6, STAGE, CZ0 + 0.4), 2.8);
    // the low platform before the stage, 17 1/2 ft wide, to a second curve (sheet 5; its height GUESS: one step)
    {
      const ap = [], front = [];
      for (let i = 0; i <= 16; i++) { const z = nz(8.75) + 17.5 * i / 16; ap.push([stageEdge(z) + 0.02, z]); front.push([-74.7 - 1.7 * ((z - CZC) / 8.75) ** 2, z]); }
      slab(fl, { front: 'floorStage', back: 'floorStage', side: 'woodDark' }, PLAN, [...ap.slice().reverse(), ...front], { w0: HF, w1: HF + 0.7, front: false });
      ramps.push({ flat: true, r: [-83.2, -76.4, nz(8.75), nz(-8.75)], y0: HF + 0.7 });
    }
    // ---- the proscenium wall: an opening 23.8 ft wide (sheet 5), springing 17.4 ft up and pointed at 26.9 (PHOTO 22),
    // a moulded plaster band round it that stops on small corbels, a pierced grille each side
    const AH = 11.9, AS = 17.4, AT = 26.9;
    // (flatter than two circles from the springing allow: each side a curve, upright at its foot, nearly straight to the point)
    const pArc = (h, top, n = 12) => { const R = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [h * ((1 - t) ** 2 + 2 * t * (1 - t) * 0.97), AS + (top - AS) * (2 * t * (1 - t) * 0.56 + t * t)]; }); return R.concat(R.slice(0, -1).reverse().map(([u, v]) => [-u, v])); };
    const prosc = (d, base, top = AT) => [[-AH - d, base], [AH + d, base], ...pArc(AH + d, top + d * 1.5)];
    {
      const contour = [[0, HF], [CZ1 - CZ0, HF], [CZ1 - CZ0, roofIn(CZ1)], [CZC - CZ0, roofIn(CZC)], [0, roofIn(CZ0)]];
      wallX(g, PL, PRO - 0.4, CZ0, CZ1, 0, 0, [prosc(0, STAGE).map(([u, v]) => [u + CZC - CZ0, v])], 0.8, contour);
      const P = frameP(V(PRO, 0, CZC), V(0, 0, -1), Y, V(-1, 0, 0));
      for (const [d0, d1, w] of [[0, 1.0, 0.16], [1.0, 1.35, 0.32]]) {
        const inn = pArc(AH + d0, AT + d0 * 1.5), out = pArc(AH + d1, AT + d1 * 1.5);
        slab(g, { front: 'plaster' }, P, [[AH + d0, AS - 0.9], [AH + d1, AS - 0.9], ...out, [-AH - d1, AS - 0.9], [-AH - d0, AS - 0.9], ...inn.slice().reverse()], { w0: -w, w1: 0 });
      }
      for (const s of [1, -1]) {
        box2(g, 'plaster', PRO, PRO + 0.42, AS - 1.4, AS - 0.9, nz(s * (AH - 0.05)), nz(s * (AH + 1.9)));
        const gr = [[-0.95, 11.1], [0.95, 11.1], ...pointedArc(0.95, 15.0, 15.9, 6)];
        g.face('grille', gr, [], (q) => P(q[0] + s * 15.35, q[1], -0.03), V(1, 0, 0), ([u, v]) => [(u + 0.95) / 1.9, (v - 11.1) / 4.8]);
      }
    }
    // ---- the curtains (PHOTO 22): a black velvet valance in seven swags filling the arch down to 14.5 ft, black legs, and a grey
    // curtain across the stage behind, with the college's seal hung on it (its figures left out)
    {
      const P = frameP(V(PRO - 1.2, 0, CZC), V(0, 0, -1), Y, V(-1, 0, 0)), n = 7, W = 2 * AH / n, low = [];
      for (let k = 0; k < n; k++) for (let i = k ? 1 : 0; i <= 8; i++) low.push([-AH + (k + i / 8) * W, 15.3 - 0.8 * Math.sin(Math.PI * i / 8)]);
      slab(cu, { front: 'curtainDark' }, P, [...low, ...pArc(AH + 0.3, AT + 0.4)], { w0: 0, w1: 0.1 });
      for (let k = 0; k < n; k++) for (let r = 0; r < 9; r++) {                 // the gathered folds, one over another
        const ya = 15.2 + r * 1.15, u0 = -AH + k * W;
        let prev = null;
        for (let i = 0; i <= 6; i++) {
          const u = u0 + W * i / 6, v = ya - 0.75 * Math.sin(Math.PI * i / 6), q = P(u, v, -0.1);
          if (prev && v < AS + (AT - AS) * (1 - Math.abs(u) / AH) - 0.4) cu.beam('curtainDark', prev, q, 0.3, 0.42, { up: Y });
          prev = q;
        }
      }
      const drape = (key, x, za, zb, y0, y1, fold = 0.55, d = 0.28) => {         // a hanging cloth in folds, seen from both sides
        const m = Math.max(2, Math.round(Math.abs(zb - za) / fold)), at = (i) => V(x + (i % 2 ? d : 0), 0, za + (zb - za) * i / m);
        for (let i = 0; i < m; i++) for (const s of [1, -1]) {
          const a = at(i), b = at(i + 1), nn = V(b.z - a.z, 0, a.x - b.x).normalize().multiplyScalar(s * Math.sign(zb - za));
          cu.quad(key, [a.clone().setY(y0), b.clone().setY(y0), b.clone().setY(y1), a.clone().setY(y1)], [[0, 0], [1, 0], [1, 1], [0, 1]], nn);
        }
      };
      K.drape = drape;
      for (const s of [1, -1]) drape('curtainDark', PRO - 2.2, nz(s * 10.5), nz(s * 14), STAGE, 17.5);
      drape('curtainGrey', -98.0, nz(11.6), nz(-14.5), STAGE + 0.05, 14.3, 0.6, 0.3);
      cu.beam('seatFrame', V(-97.9, 14.35, nz(12)), V(-97.9, 14.35, nz(-15)), 0.12, 0.12);
      cu.addBuffer('sealFace', new THREE.CircleGeometry(2.6, 40), new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-97.3, 9.9, nz(0.4)));
      cu.addBuffer('sealRim', new THREE.CylinderGeometry(2.62, 2.62, 0.12, 40, 1), new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(-97.52, 9.9, nz(0.4)));
    }
    // ---- set for a ceremony (PHOTO 22): a lectern on a low riser at the front, ten folding chairs before the curtain
    box2(fl, 'floorStage', -87.4, -84.4, STAGE, STAGE + 0.35, nz(-5.6), nz(2.9));
    {
      const zl = nz(-1.1), y = STAGE + 0.35;
      box2(g, 'woodMid', -86.3, -85.0, y, y + 0.25, zl - 0.95, zl + 0.95);
      box2(g, 'woodMid', -86.1, -85.2, y + 0.25, y + 3.4, zl - 0.75, zl + 0.75);
      for (const s of [1, -1]) slab(g, { front: 'woodDark' }, frameP(V(-85.2, y, zl), V(0, 0, -1), Y, V(-1, 0, 0)), [[s * 0.35 - 0.24, 0.6], [s * 0.35 + 0.24, 0.6], ...pointedArc(0.24, 2.6, 3.0, 5).map(([u, v]) => [u + s * 0.35, v])], { w0: -0.05, w1: 0 });
      g.obox('woodMid', V(-85.7, y + 3.6, zl), V(0.94, 0.34, 0).normalize(), V(-0.34, 0.94, 0).normalize(), V(0, 0, 1), [0.75, 0.08, 1.0]);
      for (let i = 0; i < 10; i++) {
        const z = nz(9 - i * 2), x = -94.2;
        g.obox('chair', V(x + 0.7, STAGE + 1.45, z), V(1, 0, 0), Y, V(0, 0, 1), [0.65, 0.05, 0.66]);
        for (const s of [1, -1]) { g.beam('chair', V(x - 0.25, STAGE + 2.75, z + s * 0.7), V(x + 1.35, STAGE, z + s * 0.7), 0.1, 0.13); g.beam('chair', V(x + 1.3, STAGE + 1.45, z + s * 0.62), V(x - 0.1, STAGE, z + s * 0.62), 0.1, 0.13); }
        for (const h of [2.2, 2.6]) g.beam('chair', V(x - 0.2 + (2.75 - h) * 0.58, STAGE + h, z - 0.7), V(x - 0.2 + (2.75 - h) * 0.58, STAGE + h, z + 0.7), 0.07, 0.25);
      }
    }
    // the stage's ceiling (plaster: sheet 12), at the eaves (GUESS)
    down(g, 'ceil', CX0, PRO - 1.4, CZ0, CZ1, 18.3);
    // ---- the closed windows, filled flush inside: "The three-part Decorated Gothic rear window ... has been bricked up above
    // the first-floor level" (DATA); the outer lights of the stage's side windows and the south window under the balcony (sheets 5, 14)
    box2(g, 'plaster', CX0 - 0.1, CX0 + 0.03, HF, 21.5, 161.4, 183.2);
    for (const [zw, s] of [[CZ0, 1], [CZ1, -1]]) for (const u of [-1, 1]) box2(g, 'plaster', -97.5 + u * 1.55, -97.5 + u * 4.6, HF, 14.9, zw - s * 0.1, zw + s * 0.03);
    box2(g, 'plaster', -26.6, -17.4, HF, 14.9, CZ1 - 0.03, CZ1 + 0.1);
    // ---- the open windows (sheet 27 J; PHOTO 22): the wall comes up to a sill 4.3 ft over the floor, leaded lights above;
    // curtains drawn back each side. North: three (the arcade and the wing join the rest of that wall)
    for (const [zw, s, xs] of [[CZ0, 1, [-81.8, -67.2, -52.4]], [CZ1, -1, [-81.8, -67.2, -52.4, -37.1]]]) {
      const zg = zw - s * 0.76;                                                // just inside the glass
      for (const x of xs) {
        box2(g, 'plaster', x - 4.45, x + 4.45, HF, 1.9, zw - s * 0.3, zw + s * 0.03);
        box2(g, 'plaster', x - 4.7, x + 4.7, 1.75, 1.95, zw - s * 0.8, zw + s * 0.2);
        for (let i = 0; i < 3; i++) for (const k of [1, 2]) { const u = x - 4.4 + 8.8 * i / 3 + 0.18 + k * 0.86; g.box('lead', [u - 0.025, 1.9, zg - 0.02], [u + 0.025, 13.9, zg + 0.02]); }
        for (let v = 3.0; v < 13.6; v += 1.15) g.box('lead', [x - 4.4, v - 0.025, zg - 0.02], [x + 4.4, v + 0.025, zg + 0.02]);
        for (const d of [-1, 1]) for (let k = 0; k < 6; k++) {                    // each curtain in six folds
          const xa = x + d * (3.5 + k * 0.36);
          cu.addBuffer('curtain', new THREE.CylinderGeometry(0.2, 0.25, 15.1, 6, 1), new THREE.Matrix4().makeTranslation(xa, 8.75, zw + s * (k % 2 ? 0.42 : 0.24)));
        }
        cu.beam('seatFrame', V(x - 5.7, 16.35, zw + s * 0.3), V(x + 5.7, 16.35, zw + s * 0.3), 0.1, 0.1);
      }
    }
    for (const x of [-81.8, -67.2]) for (let k = 0; k < 9; k++) box2(g, 'plaster', x - 1.8 + k * 0.4, x - 1.5 + k * 0.4, HF + 0.3, HF + 2.6, CZ0 + 0.15, CZ0 + 0.7);   // the radiators under the north windows
    // ---- the ramp down from the arcade's double door (sheet 5: "DN", 8 ft long, 4.9 wide, no risers drawn)
    {
      const xa = -39.8, xb = -34.9, zb = CZ0 + 8.1;
      slab(fl, { front: 'concrete' }, frameP(V(xa, 0, CZ0), V(0, 0, 1), Y, V(1, 0, 0)), [[0, HF], [8.1, HF], [0, F1]], { w0: 0, w1: xb - xa });
      ramps.push({ slope: true, r: [xa, xb, CZ0 - 0.4, zb], ya: F1, yb: HF, za: CZ0 });
      // the pair of doors, standing open into the arcade (sheet 5)
      const ar = AR('arcade');
      for (const [x, sg] of [[-39.7, 1], [-34.9, -1]]) leaf(ar, frameP(V(x, F1, 150.65), V(0, 0, -1), Y, V(sg, 0, 0)), 2.35, 7.4, { cols: 1, rows: 3 });
    }
    // ---- the trusses (PHOTO 22; DATA: "eight wooden trusses, laminated and bolted together"), over the piers between the
    // windows (sheets 7, 14): principal rafters, a short collar with a king post through it to a carved drop, and a laminated
    // arch from corbels about 11 ft up, tied to the wall by a stub at the plate
    const TX = [-98.5, -88.3, -74.4, -60.0, -44.7, -29.5, -14.5, -1.0];
    for (const x of TX) {
      const hw = (CZ1 - CZ0) / 2, plate = roofIn(CZ0 + 0.01), col = 33.0, ridge = roofIn(CZC);
      for (const s of [1, -1]) {
        const zw = CZC + s * hw, y0 = HF + 11.2, H = col - 0.8 - y0, R = (hw * hw + H * H) / (2 * hw), amax = Math.asin(Math.min(1, H / R));
        tr.beam('truss', V(x, plate - 0.55, zw), V(x, ridge - 0.65, CZC), 0.75, 1.0, { up: Y });
        for (const [dy, r1, r0] of [[0, 0.46, 0.4], [-0.5, 0.36, 0.28], [-1.0, 0.24, 0.12]]) tr.addBuffer('truss', new THREE.CylinderGeometry(r1, r0, 0.5, 8, 1), new THREE.Matrix4().makeTranslation(x, y0 - 0.25 + dy, zw - s * 0.45));   // the corbel
        let prev = null;
        for (let i = 0; i <= 14; i++) {                                         // the arch, with a moulding under it
          const a = amax * i / 14, p = V(x, y0 + R * Math.sin(a), zw - s * (0.45 + (R - R * Math.cos(a)) * (hw - 0.45) / hw));
          if (prev) { tr.beam('truss', prev, p, 0.62, 0.95, { up: V(0, 0, 1) }); tr.beam('truss', prev, p, 0.3, 1.2, { up: V(0, 0, 1) }); }
          prev = p;
        }
        box2(tr, 'truss', x - 0.35, x + 0.35, plate - 1.7, plate - 0.9, zw, zw - s * 2.6);       // the stub at the plate
      }
      tr.box('truss', [x - 0.38, col - 0.45, CZC - 6.4], [x + 0.38, col + 0.45, CZC + 6.4]);
      tr.box('truss', [x - 0.4, col - 1.9, CZC - 0.4], [x + 0.4, ridge - 0.5, CZC + 0.4]);
      tr.box('truss', [x - 0.6, col - 2.2, CZC - 0.6], [x + 0.6, col - 1.9, CZC + 0.6]);
      tr.addBuffer('truss', new THREE.CylinderGeometry(0.42, 0.1, 1.1, 8, 1), new THREE.Matrix4().makeTranslation(x, col - 2.75, CZC));
    }
    for (const s of [1, -1]) for (let k = 1; k <= 8; k++) {                                     // the purlins, eight a side (PHOTO 22)
      const z = CZC + s * (CZ1 - CZ0) / 2 * (1 - k / 9);
      tr.box('truss', [CX0, roofIn(z) - 0.7, z - 0.17], [CX1, roofIn(z) + 0.15, z + 0.17]);
    }
    tr.box('truss', [CX0, roofIn(CZC) - 0.8, CZC - 0.3], [CX1, roofIn(CZC), CZC + 0.3]);
    for (const s of [1, -1]) {                                                                 // the boards, the wall plates
      const za = CZC + s * (CZ1 - CZ0) / 2, A = V(CX0, roofIn(za), za), B = V(CX1, roofIn(za), za), C = V(CX1, roofIn(CZC), CZC), Dd = V(CX0, roofIn(CZC), CZC);
      tr.quad('roofBoards', [A, B, C, Dd], [[CX0, 0], [CX1, 0], [CX1, 24], [CX0, 24]], V(0, -1, -s * 1.09).normalize());
      box2(tr, 'truss', CX0, CX1, roofIn(za) - 0.6, roofIn(za), za, za - s * 0.5);
    }
    // pairs of candle brackets under the corbels, a loudspeaker on the third truss each side (PHOTO 22)
    for (const x of [-74.4, -60.0, -44.7]) for (const [zw, s] of [[CZ0, 1], [CZ1, -1]]) {
      box2(g, 'seatFrame', x - 0.12, x + 0.12, HF + 6.4, HF + 7.4, zw, zw + s * 0.12);
      for (const d of [-0.35, 0.35]) {
        g.beam('seatFrame', V(x, HF + 6.8, zw + s * 0.1), V(x + d, HF + 6.9, zw + s * 0.5), 0.07, 0.07);
        g.addBuffer('plaster', new THREE.CylinderGeometry(0.08, 0.08, 0.6, 6, 1), new THREE.Matrix4().makeTranslation(x + d, HF + 7.25, zw + s * 0.5));
        g.addBuffer('lamp', new THREE.SphereGeometry(0.1, 6, 5).scale(1, 1.7, 1), new THREE.Matrix4().makeTranslation(x + d, HF + 7.7, zw + s * 0.5));
      }
      if (x === -74.4) box2(g, 'plaster', x + 0.5, x + 1.2, 9.2, 13.4, zw + s * 0.5, zw + s * 1.3);
    }
    // ---- the seats (PHOTO 22; DATA: "auditorium seating"): a wide middle block of ten, not centred, an aisle each side, four by the
    // north wall and three by the south; rows 2 ft 9 in. apart, from the low platform to the partition
    for (let x = -73.6; x < SCREEN - 3; x += 2.75) for (const [o0, n, w] of [[-10.4, 10, 1.85], [12.5, 4, 1.8], [-19.3, 3, 1.85]]) for (let i = 0; i < n; i++) {
      if (o0 === 12.5 && x > -42.5 && x < -33.5) continue;                      // the ramp from the arcade
      seatAt(se, x, HF, nz(o0 + (i + 0.5) * w));
    }
    // the lamps (PHOTO 22: pairs hung from the trusses on chains, 9 ft from the axis, a bowl under a broad rim, 17.3 ft up)
    for (const x of [-74.4, -60.0, -44.7, -29.5]) for (const z of [nz(9.1), nz(-9.1)]) {
      const y = 17.3;
      g.beam('seatFrame', V(x, y + 2.6, z), V(x, roofIn(z) - 1.4, z), 0.07, 0.07);
      g.addBuffer('seatFrame', new THREE.CylinderGeometry(0.12, 0.34, 1.0, 10, 1), new THREE.Matrix4().makeTranslation(x, y + 2.1, z));
      g.addBuffer('seatFrame', new THREE.CylinderGeometry(0.35, 1.05, 0.35, 16, 1), new THREE.Matrix4().makeTranslation(x, y + 1.5, z));
      g.addBuffer('lamp', new THREE.SphereGeometry(0.55, 14, 10).scale(1, 1.4, 1), new THREE.Matrix4().makeTranslation(x, y + 0.75, z));
    }
    skirt(g, PRO, CZ0, PART, CZ0, HF, 0, 1); skirt(g, PRO, CZ1 - 0.06, PART, CZ1 - 0.06, HF, 0, -1);
  }
  // ---- the stairhall under the balcony (sheet 12: "STAIRHALL, plaster walls and ceiling, vinyl tile floor"; "2x4 studwall w/
  // plywood paneling"). The middle of the partition stands 3 ft forward as a screen, and one comes in round its ends by a door
  // on each side. A floor 9 ft wide runs to the great window between two flights down to the entrance; a stair up to the
  // balcony on the north round the corner, another in the turret on the south (sheets 5, 7)
  const NR = (BAL.lob - HF) / 19, TR = (BAL.lob - HF) / 20;                      // their risers (the counts read from the plans)
  const WX0 = -2.5, FX0 = CX1 - 4.7;                                            // the wells' inner edge; the flights down
  const TUR = { x0: -6.9, x1: -0.9, z1: 200.6, mid: -3.9 };                      // the turret's stair, inside
  {
    const g = IN('cfront'), fl = IN('floors'), h1 = BAL.lob - 0.9;
    up(fl, 'vinyl', PART, WX0, CZ0, CZ1, HF); up(fl, 'vinyl', SCREEN, PART, nz(HALFDOOR), nz(-HALFDOOR), HF); up(fl, 'vinyl', WX0, CX1, nz(4.55), nz(-4.55), HF);
    const CB = K1('compBoard');
    wallX(g, CB, SCREEN, nz(HALFDOOR + 0.2), nz(-HALFDOOR - 0.2), HF, h1, [], 0.3);
    wallX(g, CB, PART, CZ0, nz(HALFDOOR), HF, h1, [], 0.3); wallX(g, CB, PART, nz(-HALFDOOR), CZ1, HF, h1, [], 0.3);
    for (const s of [1, -1]) {
      box2(g, 'compBoard', SCREEN, PART + 0.15, HF + 7.1, h1, nz(s * (HALFDOOR - 0.15)), nz(s * (HALFDOOR + 0.15)));    // over each door
      leaf(g, frameP(V(SCREEN + 0.4, HF, nz(s * (HALFDOOR - 0.2))), V(0, 0, s), Y, V(-1, 0, 0)), 2.5, 7.0, { cols: 1, rows: 2 });      // its leaf, folded back on the screen
      // the wells, their walls and the flights down, nine risers to a landing in the dark (the entrance below is not drawn)
      const za = nz(s * 4.55), zb = s > 0 ? CZ0 : CZ1;
      wallX(g, PL, WX0, Math.min(za, zb), Math.max(za, zb), -9.4, HF, [], 0.2); wallZ(g, PL, za, WX0, CX1, -9.4, HF, [], 0.2);
      for (let k = 0; k < 9; k++) box2(g, 'woodMid', FX0, CX1, HF - (k + 1) * 0.68 - 0.6, HF - (k + 1) * 0.68, nz(s * (4.65 + k * 0.9)), nz(s * (4.65 + (k + 1) * 0.9)));
      up(g, 'vinyl', WX0, CX1, Math.min(za, zb), Math.max(za, zb), -9.3);
      balustrade(g, V(WX0, HF, nz(s * 4.55)), V(WX0, HF, nz(s * (s > 0 ? 15.8 : 19.5))), 2.8);
    }
    // the north stair: three risers north, three east round the corner, thirteen south along the front wall (19 of 6 1/4 in.)
    const xw = (PART + -3.9) / 2, ww = -3.9 - PART;
    flight(g, 'woodDark', xw, nz(14.3), 0, -1, ww, 3, NR, 0.9, HF);
    box2(g, 'woodDark', PART, -3.9, HF, HF + 3 * NR, nz(16.1), CZ0);
    ramps.push({ flat: true, r: [PART, -3.9, CZ0, nz(16.1)], y0: HF + 3 * NR });
    flight(g, 'woodDark', -3.9, (CZ0 + nz(16.1)) / 2, 1, 0, nz(16.1) - CZ0, 3, NR, 0.9, HF + 3 * NR);
    box2(g, 'woodDark', -2.1, CX1, HF + 6 * NR - 0.6, HF + 6 * NR, nz(16.1), CZ0);
    ramps.push({ flat: true, r: [-2.1, CX1, CZ0, nz(16.1)], y0: HF + 6 * NR });
    flight(g, 'woodDark', CX1 - 1.65, nz(16.1), 0, 1, 3.3, 13, NR, 0.86, HF + 6 * NR, { solid: false });
    balustrade(g, V(CX1 - 3.3, HF + 6 * NR, nz(16.1)), V(CX1 - 3.3, BAL.lob, nz(5.8)), 2.8);
    // the turret's stair: ten risers south, a half landing, ten back north to the lobby; lined in plaster
    flight(g, 'woodDark', TUR.x0 + 1.4, nz(-18.3), 0, 1, 2.8, 10, TR, 0.7, HF);
    box2(g, 'woodDark', TUR.x0, TUR.x1, HF + 10 * TR - 0.5, HF + 10 * TR, nz(-24.6), TUR.z1);
    ramps.push({ flat: true, r: [TUR.x0, TUR.x1, nz(-24.6), TUR.z1], y0: HF + 10 * TR });
    flight(g, 'woodDark', TUR.x1 - 1.4, nz(-24.6), 0, -1, 2.8, 10, TR, 0.7, HF + 10 * TR, { solid: false });
    {
      const zi = CZ1, ho = [];
      wallZ(g, PL, TUR.z1 + 0.1, TUR.x0, TUR.x1, HF, 13.3, ho, 0.2);
      wallX(g, PL, TUR.x0 - 0.1, zi, TUR.z1, HF, 13.3, ho, 0.2); wallX(g, PL, TUR.x1 + 0.1, zi, TUR.z1, HF, 13.3, ho, 0.2);
      down(g, 'ceil', TUR.x0, TUR.x1, zi, TUR.z1, 13.3); up(fl, 'vinyl', TUR.x0, TUR.x1, zi, TUR.z1, HF);
      balustrade(g, V(TUR.mid, HF + 2 * TR, nz(-19.5)), V(TUR.mid, HF + 10 * TR, nz(-24.6)), 2.6);
    }
    skirt(g, PART + 0.15, CZ1 - 0.06, TUR.x0, CZ1 - 0.06, HF, 0, -1);
  }
  // ---- the balcony (sheets 7, 14): the lobby's wood floor and the two rooms beside the seating block, one floor with openings for the
  // stairs; the block between "PANELED WOOD PARTITIONS", canted in front, with three steps up into it at two places
  {
    const g = IN('balcony'), fl = IN('floors'), xr = BAL.tierX(3)[0];               // the rooms' front partition
    const holeN = [[CX1 - 3.3, CZ0 + 0.01], [CX1 - 0.01, CZ0 + 0.01], [CX1 - 0.01, nz(5.8)], [CX1 - 3.3, nz(5.8)]];
    const holeN2 = [[-6.0, CZ0 + 0.01], [CX1 - 3.32, CZ0 + 0.01], [CX1 - 3.32, nz(16.1)], [-6.0, nz(16.1)]];
    const holeS = [[TUR.x0, nz(-18.3)], [TUR.x1, nz(-18.3)], [TUR.x1, CZ1 - 0.01], [TUR.x0, CZ1 - 0.01]];
    slab(fl, { front: 'ceil', back: 'floorWood', side: 'woodDark', hole: 'woodDark' }, PLAN, [[xr, CZ0], [CX1, CZ0], [CX1, CZ1], [xr, CZ1]], { w0: BAL.lob - 0.9, w1: BAL.lob, holes: [holeN.concat([]), holeN2, holeS] });
    balustrade(g, V(CX1 - 3.4, BAL.lob, nz(5.8)), V(CX1 - 3.4, BAL.lob, nz(16)), 2.8); balustrade(g, V(-6.1, BAL.lob, nz(16)), V(CX1 - 3.4, BAL.lob, nz(16)), 2.8);
    balustrade(g, V(TUR.x0, BAL.lob, nz(-18.2)), V(TUR.mid, BAL.lob, nz(-18.2)), 2.8);
    // the tiers: four between the partitions, five the full width
    for (let i = 0; i < BAL.n; i++) {
      const [xa, xb] = BAL.tierX(i), y = BAL.tierY(i), za = i < 4 ? nz(8) : CZ0, zb = i < 4 ? nz(-8) : CZ1;
      box2(fl, 'floorWood', xa, xb, i < 4 ? BAL.lob : y - 0.9, y, za, zb);
      ramps.push({ flat: true, r: [xa - 0.4, xb + 0.4, za, zb], y0: y });
      // seats (GUESS: the plan says only "WOOD SEATING STEPS"), an aisle in the middle and one along each wall
      for (let k = 0; k < 9; k++) for (const s of [1, -1]) { const o = 2.2 + k * 1.75; if (o < (i < 4 ? 6.8 : 17)) seatAt(IN('seats'), xa + 0.35, y, nz(s * o)); }
    }
    for (const [oa, ob] of [[2.5, 6.2], [-7.8, -4.2]]) flight(fl, 'floorWood', BAL.back + 1.3, nz((oa + ob) / 2), -1, 0, ob - oa, 3, 1.9 / 3, 0.62, BAL.lob);
    const ph = BAL.top + 3.0, panel = (P, L) => slab(g, { front: 'woodMid' }, P, rect(0, L, BAL.lob, ph), { w0: -0.12, w1: 0.12, recesses: Array.from({ length: Math.max(1, Math.round(L / 2.4)) }, (_, i, a) => { const n = Math.max(1, Math.round(L / 2.4)), p = L / n; void a; return { poly: rect(i * p + 0.3, (i + 1) * p - 0.3, BAL.lob + 0.4, ph - 0.4), depth: 0.05 }; }) });
    const run = (xa, oa, xb, ob) => { const A = V(xa, 0, nz(oa)), d = V(xb, 0, nz(ob)).sub(A), L = d.length(); d.normalize(); panel(frameP(A, d, Y, V(-d.z, 0, d.x)), L); };
    for (const s of [1, -1]) { run(BAL.back, s * 8, -12.4, s * 8); run(-12.4, s * 8, xr, s * 10); run(xr, s * 10, xr, s * 20); }
    run(BAL.back, 6.2, BAL.back, 8); run(BAL.back, 2.5, BAL.back, -4.2);
    // the soffit under the five long tiers, and the paneled front (the rail)
    const yF = BAL.tierY(BAL.n - 1);
    g.quad('ceil', [V(BAL.front, yF - 0.95, CZ0), V(BAL.front, yF - 0.95, CZ1), V(xr, BAL.lob - 0.92, CZ1), V(xr, BAL.lob - 0.92, CZ0)], [[0, 0], [40, 0], [40, 13], [0, 13]], V(-0.1, -1, 0).normalize());
    slab(g, { front: 'woodMid' }, frameP(V(BAL.front - 0.5, 0, CZ0), V(0, 0, 1), Y, V(1, 0, 0)), rect(0, CZ1 - CZ0, yF - 1.4, yF + 2.8), { w0: 0, w1: 0.5, recesses: Array.from({ length: 12 }, (_, i) => ({ poly: rect(0.6 + i * 3.32, 3.6 + i * 3.32, yF - 0.6, yF + 2.2), depth: 0.08 })) });
  }

  // ======================================================== rooms for walking (canStand) and the way between them (via)
  const areas = [                                                          // [id, x0, x1, z0, z1, floor]
    ['hall', XR, XF, -ZH, ZH, F1], ['corr', XA, XW, -ZE - 1.6, ZE + 1.6, F1], ['arch', XW - 0.2, XR + 0.2, -8, 8, F1],
    ['m101', XR, XF, ZH1, ZE, F1], ['m113', XR, XF, -ZE, -ZH1, F1], ['m106', LX0, LX1, 11, ZE, F1], ['m107', LX0, LX1, -ZE, -11, F1],
    ['tower', TW.x0, TW.x1 + 2.8, -TW.z + ST.w, TW.z - ST.w, F1], ['arcS', XA, XW, ZE, 150.71, F1], ['arcN', XA, XW, -150.5, -ZE, F1],
    ['chall', PRO, PART, CZ0, CZ1, HF], ['cfront', SCREEN, CX1, CZ0, CZ1, HF],
    ['cstage', CX0, PRO - 0.8, CZ0, CZ1, STAGE], ['cfore', PRO, -83.0, nz(12.8), nz(-12.8), STAGE],
    ['clob', BAL.back, CX1, CZ0, CZ1, BAL.lob], ['clob', BAL.tierX(3)[0], CX1, CZ0, nz(8), BAL.lob], ['clob', BAL.tierX(3)[0], CX1, nz(-8), CZ1, BAL.lob],   // the lobby and the rooms beside the seats
    ['r204', XA, XF, -ZE, ZE, F2], ['plat', XF - 6.0, 3.0, -9.5, 9.5, F2 + 1.42], ['t2', ST.land + 4 * ST.t, TW.x1 + 2.8, -TW.z, TW.z, F2],
    ['tower', ST.foot - 0.1, TW.x1 + 2.8, -TW.z, TW.z, F1],                 // the floor before the flights' feet
  ];
  // the doorways, as floor (no margin): [x0, x1, z0, z1, floor]
  const doorways = [
    [XW - 1.0, XR + 1.0, -8.2, 8.2, F1], [-46.4, -42.6, -8.2, 8.2, F1], [-46.4, -42.6, 17.9, 22.9, F1], [-46.4, -42.6, -23.3, -18.3, F1],
    [-42.2, -30.3, ZE - 0.6, ZE + 2.2, F1], [-42.2, -30.3, -ZE - 2.2, -ZE + 0.6, F1], [-46.4, -42.6, -2.3, 2.3, F2],
    [-39.4, -35.2, 150.0, 152.9, F1], [SCREEN + 0.5, PART - 0.3, nz(9.4), nz(7.6), HF], [SCREEN + 0.5, PART - 0.3, nz(-7.6), nz(-9.4), HF],
    [-92, -89.4, CZC - 10.2, CZC + 10.2, STAGE],
    [XR + 8.9, XR + 13.4, ZH - 0.3, ZH1 + 0.6, F1], [XR + 8.9, XR + 13.4, -ZH1 - 0.6, -ZH + 0.3, F1],
  ];
  const inA = (a, x, z, m = 0.4) => x > a[1] + m && x < a[2] - m && z > a[3] + m && z < a[4] - m;
  const canStandIn = (x, z, y) => {
    let best = null;
    for (const r of ramps) {
      let sy = null;
      if (r.slope) { if (x > r.r[0] + 0.3 && x < r.r[1] - 0.3 && z > r.r[2] && z < r.r[3] + 0.3) sy = r.ya + (r.yb - r.ya) * Math.min(1, Math.max(0, (z - r.za) / (r.r[3] - r.za))); } else if (r.flat) { if (x > r.r[0] + 0.2 && x < r.r[1] - 0.2 && z > r.r[2] + 0.2 && z < r.r[3] - 0.2) sy = r.y0; } else sy = rampY(r, x, z);
      if (sy !== null && Math.abs(sy - y) < 2.2 && (best === null || Math.abs(sy - y) < Math.abs(best - y))) best = sy;
    }
    if (best !== null) return best;
    for (const a of areas) if (Math.abs(a[5] - y) < 2.4 && inA(a, x, z)) {
      const o = Math.abs(z - CZC);
      if (a[0] === 'chall' && ((o < 17 && x < stageEdge(z) + 0.4) || (o < 9 && x > SCREEN - 0.5))) continue;
      if (a[0] === 'cfore' && x > stageEdge(z) - 0.3) continue;
      if (a[0] === 'cstage' && x < -98.2 && z < nz(11.6)) continue;                       // the stair down behind the curtain
      if (a[0] === 'cfront' && ((o > 4.2 && x > WX0 - 0.4) || (o > 8.1 && x < PART + 0.5))) continue;   // the wells; the hall's side of the partition
      if (a[0] === 'clob' && ((x < -12 && o < 10.5) || (x > CX1 - 3.8 && z < nz(5.9)) || (x > -6.2 && z < nz(15.6)) || (x > TUR.x0 - 0.2 && z > nz(x > TUR.mid ? -18.4 : -17.8)))) continue;   // the stairs
      return a[5];
    }
    for (const [a, b, c, d, fy] of doorways) if (x > a && x < b && z > c && z < d && Math.abs(fy - y) < 2.4) return fy;
    return null;
  };
  // the room graph: [a, b, the doorway's x, z, floor] and the stairs' own paths
  const links = [
    ['hall', 'arch', XR - 0.2, 0], ['arch', 'corr', XW - 0.8, 0], ['hall', 'm101', XR + 11.2, ZH + 0.8], ['hall', 'm113', XR + 11.2, -ZH - 0.8],
    ['corr', 'm106', -44.2, 20.4], ['corr', 'm107', -44.2, -20.8], ['corr', 'tower', -44.6, 0], ['corr', 'arcS', -36.3, ZE + 0.8], ['corr', 'arcN', -36.3, -ZE - 0.8],
    ['arcS', 'chall', -37.3, CZ0 + 1.0, 'steps'], ['chall', 'cfront', 0, 0, 'screen'], ['r204', 'plat', XF - 6.5, 0], ['t2', 'r204', -44.6, 0],
    ['tower', 't2', 0, 0, 'stair'], ['cfront', 'clob', 0, 0, 'cstair'], ['chall', 'cfore', 0, 0, 'stage'],
    ['cfore', 'cstage', PRO - 0.4, CZC],
  ];
  const { r: SR, t: STt } = ST;
  const paths = {
    stair: [[-46.8, F1, 7.2], [ST.land + 0.3, SR * 14, 7.2], [-62.8, SR * 14, 6.6], [-62.8, SR * 16, 2.6], [-60.6, SR * 16, 0], [ST.land + 4 * STt + 1.6, F2, 0]],
    steps: [[-37.3, F1, CZ0 - 1.0], [-37.3, F1, CZ0], [-37.3, HF, CZ0 + 8.6], [-37.3, HF, nz(10.3)]],
    screen: [[-14, HF, nz(10.3)], [-9.0, HF, nz(10.3)], [-9.0, HF, nz(7.4)], [-6.0, HF, nz(6.0)]],
    cstair: [[-5.6, HF, nz(13.4)], [-5.6, HF + 3 * NR, nz(17.8)], [CX1 - 1.65, HF + 6 * NR, nz(17.8)], [CX1 - 1.65, BAL.lob, nz(5.2)], [-1.6, BAL.lob, nz(3)]],
    stage: [[-80, HF, nz(18.2)], [PRO + 1.6, HF, nz(18.2)], [PRO + 1.6, STAGE, nz(12.2)], [-88.2, STAGE, nz(7)]],
  };
  const centres = {};
  for (const a of areas) centres[a[0]] = [(a[1] + a[2]) / 2, (a[3] + a[4]) / 2, a[5]];
  centres.chall = [-50, nz(10.3), HF];                                          // the north aisle
  centres.cfront = [-5.6, CZC, HF];
  centres.clob = [-1.6, nz(3), BAL.lob];
  centres.tower = [-55, 0, F1];
  centres.cfore = [-88.2, CZC, STAGE];
  const roomOf = (x, z, fy) => {
    let id = null, bd = Infinity;
    for (const a of areas) if (inA(a, x, z, -0.6) && Math.abs(a[5] - fy) < 3.2) { const d = Math.abs(a[5] - fy); if (d < bd) { bd = d; id = a[0]; } }
    if (!id && x > TW.x0 - 0.5 && x < TW.x1 + 3 && Math.abs(z) < TW.z + 0.5) id = fy > 12.5 ? 't2' : 'tower';
    if (!id && x > SCREEN && x < CX1 + 0.5 && z > CZ0 - 0.5 && z < CZ1 + 0.5) id = fy > HF + 4 ? 'clob' : 'cfront';
    if (!id && x > PART - 30 && x < PART && z > CZ0 && z < CZ1 && fy > HF + 6) id = 'clob';                 // the seats: up from the lobby
    return id;
  };
  const via = (a, b, eye) => {
    const ra = roomOf(a.x, a.z, a.y - eye), rb = roomOf(b.x, b.z, b.y - eye);
    if (!ra || !rb || ra === rb) return [];
    const prev = { [ra]: null }, q = [ra];
    while (q.length) {
      const n = q.shift();
      if (n === rb) break;
      for (const l of links) for (const [p, o] of [[l[0], l[1]], [l[1], l[0]]]) if (p === n && !(o in prev)) { prev[o] = { from: n, l }; q.push(o); }
    }
    if (!(rb in prev)) return [];
    const hops = [];
    for (let n = rb; prev[n]; n = prev[n].from) hops.unshift({ from: prev[n].from, to: n, l: prev[n].l });
    const pts = [];
    const E = (x, y, z) => new THREE.Vector3(x, y + eye, z);
    for (const { from, to, l } of hops) {
      if (l[4]) {
        const p = paths[l[4]], fwd = l[0] === from;
        pts.push(...(fwd ? p : [...p].reverse()).map(([x, y, z]) => E(x, y, z)));
        continue;
      }
      const cf = centres[from], ct = centres[to];
      const toward = (c) => { const dx = c[0] - l[2], dz = c[1] - l[3], L = Math.hypot(dx, dz) || 1; return [l[2] + dx / L * 1.5, l[3] + dz / L * 1.5]; };
      const [fx, fz] = toward(cf), [tx, tz] = toward(ct);
      pts.push(E(fx, cf[2], fz), E(tx, ct[2], tz));
    }
    return pts;
  };
  return { canStandIn, via, roomOf, ramps };
}
