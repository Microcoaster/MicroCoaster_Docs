/* Construit data/scenes/lite.json : le montage du Starter Kit Lite, pièce par pièce.
   À relancer après toute modification :  node data/scenes/build-lite.mjs

   Le circuit est reconstitué à partir des deux photos du manuel (planches 4 et 5) et des images du kit. Les pièces
   viennent de assets/models/legacy-kit.glb. Elles sont posées par leurs points d'accroche (nœuds `snap_*` du modèle) :
   chaque plateforme s'accroche à la précédente, chaque support part d'un Fundament, la voie passe par le sommet de
   chaque support. Rien n'est placé à la main dans l'espace.

   Repère : millimètres, +Y vers le haut, +X dans le sens de marche sur le lift. Le bloc du lift est à l'origine.
   Vu de dessus, le circuit s'étend du côté -Z. Dans ce fichier, `w` vaut -Z et les caps se comptent de +X vers +w. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from '../../assets/vendor/three/three.module.min.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..', '..');
const V = (x, y, z) => new T.Vector3(x, y, z);
const Y = V(0, 1, 0);
const rad = (d) => (d * Math.PI) / 180;

/* ---------- Le modèle : points d'accroche de chaque pièce ---------- */

const glb = fs.readFileSync(path.join(root, 'assets', 'models', 'legacy-kit.glb'));
const gltf = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8'));
const MODELS = {};
for (const index of gltf.scenes[0].nodes) {
  const node = gltf.nodes[index];
  const snaps = {};
  const walk = (n, parent) => {
    const m = new T.Matrix4().compose(
      V(...(n.translation || [0, 0, 0])).multiplyScalar(1000),
      new T.Quaternion(...(n.rotation || [0, 0, 0, 1])),
      V(1, 1, 1)
    );
    const local = parent.clone().multiply(m);
    if (n.extras && n.extras.snap) snaps[n.extras.id] = local;
    for (const c of n.children || []) walk(gltf.nodes[c], local);
  };
  for (const c of node.children || []) walk(gltf.nodes[c], new T.Matrix4());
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
  'foot-a': 'legacy-feet-a', 'foot-b': 'legacy-feet-b', 'base-hex': 'legacy-fundament',
  'joint-a': 'legacy-joint-a', 'joint-b': 'legacy-joint-b', 'joint-d': 'legacy-joint-d',
  'hub-b': 'legacy-track-b', 'hub-c': 'legacy-track-c', 'tie-mount': 'legacy-spine-clip', tie: 'legacy-track-a',
  'lift-low': 'legacy-lift-segment-a', 'lift-straight': 'legacy-lift-segment-b', 'lift-top': 'legacy-lift-segment-c',
  'lift-end': 'legacy-lift-top',
};
const LETTER = { a: 'A', b: 'B', c: 'C', d: 'D', e: 'E' };
const LENGTH = { a: 22.6, b: 36.2, c: 58.1, d: 94.3, e: 152.8 }; // longueurs du modèle
const pieces = [];
let plate = 1;
let chapter = 1;

function add(model, m, extra = {}) {
  const piece = { model, m: m.clone(), plate, chapter, ...extra };
  if (PART[model]) piece.part = PART[model];
  const sup = model.match(/^support-([a-e])$/);
  if (sup) Object.assign(piece, { part: 'legacy-support-beams', label: `Support-${LETTER[sup[1]]}` });
  if (model === 'screw-m2x4') Object.assign(piece, { part: 'legacy-m2-screws', label: 'M2x4' });
  pieces.push(piece);
  return piece;
}
const at = (piece, id) => piece.m.clone().multiply(snapOf(piece.model, id));
const posOf = (piece, id) => V().setFromMatrixPosition(at(piece, id));

/** Accroche `a` de la pièce sur l'accroche `b` de la cible : les axes +Y se font face, les axes +Z coïncident. */
const FLIP = new T.Matrix4().makeRotationZ(Math.PI);
function mate(model, a, target, b, roll = 0) {
  return at(target, b).multiply(FLIP).multiply(new T.Matrix4().makeRotationY(rad(roll))).multiply(snapOf(model, a).clone().invert());
}

/** Repère dont l'axe local `l1` suit `w1`, et l'axe local `l2` suit `w2` au mieux. */
function basis(a, b) {
  const e1 = a.clone().normalize();
  const e2 = b.clone().addScaledVector(e1, -b.dot(e1)).normalize();
  return new T.Matrix4().makeBasis(e1, e2, e1.clone().cross(e2));
}
function oriented(origin, l1, w1, l2, w2) {
  const r = basis(w1, w2).multiply(basis(l1, l2).transpose());
  return r.setPosition(origin);
}
/** Pièce de révolution (support, joint, embase) : son axe local +Y suit `axis`, depuis `origin`. */
const along = (origin, axis, ref = V(1, 0, 0), localRef = V(1, 0, 0)) => oriented(origin, Y, axis, localRef, Math.abs(ref.clone().normalize().dot(axis.clone().normalize())) > 0.99 ? V(0, 0, 1) : ref);
/** Pièce de voie : +X dans le sens de marche, +Y selon la normale de la voie. */
const onTrack = (p, tangent, normal) => oriented(p, V(1, 0, 0), tangent, Y, normal);

