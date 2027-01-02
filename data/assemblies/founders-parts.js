/* Les pièces de la Founders Edition, redessinées une par une pour les images des fiches (objects.mjs, ids founders-…).
   Formes relevées sur les dessins de la boutique et sur la planche du kit ; cotes communes prises dans legacy-kit.glb (mêmes tubes,
   mêmes entraxes). L'échelle des segments de lift vient de la chaîne, dessinée à côté du segment C, dont le pas fait 6 mm.
   Repère : Y vers le haut, cotes en millimètres. Chaque fonction rend un groupe. */

import * as THREE from '/vendor/three/three.module.min.js';
import { body as link, clip, merge, slab } from './chain-scene.js';
import { along, gutter } from './rails.js';

const { PI, sin, cos, sqrt, min, max, hypot, acos, atan2 } = Math;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const black = new THREE.MeshStandardMaterial({ color: 0x36383d, roughness: 0.6, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
const deep = new THREE.MeshStandardMaterial({ color: 0x0d0e10, roughness: 0.9, side: THREE.DoubleSide });
const snow = new THREE.MeshStandardMaterial({ color: 0xd3d8dd, roughness: 0.5, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
const coal = new THREE.MeshStandardMaterial({ color: 0x3a3c41, roughness: 0.55, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });

/* ---------- Outils ---------- */
const group = (...list) => { const g = new THREE.Group(); for (const o of list) g.add(o.isObject3D ? o : new THREE.Mesh(o, black)); return g; };
const at = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const g = new THREE.Group(); g.add(o.isObject3D ? o : new THREE.Mesh(o, black)); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); return g; };
const path = (pts) => new THREE.Path(pts.map(([x, y]) => new THREE.Vector2(x, y)));
const shape = (pts, holes = []) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); for (const h of holes) s.holes.push(path(h)); return s; };
/** Un contour (x, z) monté de y0 à y1, l'arête du haut et du bas adoucie de `b`. */
const rise = (pts, holes, y0, y1, b = 0) => new THREE.ExtrudeGeometry(shape(pts.map(([x, z]) => [x, -z]), holes.map((h) => h.map(([x, z]) => [x, -z]))), { depth: y1 - y0 - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 3, curveSegments: 10 }).rotateX(-PI / 2).translate(0, y0 + b, 0);
/** Un contour (x, y) épaissi le long de z, de z0 à z1. */
const thick = (pts, holes, z0, z1, b = 0) => new THREE.ExtrudeGeometry(shape(pts, holes), { depth: z1 - z0 - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 3 }).translate(0, 0, z0 + b);
const ring = (x, y, r, n = 96, from = 0) => Array.from({ length: n }, (_, i) => { const a = from + (2 * PI * i) / n; return [x + r * cos(a), y + r * sin(a)]; });
const hex = (x, y, af, from = 0) => ring(x, y, af / sqrt(3), 6, from);
/** Un solide tourné autour de Y dont chaque pan garde ses arêtes vives. `pts` : [rayon, hauteur]. */
const turned = (pts, n = 96, from = 0, arc = 2 * PI) => merge(pts.slice(1).map((p, i) => new THREE.LatheGeometry([pts[i], p].map(([r, y]) => new THREE.Vector2(r, y)), n, from, arc)));
const dome = (r, n = 24) => Array.from({ length: n + 1 }, (_, i) => new THREE.Vector2(r * cos((PI / 2) * (i / n)), r * sin((PI / 2) * (i / n))));
const smoothLathe = (pts, n = 128, from = 0, arc = 2 * PI) => new THREE.LatheGeometry(pts, n, from, arc);
/** La même géométrie sans les triangles que `drop` désigne par leur milieu. */
const without = (geo, drop) => { const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal, P = [], N = [], m = V(), q = V(); for (let i = 0; i < p.count; i += 3) { m.set(0, 0, 0); for (let k = 0; k < 3; k++) m.add(q.fromBufferAttribute(p, i + k)); if (drop(m.divideScalar(3))) continue; for (let k = 0; k < 3; k++) { P.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k)); N.push(n.getX(i + k), n.getY(i + k), n.getZ(i + k)); } } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return o; };

/* ---------- Tubes, joints ---------- */
const TUBE = 5.85, WALL = 0.65, EYE = 5.85, COLLAR = 7.2;
const tube = (long) => group(turned([[TUBE - WALL, 0], [TUBE, 0], [TUBE, long], [TUBE - WALL, long], [TUBE - WALL, 0]]));

/** L'œil d'un joint, au milieu de l'origine : la moitié bombée vers +Z, sa face plate en z = 0, un logement d'écrou et le trou du boulon. */
function eye() {
  const boss = 3.95, front = 6.35, well = 5.6, r = 1.65;
  const face = (pts, hole, z, m = black) => new THREE.Mesh(new THREE.ShapeGeometry(shape(pts, hole ? [hole] : []), 12).translate(0, 0, z), m);
  const turnX = (g) => g.rotateX(PI / 2);
  return group(
    turnX(turned([[boss, 3], [boss, front - 0.25], [boss - 0.25, front]], 72)),
    face(ring(0, 0, boss - 0.25, 72), hex(0, 0, well, 0.35), front),
    new THREE.Mesh(thick(hex(0, 0, well + 0.02, 0.35), [hex(0, 0, well, 0.35)], 3.2, front), deep),
    face(hex(0, 0, well, 0.35), ring(0, 0, r, 40), 3.2, coal),
    new THREE.Mesh(turnX(turned([[r, 0], [r, 3.2]], 40)), deep),
  );
}
const inSocket = (c) => (m) => hypot(m.x, m.y - c) < 3.6 && m.z > 0;
/** Le corps bombé qui mène à l'œil : plein jusqu'à l'épaulement, puis une moitié. Axe Y, l'œil à la hauteur `c`. */
function bullet(from, c) {
  const back = c - EYE + 0.2, half = (pts) => without(new THREE.LatheGeometry(pts, 200, -PI / 2, PI), inSocket(c));
  const wall = Array.from({ length: 48 }, (_, i) => new THREE.Vector2(EYE, from + ((c - from) * i) / 47));
  return group(
    half(wall), half(dome(EYE, 48).map((p) => p.setY(p.y + c))),
    new THREE.Mesh(new THREE.ShapeGeometry(shape([[-EYE, from], [EYE, from], ...Array.from({ length: 49 }, (_, i) => [EYE * cos((PI * i) / 48), c + EYE * sin((PI * i) / 48)])], [ring(0, c, 1.65, 40)])), black),
    ...(back > from ? [new THREE.LatheGeometry([new THREE.Vector2(EYE, from), new THREE.Vector2(EYE, back)], 96, PI / 2, PI), new THREE.LatheGeometry([new THREE.Vector2(EYE, back), new THREE.Vector2(0, back)], 96, PI / 2, PI)] : []),
    at(eye(), 0, c, 0),
  );
}
/** L'embout qui entre dans un tube : six rainures, le bout chanfreiné et creux. Il descend de y = 0 à −long. */
function plug(long, r = 5.2) {
  const cut = [], K = 6, w = 0.13;
  for (let k = 0; k < K; k++) { const a = (2 * PI * k) / K + 0.25, b = a + (2 * PI) / K; for (let i = 0; i <= 16; i++) { const t = a + w + ((b - a - 2 * w) * i) / 16; cut.push([r * cos(t), r * sin(t)]); } cut.push([(r - 0.75) * cos(b - w), (r - 0.75) * sin(b - w)], [(r - 0.75) * cos(b + w), (r - 0.75) * sin(b + w)]); }
  return group(rise(cut, [], -long + 1.4, 0), turned([[0, -long + 1.4], [r - 0.02, -long + 1.4], [r - 0.02, -long + 0.8], [r - 0.8, -long], [3.2, -long], [3, -long + 1.2], [0, -long + 1.2]]));
}
/** Un collier, lisse à l'intérieur. Axe Y, centré. */
const collar = (h = 11.7) => group(turned([[TUBE + 0.1, -h / 2 + 0.3], [TUBE + 0.4, -h / 2], [COLLAR - 0.45, -h / 2], [COLLAR, -h / 2 + 0.45], [COLLAR, h / 2 - 0.45], [COLLAR - 0.45, h / 2], [TUBE + 0.4, h / 2], [TUBE + 0.1, h / 2 - 0.3], [TUBE + 0.1, -h / 2 + 0.3]], 128));

