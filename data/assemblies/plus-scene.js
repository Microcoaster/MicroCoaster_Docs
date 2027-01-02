/* La boucle du Legacy Plus (directive ::assembly), et l'image de son plan (plus-plan, ::diagram legacy-plus) :
     plus-grow   le Legacy Kit terminé s'ouvre : la voie se retire, le haut du lift se démonte et l'Immelmann s'écarte. La Height puis la
                 Length Expansion se posent dans l'espace libéré, la voie revient, la passerelle du lift aussi, et le train part.
     starter-brake   le Starter Kit s'ouvre de la même façon et reçoit la Brake-Run Expansion, devant son lift (scènes de build-starter-brake.mjs)
   Places : data/scenes/legacy.json, legacy-plus.json et legacy-plus-moves.json (écrits par build-plus.mjs). Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { offset, pace } from '/js/scene.js';
import { VIEW } from './plus-view.mjs';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };
const FALL = 0.6, HIGH = 95, HURRY = 1.7;

const RETRACT = 0.9, SLIDE = 2.5, SLID = 4.1; // la voie se retire, la structure s'ouvre, elle est en place

function grow(kit, view, own = { old: kit.legacy, data: kit.plus, moves: kit.moves, boxes: [['height', 0.045], ['length', 0.05]] }) {
  const { old, data, moves, boxes } = own, plate = data.plates.find((p) => p.final), set = stage(kit, { fov: view ? view.fov : plate.fov }, V(), 0, { models: /^$/, shade: 900 });
  const tone = { black: new THREE.Color(kit.INK.fresh), grey: new THREE.Color(kit.INK.built), steel: new THREE.Color(kit.INK.metal), chain: new THREE.Color(kit.INK.chain), walk: new THREE.Color(0x9b9ca1) };
  const plastic = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.05, shadowSide: THREE.DoubleSide });
  const items = [], sets = new Map(); // une pièce : { model, bend, at, turn, sy, … } ; les pièces de même forme se dessinent ensemble
  const add = (line, a, extra) => {
    const key = `${line.model}|${line.bend ? JSON.stringify(line.bend) : ''}`;
    if (!sets.has(key)) sets.set(key, { line, list: [] });
    const item = { at: V(a[0], a[1], a[2]), turn: new THREE.Quaternion(a[3], a[4], a[5], a[6]), sy: line.sy || 1, from: -1, until: 1e9, ...extra };
    sets.get(key).list.push(item);
    items.push(item);
    return item;
  };
  const rows = (scene, re) => scene.steps.flatMap((s) => s.parts).filter((l) => re.test(l.model)), each = (lines, go) => lines.forEach((l) => (l.instances || [l.at]).forEach((a, i, all) => go(l, a, i, all.length)));

  /* Ce qui est déjà là, ce qui s'en va, ce qui arrive. */
  for (const l of moves.parts) if (l.was) add({ ...l, sy: l.again ? l.was[7] : l.sy }, l.again ? l.was : l.at, l.again ? { until: l.model.startsWith('lift') ? SLIDE - 0.75 : SLIDE - 0.45 } : { was: { at: V(...l.was), turn: new THREE.Quaternion(l.was[3], l.was[4], l.was[5], l.was[6]), sy: l.was[7] } });
  for (const l of moves.gone) add(l, l.at, { until: SLIDE - 0.45 });
  let clock = SLID + 0.3;
  const first = (l) => (/^platform/.test(l.model) ? 0 : /^(foot|base)/.test(l.model) ? 1000 : /^lift/.test(l.model) ? 3000 + l.at[0] : 2000) + l.at[1];
  for (const [box, every] of boxes) {
    for (const l of moves.parts.filter((x) => x.box === box || (x.again && box === boxes[0][0])).sort((x, y) => first(x) - first(y))) { add(l, l.at, { from: clock, fresh: !l.was }); clock += every; }
    clock += 0.7;
  }
  each(rows(old, /^screw-m2x4/), (l, a) => { if (!own.keep && a[1] > 20 && Math.abs(a[2]) < 9) add(l, a, { until: SLIDE, tone: tone.steel }); });
  each(rows(old, /^chain/), (l, a) => add(l, a, { until: RETRACT + 0.5, tone: tone.chain }));
  each(rows(old, /^tie$/), (l, a, i, n) => add(l, a, { until: RETRACT + (0.9 * i) / n }));
  const SPINE = clock, TIES = SPINE + 1.7, RAILS = TIES + 1.9, CHAIN = RAILS + 2.5, WALK = CHAIN + 1.0, DONE = WALK + 1.7, GO = DONE + 0.7;
  each(rows(data, /^tie-mount$/), (l, a, i) => add(l, a, { from: SPINE - 0.4 })); // les clips portent la spine
  each(rows(old, /^tie-mount$/), (l, a) => add(l, a, { until: SLIDE - 0.2 }));
  each(rows(data, /^(bridge-up|bridge-straight)$/), (l, a) => add(l, a, { from: TIES - 0.3, fresh: true }));
  each(rows(old, /^bridge-straight$/), (l, a) => add(l, a, { until: SLIDE - 0.2 }));
  each(rows(data, /^tie$/), (l, a, i, n) => add(l, a, { from: TIES + (1.6 * i) / n, fresh: true }));
  each(rows(data, /^chain/), (l, a, i, n) => add(l, a, { from: CHAIN + (0.6 * i) / n, tone: tone.chain, low: 25 }));
  each(rows(data, /^screw-m2x4/), (l, a) => { if (Math.abs(a[2]) < 9) add(l, a, { from: CHAIN - 0.8, tone: tone.steel, low: 0 }); });
  const walk = rows(data, /^(catwalk|railing)/), brake = (l) => l.at[2] < -100;
  for (const l of walk.filter(brake)) add(l, l.at, { tone: /bracket|link/.test(l.model) ? null : tone.walk }); // celle du freinage est dans le kit
  walk.filter((l) => !brake(l)).sort((x, y) => /^railing/.test(x.model) - /^railing/.test(y.model) || x.at[0] - y.at[0]).forEach((l, i, all) => add(l, l.at, { from: WALK + (1.1 * i) / all.length, tone: /bracket|link/.test(l.model) ? null : tone.walk }));

  const groups = [];
  for (const { line, list } of sets.values()) {
    const proto = kit.parts.get(line.model);
    if (!proto) throw new Error(`pas de modèle ${line.model}`);
    proto.updateMatrixWorld(true);
    const local = new THREE.Matrix4().makeScale(1000, 1000, 1000).multiply(new THREE.Matrix4().copy(proto.matrixWorld).invert()), shapes = [];
    proto.traverse((n) => {
      if (!n.isMesh) return;
      let g = n.geometry.clone().applyMatrix4(local.clone().multiply(n.matrixWorld));
      if (line.bend) g = kit.rebend(THREE, g, line.bend);
      const mesh = new THREE.InstancedMesh(g, plastic, list.length);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      set.scene.add(mesh);
      shapes.push(mesh);
    });
    groups.push({ list, shapes });
  }

  /* La spine et les rails, dans les deux circuits. `out` : le retrait ; sinon la pose. */
  const tubes = [], thin = (path) => path.filter((q, i) => i % 2 === 0 || i === path.length - 1);
  const tube = (points, radius, closed, color, from, time, out) => {
    const segments = points.length * 2, mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed, 'centripetal'), segments, radius, 10, closed), new THREE.MeshStandardMaterial({ color, roughness: 0.45, shadowSide: THREE.DoubleSide }));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    set.scene.add(mesh);
    tubes.push({ mesh, segments, from, time, out, spine: color === kit.INK.fresh });
  };
  for (const [scene, out] of [[old, true], [data, false]]) {
    const T = scene.track, bridge = scene.steps.flatMap((s) => s.parts).find((l) => l.model === 'bridge-straight').at, loop = thin(T.lift.slice(0, -1)).concat(thin(T.path.slice(0, -1)));
    const start = loop.reduce((best, q, i) => { const d = Math.hypot(q[0] - bridge[0], q[1] - bridge[1], q[2] - bridge[2]); return d < best[0] ? [d, i] : best; }, [1e9, 0])[1], ring = loop.slice(start).concat(loop.slice(0, start));
    [-1, 1].forEach((side, k) => tube(offset(THREE, ring, (side * T.gauge) / 2, 0, true), T.railRadius, true, kit.INK.rail, out ? RETRACT - 0.3 : RAILS + k * 1.15, out ? 1.2 : 1.1, out));
    const spines = T.spine || [[0, T.path.length - 1]], sum = spines.reduce((n, [a, b]) => n + b - a, 0);
    let gone = 0;
    for (const [a, b] of spines) { const time = (1.5 * (b - a)) / sum; tube(offset(THREE, thin(T.path.slice(a, b + 1)), 0, T.spineOffset, false), T.spineRadius, false, kit.INK.fresh, out ? RETRACT + 0.2 : SPINE + gone, out ? 1.2 : time, out); gone += time; }
  }
  const line = kit.course(THREE, data.track), speed = pace(line, data.train.vehicles), cars = data.train.vehicles.map(() => { const g = new THREE.Group(); g.matrixAutoUpdate = false; set.scene.add(g); return g; });
  for (const p of data.train.parts) p.instances.forEach((a, i) => {
    const look = data.train.tones[p.tone], m = new THREE.Mesh(kit.train(p.key), new THREE.MeshStandardMaterial({ color: look.color, roughness: look.roughness, metalness: Math.min(0.5, look.metal) }));
    m.position.set(a[0], a[1], a[2]);
    m.quaternion.set(a[3], a[4], a[5], a[6]);
    if (a.length > 7) m.scale.set(a[7], a[8], a[9]);
    m.castShadow = true;
    cars[p.of[i]].add(m);
  });
  // Le frein du Starter Kit : le train y perd les deux tiers de sa vitesse, et finit doucement jusqu'au lift.
  const rest = (i) => line.length - data.track.path.slice(i).reduce((n, q, k, l) => (k ? n + Math.hypot(q[0] - l[k - 1][0], q[1] - l[k - 1][1], q[2] - l[k - 1][2]) : 0), 0), rub = own.keep ? [rest(data.track.spine[0][1]), rest(data.track.spine[1][0])] : null;
  const START = 170, table = [];
  { let s = START; for (let i = 0; i < 6000 && s < line.length + START; i++) { table.push(s); s += Math.max(speed(s) * HURRY, s < line.crest ? 230 : 0) * (own.keep && s > line.crest ? 1 - 0.68 * smooth((s - rub[0]) / (rub[1] - rub[0])) : 1) * 0.01; } }
  const run = table.length * 0.01, END = GO + run + 0.9;

  /* Ce qui suit l'Immelmann tourne autour de l'entrée de sa base : tout le bloc reste d'une pièce pendant qu'il s'écarte. */
  const pivot = { from: V(...moves.turn.from), to: V(...moves.turn.to), angle: (moves.turn.angle * Math.PI) / 180 }, spun = new THREE.Quaternion().setFromAxisAngle(Y, pivot.angle);
  for (const f of items) if (f.was) f.round = f.was.turn.angleTo(f.turn) > 0.2 && spun.clone().multiply(f.was.turn).angleTo(f.turn) < 0.05;
  const m = new THREE.Matrix4(), p = V(), q = new THREE.Quaternion(), size = V(), ink = new THREE.Color(), lift = new THREE.Matrix4();
  const pose = (t) => {
    const done = smooth((t - DONE) / 0.6), begin = 1 - smooth((t - 0.4) / 0.5), slide = smooth((t - SLIDE) / (SLID - SLIDE));
    for (const { list, shapes } of groups) {
      list.forEach((f, i) => {
        let shown = 1, sy = f.sy;
        p.copy(f.at);
        q.copy(f.turn);
        if (f.was) {
          sy = f.was.sy + (f.sy - f.was.sy) * slide;
          if (f.round) { p.copy(f.was.at).sub(pivot.from).applyAxisAngle(Y, pivot.angle * slide).add(pivot.from).addScaledVector(V().subVectors(pivot.to, pivot.from), slide); q.setFromAxisAngle(Y, pivot.angle * slide).multiply(f.was.turn); } else { p.lerpVectors(f.was.at, f.at, slide); q.slerpQuaternions(f.was.turn, f.turn, slide); }
        } else if (f.from >= 0) {
          shown = t > f.from ? 1 : 0;
          p.y += (f.low ?? HIGH) * (1 - smooth((t - f.from) / FALL));
        } else if (f.until < 1e8) shown = 1 - smooth((t - f.until) / 0.35);
        m.compose(p, q, size.set(shown, sy * shown, shown));
        if (f.tone) ink.copy(f.tone);
        else { ink.copy(tone.grey); if (f.fresh) ink.lerp(tone.black, 1); ink.lerp(tone.black, Math.max(done, begin)); }
        for (const s of shapes) { s.setMatrixAt(i, m); s.setColorAt(i, ink); }
      });
      for (const s of shapes) { s.instanceMatrix.needsUpdate = true; s.instanceColor.needsUpdate = true; }
    }
    for (const g of tubes) {
      const u = g.out ? 1 - smooth((t - g.from) / g.time) : smooth((t - g.from) / g.time) * 0.5 + clamp((t - g.from) / g.time) * 0.5;
      g.mesh.visible = u > 0;
      g.mesh.geometry.setDrawRange(0, Math.floor(g.segments * u) * 60);
    }
    const place = table[Math.min(table.length - 1, Math.max(0, Math.round((t - GO) * 100)))];
    line.poses(place, data.train).forEach((frame, i) => {
      cars[i].visible = t > DONE - 0.1;
      cars[i].matrix.copy(frame).premultiply(lift.makeTranslation(0, HIGH * (1 - smooth((t - DONE + 0.1) / 0.6)), 0));
      cars[i].matrixWorldNeedsUpdate = true;
    });
    if (view) set.look(V(...view.from), V(...view.target));
    else set.look(V(...plate.camera), V(...plate.target));
  };
  if (view) return { scene: set.scene, camera: set.camera, pose: () => pose(WALK - 0.05), total: 1, done: 0 }; // le plan : la voie posée, avant la passerelle
  return { scene: set.scene, camera: set.camera, pose, total: END, done: END, blur: 6, fps: 20, info: { slid: SLID, spine: SPINE, walk: WALK, go: GO, run, length: line.length } };
}

export const PLUS = { 'starter-brake': (kit) => grow(kit, null, { old: kit.starter, data: kit.starterBrake, moves: kit.starterMoves, boxes: [['brake', 0.085], ['rear', 0.16]], keep: true }), 'plus-grow': (kit) => grow(kit), 'plus-plan': (kit) => grow(kit, VIEW) };
