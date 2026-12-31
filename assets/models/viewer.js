// The shared interactive viewer for the code-built 3D building models (/3d/*.html), after the Alexander Campbell Study
// viewer (tools/demo_assets/study/study-viewer.js). Each page names its model in the import map as "model": a module that
// exports CONFIG (cameras, lights, views, file names) and build(T) (the meshes, doors, floors and finish switches).
// Outside: orbit (drag, scroll or pinch). Click a door, or "Step inside", to walk in through it.
// Inside: drag to look around, click a floor to walk there, scroll to zoom, Esc to step out.
// Captions, hotspots, presets and finish switches are read from the page (content/3d/<model>.html).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeTextures, qualityTier, makeUpgrader, sceneMaterials, textureMemory, breakTiling } from './textures.js';
import { makeTrees, horizonWoods, skyDome, skyEnvironment, contactShadow, fullScreen, shareTouch } from './kit.js';
import { accelerate } from './bvh.js';
import { stlBlob as stlFile, glbBlob as glbFile } from './export.js';
import { CONFIG as C0, build } from 'model';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#cs-app');
const stage = $('#cs-stage');
const canvas = $('#cs-canvas');
const errors = [];
const noteError = (m) => { errors.push(m); document.documentElement.dataset.csErrors = errors.join(' | ').slice(0, 2000); };
window.addEventListener('error', (e) => noteError(String(e.message || e) + (e.filename ? ` (${e.filename.split('/').pop()}:${e.lineno})` : '')
  + (e.error && e.error.stack ? ' ' + e.error.stack.split('\n').slice(1, 6).map((l) => l.trim().replace(/https?:\/\/[^ )]*\//g, '')).join(' < ') : '')));
window.addEventListener('unhandledrejection', (e) => noteError('promise: ' + String(e.reason && (e.reason.stack || e.reason))));
window.__cs = { errors };

const C = {
  eye: 5.25, ground: -0.5, fov: { out: 42, in: 60 }, exposure: { out: 1.0, in: 1.2 },
  sky: { top: 0x8fb6dc, horizon: 0xdfe7e6 }, fog: [180, 620],
  sun: { pos: [40, 60, 45], target: [0, 5, 0], box: 30, far: 220, mapSize: 2048, intensity: 2.7 },
  orbit: { min: 15, max: 90, polar: 1.53, box: [[-25, 0, -25], [25, 20, 25]], safe: 40, safeY: 10 },
  inLights: [], trees: { n: 16, rMin: 70, rMax: 115, seed: 99 }, stl: { scale: 50, header: 'model' }, file: 'model',
  cut: ['roof'], reveal: {}, hint: {},
  ...C0,
};
const EYE = C.eye;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const q = new URLSearchParams(location.search);
const DEBUG = q.get('debug') === '1';
const KEEP = q.get('keep') === '1';                  // ?keep=1: never stop drawing (headless screenshots of slow scenes)
const T0 = performance.now();
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const vec = (a) => (a instanceof THREE.Vector3 ? a.clone() : V3(a[0], a[1], a[2]));

// ------------------------------------------------------------------ renderer, scene
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false });
} catch (e) {
  $('#cs-loading').textContent = 'This 3D model needs WebGL, which this browser could not start. The drawings and photographs below describe the building.';
  throw e;
}
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); noteError('WebGL context lost'); });
canvas.addEventListener('webglcontextrestored', () => { noteError('WebGL context restored'); shadowsChanged(); needs = true; });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = C.exposure.out;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// The sun's shadows are drawn again only when something in the scene changes (a door, a switch, the mode, the light),
// not on every frame: the camera moving does not change them (2026-12-03). Anything that moves or shows a part calls
// shadowsChanged().
renderer.shadowMap.autoUpdate = false;
let shadowDirty = true;
const shadowsChanged = () => { shadowDirty = true; };
// the scene drawn to the screen: its shadows first if they changed (a flag of our own, since other drawing, such as the
// sky's light and the contact shadow, would use up three.js's)
function draw() {
  renderer.shadowMap.needsUpdate = shadowDirty;
  shadowDirty = false;
  renderer.render(scene, camera);
}

const scene = new THREE.Scene();
if (DEBUG && q.get('fov')) C.fov.out = +q.get('fov');                             // a wider picture, for tools/audit/3d/overlay3d.py
const camera = new THREE.PerspectiveCamera(C.fov.out, 1.6, 0.05, Math.max(2000, C.fog[1] * 3));
const pmrem = new THREE.PMREMGenerator(renderer);
// light from all round: the sky outdoors, a lamplit room indoors (switched with the mode)
const ENV = { out: [skyEnvironment(pmrem, { top: C.sky.top, horizon: C.sky.horizon }), C.envOut ?? 1.5], in: [pmrem.fromScene(new RoomEnvironment(), 0.04).texture, 0.55] };
[scene.environment, scene.environmentIntensity] = ENV.out;
const HORIZON = new THREE.Color(C.sky.horizon);
scene.fog = new THREE.Fog(HORIZON, C.fog[0], C.fog[1]);
// the sky's gradient, with soft fair-weather clouds (kit.js skyDome); C.clouds 0 (clear) to 1 (overcast), 0.45 by default
const SKY = skyDome(Math.max(900, C.fog[1] * 1.5), { top: C.sky.top, horizon: HORIZON, clouds: C.clouds });
scene.add(SKY);
const hemi = new THREE.HemisphereLight(0xe2ebf3, 0x5f5c4c, 0.85);   // the light thrown up from the grass: less green since 2026-12-13, when white eaves and ceilings seen from below looked olive (skyEnvironment too)
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1dc, C.sun.intensity);
sun.position.copy(vec(C.sun.pos));
sun.target.position.copy(vec(C.sun.target));
sun.castShadow = true;
sun.shadow.mapSize.set(C.sun.mapSize, C.sun.mapSize);
Object.assign(sun.shadow.camera, { left: -C.sun.box, right: C.sun.box, top: C.sun.box, bottom: -C.sun.box, near: 5, far: C.sun.far });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const inLights = C.inLights.map(([x, y, z, color, intensity, dist = 0]) => {
  const l = new THREE.PointLight(color, intensity, dist, 2);
  l.position.set(x, y, z);
  l.visible = false;
  scene.add(l);
  return l;
});

