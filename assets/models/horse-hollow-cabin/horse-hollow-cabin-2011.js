// The Horse Hollow cabin as it stood in Monticello, Kentucky, in May 2011 (st.period '2011'): everything that the hollow's
// dates (1806 to 1814) do not have. Used by horse-hollow-cabin-model.js.
//
// The cabin was moved from Horse Hollow in the early 1970s to the First Christian Church's grounds on Michigan Avenue "log
// by log, hearthstone by hearthstone, chimney stone by chimney stone" (the church's own account). All of this is read from
// the site's twenty photographs of May 2011 (/images3/smithcabin01-20.jpg; PHOTO 01-20).
//   the cabin   the porch, shingle roof, framed gables, back door and window, loft, stair, board floor and furnishings:
//               first built 2026-11-21, taken out 2026-11-23, brought back 2026-12-31 (I-221)
//   the lot     drawn new 2026-12-31. The cabin stands in a yard about 2 ft 9 in. BELOW the sidewalk: six steps between
//               two stone pillars come down to it from Michigan Avenue (PHOTO 02, 10, 19). (The first build had it above
//               the street.) The church, the stone house and the other buildings are plain shapes, their sizes and places
//               estimated from the photographs (GUESS within some feet).
import * as THREE from 'three';
import { V, Y, Geo, std, seeded, placeTrees, treeMeshes, slab, rect, frameP, PLAN } from '../kit.js';
import { place, chair, table, bed, misc } from '../furniture.js';

export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const pen = (D) => {
  const X0 = -D.L / 2, X1 = D.L / 2, Z0 = -D.W / 2, Z1 = D.W / 2, t = D.t;
  return { X0, X1, Z0, Z1, t, XI0: X0 + t, XI1: X1 - t, ZI0: Z0 + t, ZI1: Z1 - t };
};
// the roof's top surface: the main slopes, and the porch's, flatter, in front
const topOf = (D) => (z) => (z <= D.W / 2 ? D.ridge + 0.55 - Math.abs(z) * D.pitch : D.ridge + 0.55 - D.W / 2 * D.pitch - (z - D.W / 2) * D.porchPitch);

