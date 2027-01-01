/* La boucle du joint trop lâche (directive ::assembly) :
     joint-tape   le support a du jeu ; un petit morceau de ruban isolant s'enroule autour de l'embout mâle ; le support tient
   Embout mâle du Joint-A : rayon 4,5 mm sur 7,4 mm, mesuré sur le modèle. Le ruban est dessiné plus épais que le vrai pour se voir. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };

const MALE = 4.5, THICK = 0.18, LOW = 1.0, WIDE = 5.2, TURNS = 1.35, LONG = TURNS * 2 * Math.PI * (MALE + THICK);

/** Le ruban : enroulé jusqu'à l'angle `a`, puis tendu tout droit, tangent à l'embout. */
function ribbon(material) {
  const N = 160, mesh = new THREE.Mesh(new THREE.BufferGeometry(), material), P = new Float32Array((N + 1) * 12), index = [];
  for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + ((k + 1) % 4); index.push(a, b, a + 4, b, b + 4, a + 4); }
  index.push(0, 2, 1, 0, 3, 2, N * 4, N * 4 + 1, N * 4 + 2, N * 4, N * 4 + 2, N * 4 + 3);
  mesh.geometry.setAttribute('position', new THREE.BufferAttribute(P, 3));
  mesh.geometry.setIndex(index);
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.trace = (turned) => {
    const whole = TURNS * 2 * Math.PI, radius = (a) => MALE + 0.04 + THICK * smooth((a - 2 * Math.PI + 0.35) / 0.35);
    for (let i = 0; i <= N; i++) {
      const s = (whole * i) / N, a = Math.min(s, turned), r = radius(a), free = Math.max(0, s - turned) * (LONG / whole);
      const c = V(Math.cos(a), 0, Math.sin(a)), t = V(-Math.sin(a), 0, Math.cos(a));
      const p = c.clone().multiplyScalar(r).addScaledVector(t, free);
      [[0, 0], [THICK, 0], [THICK, WIDE], [0, WIDE]].forEach(([o, h], k) => P.set([p.x + c.x * o, LOW + h, p.z + c.z * o], (i * 4 + k) * 3));
    }
    mesh.geometry.attributes.position.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  };
  return mesh;
}

function tape(kit) {
  const spot = (model, x, y, z) => kit.legacy.steps.flatMap((s) => s.parts).filter((l) => l.model === model).flatMap((l) => (l.instances || [l.at]).map((a) => ({ a, sy: l.sy || 1 }))).find(({ a }) => V(a[0] - x, a[1] - y, a[2] - z).length() < 2);
  const at4 = ({ a }) => new THREE.Matrix4().compose(V(a[0], a[1], a[2]), new THREE.Quaternion(a[3], a[4], a[5], a[6]), V(1, 1, 1));
  const knee = spot('joint-a', 471, 24, 90), under = spot('joint-a', 472, 10, 92), leg = spot('support-e', 471, 24, 90); // le pied d'une grande jambe du lift
  const { scene, camera, look, paint } = stage(kit, { fov: 15 }, V(472, 10, 92), 420, { models: /^(platform|foot|base)/, shade: 190 });
  const root = new THREE.Group(), frame = at4(knee).multiply(new THREE.Matrix4().makeRotationX(Math.PI)); // l'embout mâle vers le haut
  frame.decompose(root.position, root.quaternion, V());
  scene.add(root);
  const put = (name, material, sy = 1) => {
    const o = kit.parts.get(name).clone(true), g = new THREE.Group();
    o.scale.set(1000, 1000 * sy, 1000);
    o.traverse((n) => { if (!n.isMesh) return; if (/metal/i.test(n.material.name)) { n.material = paint.metal; n.castShadow = true; return; } n.material = material; n.castShadow = n.receiveShadow = true; });
    g.add(o);
    root.add(g);
    return g;
  };
  const joint = put('joint-a', paint.built), sleeve = paint.built.clone(), support = put('support-e', sleeve, leg.sy), band = ribbon(paint.fresh.clone());
  joint.rotation.x = Math.PI; // l'embout mâle vers le haut
  band.material.side = THREE.DoubleSide;
  root.add(band);
  const low = put('joint-a', paint.built);
  frame.clone().invert().multiply(at4(under)).decompose(low.position, low.quaternion, V());

  const T = { loose: 0.7, calm: 2.5, off: 2.8, away: 3.7, come: 3.7, there: 4.5, wind: 4.7, wound: 7.4, down: 7.9, home: 9.1, try: 9.4, held: 10.6, total: 11.8 }, UP = 15;
  const black = new THREE.Color(kit.INK.fresh), grey = new THREE.Color(kit.INK.built);
  const pose = (t) => {
    const up = smooth((t - T.off) / (T.away - T.off)) - smooth((t - T.down) / (T.home - T.down));
    support.position.y = 0.02 + UP * up;
    // Trop lâche : le support balance sur l'embout. Une fois le ruban posé, il ne bouge plus.
    const env = smooth((t - T.loose) / 0.3) * (1 - smooth((t - T.calm + 0.4) / 0.4)), w = (t - T.loose) * 7;
    support.rotation.set(0.05 * env * Math.sin(w), 0, 0.075 * env * Math.sin(w * 0.8 + 0.4));
    sleeve.color.copy(grey).lerp(black, smooth((t - T.down) / 0.4));
    const come = smooth((t - T.come) / (T.there - T.come)), u = clamp((t - T.wind) / (T.wound - T.wind)), turned = TURNS * 2 * Math.PI * (0.35 * smooth(u) + 0.65 * u);
    band.visible = t > T.come && t < T.home + 0.2;
    band.trace(Math.max(0.001, turned));
    const start = 0.4; // le premier bord se colle devant, face à la caméra
    band.rotation.y = start;
    band.position.set(0, 0, 0).addScaledVector(V(Math.cos(start), 0, -Math.sin(start)), 16 * (1 - come));
    const at = V(0, 2 + 6 * up, 0).applyMatrix4(frame), near = smooth((t - T.off) / 1.4) * (1 - smooth((t - T.down) / 1.6));
    look(at.clone().addScaledVector(V(0.75, 0.34, 0.7).normalize(), 300 - 60 * near), at);
  };
  return { scene, camera, pose, total: T.total, done: T.home, blur: 10, fps: 20 };
}

export const TAPE = { 'joint-tape': tape };