// ------------------------------------------------------------------ the model
// Detail: 'high' on desktop-class screens (sharper textures with relief, made after the first frame), 'low' on phones,
// tablets and small or weak devices (the plain textures). ?quality=low|high chooses.
const QUALITY = qualityTier(renderer, q.get('quality'));
const timing = { build: 0, first: 0, contact: 0, warm: 0 };
const T = makeTextures();
T.quality = QUALITY;                               // a model may keep finer carving for desktop-class screens (Old Main, 2026-12-02)
let tb = performance.now();
const model = build(T);
// A model may change the outdoor light with its switches (the cabin's evening is dusk): model.atmosphere(state) returns
// null for the usual daylight, or any of { top, horizon, fog (colours), cloudLight, sun: [x, y, z], sunColor,
// sunIntensity, hemi, env, exposure, envIn, exposureIn } (pass 5, 2026-11-23).
const LIGHT = { exposure: C.exposure.out, exposureIn: C.exposure.in };   // the exposures now in force (setMode)
function applyAtmosphere() {
  const a = { top: C.sky.top, horizon: C.sky.horizon, sun: C.sun.pos, sunColor: 0xfff1dc, sunIntensity: C.sun.intensity, hemi: 0.85,
    env: C.envOut ?? 1.5, exposure: C.exposure.out, envIn: 0.55, exposureIn: C.exposure.in, ...(model.atmosphere ? model.atmosphere(state) || {} : {}) };
  SKY.material.uniforms.top.value.set(a.top);
  SKY.material.uniforms.horizon.value.set(a.horizon);
  SKY.material.uniforms.cloudLight.value = a.cloudLight ?? 1;
  scene.fog.color.set(a.fog ?? a.horizon);
  sun.position.copy(vec(a.sun)); sun.color.set(a.sunColor); sun.intensity = a.sunIntensity;
  hemi.intensity = a.hemi;
  ENV.out[1] = a.env; ENV.in[1] = a.envIn;
  Object.assign(LIGHT, { exposure: a.exposure, exposureIn: a.exposureIn });
  // (called only from setFinish, once mode and needs exist)
  renderer.toneMappingExposure = mode === 'in' ? LIGHT.exposureIn : LIGHT.exposure;
  scene.environmentIntensity = ENV[mode === 'in' ? 'in' : 'out'][1];
  shadowsChanged();
  needs = true;
}
timing.build = Math.round(performance.now() - tb);
// Which surface is seen where two lie in one plane (the plaster's back on the brick's face, a carpet's edge on a step):
// CONFIG layers: { material: n }, the greater n the farther back, by a hair the eye cannot see. Without it they shimmer as
// the camera moves. tools/audit/3d/views3d.py finds them (FLICKER) (2026-12-14).
for (const [k, n] of Object.entries(C.layers || {})) {
  const m = model.materials[k];
  if (m) Object.assign(m, { polygonOffset: n !== 0, polygonOffsetFactor: 0, polygonOffsetUnits: 10 * n }); else noteError('layers: no material ' + k);
}
const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
for (const t of T.all()) t.anisotropy = ANISO;
scene.add(model.root);
// the ground's colour drifts slowly across the field, so its tile does not show toward the horizon (textures.js)
for (const m of [model.materials.grass, model.materials.ground]) if (m && m.map) breakTiling(m, { ftPerTile: 1 / m.map.repeat.x });
const groundY = typeof C.ground === 'number' ? C.ground : 0;
if (!model.noGroundPlane) {
  const geo = new THREE.CircleGeometry(Math.max(420, C.fog[1]), 72);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));   // texture coordinates in feet
  const ground = new THREE.Mesh(geo, model.materials.grass || new THREE.MeshStandardMaterial({ map: T.grass, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = groundY - 0.002;
  ground.receiveShadow = true;
  ground.name = 'ground plane';
  scene.add(ground);
}
// wooded hills at the edge of the field (kit.js), on the model's own ground where it has one; a model with its own far
// setting says horizon: false
if (C.trees && C.horizon !== false) {
  const hz = C.horizon || {};
  scene.add(horizonWoods({ r: hz.r ?? Math.min(C.fog[1] * 0.7, Math.max(420, C.fog[1]) - 40), ground: model.groundAt || groundY, hills: hz.hills ?? 1, seed: C.trees.seed || 1 }));
}
// the ground darkened round the foot of the walls (kit.js): made after the first frame (before it with ?keep=1)
// and again when a switch changes what stands on the ground (another period's house, a camp, a woodpile); the last few are
// kept, so switching back costs nothing (2026-12-14: the old house's shadow used to stay behind on the grass)
const contacts = new Map();
let contactTimer = 0, contactNow = null;
function addContactShadow() {                       // ?contact=0 leaves it out (comparisons)
  if (q.get('contact') === '0') return;
  const ids = [];
  model.root.traverse((o) => { if (o.isMesh && !o.material.transparent && shown(o)) ids.push(o.id); });
  const key = ids.join(',');
  if (contactNow === key) return;
  const t0 = performance.now();
  if (contactNow !== null && contacts.get(contactNow)) scene.remove(contacts.get(contactNow));
  let cs = contacts.get(key);
  if (cs === undefined) {
    cs = contactShadow(renderer, model.root, { ground: model.groundAt || groundY });
    timing.contact = Math.round(performance.now() - t0);
    if (contacts.size > 5) { const [k, old] = contacts.entries().next().value; contacts.delete(k); if (old) { old.material.alphaMap.dispose(); old.material.dispose(); old.geometry.dispose(); } }
  }
  contacts.delete(key); contacts.set(key, cs); contactNow = key;
  if (cs) { scene.add(cs); if (DEBUG) document.documentElement.dataset.csContact = cs.userData.stats; }
  shadowsChanged();
  needs = true;
}
function contactSoon() {                            // a moment after the last switch, and never during a flight
  if (contactNow === null) return;                  // not yet made at all
  clearTimeout(contactTimer);
  contactTimer = setTimeout(() => (flight ? contactSoon() : addContactShadow()), 150);
}
const P = model.parts;
const doors = (model.doors || []).map((d) => {
  const meshes = [];
  d.pivot.traverse((o) => o.isMesh && meshes.push(o));
  return { angle: 0, tween: null, open: 1.6, enabled: () => true, ...d, meshes };
});
const floors = model.floors || [];
const occluders = [];
model.root.traverse((o) => { if (o.isMesh && !(o.material && o.material.transparent) && !(Array.isArray(o.material) && o.material.every((m) => m.transparent))) occluders.push(o); });
// fast ray tests for the large meshes (bvh.js): the markers hidden behind walls, the door or floor under the pointer.
// Each mesh's hierarchy is made the first time a ray meets it.
for (const o of occluders) accelerate(o);

// ------------------------------------------------------------------ high detail: redraw textures, add relief
// After the first frame (all at once before it with ?keep=1, for screenshots); see makeUpgrader in textures.js.
const allMaterials = () => sceneMaterials(scene, model.materials || {});
const upgrader = makeUpgrader(T, { anisotropy: ANISO, materials: allMaterials,
  busy: () => !!flight || pointers.size > 0, changed: () => { shadowsChanged(); needs = true; }, finished: () => warmSoon() });
const refineSoon = () => { if (QUALITY === 'high') upgrader.soon(); };

// ------------------------------------------------------------------ cameras and modes
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = C.orbit.min;
controls.maxDistance = C.orbit.max;
controls.maxPolarAngle = C.orbit.polar;
// orbit.low (optional, feet above the ground): lets the camera come down to that height and look up, as someone in the street
// does at a steeple. Without it the camera stays level with what it looks at, or above (2026-12-12).
let freePolar = false;
const lowest = () => (freePolar ? Math.PI : C.orbit.low == null ? C.orbit.polar
  : Math.max(C.orbit.polar, Math.acos(THREE.MathUtils.clamp((C.ground + C.orbit.low - controls.target.y) / Math.max(1, camera.position.distanceTo(controls.target)), -0.9, 0.9))));
// A view may look up from lower than that (a door seen from the path): it is kept as given, and turning from it the camera
// may stay as low, but once it has risen it does not sink there again (2026-12-14: Old Concord's and Upper Spencer's
// views were lifted by as much as ten feet as they arrived).
let arrivedPolar = 0;
const orbitUpdate = () => {
  controls.maxPolarAngle = Math.max(lowest(), arrivedPolar);
  const moved = controls.update();
  arrivedPolar = Math.min(arrivedPolar, controls.getPolarAngle() + 1e-4);
  return moved;
};
function placeOut(v) {                              // the camera at an outside view
  controls.target.copy(v.target); camera.position.copy(v.pos);
  setMode('out', v.fov);
  const d = v.pos.clone().sub(v.target);
  arrivedPolar = Math.acos(THREE.MathUtils.clamp(d.y / (d.length() || 1), -1, 1)) + 1e-4;
  orbitUpdate();
}
controls.screenSpacePanning = true;
controls.addEventListener('change', () => { clampTarget(); needs = true; });
function clampTarget() {
  const t = controls.target, [lo, hi] = C.orbit.box;
  t.x = THREE.MathUtils.clamp(t.x, lo[0], hi[0]); t.y = THREE.MathUtils.clamp(t.y, lo[1], hi[1]); t.z = THREE.MathUtils.clamp(t.z, lo[2], hi[2]);
}

let mode = 'out';                                  // 'out' (orbit) | 'in' (look around, walk)
let zoom = 1;
let lens = null;                                   // a view may have a lens of its own (fov, degrees): an artist's narrow view from far off (the first Bethany College, 2026-12-14)
function fitFov() {
  const base = mode === 'in' ? C.fov.in * zoom : lens ?? C.fov.out, a = camera.aspect;
  camera.fov = a < 1.2 ? Math.min(95, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(base) / 2) * 1.2 / a))) : base;
  camera.near = mode === 'in' ? 0.05 : 0.5;        // outside, ten times the depth precision: thin things (a window on a wall) no longer flicker from far off (2026-12-13)
  camera.updateProjectionMatrix();
}
const look = { yaw: 0, pitch: 0, pos: V3(0, EYE, 0) };
function applyLook() {
  const cp = Math.cos(look.pitch);
  camera.position.copy(look.pos);
  camera.lookAt(look.pos.x - Math.sin(look.yaw) * cp, look.pos.y + Math.sin(look.pitch), look.pos.z - Math.cos(look.yaw) * cp);
}
// switch settings the inside needs (Wilmeth's church room belongs to the later period): set on the way in, so the buttons say so
// A model with more than one place to enter gives them as a function of the place (Wilmeth's shop belongs to both periods, 2026-12-14)
const insideNeeds = (p) => (typeof model.insideFinish === 'function' ? model.insideFinish(p) : model.insideFinish) || {};
function insideSwitches(p = look.pos) {
  for (const [k, x] of Object.entries(insideNeeds(p))) if (state[k] !== x) setFinish(k, x);
}
function setMode(m, fov = null) {
  mode = m; lens = fov;
  if (m === 'in') insideSwitches();
  controls.enabled = m === 'out';
  for (const l of inLights) l.visible = m === 'in';
  if (model.onMode) model.onMode(m);              // a model may hide its rooms from outside (Old Main, 2026-12-03)
  shadowsChanged();
  renderer.toneMappingExposure = m === 'in' ? LIGHT.exposureIn : LIGHT.exposure;
  [scene.environment, scene.environmentIntensity] = ENV[m === 'in' ? 'in' : 'out'];
  zoom = 1;
  fitFov();
  stage.dataset.mode = m;
  hint();
  syncTouch();
  syncGo();
  needs = true;
}
let viewName = 'outside';
function syncGo() {
  $$('[data-go]').forEach((b) => {
    const g = b.dataset.go;
    if (g === 'reset') return;
    const on = viewName ? g === viewName : (g === 'outside' && mode === 'out') || (g === 'inside' && mode === 'in');
    b.setAttribute('aria-pressed', String(on));
  });
}
function leftView() {
  if (viewName === null) return;
  viewName = null;
  syncGo();
}

