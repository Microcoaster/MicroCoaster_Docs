/* Construit data/scenes/starter.json : le montage du Starter Kit, pièce par pièce.
   À relancer après toute modification :  node data/scenes/build-starter.mjs

   Le circuit est reconstitué sur les planches du manuel (pages 10 à 33) : ce sont des vues sans perspective, une caméra
   a été calée sur chacune, puis chaque pièce a été posée jusqu'à ce que sa projection recouvre la pièce de la planche.
   Les pièces viennent de assets/models/legacy-kit.glb et s'assemblent par leurs points d'accroche (nœuds `snap_*`).

   Repère : millimètres, +Y vers le haut, +X dans le sens de marche sur le lift. L'origine est celle du bloc du lift,
   au niveau de la table : son œil avant est en x = 82,6, son disque arrière en x = -85,4, son bouton du côté -Z.
   La première boucle de plateformes (sous le lift) est du côté -Z, la seconde du côté +Z. Les caps se comptent de +X
   vers -Z (sens inverse des aiguilles, vu de dessus). */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as T from '../../assets/vendor/three/three.module.min.js';
import { TRAIN_WHITE, ISO, FACE, OTHER, WIDE, pos, dirY, clipOff, number, compose, marks, plates } from './views.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..', '..');
const V = (x, y, z) => new T.Vector3(x, y, z);
const Y = V(0, 1, 0);
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const dir = (h) => V(Math.cos(rad(h)), 0, -Math.sin(rad(h))); // cap h, à plat
const M4 = () => new T.Matrix4();
const MAIN = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
const say = (...a) => { if (MAIN) console.log(...a); };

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

/* ---------- Les cotes relevées sur les planches ----------
   Tout ce qui a été mesuré est ici ; `assemble` monte le circuit à partir de ces valeurs. Les scripts de calage
   (hors dépôt) rappellent `assemble` avec d'autres valeurs pour comparer la silhouette des pièces à celle des planches. */

/* Les mesures relevées sur les planches du manuel : caps des plateformes, pieds, supports, Fundament et tubes plantés. */
const MESURES = JSON.parse(fs.readFileSync(path.join(here, 'starter', 'mesures.json'), 'utf8'));
export const DEFAULTS = {
  /* Les caps des plateformes, en degrés, relevés sur les planches 14, 17, 20 et 23. `m` : la ligne sous le lift, depuis
     l'œil avant du bloc. `r` : la courbe de sept Platform-A (planche 14). `k` : le retour vers le bloc (planche 17),
     accroché par la Platform-D à la fente de M1. `l` : la branche de la Platform-E (planche 20). `s` : les huit
     Platform-A de la planche 23, qui reviennent au disque arrière du bloc. */
  caps: MESURES.caps,
  /* Les pieds : type, plateforme, trou (0 : le premier depuis le disque), côté (+1 : à gauche du sens disque → œil),
     pivotement dans la fente, en degrés. */
  feet: MESURES.feet,
  /* Les supports : voir `support` plus bas. */
  supports: MESURES.supports,
  funds: MESURES.funds,
  posts: MESURES.posts,
  lift: [['lift-low', { bend: 56 }], ['lift-straight', { length: 165.4 }], ['lift-top', { bend: -42.5 }], ['lift-top', { bend: -42.5 }], ['lift-end', { length: 16.2 }]],
  t1: { u: 145 },
  /* La voie : les points de contrôle de son axe (degré 5) et de sa normale (degré 3). */
  voie: MESURES.voie,
  ties: 168, // les traverses du sachet
  bridge: 36, // le Track-Bridge commence à cette distance, en millimètres, avant le clip du dernier support
  sprocketX: 41.6, // l'axe du pignon du bloc
  chainEnd: 22, // la chaîne fait demi-tour à cette distance du bout du lift
};
const setPath = (o, key, value) => { const k = key.split('.'); let t = o; for (const part of k.slice(0, -1)) t = t[part]; t[k[k.length - 1]] = value; };

const PART = {
  'platform-a': 'legacy-platform-a', 'platform-b': 'legacy-platform-b', 'platform-c': 'legacy-platform-c',
  'platform-d': 'legacy-platform-d', 'platform-e': 'legacy-platform-e',
  'foot-a': 'legacy-feet-a', 'foot-b': 'legacy-feet-b', 'foot-c': 'legacy-feet-c', 'base-hex': 'legacy-fundament',
  'joint-a': 'legacy-joint-a', 'joint-b': 'legacy-joint-b', 'joint-c': 'legacy-joint-c', 'joint-d': 'legacy-joint-d',
  'hub-b': 'legacy-track-b', 'hub-c': 'legacy-track-c', 'tie-mount': 'legacy-spine-clip', tie: 'legacy-track-a',
  'bridge-straight': 'legacy-track-bridge', 'lift-end': 'legacy-lift-top',
};
const LABELLED = { 'lift-low': ['legacy-lift-segment-a', 'Lift-Segment-A'], 'lift-straight': ['legacy-lift-segment-b', 'Lift-Segment-B'], 'lift-top': ['legacy-lift-segment-c', 'Lift-Segment-C'] };
const LETTER = { a: 'A', b: 'B', c: 'C', d: 'D', e: 'E' };
const MODEL_LENGTH = { a: 22.6, b: 36.2, c: 58.1, d: 94.3, e: 152.8 }; // longueurs des tubes dans le modèle
const LENGTH = { a: 23, b: 37, c: 59, d: 96, e: 156 }; // longueurs réelles : les tubes sont étirés à ces cotes
const LEN = { a: 45.8, b: 75.2, c: 138.2 }; // d'une articulation à l'autre d'une plateforme
/* Cotes d'empilement, celles du modèle 3D (les mêmes que pour le Starter Kit Lite) : hauteur de l'assise d'un Fundament,
   hauteur du Fundament, du téton d'un Joint-A à son boulon, de l'embase d'une tête à sa face, de la face au milieu des
   rails (le clip), du collier d'un Joint-B à son boulon, épaisseur de la bague d'un Joint-C, et de combien le téton d'un
   Joint-A reste au-dessus d'un Fundament posé dans une plateforme. */
const SEAT = 5.6, FUND = 8.3, JA = 7.5, HUB = 9.4, CLIP = 15.2, JB = 14.7, JC = 1.6, SLEEVE = 4.7;
const HEAD_B = JA + HUB + CLIP, HEAD_C = HUB + CLIP;
const MODEL_BEND = { 'lift-low': [45, 69.3], 'lift-top': [-45, 89.2] }; // angle et rayon des segments cintrés du modèle

const FLIP = M4().makeRotationZ(Math.PI);
function basis(a, b) {
  const e1 = a.clone().normalize();
  let e2 = b.clone().addScaledVector(e1, -b.dot(e1));
  if (e2.lengthSq() < 1e-9) e2 = (Math.abs(e1.y) < 0.9 ? Y.clone() : V(1, 0, 0)).addScaledVector(e1, -(Math.abs(e1.y) < 0.9 ? e1.y : e1.x));
  e2.normalize();
  return M4().makeBasis(e1, e2, e1.clone().cross(e2));
}
/** Repère dont l'axe local `l1` suit `w1`, et l'axe local `l2` suit `w2` au mieux. */
function oriented(origin, l1, w1, l2, w2) {
  const r = basis(w1, w2).multiply(basis(l1, l2).transpose());
  return r.setPosition(origin);
}
/** Pièce de révolution (support, joint, embase) : son axe local +Y suit `axis`, depuis `origin`. */
const along = (origin, axis, ref = V(1, 0, 0)) => oriented(origin, Y, axis, V(1, 0, 0), ref);
/** Pièce de voie : +X dans le sens de marche, +Y selon la normale de la voie. */
const onTrack = (p, tangent, normal) => oriented(p, V(1, 0, 0), tangent, Y, normal);
/** Direction penchée de `tilt` degrés par rapport à la verticale, vers le cap `az`. */
const lean = (az, tilt) => Y.clone().multiplyScalar(Math.cos(rad(tilt))).addScaledVector(dir(az), Math.sin(rad(tilt)));

/**
 * Monte le circuit. `over` : valeurs qui remplacent celles de DEFAULTS, par chemin (« feet.T1a.4 »). `stage` : où
 * s'arrêter (« supports » : avant la voie). Rend les pièces posées, les emboîtements notés et les repères utiles.
 */
