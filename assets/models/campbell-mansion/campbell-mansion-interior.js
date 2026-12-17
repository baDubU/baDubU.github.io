// The Alexander Campbell Mansion's rooms: wall finishes and furniture for three dates, used by campbell-mansion-model.js.
//
//   1866  Alexander Campbell's death (March 4, 1866), from Selina Campbell's Home Life and Reminiscences (1882), written in
//         the house: the old parlor white, its cornice, panels and mantel "a dark oak color" (sky-blue before; the date of the
//         repainting, about 1840, is a GUESS), the tall moon-dial clock in his
//         room, his bed facing the west window, "32 chairs" in the dining room (Bethany College). Only what a source
//         names is shown; arrangements are GUESS.
//   1979  The Historic American Buildings Survey photographs (Jack E. Boucher, August 1979): the old parlor (photo 7)
//         and Strangers' Hall (photo 5); the 1980 plan's bed in Thomas Campbell's room. Rooms not photographed are empty.
//   today The site's photographs and panoramas (2010s), Wikimedia Commons (2011), the National Historic Landmark
//         photographs (Bethany College, 1993).
// Places are read off the photographs and the HABS plans; the furniture is generic shapes of the kinds shown
// (../furniture.js), not copies of the pieces. House coordinates as in the model (X east, Z south, Y up; feet).
// See planning/3d-models/campbell-mansion/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, std, slab, rect, frameP, PLAN } from '../kit.js';
import { addFurnitureTextures, furnitureMaterials, place, chair, sofa, table, bed, misc } from '../furniture.js';

export const PERIODS = ['1866', '1979', 'today'];

// ------------------------------------------------------------------ textures: wall boards, paper, floors
export function addInteriorTextures(T) {
  const { rng, speckle, grain, blotches } = T.helpers;
  addFurnitureTextures(T);
  // beaded boards, about 4 1/2 in. wide, painted (the old parlor, Thomas Campbell's "beaded-paneled room"): the tint
  // is the material's colour. One tile is 2 ft square.
  T.add('beadBoard', [512, 512, (ctx, W, H, seed) => {
    const r = rng(seed), n = 5.3;
    ctx.fillStyle = '#f4f2ec'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < n; i++) {
      const x = Math.round(i * W / n);
      ctx.fillStyle = `rgba(0,0,0,${0.015 + r() * 0.03})`; ctx.fillRect(x, 0, W / n, H);
      ctx.fillStyle = 'rgba(60,50,40,.42)'; ctx.fillRect(x, 0, 3, H);             // the joint
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x + 3, 0, 2, H);
      ctx.fillStyle = 'rgba(60,50,40,.22)'; ctx.fillRect(x + 9, 0, 2, H);          // the bead
    }
    blotches(ctx, W, H, r, 30, 20, 80, 'rgba(120,100,70,A)', 0.01, 0.04);
    speckle(ctx, W, H, r, 5000, ['rgba(0,0,0,.04)', 'rgba(255,255,255,.05)'], 2);
  }, [2, 2], 401]);
  // wide pine planks, unpainted (the upstairs room used by the seminary's students): 9-15 in. boards, knots
  T.add('plankPine', [1024, 1024, (ctx, W, H, seed) => {
    const r = rng(seed);
    let x = 0;
    while (x < W) {
      const w = W * (0.75 + r() * 0.5) / 6;
      ctx.fillStyle = `hsl(${26 + r() * 8},${42 + r() * 14}%,${38 + r() * 10}%)`; ctx.fillRect(x, 0, w, H);
      ctx.save(); ctx.beginPath(); ctx.rect(x, 0, w, H); ctx.clip();
      grain(ctx, w, H, r, 40, 'rgba(90,50,20,A)', 0.1, 0.3, 4);
      ctx.restore();
      for (let k = 0; k < 2; k++) if (r() < 0.6) {
        const kx = x + w * (0.2 + r() * 0.6), ky = r() * H;
        ctx.fillStyle = 'rgba(70,35,15,.55)'; ctx.beginPath(); ctx.ellipse(kx, ky, 6 + r() * 6, 9 + r() * 8, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(30,15,5,.6)'; ctx.fillRect(x, 0, 3, H);
      x += w;
    }
    speckle(ctx, W, H, r, 9000, ['rgba(0,0,0,.05)', 'rgba(255,230,190,.04)'], 2);
  }, [7, 7], 402]);
  // wallpaper: a pale grey-lilac damask with garlands of pink and blue flowers (Alexander Campbell's room, today)
  T.add('damask', [512, 512, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#d9d5dc'; ctx.fillRect(0, 0, W, H);
    const motif = (cx, cy, s) => {                    // a damask medallion in a lighter tone
      ctx.fillStyle = 'rgba(245,243,246,.75)';
      ctx.beginPath(); ctx.ellipse(cx, cy, 70 * s, 110 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9d5dc';
      ctx.beginPath(); ctx.ellipse(cx, cy, 50 * s, 86 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(245,243,246,.7)';
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * 28 * s, cy + Math.sin(a) * 46 * s, 12 * s, 20 * s, a, 0, Math.PI * 2); ctx.fill(); }
    };
    motif(W * 0.25, H * 0.25, 1); motif(W * 0.75, H * 0.75, 1); motif(W * 0.75, H * -0.25, 1); motif(W * 0.25, H * 1.25, 1);
    const garland = (x0, y0) => {                     // a curving garland of small pink and blue flowers
      for (let k = 0; k < 16; k++) {
        const t = k / 15, x = x0 + t * W * 0.45, y = y0 + Math.sin(t * Math.PI) * 60;
        ctx.fillStyle = 'rgba(110,140,100,.55)'; ctx.beginPath(); ctx.ellipse(x, y + 6, 7, 3, 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = k % 3 ? 'rgba(214,150,160,.8)' : 'rgba(130,160,205,.85)';
        ctx.beginPath(); ctx.arc(x, y, 5 + r() * 3, 0, Math.PI * 2); ctx.fill();
      }
    };
    garland(W * 0.52, H * 0.08); garland(W * 0.02, H * 0.58);
    speckle(ctx, W, H, r, 7000, ['rgba(0,0,0,.035)', 'rgba(255,255,255,.05)'], 2);
  }, [1.75, 1.75], 403]);
  // a stencilled border (the old parlor in 1979: a band under the ceiling); one tile is 1.2 ft long, 0.4 ft high
  T.add('stencil', [256, 96, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#e8e2d2'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#5a4a3a'; ctx.fillRect(0, 8, W, 6); ctx.fillRect(0, H - 14, W, 6);
    for (let k = 0; k < 4; k++) {
      const cx = (k + 0.5) * W / 4;
      ctx.fillStyle = '#7a5a48'; ctx.beginPath(); ctx.moveTo(cx - 20, H / 2); ctx.lineTo(cx, 22); ctx.lineTo(cx + 20, H / 2); ctx.lineTo(cx, H - 22); ctx.fill();
      ctx.fillStyle = '#e8e2d2'; ctx.beginPath(); ctx.arc(cx, H / 2, 6, 0, Math.PI * 2); ctx.fill();
    }
    speckle(ctx, W, H, r, 1500, ['rgba(0,0,0,.06)'], 2);
  }, [1.2, 0.4], 404]);
  // wide oak floorboards, dark with age ("The floors are oaken": Selina Campbell). Boards run along u (east-west).
  T.add('wideOak', [1024, 1024, (ctx, W, H, seed) => {
    const r = rng(seed);
    let y = 0;
    while (y < H) {
      const h = H * (0.7 + r() * 0.6) / 12;
      ctx.fillStyle = `hsl(${24 + r() * 6},${34 + r() * 10}%,${24 + r() * 8}%)`; ctx.fillRect(0, y, W, h);
      ctx.save(); ctx.translate(0, y + h); ctx.rotate(-Math.PI / 2);
      grain(ctx, h, W, r, 18, 'rgba(20,10,4,A)', 0.12, 0.35, 2);
      ctx.restore();
      for (let k = 0; k < 2; k++) { const jx = r() * W; ctx.fillStyle = 'rgba(10,5,2,.6)'; ctx.fillRect(jx, y, 3, h); }
      ctx.fillStyle = 'rgba(10,5,2,.7)'; ctx.fillRect(0, y, W, 3);
      blotches(ctx, W, h, r, 6, 20, 70, 'rgba(255,220,170,A)', 0.02, 0.06);
      y += h;
    }
    speckle(ctx, W, H, r, 12000, ['rgba(0,0,0,.08)', 'rgba(255,230,200,.04)'], 2);
  }, [10, 10], 405]);
  // brick paving (the cellar's floor; the kitchen's hearth)
  T.add('brickPave', [512, 512, (ctx, W, H, seed) => {
    const r = rng(seed), bw = W / 4, bh = H / 8;
    ctx.fillStyle = '#6a5a4c'; ctx.fillRect(0, 0, W, H);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) {
      const x = i * bw + (j % 2 ? bw / 2 : 0);
      ctx.fillStyle = `hsl(${10 + r() * 12},${28 + r() * 18}%,${30 + r() * 14}%)`;
      ctx.fillRect(x + 3, j * bh + 3, bw - 6, bh - 6);
    }
    blotches(ctx, W, H, r, 40, 15, 70, 'rgba(40,30,25,A)', 0.04, 0.12);
    speckle(ctx, W, H, r, 8000, ['rgba(0,0,0,.1)', 'rgba(255,240,220,.06)'], 2);
  }, [3, 3], 406]);
}

