/* Le bloc motorisé de la Founders Edition (Lift-Unit-1), dessiné d'après ses vues officielles : assets/models/founders-kit.glb.
   Un nœud `lift-unit-1`, deux matières (plastic, metal), même format que legacy-kit.glb. +X vers la sortie, +Y en haut, +Z vers la façade ;
   origine près du milieu de l'anneau, au niveau de la table. Les cotes ci-dessous sont celles du dessin ; `SCALE` les ramène en
   millimètres, pour que l'anneau et le disque aillent avec ceux des plateformes (15,5 et 12 mm de rayon).
   Usage : node data/scenes/founders-unit.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from '../../assets/vendor/three/three.module.min.js';
import { weld } from './glb.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { sin, cos, sqrt, PI, min } = Math;
const shape = (pts, holes = []) => { const s = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y))); for (const h of holes) s.holes.push(new T.Path(h.map(([x, y]) => new T.Vector2(x, y)))); return s; };
/** Un contour [x, y] tiré de z0 à z1, arêtes cassées de `b`. */
const face = (pts, z0, z1, b = 0.4, holes) => new T.ExtrudeGeometry(shape(pts, holes), { depth: z1 - z0 - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, z0 + b);
/** Un contour [x, z] monté de y0 à y1. */
const plan = (pts, y0, y1, b = 0.4) => face(pts.map(([x, z]) => [x, -z]), y0, y1, b).rotateX(-PI / 2);
const box = (x0, x1, y0, y1, z0, z1, b = 0.4) => face([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1, b);
/** Un solide tourné : profil fermé [rayon, hauteur], axe +Y. */
const turned = (pts, n = 64, from = 0, span = 2 * PI) => new T.LatheGeometry([...pts, pts[0]].map(([r, h]) => new T.Vector2(r, h)), n, from, span);
const lie = (g, x, y, z) => g.rotateX(PI / 2).translate(x, y, z); // son axe passe sur +Z
const disc = (x, y) => (r, n = 24, a0 = 0) => Array.from({ length: n }, (_, i) => [x + r * cos(a0 + (2 * PI * i) / n), y + r * sin(a0 + (2 * PI * i) / n)]);
const plastic = [], metal = [];

/* ---------- Le corps : la base, comme une longue plateforme, et le carter du moteur ---------- */
const SCALE = 0.765, RING = 7.4, X0 = 30, X1 = 234, OUT = 255, TALL = 19;
/** Une capsule de rayon `r`, creusée au bout des deux ronds de la plateforme : `a` à l'anneau, `b` au disque. */
const capsule = (r, a, b, n = 48) => {
  const end = (d, c, t) => { const k = c ** 2 - (d * sin(t)) ** 2; return k > 0 && cos(t) > 0 ? min(r, d * cos(t) - sqrt(k)) : r; }, pts = [];
  for (let i = 0; i <= n; i++) { const t = -PI / 2 + (PI * i) / n, q = b ? end(OUT - X1, b, t) : r; pts.push([X1 + q * cos(t), q * sin(t)]); }
  for (let i = 0; i <= n; i++) { const t = -PI / 2 + (PI * i) / n, q = a ? end(X0 - RING, a, t) : r; pts.push([X0 - q * cos(t), -q * sin(t)]); }
  return pts.reverse();
};
plastic.push(plan(capsule(22, 18.6, 18), 0, 18, 0.7));
const tier = [[17.5, 18.5], [34.6, 18.5], [36.2, 18.1], [43.2, 14.4], [44.5, 13.4], [45, 12.2]], rings = tier.map(([y, r]) => capsule(r, 16.4).map(([x, z]) => V(x, y, z)));
{
  const at = [], tri = (...p) => p.forEach((q) => at.push(q.x, q.y, q.z)), n = rings[0].length, top = rings[rings.length - 1];
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, [a, b, c, d] = [rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]]; tri(a, c, b); tri(a, d, c); }
  for (let i = 0; i < n; i++) tri(V((X0 + X1) / 2, 45, 0), top[(i + 1) % n], top[i]);
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)), p = g.attributes.position;
  const a = V().fromBufferAttribute(p, p.count - 3), b = V().fromBufferAttribute(p, p.count - 2), c = V().fromBufferAttribute(p, p.count - 1);
  if (b.sub(a).cross(c.sub(a)).y < 0) for (let i = 0; i < p.count; i += 3) { const u = V().fromBufferAttribute(p, i + 1), w = V().fromBufferAttribute(p, i + 2); p.setXYZ(i + 1, w.x, w.y, w.z); p.setXYZ(i + 2, u.x, u.y, u.z); }
  plastic.push(g);
}
plastic.push(turned([[16.3, 0], [20.3, 0], [20.3, 14.6], [18.8, 16], [17.2, 16], [16.3, 15.2]], 72).translate(RING, 0, 0)); // l'anneau de l'entrée
plastic.push(box(X1 + 1, OUT - 12, 0, 5, -6, 6, 0.3));
/* Le disque de la sortie : sa rainure, son trou au milieu, et le logement du ressort sur le côté, vraiment creux. */
{
  const R = 15.5, HOLE = 3.1, HALF = 6.4, mid = TALL / 2, aim = PI / 2, da = HALF / R, lathe = [[0, 0], [R, 0], [R, TALL - 1.3], [14.3, TALL], [12.6, TALL], [12.2, TALL - 0.9], [11.6, TALL - 0.9], [11.2, TALL], [4.4, TALL], [4.2, TALL - 2.4], [0, TALL - 2.4]];
  const g = [turned(lathe, 64, aim + da, 2 * PI - 2 * da), turned([[0, 0], [R, 0], [R, mid - HALF], [R - 0.01, mid - HALF], [0.01, mid - HALF]], 12, aim - da, 2 * da), turned([[0, mid + HALF], [R, mid + HALF], ...lathe.slice(2)], 12, aim - da, 2 * da)];
  const at = [], put = (u, v) => { const a = aim + u / R; return V(R * sin(a), mid + v, R * cos(a)); }, tri = (...p) => p.forEach((q) => at.push(q.x, q.y, q.z)), N = 48, M = 5;
  const ring = (k) => Array.from({ length: N }, (_, i) => { const t = (2 * PI * i) / N, c = cos(t), s = sin(t), q = HALF / Math.max(Math.abs(c), Math.abs(s)), r = HOLE + (q - HOLE) * (k / M); return put(r * c, r * s); });
  for (let k = 0; k < M; k++) { const a = ring(k), b = ring(k + 1); for (let i = 0; i < N; i++) { const j = (i + 1) % N; tri(a[i], b[i], b[j]); tri(a[i], b[j], a[j]); } }
  const dir = V(sin(aim), 0, cos(aim)), lip = ring(0), deep = lip.map((p) => p.clone().addScaledVector(dir, 5 - p.clone().setY(0).dot(dir)));
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; tri(lip[i], lip[j], deep[j]); tri(lip[i], deep[j], deep[i]); tri(deep[i], deep[j], dir.clone().multiplyScalar(5).setY(mid)); }
  g.push(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)));
  plastic.push(...g.map((q) => q.translate(OUT, 0, 0)));
}
plastic.push(turned([[0, 44], [7.3, 44], [7.3, 45.7], [6.3, 46.4], [6.3, 56.4], [5.3, 57.4], [0, 57.4]], 48).translate(202, 0, 0)); // le plot du Crosstie-B