/* ---------- Chapitre 1 : la base ---------- */

// Le bloc du lift à manivelle n'existe pas dans le modèle : la visionneuse le dessine (voir assets/js/scene.js).
// Ses accroches sont celles du bloc motorisé : anneau en +X, disque en -X, entrée de voie à 48 mm de haut.
const unit = add('crank-unit', new T.Matrix4(), { name: 'Lift unit' });
unit.model = 'lift-unit'; // pour lire ses accroches
const UNIT = { m: unit.m, model: 'lift-unit' };
unit.model = 'crank-unit';

// La ligne de plateformes, fermée sur le bloc du lift. Chaque entrée : type et cap de la pièce, en degrés.
// Les caps ne changent que par pas de 22,5°, 45° au plus d'une pièce à la suivante.
const LOOP = [
  ['a', 0], ['a', 0], ['c', 0], // sous le lift
  ['a', 22.5], ['a', 45], ['a', 67.5], ['a', 90], ['a', 135], // premier lobe, autour du chevalet
  ['a', 157.5], ['a', 157.5], ['b', 202.5], ['a', 202.5], ['a', 202.5], ['a', 157.5], // devant, jusqu'à la taille
  ['b', 135], ['a', 180], ['a', 202.5], ['a', 225], ['a', 247.5], ['a', 247.5], ['a', 270], ['a', 315], // second lobe, autour du bloc
];
const platforms = [];
{
  let previous = UNIT;
  let heading = 0;
  for (const [type, h] of LOOP) {
    const model = `platform-${type}`;
    const p = add(model, mate(model, 'disc', previous, 'ring', heading - h));
    platforms.push(p);
    previous = p;
    heading = h;
  }
  // Contrôles : le cap réel de chaque pièce, et la fermeture de la boucle sur le disque du bloc.
  platforms.forEach((p, i) => {
    const d = posOf(p, 'ring').sub(posOf(p, 'disc'));
    const real = (Math.atan2(-d.z, d.x) * 180) / Math.PI;
    const diff = (((real - LOOP[i][1]) % 360) + 540) % 360 - 180;
    if (Math.abs(diff) > 0.01) throw new Error(`plateforme ${i} : cap ${real.toFixed(1)} au lieu de ${LOOP[i][1]}`);
  });
  const gap = posOf(previous, 'ring').distanceTo(posOf(UNIT, 'disc'));
  if (gap > 0.5) throw new Error(`la boucle de plateformes ne se ferme pas : ${gap.toFixed(2)} mm`);
  console.log(`boucle de ${platforms.length} plateformes, écart de fermeture ${gap.toFixed(2)} mm`);
}

/** Trou d'une plateforme le plus proche d'un point (x, w). */
const holeIds = (p) => Object.keys(MODELS[p.model].snaps).filter((id) => id.startsWith('hole_'));
const slotIds = (p) => Object.keys(MODELS[p.model].snaps).filter((id) => id.startsWith('slot_'));

plate = 2;
const fundaments = [];
function fundamentOn(target, id) {
  const f = add('base-hex', mate('base-hex', 'bottom', target, id));
  fundaments.push(f);
  return f;
}
/** Pied engagé dans l'encoche d'une plateforme, du côté intérieur (vers `toward`) ou extérieur. */
function footOn(platform, type, toward, pick = 0) {
  const slots = slotIds(platform)
    .map((id) => ({ id, m: mate(`foot-${type}`, 'tongue', platform, id) }))
    .map((s) => ({ ...s, seat: V().setFromMatrixPosition(s.m.clone().multiply(snapOf(`foot-${type}`, 'seat'))) }))
    .sort((a, b) => a.seat.distanceTo(toward) - b.seat.distanceTo(toward));
  const foot = add(`foot-${type}`, slots[pick].m);
  return { foot, fundament: fundamentOn(foot, 'seat') };
}

// Les quatre pieds : deux pour le chevalet de la crête, un pour la jambe de force du milieu, un pour la voie basse.
const C = platforms[2];
const trestleFeet = [footOn(C, 'b', V(274.8, 0, 80)), footOn(C, 'b', V(274.8, 0, -80))];
const braceFoot = footOn(platforms[11], 'b', V(222, 0, -106));
const lowFoot = footOn(platforms[13], 'b', V(86, 0, -88));
// Un Fundament sur le trou de chaque plateforme qui porte un support.
const POSTS = { far: 5, low: 8, mid: 11, s4: 13, s6: 15, s7: 17, s8: 20 };
const postBase = {};
for (const [name, i] of Object.entries(POSTS)) postBase[name] = { platform: platforms[i], fundament: fundamentOn(platforms[i], 'hole_1') };