export function assemble(over = {}, stage = 'all') {
  const D = structuredClone(DEFAULTS);
  for (const [k, v] of Object.entries(over)) setPath(D, k, v);
  const pieces = [], JOINTS = [], out = { pieces, JOINTS, D };
  let tag = 'unit', page = 10;
  function add(model, m, extra = {}) {
    const piece = { model, m: m.clone(), tag, page, ...extra };
    if (PART[model]) piece.part = PART[model];
    if (LABELLED[model]) Object.assign(piece, { part: LABELLED[model][0], label: LABELLED[model][1] });
    const sup = model.match(/^support-([a-e])$/);
    if (sup) Object.assign(piece, { part: 'legacy-support-beams', label: `Support-${LETTER[sup[1]]}`, sy: LENGTH[sup[1]] / MODEL_LENGTH[sup[1]], length: LENGTH[sup[1]] });
    if (model === 'screw-m2x4') Object.assign(piece, { part: 'legacy-m2-screws', label: 'M2x4' });
    pieces.push(piece);
    return piece;
  }
  const at = (piece, id) => piece.m.clone().multiply(snapOf(piece.model, id));
  const posOf = (piece, id) => V().setFromMatrixPosition(at(piece, id));
  /** Accroche `a` de la pièce sur l'accroche `b` de la cible : les axes +Y se font face, les axes +Z coïncident. */
  const mate = (model, a, target, b, roll = 0) => at(target, b).multiply(FLIP).multiply(M4().makeRotationY(rad(roll))).multiply(snapOf(model, a).clone().invert());
  /** Note un emboîtement : l'accroche `a` de la pièce A est sur l'accroche `b` de la pièce B, à `depth` mm le long de l'axe de B. */
  const joint = (kind, A, a, B, b, depth = 0, hinge = false) => JOINTS.push({ kind, A, a, B, b, depth, hinge });

  /* ===================================================================================================================
     LE BLOC DU LIFT ET LES PLATEFORMES
     =================================================================================================================== */

  /* Le bloc motorisé est celui du modèle 3D, à l'origine. */
  const unit = add('lift-unit', M4(), { free: true });
  const UNIT = { ring: posOf(unit, 'ring'), disc: posOf(unit, 'disc'), in: posOf(unit, 'track_in'), out: posOf(unit, 'track_out'), spine: posOf(unit, 'spine') };
  out.UNIT = UNIT;

  const platforms = {};
  out.closing = []; // de combien les dernières plateformes de chaque boucle ont tourné pour la fermer, en degrés
  out.platforms = platforms;
  /** Une suite de plateformes, disque vers le départ : chaque entrée donne le nom, le type, le cap et l'étiquette de la pièce. Rend le bout de la suite. */
  function chain(start, list, { target, turned } = {}) {
    let p = start.clone();
    const caps = list.map(([, , h]) => h);
    if (target) { // les deux dernières plateformes ferment la boucle : leurs caps, relevés au degré près, sont ajustés pour arriver juste
      const n = list.length, at0 = list.slice(0, -2).reduce((q, [, type, h]) => q.addScaledVector(dir(h), LEN[type]), start.clone());
      const l1 = LEN[list[n - 2][1]], l2 = LEN[list[n - 1][1]], d = target.clone().sub(at0), far = Math.min(d.length(), l1 + l2);
      const h0 = deg(Math.atan2(-d.z, d.x)), a1 = deg(Math.acos((l1 * l1 + far * far - l2 * l2) / (2 * l1 * far)));
      const near = (h, ref) => h + 360 * Math.round((ref - h) / 360);
      const [h1] = [near(h0 + a1, caps[n - 2]), near(h0 - a1, caps[n - 2])].sort((x, y) => Math.abs(x - caps[n - 2]) - Math.abs(y - caps[n - 2]));
      const rest = target.clone().sub(at0.addScaledVector(dir(h1), l1));
      out.closing.push([h1 - caps[n - 2], near(deg(Math.atan2(-rest.z, rest.x)), caps[n - 1]) - caps[n - 1]]);
      caps[n - 2] = h1;
      caps[n - 1] = deg(Math.atan2(-rest.z, rest.x));
    }
    for (const [i, [name, type, , t]] of list.entries()) {
      const h = caps[i];
      tag = 'base'; page = t;
      const end = p.clone().addScaledVector(dir(h), LEN[type]);
      // `turned` : la suite est posée l'œil vers le départ, le disque vers le bout
      const piece = add(`platform-${type}`, M4().makeRotationY(rad(turned ? h : h + 180)).setPosition(turned ? p : end), { heading: turned ? h + 180 : h, name });
      piece.from = turned ? end.clone() : p.clone();
      piece.to = turned ? p.clone() : end.clone();
      platforms[name] = piece;
      p = end;
    }
    return p;
  }
  /** Les trous d'une plateforme, du disque vers l'œil. */
  const holesOf = (p) => Object.keys(MODELS[p.model].snaps).filter((id) => id.startsWith('hole_')).map((id) => ({ id, floor: id.replace('hole', 'floor'), p: posOf(p, id) })).sort((a, b) => a.p.distanceTo(p.from) - b.p.distanceTo(p.from));
  out.holesOf = holesOf;
  /** La fente d'une plateforme en face du trou `k`, à gauche (`side` +1) ou à droite (-1) du sens disque → œil. */
  function slotOf(platform, k, side) {
    const want = holesOf(platform)[k].p, left = dir(platform.heading + 90);
    let best = null;
    for (const id of Object.keys(MODELS[platform.model].snaps).filter((n) => n.startsWith('slot_'))) {
      const m = at(platform, id), p = V().setFromMatrixPosition(m), o = V(0, 1, 0).transformDirection(m);
      if (Math.sign(o.dot(left)) !== side) continue;
      const d = Math.hypot(p.x - want.x, p.z - want.z);
      if (!best || d < best.d) best = { d, id, m, p, o };
    }
    return best;
  }
  /** Une Platform-D ou E dans la fente d'une plateforme. */
  function branch(model, platform, k, side) {
    const slot = slotOf(platform, k, side), reach = -snapOf(model, 'tongue').elements[12];
    const piece = add(model, oriented(slot.p.clone().addScaledVector(slot.o, reach), V(-1, 0, 0), slot.o.clone().negate(), Y, Y));
    joint('languette dans la fente', piece, 'tongue', platform, slot.id);
    return piece;
  }
  const C = D.caps;
  const endM = chain(UNIT.ring, [['M1', 'b', 0, 10], ['M2', 'c', C.m2, 11], ['M3', 'b', C.m3, 13], ['M4', 'a', C.m4, 13]]);
  const endR = chain(endM, [1, 2, 3, 4, 5, 6, 7].map((i) => [`R${i}`, 'a', C[`r${i}`], 14]));
  tag = 'base'; page = 17;
  const platD = branch('platform-d', platforms.M1, 0, +1);
  const endK = chain(posOf(platD, 'disc'), [['K2', 'c', C.k2, 17], ['K1', 'b', C.k1, 17]], { target: endR, turned: true });
  tag = 'base'; page = 20;
  const platE = branch('platform-e', platforms.M1, 0, -1);
  const endL = chain(posOf(platE, 'ring'), [['L1', 'c', C.l1, 20], ['L2', 'b', C.l2, 20], ['L3', 'a', C.l3, 20]]);
  const endS = chain(endL, [1, 2, 3, 4, 5, 6, 7, 8].map((i) => [`S${i}`, 'a', C[`s${i}`], 23]), { target: UNIT.disc });
  /* Chaque disque dans son œil : ceux des plateformes, du bloc, et des Platform-D et E. */
  const discs = [], eyes = [];
  for (const piece of pieces) for (const [id, list] of [['disc', discs], ['ring', eyes]]) if (MODELS[piece.model].snaps[id]) list.push({ piece, id });
  for (const eye of eyes) {
    const [disc] = discs.filter((d) => d.piece !== eye.piece).sort((a, b) => posOf(a.piece, a.id).distanceTo(posOf(eye.piece, eye.id)) - posOf(b.piece, b.id).distanceTo(posOf(eye.piece, eye.id)));
    joint('disque dans l’œil', disc.piece, disc.id, eye.piece, eye.id, 0, 'swivel');
  }
  out.closure = { K: endK.distanceTo(endR), S: endS.distanceTo(UNIT.disc) };

  /* ===================================================================================================================
     LES PIEDS ET LES FUNDAMENT
     Un pied s'accroche par sa languette dans la fente d'une plateforme ; la languette est arrondie et la fente évasée :
     le pied y pivote de quelques degrés, comme sur les planches. Un Fundament se pose sur l'œil d'un pied, ou dans le
     trou d'une plateforme.
     =================================================================================================================== */

  const feet = {};
  out.feet = feet;
  function foot(name, swivel = D.feet[name][4]) {
    const [type, platform, k, side] = D.feet[name];
    tag = 'feet'; page = D.feet[name][5];
    const slot = slotOf(platforms[platform], k, side), o = slot.o.clone().applyAxisAngle(Y, rad(swivel));
    const reach = -snapOf(`foot-${type}`, 'tongue').elements[12];
    const piece = add(`foot-${type}`, oriented(slot.p.clone().addScaledVector(o, reach), V(-1, 0, 0), o.clone().negate(), Y, Y), { name });
    joint('pied dans la fente', piece, 'tongue', platforms[platform], slot.id, 0, 'swivel');
    feet[name] = piece;
    return piece;
  }
  /** Un Fundament sur l'œil d'un pied (`on` : son nom) ou dans le trou d'une plateforme (`on` : « M2:1 »). */
  const funds = {};
  function fundament(on, t) {
    tag = 'fund'; page = t;
    const isFoot = !on.includes(':');
    const target = isFoot ? feet[on] : platforms[on.split(':')[0]];
    const id = isFoot ? 'seat' : holesOf(target)[Number(on.split(':')[1])].id;
    const base = posOf(target, id);
    const piece = add('base-hex', M4().makeRotationY(isFoot ? Math.atan2(-target.m.elements[2], target.m.elements[0]) : rad(target.heading)).setPosition(base));
    joint(isFoot ? 'Fundament sur pied' : 'Fundament sur plateforme', piece, 'bottom', target, id);
    return (funds[on] = { piece, isFoot, socket: base.clone().add(V(0, SEAT, 0)), top: base.clone().add(V(0, FUND, 0)) });
  }

  /* ===================================================================================================================
     LES SUPPORTS
     Cotes d'empilement du modèle : un tube planté dans un Fundament descend jusqu'à son assise ; sur un pied, le téton
     d'un Joint-A descend lui aussi jusqu'à l'assise ; dans une plateforme, il reste SLEEVE au-dessus du Fundament. Deux
     Joint-A boulonnés font une articulation ; un Joint-C relie deux tubes bout à bout ; une tête Track-B se plante sur
     un Joint-A, une tête Track-C dans un tube ; un Joint-B se serre sur un tube et reçoit une jambe de force.
     =================================================================================================================== */

  /** Un tube de lettre donnée, de `origin` le long de `axis`. Rend son autre bout. */
  function tube(letter, origin, axis, drawn = LENGTH[letter]) {
    const piece = add(`support-${letter}`, along(origin, axis), drawn === LENGTH[letter] ? {} : { drawn });
    if (piece.drawn) Object.assign(piece, { sy: drawn / MODEL_LENGTH[letter], length: Math.round(drawn * 10) / 10 });
    const end = origin.clone().addScaledVector(axis, drawn);
    end.piece = piece;
    return end;
  }
  const hingeOf = (a, b) => { const h = a.clone().cross(b); return h.lengthSq() < 1e-6 ? V(1, 0, 0) : h.normalize(); };
  /** Articulation de deux Joint-A autour du boulon `Q` : l'un arrive le long de `inAxis`, l'autre repart le long de `outAxis`. */
  function elbow(Q, inAxis, outAxis, h = hingeOf(inAxis, outAxis)) {
    const lower = add('joint-a', along(Q.clone().addScaledVector(inAxis, -JA), inAxis, h));
    const upper = add('joint-a', along(Q.clone().addScaledVector(outAxis, JA), outAxis.clone().negate(), h.clone().negate()));
    joint('articulation', upper, 'pivot', lower, 'pivot', 0, true);
    return { lower, upper };
  }
  /** Plusieurs tubes bout à bout, reliés par des Joint-C, de `start` le long de `axis`. Rend les tubes et le bout. */
  function run(letters, start, axis, drawn) {
    const tubes = [];
    let p = start.clone();
    [...letters].forEach((letter, i) => {
      if (i) {
        const ring = add('joint-c', along(p.clone().addScaledVector(axis, JC / 2), axis));
        joint('Joint-C sur tube', ring, 'plug_a', tubes[i - 1], 'end_b');
        p = p.clone().addScaledVector(axis, JC);
        const end = tube(letter, p, axis);
        joint('tube sur Joint-C', end.piece, 'end_a', ring, 'plug_b');
        tubes.push(end.piece);
        p = end;
      } else {
        const end = tube(letter, p, axis, drawn);
        tubes.push(end.piece);
        p = end;
      }
    });
    return { tubes, end: p, length: [...letters].reduce((n, l) => n + LENGTH[l], 0) + JC * (letters.length - 1) };
  }
  /** Un Support-A debout au fond du trou d'une plateforme (« R4:0 »). Quand un Fundament est posé dans ce trou, le
      tube le traverse et le tient en place : c'est ce que montrent les planches 18 et 19. */
  const posts = {};
  out.posts = posts;
  function post(name) {
    const [on, letter, t] = D.posts[name];
    tag = 'post'; page = t;
    const pl = platforms[on.split(':')[0]], h = holesOf(pl)[Number(on.split(':')[1])];
    const top = tube(letter, posOf(pl, h.floor), Y);
    joint('tube dans le trou', top.piece, 'end_a', pl, h.floor);
    posts[name] = { top, piece: top.piece, on, pl };
  }
  /**
   * Le pied d'une jambe : rend le boulon de son articulation basse, et de quoi noter l'emboîtement du Joint-A du bas.
   * `on` : « foot:T2a » (le Fundament d'un pied), « fund:K2:1 » (un Fundament dans un trou) ou « post:P4 » (le haut d'un tube debout).
   */
  function footing(spec) {
    const [kind, ...rest] = spec.on.split(':');
    if (kind === 'post') { const p = posts[rest[0]]; return { Q: p.top.clone().add(V(0, JA, 0)), under: p.piece, underId: 'end_b', depth: 0 }; }
    const f = funds[rest.join(':')];
    if (!f) throw new Error(`pas de Fundament « ${rest.join(':')} »`);
    const top = f.isFoot ? f.socket.clone() : f.top.clone().add(V(0, SLEEVE, 0));
    return { Q: top.clone().add(V(0, JA, 0)), under: f.piece, underId: 'top', depth: f.isFoot ? 0 : FUND - SEAT + SLEEVE };
  }
  const HEADS = {}; // les têtes des supports : où elles portent la voie
  out.HEADS = HEADS;
  const BRACE = {};
  out.BRACE = BRACE;
  /**
   * Un support. `main` : la jambe qui porte la tête ({ on, post?, tubes, az, tilt }) ; `head` : « b » (Track-B sur une
   * articulation : son axe suit la voie) ou « c » (Track-C plantée dans le tube) ; `brace` : la jambe de
   * force ({ on, post?, tubes }), boulonnée sur un Joint-B serré sur la jambe principale.
   */
  function support(name) {
    const S = D.supports[name];
    const base = footing(S.main);
    tag = `sup:${name}`; page = S.page;
    const aim = D.aims && D.aims[name];
    const a = S.head === 'c' && aim ? aim.a.clone() : aim ? aim.leg.clone() : lean(S.main.az, S.main.tilt);
    const e = elbow(base.Q, Y, a);
    joint(base.under.model === 'base-hex' ? 'Joint-A sur Fundament' : 'Joint-A sur tube', e.lower, 'plug', base.under, base.underId, base.depth);
    const leg = run(S.main.tubes, base.Q.clone().addScaledVector(a, JA), a);
    joint('Joint-A sur tube', e.upper, 'plug', leg.tubes[0], 'end_a');
    const info = { name, Q: base.Q.clone(), a, leg, end: leg.end.clone() };
    if (S.head === 'c') {
      tag = `head:${name}`; page = S.headPage;
      const head = add('hub-c', along(leg.end, a, aim ? aim.t : undefined));
      joint('tête Track-C sur tube', head, 'plug', leg.tubes[leg.tubes.length - 1], 'end_b');
      HEADS[name] = { kind: 'c', P: leg.end.clone().addScaledVector(a, HEAD_C), n: a.clone(), pivot: base.Q.clone(), R: JA + leg.length + HEAD_C, head };
    } else {
      const top = leg.end.clone().addScaledVector(a, JA);
      const n = aim ? aim.a.clone() : a.clone();
      const e2 = elbow(top, a, n);
      joint('Joint-A sur tube', e2.lower, 'plug', leg.tubes[leg.tubes.length - 1], 'end_b');
      tag = `head:${name}`; page = S.headPage;
      const head = add('hub-b', along(top.clone().addScaledVector(n, JA), n, aim ? aim.t : undefined));
      joint('tête Track-B sur Joint-A', head, 'socket', e2.upper, 'plug');
      HEADS[name] = { kind: 'b', P: top.clone().addScaledVector(n, HEAD_B), n: n.clone(), pivot: top.clone(), R: HEAD_B, head, foot: base.Q.clone(), leg: top.distanceTo(base.Q), legAxis: a.clone() };
      info.top = top;
    }
    if (S.brace) {
      tag = `sup:${name}`; page = S.page;
      const b0 = footing(S.brace);
      /* Le collier glisse le long de la jambe principale (`k`, sa distance au boulon du bas) et tourne autour d'elle : il
         se place là où la jambe de force, de longueur fixe, arrive juste. */
      const span = JA + run.lengthOf(S.brace.tubes) + JA;
      const reach = (k) => {
        const K = base.Q.clone().addScaledVector(a, k);
        const e2 = b0.Q.clone().sub(K); e2.addScaledVector(a, -e2.dot(a)).normalize();
        const pivot = K.clone().addScaledVector(e2, JB);
        return { K, e: e2, pivot, k, miss: pivot.distanceTo(b0.Q) - span };
      };
      const lo = JA + 6, hi = JA + leg.length - 6;
      let best = null;
      const want = S.brace.k; // où la planche montre le collier, s'il y a deux solutions
      for (let k = lo; k < hi; k += 0.25) {
        const r0 = reach(k), r1 = reach(k + 0.25);
        if (r0.miss * r1.miss > 0) continue;
        const r = reach(k + 0.25 * r0.miss / (r0.miss - r1.miss));
        if (!best || (want !== undefined && Math.abs(r.k - want) < Math.abs(best.k - want)) || (want === undefined && r.k > best.k)) best = r;
      }
      if (!best) { // la jambe n'arrive pas : le collier au plus près, l'écart est rendu pour le calage
        for (let k = lo; k <= hi; k += 0.25) { const r = reach(k); if (!best || Math.abs(r.miss) < Math.abs(best.miss)) best = r; }
      }
      /* `fit` : la jambe est dessinée à la longueur que montre la planche, le collier en haut de la jambe principale. */
      let drawn;
      if (S.brace.fit) { best = reach(hi); drawn = span + best.miss - 2 * JA; best.miss = 0; }
      info.miss = best.miss;
      const b = best.pivot.clone().sub(b0.Q).normalize();
      const eb = elbow(b0.Q, Y, b);
      joint(b0.under.model === 'base-hex' ? 'Joint-A sur Fundament' : 'Joint-A sur tube', eb.lower, 'plug', b0.under, b0.underId, b0.depth);
      const br = run(S.brace.tubes, b0.Q.clone().addScaledVector(b, JA), b, drawn);
      joint('Joint-A sur tube', eb.upper, 'plug', br.tubes[0], 'end_a');
      // Le collier est serré sur l'un des tubes de la jambe : celui qu'il entoure.
      let host = leg.tubes[0], acc = JA;
      for (const tb of leg.tubes) { const l = LENGTH[tb.model.slice(-1)]; if (best.k >= acc - 1e-6 && best.k <= acc + l + 1e-6) host = tb; acc += l + JC; }
      const hb = best.e.clone().cross(a).normalize();
      const collar = add('joint-b', oriented(best.K, Y, a, V(1, 0, 0), best.e));
      joint('Joint-B sur tube', collar, 'clamp', host, 'axis');
      const last = add('joint-a', along(best.pivot.clone().addScaledVector(b, -JA), b, hb));
      joint('Joint-A sur tube', last, 'plug', br.tubes[br.tubes.length - 1], 'end_b');
      joint('jambe de force sur Joint-B', last, 'pivot', collar, 'pivot', 0, true);
      BRACE[name] = { k: best.k, miss: best.miss, drawn, along: best.k - JA, of: leg.length };
      info.collar = best;
    }
    out.info[name] = info;
  }
  run.lengthOf = (letters) => [...letters].reduce((n, l) => n + LENGTH[l], 0) + JC * (letters.length - 1);
  out.info = {};

  /* ===================================================================================================================
     LE LIFT
     Les segments sont ceux du modèle 3D, vissés bout à bout à la sortie du bloc : A, B, deux C, puis le bout du lift.
     =================================================================================================================== */

  const sweepOut = (sw) => {
    if (!sw.bend) return M4().makeTranslation(sw.length, 0, 0);
    const a = rad(Math.abs(sw.bend)), sg = Math.sign(sw.bend);
    return M4().makeTranslation(sw.radius * Math.sin(a), sg * sw.radius * (1 - Math.cos(a)), 0).multiply(M4().makeRotationZ(rad(sw.bend)));
  };
  const LIFT = [];
  out.LIFT = LIFT;
  tag = 'lift'; page = 12;
  {
    let m = M4().makeTranslation(UNIT.out.x, UNIT.out.y, 0);
    for (const [model, given] of D.lift) {
      const from = MODEL_BEND[model];
      // Un segment cintré sans rayon garde la longueur d'arc du modèle : le maillage est enroulé sans être comprimé.
      const sweep = given.bend && !given.radius ? { ...given, radius: rad(Math.abs(from[0])) * from[1] / rad(Math.abs(given.bend)) } : given;
      const rebent = sweep.bend && (Math.abs(sweep.bend - from[0]) > 1e-6 || Math.abs(sweep.radius - from[1]) > 1e-6);
      const piece = add(model, m, { sweep, ...(rebent ? { bend: { from, to: [sweep.bend, sweep.radius], ends: 6 } } : {}) });
      piece.out = m.clone().multiply(sweepOut(sweep));
      LIFT.push(piece);
      m = piece.out;
    }
  }
  const liftOut = LIFT[LIFT.length - 1].out;
  out.liftEnd = { P: V().setFromMatrixPosition(liftOut), t: V(1, 0, 0).transformDirection(liftOut), n: V(0, 1, 0).transformDirection(liftOut) };

  /* ===================================================================================================================
     LES PIEDS, LES FUNDAMENT, LES TUBES DEBOUT
     =================================================================================================================== */

  /* Le premier chevalet porte le lift : sa barre (un Support-A, un Joint-A à chaque bout, le Joint-D au milieu) passe
     sous le ventre du premier Lift-Segment-C. Ses deux jambes ont une longueur fixe : chaque Feet-B pivote dans sa fente
     jusqu'à ce que sa jambe arrive juste au bout de la barre. */
  const T1 = {};
  out.T1 = T1;
  {
    const seg = LIFT[1], belly = snapOf('lift-straight', 'belly').elements[13];
    T1.B = V(D.t1.u, belly, 0).applyMatrix4(seg.m);
    T1.n = V(0, 1, 0).transformDirection(seg.m);
    T1.C = T1.B.clone().addScaledVector(T1.n, -snapOf('joint-d', 'cradle').elements[13]);
    T1.L = JA + run.lengthOf('dc') + JA;
    T1.half = LENGTH.a / 2 + JA;
    for (const [name, sz] of [['T1a', -1], ['T1b', 1]]) {
      const P = T1.C.clone().add(V(0, 0, sz * T1.half));
      const [type, platform, k, side, guess] = D.feet[name];
      const slot = slotOf(platforms[platform], k, side), reach = -snapOf(`foot-${type}`, 'tongue').elements[12];
      const miss = (sw) => slot.p.clone().addScaledVector(slot.o.clone().applyAxisAngle(Y, rad(sw)), reach).add(V(0, snapOf(`foot-${type}`, 'seat').elements[13] + SEAT + JA, 0)).distanceTo(P) - T1.L;
      let best = null;
      for (let sw = -45; sw < 45; sw += 0.5) {
        const a = miss(sw), b = miss(sw + 0.5);
        if (a * b > 0) continue;
        let lo = sw, hi = sw + 0.5;
        for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (miss(lo) * miss(mid) <= 0) hi = mid; else lo = mid; }
        if (!best || Math.abs(lo - guess) < Math.abs(best - guess)) best = lo;
      }
      if (best === null) { best = guess; T1.miss = Math.max(T1.miss || 0, Math.abs(miss(guess))); }
      T1[name] = { P, swivel: best };
    }
  }
  for (const name of Object.keys(D.feet)) foot(name, T1[name] ? T1[name].swivel : undefined);
  for (const [on, t] of D.funds) fundament(on, t);
  for (const name of Object.keys(D.posts)) post(name);

  /* ===================================================================================================================
     LES DEUX CHEVALETS DU LIFT ET LES SUPPORTS DE LA VOIE
     =================================================================================================================== */

  {
    tag = 'sup:T1'; page = 11;
    const Z = V(0, 0, 1);
    const bar = tube('a', T1.C.clone().add(V(0, 0, -LENGTH.a / 2)), Z);
    const saddle = add('joint-d', oriented(T1.C, Z, Z, Y, T1.n));
    joint('Joint-D sur tube', saddle, 'clamp', bar.piece, 'axis');
    joint('Joint-D sous le lift', saddle, 'cradle', LIFT[1], 'belly', 0, 'slide');
    for (const [name, sz] of [['T1a', -1], ['T1b', 1]]) {
      const base = footing({ on: `foot:${name}` }), P = T1[name].P, a = P.clone().sub(base.Q).normalize(), inward = V(0, 0, -sz);
      const e = elbow(base.Q, Y, a);
      joint('Joint-A sur Fundament', e.lower, 'plug', base.under, base.underId, base.depth);
      const leg = run('dc', base.Q.clone().addScaledVector(a, JA), a);
      joint('Joint-A sur tube', e.upper, 'plug', leg.tubes[0], 'end_a');
      const e2 = elbow(P, a, inward);
      joint('Joint-A sur tube', e2.lower, 'plug', leg.tubes[1], 'end_b');
      joint('Joint-A sur tube', e2.upper, 'plug', bar.piece, sz < 0 ? 'end_a' : 'end_b');
      T1[name].a = a;
    }
  }
  for (const name of Object.keys(D.supports)) support(name);

  Object.assign(out, { add, at, posOf, mate, joint, along, onTrack, snapOf, setTag: (t, pg) => { tag = t; page = pg; } });
  return out;
}

