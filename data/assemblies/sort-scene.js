/* La boucle du tri des supports (directive ::assembly) :
     support-sort   des supports en vrac, rangés un à un par longueur, du Support-A au Support-E
   Longueurs : le tableau de la page des bases. Trois de chaque, posés à plat ; aucun n'en touche un autre. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, smooth, ramp, rig } from './rig.js';

const SIZES = [['a', 23, 22.6], ['b', 37, 36.2], ['c', 59, 58.1], ['d', 96, 94.3], ['e', 156, 152.8]], EACH = 3, R = 5.8;

/** Un tirage toujours le même. */
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const apart = (a, b) => { // la plus courte distance entre deux tubes couchés, par leurs points
  let best = 1e9;
  for (let i = 0; i <= 16; i++) for (let j = 0; j <= 16; j++) best = Math.min(best, Math.hypot(a.x + a.c * a.h * (i / 8 - 1) - b.x - b.c * b.h * (j / 8 - 1), a.z + a.s * a.h * (i / 8 - 1) - b.z - b.s * b.h * (j / 8 - 1)));
  return best;
};

function sort(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 360 }), { scene, camera, look } = set, tools = rig(kit, set), roll = dice(11);
  const black = new THREE.Color(kit.INK.fresh), grey = new THREE.Color(kit.INK.built), tubes = [], letters = [];
  let x = 22;
  SIZES.forEach(([letter, long, model], g) => {
    const from = x;
    for (let i = 0; i < EACH; i++) { tubes.push({ letter, long, g, to: V(x + R, R, 78 - long / 2), ink: set.paint.built.clone(), sy: long / model }); x += 2 * R + 1.4; }
    letters.push({ letter, x: (from + x - 1.4) / 2 });
    x += 13;
  });
  // En vrac, à gauche : les plus longs d'abord, chacun à un endroit libre.
  const laid = [];
  for (const q of [...tubes].reverse()) {
    for (let n = 0; n < 20000; n++) {
      const turn = roll() * Math.PI, h = q.long / 2, c = Math.cos(turn), s = Math.sin(turn), p = { x: -150 + (roll() - 0.5) * 290, z: (roll() - 0.5) * 210, c, s, h };
      if (Math.abs(p.x + 150) + Math.abs(c * h) > 143 || Math.abs(p.z) + Math.abs(s * h) > 100 || laid.some((o) => apart(o, p) < 2 * R + 6)) continue;
      laid.push(p);
      q.from = p;
      break;
    }
    // Couché : l'axe du tube suit (c, s) au départ, -z à l'arrivée.
    q.turn = Math.atan2(-q.from.s, q.from.c);
    q.object = tools.piece(`support-${q.letter}`, new THREE.Matrix4(), q.ink, q.sy);
  }
  // L'ordre du tri : au hasard, mais chaque longueur se remplit de gauche à droite.
  const order = tubes.map((q) => ({ q, r: roll() })).sort((a, b) => a.r - b.r).map((o) => o.q), filled = SIZES.map(() => 0);
  const slots = SIZES.map((_, g) => tubes.filter((q) => q.g === g).map((q) => q.to));
  order.forEach((q, i) => { q.to = slots[q.g][filled[q.g]++]; q.at = 0.8 + 0.42 * i; });
  const MOVE = 1.05, DONE = 0.8 + 0.42 * (order.length - 1) + MOVE;
  letters.forEach((l, g) => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const d = c.getContext('2d');
    d.font = '700 96px "Instrument Sans", "Segoe UI", Arial, sans-serif';
    d.textAlign = 'center';
    d.textBaseline = 'middle';
    d.fillStyle = '#17181b';
    d.fillText(l.letter.toUpperCase(), 64, 70);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    l.m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), l.m);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(l.x, 0.3, 95);
    scene.add(plane);
    l.from = Math.max(...tubes.filter((q) => q.g === g).map((q) => q.at)) + MOVE - 0.1;
  });
  const m = new THREE.Matrix4(), lie = new THREE.Matrix4().makeRotationZ(-Math.PI / 2); // l'axe +Y du tube, couché le long de +X
  const pose = (t) => {
    const done = ramp(t, DONE + 0.2, DONE + 0.8);
    for (const q of tubes) {
      const u = (t - q.at) / MOVE, go = smooth((u - 0.12) / 0.76), up = smooth(u / 0.42) - smooth((u - 0.58) / 0.42), end = Math.PI / 2, turn = q.turn + (end - q.turn) * go;
      const p = V(q.from.x, R, q.from.z).lerp(q.to, go).add(V(0, 46 * up, 0));
      m.makeRotationY(turn).multiply(lie).multiply(new THREE.Matrix4().makeTranslation(0, -q.long / 2, 0)).setPosition(p.clone().add(V(-q.long / 2, 0, 0).applyAxisAngle(V(0, 1, 0), turn)));
      q.object.move(m);
      q.ink.color.copy(grey).lerp(black, Math.max(done, ramp(t, q.at - 0.2, q.at) - ramp(t, q.at + MOVE + 0.25, q.at + MOVE + 0.75)));
    }
    for (const l of letters) l.m.opacity = ramp(t, l.from, l.from + 0.4);
    const near = ramp(t, DONE - 1.1, DONE + 0.9), at = V(-14, 0, -14).lerp(V(136, 0, -2), near);
    look(at.clone().addScaledVector(V(0.12 * (1 - near), 0.8, 1).normalize(), 1490 - 520 * near), at);
  };
  return { scene, camera, pose, total: DONE + 2.8, done: DONE + 0.9, blur: 8, fps: 20 };
}

export const SORT = { 'support-sort': sort };
