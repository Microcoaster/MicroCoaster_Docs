/* Les circuits complets proposés par la documentation (directive ::assembly, pages layout/classic, layout/hills, layout/compact et layout/four-inversions) :
     classic           le train monte le lift du Legacy Kit, puis enchaîne looping, virage incliné, corkscrew, bosse et virage final
     on-ride-classic   le même tour, vu depuis l'avant du train
     hills             tout en bosses, avec les seules pièces du Legacy Kit (`stock` limite la base à ses plateformes)
     compact, four     les deux autres, et leurs tours embarqués
   Tracés : circuit-paths.mjs et layout-paths.mjs. Le lift, son chevalet et les deux premières têtes viennent de data/scenes/legacy.json ; les autres
   supports, de stand.js. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, clamp, rig, reader, frame } from './rig.js';
import { FLOOR, guide, chain, lay } from './ground.js';
import { stand } from './stand.js';
import { drive, ride } from './ride-scene.js';
import { classic } from './circuit-paths.mjs';
import { LAYOUTS } from './layout-paths.mjs';

const END = 150; // le bloc du lift porte la fin de la voie
const at = (l) => l.at || [1e9, 0, 0], flat = (l) => /^platform/.test(l.model), mounts = (step) => step.parts.filter((l) => l.model === 'tie-mount');

/* La ligne au sol sous une figure qui se retourne : le tracé vu de dessus, arrondi sur `reach` millimètres de part et d'autre. */
const under = (read, from, to, reach) => Array.from({ length: Math.floor((to - from) / 20) + 1 }, (_, i) => { const p = V(), N = 20; for (let k = 0; k <= N; k++) p.add(read(from + i * 20 + (k / N - 0.5) * 2 * reach).P); return p.divideScalar(N + 1).setY(0); });

/* Ce qui change d'un circuit à l'autre : le kit dont vient le lift, les pièces gardées autour de lui, les têtes gardées dans la descente, la
   première abscisse à porter, l'écart entre deux supports, la ligne au sol, et les tubes et les Fundament déjà là. */
