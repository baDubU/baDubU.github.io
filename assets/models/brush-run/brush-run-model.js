// Brush Run Church (the Church of Christ at Brush Run, Washington County, Pennsylvania; built 1811): the 3D model, a
// labelled reconstruction, built in code.
//
// Units are FEET. Axes: x = east, y = up, z = south. The origin is the centre of the floor; the floor is y = 0. No
// measured drawing exists and the pictures of the building disagree, so the model can be switched between them:
//  - "Bethany photographs": the building as photographed after it was moved to the Campbell farm at Bethany in 1916, up
//    to its dismantling in 1949 (the site's brushrun08.jpg and brushrun07.jpg): PHOTO.
//  - "Early drawings": the likeness in John T. Brown's Churches of Christ (p. 53) and the drawing from the McKeever study
//    (brushrun18.jpg, brushrun04.jpg; the site's painting brushrun02.jpg copies the first): DRAWN.
// Its size: "eighteen by thirty-six feet" (the site's history). (An 18 x 32 ft figure, reported only by an AI survey and
// found in no source, was a switch until the audit of 2026-11-18 removed it.) Robert Richardson's Memoirs of Alexander Campbell say the house "was to be framed", of lumber sawn at David
// Bryant's mill next door: MEMOIRS. GUESS: no source. See planning/3d-models/brush-run/MODEL-SPEC.md.
import * as THREE from 'three';
import { V, Y, Geo, wall, slab, rect, frameP, PLAN, sashWindow, openingFrame, bench, std, meshes, seeded } from '../kit.js';

export const D = {
  W: 18, L: 36, t: 0.5,                        // 18 x 36 ft (the site's history); a framed wall (MEMOIRS)
  wallTop: 11.0, pitch: 0.8, eave: 0.9, verge: 0.7, th: 0.3,   // wall about 11 ft, roof about 39 degrees (PHOTO, brushrun07, 08)
  ground: -1.2, footing: -1.8,
  door: { z: 1.0, half: 1.4, top: 6.8 },       // in the west gable end, a little south of the middle (PHOTO); (DRAWN: z 2.6)
  win: { half: 1.35, v0: 2.8, v1: 7.8 },       // six-over-six sash (PHOTO)
};
const W2 = D.W / 2;

export const CONFIG = {
  title: 'Brush Run Church',
  file: 'brush-run-church',
  stl: { scale: 75, header: 'Brush Run Church (1811), reconstruction, 1:75, millimetres' },
  eye: 5.25,
  ground: D.ground,
  center: [0, 0, 0],
  fov: { out: 40, in: 66 },
  exposure: { out: 1.0, in: 1.35 },
  fog: [220, 800],
  sun: { pos: [-40, 75, 60], target: [0, 5, 0], box: 40, far: 220, mapSize: 2048, intensity: 2.7 },
  orbit: { min: 18, max: 120, polar: 1.52, box: [[-24, 0, -16], [24, 18, 16]], safe: 44, safeY: 10 },
  inLights: [[-8, 9, 0, 0xfff1dc, 40], [8, 9, 0, 0xfff1dc, 40]],
  horizon: { hills: 1.7 },                     // the hills along Buffalo Creek (far woods: kit.js horizonWoods)
  trees: { n: 20, rMin: 55, rMax: 120, seed: 11, keep: (x, z) => !(x < 0 && z > 10 && z < 70 && x > -70) },
  layers: { inner: 1 },      // where two surfaces share a plane, which is in front (viewer.js)
  cut: [],
  views: {
    outside: { mode: 'out', pos: [-42, 12, 34], target: [0, 6, 0] },
    inside: { mode: 'in', pos: [-14.2, 0, 1.0], yaw: -90, pitch: 2 },
    pulpit: { mode: 'in', pos: [13, 1.0, 0], yaw: 90, pitch: -4 },
    side: { mode: 'out', pos: [-8, 9, 44], target: [0, 6, 0] },
    end: { mode: 'out', pos: [-44, 8, 8], target: [-14, 6, 1] },
    plan: { mode: 'out', pos: [0, 70, 0.5], target: [0, 0, 0], cut: true },
  },
  reveal: { look: 'out', chimney: 'roof', fence: 'out' },
  hint: {},
};

