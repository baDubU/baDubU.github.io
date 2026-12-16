// God's Acre: the stones. The textures (the wall's sandstone, marble, granite, the lettering), the ordinary headstones
// (one for each numbered grave on the cemetery's guide) and the monuments modelled from the site's photographs.
// Used by gods-acre-model.js. Units: feet; x east, y up, z south.
//
// What is drawn from what (see planning/3d-models/gods-acre/MODEL-SPEC.md):
//   the monuments' places and plan sizes: the 1991 HABS plan (HABS WV-212, 1991 sheet 5 of 11). SURVEY
//   their shapes, heights and lettering: the site's photographs (2008, 2012) and its transcriptions. PHOTO
//   the ordinary headstones: one for each number on the cemetery's guide (godsacre09.jpg); their shapes are the kinds
//   seen in the photographs, chosen by the grave's group in the cemetery's list (the Campbells' and Bethany's early
//   graves marble tablets, the later ones granite), and their lettering is the name in the list, not the real
//   inscription. GUESS
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, std, seeded } from '../kit.js';

// ------------------------------------------------------------------ textures
// The lettering: one canvas holds a small cell for every grave (the name from the cemetery's list) and larger cells
// for the monuments' inscriptions (from the photographs). Letters are white on transparent; the material's colour
// makes them dark on marble and light grey granite, light on dark granite.
export const CELL = [96, 80]; const COLS = 16, ROWS = 17, ATLAS = [1536, 2048];
export function addStoneTextures(T, { graves, texts }) {
  const { rng, speckle, blotches } = T.helpers;
  // the wall: big blocks of weathered sandstone from the two old mills, grey-brown, streaked black and lichened
  T.add('gaWall', [512, 512, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#857b6c'; ctx.fillRect(0, 0, W, H);
    blotches(ctx, W, H, r, 50, 20, 110, 'rgba(60,52,42,A)', 0.08, 0.22);
    blotches(ctx, W, H, r, 40, 15, 80, 'rgba(170,160,140,A)', 0.06, 0.16);
    blotches(ctx, W, H, r, 26, 6, 26, 'rgba(150,158,130,A)', 0.12, 0.3);         // lichen, grey-green
    blotches(ctx, W, H, r, 14, 4, 14, 'rgba(210,205,180,A)', 0.15, 0.35);        // pale lichen rosettes
    for (let i = 0; i < 60; i++) {                                                 // rain streaks, black, running down
      const x = r() * W, w = 3 + r() * 14, h = 40 + r() * 220, y = r() * H;
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, `rgba(30,26,22,${0.12 + r() * 0.2})`); g.addColorStop(1, 'rgba(30,26,22,0)');
      ctx.fillStyle = g;
      for (const dy of [-H, 0]) ctx.fillRect(x, y + dy, w, h);
    }
    ctx.strokeStyle = 'rgba(40,34,28,.18)';                                       // the sandstone's bedding
    for (let y = 0; y < H; y += 9 + r() * 14) { ctx.lineWidth = 1 + r() * 2; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y + r() * 6 - 3); ctx.stroke(); }
    speckle(ctx, W, H, r, 26000, ['rgba(0,0,0,.16)', 'rgba(255,250,235,.12)', 'rgba(110,90,60,.14)'], 1.8);
  }, [4, 4], 4101]);
  // marble: white, greyed and blackened by weather, with lichen
  T.add('gaMarble', [512, 512, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#e9e6df'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 18; i++) {                                                 // faint grey veins
      ctx.strokeStyle = `rgba(120,120,125,${0.05 + r() * 0.1})`; ctx.lineWidth = 1 + r() * 3;
      let x = r() * W, y = r() * H; ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 12; k++) { x += (r() - 0.3) * 50; y += (r() - 0.5) * 40; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    blotches(ctx, W, H, r, 40, 20, 120, 'rgba(90,92,88,A)', 0.04, 0.14);          // weathering
    blotches(ctx, W, H, r, 30, 6, 30, 'rgba(40,40,38,A)', 0.06, 0.22);            // black crust
    blotches(ctx, W, H, r, 22, 3, 12, 'rgba(200,180,120,A)', 0.1, 0.25);          // lichen
    speckle(ctx, W, H, r, 14000, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.2)'], 1.4);
  }, [2.5, 2.5], 4102]);
  // granite: fine grey speckle (the material colour makes it light grey, dark grey or red)
  T.add('gaGranite', [512, 512, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#b4b2ae'; ctx.fillRect(0, 0, W, H);
    speckle(ctx, W, H, r, 60000, ['rgba(20,20,22,.55)', 'rgba(60,58,60,.45)', 'rgba(250,250,248,.55)', 'rgba(170,150,140,.4)'], 2.2);
    blotches(ctx, W, H, r, 30, 15, 70, 'rgba(70,70,68,A)', 0.03, 0.08);
  }, [1.5, 1.5], 4103]);
  T.add('gaAsphalt', [512, 512, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#4c4b48'; ctx.fillRect(0, 0, W, H);
    speckle(ctx, W, H, r, 50000, ['rgba(0,0,0,.25)', 'rgba(190,185,175,.25)', 'rgba(120,110,95,.2)'], 2);
    blotches(ctx, W, H, r, 30, 20, 90, 'rgba(30,30,28,A)', 0.05, 0.15);
    blotches(ctx, W, H, r, 20, 20, 70, 'rgba(140,135,125,A)', 0.04, 0.1);
  }, [10, 10], 4104]);
  // the frieze of Decima Campbell Barclay's tomb: scrolls and rosettes (PHOTO godsacre11), grey on white
  T.add('gaFrieze', [512, 64, (ctx, W, H) => {
    ctx.fillStyle = '#e6e3dc'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(80,80,78,.55)'; ctx.lineWidth = 3;
    for (let x = 0; x < W; x += 64) {
      ctx.beginPath(); ctx.arc(x + 32, H / 2, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 32, H / 2, 6, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, H / 2); ctx.bezierCurveTo(x + 8, 8, x + 18, 8, x + 16, H / 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 48, H / 2); ctx.bezierCurveTo(x + 46, H - 8, x + 56, H - 8, x + 64, H / 2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(60,60,58,.35)'; ctx.fillRect(0, 0, W, 3); ctx.fillRect(0, H - 3, W, 3);
  }, [2, 0.35], 4105]);
  // the lettering atlas
  T.add('gaLetters', [ATLAS[0], ATLAS[1], (ctx) => {
    ctx.clearRect(0, 0, ATLAS[0], ATLAS[1]);
    graves.forEach((gr, i) => {
      const x = (i % COLS) * CELL[0], y = Math.floor(i / COLS) * CELL[1];
      letter(ctx, x + 4, y + 4, CELL[0] - 8, CELL[1] - 8, gr.lines);
    });
    for (const t of texts) letter(ctx, t.px[0] + 4, t.px[1] + 4, t.px[2] - 8, t.px[3] - 8, t.lines, t.opts);
  }, [1, 1], 4106]);
}
// Text cut in stone: each line [text, relative size, style], fitted to the box; a dark shadow under each letter.
function letter(ctx, x, y, w, h, lines, { align = 'center', gap = 0.22 } = {}) {
  const L = lines.map((l) => (typeof l === 'string' ? [l, 1, ''] : [l[0], l[1] ?? 1, l[2] ?? '']));
  const font = (px, st) => `${st.includes('i') ? 'italic ' : ''}${st.includes('b') ? 'bold ' : ''}${px}px ${st.includes('s') ? 'Georgia, serif' : '"Trebuchet MS", Verdana, sans-serif'}`;
  let k = 100;
  const total = () => L.reduce((s, [, r]) => s + r * k * (1 + gap), 0);
  while (k > 3 && total() > h) k *= 0.95;
  for (;;) {
    let ok = true;
    for (const [t, r, st] of L) { ctx.font = font(r * k, st); if (ctx.measureText(t).width > w) { ok = false; break; } }
    if (ok || k < 3) break;
    k *= 0.95;
  }
  let cy = y + (h - total()) / 2;
  ctx.textAlign = align; ctx.textBaseline = 'top';
  const tx = align === 'center' ? x + w / 2 : x;
  for (const [t, r, st] of L) {
    const px = r * k;
    ctx.font = font(px, st);
    ctx.fillStyle = 'rgba(0,0,0,.75)';
    ctx.fillText(t, tx + Math.max(1, px * 0.05), cy + Math.max(1, px * 0.06));
    ctx.fillStyle = '#ffffff';
    ctx.fillText(t, tx, cy);
    cy += px * (1 + gap);
  }
}

// a grave's cell in the atlas (UV rectangle [u0, v0, u1, v1], v up)
export const cellUV = (i) => {
  const x = (i % COLS) * CELL[0], y = Math.floor(i / COLS) * CELL[1];
  return [x / ATLAS[0], 1 - (y + CELL[1]) / ATLAS[1], (x + CELL[0]) / ATLAS[0], 1 - y / ATLAS[1]];
};
const pxUV = ([x, y, w, h]) => [x / ATLAS[0], 1 - (y + h) / ATLAS[1], (x + w) / ATLAS[0], 1 - y / ATLAS[1]];
// The monuments' inscriptions: cells below the graves' (y from 1360), [x, y, w, h] in px.
const P0 = ROWS * CELL[1];
export const TEXTS = {
  campbell: { size: [220, 300], lines: [['IN MEMORIAM', 0.8, 's'], ['ALEXANDER CAMPBELL', 1.1, 'sb'], ['DEFENDER OF THE FAITH', 0.6, 's'],
    ['ONCE DELIVERED TO THE SAINTS', 0.6, 's'], ['FOUNDER OF', 0.6, 's'], ['BETHANY COLLEGE', 0.75, 's'], ['WHO BEING DEAD YET SPEAKETH', 0.55, 's'],
    ['BY HIS NUMEROUS WRITINGS', 0.55, 's'], ['AND HOLY EXAMPLE', 0.55, 's'], ['BORN IN THE COUNTY OF ANTRIM, IRELAND', 0.5, 's'],
    ['SEPT. 12, 1788', 0.55, 's'], ['DIED AT BETHANY, VA.', 0.55, 's'], ['MARCH 4TH, 1866', 0.55, 's']] },
  thomas: { size: [200, 300], lines: [['THOMAS CAMPBELL', 1.1, 'sb'], ['FATHER OF ALEXANDER &', 0.62, 's'], ['ARCHIBALD W. CAMPBELL', 0.62, 's'],
    ['Born in County Down, Ireland,', 0.5, 'si'], ['Feb. 1, 1763, and died at the residence', 0.5, 'si'], ['of his son Alexander, January 4, 1854.', 0.5, 'si'],
    ['Aged 91 years, 11 months, 5 days.', 0.5, 'si'], ['Many years the minister of the', 0.5, 'si'], ['Secession Presbyterian Church', 0.5, 'si'],
    ['in Ireland and Scotland ...', 0.5, 'si'], ['Happy are the dead who die in the Lord.', 0.5, 'si'], ['For they rest from their labors', 0.5, 'si'],
    ['and their works do follow them.', 0.5, 'si']] },
  pendPlinth: { size: [260, 60], lines: [['PENDLETON', 1, 's']] },
  pendDie: { size: [200, 190], lines: [['W. K. PENDLETON', 1.2, 's'], ['1817 — 1899', 1.1, 's'], ['HE THAT OVERCOMETH SHALL', 0.7, ''],
    ['INHERIT ALL THINGS, AND I', 0.7, ''], ['WILL BE HIS GOD AND HE', 0.7, ''], ['SHALL BE MY SON.', 0.7, '']] },
  pendWK: { size: [110, 110], lines: ['W. K. PENDLETON', ['SECOND PRESIDENT OF', 0.7], ['BETHANY COLLEGE', 0.7], ['BORN AT', 0.6],
    ['YANCEYVILLE, VA.', 0.6], ['SEPT. 7, 1817', 0.6], ['DIED AT', 0.6], ['BETHANY, W. VA.', 0.6], ['SEPT. 1, 1899', 0.6]] },
  pendLavinia: { size: [110, 110], lines: ['LAVINIA M.', ['DAUGHTER OF', 0.7], ['MARGARET AND ALEXANDER', 0.6], ['CAMPBELL', 0.8], ['WIFE OF', 0.6],
    ['W. K. PENDLETON', 0.8], ['JAN. 17, 1818', 0.6], ['MAY 27, 1846', 0.6]] },
  pendClarinda: { size: [110, 120], lines: ['CLARINDA', ['DAUGHTER OF', 0.7], ['MARGARET AND ALEXANDER', 0.6], ['CAMPBELL', 0.8], ['WIFE OF', 0.6],
    ['W. K. PENDLETON', 0.8], ['JULY 14, 1821', 0.6], ['JAN. 10, 1851', 0.6], ['BABY LAVINIA', 0.65], ['NOV. 24, 1850', 0.55], ['JAN. 22, 1851', 0.55]] },
  richRobert: { size: [120, 140], lines: ['ROBERT RICHARDSON', ['BORN AT', 0.8], ['PITTSBURGH, PA.', 0.8], ['SEPT. 26, 1806', 0.8], ['DIED AT BETHPHAGE', 0.8], ['OCT. 22, 1876', 0.8]] },
  richRebecca: { size: [120, 140], lines: ['REBECCA RICHARDSON', ['BORN AT', 0.8], ['PITTSBURGH, PA.', 0.8], ['SEPTEMBER 11, 1816', 0.8], ['DIED AT BETHPHAGE', 0.8], ['DECEMBER 17, 1881', 0.8]] },
  barJames: { size: [130, 140], lines: ['JAMES TURNER BARCLAY', 'BORN MAY 7, 1807', 'DIED OCT. 20, 1874'] },
  barJulia: { size: [130, 140], lines: ['JULIA ANN BARCLAY', 'BORN JUNE 30, 1813', 'DIED APRIL 19, 1908'] },
  barBase: { size: [360, 40], lines: [['OUR FIRST MISSIONARIES', 1, 's']] },
  barBack1: { size: [140, 110], lines: [['PRECIOUS IN THE', 1], ['SIGHT OF THE LORD', 1], ['IS THE DEATH', 1], ['OF HIS SAINTS', 1]] },
  barBack2: { size: [136, 140], lines: [['GO INTO ALL', 1], ['THE WORLD AND', 1], ['PREACH THE GOSPEL', 1], ['TO EVERY', 1], ['CREATURE', 1]] },
  decima: { size: [260, 90], lines: ['DECIMA CAMPBELL BARCLAY', 'BORN OCT. 12, 1840', 'DIED MAY 4, 1920'] },
  ewing: { size: [160, 190], lines: [['MARGARET B. CAMPBELL', 0.9, 's'], ['WIFE OF', 0.7, 's'], ['JOHN O. EWING', 0.9, 's'], ['and daughter of', 0.7, 'si'],
    ['Margt. and Alexander Campbell', 0.7, 'si'], ['of Bethany.', 0.7, 'si'], ['Born April 23, 1829,', 0.7, 'si'], ['and died of consumption', 0.7, 'si'], ['October 22, 1848.', 0.7, 'si']] },
  stone53: { size: [180, 200], lines: [['MARGARET CAMPBELL', 0.9, 's'], ['WIFE OF ALEX. CAMPBELL', 0.7, 's'], ['DIED OCT. 22, 1827', 0.7, 's'], ['IN THE 37 YR. OF HER AGE', 0.6, 's'],
    ['—', 0.6, 's'], ['SELINA H. CAMPBELL', 0.9, 's'], ['WIFE OF ALEX. CAMPBELL', 0.7, 's'], ['BORN IN LITCHFIELD, ENGLAND', 0.6, 's'], ['NOV. 12, 1802', 0.6, 's'],
    ['DIED AT BETHANY, W. VA.', 0.6, 's'], ['JUNE 28, 1897', 0.6, 's']] },
  amanda: { size: [120, 140], lines: [['IN', 0.9, 'si'], ['memory of', 0.8, 'si'], ['Amanda C. Campbell', 0.8, 'si'], ['Daughter of Alexander', 0.6, 'si'], ['and Margaret Campbell', 0.6, 'si'], ['1820', 0.7, 'si']] },
  // I-88 (2026-12-02): Thomas Campbell's original stone (the photographs in the Mansion: Bethany_Mansion_020a, 021a; the
  // words after the first four lines are the site's transcription, which the replacement repeats) and five stones of
  // Alexander Campbell's children read off the site's photographs (godsacre15-18, 21; campbellchildren.htm)
  thomasOld: { size: [200, 300], lines: [['In memory of Elder', 0.7, 'si'], ['THOMAS CAMPBELL', 1.1, 'sb'], ['Father of Alexander & Archibald W.', 0.55, 'si'],
    ['CAMPBELL', 0.95, 's'], ['Born in County Down, Ireland,', 0.5, 'si'], ['Feb. 1, 1763, and died at the residence', 0.5, 'si'],
    ['of his son Alexander, January 4, 1854.', 0.5, 'si'], ['Aged 91 years, 11 months, 5 days.', 0.5, 'si'], ['Many years the minister of the', 0.5, 'si'],
    ['Secession Presbyterian Church', 0.5, 'si'], ['in Ireland and Scotland ...', 0.5, 'si'], ['Happy are the dead who die in the Lord.', 0.5, 'si']] },
  henley: { size: [180, 250], lines: [['MARIA LOUISA HENLEY', 0.9, 's'], ['Wife of ROBERT Y. HENLEY', 0.7, 's'], ['and daughter of', 0.6, 'si'],
    ['ALEXANDER & MARGARET CAMPBELL', 0.6, 's'], ['of Bethany,', 0.55, 'si'], ['was born Nov. 20, 1815,', 0.62, 's'], ['and died Sept. 11, 1841.', 0.62, 's'],
    ['She discharged faithfully her duties as a Daughter,', 0.42, 'si'], ['Sister, Wife, Mother and Friend. ...', 0.42, 'si']] },
  eliza: { size: [180, 240], lines: [['TO THE MEMORY OF', 0.75, 's'], ['ELIZA ANN CAMPBELL', 0.9, 's'], ['wife of', 0.55, 'si'], ['Dr. JOHN C. CAMPBELL', 0.8, 's'],
    ['of Wellsburg, Daughter of', 0.55, 'si'], ['ALEXANDER and MARGARET CAMPBELL', 0.6, 's'], ['of Bethany.', 0.55, 'si'],
    ['Born 13th Sept. 1813;', 0.62, 'si'], ['Died 9th July 1839.', 0.62, 'si']] },
  margaretta: { size: [150, 210], lines: [['IN', 0.9, 'si'], ['memory of', 0.8, 'si'], ['Margaretta L. Campbell', 0.75, 'si'], ['daughter of Alexander &', 0.62, 'si'],
    ['Margaret Campbell', 0.65, 's'], ['born Dec. 16th 1824', 0.6, 'si'], ['and died May 14th 1826', 0.6, 'si'], ['aged 17 Months.', 0.6, 'si'],
    ['Their angels always behold the', 0.45, 'si'], ['face of my Father which is in', 0.45, 'si'], ['heaven.', 0.45, 'si']] },
  virginia: { size: [200, 90], lines: [['VIRGINIA C. THOMPSON', 1, 's'], ['DAU. OF', 0.6, 's'], ['ALEXANDER CAMPBELL', 0.9, 's'], ['1834          1908', 0.8, 's']] },
  alexJr: { size: [120, 110], lines: [['OCT. 24 1831', 0.9, 's'], ['SEPT. 25 1906', 0.9, 's'], ['BORN & DIED', 0.8, 's'], ['AT BETHANY W.VA.', 0.7, 's']] },
  hagerman: { size: [200, 50], lines: [['HAGERMAN', 1, 's']] },
  nave: { size: [200, 50], lines: [['NAVE', 1, 's']] },
  myers: { size: [200, 50], lines: [['MYERS', 1, 's']] },
  woolery: { size: [160, 50], lines: [['WOOLERY', 1, 's']] },
  mausoleum: { size: [240, 50], lines: [['CAMPBELL', 1, 's']] },
};
// pack the cells in shelves below the graves' cells
{
  let x = 0, y = P0, shelf = 0;
  for (const t of Object.values(TEXTS).sort((a, b) => b.size[1] - a.size[1])) {   // tallest first (2026-12-02: it was full)
    const [w, h] = t.size;
    if (x + w > ATLAS[0]) { x = 0; y += shelf; shelf = 0; }
    t.px = [x, y, w, h];
    x += w; shelf = Math.max(shelf, h);
  }
  if (y + shelf > ATLAS[1]) throw new Error('God\'s Acre lettering atlas is full');
}

export function stoneMaterials(T) {
  const atlas = T.gaLetters;
  atlas.wrapS = atlas.wrapT = THREE.ClampToEdgeWrapping;
  const decal = (color) => std({ map: atlas, color, transparent: true, depthWrite: false, roughness: 0.8,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  return {
    wall: std({ map: T.gaWall, color: 0xb0aba2, roughness: 0.95 }),
    wallCore: std({ color: 0x2e2a25, roughness: 1 }),
    marble: std({ map: T.gaMarble, color: 0xcbc7be, roughness: 0.7 }),
    marbleGrey: std({ map: T.gaMarble, color: 0xa09c93, roughness: 0.8 }),
    marbleOld: std({ map: T.gaMarble, color: 0x8e8574, roughness: 0.9 }),     // sandstone-brown with age (Amanda's stone)
    granite: std({ map: T.gaGranite, color: 0xbab6ae, roughness: 0.55 }),
    graniteMid: std({ map: T.gaGranite, color: 0x8f8d89, roughness: 0.5 }),
    graniteDark: std({ map: T.gaGranite, color: 0x5a5b5e, roughness: 0.4 }),
    granitePink: std({ map: T.gaGranite, color: 0xc6a294, roughness: 0.5 }),
    graniteRed: std({ map: T.gaGranite, color: 0x8a5048, roughness: 0.35 }),
    concrete: std({ map: T.gaGranite, color: 0xe2ddd2, roughness: 0.95 }),
    bank: std({ map: T.grass, color: 0xe8ecd8, roughness: 1 }),
    frieze: std({ map: T.gaFrieze, color: 0xffffff, roughness: 0.75 }),
    bronze: std({ color: 0x4a4a40, roughness: 0.45, metalness: 0.6 }),
    ironBlack: std({ color: 0x1b1b1b, roughness: 0.5, metalness: 0.5 }),
    door: std({ color: 0x23272a, roughness: 0.5, metalness: 0.4 }),
    lettersDark: decal(0x2e2c29),
    lettersLight: decal(0xe0ddd6),
  };
}

// ------------------------------------------------------------------ helpers
// A stone's frame: O on the ground at its middle, facing F (unit, horizontal): P(u, v, w), u to the reader's right as
// they face the inscription, v up, w back into the stone from its face.
export function frame(O, F, tilt = 0) {
  const R = V(F.z, 0, -F.x);
  const Up = Y.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(F, -Math.sin(tilt));   // leaning back (tilt > 0)
  const Fb = F.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(Y, Math.sin(tilt));
  return { P: (u, v, w) => O.clone().addScaledVector(R, u).addScaledVector(Up, v).addScaledVector(Fb, -w), R, F: Fb, Up };
}
// A box in a frame: u0..u1 across, v0..v1 up, w0..w1 back.
function fbox(g, key, fr, u0, u1, v0, v1, w0, w1) {
  const c = fr.P((u0 + u1) / 2, (v0 + v1) / 2, (w0 + w1) / 2);
  g.obox(key, c, fr.R, fr.Up, fr.F, [(u1 - u0) / 2, (v1 - v0) / 2, (w1 - w0) / 2]);
}
// A square box centred on the frame's axis: half width a, from v0 to v1.
const sq = (g, key, fr, a, v0, v1) => fbox(g, key, fr, -a, a, v0, v1, -a, a);
// A lettering decal on the plane w (in front of a face), u0..u1, v0..v1, with atlas rectangle uv.
function decal(g, key, fr, u0, u1, v0, v1, w, uv) {
  const [a0, b0, a1, b1] = uv;
  g.quad(key, [fr.P(u0, v0, w), fr.P(u1, v0, w), fr.P(u1, v1, w), fr.P(u0, v1, w)], [[a0, b0], [a1, b0], [a1, b1], [a0, b1]], fr.F);
}
// Fit a text cell (aspect cw/ch) into a box u0..u1 x v0..v1 without stretching.
function fit(u0, u1, v0, v1, cw, ch) {
  const W = u1 - u0, H = v1 - v0, k = Math.min(W / cw, H / ch), w = cw * k, h = ch * k;
  const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2;
  return [uc - w / 2, uc + w / 2, vc - h / 2, vc + h / 2];
}
const txt = (g, key, fr, box, w, t) => { const [a, b, c, d] = fit(...box, t.px[2], t.px[3]); decal(g, key, fr, a, b, c, d, w, pxUV(t.px)); };
// A square frustum (a tapering shaft) from half width a0 at v0 to a1 at v1, with a flat top.
function frustum(g, key, fr, a0, a1, v0, v1, top = true) {
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const lo = c.map(([s, t]) => fr.P(s * a0, v0, t * a0)), hi = c.map(([s, t]) => fr.P(s * a1, v1, t * a1));
  const L = Math.hypot(v1 - v0, a0 - a1);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, mid = lo[i].clone().add(lo[j]).multiplyScalar(0.5).sub(fr.P(0, v0, 0)).normalize();
    g.quad(key, [lo[i], lo[j], hi[j], hi[i]], [[0, 0], [2 * a0, 0], [a0 + a1, L], [a0 - a1, L]], mid);
  }
  if (top) g.quad(key, hi, [[0, 0], [1, 0], [1, 1], [0, 1]], fr.Up);
}
// A pyramid cap on a square of half width a at v0, apex at v1.
function pyramid(g, key, fr, a, v0, v1) {
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => fr.P(s * a, v0, t * a)), tip = fr.P(0, v1, 0);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, n = c[i].clone().sub(tip).cross(c[j].clone().sub(tip));
    if (n.dot(c[i].clone().add(c[j]).multiplyScalar(0.5).sub(fr.P(0, v0, 0))) < 0) n.negate();
    g.tri(key, [c[i], c[j], tip], [[0, 0], [2 * a, 0], [a, v1 - v0]], n);
  }
}
// A turned piece (urn, finial) from a profile [[r, v], ...] about the frame's axis.
function lathe(g, key, fr, prof, segs = 14) {
  const geo = new THREE.LatheGeometry(prof.map(([r, v]) => new THREE.Vector2(Math.max(0.001, r), v)), segs);
  // a right-handed basis: (R, Up, -F) is a mirror, which turned the faces inside out (the urns and Campbell's spire
  // showed their insides, until 2026-11-25); a turned shape looks the same either way round
  const m = new THREE.Matrix4().makeBasis(fr.R, fr.Up, new THREE.Vector3().crossVectors(fr.R, fr.Up)).setPosition(fr.P(0, 0, 0));
  g.addBuffer(key, geo, m);
}
// A prism along u (u0..u1) of a profile [[w, v], ...] in the frame (counter-clockwise with w to the right, v up).
function prism(g, key, fr, prof, u0, u1) {
  const P2 = (u, v, w) => fr.P(u, v, w);
  g.sweep(key, (a, b, c) => P2(a, b, c), prof.map(([w, v]) => [w, v]), u0, u1);
}

