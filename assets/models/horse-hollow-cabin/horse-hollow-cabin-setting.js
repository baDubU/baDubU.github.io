// Where the Horse Hollow cabin stood: Horse Hollow, Wayne County, Kentucky, at each date. Used by
// horse-hollow-cabin-model.js.
//
// The place: "The land was in Wayne County, about twelve or fourteen miles south-east from Monticello, in a wild,
// narrow valley, called by the people 'Horse Hollow'" (Williams, Life of Elder John Smith, 1870, p. 67), "on the Little
// South Fork" of the Cumberland (p. 98). The hollow is the one that comes down to the Little South Fork at Parmleysville
// (USGS Geographic Names: Horse Hollow, a valley on the Parmleysville quadrangle, its mouth about 36.684 N, 84.756 W);
// the First Christian Church's account says the cabin stood "on a farm 16 miles from Monticello in an area called Horse
// Hollow" until it was moved to Monticello in the 1970s. The cabin's exact place in the hollow is not known, and the
// shape of the ground below is GUESS: a narrow hollow of the hills of the Little South Fork country, the cabin on a
// bench at the foot of the north slope, a creek before it.
//   1806   "as wild and rough a piece of wilderness as could be found" (p. 67). December: "A deep and heavy snow had
//          fallen during the night, and the shrubs and vines were weighed down" (p. 74). That winter Smith cleared "a
//          few acres ... girdling the larger trees, and cutting out the undergrowth of shrubs, whose pole-like trunks
//          he trimmed, and piled away for fencing" (p. 75). The trees (oak, hickory, poplar, beech; hemlocks by the
//          water) are GUESS.
//   1814   autumn, when he sold the farm: "During the eight or nine years that he had lived on the Little South Fork,
//          he had converted much of the forest into arable; he had built a hewed log-house for his family, put up a
//          good barn, and collected some little stock together" (p. 98). Williams names "his cornfield" (p. 92) and "the
//          rick" where his yoke of oxen stood (p. 88). The fields' places and sizes, the worm fences, the corn shocks,
//          the barn's form (two log cribs and a runway under one roof, the usual log barn of the region) and the
//          autumn woods are GUESS. Also by 1814, from earlier pages (the order of the book, about 1807-10): the stock lot,
//          "about four acres of ground; through this ran a small stream, across which a large beech tree had fallen"
//          (pp. 80-81); the log "by the edge of the forest" where he sat after working in his field (p. 80); his "log
//          heaps" (p. 88). Their places are GUESS. In 1814 the heaps are in the newest clearing, west of the
//          cornfield: he was still turning forest into arable (p. 98).
//   all    the settler's corner trees: "some straggling backwoodsman had acquired a title to it, notched the corner
//          trees with his ax" (p. 67). The tract's corners are not known; one is shown, its place and marks GUESS.
//   Dec 1806, the road: Smith went ahead of the ox-sledge "to cut open a road to his cabin" (p. 74): a track
//          trodden in the snow, with the cut brush at its sides, shown arriving and that evening.
import * as THREE from 'three';
import { V, Y, Geo, std, seeded, slab, frameP, logWall, makeCourses, drape } from '../kit.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const LEAF = ['#c4621c', '#d8922a', '#e0b438', '#a8341c', '#8c5a24', '#b88a2c', '#7a7a34', '#d07a26'];