const jointA = () => group(at(plug(7.6), 0, 7.6, 0), at(turned([[0, 0], [5.75, 0], [6.05, 0.3], [6.05, 1.5], [5.85, 1.7], [0, 1.7]]), 0, 7.6, 0), at(bullet(0, 5.6), 0, 9.25, 0));
const jointB = () => group(collar(), at(bullet(6.3, 14.6), 0, 0, 0, 0, 0, -PI / 2));
const jointC = () => {
  const side = () => { const g = group(at(plug(6.9), 0, -0.75, 0), at(turned([[4.6, 0], [4.6, -3], [4.2, -3.4], [2.9, -3.4], [2.7, -2.3], [0, -2.3]]), 0, -7.5, 0)); for (let i = 0; i < 18; i++) g.add(at(turned([[0.68, 0], [0.68, -0.45], [0.58, -0.55], [0, -0.55]], 20), 7 * cos((i * PI) / 9), -0.75, 7 * sin((i * PI) / 9))); return g; };
  return group(turned([[0, -0.75], [7.9, -0.75], [8.1, -0.55], [8.1, 0.55], [7.9, 0.75], [0, 0.75]], 128), side(), at(side(), 0, 0, 0, PI));
};
/** Deux yeux sur une même biellette : la face bombée d'un bout à l'autre, le dos plein entre les deux épaulements. */
const jointD = () => {
  const L = 24.5;
  return at(group(bullet(0, L / 2), at(bullet(0, L / 2), 0, 0, 0, 0, 0, PI)), 0, 0, 0, 0, 0, -PI / 2);
};
const jointE = () => { // le fond de la pince va d'un bord à l'autre du collier : le lift passe en travers du tube
  const jaw = [[5.75, 6.55], [5.75, 12.5], [5.1, 13.3], [3.6, 13.3], [3.6, 11.6], [4.5, 10.9], [4.5, 7.9], [4.1, 7.5], [-4.1, 7.5], [-4.5, 7.9], [-4.5, 10.9], [-3.6, 11.6], [-3.6, 13.3], [-5.1, 13.3], [-5.75, 12.5], [-5.75, 6.55]];
  const skirt = [], n = 20; for (let i = 0; i < n; i++) { const a = -5 + i / 2, y = sqrt(6.6 ** 2 - max(Math.abs(a), Math.abs(a + 0.5)) ** 2); skirt.push(thick([[-5.75, y], [5.75, y], [5.75, 6.6], [-5.75, 6.6]], [], a, a + 0.5)); }
  return group(at(collar(13.9), 0, 0, 0, 0, 0, PI / 2), thick(jaw, [], -5, 5, 0), ...skirt);
};
const jointF = () => group(collar(), at(group(turned([[5.6, 5], [5.6, 8.4], [6.05, 8.6], [6.05, 9.4], [5.85, 9.6], [0, 9.6]]), at(plug(7), 0, 9.6, 0, PI)), 0, 0, 0, 0, 0, -PI / 2));

