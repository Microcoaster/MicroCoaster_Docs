/* Construit data/scenes/lite.json : le montage du Starter Kit Lite, pièce par pièce.
   À relancer après toute modification :  node data/scenes/build-lite.mjs

   Le circuit est reconstitué sur la photo de la page 4 du manuel : une caméra a été calée sur la photo, puis chaque
   pièce a été posée jusqu'à ce que sa projection recouvre la pièce de la photo. Les pièces viennent de
   assets/models/legacy-kit.glb et s'assemblent par leurs points d'accroche (nœuds `snap_*` du modèle).

   Repère : millimètres, +Y vers le haut, +X dans le sens de marche sur le lift. L'origine est l'articulation du
   bout avant du bloc du lift (celui d'où part le lift), au niveau de la table. Vu de dessus, le circuit s'étend du
   côté -Z. Dans ce fichier, `w` vaut -Z et les caps se comptent de +X vers +w (sens inverse des aiguilles, vu de
   dessus). */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as T from '../../assets/vendor/three/three.module.min.js';
import { ISO, FACE, OTHER, WIDE, pos, clipOff, number, compose, marks, plates } from './views.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..', '..');
const V = (x, y, z) => new T.Vector3(x, y, z);
const Y = V(0, 1, 0);
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const dir = (h) => V(Math.cos(rad(h)), 0, -Math.sin(rad(h))); // cap h, à plat
const M4 = () => new T.Matrix4();
const TRACE = process.argv.includes('--trace');

/* ---------- Le modèle : points d'accroche de chaque pièce ---------- */

const glb = fs.readFileSync(path.join(root, 'assets', 'models', 'legacy-kit.glb'));
const gltf = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8'));
const MODELS = {};
for (const index of gltf.scenes[0].nodes) {
  const node = gltf.nodes[index];
  const snaps = {};
  const walk = (n, parent) => {
    const m = M4().compose(V(...(n.translation || [0, 0, 0])).multiplyScalar(1000), new T.Quaternion(...(n.rotation || [0, 0, 0, 1])), V(1, 1, 1));
    const local = parent.clone().multiply(m);
    if (n.extras && n.extras.snap) snaps[n.extras.id] = local;
    for (const c of n.children || []) walk(gltf.nodes[c], local);
  };
  for (const c of node.children || []) walk(gltf.nodes[c], M4());
  MODELS[node.name] = { snaps };
}
const snapOf = (model, id) => {
  const s = MODELS[model] && MODELS[model].snaps[id];
  if (!s) throw new Error(`${model} n'a pas d'accroche « ${id} »`);
  return s;
};

/* ---------- Les pièces posées ---------- */

const PART = {
  'platform-a': 'legacy-platform-a', 'platform-b': 'legacy-platform-b', 'platform-c': 'legacy-platform-c',
  'foot-a': 'legacy-feet-a', 'foot-b': 'legacy-feet-b', 'foot-c': 'legacy-feet-c', 'base-hex': 'legacy-fundament',
  'joint-a': 'legacy-joint-a', 'joint-b': 'legacy-joint-b', 'joint-c': 'legacy-joint-c', 'joint-d': 'legacy-joint-d',
  'hub-b': 'legacy-track-b', 'hub-c': 'legacy-track-c', 'tie-mount': 'legacy-spine-clip', tie: 'legacy-track-a',
  'lift-low': 'legacy-lift-segment-a', 'lift-straight': 'legacy-lift-segment-b', 'lift-top': 'legacy-lift-segment-c',
  'lift-end': 'legacy-lift-top',
};
const LETTER = { a: 'A', b: 'B', c: 'C', d: 'D', e: 'E' };
const MODEL_LENGTH = { a: 22.6, b: 36.2, c: 58.1, d: 94.3, e: 152.8 }; // longueurs des tubes dans le modèle
const LENGTH = { a: 23, b: 37, c: 59, d: 96, e: 156 }; // longueurs réelles : les tubes sont étirés à ces cotes
const pieces = [];
let tag = 'base';

function add(model, m, extra = {}) {
  const piece = { model, m: m.clone(), tag, ...extra };
  if (PART[model]) piece.part = PART[model];
  const sup = model.match(/^support-([a-e])$/);
  if (sup) Object.assign(piece, { part: 'legacy-support-beams', label: `Support-${LETTER[sup[1]]}`, sy: LENGTH[sup[1]] / MODEL_LENGTH[sup[1]], length: LENGTH[sup[1]] });
  if (model === 'screw-m2x4') Object.assign(piece, { part: 'legacy-m2-screws', label: 'M2x4' });
  pieces.push(piece);
  return piece;
}
const at = (piece, id) => piece.m.clone().multiply(snapOf(piece.model, id));
const posOf = (piece, id) => V().setFromMatrixPosition(at(piece, id));

/** Accroche `a` de la pièce sur l'accroche `b` de la cible : les axes +Y se font face, les axes +Z coïncident. */
const FLIP = M4().makeRotationZ(Math.PI);
function mate(model, a, target, b, roll = 0) {
  return at(target, b).multiply(FLIP).multiply(M4().makeRotationY(rad(roll))).multiply(snapOf(model, a).clone().invert());
}

/** Repère dont l'axe local `l1` suit `w1`, et l'axe local `l2` suit `w2` au mieux. */
function basis(a, b) {
  const e1 = a.clone().normalize();
  let e2 = b.clone().addScaledVector(e1, -b.dot(e1));
  if (e2.lengthSq() < 1e-9) e2 = (Math.abs(e1.y) < 0.9 ? Y.clone() : V(1, 0, 0)).addScaledVector(e1, -(Math.abs(e1.y) < 0.9 ? e1.y : e1.x));
  e2.normalize();
  return M4().makeBasis(e1, e2, e1.clone().cross(e2));
}
function oriented(origin, l1, w1, l2, w2) {
  const r = basis(w1, w2).multiply(basis(l1, l2).transpose());
  return r.setPosition(origin);
}
/** Pièce de révolution (support, joint, embase) : son axe local +Y suit `axis`, depuis `origin`. */
const along = (origin, axis, ref = V(1, 0, 0)) => oriented(origin, Y, axis, V(1, 0, 0), ref);
/** Pièce de voie : +X dans le sens de marche, +Y selon la normale de la voie. */
const onTrack = (p, tangent, normal) => oriented(p, V(1, 0, 0), tangent, Y, normal);

/* =====================================================================================================================
   CHAPITRE 1 : LA BASE
   ===================================================================================================================== */

/* Le bloc du lift à manivelle n'existe pas dans le modèle : la visionneuse le dessine (assets/js/scene.js) d'après
   les cotes ci-dessous, relevées sur les photos des pages 4 et 5. Repère du bloc : l'origine est son articulation
   avant, +X vers le lift ; le bloc s'étend vers -X. */
const UNIT = {
  length: 138.6, // d'une articulation à l'autre
  entryX: -75, // où la voie entre dans le bloc, à plat
  exitX: -22.4, // où le berceau s'arrête : juste avant le premier segment du lift, sans le toucher
  railY: 46, // hauteur de l'axe des rails sur le bloc
  sprocketX: -45.4, // l'axe du pignon de la chaîne
};
tag = 'unit';
const unit = add('crank-unit', M4(), { free: true });
tag = 'base';

/* La ligne de plateformes, fermée sur le bloc du lift. Chaque entrée : type et cap de la pièce, en degrés. Les caps
   sont ceux mesurés sur la photo (vue redressée de dessus, au degré près). La ligne part de l'articulation avant du
   bloc, passe sous le lift, fait le tour du premier lobe, se resserre, fait le tour du second lobe et revient à
   l'articulation arrière du bloc. Les trois plateformes cachées par le lift sur la photo sont celles qui ferment la
   boucle : leurs caps sont calculés pour cela. */
const TAIL = [
  ['a', 95], ['a', 148], ['a', 145], ['a', 196], // le bout du premier lobe
  ['b', 210], ['a', 190], ['a', 192.5], ['a', 154], ['b', 152], // devant, jusqu'à la taille
  ['a', 168], ['a', 198], ['a', 221.5], ['a', 254.5], ['a', 278.5], ['a', 311], ['a', 339], // le second lobe
];
const LEN = { a: 45.8, b: 75.2, c: 138.2 };
const HEAD = [['a', 0], ['c', 0], ['a', 0]]; // sous le lift ; la troisième porte les deux pieds du chevalet
const HIDDEN = (() => {
  let end = V(-UNIT.length, 0, 0);
  for (const [type, h] of [...TAIL].reverse()) end = end.addScaledVector(dir(h), -LEN[type]);
  const chord = end.sub(V(LEN.a * 2 + LEN.c, 0, 0));
  const mid = deg(Math.atan2(-chord.z, chord.x));
  const open = deg(Math.acos((chord.length() / LEN.a - 1) / 2));
  return [['a', mid - open], ['a', mid], ['a', mid + open]];
})();
const LOOP = [...HEAD, ...HIDDEN, ...TAIL];
const platforms = [];
{
  let p = V(0, 0, 0);
  for (const [type, h] of LOOP) {
    const model = `platform-${type}`;
    const piece = add(model, M4().makeRotationY(rad(h)).setPosition(p), { heading: h });
    platforms.push(piece);
    p = p.clone().addScaledVector(dir(h), LEN[type]);
  }
  // La boucle doit revenir sur l'articulation arrière du bloc.
  const gap = p.clone().sub(V(-UNIT.length, 0, 0));
  console.log(`boucle de ${platforms.length} plateformes, écart de fermeture x ${gap.x.toFixed(1)} z ${gap.z.toFixed(1)} mm`);
}
const holeIds = (p) => Object.keys(MODELS[p.model].snaps).filter((id) => id.startsWith('hole_'));
const slotIds = (p) => Object.keys(MODELS[p.model].snaps).filter((id) => id.startsWith('slot_'));

