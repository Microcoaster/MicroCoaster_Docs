/* Le train de la Founders Edition (Maveriq), dessiné d'après ses vues officielles : assets/models/maveriq.bin et data/scenes/maveriq.json.
   Un véhicule par essieu : +X vers l'avant, +Y à gauche, +Z vers le haut, origine au milieu des deux rails, à l'aplomb de l'essieu.
   Un wagon : la caisse avec ses dossiers et ses arceaux, d'un seul tenant ; l'insert des assises ; le châssis et ses deux porte-roues.
   Même format que assets/models/train-pieces.bin (voir trainPieces dans assets/js/scene.js). Cotes en millimètres.
   Usage : node data/scenes/maveriq.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from '../../assets/vendor/three/three.module.min.js';
import { weld } from './glb.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const V = (x, y, z) => new T.Vector3(x, y, z), v2 = (list) => list.map(([a, b]) => new T.Vector2(a, b));

/* ---------- Les volumes ---------- */
/** Un profil [x, z] tiré de y0 à y1, arêtes cassées de `b`. */
const side = (profile, y0, y1, b = 0.25) => new T.ExtrudeGeometry(new T.Shape(v2(profile)), { depth: y1 - y0 - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, b).rotateX(Math.PI / 2).translate(0, y1, 0);
/** Un contour [x, y] tiré de z0 à z1. */
const flat = (outline, z0, z1, b = 0.25) => new T.ExtrudeGeometry(new T.Shape(v2(outline)), { depth: z1 - z0 - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, z0 + b);
/** Un contour [y, z] tiré de x0 à x1. */
const face = (outline, x0, x1, b = 0.25) => new T.ExtrudeGeometry(new T.Shape(v2(outline)), { depth: x1 - x0 - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 2, curveSegments: 8 }).applyMatrix4(new T.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0))).translate(x0 + b, 0, 0);
const box = (x0, x1, y0, y1, z0, z1, b = 0.25) => flat([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1, b);
const rod = (points, r, tension = 'centripetal') => new T.TubeGeometry(new T.CatmullRomCurve3(points, false, tension), points.length * 7, r, 10, false);
const pole = (a, b, r, r2 = r) => { const d = b.clone().sub(a); return new T.CylinderGeometry(r2, r, d.length(), 24).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate(...a.clone().add(b).multiplyScalar(0.5).toArray()); };
const both = (make) => [make(1), make(-1)];
const mirror = (g, axis) => { const s = [1, 1, 1]; s[axis] = -1; const o = (g.index ? g.toNonIndexed() : g.clone()).scale(...s), p = o.attributes.position; for (let i = 0; i < p.count; i += 3) { const a = V().fromBufferAttribute(p, i + 1), b = V().fromBufferAttribute(p, i + 2); p.setXYZ(i + 1, b.x, b.y, b.z); p.setXYZ(i + 2, a.x, a.y, a.z); } return o; };
const loft = (loops) => { // des contours du même nombre de points, reliés l'un à l'autre, fermés aux deux bouts
  const at = [], tri = (...p) => p.forEach((q) => at.push(...q)), n = loops[0].length, mid = (l) => [0, 1, 2].map((k) => l.reduce((s, q) => s + q[k], 0) / n);
  for (let k = 0; k + 1 < loops.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, [a, b, c, d] = [loops[k][i], loops[k][j], loops[k + 1][j], loops[k + 1][i]]; tri(a, b, c); tri(a, c, d); }
  const [low, high] = [loops[0], loops[loops.length - 1]], [ml, mh] = [mid(low), mid(high)];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(ml, low[j], low[i]); tri(mh, high[i], high[j]); }
  return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3));
};

/* ---------- Les sièges : deux rangs de deux, le second un peu plus haut ---------- */
const SEATS = [[9.3, 0], [-3.1, 1.5]].flatMap(([x, z]) => [[x, 5.9, z], [x, -5.9, z]]);
const set = (list) => SEATS.flatMap(([x, y, z]) => list().map((g) => g.translate(x, y, z)));

