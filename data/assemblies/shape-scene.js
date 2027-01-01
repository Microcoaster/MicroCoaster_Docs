/* La pose de la voie d'une figure (directive ::assembly, page layout/elements) :
     make-corkscrew   la spine se courbe et se fixe tête après tête, puis les traverses, puis un rail après l'autre, et le train passe
   La figure, sa base et ses supports sont ceux de figure-scene.js. Avant d'être fixée, une tige est droite : elle ne prend que la part
   de courbure que lui donnent déjà les têtes passées, et sa partie libre rejoint sa place à mesure qu'on avance. */

import * as THREE from '/vendor/three/three.module.min.js';
import { V, clamp, smooth, ramp, GAUGE, DROP } from './rig.js';
import { figure } from './figure-scene.js';

const T = { slide: 0.9, spine: [0.9, 5.5], ties: [5.5, 7.9], rails: [[7.9, 11.9], [11.9, 15.9]], train: 16.2 }, STEP = 4, AWAY = 1100;
const spread = (u) => u * u * (3 - 2 * u) * 0.5 + u * 0.5; // on démarre et on finit doucement

/* `form` : la voie monte à la verticale devant une structure. La tige arrive d'en haut, déjà cintrée un peu plus que sa forme finale. */
/* `sides: false` : les approches sont posées ailleurs (join-scene.js). `lag` : le décalage des traverses ; `lean` : la spine souple s'écarte de ce côté ;
   `come(k)` : d'où arrive une tige, de 1 (au loin) à 0 (en place). */
export function maker({ tools, paint, read, from, to, L, form, sides = true, lag = 0, lean = 0, come }) {
  const N = Math.round(L / STEP), ds = L / N, quat = (q) => { const b = q.t.clone().cross(q.n).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(q.t, b.clone().cross(q.t), b)); };
  const home = Array.from({ length: N + 1 }, (_, i) => read(i * ds)), Q = home.map(quat), bend = Q.slice(1).map((q, i) => Q[i].clone().invert().multiply(q)), none = new THREE.Quaternion();
  const shift = (q, d, e) => { const b = q.t.clone().cross(q.n).normalize(); return q.P.clone().addScaledVector(b, d).addScaledVector(q.n, e); };
  /* Une tige fixée jusqu'à `p` (en millimètres) : à sa place avant, souple après. `side` : elle s'écarte un peu de ce côté. */
  const rod = (p, d, e, side, slide) => {
    const k = Math.min(N, Math.floor(p / ds)), hold = form ? 1 + 0.06 * (1 - clamp(p / L)) : clamp(p / L) ** 0.55, out = home.slice(0, k + 1).map((q) => shift(q, d, e)), turn = Q[k].clone(), at = out[k].clone(), loose = clamp((L - p) / 260), yaw = new THREE.Quaternion();
    for (let i = k; i < N; i++) {
      const s = (i - k) * ds, near = Math.exp(-s / 50), part = hold + (1 - hold) * near;
      turn.multiply(none.clone().slerp(bend[i], part)).multiply(yaw.setFromAxisAngle(V(0, 1, 0), (-side * 0.16 * loose * ds * Math.exp(-s / 40)) / 40)).normalize();
      // le rail suit sa propre longueur : plus court que l'axe d'un côté de la vrille, plus long de l'autre
      const len = shift(home[i + 1], d, e).distanceTo(shift(home[i], d, e));
      at.addScaledVector(V(1, 0, 0).applyQuaternion(turn), len);
      out.push(at.clone());
    }
    if (slide && come) { const v = come(slide / AWAY); out.forEach((q) => q.add(v)); } else if (slide) out.forEach((q) => q.addScaledVector(form ? V(0, 1, 0) : home[0].t, slide));
    return out;
  };
  // Les approches, déjà montées, de chaque côté de la figure.
  for (const [a, b] of sides ? [[from, 0], [L, to]] : []) if (b - a > 1) tools.track(Array.from({ length: Math.ceil((b - a) / 8) + 1 }, (_, i, l) => read(a + ((b - a) * i) / Math.ceil((b - a) / 8))), { count: Math.round((b - a) / 9.4), at: (u) => read(a + u * (b - a)), spine: paint.fresh });
  const COUNT = Math.round(L / 9.4), mine = tools.track(home, { count: COUNT, at: (u) => read(u * L + lag), spine: paint.fresh }), places = Array.from({ length: COUNT }, (_, i) => mine.ties[0].getMatrixAt(i, new THREE.Matrix4()) || null);
  const at = places.map((_, i) => { const m = new THREE.Matrix4(); mine.ties[0].getMatrixAt(i, m); return { m, n: read(((i + 0.5) / COUNT) * L + lag).n }; }), gone = new THREE.Matrix4().makeScale(0, 0, 0);
  const clips = tools.made.filter((o) => o.model === 'tie-mount').map(({ holder }) => { const m = holder.matrix.clone(), p = V().setFromMatrixPosition(m); let s = -1, best = 60; home.forEach((q, i) => { const d = q.P.distanceTo(p); if (d < best) { best = d; s = i * ds; } }); return { holder, m, s, n: read(Math.max(0, s)).n }; }).filter((c) => c.s >= 0);
  const drop = (m, n, u, h) => new THREE.Matrix4().makeTranslation(...n.clone().multiplyScalar(h * (1 - smooth(u))).toArray()).multiply(m);
  const pose = (t) => {
    const gait = ([a, b]) => L * spread(clamp((t - a) / (b - a))), p = gait(T.spine), sl = (a) => AWAY * (1 - ramp(t, a - T.slide, a)) ;
    mine.lines[0].visible = t > T.spine[0] - T.slide;
    mine.lines[0].trace(rod(p, 0, -DROP, lean, sl(T.spine[0])));
    for (const c of clips) { const u = (p - c.s + 14) / 14; c.holder.visible = u > 0 || t >= T.spine[1]; c.holder.matrix.copy(drop(c.m, c.n, t >= T.spine[1] ? 1 : u, 14)); }
    const wave = clamp((t - T.ties[0]) / (T.ties[1] - T.ties[0])) * (COUNT + 8);
    at.forEach(({ m, n }, i) => { const u = (wave - i) / 8; for (const x of mine.ties) x.setMatrixAt(i, u <= 0 ? gone : drop(m, n, u, 16)); });
    for (const x of mine.ties) x.instanceMatrix.needsUpdate = true;
    T.rails.forEach((r, k) => { const side = k ? 1 : -1, line = mine.lines[k + 1]; line.visible = t > r[0] - T.slide; if (line.visible) line.trace(rod(gait(r), (side * GAUGE) / 2, 0, side, sl(r[0]))); });
  };
  return { pose, start: T.train };
}

export const SHAPE = { 'make-corkscrew': (kit) => figure(kit, 'corkscrew', maker) };
