/* Construit data/assemblies.json : les assemblages de base de la page « Les bases du système » (directive ::assembly).
   À relancer après toute modification :  node data/assemblies/build.mjs   puis   node data/assemblies/render.mjs

   Chaque assemblage : les pièces à leur place finale, puis les gestes dans l'ordre (`moves`) : quelle pièce arrive, d'où
   (`from`, un décalage en millimètres le long de l'axe d'emboîtement), et en combien de temps. Les pièces viennent de
   assets/models/legacy-kit.glb et se posent par leurs points d'accroche (nœuds `snap_*` du modèle).

   Les cotes d'emboîtement et les fonctions de pose sont celles de data/scenes/build-lite.mjs (la scène du Starter Kit
   Lite, dont les emboîtements sont contrôlés) : elles sont recopiées ici, non importées, parce que ce script-là construit
   tout un circuit à l'import. Repère : millimètres, +Y vers le haut. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from '../../assets/vendor/three/three.module.min.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..', '..');
const V = (x, y, z) => new T.Vector3(x, y, z);
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const rad = (d) => (d * Math.PI) / 180;
const M4 = () => new T.Matrix4();

/* ---------- Le modèle : accroches et encombrement de chaque pièce (d'après build-lite.mjs) ---------- */

const glb = fs.readFileSync(path.join(root, 'assets', 'models', 'legacy-kit.glb'));
const gltf = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8'));
const MODELS = {};
for (const index of gltf.scenes[0].nodes) {
  const node = gltf.nodes[index];
  const snaps = {};
  const box = new T.Box3();
  const local = (n) => M4().compose(V(...(n.translation || [0, 0, 0])).multiplyScalar(1000), new T.Quaternion(...(n.rotation || [0, 0, 0, 1])), V(1, 1, 1));
  const grow = (n, m) => {
    if (n.mesh === undefined) return;
    for (const p of gltf.meshes[n.mesh].primitives) {
      const a = gltf.accessors[p.attributes.POSITION];
      box.union(new T.Box3(V(...a.min).multiplyScalar(1000), V(...a.max).multiplyScalar(1000)).applyMatrix4(m));
    }
  };
  grow(node, M4());
  const walk = (n, parent) => {
    const m = parent.clone().multiply(local(n));
    if (n.extras && n.extras.snap) snaps[n.extras.id] = m;
    grow(n, m);
    for (const c of n.children || []) walk(gltf.nodes[c], m);
  };
  for (const c of node.children || []) walk(gltf.nodes[c], M4());
  MODELS[node.name] = { snaps, box };
}
const snapOf = (model, id) => {
  const s = MODELS[model] && MODELS[model].snaps[id];
  if (!s) throw new Error(`${model} n'a pas d'accroche « ${id} »`);
  return s;
};

/* ---------- Cotes et fonctions de pose de build-lite.mjs ---------- */

const MODEL_LENGTH = { a: 22.6, b: 36.2, c: 58.1, d: 94.3, e: 152.8 }; // longueurs des tubes dans le modèle
const LENGTH = { a: 23, b: 37, c: 59, d: 96, e: 156 }; // longueurs réelles : les tubes sont étirés à ces cotes
const SEAT = 5.6, FUND = 8.3, JA = 7.5, JB = 14.7; // fond du logement du Fundament, sa hauteur, tenon → boulon d'un Joint-A, collier → boulon d'un Joint-B
/* La patte de raccord au bout d'un segment du lift, et ses deux vis de chaque côté (LAP de build-lite.mjs). */
const LAP = { y: -11.3, z: 6, screws: [-1.5, 2.5] };
const MODEL_BEND = { 'lift-low': [45, 69.3] }; // angle et rayon du segment bas du modèle
const TRACK = { gauge: 18, railRadius: 1.7, spineOffset: -10.8, spineRadius: 2, pitch: 9.4 }; // la voie de data/scenes/lite.json
/* Les profilés, d'après les images officielles « Rails & Spine » et « Track Bundles » : la spine est un tube, le rail un C où
   se clipse le bout rond de chaque bras (rayon 1 mm sur le modèle). La fente laisse passer le bras, qui arrive par le bas. */
