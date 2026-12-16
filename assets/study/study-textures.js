// Alexander Campbell's Study: procedural textures.
// Every surface pattern is drawn here on a <canvas>; no photographs are used. Texture coordinates in the model are in
// feet, so each texture's repeat is 1 / (the size of one tile in feet).
// Colours that no source records (the wallpaper, the books) are guesses; see planning/Alexander Campbell Study/MODEL-SPEC.md.
import * as THREE from 'three';
import { makeTextures as makeShared } from '../models/textures.js';

// Small seeded random generator, so the textures come out the same on every visit.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

// Fine speckle over the whole canvas (paint, plaster, stone grain).
function speckle(ctx, w, h, rand, n, colors, sizeMax = 2) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    const s = 0.5 + rand() * sizeMax;
    ctx.fillRect(rand() * w, rand() * h, s, s);
  }
}

// Soft blotches drawn so they wrap across the tile edges.
function blotches(ctx, w, h, rand, n, rMin, rMax, color, aMin, aMax) {
  for (let i = 0; i < n; i++) {
    const x = rand() * w, y = rand() * h, r = rMin + rand() * (rMax - rMin), a = aMin + rand() * (aMax - aMin);
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      g.addColorStop(0, color.replace('A)', a + ')'));
      g.addColorStop(1, color.replace('A)', '0)'));
      ctx.fillStyle = g;
      ctx.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r);
    }
  }
}

// ---------------------------------------------------------------- brick
// American common bond (a header course every sixth course), 8 1/4 in. units with 3/8 in. lime joints.
// One tile = 4 stretchers wide by 12 courses: 2.75 ft x 2.625 ft.
const BRICK_TILE = [2.75, 2.625];
function brickLayout(W, H) {
  const courses = 12, ch = H / courses, units = [];
  for (let r = 0; r < courses; r++) {
    const header = r % 6 === 0;
    const uw = header ? W / 8 : W / 4;
    const off = header ? 0 : ((r % 2) ? W / 8 : 0);
    for (let x = off - uw; x < W; x += uw) units.push({ x, y: r * ch, w: uw, h: ch, r });
  }
  return { units, ch };
}

function drawBricks(ctx, W, H, style, seed) {
  const rand = rng(seed);
  const { units } = brickLayout(W, H);
  const joint = Math.max(4, Math.round(W / BRICK_TILE[0] * 0.03125));  // 3/8 in.
  const mortar = { red: '#cbc4b5', stripped: '#e4dfd3', painted: '#d6d2ca', bump: '#202020' }[style];
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, W, H);
  if (style !== 'bump') speckle(ctx, W, H, rand, 9000, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.08)'], 1.5);
  for (const u of units) {
    if (u.x + u.w > W + 0.5) continue;               // drawn already as the wrapped first unit of the row
    let fill;
    if (style === 'bump') {
      fill = hsl(0, 0, 72 + rand() * 18);
    } else if (style === 'painted') {
      fill = hsl(40, 12, 92 + rand() * 4);
    } else {
      const k = rand();
      if (k < 0.08) fill = hsl(8 + rand() * 8, 35 + rand() * 10, 22 + rand() * 6);        // burnt, dark
      else if (k < 0.14) fill = hsl(18 + rand() * 8, 45 + rand() * 10, 50 + rand() * 6);  // pale, salmon
      else fill = hsl(6 + rand() * 10, 42 + rand() * 16, 34 + rand() * 12);
    }
    for (const dx of [0, W]) {
      const x = u.x + dx + joint / 2, y = u.y + joint / 2, w = u.w - joint, h = u.h - joint;
      if (x > W || x + w < 0) continue;
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);
      if (style === 'bump') continue;
      // edge shading and surface grain inside each brick
      ctx.fillStyle = style === 'painted' ? 'rgba(0,0,0,.035)' : 'rgba(0,0,0,.10)';
      ctx.fillRect(x, y + h - 2, w, 2);
      ctx.fillRect(x + w - 2, y, 2, h);
      for (let i = 0; i < w * h / 60; i++) {
        ctx.fillStyle = rand() < 0.5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.07)';
        ctx.fillRect(x + rand() * w, y + rand() * h, 1 + rand() * 2, 1 + rand() * 2);
      }
    }
  }
  if (style === 'painted') {
    // thin places in the paint show the brick a little
    blotches(ctx, W, H, rand, 60, 10, 40, 'rgba(150,90,70,A)', 0.03, 0.08);
    blotches(ctx, W, H, rand, 30, 30, 90, 'rgba(120,110,95,A)', 0.03, 0.06);
  }
  if (style === 'stripped') {
    // 2024: acrylic paint being removed; white left in the joints and in patches on the brick faces
    blotches(ctx, W, H, rand, 140, 6, 34, 'rgba(245,242,235,A)', 0.55, 0.95);
    blotches(ctx, W, H, rand, 50, 20, 70, 'rgba(240,236,228,A)', 0.15, 0.35);
  }
}

