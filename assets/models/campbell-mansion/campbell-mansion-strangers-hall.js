// Strangers' Hall, the west parlor of the Alexander Campbell Mansion (Bethany, West Virginia; built 1840): the guest wing
// of the Mansion's 3D model (campbell-mansion-model.js), built in code.
//
// Units are FEET. Axes: x = east, y = up, z = south. The origin is the centre of the wing's outer walls; the parlor floor
// is y = 0 (6 in. above the ground). Sizes are from the Historic American Buildings Survey drawings of 1980 (HABS WV-212):
// sheet 2 (first floor plan, 3/16 in. = 1 ft), sheet 4 (south elevation, 1/4 in. = 1 ft) and sheet 6 (section A-A, with
// "ridge of Stranger's Hall 22'-4"", "roof of bay room 12'-6"", "floor level 0'-6""): HABS. What has changed since 1980
// is read off recent photographs (Wikimedia Commons, 2016-2019): PHOTO. GUESS: no source.
// See planning/3d-models/campbell-mansion/MODEL-SPEC.md, "Strangers' Hall".
//
// Until 2026-11-23 the wing was also a model of its own (/3d/strangers-hall.html, tools/demo_assets/models/strangers-hall/);
// it was merged into the Mansion's page, which places it with buildWing() at house coordinates (12.27, 15.28).
import * as THREE from 'three';
import { V, Y, Geo, wall, slab, rect, frameP, PLAN, sashWindow, openingFrame, std, meshes, seeded, ring } from '../kit.js';

export const D = {
  LX: 12.27, LZ: 15.28, t: 0.6,             // 24'-6 1/2" x 30'-6 1/2" outside (HABS plan); frame walls about 7 in. (HABS)
  ground: -0.5, footing: -1.0,               // floor 0'-6" above the ground (HABS section)
  wallTop: 12.3, ceiling: 10.5,              // ceiling 10'-6" (HABS section); wall plate under the eaves (HABS elevation)
  part: { z0: -2.5, z1: -1.95 },             // the partition between the bedroom (12'-2" deep) and the parlor (16'-7") (HABS)
  chim: { x0: -6.1, x1: 6.5, z0: -3.9 },     // the chimney mass in the partition (hatched on the HABS plan)
  fire: { x: 0.15, half: 1.3, h: 2.8, mantel: [6.3, 5.5] },   // parlor fireplace and mantel (HABS section)
  fire2: { x: 4.0, half: 1.1, h: 2.6, mantel: [4.6, 4.4] },    // the bedroom's fireplace, back to back (HABS plan); mantel GUESS
  pDoors: [-8.4, 8.6], pDoor: { half: 1.38, h: 7.0 },          // two doors from the parlor to the bedroom (HABS plan, section)
  win: { half: 1.95, v0: 2.4, v1: 8.9 },     // 12/12 sash, 3'-11" x 6'-6" (HABS elevation)
  sWins: [-7.4, 7.4],                        // the two front windows (HABS elevation)
  nWins: [-5.8, 6.0], wWin: -8.8,            // the bedroom's windows (HABS plan)
  wWinNow: 8.5,                              // the parlor's west window where the bay was (PHOTO); place read off the photograph
  door: { half: 1.68, leaf: 7.3, top: 10.15 },                // front door with its fan transom (HABS elevation)
  eDoor: { z: 1.9, half: 1.4, h: 7.0 },      // door to the dining hall: steps down to it (HABS plan "UP")
  bay: { z0: 1.33, z1: 11.72, f0: 4.05, f1: 9.0, out: 4.43, t: 0.5, top: 12.0,     // the bay window (HABS plan, section)
    win: { half: 1.15, v0: 2.25, v1: 9.45 } },
  roof: { ridge: 21.83, pitch: 0.59, eave: 1.5, verge: 1.8, th: 0.3 },   // the gable (both periods): ridge 22'-4" above the ground (HABS)
  porch80: { x0: -11.25, x1: 11.2, z1: 22.1, posts: [-10.75, -3.7, 3.4, 10.3] },      // 1980 porch (HABS plan, elevation)
  porch: { x0: -14.3, x1: 12.1, z1: 22.1, cols: [-13.9, -4.3, 4.3, 11.75] },          // today's porch (PHOTO)
  chimney: { x0: 2.5, x1: 5.5, top: 24.2 },  // today's chimney with three pots (PHOTO); not drawn in 1980 (HABS)
};
const { LX, LZ, t } = D;
const IX = LX - t, IZ = LZ - t;

// ------------------------------------------------------------------ textures this model adds
// The scenic wallpaper: an impression, not a copy, of the landscape paper in the site's photographs of the room (trees,
// palms, domes and temples under a pale sky, on a dark green ground). One tile is 40 ft long and 9 ft 6 in. high.
export function addTextures(T) {
  const { rng, blotches, speckle } = T.helpers;
  T.add('scenic', [4096, 972, (ctx, W, H, seed) => {
    const r = rng(seed);
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
    sky.addColorStop(0, '#7f8a6c'); sky.addColorStop(0.5, '#b9b48c'); sky.addColorStop(1, '#cbbf92');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) {                       // clouds
      ctx.fillStyle = `rgba(225,218,185,${0.1 + r() * 0.12})`;
      ctx.beginPath(); ctx.ellipse(r() * W, H * (0.08 + r() * 0.3), 60 + r() * 160, 14 + r() * 26, 0, 0, Math.PI * 2); ctx.fill();
    }
    const hills = (y0, amp, col, n) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += W / n) ctx.lineTo(x, y0 - Math.abs(Math.sin(x * 0.0021 + r() * 0.5)) * amp - r() * amp * 0.3);
      ctx.lineTo(W, H); ctx.fill();
    };
    hills(H * 0.56, H * 0.12, '#7d8a70', 90);
    hills(H * 0.6, H * 0.08, '#5f7058', 70);
    ctx.fillStyle = 'rgba(160,165,135,.55)'; ctx.fillRect(0, H * 0.6, W, H * 0.03);      // water
    const building = (x, base, s) => {                    // a temple, a domed hall or a tower, in light stone
      const kind = r();
      ctx.fillStyle = '#b9a982'; ctx.strokeStyle = 'rgba(60,52,36,.55)'; ctx.lineWidth = 2;
      if (kind < 0.4) {
        const w = 170 * s, h = 90 * s;
        ctx.fillRect(x, base - h, w, h);
        ctx.beginPath(); ctx.moveTo(x - 8 * s, base - h); ctx.lineTo(x + w / 2, base - h - 40 * s); ctx.lineTo(x + w + 8 * s, base - h); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(90,80,60,.55)';
        for (let c = 0; c < 6; c++) ctx.fillRect(x + 12 * s + c * (w - 24 * s) / 5.5, base - h + 12 * s, 9 * s, h - 12 * s);
      } else if (kind < 0.75) {
        const w = 140 * s, h = 80 * s;
        ctx.fillRect(x, base - h, w, h);
        ctx.beginPath(); ctx.arc(x + w / 2, base - h, w * 0.32, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(90,80,60,.5)';
        for (let c = 0; c < 4; c++) ctx.fillRect(x + 14 * s + c * 32 * s, base - h * 0.75, 12 * s, 24 * s);
      } else {
        const w = 50 * s, h = 190 * s;
        ctx.fillRect(x, base - h, w, h);
        ctx.fillRect(x - 10 * s, base - h * 0.62, w + 20 * s, 8 * s);
        ctx.beginPath(); ctx.moveTo(x - 4 * s, base - h); ctx.lineTo(x + w / 2, base - h - 50 * s); ctx.lineTo(x + w + 4 * s, base - h); ctx.fill();
      }
    };
    for (let i = 0; i < 14; i++) building(r() * W, H * (0.6 + r() * 0.05), 0.6 + r() * 0.7);
    const tree = (x, base, s, dark) => {
      ctx.fillStyle = dark ? '#2a2a1c' : '#4a4630';
      ctx.fillRect(x - 6 * s, base - 120 * s, 12 * s, 120 * s);
      for (let k = 0; k < 22; k++) {                       // many small leafy masses, lit from the upper left
        const cx = x + (r() - 0.5) * 140 * s, cy = base - 140 * s - r() * 130 * s, rr = (22 + r() * 30) * s;
        ctx.fillStyle = `hsl(${78 + r() * 26},${14 + r() * 16}%,${(dark ? 10 : 18) + r() * 10}%)`;
        ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `hsla(${70 + r() * 20},25%,${(dark ? 22 : 34) + r() * 10}%,.55)`;
        ctx.beginPath(); ctx.arc(cx - rr * 0.3, cy - rr * 0.3, rr * 0.45, 0, Math.PI * 2); ctx.fill();
      }
    };
    const palm = (x, base, s) => {
      ctx.strokeStyle = '#6a5a3c'; ctx.lineWidth = 9 * s;
      const lean = (r() - 0.5) * 60 * s, topX = x + lean, topY = base - 300 * s;
      ctx.beginPath(); ctx.moveTo(x, base); ctx.quadraticCurveTo(x + lean * 0.2, base - 150 * s, topX, topY); ctx.stroke();
      ctx.strokeStyle = '#41552e'; ctx.lineWidth = 7 * s;
      for (let k = 0; k < 9; k++) {
        const a = -Math.PI / 2 + (k - 4) * 0.42, L = (70 + r() * 40) * s;
        ctx.beginPath(); ctx.moveTo(topX, topY);
        ctx.quadraticCurveTo(topX + Math.cos(a) * L * 0.7, topY + Math.sin(a) * L * 0.7 - 10 * s, topX + Math.cos(a) * L, topY + Math.sin(a) * L + L * 0.45); ctx.stroke();
      }
    };
    for (let i = 0; i < 20; i++) tree(r() * W, H * (0.66 + r() * 0.08), 0.55 + r() * 0.5, false);
    for (let i = 0; i < 9; i++) palm(r() * W, H * (0.78 + r() * 0.06), 0.8 + r() * 0.5);
    const fg = ctx.createLinearGradient(0, H * 0.72, 0, H);
    fg.addColorStop(0, 'rgba(38,52,32,.0)'); fg.addColorStop(0.3, '#273a25'); fg.addColorStop(1, '#16251a');
    ctx.fillStyle = fg; ctx.fillRect(0, H * 0.72, W, H * 0.28);
    for (let i = 0; i < 16; i++) tree(r() * W, H * (0.95 + r() * 0.05), 0.9 + r() * 0.6, true);
    blotches(ctx, W, H, r, 120, 30, 160, 'rgba(60,50,30,A)', 0.03, 0.09);       // age
    speckle(ctx, W, H, r, 40000, ['rgba(0,0,0,.05)', 'rgba(255,250,230,.05)'], 2);
  }, [40, 9.5], 71]);
}