export function interiorMaterials(T) {
  const P = T.plaster;
  const paint = (c, map = P, rough = 0.9) => std({ map, color: c, roughness: rough });
  return Object.assign(furnitureMaterials(T), {
    inBoardWhite: paint(0xf6f4ee, T.beadBoard, 0.7), inBoardCream: paint(0xece4cf, T.beadBoard, 0.7),
    inPlank: paint(0xffffff, T.plankPine, 0.8), inDamask: paint(0xffffff, T.damask, 0.85),
    inPlasterWhite: paint(0xf2eee4), inPlasterCream: paint(0xe9e0c9), inYellow: paint(0xe2bf62),
    inOchre: paint(0xc8a556), inLime: paint(0xeeeae0, T.rubble, 0.95), inLimeBrick: paint(0xf2eee6, T.brickPainted, 0.95),
    inTeal: std({ color: 0x3aa3ad, roughness: 0.55 }), inOakPaint: std({ color: 0x5f3f25, roughness: 0.5 }),
    inBand: std({ color: 0x3a2a22, roughness: 0.5 }), inStencil: std({ map: T.stencil, roughness: 0.8 }),
    inTrim: std({ color: 0xf1ede2, roughness: 0.55 }), inCream: std({ color: 0xe8e0cc, roughness: 0.55 }),
    inMarble: std({ color: 0x3a3430, roughness: 0.3 }), inIron: std({ color: 0x27231f, roughness: 0.55, metalness: 0.5 }),
    inWideOak: std({ map: T.wideOak, roughness: 0.6 }), inBrick: std({ map: T.brickPave, roughness: 0.95 }),
    inGreenFloor: std({ map: T.wideOak, color: 0x9ab79a, roughness: 0.6 }), inBoardsNat: std({ map: T.plankPine, color: 0xa8a49c, roughness: 0.85 }),
  });
}

