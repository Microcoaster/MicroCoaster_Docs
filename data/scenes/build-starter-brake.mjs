/* Écrit data/scenes/starter-brake.json et starter-brake-moves.json : le Starter Kit avec la Brake-Run Expansion, juste avant le lift.
   Le circuit s'ouvre à deux endroits, là où sa base est droite : devant le lift, et de l'autre côté. La moitié gauche recule d'une pièce, de trois
   Platform-B. La zone de freinage prend la première place ; l'autre reçoit trois Platform-B, de la voie et un support. Cotes en millimètres. */
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from '../../assets/vendor/three/three.module.min.js';

const here = (f) => new URL(f, import.meta.url), read = (f) => JSON.parse(readFileSync(here(f), 'utf8'));
const old = read('starter.json'), legacy = read('legacy.json'), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(1), Y = V(0, 1), r2 = (v) => Math.round(v * 100) / 100, r5 = (v) => Math.round(v * 1e5) / 1e5;
const B = 75.2, MOVE = 4 * B, JA = 7.5, REACH = 51.2, LOW = 17.1, LENGTH = { a: 23, b: 37 };
const frame = (p, y, x) => { const n = y.clone().normalize(), z = x.clone().cross(n).normalize(), t = n.clone().cross(z); return new THREE.Matrix4().makeBasis(t, n, z).setPosition(p); };
const seven = (m) => { const q = new THREE.Quaternion().setFromRotationMatrix(m), p = V().setFromMatrixPosition(m); return [...p.toArray().map(r2), ...q.toArray().map(r5)]; };
const matrix = (a) => new THREE.Matrix4().compose(V(...a.slice(0, 3)), new THREE.Quaternion(...a.slice(3, 7)), V(1, 1, 1));
const smooth = (u) => { const x = Math.min(1, Math.max(0, u)); return x * x * x * (x * (x * 6 - 15) + 10); };

/* La voie du kit, puis la voie ouverte. */
const T = old.track, path = T.path, at = (i) => V(...path[i].slice(0, 3)), index = (test, from = 0) => path.findIndex((q, i) => i >= from && test(q));
const rear = index((q) => q[2] > 200 && q[0] < -7), lastRear = index((q) => q[2] > 200 && q[0] < -127), head = index((q) => q[0] > -62, 700);
const run = legacy.steps.flatMap((s) => s.parts).find((l) => l.model === 'brake-run'), inside = (i) => V(...legacy.track.path[i].slice(0, 3)).applyMatrix4(matrix(run.at).invert());
const edge = [inside(legacy.track.spine[0][1]), inside(legacy.track.spine[1][0])], OVER = edge[0].y; // la voie, au-dessus de l'origine du segment
const MID = -85.4 - 1.5 * B, START = MID - 101.5, ORIGIN = MID + 101.5, knee = LOW + Math.sqrt((LENGTH.a + 2 * JA) ** 2 - (REACH - 17.7) ** 2), HIGH = knee + 14, RAIL = HIGH + OVER;
console.log('segment', { rear, lastRear, head, edge: edge.map((e) => e.toArray().map(r2)), START, HIGH, RAIL, entree: path.at(-1).slice(0, 3) });