// ------------------------------------------------------------------ textures and materials
export function addTextures2011(T) {
  const { rng, speckle, blotches } = T.helpers;
  // the rocker's old patchwork quilt (PHOTO 12): small hand-pieced patches of faded turkey red and unbleached cotton, no two
  // alike, a few of them prints, puckered along the quilting
  T.add('quiltOld', [768, 768, (ctx, W, H, seed) => {
    const r = rng(seed), nx = 9, ny = 7, w = W / nx, h = H / ny;
    ctx.fillStyle = '#b9a88f'; ctx.fillRect(0, 0, W, H);
    for (let j = 0; j < ny + 1; j++) for (let i = 0; i < nx + 1; i++) {
      const ii = i % nx, jj = j % ny, q = rng(seed + ii * 31 + jj * 97), red = (ii + jj) % 2 === 0, print = q() < 0.45;
      const x = i * w + (q() - 0.5) * 7, y = j * h + (q() - 0.5) * 7, pw = w + (q() - 0.5) * 8, ph = h + (q() - 0.5) * 8;
      ctx.fillStyle = red ? `hsl(${354 + q() * 9},${30 + q() * 14}%,${27 + q() * 10}%)` : `hsl(${36 + q() * 8},${18 + q() * 14}%,${70 + q() * 10}%)`;
      ctx.fillRect(x + 1, y + 1, pw - 2, ph - 2);
      if (print) for (let k = 0; k < 26; k++) { ctx.fillStyle = red ? 'rgba(228,205,180,.5)' : 'rgba(126,72,64,.38)'; ctx.fillRect(x + 6 + q() * (pw - 14), y + 6 + q() * (ph - 14), 3, 3); }
      const g = ctx.createRadialGradient(x + pw / 2, y + ph / 2, 4, x + pw / 2, y + ph / 2, pw * 0.72);          // each patch puffs a little
      g.addColorStop(0, 'rgba(255,240,220,.13)'); g.addColorStop(1, 'rgba(36,20,14,.3)'); ctx.fillStyle = g; ctx.fillRect(x, y, pw, ph);
    }
    blotches(ctx, W, H, r, 26, 30, 130, 'rgba(120,96,66,A)', 0.05, 0.14);
    speckle(ctx, W, H, r, 26000, ['rgba(40,24,18,.14)', 'rgba(255,244,226,.12)'], 2);
  }, [1.9, 1.9], 701]);
  // the cushion on its seat: red, cream and blue scraps (PHOTO 12)
  T.add('quiltCushion', [256, 256, (ctx, W, H, seed) => {
    const r = rng(seed), pal = ['#7c3230', '#8f4a40', '#c9bda4', '#7a3432', '#b9a888', '#6d2f33', '#5b6780'];
    for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { ctx.fillStyle = pal[Math.floor(r() * pal.length)]; ctx.fillRect(i * W / 9, j * H / 7, W / 9 + 1, H / 7 + 1); }
    speckle(ctx, W, H, r, 5000, ['rgba(30,20,16,.16)', 'rgba(255,245,225,.12)'], 2);
  }, [1.4, 1.1], 716]);
  // seats woven of hickory splint, over two and under two (PHOTO 12, 13)
  T.add('splint', [256, 256, (ctx, W, H, seed) => {
    const r = rng(seed), n = 16, d = W / n;
    ctx.fillStyle = '#4a3c2a'; ctx.fillRect(0, 0, W, H);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const over = (((i + j) % 4) + 4) % 4 < 2, l = 48 + r() * 16;
      ctx.fillStyle = `hsl(${34 + r() * 6},${26 + r() * 10}%,${over ? l + 5 : l - 7}%)`;
      if (over) ctx.fillRect(i * d - 0.5, j * d + 2, d + 1, d - 4); else ctx.fillRect(i * d + 2, j * d - 0.5, d - 4, d + 1);
    }
    speckle(ctx, W, H, r, 5000, ['rgba(0,0,0,.14)', 'rgba(255,240,210,.12)'], 1.5);
  }, [1.3, 1.3], 717]);
  // the bed's patchwork: red, with tan squares set cornerwise (PHOTO 16, 17)
  T.add('quiltPatch', [256, 256, (ctx, W, H, seed) => {
    const r = rng(seed), n = 4, d = W / n;
    ctx.fillStyle = '#8c2b26'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      ctx.save(); ctx.translate(i * d, j * d); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = (i + j) % 2 ? '#b39a6c' : '#a5845c'; ctx.fillRect(-d * 0.27, -d * 0.27, d * 0.54, d * 0.54); ctx.restore();
    }
    speckle(ctx, W, H, r, 5000, ['rgba(0,0,0,.12)', 'rgba(255,240,210,.1)'], 2);
  }, [3, 3], 715]);
  // a rag rug woven in stripes (before the hearth, PHOTO 12; upstairs, PHOTO 16-18)
  T.add('ragRug', [512, 256, (ctx, W, H, seed) => {
    const r = rng(seed), pal = ['#3a3530', '#5a4e44', '#2c2a2c', '#6d5a4a', '#8a6c52', '#404850'];
    for (let x = 0; x < W; x += 3 + Math.floor(r() * 6)) { ctx.fillStyle = pal[Math.floor(r() * pal.length)]; ctx.fillRect(x, 0, 9, H); }
    for (let y = 0; y < H; y += 3) { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(0, y, W, 1); }
    speckle(ctx, W, H, r, 9000, ['rgba(255,255,255,.08)', 'rgba(0,0,0,.12)'], 2);
  }, [1, 1], 702]);
  T.add('ragRug2', [512, 256, (ctx, W, H, seed) => {
    const r = rng(seed), pal = ['#b84a3a', '#d9cdb0', '#5a7a8a', '#c9a24a', '#7a8a5a', '#e8e0cc', '#8a3a3a'];
    for (let x = 0; x < W; x += 3 + Math.floor(r() * 5)) { ctx.fillStyle = pal[Math.floor(r() * pal.length)]; ctx.fillRect(x, 0, 8, H); }
    for (let y = 0; y < H; y += 3) { ctx.fillStyle = 'rgba(0,0,0,.1)'; ctx.fillRect(0, y, W, 1); }
    speckle(ctx, W, H, r, 9000, ['rgba(255,255,255,.08)', 'rgba(0,0,0,.1)'], 2);
  }, [1, 1], 703]);
  // the engraved portrait of Smith on the west wall (PHOTO 11, 13): drawn, not copied: a mat, a grey ground, the dark
  // coat, white stock and white hair of the engraving after Sartain
  T.add('portrait', [256, 320, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#e9e2d0'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#d6d0c2'; ctx.fillRect(W * 0.12, H * 0.1, W * 0.76, H * 0.74);
    const g = ctx.createRadialGradient(W / 2, H * 0.36, 10, W / 2, H * 0.4, W * 0.5);
    g.addColorStop(0, 'rgba(120,115,105,.35)'); g.addColorStop(1, 'rgba(120,115,105,0)');
    ctx.fillStyle = g; ctx.fillRect(W * 0.12, H * 0.1, W * 0.76, H * 0.74);
    ctx.fillStyle = '#2a2826';                               // coat
    ctx.beginPath(); ctx.moveTo(W * 0.2, H * 0.84); ctx.quadraticCurveTo(W * 0.24, H * 0.56, W * 0.42, H * 0.52);
    ctx.lineTo(W * 0.58, H * 0.52); ctx.quadraticCurveTo(W * 0.76, H * 0.56, W * 0.8, H * 0.84); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2efe6';                               // stock and shirt
    ctx.beginPath(); ctx.moveTo(W * 0.43, H * 0.52); ctx.lineTo(W * 0.57, H * 0.52); ctx.lineTo(W * 0.5, H * 0.7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1c1a18'; ctx.fillRect(W * 0.46, H * 0.53, W * 0.08, H * 0.03);
    ctx.fillStyle = '#b8ab98';                               // face
    ctx.beginPath(); ctx.ellipse(W / 2, H * 0.4, W * 0.11, H * 0.12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(70,60,50,.35)'; ctx.fillRect(W * 0.45, H * 0.38, W * 0.03, H * 0.012); ctx.fillRect(W * 0.52, H * 0.38, W * 0.03, H * 0.012);
    ctx.fillStyle = '#ece8de';                               // white hair
    ctx.beginPath(); ctx.ellipse(W / 2, H * 0.3, W * 0.13, H * 0.06, 0, Math.PI, 0); ctx.fill();
    for (let i = 0; i < 600; i++) {                          // engraved hatching
      ctx.strokeStyle = `rgba(30,28,26,${0.05 + r() * 0.08})`;
      const x = W * 0.12 + r() * W * 0.76, y = H * 0.1 + r() * H * 0.74;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y + 2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(60,50,40,.55)'; ctx.font = 'italic 14px Georgia, serif'; ctx.fillText('Yours affectionately, John Smith', W * 0.14, H * 0.93);
  }, [1, 1], 704]);
  // sawn cedar shingles, weathered silver-grey (today's roof: PHOTO 01, 05, 19)
  T.add('shinglesGrey', [768, 512, (ctx, W, H, seed) => {
    const r = rng(seed), courses = 4, ch = H / courses;
    ctx.fillStyle = '#2a2724'; ctx.fillRect(0, 0, W, H);
    for (let c = 0; c < courses; c++) {
      let x = -r() * 40;
      while (x < W) {
        const w = 26 + r() * 46, l = 52 + (r() - 0.5) * 14;
        for (const dx of [0, W, -W]) {
          ctx.fillStyle = `hsl(${30 + r() * 10},${7 + r() * 6}%,${l}%)`;
          ctx.fillRect(x + dx + 1.5, c * ch, w - 3, ch - 2);
          ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.fillRect(x + dx + 1.5, c * ch + ch - 7, w - 3, 7);
          ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(x + dx + 1.5, c * ch, w - 3, 3);
        }
        x += w;
      }
    }
    blotches(ctx, W, H, r, 40, 15, 60, 'rgba(40,40,36,A)', 0.05, 0.15);
    speckle(ctx, W, H, r, 14000, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.08)'], 1.5);
  }, [3, 2], 812]);
  T.add('asphalt', [512, 512, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#4b4b4c'; ctx.fillRect(0, 0, W, H);
    blotches(ctx, W, H, r, 40, 30, 120, 'rgba(30,30,32,A)', 0.08, 0.2);
    speckle(ctx, W, H, r, 30000, ['rgba(0,0,0,.25)', 'rgba(200,200,200,.18)'], 1.5);
  }, [12, 12], 807]);
  T.add('concrete', [512, 512, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#b9b5ad'; ctx.fillRect(0, 0, W, H);
    blotches(ctx, W, H, r, 40, 20, 100, 'rgba(90,88,80,A)', 0.05, 0.14);
    speckle(ctx, W, H, r, 20000, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.12)'], 1.5);
    ctx.fillStyle = 'rgba(70,68,62,.45)'; ctx.fillRect(0, 0, W, 3); ctx.fillRect(0, 0, 3, H);   // the joints, every 5 ft
  }, [5, 5], 808]);
  // the state historical marker No. 1477, a red disc behind its words (the Kentucky Historical Society; PHOTO 03-05)
  T.add('marker', [640, 512, (ctx, W, H) => {
    ctx.fillStyle = '#4b4d3e'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#6a6b58'; ctx.lineWidth = 10; ctx.strokeRect(8, 8, W - 16, H - 16);
    ctx.fillStyle = '#7e3a2c'; ctx.beginPath(); ctx.ellipse(W * 0.44, H * 0.5, W * 0.27, H * 0.31, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8b75c'; ctx.textAlign = 'center';
    for (const [f, s, y] of [['bold 50px Georgia, serif', 'HORSE HOLLOW CABIN', 82], ['30px Georgia, serif', 'Built before 1814', 144], ['30px Georgia, serif', 'by', 184],
      ['bold 34px Georgia, serif', 'ELDER "RACCOON" JOHN SMITH', 230], ['30px Georgia, serif', '1784 - 1868', 274], ['30px Georgia, serif', 'Associate of', 318],
      ['30px Georgia, serif', 'Alexander Campbell and Barton W. Stone', 362], ['30px Georgia, serif', 'in the establishment of', 406], ['30px Georgia, serif', 'the Christian Church in this area.', 450]]) {
      ctx.font = f; ctx.fillText(s, W / 2, y, W - 50);
    }
  }, [1, 1], 810]);
  // the church's name over its portico (PHOTO 02, 20)
  T.add('churchName', [1024, 96, (ctx, W, H) => {
    ctx.fillStyle = '#eceae4'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#2a2a2a'; ctx.textAlign = 'center'; ctx.font = 'bold 60px Georgia, serif'; ctx.fillText('FIRST CHRISTIAN CHURCH', W / 2, 68, W - 60);
  }, [1, 1], 813]);
  // the church's brick: brown, a little pink, in running courses (PHOTO 02, 03, 05)
  T.add('brickChurch', [768, 512, (ctx, W, H, seed) => {
    const r = rng(seed), rows = 16, cols = 8, bh = H / rows, bw = W / cols;
    ctx.fillStyle = '#a89c90'; ctx.fillRect(0, 0, W, H);
    for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) {
      const x = (i + (j % 2) / 2) * bw, c = i === -1 && !(j % 2) ? 'rgba(0,0,0,0)' : `hsl(${11 + r() * 11},${20 + r() * 12}%,${33 + r() * 16}%)`;
      ctx.fillStyle = c; ctx.fillRect(x + 2, j * bh + 2, bw - 4, bh - 4);
      if (i === -1 && j % 2) ctx.fillRect(x + W + 2, j * bh + 2, bw - 4, bh - 4);
    }
    speckle(ctx, W, H, r, 16000, ['rgba(0,0,0,.12)', 'rgba(255,240,225,.1)'], 1.6);
  }, [5.6, 3.6], 816]);
  // a spray of leaves on a transparent square, for the shrubs
  T.add('leafSpray', [256, 256, (ctx, W, H, seed) => {
    const r = rng(seed);
    for (let i = 0; i < 95; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * W * 0.4, l = 13 + r() * 13;
      ctx.save(); ctx.translate(W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d); ctx.rotate(r() * 6.28);
      const v = 120 + r() * 110; ctx.fillStyle = `rgb(${v * 0.82},${v},${v * 0.55})`;
      ctx.beginPath(); ctx.ellipse(0, 0, l, l * 0.42, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }, [1, 1], 814]);
}

export function materials2011(T) {
  const leaves = (color) => std({ map: T.leafSpray, alphaTest: 0.4, side: THREE.DoubleSide, color, roughness: 0.95 });
  return {
    // the cabin
    shingle: std({ map: T.shinglesGrey, color: 0xecd9bf, roughness: 0.95 }),
    shake: std({ map: T.shakes, color: 0xa8967e, roughness: 0.95 }),
    under: std({ map: T.boards, color: 0x8a7a66, roughness: 0.95 }),
    trim: std({ map: T.boardsGrey, color: 0xa08a6e, roughness: 0.9 }),
    drip: std({ color: 0x2c2b2a, roughness: 0.6, metalness: 0.3 }),
    board: std({ map: T.boardsGrey, color: 0x9a8c78, roughness: 0.9 }),
    boardIn: std({ map: T.boards, color: 0x8d7b66, roughness: 0.9 }),
    door: std({ map: T.boardsGrey, color: 0x8a745c, roughness: 0.9 }),
    timber: std({ map: T.timberDark, color: 0xb2a18a, roughness: 0.88 }),
    floorNew: std({ map: T.floorDark, color: 0x9a9284, roughness: 0.85 }),
    // its furnishings
    quiltOld: std({ map: T.quiltOld, roughness: 1, side: THREE.DoubleSide }),
    quiltCushion: std({ map: T.quiltCushion, roughness: 1 }),
    splint: std({ map: T.splint, roughness: 0.9 }),
    bentwood: std({ map: T.timber, color: new THREE.Color(2.3, 1.45, 0.72), roughness: 0.5 }),                       // the timber map brought up to light bentwood
    ragRug: std({ map: T.ragRug, roughness: 1 }),
    ragRug2: std({ map: T.ragRug2, roughness: 1 }),
    quiltPatch: std({ map: T.quiltPatch, roughness: 0.95 }),
    portrait: std({ map: T.portrait, roughness: 0.8 }),
    blanketRed: std({ color: 0x6a201e, roughness: 1 }),
    stoneware: std({ color: 0xe8e2d2, roughness: 0.35 }),
    herb: std({ color: 0x6e6040, roughness: 1 }),
    settle: std({ color: 0x545c4c, roughness: 0.8 }),                  // painted a grey green (PHOTO 12)
    candleWax: std({ color: 0xf2ede0, roughness: 0.6 }),
    clothGreen: std({ color: 0x45503e, roughness: 0.95 }),
    // the lot
    grass: std({ map: T.grass, roughness: 1 }),
    asphalt: std({ map: T.asphalt, color: 0xd6d6d6, roughness: 0.9 }),
    concrete: std({ map: T.concrete, color: 0xcfcac0, roughness: 0.9 }),
    walkDark: std({ map: T.concrete, color: 0x8a857c, roughness: 0.85 }),
    lineYellow: std({ color: 0xd9a83a, roughness: 0.7 }),
    brick: std({ map: T.brickChurch, color: 0xc4b4aa, roughness: 0.9 }),
    brickLow: std({ map: T.brickRed, color: 0x7a5c50, roughness: 0.9 }),
    whiteTrim: std({ color: 0xeceae4, roughness: 0.6 }),
    roofGrey: std({ map: T.shingles, color: 0x7a7470, roughness: 0.85 }),
    roofBrown: std({ map: T.shingles, color: 0x6e4a3c, roughness: 0.9 }),
    glassDark: std({ color: 0x3b4650, roughness: 0.15, metalness: 0.3 }),
    houseStone: std({ map: T.rubbleLime, color: 0xd8d2c6, roughness: 0.9 }),
    curbStone: std({ map: T.rubble, color: 0xe6e0d4, roughness: 0.9 }),
    markerSign: std({ map: T.marker, roughness: 0.6 }),
    markerBack: std({ color: 0x4b4d3e, roughness: 0.6 }),
    churchName: std({ map: T.churchName, roughness: 0.7 }),
    metal: std({ color: 0x9a9a98, roughness: 0.4, metalness: 0.5 }),
    railBlack: std({ color: 0x1e1e1e, roughness: 0.5, metalness: 0.4 }),
    shrub: std({ color: 0x2c3d20, roughness: 1 }),
    leavesGreen: leaves(0x6a8450), leavesGold: leaves(0xb4bc62),
    lily: std({ color: 0x4f7a3a, roughness: 0.9 }),
    mulch: std({ color: 0x5a4636, roughness: 1 }),
  };
}

// ------------------------------------------------------------------ the cabin's later parts
// G(name): the model's named geometry; walls: the log walls' frames; J: the joists
export function buildCabin2011(G, { D, walls }) {
  const { X0, X1, Z0, Z1, t, XI0, XI1, ZI0, ZI1 } = pen(D), J = D.joist, fd = D.fdoor, bd = D.bdoor, fw = D.fwin, bw = D.bwin;
  for (const x of J.xs) {                                 // the stairwell cuts the joists by the stair
    const trimmed = x > D.stair.x0 && x < D.stair.x1;
    G('joistsNew').box('timber', [x - J.w / 2, J.bottom, trimmed ? D.stair.z1 : Z0 - 0.15], [x + J.w / 2, J.top, Z1 + 0.15]);
  }
  G('joistsNew').box('timber', [D.stair.x0 - 0.2, J.bottom, D.stair.z1], [XI1, J.top, D.stair.z1 + 0.4]);   // header
  slab(G('floorNew'), { front: 'floorNew' }, PLAN, rect(XI0, XI1, ZI0, ZI1), { w0: -0.12, w1: 0, front: false, uv: (q) => [q[1], q[0]] });
  G('floorNew').box('floorNew', [fd.x - fd.half, -0.12, ZI1 - 0.02], [fd.x + fd.half, 0, Z1 + 0.05]);
  G('floorNew').box('floorNew', [bd.x - bd.half, -0.12, Z0 - 0.05], [bd.x + bd.half, 0, ZI0 + 0.02]);
  for (const [x, half, z0, z1] of [[fd.x, fd.half, ZI1, Z1 - 0.04], [bd.x, bd.half, Z0 + 0.04, ZI0]]) G('floorNew').box('trim', [x - half, D.base + 0.4, z0], [x + half, -0.12, z1]);   // the sills under the doors
  slab(G('hearthStone'), { front: 'stone' }, PLAN, rect(XI1 - 1.7, XI1 - 0.25, -2.5, 2.5), { w0: -0.1, w1: 0.035, front: false, uv: (q) => [q[0] * 0.8, q[1] * 0.8] });
  // ---------------- the loft: boards on the joists, the stairwell at the north-east (PHOTO 12, 14, 15, 16-18)
  {
    const S = D.stair;
    const xa = S.x0 - 0.2;                                // the stairwell is a notch in the north edge
    slab(G('loftFloor'), { front: 'boardIn', back: 'floorNew' }, PLAN,
      [[XI0 - 0.12, ZI0 - 0.12], [xa, ZI0 - 0.12], [xa, S.z1], [S.x1, S.z1], [S.x1, ZI0 - 0.12], [XI1 + 0.12, ZI0 - 0.12], [XI1 + 0.12, ZI1 + 0.12], [XI0 - 0.12, ZI1 + 0.12]],
      { w0: J.top, w1: D.loft, uv: (q) => [q[1], q[0]] });
  }
  // the stair: up the back wall toward the north-east corner, a closet under its top, a pole rail (PHOTO 12, 14, 15)
  {
    const S = D.stair, g = G('stair'), n = S.n, rise = D.loft / n, run = (S.x1 - S.x0) / (n - 1);
    for (let k = 0; k < n - 1; k++) {
      const x = S.x0 + k * run, y = (k + 1) * rise;
      g.box('board', [x, y - 0.1, S.z0], [x + run + 0.08, y, S.z1]);                 // tread
      g.box('board', [x - 0.04, y - rise, S.z0], [x + 0.04, y - 0.1, S.z1]);         // riser
    }
    g.beam('board', V(S.x0 - 0.2, 0.25, S.z1 + 0.06), V(S.x1 + 0.2, D.loft - 0.1, S.z1 + 0.06), 0.12, 0.9);  // stringer
    g.beam('rail', V(S.x0 + 0.3, 3.0, S.z1 + 0.25), V(S.x1 - 1.6, D.loft + 2.6, S.z1 + 0.25), 0.16, 0.16);                   // pole rail
    g.box('timber', [S.x0 + 0.15, 0, S.z1 + 0.15], [S.x0 + 0.4, 3.2, S.z1 + 0.4]);
    // the closet under the top of the stair, with its board door, and the post by the fireplace
    const cx0 = 6.4;
    slab(g, { front: 'boardIn' }, frameP(V(cx0, 0, S.z1 + 0.08), V(1, 0, 0), Y, V(0, 0, -1)), [[0, 0], [XI1 - cx0, 0], [XI1 - cx0, 6.45], [0, 4.2]],
      { holes: [rect(1.2, 2.9, 0.1, 4.0).reverse()], w0: 0, w1: 0.08 });
    g.box('door', [cx0 + 1.2, 0.1, S.z1], [cx0 + 2.9, 4.0, S.z1 + 0.06]);
    g.box('iron', [cx0 + 2.6, 2.0, S.z1 + 0.06], [cx0 + 2.75, 2.15, S.z1 + 0.12]);
    g.box('timber', [cx0 - 0.25, 0, S.z1 - 0.05], [cx0 + 0.05, J.bottom, S.z1 + 0.25]);
    // a rail round the stairwell upstairs, open at its east end where the stair comes up
    g.beam('rail', V(S.x0 - 0.2, D.loft + 2.6, S.z1 + 0.1), V(S.x1 - 2.4, D.loft + 2.6, S.z1 + 0.1), 0.14, 0.14);
    for (const x of [S.x0 - 0.1, S.x0 + 2.4, S.x1 - 2.4]) g.box('rail', [x - 0.07, D.loft, S.z1 + 0.03], [x + 0.07, D.loft + 2.65, S.z1 + 0.17]);
  }

  // board frames round the doors and windows (PHOTO 08, 09), a shutter open inside the front window and one
  // shut in the back window; the loft window in the west gable has a slatted shutter (PHOTO 16)
  {
    const g = G('framesNew');
    const frame = (w, u0, u1, v0, v1, sill = true) => {
      for (const [a, b] of [[u0 - 0.35, u0], [u1, u1 + 0.35]]) slab(g, { front: 'trim' }, w.P, rect(a, b, v0, v1 + 0.35), { w0: -0.08, w1: 0.02 });
      slab(g, { front: 'trim' }, w.P, rect(u0 - 0.35, u1 + 0.35, v1, v1 + 0.35), { w0: -0.08, w1: 0.02 });
      for (const [a, b] of [[u0 - 0.02, u0 + 0.08], [u1 - 0.08, u1 + 0.02]]) slab(g, { front: 'trim' }, w.P, rect(a, b, v0, v1), { w0: 0, w1: t });
      slab(g, { front: 'trim' }, w.P, rect(u0, u1, v1 - 0.08, v1 + 0.02), { w0: 0, w1: t });
      if (sill) slab(g, { front: 'trim' }, w.P, rect(u0 - 0.1, u1 + 0.1, v0 - 0.08, v0 + 0.02), { w0: -0.15, w1: t });
    };
    frame(walls.front, fd.x - fd.half - X0, fd.x + fd.half - X0, 0, fd.top, false);
    frame(walls.front, fw.x - fw.half - X0, fw.x + fw.half - X0, fw.v0, fw.v1);
    frame(walls.back, X1 - bd.x - bd.half, X1 - bd.x + bd.half, 0, bd.top, false);
    frame(walls.back, X1 - bw.x - bw.half, X1 - bw.x + bw.half, bw.v0, bw.v1);
    // the front window's shutter, hung inside on the east jamb and standing open against the wall
    const sw = 2 * fw.half - 0.1;
    g.box('door', [fw.x + fw.half - 0.05, fw.v0 + 0.05, ZI1 - sw - 0.05], [fw.x + fw.half + 0.07, fw.v1 - 0.05, ZI1 - 0.05]);
    // the back window's, shut, with the light through its cracks
    const bw0 = X1 - bw.x - bw.half;
    for (let i = 0; i < 4; i++) slab(g, { front: 'door' }, walls.back.P, rect(bw0 + 0.05 + i * (2 * bw.half - 0.1) / 4, bw0 + 0.05 + (i + 1) * (2 * bw.half - 0.1) / 4 - 0.04, bw.v0 + 0.05, bw.v1 - 0.05), { w0: t - 0.12, w1: t - 0.02 });
  }
  buildRoof(G, D);
  buildPorch(G, D, seeded(2011));
}

export function buildRoof(G, D) {
  const { X0, X1, Z0, Z1 } = pen(D), topNew = topOf(D);
  const r = G('roofNew'), ra = G('raftersNew'), ga = G('gablesNew'), x0 = X0 - 0.55, x1 = X1 + 0.3, th = 0.12;   // the stack stands clear at the east
  const zB = Z0 - 1.0, zP = D.porch.eave || 15.0;
  const plane = (za, zb) => {                       // a roof face from za up/down to zb (top surface topNew)
    const n = new THREE.Vector3(0, zb - za, -(topNew(zb) - topNew(za))).normalize();
    if (n.y < 0) n.negate();
    const A0 = V(x0, topNew(za), za), A1 = V(x1, topNew(za), za), B1 = V(x1, topNew(zb), zb), B0 = V(x0, topNew(zb), zb);
    const L = Math.hypot(zb - za, topNew(zb) - topNew(za));
    r.quad('shingle', [A0, A1, B1, B0], [[x0, 0], [x1, 0], [x1, L], [x0, L]], n);
    const d = n.clone().multiplyScalar(-th);
    r.quad('under', [A0.clone().add(d), A1.clone().add(d), B1.clone().add(d), B0.clone().add(d)], [[x0, 0], [x1, 0], [x1, L], [x0, L]], n.clone().negate());
    for (const x of [x0, x1]) r.quad('trim', [V(x, topNew(za), za), V(x, topNew(zb), zb), V(x, topNew(zb), zb).add(d), V(x, topNew(za), za).add(d)], [[0, 0], [L, 0], [L, th], [0, th]], V(Math.sign(x), 0, 0));
  };
  plane(zB, 0); plane(0, Z1); plane(Z1, zP);
  // the eaves' edges and the dark drip edge (PHOTO 08, 09)
  for (const z of [zB, zP]) {
    const y = topNew(z);
    r.box('drip', [x0, y - 0.45, z - (z < 0 ? 0.08 : 0)], [x1, y + 0.02, z + (z > 0 ? 0.08 : 0)]);
  }
  for (const x of [x0, x1]) {
    r.beam('drip', V(x, topNew(zB), zB), V(x, topNew(0), 0), 0.08, 0.3);
    r.beam('drip', V(x, topNew(0), 0), V(x, topNew(Z1), Z1), 0.08, 0.3);
    r.beam('drip', V(x, topNew(Z1), Z1), V(x, topNew(zP), zP), 0.08, 0.3);
  }
  G('ridgeNew').box('shingle', [x0, topNew(0) - 0.05, -0.35], [x1, topNew(0) + 0.12, 0.35]);
  // a dark gutter along the back eave, with a downspout at each corner (PHOTO 08, 09); not in 2026
  if (!D.porch.eave) {
    const yg = topNew(zB) - 0.1;
    r.box('drip', [x0, yg - 0.38, zB - 0.42], [x1, yg - 0.05, zB - 0.06]);
    for (const x of [x0 + 0.35, x1 - 0.35]) {
      r.box('drip', [x - 0.13, D.grade + 0.45, zB - 0.38], [x + 0.13, yg - 0.3, zB - 0.16]);
      r.box('drip', [x - 0.13, D.grade + 0.05, zB - 1.4], [x + 0.13, D.grade + 0.45, zB - 0.16]);   // the elbow and shoe
    }
  }
  // boards closing the eaves between the top logs and the roof, front and back (PHOTO 08, 09)
  for (const [z, s] of [[Z0, 1], [Z1, -1]]) ra.box('trim', [X0 - 0.1, D.plate - 0.05, Math.min(z + s * 0.06, z + s * 0.2)], [X1 + 0.1, topNew(z) - th, Math.max(z + s * 0.06, z + s * 0.2)]);
  // rafters: hewn, about 2 ft 3 in. apart, seen in the loft and under the porch
  for (let x = X0 + 0.5; x <= X1 - 0.4; x += 2.27) {
    ra.beam('timber', V(x, topNew(zB) - th - 0.22, zB + 0.2), V(x, topNew(0) - th - 0.22, 0), 0.32, 0.42, { up: V(0, 1, 0) });
    ra.beam('timber', V(x, topNew(0) - th - 0.22, 0), V(x, topNew(Z1) - th - 0.22, Z1), 0.32, 0.42);
    ra.beam('timber', V(x, topNew(Z1) - th - 0.2, Z1), V(x, topNew(zP) - th - 0.2, zP - 0.1), 0.28, 0.38);
  }
  // the gables: framed above the gable logs, riven shakes outside, boards inside; the loft window in the west one
  const lw = D.lwin;
  for (const [x, s] of [[X0, -1], [X1, 1]]) {
    const yTop = (z) => topNew(z) - th - 0.02;
    const pts = [[Z0 - 0.05, D.gableTop - 0.05], [Z1 + 0.05, D.gableTop - 0.05], [Z1 + 0.05, yTop(Z1 + 0.05)], [0, yTop(0)], [Z0 - 0.05, yTop(Z0 - 0.05)]];
    const P = frameP(V(x + s * 0.06, 0, 0), V(0, 0, 1), Y, V(-s, 0, 0));
    const holes = s < 0 ? [rect(-lw.half, lw.half, lw.v0, lw.v1).reverse()] : [];
    slab(ga, { front: 'shake', back: 'boardIn', side: 'trim' }, P, s < 0 ? pts.slice().reverse() : pts, { holes: s < 0 ? holes : [], w0: 0, w1: 0.55 });
    // the porch's end above its beam
    const zq = D.porch.z1 + 0.2, Pq = frameP(V(s < 0 ? D.porch.x0 : D.porch.x1, 0, 0), V(0, 0, 1), Y, V(-s, 0, 0));
    const q = [[Z1, D.porch.beamTop], [zq, D.porch.beamTop], [zq, yTop(zq)], [Z1, yTop(Z1)]];
    slab(ga, { front: 'shake', back: 'under', side: 'trim' }, Pq, s < 0 ? q.slice().reverse() : q, { w0: 0, w1: 0.1 });
  }
  // the loft window: board frame and a slatted shutter (PHOTO 16, 17)
  const Pw = frameP(V(X0 - 0.12, 0, 0), V(0, 0, 1), Y, V(1, 0, 0));
  for (const [a, b] of [[-lw.half - 0.3, -lw.half], [lw.half, lw.half + 0.3]]) slab(ga, { front: 'trim' }, Pw, rect(a, b, lw.v0 - 0.3, lw.v1 + 0.3), { w0: -0.06, w1: 0.62 });
  for (const [a, b] of [[lw.v0 - 0.3, lw.v0], [lw.v1, lw.v1 + 0.3]]) slab(ga, { front: 'trim' }, Pw, rect(-lw.half, lw.half, a, b), { w0: -0.06, w1: 0.62 });
  for (let k = 0; k < 6; k++) slab(ga, { front: 'door' }, Pw, rect(-lw.half + k * 2 * lw.half / 6 + 0.03, -lw.half + (k + 1) * 2 * lw.half / 6 - 0.06, lw.v0, lw.v1), { w0: 0.5, w1: 0.56 });
}

function buildPorch(G, D, rand) {
  const { Z1 } = pen(D);
  const g = G('porch'), P = D.porch;
  g.box('found', [P.x0 - 0.2, D.grade - 0.3, Z1 + 0.05], [P.x1 + 0.2, P.floor - 0.35, P.z1 + 0.6]);      // stone curb and fill
  for (let x = P.x0, k = 0; x < P.x1 - 0.05; x += 0.55, k++) g.box('board', [x + 0.02, P.floor - 0.12, Z1 + 0.02], [Math.min(P.x1, x + 0.53), P.floor, P.z1 + 0.5]);
  for (const z of [Z1 + 1.5, (Z1 + P.z1) / 2 + 0.5, P.z1 - 0.2]) g.box('timber', [P.x0, P.floor - 0.42, z - 0.2], [P.x1, P.floor - 0.12, z + 0.2]);
  for (const x of P.posts) g.box('timber', [x - 0.24, P.floor, P.z1 - 0.24], [x + 0.24, P.beamTop - 0.5, P.z1 + 0.24]);
  g.box('timber', [P.x0 - 0.2, P.beamTop - 0.55, P.z1 - 0.25], [P.x1 + 0.1, P.beamTop, P.z1 + 0.25]);
  // rails: poles in the outer bays at about 2 ft 6 in., a short post at the middle of each; the ends
  const [p0, p1, p2, p3] = P.posts, yr = P.floor + 2.5;
  g.beam('rail', V(p0, yr, P.z1), V(p1, yr, P.z1), 0.32, 0.3, { uvOff: [rand() * 4, 0] });
  g.beam('rail', V(p2, yr - 0.15, P.z1), V(p3, yr - 0.15, P.z1), 0.32, 0.3, { uvOff: [rand() * 4, 0] });
  g.box('rail', [(p2 + p3) / 2 - 0.2, P.floor, P.z1 - 0.2], [(p2 + p3) / 2 + 0.2, yr - 0.3, P.z1 + 0.2]);
  g.box('rail', [(p0 + p1) / 2 - 0.2, P.floor, P.z1 - 0.2], [(p0 + p1) / 2 + 0.2, yr - 0.15, P.z1 + 0.2]);
  for (const [x, s] of [[p0, -1], [p3, 1]]) {
    g.beam('rail', V(x, yr, P.z1), V(x - s * 0.25, yr, Z1 + 0.9), 0.3, 0.28);
    g.addBuffer('rail', new THREE.CylinderGeometry(0.42, 0.46, 3.0, 9), new THREE.Matrix4().makeTranslation(x - s * 0.25, P.floor + 1.5, Z1 + 0.9));
  }
  // the porch roof is part of roofNew; G('porchRoof') holds the beam-top plate under the rafters' feet
  G('porchRoof').box('timber', [P.x0 - 0.2, P.beamTop, P.z1 - 0.2], [P.x1 + 0.1, P.beamTop + 0.15, P.z1 + 0.2]);
}

// the bentwood rocker of PHOTO 12: long blades, sides bent in one sweep from the seat to a rolled top, scrolled arms on turned
// posts, a woven seat with a patchwork cushion, and the old quilt laid over the back, hanging behind
function rocker(f) {
  const k = 'bentwood', side = [[0.62, 1.42], [0.1, 1.3], [-0.42, 1.34], [-0.72, 1.7], [-0.92, 2.3], [-1.12, 2.95], [-1.36, 3.42], [-1.62, 3.62], [-1.86, 3.55]];
  const run = (pts, x, w, h) => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), e = 0.03 / L; f.beam(k, [x, a[1] - (b[1] - a[1]) * e, a[0] - (b[0] - a[0]) * e], [x, b[1] + (b[1] - a[1]) * e, b[0] + (b[0] - a[0]) * e], w, h); } };
  const blade = Array.from({ length: 11 }, (_, i) => { const z = -2.0 + i * 0.34; return [z, 0.07 + 0.075 * (z + 0.2) * (z + 0.2)]; });
  const arm = [[-0.86, 2.2], [-0.4, 2.06], [0.15, 2.1], [0.55, 2.2], [0.74, 2.16], [0.78, 2.04]];
  for (const s of [-1, 1]) {
    run(side, s * 0.8, 0.12, 0.17); run(blade, s * 0.8, 0.12, 0.13); run(arm, s * 0.9, 0.2, 0.09);
    f.beam(k, [s * 0.8, 0.28, -0.75], [s * 0.8, 1.36, -0.42], 0.12, 0.16);
    f.lathe(k, [[0.05, 0], [0.075, 0.2], [0.05, 0.42], [0.08, 0.62], [0.05, 0.8], [0.075, 1.0], [0.05, 1.25], [0.07, 1.5], [0.05, 1.88]], s * 0.84, 0.18, 0.5, 10);
  }
  for (const [z, y] of [[0.5, 0.6], [-0.62, 0.62], [0.6, 1.4], [-0.42, 1.34], [-1.0, 2.6], [-1.66, 3.6]]) f.beam(k, [-0.8, y, z], [0.8, y, z], 0.08, 0.1);
  f.box('splint', [-0.74, 1.33, -0.4], [0.74, 1.42, 0.58]);
  // cloth: a strip along a line of [z, y] points, w wide, sagging a little between the sides
  const cloth = (key, line, w, sag) => {
    const n = 14, p = [], uv = [], idx = [];
    let L = 0;
    line.forEach(([z, y], i) => {
      if (i) L += Math.hypot(z - line[i - 1][0], y - line[i - 1][1]);
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nz = (b[1] - a[1]) / d, ny = -(b[0] - a[0]) / d;
      for (let j = 0; j <= n; j++) { const t = j / n * 2 - 1, o = sag(t, L, i / (line.length - 1)); p.push(t * w / 2 * (1 + 0.02 * Math.sin(L * 5)), y + ny * o, z + nz * o); uv.push(t * w / 2, L); }
    });
    for (let i = 0; i < line.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j; idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    f.geo(key, g);
  };
  const fine = (pts, m = 5) => new THREE.SplineCurve(pts.map(([a, b]) => new THREE.Vector2(a, b))).getPoints((pts.length - 1) * m).map((q) => [q.x, q.y]);
  // from just over the seat up the back, over the roll, and down behind
  cloth('quiltOld', fine([[-0.5, 1.72], [-0.63, 1.86], [-0.82, 2.35], [-1.02, 2.98], [-1.28, 3.5], [-1.6, 3.76], [-1.92, 3.68], [-2.05, 3.3], [-2.04, 2.8], [-2.0, 2.35]]), 1.72,
    (t, L, e) => -0.05 * (1 - t * t) * (e < 0.55 ? 1 : 0.2) + (e > 0.6 ? 0.045 * Math.sin(t * 9) * (e - 0.6) * 2.5 : 0.008 * Math.sin(L * 9 + t * 4)));
  const pad = new THREE.SphereGeometry(1, 24, 12), q = pad.attributes.position, uv = pad.attributes.uv;                       // squarish, its patches in rows
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), m = Math.max(Math.abs(x), Math.abs(z)) || 1, k = 0.35 + 0.65 * Math.hypot(x, z) / m; q.setX(i, x * k); q.setZ(i, z * k); uv.setXY(i, x * k * 0.65, z * k * 0.5); }
  pad.computeVertexNormals();
  f.geo('quiltCushion', pad.scale(0.68, 0.12, 0.5).translate(0, 1.54, 0.08));
}