export const PLANS = {
  classic: {
    raise: [[3, -140, -20], [5, 1490, 1740]],
    kit: 'legacy', path: classic, start: 345, step: 122, extent: 1150, shade: 820, still: 6.2, c: V(400, 90, 170),
    lift: (steps) => steps[0].parts.filter((l) => !(l.at && Math.abs(l.at[0] - 472) < 1 && Math.abs(l.at[2]) < 5)), // la tête du pied de chevalet portait la voie du kit, qui ne passe plus là
    heads: (steps) => mounts(steps[6]).slice(0, 2),
    // La base repart de la dernière plateforme du lift, suit la voie au sol et se referme derrière le bloc du lift, comme dans le kit.
    ring: (L) => [V(509.4), [265, 365], V(715, 0, 20), [890, 1745], V(640, 0, 352), V(612, 0, 325), V(606, 0, 290), V(608, 0, 245), V(596, 0, 205), V(560, 0, 188), [2175, L - 105], V(-85.4)],
    legs: [1, -1].flatMap((z) => [[V(182, 23, 48 * z), V(159, 74, 12 * z)], [V(471, 24, 90 * z), V(440, 305, 12 * z)], [V(339, 23, 66 * z), V(455, 145, 60 * z)]]),
    grounds: [V(184, FLOOR, 51), V(184, FLOOR, -51), V(334, FLOOR, 67), V(334, FLOOR, -67), V(472, FLOOR, 92), V(472, FLOOR, -92), V(472, FLOOR, 0), V(560, FLOOR, 0)],
  },
  hills: {
    raise: [[3, -40, -210]], tilt: 60, slip: 60, spots: [374, 485, 600, 740, 870, 1045, 1172, 1383, 1317, 1572, 1470, 1723, 1900, 2040, 2160, 2280], kit: 'legacy', path: LAYOUTS.hills, start: 345, step: 130, extent: 1000, shade: 800, still: 6.2, c: V(350, 90, 170), stock: { a: 25, b: 10, c: 2 },
    lift: (steps) => PLANS.classic.lift(steps), heads: (steps) => PLANS.classic.heads(steps),
    ring: (L) => [V(509.4), [265, L - 105], V(-85.4)],
    get legs() { return PLANS.classic.legs; }, get grounds() { return PLANS.classic.grounds; },
  },
  compact: {
    raise: [[3, -140, -20]], kit: 'starter', path: LAYOUTS.compact, start: 24, step: 125, extent: 900, shade: 700, still: 5, c: V(250, 80, 95),
    lift: (steps) => steps[0].parts.filter((l) => l.model.startsWith('lift') || (at(l)[0] < 300 && Math.abs(at(l)[2]) < (flat(l) ? 10 : 70))),
    heads: () => [],
    ring: (L) => [V(296, 0, 2.6), V(420), [170, L - 105], V(-85.4)],
    legs: [[V(257.8, 23, -65), V(218.9, 178, -12)], [V(253.2, 23, 68.5), V(218.9, 178, 12)]],
    grounds: [V(257.8, FLOOR, -65), V(253.2, FLOOR, 68.5)],
  },
  four: {
    raise: [[3, -140, -20]], kit: 'plus', path: LAYOUTS.four, slip: 40, spots: [650, 745, 1036, 1330, 1477, 1640, 1815, 1980, 2147, 2300, 2423, 2561, 2730, 3026, 3165, 3300, 3450, 3660, 3960, 4180, 4337, 4490, 4650, 4846], extent: 2300, shade: 1500, still: 9, c: V(780, 150, 260),
    lift: (steps) => steps.slice(0, 5).flatMap((s) => s.parts).filter((l) => l.model.startsWith('lift') || (at(l)[0] > 100 && at(l)[0] < 870 && (flat(l) ? Math.abs(at(l)[2]) < 2 : Math.abs(at(l)[2]) < 95 && at(l)[0] < 800 && (at(l)[0] < 700 || at(l)[2] < 20) && !(at(l)[0] > 605 && at(l)[0] < 615 && Math.abs(at(l)[2]) < 15)))),
    heads: (steps) => mounts(steps[5]).slice(0, 1),
    ring: (L, m, read) => [V(861), ...under(read, m.loop + 60, m.hop - 20, 200), [m.hop - 20, m.screws - 60], ...under(read, m.screws - 60, m.last, 150), [m.last, L - 105], V(-85.4)],
    legs: [1, -1].flatMap((z) => [[V(184, 23, 48 * z), V(159, 74, 12 * z)], [V(271, 24, 65 * z), V(276, 201, 18 * z)], [V(335, 24, 91 * z), V(398, 332, 18 * z)], [V(609, 24, 91 * z), V(552, 427, 12 * z)], [z > 0 ? V(476, 23, 67) : V(754, 21, -67), V(590, 156, 67 * z)]]),
    grounds: [1, -1].flatMap((z) => [V(184, FLOOR, 51 * z), V(271, FLOOR, 67 * z), V(334, FLOOR, 92 * z), V(610, FLOOR, 92 * z)]).concat([V(472, FLOOR, 67), V(760, FLOOR, -67), V(792, FLOOR, 0)]),
  },
};

/** Quelques endroits remontés de quelques millimètres, à la hauteur que donnent deux Joint-A dans une plateforme. `raise` : [hauteur, début, fin] le long de la voie ; un début négatif se compte avant le repère `last`, une fin négative avant le lift. */
function lifted({ line, marks }, raise = []) {
  const L = line[line.length - 1].s, soft = (x) => { const u = clamp(x); return u * u * (3 - 2 * u); };
  const up = (s) => raise.reduce((y, [dy, a, b]) => y + dy * soft((s - (a < 0 ? marks.last + a : a)) / 110) * soft(((b < 0 ? L + b : b) - s) / 110), 0);
  return { marks, line: line.map((q) => ({ ...q, P: [q.P[0], q.P[1] + up(q.s), q.P[2]] })) };
}

