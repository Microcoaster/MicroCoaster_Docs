/* Un circuit Founders Edition complet, avec les pièces de la boîte (page founders/layout) :
     founders-circuit            le tour : descente en virage, deux loopings, bosse, hélice, freinage, courbe basse
     on-ride-founders            le même tour, vu depuis l'avant du train
     assemble-founders           le montage de la base, des supports et de la voie, autour du lift
   Tracé : founders-path.mjs. Le lift et ses supports : founders-build.js. Les supports du tour : stand.js. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { GLTFLoader } from '/vendor/three/addons/GLTFLoader.js';
import { V, frame, suite } from './rig.js';
import { SLOT, REACH } from './ground.js';
import { circuit, source, under } from './circuit-scene.js';
import { ride } from './ride-scene.js';
import { liftParts, PLACE } from './founders-build.js';
import { founders } from './founders-path.mjs';

const MODEL = '/models/founders-circuit.glb', { LINE, TRESTLES, legs, HEAD, PLOT, FOOT, FLAT } = PLACE, RISE = 1.35; // du haut des segments au milieu des rails
const own = new Map((await new Promise((done, fail) => new GLTFLoader().load(MODEL, (g) => done([...g.scene.children]), undefined, fail))).map((o) => [o.name, o]));
const normal = (a) => [-Math.sin(a), Math.cos(a), 0];

/** La voie fixe : les rails du lift, de son pied à sa crête, et la voie qui descend dans le bloc. */
function rails() {
  const first = LINE.list[0], lift = [], P = first.P.clone().addScaledVector(V(...normal(FOOT)), RISE); let a = FOOT;
  const push = () => lift.push([P.x, P.y, 0, ...normal(a)]), run = (L, turn) => { const n = Math.round(L / 2), d = L / n; for (let i = 0; i < n; i++) { a += turn / n / 2; P.add(V(Math.cos(a) * d, Math.sin(a) * d, 0)); a += turn / n / 2; push(); } };
  push(); run(46 * (62 - RISE) / 62, 46 / 62); run(4 * 133.5, 0); run(62 * (79 + RISE) / 79, -62 / 79); run(22, 0);
  const s = lift[0], knots = [[PLOT - 130, FLAT, 0], [PLOT, 43.9 + HEAD, -0.1], [s[0], s[1], Math.tan(FOOT)]], tail = [];
  for (let i = 0; i < 2; i++) { const [x0, y0, m0] = knots[i], [x1, y1, m1] = knots[i + 1], w = x1 - x0, N = Math.round(w / 2); for (let k = 1; k <= N; k++) { const u = k / N, v = 1 - u, d = ((y1 - y0) * 6 * u * v + m0 * w * v * (1 - 3 * u) + m1 * w * u * (3 * u - 2)) / w; tail.push([x0 + w * u, y0 * (1 + 2 * u) * v * v + m0 * w * u * v * v + y1 * u * u * (3 - 2 * u) - m1 * w * u * u * v, 0, ...normal(Math.atan(d))]); } }
  const low = tail.filter((q) => q[0] < -3);
  return { lift: [low.at(-1), ...lift], path: [lift.at(-1), [PLOT - 130, FLAT, 0, 0, 1, 0], ...low] };
}

