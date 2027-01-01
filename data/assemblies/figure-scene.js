/* Les boucles des figures (directive ::assembly, page layout/elements) :
     fig-<nom>   un train passe une figure de coaster, au ralenti
   Tracés : figure-paths.mjs. La vitesse est celle que donne la hauteur, sans pertes. Supports : stand.js. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, clamp, rig, reader, open } from './rig.js';
import { guide, chain, lay as ground, branch, row } from './ground.js';
import { stand } from './stand.js';
import { tower } from './tower.js';
import { FIGURES, lay } from './figure-paths.mjs';

/** Le top hat de 65 cm : deux mâts sous le sommet, leurs bras, deux barres, quatre jambes obliques. `row` : les plateformes, et le trou du premier mât. */
export const TALLEST = { masts: [-41, 50.6], arms: [[0, -1, '', 262], [0, -1, '', 455], [1, 1, ''], [1, 1, 'b'], [1, 1, 'c']], links: [240, 436, 560], rakes: [[0, 585, -164.6], [1, 585, 174]], foot: 'd', row: [['c', 'c', 'c', 'a', 'a', 'a', 'c', 'c', 'b'], 3, -41] };
const G = 9810, SLOW = 0.17;

const WAY = 266.4, DOUBLE = [25, 160, 290, 490, 749, 1008, 1208, 1338, 1473]; // les appuis des deux figures à deux inversions
/** `view` : la direction de l'œil ; `every` : l'écart visé entre deux supports ; `ground` : par où passe la base, si elle ne suit pas simplement la voie. */
const LOOK = {
  camelback: { view: [-0.45, 0.32, 1] },
  'top-hat': { view: [-0.45, 0.32, 1] },
  'top-hat-tall': { view: [-0.45, 0.32, 1], tower: { masts: [0], arms: [[0, -1, 'b', 245], [0, 1, 'b']], rakes: [[0, 205, -161], [0, 205, 161]], foot: 'c', row: [['c', 'c', 'b', 'a', 'b', 'c', 'c'], 3, 0] } },
  'top-hat-launch': { view: [-0.62, 0.24, 1], tower: TALLEST },
  bunny: { every: 150, view: [-0.45, 0.32, 1] },
  'double-down': { view: [-0.4, 0.3, 1] },
  helix: { view: [0.5, 0.62, 1], ground: (at, L) => ({ main: [at(-15, 0), at(522, 0)], ring: { from: 366, to: 150, points: [[395, 745]] } }) },
  's-curve': { view: [-0.25, 0.6, 1] },
  overbank: { view: [-1, 0.42, 0.75], ground: (at, L) => ({ main: [[-15, 110], at(180, -6), at(270, 0), at(330, 38), at(350, 98), at(322, 158), at(262, 188), at(200, 192), [L - 130, L + 15]] }) },
  corkscrew: { view: [-1, 0.42, 0.75], ground: (at, L) => ({ main: [[-15, 235], at(290, -4), at(322, 18), at(334, 62), at(332, 112), at(350, 155), at(392, 172), [L - 235, L + 15]] }) },
  'zero-g': { every: 130, view: [-0.5, 0.3, 1], ground: (at) => ({ main: [at(-15, 0), at(880, 0)] }) },
  stall: { every: 150, view: [-0.45, 0.3, 1], tower: { gantry: 3, foot: 'c' }, ground: (at) => ({ main: [at(-15, 0), at(1055, 0)] }) },
  'cobra-roll': { spots: DOUBLE, view: [1, 0.36, 0.4], ground: (at) => ({ main: [at(-10, 0), at(330, 0)], more: [at(-10, WAY), at(330, WAY)], bridge: [at(59, 0), at(59, WAY)] }) },
  'sea-serpent': { spots: DOUBLE, view: [0.45, 0.45, 1], ground: (at) => ({ main: [at(-10, 0), at(330, 0)], more: [at(128, WAY), at(-212, WAY)], bridge: [at(59, 0), at(59, WAY)] }) },
  immelmann: { every: 130, view: [-0.4, 0.3, 1], ground: (at) => ({ main: [at(-480, 30), at(-300, 24), at(-20, 6), at(20, 0), at(300, 0)] }) },
  'dive-loop': { every: 155, view: [-0.4, 0.3, 1], ground: (at) => ({ main: [at(-500, 31), at(-300, 24), at(-20, 6), at(10, 0), at(300, 0)] }) },
  'heartline-roll': { view: [-0.55, 0.34, 1], ground: (at) => ({ main: [at(-15, 0), at(900, 0)] }) },
};

