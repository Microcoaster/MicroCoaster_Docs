/* Le lift du Legacy Plus, avec `B` Lift-Segment-B de plus : ses segments, ses rails, sa passerelle, sa chaîne, et les trois grands chevalets qui le portent.
   Et le segment de freinage, sa passerelle et ses quatre jambes. */

import * as THREE from '/vendor/three/three.module.min.js';
import { V, frame, suite } from './rig.js';
import { REACH, SLOT } from './ground.js';
import { suite as long } from './tower.js';

const B = 3, SEG = [112.274, 121.457], LONG = Math.hypot(...SEG), PITCH = 5.943;
const UP = [SEG[0] * B, SEG[1] * B, 0], TURN = Math.atan2(SEG[1], SEG[0]), Q = [0, 0, Math.sin(TURN / 2), Math.cos(TURN / 2)];
const moved = (a, k = 1) => [a[0] + UP[0] * k, a[1] + UP[1] * k, ...a.slice(2)];

export function tall(plus, keep) {
  const { track } = plus, cut = 250, [low, high] = [track.lift.slice(0, cut), track.lift.slice(cut)], N = Math.round((LONG * B) / 2), more = Array.from({ length: N }, (_, i) => { const a = high[0]; return [a[0] + (UP[0] * i) / N, a[1] + (UP[1] * i) / N, ...a.slice(2)]; });
  const lift = [...low, ...more, ...high.map((a) => moved(a))];
  // Les pièces : ce qui suit la dernière ligne droite monte avec la crête ; les jambes de l'ancienne crête partent.
  const parts = keep.filter((l) => l.model.startsWith('lift') || l.model.startsWith('platform') || l.at[0] < 440).map((l) => (/^lift-(top|end)$/.test(l.model) ? { ...l, at: moved(l.at) } : l));
  const last = parts.filter((l) => l.model === 'lift-straight').reduce((p, q) => (q.at[0] > p.at[0] ? q : p));
  for (let k = 1; k <= B; k++) parts.push({ ...last, at: [last.at[0] + SEG[0] * k, last.at[1] + SEG[1] * k, ...last.at.slice(2)] });
  parts.push(...TOPS.slice(0, -1).map(({ at }) => ({ model: 'joint-d', at: [...at, 0, ...Q] })), { ...keep.find((l) => l.model === 'joint-d' && l.at[0] > 540), at: moved(keep.find((l) => l.model === 'joint-d' && l.at[0] > 540).at) });
  // La chaîne : la même boucle, allongée dans ses deux lignes droites, et ses maillons remis au même pas.
  const step = plus.steps.find((s) => s.parts.some((l) => l.model === 'chain-link')), [dogs, plain] = ['chain-link-dog', 'chain-link'].map((m) => step.parts.find((l) => l.model === m).instances);
  const ring = dogs.flatMap((d, i) => [d, ...plain.slice(i * 4, i * 4 + 4)]), u = (a) => (a[0] - 300) * Math.cos(TURN) + (a[1] - 266) * Math.sin(TURN), loop = ring.map((a) => (u(a) > 0 ? moved(a) : a)), at = [0];
  loop.forEach((a, i) => { const b = loop[(i + 1) % loop.length]; at.push(at[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); });
  const all = at[loop.length], n = Math.round(all / PITCH / 5) * 5, angle = (a) => 2 * Math.atan2(a[5], a[6]);
  const links = Array.from({ length: n }, (_, k) => { const s = (k * all) / n; let i = 0; while (at[i + 1] <= s) i++; const a = loop[i], b = loop[(i + 1) % loop.length], f = (s - at[i]) / (at[i + 1] - at[i]), r = angle(a), d = Math.atan2(Math.sin(angle(b) - r), Math.cos(angle(b) - r)), w = (r + d * f) / 2; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2], 0, 0, Math.sin(w), Math.cos(w)]; });
  const chain = { parts: [{ model: 'chain-link-dog', instances: links.filter((_, k) => k % 5 === 0) }, { model: 'chain-link', instances: links.filter((_, k) => k % 5) }] };
  return { ...plus, chain: { pitch: all / n, loop: all, links: n }, track: { ...track, lift, liftLength: track.liftLength + LONG * B, path: [moved(track.path[0]), track.path[track.path.length - 1]] }, steps: [{ parts }, { parts: [] }, chain] };
}