/* =====================================================================================================================
   LE LIFT
   ===================================================================================================================== */

/* Les segments du lift sont ceux du modèle 3D, avec tous leurs détails. Le modèle les cintre à 45° ; sur la photo, le
   lift du Lite monte à 30° et ses segments cintrés sont plus courts (35 mm entre deux raccords, contre 54 et 70 dans le
   modèle). Les segments cintrés du modèle sont donc recintrés à l'angle et au rayon relevés sur la photo (`bend` : la
   visionneuse enroule le même maillage sur le nouvel arc) ; le segment droit et le bout sont ceux du modèle, tels quels. */
const LIFT_START = -22; // où le segment A commence, à plat sur le bloc
const LIFT_RADIUS = 67;
const MODEL_BEND = { 'lift-low': [45, 69.3], 'lift-top': [-45, 89.2] }; // angle et rayon des segments cintrés du modèle
const LIFT_PARTS = [
  ['lift-low', { bend: 30.5, radius: LIFT_RADIUS }], // 30,5° : un demi-degré de plus que la pente relevée, pour que le chevalet (deux Feet-A, deux Support-D) arrive juste sous la crête
  ['lift-straight', { length: 165.4 }],
  ['lift-top', { bend: -26.5, radius: 77.1 }], // la crête : sur la photo, le premier coude s'arrête un peu avant l'horizontale
  ['lift-top', { bend: -30, radius: LIFT_RADIUS }],
  ['lift-end', { length: 16.2 }],
];
const sweepOut = (sw) => {
  if (!sw.bend) return M4().makeTranslation(sw.length, 0, 0);
  const a = rad(Math.abs(sw.bend)), s = Math.sign(sw.bend);
  return M4().makeTranslation(sw.radius * Math.sin(a), s * sw.radius * (1 - Math.cos(a)), 0).multiply(M4().makeRotationZ(rad(sw.bend)));
};
/* La patte de raccord au bout de chaque segment du modèle : elle dépasse sur le segment suivant, de chaque côté.
   x le long de la voie depuis le raccord, y sous l'axe des rails, z la face extérieure de la patte. */
const LAP = { x0: -3.4, x1: 4.4, y0: -14.8, y1: -7.8, y: -11.3, z: 6, screws: [-1.5, 2.5], ends: 6 };
/* Les pattes du bloc à manivelle, qui prennent le premier segment entre elles (cotes depuis le début du lift et l'axe des rails). */
const UNIT_LAP = { x0: -3.4, x1: 5.2, y0: -13.4, y1: -2.2, z0: 5.3, z1: 8, screwX: 2.6, screws: [-4.4, -10.4] };
const LIFT = [];
tag = 'lift';
{
  let m = M4().makeTranslation(LIFT_START, UNIT.railY, 0);
  for (const [model, sweep] of LIFT_PARTS) {
    const piece = add(model, m, { sweep, ...(sweep.bend ? { bend: { from: MODEL_BEND[model], to: [sweep.bend, sweep.radius], ends: LAP.ends } } : {}) });
    piece.out = m.clone().multiply(sweepOut(sweep));
    LIFT.push(piece);
    m = piece.out;
  }
}

const liftOut = LIFT[LIFT.length - 1].out;
const liftEnd = { P: V().setFromMatrixPosition(liftOut), t: V(1, 0, 0).transformDirection(liftOut), n: V(0, 1, 0).transformDirection(liftOut) };
const STEP = 2; // pas des tracés, en millimètres
/* Le tour complet des rails passe aussi sur le bloc et sur le lift. */
const LIFTPATH = [];
{
  const push = (P, n) => LIFTPATH.push({ P, n });
  for (let x = UNIT.entryX; x < LIFT_START - 0.01; x += STEP) push(V(x, UNIT.railY, 0), Y.clone());
  for (const piece of LIFT) {
    const sw = piece.sweep, len = sw.bend ? rad(Math.abs(sw.bend)) * sw.radius : sw.length, n = Math.max(1, Math.round(len / STEP));
    for (let i = 0; i < n; i++) {
      const k = i / n;
      const local = !i ? M4() : sw.bend ? sweepOut({ bend: sw.bend * k, radius: sw.radius }) : M4().makeTranslation(sw.length * k, 0, 0);
      const m = piece.m.clone().multiply(local);
      push(V().setFromMatrixPosition(m), V(0, 1, 0).transformDirection(m));
    }
  }
  push(liftEnd.P.clone(), liftEnd.n.clone());
}

/* =====================================================================================================================
   LA PHOTO
   La caméra calée sur la photo de la page 4 (2525 × 1829 px) : focale en pixels, centre, axes (lignes : droite, bas,
   avant) et position, en millimètres dans le repère de la scène. Elle sert à poser chaque pièce sous son image :
   `atDistance` rend le point de la droite de visée d'un pixel qui se trouve à une distance donnée d'un point connu.
   ===================================================================================================================== */

const PHOTO = {
  f: 3960.7, cx: 1262.5, cy: 914.5,
  R: [[-0.754357, -0.040608, 0.655208], [-0.233306, -0.916341, -0.325404], [0.613608, -0.398334, 0.681774]],
  C: [-507.9, 379.19, -656.27],
};
const EYE = V(...PHOTO.C);
const photoRay = (u, v) => {
  const a = (u - PHOTO.cx) / PHOTO.f, b = (v - PHOTO.cy) / PHOTO.f, R = PHOTO.R;
  return V(R[0][0] * a + R[1][0] * b + R[2][0], R[0][1] * a + R[1][1] * b + R[2][1], R[0][2] * a + R[1][2] * b + R[2][2]).normalize();
};
const atHeight = (u, v, y) => { const d = photoRay(u, v); return EYE.clone().addScaledVector(d, (y - EYE.y) / d.y); };
function atDistance(Q, r, u, v, far = false) {
  const d = photoRay(u, v), oc = EYE.clone().sub(Q);
  const b = oc.dot(d), disc = b * b - (oc.lengthSq() - r * r);
  if (disc < 0) { // la visée passe à côté : le point le plus proche, ramené à la bonne distance
    const near = EYE.clone().addScaledVector(d, -b);
    return Q.clone().add(near.sub(Q).setLength(r));
  }
  return EYE.clone().addScaledVector(d, -b + (far ? 1 : -1) * Math.sqrt(disc));
}
const toPhoto = (P) => {
  const q = P.clone().sub(EYE), R = PHOTO.R;
  const x = R[0][0] * q.x + R[0][1] * q.y + R[0][2] * q.z, y = R[1][0] * q.x + R[1][1] * q.y + R[1][2] * q.z, z = R[2][0] * q.x + R[2][1] * q.y + R[2][2] * q.z;
  return [Math.round(PHOTO.f * x / z + PHOTO.cx), Math.round(PHOTO.f * y / z + PHOTO.cy)];
};

/* =====================================================================================================================
   LES SUPPORTS
   Cotes d'empilement, relevées sur la photo : un Fundament posé dans le trou d'une plateforme ; un tube planté dans le
   Fundament ; un Joint-A coiffe le bout d'un tube (le tube entre de TUBE_IN dans le joint) ou se pose sur le Fundament ;
   deux Joint-A boulonnés font une articulation ; une tête Track-B se plante dans un Joint-A, une tête Track-C dans un
   tube ; le clip de la spine se visse sur la tête.
   ===================================================================================================================== */

const SEAT = 5.6, FUND = 8.3, JA = 7.5, HUB = 9.4, CLIP = 15.2, JB = 14.7;
/* Trois cotes d'emboîtement. Le premier relevé, celui qui a donné le tracé de la voie, les avait lues sur la photo
   (SURVEY) ; les pièces sont montées avec celles du modèle 3D (FITTED), pour que chaque téton entre dans son logement
   sans traverser sa voisine : le téton d'un Joint-A descend au fond du logement du Fundament, un tube bute contre le
   corps du Joint-A, la tête Track-B bute contre le corps du Joint-A. */
