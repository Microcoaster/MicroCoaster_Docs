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
  exitX: -12, // où le premier segment du lift se visse
  railY: 46, // hauteur de l'axe des rails sur le bloc
  sprocketX: -40, // l'axe du pignon de la chaîne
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

/* Le modèle 3D ne contient que des segments de lift à 45°. Sur la photo, le lift du Lite monte à 30° : un segment
   cintré en bas (A), le long segment droit (B), deux segments cintrés en haut (C) qui ramènent la voie à plat puis
   l'inclinent de 30° vers la descente, et le bout (E). La visionneuse dessine ces segments aux cotes ci-dessous,
   relevées sur la photo (profil de la poutre reprojeté dans le plan du lift). */
const LIFTDRAW = { width: 19.8, wall: 2.4, top: 0.8, floor: 6, depth: 15 };
const LIFT_START = -22; // où le segment A commence, à plat sur le bloc
const LIFT_RADIUS = 67;
const LIFT_PARTS = [
  ['lift-low', { bend: 30, radius: LIFT_RADIUS }],
  ['lift-straight', { length: 165.4 }],
  ['lift-top', { bend: -26, radius: 77.1 }], // la crête : sur la photo, le premier coude s'arrête un peu avant l'horizontale
  ['lift-top', { bend: -30, radius: LIFT_RADIUS }],
  ['lift-end', { length: 11 }],
];
const sweepOut = (sw) => {
  if (!sw.bend) return M4().makeTranslation(sw.length, 0, 0);
  const a = rad(Math.abs(sw.bend)), s = Math.sign(sw.bend);
  return M4().makeTranslation(sw.radius * Math.sin(a), s * sw.radius * (1 - Math.cos(a)), 0).multiply(M4().makeRotationZ(rad(sw.bend)));
};
const LIFT = [];
tag = 'lift';
{
  let m = M4().makeTranslation(LIFT_START, UNIT.railY, 0);
  for (const [model, sweep] of LIFT_PARTS) {
    const piece = add(model, m, { sweep });
    piece.out = m.clone().multiply(sweepOut(sweep));
    LIFT.push(piece);
    m = piece.out;
  }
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

const SEAT = 5.6, FUND = 8.3, SLEEVE = 7.4, JA = 7.5, TUBE_IN = 3.5, HUB = 9.4, CLIP = 15.2, GAP = 3.5, JB = 14.7;
const HEAD_B = JA + GAP + HUB + CLIP; // du boulon de l'articulation à l'axe de la voie
const HEAD_C = HUB + CLIP; // du bout du tube à l'axe de la voie
const KNOTS = {}; // points de passage de la voie donnés par les têtes des supports
const TRACE_LOG = [];
const trace = (...a) => { if (TRACE) console.log(...a); };

const holeOf = (i, k = 0) => posOf(platforms[i], holeIds(platforms[i])[k]);
function fundament(base, heading = 0) {
  add('base-hex', M4().makeRotationY(rad(heading)).setPosition(base));
  return { socket: base.clone().add(V(0, SEAT, 0)), top: base.clone().add(V(0, FUND, 0)) };
}
/** Un tube de lettre donnée, de `origin` le long de `axis`. Rend son autre bout. */
function tube(letter, origin, axis) {
  add(`support-${letter}`, along(origin, axis));
  return origin.clone().addScaledVector(axis, LENGTH[letter]);
}
const hingeOf = (a, b) => { const h = a.clone().cross(b); return h.lengthSq() < 1e-6 ? V(1, 0, 0) : h.normalize(); };
/** Articulation de deux Joint-A autour du boulon `Q` : l'un arrive le long de `inAxis`, l'autre repart le long de `outAxis`. */
function elbow(Q, inAxis, outAxis) {
  const h = hingeOf(inAxis, outAxis);
  add('joint-a', along(Q.clone().addScaledVector(inAxis, -JA), inAxis, h));
  add('joint-a', along(Q.clone().addScaledVector(outAxis, JA), outAxis.clone().negate(), h.clone().negate()));
}
/** Tête Track-B au bout d'une articulation : rend le point de la voie. */
function headB(name, Q, n) {
  add('hub-b', along(Q.clone().addScaledVector(n, JA + GAP), n));
  KNOTS[name] = { P: Q.clone().addScaledVector(n, HEAD_B), n: n.clone() };
}
function headC(name, end, n) {
  add('hub-c', along(end, n));
  KNOTS[name] = { P: end.clone().addScaledVector(n, HEAD_C), n: n.clone() };
}
/** Un pied accroché à la fente d'une plateforme, du côté `side` (-1 : côté caméra de la photo, +1 : l'autre). Rend le haut de son Fundament. */
function foot(type, platform, slotIndex, side) {
  const ids = slotIds(platforms[platform]).filter((id) => id.endsWith(String(slotIndex + 1)));
  const slots = ids.map((id) => at(platforms[platform], id));
  const out = (m) => V(0, 1, 0).transformDirection(m);
  const slot = slots.sort((a, b) => side * (out(a).z - out(b).z))[1];
  const o = out(slot), from = V().setFromMatrixPosition(slot);
  const reach = -snapOf(`foot-${type}`, 'tongue').elements[12];
  const center = from.clone().addScaledVector(o, reach);
  add(`foot-${type}`, oriented(center, V(-1, 0, 0), o.clone().negate(), Y, Y));
  trace('pied', type, platform, 'fente', from.toArray().map(Math.round), 'vers', o.toArray().map((x) => x.toFixed(2)), 'centre', center.toArray().map(Math.round), toPhoto(center));
  return center.clone().add(V(0, 4, 0));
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
  const f = fundament(holeOf(platform), platforms[platform].heading);
  tag = `sup:${name}`;
  const Q = f.top.clone().add(V(0, SLEEVE + JA, 0));
  const n = atDistance(Q, HEAD_B, px[0], px[1], far).sub(Q).normalize();
  elbow(Q, Y, n);
  headB(name, Q, n);
  trace(name, 'boulon', toPhoto(Q), 'voie', KNOTS[name].P.toArray().map(Math.round), 'penche de', deg(Math.acos(n.y)).toFixed(0), '°');
}
/* Poteau : Fundament, tube vertical, articulation, tête Track-B. */
function post(name, platform, letter, px, far = false) {
  tag = 'fund';
  const f = fundament(holeOf(platform), platforms[platform].heading);
  tag = `sup:${name}`;
  const top = tube(letter, f.socket, Y);
  const Q = top.clone().add(V(0, JA - TUBE_IN, 0));
  const n = atDistance(Q, HEAD_B, px[0], px[1], far).sub(Q).normalize();
  elbow(Q, Y, n);
  headB(name, Q, n);
  trace(name, 'boulon', toPhoto(Q), 'voie', KNOTS[name].P.toArray().map(Math.round), 'penche de', deg(Math.acos(n.y)).toFixed(0), '°');
}
/* Poteau en deux tubes, épaulé par une jambe de force : Fundament, tube vertical, articulation, second tube incliné,
   tête Track-C ; la jambe part d'un pied (Fundament, articulation, tube) et se boulonne sur un Joint-B serré sur le
   second tube. */
function braced(name, platform, lower, upper, px, far, footSpec, braceLetter) {
  tag = 'fund';
  const f = fundament(holeOf(platform), platforms[platform].heading);
  tag = `sup:${name}`;
  const top = tube(lower, f.socket, Y);
  const Q = top.clone().add(V(0, JA - TUBE_IN, 0));
  const reach = JA - TUBE_IN + LENGTH[upper] + HEAD_C;
  const a = atDistance(Q, reach, px[0], px[1], far).sub(Q).normalize();
  elbow(Q, Y, a);
  const start = Q.clone().addScaledVector(a, JA - TUBE_IN);
  const end = tube(upper, start, a);
  headC(name, end, a);
  // La jambe de force.
  tag = 'feet';
  const seat = foot(footSpec[0], footSpec[1], footSpec[2], footSpec[3]);
  tag = 'fund';
  const ff = fundament(seat, 0);
  tag = `sup:${name}`;
  const Qb = ff.top.clone().add(V(0, SLEEVE + JA, 0));
  const fit = (letter) => {
    const want = LENGTH[letter] + 2 * (JA - TUBE_IN);
    let found = null;
    for (let k = 8; k <= LENGTH[upper] - 8; k += 0.25) {
      const K = start.clone().addScaledVector(a, k);
      const e = Qb.clone().sub(K); e.addScaledVector(a, -e.dot(a)).normalize();
      const pivot = K.clone().addScaledVector(e, JB);
      const miss = Math.abs(pivot.distanceTo(Qb) - want);
      if (!found || miss < found.miss) found = { miss, K, e, pivot, k };
    }
    return found;
  };
  trace(name, 'jambe : écart par lettre', Object.keys(LENGTH).map((l) => `${l} ${fit(l).miss.toFixed(1)}`).join(', '));
  const best = fit(braceLetter);
  const b = best.pivot.clone().sub(Qb).normalize();
  elbow(Qb, Y, b);
  tube(braceLetter, Qb.clone().addScaledVector(b, JA - TUBE_IN), b);
  const hb = best.e.clone().cross(a).normalize();
  add('joint-b', oriented(best.K, Y, a, V(1, 0, 0), best.e));
  add('joint-a', along(best.pivot.clone().addScaledVector(b, -JA), b, hb));
  trace(name, 'boulon', toPhoto(Q), 'voie', KNOTS[name].P.toArray().map(Math.round), 'penche de', deg(Math.acos(a.y)).toFixed(0), '° ; jambe', braceLetter, 'écart', best.miss.toFixed(1), 'mm, collier à', best.k.toFixed(0), 'mm ; pied', toPhoto(seat), 'boulon', toPhoto(Qb));
}

/* Les sept supports de la voie, dans le sens de marche après le lift. Les numéros sont ceux des plateformes dans la
   boucle (0 : la première après le bloc). */
const S = {
  backLeft: { platform: 5 }, frontLeft: { platform: 8 }, centre: { platform: 11 }, waist: { platform: 13 },
  right1: { platform: 15 }, right2: { platform: 17 }, right3: { platform: 20 },
};
post('backLeft', 5, 'c', [434, 453]);
post('frontLeft', 8, 'a', [322, 705]);
braced('centre', 11, 'a', 'b', [852, 656], false, ['a', 11, 0, 1], 'c');
braced('waist', 13, 'a', 'b', [1246, 845], false, ['b', 13, 0, 1], 'c');
direct('right1', 15, [1392, 1140]);
direct('right2', 17, [1832, 1198]);
direct('right3', 20, [2122, 1066]);

/* Le chevalet du lift : deux pieds accrochés à la plateforme qui suit la Platform-C, sur chacun un Fundament, une
   articulation, un Support-D, une articulation ; un Support-A horizontal réunit les deux têtes et porte le Joint-D,
   dont le berceau reçoit le lift. */
const TRESTLE = { x: 201, half: LENGTH.a / 2 + JA - TUBE_IN, leg: 'd', in: 6.6 }; // `in` : sur la photo, les tubes des jambes entrent presque jusqu'au boulon des Joint-A
{
  const span = LENGTH[TRESTLE.leg] + 2 * (JA - TRESTLE.in);
  let barY = 0;
  for (const side of [-1, 1]) {
    tag = 'feet';
    const seat = foot('a', 2, 0, side);
    tag = 'fund';
    const f = fundament(seat, 0);
    tag = 'trestle';
    const Q = f.top.clone().add(V(0, SLEEVE + JA, 0));
    const dx = TRESTLE.x - Q.x, dz = side * TRESTLE.half - Q.z;
    const top = V(TRESTLE.x, Q.y + Math.sqrt(span * span - dx * dx - dz * dz), side * TRESTLE.half);
    const leg = top.clone().sub(Q).normalize();
    elbow(Q, Y, leg);
    tube(TRESTLE.leg, Q.clone().addScaledVector(leg, JA - TRESTLE.in), leg);
    elbow(top, leg, V(0, 0, -side));
    barY = top.y;
    trace('chevalet', side, 'pied', toPhoto(seat), 'boulon bas', toPhoto(Q), 'boulon haut', toPhoto(top), 'y', top.y.toFixed(1));
  }
  tag = 'trestle';
  tube('a', V(TRESTLE.x, barY, -LENGTH.a / 2), V(0, 0, 1));
  add('joint-d', oriented(V(TRESTLE.x, barY, 0), Y, Y, V(0, 0, 1), V(0, 0, 1)));
  TRESTLE.y = barY;
}

/* =====================================================================================================================
   LA VOIE
   L'axe de la voie (à mi-distance des deux rails) passe par le bout du lift, par la tête de chaque support et par des
   points relevés sur la photo entre les supports ; il arrive à plat dans le bloc. Le dévers est celui des têtes : la
   normale de la voie suit l'axe de chaque tête, et tourne en douceur de l'une à l'autre. Il est nul au bout du lift
   et à l'entrée du bloc.
   ===================================================================================================================== */

const liftOut = LIFT[LIFT.length - 1].out;
const liftEnd = { P: V().setFromMatrixPosition(liftOut), t: V(1, 0, 0).transformDirection(liftOut), n: V(0, 1, 0).transformDirection(liftOut) };
const unitIn = { P: V(UNIT.entryX, UNIT.railY, 0), t: V(1, 0, 0), n: Y.clone() };
/* Un point relevé sur la photo, entre deux supports : sa hauteur est interpolée entre celles de ses voisins (plus `dy`). */
const free = (u, v, dy = 0, bank = null) => ({ u, v, dy, bank }); // `bank` : dévers lu sur la photo, en degrés, positif vers la gauche du sens de marche
const COURSE = [
  { P: liftEnd.P, n: liftEnd.n }, { P: liftEnd.P.clone().addScaledVector(liftEnd.t, 14), n: liftEnd.n },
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
const STEP = 2;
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
  PATH.forEach((q, i) => {
    const a = PATH[Math.max(0, i - 1)].P, b = PATH[Math.min(PATH.length - 1, i + 1)].P;
    q.t = b.clone().sub(a).normalize();
    q.n = q.n.clone().addScaledVector(q.t, -q.n.dot(q.t)).normalize();
  });
  // La position de chaque tête le long de la voie.
  for (const [name, k] of Object.entries(KNOTS)) {
    let best = 0;
    PATH.forEach((q, i) => { if (q.P.distanceTo(k.P) < PATH[best].P.distanceTo(k.P)) best = i; });
    k.index = best;
  }
}
const TRACK_LENGTH = (PATH.length - 1) * STEP;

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

/* Chapitre 4 : un clip sur chaque tête, puis la spine. Chapitre 5 : les traverses. Chapitre 6 : les deux rails. */
tag = 'mounts';
const mountAt = new Set();
for (const k of Object.values(KNOTS)) {
  const q = PATH[k.index];
  add('tie-mount', onTrack(q.P, q.t, q.n));
  mountAt.add(k.index);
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
  for (const m of seams) for (const side of [-1, 1]) for (const dx of [-3.2, 3.2]) {
    const p = V(dx, -7.5, side * (LIFTDRAW.width / 2)).applyMatrix4(m);
    const outward = V(0, 0, side).transformDirection(m);
    screws.push(along(p, outward.clone().negate()));
  }
  add('screw-m2x4', M4(), { instances: screws, qty: screws.length });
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
const CHAPTER = (t) => (/^(base|unit|feet|fund)$/.test(t) ? 1 : /^(lift|trestle|screws)$/.test(t) ? 2 : /^sup:/.test(t) ? 3 : /^(mounts|spine)$/.test(t) ? 4 : t === 'ties' ? 5 : 6);

/* Les planches. `tags` : les étiquettes des pièces que la planche pose. `also` : un gros plan sur les pièces d'une planche
   précédente, qui restent en noir. Seules la première et la dernière montrent le circuit entier. */
const PLATES = [
  { n: 1, final: true, camera: [-420, 330, -610], target: [45, 48, -80], fov: 30 },
  { n: 2, step: 1, tags: ['base', 'unit'], camera: [-250, 560, -560], target: [45, 0, -92], fov: 30 },
  { n: 3, step: 1, tags: ['feet', 'fund'], camera: [-120, 620, -470], target: [40, 0, -95], fov: 30 },
  { n: 4, step: 1, also: [3], camera: [-40, 150, -330], target: [70, 8, -95], fov: 26 },
  { n: 5, step: 2, tags: ['trestle'], camera: [10, 170, -235], target: [203, 62, -2], fov: 28 },
  { n: 6, step: 2, tags: ['lift', 'screws'], camera: [-95, 190, -400], target: [95, 78, 0], fov: 28 },
  { n: 7, step: 2, also: [6], camera: [60, 215, -150], target: [200, 122, 0], fov: 26 },
  { n: 8, step: 3, tags: ['sup:backLeft', 'sup:frontLeft'], camera: [60, 190, -400], target: [252, 48, -120], fov: 26 },
  { n: 9, step: 3, tags: ['sup:centre', 'sup:waist'], camera: [-160, 170, -370], target: [30, 48, -112], fov: 26 },
  { n: 10, step: 3, tags: ['sup:right1', 'sup:right2', 'sup:right3'], camera: [-380, 190, -330], target: [-160, 30, -125], fov: 26 },
  { n: 11, step: 4, tags: ['mounts', 'spine'], camera: [-330, 400, -560], target: [45, 50, -90], fov: 28 },
  { n: 12, step: 4, also: [11], camera: [-60, 185, -290], target: [50, 92, -130], fov: 24 },
  { n: 13, step: 5, tags: ['ties'], camera: [80, 210, -420], target: [240, 72, -120], fov: 26 },
  { n: 14, step: 5, also: [13], camera: [-390, 210, -330], target: [-150, 55, -120], fov: 26 },
  { n: 15, step: 6, tags: ['rails'], camera: [-150, 260, -400], target: [140, 95, -40], fov: 28 },
  { n: 16, step: 6, also: [15], camera: [-330, 150, -250], target: [-95, 40, -40], fov: 26 },
  { n: 17, final: true, camera: [-330, 250, -520], target: [60, 62, -70], fov: 30 },
  { n: 18, final: true, camera: [-20, 215, -215], target: [128, 108, 0], fov: 26 },
];
/*__/PLATES__*/
for (const piece of pieces) {
  piece.chapter = CHAPTER(piece.tag);
  const def = PLATES.find((pl) => pl.tags && pl.tags.some((t) => new RegExp(`^(${t})$`).test(piece.tag)));
  if (!def) throw new Error(`aucune planche ne pose « ${piece.tag} »`);
  piece.plate = def.n;
}

const line = (piece) => {
  const out = { model: piece.model, plate: piece.plate };
  if (piece.part && !piece.free) out.part = piece.part;
  if (piece.label && !piece.free) out.label = piece.label;
  if (piece.qty) out.qty = piece.qty;
  if (piece.sy) out.sy = r5(piece.sy);
  if (piece.length) out.length = piece.length;
  if (piece.sweep) out.sweep = piece.sweep;
  if (piece.instances) out.instances = piece.instances.map(pq);
  else if (!['spine', 'rail'].includes(piece.model)) out.at = pq(piece.m);
  return out;
};
const sample = (q) => [r2(q.P.x), r2(q.P.y), r2(q.P.z), r5(q.n.x), r5(q.n.y), r5(q.n.z)];
const UNITDRAW = { ...UNIT, base: { inset: 14, half: 20, height: 8.5 }, body: { x0: -128, x1: -14, half: 15, height: 24, dome: 30 }, wheel: { x: -62, y: 22, z: 14.5, radius: 17, teeth: 40, depth: 3.5, handle: 15, crank: [-9, -9] }, pinion: { x: -40, y: 37, radius: 6, teeth: 12, depth: 5 } };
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
  return { model: '/models/train-pieces.bin', detail: 'leger', tones: made.tones, parts: [...byKey.values()] };
}

const scene = {
  kit: 'lite',
  units: 'mm',
  model: '/models/legacy-kit.glb',
  unit: UNITDRAW,
  train: await trainOnLift(104),
  lift: LIFTDRAW,
  plates: PLATES.map(({ tags, ...rest }) => rest),
  track: {
    gauge: 18, railRadius: 1.7, spineOffset: -10.8, spineRadius: 2,
    path: PATH.map(sample), lift: LIFTPATH.map(sample), length: Math.round(TRACK_LENGTH), liftLength: Math.round((LIFTPATH.length - 1) * STEP),
  },
  steps: [1, 2, 3, 4, 5, 6].map((n) => ({ n, parts: pieces.filter((p) => p.chapter === n).map(line) })),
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
