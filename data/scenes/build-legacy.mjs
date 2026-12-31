/* Construit data/scenes/legacy.json : le montage du Legacy Kit, pièce par pièce.
   À relancer après toute modification :  node data/scenes/build-legacy.mjs

   Le tracé de la voie est celui du circuit NoLimits du kit, mis à l'échelle ; le manuel (pages 10 à 43) a été dessiné sur
   le même tracé : la spine de la scène recouvre celle des planches. Les plateformes, les pieds et les supports ont été
   posés en recouvrant leurs silhouettes sur les planches, vues par la caméra de chacune (des vues sans perspective).
   Les pièces viennent de assets/models/legacy-kit.glb et s'assemblent par leurs points d'accroche (nœuds `snap_*`).

   Repère : millimètres, +Y vers le haut, +X dans le sens de marche sur le lift. L'origine est celle du bloc du lift, au
   niveau de la table : son œil avant est en x = 82,6, son disque arrière en x = -85,4, son bouton du côté -Z. Tout le
   circuit est du côté -Z. Les caps se comptent de +X vers -Z (sens inverse des aiguilles, vu de dessus). */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from '../../assets/vendor/three/three.module.min.js';
import { ISO, pos, dirY, clipOff, number, compose, marks, plates } from './views.mjs';
import { trainOnLift } from './tour.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..', '..');
export const V = (x, y, z) => new T.Vector3(x, y, z);
const Y = V(0, 1, 0);
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const dir = (h) => V(Math.cos(rad(h)), 0, -Math.sin(rad(h))); // cap h, à plat
const M4 = () => new T.Matrix4();
const MAIN = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
const say = (...a) => { if (MAIN || process.env.SCENE_LOG) console.log(...a); };

/* ---------- Le modèle : points d'accroche de chaque pièce ---------- */

const glb = fs.readFileSync(path.join(root, 'assets', 'models', 'legacy-kit.glb'));
const gltf = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8'));
export const MODELS = {};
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
   Tout ce qui a été mesuré est dans legacy/mesures.json ; `assemble` monte le circuit à partir de ces valeurs. Les scripts
   de calage (hors dépôt) rappellent `assemble` avec d'autres valeurs pour comparer les silhouettes à celles des planches. */

export const DEFAULTS = JSON.parse(fs.readFileSync(path.join(here, 'legacy', 'mesures.json'), 'utf8'));
/* La descente est droite : du haut du lift au pied de l'Immelmann, la voie reste dans le plan du lift (z = 0). Le relevé y
   glissait de 3 mm, et la voie revenait d'un coup sur le support du bas. L'écart se résorbe ensuite dans l'entrée de la boucle. */
DEFAULTS.voie.forEach((q, i) => {
  const u = Math.min(1, Math.max(0, (i - 38) / 26)), keep = u * u * u * (10 - 15 * u + 6 * u * u);
  if (keep < 1) { q[2] *= keep; q[5] *= keep; }
});
const setPath = (o, key, value) => { const k = key.split('.'); let t = o; for (const part of k.slice(0, -1)) t = t[part]; t[k[k.length - 1]] = value; };

const PART = {
  'platform-a': 'legacy-platform-a', 'platform-b': 'legacy-platform-b', 'platform-c': 'legacy-platform-c',
  'platform-d': 'legacy-platform-d', 'platform-e': 'legacy-platform-e',
  'foot-a': 'legacy-feet-a', 'foot-b': 'legacy-feet-b', 'foot-c': 'legacy-feet-c', 'foot-d': 'legacy-feet-d', 'base-hex': 'legacy-fundament',
  'joint-a': 'legacy-joint-a', 'joint-b': 'legacy-joint-b', 'joint-c': 'legacy-joint-c', 'joint-d': 'legacy-joint-d', 'joint-f': 'legacy-joint-e',
  'hub-b': 'legacy-track-b', 'hub-c': 'legacy-track-c', 'tie-mount': 'legacy-spine-clip', tie: 'legacy-track-a',
  'bridge-straight': 'legacy-track-bridge', 'bridge-up': 'legacy-track-bridges', 'lift-end': 'legacy-lift-top', 'brake-run': 'legacy-brake-run-segment',
  'catwalk-bracket': 'legacy-catwalk-bracket', 'catwalk-link': 'legacy-catwalk-link', 'catwalk-link-top': 'legacy-catwalk-link',
};
const LABELLED = { 'lift-low': ['legacy-lift-segment-a', 'Lift-Segment-A'], 'lift-straight': ['legacy-lift-segment-b', 'Lift-Segment-B'], 'lift-top': ['legacy-lift-segment-c', 'Lift-Segment-C'] };
const LETTER = { a: 'A', b: 'B', c: 'C', d: 'D', e: 'E' };
const MODEL_LENGTH = { a: 22.6, b: 36.2, c: 58.1, d: 94.3, e: 152.8 }; // longueurs des tubes dans le modèle
const LENGTH = { a: 23, b: 37, c: 59, d: 96, e: 156 }; // longueurs réelles : les tubes sont étirés à ces cotes
const LEN = { a: 45.8, b: 75.2, c: 138.2 }; // d'une articulation à l'autre d'une plateforme
/* Cotes d'empilement, celles du modèle 3D : hauteur de l'assise d'un Fundament, hauteur du Fundament, du téton d'un
   Joint-A à son boulon, de l'embase d'une tête à sa face, de la face au milieu des rails (le clip), du collier d'un Joint-B
   à son boulon, épaisseur de la bague d'un Joint-C, du collier d'un Joint-E au bout du tube qu'il reçoit, et la spine sous
   le milieu des rails. */
const SEAT = 5.6, FUND = 8.3, JA = 7.5, HUB = 9.4, CLIP = 15.2, JB = 14.7, JC = 1.6, JE = 8.3, SPINE = 10.8;
const HEAD_B = JA + HUB + CLIP;
const TOP_C = HUB + CLIP - SPINE; // du bout du tube d'une tête Track-C à la spine
const MODEL_BEND = { 'lift-low': [45, 69.3], 'lift-top': [-45, 89.2] }; // angle et rayon des segments cintrés du modèle
const STEP = 2; // pas des tracés, en millimètres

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
/** Cherche où `f` s'annule entre `a` et `b`, au plus près de `guess` ; sinon l'endroit où elle est la plus petite. */
function solve(f, a, b, guess, step) {
  let best = null, low = null;
  for (let x = a; x < b; x += step) {
    const u = f(x), v = f(x + step);
    if (!low || Math.abs(u) < low.miss) low = { x, miss: Math.abs(u) };
    if (!(u * v <= 0)) continue;
    let lo = x, hi = x + step;
    for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (f(lo) * f(mid) <= 0) hi = mid; else lo = mid; }
    if (!best || Math.abs(lo - guess) < Math.abs(best.x - guess)) best = { x: lo, miss: 0 };
  }
  return best || low;
}
const lengthOf = (letters) => [...letters].reduce((n, l) => n + LENGTH[l], 0) + JC * (letters.length - 1);

/* ---------- La voie ----------
   Le tracé NoLimits donne le milieu des deux rails et la normale, tous les quarts de mètre ; mis à l'échelle, il est lu
   comme une courbe d'Hermite et rééchantillonné tous les STEP millimètres. Rend les points { P, t, n, s }. */
function track(voie, from, to) {
  const at = voie.map((q) => ({ P: V(q[0], q[1], q[2]), n: V(q[3], q[4], q[5]) }));
  if (from) at.unshift(from);
  if (to) at.push(to);
  const N = at.length, tan = at.map((q, i) => (q.t ? q.t.clone() : at[Math.min(N - 1, i + 1)].P.clone().sub(at[Math.max(0, i - 1)].P).normalize()));
  const fine = [], K = 24;
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < K; j++) {
    const u = j / K, a = at[i], b = at[i + 1], d = a.P.distanceTo(b.P), u2 = u * u, u3 = u2 * u;
    fine.push({ P: V().addScaledVector(a.P, 2 * u3 - 3 * u2 + 1).addScaledVector(tan[i], d * (u3 - 2 * u2 + u)).addScaledVector(b.P, 3 * u2 - 2 * u3).addScaledVector(tan[i + 1], d * (u3 - u2)), n: a.n.clone().lerp(b.n, u) });
  }
  fine.push({ P: at[N - 1].P.clone(), n: at[N - 1].n.clone() });
  let s = 0;
  fine.forEach((q, i) => { if (i) s += q.P.distanceTo(fine[i - 1].P); q.s = s; });
  const count = Math.round(s / STEP), out = [];
  for (let i = 0, k = 1; i <= count; i++) {
    const want = (s * i) / count;
    while (k < fine.length - 1 && fine[k].s < want) k++;
    const a = fine[k - 1], b = fine[k], f = (want - a.s) / (b.s - a.s || 1);
    out.push({ P: a.P.clone().lerp(b.P, f), n: a.n.clone().lerp(b.n, f), s: want });
  }
  out.forEach((q, i) => {
    q.t = i === 0 && from && from.t ? from.t.clone() : i === out.length - 1 && to && to.t ? to.t.clone() : out[Math.min(out.length - 1, i + 1)].P.clone().sub(out[Math.max(0, i - 1)].P).normalize();
    q.n.addScaledVector(q.t, -q.n.dot(q.t)).normalize();
  });
  return out;
}

/**
 * Monte le circuit. `over` : valeurs qui remplacent celles de mesures.json, par chemin (« feet.T1a.4 »). `stage` : où
 * s'arrêter (« base » : plateformes et pieds ; « supports » : avant la spine). Rend les pièces, les emboîtements notés et les repères utiles.
 */
