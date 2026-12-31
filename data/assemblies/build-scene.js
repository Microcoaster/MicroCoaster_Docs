/* Les boucles du circuit qui se monte (directive ::assembly) :
     legacy-build, starter-build, lite-build   tout le kit, dans l'ordre des chapitres du manuel, puis le train fait un tour
   Pièces, places et ordre : data/scenes/<kit>.json. La passerelle du lift, vendue à part, n'y est pas. La caméra ne bouge pas. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { offset, pace } from '/js/scene.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };

const FALL = 0.55, HIGH = 90, HURRY = 1.7; // une pièce tombe en FALL secondes

/** Le calendrier : chapitre → [début, durée]. */
function calendar(steps) {
  const when = new Map();
  let t = 0.5;
  for (const step of steps) {
    const has = (re) => step.parts.some((l) => re.test(l.model)), n = step.parts.reduce((k, l) => k + (l.instances || [l.at]).length, 0);
    if (!n || has(/^catwalk-low/)) continue;
    const time = has(/^(spine|tie$|rail$)/) ? 2.3 : has(/^chain/) ? 1.0 : 0.4 + 0.038 * n;
    when.set(step, [t, time]);
    t += time + (has(/^rail$/) ? 0 : 0.15);
  }
  return { when, end: t };
}

