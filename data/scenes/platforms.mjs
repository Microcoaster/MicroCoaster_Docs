/* Redessine les plateformes (Platform-A à E) et les pieds (Feet-A à D) dans assets/models/legacy-kit.glb.
   Encoches et languettes en queue d'aronde, collerettes autour des trous, flèches en creux aux deux bouts, rebords
   chanfreinés, bras des pieds en gouttière. Les points d'accroche ne bougent pas : œil, disque, trous, fentes, languettes.
   Dessiné à plat, x vers le disque, y sur le côté, z vers le haut ; le modèle a la hauteur sur y. Cotes en millimètres.
   Usage : node data/scenes/platforms.mjs   (réécrire deux fois donne le même fichier) */
import * as T from '../../assets/vendor/three/three.module.min.js';
import { replaceSolids } from './glb.mjs';

const { PI, sin, cos, asin, atan2, hypot, max } = Math;

const HALF = 17.6, H = 9.9, CH = 1.1;               // demi-largeur, hauteur, chanfrein du dessus
const Z_UNDER = 7.0;                                // sous le bout du disque, la place de l'œil de la plateforme suivante
const LAP = 0.3;                                    // le bas du corps monte un peu dans le haut : pas de fente entre les deux
const Z_DIP = 9.45, Z_FLOOR = 1.4;                  // le fond des creux du dessus, le fond des trous
const END = { r: 21.3, x: 23 };                     // l'arrondi des bouts, tangent au flanc à 23 mm de l'œil et du disque
const R = { eye: 12.9, under: 15.7, neck: 8.7, hole: 6.2 };
const SLOT = 13.6;                                  // le fond d'une fente, depuis le milieu

/* La queue d'aronde : demi-largeur à la distance u du fond de la fente. */
const dovetail = (u) => 2.5 + max(0, 3.6 - u) * 0.36;
const slotProfile = (flank) => [[dovetail(flank - 0.1 - SLOT) + 0.1, flank], [dovetail(flank - 0.1 - SLOT), flank - 0.1], [dovetail(0.4), SLOT + 0.4], [dovetail(0.4) - 0.35, SLOT]];
const MOUTH = slotProfile(HALF - CH)[0][0] + 0.1;

const arc = (cx, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + r * cos(a), r * sin(a)]; });
const mirror = (l) => l.map(([x, y]) => [x, -y]).reverse();
const circle = (x, r, n = 48) => arc(x, r, 0, 2 * PI, n).slice(0, -1);

/** Le demi-bout côté +y : du flanc jusqu'au cercle de rayon `rc` autour de l'œil (sens -1) ou du disque (sens 1).
    `inset` rentre le contour ; `from` est l'écart en x où il commence, depuis le point de tangence. */
function end(cx, sens, inset, rc, from = 0, n = 18) {
  const ax = cx - sens * END.x, ay = HALF - END.r, r = END.r - inset, a0 = asin(from / r);
  let a = a0, b = PI / 2;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (hypot(ax + sens * r * sin(m) - cx, ay + r * cos(m)) > rc) a = m; else b = m; }
  return Array.from({ length: n + 1 }, (_, i) => { const t = a0 + ((a - a0) * i) / n; return [ax + sens * r * sin(t), ay + r * cos(t)]; });
}
/** L'arc qui relie p à q autour de cx, en passant par le côté du corps. */
function around(cx, sens, p, q, n = 28) {
  const turn = (v) => { const a = atan2(v[1], v[0] - cx); return sens > 0 && a < 0 ? a + 2 * PI : a; };
  return arc(cx, hypot(p[0] - cx, p[1]), turn(p), turn(q), n).slice(1, -1);
}

const trace = (F, l) => { const f = new F(); l.forEach((p, i) => (i ? f.lineTo(...p) : f.moveTo(...p))); f.closePath(); return f; };
const slab = (l, z0, z1, holes = []) => { const s = trace(T.Shape, l); s.holes = holes.map((h) => trace(T.Path, h)); return new T.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0); };
const lathe = (x, profile, a0 = 0, a = 2 * PI) => new T.LatheGeometry(profile.map((p) => new T.Vector2(...p)), Math.round((56 * a) / (2 * PI)), a0, a).rotateX(PI / 2).translate(x, 0, 0);
function chamfer(low, high, z0, z1) {
  const v = low.flatMap((p, i) => { const j = (i + 1) % low.length, a = [...p, z0], b = [...low[j], z0], c = [...high[j], z1], d = [...high[i], z1]; return [a, b, c, a, c, d].flat(); });
  return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3));
}