/** La chaîne, un maillon à crochet pour deux plats : elle monte en haut du canal, redescend dans celui du bas et tourne sur le pignon. */
function chain(lift) {
  const high = [], low = [], end = LINE.end.x + 14, X = V(1);
  for (const q of lift) if (q[0] > 2 && q[0] < end) { const P = V(q[0], q[1], 0), n = V(q[3], q[4], 0); high.push(P.clone().addScaledVector(n, -3.2)); low.push(P.clone().addScaledVector(n, -13.55)); }
  const turn = (from, to, out) => { const c = from.clone().add(to).multiplyScalar(0.5), r = from.clone().sub(c); return Array.from({ length: 9 }, (_, i) => { const u = (Math.PI * (i + 1)) / 10; return c.clone().addScaledVector(r, Math.cos(u)).addScaledVector(out, Math.sin(u) * r.length()); }); };
  const belt = [...high, ...turn(high.at(-1), low.at(-1), X), ...[...low].reverse(), ...turn(low[0], high[0], X.clone().negate())], at = [0]; belt.forEach((p, i) => at.push(at[i] + p.distanceTo(belt[(i + 1) % belt.length])));
  const loop = at.at(-1), count = Math.round(loop / 18) * 3, on = (d) => { d = ((d % loop) + loop) % loop; let b = 0, c = belt.length; while (c - b > 1) { const m = (b + c) >> 1; if (at[m] <= d) b = m; else c = m; } return belt[b].clone().lerp(belt[(b + 1) % belt.length], (d - at[b]) / (at[b + 1] - at[b] || 1)); };
  const links = Array.from({ length: count }, (_, i) => { const s = (i * loop) / count, d = on(s + 3).sub(on(s - 3)), a = Math.atan2(d.y, d.x) / 2; return [...on(s).toArray(), 0, 0, Math.sin(a), Math.cos(a)]; });
  return { chain: { pitch: loop / count, loop, links: count, every: 3 }, parts: [{ model: 'chain-link-dog', instances: links.filter((_, i) => i % 3 === 0) }, { model: 'chain-link', instances: links.filter((_, i) => i % 3) }] };
}

/** Le segment de freinage, posé d'un bloc sur ses quatre jambes, un Feet-B et un Tube-C chacune, et sa passerelle. */
const RUN = { long: 200, legs: [34, 162.4], pin: 23.2, side: 4.75 };
function brake(kit, tools, read, base, s) {
  const q = read(s), t = V(q.t.x, 0, q.t.z).normalize(), up = V(0, 1, 0), home = new THREE.Matrix4().makeBasis(t, up, t.clone().cross(up)).setPosition(q.P.clone().addScaledVector(up, -RISE)), on = (x, y, z) => V(x, y, z).applyMatrix4(home), turned = (m) => home.clone().multiply(m);
  const out = { legs: [], grounds: [], arms: [] };
  for (const x of RUN.legs) for (const d of [1, -1]) {
    const way = V(0, 0, d).transformDirection(home), root = on(x, 0, d * SLOT).setY(0), at = on(x, 0, d * (SLOT + REACH.b)).setY(0), high = on(x, -12.5, d * RUN.pin);
    const hole = base.holes.reduce((a, b) => (b.at.distanceTo(root) < a.at.distanceTo(root) ? b : a)); hole.slots[Math.sign(hole.side.dot(way))] = true;
    tools.piece('foot-b', frame(at, up, way));
    const low = tools.base(at.clone().setY(tools.seat)).setY(tools.seat + 13.1), u = high.clone().sub(low).normalize();
    tools.hinge(low, V(0, -1, 0), u); tools.hinge(high, u.clone().negate(), way.clone().negate());
    tools.tube(low.clone().addScaledVector(u, 7.5), high.clone().addScaledVector(u, -7.5), undefined, suite(low.distanceTo(high) - 15).s);
    out.legs.push([low, high]); out.grounds.push(at.clone()); out.arms.push([root, at.clone()]);
  }
  // Ses jambes d'abord, puis le segment et sa passerelle.
  tools.piece('brake-run', home.clone());
  for (const x of [66, 130]) tools.piece('catwalk-bracket', turned(new THREE.Matrix4().makeBasis(V(0, 0, 1), up, V(-1)).setPosition(x, -9.6, -RUN.side - 15.6)));
  tools.piece('catwalk-brake', turned(new THREE.Matrix4().setPosition(26, 12, -RUN.side - 15.6)));
  return out;
}

