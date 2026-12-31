/* La boucle du virage incliné (directive ::assembly) :
     bank-turn   le même virage pris à la même vitesse, d'abord à plat, puis incliné
   Chaque tête de support bascule sur le boulon de son coude, comme sur un vrai circuit. En tout point, l'inclinaison est
   celle qui annule la poussée de côté : tan(angle) = v²/(r·g), 57 degrés au milieu de la courbe, l'exemple de la page de la
   physique. Les flèches : en caramel, la poussée de côté ; en noir, la charge sur les roues qui portent. Le temps est ralenti. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, HEAD, BOLT, ACCENT, smooth, ramp, rig, frame, reader, open } from './rig.js';

const R = 178, HIGH = 74, PUSH = 1.5, ONE = 30; // le rayon au pied des têtes, la hauteur des boulons, v²/(r·g) dans la courbe, la longueur d'une flèche de 1 g
const TURN = 1.05, EASE = 240, LEAD = 400, RUN = 200;

function turn(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 520 }), { scene, camera, look, paint } = set, tools = rig(kit, set);
  // Le tracé au sol : une droite, la courbe qui se serre, l'arc, la courbe qui s'ouvre, une droite. `h` : le cap, 0 vers l'œil.
  let slack = 0; // ce que les deux raccords tournent déjà
  for (let i = 0; i < EASE; i++) slack += (2 * Math.tan(Math.atan(PUSH) * smooth(i / EASE))) / PUSH / R;
  const MIDDLE = (2 * TURN - slack) * R, bend = [[LEAD, 0, 0], [EASE, 0, 1], [MIDDLE, 1, 1], [EASE, 1, 0], [LEAD, 0, 0]], flat = [];
  { let h = TURN, P = V(), s = 0; for (const [L, a, b] of bend) for (let i = 0; i < L; i++) { const k = Math.tan(Math.atan(PUSH) * (a + (b - a) * smooth(i / L))) / PUSH; flat.push({ P: P.clone(), h, k, s: s++ }); h -= k / R; P.add(V(Math.sin(h), 0, Math.cos(h))); } }
  const mid = flat[Math.round(flat.length / 2)].P.clone();
  for (const q of flat) { q.P.sub(mid); q.t = V(Math.sin(q.h), 0, Math.cos(q.h)); q.in = V(-Math.cos(q.h), 0, Math.sin(q.h)); q.angle = Math.atan(PUSH * q.k); }
  const lay = (amp) => {
    const list = flat.map((q) => { const n = V(0, Math.cos(q.angle * amp), 0).addScaledVector(q.in, Math.sin(q.angle * amp)); return { P: q.P.clone().setY(HIGH).addScaledVector(n, BOLT), n, k: q.k, s: q.s }; });
    list.forEach((q, i) => { q.t = list[Math.min(list.length - 1, i + 1)].P.clone().sub(list[Math.max(0, i - 1)].P).normalize(); });
    return list;
  };
  // Les plateformes suivent la courbe ; un support dans le trou d'une sur trois.
  const A = 45.8, spots = [], corner = (s) => { const q = flat[Math.min(flat.length - 1, Math.max(0, Math.round(s)))]; return q.P.clone().addScaledVector(q.in, -1.5 * q.k); };
  for (let s = 6; s + A < flat.length; s += A) {
    const a = corner(s), b = corner(s + A), x = b.clone().sub(a).normalize();
    tools.piece('platform-a', frame(a, V(0, 1, 0), x));
    spots.push(Math.round(s + A / 2));
  }
  const middle = Math.floor(spots.length / 2), heads = spots.filter((_, i) => (i - middle) % 3 === 0).map((s) => {
    const q = flat[s], top = q.P.clone().setY(HIGH), ground = q.P.clone().setY(9.9);
    tools.base(ground);
    tools.tube(ground.clone().setY(1.4), top.clone().setY(HIGH - 7.5), paint.built);
    return { q, top, hub: tools.piece('hub-b', frame(top, V(0, 1, 0), q.t)), clip: tools.piece('tie-mount', frame(top, V(0, 1, 0), q.t)), pin: tools.hinge(top, V(0, 1, 0), V(0, -1, 0), paint.built, q.t) };
  });
  const length = flat.length - 1, road = { list: lay(0), read: null, line: null };
  road.read = reader(road.list);
  const thin = (list) => list.filter((q, i) => i % 7 === 0 || i === list.length - 1), voie = tools.track(thin(road.list), { length, at: (u) => road.read(u * length), spine: paint.fresh });
  let set0 = -1;
  const incline = (amp) => {
    if (amp === set0) return;
    set0 = amp;
    road.list = lay(amp);
    road.read = reader(road.list);
    road.line = open(kit, road.list);
    voie.trace(thin(road.list), (u) => road.read(u * length));
    for (const { q, top, hub, clip, pin } of heads) {
      const p = road.list[q.s];
      hub.move(frame(p.P.clone().addScaledVector(p.n, -HEAD), p.n, p.t));
      clip.move(frame(p.P, p.n, p.t));
      pin(top, p.n, V(0, -1, 0));
    }
  };
  const train = tools.train(), side = tools.arrow(ACCENT, 2.5), load = tools.arrow(kit.INK.fresh, 2.5);
  const T0 = 0.1, WAY = length - 150, one = WAY / RUN, T = { tilt: T0 + one - 0.6, tilted: T0 + one + 1.3, second: T0 + one + 1.0 };
  T.back = T.second + one - 0.4;
  T.total = T.back + 2.0;
  const STILL = T.second + one * 0.53;
  const pose = (time) => {
    const t = time >= T.total ? STILL : time, amp = ramp(t, T.tilt, T.tilted) - ramp(t, T.back, T.back + 1.8);
    incline(amp);
    const run = t < T.second ? t - T0 : t - T.second, s = 140 + run * RUN;
    train.show(run > -0.1 && s < length - 2);
    if (s < length - 2 && s > 120) train.place(road.line.poses(s, kit.legacy.train));
    const at = Math.min(length, Math.max(0, s - 55)), q = road.read(at), b = q.t.clone().cross(q.n).normalize(), a = flat[Math.round(at)], phi = a.angle * amp, F = PUSH * a.k;
    const push = F * Math.cos(phi) - Math.sin(phi), press = F * Math.sin(phi) + Math.cos(phi), seen = s < length - 2 ? 1 : 0;
    const heart = q.P.clone().addScaledVector(q.n, 13), out = b.multiplyScalar(Math.sign(b.dot(a.in)) * -1);
    side.aim(heart.clone().addScaledVector(out, 12), out.clone().multiplyScalar(Math.max(0, push) * ONE), seen);
    load.aim(heart.clone().addScaledVector(q.n, 14 + press * ONE), q.n.clone().multiplyScalar(-press * ONE), seen * smooth(a.k * 1.5));
    const c = V(-112, 72, 0);
    look(c.clone().addScaledVector(V(-0.16, 0.5, 1).normalize(), 1400), c);
  };
  return { scene, camera, pose, total: T.total, done: T.total, blur: 8, fps: 20, info: T };
}

export const BANK = { 'bank-turn': turn };
