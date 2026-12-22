// Shared procedural textures for the 3D building models (/3d/*.html).
// Every surface pattern is drawn here on a <canvas>; no photographs are used. Texture coordinates in the models are in
// feet, so each texture's repeat is 1 / (the size of one tile in feet). Textures are made on first use, so a model only
// pays for the ones it asks for: `const T = makeTextures(); T.logFace` draws the hewn-log texture the first time.
// Several drawing routines come from the Alexander Campbell Study model (tools/demo_assets/study/study-textures.js).
import * as THREE from 'three';

// Small seeded random generator, so the textures come out the same on every visit.
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function toTexture(c, tileFt, { srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / tileFt[0], 1 / tileFt[1]);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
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

// Soft blotches drawn so they wrap across the tile edges. color is like 'rgba(r,g,b,A)'.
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

// Wavy grain lines running along the canvas (u direction), wrapping at the ends.
function grain(ctx, w, h, rand, n, color, aMin, aMax, wiggle = 3, lw = [0.6, 1.6]) {
  for (let i = 0; i < n; i++) {
    const y0 = rand() * h, ph = rand() * 6.28, f = 1 + Math.floor(rand() * 3);
    ctx.strokeStyle = color.replace('A)', (aMin + rand() * (aMax - aMin)) + ')');
    ctx.lineWidth = lw[0] + rand() * (lw[1] - lw[0]);
    for (const dy of [-h, 0, h]) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y = y0 + dy + Math.sin(ph + (x / w) * Math.PI * 2 * f) * wiggle;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
}

// Thin dark cracks (checks) along the grain.
function checks(ctx, w, h, rand, n, len, color = 'rgba(30,22,14,A)') {
  for (let i = 0; i < n; i++) {
    let x = rand() * w, y = rand() * h;
    const L = len * (0.4 + rand()), steps = Math.max(4, Math.round(L / 10));
    ctx.strokeStyle = color.replace('A)', (0.45 + rand() * 0.4) + ')');
    ctx.lineWidth = 1 + rand() * 2.2;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let s = 0; s < steps; s++) { x += L / steps; y += (rand() - 0.5) * 3; ctx.lineTo(x, y); }
    ctx.stroke();
    if (x > w) {                                       // wrap
      ctx.beginPath(); ctx.moveTo(x - w - L, y); ctx.lineTo(x - w, y); ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------- brick
// bond 'common': American common bond, a header course every sixth (from the study model). bond 'running': stretchers
// only, each course broken half a brick on the one below; the Ryman ("laid in stretcher bond": NHL nomination, 2000) and
// Old Bethany (no header course in the HABS WV-213 photographs). Hand-made brick: the arrises are not quite straight and
// the bed joints are shaded under each course (the joint is struck back from the face). The bump style draws the same
// layout (and the same jitter) in grey for a relief map.
const BRICK_TILE = [2.75, 2.625];
function drawBricks(ctx, W, H, style, seed, bond = 'common') {
  const rand = rng(seed), shape = rng(bond === 'common' ? 7 : 8);   // shape: the same jitter in the colour and bump drawings
  const courses = 12, ch = H / courses, units = [];
  for (let r = 0; r < courses; r++) {
    const header = bond === 'common' && r % 6 === 0, uw = header ? W / 8 : W / 4, off = header ? 0 : ((r % 2) ? W / 8 : 0);
    for (let x = off - uw; x < W; x += uw) units.push({ x, y: r * ch, w: uw, h: ch });
  }
  const joint = Math.max(4, Math.round(W / BRICK_TILE[0] * 0.03125));
  const jit = Math.max(1, joint * 0.22);                  // about a sixteenth of an inch at the arrises
  ctx.fillStyle = { red: '#c9c1b0', painted: '#d6d2ca', bump: '#202020', dark: '#b7ae9c' }[style];
  ctx.fillRect(0, 0, W, H);
  if (style !== 'bump') {
    speckle(ctx, W, H, rand, 9000, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.08)'], 1.5);
    // the bed joints lie back from the face: the course above shades the top of each one
    for (let r = 0; r < courses; r++) {
      const y = r * ch - joint / 2, g = ctx.createLinearGradient(0, y, 0, y + joint);
      g.addColorStop(0, `rgba(20,14,10,${style === 'painted' ? 0.16 : 0.32})`);
      g.addColorStop(1, 'rgba(20,14,10,0)');
      ctx.fillStyle = g;
      for (const yy of [y, y + H]) ctx.fillRect(0, yy, W, joint);
    }
  }
  for (const u of units) {
    if (u.x + u.w > W + 0.5) continue;
    let fill;
    if (style === 'bump') fill = hsl(0, 0, 72 + rand() * 18);
    else if (style === 'painted') fill = hsl(40, 12, 92 + rand() * 4);
    else {
      const k = rand(), d = style === 'dark' ? -6 : 0;
      if (k < 0.08) fill = hsl(8 + rand() * 8, 35 + rand() * 10, 22 + rand() * 6 + d);
      else if (k < 0.14) fill = hsl(18 + rand() * 8, 45 + rand() * 10, 50 + rand() * 6 + d);
      else fill = hsl(6 + rand() * 10, 42 + rand() * 16, 34 + rand() * 12 + d);
    }
    const j = Array.from({ length: 8 }, () => (shape() - 0.5) * 2 * jit);   // corner and mid-edge offsets
    const fired = shape();                                                   // which end sat nearer the fire
    for (const dx of [0, W]) {
      const x = u.x + dx + joint / 2, y = u.y + joint / 2, w = u.w - joint, h = u.h - joint;
      if (x > W || x + w < 0) continue;
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(x + j[0], y + j[1]); ctx.lineTo(x + w / 2, y + j[2] * 0.6); ctx.lineTo(x + w + j[3], y + j[4]);
      ctx.lineTo(x + w + j[5], y + h + j[6]); ctx.lineTo(x + w / 2, y + h + j[7] * 0.6); ctx.lineTo(x - j[5] * 0.8, y + h - j[1] * 0.8);
      ctx.closePath(); ctx.fill();
      if (style === 'bump') continue;
      if (style !== 'painted') {                       // a hand-made brick is darker toward one end, and not flat
        const g = ctx.createLinearGradient(x, 0, x + w, 0), a = 0.05 + fired * 0.12;
        g.addColorStop(fired < 0.5 ? 0 : 1, `rgba(30,12,8,${a})`);
        g.addColorStop(0.5, 'rgba(30,12,8,0)');
        g.addColorStop(fired < 0.5 ? 1 : 0, 'rgba(255,220,200,.03)');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, h);
      }
      ctx.fillStyle = style === 'painted' ? 'rgba(0,0,0,.035)' : 'rgba(0,0,0,.10)';
      ctx.fillRect(x, y + h - 2, w, 2);
      ctx.fillRect(x + w - 2, y, 2, h);
      ctx.fillStyle = style === 'painted' ? 'rgba(255,255,255,.05)' : 'rgba(255,235,215,.07)';
      ctx.fillRect(x + 1, y, w - 2, 2);                // the top arris catches the light
      for (let i = 0; i < w * h / 60; i++) {
        ctx.fillStyle = rand() < 0.5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.07)';
        ctx.fillRect(x + rand() * w, y + rand() * h, 1 + rand() * 2, 1 + rand() * 2);
      }
    }
  }
  if (style === 'painted') {
    blotches(ctx, W, H, rand, 60, 10, 40, 'rgba(150,90,70,A)', 0.03, 0.08);
    blotches(ctx, W, H, rand, 30, 30, 90, 'rgba(120,110,95,A)', 0.03, 0.06);
  }
}

// ---------------------------------------------------------------- hewn log faces (hand-hewn ash or poplar, weathered)
// One tile = 8 ft along the log by 1.25 ft across it. Adze scallops, long grain, checks and the odd knot.
const LOG_TILE = [8, 1.25];
function drawLogFace(ctx, W, H, seed, tone) {
  const rand = rng(seed);
  const [h0, s0, l0] = tone;
  ctx.fillStyle = hsl(h0, s0, l0);
  ctx.fillRect(0, 0, W, H);
  blotches(ctx, W, H, rand, 80, 20, 90, `rgba(60,45,30,A)`, 0.05, 0.18);
  blotches(ctx, W, H, rand, 60, 20, 80, `rgba(230,220,200,A)`, 0.04, 0.12);
  // adze scallops: shallow curved marks across the grain, every few inches
  for (let i = 0; i < 260; i++) {
    const x = rand() * W, y = rand() * H, r = 18 + rand() * 30;
    ctx.strokeStyle = `rgba(40,30,20,${0.08 + rand() * 0.14})`;
    ctx.lineWidth = 1.2 + rand() * 1.5;
    ctx.beginPath(); ctx.arc(x, y, r, -0.5 + rand() * 0.2, 0.5 + rand() * 0.2); ctx.stroke();
    ctx.strokeStyle = `rgba(255,250,235,${0.05 + rand() * 0.08})`;
    ctx.beginPath(); ctx.arc(x - 3, y, r, -0.4, 0.4); ctx.stroke();
  }
  grain(ctx, W, H, rand, 140, 'rgba(45,32,20,A)', 0.08, 0.25, 2.5);
  grain(ctx, W, H, rand, 60, 'rgba(240,232,215,A)', 0.05, 0.14, 2.5);
  checks(ctx, W, H, rand, 26, 260);
  for (let i = 0; i < 5; i++) {                       // knots
    const x = rand() * W, y = H * (0.2 + rand() * 0.6), r = 5 + rand() * 9;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
    g.addColorStop(0, 'rgba(35,22,12,.85)'); g.addColorStop(0.45, 'rgba(60,40,22,.5)'); g.addColorStop(1, 'rgba(60,40,22,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x, y, r * 2.4, r * 1.3, 0, 0, Math.PI * 2); ctx.fill();
  }
}

// End grain of a log or beam: rings round the centre of a 1 ft square, radial checks. Mapped with the pith in the middle.
function drawEndGrain(ctx, W, H, seed) {
  const rand = rng(seed);
  ctx.fillStyle = '#8f7a5f';
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2 + (rand() - 0.5) * 30, cy = H / 2 + (rand() - 0.5) * 30;
  for (let r = 4; r < W * 0.75; r += 5 + rand() * 6) {
    ctx.strokeStyle = `rgba(70,50,30,${0.25 + rand() * 0.35})`;
    ctx.lineWidth = 1 + rand() * 1.6;
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.12) {
      const rr = r * (1 + 0.05 * Math.sin(a * 3 + r * 0.05));
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      a === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 7; i++) {                       // radial checks
    const a = rand() * Math.PI * 2, r0 = 10 + rand() * 30, r1 = r0 + 40 + rand() * 120;
    ctx.strokeStyle = 'rgba(25,16,8,.8)';
    ctx.lineWidth = 1.5 + rand() * 2.5;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a + 0.05) * r1, cy + Math.sin(a + 0.05) * r1); ctx.stroke();
  }
  blotches(ctx, W, H, rand, 20, 20, 80, 'rgba(40,30,20,A)', 0.08, 0.2);
  speckle(ctx, W, H, rand, 4000, ['rgba(0,0,0,.1)', 'rgba(255,255,255,.06)'], 1.4);
}

// ---------------------------------------------------------------- chinking between logs
// mud: clay daubing with limestone spalls pressed in (the HABS drawings: "mud and limestone chinking").
// cement: the 1932 re-chinking (HABS data pages: "ash logs chinked with cement"). Tile 4 ft x 0.5 ft.
const CHINK_TILE = [4, 0.5];
function drawChink(ctx, W, H, seed, kind) {
  const rand = rng(seed);
  const base = kind === 'cement' ? '#a3a198' : '#a38d6c';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);
  blotches(ctx, W, H, rand, 60, 10, 50, kind === 'cement' ? 'rgba(70,70,66,A)' : 'rgba(90,70,45,A)', 0.06, 0.2);
  // stones
  const n = kind === 'cement' ? 30 : 70;
  for (let i = 0; i < n; i++) {
    const x = rand() * W, y = H * (0.15 + rand() * 0.7), w = 14 + rand() * 46, h = H * (0.18 + rand() * 0.32);
    const pts = Array.from({ length: 6 }, (_, k) => {
      const a = (k / 6) * Math.PI * 2 + rand() * 0.5;
      return [x + Math.cos(a) * w / 2 * (0.7 + rand() * 0.3), y + Math.sin(a) * h / 2 * (0.7 + rand() * 0.3)];
    });
    const l = 70 + rand() * 14;
    for (const dx of [-W, 0, W]) {
      ctx.fillStyle = hsl(40, 8, kind === 'cement' ? l - 8 : l);
      ctx.beginPath(); pts.forEach(([px, py], k) => (k ? ctx.lineTo(px + dx, py) : ctx.moveTo(px + dx, py))); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(40,30,20,.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
  speckle(ctx, W, H, rand, 9000, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.10)'], 1.6);
  if (kind === 'cement') grain(ctx, W, H, rand, 10, 'rgba(60,60,55,A)', 0.1, 0.25, 1, [0.8, 1.6]);   // trowel lines
}

// ---------------------------------------------------------------- hand-split oak shakes (roof and gables)
// "Hand split oak shingles (shakes)" four feet long (HABS data pages), laid about two feet to the weather. Two staggered
// courses per tile: 6 ft wide x 4 ft. v runs up the slope; each course's butt is at the bottom of its band.
const SHAKE_TILE = [6, 4];
function drawShakes(ctx, W, H, seed, tone = [32, 10, 46]) {
  const rand = rng(seed), shape = rng(seed + 1000);
  const courses = 2, ch = H / courses;
  ctx.fillStyle = '#211a14';
  ctx.fillRect(0, 0, W, H);
  for (let c = 0; c < courses; c++) {
    const yTop = c * ch;
    let x = -rand() * 60;
    while (x < W) {
      const w = W / 6 * (0.38 + rand() * 0.75);
      const l = tone[2] + (rand() - 0.5) * 12, s = tone[1] + rand() * 6, hh = tone[0] + rand() * 8;
      const short = shape() * ch * 0.03;                // hand-split butts do not make a straight line
      const draw = (xx) => {
        const g = ctx.createLinearGradient(0, yTop, 0, yTop + ch);
        g.addColorStop(0, hsl(hh, s, l - 10));
        g.addColorStop(0.75, hsl(hh, s, l));
        g.addColorStop(1, hsl(hh, s, l + 4));
        ctx.fillStyle = g;
        ctx.fillRect(xx + 2, yTop, w - 4, ch - 3 - short);
        // split grain: long streaks down the shake
        for (let i = 0; i < 9; i++) {
          ctx.strokeStyle = `rgba(30,22,14,${0.12 + rand() * 0.25})`;
          ctx.lineWidth = 0.8 + rand() * 1.8;
          const gx = xx + 4 + rand() * (w - 8);
          ctx.beginPath(); ctx.moveTo(gx, yTop); ctx.lineTo(gx + (rand() - 0.5) * 6, yTop + ch - 4); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,248,230,.10)';
        ctx.fillRect(xx + 2, yTop + ch - 10 - short, w - 4, 4);  // the butt catches the light
        ctx.fillStyle = 'rgba(0,0,0,.55)';
        ctx.fillRect(xx + 2, yTop + ch - 4 - short, w - 4, 4);    // shadow under the butt
        if (rand() < 0.15) {                                      // a split
          ctx.strokeStyle = 'rgba(15,10,6,.8)'; ctx.lineWidth = 2;
          const sx = xx + w * (0.3 + rand() * 0.4);
          ctx.beginPath(); ctx.moveTo(sx, yTop + ch * (0.3 + rand() * 0.3)); ctx.lineTo(sx + (rand() - 0.5) * 4, yTop + ch - 3); ctx.stroke();
        }
      };
      draw(x);
      if (x + w > W) draw(x - W);
      if (x < 0) draw(x + W);
      x += w;
    }
  }
  blotches(ctx, W, H, rand, 50, 30, 120, 'rgba(70,80,60,A)', 0.03, 0.09);        // lichen and weather
  blotches(ctx, W, H, rand, 40, 30, 120, 'rgba(15,12,10,A)', 0.04, 0.12);
  courseShadows(ctx, W, H, courses, 0.14, 0.5);
}

// The shadow each course's butts throw on the course below: a dark band fading down from the butt line (the top of
// each course in the canvas, which is where the course above ends).
function courseShadows(ctx, W, H, courses, depth, alpha) {
  const ch = H / courses;
  for (let c = 0; c < courses; c++) {
    const g = ctx.createLinearGradient(0, c * ch, 0, c * ch + ch * depth);
    g.addColorStop(0, `rgba(10,7,4,${alpha})`);
    g.addColorStop(1, 'rgba(10,7,4,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, c * ch, W, ch * depth);
  }
}

// ---------------------------------------------------------------- weatherboards (lapped clapboards)
// Tile 4 ft x 2 ft, five boards of about 4.8 in. to the weather. paint: 'white' | 'bare'.
const CLAP_TILE = [4, 2];
function drawClapboard(ctx, W, H, seed, paint) {
  const rand = rng(seed);
  const n = 5, bh = H / n;
  for (let i = 0; i < n; i++) {
    const y = i * bh;
    const l = paint === 'white' ? 90 + rand() * 4 : paint === 'grey' ? 50 + rand() * 12 : 52 + rand() * 10;
    const hue = paint === 'white' ? 45 : paint === 'grey' ? 38 : 30, sat = paint === 'white' ? 10 : paint === 'grey' ? 6 : 18;
    const g = ctx.createLinearGradient(0, y, 0, y + bh);
    g.addColorStop(0, hsl(hue, sat, l - 7));
    g.addColorStop(1, hsl(hue, sat, l + 1));
    ctx.fillStyle = g;
    ctx.fillRect(0, y, W, bh);
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fillRect(0, y + bh - 3, W, 3);                       // the lap's shadow line
    // butt joints
    let x = rand() * W;
    while (x < W) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x, y, 2, bh); x += W * (0.6 + rand() * 0.9); }
  }
  grain(ctx, W, H, rand, 50, 'rgba(60,50,40,A)', 0.04, paint === 'white' ? 0.08 : 0.2, 1);
  if (paint === 'white') blotches(ctx, W, H, rand, 50, 15, 60, 'rgba(120,110,90,A)', 0.03, 0.08);
}

// ---------------------------------------------------------------- boards: doors, shutters, floors, sheathing
// Vertical boards of random width with gaps; tile 3 ft wide x 8 ft. tone: [h, s, l].
const BOARD_TILE = [3, 8];
function drawBoards(ctx, W, H, seed, tone = [30, 22, 34], vertical = true) {
  const rand = rng(seed);
  ctx.fillStyle = '#1b130c';
  ctx.fillRect(0, 0, W, H);
  const across = vertical ? W : H, along = vertical ? H : W;
  let a = 0;
  while (a < across) {
    const bw = across / 3 * (0.55 + rand() * 0.6);
    const l = tone[2] + (rand() - 0.5) * 8, s = tone[1] + (rand() - 0.5) * 8, h = tone[0] + rand() * 6;
    ctx.fillStyle = hsl(h, s, l);
    if (vertical) ctx.fillRect(a + 2, 0, Math.min(bw, across - a) - 3, along); else ctx.fillRect(0, a + 2, along, Math.min(bw, across - a) - 3);
    for (let i = 0; i < 18; i++) {
      ctx.strokeStyle = `rgba(30,18,8,${0.08 + rand() * 0.16})`;
      ctx.lineWidth = 0.7 + rand() * 1.3;
      const g = a + 4 + rand() * (bw - 8), ph = rand() * 6;
      ctx.beginPath();
      for (let t = 0; t <= 1.0001; t += 0.04) {
        const p = g + Math.sin(ph + t * 7) * 2, q = t * along;
        vertical ? (t === 0 ? ctx.moveTo(p, q) : ctx.lineTo(p, q)) : (t === 0 ? ctx.moveTo(q, p) : ctx.lineTo(q, p));
      }
      ctx.stroke();
    }
    a += bw;
  }
  blotches(ctx, W, H, rand, 30, 20, 90, 'rgba(20,12,6,A)', 0.05, 0.15);
}

// Wide floor boards running along u, random butt joints; tile 4 ft x 8 ft (study model's floor, re-tuned for oak).
const FLOOR_TILE = [4, 8];
function drawFloor(ctx, W, H, seed, tone = [30, 28, 38]) {
  const rand = rng(seed);
  const boards = 6, bw = W / boards;
  ctx.fillStyle = '#21160d';
  ctx.fillRect(0, 0, W, H);
  for (let b = 0; b < boards; b++) {
    let y = -rand() * H * 0.6;
    while (y < H) {
      const len = H * (0.35 + rand() * 0.55);
      const l = tone[2] + (rand() - 0.5) * 9, s = tone[1] + (rand() - 0.5) * 10, hue = tone[0] + rand() * 7;
      const x0 = b * bw + 1, w = bw - 2;
      const draw = (yy) => {
        const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
        g.addColorStop(0, hsl(hue, s, l - 3)); g.addColorStop(0.5, hsl(hue, s, l + 2)); g.addColorStop(1, hsl(hue, s, l - 4));
        ctx.fillStyle = g;
        ctx.fillRect(x0, yy + 1, w, len - 2);
        for (let i = 0; i < 16; i++) {
          ctx.strokeStyle = `rgba(40,22,10,${0.06 + rand() * 0.12})`;
          ctx.lineWidth = 0.6 + rand() * 1.2;
          const gx = x0 + rand() * w, ph = rand() * 6;
          ctx.beginPath();
          for (let t = 0; t <= 1.0001; t += 0.05) { const px = gx + Math.sin(ph + t * 5) * 2.2, py = yy + t * len; t === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); }
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(0,0,0,.25)';
        ctx.fillRect(x0 + w * 0.25, yy + 8, 2, 2); ctx.fillRect(x0 + w * 0.7, yy + 8, 2, 2);
      };
      draw(y);
      if (y + len > H) draw(y - H);
      y += len;
    }
  }
  blotches(ctx, W, H, rand, 30, 30, 120, 'rgba(20,10,5,A)', 0.04, 0.12);
}

// Sawn or hewn timber for beams, posts, joists and rafters: grain along u. Tile 6 ft x 1 ft.
const TIMBER_TILE = [6, 1];
function drawTimber(ctx, W, H, seed, tone = [30, 20, 36]) {
  const rand = rng(seed);
  ctx.fillStyle = hsl(tone[0], tone[1], tone[2]);
  ctx.fillRect(0, 0, W, H);
  blotches(ctx, W, H, rand, 30, 15, 60, 'rgba(40,28,16,A)', 0.06, 0.18);
  grain(ctx, W, H, rand, 90, 'rgba(40,26,14,A)', 0.1, 0.3, 2);
  grain(ctx, W, H, rand, 30, 'rgba(235,220,195,A)', 0.04, 0.1, 2);
  checks(ctx, W, H, rand, 10, 160);
}

// ---------------------------------------------------------------- stone
// Limestone rubble in rough courses with lime mortar (foundations). Tile 4 ft x 2 ft.
const RUBBLE_TILE = [4, 2];
function drawRubble(ctx, W, H, seed, tone = [40, 10, 62], mortar = '#8d877a') {
  const rand = rng(seed);
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, W, H);
  speckle(ctx, W, H, rand, 6000, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.12)'], 1.5);
  const rows = 4, rh = H / rows;
  for (let r = 0; r < rows; r++) {
    let x = -rand() * 80;
    while (x < W) {
      const w = 50 + rand() * 120, h = rh * (0.72 + rand() * 0.22), y = r * rh + (rh - h) / 2 + (rand() - 0.5) * 6;
      const l = tone[2] + (rand() - 0.5) * 14;
      for (const dx of [0, W, -W]) {
        const xx = x + dx;
        if (xx > W || xx + w < 0) continue;
        ctx.fillStyle = hsl(tone[0] + rand() * 8, tone[1], l);
        ctx.beginPath();
        ctx.moveTo(xx + 4 + rand() * 6, y); ctx.lineTo(xx + w - 4 - rand() * 6, y + rand() * 4);
        ctx.lineTo(xx + w - rand() * 4, y + h - rand() * 4); ctx.lineTo(xx + rand() * 5, y + h); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(xx + 3, y + h - 4, w - 6, 3);
      }
      x += w + 4 + rand() * 6;
    }
  }
  blotches(ctx, W, H, rand, 40, 15, 60, 'rgba(60,55,45,A)', 0.05, 0.15);
}

// Rock-faced limestone in courses (coursed ashlar with the faces left rough and bulging, the joints thin): the Ryman's
// foundation ("rock-faced limestone coursed ashlar": NHL nomination; HABS TN-23 photograph 5). Tile 12 ft x 5.2 ft, four
// courses of 1.3 ft, blocks 1.6 to 3.8 ft long.
const ASHLAR_TILE = [12, 5.2];
function drawAshlarRock(ctx, W, H, seed) {
  const rand = rng(seed), courses = 4, ch = H / courses, pf = W / ASHLAR_TILE[0], joint = Math.max(3, pf * 0.04);
  ctx.fillStyle = '#8f897d';
  ctx.fillRect(0, 0, W, H);
  speckle(ctx, W, H, rand, 4000, ['rgba(0,0,0,.15)', 'rgba(255,255,255,.1)'], 1.5);
  for (let c = 0; c < courses; c++) {
    const y = c * ch + joint / 2, h = ch - joint;
    let x = -rand() * pf * 2;
    const x0 = x;
    while (x < x0 + W) {
      let w = Math.min(pf * (1.6 + rand() * 2.2), x0 + W - x);
      if (x0 + W - x - w < pf * 1.2) w = x0 + W - x;             // no sliver at the wrap: the last block takes it
      const l = 64 + (rand() - 0.5) * 10, hue = 38 + rand() * 8, sat = 6 + rand() * 5;
      const cx = x + w * (0.35 + rand() * 0.3), cy = y + h * (0.35 + rand() * 0.3);
      for (const dx of [0, -W, W]) {
        const bx = x + dx + joint / 2, bw = w - joint;
        if (bx > W || bx + bw < 0) continue;
        ctx.save();
        ctx.beginPath(); ctx.rect(bx, y, bw, h); ctx.clip();
        ctx.fillStyle = hsl(hue, sat, l);
        ctx.fillRect(bx, y, bw, h);
        // the rough face bulges: lighter toward its high point, darker toward the arrises
        const g = ctx.createRadialGradient(cx + dx, cy, 0, cx + dx, cy, Math.max(bw, h) * 0.75);
        g.addColorStop(0, 'rgba(255,250,240,.16)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(30,25,18,.28)');
        ctx.fillStyle = g;
        ctx.fillRect(bx, y, bw, h);
        // pitch-faced: broken facets, pits and the odd tool mark
        for (let i = 0; i < bw * h / 90; i++) {
          const px = bx + rand() * bw, py = y + rand() * h, s = 2 + rand() * 7;
          ctx.fillStyle = rand() < 0.55 ? `rgba(25,20,15,${0.05 + rand() * 0.12})` : `rgba(255,250,235,${0.05 + rand() * 0.1})`;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + s, py + rand() * s * 0.6); ctx.lineTo(px + rand() * s * 0.5, py + s); ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = 'rgba(20,16,12,.22)'; ctx.fillRect(bx, y + h - 3, bw, 3);   // shadow along the bed
        ctx.fillStyle = 'rgba(255,250,240,.12)'; ctx.fillRect(bx, y, bw, 2);
        ctx.restore();
      }
      x += w;
    }
  }
  blotches(ctx, W, H, rand, 30, 20, 90, 'rgba(60,55,45,A)', 0.04, 0.1);
}

// Sandstone / dressed stone (study model). Tile 2 ft.
const STONE_TILE = [2, 2];
function drawStone(ctx, W, H, seed) {
  const rand = rng(seed);
  ctx.fillStyle = '#ada188';
  ctx.fillRect(0, 0, W, H);
  blotches(ctx, W, H, rand, 60, 15, 90, 'rgba(90,80,60,A)', 0.05, 0.16);
  blotches(ctx, W, H, rand, 40, 15, 70, 'rgba(210,200,175,A)', 0.05, 0.15);
  speckle(ctx, W, H, rand, 25000, ['rgba(0,0,0,.12)', 'rgba(255,250,235,.12)', 'rgba(120,90,60,.12)'], 1.5);
  ctx.strokeStyle = 'rgba(70,60,45,.12)';
  for (let y = 0; y < H; y += 7 + rand() * 6) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y + rand() * 4 - 2); ctx.stroke(); }
}