// ------------------------------------------------------------------ room finishes, by date
// wall: the wall above the wainscot; wain: [height, key, panels?]; band: [height, key] under the ceiling; ceil: a
// board ceiling (key) under the plaster one. A room missing from a date uses `base`.
const FIN = {
  parlor: {        // Selina Campbell: "wainscoated and painted white; the cornice round the room, also the panel-work, below
                   // the sur-base, with the mantel-piece, were painted a sky-blue"; faded, so "in place of the blue, a dark oak
                   // color" (p. 48), undated: GUESS about 1840, so oak in 1866. 1979: beaded boards, stencilled border,
                   // board ceiling (HABS photo 7). Today: white boards, turquoise wainscot and mantel, a dark band (PHOTO)
    1866: { wall: 'inBoardWhite', wain: [2.8, 'inOakPaint', true], band: [0.45, 'inOakPaint'], ceil: 'inBoardWhite' },
    1979: { wall: 'inBoardCream', wain: [2.8, 'inCream', true], band: [0.4, 'inStencil'], ceil: 'inBoardWhite' },
    today: { wall: 'inBoardWhite', wain: [2.8, 'inTeal', true], band: [0.4, 'inBand'], ceil: 'inBoardWhite' },
  },
  neBed: { base: { wall: 'inBoardWhite', wain: null } },           // "A beaded-paneled room" (NHL photographs, 1993; PHOTO)
  westBed: {                                                       // Alexander Campbell's room, "the Clock Room"
    1866: { wall: 'inPlasterWhite' }, 1979: { wall: 'inPlasterCream' },
    today: { wall: 'inDamask', crown: true },                      // damask paper (NHL 1993; PHOTO)
  },
  hall: { 1866: { wall: 'inPlasterWhite' }, 1979: { wall: 'inPlasterCream' }, today: { wall: 'inYellow', rail: 2.9 } },
  dining: { 1866: { wall: 'inPlasterWhite', rail: 2.9 }, 1979: { wall: 'inPlasterCream', rail: 2.9 }, today: { wall: 'inOchre', rail: 2.9 } },
  ca: { 1866: { wall: 'inPlasterWhite' }, 1979: { wall: 'inPlasterCream' }, today: { wall: 'inBoardsNat' } },   // today a museum room (PHOTO)
  kitchen: { base: { wall: 'inLimeBrick' } }, northBed: { base: { wall: 'inPlasterWhite' } },   // whitewashed brick (the wing is brick)
  office: { base: { wall: 'inPlasterWhite' } }, bath: { base: { wall: 'inPlasterWhite' } },
  upEast: { base: { wall: 'inPlank' } },                           // the students' room: bare pine boards (PHOTO)
  upNurse: { base: { wall: 'inPlasterWhite' } }, upHall: { base: { wall: 'inPlasterWhite' } },
  upNorth: { base: { wall: 'inPlasterWhite' } }, upSW: { base: { wall: 'inPlasterWhite' } },
  upWest: { base: { wall: 'inPlasterWhite' } }, upOffice: { base: { wall: 'inPlasterWhite' } },
};
const finish = (id, p) => (FIN[id] && (FIN[id][p] || FIN[id].base)) || { wall: 'inPlasterWhite' };

// Rectangles covering [u0, u1] x [v0, v1] minus the axis-aligned holes [[ua, ub, va, vb], ...].
export function spans(u0, u1, v0, v1, holes) {
  const cuts = [u0, u1];
  for (const [a, b] of holes) for (const u of [a, b]) if (u > u0 + 1e-4 && u < u1 - 1e-4) cuts.push(u);
  cuts.sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2;
    if (b - a < 1e-3) continue;
    let free = [[v0, v1]];
    for (const [ha, hb, hv0, hv1] of holes) {
      if (m <= ha || m >= hb) continue;
      free = free.flatMap(([c, d]) => [[c, Math.min(d, hv0)], [Math.max(c, hv1), d]]).filter(([c, d]) => d - c > 1e-3);
    }
    for (const [c, d] of free) out.push([a, b, c, d]);
  }
  return out;
}

// Linings: for every wall face that looks into a room, thin panels of that room's finish for each date (in groups
// "<lvl>lin <date>"), with the wainscot, chair rail, band and baseboard; they leave the doors and windows open.
//  walls: the model's walls ({ part, P, t, L, N, holes, v0 }); rooms: [{ id, r: [x0, x1, z0, z1], y, ceil, lvl }]
export function lineRooms(G, walls, rooms) {
  const inRoom = (X, Z, lvlRooms) => lvlRooms.find((rm) => X > rm.r[0] && X < rm.r[1] && Z > rm.r[2] && Z < rm.r[3]);
  for (const w of walls) {
    if (!['walls', 'inner', 'upper', 'inner2'].includes(w.part)) continue;     // not the cellar's plank partitions
    const lvl = w.part === 'upper' || w.part === 'inner2' ? 2 : 1;
    const lvlRooms = rooms.filter((rm) => rm.lvl === lvl);
    const faces = w.part === 'inner' || w.part === 'inner2' ? [0, 1] : [1];
    for (const side of faces) {
      const wf = side ? w.t : 0, n = side ? w.N.clone().negate() : w.N.clone();
      // which room each stretch of this face looks into
      const segs = [];
      for (let u = 0.15; u < w.L; u += 0.3) {
        const p = w.P(u, 0, wf).addScaledVector(n, 0.45);
        const rm = inRoom(p.x, p.z, lvlRooms);
        const last = segs[segs.length - 1];
        if (last && last.rm === rm) last.u1 = u + 0.15; else segs.push({ rm, u0: u - 0.15, u1: u + 0.15 });
      }
      for (const s of segs) {
        if (!s.rm) continue;
        const rm = s.rm, v0 = Math.max(rm.y, w.v0), v1 = rm.ceil;
        if (v1 - v0 < 1) continue;
        const ua = Math.max(0, s.u0), ub = Math.min(w.L, s.u1);
        const holes = w.holes.map((h) => (h.kind === 'win' ? [h.u - h.d.half, h.u + h.d.half, h.d.v0, h.d.v1] : [h.u - h.half, h.u + h.half, h.v0 - 0.1, h.top]))
          .filter(([a, b]) => b > ua && a < ub);
        // a panel standing proud of the face by d0..d1 (feet), into the room
        const panel = (g, key, [a, b, c, d], d0, d1, sidesOn = false) => {
          if (b - a < 0.02 || d - c < 0.02) return;
          if (side) slab(g, { front: key }, w.P, rect(a, b, c, d), { w0: wf + d0, w1: wf + d1, front: false, back: true, sides: sidesOn });
          else slab(g, { front: key }, w.P, rect(a, b, c, d), { w0: -d1, w1: -d0, back: false, sides: sidesOn });
        };
        for (const per of PERIODS) {
          const F = finish(rm.id, per), g = G(`${lvl}lin ${per}`);
          const wainH = F.wain ? F.wain[0] : F.rail || 0;
          for (const r of spans(ua, ub, v0, v1, holes)) panel(g, F.wall, r, 0.008, 0.012);
          if (F.wain) {                                      // the wainscot: boards, raised panels, the chair rail
            for (const r of spans(ua, ub, v0, v0 + wainH, holes)) {
              panel(g, F.wain[1], r, 0.012, 0.05, true);
              if (F.wain[2] && r[1] - r[0] > 1.0 && r[2] < v0 + 0.1 && r[3] > v0 + wainH - 0.1) {
                const n = Math.max(1, Math.round((r[1] - r[0]) / 2.4)), pw = (r[1] - r[0]) / n;
                for (let k = 0; k < n; k++) panel(g, F.wain[1], [r[0] + k * pw + 0.28, r[0] + (k + 1) * pw - 0.28, v0 + 0.75, v0 + wainH - 0.45], 0.05, 0.075, true);
              }
            }
          }
          if (wainH) for (const r of spans(ua, ub, v0 + wainH - 0.18, v0 + wainH, holes)) panel(g, F.wain ? F.wain[1] : 'inTrim', r, 0.012, 0.11, true);
          if (F.band) for (const r of spans(ua, ub, v1 - F.band[0], v1, holes)) panel(g, F.band[1], r, 0.013, 0.03, true);
          if (F.crown || F.band) for (const r of spans(ua, ub, v1 - 0.18, v1, [])) panel(g, F.band && F.band[1] !== 'inStencil' ? F.band[1] : 'inTrim', r, 0.03, 0.16, true);
          for (const r of spans(ua, ub, v0, v0 + 0.55, holes)) panel(g, F.wain ? F.wain[1] : 'inTrim', r, 0.05, 0.1, true);   // baseboard
        }
      }
    }
  }
}