export function makeMaterials(T) {
  const paper = T.scenic;
  paper.offset.set(0, -0.6 / 9.5);                         // the paper starts at the top of the baseboard
  paper.wrapT = THREE.ClampToEdgeWrapping;                  // above the cornice: sky; below the baseboard: ground
  return {
    clap: std({ map: T.clapWhite, color: 0xffffff, roughness: 0.8 }),
    trim: std({ color: 0xf4f2ec, roughness: 0.6 }),
    trimIn: std({ color: 0xf1ede2, roughness: 0.55 }),
    paper: std({ map: paper, roughness: 0.85 }),
    plaster: std({ map: T.plaster, color: 0xf2ede1, roughness: 0.95 }),
    ceil: std({ map: T.plaster, color: 0xf6f3ea, roughness: 0.95 }),
    floor: std({ map: T.floorPine, color: 0xb59a7a, roughness: 0.55 }),
    porchFloor: std({ map: T.floorPine, color: 0xd8d4cc, roughness: 0.7 }),
    found: std({ map: T.rubble, color: 0xd8ccb4, roughness: 0.95 }),
    stone: std({ map: T.stone, color: 0xd7d0c0, roughness: 0.85 }),
    roof: std({ map: T.seams, color: 0x82361a, roughness: 0.62, metalness: 0.12 }),   // painted metal, a deep rust red (PHOTO, 2019)
    roofUnder: std({ map: T.boards, color: 0xd4c6b0, roughness: 0.9 }),
    brick: std({ map: T.brickRed, color: 0xc8a090, roughness: 0.9 }),
    pot: std({ color: 0xa65a3a, roughness: 0.8 }),
    shutter80: std({ color: 0x24352a, roughness: 0.6 }),
    shutter: std({ color: 0x2f5b3a, roughness: 0.55 }),
    door: std({ color: 0xf2efe6, roughness: 0.55 }),
    firebox: std({ color: 0x1b1916, roughness: 0.9 }),
    hearth: std({ map: T.stone, color: 0x8e8a82, roughness: 0.8 }),
    iron: std({ color: 0x23211f, roughness: 0.55, metalness: 0.55 }),
    brass: std({ color: 0x9a7a3e, roughness: 0.35, metalness: 0.8 }),
    gilt: std({ color: 0xb08a42, roughness: 0.35, metalness: 0.75 }),
    mirror: std({ color: 0xc9d2d4, roughness: 0.05, metalness: 0.9 }),
    canvas: std({ color: 0x3a2e22, roughness: 0.7 }),
    rosewood: std({ color: 0x3b1d12, roughness: 0.45 }),
    leather: std({ color: 0x17130f, roughness: 0.5 }),
    marble: std({ color: 0xece8de, roughness: 0.3 }),
    carpet: std({ color: 0x1f4a32, roughness: 1 }),
    curtain: std({ color: 0x8e1a1f, roughness: 0.9, side: THREE.DoubleSide }),
    ivory: std({ color: 0xeee6d2, roughness: 0.4 }),
    glass: std({ color: 0xcfe1e6, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    grass: std({ map: T.grass, roughness: 1 }),
  };
}

// A planar roof face given by its outline (top surface), with an underside th lower and, optionally, edges (the eaves)
// closed. E: the eave direction for the seams' texture.
function roofFace(g, pts, E, th, { top = 'roof', under = 'roofUnder', edge = 'trim', edges = [] } = {}) {
  const n = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[2], pts[0])).normalize();
  if (n.y < 0) n.negate();
  const S = n.clone().cross(E).normalize();
  if (S.y < 0) S.negate();
  const uv = (p) => [p.dot(E), p.dot(S)];
  const down = (p) => p.clone().addScaledVector(n, -th);
  const tri = (a, b, c, key, nn) => key && g.tri(key, [a, b, c], [uv(a), uv(b), uv(c)], nn);
  for (let i = 1; i < pts.length - 1; i++) {
    tri(pts[0], pts[i], pts[i + 1], top, n);
    tri(down(pts[0]), down(pts[i]), down(pts[i + 1]), under, n.clone().negate());
  }
  for (const i of edges) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const out = new THREE.Vector3().subVectors(b, a).cross(n).normalize();
    g.quad(edge, [a, b, down(b), down(a)], [[0, 0], [a.distanceTo(b), 0], [a.distanceTo(b), th], [0, th]], out);
  }
}

// Height of the plane through three points at (x, z).
function planeAt(a, b, c) {
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
  return (x, z) => a.y - (n.x * (x - a.x) + n.z * (z - a.z)) / n.y;
}