function source(kit, plan = PLANS.classic) {
  const old = kit[plan.kit], { line, marks } = lifted(plan.path(old.track.path), plan.raise), points = line.map((q) => ({ P: V(...q.P), t: V(...q.t), n: V(...q.n), s: q.s, k: 0 })), L = points[points.length - 1].s;
  const heads = plan.heads(old.steps), lift = plan.lift(old.steps), START = plan.start;
  const data = { ...old, track: { ...old.track, path: line.map((q) => [...q.P, ...q.n]), spine: [[0, line.length - 1]], length: L }, steps: [{ ...old.steps[0], parts: lift }, { parts: heads }, old.steps.find((s) => s.parts.some((l) => l.model === 'chain-link'))] };
  const read = reader(points), thin = points.filter((_, i) => i % 3 === 0 || i === points.length - 1);
  const count = Math.floor(L / 9.4), turn = new THREE.Quaternion(), ties = Array.from({ length: count }, (_, i) => { const q = read(((i + 0.5) * L) / count); turn.setFromRotationMatrix(frame(q.P, q.n, q.t)); return [...q.P.toArray(), ...turn.toArray()]; });
  data.steps.push({ parts: [{ model: 'tie', instances: ties }] });
  const dress = (tools) => {
    const n = Math.round((L - START - END) / plan.step), spots = plan.spots ? plan.spots.map((v) => [v, plan.slip]) : Array.from({ length: n + 1 }, (_, i) => [START + (i * (L - START - END)) / n, 70]);
    const ring = chain(guide(read, plan.ring(L, marks, read)), V(-85.4), plan.stock), base = lay(tools, ring);
    return { ...stand(tools, { fit: 4, tilt: plan.tilt, read, thin, spots, base, legs: [...plan.legs], grounds: plan.grounds }), joints: ring.joints, off: [ring.slack, ring.miss.map((v) => Math.round(v * 10) / 10).join(' ')], types: ring.types.join('') };
  };
  return { data, points, thin, read, L, dress, marks };
}

const gaps = (held, L) => { const at = [150, ...held, L]; return Math.round(Math.max(...at.slice(1).map((s, i) => s - at[i]))); };

