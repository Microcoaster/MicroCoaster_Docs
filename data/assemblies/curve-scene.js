/* La boucle du train en virage (directive ::assembly, page layout/physics) :
     curve-angle   le train vu de dessus dans une courbe large, puis dans une courbe serrée
   L'angle dessiné est celui que font deux wagons voisins : entre le prolongement du wagon de derrière et l'axe de celui de devant.
   L'œil suit le train. La voie est à plat pour la lecture. Le temps est ralenti. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, ACCENT, smooth, rig, reader, open } from './rig.js';
import { guide, chain, lay } from './ground.js';
import { stand } from './stand.js';

const HIGH = 76, WIDE = 280, TIGHT = 125, SPEED = 165, LONG = 118; // LONG : les côtés de l'angle

/** La voie à plat : [longueur, courbure au début, à la fin]. */
function road() {
  const list = [], bends = [[330, 0, 0], [110, 0, 1 / WIDE], [310, 1 / WIDE, 1 / WIDE], [110, 1 / WIDE, 0], [130, 0, 0], [110, 0, -1 / TIGHT], [130, -1 / TIGHT, -1 / TIGHT], [110, -1 / TIGHT, 0], [430, 0, 0]], P = V(0, HIGH, 0);
  let h = -0.55, s = 0;
  for (const [L, a, b] of bends) for (let i = 0; i < L; i += 2) {
    const k = a + (b - a) * smooth(i / L);
    list.push({ P: P.clone(), t: V(Math.cos(h), 0, -Math.sin(h)), n: V(0, 1, 0), s, k: 0, bend: k });
    h += k * 2;
    s += 2;
    P.add(V(Math.cos(h) * 2, 0, -Math.sin(h) * 2));
  }
  return list;
}

function curve(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 460 }), { scene, camera, look, paint } = set, tools = rig(kit, set);
  const list = road(), read = reader(list), L = list[list.length - 1].s, thin = list.filter((_, i) => i % 3 === 0 || i === list.length - 1);
  tools.track(thin, { length: L, at: (u) => read(u * L), spine: paint.fresh });
  // La base : de tous les départs de chaîne possibles, celui qui reste le mieux sous la voie, d'un bout à l'autre.
  const under = (p) => { let d = 1e9; for (const q of thin) d = Math.min(d, Math.hypot(q.P.x - p.x, q.P.z - p.z)); return d; };
  const tries = Array.from({ length: 12 }, (_, i) => { const from = -10 - i * 7, c = chain(guide(read, [[from, L + 20]])), miss = Math.max(...c.joints.map((p, k) => (k && k < c.joints.length - 1 ? under(p) : 0))); return { from, c, miss }; }), good = tries.reduce((b, t) => (t.miss < b.miss ? t : b));
  const base = lay(tools, good.c), n = Math.round((L - 60) / 170), held = stand(tools, { read, thin, base, spots: Array.from({ length: n + 1 }, (_, i) => [30 + (i * (L - 120)) / n, 60]) });
  const train = tools.train(), line = open(kit, list), geometry = new THREE.BufferGeometry(), N = 24;
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 2) * 3), 3));
  geometry.setIndex(Array.from({ length: N }, (_, i) => [0, i + 1, i + 2]).flat());
  const ink = (opacity) => new THREE.MeshBasicMaterial({ color: ACCENT, side: THREE.DoubleSide, transparent: true, opacity, depthTest: false }), fan = new THREE.Mesh(geometry, ink(0.4));
  fan.frustumCulled = false;
  fan.renderOrder = 20;
  const sides = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1, 12).translate(0, 0.5, 0), ink(1)); m.renderOrder = 21; scene.add(m); return m; });
  scene.add(fan);
  const from = 130, to = L - 200, total = (to - from) / SPEED, ball = kit.legacy.train.coupling, seen = { wide: 0, tight: 0 };
  const eye = V(0, 1, 0.3).normalize(), up = V(0, 1, 0);
  const angle = (s) => {
    const cars = line.poses(s, kit.legacy.train), axis = (m) => V().setFromMatrixColumn(m, 0).setY(0).normalize(), front = axis(cars[1]), rear = axis(cars[2]);
    return { cars, front, rear, turn: Math.atan2(rear.clone().cross(front).y, rear.dot(front)), pin: V(ball.ball, 0, 0).applyMatrix4(cars[2]).setY(HIGH + 27) };
  };
  const pose = (time) => {
    const s = Math.min(to, from + time * SPEED), { cars, front, rear, turn, pin } = angle(s), at = geometry.attributes.position;
    train.place(cars);
    at.setXYZ(0, pin.x, pin.y, pin.z);
    for (let i = 0; i <= N; i++) { const d = rear.clone().applyAxisAngle(up, (turn * i) / N).multiplyScalar(LONG).add(pin); at.setXYZ(i + 1, d.x, d.y, d.z); }
    at.needsUpdate = true;
    [front, rear].forEach((d, i) => { sides[i].position.copy(pin); sides[i].quaternion.setFromUnitVectors(up, d); sides[i].scale.set(1, LONG, 1); });
    const c = pin.clone().setY(HIGH);
    look(c.clone().addScaledVector(eye, 1420), c);
  };
  for (let s = from; s < to; s += 5) { const a = Math.abs((angle(s).turn * 180) / Math.PI), k = s < 900 ? 'wide' : 'tight'; seen[k] = Math.max(seen[k], a); }
  return { scene, camera, pose, total, done: total, blur: 6, fps: 20, info: { L, total, seen, held: held.held, skipped: held.skipped, base: tries.map((t) => [t.from, Math.round(t.miss)]), types: good.c.types.join('') } };
}

export const CURVE = { 'curve-angle': curve };
