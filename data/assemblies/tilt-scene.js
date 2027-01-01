/* La boucle du réglage de l'inclinaison (directive ::assembly, page layout/design) :
     tilt-set   support après support : le boulon de la tête se desserre, la voie s'incline, le boulon se resserre ; puis le train passe
   La tête bascule sur le boulon M3 de son coude de deux Joint-A. Les deux supports du bout restent à plat, celui du milieu penche
   le plus : l'inclinaison vient et repart avec la courbe. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, HEAD, BOLT, clamp, smooth, ramp, rig, frame, reader, open } from './rig.js';
import { allenKey } from './chain-scene.js';

const JA = 7.5, A = 45.8, MORE = 8, COUNT = 13 + 2 * MORE, R = 230, HIGH = 1.4 + 59 + JA; // la hauteur des boulons : un Support-C debout dans une plateforme
const ANGLES = [0, 20, 38, 20, 0].map((a) => (a * Math.PI) / 180), G = 9810, SLOW = 0.24;

function tilt(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 700 }), { scene, camera, look, paint } = set, tools = rig(kit, set), eye = kit.eye;
  const FULL = COUNT * A, flat = [];
  { let h = 0; const P = V(); for (let s = 0; s <= FULL + 8; s++) { const k = smooth((s - 60 - MORE * A) / 150) * smooth((FULL - 60 - MORE * A - s) / 150); flat.push({ P: P.clone(), k, s, t: V(Math.cos(h), 0, -Math.sin(h)), in: V(-Math.sin(h), 0, -Math.cos(h)) }); h += k / R; P.add(V(Math.cos(h), 0, -Math.sin(h))); } }
  const mid = flat[Math.round(FULL / 2)].P.clone();
  for (const q of flat) q.P.sub(mid);
  // Les plateformes, bout à bout : chaque corde fait 45,8 mm, décalée pour que son trou tombe sous la voie.
  const corner = (s) => { const q = flat[Math.round(s)]; return q.P.clone().addScaledVector(q.in, (-A * A * q.k) / 8 / R); }, holes = [];
  for (let i = 0, s = 0, a = corner(0); i < COUNT; i++) {
    let e = Math.min(flat.length - 1, s + 44);
    while (e < flat.length - 1 && corner(e).distanceTo(a) < A) e++;
    const x = corner(e).sub(a).normalize(), b = a.clone().addScaledVector(x, A);
    tools.piece('platform-a', frame(a, V(0, 1, 0), x));
    const h = a.clone().addScaledVector(x, 22.8), near = flat.reduce((p, q) => (q.P.distanceToSquared(h) < p.P.distanceToSquared(h) ? q : p));
    holes.push({ h, s: near.s, off: near.P.distanceTo(h) });
    a = b;
    s = e;
  }
  // Un coude ouvert : le logement à six pans, le boulon et l'écrou de l'animation des joints.
  const joint = (m) => { const p = tools.piece('joint-a', m, paint.built.clone()), own = []; p.traverse((n) => { if (n.isMesh) { if (n.material === paint.metal) n.visible = false; else own.push(n.material); } }); own.forEach((x) => eye.carve(x, eye.pocketA)); const lining = paint.built.clone(), ring = eye.pocket(eye.pocketA); lining.side = THREE.DoubleSide; ring.traverse((n) => { if (n.isMesh) { n.material = lining; n.castShadow = true; } }); p.children[0].add(ring); return p; };
  const metal = (o) => { const g = new THREE.Group(); o.traverse((n) => { if (n.isMesh) { n.material = paint.metal; n.castShadow = true; } }); g.add(o); g.matrixAutoUpdate = false; scene.add(g); return g; };
  const heads = [0, 3, 6, 9, 12].map((i, k) => {
    const { h, s } = holes[i + MORE], q = flat[s], top = h.clone().setY(HIGH), t = q.t, low = top.clone().add(V(0, -JA, 0));
    tools.base(h.clone().setY(9.9));
    tools.tube(h.clone().setY(1.4), low, paint.built, 'c');
    joint(frame(low, V(0, 1, 0), t.clone().negate()));
    metal(eye.nut()).matrix.copy(frame(top.clone().addScaledVector(t, -eye.pocketA.floor - 2.4), t.clone().negate(), V(0, 1, 0)));
    return { s, top, t, in: q.in, want: ANGLES[k], up: joint(new THREE.Matrix4()), hub: tools.piece('hub-b', new THREE.Matrix4()), clip: tools.piece('tie-mount', new THREE.Matrix4()), bolt: metal(eye.bolt()) };
  });
  // De part et d'autre, la voie continue tout droit sur ses supports, jusqu'au bord du cadre.
  for (const i of [-6, -3, 15, 18]) { const { h, s } = holes[i + MORE], q = flat[s]; tools.support({ P: q.P.clone().setY(HIGH + BOLT), t: q.t, n: V(0, 1, 0), k: 0 }, h.clone().setY(9.9)); }
  const length = FULL, road = { read: null, line: null }, angle = [0, 0, 0, 0, 0];
  const lay = () => {
    const list = flat.slice(0, length + 1).map((q) => {
      let i = 0;
      while (i < 3 && q.s > heads[i + 1].s) i++;
      const a = angle[i] + (angle[i + 1] - angle[i]) * smooth((q.s - heads[i].s) / (heads[i + 1].s - heads[i].s)), n = V(0, Math.cos(a), 0).addScaledVector(q.in, Math.sin(a));
      return { P: q.P.clone().setY(HIGH).addScaledVector(n, BOLT), n, s: q.s, k: 0 };
    });
    list.forEach((q, i) => { q.t = list[Math.min(list.length - 1, i + 1)].P.clone().sub(list[Math.max(0, i - 1)].P).normalize(); });
    return list;
  };
  const thin = (l) => l.filter((_, i) => i % 7 === 0 || i === l.length - 1), first = lay();
  road.read = reader(first);
  const voie = tools.track(thin(first), { length, at: (u) => road.read(u * length), spine: paint.fresh }), tool = allenKey(new THREE.MeshStandardMaterial({ color: kit.INK.fresh, roughness: 0.4, metalness: 0.3 }));
  tool.matrixAutoUpdate = false;
  scene.add(tool);

  // ---------- Le temps : trois supports, le même geste, puis le train ----------
  const LOOSE = 1.15, LEAN = 1.25, TIGHT = 1.15, GO = 0.75, ROUND = LOOSE + LEAN + TIGHT + GO, T0 = 0.35, END = T0 + 3 * ROUND, DT = 0.004, TURN = Math.PI / 3, REST = 0.16; // un sixième de tour suffit : la voie, juste au-dessus du boulon, empêche la clé d'en faire plus. REST : la clé au repos, un peu au-dessus de l'horizontale
  const start = HIGH + BOLT + 90, table = [];
  for (let x = 118; x < length; x += Math.sqrt(2 * G * (start - (HIGH + BOLT))) * SLOW * DT) table.push(x);
  const go = END + 0.55, total = go + table.length * DT + 0.35;
  let was = '';
  const pose = (t) => {
    const loose = [0, 0, 0, 0, 0];
    tool.visible = false;
    heads.forEach((h, k) => {
      const r = k >= 1 && k <= 3 ? t - T0 - (k - 1) * ROUND : -1, on = LOOSE + LEAN, turning = (x) => smooth((x - 0.3) / 0.55), back = turning(r), shut = turning(r - on);
      loose[k] = back - shut;
      angle[k] = h.want * (r < 0 ? 0 : ramp(r, LOOSE, LOOSE + LEAN - 0.1));
      const n = V(0, Math.cos(angle[k]), 0).addScaledVector(h.in, Math.sin(angle[k])), out = h.top.clone().addScaledVector(h.t, eye.pocketA.floor + 0.7 * loose[k]), spin = -TURN * loose[k];
      h.up.move(frame(h.top.clone().addScaledVector(n, JA), n.clone().negate(), h.t));
      h.hub.move(frame(h.top.clone().addScaledVector(n, BOLT - HEAD), n, h.t));
      h.clip.move(frame(h.top.clone().addScaledVector(n, BOLT), n, h.t));
      h.bolt.matrix.copy(frame(out, h.t, n)).multiply(new THREE.Matrix4().makeRotationY(-spin));
      h.bolt.matrixWorldNeedsUpdate = true;
      for (const x of [r, r - on]) if (x > 0 && x < LOOSE) { // la clé Allen arrive, le grand bras vers l'extérieur du virage ; il descend pour desserrer, remonte pour serrer
        const away = 1 - smooth(x / 0.3) + smooth((x - 0.87) / 0.28);
        tool.visible = away < 0.995;
        const swing = REST + spin;
        tool.matrix.copy(frame(out.clone().addScaledVector(h.t, 1.4 + 42 * away), h.t.clone().negate(), h.in.clone().multiplyScalar(-Math.cos(swing)).add(V(0, Math.sin(swing), 0))));
        tool.matrixWorldNeedsUpdate = true;
      }
    });
    const key = angle.map((a) => a.toFixed(5)).join();
    if (key !== was) { was = key; const list = lay(); road.read = reader(list); road.line = open(kit, list); voie.trace(thin(list), (u) => road.read(u * length)); }
    const x = table[Math.min(table.length - 1, Math.max(0, Math.floor((t - go) / DT)))], seen = t >= go && x < length - 3;
    if (!road.line) road.line = open(kit, lay());
    train.show(seen);
    if (seen) train.place(road.line.poses(x, kit.legacy.train));
    // L'œil : près de chaque support à son tour, puis tout le virage.
    const w = Math.min(2, Math.max(0, (t - T0) / ROUND)), i = Math.floor(w), u = i > 1 ? 0 : smooth(((w - i) * ROUND - (ROUND - GO)) / GO), a = heads[1 + i], b = heads[Math.min(3, 2 + i)];
    const at = a.top.clone().lerp(b.top, u), T = a.t.clone().lerp(b.t, u).normalize(), O = V(T.z, 0, -T.x), wide = ramp(t, END - 0.5, END + 0.5);
    const side = O.dot(heads[2].in) > 0 ? O.negate() : O, near = T.clone().addScaledVector(side, 0.62).add(V(0, 0.3, 0)).normalize();
    const all = T.clone().addScaledVector(side, 0.2).add(V(0, 0.4, 0)).normalize(), c = at.add(V(0, 6, 0)).lerp(V(0, 52, 0).addScaledVector(heads[2].in, 45), wide), d = near.lerp(all, wide).normalize();
    c.addScaledVector(V(-d.z, 0, d.x).normalize(), -62 * wide).add(V(0, -12 * wide, 0));
    look(c.clone().addScaledVector(d, 640 + 840 * wide), c);
  };
  const train = tools.train();
  return { scene, camera, pose, total, done: go + 1.05, blur: 6, fps: 20, info: { off: holes.map((h) => Math.round(h.off * 100) / 100), spots: heads.map((h) => h.s), END, go, total } };
}

export const TILT = { 'tilt-set': tilt };