// views: { mode: 'out', pos, target } or { mode: 'in', pos (eye), yaw, pitch }. In CONFIG positions are arrays, angles
// in degrees; an inside view's pos is [x, floorY, z] (the eye is EYE above it).
function normView(v) {
  if (!v) return null;
  if (v.mode === 'out') return { ...v, pos: vec(v.pos), target: vec(v.target) };
  const p = vec(v.pos);
  return { ...v, pos: V3(p.x, p.y + EYE, p.z), yaw: THREE.MathUtils.degToRad(v.yaw || 0), pitch: THREE.MathUtils.degToRad(v.pitch || 0) };
}
const VIEWS = Object.fromEntries(Object.entries(C.views).map(([k, v]) => [k, normView(v)]));
// a model may give a named view its own place for the period shown (model.viewFor(name): a view as in CONFIG, or null)
const namedView = (s) => { const own = model.viewFor && model.viewFor(s); return onFloor(own ? normView(own) : VIEWS[s]); };
// A view inside stands on the floor there is in the period shown (Horse Hollow's earth floor lies lower than its later ones)
function onFloor(v) {
  if (!v || v.mode !== 'in' || !model.canStand) return v;
  const y = v.pos.y - EYE, f = model.canStand(v.pos.x, v.pos.z, y, true);
  return typeof f === 'number' && Math.abs(f - y) > 0.02 && Math.abs(f - y) < 3 ? { ...v, pos: V3(v.pos.x, f + EYE, v.pos.z) } : v;
}
function parseView(s) {
  if (!s) return null;
  if (VIEWS[s]) return namedView(s);
  const [kind, a, b, c] = s.split(':');
  const n = (x) => (x || '').split(',').map(Number);
  if (kind === 'out') { const p = n(a), t = n(b); if (p.length === 3 && t.length === 3 && [...p, ...t].every(Number.isFinite)) return { mode: 'out', pos: V3(...p), target: V3(...t), ...(+c > 4 && +c < 90 ? { fov: +c } : {}) }; }
  if (kind === 'in') {
    const p = n(a);
    if (p.length >= 2 && p.every(Number.isFinite)) return onFloor({ mode: 'in', pos: V3(p[0], (p[4] || 0) + EYE, p[1]), yaw: THREE.MathUtils.degToRad(p[2] || 0), pitch: THREE.MathUtils.degToRad(p[3] || 0) });
  }
  return null;
}
function viewString() {
  if (mode === 'out') {
    const f = (v) => [v.x, v.y, v.z].map((x) => +x.toFixed(2)).join(',');
    return `out:${f(camera.position)}:${f(controls.target)}${lens ? ':' + lens : ''}`;
  }
  const d = (r) => +THREE.MathUtils.radToDeg(r).toFixed(1), lvl = +(look.pos.y - EYE).toFixed(2);
  return `in:${+look.pos.x.toFixed(2)},${+look.pos.z.toFixed(2)},${d(look.yaw)},${d(look.pitch)}${lvl ? ',' + lvl : ''}`;
}

// ------------------------------------------------------------------ doors
const doorOpen = (d) => d.angle > d.open * 0.6;
const anyDoorOpen = () => doors.some((d) => doorOpen(d));
function swingDoor(d, to, done) {
  const from = d.angle, t0 = performance.now(), dur = reduceMotion ? 0 : 800 * Math.abs(to - from) / 1.6;
  d.tween = (now) => {
    const k = dur ? Math.min(1, (now - t0) / dur) : 1;
    d.angle = from + (to - from) * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
    d.pivot.rotation.y = d.angle * (d.sign || 1);
    if (k >= 1) { d.tween = null; done && done(); }
  };
}
const setDoor = (d, a) => { d.angle = a; d.pivot.rotation.y = a * (d.sign || 1); shadowsChanged(); };
function doorOfHit(hit) {
  if (!hit) return null;
  return doors.find((d) => d.enabled() && (d.meshes.includes(hit.object) || (d.hit && d.hit(hit.point, camera.position)))) || null;
}
// The usable door nearest a point (outside: by the direction round the building; inside: by distance).
// level (an eye height): only doors whose inside is on that level or the nearest one (a cellar door is not the way
// into the rooms above it, nor out of them)
function nearestDoor(p, inside, level = null) {
  let live = doors.filter((d) => d.enabled() && d.route);
  if (!live.length) return null;
  if (level !== null) {
    const diff = (d) => Math.abs(vec(d.route.in).y + EYE - level), min = Math.min(...live.map(diff));
    live = live.filter((d) => diff(d) < min + 3.5);
  }
  const c = vec(C.center || [0, 0, 0]);
  let best = null, bd = Infinity;
  for (const d of live) {
    const o = vec(d.route.out), i = vec(d.route.in);
    const dist = inside ? p.distanceTo(i) : Math.abs(angleDiff(Math.atan2(p.z - c.z, p.x - c.x), Math.atan2(o.z - c.z, o.x - c.x)));
    if (dist < bd) { bd = dist; best = d; }
  }
  return best;
}
const angleDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
// Points round the building at a safe distance, from the direction of point a to that of point b (outside only).
function swingPoints(a, b) {
  const c = vec(C.center || [0, 0, 0]);
  const t0 = Math.atan2(a.z - c.z, a.x - c.x), t1 = Math.atan2(b.z - c.z, b.x - c.x), d = angleDiff(t0, t1);
  const steps = Math.floor(Math.abs(d) / 0.8), out = [];
  for (let i = 1; i <= steps; i++) {
    const t = t0 + d * i / (steps + 1);
    out.push(V3(c.x + Math.cos(t) * C.orbit.safe, C.orbit.safeY, c.z + Math.sin(t) * C.orbit.safe));
  }
  return out;
}
const eyeAt = (a, dy = 0) => { const p = vec(a); return V3(p.x, p.y + EYE + dy, p.z); };

