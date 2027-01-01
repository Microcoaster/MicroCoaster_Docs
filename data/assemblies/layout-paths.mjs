/* Deux autres circuits proposés par la documentation (circuit-scene.js, pages layout/compact et layout/four-inversions) :
     compact   sous le lift du Starter Kit : descente droite, virage penché, deux bosses, virage final
     under     sous le lift du Legacy Kit, avec ses seules pièces : virage en hauteur, bosse, passage sous le lift, virage final
     four      sous le lift du Legacy Plus : looping, bosse, grand virage, zero-g roll, double corkscrew, virage final
   Le tracé part de la crête (ou du bas de la descente) et se referme au pied du lift. Sans dépendance : se vérifie avec Node. */

import { follow, HEART, STEP } from './figure-paths.mjs';

const SCREW = 180 / Math.SQRT2, add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dist = (a, b) => Math.hypot(...add(a, b, -1)), unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const rad = Math.PI / 180;

/** Un tracé à suivre morceau par morceau. */
function writer() {
  const c = { pitch: [], roll: [], hill: [], turn: [] }, marks = {};
  let s = 0;
  return { c, marks, run(L) { s += L; }, mark(name) { marks[name] = s; }, put(channel, a, b, deg, ease) { c[channel].push([s + a, s + b, deg, ease]); }, end: () => ({ ...c, marks, length: Math.round(s / STEP) * STEP }) };
}

/** La descente droite, un demi-tour penché, deux bosses, un demi-tour. `slope` : la pente à la sortie du lift. */
function compact(slope, [turn1, rise, leg]) {
  const w = writer(), { run, mark, put } = w;
  put('hill', 0, 70, -(58 + slope)); run(75);
  put('hill', 0, 200, 58); run(205); mark('turn');
  put('turn', 0, turn1, 180, 0.3); put('roll', -60, 110, 50); put('roll', turn1 - 130, turn1 + 30, -50); put('hill', 40, 200, 9); put('hill', turn1 - 190, turn1 - 20, -9 + rise); run(turn1);
  run(20); mark('hops');
  put('hill', 0, 90, 30); put('hill', 90, 260, -58); put('hill', 260, 430, 54); put('hill', 430, 570, -46); put('hill', 570, 660, 20 - rise); run(660);
  run(leg); mark('last');
  put('turn', 0, 400, 180, 0.26); put('roll', -50, 100, 40); put('roll', 300, 450, -40); run(400);
  run(110);
  return w.end();
}

/** Un S autour du lift : virage en hauteur, une bosse au retour, puis la voie passe sous le lift et finit de l'autre côté.
    `back` : la ligne droite du retour, réglée pour passer sous le lift au bon endroit. */
const under = (back) => (slope, [cross, rise, leg]) => {
  const w = writer(), { run, mark, put } = w;
  run(10); mark('turn');
  put('hill', 0, 130, 30); put('hill', 130, 260, -30); run(90);
  put('turn', 0, 340, 180, 0.2); put('roll', -30, 130, 48); put('roll', 210, 370, -48); run(340);
  mark('dive');
  put('hill', -40, 80, -27); put('hill', 100, 220, 27); run(215); mark('hop');
  put('hill', 0, 70, 22); put('hill', 70, 200, -44); put('hill', 200, 270, 22); run(270);
  run(back); mark('in');
  put('turn', 0, 190, 90, 0.3); put('roll', -40, 80, 32); put('roll', 110, 230, -32); run(190);
  run(cross / 2); mark('under'); run(cross / 2); mark('out');
  put('turn', 0, 190, -90, 0.3); put('roll', -40, 80, -32); put('roll', 110, 230, 32); run(190);
  put('hill', 0, 200, rise); run(leg); mark('last');
  put('turn', 0, 316, -180, 0.26); put('roll', -50, 100, -42); put('roll', 216, 366, 42); run(316);
  run(85);
  return w.end();
};

/** Looping, bosse, grand virage, zero-g roll, deux corkscrews à la suite, virage final. */
function four(slope, [turn1, rise, leg]) {
  const w = writer(), { run, mark, put } = w, e = 9 * rad;
  run(130); mark('loop'); // assez loin de la descente pour qu'un support passe entre les deux
  put('pitch', 0, 540, 360 * Math.cos(e), 0.16); put('roll', 0, 540, 360 * Math.sin(e), 0.16); run(540);
  run(30); mark('hop');
  put('hill', 0, 78, 34); put('hill', 78, 232, -68); put('hill', 232, 310, 34); run(310);
  run(10 + leg); mark('turn');
  put('turn', 0, turn1, 180, 0.3); put('roll', -40, 150, 52); put('roll', turn1 - 150, turn1 + 40, -52); run(turn1);
  run(20); mark('roll');
  put('hill', 0, 140, 34); put('hill', 160, 620, -68); put('hill', 640, 780, 34 + rise); put('roll', 100, 680, 360); run(780);
  run(10); mark('screws');
  for (const L of [440, 420]) { put('pitch', 0, L, 2 * SCREW); put('roll', 0, L, 2 * SCREW); run(L); if (L === 440) run(20); } // plus petits que la boucle : le train y arrive avec moins d'élan
  put('hill', 0, 60, -rise); run(70); mark('last');
  put('turn', 0, 420, 180, 0.26); put('roll', -50, 100, 40); put('roll', 320, 470, -40); run(420);
  run(130);
  return w.end();
}