// ------------------------------------------------------------------ textures
// Tree cards for the far woods: three hardwoods and a hemlock on a transparent atlas (four cells across); bare in
// winter, in their autumn leaves for 1814 (the same branches, the same seed).
function drawTreeCards(ctx, W, H, seed, rng, leaves) {
  const r = rng(seed), cw = W / 4, tips = [];
  const branch = (x, y, a, len, w, depth) => {
    const x1 = x + Math.sin(a) * len, y1 = y - Math.cos(a) * len;
    ctx.strokeStyle = `rgba(${70 + depth * 6},${64 + depth * 6},${58 + depth * 6},${Math.min(1, 0.55 + w / 6)})`;
    ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x1, y1); ctx.stroke();
    if (depth <= 2) tips.push([x1, y1, depth]);
    if (depth <= 0 || w < 0.6) return;
    const n = depth > 3 ? 3 : 2;
    for (let i = 0; i < n; i++) branch(x1, y1, a + (r() - 0.5) * 1.3 + (i - (n - 1) / 2) * 0.5, len * (0.62 + r() * 0.15), w * 0.62, depth - 1);
  };
  for (let c = 0; c < 3; c++) {
    const x = cw * (c + 0.5), base = H - 4;
    ctx.strokeStyle = '#5d564f'; ctx.lineWidth = 9 - c; ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x + (r() - 0.5) * 6, base - H * 0.45); ctx.stroke();
    for (let k = 0; k < 4; k++) branch(x, base - H * (0.3 + k * 0.08), (k - 1.5) * 0.45 + (r() - 0.5) * 0.3, H * 0.2, 6 - k * 0.6, 6);
  }
  if (leaves) {                                              // the crowns: blots of turning leaves round the twigs
    const lr = rng(seed + 7);
    for (const [x, y, d] of tips) {
      for (let k = 0; k < 4 - d; k++) {
        ctx.fillStyle = LEAF[Math.floor(lr() * LEAF.length)];
        ctx.globalAlpha = 0.75 + lr() * 0.25;
        ctx.beginPath(); ctx.ellipse(x + (lr() - 0.5) * 22, y + (lr() - 0.5) * 18, 4 + lr() * 8, 3 + lr() * 6, lr() * 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  const x = cw * 3.5;                                        // a hemlock: dark, conical, drooping tiers
  for (let k = 0; k < 18; k++) {
    const y = H - 20 - k * (H - 40) / 18, w = (cw * 0.42) * (1 - k / 19);
    ctx.fillStyle = `rgb(${34 + r() * 10},${56 + r() * 14},${42 + r() * 10})`;
    ctx.beginPath(); ctx.moveTo(x - w, y + 18); ctx.quadraticCurveTo(x, y - 30, x + w, y + 18); ctx.lineTo(x, y + 6); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#4a3c30'; ctx.fillRect(x - 4, H - 22, 8, 22);
}
// Fine twigs at the ends of the branches, drawn on a transparent square; for 1814 with their turning leaves.
function drawTwigs(ctx, W, H, seed, rng, leaves) {
  const r = rng(seed), tips = [];
  const twig = (x, y, a, len, w, d) => {
    const x1 = x + Math.sin(a) * len, y1 = y - Math.cos(a) * len;
    ctx.strokeStyle = `rgba(88,80,72,${0.55 + w / 3})`; ctx.lineWidth = Math.max(0.6, w); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x1, y1); ctx.stroke();
    if (d <= 2) tips.push([x1, y1]);
    if (d <= 0) return;
    for (let i = 0; i < 2 + (r() < 0.4 ? 1 : 0); i++) twig(x1, y1, a + (r() - 0.5) * 1.2, len * (0.6 + r() * 0.2), w * 0.7, d - 1);
  };
  for (let k = 0; k < 3; k++) twig(W / 2 + (r() - 0.5) * 20, H - 2, (k - 1) * 0.5 + (r() - 0.5) * 0.3, H * 0.3, 1.6, 6);
  if (!leaves) return;
  const lr = rng(seed + 5);
  for (const [x, y] of tips) {
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = LEAF[Math.floor(lr() * LEAF.length)];
      ctx.globalAlpha = 0.8 + lr() * 0.2;
      ctx.beginPath(); ctx.ellipse(x + (lr() - 0.5) * 9, y + (lr() - 0.5) * 9, 2.5 + lr() * 3.5, 1.8 + lr() * 2.5, lr() * 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function addSettingTextures(T) {
  const { rng, speckle, blotches, grain } = T.helpers;
  const snowBase = (ctx, W, H, r) => {
    ctx.fillStyle = '#f2f5f8'; ctx.fillRect(0, 0, W, H);
    blotches(ctx, W, H, r, 60, 30, 140, 'rgba(150,170,195,A)', 0.04, 0.12);
    blotches(ctx, W, H, r, 40, 20, 90, 'rgba(255,255,255,A)', 0.2, 0.4);
    for (let i = 0; i < 40; i++) {                            // wind ripples
      ctx.strokeStyle = `rgba(160,175,195,${0.04 + r() * 0.06})`; ctx.lineWidth = 2 + r() * 3;
      const y = r() * H; ctx.beginPath(); ctx.moveTo(0, y);
      for (let x = 0; x <= W; x += 32) ctx.lineTo(x, y + Math.sin(x / 60 + i) * 8);
      ctx.stroke();
    }
    speckle(ctx, W, H, r, 12000, ['rgba(255,255,255,.9)', 'rgba(170,185,205,.35)', 'rgba(120,130,150,.2)'], 1.6);
  };
  T.add('snow', [512, 512, (ctx, W, H, seed) => snowBase(ctx, W, H, rng(seed)), [16, 16], 801]);
  T.add('snowPatchy', [512, 512, (ctx, W, H, seed) => {
    const r = rng(seed);
    snowBase(ctx, W, H, r);
    blotches(ctx, W, H, r, 22, 25, 90, 'rgba(120,98,72,A)', 0.12, 0.3);        // leaf litter showing through
    blotches(ctx, W, H, r, 16, 12, 45, 'rgba(90,72,52,A)', 0.1, 0.28);
    for (let i = 0; i < 160; i++) {                                              // twigs
      ctx.strokeStyle = `rgba(60,48,36,${0.3 + r() * 0.4})`; ctx.lineWidth = 1 + r() * 1.5;
      const x = r() * W, y = r() * H, a = r() * 6.28, l = 8 + r() * 30;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
    }
  }, [16, 16], 802]);
  // December 1806: the road trodden in the snow: two ruts of the sledge's runners, the oxen's hoof-prints between them,
  // the snow pushed up and dirtied (u across the road, 0..1; v along it)
  T.add('snowTrack', [256, 512, (ctx, W, H, seed) => {
    const r = rng(seed);
    snowBase(ctx, W, H, r);
    blotches(ctx, W, H, r, 40, 10, 40, 'rgba(150,160,175,A)', 0.1, 0.25);
    for (const u of [0.24, 0.76]) {
      const g = ctx.createLinearGradient(W * (u - 0.09), 0, W * (u + 0.09), 0);
      g.addColorStop(0, 'rgba(120,130,150,0)'); g.addColorStop(0.5, 'rgba(105,112,128,.55)'); g.addColorStop(1, 'rgba(120,130,150,0)');
      ctx.fillStyle = g; ctx.fillRect(W * (u - 0.09), 0, W * 0.18, H);
    }
    for (let y = 0; y < H; y += 18 + r() * 10) for (const u of [0.42, 0.58]) {   // hoof-prints
      ctx.fillStyle = `rgba(${95 + r() * 30},${100 + r() * 25},${110 + r() * 20},.5)`;
      ctx.beginPath(); ctx.ellipse(W * (u + (r() - 0.5) * 0.06), y + r() * 8, 7, 9, 0, 0, Math.PI * 2); ctx.fill();
    }
    blotches(ctx, W, H, r, 14, 6, 20, 'rgba(110,90,70,A)', 0.05, 0.16);      // earth thrown up
    const e = ctx.createLinearGradient(0, 0, W, 0);                         // the snow banked up at the edges
    e.addColorStop(0, 'rgba(255,255,255,.7)'); e.addColorStop(0.1, 'rgba(255,255,255,0)'); e.addColorStop(0.9, 'rgba(255,255,255,0)'); e.addColorStop(1, 'rgba(255,255,255,.7)');
    ctx.fillStyle = e; ctx.fillRect(0, 0, W, H);
  }, [1, 1], 818]);
  // 1814: the woods' floor in autumn, browned grass and fallen leaves (the ground outside the fields)
  const leaves = (ctx, W, H, r, n, s) => {
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = LEAF[Math.floor(r() * LEAF.length)];
      ctx.globalAlpha = 0.35 + r() * 0.5;
      ctx.beginPath(); ctx.ellipse(r() * W, r() * H, s * (0.6 + r()), s * (0.35 + r() * 0.5), r() * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  T.add('groundAutumn', [512, 512, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#6c6440'; ctx.fillRect(0, 0, W, H);
    blotches(ctx, W, H, r, 50, 30, 120, 'rgba(128,96,52,A)', 0.2, 0.45);
    blotches(ctx, W, H, r, 30, 20, 80, 'rgba(78,90,46,A)', 0.15, 0.35);
    leaves(ctx, W, H, r, 2600, 3.2);
    speckle(ctx, W, H, r, 12000, ['rgba(40,34,20,.3)', 'rgba(210,180,120,.2)'], 1.6);
  }, [16, 16], 813]);
  // 1814: grass in the cleared fields, late in the year (the pasture)
  T.add('pasture', [512, 512, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#7e7c48'; ctx.fillRect(0, 0, W, H);
    blotches(ctx, W, H, r, 40, 20, 90, 'rgba(168,150,90,A)', 0.15, 0.4);
    blotches(ctx, W, H, r, 30, 15, 60, 'rgba(84,98,50,A)', 0.15, 0.35);
    for (let i = 0; i < 5000; i++) {                                            // blades
      const x = r() * W, y = r() * H, l = 3 + r() * 6, a = (r() - 0.5) * 0.9;
      ctx.strokeStyle = r() < 0.5 ? `rgba(180,166,104,${0.3 + r() * 0.4})` : `rgba(74,86,42,${0.3 + r() * 0.4})`;
      ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); ctx.stroke();
    }
    leaves(ctx, W, H, r, 260, 2.6);
    speckle(ctx, W, H, r, 8000, ['rgba(40,36,20,.25)', 'rgba(220,200,140,.18)'], 1.4);
  }, [12, 12], 814]);
  // 1814: the cornfield after the harvest: brown earth in hills along the rows, the stalks' stubble and fallen blades
  T.add('cornField', [512, 512, (ctx, W, H, seed) => {
    const r = rng(seed), rows = 4, rh = H / rows;
    ctx.fillStyle = '#6a563e'; ctx.fillRect(0, 0, W, H);
    blotches(ctx, W, H, r, 40, 20, 90, 'rgba(96,78,54,A)', 0.2, 0.45);
    for (let k = 0; k < rows; k++) {
      const y = (k + 0.5) * rh;
      const g = ctx.createLinearGradient(0, y - rh / 2, 0, y + rh / 2);
      g.addColorStop(0, 'rgba(0,0,0,.18)'); g.addColorStop(0.5, 'rgba(150,124,88,.25)'); g.addColorStop(1, 'rgba(0,0,0,.18)');
      ctx.fillStyle = g; ctx.fillRect(0, y - rh / 2, W, rh);
      for (let x = r() * 30; x < W; x += 32 + r() * 18) {                          // a hill of stubble every 3 ft or so
        for (let s = 0; s < 4; s++) {
          ctx.strokeStyle = `rgba(${170 + r() * 40},${146 + r() * 30},${92 + r() * 20},.85)`; ctx.lineWidth = 2;
          const a = r() * 6.28, l = 4 + r() * 8;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.6); ctx.stroke();
        }
      }
    }
    for (let i = 0; i < 220; i++) {                                                // fallen blades
      ctx.strokeStyle = `rgba(${176 + r() * 40},${150 + r() * 30},${96 + r() * 20},${0.4 + r() * 0.4})`; ctx.lineWidth = 2 + r() * 2;
      const x = r() * W, y = r() * H, a = r() * 6.28, l = 14 + r() * 28;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a + 0.4) * l * 0.5, y + Math.sin(a + 0.4) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
    }
    speckle(ctx, W, H, r, 9000, ['rgba(30,24,16,.3)', 'rgba(200,180,140,.2)', 'rgba(90,110,60,.25)'], 1.6);
  }, [12, 12], 815]);
  // corn stalks bound in a shock, and hay: straw-coloured, the stalks upright
  T.add('stalks', [256, 256, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#9c8452'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) {
      const x = r() * W, w = 1 + r() * 3;
      ctx.fillStyle = `hsl(${36 + r() * 10},${30 + r() * 20}%,${36 + r() * 30}%)`;
      ctx.fillRect(x, 0, w, H);
      ctx.fillRect(x - W, 0, w, H);
    }
    blotches(ctx, W, H, r, 20, 10, 40, 'rgba(60,48,28,A)', 0.1, 0.3);
    speckle(ctx, W, H, r, 3000, ['rgba(0,0,0,.2)', 'rgba(255,240,200,.15)'], 1.5);
  }, [1, 1], 816]);
  // hay on a rick: strands combed down its sides, a weathered, greyer crust toward the top (v 1)
  T.add('hayRick', [512, 512, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#8f7e55'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) {
      const x = r() * W, y = r() * H, l = 10 + r() * 26, a = Math.PI / 2 + (r() - 0.5) * 0.9, grey = (1 - y / H) * 0.6;
      const hue = 42 + r() * 10 - grey * 20, sat = 34 - grey * 22 + r() * 10, lit = 38 + r() * 26;
      ctx.strokeStyle = `hsla(${hue},${sat}%,${lit}%,${0.35 + r() * 0.45})`; ctx.lineWidth = 1 + r() * 1.2;
      for (const dx of [0, W, -W]) { ctx.beginPath(); ctx.moveTo(x + dx, y); ctx.lineTo(x + dx + Math.cos(a) * l * 0.4, y + Math.sin(a) * l); ctx.stroke(); }
    }
    blotches(ctx, W, H, r, 40, 15, 70, 'rgba(60,52,36,A)', 0.08, 0.22);
    speckle(ctx, W, H, r, 6000, ['rgba(0,0,0,.15)', 'rgba(255,240,200,.12)'], 1.5);
  }, [1, 1], 817]);
  // bark: grey-brown with long furrows (round poles, rails, the hollow's trees)
  T.add('bark', [256, 512, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#8c847a'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {
      const x = r() * W, w = 2 + r() * 6;
      ctx.fillStyle = `rgba(${30 + r() * 30},${26 + r() * 20},${20 + r() * 16},${0.35 + r() * 0.4})`;
      ctx.beginPath(); ctx.moveTo(x, 0);
      for (let y = 0; y <= H; y += 16) ctx.lineTo(x + Math.sin(y / 40 + i) * 4, y);
      ctx.lineTo(x + w, H); ctx.lineTo(x + w, 0); ctx.closePath(); ctx.fill();
    }
    blotches(ctx, W, H, r, 25, 10, 40, 'rgba(170,160,140,A)', 0.1, 0.3);
    speckle(ctx, W, H, r, 6000, ['rgba(0,0,0,.15)', 'rgba(230,220,200,.12)'], 2);
  }, [1.6, 3.2], 803]);
  // riven boards (the roofs, the rough door, the wagon's sides): split oak, the grain long and wandering, the edges uneven
  T.add('riven', [512, 1024, (ctx, W, H, seed) => {
    const r = rng(seed);
    let x = 0;
    while (x < W) {
      const w = 40 + r() * 50;
      ctx.fillStyle = `hsl(${28 + r() * 8},${18 + r() * 10}%,${46 + r() * 12}%)`; ctx.fillRect(x, 0, w, H);
      ctx.save(); ctx.beginPath(); ctx.rect(x, 0, w, H); ctx.clip();
      ctx.translate(x, 0); ctx.rotate(Math.PI / 2);
      grain(ctx, H, w, r, 26, 'rgba(70,50,30,A)', 0.12, 0.35, 5);
      ctx.restore();
      ctx.fillStyle = 'rgba(30,20,10,.55)'; ctx.fillRect(x, 0, 3, H);
      x += w;
    }
    blotches(ctx, W, H, r, 40, 20, 80, 'rgba(60,50,40,A)', 0.05, 0.18);
    speckle(ctx, W, H, r, 8000, ['rgba(0,0,0,.1)', 'rgba(255,240,220,.08)'], 2);
  }, [3, 6], 804]);
  // the chimney's stones: big, rough sandstone blocks laid in uneven courses, weathered grey-brown with dark joints and
  // lichen (PHOTO 07, 08, 12); each stone an irregular polygon with a lit top edge and a shaded bottom
  T.add('chimStone', [1024, 1024, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#3a342f'; ctx.fillRect(0, 0, W, H);
    let y = 0;
    while (y < H - 20) {
      const h = Math.min(H - y, 70 + r() * 90);
      let x = -r() * 120;
      while (x < W) {
        const w = 120 + r() * 220, l = 38 + r() * 24, hue = 26 + r() * 16;
        // a roughly squared block: four corners, each knocked off, the edges a little out of true
        const x0 = x + 4 + r() * 5, x1 = x + w - 4 - r() * 5, y0 = y + 4 + r() * 5, y1 = y + h - 4 - r() * 5, c = 6 + r() * 10;
        const pts = [[x0 + c, y0 + r() * 3], [(x0 + x1) / 2, y0 - 1 + r() * 4], [x1 - c * (0.5 + r()), y0 + r() * 4], [x1, y0 + c],
          [x1 + r() * 3 - 1.5, (y0 + y1) / 2], [x1 - r() * 4, y1 - c], [x1 - c, y1], [(x0 + x1) / 2, y1 - r() * 4], [x0 + c * (0.5 + r()), y1],
          [x0 + r() * 3, y1 - c], [x0 - 1 + r() * 3, (y0 + y1) / 2], [x0 + r() * 3, y0 + c]];
        for (const dx of [0, W, -W]) {
          const path = () => { ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px + dx, py) : ctx.moveTo(px + dx, py))); ctx.closePath(); };
          path(); ctx.fillStyle = `hsl(${hue},${8 + r() * 12}%,${l}%)`; ctx.fill();
          const g = ctx.createLinearGradient(0, y, 0, y + h);
          g.addColorStop(0, 'rgba(255,248,235,.18)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)');
          path(); ctx.fillStyle = g; ctx.fill();
        }
        x += w;
      }
      y += h;
    }
    blotches(ctx, W, H, r, 90, 15, 70, 'rgba(30,26,20,A)', 0.08, 0.28);
    blotches(ctx, W, H, r, 60, 8, 30, 'rgba(160,165,130,A)', 0.08, 0.22);          // lichen
    speckle(ctx, W, H, r, 60000, ['rgba(0,0,0,.2)', 'rgba(255,250,240,.16)', 'rgba(120,110,90,.2)'], 2.2);
  }, [8, 8], 805]);
  // a chimney of split sticks daubed with clay: the sticks' edges show through in courses
  T.add('stickClay', [512, 256, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#a7835f'; ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 28) {
      ctx.fillStyle = `rgba(90,62,40,${0.35 + r() * 0.2})`; ctx.fillRect(0, y + 18, W, 5 + r() * 4);
      for (let x = 0; x < W; x += 40) if (r() < 0.5) { ctx.fillStyle = 'rgba(120,96,70,.6)'; ctx.fillRect(x + r() * 30, y + 6, 20 + r() * 40, 10); }
    }
    blotches(ctx, W, H, r, 50, 10, 50, 'rgba(70,50,32,A)', 0.1, 0.3);
    blotches(ctx, W, H, r, 30, 10, 50, 'rgba(200,170,130,A)', 0.1, 0.3);
    speckle(ctx, W, H, r, 9000, ['rgba(0,0,0,.18)', 'rgba(255,240,210,.12)'], 2);
  }, [4, 2], 806]);
  T.add('treeCards', [1024, 512, (ctx, W, H, seed) => drawTreeCards(ctx, W, H, seed, rng, false), [1, 1], 809]);
  T.add('treeCardsAutumn', [1024, 512, (ctx, W, H, seed) => drawTreeCards(ctx, W, H, seed, rng, true), [1, 1], 809]);
  T.add('twigs', [256, 256, (ctx, W, H, seed) => drawTwigs(ctx, W, H, seed, rng, false), [1, 1], 811]);
  T.add('leavesAutumn', [256, 256, (ctx, W, H, seed) => drawTwigs(ctx, W, H, seed, rng, true), [1, 1], 811]);
}

