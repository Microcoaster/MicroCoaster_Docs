/* La boucle de la flèche (directive ::assembly, page layout/elements) :
     fig-spike   le train recule dans une voie verticale en cul-de-sac, s'arrête, redescend et repart en avant
   La structure est celle du circuit du Switch Track : un grand cadre en A et ses barres en travers, une jambe de force, deux
   trépieds sous l'arrondi, des chevalets en A sous la voie à plat. Les places de ses pièces, chaque longueur étant une suite de
   tubes du kit, sont dans data/scenes/spike.json : cadre et trépieds calculés par le même montage, au pas de nos Platform-C.
   Le train s'arrête avant le bout de la voie. Cette hauteur demande un launch : un lift de Legacy Kit n'y suffit pas. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, HEAD, clamp, rig, reader, open, frame } from './rig.js';

const G = 9810, SLOW = 0.2, CLIMB = 290; // jusqu'où monte le milieu du train, au-dessus de la voie à plat
const TUBE = { A: [22.65, 22.6], B: [36.65, 36.2], C: [59.38, 58.1], D: [96, 94.3], E: [156, 152.8] };

function spike(kit) {
  const { track: T, parts } = kit.spike, RUN = 360, MID = -45; // la voie à plat, et le milieu du cadre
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
  tools.track(points.filter((_, i) => i % 3 === 0 || i === points.length - 1), { length: L, at: (u) => at(u * L), tie: paint.fresh, spine: paint.fresh });

  // Les plateformes, bout à bout : leurs trous sont tous les 31,5 mm, un support dans chacun de ceux du tracé.
  for (let i = -4; i <= 2; i++) tools.piece('platform-c', frame(V(i * 138.2 - 37.6, 0, 0), V(0, 1, 0), V(1, 0, 0)));

  // Les pièces de la structure.
  const JA = 7.5, v = (a) => V(...a);
  for (const { n, o, x, y, z } of parts) {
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
  }

  // Le train entre en marche arrière, monte, s'arrête, redescend. L'élan est celui du launch ; v vient de la pente sous son milieu.
  const DT = 0.004, table = [], train = tools.train(), line = open(kit, points), mid = (s) => at(s - 55);
  let s = L - 6, w = -Math.sqrt(2 * G * CLIMB), top = 0, best = 1e9;
  while (s < L - 5.9 && table.length < 6000) { table.push(s); if (s < best) { best = s; top = table.length * DT; } w -= G * mid(s).t.y * SLOW * DT; s += w * SLOW * DT; }
  const total = Math.round((table.length * DT + 0.3) * 20) / 20, still = top - 0.75;
  const c = V(MID + 12, 236, 0), eye = V(0.62, 0.2, 1).normalize();
  const pose = (time) => {
    const x = table[Math.min(table.length - 1, Math.floor((time >= total ? still : time) / DT))], out = time < total && time / DT >= table.length;
    train.show(!out);
    if (!out) train.place(line.poses(x, kit.legacy.train));
    look(c.clone().addScaledVector(eye, 2560), c);
  };
  return { scene, camera, pose, total, done: total, blur: 6, fps: 18, info: { top, total, best } };
}

export const SPIKE = { 'fig-spike': spike };
