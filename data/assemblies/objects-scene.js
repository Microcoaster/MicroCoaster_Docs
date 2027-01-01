/* Les petites images carrées : les outils des listes (assets/img/parts) et deux vignettes du sommaire (assets/img/nav).
   Tout est dessiné ici, sauf les pièces du système, prises dans legacy-kit.glb. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { GLTFLoader } from '/vendor/three/addons/GLTFLoader.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mat = (color, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const steel = mat(0xb9bdc4, 0.3, 0.55), dark = mat(0x22242a, 0.5), black = mat(0x17181b, 0.55, 0.05), amber = mat(0xe08a2e, 0.5), pale = mat(0xe6e8ec, 0.5);

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const parts = await new Promise((ok, no) => new GLTFLoader().load('/models/legacy-kit.glb', ok, undefined, no)).then((gltf) => {
  const by = {};
  gltf.scene.traverse((o) => { if (o.isMesh) { let n = o; while (n && !(n.userData && n.userData.name) && n.parent && n.parent !== gltf.scene) n = n.parent; const name = (n.userData && n.userData.name) || n.name; if (!by[name]) { const g = o.geometry.clone(); o.updateWorldMatrix(true, false); g.applyMatrix4(o.matrixWorld).scale(1000, 1000, 1000); by[name] = g; } } });
  return by;
});

const add = (group, geometry, material, at, turn) => { const m = new THREE.Mesh(geometry, material); if (at) m.position.copy(at); if (turn) m.rotation.set(...turn); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
/** Un profil extrudé à arêtes adoucies, centré dans son épaisseur. */
const plate = (shape, depth, soft = 0.3) => new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * soft, bevelThickness: soft, bevelSize: soft, bevelSegments: 4, curveSegments: 32 }).translate(0, 0, soft - depth / 2);
const round = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2).lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };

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

/** Un cutter à lame sécable, couché à plat, la pointe vers +x. */
function cutter() {
  const g = new THREE.Group(), body = round(78, 15, 5.5);
  add(g, plate(body, 7, 1.6), dark, V(-20, 0, 0));
  add(g, plate(round(52, 6.4, 3.2), 1, 0.2), black, V(-12, 0, 3.4));
  add(g, plate(round(12, 7.4, 2), 3.6, 0.8), amber, V(6, 0, 4.4));
  for (let i = -2; i <= 2; i++) add(g, new THREE.BoxGeometry(0.7, 6, 1), black, V(6 + i * 1.9, 0, 6));
  const blade = new THREE.Shape([V(0, -4.5), V(34, -4.5), V(40.5, 4.5), V(0, 4.5)].map((p) => new THREE.Vector2(p.x, p.y)));
  add(g, plate(blade, 0.7, 0.12), steel, V(17, 0, 0.6));
  add(g, new THREE.BoxGeometry(0.1, 0.1, 0.1), steel);
  for (const x of [25, 32.5, 40]) { const m = add(g, new THREE.BoxGeometry(0.22, 10.6, 0.1), mat(0x6f747d, 0.6), V(x + 3, 0, 0.99)); m.rotation.z = -Math.atan2(6.5, 9); }
  return g;
}

/** Un mètre ruban debout : un boîtier, son rond, et le ruban gradué qui sort vers +x. */
function tape() {
  const g = new THREE.Group(), D = 30, s = new THREE.Shape();
  s.moveTo(-28, -28).lineTo(30, -28).lineTo(30, 2).absarc(0, 0, 30, 0.07, Math.PI * 0.86, false).lineTo(-32, -20).quadraticCurveTo(-32, -28, -28, -28);
  add(g, plate(s, D, 3.5), dark);
  add(g, new THREE.CylinderGeometry(21, 21, D + 1.4, 72), amber, V(0, 0, 0), [Math.PI / 2, 0, 0]);
  add(g, new THREE.CylinderGeometry(15.5, 15.5, D + 2.2, 72), dark, V(0, 0, 0), [Math.PI / 2, 0, 0]);
  const c = document.createElement('canvas'), x = c.getContext('2d'), L = 62;
  c.width = 1860; c.height = 540;
  x.fillStyle = '#f2c230'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#1b1c20'; x.textAlign = 'center'; x.font = '700 190px "Instrument Sans", Arial, sans-serif';
  const px = c.width / L;
  for (let i = 0; i < L; i++) { const h = i % 10 === 0 ? 230 : i % 5 === 0 ? 165 : 105; x.fillRect(c.width - i * px - 4, 0, 7, h); x.fillRect(c.width - i * px - 4, c.height - h * 0.45, 7, h * 0.45); }
  for (let i = 1; i < 6; i++) x.fillText(String(i), c.width - i * 10 * px, 395);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16;
  const ribbon = new THREE.PlaneGeometry(L, 18, 1, 12); // creux, comme un vrai ruban
  const p = ribbon.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (p.getY(i) / 9) ** 2 * 2.2); ribbon.computeVertexNormals();
  const yellow = new THREE.MeshStandardMaterial({ map, roughness: 0.5, side: THREE.DoubleSide });
  add(g, ribbon, yellow, V(30 + L / 2 - 3, -25, 0), [-Math.PI / 2, 0, 0]);
  add(g, new THREE.BoxGeometry(1.2, 9, 20), steel, V(30 + L - 3, -27, 0));
  return g;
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

window.names = Object.keys(parts);
window.draw = (id, size) => {
  const { view, make, fill = 1 } = SCENES[id], scene = new THREE.Scene(), all = new THREE.Group();
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 512;
  const shade = g.createLinearGradient(0, 0, 0, 512); shade.addColorStop(0, '#d9dce1'); shade.addColorStop(1, '#c3c6cd'); g.fillStyle = shade; g.fillRect(0, 0, 512, 512);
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
  const camera = new THREE.PerspectiveCamera(16, 1, 1, 6000), dir = V(...view).normalize();
  let far = R / Math.sin((8 * Math.PI) / 180), aim = mid.clone();
  for (let turn = 0; turn < 6; turn++) {
    camera.position.copy(aim).addScaledVector(dir, far); camera.lookAt(aim); camera.updateMatrixWorld(true);
    let [x0, x1, y0, y1] = [9, -9, 9, -9]; const p = V();
    all.traverse((o) => { if (!o.isMesh) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).project(camera); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } });
    const k = Math.tan((8 * Math.PI) / 180) * far, r = V().setFromMatrixColumn(camera.matrixWorld, 0), u = V().setFromMatrixColumn(camera.matrixWorld, 1);
    aim.addScaledVector(r, ((x0 + x1) / 2) * k).addScaledVector(u, ((y0 + y1) / 2) * k);
    far *= Math.max(x1 - x0, y1 - y0) / (1.56 * fill);
  }
  camera.position.copy(aim).addScaledVector(dir, far); camera.lookAt(aim);
  renderer.setPixelRatio(1); renderer.setSize(size, size, false);
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/png');
};
window.ready = Object.keys(SCENES);
