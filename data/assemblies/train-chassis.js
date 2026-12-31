/* Les pièces du châssis du train, une par une. Le modèle du train (assets/models/train-pieces.bin) n'a qu'un bloc fermé
   par châssis ; elles sont redessinées ici d'après les étapes 2 à 5 du montage, aux cotes de ce modèle : mêmes vis, même
   axe de roues, même rotule. Repère d'un véhicule : x devant, y à gauche, z en haut, l'axe des roues en x = 0. */

import * as THREE from '/vendor/three/three.module.min.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
const poly = (points) => new THREE.Shape(points.map(([x, y]) => V2(x, y)));
const ring = (x, y, r) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); return p; };
const disc = (x, y, r, ...holes) => { const s = new THREE.Shape(); s.absarc(x, y, r, 0, Math.PI * 2, false); s.holes.push(...holes); return s; };
const solid = (shape, depth, b) => new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 2, curveSegments: 28 }).translate(0, 0, b);
/** Un volume droit, entre deux hauteurs. */
const rise = (shape, z0, z1, b = 0.12) => solid(shape, z1 - z0, b).translate(0, 0, z0);
/** Un profil vu de côté (x, z), de large ±w. */
const wide = (points, w, b = 0.12, y = 0) => solid(poly(points), 2 * w, b).rotateX(Math.PI / 2).translate(0, w + y, 0);
const box = (x0, x1, y0, y1, z0, z1, b = 0.12) => rise(poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]), z0, z1, b);
const rod = (x0, x1, r, z, r2 = r) => new THREE.CylinderGeometry(r2, r, x1 - x0, 32).rotateZ(-Math.PI / 2).translate((x0 + x1) / 2, 0, z);

export const AXIS = 3.9; // la hauteur de l'attelage
const HOLES = [[11.65, 4.7], [11.65, -4.7], [6.3, 4.7], [6.3, -4.7]];

/** Une mâchoire du clip, ouverte vers l'arrière. */
function jaw(z0, z1) {
  const s = new THREE.Shape(), open = 0.92, cx = -10;
  s.absarc(cx, 0, 3.1, Math.PI - open, -Math.PI + open, true);
  s.absarc(cx, 0, 2.15, -Math.PI + open * 1.12, Math.PI - open * 1.12, false);
  s.closePath();
  return rise(s, z0, z1, 0.1);
}

/** La base : un bac ouvert devant, quatre puits de vis, deux bras, et sa moitié du clip. */
export function base(last) {
  const half = [[3, 2.4], [3, 5], [4.6, 7], [9, 7.35], [14.6, 7.35], [16.6, 5.6], [16.6, 2.3]], out = [];
  for (const k of [1, -1]) {
    const outer = half.map(([x, y]) => [x, k * y]);
    const floor = poly(k > 0 ? outer.slice().reverse() : outer);
    for (const [x, y] of HOLES) if (y * k > 0) floor.holes.push(ring(x, y, 2));
    out.push(rise(floor, 2, 3, 0.08));
    const inner = [[15.7, 2.3], [15.7, 5.2], [14.2, 6.5], [9, 6.5], [5, 6.2], [3.9, 4.6], [3.9, 2.4]].map(([x, y]) => [x, k * y]);
    out.push(rise(poly(k > 0 ? [...outer, ...inner].reverse() : [...outer, ...inner]), 2.1, 7.1, 0.12));
    const cy = 9.8 * k;
    out.push(box(5.9, 8.5, cy - 2.6, cy + 2.6, 2.6, 5.4, 0.35)); // un bras
    out.push(box(6.2, 8.2, 8.2 * k - 1.4, 8.2 * k + 1.4, 4.6, 6.4, 0.3));
  }
  for (const [x, y] of HOLES) {
    out.push(rise(disc(x, y, 2.55, ring(x, y, 2.02)), 1.9, 4.4, 0.06));
    out.push(rise(disc(x, y, 2.35, ring(x, y, 1.1)), 4.35, 7.25, 0.12));
  }
  out.push(box(8, 16.4, -2.3, 2.3, 1.7, 2.35, 0.08)); // le fond du canal
  // Le col passe sous l'axe des roues, puis remonte jusqu'au clip.
  const tail = last ? -4.6 : -7.2;
  out.push(wide([[3.6, 1.15], [-1.8, 1.15], [-2.8, 2.5], [tail, 2.6], [tail, 3.85], [-2, 3.85], [-1.6, 1.8], [3.6, 1.8]], 1.55));
  if (last) out.push(box(-5.4, -4.5, -2.7, 2.7, 2.2, 6.1, 0.15));
  else out.push(jaw(2.6, 3.87));
  return out;
}