/* La caisse : un rebord, deux flancs qui rentrent vers le bas, une façade basse un peu bombée. */
const shell = () => {
  const rim = [[22.2, -11.2], [22.2, 11.2], [20.8, 12], [-5.2, 12], [-6.3, 10.6], [-6.3, -10.6], [-5.2, -12], [20.8, -12]];
  const list = [flat(rim, 9.25, 10.15, 0.2)];
  list.push(...both((s) => loft([[[7.4, 9.6 * s, 4], [20.6, 9.6 * s, 4], [20.6, 10.5 * s, 4], [7.4, 10.5 * s, 4]], [[6, 10.4 * s, 9.5], [22, 10.4 * s, 9.5], [22, 11.6 * s, 9.5], [6, 11.6 * s, 9.5]]].map((l) => (s > 0 ? l : l.slice().reverse())))));
  const frameOf = [[[6.3, 9.3], [21.7, 9.3]], [[21.7, 9.3], [20.2, 4.3]], [[20.2, 4.3], [7.8, 4.3]], [[7.8, 4.3], [6.3, 9.3]]], wall = (z) => 10.5 + ((z - 4) / 5.5) * 1.1; // le panneau est en retrait dans son cadre
  list.push(...both((s) => frameOf.map(([a, b]) => pole(V(a[0], s * (wall(a[1]) - 0.05), a[1]), V(b[0], s * (wall(b[1]) - 0.05), b[1]), 0.42))).flat());
  list.push(...both((s) => frameOf.map(([a]) => new T.SphereGeometry(0.42, 12, 8).translate(a[0], s * (wall(a[1]) - 0.05), a[1]))).flat());
  list.push(...both((s) => side([[-5.8, 10], [21.4, 10], [21.4, 11.25], [-5.8, 11.25]], s > 0 ? 10.7 : -11.6, s > 0 ? 11.6 : -10.7, 0.2))); // le rebord relevé
  const arch = Array.from({ length: 17 }, (_, i) => { const y = 11.3 - (22.6 * i) / 16; return [y, 14.3 - 1.7 * (y / 11.3) ** 2]; });
  list.push(face([[-11.3, 9.4], ...arch.slice().reverse(), [11.3, 9.4]].map(([y, z]) => [y, z]), 21, 22.3, 0.2));
  list.push(face([[-9.7, 4.2], [-10.6, 9.6], [10.6, 9.6], [9.7, 4.2]].reverse(), 20.9, 22, 0.2));
  list.push(...both((s) => side([[21.6, 10.2], [21.6, 12.7], [20.4, 12.2], [18, 11.1], [17.4, 10.2]], s > 0 ? 10.5 : -11.3, s > 0 ? 11.3 : -10.5, 0.2)));
  list.push(side([[-5.7, 10], [2.6, 10], [0.9, 11.65], [-5.7, 11.65]], -10.4, 10.4, 0.2)); // la marche du second rang
  return list;
};
/* Un dossier : une coque étroite, un appuie-tête rond, et son arceau qui descend de chaque côté et se referme devant. */
const back = () => {
  const spine = [[0.5, 10], [0.5, 17.3], [1.4, 18.9], [1.9, 20.4], [1.5, 21.8], [0.1, 22.6], [-1.6, 22.3], [-2.6, 21.1], [-2.8, 19.5], [-2.35, 17.6], [-2.2, 10]];
  const loop = [V(-0.4, 2.1, 21.3), V(1.6, 2.75, 21.6), V(3.9, 3, 20.5), V(5.7, 3, 18), V(6.6, 2.95, 15.1), V(6.6, 2.6, 13.1), V(6.7, 1.5, 12.45), V(6.8, 0, 12.35)], whole = loop.concat(loop.slice(0, -1).reverse().map((p) => V(p.x, -p.y, p.z)));
  return [side(spine, -2.2, 2.2, 0.55), rod(whole, 0.46), rod([V(6.5, 2.9, 14.6), V(6.1, 1.6, 15), V(6, 0, 15.05), V(6.1, -1.6, 15), V(6.5, -2.9, 14.6)], 0.4), ...both((s) => pole(V(0.2, 1.8 * s, 21.2), V(0.2, 2.75 * s, 21.2), 0.8))];
};
/* L'assise, dans l'autre matière : le dossier rembourré aux épaules, le coussin et ses deux creux pour les jambes. */
const pad = () => {
  const cut = [[1.1, 21], [1.55, 20.2], [1.45, 18.7], [1.75, 17.4], [2.15, 15.6], [1.95, 13.6], [2.3, 11.2]], outline = [...cut, ...cut.slice().reverse().map(([y, z]) => [-y, z])].reverse();
  const roll = (y) => side([[0.6, 10.1], [7.2, 10.1], [7.5, 11.1], [6.9, 11.75], [5.2, 11.2], [3.2, 11.25], [1.9, 12.2], [0.6, 13.2]], y - 0.95, y + 0.95, 0.35);
  return [face(outline, 0.3, 1.75, 0.5), roll(1.35), roll(-1.35), side([[0.6, 10.1], [6.9, 10.1], [6.9, 12], [6.2, 12.5], [5.6, 11.6], [0.6, 11.6]], -0.5, 0.5, 0.2)];
};

