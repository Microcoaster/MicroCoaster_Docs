/* La boucle de la tour (directive ::assembly, page layout/elements) :
     tower-build   la tour du top hat de 65 cm se monte pièce par pièce, dans l'ordre de la page. Sa vue 3D la monte aussi, de bas en haut,
                   puis le train part
   Même voie, même base et mêmes supports que la figure top-hat-launch (figure-scene.js) : les pièces viennent des mêmes fonctions,
   seul l'ordre d'arrivée est ajouté ici. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, rig, reader } from './rig.js';
import { row, lay as ground } from './ground.js';
import { stand } from './stand.js';
import { tower } from './tower.js';
import { raise } from './raise.js';
import { FIGURES, lay } from './figure-paths.mjs';
import { TALLEST, TALLEST_SPOTS, FIGURE } from './figure-scene.js';
import { rise } from './three.js';

const ORDER = ['base', 'feet', 'legs0', 'crown', 'bar0', 'legs1', 'bar1', 'posts', 'heads'];

function build(kit) {
  const list = lay(FIGURES['top-hat-launch']).map((q) => ({ P: V(...q.P), t: V(...q.t), n: V(...q.n), s: q.s, k: 0 })), box = new THREE.Box3().setFromPoints(list.map((q) => q.P)), mid = box.getCenter(V());
  for (const q of list) { q.P.x -= mid.x; q.P.z -= mid.z; }
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 900 }), { scene } = set, tools = rig(kit, set), L = list[list.length - 1].s, read = reader(list), thin = list.filter((_, i) => i % 4 === 0 || i === list.length - 1);
  // Chaque pièce posée retient l'étape en cours.
  const from = scene.children.length, tags = new Map(), add = scene.add.bind(scene);
  let step = 'base';
  tools.mark = (name) => { const old = step; step = name; return old; };
  scene.add = (...all) => { for (const o of all) tags.set(o, step); return add(...all); };
  const base = ground(tools, row(...TALLEST.row)), mast = tower(tools, { read, L, base, options: TALLEST });
  tools.mark('posts');
  const { held } = stand(tools, { read, thin, spots: TALLEST_SPOTS, base, legs: mast.legs, grounds: mast.grounds, arms: mast.arms });
  scene.add = add;
  const pieces = scene.children.slice(from), groups = ORDER.map((name) => pieces.filter((o) => tags.get(o) === name)), mounts = [...mast.heads, ...held].map((s) => read(s).P);
  const film = raise(kit, set, tools, { list, groups, mounts, view: { aim: V(0, 372, 0), dir: V(-0.62, 0.24, 1).normalize(), far: 3560 }, start: box.max.y + 104, slow: 2, pace: 0.06, info: { held, stretch: mast.info.stretch } });
  film.three = () => rise(kit, FIGURE['fig-top-hat-launch'](kit).three());
  return film;
}

export const TOWER_BUILD = { 'tower-build': build };
