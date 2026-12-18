// Alexander Campbell's Study: the interactive viewer on /campbell-study.html.
// Outside: orbit the building (drag, scroll or pinch). Click the door, or "Step inside", to walk in through it.
// Inside: drag to look around, click the floor to walk there, scroll to zoom, Esc to step out.
// Captions, hotspots, presets and finish switches are read from the page (content/campbell-study.html).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeTextures } from './study-textures.js';
import { qualityTier, makeUpgrader, sceneMaterials, textureMemory, breakTiling } from '../models/textures.js';
import { treeMeshes, horizonWoods, skyDome, skyEnvironment, contactShadow, fullScreen, shareTouch } from '../models/kit.js';
import { stlBlob as stlFile, glbBlob as glbFile } from '../models/export.js';
import { buildStudy, canStand, D } from './study-model.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#cs-app');
const stage = $('#cs-stage');
const canvas = $('#cs-canvas');
const errors = [];
const noteError = (m) => { errors.push(m); document.documentElement.dataset.csErrors = errors.join(' | ').slice(0, 2000); };
window.addEventListener('error', (e) => noteError(String(e.message || e) + (e.filename ? ` (${e.filename.split('/').pop()}:${e.lineno})` : '')));
window.addEventListener('unhandledrejection', (e) => noteError('promise: ' + String(e.reason && (e.reason.stack || e.reason))));
window.__cs = { errors };

const EYE = 5.25;                                   // eye height inside, in feet
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------ renderer, scene
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false });
} catch (e) {
  $('#cs-loading').textContent = 'This 3D model needs WebGL, which this browser could not start. The drawing and photographs below describe the building.';
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1.6, 0.05, 2000);
const pmrem = new THREE.PMREMGenerator(renderer);
// light from all round: the sky outdoors, a lamplit room indoors (switched with the mode)
const ENV = { out: [skyEnvironment(pmrem, {}), 1.5], in: [pmrem.fromScene(new RoomEnvironment(), 0.04).texture, 0.55] };
[scene.environment, scene.environmentIntensity] = ENV.out;
const HORIZON = new THREE.Color(0xdfe7e6);
scene.fog = new THREE.Fog(HORIZON, 160, 520);
scene.add(skyDome(900, { top: 0x8fb6dc, horizon: HORIZON }));   // the sky, with clouds (kit.js)
const hemi = new THREE.HemisphereLight(0xe2ebf3, 0x5d5b3e, 0.85);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1dc, 2.7);
sun.position.set(24, 40, 28);
sun.target.position.set(0, 4, -3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 5, far: 140 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const inLights = [new THREE.PointLight(0xfff5e8, 32, 0, 2), new THREE.PointLight(0xfff0de, 9, 0, 2)];
inLights[0].position.set(0, 12.6, 0);
inLights[1].position.set(0, 5.6, -8.8);
for (const l of inLights) { l.visible = false; scene.add(l); }

// ------------------------------------------------------------------ the model
// Detail: 'high' on desktop-class screens, 'low' on phones and weak devices (?quality=low|high chooses). On 'high' the
// textures are redrawn larger with relief maps after the first frame, and the trees are finer (shared with the
// building models: tools/demo_assets/models/textures.js and kit.js).
const q = new URLSearchParams(location.search);
const KEEP = q.get('keep') === '1';                  // ?keep=1: redraw the textures before the first frame (screenshots)
const DEBUG = q.get('debug') === '1';
const QUALITY = qualityTier(renderer, q.get('quality'));
const T = makeTextures();
const model = buildStudy(T);
const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
for (const t of T.all()) t.anisotropy = ANISO;
scene.add(model.root);
const allMaterials = () => sceneMaterials(scene, model.materials || {});
const upgrader = makeUpgrader(T, { anisotropy: ANISO, materials: allMaterials,
  busy: () => !!flight || pointers.size > 0, changed: () => { needs = true; } });
{
  const geo = new THREE.CircleGeometry(420, 72);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));   // texture coordinates in feet
  const gm = model.materials.grass;
  if (gm.map) breakTiling(gm, { ftPerTile: 1 / gm.map.repeat.x });   // no tile repeat toward the horizon (textures.js)
  const ground = new THREE.Mesh(geo, gm);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = D.ground - 0.002;
  ground.receiveShadow = true;
  ground.name = 'ground plane';
  scene.add(ground);
  scene.add(horizonWoods({ r: 365, ground: D.ground, hills: 1.7, seed: 3 }));   // the hills round Bethany (kit.js)
}
// the ground darkened round the foot of the walls (kit.js): made after the first frame (before it with ?keep=1)
const addContactShadow = () => { const cs = contactShadow(renderer, model.root, { ground: D.ground }); if (cs) scene.add(cs); needs = true; };
scene.add(makeTrees());
const P = model.parts;
const doorMeshes = [];
P.door.traverse((o) => o.isMesh && doorMeshes.push(o));
const occluders = [P.shell, P.roof, P.ceiling, P.shelves, P.floor, P.books, P.glazed, ...doorMeshes].filter(Boolean);

