/* Le montage d'une figure, du premier maillon de sa base au passage du train (directive ::assembly, une page par figure) :
     build-<nom>   les plateformes, les pieds et les Fundament, les supports un par un, les têtes, puis la voie (shape-scene.js)
   L'ordre est celui de la liste d'étapes de la page (src/figures.js). La figure, sa base et ses supports sont ceux de figure-scene.js. */

import * as THREE from '/vendor/three/three.module.min.js';
import { smooth } from './rig.js';
import { figure } from './figure-scene.js';
import { maker } from './shape-scene.js';
import { FIGURES } from './figure-paths.mjs';

const FALL = 0.5, HIGH = 46, FAST = 1.75; // la durée et la hauteur d'une pose ; la voie se pose plus vite que dans make-corkscrew
const TOWER = ['legs0', 'crown', 'bar0', 'legs1', 'bar1', 'heads', 'posts']; // un grand top hat : un côté, le sommet, puis l'autre côté

export function builder(ctx) {
  const { own, marks, order } = ctx, track = maker(ctx), tag = (i) => marks.reduce((name, [at, n]) => (at <= i ? n : name), 'base');
  const rank = (name) => (TOWER.includes(name) ? TOWER.indexOf(name) : /^s/.test(name) ? 10 + Number(name.slice(1)) : /^b/.test(name) ? 60 + Number(name.slice(1)) : 99);
  const list = own.filter((o) => o.model !== 'tie-mount').map((o) => {
    const i = own.indexOf(o), y = new THREE.Vector3().setFromMatrixPosition(o.holder.matrix).y, m = o.model;
    return { o, home: o.holder.matrix.clone(), phase: /^platform/.test(m) ? 0 : /^foot/.test(m) ? 1 : m === 'base-hex' ? 2 : /^hub/.test(m) ? 4 : 3, i, y, rank: order ? order(o) : rank(tag(i)) };
  }).sort((a, b) => a.phase - b.phase || (a.phase === 3 && (a.rank - b.rank || a.y - b.y)) || a.i - b.i);
  const count = [0, 1, 2, 3, 4].map((p) => list.filter((x) => x.phase === p).length), pace = [0.24, 0.16, 0.1, Math.min(0.13, 6 / count[3]), 0.14];
  let clock = 0.4, last = 0;
  for (const x of list) { if (x.phase !== last) clock += 0.3; last = x.phase; x.from = clock; clock += pace[x.phase]; }
  const OFF = clock + FALL - 0.2, lift = new THREE.Matrix4();
  const pose = (t) => {
    for (const { o, home, from } of list) { const u = (t - from) / FALL; o.holder.visible = u > 0; o.holder.move(lift.makeTranslation(0, HIGH * (1 - smooth(u)), 0).multiply(home)); }
    track.pose((t - OFF) * FAST);
  };
  return { pose, start: OFF + track.start / FAST };
}

export const BUILD = Object.fromEntries(Object.keys(FIGURES).map((name) => [`build-${name}`, (kit) => figure(kit, name, builder)]));
