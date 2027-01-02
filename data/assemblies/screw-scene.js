/* La boucle du tri des vis (directive ::assembly) :
     screw-sort   des M2x4 et des M2x5 mélangées : posées sur la tête, côte à côte, la M2x5 dépasse ; puis chacune va avec les siennes
   Cotes : tête de 3,7 × 1,9 mm, tige de 2 mm, longue de 4 ou 5 mm, pas de 0,4 mm. Aucune vis n'en touche une autre. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, smooth, ramp } from './rig.js';

const R = 1.85, TALL = 1.9, r = 1, PITCH = 0.4, KEY = 1.5, EACH = 9, STEP = 5.2, NEAR = 2.9; // NEAR : du milieu de la table à la première colonne

const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

/** Des arêtes vives entre deux bandes d'une pièce tournée, un rond lisse tout autour. */
function crisp(lathe) {
  const g = lathe.toNonIndexed(), at = g.attributes.position, n = g.attributes.normal, a = V(), b = V(), c = V();
  for (let f = 0; f < at.count; f += 3) {
    a.fromBufferAttribute(at, f); b.fromBufferAttribute(at, f + 1); c.fromBufferAttribute(at, f + 2);
    const u = b.clone().sub(a).cross(c.clone().sub(a)); if (u.lengthSq() < 1e-14) continue; u.normalize();
    const flat = Math.hypot(u.x, u.z);
    [a, b, c].forEach((p, i) => { const d = Math.hypot(p.x, p.z), s = Math.sign(u.x * p.x + u.z * p.z) || 1; if (d > 1e-4) n.setXYZ(f + i, (s * flat * p.x) / d, u.y, (s * flat * p.z) / d); else n.setXYZ(f + i, 0, Math.sign(u.y), 0); });
  }
  return g;
}

/** Une vis : le dessous de la tête en y = 0, la tige vers -y. */
export function screw(long, steel, dark, hollow) {
  const g = new THREE.Group(), add = (geometry, m) => { const o = new THREE.Mesh(geometry, m); o.castShadow = o.receiveShadow = true; g.add(o); };
  const edge = 0.16, turn = (points, m) => { const o = new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 64); add(crisp(o), m); };
  const ring = new THREE.Shape().absarc(0, 0, R - edge, 0, 2 * Math.PI), corner = (i) => [(KEY / Math.sqrt(3)) * Math.cos((-i * Math.PI) / 3), (KEY / Math.sqrt(3)) * Math.sin((-i * Math.PI) / 3)], hex = new THREE.Path();
  for (let i = 0; i < 6; i++) hex[i ? 'lineTo' : 'moveTo'](...corner(i));
  hex.closePath(); ring.holes.push(hex);
  add(new THREE.ShapeGeometry(ring, 32).rotateX(-Math.PI / 2).translate(0, TALL, 0), steel); // le dessus, percé à six pans
  const wall = []; for (let i = 0; i < 6; i++) { const [a, b] = corner(i), [c, d] = corner(i + 1); wall.push(V(a, TALL, b), V(a, 0.9, b), V(c, 0.9, d), V(a, TALL, b), V(c, 0.9, d), V(c, TALL, d), V(0, 0.9, 0), V(a, 0.9, b), V(c, 0.9, d)); }
  const well = new THREE.BufferGeometry().setFromPoints(wall); well.computeVertexNormals(); add(well, hollow);
  turn([[0.6, 0], [R - 0.06, 0], [R, 0.06], [R, TALL - edge], [R - 0.05, TALL - 0.05], [R - edge, TALL]], steel);
  const points = [[0, -long], [r - 0.25, -long], [r - 0.2, -long + 0.06]]; // le filet, creux et crêtes
  for (let y = -long + 0.22; y < -0.12; y += PITCH) points.push([r, y], [r, y + 0.05], [r - 0.17, y + PITCH / 2], [r - 0.17, y + PITCH / 2 + 0.04]);
  points.push([r - 0.1, 0]);
  turn(points.map(([x, y]) => [x, Math.min(0, y)]), dark);
  return g;
}

/** Les teintes d'une vis : la tête, la tige, le creux de la clé. */
export const metals = () => [
  new THREE.MeshStandardMaterial({ color: 0xced3da, roughness: 0.3, metalness: 0.2, shadowSide: THREE.DoubleSide, side: THREE.DoubleSide }),
  new THREE.MeshStandardMaterial({ color: 0xa9afb8, roughness: 0.36, metalness: 0.25, shadowSide: THREE.DoubleSide, side: THREE.DoubleSide }),
  new THREE.MeshStandardMaterial({ color: 0x5b6069, roughness: 0.6, side: THREE.DoubleSide }),
];