/* ---------- Chapitre 2 : le lift ---------- */

chapter = 2;
plate = 3;
// Le tracé du lift : bloc, pied courbe, segment droit, deux segments de crête, embout. Posé avant le chevalet pour connaître la crête,
// dessiné après lui.
const liftParts = [];
{
  const entry = { model: 'lift-unit', m: unit.m.clone().multiply(new T.Matrix4().makeTranslation(41.6, 38, 0)) };
  // `track_out` appartient à la pièce mobile `gear-segment` du bloc, placée en (41.6, 38, 0).
  const out = unit.m.clone().multiply(new T.Matrix4().makeTranslation(41.6 + 27.8, 38 + 10, 0));
  let m = out.clone(); // les segments du lift ont leur origine sur `track_in`, +X dans le sens de marche
  for (const model of ['lift-low', 'lift-straight', 'lift-top', 'lift-top', 'lift-end']) {
    liftParts.push({ model, m: m.clone() });
    const o = snapOf(model, 'track_out');
    // Le repère de sortie : même position que l'accroche, +X le long de la voie.
    const t = V().setFromMatrixPosition(m.clone().multiply(o));
    const dir = V(0, 1, 0).applyMatrix4(new T.Matrix4().extractRotation(m.clone().multiply(o))); // +Y de l'accroche sort de la pièce : le sens de marche
    m = onTrack(t, dir, V(0, 1, 0).applyAxisAngle(V(0, 0, 1), Math.atan2(dir.y, dir.x)));
    void entry;
  }
}
// Deux Lift-Segment-C se suivent : `lift['lift-top']` est le premier, celui que porte le chevalet.
const lift = Object.fromEntries([...liftParts].reverse().map((p) => [p.model, p]));

// Le chevalet : deux Support-E écartés, réunis sous la crête par un Support-A que le Joint-D accroche au lift.
{
  const top = lift['lift-top'];
  const belly = at(top, 'belly');
  const bellyP = V().setFromMatrixPosition(belly);
  const out = V(0, 1, 0).applyMatrix4(new T.Matrix4().extractRotation(belly)); // sort du lift, vers le bas
  const padL = posOf(trestleFeet[0].fundament, 'top');
  const padR = posOf(trestleFeet[1].fundament, 'top');
  const LEG = 7.5 + LENGTH.e + 7.5; // d'un boulon à l'autre
  const HALF = LENGTH.a / 2 + 7.5; // du milieu de la traverse à son boulon
  // La traverse se trouve à 8 mm sous le ventre du lift. Le Joint-D peut glisser le long du lift : on cherche la
  // position où les deux jambes ont exactement la longueur d'un Support-E.
  const centre = V(298.5, 122.2, 0); // centre de l'arc de la crête, dans le plan du lift
  const radius = bellyP.distanceTo(centre) - 8;
  const pivotLow = (pad) => pad.clone().add(V(0, 7.5, 0));
  const error = (theta) => {
    const bar = centre.clone().add(V(-Math.sin(theta) * radius, Math.cos(theta) * radius, 0));
    return bar.clone().add(V(0, 0, HALF)).distanceTo(pivotLow(padL)) - LEG;
  };
  if (process.argv.includes('--trace')) console.log('ventre', bellyP.toArray(), 'pieds', padL.toArray(), padR.toArray(), 'rayon', radius, liftParts.map((p) => [p.model, ...V().setFromMatrixPosition(p.m).toArray().map((x) => +x.toFixed(1))]), [0, 10, 20, 30, 45].map((d) => error(rad(d)).toFixed(1)));
  let lo = rad(0), hi = rad(45);
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (error(lo) * error(mid) <= 0) hi = mid; else lo = mid;
  }
  const theta = (lo + hi) / 2;
  if (Math.abs(error(theta)) > 0.01) throw new Error('le chevalet ne se ferme pas');
  const bar = centre.clone().add(V(-Math.sin(theta) * radius, Math.cos(theta) * radius, 0));
  const normal = V(-Math.sin(theta), Math.cos(theta), 0); // de la traverse vers le lift
  void out;
  for (const [pad, side] of [[padL, 1], [padR, -1]]) {
    const low = pivotLow(pad);
    const high = bar.clone().add(V(0, 0, side * HALF));
    const leg = high.clone().sub(low).normalize();
    const bolt = Y.clone().cross(leg).normalize();
    add('joint-a', oriented(pad, Y, Y, V(-1, 0, 0), bolt));
    add('joint-a', oriented(low.clone().addScaledVector(leg, 7.5), Y, leg.clone().negate(), V(-1, 0, 0), bolt.clone().negate()));
    add('support-e', along(low.clone().addScaledVector(leg, 7.5), leg));
    const boltTop = V(0, 0, side).cross(leg).normalize();
    add('joint-a', oriented(high.clone().addScaledVector(leg, -7.5), Y, leg, V(-1, 0, 0), boltTop));
    add('joint-a', oriented(high.clone().add(V(0, 0, -side * 7.5)), Y, V(0, 0, side), V(-1, 0, 0), boltTop.clone().negate()));
  }
  add('support-a', along(bar.clone().add(V(0, 0, -LENGTH.a / 2)), V(0, 0, 1), Y));
  // Joint-D : le collier autour de la traverse, le berceau vers le lift.
  const d = MODELS['joint-d'].snaps;
  const clampAxis = V(0, 1, 0).applyMatrix4(new T.Matrix4().extractRotation(d.clamp));
  add('joint-d', oriented(bar, clampAxis, V(0, 0, 1), Y, normal));
  console.log(`chevalet : traverse en x ${bar.x.toFixed(1)}, y ${bar.y.toFixed(1)} ; jambes inclinées de ${((Math.acos((bar.y - pivotLow(padL).y) / LEG) * 180) / Math.PI).toFixed(1)}°`);
}