function makeMaterials(T) {
  return {
    clap: std({ map: T.clapWhite, color: 0xf6f3ec, roughness: 0.85 }),
    boardsOld: std({ map: T.clapBare, color: 0xb7aa98, roughness: 0.95 }),
    trim: std({ color: 0xf0ede4, roughness: 0.6 }),
    trimOld: std({ map: T.boardsGrey, color: 0xc4b8a6, roughness: 0.9 }),
    inner: std({ map: T.boards, color: 0xe2d2b8, roughness: 0.85 }),
    floor: std({ map: T.floorPine, color: 0xc9ab86, roughness: 0.7 }),
    shingle: std({ map: T.shingles, color: 0xa9a49c, roughness: 0.95 }),
    under: std({ map: T.boards, color: 0xbfae94, roughness: 0.95 }),
    timber: std({ map: T.timber, color: 0xbba88e, roughness: 0.85 }),
    found: std({ map: T.rubble, color: 0xc8bfae, roughness: 0.95 }),
    door: std({ map: T.boards, color: 0xd8c8b0, roughness: 0.8 }),
    shutter: std({ map: T.boardsGrey, color: 0x8f8476, roughness: 0.9 }),
    bench: std({ map: T.timberDark, color: 0xc2b29c, roughness: 0.8 }),
    brick: std({ map: T.brickRed, color: 0xb89080, roughness: 0.9 }),
    iron: std({ color: 0x2b2826, roughness: 0.6, metalness: 0.5 }),
    picket: std({ map: T.boardsGrey, color: 0xddd6c8, roughness: 0.9 }),
    stone: std({ map: T.stone, color: 0xc2bcb0, roughness: 0.85 }),
    glass: std({ color: 0xcfe1e6, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    grass: std({ map: T.grass, roughness: 1 }),
  };
}

// One version of the church: L = its length, look = 'photo' | 'drawn'. Returns its group, door and parts.
function buildChurch(M, L, look) {
  const L2 = L / 2, t = D.t;
  const old = look === 'drawn';
  const group = new THREE.Group();
  group.name = `church ${L} ft, ${look}`;
  const geos = {};
  const G = (n) => geos[n] || (geos[n] = new Geo());
  const rand = seeded(L + (old ? 7 : 0));
  const outer = old ? 'boardsOld' : 'clap', trim = old ? 'trimOld' : 'trim';
  const roofAt = (z) => D.wallTop + D.pitch * (W2 - Math.abs(z));
  const ridge = roofAt(0);

  // openings: the door in the west end; windows in the long sides (PHOTO: three a side; DRAWN: two a side, shuttered,
  // a window beside the door and a small one high in the gable)
  const doorZ = old ? 2.6 : D.door.z;
  const sideX = old ? [-L2 * 0.45, L2 * 0.35] : [-L2 * 0.62, 0, L2 * 0.62];
  const wd = D.win;
  const winH = (u, d = wd) => ({ kind: 'win', u, d, poly: rect(u - d.half, u + d.half, d.v0, d.v1) });
  const walls = [];
  const mk = (name, O, T_, N, len, top, holes, ends) => {
    const P = wall(G('walls'), { O, T: T_, N, t, outer: [0, len], inner: [t, len - t], v0: -0.4, top, holes: holes.map((h) => h.poly),
      k: { outer, inner: 'inner', reveal: trim, top: trim } });
    walls.push({ name, O, T: T_, N, len, P, holes });
  };
  const gTop = [[0, D.wallTop], [W2, ridge - 0.3], [D.W, D.wallTop]];
  // the west end runs north from its south corner: u = W2 - z
  const du = W2 - doorZ;
  const westHoles = [{ kind: 'door', u: du, poly: rect(du - D.door.half, du + D.door.half, -0.05, D.door.top) }];
  if (old) westHoles.push(winH(W2 + 2.6, { half: 1.2, v0: 3.0, v1: 6.6 }), winH(W2, { half: 0.9, v0: 12.0, v1: 13.8 }));   // DRAWN
  mk('west', V(-L2, 0, W2), V(0, 0, -1), V(-1, 0, 0), D.W, gTop, westHoles, false);
  mk('east', V(L2, 0, -W2), V(0, 0, 1), V(1, 0, 0), D.W, gTop, old ? [] : [], false);
  mk('south', V(-L2, 0, W2), V(1, 0, 0), V(0, 0, 1), L, D.wallTop, sideX.map((x) => winH(x + L2)), true);
  mk('north', V(L2, 0, -W2), V(-1, 0, 0), V(0, 0, -1), L, D.wallTop, sideX.map((x) => winH(L2 - x)), true);

  // trim, sash, shutters, the door
  for (const w of walls) {
    slab(G('found'), { front: 'found' }, w.P, rect(-0.1, w.len + 0.1, D.footing, -0.4), { w0: -0.12, w1: t + 0.05 });
    for (const h of w.holes) {
      if (h.kind === 'win') {
        const d = h.d, u0 = h.u - d.half, u1 = h.u + d.half;
        openingFrame(G('trim'), trim, w.P, u0, u1, d.v0, d.v1, t, { b: 0.12, face: 0.35, proud: 0.03 });
        const small = d.v1 - d.v0 < 2.5;
        sashWindow(G('trim'), G('glass'), w.P, u0 + 0.12, u1 - 0.12, d.v0 + 0.12, d.v1 - 0.12, t * 0.45, { cols: small ? 2 : 3, rows: small ? 1 : 4, rails: small ? [] : [2], frame: 0.1, bar: 0.04, key: trim });
        if (old && !small && w.name !== 'west') for (const s of [-1, 1]) {           // board shutters, open (DRAWN)
          const ua = s < 0 ? u0 - 0.3 - d.half : u1 + 0.3;
          slab(G('trim'), { front: 'shutter' }, w.P, rect(ua, ua + d.half, d.v0, d.v1), { w0: -0.14, w1: 0 });
        }
      } else {
        openingFrame(G('trim'), trim, w.P, h.poly[0][0], h.poly[1][0], 0, D.door.top, t, { b: 0.15, face: 0.4, sill: false });
      }
    }
  }
  // the door leaf: boards on ledges (GUESS), hinged to open in
  const doors = [];
  {
    const w = walls.find((x) => x.name === 'west'), h = w.holes.find((x) => x.kind === 'door');
    const u0 = h.poly[0][0] + 0.15, u1 = h.poly[1][0] - 0.15, Hh = D.door.top - 0.17;
    const g = new Geo();
    const Pl = frameP(V(0, 0, 0.07), V(1, 0, 0), Y, V(0, 0, -1));
    slab(g, { front: 'door', back: 'door', side: 'door' }, Pl, rect(0, u1 - u0, 0, Hh), { w0: 0, w1: 0.14 });
    for (const y of [0.6, Hh / 2, Hh - 0.6]) g.box('door', [0.1, y - 0.2, -0.17], [u1 - u0 - 0.1, y + 0.2, -0.07]);
    g.addBuffer('iron', new THREE.SphereGeometry(0.08, 8, 6), new THREE.Matrix4().makeTranslation(u1 - u0 - 0.3, 3.4, 0.14));
    const m = g.mesh(M, `door leaf ${L} ${look}`);
    m.castShadow = m.receiveShadow = true;
    const wrap = new THREE.Group();
    wrap.position.copy(w.P(u0, 0.02, t - 0.1));
    const Dh = w.T.clone();
    wrap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Dh, Y, Dh.clone().cross(Y).normalize()));
    const pivot = new THREE.Group();
    wrap.add(pivot); pivot.add(m); group.add(wrap);
    const out = Dh.clone().cross(Y).dot(w.N) > 0 ? 1 : -1;
    doors.push({ id: `door ${L} ${look}`, pivot, sign: out > 0 ? 1 : -1, open: 1.6,
      route: { out: [-L2 - 12, 0, doorZ], mid: [-L2 + t / 2, 0, doorZ], in: [-L2 + 4.5, 0, doorZ] },
      hit: (p) => p.x < -L2 + t + 0.3 && p.x > -L2 - 0.4 && Math.abs(p.z - doorZ) < D.door.half && p.y > -0.2 && p.y < D.door.top,
      enabled: () => group.visible });
    G('found').box('stone', [-L2 - 1.6, D.ground - 0.3, doorZ - 1.8], [-L2, -0.25, doorZ + 1.8]);           // door step (GUESS)
  }

  // corner boards and the eave
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * L2, z = sz * W2;
    G('trim').box(trim, [Math.min(x, x + sx * 0.08), -0.4, Math.min(z, z - sz * 0.45)], [Math.max(x, x + sx * 0.08), D.wallTop, Math.max(z, z - sz * 0.45)]);
    G('trim').box(trim, [Math.min(x, x - sx * 0.45), -0.4, Math.min(z, z + sz * 0.08)], [Math.max(x, x - sx * 0.45), D.wallTop, Math.max(z, z + sz * 0.08)]);
  }

  // floor of boards on hewn joists (a hewn floor beam survives: the site's brushrun19.jpg); the joists are seen with the
  // floor in the plan view only (GUESS: their spacing)
  slab(G('floor'), { front: 'timber', back: 'floor', side: 'timber' }, PLAN, rect(-L2 + t, L2 - t, -W2 + t, W2 - t), { w0: -0.15, w1: 0 });
  for (let x = -L2 + 1.5; x < L2 - 1; x += 2.5) G('found').box('timber', [x - 0.35, -0.95, -W2 + 0.2], [x + 0.35, -0.15, W2 - 0.2]);

  // roof: rafters, collar ties, boards and wood shingles (PHOTO: shingles); the gables are boarded with the walls
  {
    const g = G('roof'), ang = Math.atan(D.pitch), SIN = Math.sin(ang), COS = Math.cos(ang);
    const x0 = -L2 - D.verge, x1 = L2 + D.verge, zE = W2 + D.eave, yE = D.wallTop - D.pitch * D.eave, sLen = zE / COS;
    for (const s of [-1, 1]) {
      const O = V(0, yE, s * zE), S = V(0, SIN, -s * COS), Dn = V(0, COS, s * SIN);
      const R = (u, sl, d) => O.clone().add(V(u, 0, 0)).addScaledVector(S, sl).addScaledVector(Dn, d);
      g.quad('shingle', [R(x0, 0, D.th), R(x1, 0, D.th), R(x1, sLen + 0.1, D.th), R(x0, sLen + 0.1, D.th)], [[x0, 0], [x1, 0], [x1, sLen], [x0, sLen]], Dn);
      g.quad('under', [R(x0, 0, 0), R(x1, 0, 0), R(x1, sLen, 0), R(x0, sLen, 0)], [[x0, 0], [x1, 0], [x1, sLen], [x0, sLen]], Dn.clone().negate());
      g.quad(trim, [R(x0, 0, 0), R(x1, 0, 0), R(x1, 0, D.th), R(x0, 0, D.th)], [[0, 0], [1, 0], [1, 1], [0, 1]], S.clone().negate());
      for (const x of [x0, x1]) g.quad(trim, [R(x, 0, 0), R(x, sLen, 0), R(x, sLen, D.th), R(x, 0, D.th)], [[0, 0], [1, 0], [1, 1], [0, 1]], V(Math.sign(x), 0, 0));
      for (let x = -L2 + 0.4; x <= L2 - 0.3; x += 2.0) g.beam('timber', R(x, 0.6, -0.2), R(x, sLen - 0.05, -0.2), 0.2, 0.35, { up: Dn, uvOff: [rand() * 5, 0] });
    }
    g.box('shingle', [x0, ridge + D.th / COS - 0.05, -0.25], [x1, ridge + D.th / COS + 0.1, 0.25]);
    for (let x = -L2 + 4.4; x < L2 - 2; x += 8) g.box('timber', [x - 0.25, D.wallTop - 0.1, -W2 + 0.3], [x + 0.25, D.wallTop + 0.4, W2 - 0.3]);   // tie beams (GUESS)
    for (const s of [-1, 1]) g.box('timber', [-L2 + 0.3, D.wallTop - 0.35, s * (W2 - 0.55) - 0.25], [L2 - 0.3, D.wallTop, s * (W2 - 0.55) + 0.25]);   // plates
  }

  // inside: backless plank benches either side of an aisle from the door, a raised stand at the east end (GUESS)
  {
    const g = G('benches');
    for (let x = -L2 + 6; x < L2 - 6; x += 3.0) {
      bench(g, 'bench', V(x, 0, (doorZ + W2) / 2 + 0.3), V(1, 0, 0), W2 - doorZ - 2.0, { back: false, seat: 1.5, depth: 1.0 });
      bench(g, 'bench', V(x, 0, (doorZ - W2) / 2 - 0.4), V(1, 0, 0), W2 + doorZ - 2.4, { back: false, seat: 1.5, depth: 1.0 });
    }
    const p = G('stand');
    slab(p, { front: 'timber', back: 'floor', side: 'timber' }, PLAN, rect(L2 - 5.0, L2 - t, -4.5, 4.5), { w0: 0, w1: 1.0, front: false });
    p.box('bench', [L2 - 4.6, 1.0, -1.6], [L2 - 4.0, 4.6, 1.6]);
    p.box('bench', [L2 - 4.9, 4.6, -1.8], [L2 - 3.8, 4.75, 1.8]);
    p.box('bench', [L2 - 3.0, 1.0, -2.5], [L2 - 1.5, 3.4, 2.5]);         // a table for the Lord's Supper (GUESS)
  }

  // the drawn version: a chimney at the east end of the ridge and an iron stove under it (DRAWN; the stove GUESS)
  if (old) {
    const g = G('chimney'), x0 = L2 - 3.0;
    g.box('brick', [x0 - 1.0, roofAt(0.0) - 3.0, -0.8], [x0 + 1.0, ridge + 3.2, 0.8]);
    g.box('brick', [x0 - 1.15, ridge + 2.9, -0.95], [x0 + 1.15, ridge + 3.2, 0.95]);
    const s = G('stove');
    s.box('iron', [x0 - 1.4, 0.6, -0.9], [x0 + 1.4, 2.6, 0.9]);
    for (const [a, c] of [[-1.2, -0.7], [1.2, -0.7], [-1.2, 0.7], [1.2, 0.7]]) s.box('iron', [x0 + a - 0.1, 0, c - 0.1], [x0 + a + 0.1, 0.6, c + 0.1]);
    const ph = ridge - 3.0 - 2.6;
    s.addBuffer('iron', new THREE.CylinderGeometry(0.25, 0.25, ph, 10), new THREE.Matrix4().makeTranslation(x0, 2.6 + ph / 2, 0));
  }

  const parts = meshes(geos, M, group);
  for (const [k, m] of Object.entries(parts)) { m.name = `${k} (${L} ft, ${look})`; }
  return { group, parts, doors, L2, doorZ };
}