export function assemble(over = {}, stage = 'all') {
  const D = structuredClone(DEFAULTS);
  for (const [k, v] of Object.entries(over)) setPath(D, k, v);
  const pieces = [], JOINTS = [], MISS = {}, out = { pieces, JOINTS, D, MISS };
  let tag = 'unit', page = 10;
  function add(model, m, extra = {}) {
    const piece = { model, m: m.clone(), tag, page, ...extra };
    if (PART[model]) piece.part = PART[model];
    if (LABELLED[model]) Object.assign(piece, { part: LABELLED[model][0], label: LABELLED[model][1] });
    const sup = model.match(/^support-([a-e])$/);
    if (sup) Object.assign(piece, { part: 'legacy-support-beams', label: `Support-${LETTER[sup[1]]}`, sy: (extra.drawn || LENGTH[sup[1]]) / MODEL_LENGTH[sup[1]], length: Math.round((extra.drawn || LENGTH[sup[1]]) * 100) / 100 });
    if (/^screw/.test(model)) Object.assign(piece, { part: 'legacy-m2-screws', label: model === 'screw-m2x4' ? 'M2x4' : 'M2x5' });
    pieces.push(piece);
    return piece;
  }
  const setTag = (t, pg) => { tag = t; page = pg; };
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
  /** Une suite de plateformes, disque vers le départ : chaque entrée donne le nom et la page du manuel. Rend le bout de la suite. */
  function chain(start, names, t, target) {
    let p = start.clone();
    const caps = names.map((n) => D.platforms[n][1]), type = (n) => D.platforms[n][0];
    if (target) { // les deux dernières plateformes ferment la boucle : leurs caps, relevés au degré près, sont ajustés pour arriver juste
      const n = names.length, at0 = names.slice(0, -2).reduce((q, name, i) => q.addScaledVector(dir(caps[i]), LEN[type(name)]), start.clone());
      const l1 = LEN[type(names[n - 2])], l2 = LEN[type(names[n - 1])], d = target.clone().sub(at0), far = Math.min(d.length(), l1 + l2);
      const h0 = deg(Math.atan2(-d.z, d.x)), a1 = deg(Math.acos((l1 * l1 + far * far - l2 * l2) / (2 * l1 * far)));
      const near = (h, ref) => h + 360 * Math.round((ref - h) / 360);
      const [h1] = [near(h0 + a1, caps[n - 2]), near(h0 - a1, caps[n - 2])].sort((x, y) => Math.abs(x - caps[n - 2]) - Math.abs(y - caps[n - 2]));
      const rest = target.clone().sub(at0.addScaledVector(dir(h1), l1));
      const h2 = near(deg(Math.atan2(-rest.z, rest.x)), caps[n - 1]);
      out.closing.push([h1 - caps[n - 2], h2 - caps[n - 1]]);
      caps[n - 2] = h1;
      caps[n - 1] = h2;
    }
    names.forEach((name, i) => {
      const h = caps[i], end = p.clone().addScaledVector(dir(h), LEN[type(name)]);
      setTag('base', typeof t === 'function' ? t(name) : t);
      const piece = add(`platform-${type(name)}`, M4().makeRotationY(rad(h + 180)).setPosition(end), { heading: h, name });
      piece.from = p.clone();
      piece.to = end.clone();
      platforms[name] = piece;
      p = end;
    });
    return p;
  }
  /** Les accroches d'une plateforme (trous ou fentes d'un côté : +1 à gauche du sens disque → œil), du disque vers l'œil. */
  const holesOf = (p) => Object.keys(MODELS[p.model].snaps).filter((id) => id.startsWith('hole_')).map((id) => ({ id, floor: id.replace('hole', 'floor'), p: posOf(p, id) })).sort((a, b) => a.p.distanceTo(p.from) - b.p.distanceTo(p.from));
  function slotOf(platform, k, side) {
    const left = dir(platform.heading + 90);
    const list = Object.keys(MODELS[platform.model].snaps).filter((n) => n.startsWith('slot_')).map((id) => { const m = at(platform, id); return { id, p: V().setFromMatrixPosition(m), o: V(0, 1, 0).transformDirection(m) }; });
    const s = list.filter((q) => Math.sign(q.o.dot(left)) === side).sort((a, b) => a.p.distanceTo(platform.from) - b.p.distanceTo(platform.from))[k];
    if (!s) throw new Error(`${platform.name} n'a pas de fente ${k} de ce côté`);
    return s;
  }
  /** Une Platform-D ou E dans la fente d'une plateforme. */
  function branch(model, name) {
    const [on, k, side] = D.branches[name];
    const slot = slotOf(platforms[on], k, side), reach = -snapOf(model, 'tongue').elements[12];
    const piece = add(model, oriented(slot.p.clone().addScaledVector(slot.o, reach), V(-1, 0, 0), slot.o.clone().negate(), Y, Y), { name });
    joint('languette dans la fente', piece, 'tongue', platforms[on], slot.id);
    return piece;
  }
  const PLUS = D.plus; // le Legacy Plus : build-plus.mjs ajoute les pièces de la Height et de la Length Expansion
  const endM = chain(UNIT.ring, PLUS ? PLUS.base : ['M1', 'M2', 'M3', 'M4'], (n) => ({ M1: 10, M2: 11, M3: 12, M4: 12 }[n] || PLUS.page(n)));
  chain(endM, ['N1', 'N2', 'N3', 'N4', 'N5'], 16);
  setTag('base', 12);
  const E1 = branch('platform-e', 'E1');
  const endP = chain(posOf(E1, 'ring'), ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'], 20);
  setTag('base', 22);
  const D1 = branch('platform-d', 'D1');
  chain(endP, ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'H9', 'H10', 'H11', 'H12', 'H13'], 22, posOf(D1, 'disc'));
  setTag('base', 22);
  const E2 = branch('platform-e', 'E2');
  const endK = chain(posOf(E2, 'ring'), ['K1', 'K2', 'K3', 'K4', 'K5', 'K6'], 24);
  chain(endK, ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7'], 28, UNIT.disc);
  /* Chaque disque dans son œil : ceux des plateformes, du bloc, et des Platform-D et E. */
  {
    const discs = [], eyes = [];
    for (const piece of pieces) for (const [id, list] of [['disc', discs], ['ring', eyes]]) if (MODELS[piece.model].snaps[id]) list.push({ piece, id });
    for (const disc of discs) {
      const [eye] = eyes.filter((d) => d.piece !== disc.piece).sort((a, b) => posOf(a.piece, a.id).distanceTo(posOf(disc.piece, disc.id)) - posOf(b.piece, b.id).distanceTo(posOf(disc.piece, disc.id)));
      joint('disque dans l’œil', disc.piece, disc.id, eye.piece, eye.id, 0, 'swivel');
    }
  }

  /* ===================================================================================================================
     LES PIEDS, LES FUNDAMENT, LES TUBES DEBOUT
     Un pied s'accroche par sa languette dans la fente d'une plateforme ; la languette est arrondie et la fente évasée :
     le pied y pivote de quelques degrés, comme sur les planches. Un Fundament se pose sur l'œil d'un pied, ou dans le
     trou d'une plateforme, traversé par un Support-A debout.
     =================================================================================================================== */

  const feet = {}, funds = {}, posts = {};
  Object.assign(out, { feet, posts });
  const footAt = (name, swivel) => {
    const [type, platform, k, side] = D.feet[name], slot = slotOf(platforms[platform], k, side);
    const o = slot.o.clone().applyAxisAngle(Y, rad(swivel));
    return { type, platform, slot, o, eye: slot.p.clone().addScaledVector(o, -snapOf(`foot-${type}`, 'tongue').elements[12]) };
  };
  /** Le boulon de l'articulation posée sur un pied pivoté de `swivel` degrés. */
  const boltOn = (name, swivel = D.feet[name][4]) => footAt(name, swivel).eye.add(V(0, snapOf(`foot-${D.feet[name][0]}`, 'seat').elements[13] + SEAT + JA, 0));
  function foot(name, swivel = D.feet[name][4]) {
    const f = footAt(name, swivel);
    setTag('feet', D.feet[name][5]);
    const piece = add(`foot-${f.type}`, oriented(f.eye, V(-1, 0, 0), f.o.clone().negate(), Y, Y), { name });
    joint('pied dans la fente', piece, 'tongue', platforms[f.platform], f.slot.id, 0, 'swivel');
    feet[name] = piece;
    out.swivel ||= {};
    out.swivel[name] = swivel;
    fundament(name, D.feet[name][6] || D.feet[name][5]);
    return piece;
  }
  /** Un Fundament sur l'œil d'un pied (`on` : son nom) ou dans le trou d'une plateforme (`on` : « M4:2 »). */
  function fundament(on, t) {
    setTag('fund', t);
    const isFoot = !on.includes(':'), target = isFoot ? feet[on] : platforms[on.split(':')[0]];
    const id = isFoot ? 'seat' : holesOf(target)[Number(on.split(':')[1])].id, base = posOf(target, id);
    const piece = add('base-hex', M4().makeRotationY((isFoot ? Math.atan2(-target.m.elements[2], target.m.elements[0]) : rad(target.heading)) + rad(isFoot ? D.fundTurn : D.fundTurnOn)).setPosition(base), { name: on });
    joint(isFoot ? 'Fundament sur pied' : 'Fundament sur plateforme', piece, 'bottom', target, id);
    return (funds[on] = { piece, isFoot, socket: base.clone().add(V(0, SEAT, 0)) });
  }
  const floorOf = (on) => { const pl = platforms[on.split(':')[0]], h = holesOf(pl)[Number(on.split(':')[1])]; return { pl, h, P: posOf(pl, h.floor) }; };
  /** Un Support-A debout au fond du trou d'une plateforme, à travers son Fundament. */
  function post(on, t, fundPage = t, drawn = LENGTH.a) {
    fundament(on, fundPage);
    const f = floorOf(on);
    setTag('post', t);
    const top = tube('a', f.P, Y, drawn);
    top.piece.name = on;
    joint('tube dans le trou', top.piece, 'end_a', f.pl, f.h.floor);
    return (posts[on] = { top, piece: top.piece });
  }

  /* ===================================================================================================================
     LES ASSEMBLAGES DE SUPPORTS
     Cotes d'empilement du modèle : le téton d'un Joint-A descend jusqu'à l'assise d'un Fundament, ou dans un tube ; deux
     Joint-A boulonnés font une articulation ; un Joint-C relie deux tubes bout à bout ; une tête Track-B se plante sur un
     Joint-A, une tête Track-C dans un tube ; un Joint-B se serre sur un tube et reçoit une jambe de force articulée ; un
     Joint-E se serre sur un tube et porte un autre tube, à angle droit.
     =================================================================================================================== */

  /** Un tube de lettre donnée, de `origin` le long de `axis`. Rend son autre bout. */
  function tube(letter, origin, axis, drawn = LENGTH[letter]) {
    const piece = add(`support-${letter}`, along(origin, axis), Math.abs(drawn - LENGTH[letter]) < 1e-6 ? {} : { drawn });
    const end = origin.clone().addScaledVector(axis, drawn);
    end.piece = piece;
    return end;
  }
  const hingeOf = (a, b) => { const h = a.clone().cross(b); return h.lengthSq() < 1e-6 ? V(0, 0, 1).addScaledVector(a, -a.z).normalize() : h.normalize(); };
  /** Articulation de deux Joint-A autour du boulon `Q` : l'un arrive le long de `inAxis`, l'autre repart le long de `outAxis`. */
  function elbow(Q, inAxis, outAxis, h = hingeOf(inAxis, outAxis)) {
    const lower = add('joint-a', along(Q.clone().addScaledVector(inAxis, -JA), inAxis, h));
    const upper = add('joint-a', along(Q.clone().addScaledVector(outAxis, JA), outAxis.clone().negate(), h.clone().negate()));
    joint('articulation', upper, 'pivot', lower, 'pivot', 0, true);
    return { lower, upper };
  }
  /** Plusieurs tubes bout à bout, reliés par des Joint-C, de `start` le long de `axis`. `slack` : ce que les tubes prennent de plus,
      au prorata de leur longueur. */
  function run(letters, start, axis, slack = 0, pages = []) {
    const tubes = [], was = page, whole = [...letters].reduce((n, l) => n + LENGTH[l], 0), cut = (l) => LENGTH[l] * (1 + slack / whole);
    let p = start.clone();
    [...letters].forEach((letter, i) => {
      if (i) {
        page = pages[i - 1] || was;
        const ring = add('joint-c', along(p.clone().addScaledVector(axis, JC / 2), axis));
        joint('Joint-C sur tube', ring, 'plug_a', tubes[i - 1], 'end_b');
        if (pages.length) page = pages[i];
        p = p.clone().addScaledVector(axis, JC);
        const end = tube(letter, p, axis, cut(letter));
        joint('tube sur Joint-C', end.piece, 'end_a', ring, 'plug_b');
        tubes.push(end.piece);
        p = end;
      } else {
        const end = tube(letter, p, axis, cut(letter));
        tubes.push(end.piece);
        p = end;
      }
    });
    page = was;
    return { tubes, end: p, last: tubes[tubes.length - 1], length: lengthOf(letters) + slack };
  }
  /** Le boulon posé sur un pied (« T2a ») ou sur un tube debout (« P2:0 »), et de quoi noter son emboîtement. */
  function footing(on) {
    if (on.includes(':')) return { Q: posts[on].top.clone().add(V(0, JA, 0)), under: posts[on].piece, id: 'end_b' };
    return { Q: funds[on].socket.clone().add(V(0, JA, 0)), under: funds[on].piece, id: 'top' };
  }
  /** Une jambe depuis un appui, le long de `a` : l'articulation du bas et les tubes. */
  function leg(on, letters, a, slack = 0, pages) {
    const base = footing(on), e = elbow(base.Q, Y, a);
    joint(base.id === 'top' ? 'Joint-A sur Fundament' : 'Joint-A sur tube', e.lower, 'plug', base.under, base.id);
    const r = run(letters, base.Q.clone().addScaledVector(a, JA), a, slack, pages);
    joint('Joint-A sur tube', e.upper, 'plug', r.tubes[0], 'end_a');
    return { ...r, a: a.clone(), Q: base.Q.clone(), from: JA };
  }
  /** Le tube d'une jambe qu'un collier entoure, à `k` mm du boulon du bas. */
  const hostAt = (L, k) => { let acc = L.from, host = L.tubes[0]; for (const tb of L.tubes) { if (k >= acc - 1e-6) host = tb; acc += (tb.drawn || LENGTH[tb.model.slice(-1)]) + JC; } return host; };
  /** Un Joint-B serré sur la jambe `L`, tourné vers le point `R` : où est son boulon s'il est à `k` mm du bas. */
  const collarAt = (L, k, R) => {
    const K = L.Q.clone().addScaledVector(L.a, k), e = R.clone().sub(K);
    e.addScaledVector(L.a, -e.dot(L.a)).normalize();
    return { K, e, k, pivot: K.clone().addScaledVector(e, JB) };
  };
  function collar(L, c) {
    const piece = add('joint-b', oriented(c.K, Y, L.a, V(1, 0, 0), c.e));
    joint('Joint-B sur tube', piece, 'clamp', hostAt(L, c.k), 'axis');
    return piece;
  }
  /** Un Joint-A boulonné sur un Joint-B, qui repart le long de `b` : rend le Joint-A. */
  function onCollar(c, piece, b, L) {
    const j = add('joint-a', along(c.pivot.clone().addScaledVector(b, JA), b.clone().negate(), c.e.clone().cross(L.a).normalize()));
    joint('Joint-A sur Joint-B', j, 'pivot', piece, 'pivot', 0, true);
    return j;
  }
  /** Une jambe de force depuis un appui jusqu'à un collier de la jambe `L`, à `k` mm de son boulon du bas. */
  function brace(name, L, on, letters, k) {
    const base = footing(on), c = collarAt(L, k, base.Q), b = c.pivot.clone().sub(base.Q), slack = b.length() - 2 * JA - lengthOf(letters);
    MISS[`${name} contrefiche (tube)`] = slack;
    b.normalize();
    const B = leg(on, letters, b, slack);
    joint('Joint-A sur tube', onCollar(c, collar(L, c), b.clone().negate(), L), 'plug', B.last, 'end_b');
    return B;
  }
  /** Un Joint-E serré sur la jambe `L` en `K`, son téton vers `e`. */
  function sleeve(L, K, k, e) {
    const piece = add('joint-f', oriented(K, Y, L.a, V(1, 0, 0), e));
    joint('Joint-E sur tube', piece, 'clamp', L.tubes ? hostAt(L, k) : L.host, 'axis');
    return piece;
  }
  /** Une contrefiche d'équerre : de l'articulation d'un appui jusqu'au téton d'un Joint-E serré sur la jambe `L`. */
  function strut(name, L, on, letters) {
    const base = footing(on), k = base.Q.clone().sub(L.Q).dot(L.a), K = L.Q.clone().addScaledVector(L.a, k), b = K.clone().sub(base.Q);
    const slack = b.length() - JE - JA - lengthOf(letters);
    MISS[`${name} équerre (tube)`] = slack;
    b.normalize();
    const B = leg(on, letters, b, slack);
    joint('Joint-E sur tube, téton', sleeve(L, K, k, b.clone().negate()), 'plug', B.last, 'end_b');
    return B;
  }

  /* ---------- Les têtes : la voie passe où elle passe, chaque support s'y règle ---------- */
  const HEADS = {};
  out.HEADS = HEADS;
  let PATH = null; // du bout du lift à l'entrée du bloc, tous les STEP mm
  const on = (s) => {
    const x = Math.min(PATH.length - 1.001, Math.max(0, s / STEP)), i = Math.floor(x), f = x - i, a = PATH[i], b = PATH[i + 1];
    const t = a.t.clone().lerp(b.t, f).normalize(), n = a.n.clone().lerp(b.n, f);
    n.addScaledVector(t, -n.dot(t)).normalize();
    const P = a.P.clone().lerp(b.P, f);
    return { P, t, n, s, spine: P.clone().addScaledVector(n, -SPINE) };
  };
  /** Le point de la spine le plus proche de `Q`, autour de `s0` : la tête y arrive d'équerre. */
  const facing = (Q, s0, reach = 60) => {
    const q = on(solve((s) => on(s).spine.sub(Q).dot(on(s).t), s0 - reach, s0 + reach, s0, 1).x);
    return { ...q, a: q.spine.clone().sub(Q).normalize(), d: q.spine.distanceTo(Q) };
  };
  const headPage = (name) => D.heads[name][1];
  /** Une tête Track-B sur l'articulation `Q`, au bout d'une pièce qui arrive le long de `inAxis`. */
  function headB(name, Q, inAxis, q, under, axis) {
    const e = elbow(Q, inAxis, axis);
    joint(under.kind || 'Joint-A sur tube', e.lower, 'plug', under.piece, under.id || 'end_b');
    setTag(`head:${name}`, headPage(name));
    const head = add('hub-b', along(Q.clone().addScaledVector(axis, JA), axis, q.t), { name });
    joint('tête Track-B sur Joint-A', head, 'socket', e.upper, 'plug');
    HEADS[name] = { kind: 'b', head, q, a: axis.clone(), roll: deg(axis.angleTo(q.n)) };
  }
  function headC(name, end, piece, axis, q) {
    setTag(`head:${name}`, headPage(name));
    const head = add('hub-c', along(end, axis, q.t), { name });
    joint('tête Track-C sur tube', head, 'plug', piece, 'end_b');
    HEADS[name] = { kind: 'c', head, q, a: axis.clone(), roll: deg(axis.angleTo(q.n)) };
  }
  /** Une jambe depuis `Q0`, dont le boulon du haut porte une tête Track-B au point `s` de la voie relevé sur la planche.
      `slack` : ce que ses tubes prennent de plus que leur longueur. */
  const reachB = (name, Q0, letters) => {
    const q = on(D.heads[name][0]), Q = q.P.clone().addScaledVector(q.n, -HEAD_B), d = Q.distanceTo(Q0);
    const slack = d - 2 * JA - lengthOf(letters);
    MISS[`${name} jambe (tube)`] = slack;
    return { q, Q, slack, a: Q.clone().sub(Q0).normalize() };
  };

  /* ===================================================================================================================
     LE LIFT
     Les segments sont ceux du modèle 3D, vissés bout à bout à la sortie du bloc : A, deux B, deux C, puis le bout du lift.
     =================================================================================================================== */

  const sweepOut = (sw, k = 1) => {
    if (!sw.bend) return M4().makeTranslation(sw.length * k, 0, 0);
    const a = rad(Math.abs(sw.bend * k)), sg = Math.sign(sw.bend);
    return M4().makeTranslation(sw.radius * Math.sin(a), sg * sw.radius * (1 - Math.cos(a)), 0).multiply(M4().makeRotationZ(rad(sw.bend * k)));
  };
  const LIFT = [];
  out.LIFT = LIFT;
  {
    let m = M4().makeTranslation(UNIT.out.x, UNIT.out.y, 0);
    for (const [model, given, t] of D.lift) {
      setTag('lift', t);
      const from = MODEL_BEND[model];
      // Un segment cintré sans rayon garde la longueur d'arc du modèle : le maillage est enroulé sans être comprimé.
      const sweep = given.bend && !given.radius ? { ...given, radius: rad(Math.abs(from[0])) * from[1] / rad(Math.abs(given.bend)) } : given;
      const changed = sweep.bend && (Math.abs(sweep.bend - from[0]) > 1e-6 || Math.abs(sweep.radius - from[1]) > 1e-6);
      const piece = add(model, m, { sweep, ...(changed ? { bend: { from, to: [sweep.bend, sweep.radius], ends: 6 } } : {}) });
      piece.out = m.clone().multiply(sweepOut(sweep));
      LIFT.push(piece);
      m = piece.out;
    }
  }
  const liftOut = LIFT[LIFT.length - 1].out;
  out.liftEnd = { P: V().setFromMatrixPosition(liftOut), t: V(1, 0, 0).transformDirection(liftOut), n: V(0, 1, 0).transformDirection(liftOut) };
  PATH = track(D.voie, out.liftEnd, { P: UNIT.in.clone(), t: V(1, 0, 0), n: Y.clone() });
  /* Le segment de freinage est un peu plus bas que sur le tracé : la voie y descend en douceur, 90 mm avant et après. */
  for (const q of PATH) {
    const u = Math.min(1, Math.max(0, D.brake - q.s, q.s - D.brake - 203) / 90);
    q.P.y += D.brakeUp * (1 - u * u * (3 - 2 * u));
  }
  Object.assign(out, { PATH, on });
  /* Le tour complet des rails passe aussi sur le bloc et sur le lift. */
  const LIFTPATH = (out.LIFTPATH = []);
  {
    const push = (m) => LIFTPATH.push({ P: V().setFromMatrixPosition(m), n: V(0, 1, 0).transformDirection(m) });
    for (let x = UNIT.in.x; x < UNIT.out.x - 0.01; x += STEP) push(M4().makeTranslation(x, UNIT.in.y, 0));
    for (const piece of LIFT) {
      const sw = piece.sweep, len = sw.bend ? rad(Math.abs(sw.bend)) * sw.radius : sw.length, n = Math.max(1, Math.round(len / STEP));
      for (let i = 0; i < n; i++) push(piece.m.clone().multiply(sweepOut(sw, i / n)));
    }
    push(liftOut);
  }

  if (stage === 'base') {
    for (const name of Object.keys(D.feet)) foot(name);
    return Object.assign(out, { boltOn, floorOf });
  }

  /* ===================================================================================================================
     CHAPITRE 2 : LES DEUX CHEVALETS DU LIFT
     Chacun porte le lift par une barre (un Support-A, un Joint-A à chaque bout, le Joint-D au milieu). Les jambes ont une
     longueur fixe : le Joint-D glisse sous le lift jusqu'à ce qu'elles arrivent juste.
     =================================================================================================================== */

  /** Le dessous du lift : à `u` mm de l'entrée du segment `i`, le long de son arc. */
  const bellyAt = (i, u) => {
    const piece = LIFT[i], sw = piece.sweep, full = sw.bend ? rad(Math.abs(sw.bend)) * sw.radius : sw.length;
    const m = piece.m.clone().multiply(sweepOut(sw, u / full)), n = V(0, 1, 0).transformDirection(m);
    return { P: V().setFromMatrixPosition(m).addScaledVector(n, -BELLY), n, piece };
  };
  const BELLY = 18.8;
  function trestle(name, { crown: [i, u0], slack = 0 }, [a, b], letters, pages, crownPage, bar0 = 'a') {
    const reach = -snapOf('joint-d', 'cradle').elements[13] * -1, half = LENGTH[bar0] / 2 + JA, span = 2 * JA + lengthOf(letters) + slack;
    const crown = (u) => { const B = bellyAt(i, u); return { ...B, C: B.P.clone().addScaledVector(B.n, -reach) }; };
    const Qa = boltOn(a), full = LIFT[i].sweep.bend ? rad(Math.abs(LIFT[i].sweep.bend)) * LIFT[i].sweep.radius : LIFT[i].sweep.length;
    const best = solve((u) => crown(u).C.add(V(0, 0, half)).distanceTo(Qa) - span, 3, full - 3, u0, 0.5), B = crown(best.x);
    MISS[`${name} jambes`] = best.miss;
    MISS[`${name} (tube)`] = slack;
    const T = { u: best.x, B, C: B.C, legs: {}, P: {} };
    foot(a); foot(b);
    setTag(`sup:${name}`, crownPage);
    const bar = tube(bar0, B.C.clone().add(V(0, 0, -LENGTH[bar0] / 2)), V(0, 0, 1));
    const saddle = add('joint-d', oriented(B.C, V(0, 0, 1), V(0, 0, 1), Y, B.n));
    joint('Joint-D sur tube', saddle, 'clamp', bar.piece, 'axis');
    JOINTS.push({ kind: 'Joint-D sous le lift', A: saddle, a: 'cradle', at: B.P, axis: B.n });
    for (const [nm, sz] of [[a, 1], [b, -1]]) {
      const P = B.C.clone().add(V(0, 0, sz * half)), Q = footing(nm).Q;
      setTag(`sup:${name}`, pages[0]);
      const L = leg(nm, letters, P.clone().sub(Q).normalize(), P.distanceTo(Q) - 2 * JA - lengthOf(letters), pages.slice(1));
      setTag(`sup:${name}`, crownPage);
      const e = elbow(P, L.a, V(0, 0, -sz));
      joint('Joint-A sur tube', e.lower, 'plug', L.last, 'end_b');
      joint('Joint-A sur tube', e.upper, 'plug', bar.piece, sz < 0 ? 'end_a' : 'end_b');
      T.legs[nm] = L;
      T.P[nm] = P;
    }
    return (out[name] = T);
  }
  /** Une traverse entre les deux jambes d'un chevalet, et le tube qu'un Joint-E y tient : il porte une tête de la voie. */
  function rung(name, T, [a, b], letter, stub, t, k0) {
    const A = T.legs[a], B = T.legs[b], span = 2 * JA + LENGTH[letter];
    const pair = (k) => { const KA = A.Q.clone().addScaledVector(A.a, k), KB = B.Q.clone().addScaledVector(B.a, k); return [collarAt(A, k, KB), collarAt(B, k, KA)]; };
    if (PLUS) k0 = solve((k) => { const [x, y] = pair(k); return x.pivot.distanceTo(y.pivot) - span; }, 20, A.length - 6, k0, 1).x; // la traverse se pose là où elle arrive juste
    const [ca, cb] = pair(k0), wide = ca.pivot.distanceTo(cb.pivot) - span;
    MISS[`${name} traverse (tube)`] = wide;
    setTag(`sup:${name}`, t);
    const d = cb.pivot.clone().sub(ca.pivot).normalize();
    const ja = onCollar(ca, collar(A, ca), d, A), bar = tube(letter, ca.pivot.clone().addScaledVector(d, JA), d, LENGTH[letter] + wide);
    joint('Joint-A sur tube', ja, 'plug', bar.piece, 'end_a');
    joint('Joint-A sur tube', onCollar(cb, collar(B, cb), d.clone().negate(), B), 'plug', bar.piece, 'end_b');
    if (!stub) return;
    let K = ca.pivot.clone().lerp(cb.pivot, 0.5), q = facing(K, D.heads[name][0]);
    for (let i = 0; i < 6; i++) { K = ca.pivot.clone().addScaledVector(d, q.spine.clone().sub(ca.pivot).dot(d)); q = facing(K, D.heads[name][0]); } // le Joint-E glisse jusqu'en face de la voie
    const slack = q.d - JE - LENGTH[stub] - TOP_C;
    MISS[`${name} (tube)`] = slack;
    const je = sleeve({ a: d, host: bar.piece }, K, 0, q.a);
    const end = tube(stub, K.clone().addScaledVector(q.a, JE), q.a, LENGTH[stub] + slack);
    joint('Joint-E sur tube, téton', je, 'plug', end.piece, 'end_a');
    headC(name, end, end.piece, q.a, q);
  }
  /** Un tube debout qui porte une tête : Track-B sur une articulation, ou Track-C plantée dans le tube. */
  function upright(name, where, kind, t, fundPage) {
    const f = floorOf(where).P;
    if (kind === 'c') {
      const q = facing(f, D.heads[name][0]), h = q.spine.y - f.y - TOP_C;
      MISS[`${name} (tube)`] = h - LENGTH.a;
      MISS[`${name} à côté`] = Math.hypot(q.spine.x - f.x, q.spine.z - f.z);
      const p = post(where, t, fundPage, h);
      return headC(name, p.top, p.piece, Y.clone(), q);
    }
    const Qh = (h) => f.clone().add(V(0, h + JA, 0)), best = solve((h) => facing(Qh(h), D.heads[name][0]).d - (HEAD_B - SPINE), 12, 34, LENGTH.a, 0.5), q = facing(Qh(best.x), D.heads[name][0]);
    MISS[`${name} (tube)`] = best.miss || best.x - LENGTH.a;
    const p = post(where, t, fundPage, best.x);
    setTag(`sup:${name}`, t);
    return headB(name, Qh(best.x), Y, q, { piece: p.piece }, q.a);
  }

  const S = D.supports;
  trestle('T1', S.T1, ['T1a', 'T1b'], 'c', [11], 11);
  for (const n of ['T2c', 'T2d']) foot(n);
  if (PLUS) for (const t of PLUS.trestles) {
    trestle(t.name, S[t.name], t.feet, t.legs, [t.page], t.page, t.bar);
    rung(`${t.name} plain`, out[t.name], t.feet, t.rung, null, t.page, 100);
  }
  trestle('T2', S.T2, ['T2a', 'T2b'], PLUS ? PLUS.crest : 'edb', [13, 13, 14, 14, 14], 14);
  setTag('sup:T2', 13);
  /** Où serrer le collier d'une jambe de force pour que ses tubes arrivent juste. */
  const fit = (L, on, letters, k0) => (PLUS ? solve((k) => { const Q = footing(on).Q; return collarAt(L, k, Q).pivot.distanceTo(Q) - 2 * JA - lengthOf(letters); }, L.from + 6, L.from + L.length - 6, k0, 0.5).x : k0);
  brace('T2 +Z', out.T2.legs.T2a, 'T2c', 'dc', fit(out.T2.legs.T2a, 'T2c', 'dc', S.T2.k));
  brace('T2 -Z', out.T2.legs.T2b, 'T2d', 'dc', fit(out.T2.legs.T2b, 'T2d', 'dc', S.T2.k));
  rung('U1', out.T2, ['T2a', 'T2b'], 'b', 'a', 14, S.T2.high);
  rung('U2', out.T2, ['T2a', 'T2b'], 'd', 'b', 13, S.T2.low);
  upright('U3', 'M4:2', 'b', 13);

  if (PLUS) PLUS.supports({ foot, post, upright, leg, footing, reachB, headB, brace, fit, facing, setTag, D });

  /* ===================================================================================================================
     CHAPITRE 3 : L'IMMELMANN
     =================================================================================================================== */

  /** Une jambe droite et sa jambe de force, une tête Track-B au bout. */
  function braced(name, base, letters, support, t) {
    setTag(`sup:${name}`, t);
    const r = reachB(name, footing(base).Q, letters);
    const L = leg(base, letters, r.a, r.slack);
    if (support) brace(name, L, ...support);
    setTag(`sup:${name}`, t);
    headB(name, r.Q, r.a, r.q, { piece: L.last }, r.q.n);
    return L;
  }
  foot('I1');
  post('N1:0', 17);
  braced('I1', 'I1', 'cb', ['N1:0', 'cb', S.I1.k], 17);
  upright('I2', 'N2:1', 'c', 17);
  {
    /* Le grand support au bout : une jambe D + C, un genou, un Support-B jusqu'à la tête. Le genou est là où la planche le
       montre ; les longueurs des tubes et la voie font le reste. */
    foot('I3a'); foot('I3b'); foot('I4');
    setTag('sup:I3', 17);
    const Q0 = footing('I3b').Q, l1 = 2 * JA + lengthOf('dc'), [az, tilt] = S.I3.leg;
    const a = Y.clone().multiplyScalar(Math.cos(rad(tilt))).addScaledVector(dir(az), Math.sin(rad(tilt)));
    const knee = Q0.clone().addScaledVector(a, l1), r = reachB('I3', knee, 'b');
    const low = leg('I3b', 'dc', a), e = elbow(knee, a, r.a);
    joint('Joint-A sur tube', e.lower, 'plug', low.last, 'end_b');
    const up = { ...run('b', knee.clone().addScaledVector(r.a, JA), r.a, r.slack), a: r.a, Q: knee, from: JA };
    joint('Joint-A sur tube', e.upper, 'plug', up.tubes[0], 'end_a');
    brace('I3 arrière', up, 'I3a', 'dd', S.I3.k);
    const side = brace('I3 côté', low, 'I4', 'd', S.I3.k2);
    /* Le Support-A articulé sur la jambe de côté. */
    const s0 = D.heads.I4[0], want = JA + LENGTH.a + TOP_C;
    const best = solve((k) => { let c = collarAt(side, k, on(s0).spine), q; for (let i = 0; i < 4; i++) { q = facing(c.pivot, s0); c = collarAt(side, k, q.spine); } return c.pivot.distanceTo(q.spine) - want; }, side.from + 6, side.from + side.length - 6, S.I4.k, 0.5);
    let c = collarAt(side, best.x, on(s0).spine), q;
    for (let i = 0; i < 4; i++) { q = facing(c.pivot, s0); c = collarAt(side, best.x, q.spine); }
    q = facing(c.pivot, s0);
    MISS['I4 bout'] = q.d - want;
    setTag('sup:I4', 17);
    const j = onCollar(c, collar(side, c), q.a, side), end = tube('a', c.pivot.clone().addScaledVector(q.a, JA), q.a, LENGTH.a + q.d - want);
    joint('Joint-A sur tube', j, 'plug', end.piece, 'end_a');
    headC('I4', end, end.piece, q.a, q);
    out.info ||= {}; Object.assign(out.info, { knee, side, I4k: best.x });
    setTag('sup:I3', 17);
    headB('I3', r.Q, r.a, r.q, { piece: up.last }, r.q.n);
  }

  /* ===================================================================================================================
     CHAPITRES 4 ET 5 : LE CORKSCREW ET L'HÉLICE
     =================================================================================================================== */

  /** Une jambe sur un pied, tenue par une contrefiche d'équerre. */
  function squared(name, base, letter, where, other, kind, t) {
    foot(base);
    post(where, t);
    setTag(`sup:${name}`, t);
    const Q = footing(base).Q, s0 = D.heads[name][0];
    let L;
    if (kind === 'b') {
      const r = reachB(name, Q, letter);
      L = leg(base, letter, r.a, r.slack);
      strut(name, L, where, other);
      headB(name, r.Q, r.a, r.q, { piece: L.last }, r.q.n);
    } else {
      const q = facing(Q, s0), a = q.a, slack = q.d - JA - LENGTH[letter] - TOP_C;
      MISS[`${name} (tube)`] = slack;
      L = leg(base, letter, a, slack);
      strut(name, L, where, other);
      headC(name, L.end, L.last, a, q);
    }
    return L;
  }
  upright('Q1', 'P2:0', 'b', 21);
  squared('Q2', 'Q2', 'd', 'P3:0', 'c', 'b', 21);
  post('P4:0', 21);
  const L3 = braced('Q3', 'P4:0', 'c', null, 21);
  {
    /* Le tube B du Joint-E, à angle droit de la jambe, jusqu'à l'articulation posée sur l'hélice (planche 23). */
    post(D.supports.Q3.on, 23);
    const Q = footing(S.Q3.on).Q, k = Q.clone().sub(L3.Q).dot(L3.a), K = L3.Q.clone().addScaledVector(L3.a, k), e = Q.clone().sub(K), slack = e.length() - JE - JA - LENGTH.b;
    MISS['Q3 équerre (tube)'] = slack;
    e.normalize();
    setTag('sup:Q3', 21);
    const je = sleeve(L3, K, k, e), end = tube('b', K.clone().addScaledVector(e, JE), e, LENGTH.b + slack);
    joint('Joint-E sur tube, téton', je, 'plug', end.piece, 'end_a');
    setTag('sup:Q3', 23);
    const b = elbow(Q, Y, e.clone().negate());
    joint('Joint-A sur tube', b.lower, 'plug', posts[S.Q3.on].piece, 'end_b');
    joint('Joint-A sur tube', b.upper, 'plug', end.piece, 'end_b');
  }
  squared('Q4', 'Q4', 'd', 'P5:0', 'c', 'b', 21);
  /* Le support posé sur la dernière Platform-A du corkscrew est sur toutes les planches à partir de la page 23, mais le
     manuel ne le monte nulle part et ne le compte pas : il est posé ici avec les têtes, hors liste (sauf sa tête). */
  {
    const from = pieces.length;
    squared('Q5', 'Q5', S.Q5.tubes[0], 'P6:0', S.Q5.tubes[1], 'c', 23);
    for (const p of pieces.slice(from)) if (p.model !== 'hub-c') p.free = true;
  }
  /* L'hélice : quatre pieds, un Support-B chacun, une tête Track-C au bout. Le pied pivote pour que la tête arrive juste. */
  for (const name of ['H1', 'H2', 'H3', 'H4']) {
    const g = D.feet[name][4], s0 = D.heads[name][0], want = JA + LENGTH.b + TOP_C;
    const best = S.helix.swivel ? solve((sw) => facing(boltOn(name, sw), s0).d - want, g - 12, g + 12, g, 0.5) : { x: g };
    foot(name, best.x);
    const Q = footing(name).Q, q = facing(Q, s0), slack = q.d - want;
    MISS[`${name} (tube)`] = slack;
    setTag(`sup:${name}`, 23);
    const L = leg(name, 'b', q.a, slack);
    headC(name, L.end, L.last, q.a, q);
  }

  /* ===================================================================================================================
     CHAPITRES 6 ET 7 : LE FREINAGE ET LA COURBE FINALE
     =================================================================================================================== */

  foot('S');
  post('K2:0', 26);
  braced('S', 'S', 'd', ['K2:0', 'c', S.S.k], 26);
  {
    const q = on(D.brake), q2 = on(D.brake + 203), t = q2.P.clone().sub(q.P).normalize();
    setTag('brake', 27);
    // Le segment est le même par ses deux bouts, sauf les perçages des consoles, d'un seul côté. Il se pose avec ce côté à
    // droite du train, à l'extérieur de la courbe : un demi-tour autour de son milieu. `brakeFrame` : le sens de la marche.
    const frame = (out.brakeFrame = onTrack(q.P, t, q.n));
    const run203 = add('brake-run', frame.clone().multiply(M4().makeTranslation(203, 0, 0)).multiply(M4().makeRotationY(Math.PI)));
    out.brake = run203;
    out.brakeEnds = [q, q2];
    MISS['freinage à côté de la voie'] = Math.max(V(203, 0, 0).applyMatrix4(frame).distanceTo(q2.P), V(101, 0, 0).applyMatrix4(frame).distanceTo(on(D.brake + 101).P));
    for (const [name, id, letters] of [['B1', 'tube_r2', 'ba'], ['B2', 'tube_l2', 'ba'], ['B3', 'tube_r1', 'b'], ['B4', 'tube_l1', 'b']]) {
      const socket = at(run203, id), P0 = V().setFromMatrixPosition(socket), o = V(0, 1, 0).transformDirection(socket), P = P0.clone().addScaledVector(o, JA);
      const span = 2 * JA + lengthOf(letters);
      foot(name);
      const Q = footing(name).Q, slack = Q.distanceTo(P) - span;
      MISS[`${name} (tube)`] = slack;
      setTag(`sup:${name}`, 26);
      const L = leg(name, letters, P.clone().sub(Q).normalize(), slack), e = elbow(P, L.a, o.clone().negate());
      joint('Joint-A sur tube', e.lower, 'plug', L.last, 'end_b');
      joint('Joint-A dans le segment de freinage', e.upper, 'plug', run203, id);
    }
  }
  upright('F1', D.supports.F1.on, 'b', 28);
  upright('F2', D.supports.F2.on, 'b', 28);
  upright('F3', D.supports.F3.on, 'c', 28);

  Object.assign(out, { add, at, posOf, mate, joint, setTag, floorOf, boltOn });
  return out;
}
/* =====================================================================================================================
   LE CIRCUIT ENTIER
   Les clips et la spine (chapitre 8), les traverses et le Track-Bridge (chapitre 10), la passerelle du freinage
   (chapitre 11), les rails (chapitre 12), la chaîne (chapitre 13), et l'extension, la passerelle du lift (chapitre 14).
   ===================================================================================================================== */

/* La patte de raccord au bout de chaque segment du lift, comme sur le Starter Kit : voir build-starter.mjs. */
const LAP = { x: 2.4, y: -11.2, z: 6, unitZ: 6.1, screws: [-1.92, 1.92] };
const CHAIN = { pitch: 5.9, up: -3.4, down: -13.9 };
const BRAKE = 203, BRIDGE = 19.8; // longueurs du segment de freinage et du Track-Bridge
/* Une console de passerelle : deux vis dans la semelle, contre la paroi, deux sous le plateau. Un lien : deux vis. */
const BRACKET = { x: 3.8, wall: -1.4, deck: [13.2, -15.8] };
const LINK = { x: 2.2, top: 1.8, y: 5.3, z: -16.5 };

/** Les rails et leur dévers suivent les clips : une tête un peu tournée par rapport au tracé NoLimits tourne la voie autour
    de la spine, qui ne bouge pas. Entre deux têtes, la correction passe de l'une à l'autre en douceur. */
function bank(PATH, HEADS, still) {
  const at = still.map((s) => ({ s, a: 0 }));
  for (const [name, h] of Object.entries(HEADS)) { const { n, t, s } = h.q; at.push({ name, s, a: Math.atan2(n.clone().cross(h.a).dot(t), n.dot(h.a)) }); }
  at.sort((x, y) => x.s - y.s);
  for (const q of PATH) {
    const s = q.s;
    let k = at.findIndex((x) => x.s >= s);
    if (k < 0) k = at.length - 1;
    const b = at[k], a = at[Math.max(0, k - 1)], u = b.s > a.s ? Math.min(1, Math.max(0, (s - a.s) / (b.s - a.s))) : 1, turn = a.a + (b.a - a.a) * u * u * (3 - 2 * u);
    if (!turn) continue;
    const spine = q.P.clone().addScaledVector(q.n, -SPINE);
    q.n.applyAxisAngle(q.t, turn).normalize();
    q.P.copy(spine).addScaledVector(q.n, SPINE);
  }
  PATH.forEach((q, i) => {
    q.t = i && i < PATH.length - 1 ? PATH[i + 1].P.clone().sub(PATH[i - 1].P).normalize() : q.t;
    q.n.addScaledVector(q.t, -q.n.dot(q.t)).normalize();
  });
  /* Un tube planté dans le trou d'une plateforme ne se règle pas : la voie se décale un peu pour passer sur sa tête. */
  for (const h of Object.values(HEADS)) {
    const seat = V(0, HUB + CLIP - SPINE, 0).applyMatrix4(h.head.m), i0 = PATH.reduce((x, q, i) => (Math.abs(q.s - h.q.s) < Math.abs(PATH[x].s - h.q.s) ? i : x), 0), q0 = PATH[i0];
    const d = seat.sub(q0.P.clone().addScaledVector(q0.n, -SPINE));
    d.addScaledVector(q0.t, -d.dot(q0.t));
    if (d.length() < 0.02) continue;
    if (process.env.PULLS) console.log('tête', Object.keys(HEADS).find((k) => HEADS[k] === h), h.q.s.toFixed(0), d.toArray().map((x) => x.toFixed(2)).join(' '));
    for (const q of PATH) { const u = Math.min(1, Math.abs(q.s - h.q.s) / 70); if (u < 1) q.P.addScaledVector(d, (1 - u * u) ** 3); }
  }
  return Math.max(...at.map((x) => Math.abs(deg(x.a))));
}
/** Une pièce droite et rigide (Track-Bridge, segment de freinage) : la voie y passe droite, de l'indice `a` à l'indice `b`,
    puis rejoint le tracé par la courbe la plus souple, en `reach` points de chaque côté, sans bouger aux clips `hold`. */
function straighten(PATH, from, to, holds, reach = 26) {
  const old = PATH.map((q) => q.P.toArray()), a = from - 1, b = to + 1, first = Math.max(4, a - reach), last = Math.min(PATH.length - 5, b + reach);
  const free = [], at = new Map();
  for (let i = first; i <= last; i++) if ((i < a || i > b) && !holds.some((h) => Math.abs(i - h) < 1)) { at.set(i, [[free.length, 1]]); free.push(i); }
  const m = free.length + 2;
  for (let i = a; i <= b; i++) { const f = (i - a) / (b - a); at.set(i, [[m - 2, 1 - f], [m - 1, f]]); }
  const rows = [];
  for (let i = first - 3; i <= last; i++) { // la courbure varie le moins possible : moindres carrés sur la différence troisième
    const row = new Array(m).fill(0), rest = [0, 0, 0];
    [-1, 3, -3, 1].forEach((c, k) => { if (at.has(i + k)) for (const [u, w] of at.get(i + k)) row[u] += c * w; else old[i + k].forEach((v, d) => { rest[d] -= c * v; }); });
    rows.push([row, rest]);
  }
  const N = Array.from({ length: m }, (_, r) => [...Array.from({ length: m }, (_, c) => rows.reduce((x, [row]) => x + row[r] * row[c], 0)), ...[0, 1, 2].map((d) => rows.reduce((x, [row, rest]) => x + row[r] * rest[d], 0))]);
  for (let c = 0; c < m; c++) {
    let pivot = c;
    for (let r = c + 1; r < m; r++) if (Math.abs(N[r][c]) > Math.abs(N[pivot][c])) pivot = r;
    [N[c], N[pivot]] = [N[pivot], N[c]];
    for (let r = 0; r < m; r++) if (r !== c) { const k = N[r][c] / N[c][c]; if (k) for (let x = c; x < m + 3; x++) N[r][x] -= k * N[c][x]; }
  }
  const found = (u) => V(...[0, 1, 2].map((d) => N[u][m + d] / N[u][u]));
  let moved = 0;
  for (const [i, terms] of at) {
    PATH[i].P.set(0, 0, 0);
    for (const [u, w] of terms) PATH[i].P.addScaledVector(found(u), w);
    moved = Math.max(moved, PATH[i].P.distanceTo(V(...old[i])));
  }
  const flat = PATH[Math.round((a + b) / 2)].n.clone();
  for (let i = first; i <= last; i++) {
    const q = PATH[i], stop0 = Math.max(first, ...holds.filter((h) => h < a)), stop1 = Math.min(last, ...holds.filter((h) => h > b));
    const x = Math.min(1, Math.max(0, i < a ? (a - i) / (a - stop0 || 1) : i > b ? (i - b) / (stop1 - b || 1) : 0));
    q.t = PATH[i + 1].P.clone().sub(PATH[i - 1].P).normalize();
    q.n.lerp(flat, 1 - x * x * (3 - 2 * x));
    q.n.addScaledVector(q.t, -q.n.dot(q.t)).normalize();
  }
  return moved;
}
/** Le même enroulement que `rebend` dans assets/js/scene.js, sur un point. */
function rebent(p, { from: [a0, r0], to: [a1, r1], ends }) {
  const up = Math.sign(a0), l0 = rad(Math.abs(a0)) * r0, l1 = rad(Math.abs(a1)) * r1;
  const s = Math.atan2(p.x, r0 - up * p.y) * r0, height = up * (r0 - Math.hypot(p.x, r0 - up * p.y));
  const turned = (s < ends ? s : s > l0 - ends ? l1 - (l0 - s) : ends + ((s - ends) * (l1 - 2 * ends)) / (l0 - 2 * ends)) / r1, reach = r1 - up * height;
  return V(reach * Math.sin(turned), up * (r1 - reach * Math.cos(turned)), p.z);
}
/** Une accroche d'un segment du lift, recintrée comme lui. */
function bentSnap(piece, id) {
  const m = snapOf(piece.model, id).clone();
  if (piece.bend) {
    const P = V().setFromMatrixPosition(m), Q = rebent(P, piece.bend), d = rebent(P.clone().add(V(0.5, 0, 0)), piece.bend).sub(rebent(P.clone().add(V(-0.5, 0, 0)), piece.bend));
    m.premultiply(M4().makeRotationZ(Math.atan2(d.y, d.x))).setPosition(Q);
  }
  return piece.m.clone().multiply(m);
}

export function build(over = {}) {
  const A = assemble(over, 'supports');
  const { add, joint, mate, setTag, HEADS, LIFT, LIFTPATH, PATH, UNIT, D, pieces, JOINTS } = A;
  const LENGTH_ALL = PATH[PATH.length - 1].s, S0 = LENGTH_ALL / (PATH.length - 1), index = (s) => Math.round(s / S0);
  const brake = [index(D.brake), index(D.brake + BRAKE)], end = PATH.length - 1;
  const order = Object.keys(HEADS).sort((a, b) => HEADS[a].q.s - HEADS[b].q.s);
  const rolled = bank(PATH, HEADS, [0, D.brake, D.brake + BRAKE, LENGTH_ALL]);
  const F3 = index(HEADS.F3.q.s), bridgeIndex = F3 + Math.round(D.bridge / S0);
  const moved = straighten(PATH, bridgeIndex, bridgeIndex + Math.ceil(BRIDGE / S0), [F3]);
  {
    // Le segment de freinage est droit : la voie y passe exactement sur son axe.
    const X = V(1, 0, 0).transformDirection(A.brakeFrame), N = V(0, 1, 0).transformDirection(A.brakeFrame), O = V().setFromMatrixPosition(A.brakeFrame);
    let off = 0;
    for (let i = brake[0]; i <= brake[1]; i++) { const q = PATH[i], P = O.clone().addScaledVector(X, q.P.clone().sub(O).dot(X)); off = Math.max(off, P.distanceTo(q.P)); q.P.copy(P); q.t.copy(X); q.n.copy(N); }
    say(`voie : dévers corrigé de ${rolled.toFixed(1)}° au plus aux têtes, déplacée de ${moved.toFixed(2)} mm autour du Track-Bridge et de ${off.toFixed(2)} mm dans le segment de freinage`);
  }

  /* Un clip sur chaque tête : planches 30 (les huit premiers), 31 (neuf) et 33 (trois). */
  const mountAt = [];
  order.forEach((name, i) => {
    const k = HEADS[name];
    setTag('mounts', i < 8 ? 30 : i < 17 ? 31 : 33);
    k.clip = add('tie-mount', mate('tie-mount', 'foot', k.head, 'face'), { name });
    joint('clip sur tête', k.clip, 'foot', k.head, 'face');
    joint('spine dans le clip', k.clip, 'spine', null, 'spine');
    joint('rails sur le clip', k.clip, 'track', null, 'rails');
    mountAt.push(index(k.q.s));
  });
  /* La spine est en deux morceaux : du lift au segment de freinage, puis du segment au bloc. */
  setTag('spine', 30);
  add('spine', M4(), { part: 'legacy-rails-spine', label: 'Spine' });
  const SPINES = [[0, brake[0] + Math.round(D.spineIn / S0)], [brake[1] - Math.round(D.spineIn / S0), end]];

  /* Les traverses, à pas régulier entre deux clips ou deux pièces rigides. Le pas est celui qui pose le compte du sachet. */
  /* Le Track-Bridge Up-curved de la Length Expansion : là où la voie a déjà sa courbure, dans un creux du tronçon ajouté. */
  const second = [];
  if (D.plus) {
    const [, out1] = ['track_in', 'track_out'].map((id) => V().setFromMatrixPosition(snapOf('bridge-up', id))), R = (out1.x ** 2 + out1.y ** 2) / (2 * out1.y);
    let best = [1e9, 0];
    for (let i = index(D.plus.splice[0]); i < index(D.plus.splice[1]); i++) {
      if (mountAt.some((k) => k > i - 12 && k < i + 22)) continue;
      const inv = onTrack(PATH[i].P, PATH[i].t, PATH[i].n).invert();
      let off = 0;
      for (let k = 0; k * S0 <= BRIDGE; k++) for (const z of [-9, 9]) { const p = PATH[i + k].P.clone().addScaledVector(PATH[i + k].t.clone().cross(PATH[i + k].n), z).applyMatrix4(inv); off = Math.max(off, Math.hypot(p.y - (R - Math.sqrt(R * R - p.x * p.x)), p.z - z)); }
      if (off < best[0]) best = [off, i];
    }
    A.MISS['Track-Bridge Up-curved à côté de la voie'] = best[0];
    A.bridgeUp = PATH[best[1]];
    second.push([best[1] * S0, best[1] * S0 + BRIDGE]);
  }
  const lay = (pitch) => {
    const out = [], bridge = [bridgeIndex * S0, bridgeIndex * S0 + BRIDGE];
    const stops = [[-pitch * 0.45, 0], ...mountAt.map((i) => [i * S0, i * S0]), bridge, ...second, [D.brake, D.brake + BRAKE], [LENGTH_ALL - 2, LENGTH_ALL]].sort((a, b) => a[0] - b[0]);
    const soft = (k) => (stops[k] === bridge || second.includes(stops[k]) || k === 0 || k === stops.length - 1 || stops[k][1] - stops[k][0] > 100 ? 0.55 : 1); // le vide laissé au bord d'une pièce rigide
    for (let k = 0; k + 1 < stops.length; k++) {
      const a = stops[k][1], b = stops[k + 1][0], g0 = soft(k), g1 = soft(k + 1), n = Math.round((b - a) / pitch - g0 - g1) + 1;
      if (n < 1) continue;
      const step = (b - a) / (n - 1 + g0 + g1);
      for (let j = 0; j < n; j++) out.push(a + step * (g0 + j));
    }
    return out;
  };
  let TIE_PITCH = 0, ties = [];
  for (let p = 8; p < 14; p += 0.002) { const t = lay(p); if (t.length === D.ties) { TIE_PITCH = p; ties = t; break; } }
  if (!ties.length) throw new Error(`aucun pas ne pose ${D.ties} traverses`);
  const place = (s) => { const x = Math.min(end - 0.001, s / S0), i = Math.floor(x), f = x - i, a = PATH[i], b = PATH[i + 1]; return onTrack(a.P.clone().lerp(b.P, f), a.t.clone().lerp(b.t, f).normalize(), a.n.clone().lerp(b.n, f).normalize()); };
  const cutTies = HEADS.Q1.q.s - 4, groups = [[34, ties.filter((s) => s < cutTies)], [35, ties.filter((s) => s >= cutTies && s < D.brake)], [36, ties.filter((s) => s > D.brake)]];
  for (const [t, list] of groups) {
    setTag('ties', t);
    if (t === 34) A.lastTie = add('tie', place(list.pop()));
    add('tie', M4(), { instances: list.map(place), qty: list.length });
  }
  if (A.bridgeUp) { setTag('splice', 61); add('bridge-up', onTrack(A.bridgeUp.P, A.bridgeUp.t, A.bridgeUp.n)); setTag('ties', 36); }
  A.bridge = add('bridge-straight', onTrack(PATH[bridgeIndex].P, PATH[bridgeIndex].t, PATH[bridgeIndex].n));

  /* Les vis du lift : deux de chaque côté à chaque raccord ; celles du premier se posent avec le segment du bas (planche 11). */
  {
    const seams = [LIFT[0].m, ...LIFT.slice(0, -1).map((piece) => piece.out)], all = [];
    seams.forEach((m, i) => {
      const screws = [];
      for (const side of [-1, 1]) for (const dy of LAP.screws) screws.push(along(V(LAP.x, LAP.y + dy, side * (i ? LAP.z : LAP.unitZ)).applyMatrix4(m), V(0, 0, side).transformDirection(m)));
      all.push(...screws);
      setTag('screws', i ? 15 : 11);
      add('screw-m2x4', M4(), { instances: screws, qty: 4, seam: i });
    });
    A.screws = all;
  }

  /* Les passerelles : tablier et garde-corps ont le même repère que le segment qu'ils longent. */
  const walks = (A.walks = []);
  function walk(host, deckModel, railModel, t, name) {
    setTag('deck', t);
    const extra = { free: true, ...(host.bend ? { bend: host.bend } : {}), walk: name };
    const deck = add(deckModel, host.m, extra);
    setTag('railing', t);
    const rail = add(railModel, host.m, extra);
    const consoles = Object.keys(MODELS[host.model].snaps).filter((id) => id.startsWith('bracket_')).map((id) => {
      setTag('bracket', t);
      const m = bentSnap(host, id).multiply(FLIP).multiply(M4().makeRotationY(D.bracketTurn * Math.PI)).multiply(snapOf('catwalk-bracket', 'mount').clone().invert());
      const piece = add('catwalk-bracket', m, { walk: name });
      const to = (x, y, z, d) => along(V(x, y, z).applyMatrix4(m), V(...d).transformDirection(m));
      piece.wall = [-1, 1].map((x) => to(x * BRACKET.x, 0, BRACKET.wall, [0, 0, -1]));
      piece.under = [-1, 1].map((x) => to(x * BRACKET.x, ...BRACKET.deck, [0, -1, 0]));
      setTag('wall-screws', t);
      add('screw-m2x5', M4(), { instances: piece.wall, qty: 2, walk: name, of: piece });
      setTag('deck-screws', t);
      add('screw-m2x5', M4(), { instances: piece.under, qty: 2, walk: name, of: piece });
      return piece;
    });
    walks.push({ name, host, deck, rail, consoles, up: V(0, 1, 0).transformDirection(host.m) });
  }
  walk(A.brake, 'catwalk-brake', 'railing-brake', 37, 'brake');
  setTag('rails', 38);
  add('rail', M4(), { part: 'legacy-rails-spine', label: 'Rail', qty: 2 });

  ['low', ...LIFT.filter((p) => p.model === 'lift-straight').map(() => 'straight'), 'top-a', 'top-b'].forEach((k, i) => walk(LIFT[i], `catwalk-${k}`, `railing-${k}`, 42, `lift${i}`));
  /* Un lien à chaque joint entre deux tabliers, sur la face extérieure du longeron qui est du côté du lift. */
  A.links = LIFT.slice(0, -2).map((seg, i) => {
    const m = seg.out.clone().multiply(oriented(V(0, LINK.y, LINK.z), Y, V(0, 0, -1), V(1, 0, 0), V(1, 0, 0)));
    setTag('link', 42);
    const piece = add(i === LIFT.length - 3 ? 'catwalk-link-top' : 'catwalk-link', m, { walk: 'link' });
    piece.pins = [-1, 1].map((x) => along(V(x * LINK.x, LINK.top, 0).applyMatrix4(m), V(0, 1, 0).transformDirection(m)));
    setTag('link-screws', 42);
    add('screw-m2x4', M4(), { instances: piece.pins, qty: 2, walk: 'link', of: piece });
    return piece;
  });

  /* La chaîne. Le brin du haut court dans le canal du lift, à 3,4 mm sous l'axe des rails, du pignon du bloc jusqu'au
     dernier Lift-Segment-C ; elle y fait demi-tour et revient par le dessous, à 13,9 mm. Un maillon à crochet, puis
     quatre plats, au pas de 5,9 mm. La liste du kit (data/sets/chain.json) donne le nombre de maillons du sachet. */
  A.setTag('chain', 40);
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
      if (k < 0) k = run.length - 1; // au bout du brin, à un arrondi près
      if (k === 0) k = 1;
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
    chain.links = 5 * Math.round(chain.loop / chain.pitch / 5); // un crochet tous les cinq maillons, sur toute la boucle
    for (let i = 0; i < chain.links; i++) (i % 5 === 0 ? links.hook : links.flat).push(place((i * chain.loop) / chain.links));
    const listed = JSON.parse(fs.readFileSync(path.join(here, '../sets/chain.json'), 'utf8')).legacy;
    const qty = (label) => listed.find((l) => l.label === label).qty;
    add('chain-link-dog', M4(), { instances: links.hook, label: 'Chain-Link with Hook', qty: qty('Chain-Link with Hook') });
    add('chain-link', M4(), { instances: links.flat, label: 'Chain-Link Flat', qty: qty('Chain-Link Flat') });
    say(`chaîne : boucle de ${chain.loop.toFixed(1)} mm, ${chain.links} maillons dessinés (${links.hook.length} à crochet, ${links.flat.length} plats) ; la liste du kit en compte ${qty('Chain-Link with Hook') + qty('Chain-Link Flat')}`);
  }

  return { ...A, ties, TIE_PITCH, chain, SPINES, bridgeIndex, brakeIndex: brake, mountAt, order, index, TRACK_LENGTH: LENGTH_ALL };
}