plate = 4;
const liftPieces = liftParts.map((p) => add(p.model, p.m));
// Quatre vis M2x4 par jonction : deux de chaque côté.
for (const p of liftPieces) {
  for (const side of [1, -1]) {
    for (const down of [-5.5, -12.5]) {
      const head = p.m.clone().multiply(new T.Matrix4().makeTranslation(4.5, down, side * 9.9));
      const m = oriented(V().setFromMatrixPosition(head), Y, V(0, 0, side), V(1, 0, 0), V(1, 0, 0).applyMatrix4(new T.Matrix4().extractRotation(p.m)));
      add('screw-m2x4', m);
    }
  }
}

/* ---------- Chapitre 3 : les supports de la voie ---------- */

chapter = 3;
const stations = [];
/**
 * Un support de voie : du Fundament à l'embase (Track-B ou Track-C).
 * `lower` : support vertical planté dans le Fundament. `upper` : support incliné après la paire de Joint-A.
 * `tilt` et `az` : inclinaison de la partie haute, en degrés, et direction vers laquelle elle penche (cap).
 */
function support(name, base, { lower, upper, tilt = 0, az = 0 }) {
  const socket = posOf(base.fundament, 'top');
  let foot = socket.clone();
  if (lower) {
    if (!base.platform) throw new Error(`${name} : un support vertical part d'un trou de plateforme`);
    const floor = posOf(base.platform, 'floor_1');
    add(`support-${lower}`, along(floor, Y));
    foot = floor.clone().add(V(0, LENGTH[lower], 0));
  }
  const lean = V(Math.cos(rad(az)), 0, -Math.sin(rad(az)));
  const u = Y.clone().multiplyScalar(Math.cos(rad(tilt))).addScaledVector(lean, Math.sin(rad(tilt))).normalize();
  const bolt = tilt ? Y.clone().cross(lean).normalize() : V(1, 0, 0);
  const pivot = foot.clone().add(V(0, 7.5, 0));
  add('joint-a', oriented(foot, Y, Y, V(-1, 0, 0), bolt));
  let tip = pivot.clone().addScaledVector(u, 7.5);
  add('joint-a', oriented(tip, Y, u.clone().negate(), V(-1, 0, 0), bolt.clone().negate()));
  const main = { pivot, u, bolt, from: tip.clone() };
  let hub = 'hub-b';
  if (upper) {
    add(`support-${upper}`, along(tip, u, bolt));
    tip = tip.clone().addScaledVector(u, LENGTH[upper]);
    hub = 'hub-c';
  }
  const h = add(hub, along(tip, u, bolt));
  const p = posOf(h, 'face').addScaledVector(u, 15.2); // l'axe de la voie, au-dessus de l'embase
  stations.push({ name, p, n: u, plate });
  if (process.argv.includes('--trace')) console.log(name, p.toArray().map((x) => +x.toFixed(1)));
  return { ...main, to: tip, p };
}

