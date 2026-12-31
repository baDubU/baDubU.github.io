// The Horse Hollow cabin in 2026 (st.period '2026'), in the field across Michigan Avenue from the First Christian Church,
// where it was moved between May 2011 and October 2017. Used by horse-hollow-cabin-model.js.
//
// Sources: Adam Daniels's two photographs of 2026 (DANIELS; content/site/_states/kentucky/images/horse-hollow-*-daniels-2026.jpg),
// the church's photograph of October 13, 2017 (FCC 2017, its cabin page; looked at, not shown), and Kentucky's public aerial
// photograph (AERIAL: KyFromAbove, 3-inch, Phase 3). The AERIAL gives the plan: the cabin's front faces south-south-west, 30
// degrees off south, so the model's axes are turned by that (x runs to the chimney end, z to the street) and every place
// below is read from it, within about 2 ft near the cabin and 5 ft farther off. A camera fitted to DANIELS puts the marker
// within about 2.5 ft of where the AERIAL has it, and the porch's posts 7 ft 8 in. before the wall (6 ft 4 in. in 2011).
// Heights of the buildings are GUESS, from FCC 2017. Nothing shows the inside since 2011: it is shown as it was then.
import * as THREE from 'three';
import { V, Y, Geo, std, seeded, placeTrees, treeMeshes, slab, rect, frameP } from '../kit.js';
import { place } from '../furniture.js';
import { buildRoof, levelBox, markerSign, slope, windowOn, smooth } from './horse-hollow-cabin-2011.js';

const LAWN = -0.9;                                          // the field is level; the deck stands about 9 in. over it (FCC 2017)
export const field2026 = (x, z) => LAWN + 55 * smooth(520, 1100, Math.hypot(x, z - 100)) * (1 + 0.3 * Math.sin(Math.atan2(z, x) * 3 + 1));
// the porch rebuilt: deeper, flatter, on four sawn posts; the rest of the pen is D's
export const porch2026 = (D) => ({ ...D, porchPitch: 0.44, porch: { ...D.porch, z1: 15.9, x0: -10.8, x1: 10.5, floor: -0.12, beamTop: 6.55, eave: 16.9 } });

export function addTextures2026(T) {
  const { rng, speckle, blotches } = T.helpers;
  // the new chimney: squared limestone, cream, buff and grey, no two courses alike, in wide pale joints (DANIELS)
  T.add('stonePale', [1024, 1024, (ctx, W, H, seed) => {
    const r = rng(seed), hs = [];
    ctx.fillStyle = '#8f887a'; ctx.fillRect(0, 0, W, H);
    let y = 0; while (y < H - 40) { const h = Math.min(H - y, 52 + r() * 62); hs.push([y, h]); y += h; }
    hs[hs.length - 1][1] = H - hs[hs.length - 1][0];
    const stone = (x, y0, w, h) => {
      const k = r(), l = 52 + r() * 18, c = k < 0.45 ? [38, 20, l + 6] : k < 0.72 ? [33, 34, l - 3] : k < 0.92 ? [36, 9, l - 4] : [32, 12, l - 20];
      const pts = [], n = 5;
      const j = () => (r() - 0.5) * 15;
      for (let i = 0; i <= n; i++) pts.push([x + 5 + (w - 10) * i / n, y0 + 5 + j()]);
      for (let i = 0; i <= 2; i++) pts.push([x + w - 5 + j() * 0.7, y0 + 5 + (h - 10) * i / 2]);
      for (let i = n; i >= 0; i--) pts.push([x + 5 + (w - 10) * i / n, y0 + h - 5 + j()]);
      for (let i = 2; i >= 0; i--) pts.push([x + 5 + j() * 0.7, y0 + 5 + (h - 10) * i / 2]);
      for (const dx of [0, -W]) {
        const path = () => { ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a + dx, b) : ctx.moveTo(a + dx, b))); ctx.closePath(); };
        path(); ctx.fillStyle = `hsl(${c[0]},${c[1]}%,${c[2]}%)`; ctx.fill();
        ctx.save(); path(); ctx.clip();
        ctx.fillStyle = 'rgba(255,250,235,.22)'; ctx.fillRect(x + dx, y0, w, 11);
        ctx.fillStyle = 'rgba(40,36,28,.32)'; ctx.fillRect(x + dx, y0 + h - 14, w, 14);
        ctx.restore();
      }
    };
    for (const [y0, h] of hs) { const x0 = r() * 90; let x = x0; while (x < x0 + W - 1) { let w = 66 + r() * 120; if (x0 + W - x - w < 66) w = x0 + W - x; stone(x, y0, w, h); x += w; } }
    blotches(ctx, W, H, r, 60, 14, 80, 'rgba(52,48,40,A)', 0.08, 0.32);                      // soot and lichen
    speckle(ctx, W, H, r, 42000, ['rgba(40,36,28,.2)', 'rgba(255,252,240,.18)'], 2);
  }, [6, 6], 901]);
  // the lawn at the end of winter: straw-coloured, green showing through in patches (DANIELS)
  T.add('winterGrass', [1024, 1024, (ctx, W, H, seed) => {
    const r = rng(seed);
    ctx.fillStyle = '#8f7f54'; ctx.fillRect(0, 0, W, H);
    blotches(ctx, W, H, r, 70, 40, 180, 'rgba(84,98,44,A)', 0.08, 0.3);
    blotches(ctx, W, H, r, 90, 30, 160, 'rgba(188,164,112,A)', 0.08, 0.26);
    for (let i = 0; i < 90000; i++) {
      const x = r() * W, y = r() * H, l = 4 + r() * 9, green = r() < 0.2;
      ctx.strokeStyle = green ? `hsla(${72 + r() * 20},${28 + r() * 16}%,${24 + r() * 16}%,.55)` : `hsla(${36 + r() * 10},${28 + r() * 18}%,${36 + r() * 32}%,.6)`;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 7, y - l); ctx.stroke();
    }
  }, [15, 15], 904]);
  // ribbed metal siding (DANIELS), a rib every foot
  T.add('ribbed', [256, 64, (ctx, W, H) => {
    ctx.fillStyle = '#d4dade'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) { const x = i * 64; ctx.fillStyle = '#f0f3f5'; ctx.fillRect(x + 6, 0, 9, H); ctx.fillStyle = '#98a2a9'; ctx.fillRect(x + 15, 0, 6, H); ctx.fillStyle = '#c2cacf'; ctx.fillRect(x + 40, 0, 2, H); }
  }, [4, 4], 902]);
  // chain-link fencing: a diagonal net on nothing
  T.add('chainlink', [128, 128, (ctx, W, H) => {
    ctx.strokeStyle = '#8d9396'; ctx.lineWidth = 5;
    for (let k = -4; k <= 8; k++) for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(k * 32, s > 0 ? 0 : H); ctx.lineTo(k * 32 + W, s > 0 ? H : 0); ctx.stroke(); }
  }, [1, 1], 903]);
}