export function settingMaterials(T) {
  const flatOn = (o) => std({ ...o, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  return {
    ground: std({ map: T.snow, color: 0xffffff, roughness: 0.95 }),
    groundFine: std({ map: T.snow, color: 0xffffff, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    snowCap: std({ map: T.snow, color: 0xffffff, roughness: 0.95 }),        // snow lying on things (hidden in 1814)
    water: std({ color: 0x2c3a40, roughness: 0.1, metalness: 0.2 }),
    barkTree: std({ map: T.bark, color: 0xd2cabf, roughness: 0.95 }),
    snag: std({ map: T.bark, color: 0xb4b0a8, roughness: 0.95 }),
    twigs: std({ map: T.twigs, alphaTest: 0.35, side: THREE.DoubleSide, color: 0xd8d0c6, roughness: 1 }),
    girdle: std({ color: 0xcdb48e, roughness: 0.9 }),
    cards: std({ map: T.treeCards, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 }),
    hemlock: std({ color: 0x2b4232, roughness: 0.95, side: THREE.DoubleSide }),
    rock: std({ map: T.chimStone, color: 0xbab2a6, roughness: 0.95 }),
    cornField: flatOn({ map: T.cornField, roughness: 1 }),
    pasture: flatOn({ map: T.pasture, roughness: 1 }),
    shock: std({ map: T.stalks, color: 0xe8dcc0, roughness: 1 }),
    track: std({ map: T.snowTrack, color: 0xffffff, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    beech: std({ map: T.bark, color: 0xc9c7c0, roughness: 0.85 }),       // beech bark: smooth and grey
    rootEarth: std({ map: T.earth, color: 0x8a7a66, roughness: 1 }),
    hay: std({ map: T.hayRick, color: 0xffffff, roughness: 1 }),
    stumpTop: std({ map: T.endGrain, color: 0xd8c4a4, roughness: 0.95 }),   // the cut: fresh that winter, grey by 1814 (apply)
    notch: std({ color: 0xb79a72, roughness: 0.9, side: THREE.DoubleSide }),  // the corner tree's notches, the wood weathered
    ashGrey: std({ color: 0x8c8780, roughness: 1 }),                         // a burned log heap's ashes
    chips: std({ map: T.endGrain, color: 0xe2cfae, roughness: 1, side: THREE.DoubleSide }),   // fresh chips and split faces
  };
}

// ------------------------------------------------------------------ the ground
// Horse Hollow: a valley along x that bends away at both ends, the cabin on a level bench at the foot of the north
// slope, the creek some 65 ft in front of it; the hillsides rise about 220-260 ft to the ridges (GUESS).
const axisZ = (x) => 120 * Math.pow(x / 650, 2);
const creekZ = (x) => 66 + 16 * Math.sin(x / 95 + 0.6) + 6 * Math.sin(x / 37);
function hollowY(x, z) {
  const zz = z - axisZ(x), zc = creekZ(x) - 0;
  const vary = 1 + 0.18 * Math.sin(x / 140 + 1.3) + 0.08 * Math.sin(x / 53);
  const cove = 1 - 0.45 * Math.exp(-Math.pow((x - 190) / 70, 2));           // a side hollow coming in from the north
  let y = -0.9;
  if (zz < -28) y += 225 * vary * cove * smooth(0, 330, -28 - zz);
  else if (zz < zc - 6) y -= 4.5 * smooth(25, zc - 6, zz);
  else if (zz < zc + 6) { const d = (zz - zc) / 6; y = -0.9 - 4.5 - 2.4 * (1 - d * d); }
  else y += -5.2 + 260 * vary * smooth(zc + 28, zc + 360, zz);
  y -= 0.008 * (x - Math.max(-50, Math.min(50, x)));
  const r = Math.hypot(x, z);
  // the slopes' bumps, a quarter as strong on the bottom; blended in (a step at the slopes' feet made the fields' grass
  // and the ground disagree, pass 5)
  const k = smooth(40, 130, r) * (0.25 + 0.75 * Math.max(smooth(-28, -60, zz), smooth(zc + 28, zc + 60, zz)));
  y += k * (3.2 * Math.sin(x * 0.041 + z * 0.023) * Math.cos(z * 0.037 - x * 0.011) + 1.6 * Math.sin(x * 0.093 + 1.7) * Math.sin(z * 0.081));
  return y;
}

// ------------------------------------------------------------------ the farm in 1814 (GUESS)
// In the hollow's own terms: x along it, zz across it from the foot of the north slope (zz = z - axisZ(x)). The fields
// lie on the bottom along the creek, a belt of trees left along its banks; the barn stands east of the cabin on the
// bench.
const zzOf = (x, z) => z - axisZ(x);
// The stock lot (WILLIAMS pp. 80-81): "about four acres of ground; through this ran a small stream". Here east of the
// barn, across the creek, from a little way up the north slope to the south one: about 700 by 250 ft, some four acres
// (GUESS). Its grass is drawn in two halves, either side of the creek's channel; one fence goes round the whole.
const LOT = { x0: 104, x1: 800, a: () => -60, b: (x) => creekZ(x) + 120 };
const FIELDS = [
  { id: 'corn', x0: -330, x1: -72, a: () => -22, b: (x) => creekZ(x) - 22, key: 'cornField', gate: 'x1' },
  { id: 'south', x0: -210, x1: 92, a: (x) => creekZ(x) + 22, b: (x) => creekZ(x) + 80, key: 'pasture', gate: 'a' },
  { id: 'lotN', x0: LOT.x0, x1: LOT.x1, a: LOT.a, b: (x) => creekZ(x) - 8, key: 'pasture', fence: false },
  { id: 'lotS', x0: LOT.x0, x1: LOT.x1, a: (x) => creekZ(x) + 8, b: LOT.b, key: 'pasture', fence: false },
];
// the beech fallen across the stream in the lot (WILLIAMS p. 81), its roots on the north bank (place GUESS)
const BEECH = { x0: 176, z0: 50, x1: 214, z1: 118 };
const BARN = { x0: 44, x1: 88, z0: -22, z1: -6, crib: 16 };
// the newest clearing in 1814, at the hollow's west end beyond the cornfield, and its log heaps [x, zz, burned down]
// (WILLIAMS pp. 88, 98; place GUESS)
const NEWCLEAR = { x0: -445, x1: -345, a: -42, b: (x) => creekZ(x) - 18 };
const HEAPS = [[-362, -15, false], [-388, 12, false], [-412, -22, true], [-428, 25, true]];
// one of the settler's corner trees (WILLIAMS p. 67), beside the way in where the 1806 road climbs out of the hollow
// (place GUESS)
const CORNER = { x: -140, z: 201 };
// where the puncheons were split that winter (WILLIAMS p. 76; place GUESS)
const PUNCH = { x: -54, z: -20 };
const RICK = { x: 80, z: 10 };                     // the rick, in the barn lot south of the barn, clear of the lot's fence
// young trees left out so the hemlock by the creek at the cornfield's east end (-146, 53) stands alone, seen from the
// field or across it (owner, 2026-11-23)
const LEFT_OUT = [[-134, 48], [-96, 50]];
// that hemlock, its boughs over the stream so that it seemed to stand in the water: set back midway between the stream
// and the field's fence, and a little smaller (2026-12-31)
const LONE = { x: -146, z: 53, back: 4, size: 0.8 };
// the road Smith cut to the cabin on the morning of December 10, 1806 (WILLIAMS p. 74): from the bowed shrubs before
// the door, south-west down the open way to the creek, across it and up the far slope (its line GUESS)
const ROAD = [[-1.6, 13.5], [-4, 24], [-12, 38], [-24, 52], [-36, 64], [-48, 78], [-62, 95], [-82, 120], [-106, 148], [-134, 178], [-162, 206]];
const inNewClearing = (x, z) => { const zz = zzOf(x, z); return x > NEWCLEAR.x0 && x < NEWCLEAR.x1 && zz > NEWCLEAR.a && zz < NEWCLEAR.b(x); };
function farmCleared(x, z) {
  const zz = zzOf(x, z), zc = creekZ(x);
  if (Math.hypot(x, z * 1.1) < 105) return true;                           // the first clearing, round the cabin
  if (x > -345 && x < 395 && zz > -30 && zz < zc - 18) return true;        // the bench and the bottom, this side
  if (x > -225 && x < 100 && zz > zc + 18 && zz < zc + 90) return true;    // the field across the creek
  if (x > LOT.x0 - 6 && x < LOT.x1 + 6 && zz > -66 && zz < zc + 126) return true;   // the stock lot, the stream's banks too
  if (inNewClearing(x, z)) return true;                                     // the newest clearing
  return false;
}
// a field's point at (u, v) in 0..1: u along the hollow, v across from the near edge to the far one
const fieldAt = (F, u, v) => {
  const x = F.x0 + (F.x1 - F.x0) * u, zz = F.a(x) + (F.b(x) - F.a(x)) * v;
  return [x, zz + axisZ(x)];
};

function gridMesh(M, key, name, fy, { x0, x1, z0, z1, step }) {
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
  const pos = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * step, z = z0 + j * step, k = j * (nx + 1) + i;
    pos.set([x, fy(x, z), z], k * 3); uv.set([x, -z], k * 2);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, M[key]);
  m.name = name;
  m.receiveShadow = true;
  return m;
}
// the creek's bed and banks: rows at set distances across the creek's line, columns every 6 ft along it
function creekStrip(M) {
  const D = [-30, -26, -22, -18, -15, -12, -10, -8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 18, 22, 26, 30];
  const xs = [];
  for (let x = -1100; x <= 1100; x += 6) xs.push(x);
  const pos = [], uv = [], idx = [], n = xs.length;
  for (let j = 0; j < D.length; j++) for (const x of xs) {
    const z = axisZ(x) + creekZ(x) + D[j];
    pos.push(x, hollowY(x, z), z); uv.push(x, -z);
  }
  for (let j = 0; j < D.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, M.groundFine);
  m.name = 'ground: the creek bed';
  m.receiveShadow = true;
  return m;
}
// The ground grid as drawn: 13-ft squares, each split into two triangles (gridMesh's a, c, b and b, c, d), the grid let
// down along the creek. Its surface departs from hollowY by up to a foot on the bumpy slopes, so what lies on the
// ground in sheets (the fields' grass) follows this instead.
const GRID = { x0: -1300, z0: -760, step: 13 };
const sunk = (x, z) => 3.5 * (1 - smooth(10, 26, Math.abs(zzOf(x, z) - creekZ(x))));
const gridY = (x, z) => hollowY(x, z) - sunk(x, z);
function groundMeshY(x, z) {
  const s = GRID.step, fi = (x - GRID.x0) / s, fj = (z - GRID.z0) / s, i = Math.floor(fi), j = Math.floor(fj), fx = fi - i, fz = fj - j;
  const X = GRID.x0 + i * s, Z = GRID.z0 + j * s;
  const ya = gridY(X, Z), yb = gridY(X + s, Z), yc = gridY(X, Z + s), yd = gridY(X + s, Z + s);
  return fx + fz <= 1 ? ya + (yb - ya) * fx + (yc - ya) * fz : yd + (yc - yd) * (1 - fx) + (yb - yd) * (1 - fz);
}
// a field laid over the ground: a grid bent to the field's edges, on the drawn ground and a little above it
function fieldMesh(M, F) {
  const nu = Math.ceil((F.x1 - F.x0) / 6), nv = Math.max(12, Math.ceil((F.b(F.x0) - F.a(F.x0)) / 6)), pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const [x, z] = fieldAt(F, i / nu, j / nv);
    const nearCreek = Math.abs(zzOf(x, z) - creekZ(x)) < 30;      // there the creek's finer strip is the ground drawn
    pos.push(x, (nearCreek ? Math.max(groundMeshY(x, z), hollowY(x, z)) : groundMeshY(x, z)) + 0.22, z); uv.push(x, -z);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) g.setIndex(idx.map((_, k) => idx[k - (k % 3) + [0, 2, 1][k % 3]]));   // face up
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, M[F.key]);
  m.name = `fields: ${F.id}`;
  m.receiveShadow = true;
  return m;
}

// A worm (zigzag) fence of split rails along a line of [x, z] points: panels about 10 ft long, their ends laid
// alternately to each side of the line, seven rails high, the rails of one panel crossing over the next at the corners.
function wormFence(g, pts, rand, skip = () => false) {
  const corners = [];
  let side = 1;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(L / 9.5)), nx = -(bz - az) / L, nz = (bx - ax) / L;
    for (let k = i ? 1 : 0; k <= n; k++) {
      const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n;
      corners.push([x + nx * 1.7 * side, z + nz * 1.7 * side]);
      side = -side;
    }
  }
  for (let i = 0; i < corners.length - 1; i++) {
    const [ax, az] = corners[i], [bx, bz] = corners[i + 1];
    if (skip((ax + bx) / 2, (az + bz) / 2)) continue;
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    const ya = hollowY(ax, az), yb = hollowY(bx, bz);
    for (let k = 0; k < 7; k++) {
      const h = 0.3 + k * 0.62 + (i % 2) * 0.31 + (rand() - 0.5) * 0.06;
      g.beam('rail', V(ax - ux * 0.7, ya + h, az - uz * 0.7), V(bx + ux * 0.7, yb + h + (rand() - 0.5) * 0.1, bz + uz * 0.7), 0.3, 0.26, { uvOff: [rand() * 4, 0] });
    }
  }
}

// A barn of two log cribs and a runway between them under one roof of riven boards held down by poles (GUESS: Williams
// says only "a good barn"). The cribs' doors open on the runway; their logs are not chinked.
function buildBarn(g, rand) {
  const B = BARN, t = 0.62, mid = (B.z0 + B.z1) / 2;
  const yb = Math.max(...[[B.x0, B.z0], [B.x1, B.z0], [B.x0, B.z1], [B.x1, B.z1], [(B.x0 + B.x1) / 2, mid]].map(([x, z]) => hollowY(x, z))) + 0.5;
  const keys = { log: ['log1', 'log2', 'log3'], end: 'end', chink: null };
  const wallP = (O, T_, N) => frameP(O, T_, Y, N.clone().negate());
  const A = makeCourses(yb, yb + 9.2, 11, { seed: 71, gapFrac: 0.3, jitter: 0.08 });
  const Bc = makeCourses(yb + 0.42, yb + 9.62, 11, { seed: 73, gapFrac: 0.3, jitter: 0.08 });
  const W = B.z1 - B.z0, door = [W / 2 - 2.2, W / 2 + 2.2, yb - 0.2, yb + 6.4];
  const cribs = [[B.x0, B.x0 + B.crib, 'e'], [B.x1 - B.crib, B.x1, 'w']];
  cribs.forEach(([x0, x1, open], c) => {
    const L = x1 - x0, wall = (O, T_, N, len, courses, holes, seed) => logWall(g, wallP(O, T_, N), { courses, t, holes, keys, ends: [-0.4, len + 0.4], seed, u0: 0, u1: len, bevel: 0.16 });
    wall(V(x0, 0, B.z1), V(1, 0, 0), V(0, 0, 1), L, A, [], 80 + c);
    wall(V(x1, 0, B.z1), V(0, 0, -1), V(1, 0, 0), W, Bc, open === 'e' ? [door] : [], 82 + c);
    wall(V(x1, 0, B.z0), V(-1, 0, 0), V(0, 0, -1), L, A, [], 84 + c);
    wall(V(x0, 0, B.z0), V(0, 0, 1), V(-1, 0, 0), W, Bc, open === 'w' ? [door] : [], 86 + c);
    for (const [x, z] of [[x0, B.z0], [x1, B.z0], [x0, B.z1], [x1, B.z1], [(x0 + x1) / 2, B.z0], [(x0 + x1) / 2, B.z1]]) {   // stone piers
      const y = hollowY(x, z);
      g.box('found', [x - 0.9, Math.min(y, yb) - 0.6, z - 0.9], [x + 0.9, yb + 0.05, z + 0.9]);
    }
  });
  // the plates: one long log along the front and the back, over both cribs and the runway
  const yt = yb + 9.7;
  for (const [z, T_, N, O] of [[B.z1, V(1, 0, 0), V(0, 0, 1), V(B.x0, 0, B.z1)], [B.z0, V(-1, 0, 0), V(0, 0, -1), V(B.x1, 0, B.z0)]]) {
    logWall(g, wallP(O, T_, N), { courses: [[yt, yt + 0.85]], t, keys, ends: [-0.6, B.x1 - B.x0 + 0.6], seed: 90 + z, u0: 0, u1: B.x1 - B.x0, bevel: 0.16 });
  }
  // the roof: riven boards over both slopes, weight poles, a comb along the ridge; board gables at the ends
  const ye = yt + 0.85, hs = W / 2 + 1.6, pitch = 0.72, xr0 = B.x0 - 1.4, xr1 = B.x1 + 1.4;
  const top = (z) => ye + 0.3 + (hs - Math.abs(z - mid)) * pitch;
  for (const s of [-1, 1]) {
    const zE = mid + s * hs, n = V(0, 1, s * pitch).normalize();
    const A0 = V(xr0, top(zE), zE), A1 = V(xr1, top(zE), zE), B1 = V(xr1, top(mid), mid), B0 = V(xr0, top(mid), mid), L = Math.hypot(hs, hs * pitch);
    g.quad('clapRoof', [A0, A1, B1, B0], [[xr0, 0], [xr1, 0], [xr1, L], [xr0, L]], n);
    const d = n.clone().multiplyScalar(-0.14);
    g.quad('underOld', [A0.clone().add(d), A1.clone().add(d), B1.clone().add(d), B0.clone().add(d)], [[xr0, 0], [xr1, 0], [xr1, L], [xr0, L]], n.clone().negate());
    g.quad('clapRoof', [A0, A1, A1.clone().add(d), A0.clone().add(d)], [[xr0, 0], [xr1, 0], [xr1, 0.14], [xr0, 0.14]], V(0, -pitch, s).normalize());
    for (const f of [0.08, 0.4, 0.72]) {
      const z = zE - s * hs * f, y = top(z) + 0.3;
      g.beam('pole', V(xr0 - 0.3, y, z), V(xr1 + 0.3, y, z), 0.4, 0.36, { up: n, uvOff: [rand() * 5, 0] });
    }
    for (const x of [xr0, xr1]) g.quad('underOld', [V(x, top(zE), zE), V(x, top(mid), mid), V(x, top(mid), mid).add(d), V(x, top(zE), zE).add(d)], [[0, 0], [L, 0], [L, 0.14], [0, 0.14]], V(Math.sign(x - (B.x0 + B.x1) / 2), 0, 0));
  }
  g.box('clapRoof', [xr0, top(mid) - 0.05, mid - 0.15], [xr1, top(mid) + 0.55, mid + 0.02]);
  for (const [x, s] of [[B.x0, -1], [B.x1, 1]]) {
    const pts = [[B.z0 - 0.3, yt + 0.2], [B.z1 + 0.3, yt + 0.2], [mid, top(mid) - 0.2]];
    const P = frameP(V(x + s * 0.05, 0, 0), V(0, 0, 1), Y, V(-s, 0, 0));
    slab(g, { front: 'doorOld', back: 'doorOld', side: 'doorOld' }, P, s < 0 ? pts.slice().reverse() : pts, { w0: 0, w1: 0.12, uv: (q) => [q[0], q[1]] });
  }
  return yb;
}

// ------------------------------------------------------------------ trees of the hollow, built in code
// A bare hardwood: a trunk and limbs that fork twice more, each part a tapered open cylinder (about 500 triangles).
// A cylinder's texture coordinates in feet (around it, along it), as the textures expect: their repeat is one over the
// tile's size in feet. Left at 0..1 a whole trunk took a fraction of one bark tile, so trunks and logs read as smooth
// grey pipes (audit, 2026-12-02). The offset varies the bark from one piece to the next.
function feetUV(c, around, along, off = 0) {
  const uv = c.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * around, uv.getY(i) * along + off);
  return c;
}
function segment(g, key, p0, p1, r0, r1, sides = 6) {
  const d = p1.clone().sub(p0), L = d.length();
  if (L < 1e-3) return;
  const c = feetUV(new THREE.CylinderGeometry(r1, r0, L, sides, 1, true), Math.PI * (r0 + r1), L, (p0.x * 0.73 + p0.z * 0.41) % 3.2);
  const q = new THREE.Quaternion().setFromUnitVectors(Y, d.normalize());
  const m = new THREE.Matrix4().compose(p0.clone().add(p1).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
  g.addBuffer(key, c, m);
}
// a log lying from p0 to p1: its bark, and its two cut ends showing the grain
function logPiece(g, p0, p1, r0, r1, key = 'barkTree', sides = 10) {
  segment(g, key, p0, p1, r0, r1, sides);
  const d = p1.clone().sub(p0).normalize();
  for (const [p, r, s] of [[p0, r0, -1], [p1, r1, 1]]) {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().multiplyScalar(s));
    g.addBuffer(key === 'fireLog' ? 'fireLog' : 'end', new THREE.CircleGeometry(r, sides), new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)));
  }
}
// How much deeper than a foot the trunks go: on the steep slopes the ground falls away by more than a foot across a big
// trunk, so that its cut-off end could show on the downhill side (2026-12-31).
const ROOTED = 1.6;
// girdled: the ring of bark cut away that winter; dead: a girdled tree years later (grey, no fine twigs)
export function bareTree(g, x, y, z, h, rand, { girdled = false, dead = false } = {}) {
  const bark = dead ? 'snag' : 'barkTree';
  // the trunk in three lengths, each bent a little; open-grown and young trees fork lower than old forest trees
  const R = 0.22 + h * 0.011, fork = 0.26 + rand() * 0.26;
  const pts = [V(x, y - 1, z)];
  let dir = V((rand() - 0.5) * 0.08, 1, (rand() - 0.5) * 0.08).normalize();
  for (const f of [0.34, 0.33, 0.13]) {
    dir = dir.clone().add(V((rand() - 0.5) * 0.12, 0, (rand() - 0.5) * 0.12)).normalize();
    pts.push(pts[pts.length - 1].clone().addScaledVector(dir, h * f));
  }
  const radii = [R * 1.15, R * 0.8, R * 0.5, R * 0.3];
  const foot = pts[0].clone().lerp(pts[1], -ROOTED / (h * 0.34));   // the trunk carried on down into the slope
  for (let i = 0; i < 3; i++) segment(g, bark, i ? pts[i] : foot, pts[i + 1], radii[i], radii[i + 1], i ? 5 : 7);
  const along = (k) => {                                     // a point at height fraction k up the trunk
    const t = Math.min(0.999, Math.max(0, k / 0.8)) * 3, i = Math.floor(t);
    return pts[i].clone().lerp(pts[i + 1], t - i);
  };
  const top = pts[3];
  if (girdled) segment(g, dead ? 'snag' : 'girdle', V(x, y + 3.6, z), V(x, y + 4.2, z), R * 1.05, R * 1.05, 10);
  const nl = (dead ? 3 : 5) + Math.floor(rand() * 3);
  for (let i = 0; i < nl; i++) {
    const k = fork + (i / nl) * (0.8 - fork) + rand() * 0.05, a = rand() * Math.PI * 2 + i * 2.4, tilt = 0.5 + rand() * 0.55;
    const p0 = along(k);
    const d1 = V(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt));
    const len = h * (0.24 + rand() * 0.12) * (1.2 - k * 0.6);
    const mid = p0.clone().addScaledVector(d1, len * 0.55).add(V(0, len * 0.06, 0));       // limbs curve upward
    const p1 = mid.clone().addScaledVector(d1.clone().add(V(0, 0.35, 0)).normalize(), len * 0.5);
    const r0 = R * (0.48 - k * 0.22);
    segment(g, bark, p0, mid, r0, r0 * 0.7, 5);
    segment(g, bark, mid, p1, r0 * 0.7, r0 * 0.4, 4);
    for (let j = 0; j < 3; j++) {
      const b = a + (j - 1) * 0.75 + (rand() - 0.5) * 0.4, bt = tilt * (0.55 + rand() * 0.55);
      const d2 = V(Math.cos(b) * Math.sin(bt), Math.cos(bt), Math.sin(b) * Math.sin(bt));
      const q0 = j === 1 ? p1 : p0.clone().lerp(mid, 0.6 + j * 0.15).lerp(p1, j * 0.3);
      const q1 = q0.clone().addScaledVector(d2, len * (0.42 + rand() * 0.22));
      segment(g, bark, q0, q1, r0 * 0.4, r0 * 0.15, 3);
      if (!dead) spray(g, q1, d2, len * 0.55, rand);
      for (let m = 0; m < 3; m++) {
        const c = b + (m - 1) * 0.9, ct = bt * (0.6 + rand() * 0.7);
        const d3 = V(Math.cos(c) * Math.sin(ct), Math.cos(ct), Math.sin(c) * Math.sin(ct));
        const s0 = q0.clone().lerp(q1, 0.4 + m * 0.22);
        if (!dead || m === 1) segment(g, bark, s0, s0.clone().addScaledVector(d3, len * (0.22 + rand() * 0.15)), r0 * 0.13, 0.025, 3);
      }
    }
  }
  segment(g, bark, top, top.clone().add(V((rand() - 0.5) * 3, h * (dead ? 0.05 : 0.12), (rand() - 0.5) * 3)), R * 0.3, 0.05, 4);
  if (!dead) spray(g, top.clone().add(V(0, h * 0.1, 0)), V(0, 1, 0), h * 0.12, rand);
  return { pts, radii };
}
// a spray of fine twigs at a branch's end: two crossed cards along the branch (their leaves in 1814)
function spray(g, p, dir, size, rand) {
  const d = dir.clone().normalize(), side = new THREE.Vector3().crossVectors(d, Y);
  if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
  side.normalize();
  const up2 = new THREE.Vector3().crossVectors(side, d).normalize();
  const base = p.clone().addScaledVector(d, -size * 0.15);
  for (const s of [side, side.clone().multiplyScalar(0.5).addScaledVector(up2, 0.87).normalize()]) {
    const a = base.clone().addScaledVector(s, -size / 2), b = base.clone().addScaledVector(s, size / 2);
    const c = b.clone().addScaledVector(d, size), e = a.clone().addScaledVector(d, size);
    g.quad('twigs', [a, b, c, e], [[0, 0], [1, 0], [1, 1], [0, 1]], new THREE.Vector3().crossVectors(s, d));
  }
  void rand;
}
function hemlock(g, x, y, z, h, rand, snow) {
  segment(g, 'barkTree', V(x, y - 1 - ROOTED, z), V(x, y + h * 0.3, z), 0.5 + h * 0.008, 0.35, 6);
  const n = 9;
  for (let k = 0; k < n; k++) {
    const yk = y + h * (0.12 + 0.82 * k / n), rk = h * 0.21 * (1 - k / (n + 1)) + 1.2, hk = h * 0.22;
    // a tier of drooping boughs: a cone whose rim is ragged, its tips lower than its notches
    const c = new THREE.ConeGeometry(rk, hk, 14, 2, true);
    const p = c.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), rr = Math.hypot(vx, vz);
      if (rr < 1e-3) continue;
      const ang = Math.atan2(vz, vx), j = 0.78 + 0.32 * Math.abs(Math.sin(ang * 3.5 + k * 1.7 + x)) + (rand() - 0.5) * 0.12;
      const droop = vy < 0 ? (j - 0.9) * hk * 0.35 : 0;
      p.setXYZ(i, vx * j, vy + droop, vz * j);
    }
    c.computeVertexNormals();
    c.rotateY(rand() * 3);
    g.addBuffer('hemlock', c, new THREE.Matrix4().makeTranslation(x, yk + hk / 2, z));
    if (snow && k % 2 === 0) g.addBuffer('snowCap', new THREE.ConeGeometry(rk * 0.55, hk * 0.22, 10, 1).rotateY(rand() * 3), new THREE.Matrix4().makeTranslation(x, yk + hk * 0.6, z));
  }
}
function card(g, x, y, z, h, cell, rand) {
  const w = h * (cell === 3 ? 0.42 : 0.62), a = rand() * Math.PI;
  for (const b of [a, a + Math.PI / 2]) {
    const dx = Math.cos(b) * w / 2, dz = Math.sin(b) * w / 2, u0 = cell / 4, u1 = (cell + 1) / 4;
    g.quad('cards', [V(x - dx, y - 0.5, z - dz), V(x + dx, y - 0.5, z + dz), V(x + dx, y + h, z + dz), V(x - dx, y + h, z - dz)],
      [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], V(-dz, 0, dx));
  }
}
// A stump: bark, flaring at the foot into its roots, cut a little aslant with the ax; the cut weathers grey over the
// years (stumpTop), or is fresh (end). They had looked like flat-topped tubs (audit, 2026-12-02).
// It takes exactly two numbers from the caller's stream, as the old stump did: the woods' places follow from that
// stream, and the owner reviewed them.
const stump = (g, x, y, z, rand0, snow, fresh = false) => {
  const u0 = rand0(), u1 = rand0(), rand = seeded(Math.floor(u0 * 9e5) + Math.floor(u1 * 9e3));
  const r = 0.7 + u0 * 0.5, h = 1.2 + u1 * 0.9, tilt = 0.12 + rand() * 0.12, a = rand() * 6.28;
  g.addBuffer('barkTree', feetUV(new THREE.CylinderGeometry(r, r * 1.3, h + 0.6, 9, 1, true), Math.PI * r * 2.3, h + 0.6, rand() * 3), new THREE.Matrix4().makeTranslation(x, y + h / 2 - 0.3, z));
  const top = new THREE.CircleGeometry(r * 1.02, 9).rotateX(-Math.PI / 2).rotateZ(tilt).rotateY(a);
  g.addBuffer(fresh ? 'end' : 'stumpTop', top, new THREE.Matrix4().makeTranslation(x, y + h, z));
  for (let k = 0; k < 4; k++) {                                // the roots, spreading into the ground
    const b = a + k * 1.57 + (rand() - 0.5) * 0.6, L = 0.7 + rand() * 0.7;
    segment(g, 'barkTree', V(x + Math.cos(b) * r * 0.6, y + 0.6, z + Math.sin(b) * r * 0.6), V(x + Math.cos(b) * (r + L), y - 0.45, z + Math.sin(b) * (r + L)), r * 0.5, r * 0.22, 5);
  }
  if (snow) g.addBuffer('snowCap', new THREE.CylinderGeometry(r * 0.95, r * 0.95, 0.2, 9), new THREE.Matrix4().makeTranslation(x, y + h + 0.1, z));
};