const list = []; // { P, n }
for (let i = 0; i < rear; i++) list.push({ P: at(i), n: V(...path[i].slice(3, 6)) });
{ // la vallée arrière s'étire : même forme, le dévers s'y détend
  const N = 230, w = lastRear - rear;
  for (let k = 0; k <= N; k++) { const u = k / N, f = rear + w * u, i = Math.min(path.length - 2, Math.floor(f)), g = f - i, P = at(i).lerp(at(i + 1), g), n = V(...path[i].slice(3, 6)).lerp(V(...path[i + 1].slice(3, 6)), g); P.x -= MOVE * smooth(u); const calm = Math.sin(Math.PI * u) ** 2 * 0.85; list.push({ P, n: n.lerp(Y, calm).normalize() }); }
}
for (let i = lastRear + 1; i < head; i++) list.push({ P: at(i).add(V(-MOVE)), n: V(...path[i].slice(3, 6)) });
const hermite = (p0, t0, n0, p1, t1, n1, L) => { const N = Math.round(L / 2); for (let k = 0; k < N; k++) { const u = k / N, v = 1 - u, P = p0.clone().multiplyScalar((1 + 2 * u) * v * v).addScaledVector(t0, L * u * v * v).addScaledVector(p1, u * u * (3 - 2 * u)).addScaledVector(t1, -L * u * u * v); list.push({ P, n: n0.clone().lerp(n1, smooth(u)).normalize() }); } };
const begin = V(ORIGIN - edge[0].x, RAIL, 0), end = V(ORIGIN - edge[1].x, RAIL, 0), from = at(head).add(V(-MOVE)), dir = at(head + 1).sub(at(head - 1)).normalize();
hermite(from, dir, V(...path[head].slice(3, 6)), begin, X, Y, from.distanceTo(begin) );
const spineEnd = list.length;
hermite(begin, X, Y, end, X, Y, begin.distanceTo(end));
const spineAgain = list.length, mouth = V(...path.at(-1).slice(0, 3)); // puis tout droit jusqu'au bloc du lift
hermite(end, X, Y, mouth, X, Y, end.distanceTo(mouth));
list.push({ P: mouth, n: Y.clone() });
list.forEach((q, i) => { q.t = list[Math.min(list.length - 1, i + 1)].P.clone().sub(list[Math.max(0, i - 1)].P).normalize(); q.n.addScaledVector(q.t, -q.n.dot(q.t)).normalize(); q.s = i ? list[i - 1].s + q.P.distanceTo(list[i - 1].P) : 0; });
let tight = 1e9; for (let i = 6; i < list.length - 6; i++) { const a = list[i - 5], b = list[i + 5], k = a.t.angleTo(b.t) / (b.s - a.s); if (1 / k < tight) { tight = 1 / k; list.tight = i; } }
console.log('voie', r2(list.at(-1).s), 'avant', r2(path.reduce((n, q, i) => n + (i ? at(i).distanceTo(at(i - 1)) : 0), 0)), 'rayon mini', r2(tight), list[list.tight].P.toArray().map(r2));