export function materials2026(T) {
  const lit = (m, a, b, c) => { m.color.setRGB(a, b, c); return m; };                       // a dark timber map brought up to sawn lumber
  return {
    stonePale: std({ map: T.stonePale, color: 0xf6eedd, roughness: 0.95 }),
    deck26: lit(std({ map: T.timber, roughness: 0.9 }), 1.9, 1.62, 1.12),                      // sawn, treated lumber, browned (DANIELS)
    post26: lit(std({ map: T.timber, roughness: 0.88 }), 2.1, 1.75, 1.15),
    base26: std({ color: 0xa48a68, roughness: 1 }),                                       // the plastered foundation (DANIELS)
    vent: std({ color: 0x6c6152, roughness: 0.7 }),
    glider: std({ color: 0x5d3230, roughness: 0.7 }),                                     // the oxblood porch seat
    pvc: std({ color: 0xe9e9e6, roughness: 0.5 }),
    field26: std({ map: T.winterGrass, color: 0xf0dfc4, roughness: 1 }),
    twigs26: std({ map: T.twigs, alphaTest: 0.2, side: THREE.DoubleSide, color: 0xe6d8c8, roughness: 1 }),                        // winter grass, more tan than green (DANIELS)
    lot26: std({ map: T.asphalt, color: 0xb9bec4, roughness: 0.95 }),
    lineWhite: std({ color: 0xe6e6e2, roughness: 0.7 }),
    metalWall: std({ map: T.ribbed, color: 0xffffff, roughness: 0.5, metalness: 0.15 }),
    metalGreen: std({ map: T.ribbed, color: 0x5fae88, roughness: 0.5, metalness: 0.15 }),
    metalWhite: std({ map: T.ribbed, color: 0xf6f6f4, roughness: 0.5 }),
    trimGreen: std({ color: 0x24483a, roughness: 0.6 }),
    block26: std({ map: T.rubble, color: 0x8b9086, roughness: 0.95 }),
    tank: std({ color: 0xf0f0ee, roughness: 0.35 }),
    busYellow: std({ color: 0xe2a01c, roughness: 0.5 }),
    busWhite: std({ color: 0xe8e6de, roughness: 0.5 }),
    tyre: std({ color: 0x1d1d1e, roughness: 0.9 }),
    swingYellow: std({ color: 0xe3b81e, roughness: 0.5 }), swingBlue: std({ color: 0x4a6ea0, roughness: 0.5 }),
    beige: std({ color: 0xc9b89a, roughness: 0.9 }),
    shedWood: lit(std({ map: T.boardsGrey, roughness: 0.9 }), 1.4, 0.95, 0.5), shedRed: std({ map: T.ribbed, color: 0xa8483a, roughness: 0.6 }),
    mulch: std({ color: 0xb8925f, roughness: 1 }),
    fenceNetDark: std({ map: T.chainlink, color: 0x3a3a3a, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 }),
    fenceNet: std({ map: T.chainlink, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, depthWrite: false, roughness: 0.6 }),
  };
}