const eyeRing = (x) => lathe(x, [[12.4, 0.3], [12.7, 0], [15.2, 0], [15.5, 0.3], [15.5, 4.7], [13.5, 6.9], [12.7, 6.9], [12.4, 6.6], [12.4, 0.3]]);
/** Le disque : un rebord, un anneau en creux, une pastille au milieu, et le cran qui garde l'angle entre deux plateformes. */
function disc(x, sens = 1) {
  const p = end(x, 1, 0, 11).at(-1), open = atan2(p[1], p[0] - x) + 0.12;
  const rim = lathe(x, [[12, 8.4], [10.6, H - 0.03], [R.neck, H - 0.03], [R.neck - 0.25, 9.2]], PI / 2 - open, 2 * open);
  return [
    lathe(x, [[0, 0], [11.7, 0], [12, 0.3], [12, 8.4], [11.2, 8.8], [10.4, 9.35], [6.2, 9.35], [5.85, 9.75], [0, 9.75]]),
    rim, new T.CylinderGeometry(0.4, 0.4, 6.4, 10).rotateX(PI / 2).translate(x + sens * 11.92, 0, 4.7),
  ];
}

/** Une plateforme entière : l'œil en 0, le disque en `far`. */
function platform({ far, holes, slots, arrows }) {
  const short = slots.length === 1 ? MOUTH : 0; // sur la Platform-A, la fente tombe au sommet de l'arrondi
  const side = (inset, neck) => {
    const right = end(far, 1, inset, neck, short), left = end(0, -1, inset, R.eye + inset, short);
    const notches = slots.slice().reverse().flatMap((x) => { const e = slotProfile(HALF - inset).slice(short ? 1 : 0); return [...e.map(([w, y]) => [x + w, y]), ...e.reverse().map(([w, y]) => [x - w, y])]; });
    return [...right.reverse(), ...notches, ...left];
  };
  const outline = (inset, neck) => { const t = side(inset, neck), b = mirror(t); return [...t, ...around(0, -1, t.at(-1), b[0]), ...b, ...around(far, 1, b.at(-1), t[0])]; };
  const collar = arrows ? 8 : 7.4, dip = arrows ? 10.2 : 8.5; // sur la Platform-A, le trou est tout près de l'œil
  const bores = (r) => holes.map((x) => circle(x, r));
  const solids = [
    slab(outline(0, R.under), 0, Z_UNDER + LAP, bores(R.hole)),
    slab(outline(0, R.neck), Z_UNDER, H - CH, bores(R.hole)),
    slab(outline(CH, R.neck), H - CH, Z_DIP, bores(collar - 0.3)),
    chamfer(outline(0, R.neck), outline(CH, R.neck), H - CH, H),
    eyeRing(0), ...disc(far),
  ];
  // La peau du dessus, ajourée autour des trous et des deux flèches.
  const t = side(CH, R.neck), b = mirror(t), cuts = bores(dip);
  let skin = [...t, ...around(0, -1, t.at(-1), b[0]), ...b, ...around(far, 1, b.at(-1), t[0])];
  if (arrows) {
    const arrow = (x, cx, sens, rc) => [[x + sens * 15.8, 0], [x + sens * 8.8, HALF - 4.9], ...end(cx, sens, 4.9, rc)];
    const f = arrow(holes.at(-1), far, 1, R.neck), m = mirror(f), g = arrow(holes[0], 0, -1, R.eye + 2.2), k = mirror(g.slice(1));
    skin = [...t, ...around(0, -1, t.at(-1), b[0]), ...b, ...around(far, 1, b.at(-1), m[0], 10), ...m, ...f.slice(1), ...around(far, 1, f.at(-1), t[0], 10)];
    cuts.push([...g, ...around(0, -1, g.at(-1), k[0]), ...k]);
  }
  solids.push(slab(skin, Z_DIP, H, cuts));
  for (const x of holes) solids.push(slab(circle(x, R.hole + 0.1), 0.2, Z_FLOOR), lathe(x, [[collar, Z_DIP - 0.05], [collar - 0.12, H - 0.08], [6.95, H - 0.08], [R.hole, H - CH - 0.02]]));
  return solids;
}

