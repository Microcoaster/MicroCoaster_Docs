/* Les boucles des figures (directive ::assembly, page layout/elements) :
     fig-<nom>   un train passe une figure de coaster, au ralenti
   Tracés : figure-paths.mjs. La vitesse est celle que donne la hauteur, sans pertes. Supports : stand.js. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, clamp, rig, reader, open } from './rig.js';
import { guide, chain, lay as ground, branch, row, elbow, FLOOR } from './ground.js';
import { stand } from './stand.js';
import { tower } from './tower.js';
import { FIGURES, lay } from './figure-paths.mjs';
import { three } from './three.js';

/** Le top hat de 65 cm : quatre jambes du sommet au sol, deux barres, et deux chevalets bas. `row` : les plateformes, et le trou de la pièce `k`. */
export const TALLEST = { quad: [[-302.8, 500], [312.2, 500]], tips: [40, 25.5], foot: 'd', row: [['c', 'c', 'c', 'a', 'a', 'a', 'c', 'c', 'b'], 3, -41] };
export const TALLEST_SPOTS = [[29, 30], [170, 30], [452, 30], [1522, 40], [1795, 30], [1947, 20]];
const G = 9810, SLOW = 0.17, WEAR = 0.06; // ce que les roues et l'air prennent au train : 6 mm de hauteur tous les 100 mm de voie

const WAY = 266.4, DOUBLE = [25, 160, 290, 490, 749, 1008, 1208, 1338, 1473]; // les appuis des deux figures à deux inversions
/** `view` : la direction de l'œil ; `every` : l'écart visé entre deux supports ; `ground` : par où passe la base, si elle ne suit pas simplement la voie. */
const LOOK = {
  camelback: { view: [-0.45, 0.32, 1] },
  'top-hat': { view: [-0.45, 0.32, 1] },
  'top-hat-tall': { view: [-0.45, 0.32, 1], tower: { quad: [[-161, 205], [161, 205]], tips: [43, 25], foot: 'c', row: [['c', 'c', 'b', 'a', 'b', 'c', 'c'], 3, 0] } },
  'top-hat-launch': { view: [-0.62, 0.24, 1], tower: TALLEST, spots: TALLEST_SPOTS },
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
  immelmann: { every: 130, view: [-0.4, 0.3, 1], ground: (at) => ({ main: [at(-480, 0), at(300, 0)] }) },
  'dive-loop': { every: 155, view: [-0.4, 0.3, 1], ground: (at) => ({ main: [at(-500, 0), at(300, 0)] }) },
  'heartline-roll': { view: [-0.55, 0.34, 1], ground: (at) => ({ main: [at(-15, 0), at(900, 0)] }) },
};

/** La place que prend la base, en millimètres : [longueur, largeur], demi-largeur des pièces comprise. */
const footprint = (points) => ['x', 'z'].map((k) => { const v = points.map((p) => p[k]); return Math.round(Math.max(...v) - Math.min(...v) + 34); });