// ------------------------------------------------------------------ the cabin's parts of 2026
export function buildCabin2026(G, D0) {
  const D = porch2026(D0), P = D.porch, X0 = -D.L / 2, X1 = D.L / 2, Z0 = -D.W / 2, Z1 = D.W / 2;
  buildRoof((n) => G(n.replace(/New$/, '26')), D);
  // ---------------- the porch: a boarded deck with a plain skirt, sawn posts, one board for a rail (FCC 2017, DANIELS)
  {
    const g = G('porch26'), zf = P.z1 + 0.35, yr = P.floor + 2.55;
    for (let z = Z1 + 0.04; z < zf - 0.05; z += 0.47) g.box('deck26', [P.x0, P.floor - 0.11, z], [P.x1, P.floor, Math.min(zf, z + 0.455)]);
    g.box('deck26', [P.x0 - 0.02, D.grade - 0.25, zf - 0.12], [P.x1 + 0.02, P.floor - 0.1, zf]);
    for (const s of [-1, 1]) { const x = s < 0 ? P.x0 : P.x1; g.box('deck26', [x - 0.1, D.grade - 0.25, Z1 + 0.04], [x + 0.02, P.floor - 0.1, zf - 0.1]); }
    g.box('vent', [P.x1 - 0.03, D.grade + 0.18, 11.4], [P.x1 + 0.05, P.floor - 0.2, 12.7]);
    for (const x of P.posts) g.box('post26', [x - 0.21, P.floor, P.z1 - 0.21], [x + 0.21, P.beamTop - 0.48, P.z1 + 0.21]);
    g.box('post26', [P.x0 - 0.1, P.beamTop - 0.5, P.z1 - 0.2], [P.x1 + 0.1, P.beamTop, P.z1 + 0.2]);
    const [p0, p1, p2, p3] = P.posts;
    for (const [a, b] of [[p0, p1], [p2, p3]]) g.box('post26', [a + 0.15, yr - 0.14, P.z1 - 0.09], [b - 0.15, yr + 0.14, P.z1 + 0.09]);
    for (const x of [p0, p3]) g.box('post26', [x - 0.09, yr - 0.14, Z1 - 0.02], [x + 0.09, yr + 0.14, P.z1 - 0.15]);
    g.box('post26', [-3.2, D.grade - 0.1, zf - 0.05], [1.6, D.grade + 0.42, zf + 0.85]);                    // the timber step (FCC 2017)
    G('porchRoof26').box('post26', [P.x0 - 0.1, P.beamTop, P.z1 - 0.16], [P.x1 + 0.1, P.beamTop + 0.16, P.z1 + 0.16]);
  }
  // ---------------- the landing at the back door and its ramp down to the chimney end, a rail on the outer side (AERIAL, DANIELS)
  {
    const g = G('ramp26'), z0 = -12.4, z1 = Z0 - 0.04, xa = -1.6, xb = 3.4, xc = 11.6, y1 = D.grade + 0.12;
    g.box('deck26', [xa, D.grade - 0.2, z0], [xb, P.floor, z1]);
    const top = [V(xb, P.floor, z0), V(xc, y1, z0), V(xc, y1, z1), V(xb, P.floor, z1)], bot = top.map((p) => V(p.x, D.grade - 0.2, p.z));
    const L = xc - xb, w = z1 - z0;
    g.quad('deck26', top, [[0, 0], [L, 0], [L, w], [0, w]], Y); g.quad('deck26', bot, [[0, 0], [L, 0], [L, w], [0, w]], V(0, -1, 0));
    for (const [i, j, n] of [[0, 1, V(0, 0, -1)], [3, 2, V(0, 0, 1)], [1, 2, V(1, 0, 0)]]) g.quad('deck26', [bot[i], bot[j], top[j], top[i]], [[0, 0], [L, 0], [L, 0.3], [0, 0.9]], n);
    const yAt = (x) => (x < xb ? P.floor : P.floor + (y1 - P.floor) * (x - xb) / L);
    for (const x of [xa + 0.15, xb, 7.4, xc - 0.2]) g.box('post26', [x - 0.15, yAt(x) - 0.4, z0 + 0.02], [x + 0.15, yAt(x) + 3, z0 + 0.3]);
    g.beam('post26', V(xa, P.floor + 2.9, z0 + 0.16), V(xb, P.floor + 2.9, z0 + 0.16), 0.36, 0.16);
    g.beam('post26', V(xb, P.floor + 2.9, z0 + 0.16), V(xc, y1 + 2.9, z0 + 0.16), 0.36, 0.16);
  }
  // ---------------- the chimney laid up again: a base about 6 ft 9 in. wide, stepped shoulders, a stout stack, a cap (DANIELS)
  {
    const g = G('chimney26'), F = D.fire, x0 = X1, x1 = 13.3, h = 3.4, yb = D.grade - 0.5, sh = 9.9, s2 = 2.2, k = 'stonePale';
    levelBox(g, k, [x0, yb, -h], [x1, 0, h]);
    levelBox(g, k, [x0, 0, -h], [x1, sh, -F.half]); levelBox(g, k, [x0, 0, F.half], [x1, sh, h]);
    levelBox(g, k, [F.back, 0, -F.half], [x1, sh, F.half]); levelBox(g, k, [x0, F.top + 0.6, -F.half], [F.back, sh, F.half]);
    for (let i = 0; i < 4; i++) levelBox(g, k, [x0 + 0.12, sh + i * 0.55, -h + (i + 1) * 0.28], [x1 - i * 0.07, sh + (i + 1) * 0.55, h - (i + 1) * 0.28]);
    levelBox(g, k, [x0 + 0.62, sh + 2.2, -s2], [x1 - 0.25, 18.0, s2]);
    levelBox(g, k, [x0 + 0.45, 18.0, -s2 - 0.17], [x1 - 0.08, 18.75, s2 + 0.17]);
  }
  // ---------------- the plastered foundation that hides the stones; the white pipe by the chimney (DANIELS)
  {
    const g = G('base26'), y0 = D.grade - 0.3, y1 = D.base + 0.16;
    g.box('base26', [X0 - 0.16, y0, Z1 - 0.1], [X1 + 0.16, y1, Z1 + 0.14]); g.box('base26', [X0 - 0.16, y0, Z0 - 0.14], [X1 + 0.16, y1, Z0 + 0.1]);
    for (const [xa, xb] of [[X0 - 0.16, X0 + 0.1], [X1 - 0.1, X1 + 0.16]]) g.box('base26', [xa, y0, Z0 + 0.1], [xb, y1, Z1 - 0.1]);
    g.addBuffer('pvc', new THREE.CylinderGeometry(0.13, 0.13, 3.2, 10), new THREE.Matrix4().makeTranslation(X1 + 0.32, D.grade + 1.5, -3.75));
  }
}

