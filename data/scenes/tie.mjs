/* Redessine la traverse (Track-A) dans assets/models/legacy-kit.glb : une pince ouverte vers le bas qui se clipse sur la
   spine, deux branches qui montent vers les rails, une barre ronde au milieu de la fenêtre, un tenon rond au bout de
   chaque bras. La voie court le long de x ; origine au milieu des deux rails. Cotes en millimètres.
   Usage : node data/scenes/tie.mjs   (réécrire deux fois donne le même fichier) */
import * as T from '../../assets/vendor/three/three.module.min.js';
import { replaceMesh } from './glb.mjs';

const HALF = 1.35;                                   // demi-épaisseur, le long de la voie
const SPINE = { y: -10.8, r: 2.0 };                  // la spine, dans la pince
const MOUTH = (57 * Math.PI) / 180;                  // demi-ouverture de la pince, comptée depuis le bas
const RAIL = 9, PIN = { r: 0.9, half: 1.75 };        // le tenon qui entre dans le rail
const { sin, cos } = Math;

/* Le contour vu de face : [écart au milieu, hauteur]. On dessine la moitié droite, l'autre est son reflet. */
const half = new T.Shape();
half.moveTo(0, -2.35);
half.lineTo(2.3, -2.35);
half.bezierCurveTo(3.7, -2.2, 5.0, 0.35, 7.1, 0.62);  // le dessus du bras
half.quadraticCurveTo(8.0, 0.72, 8.6, 0.42);
half.lineTo(8.6, -0.5);
half.quadraticCurveTo(7.2, -0.75, 6.5, -1.35);        // le dessous du bras
half.quadraticCurveTo(5.6, -2.1, 5.15, -3.3);
half.lineTo(2.72, -11.3);                             // le flanc
half.quadraticCurveTo(2.5, -11.95, SPINE.r * sin(MOUTH) + 0.08, SPINE.y - SPINE.r * cos(MOUTH) - 0.12); // la pointe du bec
const jaw = 16;
for (let i = 0; i <= jaw; i++) { const a = -Math.PI / 2 + MOUTH + ((Math.PI - MOUTH) * i) / jaw; half.lineTo(SPINE.r * cos(a), SPINE.y + SPINE.r * sin(a)); }
const right = half.getPoints(7).filter((p, i, all) => !i || p.distanceTo(all[i - 1]) > 0.02);
const outline = [...right, ...right.slice(1, -1).reverse().map((p) => new T.Vector2(-p.x, p.y))];

/* La fenêtre : un trapèze aux coins arrondis, dont le bas suit la pince. */
const arch = SPINE.r + 1.25, win = new T.Path();
win.moveTo(0, -4.05);
win.lineTo(3.0, -4.05);
win.quadraticCurveTo(3.75, -4.05, 3.55, -4.75);
win.lineTo(2.72, -7.55);
win.quadraticCurveTo(2.55, -8.1, 2.0, SPINE.y + Math.sqrt(arch ** 2 - 4));
const w = win.getPoints(5);
for (let i = 1; i <= 5; i++) { const x = 2 - (2 * i) / 5; w.push(new T.Vector2(x, SPINE.y + Math.sqrt(arch ** 2 - x * x))); }
const window_ = [...w, ...w.slice(1, -1).reverse().map((p) => new T.Vector2(-p.x, p.y))];

const shape = new T.Shape(outline);
shape.holes.push(new T.Path(window_));
// Extrudé le long de z, puis tourné : l'épaisseur passe sur x, l'écart sur z.
const body = new T.ExtrudeGeometry(shape, { depth: 2 * HALF, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -HALF).rotateY(Math.PI / 2);
const strut = new T.CylinderGeometry(0.72, 0.72, 4, 10, 1, true).translate(0, -5.9, 0);
const pins = [-1, 1].map((s) => new T.CylinderGeometry(PIN.r, PIN.r, 2 * PIN.half, 12).rotateZ(Math.PI / 2).translate(0, 0, s * RAIL));

const P = [], N = [], I = [];
const CREASE = 0.8; // cosinus : en dessous, l'arête reste vive
for (const raw of [body, strut, ...pins]) {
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
replaceMesh('tie', P, N, I);
console.log(`tie : ${P.length} sommets, ${I.length / 3} triangles`);