/* =====================================================================================================================
   LA VOIE
   L'axe de la voie (à mi-distance des deux rails) et sa normale (le dévers) sont deux courbes B-splines, calées sur le
   tracé de la spine : lisses d'un bout à l'autre, du bout du lift à l'entrée du bloc. La voie commande : chaque support
   règle ses articulations pour l'atteindre, elle n'est jamais déformée pour passer sur une tête.
   ===================================================================================================================== */

const STEP = 2; // pas des tracés, en millimètres
const ORDER = ['T2', 'S3', 'S4', 'S6', 'S5', 'S7', 'S8', 'S9', 'S10', 'S11']; // les têtes, dans le sens de marche
function course(A) {
  const { UNIT, LIFT, liftEnd, HEADS, D } = A;
  /* Le tour complet des rails passe aussi sur le bloc et sur le lift. */
  const LIFTPATH = [];
  {
    const push = (P, n) => LIFTPATH.push({ P, n });
    for (let x = UNIT.in.x; x < UNIT.out.x - 0.01; x += STEP) push(V(x, UNIT.in.y, 0), Y.clone());
    for (const piece of LIFT) {
      const sw = piece.sweep, len = sw.bend ? rad(Math.abs(sw.bend)) * sw.radius : sw.length, n = Math.max(1, Math.round(len / STEP));
      for (let i = 0; i < n; i++) {
        const k = i / n, a = sw.bend ? rad(Math.abs(sw.bend * k)) : 0, sg = Math.sign(sw.bend || 1);
        const local = !i ? M4() : sw.bend ? M4().makeTranslation(sw.radius * Math.sin(a), sg * sw.radius * (1 - Math.cos(a)), 0).multiply(M4().makeRotationZ(rad(sw.bend * k))) : M4().makeTranslation(sw.length * k, 0, 0);
        const m = piece.m.clone().multiply(local);
        push(V().setFromMatrixPosition(m), V(0, 1, 0).transformDirection(m));
      }
    }
    push(liftEnd.P.clone(), liftEnd.n.clone());
  }
  const { axe, normale } = D.voie;
  /* Une B-spline uniforme de degré `d` sur les points `c`, en u de 0 à 1. */
  const spline = (c, d, u) => {
    const n = c.length - d, x = Math.min(u * n, n - 1e-9), i = Math.floor(x), f = x - i;
    let N = [1];
    for (let p = 1; p <= d; p++) {
      const next = new Array(p + 1).fill(0);
      for (let j = 0; j < p; j++) { const a = (f + p - 1 - j) / p; next[j] += N[j] * (1 - a); next[j + 1] += N[j] * a; }
      N = next;
    }
    const out = V();
    N.forEach((w, j) => out.addScaledVector(V(...c[i + j]), w));
    return out;
  };
  const E = 1 / 4000;
  const frame = (u) => {
    const v = Math.min(1 - E, Math.max(E, u)), t = spline(axe, 5, v + E).sub(spline(axe, 5, v - E)).normalize(), n = spline(normale, 3, u);
    return { P: spline(axe, 5, u), t, n: n.addScaledVector(t, -n.dot(t)).normalize() };
  };
  const PATH = [], U = [0], S = [0], FINE = 8000; // PATH : { P, t, n } tous les STEP mm
  for (let i = 1, last = spline(axe, 5, 0); i <= FINE; i++) { const P = spline(axe, 5, i / FINE); U.push(i / FINE); S.push(S[i - 1] + P.distanceTo(last)); last = P; }
  const count = Math.round(S[FINE] / STEP);
  for (let i = 0, k = 1; i <= count; i++) {
    const s = (S[FINE] * i) / count;
    while (k < FINE && S[k] < s) k++;
    PATH.push(frame(U[k - 1] + ((U[k] - U[k - 1]) * (s - S[k - 1])) / (S[k] - S[k - 1])));
  }
  /* Où la voie passe sur chaque tête. Une tête Track-B pivote au bout de sa jambe, elle-même articulée au pied : on
     cherche le point de la voie dont le boulon, à R sous elle, est exactement à la longueur de la jambe. Une tête
     Track-C est au bout d'une jambe droite : c'est le point de la voie dont la normale passe par le boulon du pied. */
  const AIMS = {};
  for (const name of ORDER) {
    const k = HEADS[name];
    let near = 0;
    PATH.forEach((q, i) => { if (q.P.distanceTo(k.P) < PATH[near].P.distanceTo(k.P)) near = i; });
    const bolt = (q) => q.P.clone().addScaledVector(q.n, -k.R);
    const between = (x) => { // la voie à la position x, en pas
      const i = Math.min(PATH.length - 2, Math.floor(x)), a = PATH[i], b = PATH[i + 1], f = x - i;
      const t = a.t.clone().lerp(b.t, f).normalize(), n = a.n.clone().lerp(b.n, f);
      return { P: a.P.clone().lerp(b.P, f), t, n: n.addScaledVector(t, -n.dot(t)).normalize() };
    };
    const gap = (x) => (k.kind === 'b' ? Math.abs(bolt(between(x)).distanceTo(k.foot) - k.leg) : bolt(between(x)).distanceTo(k.pivot));
    /* Le point le plus proche de la position relevée parmi ceux qui conviennent. */
    let best = null;
    for (let x = Math.max(0, near - 12); x <= Math.min(PATH.length - 1, near + 12); x += 0.05) { const g = gap(x), c = g + (k.kind === 'b' ? 0.002 * Math.abs(x - near) : 0); if (!best || c < best.c) best = { x, g, c }; }
    for (let h = 0.05; h > 1e-6; h /= 2) for (const x of [best.x - h, best.x + h]) if (gap(x) < best.g) best = { x, g: gap(x) };
    const q = between(best.x);
    AIMS[name] = { a: q.n.clone(), t: q.t.clone(), index: Math.round(best.x), miss: best.g };
    if (k.kind === 'b') AIMS[name].leg = bolt(q).sub(k.foot).normalize();
    say(`voie sur la tête ${name.padEnd(4)} à ${(best.x * STEP).toFixed(0)} mm du lift, manque ${best.g.toFixed(3)} mm${AIMS[name].leg ? `, jambe tournée de ${deg(AIMS[name].leg.angleTo(k.legAxis)).toFixed(2)}°` : ''}`);
  }
  return { PATH, LIFTPATH, AIMS };
}