// ------------------------------------------------------------------ built-in fittings (every date)
// The old parlor's glazed cupboard, in the recess north of the chimney (HABS photo 7; PHOTO), and its mantel (per date:
// dark oak color 1866, white with a dark marble surround 1979, turquoise today): pilasters, a frieze with two lozenges.
export function fittings(G, D) {
  const g = G('fittings');
  {
    const x = 89.15, z0 = 17.85, z1 = 20.75, y = D.MF;
    const P = frameP(V(x, y, z0), V(0, 0, 1), Y, V(1, 0, 0));     // u south along the cupboard front, w back into the recess
    slab(g, { front: 'inTrim' }, P, rect(0, z1 - z0, 0, 8.3), { w0: -0.06, w1: 0, holes: [rect(0.35, z1 - z0 - 0.35, 3.3, 7.6)], back: false });
    slab(g, { front: 'inTrim' }, P, rect(0.4, z1 - z0 - 0.4, 0.5, 2.9), { w0: -0.09, w1: -0.06, back: false });
    for (let k = 0; k <= 3; k++) slab(g, { front: 'inTrim' }, P, rect(0.35 + k * (z1 - z0 - 0.7) / 3 - 0.03, 0.35 + k * (z1 - z0 - 0.7) / 3 + 0.03, 3.3, 7.6), { w0: -0.05, w1: 0 });
    for (let k = 0; k <= 4; k++) slab(g, { front: 'inTrim' }, P, rect(0.35, z1 - z0 - 0.35, 3.3 + k * 4.3 / 4 - 0.03, 3.3 + k * 4.3 / 4 + 0.03), { w0: -0.05, w1: 0 });
    g.face('fuGlassD', rect(0.35, z1 - z0 - 0.35, 3.3, 7.6), [], (q) => P(q[0], q[1], -0.02), V(-1, 0, 0));
    for (const yy of [3.3, 4.75, 6.2]) slab(g, { front: 'inTrim' }, P, rect(0.1, z1 - z0 - 0.1, yy, yy + 0.08), { w0: 0, w1: 1.2 });
    slab(g, { front: 'inTrim' }, P, rect(0.05, z1 - z0 - 0.05, 3.2, 7.7), { w0: 1.2, w1: 1.3 });
    for (const [px, py] of [[0.7, 3.4], [1.2, 3.4], [1.8, 4.85], [0.9, 6.3], [1.6, 6.3]]) {
      g.addBuffer('fuChina', new THREE.CylinderGeometry(0.22, 0.14, 0.12, 14).rotateX(0), new THREE.Matrix4().makeTranslation(x + 0.6, y + py + 0.06, z0 + px));
      g.addBuffer('fuChina', new THREE.CylinderGeometry(0.12, 0.08, 0.35, 10), new THREE.Matrix4().makeTranslation(x + 0.6, y + py + 0.3, z0 + px + 0.3));
    }
  }
  // the dining hall's cased opening where the brick ell meets the seminary block (PHOTO: the site's "Dining Area Toward
  // Stranger's Hall"); its place on the line of the block's west wall is GUESS
  {
    const x0 = 40.85, x1 = 41.65, y = D.MF, zn = 8.5, zs = 19.0;
    g.box('inTrim', [x0, y, zn], [x1, y + 8.4, zn + 0.9]);
    g.box('inTrim', [x0, y, zs - 0.9], [x1, y + 8.4, zs]);
    g.box('inTrim', [x0, y + 7.3, zn], [x1, y + 8.4, zs]);
  }
}