// ------------------------------------------------------------------ the wing
// Builds the wing into `root` (a group: the whole-house model moves it into place) and returns its parts, doors,
// shutters, a finish switch and where one may stand (in the wing's own coordinates).
// ground(x, z): the ground's height under the wing (its own coordinates); at the Mansion it falls about 2 ft to the
// east, and the foundation, the porch's piers and skirt, and the steps follow it. eastOpen: the east door stands open
// into the dining hall (the Mansion builds the steps down to it).
export function buildWing(T, M, root, st, { prefix = '', eastOpen = false, ground = () => D.ground, eDoorH = D.eDoor.h } = {}) {
  // eDoorH: the east door's height; the whole-house model passes a lower one, under the floor of the room above the
  // dining hall (HABS section A-A draws the head there)
  const geos = {};
  const G = (name) => geos[prefix + name] || (geos[prefix + name] = new Geo());
  const doors = [], leaves = [];
  const rand = seeded(17);
  const wallP = (O, T_, N) => frameP(O, T_, Y, N.clone().negate());

  // ---------------- walls: clapboards outside; the scenic paper in the parlor, plaster in the bedroom (HABS, PHOTO)
  const walls = [];
  const W = (name, O, T_, N, L, outer, inner, inKey, holes, opts = {}) => {
    const w = { name, O, T: T_, N, L, holes, ...opts };
    w.sfx = opts.period === '1980' ? '1980' : opts.period === 'now' ? 'Now' : '';    // a period's own groups
    w.P = wall(G('walls' + w.sfx), { O, T: T_, N, t: opts.t || t, outer, inner, v0: opts.v0 ?? -0.3, top: opts.top ?? D.wallTop,
      holes: holes.map((h) => h.poly), k: { outer: opts.outKey || 'clap', inner: inKey, reveal: 'trim', top: 'trim', ends: opts.endKey } , ends: !!opts.endKey });
    walls.push(w);
    return w;
  };
  const winH = (u, d = D.win) => ({ kind: 'win', u, d, poly: rect(u - d.half, u + d.half, d.v0, d.v1) });
  const doorH = (u, half, h, kind = 'door') => ({ kind, u, half, h, poly: rect(u - half, u + half, -0.05, h) });
  // south (front): window, door, window
  W('south', V(-LX, 0, LZ), V(1, 0, 0), V(0, 0, 1), 2 * LX, [0, 2 * LX], [t, 2 * LX - t], 'paper',
    [winH(LX + D.sWins[0]), doorH(LX, D.door.half, D.door.top, 'front'), winH(LX + D.sWins[1])]);
  // north (bedroom)
  W('north', V(LX, 0, -LZ), V(-1, 0, 0), V(0, 0, -1), 2 * LX, [0, 2 * LX], [t, 2 * LX - t], 'plaster',
    D.nWins.map((x) => winH(LX - x)));
  // west: in 1980 the parlor part opened into the bay; the bay was "removed during the 1989-90 restoration" (NHL
  // photographs, 1993) and the wall has a window there today (PHOTO: 1993, 2010s); the bedroom part has one window
  const zs = (D.part.z0 + D.part.z1) / 2;
  W('westS', V(-LX, 0, LZ), V(0, 0, -1), V(-1, 0, 0), LZ - zs, [0, LZ - zs], [t, LZ - zs], 'paper',
    [{ kind: 'bay', poly: rect(LZ - D.bay.z1 + D.bay.t * 0.6, LZ - D.bay.z0 - D.bay.t * 0.6, -0.05, D.ceiling - 0.35) }], { period: '1980' });
  W('westSNow', V(-LX, 0, LZ), V(0, 0, -1), V(-1, 0, 0), LZ - zs, [0, LZ - zs], [t, LZ - zs], 'paper', [winH(LZ - D.wWinNow)], { period: 'now' });
  W('westN', V(-LX, 0, zs), V(0, 0, -1), V(-1, 0, 0), LZ + zs, [0, LZ + zs], [0, LZ + zs - t], 'plaster', [winH(zs - D.wWin)]);
  // east: a door from the parlor down to the dining hall
  W('eastS', V(LX, 0, zs), V(0, 0, 1), V(1, 0, 0), LZ - zs, [0, LZ - zs], [0, LZ - zs - t], 'paper',
    [doorH(D.eDoor.z - zs, D.eDoor.half, eDoorH, 'east')]);
  W('eastN', V(LX, 0, -LZ), V(0, 0, 1), V(1, 0, 0), LZ + zs, [0, LZ + zs], [t, LZ + zs], 'plaster', []);
  // the partition: paper on the parlor side, plaster on the bedroom side; two doors; the parlor fireplace opening
  const pt = D.part.z1 - D.part.z0;
  const fireHole = { kind: 'fire', poly: archOutline(D.fire.x + IX, D.fire.half, D.fire.h - D.fire.half * 0.9, D.fire.h, -0.05) };
  W('partition', V(-IX, 0, D.part.z1), V(1, 0, 0), V(0, 0, 1), 2 * IX, [0, 2 * IX], [0, 2 * IX], 'plaster',
    [...D.pDoors.map((x) => doorH(x + IX, D.pDoor.half, D.pDoor.h, 'inner')), fireHole],
    { t: pt, outKey: 'paper', top: D.ceiling + 0.02 });
  // the bay: three faces of "German" siding (HABS), each with a 2/2 window (HABS elevation, plan)
  const b = D.bay, bx = -LX - b.out;
  const bayPts = [[-LX, b.z0], [bx, b.f0], [bx, b.f1], [-LX, b.z1]];
  for (let i = 0; i < 3; i++) {
    const [x0, z0] = bayPts[i], [x1, z1] = bayPts[i + 1];
    const L = Math.hypot(x1 - x0, z1 - z0), Tt = V((x1 - x0) / L, 0, (z1 - z0) / L), N = V(-Tt.z, 0, Tt.x);
    W('bay' + i, V(x0, 0, z0), Tt, N, L, [0, L], [0, L], 'paper', [winH(L / 2, b.win)], { t: b.t, top: b.top, period: '1980' });
  }

  // ---------------- foundation (stone, HABS), corner boards, the frieze under the eaves
  {
    const g = G('found');
    for (const w of walls) {
      if (w.name === 'partition') continue;
      const tt = w.name.startsWith('bay') ? D.bay.t : t;
      let low = D.footing;                                     // into the ground along the whole wall (it slopes)
      for (let k = 0; k <= 8; k++) { const q = w.P(w.L * k / 8, 0, 0); low = Math.min(low, ground(q.x, q.z) - 0.6); }
      slab(G('found' + w.sfx), { front: 'found' }, w.P, rect(-0.05, w.L + 0.05, low, 0), { w0: -0.06, w1: tt });
    }
    const cb = G('trimOut');
    const sb = (a, c) => cb.box('trim', a.map((v, i) => Math.min(v, c[i])), a.map((v, i) => Math.max(v, c[i])));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * LX, z = sz * LZ;
      sb([x, 0, z - sz * 0.5], [x + sx * 0.08, 10.6, z + sz * 0.08]);
      sb([x - sx * 0.5, 0, z], [x + sx * 0.08, 10.6, z + sz * 0.08]);
    }
  }

  // ---------------- windows: frames, sash, casings in and out, the stool inside; shutters (louvred in 1980, HABS;
  // panelled now, PHOTO)
  for (const w of walls) for (const h of w.holes) {
    if (h.kind !== 'win') continue;
    const d = h.d, u0 = h.u - d.half, u1 = h.u + d.half, tt = w.name.startsWith('bay') ? D.bay.t : t;
    const isBay = w.name.startsWith('bay');
    const gO = G('trimOut' + w.sfx), gI = G('trimIn' + w.sfx);
    openingFrame(gO, 'trim', w.P, u0, u1, d.v0, d.v1, tt, { b: 0.14, face: 0.42, proud: 0.03 });
    sashWindow(gO, G('glass' + w.sfx), w.P, u0 + 0.14, u1 - 0.14, d.v0 + 0.14, d.v1 - 0.14, tt * 0.4,
      isBay ? { cols: 1, rows: 2, frame: 0.12, rails: [1] } : { cols: 4, rows: 6, frame: 0.12, bar: 0.04, rails: [3] });
    slab(gO, { front: 'trim' }, w.P, rect(u0 - 0.25, u1 + 0.25, d.v0 - 0.18, d.v0), { w0: -0.22, w1: 0.05 });   // sill
    slab(gI, { front: 'trimIn' }, w.P, rect(u0 - 0.38, u1 + 0.38, d.v0 - 0.5, d.v1 + 0.38), { holes: [rect(u0, u1, d.v0, d.v1)], w0: tt, w1: tt + 0.06 });
    slab(gI, { front: 'trimIn' }, w.P, rect(u0 - 0.3, u1 + 0.3, d.v0 - 0.08, d.v0), { w0: tt - 0.2, w1: tt + 0.22 });   // stool
    if (isBay) continue;                                       // the bay windows have no shutters in either source
    for (const side of [0, 1]) {
      const Dh = side ? w.T.clone().negate() : w.T.clone();
      const hinge = w.P(side ? u1 + 0.28 : u0 - 0.28, d.v0 + 0.02, -0.16);
      const wrap = new THREE.Group();
      wrap.position.copy(hinge);
      wrap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Dh, Y, Dh.clone().cross(Y).normalize()));
      const pivot = new THREE.Group();
      wrap.add(pivot);
      root.add(wrap);
      const Wd = d.half + 0.28, H = d.v1 - d.v0 - 0.04;
      const out = Dh.clone().cross(Y).dot(w.N) > 0 ? 1 : -1;
      const g80 = new Geo(), gNow = new Geo();
      // 1980: louvred (HABS elevation draws louvres)
      for (const [a0, a1, c0, c1] of [[0, 0.16, 0, H], [Wd - 0.16, Wd, 0, H], [0, Wd, 0, 0.3], [0, Wd, H - 0.25, H], [0, Wd, H / 2 - 0.1, H / 2 + 0.1]]) g80.box('shutter80', [a0, c0, 0], [a1, c1, out * 0.1]);
      for (let y = 0.4; y < H - 0.3; y += 0.18) if (Math.abs(y - H / 2) > 0.16) g80.obox('shutter80', V(Wd / 2, y, out * 0.05), V(1, 0, 0), V(0, Math.cos(0.7), Math.sin(0.7) * out), V(0, -Math.sin(0.7) * out, Math.cos(0.7)), [Wd / 2 - 0.16, 0.07, 0.01]);
      // today: two raised panels (PHOTO)
      gNow.box('shutter', [0, 0, 0], [Wd, H, out * 0.1]);
      for (const [c0, c1] of [[0.35, H / 2 - 0.2], [H / 2 + 0.2, H - 0.35]]) gNow.box('shutter', [0.18, c0, out * 0.1], [Wd - 0.18, c1, out * 0.13]);
      const m80 = g80.mesh(M, `${prefix}${w.name} shutter 1980`), mNow = gNow.mesh(M, `${prefix}${w.name} shutter`);
      for (const m of [m80, mNow]) { m.castShadow = m.receiveShadow = true; pivot.add(m); }
      leaves.push({ pivot, m80, mNow, sign: out > 0 ? -1 : 1, sfx: w.sfx });
    }
  }

  // ---------------- the front door: six panels, with a fan in the transom (HABS elevation, PHOTO); hinged to open in
  {
    const w = walls.find((x) => x.name === 'south'), u = LX, b = 0.18, d = D.door;
    const u0 = u - d.half, u1 = u + d.half;
    openingFrame(G('trimOut'), 'trim', w.P, u0, u1, 0, d.top, t, { b, face: 0.45, sill: false });
    slab(G('trimOut'), { front: 'trim' }, w.P, rect(u0 + b, u1 - b, d.leaf, d.leaf + 0.22), { w0: 0.05, w1: t - 0.05 });   // transom bar
    const P = w.P, wf = t * 0.4;
    G('glass').face('glass', rect(u0 + b, u1 - b, d.leaf + 0.22, d.top - b), [], (q) => P(q[0], q[1], wf), w.N);
    const cx = u, cy = d.leaf + 0.3, R = d.half - b - 0.05;
    for (let k = 0; k <= 8; k++) {                         // the fan: radiating bars over a half-round
      const a = Math.PI * k / 8;
      G('trimOut').beam('trim', P(cx, cy, wf), P(cx + Math.cos(a) * R, cy + Math.sin(a) * Math.min(R, d.top - b - cy - 0.05), wf), 0.04, 0.04, { up: w.N });
    }
    for (let k = 0; k < 16; k++) {
      const a0 = Math.PI * k / 16, a1 = Math.PI * (k + 1) / 16, ry = Math.min(R, d.top - b - cy - 0.05);
      G('trimOut').beam('trim', P(cx + Math.cos(a0) * R, cy + Math.sin(a0) * ry, wf), P(cx + Math.cos(a1) * R, cy + Math.sin(a1) * ry, wf), 0.05, 0.05, { up: w.N });
      G('trimOut').beam('trim', P(cx + Math.cos(a0) * 0.45, cy + Math.sin(a0) * 0.4, wf), P(cx + Math.cos(a1) * 0.45, cy + Math.sin(a1) * 0.4, wf), 0.04, 0.04, { up: w.N });
    }
    casing(G('trimIn'), w.P, u0, u1, d.top, t, t + 0.06, 0.4);
    const leaf = doorLeaf(M, u1 - u0 - 2 * b - 0.02, d.leaf - 0.02, `${prefix}front door leaf`);
    const hinge = w.P(u0 + b + 0.01, 0.01, t - 0.12);
    const { pivot } = hang(root, hinge, w.T.clone(), leaf, w.N);
    const out = w.P(u, 0, -14), mid = w.P(u, 0, t / 2), inn = w.P(u, 0, t + 4);
    doors.push({ id: prefix + 'front door', pivot, sign: 1, open: 1.6,
      route: { out: [out.x, 0, out.z], mid: [mid.x, 0, mid.z], in: [inn.x, 0, inn.z] },
      hit: (p) => Math.abs(p.x) < d.half && p.z > LZ - t - 0.3 && p.z < LZ + 0.4 && p.y > -0.2 && p.y < d.leaf });
  }
  // the inner doors (open, as in the photographs; shut with the Mansion's "Inside doors" switch, st.doors) and the door
  // to the dining hall (open into the parlor when eastOpen)
  const innerLeaves = [];
  for (const w of walls) for (const h of w.holes) {
    if (h.kind !== 'inner' && h.kind !== 'east') continue;
    const u0 = h.u - h.half, u1 = h.u + h.half, tt = w.name === 'partition' ? pt : t;
    openingFrame(G('trimIn'), 'trimIn', w.P, u0, u1, 0, h.h, tt, { b: 0.12, face: 0, sill: false, proud: 0.02 });
    for (const wf of [-0.06, tt]) casing(G('trimIn'), w.P, u0, u1, h.h, wf, wf + 0.06, 0.38);
    const leaf = doorLeaf(M, u1 - u0 - 0.26, h.h - 0.14, `${prefix}${w.name} door leaf`);
    const { pivot } = hang(root, w.P(u0 + 0.13, 0.02, tt - 0.1), w.T.clone(), leaf, w.N);
    const a = h.kind === 'inner' ? 1.75 : eastOpen ? -1.75 : 0;          // into the bedroom; the east door into the parlor (HABS plan)
    pivot.rotation.y = a;
    innerLeaves.push({ pivot, a });
  }

  // ---------------- floors, ceilings, baseboards and the cornice inside
  {
    const parlor = [[-IX, D.part.z1], [IX, D.part.z1], [IX, IZ], [-IX, IZ], [-IX, D.bay.z1 - 0.1], [bx + b.t, D.bay.f1 - 0.1], [bx + b.t, D.bay.f0 + 0.1], [-IX, D.bay.z0 + 0.1]];
    const parlorNow = rect(-IX, IX, D.part.z1, IZ), bayFloor = [[-IX, D.bay.z1 - 0.1], [bx + b.t, D.bay.f1 - 0.1], [bx + b.t, D.bay.f0 + 0.1], [-IX, D.bay.z0 + 0.1]];
    const bedroom = rect(-IX, IX, -IZ, D.part.z0);
    for (const [poly, sfx] of [[parlorNow, ''], [bayFloor, '1980'], [bedroom, '']]) {
      slab(G('floor' + sfx), { front: 'floor', back: 'floor', side: 'floor' }, PLAN, poly, { w0: -0.2, w1: 0, front: false });
      slab(G('ceiling' + sfx), { front: 'ceil', back: 'roofUnder', side: 'trimIn' }, PLAN, poly, { w0: D.ceiling, w1: D.ceiling + 0.15, sides: false });
    }
    for (const x of D.pDoors) slab(G('floor'), { front: 'floor' }, PLAN, rect(x - D.pDoor.half, x + D.pDoor.half, D.part.z0, D.part.z1), { w0: -0.2, w1: 0, front: false });
    slab(G('floor'), { front: 'floor' }, PLAN, rect(-D.door.half, D.door.half, IZ, LZ), { w0: -0.2, w1: 0, front: false });
    // baseboards and a cornice round each room (HABS section draws both)
    const runs = (poly, close = true) => poly.map((p, i) => [p, poly[(i + 1) % poly.length]]).slice(0, close ? poly.length : poly.length - 1);
    const gaps = [...D.pDoors.flatMap((x) => [[x, D.part.z1, D.pDoor.half], [x, D.part.z0, D.pDoor.half]]),
      [0, IZ, D.door.half], [IX, D.eDoor.z, D.eDoor.half]];
    const strip = (a, c, y0, y1, d0, cut, sfx = '') => {
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (L < 0.05) return;
      const Tt = V((c[0] - a[0]) / L, 0, (c[1] - a[1]) / L), Nin = V(-Tt.z, 0, Tt.x);      // inward for this room outline
      const Pw = frameP(V(a[0], 0, a[1]), Tt, Y, Nin);
      let segs = [[0, L]];
      if (cut) for (const [gx, gz, gh] of gaps) {
        const s = (gx - a[0]) * Tt.x + (gz - a[1]) * Tt.z, off = Math.abs((gx - a[0]) * Nin.x + (gz - a[1]) * Nin.z);
        if (off > 0.7 || s < 0 || s > L) continue;
        segs = segs.flatMap(([p, q]) => (s + gh <= p || s - gh >= q ? [[p, q]] : [[p, s - gh], [s + gh, q]].filter(([m, n]) => n - m > 0.05)));
      }
      for (const [p, q] of segs) slab(G('trimIn' + sfx), { front: 'trimIn' }, Pw, rect(p, q, y0, y1), { w0: 0, w1: d0 });
    };
    const ccw = (poly) => { let s = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; s += p[0] * q[1] - q[0] * p[1]; } return s > 0 ? poly : poly.slice().reverse(); };
    for (const [poly, sfx] of [[parlor, '1980'], [parlorNow, 'Now'], [bedroom, '']]) for (const [a, c] of runs(ccw(poly))) {
      strip(a, c, 0, 0.62, 0.07, true, sfx);
      strip(a, c, D.ceiling - 0.45, D.ceiling, 0.12, false, sfx);
      strip(a, c, D.ceiling - 0.22, D.ceiling, 0.26, false, sfx);
    }
  }

  // ---------------- the parlor fireplace: a mantel with pilasters and an arched cast-iron opening (HABS section; PHOTO)
  {
    const g = G('mantel'), f = D.fire, z = D.part.z1, [mw, mh] = f.mantel;
    const x0 = f.x - mw / 2, x1 = f.x + mw / 2;
    for (const xa of [x0, x1 - 0.55]) g.box('trimIn', [xa, 0, z], [xa + 0.55, mh - 0.9, z + 0.32]);              // pilasters
    g.box('trimIn', [x0, mh - 0.9, z], [x1, mh - 0.25, z + 0.3]);                                               // frieze
    g.box('trimIn', [x0 - 0.25, mh - 0.25, z], [x1 + 0.25, mh, z + 0.62]);                                      // shelf
    slab(g, { front: 'iron' }, frameP(V(0, 0, z + 0.04), V(1, 0, 0), Y, V(0, 0, -1)), rect(f.x - f.half - 0.55, f.x + f.half + 0.55, 0, f.h + 0.55),
      { holes: [archOutline(f.x, f.half, f.h - f.half * 0.9, f.h)], w0: -0.04, w1: 0.02 });                   // the iron surround
    g.box('firebox', [f.x - f.half, 0, D.chim.z0 + 0.6], [f.x + f.half, f.h, z - pt + 0.02]);
    g.box('hearth', [f.x - mw / 2 + 0.2, 0, z], [f.x + mw / 2 - 0.2, 0.06, z + 1.5]);
    // chimney mass in the partition, the bedroom side plastered, with its own fireplace (HABS plan)
    const c = D.chim, f2 = D.fire2;
    g.box('plaster', [c.x0, 0, c.z0], [c.x1, D.ceiling, D.part.z0 + 0.01], { skip: '+c' });
    const [m2w, m2h] = f2.mantel;
    g.box('firebox', [f2.x - f2.half, 0, c.z0 - 0.02], [f2.x + f2.half, f2.h, c.z0 + 0.04]);
    for (const xa of [f2.x - m2w / 2, f2.x + m2w / 2 - 0.45]) g.box('trimIn', [xa, 0, c.z0 - 0.25], [xa + 0.45, m2h - 0.6, c.z0]);
    g.box('trimIn', [f2.x - m2w / 2, m2h - 0.6, c.z0 - 0.22], [f2.x + m2w / 2, m2h - 0.15, c.z0]);
    g.box('trimIn', [f2.x - m2w / 2 - 0.2, m2h - 0.15, c.z0 - 0.5], [f2.x + m2w / 2 + 0.2, m2h, c.z0]);
    g.box('hearth', [f2.x - m2w / 2 + 0.2, 0, c.z0 - 1.4], [f2.x + m2w / 2 - 0.2, 0.06, c.z0]);
  }

  // ---------------- roofs. 1980: a gable roof with a bracketed cornice, the gables boarded (HABS). Today: the same gable
  // with a plain cornice, and the porch under a low roof of its own (PHOTO; until 2026-11-20 shown hipped). Both of
  // standing-seam metal (HABS material notes), red (PHOTO).
  const R = D.roof, sE = R.eave, zE = LZ + sE, yE = R.ridge - R.pitch * zE;
  {
    const g = G('roof1980'), x0 = -LX - R.verge, x1 = LX + R.verge;
    for (const s of [-1, 1]) {
      const pts = [V(x0, yE, s * zE), V(x1, yE, s * zE), V(x1, R.ridge, 0), V(x0, R.ridge, 0)];
      roofFace(g, pts, V(1, 0, 0), R.th, { edges: [0, 1, 3] });
    }
    g.box('roof', [x0, R.ridge - 0.05, -0.2], [x1, R.ridge + 0.12, 0.2]);
    // gables (boarded, clapboards) and a cornice: frieze, soffit and scroll brackets at the corners (HABS)
    for (const sx of [-1, 1]) {
      const Pg = frameP(V(sx * LX, 0, 0), V(0, 0, 1), Y, V(-sx, 0, 0));
      slab(g, { front: 'clap', back: 'roofUnder', side: 'trim' }, Pg, [[-LZ, D.wallTop], [LZ, D.wallTop], [0, R.ridge - 0.3]].map(([z, y]) => [z, Math.min(y, R.ridge - R.pitch * Math.abs(z) - 0.3)]), { w0: -0.02, w1: 0.1 });
      for (const s of [-1, 1]) g.beam('trim', V(sx * (LX + R.verge - 0.1), yE - 0.05, s * zE), V(sx * (LX + R.verge - 0.1), R.ridge - 0.05, 0), 0.2, 0.6);
    }
    for (const s of [-1, 1]) {
      const ys = yE - 0.42;                                  // the soffit, level with the bottom of the eave
      g.box('trim', [-LX - 0.1, ys - 0.85, s * LZ - (s > 0 ? 0 : 0.12)], [LX + 0.1, ys, s * LZ + (s > 0 ? 0.12 : 0)]);   // frieze
      g.box('trim', [-LX - 0.2, ys - 0.05, Math.min(s * LZ, s * zE)], [LX + 0.2, ys + 0.05, Math.max(s * LZ, s * zE)]); // soffit
      for (const sx of [-1, 1]) for (const k of [0, 1]) bracket(g, V(sx * (LX - 0.3 - k * 0.7), ys - 0.05, s * (LZ + 0.12)), V(0, 0, s), 1.25);
    }
  }
  {
    const g = G('roofNow'), x0 = -LX - R.verge, x1 = LX + R.verge;
    for (const s of [-1, 1]) {
      const pts = [V(x0, yE, s * zE), V(x1, yE, s * zE), V(x1, R.ridge, 0), V(x0, R.ridge, 0)];
      roofFace(g, pts, V(1, 0, 0), R.th, { edges: [0, 1, 3] });
    }
    g.box('roof', [x0, R.ridge - 0.05, -0.2], [x1, R.ridge + 0.12, 0.2]);
    for (const sx of [-1, 1]) {
      const Pg = frameP(V(sx * LX, 0, 0), V(0, 0, 1), Y, V(-sx, 0, 0));
      slab(g, { front: 'clap', back: 'roofUnder', side: 'trim' }, Pg, [[-LZ, D.wallTop], [LZ, D.wallTop], [0, R.ridge - 0.3]].map(([z, y]) => [z, Math.min(y, R.ridge - R.pitch * Math.abs(z) - 0.3)]), { w0: -0.02, w1: 0.1 });
      for (const s of [-1, 1]) g.beam('trim', V(sx * (LX + R.verge - 0.1), yE - 0.05, s * zE), V(sx * (LX + R.verge - 0.1), R.ridge - 0.05, 0), 0.2, 0.45);
    }
    for (const s of [-1, 1]) {
      const ys = yE - 0.42;
      g.box('trim', [-LX - 0.1, ys - 0.6, s * LZ - (s > 0 ? 0 : 0.12)], [LX + 0.1, ys, s * LZ + (s > 0 ? 0.12 : 0)]);   // frieze
      g.box('trim', [-LX - 0.2, ys - 0.05, Math.min(s * LZ, s * zE)], [LX + 0.2, ys + 0.05, Math.max(s * LZ, s * zE)]); // soffit
    }
    // the porch: the entablature on the columns, its ceiling, and a low roof of its own under the main eave
    const p = D.porch;
    g.box('trim', [p.x0, 9.6, p.z1 - 0.75], [p.x1, 10.6, p.z1 - 0.05]);
    g.box('trim', [p.x0, 9.6, LZ], [p.x0 + 0.7, 10.6, p.z1 - 0.05]);
    g.box('trim', [p.x1 - 0.7, 9.6, LZ], [p.x1, 10.6, p.z1 - 0.05]);
    slab(g, { front: 'trim', back: 'trim' }, PLAN, rect(p.x0, p.x1, LZ, p.z1), { w0: 10.05, w1: 10.12, sides: false });
    roofFace(g, [V(p.x0 - 0.2, 10.75, p.z1 + 0.2), V(p.x1 + 0.2, 10.75, p.z1 + 0.2), V(p.x1 + 0.2, yE - 0.55, LZ + 0.12), V(p.x0 - 0.2, yE - 0.55, LZ + 0.12)], V(1, 0, 0), 0.18, { edges: [0, 1, 3] });
    for (const x of [p.x0 - 0.2, p.x1 - 0.05]) g.box('trim', [x, 10.1, LZ + 0.12], [x + 0.25, 10.75, p.z1 + 0.2]);
  }

  // ---------------- the bay's roof (1980 only; the bay was removed in 1989-90): hipped against the wall, over a
  // dentilled cornice (HABS elevation, section). H: the height of its top edge at the wall, a number or a function of z.
  const bayRoof = (name, H) => {
    const g = G(name), e = b.top + 0.4, o = 0.55, Hz = typeof H === 'function' ? H : () => H;
    const P0 = V(-LX, e, b.z0 - o), P1 = V(bx - o, e, b.f0 - o * 0.6), P2 = V(bx - o, e, b.f1 + o * 0.6), P3 = V(-LX, e, b.z1 + o);
    const T0 = V(-LX, Hz(b.f0), b.f0), T1 = V(-LX, Hz(b.f1), b.f1);
    roofFace(g, [P1, P2, T1, T0], V(0, 0, 1), 0.2, { edges: [0] });
    roofFace(g, [P0, P1, T0], new THREE.Vector3().subVectors(P1, P0).normalize(), 0.2, { edges: [0] });
    roofFace(g, [P2, P3, T1], new THREE.Vector3().subVectors(P3, P2).normalize(), 0.2, { edges: [0] });
  };
  bayRoof('bayRoof1980', b.top + 0.4 + 0.66 * b.out);
  {
    const g = G('bayTrim');
    for (let i = 0; i < 3; i++) {                           // cornice with dentils round the bay (HABS elevation)
      const [x0, z0] = bayPts[i], [x1, z1] = bayPts[i + 1];
      const L = Math.hypot(x1 - x0, z1 - z0), Tt = V((x1 - x0) / L, 0, (z1 - z0) / L), N = V(-Tt.z, 0, Tt.x);
      const P = frameP(V(x0, 0, z0), Tt, Y, N);
      slab(g, { front: 'trim' }, P, rect(-0.3, L + 0.3, b.top - 0.75, b.top + 0.4), { w0: 0, w1: 0.12 });
      slab(g, { front: 'trim' }, P, rect(-0.45, L + 0.45, b.top + 0.18, b.top + 0.42), { w0: 0, w1: 0.5 });
      for (let u = 0.15; u < L - 0.1; u += 0.45) slab(g, { front: 'trim' }, P, rect(u, u + 0.2, b.top - 0.1, b.top + 0.18), { w0: 0.1, w1: 0.32 });
    }
  }

  // ---------------- porches. 1980: square posts, sawn brackets and a scalloped valance under a shallow roof of its own
  // (HABS). Today: round columns with a railing, under the main roof (PHOTO).
  {
    const g = G('porch1980'), p = D.porch80, zf = p.z1 - 0.35;
    slab(g, { front: 'porchFloor', side: 'trim', back: 'porchFloor' }, PLAN, rect(p.x0, p.x1, LZ, p.z1), { w0: -0.35, w1: -0.05 });
    for (const x of p.posts) {
      g.box('trim', [x - 0.25, -0.05, zf - 0.25], [x + 0.25, 0.6, zf + 0.25]);                    // base block
      g.box('trim', [x - 0.19, 0.6, zf - 0.19], [x + 0.19, 9.9, zf + 0.19]);
      for (const s of [-1, 1]) bracket(g, V(x + s * 0.19, 9.9, zf), V(s, 0, 0), 1.3);
      bracket(g, V(x, 9.9, zf - 0.19), V(0, 0, -1), 1.1);
    }
    g.box('trim', [p.x0, 9.9, zf - 0.2], [p.x1, 10.35, zf + 0.2]);                                 // plate
    const yIn = yE - 1.2, yOut = 10.75;
    const pr = [V(p.x0 - 0.3, yOut, p.z1 + 0.3), V(p.x1 + 0.3, yOut, p.z1 + 0.3), V(p.x1 + 0.3, yIn, LZ + 0.1), V(p.x0 - 0.3, yIn, LZ + 0.1)];
    roofFace(g, pr, V(1, 0, 0), 0.2, { edges: [0, 1, 3] });
    // print only: what the porch roof rests on, along the posts and against the wall (a gap shows on the page)
    G('porch1980 (print)').box('trim', [p.x0, 10.3, zf - 0.2], [p.x1, 10.85, zf + 0.2]);
    G('porch1980 (print)').box('trim', [p.x0, yIn - 0.6, LZ - 0.1], [p.x1, yIn - 0.05, LZ + 0.3]);
    g.box('trim', [p.x0 - 0.3, 10.25, p.z1 + 0.25], [p.x1 + 0.3, 10.75, p.z1 + 0.35]);             // fascia
    // the scalloped valance under the fascia
    const val = [[p.x0 - 0.3, 10.25]];
    for (let x = p.x0 - 0.3; x < p.x1 + 0.3 - 0.01; x += 0.5) for (let k = 1; k <= 5; k++) val.push([x + 0.5 * k / 5, 10.0 - Math.sin(Math.PI * k / 5) * 0.12 - 0.05]);
    val.push([p.x1 + 0.3, 10.25]);
    slab(g, { front: 'trim' }, frameP(V(0, 0, p.z1 + 0.3), V(1, 0, 0), Y, V(0, 0, -1)), val.reverse().map(([x, y]) => [x, y]), { w0: 0, w1: 0.05 });
    stoneSteps(g, 0, p.z1, 5.8, ground);
    porchBase(g, p.x0, p.x1, p.z1, p.posts, zf, ground);
  }
  {
    const g = G('porchNow'), p = D.porch, zc = p.z1 - 0.45;
    slab(g, { front: 'porchFloor', side: 'trim', back: 'porchFloor' }, PLAN, rect(p.x0, p.x1, LZ, p.z1), { w0: -0.35, w1: -0.05 });
    for (const x of p.cols) {
      g.box('trim', [x - 0.42, -0.05, zc - 0.42], [x + 0.42, 0.35, zc + 0.42]);                    // plinth
      g.addBuffer('trim', new THREE.CylinderGeometry(0.28, 0.34, 9.0, 20), new THREE.Matrix4().makeTranslation(x, 4.85, zc));
      g.addBuffer('trim', new THREE.CylinderGeometry(0.44, 0.34, 0.35, 20), new THREE.Matrix4().makeTranslation(x, 9.45, zc));
      g.box('trim', [x - 0.46, 9.55, zc - 0.46], [x + 0.46, 9.65, zc + 0.46]);
    }
    // railings: between the columns, but not in front of the door; along the two ends (PHOTO)
    const rail = (a, c) => {
      const L = a.distanceTo(c), d = new THREE.Vector3().subVectors(c, a).normalize();
      g.beam('trim', a.clone().setY(2.75), c.clone().setY(2.75), 0.32, 0.14);
      g.beam('trim', a.clone().setY(0.35), c.clone().setY(0.35), 0.22, 0.14);
      for (let s = 0.3; s < L - 0.15; s += 0.42) { const q = a.clone().addScaledVector(d, s); g.box('trim', [q.x - 0.06, 0.4, q.z - 0.06], [q.x + 0.06, 2.7, q.z + 0.06]); }
    };
    const [c0, c1, c2, c3] = p.cols;
    rail(V(c0 + 0.35, 0, zc), V(c1 - 0.35, 0, zc));
    rail(V(c2 + 0.35, 0, zc), V(c3 - 0.35, 0, zc));
    rail(V(c0, 0, zc - 0.35), V(c0, 0, LZ + 0.3));
    rail(V(c3, 0, zc - 0.35), V(c3, 0, LZ + 0.3));
    stoneSteps(g, 0, p.z1, 6.0, ground);
    porchBase(g, p.x0, p.x1, p.z1, p.cols, zc, ground);
    // two cast-iron urns at the steps (PHOTO)
    for (const x of [-2.6, 2.6]) {
      const tr = new THREE.Matrix4().makeTranslation(x, 0, p.z1 - 0.5);
      g.addBuffer('iron', new THREE.CylinderGeometry(0.3, 0.38, 0.12, 14), tr.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.06, 0)));
      g.addBuffer('iron', new THREE.CylinderGeometry(0.1, 0.12, 1.1, 10), tr.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.6, 0)));
      g.addBuffer('iron', new THREE.CylinderGeometry(0.75, 0.32, 0.65, 16), tr.clone().multiply(new THREE.Matrix4().makeTranslation(0, 1.45, 0)));
    }
  }

  // ---------------- today's chimney on the ridge, brick, with three clay pots (PHOTO). The 1980 drawings show none.
  {
    const g = G('chimney'), c = D.chimney;
    g.box('brick', [c.x0, D.ceiling, D.chim.z0 + 0.1], [c.x1, c.top, D.part.z1 + 0.1]);
    g.box('brick', [c.x0 - 0.15, c.top - 0.5, D.chim.z0 - 0.05], [c.x1 + 0.15, c.top - 0.25, D.part.z1 + 0.25]);
    for (let k = 0; k < 3; k++) g.addBuffer('pot', new THREE.CylinderGeometry(0.42, 0.48, 1.3, 14), new THREE.Matrix4().makeTranslation(c.x0 + 0.55 + k * 0.95, c.top + 0.65, (D.chim.z0 + D.part.z1) / 2));
  }

  // ---------------- furnishings, after the site's photographs of the room (2010s): carpet, sofa, square piano, tables,
  // chairs, mirrors, the portrait over the mantel and red curtains. Their places are a GUESS.
  furnish(G('furniture'), D);

  const parts = meshes(geos, M, root);
  for (const k of ['furniture']) if (parts[prefix + k]) parts[prefix + k].userData.noPrint = true;

  let cutOn = false;
  const show = (name, on) => { if (parts[prefix + name]) parts[prefix + name].visible = on; };
  const apply = () => {
    const now = st.period === 'today';
    show('roof1980', !now && !cutOn);
    show('roofNow', now && !cutOn);
    show('bayRoof1980', !now && !cutOn);
    for (const k of ['walls', 'found', 'trimOut', 'trimIn', 'glass', 'floor']) { show(k + '1980', !now); show(k + 'Now', now); }
    show('bayTrim', !now);
    show('ceiling1980', !now && !cutOn);
    show('chimney', st.chimney === 'on' && !cutOn);
    show('porch1980', st.porch === '1980');
    show('porchNow', st.porch === 'today');
    show('ceiling', !cutOn);
    show('furniture', st.furniture === 'on');
    for (const l of innerLeaves) l.pivot.rotation.y = st.doors === 'closed' ? 0 : l.a;
    for (const l of leaves) {
      const here = l.sfx === '' || (l.sfx === 'Now') === now;
      l.m80.visible = here && st.shutters === 'louvred';
      l.mNow.visible = here && st.shutters === 'panelled';
      l.pivot.rotation.y = l.sign * (Math.PI - 0.1);
    }
  };
  const onCut = (on) => { cutOn = on; apply(); };

  const bayIn = [[-IX, D.bay.z0 + 0.4], [bx + b.t + 0.35, D.bay.f0 + 0.3], [bx + b.t + 0.35, D.bay.f1 - 0.3], [-IX, D.bay.z1 - 0.4]];
  const inPoly = (x, z, poly) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, zi] = poly[i], [xj, zj] = poly[j];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  const canStand = (x, z, y, doorOpen) => {
    if (y > 4) return null;
    const m = 0.45;
    if (Math.abs(x) < IX - m && z > D.part.z1 + m && z < IZ - m) return 0;                       // parlor
    if (st.period !== 'today' && x < -IX + 0.6 && inPoly(x, z, bayIn)) return 0;                  // the bay (1980)
    if (Math.abs(x) < IX - m && z < D.part.z0 - m && z > -IZ + m                                   // bedroom, not the chimney
      && !(x > D.chim.x0 - 0.4 && x < D.chim.x1 + 0.4 && z > D.chim.z0 - 1.5)) return 0;
    if (D.pDoors.some((xd) => Math.abs(x - xd) < D.pDoor.half - 0.35) && z <= D.part.z1 + m && z >= D.part.z0 - m) return 0;
    const p = st.porch === 'today' ? D.porch : D.porch80;
    if (x > p.x0 + 0.5 && x < p.x1 - 0.5 && z > LZ + 0.3 && z < p.z1 - 0.7) return -0.05;
    if (doorOpen && Math.abs(x) < D.door.half - 0.4 && z >= IZ - m && z <= LZ + 0.4) return 0;
    if (eastOpen && Math.abs(z - D.eDoor.z) < D.eDoor.half - 0.35 && x >= IX - m && x <= LX + 0.05) return 0;
    return null;
  };
  apply();
  return { parts, doors, apply, onCut, canStand, floors: [parts[prefix + 'floor'], parts[prefix + 'floor1980'], parts[prefix + 'porch1980'], parts[prefix + 'porchNow']].filter(Boolean) };
}