const SURVEY = { SLEEVE: 7.4, TUBE_IN: 3.5, GAP: 3.5 }, FITTED = { SLEEVE: 4.7, TUBE_IN: 0, GAP: 0 };
let { SLEEVE, TUBE_IN, GAP } = FITTED;
let HEAD_B = JA + GAP + HUB + CLIP; // du boulon de l'articulation à l'axe de la voie
const stack = (c) => { ({ SLEEVE, TUBE_IN, GAP } = c); HEAD_B = JA + GAP + HUB + CLIP; };
const HEAD_C = HUB + CLIP; // du bout du tube à l'axe de la voie
const KNOTS = {}; // points de passage de la voie donnés par les têtes des supports
/* Le jeu de chaque support, pour que sa tête arrive sous la voie sans la déplacer : de combien une tête Track-B est tirée
   sur le téton de son Joint-A (4 mm au plus, sur 7,4), ou de combien le tube du bas d'un poteau épaulé descend dans
   l'alésage du Fundament (jusqu'à la plateforme, 5,6 mm : l'alésage, 6,1 mm de rayon, laisse passer le tube, 5,9). */
/* Sur un pied, le Joint-A est posé accroche sur accroche, son épaulement au fond du logement du Fundament : c'est la
   hauteur du boulon que montre la photo. Sur une plateforme, son téton reste posé au fond du logement (SLEEVE). */
const ON_FOOT = SEAT - FUND;
const SLACK = {}, SLACK_RANGE = { head: [0, 4], tube: [-SEAT, 0] };
const AIM = {}; // une fois la voie tracée : l'axe de chaque tête ({ a }) et le sens de la voie au-dessus d'elle ({ t })
const JOINTS = []; // les emboîtements, pour le contrôle final
const TRACE_LOG = [];
const trace = (...a) => { if (TRACE) console.log(...a); };

const holeOf = (i, k = 0) => posOf(platforms[i], holeIds(platforms[i])[k]);
/** Note un emboîtement pour le contrôle final : l'accroche `a` de la pièce A est sur l'accroche `b` de la pièce B, à `depth` mm le long de l'axe de B. */
const joint = (kind, A, a, B, b, depth = 0, hinge = false) => JOINTS.push({ kind, A, a, B, b, depth, hinge });
/** Un Fundament dans le trou d'une plateforme, ou sur l'œil d'un pied. */
function fundament(on, id, heading = 0) {
  const base = posOf(on, id);
  const piece = add('base-hex', M4().makeRotationY(rad(heading)).setPosition(base));
  joint(on.model.startsWith('foot') ? 'Fundament sur pied' : 'Fundament sur plateforme', piece, 'bottom', on, id);
  return { piece, socket: base.clone().add(V(0, SEAT, 0)), top: base.clone().add(V(0, FUND, 0)) };
}
/** Un tube de lettre donnée, de `origin` le long de `axis`. Rend son autre bout. */
function tube(letter, origin, axis) {
  const piece = add(`support-${letter}`, along(origin, axis));
  const end = origin.clone().addScaledVector(axis, LENGTH[letter]);
  end.piece = piece;
  return end;
}
const hingeOf = (a, b) => { const h = a.clone().cross(b); return h.lengthSq() < 1e-6 ? V(1, 0, 0) : h.normalize(); };
/** Articulation de deux Joint-A autour du boulon `Q` : l'un arrive le long de `inAxis`, l'autre repart le long de `outAxis`. Rend les deux. */
function elbow(Q, inAxis, outAxis) {
  const h = hingeOf(inAxis, outAxis);
  const lower = add('joint-a', along(Q.clone().addScaledVector(inAxis, -JA), inAxis, h));
  const upper = add('joint-a', along(Q.clone().addScaledVector(outAxis, JA), outAxis.clone().negate(), h.clone().negate()));
  joint('articulation', upper, 'pivot', lower, 'pivot', 0, true);
  return { lower, upper };
}
const inTube = (j, t, end) => joint('Joint-A sur tube', j, 'plug', t, end, -TUBE_IN);
/** Tête Track-B au bout d'une articulation : rend le point de la voie. */
function headB(name, Q, n, e) {
  const gap = GAP + (SLACK[name] || 0), R = HEAD_B + (SLACK[name] || 0);
  const head = add('hub-b', along(Q.clone().addScaledVector(n, JA + gap), n, AIM[name] ? AIM[name].t : undefined));
  joint('tête Track-B sur Joint-A', head, 'socket', e.upper, 'plug', gap);
  KNOTS[name] = { P: Q.clone().addScaledVector(n, R), n: n.clone(), pivot: Q.clone(), R, head, slack: 'head' };
}
function headC(name, end, n, Q, R) {
  const head = add('hub-c', along(end, n, AIM[name] ? AIM[name].t : undefined));
  joint('tête Track-C sur tube', head, 'plug', end.piece, 'end_b');
  KNOTS[name] = { P: end.clone().addScaledVector(n, HEAD_C), n: n.clone(), pivot: Q.clone(), R, head, slack: 'tube' };
}
/** Un pied accroché à la fente d'une plateforme, du côté `side` (-1 : côté caméra de la photo, +1 : l'autre). Rend la pièce. */
function foot(type, platform, slotIndex, side) {
  const ids = slotIds(platforms[platform]).filter((id) => id.endsWith(String(slotIndex + 1)));
  const out = (m) => V(0, 1, 0).transformDirection(m);
  const id = ids.sort((a, b) => side * (out(at(platforms[platform], a)).z - out(at(platforms[platform], b)).z))[1];
  const slot = at(platforms[platform], id);
  const o = out(slot), from = V().setFromMatrixPosition(slot);
  const reach = -snapOf(`foot-${type}`, 'tongue').elements[12];
  const center = from.clone().addScaledVector(o, reach);
  const piece = add(`foot-${type}`, oriented(center, V(-1, 0, 0), o.clone().negate(), Y, Y));
  joint('pied sur plateforme', piece, 'tongue', platforms[platform], id);
  trace('pied', type, platform, 'fente', from.toArray().map(Math.round), 'vers', o.toArray().map((x) => x.toFixed(2)), 'centre', center.toArray().map(Math.round), toPhoto(center));
  return piece;
}

if (TRACE) {
  for (const [label, x, z, list] of [['centre', 97, -78, [10, 11, 12]], ['taille', -30, -78, [12, 13, 14]], ['chevalet', 190, -60, [1, 2, 3]]]) {
    const found = [];
    for (const i of list) for (const id of slotIds(platforms[i])) for (const type of ['a', 'b', 'c']) {
      const m = at(platforms[i], id), o = V(0, 1, 0).transformDirection(m), c = V().setFromMatrixPosition(m).addScaledVector(o, -snapOf(`foot-${type}`, 'tongue').elements[12]);
      found.push([Math.hypot(c.x - x, c.z - z).toFixed(0), i, id, type, Math.round(c.x), Math.round(c.z)].join(' '));
    }
    console.log('pieds possibles', label, found.sort((a, b) => parseFloat(a) - parseFloat(b)).slice(0, 4).join(' | '));
  }
}

/* Support direct : Fundament, deux Joint-A, tête Track-B. `px` : où l'axe de la voie passe au-dessus de la tête, sur la photo. */
function direct(name, platform, px, far = false) {
  tag = 'fund';
  const f = fundament(platforms[platform], holeIds(platforms[platform])[0], platforms[platform].heading);
  tag = `sup:${name}`;
  const Q = f.top.clone().add(V(0, SLEEVE + JA, 0));
  const n = AIM[name] ? AIM[name].a.clone() : atDistance(Q, HEAD_B, px[0], px[1], far).sub(Q).normalize();
  const e = elbow(Q, Y, n);
  joint('Joint-A sur Fundament', e.lower, 'plug', f.piece, 'top', FUND - SEAT + SLEEVE);
  headB(name, Q, n, e);
}
/* Poteau : Fundament, tube vertical, articulation, tête Track-B. */
function post(name, platform, letter, px, far = false) {
  tag = 'fund';
  const f = fundament(platforms[platform], holeIds(platforms[platform])[0], platforms[platform].heading);
  tag = `sup:${name}`;
  const top = tube(letter, f.socket, Y);
  joint('tube dans Fundament', top.piece, 'end_a', f.piece, 'top');
  const Q = top.clone().add(V(0, JA - TUBE_IN, 0));
  const n = AIM[name] ? AIM[name].a.clone() : atDistance(Q, HEAD_B, px[0], px[1], far).sub(Q).normalize();
  const e = elbow(Q, Y, n);
  inTube(e.lower, top.piece, 'end_b');
  headB(name, Q, n, e);
}
/* Poteau en deux tubes, épaulé par une jambe de force : Fundament, tube vertical, articulation, second tube incliné,
   tête Track-C ; la jambe part d'un pied (Fundament, articulation, tube) et se boulonne sur un Joint-B serré sur le
   second tube. */