// ------------------------------------------------------------------ the furnishings of 2011 (PHOTO 11-18)
// The pieces are generic shapes (../furniture.js), of the kinds photographed, not copies. geo(name): the furniture's sets
export function furnish2011(geo, D) {
  const { XI0, ZI0, ZI1 } = pen(D), LOFT = D.loft, rand = seeded(76);
  const at = (g, x, y, z, face) => place(g, x, y, z, face);
  // ---------------- the room below (PHOTO 12-15)
  {
    const g = geo('2011');
    table.wheel(at(g, -8.0, 0, 5.4, 'e'), { key: 'fuOak' });
    const wt = at(g, -8.7, 0, 0.6, 'e');
    table.work(wt, { L: 3.0, Wd: 1.9, H: 2.5, key: 'fuPine' });
    wt.lathe('fuWalnut', [[0.01, 0], [0.4, 0.04], [0.55, 0.25], [0.5, 0.27]], 0.3, 2.5, 0.1, 14);        // wooden bowl
    misc.candle(at(g, -8.4, 0, 1.6, 'e'), { y: 2.5 });
    // Smith's portrait on the west wall, a lamp on a little shelf beside it, two axes hung beyond (PHOTO 13, 14)
    const pf = at(g, XI0 + 0.02, 0, -0.6, 'e');
    pf.box('fuFrame', [-0.8, 4.05, 0], [0.8, 6.15, 0.1]);
    pf.geo('portrait', new THREE.PlaneGeometry(1.4, 1.9).translate(0, 5.1, 0.105));
    g.box('fuPine', [XI0, 4.0, -2.75], [XI0 + 0.55, 4.08, -2.15]);
    misc.lamp(at(g, XI0 + 0.28, 0, -2.45, 'e'), { y: 4.08 });
    for (const z of [-3.8, -4.4]) {
      g.beam('fuOak', V(XI0 + 0.08, 3.5, z), V(XI0 + 0.08, 6.3, z + 0.05), 0.1, 0.1);
      g.box('fuIron', [XI0 + 0.03, 6.0, z - 0.1], [XI0 + 0.13, 6.4, z + 0.45]);
    }
    // the drop-leaf table under a patterned cloth by the back window, a lamp and a pitcher on it
    const dt = at(g, -6.8, 0, -5.0, 's');
    table.work(dt, { L: 4.4, Wd: 2.6, H: 2.45, key: 'fuWalnut' });
    dt.box('clothGreen', [-2.4, 1.85, -1.5], [2.4, 2.47, 1.5]);                  // a dark green cloth (PHOTO 13)
    misc.lamp(at(g, -7.8, 0, -5.4, 's'), { y: 2.47 });
    at(g, -6.0, 0, -4.9, 's').lathe('fuChina', [[0.18, 0], [0.26, 0.25], [0.23, 0.6], [0.14, 0.85], [0.2, 1.0], [0.18, 1.02]], 0, 2.47, 0, 12);
    chair.ladder(at(g, -6.4, 0, -2.9, 'n'), { key: 'fuOak', seat: 'splint' });
    // by the hearth: the rocker with its quilt, ladder-back chairs, the settle under the front window
    rocker(at(g, 5.3, 0, -2.8, 0.7));
    chair.ladder(at(g, 5.8, 0, 1.6, 'w'), { key: 'fuOak', seat: 'splint' });
    chair.ladder(at(g, 7.3, 0, 4.4, -2.2), { key: 'fuOak', seat: 'splint' });
    const se = at(g, 6.0, 0, ZI1 - 0.8, 'n');
    se.box('settle', [-2.7, 1.3, -0.6], [2.7, 1.45, 0.65]).box('settle', [-2.7, 1.45, -0.75], [2.7, 3.4, -0.6]);
    for (const x of [-2.75, 2.65]) se.box('settle', [x, 0, -0.75], [x + 0.1, 2.3, 0.65]);
    se.box('settle', [-2.6, 1.45, -0.6], [2.6, 1.68, 0.6]).box('settle', [-2.6, 1.68, -0.6], [2.6, 2.9, -0.45]);
    misc.rug(at(g, 7.6, 0, 0, 'e'), { sx: 4.6, sz: 2.8, key: 'ragRug' });
    // the woodpile by the hearth, andirons, the candles on the mantel, herbs drying from a joist, a stoneware churn
    for (let k = 0; k < 9; k++) {
      const z = -3.9 + (k % 3) * 0.42, y = 0.2 + Math.floor(k / 3) * 0.38;
      g.beam('pole', V(8.0 + rand() * 0.15, y, z + rand() * 0.06), V(9.4 + rand() * 0.15, y, z), 0.36, 0.34, { uvOff: [k * 1.3, 0] });
    }
    for (const s of [-1, 1]) {
      g.box('fuIron', [10.0, 0, s * 0.8 - 0.05], [11.2, 0.12, s * 0.8 + 0.05]);
      g.box('fuIron', [9.95, 0, s * 0.8 - 0.06], [10.1, 0.7, s * 0.8 + 0.06]);
    }
    g.beam('fuIron', V(9.25, 0, 2.3), V(9.35, 3.0, 2.45), 0.06, 0.06);
    g.beam('fuIron', V(9.25, 0, 2.55), V(9.35, 3.0, 2.6), 0.06, 0.06);
    for (let k = 0; k < 8; k++) g.addBuffer('candleWax', new THREE.CylinderGeometry(0.09, 0.09, 0.2 + (k % 3) * 0.08, 8), new THREE.Matrix4().makeTranslation(9.1, 5.26 + (k % 3) * 0.04, -3.0 + k * 0.86));
    for (const z of [-1.2, 0.4, 2.0]) for (let k = 0; k < 16; k++) {                                 // herbs hung head down to dry
      const a = k * 2.4, o = 0.08 + (k % 4) * 0.07, y = D.joist.bottom, m = V(6.3 + Math.cos(a) * o * 0.4, y - 0.42, z + Math.sin(a) * o * 0.4);
      g.beam('herb', V(6.3, y + 0.05, z), m, 0.025, 0.025); g.beam('herb', m, V(6.3 + Math.cos(a) * o, y - 0.75 - rand() * 0.25, z + Math.sin(a) * o), 0.09, 0.07);
    }
    g.addBuffer('stoneware', new THREE.LatheGeometry([[0.01, 0], [0.55, 0.02], [0.6, 0.6], [0.55, 1.6], [0.4, 1.75], [0.42, 1.8]].map(([r, y]) => new THREE.Vector2(r, y)), 16), new THREE.Matrix4().makeTranslation(-3.4, 0, ZI0 + 0.7));   // clear of the back door's swing
  }
  // ---------------- the loft (PHOTO 16-18)
  {
    const g = geo('2011 loft');
    const b = at(g, XI0 + 3.25, LOFT, 0, 'e');
    bed.rope(b, { Wd: 4.4, L: 6.3, key: 'fuWalnut', cover: 'quiltPatch' });
    b.box('blanketRed', [-2.02, 0.95, 3.3], [2.02, 2.34, 3.4]).box('blanketRed', [-2.02, 2.26, 3.02], [2.02, 2.36, 3.34]);   // over the footboard
    table.washstand(at(g, XI0 + 0.85, LOFT, 3.6, 'e'), { key: 'fuCherry' });
    table.cradle(at(g, -8.5, LOFT, -4.2, 's'), { key: 'fuPine' });
    misc.rug(at(g, -4.4, LOFT, 3.0, 's'), { sx: 3.2, sz: 2.0, key: 'ragRug2' });
    misc.rug(at(g, -2.0, LOFT, 0, 'e'), { sx: 4.0, sz: 2.4, key: 'ragRug2' });
    misc.rugOval(at(g, 0.8, LOFT, 0.2, 's'), { rx: 1.8, rz: 1.3, key: 'fuBraid' });
    for (const z of [0.9, -0.3]) at(g, -2.8, LOFT, z, 's').lathe('fuChina', [[0.01, 0], [0.32, 0.02], [0.36, 0.25], [0.3, 0.38], [0.34, 0.42]], 0, 0, 0, 14);
    const qr = at(g, 1.8, LOFT, -2.6, 's');                          // a quilt over a rack
    for (const x of [-1.3, 1.3]) qr.box('fuPine', [x - 0.06, 0, -0.06], [x + 0.06, 3.0, 0.06]).box('fuPine', [x - 0.06, 0, -0.4], [x + 0.06, 0.1, 0.4]);
    qr.box('fuPine', [-1.35, 2.9, -0.05], [1.35, 3.0, 0.05]).box('fuCoverlet', [-1.25, 1.2, -0.12], [1.25, 3.05, 0.12]);
    g.box('fuPine', [-2.0, LOFT + 1.4, ZI1 - 0.6], [4.0, LOFT + 1.48, ZI1]);                         // a shelf of jars
    for (let x = -1.7; x < 3.8; x += 0.55) g.addBuffer('stoneware', new THREE.CylinderGeometry(0.17, 0.2, 0.45, 10), new THREE.Matrix4().makeTranslation(x, LOFT + 1.7, ZI1 - 0.3));
  }
}

