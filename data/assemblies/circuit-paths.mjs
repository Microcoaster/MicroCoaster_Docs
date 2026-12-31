/* Un circuit complet proposé par la documentation (circuit-scene.js, page layout/classic) : looping, virage incliné, corkscrew,
   bosse, freinage, virage final, sous le lift et la descente du Legacy Kit, qui ne changent pas.
   Le tracé part du bas de la descente et se referme au pied du lift. Sans dépendance : se vérifie avec Node. */

import { follow, HEART, STEP } from './figure-paths.mjs';

const SCREW = 180 / Math.SQRT2, add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dist = (a, b) => Math.hypot(...add(a, b, -1)), unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };

/** Les morceaux, à la suite. `turn1`, `rise` et `leg` ferment la boucle : en largeur, en hauteur, en longueur. */
function parts(from, turn1, rise, leg) {
  const c = { pitch: [], roll: [], hill: [], turn: [] }, marks = {};
  let s = 0;
  const run = (L) => { s += L; }, mark = (name) => { marks[name] = s; };
  run(24); mark('loop');
  { const L = 450, e = (9 * Math.PI) / 180; c.pitch.push([s, s + L, 360 * Math.cos(e), 0.16]); c.roll.push([s, s + L, 360 * Math.sin(e), 0.16]); run(L); }
  run(50); mark('turn');
  c.turn.push([s, s + turn1, 180, 0.3]); c.roll.push([s - 40, s + 150, 48], [s + turn1 - 150, s + turn1 + 40, -48]); run(turn1);
  run(30); mark('corkscrew');
  c.pitch.push([s, s + 500, 2 * SCREW]); c.roll.push([s, s + 500, 2 * SCREW]); run(500);
  run(40); mark('hop');
  c.hill.push([s, s + 110, 26], [s + 110, s + 330, -52 + rise], [s + 330, s + 440, 26 - rise]); run(440);
  run(20); mark('brake'); run(leg); mark('last');
  { const L = 400; c.turn.push([s, s + L, 180, 0.26]); c.roll.push([s - 50, s + 100, 40], [s + L - 100, s + L + 50, -40]); run(L); }
  run(130);
  return { ...c, length: Math.round(s / STEP) * STEP, from, marks };
}

/** `path` : la voie du Legacy Kit, dont on garde la descente. Rend [{ P, t, n, s }] de la crête au pied du lift, et les repères. */
export function classic(path) {
  const kit = path.map((q) => ({ P: q.slice(0, 3), n: q.slice(3, 6) }));
  let low = 20;
  while (kit[low + 1].P[1] < kit[low].P[1]) low++; // le bas de la descente
  const drop = kit.slice(0, low + 1), foot = kit[kit.length - 1], from = { P: add(kit[low].P, [0, 1, 0], HEART), t: [1, 0, 0], n: [0, 1, 0] };
  const out = (x) => follow(parts(from, ...x)).map((q) => ({ ...q, P: add(q.P, q.n, -HEART) }));
  let x = [540, 0, 120];
  for (let k = 0; k < 30; k++) {
    const miss = (v) => { const l = out(v), e = l[l.length - 1].P; return [e[2], e[1] - foot.P[1]]; }, r = miss(x), a = miss([x[0] + 8, x[1], x[2]]), b = miss([x[0], x[1] + 0.2, x[2]]);
    const J = [[(a[0] - r[0]) / 8, (b[0] - r[0]) / 0.2], [(a[1] - r[1]) / 8, (b[1] - r[1]) / 0.2]], D = J[0][0] * J[1][1] - J[0][1] * J[1][0];
    x = [x[0] - (J[1][1] * r[0] - J[0][1] * r[1]) / D, x[1] - (J[0][0] * r[1] - J[1][0] * r[0]) / D, x[2]];
    x[2] += out(x).at(-1).P[0] - foot.P[0]; // la ligne droite du freinage court vers -x
  }
  const list = out(x), end = add(foot.P, list[list.length - 1].P, -1), N = list.length;
  list.forEach((q, i) => { const u = Math.max(0, (i - N + 260) / 260); q.P = add(q.P, end, u * u * (3 - 2 * u)); }); // le reste, sous le millimètre
  const all = drop.concat(list.slice(1)), start = drop.reduce((v, q, i) => v + (i ? dist(q.P, drop[i - 1].P) : 0), 0);
  let s = 0;
  const line = all.map((q, i) => { if (i) s += dist(q.P, all[i - 1].P); const t = unit(add(all[Math.min(all.length - 1, i + 1)].P, all[Math.max(0, i - 1)].P, -1)), d = q.n.reduce((v, w, j) => v + w * t[j], 0); return { P: q.P, t, n: unit(add(q.n, t, -d)), s }; });
  const { marks } = parts(from, ...x);
  return { line, marks: Object.fromEntries(Object.entries(marks).map(([k, v]) => [k, v + start])), found: x, miss: end };
}