/** Ferme la boucle : la largeur du grand virage, la hauteur et la ligne droite, pour arriver au pied du lift. */
export function close(path, make, x, keep) {
  const kit = path.map((q) => ({ P: q.slice(0, 3), n: q.slice(3, 6) }));
  let low = keep ? 20 : 0;
  while (keep && kit[low + 1].P[1] < kit[low].P[1]) low++;
  const drop = kit.slice(0, low + 1), foot = kit[kit.length - 1], a0 = keep ? [1, 0, 0] : unit(add(kit[3].P, kit[0].P, -1)), t0 = unit([a0[0], a0[1], 0]), n0 = [-t0[1], t0[0], 0];
  const from = { P: add(kit[low].P, n0, HEART), t: t0, n: n0 }, slope = -Math.asin(t0[1]) / rad;
  const out = (v) => follow({ ...make(-slope, v), from }).map((q) => ({ ...q, P: add(q.P, q.n, -HEART) }));
  for (let k = 0; k < 40; k++) {
    const miss = (v) => { const e = out(v).at(-1); return [e.P[2], e.P[1] - foot.P[1], e.P[0] - foot.P[0]]; }, H = [6, 0.2, 6], r = miss(x), J = [0, 1, 2].map((i) => { const y = [...x]; y[i] += H[i]; return miss(y).map((v, j) => (v - r[j]) / H[i]); });
    if (Math.hypot(...r) < 1e-4) break;
    const A = [0, 1, 2].map((j) => [J[0][j], J[1][j], J[2][j], -r[j]]);
    for (let c = 0; c < 3; c++) { let p = c; for (let q = c; q < 3; q++) if (Math.abs(A[q][c]) > Math.abs(A[p][c])) p = q; [A[c], A[p]] = [A[p], A[c]]; for (let q = 0; q < 3; q++) if (q !== c) { const f = A[q][c] / A[c][c]; for (let z = c; z < 4; z++) A[q][z] -= f * A[c][z]; } }
    x = x.map((v, i) => v + Math.max(-60, Math.min(60, A[i][3] / A[i][i])));
  }
  const list = out(x), end = add(foot.P, list.at(-1).P, -1), N = list.length;
  list.forEach((q, i) => { const u = Math.max(0, (i - N + 200) / 200); q.P = add(q.P, end, u * u * (3 - 2 * u)); });
  const all = drop.concat(list.slice(1)), start = drop.reduce((v, q, i) => v + (i ? dist(q.P, drop[i - 1].P) : 0), 0);
  let s = 0;
  const line = all.map((q, i) => { if (i) s += dist(q.P, all[i - 1].P); const t = unit(add(all[Math.min(all.length - 1, i + 1)].P, all[Math.max(0, i - 1)].P, -1)), d = q.n.reduce((v, w, j) => v + w * t[j], 0); return { P: q.P, t, n: unit(add(q.n, t, -d)), s }; });
  return { line, marks: Object.fromEntries(Object.entries(make(-slope, x).marks).map(([k, v]) => [k, v + start])), found: x, miss: end, slope };
}

/** Le même, avec le passage sous le lift à l'abscisse `x`, là où la ligne du lift a une fente libre de chaque côté. */
function crossing(path, x) {
  const at = (back) => { const r = close(path, under(back), [20, 0, 200], true); return { ...r, x: r.line.find((q) => q.s >= r.marks.under).P[0] }; };
  let a = 0, b = 40, fa = at(a).x - x, got = null;
  for (let k = 0; k < 12; k++) { got = at(b); const fb = got.x - x; if (Math.abs(fb) < 0.05) break; const c = b - (fb * (b - a)) / (fb - fa); a = b; fa = fb; b = c; }
  return { ...got, back: b };
}

export const LAYOUTS = { under: (path) => crossing(path, 270.6), compact: (path) => close(path, compact, [480, 0, 60], false), four: (path) => close(path, four, [980, 0, 60], true) };