/* ---------- Les deux bras et le pignon de la chaîne ---------- */
const AX = 88, AY = 63, ARM = 11.7;
const hub = disc(AX, AY)(8.4, 40), arc = hub.filter(([x, y]) => x < AX - 2 || (y > AY && x < AX + 3)).sort((p, q) => Math.atan2(p[1] - AY, p[0] - AX + 0.001 - 0) - Math.atan2(q[1] - AY, q[0] - AX + 0.001)).map((p) => p);
const wrap = (p) => { const a = Math.atan2(p[1] - AY, p[0] - AX); return a < 0 ? a + 2 * PI : a; };
const ARMS = [[154.5, 44.8], [154.5, 49.6], [131, 65.6], [127, 67], ...arc.sort((p, q) => wrap(p) - wrap(q)), [93, 46.5], [95, 44.8]];
for (const s of [1, -1]) {
  const z = s * ARM;
  plastic.push(face(ARMS, z - 2.4, z + 2.4, 0.5, [[[101, 50], [112.5, 50], [112.5, 61.5], [101, 60]], [[117.5, 50], [140, 50], [129.5, 61], [117.5, 62]]].map((h) => h.slice().reverse())));
  plastic.push(lie(turned([[3, -4], [8.4, -4], [8.4, 3.4], [7.8, 4], [6, 4], [6, 2.8], [3, 2.8]], 48), AX, AY, z + s * 1.4 * (s > 0 ? 1 : 1)));
  metal.push(lie(turned([[0, -3], [2.9, -3], [2.9, 3], [2.5, 3.4], [1.3, 3.4], [1.3, 2], [0, 2]], 24), AX, AY, z + s * 1.4));
  plastic.push(turned([[2.9, 44.8], [4.3, 44.8], [4.3, 51], [3.9, 51.5], [2.9, 51.5]], 36).translate(157, 0, z));
  metal.push(turned([[1.35, 46], [2.8, 46], [2.8, 49.2], [2.4, 49.7], [1.35, 49.7]], 24).translate(157, 0, z), turned([[0, 46], [1.5, 46], [1.5, 47.4], [0, 47.4]], 12).translate(157, 0, z));
  plastic.push(lie(turned([[1.9, -3.4], [4, -3.4], [4, 3.1], [3.7, 3.4], [1.9, 3.4]], 32), 115, 57, s * 7.2));
}
metal.push(lie(turned([[0, -10.4], [1.9, -10.4], [1.9, 10.4], [0, 10.4]], 20), 115, 57, 0));
const gear = Array.from({ length: 96 }, (_, i) => { const a = (2 * PI * i) / 96, u = (i % 12) / 12, r = 5.9 + 2.5 * Math.max(0, cos(2 * PI * u)) ** 0.7; return [AX + r * cos(a), AY + r * sin(a)]; });
for (const z of [-3.4, 3.4]) plastic.push(face(gear, z - 1.4, z + 1.4, 0.3));
plastic.push(lie(turned([[0, -8], [4.9, -8], [4.9, 8], [0, 8]], 40), AX, AY, 0));

