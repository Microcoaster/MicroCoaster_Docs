/* La boucle de l'ordre des figures (directive ::assembly, page layout/design) :
     element-order   la même descente et les mêmes trois bosses, de la plus haute à la plus basse, puis à l'envers
   Le trait est la hauteur que le train peut encore atteindre : celle du départ, moins une part perdue à chaque millimètre de voie
   (la perte que tolère le circuit du Legacy Kit). Une bosse plus haute que le trait ne passe pas. Le temps est ralenti. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage, hose } from './cut-scene.js';
import { V, ACCENT, clamp, rig, reader, open } from './rig.js';
import { guide, chain, lay } from './ground.js';
import { stand } from './stand.js';

const G = 9810, SLOW = 0.17, LOSS = 0.06, LOW = 72, DROP = 260, HILLS = [[180, 258], [125, 215], [75, 168]], MID = 55, APART = 270;

/** La voie d'un ordre : un palier, la descente, les bosses, une ligne droite. */
function course(order, z) {
  const parts = [[120, () => DROP], [330, (u) => (DROP * (1 + Math.cos(Math.PI * u))) / 2], [50, () => 0], ...order.flatMap(([h, w]) => [[2 * w, (u) => (h * (1 - Math.cos(2 * Math.PI * u))) / 2], [20, () => 0]]), [110, () => 0]], list = [];
  let x = 0, s = 0;
  for (const [w, y] of parts) { for (let i = 0; i < w; i++) list.push({ P: V(x + i, LOW + y(i / w), z), k: 0 }); x += w; }
  list.forEach((q, i) => { q.P.x -= x / 2; if (i) s += q.P.distanceTo(list[i - 1].P); q.s = s; });
  list.forEach((q, i) => { q.t = list[Math.min(list.length - 1, i + 1)].P.clone().sub(list[Math.max(0, i - 1)].P).normalize(); q.n = V(-q.t.y, q.t.x, 0); });
  return list;
}

function order(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 1080 }), { scene, camera, look, paint } = set, tools = rig(kit, set), DT = 0.004, info = [];
  const runs = [[HILLS, -APART], [[...HILLS].reverse(), APART]].map(([hills, z]) => {
    const list = course(hills, z), read = reader(list), L = list[list.length - 1].s, thin = list.filter((_, i) => i % 6 === 0 || i === list.length - 1);
    tools.track(thin, { length: L, at: (u) => read(u * L), spine: paint.fresh });
    const base = lay(tools, chain(guide(read, [[-15, L + 15]]))), n = Math.round((L - 60) / 175), held = stand(tools, { read, thin, base, spots: Array.from({ length: n + 1 }, (_, i) => [30 + (i * (L - 60)) / n, 60]) });
    // Le mouvement : la pente sous le milieu du train, et une perte par millimètre parcouru, dans les deux sens.
    const table = [], y = (s) => read(clamp(s / L) * L).P.y, start = 80 + MID;
    let s = start, v = 260, far = s, stop = 0;
    for (let i = 0; i < 16 / DT; i++) {
      table.push([s, far]);
      if (s > L + 200) break;
      const slope = read(clamp((s - MID) / L) * L).t.y, drag = Math.abs(v) > 6 ? LOSS * Math.sign(v) : 0;
      v += -G * (slope + drag) * SLOW * DT;
      if (Math.abs(v) < 60 && Math.abs(slope) < LOSS && i > 400) v *= 0.9;
      s += v * SLOW * DT;
      if (s > far) far = s; else if (!stop && i > 400) stop = i * DT;
    }
    const height = (d) => y(start - MID) + (260 * 260) / (2 * G) - LOSS * Math.max(0, d - (start - MID)); // ce que le train peut encore atteindre
    const mark = hose(2.6, new THREE.MeshBasicMaterial({ color: ACCENT })), dots = Array.from({ length: Math.floor((L - 140) / 14) }, (_, i) => { const d = start - MID + i * 14, q = read(d); return V(q.P.x, height(d), z); });
    scene.add(mark);
    info.push({ L: Math.round(L), held: held.held, skipped: held.skipped, stop, end: Math.round(table[table.length - 1][0]) });
    return { L, table, line: open(kit, list), train: tools.train(), mark, dots, start };
  });
  camera.far = 9000;
  camera.updateProjectionMatrix();
  const run = Math.max(...runs.map((r) => r.table.length * DT)), total = Math.min(run, Math.max(...info.map((q) => q.stop)) + 3.4), c = V(0, 120, 30), eye = V(0.2, 0.5, 1).normalize();
  const pose = (time) => {
    const t = time >= total ? total - 0.02 : time, i = Math.floor(t / DT);
    for (const r of runs) {
      const [s, far] = r.table[Math.min(r.table.length - 1, i)], out = s > r.L - 6, m = Math.max(3, Math.min(r.dots.length, Math.ceil((far - r.start) / 14)));
      r.train.show(!out);
      if (!out) r.train.place(r.line.poses(s, kit.legacy.train));
      r.mark.trace(r.dots.slice(0, m));
    }
    look(c.clone().addScaledVector(eye, 5050), c);
  };
  return { scene, camera, pose, total, done: total, blur: 6, fps: 18, info };
}

export const ORDER = { 'element-order': order };