/** `make` : au lieu d'une voie finie, sa pose, geste par geste, avant le passage du train (shape-scene.js). */
export function figure(kit, name, make, mine) { // `mine` : un tracé et une prise de vue à soi, { path, look }
  const want = mine ? mine.look : LOOK[name], raw = lay(mine ? mine.path : FIGURES[name]).map((q) => ({ P: V(...q.P), t: V(...q.t), n: V(...q.n), s: q.s, k: 0 }));
  const box = new THREE.Box3().setFromPoints(raw.map((q) => q.P)), mid = box.getCenter(V()), size = box.getSize(V());
  for (const q of raw) { q.P.x -= mid.x; q.P.z -= mid.z; }
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: Math.max(420, 0.62 * Math.hypot(size.x, size.z) + size.y * 0.6) }), { scene, camera, look, paint } = set, tools = rig(kit, { ...set, paint: { ...paint, built: paint.fresh } });
  const L = raw[raw.length - 1].s, read = reader(raw), thin = raw.filter((_, i) => i % 4 === 0 || i === raw.length - 1);

  // La base, sous le tracé, puis les supports, tous les 17 cm environ, là où une tête peut s'appuyer vers le bas ou sur le côté.
  const eye = V(...want.view).normalize(), n = Math.max(2, Math.round((L - 60) / (want.every || 170))), at = (x, z) => V(x - mid.x, 0, z - mid.z);
  const lines = want.ground ? want.ground(at, L, read) : { main: [[-15, L + 15]] }, main = want.tower && want.tower.row ? row(...want.tower.row) : chain(guide(read, lines.main)), base = ground(tools, main), ends = [main], lanes = [['main', main.types.join('')]], offs = [Math.max(...main.off)];
  if (lines.ring) { // une boucle accrochée à la ligne par une Platform-E et une Platform-D
    const slot = (x) => base.holes.reduce((p, q) => (Math.abs(q.at.x - x) < Math.abs(p.at.x - x) ? q : p)), way = (h) => Math.sign(h.side.z), from = slot(at(lines.ring.from, 0).x), to = slot(at(lines.ring.to, 0).x);
    const start = branch(tools, from, way(from), 'e'), end = branch(tools, to, way(to), 'd'), ring = chain(guide(read, [start, ...lines.ring.points, end]), end), more = ground(tools, ring);
    base.pieces.push(...more.pieces);
    base.holes.push(...more.holes);
    offs.push(ring.slack);
    lanes.push(['ring', ring.types.join('')]);
  }
  if (lines.more) { // une seconde ligne, reliée à la première par un pont
    const second = chain(guide(read, lines.more)), more = ground(tools, second), slot = (p) => (h) => h.reduce((a, b) => (b.at.distanceTo(p) < a.at.distanceTo(p) ? b : a)), [from, to] = [slot(lines.bridge[0])(base.holes), slot(lines.bridge[1])(more.holes)], way = (h, z) => Math.sign(h.side.z) * z;
    const start = branch(tools, from, way(from, 1), 'e'), end = branch(tools, to, way(to, -1), 'd'), run = end.clone().sub(start), bridge = { types: ['b', 'a', 'b'], joints: [0, 75.2, 121, 196.2].map((d) => start.clone().addScaledVector(run, d / 196.2)) }, link = ground(tools, bridge);
    ends.push(second);
    base.pieces.push(...more.pieces, ...link.pieces);
    base.holes.push(...more.holes, ...link.holes);
    offs.push(run.length() - 196.2, run.x);
    lanes.push(['second', second.types.join('')], ['bridge', 'bab']);
  }
  const marks = []; // où commence chaque support, pour son montage animé (build-scene.js)
  if (make) tools.mark = (name) => { const last = marks.length ? marks[marks.length - 1][1] : 'base'; marks.push([tools.made.length, name || 'base']); return last; };
  const mast = want.tower ? tower(tools, { read, L, base, options: want.tower }) : null;
  const posts = mast ? mast.legs : [], arms = mast ? mast.arms : [];
  const spots = (want.spots ? want.spots.map((s) => (Array.isArray(s) ? s : [s, 45])) : Array.from({ length: n + 1 }, (_, i) => [30 + (i * (L - 60)) / n, 60])).filter(([s]) => !mast || s < mast.from - 90 || s > mast.to + 90), { held, skipped, bare, seats, plan } = stand(tools, { fit: true, read, thin, spots, base, legs: posts, ...(mast && { grounds: mast.grounds }), arms });

  const own = tools.made.slice(); // les pièces de la figure seule, sans ses approches
  const sheet = { ...tools.sheet(own, L, size.y, lanes, plan.concat(mast ? mast.plan : [])), ends: [0, L].map((s) => Math.round(read(s).P.y)), box: footprint([...base.pieces.flat(), ...seats]), bend: [main, ...ends.slice(1)].some((g) => g.joints.some((p, i, l) => i > 1 && p.clone().sub(l[i - 1]).angleTo(l[i - 1].clone().sub(l[i - 2])) > 0.07)) };
  delete tools.mark;

  // Le passage du train : la distance entre l'axe d'une jambe et le gabarit du train, 15 mm de chaque côté et 24 mm au-dessus des rails.
  const gauge = thin.flatMap((q) => { const b = q.t.clone().cross(q.n); return [-15, 15].flatMap((d) => [0, 12, 24].map((h) => q.P.clone().addScaledVector(b, d).addScaledVector(q.n, h))); });
  const free = Math.min(...posts.flatMap(([a, b]) => { const d = b.clone().sub(a), l = d.lengthSq(); return gauge.map((p) => p.distanceTo(a.clone().addScaledVector(d, clamp(p.clone().sub(a).dot(d) / l)))); }));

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

  // Les approches : la voie continue tout droit, avec sa base et ses supports, jusque derrière le bord de l'image. Le train entre et
  // sort donc par le bord. Dans la vue 3D, où l'on peut reculer, les bouts se fondent dans le décor (MIST, puis HIDE invisible).
  const MIST = 200, HIDE = 160, seats2 = seats.slice(), spots2 = [], roots = new Map();
  camera.updateMatrixWorld(true);
  const edge = (make && make.edge) || 1.03, away = (dir) => {
    for (let d = 20; d < 1500; d += 10) { const q = read((dir < 0 ? 0 : L) + dir * d), v = [q.P, q.P.clone().addScaledVector(q.n, 26), elbow(q)].map((p) => p.clone().project(camera)); if (v.every((p) => Math.max(Math.abs(p.x), Math.abs(p.y)) > edge)) return d; }
    return 1500;
  };
  const out = [away(-1), away(1)], from = -out[0] - MIST - HIDE - (want.beyond || 0), to = L + out[1] + MIST + HIDE + (want.beyond || 0) + ((make && make.more) || 0);
  for (const [edge, dir, far2] of [[0, -1, from], [L, 1, to]]) {
    const foot = elbow(read(edge + dir * 40)), goal = elbow(read(far2)), tips = ends.flatMap((g) => [g.joints[0], g.joints[g.joints.length - 1]]), tip = tips.reduce((p, q) => (q.distanceTo(foot) < p.distanceTo(foot) ? q : p));
    if (!roots.has(tip) || roots.get(tip).goal.distanceTo(tip) < goal.distanceTo(tip)) roots.set(tip, { goal, u: goal.clone().sub(foot).normalize(), first: ends.some((g) => g.joints[0] === tip) });
    for (let s = edge + dir * 110; dir * (far2 - s) > HIDE; s += dir * 150) spots2.push([s, 45]);
  }
  for (const [tip, { goal, first, u }] of roots) { // la première pièce rejoint l'axe de la voie, les suivantes le suivent
    const gap = goal.clone().sub(tip).setY(0), side = gap.clone().addScaledVector(u, -gap.dot(u)), next = tip.clone().add(side).addScaledVector(u, Math.sqrt(138.2 ** 2 - side.lengthSq())), n = Math.ceil(gap.length() / 138.2), joints = Array.from({ length: n + 1 }, (_, i) => (i ? next.clone().addScaledVector(u, (i - 1) * 138.2) : tip.clone())), more = ground(tools, { types: Array(n).fill('c'), joints: first ? joints.reverse() : joints });
    base.pieces.push(...more.pieces);
    base.holes.push(...more.holes);
  }
  const wide = (k) => Array.from({ length: Math.floor((to - from) / k) + 1 }, (_, i) => { const s = from + i * k, q = read(s); q.s = s; return q; }), long = wide(4), COUNT = Math.round((to - from) / 9.4);
  const added = stand(tools, { fit: true, read, thin: wide(8), spots: spots2, base, legs: posts, grounds: seats2, arms });
  const made = make && make({ tools: { ...tools, scene }, paint, read, from, to, L, own, marks, tips: [main.joints[0], main.joints[main.joints.length - 1]] });
  if (!made) tools.track(long, { count: COUNT, at: (u) => read(from + u * (to - from)), spine: paint.fresh });

  // Le train : v² = 2·g·(départ − hauteur).
  // L'élan : juste de quoi passer le point le plus difficile, hauteur et voie déjà parcourue comprises. Le train sort donc moins vite qu'il n'entre, sans jamais se traîner : plus de la moitié de sa vitesse lui reste (`rest`).
  const high = box.max.y, hard = Math.max(...Array.from({ length: 401 }, (_, i) => read((i / 400) * L).P.y + (WEAR * i * L) / 400)), rest = (read(L).P.y + WEAR * (L + 600) - 0.32 * (read(0).P.y - WEAR * 500)) / 0.68, start = Math.max(hard + Math.max(26, 0.16 * (high - box.min.y)), rest), DT = 0.004, TAIL = 125, train = tools.train(), line = open(kit, long);
  const march = (a, b) => { const list = []; for (let x = a; x < b;) { list.push(x); x += Math.sqrt(2 * G * (start - WEAR * x - read(clamp(x / L) * L).P.y)) * (want.slow || SLOW) * DT; } return list; };
  const table = march(-out[0] - 25, L + out[1] + TAIL), total = Math.round((table.length * DT + 0.15) * 20) / 20;
  let deep = 0, still = 0;
  table.forEach((x, i) => { const y = read(clamp((x - 50) / L) * L).P.y; if (x > L * 0.3 && x < L * 0.75 && y > deep) { deep = y; still = i * DT; } });
  const pose = (time) => {
    const t = time >= total ? still : time, x = table[Math.min(table.length - 1, Math.floor(t / DT))], k = x - from;
    train.place(line.poses(k, kit.legacy.train));
    if (want.follow) return want.follow({ look, read, x, u: t / total });
    look(c.clone().addScaledVector(eye, far), c);
  };
  if (made) {
    const { start: go, shot } = made;
    return { scene, camera, pose: (time) => { made.pose(time); pose(clamp((time - go) / total) * total * 0.9999); if (shot) train.show(time >= go), shot(time, { look, c, eye, far }); }, total: go + total, done: go + still, blur: 6, fps: 18 };
  }
  const views = () => {
    const walk = march(-out[0] - MIST - 25, L + out[1] + MIST + TAIL), STEP = 10;
    return three(kit, { tools, read, from, to, ties: COUNT, run: { step: DT * STEP, still: (walk.indexOf(walk.find((x) => x >= table[Math.floor(still / DT)])) * DT), at: walk.filter((_, i) => i % STEP === 0) }, fades: [-1, 1].map((dir) => { const q = read((dir < 0 ? -out[0] : L + out[1]) + dir * MIST); return { at: q.P, out: q.t.clone().multiplyScalar(dir) }; }), eye: c.clone().addScaledVector(eye, far), aim: c, floor: kit.deep && -9.9 * (kit.deep - 1), extent: Math.max(size.x, size.z) / 2 + 420 });
  };
  return { scene, camera, pose, three: views, total, done: total, blur: 6, shutter: want.follow && 0.25, fps: 18, info: { sheet, tubes: own.filter((o) => o.stretch !== undefined).map((o) => [o.model.slice(8), Math.round(o.stretch * 1000) / 10]), out, more: added.skipped, loose: added.bare, free: Math.round(free * 10) / 10, L: Math.round(L), held, skipped, bare, mast: mast && mast.info, offs, size: size.toArray().map(Math.round) } };
}

export const FIGURE = Object.fromEntries(Object.keys(FIGURES).map((name) => [`fig-${name}`, (kit) => figure(kit, name)]));