// ------------------------------------------------------------------ ordinary headstones (one per numbered grave)
// kind: 'tablet' (marble, round, shouldered, pointed or square top), 'die' (granite block on a base), 'bevel' (a low
// slanted granite marker), 'flat' (flush with the grass), 'block' (a plain square block, like the Pendletons').
export function stoneKind(num, rand) {
  const n = parseInt(num, 10), c = String(num).startsWith('C');
  if (c) return 'flat';
  const r = rand();
  if (n < 120) return r < 0.7 ? 'tablet' : r < 0.85 ? 'tablet2' : r < 0.95 ? 'die' : 'block';
  if (n < 250) return r < 0.45 ? 'tablet' : r < 0.6 ? 'tablet2' : r < 0.9 ? 'die' : 'block';
  if (n < 300) return r < 0.25 ? 'tablet' : r < 0.75 ? 'die' : r < 0.9 ? 'block' : 'bevel';
  return r < 0.5 ? 'die' : r < 0.75 ? 'bevel' : r < 0.9 ? 'flat' : 'block';
}

// Build one headstone. g: Geo for stone, l: Geo for the lettering. Returns { r: radius it takes up, foot: [x, z] | null }.
export function headstone(g, l, { x, z, y, F, kind, cell, rand, gy, maxW = 9 }) {
  const tilt = kind.startsWith('tablet') ? (rand() - 0.4) * 0.07 : 0;
  const fr = frame(V(x, y, z), F, tilt);
  const uv = cellUV(cell);
  const mk = () => ['marble', 'marbleGrey', 'marbleGrey', 'marbleGrey', 'marbleOld', 'marbleOld'][Math.floor(rand() * 6)];
  const gk = () => ['granite', 'graniteMid', 'graniteMid', 'granitePink', 'graniteDark'][Math.floor(rand() * 5)];
  let foot = null, rad = 1;
  if (kind === 'tablet' || kind === 'tablet2') {
    const w = Math.min(maxW - (kind === 'tablet2' ? 0.3 : 0), 1.1 + rand() * 0.8), h = 1.2 + rand() * 1.7, t = 0.22 + rand() * 0.12, top = Math.floor(rand() * 4);
    const key = mk(), hw = w / 2;
    let c;
    if (top === 0) {                                     // round top
      c = [[-hw, -0.6], [hw, -0.6], [hw, h - hw * 0.6]];
      for (let i = 1; i < 12; i++) { const a = (i / 12) * Math.PI; c.push([hw * Math.cos(a), h - hw * 0.6 + Math.sin(a) * hw * 0.6]); }
      c.push([-hw, h - hw * 0.6]);
    } else if (top === 1) {                              // shouldered (the scalloped tablets of the 1820s-50s, PHOTO godsacre10, 20)
      const s = h - 0.35;
      c = [[-hw, -0.6], [hw, -0.6], [hw, s], [hw * 0.82, s + 0.18], [hw * 0.62, s + 0.08]];
      for (let i = 1; i < 8; i++) { const a = (i / 8) * Math.PI; c.push([hw * 0.62 * Math.cos(a), s + 0.08 + Math.sin(a) * 0.45]); }
      c.push([-hw * 0.62, s + 0.08], [-hw * 0.82, s + 0.18], [-hw, s]);
    } else if (top === 2) {                              // pointed (Gothic) top
      c = [[-hw, -0.6], [hw, -0.6], [hw, h - 0.4], [0, h + 0.05], [-hw, h - 0.4]];
    } else {                                             // square top, eased corners
      c = [[-hw, -0.6], [hw, -0.6], [hw, h - 0.1], [hw - 0.1, h], [-hw + 0.1, h], [-hw, h - 0.1]];
    }
    slab(g, { front: key, back: key, side: key }, fr.P, c, { w0: 0, w1: t });
    if (kind === 'tablet2') fbox(g, key, fr, -hw - 0.15, hw + 0.15, -0.3, 0.3, -0.12, t + 0.12);   // set in a base
    const [a, b, c2, d] = fit(-hw + 0.12, hw - 0.12, Math.max(0.35, h * 0.3), h - (top === 3 ? 0.2 : hw * 0.55), CELL[0], CELL[1]);
    decal(l, key === 'marbleOld' ? 'lettersDark' : 'lettersDark', fr, a, b, c2, d, -0.012, uv);
    if (rand() < 0.55) foot = [x + F.x * 5.5, z + F.z * 5.5];   // a footstone at the grave's foot, in front (PHOTO campbell13)
    rad = Math.max(hw, 0.5);
  } else if (kind === 'die') {
    const w = Math.min(maxW - 0.4, 1.8 + rand() * 1.4), h = 1.2 + rand() * 1.0, t = 0.6 + rand() * 0.3, key = gk(), b = 0.2, top = rand();
    fbox(g, key, fr, -w / 2 - b, w / 2 + b, -0.4, 0.45, -b, t + b);                                       // base
    if (top < 0.35) {                                    // a sloping (pillow) top
      prism(g, key, fr, [[0, 0.45], [t, 0.45], [t, 0.45 + h - 0.12], [t * 0.65, 0.45 + h], [t * 0.35, 0.45 + h], [0, 0.45 + h - 0.12]], -w / 2, w / 2);
    } else fbox(g, key, fr, -w / 2, w / 2, 0.45, 0.45 + h, 0, t);
    const [a, bb, c2, d] = fit(-w / 2 + 0.12, w / 2 - 0.12, 0.55, 0.45 + h - 0.15, CELL[0], CELL[1]);
    decal(l, key === 'graniteDark' ? 'lettersLight' : 'lettersDark', fr, a, bb, c2, d, -0.012, uv);
    rad = w / 2 + b;
  } else if (kind === 'block') {
    const w = Math.min(maxW, 1.5 + rand() * 0.5), h = 1.2 + rand() * 0.5, t = 0.8 + rand() * 0.2, key = gk();
    fbox(g, key, fr, -w / 2, w / 2, -0.4, h, 0, t);
    const [a, b, c2, d] = fit(-w / 2 + 0.1, w / 2 - 0.1, 0.15, h - 0.1, CELL[0], CELL[1]);
    decal(l, key === 'graniteDark' ? 'lettersLight' : 'lettersDark', fr, a, b, c2, d, -0.012, uv);
    rad = w / 2;
  } else if (kind === 'bevel') {
    const w = Math.min(maxW, 2.0 + rand() * 0.6), key = gk();
    prism(g, key, fr, [[0, -0.3], [1.0, -0.3], [1.0, 0.75], [0.3, 0.75], [0, 0.45]], -w / 2, w / 2);
    // the lettering on the slope: between (w 0, v 0.45) and (w 0.3, v 0.75), on its plane
    const n = V(0, 0, 0);
    const p = (u, s) => fr.P(u, 0.45 + 0.3 * s, 0.3 * s).add(n);
    const [a0, b0, a1, b1] = uv, k = Math.hypot(0.3, 0.3), hh = Math.min(k * 0.95, (w - 0.3) * CELL[1] / CELL[0]), ww = hh * CELL[0] / CELL[1];
    const s0 = 0.5 - hh / k / 2, s1 = 0.5 + hh / k / 2;
    const off = fr.F.clone().multiplyScalar(0.0085).addScaledVector(fr.Up, 0.0085);
    l.quad(key === 'graniteDark' ? 'lettersLight' : 'lettersDark', [p(-ww / 2, s0).add(off), p(ww / 2, s0).add(off), p(ww / 2, s1).add(off), p(-ww / 2, s1).add(off)],
      [[a0, b0], [a1, b0], [a1, b1], [a0, b1]], fr.F.clone().add(fr.Up).normalize());
    rad = w / 2;
  } else {                                               // flat: a slab flush with the grass, its lettering on top
    const w = Math.min(maxW, 1.8 + rand() * 0.5), d = 1.0, key = gk();
    const fl = frame(V(x, gy, z), F);
    fbox(g, key, fl, -w / 2, w / 2, -0.25, 0.06, 0, d);
    const top = (u, s) => fl.P(u, 0.072, s);
    const [a0, b0, a1, b1] = uv, ww = Math.min(w - 0.2, (d - 0.15) * CELL[0] / CELL[1]), hh = ww * CELL[1] / CELL[0];
    l.quad(key === 'graniteDark' ? 'lettersLight' : 'lettersDark', [top(-ww / 2, d / 2 - hh / 2), top(ww / 2, d / 2 - hh / 2), top(ww / 2, d / 2 + hh / 2), top(-ww / 2, d / 2 + hh / 2)],
      [[a0, b0], [a1, b0], [a1, b1], [a0, b1]], Y);
    rad = w / 2;
  }
  return { r: rad, foot };
}
export function footstone(g, { x, z, y, F, rand }) {
  const fr = frame(V(x, y, z), F, (rand() - 0.5) * 0.08);
  const w = 0.7 + rand() * 0.3, h = 0.45 + rand() * 0.35;
  slab(g, { front: 'marbleGrey', back: 'marbleGrey', side: 'marbleGrey' }, fr.P,
    [[-w / 2, -0.4], [w / 2, -0.4], [w / 2, h - 0.12], [w / 2 - 0.12, h], [-w / 2 + 0.12, h], [-w / 2, h - 0.12]], { w0: 0, w1: 0.28 });
}