const HOLLOW = { spine: 0.9, rail: 1.05, slot: 38, tilt: 15 };

function basis(a, b) {
  const e1 = a.clone().normalize();
  let e2 = b.clone().addScaledVector(e1, -b.dot(e1));
  if (e2.lengthSq() < 1e-9) e2 = (Math.abs(e1.y) < 0.9 ? Y.clone() : X.clone()).addScaledVector(e1, -(Math.abs(e1.y) < 0.9 ? e1.y : e1.x));
  e2.normalize();
  return M4().makeBasis(e1, e2, e1.clone().cross(e2));
}
/** Repère dont l'axe local `l1` suit `w1`, et l'axe local `l2` suit `w2` au mieux. */
function oriented(origin, l1, w1, l2, w2) {
  return basis(w1, w2).multiply(basis(l1, l2).transpose()).setPosition(origin);
}
/** Pièce de révolution (support, joint, embase) : son axe local +Y suit `axis`, depuis `origin`. */
const along = (origin, axis, ref = X) => oriented(origin, Y, axis, X, ref);
const FLIP = M4().makeRotationZ(Math.PI);

/* ---------- Un assemblage ---------- */

const out = {};
let cur = null;
function assembly(id, view, floor = null) {
  cur = { id, view, floor, parts: [], moves: [] };
  out[id] = cur;
}
function add(model, m, extra = {}) {
  const piece = { model, m: m.clone(), index: cur.parts.length, ...extra };
  const sup = model.match(/^support-([a-e])$/);
  if (sup) Object.assign(piece, { sy: LENGTH[sup[1]] / MODEL_LENGTH[sup[1]], length: LENGTH[sup[1]] });
  cur.parts.push(piece);
  return piece;
}
const at = (piece, id) => piece.m.clone().multiply(snapOf(piece.model, id));
const posOf = (piece, id) => V().setFromMatrixPosition(at(piece, id));
/** Accroche `a` de la pièce sur l'accroche `b` de la cible : les axes +Y se font face, les axes +Z coïncident. */
const mate = (model, a, target, b, roll = 0) => at(target, b).multiply(FLIP).multiply(M4().makeRotationY(rad(roll))).multiply(snapOf(model, a).clone().invert());
const tube = (letter, origin, axis) => add(`support-${letter}`, along(origin, axis));
/** Formes absentes du modèle : dessinées par render-scene.js. */
const M3 = { bolt: { kind: 'bolt', head: 5.5, height: 3, key: 2.5, thread: 3 }, nut: { kind: 'nut', across: 5.5, height: 2.4, thread: 3 } };
const shape = (spec, m, tone, box) => add(spec.kind, m, { shape: spec, tone, box });
/** Un geste : les pièces `pieces` arrivent ensemble depuis le décalage `from`. */
function move(pieces, from, time = 1.3, extra = {}) {
  cur.moves.push({ parts: [].concat(pieces).map((p) => p.index), from: from.toArray(), time, ...extra });
}

/* =====================================================================================================================
   Planche 6
   ===================================================================================================================== */

/** Le logement à six pans d'un œil. Le modèle web a une face pleine à cet endroit : render-scene.js y creuse le trou et
    dessine la bague de la vraie pièce (rendus officiels du Joint-A et du Joint-B). Fond à 3,7 mm du plan de joint, bord à
    6,9 mm : un boulon M3x10 y tient entier, tête et écrou sous le bord. `at` et `axis` : dans le repère de la pièce. */