// ------------------------------------------------------------------ flights (camera moves)
let flight = null;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
// A point along a path by arc length; falls back to the curve's own parameter where the arc-length lookup fails
// (it can give NaN where two samples of the curve coincide).
function pathAt(curve, k) {
  const t = curve.getUtoTmapping(Math.min(1, Math.max(0, k)));
  return curve.getPoint(Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : Math.min(1, Math.max(0, k)));
}
function lookTarget(v) {
  if (v.mode === 'out') return v.target.clone();
  const cp = Math.cos(v.pitch);
  return v.pos.clone().add(V3(-Math.sin(v.yaw) * cp, Math.sin(v.pitch), -Math.cos(v.yaw) * cp).multiplyScalar(6));
}
function currentTarget() {
  if (mode === 'out') return controls.target.clone();
  return lookTarget({ mode: 'in', pos: look.pos, yaw: look.yaw, pitch: look.pitch });
}
let usedDoor = null;
function flyTo(v, done) {
  if (!v) return;
  if (v.cut !== undefined) setToggle('cut', v.cut);
  const from = camera.position.clone(), t0 = currentTarget(), t1 = lookTarget(v);
  let pts = [from];
  if (mode === 'out' && v.mode === 'out') {
    const s0 = new THREE.Spherical().setFromVector3(from.clone().sub(t0)), s1 = new THREE.Spherical().setFromVector3(v.pos.clone().sub(v.target));
    const dTheta = angleDiff(s0.theta, s1.theta), f0 = lens ?? C.fov.out, f1 = v.fov ?? C.fov.out;
    flight = { t0: performance.now(), dur: reduceMotion ? 0 : 1100 + 400 * Math.abs(dTheta), step: (k) => {
      const tg = t0.clone().lerp(v.target, k);
      const s = new THREE.Spherical(THREE.MathUtils.lerp(s0.radius, s1.radius, k), THREE.MathUtils.lerp(s0.phi, s1.phi, k), s0.theta + dTheta * k);
      camera.position.copy(tg).add(V3().setFromSpherical(s));
      camera.lookAt(tg);
      if (f0 !== f1) { lens = THREE.MathUtils.lerp(f0, f1, k); fitFov(); }
    }, end: () => { placeOut(v); done && done(); } };
    controls.enabled = false;
    return;
  }
  let door = null;
  const via = (a, b) => (model.via ? model.via(a, b).map(vec) : []);
  if (mode === 'out' && v.mode === 'in') {                 // arriving: round to the door, in through it
    const want = v.door || (model.doorFor && model.doorFor(v.pos));
    door = want === false ? null : (want && doors.find((d) => d.id === want && d.enabled())) || nearestDoor(from, false, v.pos.y);     // doorFor may say false: no door leads there
    if (door) {
      // route.pre (optional): points walked through before the door, e.g. through an outer building's porch
      const pre = (door.route.pre || []).map((p) => eyeAt(p));
      const o = eyeAt(door.route.out, 0.3), m = eyeAt(door.route.mid), i = eyeAt(door.route.in);
      pts.push(...swingPoints(from, pre[0] || o), ...pre, o, m, i, ...via(i, v.pos));
    }
  } else if (mode === 'in' && v.mode === 'out') {          // leaving: to the door, out through it, round to the view
    door = model.doorFor && model.doorFor(look.pos) === false ? null : nearestDoor(look.pos, true, look.pos.y);
    if (door) {
      const post = (door.route.pre || []).map((p) => eyeAt(p)).reverse();
      const o = eyeAt(door.route.out, 0.3), m = eyeAt(door.route.mid), i = eyeAt(door.route.in);
      pts.push(...via(look.pos, i), i, m, o, ...post, ...swingPoints(post[post.length - 1] || o, v.pos));
    }
  } else {
    pts.push(...via(look.pos, v.pos));
  }
  pts.push(v.pos.clone());
  pts = pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]) > 0.05);
  const curve = pts.length > 2 ? new THREE.CatmullRomCurve3(pts, false, 'centripetal') : new THREE.LineCurve3(pts[0], pts[pts.length - 1] || pts[0]);
  const L = pts.reduce((s, p, i) => s + (i ? p.distanceTo(pts[i - 1]) : 0), 0);
  const go = () => {
    controls.enabled = false;
    for (const l of inLights) l.visible = true;
    if (model.onMode) model.onMode('in');
    if (v.mode === 'in') insideSwitches(v.pos);
    shadowsChanged();
    flight = { t0: performance.now(), dur: reduceMotion ? 0 : THREE.MathUtils.clamp(L / 14, 0.7, 3.6) * 1000, step: (k) => {
      camera.position.copy(L > 0.01 ? pathAt(curve, k) : pts[0]);
      camera.lookAt(t0.clone().lerp(t1, Math.min(1, k * 1.25)));
    }, end: () => {
      if (v.mode === 'out') {
        placeOut(v);
        if (door && door.closeAfter !== false) swingDoor(door, 0);
      } else {
        look.pos.copy(v.pos); look.yaw = v.yaw; look.pitch = v.pitch; setMode('in'); applyLook();
      }
      usedDoor = door || usedDoor;
      done && done();
    } };
  };
  if (door && !doorOpen(door)) swingDoor(door, door.open, go); else go();
}
function step(now) {
  for (const d of doors) if (d.tween) { d.tween(now); shadowsChanged(); needs = true; }
  if (flight) {
    const k = flight.dur ? THREE.MathUtils.clamp((now - flight.t0) / flight.dur, 0, 1) : 1;     // a late frame's clock can be before the start: cubed, that threw the camera miles off
    flight.step(ease(k));
    needs = true;
    if (k >= 1) { const f = flight; flight = null; f.end(); }
  }
}

// ------------------------------------------------------------------ inside: look and walk
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
function pick(ev, objects) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.intersectObjects(objects.filter(shown), false)[0];
}
const marker = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
marker.rotation.x = -Math.PI / 2;
marker.visible = false;
marker.renderOrder = 3;
scene.add(marker);
const standAt = (x, z, y) => model.canStand(x, z, y, anyDoorOpen());     // floor height there, or null
function floorHit(hit) {
  if (!hit || !floors.includes(hit.object)) return null;
  const y = standAt(hit.point.x, hit.point.z, hit.point.y);
  return y === null || y === undefined ? null : y;
}
function walkTo(x, z, y) {
  const from = look.pos.clone(), to = V3(x, y + EYE, z), d = from.distanceTo(to);
  const pts = [from, ...(model.via ? model.via(from, to).map(vec) : []), to];
  const curve = pts.length > 2 ? new THREE.CatmullRomCurve3(pts) : new THREE.LineCurve3(from, to);
  flight = { t0: performance.now(), dur: reduceMotion ? 0 : THREE.MathUtils.clamp(d / 6, 0.35, 2.2) * 1000,
    step: (k) => { look.pos.copy(pathAt(curve, k)); applyLook(); }, end: () => { look.pos.copy(to); applyLook(); } };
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
function click(e) {
  if (flight) return;
  if (mode === 'out') {
    const d = doorOfHit(pick(e, occluders));
    if (d && d.route) { viewName = d.view || 'inside'; syncGo(); flyTo({ ...namedView(viewName), door: d.id }); }     // d.view: the place this door leads to
    return;
  }
  const hit = pick(e, occluders);
  const y = floorHit(hit);
  if (y !== null) { leftView(); walkTo(hit.point.x, hit.point.z, y); needs = true; return; }
  const d = doorOfHit(hit);
  if (d && d.route) { viewName = d.outside || 'outside'; syncGo(); flyTo(namedView(viewName)); }
}
let hoverAt = 0;
function hover(e) {
  if (flight || performance.now() - hoverAt < 50) return;
  hoverAt = performance.now();
  const hit = pick(e, occluders);
  if (mode === 'out') {
    const d = !!doorOfHit(hit);
    canvas.style.cursor = d ? 'pointer' : '';
    stage.classList.toggle('cs-door-hover', d);
    return;
  }
  const y = floorHit(hit);
  canvas.style.cursor = y !== null || doorOfHit(hit) ? 'pointer' : '';
  marker.visible = y !== null;
  if (y !== null) marker.position.set(hit.point.x, y + 0.03, hit.point.z);
  needs = true;
}
// Keys (the model selected): outside, the arrows turn round the building and tilt, + and - zoom, Enter steps inside;
// inside, the arrows and W A S D walk and turn, Page Up and Down look up and down. Esc closes an open caption first,
// then steps outside, then leaves full screen (fullScreen in kit.js, unless the key was used here).
canvas.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !card.hidden) { e.preventDefault(); closeCard(); return; }
  if (e.key === 'Escape' && mode === 'in') { e.preventDefault(); viewName = 'outside'; flyTo(namedView('outside')); return; }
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
    const nx = look.pos.x + mv.x * 0.6, nz = look.pos.z + mv.z * 0.6, y = standAt(nx, nz, look.pos.y - EYE);
    if (y !== null && y !== undefined && Math.abs(y - (look.pos.y - EYE)) < 0.8) { look.pos.x = nx; look.pos.z = nz; look.pos.y = y + EYE; }
  }
  applyLook();
  needs = true;
});

function orbitKey(e) {
  const off = camera.position.clone().sub(controls.target), sph = new THREE.Spherical().setFromVector3(off);
  switch (e.key) {
    case 'ArrowLeft': sph.theta -= 0.1; break;
    case 'ArrowRight': sph.theta += 0.1; break;
    case 'ArrowUp': sph.phi -= 0.06; break;
    case 'ArrowDown': sph.phi += 0.06; break;
    case '+': case '=': sph.radius *= 0.9; break;
    case '-': case '_': sph.radius *= 1.1; break;
    case 'Enter': if (VIEWS.inside) { e.preventDefault(); viewName = 'inside'; syncGo(); flyTo(namedView('inside')); } return;
    default: return;
  }
  e.preventDefault();
  sph.phi = THREE.MathUtils.clamp(sph.phi, 0.05, Math.max(lowest(), arrivedPolar));
  sph.radius = THREE.MathUtils.clamp(sph.radius, controls.minDistance, controls.maxDistance);
  camera.position.copy(controls.target).add(off.setFromSpherical(sph));
  orbitUpdate();
  leftView();
  needs = true;
}

