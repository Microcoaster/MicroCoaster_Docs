/* Remplace le maillage d'une pièce dans assets/models/legacy-kit.glb. Points en millimètres (P), normales (N), triangles (I).
   Écrire deux fois la même pièce donne le même fichier. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from '../../assets/vendor/three/three.module.min.js';

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../assets/models/legacy-kit.glb');

export function replaceMesh(name, P, N, I) {
  const b = fs.readFileSync(file);
  const jsonLength = b.readUInt32LE(12);
  const doc = JSON.parse(b.subarray(20, 20 + jsonLength));
  let bin = b.subarray(20 + jsonLength + 8);

  const primitive = doc.meshes[doc.nodes.find((node) => node.name === name).mesh].primitives[0];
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
}

/** Des volumes three.js posés les uns dans les autres, en un seul maillage { P, N, I } : les faces douces sont lissées, les arêtes restent vives. */
export function weld(solids, CREASE = 0.8) { // cosinus : en dessous, l'arête reste vive
  const P = [], N = [], I = [];
  for (const raw of solids) {
    const p = (raw.index ? raw.toNonIndexed() : raw).attributes.position, tris = [], around = new Map(), seen = new Map();
    for (let i = 0; i < p.count; i += 3) {
      const v = [0, 1, 2].map((k) => new T.Vector3().fromBufferAttribute(p, i + k));
      const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])); // sa longueur pèse la surface
      if (n.length() < 1e-9) continue;
      const face = { v, n, u: n.clone().normalize(), keys: v.map((q) => q.toArray().map((c) => (c + 0).toFixed(3)).join()) };
      tris.push(face);
      for (const key of face.keys) around.set(key, [...(around.get(key) || []), face]);
    }
    for (const face of tris) face.v.forEach((q, k) => {
      const n = new T.Vector3();
      for (const other of around.get(face.keys[k])) if (other.u.dot(face.u) > CREASE) n.add(other.n);
      n.normalize();
      const key = `${face.keys[k]} ${n.toArray().map((c) => c.toFixed(2)).join()}`;
      if (!seen.has(key)) { seen.set(key, P.length); P.push(q.toArray()); N.push(n.toArray()); }
      I.push(seen.get(key));
    });
  }
  return { P, N, I };
}

/** Remplace une pièce par ces volumes. */
export function replaceSolids(name, solids) {
  const { P, N, I } = weld(solids);
  replaceMesh(name, P, N, I);
  return { vertices: P.length, triangles: I.length / 3 };
}