const POCKET = { floor: 3.7, face: 6.9, across: 5.7, radius: 3.85, hole: 1.6 };
const POCKET_A = { ...POCKET, at: [0, JA, 0], axis: [1, 0, 0], corner: [0, 1, 0] };
const POCKET_B = { ...POCKET, at: [JB, 0, 0], axis: [0, 0, -1], corner: [1, 0, 0] };
/** Le boulon M3x10 et son écrou sur l'axe d'une articulation, posés au fond de leur logement. `Q` : le centre de
    l'articulation ; `h` : l'axe, de l'écrou vers la tête. Les pointes de l'écrou suivent Y, comme celles du logement. */
function boltAndNut(Q, h, nutFrom = 14) {
  const n = shape(M3.nut, along(Q.clone().addScaledVector(h, -(POCKET.floor + M3.nut.height)), h.clone().negate(), Y), 'metal', new T.Box3(V(-3.2, -2.4, -3.2), V(3.2, 0, 3.2)));
  const b = shape({ ...M3.bolt, length: 10 }, along(Q.clone().addScaledVector(h, POCKET.floor), h, Y), 'metal', new T.Box3(V(-2.75, -10, -2.75), V(2.75, 3, 2.75)));
  move(n, h.clone().multiplyScalar(-nutFrom), 1.0);
  move(b, h.clone().multiplyScalar(30), 1.9, { screw: 4, pitch: 1 });
}

/* Joint-A > Joint-A : les deux œils l'un contre l'autre, l'écrou dans le joint du bas, le boulon par le joint du haut. */
{
  assembly('joint-aa', [44, 16]);
  const Q = V(0, 0, 0);
  add('joint-a', along(Q.clone().addScaledVector(Y, -JA), Y, X), { hide: ['metal'], pocket: POCKET_A });
  const upper = add('joint-a', along(Q.clone().addScaledVector(Y, JA), Y.clone().negate(), X.clone().negate()), { hide: ['metal'], pocket: POCKET_A });
  move(upper, V(-12, 0, 0), 1.3);
  boltAndNut(Q, V(-1, 0, 0));
}

/* Joint-A > Joint-B : le collier en haut, alésage à l'horizontale ; le Joint-A vient contre son œil. */
{
  assembly('joint-ab', [46, 16]);
  const Q = V(0, 0, 0), a = X.clone(), e = Y.clone().negate(), hb = e.clone().cross(a).normalize();
  add('joint-b', oriented(Q.clone().addScaledVector(e, -JB), Y, a, X, e), { hide: ['metal'], pocket: POCKET_B });
  const lower = add('joint-a', along(Q.clone().addScaledVector(Y, -JA), Y, hb), { hide: ['metal'], pocket: POCKET_A });
  move(lower, hb.clone().multiplyScalar(12), 1.3);
  boltAndNut(Q, hb.clone().negate(), 26); // l'écrou part de plus loin que le Joint-A, qui arrive du même côté
}

/* Joint-C : enfoncé dans le bout d'un support, il reçoit le support suivant. */
{
  assembly('joint-c', [30, 16]);
  tube('a', V(0, -0.8 - LENGTH.a, 0), Y);
  const j = add('joint-c', M4());
  const top = tube('a', V(0, 0.8, 0), Y);
  move(j, V(0, 16, 0), 1.4);
  move(top, V(0, 33, 0), 1.6);
}

/* Track-C : l'embase dans le bout d'un support (planche 15), puis le clip de spine sur l'embase (planche 6). */
{
  assembly('head', [35, 14]);
  tube('a', V(0, 0, 0), Y);
  const head = add('hub-c', along(V(0, LENGTH.a, 0), Y));
  const clip = add('tie-mount', mate('tie-mount', 'foot', head, 'face'));
  move(head, V(0, 18, 0), 1.4);
  move(clip, V(0, 36, 0), 1.6);
}

