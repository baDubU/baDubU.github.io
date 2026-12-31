// Period furniture for the building models' furnished rooms, built from simple solids (boxes, turned and lathed parts),
// in FEET. Each piece is drawn in its own frame: x across its front, y up from the floor, z out of its front (the side a
// visitor faces). place(g, x, y, z, face) puts the frame at (x, y, z) with the front facing `face`: 's', 'n', 'e', 'w' or
// an angle in radians (0 = south, +z). The pieces are generic shapes of the types seen in the photographs (a spool bed,
// a square piano, a Windsor chair...), not portraits of particular objects. Materials: furnitureMaterials(T) (keys "fu*").
import * as THREE from 'three';
import { V, Y, std } from './kit.js';

// ------------------------------------------------------------------ textures (canvas-drawn, as in textures.js)
export function addFurnitureTextures(T) {
  const { rng, speckle, grain } = T.helpers;
  // braided rag rug: concentric rings of mixed colours, drawn on a disk (CircleGeometry maps it 0..1)
  const braid = (pal) => (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = pal[0]; ctx.fillRect(0, 0, W, H);
    const n = 26;
    for (let i = n; i > 0; i--) {
      const rr = (W / 2) * i / n;
      for (let k = 0; k < 90; k++) {                    // each ring is a chain of short slanted strands
        const a0 = k / 90 * Math.PI * 2, a1 = (k + 1) / 90 * Math.PI * 2;
        ctx.strokeStyle = pal[(i * 3 + (k % 3)) % pal.length];
        ctx.lineWidth = W / n / 2.2;
        ctx.beginPath(); ctx.arc(W / 2, H / 2, rr - W / n / 4, a0, a1); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(W / 2, H / 2, rr, 0, Math.PI * 2); ctx.stroke();
    }
    speckle(ctx, W, H, r, 6000, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.06)'], 2);
  };
  T.add('fuBraid', [512, 512, braid(['#6f4a3a', '#2f4a58', '#9a7a52', '#5b6b47', '#b4553e', '#d9c9a4', '#3d3b52']), [1, 1], 301]);
  T.add('fuBraid2', [512, 512, braid(['#c9b48a', '#7b8f6a', '#b98f8a', '#e2d6b8', '#59707a', '#a64b3c']), [1, 1], 302]);
  // oriental carpet: a red field with a lozenge medallion, small motifs and borders (0..1 across the rug)
  T.add('fuOriental', [1024, 640, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#8e2a22'; ctx.fillRect(0, 0, W, H);
    const band = (m, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.strokeRect(m, m, W - 2 * m, H - 2 * m); };
    band(20, '#1f2f4a', 30); band(52, '#d9b77a', 10); band(78, '#20385a', 26); band(100, '#d8c08a', 6);
    for (let x = 30; x < W - 30; x += 34) { ctx.fillStyle = '#c99b4e'; ctx.fillRect(x, 14, 12, 12); ctx.fillRect(x, H - 26, 12, 12); }
    const lozenge = (cx, cy, rx, ry, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx - rx, cy); ctx.lineTo(cx, cy - ry); ctx.lineTo(cx + rx, cy); ctx.lineTo(cx, cy + ry); ctx.closePath(); ctx.fill(); };
    lozenge(W / 2, H / 2, W * 0.26, H * 0.3, '#1d3557'); lozenge(W / 2, H / 2, W * 0.2, H * 0.23, '#d9b77a');
    lozenge(W / 2, H / 2, W * 0.13, H * 0.15, '#9b2d24'); lozenge(W / 2, H / 2, W * 0.05, H * 0.06, '#e8d9b0');
    for (let i = 0; i < 70; i++) {
      const x = 130 + r() * (W - 260), y = 130 + r() * (H - 260);
      if (Math.abs(x - W / 2) / (W * 0.27) + Math.abs(y - H / 2) / (H * 0.31) < 1) continue;
      lozenge(x, y, 12 + r() * 10, 10 + r() * 8, ['#e0c58f', '#26446a', '#4f6b3a', '#d6d0b8'][i % 4]);
    }
    speckle(ctx, W, H, r, 30000, ['rgba(0,0,0,.08)', 'rgba(255,240,220,.06)'], 2);
  }, [1, 1], 303]);
  // woven coverlet: blue and white overshot squares
  T.add('fuCoverlet', [512, 512, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#f0ece0'; ctx.fillRect(0, 0, W, H);
    const s = W / 8;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      ctx.fillStyle = '#1f2f6a';
      ctx.fillRect(i * s, j * s, s, s * 0.18); ctx.fillRect(i * s, j * s, s * 0.18, s);
      ctx.beginPath(); ctx.arc(i * s + s * 0.59, j * s + s * 0.59, s * 0.27, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f0ece0'; ctx.beginPath(); ctx.arc(i * s + s * 0.59, j * s + s * 0.59, s * 0.13, 0, Math.PI * 2); ctx.fill();
    }
    speckle(ctx, W, H, r, 12000, ['rgba(0,0,0,.07)', 'rgba(255,255,255,.07)'], 2);
  }, [2.5, 2.5], 304]);
  // upholstery: red ground with a darker floral damask
  T.add('fuDamaskRed', [256, 256, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#7a2a26'; ctx.fillRect(0, 0, W, H);
    for (let k = 0; k < 2; k++) {
      const cx = (k ? 0.75 : 0.25) * W, cy = (k ? 0.75 : 0.25) * H;
      ctx.fillStyle = 'rgba(200,150,90,.45)';
      for (let p = 0; p < 6; p++) { const a = p / 6 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22, 16, 8, a, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(60,80,50,.6)'; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
    }
    speckle(ctx, W, H, r, 4000, ['rgba(0,0,0,.1)', 'rgba(255,220,180,.06)'], 2);
  }, [1.2, 1.2], 305]);
  // book spines on a shelf, 1 ft wide by one shelf (0.95 ft) high
  T.add('fuBooks', [256, 256, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#1b1410'; ctx.fillRect(0, 0, W, H);
    let x = 0;
    while (x < W) {
      const w = 8 + r() * 14, h = H * (0.62 + r() * 0.33);
      ctx.fillStyle = ['#5a2a1c', '#2e3a26', '#6b4a2a', '#3a2a22', '#7a5a3a', '#2a2a3a', '#8a6a42'][Math.floor(r() * 7)];
      ctx.fillRect(x, H - h, w - 1, h);
      ctx.fillStyle = 'rgba(210,180,110,.6)';
      ctx.fillRect(x + 2, H - h + 10, w - 5, 3); ctx.fillRect(x + 2, H - 18, w - 5, 2);
      x += w;
    }
  }, [1, 0.95], 306]);
  // wood: a generic close grain for case pieces (mahogany, cherry, walnut, pine: tinted by the material's colour)
  T.add('fuGrain', [256, 256, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#c8b49a'; ctx.fillRect(0, 0, W, H);
    grain(ctx, W, H, r, 140, 'rgba(70,40,20,A)', 0.08, 0.28, 3);
    speckle(ctx, W, H, r, 3000, ['rgba(0,0,0,.06)'], 2);
  }, [1.5, 1.5], 307]);
}