/* ---------- Contrôle des emboîtements ----------
   Chaque emboîtement noté pendant le montage est mesuré sur les pièces telles qu'elles sont posées : l'écart entre les
   deux accroches (en millimètres) et le désaxage (en degrés). Au-delà de 0,3 mm ou de 2°, le script s'arrête. */
export function control(B) {
  const { JOINTS, PATH } = B;
  const world = (piece, id) => {
    if (id === 'axis') return piece.m.clone();
    const m = piece.m.clone().multiply(snapOf(piece.model, id)), letter = piece.model.match(/^support-([a-e])$/);
    if (letter && id === 'end_b') m.setPosition(V().setFromMatrixPosition(piece.m).addScaledVector(V(0, 1, 0).transformDirection(piece.m), piece.drawn || LENGTH[letter[1]]));
    return m;
  };
  const worst = new Map(), fold = (x) => Math.min(x, 180 - x), up = (m) => V(0, 1, 0).transformDirection(m);
  let failed = 0;
  for (const j of JOINTS) {
    const mA = world(j.A, j.a), pA = V().setFromMatrixPosition(mA), yA = up(mA);
    let gap, angle;
    if (j.at) { gap = pA.distanceTo(j.at); angle = fold(deg(yA.angleTo(j.axis))); } // le Joint-D sous le lift, n'importe où le long du segment
    else if (j.b === 'spine' || j.b === 'rails') {
      const k = j.b === 'spine' ? SPINE : 0, line = (q) => q.P.clone().addScaledVector(q.n, -k), i = PATH.reduce((x, q, n) => (line(q).distanceTo(pA) < line(PATH[x]).distanceTo(pA) ? n : x), 0), q = PATH[i], d = pA.clone().sub(line(q));
      gap = d.addScaledVector(q.t, -d.dot(q.t)).length();
      angle = Math.max(fold(deg(yA.angleTo(q.t))), k ? 0 : deg(up(j.A.m).angleTo(q.n)));
    } else {
      const mB = world(j.B, j.b), pB = V().setFromMatrixPosition(mB), yB = up(mB);
      if (j.hinge === 'swivel') { gap = pA.distanceTo(pB); angle = deg(up(j.A.m).angleTo(up(j.B.m))); } else if (j.b === 'axis') {
        const d = pA.clone().sub(pB);
        gap = d.addScaledVector(yB, -d.dot(yB)).length();
        angle = fold(deg(yA.angleTo(yB)));
      } else {
        gap = pA.distanceTo(pB.clone().addScaledVector(yB, j.depth));
        angle = j.hinge ? fold(deg(yA.angleTo(yB))) : deg(yA.angleTo(yB.clone().negate()));
      }
    }
    const w = worst.get(j.kind) || { n: 0, gap: 0, angle: 0, at: '' };
    if (gap > w.gap || angle > w.angle) w.at = j.A.name || j.A.tag;
    worst.set(j.kind, { ...w, n: w.n + 1, gap: Math.max(w.gap, gap), angle: Math.max(w.angle, angle) });
    if (gap > 0.3 || angle > 2) { failed++; say(`  HORS TOLÉRANCE ${j.kind} (${j.A.name || j.A.tag}) : ${gap.toFixed(2)} mm, ${angle.toFixed(2)}°`); }
  }
  const top = { gap: 0, angle: 0 };
  for (const [kind, w] of worst) { say(`  ${String(w.n).padStart(3)} × ${kind.padEnd(36)} écart ${w.gap.toFixed(3)} mm, désaxage ${w.angle.toFixed(2)}°`); top.gap = Math.max(top.gap, w.gap); top.angle = Math.max(top.angle, w.angle); }
  say(`emboîtements : ${JOINTS.length} contrôlés, pire écart ${top.gap.toFixed(3)} mm, pire désaxage ${top.angle.toFixed(2)}°`);
  return failed;
}