/** La Crosstie-C du bloc moteur : sous la voie qui descend vers le lift. */
function plot() {
  const n = V(...normal(Math.atan(-0.1))), at = (model, m) => { const p = V(), q = new THREE.Quaternion(); m.decompose(p, q, V()); return { model, at: [...p.toArray(), ...q.toArray()] }; };
  return [at('hub-c', frame(V(PLOT, 43.9, 0), V(0, 1, 0), V(1))), at('tie-mount', frame(V(PLOT, 43.9 + HEAD, 0), n, V(1)))];
}

const track = rails(), belt = chain(track.lift), fixed = liftParts(), flat = (p) => V(p.x, 0, p.z);
export const PLAN = {
  kit: 'founders', path: (path) => founders(path), plain: true, tilt: 60, slip: 40, spots: [215, 422, 573, 822, 955, 1351, 1741, 1920, 2340, 2559, 2793, 2923, 3130, 3341, [3750, 40], [3960, 30], [4185, 30], 4386], extent: 1700, shade: 1100, still: 9, c: V(180, 150, 200),
  lift: (steps) => steps[0].parts, heads: () => [],
  stock: { a: 16, b: 40, c: 7 }, // la boîte, moins la ligne du lift, et quelques Platform-B pour l'hélice
  dear: { a: 7, b: 1.2, c: 2.6, d: 3, e: 2.5 }, rare: { a: -12, b: -6, c: -50, d: 1 }, // les pièces rares de la boîte coûtent cher : un seul Tube-A dépasse son compte
  brake: 0, long: RUN.long, slow: brake, block: { from: -14.6, count: 3 }, end: V(67.32 - 195.1),
  ring: (L, m, read) => [
    [V(fixed.end), [40, m.loop - 60], ...under(read, m.loop - 60, m.hop + 20, 200), [m.hop + 20, m.helix]],
    (k) => [[k.last + 10, L - 140]],
  ],
  coil: (m) => ({ c: m.at, from: m.out, to: m.into, along: [[m.helix + 120, m.brake - 150]] }),
  legs: TRESTLES.flatMap((T) => legs(T).map(({ low, high }) => [low, high])),
  grounds: TRESTLES.flatMap((T) => legs(T).map(({ low }) => flat(low))),
  arms: TRESTLES.flatMap((T) => legs(T).map(({ d, low }) => [V(T.x, 0, d * SLOT), flat(low)])),
};
{ // les repères du tracé : où freiner, et le centre de l'hélice
  const { line, marks } = founders(track.path), at = (s) => line.find((q) => q.s >= s), spin = line.filter((q) => q.s > marks.helix + 60 && q.s < marks.brake - 60), mid = (i) => { const v = spin.map((q) => q.P[i]); return (Math.min(...v) + Math.max(...v)) / 2; }, c = V(mid(0), 0, mid(2)), z = at(marks.brake).P[2];
  PLAN.brake = Math.ceil(marks.brake) + 4;
  Object.assign(marks, { at: c, out: V(c.x - 60, 0, z), into: V(c.x + 60, 0, z) });
  PLAN.path = () => ({ line, marks });
}

const model = (kit, train) => ({ ...kit, base: { deck: 16.5, seat: 4.4, sole: 2 }, parts: new Map([...kit.parts, ...own]), legacy: { ...kit.legacy, train: train.data }, train: train.pieces, founders: {
  ...kit.legacy, model: MODEL, train: train.data, chain: belt.chain, extras: undefined, track: { ...kit.legacy.track, ...track, liftLength: track.lift.reduce((s, q, i, l) => s + (i ? Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) : 0), 0) }, steps: [{ parts: [...fixed.parts, ...plot()] }, { parts: [] }, { parts: belt.parts }],
} });
export const layout = (train) => ({
  'founders-circuit': (kit) => circuit(model(kit, train), null, PLAN),
  'assemble-founders': (kit) => circuit(model(kit, train), 'assemble', PLAN),
  'on-ride-founders': (kit) => { const k = model(kit, train), s = source(k, PLAN); return ride(k, s.data, 2, s.dress, 420); },
});
