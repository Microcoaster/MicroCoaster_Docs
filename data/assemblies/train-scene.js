/* Les deux boucles du train (directive ::assembly) :
     train-wheels     un ensemble de roues : la moitié basse, six roues, la moitié haute, quatre goupilles
     train-coupling   les quatre châssis s'attellent, puis le capot avant et les trois caisses se posent dessus
   Les pièces viennent du modèle du train (data/scenes/legacy.json, `train`). La barre qui relie les deux côtés d'un ensemble
   de roues, absente du modèle, est dessinée d'après la planche du manuel. Repère d'un véhicule : x devant, y à gauche, z en
   haut. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };
const ramp = (t, a, b) => smooth((t - a) / (b - a));

const paints = (train) => Object.fromEntries(Object.entries(train.tones).map(([name, t]) => [name, new THREE.MeshStandardMaterial({ color: t.color, roughness: t.metal ? 0.34 : t.roughness + 0.1, metalness: t.metal ? 0.45 : 0, shadowSide: THREE.DoubleSide })]));
const piece = (kit, part, a, material) => {
  const mesh = new THREE.Mesh(kit.train(part.key), material);
  mesh.position.set(a[0], a[1], a[2]);
  mesh.quaternion.set(a[3], a[4], a[5], a[6]);
  mesh.castShadow = true;
  return mesh;
};
/** La caméra passe d'une vue à l'autre : [instant, point regardé, direction de l'œil, recul]. */
const travel = (set, views) => (t) => {
  let k = 0;
  while (views[k + 1] && views[k + 1][0] <= t) k++;
  const a = views[k], b = views[k + 1] || a, u = b === a ? 0 : ramp(t, a[0], b[0]), at = a[1].clone().lerp(b[1], u);
  set.look(at.clone().addScaledVector(a[2].clone().lerp(b[2], u).normalize(), a[3] * (b[3] / a[3]) ** u), at);
};

/* ---------- Un ensemble de roues ---------- */

function wheels(kit) {
  const train = kit.legacy.train, set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 60 }), tones = paints(train);
  const lower = set.paint.built.clone(), upper = set.paint.fresh.clone(), built = lower.color.clone(), fresh = upper.color.clone();
  const lying = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(1, 0, 0), V(0, 0, -1)));
  const upright = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2).multiply(lying);
  const unit = new THREE.Group(), halves = [new THREE.Group(), new THREE.Group()], rolling = [], pins = [];
  set.scene.add(unit);
  unit.add(...halves);
  for (const part of train.parts) part.instances.forEach((a, i) => {
    if (part.of[i] !== 1) return;
    if (/^coquille_/.test(part.key)) halves[/avant/.test(part.key) ? 1 : 0].add(piece(kit, part, a, /avant/.test(part.key) ? upper : lower));
    else if (/^roue_/.test(part.key)) rolling.push(piece(kit, part, a, tones.acier));
    else if (part.key === 'vis_coquille') pins.push(piece(kit, part, a, tones.visserie));
  });
  // La barre plate, en deux moitiés, avec ses deux fentes.
  const plate = new THREE.Shape([[-6.6, -1.7], [6.6, -1.7], [6.6, 1.7], [-6.6, 1.7]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const x of [-3, 3]) plate.holes.push(new THREE.Path([[x - 1.2, -0.55], [x - 1.2, 0.55], [x + 1.2, 0.55], [x + 1.2, -0.55]].map(([p, q]) => new THREE.Vector2(p, q))));
  halves.forEach((half, k) => {
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(plate, { depth: 1.35, bevelEnabled: false }), k ? upper : lower);
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)));
    mesh.position.set(k ? 0.02 : -1.37, 0, 3.6);
    mesh.castShadow = true;
    half.add(mesh);
  });
  rolling.sort((a, b) => a.position.y - b.position.y || b.position.z - a.position.z);
  pins.sort((a, b) => a.position.y - b.position.y || b.position.z - a.position.z);
  unit.add(...rolling, ...pins);
  const homes = new Map([...rolling, ...pins].map((m) => [m, m.position.x]));
  const T = { first: 0.9, step: 0.5, shut: 4.4, shutEnd: 5.8, pin: 6.0, pinStep: 0.55, turn: 8.7, turned: 10.0, end: 12.0 };
  const view = travel(set, [[0, V(0, 7, 0), V(-0.35, 1.05, 1), 112], [T.shut, V(0, 7, 0), V(-0.35, 1.05, 1), 112], [T.shutEnd, V(0, 9, 0), V(-0.1, 0.75, 1), 124], [T.turn, V(0, 9, 0), V(0.1, 0.75, 1), 124], [T.turned, V(0, 7, 0), V(0.5, 0.42, 1), 112], [T.end, V(0, 7, 0), V(0.62, 0.42, 1), 112]]);
  const pose = (t) => {
    const turn = ramp(t, T.turn, T.turned);
    unit.quaternion.copy(lying).slerp(upright, turn);
    unit.position.y = 4.72 + (6.65 - 4.72) * turn + 5 * Math.sin(Math.PI * turn);
    rolling.forEach((m, i) => { const u = (t - T.first - i * T.step) / 0.62; m.visible = u > 0; m.position.x = homes.get(m) + 30 * (1 - smooth(u)); });
    halves[1].visible = t > T.shut - 0.35;
    halves[1].position.x = 32 * (1 - ramp(t, T.shut, T.shutEnd));
    pins.forEach((m, i) => { const u = (t - T.pin - i * T.pinStep) / 0.7; m.visible = u > 0; m.position.x = homes.get(m) + (u < 0.55 ? 6 + 24 * (1 - smooth(u / 0.55)) : 6 * (1 - smooth((u - 0.55) / 0.45))); });
    lower.color.copy(built).lerp(fresh, ramp(t, T.turn - 0.35, T.turn + 0.1));
    view(t);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: T.end, blur: 10, fps: 20 };
}