function mantel(g, key, surround, x, y, z0, z1, face) {
  // a Federal mantel on the chimney face at x (facing west when face < 0): pilasters, a frieze with two lozenges and a
  // tablet, a moulded shelf. Q(u, v, w): u along the face, v up, w out into the room.
  const zc = (z0 + z1) / 2, half = (z1 - z0) / 2;
  const Q = frameP(V(x, y, zc), V(0, 0, 1), Y, V(face < 0 ? -1 : 1, 0, 0));
  const pr = (k, [a, b, c, d], d0, d1) => slab(g, { front: k }, Q, rect(a, b, c, d), { w0: d0, w1: d1 });
  if (surround) for (const r of [[-1.75, -1.3, 0, 3.5], [1.3, 1.75, 0, 3.5], [-1.3, 1.3, 2.8, 3.5]]) pr(surround, r, 0, 0.04);
  for (const sgn of [-1, 1]) pr(key, [sgn > 0 ? 1.75 : -2.6, sgn > 0 ? 2.6 : -1.75, 0, 4.0], 0, 0.22);
  pr(key, [-2.6, 2.6, 3.5, 4.4], 0, 0.2);
  for (const sgn of [-1, 1]) {
    const u = sgn * 1.15;
    pr(key, [u - 0.45, u + 0.45, 3.62, 4.28], 0.2, 0.24);
    pr(key, [u - 0.09, u + 0.09, 3.76, 4.14], 0.24, 0.27);
  }
  pr(key, [-0.3, 0.3, 3.6, 4.3], 0.2, 0.25);
  pr(key, [-2.85, 2.85, 4.4, 4.55], 0, 0.5);
  pr(key, [-2.7, 2.7, 4.3, 4.4], 0, 0.38);
  void half;
}