/* ---------- Contrôle des tubes ----------
   Chaque support arrive juste d'une articulation à l'autre : son tube est dessiné à la longueur qu'il faut. Ce qui sépare
   cette longueur de la vraie est l'écart entre le tracé et les planches ; il ne doit pas se voir. */
export function controlTubes(B) {
  const off = B.pieces.filter((p) => p.drawn && !p.free).map((p) => ({ p, d: p.drawn - LENGTH[p.model.slice(-1)] })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
  say(`tubes : ${off.length} ajustés, le plus ${off.slice(0, 6).map(({ p, d }) => `${p.tag} ${p.label} ${d > 0 ? '+' : ''}${d.toFixed(1)}`).join(', ')} mm`);
  return off.filter(({ p, d }) => Math.abs(d) > 9 || Math.abs(d) / LENGTH[p.model.slice(-1)] > 0.2).length;
}

/* ---------- Contrôle des collisions ----------
   Rien sous la table ; la voie (rails, spine) et les tubes gardent leurs distances, sauf une tête et son propre support. */
export function controlClash(B) {
  const { pieces, PATH, SPINES } = B;
  let low = 0, failed = 0;
  const seen = new Map();
  for (const p of pieces) {
    if (/^(spine|rail|chain)/.test(p.model) || p.instances) continue;
    if (!seen.has(p.model)) seen.set(p.model, vertices(p.model));
    for (const v of seen.get(p.model)) low = Math.min(low, (p.bend ? rebent(v, p.bend) : v.clone().setY(v.y * (p.sy || 1))).applyMatrix4(p.m).y);
  }
  if (low < -0.05) failed++;
  const segment = (p1, q1, p2, q2) => { // distance entre deux segments
    const d1 = q1.clone().sub(p1), d2 = q2.clone().sub(p2), r = p1.clone().sub(p2), a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r), c = d1.dot(r), b = d1.dot(d2), den = a * e - b * b, cl = (x) => Math.min(1, Math.max(0, x));
    let u = den > 1e-9 ? cl((b * f - c * e) / den) : 0, v = (b * u + f) / e;
    if (v < 0) { v = 0; u = cl(-c / a); } else if (v > 1) { v = 1; u = cl((b - c) / a); }
    return p1.clone().addScaledVector(d1, u).distanceTo(p2.clone().addScaledVector(d2, v));
  };
  const tubes = pieces.filter((p) => /^support-/.test(p.model)).map((p) => ({ p, a: V().setFromMatrixPosition(p.m), b: V(0, p.drawn || LENGTH[p.model.slice(-1)], 0).applyMatrix4(p.m), r: 6.2 }));
  const hits = [];
  tubes.forEach((x, i) => tubes.slice(i + 1).forEach((y) => {
    const d = segment(x.a, x.b, y.a, y.b) - x.r - y.r;
    if (d < -0.5 && x.p.tag !== y.p.tag && !(x.p.tag === 'post' || y.p.tag === 'post')) hits.push(`${x.p.tag}/${y.p.tag} ${d.toFixed(1)}`);
  }));
  const near = new Map();
  PATH.forEach((q, i) => { // la section de la voie : les rails et la spine
    const side = q.t.clone().cross(q.n), spine = SPINES.some(([a, b]) => i >= a && i <= b);
    for (const P of [q.P.clone().addScaledVector(side, 9), q.P.clone().addScaledVector(side, -9), ...(spine ? [q.P.clone().addScaledVector(q.n, -SPINE)] : [])]) for (const x of tubes) { const d = segment(P, P.clone().addScaledVector(q.t, 0.5), x.a, x.b) - x.r - 1.9; if (d < 0 && !(near.get(x.p.tag) <= d)) near.set(x.p.tag, d); }
  });
  for (const [tag, d] of near) hits.push(`voie/${tag} ${d.toFixed(1)}`);
  const own = PATH.reduce((best, q, i) => { for (let j = i + 40; j < PATH.length; j += 2) best = Math.min(best, q.P.distanceTo(PATH[j].P)); return best; }, 1e9);
  say(`collisions : point le plus bas ${low.toFixed(2)} mm, voie à elle-même ${own.toFixed(1)} mm d'axe en axe, ${hits.length ? hits.join(', ') : 'aucun tube ne touche un autre tube ni la voie'}`);
  return failed + hits.length;
}

