/* Les outils à avoir sous la main (directive ::assembly) :
     tools-out   huit outils posés un à un sur la table, chacun avec son numéro, dans l'ordre de la liste de « Avant de monter »
   Dessinés à leur taille courante, en millimètres. Le cutter et le mètre viennent de tools.js, la colle d'assets/js/scene.js. */

import * as THREE from '/vendor/three/three.module.min.js';
import { glueBottle } from '/js/scene.js';
import { stage } from './cut-scene.js';
import { V, smooth, ramp } from './rig.js';
import { cutter, tape, plate, add, mat, dark, black, amber } from './tools.js';

const chrome = mat(0xcfd3da, 0.28, 0.35), P2 = (list) => list.map(([x, y]) => new THREE.Vector2(x, y)), lathe = (list, n = 64) => new THREE.LatheGeometry(P2(list), n);

/** Un tournevis d'horloger plat : manche moleté, tête tournante, lame de 1,5 mm. Le long de +x, l'axe à 4 mm du sol. */
export function driver() {
  const g = new THREE.Group(), turn = [0, 0, -Math.PI / 2], at = V(0, 4.1, 0);
  add(g, lathe([[0, -46], [3.2, -46], [4, -45.2], [4, -42.4], [3, -41.6], [2, -41.4], [2, -40.6], [0, -40.6]]), dark, at, turn);
  add(g, lathe([[0, -40.4], [3.1, -40.4], [3.5, -40], [3.5, -28], [3, -27.2], [3, 2], [3.5, 3], [3.5, 8], [2.2, 12], [1.25, 13], [0, 13]]), amber, at, turn);
  for (let i = 0; i < 28; i++) { const a = (i * Math.PI) / 14; for (const [x, l] of [[-34, 11], [5.4, 4.6]]) add(g, new THREE.BoxGeometry(l, 0.5, 0.42), amber, V(x, 4.1 + 3.55 * Math.cos(a), 3.55 * Math.sin(a)), [a, 0, 0]); }
  add(g, new THREE.CylinderGeometry(1.1, 1.1, 30, 32), chrome, V(28, 4.1, 0), turn);
  const tip = new THREE.Shape(P2([[0, -1.1], [6, -0.75], [9, -0.75], [9, 0.75], [6, 0.75], [0, 1.1]])), blade = add(g, new THREE.ExtrudeGeometry(tip, { depth: 2.2, bevelEnabled: false }).translate(0, 0, -1.1), chrome, V(43, 4.1, 0), [-Math.PI / 2, 0, 0]), p = blade.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (1 - (0.82 * Math.min(p.getX(i), 9)) / 9)); // la lame s'affine vers le bout
  blade.geometry.computeVertexNormals();
  return g;
}

/** Des brucelles droites, couchées sur la tranche, la pointe vers +x. */
export function tweezers(gap = 0.2) {
  const g = new THREE.Group(), long = 116, N = 48, half = (u) => gap + 7.2 * Math.sin(Math.PI * Math.min(1, u * 1.02) ** 0.75) ** 0.9 * (1 - u * 0.35), high = (u) => 9 * (1 - smooth((u - 0.5) / 0.48)) + 1.1;
  for (const side of [-1, 1]) {
    const P = [], I = [], T = 1.1;
    for (let i = 0; i <= N; i++) { const u = i / N, x = -long / 2 + u * long, z = side * (half(u) + T / 2), h = high(u), y0 = 5 - h / 2, y1 = 5 + h / 2, t = (T / 2) * (1 - 0.3 * u); P.push(x, y0, z - t, x, y1, z - t, x, y1, z + t, x, y0, z + t); }
    for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + ((k + 1) % 4); I.push(a, b, a + 4, b, b + 4, a + 4); }
    I.push(0, 2, 1, 0, 3, 2, N * 4, N * 4 + 1, N * 4 + 2, N * 4, N * 4 + 2, N * 4 + 3);
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I);
    const flat = b.toNonIndexed(); flat.computeVertexNormals();
    const m = chrome.clone(); m.side = THREE.DoubleSide; add(g, flat, m);
    for (let i = 0; i < 9; i++) add(g, new THREE.BoxGeometry(0.7, 6.5, 0.4), mat(0x9fa4ad, 0.4, 0.3), V(-12 + i * 2, 5, side * (half((long / 2 - 12 + i * 2) / long) + 1.15)));
  }
  add(g, new THREE.BoxGeometry(12, 9.6, 2.6), chrome, V(-long / 2 + 3, 5, 0));
  return g;
}