// ------------------------------------------------------------------ finishes, presets, toggles
const FINISHES = $$('[data-finish]').map((f) => f.dataset.finish);
const state = { cut: false, labels: true };
// When a switch takes away the floor a visitor stands on (the gallery, a pulpit of another period), they come down to the
// floor now there, or back to the place "Step inside" goes, instead of hanging in the air (2026-12-12).
function keepFooting(change) {
  const y0 = mode === 'in' && !flight ? standAt(look.pos.x, look.pos.z, look.pos.y - EYE) : null;
  change();
  if (mode === 'in' && !flight && Object.entries(insideNeeds(look.pos)).some(([k, x]) => state[k] !== x)) {      // the room itself is gone: back outside
    closeCard(); viewName = 'outside'; syncGo(); flyTo(namedView('outside')); return;
  }
  if (y0 === null || y0 === undefined || mode !== 'in' || flight) return;
  const y1 = standAt(look.pos.x, look.pos.z, look.pos.y - EYE);
  if (y1 === y0) return;
  if (y1 === null || y1 === undefined) {
    const v = VIEWS.inside && namedView('inside');
    if (!v || v.mode !== 'in') return;
    closeCard(); viewName = 'inside'; syncGo();
    look.pos.copy(v.pos); look.yaw = v.yaw; look.pitch = v.pitch;
  } else look.pos.y = y1 + EYE;
  applyLook(); needs = true;
}
function setFinish(name, value) {
  state[name] = value;
  // a model may set other switches with this one (the Horse Hollow cabin's date sets its fire): it returns them
  const also = model.setFinish(name, value, state);
  applyAtmosphere();
  if (also && typeof also === 'object') for (const [k, v] of Object.entries(also)) {
    if (k === name || !FINISHES.includes(k)) continue;
    state[k] = v;
    $$(`[data-finish="${k}"] [data-value]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === v)));
  }
  refineSoon();
  shadowsChanged();
  contactSoon();
  $$(`[data-finish="${name}"] [data-value]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === value)));
  syncPresets();
  refreshHots();
  if (name === 'year') syncYears();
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
  if (name === 'cut') {
    for (const n of C.cut) if (P[n]) P[n].visible = !on;
    if (model.onCut) model.onCut(on, state);
    refineSoon();
  }
  if (name === 'labels') hotLayer.hidden = !on;
  refreshHots();
  shadowsChanged();
  needs = true;
}
function showStage() {
  if (full.on()) return;
  const r = stage.getBoundingClientRect(), seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
  if (seen < r.height * 0.6) stage.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
}
// A finish the camera cannot see: outside finishes are shown from outside (with the roof put back if the roof is the
// switch), inside ones from the view the model names, unless the roof is off and the room is seen from above.
function revealFinish(name, value) {
  if (flight) return;
  let r = C.reveal[name];
  if (typeof r === 'function') r = r(value, state);
  if (!r) return;
  if (r === 'out' || r === 'roof') {
    if (r === 'roof' && state.cut) setToggle('cut', false);
    if (mode === 'in') { closeCard(); viewName = 'outside'; flyTo(namedView('outside')); }
    return;
  }
  if (mode === 'in' || state.cut) return;
  const v = parseView(r);
  if (v) { closeCard(); viewName = VIEWS[r] ? r : null; syncGo(); flyTo(v); }
}
$$('[data-finish] [data-value]').forEach((b) => b.addEventListener('click', () => {
  const name = b.closest('[data-finish]').dataset.finish;
  keepFooting(() => setFinish(name, b.dataset.value));
  revealFinish(name, b.dataset.value);
  showStage();
}));
$$('[data-preset]').forEach((b) => b.addEventListener('click', () => {
  keepFooting(() => { for (const [k, v] of Object.entries(presetValues(b))) if (FINISHES.includes(k)) setFinish(k, v); });
  showStage();
}));
$$('[data-toggle]').forEach((b) => b.addEventListener('click', () => {
  setToggle(b.dataset.toggle, !state[b.dataset.toggle]);
  if (b.dataset.toggle === 'cut' && !state.cut && VIEWS[viewName]?.cut) { viewName = null; syncGo(); }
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
    flyTo(namedView('outside'));
    return;
  }
  if (!VIEWS[g]) return;
  // a view that is only there at one period names its preset (CONFIG views: preset), which is chosen first
  const need = namedView(g).preset, pre = need && $(`[data-preset="${CSS.escape(need)}"]`);
  if (pre && pre.getAttribute('aria-pressed') !== 'true') pre.click();
  if (!VIEWS[g].cut && state.cut && VIEWS[g].mode === 'in') setToggle('cut', false);
  viewName = g;
  syncGo();
  flyTo(namedView(g));
  // data-poi: the view also opens that point of interest's card (the camera stays at the view)
  const h = b.dataset.poi && hots.find((x) => x.li.dataset.id === b.dataset.poi);
  if (h) showCard(h);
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
  const h = { li, pos, title, btn, parts: (li.dataset.part || '').split(/\s+/).filter(Boolean), when: li.dataset.when || '',
    get view() { return parseView(li.dataset.view); }, html: $('.cs-poi-text', li)?.innerHTML || '', n: i + 1, on: true };
  h.go = $('.cs-poi-go', li);
  h.go?.setAttribute('aria-pressed', 'false');
  const open = (fly) => {
    if (fly) showIn(h);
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
  h.open = open;
  return h;
});
// <a data-poi="id"> anywhere in the page's words goes to that point of interest, as its button in the list does (Wilmeth's
// "Stop that!", 2026-12-16). Its href is the page with ?poi=id, so it works as an ordinary link too.
document.addEventListener('click', (e) => {
  // a card's link to a section below the model: full screen is left first, or nothing would be seen to happen
  const below = full.on() && e.target.closest?.('.cs-app a[href^="#"]');
  if (below) { $('.cs-exit-full').click(); setTimeout(() => $(below.getAttribute('href'))?.scrollIntoView(), 400); return; }
  const a = e.target.closest?.('a[data-poi]');
  const h = a && !e.ctrlKey && !e.metaKey && !e.shiftKey && hots.find((x) => x.li.dataset.id === a.dataset.poi);
  if (!h) return;
  e.preventDefault();
  showStage();
  h.open(true);
  canvas.focus({ preventScroll: true });
});
// The limits of the camera take in every view the page offers: a view whose aim lay outside orbit.box was pulled round to
// the box's edge as it arrived, and what it was to show slid out of the picture (Horse Hollow's log heaps, 2026-12-14).
{
  const [lo, hi] = C.orbit.box = C.orbit.box.map((v) => [...v]);
  for (const v of [...Object.keys(VIEWS).map((k) => namedView(k)), ...hots.map((h) => h.view)]) {
    if (!v || v.mode !== 'out') continue;
    v.target.toArray().forEach((x, i) => { lo[i] = Math.min(lo[i], x); hi[i] = Math.max(hi[i], x); });
    const d = v.pos.distanceTo(v.target);
    controls.maxDistance = Math.max(controls.maxDistance, d); controls.minDistance = Math.min(controls.minDistance, d);
  }
}
// the scenery's trees, made now that the views are known: none stands where a view looks from or across what it shows
// (Old Mulkey's "Twelve corners" looked out from inside a spruce, 2026-12-14). C.trees.clear: false keeps them all.
if (C.trees) {
  const clear = C.trees.clear === false ? [] : [...Object.keys(VIEWS).map((k) => namedView(k)), ...hots.map((h) => h.view)]
    .filter((v) => v && v.mode === 'out').map((v) => [v.pos, v.target]);
  scene.add(makeTrees({ ground: model.groundAt || groundY, ...C.trees, clear, detail: QUALITY === 'high' ? 2 : 1 }));
}
// ------------------------------------------------------------------ the years (AddRan College, 2026-12-22)
// A page with a switch named "year" (data-finish="year", its buttons in order of time, each <b>year</b> <span>name</span>) also has under the
// picture one text for each year (data-year-text). On a year's button, data-empty: nothing of the building stands in it, so there is nothing to print;
// data-poi: a year of one event, whose place is marked and its card opened.
const yearBtns = $$('[data-finish="year"] [data-value]');
function syncYears() {
  const b = yearBtns.find((x) => x.dataset.value === state.year);
  if (!b) return;
  $$('[data-year-text]').forEach((e) => { e.hidden = e.dataset.yearText !== state.year; });
  const row = b.parentElement;                       // on a phone the years run off to the side: the one shown is brought into sight
  if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
  const stl = $('#cs-stl');
  if (stl) { stl.disabled = 'empty' in b.dataset; stl.title = stl.disabled ? 'There is nothing to print for this year' : ''; }
  const h = hots.find((x) => x.btn.classList.contains('active'));
  if (h && !h.on) closeCard();
}
// data-view-name: a year seen from a view of its own (AddRan's field about 2000); the next year chosen goes back to the opening view
let yearView = null;
yearBtns.forEach((b) => b.addEventListener('click', () => setTimeout(() => {
  const g = b.dataset.viewName || null;
  if (g !== yearView) { viewName = g || 'outside'; syncGo(); flyTo(namedView(viewName)); }
  yearView = g;
})));
yearBtns.forEach((b) => b.dataset.poi && b.addEventListener('click', () => setTimeout(() => { const h = hots.find((x) => x.li.dataset.id === b.dataset.poi); if (h) showCard(h); })));
// A marker shows only while the parts it names are shown and its data-when condition ("name=value") holds.
const holds = (when) => !when || when.split(';').every((kv) => { const [k, v] = kv.split('=').map((s) => s.trim()); return v.split('|').includes(String(state[k])); });
function refreshHots() {
  $$('[data-go][data-when]').forEach((b) => { b.disabled = !holds(b.dataset.when); if ('away' in b.dataset) b.hidden = b.disabled; });      // a view of something not there in this year (data-away: its button goes too)
  for (const h of hots) {
    const partsOk = h.parts.every((n) => !P[n] || shown(P[n]));
    h.on = partsOk && holds(h.when);
  }
}
// A point of the list that belongs to another period or finish (the camp meeting, a stove of the 1880s) is shown in it:
// the switches it names are set, else the first look of the page, or the first single switch, in which it stands
// (2026-12-14: the camera used to fly to where it would have been and show nothing).
function showIn(h) {
  refreshHots();
  if (h.on) return;
  const was = Object.fromEntries(FINISHES.map((k) => [k, state[k]]));
  const set = (want) => { for (const [k, v] of Object.entries(want)) if (FINISHES.includes(k) && state[k] !== v) setFinish(k, v); return h.on; };
  const named = {};
  for (const kv of h.when.split(';').filter(Boolean)) { const [k, v] = kv.split('=').map((s) => s.trim()); if (!v.split('|').includes(String(was[k]))) named[k] = v.split('|')[0]; }
  if (state.cut && h.parts.some((n) => C.cut.includes(n))) setToggle('cut', false);
  if (h.on || (Object.keys(named).length && set(named))) return;
  const looks = $$('[data-preset]').map(presetValues), single = $$('[data-finish] [data-value]').map((b) => ({ [b.closest('[data-finish]').dataset.finish]: b.dataset.value }));
  for (const one of [...looks, ...single]) { set(was); if (set(one) || set(named)) return; }
  set(was);
}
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
// Whether a wall hides each marker is tested on every frame drawn (with bvh.js it costs well under a millisecond; it was
// every third frame, so a marker could keep a stale answer after a single redraw, 2026-12-03). If the tests ever take
// longer than 8 ms five times running (meshes bvh.js does not take, such as instanced ones), they go back to every
// third frame.
let occFrame = 0, occSlow = false, occLong = 0;     // occLong: slow tests in a row (the first ones make bvh.js's trees)
function placeHotspots() {
  if (!state.labels) return;
  const w = stage.clientWidth, h = stage.clientHeight;
  const checkOcc = !occSlow || occFrame++ % 3 === 0, t0 = performance.now();
  // trees do not hide a marker (one sees between the branches): God's Acre's obelisk marker stood among the pines'
  // crowns and was hidden from almost every side (2026-11-25)
  const blockers = checkOcc ? occluders.filter((o) => shown(o) && !/trees:/.test(o.name)) : null;
  for (const s of hots) {
    const v = s.pos.clone().project(camera);
    let vis = s.on && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
    if (vis && checkOcc) {
      const dir = s.pos.clone().sub(camera.position), dist = dir.length();
      ray.set(camera.position, dir.normalize());
      ray.far = dist;
      const hit = ray.intersectObjects(blockers, false)[0];
      ray.far = Infinity;
      s.occ = !!(hit && hit.distance < dist - 0.35);
    }
    vis = vis && !s.occ;
    s.btn.hidden = !vis;
    if (vis) s.btn.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
  }
  if (checkOcc && !occSlow) { occLong = performance.now() - t0 > 8 ? occLong + 1 : 0; occSlow = occLong >= 5; }
}

// ------------------------------------------------------------------ hint line, full screen, link, download
// The line under the model: for a mouse, a touch screen, or the keyboard (while the model has keyboard focus).
const touchOnly = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
let keyFocus = false;
function hint() {
  const el = $('#cs-hint');
  if (!el) return;
  const how = keyFocus ? 'keys' : touchOnly ? (mode === 'out' && !full.on() ? 'swipe' : 'touch') : 'mouse';
  const text = {
    in: { mouse: 'Drag to look around · Click the floor to walk there · Scroll to zoom · Esc or “Outside” to step out',
      touch: 'Drag to look around · Tap the floor to walk there · Pinch to zoom · “Outside” to step out',
      keys: 'Arrow keys or W A S D to walk and turn · Page Up and Page Down to look up and down · Esc to step out' },
    out: { mouse: 'Drag to turn · Scroll or pinch to zoom · Right-drag to move · Click a door to step inside',
      touch: 'Drag to turn · Pinch to zoom · Drag with two fingers to move · Tap a door to step inside',
      swipe: 'Two fingers to turn and zoom · One finger scrolls the page · Tap a door to step inside',
      keys: 'Arrow keys to turn and tilt · + and − to zoom · Enter to step inside' },
  }[mode === 'in' ? 'in' : 'out'];
  const said = (how === 'mouse' && C.hint[mode]) || text[how];
  el.textContent = doors.length ? said : said.replace(/ · [^·]*to step inside$/, '');   // outside only (Monmouth): no door to offer (B-179)
  stage.classList.toggle('cs-touch', touchOnly);
}
canvas.addEventListener('focus', () => { keyFocus = canvas.matches(':focus-visible'); hint(); });
canvas.addEventListener('blur', () => { keyFocus = false; hint(); });
canvas.addEventListener('pointerdown', () => { if (keyFocus) { keyFocus = false; hint(); } });
// Touch on the page: outside the building one finger scrolls the page and two fingers turn and zoom the model; in full
// screen, or inside the building, every drag moves the camera (shareTouch in kit.js, 2026-12-17; before, a drag up or
// down scrolled and a sideways one turned, and a pinch did both at once). Runs on every change of mode.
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
  btn.dataset.label ||= btn.textContent;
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
  (typeof sel === 'string' ? $(sel) : sel)?.addEventListener('click', async (e) => {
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
// The files themselves are made in export.js (shared with the Campbell Study). stl: what is shown goes in (roof off and
// the period switches included); glass, anything named 'ground' and anything marked userData.noPrint are left out.
const stlBlob = (root = model.root, scale = C.stl.scale, header = C.stl.header, floor = -Infinity, parts = null) => stlFile(root, { scale, header, floor, parts });
const glbBlob = () => glbFile(model.root, { center: C.center || [0, 0, 0], radius: C.glbRadius ?? null });
downloadButton('#cs-download', async () => saveBlob(await glbBlob(), `${C.file}.glb`));
downloadButton('#cs-stl', async () => {
  saveBlob(stlBlob(), `${C.file}-1-${C.stl.scale}${state.cut ? '-open' : ''}.stl`);
});
// One part printed on its own: a button with data-stl="id"; CONFIG prints[id] = { scale, header, file, floor } and the
// model's printRoots[id] is the group printed (the Mansion's Strangers' Hall at 1:50). Hidden if the model has no such part.
const printPart = (id) => { const p = C.prints?.[id], r = model.printRoots?.[id]; return p && r ? [r, p.scale, p.header, p.floor] : null; };
$$('[data-stl]').forEach((b) => {
  const id = b.dataset.stl, a = printPart(id);
  if (!a) { b.hidden = true; return; }
  downloadButton(b, async () => saveBlob(stlBlob(...a), `${C.prints[id].file}-1-${a[1]}${state.cut ? '-open' : ''}.stl`));
});

// ------------------------------------------------------------------ stepping inside without a pause
// The inside is drawn with the room lamps on (and a model's rooms shown), so every material needs a second version of
// its shader, and the rooms' textures are not yet on the graphics card: made on the first step inside, that took over
// a second on Old Main. Both are made while the visitor is idle, soon after the first frame and again once the
// textures are final (after the high-detail redraw, which changes them): the scene is set up as inside for a moment, its
// shaders compiled (in the background where the browser can) and its textures sent, then put back. Again after each
// switch (the redraw finishes again).
let warmTimer = 0;
function warmSoon() {
  if (!VIEWS.inside && !inLights.length) return;
  clearTimeout(warmTimer);
  warmTimer = setTimeout(() => (window.requestIdleCallback || setTimeout)(warmInside, { timeout: 2000 }), 400);
}
function warmInside() {
  if (flight || pointers.size) { warmSoon(); return; }
  const t0 = performance.now(), out = mode !== 'in';
  try {
    if (out) {
      for (const l of inLights) l.visible = true;
      if (model.onMode) model.onMode('in');
      scene.environment = ENV.in[0];
    }
    renderer.compileAsync(scene, camera).then(() => { timing.warm = Math.round(performance.now() - t0); }).catch((e) => noteError('warm: ' + e));
    const seen = new Set();
    for (const m of allMaterials()) for (const k of ['map', 'bumpMap', 'normalMap', 'roughnessMap', 'alphaMap', 'emissiveMap']) {
      const t = m[k];
      if (t && t.isTexture && !seen.has(t.source)) { seen.add(t.source); renderer.initTexture(t); }
    }
  } finally {
    if (out) {
      for (const l of inLights) l.visible = false;
      if (model.onMode) model.onMode('out');
      scene.environment = ENV.out[0];
    }
  }
}

// ------------------------------------------------------------------ size, loop, start
let needs = true, frames = 0;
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
  if (mode === 'out' && !flight && orbitUpdate()) needs = true;
  if (!needs || !visible) return;
  needs = false;
  draw();
  frames++;
  if (frames < 30 || KEEP) needs = true;             // keep drawing for the first moments (slow machines, headless capture)
  placeHotspots();
  if (first) {
    first = false;
    $('#cs-loading')?.remove();
    document.documentElement.dataset.csReady = '1';
    timing.first = Math.round(performance.now() - T0);
    if (!KEEP) setTimeout(addContactShadow, 60);
    if (QUALITY === 'high') upgrader.start();
    warmSoon();
  }
  if (DEBUG) {                                       // ?debug=1: where the camera is and what is at the centre of the view
    ray.setFromCamera(new THREE.Vector2(0, 0), camera);
    const hit = ray.intersectObjects(scene.children, true).filter((h) => h.object.visible)[0];
    const f = (v) => [v.x, v.y, v.z].map((x) => x.toFixed(2)).join(',');
    document.documentElement.dataset.csDebug = `cam ${f(camera.position)} dir ${f(camera.getWorldDirection(V3()))} fov ${camera.fov.toFixed(1)} `
      + `hit ${hit ? hit.object.name + ' @' + hit.distance.toFixed(2) : 'none'} calls ${renderer.info.render.calls} tris ${renderer.info.render.triangles}`
      + ` frames ${frames} size ${canvas.width}x${canvas.height} quality ${QUALITY}`;
    document.documentElement.dataset.csTiming = `build ${timing.build} ms, contact shadow ${timing.contact} ms, first frame ${timing.first} ms after start, inside warmed in ${timing.warm} ms, `
      + `refine ${upgrader.stats.refine} ms (longest step ${upgrader.stats.step} ms); textures ${textureMemory(allMaterials())} MB`;
  }
}

// initial state: finishes and view from the address (shared links), else the page's defaults
// ?test=tour (with debug): click the nearest door from outside, fly to every named view, flip every finish switch;
// report where each move ended (data-cs-tour) so a headless browser can check the cameras and doors.
if (DEBUG && q.get('test') === 'tour') setTimeout(async () => {
  const log = [], f = (v) => [v.x, v.y, v.z].map((x) => x.toFixed(1)).join(',');
  const push = (s) => { log.push(s); document.documentElement.dataset.csTour = log.join(' | '); };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    const pump = setInterval(() => tick(performance.now()), 16);   // headless browsers stop animation frames
    const d = nearestDoor(camera.position, false);
    push('start');
    const p0 = camera.position.clone();                // the arrow keys turn the camera round the building
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    push(`arrow key: ${camera.position.distanceTo(p0) > 0.5 ? 'turned' : 'DID NOT TURN'}`);
    camera.position.copy(p0); orbitUpdate();
    if (d) {                                         // a real click on the door, at its middle on the screen
      // 3 ft up, or 1 ft over a way in that stands well above y = 0 (God's Acre's steps on its lidar ground, 2026-12-02)
      const p = vec(d.route.mid).setY(d.route.mid[1] > 6 ? d.route.mid[1] + 1 : 3).project(camera), r = canvas.getBoundingClientRect();
      const x = r.left + (p.x + 1) / 2 * r.width, y = r.top + (1 - p.y) / 2 * r.height;
      for (const type of ['pointerdown', 'pointerup']) canvas.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, bubbles: true }));
      await wait(6000);
      push(`click ${d.id}: ${mode} ${f(camera.position)}`);
    }
    for (const name of Object.keys(VIEWS)) {
      const v = namedView(name);
      await new Promise((res) => flyTo(v, res));
      push(`${name}: ${mode} ${f(camera.position)}`);
    }
    for (const fs of $$('[data-finish]')) for (const b of $$('[data-value]', fs)) b.click();
    for (const b of $$('[data-preset]')) b.click();
    push('finishes ok');
    clearInterval(pump);
  } catch (e) { noteError('tour: ' + e); }
}, 1500);
// ?test=perf (with debug): what a frame costs while the camera turns round the building outside, and the first and later
// steps inside (shader compiling), measured with gl.finish so the GPU's share is counted; reported in data-cs-perf.
if (DEBUG && q.get('test') === 'perf') setTimeout(async () => {
  try {
    // once the inside has been made ready (warmInside), as it is a few seconds after the page opens; at most 20 s
    for (let i = 0; i < 200 && !(timing.warm && (QUALITY !== 'high' || document.documentElement.dataset.csRefined)); i++) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 1500));   // the warm-up after the redraw
    const gl = renderer.getContext(), out = [];
    const ms = (f) => { const t0 = performance.now(); f(); gl.finish(); return performance.now() - t0; };
    const avg = (a) => (a.reduce((s, x) => s + x, 0) / a.length).toFixed(1);
    const orbit = (n) => {
      const r = [], h = [], c = [];
      const off = camera.position.clone().sub(controls.target), sph = new THREE.Spherical().setFromVector3(off);
      for (let i = 0; i < n; i++) {
        sph.theta += 0.03;
        camera.position.copy(controls.target).add(V3().setFromSpherical(sph)); camera.lookAt(controls.target);
        r.push(ms(() => draw()));
        c.push(renderer.info.render.calls);
        const t0 = performance.now(); placeHotspots(); h.push(performance.now() - t0);
      }
      return `render ${avg(r)} ms, hotspots ${avg(h)} ms, calls ${avg(c)}`;
    };
    out.push('programs ' + renderer.info.programs.length);
    {                                                  // the fast ray tests (bvh.js) against three.js's own
      let bad = 0, n = 0, hits = 0;
      const rand = (a, b) => a + Math.random() * (b - a), r2 = new THREE.Raycaster();
      const vis = occluders.filter(shown);
      for (let i = 0; i < 400; i++) {
        const o = i % 2 ? V3(rand(-300, 300), rand(-10, 150), rand(-350, 350)) : camera.position.clone();
        const tgt = hots.length && i % 3 ? hots[i % hots.length].pos : V3(rand(-120, 40), rand(-10, 80), rand(-220, 220));
        r2.set(o, tgt.clone().sub(o).normalize());
        const a = r2.intersectObjects(vis, false);
        const b = []; for (const m of vis) THREE.Mesh.prototype.raycast.call(m, r2, b); b.sort((x, y) => x.distance - y.distance);
        n++; if (a.length) hits++;
        if (a.length !== b.length || (a[0] && (a[0].object !== b[0].object || Math.abs(a[0].distance - b[0].distance) > 1e-3))) bad++;
      }
      out.push(`bvh ${bad} differ of ${n} rays (${hits} hit)`);
    }
    out.push('out: ' + orbit(20));
    const pk = { clientX: canvas.getBoundingClientRect().left + canvas.clientWidth / 2, clientY: canvas.getBoundingClientRect().top + canvas.clientHeight / 2 };
    { const t0 = performance.now(); for (let i = 0; i < 10; i++) pick(pk, occluders); out.push('pick ' + ((performance.now() - t0) / 10).toFixed(1) + ' ms'); }
    const v = VIEWS.inside;                        // (Monmouth has no inside)
    if (v) {
    look.pos.copy(v.pos); look.yaw = v.yaw; look.pitch = v.pitch;
    out.push('first in ' + ms(() => { setMode('in'); applyLook(); draw(); }).toFixed(0) + ' ms, programs ' + renderer.info.programs.length);
    const rin = []; for (let i = 0; i < 10; i++) { look.yaw += 0.2; applyLook(); rin.push(ms(() => draw())); }
    out.push(`in: render ${avg(rin)} ms, calls ${renderer.info.render.calls}, tris ${renderer.info.render.triangles}, markers tested ${occSlow ? 'every third frame' : 'every frame'}`);
    camera.position.copy(VIEWS.outside.pos); controls.target.copy(VIEWS.outside.target);
    out.push('back out ' + ms(() => { setMode('out'); orbitUpdate(); draw(); }).toFixed(0) + ' ms');
    out.push('in again ' + ms(() => { setMode('in'); applyLook(); draw(); }).toFixed(0) + ' ms');
    }
    document.documentElement.dataset.csPerf = out.join(' | ');
    // &report=label: also sent to /__perf?label..., for a logging server (headless runs on real time, where --dump-dom
    // cannot wait for the result)
    if (q.get('report')) fetch('/__perf?' + encodeURIComponent(`${q.get('report')}: ${out.join(' | ')} | ${document.documentElement.dataset.csTiming || ''}`));
  } catch (e) {
    noteError('test perf: ' + e);
    if (q.get('report')) fetch('/__perf?' + encodeURIComponent(`${q.get('report')}: ERROR ${errors.join(' | ')}`));
  }
}, 2500);
// ?test=export (with debug): build the .stl and the .glb once the model is up, and report their sizes
if (DEBUG && q.get('test') === 'export') setTimeout(async () => {
  try {
    const size = async (blob) => {                    // triangles and the size in mm of an .stl
      const dv = new DataView(await blob.arrayBuffer()), n = dv.getUint32(80, true);
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (let t = 0; t < n; t++) for (let v = 0; v < 3; v++) for (let a = 0; a < 3; a++) {
        const x = dv.getFloat32(84 + t * 50 + 12 + v * 12 + a * 4, true); lo[a] = Math.min(lo[a], x); hi[a] = Math.max(hi[a], x);
      }
      return `${n} tris ${hi.map((h, i) => (h - lo[i]).toFixed(1)).join(' x ')} mm`;
    };
    let parts = '';
    for (const id of Object.keys(C.prints || {})) { const a = printPart(id); if (a) parts += `; stl ${id} ${await size(stlBlob(...a))}`; }
    const main = await size(stlBlob());
    const glb = new Uint8Array(await (await glbBlob()).arrayBuffer());
    const gl = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + new DataView(glb.buffer).getUint32(12, true))));
    document.documentElement.dataset.csExport = `stl ${main}${parts}; glb ${(glb.length / 1e6).toFixed(1)} MB ${gl.meshes.length} meshes ${gl.materials.length} materials ${(gl.textures || []).length} textures${gl.extensionsRequired ? ' NEEDS ' + gl.extensionsRequired : ''}`;
  } catch (e) { noteError('test export: ' + e); }
}, 1500);
for (const k of FINISHES) {
  const btn = $(`[data-finish="${k}"] [data-value][aria-pressed="true"]`) || $(`[data-finish="${k}"] [data-value]`);
  const want = q.get(k);
  const ok = want && $(`[data-finish="${k}"] [data-value="${CSS.escape(want)}"]`);
  setFinish(k, ok ? want : btn.dataset.value);
}
setToggle('cut', q.get('cut') === '1');
setToggle('labels', q.get('labels') !== '0');
// ?poi=id opens the page at that point of interest: its card, and (with no view of its own in the address) its view
const poi = hots.find((x) => x.li.dataset.id === q.get('poi'));
if (poi && !q.get('view')) showIn(poi);
const startView = parseView(q.get('view')) || poi?.view || namedView(yearBtns.find((b) => b.dataset.value === state.year)?.dataset.viewName || 'outside');
if (q.get('view')) viewName = VIEWS[q.get('view')] ? q.get('view') : null;
else if (poi) viewName = null;
if (startView.mode === 'in') {
  const d = nearestDoor(startView.pos, true, startView.pos.y);
  if (d) setDoor(d, d.open);
  look.pos.copy(startView.pos); look.yaw = startView.yaw; look.pitch = startView.pitch;
  setMode('in'); applyLook();
} else {
  placeOut(startView);
}
if (startView.cut) setToggle('cut', true);
if (q.get('door') === 'open') for (const d of doors) setDoor(d, d.open);
if (poi) showCard(poi);
if (KEEP) addContactShadow();
if (KEEP && QUALITY === 'high') upgrader.all();
resize();
if (KEEP) tick(performance.now());                 // ?keep=1: draw at once, so a headless screenshot never catches a blank canvas
// the camera at a view at once, without the flight, its door open (the capture below and tools/audit/3d/views3d.py)
function jumpTo(v) {
  if (v.mode === 'in') {
    const d = nearestDoor(v.pos, true, v.pos.y);
    if (d) setDoor(d, d.open);
    look.pos.copy(v.pos); look.yaw = v.yaw; look.pitch = v.pitch;
    setMode('in'); applyLook();
  } else {
    placeOut(v);
  }
}
// ?debug=1&keep=1&shots=a|b|c: draw each view (a name, "out:..." or "in:...", "+cut" for Roof off) and put each frame,
// as a JPEG data URL, in data-cs-shot-0, -1, ... so `--dump-dom` can capture views without a screenshot.
if (DEBUG && q.get('shots')) {
  // &polar=free: the camera may look up from below, as a photographer does (tools/audit/3d/overlay3d.py, 2026-12-12)
  if (q.get('polar') === 'free') freePolar = true;
  const shoot = () => q.get('shots').split('|').forEach((s, i) => {
    const cut = s.endsWith('+cut'), v = parseView(cut ? s.slice(0, -4) : s);
    if (!v) { document.documentElement.dataset['csShot' + i] = 'bad view'; return; }
    setToggle('cut', cut || !!v.cut);
    jumpTo(v);
    step(performance.now());
    draw();
    document.documentElement.dataset['csShot' + i] = canvas.toDataURL('image/jpeg', 0.86);
  });
  if (q.get('wait')) setTimeout(shoot, +q.get('wait')); else shoot();      // &wait=1500: after pictures that load late (Ahorey's Campbell window)
}
// A model may add controls of its own (God's Acre: "Find a grave"). It is given a way to fly the camera to a view (a
// name, "out:..." or "in:...") and show a caption there, as a point of interest does.
if (model.ui) model.ui({
  fly(view, { title = '', html = '' } = {}) {
    const v = typeof view === 'string' ? parseView(view) : view;
    if (!v) return;
    showStage();
    if (state.cut && v.mode === 'in') setToggle('cut', false);
    viewName = null;
    syncGo();
    flyTo(v);
    if (title) {
      card.hidden = false;
      $('.cs-card-title', card).textContent = title;
      $('.cs-card-body', card).innerHTML = html;
      hots.forEach((x) => { x.btn.classList.remove('active'); x.go?.setAttribute('aria-pressed', 'false'); });
    }
    needs = true;
  },
  redraw() { shadowsChanged(); needs = true; },
});
requestAnimationFrame(frame);
window.__cs = { errors, state, model, camera, flyTo, VIEWS, setFinish, setToggle, scene, renderer, tick, mode: () => mode, doors, stlBlob, glbBlob, printPart,
  CONFIG: C, THREE, hots, occluders, shown, namedView, jumpTo, draw, setDoor, doorOfHit, standAt, showIn };     // for the checkers in tools/audit/3d/