/* =====================================================================================================================
   LE CIRCUIT ENTIER
   Première passe : les supports tels qu'ils sont relevés donnent les points de passage de la voie. Seconde passe : chaque
   tête est remontée en visant la voie. Puis les clips et la spine (chapitre 4), les traverses et le Track-Bridge
   (chapitre 5), les rails (chapitre 6), les vis du lift et la chaîne (chapitre 7).
   ===================================================================================================================== */

/* La patte de raccord au bout de chaque segment du modèle : elle dépasse sur le segment suivant, de chaque côté.
   x le long de la voie depuis le raccord, y sous l'axe des rails, z la face extérieure de la patte (`unitZ` : celle du
   bloc). Les deux vis d'un raccord sont l'une au-dessus de l'autre, au-delà du raccord : chacune prend la patte du
   segment d'avant et la paroi du suivant. */
const LAP = { x: 2.4, y: -11.2, z: 6, unitZ: 6.1, screws: [-1.92, 1.92] };
const CHAIN = { pitch: 5.9, up: -3.4, down: -13.9 };
/* Le Track-Bridge est droit et rigide : la spine et les rails passent droits sur toute sa longueur. De part et d'autre, ils
   prennent la courbe la plus souple qui rejoint la voie d'origine, sans bouger au clip `hold` : celle dont la courbure
   varie le moins (moindres carrés sur la différence troisième). Sans cela, les extrémités du pont sortent des rails. */
