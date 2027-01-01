/* Le circuit complet proposé par la documentation (directive ::assembly, page layout/classic) :
     classic           le train monte le lift du Legacy Kit, puis enchaîne looping, virage incliné, corkscrew, bosse et virage final
     on-ride-classic   le même tour, vu depuis l'avant du train
   Tracé : circuit-paths.mjs. Le lift, son chevalet et les deux premières têtes viennent de data/scenes/legacy.json ; les autres
   supports, de stand.js. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, rig, reader, frame } from './rig.js';
import { FLOOR, guide, chain, lay } from './ground.js';
import { stand } from './stand.js';
import { drive, ride } from './ride-scene.js';
import { classic } from './circuit-paths.mjs';

const START = 345, END = 150; // les deux premières têtes sont celles du kit, et le bloc du lift porte la fin de la voie

function source(kit) {
  const old = kit.legacy, { line } = classic(old.track.path), points = line.map((q) => ({ P: V(...q.P), t: V(...q.t), n: V(...q.n), s: q.s, k: 0 })), L = points[points.length - 1].s;
  const heads = old.steps[6].parts.filter((l) => l.model === 'tie-mount').slice(0, 2);
  const lift = old.steps[0].parts.filter((l) => !(l.at && Math.abs(l.at[0] - 472) < 1 && Math.abs(l.at[2]) < 5)); // la tête du pied de chevalet portait la voie du kit, qui ne passe plus là
  const data = { ...old, track: { ...old.track, path: line.map((q) => [...q.P, ...q.n]), spine: [[0, line.length - 1]], length: L }, steps: [{ ...old.steps[0], parts: lift }, { parts: heads }, old.steps[11]] };
  const read = reader(points), thin = points.filter((_, i) => i % 3 === 0 || i === points.length - 1);
  const count = Math.floor(L / 9.4), turn = new THREE.Quaternion(), at = Array.from({ length: count }, (_, i) => { const q = read(((i + 0.5) * L) / count); turn.setFromRotationMatrix(frame(q.P, q.n, q.t)); return [...q.P.toArray(), ...turn.toArray()]; });
  data.steps.push({ parts: [{ model: 'tie', instances: at }] });
  const dress = (tools) => {
    const n = Math.round((L - START - END) / 122), spots = Array.from({ length: n + 1 }, (_, i) => [START + (i * (L - START - END)) / n, 70]);
    // La base repart de la dernière plateforme du lift, suit la voie au sol et se referme derrière le bloc du lift, comme dans le kit.
    const ring = chain(guide(read, [V(509.4), [265, 365], V(715, 0, 20), [890, 1745], V(640, 0, 352), V(612, 0, 325), V(606, 0, 290), V(608, 0, 245), V(596, 0, 205), V(560, 0, 188), [2175, L - 105], V(-85.4)]), V(-85.4)), base = lay(tools, ring);
    const legs = [1, -1].flatMap((z) => [[V(182, 23, 48 * z), V(159, 74, 12 * z)], [V(471, 24, 90 * z), V(440, 305, 12 * z)], [V(339, 23, 66 * z), V(455, 145, 60 * z)]]), grounds = [V(184, FLOOR, 51), V(184, FLOOR, -51), V(334, FLOOR, 67), V(334, FLOOR, -67), V(472, FLOOR, 92), V(472, FLOOR, -92), V(472, FLOOR, 0), V(560, FLOOR, 0)];
    return { ...stand(tools, { read, thin, spots, base, legs, grounds }), joints: ring.joints, off: [ring.slack, ring.miss.map((v) => Math.round(v * 10) / 10).join(' ')], types: ring.types.join('') };
  };
  return { data, points, thin, read, L, dress };
}

const gaps = (held, L) => { const at = [150, ...held, L]; return Math.round(Math.max(...at.slice(1).map((s, i) => s - at[i]))); };

/** `view` : le même circuit vu de près ({ eye, at, far, from, to, slow, sway }), pour l'ouverture d'une page (open-scene.js). */
export function circuit(kit, view) {
  const { data, thin, read, L, dress } = source(kit), set = stage({ ...kit, legacy: data }, { fov: 15 }, V(400, 0, 150), 5000, { models: /^(?!chain|tie$)/, black: /./, shade: 820 }), { scene, camera, look, paint } = set;
  const tools = rig(kit, { ...set, paint: { ...paint, built: paint.fresh } }), placed = dress(tools);
  tools.track(thin, { length: L, at: (u) => read(u * L), tie: paint.fresh, spine: paint.fresh });
  const T = data.track, lift = T.lift.map((q) => ({ P: V(...q.slice(0, 3)), n: V(...q.slice(3, 6)), t: V(1, 0, 0) }));
  for (const side of [-1, 1]) { // les rails du lift
    const curve = new THREE.CatmullRomCurve3(lift.map((q) => q.P.clone().add(V(0, 0, (side * T.gauge) / 2))), false, 'centripetal'), m = new THREE.Mesh(new THREE.TubeGeometry(curve, lift.length, T.railRadius, 14), paint.rail);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }
  const { line, total, run, set: go } = drive(kit, scene, tools, data);
  const eye = V(0.45, 0.5, 1).normalize(), c = V(400, 90, 170), points = thin.map((q) => q.P).concat(placed.seats, placed.joints, lift.map((q) => q.P.clone().add(V(0, 28, 0))), [V(-20, 0, 60), V(-20, 0, -60)]);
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
  const STILL = 6.2, pose = (time) => { go(time >= total ? STILL : time); look(c.clone().addScaledVector(eye, far), c); };
  // La vue 3D. Le bouton au marteau la monte dans l'ordre de ses étapes : le lift d'abord, puis la base, les supports dans l'ordre de la voie, la spine, les traverses et les rails.
  const three = () => {
    const r2 = (v) => Math.round(v * 100) / 100, r4 = (v) => Math.round(v * 1e4) / 1e4, p = V(), q = new THREE.Quaternion(), k = V(), T0 = data.track, short = (a) => a.map((v, i) => (i < 3 ? r2(v) : r4(v)));
    const group = (list) => { const by = new Map(); list.forEach(({ model, holder, sy }, n) => { holder.matrix.decompose(p, q, k); const a = short([...p.toArray(), ...q.toArray()]); if (Math.abs(sy - 1) > 1e-3) a.push(r4(sy)); if (!by.has(model)) by.set(model, { model, instances: [], order: [] }); by.get(model).instances.push(a); by.get(model).order.push(n); }); return { parts: [...by.values()] }; };
    const clean = ({ model, at, instances, sy }) => ({ model, ...(at ? { at: short(at) } : {}), ...(instances ? { instances: instances.map(short) } : {}), ...(sy ? { sy } : {}) }), [lower, heads, links, ties] = data.steps, flat = (o) => /^platform/.test(o.model);
    return {
      units: 'mm', model: data.model, extent: 1150, ratio: 1.6, train: data.train, chain: data.chain,
      plates: [{ n: 1, final: true, fov: 15, camera: c.clone().addScaledVector(eye, far).toArray().map(r2), target: c.toArray().map(r2) }],
      track: { gauge: T0.gauge, railRadius: T0.railRadius, spineOffset: T0.spineOffset, spineRadius: T0.spineRadius, path: T0.path.map((a) => short(a)), lift: T0.lift, spine: T0.spine, length: T0.length, liftLength: T0.liftLength },
      steps: [{ parts: lower.parts.map(clean) }, group(tools.made.filter(flat)), group(tools.made.filter((o) => !flat(o))), { parts: [...heads.parts.map(clean), { model: 'spine' }] }, { parts: ties.parts.map(clean) }, { parts: [{ model: 'rail' }] }, { parts: links.parts.map(clean) }],
    };
  };
  return { scene, camera, pose, three, total, done: total, blur: 6, fps: 18, info: { L: Math.round(L), all: Math.round(line.length), run, held: placed.held, skipped: placed.skipped, bare: placed.bare, why: placed.why, off: placed.off, types: placed.types, gap: gaps(placed.held, L), far: Math.round(far) } };
}

export const CIRCUIT = {
  classic: (kit) => circuit(kit),
  'on-ride-classic': (kit) => { const s = source(kit); return ride(kit, s.data, 2, s.dress, 420); },
};