/** La pièce du dessus : elle enjambe l'axe des roues et s'enfonce dans le trou carré de la base. */
export function cap(last) {
  const tail = last ? -4.3 : -7.2;
  const out = [
    wide([[3.95, 6.9], [7.5, 6.9], [7.5, 3.4], [8.4, 2.5], [7.2, 2.45], [3.95, 3.6]], 1.7, 0.14),
    wide([[4.2, 7.05], [1.6, 7.05], [-1.9, 7.05], [-2.7, 5.25], [tail, 5.2], [tail, 3.93], [-1.75, 3.93], [-1.62, 5.45], [4.2, 5.45]], 1.55, 0.12),
  ];
  if (!last) out.push(jaw(3.93, 5.2));
  return out;
}

/** La barre d'attelage : un bloc à arête, terminé par une tige lisse ou par une boule. */
export function drawbar(ball) {
  const out = [
    wide([[8.7, 2.5], [21.6, 2.5], [21.6, 5.4], [8.7, 5.4]], 1.85, 0.2),
    wide([[9, 5.3], [19.6, 5.3], [19, 6.9], [9, 6.9]], 1.15, 0.2),
    rod(8.2, 10, 1.6, AXIS),
  ];
  for (const k of [1, -1]) { // la fenêtre, de chaque côté, en avant de la base
    const frame = poly([[17.2, 2.7], [21.2, 2.7], [21.2, 5.7], [17.2, 5.7]]);
    frame.holes.push(new THREE.Path([[18, 3.5], [18, 4.9], [20.4, 4.9], [20.4, 3.5]].map(([x, y]) => V2(x, y))));
    out.push(solid(frame, 0.55, 0.08).rotateX(Math.PI / 2).translate(0, k > 0 ? 2.38 : -1.83, 0));
  }
  if (ball) out.push(rod(21.5, 23.4, 1.35, AXIS), rod(23.2, 27.5, 0.95, AXIS), new THREE.SphereGeometry(2.1, 40, 28).translate(28.5, 0, AXIS));
  else out.push(rod(21.5, 22.3, 1.5, AXIS), rod(22.2, 31.8, 0.98, AXIS));
  return out;
}

/** La moitié d'un volume, au-dessus (`side` = 1) ou au-dessous (−1) de la hauteur `z`. */
export function slice(geometry, z, side) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.attributes.position, n = g.attributes.normal, P = [], N = [];
  const read = (i) => [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)];
  for (let i = 0; i < p.count; i += 3) {
    const tri = [read(i), read(i + 1), read(i + 2)], keep = [];
    tri.forEach((a, k) => {
      const b = tri[(k + 1) % 3], da = (a[2] - z) * side, db = (b[2] - z) * side;
      if (da >= 0) keep.push(a);
      if (da * db < 0) keep.push(a.map((v, j) => v + ((b[j] - v) * da) / (da - db)));
    });
    for (let k = 1; k + 1 < keep.length; k++) for (const q of [keep[0], keep[k], keep[k + 1]]) { P.push(q[0], q[1], q[2]); N.push(q[3], q[4], q[5]); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return out;
}

/** La barre plate d'un ensemble de roues, en deux moitiés ; `k` : 0 la moitié arrière, 1 la moitié avant. */
export function axle(k) {
  const plate = poly([[-6.6, -1.7], [6.6, -1.7], [6.6, 1.7], [-6.6, 1.7]]);
  for (const x of [-3, 3]) plate.holes.push(new THREE.Path([[x - 1.2, -0.55], [x - 1.2, 0.55], [x + 1.2, 0.55], [x + 1.2, -0.55]].map(([p, q]) => V2(p, q))));
  return new THREE.ExtrudeGeometry(plate, { depth: 1.35, bevelEnabled: false }).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)).setPosition(k ? 0.02 : -1.37, 0, 3.6));
}