/* La voie : les traverses pressées sur la spine (planche 34), puis un rail de chaque côté (planche 6). */
{
  assembly('track', [62, 13, 1.0]);
  const N = 6, L = (N - 1) * TRACK.pitch + 5, OVER = 7; // la spine dépasse des traverses : on voit le tube tenu dans la pince
  shape({ kind: 'profile', radius: TRACK.spineRadius, bore: HOLLOW.spine, length: L + 2 * OVER }, along(V(-L / 2 - OVER, TRACK.spineOffset, 0), X, Y), 'spine', new T.Box3(V(-2, 0, -2), V(2, L + 2 * OVER, 2)));
  const ties = [];
  for (let i = 0; i < N; i++) ties.push(add('tie', M4().makeTranslation((i - (N - 1) / 2) * TRACK.pitch, 0, 0)));
  for (const tie of ties) move(tie, V(0, 18, 0), 0.5);
  for (const side of [-1, 1]) {
    const open = V(0, -Math.sin(rad(HOLLOW.tilt)), -side * Math.cos(rad(HOLLOW.tilt))); // la fente regarde la traverse
    const rail = shape({ kind: 'profile', radius: TRACK.railRadius, bore: HOLLOW.rail, slot: HOLLOW.slot, length: L }, along(V(-L / 2, 0, (side * TRACK.gauge) / 2), X, open), 'rail', new T.Box3(V(-1.7, 0, -1.7), V(1.7, L, 1.7)));
    move(rail, open.clone().multiplyScalar(-13), 1.1);
  }
}

/* Feet-A > Platform-A : le bout carré du pied descend dans l'encoche ; un Fundament se presse sur le bout rond (planche 12). */
{
  assembly('feet', [40, 30], 0);
  const platform = add('platform-a', M4());
  const slot = at(platform, 'slot_r1');
  const o = Y.clone().transformDirection(slot), from = V().setFromMatrixPosition(slot);
  const center = from.clone().addScaledVector(o, -snapOf('foot-a', 'tongue').elements[12]);
  const foot = add('foot-a', oriented(center, V(-1, 0, 0), o.clone().negate(), Y, Y));
  const fund = add('base-hex', M4().setPosition(posOf(foot, 'seat')));
  move(foot, V(0, 20, 0), 1.4);
  move(fund, V(0, 36, 0), 1.5);
}

/* =====================================================================================================================
   Planches 8, 11 et 13
   ===================================================================================================================== */

/* Un Fundament sur le trou d'une plateforme, un support planté dedans (planches 12 et 13). */
{
  assembly('fundament', [30, 26], 0);
  const platform = add('platform-a', M4());
  const base = posOf(platform, 'hole_1');
  const fund = add('base-hex', M4().setPosition(base));
  const t = tube('b', base.clone().add(V(0, SEAT, 0)), Y);
  move(fund, V(0, 20, 0), 1.4);
  move(t, V(0, 34, 0), 1.6);
}

/* Platform connection : le disque d'une plateforme descend dans l'anneau de la suivante. */
{
  assembly('platforms', [25, 30], 0);
  add('platform-a', M4());
  add('platform-a', M4().makeTranslation(45.8, 0, 0));
  const p = add('platform-a', M4().makeTranslation(-45.8, 0, 0));
  move(p, V(0, 24, 0), 1.6);
}

/* Deux segments du lift : le second s'engage entre les pattes du premier, deux vis M2x4 de chaque côté. */
{
  assembly('lift', [52, 20]);
  const [bend, radius] = MODEL_BEND['lift-low'];
  add('lift-low', M4(), { hide: ['metal'] });
  const seam = M4().makeTranslation(radius * Math.sin(rad(bend)), radius * (1 - Math.cos(rad(bend))), 0).multiply(M4().makeRotationZ(rad(bend)));
  const next = add('lift-straight', seam, { hide: ['metal'] });
  cur.focus = { at: V(0, LAP.y, 0).applyMatrix4(seam), half: 30 };
  move(next, X.clone().transformDirection(seam).multiplyScalar(24), 1.5);
  for (const dx of LAP.screws) {
    [1, -1].forEach((side, k) => {
      const axis = V(0, 0, side).transformDirection(seam);
      const screw = add('screw-m2x4', along(V(dx, LAP.y, side * LAP.z).applyMatrix4(seam), axis), { tone: 'metal' });
      move(screw, axis.clone().multiplyScalar(12), 1.3, { screw: 3, pitch: 0.75, ...(k ? { with: true } : {}) });
    });
  }
}

