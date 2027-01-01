/* La boucle de la pose d'un rail (directive ::assembly) :
     rail-press   le rail tourne sur lui-même jusqu'à présenter sa fente aux traverses, puis se presse, traverse après traverse
   Cotes de la traverse, du rail et de la spine : celles de l'assemblage « track » (data/assemblies.json). */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { trim, unitDetail } from './unit-detail.js';
import { offset } from '/js/scene.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };

export const TILT = Math.atan2(3.3646, 12.557), SLOT = 38;
const R = 1.7, BORE = 1.05, PITCH = 9.4, COUNT = 9, HALF = 45, GAUGE = 9, ARC = 26;

/** Un rail fendu le long de X, redessiné à chaque image. `at(x)` : { y, z, roll, open }, `roll` l'angle de la fente, `open` son demi-angle. */
export function slotted(material, from = -HALF, to = HALF, N = 150) {
  const K = 2 * ARC + 2, mesh = new THREE.Mesh(new THREE.BufferGeometry(), material), P = new Float32Array((N + 1) * K * 3), index = [];
  for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * K + k, b = i * K + ((k + 1) % K); index.push(a, a + K, b, b, a + K, b + K); }
  for (const i of [0, N]) for (let k = 0; k < ARC; k++) { const a = i * K + k, b = a + 1, c = i * K + K - 1 - k, d = c - 1; index.push(...(i ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); }
  mesh.geometry.setAttribute('position', new THREE.BufferAttribute(P, 3));
  mesh.geometry.setIndex(index);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.trace = (at) => {
    for (let i = 0; i <= N; i++) {
      const x = from + ((to - from) * i) / N, q = at(x), open = (q.open * Math.PI) / 180;
      for (let k = 0; k < K; k++) {
        const outer = k <= ARC, u = (outer ? k : K - 1 - k) / ARC, a = q.roll + open + u * (2 * Math.PI - 2 * open), r = outer ? R : BORE;
        P.set([x, q.y + r * Math.sin(a), q.z + r * Math.cos(a)], (i * K + k) * 3);
      }
    }
    mesh.geometry.attributes.position.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  };
  return mesh;
}

function press(kit) {
  // Sur le bas du Legacy Kit, derrière le bloc du lift, où la voie est droite ; les traverses du geste y remplacent celles du kit.
  const home0 = V(-47, 48.6, 0), { scene, camera, look, paint } = stage(kit, { fov: 15 }, home0, 420, { models: /^(platform|foot|base|support|joint|hub|tie|lift)/, shade: 230 });
  scene.children.filter((n) => Math.abs(n.position.x - home0.x) < HALF + 1 && Math.abs(n.position.z) < 3 && n.position.y > 44 && n.position.y < 56).forEach((n) => { let tie = false; n.traverse((m) => { tie ||= m.userData.model === 'tie'; }); if (tie) n.visible = false; });
  const units = [], std = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness }), ink = paint.built, T0 = kit.legacy.track;
  scene.updateMatrixWorld(true);
  scene.traverse((n) => { if (n.isMesh && n.userData.model === 'lift-unit') units.push(n); });
  units.forEach((n) => trim(THREE, n));
  scene.add(unitDetail(THREE, { ink, smooth: ink, steel: paint.metal, brass: std(0xb08d4a, 0.4, 0.4), dark: std(0x1b1c20, 0.7), seam: std(0x6d717a, 0.6), logo: kit.logo }).group);
  for (const [a, b] of T0.spine) { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(offset(THREE, T0.path.slice(a, b + 1).filter((q, i, l) => i % 2 === 0 || i === l.length - 1), 0, T0.spineOffset, false), false, 'centripetal'), b - a, T0.spineRadius - 0.03, 16), ink); m.castShadow = m.receiveShadow = true; scene.add(m); }
  const root = new THREE.Group();
  root.position.copy(home0);
  scene.add(root);
  const add = (geometry, material) => { const m = new THREE.Mesh(geometry, material); m.castShadow = m.receiveShadow = true; root.add(m); return m; };
  const spine = add(new THREE.CylinderGeometry(2, 2, 2 * HALF + 8, 40), paint.built);
  spine.rotation.z = Math.PI / 2;
  spine.position.y = -10.8;
  for (let k = 0; k < COUNT; k++) {
    const tie = kit.parts.get('tie').clone(true);
    tie.scale.setScalar(1000);
    tie.position.x = (k - (COUNT - 1) / 2) * PITCH;
    tie.traverse((n) => { if (n.isMesh) { n.material = paint.built; n.castShadow = n.receiveShadow = true; } });
    root.add(tie);
  }
  const white = paint.rail.clone();
  white.side = THREE.DoubleSide;
  const far = slotted(white), live = slotted(white);
  root.add(far, live);
  // La fente regarde la traverse : vers -z, un peu vers le bas, pour le rail du côté +z.
  const home = Math.PI + TILT, away = V(0, Math.sin(TILT), Math.cos(TILT));
  far.trace(() => ({ y: 0, z: -GAUGE, roll: -TILT, open: SLOT }));

  const T = { turn: 1.0, turned: 3.0, near: 3.4, touch: 4.4, press: 4.8, home: 9.6, wide: 9.9, still: 11.7, total: 13.4 }, SHY = 3.6, FAR = 13;
  const pose = (t) => {
    const roll = home - 2.7 * (1 - smooth((t - T.turn) / (T.turned - T.turn)));
    const gap = SHY + (FAR - SHY) * (1 - smooth((t - T.near) / (T.touch - T.near)));
    const front = HALF + 12 - (2 * HALF + 26) * clamp((t - T.press) / (T.home - T.press)); // l'endroit où l'on appuie, du bout proche au bout lointain
    live.trace((x) => {
      const u = smooth((x - front + 9) / 18), d = gap * (1 - u);
      // Au passage du bout rond de la traverse, les lèvres de la fente s'écartent, puis se referment.
      const spread = t > T.press ? 17 * Math.exp(-(((d - 1.15) / 0.5) ** 2)) : 0;
      return { y: away.y * d, z: GAUGE + away.z * d, roll, open: SLOT + spread };
    });
    // De près sur le bout du rail tant qu'il tourne, puis la caméra suit le geste.
    const back = smooth((t - T.near) / 1.6), end = smooth((t - T.wide) / (T.still - T.wide));
    const at = V(36, -2, 8).lerp(V(8, -4, 3), back).lerp(V(-20, -8, 0), end), dir = V(0.86, 0.36, 0.5).lerp(V(0.8, 0.5, 0.62), back).lerp(V(0.72, 0.5, 0.78), end).normalize();
    at.add(home0);
    look(at.clone().addScaledVector(dir, (165 + 65 * back) * (620 / 230) ** end), at);
  };
  return { scene, camera, pose, total: T.total, done: T.home, blur: 10, fps: 20 };
}

export const RAIL = { 'rail-press': press };
