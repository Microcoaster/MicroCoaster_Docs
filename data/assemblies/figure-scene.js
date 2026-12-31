/* Les boucles des figures (directive ::assembly, page layout/elements) :
     fig-<nom>   un train passe une figure de coaster, au ralenti
   Tracés : figure-paths.mjs. La vitesse est celle que donne la hauteur, sans pertes. Supports : stand.js. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, clamp, rig, reader, open } from './rig.js';
import { stand, FLOOR } from './stand.js';
import { FIGURES, lay } from './figure-paths.mjs';

const G = 9810, SLOW = 0.17;

/** `view` : la direction de l'œil. */
const LOOK = {
  camelback: { view: [-0.45, 0.32, 1] },
  'top-hat': { view: [-0.45, 0.32, 1] },
  bunny: { view: [-0.45, 0.32, 1] },
  'double-down': { view: [-0.4, 0.3, 1] },
  helix: { view: [0.5, 0.62, 1] },
  's-curve': { view: [-0.25, 0.6, 1] },
  overbank: { view: [-1, 0.42, 0.75] },
  corkscrew: { view: [-1, 0.42, 0.75] },
  'zero-g': { view: [-0.5, 0.3, 1] },
  immelmann: { view: [-0.4, 0.3, 1] },
  'dive-loop': { view: [-0.4, 0.3, 1] },
  'heartline-roll': { view: [-0.55, 0.34, 1] },
};

function figure(kit, name) {
  const want = LOOK[name], raw = lay(FIGURES[name]).map((q) => ({ P: V(...q.P), t: V(...q.t), n: V(...q.n), s: q.s, k: 0 }));
  const box = new THREE.Box3().setFromPoints(raw.map((q) => q.P)), mid = box.getCenter(V()), size = box.getSize(V());
  for (const q of raw) { q.P.x -= mid.x; q.P.z -= mid.z; }
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: Math.max(420, 0.62 * Math.hypot(size.x, size.z) + size.y * 0.6) }), { scene, camera, look, paint } = set, tools = rig(kit, set);
  const L = raw[raw.length - 1].s, read = reader(raw), thin = raw.filter((_, i) => i % 4 === 0 || i === raw.length - 1);
  tools.track(thin, { length: L, at: (u) => read(u * L), spine: paint.fresh });

  // Les supports, tous les 13 cm environ, là où une tête peut s'appuyer vers le bas ou sur le côté.
  const eye = V(...want.view).normalize(), n = Math.max(2, Math.round((L - 60) / 125));
  const spots = Array.from({ length: n + 1 }, (_, i) => [30 + (i * (L - 60)) / n, i === 0 ? [0, 8, 16] : i === n ? [0, -8, -16] : [0, -10, 10, -20, 20, -30, 30, -40, 40, -50, 50]]), { held, skipped, bare, grounds, feet } = stand(tools, { read, thin, spots });

  // Le train : v² = 2·g·(départ − hauteur).
  const high = box.max.y, start = high + Math.max(26, 0.16 * (high - box.min.y)), DT = 0.004, table = [], train = tools.train(), line = open(kit, raw);
  for (let x = -20; x < L + 150;) { table.push(x); x += Math.sqrt(2 * G * (start - read(clamp(x / L) * L).P.y)) * SLOW * DT; }
  const total = Math.round((table.length * DT + 0.2) * 20) / 20;

  // Le cadre : la figure entière, train et platines compris, au plus près. Quelques passes, à cause de la perspective.
  const c = V(0, size.y / 2, 0), points = thin.flatMap((q) => [q.P, q.P.clone().addScaledVector(q.n, 24)]).concat([...grounds, ...feet].flatMap((g) => [-26, 26].flatMap((d) => [g.clone().add(V(d, -FLOOR, 0)), g.clone().add(V(0, -FLOOR, d))])));
  let far = 2600;
  for (let k = 0; k < 12; k++) {
    look(c.clone().addScaledVector(eye, far), c);
    camera.updateMatrixWorld(true);
    const seen = points.map((p) => p.clone().project(camera)), side = (i) => { const v = seen.map((p) => p.getComponent(i)); return [Math.min(...v), Math.max(...v)]; }, [x0, x1] = side(0), [y0, y1] = side(1), tall = far * Math.tan((15 * Math.PI) / 360);
    c.addScaledVector(V().setFromMatrixColumn(camera.matrixWorld, 0), ((x0 + x1) / 2) * tall * 1.6).addScaledVector(V().setFromMatrixColumn(camera.matrixWorld, 1), ((y0 + y1) / 2) * tall);
    far *= Math.max((x1 - x0) / 2 / 0.9, (y1 - y0) / 2 / 0.86) ** 0.9;
  }
  let deep = 0, still = 0;
  table.forEach((x, i) => { const y = read(clamp((x - 50) / L) * L).P.y; if (x > L * 0.3 && x < L * 0.75 && y > deep) { deep = y; still = i * DT; } });
  const pose = (time) => {
    const t = time >= total ? still : time, x = table[Math.min(table.length - 1, Math.floor(t / DT))], out = x > L - 6 || x < 118;
    train.show(!out);
    if (!out) train.place(line.poses(x, kit.legacy.train));
    look(c.clone().addScaledVector(eye, far), c);
  };
  return { scene, camera, pose, total, done: total, blur: 6, fps: 18, info: { L: Math.round(L), held, skipped, bare, size: size.toArray().map(Math.round) } };
}

export const FIGURE = Object.fromEntries(Object.keys(FIGURES).map((name) => [`fig-${name}`, (kit) => figure(kit, name)]));