export function furnitureMaterials(T) {
  const g = T.fuGrain;
  const wood = (c, rough = 0.45) => std({ map: g, color: c, roughness: rough });
  return {
    fuMahog: wood(0x6a3422), fuCherry: wood(0x8a4a2c), fuWalnut: wood(0x5a3a26), fuRose: wood(0x4a2216, 0.4),
    fuPine: wood(0xd2a874, 0.6), fuOak: wood(0xa77a4c, 0.55), fuPaintBlack: std({ color: 0x1c1a18, roughness: 0.5 }),
    fuPaintGreen: std({ color: 0x5f6e4a, roughness: 0.6 }), fuPaintWhite: std({ color: 0xece8de, roughness: 0.55 }),
    fuRush: std({ color: 0xb59a62, roughness: 0.9 }), fuLinen: std({ color: 0xf2efe6, roughness: 0.95 }),
    fuRuffle: std({ color: 0x8a9ab8, roughness: 0.95 }), fuLace: std({ color: 0xe8dcc0, roughness: 0.95 }),
    fuCoverlet: std({ map: T.fuCoverlet, roughness: 0.95 }), fuDamaskRed: std({ map: T.fuDamaskRed, roughness: 0.9 }),
    fuUpGold: std({ color: 0xb08a3a, roughness: 0.85 }), fuUpGreen: std({ color: 0x3e5a3a, roughness: 0.9 }),
    fuHair: std({ color: 0x1a1612, roughness: 0.45 }), fuBrass: std({ color: 0xa8843e, roughness: 0.3, metalness: 0.85 }),
    fuIron: std({ color: 0x24221f, roughness: 0.6, metalness: 0.5 }), fuChina: std({ color: 0xf3f1ea, roughness: 0.2 }),
    fuGilt: std({ color: 0xb48c46, roughness: 0.35, metalness: 0.75 }), fuFrame: std({ color: 0x2a1c14, roughness: 0.5 }),
    fuCanvas: std({ color: 0x4a3a2c, roughness: 0.75 }), fuCanvas2: std({ color: 0x6e6a52, roughness: 0.75 }),
    fuMarble: std({ color: 0xece8de, roughness: 0.25 }), fuIvory: std({ color: 0xeee6d2, roughness: 0.4 }),
    fuMirror: std({ color: 0xc9d2d4, roughness: 0.05, metalness: 0.9 }), fuPlaster: std({ color: 0xf1eee6, roughness: 0.8 }),
    fuBooks: std({ map: T.fuBooks, roughness: 0.8 }), fuDial: std({ color: 0xf0eadb, roughness: 0.5 }),
    fuWicker: std({ color: 0x8a6a40, roughness: 0.9 }), fuCloth: std({ color: 0xf6f4ee, roughness: 0.95 }),
    fuBraid: std({ map: T.fuBraid, roughness: 1 }), fuBraid2: std({ map: T.fuBraid2, roughness: 1 }),
    fuOriental: std({ map: T.fuOriental, roughness: 1 }), fuRugGreen: std({ color: 0x7a8a62, roughness: 1 }), fuRugBeige: std({ color: 0xb8ae98, roughness: 1 }),
    fuGlassD: std({ color: 0xbfd4da, transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false }),
    fuFlame: std({ color: 0xffe7b0, emissive: 0xffc870, emissiveIntensity: 0.6 }), fuStone: std({ color: 0x9a948a, roughness: 0.9 }),
  };
}

// ------------------------------------------------------------------ placing pieces
const FACE = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 };
// A piece's frame: local (x, y, z) -> world. All the drawing helpers take local coordinates.
export function place(g, x, y, z, face = 's') {
  const a = typeof face === 'number' ? face : FACE[face];
  const ax = V(Math.cos(a), 0, -Math.sin(a)), az = V(Math.sin(a), 0, Math.cos(a)), O = V(x, y, z);
  const w = (p) => O.clone().addScaledVector(ax, p[0]).addScaledVector(Y, p[1]).addScaledVector(az, p[2]);
  const rot = new THREE.Matrix4().makeBasis(ax, Y, az);
  const m = (lx, ly, lz) => new THREE.Matrix4().makeTranslation(...w([lx, ly, lz]).toArray()).multiply(rot);
  const f = {
    g, w, ax, az,
    box(key, [x0, y0, z0], [x1, y1, z1]) {
      g.obox(key, w([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]), ax, Y, az, [Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2]);
      return f;
    },
    // vertical turned/tapered part from y0 to y1
    cyl(key, r0, r1, y0, y1, lx, lz, seg = 10) { g.addBuffer(key, new THREE.CylinderGeometry(r1, r0, y1 - y0, seg), m(lx, (y0 + y1) / 2, lz)); return f; },
    // a turned post: profile [[r, y], ...] from the bottom up, at (lx, lz)
    lathe(key, prof, lx, y0, lz, seg = 10) {
      g.addBuffer(key, new THREE.LatheGeometry(prof.map(([r, yy]) => new THREE.Vector2(Math.max(r, 0.001), yy)), seg), m(lx, y0, lz)); return f;
    },
    // a part between two local points (rails, stretchers, splayed legs), w across x h
    beam(key, p0, p1, wd, ht) { g.beam(key, w(p0), w(p1), wd, ht); return f; },
    ball(key, r, lx, ly, lz, sx = 1, sy = 1, sz = 1) {
      g.addBuffer(key, new THREE.SphereGeometry(r, 12, 8).scale(sx, sy, sz), m(lx, ly, lz)); return f;
    },
    // any geometry in the piece's frame (already positioned in local coordinates)
    geo(key, geometry) { g.addBuffer(key, geometry, m(0, 0, 0)); return f; },
    // a flat disk (rug) on the floor: an ellipse rx by rz
    disk(key, rx, rz, ly = 0.012, lx = 0, lz = 0) {
      const d = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(rx, 1, rz);
      g.addBuffer(key, d, m(lx, ly, lz)); return f;
    },
    // a flat rectangle on the floor (rug), with uv 0..1 across it
    mat(key, sx, sz, ly = 0.012, lx = 0, lz = 0) {
      g.addBuffer(key, new THREE.PlaneGeometry(sx, sz).rotateX(-Math.PI / 2), m(lx, ly, lz)); return f;
    },
  };
  return f;
}

// turned profiles (radius, height) for posts and legs
const turned = (h, r, beads = 3) => {
  const p = [[r * 0.7, 0], [r, h * 0.04]];
  for (let i = 1; i <= beads; i++) {
    const y = h * (0.1 + 0.85 * i / (beads + 1));
    p.push([r * 0.75, y - h * 0.05], [r * 1.25, y], [r * 0.75, y + h * 0.05]);
  }
  p.push([r * 0.8, h * 0.97], [r * 0.5, h]);
  return p;
};
const spool = (h, r, n) => {                       // spool turning: a run of equal balls
  const p = [[r * 0.8, 0]];
  for (let i = 0; i < n; i++) { const y0 = h * i / n; p.push([r * 0.65, y0 + h / n * 0.08], [r * 1.15, y0 + h / n * 0.5], [r * 0.65, y0 + h / n * 0.92]); }
  p.push([r * 0.5, h]);
  return p;
};