// Scenery only: a ring of generic spruces and broad-leaved trees, as round the study in the 1979 photographs. Their kinds,
// sizes and places are not recorded; they stand 62 ft or more from the study so they never hide it. The random draws
// that place them are the ones the study has always used; the trees themselves come from the shared builder.
function makeTrees() {
  let s = 99;
  const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const trees = [];
  const N = 16;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + (rand() - 0.5) * 0.3;
    if (Math.abs(Math.sin(a) - 1) < 0.02) continue;
    const r = 62 + rand() * 45, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z > 40 && Math.abs(x) < 26) continue;                      // keep the view down the path to the south open
    if (rand() < 0.55) {                                           // spruce
      const h = 42 + rand() * 22, w = 9 + rand() * 4;
      trees.push({ kind: 'spruce', x, z, gy: D.ground, h, w, cones: Array.from({ length: 5 }, () => rand() * 3) });
    } else {                                                       // broad-leaved tree
      const h = 34 + rand() * 18, w = 11 + rand() * 5, blobs = [];
      for (let t = 0; t < 7; t++) {
        const rr = w * (0.45 + rand() * 0.35), an = rand() * Math.PI * 2, d = t ? w * 0.55 * rand() : 0;
        blobs.push({ rr, an, d, yk: 0.62 + rand() * 0.28, ry: rand() * 3 });
      }
      trees.push({ kind: 'broad', x, z, gy: D.ground, h, w, blobs });
    }
  }
  return treeMeshes(trees, { detail: QUALITY === 'high' ? 2 : 1, seed: 99 });
}

// ------------------------------------------------------------------ cameras and modes
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 13;
controls.maxDistance = 60;
controls.maxPolarAngle = 1.53;
controls.screenSpacePanning = true;
controls.addEventListener('change', () => { clampTarget(); needs = true; });
function clampTarget() {
  const t = controls.target;
  t.x = THREE.MathUtils.clamp(t.x, -16, 16); t.y = THREE.MathUtils.clamp(t.y, 0, 16); t.z = THREE.MathUtils.clamp(t.z, -22, 16);
}

let mode = 'out';                                  // 'out' (orbit) | 'in' (look around, walk)
let zoom = 1;                                      // inside: scroll or pinch narrows the view
// Field of view: 42 degrees outside, 58 inside; on a tall narrow screen it widens so the building still fits across.
function fitFov() {
  const base = mode === 'in' ? 58 * zoom : 42, a = camera.aspect;
  camera.fov = a < 1.2 ? Math.min(95, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(base) / 2) * 1.2 / a))) : base;
  camera.updateProjectionMatrix();
}
const look = { yaw: 0, pitch: 0, pos: V3(0, EYE, 3) };
function applyLook() {
  const cp = Math.cos(look.pitch);
  camera.position.copy(look.pos);
  camera.lookAt(look.pos.x - Math.sin(look.yaw) * cp, look.pos.y + Math.sin(look.pitch), look.pos.z - Math.cos(look.yaw) * cp);
}
function setMode(m) {
  mode = m;
  controls.enabled = m === 'out';
  for (const l of inLights) l.visible = m === 'in';
  renderer.toneMappingExposure = m === 'in' ? 1.2 : 1.0;
  [scene.environment, scene.environmentIntensity] = ENV[m === 'in' ? 'in' : 'out'];
  zoom = 1;
  fitFov();
  stage.dataset.mode = m;
  hint();
  syncTouch();
  syncGo();
  needs = true;
}
// The Go to button for where the camera is stays highlighted. viewName is the named view last chosen; once the visitor
// moves away from it (drags, walks, a point of interest), "Outside" or "Step inside" shows which side they are on.
let viewName = 'outside';
function syncGo() {
  $$('[data-go]').forEach((b) => {
    const g = b.dataset.go;
    if (g === 'reset') return;
    const on = viewName ? g === viewName : (g === 'outside' && mode === 'out') || (g === 'inside' && mode === 'in');
    b.setAttribute('aria-pressed', String(on));
  });
}
// Dragging (to turn or look), walking and the arrow keys leave a named view; zooming does not.
function leftView() {
  if (viewName === null) return;
  viewName = null;
  syncGo();
}

