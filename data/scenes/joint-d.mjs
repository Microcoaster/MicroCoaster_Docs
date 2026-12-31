/* Redessine le Joint-D dans assets/models/legacy-kit.glb : un collier (axe z) surmonté d'une gouttière qui court le long
   de x, en travers du collier. Ses deux pattes sont écartées dans l'axe du collier et prennent le lift de chaque côté :
   le ventre du lift fait 9,2 mm de large, la gouttière 9,5 mm. Cotes en millimètres.
   Usage : node data/scenes/joint-d.mjs   (réécrire deux fois donne le même fichier) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../assets/models/legacy-kit.glb');
const b = fs.readFileSync(file);
const jsonLength = b.readUInt32LE(12);
const doc = JSON.parse(b.subarray(20, 20 + jsonLength));
let bin = b.subarray(20 + jsonLength + 8);

const P = [], N = [], I = [];
const sub = (a, c) => a.map((v, i) => v - c[i]);
const cross = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
/** Un quadrilatère, tourné vers `out` ; `normals` : une normale par sommet pour une face courbe. */
const quad = (pts, out, normals) => {
  const flat = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
  const flip = flat[0] * out[0] + flat[1] * out[1] + flat[2] * out[2] < 0;
  const n = flip ? flat.map((v) => -v) : flat, k = P.length;
  pts.forEach((p, i) => { P.push(p); N.push(normals ? unit(normals[i]) : n); });
  I.push(...(flip ? [k, k + 2, k + 1, k, k + 3, k + 2] : [k, k + 1, k + 2, k, k + 2, k + 3]));
};

// Le collier : extérieur 14,4 mm, intérieur 12,1 mm, long de 13,9 mm, arêtes extérieures chanfreinées.
const OUT = 7.2, IN = 6.05, END = 6.95, BEVEL = 0.6, SEG = 48;
for (let i = 0; i < SEG; i++) {
  const [a, c] = [i, i + 1].map((k) => (k * 2 * Math.PI) / SEG), at = (r, t, z) => [r * Math.cos(t), r * Math.sin(t), z];
  const na = at(1, a, 0), nc = at(1, c, 0), mid = at(1, (a + c) / 2, 0);
  quad([at(OUT, a, -END + BEVEL), at(OUT, c, -END + BEVEL), at(OUT, c, END - BEVEL), at(OUT, a, END - BEVEL)], mid, [na, nc, nc, na]);
  const inv = (v) => v.map((x) => -x);
  quad([at(IN, a, -END), at(IN, c, -END), at(IN, c, END), at(IN, a, END)], inv(mid), [inv(na), inv(nc), inv(nc), inv(na)]);
  for (const s of [-1, 1]) {
    quad([at(OUT, a, s * (END - BEVEL)), at(OUT, c, s * (END - BEVEL)), at(OUT - BEVEL, c, s * END), at(OUT - BEVEL, a, s * END)], [mid[0], mid[1], s]);
    quad([at(IN, a, s * END), at(IN, c, s * END), at(OUT - BEVEL, c, s * END), at(OUT - BEVEL, a, s * END)], [0, 0, s]);
  }
}

