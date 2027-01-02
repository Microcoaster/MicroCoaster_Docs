/* La boucle de la flèche (directive ::assembly, page layout/elements) :
     fig-spike     le train recule dans une voie verticale en cul-de-sac, s'arrête, redescend et repart en avant
     build-spike   son montage, dans l'ordre des étapes de la page, puis le train (build-scene.js)
   La structure est celle du circuit du Switch Track : un grand cadre en A et ses barres en travers, une jambe de force, deux
   trépieds sous l'arrondi, des chevalets en A sous la voie à plat. Les places de ses pièces, chaque longueur étant une suite de
   tubes du kit, sont dans data/scenes/spike.json : cadre et trépieds calculés par le même montage, au pas de nos Platform-C.
   Le train s'arrête avant le bout de la voie. Cette hauteur demande un launch : un lift de Legacy Kit n'y suffit pas. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, HEAD, clamp, rig, reader, open, frame } from './rig.js';
import { lay as ground } from './ground.js';
import { stand } from './stand.js';
import { three } from './three.js';
import { builder } from './build-scene.js';

const G = 9810, SLOW = 0.2, WEAR = 0.06, CLIMB = 290; // jusqu'où monte le milieu du train, au-dessus de la voie à plat
const TUBE = { A: [22.65, 22.6], B: [36.65, 36.2], C: [59.38, 58.1], D: [96, 94.3], E: [156, 152.8] };

/* L'ordre du montage : les chevalets, les deux trépieds, le cadre, ses barres, puis la jambe de force. */
const BARS = new Set([83, 84, 85, 86, 87, 88, 153, 186, 187, 200, 201, 202, 203, 218, 232]), BRACE = new Set([90, 204]);
const stageOf = (i, x) => (BRACE.has(i) || x < -356 ? 8 : BARS.has(i) ? 7 : x < -340 ? 6 : x < -250 ? 5 : x < -200 ? 4 : x < -70 ? 3 : x < 70 ? 2 : 1);