/** Le grain du papier de verre. */
export function grit() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const x = c.getContext('2d'); let s = 7; const roll = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  x.fillStyle = '#9a6a3f'; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 90000; i++) { const v = roll(); x.fillStyle = v < 0.45 ? 'rgba(62,36,18,.5)' : v < 0.85 ? 'rgba(196,146,98,.5)' : 'rgba(240,214,178,.6)'; x.fillRect(roll() * 1024, roll() * 1024, 2.4, 2.4); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16;
  return map;
}

/** Une feuille de papier de verre, un coin qui rebique et laisse voir le dos. */
function sandpaper() {
  const map = grit();
  const g = new THREE.Group(), sheet = new THREE.PlaneGeometry(92, 70, 60, 46).rotateX(-Math.PI / 2), p = sheet.attributes.position;
  for (let i = 0; i < p.count; i++) { const d = Math.max(0, (p.getX(i) / 46 - p.getZ(i) / 35) / 2 - 0.45) / 0.55; p.setY(i, 0.4 + 13 * d * d); p.setX(i, p.getX(i) - 5 * d * d); p.setZ(i, p.getZ(i) + 5 * d * d); }
  sheet.computeVertexNormals();
  add(g, sheet, new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: 0.95 }));
  add(g, sheet.clone().translate(0, -0.25, 0), new THREE.MeshStandardMaterial({ color: 0xcdb48e, roughness: 0.9, side: THREE.BackSide }));
  return g;
}

/** Un rouleau de ruban isolant noir, couché, le bout décollé. */
function roll() {
  const g = new THREE.Group(), vinyl = mat(0x17181b, 0.32, 0.05);
  add(g, lathe([[20, 0], [32, 0], [32.4, 0.4], [32.4, 18.6], [32, 19], [20, 19], [20, 0]], 128), vinyl);
  add(g, lathe([[18.6, 0], [20, 0], [20, 19], [18.6, 19], [18.6, 0]], 96), mat(0xd9d3c4, 0.8));
  for (let r = 21.4; r < 32; r += 1.5) add(g, new THREE.TorusGeometry(r, 0.13, 6, 128), mat(0x2b2d33, 0.4), V(0, 19, 0), [Math.PI / 2, 0, 0]);
  const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, a = -0.35 + 0.5 * u; pts.push([(32.5 + 9 * u * u) * Math.cos(a), (32.5 + 9 * u * u) * Math.sin(a)]); }
  const P = [], I = []; pts.forEach(([a, b], i) => { P.push(a, 0.2, b, a, 18.8, b); if (i < 24) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
  const flap = new THREE.BufferGeometry(); flap.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); flap.setIndex(I); flap.computeVertexNormals();
  const m = vinyl.clone(); m.side = THREE.DoubleSide; add(g, flap, m);
  return g;
}