/* ---------- Le boîtier : sa pente à fentes, sa façade vissée ---------- */
const top = (x) => 84 - (x - 79) * 0.24, [A, B, FRONT] = [26.5, 49.4, 53.6];
const bend = Array.from({ length: 9 }, (_, i) => { const a = (1.33 * PI * 0.5 * i) / 9 / 1.33; return [164.5 - 9 + 9 * cos(a), 55.5 + 9 * sin(a) * 1.04]; });
const outline = (k = 0) => [[73 + k, k], [164.5 - k, k], ...bend.map(([x, y]) => [x - k, y - k]), [153, top(153) - k], [79, top(79) - k], [75.2 + k, 83.6 - k], [73 + k, 81.4 - k]];
const deep = [[73, 0], [164.5, 0], ...bend, [156, top(156)], [155.5, top(155.5) - 3.4], [80.5, top(80.5) - 3.4], [80, top(80)], [75.2, 83.6], [73, 81.4]];
plastic.push(face(outline(), A, A + 3.6, 0.5), face(outline(), B - 3.6, B, 0.3), face(deep, A + 3, B - 3, 0));
for (let i = 1; i < 12; i++) { const x = 80 + i * 6.3 - 1.25; plastic.push(face([[x, top(x) - 3.6], [x + 2.5, top(x + 2.5) - 3.6], [x + 2.5, top(x + 2.5)], [x, top(x)]], A + 3, B - 3, 0)); }
const WIN = [[117, 13.5], [117, 28.5], [130, 28.5], [130, 13.5]]; // la fenêtre de l'interrupteur, ouverte dans la façade
plastic.push(face(outline(0.9), B - 0.1, B + 0.9, 0), face(outline(), B + 0.8, FRONT, 0.5, [WIN]));
plastic.push(face([[77, 16.5], [110.5, 16.5], [110.5, 30.5], [136.5, 30.5], [136.5, 16.5], [156.5, 16.5], [156.5, 43.5], [152.5, 48], [77, 48]], FRONT - 0.2, FRONT + 0.45, 0.2));
plastic.push(face([[114.6, 11.2], [132.4, 11.2], [132.4, 30.8], [114.6, 30.8]], FRONT - 0.2, FRONT + 0.7, 0.25, [WIN]));
plastic.push(face([[77.5, 50], [145, 50], [145, 58.4], [77.5, 58.4]], FRONT - 0.2, FRONT + 0.8, 0.2, [[[78.4, 50.9], [78.4, 57.5], [144.1, 57.5], [144.1, 50.9]]]));
for (const [x, y] of [[161, 33], [161, 6], [76.6, 76], [76.6, 6]]) metal.push(lie(turned([[1.1, -0.6], [2.3, -0.6], [2.3, 0], [2.1, 0.25], [1.1, 0.25]], 28), x, y, FRONT));
/* Le nom, en relief dans son cadre : le logotype de la marque. */
{
  const svg = fs.readFileSync(path.join(root, 'assets/img/logo.svg'), 'utf8'), letters = [];
  for (const [, d] of svg.matchAll(/\sd="([^"]+)"/g)) {
    const path_ = new T.ShapePath(), toks = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g);
    let i = 0, x = 0, y = 0, sx = 0, sy = 0, c = '';
    const num = () => Number(toks[i++]);
    while (i < toks.length) {
      if (/[a-zA-Z]/.test(toks[i])) c = toks[i++];
      const rel = c === c.toLowerCase(), o = () => [rel ? x : 0, rel ? y : 0], k = c.toLowerCase();
      if (k === 'z') { x = sx; y = sy; continue; }
      if (k === 'h') { x = num() + o()[0]; path_.lineTo(x, y); continue; }
      if (k === 'v') { y = num() + o()[1]; path_.lineTo(x, y); continue; }
      const [ox, oy] = o();
      if (k === 'c') { const q = [num() + ox, num() + oy, num() + ox, num() + oy, num() + ox, num() + oy]; path_.bezierCurveTo(...q); [x, y] = q.slice(4); continue; }
      x = num() + ox; y = num() + oy;
      if (k === 'm') { path_.moveTo(x, y); sx = x; sy = y; c = rel ? 'l' : 'L'; } else if (k === 'l') path_.lineTo(x, y); else throw new Error(`tracé : ${c}`);
    }
    for (const s of [false, true]) { const list = path_.toShapes(s); if (list.length) { letters.push(list); break; } }
  }
  const all = letters.flat(), b = new T.Box2();
  for (const s of all) for (const p of s.getPoints(4)) b.expandByPoint(p);
  const k = min(63.4 / (b.max.x - b.min.x), 5 / (b.max.y - b.min.y)), mx = (b.min.x + b.max.x) / 2, my = (b.min.y + b.max.y) / 2;
  const signed = (pts) => T.ShapeUtils.area(pts);
  for (const s of all) { const g = new T.ExtrudeGeometry(s, { depth: 0.9 / k, bevelEnabled: false, curveSegments: 5 }).translate(-mx, -my, 0).scale(k, k, k).translate(111.2, 54.2, FRONT - 0.15); plastic.push(g); void signed; }
  console.log(`logotype : ${all.length} contours`);
}
/* Le bouton de vitesse : son embase, un gros cylindre, sort de la façade en biais, et le bouton regarde vers le haut à 45°. */
{
  const TILT = PI / 4, tip = (g) => g.rotateX(TILT).translate(101.8, 32.5, 61.4); // l'axe +Y des pièces tournées part vers l'avant et vers le haut
  plastic.push(tip(turned([[0, -25], [13, -25], [13, -4.4], [12.7, -2.6], [11.9, -1], [10.6, -0.1], [9.6, 0], [9.2, -0.5], [8.9, -2.2], [0, -2.2]], 72)));
  plastic.push(tip(turned([[0, -2.4], [8.1, -2.4], [8.1, 0.6], [7.6, 1.2], [7.5, 8], [5.9, 27], [5.3, 27.6], [0.7, 27.6], [0.5, 27.2], [0, 27.2]], 56)));
  for (let i = 0; i < 18; i++) plastic.push(tip(new T.BoxGeometry(0.8, 16, 0.9).applyMatrix4(new T.Matrix4().makeRotationX(-0.084)).translate(0, 18.4, 6.62).rotateY((2 * PI * i) / 18)));
}
/* L'interrupteur : l'écrou, le canon et le levier. */
const SW = disc(123.5, 21);
metal.push(face(SW(4.9, 6, PI / 6), B + 0.7, B + 3.2, 0.25, [SW(2.6, 24).reverse()]));
metal.push(lie(turned([[0, 0], [2.7, 0], [2.7, 5.6], [2.3, 6], [1.3, 6], [0, 5.4]], 28), 123.5, 21, B + 0.7));
metal.push(lie(turned([[0, 0], [0.95, 0], [1.5, 8.6], [1.2, 9.4], [0, 9.7]], 20).rotateZ(0.24), 123.5, 21, B + 5.6));
/* La patte vissée qui tient le boîtier au carter. */
plastic.push(face([[160, 18.4], [172, 18.4], [174.6, 19.2], [176.4, 21], [177, 23.4], [177, 37.6], [176.4, 40], [174.6, 41.8], [172, 42.6], [160, 42.6]], 17.6, 27, 0.5), box(92, 150, 3, 32, 17.6, 27, 0.3));
for (const y of [25, 36]) metal.push(lie(turned([[1.2, 0], [2.7, 0], [2.7, 1.5], [2.3, 1.9], [1.2, 1.9]], 28), 171, y, 26.9));