function sort(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 48 }), { scene, camera, look } = set, roll = dice(29);
  const [steel, dark, hollow] = metals();
  const list = [];
  for (let i = 0; i < EACH; i++) for (const long of [4, 5]) {
    const col = i % 3, row = Math.floor(i / 3), side = long === 4 ? -1 : 1;
    list.push({ long, i, to: V(side * (NEAR + col * STEP), TALL, 12 - row * STEP), object: screw(long, steel, dark, hollow) });
  }
  // Mélangées : couchées, chacune à un endroit libre, derrière la place où on les range.
  const laid = [], gap = (a, b) => { let best = 1e9; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const f = (o, k) => [o.x + o.c * (TALL - k * (TALL + o.long) / 8), o.z + o.s * (TALL - k * (TALL + o.long) / 8)], p = f(a, i), q = f(b, j); best = Math.min(best, Math.hypot(p[0] - q[0], p[1] - q[1])); } return best; };
  for (const q of list) {
    for (let n = 0; n < 30000; n++) {
      const a = roll() * 2 * Math.PI, p = { x: (roll() - 0.5) * 48, z: -23 + (roll() - 0.5) * 26, c: Math.cos(a), s: Math.sin(a), long: q.long };
      if (laid.some((o) => gap(o, p) < 2 * R + 0.7)) continue;
      laid.push(p); q.from = p; break;
    }
    if (!q.from) throw new Error('pas de place');
    const lean = Math.asin((R - r) / q.long), axis = V(q.from.c * Math.cos(lean), Math.sin(lean), q.from.s * Math.cos(lean)); // couchée sur la tête et sur la pointe
    q.lie = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), axis).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), roll() * 6));
    q.at0 = V(q.from.x, R * Math.cos(lean), q.from.z);
    q.stand = new THREE.Quaternion().setFromAxisAngle(V(-q.from.s, 0, q.from.c), 0).multiply(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(0, -1, 0))); // debout sur la tête
    scene.add(q.object);
  }
  // D'abord une de chaque, côte à côte ; puis les autres, dans le désordre.
  const first = [list.find((q) => q.long === 4), list.find((q) => q.long === 5)], rest = list.filter((q) => !first.includes(q)).map((q) => ({ q, k: roll() })).sort((a, b) => a.k - b.k).map((o) => o.q), slot = { 4: 1, 5: 1 };
  const homes = { 4: list.filter((q) => q.long === 4).map((q) => q.to), 5: list.filter((q) => q.long === 5).map((q) => q.to) };
  first[0].t = 0.9; first[1].t = 1.7;
  const MOVE = 1, GO = 5.2, EVERY = 0.3;
  rest.forEach((q, i) => { q.to = homes[q.long][slot[q.long]++]; q.t = GO + i * EVERY; });
  const DONE = GO + (rest.length - 1) * EVERY + MOVE;
  const labels = [[4, 'M2x4'], [5, 'M2x5']].map(([long, text]) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 160;
    const d = c.getContext('2d'); d.font = '700 128px "Instrument Sans", "Segoe UI", Arial, sans-serif'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillStyle = '#17181b'; d.fillText(text, 256, 88);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16;
    const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), plane = new THREE.Mesh(new THREE.PlaneGeometry(8, 2.5), m);
    plane.rotation.x = -Math.PI / 2; scene.add(plane);
    return { m, plane, side: long === 4 ? -1 : 1 };
  });
  const pose = (t) => {
    for (const q of list) {
      const u = (t - q.t) / MOVE, go = smooth((u - 0.24) / 0.56), up = smooth(u / 0.4) - smooth((u - 0.6) / 0.4);
      q.object.position.copy(q.at0).lerp(q.to, go).add(V(0, 13 * up, 0));
      q.object.quaternion.copy(q.lie).slerp(q.stand, smooth((u - 0.2) / 0.5));
    }
    const close = ramp(t, 1.5, 3) - ramp(t, GO - 0.5, GO + 1), end = ramp(t, DONE - 1.4, DONE + 0.4);
    for (const l of labels) { const wide = ramp(t, GO - 0.4, GO + 0.9); l.m.opacity = ramp(t, 2.7, 3.1); l.plane.scale.setScalar(0.46 + 0.54 * wide); const lift = 1 - wide, tilt = 0.95 * lift, half = 1.25 * l.plane.scale.y; l.plane.rotation.x = -Math.PI / 2 + tilt; l.plane.position.set(l.side * (NEAR + STEP * wide), 0.05 + half * Math.sin(tilt), 15.9 + 0.6 * wide); }
    const wide = [V(0, 1, -9), V(0.1, 0.95, 1).normalize(), 185], pair = [V(0, 3.4, 12), V(0.05, 0.42, 1).normalize(), 62], rows = [V(0, 1.5, 8), V(0.05, 0.42, 1).normalize(), 112];
    const mix = (k) => { const a = wide[k], b = pair[k], c = rows[k]; return a.clone ? a.clone().multiplyScalar(1 - close).addScaledVector(b, close).lerp(c, end) : (a * (1 - close) + b * close) * (1 - end) + c * end; };
    const at = mix(0);
    look(at.clone().addScaledVector(mix(1).normalize(), mix(2)), at);
  };
  return { scene, camera, pose, total: DONE + 3, done: DONE + 1, blur: 8, fps: 20 };
}

export const SCREW = { 'screw-sort': sort };