/* ---------- Plateformes et pieds ---------- */
const ROUND = 17.5, HIGH = 16.5, LOW = 12, HOLE = 22.8, STEP = (25 * PI) / 180;
const KINDS = { a: { holes: [22.8], slots: [22.8], end: 45.8 }, b: { holes: [37.6], slots: [26.6, 37.6, 48.6], end: 75.2 }, c: { holes: [37.6, 69.1, 100.6], slots: [37.6, 69.1, 100.6], end: 138.2 } };
/** Le corps vu de dessus : deux bouts ronds, entaillés autour de l'anneau (rayon `a`) et du disque (rayon `b`), des fentes en queue d'aronde. */
function outline(a, b, { slots, end }, e = 0) {
  const R = ROUND - e, c0 = HOLE, c1 = end - 23, meet = (d, r) => acos((d * d + R * R - r * r) / (2 * d * R)), u = PI - meet(c0, a), w = meet(end - c1, b), top = [];
  const swing = (cx, r, t0, t1, n) => { for (let i = 0; i <= n; i++) { const t = t0 + ((t1 - t0) * i) / n; top.push([cx + r * cos(t), r * sin(t)]); } };
  const slot = (x) => top.push([x + 2.6, R - 0.25], [x + 3.5, 13.8], [x - 3.5, 13.8], [x - 2.6, R - 0.25]);
  const list = [...slots].reverse(), one = c1 - c0 < 1;
  if (one) { const o = acos(2.6 / R); swing(c1, R, w, o, 14); slot(list[0]); swing(c0, R, PI - o, u, 14); }
  else {
    const last = list[0], first = list.at(-1), far = last + 2.6 > c1 ? acos((last + 2.6 - c1) / R) : PI / 2;
    swing(c1, R, w, far, 14); for (const x of list) slot(x); const near = first - 2.6 < c0 ? acos((first - 2.6 - c0) / R) : PI / 2; swing(c0, R, near, u, 14);
  }
  const pts = [...top], p = top.at(-1), t0 = atan2(p[1], p[0]);
  for (let i = 1; i < 32; i++) { const t = t0 - (2 * t0 * i) / 32; pts.push([a * cos(t), a * sin(t)]); }
  for (const [x, z] of [...top].reverse()) pts.push([x, -z]);
  const q = top[0], s0 = atan2(q[1], q[0] - end);
  for (let i = 1; i < 32; i++) { const t = -s0 + 2 * PI - ((2 * PI - 2 * s0) * (32 - 32 + i)) / 32, k = -t; pts.push([end + b * cos(k), b * sin(k)]); }
  return pts;
}
const notch = (a) => { const k = max(-2, min(2, Math.round(a / STEP))), d = a - k * STEP, r = 2.9 ** 2 - (11.1 * sin(d)) ** 2; return Math.abs(a) > 2.5 * STEP || r < 0 ? 12.5 : 11.1 * cos(d) + sqrt(r); };
const loop = () => group(rise(ring(0, 0, 15.5, 160), [Array.from({ length: 300 }, (_, i) => { const a = -PI + (2 * PI * i) / 300, r = notch(a); return [r * cos(a), r * sin(a)]; })], 0, LOW, 0.9));
const disc = () => { // le côté a un trou : la bille du cran en sort, à l'opposé du corps
  const side = without(new THREE.CylinderGeometry(12, 12, HIGH - 1.8, 220, 60, true).translate(0, 0.4 + (HIGH - 1.8) / 2, 0), (m) => m.x > 0 && hypot(m.y - 6.8, m.z) < 2.5);
  const ball = group(smoothLathe([new THREE.Vector2(2.35, -3), ...dome(2.35)], 48));
  return group(side, turned([[0, 0], [11.6, 0], [12, 0.4]]), turned([[12, HIGH - 1.4], [10.9, HIGH], [9.7, HIGH], [9.5, HIGH - 0.9], [8.7, HIGH - 0.9], [8.5, HIGH], [3.3, HIGH], [3.1, HIGH - 1.4], [0, HIGH - 1.4]], 128), at(turned([[2.45, -2], [2.45, 0], [2.9, 0.06]], 48), 11.9, 6.8, 0, 0, 0, -PI / 2), at(ball, 11.05, 6.8, 0, 0, 0, -PI / 2));
};
const socket = () => group(turned([[6.2, 1], [6.2, HIGH - 0.2], [6.9, HIGH + 0.35], [7.8, HIGH + 0.35], [8.5, HIGH - 0.35], [9.6, HIGH - 0.35], [9.8, HIGH + 0.02]]));
function platform(kind) {
  const k = KINDS[kind], holes = k.holes.map((x) => ring(x, 0, 6.2, 64)), wide = kind === 'a' ? holes : k.holes.map((x) => ring(x, 0, 9.7, 96));
  const g = group(loop(), rise(outline(15, 15.9, k), holes, 0, LOW + 0.5), rise(outline(15.8, 11.4, k), wide, LOW + 0.1, HIGH, kind === 'a' ? 0.45 : 1), at(disc(), k.end, 0, 0));
  for (const x of k.holes) g.add(at(kind === 'a' ? turned([[6.2, 1], [6.2, HIGH - 0.2], [6.7, HIGH + 0.35], [7.6, HIGH + 0.35], [8, HIGH - 0.05]]) : socket(), x, 0, 0));
  if (kind !== 'a') for (const s of [0, 1]) { // les deux chevrons gravés
    const d = s ? -1 : 1, tip = s ? k.end - 19.3 : 19.3;
    for (const z of [-1, 1]) { const from = V(tip, HIGH + 0.02, 0), to = V(tip + d * 7.5, HIGH + 0.02, z * 12), m = new THREE.Mesh(new THREE.BoxGeometry(from.distanceTo(to), 0.03, 0.45), deep); m.position.copy(from).add(to).multiplyScalar(0.5); m.rotation.y = -atan2(to.z - from.z, to.x - from.x); g.add(m); }
  }
  return g;
}
/** Les bouts : l'anneau ou le disque, un demi-corps à face plate et la queue d'aronde qui entre dans la fente d'une plateforme. */
function endPiece(closed) {
  const F = 17.5, c = closed ? 23 : HOLE, build = (r) => {
    const pts = [], A = acos((F - c) / ROUND), B = PI - acos((c * c + ROUND ** 2 - r * r) / (2 * c * ROUND));
    for (let i = 0; i <= 16; i++) { const t = A + ((B - A) * i) / 16; pts.push([c + ROUND * cos(t), ROUND * sin(t)]); }
    const p = pts.at(-1), t0 = atan2(p[1], p[0]), low = [...pts].reverse().map(([x, z]) => [x, -z]);
    for (let i = 1; i < 32; i++) { const t = t0 - (2 * t0 * i) / 32; pts.push([r * cos(t), r * sin(t)]); }
    return [...pts, ...low];
  };
  const tail = [[F - 0.5, -2.4], [F + 0.4, -2.4], [F + 3.6, -3.3], [F + 3.6, 3.3], [F + 0.4, 2.4], [F - 0.5, 2.4]];
  return closed ? group(rise(build(15.9), [], 0, LOW + 0.5), rise(build(11.4), [], LOW + 0.1, HIGH, 0.6), rise(tail, [], 0, HIGH, 0.2), at(disc(), 0, 0, 0, 0, PI, 0))
    : group(loop(), rise(build(15), [], 0, LOW + 0.5), rise(build(15.8), [], LOW + 0.1, HIGH, 0.6), rise(tail, [], 0, HIGH, 0.2));
}
/** Un pied : un plateau à six pans, son picot creux, un bras en I et la queue d'aronde au bout. */
function foot(tip) {
  const N = 180, M = 60, P = [], index = [], R = 15.6, rim = 2.4;
  const high = (r, a) => { const t = ((a % (PI / 3)) + PI / 3) % (PI / 3) - PI / 6, flat = r * cos(t); return max(0.01, min(rim + 2.6 * sqrt(max(0, 1 - (r / R) ** 2)) * 1.25, rim + 3.9 - 0.27 * max(0, flat - 1))); };
  for (let i = 0; i <= M; i++) for (let k = 0; k < N; k++) { const r = 4.8 + ((R - 4.8) * i) / M, a = (2 * PI * k) / N; P.push(r * cos(a), r === R ? rim : max(rim, high(r, a)), r * sin(a)); }
  for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) { const a = i * N + k, b = i * N + ((k + 1) % N); index.push(a, b, a + N, b, b + N, a + N); }
  let top = new THREE.BufferGeometry(); top.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); top.setIndex(index); top = top.toNonIndexed(); top.computeVertexNormals();
  const F = tip - 3.6, T = 11.4, A = 12.6, E = Math.min(F - 8, A + 2.2), web = [[A, 0.6], [F, 0.6], [F, T], [F - 2.4, T], [F - 3, T - 1.5], [F - 4.2, T - 2.1], [F - 5.6, T - 1.4], [F - 6.2, T], [A, T]], up = [[A, T - 1.4], [F - 6.4, T - 1.4], [F - 6.2, T], [A, T]];
  return group(top, turned([[0, 0], [R - 0.3, 0], [R, 0.3], [R, rim]], 160), turned([[6.1, 2], [6.1, 8.3], [5.8, 8.6], [5, 8.6], [4.8, 8.3], [4.8, 4], [0, 4]]),
    thick(web, [], -2, 2), thick(up, [], -3.3, 3.3, 0.15), thick([[A, 0], [F, 0], [F, 1.5], [A, 1.5]], [], -3.3, 3.3, 0.15), thick([[F - 2.4, 0], [F, 0], [F, T], [F - 2.4, T]], [], -3.3, 3.3, 0.15), thick([[A, 0], [E, 0], [E, T], [A, T]], [], -3.3, 3.3, 0.15),
    thick([[F - 1.9, 0], [F - 0.1, 0], [F - 0.1, 14.4], [F - 1.9, 14.4]], [], -2.35, 2.35, 0.15), rise([[F - 0.4, -2.3], [F + 0.4, -2.3], [F + 3.6, -3.2], [F + 3.6, 3.2], [F + 0.4, 2.3], [F - 0.4, 2.3]], [], 0, 14.4, 0.2));
}
const fundament = () => {
  const g = group(rise(hex(0, 0, 24.4), [ring(0, 0, 6.5, 72)], 0, 1.9, 0.15), rise(hex(0, 0, 23.2), [ring(0, 0, 6.5, 72)], 1.7, 2.4, 0.15), turned([[6, 0], [7.1, 0], [7.1, 5.1], [6.9, 5.3], [6.2, 5.3], [6, 5.1], [6, 0]]));
  for (let i = 0; i < 6; i++) { const a = (i * PI) / 3; g.add(at(group(turned([[2.15, 2.3], [2.15, 2.7], [1.85, 2.75], [1.85, 7], [1.65, 7.2], [0, 7.2]], 48), at(rise(hex(0, 0, 2.1), [], 0, 0.7, 0.05), 0, 7.2, 0), turned([[0.6, 7.8], [0.6, 8.4], [0.5, 8.5], [0, 8.5]], 24)), 11.1 * cos(a), 0, 11.1 * sin(a)), at(thick([[6.9, 2.2], [9.6, 2.2], [9.6, 5.8], [6.9, 4.4]], [], -0.35, 0.35), 0, 0, 0, 0, -a, 0)); }
  return g;
};