// Lime plaster, off-white. Tile 4 ft.
const PLASTER_TILE = [4, 4];
function drawPlaster(ctx, W, H, seed, tint = '#efebe1') {
  const rand = rng(seed);
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, W, H);
  blotches(ctx, W, H, rand, 70, 20, 110, 'rgba(150,140,120,A)', 0.02, 0.06);
  speckle(ctx, W, H, rand, 6000, ['rgba(0,0,0,.035)', 'rgba(255,255,255,.08)'], 1.2);
}

// Standing-seam metal (study model); greyscale, tinted by the material colour.
const SEAM_TILE = [1.5, 1.5];
function drawSeams(ctx, W, H, seed) {
  const rand = rng(seed);
  ctx.fillStyle = '#e4e4e4';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(0,0,0,${0.015 + rand() * 0.03})`; ctx.fillRect(rand() * W, 0, 1 + rand() * 4, H); }
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 3, H);
  ctx.fillStyle = '#9a9a9a'; ctx.fillRect(3, 0, 3, H);
  ctx.fillStyle = '#c4c4c4'; ctx.fillRect(6, 0, 3, H);
}

// Wood shingles, sawn (later roofs). Tile 3 ft x 1 ft (two courses of 6 in.).
const SHINGLE_TILE = [3, 1];
function drawShingles(ctx, W, H, seed, tone = [28, 18, 40]) {
  const rand = rng(seed);
  ctx.fillStyle = '#1c150f';
  ctx.fillRect(0, 0, W, H);
  const courses = 2, ch = H / courses;
  for (let c = 0; c < courses; c++) {
    let x = -rand() * 40;
    while (x < W) {
      const w = W / 3 * (0.3 + rand() * 0.5), l = tone[2] + (rand() - 0.5) * 12;
      for (const dx of [0, W, -W]) {
        ctx.fillStyle = hsl(tone[0] + rand() * 6, tone[1], l);
        ctx.fillRect(x + dx + 1.5, c * ch, w - 3, ch - 3);
        ctx.fillStyle = 'rgba(0,0,0,.5)';
        ctx.fillRect(x + dx + 1.5, c * ch + ch - 4, w - 3, 4);
      }
      x += w;
    }
  }
  blotches(ctx, W, H, rand, 30, 15, 60, 'rgba(20,15,10,A)', 0.04, 0.12);
  courseShadows(ctx, W, H, courses, 0.16, 0.4);
}

// Grass. Tile 20 ft (study model).
const GRASS_TILE = [20, 20];
// A mown field, not a lawn: a darker, less even green with tufts, thinner dry patches and clover, so it does not read as
// one flat colour at a distance (pass 5, 2026-11-23).
function drawGrass(ctx, W, H, seed) {
  const rand = rng(seed);
  ctx.fillStyle = '#4a5d35';
  ctx.fillRect(0, 0, W, H);
  blotches(ctx, W, H, rand, 160, 40, 260, 'rgba(34,52,18,A)', 0.06, 0.2);        // lush, darker ground
  blotches(ctx, W, H, rand, 110, 30, 200, 'rgba(158,156,88,A)', 0.05, 0.16);     // drier, paler ground
  blotches(ctx, W, H, rand, 260, 6, 22, 'rgba(30,44,16,A)', 0.18, 0.4);          // tufts
  blotches(ctx, W, H, rand, 90, 5, 16, 'rgba(176,160,108,A)', 0.12, 0.3);        // thin, dry spots
  for (let i = 0; i < 100000; i++) {
    const x = rand() * W, y = rand() * H, l = 3 + rand() * 8, dry = rand() < 0.12;
    ctx.strokeStyle = dry ? hsl(48 + rand() * 12, 28 + rand() * 15, 40 + rand() * 18, 0.55) : hsl(70 + rand() * 34, 22 + rand() * 22, 15 + rand() * 24, 0.55);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rand() - 0.5) * 3.5, y - l); ctx.stroke();
  }
  for (let i = 0; i < 900; i++) {                                                // clover leaves
    const x = rand() * W, y = rand() * H;
    ctx.fillStyle = hsl(96 + rand() * 20, 30 + rand() * 15, 30 + rand() * 14, 0.7);
    for (let k = 0; k < 3; k++) { const a = k * 2.09 + rand(); ctx.beginPath(); ctx.arc(x + Math.cos(a) * 1.8, y + Math.sin(a) * 1.8, 1.6, 0, 6.28); ctx.fill(); }
  }
}

// Bare trodden earth (paths, dirt floors). Tile 12 ft.
const EARTH_TILE = [12, 12];
function drawEarth(ctx, W, H, seed) {
  const rand = rng(seed);
  ctx.fillStyle = '#7b6650';
  ctx.fillRect(0, 0, W, H);
  blotches(ctx, W, H, rand, 120, 30, 160, 'rgba(50,38,26,A)', 0.06, 0.18);
  blotches(ctx, W, H, rand, 80, 30, 140, 'rgba(170,150,120,A)', 0.05, 0.14);
  speckle(ctx, W, H, rand, 50000, ['rgba(0,0,0,.14)', 'rgba(255,245,225,.12)', 'rgba(90,70,45,.15)'], 2);
}

// Smoke: a plume rising from its foot (bottom middle), widening, drifting a little to one side and thinning out at the
// top, on a transparent card (kit.js smokePlume). One tile is the whole card.
function drawSmoke(ctx, W, H, seed) {
  const r = rng(seed);
  for (let k = 0; k < 140; k++) {
    const t = Math.pow(r(), 0.8), y = H * (0.97 - t * 0.9), drift = t * t * W * 0.22;
    const x = W * 0.5 + drift + (r() - 0.5) * W * (0.06 + t * 0.32), rad = W * (0.05 + t * 0.16) * (0.7 + r() * 0.6);
    const a = 0.16 * (1 - t) * (1 - t) + 0.02;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const l = 78 + r() * 14;
    g.addColorStop(0, `hsla(30,6%,${l}%,${a})`); g.addColorStop(1, `hsla(30,6%,${l}%,0)`);
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, 2 * rad, 2 * rad);
  }
}

// Flames: soft tongues of fire on a transparent card, for crossed cards drawn additively over a fire's logs (kit.js
// flameCards). One tile is the whole card (u and v 0..1).
function drawFlame(ctx, W, H, seed) {
  const r = rng(seed);
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 14; k++) {
    const x = W * (0.2 + r() * 0.6), h = H * (0.35 + r() * 0.55), w = W * (0.06 + r() * 0.1), y0 = H * 0.98;
    const g = ctx.createLinearGradient(0, y0, 0, y0 - h);
    g.addColorStop(0, 'rgba(255,230,160,0.55)'); g.addColorStop(0.35, 'rgba(255,150,40,0.45)'); g.addColorStop(1, 'rgba(160,30,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - w, y0);
    ctx.bezierCurveTo(x - w * 1.2, y0 - h * 0.4, x + (r() - 0.5) * w * 2, y0 - h * 0.7, x + (r() - 0.5) * w, y0 - h);
    ctx.bezierCurveTo(x + w * 0.6, y0 - h * 0.6, x + w * 1.3, y0 - h * 0.3, x + w, y0);
    ctx.closePath(); ctx.fill();
  }
  const g = ctx.createRadialGradient(W / 2, H * 0.95, 4, W / 2, H * 0.95, W * 0.45);
  g.addColorStop(0, 'rgba(255,200,120,0.5)'); g.addColorStop(1, 'rgba(255,90,10,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
}

// ---------------------------------------------------------------- the set
const SPECS = {
  // [canvas w, canvas h, draw(ctx, w, h, seed), tile ft, seed, options]
  logFace: [1024, 160, (c, w, h, s) => drawLogFace(c, w, h, s, [34, 14, 50]), LOG_TILE, 21],
  logFaceDark: [1024, 160, (c, w, h, s) => drawLogFace(c, w, h, s, [30, 16, 38]), LOG_TILE, 22],
  endGrain: [256, 256, drawEndGrain, [1, 1], 23],
  chinkMud: [512, 64, (c, w, h, s) => drawChink(c, w, h, s, 'mud'), CHINK_TILE, 24],
  chinkCement: [512, 64, (c, w, h, s) => drawChink(c, w, h, s, 'cement'), CHINK_TILE, 25],
  shakes: [1024, 682, drawShakes, SHAKE_TILE, 26],
  shakesUnder: [1024, 682, (c, w, h, s) => drawShakes(c, w, h, s, [30, 14, 30]), SHAKE_TILE, 27],
  clapWhite: [512, 256, (c, w, h, s) => drawClapboard(c, w, h, s, 'white'), CLAP_TILE, 28],
  clapBare: [512, 256, (c, w, h, s) => drawClapboard(c, w, h, s, 'bare'), CLAP_TILE, 29],
  clapGrey: [512, 256, (c, w, h, s) => drawClapboard(c, w, h, s, 'grey'), CLAP_TILE, 52],
  boards: [384, 1024, drawBoards, BOARD_TILE, 30],
  boardsGrey: [384, 1024, (c, w, h, s) => drawBoards(c, w, h, s, [35, 8, 44]), BOARD_TILE, 31],
  floorOak: [512, 1024, drawFloor, FLOOR_TILE, 32],
  floorPine: [512, 1024, (c, w, h, s) => drawFloor(c, w, h, s, [32, 34, 44]), FLOOR_TILE, 33],
  floorDark: [512, 1024, (c, w, h, s) => drawFloor(c, w, h, s, [26, 30, 26]), FLOOR_TILE, 34],
  timber: [1024, 170, drawTimber, TIMBER_TILE, 35],
  timberDark: [1024, 170, (c, w, h, s) => drawTimber(c, w, h, s, [26, 22, 26]), TIMBER_TILE, 36],
  rubble: [512, 256, drawRubble, RUBBLE_TILE, 37],
  rubbleLime: [512, 256, (c, w, h, s) => drawRubble(c, w, h, s, [42, 8, 90], '#cfccc4'), RUBBLE_TILE, 37],   // whitewashed
  stone: [512, 512, drawStone, STONE_TILE, 38],
  ashlarRock: [1024, 444, drawAshlarRock, ASHLAR_TILE, 56],
  flame: [256, 256, drawFlame, [1, 1], 57],
  smoke: [256, 512, drawSmoke, [1, 1], 58],
  plaster: [512, 512, drawPlaster, PLASTER_TILE, 39],
  plasterWarm: [512, 512, (c, w, h, s) => drawPlaster(c, w, h, s, '#e9dfc9'), PLASTER_TILE, 40],
  seams: [256, 256, drawSeams, SEAM_TILE, 41],
  shingles: [768, 256, drawShingles, SHINGLE_TILE, 42],
  grass: [1024, 1024, drawGrass, GRASS_TILE, 43],
  earth: [1024, 1024, drawEarth, EARTH_TILE, 44],
  brickRed: [1024, 978, (c, w, h, s) => drawBricks(c, w, h, 'red', s), BRICK_TILE, 45],
  brickDark: [1024, 978, (c, w, h, s) => drawBricks(c, w, h, 'dark', s), BRICK_TILE, 46],
  brickPainted: [1024, 978, (c, w, h, s) => drawBricks(c, w, h, 'painted', s), BRICK_TILE, 47],
  brickBump: [1024, 978, (c, w, h, s) => drawBricks(c, w, h, 'bump', s), BRICK_TILE, 48, { srgb: false }],
  brickRedRun: [1024, 978, (c, w, h, s) => drawBricks(c, w, h, 'red', s, 'running'), BRICK_TILE, 53],
  brickDarkRun: [1024, 978, (c, w, h, s) => drawBricks(c, w, h, 'dark', s, 'running'), BRICK_TILE, 54],
  brickRunBump: [1024, 978, (c, w, h, s) => drawBricks(c, w, h, 'bump', s, 'running'), BRICK_TILE, 55, { srgb: false }],
};

// ---------------------------------------------------------------- high detail (desktop screens only)
// On a capable screen the viewer asks, after the first frame, for each texture to be redrawn at up to twice the size (the
// same seeded pattern, sharper, with a fine grain over it) and for a relief (bump) map made from it: the brightness with
// its broad tones taken out, so checks, joints, gaps and shadow lines read as recessed. Phones keep the plain textures.
// RELIEF: name -> [bump scale, width of the broad tones taken out (feet), invert]. Bricks are inverted because their
// mortar is lighter than the brick. A model's own texture can carry { relief: [...] } in its options.
const RELIEF = {
  logFace: [1.1, 0.1], logFaceDark: [1.1, 0.1], endGrain: [0.8, 0.06], chinkMud: [1.3, 0.05], chinkCement: [0.8, 0.05],
  shakes: [1.8, 0.3], shakesUnder: [0.8, 0.3], clapWhite: [0.9, 0.2], clapBare: [1, 0.2], clapGrey: [1, 0.2],
  boards: [0.9, 0.1], boardsGrey: [0.9, 0.1], floorOak: [0.6, 0.12], floorPine: [0.6, 0.12], floorDark: [0.6, 0.12],
  timber: [0.9, 0.08], timberDark: [0.9, 0.08], rubble: [1.4, 0.15], rubbleLime: [1.4, 0.15], stone: [0.7, 0.05], plaster: [0.35, 0.12],
  ashlarRock: [1.5, 0.5],
  plasterWarm: [0.35, 0.12], seams: [0.7, 0.12], shingles: [1.4, 0.2],
  brickRed: [1.2, 0.1, true], brickDark: [1.2, 0.1, true], brickPainted: [0.7, 0.1],
  brickRedRun: [1.2, 0.1, true], brickDarkRun: [1.2, 0.1, true],
};
// FLAT: name -> radius (feet) of the broad tones taken out of the colour (flatten), for textures whose tile repeat showed.
const FLAT = { brickRed: 0.3, brickDark: 0.3, brickRedRun: 0.3, brickDarkRun: 0.3, shakes: 0.6, shakesUnder: 0.6,
  shingles: 0.4, rubble: 0.5 };
const GRAIN = 0.05;                                  // fine grain over a redrawn texture: +/- 2.5 % brightness per pixel
const MAX_PIXELS = 2.2e6;                             // a redrawn texture stays within about 1480 x 1480 pixels

// Box blur of a w x h array that wraps at the edges (the textures tile), radius r pixels.
function blurWrap(src, w, h, r) {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h), n = 2 * r + 1, md = (i, m) => ((i % m) + m) % m;
  for (let y = 0; y < h; y++) {
    const o = y * w;
    let s = 0;
    for (let k = -r; k <= r; k++) s += src[o + md(k, w)];
    for (let x = 0; x < w; x++) { tmp[o + x] = s / n; s += src[o + md(x + r + 1, w)] - src[o + md(x - r, w)]; }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let k = -r; k <= r; k++) s += tmp[md(k, h) * w + x];
    for (let y = 0; y < h; y++) { out[y * w + x] = s / n; s += tmp[md(y + r + 1, h) * w + x] - tmp[md(y - r, h) * w + x]; }
  }
  return out;
}

// A one-channel relief texture from an image's pixels: brightness minus its blur, scaled so two standard deviations
// span the range. Rows are flipped to match the canvas textures (flipY).
function reliefTexture(img, w, h, rPx, invert, like) {
  const d = img.data, n = w * h, L = new Float32Array(n);
  for (let i = 0; i < n; i++) L[i] = 0.2126 * d[4 * i] + 0.7152 * d[4 * i + 1] + 0.0722 * d[4 * i + 2];
  const B = blurWrap(L, w, h, Math.max(1, Math.round(rPx)));
  let ss = 0;
  for (let i = 0; i < n; i++) { L[i] -= B[i]; ss += L[i] * L[i]; }
  const k = (invert ? -1 : 1) * 64 / (Math.sqrt(ss / n) || 1), out = new Uint8Array(n);
  for (let y = 0; y < h; y++) {
    const a = y * w, b = (h - 1 - y) * w;
    for (let x = 0; x < w; x++) out[b + x] = Math.max(0, Math.min(255, 128 + k * L[a + x]));
  }
  const t = new THREE.DataTexture(out, w, h, THREE.RedFormat, THREE.UnsignedByteType);
  t.wrapS = like.wrapS; t.wrapT = like.wrapT;
  t.repeat.copy(like.repeat); t.offset.copy(like.offset);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = like.anisotropy;
  t.name = like.name + ' relief';
  t.needsUpdate = true;
  return t;
}

// Takes the broad tones out of a tiling texture, keeping the detail: brightness and colour that drift across the tile
// (a cluster of dark bricks, a run of header courses) repeat with the tile and read as a grid from a distance. The
// broad tones (a wrapping blur of radius rPx, worked out on a canvas f times smaller) are replaced by the tile's mean.
function flatten(ctx, W, H, rPx) {
  const f = Math.max(1, Math.round(rPx / 6)), sw = Math.max(4, Math.round(W / f)), sh = Math.max(4, Math.round(H / f));
  const sc = makeCanvas(sw, sh), sx = sc.getContext('2d', { willReadFrequently: true });
  sx.imageSmoothingQuality = 'high';
  sx.drawImage(ctx.canvas, 0, 0, sw, sh);
  const sd = sx.getImageData(0, 0, sw, sh).data, n = sw * sh, r = Math.max(1, Math.round(rPx / f / 1.7));
  const low = [0, 1, 2].map((c) => {
    const a = new Float32Array(n);
    for (let i = 0; i < n; i++) a[i] = sd[4 * i + c];
    return blurWrap(blurWrap(a, sw, sh, r), sw, sh, r);            // two box passes: a smooth bell
  });
  const mean = low.map((a) => a.reduce((x, y) => x + y, 0) / n);
  const img = ctx.getImageData(0, 0, W, H), d = img.data;
  for (let y = 0; y < H; y++) {
    const fy = (y + 0.5) * sh / H - 0.5, y0 = Math.floor(fy), ty = fy - y0, r0 = ((y0 % sh) + sh) % sh, r1 = (r0 + 1) % sh;
    for (let x = 0; x < W; x++) {
      const fx = (x + 0.5) * sw / W - 0.5, x0 = Math.floor(fx), tx = fx - x0, c0 = ((x0 % sw) + sw) % sw, c1 = (c0 + 1) % sw;
      const i = 4 * (y * W + x), a = (1 - tx) * (1 - ty), b = tx * (1 - ty), c = (1 - tx) * ty, e = tx * ty;
      for (let k = 0; k < 3; k++) {
        const L = low[k];
        d[i + k] = d[i + k] + mean[k] - (L[r0 * sw + c0] * a + L[r0 * sw + c1] * b + L[r1 * sw + c0] * c + L[r1 * sw + c1] * e);
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

// T.name makes (once) and returns the texture; T.all() lists those made so far; T.add(name, spec) registers a model's own.
// T.refine(name) (desktop): redraws that texture larger and makes its relief map; it returns { from, to, relief }:
// the texture it replaces, the new one (the materials must be pointed at it) and the relief map with its bump scale.
// From then on T.name returns the new texture.
export function makeTextures() {
  const made = {}, done = {};
  const specs = { ...SPECS };
  const make = (name) => {
    const [w, h, draw, tile, seed, opts] = specs[name];
    const c = makeCanvas(w, h), flat = (opts && opts.flat) || FLAT[name];
    const ctx = c.getContext('2d', { willReadFrequently: !!flat });
    draw(ctx, w, h, seed);
    if (flat) flatten(ctx, w, h, flat * w / tile[0]);
    const t = toTexture(c, tile, opts);
    t.name = name;
    if (name === 'endGrain' || name === 'flame') t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;   // flame: tiled, its bright foot came out again as streaks in the air above the fire
    return t;
  };
  const refine = (name) => {
    if (done[name] !== undefined || !made[name]) return done[name] || null;
    const [w, h, draw, tile, seed, opts = {}] = specs[name];
    const old = made[name], rel = opts.relief || RELIEF[name] || null;
    const s = Math.min(2, Math.sqrt(MAX_PIXELS / (w * h)));
    if (s < 1.4 && !rel) return (done[name] = null);
    let img, W = w, H = h, to = old;
    if (s >= 1.4) {                                  // redraw at the larger size, with the fine grain
      W = Math.round(w * s); H = Math.round(h * s);
      const g = opts.grain ?? (rel ? GRAIN : 0);
      const c = makeCanvas(W, H), ctx = c.getContext('2d', { willReadFrequently: !!(g || rel) });
      ctx.setTransform(W / w, 0, 0, H / h, 0, 0);
      draw(ctx, w, h, seed);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const flat = opts.flat || FLAT[name];
      if (flat) flatten(ctx, W, H, flat * W / tile[0]);
      if (g || rel) img = ctx.getImageData(0, 0, W, H);
      if (g) {
        const rand = rng(seed * 7 + 1), d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          const f = 1 + g * (rand() - 0.5);
          d[i] = d[i] * f; d[i + 1] = d[i + 1] * f; d[i + 2] = d[i + 2] * f;
        }
        ctx.putImageData(img, 0, 0);
      }
      to = old.clone();                              // same wrapping, repeat and settings; a new image (and GPU texture)
      to.source = new THREE.Source(c);
      to.needsUpdate = true;
      made[name] = to;
    } else {
      img = old.image.getContext('2d').getImageData(0, 0, w, h);
    }
    const relief = rel ? { map: reliefTexture(img, W, H, rel[1] * W / tile[0], rel[2], to), scale: rel[0] } : null;
    return (done[name] = { from: old, to, relief });
  };
  let quality = 'high';                              // the viewer's detail tier, for models that keep finer carving for it
  return new Proxy({}, {
    set(_, k, v) { if (k !== 'quality') return false; quality = v; return true; },
    get(_, k) {
      if (k === 'quality') return quality;
      if (k === 'all') return () => Object.values(made);
      if (k === 'add') return (name, spec) => { specs[name] = spec; };
      if (k === 'refine') return refine;
      if (k === 'refined') return (name) => done[name] !== undefined;
      if (k === 'helpers') return { rng, speckle, blotches, grain, checks, hsl, makeCanvas, toTexture };
      if (typeof k !== 'string' || !specs[k]) return undefined;
      return made[k] || (made[k] = make(k));
    },
  });
}

// ---------------------------------------------------------------- large grounds: breaking up the tile's repeat
// A field of grass or earth shows its 12-20 ft tile over and over toward the horizon. breakTiling(material) makes the
// ground's colour drift slowly across the field: a small, smooth noise (made once, 128 px, wrapping) is read at two large
// scales that do not divide each other (about 140 and 53 ft), and the colour is multiplied by up to +/- amp. One extra
// texture and two lookups in the ground's shader; nothing else changes. ftPerTile: the size of the map's tile in feet.
let MACRO = null;
function macroNoise() {
  if (MACRO) return MACRO;
  const n = 128, rand = rng(4242), a = new Float32Array(n * n);
  for (let i = 0; i < a.length; i++) a[i] = rand();
  let b = blurWrap(a, n, n, 6);
  b = blurWrap(b, n, n, 6);
  let lo = Infinity, hi = -Infinity;
  for (const v of b) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const out = new Uint8Array(n * n);
  for (let i = 0; i < out.length; i++) out[i] = Math.round(255 * (b[i] - lo) / (hi - lo || 1));
  const t = new THREE.DataTexture(out, n, n, THREE.RedFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.needsUpdate = true;
  return (MACRO = t);
}
export function breakTiling(material, { ftPerTile = 20, amp = 0.16 } = {}) {
  if (!material || !material.isMeshStandardMaterial || material.userData.macro) return;
  material.userData.macro = true;
  const uniforms = { macroMap: { value: macroNoise() }, macroK: { value: ftPerTile / 140 }, macroAmp: { value: amp } };
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.fragmentShader = 'uniform sampler2D macroMap; uniform float macroK; uniform float macroAmp;\n' + sh.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
#ifdef USE_MAP
      { float m1 = texture2D(macroMap, vMapUv * macroK).r, m2 = texture2D(macroMap, vMapUv * macroK * 2.63 + vec2(0.37, 0.71)).r;
        float m = m1 * 0.65 + m2 * 0.35;
        diffuseColor.rgb *= 1.0 + macroAmp * (2.0 * m - 1.0) * vec3(1.0, 0.95, 0.8); }   // drier and paler, or darker
#endif`);
  };
  material.customProgramCacheKey = () => 'macro';
  material.needsUpdate = true;
}