// ------------------------------------------------------------------ seating
export const chair = {
  // Windsor side chair: saddle seat, splayed legs, spindle back under a crest rail
  windsor(f, { key = 'fuPaintBlack', arms = false, tablet = false, rocker = false } = {}) {
    const sy = 1.45;
    f.box(key, [-0.72, sy - 0.12, -0.62], [0.72, sy, 0.66]);
    for (const [x, z] of [[-0.55, 0.45], [0.55, 0.45], [-0.55, -0.45], [0.55, -0.45]]) f.beam(key, [x * 1.2, 0, z * 1.25], [x, sy - 0.1, z], 0.1, 0.1);
    f.beam(key, [-0.6, 0.5, 0.5], [0.6, 0.5, 0.5], 0.06, 0.06).beam(key, [-0.6, 0.5, -0.5], [0.6, 0.5, -0.5], 0.06, 0.06);
    for (let k = -3; k <= 3; k++) f.beam(key, [k * 0.17, sy, -0.5], [k * 0.21, sy + 1.6, -0.62], 0.045, 0.045);
    f.box(key, [-0.8, sy + 1.55, -0.7], [0.8, sy + 1.78, -0.56]);
    if (arms) for (const s of [-1, 1]) { f.box(key, [s * 0.86 - 0.08, sy + 0.75, -0.55], [s * 0.86 + 0.08, sy + 0.82, 0.55]); f.beam(key, [s * 0.8, sy, 0.45], [s * 0.86, sy + 0.78, 0.48], 0.06, 0.06); }
    if (tablet) {                                   // the writing arm (Campbell's study chair; the students' room)
      f.box(key, [0.5, sy + 0.82, -0.4], [2.0, sy + 0.9, 0.9]);
      f.box(key, [0.86, sy + 0.4, -0.3], [1.5, sy + 0.55, 0.6]);
    }
    if (rocker) for (const s of [-1, 1]) for (let k = -3; k <= 2; k++) {
      const z0 = k * 0.36, z1 = (k + 1) * 0.36, y = (z) => 0.06 + 0.06 * z * z;
      f.beam(key, [s * 0.66, y(z0), z0], [s * 0.66, y(z1), z1], 0.08, 0.1);
    }
  },
  // painted "fancy" chair with a rush or cane seat (the parlor's and the students' room's)
  fancy(f, { key = 'fuPaintBlack', seat = 'fuRush' } = {}) {
    const sy = 1.5;
    for (const [x, z] of [[-0.62, 0.55], [0.62, 0.55]]) f.cyl(key, 0.055, 0.06, 0, sy, x, z, 8);
    for (const x of [-0.6, 0.6]) f.beam(key, [x, 0, -0.55], [x * 0.95, 3.0, -0.7], 0.09, 0.09);
    f.box(seat, [-0.68, sy - 0.08, -0.6], [0.68, sy, 0.62]).box(key, [-0.7, sy - 0.12, -0.62], [0.7, sy - 0.05, 0.64]);
    f.box(key, [-0.62, 2.55, -0.73], [0.62, 2.95, -0.63]).box(key, [-0.5, 2.0, -0.7], [0.5, 2.12, -0.61]);
    for (const z of [0.3, -0.3]) f.beam(key, [-0.6, 0.45, z], [0.6, 0.45, z], 0.05, 0.05);
  },
  // Victorian balloon-back side chair, upholstered seat
  balloon(f, { key = 'fuMahog', up = 'fuDamaskRed' } = {}) {
    const sy = 1.5;
    for (const [x, z] of [[-0.6, 0.55], [0.6, 0.55]]) f.lathe(key, turned(sy - 0.1, 0.07, 2), x, 0, z, 8);
    for (const x of [-0.55, 0.55]) f.beam(key, [x * 1.1, 0, -0.62], [x, sy, -0.5], 0.09, 0.09);
    f.box(up, [-0.7, sy - 0.1, -0.55], [0.7, sy + 0.12, 0.65]).box(key, [-0.72, sy - 0.2, -0.57], [0.72, sy - 0.08, 0.67]);
    const ring = new THREE.TorusGeometry(0.55, 0.06, 6, 20).scale(1, 1.15, 1);
    f.g.addBuffer(key, ring, new THREE.Matrix4().makeTranslation(...f.w([0, sy + 1.05, -0.56]).toArray()).multiply(new THREE.Matrix4().makeBasis(f.ax, Y, f.az)));
    f.beam(key, [0, sy, -0.56], [0, sy + 0.42, -0.56], 0.12, 0.05);
  },
  // ladder-back chair with a rush seat
  ladder(f, { key = 'fuOak', seat = 'fuRush' } = {}) {
    const sy = 1.45;
    for (const [x, z, h] of [[-0.6, 0.5, sy + 0.08], [0.6, 0.5, sy + 0.08], [-0.6, -0.5, 3.6], [0.6, -0.5, 3.6]]) f.cyl(key, 0.07, 0.065, 0, h, x, z, 8);
    f.box(seat, [-0.62, sy - 0.08, -0.52], [0.62, sy, 0.52]);
    for (const y of [2.1, 2.55, 3.0, 3.4]) f.box(key, [-0.6, y, -0.53], [0.6, y + 0.22, -0.47]);
    for (const y of [0.4, 0.8]) { f.beam(key, [-0.6, y, 0.5], [0.6, y, 0.5], 0.05, 0.05).beam(key, [-0.6, y, -0.5], [-0.6, y, 0.5], 0.05, 0.05).beam(key, [0.6, y, -0.5], [0.6, y, 0.5], 0.05, 0.05); }
  },
  // Gothic Revival side chair: tall turned back posts under a pointed crest, an oval upholstered back (HABS photo 5)
  gothic(f, { key = 'fuRose', up = 'fuHair' } = {}) {
    const sy = 1.55;
    for (const [x, z] of [[-0.62, 0.55], [0.62, 0.55]]) f.lathe(key, turned(sy - 0.1, 0.07, 3), x, 0, z, 8);
    for (const x of [-0.6, 0.6]) f.lathe(key, turned(4.5, 0.07, 6), x, 0, -0.52, 8);
    f.box(up, [-0.7, sy - 0.1, -0.55], [0.7, sy + 0.12, 0.65]).box(key, [-0.72, sy - 0.2, -0.57], [0.72, sy - 0.08, 0.67]);
    f.ball(up, 0.42, 0, 3.0, -0.52, 1, 1.35, 0.14);
    f.beam(key, [-0.6, 4.4, -0.52], [0, 5.25, -0.52], 0.08, 0.08).beam(key, [0.6, 4.4, -0.52], [0, 5.25, -0.52], 0.08, 0.08);
    f.beam(key, [-0.6, 2.2, -0.52], [0.6, 2.2, -0.52], 0.08, 0.08).ball(key, 0.1, 0, 5.3, -0.52);
  },
  // tufted upholstered armchair (the gold chair in the bedroom; Strangers' Hall)
  tufted(f, { key = 'fuWalnut', up = 'fuUpGold' } = {}) {
    f.box(up, [-1.05, 1.0, -0.9], [1.05, 1.5, 1.0]);
    f.ball(up, 1.05, 0, 2.55, -0.75, 1, 1.15, 0.35);
    for (const s of [-1, 1]) f.ball(up, 0.32, s * 0.95, 1.85, 0.0, 0.6, 0.9, 2.4);
    for (const [x, z] of [[-0.85, 0.8], [0.85, 0.8], [-0.85, -0.7], [0.85, -0.7]]) f.cyl(key, 0.06, 0.08, 0, 1.0, x, z, 8);
    f.box(key, [-1.08, 0.88, -0.92], [1.08, 1.02, 1.02]);
  },
};

