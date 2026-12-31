// The Horse Hollow cabin's furnishings at each date, and the fire. Used by horse-hollow-cabin-model.js.
//
//   arrive   nothing inside but drifted snow; the bride's household stuff still on the ox-sledge at the door: "A bed, a
//            few cooking utensils, and some provisions" (Williams, Life of Elder John Smith, 1870, p. 74). WILLIAMS.
//   evening  the bed laid on "a few stout logs ... for sleepers, in a corner of the room" with clapboards across them;
//            "a spare coverlet or two ... hung against the wall"; "a great log was rolled before the hearth" (p. 75).
//   winter   the bedstead on a forked dogwood post "let into the floor, with the augur", fastened to the joist above,
//            with hickory rails, peeled hickory slats and linden bark (p. 76); his ax, wedge and adze (pp. 75-76).
//   farm     autumn 1814: the room emptied, "such goods and chattels as he reserved, were thrown into his farm wagon,
//            where his four children were stowed for the journey" to Alabama (p. 99). WILLIAMS; the wagon's form and
//            its load (bedding, a chest, a barrel, pots, sacks, and the dinner-table of p. 88 turned over on top) are
//            GUESS.
//   2011     what the photographs show (furnish2011, horse-hollow-cabin-2011.js).
// Only what the sources name is put in; where each piece stands in 1806 is GUESS (the bed's corner, the north-west, away
// from the door and the fire). The pieces are generic shapes (../furniture.js), not copies.
import * as THREE from 'three';
import { V, Geo, std, seeded, flameCards, flameMaterial } from '../kit.js';
import { addFurnitureTextures, furnitureMaterials, place, misc } from '../furniture.js';
import { furnish2011 } from './horse-hollow-cabin-2011.js';
import { furnish2026 } from './horse-hollow-cabin-2026.js';

export function addRoomTextures(T) {
  addFurnitureTextures(T);
}

export function roomMaterials(T) {
  return {
    ...furnitureMaterials(T),
    quiltRed: std({ color: 0xa23a34, roughness: 0.95 }),
    tick: std({ color: 0xd9cfb8, roughness: 1 }),
    linden: std({ color: 0xb59468, roughness: 1 }),
    sack: std({ color: 0x7a6650, roughness: 1 }),
    hickory: std({ color: 0xc8b088, roughness: 0.85 }),
    dogwood: std({ color: 0x7a6a5c, roughness: 0.9 }),
    ash: std({ color: 0x2c2826, roughness: 1 }),
    fireLog: std({ color: 0x1e1814, roughness: 1 }),
    ember: std({ color: 0x3a1a0c, emissive: 0xff4a10, emissiveIntensity: 1.6, roughness: 1 }),
    flame: flameMaterial(T),
  };
}