/* ---------- Le roulement : six galets d'acier par essieu ---------- */
const ROAD = { r: 3.75, half: 1.3, y: 9, z: 5.25 }, EDGE = { r: 2.85, half: 1.2, y: 13.4, z: 0 }, UNDER = { r: 2.7, half: 1.3, y: 9, z: -4.25 };
const ring = ({ r, half }) => new T.LatheGeometry(v2([[r * 0.62, half - 0.25], [r * 0.64, half], [r - 0.25, half], [r, half - 0.25], [r, 0.25 - half], [r - 0.25, -half], [r * 0.64, -half], [r * 0.62, 0.25 - half], [r * 0.62, half - 0.25]].reverse()), 48).rotateX(Math.PI / 2);
const core = ({ r, half }) => new T.LatheGeometry(v2([[0, half + 0.35], [r * 0.3, half + 0.35], [r * 0.34, half + 0.1], [r * 0.34, half - 0.35], [r * 0.64, half - 0.35], [r * 0.64, 0.35 - half], [r * 0.34, 0.35 - half], [r * 0.34, -half - 0.1], [r * 0.3, -half - 0.35], [0, -half - 0.35]].reverse()), 32).rotateX(Math.PI / 2);

/* Un porte-roues, côté gauche : un pilier devant les galets, trois pattes qui tiennent leurs axes, une équerre vers le châssis. */
const carrier = () => [
  side([[1.6, 8.9], [5, 8.9], [5.7, 7.4], [5.3, 3.6], [5.9, 1.4], [5.9, -4.6], [4.6, -6.5], [1.4, -6.5], [1.7, -2.4], [3.5, -1], [3.5, 2], [1.5, 3.4]], 11.15, 13.3, 0.3),
  side([[-1.9, 4], [-1.9, 6.4], [0.2, 8.9], [4, 8.9], [4, 3]], 10.75, 12.1, 0.3), // la joue du galet porteur
  flat([[-1.9, 10.9], [4.4, 10.9], [4.4, 14.4], [1.4, 15.5], [-1.2, 15.3], [-2.3, 13.6]], 1.75, 2.85, 0.25), // au-dessus du galet latéral
  side([[-1.6, 2.7], [3.8, 2.7], [1.6, 6], [0.2, 6]], 12, 13, 0.25),
  flat([[-1.9, 11.2], [4.6, 11.2], [4.6, 14.2], [1.2, 15.2], [-1.4, 14.9], [-2.2, 13.4]], -2.75, -1.75, 0.25), // en dessous
  side([[-2, -2.2], [4.5, -2.2], [4.5, -6.3], [0.6, -6.5], [-1.5, -5.7]], 10.75, 12, 0.3), // la joue du galet du dessous
  box(1.2, 5, 5.5, 11.6, 7.7, 9, 0.3), // l'équerre, au-dessus du rail
];
const axles = () => [pole(V(0, 9, EDGE.z - 3.4).setY(EDGE.y), V(0, EDGE.y, EDGE.z + 3.6), 0.62), pole(V(0, 6.6, ROAD.z), V(0, 12.6, ROAD.z), 0.75), pole(V(0, 7.2, UNDER.z), V(0, 12.5, UNDER.z), 0.7)];
const wheels = (list) => list.concat(list.map((g) => mirror(g, 1)));