function straighten(PATH, from, to, hold, reach = 50) {
  const old = PATH.map((q) => q.P.toArray()), a = from - Math.ceil(1 / STEP), b = to + Math.ceil(1 / STEP);
  const first = a - Math.round(reach / STEP), last = Math.min(PATH.length - 5, hold + Math.round(reach / STEP));
  // Les inconnues : chaque point libre, puis les deux bouts de la droite du pont.
  const free = [], at = new Map();
  for (let i = first; i <= last; i++) if ((i < a || i > b) && Math.abs(i - hold) > 1) { at.set(i, [[free.length, 1]]); free.push(i); }
  const m = free.length + 2;
  for (let i = a; i <= b; i++) { const f = (i - a) / (b - a); at.set(i, [[m - 2, 1 - f], [m - 1, f]]); }
  const rows = [];
  for (let i = first - 3; i <= last; i++) {
    const row = new Array(m).fill(0), rest = [0, 0, 0];
    [-1, 3, -3, 1].forEach((c, k) => { if (at.has(i + k)) for (const [u, w] of at.get(i + k)) row[u] += c * w; else old[i + k].forEach((v, d) => { rest[d] -= c * v; }); });
    rows.push([row, rest]);
  }
  const N = Array.from({ length: m }, (_, r) => [...Array.from({ length: m }, (_, c) => rows.reduce((x, [row]) => x + row[r] * row[c], 0)), ...[0, 1, 2].map((d) => rows.reduce((x, [row, rest]) => x + row[r] * rest[d], 0))]);
  for (let c = 0; c < m; c++) { // Gauss-Jordan
    let pivot = c;
    for (let r = c + 1; r < m; r++) if (Math.abs(N[r][c]) > Math.abs(N[pivot][c])) pivot = r;
    [N[c], N[pivot]] = [N[pivot], N[c]];
    for (let r = 0; r < m; r++) if (r !== c) { const k = N[r][c] / N[c][c]; if (k) for (let x = c; x < m + 3; x++) N[r][x] -= k * N[c][x]; }
  }
  const found = (u) => [0, 1, 2].map((d) => N[u][m + d] / N[u][u]);
  let moved = 0;
  for (const [i, terms] of at) {
    PATH[i].P.set(0, 0, 0);
    for (const [u, w] of terms) PATH[i].P.addScaledVector(V(...found(u)), w);
    moved = Math.max(moved, PATH[i].P.distanceTo(V(...old[i])));
  }
  const flat = PATH[Math.round((a + b) / 2)].n.clone();
  for (let i = first; i <= last; i++) {
    const q = PATH[i], x = Math.min(1, Math.max(0, (a - i) / (a - first), (i - b) / (hold - b)));
    q.t = PATH[i + 1].P.clone().sub(PATH[i - 1].P).normalize();
    q.n.lerp(flat, 1 - x * x * (3 - 2 * x)); // et le même dévers sur toute la longueur du pont
    q.n.addScaledVector(q.t, -q.n.dot(q.t)).normalize();
  }
  say(`Track-Bridge : voie droite sur le pont, déplacée de ${moved.toFixed(2)} mm au plus autour`);
}
export function build(over = {}) {
  const first = assemble(over, 'supports');
  const { PATH, LIFTPATH, AIMS } = course(first);
  const A = assemble({ ...over, aims: AIMS }, 'supports');
  const { add, joint, mate, along, onTrack, HEADS, LIFT, UNIT, D, pieces, JOINTS } = A;
  const TRACK_LENGTH = (PATH.length - 1) * STEP;
  const bridgeIndex = AIMS.S11.index - Math.round(D.bridge / STEP), bridgeLength = 19.8;
  straighten(PATH, bridgeIndex, bridgeIndex + Math.round(bridgeLength / STEP), AIMS.S11.index);

  A.setTag('mounts', 28);
  const mountAt = new Set();
  for (const name of Object.keys(AIMS)) {
    const k = HEADS[name];
    A.setTag('mounts', ORDER.indexOf(name) < 5 ? 28 : 29);
    k.clip = add('tie-mount', mate('tie-mount', 'foot', k.head, 'face'));
    joint('clip sur tête', k.clip, 'foot', k.head, 'face');
    joint('spine dans le clip', k.clip, 'spine', null, 'spine');
    mountAt.add(AIMS[name].index);
  }
  A.setTag('spine', 28);
  add('spine', M4(), { part: 'legacy-rails-spine', label: 'Spine' });

  /* Les traverses, à pas régulier, sauf à la place des clips et du Track-Bridge. Le pas est celui qui pose le nombre de
     traverses du sachet. */
  const split = AIMS.S5.index + Math.round((AIMS.S7.index - AIMS.S5.index) / 2); // les planches 30 et 31 se partagent la voie
  const lay = (pitch) => {
    const out = [];
    for (let s = pitch / 2; s < TRACK_LENGTH; s += pitch) {
      const i = Math.round(s / STEP);
      if ([...mountAt].some((j) => Math.abs(j - i) * STEP < pitch * 0.55)) continue; // la place d'un clip
      if (s > TRACK_LENGTH - 6.5) continue; // la spine entre dans la douille du bloc
      if (i * STEP > bridgeIndex * STEP - pitch * 0.45 && i * STEP < bridgeIndex * STEP + bridgeLength + pitch * 0.45) continue; // la place du Track-Bridge
      out.push(Math.min(PATH.length - 1, i));
    }
    return out;
  };
  /* Le pas le plus proche du pas nominal qui pose exactement le nombre de traverses du sachet. */
  const nominal = TRACK_LENGTH / (D.ties + mountAt.size + 2);
  let TIE_PITCH = nominal, ties = lay(nominal);
  for (let k = 1; k < 4000 && ties.length !== D.ties; k++) {
    TIE_PITCH = nominal * (1 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.0001);
    ties = lay(TIE_PITCH);
  }
  const tiesA = ties.filter((i) => i < split).map((i) => onTrack(PATH[i].P, PATH[i].t, PATH[i].n));
  const tiesB = ties.filter((i) => i >= split).map((i) => onTrack(PATH[i].P, PATH[i].t, PATH[i].n));
  A.setTag('ties', 30);
  add('tie', M4(), { instances: tiesA, qty: tiesA.length });
  A.setTag('ties', 31);
  add('tie', M4(), { instances: tiesB, qty: tiesB.length });
  {
    const q = PATH[bridgeIndex];
    A.bridge = add('bridge-straight', onTrack(q.P, q.t, q.n));
  }
  A.setTag('rails', 32);
  add('rail', M4(), { part: 'legacy-rails-spine', label: 'Rail', qty: 2 });

  /* Les vis du lift : deux de chaque côté à chaque raccord, du bloc jusqu'au bout. */
  A.setTag('screws', 12);
  {
    const screws = [];
    const seams = [LIFT[0].m, ...LIFT.slice(0, -1).map((piece) => piece.out)];
    seams.forEach((m, i) => { for (const side of [-1, 1]) for (const dy of LAP.screws) {
      screws.push(along(V(LAP.x, LAP.y + dy, side * (i ? LAP.z : LAP.unitZ)).applyMatrix4(m), V(0, 0, side).transformDirection(m)));
    } });
    A.screws = screws;
    add('screw-m2x4', M4(), { instances: screws, qty: screws.length });
  }

  /* La chaîne. Le brin du haut court dans le canal du lift, à 3,4 mm sous l'axe des rails, du pignon du bloc jusqu'au
     dernier Lift-Segment-C ; elle y fait demi-tour et revient par le dessous, à 13,9 mm. Un maillon à crochet, puis
     quatre plats, au pas de 5,9 mm. La liste du kit (data/sets/chain.json) donne le nombre de maillons du sachet. */
  A.setTag('chain', 34);
  const chain = { ...CHAIN };
  {
    const run = LIFTPATH.filter((q) => q.P.x >= D.sprocketX - 1e-6 || q.P.y > UNIT.in.y + 1).map((q) => ({ P: q.P, n: q.n })).slice(0, -Math.round(D.chainEnd / STEP));
    run.forEach((q, i) => {
      const a = run[Math.max(0, i - 1)].P, b = run[Math.min(run.length - 1, i + 1)].P;
      q.t = b.clone().sub(a).normalize();
      q.s = i ? run[i - 1].s + q.P.distanceTo(run[i - 1].P) : 0;
    });
    const length = run[run.length - 1].s, radius = (chain.up - chain.down) / 2, turn = Math.PI * radius, mid = (chain.up + chain.down) / 2;
    chain.loop = 2 * length + 2 * turn;
    const where = (d) => {
      let k = run.findIndex((q) => q.s >= d);
      if (k <= 0) k = 1;
      const a = run[k - 1], b = run[k], u = (d - a.s) / (b.s - a.s || 1);
      return { P: a.P.clone().lerp(b.P, u), t: a.t.clone().lerp(b.t, u).normalize(), n: a.n.clone().lerp(b.n, u).normalize() };
    };
    const place = (d) => { // d : distance le long de la boucle, depuis le pignon, par le brin du haut
      if (d < length) { const q = where(d); return onTrack(q.P.clone().addScaledVector(q.n, chain.up), q.t, q.n); }
      if (d < length + turn) {
        const q = where(length), a = (d - length) / radius, c = Math.cos(a), sn = Math.sin(a);
        return onTrack(q.P.clone().addScaledVector(q.n, mid + radius * c).addScaledVector(q.t, radius * sn), q.t.clone().multiplyScalar(c).addScaledVector(q.n, -sn), q.n.clone().multiplyScalar(c).addScaledVector(q.t, sn));
      }
      if (d < 2 * length + turn) { const q = where(2 * length + turn - d); return onTrack(q.P.clone().addScaledVector(q.n, chain.down), q.t.clone().negate(), q.n.clone().negate()); }
      const q = where(0), a = (d - 2 * length - turn) / radius, c = Math.cos(a), sn = Math.sin(a);
      return onTrack(q.P.clone().addScaledVector(q.n, mid - radius * c).addScaledVector(q.t, -radius * sn), q.t.clone().multiplyScalar(-c).addScaledVector(q.n, sn), q.n.clone().multiplyScalar(-c).addScaledVector(q.t, -sn));
    };
    const links = { hook: [], flat: [] };
    chain.links = Math.round(chain.loop / chain.pitch);
    for (let i = 0; i < chain.links; i++) (i % 5 === 0 ? links.hook : links.flat).push(place((i * chain.loop) / chain.links));
    const listed = JSON.parse(fs.readFileSync(path.join(here, '../sets/chain.json'), 'utf8')).starter;
    const qty = (label) => listed.find((l) => l.label === label).qty;
    add('chain-link-dog', M4(), { instances: links.hook, label: 'Chain-Link with Hook', qty: qty('Chain-Link with Hook') });
    add('chain-link', M4(), { instances: links.flat, label: 'Chain-Link Flat', qty: qty('Chain-Link Flat') });
    say(`chaîne : boucle de ${chain.loop.toFixed(1)} mm, ${chain.links} maillons dessinés (${links.hook.length} à crochet, ${links.flat.length} plats) ; la liste du kit en compte ${qty('Chain-Link with Hook') + qty('Chain-Link Flat')}`);
  }
  return { ...A, PATH, LIFTPATH, AIMS, TRACK_LENGTH, TIE_PITCH, ties, mountAt, chain };
}