function figure(kit, name) {
  const want = LOOK[name], raw = lay(FIGURES[name]).map((q) => ({ P: V(...q.P), t: V(...q.t), n: V(...q.n), s: q.s, k: 0 }));
  const box = new THREE.Box3().setFromPoints(raw.map((q) => q.P)), mid = box.getCenter(V()), size = box.getSize(V());
  for (const q of raw) { q.P.x -= mid.x; q.P.z -= mid.z; }
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: Math.max(420, 0.62 * Math.hypot(size.x, size.z) + size.y * 0.6) }), { scene, camera, look, paint } = set, tools = rig(kit, set);
  const L = raw[raw.length - 1].s, read = reader(raw), thin = raw.filter((_, i) => i % 4 === 0 || i === raw.length - 1);
  tools.track(thin, { length: L, at: (u) => read(u * L), spine: paint.fresh });

  // La base, sous le tracé, puis les supports, tous les 17 cm environ, là où une tête peut s'appuyer vers le bas ou sur le côté.
  const eye = V(...want.view).normalize(), n = Math.max(2, Math.round((L - 60) / (want.every || 170))), at = (x, z) => V(x - mid.x, 0, z - mid.z);
  const lines = want.ground ? want.ground(at, L, read) : { main: [[-15, L + 15]] }, main = want.tower && want.tower.row ? row(...want.tower.row) : chain(guide(read, lines.main)), base = ground(tools, main), offs = [Math.max(...main.off)];
  if (lines.ring) { // une boucle accrochée à la ligne par une Platform-E et une Platform-D
    const slot = (x) => base.holes.reduce((p, q) => (Math.abs(q.at.x - x) < Math.abs(p.at.x - x) ? q : p)), way = (h) => Math.sign(h.side.z), from = slot(at(lines.ring.from, 0).x), to = slot(at(lines.ring.to, 0).x);
    const start = branch(tools, from, way(from), 'e'), end = branch(tools, to, way(to), 'd'), ring = chain(guide(read, [start, ...lines.ring.points, end]), end), more = ground(tools, ring);
    base.pieces.push(...more.pieces);
    base.holes.push(...more.holes);
    offs.push(ring.slack);
  }
  if (lines.more) { // une seconde ligne, reliée à la première par un pont
    const more = ground(tools, chain(guide(read, lines.more))), slot = (p) => (h) => h.reduce((a, b) => (b.at.distanceTo(p) < a.at.distanceTo(p) ? b : a)), [from, to] = [slot(lines.bridge[0])(base.holes), slot(lines.bridge[1])(more.holes)], way = (h, z) => Math.sign(h.side.z) * z;
    const start = branch(tools, from, way(from, 1), 'e'), end = branch(tools, to, way(to, -1), 'd'), run = end.clone().sub(start), bridge = { types: ['b', 'a', 'b'], joints: [0, 75.2, 121, 196.2].map((d) => start.clone().addScaledVector(run, d / 196.2)) }, link = ground(tools, bridge);
    base.pieces.push(...more.pieces, ...link.pieces);
    base.holes.push(...more.holes, ...link.holes);
    offs.push(run.length() - 196.2, run.x);
  }
  const mast = want.tower ? tower(tools, { read, L, base, options: want.tower }) : null;
  const posts = mast ? mast.legs : [];
  const spots = (want.spots ? want.spots.map((s) => [s, 45]) : Array.from({ length: n + 1 }, (_, i) => [30 + (i * (L - 60)) / n, 60])).filter(([s]) => !mast || s < mast.from - 90 || s > mast.to + 90), { held, skipped, bare, seats } = stand(tools, { read, thin, spots, base, legs: posts, ...(mast && { grounds: mast.grounds, arms: mast.arms }) });

  // Le passage du train : la distance entre l'axe d'une jambe et le gabarit du train, 15 mm de chaque côté et 24 mm au-dessus des rails.
  const gauge = thin.flatMap((q) => { const b = q.t.clone().cross(q.n); return [-15, 15].flatMap((d) => [0, 12, 24].map((h) => q.P.clone().addScaledVector(b, d).addScaledVector(q.n, h))); });
  const free = Math.min(...posts.flatMap(([a, b]) => { const d = b.clone().sub(a), l = d.lengthSq(); return gauge.map((p) => p.distanceTo(a.clone().addScaledVector(d, clamp(p.clone().sub(a).dot(d) / l)))); }));

  // Le train : v² = 2·g·(départ − hauteur).
  const high = box.max.y, start = high + Math.max(26, 0.16 * (high - box.min.y)), DT = 0.004, table = [], train = tools.train(), line = open(kit, raw);
  for (let x = -20; x < L + 150;) { table.push(x); x += Math.sqrt(2 * G * (start - read(clamp(x / L) * L).P.y)) * SLOW * DT; }
  const total = Math.round((table.length * DT + 0.2) * 20) / 20;

  // Le cadre : la figure entière, train et platines compris, au plus près. Quelques passes, à cause de la perspective.
  const c = V(0, size.y / 2, 0), points = posts.map(([, b]) => b.clone().add(V(0, 12, 0))).concat(thin.flatMap((q) => [q.P, q.P.clone().addScaledVector(q.n, 24)]), [...seats, ...base.pieces.flat()].flatMap((g) => [-20, 20].flatMap((d) => [g.clone().add(V(d, 0, 0)), g.clone().add(V(0, 0, d))])));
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
  return { scene, camera, pose, total, done: total, blur: 6, fps: 18, info: { free: Math.round(free * 10) / 10, L: Math.round(L), held, skipped, bare, mast: mast && mast.info, offs, size: size.toArray().map(Math.round) } };
}

export const FIGURE = Object.fromEntries(Object.keys(FIGURES).map((name) => [`fig-${name}`, (kit) => figure(kit, name)]));