export function build(T) {
  const M = makeMaterials(T);
  const root = new THREE.Group();
  root.name = 'Brush Run Church';
  const st = { look: 'photo', fence: 'on' };
  const versions = {};
  for (const look of ['photo', 'drawn']) {
    const v = buildChurch(M, D.L, look);
    versions[look] = v;
    root.add(v.group);
  }
  // the paling fence in front of the door, as in both early drawings (DRAWN); scenery
  const geos = {};
  const g = new Geo();
  for (let z = -12; z <= 12; z += 0.55) {
    if (Math.abs(z - 1.8) < 2.4) continue;
    g.box('picket', [-30.1, D.ground, z], [-29.95, D.ground + 4.0, z + 0.4]);
    g.addBuffer('picket', new THREE.ConeGeometry(0.28, 0.5, 4).rotateY(Math.PI / 4), new THREE.Matrix4().makeTranslation(-30.02, D.ground + 4.25, z + 0.2));
  }
  for (const y of [0.9, 3.0]) g.box('picket', [-30.4, D.ground + y, -12], [-30.1, D.ground + y + 0.3, 12.4]);
  geos.fence = g;
  const shared = meshes(geos, M, root);
  shared.fence.userData.noPrint = true;

  const allParts = {};
  for (const v of Object.values(versions)) Object.assign(allParts, Object.fromEntries(Object.entries(v.parts).map(([k, m]) => [m.name, m])));
  let cutOn = false;
  const cur = () => versions[st.look];
  const apply = () => {
    for (const v of Object.values(versions)) {
      v.group.visible = v === cur();
      if (v.parts.roof) v.parts.roof.visible = !cutOn;
      if (v.parts.chimney) v.parts.chimney.visible = !cutOn;
    }
    shared.fence.visible = st.fence === 'on';
  };
  const setFinish = (name, value) => { st[name] = value; apply(); };
  const onCut = (on) => { cutOn = on; apply(); };
  const canStand = (x, z, y, doorOpen) => {
    if (y > 3) return null;
    const v = cur(), L2 = v.L2, m = 0.45;
    if (x > L2 - 5.05 && x < L2 - D.t - 0.3 && Math.abs(z) < 4.2) return 1.0;
    if (Math.abs(x) < L2 - D.t - m && Math.abs(z) < W2 - D.t - m) return 0;
    if (doorOpen && x < -L2 + 1 && x > -L2 - 3 && Math.abs(z - v.doorZ) < D.door.half - 0.4) return 0;
    return null;
  };
  apply();
  const doors = Object.values(versions).flatMap((v) => v.doors);
  const floors = Object.values(versions).flatMap((v) => [v.parts.floor, v.parts.stand]).filter(Boolean);
  return { root, parts: { ...allParts, roof: { get visible() { return !cutOn; } }, fence: shared.fence }, materials: M, setFinish, onCut, doors, canStand, floors, state: st };
}