// views: { mode: 'out', pos, target } or { mode: 'in', pos, yaw, pitch }
const VIEWS = {
  outside: { mode: 'out', pos: V3(-22, 9.5, 31), target: V3(0, 6, -2.5) },
  inside: { mode: 'in', pos: V3(0, EYE, 3.2), yaw: 0, pitch: -0.06 },
  doorway: { mode: 'in', pos: V3(0, EYE + 0.1, 9.8), yaw: 0, pitch: 0.02 },
  cupola: { mode: 'in', pos: V3(0, 4.6, 1.8), yaw: 0, pitch: 1.12 },
  fireplace: { mode: 'in', pos: V3(0, 5.0, -3.4), yaw: 0, pitch: -0.1 },
  plan: { mode: 'out', pos: V3(0, 54, 0.4), target: V3(0, 0, -3.2), cut: true },
};
function parseView(s) {
  if (!s) return null;
  if (VIEWS[s]) return VIEWS[s];
  const [kind, a, b] = s.split(':');
  const n = (x) => (x || '').split(',').map(Number);
  if (kind === 'out') { const p = n(a), t = n(b); if (p.length === 3 && t.length === 3 && [...p, ...t].every(Number.isFinite)) return { mode: 'out', pos: V3(...p), target: V3(...t) }; }
  if (kind === 'in') { const p = n(a); if (p.length >= 2 && p.every(Number.isFinite)) return { mode: 'in', pos: V3(p[0], EYE, p[1]), yaw: THREE.MathUtils.degToRad(p[2] || 0), pitch: THREE.MathUtils.degToRad(p[3] || 0) }; }
  return null;
}
function viewString() {
  if (mode === 'out') {
    const f = (v) => [v.x, v.y, v.z].map((x) => +x.toFixed(2)).join(',');
    return `out:${f(camera.position)}:${f(controls.target)}`;
  }
  const d = (r) => +THREE.MathUtils.radToDeg(r).toFixed(1);
  return `in:${+look.pos.x.toFixed(2)},${+look.pos.z.toFixed(2)},${d(look.yaw)},${d(look.pitch)}`;
}

// ------------------------------------------------------------------ the door
let doorAngle = 0, doorTween = null;
const doorOpen = () => doorAngle > 1.0;
function swingDoor(to, done) {
  const from = doorAngle, t0 = performance.now(), dur = reduceMotion ? 0 : 800 * Math.abs(to - from) / 1.75;
  doorTween = (now) => {
    const k = dur ? Math.min(1, (now - t0) / dur) : 1;
    doorAngle = from + (to - from) * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
    P.door.rotation.y = doorAngle;
    if (k >= 1) { doorTween = null; done && done(); }
  };
}