// a white-framed window on a wall facing (nx, nz), its sill at y; arched: a half round over it
export function windowOn(g, x, y, z, w, h, nx, nz, { arched = false, frame = 'whiteTrim' } = {}) {
  const P = frameP(V(x, 0, z), nz ? V(nz, 0, 0) : V(0, 0, -nx), Y, V(-nx, 0, -nz));
  const shape = (k) => { const a = w / 2 + k, p = [[-a, y - k], [a, y - k], [a, y + h + (arched ? 0 : k)]];
    if (arched) for (let i = 1; i < 12; i++) p.push([Math.cos(i * Math.PI / 12) * a, y + h + Math.sin(i * Math.PI / 12) * a]);
    p.push([-a, y + h + (arched ? 0 : k)]); return p; };
  slab(g, { front: frame }, P, shape(0.4), { w0: -0.18, w1: 0 });
  slab(g, { front: 'glassDark' }, P, shape(0), { w0: -0.42, w1: -0.18 });
  slab(g, { front: frame }, P, rect(-w / 2, w / 2, y + h / 2 - 0.12, y + h / 2 + 0.12), { w0: -0.6, w1: -0.42 });
}
// a hipped or gabled slope from an eave line to a ridge line
export function slope(g, key, a, b, c, d) {
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize(); if (n.y < 0) n.negate();
  const L = a.distanceTo(b), Hh = a.distanceTo(d);
  g.quad(key, [a, b, c, d], [[0, 0], [L, 0], [L, Hh], [0, Hh]], n); g.quad(key, [a, b, c, d], [[0, 0], [L, 0], [L, Hh], [0, Hh]], n.clone().negate());
}
// ------------------------------------------------------------------ the church's lot on Michigan Avenue
// a box whose sides keep their stones level (Geo.box runs the texture along each face's longer edge)
export function levelBox(g, key, [x0, y0, z0], [x1, y1, z1]) {
  let u = x0 + z0;
  for (const [ax, az, bx, bz, n] of [[x0, z1, x1, z1, V(0, 0, 1)], [x1, z1, x1, z0, V(1, 0, 0)], [x1, z0, x0, z0, V(0, 0, -1)], [x0, z0, x0, z1, V(-1, 0, 0)]]) {
    const L = Math.hypot(bx - ax, bz - az);
    g.quad(key, [V(ax, y0, az), V(bx, y0, bz), V(bx, y1, bz), V(ax, y1, az)], [[u, y0], [u + L, y0], [u + L, y1], [u, y1]], n);
    u += L;
  }
  g.quad(key, [V(x0, y1, z0), V(x1, y1, z0), V(x1, y1, z1), V(x0, y1, z1)], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], Y);
}
const YARD = -0.9, UP = 2.7;                            // the yard, and the rise from it to the sidewalk: six risers (PHOTO 10, 19)
const ST = { bank0: 19.6, bank1: 27, walk0: 28, walk1: 33, road0: 33.5, road1: 63.5, far0: 64, far1: 69 };
const SX0 = -3.4, SX1 = 1.8, STEP0 = 20.4;               // the steps, before the porch's middle bay
const TOP = YARD + UP;                                  // the lawn at the sidewalk
export function lotY(x, z) {
  let y;
  if (z < ST.walk0) {
    const front = smooth(ST.bank0, ST.bank1, z), east = smooth(18, 27, x);      // up to the street; up to the church's lawn
    const west = smooth(20, 30, -x) * (1 - 0.75 * smooth(0, 30, -z));              // the drive and the stone house, falling to the back
    y = YARD + UP * Math.max(front, east, west);
    if (x >= SX0 && x <= SX1 && z > ST.bank0) y -= 1.4;                            // under the steps
  } else if (z < ST.road0) y = TOP;
  else if (z <= ST.road1) y = TOP - 0.6;
  else y = TOP + Math.max(0, z - ST.far1) * 0.004;
  // the wooded hills round the town, far off (PHOTO 01)
  return y + 70 * smooth(420, 1000, Math.hypot(x, z)) * (1 + 0.3 * Math.sin(Math.atan2(z, x) * 3 + 1));
}