plate = 5;
support('far', postBase.far, { lower: 'd', upper: 'a', tilt: 14, az: 200 });
support('low', postBase.low, { lower: 'b', tilt: 12, az: 110 });
{
  // Le milieu : un support incliné vers l'intérieur, tenu par une jambe de force qui part d'un pied.
  const main = support('mid', postBase.mid, { lower: 'b', upper: 'c', tilt: 16, az: 270 });
  const pad = posOf(braceFoot.fundament, 'top');
  const low = pad.clone().add(V(0, 7.5, 0));
  const LEG = 7.5 + LENGTH.c + 7.5;
  const side = pad.clone().sub(main.pivot).setY(0).normalize(); // du support vers le pied, à l'horizontale
  const v = side.clone().addScaledVector(main.u, -side.dot(main.u)).normalize(); // perpendiculaire au support, vers le pied
  // Le Joint-B glisse le long du support : on cherche où la jambe de force a la longueur d'un Support-C.
  const eye = (s) => main.pivot.clone().addScaledVector(main.u, s).addScaledVector(v, 14.7);
  let best = null;
  for (let s = 7.5 + 8; s <= 7.5 + LENGTH.c - 8; s += 0.01) {
    const e = Math.abs(eye(s).distanceTo(low) - LEG);
    if (!best || e < best.e) best = { s, e };
  }
  if (best.e > 0.05) throw new Error(`la jambe de force ne se ferme pas : ${best.e.toFixed(2)} mm`);
  const q = eye(best.s);
  const leg = q.clone().sub(low).normalize();
  const bolt = v.clone().cross(main.u).normalize();
  add('joint-a', oriented(pad, Y, Y, V(-1, 0, 0), bolt));
  add('joint-a', oriented(low.clone().addScaledVector(leg, 7.5), Y, leg.clone().negate(), V(-1, 0, 0), bolt.clone().negate()));
  add('support-c', along(low.clone().addScaledVector(leg, 7.5), leg, bolt));
  add('joint-a', oriented(q.clone().addScaledVector(leg, -7.5), Y, leg, V(-1, 0, 0), bolt));
  // Joint-B : axe local Y le long du support, œil du côté local +X, normale de l'œil en local +Z.
  add('joint-b', oriented(main.pivot.clone().addScaledVector(main.u, best.s), Y, main.u, V(1, 0, 0), v));
  console.log(`jambe de force : Joint-B à ${(best.s - 7.5).toFixed(1)} mm du bas du Support-C`);
}
plate = 6;
support('s4', postBase.s4, { lower: 'b', upper: 'b', tilt: 40, az: 311 });
support('s5', lowFoot, { tilt: 16, az: 130 });
support('s6', postBase.s6, { tilt: 15, az: 241 });
support('s7', postBase.s7, { tilt: 15, az: 291 });
support('s8', postBase.s8, { tilt: 12, az: 190 });

/* ---------- Le tracé de la voie ---------- */

// Points de passage : la sortie du lift, le sommet de chaque support, l'entrée du bloc. `free` : point sans support,
// qui donne sa forme à une courbe.
const crest = (() => {
  const end = lift['lift-end'];
  return V().setFromMatrixPosition(at(end, 'track_out'));
})();
// La sortie de l'embout descend : le second Lift-Segment-C a fait basculer la voie.
const crestT = V(0, 1, 0).applyMatrix4(new T.Matrix4().extractRotation(at(lift['lift-end'], 'track_out'))).normalize();
const crestN = V(-crestT.y, crestT.x, 0);
if (process.argv.includes('--trace')) console.log('sortie', crest.toArray().map((x) => +x.toFixed(1)), crestT.toArray().map((x) => +x.toFixed(3)));
const entry = V(18.6, 48, 0);
const station = Object.fromEntries(stations.map((s) => [s.name, s]));
const WAY = [
  { p: crest, t: crestT, n: crestN, k: 1.1 },
  station.far,
  station.low,
  station.mid,
  station.s4,
  station.s5,
  station.s6,
  station.s7,
  station.s8,
  { free: V(-117, 49, -13) },
  { p: V(-80, 48, 0), t: V(1, 0, 0), n: Y },
  { p: entry, t: V(1, 0, 0), n: Y },
].map((w) => (w.free ? { p: w.free, k: w.k } : w));