// ------------------------------------------------------------------ flights (camera moves)
let flight = null;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
function lookTarget(v) {
  if (v.mode === 'out') return v.target.clone();
  const cp = Math.cos(v.pitch);
  return v.pos.clone().add(V3(-Math.sin(v.yaw) * cp, Math.sin(v.pitch), -Math.cos(v.yaw) * cp).multiplyScalar(6));
}
function currentTarget() {
  if (mode === 'out') return controls.target.clone();
  return lookTarget({ mode: 'in', pos: look.pos, yaw: look.yaw, pitch: look.pitch });
}
function flyTo(v, done) {
  if (!v) return;
  if (v.cut !== undefined) setToggle('cut', v.cut);
  const from = camera.position.clone(), t0 = currentTarget(), t1 = lookTarget(v);
  let pts = [from];
  const viaDoor = (v.mode === 'in') !== (mode === 'in') || (v.mode === 'in' && v.pos.z > 6 !== look.pos.z > 6 && mode === 'in');
  if (mode === 'out' && v.mode === 'out') {
    // orbit round the target so the move never passes through the building
    const s0 = new THREE.Spherical().setFromVector3(from.clone().sub(t0)), s1 = new THREE.Spherical().setFromVector3(v.pos.clone().sub(v.target));
    let dTheta = s1.theta - s0.theta;
    while (dTheta > Math.PI) dTheta -= 2 * Math.PI;
    while (dTheta < -Math.PI) dTheta += 2 * Math.PI;
    flight = { t0: performance.now(), dur: reduceMotion ? 0 : 1100 + 400 * Math.abs(dTheta), step: (k) => {
      const tg = t0.clone().lerp(v.target, k);
      const s = new THREE.Spherical(THREE.MathUtils.lerp(s0.radius, s1.radius, k), THREE.MathUtils.lerp(s0.phi, s1.phi, k), s0.theta + dTheta * k);
      camera.position.copy(tg).add(V3().setFromSpherical(s));
      camera.lookAt(tg);
    }, end: () => { controls.target.copy(v.target); camera.position.copy(v.pos); setMode('out'); controls.update(); done && done(); } };
    controls.enabled = false;
    return;
  }
  if (viaDoor) {
    const outsideSide = (p) => p.z > 6.5;
    if (mode === 'in') {                           // leaving: to the middle of the room, out through the door
      if (look.pos.z < -5) pts.push(V3(0, EYE, -1.5));
      if (!outsideSide(look.pos)) pts.push(V3(0, EYE, 4.2));
      pts.push(V3(0, EYE + 0.1, 10.5));
      if (v.mode === 'out' && v.pos.z < 4) pts.push(V3(Math.sign(v.pos.x || -1) * 24, 8, 12));
    } else {                                       // arriving: round to the front, in through the door
      if (from.z < 4) pts.push(V3(Math.sign(from.x || -1) * 24, 8, 12));
      pts.push(V3(0, EYE + 0.4, 17));
      if (!outsideSide(v.pos)) pts.push(V3(0, EYE + 0.1, 9.6), V3(0, EYE, 4.2));
      if (v.pos.z < -5) pts.push(V3(0, EYE, -1.5));
    }
  } else if (mode === 'in' && v.mode === 'in' && (look.pos.z < -5) !== (v.pos.z < -5)) {
    pts.push(V3(0, EYE, -3.5));
  }
  pts.push(v.pos.clone());
  pts = pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]) > 0.05);
  const curve = pts.length > 2 ? new THREE.CatmullRomCurve3(pts, false, 'centripetal') : new THREE.LineCurve3(pts[0], pts[pts.length - 1] || pts[0]);
  const L = pts.reduce((s, p, i) => s + (i ? p.distanceTo(pts[i - 1]) : 0), 0);
  const go = () => {
    controls.enabled = false;
    for (const l of inLights) l.visible = true;
    flight = { t0: performance.now(), dur: reduceMotion ? 0 : THREE.MathUtils.clamp(L / 13, 0.7, 3.2) * 1000, step: (k) => {
      camera.position.copy(L > 0.01 ? curve.getPointAt(k) : pts[0]);
      camera.lookAt(t0.clone().lerp(t1, Math.min(1, k * 1.25)));
    }, end: () => {
      if (v.mode === 'out') {
        controls.target.copy(v.target); camera.position.copy(v.pos); setMode('out'); controls.update();
        if (viaDoor) swingDoor(0);
      } else {
        look.pos.copy(v.pos); look.yaw = v.yaw; look.pitch = v.pitch; setMode('in'); applyLook();
      }
      done && done();
    } };
  };
  if (viaDoor && !doorOpen()) swingDoor(1.75, go); else go();
}
function step(now) {
  if (doorTween) { doorTween(now); needs = true; }
  if (flight) {
    const k = flight.dur ? Math.min(1, (now - flight.t0) / flight.dur) : 1;
    flight.step(ease(k));
    needs = true;
    if (k >= 1) { const f = flight; flight = null; f.end(); }
  }
}

