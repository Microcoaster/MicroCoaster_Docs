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

/** Une équerre : virage au bout du lift, corkscrew le long du second côté, demi-tour, puis une vrille sur le long retour. */
function corner(slope, [back, rise, leg]) {
  const w = writer(), { run, mark, put } = w;
  run(44.28); mark('turn');
  put('turn', 0, 220, 90, 0.3); put('roll', -50, 90, 44); put('roll', 130, 260, -44); run(220);
  run(71.99); mark('screw');
  put('pitch', 0, 450, 2 * SCREW); put('roll', 0, 450, -2 * SCREW); run(450);
  run(65.91); mark('end');
  { const L = 480.62; put('turn', 0, L, 180, 0.25); put('roll', -40, 110, 44); put('roll', L - 110, L + 40, -44); put('hill', -70, 40, 9.44); put('hill', L - 120, L + 20, -14.63); run(L); }
  run(back); mark('inner');
  put('turn', 0, 210, -90, 0.3); put('roll', -40, 90, -36); put('roll', 120, 240, 36); put('hill', 20, 160, 4); run(210);
  run(73.99); mark('roll');
  put('roll', 0, 480, 360); run(480); mark('hop');
  put('hill', 0, 80, 18); put('hill', 80, 220, -36); put('hill', 220, 300, 18 + rise); run(300);
  run(leg); mark('last');
  put('turn', 0, 340, 180, 0.26); put('roll', -50, 100, 42); put('roll', 240, 390, -42); run(340);
  run(90);
  return w.end();
}

/** Un triangle : une vrille sur le premier côté, la pointe en face du lift, et le retour. */
function triangle(slope, [side, rise, leg]) {
  const w = writer(), { run, mark, put } = w, bend = (L, deg, r) => { put('turn', 0, L, deg, 0.2); put('roll', -20, 70, r); put('roll', L - 70, L + 20, -r); run(L); };
  run(4); mark('turn');
  put('hill', 0, 80, -(22 + slope)); put('hill', 130, 250, 22); bend(216.71, 140, 30);
  run(20); mark('roll');
  put('roll', 0, 385, 360); run(385); run(5); mark('tip');
  bend(217.99, 130.82, 34);
  run(240 + side); mark('last');
  put('hill', -200, -40, rise);
  bend(188.61, 360 - 140 - 130.82, 30);
  run(30 + leg);
  return w.end();
}

/** Un escargot : la voie s'enroule sur un tour et demi en se resserrant, ressort par-dessous, puis part en vrille. */
function snail(slope, [wide, rise, leg]) {
  const w = writer(), { run, mark, put } = w, L = 1180 + wide, A = 308.42, B = 552 - A;
  put('hill', 0, 60, -(40 + slope)); run(60);
  put('hill', 0, 130, 38); run(140); mark('coil');
  put('turn', 0, L, A, 0.1); put('turn', L * 0.43, L, B, 0.2); put('roll', -60, 100, 40); put('roll', L * 0.4, L * 0.55, 12); put('roll', L - 120, L + 40, -52);
  put('hill', L * 0.44, L * 0.54, -7); put('hill', L - 50, L + 90, 9); run(L); mark('out');
  put('hill', 60, 200, rise); run(67.9 + leg); mark('roll');
  put('roll', 0, 440, 360); run(440); run(44.6); mark('last');
  put('turn', 0, 300, 168, 0.26); put('roll', -50, 100, 42); put('roll', 200, 350, -42); run(300);
  run(90);
  return w.end();
}

/** Le chas de l'aiguille : un looping, et la voie revient passer au travers. `back` : la ligne droite du retour, réglée pour viser le centre. */
const needle = (back) => (slope, [cross, rise, leg]) => {
  const w = writer(), { run, mark, put } = w, e = 8 * rad, L = 660;
  run(232.31); mark('loop');
  put('pitch', 0, L, 360 * Math.cos(e), 0.12); put('roll', 0, L, 360 * Math.sin(e), 0.12); run(L); mark('exit');
  run(125.11); mark('turn');
  put('hill', -20, 120, 17); put('turn', 0, 420, 180, 0.25); put('roll', -40, 120, 48); put('roll', 300, 460, -48); put('hill', 330, 470, -17); run(420);
  run(back); mark('in');
  put('turn', 0, 210, 90, 0.3); put('roll', -40, 80, 34); put('roll', 130, 250, -34); run(210);
  run(cross / 2); mark('under'); put('hill', 60, 180, -13); run(cross / 2); mark('out');
  put('hill', 200, 320, 10); put('turn', 0, 210, -90, 0.3); put('roll', -40, 80, -34); put('roll', 130, 250, 34); run(210);
  run(40); mark('zero');
  put('hill', 0, 140, 22); put('hill', 140, 420, -50); put('hill', 440, 580, 28 + rise); put('roll', 60, 540, 360); run(580);
  run(leg); mark('last');
  put('turn', 0, 400, -180, 0.26); put('roll', -50, 100, -42); put('roll', 300, 450, 42); run(400);
  run(100);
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

/** Le looping traversé en son centre. */
function threaded(path) {
  const at = (back) => { const q = close(path, needle(back), [20, 0, 200], true), loop = q.line.filter((v) => v.s > q.marks.loop && v.s < q.marks.exit).map((v) => v.P[0]), mid = (Math.min(...loop) + Math.max(...loop)) / 2; return { ...q, gap: q.line.find((v) => v.s >= q.marks.under).P[0] - mid }; };
  let a = 0, b = 60, fa = at(a).gap, got = null;
  for (let n = 0; n < 12; n++) { got = at(b); if (Math.abs(got.gap) < 0.1) break; const c = b - (got.gap * (b - a)) / (got.gap - fa); a = b; fa = got.gap; b = c; }
  return got;
}

/** Le même, avec le passage sous le lift à l'abscisse `x`, là où la ligne du lift a une fente libre de chaque côté. */
function crossing(path, x) {
  const at = (back) => { const r = close(path, under(back), [20, 0, 200], true); return { ...r, x: r.line.find((q) => q.s >= r.marks.under).P[0] }; };
  let a = 0, b = 40, fa = at(a).x - x, got = null;
  for (let k = 0; k < 12; k++) { got = at(b); const fb = got.x - x; if (Math.abs(fb) < 0.05) break; const c = b - (fb * (b - a)) / (fb - fa); a = b; fa = fb; b = c; }
  return { ...got, back: b };
}

export const LAYOUTS = { under: (path) => crossing(path, 270.6), compact: (path) => close(path, compact, [480, 0, 60], false), corner: (path) => close(path, corner, [420, 0, 40], true), triangle: (path) => close(path, triangle, [0, 0, 0], false), needle: threaded, snail: (path) => close(path, snail, [-170, 0, 100], false), four: (path) => close(path, four, [980, 0, 60], true) };