/* ---------- Voie ---------- */
/* La traverse de legacy-kit.glb (data/scenes/tie.mjs), en plus fin : même contour, ses deux bras et leur tenon. `foot` : sur un cône, l'anneau de la spine et deux jambes. */
function tie(foot = false, open = false) {
  const h = new THREE.Path(), SP = -10.8, SR = 2, M = (57 * PI) / 180;
  h.moveTo(0, -2.35); h.lineTo(2.3, -2.35); h.bezierCurveTo(3.7, -2.2, 5, 0.35, 7.1, 0.62); h.quadraticCurveTo(8, 0.72, 8.6, 0.42); h.lineTo(8.6, -0.5); h.quadraticCurveTo(7.2, -0.75, 6.5, -1.35); h.quadraticCurveTo(5.6, -2.1, 5.15, -3.3); if (!foot) h.lineTo(2.72, -11.3);
  if (foot) { h.lineTo(3.54, -8.6); h.lineTo(0, -8.6); } else { h.quadraticCurveTo(2.5, -11.95, SR * sin(M) + 0.08, SP - SR * cos(M) - 0.12); for (let i = 0; i <= 24; i++) { const a = -PI / 2 + M + ((PI - M) * i) / 24; h.lineTo(SR * cos(a), SP + SR * sin(a)); } }
  const pts = h.getPoints(20).map((p) => [p.x, p.y]).filter((p, i, l) => !i || hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.02), all = [...pts, ...pts.slice(1, pts.at(-1)[0] < 1e-6 ? -1 : undefined).reverse().map(([x, y]) => [-x, y])];
  const win = new THREE.Path(), arch = 3.25; win.moveTo(0, -4.05); win.lineTo(3, -4.05); win.quadraticCurveTo(3.75, -4.05, 3.55, -4.75); win.lineTo(2.72, -7.55); win.quadraticCurveTo(2.55, -8.1, 2, SP + sqrt(arch ** 2 - 4));
  const w = win.getPoints(14).map((p) => [p.x, p.y]); for (let i = 1; i <= 12; i++) { const x = 2 - i / 6; w.push([x, SP + sqrt(arch ** 2 - x * x)]); }
  const g = new THREE.Group(), face = (o) => g.add(new THREE.Mesh(o.rotateY(PI / 2), black));
  const frame = [...w, ...w.slice(1, -1).reverse().map(([x, y]) => [-x, y])], spine = ring(0, SP, 2.05, 64);
  face(thick(all, [frame], -1.35, 1.35, 0.15));
  for (const s of [-1, 1]) g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 3.5, 32).rotateZ(PI / 2), black), 0, 0, s * 9));
  if (!foot) { g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 4, 24), black), 0, -5.9, 0)); return g; }
  face(thick([[-1.3, -3.6], [1.3, -3.6], [1.3, -8], [-1.3, -8]], [], -1.9, 1.9, 0.15));
  const gap = 0.72, bow = (r, n = 56) => Array.from({ length: n + 1 }, (_, i) => { const a = -PI / 2 + gap + ((2 * PI - 2 * gap) * i) / n; return [r * cos(a), SP + r * sin(a)]; });
  face(open ? thick([...bow(3.3), ...bow(2.05).reverse()], [], -2.7, 2.7, 0.1) : thick(ring(0, SP, 3.3, 80), [spine], -2.7, 2.7, 0.15));
  for (const s of [-1, 1]) face(thick([[s * 2.3, -9.1], [s * 3.3, -9.6], [s * 5.1, -14.4], [s * 5.1, -16.4], [s * 2.3, -16.4], [s * 2.3, -13.1]], [], -2, 2, 0.15));
  return g;
}
/** Le cône d'une Crosstie-B ou C : douze boulons sur la collerette, des nervures, et pour la C l'embout d'un tube. */
function hub(male) {
  const g = group(turned([[0, 8.9], [8.5, 8.9], [8.8, 8.7], [8.8, 7.6], [8.5, 7.4], [7.3, 7.4], [5.9, 0.9], [6.15, 0.7], [6.15, 0], [male ? 0 : 5.5, 0], ...(male ? [] : [[5.5, 3], [0, 3]])], 128));
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) * PI) / 6, put = (o) => g.add(at(o, 0, 0, 0, 0, a, 0)); put(at(rise(hex(0, 0, 1.45), [], 0, 0.75, 0.06), 7.6, 8.9, 0)); put(at(rise(hex(0, 0, 1.45), [], -0.5, 0, 0.05), 7.9, 7.4, 0)); g.add(at(thick([[6.1, 1], [6.75, 1], [8.45, 7.5], [7, 7.5]], [], -0.42, 0.42, 0.08), 0, 0, 0, 0, a + PI / 12, 0)); }
  // la selle, sous la spine
  g.add(new THREE.Mesh(thick([[-2.6, 8.5], [2.6, 8.5], [2.6, 12.2], ...Array.from({ length: 13 }, (_, i) => { const t = -0.35 - ((PI - 0.7) * i) / 12; return [2.2 * cos(t), 13.77 + 2.2 * sin(t)]; }), [-2.6, 12.2]], [], -2, 2, 0.1).rotateY(PI / 2), black));
  if (male) g.add(at(plug(7.6), 0, 0, 0));
  return g;
}
const crosstie = (male) => group(at(hub(male), 0, -24.57, 0), tie(true));
const pack = () => { const g = new THREE.Group(), turn = [0.25, -0.35, 0.1, -0.2, 0.3, -0.1, 0.15, -0.3, 0.05]; for (let i = 0; i < 9; i++) g.add(at(at(tie(), 0, 1.75, 0, 0, 0, PI / 2), (i % 3 - 1) * 23, 0, (Math.floor(i / 3) - 1) * 18, 0, -PI / 2 + turn[i], 0)); return g; };
const hose = (ro, ri, long, m) => new THREE.Mesh(turned([[ri, 0], [ro, 0], [ro, long], [ri, long], [ri, 0]], 64).rotateZ(-PI / 2), m);
const rail = (side, long, z, y) => { const r = gutter(snow, side); r.trace(along(Array.from({ length: 30 }, (_, i) => [(long * i) / 29, y, z, 0, 1, 0]), side, 9)); return r; };
function bundle() { const n = 15, d = 10, g = new THREE.Group(), long = (n - 1) * d + 12; for (let i = 0; i < n; i++) g.add(at(tie(), 6 + i * d, 0, 0)); g.add(rail(1, long, 0, 0), rail(-1, long, 0, 0), at(hose(2, 1.1, long, black), 0, -10.8, 0)); return g; }