/* ---------- Contrôle du lift ---------- Les mêmes mesures que pour le Starter Kit : les raccords, les pattes et les vis. */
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

export function controlLift(B) {
  const unit = { model: 'lift-unit', m: M4(), out: B.LIFT[0].m }, chain = [unit, ...B.LIFT];
  const label = { 'lift-unit': 'bloc', 'lift-low': 'A', 'lift-straight': 'B', 'lift-top': 'C', 'lift-end': 'fin' }, names = chain.slice(1).map((p, i) => `${label[chain[i].model]} / ${label[p.model]}`), report = [];
  let failed = 0;
  for (let i = 0; i < B.LIFT.length; i++) {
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


/* ---------- Contrôle de la voie ---------- Courbure et dévers, comparés à ceux du Starter Kit Lite. */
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

/** La voie dans les pièces rigides : l'écart des rails à l'axe du Track-Bridge et du segment de freinage. */
export function controlTrack(B) {
  const lite = JSON.parse(fs.readFileSync(path.join(here, 'lite.json'), 'utf8')).track.path.map((q) => ({ P: V(q[0], q[1], q[2]), n: V(q[3], q[4], q[5]) }));
  const show = (s) => `rayon mini ${s.radius.toFixed(0)} mm, saut de courbure ${(s.bend * 1e4).toFixed(1)}, roulis ${s.roll.toFixed(2)} °/mm, saut de roulis ${s.twist.toFixed(3)}`;
  say(`voie : ${show(smoothness(B.PATH))} (Lite : ${show(smoothness(lite))})`);
  let failed = 0;
  for (const [name, piece, length] of [['Track-Bridge', B.bridge, BRIDGE], ['segment de freinage', B.brake, BRAKE]]) {
    const inv = piece.m.clone().invert(), turn = inv.clone();
    let off = 0, tilt = 0;
    for (const q of B.PATH) {
      const p = q.P.clone().applyMatrix4(inv);
      if (p.x < 0 || p.x > length || Math.hypot(p.y, p.z) > 6) continue;
      off = Math.max(off, Math.hypot(p.y, p.z));
      tilt = Math.max(tilt, deg(q.n.clone().transformDirection(turn).angleTo(Y)));
    }
    say(`  ${name} : la voie s'écarte de son axe de ${off.toFixed(3)} mm au plus, dévers ${tilt.toFixed(2)}°`);
    if (off > 0.15 || tilt > 1) failed++;
  }
  return failed;
}

if (MAIN) {
  const B = build();
  const { pieces, PATH, LIFTPATH, TRACK_LENGTH, chain, HEADS, LIFT } = B;
  say(`fermeture des boucles de plateformes : dernières plateformes tournées de ${B.closing.flat().map((x) => x.toFixed(2)).join('°, ')}°`);
  const failed = control(B) + controlTubes(B) + controlLift(B) + controlTrack(B) + controlClash(B);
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
  const find = (model, test = () => true) => pieces.find((p) => p.model === model && test(p));
  const named = (name) => (p) => p.name === name;
  const far = (v, show) => Object.assign(v, { show }); // un décalage dont la flèche a sa propre longueur
  const up = (y, show) => far(V(0, y, 0), show);
  /* La caméra d'une planche, relevée par calage (azimut, hauteur, échelle, décalage, taille de l'image) : même direction,
     même centre, même cadre. `ref` donne la profondeur du point visé. */
  const manual = (page, ref, grow = 1, el) => {
    const [az, tilt, s, tx, ty, w, h] = B.D.cameras[page], a = rad(az), e = rad(tilt);
    const back = V(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)), f = back.clone().negate(), r = f.clone().cross(Y).normalize(), u = r.clone().cross(f);
    const x = (w / 2 - tx) / s, y = (ty - h / 2) / s, at = ref.clone().addScaledVector(r, x - ref.dot(r)).addScaledVector(u, y - ref.dot(u)), e2 = rad(el ?? tilt);
    return { from: [Math.cos(e2) * Math.cos(a), Math.sin(e2), Math.cos(e2) * Math.sin(a)], at, half: (Math.max(h, w / (1680 / 1184)) / 2 / s) * grow };
  };
  const mid = (...names) => names.reduce((q, n) => q.add(B.platforms[n].from).add(B.platforms[n].to), V()).multiplyScalar(0.5 / names.length).setY(40);
  const clip = clipOff(pieces);
  const T1 = B.T1, crown = (p) => p.tag === 'sup:T1' && (p.model === 'joint-d' || p.model === 'support-a' || (p.model === 'joint-a' && (near(T1.P.T1a, 14)(p) || near(T1.P.T1b, 14)(p))));
  const foot11 = V().applyMatrix4(LIFT[0].m), topEnd = PATH[0].P.clone(), lowEnd = PATH[PATH.length - 1].P.clone();
  const along2 = LIFTPATH, crest = along2[Math.round(along2.length - 1 - 150 / STEP)].P.clone();
  const [brakeIn, brakeOut] = B.brakeEnds.map((q) => q.P.clone().addScaledVector(q.n, -8)), heading = V(1, 0, 0).transformDirection(B.brakeFrame), beside = V(-heading.z, 0, heading.x).normalize(); // `beside` : la droite du train, côté passerelle
  const ring7 = find('joint-c', (p) => p.page === 13), legAxis = dirY(ring7);
  const mast = find('support-a', (p) => p.tag === 'post' && p.page === 17 && pos(p).distanceTo(HEADS.I2.head.m ? pos(HEADS.I2.head) : V()) < 40);
  const lifted = (name, y) => (p) => {
    if (p.name !== name) return null;
    if (p.model === 'base-hex') return up(y + 34, 20);
    if (!/^foot/.test(p.model)) return null;
    return Object.assign(up(y, y * 0.72), { seat: V(2, 0, 0).add(MODELS[p.model].snaps.tongue ? pos({ m: MODELS[p.model].snaps.tongue }) : V()).applyMatrix4(p.m) }); // la flèche descend du tenon vers sa rainure
  };
  const walkOf = (name) => (p) => p.walk === name, brakeWalk = B.walks.find((w) => w.name === 'brake'), W1 = B.walks.find((w) => w.name === 'lift1'), W4 = B.walks.find((w) => w.name === 'lift0');
  const console0 = brakeWalk.consoles[0], console1 = W1.consoles[0], link1 = B.links[1];
  const wallPull = (host, by) => (p) => p.of === host && p.tag === 'wall-screws' && p.instances.map((m) => V(0, 1, 0).transformDirection(m).multiplyScalar(by));
  const deckPull = (host, by) => (p) => p.of === host && p.tag === 'deck-screws' && p.instances.map((m) => V(0, 1, 0).transformDirection(m).multiplyScalar(by));
  const lateral = V(0, 0, -1), local = (piece, x, y, z) => V(x, y, z).applyMatrix4(piece.m), inDir = (piece, x, y, z) => V(x, y, z).transformDirection(piece.m).multiplyScalar(Math.hypot(x, y, z)); // transformDirection normalise
  /* Le haut d'une console, où se pose le tablier, et la chute du garde-corps dans son bord extérieur. */
  const topOf = (c, y) => c.under.reduce((q, m) => q.add(V().setFromMatrixPosition(m)), V()).multiplyScalar(1 / c.under.length).addScaledVector(dirY(c), y);
  const drop = (c, y) => { const d = dirY(c), P = topOf(c, 0).addScaledVector(V(0, 0, -1).transformDirection(c.m), 6.5); return { from: P.clone().addScaledVector(d, y + 1), to: P.clone().addScaledVector(d, 8.5) }; };
  const railUp = (p) => { const c = B.walks.find((w) => w.name === p.walk).consoles; return dirY(c[Math.floor(c.length / 2)]).clone(); };
  const isRail = (p) => p.tag === 'railing', isDeck = (p) => p.tag === 'deck';
  const under = ['K1', 'K2', 'K3', 'K4'].map((n) => B.platforms[n]);
  /* Les repères du manuel. `spineAt` : le centre de la spine à `i` pas du début de la voie ; `into` : la flèche qui la fait
     entrer dans une pièce. Un logement de garde-corps s'écrit dans le repère du segment que le tablier longe. */
  const spineAt = (i) => PATH[i].P.clone().addScaledVector(PATH[i].n, -10.8), nearest = (P) => PATH.reduce((b, q, i) => (q.P.distanceTo(P) < PATH[b].P.distanceTo(P) ? i : b), 0);
  const into = (i, way) => ({ from: spineAt(i + way * Math.round(24 / STEP)), to: spineAt(i + way * Math.round(3 / STEP)) });
  const cutIn = nearest(B.brakeEnds[0].P), cutOut = nearest(B.brakeEnds[1].P);
  const slot = (host, x, y = 9.7) => V(x, y, -27.5).applyMatrix4(host.m), glue = (at, up, size, lean) => [{ icon: 'drop', at, size }, { icon: 'glue', at: at.clone().addScaledVector(up, 6 * size), size, lean }];
  const screwWord = (text, list, by, shift) => ({ text, at: list.reduce((q, m) => q.add(V().setFromMatrixPosition(m)).addScaledVector(V(0, 1, 0).transformDirection(m), by), V()).multiplyScalar(1 / list.length), shift });
  const PLATES = [
    { final: true, from: [0.12, 0.72, -1] },
    // 2. Le lift
    { step: 2, pick: on(10), from: ISO, near: 1.12, unit: true, apart: (p) => p.model === 'platform-b' && V(0, 46, 0), seat: B.UNIT.ring },
    { step: 2, pick: on(11), ...manual(11, foot11) },
    { step: 2, only: crown, from: ISO, near: 1, arrows: false, apart: (p) => V(0, 0, p.model === 'support-a' ? 0 : p.model === 'joint-d' ? -34 : near(T1.P.T1b, 14)(p) ? -62 : 22) },
    { step: 2, black: (p) => p.model === 'lift-low' || p.seam === 0, from: [0.55, 0.45, -1], at: foot11.clone().add(V(-2, -9, 0)), half: 25, screws: { at: foot11, reach: 24, shift: 14 }, words: [{ text: 'M2x4', at: foot11.clone().add(V(-2, -4, -24)), shift: [0, 1.6] }] },
    { step: 2, pick: on(12), ...manual(12, mid('M3', 'M4'), 1.04), apart: lifted('T2a', 34) },
    { step: 2, pick: on(13), ...manual(13, mid('M4')), apart: (p) => p === ring7 && legAxis.clone().multiplyScalar(26) },
    { step: 2, pick: on(14), ...manual(14, mid('M4'), 1.12) },
    { step: 2, pick: on(15), ...manual(15, mid('M3'), 1.08), apart: (p) => p === HEADS.U1.head && dirY(p).multiplyScalar(26) },
    // 3. L'Immelmann
    { step: 3, pick: on(16), ...manual(16, mid('N3'), 1.03), apart: lifted('I3a', 34) },
    { step: 3, pick: on(17), ...manual(17, mid('N3')), apart: (p) => (p === HEADS.I2.head ? up(52, 18) : p === mast ? up(26, 20) : null) },
    { step: 3, pick: on(18), ...manual(18, mid('N3')), apart: (p) => p === HEADS.I3.head && dirY(p).multiplyScalar(24) },
    { step: 3, black: () => true, from: [1, 1, 1], at: mid('N2', 'N3', 'N4').setY(62), half: 178 },
    // 4. Le corkscrew
    { step: 4, pick: on(20), ...manual(20, mid('P3')) },
    { step: 4, pick: on(21), ...manual(21, mid('P3')) },
    // 5. L'hélice
    { step: 5, pick: on(22), ...manual(22, mid('H5', 'H11')) },
    { step: 5, tagUp: 1.55, pick: on(23), ...manual(23, mid('H5', 'H11')) },
    // 6. Le freinage
    { step: 6, pick: on(24), ...manual(24, mid('K3')) },
    { step: 6, black: (p) => p.page === 24, under: true, from: [...B.platforms.K1.from.clone().sub(B.platforms.K3.to).setY(0).normalize().multiplyScalar(0.36).toArray().map((v, i) => (i === 1 ? -1 : v))], at: mid('K2', 'K3').setY(4), half: 92,
      pointers: under.slice(1).map((p) => { const d = p.to.clone().sub(p.from).normalize(), at = p.from.clone(); return { from: at.clone().addScaledVector(d, -32).setY(-1.5), to: at.clone().addScaledVector(d, -13).setY(-1.5) }; }) },
    { step: 6, pick: on(26), ...manual(26, mid('K3')) },
    { step: 6, tagUp: 1.8, pick: on(27), ...manual(27, mid('K4')), apart: (p) => p === HEADS.S.head && dirY(p).multiplyScalar(24) },
    // 7. La courbe finale
    { step: 7, pick: on(28), ...manual(28, mid('G4')) },
    { step: 7, tagUp: 1.8, pick: on(29), ...manual(29, mid('G4')), apart: (p) => p === HEADS.F3.head && dirY(p).multiplyScalar(30) },
    // 8. La spine
    { step: 8, pick: on(30), ...manual(30, mid('N1'), 1, 4), apart: clip },
    { step: 8, black: (p) => p.tag === 'spine', from: [0.75, -0.1, -0.7], at: topEnd.clone().setY(topEnd.y - 8), half: 30, pointers: [into(0, 1)] },
    { step: 8, pick: on(31), black: (p) => p.tag === 'spine', ...manual(31, mid('H5', 'H11')), apart: (p) => { const v = clip(p), d = V(...ISO).normalize(); return v && Math.abs(v.clone().normalize().dot(d)) > 0.8 ? v.multiplyScalar(0.4).add(V(0, 30, 0)) : v; /* dans l'axe du regard, la flèche ne se verrait pas */ } },
    // 9. L'ajustement de la spine
    { step: 9, black: (p) => p.tag === 'spine', from: beside.clone().addScaledVector(heading, -1.5).setY(0.25).toArray(), at: brakeIn.clone().addScaledVector(heading, -8), half: 34, shown: false },
    { step: 9, black: (p) => p.tag === 'spine', from: beside.clone().addScaledVector(heading, 1.5).setY(0.25).toArray(), at: brakeOut.clone().addScaledVector(heading, 8), half: 34, pointers: [into(cutOut, 1)] },
    { step: 9, black: (p) => p.tag === 'spine', from: [-0.6, 0.6, -0.75], at: lowEnd.clone().setY(lowEnd.y - 6), half: 30, pointers: [into(PATH.length - 1, -1)] },
    { step: 9, pick: on(33), black: (p) => p.tag === 'spine', ...manual(33, mid('G4')), apart: clip },
    // 10. Les traverses
    { step: 10, pick: on(34), ...manual(30, mid('N1'), 1, 4), apart: (p) => p === B.lastTie && dirY(p).multiplyScalar(24) },
    { step: 10, pick: on(35), ...manual(31, mid('H5', 'H11')) },
    { step: 10, pick: on(36), ...manual(33, mid('G4')), apart: (p) => p === B.bridge && dirY(p).multiplyScalar(34) },
    // 11. La passerelle du freinage
    { step: 11, only: (p) => p.walk === 'brake' && (isRail(p) || isDeck(p)), pick: (p) => p.walk === 'brake' && (isRail(p) || isDeck(p)), from: beside.clone().addScaledVector(heading, -0.55).setY(0.6).toArray(), at: local(B.brake, 101, 14, -24), half: 74, apart: (p) => isRail(p) && far(inDir(p, 0, 26, 0), 0), pointers: brakeWalk.consoles.map((c) => drop(c, 26)), signs: glue(slot(B.brake, 18), V(0, 1, 0), 0.9, [0.3, 1, 0.55]) },
    { step: 11, pick: (p) => p.walk === 'brake', hide: (p) => p.walk === 'brake' && (isRail(p) || isDeck(p) || p.tag === 'deck-screws'), under: true, from: inDir(console0, 0.75, -0.6, -1).toArray(), at: local(console0, 0, 5, -8), half: 27, screws: { pull: wallPull(console0, 13) }, words: [screwWord('M2x5', console0.wall, 13, [4.6, -0.4])] },
    { step: 11, black: walkOf('brake'), hide: (p) => p.walk === 'brake' && p.tag === 'deck-screws', from: [0.08, 0.8, -1], at: local(B.brake, 101, 0, -8), half: 118, apart: (p) => p.walk === 'brake' && (isRail(p) || isDeck(p)) && far(inDir(p, 0, 40, 0), 0), pointers: brakeWalk.consoles.map((c) => ({ from: topOf(c, 36), to: topOf(c, 3) })) },
    // 12. Les rails : la structure en noir, les rails clairs
    { step: 12, pick: on(38), colour: true, from: [0.12, 0.72, -1] },
    { step: 12, colour: true, from: [-0.5, 0.4, -1], at: pos(B.bridge).addScaledVector(V(1, 0, 0).transformDirection(B.bridge.m), 10), half: 20, shown: false },
    // 13. La chaîne, puis le train
    { step: 13, pick: on(40), colour: true, from: [-1, 0.75, -0.42], at: along2[Math.round(along2.length - 1 - 45 / STEP)].P.clone(), half: 62 },
    { final: true, from: [0.62, 0.62, -0.8], at: crest, half: 56 },
    // 14. L'extension : la passerelle du lift
    { step: 14, pick: (p) => p.page === 42 && (isRail(p) || isDeck(p)), from: [0.05, 0.42, -1], at: local(LIFT[2], 0, 0, 0), half: 205, apart: (p) => isRail(p) && far(railUp(p).multiplyScalar(30), 0), pointers: B.walks.filter((w) => w.name !== 'brake').map((w) => drop(w.consoles[Math.floor(w.consoles.length / 2)], 30)),
      signs: [0, 1, 2].map((i) => ({ icon: 'cross', at: slot(LIFT[i], 1.5) })) },
    { step: 14, pick: (p) => p.page === 42 && p.walk !== 'link', hide: (p) => p.page === 42 && (isRail(p) || isDeck(p) || p.tag === 'deck-screws'), under: true, from: inDir(console1, 0.75, -0.6, -1).toArray(), at: local(console1, 0, 5, -8), half: 27, screws: { pull: wallPull(console1, 13) }, words: [screwWord('M2x5', console1.wall, 13, [4.6, -1])] },
    { step: 14, black: walkOf('lift1'), under: true, from: inDir(console1, 0.6, -1, -0.9).toArray(), at: local(console1, 0, 9, -12), half: 32, screws: { pull: deckPull(console1, 13) }, words: [screwWord('M2x5', console1.under, 13, [0.8, -3.4])] },
    { step: 14, pick: walkOf('link'), under: true, from: dirY(link1).clone().addScaledVector(dirY(console1), -0.9).addScaledVector(inDir(console1, 1, 0, 0), 0.4).toArray(), at: pos(link1), half: 22, screws: { pull: (p) => p.of === link1 && p.instances.map((m) => V(0, 1, 0).transformDirection(m).multiplyScalar(12)) }, words: [{ text: 'M2x4', at: pos(link1).addScaledVector(dirY(link1), 12), shift: [1.4, -3.2] }] },
  ];
  /*__/PLATES__*/
  /* Le chapitre du manuel (l'étape de data/kits/legacy.json) qui pose chaque pièce. */
  const CHAPTER = (p) => (/^(mounts|spine)$/.test(p.tag) ? 8 : p.tag === 'chain' ? 13 : p.page >= 42 ? 14 : p.page === 38 ? 12 : p.page === 37 ? 11 : p.page >= 34 ? 10 : p.page >= 28 ? 7 : p.page >= 24 ? 6 : p.page >= 22 ? 5 : p.page >= 20 ? 4 : p.page >= 16 ? 3 : 2);
  for (const piece of pieces) piece.chapter = CHAPTER(piece);
  number(PLATES, pieces, (p) => p.tag === 'unit'); // le bloc du lift est là dès le départ : gris sur la première étape
  for (const piece of pieces) if (piece.walk && piece.page === 42) piece.off = [40]; // l'extension : sur ses propres vues et sur le circuit fini
  for (const def of PLATES) if (def.hide) for (const piece of pieces) if (piece.plate <= def.n && def.hide(piece)) (piece.off ||= []).push(def.n);
  compose({ PLATES, pieces, path: PATH, lift: LIFTPATH, unitBox: [V(-85, 0, -60), V(-85, 48, 18), V(82, 56, -60), V(82, 0, 18)] });
  const line = (piece) => {
    const out = { model: piece.model, plate: piece.plate };
    if (piece.part && !piece.free) out.part = piece.part;
    if (piece.label && !piece.free) out.label = piece.label;
    else if (piece.free && /^support-/.test(piece.model)) out.letter = piece.label.slice(-1); // hors liste, mais le tube porte sa lettre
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

  const scene = {
    kit: 'legacy',
    units: 'mm',
    model: '/models/legacy-kit.glb',
    extent: 900,
    train: await trainOnLift(100),
    plates: plates(PLATES),
    track: {
      gauge: 18, railRadius: 1.7, spineOffset: -SPINE, spineRadius: 2, spine: B.SPINES,
      path: PATH.map(sample), lift: LIFTPATH.map(sample), length: Math.round(TRACK_LENGTH), liftLength: Math.round((LIFTPATH.length - 1) * STEP),
    },
    chain: { pitch: Math.round((chain.loop / chain.links) * 1000) / 1000, loop: Math.round(chain.loop * 10) / 10, links: chain.links },
    steps: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((n) => ({ n, parts: pieces.filter((p) => p.chapter === n).map(line) })),
    overview: [],
  };
  const OUT = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : path.join(here, 'legacy.json');
  fs.writeFileSync(OUT, `${JSON.stringify(scene)}\n`);

  /* Le bilan : ce que chaque étape pose, à comparer à data/kits/legacy.json (scripts/check-kits.js le fait). */
  say(`voie ${Math.round(TRACK_LENGTH)} mm, ${B.ties.length} traverses au pas de ${B.TIE_PITCH.toFixed(2)} mm, ${B.order.length} clips, ${pieces.filter((p) => /^support-/.test(p.model)).length} tubes, ${pieces.filter((p) => /^foot-/.test(p.model)).length} pieds, ${pieces.filter((p) => p.model === 'base-hex').length} Fundament`);
}