// sofas: Empire (scroll arms, red damask) and Rococo Revival (carved crest, black horsehair)
export const sofa = {
  empire(f, { L = 6.8, key = 'fuMahog', up = 'fuDamaskRed' } = {}) {
    const h = L / 2;
    f.box(up, [-h + 0.4, 1.0, -0.9], [h - 0.4, 1.55, 1.05]).box(key, [-h + 0.3, 0.6, -1.0], [h - 0.3, 1.02, 1.12]);
    f.box(up, [-h + 0.4, 1.5, -1.0], [h - 0.4, 3.0, -0.55]).box(key, [-h + 0.3, 2.95, -1.05], [h - 0.3, 3.15, -0.5]);
    for (const s of [-1, 1]) {
      f.g.addBuffer(up, new THREE.CylinderGeometry(0.42, 0.42, 1.95, 14).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(...f.w([s * (h - 0.45), 2.0, 0.05]).toArray()).multiply(new THREE.Matrix4().makeBasis(f.ax, Y, f.az)));
      f.box(up, [s * (h - 0.45) - 0.4, 1.0, -0.95], [s * (h - 0.45) + 0.4, 2.0, 1.05]);
      for (const z of [0.95, -0.85]) f.ball(key, 0.22, s * (h - 0.45), 0.35, z, 1, 1.6, 1);
    }
  },
  rococo(f, { L = 6.2, key = 'fuRose', up = 'fuHair' } = {}) {
    const h = L / 2;
    f.box(key, [-h, 0.85, -1.0], [h, 1.15, 1.1]).box(up, [-h + 0.25, 1.15, -0.95], [h - 0.25, 1.5, 1.05]);
    f.box(up, [-h + 0.25, 1.5, -1.0], [h - 0.25, 2.9, -0.6]);
    f.g.addBuffer(key, new THREE.TorusGeometry(h * 0.75, 0.08, 6, 24, Math.PI).scale(1, 0.32, 1), new THREE.Matrix4().makeTranslation(...f.w([0, 2.8, -0.8]).toArray()).multiply(new THREE.Matrix4().makeBasis(f.ax, Y, f.az)));
    for (const s of [-1, 1]) { f.box(up, [s * h - 0.25, 1.15, -0.95], [s * h + 0.05 * s, 2.2, 1.0]); f.box(key, [s * h - 0.3, 2.15, -0.95], [s * h + 0.1, 2.3, 1.0]); }
    for (const [x, z] of [[-h + 0.3, 0.9], [h - 0.3, 0.9], [-h + 0.3, -0.85], [h - 0.3, -0.85]]) f.cyl(key, 0.06, 0.1, 0, 0.9, x, z, 8);
  },
};