// An arched opening outline (u = centre, half-width, springing height, apex height), as a hole in a wall.
function archOutline(uc, half, spring, apex, base = 0) {
  const pts = [[uc - half, base], [uc + half, base], [uc + half, spring]];
  const rise = apex - spring;
  for (let k = 1; k < 12; k++) { const a = Math.PI * k / 12; pts.push([uc + Math.cos(a) * half, spring + Math.sin(a) * rise]); }
  pts.push([uc - half, spring]);
  return pts;
}

// The flat casing round a door opening (u0..u1, up to v1), boards `wd` wide, from depth w0 to w1.
function casing(g, P, u0, u1, v1, w0, w1, wd) {
  for (const r of [rect(u0 - wd, u0, 0, v1 + wd), rect(u1, u1 + wd, 0, v1 + wd), rect(u0, u1, v1, v1 + wd)]) slab(g, { front: 'trimIn' }, P, r, { w0, w1 });
}

// A six-panel door leaf in its own frame: x along the leaf from the hinge, y up, z through it.
function doorLeaf(M, Wd, H, name) {
  const g = new Geo();
  const Pl = frameP(V(0, 0, 0.09), V(1, 0, 0), Y, V(0, 0, -1));
  const rows = [[0.55, 2.8], [3.2, 5.6], [6.0, H - 0.45]];
  const rec = [];
  for (const [b0, b1] of rows) for (const [a0, a1] of [[0.32, Wd / 2 - 0.16], [Wd / 2 + 0.16, Wd - 0.32]]) if (b1 > b0 + 0.3) rec.push({ poly: rect(a0, a1, b0, b1), depth: 0.04 });
  slab(g, { front: 'door', back: 'door', side: 'door' }, Pl, rect(0, Wd, 0, H), { recesses: rec, w0: 0, w1: 0.17, back: false });
  const Pb = frameP(V(0, 0, -0.08), V(1, 0, 0), Y, V(0, 0, 1));
  slab(g, { front: 'door' }, Pb, rect(0, Wd, 0, H), { recesses: rec, w0: 0, w1: 0.001, back: false, sides: false });
  for (const z of [0.15, -0.15]) g.addBuffer('brass', new THREE.SphereGeometry(0.08, 10, 8), new THREE.Matrix4().makeTranslation(Wd - 0.3, 3.4, z));
  const m = g.mesh(M, name);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// Hang a leaf on a vertical hinge at `hinge`, closed along direction Dh; returns the pivot to turn.
function hang(root, hinge, Dh, mesh, N) {
  const wrap = new THREE.Group();
  wrap.position.copy(hinge);
  const Z = Dh.clone().cross(Y).normalize();
  wrap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Dh, Y, Z));
  const pivot = new THREE.Group();
  wrap.add(pivot);
  pivot.add(mesh);
  root.add(wrap);
  return { wrap, pivot };
}

