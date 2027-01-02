/* Le train de la Founders Edition (modèle : data/scenes/maveriq.mjs). Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { GLTFLoader } from '/vendor/three/addons/GLTFLoader.js';
import { trainPieces } from '/js/scene.js';
import { stage } from './cut-scene.js';
import { V, rig } from './rig.js';
import { figure } from './figure-scene.js';
import { link } from './founders-link.js';
import { scenes } from './founders-build.js';
import { looping } from './looping-scene.js';
import { layout } from './founders-circuit.js';

const data = await (await fetch('/scenes/maveriq.json')).json(), pieces = await trainPieces(data, THREE);
const load = (url) => new Promise((resolve, reject) => new GLTFLoader().load(url, (g) => resolve([...g.scene.children]), undefined, reject)), PARTS = '/models/founders-parts.glb';
const [unit] = await load('/models/founders-kit.glb'), own = new Map((await load(PARTS)).map((o) => [o.name, o]));
/** Le kit, avec ce que la Founders Edition a de différent : son train, son bloc motorisé, ses plateformes de 16,5 mm d'épaisseur. */
const THICK = 16.5 / 9.9;
export const founders = (kit) => ({ ...kit, deep: THICK, parts: new Map([...kit.parts, ['lift-unit-1', unit]]), legacy: { ...kit.legacy, train: data }, train: pieces });

/** Le looping avec les pièces Founders (data/scenes/founders-parts.mjs) : mêmes tubes, mêmes entraxes, plateformes de 16,5 mm. */
const whole = (ride) => (kit) => looping({ ...kit, base: { deck: 16.5, seat: 4.4, sole: 2 }, parts: new Map([...kit.parts, ...own]), legacy: { ...kit.legacy, model: PARTS, train: data }, train: pieces }, ride);

/** Contrôle du modèle : le train seul, sur une voie droite. `t` choisit la vue. */
const VIEWS = [[[0, 0.02, 1], 560, 0], [[-0.62, 0.5, 0.62], 560, 0], [[0.8, 0.35, 0.6], 250, 50], [[0.5, 0.6, 0.7], 170, 45], [[-0.7, 0.4, 0.6], 200, -60], [[0.3, -0.35, 1], 260, 30], [[1, 0.15, 0.05], 200, 85], [[0, 1, 0.01], 560, 0]];
function check(base) {
  const kit = founders(base), set = stage(kit, { fov: 20 }, V(), 0, { models: /^$/, shade: 200 }), { scene, camera, look } = set, tools = rig(kit, set), H = 40;
  const points = Array.from({ length: 61 }, (_, i) => ({ P: V(-150 + i * 5, H, 0), t: V(1, 0, 0), n: V(0, 1, 0), s: i * 5 }));
  tools.track(points, { count: 27, at: (u) => ({ P: V(-150 + 300 * u, H, 0), t: V(1, 0, 0), n: V(0, 1, 0) }) });
  const train = tools.train();
  train.place(data.vehicles.map((x) => new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, -1), V(0, 1, 0)).setPosition(75 + x, H, 0)));
  const pose = (t) => { const [e, d, x] = VIEWS[Math.min(VIEWS.length - 1, Math.floor(t))], c = V(x, H + 6, 0); look(c.clone().addScaledVector(V(...e).normalize(), d), c); };
  return { scene, camera, pose, total: 8, done: 7, fps: 18 };
}

/* Le train passe une bosse. */
const HILL = { path: { make: () => ({ hill: [[60, 190, 30], [200, 400, -60], [410, 540, 30]], length: 600 }) }, look: { every: 150, view: [0.62, 0.42, 1], slow: 0.07, beyond: 300, follow } };
/* L'œil suit le milieu du train et tourne un peu autour de lui. */
function follow({ look, read, x, u }) {
  const c = V();
  for (let i = 0; i < 9; i++) c.addScaledVector(read(x - 73 + (i - 4) * 30).P, 1 / 9); // adouci : l'image ne cahote pas
  const a = 0.95 - 0.75 * u, e = 0.4 - 0.1 * u;
  c.y += 2;
  look(c.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(660)), c);
}

/** La table descend avec le dessous des plateformes. */
const hill = (base) => { const made = figure(founders(base), null, null, HILL); made.scene.children.find((o) => o.isMesh && o.material.isShadowMaterial).position.y = 9.9 - 16.5; return made; };

/* Le bloc motorisé, qui tourne sur lui-même. */
const NEAR = [[[1, 1, 1], 1150, [125, 40, 20]], [[1, 0.12, 0.1], 520, [118, 42, 60]], [[0.3, 0.35, 1], 420, [118, 42, 50]], [[0.1, 0.9, -1], 330, [110, 58, 0]], [[1, 0.7, 0.9], 360, [215, 25, 5]], [[-1, 0.5, 0.25], 420, [70, 55, 15]]]; // des gros plans de contrôle : t = 100, 101…
const SLS = 0x34353a; // le nylon fritté, gris charbon
function motor(base) {
  const kit = founders(base), set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 230 }), { scene, camera, look, paint } = set, tools = rig(kit, set);
  tools.piece('lift-unit-1', new THREE.Matrix4(), new THREE.MeshStandardMaterial({ color: SLS, roughness: 0.72, metalness: 0, shadowSide: THREE.DoubleSide }));
  const c = V(94, 26, 6), total = 14, eye = (a) => c.clone().add(V(Math.sin(a) * Math.cos(0.42), Math.sin(0.42), Math.cos(a) * Math.cos(0.42)).multiplyScalar(690));
  const pose = (t) => { if (t >= 100) { const [e, d, x] = NEAR[Math.floor(t) - 100]; return look(V(...x).multiplyScalar(0.765).addScaledVector(V(...e).normalize(), d * 0.765), V(...x).multiplyScalar(0.765)); } look(eye(0.5 - 2 * Math.PI * (t / total)), c); };
  const views = () => ({
    units: 'mm', model: '/models/founders-kit.glb', extent: 176, ratio: 1.6, track: {}, plates: [{ n: 1, final: true, fov: 15, camera: eye(0.5).toArray(), target: c.toArray() }],
    steps: [{ n: 1, parts: [{ model: 'lift-unit-1', plate: 1, ink: SLS, at: [0, 0, 0, 0, 0, 0, 1] }] }],
  });
  return { scene, camera, pose, three: views, total, done: 0, loop: true, blur: 3, shutter: 0.2, fps: 16 };
}

/* Le train seul, posé sur la table, dans ses deux couleurs : les images de sa fiche. */
function alone(base, grey) {
  const kit = founders(base);
  if (grey) kit.legacy = { ...kit.legacy, train: { ...data, tones: { ...data.tones, jaune: data.tones.gris } } };
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 160 }), { scene, camera, look } = set, train = rig(kit, set).train(), H = 6.95, c = V(-8, 13, 0);
  train.place(data.vehicles.map((x) => new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, -1), V(0, 1, 0)).setPosition(75 + x, H, 0)));
  return { scene, camera, pose: () => look(c.clone().add(V(0.62, 0.42, 0.8).normalize().multiplyScalar(425)), c), total: 1, done: 0, fps: 16 };
}

export const FOUNDERS = { 'founders-yellow': (kit) => alone(kit), 'founders-grey': (kit) => alone(kit, true), 'founders-check': check, 'founders-train': hill, 'founders-lift': motor, 'founders-link': link, 'founders-loop': whole(true), 'founders-loop-build': whole(false), ...scenes(founders), ...layout({ data, pieces }) };