// La gouttière : fond à 8 mm de l'axe, pattes jusqu'à 13,4 mm, un rebord vers l'intérieur en haut de chaque patte.
const X = 4.9, WALL = 6.3, GAP = 4.75, FLOOR = 8, TOP = 13.4, LIP = 0.75, LIP_LOW = 11.9, SOFT = 0.35;
const low = (x) => Math.sqrt(6.6 ** 2 - x ** 2); // le dessous est noyé dans l'épaisseur du collier
const n = 10, xs = Array.from({ length: n + 1 }, (_, i) => -X + (2 * X * i) / n);
for (let i = 0; i < n; i++) for (const s of [-1, 1]) quad([[xs[i], low(xs[i]), s * WALL], [xs[i + 1], low(xs[i + 1]), s * WALL], [xs[i + 1], FLOOR, s * WALL], [xs[i], FLOOR, s * WALL]], [0, 0, s]);
for (const e of [-1, 1]) quad([[e * X, low(X), -WALL], [e * X, low(X), WALL], [e * X, FLOOR, WALL], [e * X, FLOOR, -WALL]], [e, 0, 0]);
quad([[-X, FLOOR, -GAP], [X, FLOOR, -GAP], [X, FLOOR, GAP], [-X, FLOOR, GAP]], [0, 1, 0]);
for (const s of [-1, 1]) {
  // le contour d'une patte, vue de bout : [écart à l'axe du lift, hauteur], et le côté vers lequel chaque arête regarde
  const run = [[WALL, FLOOR], [WALL, TOP - SOFT], [WALL - SOFT, TOP], [GAP - LIP + SOFT, TOP], [GAP - LIP, TOP - SOFT], [GAP - LIP, LIP_LOW], [GAP, LIP_LOW - 0.4], [GAP, FLOOR]];
  const face = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [-1, 0]];
  face.forEach(([z, y], i) => { const [p, q] = [run[i], run[i + 1]]; quad([[-X, p[1], s * p[0]], [X, p[1], s * p[0]], [X, q[1], s * q[0]], [-X, q[1], s * q[0]]], [0, y, s * z]); });
  for (const e of [-1, 1]) {
    const z = (v) => s * v;
    quad([[e * X, FLOOR, z(WALL)], [e * X, TOP - SOFT, z(WALL)], [e * X, TOP - SOFT, z(GAP)], [e * X, FLOOR, z(GAP)]], [e, 0, 0]);
    quad([[e * X, TOP - SOFT, z(WALL)], [e * X, TOP, z(WALL - SOFT)], [e * X, TOP, z(GAP - LIP + SOFT)], [e * X, TOP - SOFT, z(GAP - LIP)]], [e, 0, 0]);
    quad([[e * X, LIP_LOW - 0.4, z(GAP)], [e * X, LIP_LOW, z(GAP - LIP)], [e * X, TOP - SOFT, z(GAP - LIP)], [e * X, TOP - SOFT, z(GAP)]], [e, 0, 0]);
  }
}

const primitive = doc.meshes[doc.nodes.find((node) => node.name === 'joint-d').mesh].primitives[0];
const metres = P.map((p) => p.map((v) => Math.fround(v / 1000)));
const blocks = [
  [primitive.attributes.POSITION, Buffer.from(new Float32Array(metres.flat()).buffer), 5126, P.length],
  [primitive.attributes.NORMAL, Buffer.from(new Float32Array(N.flat()).buffer), 5126, P.length],
  [primitive.indices, Buffer.from(new Uint16Array(I).buffer), 5123, I.length],
];
for (const [index, bytes, type, count] of blocks) {
  const accessor = doc.accessors[index], v = doc.bufferViews[accessor.bufferView];
  Object.assign(accessor, { componentType: type, count, byteOffset: 0 });
  if (index === primitive.attributes.POSITION) for (const [key, f] of [['min', Math.min], ['max', Math.max]]) accessor[key] = [0, 1, 2].map((a) => f(...metres.map((p) => p[a])));
  if (bytes.length > v.byteLength) { // plus long que l'ancien bloc : à la suite du fichier
    bin = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);
    v.byteOffset = bin.length;
    bin = Buffer.concat([bin, bytes]);
  } else {
    bin = Buffer.from(bin);
    bytes.copy(bin, v.byteOffset);
  }
  v.byteLength = bytes.length;
}
bin = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);
doc.buffers[0].byteLength = bin.length;
let json = Buffer.from(JSON.stringify(doc));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const head = Buffer.alloc(20), next = Buffer.alloc(8);
head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + json.length + bin.length, 8);
head.writeUInt32LE(json.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
next.writeUInt32LE(bin.length, 0); next.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(file, Buffer.concat([head, json, next, bin]));
console.log(`joint-d : ${P.length} sommets, ${I.length / 3} triangles`);
