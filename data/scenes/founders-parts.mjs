/* Les pièces de la voie, des supports et de la base Founders (data/assemblies/founders-parts.js), dans un seul fichier pour la vue 3D
   et les boucles d'un circuit : assets/models/founders-parts.glb. Chaque pièce porte le nom et le repère de la pièce Legacy qui tient le
   même rôle dans legacy-kit.glb : une scène se monte donc avec l'un ou l'autre fichier. Cotes en mètres.
   Un second fichier, assets/models/founders-circuit.glb, y ajoute le lift : son bloc, ses segments, sa pince et sa chaîne, pour un circuit entier.
   Usage : node data/scenes/founders-parts.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
registerHooks({ resolve: (name, context, next) => (/^\/(vendor|js)\//.test(name) ? { url: pathToFileURL(path.join(root, 'assets', name)).href, format: 'module', shortCircuit: true } : next(name, context)) });
const T = await import('/vendor/three/three.module.min.js'), { weld } = await import('./glb.mjs'), { lighten } = await import('./lighten.mjs'), { FE } = await import('../assemblies/founders-parts.js');
const PI = Math.PI, { at, group } = FE, bar = (k) => () => FE.tube(k), turned = (o) => at(o, 0, 0, 0, 0, PI, 0);
// Le coude : chez Legacy, l'origine est à 7,5 mm du boulon et le boulon suit X ; ici à 14,85 mm et le long de Z.
const elbow = (o) => { const n = at(FE.nut(), 0, 14.85, 3.2, PI / 2, 0.35, 0); n.name = 'metal'; return at(at(group(o, n), 0, -7.35, 0), 0, 0, 0, 0, -PI / 2, 0); }; // avec son écrou, au fond du logement

const PARTS = {
  'platform-a': () => FE.platform('a'), 'platform-b': () => FE.platform('b'), 'platform-c': () => FE.platform('c'), 'platform-d': () => turned(FE.endPiece(true)), 'platform-e': () => turned(FE.endPiece(false)),
  'foot-a': () => turned(FE.foot(37.3)), 'foot-b': () => turned(FE.foot(53)), 'foot-c': () => turned(FE.foot(78.4)), 'foot-d': () => turned(FE.foot(119.5)),
  'base-hex': () => FE.fundament(), 'support-a': bar(22.6), 'support-b': bar(36.2), 'support-c': bar(58.1), 'support-d': bar(94.3), 'support-e': bar(152.8),
  'joint-a': () => elbow(FE.jointA()), 'joint-b': () => FE.jointB(), 'joint-c': () => FE.jointC(),
  'hub-b': () => FE.hub(false), 'hub-c': () => FE.hub(true), 'tie-mount': () => FE.mount(), tie: () => FE.tie(),
};

// Ce qui fait un circuit en plus : le lift. Le bloc motorisé vient de founders-kit.glb (founders-unit.mjs).
const { GLTFLoader } = await import('/vendor/three/addons/GLTFLoader.js'), raw = fs.readFileSync(path.join(root, 'assets/models/founders-kit.glb'));
const unit = await new Promise((done, fail) => new GLTFLoader().parse(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), '', (g) => done(g.scene.children[0]), fail));
const LIFT = {
  'lift-unit-1': () => { const o = unit.clone(true); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1000); o.traverse((n) => { if (n.isMesh && /metal/i.test(n.material.name)) n.name = 'metal'; }); return o; },
  'lift-b': () => FE.segB(), 'lift-c': () => FE.segC(), 'lift-d': () => FE.segD(), 'lift-top': () => FE.liftTop(), 'joint-e': () => FE.jointE(), 'screw-m2': () => FE.screw(1, 4, 1.9, 2),
  'chain-link-dog': () => FE.chainLink(true), 'chain-link': () => FE.chainLink(false), 'brake-run': () => FE.brakeRun(true), 'catwalk-brake': () => FE.walkway(), 'catwalk-bracket': () => FE.walkBracket(),
};

const GAP = { tie: 0.06, 'base-hex': 0.06, 'tie-mount': 0.06 }; // ce que la réduction peut déplacer, en mm

function write(PARTS, file) {
const doc = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [{ name: 'plastic', pbrMetallicRoughness: { baseColorFactor: [0.022, 0.024, 0.028, 1], metallicFactor: 0, roughnessFactor: 0.62 } }, { name: 'metal', pbrMetallicRoughness: { baseColorFactor: [0.55, 0.56, 0.58, 1], metallicFactor: 0.9, roughnessFactor: 0.35 } }], accessors: [], bufferViews: [], buffers: [] };
const blocks = []; let size = 0;
const put = (array, count, type, componentType, target, more = {}) => { const b = Buffer.from(array.buffer), pad = (4 - (b.length % 4)) % 4; doc.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: b.length, target }); blocks.push(b, Buffer.alloc(pad)); size += b.length + pad; doc.accessors.push({ bufferView: doc.bufferViews.length - 1, componentType, count, type, ...more }); return doc.accessors.length - 1; };
for (const [name, make] of Object.entries(PARTS)) {
  const o = group(make()), kinds = [[], []], primitives = [], boxes = [];
  o.updateMatrixWorld(true);
  o.traverse((n) => {
    if (!n.isMesh) return;
    let steel = false; for (let p = n; p; p = p.parent) steel ||= p.name === 'metal';
    kinds[steel ? 1 : 0].push(lighten(n.geometry.clone().applyMatrix4(n.matrixWorld), GAP[name] || 0.04));
  });
  let count = 0;
  kinds.forEach((list, material) => {
    if (!list.length) return;
    const { P, N, I } = weld(list), m = P.map((p) => p.map((v) => Math.fround(v / 1000))), box = [Math.min, Math.max].map((f) => [0, 1, 2].map((a) => m.reduce((b, p) => f(b, p[a]), m[0][a]))), big = P.length > 65535;
    primitives.push({ attributes: { POSITION: put(new Float32Array(m.flat()), P.length, 'VEC3', 5126, 34962, { min: box[0], max: box[1] }), NORMAL: put(new Float32Array(N.flat()), P.length, 'VEC3', 5126, 34962) }, indices: put(big ? new Uint32Array(I) : new Uint16Array(I), I.length, 'SCALAR', big ? 5125 : 5123, 34963), material });
    count += I.length / 3; boxes.push(box);
  });
  doc.nodes.push({ name, mesh: doc.meshes.length }); doc.scenes[0].nodes.push(doc.nodes.length - 1);
  doc.meshes.push({ name, primitives });
  console.log(name.padEnd(12), String(count).padStart(7), 'triangles', boxes[0].map((b) => b.map((v) => (v * 1000).toFixed(1)).join(' ')).join('  |  '));
}
doc.buffers.push({ byteLength: size });
let json = Buffer.from(JSON.stringify(doc));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const start = Buffer.alloc(20), next = Buffer.alloc(8);
start.writeUInt32LE(0x46546c67, 0); start.writeUInt32LE(2, 4); start.writeUInt32LE(28 + json.length + size, 8); start.writeUInt32LE(json.length, 12); start.writeUInt32LE(0x4e4f534a, 16);
next.writeUInt32LE(size, 0); next.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(path.join(root, 'assets/models', file), Buffer.concat([start, json, next, ...blocks]));
console.log(file, Math.round(size / 1024), 'ko');
}
write(PARTS, 'founders-parts.glb');
write({ ...PARTS, ...LIFT }, 'founders-circuit.glb');
