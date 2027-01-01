/* La boucle de la tour (directive ::assembly, page layout/elements) :
     tower-build   la tour du top hat de 65 cm se monte pièce par pièce, dans l'ordre de la page, puis le train la passe
   Même voie, même base et mêmes supports que la figure top-hat-launch (figure-scene.js) : les pièces viennent des mêmes fonctions,
   seul l'ordre d'arrivée est ajouté ici. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, rig, reader } from './rig.js';
import { guide, chain, lay as ground } from './ground.js';
import { stand } from './stand.js';
import { tower } from './tower.js';
import { raise } from './raise.js';
import { FIGURES, lay } from './figure-paths.mjs';
import { TOWER, SHIFT } from './figure-scene.js';

const ORDER = ['base', 'feet', 'legs0', 'legs1', 'along', 'across', 'portal', 'posts', 'heads'];

function build(kit) {
  const list = lay(FIGURES['top-hat-launch']).map((q) => ({ P: V(...q.P), t: V(...q.t), n: V(...q.n), s: q.s, k: 0 })), box = new THREE.Box3().setFromPoints(list.map((q) => q.P)), mid = box.getCenter(V());
  for (const q of list) { q.P.x -= mid.x; q.P.z -= mid.z; }
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 900 }), { scene } = set, tools = rig(kit, set), L = list[list.length - 1].s, read = reader(list), thin = list.filter((_, i) => i % 4 === 0 || i === list.length - 1);
  // Chaque pièce posée retient l'étape en cours.
  const from = scene.children.length, tags = new Map(), add = scene.add.bind(scene);
  let step = 'base';
  tools.mark = (name) => { const old = step; step = name; return old; };
  scene.add = (...all) => { for (const o of all) tags.set(o, step); return add(...all); };
  const base = ground(tools, chain(guide(read, [V(read(0).P.x - 15 + SHIFT, 0, 0), V(read(L).P.x + 15, 0, 0)]))), mast = tower(tools, { read, L, base, options: TOWER });
  const n = Math.max(2, Math.round((L - 60) / 170)), spots = Array.from({ length: n + 1 }, (_, i) => [30 + (i * (L - 60)) / n, 60]).filter(([s]) => s < mast.from - 90 || s > mast.to + 90);
  tools.mark('posts');
  const { held } = stand(tools, { read, thin, spots, base, legs: mast.legs, grounds: mast.grounds, arms: mast.arms });
  scene.add = add;
  const pieces = scene.children.slice(from), groups = ORDER.map((name) => pieces.filter((o) => tags.get(o) === name)), mounts = [...mast.heads, ...held].map((s) => read(s).P);
  const low = (o) => new THREE.Vector3().setFromMatrixPosition(o.matrix).y;
  for (const name of ['across', 'along']) groups[ORDER.indexOf(name)].sort((a, b) => Math.round((low(a) - low(b)) / 60)); // étage par étage
  return raise(kit, set, tools, { list, groups, mounts, view: { aim: V(0, 372, 0), dir: V(-0.62, 0.24, 1).normalize(), far: 3560 }, start: box.max.y + 104, slow: 2, pace: 0.06, info: { held, stretch: mast.info.stretch } });
}

export const TOWER_BUILD = { 'tower-build': build };