// ------------------------------------------------------------------ the rooms
export function furnish(M, { D, root }) {
  const rand = seeded(76);
  const X0 = -D.L / 2, X1 = D.L / 2, Z0 = -D.W / 2, Z1 = D.W / 2, t = D.t;
  const XI0 = X0 + t, XI1 = X1 - t, ZI0 = Z0 + t, ZI1 = Z1 - t;
  const group = new THREE.Group();
  group.name = 'furnishings';
  root.add(group);
  const sets = {};
  const geo = (name) => (sets[name] = sets[name] || new Geo());
  const at = (g, x, y, z, face) => place(g, x, y, z, face);

  // ---------------- December 1806, arriving: the household on the ox-sledge at the door; shrubs bowed with snow
  {
    const g = geo('arrive'), y0 = D.grade + 0.05, sx = -6.6, sz = 14.6;   // beside the way in to the door
    // the sledge (GUESS: a farm sledge of the usual kind): two runners turned up at the front, three bunks across them,
    // a floor of riven boards, and low sides of poles on stakes to hold the load; the tongue lies in the snow, the oxen
    // gone (no animals are modelled)
    for (const s of [-1, 1]) {
      g.beam('timberOld', V(sx + s * 1.5, y0 + 0.25, sz - 3.5), V(sx + s * 1.5, y0 + 0.25, sz + 2.6), 0.3, 0.45);
      g.beam('timberOld', V(sx + s * 1.5, y0 + 0.25, sz + 2.6), V(sx + s * 1.5, y0 + 1.1, sz + 3.5), 0.3, 0.4);
    }
    for (const z of [sz - 3.0, sz - 0.5, sz + 2.0]) g.beam('timberOld', V(sx - 1.75, y0 + 0.65, z), V(sx + 1.75, y0 + 0.65, z), 0.35, 0.3);
    for (let x = sx - 1.6; x < sx + 1.55; x += 0.53) g.box('doorOld', [x, y0 + 0.8, sz - 3.3], [Math.min(sx + 1.6, x + 0.52), y0 + 0.9, sz + 2.3]);
    const DT = y0 + 0.9;                                                // the top of the sledge's floor
    for (const s of [-1, 1]) {
      for (const z of [sz - 3.0, sz - 0.5, sz + 2.0]) g.beam('timberOld', V(sx + s * 1.68, y0 + 0.5, z), V(sx + s * 1.7, DT + 1.25, z), 0.16, 0.16);
      for (const h of [0.45, 1.1]) g.beam('pole', V(sx + s * 1.68, DT + h, sz - 3.25), V(sx + s * 1.68, DT + h, sz + 2.25), 0.18, 0.18, { uvOff: [rand() * 4, 0] });
    }
    g.beam('pole', V(sx, y0 + 0.75, sz + 2.4), V(sx, y0 + 0.9, sz + 9.0), 0.35, 0.35);                   // the tongue
    // the load: "A bed, a few cooking utensils, and some provisions" (WILLIAMS p. 74). The bed rolled and tied at the back;
    // folded coverlets before it, where the bride sat "in the midst of her household stuff"; the pots and the provisions
    // (sacks of meal and a keg) packed in front. How it was packed is GUESS
    g.addBuffer('tick', new THREE.CylinderGeometry(0.62, 0.62, 3.0, 16).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(sx, DT + 0.62, sz - 2.45));
    for (const x of [sx - 0.85, sx + 0.85]) g.addBuffer('sack', new THREE.CylinderGeometry(0.645, 0.645, 0.09, 16).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(x, DT + 0.62, sz - 2.45));
    g.box('fuCoverlet', [sx - 1.25, DT, sz - 1.85], [sx + 1.25, DT + 0.36, sz - 0.75]);
    g.box('quiltRed', [sx - 1.05, DT + 0.36, sz - 1.75], [sx + 0.95, DT + 0.52, sz - 0.9]);
    misc.pot(at(g, sx + 0.95, DT, sz + 0.35, 's'), { r: 0.42 });
    misc.pot(at(g, sx + 0.95, DT, sz + 1.55, 's'), { r: 0.3 });
    g.addBuffer('fuIron', new THREE.CylinderGeometry(0.42, 0.38, 0.12, 16), new THREE.Matrix4().makeTranslation(sx + 0.15, DT + 0.06, sz + 1.85));   // a skillet
    g.beam('fuIron', V(sx + 0.15, DT + 0.1, sz + 1.45), V(sx + 0.15, DT + 0.16, sz + 0.55), 0.07, 0.04);
    g.addBuffer('sack', new THREE.SphereGeometry(0.62, 12, 9).scale(0.95, 0.8, 1.15), new THREE.Matrix4().makeTranslation(sx - 0.8, DT + 0.48, sz + 0.2));
    g.addBuffer('sack', new THREE.SphereGeometry(0.55, 12, 9).scale(1.25, 0.65, 0.85), new THREE.Matrix4().makeTranslation(sx - 0.75, DT + 0.36, sz + 1.55));
    g.addBuffer('fuOak', new THREE.CylinderGeometry(0.3, 0.34, 0.85, 12), new THREE.Matrix4().makeTranslation(sx + 0.15, DT + 0.43, sz + 0.45));
    for (const y of [0.15, 0.7]) g.addBuffer('fuIron', new THREE.CylinderGeometry(0.34, 0.34, 0.06, 12), new THREE.Matrix4().makeTranslation(sx + 0.15, DT + y, sz + 0.45));
    // a light dusting of snow shaken off the branches on the way: on the rolled bed, the sacks, the rails' ends
    g.addBuffer('snow', new THREE.CylinderGeometry(0.66, 0.66, 2.7, 14, 1, true, Math.PI / 2 - 0.75, 1.5).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(sx, DT + 0.62, sz - 2.45));
    g.addBuffer('snow', new THREE.SphereGeometry(0.4, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.25, 1.1), new THREE.Matrix4().makeTranslation(sx - 0.8, DT + 0.9, sz + 0.2));
    for (const z of [sz - 3.3, sz + 2.2]) g.box('snow', [sx - 1.55, DT, z], [sx + 1.55, DT + 0.06, z + 0.12]);
    // shrubs bent down across the way to the door (WILLIAMS: "the shrubs and vines were weighed down and tangled across
    // the narrow paths", "the entrance was closed against them by the bending shrubs"): clumps of thin stems arching
    // over under the snow, their tips near the ground, with twigs and lumps of snow along their backs
    for (const [x, z, a] of [[-3.6, 10.6, 0.5], [0.5, 10.9, -0.6], [-1.6, 12.0, 0.1]]) {
      for (let k = 0; k < 9; k++) {
        const ang = a + (k - 4) * 0.22 + (rand() - 0.5) * 0.2, L = 2.6 + rand() * 1.4, Hh = 1.6 + rand() * 0.9;
        const dx = Math.sin(ang), dz = -Math.cos(ang), bx = x + (rand() - 0.5) * 0.5, bz = z + (rand() - 0.5) * 0.5;
        // up steeply from the root, over, and down until the tip nearly touches the snow
        const pt = (t) => V(bx + dx * L * Math.pow(t, 0.8), D.grade + 0.05 + Hh * Math.sin(Math.PI * t) * (1 - 0.25 * t), bz + dz * L * Math.pow(t, 0.8));
        let prev = pt(0);
        for (let i = 1; i <= 7; i++) {
          const q = pt(i / 7), r = 0.07 - i * 0.007;
          g.beam('pole', prev, q, r, r);
          if (i === 2 || i === 4 || i === 6) {                            // twigs
            const tw = q.clone().add(V(dz * (rand() - 0.5) * 0.8, 0.1 + rand() * 0.25, -dx * (rand() - 0.5) * 0.8));
            g.beam('pole', q, tw, 0.022, 0.022);
          }
          // snow lying along the stem's back over the bend
          if (i >= 2 && i <= 6) g.beam('snow', prev.clone().add(V(0, r + 0.05, 0)), q.clone().add(V(0, r + 0.05, 0)), 0.13 - Math.abs(i - 4) * 0.02, 0.07);
          prev = q;
        }
      }
    }
  }
  // ---------------- December 1806, that evening (WILLIAMS p. 75)
  const fy0 = D.floor.evening, fyW = D.floor.winter;
  {
    const g = geo('evening'), fy = fy0;
    // the bed: three stout logs laid as sleepers in the north-west corner, clapboards across them, the bed on top
    for (const z of [-7.15, -5.5, -3.85]) g.addBuffer('pole', new THREE.CylinderGeometry(0.36, 0.38, 6.0, 10).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(XI0 + 3.1, fy + 0.36, z));
    for (let x = XI0 + 0.1; x < XI0 + 6.0; x += 0.55) g.box('doorOld', [x, fy + 0.72, ZI0 + 0.1], [x + 0.5, fy + 0.8, -3.4]);
    g.box('tick', [XI0 + 0.3, fy + 0.8, ZI0 + 0.3], [XI0 + 5.8, fy + 1.35, -3.6]);
    g.box('fuCoverlet', [XI0 + 0.2, fy + 1.35, ZI0 + 0.2], [XI0 + 5.9, fy + 1.48, -3.5]);
    g.addBuffer('fuLinen', new THREE.SphereGeometry(0.5, 10, 8).scale(1.4, 0.35, 0.8), new THREE.Matrix4().makeTranslation(XI0 + 0.9, fy + 1.55, -5.6));
    // "a spare coverlet or two was hung against the wall to turn the cold wind"
    g.box('fuCoverlet', [XI0 + 0.4, fy + 1.4, ZI0 + 0.02], [XI0 + 5.6, fy + 5.6, ZI0 + 0.09]);
    g.box('quiltRed', [XI0 + 0.02, fy + 1.4, ZI0 + 0.3], [XI0 + 0.09, fy + 5.2, -3.2]);
    for (const x of [XI0 + 0.4, XI0 + 5.6]) g.box('pole', [x - 0.05, fy + 5.55, ZI0], [x + 0.05, fy + 5.65, ZI0 + 0.2]);
    commonHearth(g, fy);
    g.beam('fuOak', V(-3.4, fy + 0.1, ZI1 - 0.2), V(-3.25, fy + 3.0, ZI1 - 0.12), 0.12, 0.12);              // his ax by the door
    g.box('fuIron', [-3.3, fy + 0.05, ZI1 - 0.25], [-3.18, fy + 0.6, ZI1 - 0.05]);
  }
  // ---------------- that winter: the forked dogwood bedstead (WILLIAMS p. 76), the tools of the work (pp. 75-76)
  {
    const g = geo('winter'), fy = fyW, px = D.joist.xs[2], pz = -3.2, ry = fy + 1.75;
    // the post: a young dogwood, forked at the height of the bed, let into the floor and fastened to the joist above
    g.beam('dogwood', V(px, fy - 0.3, pz), V(px + 0.04, D.joist.bottom, pz - 0.03), 0.3, 0.3);
    g.beam('dogwood', V(px + 0.03, ry - 0.5, pz), V(px + 0.4, ry + 0.35, pz + 0.18), 0.18, 0.18);       // the fork
    // two hickory poles for rails, resting in the fork and in the crevices of the logs of each wall
    g.beam('hickory', V(px + 0.1, ry, pz), V(XI0 - 0.25, ry, pz), 0.24, 0.24);
    g.beam('hickory', V(px, ry, pz - 0.1), V(px, ry, ZI0 - 0.25), 0.24, 0.24);
    // peeled hickory rods laid close for slats, strips of linden bark over them, the bed and its covering
    for (let x = XI0 + 0.15; x < px - 0.1; x += 0.3) g.beam('hickory', V(x, ry + 0.16, pz + 0.05), V(x, ry + 0.16, ZI0 - 0.2), 0.09, 0.08);
    for (let x = XI0 + 0.2; x < px - 0.2; x += 0.55) g.box('linden', [x, ry + 0.2, ZI0 + 0.05], [x + 0.5, ry + 0.24, pz - 0.05]);
    g.box('tick', [XI0 + 0.2, ry + 0.24, ZI0 + 0.15], [px - 0.15, ry + 0.75, pz - 0.15]);
    g.box('fuCoverlet', [XI0 + 0.1, ry + 0.4, ZI0 + 0.1], [px + 0.05, ry + 0.88, pz + 0.2]);
    g.box('fuCoverlet', [px - 0.05, ry - 0.9, ZI0 + 0.5], [px + 0.06, ry + 0.75, pz + 0.15]);
    g.addBuffer('fuLinen', new THREE.SphereGeometry(0.5, 10, 8).scale(1.4, 0.35, 0.8), new THREE.Matrix4().makeTranslation(XI0 + 0.9, ry + 1.0, -5.5));
    commonHearth(g, fy);
    // by the door: the ax, the adze that smoothed the puncheons, the auger that let in the bedpost, a wedge and maul
    g.beam('fuOak', V(-3.4, fy + 0.1, ZI1 - 0.2), V(-3.25, fy + 3.0, ZI1 - 0.12), 0.12, 0.12);
    g.box('fuIron', [-3.3, fy + 0.05, ZI1 - 0.25], [-3.18, fy + 0.6, ZI1 - 0.05]);
    g.beam('fuOak', V(-4.1, fy + 0.1, ZI1 - 0.25), V(-4.0, fy + 2.4, ZI1 - 0.1), 0.11, 0.11);
    g.box('fuIron', [-4.35, fy + 0.02, ZI1 - 0.35], [-3.95, fy + 0.12, ZI1 - 0.2]);
    g.beam('fuOak', V(-4.8, fy + 0.05, ZI1 - 0.2), V(-4.75, fy + 2.0, ZI1 - 0.1), 0.06, 0.06);
    g.beam('fuOak', V(-5.25, fy + 2.0, ZI1 - 0.15), V(-4.25, fy + 2.0, ZI1 - 0.15), 0.12, 0.12);
    g.addBuffer('fuOak', new THREE.CylinderGeometry(0.32, 0.32, 0.9, 10), new THREE.Matrix4().makeTranslation(-5.8, fy + 0.45, ZI1 - 0.5));
    g.box('fuIron', [-5.5, fy, ZI1 - 0.9], [-5.2, fy + 0.25, ZI1 - 0.6]);
  }

  // ---------------- autumn 1814: the room empty, the household in the farm wagon before the door (WILLIAMS p. 99)
  // A farm wagon of the period (GUESS): a box bed on two axles, the rear wheels larger, the tongue down on the ground
  // (no team is shown); it stands east of the door, before the window, its tongue toward the way out of the hollow.
  {
    const g = geo('farm'), y0 = D.grade, wx = 9, wz = 24, tr = 2.35;
    const wheel = (cx, r) => {
      for (const s of [-1, 1]) {
        const cz = wz + s * tr, cy = y0 + r;
        const at3 = new THREE.Matrix4().makeTranslation(cx, cy, cz);
        g.addBuffer('fuIron', new THREE.TorusGeometry(r - 0.05, 0.08, 6, 30), at3);                    // the iron tire
        g.addBuffer('timberOld', new THREE.TorusGeometry(r - 0.2, 0.13, 6, 30).scale(1, 1, 1.25), at3);   // the felloes
        g.addBuffer('timberOld', new THREE.CylinderGeometry(0.32, 0.36, 0.95, 12).rotateX(Math.PI / 2), at3);   // the hub
        for (let k = 0; k < 12; k++) {
          const a = k * Math.PI / 6, c = Math.cos(a), sn = Math.sin(a);
          g.beam('timberOld', V(cx + c * 0.3, cy + sn * 0.3, cz), V(cx + c * (r - 0.3), cy + sn * (r - 0.3), cz), 0.13, 0.09);
        }
      }
      g.beam('timberOld', V(cx, y0 + r, wz - tr), V(cx, y0 + r, wz + tr), 0.36, 0.36);                // the axle
    };
    const xr = wx + 3.2, xf = wx - 3.4, rr = 2.15, rf = 1.75;
    wheel(xr, rr); wheel(xf, rf);
    const yb = y0 + rr + 0.55;                                       // the bed's floor, on bolsters over the axles
    for (const [x, r] of [[xr, rr], [xf, rf]]) g.box('timberOld', [x - 0.25, y0 + r + 0.18, wz - 2.0], [x + 0.25, yb, wz + 2.0]);
    g.beam('timberOld', V(xf, y0 + rf + 0.1, wz), V(xr + 1.0, y0 + rr + 0.1, wz), 0.3, 0.3);            // the reach
    g.box('timberOld', [wx - 5.6, yb, wz - 1.7], [wx + 5.6, yb + 0.12, wz + 1.7]);                       // the floor
    for (const s of [-1, 1]) g.box('doorOld', [wx - 5.6, yb, wz + s * 1.7 - 0.06], [wx + 5.6, yb + 1.5, wz + s * 1.7 + 0.06]);   // sides
    for (const x of [wx - 5.6, wx + 5.5]) g.box('doorOld', [x, yb, wz - 1.7], [x + 0.1, yb + 1.5, wz + 1.7]);                 // ends
    for (const x of [wx - 4.5, wx - 1.5, wx + 1.5, wx + 4.5]) for (const s of [-1, 1]) g.box('fuIron', [x - 0.05, yb, wz + s * 1.78 - 0.03], [x + 0.05, yb + 1.5, wz + s * 1.78 + 0.03]);   // stakes
    // the tongue and its hounds, the tongue's end down on the ground
    g.beam('timberOld', V(xf, y0 + rf - 0.1, wz), V(wx - 14.5, y0 + 0.2, wz), 0.3, 0.26);
    for (const s of [-1, 1]) g.beam('timberOld', V(xf + 0.6, y0 + rf - 0.05, wz + s * 1.3), V(xf - 2.6, y0 + rf - 0.45, wz), 0.18, 0.16);
    // the load (GUESS): the bed and bedding, a chest, a barrel, sacks of provisions, the pots
    const yl = yb + 0.12;
    g.addBuffer('tick', new THREE.CylinderGeometry(0.72, 0.72, 3.2, 14).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(wx + 3.9, yl + 0.72, wz));
    g.addBuffer('fuCoverlet', new THREE.CylinderGeometry(0.5, 0.5, 3.0, 12).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(wx + 2.4, yl + 0.5, wz - 0.6));
    g.addBuffer('quiltRed', new THREE.CylinderGeometry(0.42, 0.42, 2.6, 12).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(wx + 3.2, yl + 1.65, wz + 0.2));
    g.box('fuWalnut', [wx - 1.4, yl, wz - 1.55], [wx + 1.4, yl + 1.7, wz + 0.05]);                      // a chest
    for (const x of [wx - 0.9, wx + 0.9]) g.box('fuIron', [x - 0.08, yl, wz - 1.6], [x + 0.08, yl + 1.74, wz + 0.1]);
    g.addBuffer('fuOak', new THREE.CylinderGeometry(0.72, 0.72, 2.3, 14), new THREE.Matrix4().makeTranslation(wx - 3.3, yl + 1.15, wz + 0.7));   // a barrel
    for (const y of [0.3, 1.15, 2.0]) g.addBuffer('fuIron', new THREE.CylinderGeometry(0.75, 0.75, 0.1, 14, 1, true), new THREE.Matrix4().makeTranslation(wx - 3.3, yl + y, wz + 0.7));
    for (const [x, z, s] of [[-3.8, -0.8, 0.75], [-4.6, 0.4, 0.6], [-2.4, -0.9, 0.65], [0.3, 1.0, 0.6]]) {
      g.addBuffer('sack', new THREE.SphereGeometry(s, 12, 9).scale(1, 0.75, 0.85), new THREE.Matrix4().makeTranslation(wx + x, yl + s * 0.7, wz + z));
    }
    misc.pot(at(g, wx + 0.9, yl, wz + 1.0, 's'), { r: 0.5 });
    misc.pot(at(g, wx - 0.6, yl + 1.7, wz - 0.8, 's'), { r: 0.36 });
    // the dinner-table (WILLIAMS p. 88: "He laid the open Bible by his side on the dinner-table"), turned over on top of
    // the load, its legs in the air (that it went with them, and its form, GUESS)
    {
      const ty = yl + 2.38, tx0 = wx - 4.3, tx1 = wx + 0.7, tz0 = wz - 1.35, tz1 = wz + 1.35;
      g.box('fuOak', [tx0, ty, tz0], [tx1, ty + 0.12, tz1]);                                        // the top, face down
      for (const [lx, lz] of [[tx0 + 0.35, tz0 + 0.3], [tx1 - 0.35, tz0 + 0.3], [tx0 + 0.35, tz1 - 0.3], [tx1 - 0.35, tz1 - 0.3]]) {
        g.box('fuOak', [lx - 0.1, ty + 0.12, lz - 0.1], [lx + 0.1, ty + 2.45, lz + 0.1]);            // the legs, upward
      }
      for (const z of [tz0 + 0.3, tz1 - 0.3]) g.box('fuOak', [tx0 + 0.35, ty + 0.12, z - 0.05], [tx1 - 0.35, ty + 0.5, z + 0.05]);   // the aprons
    }
    g.beam('fuOak', V(wx + 5.3, yl + 0.4, wz - 1.4), V(wx + 1.6, yl + 2.6, wz - 1.3), 0.12, 0.12);        // his ax, in the corner
    g.box('fuIron', [wx + 1.35, yl + 2.45, wz - 1.42], [wx + 1.9, yl + 2.95, wz - 1.18]);
  }

  // the great log before the hearth, the pots and provisions (evening and winter)
  function commonHearth(g, fy) {
    g.addBuffer('pole', new THREE.CylinderGeometry(0.62, 0.66, 6.2, 12).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(6.2, fy + 0.62, 0.2));
    for (const s of [-1, 1]) g.addBuffer('end', new THREE.CircleGeometry(0.62, 12).rotateY(s > 0 ? 0 : Math.PI), new THREE.Matrix4().makeTranslation(6.2, fy + 0.62, 0.2 + s * 3.11));
    misc.pot(at(g, XI1 - 0.75, fy, 2.0, 's'), { r: 0.5 });
    misc.pot(at(g, XI1 - 0.75, fy, -2.1, 's'), { r: 0.38 });
    const sk = at(g, XI1 - 1.2, fy, 3.0, 'w');                         // a skillet
    sk.cyl('fuIron', 0.5, 0.52, 0.02, 0.2, 0, 0, 16).beam('fuIron', [0, 0.15, 0.5], [0, 0.2, 1.9], 0.1, 0.06);
    g.addBuffer('sack', new THREE.SphereGeometry(0.7, 12, 9).scale(1, 0.8, 0.8), new THREE.Matrix4().makeTranslation(XI1 - 1.2, fy + 0.5, ZI0 + 0.9));   // provisions, away from the fire
    g.addBuffer('sack', new THREE.SphereGeometry(0.55, 12, 9).scale(1, 0.75, 0.85), new THREE.Matrix4().makeTranslation(XI1 - 2.4, fy + 0.4, ZI0 + 0.8));
  }

  furnish2011(geo, D);
  furnish2026(geo);

  const meshesOf = {};
  for (const [k, g] of Object.entries(sets)) {
    if (g.empty) continue;
    const m = g.mesh(M, `furniture ${k}`);
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
    meshesOf[k] = m;
  }
  return {
    group,
    apply(period, on, loftShown) {
      for (const [k, m] of Object.entries(meshesOf)) m.visible = on && (k === period || (k === '2011' && period === '2026') || (k === '2011 loft' && loftShown));   // 2026: the room as in 2011, and the porch seat
    },
  };
}

