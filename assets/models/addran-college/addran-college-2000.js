// AddRan College: what stood on the ground about the year 2000, long after the college was gone (I-83; the last of the model's years). Feet, as in
// addran-college-model.js. PHOTO: the site's own eight photographs (/images/Thorp Spring024a-033a.JPG), looked at with three of July 2005 on Texas
// Escapes (study only). No size is recorded: they are read against the 1936 marker, taken as 3 ft wide, so within a fifth or so (FIT, loosely).
// WHERE: a local newspaper (Hood County News, January 27, 1985) says the camp's "outdoor tabernacle" was "occupying the site originally held by the
// administration building", so it stands on the college's ground here. Which way it faced, and the places of the other things, are GUESS, spaced as in the pictures.
import * as THREE from 'three';
import { V, Y, slab, rect, std, clamp, makeTrees } from '../kit.js';

export const PLACE = { marker: [14, 14], stone: [23, 8], regents: [-31, 23], shed: [-75, -22], pillars: [[-162, -48], [-157, -55]] };
const [MW, MS, MP, MD] = [3, 5.05, 5.65, 1.15];                             // the marker: width, height at the sides and the peak, depth

function addTextures(T) {
  const { rng, speckle, blotches } = T.helpers;
  const spaced = (ctx, s) => { if ('letterSpacing' in ctx) ctx.letterSpacing = s + 'px'; };
  const cut = (ctx, s, x, y, dark, light) => { ctx.fillStyle = light; ctx.fillText(s, x + 1.6, y + 1.6); ctx.fillStyle = dark; ctx.fillText(s, x, y); };       // a cut letter: its shadow, and the light on its lower edge
  const granite = (ctx, W, H, r) => { ctx.fillStyle = '#b4b3b0'; ctx.fillRect(0, 0, W, H); speckle(ctx, W, H, r, W * H / 34, ['rgba(60,60,64,.30)', 'rgba(255,255,255,.34)', 'rgba(120,116,112,.25)'], 1.5); };
  T.add('granite', [512, 512, (ctx, W, H, seed) => granite(ctx, W, H, rng(seed)), [2, 2], 11]);
  // the marker's words, as they are on the stone
  T.add('marker1936', [1024, 1928, (ctx, W, H, seed) => {
    const r = rng(seed); granite(ctx, W, H, r); blotches(ctx, W, H, r, 9, 60, 190, 'rgba(96,92,84,A)', 0.04, 0.12);
    const cx = W / 2, wy = H * 0.215; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(70,130,96,.34)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(cx - 20, wy + 108); ctx.lineTo(cx - 24, wy + 196); ctx.stroke();       // green run from the bronze
    for (const s of [-1, 1]) for (let i = 0; i < 15; i++) {                  // the bronze wreath
      const a = Math.PI / 2 + s * (0.16 + i * 0.178), x = cx + 106 * Math.cos(a), y = wy + 106 * Math.sin(a);
      for (const k of [-1, 1]) { ctx.save(); ctx.translate(x, y); ctx.rotate(a + s * Math.PI / 2 + k * 0.55); ctx.fillStyle = k > 0 ? '#3d3b37' : '#2b2a28'; ctx.beginPath(); ctx.ellipse(16, 0, 25, 10, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(150,146,134,.5)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore(); }
    }
    for (let i = 0; i < 5; i++) { const p = (k, R) => [cx + R * Math.sin(k), wy - R * Math.cos(k)], a = i * Math.PI * 0.4; for (const s of [-1, 1]) { ctx.fillStyle = s > 0 ? '#25241f' : '#55524a'; ctx.beginPath(); ctx.moveTo(cx, wy); ctx.lineTo(...p(a, 72)); ctx.lineTo(...p(a + s * Math.PI / 5, 29)); ctx.fill(); } }
    const line = (s, y, px, sp) => { ctx.font = `600 ${px}px Georgia, "Times New Roman", serif`; spaced(ctx, sp); cut(ctx, s, cx, y, '#4b4a49', 'rgba(255,255,255,.55)'); };
    ['HERE J. A. CLARK', 'AND HIS TWO SONS,', 'ADDISON AND RANDOLPH', 'BEGAN A PRIVATE SCHOOL'].forEach((s, i) => line(s, H * 0.352 + i * 62, 48, 3));
    ['CHARTERED IN 1873 UNDER THE', 'NAME OF ADD-RAN CHRISTIAN', 'COLLEGE · REMOVED TO WACO ON', 'DECEMBER 25, 1895 · REESTABLISHED', 'AT FORT WORTH IN 1909 AS TEXAS', 'CHRISTIAN UNIVERSITY'].forEach((s, i) => line(s, H * 0.505 + i * 45, 31, 2));
    line('Erected by the State of Texas', H * 0.845, 29, 2); line('1936', H * 0.863, 29, 2);
  }, [1, 1], 12]);
  const sand = (ctx, W, H, r) => { ctx.fillStyle = '#9c8268'; ctx.fillRect(0, 0, W, H); blotches(ctx, W, H, r, 30, 40, 170, 'rgba(122,78,58,A)', 0.05, 0.18); speckle(ctx, W, H, r, W * H / 70, ['rgba(50,34,22,.28)', 'rgba(236,216,188,.24)'], 2); for (let i = 0; i < 26; i++) { ctx.strokeStyle = `rgba(66,40,28,${0.08 + r() * 0.16})`; ctx.lineWidth = 1 + r() * 3; const x = r() * W, y = H * (0.2 + r() * 0.5); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6 * (r() - 0.5), y + r() * H * 0.45); ctx.stroke(); } };
  T.add('sandstone', [512, 512, (ctx, W, H, seed) => sand(ctx, W, H, rng(seed)), [2, 2], 13]);
  const block = (rows) => (ctx, W, H, seed) => { sand(ctx, W, H, rng(seed)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; for (const [s, y, px, f = '700'] of rows) { ctx.font = `${f} ${px}px Georgia, "Times New Roman", serif`; spaced(ctx, 3); cut(ctx, s, W / 2, y * H, '#4a3324', 'rgba(232,206,176,.5)'); } };
  T.add('stone1873', [900, 1080, block([['ADD-RAN COLLEGE', 0.13, 78], ['FOUNDED', 0.24, 66], ['BY', 0.345, 58], ['J. A. CLARK', 0.445, 66], ['A. CLARK  President', 0.54, 54], ['R. CLARK  Vice President', 0.63, 50], ['1873', 0.735, 84], ['LAID BY GRANBURY LODGE', 0.865, 48], ['A. F. & A. M. NO. 392', 0.935, 46]]), [1, 1], 14]);
  T.add('stone1890', [900, 1080, block([['ADD-RAN', 0.075, 60], ['CHRISTIAN UNIVERSITY', 0.142, 60], ['CHARTERED 1890', 0.208, 52], ['BOARD OF DIRECTORS', 0.272, 52], ...['J. J. JARVIS, President', 'R. CLARK, Secretary', 'CHARLES CARLTON', 'J. F. SMITH', 'E. T. SMITH', 'W. H. DEMMON', 'A. G. DABNEY', 'G. M. BOYNTON', 'J. N. VOTAW', 'T. A. WYTHE', 'ALFRED IRBY', 'H. M. BANDY', 'A. CLARK'].map((s, i) => [s, 0.336 + i * 0.05, 38])]), [1, 1], 15]);
  T.add('regents', [900, 1320, (ctx, W, H, seed) => {
    const r = rng(seed); ctx.fillStyle = '#e4e4e2'; ctx.fillRect(0, 0, W, H); blotches(ctx, W, H, r, 14, 50, 170, 'rgba(150,152,156,A)', 0.04, 0.1); ctx.textBaseline = 'middle';
    const line = (s, x, y, px, f = '700') => { ctx.font = `${f} ${px}px Arial, Helvetica, sans-serif`; spaced(ctx, 4); cut(ctx, s, x, y, '#66676c', '#ffffff'); };
    ctx.textAlign = 'center'; line('THORP SPRINGS', W / 2, H * 0.07, 78); line('CHRISTIAN COLLEGE', W / 2, H * 0.145, 74); line('Board of Regents', W / 2, H * 0.21, 52, 'italic 400'); ctx.textAlign = 'left';
    ['Dr. T. H. DABNEY', 'J. T. STRICKLIN', 'Dr. T. A. MILLER', 'J. L. RUTHERFORD', 'W. C. LANFORD', 'M. H. MOORE', 'J. S. DUNN', 'WILLIAM TOLBERT', 'T. F. JASPER', 'C. R. NICHOL', 'E. M. DABNEY', 'J. E. CHILES', 'J. D. SHIPMAN'].forEach((s, i) => line(s, W * 0.12, H * (0.275 + i * 0.056), 54));
  }, [1, 1], 16]);
  T.add('peeling', [1024, 512, (ctx, W, H, seed) => {                        // boards 6 in. wide, gone gray, with the white paint coming off
    const r = rng(seed), n = 8, h = H / n;
    for (let i = 0; i < n; i++) {
      const l = 126 + r() * 30; ctx.fillStyle = `rgb(${l},${l - 5},${l - 13})`; ctx.fillRect(0, i * h, W, h);
      for (let k = 0; k < 60; k++) { ctx.fillStyle = `rgba(${r() < 0.5 ? '58,52,46' : '190,184,172'},${0.08 + r() * 0.14})`; ctx.fillRect(r() * W, i * h + r() * h, 40 + r() * 220, 1); }
      for (let k = 0; k < 90; k++) { const x = r() * W, w = 10 + r() * r() * 150, y = i * h + r() * h * 0.8, q = 1 + r() * h * 0.22; ctx.fillStyle = `rgba(222,218,208,${0.14 + r() * 0.42})`; for (const d of [0, -W]) ctx.fillRect(x + d, y, w, Math.min(q, (i + 1) * h - y)); }
      ctx.fillStyle = 'rgba(30,26,22,.55)'; ctx.fillRect(0, (i + 1) * h - 4, W, 4);
    }
  }, [8, 4], 17, { relief: [0.6, 0.2] }]);
  T.add('tuft', [256, 256, (ctx, W, H, seed) => {                            // a clump of dry grass
    const r = rng(seed); ctx.clearRect(0, 0, W, H); ctx.lineCap = 'round';
    for (let i = 0; i < 95; i++) { const x = W * (0.12 + r() * 0.76), b = (x / W - 0.5) * 70 + (r() - 0.5) * 60, t = H * (0.04 + r() * r() * 0.7), g = r(); ctx.strokeStyle = g < 0.16 ? `rgb(${128 + r() * 24},${136 + r() * 20},74)` : `rgb(${184 + r() * 50},${152 + r() * 44},${88 + r() * 34})`; ctx.lineWidth = 2.4 + r() * 2; ctx.beginPath(); ctx.moveTo(x, H); ctx.quadraticCurveTo(x + b * 0.2, (H + t) / 2, x + b, t); ctx.stroke(); }
  }, [1, 1], 18]);
}

export function materials2000(T) {
  addTextures(T);
  const one = (n) => { const t = T[n]; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
  return {
    granite: std({ map: T.granite, color: 0xd6d5d2, roughness: 0.85 }), marker1936: std({ map: one('marker1936'), color: 0xd6d5d2, roughness: 0.85 }), sandstone: std({ map: T.sandstone, roughness: 1 }),
    stone1873: std({ map: one('stone1873'), roughness: 1 }), stone1890: std({ map: one('stone1890'), roughness: 1 }), regents: std({ map: one('regents'), roughness: 0.7 }),
    wallStone: std({ map: T.granite, color: 0xc4b8a2, roughness: 1 }),
    peeling: std({ map: T.peeling, roughness: 0.95 }), paint: std({ map: T.plaster, color: 0xe2ded3, roughness: 0.9 }), brownRoof: std({ map: T.shingles, color: 0xd9a577, roughness: 1 }), greenRoof: std({ map: T.shingles, color: 0x86a083, roughness: 1 }),
    grayWood: std({ map: T.boardsGrey, color: 0xbdb6aa, roughness: 1 }), concrete: std({ map: T.plaster, color: 0xa9a394, roughness: 1 }), plaque: std({ color: 0x23252b, roughness: 0.5, metalness: 0.3 }),
    asphalt: std({ map: T.plaster, color: 0x9d9a94, roughness: 1 }), tuft: std({ map: one('tuft'), alphaTest: 0.42, color: 0xe8dcc0, roughness: 1 }),
  };
}

// GS(name): the part to draw into. cyl(geo, key, x, y0, y1, z, r0, r1, n)
export function field2000(GS, { groundAt, high, cyl, rnd }) {
  const ri = (a, b) => a + rnd() * (b - a), sq = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const post = (g, k, x, z, w, y0, y1) => g.box(k, [x - w / 2, y0, z - w / 2], [x + w / 2, y1, z + w / 2]);
  // a gable roof: ridge along z at x = cx; half the span, the eaves' and ridge's heights (top of the roof), the two ends
  const roof = (g, key, cx, hw, ye, yr, z0, z1) => {
    const sl = Math.hypot(hw, yr - ye);
    for (const s of [-1, 1]) {
      const a = V(cx, yr, z0), b = V(cx + s * hw, ye, z0), c = V(cx + s * hw, ye, z1), d = V(cx, yr, z1), n = V(s * (yr - ye), hw, 0), L = z0 - z1, dn = V(0, -0.16, 0);
      g.quad(key, [a, b, c, d], [[0, sl], [0, 0], [L, 0], [L, sl]], n);
      g.quad('grayWood', [a, b, c, d].map((p) => p.clone().add(dn)), [[0, 0], [0, sl], [L, sl], [L, 0]], n.clone().negate());
      g.beam('peeling', V(cx + s * hw, ye - 0.2, z0), V(cx + s * hw, ye - 0.2, z1), 0.12, 0.5);
      for (const z of [z0, z1]) g.beam('peeling', V(cx, yr - 0.2, z), V(cx + s * hw, ye - 0.2, z), 0.12, 0.5);
    }
  };
  const gable = (g, cx, hw, ye, yr, z, d = 0.14) => slab(g, { front: 'peeling', side: 'grayWood' }, (a, b, c) => V(cx + a, b, z - c), [[-hw, ye - 0.2], [hw, ye - 0.2], [hw, ye], [0, yr], [-hw, ye]], { w0: 0, w1: d });

  { // ---- the tabernacle: 48 by 75 ft, a porch on round columns, a cupola on its front end
    const g = GS('m_tabernacle'), W = 24, z0 = -8, z1 = -83, k = (17.6 - 7.5) / W, y = (x) => 17.6 - k * Math.abs(x);
    g.box('concrete', [-W - 0.8, -3, z1 - 0.8], [W + 0.8, 0.3, z0 + 0.8]); g.box('concrete', [-9.6, -3, z0], [9.6, 0.25, 6]);
    for (let i = 0; i <= 6; i++) {
      const z = z0 - 0.6 - i * (z0 - z1 - 1.2) / 6;
      for (const x of [-W + 0.6, -9, 9, W - 0.6]) post(g, i % 6 === 0 || Math.abs(x) > 20 ? 'paint' : 'grayWood', x, z, 0.95, 0.2, Math.abs(x) > 20 ? 7.6 : 7.9);
      if (i % 6) { g.beam('grayWood', V(-W + 0.4, 7.7, z), V(W - 0.4, 7.7, z), 0.35, 0.7); for (const s of [-1, 1]) g.beam('grayWood', V(s * 0.1, 17.1, z), V(s * W, 7.35, z), 0.3, 0.5); post(g, 'grayWood', 0, z, 0.4, 7.9, 17.1); }
    }
    for (const x of [-W + 0.6, -9, 9, W - 0.6]) g.beam('grayWood', V(x, 7.7, z0 - 0.3), V(x, 7.7, z1 + 0.3), 0.5, 0.7);
    gable(g, 0, W, 7.4, 17.45, z0); gable(g, 0, W, 7.4, 17.45, z1 + 0.14);
    roof(g, 'brownRoof', 0, W + 1.6, y(W + 1.6) + 0.1, 17.7, z0 + 1.1, z1 - 1.1);
    for (const [x, z, key] of [[-7.9, 4.4, 'paint'], [7.9, 4.4, 'paint'], [-7.9, -5.6, 'grayWood'], [7.9, -5.6, 'grayWood']]) { cyl(g, key, x, 0.2, 10.1, z, 0.78, 0.68, 16); post(g, 'concrete', x, z, 1.8, 0.2, 0.45); post(g, key, x, z, 1.7, 10.1, 10.4); }
    for (const s of [-1, 1]) g.beam('peeling', V(s * 7.9, 10.7, 5), V(s * 7.9, 10.7, z0), 0.6, 0.6); g.beam('peeling', V(-8.4, 10.7, 4.6), V(8.4, 10.7, 4.6), 0.5, 0.6);
    for (let z = 2.5; z > z0; z -= 2) g.beam('grayWood', V(-7.9, 10.8, z), V(7.9, 10.8, z), 0.16, 0.45);
    gable(g, 0, 8.5, 10.9, 15.2, 5); roof(g, 'brownRoof', 0, 9.6, 10.35, 15.4, 6.2, z0);
    const c = [0, -5.2]; for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const p = (u, v) => V(nx * 2.6 + nz * u, v, c[1] + nz * 2.7 - nx * u), w = nx ? 2.7 : 2.6; g.quad('peeling', [p(-w, 13), p(w, 13), p(w, 20.1), p(-w, 20.1)], [[-w, 13], [w, 13], [w, 20.1], [-w, 20.1]], V(nx, 0, nz)); }                          // the cupola
    gable(g, 0, 2.6, 20, 21.4, c[1] + 2.7); gable(g, 0, 2.6, 20, 21.4, c[1] - 2.56); roof(g, 'brownRoof', 0, 3.6, 19.65, 21.6, c[1] + 3.6, c[1] - 3.6);
    for (let i = 0; i < 9; i++) { const x = 0.5 + i * 0.35 + ri(-0.5, 0.5), z = 8.6 + i * 3.6; g.obox('concrete', V(x, groundAt(x, z) + 0.02, z), V(1, 0, 0), Y, V(0, 0, 1), [ri(2.1, 2.9), 0.1, 1.5]); }       // the broken walk (PHOTO, 2005)
  }
  const stone = (name, [x, z], w, d, key, faces, y0, shape) => {              // an upright stone; faces: { front, back } with words on them
    const g = GS(name), P = (a, b, c) => V(x + a, y0 + b, z + d / 2 - c), h = Math.max(...shape.map((p) => p[1])), uv = ([a, b]) => [(a + w / 2) / w, b / h], back = ([a, b]) => [(w / 2 - a) / w, b / h];
    slab(g, { front: key }, P, shape, { w0: 0, w1: d, front: false, back: false });
    g.face(faces.front || key, shape, [], (q) => P(q[0], q[1], 0), V(0, 0, 1), faces.front ? uv : (q) => q); g.face(faces.back || key, shape, [], (q) => P(q[0], q[1], d), V(0, 0, -1), faces.back ? back : (q) => q);
    return g;
  };
  { // ---- the marker of 1936
    const [x, z] = PLACE.marker, y0 = groundAt(x, z) - 0.05;
    stone('m_marker', PLACE.marker, MW, MD, 'granite', { front: 'marker1936' }, y0, [[-MW / 2, 0], [MW / 2, 0], [MW / 2, MS], [0, MP], [-MW / 2, MS]]);
  }
  { // ---- the college's cornerstone: one block, cut in 1873 and again in 1890 on the other side
    const [x, z] = PLACE.stone, y0 = groundAt(x, z);
    GS('m_stone').box('concrete', [x - 1.45, y0 - 0.6, z - 1.3], [x + 1.45, y0 + 0.55, z + 1.3]);
    const g = stone('m_stone', PLACE.stone, 2.1, 1.8, 'sandstone', { front: 'stone1873', back: 'stone1890' }, y0 + 0.55, rect(-1.05, 1.05, 0, 2.5)); g.box('plaque', [x - 0.62, y0 + 3.05, z - 0.4], [x + 0.62, y0 + 3.12, z + 0.4]);
  }
  { // ---- the regents' stone in its low rock wall
    const [x, z] = PLACE.regents, y0 = groundAt(x, z); stone('m_regents', PLACE.regents, 1.75, 0.3, 'regents', { front: 'regents' }, y0 + 0.5, rect(-0.875, 0.875, 0, 2.55));
    const g = GS('m_regents'); for (let i = 0; i < 3; i++) for (let u = -5; u < 5;) { const w = ri(0.8, 1.7), a = u + w / 2; if (i === 0 || Math.abs(a) > 0.95 + w / 2) g.obox('wallStone', V(x + a, y0 + 0.24 + i * 0.62, z - 0.12 + ri(-0.06, 0.06)), V(1, ri(-0.03, 0.03), 0).normalize(), Y, V(0, 0, 1), [w / 2 - 0.03, 0.3, 0.55], { uvOff: [ri(0, 9), ri(0, 9)] }); u += w; }
  }
  { // ---- the small shed with the green roof: closed at one end, open on posts at the other
    const g = GS('m_shed'), [x, z] = PLACE.shed, hx = 7, hz = 14, y = groundAt(x, z);
    g.box('concrete', [x - hx - 0.4, y - 1, z - hz - 0.4], [x + hx + 0.4, y + 0.25, z + hz + 0.4]);
    g.box('concrete', [x - hx, y, z - hz], [x + hx, y + 7.2, z - hz + 9]); g.box('dark', [x - hx - 0.05, y + 0.3, z - hz + 5], [x - hx + 0.4, y + 6.6, z - hz + 7.7]);
    for (const s of [-1, 1]) for (const d of [1, 7, 13.4]) post(g, 'concrete', x + s * (hx - 0.5), z + d, 1, y, y + 7.2);
    for (const [e, d] of [[z + hz, 0.14], [z - hz + 0.14, 0.14]]) gable(g, x, hx, y + 7.2, y + 10.4, e, d);
    roof(g, 'greenRoof', x, hx + 1.2, y + 6.8, y + 10.6, z + hz + 1, z - hz - 1);
  }
  { // ---- the two pillars by the road, said in 1985 to have come from the college's front
    const g = GS('m_pillars'); PLACE.pillars.forEach(([x, z], i) => { const y = groundAt(x, z), lean = i ? 0.02 : -0.045, m = new THREE.Matrix4().makeRotationZ(lean).setPosition(x, y, z); g.addBuffer('paint', new THREE.CylinderGeometry(0.62, 0.75, 10.4, 18).translate(0, 4.9, 0), m.clone(), 3); g.addBuffer('paint', new THREE.CylinderGeometry(0.78, 0.7, 0.45, 18).translate(0, 10.2, 0), m.clone(), 3); });
  }
  { // ---- the dry grass, tall where no one has mown
    const g = GS('m_grass'), n = high ? 8200 : 2400;
    const tuft = (geo, q) => { const s = geo._g('tuft'); for (const i of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) { s.p.push(q[i].x, q[i].y, q[i].z); s.n.push(0, 1, 0); s.u.push(...sq[i]); } };       // both sides, each lit from above like the ground
    const bare = (x, z) => (Math.abs(x) < 26 && z < -6 && z > -85) || (Math.abs(x) < 10.5 && z > -9 && z < 7) || (Math.abs(x + 75) < 8.5 && Math.abs(z + 22) < 15.5) || PLACE.pillars.some((p) => Math.hypot(x - p[0], z - p[1]) < 1.6)
      || [PLACE.marker, PLACE.stone].some((p) => Math.abs(x - p[0]) < 3.4 && z > p[1] - 2.4 && z < p[1] + 14) || (Math.abs(x - PLACE.stone[0]) < 4 && z < 8 && z > -8) || (Math.abs(x - PLACE.regents[0]) < 3.2 && z > PLACE.regents[1] - 1.4 && z < PLACE.regents[1] + 12) || (Math.abs(x - 1.5) < 4 && z > 5 && z < 42);
    for (let i = 0; i < n; i++) {
      const near = rnd() < 0.5, x = near ? ri(-60, 60) : ri(-185, 125), z = near ? ri(-20, 60) : ri(-125, 118); if (bare(x, z)) continue;
      const h = ri(0.7, 1.5) * (Math.abs(x) < 30 && z < 14 && z > -14 ? 1.5 : 1), w = h * ri(1.1, 2), y = groundAt(x, z) - 0.05;
      for (let k = 0, a = rnd() * 3.14; k < 2; k++, a += 1.57) { const c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2; tuft(g, [V(x - c, y, z - s), V(x + c, y, z + s), V(x + c, y + h, z + s), V(x - c, y + h, z - s)]); }
    }
  }
}

// the woods to the north and west, and the bushes round the pillars (PHOTO, their places loosely)
export function trees2000(groundAt, high) {
  const o = new THREE.Group(), add = (at, sx, sy, seed) => at.forEach(([x, z, k], i) => { const t = makeTrees({ n: 0, seed: seed + i, ground: 0, detail: high ? 2 : 1, at: [[0, 0, 'broad', k]] }); t.scale.set(sx, sy, sx); t.position.set(x, groundAt(x, z) - (sy < 1 ? 1.4 : 0.6), z); o.add(t); });
  add([[-175, -118, 0.62], [-146, -128, 0.7], [-118, -124, 0.62], [-90, -134, 0.72], [-60, -128, 0.62], [-30, -136, 0.68], [4, -130, 0.62], [36, -138, 0.7], [68, -128, 0.6], [98, -122, 0.66], [126, -104, 0.6], [-196, -92, 0.66]], 1.75, 1, 40);
  add([[-155, -43, 0.24], [-150, -52, 0.22], [-155, -61, 0.2]], 1.2, 0.8, 60);
  return o;
}