// ------------------------------------------------------------------ inside: look and walk
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pick(ev, objects) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.intersectObjects(objects.filter((o) => o.visible), false)[0];
}
const marker = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
marker.rotation.x = -Math.PI / 2;
marker.visible = false;
marker.renderOrder = 3;
scene.add(marker);
function walkTo(x, z) {
  if (!canStand(x, z, doorOpen())) return false;
  const from = look.pos.clone(), to = V3(x, EYE, z), d = from.distanceTo(to);
  const via = (from.z < -5) !== (z < -5) ? [V3(0, EYE, -4)] : [];
  const pts = [from, ...via, to];
  const curve = pts.length > 2 ? new THREE.CatmullRomCurve3(pts) : new THREE.LineCurve3(from, to);
  flight = { t0: performance.now(), dur: reduceMotion ? 0 : THREE.MathUtils.clamp(d / 6, 0.35, 1.8) * 1000,
    step: (k) => { look.pos.copy(curve.getPointAt(k)); applyLook(); }, end: () => { look.pos.copy(to); applyLook(); } };
  return true;
}
const pointers = new Map();
let down = null, pinch0 = 0;
canvas.addEventListener('pointerdown', (e) => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); }
  if (mode === 'in') canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (p) {
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (down) down.moved += Math.abs(dx) + Math.abs(dy);
    // a finger on the page only scrolls it; two fingers turn the model there (shareTouch in kit.js)
    const turns = pointers.size === 1 ? !(e.pointerType === 'touch' && touch.shared()) : mode === 'out';
    if (down && down.moved > 6 && turns && !flight) leftView();
    if (mode === 'in' && !flight) {
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch0) { zoom = THREE.MathUtils.clamp(zoom * pinch0 / d, 0.45, 1.3); fitFov(); }
        pinch0 = d;
      } else {
        const k = 0.0045 * camera.fov / 58;
        look.yaw += dx * k;
        look.pitch = THREE.MathUtils.clamp(look.pitch + dy * k, -1.35, 1.45);
        applyLook();
      }
      needs = true;
    }
    return;
  }
  hover(e);
});
const endPointer = (e) => {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch0 = 0;
  if (down && e.type === 'pointerup' && down.moved < 7 && performance.now() - down.t < 600) click(e);
  if (!pointers.size) down = null;
};
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('pointerleave', () => { if (marker.visible) { marker.visible = false; needs = true; } });
canvas.addEventListener('wheel', (e) => {
  if (mode !== 'in') return;
  e.preventDefault();
  zoom = THREE.MathUtils.clamp(zoom + e.deltaY * 0.0006, 0.45, 1.3);
  fitFov();
  needs = true;
}, { passive: false });
function isDoorHit(hit) {
  if (!hit) return false;
  if (doorMeshes.includes(hit.object)) return true;
  const p = hit.point;
  return Math.abs(p.x) < D.door.half + 0.05 && p.y < D.door.apex && p.z > 5.6 && p.z < 7.3;
}
function click(e) {
  if (flight) return;
  if (mode === 'out') {
    const hit = pick(e, occluders);
    if (isDoorHit(hit)) { viewName = 'inside'; flyTo(VIEWS.inside); }
    return;
  }
  const hit = pick(e, [P.floor, ...occluders.filter((o) => o !== P.floor)]);
  if (!hit) return;
  if (hit.object === P.floor) { if (canStand(hit.point.x, hit.point.z, doorOpen())) leftView(); walkTo(hit.point.x, hit.point.z); needs = true; return; }
  if (isDoorHit(hit) && look.pos.z < 6) { viewName = 'outside'; flyTo(VIEWS.outside); }
}
let hoverAt = 0;
function hover(e) {
  if (flight || performance.now() - hoverAt < 50) return;
  hoverAt = performance.now();
  if (mode === 'out') {
    const hit = pick(e, occluders);
    const d = isDoorHit(hit);
    canvas.style.cursor = d ? 'pointer' : '';
    stage.classList.toggle('cs-door-hover', d);
    return;
  }
  const hit = pick(e, [P.floor, ...occluders.filter((o) => o !== P.floor)]);
  const ok = hit && hit.object === P.floor && canStand(hit.point.x, hit.point.z, doorOpen());
  canvas.style.cursor = ok ? 'pointer' : (hit && isDoorHit(hit) ? 'pointer' : '');
  marker.visible = !!ok;
  if (ok) marker.position.set(hit.point.x, 0.02, hit.point.z);
  needs = true;
}
// Keys (the model selected): outside, the arrows turn round the study and tilt, + and - zoom, Enter steps inside;
// inside, the arrows and W A S D walk and turn, Page Up and Down look up and down. Esc closes an open caption first,
// then steps outside, then leaves full screen. (As in tools/demo_assets/models/viewer.js.)
canvas.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !card.hidden) { e.preventDefault(); closeCard(); return; }
  if (e.key === 'Escape' && mode === 'in') { e.preventDefault(); viewName = 'outside'; flyTo(VIEWS.outside); return; }
  if (mode === 'out' && !flight) { orbitKey(e); return; }
  if (mode !== 'in' || flight) return;
  const fwd = V3(-Math.sin(look.yaw), 0, -Math.cos(look.yaw)), right = V3(Math.cos(look.yaw), 0, -Math.sin(look.yaw));
  let mv = null;
  switch (e.key) {
    case 'ArrowLeft': look.yaw += 0.08; break;
    case 'ArrowRight': look.yaw -= 0.08; break;
    case 'PageUp': look.pitch = Math.min(1.45, look.pitch + 0.08); break;
    case 'PageDown': look.pitch = Math.max(-1.35, look.pitch - 0.08); break;
    case 'ArrowUp': case 'w': case 'W': mv = fwd; break;
    case 'ArrowDown': case 's': case 'S': mv = fwd.negate(); break;
    case 'a': case 'A': mv = right.negate(); break;
    case 'd': case 'D': mv = right; break;
    default: return;
  }
  e.preventDefault();
  leftView();
  if (mv) {
    const nx = look.pos.x + mv.x * 0.5, nz = look.pos.z + mv.z * 0.5;
    if (canStand(nx, nz, doorOpen())) { look.pos.x = nx; look.pos.z = nz; }
  }
  applyLook();
  needs = true;
});

