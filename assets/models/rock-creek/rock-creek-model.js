// Rock Creek Meeting-House (Colbert County, Alabama): the 3D model, built in code. The log house where John Taylor and T. B.
// Larimore preached and the Srygleys grew up, about 1840 to 1870, first as built and then doubled in length.
//
// Units are FEET. Axes: x = east, y = up, z = south; the origin is the middle of the doubled house, y = 0 the floor. The old log
// square is the west half (x -24 to 0), the slab addition the east half (x 0 to 24). No picture of the house is known. Sources:
//   S&T    F. D. Srygley, Smiles and Tears (1889), pp. 21-23: this very house, described by a man who grew up there. Every size in it is "about".
//   DIXIE  F. D. Srygley, Seventy Years in Dixie (1891), pp. 131-138: how log houses in that country were built. Not about this house.
//   PHOTO  the site's photograph of the upping-stone.       GUESS  no source.
// See planning/3d-models/rock-creek/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, slab, rect, frameP, PLAN, std, meshes, seeded, openingFrame, makeTrees, flameCards, flameMaterial, smokePlume, smokeMaterial } from '../kit.js';
import { makeLog, drawLog, left, pole, halfLog } from '../round-logs.js';
import { landMesh } from '../frame-church.js';
import { addSettingTextures } from '../horse-hollow-cabin/horse-hollow-cabin-setting.js';

export const D = {
  L: 24, Z: 12,                          // the log square, "about twenty-four feet square"; the addition "about the same": 48 by 24 in all (S&T)
  round: 0.95,                           // one round of logs, about 11 1/2 in. (GUESS; "logs about a foot through" was usual)
  r: 0.395, t: 0.82,                     // a log's half thickness, and the wall's; the rest of the round is the "large cracks" (S&T)
  sill: { h: 1.5 },                      // "usually eighteen inches square" (DIXIE)
  rows: 11, wallTop: 10.45,              // 11 rounds (GUESS: see the spec for its limits)
  over: 0.75,                            // the log ends past the corners (GUESS)
  rib: 2, pitch: 0.95 / 2,               // a rib "about two feet" further in for each round of logs (DIXIE): 25 degrees
  eave: 1.5,                             // "about eighteen inches" (DIXIE)
  board: { len: 4, show: 2.26 },         // clapboards "four feet long, from four to six inches wide and about a half an inch thick" (DIXIE)
  win: { half: 1.5, v0: 2.83, v1: 6.67 },        // "about three feet wide by four feet long" (S&T); height from the floor GUESS
  pwin: { x: 1.95, v0: 5.0, v1: 9.0 },           // the one "immediately behind the pulpit" (S&T); its height GUESS
  sideWins: { north: [-15.2, 15.6], south: [-12.6, 13.8] },                     // "others ... scattered along the side" (S&T); number and places GUESS
  door: { half: 1.7, west: 6.8, east: 0, top: 6.24, topE: 6.7 },                // "a large hole, called a door, in each end" (S&T); size, place GUESS
  pulpit: { L: 10, W: 6, floor: 2, deep: 4 },                                   // S&T, all four
  fire: { half: 2.5, top: 5.28, deep: 2 },       // "about five feet long, two feet deep and five feet high" (DIXIE); in the west end GUESS
  stack: { in: 2, top: 18.2 },                   // "a pen about two feet square, built of small sticks" (DIXIE); height GUESS
  seat: 1.42,                                    // GUESS
};
const { L, Z, t, rib } = D, K = D.pitch;
const IZ = Z - t;
const line = (z) => D.wallTop + K * (Z - Math.abs(z));          // the roof boards' underside
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// a gentle fall to the south and east: the hill country (GUESS)
export const groundAt = (x, z) => -2.05 - 0.011 * clamp(x, -70, 70) - 0.017 * clamp(z, -70, 90) - 0.00016 * Math.min(9000, Math.max(0, x * x + z * z - 3000));

const CLEAR = (x, z) => {                         // no tree in front of the views
  const a = Math.atan2(z, x) * 180 / Math.PI;
  return !(a > 28 && a < 152) && !(a < -35 && a > -75) && !(Math.abs(a) > 160);
};

export const CONFIG = {
  title: 'Rock Creek Meeting-House',
  file: 'rock-creek-meeting-house',
  stl: { scale: 100, header: 'Rock Creek Meeting-House, Colbert Co. AL, 1:100, millimetres' },
  eye: 5.25, ground: -2.05, center: [0, 0, 0],
  fov: { out: 40, in: 68 },
  exposure: { out: 1.0, in: 1.35 },
  fog: [230, 800],
  sun: { pos: [-52, 74, 62], target: [0, 4, 0], box: 48, far: 260, mapSize: 2048, intensity: 2.7 },
  orbit: { min: 20, max: 160, polar: 1.52, low: 3, box: [[-40, -2, -32], [44, 20, 44]], safe: 46, safeY: 9 },
  inLights: [],                                   // the model keeps its own lamps (day and evening): see lamps below
  horizon: { hills: 1.5 },
  trees: { n: 84, rMin: 58, rMax: 150, seed: 22, keep: CLEAR, at: [[-46, -30, 'broad', 1.15], [4, -46, 'broad', 1.05], [47, -33, 'broad', 1.1], [70, 40, 'broad', 1.2], [-30, -58, 'spruce', 0.9], [62, -12, 'spruce', 0.85]] },
  cut: ['roof old', 'roof old verge', 'roof new', 'gable logs west', 'gable logs joint', 'gable slabs'],
  views: {
    outside: { mode: 'out', pos: [-47, 8, 43], target: [-3.5, 4.4, 0] },
    inside: { mode: 'in', pos: [13.2, 0, 10.2], yaw: 46, pitch: -3 },
    pulpit: { mode: 'in', pos: [1.6, 0, 2.8], yaw: 4, pitch: -3 },
    preacher: { mode: 'in', pos: [0.6, 2, -8.2], yaw: 180, pitch: -9 },
    hearth: { mode: 'in', pos: [-13, 0, 2.6], yaw: 77, pitch: -8 },
    joint: { mode: 'out', pos: [5, 6, 31], target: [0.4, 5.2, 12] },
    chimney: { mode: 'out', pos: [-48, 6, -22], target: [-22, 7, 0] },
    back: { mode: 'out', pos: [24, 10, -50], target: [0, 5, 0] },
    stone: { mode: 'out', pos: [41, 4, 25], target: [31, -0.8, 9] },
    plan: { mode: 'out', pos: [0, 74, 0.5], target: [0, 0, 0], cut: true },
  },
  reveal: { period: 'outside', fire: 'hearth' },
  hint: { out: 'Drag to turn · Scroll or pinch to zoom · Right-drag to move · Click a doorway to step inside' },
};

