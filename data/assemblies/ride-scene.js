/* La boucle du tour embarqué (directive ::assembly) :
     on-ride        un tour du circuit du Legacy Kit, vu depuis l'avant du train
     on-ride-plus   le même tour sur le Legacy Plus
   Pièces, places et tracé : data/scenes/legacy.json, sans la passerelle du lift, vendue à part. Allure : celle de la vue 3D du
   site (pace, assets/js/scene.js), accélérée. Le ciel est une vraie sphère : l'horizon penche avec le train. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { body, clip, merge } from './chain-scene.js';
import { offset, pace } from '/js/scene.js';
import { V, clamp, smooth, rig } from './rig.js';

const HURRY = 0.7, LIFT = 120, HOME = 60, EYE = { back: 24, up: 31, ahead: 95, dip: 0.17, lead: 0.18 }; // l'œil : derrière le nez, au-dessus des rails ; la voie qu'il suit, à quel point il pique et anticipe

/** Le train et la chaîne d'un circuit : la chaîne avance au pas du train tant qu'il monte ; le train part arrêté au pied du lift, fait
    le tour et s'y arrête. Rend `set(t)`, qui pose les deux et rend l'abscisse du train. */
export function drive(kit, scene, tools, data) {
  const T = data.track;
  const parts = data.steps.flatMap((s) => s.parts), of = (model) => parts.find((l) => l.model === model).instances, dogs = of('chain-link-dog'), flats = of('chain-link'), used = [0, 0], N = data.chain.links;
  const rest = Array.from({ length: N }, (_, i) => { const k = i % 5 ? 1 : 0, a = [dogs, flats][k][used[k]++]; return { x: a[0], y: a[1], turn: 2 * Math.atan2(a[5], a[6]) }; });
  const steel = new THREE.MeshStandardMaterial({ color: kit.INK.chain, roughness: 0.5, metalness: 0.05, shadowSide: THREE.DoubleSide });
  const links = [merge([...body(true), clip()]), merge([...body(false), clip()])].map((s, k) => { const m = new THREE.InstancedMesh(s, steel, k ? N - N / 5 : N / 5); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; });
  const M = new THREE.Matrix4(), scale = V(data.chain.pitch / 6, 1, 1);
  const pull = (gone) => {
    const slot = [0, 0], w = Math.floor(gone), f = gone - w;
    for (let i = 0; i < N; i++) {
      const a = rest[(i + w) % N], b = rest[(i + w + 1) % N], d = b.turn - a.turn, l = d - 2 * Math.PI * Math.round(d / (2 * Math.PI)), k = i % 5 ? 1 : 0;
      links[k].setMatrixAt(slot[k]++, M.makeRotationZ(a.turn + l * f).scale(scale).setPosition(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 0));
    }
    for (const m of links) m.instanceMatrix.needsUpdate = true;
  };

  const line = kit.course(THREE, T), speed = pace(line, data.train.vehicles), train = tools.train(), DT = 0.005, table = [];
  const END = HOME + line.length;
  for (let s = HOME, t = 0; END - s > 0.4 && t < 60; t += DT) {
    table.push(s);
    const v = s < line.crest || s > line.length ? LIFT : Math.max(speed(s) * HURRY, LIFT), rest0 = Math.max(6, Math.min(LIFT * smooth(t / 0.7 + 0.12), Math.sqrt(2 * 260 * (END - s))));
    s += (s < HOME + 200 || s > line.length - 80 ? Math.min(v, rest0) : v) * DT;
  }
  const run = table.length * DT, HOLD = 0.35, total = Math.round((run + 2 * HOLD) * 20) / 20, turns = 5 * Math.round((total * LIFT) / data.chain.pitch / 5);
  const where = (t) => { const x = clamp((t - HOLD) / run) * (table.length - 1), i = Math.min(table.length - 2, Math.floor(x)); return table[i] + (table[i + 1] - table[i]) * (x - i); };
  const set = (t) => { const s = where(t); train.place(line.poses(s, data.train)); pull(((t / total) * turns) % N); return s; };
  return { line, run, turns, total, set };
}