// the slatted double seat on the porch, by the window, facing the street (DANIELS)
export function furnish2026(geo) {
  const g = geo('2026'), f = place(g, 5.9, -0.12, 10.2, 0.25), k = 'glider';
  for (let i = 0; i < 9; i++) f.beam(k, [-1.7 + i * 0.425, 1.05, -0.35], [-1.7 + i * 0.425, 3.5 - Math.abs(i - 4) * 0.05, -1.15], 0.37, 0.07);
  for (let i = 0; i < 4; i++) f.beam(k, [-1.85, 1.35 - i * 0.07, 0.9 - i * 0.42], [1.85, 1.35 - i * 0.07, 0.9 - i * 0.42], 0.37, 0.08);
  for (const s of [-1, 1]) {
    f.box(k, [s * 2.0 - 0.24, 1.98, -0.7], [s * 2.0 + 0.24, 2.06, 1.15]);
    f.box(k, [s * 1.92 - 0.05, 0, 0.72], [s * 1.92 + 0.05, 1.98, 1.05]).beam(k, [s * 1.92, 0.05, -1.0], [s * 1.92, 1.35, 0.95], 0.09, 0.4);
    f.beam(k, [s * 1.92, 0.7, -0.6], [s * 1.92, 1.98, -0.75], 0.09, 0.25);
  }
  f.beam(k, [-1.85, 2.5, -0.9], [1.85, 2.5, -0.9], 0.08, 0.2);
}