// Tangentes : la corde entre les deux voisins, ramenée dans le plan perpendiculaire à l'axe du support.
WAY.forEach((w, i) => {
  if (!w.t) {
    const a = WAY[i - 1].p, b = WAY[i + 1].p;
    w.t = b.clone().sub(a).normalize();
  }
  if (w.n) w.t = w.t.clone().addScaledVector(w.n, -w.t.dot(w.n)).normalize();
});
// Courbe de Hermite d'un point au suivant, échantillonnée tous les 2 mm environ.
const path3 = [];
for (let i = 0; i < WAY.length - 1; i++) {
  const a = WAY[i], b = WAY[i + 1];
  const chord = a.p.distanceTo(b.p);
  const ta = a.t.clone().multiplyScalar(chord * (a.k || 1));
  const tb = b.t.clone().multiplyScalar(chord * (b.k || 1));
  const steps = Math.max(4, Math.ceil(chord / 2));
  for (let s = i ? 1 : 0; s <= steps; s++) {
    const u = s / steps, u2 = u * u, u3 = u2 * u;
    const p = a.p.clone().multiplyScalar(2 * u3 - 3 * u2 + 1).addScaledVector(ta, u3 - 2 * u2 + u).addScaledVector(b.p, -2 * u3 + 3 * u2).addScaledVector(tb, u3 - u2);
    path3.push({ p, seg: i, u });
  }
}
// Abscisse, tangente et normale en chaque point. La normale passe en douceur d'un support au suivant ; sur un point
// libre elle est celle qu'on obtient entre les deux supports voisins.
let total = 0;
path3.forEach((q, i) => {
  if (i) total += q.p.distanceTo(path3[i - 1].p);
  q.s = total;
});
WAY.forEach((w, i) => {
  w.s = i === WAY.length - 1 ? total : path3.find((q) => q.seg === i && q.u === 0 || (i && q.seg === i - 1 && q.u === 1)).s;
});
WAY[0].s = 0;
const fixed = WAY.filter((w) => w.n);
path3.forEach((q, i) => {
  const a = path3[Math.max(0, i - 1)].p, b = path3[Math.min(path3.length - 1, i + 1)].p;
  q.t = b.clone().sub(a).normalize();
  let k = fixed.findIndex((w) => w.s > q.s);
  if (k < 0) k = fixed.length - 1;
  k = Math.max(1, k);
  const f0 = fixed[k - 1], f1 = fixed[k];
  let u = Math.min(1, Math.max(0, (q.s - f0.s) / (f1.s - f0.s)));
  u = u * u * (3 - 2 * u);
  const n = f0.n.clone().lerp(f1.n, u);
  q.n = n.addScaledVector(q.t, -n.dot(q.t)).normalize();
});
const frameAt = (s) => {
  let i = path3.findIndex((q) => q.s >= s);
  if (i <= 0) i = 1;
  const a = path3[i - 1], b = path3[i];
  const u = (s - a.s) / (b.s - a.s || 1);
  const t = a.t.clone().lerp(b.t, u).normalize();
  const n = a.n.clone().lerp(b.n, u);
  return { p: a.p.clone().lerp(b.p, u), t, n: n.addScaledVector(t, -n.dot(t)).normalize() };
};
// Rayon de courbure minimal, pour repérer un tracé trop serré.
{
  let min = Infinity, where = 0;
  for (let i = 6; i < path3.length - 6; i++) {
    const a = path3[i - 6].p, b = path3[i].p, c = path3[i + 6].p;
    const ab = a.distanceTo(b), bc = b.distanceTo(c), ca = c.distanceTo(a);
    const area = b.clone().sub(a).cross(c.clone().sub(a)).length() / 2;
    const r = area ? (ab * bc * ca) / (4 * area) : Infinity;
    if (r < min) { min = r; where = path3[i].s; }
  }
  console.log(`voie : ${total.toFixed(0)} mm de la crête au bloc, rayon minimal ${min.toFixed(0)} mm à ${where.toFixed(0)} mm`);
}

/* ---------- Chapitres 4 à 6 : spine, traverses, rails ---------- */

chapter = 4;
plate = 7;
const clipAt = [];
for (const st of stations) {
  const w = WAY.find((x) => x === st);
  const f = frameAt(w.s);
  add('tie-mount', onTrack(st.p, f.t, st.n));
  clipAt.push(w.s);
}
add('spine', new T.Matrix4(), { part: 'legacy-rails-spine', label: 'Spine' });

chapter = 5;
plate = 8;
// Les traverses : une tous les 9 mm environ, sauf là où un clip de spine tient déjà la place.
const PITCH = 9;
const slots = Math.round(total / PITCH);
const ties = [];
for (let i = 0; i < slots; i++) {
  const s = ((i + 0.5) * total) / slots;
  if (clipAt.some((c) => Math.abs(c - s) < PITCH * 0.55)) continue;
  const f = frameAt(s);
  ties.push(onTrack(f.p, f.t, f.n));
}
add('tie', new T.Matrix4(), { qty: ties.length, instances: ties });

chapter = 6;
plate = 9;
add('rail', new T.Matrix4(), { part: 'legacy-rails-spine', label: 'Rail', qty: 2 });

/* ---------- Le lift et la chaîne : tracés ---------- */