// the ground on a grid of uneven lines: close together about the cabin, with a line at every edge, wide apart far off
function lotGround(M) {
  const lines = (a, b, step, edges) => {
    const s = new Set(edges);
    for (let v = a; v <= b; v += step) if (!edges.some((e) => Math.abs(e - v) < 0.6)) s.add(v);
    for (let d = 40; d < 1100; d += 44) { s.add(a - d); s.add(b + d); }
    return [...s].sort((p, q) => p - q);
  };
  const xs = lines(-66, 124, 2, [SX0 - 0.35, SX0, SX1, SX1 + 0.35, 18.5]);
  const zs = lines(-66, 76, 2, [ST.bank0, ST.bank0 + 0.02, 27.9, ST.walk0, ST.walk1, ST.road0, ST.road0 + 0.02, ST.road1, ST.road1 + 0.02, ST.far1]);
  const pos = [], uv = [], idx = [], n = xs.length;
  for (const z of zs) for (const x of xs) { pos.push(x, lotY(x, z), z); uv.push(x, -z); }
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, M.grass);
  m.name = 'ground (Monticello)';
  m.receiveShadow = true;
  return m;
}

// marker 1477 at (mx, mz), its two faces to the traffic, turned by a
export function markerSign(g, mx, y0, mz, a) {
  g.addBuffer('metal', new THREE.CylinderGeometry(0.15, 0.17, 4.6, 12), new THREE.Matrix4().makeTranslation(mx, y0 + 2.1, mz));
  for (const s of [-1, 1]) {
    const n = V(s * Math.cos(a), 0, s * Math.sin(a)), u = V(n.z, 0, -n.x);                 // u runs to the reader's right
    const P = frameP(V(mx, y0 + 4.2, mz).addScaledVector(n, 0.09), u, Y, n.clone().negate());
    slab(g, { front: 'markerSign', side: 'markerBack' }, P, rect(-1.75, 1.75, 0, 2.6), { w0: 0, w1: 0.09, uv: (q) => [(q[0] + 1.75) / 3.5, q[1] / 2.6] });
    slab(g, { front: 'markerBack' }, P, [[-0.95, 2.6], [0.95, 2.6], [0.5, 2.95], [-0.5, 2.95]], { w0: 0, w1: 0.09 });
    const disc = (r, key, d) => g.addBuffer(key, new THREE.CircleGeometry(r, 28).applyMatrix4(new THREE.Matrix4().makeBasis(u, Y, n)), new THREE.Matrix4().makeTranslation(mx + n.x * d, y0 + 7.3, mz + n.z * d));
    disc(0.52, 'markerBack', 0.1); disc(0.45, 'lineYellow', 0.11); disc(0.4, 'markerBack', 0.12); disc(0.28, 'lineYellow', 0.13); disc(0.23, 'markerBack', 0.14);
  }
}
// the church, a mesh of its own (the 2026 view sets it across the street)
let CHURCH = null;
export function churchMesh(M) {
  if (CHURCH && CHURCH.material[0] === M.brick) return CHURCH;
  const g = new Geo(), win = (...a) => windowOn(g, ...a), slopeOn = (...a) => slope(g, ...a);
  // First Christian Church: two storeys of brick, white bands, a hipped roof with an eight-sided dome, and a portico of
  // four columns with its name (PHOTO 01, 02, 20). Placed by the sight lines of photograph 01
  const cx0 = 46, cx1 = 104, cz0 = -30, cz1 = 16, top = 29, cx = 75, cz = -7;
  g.box('brick', [cx0, 0, cz0], [cx1, top, cz1]);
  g.box('whiteTrim', [cx0 - 0.25, 14.6, cz0 - 0.25], [cx1 + 0.25, 15.3, cz1 + 0.25]);
  g.box('whiteTrim', [cx0 - 0.4, top - 2.2, cz0 - 0.4], [cx1 + 0.4, top, cz1 + 0.4]);
  g.box('whiteTrim', [cx0 - 1.8, top, cz0 - 1.8], [cx1 + 1.8, top + 0.7, cz1 + 1.8]);
  { const e = 1.8, y0 = top + 0.7, y1 = top + 7, i = 15, A = [[cx0 - e, cz0 - e], [cx1 + e, cz0 - e], [cx1 + e, cz1 + e], [cx0 - e, cz1 + e]], B = [[cx0 + i, cz0 + i], [cx1 - i, cz0 + i], [cx1 - i, cz1 - i], [cx0 + i, cz1 - i]];
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; slopeOn('roofGrey', V(A[k][0], y0, A[k][1]), V(A[j][0], y0, A[j][1]), V(B[j][0], y1, B[j][1]), V(B[k][0], y1, B[k][1])); }
    const at = (y) => new THREE.Matrix4().makeTranslation(cx, y, cz);
    g.addBuffer('glassDark', new THREE.CylinderGeometry(14, 14, 4, 8).rotateY(Math.PI / 8), at(y0 + 7));
    g.addBuffer('whiteTrim', new THREE.CylinderGeometry(15.2, 14.6, 1.1, 8).rotateY(Math.PI / 8), at(y0 + 9.4));
    g.addBuffer('roofGrey', new THREE.SphereGeometry(14.4, 8, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateY(Math.PI / 8).scale(1, 0.72, 1), at(y0 + 9.9));
    g.addBuffer('whiteTrim', new THREE.CylinderGeometry(3.3, 3.8, 1.2, 8).rotateY(Math.PI / 8), at(y0 + 20.2)); }
  for (const z of [-24, -13, -2, 9]) { win(cx0, 5, z, 3.6, 7.6, -1, 0); win(cx0, 18, z, 3.6, 6.2, -1, 0); win(cx1, 5, z, 3.6, 7.6, 1, 0); win(cx1, 18, z, 3.6, 6.2, 1, 0); }
  for (const x of [54, 96]) { win(x, 4.4, cz1, 6.2, 5.6, 0, 1, { arched: true }); win(x, 18, cz1, 5.6, 6.2, 0, 1); }
  { const zf = cz1 + 8, y0 = TOP + 0.9;
    g.box('concrete', [cx - 14, 0, cz1], [cx + 14, y0, zf + 1.2]); g.box('concrete', [cx - 14, 0, zf + 1.2], [cx + 14, TOP + 0.45, zf + 2.4]);
    for (const x of [-11.5, -4.2, 4.2, 11.5]) {
      g.addBuffer('whiteTrim', new THREE.CylinderGeometry(0.95, 1.12, 20.6, 18), new THREE.Matrix4().makeTranslation(cx + x, y0 + 10.9, zf - 0.6));
      g.box('whiteTrim', [cx + x - 1.4, y0, zf - 2], [cx + x + 1.4, y0 + 0.6, zf + 0.8]); g.box('whiteTrim', [cx + x - 1.5, y0 + 21.2, zf - 1.9], [cx + x + 1.5, y0 + 22.2, zf + 0.7]);
    }
    const yb = y0 + 22.2;
    g.box('whiteTrim', [cx - 13.4, yb, cz1 - 0.1], [cx + 13.4, yb + 3, zf + 0.7]);
    slab(g, { front: 'churchName' }, frameP(V(cx, 0, zf + 0.75), V(1, 0, 0), Y, V(0, 0, -1)), rect(-11, 11, yb + 0.5, yb + 2.5), { w0: 0, w1: 0.04, uv: (q) => [(q[0] + 11) / 22, (q[1] - yb - 0.5) / 2] });
    slab(g, { front: 'whiteTrim' }, frameP(V(cx, 0, zf + 0.7), V(1, 0, 0), Y, V(0, 0, -1)), [[-13.4, yb + 3], [13.4, yb + 3], [0, yb + 9]], { w0: 0, w1: 0.5 });
    for (const s of [-1, 1]) slopeOn('roofGrey', V(cx + s * 14.6, yb + 2.7, cz1 - 14), V(cx + s * 14.6, yb + 2.7, zf + 1.6), V(cx, yb + 9.4, zf + 1.6), V(cx, yb + 9.4, cz1 - 14));
    win(cx, 6, cz1, 6.4, 9, 0, 1, { arched: true }); for (const x of [-8.6, 8.6]) win(cx + x, 6, cz1, 3, 6, 0, 1, { arched: true }); }
  CHURCH = g.mesh(M, 'grounds: church');
  CHURCH.castShadow = CHURCH.receiveShadow = true;
  return CHURCH;
}