// ------------------------------------------------------------------ the field and what stands round it
export function buildField(M, T, { church, bareTree }) {
  const lot = new THREE.Group();
  lot.name = 'Monticello (2026)';
  const add = (geo, name, cast = true, mats = M) => { const m = geo.mesh(mats, name); m.castShadow = cast; m.receiveShadow = true; lot.add(m); return m; };
  {
    const s = [0]; for (let d = 12; d < 340; d += 14) s.push(d); for (let d = 370; d < 1300; d += 55) s.push(d);
    const xs = [...new Set(s.flatMap((d) => [d, -d]))].sort((a, b) => a - b), zs = xs.map((v) => v + 100), n = xs.length, pos = [], uv = [], idx = [];
    for (const z of zs) for (const x of xs) { pos.push(x, field2026(x, z), z); uv.push(x, -z); }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, M.field26); m.name = 'ground (the field, 2026)'; m.receiveShadow = true; lot.add(m);
  }
  // ---------------- paving: the lot round the metal building, the drive, the parking lot, Michigan Avenue (AERIAL)
  {
    const g = new Geo(), y = LAWN, pave = (k, x0, z0, x1, z1, h) => { for (let x = x0; x < x1; x += 60) for (let z = z0; z < z1; z += 60) g.box(k, [x, y - 0.4, z], [Math.min(x1, x + 60), y + h, Math.min(z1, z + 60)]); };
    pave('lot26', -300, -140, -64, 118, 0.08); pave('lot26', -64, -140, -56, -40, 0.08); pave('mulch', -53, -127, -17.5, -90.5, 0.06); pave('lot26', -96, 118, -66, 283, 0.08);
    pave('lot26', 54, 1, 147, 90, 0.08); pave('lot26', 54, 90, 132, 283, 0.08);
    g.quad('lot26', [V(54, y + 0.08, 85), V(54, y + 0.08, 283), V(45.6, y + 0.08, 283), V(53.6, y + 0.08, 85)], [[54, 85], [54, 283], [45.6, 283], [53.6, 85]], Y);      // up to the slanting fence
    pave('concrete', -63, 119, -32, 148, 0.1);
    for (let x = -1100; x < 1100; x += 50) {
      g.box('lot26', [x, y - 0.4, 289], [x + 50, y + 0.1, 325]);
      for (const dz of [-0.35, 0.35]) g.box('lineYellow', [x, y, 307 + dz - 0.09], [x + 50, y + 0.13, 307 + dz + 0.09]);
      for (const z of [283, 325]) g.box('concrete', [x, y - 0.4, z], [x + 50, y + 0.4, z + 6]);
    }
    const line = (x0, z0, x1, z1) => g.box('lineWhite', [x0, y, z0], [x1, y + 0.11, z1]);
    for (let z = 20; z < 270; z += 10) line(55, z, 74, z + 0.35);
    line(104.8, 100, 105.2, 270); for (let z = 100; z < 272; z += 10) line(88, z, 122, z + 0.35);
    for (const x of [-125, -112, -99, -86]) line(x, -20, x + 0.35, 28); line(-125, -20.3, -86, -20);
    add(g, 'ground: paving', false);
  }
  // ---------------- the chain-link fences, the tank, the dumpster's pen, the swings, the tables (AERIAL, FCC 2017, DANIELS)
  {
    const g = new Geo(), net = new Geo();
    const fence = (x0, z0, x1, z1, h = 4.4, post = 'metal', mesh = 'fenceNet') => {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 10)), at = (k, y) => V(x0 + (x1 - x0) * k, LAWN + y, z0 + (z1 - z0) * k), nn = V(z1 - z0, 0, x0 - x1).normalize();
      for (let i = 0; i <= n; i++) g.beam(post, at(i / n, -0.2), at(i / n, h + 0.08), 0.16, 0.16);
      g.beam(post, at(0, h), at(1, h), 0.12, 0.12);
      for (let i = 0; i < n; i++) net.quad(mesh, [at(i / n, 0.05), at((i + 1) / n, 0.05), at((i + 1) / n, h), at(i / n, h)], [[i * L / n * 1.6, 0], [(i + 1) * L / n * 1.6, 0], [(i + 1) * L / n * 1.6, h * 1.6], [i * L / n * 1.6, h * 1.6]], nn);
    };
    const run = (pts, ...o) => { for (let i = 1; i < pts.length; i++) fence(...pts[i - 1], ...pts[i], ...o); };
    // galvanized: from the metal building over the paving and along behind the cabin (FCC 2017), then round the play yard
    run([[-129.5, -37.2], [-60, -37], [6, -39.4], [53.6, -40.7], [73, -41.3], [74, -50.8], [85, -118.5], [-17, -125.6], [-54, -127], [-53.4, -81], [-50.2, -38.2]]);
    run([[-53, -90.8], [-18, -90.3], [-17, -125.6]]);                                                    // the swept corner of the play yard
    // black, new since 2017: down both sides of the field (its west side is before the tank in DANIELS; the AERIAL has no bright rail on either)
    const black = [4.4, 'tyre', 'fenceNetDark'];
    run([[-60, -37], [-59.9, 3], [-59.8, 53], [-62.4, 116.4], [-61.7, 133.4], [-61.8, 151], [-60.1, 275]], ...black);
    run([[55.3, -3.2], [55, 49.6], [52.7, 111], [47.4, 217], [45, 275]], ...black);
    run([[-62.4, 32.4], [-77.4, 32.7], [-77, 51], [-62.3, 51], [-62.4, 32.4]], 6);                       // the dumpsters' pen
    // a low white rail along the street (AERIAL; its height and make are a GUESS)
    for (const y of [1.2, 2.5]) g.box('whiteTrim', [-57.5, LAWN + y, 276.7], [36, LAWN + y + 0.45, 276.9]);
    for (let x = -57.5; x <= 36.1; x += 8.5) g.box('whiteTrim', [x - 0.2, LAWN - 0.2, 276.6], [x + 0.2, LAWN + 3.1, 277]);
    g.box('tyre', [-75, LAWN, 34], [-65, LAWN + 4.4, 41]); g.box('tyre', [-75, LAWN, 42.5], [-65, LAWN + 4.4, 49]);
    const tk = new THREE.CapsuleGeometry(1.65, 11.4, 8, 20).rotateX(Math.PI / 2);                    // the white tank, on two feet
    g.addBuffer('tank', tk, new THREE.Matrix4().makeTranslation(-65, LAWN + 2.6, -11.3));
    g.box('tank', [-65.4, LAWN + 4.1, -11.8], [-64.6, LAWN + 4.7, -10.8]);
    for (const z of [-15.5, -7]) g.box('concrete', [-66.1, LAWN - 0.1, z - 0.4], [-63.9, LAWN + 1.5, z + 0.4]);
    // the play yard behind: a yellow swing frame and a blue one
    for (const [k, x0, x1, z] of [['swingYellow', 4.5, 21.5, -58.4], ['swingBlue', 25, 40, -57.6]]) {
      g.beam(k, V(x0, LAWN + 9, z), V(x1, LAWN + 9, z), 0.32, 0.32);
      for (const x of [x0, x1]) for (const s of [-1, 1]) g.beam(k, V(x, LAWN + 9, z), V(x, LAWN, z + s * 3), 0.28, 0.28);
      for (const f of [0.3, 0.7]) { const x = x0 + (x1 - x0) * f; for (const s of [-0.75, 0.75]) g.beam('metal', V(x + s, LAWN + 9, z), V(x + s, LAWN + 2, z), 0.05, 0.05); g.box('tyre', [x - 0.8, LAWN + 1.9, z - 0.35], [x + 0.8, LAWN + 2, z + 0.35]); }
    }
    // six picnic tables (AERIAL): four square ones with a bench on every side, two long ones in the garage's shade; [x, z, turn]
    for (const [x, z, deg, long] of [[-22.3, -2.5, 0], [26, -17.7, 18], [57.7, -6, 15], [49.5, 42.2, 14], [60.9, -23.6, 0, true], [61.8, -15.9, 0, true]]) {
      const f = place(g, x, LAWN, z, -deg * Math.PI / 180), k = 'pvc', w = long ? 1.35 : 1.75, d = long ? 3.1 : 1.75, b = long ? 2.9 : 3.2;
      f.box(k, [-w, 2.35, -d], [w, 2.5, d]);
      for (const s of [-1, 1]) {
        f.box(k, [s * (b - 0.45) - 0.42, 1.38, -d], [s * (b - 0.45) + 0.42, 1.5, d]);
        if (!long) f.box(k, [-d, 1.38, s * (b - 0.45) - 0.42], [d, 1.5, s * (b - 0.45) + 0.42]);
        for (const t of long ? [-2.2, 2.2] : [0]) { f.beam('metal', [s * b * 0.93, 1.34, t], [0, 1.34, t], 0.12, 0.12); f.beam('metal', [s * 1.9, 0, t], [s * 0.4, 2.35, t], 0.12, 0.12); }
        if (!long) { f.beam('metal', [0, 1.34, s * b * 0.93], [0, 1.34, 0], 0.12, 0.12); f.beam('metal', [0, 0, s * 1.9], [0, 2.35, s * 0.4], 0.12, 0.12); }
      }
    }
    g.box('deck26', [-32.6, LAWN + 1.3, 28.8], [-28.4, LAWN + 1.5, 30.2]); for (const x of [-32, -29]) g.box('deck26', [x - 0.15, LAWN - 0.1, 29], [x + 0.15, LAWN + 1.3, 30]);
    add(g, 'grounds: fences, tank and tables');
    const m = add(net, 'grounds: chain-link', false); m.renderOrder = 2;
  }
  { const g = new Geo(); markerSign(g, 29.3, LAWN, 18.3, 0.33); add(g, 'grounds: the marker (2026)'); }     // in line with the fitted camera's sight of it (DANIELS)
  // ---------------- the buildings, in outline
  {
    const g = new Geo();
    // a gabled block: walls to the eave, the ridge along x or along z
    const block = (x0, z0, x1, z1, h, rise, wall, roof, { alongX = true, over = 1.2, base = null, baseH = 0 } = {}) => {
      const y0 = LAWN - 0.3, e = LAWN + h, t = e + rise, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
      levelBox(g, wall, [x0, y0, z0], [x1, e, z1]);
      if (base) levelBox(g, base, [x0 - 0.15, y0, z0 - 0.15], [x1 + 0.15, LAWN + baseH, z1 + 0.15]);
      if (alongX) {
        for (const s of [-1, 1]) slab(g, { front: wall }, frameP(V(s < 0 ? x0 : x1, 0, zm), V(0, 0, -s), Y, V(-s, 0, 0)), [[-(z1 - z0) / 2, e], [(z1 - z0) / 2, e], [0, t]], { w0: 0, w1: 0.3 });
        for (const [z, s] of [[z0, -1], [z1, 1]]) slope(g, roof, V(x0 - over, e - over * rise / (zm - z0), z + s * over), V(x1 + over, e - over * rise / (zm - z0), z + s * over), V(x1 + over, t + 0.15, zm), V(x0 - over, t + 0.15, zm));
      } else {
        for (const s of [-1, 1]) slab(g, { front: wall }, frameP(V(xm, 0, s < 0 ? z0 : z1), V(s, 0, 0), Y, V(0, 0, -s)), [[-(x1 - x0) / 2, e], [(x1 - x0) / 2, e], [0, t]], { w0: 0, w1: 0.3 });
        for (const [x, s] of [[x0, -1], [x1, 1]]) slope(g, roof, V(x + s * over, e - over * rise / (xm - x0), z0 - over), V(x + s * over, e - over * rise / (xm - x0), z1 + over), V(xm, t + 0.15, z1 + over), V(xm, t + 0.15, z0 - over));
      }
    };
    const win = (...a) => windowOn(g, ...a);
    // the metal building: green roof, pale ribbed walls over block, green trim, its gable to the cabin (DANIELS, FCC 2017)
    block(-250, -93, -130, 33, 24, 12, 'metalWall', 'metalGreen', { base: 'block26', baseH: 10.5, over: 1 });
    for (const s of [-1, 1]) g.beam('trimGreen', V(-128.9, LAWN + 23.6, -30 + s * 64), V(-128.9, LAWN + 36.2, -30), 0.3, 0.9);
    g.box('trimGreen', [-129.9, LAWN + 10.4, -93], [-129.7, LAWN + 10.9, 33]);
    for (const z of [-44, -30]) g.box('beige', [-129.85, LAWN, z], [-129.7, LAWN + 7, z + 3.4]);
    // the garage at the head of the parking lot, white, with a gable over its doors (AERIAL)
    block(70.5, -33, 123, 0, 10, 5, 'metalWhite', 'metalWhite');
    block(88, -18, 106, 1.5, 10, 4.2, 'metalWhite', 'metalWhite', { alongX: false, over: 0.8 });
    for (const x of [76, 92, 110]) g.box('beige', [x, LAWN, x === 92 ? 1.5 : 0], [x + 10, LAWN + 8, x === 92 ? 1.65 : 0.15]);
    // sheds in the yard behind, and the houses beyond it (AERIAL)
    block(-33, -143, -22, -131, 7, 2.4, 'shedWood', 'metalWhite', { over: 0.5 }); block(1, -150, 13, -130, 8, 4, 'shedWood', 'shedRed', { alongX: false, over: 0.7 });
    block(61, -77, 76, -64, 8, 2, 'metalWhite', 'metalWhite', { over: 1.5 }); block(88, -55, 101, -40, 8, 4, 'beige', 'roofGrey', { alongX: false });
    block(106, -138, 166, -98, 11, 9, 'whiteTrim', 'roofGrey'); block(18, -270, 88, -226, 11, 9, 'beige', 'roofBrown');
    block(-134, 166, -98, 259, 11, 8, 'beige', 'roofGrey', { alongX: false }); block(-190, 172, -152, 226, 12, 10, 'brick', 'roofGrey', { alongX: false });
    block(-330, -300, -210, -262, 19, 7, 'beige', 'roofBrown', { over: 3 });                          // two storeys, green doors (FCC 2017, DANIELS)
    for (let x = -322; x < -216; x += 13) for (const y of [0.5, 10]) { g.box('trimGreen', [x, LAWN + y, -262], [x + 3.2, LAWN + y + 6.8, -261.85]); win(x + 7.4, LAWN + y + 2.6, -262, 3.6, 3.6, 0, 1, { frame: 'beige' }); }
    block(205, 150, 330, 215, 13, 13, 'brick', 'roofBrown');
    for (const x of [112, 126, 146, 158]) win(x, LAWN + 4, -98, 3, 4.4, 0, 1); for (const x of [28, 44, 62, 78]) win(x, LAWN + 4, -226, 3, 4.4, 0, 1);
    for (const z of [180, 200, 222, 244]) win(-98, LAWN + 4, z, 3, 4.4, 1, 0); for (const z of [160, 176, 192, 206]) win(205, LAWN + 4, z, 3, 5, -1, 0);
    // the church's annex, on the cabin's place of 2011 (AERIAL; E-49)
    levelBox(g, 'brick', [18, LAWN - 0.3, 362], [128, LAWN + 17, 432]); g.box('whiteTrim', [17.4, LAWN + 16, 361.4], [128.6, LAWN + 17.6, 432.6]);
    for (let x = 32; x < 124; x += 14) win(x, LAWN + 5, 362, 5, 6, 0, -1);
    add(g, 'grounds: buildings');
  }
  // two school buses by the metal building, one yellow, one white (DANIELS shows the yellow one's end; AERIAL)
  {
    const g = new Geo(), bus = (x, z0, z1, k) => {
      const y = LAWN + 1.4, w = 3.9;
      g.box(k, [x - w, y, z0 + 5], [x + w, y + 7.6, z1]); g.box(k, [x - w + 0.3, y, z0], [x + w - 0.3, y + 3.4, z0 + 5]);
      g.box('busWhite', [x - w + 0.25, y + 7.6, z0 + 5.4], [x + w - 0.25, y + 7.95, z1 - 0.3]);
      for (const s of [-1, 1]) for (let z = z0 + 6.4; z < z1 - 3; z += 3) g.box('glassDark', [x + s * w - 0.05, y + 4.1, z], [x + s * w + 0.05, y + 6.3, z + 2.4]);
      g.box('glassDark', [x - 3, y + 4, z1 - 0.05], [x + 3, y + 6.6, z1 + 0.06]); g.box('glassDark', [x - 3.4, y + 3.8, z0 + 4.94], [x + 3.4, y + 6.8, z0 + 5.05]);
      for (const s of [-1, 1]) { g.box('tyre', [x + s * w - 0.06, y + 2.9, z0 + 5.2], [x + s * w + 0.06, y + 3.2, z1]); for (const z of [z0 + 4, z1 - 9]) g.addBuffer('tyre', new THREE.CylinderGeometry(1.65, 1.65, 1, 18).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(x + s * 3.5, LAWN + 1.65, z)); }
    };
    bus(-101.8, -77, -39, 'busYellow'); bus(-114.9, -78, -40, 'busWhite');
    add(g, 'grounds: buses');
  }
  // the First Christian Church itself: the building of the 2011 view, seen from its street front, turned half round (AERIAL)
  {
    const m = church.clone(); m.name = 'grounds: church (2026)';
    m.rotation.y = Math.PI; m.position.set(57, LAWN - 1.8, 369); lot.add(m);
  }
  // ---------------- trees, bare as in DANIELS, at the AERIAL's places
  {
    const g = new Geo(), r = seeded(2026);
    for (const [x, z, h] of [[-18, 29.5, 15], [-86, -160, 58], [-50, -145, 50], [-6, -168, 62], [38, -158, 52], [94, -164, 54], [190, -81, 56], [-86, 100, 26], [57, -46, 24], [150, -170, 50], [-140, -190, 55], [238, 60, 48], [-70, -240, 60], [130, -230, 52]]) bareTree(g, x, field2026(x, z), z, h, r);
    add(g, 'trees: bare', true, { ...M, twigs: M.twigs26 });
  }
  lot.add(treeMeshes(placeTrees({ n: 0, ground: field2026, at: [[196, -42, 'spruce', 1.0], [214, -34, 'spruce', 1.1], [206, -62, 'spruce', 1.1], [226, -56, 'spruce', 1.0], [184, -58, 'spruce', 0.85]] }), { detail: 1, seed: 61 }));
  return { group: lot, ground: field2026 };
}
