/* La boucle des roues (directive ::assembly) :
     wheel-grip   un ensemble de roues sur la voie, qui s'incline, se retourne et revient à plat ; la roue qui porte est en caramel
   Pièces : le premier wagon du train (data/scenes/legacy.json). La part de chaque roue est la projection du poids sur l'appui
   qu'elle offre : la grande sur le dessus du rail, la petite contre le flanc, la petite dessous. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, ACCENT, rig, draw, reader, open, ramp } from './rig.js';

const HIGH = 0, LONG = 420, SPEED = 70, CAR = 1;
const WHEELS = { roue_porteuse: 3, roue_laterale: 2.5, roue_dessous: 2.5 };

function grip(kit) {
  const set = stage(kit, { fov: 14 }, V(), 0, { models: /^$/, shade: 160 }), { scene, camera, look } = set, tools = rig(kit, set);
  scene.children.filter((o) => o.material && o.material.isShadowMaterial).forEach((o) => { o.visible = false; }); // rien sous la voie : elle se retourne dans le vide
  const list = draw(V(-LONG / 2, HIGH, 0), 0, [[LONG, 0, 0]], 5), read = reader(list), pitch = 9.4;
  const count = Math.floor(LONG / pitch), at = (shift) => (u) => read(u * count * pitch + shift), voie = tools.track(list, { count, at: at(0) });
  const world = new THREE.Group(), car = new THREE.Group();
  world.add(...voie.lines, ...voie.ties, car);
  scene.add(world);
  car.matrixAutoUpdate = false;
  car.matrix.copy(open(kit, list).poses(LONG / 2 + 38, kit.legacy.train)[CAR]);
  const steel = new THREE.Color('#c9cbce'), hot = new THREE.Color(ACCENT), wheels = [];
  const data = kit.legacy.train;
  for (const p of data.parts) p.instances.forEach((a, i) => {
    if (p.of[i] !== CAR || !(p.key in WHEELS || /^(coquille|chassis_avant|roulement_timon|bague_galet)/.test(p.key))) return;
    const tone = data.tones[p.tone], m = new THREE.Mesh(kit.train(p.key), new THREE.MeshStandardMaterial({ color: tone.color, roughness: 0.4, metalness: tone.metal ? 0.3 : 0, shadowSide: THREE.DoubleSide }));
    m.position.set(a[0], a[1], a[2]);
    m.quaternion.set(a[3], a[4], a[5], a[6]);
    if (a.length > 7) m.scale.set(a[7], a[8], a[9]);
    m.castShadow = m.receiveShadow = true;
    car.add(m);
    if (p.key in WHEELS) wheels.push({ m, kind: p.key, home: m.quaternion.clone(), radius: WHEELS[p.key], side: Math.sign(a[1]) });
  });
  const weight = tools.arrow(kit.INK.fresh, 0.95);
  const total = 11.2, q = new THREE.Quaternion(), c = V(0, -4, 0);
  const roll = (t) => (Math.PI / 2) * (ramp(t, 1.8, 3.2) + ramp(t, 4.6, 6.0) + ramp(t, 7.4, 8.8) + ramp(t, 9.6, 11.0)); // quatre quarts de tour, un arrêt à chacun
  const pose = (time) => {
    const t = time >= total ? 3.9 : time, angle = roll(t), gone = (t * SPEED * Math.round((total * SPEED) / pitch) * pitch) / (total * SPEED);
    world.rotation.x = angle;
    voie.trace(list, at(-(gone % pitch) + pitch));
    const down = V(0, -1, 0).applyAxisAngle(V(1, 0, 0), -angle); // la gravité, dans le repère de la voie
    for (const w of wheels) {
      const out = -w.side; // y du wagon : la gauche du train, soit -z ici
      const share = w.kind === 'roue_porteuse' ? Math.max(0, -down.y) : w.kind === 'roue_dessous' ? Math.max(0, down.y) : Math.max(0, -down.z * out);
      w.m.material.color.copy(steel).lerp(hot, Math.min(1, share * 1.25));
    }
    weight.aim(V(0, -21, 0), V(0, -15, 0));
    look(c.clone().addScaledVector(V(0.93, 0.2, 0.36).normalize(), 345), c);
  };
  return { scene, camera, pose, total, done: total, blur: 4, fps: 20, info: { wheels: wheels.map((w) => [w.kind, w.side]) } };
}

export const GRIP = { 'wheel-grip': grip };
