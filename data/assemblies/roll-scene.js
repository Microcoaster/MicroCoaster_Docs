/* La boucle des deux vrilles (directive ::assembly, page layout/physics) :
     roll-axis   la même vrille, autour de la spine puis autour de la heartline, passée par deux trains à la même vitesse
   Derrière chaque train, le trait suit le cœur des passagers du milieu : il fait un tire-bouchon dans un cas, une droite dans
   l'autre. Même longueur de vrille, même hauteur d'entrée. Le temps est ralenti. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage, hose } from './cut-scene.js';
import { V, DROP, ACCENT, clamp, smooth, rig, reader, open, leaves } from './rig.js';
import { guide, chain, lay } from './ground.js';
import { stand } from './stand.js';

const HEART = 17, LOW = 112, IN = 140 + 393, ROLL = 700, OUT = 140 + 393, // trois supports de plus de chaque côté : la voie sort de l'image
   APART = 125, SPEED = 170, MID = 55; // MID : du nez au milieu du train

/** La voie qui se retourne autour d'un axe à `off` mm au-dessus des rails (en dessous s'il est négatif). */
function rolled(off, z) {
  const list = [], long = IN + ROLL + OUT;
  let s = 0;
  for (let x = 0; x <= long; x += 2) {
    const a = 2 * Math.PI * smooth((x - IN) / ROLL), n = V(0, Math.cos(a), Math.sin(a)), P = V(x - long / 2, LOW + off, z).addScaledVector(n, -off);
    if (list.length) s += P.distanceTo(list[list.length - 1].P);
    list.push({ P, n, s, k: 0 });
  }
  list.forEach((q, i) => { q.t = list[Math.min(list.length - 1, i + 1)].P.clone().sub(list[Math.max(0, i - 1)].P).normalize(); q.n.addScaledVector(q.t, -q.n.dot(q.t)).normalize(); });
  return list;
}

function axis(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 620 }), { scene, camera, look, paint } = set, tools = rig(kit, set), info = [];
  const runs = [[-DROP, -APART], [HEART, APART]].map(([off, z]) => {
    const list = rolled(off, z), read = reader(list), L = list[list.length - 1].s, thin = list.filter((_, i) => i % 3 === 0 || i === list.length - 1);
    tools.track(thin, { length: L, at: (u) => read(u * L), spine: paint.fresh });
    const line = [V(-(IN + ROLL + OUT) / 2 - 15, 0, z), V((IN + ROLL + OUT) / 2 + 15, 0, z)], base = lay(tools, chain(guide(read, line))), n = 7;
    const held = stand(tools, { read, thin, base, spots: Array.from({ length: n + 7 }, (_, i) => [423 + ((i - 3) * (L - 846)) / n, 60]) });
    const mark = hose(1.7, new THREE.MeshBasicMaterial({ color: ACCENT })), dots = Array.from({ length: Math.floor((L - 60) / 7) + 1 }, (_, i) => { const q = read(30 + i * 7); return q.P.clone().addScaledVector(q.n, HEART); });
    scene.add(mark);
    info.push({ L: Math.round(L), held: held.held, skipped: held.skipped, bare: held.bare });
    return { L, read, train: tools.train(), course: open(kit, list), mark, dots };
  });
  const box = new THREE.Box3(), c = V(-4, 62, 10), eye = V(-0.3, 0.5, 1).normalize();
  look(c.clone().addScaledVector(eye, 2620), c);
  const from = Math.min(...runs.map((r) => leaves(camera, r.read, r.L / 2, -1))) - 25, to = Math.max(...runs.map((r) => leaves(camera, r.read, r.L / 2, 1))) + 125, go = (to - from) / SPEED, total = go + 1.2;
  const pose = (time) => {
    const t = time >= total ? go * 0.62 : time;
    for (const r of runs) {
      const s = from + (to - from) * Math.min(1, t / go), m = clamp((s - MID - 30) / (r.L - 60)) * (r.dots.length - 1);
      r.train.place(r.course.poses(s, kit.legacy.train));
      r.mark.visible = m > 2;
      if (m > 2) r.mark.trace(r.dots.slice(0, Math.floor(m) + 1));
    }
    look(c.clone().addScaledVector(eye, 2620), c);
  };
  pose(0);
  for (const g of runs[0].train.cars) { g.updateMatrixWorld(true); box.expandByObject(g); }
  return { scene, camera, pose, total, done: total, blur: 6, fps: 20, info: { info, top: box.max.y - LOW, total } };
}

export const ROLL_AXIS = { 'roll-axis': axis };