/* ---------- Cadrage et écriture ---------- */

const SIZE = [1680, 1050];
const FOV = 24;
const r2 = (x) => Math.round(x * 100) / 100;
const r5 = (x) => Math.round(x * 1e5) / 1e5;
const pq = (m) => {
  const p = V(), q = new T.Quaternion(), sc = V();
  m.decompose(p, q, sc);
  return [r2(p.x), r2(p.y), r2(p.z), r5(q.x), r5(q.y), r5(q.z), r5(q.w)];
};
const file = { model: '/models/legacy-kit.glb', units: 'mm', assemblies: {} };
for (const a of Object.values(out)) {
  // Le cadre contient chaque pièce à sa place finale et à son point de départ : le cadrage ne bouge pas pendant la boucle.
  const az = rad(a.view[0]), el = rad(a.view[1]);
  const eye = V(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
  const right = Y.clone().cross(eye).normalize(), up = eye.clone().cross(right);
  const corners = [];
  for (const piece of a.parts) {
    const box = piece.box || MODELS[piece.model].box.clone();
    const scale = M4().makeScale(1, piece.sy || 1, 1);
    const shifts = [V(0, 0, 0)];
    for (const mv of a.moves) if (mv.parts.includes(piece.index)) shifts.push(V(...mv.from));
    for (let i = 0; i < 8; i++) {
      const c = V(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(scale).applyMatrix4(piece.m);
      for (const s of shifts) corners.push(c.clone().add(s));
    }
  }
  // Gros plan : le cadre ne retient que les alentours d'un point (le raccord de deux longues pièces).
  if (a.focus) { corners.length = 0; for (let i = 0; i < 8; i++) corners.push(a.focus.at.clone().add(V(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1).multiplyScalar(a.focus.half))); }
  const span = (axis) => { const v = corners.map((c) => c.dot(axis)); return [Math.min(...v), Math.max(...v)]; };
  const [x0, x1] = span(right), [y0, y1] = span(up), [z0, z1] = span(eye);
  const target = right.clone().multiplyScalar((x0 + x1) / 2).addScaledVector(up, (y0 + y1) / 2).addScaledVector(eye, (z0 + z1) / 2);
  const margin = a.view[2] || 1.14;
  const half = Math.max((y1 - y0) / 2, ((x1 - x0) / 2) * (SIZE[1] / SIZE[0])) * margin;
  const dist = half / Math.tan(rad(FOV / 2)) + (z1 - z0) / 2;
  const total = a.moves.reduce((s, m) => s + (m.with ? 0 : m.time), 0);
  file.assemblies[a.id] = {
    size: SIZE, fov: FOV, camera: target.clone().addScaledVector(eye, dist).toArray().map(r2), target: target.toArray().map(r2),
    radius: r2(Math.max(x1 - x0, y1 - y0, z1 - z0) / 2), floor: a.floor,
    timing: { lead: 0.7, hold: 1.6 },
    parts: a.parts.map((p) => ({ model: p.model, at: pq(p.m), ...(p.sy ? { sy: r5(p.sy) } : {}), ...(p.shape ? { shape: p.shape } : {}), ...(p.tone ? { tone: p.tone } : {}), ...(p.hide ? { hide: p.hide } : {}), ...(p.pocket ? { pocket: p.pocket } : {}) })),
    moves: a.moves,
  };
  console.log(`${a.id.padEnd(12)} ${a.parts.length} pièces, ${a.moves.length} gestes, boucle de ${(0.7 + total + 1.6 + 0.5).toFixed(1)} s`);
}
fs.writeFileSync(path.join(here, '..', 'assemblies.json'), `${JSON.stringify(file)}\n`);