/* La languette : la queue d'aronde de la fente, avec un peu de jeu. `x` est le fond de la fente, le reste part vers +x. */
const PLAY = 0.2;
const tongue = (x, to, top) => { const e = [[0.3, dovetail(0.4) - PLAY], [3.6, dovetail(3.6) - PLAY], [to, dovetail(3.6) - PLAY]].map(([u, w]) => [x + u, w]); return slab([...mirror(e).reverse(), ...e.slice().reverse()], 0, top); };

/** Un demi-corps : le bout de l'œil (sens -1) ou du disque (sens 1), coupé à plat, avec sa languette. L'œil ou le disque est en 0. */
function halfPlatform(sens) {
  const cut = END.x - 17.4;
  const outline = (inset, rc) => { const t = end(0, sens, inset, rc, cut), b = mirror(t), l = [...t, ...around(0, sens, t.at(-1), b[0]), ...b]; return sens > 0 ? l.reverse() : l; };
  const neck = sens > 0 ? R.neck : R.eye, grow = sens > 0 ? 0 : 1, low = outline(0, neck), high = outline(CH, neck + CH * grow);
  const solids = [
    slab(outline(0, sens > 0 ? R.under : R.eye), 0, Z_UNDER + LAP), slab(low, Z_UNDER, H - CH), chamfer(low, high, H - CH, H), slab(high, H - CH, H),
    ...(sens > 0 ? disc(0) : [eyeRing(0)]),
  ];
  if (sens < 0) for (const s of solids) s.rotateZ(PI); // l'œil de la Platform-E est du même côté que le disque de la D
  return [...solids, tongue(-21.5, 4.3, H - 0.05)];
}

/** Un pied : le disque de l'embase, son manchon, le bras en gouttière, l'épaulement et la languette. */
function foot(reach) {
  const from = -reach + 6, to = -13.2, W = 3.9, h = (t) => 8.1 - 4.12 * t, dip = (t) => h(t) - 2.4 * (1 - t);
  const quad = (a, b, c, d) => [a, b, c, a, c, d].flat(), v = [];
  const row = (t) => { const x = from + (to - from) * t, z = h(t), w = W - 0.75; return [[x, -W, 0], [x, -W, z], [x, -w, z], [x, 0, dip(t)], [x, w, z], [x, W, z], [x, W, 0]]; };
  const A = row(0), B = row(1);
  for (let i = 0; i < 6; i++) v.push(...quad(A[i], B[i], B[i + 1], A[i + 1]));
  v.push(...quad(A[6], B[6], B[0], A[0]));
  const arm = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3));
  const block = (x0, x1, w, top) => slab([[x0, -w], [x1, -w], [x1, w], [x0, w]], 0, top);
  return [
    lathe(0, [[0, 0], [15.3, 0], [15.6, 0.3], [15.6, 2.6], [14.2, 4], [0, 4]]),
    lathe(0, [[6.4, 3.9], [6.4, 9.2], [5.8, 9.8], [5.1, 9.8], [4.7, 9.4], [4.7, 4.02]]),
    arm, block(-reach + 4.6, from + 0.02, W, 9.3), tongue(-reach, 4.9, 9.25),
  ];
}

const PARTS = {
  'platform-a': platform({ far: 45.8, holes: [22.8], slots: [22.8] }),
  'platform-b': platform({ far: 75.2, holes: [37.6], slots: [26.6, 37.6, 48.6], arrows: true }),
  'platform-c': platform({ far: 138.2, holes: [37.6, 69.1, 100.6], slots: [37.6, 69.1, 100.6], arrows: true }),
  'platform-d': halfPlatform(1),
  'platform-e': halfPlatform(-1),
  'foot-a': foot(37.6), 'foot-b': foot(53.3), 'foot-c': foot(78.7), 'foot-d': foot(119.8),
};
for (const [name, solids] of Object.entries(PARTS)) {
  const { vertices, triangles } = replaceSolids(name, solids.map((s) => s.rotateX(-PI / 2)));
  console.log(`${name} : ${vertices} sommets, ${triangles} triangles`);
}