// ---------------------------------------------------------------- wallpaper (pattern after the c.1858 photograph; colours guessed)
// Alternating stripes: a trailing vine with leaves, and a feathery fern-like spray. One tile = 1.5 ft x 1.5 ft.
const PAPER_TILE = [1.5, 1.5];
function drawWallpaper(ctx, W, H, seed) {
  const rand = rng(seed);
  ctx.fillStyle = '#e6d9bb';
  ctx.fillRect(0, 0, W, H);
  blotches(ctx, W, H, rand, 40, 40, 160, 'rgba(150,120,70,A)', 0.03, 0.07);
  speckle(ctx, W, H, rand, 5000, ['rgba(90,70,40,.06)', 'rgba(255,255,240,.10)'], 1.5);
  // faint ticking lines
  ctx.strokeStyle = 'rgba(120,95,55,.16)';
  ctx.lineWidth = 2;
  for (const tx of [0.02, 0.48, 0.52, 0.98]) {
    ctx.beginPath(); ctx.moveTo(tx * W, 0); ctx.lineTo(tx * W, H); ctx.stroke();
  }
  // vine stripe
  const cx = 0.25 * W, amp = 0.045 * W;
  const stemX = (y) => cx + amp * Math.sin((y / H) * Math.PI * 4);
  ctx.strokeStyle = '#4c5634';
  ctx.lineWidth = 7;
  ctx.beginPath();
  for (let y = -4; y <= H + 4; y += 4) (y < 0 ? ctx.moveTo(stemX(y), y) : ctx.lineTo(stemX(y), y));
  ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const y = (i + 0.5) * H / 16, side = i % 2 ? 1 : -1, x = stemX(y);
    for (const dy of [-H, 0, H]) {
      ctx.save();
      ctx.translate(x, y + dy);
      ctx.rotate(side * (0.75 + rand() * 0.25));
      ctx.fillStyle = i % 4 === 0 ? '#5f6a40' : '#4e5934';
      ctx.beginPath();
      ctx.ellipse(side * 34, 0, 36, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(230,220,190,.35)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(side * 4, 0); ctx.lineTo(side * 64, 0); ctx.stroke();
      ctx.restore();
      if (i % 3 === 1) {                         // small berries
        ctx.fillStyle = '#7e3f2c';
        for (let b = 0; b < 3; b++) {
          ctx.beginPath();
          ctx.arc(x - side * (14 + b * 9), y + dy + 18 + b * 5, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  // feathery spray stripe: two plumes per tile
  const fx = 0.75 * W;
  ctx.strokeStyle = 'rgba(112,98,62,.85)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(fx, 0); ctx.lineTo(fx, H); ctx.stroke();
  for (let p = 0; p < 2; p++) {
    const y0 = p * H / 2, len = H / 2;
    for (let j = 0; j < 26; j++) {
      const t = j / 26, y = y0 + len * (0.08 + t * 0.86);
      const reach = Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.16 * W + 6;
      for (const side of [-1, 1]) {
        ctx.strokeStyle = `rgba(${105 + j},${92 + j},${58},${0.55 + 0.3 * rand()})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(fx, y);
        ctx.quadraticCurveTo(fx + side * reach * 0.6, y - 12, fx + side * reach, y - 34 - 10 * rand());
        ctx.stroke();
      }
    }
  }
}

// ---------------------------------------------------------------- floors
// Wood: 5 1/2 in. boards running north-south, random butt joints. Tile = 8 boards (3.667 ft) x 7.333 ft.
const FLOOR_TILE = [3.6667, 7.3333];
function drawWoodFloor(ctx, W, H, seed) {
  const rand = rng(seed);
  const boards = 8, bw = W / boards;
  ctx.fillStyle = '#2a1a10';
  ctx.fillRect(0, 0, W, H);
  for (let b = 0; b < boards; b++) {
    let y = -rand() * H * 0.6;
    while (y < H) {
      const len = H * (0.35 + rand() * 0.55);
      const l = 27 + rand() * 9, s = 22 + rand() * 12, hue = 25 + rand() * 8;
      const x0 = b * bw + 1, w = bw - 2;
      const draw = (yy) => {
        const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
        g.addColorStop(0, hsl(hue, s, l - 3));
        g.addColorStop(0.5, hsl(hue, s, l + 2));
        g.addColorStop(1, hsl(hue, s, l - 4));
        ctx.fillStyle = g;
        ctx.fillRect(x0, yy + 1, w, len - 2);
        for (let i = 0; i < 18; i++) {           // grain
          ctx.strokeStyle = `rgba(40,22,10,${0.06 + rand() * 0.12})`;
          ctx.lineWidth = 0.6 + rand() * 1.2;
          const gx = x0 + rand() * w, ph = rand() * 6;
          ctx.beginPath();
          for (let t = 0; t <= 1.0001; t += 0.05) {
            const px = gx + Math.sin(ph + t * 5) * 2.2, py = yy + t * len;
            t === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(0,0,0,.25)';         // nail holes near the ends
        ctx.fillRect(x0 + w * 0.25, yy + 8, 2, 2);
        ctx.fillRect(x0 + w * 0.7, yy + 8, 2, 2);
      };
      draw(y);
      if (y + len > H) draw(y - H);                // wrap vertically
      y += len;
    }
  }
  blotches(ctx, W, H, rand, 30, 30, 120, 'rgba(20,10,5,A)', 0.04, 0.12);   // wear and old finish
}

// Concrete (1979 photos): one large tile (16 ft) so the cracks do not visibly repeat across the room.
const CONCRETE_TILE = [16, 16];
function drawConcrete(ctx, W, H, seed) {
  const rand = rng(seed);
  ctx.fillStyle = '#a5a29a';
  ctx.fillRect(0, 0, W, H);
  blotches(ctx, W, H, rand, 90, 30, 180, 'rgba(70,66,60,A)', 0.04, 0.12);
  blotches(ctx, W, H, rand, 50, 30, 140, 'rgba(230,226,215,A)', 0.04, 0.10);
  speckle(ctx, W, H, rand, 40000, ['rgba(0,0,0,.10)', 'rgba(255,255,255,.12)', 'rgba(90,80,60,.10)'], 1.6);
  const crack = (x, y, ang, steps, wid) => {
    ctx.strokeStyle = 'rgba(55,50,44,.85)';
    ctx.lineWidth = wid;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let i = 0; i < steps; i++) {
      ang += (rand() - 0.5) * 0.9;
      x += Math.sin(ang) * 9; y += Math.cos(ang) * 9;
      ctx.lineTo(x, y);
      if (rand() < 0.04 && wid > 1.2) { ctx.stroke(); crack(x, y, ang + (rand() < 0.5 ? 1 : -1) * 1.1, 10 + rand() * 25, wid * 0.6); ctx.beginPath(); ctx.moveTo(x, y); }
    }
    ctx.stroke();
  };
  crack(W * 0.52, 0, 0.05, 120, 3);                // the long north-south crack in HABS photos 4 and 5
  crack(W * 0.2, H * 0.55, 1.5, 40, 2);
}

// Lime plaster, off-white. Tile 4 ft.
const PLASTER_TILE = [4, 4];
function drawPlaster(ctx, W, H, seed) {
  const rand = rng(seed);
  ctx.fillStyle = '#efebe1';
  ctx.fillRect(0, 0, W, H);
  blotches(ctx, W, H, rand, 70, 20, 110, 'rgba(150,140,120,A)', 0.02, 0.06);
  speckle(ctx, W, H, rand, 6000, ['rgba(0,0,0,.035)', 'rgba(255,255,255,.08)'], 1.2);
}

// Standing-seam metal roof: greyscale, tinted by the material colour (red or grey). One seam every 1.5 ft.
const SEAM_TILE = [1.5, 1.5];
function drawSeams(ctx, W, H, seed) {
  const rand = rng(seed);
  ctx.fillStyle = '#e4e4e4';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) {                   // streaks running down the slope
    ctx.fillStyle = `rgba(0,0,0,${0.015 + rand() * 0.03})`;
    ctx.fillRect(rand() * W, 0, 1 + rand() * 4, H);
  }
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 3, H);
  ctx.fillStyle = '#9a9a9a'; ctx.fillRect(3, 0, 3, H);
  ctx.fillStyle = '#c4c4c4'; ctx.fillRect(6, 0, 3, H);
}

// Sandstone (buttress caps, step, path). Tile 2 ft.
const STONE_TILE = [2, 2];
function drawStone(ctx, W, H, seed) {
  const rand = rng(seed);
  ctx.fillStyle = '#ada188';
  ctx.fillRect(0, 0, W, H);
  blotches(ctx, W, H, rand, 60, 15, 90, 'rgba(90,80,60,A)', 0.05, 0.16);
  blotches(ctx, W, H, rand, 40, 15, 70, 'rgba(210,200,175,A)', 0.05, 0.15);
  speckle(ctx, W, H, rand, 25000, ['rgba(0,0,0,.12)', 'rgba(255,250,235,.12)', 'rgba(120,90,60,.12)'], 1.5);
  ctx.strokeStyle = 'rgba(70,60,45,.12)';          // tooling lines
  for (let y = 0; y < H; y += 7 + rand() * 6) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y + rand() * 4 - 2); ctx.stroke(); }
}

// Grass. Tile 20 ft, so the repeat is hard to see.
const GRASS_TILE = [20, 20];
function drawGrass(ctx, W, H, seed) {
  const rand = rng(seed);
  ctx.fillStyle = '#5b7638';
  ctx.fillRect(0, 0, W, H);
  blotches(ctx, W, H, rand, 160, 40, 260, 'rgba(40,60,20,A)', 0.05, 0.16);
  blotches(ctx, W, H, rand, 120, 40, 220, 'rgba(150,165,80,A)', 0.04, 0.12);
  for (let i = 0; i < 90000; i++) {
    const x = rand() * W, y = rand() * H, l = 3 + rand() * 7;
    ctx.strokeStyle = hsl(70 + rand() * 30, 35 + rand() * 25, 22 + rand() * 25, 0.5);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rand() - 0.5) * 3, y - l); ctx.stroke();
  }
}

// Book cloth/leather, greyscale, tinted per book. Left half: sides and top; right half: the spine, with raised bands
// and a title label.
function drawBook(ctx, W, H) {
  ctx.fillStyle = '#b8b8b8';
  ctx.fillRect(0, 0, W / 2, H);
  ctx.fillStyle = '#d0d0d0';
  ctx.fillRect(W / 2, 0, W / 2, H);
  ctx.fillStyle = '#ffffff';
  for (const v of [0.08, 0.2, 0.32, 0.86]) ctx.fillRect(W / 2, (1 - v) * H, W / 2, 0.025 * H);
  ctx.fillStyle = '#3a3a3a';
  ctx.fillRect(W / 2 + 4, (1 - 0.74) * H, W / 2 - 8, 0.07 * H);
  ctx.fillStyle = 'rgba(255,255,255,.6)';
  ctx.fillRect(W / 2 + 10, (1 - 0.71) * H, W / 2 - 20, 0.012 * H);
}

// The study's textures go through the shared texture set (tools/demo_assets/models/textures.js): made when first used,
// and on desktop screens redrawn larger after the first frame with relief maps (see makeUpgrader there). The study's
// own drawings replace the shared ones of the same name. relief: [bump scale, broad tones taken out (ft), invert].
export function makeTextures() {
  const T = makeShared();
  const brick = (style, relief) => [1024, 978, (ctx, w, h, seed) => drawBricks(ctx, w, h, style, seed), BRICK_TILE, 11,
    { srgb: style !== 'bump', relief }];
  T.add('brickPainted', brick('painted', [0.7, 0.1]));
  T.add('brickRed', brick('red', [1.2, 0.1, true]));
  T.add('brickStripped', brick('stripped', [1.1, 0.1, true]));
  T.add('brickBump', brick('bump', null));
  T.add('wallpaper', [1024, 1024, drawWallpaper, PAPER_TILE, 5, { relief: [0.15, 0.1], grain: 0.03 }]);
  T.add('plaster', [512, 512, drawPlaster, PLASTER_TILE, 7, { relief: [0.35, 0.12] }]);
  T.add('wood', [512, 1024, drawWoodFloor, FLOOR_TILE, 3, { relief: [0.6, 0.12] }]);
  T.add('concrete', [1024, 1024, drawConcrete, CONCRETE_TILE, 9, { relief: [0.6, 0.1] }]);
  T.add('seams', [256, 256, drawSeams, SEAM_TILE, 13, { relief: [0.7, 0.12] }]);
  T.add('stone', [512, 512, drawStone, STONE_TILE, 17, { relief: [0.7, 0.05] }]);
  T.add('grass', [1024, 1024, drawGrass, GRASS_TILE, 19]);
  T.add('book', [64, 256, (ctx, w, h) => drawBook(ctx, w, h), [1, 1], 0, { grain: 0 }]);
  T.book.wrapS = T.book.wrapT = THREE.ClampToEdgeWrapping;
  return T;
}