const DRAW = 4.2, BALL = 33.2, HOOK = -5.3;
const plateOf = [[19.5, -5.2], [19.5, 5.2], [14.5, 8.6], [4.6, 9], [4.6, 6.8], [-5, 6.8], [-5, -6.8], [4.6, -6.8], [4.6, -9], [14.5, -8.6]];
const chassis = () => [
  flat(plateOf, 7.6, 9.2, 0.25),
  side([[18, 7.8], [5.5, 7.8], [-4, 7.8], [-4, 2.4], [1, 1.5], [6, 2.9], [17, 4.3]], -3.4, 3.4, 0.35),
  ...wheels(carrier()),
];
const socket = () => [new T.SphereGeometry(2.5, 28, 18).translate(HOOK, 0, DRAW), box(-5.6, -3.2, -2.6, 2.6, 1.9, 7.6, 0.3)];
const bar = () => [pole(V(15, 0, DRAW), V(24, 0, DRAW), 1.45, 1.25), pole(V(24, 0, DRAW), V(BALL, 0, DRAW), 1.05), new T.SphereGeometry(1.75, 28, 18).translate(BALL, 0, DRAW)];

/* ---------- Le nez et son essieu ---------- */
const nose = () => {
  const loop = (pts) => [...pts, ...pts.slice().reverse().map(([x, y, z]) => [x, -y, z])].reverse();
  return [loft([
    loop([[-9, 11, 7.5], [-1.2, 10.9, 7.5], [5.2, 5.7, 7.9]]),
    loop([[-9.2, 11.7, 9.1], [-1, 11.6, 9.1], [6, 6.2, 8.9]]),
    loop([[-9.2, 11.5, 9.9], [-1.1, 11.3, 9.7], [5.8, 6, 9.4]]),
    loop([[-9.2, 10.2, 12.9], [-1.9, 9.6, 11.9], [4.4, 5.2, 10.2]]),
    loop([[-9.1, 8.6, 13.5], [-2.2, 7.6, 12.3], [3.7, 3.9, 10.6]]),
  ])];
};
const front = () => [
  ...wheels(carrier().map((g) => mirror(g, 0))),
  box(-5.2, 3.4, -7, 7, 6.4, 8.6, 0.3), side([[3.2, 8], [3.2, 4.6], [1.4, 2.2], [-9, 2.2], [-12.5, 3], [-12.5, 6.4], [-5, 8]], -3.6, 3.6, 0.35),
];
const neck = () => [pole(V(14, 0, DRAW), V(19.5, 0, DRAW), 1.9), pole(V(19.5, 0, DRAW), V(21, 0, DRAW), 1.5)];
const tail = () => [box(-9.2, -4.6, -2.4, 2.4, 7.7, 8.9, 0.25), box(-9.6, -8.5, -2.9, 2.9, 7.1, 9.7, 0.25)];