function braced(name, platform, lower, upper, px, far, footSpec, braceLetter, footSleeve = SLEEVE) {
  tag = 'fund';
  const f = fundament(platforms[platform], holeIds(platforms[platform])[0], platforms[platform].heading);
  tag = `sup:${name}`;
  const slack = SLACK[name] || 0; // de combien le tube du bas descend dans l'alésage du Fundament
  const top = tube(lower, f.socket.clone().add(V(0, slack, 0)), Y);
  joint('tube dans Fundament', top.piece, 'end_a', f.piece, 'top', slack);
  const Q = top.clone().add(V(0, JA - TUBE_IN, 0));
  const reach = JA - TUBE_IN + LENGTH[upper] + HEAD_C;
  const a = AIM[name] ? AIM[name].a.clone() : atDistance(Q, reach, px[0], px[1], far).sub(Q).normalize();
  const e = elbow(Q, Y, a);
  inTube(e.lower, top.piece, 'end_b');
  const start = Q.clone().addScaledVector(a, JA - TUBE_IN);
  const end = tube(upper, start, a);
  inTube(e.upper, end.piece, 'end_a');
  headC(name, end, a, Q, reach);
  // La jambe de force.
  tag = 'feet';
  const shoe = foot(footSpec[0], footSpec[1], footSpec[2], footSpec[3]);
  tag = 'fund';
  const ff = fundament(shoe, 'seat', 0);
  tag = `sup:${name}`;
  const Qb = ff.top.clone().add(V(0, footSleeve + JA, 0));
  /* Le collier glisse le long du second tube (`k`, sa distance au bas du tube), et la jambe s'emmanche plus ou moins sur
     les tétons de ses deux Joint-A (`push`, de combien le tube dépasse la base du téton : 0, le tube bute contre le
     corps du joint). On prend le collier le plus haut possible avec des tubes emmanchés à fond ou presque. */
  const COLLAR = [6, LENGTH[upper] - 6], PUSH = [-4, 0.3];
  const reachOf = (k) => {
    const K = Q.clone().addScaledVector(a, JA - TUBE_IN + k);
    const e2 = Qb.clone().sub(K); e2.addScaledVector(a, -e2.dot(a)).normalize();
    const pivot = K.clone().addScaledVector(e2, JB);
    return { K, e: e2, pivot, k, push: (LENGTH[braceLetter] + 2 * JA - pivot.distanceTo(Qb)) / 2 };
  };
  let best = null;
  for (let k = COLLAR[1]; k >= COLLAR[0] - 1e-9; k -= 0.25) {
    const r = reachOf(k);
    if (!best || Math.abs(r.push) < Math.abs(best.push) - 1e-9) best = r;
    if (Math.abs(r.push) <= 1) { best = r; break; }
  }
  if (AIM[name] && (best.push < PUSH[0] || best.push > PUSH[1])) throw new Error(`la jambe de force de ${name} ne se ferme pas : il faudrait emmancher le tube de ${best.push.toFixed(1)} mm`);
  const b = best.pivot.clone().sub(Qb).normalize();
  const eb = elbow(Qb, Y, b);
  joint('Joint-A sur Fundament', eb.lower, 'plug', ff.piece, 'top', FUND - SEAT + footSleeve);
  const braceEnd = tube(braceLetter, Qb.clone().addScaledVector(b, JA - best.push), b);
  joint('Joint-A sur tube', eb.upper, 'plug', braceEnd.piece, 'end_a', -best.push);
  const hb = best.e.clone().cross(a).normalize();
  const collar = add('joint-b', oriented(best.K, Y, a, V(1, 0, 0), best.e));
  joint('Joint-B sur tube', collar, 'clamp', end.piece, 'axis');
  const last = add('joint-a', along(best.pivot.clone().addScaledVector(b, -JA), b, hb));
  joint('Joint-A sur tube', last, 'plug', braceEnd.piece, 'end_b', -best.push);
  joint('jambe de force sur Joint-B', last, 'pivot', collar, 'pivot', 0, true);
  BRACE[name] = `collier à ${best.k.toFixed(1)} mm du bas du tube, tube emmanché de ${best.push.toFixed(2)} mm`;
}
const BRACE = {};

/* Les sept supports de la voie, dans le sens de marche après le lift. Les numéros sont ceux des plateformes dans la
   boucle (0 : la première après le bloc). */
const S = {
  backLeft: { platform: 5 }, frontLeft: { platform: 8 }, centre: { platform: 11 }, waist: { platform: 13 },
  right1: { platform: 15 }, right2: { platform: 17 }, right3: { platform: 20 },
};
let SURVEYING = true;
function supports() {
  for (const k of Object.keys(KNOTS)) delete KNOTS[k];
  post('backLeft', 5, 'c', [434, 453]);
  post('frontLeft', 8, 'a', [322, 705]);
  if (SURVEYING) {
    // Première passe : la composition du premier relevé, qui a donné le tracé de la voie.
    braced('centre', 11, 'a', 'b', [852, 656], false, ['b', 11, 0, 1], 'c');
    braced('waist', 13, 'a', 'b', [1246, 845], false, ['b', 13, 0, 1], 'c');
  } else {
    braced('centre', 11, 'a', 'a', [852, 656], false, ['b', 11, 0, 1], 'c', ON_FOOT);
    braced('waist', 13, 'a', 'a', [1246, 845], false, ['b', 13, 0, 1], 'b', ON_FOOT);
  }
  direct('right1', 15, [1392, 1140]);
  direct('right2', 17, [1832, 1198]);
  direct('right3', 20, [2122, 1066]);
}

/* Le chevalet du lift : deux pieds accrochés à la plateforme qui suit la Platform-C, sur chacun un Fundament, une
   articulation, un Support-D, une articulation ; un Support-A horizontal réunit les deux têtes et porte le Joint-D,
   dont le berceau reçoit le lift. */
const BELLY = 18.8, CRADLE = 8; // du dessous de la poutre du lift à l'axe des rails ; du tube au berceau du Joint-D
const TRESTLE = { x: 201, half: LENGTH.a / 2 + JA - TUBE_IN, leg: 'd', in: 0, foot: ['a', 2, 0], sleeve: ON_FOOT }; // `foot` : type de pied, plateforme, fente ; `in` : emmanchement des tubes des jambes
{
  const span = LENGTH[TRESTLE.leg] + 2 * (JA - TRESTLE.in);
  /* Où le chevalet touche le lift : la barre du haut est à hauteur fixe au-dessus des pieds (les jambes ont une longueur),
     et le berceau du Joint-D doit porter le dessous de la poutre. Le long du lift, près de l'endroit lu sur la photo,
     un seul point convient. */
  {
    const feetAt = [-1, 1].map((side) => {
      const [type, platform, slotIndex] = TRESTLE.foot;
      const ids = slotIds(platforms[platform]).filter((id) => id.endsWith(String(slotIndex + 1)));
      const out = (m) => V(0, 1, 0).transformDirection(m);
      const id = ids.sort((a, b) => side * (out(at(platforms[platform], a)).z - out(at(platforms[platform], b)).z))[1];
      const slot = at(platforms[platform], id);
      return V().setFromMatrixPosition(slot).addScaledVector(out(slot), -snapOf(`foot-${type}`, 'tongue').elements[12]).add(V(0, 4 + FUND + TRESTLE.sleeve + JA, 0));
    });
    const miss = (q) => {
      const B = q.P.clone().addScaledVector(q.n, -(BELLY + CRADLE));
      const Q = feetAt[0], dx = B.x - Q.x, dz = -TRESTLE.half - Q.z;
      return { B, f: B.y - (Q.y + Math.sqrt(span * span - dx * dx - dz * dz)) };
    };
    let best = null;
    for (let i = 0; i < LIFTPATH.length - 1; i++) {
      const a = miss(LIFTPATH[i]), b = miss(LIFTPATH[i + 1]);
      if (Number.isNaN(a.f) || Number.isNaN(b.f) || a.f * b.f > 0) continue;
      const u = a.f / (a.f - b.f), B = a.B.clone().lerp(b.B, u), n = LIFTPATH[i].n.clone().lerp(LIFTPATH[i + 1].n, u).normalize();
      if (!best || Math.abs(B.x - TRESTLE.x) < Math.abs(best.B.x - TRESTLE.x)) best = { B, n };
    }
    console.log(`chevalet : barre à x ${best.B.x.toFixed(1)} (lu sur la photo : ${TRESTLE.x}), y ${best.B.y.toFixed(1)}`);
    TRESTLE.x = best.B.x;
    TRESTLE.n = best.n;
  }
  let barY = 0;
  const heads = [];
  for (const side of [-1, 1]) {
    tag = 'feet';
    const shoe = foot(...TRESTLE.foot, side);
    tag = 'fund';
    const f = fundament(shoe, 'seat', 0);
    tag = 'trestle';
    const Q = f.top.clone().add(V(0, TRESTLE.sleeve + JA, 0));
    const dx = TRESTLE.x - Q.x, dz = side * TRESTLE.half - Q.z;
    const top = V(TRESTLE.x, Q.y + Math.sqrt(span * span - dx * dx - dz * dz), side * TRESTLE.half);
    const leg = top.clone().sub(Q).normalize();
    const e = elbow(Q, Y, leg);
    joint('Joint-A sur Fundament', e.lower, 'plug', f.piece, 'top', FUND - SEAT + TRESTLE.sleeve);
    const legEnd = tube(TRESTLE.leg, Q.clone().addScaledVector(leg, JA - TRESTLE.in), leg);
    joint('Joint-A sur tube', e.upper, 'plug', legEnd.piece, 'end_a', -TRESTLE.in);
    const e2 = elbow(top, leg, V(0, 0, -side));
    joint('Joint-A sur tube', e2.lower, 'plug', legEnd.piece, 'end_b', -TRESTLE.in);
    heads.push(e2.upper);
    barY = top.y;
    trace('chevalet', side, 'boulon bas', toPhoto(Q), 'boulon haut', toPhoto(top), 'y', top.y.toFixed(1));
  }
  tag = 'trestle';
  const bar = tube('a', V(TRESTLE.x, barY, -LENGTH.a / 2), V(0, 0, 1));
  inTube(heads[0], bar.piece, 'end_a');
  inTube(heads[1], bar.piece, 'end_b');
  const saddle = add('joint-d', oriented(V(TRESTLE.x, barY, 0), V(0, 0, 1), V(0, 0, 1), Y, TRESTLE.n));
  joint('Joint-D sous le lift', saddle, 'cradle', null, 'belly');
  joint('Joint-D sur tube', saddle, 'clamp', bar.piece, 'axis');
  TRESTLE.saddle = saddle;
  TRESTLE.y = barY;
}

