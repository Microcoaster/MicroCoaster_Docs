/* La boucle du train posé sur la voie (directive ::assembly) :
     train-on   au Track-Bridge, les deux bouts de rail se soulèvent, le train s'enfile dessus, roule au pied du lift, les rails se reclipsent
   Le Track-Bridge est l'endroit où les rails sont coupés et se retirent (chapitre 12 du manuel du Legacy Kit). */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { gutter, along, unclip } from './rails.js';
import { offset } from '/js/scene.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };

const soft = (u) => { const x = clamp(u); return x * x * (3 - 2 * x); };

const FREE = 122, HIGH = 23, T = { up: 0.9, raised: 3.0, come: 2.7, held: 4.1, slide: 4.4, there: 9.2, down: 9.4, shut: 12.0, end: 13.8 };

function enter(kit) {
  const data = kit.legacy, track = data.track, train = data.train, bridge = data.steps.flatMap((s) => s.parts).find((l) => l.model === 'bridge-straight').at, CUT = bridge[0];
  const set = stage(kit, { fov: 15 }, V(-40, 50, 0), 420, { models: /^(lift|platform|foot|base|support|joint|hub|tie|bridge|chain)/, black: /^bridge/, shade: 380 });
  const thin = (path) => path.filter((q, i) => i % 2 === 0 || i === path.length - 1);
  const before = track.path.filter((q, i) => i > track.path.length - 420 && (q[0] < CUT || Math.abs(q[2]) > 20)), after = track.path.filter((q, i) => i > track.path.length - 300 && q[0] >= CUT && Math.abs(q[2]) < 20).concat(track.lift);
  const tube = (points, radius, color) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'centripetal'), points.length * 2, radius, 16, false), new THREE.MeshStandardMaterial({ color, roughness: 0.45, shadowSide: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; set.scene.add(m); };
  tube(offset(THREE, thin(track.path.slice(-420)), 0, track.spineOffset, false), track.spineRadius, kit.INK.built);
  const start = [CUT, after[0][1] + ((before[before.length - 1][1] - after[0][1]) * (after[0][0] - CUT)) / Math.max(0.01, after[0][0] - before[before.length - 1][0]), 0, 0, 1, 0];
  for (const side of [-1, 1]) { const laid = gutter(set.paint.rail, side); laid.trace(along(before.concat([[CUT - 0.2, ...start.slice(1)]]), side)); set.scene.add(laid); }
  // Les rails du côté du lift : `front`, l'endroit où ils quittent les traverses, file du Track-Bridge vers le lift, puis revient.
  const whole = [[CUT + 0.2, ...start.slice(1)]].concat(after.slice(1)), raise = (x, amp) => HIGH * smooth(((CUT + FREE * amp - x) / FREE - 0.06) / 0.94);
  const rails = [-1, 1].map((side) => { const h = gutter(set.paint.rail, side); set.scene.add(h); return { h, side, line: along(whole, side) }; });

  // Le trajet du train : à la main dans l'axe des bouts de rail, puis sur les rails soulevés, puis sur la voie.
  const lead = Array.from({ length: 90 }, (_, i) => [CUT - 360 + 4 * i, start[1] + HIGH, 0, 0, 1, 0]), up = whole.map((q, i) => {
    const a = whole[Math.max(0, i - 1)], b = whole[Math.min(whole.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] + raise(b[0], 1) - a[1] - raise(a[0], 1), l = Math.hypot(dx, dy);
    return [q[0], q[1] + raise(q[0], 1), 0, -dy / l, dx / l, 0];
  });
  const line = kit.course(THREE, { lift: lead.concat(up), path: [[600, 900, 0, 0, 1, 0], [-900, 900, 0, 0, 1, 0]] });
  const cars = train.vehicles.map(() => { const g = new THREE.Group(); g.matrixAutoUpdate = false; set.scene.add(g); return g; });
  for (const p of train.parts) p.instances.forEach((a, i) => {
    const tone = train.tones[p.tone], m = new THREE.Mesh(kit.train(p.key), new THREE.MeshStandardMaterial({ color: tone.color, roughness: tone.metal ? 0.34 : tone.roughness + 0.1, metalness: tone.metal ? 0.45 : 0, shadowSide: THREE.DoubleSide }));
    m.position.set(a[0], a[1], a[2]);
    m.quaternion.set(a[3], a[4], a[5], a[6]);
    if (a.length > 7) m.scale.set(a[7], a[8], a[9]);
    m.castShadow = true;
    cars[p.of[i]].add(m);
  });

  const WAIT = 360 - 24, GOAL = 360 + FREE + 108; // l'avant du train, en millimètres depuis le début du trajet
  const pose = (t) => {
    const amp = soft((t - T.up) / (T.raised - T.up)) - soft((t - T.down) / (T.shut - T.down)), spread = 1 - 0.65 * (smooth((t - T.raised + 0.3) / 0.6) - smooth((t - T.down + 0.2) / 0.5));
    for (const { h, side, line: L } of rails) h.trace(L.map(({ P, n }) => { const u = unclip((CUT + FREE * amp - P.x) / FREE, HIGH); return { P: P.clone().add(V(0, u.up, side * u.out * spread)), n, open: u.open }; }));
    const come = smooth((t - T.come) / (T.held - T.come)), u = clamp((t - T.slide) / (T.there - T.slide)), s = WAIT + (GOAL - WAIT) * (0.5 * smooth(u) + 0.5 * u * u * (3 - 2 * u));
    line.poses(s, train).forEach((frame, i) => {
      cars[i].visible = t > T.come;
      cars[i].matrix.copy(frame).premultiply(new THREE.Matrix4().makeTranslation(-70 * (1 - come), 95 * (1 - come), 0));
      cars[i].matrixWorldNeedsUpdate = true;
    });
    const go = smooth((t - T.slide - 0.6) / (T.there - T.slide - 0.6)), back = smooth((t - T.down + 0.3) / 1.4), at = V(CUT - 8, 58, 0).lerp(V(CUT + 96, 62, 0), go).lerp(V(CUT + 72, 58, 0), back);
    set.look(at.clone().addScaledVector(V(-0.5 + 0.18 * go, 0.42, 0.85).normalize(), 650 + 130 * go), at);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: T.shut, blur: 10, fps: 20 };
}

export const ENTER = { 'train-on': enter };
