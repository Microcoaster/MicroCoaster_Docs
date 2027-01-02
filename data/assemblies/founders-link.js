/* La liaison entre deux plateformes de la Founders Edition (founders-link). Le disque de l'une descend dans l'anneau de l'autre.
   Une bille cylindrique à collerette, poussée par un ressort, sort du disque et tombe dans les crans de l'anneau : on tourne, elle
   passe d'un cran au suivant, et l'angle reste. Formes : dessins de la boutique et photo des billes (founders-kit-photo-2).
   Repère d'une plateforme : le milieu de l'anneau à l'origine, le disque à +X. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { merge } from './chain-scene.js';
import { V, ramp } from './rig.js';

const { PI, sin, cos, sqrt, round, abs, min, max } = Math;
const HOLE = 22.8, LINK = 45.8, TOP = 16.5, LOW = 12, WIDE = 17.5; // trou, disque, épaisseur, dessus de l'anneau, rayon du corps
const STEP = (25 * PI) / 180, NOTCH = 2.9, AXIS = 11.1, TIP = 2.35, BALL = 6.8; // crans : écart, rayon, place ; bille : rayon, hauteur
const wall = (a) => { const k = max(-2, min(2, round(a / STEP))), d = a - k * STEP, r = NOTCH ** 2 - (AXIS * sin(d)) ** 2; return abs(a) > 2.5 * STEP || r < 0 ? 12.5 : AXIS * cos(d) + sqrt(r); };
/** Où s'arrête le centre du bout rond de la bille, l'angle `a` compté depuis le cran du milieu : au fond du cran, ou contre une arête. */
const rest = (a) => {
  const d = abs(a - STEP * round(a / STEP)), slack = NOTCH - TIP, edge = 12.46, g = STEP / 2 - d, s = TIP ** 2 - (edge * sin(g)) ** 2;
  const ridge = s > 0 ? edge * cos(g) - sqrt(s) : 99, floor = AXIS * sin(d) < slack ? AXIS * cos(d) + sqrt(slack ** 2 - (AXIS * sin(d)) ** 2) : 99;
  return min(ridge, floor);
};

const shape = (pts, holes = []) => { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))); for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z)))); return s; };
const rise = (s, y0, y1, b = 0) => new THREE.ExtrudeGeometry(s, { depth: y1 - y0 - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 3, curveSegments: 8 }).rotateX(-PI / 2).translate(0, y0 + b, 0);
const circle = (x, r, n = 72) => Array.from({ length: n }, (_, i) => [x + r * cos((2 * PI * i) / n), r * sin((2 * PI * i) / n)]);
/** Un solide tourné dont chaque pan garde ses arêtes vives. */
const crisp = (pts, x = 0, n = 72) => merge(pts.slice(1).map((p, i) => turned([pts[i], p], x, n)));
const turned = (pts, x = 0, n = 72) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n).translate(x, 0, 0);
/** Le corps vu de dessus : un rond, entaillé autour de l'anneau (rayon `a`) et du disque (rayon `b`), et sa fente en queue d'aronde de chaque côté. */
function outline(a, b) {
  const meet = (d, r) => (d * d + WIDE ** 2 - r ** 2) / (2 * d * WIDE), u = Math.acos(-meet(HOLE, a)), w = Math.acos(meet(LINK - HOLE, b)), pts = [];
  const big = (t0, t1, n) => { for (let i = 0; i <= n; i++) { const t = t0 + ((t1 - t0) * i) / n; pts.push([HOLE + WIDE * cos(t), WIDE * sin(t)]); } };
  const cut = (x, r, t0, t1, n = 28) => { for (let i = 1; i < n; i++) { const t = t0 + ((t1 - t0) * i) / n; pts.push([x + r * cos(t), r * sin(t)]); } };
  const slot = (s) => pts.push([HOLE + s * 2.5, s * 17.3], [HOLE + s * 3.6, s * 13.6], [HOLE - s * 3.6, s * 13.6], [HOLE - s * 2.5, s * 17.3]);
  const open = Math.acos(2.6 / WIDE);
  big(w, open, 12); slot(1); big(PI - open, u, 12);
  const pa = Math.atan2(WIDE * sin(u), HOLE + WIDE * cos(u)); cut(0, a, pa, -pa);
  big(-u, -(PI - open), 12); slot(-1); big(-open, -w, 12);
  const pb = Math.atan2(WIDE * sin(w), HOLE + WIDE * cos(w) - LINK); cut(LINK, b, -pb + 2 * PI, pb);
  return pts;
}
/** Une plateforme entière. */
function platform(ink) {
  const g = new THREE.Group(), put = (geo, m = ink) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const inner = Array.from({ length: 240 }, (_, i) => { const a = -PI + (2 * PI * i) / 240, r = wall(a); return [r * cos(a), r * sin(a)]; });
  put(rise(shape(circle(0, 15.5), [inner]), 0, LOW, 0.7));
  put(rise(shape(outline(15, 15.9), [circle(HOLE, 6.2, 48)]), 0, LOW + 0.7));
  put(rise(shape(outline(15.8, 11.4), [circle(HOLE, 6.2, 48)]), LOW + 0.1, TOP, 0.6));
  put(crisp([[6.2, 1], [6.2, TOP - 0.2], [6.9, TOP + 0.35], [7.8, TOP + 0.35], [8.5, TOP - 0.1]], HOLE));
  put(crisp([[0, 0], [11.6, 0], [12, 0.4], [12, TOP - 1.4], [10.9, TOP], [9.7, TOP], [9.5, TOP - 0.8], [8.7, TOP - 0.8], [8.5, TOP], [3.3, TOP], [3.1, TOP - 1.2], [0, TOP - 1.2]], LINK));
  return g;
}