/* =====================================================================================================================
   LA VOIE
   L'axe de la voie (à mi-distance des deux rails) passe par le bout du lift, par la tête de chaque support et par des
   points relevés sur la photo entre les supports ; il arrive à plat dans le bloc. Le dévers est celui des têtes : la
   normale de la voie suit l'axe de chaque tête, et tourne en douceur de l'une à l'autre. Il est nul au bout du lift
   et à l'entrée du bloc.
   ===================================================================================================================== */

/* Première passe : les supports visés d'après la photo donnent les points de passage de la voie. Leurs pièces sont
   retirées ensuite : une fois la voie tracée, chaque support est remonté en visant la voie (voir plus bas). */
const BEFORE_SUPPORTS = [pieces.length, JOINTS.length];
const dry = () => { supports(); pieces.length = BEFORE_SUPPORTS[0]; JOINTS.length = BEFORE_SUPPORTS[1]; };
stack(SURVEY);
dry();
const SURVEYED = { ...KNOTS };

const unitIn = { P: V(UNIT.entryX, UNIT.railY, 0), t: V(1, 0, 0), n: Y.clone() };
/* Un point relevé sur la photo, entre deux supports : sa hauteur est interpolée entre celles de ses voisins (plus `dy`). */
const free = (u, v, dy = 0, bank = null) => ({ u, v, dy, bank }); // `bank` : dévers lu sur la photo, en degrés, positif vers la gauche du sens de marche
const COURSE = [
  { P: liftEnd.P, n: liftEnd.n }, { P: liftEnd.P.clone().addScaledVector(liftEnd.t, 14 - 5.2), n: liftEnd.n }, // 5,2 mm : le bout du lift du modèle est plus long que celui du premier relevé, la voie part du même point
  free(700, 296, 0, 3), free(611, 346, 0, 10), free(513, 397, 0, 20),
  { ...KNOTS.backLeft, bank: 28 }, // le dévers se lit à l'écart des deux rails : la tête, elle, penche davantage
  free(378, 500, 0, 42), free(325, 552, 0, 58), free(305, 602, 0, 66), free(308, 645, 0, 66), free(325, 675, 0, 58),
  KNOTS.frontLeft,
  free(440, 727), free(540, 722), free(620, 708), free(700, 683), free(806, 661),
  KNOTS.centre,
  free(925, 652), free(1019, 663), free(1092, 695), free(1157, 740), free(1207, 789),
  KNOTS.waist,
  free(1279, 895), free(1313, 957), free(1355, 1010),
  KNOTS.right1,
  free(1540, 1172), free(1698, 1205),
  KNOTS.right2,
  free(1960, 1170), free(2075, 1100),
  KNOTS.right3,
  free(2114, 1012), free(2082, 960), free(2010, 920),
  { P: unitIn.P.clone().addScaledVector(unitIn.t, -14), n: unitIn.n }, { P: unitIn.P, n: unitIn.n },
];
COURSE.forEach((k, i) => {
  if (k.P) return;
  let a = i, b = i;
  while (!COURSE[a].P) a--;
  while (!COURSE[b].P && !('P' in COURSE[b] && COURSE[b].P)) b++;
  let end = i;
  while (COURSE[end].u !== undefined) end++;
  const y = COURSE[a].P.y + ((COURSE[end].P.y - COURSE[a].P.y) * (i - a)) / (end - a) + k.dy;
  k.Q = atHeight(k.u, k.v, y);
});
COURSE.forEach((k) => { if (k.Q) { k.P = k.Q; } });
COURSE.forEach((k, i) => {
  if (k.bank === null || k.bank === undefined) return;
  const t = COURSE[i + 1].P.clone().sub(COURSE[i - 1].P).normalize();
  const left = Y.clone().cross(t).normalize(), up = t.clone().cross(left).normalize();
  k.n = up.multiplyScalar(Math.cos(rad(k.bank))).addScaledVector(left, Math.sin(rad(k.bank))).normalize();
});
const PATH = []; // { P, t, n } tous les STEP mm
{
  // Les normales manquantes : interpolées entre les voisines connues, le long de la voie.
  const acc = [0];
  for (let i = 1; i < COURSE.length; i++) acc.push(acc[i - 1] + COURSE[i].P.distanceTo(COURSE[i - 1].P));
  COURSE.forEach((k, i) => {
    if (k.n) return;
    let a = i, b = i;
    while (!COURSE[a].n) a--;
    while (!COURSE[b].n || b === i) b++;
    const w = (acc[i] - acc[a]) / (acc[b] - acc[a]);
    k.ni = COURSE[a].n.clone().lerp(COURSE[b].n, w * w * (3 - 2 * w)).normalize();
  });
  const curve = new T.CatmullRomCurve3(COURSE.map((k) => k.P), false, 'centripetal');
  const normals = new T.CatmullRomCurve3(COURSE.map((k) => k.n || k.ni), false, 'catmullrom', 0.5);
  const fine = [];
  const M = COURSE.length * 60;
  for (let i = 0; i <= M; i++) fine.push({ P: curve.getPoint(i / M), n: normals.getPoint(i / M) });
  let s = 0, next = 0;
  for (let i = 0; i < fine.length; i++) {
    if (i) s += fine[i].P.distanceTo(fine[i - 1].P);
    if (s >= next || i === fine.length - 1) { PATH.push(fine[i]); next += STEP; }
  }
  // Les points sont relevés à la main : un lissage léger de l'axe, plus large du dévers, efface leurs à-coups. Les
  // deux bouts ne bougent pas : la voie y prolonge le lift et le bloc.
  const smooth = (key, half, passes) => {
    for (let pass = 0; pass < passes; pass++) {
      const before = PATH.map((q) => q[key].clone());
      PATH.forEach((q, i) => {
        const reach = Math.min(half, i, PATH.length - 1 - i);
        if (!reach) return;
        const sum = V();
        for (let j = -reach; j <= reach; j++) sum.add(before[i + j]);
        q[key] = sum.multiplyScalar(1 / (2 * reach + 1));
      });
    }
  };
  smooth('P', 8, 3);
  smooth('n', 16, 3);
  const frame = () => PATH.forEach((q, i) => {
    const a = PATH[Math.max(0, i - 1)].P, b = PATH[Math.min(PATH.length - 1, i + 1)].P;
    q.t = b.clone().sub(a).normalize();
    q.n = q.n.clone().addScaledVector(q.t, -q.n.dot(q.t)).normalize();
  });
  frame();
  /* La voie passe exactement sur chaque tête. Une tête pivote autour du boulon de son articulation : son clip décrit une
     sphère autour de ce boulon, et l'axe de la tête est perpendiculaire à la voie. Pour chaque tête, on prend le point
     de la voie qui demande le plus petit déplacement, surtout tel qu'on le voit sur la photo (la photo ne dit rien de
     la profondeur : un déplacement le long de sa visée compte moitié moins). Le déplacement de chaque tête est ensuite
     réparti en douceur jusqu'aux têtes voisines, au bout du lift et à l'entrée du bloc, qui ne bougent pas : la voie
     garde son allure, sans bosse, et sa direction sur chaque tête ne change pas. Le dévers suit l'axe des têtes. */
  const DEEP = 0.5; // ce que pèse un millimètre le long de la visée, contre un millimètre en travers
  const report = {};
  // Les boulons et les portées sont ceux des supports tels qu'ils sont montés (cotes du modèle), non ceux du premier relevé.
  stack(FITTED);
  SURVEYING = false;
  dry();
  for (const [name, k] of Object.entries(KNOTS)) {
    const was = SURVEYED[name].P;
    let near = 0, m = Infinity;
    PATH.forEach((q, i) => { if (q.P.distanceTo(was) < PATH[near].P.distanceTo(was)) near = i; });
    for (let i = Math.max(0, near - 40); i <= Math.min(PATH.length - 1, near + 40); i++) m = Math.min(m, PATH[i].P.distanceTo(k.pivot));
    const [lo, hi] = SLACK_RANGE[k.slack];
    SLACK[name] = Math.max(lo, Math.min(hi, k.slack === 'tube' ? (m - k.R) / Math.max(0.5, k.n.y) : m - k.R));
    console.log(`jeu du support ${name.padEnd(10)} ${SLACK[name].toFixed(2)} mm (il faudrait ${(m - k.R).toFixed(2)})`);
  }
  dry();
  const names = Object.keys(KNOTS);
  for (const name of names) {
    const k = KNOTS[name], was = SURVEYED[name].P;
    let near = 0;
    PATH.forEach((q, i) => { if (q.P.distanceTo(was) < PATH[near].P.distanceTo(was)) near = i; });
    k.near = near;
  }
  /** Où la tête `k` porte la voie si elle la prend au point `q` : l'axe de la tête, perpendiculaire à la voie, et le déplacement. */
  const seat = (k, q) => {
    const d = q.P.clone().sub(k.pivot);
    const a = d.addScaledVector(q.t, -d.dot(q.t)).normalize();
    return { a, move: k.pivot.clone().addScaledVector(a, k.R).sub(q.P) };
  };
  names.forEach((name, order) => {
    const k = KNOTS[name];
    const before = order ? KNOTS[names[order - 1]].near : 0, after = order < names.length - 1 ? KNOTS[names[order + 1]].near : PATH.length - 1;
    let best = null;
    for (let i = Math.max(before + 26, k.near - 30); i <= Math.min(after - 26, k.near + 30); i++) {
      const q = PATH[i], view = q.P.clone().sub(EYE).normalize();
      const { a, move } = seat(k, q), deep = move.dot(view);
      const cost = move.lengthSq() - (1 - DEEP) * deep * deep;
      if (!best || cost < best.cost) best = { cost, i, move, deep, bank: deg(a.angleTo(q.n)) };
    }
    k.index = best.i;
    report[name] = `déplacée de ${Math.sqrt(best.move.lengthSq() - best.deep ** 2).toFixed(1)} mm en travers de la visée de la photo et de ${Math.abs(best.deep).toFixed(1)} mm le long, dévers retouché de ${best.bank.toFixed(1)}°`;
  });
  const ease = (u) => u * u * u * (u * (u * 6 - 15) + 10);
  for (let pass = 0; pass < 6; pass++) {
    const anchors = [{ i: 0, shift: V(), turn: V() }];
    for (const name of names) {
      const k = KNOTS[name], q = PATH[k.index], { a, move } = seat(k, q);
      k.aim = a;
      anchors.push({ i: k.index, shift: move, turn: a.clone().sub(q.n) });
    }
    anchors.push({ i: PATH.length - 1, shift: V(), turn: V() });
    for (let s = 0; s < anchors.length - 1; s++) {
      const A = anchors[s], B = anchors[s + 1];
      for (let i = A.i + (s ? 1 : 0); i <= B.i; i++) {
        const w = ease((i - A.i) / (B.i - A.i)), o = PATH[i];
        o.P = o.P.clone().add(A.shift.clone().lerp(B.shift, w));
        o.n = o.n.clone().add(A.turn.clone().lerp(B.turn, w)).normalize();
      }
    }
    frame();
  }
  for (const name of names) {
    const k = KNOTS[name], q = PATH[k.index], a = q.P.clone().sub(k.pivot).normalize();
    AIM[name] = { a: k.aim, t: q.t.clone(), index: k.index };
    console.log(`voie sur la tête ${name.padEnd(10)} ${report[name]} ; reste ${Math.abs(q.P.distanceTo(k.pivot) - k.R).toFixed(3)} mm, ${deg(Math.abs(Math.asin(q.t.dot(k.aim)))).toFixed(2)}° et ${deg(a.angleTo(k.aim)).toFixed(2)}°`);
  }
}
/* Seconde passe : chaque support remonté en visant la voie. */
supports();
for (const [name, text] of Object.entries(BRACE)) console.log(`jambe de force ${name} : ${text}`);
const TRACK_LENGTH = (PATH.length - 1) * STEP;