// ------------------------------------------------------------------ tables, case pieces
export const table = {
  // the long dining table under a white cloth; legs show below it
  dining(f, { L = 14, Wd = 4.1, cloth = true, key = 'fuMahog' } = {}) {
    const h = L / 2, d = Wd / 2;
    f.box(key, [-h, 2.3, -d], [h, 2.45, d]);
    if (cloth) f.box('fuCloth', [-h - 0.15, 1.75, -d - 0.15], [h + 0.15, 2.47, d + 0.15]);
    for (let x = -h + 0.4; x <= h - 0.39; x += (L - 0.8) / Math.max(1, Math.round(L / 5))) for (const z of [-d + 0.35, d - 0.35]) f.lathe(key, turned(2.3, 0.13, 3), x, 0, z, 10);
  },
  // drop-leaf or work table (pine or cherry), square legs
  work(f, { L = 3.4, Wd = 2.2, H = 2.45, key = 'fuCherry' } = {}) {
    f.box(key, [-L / 2, H - 0.1, -Wd / 2], [L / 2, H, Wd / 2]).box(key, [-L / 2 + 0.15, H - 0.55, -Wd / 2 + 0.15], [L / 2 - 0.15, H - 0.1, Wd / 2 - 0.15]);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.box(key, [x * (L / 2 - 0.2) - 0.08, 0, z * (Wd / 2 - 0.2) - 0.08], [x * (L / 2 - 0.2) + 0.08, H - 0.1, z * (Wd / 2 - 0.2) + 0.08]);
  },
  // round centre table with a marble top on a pedestal
  round(f, { r = 1.6, key = 'fuRose', top = 'fuMarble' } = {}) {
    f.cyl(top, r, r, 2.4, 2.48, 0, 0, 28).cyl(key, r - 0.1, r - 0.15, 2.2, 2.4, 0, 0, 28).cyl(key, 0.16, 0.22, 0.3, 2.2, 0, 0, 10);
    for (let k = 0; k < 3; k++) { const a = k * 2.094; f.beam(key, [0, 0.35, 0], [Math.cos(a), 0.05, Math.sin(a)], 0.18, 0.14); }
  },
  // tilt-top candlestand on a tripod
  stand(f, { key = 'fuCherry' } = {}) {
    f.cyl(key, 0.8, 0.8, 2.25, 2.32, 0, 0, 20).lathe(key, turned(2.0, 0.09, 2), 0, 0.25, 0, 8);
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; f.beam(key, [0, 0.35, 0], [Math.cos(a) * 0.75, 0.02, Math.sin(a) * 0.75], 0.08, 0.1); }
  },
  // sideboard: a case of drawers and cupboards on short legs (Empire, mahogany)
  sideboard(f, { L = 6.4, D = 1.9, H = 3.4, key = 'fuMahog' } = {}) {
    const h = L / 2;
    f.box(key, [-h, 0.5, -D / 2], [h, H - 0.12, D / 2]).box(key, [-h - 0.05, H - 0.12, -D / 2 - 0.05], [h + 0.05, H, D / 2 + 0.05]);
    for (let k = 0; k < 3; k++) f.box('fuWalnut', [-h + 0.2 + k * (L - 0.4) / 3 + 0.05, 0.65, D / 2], [-h + 0.2 + (k + 1) * (L - 0.4) / 3 - 0.05, H - 0.9, D / 2 + 0.03]);
    for (let k = 0; k < 3; k++) f.box('fuWalnut', [-h + 0.2 + k * (L - 0.4) / 3 + 0.05, H - 0.8, D / 2], [-h + 0.2 + (k + 1) * (L - 0.4) / 3 - 0.05, H - 0.25, D / 2 + 0.03]);
    for (const x of [-h + 0.12, h - 0.12]) for (const z of [-D / 2 + 0.12, D / 2 - 0.12]) f.cyl(key, 0.1, 0.12, 0, 0.5, x, z, 8);
  },
  // slant-front desk (the bedroom's; the parlor's secretary is the same with a bookcase on top)
  desk(f, { L = 3.4, D = 1.8, key = 'fuCherry', bookcase = false, lace = false } = {}) {
    const h = L / 2;
    f.box(key, [-h, 0.35, -D / 2], [h, 3.0, D / 2]);
    for (let k = 0; k < 4; k++) f.box('fuMahog', [-h + 0.12, 0.5 + k * 0.6, D / 2], [h - 0.12, 0.98 + k * 0.6, D / 2 + 0.03]);
    for (const x of [-h + 0.15, h - 0.15]) for (const z of [-D / 2 + 0.15, D / 2 - 0.15]) f.box(key, [x - 0.12, 0, z - 0.12], [x + 0.12, 0.35, z + 0.12]);
    const fr = f.w([0, 0, 0]);
    void fr;
    f.beam(key, [-h, 3.0, D / 2], [-h, 3.75, -D / 2 + 0.6], 0.06, 0.06).beam(key, [h, 3.0, D / 2], [h, 3.75, -D / 2 + 0.6], 0.06, 0.06);
    f.g.quad(key, [f.w([-h, 3.0, D / 2]), f.w([h, 3.0, D / 2]), f.w([h, 3.75, -D / 2 + 0.6]), f.w([-h, 3.75, -D / 2 + 0.6])], [[0, 0], [L, 0], [L, 1], [0, 1]], f.az.clone().add(Y).normalize());
    f.box(key, [-h, 3.0, -D / 2], [h, 3.75, -D / 2 + 0.6]);
    if (lace) f.box('fuLace', [-h + 0.4, 3.75, -D / 2], [h - 0.2, 3.79, -D / 2 + 0.62]);
    if (bookcase) {
      const D2 = 1.1;
      f.box(key, [-h + 0.05, 3.75, -D / 2], [h - 0.05, 7.6, -D / 2 + D2]);
      f.box(key, [-h - 0.05, 7.6, -D / 2 - 0.05], [h + 0.05, 7.9, -D / 2 + D2 + 0.1]);
      for (let y = 4.0; y < 7.3; y += 0.95) f.box('fuBooks', [-h + 0.15, y, -D / 2 + D2 + 0.005], [h - 0.15, y + 0.9, -D / 2 + D2 + 0.01]);
      f.box('fuGlassD', [-h + 0.12, 3.85, -D / 2 + D2 + 0.06], [h - 0.12, 7.5, -D / 2 + D2 + 0.07]);
      for (let k = 0; k <= 3; k++) f.box(key, [-h + 0.1 + k * (L - 0.2) / 3 - 0.04, 3.85, -D / 2 + D2 + 0.04], [-h + 0.1 + k * (L - 0.2) / 3 + 0.04, 7.5, -D / 2 + D2 + 0.09]);
      for (const y of [3.85, 5.0, 6.2, 7.45]) f.box(key, [-h + 0.1, y - 0.04, -D / 2 + D2 + 0.04], [h - 0.1, y + 0.04, -D / 2 + D2 + 0.09]);
    }
  },
  // tall glazed bookcase (the parlor's corner bookcase)
  bookcase(f, { L = 3.4, D = 1.3, H = 7.2, key = 'fuCherry' } = {}) {
    const h = L / 2;
    f.box(key, [-h, 0.3, -D / 2], [h, H - 0.3, D / 2]).box(key, [-h - 0.08, H - 0.3, -D / 2 - 0.05], [h + 0.08, H, D / 2 + 0.1]);
    f.box(key, [-h - 0.05, 0, -D / 2], [h + 0.05, 0.3, D / 2 + 0.05]);
    for (let y = 2.6; y < H - 0.6; y += 0.95) f.box('fuBooks', [-h + 0.12, y, D / 2 + 0.005], [h - 0.12, y + 0.9, D / 2 + 0.01]);
    f.box('fuGlassD', [-h + 0.1, 2.5, D / 2 + 0.05], [h - 0.1, H - 0.4, D / 2 + 0.06]);
    for (let k = 0; k <= 2; k++) f.box(key, [-h + 0.08 + k * (L - 0.16) / 2 - 0.05, 2.5, D / 2 + 0.03], [-h + 0.08 + k * (L - 0.16) / 2 + 0.05, H - 0.4, D / 2 + 0.08]);
    for (let k = 0; k < 2; k++) f.box('fuMahog', [-h + 0.12 + k * (L - 0.24) / 2 + 0.04, 0.45, D / 2], [-h + 0.12 + (k + 1) * (L - 0.24) / 2 - 0.04, 2.3, D / 2 + 0.03]);
  },
  // chest of drawers
  chest(f, { L = 3.6, D = 1.8, H = 3.6, key = 'fuCherry', n = 4 } = {}) {
    const h = L / 2;
    f.box(key, [-h, 0.35, -D / 2], [h, H - 0.08, D / 2]).box(key, [-h - 0.05, H - 0.08, -D / 2 - 0.03], [h + 0.05, H, D / 2 + 0.06]);
    for (let k = 0; k < n; k++) {
      const y0 = 0.45 + k * (H - 0.6) / n, y1 = 0.45 + (k + 1) * (H - 0.6) / n - 0.06;
      f.box('fuMahog', [-h + 0.1, y0, D / 2], [h - 0.1, y1, D / 2 + 0.03]);
      for (const x of [-h * 0.5, h * 0.5]) f.ball('fuBrass', 0.05, x, (y0 + y1) / 2, D / 2 + 0.06);
    }
    for (const x of [-h + 0.15, h - 0.15]) f.box(key, [x - 0.12, 0, D / 2 - 0.3], [x + 0.12, 0.35, D / 2]);
    for (const x of [-h + 0.15, h - 0.15]) f.box(key, [x - 0.12, 0, -D / 2], [x + 0.12, 0.35, -D / 2 + 0.3]);
  },
  // wardrobe (kas): two panelled doors under a cornice, on bracket feet
  wardrobe(f, { L = 4.2, D = 1.9, H = 6.6, key = 'fuCherry' } = {}) {
    const h = L / 2;
    f.box(key, [-h, 0.4, -D / 2], [h, H - 0.3, D / 2]).box(key, [-h - 0.12, H - 0.3, -D / 2 - 0.05], [h + 0.12, H, D / 2 + 0.12]);
    for (const s of [-1, 1]) {
      f.box('fuMahog', [s < 0 ? -h + 0.12 : 0.04, 0.6, D / 2], [s < 0 ? -0.04 : h - 0.12, H - 0.5, D / 2 + 0.03]);
      f.box(key, [s < 0 ? -h + 0.35 : 0.27, 1.0, D / 2 + 0.03], [s < 0 ? -0.27 : h - 0.35, H - 0.9, D / 2 + 0.05]);
    }
    f.ball('fuBrass', 0.06, -0.15, 3.5, D / 2 + 0.07).ball('fuBrass', 0.06, 0.15, 3.5, D / 2 + 0.07);
    for (const x of [-h + 0.2, h - 0.2]) for (const z of [-D / 2 + 0.2, D / 2 - 0.2]) f.box(key, [x - 0.18, 0, z - 0.18], [x + 0.18, 0.4, z + 0.18]);
  },
  // washstand with a bowl and pitcher
  washstand(f, { key = 'fuMahog' } = {}) {
    f.box(key, [-1.1, 2.4, -0.75], [1.1, 2.5, 0.75]).box(key, [-1.0, 0.6, -0.7], [1.0, 0.7, 0.7]);
    for (const [x, z] of [[-0.95, 0.6], [0.95, 0.6], [-0.95, -0.6], [0.95, -0.6]]) f.lathe(key, turned(2.4, 0.07, 3), x, 0, z, 8);
    f.box(key, [-1.1, 2.5, -0.78], [1.1, 2.85, -0.68]);
    f.lathe('fuChina', [[0.25, 0], [0.45, 0.18], [0.55, 0.32], [0.52, 0.34]], 0, 2.5, 0, 16);
    f.lathe('fuChina', [[0.18, 0], [0.26, 0.25], [0.23, 0.6], [0.14, 0.85], [0.2, 1.0], [0.18, 1.02]], 0.1, 2.6, -0.05, 14);
  },
  // dressing table with a swing mirror on lyre supports
  dresser(f, { key = 'fuMahog' } = {}) {
    f.box(key, [-1.6, 2.3, -0.8], [1.6, 2.5, 0.8]).box(key, [-1.5, 1.9, -0.75], [1.5, 2.3, 0.75]);
    for (const [x, z] of [[-1.4, 0.6], [1.4, 0.6], [-1.4, -0.6], [1.4, -0.6]]) f.lathe(key, turned(1.9, 0.08, 2), x, 0, z, 8);
    for (const s of [-1, 1]) f.g.addBuffer(key, new THREE.TorusGeometry(0.45, 0.05, 6, 14, Math.PI * 1.3).rotateZ(s > 0 ? -0.6 : Math.PI - 1.75 + 0.6), new THREE.Matrix4().makeTranslation(...f.w([s * 1.15, 3.2, -0.45]).toArray()).multiply(new THREE.Matrix4().makeBasis(f.ax, Y, f.az)));
    f.box(key, [-0.8, 2.6, -0.5], [0.8, 4.0, -0.42]).box('fuMirror', [-0.68, 2.72, -0.42], [0.68, 3.88, -0.41]);
  },
  // tall-case clock with an arched hood and a moon dial (Selina Campbell: "the tall, old-fashioned family clock ...
  // moon-faced ornament", wound every eighth day)
  clock(f, { key = 'fuCherry' } = {}) {
    f.box(key, [-0.85, 0, -0.5], [0.85, 2.4, 0.5]).box(key, [-0.65, 2.4, -0.4], [0.65, 5.2, 0.42]);
    f.box(key, [-0.85, 5.2, -0.5], [0.85, 7.2, 0.52]).box(key, [-0.95, 7.2, -0.55], [0.95, 7.35, 0.58]);
    f.g.addBuffer(key, new THREE.CylinderGeometry(0.85, 0.85, 1.05, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(...f.w([0, 7.35, 0.02]).toArray()).multiply(new THREE.Matrix4().makeBasis(f.ax, Y, f.az)));
    f.box('fuDial', [-0.6, 5.45, 0.52], [0.6, 6.75, 0.54]);
    f.g.addBuffer('fuDial', new THREE.CircleGeometry(0.6, 20, 0, Math.PI), new THREE.Matrix4().makeTranslation(...f.w([0, 6.75, 0.535]).toArray()).multiply(new THREE.Matrix4().makeBasis(f.ax, Y, f.az)));
    f.g.addBuffer('fuCanvas2', new THREE.CircleGeometry(0.42, 16, 0.3, Math.PI - 0.6), new THREE.Matrix4().makeTranslation(...f.w([0, 6.75, 0.545]).toArray()).multiply(new THREE.Matrix4().makeBasis(f.ax, Y, f.az)));
    f.box('fuBrass', [-0.03, 5.9, 0.54], [0.03, 6.35, 0.56]).box('fuBrass', [-0.25, 6.08, 0.54], [0.03, 6.13, 0.56]);
    for (const x of [-0.7, 0, 0.7]) f.ball('fuBrass', 0.12, x, x ? 7.55 : 8.25, 0.1);
    f.box('fuMahog', [-0.4, 2.9, 0.42], [0.4, 4.9, 0.44]);
  },
  // blanket chest / trunk
  blanket(f, { L = 3.6, D = 1.6, H = 1.9, key = 'fuPine' } = {}) {
    f.box(key, [-L / 2, 0.15, -D / 2], [L / 2, H - 0.08, D / 2]).box(key, [-L / 2 - 0.05, H - 0.08, -D / 2 - 0.05], [L / 2 + 0.05, H, D / 2 + 0.05]);
    for (const x of [-L / 2 + 0.15, L / 2 - 0.15]) f.box(key, [x - 0.13, 0, -D / 2 + 0.05], [x + 0.13, 0.15, D / 2 - 0.05]);
  },
  // square piano: a long rosewood case on heavy turned legs, the keyboard on the long side
  piano(f, { key = 'fuRose' } = {}) {
    f.box(key, [-3.0, 2.0, -1.25], [3.0, 2.95, 1.25]).box(key, [-3.05, 2.95, -1.3], [3.05, 3.05, 1.3]);
    f.box('fuIvory', [-2.3, 2.62, 1.25], [1.7, 2.74, 1.55]).box(key, [-2.35, 2.5, 1.25], [1.75, 2.62, 1.6]);
    f.box('fuPaintBlack', [-2.25, 2.74, 1.28], [1.65, 2.79, 1.5]);
    for (const [x, z] of [[-2.7, -0.95], [2.7, -0.95], [-2.7, 0.95], [2.7, 0.95]]) f.lathe(key, [[0.12, 0], [0.18, 0.2], [0.14, 0.6], [0.26, 1.2], [0.2, 1.7], [0.26, 2.0]], x, 0, z, 10);
    f.box(key, [-0.25, 0.2, 0.2], [0.25, 1.9, 0.3]);
  },
  // hooded cradle on rockers
  cradle(f, { key = 'fuWicker' } = {}) {
    f.box(key, [-0.9, 0.4, -1.7], [0.9, 1.6, -1.6]).box(key, [-0.9, 0.4, 1.6], [0.9, 1.6, 1.7]);
    for (const s of [-1, 1]) f.box(key, [s * 0.9 - 0.05, 0.4, -1.65], [s * 0.9 + 0.05, 1.6, 1.65]);
    f.box(key, [-0.9, 0.35, -1.65], [0.9, 0.45, 1.65]).box('fuLinen', [-0.8, 0.45, -1.55], [0.8, 0.9, 1.55]);
    f.g.addBuffer(key, new THREE.CylinderGeometry(0.95, 0.95, 1.1, 14, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), new THREE.Matrix4().makeTranslation(...f.w([0, 1.6, -1.1]).toArray()).multiply(new THREE.Matrix4().makeBasis(f.ax, Y, f.az)));
    for (const z of [-1.3, 1.3]) for (let k = -3; k < 3; k++) { const x0 = k * 0.36, x1 = x0 + 0.36, y = (x) => 0.08 + 0.12 * x * x; f.beam(key, [x0, y(x0), z], [x1, y(x1), z], 0.08, 0.1); }
  },
  // spinning wheel (great wheel)
  wheel(f, { key = 'fuOak' } = {}) {
    f.box(key, [-0.3, 1.0, -1.6], [0.3, 1.2, 1.6]);
    for (const [z, x] of [[-1.4, 0], [1.2, -0.25], [1.2, 0.25]]) f.beam(key, [x, 0, z], [0, 1.0, z * 0.9], 0.08, 0.08);
    f.cyl(key, 0.05, 0.05, 1.2, 2.3, 0, -0.9, 6);
    f.g.addBuffer(key, new THREE.TorusGeometry(1.0, 0.04, 6, 32).rotateY(Math.PI / 2), new THREE.Matrix4().makeTranslation(...f.w([0, 3.0, -0.9]).toArray()));
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; f.beam(key, [0, 3.0, -0.9], [0, 3.0 + Math.sin(a), -0.9 + Math.cos(a)], 0.03, 0.03); }
    f.cyl(key, 0.06, 0.06, 1.2, 2.0, 0, 1.2, 6).box(key, [-0.06, 2.0, 1.1], [0.06, 2.2, 1.4]);
  },
};