export function link(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 150 }), { scene, camera, look, paint } = set;
  const both = (m) => { const c = m.clone(); c.side = THREE.DoubleSide; c.shadowSide = THREE.DoubleSide; return c; }, grey = both(paint.built), ghost = both(paint.fresh);
  ghost.transparent = true;
  // La base déjà posée : une courbe de plateformes, dont la première attend, l'anneau ouvert.
  const at = V(), turn = { a: 0 };
  for (const a of [0, 0, -STEP, -STEP, -STEP, 0]) {
    turn.a += a;
    const p = platform(grey);
    p.position.copy(at); p.rotation.y = turn.a;
    scene.add(p);
    at.add(V(LINK * cos(turn.a), 0, -LINK * sin(turn.a)));
  }
  // Celle que l'on pose : son disque au-dessus de l'anneau, le corps vers −X. Le disque porte la bille et son ressort.
  const swing = new THREE.Group(), own = platform(ghost);
  own.position.x = -LINK;
  swing.add(own);
  scene.add(swing);
  const black = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.55 }), BACK = 7.4;
  const pin = new THREE.Mesh(turned([[0, -BACK + TIP], [2.85, -BACK + TIP], [2.85, -BACK + TIP + 0.9], [TIP, -BACK + TIP + 1.1], ...Array.from({ length: 15 }, (_, i) => [TIP * cos((PI * i) / 28), TIP * sin((PI * i) / 28)])], 0, 48), black);
  pin.rotation.z = -PI / 2; // son axe passe sur +X, le centre du bout rond à l'origine
  const spring = (from, to) => new THREE.TubeGeometry(new (class extends THREE.Curve { getPoint(u) { const k = 2 * PI * 4.5 * u; return V(from + (to - from) * u, 2.25 * cos(k), 2.25 * sin(k)); } })(), 200, 0.27, 10);
  const coil = new THREE.Mesh(spring(1.9, 6.5), paint.metal);
  coil.position.y = BALL;
  pin.castShadow = coil.castShadow = true;
  swing.add(pin, coil);
  const slide = (c) => { pin.position.set(c, BALL, 0); coil.geometry.dispose(); coil.geometry = spring(1.9, c + TIP - BACK); }; // le ressort se tasse, son fil garde son épaisseur
  const last = pin.clone(); // la bille du dernier disque, libre au bout de la courbe
  last.position.set(at.x + rest(0) * cos(turn.a), BALL, at.z - rest(0) * sin(turn.a));
  last.rotation.set(0, turn.a, -PI / 2, 'YXZ');
  scene.add(last);

  const turnAt = (t) => STEP * (ramp(t, 4.1, 4.8) + ramp(t, 5.5, 6.2) - ramp(t, 7.1, 7.8)); // un cran, deux crans, puis retour d'un cran
  const near = { at: V(8, 7, 0), dir: V(-0.42, 1, 0.5).normalize(), d: 215 }, start = { at: V(4, 10, 0), dir: V(0.5, 0.62, 1).normalize(), d: 470 }, wide = { at: V(70, 4, 62), dir: V(-0.12, 0.85, 1).normalize(), d: 900 };
  const pose = (t) => {
    const a = turnAt(t), close = ramp(t, 2.3, 3.8) * (1 - ramp(t, 8.2, 9.8)), far = ramp(t, 8.2, 9.8), eye = (k) => start[k].clone().lerp(near[k], close).lerp(wide[k], far);
    swing.rotation.y = a;
    swing.position.y = 34 * (1 - ramp(t, 0.5, 2.0));
    slide(t < 2 ? rest(0) : rest(a));
    const veil = ramp(t, 2.7, 3.7) * (1 - ramp(t, 8.2, 9.2));
    ghost.opacity = 1 - 0.9 * veil; ghost.depthWrite = veil < 0.02;
    own.traverse((n) => { if (n.isMesh) n.castShadow = veil < 0.5; });
    const d = start.d * (near.d / start.d) ** close * (wide.d / start.d) ** far, c = eye('at');
    look(c.clone().addScaledVector(eye('dir').normalize(), d), c);
  };
  return { scene, camera, pose, total: 11, done: 10.9, blur: 4, fps: 18 };
}