/* ---------- Lift ---------- */
/* Le profil d'un segment, vu en bout : [écart au milieu, hauteur]. Un H : la chaîne monte dans le canal du haut, redescend dans celui du bas. */
const SIDE = 4.75, half = (pts) => [...pts, ...[...pts].reverse().map(([z, y]) => [-z, y])];
const solid = half([[3.1, 0], [3.1, -0.5], [3.9, -1.1], [3.9, -2.6], [2.9, -2.9], [2.5, -4.1], [0, -4.1]].reverse().concat([[3.1, 0], [SIDE, 0]].slice(1)).concat([[SIDE, -13.2], [3.9, -14.4], [3.1, -14.1], [3.1, -11.5], [3.9, -11], [3.9, -9.6], [2.4, -9], [1.7, -8.4], [0, -8.4]]));
const grooved = (() => { const i = solid.findIndex(([z, y]) => z === SIDE && y === -13.2), j = solid.findIndex(([z, y]) => z === -SIDE && y === -13.2), p = [...solid], cut = (s) => [[s * SIDE, -10.2], [s * (SIDE - 0.55), -10.35], [s * (SIDE - 0.55), -11.1], [s * (SIDE - 0.2), -11.2], [s * (SIDE - 0.2), -13.2]]; p.splice(j, 1, ...cut(-1).reverse()); p.splice(i, 1, ...cut(1)); return p; })();
/** Un trajet : `frame(s)` donne le point, la direction et le haut à l'abscisse s. */
const straight = () => (s) => ({ p: V(s, 0, 0), a: 0 });
const bend = (radius, a0) => (s) => { const a = a0 + s / radius; return { p: V(radius * (sin(a) - sin(a0)), -radius * (cos(a) - cos(a0)), 0), a }; };
const placed = (o, frame, s) => { const { p, a } = frame(s), g = new THREE.Group(); g.add(o.isObject3D ? o : new THREE.Mesh(o, black)); g.position.copy(p); g.rotation.z = a; return g; };
/** Le profil `pts` mené le long du trajet, de s0 à s1, bouts fermés. */
function sweep(pts, frame, s0, s1) {
  const n = max(1, Math.ceil((s1 - s0) / 1.5)), P = [], where = (i, [z, y]) => { const { p, a } = frame(s0 + ((s1 - s0) * i) / n); return [p.x - y * sin(a), p.y + y * cos(a), z]; };
  for (let i = 0; i < n; i++) pts.forEach((q, k) => { const r = pts[(k + 1) % pts.length], a = where(i, q), b = where(i, r), c = where(i + 1, q), d = where(i + 1, r); P.push(...a, ...b, ...c, ...b, ...d, ...c); });
  for (const i of [0, n]) for (const f of THREE.ShapeUtils.triangulateShape(pts.map(([x, y]) => new THREE.Vector2(x, y)), [])) P.push(...f.flatMap((k) => where(i, pts[k])));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
/** Un crochet de rail : un bras courbe qui part du haut du flanc et se referme en berceau. */
const hook = (s) => { const c = [[3.4, -2.2], [SIDE, -2.2], [SIDE + 0.25, -1], [SIDE + 1.1, 0.1], [SIDE + 2.2, 0.55], [SIDE + 3.2, 0.75], [SIDE + 3.55, 1.35], [SIDE + 3.95, 1.6], [SIDE + 4.3, 1.35], [SIDE + 4.3, 2], [SIDE + 3.9, 2.45], [SIDE + 3.3, 2.35], [SIDE + 2.9, 1.9], [SIDE + 1.8, 1.65], [SIDE + 0.5, 1.1], [SIDE - 0.5, 0], [3.4, 0]]; return thick(c.map(([x, y]) => [s * x, y]), [], -1.5, 1.5, 0.1).rotateY(-PI / 2); };
/** Une patte à deux trous contre un flanc. */
const pad = (x0, x1, y0, y1, holes, s, t = 0.9) => thick([[x0 + 0.7, y0], [x1 - 0.7, y0], [x1, y0 + 0.7], [x1, y1 - 0.7], [x1 - 0.7, y1], [x0 + 0.7, y1], [x0, y1 - 0.7], [x0, y0 + 0.7]], holes.map(([x, y]) => ring(x, y, 0.95, 32)), s > 0 ? SIDE - 0.05 : -SIDE - t + 0.05, s > 0 ? SIDE + t - 0.05 : -SIDE + 0.05, 0.08);
function segment({ long, frame, hooks, pitch, first, pads = [], gap = null }) {
  const E = 3.6, g = group(sweep(solid, frame, 0, E), sweep(solid, frame, long - E, long));
  const runs = gap ? [[E, gap[0]], [gap[1], long - E]] : [[E, long - E]];
  for (const [a, b] of runs) g.add(new THREE.Mesh(sweep(grooved, frame, a, b), black));
  if (gap) g.add(new THREE.Mesh(sweep(solid, frame, ...gap), black));
  for (let i = 0; i < hooks; i++) for (const s of [-1, 1]) g.add(placed(hook(s), frame, first + i * pitch));
  for (const s of [-1, 1]) {
    for (const x of pads) g.add(placed(pad(-5.2, 5.2, -9.6, -4.2, [[-3.15, -7.6], [3.15, -6.2]].map(([a]) => [a, -6.9]), s), frame, x));
    // les pattes du bout : écartées de l'épaisseur du flanc, elles passent de chaque côté du segment suivant
    const plate = pad(0.2, 6.6, -12.6, -3.6, [[3, -5.8], [3, -10.4]], s, 1.3), step = thick([[-3.4, -12.6], [0.9, -12.6], [0.9, -3.6], [-3.4, -3.6]], [], s > 0 ? SIDE - 0.1 : -SIDE - 1.15, s > 0 ? SIDE + 1.15 : -SIDE + 0.1, 0.1);
    g.add(placed(group(plate, step), frame, long));
    for (const y of [-5.8, -10.4]) g.add(placed(at(new THREE.Mesh(new THREE.CircleGeometry(0.95, 32), deep), 3, y, s * (SIDE + 0.02), 0, s > 0 ? 0 : PI), frame, 0));
  }
  return g;
}
const segB = () => segment({ long: 23, frame: bend(62, 0), hooks: 3, pitch: 7.3, first: 2 });
const segC = () => segment({ long: 133.5, frame: straight(), hooks: 14, pitch: 9.5, first: 3.5, pads: [14.5, 80], gap: [66, 75] });
const segD = () => segment({ long: 62, frame: bend(-79, PI / 4), hooks: 6, pitch: 9.6, first: 4, pads: [31] });
const chainLink = (hooked) => group(merge([...link(hooked), clip()]));
const strand = (n) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) g.add(at(chainLink(i % 3 === 0), i * 6, 0, 0)); return g; };

