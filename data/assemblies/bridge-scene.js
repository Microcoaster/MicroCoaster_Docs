/* La boucle des trois ponts de voie (directive ::assembly) :
     bridge-three   du fond vers l'avant : courbé vers le haut, droit, courbé vers le bas. Entre deux bouts de voie, les rails se
                    soulèvent, le pont passe dessous et se clipse sur les deux spines, puis les rails se clipsent dessus
   La courbe de chaque voie est celle de son pont, lue sur le modèle. Rails et spines se rejoignent au milieu de la pièce. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage, hose } from './cut-scene.js';
import { gutter, unclip } from './rails.js';
import { V, DROP, GAUGE, SPINE, ramp, rig, frame, draw, reader } from './rig.js';

const SPAN = 19.8, BEND = (2 * 0.9) / SPAN ** 2, HALF = 84, FREE = 50, HIGH = 17, GAP = 0.3; // la longueur du pont, sa courbure, la voie de chaque côté, le rail que l'on soulève

function three(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 240 }), { scene, camera, look, paint } = set, tools = rig(kit, set);
  const rows = [['bridge-up', BEND, 58, -66], ['bridge-straight', 0, 63, 0], ['bridge-down', -BEND, 72, 66]].map(([model, k, y, z], i) => {
    const half = draw(V(0, y, z), 0, [[HALF, k, k]], 0.5), list = half.slice(1).reverse().map((q) => ({ P: V(-q.P.x, q.P.y, z), t: V(q.t.x, -q.t.y, 0), n: V(-q.n.x, q.n.y, 0), s: HALF - q.s, k })).concat(half.map((q) => ({ ...q, s: HALF + q.s })));
    const read0 = reader(list), read = (s) => read0(s + HALF); // s = 0 au milieu du pont
    // Deux plateformes et une petite : un support de chaque côté du pont.
    const { seats } = tools.line(-(75.2 * 2 + 45.8) / 2, 'bab', z);
    for (const seat of [seats[0], seats[2]]) {
      let lo = -HALF, hi = HALF;
      for (let j = 0; j < 40; j++) { const m = (lo + hi) / 2, q = read(m); if (q.P.x - q.n.x * 32.1 < seat.x) lo = m; else hi = m; }
      tools.support(read(lo), seat);
    }
    for (const side of [-1, 1]) {
      for (let s = 15; s < HALF - 1; s += 9.4) if (Math.abs(s - 60) > 5.2) { const q = read(side * s); tools.piece('tie', frame(q.P, q.n, q.t)); }
      const spine = hose(SPINE, paint.built), S = [];
      for (let s = GAP; s <= HALF; s += 3) { const q = read(side * s); S.push(q.P.clone().addScaledVector(q.n, -DROP)); }
      spine.trace(S);
      scene.add(spine);
    }
    const rails = [-1, 1].flatMap((side) => [-1, 1].map((across) => { const h = gutter(paint.rail, across * side); scene.add(h); return { h, side, across }; }));
    const lift = (amp) => { for (const { h, side, across } of rails) {
      const line = [];
      for (let s = GAP; s <= HALF; s += 2.6) { const q = read(side * s), u = unclip(amp - s / FREE, HIGH, 2.6); line.push({ P: q.P.clone().add(V(0, 0, across * (GAUGE / 2 + u.out))).addScaledVector(q.n, u.up), n: q.n, open: u.open }); } // le rail quitte les traverses une à une, du bout coupé vers le support
      h.trace(line);
    } };
    const q = read(-SPAN / 2), ink = paint.fresh.clone(), home = frame(q.P, q.n, q.t), bridge = tools.piece(model, home, ink);
    return { lift, bridge, home, up: read(0).n, wait: 0.45 * i, was: -1 };
  });
  const T = { up: 0.7, raised: 2.3, come: 2.3, over: 3.8, snap: 4.1, seated: 4.5, down: 4.9, shut: 6.6 }, END = T.shut + 0.9;
  const pose = (t) => {
    for (const r of rows) {
      const u = t - r.wait, amp = ramp(u, T.up, T.raised) - ramp(u, T.down, T.shut);
      if (amp !== r.was) { r.lift(amp); r.was = amp; }
      const side = 1 - ramp(u, T.come, T.over), high = 5 * (1 - ramp(u, T.snap, T.seated));
      r.bridge.visible = u > T.come;
      r.bridge.move(new THREE.Matrix4().makeTranslation(r.up.x * high, r.up.y * high, 40 * side).multiply(r.home));
    }
    const near = ramp(t, 0.2, 2.6) - ramp(t, END, END + 1.6), at = V(0, 48 - 9 * near, 6 + 4 * near);
    look(at.clone().addScaledVector(V(-0.34, 0.62, 1).normalize(), 860 - 120 * near), at);
  };
  return { scene, camera, pose, total: END + 2.9, done: END, blur: 10, fps: 20 };
}

export const BRIDGE = { 'bridge-three': three };
