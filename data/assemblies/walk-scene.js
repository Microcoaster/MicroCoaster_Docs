/* La boucle de la passerelle de freinage (directive ::assembly) :
     walk-set   deux consoles vissées sur le côté du segment, puis la passerelle posée dessus et vissée par-dessous
   Pièces, places et vis : data/scenes/legacy.json. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage, find } from './cut-scene.js';
import { allenKey } from './chain-scene.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };
const ramp = (t, a, b) => smooth((t - a) / (b - a));

function walk(kit) {
  const data = kit.legacy, at = find(data, 'catwalk-brake');
  const turn = (a) => new THREE.Quaternion(a[3], a[4], a[5], a[6]), seat = new THREE.Matrix4().compose(V(at[0], at[1], at[2]), turn(at), V(1, 1, 1));
  const here = (x, y, z) => V(x, y, z).applyMatrix4(seat), along = (x, y, z) => V(x, y, z).transformDirection(seat);
  const set = stage(kit, { fov: 15 }, here(101, 0, 0), 330, { models: /^(platform|foot|base|support|joint|hub|tie|bridge|brake-run|lift-unit)/ });
  const fresh = set.paint.fresh.color, built = set.paint.built.color;
  const add = (model, a, material) => {
    const o = kit.parts.get(model).clone(true);
    o.scale.setScalar(1000);
    o.position.set(a[0], a[1], a[2]);
    o.quaternion.copy(turn(a));
    o.traverse((n) => { if (n.isMesh) { n.material = material; n.castShadow = n.receiveShadow = true; } });
    set.scene.add(o);
    return { o, home: o.position.clone(), rest: o.quaternion.clone(), up: V(0, 1, 0).transformDirection(o.matrixWorld.compose(o.position, o.quaternion, V(1, 1, 1))) };
  };
  const lines = data.steps.flatMap((s) => s.parts), brackets = [], wall = [], deck = [];
  const consoles = lines.filter((l) => l.model === 'catwalk-bracket' && l.plate === 35).flatMap((l) => l.instances || [l.at]);
  consoles.forEach((a) => brackets.push(add('catwalk-bracket', a, set.paint.fresh.clone())));
  for (const l of lines.filter((q) => q.model === 'screw-m2x5' && q.plate === 35)) {
    const s = l.instances.map((a) => add('screw-m2x5', a, set.paint.metal));
    (Math.abs(s[0].up.y) > 0.8 ? deck : wall).push(s);
  }
  const ink = set.paint.fresh.clone(), walkway = [add('catwalk-brake', at, ink), add('railing-brake', at, ink)];
  const size = new THREE.Box3().setFromObject(kit.parts.get('screw-m2x5')).max.y * 1000, key = allenKey(new THREE.MeshStandardMaterial({ color: kit.INK.fresh, roughness: 0.4, metalness: 0.3 }));
  key.scale.setScalar(0.6);
  set.scene.add(key);

  const T = { slide: [0.7, 5.4], wall: [[1.7, 3.3], [6.2, 6.7]], deck: 8.3, set: 9.7, under: [[10.5, 12.1], [14.0, 14.5]], wide: 16.9, end: 18.7 }, SCREW = 1.55;
  const jobs = [];
  [0, 1].forEach((k) => { wall[k].forEach((s, i) => jobs.push([s, T.wall[k][i], k === 0])); deck[k].forEach((s, i) => jobs.push([s, T.under[k][i], k === 0])); });
  const side = brackets.map((b) => V(0, 0, -1).applyQuaternion(b.rest)), q = new THREE.Quaternion();
  const lookWall = (k) => ({ p: brackets[k].home.clone().addScaledVector(side[k], 9).add(V(0, 4, 0)), d: along(0.45, -0.28, -1), far: 250 });
  const lookDeck = (k) => ({ p: brackets[k].home.clone().addScaledVector(side[k], 15).add(V(0, 5, 0)), d: along(0.5, -0.5, -1), far: 250 });
  const wide = { p: here(98, 2, -12), d: along(0.35, 0.75, -1), far: 1000 };
  const stops = [[0, wide], [0.15, wide], [1.5, lookWall(0)], [4.9, lookWall(0)], [5.9, lookWall(1)], [8.0, lookWall(1)], [9.0, wide], [9.6, wide], [10.6, lookDeck(0)], [13.4, lookDeck(0)], [14.2, lookDeck(1)], [15.8, lookDeck(1)], [T.wide, wide], [99, wide]];
  const pose = (t) => {
    brackets.forEach(({ o, home }, k) => {
      const u = ramp(t, T.slide[k], T.slide[k] + 0.9);
      o.visible = t > T.slide[k];
      o.position.copy(home).addScaledVector(side[k], 42 * (1 - u));
      o.traverse((n) => { if (n.isMesh) n.material.color.copy(fresh).lerp(built, ramp(t, T.wall[k][1] + SCREW, T.wall[k][1] + SCREW + 0.4) - ramp(t, T.wide - 1, T.wide)); });
    });
    key.visible = false;
    for (const [s, from, keyed] of jobs) {
      const u = (t - from) / SCREW, near = smooth(u / 0.35), drive = smooth((u - 0.35) / 0.55), out = 5 * (1 - drive) + 26 * (1 - near);
      s.o.visible = u > 0;
      s.o.position.copy(s.home).addScaledVector(s.up, out);
      s.o.quaternion.copy(s.rest).multiply(q.setFromAxisAngle(V(0, 1, 0), -Math.PI * 1.25 * drive));
      if (keyed && u > 0 && u < 1.25) { // la clé, dans la tête de la vis, tourne avec elle puis se retire
        const y = s.up.clone().negate(), ref = V(0, 1, 0).addScaledVector(y, -y.y), flat = (ref.lengthSq() < 0.2 ? along(1, 0, 0) : ref).normalize();
        const x = flat.addScaledVector(y, -flat.dot(y)).normalize().applyAxisAngle(s.up, 0.9 - Math.PI * 1.25 * drive), leave = smooth((u - 0.95) / 0.3);
        key.visible = true;
        key.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
        key.position.copy(s.o.position).addScaledVector(s.up, size - 1 + 24 * leave);
      }
    }
    const fall = ramp(t, T.deck, T.set);
    for (const { o, home } of walkway) { o.visible = t > T.deck - 0.1; o.position.copy(home).addScaledVector(V(0, 1, 0).applyQuaternion(turn(at)), 85 * (1 - fall)); }
    let k = 0;
    while (stops[k + 1][0] <= t) k++;
    const [t0, a] = stops[k], [t1, b] = stops[k + 1], u = ramp(t, t0, t1), p = a.p.clone().lerp(b.p, u);
    set.look(p.clone().addScaledVector(a.d.clone().lerp(b.d, u).normalize(), a.far * (b.far / a.far) ** u), p);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: T.end, blur: 10, fps: 20, info: { wall: wall.length, deck: deck.length, size } };
}

export const WALK = { 'walk-set': walk };