// ------------------------------------------------------------------ finishes, presets, toggles
const state = { exterior: 'painted', floor: 'wood', walls: 'paper', shelves: 'open', books: 'on', roof: 'red', cut: false, labels: true };
const FINISHES = ['exterior', 'floor', 'walls', 'shelves', 'books', 'roof'];
function setFinish(name, value) {
  state[name] = value;
  model.setFinish(name, value);
  if (QUALITY === 'high') upgrader.soon();
  $$(`[data-finish="${name}"] [data-value]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === value)));
  syncPresets();
  needs = true;
}
function presetValues(btn) {
  return Object.fromEntries((btn.dataset.set || '').split(';').filter(Boolean).map((kv) => kv.split('=').map((s) => s.trim())));
}
function syncPresets() {
  $$('[data-preset]').forEach((b) => {
    const v = presetValues(b);
    b.setAttribute('aria-pressed', String(Object.keys(v).length > 0 && Object.entries(v).every(([k, x]) => state[k] === x)));
  });
}
function setToggle(name, on) {
  state[name] = on;
  $$(`[data-toggle="${name}"]`).forEach((b) => b.setAttribute('aria-pressed', String(on)));
  if (name === 'cut') for (const p of [P.roof, P.roofGlass, P.ceiling]) if (p) p.visible = !on;
  if (name === 'labels') hotLayer.hidden = !on;
  needs = true;
}
// The controls sit under the viewer and the page can be scrolled past it: a button that changes what the model shows
// brings the viewer back into sight if most of it is off the screen.
function showStage() {
  if (full.on()) return;
  const r = stage.getBoundingClientRect(), seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
  if (seen < r.height * 0.6) stage.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
}
// Changing a finish the camera cannot see moves to where it can: outside walls and roof from outside (with the roof
// put back), inside finishes from inside, unless the roof is off and the room can be seen from above.
const viewOf = (id) => parseView($(`#cs-poi li[data-id="${id}"]`)?.dataset.view);
const FINISH_VIEWS = { walls: () => viewOf('wallpaper'), shelves: () => viewOf('shelves'), books: () => viewOf('shelves'),
  floor: () => parseView('in:0,4.6,0,-32') };
function revealFinish(name) {
  if (flight) return;
  if (name === 'exterior' || name === 'roof') {
    if (name === 'roof' && state.cut) setToggle('cut', false);
    if (mode === 'in') { closeCard(); viewName = 'outside'; flyTo(VIEWS.outside); }
    return;
  }
  if (mode === 'in' || state.cut) return;
  const v = FINISH_VIEWS[name] && FINISH_VIEWS[name]();
  if (v) { closeCard(); viewName = null; flyTo(v); }
}
$$('[data-finish] [data-value]').forEach((b) => b.addEventListener('click', () => {
  const name = b.closest('[data-finish]').dataset.finish;
  setFinish(name, b.dataset.value);
  revealFinish(name);
  showStage();
}));
$$('[data-preset]').forEach((b) => b.addEventListener('click', () => {
  for (const [k, v] of Object.entries(presetValues(b))) if (FINISHES.includes(k)) setFinish(k, v);
  showStage();
}));
$$('[data-toggle]').forEach((b) => b.addEventListener('click', () => {
  setToggle(b.dataset.toggle, !state[b.dataset.toggle]);
  // the roof back on over a plan view: Plan view is no longer what is shown
  if (b.dataset.toggle === 'cut' && !state.cut && viewName === 'plan') { viewName = null; syncGo(); }
  showStage();
}));
$$('[data-go]').forEach((b) => b.addEventListener('click', () => {
  const g = b.dataset.go;
  closeCard();
  showStage();
  if (g === 'reset') {
    setToggle('cut', false);
    viewName = 'outside';
    syncGo();
    flyTo(VIEWS.outside);
    return;
  }
  if (!VIEWS[g]) return;
  if (g !== 'plan' && state.cut && VIEWS[g].mode === 'in') setToggle('cut', false);
  viewName = g;
  syncGo();
  flyTo(VIEWS[g]);
  canvas.focus({ preventScroll: true });
}));

// ------------------------------------------------------------------ hotspots (from the list on the page)
const hotLayer = $('#cs-hotspots');
const card = $('#cs-card');
const hots = $$('#cs-poi li[data-pos]').map((li, i) => {
  const pos = V3(...li.dataset.pos.split(',').map(Number));
  const title = $('.cs-poi-go', li)?.textContent.trim() || li.dataset.id;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'cs-hot';
  btn.textContent = String(i + 1);
  btn.setAttribute('aria-label', `${i + 1}. ${title}`);
  btn.title = title;
  hotLayer.appendChild(btn);
  const h = { li, pos, title, btn, part: li.dataset.part || '', view: parseView(li.dataset.view), html: $('.cs-poi-text', li)?.innerHTML || '', n: i + 1, on: false };
  h.go = $('.cs-poi-go', li);
  h.go?.setAttribute('aria-pressed', 'false');
  const open = (fly) => {
    showCard(h);
    if (fly && h.view) {
      if (state.cut && h.view.mode === 'in') setToggle('cut', false);
      viewName = null;
      syncGo();
      flyTo(h.view);
    }
  };
  btn.addEventListener('click', () => open(true));
  h.go?.addEventListener('click', () => { showStage(); open(true); });
  return h;
});
function showCard(h) {
  card.hidden = false;
  $('.cs-card-title', card).textContent = `${h.n}. ${h.title}`;
  $('.cs-card-body', card).innerHTML = h.html;
  hots.forEach((x) => { x.btn.classList.toggle('active', x === h); x.go?.setAttribute('aria-pressed', String(x === h)); });
}
function closeCard() {
  card.hidden = true;
  hots.forEach((x) => { x.btn.classList.remove('active'); x.go?.setAttribute('aria-pressed', 'false'); });
}
$('.cs-card-close', card)?.addEventListener('click', closeCard);
card.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); closeCard(); canvas.focus({ preventScroll: true }); } });
function orbitKey(e) {
  const off = camera.position.clone().sub(controls.target), sph = new THREE.Spherical().setFromVector3(off);
  switch (e.key) {
    case 'ArrowLeft': sph.theta -= 0.1; break;
    case 'ArrowRight': sph.theta += 0.1; break;
    case 'ArrowUp': sph.phi -= 0.06; break;
    case 'ArrowDown': sph.phi += 0.06; break;
    case '+': case '=': sph.radius *= 0.9; break;
    case '-': case '_': sph.radius *= 1.1; break;
    case 'Enter': if (VIEWS.inside) { e.preventDefault(); viewName = 'inside'; syncGo(); flyTo(VIEWS.inside); } return;
    default: return;
  }
  e.preventDefault();
  sph.phi = THREE.MathUtils.clamp(sph.phi, 0.05, controls.maxPolarAngle);
  sph.radius = THREE.MathUtils.clamp(sph.radius, controls.minDistance, controls.maxDistance);
  camera.position.copy(controls.target).add(off.setFromSpherical(sph));
  controls.update();
  leftView();
  needs = true;
}
let occFrame = 0;
function placeHotspots() {
  if (!state.labels) return;
  const w = stage.clientWidth, h = stage.clientHeight;
  const checkOcc = occFrame++ % 3 === 0;
  for (const s of hots) {
    const v = s.pos.clone().project(camera);
    let vis = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && !(s.part === 'roof' && state.cut);
    if (vis && checkOcc) {
      const dir = s.pos.clone().sub(camera.position), dist = dir.length();
      ray.set(camera.position, dir.normalize());
      ray.far = dist;
      const hit = ray.intersectObjects(occluders.filter((o) => o.visible), false)[0];
      ray.far = Infinity;
      s.occ = !!(hit && hit.distance < dist - 0.35);
    }
    vis = vis && !s.occ;
    s.btn.hidden = !vis;
    if (vis) s.btn.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
  }
}