function spike(kit, make) {
  const { track: T, parts } = kit.spike, RUN = 360 + 138.2 * 6, MID = -45; // la voie à plat, et le milieu du cadre
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 780 }), { scene, camera, look, paint } = set, tools = rig(kit, { ...set, paint: { ...paint, built: paint.fresh } });
  // Du haut de la flèche vers la voie à plat : le train descend vers +X, le nez en avant.
  const ARC = (T.RS * Math.PI) / 2, points = [], STEP = 2, L = T.HAUT + RUN;
  for (let s = 0; s <= L; s += STEP) {
    const d = T.HAUT - s;
    let P, a;
    if (d <= 0) { P = V(T.XS - d, T.ZV); a = 0; } else if (d < ARC) { a = d / T.RS; P = V(T.XS - T.RS * Math.sin(a), T.ZV + T.RS * (1 - Math.cos(a))); } else { a = Math.PI / 2; P = V(T.XS - T.RS, T.ZV + T.RS + d - ARC); }
    points.push({ P, t: V(Math.cos(a), -Math.sin(a)), n: V(Math.sin(a), Math.cos(a)), s, k: 0 });
  }
  const read = reader(points), at = (s) => read(clamp(s / L) * L);
  if (!make) tools.track(points.filter((_, i) => i % 3 === 0 || i === points.length - 1), { length: L, at: (u) => at(u * L), tie: paint.fresh, spine: paint.fresh });

  // Les plateformes, bout à bout : leurs trous sont tous les 31,5 mm, un support dans chacun de ceux du tracé.
  for (let i = -4; i <= 2; i++) tools.piece('platform-c', frame(V(i * 138.2 - 37.6, 0, 0), V(0, 1, 0), V(1, 0, 0)));

  // Au-delà, la voie continue tout droit jusque derrière le bord de l'image.
  const n0 = tools.made.length;
  const near = 2 * 138.2 - 37.6 + 138.2, base = ground(tools, { types: Array(6).fill('c'), joints: Array.from({ length: 7 }, (_, i) => V(near + (6 - i) * 138.2, 0, 0)) });

  const n1 = tools.made.length; // les plateformes de l'approche ne comptent pas dans la fiche

  // Les pièces de la structure.
  const JA = 7.5, v = (a) => V(...a), stages = new Map();
  let before = tools.made.length;
  for (const [i, { n, o, x, y, z }] of parts.entries()) {
    if (o[0] > 300) continue; // le dernier chevalet, au-delà du cadre
    const O = v(o), X = v(x), Y = v(y), Z = v(z), [kind, size] = [n.replace(/ [A-E]$/, ''), n.slice(-1)];
    if (kind === 'tube') tools.piece(`support-${size.toLowerCase()}`, frame(O, Z, X), paint.fresh, TUBE[size][0] / TUBE[size][1]);
    else if (kind === 'manchon') tools.piece('joint-c', frame(O, Z, X));
    else if (kind === 'articulation') tools.piece('joint-a', frame(O.clone().addScaledVector(Z, -8.05), Z, X.clone().negate()), paint.fresh, 8.05 / JA);
    else if (kind === 'embase') tools.piece('base-hex', frame(O.clone().setY(O.y - 0.2), Z, X));
    else if (kind === 'pied') tools.piece(`foot-${size.toLowerCase()}`, frame(O, V(0, 1, 0), Y.clone().negate()));
    else if (kind === 'collier articulé') tools.piece('joint-b', frame(O, Z, X));
    else if (kind === 'collier à embout') tools.piece('joint-f', frame(O, Z, X));
    else if (kind === 'tête') { tools.piece('tie-mount', frame(O, Z, X)); tools.piece('hub-b', frame(O.clone().addScaledVector(Z, -HEAD), Z, X)); }
    for (; before < tools.made.length; before++) stages.set(tools.made[before], stageOf(i, o[0]));
  }

  const own = tools.made.filter((_, i) => i < n0 || i >= n1), sheet = tools.sheet(own, T.HAUT + 300 - T.XS, points[0].P.y - points[points.length - 1].P.y, [['main', 'ccccccc']], []);
  const flat = (x) => T.HAUT + x - T.XS, more = stand(tools, { fit: true, read, thin: points.filter((_, i) => i % 4 === 0), spots: [0, 1, 2, 3, 4].map((i) => [flat(near + 69 + i * 138.2), 40]), base });

  // Le montage suit la voie dans l'autre sens, de la partie à plat vers le haut.
  const END = flat(near - 69), made = make && make({ tools, paint, own, marks: [], order: (o) => stages.get(o) || 0, form: true, L: END, from: END - L, to: END, read: (s) => { const q = at(END - s); return { ...q, P: q.P.clone(), n: q.n.clone(), t: q.t.clone().negate(), b: undefined }; } });

  // Le train entre en marche arrière, monte, s'arrête, redescend. L'élan est celui du launch ; v vient de la pente sous son milieu.
  const DT = 0.004, TAIL = 125, train = tools.train(), line = open(kit, points), mid = (s) => at(s - 55);
  const c = V(MID + 12, 236, 0), eye = V(0.62, 0.2, 1).normalize(), MIST = 200, far = 2560;
  look(c.clone().addScaledVector(eye, far), c);
  camera.updateMatrixWorld(true);
  let edge = flat(300);
  while ([0, -60].some((y) => { const p = read(edge).P.add(V(0, y, 0)).project(camera); return p.x < 1.03 && p.y > -1.03; })) edge += 10;
  // Les roues et l'air freinent le train dans les deux sens : il monte toujours aussi haut, et redescend un peu moins vite.
  const march = (from) => { const list = []; let s = from, w = -Math.sqrt(2 * G * (CLIMB + WEAR * (from - 160))); while (s <= from && list.length < 9000) { list.push(s); w -= G * (mid(s).t.y + Math.sign(w) * WEAR) * SLOW * DT; s += w * SLOW * DT; } return list; };
  const table = march(edge + TAIL), best = Math.min(...table), top = table.indexOf(best) * DT, total = Math.round((table.length * DT + 0.2) * 20) / 20, still = top - 0.75;
  const pose = (time) => {
    train.place(line.poses(table[Math.min(table.length - 1, Math.floor((time >= total ? still : time) / DT))], kit.legacy.train));
    look(c.clone().addScaledVector(eye, far), c);
  };
  if (made) return { scene, camera, pose: (time) => { made.pose(time); pose(clamp((time - made.start) / total) * total * 0.9999); }, total: made.start + total, done: made.start + still, blur: 6, fps: 18 };
  const views = () => {
    const walk = march(edge + MIST + TAIL), STEP = 10, q = read(edge + MIST);
    return three(kit, { tools, read, from: 0, to: L, ties: Math.floor(L / 9.4), run: { step: DT * STEP, still: walk.indexOf(Math.min(...walk)) * DT - 0.75, at: walk.filter((_, i) => i % STEP === 0) }, fades: [{ at: q.P, out: q.t }], eye: c.clone().addScaledVector(eye, far), aim: c, extent: 620 });
  };
  return { scene, camera, pose, three: views, total, done: total, blur: 6, fps: 18, info: { sheet, tubes: tools.made.filter((o) => o.stretch !== undefined).map((o) => [o.model.slice(8), Math.round(o.stretch * 1000) / 10]), free: 0, bare: more.bare, top, total, best, L, edge, held: more.held, skipped: more.skipped } };
}

export const SPIKE = { 'fig-spike': (kit) => spike(kit), 'build-spike': (kit) => spike(kit, builder) };