/** Un sèche-cheveux couché sur le côté : corps, embout plat, grille arrière, poignée et ses deux curseurs. La sortie vers -x. */
export function dryer() {
  const g = new THREE.Group(), shell = mat(0x2a2c33, 0.42, 0.05), H = 40, turn = [0, 0, Math.PI / 2]; // l'axe du corps à 40 mm du sol
  add(g, lathe([[0, -62], [22, -62], ...new THREE.SplineCurve(P2([[24, -62], [31, -58.5], [36.5, -50], [39.3, -36], [39.5, -20], [37.4, 4], [32.4, 34], [27, 58]])).getPoints(60).map((q) => [q.x, q.y]), [27, 64], [24, 64], [24, 50], [0, 50]], 128), shell, V(0, H, 0), turn);
  add(g, lathe([[27.3, 54], [28.4, 54], [28.4, 60], [27.3, 60]], 96), amber, V(0, H, 0), turn);
  const nozzle = lathe([[27.6, 62], [27.6, 70], [26, 92], [24, 92], [25, 70], [25, 62]], 96), p = nozzle.attributes.position; // l'embout, aplati vers la sortie
  for (let i = 0; i < p.count; i++) { const u = smooth((p.getY(i) - 68) / 24); p.setX(i, p.getX(i) * (1 - 0.68 * u)); p.setZ(i, p.getZ(i) * (1 + 0.28 * u)); }
  nozzle.computeVertexNormals();
  const n = mat(0x1a1b1f, 0.45); n.side = THREE.DoubleSide; add(g, nozzle, n, V(0, H, 0), turn);
  for (let r = 4; r < 26; r += 4) add(g, new THREE.TorusGeometry(r, 0.7, 8, 64), mat(0x55585f, 0.5), V(62.2, H, 0), [0, Math.PI / 2, 0]);
  const grip = new THREE.Group(); grip.position.set(20, H, 30); grip.rotation.y = -0.16; g.add(grip);
  const s = new THREE.Shape(); s.absellipse(0, 0, 17, 13.5, 0, 2 * Math.PI);
  add(grip, new THREE.ExtrudeGeometry(s, { depth: 96, bevelEnabled: true, bevelSize: 3, bevelThickness: 4, bevelSegments: 6, curveSegments: 48 }), shell);
  for (const [z, m] of [[30, amber], [48, chrome]]) { add(grip, new THREE.BoxGeometry(9, 1.5, 15), black, V(0, 16.3, z)); add(grip, new THREE.BoxGeometry(6, 3, 6), m, V(0, 17.2, z + 2)); }
  add(grip, new THREE.CylinderGeometry(4.5, 5.5, 14, 32), black, V(0, 0, 106), [Math.PI / 2, 0, 0]);
  const cord = new THREE.CatmullRomCurve3([V(0, 0, 110), V(-2, -16, 124), V(2, -H + 3, 142), V(26, -H + 3, 156), V(64, -H + 3, 150), V(130, -H + 3, 132), V(330, -H + 3, 150)]);
  add(grip, new THREE.TubeGeometry(cord, 120, 2.8, 16), black);
  return g;
}

function out(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 420 }), { scene, camera, look } = set;
  camera.far = 6000; camera.updateProjectionMatrix();
  const flat = (o, lift) => { const g = new THREE.Group(); o.rotation.x = -Math.PI / 2; o.position.y = lift; g.add(o); return g; }, stood = (o) => { const g = new THREE.Group(); g.add(o); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); o.position.y -= b.min.y; return g; };
  const reel = tape(40); reel.reel(34);
  const glue = stood((() => { const b = new THREE.Group(); const o = glueBottle(THREE); o.rotation.x = -Math.PI / 2; b.add(o); return b; })());
  // [outil, x, z, tour, avant du numéro]
  const ROWS = [[flat(cutter(), 3.5), -196, -66, 0.18, 24], [stood(reel), -62, -70, 0.3, 36], [driver(), 62, -62, 0.16, 20], [tweezers(), -196, 48, 0.1, 26], [glue, -78, 58, 0.35, 20], [sandpaper(), 6, 44, -0.12, 52], [roll(), 108, 44, 0, 50], [dryer(), 224, -42, 0, 0]];
  const list = ROWS.map(([o, x, z, spin, front], i) => {
    const g = new THREE.Group(); g.add(o); o.rotation.y += spin; g.position.set(x, 0, z); scene.add(g);
    const c = document.createElement('canvas'); c.width = c.height = 160;
    const d = c.getContext('2d'); d.font = '700 118px "Instrument Sans", "Segoe UI", Arial, sans-serif'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillStyle = '#17181b'; d.fillText(String(i + 1), 80, 88);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16;
    const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), label = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), m);
    label.rotation.x = -Math.PI / 2; label.position.set(i === 7 ? 190 : x, 0.3, i === 7 ? 62 : z + front); scene.add(label);
    return { g, m, from: 0.4 + i * 0.75 };
  });
  const c = V(16, 8, 4), dir = V(0.02, 1, 0.92).normalize(), last = list[7].from + 0.9;
  const pose = (time) => {
    const t = time < 0 ? last + 2 : time;
    for (const q of list) { const u = ramp(t, q.from, q.from + 0.7); q.g.visible = t > q.from; q.g.position.y = 130 * (1 - u); q.m.opacity = ramp(t, q.from + 0.55, q.from + 0.85); }
    look(c.clone().addScaledVector(dir, 1500), c);
  };
  return { scene, camera, pose, total: last + 3.2, done: last, blur: 8, fps: 20 };
}

export const TOOLS = { 'tools-out': out };
