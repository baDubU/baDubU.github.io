// God's Acre, the Campbell family cemetery on the hill above the Campbell Mansion, Bethany, West Virginia: the 3D model,
// built in code.
//
// Units are FEET. Axes: x = east, y = up, z = south. The origin is the middle of the walled ground; y = 0 is the grass
// in its north-west corner, the lowest corner (the ground inside rises to the east and a little to the south).
//
// Sources (see planning/3d-models/gods-acre/MODEL-SPEC.md):
//   SURVEY  HABS WV-212, addendum, 1991 sheet 5 of 11, "Campbell Cemetery Site Plan, Existing Plant Material" (June 1991,
//           1" = 10'): the wall, drawn stone by stone, the steps, the monuments it names (A. Campbell, Pendleton,
//           Richardson, Myers, Barclay, Hagerman, Nave, the Campbell Mausoleum) and every tree and shrub; sheet 6 of 11,
//           "Road to Campbell Cemetery": the lane.
//   GUIDE   the cemetery's own "Guide to the Campbell Family Cemetery" (the site's photograph godsacre09.jpg): where each
//           numbered grave lies, fitted to the survey at its monuments (research/guide-graves.py), and the site's table
//           of grave numbers and names (godsacre.htm).
//   PHOTO   the site's photographs (godsacre01-21, the Campbell, Pendleton, Richardson and Barclay pages; 2008, 2012).
//   SITE    the site's God's Acre page: the wall of hand-hewn stone, "seven feet high - three feet beneath the ground and
//           four above", from a grist mill operator on Buffalo Creek; the steps over it.
//   LIDAR   the lie of the ground: the USGS 3DEP bare-earth lidar, fitted to the wall (2026-12-02)
//   GUESS   the shapes of the ordinary headstones, the woods.
import * as THREE from 'three';
import { V, Y, Geo, std, meshes, seeded, placeTrees, treeMeshes, slab, drape } from '../kit.js';
import { GRAVES, UNPLACED } from './gods-acre-graves.js';
import { LEVELS } from './gods-acre-levels.js';
import { addStoneTextures, stoneMaterials, buildMonuments, headstone, footstone, stoneKind, TEXTS } from './gods-acre-stones.js';

// ------------------------------------------------------------------ the plan (SURVEY)
// The wall's centre line, corner to corner: north-west, north-east, south-east, south-west. Measured on the survey sheet
// (scanned at 40 px to the foot): about 163 ft east to west and 201 ft north to south, not quite square.
const CORNERS = [[-80.88, -100.98], [81.93, -99.58], [79.82, 101.37], [-80.88, 99.08]];
export const D = {
  T: 1.45,                                   // the wall's thickness (SURVEY: 1.35-1.9 ft on the sheet)
  above: 4.0,                                // "four above" the ground (SITE)
  steps: { z: -6.2, half: 2.0 },             // the steps over the west wall (SURVEY)
};
const EDGES = CORNERS.map((a, i) => {
  const b = CORNERS[(i + 1) % 4], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
  return { a, b, L, d: [dx / L, dz / L], n: [-dz / L, dx / L] };          // n points inside
});
const [eN, eE, eS, eW] = EDGES;
// distance inside each wall's centre line (N, E, S, W); negative outside
const sides = (x, z) => EDGES.map((e) => (x - e.a[0]) * e.n[0] + (z - e.a[1]) * e.n[1]);
export const inside = (x, z, m = 0) => sides(x, z).every((s) => s > D.T / 2 + m);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// The lie of the ground (LIDAR: the USGS 3DEP bare-earth model, 1 m, fitted to the wall; I-88, 2026-12-02; written
// by planning/3d-models/gods-acre/research/lidar-levels.py). Inside the wall the grass falls some 20 ft from the
// north-west corner to the north-east and rises nearly 30 ft to the south-west: the hillside falls north-east toward
// the creek, as the 2012 panorama from the steps shows (godsacre03). Until then this was a guess that rose to the east.
const grid = ({ n, step, half, data }) => {
  const b = atob(data), v = new Int16Array(n * n);
  for (let i = 0; i < n * n; i++) v[i] = ((b.charCodeAt(2 * i) | (b.charCodeAt(2 * i + 1) << 8)) << 16) >> 16;
  return (x, z) => {
    const c = Math.min(n - 1.001, Math.max(0, (x + half) / step)), r = Math.min(n - 1.001, Math.max(0, (z + half) / step));
    const c0 = Math.floor(c), r0 = Math.floor(r), fc = c - c0, fr = r - r0, i = r0 * n + c0;
    return 0.1 * ((v[i] * (1 - fc) + v[i + 1] * fc) * (1 - fr) + (v[i + n] * (1 - fc) + v[i + n + 1] * fc) * fr);
  };
};
const LIN = grid(LEVELS.IN), LOUT = grid(LEVELS.OUT);
// the ground inside the wall (carried smoothly out past it, for the wall's footing)
export function gIn(x, z) { return LIN(x, z); }
// The ground everywhere: the lidar outside the wall to 300 ft; beyond, its edge carried on into the hills round Bethany
// (GUESS). Inside the walls it lies under the lawn.
export function ground(x, z) {
  if (Math.min(...sides(x, z)) > D.T / 2) return gIn(x, z) - 0.4;
  let y = LOUT(x, z);
  const r = Math.hypot(x, z);
  y += 95 * sm(520, 1300, r) * (0.65 + 0.35 * Math.sin(Math.atan2(z, x) * 3 + 1.2));      // the hills round Bethany
  return y;
}
const wallTop = (x, z, n) => Math.max(ground(x - n[0] * 1.6, z - n[1] * 1.6) + D.above, gIn(x + n[0] * 1.6, z + n[1] * 1.6) + 2.6);

// The lane from Route 67 (SURVEY sheet 6, turned 13.6 degrees to agree with sheet 5's wall): it climbs south past the
// north-west corner, bends east and meets the west wall a little north of the steps; a paved walk runs on along the
// wall to them (PHOTO godsacre01, 04).
const LANE = [[-180, -480], [-170, -400], [-153, -336], [-130, -280], [-112, -230], [-108, -187], [-118, -150], [-135, -110],
  [-147, -70], [-150, -42], [-142, -27], [-125, -21], [-104, -19], [-91, -18.5]];
const WALK = [[-96, -18.4], [-91, -18.0], [-88.2, -16.4], [-86.8, -13.4], [-86.4, -9.5], [-86.4, -6], [-86.4, -3]];