export function ride(kit, source = { ...kit.legacy, steps: kit.legacy.steps.filter((s) => !s.parts.some((l) => /^catwalk-low/.test(l.model))) }, STILL = 8.4, dress = null) { // `STILL` : l'instant de l'image fixe
  const data = source, T = data.track;
  const set = stage({ ...kit, legacy: data }, { fov: 68 }, V(300, 0, -200), 5000, { models: /^(?!chain|spine|rail$)/, black: /./, shade: source === kit.plus ? 950 : 620 }), { scene, camera } = set, tools = rig(kit, set);
  // Le ciel et la table, d'une seule teinte à l'horizon.
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 512;
  const g = c.getContext('2d'), sky = g.createLinearGradient(0, 0, 0, 512);
  [[0, '#fbfcfd'], [0.36, '#eef1f5'], [0.5, '#d3d8e2'], [0.56, '#bcc3d1'], [1, '#a9b1c4']].forEach(([k, v]) => sky.addColorStop(k, v));
  g.fillStyle = sky;
  g.fillRect(0, 0, 4, 512);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 48), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, depthWrite: false }));
  dome.renderOrder = -1;
  scene.add(dome);
  scene.background = null;

  const thin = (path) => path.filter((q, i) => i % 2 === 0 || i === path.length - 1), loop = thin(T.lift.slice(0, -1)).concat(thin(T.path.slice(0, -1)));
  const tube = (points, radius, closed, material) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed, 'centripetal'), points.length * 2, radius, 18, closed), material); m.castShadow = m.receiveShadow = true; scene.add(m); };
  for (const side of [-1, 1]) tube(offset(THREE, loop, (side * T.gauge) / 2, 0, true), T.railRadius, true, set.paint.rail);
  for (const [a, b] of T.spine || [[0, T.path.length - 1]]) tube(offset(THREE, thin(T.path.slice(a, b + 1)), 0, T.spineOffset, false), T.spineRadius, false, set.paint.fresh);

  const { line, run, turns, total, set: go } = drive(kit, scene, tools, data);

  if (dress) dress(rig(kit, { ...set, paint: { ...set.paint, built: set.paint.fresh } }));

  // Le regard : la voie lissée sur quelques centimètres, pour que l'image ne tremble pas.
  const frameAt = (s) => { const m = line.poses(s, data.train)[0]; return { P: V().setFromMatrixPosition(m), x: V().setFromMatrixColumn(m, 0), up: V().setFromMatrixColumn(m, 2) }; };
  const flat = [], count = Math.ceil(line.length / 4);
  for (let i = 0; i < count; i++) flat.push(frameAt((i * line.length) / count));
  const blend = (s, reach) => { // moyenne en cloche autour de `s`
    const o = { P: V(), x: V(), up: V() }, mid = (s / line.length) * count;
    let sum = 0;
    for (let i = Math.floor(mid - reach / 4); i <= Math.ceil(mid + reach / 4); i++) { const w = Math.max(0, 1 - ((i - mid) / (reach / 4)) ** 2) ** 2, q = flat[((i % count) + count) % count]; o.P.addScaledVector(q.P, w); o.x.addScaledVector(q.x, w); o.up.addScaledVector(q.up, w); sum += w; }
    o.P.divideScalar(sum); o.x.normalize(); o.up.normalize();
    return o;
  };
  set.look(V(-400, 900, 900), V(300, 0, -200)); // les lumières, une fois pour toutes
  camera.near = 1.5;
  camera.far = 6000;
  camera.updateProjectionMatrix();
  const pose = (time) => {
    const t = time >= total ? STILL : time, s = go(t);
    const here = frameAt(s), soft = blend(s, 46), far = blend(s + EYE.ahead, 70);
    const eye = here.P.clone().addScaledVector(here.x, -EYE.back).addScaledVector(soft.up, EYE.up);
    camera.position.copy(eye);
    camera.up.copy(soft.up);
    // Le regard tient à la fois au train, pour que son nez reste en bas de l'image, et à la voie qui vient.
    const ahead = far.P.clone().addScaledVector(far.up, EYE.up).sub(eye).normalize(), gaze = soft.x.clone().lerp(ahead, EYE.lead).normalize().addScaledVector(soft.up, -EYE.dip);
    camera.lookAt(eye.clone().add(gaze));
    dome.position.copy(eye);
  };
  // À encoder avec ASSEMBLY_KEY=all ASSEMBLY_QUALITY=90 : tout le cadre bouge, une image partielle marquerait le ciel. 17 images par seconde pour le poids.
  return { scene, camera, pose, total, done: total, blur: 14, fps: 17, info: { run, turns, length: line.length, crest: line.crest, STILL } };
}

export const RIDE = { 'on-ride': (kit) => ride(kit), 'on-ride-plus': (kit) => ride(kit, kit.plus, 10), 'on-ride-starter': (kit) => ride(kit, kit.starter, 5), 'on-ride-lite': (kit) => ride(kit, kit.lite, 3) };
