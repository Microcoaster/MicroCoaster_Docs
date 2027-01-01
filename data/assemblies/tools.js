/* Les outils des animations et des vignettes (objects-scene.js) : le même cutter et le même mètre ruban partout.
   La colle est dans assets/js/scene.js (glueBottle), la clé Allen dans wrench.js. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u)), smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };
export const mat = (color, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
export const steel = mat(0xb9bdc4, 0.3, 0.55), dark = mat(0x22242a, 0.5), black = mat(0x17181b, 0.55, 0.05), amber = mat(0xe08a2e, 0.5);

export const add = (group, geometry, material, at, turn) => { const m = new THREE.Mesh(geometry, material); if (at) m.position.copy(at); if (turn) m.rotation.set(...turn); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
/** Un profil extrudé à arêtes adoucies, centré dans son épaisseur. */
export const plate = (shape, depth, soft = 0.3) => new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * soft, bevelThickness: soft, bevelSize: soft, bevelSegments: 4, curveSegments: 32 }).translate(0, 0, soft - depth / 2);
const round = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2).lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };

/** Un cutter à lame sécable, couché à plat, la pointe vers +x. */
export function cutter() {
  const g = new THREE.Group(), body = round(78, 15, 5.5);
  add(g, plate(body, 7, 1.6), dark, V(-20, 0, 0));
  add(g, plate(round(52, 6.4, 3.2), 1, 0.2), black, V(-12, 0, 3.4));
  add(g, plate(round(12, 7.4, 2), 3.6, 0.8), amber, V(6, 0, 4.4));
  for (let i = -2; i <= 2; i++) add(g, new THREE.BoxGeometry(0.7, 6, 1), black, V(6 + i * 1.9, 0, 6));
  const blade = new THREE.Shape([V(0, -4.5), V(34, -4.5), V(40.5, 4.5), V(0, 4.5)].map((p) => new THREE.Vector2(p.x, p.y)));
  add(g, plate(blade, 0.7, 0.12), mat(0xd6d9df, 0.32, 0.2), V(17, 0, 0.6));
  for (const x of [25, 32.5, 40]) { const m = add(g, new THREE.BoxGeometry(0.22, 10.6, 0.1), mat(0x6f747d, 0.6), V(x + 3, 0, 0.99)); m.rotation.z = -Math.atan2(6.5, 9); }
  return g;
}

/** Le cutter tenu comme à la main, en travers d'un tube. `side` : du côté de la main ; `up` : le haut ; `lean` : sa pente ; `eye` : d'où l'on regarde, le curseur de ce côté.
    Rend la pose au temps `f`, compté depuis la coupe : il arrive, la lame traverse le tube en `P` en reculant vers la main, et repart. */
export function slicer(scene, { side, up, eye, radius, lean = 0.75, far = 120, hover = 13 }) {
  const knife = cutter(), hand = side.clone().multiplyScalar(Math.cos(lean)).addScaledVector(up, Math.sin(lean)), x = hand.clone().negate(), y = side.clone().multiplyScalar(Math.sin(lean)).addScaledVector(up, -Math.cos(lean)), z = x.clone().cross(y);
  if (z.dot(eye) < 0) knife.children.forEach((m) => { m.scale.z *= -1; m.position.z *= -1; }); // le curseur passe sur l'autre face
  const face = z.dot(eye) < 0 ? -0.6 : 0.6;
  knife.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  scene.add(knife);
  return (f, P) => {
    knife.visible = f > -1.65 && f < 1.25;
    const press = smooth((f + 0.9) / 1.02), off = 1 - smooth((f + 1.65) / 0.8) + 1.4 * smooth((f - 0.3) / 0.95), edge = 45 + 11.8 * press;
    knife.position.copy(P).addScaledVector(up, hover * (1 - press) - (radius + 0.25) * press + radius * (1 - press)).addScaledVector(hand, far * off).addScaledVector(x, -edge).addScaledVector(y, -4.5).addScaledVector(z, -face);
  };
}

/** Un mètre ruban debout : un boîtier, son rond, et le ruban gradué qui sort vers +x. `reel(l)` : la longueur sortie, le crochet ne bouge pas par rapport au ruban. */
export function tape(most = 62, out = most) {
  const g = new THREE.Group(), D = 30, s = new THREE.Shape();
  s.moveTo(-28, -28).lineTo(30, -28).lineTo(30, 2).absarc(0, 0, 30, 0.07, Math.PI * 0.86, false).lineTo(-32, -20).quadraticCurveTo(-32, -28, -28, -28);
  add(g, plate(s, D, 3.5), dark);
  add(g, new THREE.CylinderGeometry(21, 21, D + 1.4, 72), amber, V(0, 0, 0), [Math.PI / 2, 0, 0]);
  add(g, new THREE.CylinderGeometry(15.5, 15.5, D + 2.2, 72), dark, V(0, 0, 0), [Math.PI / 2, 0, 0]);
  const c = document.createElement('canvas'), x = c.getContext('2d'), px = Math.min(30, 16000 / most);
  c.width = most * px; c.height = 18 * px;
  x.fillStyle = '#f2c230'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#1b1c20'; x.textAlign = 'center'; x.font = `700 ${Math.round(6.3 * px)}px "Instrument Sans", Arial, sans-serif`;
  for (let i = 0; i < most; i++) { const h = (i % 10 === 0 ? 7.7 : i % 5 === 0 ? 5.5 : 3.5) * px; x.fillRect(c.width - (i + 0.12) * px, 0, 0.24 * px, h); x.fillRect(c.width - (i + 0.12) * px, c.height - h * 0.45, 0.24 * px, h * 0.45); }
  for (let i = 1; i * 10 < most; i++) x.fillText(String(i), c.width - i * 10 * px, 13.2 * px);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16;
  const ribbon = new THREE.PlaneGeometry(1, 18, 1, 12); // creux, comme un vrai ruban
  const p = ribbon.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (p.getY(i) / 9) ** 2 * 2.2); ribbon.computeVertexNormals();
  const band = add(g, ribbon, new THREE.MeshStandardMaterial({ map, roughness: 0.5, side: THREE.DoubleSide }), V(0, -25, 0), [-Math.PI / 2, 0, 0]), hook = add(g, new THREE.BoxGeometry(1.2, 9, 20), steel, V(0, -27, 0));
  g.reel = (l) => { band.scale.x = l; band.position.x = 27 + l / 2; hook.position.x = 27 + l; map.repeat.x = l / most; map.offset.x = 1 - l / most; };
  g.reel(out);
  return g;
}