/* ---------- L'attelage ---------- */

function coupling(kit) {
  const train = kit.legacy.train, set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 150 }), tones = paints(train);
  const world = new THREE.Group();
  world.quaternion.setFromAxisAngle(V(1, 0, 0), -Math.PI / 2);
  world.position.set(55, 6.65, 0);
  set.scene.add(world);
  const cars = train.vehicles.map((x) => { const g = new THREE.Group(), top = new THREE.Group(); g.position.x = x; g.add(top); world.add(g); return { g, top, x }; });
  for (const part of train.parts) part.instances.forEach((a, i) => {
    let car = part.of[i], at = a;
    // Le roulement de devant est déjà dans le châssis avant ; l'autre est enfilé sur la tige.
    if (/^(roulement_timon|bague_galet)$/.test(part.key) && a[0] > 27) { car = 0; at = [a[0] + train.vehicles[1], ...a.slice(1)]; }
    const above = /^(nez|caisse|coque_siege|garniture|harnais)/.test(part.key);
    cars[car][above ? 'top' : 'g'].add(piece(kit, part, at, tones[part.tone]));
  });
  const T = { hook: [0.9, 3.0, 5.1], time: 1.5, top: [7.2, 7.8, 8.4, 9.0], fall: 1.2, wide: 10.2, end: 13 };
  const spot = (i) => V(world.position.x + train.vehicles[i] + (i ? 26 : -8), 11, 0), near = V(-0.35, 0.95, 1);
  const all = V(0, 11, 0), wide = V(0.5, 0.55, 1);
  const view = travel(set, [[0, spot(1).add(V(-14, 0, 0)), near, 270], [1.5, spot(1).add(V(-8, 0, 0)), near, 235], [2.5, spot(1), near, 180], [3.2, spot(2).add(V(-6, 0, 0)), near, 215], [4.6, spot(2), near, 190], [5.3, spot(3).add(V(-6, 0, 0)), near, 215], [6.6, spot(3), near, 190], [7.7, all, wide, 480], [T.wide, all.clone().add(V(0, 3, 0)), wide, 440], [T.end, all.clone().add(V(0, 3, 0)), V(0.7, 0.5, 1), 440]]);
  const pose = (t) => {
    cars.forEach(({ g, top, x }, i) => {
      if (i) {
        // Il arrive, la tige ou la rotule se présente, puis s'enfonce d'un coup ; les wagons suivants attendent derrière.
        const u = (t - T.hook[i - 1]) / T.time, gap = u < 0.62 ? 4 + 32 * (1 - smooth(u / 0.62)) : 4 * (1 - smooth((u - 0.68) / 0.2));
        g.position.x = x - Math.max(0, gap);
        g.visible = u > -0.5;
        if (u < 0) g.position.x -= 90 * ramp(-u, 0, 0.5);
      }
      const d = ramp(t, T.top[i], T.top[i] + T.fall);
      top.visible = t > T.top[i];
      top.position.z = 46 * (1 - d);
    });
    view(t);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: T.end, blur: 10, fps: 20 };
}

export const TRAIN = { 'train-wheels': wheels, 'train-coupling': coupling };