// ------------------------------------------------------------------ the page's settings
// the top of the steps over the west wall: four feet above the lawn outside, at least 2.6 above the grass inside
const STEP_TOP = () => Math.max(ground(eW.a[0] - 4, D.steps.z) + D.above, gIn(eW.a[0] + 4, D.steps.z) + 2.6);
const eyeIn = (x, z) => gIn(x, z);
export const CONFIG = {
  title: "God's Acre",
  file: 'gods-acre',
  stl: { scale: 300, header: "God's Acre, Campbell Cemetery, Bethany WV, 1:300, millimetres" },
  eye: 5.25,
  ground: 0,
  center: [0, 9, 0],
  fov: { out: 42, in: 66 },
  exposure: { out: 1.0, in: 1.0 },
  envOut: 1.4,
  sky: { top: 0x93b4d4, horizon: 0xe2e8e6 },
  fog: [260, 1150],
  sun: { pos: [-70, 105, 60], target: [0, 9, 0], box: 125, far: 400, mapSize: 2048, intensity: 2.6 },
  orbit: { min: 10, max: 420, polar: 1.5, box: [[-130, -30, -150], [130, 60, 150]], safe: 150, safeY: 40 },
  inLights: [],
  trees: null,
  layers: { asphalt: -1 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: [],
  views: {
    outside: { mode: 'out', pos: [-165, 69.96, -112], target: [-25, 11.14, 6] },
    inside: { mode: 'in', pos: [-73.5, eyeIn(-73.5, -6.2), -6.2], yaw: -90, pitch: -2 },
    fromsteps: { mode: 'in', pos: [-80.88, STEP_TOP(), -6.2], yaw: -90, pitch: -7 },   // where the 2012 panorama was taken (godsacre03)
    campbell: { mode: 'in', pos: [-37.5, eyeIn(-37.5, -55), -55], yaw: 84, pitch: 8 },
    pendleton: { mode: 'in', pos: [-40, eyeIn(-40, -5.5), -5.5], yaw: -87, pitch: 11 },
    barclays: { mode: 'in', pos: [-37.5, eyeIn(-37.5, -2.2), -2.2], yaw: 83, pitch: -9 },
    decima: { mode: 'in', pos: [-54.2, eyeIn(-54.2, -43.2), -43.2], yaw: 165, pitch: -16 },
    richardson: { mode: 'in', pos: [15, eyeIn(15, -11.2), -11.2], yaw: 87, pitch: 6 },
    mausoleum: { mode: 'in', pos: [-41, eyeIn(-41, 51), 51], yaw: -97, pitch: 4 },
    steps: { mode: 'out', pos: [-112, 24.3, 4], target: [-82, 14.42, -6] },
    wall: { mode: 'out', pos: [-142, 22.11, -50], target: [-80, 8.14, -50] },
    lane: { mode: 'out', pos: [-160, 53.69, -175], target: [-90, 10.81, -40] },
    above: { mode: 'out', pos: [130, 93, -180], target: [0, 5.66, 0] },
    plan: { mode: 'out', pos: [0, 345, 0.5], target: [0, 0, 0] },
  },
  reveal: { woods: 'out' },
  hint: { out: 'Drag to turn · Scroll or pinch to zoom · Right-drag to move · Click the steps over the wall to go in' },
};

// ------------------------------------------------------------------ materials
function makeMaterials(T) {
  T.add('gaBark', [256, 512, (ctx, W, H, seed) => {
    const r = T.helpers.rng(seed);
    ctx.fillStyle = '#7c746a'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(30,26,20,${0.2 + r() * 0.4})`; ctx.fillRect(r() * W, 0, 2 + r() * 5, H); }
    T.helpers.speckle(ctx, W, H, r, 5000, ['rgba(0,0,0,.15)', 'rgba(230,220,200,.12)'], 2);
  }, [1.5, 3], 4201]);
  T.add('gaMulch', [256, 256, (ctx, W, H, seed) => {
    const r = T.helpers.rng(seed);
    ctx.fillStyle = '#4b3a2c'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { ctx.fillStyle = `rgba(${90 + r() * 60},${60 + r() * 40},${40 + r() * 30},${0.4 + r() * 0.5})`; ctx.save(); ctx.translate(r() * W, r() * H); ctx.rotate(r() * 6.3); ctx.fillRect(-6, -1.5, 12, 3); ctx.restore(); }
  }, [3, 3], 4202]);
  // leaves with flowers (white, pink) for the roses and the white bush in the oval bed
  const bloom = (col, seed) => [256, 256, (ctx, W, H) => {
    const r = T.helpers.rng(seed);
    ctx.fillStyle = '#3d5a2c'; ctx.fillRect(0, 0, W, H);
    T.helpers.blotches(ctx, W, H, r, 60, 6, 20, 'rgba(25,45,20,A)', 0.3, 0.6);
    T.helpers.blotches(ctx, W, H, r, 50, 4, 14, 'rgba(110,150,70,A)', 0.2, 0.5);
    for (let i = 0; i < 420; i++) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(r() * W, r() * H, 1.2 + r() * 2.6, 0, 6.3); ctx.fill(); }
  }, [3, 3], seed];
  T.add('gaBloomWhite', bloom('rgba(248,248,240,.95)', 4203));
  T.add('gaBloomPink', bloom('rgba(214,120,150,.9)', 4204));
  T.add('gaLeaves', [256, 256, (ctx, W, H) => {
    const r = T.helpers.rng(4205);
    ctx.fillStyle = '#3b5729'; ctx.fillRect(0, 0, W, H);
    T.helpers.blotches(ctx, W, H, r, 70, 6, 22, 'rgba(22,40,18,A)', 0.3, 0.6);
    T.helpers.blotches(ctx, W, H, r, 60, 4, 14, 'rgba(120,160,80,A)', 0.2, 0.45);
  }, [3, 3], 4205]);
  return {
    grass: std({ map: T.grass, vertexColors: true, roughness: 1 }),
    lawn: std({ map: T.grass, vertexColors: true, roughness: 1 }),
    asphalt: std({ map: T.gaAsphalt, roughness: 0.9 }),
    mulch: std({ map: T.gaMulch, roughness: 1 }),
    shrub: std({ map: T.gaLeaves, color: 0xd8e0cc, roughness: 0.95 }),
    yew: std({ map: T.gaLeaves, color: 0x6f8a68, roughness: 0.95 }),
    hosta: std({ map: T.gaLeaves, color: 0xb8d0a0, roughness: 0.8 }),
    roseWhite: std({ map: T.gaBloomWhite, roughness: 0.9 }),
    rosePink: std({ map: T.gaBloomPink, roughness: 0.9 }),
    yucca: std({ color: 0x5b7a4a, roughness: 0.8, side: THREE.DoubleSide }),
    bark: std({ map: T.gaBark, roughness: 0.95 }),
    post: std({ color: 0x1d1d1d, roughness: 0.5, metalness: 0.4 }),
    ...Object.fromEntries(GROUP_COLOURS.map((c, i) => ['grp' + (i + 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })])),
    ...stoneMaterials(T),
  };
}

// ------------------------------------------------------------------ the cemetery
export function build(T) {
  // the lettering: the graves' cells (one per numbered grave: the name or names in the cemetery's list) come first
  const list = GRAVES.map(([num, x, z, names, books], cell) => ({ num, x, z, names, books, cell }));   // cell: the grave's place in the lettering
  const lines = (gr) => {
    const out = [];
    for (const n of gr.names.slice(0, 2)) out.push([n.toUpperCase().replace(/,? (JR\.|III|D\.D\.|M\.D\.)/, ', $1'), 1, 's']);
    if (!gr.names.length) out.push([' ', 1, 's']);
    out.push([`No. ${gr.num}`, 0.55, 's']);
    return out;
  };
  addStoneTextures(T, { graves: list.map((g) => ({ lines: lines(g) })), texts: Object.values(TEXTS) });
  const M = makeMaterials(T);
  const root = new THREE.Group();
  root.name = "God's Acre";
  const geos = {};
  const G = (name) => geos[name] || (geos[name] = new Geo());
  const rand = seeded(1866);
  const st = { plants: 'on', names: 'on', groups: 'off', woods: 'off', thomas: 'now' };
  let lawnMesh = null;

  // ---------------- the ground: the lawn inside (a solid, so it can be printed), the land round about
  const corner = (i, m) => {                                          // the wall's inner corner i, m feet further in
    const a = EDGES[(i + 3) % 4], b = EDGES[i], k = D.T / 2 + m;
    // intersection of the two inner lines
    const p1 = [a.a[0] + a.n[0] * k, a.a[1] + a.n[1] * k], p2 = [b.a[0] + b.n[0] * k, b.a[1] + b.n[1] * k];
    const den = a.d[0] * b.d[1] - a.d[1] * b.d[0], t = ((p2[0] - p1[0]) * b.d[1] - (p2[1] - p1[1]) * b.d[0]) / den;
    return [p1[0] + a.d[0] * t, p1[1] + a.d[1] * t];
  };
  const IN = [0, 1, 2, 3].map((i) => corner(i, -0.25));               // just under the wall's inner face
  const dirtAt = (x, z) => {                                          // worn earth under the big trees (PHOTO godsacre03)
    let k = 0;
    for (const [tx, tz, r] of INSIDE_TREES.filter((t) => t[3] === 'spruce' && t[4] >= 0.95).map((t) => [t[0], t[1], 8 * t[4]])) k = Math.max(k, 1 - sm(r * 0.45, r, Math.hypot(x - tx, z - tz)));
    k = Math.max(k, 0.75 * (1 - sm(3, 11, Math.hypot(x + 60.95, z - 9))));   // worn earth under the tree south-east of the steps (godsacre03)
    return k;
  };
  {
    const n = 64, m = 80, pos = [], uv = [], col = [], idx = [];
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const s = i / n, t = j / m;
      const x = (1 - t) * ((1 - s) * IN[0][0] + s * IN[1][0]) + t * ((1 - s) * IN[3][0] + s * IN[2][0]);
      const z = (1 - t) * ((1 - s) * IN[0][1] + s * IN[1][1]) + t * ((1 - s) * IN[3][1] + s * IN[2][1]);
      pos.push(x, gIn(x, z), z); uv.push(x, -z);
      const d = dirtAt(x, z), c = [1 - 0.28 * d, 1 - 0.38 * d, 1 - 0.55 * d];
      col.push(...c);
    }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    // the sides and bottom (under the wall and the ground), so the lawn is a closed solid for printing
    const top = pos.length / 3, ring = [];
    for (let i = 0; i <= n; i++) ring.push(i);
    for (let j = 0; j <= m; j++) ring.push(j * (n + 1) + n);
    for (let i = n; i >= 0; i--) ring.push(m * (n + 1) + i);
    for (let j = m; j >= 0; j--) ring.push(j * (n + 1));
    let base = Infinity;                                 // 3 ft under the lowest grass (the lidar ground falls 20 ft)
    for (let k = 1; k < pos.length; k += 3) base = Math.min(base, pos[k] - 3);
    for (const k of ring) { pos.push(pos[3 * k], base, pos[3 * k + 2]); uv.push(0, 0); col.push(0.5, 0.45, 0.4); }
    for (let r = 0; r < ring.length - 1; r++) { const a = ring[r], b = ring[r + 1], c = top + r, d = top + r + 1; idx.push(a, b, c, b, d, c); }
    const bc = pos.length / 3; pos.push(0, base, 0); uv.push(0, 0); col.push(0.5, 0.45, 0.4);
    for (let r = 0; r < ring.length - 1; r++) idx.push(bc, top + r + 1, top + r);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const lawn = new THREE.Mesh(geo, M.lawn);
    lawn.name = 'lawn';
    lawn.receiveShadow = true;
    root.add(lawn);
    lawnMesh = lawn;
  }
  // the land round about: a grid fine near the wall, coarse far off
  {
    // spacing: 30 ft far off, 5 ft round the cemetery, 1.5 ft across the walls (where the ground steps down)
    const axis = (lo, hi, walls) => {
      const a = [];
      let v = -900;
      while (v <= 900) {
        a.push(v);
        const nearWall = walls.some((w) => Math.abs(v - w) < 7);
        v += v < lo || v >= hi ? 30 : nearWall ? 1.5 : 5;
      }
      return a;
    };
    const xs = axis(-210, 190, [-81.6, 80.9]), zs = axis(-240, 200, [-100.3, 100.2]);
    const pos = [], uv = [], col = [], idx = [];
    for (const z of zs) for (const x of xs) {
      pos.push(x, ground(x, z), z); uv.push(x, -z);
      const w = woodsAt(x, z) * (nearLine(x, z, LANE, 16) ? 0 : 1);
      col.push(1 - 0.42 * w, 1 - 0.46 * w, 1 - 0.6 * w);
    }
    const n = xs.length;
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const land = new THREE.Mesh(geo, M.grass);
    land.name = 'ground';
    land.receiveShadow = true;
    land.userData.noPrint = true;
    root.add(land);
  }

  // ---------------- the wall (SURVEY: one stone thick, the stones about 2 to 4 ft long; SITE: four feet above the
  // ground; PHOTO godsacre01, 04, barclay02: big squared blocks of dark weathered sandstone in about three courses)
  {
    const g = G('wall'), core = G('wallCore');
    EDGES.forEach((e, ei) => {
      const ext = ei % 2 === 0 ? D.T / 2 : -D.T / 2;            // the north and south walls run past the corners
      const u0 = -ext, u1 = e.L + ext;
      const P = (u, k) => [e.a[0] + e.d[0] * u + e.n[0] * k, e.a[1] + e.d[1] * u + e.n[1] * k];
      const lim = (u) => { const [x, z] = P(u, 0); const b = Math.min(ground(x - e.n[0] * 1.6, z - e.n[1] * 1.6), gIn(x + e.n[0] * 1.6, z + e.n[1] * 1.6)) - 0.7; return [b, wallTop(x, z, e.n)]; };
      // the dark core behind the stones, in lengths
      for (let u = u0; u < u1; u += 6) {
        const ua = u, ub = Math.min(u1, u + 6.2), [b, t] = lim((ua + ub) / 2);
        const [x, z] = P((ua + ub) / 2, 0);
        core.obox('wallCore', V(x, (b + t - 0.2) / 2, z), V(e.d[0], 0, e.d[1]), Y, V(e.n[0], 0, e.n[1]), [(ub - ua) / 2, (t - 0.2 - b) / 2, D.T / 2 - 0.14]);
      }
      // three courses, each with its own joints
      for (let c = 0; c < 3; c++) {
        let u = u0 - (c === 1 ? 1.2 : c === 2 ? 0.5 : 0);
        while (u < u1) {
          const len = Math.min(u1 - Math.max(u, u0), 2.0 + rand() * 2.3);
          const ua = Math.max(u, u0), ub = Math.min(u1, ua + len);
          if (ub - ua < 0.6) { u = ub; continue; }
          // skip the stones where the steps cross the west wall (the steps' own blocks are laid there)
          const [xm, zm] = P((ua + ub) / 2, 0);
          const [b, t] = lim((ua + ub) / 2);
          const k1 = b + (t - b) * (0.37 + (rand() - 0.5) * 0.06), k2 = b + (t - b) * (0.69 + (rand() - 0.5) * 0.05);
          const v0 = [b, k1, k2][c], v1 = c === 2 ? t + (rand() - 0.5) * 0.12 : [k1, k2][c];
          const thick = D.T / 2 + (c === 2 ? 0.08 : 0) + (rand() - 0.5) * 0.12, off = (rand() - 0.5) * 0.1;
          const yaw = (rand() - 0.5) * 0.03, dir = V(e.d[0] * Math.cos(yaw) - e.d[1] * Math.sin(yaw), 0, e.d[1] * Math.cos(yaw) + e.d[0] * Math.sin(yaw));
          const nn = V(-dir.z, 0, dir.x);
          if (!(ei === 3 && Math.abs(zm - D.steps.z) < D.steps.half + 0.4 && c === 2)) {
            g.obox('wall', V(xm + e.n[0] * off, (v0 + v1) / 2, zm + e.n[1] * off), dir, Y, nn, [(ub - ua) / 2 - 0.035, (v1 - v0) / 2 - 0.025, thick],
              { uvOff: [rand() * 8, rand() * 8] });
          }
          u = ub;
        }
      }
    });
  }

  // ---------------- the steps over the west wall (SURVEY; SITE: "stone steps placed on either side of a wall ... The wall
  // and steps, in contrast to a gate ... kept grazing animals from straying onto the grounds"; the handrail of iron pipe,
  // PHOTO godsacre03 and the painted map godsacre08)
  const S = D.steps, xw = eW.a[0];
  const stile = { go: ground(xw - 4, S.z), gi: gIn(xw + 4, S.z) };
  stile.top = STEP_TOP();
  {
    const g = G('steps'), xo = xw - D.T / 2, xi = xw + D.T / 2, h = stile.top;
    const rise = (h - stile.go) / 4;
    for (let k = 1; k <= 3; k++) {                                   // outside: three steps up
      const x1 = xo - (3 - k) * 1.15, x0 = x1 - 1.25;
      g.box('wall', [x0, stile.go - 0.5, S.z - S.half + (rand() - 0.5) * 0.15], [x1, stile.go + k * rise, S.z + S.half + (rand() - 0.5) * 0.15], { uvOff: [rand() * 5, rand() * 5] });
    }
    g.box('wall', [xo - 0.15, h - 0.75, S.z - S.half - 0.2], [xi + 0.15, h + 0.08, S.z + S.half + 0.2], { uvOff: [rand() * 5, 0] });   // the top stone
    const drop = (h - stile.gi) / 3;
    for (let k = 1; k <= 2; k++) {                                   // inside: two steps down
      const x0 = xi + (k - 1) * 1.15, x1 = x0 + 1.25;
      g.box('wall', [x0, stile.gi - 0.5, S.z - S.half + (rand() - 0.5) * 0.15], [x1, h - k * drop, S.z + S.half + (rand() - 0.5) * 0.15], { uvOff: [rand() * 5, rand() * 5] });
    }
    // the handrail: posts and a rail of black pipe, up the steps, over the wall and down
    const r = G('rail'), zr = S.z - S.half - 0.35;
    const pts = [[xo - 4.3, stile.go], [xo - 0.4, stile.go + 3 * rise], [xi + 0.4, h], [xi + 3.0, stile.gi]];
    for (const [x, y] of pts) r.beam('post', V(x, y - 0.6, zr), V(x, y + 2.9, zr), 0.13, 0.13);
    for (let i = 0; i < pts.length - 1; i++) r.beam('post', V(pts[i][0], pts[i][1] + 2.85, zr), V(pts[i + 1][0], pts[i + 1][1] + 2.85, zr), 0.11, 0.11);
    // the visitors' register: a black box on a post inside, south of the steps (PHOTO godsacre03)
    const bx = xi + 2.2, bz = S.z + 4.3, by = gIn(bx, bz);
    r.beam('post', V(bx, by - 0.5, bz), V(bx, by + 3.4, bz), 0.12, 0.12);
    r.box('post', [bx - 0.45, by + 3.4, bz - 0.3], [bx + 0.45, by + 4.05, bz + 0.3]);
  }

  // ---------------- the lane and the walk along the wall (asphalt)
  {
    const g = G('lane');
    const ribbon = (pts, half, lift) => {
      // the edges offset along the mean of the neighbouring directions at each point, so the bends stay smooth
      const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), false, 'centripetal');
      const n = Math.ceil(curve.getLength() / 2.5), P = curve.getSpacedPoints(n);
      const side = P.map((p, i) => {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], d = b.clone().sub(a).normalize();
        return V(-d.z, 0, d.x);
      });
      const edge = (i, sgn) => { const x = P[i].x + side[i].x * half * sgn, z = P[i].z + side[i].z * half * sgn; return V(x, ground(x, z) + lift, z); };
      let s0 = 0;
      for (let i = 0; i < n; i++) {
        const L = P[i + 1].distanceTo(P[i]);
        g.quad('asphalt', [edge(i, -1), edge(i, 1), edge(i + 1, 1), edge(i + 1, -1)], [[-half, s0], [half, s0], [half, s0 + L], [-half, s0 + L]], Y);
        s0 += L;
      }
    };
    ribbon(LANE, 4.5, 0.08);
    ribbon(WALK, 2.4, 0.14);
  }

  // ---------------- the monuments and the graves
  const mon = buildMonuments(G, gIn, M);
  const keep = [...mon.keep];
  const byNum = Object.fromEntries(list.map((g, i) => [g.num, { ...g, cell: i }]));
  const E = V(1, 0, 0), W = V(-1, 0, 0);
  // the graves the monuments stand for (no ordinary stone of their own)
  const custom = new Set(['51', '50', '53', '56', '35', '33', '27', '28', '42A', '42B', '41', '40', '39', '38', '341', '287', '288', '289', '283', '284', '300M',
    '64', '68', '54', '71', '10', '290']);
  const placed = {};                                                   // grave -> { x, z, F } for "Find a grave"
  const put = (num, x, z, F) => { placed[num] = { x, z, F }; };
  // Alexander (51): his monument; Thomas (50) "just south of A. Campbell's grave" (the site's Thomas Campbell page)
  put('51', -46.0, -57.75, E);
  { const g50 = byNum['50']; mon.thomas(g50.x - 0.6, g50.z); mon.thomasOld(g50.x - 0.6, g50.z); put('50', g50.x - 0.6, g50.z, E); }
  // the children's stones with their real inscriptions (I-88, 2026-12-02; godsacre15-18, 20, 21)
  for (const [num, f] of [['64', mon.henley], ['68', mon.eliza], ['54', mon.margaretta], ['10', mon.virginia], ['290', mon.alexJr]]) { const g = byNum[num]; f(g.x, g.z); put(num, g.x, g.z, E); }
  { const g = byNum['71']; mon.janeEwing(g.x, g.z, g.cell, G('names')); put('71', g.x, g.z, E); }
  { const g = byNum['53']; mon.wives(g.x, g.z); put('53', g.x, g.z, E); }
  { const g = byNum['56']; mon.amanda(g.x, g.z); put('56', g.x, g.z, E); }
  { const g = byNum['35']; mon.ewing(g.x, g.z); put('35', g.x, g.z, E); }
  put('33', -55.95, -30.2, V(0, 0, 1));
  { const a = byNum['27'], b = byNum['28'], z = (a.z + b.z) / 2, x = (a.x + b.x) / 2; mon.barclay(x, z); put('27', x, z + 1.55, E); put('28', x, z - 1.55, E); }
  // the Pendletons' row of square granite blocks before the obelisk, facing west (PHOTO pendleton13, 15, 21)
  {
    const row = [['42A', TEXTS.pendClarinda], ['41', TEXTS.pendLavinia], ['40', TEXTS.pendWK], ['39', null], ['38', null]];
    const z0 = byNum['42A'].z, z1 = byNum['38'].z;
    row.forEach(([num, t], i) => {
      const z = z0 + (z1 - z0) * i / (row.length - 1), x = -27.6;
      mon.pendBlock(x, z, t, t ? null : byNum[num].cell, G('names'));   // 39, 38: unlettered in the photographs, the list's names
      put(num, x, z, W);
      if (num === '42A') put('42B', x, z, W);
    });
  }
  { const g = byNum['341']; mon.woolery(g.x - 2.0, g.z); put('341', g.x - 2.0, g.z, E); }
  for (const n of ['287', '288', '289']) put(n, -33.3, 33.06, E);
  for (const n of ['283', '284']) put(n, -54.25, 21.8, E);
  put('300M', -24.6, 53.0, W);

  // the ordinary stones
  const stones = G('stones'), letters = G('names'), feet = G('footstones');
  const pts = list.map((g) => [g.x, g.z]);
  for (const gr of list) {
    if (custom.has(gr.num)) continue;
    let { x, z } = gr;
    const F = E;
    // out of the way of the monuments and the big trees' trunks
    for (const k of keep.concat(TRUNKS)) {
      const d = Math.hypot(x - k.x, z - k.z), need = k.r + 0.9;
      if (d < need) { const ux = d > 1e-3 ? (x - k.x) / d : 1, uz = d > 1e-3 ? (z - k.z) / d : 0; x = k.x + ux * need; z = k.z + uz * need; }
    }
    let dn = 9;
    for (const [px, pz] of pts) { const d = Math.hypot(px - gr.x, pz - gr.z); if (d > 1e-3 && Math.abs(px - gr.x) < 3) dn = Math.min(dn, d); }
    const r2 = seeded(9000 + gr.cell * 7);
    const kind = stoneKind(gr.num, r2);
    const res = headstone(stones, letters, { x, z, y: gIn(x, z), gy: gIn(x, z), F, kind, cell: gr.cell, rand: r2, maxW: dn - 0.35 });
    if (res.foot) {
      const [fx, fz] = res.foot;
      if (pts.every(([px, pz]) => Math.hypot(px - fx, pz - fz) > 2.2) && keep.every((k) => Math.hypot(k.x - fx, k.z - fz) > k.r + 0.6)) footstone(feet, { x: fx, z: fz, y: gIn(fx, fz), F, rand: r2 });
    }
    put(gr.num, x, z, F);
  }

  // ---------------- the family groups of the cemetery's list (its "books"): a coloured disc on each grave (switch)
  {
    const g = G('groups');
    for (const gr of list) {
      const p = placed[gr.num], b = parseInt((gr.books[0] || '8').split('.')[0], 10) || 8;
      if (!p) continue;
      const cx = p.x + p.F.x * 2.6, cz = p.z + p.F.z * 2.6, N = 20, r = 1.15;
      const ring = [];
      for (let i = 0; i < N; i++) { const a = -(i / N) * Math.PI * 2; ring.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
      g.face('grp' + b, ring, [], ([x, z]) => V(x, gIn(x, z) + 0.05, z), Y, ([x, z]) => [x, z]);
    }
  }

  // ---------------- the oval bed by Decima Barclay's tomb (SURVEY: about 11 x 8 ft with yuccas; PHOTO godsacre02, 03:
  // a white curb, white flowers at its west end)
  {
    const g = G('bed'), cx = -52.4, cz = -26.0, rx = 5.6, rz = 4.05, N = 40;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2, am = (a0 + a1) / 2;
      const p0 = V(cx + Math.cos(a0) * rx, 0, cz + Math.sin(a0) * rz), p1 = V(cx + Math.cos(a1) * rx, 0, cz + Math.sin(a1) * rz);
      const y = gIn(cx + Math.cos(am) * rx, cz + Math.sin(am) * rz);
      g.beam('concrete', V(p0.x, y + 0.08, p0.z), V(p1.x, y + 0.08, p1.z), 0.38, 0.5);
    }
    const pts2 = [];
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; pts2.push([cx + Math.cos(a) * (rx - 0.2), cz + Math.sin(a) * (rz - 0.2)]); }
    g.face('mulch', pts2, [], ([x, z]) => V(x, gIn(cx, cz) + 0.12, z), Y, ([x, z]) => [x, -z]);
    for (const [x, z, s] of [[-50.2, -26.5, 1.2], [-53.6, -24.6, 1.0], [-52.6, -27.6, 0.9]]) yucca(G('plants'), x, gIn(x, z), z, s, rand);
    bush(G('plants'), 'roseWhite', -57.2, gIn(-57.2, -26), -26.0, 2.2, 1.6, 1.9, rand);
  }

  // ---------------- plantings inside (SURVEY, 1991; the roses by Campbell's monument, PHOTO campbell10)
  {
    const g = G('plants');
    for (const [x, z, k, rx, ry] of SHRUBS) bush(g, k, x, gIn(x, z), z, rx, ry, rx, rand);
    // the hedge inside the east wall (SURVEY "Hx")
    for (let z = -8; z <= 32; z += 3.2) bush(g, 'shrub', 76.6, gIn(76.6, z), z, 1.9, 2.4, 1.6, rand);
    // hostas round the Myers stone (SURVEY "H sp.")
    for (const [x, z] of [[4.1, -41], [3.6, -39.3], [3.9, -36.2], [4.2, -34.5], [7.2, -40.6], [7.4, -35.4]]) bush(g, 'hosta', x, gIn(x, z), z, 0.9, 0.7, 0.9, rand);
  }
  // benches: a black iron bench north of Campbell's monument (PHOTO godsacre03), a red granite bench north of the
  // Pendleton blocks (PHOTO pendleton21)
  {
    const g = G('benches');
    // the cast-iron bench: a seat and back of lattice on scrolled legs (PHOTO godsacre02, 03), facing east
    const ib = (x, z) => {
      const y = gIn(x, z);
      for (let k = 0; k < 5; k++) g.box('ironBlack', [x - 0.75 + k * 0.3, y + 1.38, z - 2.2], [x - 0.6 + k * 0.3, y + 1.48, z + 2.2]);   // seat slats
      for (const zz of [-2.2, -1.1, 0, 1.1, 2.2]) g.beam('ironBlack', V(x + 0.72, y + 1.45, zz + z), V(x + 0.95, y + 3.1, zz + z), 0.09, 0.09);
      for (let k = 0; k < 4; k++) { const v = 1.75 + k * 0.4; g.beam('ironBlack', V(x + 0.76 + k * 0.055, y + v, z - 2.25), V(x + 0.76 + k * 0.055, y + v, z + 2.25), 0.07, 0.07); }
      for (let i = -8; i <= 8; i++) {                                   // the lattice of the back, crossing diagonals
        const z0 = z + i * 0.27;
        g.beam('ironBlack', V(x + 0.75, y + 1.5, z0 - 0.35), V(x + 0.93, y + 3.0, z0 + 0.35), 0.035, 0.035);
        g.beam('ironBlack', V(x + 0.75, y + 1.5, z0 + 0.35), V(x + 0.93, y + 3.0, z0 - 0.35), 0.035, 0.035);
      }
      for (const dz of [-2.0, 2.0]) {                                    // the two end frames, legs curving out
        g.beam('ironBlack', V(x - 0.8, y - 0.1, z + dz), V(x - 0.55, y + 1.4, z + dz), 0.1, 0.1);
        g.beam('ironBlack', V(x + 0.85, y - 0.1, z + dz), V(x + 0.6, y + 1.4, z + dz), 0.1, 0.1);
        g.beam('ironBlack', V(x - 0.7, y + 2.0, z + dz), V(x + 0.75, y + 2.0, z + dz), 0.08, 0.08);   // the arm
        g.beam('ironBlack', V(x - 0.7, y + 1.4, z + dz), V(x - 0.7, y + 2.0, z + dz), 0.08, 0.08);
      }
    };
    ib(-62.5, -40.5);
    const x = -26.2, z = -19.5, y = gIn(x, z);
    g.box('graniteRed', [x - 0.6, y - 0.3, z - 2.3], [x + 0.6, y + 1.2, z - 1.6]);
    g.box('graniteRed', [x - 0.6, y - 0.3, z + 1.6], [x + 0.6, y + 1.2, z + 2.3]);
    g.box('graniteRed', [x - 0.85, y + 1.2, z - 2.6], [x + 0.85, y + 1.6, z + 2.6]);
  }

  // ---------------- meshes
  const parts = meshes(geos, M, root);
  for (const k of ['inscriptions', 'names', 'thomasNowText', 'thomasOldText']) if (parts[k]) { parts[k].castShadow = false; parts[k].receiveShadow = true; }
  for (const k of ['lane', 'plants', 'bed', 'benches', 'rail', 'groups']) if (parts[k]) parts[k].userData.noPrint = true;
  if (parts.groups) parts.groups.castShadow = parts.groups.receiveShadow = false;
  if (parts.lane) { parts.lane.castShadow = false; parts.lane.name = 'ground: lane'; drape(parts.lane, root.children.find((o) => o.name === 'ground')); }

  // the trees inside (SURVEY, with their sizes) and the woods round about (GUESS: the survey draws the woods' edge
  // close round the north, east and south walls; the open lawn to the west, PHOTO godsacre01, 04)
  const treesIn = treeMeshes(placeTrees({ n: 0, ground: gIn, at: INSIDE_TREES.map(([x, z, kind, k]) => [x, z, kind, k]) }), { detail: 2, seed: 1820 });
  treesIn.name = 'plantings: trees';
  treesIn.traverse((o) => { if (o.isMesh) o.userData.noPrint = true; });
  root.add(treesIn);
  // the woods are some 230 trees: hidden at first, and built only when the "Woods outside the wall" switch first shows
  // them (owner, 2026-11-25: the model was heavy with them)
  let woods = null;
  const plantParts = [treesIn, parts.plants].filter(Boolean);

  // ---------------- what the switches show
  const apply = () => {
    for (const p of plantParts) p.visible = st.plants === 'on';
    if (st.woods === 'on' && !woods) { woods = buildWoods(); root.add(woods); }
    if (woods) woods.visible = st.woods === 'on';
    if (parts.names) parts.names.visible = st.names === 'on';
    if (parts.groups) parts.groups.visible = st.groups === 'on';
    for (const k of ['thomasNow', 'thomasNowText']) if (parts[k]) parts[k].visible = st.thomas === 'now';
    for (const k of ['thomasOld', 'thomasOldText']) if (parts[k]) parts[k].visible = st.thomas === 'old';
  };
  const setFinish = (name, value) => { st[name] = value; apply(); };

  // ---------------- walking: inside the walls, round the monuments and the trunks
  const blockers = keep.concat(TRUNKS);
  const canStand = (x, z, y) => {
    if (!inside(x, z, 0.9)) {
      // on the steps
      if (Math.abs(z - S.z) < S.half - 0.3 && x > xw - D.T / 2 - 3.9 && x < xw + D.T / 2 + 2.4) return Math.abs(y - stile.top) < 3 ? stile.top : null;
      return null;
    }
    for (const k of blockers) if (Math.hypot(x - k.x, z - k.z) < k.r + 0.4) return null;
    return gIn(x, z);
  };

  // ---------------- the way in: the steps act as the door
  const pivot = new THREE.Group();
  pivot.name = 'the steps (way in)';
  root.add(pivot);
  const doors = [{
    id: 'the steps', pivot, open: 0.02, closeAfter: false,
    route: { out: [xw - 9, stile.go, S.z], mid: [xw, stile.top - 2.2, S.z], in: [xw + 6.5, stile.gi, S.z] },
    hit: (p) => Math.abs(p.z - S.z) < S.half + 0.6 && p.x > xw - D.T / 2 - 4.6 && p.x < xw + D.T / 2 + 2.8 && p.y < stile.top + 3.2,
  }];

  // ---------------- "Find a grave": the page's list of names, a marker, the camera to stand before the stone
  const marker = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.09, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.9, depthWrite: false }));
  marker.rotation.x = Math.PI / 2;
  marker.visible = false;
  marker.name = 'find a grave marker';
  marker.userData.noPrint = true;
  root.add(marker);
  const ui = (api) => {
    const sel = typeof document !== 'undefined' && document.getElementById('ga-find');
    if (!sel) return;
    const people = [];
    for (const gr of list) gr.names.forEach((n) => people.push({ n, num: gr.num }));
    for (const [num, ns] of Object.entries(UNPLACED)) ns.forEach((n) => people.push({ n, num, unplaced: true }));
    const last = (n) => { const w = n.replace(/,.*$/, '').split(' '); return w[w.length - 1]; };
    people.sort((a, b) => last(a.n).localeCompare(last(b.n)) || a.n.localeCompare(b.n));
    for (const p of people) {
      const o = document.createElement('option');
      o.value = p.unplaced ? '' : p.num;
      o.textContent = `${last(p.n)}, ${p.n.replace(/,.*$/, '').split(' ').slice(0, -1).join(' ')}${p.n.includes(',') ? ',' + p.n.split(',').slice(1).join(',') : ''}${p.unplaced ? ' (not on the guide)' : ` (No. ${p.num})`}`;
      o.disabled = !!p.unplaced;
      o.dataset.name = p.n;
      sel.appendChild(o);
    }
    sel.addEventListener('change', () => {
      const o = sel.selectedOptions[0];
      if (!o || !o.value) return;
      const p = placed[o.value];
      if (!p) return;
      const gy = gIn(p.x, p.z);
      marker.position.set(p.x + p.F.x * 1.6, gy + 0.15, p.z + p.F.z * 1.6);
      marker.visible = true;
      const sx = p.x + p.F.x * 7.5, sz = p.z + p.F.z * 7.5;
      const yaw = THREE.MathUtils.radToDeg(Math.atan2(p.F.x, p.F.z));
      const names = byNum[o.value] ? byNum[o.value].names.join(' and ') : o.dataset.name;
      const bio = BIOS[o.value];
      api.fly(`in:${sx.toFixed(2)},${sz.toFixed(2)},${yaw.toFixed(1)},-14,${gIn(sx, sz).toFixed(2)}`, {
        title: `No. ${o.value}: ${names}`,
        html: `<p>${GRAVE_NOTE(o.value, byNum[o.value])}</p>${bio ? `<p>See <a href="${bio[0]}">${bio[1]}</a>.</p>` : ''}`
          + '<p class="cs-src">The number and name: the cemetery’s list on the site’s God’s Acre page; the place: the cemetery’s guide, fitted to the 1991 survey (within some feet).</p>',
      });
    });
    // ?debug=1&find=51: choose grave 51 at load, then report where the camera ended (data-cs-find), for headless tests
    const q = new URLSearchParams(location.search);
    if (q.get('debug') === '1' && q.get('find')) setTimeout(() => {
      sel.value = q.get('find');
      sel.dispatchEvent(new Event('change'));
      const pump = setInterval(() => window.__cs && window.__cs.tick(performance.now()), 16);
      setTimeout(() => {
        clearInterval(pump);
        const c = window.__cs.camera.position, card = document.querySelector('#cs-card .cs-card-title');
        document.documentElement.dataset.csFind = `cam ${c.x.toFixed(1)},${c.y.toFixed(1)},${c.z.toFixed(1)} mode ${window.__cs.mode()} options ${sel.options.length} card ${card ? card.textContent : ''}`;
      }, 9000);
    }, 1500);
  };

  apply();
  const groundAt = (x, z) => (inside(x, z, 0) ? gIn(x, z) : ground(x, z));
  return { root, parts, materials: M, setFinish, doors, canStand, floors: [lawnMesh], state: st, noGroundPlane: true, groundAt, ui };
}

// ------------------------------------------------------------------ plants
// The trees inside the wall, from the survey's plant plan (x, z, kind, size; size 1 = about 50 ft high): arborvitae
// (TO-1 to TO-5), hemlocks (TC), red cedar (JV), sawara cypress (CPP), junipers (JES), Norway spruce and pine (PA, PP)
// in the north-west corner, the great plane tree on the north wall (POc), dogwoods (CF), maples by the mausoleum (APR),
// a young plane (PO), tree of heaven (AA). TC-1, south-east of the steps, was a hemlock in 1991; in the 2012 panorama
// (godsacre03) a broad-leaved tree stands there over worn earth, and the model follows the photograph.
const INSIDE_TREES = [
  [-19.1, 2.25, 'spruce', 1.0], [7.4, -0.2, 'spruce', 1.1], [34.1, -3.9, 'spruce', 0.95], [-7.25, -28.4, 'spruce', 1.1], [27.1, -31.9, 'spruce', 0.95],
  [-60.95, 9.0, 'broad', 0.75], [-46.6, 35.4, 'spruce', 0.7], [-48.3, 51.2, 'spruce', 0.85], [-70.5, 51.4, 'spruce', 0.9], [-48, 78.4, 'spruce', 0.7],
  [-69.25, 78.2, 'spruce', 0.7], [-76.5, -97, 'spruce', 0.9], [-73, -95, 'spruce', 0.75],
  [34.1, -104.2, 'broad', 1.45], [21.6, -24.4, 'broad', 0.35], [-45.4, 23.25, 'broad', 0.42], [-62.4, 23.7, 'broad', 0.42],
  [-18.3, 57.75, 'broad', 0.42], [-32.1, 56.5, 'broad', 0.4], [-13.95, 49.3, 'broad', 0.28],
  [-38.9, 102.6, 'broad', 0.9],
];
const TRUNKS = INSIDE_TREES.filter(([x, z]) => inside(x, z, -1)).map(([x, z, kind, k]) => ({ x, z, r: kind === 'spruce' ? 1.2 * k : 1.6 * k }));
// shrubs (x, z, material, half-width, half-height): roses by Campbell's monument (RG, RM), the yew (YF), shrubs along
// the west wall inside (TM and the row by it), spirea (SVh), hollies and azaleas by the mausoleum (IC, ICC, AZ),
// lilacs along the south wall (SV)
const SHRUBS = [
  [-50.2, -50.6, 'rosePink', 2.2, 2.6], [-58.9, -43.5, 'rosePink', 1.6, 1.7], [-49.1, -38.2, 'yew', 1.4, 2.2],
  [-12.4, 14.3, 'shrub', 3.0, 2.8], [-18.0, 47.75, 'shrub', 1.4, 1.4], [-31.45, 44.0, 'shrub', 1.6, 1.5], [-29.6, 53.4 - 6.4, 'shrub', 1.4, 1.3],
  [41.9, 96.6, 'shrub', 2.0, 3.4], [-66, 96.8, 'shrub', 2.4, 3.2], [-60, 96.8, 'shrub', 2.0, 3.0], [-77.5, 82, 'shrub', 1.6, 2.8],
];
function nearLine(x, z, pts, r) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r) return true;
  }
  return false;
}
function woodsAt(x, z) {
  const s = sides(x, z), dN = -s[0], dE = -s[1], dS = -s[2], dW = -s[3];
  let w = 0;
  if (dN > 12 && x > -100) w = Math.max(w, sm(12, 22, dN));
  if (dE > 9) w = Math.max(w, sm(9, 18, dE));
  if (dS > 11) w = Math.max(w, sm(11, 20, dS));
  if (dW > 150) w = Math.max(w, sm(150, 190, dW));
  return w;
}
function buildWoods() {
  const rand = seeded(1788), at = [], edge = [];
  for (let i = 0; i < 2600 && at.length + edge.length < 230; i++) {
    const x = -420 + rand() * 820, z = -460 + rand() * 860;
    const w = woodsAt(x, z);
    if (w < 0.6 || rand() > w) continue;
    const kind = rand() < 0.22 ? 'spruce' : 'broad', k = 0.75 + rand() * 0.5;
    if (nearLine(x, z, LANE, 15)) continue;
    if ([...at, ...edge].some(([ax, az]) => Math.hypot(ax - x, az - z) < 17)) continue;
    const s = sides(x, z);
    (Math.min(...s.map((v) => -v).filter((v) => v > 0)) < 28 ? edge : at).push([x, z, kind, k]);
  }
  const g = new THREE.Group();
  g.name = 'ground: woods';
  g.add(treeMeshes(placeTrees({ n: 0, ground, at: edge }), { detail: 2, seed: 77 }));
  g.add(treeMeshes(placeTrees({ n: 0, ground, at }), { detail: 1, seed: 78 }));
  // the trees on the west lawn: a hemlock by the wall (TC-3), pines (PN) and the young tree in the photographs
  g.add(treeMeshes(placeTrees({ n: 0, ground, at: [[-91.9, 20.2, 'spruce', 0.8], [-92, 52, 'spruce', 0.7], [-98, 66, 'spruce', 0.75], [-90, 78, 'spruce', 0.65], [-104, -46, 'broad', 0.38]] }), { detail: 2, seed: 79 }));
  g.traverse((o) => { if (o.isMesh) { o.name = 'ground ' + o.name; o.userData.noPrint = true; } });
  return g;
}
function bush(g, key, x, y, z, rx, ry, rz, rand) {
  for (let k = 0; k < 3; k++) {
    const geo = new THREE.IcosahedronGeometry(1, 2), p = geo.attributes.position, ph = rand() * 6.3;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), f = 1 + 0.12 * Math.sin(3 * vx + ph) * Math.sin(3 * vz + 2 * vy + ph);
      p.setXYZ(i, vx * f, vy * f, vz * f);
    }
    geo.computeVertexNormals();
    const s = 1 - k * 0.2, ox = (rand() - 0.5) * rx * 0.6, oz = (rand() - 0.5) * rz * 0.6;
    const m = new THREE.Matrix4().compose(V(x + ox, y + ry * s * 0.85, z + oz), new THREE.Quaternion(), V(rx * s, ry * s, rz * s));
    g.addBuffer(key, geo, m, 1.5);
  }
}
function yucca(g, x, y, z, s, rand) {
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2, tilt = 0.25 + rand() * 0.9, L = (1.6 + rand() * 0.8) * s, w = 0.09 * s;
    const d = V(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)), side = V(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(w);
    const b = V(x, y + 0.1, z), t = b.clone().addScaledVector(d, L);
    g.tri('yucca', [b.clone().add(side), b.clone().sub(side), t], [[0, 0], [1, 0], [0.5, 1]], d.clone().cross(side).normalize());
  }
}

// the family groups' colours (the list's books 1-8), as in the page's key
export const GROUP_COLOURS = [0xb3261e, 0x1f5fbf, 0x1d9a8a, 0x8a3fb8, 0xe0a21a, 0xe46a12, 0x3f9a2c, 0x8c8c8c];

// ------------------------------------------------------------------ the people, for "Find a grave"
const BIOS = {
  51: ['/_states/wv/acampbell.htm', 'Alexander Campbell'], 50: ['/_states/wv/tcampbell.htm', 'Thomas Campbell'], 49: ['/_states/wv/tcampbell.htm', 'Thomas and Jane Campbell'],
  53: ['/_states/wv/campbl,mb.htm', 'Margaret Brown Campbell'], 40: ['/_states/wv/pendleton,wk.htm', 'W. K. Pendleton'], 133: ['/_states/wv/richardson,robert.htm', 'Robert Richardson'],
  27: ['/_states/wv/barclay,jt.htm', 'J. T. Barclay'], 28: ['/_states/wv/barclay,jt.htm', 'J. T. and Julia Barclay'], 37: ['/_states/wv/campbell,_wickliffe.htm', 'Wickliffe Campbell'],
  91: ['/_states/wv/mclean.htm', 'Archibald McLean'], 104: ['/_states/wv/gresham.htm', 'Perry Epler Gresham'], 45: ['/_states/wv/mckeever.htm', 'Matthew and Jane McKeever'],
  46: ['/_states/wv/mckeever.htm', 'Matthew and Jane McKeever'], 71: ['/_states/illinois/ewing.htm', 'Albert G. Ewing (her husband)'],
  43: ['/_states/kentucky/loos,cl.htm', 'C. L. Loos (his father)'], 44: ['/_states/kentucky/loos,cl.htm', 'C. L. Loos (his father)'],
};
for (const n of ['56', '68', '64', '41', '42A', '42B', '54', '55', '35', '33', '10', '290']) BIOS[n] = BIOS[n] || ['/_states/wv/campbellchildren.htm', 'Alexander Campbell’s children'];
const BOOKS = { 1: 'Thomas Campbell’s family', 2: 'Alexander Campbell’s family', 3: 'Alexander Campbell Jr.’s family', 4: 'Decima Campbell’s family',
  5: 'the presidents of Bethany College', 6: 'the trustees of Bethany College', 7: 'the faculty of Bethany College', 8: 'others' };
function GRAVE_NOTE(num, gr) {
  const bk = gr ? [...new Set(gr.books.map((b) => parseInt(b, 10)).filter((b) => BOOKS[b]))].map((b) => BOOKS[b]) : [];
  const where = { 51: 'His monument stands at the head of his grave.', 300: 'In the Campbell mausoleum.', 287: 'Under the stone marked HAGERMAN.',
    288: 'Under the stone marked HAGERMAN.', 289: 'Under the stone marked HAGERMAN.', 283: 'Under the stone marked NAVE.', 284: 'Under the stone marked NAVE.' };
  return `${bk.length ? `In the cemetery’s list among ${bk.join(' and ')}. ` : ''}${where[num] || where[parseInt(num, 10)] || ''}`.trim() || 'Grave ' + num + ' on the cemetery’s guide.';
}