/* ---------- Écrire ---------- */
const pieces = {
  caisse: [...shell(), ...set(back)], assise: set(pad), chassis: chassis(), rotule: socket(), timon: bar(), nez: nose(), essieu: front(), attache: neck(), queue: tail(),
  axes: wheels(axles()), porteur: [ring(ROAD)], porteur_moyeu: [core(ROAD)], lateral: [ring(EDGE)], lateral_moyeu: [core(EDGE)], dessous: [ring(UNDER)], dessous_moyeu: [core(UNDER)],
};
const index = { niveaux: { net: {} } }, blocks = [];
let size = 0;
const put = (array) => { const b = Buffer.from(array.buffer, array.byteOffset, array.byteLength), pad4 = Buffer.alloc((4 - (b.length % 4)) % 4), at = size; blocks.push(b, pad4); size += b.length + pad4.length; return at; };
for (const [key, list] of Object.entries(pieces)) {
  const { P, N, I } = weld(list, key === 'nez' ? 0.995 : 0.8), low = [0, 1, 2].map((k) => Math.min(...P.map((p) => p[k]))), high = [0, 1, 2].map((k) => Math.max(...P.map((p) => p[k]))), big = P.length > 65535;
  index.niveaux.net[key] = {
    n: P.length, t: I.length, ...(big && { gros: 1 }), boite: [...low, ...high].map((x) => Math.round(x * 1e4) / 1e4),
    p: put(new Uint16Array(P.flatMap((p) => p.map((x, k) => Math.round(((x - low[k]) / (high[k] - low[k])) * 65535))))), N: put(new Int8Array(N.flatMap((n) => n.map((x) => Math.round(x * 127))))), ix: put(new (big ? Uint32Array : Uint16Array)(I)),
  };
}
let head = Buffer.from(JSON.stringify(index));
head = Buffer.concat([head, Buffer.alloc((4 - (head.length % 4)) % 4, 0x20)]);
const start = Buffer.alloc(12);
start.write('MCTRAIN1', 0, 'latin1');
start.writeUInt32LE(head.length, 8);
fs.writeFileSync(path.join(root, 'assets/models/maveriq.bin'), Buffer.concat([start, head, ...blocks]));

const still = [0, 0, 0, 0, 0, 0, 1], cars = [1, 2, 3, 4], all = [0, ...cars], q = Math.SQRT1_2;
const at = (key, tone, of) => ({ key, tone, of, instances: of.map(() => still) });
// Un galet est dessiné l'axe debout (+Z) ; les porteurs et ceux du dessous tournent sur un axe en travers.
const roll = (key, tone, w, lie) => ({ key, tone, of: all.flatMap((i) => [i, i]), instances: all.flatMap(() => [1, -1].map((s) => [0, s * w.y, w.z, ...(lie ? [q, 0, 0, q] : [0, 0, 0, 1])])) });
const train = {
  model: '/models/maveriq.bin', detail: 'net', fine: [],
  tones: { jaune: { color: '#efb52c', roughness: 0.4, metal: 0 }, gris: { color: '#7b838d', roughness: 0.5, metal: 0 }, acier: { color: '#d3d5d8', roughness: 0.25, metal: 1 }, moyeu: { color: '#8f9296', roughness: 0.4, metal: 1 } },
  head: 100, vehicles: [0, -30.8, -69.3, -107.8, -146.3], coupling: { ball: BALL, hook: HOOK, z: DRAW },
  parts: [at('caisse', 'jaune', cars), at('nez', 'jaune', [0]), at('assise', 'gris', cars), at('chassis', 'gris', cars), at('essieu', 'gris', [0]), at('attache', 'gris', [1]), at('rotule', 'gris', [1, 2, 3]), at('timon', 'gris', [2, 3, 4]), at('queue', 'gris', [4]), at('axes', 'moyeu', all),
    roll('porteur', 'acier', ROAD, 1), roll('porteur_moyeu', 'moyeu', ROAD, 1), roll('lateral', 'acier', EDGE), roll('lateral_moyeu', 'moyeu', EDGE), roll('dessous', 'acier', UNDER, 1), roll('dessous_moyeu', 'moyeu', UNDER, 1)],
};
fs.writeFileSync(path.join(root, 'data/scenes/maveriq.json'), `${JSON.stringify(train)}\n`);
console.log(Object.entries(index.niveaux.net).map(([k, d]) => `${k} ${d.t / 3}`).join(', '), `${Math.round(size / 1024)} Ko`);