/** Les grands chevalets : deux sous la ligne droite, un sous la crête. `hole` : le trou de la ligne du lift qui porte leurs pieds. */
const TOPS = [
  { at: [397.74 + 1.5 * SEG[0], 332.49 + 1.5 * SEG[1]], hole: 610, foot: 'b', bars: [150, 330] },
  { at: [397.74 + 3 * SEG[0], 332.49 + 3 * SEG[1]], hole: 760.4, foot: 'b', bars: [170, 350, 530] },
  { at: [551.91 + UP[0], 426.76 + UP[1]], hole: 961.6, foot: 'd', bars: [240, 455, 640] },
];
export const LEGS = TOPS.flatMap(({ at, hole, foot }) => [1, -1].map((z) => [V(hole, 17.1, z * (SLOT + REACH[foot])), V(at[0], at[1], z * 19)]));
export const ARMS = TOPS.flatMap(({ hole, foot }) => [1, -1].map((z) => [V(hole, 0, z * SLOT), V(hole, 0, z * (SLOT + REACH[foot]))]));
export const FEET = TOPS.flatMap(({ hole, foot }) => [1, -1].map((z) => V(hole, 9.9, z * (SLOT + REACH[foot]))));

export function trestles(tools) {
  TOPS.forEach(({ at, hole, foot, bars }, k) => {
    const legs = [1, -1].map((z) => {
      const [low, top] = LEGS[k * 2 + (z > 0 ? 0 : 1)], a = low.clone().setY(4), u = top.clone().sub(low).normalize();
      tools.piece(`foot-${foot}`, frame(a.clone().setY(0), V(0, 1, 0), V(0, 0, z)));
      tools.base(a);
      tools.hinge(low, V(0, -1, 0), u);
      tools.hinge(top, u.clone().negate(), V(0, 0, -z), undefined, V(1, 0, 0));
      tools.tube(low.clone().addScaledVector(u, 7.5), top.clone().addScaledVector(u, -7.5), undefined, long(low.distanceTo(top) - 15));
      return { low, u };
    });
    tools.tube(V(at[0], at[1], -11.5), V(at[0], at[1], 11.5), undefined, 'a');
    const wide = (y) => { const [a, b] = legs.map(({ low, u }) => low.clone().addScaledVector(u, (y - low.y) / u.y)); return a.distanceTo(b) - 44.4; }, off = (y) => { const L = wide(y), s = suite(L); return s.miss + 12 * (s.s.length - 1); };
    for (const want of bars) { // une barre en travers, sur un collier à chaque bout, à la hauteur où un tube du kit tombe juste
      const y = Array.from({ length: 81 }, (_, i) => want - 80 + i * 2).reduce((p, q) => (off(q) + Math.abs(q - want) * 0.05 < off(p) + Math.abs(p - want) * 0.05 ? q : p));
      const ends = legs.map(({ low, u }, i) => { const K = low.clone().addScaledVector(u, (y - low.y) / u.y), e = V(0, 0, i ? 1 : -1); e.addScaledVector(u, -e.dot(u)).normalize(); const pin = K.clone().addScaledVector(e, 14.7); tools.piece('joint-b', frame(K, u, e)); return { pin, e, u }; });
      const w = ends[1].pin.clone().sub(ends[0].pin).normalize();
      ends.forEach(({ pin, e, u }, i) => { const v = w.clone().multiplyScalar(i ? -1 : 1); tools.piece('joint-a', frame(pin.clone().addScaledVector(v, 7.5), v.clone().negate(), e.clone().cross(u).normalize())); });
      const [a, b] = [ends[0].pin.clone().addScaledVector(w, 7.5), ends[1].pin.clone().addScaledVector(w, -7.5)];
      tools.tube(a, b, undefined, suite(a.distanceTo(b)).s);
    }
  });
}