/* Chapitre 4 : un clip sur chaque tête, puis la spine. Chapitre 5 : les traverses. Chapitre 6 : les deux rails. */
tag = 'mounts';
const mountAt = new Set();
for (const [name, k] of Object.entries(KNOTS)) {
  k.clip = add('tie-mount', mate('tie-mount', 'foot', k.head, 'face'));
  joint('clip sur tête', k.clip, 'foot', k.head, 'face');
  joint('spine dans le clip', k.clip, 'spine', null, 'spine');
  mountAt.add(AIM[name].index);
}
tag = 'spine';
add('spine', M4(), { part: 'legacy-rails-spine', label: 'Spine' });
tag = 'ties';
const TIE_PITCH = TRACK_LENGTH / Math.round(TRACK_LENGTH / 9.4);
const ties = [];
for (let s = TIE_PITCH / 2; s < TRACK_LENGTH; s += TIE_PITCH) {
  const i = Math.round(s / STEP);
  if ([...mountAt].some((j) => Math.abs(j - i) * STEP < TIE_PITCH * 0.55)) continue; // la place d'un clip
  const q = PATH[Math.min(PATH.length - 1, i)];
  ties.push(onTrack(q.P, q.t, q.n));
}
add('tie', M4(), { instances: ties, qty: ties.length });
tag = 'rails';
add('rail', M4(), { part: 'legacy-rails-spine', label: 'Rail', qty: 2 });

/* Les vis du lift : deux de chaque côté à chaque raccord, du bloc jusqu'au bout. */
tag = 'screws';
{
  const screws = [];
  const seams = [M4().makeTranslation(LIFT_START, UNIT.railY, 0), ...LIFT.slice(0, -1).map((p) => p.out)];
  // Deux vis par flanc à chaque raccord, dans la patte du segment d'avant : l'une le tient, l'autre prend le segment suivant.
  seams.forEach((m, i) => {
    // Au premier raccord, les pattes sont celles du bloc : deux vis l'une au-dessus de l'autre, comme sur la photo.
    const spots = i ? LAP.screws.map((dx) => [dx, LAP.y, LAP.z]) : UNIT_LAP.screws.map((dy) => [UNIT_LAP.screwX, dy, UNIT_LAP.z1]);
    for (const side of [-1, 1]) for (const [dx, dy, z] of spots) {
      const p = V(dx, dy, side * z).applyMatrix4(m);
      screws.push(along(p, V(0, 0, side).transformDirection(m)));
    }
  });
  add('screw-m2x4', M4(), { instances: screws, qty: screws.length });
}

/* Chapitre 7 : la chaîne. Le brin du haut court dans le canal du lift, à 3,4 mm sous l'axe des rails, du pignon du bloc
   jusqu'au bout de la crête ; elle y fait demi-tour et revient par le dessous, à 13,9 mm. Un maillon à crochet, puis
   quatre plats, au pas de 5,9 mm. La liste du kit (data/sets/chain.json) donne le nombre de maillons du sachet. */
tag = 'chain';
const CHAIN = { pitch: 5.9, up: -3.4, down: -13.9 };
{
  const run = LIFTPATH.filter((q) => q.P.x >= UNIT.sprocketX - 1e-6).map((q) => ({ P: q.P, n: q.n })).slice(0, -3);
  run.forEach((q, i) => {
    const a = run[Math.max(0, i - 1)].P, b = run[Math.min(run.length - 1, i + 1)].P;
    q.t = b.clone().sub(a).normalize();
    q.s = i ? run[i - 1].s + q.P.distanceTo(run[i - 1].P) : 0;
  });
  const length = run[run.length - 1].s, radius = (CHAIN.up - CHAIN.down) / 2, turn = Math.PI * radius, mid = (CHAIN.up + CHAIN.down) / 2;
  CHAIN.loop = 2 * length + 2 * turn;
  const where = (d) => {
    let k = run.findIndex((q) => q.s >= d);
    if (k <= 0) k = 1;
    const a = run[k - 1], b = run[k], u = (d - a.s) / (b.s - a.s || 1);
    return { P: a.P.clone().lerp(b.P, u), t: a.t.clone().lerp(b.t, u).normalize(), n: a.n.clone().lerp(b.n, u).normalize() };
  };
  const place = (d) => { // d : distance le long de la boucle, depuis le pignon, par le brin du haut
    if (d < length) { const q = where(d); return onTrack(q.P.clone().addScaledVector(q.n, CHAIN.up), q.t, q.n); }
    if (d < length + turn) {
      const q = where(length), a = (d - length) / radius, c = Math.cos(a), sn = Math.sin(a);
      return onTrack(q.P.clone().addScaledVector(q.n, mid + radius * c).addScaledVector(q.t, radius * sn), q.t.clone().multiplyScalar(c).addScaledVector(q.n, -sn), q.n.clone().multiplyScalar(c).addScaledVector(q.t, sn));
    }
    if (d < 2 * length + turn) { const q = where(2 * length + turn - d); return onTrack(q.P.clone().addScaledVector(q.n, CHAIN.down), q.t.clone().negate(), q.n.clone().negate()); }
    const q = where(0), a = (d - 2 * length - turn) / radius, c = Math.cos(a), sn = Math.sin(a);
    return onTrack(q.P.clone().addScaledVector(q.n, mid - radius * c).addScaledVector(q.t, -radius * sn), q.t.clone().multiplyScalar(-c).addScaledVector(q.n, sn), q.n.clone().multiplyScalar(-c).addScaledVector(q.t, -sn));
  };
  const links = { hook: [], flat: [] };
  CHAIN.links = Math.round(CHAIN.loop / CHAIN.pitch);
  for (let i = 0; i < CHAIN.links; i++) (i % 5 === 0 ? links.hook : links.flat).push(place((i * CHAIN.loop) / CHAIN.links));
  const listed = JSON.parse(fs.readFileSync(path.join(here, '../sets/chain.json'), 'utf8')).lite;
  const qty = (label) => listed.find((l) => l.label === label).qty;
  add('chain-link-dog', M4(), { instances: links.hook, label: 'Chain-Link with Hook', qty: qty('Chain-Link with Hook') });
  add('chain-link', M4(), { instances: links.flat, label: 'Chain-Link Flat', qty: qty('Chain-Link Flat') });
  console.log(`chaîne : boucle de ${CHAIN.loop.toFixed(1)} mm, ${CHAIN.links} maillons dessinés (${links.hook.length} à crochet, ${links.flat.length} plats) ; la liste du kit en compte ${qty('Chain-Link with Hook') + qty('Chain-Link Flat')}`);
}

