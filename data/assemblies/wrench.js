/* La clé Allen dans un endroit étroit : où son grand bras peut passer, et le geste qui va avec. La clé tourne dans la place libre,
   sort de la vis, revient en arrière au-dessus du plastique et reprend, jusqu'à ce que la vis soit serrée. */

import * as THREE from '/vendor/three/three.module.min.js';

const clamp = (u) => Math.min(1, Math.max(0, u)), soft = (u) => { const x = clamp(u); return x * x * (3 - 2 * x); };
const SHORT = 19, LONG = 62, R = 1.45, STEP = Math.PI / 60;

/** La place libre autour d'une vis. `set(angle, sortie)` pose la clé, `depths` : de combien la vis peut dépasser ; `skip` : ce qui ne compte pas (la clé, la vis). Rend l'arc libre le plus
    large, [début, fin] en radians, ou le tour entier s'il n'y a rien. */
export function room(scene, key, set, skip, { want = 0, depths = [0] } = {}) {
  scene.updateMatrixWorld(true);
  const solid = [], ray = new THREE.Raycaster(), sides = new Map();
  const walk = (o) => { if (!o.visible || o === key || skip.includes(o)) return; if (o.isMesh && !o.isSprite) solid.push(o); o.children.forEach(walk); };
  walk(scene);
  for (const o of solid) for (const m of [].concat(o.material)) if (!sides.has(m)) { sides.set(m, m.side); m.side = THREE.DoubleSide; }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  const free = (angle) => depths.every((depth) => {
    set(angle, depth); key.updateMatrixWorld(true);
    for (const [y, z] of [[0, 0], [1.7, 0], [-1.7, 0], [0, 1.7], [0, -1.7]]) {
      a.set(R, -SHORT + y * R, z * R).applyMatrix4(key.matrixWorld); b.set(LONG + 1, -SHORT + y * R, z * R).applyMatrix4(key.matrixWorld);
      ray.set(a, d.copy(b).sub(a).normalize()); ray.far = a.distanceTo(b);
      if (ray.intersectObjects(solid, false).length) return false;
    }
    return true;
  });
  const n = Math.round((2 * Math.PI) / STEP), ok = Array.from({ length: n }, (_, i) => free(i * STEP));
  for (const [m, side] of sides) m.side = side;
  if (ok.every(Boolean)) return [want - Math.PI, want + Math.PI];
  let best = [0, 0];
  for (let i = 0; i < n; i++) if (ok[i] && !ok[(i + n - 1) % n]) { let k = 0; while (ok[(i + k) % n]) k++; if (k > best[1]) best = [i, k]; }
  return [best[0] * STEP, (best[0] + best[1] - 1) * STEP];
}

/** Le geste : `u` de 0 à 1, `arc` la place libre. Rend le tour fait par la vis, l'angle de la clé et son écart à la vis, en mm.
    L'angle décroît : c'est le sens où l'on serre, vu de la tête. */
export function strokes(u, arc, { most = 1.5, count = 3, want = 0.9, lift = 5 } = {}) {
  const wide = Math.min(most, arc[1] - arc[0] - 0.14), lo = arc[0] + 0.07, hi = arc[1] - 0.07;
  const top = Math.min(hi, Math.max(lo + wide, want + wide / 2)), HAND = 0.42, one = 1 / (count - (count > 0 ? HAND : 0));
  const v = clamp(u), i = Math.min(count - 1, Math.floor(v / one)), w = (v - i * one) / one, last = i === count - 1;
  const go = soft(w / (1 - HAND)), back = last ? 0 : soft((w - (1 - HAND)) / HAND);
  return { turn: wide * (i + go), full: wide * count, angle: top - wide * (go - back), off: last ? 0 : Math.sin(Math.PI * clamp((w - (1 - HAND)) / HAND)) * lift };
}

/** Une horloge qui ralentit sur des passages : [[début, fin, facteur]]. Rend le temps de la scène et la durée en plus. */
export function slow(parts) {
  const to = (t) => parts.reduce((s, [a, b, k]) => s + Math.max(0, Math.min(t, b) - a) * (k - 1), t);
  return { to, more: parts.reduce((s, [a, b, k]) => s + (b - a) * (k - 1), 0), at: (real) => { let t = real; for (const [a, b, k] of parts) { if (t <= a) break; const long = (b - a) * k; t = t >= a + long ? t - long + (b - a) : a + (t - a) / k; } return t; } };
}