// A sawn scroll bracket under a beam: from point A (at the top, on the post or wall) reaching out along F.
function bracket(g, A, F, size) {
  const pts = [[0, 0], [size, 0]];
  for (let k = 1; k < 10; k++) { const a = Math.PI / 2 * k / 10; pts.push([size - size * Math.sin(a), -size + size * Math.cos(a)]); }
  pts.push([0, -size]);
  const side = V(-F.z, 0, F.x);
  slab(g, { front: 'trim' }, frameP(A.clone().addScaledVector(side, -0.05), F, Y, side), pts, { w0: 0, w1: 0.1 });
}

// Stone steps in front of a porch: centred at x, from the porch edge z1 outward, `n` risers of 0.25 ft (GUESS).
// Stone steps down from a porch floor (top -0.05) at z1 to the ground in front: as many risers of about 7 in. as the drop
// needs, the last one bedded in the ground.
function stoneSteps(g, x, z1, w, ground) {             // the top step runs back under the porch floor to its base
  const gy = ground(x, z1 + 1.0), drop = -0.05 - gy, n = Math.max(1, Math.round(drop / 0.58)), rs = drop / (n + 1);
  for (let k = 1; k <= n; k++) g.box('stone', [x - w / 2, Math.min(gy, ground(x, z1 + k)) - 0.4, z1 + (k - 1) * 1.0 - (k === 1 ? 0.45 : 0)], [x + w / 2, -0.05 - rs * k, z1 + k * 1.0]);
}
// Under a porch floor (bottom -0.35): a brick pier under each post (HABS photo 2, 1979, shows one) and, set back under the
// floor's edge, a skirt of white slats on a dark backing, front and ends, down to the ground.
function porchBase(g, x0, x1, z1, posts, zp, ground) {
  for (const x of posts) g.box('brick', [x - 0.42, ground(x, zp) - 0.4, zp - 0.42], [x + 0.42, -0.35, zp + 0.42]);
  const runs = [[[x0 + 0.15, z1 - 0.3], [x1 - 0.15, z1 - 0.3]], [[x0 + 0.15, LZ], [x0 + 0.15, z1 - 0.3]], [[x1 - 0.15, LZ], [x1 - 0.15, z1 - 0.3]]];
  for (const [a, b] of runs) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
    for (let s = 0; s < L - 0.01; s += 0.45) {
      const x = a[0] + tx * (s + 0.2), z = a[1] + tz * (s + 0.2), gy = ground(x, z) - 0.25, e = Math.min(0.45, L - s);
      const xa = a[0] + tx * s, za = a[1] + tz * s, xb = a[0] + tx * (s + e), zb = a[1] + tz * (s + e);
      g.box('canvas', [Math.min(xa, xb) - (tz ? 0.02 : 0), gy, Math.min(za, zb) - (tx ? 0.02 : 0)], [Math.max(xa, xb) + (tz ? 0.02 : 0), -0.36, Math.max(za, zb) + (tx ? 0.02 : 0)]);
      g.box('trim', [x - (tx ? 0.07 : 0.05), gy, z - (tz ? 0.07 : 0.05)], [x + (tx ? 0.07 : 0.05), -0.36, z + (tz ? 0.07 : 0.05)]);
    }
  }
}