// ------------------------------------------------------------------ materials
function addTextures(T) {
  addSettingTextures(T);                          // bark, riven boards, flat chimney rocks, daubed sticks (the Horse Hollow cabin's)
  const { rng, speckle, blotches, grain } = T.helpers;
  // boards from Sam Kennedy's saw: a spinning steel bar with a tooth in each end, which took "a whack at the saw-log every
  // revolution" (S&T): the boards' faces are scored all along in shallow arcs, one to each stroke
  const whacked = (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#a3937c'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W, 0); ctx.rotate(Math.PI / 2); grain(ctx, H, W, r, 90, 'rgba(74,58,42,A)', 0.1, 0.34, 6); ctx.restore();
    for (let y = -90; y < H + 10; y += 15 + r() * 9) {                                       // a stroke about every inch
      const k = 0.5 + r() * 0.8, arc = (dy) => { ctx.beginPath(); ctx.moveTo(-4, y + dy + 64); ctx.quadraticCurveTo(W * 0.5, y + dy - 40, W + 4, y + dy + 64); ctx.stroke(); };
      ctx.strokeStyle = `rgba(52,40,28,${0.14 * k})`; ctx.lineWidth = 2 + r() * 3; arc(0);
      ctx.strokeStyle = `rgba(236,224,204,${0.12 * k})`; ctx.lineWidth = 2; arc(4);
    }
    blotches(ctx, W, H, r, 26, 40, 140, 'rgba(84,76,66,A)', 0.05, 0.18);
    speckle(ctx, W, H, r, 7000, ['rgba(0,0,0,.08)', 'rgba(255,246,230,.08)'], 1.6);
  };
  T.add('whacked', [512, 1024, whacked, [2.4, 4.8], 2101]);                                     // a board standing
  T.add('whackedFlat', [1024, 512, (ctx, W, H, seed) => { ctx.save(); ctx.translate(W, 0); ctx.rotate(Math.PI / 2); whacked(ctx, H, W, seed); ctx.restore(); }, [4.8, 2.4], 2101]);   // and lying
  // the round side of a slab, some years in the weather: grey sapwood with long checks, and what is left of the bark
  T.add('slabBark', [1024, 1024, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#8f8778'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W, 0); ctx.rotate(Math.PI / 2); grain(ctx, H, W, r, 120, 'rgba(58,50,42,A)', 0.08, 0.3, 8); ctx.restore();
    for (let i = 0; i < 46; i++) {                                                             // strips of bark still on
      const w = 18 + r() * 70, h = 160 + r() * 620, x = r() * W, y = r() * H, sh = 30 + r() * 14;
      for (const dx of [0, -W]) for (const dy of [0, -H]) {
        ctx.fillStyle = `hsla(${26 + r() * 8},14%,${sh}%,.8)`; ctx.beginPath(); ctx.moveTo(x + dx + w / 2, y + dy);
        for (let k = 0; k <= 10; k++) ctx.lineTo(x + dx + w * (0.5 + 0.5 * Math.sin(k / 10 * Math.PI) ** 0.4 * (0.85 + 0.15 * Math.sin(k * 2.7 + i))), y + dy + h * k / 10);
        for (let k = 10; k >= 0; k--) ctx.lineTo(x + dx + w * (0.5 - 0.5 * Math.sin(k / 10 * Math.PI) ** 0.4 * (0.85 + 0.15 * Math.sin(k * 3.1 + i))), y + dy + h * k / 10);
        ctx.fill();
      }
    }
    for (let i = 0; i < 70; i++) {                                                             // checks and furrows
      const x = r() * W, y = r() * H, l = 60 + r() * 300; ctx.strokeStyle = `rgba(30,24,18,${0.2 + r() * 0.35})`; ctx.lineWidth = 1 + r() * 2.5;
      for (const dy of [0, -H]) { ctx.beginPath(); ctx.moveTo(x, y + dy); ctx.quadraticCurveTo(x + (r() - 0.5) * 8, y + dy + l / 2, x + (r() - 0.5) * 6, y + dy + l); ctx.stroke(); }
    }
    blotches(ctx, W, H, r, 40, 20, 90, 'rgba(150,146,134,A)', 0.05, 0.2);
    speckle(ctx, W, H, r, 14000, ['rgba(0,0,0,.12)', 'rgba(240,236,224,.1)'], 2);
  }, [6, 8], 2102]);
  // sticks and dirt: "mud, made of red clay" (DIXIE, p. 135), smeared by hand; the colour is the material's
  T.add('mud', [512, 512, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#a58d70'; ctx.fillRect(0, 0, W, H);
    blotches(ctx, W, H, r, 60, 16, 70, 'rgba(120,92,64,A)', 0.1, 0.32); blotches(ctx, W, H, r, 40, 14, 60, 'rgba(202,184,154,A)', 0.1, 0.3);
    for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * H, l = 20 + r() * 60; ctx.strokeStyle = `rgba(80,62,44,${0.1 + r() * 0.2})`; ctx.lineWidth = 1 + r() * 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l / 2, y + (r() - 0.5) * 14, x + l, y + (r() - 0.5) * 8); ctx.stroke(); }
    speckle(ctx, W, H, r, 12000, ['rgba(0,0,0,.16)', 'rgba(255,244,220,.14)', 'rgba(96,66,42,.2)'], 2);
  }, [3, 3], 2103]);
  // a path worn in the grass: u across it, its edges broken and fading out
  T.add('worn', [256, 1024, (ctx, W, H, seed) => {
    const r = rng(seed); ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < 5200; i++) {
      const u = (r() + r() + r()) / 3, y = r() * H, s = 4 + r() * 15, a = 0.5 * Math.max(0, 1 - Math.abs(u - 0.5) * 2.3);
      ctx.fillStyle = `hsla(${24 + r() * 8},${24 + r() * 12}%,${36 + r() * 14}%,${a})`;
      for (const dy of [0, H, -H]) { ctx.beginPath(); ctx.ellipse(u * W, y + dy, s, s * (0.6 + r() * 0.5), r() * 3, 0, 7); ctx.fill(); }
    }
    for (let i = 0; i < 900; i++) { const u = 0.5 + (r() - 0.5) * 0.7; ctx.fillStyle = `rgba(${r() < 0.5 ? '60,44,30' : '206,186,156'},${0.2 + r() * 0.3})`; ctx.fillRect(u * W, r() * H, 1 + r() * 3, 1 + r() * 2.5); }
  }, [1, 6], 2104]);
}
function makeMaterials(T) {
  addTextures(T);
  const onGround = (o) => std({ ...o, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  return {
    log1: std({ map: T.logFace, color: 0xcfc6b8, roughness: 0.95 }), log2: std({ map: T.logFace, color: 0xbcb1a1, roughness: 0.95 }), log3: std({ map: T.logFace, color: 0xa89d8d, roughness: 0.95 }),
    end: std({ map: T.endGrain, color: 0xbfae94, roughness: 0.95 }), fresh: std({ map: T.endGrain, color: 0xd6c19c, roughness: 0.95 }),
    pole: std({ map: T.logFace, color: 0xa99f91, roughness: 0.95 }), hewn: std({ map: T.timber, color: 0xb8a88e, roughness: 0.92 }),
    riven: std({ map: T.riven, color: 0xb9ad9b, roughness: 0.95 }), rivenNew: std({ map: T.riven, color: 0xcdbb9c, roughness: 0.95 }), rivenUnder: std({ map: T.riven, color: 0x927f68, roughness: 0.95 }),
    slab1: std({ map: T.slabBark, color: 0xd6cbb8, roughness: 0.95 }), slab2: std({ map: T.slabBark, color: 0xb9ac98, roughness: 0.95 }), slab3: std({ map: T.slabBark, color: 0xe6d8bf, roughness: 0.95 }),
    slabIn: std({ map: T.whacked, color: 0xd2c6b4, roughness: 0.92 }), strip: std({ map: T.slabBark, color: 0x9f917d, roughness: 0.95 }),
    sawn: std({ map: T.whackedFlat, color: 0xcabda9, roughness: 0.92 }), puncheon: std({ map: T.timber, color: 0x948a7c, roughness: 0.85 }), boardFloor: std({ map: T.whackedFlat, color: 0xb3a38e, roughness: 0.9 }),
    seat: std({ map: T.timber, color: 0xe0c08e, roughness: 0.7 }), seatBark: std({ map: T.bark, color: 0xb39c80, roughness: 0.95 }),
    pulpit: std({ map: T.whackedFlat, color: 0xbfab8e, roughness: 0.85 }),
    rock: std({ map: T.chimStone, color: 0xb3a894, roughness: 0.95 }), soot: std({ map: T.chimStone, color: 0x4a433d, roughness: 1 }),
    clay: std({ map: T.mud, color: 0xb58c70, roughness: 1 }), clayIn: std({ map: T.earth, color: 0x54392a, roughness: 1 }), stick: std({ map: T.logFace, color: 0x9c8f7e, roughness: 0.95 }),
    stone: std({ map: T.stone, color: 0xa9a294, roughness: 0.95 }), upping: std({ map: T.stone, color: 0x8d8a7e, roughness: 0.95 }), earth: onGround({ map: T.worn, color: 0xd8c4a8, roughness: 1, transparent: true, depthWrite: false }), under: std({ color: 0x3b3129, roughness: 1 }),
    fireLog: std({ color: 0x1e1814, roughness: 1 }), ember: std({ color: 0x3a1a0c, emissive: 0xff4a10, emissiveIntensity: 1.6, roughness: 1 }), ash: std({ color: 0x4a443e, roughness: 1 }),
    flame: flameMaterial(T), smoke: smokeMaterial(T),
    tallow: std({ color: 0xe8dcc0, roughness: 0.6 }), paper: std({ color: 0xe9e0c8, roughness: 0.9 }), leather: std({ color: 0x3a2a20, roughness: 0.7 }),
    cedar: std({ map: T.timber, color: 0xb0764e, roughness: 0.8 }), gourd: std({ color: 0xc19a58, roughness: 0.6 }),
    hole: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),          // what a click on an open doorway meets: see doors
    grass: std({ map: T.grass, color: 0xe2d2a6, roughness: 1 }),
  };
}

// ------------------------------------------------------------------ the model
export function build(T) {
  const M = makeMaterials(T), fine = T.quality === 'high', N = fine ? 12 : 8;
  const root = new THREE.Group();
  root.name = 'Rock Creek Meeting-House';
  const geos = {}, G = (n) => geos[n] || (geos[n] = new Geo());
  const st = { period: 'doubled', light: 'day', fire: 'out' };
  const rand = seeded(1868);

  // ================================================================ the log square
  const vA = (k) => D.round * (k + 0.5), vB = (k) => D.round * k;                 // side walls; end walls, half a log lower
  const P = {
    south: frameP(V(-L, 0, Z), V(1, 0, 0), Y, V(0, 0, -1)), north: frameP(V(-L, 0, -Z), V(1, 0, 0), Y, V(0, 0, 1)),
    west: frameP(V(-L, 0, -Z), V(0, 0, 1), Y, V(1, 0, 0)), joint: frameP(V(0, 0, -Z), V(0, 0, 1), Y, V(-1, 0, 0)),
  };
  const wh = (x, v0 = D.win.v0, v1 = D.win.v1) => [x + L - D.win.half, x + L + D.win.half, v0, v1];
  const holes = {
    south: [wh(D.sideWins.south[0])], north: [wh(D.sideWins.north[0])],
    west: [[D.door.west + Z - D.door.half, D.door.west + Z + D.door.half, -0.3, D.door.top], [Z - D.fire.half, Z + D.fire.half, -0.3, D.fire.top]],
    joint: [],
  };
  const o = () => D.over + (rand() - 0.5) * 0.35;
  for (const side of ['south', 'north']) {
    // the sill, hewn square; the rounds of logs; their ends past the joint, sawn off when the addition came
    slab(G('logs'), { front: 'hewn', side: 'hewn' }, P[side], rect(-0.35, L, -D.sill.h, 0), { w0: 0, w1: 0.95 });
    for (let k = 0; k < D.rows; k++) {
      const log = makeLog(rand, vA(k), t / 2, D.r);
      for (const [a, b] of left(-o(), L, vA(k), D.r, holes[side])) drawLog(G('logs'), P[side], log, a, b, { n: N, ends: ['end', b > L - 0.1 ? 'fresh' : 'end'] });
      drawLog(G('joint ends'), P[side], log, L, L + o(), { n: N });
    }
    for (const h of holes[side]) openingFrame(G('logs'), 'hewn', P[side], h[0], h[1], h[2], h[3], t, { b: 0.13, proud: 0.03, face: 0 });
  }
  for (const end of ['west', 'joint']) {
    for (let k = -1; k < D.rows; k++) {
      const top = k === D.rows - 1;                                                 // the last, "a longer log", carries the butting poles (DIXIE)
      const log = makeLog(rand, top ? 9.3 : vB(k), t / 2, top ? 0.4 : D.r), e0 = top ? D.eave + 0.45 : o(), e1 = top ? D.eave + 0.45 : o();
      if (end === 'west') for (const [a, b] of left(-e0, 2 * Z + e1, vB(k), D.r, holes.west)) drawLog(G('logs'), P.west, log, a, b, { n: N });
      else if (top || k < 0) drawLog(G('logs'), P.joint, log, -e0, 2 * Z + e1, { n: N });
      else {                                                                        // cut away between the corners when the house was doubled (GUESS)
        drawLog(G('logs'), P.joint, log, -e0, t + 0.04, { n: N, ends: ['end', 'fresh'] });
        drawLog(G('joint wall'), P.joint, log, t + 0.04, 2 * Z - t - 0.04, { n: N });
        drawLog(G('logs'), P.joint, log, 2 * Z - t - 0.04, 2 * Z + e1, { n: N, ends: ['fresh', 'end'] });
      }
    }
    // "end-stuff": the gable, each log shorter as the ribs come in (DIXIE)
    for (let j = 1; j <= 6; j++) {
      const v = 9.5 + D.round * j - (j === 6 ? 0.1 : 0), half = Z - (v + 0.4 - D.wallTop) / K - 0.06;
      drawLog(G(end === 'west' ? 'gable logs west' : 'gable logs joint'), P[end], makeLog(rand, v, t / 2, D.r), Z - half, Z + half, { n: N });
    }
  }
  {                                                                                 // the two openings in the west end
    const [d, f] = holes.west;
    openingFrame(G('logs'), 'hewn', P.west, d[0], d[1], -0.45, d[3], t, { b: 0.14, proud: 0.03, face: 0, sill: false });
    slab(G('logs'), { front: 'hewn' }, P.west, rect(d[0], d[1], -0.6, -0.02), { w0: -0.05, w1: t });
    for (const u of [f[0], f[1]]) slab(G('logs'), { front: 'hewn' }, P.west, rect(u - 0.09, u + 0.09, -0.45, f[3]), { w0: 0.02, w1: t + 0.02 });
  }
  // posts pinned to the cut ends at the joint, under the log left across (GUESS)
  for (const s of [-1, 1]) G('joint posts').box('hewn', [-0.72, -0.2, Math.min(s * IZ, s * (IZ - 0.42))], [-0.12, 9.0, Math.max(s * IZ, s * (IZ - 0.42))]);
  // print only: the cracks filled, or the logs would print as loose sticks
  for (const w of ['south', 'north', 'west', 'joint']) {
    const len = w === 'south' || w === 'north' ? L : 2 * Z, hs = holes[w].map((h) => rect(h[0], h[1], h[2], h[3]));
    const top = w === 'south' || w === 'north' ? 10.1 : 9.5;
    if (w === 'joint') slab(G('joint wall (print)'), { front: 'log1' }, P[w], rect(0.3, len - 0.3, -0.6, top), { w0: 0.25, w1: t - 0.25 });
    else {
      const door = w === 'west' ? [[0.3, -1.2], [len - 0.3, -1.2], [len - 0.3, top], [0.3, top]] : rect(0.3, len - 0.2, -0.6, top);
      slab(G('logs (print)'), { front: 'log1' }, P[w], door, { holes: hs, w0: 0.25, w1: t - 0.25 });
    }
  }
  for (const [w, n] of [['west', 'gable logs west (print)'], ['joint', 'gable logs joint (print)']]) slab(G(n), { front: 'log1' }, P[w], [[0.7, 9.3], [2 * Z - 0.7, 9.3], [2 * Z - 0.7, line(Z - 0.7) - 0.25], [Z, line(0) - 0.35], [0.7, line(Z - 0.7) - 0.25]], { w0: 0.25, w1: t - 0.25 });

  // ---------------- the roof: ribs, clapboards, butting poles, knees and weight poles, no nails (DIXIE, pp. 133-135)
  const ang = Math.atan(K), SIN = Math.sin(ang), COS = Math.cos(ang), zE = Z + D.eave, SL = zE / COS;
  // a point on the south (s = 1) or north slope: x, distance up from the eave, height over the boards' underside
  const R = (s, x, q, d) => V(x, line(zE), s * zE).addScaledVector(V(0, SIN, -s * COS), q).addScaledVector(V(0, COS, s * SIN), d);
  for (let z = -Z + rib; z <= Z - rib; z += rib) pole(G('roof old'), 'pole', V(-L - 0.55, line(z) - (z ? 0.27 : 0.33), z), V(0.5, line(z) - (z ? 0.27 : 0.33), z), 0.25 + rand() * 0.03, { off: rand() * 6 });
  // courses of riven boards, two thick so that the upper break the joints of the lower
  const boards = (g, key, x0, x1, { len, show, th = 0.045 }) => {
    for (const s of [-1, 1]) {
      const Nn = V(0, COS, s * SIN), Dn = V(0, -SIN, s * COS);
      for (let c = 0, q = 0; q < SL - 0.3; c++, q += show) {
        const q1 = Math.min(SL + 0.16, q + len);
        for (const k of [0, 1]) for (let x = x0 - (k ? 0.22 : 0) - (c % 2) * 0.13, w = 0; x < x1 - 0.01; x += w) {
          w = 0.36 + rand() * 0.15;                                                    // four to six inches wide
          const a = Math.max(x0, x), b = Math.min(x1, x + w) - 0.012;
          if (b - a < 0.05) continue;
          const e = c ? rand() * 0.09 : rand() * 0.05, up = 0.03 + k * th + (c ? 0.08 : 0), lift = rand() * 0.012, d1 = 0.02 + k * th;
          const A = R(s, a, q + e, up + th + lift), B = R(s, b, q + e, up + th + lift), U = [rand() * 2.6, rand() * 5];
          g.quad(key, [A, B, R(s, b, q1, d1 + th), R(s, a, q1, d1 + th)], [[U[0], U[1]], [U[0] + b - a, U[1]], [U[0] + b - a, U[1] + q1 - q], [U[0], U[1] + q1 - q]], Nn);
          g.quad(key, [A, B, R(s, b, q + e, up - 0.03), R(s, a, q + e, up - 0.03)], [[U[0], 0], [U[0] + b - a, 0], [U[0] + b - a, 0.08], [U[0], 0.08]], Dn);
        }
      }
      g.quad('rivenUnder', [R(s, x0, 0, 0), R(s, x1, 0, 0), R(s, x1, SL, 0), R(s, x0, SL, 0)], [[x0, 0], [x1, 0], [x1, SL], [x0, SL]], Nn.clone().negate());
      for (const x of [x0, x1]) g.quad(key, [R(s, x, 0.05, 0), R(s, x, SL, 0), R(s, x, SL, 0.12), R(s, x, 0.05, 0.12)], [[0, 0], [0, SL], [0.12, SL], [0.12, 0]], V(Math.sign(x - x0 - 0.1), 0, 0));
    }
  };
  const X0 = -L - 0.62;
  boards(G('roof old'), 'riven', X0, 0.03, D.board);
  boards(G('roof old verge'), 'riven', 0.03, 0.62, D.board);                              // trimmed back when the addition came
  for (const s of [-1, 1]) {
    const x1 = 0.75, up = 0.17;
    pole(G('roof old'), 'pole', R(s, X0 - 0.05, -0.2, 0.16), R(s, x1, -0.2, 0.16), 0.24, { off: rand() * 5 });                     // the butting pole
    for (let c = 0, q = 0; c < 6; c++, q += D.board.show) {
      const qw = Math.min(q + 2.02, SL - 0.45), r = 0.2 + rand() * 0.03;
      pole(G('roof old'), 'pole', R(s, X0 - 0.05, qw, up + r), R(s, x1 - rand() * 0.2, qw, up + r), r, { r1: r * 0.85, off: rand() * 5 });                                 // a weight pole
      for (let x = X0 + 1.6 + rand(); x < 0; x += 5.4 + rand() * 1.2) G('roof old').beam('riven', R(s, x, q + 0.05, up + 0.14), R(s, x + 0.1, qw - 0.16, up + 0.16), 0.42, 0.28, { up: V(0, COS, s * SIN), uvOff: [rand() * 3, 0] });   // the knees, "about two feet long and five or six inches square"
    }
  }

  // ---------------- the chimney in the old west end: a crib lined with "large flat rocks", and above it a pen of sticks and mud (DIXIE)
  {
    const g = G('chimney'), x0 = -L, xb = x0 - D.fire.deep - 0.15, xc = xb - 0.5, h = D.fire.half, hz = h + 0.62, y0 = groundAt(x0 - 1, 0) - 0.3, yc = 5.9;
    for (let v = y0 + 0.3, k = 0; v < yc; v += 0.62, k++) {                              // the crib of small logs round the fireplace
      pole(g, 'pole', V(xc + 0.2, v, -hz - 0.35), V(xc + 0.2, v, hz + 0.35), 0.28, { off: k * 1.7 });
      for (const s of [-1, 1]) if (v + 0.31 < yc) pole(g, 'pole', V(x0 + 0.1, v + 0.31, s * hz), V(xc - 0.2, v + 0.31, s * hz), 0.27, { off: k * 2.3 });
    }
    for (const s of [-1, 1]) g.box('clay', [xc + 0.1, y0, s > 0 ? h + 0.22 : -hz], [x0 + 0.02, yc, s > 0 ? hz : -h - 0.22]);       // mud behind the rocks
    g.box('clay', [xc + 0.15, y0, -hz], [xb - 0.2, yc, hz]);
    g.box('clay', [xb - 0.2, y0, -h - 0.22], [x0 + 0.05, -0.12, h + 0.22]);
    // the lining: "bottom, back and sides"
    const rk = (a, b, key = 'rock') => g.box(key, a, b);
    rk([xb - 0.2, -0.12, -h - 0.2], [x0 + t, 0.03, h + 0.2]);                              // the hearth
    for (const s of [-1, 1]) for (const [a, b, c, d] of [[xb, x0 - 0.95, 0.03, 2.7], [x0 - 0.9, x0 + 0.02, 0.03, 2.2], [xb, x0 - 1.2, 2.75, 5.2], [x0 - 1.15, x0 + 0.02, 2.25, 5.2]]) rk([a, c, s > 0 ? h : -h - 0.2], [b, d, s > 0 ? h + 0.2 : -h], 'soot');
    for (const [a, b, c, d] of [[-h, -0.4, 0.03, 2.9], [-0.35, h, 0.03, 2.4], [-h, 0.7, 2.95, 5.3], [0.75, h, 2.45, 5.3]]) rk([xb - 0.2, c, a], [xb, d, b], 'soot');
    rk([xb - 0.21, 0.03, -h], [xb - 0.12, 5.2, h], 'soot');
    // the throat and the pen of sticks: "narrow, riven slats, about an inch thick by two inches wide", two feet square inside
    const S = D.stack, hw = S.in / 2, cx = x0 - 0.78 - hw - 0.17, y1 = 7.9;
    const lev = (y) => { const f = clamp((y - yc) / (y1 - yc), 0, 1); return { a: -0.17 + (xc - 0.05) * (1 - f) + (cx - hw) * f, b: 0.17 + (x0 - 0.2) * (1 - f) + (cx + hw) * f, h: (hz + 0.02) * (1 - f) + (hw + 0.17) * f }; };
    const quadBox = (ya, yb, key, inset, flip) => {
      const A = lev(ya), B = lev(yb), cs = (q, y) => [V(q.a + inset, y, -q.h + inset), V(q.b - inset, y, -q.h + inset), V(q.b - inset, y, q.h - inset), V(q.a + inset, y, q.h - inset)], a = cs(A, ya), b = cs(B, yb);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, w = a[i].distanceTo(a[j]), n = [V(0, 0.3, -1), V(1, 0.3, 0), V(0, 0.3, 1), V(-1, 0.3, 0)][i]; g.quad(key, [a[i], a[j], b[j], b[i]], [[0, ya], [w, ya], [w, yb], [0, yb]], flip ? n.negate() : n); }
    };
    for (const [ya, yb] of [[yc - 0.02, y1], [y1, S.top]]) { quadBox(ya, yb, 'clay', 0.035, false); quadBox(ya, yb, 'clayIn', 0.17, true); }
    for (const [y, up] of [[S.top, 1]]) {                                                     // the rim
      const q = lev(y), out = rect(q.a + 0.035, q.b - 0.035, -q.h + 0.035, q.h - 0.035), inn = rect(q.a + 0.17, q.b - 0.17, -q.h + 0.17, q.h - 0.17);
      g.face('clay', out, [inn], (p) => V(p[0], y, p[1]), V(0, up, 0));
    }
    { const q = lev(yc - 0.02), out = rect(q.a + 0.035, q.b - 0.035, -q.h + 0.035, q.h - 0.035), inn = rect(q.a + 0.17, q.b - 0.17, -q.h + 0.17, q.h - 0.17); g.face('clay', out, [inn], (p) => V(p[0], yc - 0.02, p[1]), V(0, -1, 0)); }
    for (let y = yc + 0.05, k = 0; y < S.top - 0.05; y += 0.155, k++) {
      const q = lev(y), e = 0.06 + rand() * 0.3, j = () => (rand() - 0.5) * 0.07, th = 0.07 + rand() * 0.05;
      if (k % 2) for (const s of [-1, 1]) { const z = s * (q.h - 0.085) + j(); g.box('stick', [q.a - e, y, z - 0.09], [q.b + e * rand(), y + th, z + 0.09], { uvOff: [rand() * 5, rand()] }); }
      else for (const x of [q.a + 0.085, q.b - 0.085]) { const xx = x + j(); g.box('stick', [xx - 0.09, y, -q.h - e], [xx + 0.09, y + th, q.h + e * rand()], { uvOff: [rand() * 5, rand()] }); }
    }
    g.box('clay', [x0 - 0.4, 5.2, -h - 0.4], [x0 + 0.05, yc + 0.2, h + 0.4]);               // mud packed against the log over the fire
  }

  // ================================================================ the addition: slabs on a frame (the frame GUESS)
  {
    const fr = G('new frame'), zi = Z - 0.27;                                               // the frame's outer face
    for (const s of [-1, 1]) {
      const b = (x0, x1, y0, y1, w0, w1, key = 'hewn') => fr.box(key, [x0, y0, Math.min(s * (zi - w0), s * (zi - w1))], [x1, y1, Math.max(s * (zi - w0), s * (zi - w1))], { uvOff: [rand() * 5, 0] });
      b(0.02, L - 0.27, -1.35, -0.2, 0, 0.9);                                                // sill
      b(0.02, L - 0.27, line(zi) - 0.52, line(zi) - 0.02, 0, 0.45);                           // plate
      for (const x of [0.05, 11.7, L - 0.75]) b(x, x + 0.45, -0.2, line(zi) - 0.5, 0, 0.42);  // posts
      const hs = (s < 0 ? [[D.pwin.x, D.pwin.v0, D.pwin.v1], [D.sideWins.north[1], D.win.v0, D.win.v1]] : [[D.pwin.x, D.win.v0, D.win.v1], [D.sideWins.south[1], D.win.v0, D.win.v1]]);
      for (const y of [2.62, 6.72]) {                                                         // girts the slabs are nailed to, stopped at the windows they would cross
        let segs = [[0.5, 11.7], [12.15, L - 0.75]];
        for (const [x, v0, v1] of hs) if (y + 0.28 > v0 + 0.02 && y < v1 - 0.02) segs = segs.flatMap(([p, q]) => (x + 1.5 <= p || x - 1.5 >= q ? [[p, q]] : [[p, x - 1.5], [x + 1.5, q]].filter(([c, d]) => d - c > 0.1)));
        for (const [p, q] of segs) b(p, q, y, y + 0.28, 0, 0.26);
      }
      for (const [x, v0, v1] of hs) for (const q of [x - 1.5 - 0.16, x + 1.5]) if (q > 0.5 || s) b(Math.max(0.3, q), q + 0.16, Math.max(0, v0 - 0.6), Math.min(v1 + 0.6, 9.9), 0, 0.3);   // studs beside the windows
      for (const [x, v0, v1] of hs) { b(x - 1.5, x + 1.5, v0 - 0.1, v0, 0, 0.3); b(x - 1.5, x + 1.5, v1, v1 + 0.1, 0, 0.3); }
    }
    const xi = L - 0.27, e = (z0, z1, y0, y1, w0, w1) => fr.box('hewn', [xi - w1, y0, z0], [xi - w0, y1, z1], { uvOff: [rand() * 5, 0] });
    e(-zi, zi, -1.35, -0.2, 0, 0.9); e(-zi, zi, line(zi) - 0.52, line(zi) - 0.02, 0, 0.45);
    for (const [z0, z1] of [[-zi + 0.4, -D.door.half - 0.2], [D.door.half + 0.2, zi - 0.4]]) for (const y of [2.62, 6.72]) e(z0, z1, y, y + 0.28, 0, 0.26);
    for (const z of [-D.door.half - 0.2, D.door.half]) e(z, z + 0.2, -0.2, line(zi) - 0.5, 0, 0.35);
    e(-D.door.half, D.door.half, D.door.topE, D.door.topE + 0.2, 0, 0.35);
    e(-D.door.half, D.door.half, -0.3, -0.02, -0.25, 0.35);
    for (const x of [8, 16]) fr.box('hewn', [x - 0.22, line(zi) - 0.5, -zi], [x + 0.22, line(zi) - 0.05, zi]);   // ties across
    const gs = G('gable slabs');
    gs.box('hewn', [xi - 0.35, line(zi) - 0.05, -0.2], [xi, line(0) - 0.45, 0.2]);

    // the slabs: "the outside cuts", flat where the saw went and round where the bark was, upright, with narrow strips over the joints
    const piece = (g, Pw, u0, u1, v0, top, w, bow, keys) => {
      const uo = rand() * 6, n = fine ? 6 : 4, uc = (u0 + u1) / 2, h = (u1 - u0) / 2, pr = [];
      for (let i = 0; i <= n; i++) { const b = -1 + 2 * i / n; pr.push([uc + b * h, w - 0.035 - bow * (1 - b * b)]); }
      const O = Pw(0, 0, 0), nr = (i) => { const b = -1 + 2 * i / n; return Pw(-2 * bow * b / h * -1, 0, -1).sub(O).normalize(); }, voff = rand() * 3;
      for (let i = 0; i < n; i++) {
        const [a, c] = [pr[i], pr[i + 1]];
        g.quad(keys[0], [Pw(a[0], v0, a[1]), Pw(c[0], v0, c[1]), Pw(c[0], top(c[0]), c[1]), Pw(a[0], top(a[0]), a[1])], [[a[0] + uo, v0 + voff], [c[0] + uo, v0 + voff], [c[0] + uo, top(c[0]) + voff], [a[0] + uo, top(a[0]) + voff]], [nr(i), nr(i + 1), nr(i + 1), nr(i)]);
      }
      const ring = (v) => [...pr.map(([u, q]) => [u, q]), [u1, w], [u0, w]].map(([u, q]) => Pw(u, typeof v === 'function' ? v(u) : v, q));
      g.quad(keys[1], [Pw(u0, v0, w), Pw(u1, v0, w), Pw(u1, top(u1), w), Pw(u0, top(u0), w)], [[uo, v0 + voff], [uo + u1 - u0, v0 + voff], [uo + u1 - u0, top(u1) + voff], [uo, top(u0) + voff]], Pw(0, 0, 1).sub(O));
      for (const [u, q, s] of [[u0, pr[0][1], -1], [u1, pr[n][1], 1]]) g.quad(keys[1], [Pw(u, v0, q), Pw(u, v0, w), Pw(u, top(u), w), Pw(u, top(u), q)], [[0, v0], [0.04, v0], [0.04, top(u)], [0, top(u)]], Pw(s, 0, 0).sub(O));
      for (const [v, s] of [[v0, -1], [top, 1]]) { const c = ring(v), m = Pw(uc, typeof v === 'function' ? v(uc) : v, w - 0.02); for (let i = 0; i < c.length; i++) g.tri(keys[2], [m, c[i], c[(i + 1) % c.length]], [[0.5, 0.5], [0.4, 0.5], [0.5, 0.4]], V(0, s, 0)); }
    };
    const wallOf = (part, Pw, len, top, hs, gable) => {
      const cuts = [0.02];
      const marks = [...hs.flatMap((h) => [h[0], h[1]]), len].sort((a, b) => a - b);
      while (cuts[cuts.length - 1] < len - 0.01) {
        const at = cuts[cuts.length - 1], next = marks.find((m) => m > at + 0.02), w = 0.85 + rand() * 0.5;
        cuts.push(next - at < w * 1.45 ? next : at + w);
        if (next - at >= w * 1.45 && next - cuts[cuts.length - 1] < 0.5) cuts[cuts.length - 1] = (at + next) / 2;
      }
      const spans = (u0, u1) => { let s = [[-1.28, null]]; for (const h of hs) if (u0 < h[1] - 0.01 && u1 > h[0] + 0.01) s = s.flatMap(([a, b]) => [[a, h[2]], [h[3], b]]).filter(([a, b]) => b === null || b - a > 0.05); return s; };
      for (let i = 0; i < cuts.length - 1; i++) {
        const u0 = cuts[i] + (i ? 0.012 : 0), u1 = cuts[i + 1] - 0.012, bow = 0.09 + rand() * 0.1, kO = 'slab' + (1 + Math.floor(rand() * 3));
        for (const [a, b] of spans(u0, u1)) piece(G(part), Pw, u0, u1, a, b === null ? (gable ? (u) => line(Z) - 0.25 : top) : () => b, 0.25, bow, [kO, 'slabIn', 'end']);
        if (gable) piece(G('gable slabs'), Pw, u0, u1, line(Z) - 0.25, top, 0.25, bow, [kO, 'slabIn', 'end']);
        if (i) {                                                                             // the strip over the joint
          const c = cuts[i], s0 = c - 0.15 - rand() * 0.04, s1 = c + 0.15 + rand() * 0.04;
          const edge = hs.find((h) => Math.abs(c - h[0]) < 0.02 || Math.abs(c - h[1]) < 0.02), off = edge ? (Math.abs(c - edge[0]) < 0.02 ? -0.17 : 0.17) : 0;
          for (const [a, b] of spans(s0 + off, s1 + off)) piece(G(part), Pw, s0 + off, s1 + off, a, b === null ? (gable ? () => line(Z) - 0.25 : top) : () => b, 0.17, 0.05, ['strip', 'strip', 'end']);
          if (gable) piece(G('gable slabs'), Pw, s0 + off, s1 + off, line(Z) - 0.25, top, 0.17, 0.05, ['strip', 'strip', 'end']);
        }
      }
    };
    const sH = (x, v0, v1) => [x - 1.5, x + 1.5, v0, v1];
    wallOf('slabs', frameP(V(0, 0, Z), V(1, 0, 0), Y, V(0, 0, -1)), L, () => line(Z) - 0.03, [sH(D.pwin.x, D.win.v0, D.win.v1), sH(D.sideWins.south[1], D.win.v0, D.win.v1)], false);
    wallOf('slabs', frameP(V(0, 0, -Z), V(1, 0, 0), Y, V(0, 0, 1)), L, () => line(Z) - 0.03, [sH(D.pwin.x, D.pwin.v0, D.pwin.v1), sH(D.sideWins.north[1], D.win.v0, D.win.v1)], false);
    wallOf('slabs', frameP(V(L, 0, -Z), V(0, 0, 1), Y, V(-1, 0, 0)), 2 * Z, (u) => line(u - Z) - 0.05, [[Z - D.door.half, Z + D.door.half, -0.05, D.door.topE]], true);

    // its roof: pole rafters and laths, shorter clapboards nailed on: no weight poles (DIXIE, p. 135: "When nails came into use")
    const r = G('roof new');
    for (const s of [-1, 1]) {
      for (let x = 0.75; x < L; x += 2.06) pole(r, 'pole', R(s, x, 0.35, -0.3), R(s, x, SL - 0.02, -0.3), 0.19, { r1: 0.15, off: rand() * 5 });
      for (let q = 0.4; q < SL; q += 1.18) r.box('sawn', [0.04, 0, 0], [0.041, 0.001, 0.001]), r.beam('sawn', R(s, 0.04, q, -0.055), R(s, L + 0.6, q, -0.055), 0.3, 0.1, { up: V(0, COS, s * SIN), uvOff: [rand() * 4, 0] });
    }
    boards(r, 'rivenNew', 0.04, L + 0.7, { len: 2.9, show: 1.36, th: 0.04 });
  }
  // the comb: the north slope's last boards stand a little past the ridge
  G('roof old').box('riven', [X0, line(0) + 0.02, -0.12], [0.03, line(0) + 0.3, 0.06]); G('roof new').box('rivenNew', [0.04, line(0) + 0.02, -0.12], [L + 0.7, line(0) + 0.27, 0.06]);

  // ================================================================ what it stands on, the floor, the steps
  {
    const g = G('blocks');
    const block = (x, z, top, key = 'stone') => { const y = groundAt(x, z), w = 0.75 + rand() * 0.25; g.box(key, [x - w, y - 0.4, z - w * 0.8], [x + w, (y + top) / 2, z + w * 0.8], { uvOff: [rand() * 3, rand() * 3] }); g.box(key, [x - w * 0.88, (y + top) / 2, z - w * 0.74], [x + w * 0.8, top, z + w * 0.7], { uvOff: [rand() * 3, rand() * 3] }); };
    for (const z of [-Z + 0.5, Z - 0.5]) for (const x of [-L + 0.6, -L + 8.2, -L + 15.8, -0.9]) block(x, z, -D.sill.h + 0.02);
    const h = G('blocks new'), b2 = (x, z) => { const y = groundAt(x, z), r = 0.55 + rand() * 0.12; pole(h, 'seatBark', V(x, y - 0.4, z), V(x, -1.33, z), r, { n: 10 }); };
    for (const z of [-Z + 0.75, Z - 0.75]) for (const x of [7.5, 15.5, L - 0.9]) b2(x, z);
    b2(L - 0.75, 0);
    // under the floor: sleepers, "round logs about twelve inches in diameter", flattened on top (DIXIE)
    for (let x = -L + 3; x < -1; x += 3.6) pole(g, 'pole', V(x, -0.8, -Z + 0.6), V(x, -0.8, Z - 0.6), 0.46, { n: N });
    for (let x = 2.6; x < L - 1; x += 3.4) pole(h, 'pole', V(x, -0.62, -Z + 0.7), V(x, -0.62, Z - 0.7), 0.42, { n: N });
  }
  {
    // puncheons: "usually about six feet long, from three to four inches thick, and from ten to twenty inches wide", their edges hewed to a line, the cracks under an inch (DIXIE)
    const g = G('floor'), xs = [-L + t, -L + 6.6, -L + 12.4, -L + 18.2, -0.02];
    for (let i = 0; i < 4; i++) for (let z = -IZ + 0.02, w; z < IZ - 0.05; z += w) {
      w = Math.min(IZ - z, 0.85 + rand() * 0.8); if (IZ - z - w < 0.5) w = IZ - z;
      const d = rand() * 0.03;
      g.box('puncheon', [xs[i] + 0.02, -0.34 - d, z + 0.02], [xs[i + 1] - 0.02, -d, z + w - 0.03], { uvOff: [rand() * 6, rand()] });
    }
    g.box('under', [-L + t, -0.42, -IZ], [-0.02, -0.3, IZ]);
    // the new half: boards from the mill (GUESS)
    const f = G('floor new');
    for (let z = -Z + 0.6, w; z < Z - 0.6; z += w) { w = Math.min(Z - 0.6 - z, 0.7 + rand() * 0.4); if (Z - 0.6 - z - w < 0.35) w = Z - 0.6 - z; const d = rand() * 0.015, m = 8 + rand() * 8; for (const [a, b] of [[0, m], [m, L - 0.3]]) f.box('boardFloor', [a + 0.01, -0.13 - d, z + 0.008], [b - 0.01, -d, z + w - 0.015], { uvOff: [rand() * 6, rand()] }); }
    f.box('under', [0, -0.24, -Z + 0.6], [L - 0.3, -0.1, Z - 0.6]);
    const s = G('steps'), s2 = G('steps new');
    for (const [gg, x, dir, z0] of [[s, -L, -1, D.door.west], [s2, L, 1, D.door.east]]) for (const [d0, d1, f2] of [[0.1, 1.5, 0.36], [1.5, 2.9, 0.7]]) {
      const y = groundAt(x + dir * d1, z0), xa = x + dir * d0, xb = x + dir * d1;
      gg.box('stone', [Math.min(xa, xb), y - 0.4, z0 - 1.75 + d0 * 0.1], [Math.max(xa, xb), y * f2, z0 + 1.7 - d0 * 0.15], { uvOff: [rand() * 3, rand() * 3] });
    }
  }

  // ================================================================ the pulpit: "a sort of box" on posts (S&T)
  {
    const g = G('pulpit'), p = D.pulpit, h = p.L / 2, z1 = -IZ + 0.06, z0 = z1 + p.W, y0 = p.floor, y1 = y0 + p.deep;
    for (const x of [-h + 0.4, 0.4, h - 0.4]) for (const z of [z1 + 0.35, z0 - 0.35]) pole(g, 'pole', V(x, -0.05, z), V(x, y0 - 0.12, z), 0.24, { n: N });
    for (const z of [z1 + 0.35, z0 - 0.35]) g.box('hewn', [-h, y0 - 0.4, z - 0.16], [h, y0 - 0.12, z + 0.16]);
    for (let k = 0; k < 6; k++) g.box('pulpit', [-h, y0 - 0.12, z1 + k + 0.01], [h, y0, z1 + k + 0.985], { uvOff: [0, k * 0.7] });          // its floor: the box's closed long side
    const plank = (a, b, c, d, axis) => { for (let k = 0; k < 4; k++) { const ya = y0 + k + (k ? 0.012 : -0.12), yb = y0 + k + 0.988; axis === 'x' ? g.box('pulpit', [a, ya, c], [b, yb, d], { uvOff: [k * 1.3, k * 0.6] }) : g.box('pulpit', [c, ya, a], [d, yb, b], { uvOff: [k * 1.7, k * 0.4] }); } };
    plank(-h, h, z0 - 0.1, z0, 'x'); plank(-h, h, z1, z1 + 0.1, 'x'); plank(z1 + 0.1, z0 - 0.1, h - 0.1, h, 'z');
    for (const [x, z] of [[-h + 0.12, z0 - 0.2], [0, z0 - 0.2], [h - 0.2, z0 - 0.2], [-h + 0.12, z1 + 0.2], [0, z1 + 0.2], [h - 0.2, z1 + 0.2]]) g.box('hewn', [x - 0.11, y0, z - 0.1], [x + 0.11, y1 - 0.02, z + 0.1]);
    // the book board, "the full length of the side of the box which fronted towards the audience"
    g.beam('pulpit', V(-h - 0.08, y1 + 0.09, z0 - 0.42), V(h + 0.08, y1 + 0.09, z0 - 0.42), 1.15, 0.1, { up: V(0, 1, -0.16).normalize() });
    for (const x of [-3.4, 0, 3.4]) g.beam('hewn', V(x, y1 - 0.75, z0 - 0.15), V(x, y1, z0 - 0.75), 0.14, 0.14);
    halfLog(g, V(h - 1.9, y0 + D.seat, z1 + 0.75), V(-1, 0, 0), 6.2, 0.48); for (const x of [h - 2.6, h - 7.4]) for (const s of [-1, 1]) pole(g, 'pole', V(x, y0, z1 + 0.75 + s * 0.4), V(x, y0 + D.seat - 0.2, z1 + 0.75 + s * 0.18), 0.09, { n: 6 });
    // two split logs to climb in by, at the open end (GUESS: which end, and the steps)
    for (const [k, y] of [[0, 1.32], [1, 0.68]]) { halfLog(g, V(-h - 0.45 - k * 0.95, y, -8.2 - 1.2), V(0, 0, 1), 2.6, 0.5); g.box('hewn', [-h - 0.75 - k * 0.95, -0.02, -9.2], [-h - 0.15 - k * 0.95, y - 0.3, -8.9]); g.box('hewn', [-h - 0.75 - k * 0.95, -0.02, -7.3], [-h - 0.15 - k * 0.95, y - 0.3, -7.0]); }
    // on the book board: a Bible (GUESS), and the "home-made cedar bucket" and gourd of the preachers of that country (DIXIE, p. 210)
    const q = G('pulpit things'), yb = y1 + 0.15;
    q.box('leather', [0.15, yb - 0.02, z0 - 0.82], [1.25, yb + 0.05, z0 - 0.05]); for (const s of [0, 1]) q.box('paper', [0.2 + s * 0.51, yb + 0.05, z0 - 0.78], [0.69 + s * 0.51, yb + 0.15, z0 - 0.09]);
    const bk = new THREE.CylinderGeometry(0.46, 0.4, 0.78, 16, 1, true), at = new THREE.Matrix4().makeTranslation(-2.5, yb + 0.4, z0 - 0.45);
    q.addBuffer('cedar', bk, at); q.addBuffer('cedar', new THREE.CylinderGeometry(0.42, 0.42, 0.05, 16), new THREE.Matrix4().makeTranslation(-2.5, yb + 0.05, z0 - 0.45));
    q.addBuffer('cedar', new THREE.CylinderGeometry(0.41, 0.37, 0.76, 16, 1, true).scale(-1, 1, 1), at); for (const y of [0.16, 0.62]) q.addBuffer('strip', new THREE.TorusGeometry(0.42 + y * 0.06, 0.025, 5, 18).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(-2.5, yb + y, z0 - 0.45));
    q.addBuffer('under', new THREE.CylinderGeometry(0.39, 0.39, 0.02, 16), new THREE.Matrix4().makeTranslation(-2.5, yb + 0.55, z0 - 0.45));
    q.addBuffer('gourd', new THREE.SphereGeometry(0.24, 14, 10), new THREE.Matrix4().makeTranslation(-3.35, yb + 0.22, z0 - 0.5)); q.beam('gourd', V(-3.5, yb + 0.28, z0 - 0.5), V(-4.15, yb + 0.12, z0 - 0.35), 0.08, 0.08);
    pole(q, 'pole', V(-2.2, 7.35, z1 - 0.15), V(-2.2, 7.5, z1 + 0.55), 0.05, { n: 6 });        // the coat peg "in an auger hole in the wall behind the pulpit" (DIXIE, p. 210)
    for (const x of [-1.5, 3.1]) { q.addBuffer('tallow', new THREE.CylinderGeometry(0.05, 0.055, 0.5, 8), new THREE.Matrix4().makeTranslation(x, yb + 0.33, z0 - 0.3)); q.box('leather', [x - 0.16, yb, z0 - 0.46], [x + 0.16, yb + 0.08, z0 - 0.14]); }
    const fl = G('candle flames');
    for (const x of [-1.5, 3.1]) flameCards(fl, 'flame', V(x, yb + 0.42, z0 - 0.3), { n: 2, w: 0.16, h: 0.34, spread: 0, rand });
  }

  // ================================================================ the seats: "logs split in halves and supported upon pegs" (S&T); their places GUESS
  const benches = (name, list) => {
    const g = G(name), pg = G(name + ' pegs'), pr = G(name + ' (print)');
    for (const [x, z, dir, len] of list) {
      const U = dir === 'x' ? V(1, 0, 0) : V(0, 0, 1), W = V(-U.z, 0, U.x), r = 0.5 + rand() * 0.08, skew = (rand() - 0.5) * 0.1, C = V(x, D.seat, z).addScaledVector(W, skew), UU = U.clone().addScaledVector(W, -2 * skew / len).normalize();
      halfLog(g, C, UU, len, r, { off: rand() * 5 });
      for (const u of len > 8.6 ? [0.9, len / 2, len - 0.9] : [0.9, len - 0.9]) for (const s of [-1, 1]) {
        const p = C.clone().addScaledVector(UU, u);
        pole(pg, 'pole', p.clone().addScaledVector(W, s * (0.5 + rand() * 0.05)).setY(-0.02), p.clone().addScaledVector(W, s * 0.2).setY(D.seat - 0.25), 0.085, { n: 6 });
      }
      pr.obox('seat', C.clone().addScaledVector(UU, len / 2).setY((D.seat - 0.3) / 2), UU, Y, W, [len / 2 - 0.5, (D.seat - 0.1) / 2, 0.16]);    // in the print a solid foot: the pegs are too thin
    }
  };
  const main = [];
  for (const z of [-1.4, 1.3, 4.0, 6.7, 9.4]) for (const x of [-11.6, 2.0]) main.push([x + rand() * 0.2, z, 'x', 9.5 - rand() * 0.4]);
  for (const x of [14.0, 16.7, 19.4]) main.push([x, -10.2, 'z', 7.6], [x, 2.6, 'z', 7.6]);
  for (const x of [-14.0, -16.7, -19.4]) main.push([x, -10.2, 'z', 7.0], [x, -2.6, 'z', 7.0]);
  benches('seats', main);
  const first = [];
  for (const z of [-5.6, -2.9, -0.2, 2.5, 5.2, 7.9]) first.push([-10.9, z, 'x', 9.2], [-20.6 + (Math.abs(z) < 4 ? 1.4 : 0), z, 'x', Math.abs(z) < 4 ? 6.4 : z > 4 ? 6.9 : 7.8]);
  benches('first seats', first);

  // ================================================================ the fire
  {
    const g = G('fire'), cx = -L - 1.1;
    pole(g, 'fireLog', V(cx - 0.55, 0.5, -2.1), V(cx - 0.5, 0.52, 2.15), 0.44, { n: 10, cap: 'ash' });           // "a log of unusual size was always put in the back" (DIXIE)
    for (const [a, b, r] of [[[0.2, 0.3, -1.9], [0.35, 0.3, 1.8], 0.26], [[0.0, 0.72, -1.5], [0.2, 0.68, 1.6], 0.2], [[0.75, 0.2, -1.2], [0.6, 0.2, 1.5], 0.18], [[0.7, 0.3, 0.9], [-0.2, 1.05, 0.1], 0.13]]) pole(g, 'fireLog', V(cx + a[0], a[1], a[2]), V(cx + b[0], b[1], b[2]), r, { cap: 'ash' });
    g.addBuffer('ember', new THREE.CircleGeometry(1.6, 20).rotateX(-Math.PI / 2).scale(0.55, 1, 1.2), new THREE.Matrix4().makeTranslation(cx + 0.1, 0.07, 0));
    const c = G('cold hearth');
    c.addBuffer('ash', new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.8, 0.16, 1.7), new THREE.Matrix4().makeTranslation(cx, 0.02, 0));
    pole(c, 'fireLog', V(cx - 0.55, 0.45, -1.9), V(cx - 0.5, 0.45, 1.2), 0.38, { n: 10, cap: 'ash' });
    flameCards(G('flames'), 'flame', V(cx + 0.05, 0.1, 0), { n: 6, w: 3.2, h: 3.3, spread: 1.4, rand });
    smokePlume(G('smoke'), 'smoke', V(-L - 1.95, D.stack.top - 0.3, 0), { h: 16, w: 8, rand });
  }

  // ================================================================ the yard: trodden earth at the doors, the upping-stone (PHOTO; where it stood GUESS)
  {
    const path = (g, pts, w0) => {                                                           // a strip along the points, its edges wandering
      const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z))), n = 46, q = [];
      for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n), d = c.getTangent(i / n), w = w0 * (0.85 + 0.2 * Math.sin(i * 0.9) + 0.12 * Math.sin(i * 2.3)); q.push([p, V(-d.z, 0, d.x).normalize(), w, i]); }
      const at = (e, k) => { const p = e[0].clone().addScaledVector(e[1], k * e[2]); return p.setY(groundAt(p.x, p.z) + 0.05); };
      for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const [a, b, u0, u1] = [q[i], q[i + 1], k / 4, (k + 1) / 4], v = (j) => j * 0.22; g.quad('earth', [at(a, u0 * 2 - 1), at(b, u0 * 2 - 1), at(b, u1 * 2 - 1), at(a, u1 * 2 - 1)], [[u0, v(i)], [u0, v(i + 1)], [u1, v(i + 1)], [u1, v(i)]], Y); }
    };
    path(G('ground: paths new'), [[24.5, 0], [28.5, 0.4], [34.5, 5], [42, 17]], 2.4);                    // to the new door
    path(G('ground: paths'), [[-24.5, 6.8], [-29, 8], [-31, 15], [-22, 21], [-4, 23], [16, 20], [31, 14.6], [42, 17], [52, 36], [57, 62]], 2.6);
    // one squared stone with a step cut in it, wider at the foot, its faces rough: the lower step 1 ft 8 in. high, the upper 2 ft 9 in.
    const u = G('upping-stone'), x = 32.2, z = 9.4, y = groundAt(x, z), H = 2.78;
    const at = (a, h, c) => {                                                                // a, c: across and along the plan; h: up
      const k = 1.06 - 0.085 * h, n = (p, q, r) => Math.sin(a * p + h * q + c * r), d = 0.04 * n(5.1, 3.7, 2.9) + 0.03 * n(-3.3, 7.9, 6.1) + 0.018 * n(13, 11, -17);
      return V(x + a * k + d, y + h + d * 0.6, z + c * k + d);
    };
    const patch = (f, na, nb, nrm) => { for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const q = [f(i / na, j / nb), f((i + 1) / na, j / nb), f((i + 1) / na, (j + 1) / nb), f(i / na, (j + 1) / nb)]; u.quad('upping', q, q.map((p) => [p.x + p.z, p.y + p.z * 0.3]), nrm); } };
    const A = 0.82, C0 = -1.12, C1 = 1.12, S = 0.16, h1 = 1.68, lo = -0.5, mix = (p, q, k) => p + (q - p) * k;
    patch((i, j) => at(mix(-A, A, i), mix(lo, h1, j), C1), 6, 6, V(0, 0, 1)); patch((i, j) => at(mix(-A, A, i), mix(h1, H, j), S), 6, 4, V(0, 0, 1));
    patch((i, j) => at(mix(-A, A, i), mix(lo, H, j), C0), 6, 9, V(0, 0, -1)); patch((i, j) => at(mix(-A, A, i), h1, mix(S, C1, j)), 6, 4, Y); patch((i, j) => at(mix(-A, A, i), H, mix(C0, S, j)), 6, 5, Y);
    for (const s of [-1, 1]) { patch((i, j) => at(s * A, mix(lo, h1, j), mix(S, C1, i)), 4, 6, V(s, 0, 0)); patch((i, j) => at(s * A, mix(lo, h1, j), mix(C0, S, i)), 5, 6, V(s, 0, 0)); patch((i, j) => at(s * A, mix(h1, H, j), mix(C0, S, i)), 5, 4, V(s, 0, 0)); }
  }

  const parts = meshes(geos, M, root);
  const np = (n) => { if (parts[n]) { parts[n].userData.noPrint = true; } };
  for (const n of ['pulpit things', 'candle flames', 'seats pegs', 'first seats pegs', 'fire', 'cold hearth', 'flames', 'smoke', 'ground: paths', 'ground: paths new', 'upping-stone']) np(n);
  for (const n of ['flames', 'smoke', 'candle flames', 'ground: paths', 'ground: paths new']) parts[n].castShadow = false;
  for (const n of ['flames', 'smoke', 'candle flames']) { parts[n].receiveShadow = false; parts[n].renderOrder = n === 'smoke' ? 4 : 3; }
  const land = landMesh(M, groundAt);
  root.add(land);

  // ---------------- doors: open holes (S&T). A click on the hole meets a sheet that draws nothing (hole)
  const doors = [];
  const doorway = (id, x, dir, z, top, enabled) => {
    const g = new Geo(); g.box('hole', [x - 0.02, 0, z - D.door.half + 0.1], [x + 0.02, top, z + D.door.half - 0.1]);
    const m = g.mesh(M, `doorway ${id}`); m.userData.noPrint = true; m.castShadow = false;
    const pivot = new THREE.Group(); root.add(pivot); root.add(m);
    doors.push({ id, pivot, sign: 1, open: 0.01, enabled, closeAfter: true,
      route: { out: [x + dir * 9, groundAt(x + dir * 9, z), z], mid: [x, 0, z], in: [x - dir * 4.2, 0, z] },
      hit: (p) => enabled() && Math.abs(p.x - x) < 1 && Math.abs(p.z - z) < D.door.half && p.y > -0.2 && p.y < top });
    return m;
  };
  const doorW = doorway('west doorway', -L + 0.4, -1, D.door.west, D.door.top, () => true);
  const doorE = doorway('east doorway', L - 0.1, 1, D.door.east, D.door.topE, () => st.period === 'doubled');

  // ---------------- the light: the room's own lamps by day (what comes in by the holes and cracks), the fire and two candles at evening
  const lamp = (x, y, z, c, i, d = 0) => { const l = new THREE.PointLight(c, i, d, 2); l.position.set(x, y, z); root.add(l); return l; };
  const day = [[-17, 7.6, 2, 24], [-7, 7.8, -2, 24], [7, 7.8, 2, 24], [17, 7.6, -2, 24]].map(([x, y, z, i]) => lamp(x, y, z, 0xf6efe2, i));
  const fireLight = lamp(-L + 1.2, 2.3, 0, 0xff9448, 0, 60), candle = [lamp(-1.5, 7.1, -5.2, 0xffc070, 0, 26), lamp(3.1, 7.1, -5.2, 0xffc070, 0, 26)];
  let cutOn = false, inside = false;
  const apply = () => {
    const two = st.period === 'doubled', eve = st.light === 'evening', lit = st.fire === 'lit';
    const only = { 'joint ends': !two, 'joint wall': !two, 'roof old verge': !two, 'first seats': !two, 'first seats pegs': !two, 'joint posts': two, 'new frame': two, slabs: two, 'gable slabs': two, 'roof new': two,
      'blocks new': two, 'floor new': two, 'steps new': two, 'ground: paths new': two, pulpit: two, 'pulpit things': two, seats: two, 'seats pegs': two, 'candle flames': two && eve, fire: lit, flames: lit, smoke: lit, 'cold hearth': !lit };
    for (const [n, m] of Object.entries(parts)) m.visible = (only[n] ?? true) && !(cutOn && CONFIG.cut.includes(n));
    doorE.visible = two; doorW.visible = true;
    for (const l of day) l.visible = inside && !eve && (two || l.position.x < 0);
    fireLight.intensity = lit ? (eve ? 330 : 90) : 0; fireLight.visible = lit;
    for (const l of candle) { l.visible = two && eve; l.intensity = eve ? 26 : 0; }
  };
  const setFinish = (n, v) => {
    st[n] = v; let also;
    if (n === 'light') { st.fire = v === 'evening' ? 'lit' : 'out'; also = { fire: st.fire }; }
    apply(); return also;
  };
  const onCut = (on) => { cutOn = on; apply(); };
  const onMode = (m) => { inside = m === 'in'; apply(); };
  const NIGHT = { top: 0x141d33, horizon: 0x56536a, fog: 0x3b3d4e, cloudLight: 0.3, sun: [-70, 60, 60], sunColor: 0x9db2e0, sunIntensity: 0.55, hemi: 0.22, env: 0.26, exposure: 1.45, envIn: 0.1, exposureIn: 1.35 };
  const atmosphere = () => (st.light === 'evening' ? NIGHT : null);

  const p = D.pulpit, pz1 = -IZ + 0.06, pz0 = pz1 + p.W;
  const canStand = (x, z, y, doorOpen) => {
    const two = st.period === 'doubled';
    if (two && x > -p.L / 2 && x < p.L / 2 - 0.5 && z > pz1 + 0.6 && z < pz0 - 0.75) return y > 1 ? p.floor : null;
    if (two && Math.abs(x) < p.L / 2 + 0.4 && z < pz0 + 0.4) return null;
    if (Math.abs(z) < IZ - 0.5 && x > -L + t + 0.6 && x < (two ? L - 1 : -1.5)) return 0;
    if (doorOpen && Math.abs(z - D.door.west) < 1.3 && x > -L - 1 && x < -L + 2) return 0;
    if (doorOpen && two && Math.abs(z) < 1.3 && x > L - 2 && x < L + 1) return 0;
    return null;
  };
  // the same buttons in the first log house, which ends at x = 0 and has no pulpit shown
  const FIRST = { inside: { mode: 'in', pos: [-3.2, 0, 9.6], yaw: 58, pitch: -4 }, outside: { mode: 'out', pos: [-45, 8, 37], target: [-13.5, 4.6, 0] }, hearth: { mode: 'in', pos: [-11, 0, 1.4], yaw: 80, pitch: -8 },
    joint: { mode: 'out', pos: [24, 7, 24], target: [-3, 5, 0] }, back: { mode: 'out', pos: [14, 9, -42], target: [-12, 5, 0] }, plan: { mode: 'out', pos: [-12, 60, 0.5], target: [-12, 0, 0], cut: true } };
  FIRST.pulpit = FIRST.preacher = FIRST.inside;
  const viewFor = (name) => (st.period === 'first' ? FIRST[name] || null : null);
  apply();
  return { root, parts, materials: M, setFinish, onCut, onMode, doors, canStand, viewFor, atmosphere, floors: [parts.floor, parts['floor new'], parts.pulpit].filter(Boolean), state: st, noGroundPlane: true, groundAt };
}
