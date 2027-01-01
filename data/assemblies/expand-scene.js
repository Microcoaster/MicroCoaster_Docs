/* La boucle de la spine (directive ::assembly) :
     spine-untwist   une spine encore enroulée se pose et pousse les raccords de travers ; elle se détord, tout se remet droit
   Pièces et places : data/scenes/expansions.json. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage, hose } from './cut-scene.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };
const points = (tube) => tube.pts.map((a) => V(...a));

/** Les maillages d'une pièce, en millimètres, prêts à être répétés. */
function shapesOf(kit, line, material, count, scene) {
  const proto = kit.parts.get(line.model), list = [];
  proto.updateMatrixWorld(true);
  const local = new THREE.Matrix4().makeScale(1000, 1000 * (line.sy || 1), 1000).multiply(new THREE.Matrix4().copy(proto.matrixWorld).invert());
  proto.traverse((n) => {
    if (!n.isMesh) return;
    const mesh = new THREE.InstancedMesh(n.geometry.clone().applyMatrix4(local.clone().multiply(n.matrixWorld)), material, count);
    mesh.userData.metal = /metal/i.test(n.material.name);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    list.push(mesh);
  });
  return list;
}

/* ---------- La spine ---------- */

function untwist(kit) {
  const data = kit.expansions.length, { scene, camera, look, paint } = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 420 });
  const P = points(data.tubes.find((q) => q.name === 'spine')), N = P.length - 1, step = P[0].distanceTo(P[1]);
  const T = P.map((_, i) => P[Math.min(N, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize());
  const one = V(1, 1, 1), mounts = [];
  for (const group of data.groups) for (const line of group) {
    if (line.model === 'tie') continue;
    for (const a of line.instances || [line.at]) {
      const moving = /^(hub|tie-mount)/.test(line.model), home = new THREE.Matrix4().compose(V(a[0], a[1], a[2]), new THREE.Quaternion(a[3], a[4], a[5], a[6]), one);
      const material = moving ? paint.built.clone() : paint.built, shapes = shapesOf(kit, line, material, 1, scene);
      shapes.forEach((s) => { if (s.userData.metal) s.material = paint.metal; s.setMatrixAt(0, home); });
      if (!moving) continue;
      if (line.model === 'hub-b') mounts.push({ hub: V(a[0], a[1], a[2]), home: [], shapes: [], material: [] });
      const k = mounts[mounts.length - 1];
      k.home.push(home); k.shapes.push(shapes); k.material.push(material);
    }
  }
  const spine = hose(2, paint.fresh);
  scene.add(spine);
  // Chaque raccord tient la spine en un point : le plus proche du dessus de sa pince.
  for (const k of mounts) {
    const top = V().setFromMatrixPosition(k.home[1]);
    k.i = P.reduce((b, q, i) => { const d = q.distanceTo(top); return d < b[0] ? [d, i] : b; }, [1e9, 0])[1];
  }
  const up = V(0, 1, 0), WAVE = 150; // le pas de l'enroulement qui reste dans la spine
  const X = { come: 0.5, on: 2.0, look: 3.3, off: 4.4, turn: 4.7, straight: 7.2, back: 7.5, home: 8.9, total: 11.2 }, HIGH = 62;
  const across = (i) => { const b = T[i].clone().cross(up).normalize(); return { n: b.clone().cross(T[i]).normalize(), b }; };
  const shape = (t) => {
    const lift = 1 - smooth((t - X.come) / (X.on - X.come)) + smooth((t - X.look) / (X.off - X.look)) - smooth((t - X.back) / (X.home - X.back));
    const u = smooth((t - X.turn) / (X.straight - X.turn)), amp = (1 - u) * (11 + 11 * lift), spin = u * 5 * Math.PI, coil = 1 - 0.55 * u;
    return P.map((q, i) => { const { n, b } = across(i), a = (2 * Math.PI * coil * (i - N / 2) * step) / WAVE + spin + 0.9; return q.clone().addScaledVector(n, amp * Math.sin(a)).addScaledVector(b, amp * Math.cos(a)).add(V(0, HIGH * lift, 0)); });
  };
  const m = new THREE.Matrix4(), bent = shape(X.on), black = new THREE.Color(kit.INK.fresh), grey = new THREE.Color(kit.INK.built);
  for (const k of mounts) { // le raccord poussé : tourné avec la spine, autour de son point de tenue
    const t = bent[k.i + 1].clone().sub(bent[k.i - 1]).normalize();
    k.turn = new THREE.Quaternion().setFromUnitVectors(T[k.i], t);
    k.push = bent[k.i].clone().sub(P[k.i]);
  }
  const pose = (t) => {
    const line = shape(t);
    spine.trace(line);
    const askew = smooth((t - X.on + 0.45) / 0.55) - smooth((t - X.off + 0.7) / 0.9);
    for (const k of mounts) {
      const q = new THREE.Quaternion().slerp(k.turn, askew), at = P[k.i], shift = k.push.clone().multiplyScalar(askew);
      m.makeTranslation(at.x + shift.x, at.y + shift.y, at.z + shift.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z));
      k.home.forEach((home, i) => { k.shapes[i].forEach((s) => { s.setMatrixAt(0, m.clone().multiply(home)); s.instanceMatrix.needsUpdate = true; }); k.material[i].color.copy(grey).lerp(black, askew); });
    }
    const at = V(-42, 100, 0);
    look(at.clone().addScaledVector(V(0.62, 0.42, 1).normalize(), 1720), at);
  };
  return { scene, camera, pose, total: X.total, done: X.home, blur: 10, fps: 20, info: { mounts: mounts.map((k) => k.i) } };
}

export const EXPAND = {
  'spine-untwist': untwist,
};