/** `view` : le même circuit vu de près ({ eye, at, far, from, to, slow, sway }), pour l'ouverture d'une page (open-scene.js). */
export function circuit(kit, view, plan = PLANS.classic) {
  const { data, thin, read, L, dress, marks } = source(kit, plan), set = stage({ ...kit, legacy: data }, { fov: 15 }, plan.c, 5000, { models: /^(?!chain|tie$)/, black: /./, shade: plan.shade }), { scene, camera, look, paint } = set;
  camera.far = 15000;
  camera.updateProjectionMatrix();
  const tools = rig(kit, { ...set, paint: { ...paint, built: paint.fresh } }), placed = dress(tools);
  // La fiche du circuit : les pièces du lift, reprises du kit, et celles du tour (src/figures.js en déduit ce qui manque au kit).
  const fixed = data.steps.slice(0, 2).flatMap((st) => st.parts).flatMap((l) => Array.from({ length: l.instances ? l.instances.length : 1 }, () => ({ model: l.model })));
  const sheet = { ...tools.sheet(tools.made.concat(fixed), L, 0, [['loop', placed.types]], placed.plan), kit: plan.kit, heads: data.steps[1].parts.length, tubes: undefined };
  tools.track(thin, { length: L, at: (u) => read(u * L), tie: paint.fresh, spine: paint.fresh });
  const T = data.track, lift = T.lift.map((q) => ({ P: V(...q.slice(0, 3)), n: V(...q.slice(3, 6)), t: V(1, 0, 0) }));
  for (const side of [-1, 1]) { // les rails du lift
    const curve = new THREE.CatmullRomCurve3(lift.map((q) => q.P.clone().add(V(0, 0, (side * T.gauge) / 2))), false, 'centripetal'), m = new THREE.Mesh(new THREE.TubeGeometry(curve, lift.length, T.railRadius, 14), paint.rail);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }
  const { line, total, run, set: go } = drive(kit, scene, tools, data, 420, 18); // le train ne s'arrête jamais : la boucle se referme en plein mouvement
  const eye = V(...(plan.eye || [0.45, 0.5, 1])).normalize(), c = plan.c.clone(), points = thin.map((q) => q.P).concat(placed.seats, placed.joints, lift.map((q) => q.P.clone().add(V(0, 28, 0))), [V(-20, 0, 60), V(-20, 0, -60)]);
  let far = 4000;
  for (let k = 0; k < 14; k++) {
    look(c.clone().addScaledVector(eye, far), c);
    camera.updateMatrixWorld(true);
    const seen = points.map((p) => p.clone().project(camera)), side = (i) => { const v = seen.map((p) => p.getComponent(i)); return [Math.min(...v), Math.max(...v)]; }, [x0, x1] = side(0), [y0, y1] = side(1), tall = far * Math.tan((15 * Math.PI) / 360);
    c.addScaledVector(V().setFromMatrixColumn(camera.matrixWorld, 0), ((x0 + x1) / 2) * tall * 1.6).addScaledVector(V().setFromMatrixColumn(camera.matrixWorld, 1), ((y0 + y1) / 2) * tall);
    far *= Math.max((x1 - x0) / 2 / 0.92, (y1 - y0) / 2 / 0.88) ** 0.9;
  }
  if (view) { // l'œil revient à sa place à la fin, et le train est hors du cadre au début comme à la fin : la boucle ne se voit pas
    const at = V(...view.at), dir = V(...view.eye).normalize(), span = (view.to - view.from) * view.slow, axis = V(0, 1, 0);
    const pose = (time) => { go(view.from + time / view.slow); look(at.clone().addScaledVector(dir.clone().applyAxisAngle(axis, view.sway * Math.sin((2 * Math.PI * time) / span)), view.far), at); };
    return { scene, camera, pose, total: span, done: span * 0.5, blur: 6, fps: 20 };
  }
  const STILL = plan.still, pose = (time) => { go(time >= total ? STILL : time); look(c.clone().addScaledVector(eye, far), c); };
  // La vue 3D. Le bouton au marteau la monte dans l'ordre de ses étapes : le lift d'abord, puis la base, les supports dans l'ordre de la voie, la spine, les traverses et les rails.
  const three = () => {
    const r2 = (v) => Math.round(v * 100) / 100, r4 = (v) => Math.round(v * 1e4) / 1e4, p = V(), q = new THREE.Quaternion(), k = V(), T0 = data.track, short = (a) => a.map((v, i) => (i < 3 ? r2(v) : r4(v)));
    const group = (list) => { const by = new Map(); list.forEach(({ model, holder, sy }, n) => { holder.matrix.decompose(p, q, k); const a = short([...p.toArray(), ...q.toArray()]); if (Math.abs(sy - 1) > 1e-3) a.push(r4(sy)); if (!by.has(model)) by.set(model, { model, instances: [], order: [] }); by.get(model).instances.push(a); by.get(model).order.push(n); }); return { parts: [...by.values()] }; };
    const clean = ({ model, at, instances, sy }) => ({ model, ...(at ? { at: short(at) } : {}), ...(instances ? { instances: instances.map(short) } : {}), ...(sy ? { sy } : {}) }), [lower, heads, links, ties] = data.steps;
    return {
      units: 'mm', model: data.model, extent: plan.extent, ratio: 1.6, train: data.train, chain: data.chain,
      plates: [{ n: 1, final: true, fov: 15, camera: c.clone().addScaledVector(eye, far).toArray().map(r2), target: c.toArray().map(r2) }],
      track: { gauge: T0.gauge, railRadius: T0.railRadius, spineOffset: T0.spineOffset, spineRadius: T0.spineRadius, path: T0.path.map((a) => short(a)), lift: T0.lift, spine: T0.spine, length: T0.length, liftLength: T0.liftLength },
      steps: [{ parts: lower.parts.map(clean) }, group(tools.made.filter(flat)), group(tools.made.filter((o) => !flat(o))), { parts: [...heads.parts.map(clean), { model: 'spine' }] }, { parts: ties.parts.map(clean) }, { parts: [{ model: 'rail' }] }, { parts: links.parts.map(clean) }],
    };
  };
  return { scene, camera, pose, three, total, done: total, blur: 6, fps: 18, loop: true, info: { sheet, tubes: tools.made.filter((o) => o.stretch !== undefined && o.made !== false).map((o) => [o.model.slice(8), Math.round(o.stretch * 1000) / 10]), free: 0, marks, L: Math.round(L), all: Math.round(line.length), run, held: placed.held, skipped: placed.skipped, bare: placed.bare, why: placed.why, off: placed.off, types: placed.types, gap: gaps(placed.held, L), far: Math.round(far) } };
}

export const CIRCUIT = {
  classic: (kit) => circuit(kit),
  hills: (kit) => circuit(kit, null, PLANS.hills),
  compact: (kit) => circuit(kit, null, PLANS.compact),
  four: (kit) => circuit(kit, null, PLANS.four),
  ...Object.fromEntries(Object.keys(PLANS).map((id) => [`on-ride-${id}`, (kit) => { const s = source(kit, PLANS[id]); return ride(kit, s.data, 2, s.dress, 420); }])),
};