function furnish(g, D) {
  const tr = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
  const IXl = D.LX - D.t, IZl = D.LZ - D.t;
  g.box('carpet', [-7.5, 0.005, 1.0], [7.0, 0.04, 12.6]);
  // sofa in the bay, facing into the room: rosewood frame, black horsehair (PHOTO)
  const sofa = (x, z, ry) => {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
    const add = (key, geo, p) => g.addBuffer(key, geo, m.clone().multiply(tr(...p)));
    add('rosewood', new THREE.BoxGeometry(6.2, 0.35, 2.4), [0, 1.0, 0]);
    add('leather', new THREE.BoxGeometry(5.8, 0.4, 2.0), [0, 1.35, 0.1]);
    add('leather', new THREE.BoxGeometry(5.9, 1.6, 0.45), [0, 2.2, -0.95]);
    add('rosewood', new THREE.BoxGeometry(6.3, 0.2, 0.55), [0, 3.05, -0.98]);
    for (const s of [-1, 1]) { add('leather', new THREE.BoxGeometry(0.4, 1.0, 2.1), [s * 2.95, 1.85, 0.05]); add('rosewood', new THREE.BoxGeometry(0.5, 0.15, 2.2), [s * 2.95, 2.4, 0.05]); }
    for (const [a, c] of [[-2.8, 0.9], [2.8, 0.9], [-2.8, -0.9], [2.8, -0.9]]) add('rosewood', new THREE.CylinderGeometry(0.1, 0.07, 0.85, 8), [a, 0.42, c]);
  };
  sofa(-IXl + 1.35, 6.5, Math.PI / 2);
  // the square piano by the east wall (PHOTO)
  {
    const x = IXl - 2.0, z = 8.8;
    g.box('rosewood', [x - 1.2, 2.0, z - 3.0], [x + 1.4, 2.95, z + 3.0]);
    g.box('rosewood', [x - 1.25, 2.95, z - 3.05], [x + 1.45, 3.05, z + 3.05]);
    g.box('ivory', [x - 1.55, 2.55, z - 2.4], [x - 1.2, 2.7, z + 1.8]);
    for (const [a, c] of [[-0.9, -2.6], [1.1, -2.6], [-0.9, 2.6], [1.1, 2.6]]) g.addBuffer('rosewood', new THREE.CylinderGeometry(0.2, 0.12, 2.0, 10), tr(x + a, 1.0, z + c));
  }
  // the round marble-topped centre table, and a large carved table (PHOTO)
  g.addBuffer('marble', new THREE.CylinderGeometry(1.6, 1.6, 0.1, 28), tr(0.6, 2.45, 5.6));
  g.addBuffer('rosewood', new THREE.CylinderGeometry(1.5, 1.45, 0.25, 28), tr(0.6, 2.28, 5.6));
  g.addBuffer('rosewood', new THREE.CylinderGeometry(0.16, 0.22, 2.1, 10), tr(0.6, 1.1, 5.6));
  for (let k = 0; k < 3; k++) { const a = k * 2.09; g.beam('rosewood', V(0.6, 0.3, 5.6), V(0.6 + Math.cos(a) * 1.0, 0.05, 5.6 + Math.sin(a) * 1.0), 0.2, 0.15); }
  g.box('rosewood', [-6.4, 2.35, 9.8], [-2.4, 2.6, 12.2]);
  g.box('rosewood', [-6.2, 1.9, 10.0], [-2.6, 2.35, 12.0]);
  for (const [a, c] of [[-5.9, 10.3], [-2.9, 10.3], [-5.9, 11.7], [-2.9, 11.7]]) g.addBuffer('rosewood', new THREE.CylinderGeometry(0.16, 0.24, 1.9, 8), tr(a, 0.95, c));
  // two armchairs by the fire
  const chair = (x, z, ry) => {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
    const add = (key, geo, p) => g.addBuffer(key, geo, m.clone().multiply(tr(...p)));
    add('leather', new THREE.BoxGeometry(2.2, 0.45, 2.1), [0, 1.35, 0]);
    add('rosewood', new THREE.BoxGeometry(2.3, 0.2, 2.2), [0, 1.05, 0]);
    add('leather', new THREE.BoxGeometry(2.0, 2.4, 0.4), [0, 2.6, -0.9]);
    add('rosewood', new THREE.BoxGeometry(2.2, 0.2, 0.5), [0, 3.85, -0.92]);
    for (const [a, c] of [[-0.95, 0.9], [0.95, 0.9], [-0.95, -0.9], [0.95, -0.9]]) add('rosewood', new THREE.CylinderGeometry(0.09, 0.07, 1.0, 8), [a, 0.5, c]);
  };
  chair(-5.0, 1.5, -0.7);
  chair(5.4, 1.7, 0.7);
  // gilt pier mirror, round-headed, on the west wall south of the bay; the portrait over the mantel (PHOTO)
  {
    const x = -IXl + 0.08, z = 13.15;
    g.box('gilt', [x, 1.0, z - 1.1], [x + 0.15, 7.6, z + 1.1]);
    g.addBuffer('gilt', new THREE.CylinderGeometry(1.1, 1.1, 0.15, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), tr(x + 0.075, 7.6, z));
    g.box('mirror', [x + 0.15, 1.25, z - 0.9], [x + 0.17, 7.6, z + 0.9]);
    const zf = D.part.z1;
    g.box('gilt', [D.fire.x - 1.3, 6.4, zf], [D.fire.x + 1.3, 9.4, zf + 0.18]);
    g.box('canvas', [D.fire.x - 1.05, 6.65, zf + 0.18], [D.fire.x + 1.05, 9.15, zf + 0.2]);
    for (const s of [-1, 1]) {                                    // candlesticks on the shelf
      g.addBuffer('brass', new THREE.CylinderGeometry(0.06, 0.18, 1.0, 10), tr(D.fire.x + s * 2.4, D.fire.mantel[1] + 0.5, zf + 0.35));
      g.addBuffer('ivory', new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), tr(D.fire.x + s * 2.4, D.fire.mantel[1] + 1.25, zf + 0.35));
    }
  }
  // red curtains with valances at the parlor's windows (PHOTO)
  const drape = (P, u0, u1, top) => {
    for (const [a, c] of [[u0 - 0.5, u0 + 0.35], [u1 - 0.35, u1 + 0.5]]) {
      const n = 6;
      for (let k = 0; k < n; k++) {
        const ua = a + (c - a) * k / n, ub = a + (c - a) * (k + 1) / n, d0 = k % 2 ? 0.0 : 0.18, d1 = k % 2 ? 0.18 : 0.0;
        g.quad('curtain', [P(ua, 0.3, -d0), P(ub, 0.3, -d1), P(ub, top, -d1), P(ua, top, -d0)], [[0, 0], [1, 0], [1, 1], [0, 1]], P(0, 0, -1).sub(P(0, 0, 0)));
      }
    }
    g.quad('curtain', [P(u0 - 0.6, top - 1.1, -0.3), P(u1 + 0.6, top - 1.1, -0.3), P(u1 + 0.6, top + 0.2, -0.3), P(u0 - 0.6, top + 0.2, -0.3)], [[0, 0], [1, 0], [1, 1], [0, 1]], P(0, 0, -1).sub(P(0, 0, 0)));
  };
  const south = frameP(V(0, 0, IZl - 0.12), V(1, 0, 0), Y, V(0, 0, 1));
  for (const x of D.sWins) drape(south, x - D.win.half - 0.3, x + D.win.half + 0.3, D.win.v1 + 0.6);
}