// ------------------------------------------------------------------ hint line, full screen, link, download
// The line under the model: for a mouse, a touch screen, or the keyboard (while the model has keyboard focus).
const touchOnly = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
let keyFocus = false;
function hint() {
  const el = $('#cs-hint');
  if (!el) return;
  const how = keyFocus ? 'keys' : touchOnly ? (mode === 'out' && !full.on() ? 'swipe' : 'touch') : 'mouse';
  el.textContent = {
    in: { mouse: 'Drag to look around · Click the floor to walk there · Scroll to zoom · Esc or “Outside” to step out',
      touch: 'Drag to look around · Tap the floor to walk there · Pinch to zoom · “Outside” to step out',
      keys: 'Arrow keys or W A S D to walk and turn · Page Up and Page Down to look up and down · Esc to step out' },
    out: { mouse: 'Drag to turn · Scroll or pinch to zoom · Right-drag to move · Click the door to step inside',
      touch: 'Drag to turn · Pinch to zoom · Drag with two fingers to move · Tap the door to step inside',
      swipe: 'Two fingers to turn and zoom · One finger scrolls the page · Tap the door to step inside',
      keys: 'Arrow keys to turn and tilt · + and − to zoom · Enter to step inside' },
  }[mode === 'in' ? 'in' : 'out'][how];
}
canvas.addEventListener('focus', () => { keyFocus = canvas.matches(':focus-visible'); hint(); });
canvas.addEventListener('blur', () => { keyFocus = false; hint(); });
canvas.addEventListener('pointerdown', () => { if (keyFocus) { keyFocus = false; hint(); } });
// Touch on the page: outside one finger scrolls the page and two fingers turn and zoom the model; in full screen, or
// inside, every drag moves the camera (shareTouch in kit.js, 2026-12-17; as in tools/demo_assets/models/viewer.js).
const touch = shareTouch(canvas, controls, stage, () => mode === 'out' && !full.on());
function syncTouch() { touch.sync(); }
const full = fullScreen(app, stage, { button: $('#cs-full'), onChange: () => { syncTouch(); hint(); needs = true; } });
$('#cs-link')?.addEventListener('click', async (e) => {
  const u = new URL(location.href);
  u.search = '';
  u.hash = '';
  u.searchParams.set('view', viewString());
  for (const k of FINISHES) u.searchParams.set(k, state[k]);
  if (state.cut) u.searchParams.set('cut', '1');
  if (!state.labels) u.searchParams.set('labels', '0');
  history.replaceState(null, '', u);
  const btn = e.currentTarget;
  btn.dataset.label ||= btn.textContent;             // pressed twice quickly: keep the real label, not "Link copied"
  try { await navigator.clipboard.writeText(u.href); btn.textContent = 'Link copied'; } catch { btn.textContent = 'Link is in the address bar'; }
  btn.classList.add('cs-done');
  clearTimeout(btn._reset);
  btn._reset = setTimeout(() => { btn.textContent = btn.dataset.label; btn.classList.remove('cs-done'); }, 2200);
});
function saveBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function downloadButton(sel, make) {
  $(sel)?.addEventListener('click', async (e) => {
    const btn = e.currentTarget, label = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Preparing…';
    try {
      await make();
      btn.textContent = label;
    } catch (err) {
      noteError('export: ' + err);
      btn.textContent = 'Download failed';
    }
    btn.disabled = false;
  });
}
// The files are made in export.js, shared with the building models. The print is at 1:50 (1 foot = 6.096 mm), so the study
// comes out about the size of a hand. What is shown goes in (roof off, books, glazed shelves); glass, the paths and the step
// are left out (too thin to print, or floating below the walls). The bottom of the walls sits at Z = 0.
const PRINT_SCALE = 50;
const stlBlob = (parts = null) => stlFile(model.root, { scale: PRINT_SCALE, header: 'Alexander Campbell Study, HABS WV-119, 1:50, millimetres', parts });
const glbBlob = () => glbFile(model.root);
downloadButton('#cs-download', async () => saveBlob(await glbBlob(), 'alexander-campbell-study.glb'));
downloadButton('#cs-stl', async () => {
  saveBlob(stlBlob(), state.cut ? 'alexander-campbell-study-1-50-open.stl' : 'alexander-campbell-study-1-50.stl');
});

