/* Les animations d'ouverture (directive ::assembly, en tête d'une page) :
     kit-layers   « Les bases du système » : le Legacy Kit s'ouvre en couches, de la base aux rails, puis se referme
     chain-pull   « Monter et poser la chaîne » : le train est pris par la chaîne et monte le lift, vu de l'avant
     loop-ride    « Construire un looping » : le looping de la page, terminé, et le train qui le parcourt
   Pièces et places : data/scenes/legacy.json. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { trim, unitDetail } from './unit-detail.js';
import { LOOPING } from './looping-scene.js';
import { grab } from './catch-scene.js';
import { offset } from '/js/scene.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };

/* De combien chaque couche monte, et dans quel ordre : les plateformes restent sur la table. */
const LAYERS = [[/^(platform|foot)/, 0], [/^base-hex/, 34], [/^(support|joint)/, 78], [/^(lift|brake-run|bridge|screw)/, 128], [/^(hub|tie-mount)/, 146]], SPINE = 176, TIES = 206, RAILS = 238;

function layers(kit) {
  const data = kit.legacy, { scene, camera, look, paint } = stage(kit, { fov: 24 }, V(), 0, { models: /^$/, shade: 700 }), moving = [];
  const ink = paint.fresh;
  for (const line of data.steps.flatMap((s) => s.parts)) {
    if (!kit.parts.get(line.model) || /^(chain|catwalk|railing)/.test(line.model) || (line.plate || 0) >= 34) continue;
    const proto = kit.parts.get(line.model), places = line.instances || [line.at], group = new THREE.Group(), high = line.model === 'tie' ? TIES : LAYERS.find(([re]) => re.test(line.model))[1];
    proto.updateMatrixWorld(true);
    const local = new THREE.Matrix4().makeScale(1000, 1000 * (line.sy || 1), 1000).multiply(new THREE.Matrix4().copy(proto.matrixWorld).invert());
    proto.traverse((n) => {
      if (!n.isMesh) return;
      let g = n.geometry.clone().applyMatrix4(local.clone().multiply(n.matrixWorld));
      if (line.bend) g = kit.rebend(THREE, g, line.bend);
      const mesh = new THREE.InstancedMesh(g, /^screw/.test(line.model) ? paint.metal : ink, places.length);
      places.forEach((a, i) => mesh.setMatrixAt(i, new THREE.Matrix4().compose(V(a[0], a[1], a[2]), new THREE.Quaternion(a[3], a[4], a[5], a[6]), V(1, 1, 1))));
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      if (line.model === 'lift-unit') trim(THREE, mesh);
      group.add(mesh);
    });
    if (line.model === 'lift-unit') {
      const std = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
      group.add(unitDetail(THREE, { ink, smooth: ink, steel: paint.metal, brass: std(0xb08d4a, 0.4, 0.4), dark: std(0x1b1c20, 0.7), seam: std(0x6d717a, 0.6), logo: kit.logo }).group);
    }
    scene.add(group);
    moving.push([group, line.model === 'lift-unit' ? 0 : high]);
  }
  const T = data.track, thin = (path) => path.filter((q, i) => i % 2 === 0 || i === path.length - 1);
  const tube = (points, radius, closed, material, high) => {
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed, 'centripetal'), points.length * 2, radius, 10, closed), material);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    moving.push([mesh, high]);
  };
  for (const [a, b] of T.spine) tube(offset(THREE, thin(T.path.slice(a, b + 1)), 0, T.spineOffset, false), T.spineRadius, false, ink, SPINE);
  const ring = thin(T.lift.slice(0, -1)).concat(thin(T.path.slice(0, -1)));
  for (const side of [-1, 1]) tube(offset(THREE, ring, (side * T.gauge) / 2, 0, true), T.railRadius, true, paint.rail, RAILS);

  const total = 9, OPEN = [1, 4], SHUT = [5.6, 8.2];
  const pose = (t) => {
    // Les rails partent les premiers et reviennent les derniers.
    for (const [o, high] of moving) {
      const wait = 0.9 * (1 - high / RAILS), up = smooth((t - OPEN[0] - wait) / (OPEN[1] - OPEN[0] - 0.9)) * (1 - smooth((t - SHUT[0] - 0.9 + wait) / (SHUT[1] - SHUT[0] - 0.9)));
      o.position.y = high * up;
    }
    const wide = smooth((t - 0.8) / 3) * (1 - smooth((t - 5.6) / 2.8)), az = 0.42 + 0.16 * Math.sin((2 * Math.PI * t) / total), at = V(320, 95 + 105 * wide, -165);
    look(at.clone().addScaledVector(V(Math.sin(az), 0.36, Math.cos(az)).normalize(), 1980 + 420 * wide), at);
  };
  return { scene, camera, pose, total, done: 4.6, blur: 4, fps: 18 };
}

function ride(kit) {
  const made = LOOPING['looping-build'](kit), { camera } = made, from = made.info.DONE + 0.2, total = made.total - from, aim = V(0, 185, 0), from0 = V();
  const pose = (t) => {
    made.pose(from + t);
    const turn = 0.3 * Math.sin((2 * Math.PI * t) / total);
    from0.copy(camera.position).sub(V(0, 203, 0)).multiplyScalar(0.88).applyAxisAngle(V(0, 1, 0), turn).add(aim);
    camera.position.copy(from0);
    camera.lookAt(aim);
  };
  return { scene: made.scene, camera, pose, total, done: total * 0.5, blur: 6, fps: 20 };
}

export const OPEN = { 'kit-layers': layers, 'chain-pull': (kit) => grab(kit, true), 'loop-ride': ride };