/* ---------- Contrôle des emboîtements ----------
   Chaque emboîtement noté pendant le montage est mesuré sur les pièces telles qu'elles sont posées : l'écart entre les
   deux accroches (en millimètres) et le désaxage (en degrés). Au-delà de 0,3 mm ou de 2°, le script s'arrête. */
{
  const world = (piece, id) => {
    if (id === 'axis') return piece.m.clone();
    const m = piece.m.clone().multiply(snapOf(piece.model, id));
    const tubeLetter = piece.model.match(/^support-([a-e])$/);
    if (tubeLetter && id === 'end_b') m.setPosition(V().setFromMatrixPosition(piece.m).addScaledVector(V(0, 1, 0).transformDirection(piece.m), LENGTH[tubeLetter[1]]));
    return m;
  };
  const worst = new Map();
  let failed = 0;
  for (const j of JOINTS) {
    const mA = world(j.A, j.a), pA = V().setFromMatrixPosition(mA), yA = V(0, 1, 0).transformDirection(mA);
    let gap, angle;
    const fold = (x) => Math.min(x, 180 - x);
    if (j.b === 'spine' || j.b === 'belly') {
      const line = j.b === 'spine' ? PATH : LIFTPATH, off = j.b === 'spine' ? -10.8 : -BELLY;
      let best = null;
      line.forEach((q, i) => {
        const t = line[Math.min(line.length - 1, i + 1)].P.clone().sub(line[Math.max(0, i - 1)].P).normalize();
        const n = q.n.clone().addScaledVector(t, -q.n.dot(t)).normalize();
        const d = pA.clone().sub(q.P.clone().addScaledVector(n, off));
        const along = d.dot(t);
        if (!best || Math.abs(along) < best.along) best = { along: Math.abs(along), gap: d.addScaledVector(t, -along).length(), t, n };
      });
      gap = best.gap;
      angle = j.b === 'spine' ? fold(deg(yA.angleTo(best.t))) : deg(yA.angleTo(best.n));
    } else {
      const mB = world(j.B, j.b), pB = V().setFromMatrixPosition(mB), yB = V(0, 1, 0).transformDirection(mB);
      if (j.b === 'axis') {
        const d = pA.clone().sub(pB);
        gap = d.addScaledVector(yB, -d.dot(yB)).length();
        angle = fold(deg(yA.angleTo(yB)));
      } else {
        gap = pA.distanceTo(pB.clone().addScaledVector(yB, j.depth));
        angle = j.hinge ? fold(deg(yA.angleTo(yB))) : deg(yA.angleTo(yB.clone().negate()));
      }
    }
    const w = worst.get(j.kind) || { n: 0, gap: 0, angle: 0 };
    worst.set(j.kind, { n: w.n + 1, gap: Math.max(w.gap, gap), angle: Math.max(w.angle, angle) });
    if (gap > 0.3 || angle > 2) failed++;
  }
  let top = { gap: 0, angle: 0 };
  for (const [kind, w] of worst) {
    console.log(`  ${String(w.n).padStart(3)} × ${kind.padEnd(28)} écart ${w.gap.toFixed(3)} mm, désaxage ${w.angle.toFixed(2)}°`);
    top = { gap: Math.max(top.gap, w.gap), angle: Math.max(top.angle, w.angle) };
  }
  console.log(`emboîtements : ${JOINTS.length} contrôlés, pire écart ${top.gap.toFixed(3)} mm, pire désaxage ${top.angle.toFixed(2)}°`);
  if (failed) {
    console.error(`${failed} emboîtement(s) hors tolérance (0,3 mm, 2°)`);
    if (!process.argv.includes('--loose')) process.exit(1);
  }
}

/* ---------- Écriture ---------- */

const r2 = (x) => Math.round(x * 100) / 100;
const r5 = (x) => Math.round(x * 1e5) / 1e5;
const pq = (m) => {
  const p = V(), q = new T.Quaternion(), sc = V();
  m.decompose(p, q, sc);
  return [r2(p.x), r2(p.y), r2(p.z), r5(q.x), r5(q.y), r5(q.z), r5(q.w)];
};

/* Les étapes du manuel, et les étiquettes des pièces que chacune pose. */
const CHAPTER = (t) => (/^(base|unit|feet|fund)$/.test(t) ? 1 : /^(lift|trestle|screws)$/.test(t) ? 2 : /^sup:/.test(t) ? 3 : /^(mounts|spine)$/.test(t) ? 4 : t === 'ties' ? 5 : t === 'chain' ? 7 : 6);

/* Les planches. `tags` : les étiquettes des pièces que la planche pose. `also` : un gros plan sur les pièces d'une planche
   précédente, qui restent en noir. Seules la première et la dernière montrent le circuit entier. */
const group = (from, to) => (p) => p.tag === 'base' && platforms.indexOf(p) >= from && platforms.indexOf(p) <= to;
const tags = (...list) => (p) => list.includes(p.tag);
const top = (side) => V(TRESTLE.x, TRESTLE.y, side * TRESTLE.half), by = (side) => (p) => pos(p).distanceTo(top(side)) < 14;
const crown = (p) => p.tag === 'trestle' && (p.model === 'joint-d' || p.model === 'support-a' || (p.model === 'joint-a' && (by(-1)(p) || by(1)(p))));
const liftFoot = V().setFromMatrixPosition(LIFT[0].m), waist = pieces.find((p) => p.tag === 'mounts' && pos(p).distanceTo(V(105, 95, -141)) < 8);
const PLATES = [
  { final: true, from: WIDE },
  // 1. La base, dans l'ordre où elle se monte
  { step: 1, pick: group(0, 5), from: FACE, near: 1.12, unit: true },
  { step: 1, pick: group(6, 9), from: FACE, near: 1.9 },
  { step: 1, pick: group(10, 14), from: FACE, near: 1.5 },
  { step: 1, pick: group(15, 21), from: FACE, near: 1.35 },
  { step: 1, pick: tags('feet', 'fund'), from: FACE, near: 1.02 },
  { step: 1, black: tags('feet', 'fund'), from: [-0.6, 0.75, -0.75], at: V(45, 6, -100), half: 66 },
  // 2. Le lift
  { step: 2, pick: tags('trestle'), from: ISO, near: 1.2 },
  { step: 2, only: crown, from: ISO, near: 1, arrows: false,
    apart: (p) => V(0, 0, p.model === 'support-a' ? 0 : p.model === 'joint-d' ? -34 : by(-1)(p) ? -62 : 22) },
  { step: 2, pick: tags('lift', 'screws'), from: ISO, near: 1.12 },
  { step: 2, black: (p) => p.model === 'lift-low' || p.tag === 'screws', from: [0.55, 0.45, -1], at: liftFoot.clone().add(V(-2, -9, 0)), half: 25, screws: { at: liftFoot, reach: 24, shift: 14 } },
  { step: 2, black: tags('lift', 'screws'), from: [0.5, 0.35, -1], at: V(TRESTLE.x, TRESTLE.y + 14, 0), half: 38 },
  // 3. Les supports
  { step: 3, pick: tags('sup:backLeft', 'sup:frontLeft'), from: FACE, near: 1.5 },
  { step: 3, pick: tags('sup:centre', 'sup:waist'), from: WIDE, near: 1.3 },
  { step: 3, pick: tags('sup:right1', 'sup:right2', 'sup:right3'), from: WIDE, near: 1.3 },
  // 4. La spine
  { step: 4, pick: tags('mounts', 'spine'), from: WIDE, near: 1.02, apart: clipOff(pieces) },
  { step: 4, black: tags('mounts', 'spine'), from: [-0.8, 0.6, -0.8], at: pos(waist), half: 24 },
  // 5. Les traverses
  { step: 5, pick: tags('ties'), from: FACE, at: V(225, 85, -100), half: 105 },
  { step: 5, black: tags('ties'), from: WIDE, at: V(-120, 50, -115), half: 95 },
  // 6. Les rails : la structure en noir, les rails clairs
  { step: 6, pick: tags('rails'), colour: true, from: FACE },
  { step: 6, colour: true, from: [-0.7, 0.8, -0.8], at: V(-80, 46, -8), half: 58 },
  // 7. La chaîne, 8. le train
  { step: 7, pick: tags('chain'), colour: true, from: [-1, 0.75, -0.6], at: V(0, 62, 0), half: 62 },
  { final: true, from: [-0.62, 0.62, -0.8], at: V(138, 118, 0), half: 50 },
];
/*__/PLATES__*/
for (const piece of pieces) piece.chapter = CHAPTER(piece.tag);
number(PLATES, pieces, (p) => p.tag === 'unit'); // le bloc du lift est là dès le départ
compose({ PLATES, pieces, path: PATH, lift: LIFTPATH, unitBox: [V(-138, 0, -30), V(-138, 45, 30), V(0, 62, -30), V(0, 0, 30)] });