// ------------------------------------------------------------------ beds. bedding(): mattress, cover, pillows, ruffle
function bedding(f, Wd, L, top, { cover = 'fuCoverlet', ruffle = null, pillow = 'fuLinen' } = {}) {
  const h = Wd / 2;
  if (ruffle) f.box(ruffle, [-h - 0.04, 0.6, -L / 2 + 0.1], [h + 0.04, top - 0.55, L / 2 - 0.05]);
  f.box('fuLinen', [-h + 0.05, top - 0.6, -L / 2 + 0.15], [h - 0.05, top - 0.1, L / 2 - 0.15]);
  f.box(cover, [-h - 0.02, top - 0.85, -L / 2 + 0.9], [h + 0.02, top, L / 2 - 0.1]);
  f.ball(pillow, 0.5, -h / 2, top + 0.05, -L / 2 + 0.6, 1.3, 0.35, 0.8).ball(pillow, 0.5, h / 2, top + 0.05, -L / 2 + 0.6, 1.3, 0.35, 0.8);
}
export const bed = {
  // spool (Jenny Lind) bed: spool-turned posts, rails and spindles (Thomas Campbell's bed; the 1979 photo)
  spool(f, { Wd = 4.5, L = 6.6, key = 'fuWalnut', cover = 'fuCoverlet', ruffle = null } = {}) {
    const h = Wd / 2;
    for (const [x, z, ht] of [[-h, -L / 2, 4.2], [h, -L / 2, 4.2], [-h, L / 2, 3.2], [h, L / 2, 3.2]]) f.lathe(key, spool(ht, 0.12, Math.round(ht * 3)), x, 0, z, 10);
    for (const [z, ht] of [[-L / 2, 4.0], [L / 2, 3.0]]) {
      f.beam(key, [-h, ht, z], [h, ht, z], 0.16, 0.16).beam(key, [-h, 1.8, z], [h, 1.8, z], 0.1, 0.12);
      for (let k = 1; k < 8; k++) f.lathe(key, spool(ht - 1.8, 0.05, 6), -h + Wd * k / 8, 1.8, z, 6);
    }
    for (const x of [-h, h]) f.beam(key, [x, 1.2, -L / 2], [x, 1.2, L / 2], 0.12, 0.35);
    bedding(f, Wd, L, 2.1, { cover, ruffle });
  },
  // Renaissance Revival bed with a tall arched headboard (the bed in Alexander Campbell's room)
  tall(f, { Wd = 4.8, L = 6.6, key = 'fuWalnut', cover = 'fuLinen', ruffle = 'fuRuffle', lace = true } = {}) {
    const h = Wd / 2, z = -L / 2;
    f.box(key, [-h - 0.2, 0, z - 0.25], [h + 0.2, 6.2, z]);
    for (const x of [-h * 0.55, 0, h * 0.55]) {
      f.box('fuMahog', [x - h * 0.22, 2.4, z], [x + h * 0.22, 5.3, z + 0.04]);
      f.g.addBuffer('fuMahog', new THREE.CircleGeometry(h * 0.22, 12, 0, Math.PI), new THREE.Matrix4().makeTranslation(...f.w([x, 5.3, z + 0.042]).toArray()).multiply(new THREE.Matrix4().makeBasis(f.ax, Y, f.az)));
    }
    f.box(key, [-h - 0.3, 6.2, z - 0.3], [h + 0.3, 6.45, z + 0.08]);
    f.ball(key, 0.25, -h - 0.1, 6.65, z - 0.1).ball(key, 0.25, h + 0.1, 6.65, z - 0.1);
    f.box(key, [-h - 0.15, 0, L / 2 - 0.2], [h + 0.15, 2.6, L / 2]);
    for (const x of [-h, h]) f.beam(key, [x, 1.1, -L / 2], [x, 1.1, L / 2], 0.14, 0.45);
    bedding(f, Wd, L, 2.5, { cover, ruffle });
    if (lace) f.box('fuLace', [-h + 0.2, 2.5, -0.6], [h + 0.03, 2.52, 1.4]);
  },
  // four-post bed with tall turned posts (the guest-wing bedroom)
  fourpost(f, { Wd = 4.6, L = 6.6, key = 'fuMahog', cover = 'fuLinen' } = {}) {
    const h = Wd / 2;
    for (const [x, z] of [[-h, -L / 2], [h, -L / 2], [-h, L / 2], [h, L / 2]]) f.lathe(key, turned(7.0, 0.16, 4), x, 0, z, 10);
    f.box(key, [-h, 1.8, -L / 2 - 0.06], [h, 3.6, -L / 2 + 0.06]);
    for (const x of [-h, h]) f.beam(key, [x, 1.2, -L / 2], [x, 1.2, L / 2], 0.14, 0.4);
    bedding(f, Wd, L, 2.4, { cover, ruffle: 'fuLinen' });
  },
  // rope bed: low posts, plain head and foot (the students' room)
  rope(f, { Wd = 4.0, L = 6.3, key = 'fuPine', cover = 'fuCoverlet' } = {}) {
    const h = Wd / 2;
    for (const [x, z, ht] of [[-h, -L / 2, 3.4], [h, -L / 2, 3.4], [-h, L / 2, 2.5], [h, L / 2, 2.5]]) f.lathe(key, turned(ht, 0.13, 2), x, 0, z, 8);
    f.box(key, [-h, 2.0, -L / 2 - 0.05], [h, 3.1, -L / 2 + 0.05]).box(key, [-h, 1.5, L / 2 - 0.05], [h, 2.2, L / 2 + 0.05]);
    for (const x of [-h, h]) f.beam(key, [x, 1.15, -L / 2], [x, 1.15, L / 2], 0.14, 0.3);
    bedding(f, Wd, L, 1.95, { cover });
  },
  // Gothic Revival bed with a high pointed headboard (the nurse's room, NHL 1993)
  gothic(f, { Wd = 4.2, L = 6.4, key = 'fuWalnut', cover = 'fuCoverlet' } = {}) {
    const h = Wd / 2, z = -L / 2;
    const s = new THREE.Shape([new THREE.Vector2(-h, 0), new THREE.Vector2(h, 0), new THREE.Vector2(h, 4.6), new THREE.Vector2(h * 0.4, 5.6), new THREE.Vector2(0, 6.2), new THREE.Vector2(-h * 0.4, 5.6), new THREE.Vector2(-h, 4.6)]);
    f.g.addBuffer(key, new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: false }), new THREE.Matrix4().makeTranslation(...f.w([0, 0, z - 0.18]).toArray()).multiply(new THREE.Matrix4().makeBasis(f.ax, Y, f.az)));
    f.box(key, [-h, 0, L / 2 - 0.15], [h, 2.8, L / 2]);
    for (const x of [-h, h]) f.beam(key, [x, 1.1, -L / 2], [x, 1.1, L / 2], 0.14, 0.4);
    bedding(f, Wd, L, 2.2, { cover });
  },
};