/* Les pièces du kit : celles de gauche reculent. */
const left = (a) => (a[2] > 100 ? a[0] < -28 : a[0] < -84) || (a[0] < -84 && a[2] > 40), all = old.steps.flatMap((s) => s.parts).flatMap((l) => (l.instances || (l.at ? [l.at] : [])).map((a) => ({ model: l.model, ...(l.part ? { part: l.part } : {}), ...(l.sy ? { sy: l.sy } : {}), ...(l.bend ? { bend: l.bend } : {}), a })));
const keep = (m) => !/^(tie$|tie-mount|bridge|chain|catwalk|railing)/.test(m), parts = [], move = (a) => (left(a) ? [r2(a[0] - MOVE), ...a.slice(1)] : a);
for (const { a, ...o } of all.filter((x) => keep(x.model))) parts.push({ ...o, at: move(a).slice(0, 7), was: [...a.slice(0, 7), o.sy || 1] });
const fresh = (box, model, m, sy) => parts.push({ model, box, at: seven(m), ...(sy ? { sy: r5(sy) } : {}) });
const pair = (box, p, a, b, pin) => { const axis = (pin || a.clone().cross(b)).clone().normalize(); fresh(box, 'joint-a', frame(p.clone().addScaledVector(a, JA), a.clone().negate(), axis)); fresh(box, 'joint-a', frame(p.clone().addScaledVector(b, JA), b.clone().negate(), axis.clone().negate())); };
const SY = (l, k) => all.find((x) => x.model === `support-${l}`).sy && k ? k : 1, MODEL = { a: 22.6, b: 36.2 };
for (let i = 0; i < 4; i++) fresh('brake', 'platform-b', frame(V(-85.4 - i * B, 0, 0), Y, V(-1)));
for (const side of [1, -1]) for (const x of [-B, B]) {
  const foot = V(MID + x, LOW, side * REACH), top = V(MID + (x < 0 ? 26 : 177) - 101.5, knee, side * 17.7), u = top.clone().sub(foot).normalize();
  fresh('brake', 'foot-a', frame(V(foot.x, 0, foot.z), Y, V(0, 0, side))); fresh('brake', 'base-hex', frame(V(foot.x, 4, foot.z), Y, X));
  pair('brake', foot, V(0, -1), u); fresh('brake', 'support-a', frame(foot.clone().addScaledVector(u, JA), u, X), (foot.distanceTo(top) - 2 * JA) / MODEL.a); pair('brake', top, u.clone().negate(), V(0, 0, -side));
}
fresh('brake', 'brake-run', frame(V(ORIGIN, HIGH, 0), Y, V(-1))); // le train y entre par le même bout que dans le Legacy Kit
/* L'autre côté : trois Platform-B et un support, le pied dehors comme ses voisins. */
const z = 231.73; for (let i = 1; i <= 4; i++) fresh('rear', 'platform-b', frame(V(-27.27 - i * B, 0, z), Y, X));
const hubs = all.find((x) => x.model === 'hub-c' && x.a[2] > 200), mounts = all.find((x) => x.model === 'tie-mount' && x.a[2] > 200), HEAD = V(...hubs.a).distanceTo(V(...mounts.a)), extra = [];
for (const k of [1.5, 3.5]) {
  // La jambe a la longueur d'un Support-B : elle penche vers l'avant jusqu'à trouver la voie.
  const hole = V(-27.27 - k * B, LOW, z + REACH), legOf = (p) => p.P.clone().addScaledVector(p.n, -(HEAD + JA)).distanceTo(hole), want = LENGTH.b + 2 * JA;
  const q = list.filter((p) => p.P.z > 200 && p.P.x < hole.x).reduce((a, b) => (Math.abs(legOf(b) - want) < Math.abs(legOf(a) - want) ? b : a)), nub = q.P.clone().addScaledVector(q.n, -(HEAD + JA)), u = nub.clone().sub(hole).normalize(), got = legOf(q);
  console.log('support arriere', q.P.toArray().map(r2), 'devers', r2(q.n.angleTo(Y) * 57.3), 'jambe', r2(got), 'pour', want);
  fresh('rear', 'foot-a', frame(V(hole.x, 0, hole.z), Y, V(0, 0, 1))); fresh('rear', 'base-hex', frame(V(hole.x, 4, hole.z), Y, X));
  pair('rear', hole, V(0, -1), u); fresh('rear', 'support-b', frame(hole.clone().addScaledVector(u, JA), u, X), (got - 2 * JA) / MODEL.b); pair('rear', nub, u.clone().negate(), q.n);
  fresh('rear', 'hub-c', frame(q.P.clone().addScaledVector(q.n, -HEAD), q.n, q.t)); extra.push({ model: 'tie-mount', a: seven(frame(q.P, q.n, q.t)) });
}