// ------------------------------------------------------------------ the setting
export function buildSetting(M, T, { D, root, lots }) {                 // lots: Monticello in 2011 and 2026, { group, ground }
  const group = new THREE.Group();
  group.name = 'setting (scenery)';
  root.add(group);
  const hollow = new THREE.Group(), farm = new THREE.Group();
  hollow.name = 'Horse Hollow'; farm.name = 'the farm (1814)';
  group.add(hollow, farm, ...Object.values(lots).map((l) => l.group));
  let here = null;                                                            // the lot shown, or null in the hollow
  const add = (grp, geo, name) => { if (geo.empty) return null; const m = geo.mesh(M, name); m.castShadow = true; m.receiveShadow = true; grp.add(m); return m; };

  // ================= the hollow
  // The 13-ft grid cannot draw the creek's 12-ft channel (it bridged it and hid the water in patches): the grid is let
  // down along the creek, and the bed and banks are drawn in a finer strip that follows the creek over it.
  const net = gridMesh(M, 'ground', 'ground (Horse Hollow)', gridY, { x0: GRID.x0, x1: 1300, z0: GRID.z0, z1: 900, step: GRID.step }), bed = creekStrip(M);
  hollow.add(net, bed);
  {
    const g = new Geo();                                       // the water, level across the channel, its edges under the banks
    for (let x = -1100; x < 1100; x += 6) {
      const za = creekZ(x) + axisZ(x), zb = creekZ(x + 6) + axisZ(x + 6), ya = hollowY(x, za) + 1.25, yb = hollowY(x + 6, zb) + 1.25;
      g.quad('water', [V(x, ya, za - 4.8), V(x + 6, yb, zb - 4.8), V(x + 6, yb, zb + 4.8), V(x, ya, za + 4.8)], [[0, 0], [1, 0], [1, 1], [0, 1]], Y);
    }
    const m = g.mesh(M, 'ground: creek');
    m.receiveShadow = true;
    hollow.add(m);
  }
  // the woods: near trees in code (the ring cleared that winter, the rest standing), far ones as cards. The trees on
  // the ground cleared by 1814 are kept apart (woodsF, cardsF) so the farm can leave them out.
  const rand = seeded(1784), ring = new Geo(), girdled = new Geo(), woods = new Geo(), woodsF = new Geo(), cards = new Geo(), cardsF = new Geo();
  const saplings = new Geo(), stumps = new Geo(), piles = new Geo(), rocks = new Geo(), NEWCUT = [];
  const inCreek = (x, z) => Math.abs(z - axisZ(x) - creekZ(x)) < 9;
  const CLEAR0 = 48, CLEAR1 = 105;
  // the way down to the creek, south-west of the cabin: no trees, so the views from that side see the cabin
  const inWay = (x, z) => { const a = Math.atan2(z, x) * 180 / Math.PI; return a > 104 && a < 152 && Math.hypot(x, z) < 300; };
  for (let gx = -760; gx <= 760; gx += 19) for (let gz = -640; gz <= 820; gz += 19) {
    const x = gx + (rand() - 0.5) * 19, z = gz + (rand() - 0.5) * 19, r = Math.hypot(x, z * 1.1);
    const roll = rand(), h = 40 + rand() * 42, y = hollowY(x, z);
    if (rand() < 0.14) continue;                                                            // gaps
    if (r > CLEAR0 && r < 160 && rand() < 0.32 && !inWay(x + 7, z + 6)) {                  // a young tree beside it
      const xs = x + 7 + rand() * 3, zs = z + 6 + rand() * 3;
      const alone = LEFT_OUT.some(([ax, az]) => Math.hypot(xs - ax, zs - az) < 3) || Math.abs(zzOf(xs, zs) - creekZ(xs)) < 7;   // drawn aside (none in the stream), so the other trees stay put
      const g = alone ? new Geo() : r < CLEAR1 ? ring : farmCleared(xs, zs) ? woodsF : woods;
      bareTree(g, xs, hollowY(xs, zs), zs, 14 + rand() * 14, rand);
    }
    if (r < CLEAR0 || inCreek(x, z) || inWay(x, z)) continue;                              // the clearing and the way down to the water
    const nearWater = Math.abs(z - axisZ(x) - creekZ(x)) < 45;
    const isHemlock = roll < (nearWater ? 0.2 : r < 160 ? 0.02 : 0.06);
    const cleared = farmCleared(x, z);
    if (inNewClearing(x, z)) NEWCUT.push([x, z]);                                           // felled by 1814: a fresh stump
    if (r < CLEAR1) {
      if (roll > 0.82 && !isHemlock) { bareTree(girdled, x, y, z, h * 1.1, rand, { girdled: true }); continue; }   // the big trees he girdled
      if (isHemlock) hemlock(ring, x, y, z, h * 0.8, rand, true); else bareTree(ring, x, y, z, h, rand);
      stump(Math.hypot(x - RICK.x, z - RICK.z) < 8 || Math.hypot(x - PUNCH.x, z - PUNCH.z) < 9 ? new Geo() : stumps, x, y, z, rand, true);   // none under the rick, nor where the puncheons were split
      if (rand() < 0.6) segment(saplings, 'barkTree', V(x + 6, y - 0.5, z + 4), V(x + 6.4, y + 8 + rand() * 6, z + 4.3), 0.16, 0.04, 4);
    } else if (r < 160) {
      const g = cleared ? woodsF : woods;
      const lone = isHemlock && Math.hypot(x - LONE.x, z - LONE.z) < 3, zt = lone ? z - LONE.back : z;
      if (isHemlock) hemlock(g, x, lone ? hollowY(x, zt) : y, zt, h * 0.85 * (lone ? LONE.size : 1), rand, true); else bareTree(g, x, y, z, h, rand);
    } else card(cleared ? cardsF : cards, x, y, z, h, isHemlock ? 3 : Math.floor(rand() * 3), rand);
  }
  // that winter's work: poles trimmed and piled for fencing, the brush heaped, a felled trunk (WILLIAMS p. 75)
  for (const [px, pz, a] of [[-48, 30, 0.3], [40, -36, -0.4], [58, 18, 1.2], [-30, -48, 1.6]]) {
    for (let k = 0; k < 14; k++) {
      const off = V(Math.cos(a + 1.57), 0, Math.sin(a + 1.57)).multiplyScalar((k % 5) * 0.45 - 0.9), yk = hollowY(px, pz) + 0.25 + Math.floor(k / 5) * 0.4;
      const d = V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(7 + rand());
      piles.beam('pole', V(px, yk, pz).add(off).sub(d), V(px, yk, pz).add(off).add(d), 0.32, 0.32, { uvOff: [rand() * 4, 0] });
    }
  }
  for (const [px, pz] of [[-62, -6], [66, -14], [22, 44]]) {
    for (let k = 0; k < 24; k++) {
      const a = rand() * 6.28, b = rand() * 1.2, L = 3 + rand() * 6, y0 = hollowY(px, pz);
      const p0 = V(px + (rand() - 0.5) * 4, y0 + rand() * 1.5, pz + (rand() - 0.5) * 4);
      segment(piles, 'barkTree', p0, p0.clone().add(V(Math.cos(a) * L * Math.cos(b), Math.sin(b) * L * 0.5 + 0.5, Math.sin(a) * L * Math.cos(b))), 0.12, 0.03, 3);
    }
  }
  segment(piles, 'barkTree', V(-70, hollowY(-70, 22) + 1.2, 22), V(-18, hollowY(-18, 34) + 0.9, 34), 1.25, 0.9, 9);
  // sandstone boulders on the slopes, none where the barn stands
  const inBarn = (x, z, m = 0) => x > BARN.x0 - 6 - m && x < BARN.x1 + 6 + m && z > BARN.z0 - 6 - m && z < BARN.z1 + 6 + m;
  for (let k = 0; k < 40; k++) {
    const x = (rand() - 0.5) * 900, z = (rand() < 0.5 ? -1 : 1) * (60 + rand() * 260) + 30, s = 3 + rand() * 7, y = hollowY(x, z);
    if (Math.hypot(x, z) < 70 || inBarn(x, z, s)) continue;
    rocks.addBuffer('rock', new THREE.DodecahedronGeometry(s, 0).scale(1.4, 0.6, 1), new THREE.Matrix4().makeTranslation(x, y + s * 0.05, z));
    rocks.addBuffer('snowCap', new THREE.SphereGeometry(s, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.25, 0.22, 0.9), new THREE.Matrix4().makeTranslation(x, y + s * 0.5, z));   // snow on top
  }
  // ---------------- the settler's corner tree, at every date (WILLIAMS p. 67: he "notched the corner trees with his
  // ax"): a big white oak on the far slope beside the way in, three notches cut one above another in its bark on the side
  // toward the hollow (place, tree and marks GUESS)
  const corner = new Geo();
  {
    const { x, z } = CORNER, y = hollowY(x, z), cr = seeded(67);
    const { pts, radii } = bareTree(corner, x, y, z, 78, cr);
    // its foot, flaring out into low ridges of root that follow the slope all round: without it the bare trunk, cut aslant
    // by so steep a slope, seemed to hang above it (2026-12-31)
    const flare = feetUV(new THREE.CylinderGeometry(1, 1, 1, 48, 10, true), Math.PI * radii[0] * 2.6, 3.2), fp = flare.attributes.position, turn = cr() * 6.28;
    for (let i = 0; i < fp.count; i++) {
      const t = 0.5 - fp.getY(i), a = Math.atan2(fp.getZ(i), fp.getX(i));          // t: 0 at the top, 1 under the ground
      const ridge = 0.5 + 0.5 * Math.cos(6 * a + turn + 0.9 * Math.sin(2 * a + turn)), out = t * t * (0.45 + 1.5 * ridge * ridge * t);
      const d = radii[0] * (0.78 + 0.2 * t) + out, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d;
      fp.setXYZ(i, X, groundMeshY(X, Z) + 3 * (1 - t) ** 1.5 - 0.35 * t, Z);
    }
    flare.computeVertexNormals();
    corner.addBuffer('barkTree', flare, new THREE.Matrix4());
    const n = V(12 - x, 0, 22 - z).normalize(), a0 = Math.atan2(n.z, n.x), seg = pts[1].clone().sub(pts[0]);
    for (const hy of [3.9, 4.6, 5.3]) {                          // each notch a band round the trunk's near side
      const f = (y + hy - pts[0].y) / seg.y, c = pts[0].clone().addScaledVector(seg, f), rr = radii[0] + (radii[1] - radii[0]) * f + 0.02;
      for (const [k0, k1, key] of [[-0.14, 0.16, 'notch'], [-0.22, -0.14, 'fireLog']]) {   // the cut, and its shadowed lip
        for (let k = 0; k < 6; k++) {
          const u0 = a0 - 0.48 + k * 0.16, u1 = u0 + 0.16, w = (u, dy) => V(c.x + Math.cos(u) * rr, c.y + dy, c.z + Math.sin(u) * rr);
          corner.quad(key, [w(u0, k0), w(u1, k0), w(u1, k1), w(u0, k1)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(Math.cos(u0 + 0.08), 0, Math.sin(u0 + 0.08)));
        }
      }
    }
  }
  add(hollow, corner, "trees: the settler's corner tree");
  // ---------------- December 1806: the clapboards "found piled in the woods close by" (WILLIAMS p. 75), on which the bed
  // was laid that evening: riven boards about 4 ft long, stacked in crossing layers under the snow, up the slope behind
  // the cabin (place GUESS). Arriving the pile is whole; that evening the top layers are gone to the bed.
  const clap = new Geo(), clapTop = new Geo(), clapSnow = new Geo();
  {
    const px = -20, pz = -52, py = hollowY(px, pz), cl = seeded(75);
    for (let layer = 0; layer < 14; layer++) {
      const g = layer < 10 ? clap : clapTop, across = layer % 2 === 1, yl = py + 0.05 + layer * 0.12;
      for (let k = 0; k < 7; k++) {
        const o = (k - 3) * 0.58 + (cl() - 0.5) * 0.1, L = 3.9 + cl() * 0.3, w = 0.48 + cl() * 0.08;
        const a = across ? [px - L / 2, yl, pz + o - w / 2] : [px + o - w / 2, yl, pz - L / 2];
        const b = across ? [px + L / 2, yl + 0.09, pz + o + w / 2] : [px + o + w / 2, yl + 0.09, pz + L / 2];
        g.box('clapRoof', a, b);
      }
      if (layer === 9 || layer === 13) (layer === 9 ? clapSnow : g).addBuffer('snowCap', new THREE.BoxGeometry(4.25, 0.3, 4.25).translate(0, 0.15, 0), new THREE.Matrix4().makeTranslation(px, yl + 0.09, pz));
    }
  }
  // that evening and winter: the fuel he "had provided" (p. 75): logs cut to the fireplace's length and faggots,
  // heaped against the east end by the chimney (place GUESS)
  const fuel = new Geo();
  {
    const fx = 13.2, fz = 6.4, fy = hollowY(fx, fz), fl = seeded(76);
    for (let k = 0; k < 16; k++) {
      const row = k % 4, layer = Math.floor(k / 4), r = 0.32 + fl() * 0.2;
      const c = V(fx + (row - 1.5) * 0.9 + (fl() - 0.5) * 0.2, fy + r + layer * 0.62, fz + (fl() - 0.5) * 0.5);
      const d = V(0, (fl() - 0.5) * 0.1, 1).normalize().multiplyScalar(1.9 + fl() * 0.4);
      logPiece(fuel, c.clone().sub(d), c.clone().add(d), r, r * 0.92, 'barkTree', 8);
    }
    for (let k = 0; k < 3; k++) {                                // faggots: bundles of sticks
      const c = V(fx + 3.4, fy + 0.35 + k * 0.55, fz - 0.8 + k * 0.7);
      for (let m = 0; m < 9; m++) segment(fuel, 'pole', c.clone().add(V((fl() - 0.5) * 0.5, (fl() - 0.5) * 0.4, -2.2)), c.clone().add(V((fl() - 0.5) * 0.6, (fl() - 0.5) * 0.4, 2.2)), 0.06, 0.04, 4);
    }
  }
  // that winter: "His ax and wedge prepared the puncheons in the forest" (p. 76): a log split in two with the wedge
  // still in the next, the halves flat face up, two puncheons waiting, the chips about (place GUESS)
  const punch = new Geo();
  {
    const px = PUNCH.x, pz = PUNCH.z, py = hollowY(px, pz), pl = seeded(77), dir = V(Math.cos(0.5), 0, Math.sin(0.5)), side = V(-dir.z, 0, dir.x);
    const half = (c, r, L, up, key = 'barkTree') => {     // a half log: its round back down (up = 1) or up (the log not yet apart)
      const geo = feetUV(new THREE.CylinderGeometry(r, r, L, 9, 1, true, 0, Math.PI), Math.PI * r, L, pl() * 3);
      const back = V(0, up ? -1 : 1, 0);                 // the cylinder's half bulges along its local x
      punch.addBuffer(key, geo, new THREE.Matrix4().makeBasis(back, dir, new THREE.Vector3().crossVectors(back, dir)).setPosition(c));
      const a = c.clone().addScaledVector(dir, -L / 2), b = c.clone().addScaledVector(dir, L / 2);   // the split face, flat
      punch.quad('puncheon', [a.clone().addScaledVector(side, -r), b.clone().addScaledVector(side, -r), b.clone().addScaledVector(side, r), a.clone().addScaledVector(side, r)], [[0, 0], [L, 0], [L, 2 * r], [0, 2 * r]], V(0, up ? 1 : -1, 0));
    };
    for (const [o, r] of [[-3.2, 0.75], [0, 0.8], [3.0, 0.72], [5.6, 0.7]]) half(V(px, py + r - 0.12, pz).addScaledVector(side, o), r, 9, true);
    logPiece(punch, V(px, py + 0.85, pz).addScaledVector(side, 9).addScaledVector(dir, -4.5), V(px, py + 0.8, pz).addScaledVector(side, 9).addScaledVector(dir, 4.5), 0.85, 0.8);   // the next log, the wedge in it
    punch.addBuffer('iron', new THREE.BoxGeometry(0.28, 0.5, 0.12), new THREE.Matrix4().makeTranslation(px + side.x * 9 + dir.x * 3, py + 1.75, pz + side.z * 9 + dir.z * 3));
    for (let k = 0; k < 60; k++) {                               // chips on the snow
      const a = pl() * 6.28, d = 1 + pl() * 6, cx = px + Math.cos(a) * d, cz = pz + Math.sin(a) * d, w = 0.15 + pl() * 0.25;
      punch.addBuffer('chips', new THREE.PlaneGeometry(w, w * 0.5).rotateX(-Math.PI / 2).rotateY(pl() * 6), new THREE.Matrix4().makeTranslation(cx, hollowY(cx, cz) + 0.05, cz));
    }
  }
  // ---------------- December 10, 1806: the road cut to the cabin (WILLIAMS p. 74): a trodden track 7 ft wide, the
  // brush cut at its sides (stubs with snow on them, the cut bushes thrown aside)
  const road = new Geo(), track = new Geo();
  {
    const rr = seeded(1210), pts = [];
    for (let i = 0; i < ROAD.length - 1; i++) {                 // the line in 3-ft steps
      const [ax, az] = ROAD[i], [bx, bz] = ROAD[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 3);
      for (let k = 0; k < n; k++) pts.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
    }
    pts.push(ROAD[ROAD.length - 1]);
    let along = 0;
    // the edges square to the way through each point (mean of the steps before and after it), so the bends are whole
    const edge = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l * 3.5, (b[0] - a[0]) / l * 3.5]; });
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L * 3.5, nz = (bx - ax) / L * 3.5, [ex, ez] = edge[i], [fx, fz] = edge[i + 1];
      const q = (x, z) => V(x, hollowY(x, z) + 0.12, z), v0 = along / 14, v1 = (along + L) / 14;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2, ford = Math.abs(zzOf(mx, mz) - creekZ(mx)) < 7.5;   // the ford: the water shows
      if (!ford) track.quad('track', [q(ax - ex, az - ez), q(ax + ex, az + ez), q(bx + fx, bz + fz), q(bx - fx, bz - fz)], [[0, v0], [1, v0], [1, v1], [0, v1]], Y);
      along += L;
      if (i % 4 === 0 && along < 170) for (const s of [-1, 1]) {   // the brush cut back at the sides
        const x = ax + s * nx * (1.25 + rr() * 0.4), z = az + s * nz * (1.25 + rr() * 0.4), y = hollowY(x, z);
        if (Math.abs(zzOf(x, z) - creekZ(x)) < 9) continue;   // none in the water
        segment(road, 'pole', V(x, y - 0.2, z), V(x + (rr() - 0.5) * 0.3, y + 0.9 + rr() * 0.5, z + (rr() - 0.5) * 0.3), 0.12, 0.09, 5);
        road.addBuffer('snowCap', new THREE.SphereGeometry(0.22, 8, 5).scale(1, 0.5, 1), new THREE.Matrix4().makeTranslation(x, y + 1.25, z));
        if (rr() < 0.5) for (let k = 0; k < 4; k++) {           // a cut bush thrown aside
          const a = rr() * 6.28, bx2 = x + s * nx * 0.5, bz2 = z + s * nz * 0.5;
          segment(road, 'pole', V(bx2, y + 0.3, bz2), V(bx2 + Math.cos(a) * 3, y + 0.5 + rr() * 0.6, bz2 + Math.sin(a) * 3), 0.07, 0.03, 4);
        }
      }
    }
  }
  const roadMesh = add(hollow, road, 'grounds: the road cut to the cabin (December 1806)'), trackMesh = drape(add(hollow, track, 'ground: the road trodden in the snow'), [net, bed], { lift: 0.12 });
  const clapMesh = add(hollow, clap, 'grounds: the pile of clapboards (1806)'), clapTopMesh = add(hollow, clapTop, 'grounds: the clapboards taken for the bed');
  const clapSnowMesh = add(hollow, clapSnow, 'grounds: snow on the clapboards left');
  const fuelMesh = add(hollow, fuel, 'grounds: the fuel (December 1806, that winter)'), punchMesh = add(hollow, punch, 'grounds: splitting the puncheons (that winter)');
  trackMesh.castShadow = false;
  const H = {
    ring: add(hollow, ring, 'trees: cleared that winter'), girdled: add(hollow, girdled, 'trees: girdled'),
    woods: add(hollow, woods, 'trees: woods'), woodsF: add(hollow, woodsF, 'trees: woods cleared by 1814'),
    saplings: add(hollow, saplings, 'trees: undergrowth'),
    stumps: add(hollow, stumps, 'grounds: stumps'), piles: add(hollow, piles, 'grounds: poles and brush'), rocks: add(hollow, rocks, 'grounds: rocks'),
  };
  for (const [k, geo, name] of [['cards', cards, 'trees: far woods (cards)'], ['cardsF', cardsF, 'trees: far woods cleared by 1814 (cards)']]) {
    if (geo.empty) continue;
    const m = geo.mesh(M, name);
    m.receiveShadow = false;
    hollow.add(m);
    H[k] = m;
  }

  // ================= the farm in 1814 (GUESS, after WILLIAMS pp. 88, 92, 98)
  for (const F of FIELDS) farm.add(fieldMesh(M, F));
  {
    const fr = seeded(1814), fence = new Geo(), shocks = new Geo(), fstumps = new Geo(), snags = new Geo(), barn = new Geo();
    // the fences round the fields, with a gap for a gate on the side toward the cabin
    for (const F of [...FIELDS.filter((f) => f.fence !== false), { ...LOT, id: 'lot', gate: 'x0' }]) {
      const n = Math.ceil((F.x1 - F.x0) / 24), edge = (v) => Array.from({ length: n + 1 }, (_, i) => fieldAt(F, i / n, v));
      const ring2 = [...edge(-0.04), ...edge(1.04).reverse()];
      ring2.push(ring2[0]);
      const gate = F.gate === 'x1' ? fieldAt(F, 1.0, 0.3) : F.gate === 'x0' ? fieldAt(F, 0, F.id === 'lot' ? 0.18 : 0.3) : fieldAt(F, 0.45, -0.04);
      wormFence(fence, ring2, fr, (x, z) => Math.hypot(x - gate[0], z - gate[1]) < 7);
    }
    // the corn cut and stood in shocks in the cornfield, among a few stumps not yet rotted out
    const C = FIELDS[0];
    for (let u = 0.04; u < 0.98; u += 18 / (C.x1 - C.x0)) for (let v = 0.12; v < 0.92; v += 0.2) {
      const [x, z] = fieldAt(C, u + (fr() - 0.5) * 0.01, v + (fr() - 0.5) * 0.04), y = hollowY(x, z), h = 6.2 + fr() * 1.2, r = 1.5 + fr() * 0.4;
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((fr() - 0.5) * 0.12, fr() * 6.28, (fr() - 0.5) * 0.12)).setPosition(x, y + h / 2 - 0.2, z);
      shocks.addBuffer('shock', new THREE.ConeGeometry(r, h, 11, 1, true), m);
      shocks.addBuffer('shock', new THREE.CylinderGeometry(r * 0.32, r * 0.36, 0.35, 11, 1, true), m.clone().multiply(new THREE.Matrix4().makeTranslation(0, h * 0.2, 0)));   // the band
    }
    // stumps in the fields, and the dead trees he girdled still standing in the pasture (the "deadening")
    for (const F of FIELDS) for (let k = 0; k < (F.id === 'corn' ? 8 : 16); k++) {
      const [x, z] = fieldAt(F, 0.05 + fr() * 0.9, 0.1 + fr() * 0.8);
      stump(fstumps, x, hollowY(x, z), z, fr, false);
    }
    const byId = Object.fromEntries(FIELDS.map((f) => [f.id, f]));
    for (const [id, u, v, h] of [['lotN', 0.08, 0.45, 58], ['lotN', 0.3, 0.3, 64], ['lotN', 0.55, 0.6, 52], ['lotS', 0.2, 0.55, 60], ['lotS', 0.45, 0.35, 66], ['south', 0.3, 0.6, 56], ['south', 0.75, 0.4, 50]]) {
      const [x, z] = fieldAt(byId[id], u, v);
      bareTree(snags, x, hollowY(x, z), z, h, fr, { girdled: true, dead: true });
    }
    // the barn, and the rick of hay beside it where "his tired yoke ... stood" (WILLIAMS p. 88)
    buildBarn(barn, fr);
    {
      // a hand-built stack round a pole (GUESS): narrow at the foot, swelling to about 9 ft across, drawn in to a
      // rounded peak some 11 ft up, its sides a little uneven; loose hay round its foot
      const { x, z } = RICK, y = hollowY(x, z) - 0.2;
      const prof = [[0.4, 0], [3.4, 0.15], [4.1, 1.6], [4.5, 3.6], [4.4, 5.6], [3.8, 7.4], [2.8, 8.9], [1.6, 10.1], [0.6, 10.9], [0.05, 11.2]];
      const geo = new THREE.LatheGeometry(prof.map(([rr, yy]) => new THREE.Vector2(rr, yy)), 28);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), a = Math.atan2(pz, px);
        const k = 1 + 0.05 * Math.sin(a * 5 + py * 0.9) + 0.035 * Math.sin(a * 11 - py * 1.7);
        p.setXYZ(i, px * k + py * 0.025, py, pz * k);     // lumpy, and leaning a little
      }
      geo.computeVertexNormals();
      barn.addBuffer('hay', geo, new THREE.Matrix4().makeTranslation(x, y, z));
      const foot = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), fp = foot.attributes.position;
      for (let i = 0; i < fp.count; i++) { const px = fp.getX(i), pz = fp.getZ(i), a = Math.atan2(pz, px), k = 4.7 + 0.8 * Math.sin(a * 3 + 1) + 0.5 * Math.sin(a * 7); fp.setXYZ(i, px * k, 0, pz * k); }
      barn.addBuffer('hay', foot, new THREE.Matrix4().makeTranslation(x, hollowY(x, z) + 0.05, z));   // loose hay round its foot
      segment(barn, 'pole', V(x, y, z), V(x + 0.35, y + 14.0, z + 0.1), 0.2, 0.14, 6);                 // the stack pole
    }
    // the plow (WILLIAMS p. 80, "he went back to his plowing"; p. 88, "as he plowed along"), stood in the barn's runway:
    // a shovel plow of the frontier kind, a wooden beam and two handles, an iron shovel on a wooden standard (form and
    // place GUESS)
    {
      const px = 66.5, pz = -13, py = hollowY(px, pz);
      const B0 = V(px - 3.2, py + 2.0, pz), B1 = V(px + 3.0, py + 1.55, pz);           // the beam, its nose to the east
      barn.beam('timberOld', B0, B1, 0.32, 0.36);
      const foot = V(px + 1.6, py + 0.25, pz);                                          // the standard and the shovel
      barn.beam('timberOld', V(px + 1.2, py + 1.75, pz), foot, 0.25, 0.3);
      barn.addBuffer('iron', new THREE.ConeGeometry(0.42, 1.1, 3, 1).rotateZ(-Math.PI / 2 - 0.5).scale(1, 1, 0.25), new THREE.Matrix4().makeTranslation(foot.x + 0.35, foot.y - 0.05, foot.z));
      for (const s of [-1, 1]) {                                                         // the handles
        barn.beam('timberOld', V(px + 0.6, py + 1.75, pz + s * 0.12), V(px - 3.9, py + 3.4, pz + s * 0.95), 0.16, 0.2);
      }
      barn.beam('timberOld', V(px - 2.6, py + 2.85, pz - 0.75), V(px - 2.6, py + 2.85, pz + 0.75), 0.1, 0.1);   // the rung
      barn.beam('iron', V(px + 3.0, py + 1.55, pz - 0.18), V(px + 3.0, py + 1.55, pz + 0.18), 0.12, 0.3);       // the clevis
    }
    // the beech fallen across the stream in the lot, its root plate torn up on the north bank, its crown broken over
    // the far bank (WILLIAMS p. 81: "across which a large beech tree had fallen"; the ox "was caught and held fast by
    // the prostrate branches")
    const fallen = new Geo();
    {
      // the bole spans the stream and forks just past it; the leader and the main limbs lie sprawled over the south
      // bank, sagging to the ground, two limbs on top broken off short; side limbs from the bole hang down into the
      // stream, where the ox "was caught and held fast by the prostrate branches" (WILLIAMS p. 81). By 1814 it has lain
      // six years or more: no twigs, the bark grey. Until 2026-12-02 the crown was a small fan of thin limbs at the
      // trunk's end (form GUESS)
      const { x0, z0, x1, z1 } = BEECH, dir = V(x1 - x0, 0, z1 - z0).normalize(), side = V(-dir.z, 0, dir.x);
      const y0 = hollowY(x0, z0) + 1.5, y1 = hollowY(x1, z1) + 1.0;
      const root = V(x0, y0 + 0.3, z0), tip = V(x1, y1, z1), at = (t) => root.clone().lerp(tip, t);
      const F = at(0.5);
      segment(fallen, 'beech', root, F, 1.65, 1.15, 14);
      segment(fallen, 'beech', F, tip, 0.95, 0.4, 10);                    // the leader
      const onGround = (p, r) => { p.y = Math.max(p.y, hollowY(p.x, p.z) + r * 0.8); return p; };
      for (const [a, rise, len] of [[-1.0, 0.1, 30], [-0.5, 0.3, 34], [0.45, 0.35, 32], [0.95, 0.05, 28], [0.2, 0.55, 24]]) {
        const d = dir.clone().applyAxisAngle(Y, a + (fr() - 0.5) * 0.2), p0 = F.clone().addScaledVector(dir, 1 + fr() * 5);
        const pts = [p0], rs = [0.85, 0.62, 0.42, 0.22];
        for (let k = 1; k <= 3; k++) {                                   // three lengths, arching, then down to the ground
          const q = p0.clone().addScaledVector(d, len * k / 3);
          q.y = p0.y + (hollowY(q.x, q.z) + rs[k] - p0.y) * (k / 3) + rise * len * 0.22 * Math.sin(k / 3 * Math.PI);
          pts.push(onGround(q, rs[k]));
        }
        for (let k = 0; k < 3; k++) segment(fallen, 'beech', pts[k], pts[k + 1], rs[k], rs[k + 1], 7);
        for (let k = 1; k <= 2; k++) for (const sgn of [-1, 1]) {        // the limbs off them, some broken short
          if (fr() < 0.25) continue;
          const b = d.clone().applyAxisAngle(Y, sgn * (0.6 + fr() * 0.5)).add(V(0, fr() * 0.25 - 0.05, 0)).normalize();
          const L2 = fr() < 0.3 ? 3 + fr() * 3 : 9 + fr() * 7, q1 = onGround(pts[k].clone().addScaledVector(b, L2), 0.12);
          segment(fallen, 'snag', pts[k], q1, rs[k] * 0.45, 0.1, 5);
          if (L2 > 8) for (let m = 0; m < 2; m++) {
            const q0 = pts[k].clone().lerp(q1, 0.5 + m * 0.3), d3 = b.clone().applyAxisAngle(Y, (fr() - 0.5) * 2.2).add(V(0, fr() * 0.3, 0)).normalize();
            segment(fallen, 'snag', q0, onGround(q0.clone().addScaledVector(d3, 3 + fr() * 4), 0.05), 0.09, 0.03, 4);
          }
        }
      }
      for (const t of [0.56, 0.68]) {                                       // limbs on top, broken off short
        const p0 = at(t).add(V(0, 0.7, 0)), d = side.clone().multiplyScalar(t > 0.6 ? 0.4 : -0.3).add(V(0, 1, 0)).normalize();
        segment(fallen, 'beech', p0, p0.clone().addScaledVector(d, 5 + fr() * 3), 0.55, 0.42, 7);
      }
      for (const [t, sgn] of [[0.3, 1], [0.38, -1], [0.44, 1]]) {           // side limbs off the bole, hanging into the stream
        const p0 = at(t), p1 = p0.clone().addScaledVector(side, sgn * (9 + fr() * 5)).addScaledVector(dir, 3 + fr() * 4);
        p1.y = hollowY(p1.x, p1.z) + 0.3;
        segment(fallen, 'beech', p0, p1, 0.4, 0.15, 6);
        const pm = p0.clone().lerp(p1, 0.6);
        for (let m = 0; m < 3; m++) segment(fallen, 'snag', pm, onGround(pm.clone().add(V((fr() - 0.5) * 7, fr() * 2, (fr() - 0.5) * 7)), 0.05), 0.1, 0.03, 4);
      }
      // the root plate torn up on edge: a rough clod of earth and roots, taller than a man
      const plate = new THREE.DodecahedronGeometry(1, 1), pp = plate.attributes.position;
      for (let i = 0; i < pp.count; i++) { const k = 1 + 0.18 * Math.sin(pp.getX(i) * 7 + pp.getY(i) * 5) * Math.cos(pp.getZ(i) * 6); pp.setXYZ(i, pp.getX(i) * k * 4.6, pp.getY(i) * k * 4.0, pp.getZ(i) * k * 1.1); }
      plate.computeVertexNormals();
      fallen.addBuffer('rootEarth', plate.rotateY(Math.atan2(dir.x, dir.z)), new THREE.Matrix4().makeTranslation(x0 - dir.x * 0.8, y0 + 2.2, z0 - dir.z * 0.8));
      for (let k = 0; k < 9; k++) {                       // roots torn out round the plate
        const a = k / 9 * Math.PI * 2, o = V(x0, y0 + 1.6, z0).addScaledVector(side, Math.cos(a) * 4.2).add(V(0, Math.sin(a) * 4.2, 0));
        segment(fallen, 'snag', o, o.clone().addScaledVector(dir, -1.5 - fr() * 1.5).add(V((fr() - 0.5) * 2, (fr() - 0.3) * 1.5, (fr() - 0.5) * 2)), 0.25, 0.05, 4);
      }
    }
    // the log "by the edge of the forest" at his field, where he sat to rest and found the rattlesnake (WILLIAMS p. 80):
    // here under the woods at the cornfield's north side, a few yards past its fence, lying aslant, its branches broken
    // short (place GUESS)
    {
      const x = -232, z = -36 + axisZ(-232), a = 0.42, d = V(Math.cos(a), 0, -Math.sin(a));
      const e0 = V(x, 0, z).addScaledVector(d, -10), e1 = V(x, 0, z).addScaledVector(d, 10);
      e0.y = hollowY(e0.x, e0.z) + 0.9; e1.y = hollowY(e1.x, e1.z) + 0.7;
      logPiece(fallen, e0, e1, 1.05, 0.8);
      for (const [t, ang, up] of [[0.55, 1.2, 0.6], [0.72, -1.4, 0.3], [0.86, 0.9, 0.9]]) {
        const q0 = e0.clone().lerp(e1, t), dd = d.clone().applyAxisAngle(Y, ang).add(V(0, up, 0)).normalize();
        segment(fallen, 'snag', q0, q0.clone().addScaledVector(dd, 1.8 + fr()), 0.24, 0.15, 5);
      }
    }
    // his log heaps (WILLIAMS p. 88: "as he piled up his log heaps"): in the newest clearing at the hollow's west end,
    // the trees felled, the logs rolled together crosswise with the brush on top to be burned, two burned down to ash
    // and charred ends; fresh stumps where the trees stood (NEWCLEAR; places GUESS)
    const fresh = new Geo();
    for (const [hx, hzz, burnt] of HEAPS) {
      const hz = hzz + axisZ(hx), hy = hollowY(hx, hz), n = burnt ? 7 : 14, turn = fr() * 3;
      for (let k = 0; k < n; k++) {
        const layer = Math.floor(k / 4), a = turn + (layer % 2 ? Math.PI / 2 : 0) + (fr() - 0.5) * 0.45;
        const off = ((k % 4) - 1.5) * 1.8 + (fr() - 0.5) * 0.6, len = 10 + fr() * 6, r = 0.45 + fr() * 0.4;
        const c = V(hx + Math.sin(a) * off, hy + r + layer * (burnt ? 0.5 : 1.05), hz + Math.cos(a) * off);
        const d = V(Math.cos(a), (fr() - 0.5) * 0.12, -Math.sin(a)).normalize().multiplyScalar((burnt ? len * 0.6 : len) / 2);
        logPiece(fresh, c.clone().sub(d), c.clone().add(d), r, r * 0.85, burnt && fr() < 0.75 ? 'fireLog' : 'barkTree');
      }
      if (burnt) fresh.addBuffer('ashGrey', new THREE.CircleGeometry(7, 18).rotateX(-Math.PI / 2), new THREE.Matrix4().makeTranslation(hx, hy + 0.06, hz));
      else for (let k = 0; k < 22; k++) {                       // the brush thrown on top
        const a = fr() * 6.28, top = V(hx + (fr() - 0.5) * 4, hy + 3.4 + fr() * 1.2, hz + (fr() - 0.5) * 4);
        segment(fresh, 'snag', top, top.clone().add(V(Math.cos(a) * (4 + fr() * 4), (fr() - 0.6) * 2.5, Math.sin(a) * (4 + fr() * 4))), 0.12, 0.03, 4);
      }
    }
    const nearHeap = (x, z) => HEAPS.some(([hx, hzz]) => Math.hypot(x - hx, z - hzz - axisZ(hx)) < 11);
    for (const [x, z] of NEWCUT) if (!nearHeap(x, z)) stump(fresh, x, hollowY(x, z), z, fr, false, true);
    for (let k = 0; k < 10; k++) {                              // and the smaller trees' stumps between them
      const x = NEWCLEAR.x0 + 8 + fr() * (NEWCLEAR.x1 - NEWCLEAR.x0 - 16), zz = NEWCLEAR.a + 6 + fr() * (NEWCLEAR.b(x) - NEWCLEAR.a - 12), z = zz + axisZ(x);
      if (!nearHeap(x, z)) stump(fresh, x, hollowY(x, z), z, fr, false, true);
    }
    add(farm, fresh, 'farm: the newest clearing, its log heaps and stumps');
    add(farm, fallen, 'farm: the fallen beech, the log');
    add(farm, fence, 'farm: worm fences');
    add(farm, shocks, 'farm: corn shocks');
    add(farm, fstumps, 'farm: stumps');
    add(farm, snags, 'farm: girdled trees, dead');
    add(farm, barn, 'farm: the barn and the rick');
  }

  // ================= switching
  const show = (m, on) => { if (m) m.visible = on; };
  return {
    group,
    groundAt: (x, z) => (here ? here.ground(x, z) : hollowY(x, z)),
    apply(period) {
      here = lots[period] || null;
      for (const l of Object.values(lots)) l.group.visible = l === here;
      hollow.visible = !here;
      if (here) {
        farm.visible = false;
        return;
      }
      const winter = period === 'winter', yr1814 = period === 'farm', dec = !winter && !yr1814;
      show(H.ring, dec); show(H.saplings, dec);
      show(H.girdled, !yr1814); show(H.piles, winter); show(H.stumps, winter || yr1814);
      show(roadMesh, dec); show(trackMesh, dec);                                // the road cut that day (arriving, that evening)
      show(clapMesh, !yr1814); show(clapTopMesh, period === 'arrive'); show(clapSnowMesh, period !== 'arrive' && !yr1814);   // the clapboard pile; its top gone to the bed by evening
      show(fuelMesh, period === 'evening' || winter); show(punchMesh, winter);
      show(H.woodsF, !yr1814); show(H.cardsF, !yr1814);
      farm.visible = yr1814;
      M.ground.map = M.groundFine.map = yr1814 ? T.groundAutumn : winter ? T.snowPatchy : T.snow;
      M.snowCap.visible = !yr1814;
      M.stumpTop.color.setHex(yr1814 ? 0x8e887e : 0xd8c4a4);   // the cuts: fresh that winter, weathered grey by 1814
      M.twigs.map = yr1814 ? T.leavesAutumn : T.twigs;
      M.twigs.color.setHex(yr1814 ? 0xffffff : 0xd8d0c6);
      M.cards.map = yr1814 ? T.treeCardsAutumn : T.treeCards;
      for (const m of [M.ground, M.groundFine, M.twigs, M.cards]) m.needsUpdate = true;
      void D;
    },
  };
}
