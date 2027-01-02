/* La boucle de la vis trop enfoncée (directive ::assembly) :
     screw-jam   lift vu par-dessous, coupé à la hauteur des vis : une M2x5 pousse la paroi contre la chaîne, qui bute ;
                 une M2x4 la remplace, et la chaîne tourne
   Repère : la chaîne descend vers +X, les parois sont en ±Z, le plan de coupe en y = 0. Largeur du passage, épaisseur de la paroi et
   place des vis d'après le segment droit du lift ; la languette est dessinée un peu plus épaisse que dans le modèle. */

import * as THREE from '/vendor/three/three.module.min.js';
import { studio, plastic, body, clip, merge, allenKey } from './chain-scene.js';
import { screw, metals } from './screw-scene.js';
import { V, smooth, ramp, clamp } from './rig.js';

const IN = 3.05, WALL = 4.65, HEAD = 7.35, DEEP = 9, LONG = 75, SEAM = -2.4, PITCH = 6, PIN = 2.85, WIDE = 1.5; // WIDE : demi-largeur de la bosse

function jam(kit) {
  const { scene, camera, look } = studio(kit, { reach: 46 }), ink = plastic(kit.INK.built), face = plastic(0xc3c8d1), [steel, dark, hollow] = metals();
  const add = (geometry, material, parent = scene) => { const m = new THREE.Mesh(geometry, material); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  /** Une paroi coupée en y = 0, de x0 à x1 et de z0 à z1, avec la demi-gorge de la vis en x = 0. Sa tranche est plus claire. */
  const wall = (x0, x1, z0, z1, side, groove) => {
    const s = new THREE.Shape([[x0, -DEEP], [x1, -DEEP], [x1, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
    if (groove) { s.lineTo(1, 0); s.absarc(0, 0, 1, 0, Math.PI, true); }
    s.lineTo(x0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 32 });
    g.translate(0, 0, side > 0 ? z0 : -z1);
    add(g, ink);
    for (const [a, b] of groove ? [[x0, -1], [1, x1]] : [[x0, x1]]) add(new THREE.PlaneGeometry(b - a, z1 - z0).rotateX(-Math.PI / 2).translate((a + b) / 2, 0.01, (side * (z0 + z1)) / 2), face).castShadow = false;
  };
  const SKIN = 0.3; // ce qui reste de paroi devant la pointe d'une M2x4
  for (const side of [-1, 1]) {
    wall(-LONG, SEAM - 0.06, IN, WALL, side); wall(SEAM + 0.06, LONG, IN + SKIN, WALL, side, true); wall(SEAM + 0.06, LONG, IN, IN + SKIN, side);
    wall(-6.1, 2.4, WALL + 0.05, HEAD, side, true);
  }
  add(new THREE.BoxGeometry(2 * LONG, DEEP - 1.45, 2 * IN).translate(0, -(DEEP + 1.45) / 2, 0), ink); // le fond du passage

  // La chaîne, crochets vers nous : c'est le brin qui redescend.
  const chain = new THREE.Group(), link = plastic(0x34373e), COUNT = 32, kinds = [false, true].map((hook) => merge([...body(hook), clip()]));
  for (let i = 0; i < COUNT; i++) add(kinds[i % 5 === 0 ? 1 : 0], link, chain).position.x = PITCH * (i - COUNT / 2);
  chain.position.y = 0.15;
  scene.add(chain);

  // La paroi poussée vers la chaîne : une demi-bosse, coupée elle aussi.
  const dome = new THREE.SphereGeometry(1, 48, 24, 0, 2 * Math.PI, Math.PI / 2, Math.PI / 2), bump = new THREE.Group();
  add(dome, ink, bump);
  add(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).translate(0, 0.008, 0), face, bump).castShadow = false;
  bump.position.z = IN;
  scene.add(bump);

  const stand = (object, side) => { object.rotation.x = (side * Math.PI) / 2; return object; }; // la tête vers l'extérieur
  const away = stand(screw(4, steel, dark, hollow), -1);
  away.position.z = -HEAD;
  scene.add(away);
  const turning = [5, 4].map((long) => { const g = new THREE.Group(); g.add(stand(screw(long, steel, dark, hollow), 1)); scene.add(g); return g; });
  const tool = new THREE.Group(), key = allenKey(steel);
  key.scale.setScalar(0.56); key.rotation.x = -Math.PI / 2; // le petit bras dans la tête, vers l'extérieur
  tool.add(key); scene.add(tool);

  const TRAVEL = 1.6, TURN = (2 * Math.PI) / 1.6, CONTACT = WIDE + 0.9, FREE = PITCH - 2 * CONTACT - 0.1, SPEED = 15;
  const T = { in0: 0.5, in1: 2.1, off: 2.3, free: 2.9, run: 3.2, stop: 5.0, back: 5.3, on: 5.9, out0: 6.0, out1: 8.0, gone: 8.7, come: 8.8, there: 9.6, set: 11.4, leave: 11.6, left: 12.2, go: 12.4, total: 15.8 };
  const pose = (time) => {
    const t = time < 0 || time > T.total ? T.total : time;
    // Combien la vis sort de sa place, et où elle est quand elle quitte le trou.
    const out5 = TRAVEL * (1 - clamp((t - T.in0) / (T.in1 - T.in0))) + 5 * clamp((t - T.out0) / (T.out1 - T.out0)), far5 = smooth((t - T.out1) / (T.gone - T.out1));
    const far4 = 1 - smooth((t - T.come) / (T.there - T.come)), out4 = 4 * (1 - clamp((t - T.there) / (T.set - T.there))), second = t >= T.come;
    turning[0].visible = !second && far5 < 0.999; turning[1].visible = second;
    turning[0].position.set(30 * far5, 0, HEAD + out5 + 16 * far5); turning[1].position.set(30 * far4, 0, HEAD + out4 + 16 * far4);
    turning[0].rotation.z = out5 * TURN; turning[1].rotation.z = out4 * TURN;
    const held = second ? turning[1] : turning[0], clear = 26 * (ramp(t, T.off, T.free) - ramp(t, T.back, T.on) + ramp(t, T.leave, T.left));
    tool.position.copy(held.position).add(V(0.9 * clear, 0, 0.9 + clear)); tool.rotation.z = held.rotation.z + Math.PI / 6;
    tool.visible = clear < 25.9;
    const tip = HEAD + out5 - 5, bulge = second ? 0.1 : Math.max(0.001, t > T.out0 ? 0.1 : 0, IN - Math.max(0, tip) + 0.15);
    bump.scale.set(WIDE, WIDE, bulge);
    // Le moteur force : la chaîne avance jusqu'à la bosse, recule un peu, et recommence. Ensuite elle tourne.
    const u = clamp((t - T.run) / (T.stop - T.run)), push = u > 0 ? Math.abs(Math.cos(Math.PI * 3 * Math.max(0, u - 0.12) / 0.88)) ** 0.5 : 0, first = smooth(u / 0.12), pull = t < T.run ? 0 : u < 0.12 ? first : 0.55 + 0.45 * push;
    const f = Math.max(0, t - T.go), run = SPEED * (f < 0.5 ? f * f : f - 0.25);
    chain.position.x = ((-CONTACT - 0.05 - FREE * (1 - pull) + run) % (5 * PITCH));
    const wide = ramp(t, T.leave, T.go + 0.6), target = V(0, 0, 3.4 - 2.6 * wide);
    look(target.clone().addScaledVector(V(0.1, 1, 0.42).normalize(), 50 + 34 * wide), target);
  };
  return { scene, camera, pose, total: T.total, done: T.stop - 0.2, blur: 8, fps: 20 };
}

export const JAM = { 'screw-jam': jam };