function build(kit, name) {
  const data = kit[name], { when: WHEN, end: READY } = calendar(data.steps), DONE = READY + 0.2, GO = READY + 0.8, plate = data.plates.find((p) => p.final), set = stage(kit, { fov: plate.fov }, V(), 0, { models: /^$/, shade: 560 });
  const black = new THREE.Color(kit.INK.fresh), grey = new THREE.Color(kit.INK.built), steel = new THREE.Color(kit.INK.metal), pale = new THREE.Color(kit.INK.chain);
  const plastic = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.05, shadowSide: THREE.DoubleSide });
  const flights = [], blocks = [];
  for (const step of data.steps) {
    const when = WHEN.get(step);
    if (!when) continue;
    const lines = step.parts.filter((l) => l.model === 'crank-unit' || kit.parts.get(l.model)).sort((a, b) => (a.plate || 0) - (b.plate || 0)), total = lines.reduce((n, l) => n + (l.instances || [l.at]).length, 0);
    let rank = 0;
    for (const line of lines) {
      if (line.model === 'crank-unit') { // dessiné : le bloc à manivelle du Lite
        const o = kit.crankUnit(THREE, data.unit), at = line.at || [0, 0, 0, 0, 0, 0, 1];
        o.position.set(at[0], at[1], at[2]);
        o.quaternion.set(at[3], at[4], at[5], at[6]);
        const shell = plastic.clone(), metal = new THREE.MeshStandardMaterial({ color: steel, roughness: 0.4, metalness: 0.4 }), turning = [];
        o.traverse((n) => { if (n.userData.turn) turning.push([n, n.rotation.z]); if (n.isMesh) { n.material = n.userData.tone === 'metal' ? metal : shell; n.castShadow = n.receiveShadow = true; } });
        set.scene.add(o);
        blocks.push({ o, shell, turning, y: at[1], from: when[0] + (when[1] * rank++) / total });
        continue;
      }
      const proto = kit.parts.get(line.model), places = line.instances || [line.at], shapes = [];
      proto.updateMatrixWorld(true);
      const local = new THREE.Matrix4().makeScale(1000, 1000 * (line.sy || 1), 1000).multiply(new THREE.Matrix4().copy(proto.matrixWorld).invert());
      proto.traverse((n) => {
        if (!n.isMesh) return;
        let g = n.geometry.clone().applyMatrix4(local.clone().multiply(n.matrixWorld));
        if (line.bend) g = kit.rebend(THREE, g, line.bend);
        const mesh = new THREE.InstancedMesh(g, plastic, places.length);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        set.scene.add(mesh);
        shapes.push(mesh);
      });
      places.forEach((a, i) => flights.push({ shapes, i, at: V(a[0], a[1], a[2]), turn: new THREE.Quaternion(a[3], a[4], a[5], a[6]), from: when[0] + (when[1] * rank++) / total, tone: /^screw/.test(line.model) ? steel : /^chain/.test(line.model) ? pale : null }));
    }
  }
  // La spine et les rails : des tubes qui s'allongent.
  const thin = (path) => path.filter((q, i) => i % 2 === 0 || i === path.length - 1), T = data.track, tubes = [];
  const grow = (points, radius, closed, color, from, time) => {
    const segments = points.length * 2, mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed, 'centripetal'), segments, radius, 10, closed), new THREE.MeshStandardMaterial({ color, roughness: 0.45, shadowSide: THREE.DoubleSide }));
    mesh.castShadow = mesh.receiveShadow = true;
    set.scene.add(mesh);
    tubes.push({ mesh, segments, from, time, spine: color === kit.INK.fresh });
  };
  const spines = T.spine || [[0, T.path.length - 1]], sum = spines.reduce((n, [a, b]) => n + b - a, 0);
  const SPINE = [...WHEN].find(([st]) => st.parts.some((l) => l.model === 'spine'))[1], RAIL = [...WHEN].find(([st]) => st.parts.some((l) => l.model === 'rail'))[1];
  let gone = 0;
  for (const [a, b] of spines) { const time = (SPINE[1] * (b - a)) / sum; grow(offset(THREE, thin(T.path.slice(a, b + 1)), 0, T.spineOffset, false), T.spineRadius, false, kit.INK.fresh, SPINE[0] + gone, time); gone += time; }
  const loop = thin(T.lift.slice(0, -1)).concat(thin(T.path.slice(0, -1))), bridge = (data.steps.flatMap((s) => s.parts).find((l) => l.model === 'bridge-straight') || { at: T.lift[0] }).at;
  const first = loop.reduce((best, q, i) => { const d = Math.hypot(q[0] - bridge[0], q[1] - bridge[1], q[2] - bridge[2]); return d < best[0] ? [d, i] : best; }, [1e9, 0])[1], ring = loop.slice(first).concat(loop.slice(0, first));
  [-1, 1].forEach((side, k) => grow(offset(THREE, ring, (side * T.gauge) / 2, 0, true), T.railRadius, true, kit.INK.rail, RAIL[0] + (k * RAIL[1]) / 2, RAIL[1] / 2 - 0.05)); // un rail en entier avant l'autre
  // Le train, à l'allure de la vue 3D du site, accélérée.
  const line = kit.course(THREE, T), speed = pace(line, data.train.vehicles), cars = data.train.vehicles.map(() => { const g = new THREE.Group(); g.matrixAutoUpdate = false; set.scene.add(g); return g; });
  for (const p of data.train.parts) p.instances.forEach((a, i) => {
    const tone = data.train.tones[p.tone], m = new THREE.Mesh(kit.train(p.key), new THREE.MeshStandardMaterial({ color: tone.color, roughness: tone.roughness, metalness: Math.min(0.5, tone.metal) }));
    m.position.set(a[0], a[1], a[2]);
    m.quaternion.set(a[3], a[4], a[5], a[6]);
    if (a.length > 7) m.scale.set(a[7], a[8], a[9]);
    m.castShadow = true;
    cars[p.of[i]].add(m);
  });
  const START = 170, table = []; // la place du train, tous les centièmes de seconde
  { let s = START; for (let i = 0; i < 6000 && s < line.length + START; i++) { table.push(s); const v = speed(s); s += Math.max(v * HURRY, s < line.crest ? 190 : 0) * 0.01; } }
  const run = table.length * 0.01, END = GO + run + 0.9;

  const m = new THREE.Matrix4(), one = V(1, 1, 1), p = V(), ink = new THREE.Color();
  const pose = (t) => {
    const done = smooth((t - DONE) / 0.6);
    const place = table[Math.min(table.length - 1, Math.max(0, Math.round((t - GO) * 100)))];
    for (const { o, shell, turning, y, from } of blocks) {
      o.visible = t > from;
      o.position.y = y + HIGH * (1 - smooth((t - from) / FALL));
      shell.color.copy(black).lerp(grey, smooth((t - from - FALL - 0.5) / 0.6) * (1 - done));
      const pulled = Math.min(place, line.crest + 60) - START; // la manivelle tourne tant que la chaîne monte le train
      for (const [n, z] of turning) n.rotation.z = z + (n.userData.turn * (pulled / data.chain.pitch) * 2 * Math.PI) / 7;
    }
    for (const f of flights) {
      const u = (t - f.from) / FALL, on = u > 0;
      p.copy(f.at).add(V(0, HIGH * (1 - smooth(u)), 0));
      m.compose(p, f.turn, one);
      if (!on) m.scale(V(0, 0, 0));
      ink.copy(f.tone || black);
      if (!f.tone) ink.lerp(grey, smooth((t - f.from - FALL - 0.5) / 0.6) * (1 - done));
      for (const s of f.shapes) { s.setMatrixAt(f.i, m); s.setColorAt(f.i, ink); }
    }
    for (const s of new Set(flights.flatMap((f) => f.shapes))) { s.instanceMatrix.needsUpdate = true; s.instanceColor.needsUpdate = true; }
    for (const g of tubes) {
      const u = smooth((t - g.from) / g.time) * 0.5 + clamp((t - g.from) / g.time) * 0.5;
      g.mesh.visible = u > 0;
      g.mesh.geometry.setDrawRange(0, Math.floor(g.segments * u) * 60);
      if (g.spine) g.mesh.material.color.copy(black).lerp(grey, smooth((t - SPINE[0] - SPINE[1] - 0.3) / 0.6) * (1 - done));
    }
    line.poses(place, data.train).forEach((frame, i) => {
      cars[i].visible = t > DONE - 0.1;
      cars[i].matrix.copy(frame).premultiply(new THREE.Matrix4().makeTranslation(0, HIGH * (1 - smooth((t - DONE + 0.1) / 0.6)), 0));
      cars[i].matrixWorldNeedsUpdate = true;
    });
    set.look(V(...plate.camera), V(...plate.target));
  };
  return { scene: set.scene, camera: set.camera, pose, total: END, done: END, blur: 6, fps: 20, info: { ready: READY, run, length: line.length, crest: line.crest, pieces: flights.length } };
}

export const BUILD = Object.fromEntries(['legacy', 'starter', 'lite'].map((name) => [`${name}-build`, (kit) => build(kit, name)]));