/** La vue du montage où se pose une pièce du lift : 2, ce que monte le manuel du Legacy Plus ; 3, les segments en plus ; 4, la passerelle. */
export const turn = (l, extra) => (extra ? 4 : /^platform/.test(l.model) || l.at[0] < 450 ? 2 : 3);

const WALK = /^(catwalk|railing|screw)/, mat = (a) => new THREE.Matrix4().compose(V(a[0], a[1], a[2]), new THREE.Quaternion(a[3], a[4], a[5], a[6]), V(1, 1, 1));
const each = (l) => (l.instances || [l.at]).map((a) => ({ model: l.model, at: a }));

/** La passerelle du lift, reprise du Legacy Kit : le bas, la partie droite répétée sur chaque Lift-Segment-B, et le haut. */
export function catwalk(legacy) {
  const all = legacy.steps.find((s) => s.parts.some((l) => l.model === 'catwalk-low')).parts.filter((l) => WALK.test(l.model)).flatMap(each), shift = (l, k) => ({ ...l, at: [l.at[0] + SEG[0] * k, l.at[1] + SEG[1] * k, ...l.at.slice(2)] });
  const straight = (l) => l.at[0] > 117.5 && l.at[0] < 229.9, top = (l) => l.at[0] >= 341.9;
  return [...all.filter((l) => l.at[0] <= 117.5), ...Array.from({ length: 3 + B }, (_, k) => all.filter(straight).map((l) => shift(l, k))).flat(), ...all.filter((l) => l.at[0] > 337.8 && l.at[0] < 341.9).map((l) => shift(l, 1 + B)), ...all.filter(top).map((l) => shift(l, 1 + B))];
}

/** Le segment de freinage à l'abscisse `s` de la voie, sa passerelle à droite du train, et ses quatre jambes plantées dans la ligne au sol. */
export function brake(kit, tools, read, base, s) {
  const q = read(s), t = read(s + 203).P.clone().sub(q.P).normalize(), n = q.n.clone().addScaledVector(t, -q.n.dot(t)).normalize();
  const home = new THREE.Matrix4().makeBasis(t, n, t.clone().cross(n)).setPosition(q.P).multiply(new THREE.Matrix4().makeTranslation(203, 0, 0)).multiply(new THREE.Matrix4().makeRotationY(Math.PI));
  const steps = kit.legacy.steps, was = mat(steps.flatMap((x) => x.parts).find((l) => l.model === 'brake-run').at).invert(), from = steps.find((x) => x.parts.some((l) => l.model === 'catwalk-brake')).parts.filter((l) => WALK.test(l.model)).flatMap(each);
  tools.piece('brake-run', home.clone());
  for (const l of from) tools.piece(l.model, home.clone().multiply(was).multiply(mat(l.at)));
  const legs = [], grounds = [], arms = [];
  for (const x of [26, 177]) for (const z of [-1, 1]) { // une jambe de chaque côté, au bout du petit tube du segment
    const out = V(0, 0, z).transformDirection(home), tip = V(x, -14, z * 10.2).applyMatrix4(home), high = tip.clone().addScaledVector(out, 7.5);
    const hole = base.holes.reduce((a, b) => (b.at.distanceTo(high.clone().setY(0)) < a.at.distanceTo(high.clone().setY(0)) ? b : a)), side = Math.sign(hole.side.dot(out)), dir = hole.side.clone().multiplyScalar(side), at = hole.at.clone().addScaledVector(dir, SLOT + REACH.a);
    hole.slots[side] = true;
    tools.piece('foot-a', frame(at.clone().setY(0), V(0, 1, 0), dir));
    const low = tools.base(at.clone().setY(4)).setY(17.1), u = high.clone().sub(low).normalize();
    tools.hinge(low, V(0, -1, 0), u);
    tools.hinge(high, u.clone().negate(), out.clone().negate());
    tools.tube(low.clone().addScaledVector(u, 7.5), high.clone().addScaledVector(u, -7.5), undefined, suite(low.distanceTo(high) - 15).s);
    legs.push([low, high]);
    grounds.push(at.clone());
    arms.push([hole.at.clone().addScaledVector(dir, SLOT), at.clone()]);
  }
  return { legs, grounds, arms };
}