// ------------------------------------------------------------------ furniture, by date (groups "<lvl>fur <date>")
export function furnish(G, D) {
  const { MF, UP, KF } = D;
  const F = (lvl, per) => G(`${lvl}fur ${per}`);
  const at = (g, X, y, Z, face) => place(g, X, y, Z, face);
  const all = (fn) => PERIODS.forEach((p) => fn(p));

  // --- the old parlor's mantel and firebox insert, per date
  for (const p of PERIODS) {
    const g = F(1, p);
    mantel(g, { 1866: 'inOakPaint', 1979: 'inTrim', today: 'inTeal' }[p], p === '1979' ? 'inMarble' : 'fuIron', 89.1, MF, 20.8, 28.1, -1);
    // the arched cast-iron fireplace insert (HABS photo 7; PHOTO)
    g.addBuffer('inIron', new THREE.CircleGeometry(1.15, 18, 0, Math.PI).rotateY(-Math.PI / 2), new THREE.Matrix4().makeTranslation(89.05, MF + 2.0, 24.45));
    g.box('inIron', [89.03, MF, 23.3], [89.07, MF + 2.0, 25.6]);
  }

  // --- the old parlor
  {   // today (the site's panorama and photographs; NHL 1993)
    const g = F(1, 'today');
    misc.rug(at(g, 81.5, MF, 28.5, 's'), { sx: 12, sz: 9, key: 'fuRugGreen' });
    misc.rugOval(at(g, 86.0, MF, 31.0, 's'), { rx: 2.0, rz: 1.4, key: 'fuBraid' });
    table.piano(at(g, 85.6, MF, 34.3, 'n'));
    chair.fancy(at(g, 85.0, MF, 31.6, 's'), { key: 'fuWalnut', seat: 'fuDamaskRed' });
    sofa.empire(at(g, 79.0, MF, 35.7, 'n'));
    for (const x of [77.8, 80.2]) table.blanket(at(g, x, MF, 33.4, 'n'), { L: 1.5, D: 1.1, H: 1.0, key: 'fuMahog' });
    table.work(at(g, 79.5, MF, 29.0, 's'), { L: 3.0, Wd: 2.2, key: 'fuCherry' });
    for (const [x, z, f] of [[77.6, 29.0, 'e'], [81.4, 29.0, 'w'], [79.5, 27.3, 's']]) chair.fancy(at(g, x, MF, z, f));
    table.bookcase(at(g, 72.1, MF, 33.4, 'e'), { L: 3.2, D: 1.2 });
    table.desk(at(g, 74.4, MF, 18.8, 's'), { bookcase: true });
    chair.ladder(at(g, 74.4, MF, 20.6, 'n'));
    chair.balloon(at(g, 88.0, MF, 19.2, 's')); chair.windsor(at(g, 72.4, MF, 25.0, 'e'), { rocker: true, key: 'fuPaintBlack' });
    table.stand(at(g, 87.2, MF, 29.3, 's'));
    misc.lamp(at(g, 87.2, MF, 29.3, 's'), { y: 2.32 });
    for (const [x, y, z, f, o] of [[74.2, MF + 5.2, 17.85, 's', 0], [77.0, MF + 5.2, 17.85, 's', 1], [78.2, MF + 5.0, 36.95, 'n', 0], [84.6, MF + 5.0, 36.95, 'n', 0], [93.05, MF + 5.2, 31.0, 'w', 0]]) misc.picture(at(g, x, y, z, f), { w: 1.7, h: 2.1, y: 0, oval: !!o });
  }
  {   // 1979 (HABS photo 7: looking east): wall-to-wall carpet, the square piano by the east window, a candlestand,
      // footstool and grate on the hearth, a two-tier stand under two portraits, a landscape over the piano
    const g = F(1, '1979');
    g.box('fuRugBeige', [72.0, MF + 0.005, 18.4], [88.6, MF + 0.03, 36.4]);
    table.piano(at(g, 91.2, MF, 32.4, 'w'));
    chair.ladder(at(g, 88.6, MF, 32.0, 'e'));
    table.stand(at(g, 85.8, MF, 25.3, 's'));
    table.blanket(at(g, 88.2, MF, 22.3, 'w'), { L: 1.5, D: 1.2, H: 1.0, key: 'fuDamaskRed' });
    table.work(at(g, 83.6, MF, 18.6, 's'), { L: 2.2, Wd: 1.1, H: 2.7, key: 'fuWalnut' });
    for (const x of [81.6, 84.6]) misc.picture(at(g, x, MF, 17.85, 's'), { w: 1.6, h: 2.1, y: 5.0, key: 'fuFrame', oval: true });
    misc.picture(at(g, 93.05, MF, 30.3, 'w'), { w: 2.0, h: 1.6, y: 5.4, key: 'fuGilt', canvas: 'fuCanvas2' });
    for (const [x, z] of [[78.0, 28.5], [80.5, 24.0]]) chair.fancy(at(g, x, MF, z, 'e'));
  }
  {   // 1866 (Selina Campbell; the secretary "one of the oldest pieces" in the house): household worship "in the
      // spacious parlor" twice a day. The arrangement is GUESS.
    const g = F(1, '1866');
    table.desk(at(g, 74.4, MF, 18.8, 's'), { bookcase: true });
    table.work(at(g, 81.0, MF, 27.5, 's'), { L: 3.4, Wd: 2.4, key: 'fuCherry' });
    g.box('fuPaintBlack', [80.4, MF + 2.45, 27.0], [81.6, MF + 2.75, 27.9]);                       // the family Bible
    for (const [x, z, f] of [[76.0, 21.0, 's'], [78.5, 21.0, 's'], [83.5, 20.5, 's'], [86.4, 21.8, 'w'], [86.4, 30.0, 'w'], [76.0, 35.3, 'n'], [79.5, 35.3, 'n'], [83.0, 35.3, 'n'], [86.0, 35.3, 'n'], [72.6, 25.0, 'e'], [72.6, 31.5, 'e']]) chair.windsor(at(g, x, MF, z, f), { key: 'fuPaintGreen' });
    chair.windsor(at(g, 84.0, MF, 27.5, 'w'), { arms: true, key: 'fuPaintBlack' });
    table.stand(at(g, 87.0, MF, 25.5, 's'));
    misc.candle(at(g, 87.0, MF, 25.5, 's'), { y: 2.32 });
  }

  // --- Thomas Campbell's room (NE): his spool bed by the east window (HABS plan 1980; photographs 1993 and today)
  all((p) => {
    const g = F(1, p);
    bed.spool(at(g, 89.8, MF, 12.7, 'w'), { cover: p === '1979' ? 'fuLinen' : 'fuCoverlet', ruffle: p === 'today' ? null : 'fuLinen' });
    if (p === '1866') return;
    table.washstand(at(g, 91.8, MF, 9.0, 's'));
    misc.rugOval(at(g, 85.5, MF, 13.0, 's'), { rx: 2.2, rz: 1.5, key: 'fuBraid2' });
    if (p === '1979') { table.dresser(at(g, 79.1, MF, 11.5, 'e')); return; }
    table.wardrobe(at(g, 78.7, MF, 11.0, 'e'));
    table.blanket(at(g, 88.5, MF, 8.75, 's'), { L: 3.2, D: 1.4, H: 1.8 });
    misc.picture(at(g, 82.75, MF, 9.62, 's'), { w: 2.4, h: 1.9, y: 5.6, key: 'fuGilt', canvas: 'fuCanvas2' });   // the painting of the study
    misc.picture(at(g, 93.05, MF, 15.6, 'w'), { w: 1.1, h: 1.4, y: 5.4, oval: true, key: 'fuFrame' });
    chair.ladder(at(g, 86.0, MF, 16.2, 'n'));
  });

  // --- Alexander Campbell's room, "the Clock Room" (SW). His bed's head on the east wall, so that "the window directly
  // in front of his bed" is the west window (Selina Campbell); the same place today (PHOTO)
  {
    const g = F(1, 'today');
    bed.tall(at(g, 59.6, MF, 33.1, 'w'));
    misc.rugOval(at(g, 52.5, MF, 31.0, 's'), { rx: 2.4, rz: 1.6, key: 'fuBraid2' });
    misc.rugOval(at(g, 46.6, MF, 24.8, 's'), { rx: 2.1, rz: 1.5, key: 'fuBraid' });
    table.chest(at(g, 55.5, MF, 36.0, 'n'));
    misc.bust(at(g, 55.5, MF, 36.0, 'n'), { y: 3.6 });
    table.washstand(at(g, 49.0, MF, 36.2, 'n'));
    table.dresser(at(g, 43.4, MF, 35.8, 'n'));
    chair.balloon(at(g, 44.6, MF, 34.0, 'e'), { up: 'fuUpGreen' });
    table.clock(at(g, 42.0, MF, 29.9, 'e'));
    chair.tufted(at(g, 46.0, MF, 22.8, 'w'));
    table.cradle(at(g, 52.0, MF, 27.0, 'e'));
    chair.windsor(at(g, 53.4, MF, 24.6, 's'), { rocker: true, key: 'fuWalnut' });
    table.desk(at(g, 54.5, MF, 21.1, 's'), { lace: true });
    misc.picture(at(g, 43.95, MF, 24.8, 'e'), { w: 1.7, h: 2.1, y: 6.0, key: 'fuGilt' });
  }
  {   // 1866: the bed facing the west window, the tall clock "just over that corner" (the cornerstone's: the south-west
      // corner here, GUESS), a photograph on the mantel, the writing chair "in the house"
    const g = F(1, '1866');
    bed.tall(at(g, 59.6, MF, 33.1, 'w'), { lace: false, cover: 'fuCoverlet', ruffle: 'fuLinen' });
    table.clock(at(g, 42.6, MF, 36.1, Math.PI * 0.75));
    misc.picture(at(g, 44.35, MF, 24.8, 'e'), { w: 1.4, h: 1.1, y: 4.9, key: 'fuFrame', canvas: 'fuCanvas2' });
    chair.windsor(at(g, 47.0, MF, 31.5, 'e'), { tablet: true, key: 'fuPaintBlack' });
    table.washstand(at(g, 49.0, MF, 36.2, 'n'));
    chair.windsor(at(g, 56.0, MF, 29.0, 's'), { rocker: true, key: 'fuWalnut' });
  }

  // --- the hall: a hall tree, a small table and chair, a runner (NHL photograph of the hall, 1993; today)
  {
    const g = F(1, 'today');
    misc.rug(at(g, 65.4, MF, 29.5, 's'), { sx: 2.6, sz: 12, key: 'fuOriental' });
    misc.hallTree(at(g, 64.4, MF, 35.4, 'e'));
    table.work(at(g, 64.5, MF, 24.2, 'e'), { L: 2.2, Wd: 1.4, H: 2.5, key: 'fuWalnut' });
    g.box('fuCloth', [63.75, MF + 2.5, 23.0], [65.25, MF + 2.53, 25.4]);
    chair.balloon(at(g, 64.4, MF, 21.9, 'e'));
  }

  // --- the dining hall
  {   // today: a long table under a white cloth with black Windsor chairs, a sideboard each end (PHOTO)
    const g = F(1, 'today');
    table.dining(at(g, 51.0, MF, 14.0, 's'), { L: 15.0, Wd: 4.0 });
    for (let x = 45.0; x <= 57.1; x += 2.4) { chair.windsor(at(g, x, MF, 11.4, 's')); chair.windsor(at(g, x, MF, 16.6, 'n')); }
    chair.windsor(at(g, 42.4, MF, 14.0, 'e')); chair.windsor(at(g, 59.6, MF, 14.0, 'w'));
    table.sideboard(at(g, 56.5, MF, 18.6, 'n'));
    table.sideboard(at(g, 26.3, MF, 13.0, 'e'), { L: 5.5 });
    misc.picture(at(g, 25.35, MF, 13.0, 'e'), { w: 3.0, h: 2.0, y: 5.6, key: 'fuGilt', canvas: 'fuMirror' });
    for (const x of [48.0, 54.0]) misc.picture(at(g, x, MF, 19.55, 'n'), { w: 1.8, h: 1.4, y: 5.4, key: 'fuFrame', canvas: 'fuCanvas2' });
  }
  {   // 1866: "32 chairs often stood ready in the dining room" (Bethany College); one long table, GUESS
    const g = F(1, '1866');
    table.dining(at(g, 44.0, MF, 14.0, 's'), { L: 30.0, Wd: 4.0, cloth: true });
    for (let k = 0; k < 15; k++) { const x = 30.6 + k * 1.92; chair.windsor(at(g, x, MF, 11.4, 's'), { key: 'fuPaintGreen' }); chair.windsor(at(g, x, MF, 16.6, 'n'), { key: 'fuPaintGreen' }); }
    chair.windsor(at(g, 27.6, MF, 14.0, 'e'), { key: 'fuPaintGreen' }); chair.windsor(at(g, 60.4, MF, 14.0, 'w'), { key: 'fuPaintGreen' });
    table.sideboard(at(g, 56.5, MF, 18.6, 'n'));
  }

  // --- Strangers' Hall's parlor in 1979 (HABS photo 5, looking north-east; today's furniture is the wing's own):
  // the portrait of the elderly Campbell over the mantel between candelabra, a serpentine centre table with lace, a
  // tufted armchair and sofa, a Gothic chair by the bedroom door, a corner stand, oriental rugs. 1866: "A large Turkish
  // chair ... in which dear Mr. C. last sat in the summer parlor" (Selina Campbell, p. 454); its place GUESS
  {
    const sx = 12.27, sz = 15.28, g = F(1, '1979');
    misc.rug(at(g, sx - 1.5, 0, sz + 5.5, 's'), { sx: 11, sz: 7 });
    misc.rug(at(g, sx + 8.6, 0, sz + 8.2, 'e'), { sx: 6, sz: 3.4 });
    table.work(at(g, sx + 1.5, 0, sz + 6.0, 's'), { L: 3.6, Wd: 2.8, H: 2.5, key: 'fuRose' });
    g.box('fuLace', [sx - 0.1, 2.5, sz + 4.9], [sx + 3.1, 2.53, sz + 7.1]);
    for (const dx of [0.9, 2.1]) misc.candle(at(g, sx + dx, 0, sz + 6.0, 's'), { y: 2.53 });
    chair.tufted(at(g, sx - 9.6, 0, sz + 0.8, Math.PI * 0.25), { key: 'fuRose', up: 'fuHair' });
    chair.gothic(at(g, sx + 4.7, 0, sz + 0.3, 's'));
    sofa.rococo(at(g, sx + 10.4, 0, sz + 6.5, 'w'));
    table.stand(at(g, sx + 10.6, 0, sz + 1.6, 's'));
    misc.picture(at(g, sx + 0.15, 0, sz - 1.93, 's'), { w: 3.2, h: 4.0, y: 8.0, key: 'fuGilt' });
    for (const s of [-1, 1]) misc.candle(at(g, sx + 0.15 + s * 2.4, 0, sz - 1.6, 's'), { y: 5.5 });
    chair.tufted(at(F(1, '1866'), sx - 3.5, 0, sz + 3.0, Math.PI * 0.15), { key: 'fuWalnut', up: 'fuDamaskRed' });
  }

  // --- Strangers' Hall's bedroom (behind the parlor): a tall four-post bed, a washstand with pitcher and bowl, oval
  // portraits (NHL photograph, 1993: "one of two bedrooms in the 1840s guest wing"); places GUESS
  {
    const sx = 12.27, sz = 15.28, g = F(1, 'today');
    bed.fourpost(at(g, sx - 5.5, 0, sz - 14.68 + 3.35, 's'));
    table.washstand(at(g, sx - 10.6, 0, sz - 9.5, 'e'));
    for (const dx of [-8.2, -2.8]) misc.picture(at(g, sx + dx, 0, sz - 14.66, 's'), { w: 1.6, h: 2.0, y: 5.8, key: 'fuGilt', oval: true });
    misc.rugOval(at(g, sx - 5.5, 0, sz - 6.4, 's'), { rx: 2.2, rz: 1.4, key: 'fuBraid2' });
    chair.ladder(at(g, sx - 1.5, 0, sz - 12.6, 's'));
  }

  // --- the museum room behind the dining hall (once the caretaker's apartment; PHOTO "Toward Kitchen Area")
  {
    const g = F(1, 'today');
    table.desk(at(g, 51.5, KF, -8.5, 's'), { L: 3.6, key: 'fuPine' });
    table.bookcase(at(g, 62.8, KF, -8.6, 's'), { L: 3.6, D: 1.5, H: 6.6, key: 'fuWalnut' });
    misc.vitrine(at(g, 64.0, KF, -1.0, 'w'), { L: 5.0, D: 2.2 });
    misc.picture(at(g, 62.8, KF, -9.4, 's'), { w: 1.6, h: 2.0, y: 5.4, key: 'fuFrame', canvas: 'fuLinen' });
    chair.windsor(at(g, 51.5, KF, -6.6, 'n'));
  }

  // --- the kitchen: the great hearth with a crane and iron pots, a work table and chairs (PHOTO; 1866 the same, GUESS)
  for (const p of ['1866', 'today']) {
    const g = F(1, p);
    const zh = -24.6;                                                                    // inside the opening
    g.box('fuIron', [52.0, KF + 3.2, zh + 0.2], [54.6, KF + 3.3, zh + 0.3]);                              // the crane
    g.box('fuIron', [51.9, KF + 0.4, zh + 0.15], [52.0, KF + 3.3, zh + 0.35]);
    for (const [x, r] of [[53.2, 0.45], [55.6, 0.35]]) misc.pot(at(g, x, KF, zh + 0.9, 's'), { r });
    table.work(at(g, 54.2, KF, -16.4, 's'), { L: 5.0, Wd: 2.6, key: 'fuPine' });
    for (const [x, z, f] of [[52.4, -14.6, 'n'], [56.0, -14.6, 'n'], [57.6, -16.4, 'w']]) chair.ladder(at(g, x, KF, z, f));
    if (p === 'today') table.wheel(at(g, 48.6, KF, -13.6, 'e'));
  }

  // --- the cellar under the east part (PHOTO: the site's basement photographs): a work table and black Windsor chairs
  // in the old kitchen before the hearth (mansion25-26.jpg); in the bedroom south of it a spinning wheel, a white
  // commode chair, a chest of drawers and a looking glass (mansion27.jpg). Their places GUESS (moved 2026-12-02, when the
  // kitchen and bedroom were put in the photographs' order)
  if (D.BF !== undefined) {
    const g = F(1, 'today'), BF = D.BF;
    table.work(at(g, 83.0, BF, 24.4, 's'), { L: 3.6, Wd: 2.2, key: 'fuPine' });
    for (const [x, z, f] of [[80.9, 24.4, 'e'], [83.0, 22.2, 's'], [83.0, 26.6, 'n']]) chair.windsor(at(g, x, BF, z, f));
    chair.windsor(at(g, 72.4, BF, 21.0, 'e'));
    table.wheel(at(g, 75.0, BF, 33.0, 'e'));
    chair.windsor(at(g, 78.5, BF, 36.2, 'n'), { arms: true, key: 'fuPaintWhite' });
    table.chest(at(g, 83.5, BF, 36.05, 'n'), { L: 3.4, H: 3.6, key: 'fuWalnut' });
    misc.picture(at(g, 80.9, BF, 36.85, 'n'), { w: 1.6, h: 2.0, y: 3.6, key: 'fuFrame', canvas: 'fuMirror' });
  }

  // --- upstairs: the room used by the seminary's students (PHOTO: "Upstairs bedroom used by students of Buffalo
  // Seminary, 1820"): a rope bed by the north wall, washstand, chests, the writing chair, pigeonholes, a red carpet
  {
    const g = F(2, 'today');
    misc.rug(at(g, 83.6, UP, 27.6, 's'), { sx: 11, sz: 7.5 });
    bed.rope(at(g, 84.6, UP, 21.0, 's'));
    table.washstand(at(g, 81.4, UP, 18.3, 's'));
    table.blanket(at(g, 92.2, UP, 33.4, 'w'), { L: 3.4, D: 1.6, H: 1.9 });
    table.blanket(at(g, 87.0, UP, 35.8, 'n'), { L: 3.2, D: 1.6, H: 1.7, key: 'fuPaintBlack' });
    chair.windsor(at(g, 76.5, UP, 26.8, 'e'), { tablet: true, arms: false, key: 'fuPaintGreen' });
    misc.cubbies(at(g, 72.5, UP, 19.6, 'e'), { L: 3.0 });
    chair.windsor(at(g, 90.8, UP, 29.0, 'w'), { rocker: true, key: 'fuPaintBlack' });
    table.chest(at(g, 74.4, UP, 36.0, 'n'), { L: 3.4, H: 3.4, key: 'fuWalnut' });
    misc.rugOval(at(g, 81.0, UP, 21.4, 's'), { rx: 1.5, rz: 1.0, key: 'fuBraid' });
  }
  // --- upstairs: the small room at the top of the stairs, perhaps the children's nurse's (NHL photograph, 1993)
  {
    const g = F(2, 'today');
    bed.gothic(at(g, 68.5, UP, 33.6, 'n'));
    table.work(at(g, 64.5, UP, 29.0, 'e'), { L: 2.2, Wd: 1.4, H: 2.4, key: 'fuWalnut' });
    misc.lamp(at(g, 64.5, UP, 29.0, 'e'), { y: 2.4 });
    chair.ladder(at(g, 64.3, UP, 26.6, 'e'));
    misc.rugOval(at(g, 66.5, UP, 28.6, 's'), { rx: 1.8, rz: 1.2, key: 'fuBraid2' });
  }
  void KF; void V;
}
