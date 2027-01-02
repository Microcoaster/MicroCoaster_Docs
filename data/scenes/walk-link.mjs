/* Passerelle du lift : le lien à deux trous, et les sections dont la marche du bout s'arrête au-dessus de lui.
   `node data/scenes/walk-link.mjs` remplace ces pièces dans assets/models/legacy-kit.glb ; le relancer ne change plus rien. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from '../../assets/vendor/three/three.module.min.js';
import { replaceSolids } from './glb.mjs';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../assets/models/legacy-kit.glb');

/** Les triangles d'une pièce, en millimètres. */
function read(name) {
  const b = fs.readFileSync(file), length = b.readUInt32LE(12), doc = JSON.parse(b.subarray(20, 20 + length)), bin = b.subarray(28 + length), out = [];
  const node = doc.nodes.find((n) => n.name === name), place = new T.Matrix4().compose(V(...(node.translation || [0, 0, 0])), new T.Quaternion(...(node.rotation || [0, 0, 0, 1])), V(...(node.scale || [1, 1, 1])));
  if (doc.meshes[node.mesh].primitives.length > 1) throw new Error(`${name} : plusieurs matières`);
  const primitive = doc.meshes[node.mesh].primitives[0], view = (index) => { const a = doc.accessors[index], v = doc.bufferViews[a.bufferView]; return [a, (v.byteOffset || 0) + (a.byteOffset || 0), v.byteStride]; };
  const [points, from, stride = 12] = view(primitive.attributes.POSITION), [index, start] = view(primitive.indices), wide = index.componentType === 5125;
  for (let i = 0; i < index.count; i++) {
    const k = wide ? bin.readUInt32LE(start + i * 4) : bin.readUInt16LE(start + i * 2), at = from + k * stride;
    if (k >= points.count) throw new Error(name);
    out.push(V(bin.readFloatLE(at), bin.readFloatLE(at + 4), bin.readFloatLE(at + 8)).applyMatrix4(place).multiplyScalar(1000));
  }
  if (!place.equals(new T.Matrix4())) throw new Error(`${name} : pièce déplacée dans le modèle`);
  return out;
}

/** Le lien : 9 × 3,4 × 1,7 mm, deux trous, les coins arrondis ; celui du sommet garde deux coins droits. */
function plate(top) {
  const [x, z, c] = [4.5, 1.7, 0.95], up = top ? 0.02 : c, s = new T.Shape();
  s.moveTo(-x + c, -z).lineTo(x - c, -z).absarc(x - c, -z + c, c, -Math.PI / 2, 0).lineTo(x, z - up).absarc(x - up, z - up, up, 0, Math.PI / 2).lineTo(-x + up, z).absarc(-x + up, z - up, up, Math.PI / 2, Math.PI).lineTo(-x, -z + c).absarc(-x + c, -z + c, c, Math.PI, 1.5 * Math.PI);
  for (const side of [-1, 1]) s.holes.push(new T.Path().absarc(side * 2.2, 0, 1.08, 0, 2 * Math.PI, true));
  return new T.ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: false, curveSegments: 7 }).rotateX(Math.PI / 2).translate(0, 1.7, 0);
}

/** La section, une marche ramenée au-dessus du lien à chaque bout qui en porte un. `ends` : le coin bas et le coin haut du bout de la paroi. */
function relieve(points, ends) {
  const key = (p) => p.toArray().map((v) => Math.round(v * 50)).join(), root = new Map(), find = (a) => { while (root.get(a) !== a) a = root.get(a); return a; };
  for (let i = 0; i < points.length; i += 3) { const ks = [0, 1, 2].map((j) => key(points[i + j])); for (const k of ks) if (!root.has(k)) root.set(k, k); for (const k of ks) root.set(find(k), find(ks[0])); }
  const blocks = new Map();
  for (let i = 0; i < points.length; i += 3) { const k = find(key(points[i])); blocks.set(k, [...(blocks.get(k) || []), ...points.slice(i, i + 3)]); }
  const frames = ends.map(([low, high]) => { const up = V(high[0] - low[0], high[1] - low[1]).normalize(), m = new T.Matrix4().makeBasis(V(up.y, -up.x, 0), V(0, 0, -1), up); return m.setPosition(V(low[0], low[1], -16.5).addScaledVector(up, 1.7)); }); // x le long de la paroi, y vers l'extérieur, z vers le haut
  const out = []; let cut = 0;
  for (const block of blocks.values()) {
    const frame = frames.find((m) => { const inv = m.clone().invert(), b = new T.Box3().setFromPoints(block.map((p) => p.clone().applyMatrix4(inv))); return b.max.y - b.min.y > 6 && b.max.x - b.min.x < 9 && b.min.x < 4.6 && b.max.x > -4.6 && b.min.z < 1.85 && b.max.z > -1.85; });
    if (!frame) { out.push(...block); continue; }
    const inv = frame.clone().invert(), local = block.map((p) => p.clone().applyMatrix4(inv)), b = new T.Box3().setFromPoints(local), ring = [];
    for (const p of local) if (p.y < (b.min.y + b.max.y) / 2 && !ring.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.05)) ring.push(p);
    const mid = ring.reduce((a, p) => a.add(p), V()).divideScalar(ring.length); ring.sort((p, q) => Math.atan2(p.z - mid.z, p.x - mid.x) - Math.atan2(q.z - mid.z, q.x - mid.x));
    const kept = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], a = p.z - 1.95, c = q.z - 1.95; if (a >= 0) kept.push(p); if (a * c < 0) kept.push(p.clone().lerp(q, a / (a - c))); });
    const low = kept.map((p) => V(p.x, b.min.y, p.z).applyMatrix4(frame)), high = kept.map((p) => V(p.x, b.max.y, p.z).applyMatrix4(frame)), n = kept.length;
    cut++;
    kept.forEach((_, i) => { const j = (i + 1) % n; out.push(low[i], high[i], high[j], low[i], high[j], low[j]); if (i > 1) out.push(low[0], low[i - 1], low[i], high[0], high[i], high[i - 1]); });
  }
  return { geometry: new T.BufferGeometry().setFromPoints(out), cut };
}

const START = [[0, 3.6], [0, 9.7]], LAST = [[65.62, -23.58], [69.93, -19.27]];
const sections = { 'catwalk-low': [[[46.46, 22.84], [42.14, 27.16]]], 'catwalk-straight': [START, [[165.4, 3.6], [165.4, 9.7]]], 'catwalk-top-a': [START, LAST], 'catwalk-top-b': [START] };
for (const [name, ends] of Object.entries(sections)) { const { geometry, cut } = relieve(read(name), ends); if (cut) console.log(name, cut, replaceSolids(name, [geometry])); }
for (const name of ['catwalk-link', 'catwalk-link-top']) console.log(name, replaceSolids(name, [plate(name.endsWith('top'))]));