// ------------------------------------------------------------------ the monuments
// Each takes its ground height from gy(x, z). Returns the meshes' Geos filled, and keep-out shapes for walking.
export function buildMonuments(G, gy, M) {   // G(name): a Geo, made on first use
  const g = G('monuments'), l = G('inscriptions'), keep = [];
  const at = (x, z) => V(x, gy(x, z), z);
  const E = V(1, 0, 0), W = V(-1, 0, 0), S = V(0, 0, 1), N = V(0, 0, -1);

  // ---- Alexander Campbell: white Italian marble, Gothic, on a granite foundation (SURVEY: 4.1 ft square at
  // (-48.45, -57.75); PHOTO campbell09, 10, 13, godsacre02: the die with a pointed-arched tablet under a gable on each
  // face, buttresses at the corners, a stepped spire with an urn at the top; the inscription faces east)
  {
    const fr = frame(at(-48.45, -57.75), E);
    sq(g, 'graniteMid', fr, 2.05, -0.6, 0.9);                       // the granite foundation ("4,000 pounds")
    sq(g, 'marble', fr, 1.72, 0.9, 1.6); sq(g, 'marble', fr, 1.6, 1.6, 1.78);
    sq(g, 'marble', fr, 1.45, 1.78, 2.35); sq(g, 'marble', fr, 1.52, 2.25, 2.4);
    sq(g, 'marble', fr, 1.12, 2.4, 5.55);                            // the die
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {     // corner buttresses with little pinnacles
      fbox(g, 'marble', fr, s * 1.12 - 0.17, s * 1.12 + 0.17, 2.4, 5.2, t * 1.12 - 0.17, t * 1.12 + 0.17);
      const p = frame(fr.P(s * 1.12, 0, t * 1.12), E);
      pyramid(g, 'marble', p, 0.2, 5.2, 6.15);
    }
    // a gable on each face: two crossed prisms (the roof of the die), with a pointed arch framing each tablet
    const gable = [[-1.28, 5.55], [1.28, 5.55], [0, 6.95]];
    for (const [Fa, ua] of [[E, 1], [S, 1]]) {
      const f2 = frame(fr.P(0, 0, 0), Fa);
      g.sweep('marble', (u, v, w) => f2.P(w, v, u), gable.map(([a, b]) => [a, b]), -1.25, 1.25);
      void ua;
    }
    for (const Fa of [E, S, W, N]) {
      const f2 = frame(fr.P(0, 0, 0).addScaledVector(Fa, 1.12), Fa);
      // the arch's moulding, standing proud of the face
      const outer = [[-0.95, 2.7], [0.95, 2.7], [0.95, 5.2]], inner = [[-0.78, 2.85], [0.78, 2.85], [0.78, 5.15]];
      for (let i = 1; i < 10; i++) { const k = i / 10; outer.push([0.95 * (1 - k) * Math.cos(k * 1.2), 5.2 + 1.25 * Math.sin(k * Math.PI / 2)]); inner.push([0.78 * (1 - k) * Math.cos(k * 1.2), 5.15 + 1.0 * Math.sin(k * Math.PI / 2)]); }
      outer.push([0, 6.45], ...outer.slice(3).map(([a, b]) => [-a, b]).reverse(), [-0.95, 5.2]);
      inner.push([0, 6.15], ...inner.slice(3).map(([a, b]) => [-a, b]).reverse(), [-0.78, 5.15]);
      slab(g, { front: 'marble', side: 'marble' }, f2.P, outer, { holes: [inner.slice().reverse()], w0: -0.07, w1: 0.01, back: false });
    }
    txt(l, 'lettersDark', frame(fr.P(0, 0, -1.12), E), [-0.74, 0.74, 2.95, 5.1], -0.015, TEXTS.campbell);
    // the spire: a collar, three tapering octagonal stages with rings, and the urn
    const f0 = frame(fr.P(0, 0, 0), E);
    sq(g, 'marble', f0, 0.72, 6.5, 6.95);
    lathe(g, 'marble', f0, [[0.001, 6.95], [0.66, 6.95], [0.6, 8.35], [0.72, 8.4], [0.72, 8.6], [0.5, 8.62], [0.44, 9.6], [0.56, 9.62], [0.56, 9.78],
      [0.4, 9.8], [0.33, 10.45], [0.4, 10.5], [0.18, 10.62], [0.3, 10.85], [0.33, 11.1], [0.22, 11.35], [0.14, 11.45], [0.2, 11.55], [0.001, 11.75]], 8);
    keep.push({ x: -48.45, z: -57.75, r: 2.6 });
  }

  // ---- Thomas Campbell: the replacement headstone (the original, found in Wheeling, is in the Mansion), just south
  // of Alexander's grave, facing east (PHOTO campbell10, 13; the site's Thomas Campbell page)
  const thomas = (x, z) => {
    const g = G('thomasNow'), l = G('thomasNowText'), fr = frame(at(x, z), E);
    fbox(g, 'graniteMid', fr, -1.35, 1.35, -0.4, 0.45, -0.25, 0.75);
    const c = [[-1.05, 0.45], [1.05, 0.45], [1.05, 4.0]];
    for (let i = 1; i < 10; i++) { const a = i / 10; c.push([1.05 - 2.1 * a, 4.0 + 0.22 * Math.sin(a * Math.PI)]); }
    c.push([-1.05, 4.0]);
    slab(g, { front: 'marble', back: 'marble', side: 'marble' }, fr.P, c, { w0: 0, w1: 0.45 });
    txt(l, 'lettersDark', fr, [-0.9, 0.9, 0.7, 3.95], -0.012, TEXTS.thomas);
    keep.push({ x, z, r: 1.4 });
  };
  // ---- Thomas Campbell's original headstone (a switch; I-88): it went missing, was found by a boy in a field in Wheeling
  // and is now in the Mansion (the site's Thomas Campbell page; PHOTO Bethany_Mansion_020a, 021a). A thin white marble
  // tablet, its top rising a little to the middle with a notch at each shoulder; about 2 ft 3 in. by 3 ft 6 in. above
  // the grass (GUESS: its proportions from the photograph, its size from the stones of its time), set straight into
  // the ground as the stones of the 1850s are, at the same place.
  const thomasOld = (x, z) => {
    const g = G('thomasOld'), l = G('thomasOldText'), fr = frame(at(x, z), E, 0.015);
    const w = 1.12, h = 3.5, c = [[-w, -0.6], [w, -0.6], [w, h - 0.22], [w - 0.14, h - 0.22], [w - 0.14, h - 0.1]];
    for (let i = 1; i < 10; i++) { const a = i / 10, u = (w - 0.14) * (1 - 2 * a); c.push([u, h - 0.1 + 0.1 * Math.sin(a * Math.PI)]); }
    c.push([-(w - 0.14), h - 0.1], [-(w - 0.14), h - 0.22], [-w, h - 0.22]);
    slab(g, { front: 'marbleOld', back: 'marbleOld', side: 'marbleOld' }, fr.P, c, { w0: 0, w1: 0.2 });
    txt(l, 'lettersDark', fr, [-0.98, 0.98, 0.35, 3.3], -0.012, TEXTS.thomasOld);
  };

  // ---- five of Alexander Campbell's children's stones, read off the site's photographs (campbellchildren.htm), and
  // a sixth, Jane Campbell Ewing's, whose lettering has weathered away (its shape only). Sizes from the photographs
  // against the grass and the stones beside them: GUESS within a few inches.
  const tablet = (key, x, z, prof, t, box, tilt = 0.02, th = 0.3) => {
    const fr = frame(at(x, z), E, tilt);
    slab(g, { front: key, back: key, side: key }, fr.P, prof, { w0: 0, w1: th });
    if (t) txt(l, 'lettersDark', fr, box, -0.012, t);
    keep.push({ x, z, r: 1.0 });
    return fr;
  };
  const roundTop = (w, h, rise, n = 12) => {                            // a segmental top from (-w, h) to (w, h)
    const c = [[-w, -0.5], [w, -0.5], [w, h]];
    for (let i = 1; i < n; i++) { const a = i / n; c.push([w * (1 - 2 * a), h + rise * Math.sin(a * Math.PI)]); }
    return c.concat([[-w, h]]);
  };
  // Maria Louisa Henley (64; godsacre17): a tall marble tablet with a segmental top; a sunk panel over the inscription
  // carved with a willow and an urn on a pedestal
  const henley = (x, z) => {
    const fr = tablet('marbleGrey', x, z, roundTop(1.15, 4.1, 0.28), TEXTS.henley, [-1.0, 1.0, 0.4, 3.15]);
    slab(g, { front: 'marbleGrey', side: 'marbleGrey' }, fr.P, rect(-0.85, 0.85, 3.25, 4.2), { holes: [rect(-0.75, 0.75, 3.33, 4.12).reverse()], w0: -0.04, w1: 0.01, back: false });
    fbox(g, 'marbleGrey', fr, 0.05, 0.4, 3.33, 3.6, -0.05, 0.02);                                // the pedestal
    lathe(g, 'marbleGrey', frame(fr.P(0.22, 3.6, -0.02), E), [[0.001, 0], [0.12, 0], [0.16, 0.18], [0.1, 0.32], [0.13, 0.36], [0.001, 0.38]], 8);
    fbox(g, 'marbleGrey', fr, -0.6, -0.1, 3.4, 4.0, -0.04, 0.01);                                 // the willow's fall
  };
  // Eliza Ann Campbell (68; godsacre21): a marble tablet with a gabled top over small square shoulders
  const eliza = (x, z) => tablet('marbleGrey', x, z, [[-1.2, -0.5], [1.2, -0.5], [1.2, 4.0], [1.08, 4.12], [1.08, 4.22], [0, 4.62], [-1.08, 4.22], [-1.08, 4.12], [-1.2, 4.0]],
    TEXTS.eliza, [-1.05, 1.05, 0.45, 4.05]);
  // Margaretta L. Campbell (54; godsacre16): a small brown marble tablet, its round top between rolled shoulders
  const margaretta = (x, z) => {
    const s = 2.05, c = [[-0.85, -0.5], [0.85, -0.5], [0.85, s], [0.72, s + 0.18], [0.6, s + 0.08]];
    for (let i = 1; i < 10; i++) { const a = (i / 10) * Math.PI; c.push([0.6 * Math.cos(a), s + 0.08 + Math.sin(a) * 0.42]); }
    c.push([-0.6, s + 0.08], [-0.72, s + 0.18], [-0.85, s]);
    tablet('marbleOld', x, z, c, TEXTS.margaretta, [-0.72, 0.72, 0.25, 2.4], 0.04, 0.25);
  };
  // Jane Campbell Ewing (71; godsacre20): a marble tablet with an ogee top, a round middle between two knobbed shoulders;
  // the lettering is too worn to read in the photograph, so it carries the list's name as the ordinary stones do
  const janeEwing = (x, z, cell, names) => {
    const w = 1.05, h = 3.0, c = [[-w, -0.5], [w, -0.5], [w, h]];
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI; c.push([w - 0.15 + 0.15 * Math.cos(a), h + 0.15 * Math.sin(a)]); }   // the knob
    for (let i = 1; i < 6; i++) { const t = i / 6; c.push([w - 0.3 - 0.25 * t, h + 0.05 + 0.25 * t * t]); }                      // the ogee
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; c.push([0.5 * Math.cos(a), h + 0.35 + 0.42 * Math.sin(a)]); }  // the round middle
    for (let i = 5; i >= 1; i--) { const t = i / 6; c.push([-(w - 0.3 - 0.25 * t), h + 0.05 + 0.25 * t * t]); }
    for (let i = 6; i >= 0; i--) { const a = (i / 6) * Math.PI; c.push([-(w - 0.15 + 0.15 * Math.cos(a)), h + 0.15 * Math.sin(a)]); }
    const fr = tablet('marbleOld', x, z, c, null, null, 0.05, 0.25);
    const [a, b, c2, d] = fit(-0.85, 0.85, 1.4, 2.8, CELL[0], CELL[1]);
    decal(names, 'lettersDark', fr, a, b, c2, d, -0.012, cellUV(cell));
  };
  // Virginia C. Thompson (10; godsacre15): a low grey granite marker, its sloping face sunk in a moulded border
  const virginia = (x, z) => {
    const fr = frame(at(x, z), E);
    fbox(g, 'granite', fr, -1.35, 1.35, -0.4, 0.55, -0.2, 0.75);
    prism(g, 'granite', fr, [[-0.2, 0.55], [0.75, 0.55], [0.75, 0.95], [0.1, 0.95]], -1.35, 1.35);
    // the face slopes from (w -0.2, v 0.55) to (w 0.1, v 0.95): half a foot long, leaning back 37 degrees
    const f2 = frame(fr.P(0, 0.55, -0.2), E, Math.atan2(0.3, 0.4));
    slab(g, { front: 'granite' }, f2.P, rect(-1.25, 1.25, 0.04, 0.46), { holes: [rect(-1.15, 1.15, 0.09, 0.41).reverse()], w0: -0.03, w1: 0.001, back: false });
    txt(l, 'lettersDark', f2, [-1.1, 1.1, 0.1, 0.4], -0.012, TEXTS.virginia);
    keep.push({ x, z, r: 1.4 });
  };
  // Alexander Campbell, Jr. (290; godsacre18): a grey marble block with a cushion top; the photograph shows its east face
  const alexJr = (x, z) => {
    const fr = frame(at(x, z), E);
    fbox(g, 'graniteMid', fr, -1.0, 1.0, -0.4, 0.2, -0.45, 0.65);
    fbox(g, 'marbleGrey', fr, -0.85, 0.85, 0.2, 1.45, -0.3, 0.5);
    prism(g, 'marbleGrey', fr, [[-0.3, 1.45], [0.5, 1.45], [0.5, 1.55], [0.3, 1.72], [-0.1, 1.72], [-0.3, 1.55]], -0.85, 0.85);
    txt(l, 'lettersDark', fr, [-0.75, 0.75, 0.32, 1.38], -0.31, TEXTS.alexJr);
    keep.push({ x, z, r: 1.2 });
  };

  // ---- W. K. Pendleton: the tallest memorial, a granite obelisk (SURVEY: 4.4 ft square at (-22.25, -6.5); PHOTO
  // pendleton17, 18, 21: two steps, the plinth lettered PENDLETON, the die, a moulded cap, the shaft; about 19 ft),
  // facing west toward the steps, with five square granite blocks in a row before it
  {
    const fr = frame(at(-22.25, -6.5), W);
    sq(g, 'granite', fr, 2.2, -0.5, 0.9);
    sq(g, 'granite', fr, 1.8, 0.9, 2.1);
    txt(l, 'lettersDark', frame(fr.P(0, 0, -1.8), W), [-1.6, 1.6, 1.15, 1.85], -0.012, TEXTS.pendPlinth);
    sq(g, 'granite', fr, 1.4, 2.1, 4.9);
    txt(l, 'lettersDark', frame(fr.P(0, 0, -1.4), W), [-1.25, 1.25, 2.3, 4.7], -0.012, TEXTS.pendDie);
    sq(g, 'granite', fr, 1.62, 4.9, 5.25); sq(g, 'granite', fr, 1.45, 5.25, 5.5);
    frustum(g, 'granite', fr, 1.05, 0.63, 5.5, 18.0, false);
    pyramid(g, 'granite', fr, 0.63, 18.0, 19.4);
    keep.push({ x: -22.25, z: -6.5, r: 2.8 });
  }
  // t: an inscription from the photographs, or (cell, names) the name from the cemetery's list (unlettered photographs)
  const pendBlock = (x, z, t, cell = null, names = null) => {
    const fr = frame(at(x, z), W);
    fbox(g, 'granite', fr, -0.95, 0.95, -0.4, 1.45, 0, 0.9);
    prism(g, 'granite', fr, [[0, 1.45], [0.9, 1.45], [0.9, 1.55], [0.1, 1.6], [0, 1.55]], -0.95, 0.95);
    if (t) txt(l, 'lettersDark', fr, [-0.85, 0.85, 0.1, 1.4], -0.012, t);
    else if (cell !== null) { const [a, b, c, d] = fit(-0.85, 0.85, 0.15, 1.35, CELL[0], CELL[1]); decal(names, 'lettersDark', fr, a, b, c, d, -0.012, cellUV(cell)); }
    keep.push({ x, z, r: 1.0 });
  };

  // ---- Robert Richardson, Campbell's biographer: a granite shaft on a stepped base (SURVEY: 3 ft square at (5.4,
  // -11.75); PHOTO richardson04, 05, 07: Robert's name on the east face, Rebecca's on another)
  {
    const fr = frame(at(5.4, -11.75), E);
    sq(g, 'graniteMid', fr, 1.5, -0.5, 0.8); sq(g, 'graniteMid', fr, 1.22, 0.8, 1.6);
    sq(g, 'graniteMid', fr, 0.98, 1.6, 3.6);
    txt(l, 'lettersLight', frame(fr.P(0, 0, -0.98), E), [-0.85, 0.85, 1.75, 3.5], -0.012, TEXTS.richRobert);
    txt(l, 'lettersLight', frame(fr.P(0.98, 0, 0), N), [-0.85, 0.85, 1.75, 3.5], -0.012, TEXTS.richRebecca);
    sq(g, 'graniteMid', fr, 1.1, 3.6, 3.95);
    frustum(g, 'graniteMid', fr, 0.68, 0.43, 3.95, 11.8, false);
    pyramid(g, 'graniteMid', fr, 0.43, 11.8, 12.7);
    keep.push({ x: 5.4, z: -11.75, r: 1.9 });
  }

  // ---- James Turner and Julia Ann Barclay, "Our First Missionaries" (to Jerusalem): two sloping tablets with rolled
  // tops on a common base near the entrance, facing east (PHOTO barclay02, 09; godsacre03)
  const barclay = (x, z) => {
    const fr = frame(at(x, z), E);
    fbox(g, 'marbleGrey', fr, -3.3, 3.3, -0.3, 0.55, -0.5, 1.9);
    txt(l, 'lettersDark', fr, [-3.0, 3.0, 0.1, 0.5], -0.512, TEXTS.barBase);
    for (const [s, tf, tb] of [[-1, TEXTS.barJames, TEXTS.barBack1], [1, TEXTS.barJulia, TEXTS.barBack2]]) {
      const u0 = s * 1.55 - 1.15, u1 = s * 1.55 + 1.15;
      fbox(g, 'marbleGrey', fr, u0 - 0.15, u1 + 0.15, 0.55, 0.85, -0.1, 1.45);
      prism(g, 'marbleGrey', fr, [[0, 0.85], [1.3, 0.85], [1.3, 2.75], [0.78, 2.85], [0, 0.95]], u0, u1);
      const roll = new THREE.CylinderGeometry(0.17, 0.17, u1 - u0 + 0.1, 10, 1);
      roll.rotateZ(Math.PI / 2);
      const m = new THREE.Matrix4().makeBasis(fr.R, fr.Up, new THREE.Vector3().crossVectors(fr.R, fr.Up)).setPosition(fr.P((u0 + u1) / 2, 2.85, 1.02));   // right-handed (see lathe)
      g.addBuffer('marbleGrey', roll, m);
      // the lettering on the sloping face, (w 0, v 0.95) to (w 0.78, v 2.85)
      const p = (u, k) => fr.P(u, 0.95 + 1.9 * k, 0.78 * k);
      const slope = V(0, 0, 0).addScaledVector(fr.Up, -0.78).addScaledVector(fr.F, -1.9).normalize().negate();
      const [a0, b0, a1, b1] = pxUV(tf.px), off = slope.clone().multiplyScalar(0.012);
      const ww = 1.8, hh = ww * tf.px[3] / tf.px[2], len = Math.hypot(1.9, 0.78), k0 = 0.5 - hh / len / 2, k1 = 0.5 + hh / len / 2;
      const um = (u0 + u1) / 2;
      l.quad('lettersDark', [p(um - ww / 2, k0).add(off), p(um + ww / 2, k0).add(off), p(um + ww / 2, k1).add(off), p(um - ww / 2, k1).add(off)],
        [[a0, b0], [a1, b0], [a1, b1], [a0, b1]], slope);
      // the back (vertical, toward the wall and the steps): a verse (where on the stones the verses are cut is not
      // shown in the photographs: GUESS)
      const back = frame(fr.P(um, 0, 1.3), W);
      txt(l, 'lettersDark', back, [-0.95, 0.95, 1.1, 2.6], -0.012, tb);
    }
    keep.push({ x, z, r: 3.4 });
  };

  // ---- Decima Campbell Barclay, the last of Campbell's children: a white marble box tomb with a carved frieze and a
  // book on the lid (SURVEY: 4.1 x 6.7 ft, long north-south, "BARCLAY", at (-56, -33.6); PHOTO godsacre11)
  {
    const fr = frame(at(-55.95, -33.6), S);          // u runs west (the reader's right facing north? u = F x Y: S -> -x)
    fbox(g, 'marbleGrey', fr, -2.05, 2.05, -0.4, 0.45, -3.35, 3.35);
    fbox(g, 'marble', fr, -1.75, 1.75, 0.45, 0.85, -3.05, 3.05);
    fbox(g, 'marble', fr, -1.55, 1.55, 0.85, 2.45, -2.85, 2.85);
    // the frieze band, its carving on all four sides
    fbox(g, 'marble', fr, -1.62, 1.62, 2.45, 2.82, -2.92, 2.92);
    for (const [Fa, half, off] of [[S, 1.62, 2.92], [N, 1.62, 2.92], [E, 2.92, 1.62], [W, 2.92, 1.62]]) {
      const f2 = frame(fr.P(0, 0, 0).addScaledVector(Fa, off), Fa);
      g.quad('frieze', [f2.P(-half, 2.47, -0.006), f2.P(half, 2.47, -0.006), f2.P(half, 2.8, -0.006), f2.P(-half, 2.8, -0.006)],
        [[0, 0], [2 * half, 0], [2 * half, 0.35], [0, 0.35]], Fa);
    }
    fbox(g, 'marble', fr, -1.82, 1.82, 2.82, 3.15, -3.12, 3.12);
    const book = frame(fr.P(0, 3.15, 2.0), N);
    fbox(g, 'marbleGrey', book, -0.48, 0.48, 0, 0.26, -0.34, 0.34);
    fbox(g, 'marbleGrey', frame(fr.P(0, 3.15, 0.8), N), -0.3, 0.3, 0, 0.4, -0.3, 0.3);   // the small block behind it
    // the panel on the north end, a raised moulding round the inscription: the photograph of it (godsacre11) shows the
    // oval bed's yuccas behind the tomb, and the bed lies at its south end (SURVEY)
    const end = frame(fr.P(0, 0, 0).addScaledVector(N, 2.85), N);
    slab(g, { front: 'marble', side: 'marble' }, end.P, rect(-1.2, 1.2, 1.15, 2.2), { holes: [rect(-1.08, 1.08, 1.25, 2.1).reverse()], w0: -0.06, w1: 0.01, back: false });
    txt(l, 'lettersDark', end, [-1.05, 1.05, 1.28, 2.07], -0.012, TEXTS.decima);
    keep.push({ x: -55.95, z: -33.6, r: 4.3 });
  }

  // ---- Margaret B. Campbell Ewing: a white marble pedestal with draped corners and an urn (PHOTO godsacre14)
  const ewing = (x, z) => {
    const fr = frame(at(x, z), E);
    sq(g, 'marbleGrey', fr, 1.2, -0.4, 0.55); sq(g, 'marble', fr, 1.05, 0.55, 0.75);
    sq(g, 'marble', fr, 0.95, 0.75, 3.0); sq(g, 'marble', fr, 1.05, 3.0, 3.3);
    txt(l, 'lettersDark', frame(fr.P(0, 0, -0.95), E), [-0.85, 0.85, 0.9, 2.9], -0.012, TEXTS.ewing);
    lathe(g, 'marble', frame(fr.P(0, 3.3, 0), E), [[0.001, 0], [0.42, 0], [0.42, 0.12], [0.22, 0.2], [0.2, 0.32], [0.45, 0.55], [0.48, 0.75], [0.38, 0.95], [0.22, 1.02], [0.26, 1.08], [0.001, 1.1]], 14);
    keep.push({ x, z, r: 1.4 });
  };

  // ---- Margaret and Selina, Campbell's wives: one tall weathered marble tablet (the site's transcription of both)
  const wives = (x, z) => {
    const fr = frame(at(x, z), E, 0.02);
    const c = [[-1.15, -0.5], [1.15, -0.5], [1.15, 3.7]];
    for (let i = 1; i < 12; i++) { const a = (i / 12) * Math.PI; c.push([1.15 * Math.cos(a), 3.7 + Math.sin(a) * 0.55]); }
    c.push([-1.15, 3.7]);
    slab(g, { front: 'marbleGrey', back: 'marbleGrey', side: 'marbleGrey' }, fr.P, c, { w0: 0, w1: 0.35 });
    txt(l, 'lettersDark', fr, [-1.0, 1.0, 0.4, 3.9], -0.012, TEXTS.stone53);
    keep.push({ x, z, r: 1.3 });
  };
  // ---- Amanda, the first burial (1820): a small weathered shouldered tablet, brown with age (PHOTO godsacre10)
  const amanda = (x, z) => {
    const fr = frame(at(x, z), E, 0.04);
    const s = 1.9, c = [[-0.75, -0.5], [0.75, -0.5], [0.75, s], [0.62, s + 0.15], [0.45, s + 0.05]];
    for (let i = 1; i < 8; i++) { const a = (i / 8) * Math.PI; c.push([0.45 * Math.cos(a), s + 0.05 + Math.sin(a) * 0.38]); }
    c.push([-0.45, s + 0.05], [-0.62, s + 0.15], [-0.75, s]);
    slab(g, { front: 'marbleOld', back: 'marbleOld', side: 'marbleOld' }, fr.P, c, { w0: 0, w1: 0.25 });
    txt(l, 'lettersDark', fr, [-0.62, 0.62, 0.3, 2.1], -0.012, TEXTS.amanda);
    keep.push({ x, z, r: 0.9 });
  };

  // ---- family stones on the survey: HAGERMAN and NAVE (low granite boxes, long east-west), MYERS (a long die, faces
  // east). The survey gives their outlines; their heights are from the painted map (godsacre08) and are GUESS.
  const familyBox = (x, z, lx, lz, rot, t, key) => {
    const F = V(Math.cos(rot), 0, Math.sin(rot)), fr = frame(at(x, z), F);
    fbox(g, key, fr, -lz / 2, lz / 2, -0.4, 0.5, -lx / 2, lx / 2);
    fbox(g, key, fr, -lz / 2 + 0.22, lz / 2 - 0.22, 0.5, 1.45, -lx / 2 + 0.22, lx / 2 - 0.22);
    const end = frame(fr.P(0, 0, -lx / 2 + 0.22), F);
    txt(l, 'lettersDark', end, [-lz / 2 + 0.4, lz / 2 - 0.4, 0.62, 1.32], -0.012, t);
    keep.push({ x, z, r: Math.max(lx, lz) / 2 + 0.3 });
  };
  familyBox(-33.3, 33.06, 6.6, 4.1, 0.12, TEXTS.hagerman, 'granitePink');
  familyBox(-54.25, 21.8, 6.25, 4.1, 0, TEXTS.nave, 'graniteMid');
  {
    const fr = frame(at(5.55, -37.9), E);
    fbox(g, 'graniteMid', fr, -2.45, 2.45, -0.4, 0.5, -0.2, 1.9);
    fbox(g, 'graniteMid', fr, -2.05, 2.05, 0.5, 2.45, 0.15, 1.55);
    txt(l, 'lettersDark', fr, [-1.9, 1.9, 1.0, 2.2], 0.138, TEXTS.myers);
    keep.push({ x: 5.55, z: -37.9, r: 2.5 });
  }

  // ---- the Campbell mausoleum (SURVEY: "Campbell Mausoleum", about 11 x 11 ft at (-24.6, 53); the guide's sketch and the
  // painted map: a stone front with a doorway; PHOTO godsacre03: a dark grey block with a cornice under a tree). Its
  // front is taken to face west, toward the steps, as the painted map shows it; the earth banked over its back and
  // roof, the lettering over the door and its height are GUESS.
  {
    const fr = frame(at(-24.6, 53.0), W);
    const h = 7.6;
    fbox(g, 'graniteMid', fr, -5.2, 5.2, -0.6, 0.6, -5.0, 5.4);                    // footing and step
    fbox(g, 'graniteMid', fr, -5.0, 5.0, 0.6, h, -4.6, 5.0);                       // the vault
    fbox(g, 'granite', fr, -5.35, 5.35, h, h + 0.55, -4.95, 5.35);                // cornice
    fbox(g, 'graniteMid', fr, -4.9, 4.9, h + 0.55, h + 0.95, -4.5, 4.9);          // the roof slab
    for (const sgn of [-1, 1]) fbox(g, 'granite', fr, sgn * 2.15 - 0.45, sgn * 2.15 + 0.45, 0.6, h, -4.85, -4.5);   // pilasters
    fbox(g, 'granite', fr, -1.7, 1.7, 5.9, 6.25, -4.8, -4.55);                     // the lintel over the door
    fbox(g, 'door', fr, -1.35, 1.35, 0.62, 5.9, -4.68, -4.55);                     // the bronze door, standing in its frame
    for (const sgn of [-1, 1]) fbox(g, 'granite', fr, sgn * 1.52 - 0.17, sgn * 1.52 + 0.17, 0.6, 5.9, -4.75, -4.55);
    for (const v of [1.6, 3.2, 4.8]) fbox(g, 'bronze', fr, -1.3, 1.3, v - 0.05, v + 0.05, -4.72, -4.66);
    txt(l, 'lettersDark', frame(fr.P(0, 0, -4.6), W), [-1.4, 1.4, 6.4, 7.3], -0.012, TEXTS.mausoleum);
    // the earth banked against its back (the guide's sketch hatches a bank beside it): GUESS
    prism(g, 'bank', fr, [[5.0, 0.2], [9.5, 0.2], [5.0, h + 0.5]], -5.6, 5.6);
    keep.push({ x: -24.6, z: 53.0, r: 6.0 });
  }

  // ---- William H. Woolery (Bethany's president, 1889-1901): a tall dark granite Gothic spire. That it is his rests on
  // the guide, which draws such a spire beside the Woolery graves (340-344), and the 2012 panorama (godsacre03), where a
  // tall dark spire stands in that direction from the steps: GUESS, with its proportions
  const woolery = (x, z) => {
    const fr = frame(at(x, z), E);
    sq(g, 'graniteDark', fr, 1.3, -0.5, 0.7); sq(g, 'graniteDark', fr, 1.05, 0.7, 1.3);
    txt(l, 'lettersLight', frame(fr.P(0, 0, -1.3), E), [-1.1, 1.1, 0.05, 0.62], -0.012, TEXTS.woolery);
    sq(g, 'graniteDark', fr, 0.8, 1.3, 3.8);
    for (const [Fa] of [[E], [S]]) {
      const f2 = frame(fr.P(0, 0, 0), Fa);
      g.sweep('graniteDark', (u, v, w) => f2.P(w, v, u), [[-0.92, 3.8], [0.92, 3.8], [0, 4.85]], -0.9, 0.9);
    }
    frustum(g, 'graniteDark', fr, 0.42, 0.16, 4.6, 9.4, false);
    pyramid(g, 'graniteDark', fr, 0.16, 9.4, 10.2);
    keep.push({ x, z, r: 1.6 });
  };

  return { keep, thomas, thomasOld, pendBlock, barclay, ewing, wives, amanda, woolery, henley, eliza, margaretta, janeEwing, virginia, alexJr };
}