// L'axe de la voie sur le lift, de l'entrée du bloc à la sortie de l'embout.
const liftPath = [];
{
  const push = (p, t) => liftPath.push({ p, t, n: V(-t.y, t.x, 0) });
  for (let x = entry.x; x < 69.4; x += 2) push(V(x, 48, 0), V(1, 0, 0));
  for (const part of liftPieces) {
    const a = V().setFromMatrixPosition(part.m);
    const b = posOf(part, 'track_out');
    const ta = V(1, 0, 0).applyMatrix4(new T.Matrix4().extractRotation(part.m));
    const tb = V(0, 1, 0).applyMatrix4(new T.Matrix4().extractRotation(at(part, 'track_out')));
    const turn = Math.atan2(ta.x * tb.y - ta.y * tb.x, ta.dot(tb));
    const chord = a.distanceTo(b);
    const n = Math.max(2, Math.ceil(chord / 2));
    for (let i = 0; i < n; i++) {
      const u = i / n;
      if (Math.abs(turn) < 1e-4) push(a.clone().lerp(b, u), ta);
      else {
        // Arc de cercle tangent aux deux bouts.
        const r = chord / (2 * Math.sin(Math.abs(turn) / 2));
        const c = a.clone().add(V(-ta.y, ta.x, 0).multiplyScalar(Math.sign(turn) * r));
        const start = a.clone().sub(c);
        const p = c.clone().add(start.applyAxisAngle(V(0, 0, 1), turn * u));
        push(p, ta.clone().applyAxisAngle(V(0, 0, 1), turn * u));
      }
    }
  }
  push(crest, crestT);
  let s = 0;
  liftPath.forEach((q, i) => {
    if (i) s += q.p.distanceTo(liftPath[i - 1].p);
    q.s = s;
  });
}
const liftLength = liftPath[liftPath.length - 1].s;

// La chaîne : brin du haut à 3,4 mm sous l'axe des rails, brin de retour à 13,9 mm, un demi-tour autour du pignon du
// bloc (en x = 41,6) et un autre dans l'embout de la crête. Longueur de la boucle, pour le compte des maillons.
const chain = (() => {
  const UP = -3.4, DOWN = -13.9;
  const sprocket = 41.6;
  const turnTop = crest.x - 8.1 * crestT.x; // milieu de l'embout
  const run = liftPath.filter((q) => q.p.x >= sprocket && q.p.x <= turnTop + 1e-6);
  const len = (off) => run.reduce((sum, q, i) => (i ? sum + q.p.clone().addScaledVector(q.n, off).distanceTo(run[i - 1].p.clone().addScaledVector(run[i - 1].n, off)) : 0), 0);
  const upper = len(UP), lower = len(DOWN);
  const turns = Math.PI * ((UP - DOWN) / 2) * 2;
  return { upper, lower, turns, loop: upper + lower + turns, run };
})();
console.log(`chaîne : brin haut ${chain.upper.toFixed(1)} mm, brin bas ${chain.lower.toFixed(1)} mm, demi-tours ${chain.turns.toFixed(1)} mm, boucle ${chain.loop.toFixed(1)} mm, soit ${(chain.loop / 5.9).toFixed(1)} maillons de 5,9 mm`);

/* ---------- Vue d'ensemble : le circuit fini, chaîne posée, train sur le lift ---------- */

chapter = 0;
plate = 10;
{
  // Les maillons visibles : le brin du haut. Un maillon à crochet, puis quatre plats.
  const links = { plain: [], dog: [] };
  const start = chain.run[0].s;
  for (let i = 0; i * 5.9 < chain.upper - 4; i++) {
    const s = start + i * 5.9;
    let k = liftPath.findIndex((q) => q.s >= s);
    if (k <= 0) k = 1;
    const a = liftPath[k - 1], b = liftPath[k];
    const u = (s - a.s) / (b.s - a.s || 1);
    const t = a.t.clone().lerp(b.t, u).normalize();
    const n = V(-t.y, t.x, 0);
    const m = onTrack(a.p.clone().lerp(b.p, u).addScaledVector(n, -3.4), t, n);
    (i % 5 === 0 ? links.dog : links.plain).push(m);
  }
  add('chain-link-dog', new T.Matrix4(), { instances: links.dog, free: true });
  add('chain-link', new T.Matrix4(), { instances: links.plain, free: true });

  // Le train, sur le segment droit du lift comme sur la planche 4 du manuel.
  const axle = (s) => {
    let k = liftPath.findIndex((q) => q.s >= s);
    if (k <= 0) k = 1;
    const a = liftPath[k - 1], b = liftPath[k];
    const u = (s - a.s) / (b.s - a.s || 1);
    const t = a.t.clone().lerp(b.t, u).normalize();
    return { m: onTrack(a.p.clone().lerp(b.p, u), t, V(-t.y, t.x, 0)), model: null };
  };
  const head = liftLength - 122;
  const free = { free: true };
  const front = add('train-front', axle(head).m, free);
  add('train-wheelset', front.m, free);
  add('train-nose', mate('train-nose', 'mount', front, 'nose'), free);
  [['train-chassis-front', 31.5], ['train-chassis-middle', 68.3], ['train-chassis-rear', 105.1]].forEach(([model, back]) => {
    const chassis = add(model, axle(head - back).m, free);
    add('train-wheelset', chassis.m, free);
    const body = add('train-body', mate('train-body', 'chassis', chassis, 'body'), free);
    for (const id of ['seat_rear_l', 'seat_rear_r', 'seat_front_l', 'seat_front_r']) {
      const seat = add('train-seat', mate('train-seat', 'base', body, id), free);
      add('train-restraint', mate('train-restraint', 'hinge', seat, 'hinge'), free);
    }
  });
}