// ------------------------------------------------------------------ size, loop, start
let needs = true;
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  fitFov();
  needs = true;
}
new ResizeObserver(resize).observe(stage);
let visible = true;
new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(stage);
let first = true;
function frame(now) {
  requestAnimationFrame(frame);
  tick(now);
}
function tick(now) {
  step(now);
  if (mode === 'out' && !flight && controls.update()) needs = true;
  if (!needs || !visible) return;
  needs = false;
  renderer.render(scene, camera);
  if (KEEP) needs = true;                            // ?keep=1: keep drawing (headless screenshots)
  placeHotspots();
  if (first) {
    first = false;
    $('#cs-loading')?.remove();
    document.documentElement.dataset.csReady = '1';
    if (!KEEP) setTimeout(addContactShadow, 60);
    if (QUALITY === 'high') upgrader.start();
  }
  if (DEBUG) document.documentElement.dataset.csTiming = `quality ${QUALITY}; refine ${upgrader.stats.refine} ms (longest step `
    + `${upgrader.stats.step} ms); textures ${textureMemory(allMaterials())} MB; tris ${renderer.info.render.triangles}`;
}

// initial state: finishes and view from the address (shared links), else the page's defaults
for (const k of FINISHES) {
  const btn = $(`[data-finish="${k}"] [data-value][aria-pressed="true"]`);
  setFinish(k, q.get(k) || (btn ? btn.dataset.value : state[k]));
}
setToggle('cut', q.get('cut') === '1');
setToggle('labels', q.get('labels') !== '0');
const startView = parseView(q.get('view')) || VIEWS.outside;
if (q.get('view')) viewName = VIEWS[q.get('view')] ? q.get('view') : null;
if (startView.mode === 'in') {
  doorAngle = 1.75; P.door.rotation.y = doorAngle;
  look.pos.copy(startView.pos); look.yaw = startView.yaw; look.pitch = startView.pitch;
  setMode('in'); applyLook();
} else {
  camera.position.copy(startView.pos); controls.target.copy(startView.target);
  setMode('out'); controls.update();
}
if (startView.cut) setToggle('cut', true);
if (q.get('door') === 'open') { doorAngle = 1.75; P.door.rotation.y = doorAngle; }
const poi = q.get('poi');
if (poi) { const h = hots.find((x) => x.li.dataset.id === poi); if (h) showCard(h); }
if (KEEP) addContactShadow();
if (KEEP && QUALITY === 'high') upgrader.all();
resize();
if (KEEP) tick(performance.now());                 // ?keep=1: draw at once, so a headless screenshot never catches a blank canvas
requestAnimationFrame(frame);
window.__cs = { errors, state, model, camera, flyTo, VIEWS, setFinish, setToggle, scene, renderer, tick, mode: () => mode, stlBlob, glbBlob };
