/* Les vues d'ensemble des circuits (directive ::circuits, page layout/circuits) :
     view-lite, view-starter, view-legacy, view-plus   les circuits des manuels
     view-under, view-compact, view-classic, view-four             ceux que propose la documentation
   Une image fixe par circuit, toutes prises du même angle, d'assez haut pour lire le tracé. Écrites dans assets/img/circuits par plans.py. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, rig } from './rig.js';
import { drive, dressed } from './ride-scene.js';
import { circuit, PLANS } from './circuit-scene.js';
import { figure } from './figure-scene.js';
import { LOOPING } from './looping-scene.js';

const EYE = [0.32, 0.95, 1];

/** Un circuit de manuel, pièces et places de data/scenes/<kit>.json. `still` : où en est le train. */
function official(kit, data, still) {
  const P = data.track.path.map((q) => V(q[0], q[1], q[2])), box = new THREE.Box3().setFromPoints(P), c = box.getCenter(V()), shade = Math.max(500, 0.62 * Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z));
  const set = stage({ ...kit, legacy: data }, { fov: 15 }, c, 5000, { models: /^(?!chain|spine|rail$)/, black: /./, shade }), { scene, camera, look } = set;
  camera.far = 15000;
  camera.updateProjectionMatrix();
  dressed(kit, set, data);
  const go = drive(kit, scene, rig(kit, set), data, 420, 18).set, eye = V(...EYE).normalize(), points = P.concat(data.steps.flatMap((s) => s.parts).filter((l) => l.model === 'base-hex').flatMap((l) => l.instances || [l.at]).flatMap(([x, , z]) => [-18, 18].flatMap((d) => [V(x + d, 0, z), V(x, 0, z + d)])), data.track.lift.map((q) => V(q[0], q[1] + 28, q[2])), [V(-20, 0, 60), V(-20, 0, -60)]);
  let far = 4000;
  for (let k = 0; k < 14; k++) {
    look(c.clone().addScaledVector(eye, far), c);
    camera.updateMatrixWorld(true);
    const seen = points.map((p) => p.clone().project(camera)), side = (i) => { const v = seen.map((p) => p.getComponent(i)); return [Math.min(...v), Math.max(...v)]; }, [x0, x1] = side(0), [y0, y1] = side(1), tall = far * Math.tan((15 * Math.PI) / 360);
    c.addScaledVector(V().setFromMatrixColumn(camera.matrixWorld, 0), ((x0 + x1) / 2) * tall * 1.6).addScaledVector(V().setFromMatrixColumn(camera.matrixWorld, 1), ((y0 + y1) / 2) * tall);
    far *= Math.max((x1 - x0) / 2 / 0.92, (y1 - y0) / 2 / 0.88) ** 0.9;
  }
  const pose = () => { go(still); look(c.clone().addScaledVector(eye, far), c); };
  return { scene, camera, pose, total: 1, done: 1, blur: 1, fps: 1, info: { far: Math.round(far), size: box.getSize(V()).toArray().map(Math.round) } };
}

const bare = (data) => ({ ...data, steps: data.steps.filter((s) => !s.parts.some((l) => /^catwalk-low/.test(l.model))) }); // la passerelle du lift est vendue à part
const proposed = (id) => (kit) => circuit(kit, null, { ...PLANS[id], eye: EYE });

/* L'ouverture de la page des figures : trois d'entre elles, sur des voies parallèles, chacune avec son train. [figure, x, z, instant] */
const YARD = [['camelback', 190, 170, 0.42], ['looping', -210, -60, 0.52], ['top-hat-tall', 215, -290, 0.47]];
function yard(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 1500 }), { scene, camera, look } = set, key = scene.children.find((n) => n.castShadow && n.shadow);
  key.shadow.mapSize.set(8192, 8192);
  camera.far = 15000;
  camera.updateProjectionMatrix();
  for (const [name, x, z, when] of YARD) {
    const one = name === 'looping' ? LOOPING['fig-looping'](kit) : figure(kit, name), group = new THREE.Group();
    one.pose(one.total * when);
    for (const n of [...one.scene.children]) if (!n.isLight && !(n.material && n.material.isShadowMaterial) && n.type !== 'Object3D') group.add(n);
    group.position.set(x, 0, z);
    scene.add(group);
  }
  const c = V(10, 125, -60), eye = V(-0.3, 0.3, 1).normalize();
  return { scene, camera, pose: () => look(c.clone().addScaledVector(eye, 2850), c), total: 1, done: 1, blur: 1, fps: 1 };
}

export const PLAN = {
  'view-figures': yard,
  'view-lite': (kit) => official(kit, kit.lite, 3.4),
  'view-starter': (kit) => official(kit, kit.starter, 4),
  'view-legacy': (kit) => official(kit, bare(kit.legacy), 5),
  'view-plus': (kit) => official(kit, kit.plus, 7),
  'view-under': proposed('under'),
  'view-corner': proposed('corner'),
  'view-needle': proposed('needle'),
  'view-snail': proposed('snail'),
  'view-triangle': proposed('triangle'),
  'view-compact': proposed('compact'),
  'view-classic': proposed('classic'),
  'view-four': proposed('four'),
  'view-eight': proposed('eight'),
};
