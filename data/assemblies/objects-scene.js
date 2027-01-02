/* Les petites images carrées : les outils des listes (assets/img/parts) et deux vignettes du sommaire (assets/img/nav).
   Tout est dessiné ici, sauf les pièces du système, prises dans legacy-kit.glb. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { GLTFLoader } from '/vendor/three/addons/GLTFLoader.js';
import { add, mat, steel, dark, black, cutter, tape } from './tools.js';
import { contents } from './founders-content.js';
import { founders } from './founders-parts.js';
import { trainPieces } from '/js/scene.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const parts = await new Promise((ok, no) => new GLTFLoader().load('/models/legacy-kit.glb', ok, undefined, no)).then((gltf) => {
  const by = {};
  gltf.scene.traverse((o) => { if (o.isMesh) { let n = o; while (n && !(n.userData && n.userData.name) && n.parent && n.parent !== gltf.scene) n = n.parent; const name = (n.userData && n.userData.name) || n.name; if (!by[name]) { const g = o.geometry.clone(); o.updateWorldMatrix(true, false); g.applyMatrix4(o.matrixWorld).scale(1000, 1000, 1000); by[name] = g; } } });
  return by;
});

/** Une clé Allen : un six-pans plié à angle droit, chanfreiné aux deux bouts. Le pli à l'origine du grand bras, qui part vers +x. */
function allen(af = 4.6, long = 56, short = 24, bend = 7) {
  const R = af / Math.sqrt(3), points = [];
  const at = (P, t, r) => { const n = V(0, 0, 1), b = t.clone().cross(n); points.push(Array.from({ length: 6 }, (_, i) => { const a = (i * Math.PI) / 3; return P.clone().addScaledVector(n, r * Math.cos(a)).addScaledVector(b, r * Math.sin(a)); })); };
  at(V(long, 0), V(-1), R * 0.72); at(V(long - 0.6, 0), V(-1), R);
  for (let i = 0; i <= 20; i++) { const a = (i / 20) * (Math.PI / 2); at(V(bend - bend * Math.sin(a), bend - bend * Math.cos(a)), V(-Math.cos(a), Math.sin(a)), R); }
  at(V(0, short - 0.6), V(0, 1), R); at(V(0, short), V(0, 1), R * 0.72);
  const pos = [], tri = (a, b, c) => pos.push(...a.toArray(), ...b.toArray(), ...c.toArray());
  for (let i = 0; i + 1 < points.length; i++) for (let k = 0; k < 6; k++) { const [a, b] = [points[i], points[i + 1]], j = (k + 1) % 6; tri(a[k], b[k], a[j]); tri(a[j], b[k], b[j]); }
  for (const [ring, flip] of [[points[0], 0], [points.at(-1), 1]]) for (let k = 1; k < 5; k++) flip ? tri(ring[0], ring[k + 1], ring[k]) : tri(ring[0], ring[k], ring[k + 1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const m = steel.clone(); m.side = THREE.DoubleSide;
  return new THREE.Mesh(g, m);
}

const lie = (m, y = 0) => { const b = new THREE.Box3().setFromObject(m); m.position.y += y - b.min.y; return m; };
const part = (name, material = black) => { if (!parts[name]) throw new Error(`${name} : ${Object.keys(parts).join(' ')}`); return new THREE.Mesh(parts[name], material); };
const put = (m, x, z, turn = [0, 0, 0]) => { const g = new THREE.Group(); m.rotation.set(...turn); g.add(m); g.position.set(x, 0, z); g.updateMatrixWorld(true); return lie(g); };

const SCENES = {
  'tool-allen': { view: [-0.35, 1, 0.75], make: () => [put(allen(), 0, 0, [Math.PI / 2, 0, -0.42])] },
  'tool-blade': { view: [0.1, 1, 0.62], make: () => [put(cutter(), 0, 0, [-Math.PI / 2, 0, 0.95])] },
  'tool-tape': { view: [0.62, 0.62, 1], make: () => [put(tape(), 0, 0)] },
  'nav-parts': { view: [0.35, 0.8, 1], fill: 1.12, make: () => [put(part('joint-b'), 0, 0, [0, 0.35, 0])] },
  'nav-platform': { view: [0.5, 0.95, 1], fill: 1.12, make: () => [put(part('platform-c'), 0, 0, [0, 0.6, 0]), ] },
  'nav-help': { view: [-0.35, 1, 0.75], make: () => { const k = allen(4, 46, 20, 6), s = new THREE.Group(); add(s, new THREE.CylinderGeometry(5.5, 5.5, 6, 64), dark, V(0, 3, 0)); add(s, new THREE.CylinderGeometry(3, 3, 24, 48), dark, V(0, -12, 0)); for (let i = 0; i < 22; i++) add(s, new THREE.TorusGeometry(3, 0.42, 10, 48), dark, V(0, -1.5 - i, 0), [Math.PI / 2, 0, 0]); add(s, new THREE.CylinderGeometry(2.6, 2.6, 0.2, 6), mat(0x0c0d0f), V(0, 6, 0)); return [put(k, 0, 0, [Math.PI / 2, 0, -0.42]), put(s, 26, 24, [0, 0.5, Math.PI / 2])]; } },
};

const unit = await new Promise((ok, no) => new GLTFLoader().load('/models/founders-kit.glb', (g) => { g.scene.scale.setScalar(1000); ok(g.scene); }, undefined, no));
const maveriq = await (await fetch('/scenes/maveriq.json')).json(), pieces = await trainPieces(maveriq, THREE);
/** Le train Maveriq, sur une ligne droite : `grey` pour sa version grise. */
function train(grey) {
  const g = new THREE.Group(), ONE = new THREE.Vector3(1, 1, 1);
  for (const p of maveriq.parts) {
    const t = maveriq.tones[grey && p.tone === 'jaune' ? 'gris' : p.tone], m = new THREE.MeshStandardMaterial({ color: t.color, roughness: t.metal ? 0.38 : t.roughness + 0.1, metalness: t.metal ? 0.6 : 0 });
    for (const [i, a] of p.instances.entries()) {
      const o = new THREE.Mesh(pieces(p.key), m);
      o.matrixAutoUpdate = false; o.castShadow = o.receiveShadow = true;
      o.matrix.makeBasis(V(1, 0, 0), V(0, 0, -1), V(0, 1, 0)).setPosition(maveriq.vehicles[p.of[i]], 0, 0).multiply(new THREE.Matrix4().compose(V(a[0], a[1], a[2]), new THREE.Quaternion(a[3], a[4], a[5], a[6]), ONE));
      g.add(o);
    }
  }
  return g;
}
Object.assign(SCENES, founders(() => unit), {
  'fe-maveriq': { view: [0.62, 0.5, 0.8], white: true, fill: 1.05, make: () => [train()] },
  'fe-maveriq-grey': { view: [0.62, 0.5, 0.8], white: true, fill: 1.05, make: () => [train(true)] },
  'fe-hex-m3': { view: [-0.35, 1, 0.75], white: true, make: () => [put(allen(2.5, 56, 22, 5), 0, 0, [Math.PI / 2, 0, -0.42])] },
  'fe-hex-m2': { view: [-0.35, 1, 0.75], white: true, fill: 0.85, make: () => [put(allen(1.5, 44, 16, 3.5), 0, 0, [Math.PI / 2, 0, -0.42])] },
});
// Le train Legacy à trois et à cinq wagons : les deux wagons en plus sont des wagons du milieu.
const python = (await (await fetch('/scenes/legacy.json')).json()).train, pythonPieces = await trainPieces(python, THREE);
function coaches(extra, z) {
  const g = new THREE.Group(), X = python.vehicles, step = X[2] - X[1], ONE = new THREE.Vector3(1, 1, 1);
  const line = [[0, X[0]], [1, X[1]], [2, X[2]], ...Array.from({ length: extra }, (_, i) => [2, X[2] + step * (i + 1)]), [3, X[3] + step * extra]];
  for (const p of python.parts) {
    const t = python.tones[p.tone], m = new THREE.MeshStandardMaterial({ color: t.color, roughness: t.metal ? 0.38 : t.roughness, metalness: t.metal ? 0.6 : 0 });
    for (const [i, a] of p.instances.entries()) for (const [of, x] of line) if (of === p.of[i]) {
      const o = new THREE.Mesh(pythonPieces(p.key), m); o.matrixAutoUpdate = false;
      o.matrix.makeBasis(V(1, 0, 0), V(0, 0, -1), V(0, 1, 0)).setPosition(x, 0, z).multiply(new THREE.Matrix4().compose(V(a[0], a[1], a[2]), new THREE.Quaternion(a[3], a[4], a[5], a[6]), ONE)); g.add(o);
    }
  }
  g.updateMatrixWorld(true); g.position.y = -new THREE.Box3().setFromObject(g).min.y; // les roues sur le sol
  return g;
}
SCENES['legacy-trains'] = { view: [0.55, 0.5, 0.8], white: true, tint: ['#fbfcfd', '#a8afc2'], ratio: 1.5, fill: 1.08, make: () => [coaches(0, 30), coaches(2, -30)] };
// Le contenu de la boîte Founders, à plat (image large).
const cover = await new THREE.TextureLoader().loadAsync('/img/catalogue/founders-box-cover.webp').then((map) => { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16; return { map, ratio: map.image.width / map.image.height }; });
SCENES['founders-content'] = { view: [0, 1, 0.36], white: true, tint: ['#fbfcfd', '#a8afc2'], ratio: 1.5, fill: 1.24, make: () => contents({ scene: (id) => SCENES[id].make(), train: () => train(), key: (m) => SCENES[`fe-hex-m${m}`].make()[0], cover }) };
window.names = Object.keys(parts);
window.draw = (id, size) => {
  const { view, make, fill = 1, white = false, ratio = 1, tint } = SCENES[id], scene = new THREE.Scene(), all = new THREE.Group();
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 512;
  const shade = g.createLinearGradient(0, 0, 0, 512); shade.addColorStop(0, '#d9dce1'); shade.addColorStop(1, '#c3c6cd'); const sky = tint && g.createLinearGradient(60, 0, 452, 512); if (sky) tint.forEach((k, i) => sky.addColorStop(i, k)); g.fillStyle = sky || (white ? '#ffffff' : shade); g.fillRect(0, 0, 512, 512);
  scene.background = new THREE.CanvasTexture(c); scene.background.colorSpace = THREE.SRGBColorSpace;
  for (const m of make()) all.add(m);
  all.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  scene.add(all, new THREE.HemisphereLight(0xffffff, 0xa3a8b4, 1.9));
  all.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(all), mid = box.getCenter(V()), R = box.getSize(V()).length() / 2;
  const key = new THREE.DirectionalLight(0xffffff, 2.4), fill2 = new THREE.DirectionalLight(0xffffff, 1);
  key.position.copy(mid).add(V(-0.7, 1.5, 0.8).multiplyScalar(R * 3)); key.target.position.copy(mid); fill2.position.set(3, 1.2, 2);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.radius = 6; key.shadow.normalBias = 0.1; key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -R * 2, right: R * 2, top: R * 2, bottom: -R * 2, near: 1, far: R * 8 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.ShadowMaterial({ opacity: 0.26 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(key, key.target, fill2, floor);
  // Le cadrage : les sommets projetés remplissent la case, avec la même marge pour tous.
  const camera = new THREE.PerspectiveCamera(16, ratio, 1, 20000), dir = V(...view).normalize();
  let far = R / Math.sin((8 * Math.PI) / 180), aim = mid.clone();
  for (let turn = 0; turn < 6; turn++) {
    camera.position.copy(aim).addScaledVector(dir, far); camera.lookAt(aim); camera.updateMatrixWorld(true);
    let [x0, x1, y0, y1] = [9, -9, 9, -9]; const p = V();
    all.traverse((o) => { if (!o.isMesh || o.isInstancedMesh) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).project(camera); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } });
    const k = Math.tan((8 * Math.PI) / 180) * far, r = V().setFromMatrixColumn(camera.matrixWorld, 0), u = V().setFromMatrixColumn(camera.matrixWorld, 1);
    aim.addScaledVector(r, ((x0 + x1) / 2) * k * ratio).addScaledVector(u, ((y0 + y1) / 2) * k);
    far *= Math.max(x1 - x0, y1 - y0) / (1.56 * fill);
  }
  camera.position.copy(aim).addScaledVector(dir, far); camera.lookAt(aim);
  renderer.setPixelRatio(1); const tall = Math.round(size / ratio); renderer.setSize(size, tall, false);
  renderer.render(scene, camera);
  if (!white) return renderer.domElement.toDataURL('image/png');
  // Fond blanc : la lumière suit l'œil et se promène un peu, la moyenne des vues donne une ombre douce sous la pièce.
  const gl = renderer.getContext(), raw = new Uint8Array(size * tall * 4), total = new Float32Array(size * tall * 4), right = V().setFromMatrixColumn(camera.matrixWorld, 0), flat = V(dir.x, 0, dir.z).normalize(), N = 72;
  floor.material.opacity = 0.36; key.shadow.radius = 3;
  for (let i = 0; i < N; i++) {
    const a = i * 2.39996, w = 0.6 * Math.sqrt((i + 0.5) / N);
    key.position.copy(mid).addScaledVector(V(0, 2.1, 0).addScaledVector(right, -0.42 + w * Math.cos(a)).addScaledVector(flat, 0.45 + w * Math.sin(a)), R * 2.4);
    renderer.render(scene, camera);
    gl.readPixels(0, 0, size, tall, gl.RGBA, gl.UNSIGNED_BYTE, raw);
    for (let k = 0; k < raw.length; k++) total[k] += raw[k];
  }
  const sum = document.createElement('canvas'), ink = sum.getContext('2d'), out = ink.createImageData(sum.width = size, sum.height = tall);
  for (let y = 0; y < tall; y++) for (let k = 0; k < size * 4; k++) out.data[(tall - 1 - y) * size * 4 + k] = total[y * size * 4 + k] / N + (Math.random() - 0.5) * 0.8; // le grain évite les paliers dans l'ombre
  ink.putImageData(out, 0, 0);
  return sum.toDataURL('image/png');
};
window.ready = Object.keys(SCENES);