export function buildLot(M, { D }) {
  const lot = new THREE.Group();
  lot.name = 'Monticello (2011)';
  const add = (geo, name, cast = true) => { const m = geo.mesh(M, name); m.castShadow = cast; m.receiveShadow = true; lot.add(m); return m; };
  lot.add(lotGround(M));

  // ---------------- the street, the sidewalks, the walks round the cabin
  {
    const g = new Geo(), wy = YARD + 0.09;                 // the walks' top
    for (let x = -1100; x < 1100; x += 50) {                // short lengths: very long thin boxes show through walls
      const x1 = x + 50;
      g.box('asphalt', [x, TOP - 0.7, ST.road0], [x1, TOP - 0.42, ST.road1]);
      for (const dz of [-0.35, 0.35]) g.box('lineYellow', [x, TOP - 0.42, 48.5 + dz - 0.08], [x1, TOP - 0.39, 48.5 + dz + 0.08]);
      for (const [z0, z1] of [[ST.walk0, ST.road0 + 0.1], [ST.road1 - 0.1, ST.far1]]) g.box('concrete', [x, TOP - 0.6, z0], [x1, TOP + 0.12, z1]);
    }
    const P = D.porch, W = -D.L / 2, E = D.L / 2, N = -D.W / 2;
    g.box('walkDark', [W - 5.5, YARD - 0.3, P.z1 + 0.6], [18.2, wy, ST.bank0 - 0.3]);                                     // before the porch (PHOTO 04, 19)
    g.box('walkDark', [W - 5.5, YARD - 0.3, N - 5.2], [W + 0.1, wy, P.z1 + 0.6]);                                         // west (PHOTO 04, 09)
    g.box('walkDark', [W + 0.1, YARD - 0.3, N - 5.2], [18.2, wy, N + 0.1]);                                               // behind (PHOTO 08, 09)
    g.box('walkDark', [E - 0.1, YARD - 0.3, N + 0.1], [18.2, wy, P.z1 + 0.6]);                                            // east, past the chimney (PHOTO 05, 08)
    // the six steps down from the sidewalk, their cheeks, the walk's foot
    const n = 6, dz = (ST.walk0 - STEP0) / n, dy = (TOP + 0.12 - wy) / n;
    g.box('walkDark', [SX0 - 0.35, YARD - 0.3, ST.bank0 - 0.3], [SX1 + 0.35, wy, STEP0]);
    for (let k = 0; k < n; k++) g.box('walkDark', [SX0, YARD - 0.6, STEP0 + k * dz], [SX1, wy + (k + 1) * dy, ST.walk0 + 0.02]);
    for (const x of [SX0 - 0.18, SX1 + 0.18]) g.beam('walkDark', V(x, wy + 0.05, STEP0 - 0.3), V(x, TOP + 0.05, ST.walk0), 0.36, 1.1);
    // black pipe rails on both sides, their ends turned back in a loop (PHOTO 05, 19)
    for (const x of [SX0 + 0.1, SX1 - 0.1]) {
      const line = (z) => wy + (z - STEP0) / (ST.walk0 - STEP0) * UP, a = V(x, wy + 2.7, STEP0 - 1.6), b = V(x, wy + 2.9, STEP0 + 0.2), c = V(x, line(25.4) + 2.9, 25.4), r = 0.13;
      g.beam('railBlack', a, b, r, r); g.beam('railBlack', b, c, r, r);
      for (const [q, foot] of [[a, wy], [b, wy], [V(x, line(23) + 2.9, 23), line(23) - 0.3], [c, line(25.4) - 0.3]]) g.box('railBlack', [x - 0.06, foot, q.z - 0.06], [x + 0.06, q.y, q.z + 0.06]);
      g.beam('railBlack', V(x, c.y - 1.1, c.z), V(x, c.y - 1.45, 24.1), r, r);
    }
    // the stone pillars at the head of the steps, a rough capstone in blocks (PHOTO 01, 02, 19)
    for (const x of [SX0 - 1.75, SX1 + 1.75]) {
      levelBox(g, 'houseStone', [x - 1.25, 0, 25.4], [x + 1.25, TOP + 2.7, 27.9]);
      g.box('curbStone', [x - 1.4, TOP + 2.7, 25.25], [x + 1.4, TOP + 3.05, 28.05]);
      g.box('curbStone', [x - 0.8, TOP + 3.05, 25.9], [x + 0.75, TOP + 3.35, 27.3]);
    }
    // the white stones edging the lawn, and the kerb of stones round the porch (PHOTO 03, 04, 10)
    const r = seeded(17);
    const edge = (x0, x1, z, y) => { for (let x = x0; x < x1 - 0.3;) { const w = Math.min(x1 - x, 0.9 + r() * 0.9); g.box('curbStone', [x + 0.03, y - 0.4, z - 0.25 - r() * 0.08], [x + w - 0.03, y + 0.28 + r() * 0.14, z + 0.25 + r() * 0.08]); x += w; } };
    edge(W - 4.6, SX0 - 0.5, ST.bank0 - 0.1, YARD);
    edge(SX1 + 0.5, 18, ST.bank0 - 0.1, YARD);
    edge(P.x0 - 0.3, P.x1 + 0.4, P.z1 + 0.75, YARD);
    // the bed held up by a low brick wall along the east walk; the planter behind the cabin (PHOTO 05, 08, 09)
    g.box('brickLow', [18.2, YARD - 0.3, N - 5.2], [18.9, YARD + 2.0, 13.5]);
    g.box('brickLow', [18.2, YARD - 0.3, 12.8], [25, YARD + 2.0, 13.5]);
    g.box('mulch', [18.9, YARD, N - 5.2], [25, YARD + 1.75, 12.8]);
    const px0 = -15.5, px1 = 5, pz0 = -21, pz1 = N - 5.2;
    g.box('brickLow', [px0, YARD - 0.2, pz0], [px1, YARD + 1.9, pz0 + 0.8]); g.box('brickLow', [px0, YARD - 0.2, pz1 - 0.8], [px1, YARD + 0.9, pz1]);
    for (const x of [px0, px1 - 0.8]) g.box('brickLow', [x, YARD - 0.2, pz0], [x + 0.8, YARD + 1.5, pz1]);
    g.box('mulch', [px0 + 0.8, YARD, pz0 + 0.8], [px1 - 0.8, YARD + 0.75, pz1 - 0.8]);
    for (let k = 0; k < 60; k++) {                            // lilies and irises: tufts of long leaves
      const x = px0 + 1.8 + r() * (px1 - px0 - 3.6), z = pz0 + 1.6 + r() * (pz1 - pz0 - 3.2);
      for (let b = 0; b < 8; b++) { const a = r() * 6.28, o = 0.5 + r() * 0.8, m = V(x + Math.cos(a) * o * 0.4, YARD + 1.8 + r() * 0.5, z + Math.sin(a) * o * 0.4);
        g.beam('lily', V(x, YARD + 0.7, z), m, 0.1, 0.03); g.beam('lily', m, V(x + Math.cos(a) * o, m.y + 0.1 - r() * 0.4, z + Math.sin(a) * o), 0.07, 0.03); }
    }
    for (const x0 of [-10, -7.5, -5, 3.4, 5.6]) for (let b = 0; b < 26; b++) {                   // tufts by the steps (PHOTO 03, 19)
      const z = 21.6 + (b % 2) * 0.6, a = r() * 6.28, o = 0.6 + r() * 0.6, y = lotY(x0, z);
      g.beam('lily', V(x0, y - 0.1, z), V(x0 + Math.cos(a) * o, y + 0.9 + r() * 0.5, z + Math.sin(a) * o), 0.07, 0.03);
    }
    // the stair at the end of the west walk, up to the church's wing (PHOTO 04)
    for (let k = 0; k < 11; k++) g.box('brickLow', [W - 5.2, YARD - 0.2, N - 24 - k * 0.95], [W - 1.2, YARD + (k + 1) * 0.6, N - 23 - k * 0.95]);
    add(g, 'grounds: street and walks');
  }
  // ---------------- the marker, No. 1477, on the lawn west of the steps, its two faces to the traffic (PHOTO 01, 03-05, 10)
  {
    const g = new Geo(); markerSign(g, -14.5, lotY(-14.5, 23.2), 23.2, 0.22);                 // turned a little toward the steps
    add(g, 'grounds: the marker');
  }
  // ---------------- the buildings, in outline
  {
    const g = new Geo();
    const win = (...a) => windowOn(g, ...a), slopeOn = (...a) => slope(g, ...a);
    // its lower wing, behind the cabin (PHOTO 01, 02, 05)
    g.box('brick', [-4, YARD - 0.3, -62], [48, 17, -36]); g.box('whiteTrim', [-5, 17, -63], [49, 18, -35]);
    { const y = 18, A = [[-5, -63], [49, -63], [49, -35], [-5, -35]], m = -49; const R0 = V(8, 22.5, m), R1 = V(36, 22.5, m), c = A.map(([x, z]) => V(x, y, z));
      slopeOn('roofGrey', c[0], c[1], R1, R0); slopeOn('roofGrey', c[3], c[2], R1, R0); slopeOn('roofGrey', c[0], c[3], R0, R0.clone().add(V(0, 0, -0.01))); slopeOn('roofGrey', c[1], c[2], R1, R1.clone().add(V(0, 0, -0.01))); }
    for (const x of [2, 12, 22, 32, 42]) { win(x, 1.4, -36, 3.2, 4.6, 0, 1); win(x, 10, -36, 3.2, 4.6, 0, 1); }
    // the stone house west of the drive: its long side and three dormers to the street, its gable to the cabin (PHOTO 05, 19, 20)
    const hx0 = -94, hx1 = -39, hz0 = -27, hz1 = 5, hw = 10.6, hr = 22.5, hm = (hz0 + hz1) / 2, stone = { frame: 'roofBrown' };
    levelBox(g, 'houseStone', [hx0, YARD - 1, hz0], [hx1, hw, hz1]);
    for (const [x, s] of [[hx0, -1], [hx1, 1]]) slab(g, { front: 'houseStone' }, frameP(V(x, 0, hm), V(0, 0, -s), Y, V(-s, 0, 0)), [[-16, hw], [16, hw], [0, hr]], { w0: 0, w1: 0.3 });
    slopeOn('roofBrown', V(hx0 - 1, hw - 0.4, hz1 + 1.2), V(hx1 + 1, hw - 0.4, hz1 + 1.2), V(hx1 + 1, hr + 0.4, hm), V(hx0 - 1, hr + 0.4, hm));
    slopeOn('roofBrown', V(hx0 - 1, hw - 0.4, hz0 - 1.2), V(hx1 + 1, hw - 0.4, hz0 - 1.2), V(hx1 + 1, hr + 0.4, hm), V(hx0 - 1, hr + 0.4, hm));
    for (const x of [-82, -66.5, -51]) {                      // the dormers
      g.box('whiteTrim', [x - 4.5, hw, hm + 4], [x + 4.5, hw + 7.6, hz1 - 2.5]); win(x, hw + 2.3, hz1 - 2.5, 4, 4, 0, 1, stone);
      slopeOn('roofBrown', V(x - 5.2, hw + 7.4, hz1 - 1.6), V(x + 5.2, hw + 7.4, hz1 - 1.6), V(x + 5.2, hr + 0.2, hm), V(x - 5.2, hr + 0.2, hm));
    }
    for (const x of [-88, -76, -57, -45]) win(x, 4, hz1, 3.6, 4.8, 0, 1, stone);
    for (const z of [-2, -20]) win(hx1, 4, z, 3.4, 4.8, 1, 0, stone);
    win(hx1, 13.6, hm, 4, 4.4, 1, 0, stone);
    // down the street and across it (PHOTO 10, 20)
    g.box('brick', [140, 0, -26], [184, 14, 18]); g.box('whiteTrim', [139.6, 13.6, -26.4], [184.4, 14.3, 18.4]);
    g.box('brick', [-120, 0, 128], [-30, 13, 168]); slopeOn('roofBrown', V(-122, 13, 126), V(-28, 13, 126), V(-28, 23, 148), V(-122, 23, 148)); slopeOn('roofBrown', V(-122, 13, 170), V(-28, 13, 170), V(-28, 23, 148), V(-122, 23, 148));
    g.box('whiteTrim', [40, 0, 150], [76, 10, 176]); slopeOn('roofGrey', V(39, 10, 149), V(77, 10, 149), V(77, 15, 163), V(39, 15, 163)); slopeOn('roofGrey', V(39, 10, 177), V(77, 10, 177), V(77, 15, 163), V(39, 15, 163));
    add(g, 'grounds: houses');
    lot.add(churchMesh(M));
  }
  // the drive beside the stone house, laid on the slope
  {
    const g = new Geo(), up = (x, z) => V(x, lotY(x, z) + 0.12, z);
    for (let x = -37; x < -26; x += 2.2) for (let z = -30; z < 28; z += 2) g.quad('asphalt', [up(x, z), up(x + 2.2, z), up(x + 2.2, Math.min(28, z + 2)), up(x, Math.min(28, z + 2))], [[x, z], [x + 2.2, z], [x + 2.2, z + 2], [x, z + 2]], Y);
    add(g, 'ground: drive', false);
  }
  // ---------------- shrubs: a dark heart in a shell of leaf sprays (PHOTO 01-06, 19, 20)
  {
    const g = new Geo(), r = seeded(31);
    const shrub = (x, z, w, h, key = 'leavesGreen') => {
      const y0 = lotY(x, z), c = V(x, y0 + h * 0.48, z), out = Math.round(26 + w * (w + h) * 5.5), s = Math.min(1.5, 0.75 + w * 0.12);
      g.addBuffer('shrub', new THREE.SphereGeometry(1, 14, 10).scale(w * 0.8, h * 0.44, w * 0.8), new THREE.Matrix4().makeTranslation(c.x, c.y, c.z));
      for (let k = 0; k < out; k++) {
        const f = (k + 0.5) / out, yy = 1 - 1.86 * f, q = Math.sqrt(Math.max(0, 1 - yy * yy)), a = k * 2.39996, n = V(Math.cos(a) * q, yy, Math.sin(a) * q), j = 0.82 + r() * 0.26;
        const p = V(c.x + n.x * w * j, Math.max(y0 + 0.25, c.y + n.y * h * 0.52 * j), c.z + n.z * w * j);
        const u = V(-n.z + (r() - 0.5), (r() - 0.5) * 1.2, n.x + (r() - 0.5)).normalize(), v = new THREE.Vector3().crossVectors(n, u).normalize().addScaledVector(n, (r() - 0.5) * 0.9).normalize(), e = s * (0.75 + r() * 0.5);
        const at = (i, m) => p.clone().addScaledVector(u, i * e).addScaledVector(v, m * e);
        g.quad(key, [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], [[0, 0], [1, 0], [1, 1], [0, 1]], n);
      }
    };
    shrub(23.8, 20.4, 6, 11.5); shrub(-21.5, 3, 5.2, 13);                                                                 // the two great ones, each side of the cabin
    for (const [x, z, w, h] of [[-18.6, 12.5, 2.3, 3.2], [-18.9, 16.4, 2.1, 2.7], [-6.4, 21.2, 1.7, 2.3], [4.6, 21.3, 1.9, 2.6], [8, 21, 1.7, 2.3], [-17.6, 19.8, 1.8, 2.2]]) shrub(x, z, w, h, 'leavesGold');
    for (const z of [-9, -4.5, 0, 4.5, 9]) shrub(22, z, 2.1, 3.4);                                                        // the bed by the east walk
    for (const [x, z, w, h] of [[43, 4, 2.2, 3.4], [43, -4, 2.2, 3.4], [50, 20.5, 2.8, 5.2], [57, 20.5, 2.4, 4.4], [92, 20.5, 2.4, 4.6], [99, 20.5, 2.6, 5], [-45, 8.5, 1.8, 2.4], [-52, 8.5, 1.8, 2.4], [-60, 8.5, 1.8, 2.4], [-76, 8.5, 1.8, 2.4]]) shrub(x, z, w, h);
    add(g, 'grounds: shrubs');
  }
  // ---------------- trees, in leaf: the small one by the chimney, the great ones behind the stone house (PHOTO 01, 05, 19)
  lot.add(treeMeshes(placeTrees({ n: 0, ground: lotY, at: [
    [31, -9, 'broad', 0.42], [-31, -46, 'broad', 0.95], [-60, -58, 'broad', 1.35], [-84, -52, 'broad', 1.1], [-20, -84, 'broad', 1.0], [-108, -30, 'broad', 1.0],
    [14, -92, 'broad', 1.0], [62, -78, 'broad', 0.9], [120, -60, 'broad', 0.9], [-125, 12, 'broad', 0.8], [-150, -40, 'broad', 1.1],
    [-20, 120, 'broad', 1.0], [-92, 114, 'broad', 1.0], [-124, 104, 'broad', 0.9], [4, 150, 'spruce', 1.0], [14, 158, 'spruce', 1.1], [-6, 162, 'spruce', 1.0], [96, 140, 'broad', 1.0], [130, 120, 'broad', 0.9],
  ] }), { detail: 1, seed: 41 }));
  // the town's trees and the woods beyond, lighter ones, clear of the street (GUESS)
  lot.add(treeMeshes(placeTrees({ n: 70, rMin: 170, rMax: 430, seed: 12, ground: lotY, keep: (x, z) => z < 10 || z > 90 }), { detail: 0, seed: 43 }));
  return lot;
}