/* ---------- Contrôle des emboîtements ----------
   Chaque emboîtement noté pendant le montage est mesuré sur les pièces telles qu'elles sont posées : l'écart entre les
   deux accroches (en millimètres) et le désaxage (en degrés). Au-delà de 0,3 mm ou de 2°, le script s'arrête. */
export function control(B) {
  const { JOINTS, PATH, LIFT } = B;
  const world = (piece, id) => {
    if (id === 'axis') return piece.m.clone();
    const m = piece.m.clone().multiply(snapOf(piece.model, id));
    const tubeLetter = piece.model.match(/^support-([a-e])$/);
    if (tubeLetter && id === 'end_b') m.setPosition(V().setFromMatrixPosition(piece.m).addScaledVector(V(0, 1, 0).transformDirection(piece.m), piece.drawn || LENGTH[tubeLetter[1]]));
    return m;
  };
  const worst = new Map();
  let failed = 0;
  const fold = (x) => Math.min(x, 180 - x);
  for (const j of JOINTS) {
    const mA = world(j.A, j.a), pA = V().setFromMatrixPosition(mA), yA = V(0, 1, 0).transformDirection(mA);
    let gap, angle;
    if (j.b === 'spine') {
      let best = null;
      PATH.forEach((q) => {
        const d = pA.clone().sub(q.P.clone().addScaledVector(q.n, -10.8)), al = d.dot(q.t);
        const far = d.length(); // la portion de voie la plus proche du clip
        if (!best || far < best.far) best = { far, gap: d.addScaledVector(q.t, -al).length(), t: q.t };
      });
      gap = best.gap;
      angle = fold(deg(yA.angleTo(best.t)));
    } else if (j.hinge === 'slide') { // le berceau du Joint-D sous la poutre du lift : il glisse le long du segment droit
      const inv = j.B.m.clone().invert(), local = pA.clone().applyMatrix4(inv), belly = snapOf(j.B.model, j.b).elements;
      gap = Math.hypot(local.y - belly[13], local.z - belly[14]) + Math.max(0, -local.x, local.x - 165.4);
      angle = deg(yA.angleTo(V(0, 1, 0).transformDirection(j.B.m)));
    } else if (j.hinge === 'swivel') { // la languette d'un pied pivote dans la fente : les deux restent à plat
      const mB = world(j.B, j.b);
      gap = pA.distanceTo(V().setFromMatrixPosition(mB));
      angle = deg(V(0, 1, 0).transformDirection(j.A.m).angleTo(V(0, 1, 0).transformDirection(j.B.m)));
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
    say(`  ${String(w.n).padStart(3)} × ${kind.padEnd(28)} écart ${w.gap.toFixed(3)} mm, désaxage ${w.angle.toFixed(2)}°`);
    top = { gap: Math.max(top.gap, w.gap), angle: Math.max(top.angle, w.angle) };
  }
  say(`emboîtements : ${JOINTS.length} contrôlés, pire écart ${top.gap.toFixed(3)} mm, pire désaxage ${top.angle.toFixed(2)}°`);
  return failed;
}

/* ---------- Contrôle du lift ----------
   Les cinq raccords (bloc/A, A/B, B/C, C/C, C/fin) sont mesurés sur les maillages tels qu'ils sont dessinés, recintrage
   compris : l'écart entre les deux corps, l'angle entre leurs faces, le recouvrement des pattes, et sous chaque vis la
   patte, la paroi du segment suivant et la matière sous la tête. */
const BIN = glb.subarray(20 + glb.readUInt32LE(12) + 8);
/** Les sommets d'une pièce du modèle, en millimètres, dans son repère. */
function vertices(model) {
  const out = [];
  const walk = (k, parent, top) => {
    const n = gltf.nodes[k];
    const m = top ? M4() : parent.clone().multiply(M4().compose(V(...(n.translation || [0, 0, 0])), new T.Quaternion(...(n.rotation || [0, 0, 0, 1])), V(...(n.scale || [1, 1, 1]))));
    if (n.mesh !== undefined) for (const prim of gltf.meshes[n.mesh].primitives) {
      const a = gltf.accessors[prim.attributes.POSITION], v = gltf.bufferViews[a.bufferView], from = (v.byteOffset || 0) + (a.byteOffset || 0), step = v.byteStride || 12;
      for (let i = 0; i < a.count; i++) out.push(V(...[0, 4, 8].map((o) => BIN.readFloatLE(from + i * step + o))).applyMatrix4(m).multiplyScalar(1000));
    }
    for (const c of n.children || []) walk(c, m, false);
  };
  walk(gltf.scenes[0].nodes.find((k) => gltf.nodes[k].name === model), M4(), true);
  return out;
}
/** Le même enroulement que `rebend` dans assets/js/scene.js, sur un point. */
function rebent(p, { from: [a0, r0], to: [a1, r1], ends }) {
  const up = Math.sign(a0), l0 = rad(Math.abs(a0)) * r0, l1 = rad(Math.abs(a1)) * r1;
  const s = Math.atan2(p.x, r0 - up * p.y) * r0, height = up * (r0 - Math.hypot(p.x, r0 - up * p.y));
  const turned = (s < ends ? s : s > l0 - ends ? l1 - (l0 - s) : ends + ((s - ends) * (l1 - 2 * ends)) / (l0 - 2 * ends)) / r1, reach = r1 - up * height;
  return V(reach * Math.sin(turned), up * (r1 - reach * Math.cos(turned)), p.z);
}
export function controlLift(B) {
  const unit = { model: 'lift-unit', m: M4(), out: B.LIFT[0].m }, chain = [unit, ...B.LIFT];
  const names = ['bloc / A', 'A / B', 'B / C', 'C / C', 'C / fin'], report = [];
  let failed = 0;
  for (let i = 0; i < 5; i++) {
    const inv = chain[i].out.clone().invert();
    const seen = (piece) => vertices(piece.model).map((p) => (piece.bend ? rebent(p, piece.bend) : p).applyMatrix4(piece.m).applyMatrix4(inv)).filter((p) => Math.abs(p.x) < 12 && p.y > -20 && p.y < 1);
    const a = seen(chain[i]), b = seen(chain[i + 1]);
    const wall = (p) => Math.abs(p.z) >= 2.9 && Math.abs(p.z) <= 3.25; // la face intérieure des parois, la même sur le bloc et les segments ; les pattes sont plus loin
    const face = (list, sg) => { // la face du bout : sa position et son inclinaison
      const end = list.filter((p) => wall(p) && Math.abs(p.x) < 4), x = end.length ? Math.max(...end.map((p) => sg * p.x)) * sg : NaN;
      const rim = end.filter((p) => Math.abs(p.x - x) < 0.6), hi = rim.reduce((q, p) => (p.y > q.y ? p : q), rim[0]), lo = rim.reduce((q, p) => (p.y < q.y ? p : q), rim[0]);
      return { x, tilt: rim.length > 1 && hi.y - lo.y > 4 ? deg(Math.atan2(hi.x - lo.x, hi.y - lo.y)) : NaN };
    };
    const fa = face(a, 1), fb = face(b, -1), lap = a.filter((p) => Math.abs(p.z) > 5.9 && Math.abs(p.z) < 6.2 && p.y < -7), box = { x0: Math.min(...lap.map((p) => p.x)), x1: Math.max(...lap.map((p) => p.x)), y0: Math.min(...lap.map((p) => p.y)), y1: Math.max(...lap.map((p) => p.y)), z: Math.max(...lap.filter((p) => Math.abs(p.z) < 6.15).map((p) => Math.abs(p.z))) };
    const gap = Math.abs(fb.x - fa.x), angle = Math.abs(fa.tilt - fb.tilt), wallB = b.filter(wall), under = { y0: Math.min(...wallB.map((p) => p.y)), y1: Math.max(...wallB.map((p) => p.y)) };
    let held = 1, seat = 0, through = 0;
    for (const m of B.screws.slice(i * 4, i * 4 + 4)) {
      const P = V().setFromMatrixPosition(m).applyMatrix4(inv);
      seat = Math.max(seat, Math.abs(Math.abs(P.z) - box.z));
      if (P.x - 1 > Math.max(0, fb.x) && P.x + 1 < box.x1 && P.y - 1 > Math.max(box.y0, under.y0) && P.y + 1 < Math.min(box.y1, under.y1)) through++;
      let on = 0, n = 0;
      for (let r = 0.1; r < 1.9; r += 0.2) for (let k = 0; k < 48; k++) { const x = P.x + r * Math.cos(k * Math.PI / 24), y = P.y + r * Math.sin(k * Math.PI / 24); n += r; if (x > box.x0 && x < box.x1 && y > box.y0 && y < box.y1) on += r; }
      held = Math.min(held, on / n);
    }
    const bad = !(gap <= 0.3) || !(angle <= 2) || !(box.x1 >= 3.5) || !(seat <= 0.3) || through !== 4 || held < 0.85;
    if (bad) failed++;
    say(`  raccord ${names[i].padEnd(9)} écart ${gap.toFixed(3)} mm, angle ${angle.toFixed(2)}°, patte ${box.x1.toFixed(1)} mm sur le segment suivant, ${through}/4 vis dans les deux pièces, tête à ${seat.toFixed(3)} mm, portée ${(held * 100).toFixed(0)} %${bad ? '   HORS TOLÉRANCE' : ''}`);
    report.push({ gap, angle });
  }
  return failed;
}

/* ---------- Contrôle de la voie ----------
   La courbure et le dévers ne doivent pas varier plus brusquement que sur la voie du Starter Kit Lite. */
export function smoothness(list) { // list : { P, n } tous les STEP mm
  const t = (i) => list[Math.min(list.length - 1, i + 2)].P.clone().sub(list[Math.max(0, i - 2)].P).normalize();
  const K = [], R = [];
  for (let i = 6; i < list.length - 6; i++) {
    const d = list[i + 2].P.distanceTo(list[i - 2].P);
    K.push(t(i + 2).sub(t(i - 2)).length() / d);
    R.push(deg(list[i + 2].n.clone().sub(list[i - 2].n).dot(t(i).cross(list[i].n))) / d);
  }
  const jump = (v) => Math.max(...v.slice(10).map((x, i) => Math.abs(x - v[i]) / (10 * STEP)));
  return { radius: 1 / Math.max(...K), bend: jump(K), roll: Math.max(...R.map(Math.abs)), twist: jump(R) };
}
export function controlTrack(B) {
  const lite = JSON.parse(fs.readFileSync(path.join(here, 'lite.json'), 'utf8')).track.path.map((q) => ({ P: V(q[0], q[1], q[2]), n: V(q[3], q[4], q[5]) }));
  const ours = smoothness(B.PATH), model = smoothness(lite);
  const show = (s) => `rayon mini ${s.radius.toFixed(0)} mm, saut de courbure ${(s.bend * 1e4).toFixed(1)}, roulis ${s.roll.toFixed(2)} °/mm, saut de roulis ${s.twist.toFixed(3)}`;
  say(`voie : ${show(ours)} (Lite : ${show(model)})`);
  let failed = [ours.radius < model.radius, ours.bend > model.bend, ours.roll > model.roll, ours.twist > model.twist].filter(Boolean).length;
  /* L'écart aux planches : le tracé relevé (la spine), comparé à la spine de la scène vue par la caméra de la planche. */
  const plates = JSON.parse(fs.readFileSync(path.join(here, 'starter', 'traces.json'), 'utf8'));
  for (const [name, { camera: c, line, limit }] of Object.entries(plates)) {
    const seen = B.PATH.map((q) => { const P = q.P.clone().addScaledVector(q.n, -10.8); return [0, 1].map((k) => c.s * V(...c.R[k]).dot(P) + (k ? c.ty : c.tx)); });
    const far = line.map(([u, v]) => { let best = 1e9; for (let i = 0; i < seen.length - 1; i++) { const [a, b] = [seen[i], seen[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.min(1, Math.max(0, ((u - a[0]) * dx + (v - a[1]) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(u - a[0] - k * dx, v - a[1] - k * dy)); } return best; }).sort((x, y) => x - y);
    const mean = far.reduce((x, y) => x + y, 0) / far.length, top = far[far.length - 1];
    say(`  planche ${name} : écart moyen ${mean.toFixed(1)} px, 95 % sous ${far[Math.floor(far.length * 0.95)].toFixed(1)} px, maximum ${top.toFixed(1)} px (${(top / c.s).toFixed(1)} mm)`);
    if (mean > limit[0] || top > limit[1]) failed++;
  }
  return failed;
}

/*__SUITE__*/
if (MAIN) {
  const B = build();
  const { pieces, PATH, LIFTPATH, TRACK_LENGTH, chain } = B;
  say(`fermeture des boucles de plateformes : ${B.closure.K.toFixed(2)} mm et ${B.closure.S.toFixed(2)} mm ; dernières plateformes tournées de ${B.closing.flat().map((x) => x.toFixed(2)).join('°, ')}°`);
  for (const [name, b] of Object.entries(B.BRACE)) say(`jambe de force ${name} : collier à ${b.along.toFixed(1)} mm du bas d'une jambe de ${b.of.toFixed(1)} mm, écart ${Math.abs(b.miss).toFixed(3)} mm${b.drawn ? `, tube dessiné à ${b.drawn.toFixed(1)} mm` : ''}`);
  const failed = control(B) + controlLift(B) + controlTrack(B) + Object.values(B.BRACE).filter((b) => Math.abs(b.miss) > 0.3).length + (B.T1.miss ? 1 : 0);
  if (failed) {
    console.error(`${failed} contrôle(s) hors tolérance`);
    if (!process.argv.includes('--loose')) process.exit(1);
  }

  const r2 = (x) => Math.round(x * 100) / 100;
  const r5 = (x) => Math.round(x * 1e5) / 1e5;
  const pq = (m) => {
    const p = V(), q = new T.Quaternion(), sc = V();
    m.decompose(p, q, sc);
    return [r2(p.x), r2(p.y), r2(p.z), r5(q.x), r5(q.y), r5(q.z), r5(q.w)];
  };
  /* Les vues. `pick` : les pièces que la vue pose, d'après la planche du manuel où elles apparaissent. */
  /*__PLATES__*/
  const on = (...pages) => (p) => pages.includes(p.page);
  const near = (P, d) => (p) => p.m && pos(p).distanceTo(P) < d;
  const topEnd = B.PATH[0].P.clone(), lowEnd = B.PATH[B.PATH.length - 1].P.clone(), crest = B.LIFTPATH[Math.round(B.LIFTPATH.length - 1 - 150 / STEP)].P.clone();
  const bridge = pieces.find((p) => p.model === 'bridge-straight');
  const clip = clipOff(pieces);
  const T1 = B.T1, crown = (p) => p.tag === 'sup:T1' && (p.model === 'joint-d' || p.model === 'support-a' || (p.model === 'joint-a' && (near(T1.T1a.P, 14)(p) || near(T1.T1b.P, 14)(p))));
  const foot12 = V(0, 0, 0).applyMatrix4(B.LIFT[0].m), firstScrews = (p) => /^screw/.test(p.model);
  const post24 = pieces.filter((p) => p.page === 24 && p.model === 'support-a')[1], tc27 = pieces.filter((p) => p.page === 27 && p.model === 'hub-c')[1];
  const PLATES = [
    { final: true, from: WIDE },
    // 2. Le lift
    { step: 2, pick: on(10), from: ISO, near: 1.12, unit: true, apart: (p) => p.model === 'platform-b' && V(0, 46, 0), seat: B.UNIT.ring },
    { step: 2, pick: on(11), from: ISO, near: 1.12 },
    { step: 2, only: crown, from: ISO, near: 1, arrows: false,
      apart: (p) => V(0, 0, p.model === 'support-a' ? 0 : p.model === 'joint-d' ? -34 : near(T1.T1a.P, 14)(p) ? -62 : 22) },
    { step: 2, pick: on(12), from: ISO, near: 1.12 },
    { step: 2, black: (p) => p.model === 'lift-low' || firstScrews(p), from: [0.55, 0.45, -1], at: foot12.clone().add(V(-2, -9, 0)), half: 25, screws: { at: foot12, reach: 24, shift: 14 } },
    { step: 2, pick: on(13), from: ISO, near: 1.15 },
    { step: 2, pick: on(14), from: ISO, near: 1.2 },
    { step: 2, pick: on(15), from: FACE, near: 1.5 },
    { step: 2, pick: on(16), from: FACE, near: 2 },
    { step: 2, pick: on(17), from: FACE, near: 1.9 },
    // 3. Le corkscrew
    { step: 3, pick: on(18), from: FACE, near: 1.6 },
    { step: 3, pick: on(19), from: FACE, near: 1.2 },
    { step: 3, pick: on(20), from: OTHER, near: 1.4 },
    { step: 3, pick: on(21), from: OTHER, near: 1.45 },
    { step: 3, pick: on(22), from: OTHER, near: 0.95, apart: (p) => p.tag === 'sup:S8' && /^support-b/.test(p.model) && dirY(p).multiplyScalar(24) },
    { step: 3, pick: on(23), from: OTHER, near: 1.2 },
    { step: 3, pick: on(24), from: OTHER, near: 1.3, apart: (p) => p === post24 && V(0, 28, 0) },
    { step: 3, pick: on(25), from: FACE, near: 1.2 },
    { step: 3, pick: on(26), from: WIDE, near: 1.12 },
    { step: 3, pick: on(27), from: WIDE, near: 1.2, apart: (p) => p === tc27 && dirY(p).multiplyScalar(22) },
    // 4. La spine
    { step: 4, pick: on(28), from: WIDE, near: 1.12, apart: clip },
    { step: 4, black: (p) => p.tag === 'spine', from: [-0.75, -0.1, -0.7], at: topEnd.clone().setY(topEnd.y - 8), half: 26 },
    { step: 4, pick: on(29), black: (p) => p.tag === 'spine', from: WIDE, near: 1.3, apart: clip },
    { step: 4, black: (p) => p.tag === 'spine', from: [0.1, 0.75, -0.75], at: lowEnd.clone().setY(lowEnd.y - 6), half: 30 },
    // 5. Les traverses
    { step: 5, pick: on(30), from: WIDE, near: 1.1 },
    { step: 5, pick: on(31), from: WIDE, near: 1.12, apart: (p) => p === bridge && V(0, 34, 0) },
    // 6. Les rails : la structure en noir, les rails clairs
    { step: 6, pick: on(32), colour: true, from: WIDE },
    { step: 6, colour: true, from: [-0.7, 0.75, -0.75], at: pos(bridge), half: 27 },
    // 7. La chaîne, 8. le train
    { step: 7, pick: on(34), colour: true, from: [-1, 0.75, 0.42], at: B.LIFTPATH[Math.round(B.LIFTPATH.length - 1 - 70 / STEP)].P.clone(), half: 62 },
    { final: true, from: [-0.62, 0.62, -0.8], at: crest, half: 56 },
  ];
  /*__/PLATES__*/
  /* Le chapitre du manuel (l'étape de data/kits/starter.json) qui pose chaque pièce. */
  const CHAPTER = (p) => (/^(mounts|spine)$/.test(p.tag) ? 4 : p.tag === 'ties' ? 5 : p.tag === 'rails' ? 6 : p.tag === 'chain' ? 7 : p.page <= 17 ? 2 : 3);
  for (const piece of pieces) piece.chapter = CHAPTER(piece);
  number(PLATES, pieces, (p) => p.tag === 'unit'); // le bloc du lift est là dès le départ : gris sur la première étape
  compose({ PLATES, pieces, path: B.PATH, lift: B.LIFTPATH, unitBox: [V(-120, 0, -30), V(-120, 48, 30), V(75, 62, -30), V(75, 0, 30)] });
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
    made.tones.blanc.color = TRAIN_WHITE;
    return { model: '/models/train-pieces.bin', detail: 'leger', tones: made.tones, parts: [...byKey.values()] };
  }

  const scene = {
    kit: 'starter',
    units: 'mm',
    model: '/models/legacy-kit.glb',
    extent: 620,
    train: await trainOnLift(100),
    plates: plates(PLATES),
    track: {
      gauge: 18, railRadius: 1.7, spineOffset: -10.8, spineRadius: 2,
      path: PATH.map(sample), lift: LIFTPATH.map(sample), length: Math.round(TRACK_LENGTH), liftLength: Math.round((LIFTPATH.length - 1) * STEP),
    },
    chain: { pitch: chain.pitch, loop: Math.round(chain.loop * 10) / 10, links: chain.links },
    steps: [2, 3, 4, 5, 6, 7].map((n) => ({ n, parts: pieces.filter((p) => p.chapter === n).map(line) })),
    overview: [],
  };
  const OUT = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : path.join(here, 'starter.json');
  fs.writeFileSync(OUT, `${JSON.stringify(scene)}\n`);

  /* Le bilan : ce que chaque étape pose, à comparer à data/kits/starter.json (scripts/check-kits.js le fait). */
  const tubes = pieces.filter((p) => /^support-/.test(p.model)).length;
  say(`voie ${Math.round(TRACK_LENGTH)} mm, ${B.ties.length} traverses au pas de ${B.TIE_PITCH.toFixed(2)} mm, ${B.mountAt.size} clips, ${tubes} tubes, ${pieces.filter((p) => /^foot-/.test(p.model)).length} pieds, ${pieces.filter((p) => p.model === 'base-hex').length} Fundament`);
  if (process.argv.includes('--bill')) {
    for (const st of scene.steps) {
      const count = new Map();
      for (const l of st.parts) if (l.part) { const k = `${l.part}|${l.label || ''}`; count.set(k, (count.get(k) || 0) + (l.qty || 1)); }
      say(st.n, JSON.stringify([...count].map(([k, qty]) => { const [part, label] = k.split('|'); return label ? { qty, part, label } : { qty, part }; })));
    }
  }
}