/* ---------- Les pièces du kit qui n'ont pas de fiche, d'après la planche du kit ---------- */
const metal = new THREE.MeshStandardMaterial({ color: 0x6d7178, roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
/** Ajoute des formes à un groupe : une géométrie nue y devient une pièce noire. */
const more = (g, ...list) => { for (const o of list) g.add(o.isBufferGeometry ? new THREE.Mesh(o, black) : o); };
const inked = (o, m) => { o.traverse((n) => { if (n.isMesh && n.material === black) n.material = m; }); return o; };
const box = (x0, x1, y0, y1, z0, z1, b = 0.25) => thick([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [], z0, z1, b);
const pinOf = (r, long, ringR, wide) => group(turned([[0, -long / 2], [r * 0.25, -long / 2], [r, -long / 2 + r * 1.9], [r, long / 2 - r * 1.9], [r * 0.25, long / 2], [0, long / 2]], 64), turned([[0, -wide / 2], [ringR, -wide / 2], [ringR, wide / 2], [0, wide / 2]], 64));
/** Une vis à tête cylindrique, la tête en haut. */
function screw(r, long, headR, headH) {
  const g = group(turned([[headR - 0.25, 0], [headR, 0.25], [headR, headH - 0.25], [headR - 0.25, headH]], 64), rise(ring(0, 0, headR - 0.25, 64), [hex(0, 0, r * 1.66)], headH * 0.4, headH), rise(ring(0, 0, headR - 0.3, 48), [], 0, headH * 0.4), turned([[0, -long], [r * 0.7, -long], [r, -long + 0.5], [r, 0]], 48));
  for (let y = -0.5; y > -long + 0.5; y -= r * 0.34) more(g, at(new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.1, 8, 48), black), 0, y, 0, PI / 2));
  return inked(g, metal);
}
const nut = () => inked(group(rise(hex(0, 0, 5.5), [ring(0, 0, 1.45, 48)], 0, 2.4, 0.2)), metal);
function crosstieD() {
  const h = new THREE.Path(); h.moveTo(0, -2.35); h.lineTo(2.3, -2.35); h.bezierCurveTo(3.7, -2.2, 5, 0.35, 7.1, 0.62); h.quadraticCurveTo(8, 0.72, 8.9, 0.42); h.lineTo(8.9, -1.9); h.quadraticCurveTo(7, -2.3, 5.6, -3.9); h.quadraticCurveTo(4.6, -5, 2.6, -5); h.lineTo(0, -5);
  const p = h.getPoints(16).map((q) => [q.x, q.y]);
  return group(new THREE.Mesh(thick([...p, ...p.slice(1, -1).reverse().map(([x, y]) => [-x, y])], [], -1.35, 1.35, 0.15).rotateY(PI / 2), black), ...[-1, 1].map((s) => at(box(-1.9, 1.9, -2, 0.9, s * 9.1 - 0.5, s * 9.1 + 0.5, 0.15), 0, 0, 0)));
}
function liftTop() {
  const f = straight(), g = group(sweep(solid, f, 0, 16));
  for (const x of [2.5, 12]) for (const s of [-1, 1]) more(g, at(hook(s), x, 0, 0));
  for (const s of [-1, 1]) {
    const z = (a) => s * (SIDE + a), lay = (o) => g.add(o), pts = [[-5, -14.4], [16, -14.4], [16, -0.6], [-3.6, -0.6], [-5, -2]];
    lay(new THREE.Mesh(thick(pts, [ring(-1.2, -5, 1.9, 40), ring(-1.2, -10.4, 1.9, 40), ring(12.6, -5.2, 0.9, 24), ring(12.6, -10, 0.9, 24)], min(z(-0.1), z(1.2)), max(z(-0.1), z(1.2)), 0.1), black));
    for (const y of [-5, -10.4]) lay(at(screw(1, 3, 1.75, 1.2), -1.2, y, z(0), s * PI / 2));
  }
  more(g, box(-5, 0, -14.2, -1.6, -SIDE, SIDE, 0.2), box(6, 15, -8.2, -5.2, -SIDE, SIDE, 0.2));
  return g;
}
function walkway() {
  const long = 144, g = group(box(0, long, -1.4, 0, -5, 5, 0.2), box(2, long - 2, -4, -1.2, -1.2, 1.2), box(2, long - 2, -5, -3.8, -3, 3, 0.2));
  for (const s of [-1, 1]) more(g, box(0, long, -0.2, 0.7, s * 4.7 - 0.35, s * 4.7 + 0.35, 0.1));
  for (let i = 0; i <= 6; i++) { const x = 0.4 + (i * (long - 0.8)) / 6; more(g, box(x - 0.4, x + 0.4, -0.2, 0.7, -4.8, 4.8, 0.1)); if (i % 2 === 0) more(g, at(turned([[0, 0], [1.3, 0], [1.3, 1], [0, 1]], 32), min(max(x, 1.4), long - 1.4), -0.6, -5.4)); }
  return g;
}
function walkBracket() {
  const g = group(new THREE.Mesh(rise([[-2.6, -6.5], [2.6, -6.5], [2.6, 6.5], [-2.6, 6.5]], [ring(0, -4.2, 1, 32), ring(0, 4.2, 1, 32)], 15, 16.6, 0.2), black), at(thick([[-6.5, -2.6], [6.5, -2.6], [6.5, 2.6], [-6.5, 2.6]], [ring(-4.2, 0, 1, 32), ring(4.2, 0, 1, 32)], 0, 1.6, 0.2), 14, 2.6, 0, 0, PI / 2));
  more(g, box(-2.4, -1.4, 0.6, 15.2, -3.4, 3.4, 0.1), box(-2.4, 14.4, 3.7, 4.7, -3.4, 3.4, 0.1));
  for (const z of [-3, 3]) more(g, box(1.4, 2.4, -0.6, 15.2, z - 0.4, z + 0.4, 0.1), box(-2.4, 14.4, 0.4, 1.2, z - 0.4, z + 0.4, 0.1), box(-2.4, 2.4, -0.6, 15.2, z - 0.15, z + 0.15, 0.05));
  return g;
}
/** `bare` : pour l'animation du réglage, sans la bande ni les boulons des blocs, les colliers des deux côtés, à l'écart des fentes de deux plateformes. */
function brakeRun(bare = false) {
  const long = 200, f = straight(), low = half([[2.4, 0], [2.4, -6], [0, -6]].reverse().concat([[SIDE, 0], [SIDE, -11.5], [3.6, -12.5], [0, -12.5]])), g = group(sweep(low, f, 4, long - 4));
  for (let i = 0; i < 18; i++) for (const s of [-1, 1]) more(g, at(hook(s), 4.5 + (i * (long - 9)) / 17, 0, 0));
  const fin = Array.from({ length: 41 }, (_, i) => [30 + (i * 140) / 40, 0.9 * sqrt(max(0.05, 1 - ((i - 20) / 20) ** 4))]);
  if (!bare) more(g, new THREE.Mesh(rise([...fin, ...[...fin].reverse().map(([x, z]) => [x, -z])], [], -4, 3.2, 0.2), black));
  if (bare) for (const s of [0, 1]) { const u = (x) => (s ? long - x : x), a = [u(4), u(15)].sort((p, q) => p - q), b = [u(15), u(24)].sort((p, q) => p - q); more(g, box(...a, -6.2, -0.9, -2.6, 2.6, 0.1)); for (const z of [-1, 1]) more(g, box(...b, -6.2, -0.9, z > 0 ? 1.95 : -2.6, z > 0 ? 2.6 : -1.95, 0.05)); } // les deux bouts du canal, et la fente où plonge la bande
  if (bare) for (const x of [34, 162.4]) more(g, at(collar(13.9), x, -12.5, -9, PI / 2), box(x - 3, x + 3, -12, -6, -8, 0.2 - SIDE));
  for (const x of bare ? [34, 162.4] : [30, 166]) { more(g, at(collar(13.9), x, -12.5, 9, PI / 2), box(x - 3, x + 3, -12, -6, SIDE - 0.2, 8), at(box(-4, 4, -5, 5, 0, 3.4, 0.3), x + 17, -6.5, SIDE - 0.1)); for (const k of [-8.5, 8.5]) more(g, at(turned([[0, 0], [1.8, 0], [1.8, 1.4], [0, 1.4]], 32), x + k, -6, SIDE, PI / 2)); }
  for (let i = 0; i < 4; i++) more(g, at(turned([[0, 0], [1.9, 0], [1.9, 1.8], [0, 1.8]], 32), 76 + i * 6, -9, SIDE, PI / 2));
  return g;
}
function camMount() {
  const bevel = [[-13, -11], [13, -11], [15, -9], [15, 9], [13, 11], [-13, 11], [-15, 9], [-15, -9]], g = group(rise(bevel, [[-3, 4], [3, 4], [-3, -1.5], [3, -1.5]].map(([x, z]) => hex(x + 3, z + 1.5, 5)), 0, 4, 0.5), rise(bevel, [], -0.4, 0.4));
  const arm = [[-15, 1], [-15, 7], [-13.5, 10], [-13.5, 32], [-11, 36.5], [-7, 38], [4, 38], [8.5, 33], [6.5, 31.5], [2.5, 35], [-7, 35], [-9, 34], [-10.5, 31], [-10.5, 9], [-8, 4], [-8, 1]];
  for (const [a, b] of [[-11, -5.6], [-2.4, 3]]) more(g, at(thick(arm, [], a, b, 0.3), 0, 0, 0));
  more(g, box(-13.5, -10.5, 4, 14, -6, -2), box(-13.5, -10.5, 28, 33, -6, -2), box(-7, -4.5, 35, 38, -6, -2), box(2, 5, 34.5, 37.2, -6, -2));
  return g;
}
function spacingTool() {
  const R = 7.6, side = Array.from({ length: 25 }, (_, i) => { const a = -PI / 2 + (PI * i) / 24; return [22 + R * cos(a), R * sin(a)]; }), g = group(rise([[-10, -R], ...side, [-10, R]], [], 0, 3.6, 0.4), rise([[-10, -R], [4, -R], [4, R], [-10, R]], [ring(-3, 0, 2, 40)], 3.4, 6, 0.5));
  for (let i = 0; i < 8; i++) more(g, box(6 + i * 2.3, 7.1 + i * 2.3, 3.4, 5, -6.3, 6.3, 0.15));
  for (const s of [-1, 1]) more(g, new THREE.Mesh(rise([[4, s * 6.3], [23, s * 6.3], [23, s * R], [4, s * R]].map(([x, z]) => [x, z]).sort((a, b) => 0), [], 3.4, 5.2, 0.15), black), at(thick(ring(0, 0, 2.6, 40).filter(([x, y]) => !(x < -0.6 && Math.abs(y) < 1.5)), [], -2.2, 2.2, 0.2), -12, 3, s * 6.4));
  return g;
}

/* ---------- Pour les scènes de montage (founders-build.js) ---------- */
/** Le clip de spine, qui se presse sur une embase : l'anneau ouvert par le bas, et ses deux jambes. */
const mount = () => tie(true, true);
export const INKS = { black, deep, coal, snow };
export const FE = { tube, jointA, jointB, jointC, jointE, jointF, platform, endPiece, foot, fundament, hub, mount, tie, hose, rail, segC, segD, segB, liftTop, chainLink, strand, screw, nut, pinOf, walkway, walkBracket, brakeRun, group, at, SIDE, TUBE };

/* ---------- Les vues ---------- */
export function founders(unit) {
  const S = {}, ISO = [-0.82, 0.86, 1], lying = (o) => at(o, 0, 0, 0, 0, 0, -PI / 2);
  const say = (id, make, more = {}) => { S[`founders-${id}`] = { view: ISO, white: true, make: () => { const g = group(make()); g.updateMatrixWorld(true); g.position.y = -new THREE.Box3().setFromObject(g).min.y; return [g]; }, ...more }; };
  const fit = (long, top) => 0.62 + 0.42 * sqrt(long / top); // une même famille garde ses proportions : la plus courte occupe moins de place
  for (const [l, k] of [['a', 22.6], ['b', 36.2], ['c', 58.1], ['d', 94.3], ['e', 152.8]]) say(`tube-${l}`, () => lying(tube(k)), { fill: fit(k, 152.8) });
  say('joint-a', jointA, { view: [-0.5, 0.75, 1] }); say('joint-b', () => at(jointB(), 0, 0, 0, 0, 0.15, 0), { view: [0.75, 0.85, 1] }); say('joint-c', jointC); say('joint-d', () => at(jointD(), 0, 0, 0, -0.35, 0, 0), { view: [-0.55, 0.7, 1] });
  say('joint-e', jointE, { view: [0.8, 0.75, 1] }); say('joint-f', jointF, { view: [1, 0.85, 0.72] });
  for (const [l, k] of [['a', 73.6], ['b', 103], ['c', 166]]) say(`platform-${l}`, () => platform(l), { fill: fit(k, 166) });
  say('platform-d', () => endPiece(true), { view: [1, 0.95, 0.9], fill: 0.85 }); say('platform-e', () => endPiece(false), { view: [1, 0.95, 0.9], fill: 0.85 });
  for (const [l, k] of [['a', 37.3], ['b', 53], ['c', 78.4], ['d', 119.5]]) say(`platform-extension-${l}`, () => foot(k), { view: [0.82, 0.86, 1], fill: fit(k + 15.6, 135) });
  say('fundament', () => at(fundament(), 0, 0, 0, 0, 0.3, 0));
  say('crosstie-a-pack', () => pack(), { view: [-0.25, 1, 0.8] }); say('crosstie-b', () => crosstie(false), { view: [-1, 0.55, 0.5] }); say('crosstie-c', () => crosstie(true), { view: [-1, 0.55, 0.5] });
  say('lift-segment-b', segB); say('lift-segment-d', segD);
  say('lift-segment-c', () => group(segC(), at(strand(23), -4, -11, -25), at(strand(23), -4, -11, -39)), { fill: 1.08 });
  say('chain-link-hook', () => chainLink(true), { view: [0.95, 0.85, 1] }); say('chain-link-flat', () => chainLink(false), { view: [0.95, 0.85, 1] });
  say('track-spine', () => hose(2, 1.1, 60, coal), { fill: 1.02 }); say('rails', () => group(rail(1, 60, -4, 0), rail(-1, 60, 4, 0)), { fill: 1.02 });
  say('track-bundles', () => bundle(), { fill: 1.05 });
  const P = (id, make, more) => { say(id, make, more); S[`fe-${id}`] = S[`founders-${id}`]; delete S[`founders-${id}`]; };
  P('crosstie-d', crosstieD, { view: [-1, 0.6, 0.7] }); P('spine-joint', () => lying(pinOf(1.1, 27, 2.1, 3))); P('rail-joint', () => lying(pinOf(0.9, 9, 1.9, 1.8)));
  P('lift-unit', () => unit(), { view: [-0.55, 0.62, 1] }); P('lift-segment', segC, { fill: 1.08 }); P('lift-top', liftTop, { view: [0.7, 0.7, 1] });
  P('catwalk', walkway, { fill: 1.08 }); P('catwalk-bracket', walkBracket, { view: [0.75, 0.75, 1] }); P('brake-run', brakeRun, { fill: 1.1 }); P('cam-mount', camMount, { view: [0.7, 0.75, 1] }); P('spacing-tool', spacingTool, { view: [0.7, 0.9, 1] });
  P('m3', () => group(at(screw(1.5, 10, 2.75, 3), 0, 0, 0, 0, 0.4, PI / 2 - 0.0), at(nut(), -1, -2.75, 9, 0, 0.3, 0)), { view: [-0.5, 0.9, 1] }); P('m2', () => at(screw(1, 4, 1.9, 2), 0, 0, 0, 0, 0.4, PI / 2), { view: [-0.5, 0.8, 1], fill: 0.85 });
  return S;
}