// ------------------------------------------------------------------ the fire
// A heap of logs and faggots on the hearth, its flames and embers, and the firelight (a warm point light). In the
// stone fireplace (the chimney switch's stone) or in the clay-lined one of the stick chimney.
export function buildFire(M, { D, root }) {
  const group = new THREE.Group();
  group.name = 'fire';
  const g = new Geo(), f = new Geo(), rand = seeded(9);
  for (const [a, b, r] of [[[-0.6, 0.25, -1.3], [0.5, 0.3, 1.2], 0.32], [[0.4, 0.25, -1.2], [-0.5, 0.35, 1.3], 0.3], [[0.0, 0.62, -1.0], [-0.2, 0.7, 1.1], 0.26],
    [[0.6, 0.3, -0.5], [-0.3, 0.9, 0.2], 0.18], [[-0.5, 0.3, 0.6], [0.3, 0.95, -0.2], 0.16]]) g.beam('fireLog', V(...a), V(...b), 2 * r, 2 * r, { uvOff: [rand(), 0] });
  g.addBuffer('ember', new THREE.CircleGeometry(1.5, 20).rotateX(-Math.PI / 2).scale(0.8, 1, 1.15), new THREE.Matrix4().makeTranslation(0, 0.04, 0));
  g.addBuffer('ash', new THREE.CircleGeometry(1.5, 20).rotateX(-Math.PI / 2).scale(0.8, 1, 1.1), new THREE.Matrix4().makeTranslation(0, 0.02, 0));
  flameCards(f, 'flame', V(0, 0, 0), { n: 5, w: 2.6, h: 2.9, rand });                  // crossed cards of flame over the heap
  const logs = g.mesh(M, 'fire: logs and embers'), flames = f.mesh(M, 'fire: flames');
  flames.castShadow = flames.receiveShadow = false;
  flames.renderOrder = 3;
  group.add(logs, flames);
  const light = new THREE.PointLight(0xff9a48, 0, 40, 2);
  light.name = 'firelight';
  group.add(light);
  root.add(group);
  return {
    group,
    apply(lit, stick) {
      group.visible = lit;
      if (stick) group.position.set(D.L / 2 + 1.1, D.floor.arrive + 0.02, 0);
      else group.position.set(D.L / 2 + 0.75, 0.01, 0);
      light.position.set(-2.4, 2.3, 0);
      light.intensity = lit ? 75 : 0;
      group.scale.setScalar(stick ? 1.15 : 1);
    },
  };
}
