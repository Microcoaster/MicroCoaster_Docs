/* La vue 3D d'une figure, pour le bouton « Voir en 3D » de la page : les mêmes pièces, la même voie et la même marche que sa boucle
   animée, écrites dans data/scenes/<id>.json par `render.mjs --scene <id>` et lues par assets/js/scene.js. */

import * as THREE from '/vendor/three/three.module.min.js';

const r2 = (v) => Math.round(v * 100) / 100, r4 = (v) => Math.round(v * 1e4) / 1e4;

/** `read(s)` : la voie ; `from`, `to` : ses bouts ; `ties` : combien de traverses ; `run` : { step, at } la place du nez, pas à pas ;
    `fades` : les bouts qui se fondent dans le décor, [{ at, out }]. `eye`, `aim`, `fov` : la prise de vue. */
export function three(kit, { tools, read, from, to, ties, run, fades, eye, aim, fov = 15, extent }) {
  const by = new Map(), p = new THREE.Vector3(), q = new THREE.Quaternion(), k = new THREE.Vector3();
  for (const { model, holder, sy } of tools.made) {
    holder.matrix.decompose(p, q, k);
    const a = [r2(p.x), r2(p.y), r2(p.z), r4(q.x), r4(q.y), r4(q.z), r4(q.w)];
    if (Math.abs(sy - 1) > 1e-3) a.push(r4(sy));
    if (!by.has(model)) by.set(model, []);
    by.get(model).push(a);
  }
  const L = to - from, n = Math.round(L / 6), line = Array.from({ length: n + 1 }, (_, i) => { const s = read(from + (L * i) / n); return [s.P.x, s.P.y, s.P.z].map(r2).concat([s.n.x, s.n.y, s.n.z].map(r4)); });
  const tie = Array.from({ length: ties }, (_, i) => { const s = read(from + (L * (i + 0.5)) / ties), y = s.n.clone().normalize(), x = s.t.clone().addScaledVector(y, -s.t.dot(y)).normalize(); p.copy(s.P); q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))); return [p.x, p.y, p.z].map(r2).concat([q.x, q.y, q.z, q.w].map(r4)); });
  return {
    units: 'mm', model: kit.legacy.model, extent: Math.round(extent), ratio: 1.6, train: kit.legacy.train,
    plates: [{ n: 1, final: true, fov, camera: eye.toArray().map(r2), target: aim.toArray().map(r2) }],
    track: { gauge: 18, railRadius: 1.7, spineOffset: -10.8, spineRadius: 2, line },
    run: { step: run.step, still: r2(run.still), at: run.at.map((s) => Math.round((s - from) * 10) / 10) },
    fades: fades.map((f) => ({ at: f.at.toArray().map(r2), out: f.out.toArray().map(r4) })),
    steps: [{ n: 1, parts: [...by].map(([name, instances]) => ({ model: name, plate: 1, instances })).concat([{ model: 'tie', plate: 1, instances: tie }, { model: 'spine', plate: 1 }, { model: 'rail', plate: 1 }]) }],
  };
}

/** Le montage d'une figure dans la vue 3D : chaque pièce reçoit l'instant où elle se pose (`from`). Les plateformes du milieu vers les
    bouts, puis tout le reste de bas en haut, la spine, les traverses et les rails ; `build` : { total, fall, high } pour scene.js. */
export function rise(kit, data, { ground = 2.6, posts = 11 } = {}) {
  const parts = data.steps[0].parts, box = new Map(), low = (model, a) => {
    if (!box.has(model)) { const o = kit.parts.get(model).clone(true); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1000); box.set(model, new THREE.Box3().setFromObject(o)); }
    const b = box.get(model).clone();
    b.min.y *= a[7] || 1; b.max.y *= a[7] || 1;
    return b.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...a), new THREE.Quaternion(a[3], a[4], a[5], a[6]), new THREE.Vector3(1, 1, 1))).min.y;
  };
  const all = parts.filter((p) => p.instances && p.model !== 'tie').flatMap((p) => { p.from = []; return p.instances.map((a, i) => ({ p, i, flat: /^platform/.test(p.model), key: /^platform/.test(p.model) ? Math.hypot(a[0], a[2]) : low(p.model, a) })); });
  const put = (list, from, time) => list.sort((a, b) => a.key - b.key).forEach(({ p, i }, n) => { p.from[i] = r2(from + (time * n) / list.length); });
  put(all.filter((q) => q.flat), 0.4, ground);
  put(all.filter((q) => !q.flat), 0.4 + ground + 0.3, posts);
  let t = 0.4 + ground + 0.3 + posts + 0.8;
  const one = (model) => parts.find((p) => p.model === model), tie = one('tie');
  one('spine').from = [r2(t)]; t += 1.9;
  tie.from = tie.instances.map((_, i) => r2(t + (2.2 * i) / tie.instances.length)); t += 2.6;
  one('rail').from = [r2(t)]; t += 2.4;
  return { ...data, build: { total: r2(t), fall: 0.55, high: 60, draw: 1.8 } };
}