// ------------------------------------------------------------------ rugs, pictures, small things
export const misc = {
  rugOval(f, { rx = 2.4, rz = 1.6, key = 'fuBraid' } = {}) { f.disk(key, rx, rz); },
  rug(f, { sx = 8, sz = 5, key = 'fuOriental' } = {}) { f.mat(key, sx, sz); },
  // a framed picture on a wall: the frame's back at local z = 0, centre height y; oval mats as in the 1979 photograph
  picture(f, { w = 1.8, h = 2.3, y = 5.5, key = 'fuGilt', canvas = 'fuCanvas', oval = false } = {}) {
    f.box(key, [-w / 2, y - h / 2, 0], [w / 2, y + h / 2, 0.12]);
    if (oval) {
      f.box('fuLinen', [-w / 2 + 0.15, y - h / 2 + 0.15, 0.12], [w / 2 - 0.15, y + h / 2 - 0.15, 0.125]);
      f.g.addBuffer(canvas, new THREE.CircleGeometry(1, 24).scale(w / 2 - 0.3, h / 2 - 0.3, 1), new THREE.Matrix4().makeTranslation(...f.w([0, y, 0.13]).toArray()).multiply(new THREE.Matrix4().makeBasis(f.ax, Y, f.az)));
    } else f.box(canvas, [-w / 2 + 0.16, y - h / 2 + 0.16, 0.12], [w / 2 - 0.16, y + h / 2 - 0.16, 0.13]);
  },
  // plaster bust (the death-mask bust on the chest, Alexander Campbell's room)
  bust(f, { y = 3.6 } = {}) {
    f.box('fuPlaster', [-0.35, y, -0.3], [0.35, y + 0.35, 0.3]).ball('fuPlaster', 0.5, 0, y + 0.55, 0, 1, 0.55, 0.65).ball('fuPlaster', 0.36, 0, y + 1.15, 0.02, 0.9, 1.15, 1);
  },
  lamp(f, { y = 2.5 } = {}) {
    f.lathe('fuGlassD', [[0.25, 0], [0.3, 0.2], [0.18, 0.45], [0.05, 0.5]], 0, y, 0, 12);
    f.cyl('fuBrass', 0.06, 0.08, y + 0.5, y + 0.62, 0, 0, 8).lathe('fuGlassD', [[0.08, 0], [0.14, 0.15], [0.07, 0.4], [0.08, 0.6]], 0, y + 0.62, 0, 10);
  },
  candle(f, { y = 2.5 } = {}) { f.lathe('fuBrass', [[0.18, 0], [0.18, 0.04], [0.05, 0.1], [0.06, 0.5], [0.1, 0.55]], 0, y, 0, 10).cyl('fuIvory', 0.04, 0.04, y + 0.55, y + 0.95, 0, 0, 6); },
  // hall tree: a post with hooks on a cross base
  hallTree(f, { key = 'fuWalnut' } = {}) {
    f.cyl(key, 0.09, 0.09, 0, 6.0, 0, 0, 8).ball(key, 0.15, 0, 6.1, 0);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; f.beam(key, [0, 0.15, 0], [Math.cos(a) * 0.9, 0.05, Math.sin(a) * 0.9], 0.1, 0.12); f.beam(key, [0, 5.6, 0], [Math.cos(a) * 0.45, 5.9, Math.sin(a) * 0.45], 0.04, 0.04); }
  },
  // pigeonhole box (the students' room): a low case of open cubbies
  cubbies(f, { L = 3.0, key = 'fuPine' } = {}) {
    f.box(key, [-L / 2, 0, -0.5], [L / 2, 1.8, -0.42]).box(key, [-L / 2, 1.75, -0.5], [L / 2, 1.82, 0.4]).box(key, [-L / 2, 0, -0.5], [L / 2, 0.08, 0.4]);
    for (let k = 0; k <= 6; k++) f.box(key, [-L / 2 + k * L / 6 - 0.03, 0, -0.5], [-L / 2 + k * L / 6 + 0.03, 1.8, 0.4]);
    for (let k = 1; k < 4; k++) f.box(key, [-L / 2, k * 0.45 - 0.03, -0.5], [L / 2, k * 0.45 + 0.03, 0.4]);
  },
  // an iron pot or kettle on the hearth
  pot(f, { r = 0.45, y = 0 } = {}) {
    f.lathe('fuIron', [[0.15, 0], [r, r * 0.6], [r * 0.95, r * 1.2], [r * 0.8, r * 1.4], [r * 0.85, r * 1.45]], 0, y + 0.2, 0, 14);
    for (let k = 0; k < 3; k++) { const a = k * 2.094; f.beam('fuIron', [0, y + 0.25, 0], [Math.cos(a) * r * 0.6, y, Math.sin(a) * r * 0.6], 0.05, 0.05); }
  },
  // a display case with a glass top (the museum room)
  vitrine(f, { L = 5, D = 2.2, key = 'fuWalnut' } = {}) {
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.box(key, [x * (L / 2 - 0.1) - 0.08, 0, z * (D / 2 - 0.1) - 0.08], [x * (L / 2 - 0.1) + 0.08, 2.6, z * (D / 2 - 0.1) + 0.08]);
    f.box(key, [-L / 2, 2.5, -D / 2], [L / 2, 2.6, D / 2]).box('fuCloth', [-L / 2 + 0.1, 2.6, -D / 2 + 0.1], [L / 2 - 0.1, 2.63, D / 2 - 0.1]);
    f.box('fuGlassD', [-L / 2, 2.6, -D / 2], [L / 2, 3.3, D / 2]);
  },
};