// ---------------------------------------------------------------- the viewers' side (models/viewer.js, study-viewer.js)
// The detail tier: 'high' on desktop-class screens (sharper textures with relief, finer trees), 'low' on phones,
// tablets and small or weak devices (the plain textures). want: 'low' | 'high' from ?quality=, or null.
export function qualityTier(renderer, want) {
  if (want === 'low' || want === 'high') return want;
  const touchOnly = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
  const small = Math.min(screen.width, screen.height) < 600;
  const weak = renderer.capabilities.maxTextureSize < 8192 || (navigator.deviceMemory || 8) < 4 || !!navigator.connection?.saveData;
  return touchOnly || small || weak ? 'low' : 'high';
}

// Every material in a scene, plus any a model keeps aside for its switches ({ name: material or [materials] }).
export function sceneMaterials(scene, extra = {}) {
  const mats = new Set();
  const add = (m) => { if (Array.isArray(m)) m.forEach(add); else if (m && m.isMaterial) mats.add(m); };
  scene.traverse((o) => add(o.material));
  Object.values(extra).forEach(add);
  return mats;
}

// Rough GPU memory of the textures the materials use now (MB): RGBA or one channel, plus a third for the mipmaps.
export function textureMemory(materials) {
  const seen = new Set();
  let b = 0;
  for (const m of materials) for (const k of ['map', 'bumpMap', 'normalMap', 'roughnessMap', 'alphaMap']) {
    const t = m[k], img = t && t.image;
    if (!img || seen.has(t.source)) continue;
    seen.add(t.source);
    b += (img.width || 0) * (img.height || 0) * (t.format === THREE.RedFormat ? 1 : 4) * 4 / 3;
  }
  return (b / 1048576).toFixed(1);
}