/* Les têtes, le Track-Bridge, puis les traverses tous les 9,4 mm là où rien ne tient déjà la voie. */
const tops = all.filter((x) => /^(tie-mount|bridge)/.test(x.model)).map((x) => ({ ...x, a: move(x.a).slice(0, 7) })).concat(extra);
const sAt = (P, l = list) => l.reduce((a, b) => (b.P.distanceTo(P) < a.P.distanceTo(P) ? b : a)).s, was = path.map((_, i) => ({ P: at(i) })); was.forEach((q, i) => (q.s = i ? was[i - 1].s + q.P.distanceTo(was[i - 1].P) : 0));
const oldTies = all.filter((x) => x.model === 'tie'), total = list.at(-1).s, close = was.at(-1).s, seats = oldTies.map((x) => sAt(V(...x.a), was)).sort((a, b) => a - b), ties = [];
// Le Track-Bridge tient la voie sur toute sa longueur : les traverses du kit disent de quel côté de son origine il s'étend.
const b0 = sAt(V(...all.find((x) => /^bridge/.test(x.model)).a), was), before = b0 - Math.max(...seats.filter((s) => s < b0)), after = Math.min(...seats.filter((s) => s > b0)) - b0;
const held = [[-9, seats[0] - 9.4], ...tops.map((x) => { const s = sAt(V(...x.a)); return /^bridge/.test(x.model) ? [s - before + 9.4, s + after - 9.4] : [s, s]; }), [list[spineEnd].s - 5 + 9.4, list[spineAgain].s + 5 - 9.4], [total - (close - seats.at(-1)) + 9.4, total]].sort((a, b) => a[0] - b[0]);
for (let i = 1; i < held.length; i++) { const a = held[i - 1][1], b = held[i][0], n = Math.round((b - a) / 9.4); for (let k = 1; k < n; k++) { const s = a + ((b - a) * k) / n, p = list.reduce((x, y) => (Math.abs(y.s - s) < Math.abs(x.s - s) ? y : x)); ties.push(seven(frame(p.P, p.n, p.t))); } }
const lastTie = '';
console.log('traverses', ties.length, 'contre', oldTies.length, 'derniere', lastTie, 'bouts', [spineEnd, spineAgain, list.length]);
/* La scène complète, pour la vue 3D de la page : les étapes du Starter Kit, avec les pièces ajoutées à leur place dans l'ordre de montage. */
const added = (box) => parts.filter((p) => p.box === box).map(({ box: _, ...p }) => p), shift = (l) => (l.instances ? { ...l, instances: l.instances.map(move) } : l.at ? { ...l, at: move(l.at) } : l), still = (l) => /^(lift|screw|chain)/.test(l.model);
const tieLine = old.steps.flatMap((s) => s.parts).find((l) => l.model === 'tie'), steps = old.steps.map((s) => ({ ...s, parts: s.parts.map((l) => (still(l) ? l : shift(l))) }));
const step = (re) => steps.find((s) => s.parts.some((l) => re.test(l.model))), grounds = step(/^hub/), spines = step(/^tie-mount/), crossties = step(/^tie$/), plate = (s) => Math.max(...s.parts.map((l) => l.plate || 0));
grounds.parts.push(...[...added('brake'), ...added('rear')].map((l) => ({ ...l, plate: plate(grounds) })));
spines.parts.push(...extra.map((x) => ({ model: 'tie-mount', plate: plate(spines), at: x.a })));
crossties.parts = crossties.parts.map((l) => (l.model === 'tie' ? null : l)).filter(Boolean).concat({ ...tieLine, instances: ties });
const view = old.plates.find((p) => p.final), slide = (v) => [v[0] - MOVE * 0.56, v[1] - 12, v[2]], far = 1.2;
const plates = [{ ...view, n: 1, target: slide(view.target), camera: slide(view.camera.map((c, k) => view.target[k] + (c - view.target[k]) * far)) }], final = plates[0];
const { overview, ...base } = old;
writeFileSync(here('starter-brake.json'), JSON.stringify({ ...base, extent: old.extent + MOVE / 2, plates, track: { ...T, path: list.map(({ P, n }) => [...P.toArray().map(r2), ...n.toArray().map(r5)]), spine: [[0, spineEnd], [spineAgain, list.length - 1]], length: Math.round(total) }, steps }));
writeFileSync(here('starter-brake-moves.json'), JSON.stringify({ turn: { angle: 0, from: [0, 0, 0], to: [0, 0, 0] }, parts, gone: [] }));
console.log('pieces', parts.length, 'deplacees', parts.filter((p) => p.was && p.was[0] !== p.at[0]).length, JSON.stringify(final.camera), JSON.stringify(final.target), final.fov);