/* ---------- Écriture ---------- */

const r2 = (x) => Math.round(x * 100) / 100;
const r5 = (x) => Math.round(x * 1e5) / 1e5;
const pq = (m) => {
  const p = V(), q = new T.Quaternion(), s = V();
  m.decompose(p, q, s);
  return [r2(p.x), r2(p.y), r2(p.z), r5(q.x), r5(q.y), r5(q.z), r5(q.w)];
};
const line = (piece) => {
  const out = { model: piece.model, plate: piece.plate };
  if (piece.part && !piece.free) out.part = piece.part;
  if (piece.label && !piece.free) out.label = piece.label;
  if (piece.qty) out.qty = piece.qty;
  if (piece.instances) out.instances = piece.instances.map(pq);
  else if (!['spine', 'rail'].includes(piece.model)) out.at = pq(piece.m);
  return out;
};

const TITLES = {
  1: { en: 'Base construction', fr: 'Construire la base' },
  2: { en: 'Lift assembly', fr: 'Monter le lift' },
  3: { en: 'Support construction', fr: 'Monter les supports' },
  4: { en: 'Track-spine installation', fr: 'Poser la spine' },
  5: { en: 'Track assembly', fr: 'Monter la voie' },
  6: { en: 'Rail installation', fr: 'Poser les rails' },
};
const existing = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(here, 'lite.json'), 'utf8')); } catch (e) { return {}; }
})();
const scene = {
  kit: 'lite',
  units: 'mm',
  model: '/models/legacy-kit.glb',
  // Cadrage de chaque planche : position de la caméra et point visé. Réglés à la main, gardés d'une construction à l'autre.
  plates: Array.from({ length: 10 }, (_, i) => {
    const n = i + 1;
    const old = (existing.plates || []).find((p) => p.n === n) || {};
    const step = n <= 2 ? 1 : n <= 4 ? 2 : n <= 6 ? 3 : n <= 9 ? n - 3 : 0;
    return { n, step, final: n === 10 || undefined, camera: old.camera || [-330, 420, -640], target: old.target || [70, 55, -70], fov: old.fov || 30 };
  }),
  track: {
    gauge: 18, railRadius: 1.7, spineOffset: -10.8, spineRadius: 2,
    path: path3.map((q) => [r2(q.p.x), r2(q.p.y), r2(q.p.z), r5(q.n.x), r5(q.n.y), r5(q.n.z)]),
    lift: liftPath.map((q) => [r2(q.p.x), r2(q.p.y), r2(q.p.z), r5(q.n.x), r5(q.n.y), r5(q.n.z)]),
    length: Math.round(total),
    liftLength: Math.round(liftLength),
  },
  chain: { pitch: 5.9, upper: r2(chain.upper), lower: r2(chain.lower), turns: r2(chain.turns), loop: r2(chain.loop) },
  steps: Object.keys(TITLES).map((n) => ({ n: Number(n), title: TITLES[n], parts: pieces.filter((p) => p.chapter === Number(n)).map(line) })),
  overview: pieces.filter((p) => p.chapter === 0).map(line),
};
fs.writeFileSync(path.join(here, 'lite.json'), `${JSON.stringify(scene)}\n`);

// Bilan : les pièces de chaque chapitre, telles que data/kits/lite.json doit les lister.
for (const step of scene.steps) {
  const bag = new Map();
  for (const p of step.parts) {
    if (!p.part) continue;
    const key = `${p.part}${p.label ? ` (${p.label})` : ''}`;
    bag.set(key, (bag.get(key) || 0) + (p.qty || 1));
  }
  console.log(`chapitre ${step.n} : ${[...bag].map(([k, n]) => `${n} ${k}`).join(', ')}`);
}
console.log(`écrit : data/scenes/lite.json, ${pieces.length} lignes, ${(fs.statSync(path.join(here, 'lite.json')).size / 1024).toFixed(0)} Ko`);
if (process.argv.includes('--debug')) fs.writeFileSync(process.argv[process.argv.indexOf('--debug') + 1], JSON.stringify({
  platforms: platforms.map((p) => ({ ring: posOf(p, 'ring').toArray(), disc: posOf(p, 'disc').toArray(), holes: holeIds(p).map((id) => posOf(p, id).toArray()) })),
  fundaments: fundaments.map((f) => posOf(f, 'top').toArray()),
  stations: stations.map((s) => ({ name: s.name, p: s.p.toArray() })),
  path: path3.map((q) => q.p.toArray()),
  lift: liftPath.map((q) => q.p.toArray()),
}));