const line = (piece) => {
  const out = { model: piece.model, plate: piece.plate };
  if (piece.part && !piece.free) out.part = piece.part;
  if (piece.label && !piece.free) out.label = piece.label;
  if (piece.qty) out.qty = piece.qty;
  if (piece.sy) out.sy = r5(piece.sy);
  if (piece.length) out.length = piece.length;
  if (piece.bend) out.bend = piece.bend;
  Object.assign(out, marks(piece));
  if (piece.instances) out.instances = piece.instances.map(pq);
  else if (!['spine', 'rail'].includes(piece.model)) out.at = pq(piece.m);
  return out;
};
const sample = (q) => [r2(q.P.x), r2(q.P.y), r2(q.P.z), r5(q.n.x), r5(q.n.y), r5(q.n.z)];
const UNITDRAW = {
  ...UNIT,
  base: { inset: 5, half: 15, ledge: 1.6, step: 3.6, height: 7 }, // le socle, en deux gradins
  body: { x0: -121, x1: -27, half: 12.5, height: 28.5 },
  tower: { x: -40, radius: 13.4, height: 30.2 }, // la tour ronde sous le premier segment du lift
  screw: { x: -100, z: -7 },
  lap: { x0: LIFT_START + UNIT_LAP.x0, x1: LIFT_START + UNIT_LAP.x1, y0: UNIT_LAP.y0, y1: UNIT_LAP.y1, z0: UNIT_LAP.z0, z1: UNIT_LAP.z1 }, // les pattes qui prennent le lift
  wheel: { x: -62, y: 23.5, z: 13.9, radius: 17, teeth: 40, depth: 3.5, handle: 15, crank: [-9, -9] },
  pinion: { x: UNIT.sprocketX, y: UNIT.railY - 8.65, radius: 6, teeth: 12, depth: 5 }, // sur l'axe du pignon de la chaîne
};
const DEBUG = { points: {} };
platforms.forEach((p, i) => {
  DEBUG.points[`p${i}.j0`] = V().setFromMatrixPosition(p.m).add(V(0, 10, 0)).toArray();
  holeIds(p).forEach((id, k) => { DEBUG.points[`p${i}.h${k}`] = posOf(p, id).toArray(); });
});
LIFT.forEach((p, i) => { DEBUG.points[`lift${i}.out`] = V().setFromMatrixPosition(p.out).toArray(); });

/* ---------- Le train ----------
   Le montage du train n'est écrit qu'une fois, dans assets/js/train3d.js (la page du train) : ce script le lit là, pose
   chaque véhicule sur la pente du lift, et note où va chaque pièce. assets/js/scene.js dessine ensuite les mêmes volumes
   (assets/models/train-pieces.bin). Repère du train : x vers l'avant, y vers sa gauche, z vers le haut, les rails en z = 0. */
async function trainOnLift(headFromCrest) {
  const source = fs.readFileSync(path.join(here, '../../assets/js/train3d.js'), 'utf8');
  const copy = path.join(os.tmpdir(), `train3d-${process.pid}.mjs`);
  fs.writeFileSync(copy, `${source}
export function __assemble(three) {
  T = three;
  const t = train((key) => key);
  t.groupe.updateMatrixWorld(true);
  return { cotes: COTES, tones: Object.fromEntries(Object.entries(FICHES).map(([k, f]) => [k, { color: COULEURS[f.c], roughness: f.r, metal: f.m }])),
    vehicles: t.vehicules.map((v) => ({ x: v.position.x, parts: v.userData.noeuds.map((n) => ({ key: n.userData.geo, tone: MATIERE[n.userData.piece], m: new T.Matrix4().copy(v.matrixWorld).invert().multiply(n.matrixWorld) })) })) };
}
`);
  let made;
  try { made = (await import(pathToFileURL(copy).href)).__assemble(T); } finally { fs.unlinkSync(copy); }
  const loop = LIFTPATH; // de l'entrée du bloc à la crête
  const head = loop.length - 1 - Math.round(headFromCrest / STEP);
  const byKey = new Map();
  for (const v of made.vehicles) {
    const i = Math.max(1, Math.min(loop.length - 2, head + Math.round(v.x / STEP)));
    const t = loop[i + 1].P.clone().sub(loop[i - 1].P).normalize();
    const n = loop[i].n.clone().addScaledVector(t, -loop[i].n.dot(t)).normalize();
    const frame = M4().makeBasis(t, n.clone().cross(t), n).setPosition(loop[i].P);
    for (const part of v.parts) {
      const k = `${part.key}|${part.tone}`;
      if (!byKey.has(k)) byKey.set(k, { key: part.key, tone: part.tone, instances: [] });
      byKey.get(k).instances.push(pq(frame.clone().multiply(part.m)));
    }
  }
  made.tones.blanc.color = '#ece8df'; // les caisses de la photo de la page 4 sont plus blanches que la matière de la page du train
  return { model: '/models/train-pieces.bin', detail: 'leger', tones: made.tones, parts: [...byKey.values()] };
}

const scene = {
  kit: 'lite',
  units: 'mm',
  model: '/models/legacy-kit.glb',
  unit: UNITDRAW,
  train: await trainOnLift(104),
  plates: plates(PLATES),
  track: {
    gauge: 18, railRadius: 1.7, spineOffset: -10.8, spineRadius: 2,
    path: PATH.map(sample), lift: LIFTPATH.map(sample), length: Math.round(TRACK_LENGTH), liftLength: Math.round((LIFTPATH.length - 1) * STEP),
  },
  chain: { pitch: CHAIN.pitch, loop: Math.round(CHAIN.loop * 10) / 10, links: CHAIN.links },
  steps: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ n, parts: pieces.filter((p) => p.chapter === n).map(line) })),
  overview: [],
};
fs.writeFileSync(path.join(here, 'lite.json'), `${JSON.stringify(scene)}\n`);
if (process.argv.includes('--debug')) fs.writeFileSync(process.argv[process.argv.indexOf('--debug') + 1], JSON.stringify(DEBUG));

/* Le bilan : ce que chaque étape pose, à reporter dans data/kits/lite.json (scripts/check-kits.js compare les deux). */
const tubes = pieces.filter((p) => /^support-/.test(p.model)).length;
console.log(`voie ${Math.round(TRACK_LENGTH)} mm, ${ties.length} traverses, ${mountAt.size} clips, ${tubes} tubes, ${pieces.filter((p) => /^foot-/.test(p.model)).length} pieds, ${pieces.filter((p) => p.model === 'base-hex').length} Fundament`);
if (process.argv.includes('--bill')) {
  for (const st of scene.steps) {
    const count = new Map();
    for (const l of st.parts) if (l.part) { const k = `${l.part}|${l.label || ''}`; count.set(k, (count.get(k) || 0) + (l.qty || 1)); }
    console.log(st.n, JSON.stringify([...count].map(([k, qty]) => { const [part, label] = k.split('|'); return label ? { qty, part, label } : { qty, part }; })));
  }
}
if (process.argv.includes('--course')) COURSE.forEach((k, i) => console.log(i, k.u !== undefined ? `free ${k.u},${k.v}` : 'knot', k.P.toArray().map((x) => x.toFixed(1)).join(' '), (k.n || k.ni).toArray().map((x) => x.toFixed(2)).join(' ')));
if (process.argv.includes('--tags')) {
  const by = new Map();
  for (const p of pieces) { const k = `${p.tag} | ${p.label || p.part || p.model}`; by.set(k, (by.get(k) || 0) + (p.qty || 1)); }
  for (const [k, n] of by) console.log(n, k);
}