// Redraws the textures (one per idle moment) and keeps the materials pointed at the redrawn ones and their relief maps.
// Each redrawn texture is a new object, so every material using it (or a shifted copy of it) is moved to the new one.
// Finish switches can put an old texture back or make a new one: call soon() after each switch.
//   materials(): the materials to look after; busy(): true while the visitor drags or the camera flies (wait);
//   changed(): something to draw; finished(): every texture redrawn (called again after each soon()). stats: total
//   and longest step in ms.
export function makeUpgrader(T, { anisotropy = 8, materials, busy = () => false, changed = () => {}, finished = () => {} }) {
  const upgraded = new Map();                        // texture source -> T.refine's result (by old and new source)
  const copies = new WeakMap();                      // a texture -> its counterpart (redrawn copy or relief copy)
  const stats = { refine: 0, step: 0 };
  let refining = false, started = false;
  const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 300 }) : (f) => setTimeout(f, 30);
  const done = () => { refining = false; document.documentElement.dataset.csRefined = '1'; finished(); };
  function counterpart(t, src) {                     // src with t's own repeat and offset (a shifted copy), made once
    if (t === src || (t.offset.equals(src.offset) && t.repeat.equals(src.repeat) && t.wrapS === src.wrapS)) return src;
    let c = copies.get(t);
    if (!c || c.source !== src.source) {
      c = src.clone();
      c.offset.copy(t.offset); c.repeat.copy(t.repeat); c.wrapS = t.wrapS; c.wrapT = t.wrapT;
      c.needsUpdate = true;
      copies.set(t, c);
    }
    return c;
  }
  function upgradeMaterials() {
    for (const m of materials()) {
      for (const slot of ['map', 'bumpMap']) {
        const t = m[slot], r = t && upgraded.get(t.source);
        if (!r || t.source !== r.from.source || r.to === r.from || (slot === 'bumpMap' && m.userData.autoRelief)) continue;
        m[slot] = counterpart(t, r.to);
      }
      const r = m.map && upgraded.get(m.map.source);
      const rel = r && r.relief && m.map.source === r.to.source ? r.relief : null;
      if (rel && (!m.bumpMap || m.userData.autoRelief)) {
        const b = counterpart(m.map, rel.map);
        if (m.bumpMap !== b) {
          if (!m.bumpMap) m.needsUpdate = true;
          m.bumpMap = b; m.bumpScale = rel.scale; m.userData.autoRelief = true;
        }
      } else if (!rel && m.userData.autoRelief) {
        m.bumpMap = null; m.userData.autoRelief = false; m.needsUpdate = true;
      }
    }
  }
  function step() {                                  // one texture; true when there are none left
    const name = T.all().map((t) => t.name).find((n) => !T.refined(n));
    if (!name) return true;
    const t0 = performance.now();
    const r = T.refine(name);
    if (r) {
      upgraded.set(r.from.source, r); upgraded.set(r.to.source, r);
      r.to.anisotropy = anisotropy;
      if (r.relief) r.relief.map.anisotropy = anisotropy;
      if (r.from !== r.to) r.from.dispose();
    }
    upgradeMaterials();
    const dt = Math.round(performance.now() - t0);
    stats.refine += dt;
    stats.step = Math.max(stats.step, dt);
    changed();
    return false;
  }
  function soon() {
    if (!started) return;
    upgradeMaterials();
    if (refining) return;
    refining = true;
    const go = () => {
      if (busy()) { setTimeout(() => idle(go), 300); return; }
      if (step()) done(); else idle(go);
    };
    idle(go);
  }
  return {
    stats,
    get started() { return started; },
    start() { if (!started) { started = true; soon(); } },
    soon,
    all() { started = true; while (!step()); done(); },  // everything now (headless screenshots)
  };
}