/* ---------- Écrire le glb ---------- */
const doc = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: 'lift-unit-1', mesh: 0 }], meshes: [{ name: 'lift-unit-1', primitives: [] }], materials: [
  { name: 'plastic', pbrMetallicRoughness: { baseColorFactor: [0.022, 0.024, 0.028, 1], metallicFactor: 0, roughnessFactor: 0.62 } }, { name: 'metal', pbrMetallicRoughness: { baseColorFactor: [0.55, 0.56, 0.58, 1], metallicFactor: 0.9, roughnessFactor: 0.35 } }], accessors: [], bufferViews: [], buffers: [] };
let bin = Buffer.alloc(0);
const put = (array, count, type, componentType, target, more = {}) => { const b = Buffer.from(array.buffer); doc.bufferViews.push({ buffer: 0, byteOffset: bin.length, byteLength: b.length, target }); bin = Buffer.concat([bin, b, Buffer.alloc((4 - (b.length % 4)) % 4)]); return doc.accessors.push({ bufferView: doc.bufferViews.length - 1, componentType, count, type, ...more }) - 1; };
for (const [k, list] of [plastic, metal].entries()) {
  const { P, N, I } = weld(list), m = P.map((p) => p.map((v) => Math.fround((v * SCALE) / 1000))), big = P.length > 65535;
  doc.meshes[0].primitives.push({ attributes: { POSITION: put(new Float32Array(m.flat()), P.length, 'VEC3', 5126, 34962, { min: [0, 1, 2].map((a) => Math.min(...m.map((p) => p[a]))), max: [0, 1, 2].map((a) => Math.max(...m.map((p) => p[a]))) }), NORMAL: put(new Float32Array(N.flat()), P.length, 'VEC3', 5126, 34962) }, indices: put(big ? new Uint32Array(I) : new Uint16Array(I), I.length, 'SCALAR', big ? 5125 : 5123, 34963), material: k });
  console.log(['plastique', 'métal'][k], P.length, 'sommets', I.length / 3, 'triangles');
}
doc.buffers.push({ byteLength: bin.length });
let json = Buffer.from(JSON.stringify(doc));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const head = Buffer.alloc(20), next = Buffer.alloc(8);
head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + json.length + bin.length, 8); head.writeUInt32LE(json.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
next.writeUInt32LE(bin.length, 0); next.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(path.join(root, 'assets/models/founders-kit.glb'), Buffer.concat([head, json, next, bin]));
