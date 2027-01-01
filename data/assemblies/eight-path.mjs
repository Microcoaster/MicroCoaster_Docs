/* Huit inversions sous un lift de 83 cm (circuit-scene.js, page layout/eight-inversions) : looping, dive loop, zero-g roll, cobra roll, looping et
   deux corkscrews, dans l'ordre des grands coasters à huit inversions. Les réglages `X` viennent d'une recherche : boucle fermée, aucun
   croisement à moins de 62 mm, rayons d'au moins 61 mm. Sans dépendance : se vérifie avec Node. */

import { follow, HEART } from './figure-paths.mjs';

const rad = Math.PI / 180, SC = 180 / Math.SQRT2, add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), len = (a) => Math.hypot(...a), unit = (a) => a.map((v) => v / len(a));
const X = { fall: 533.120093, l1: 597.621124, e1: -12.333498, d0: 230.854543, dv: -144.903081, dh: 23.802219, dr: 0, dl: 411.890745, dp: 0, zy: 58.843378, zr: -0.000857, cs: 1, g1: -35.095742, gz: 334.256234, g2: 200.465603, l2: 484.756784, e2: 10.9164, k1: 1, leg: -66.646407, w: 352.547283, ws: 1, wh: -4.476545, k2: -1, back: 818.412208, rise: -2.405264, f: 269.331112, fs: -1 };
let slope = 0;

// Une moitié de cobra roll ; l'autre est son reflet.
const CO = { A: 312, B: 258, O: 36 };
const half = ([p, r, q], g = 1) => follow({ pitch: [[0, CO.A, p], [CO.A - CO.O, CO.A + CO.B, q]], roll: [[CO.A - CO.O, CO.A + CO.B, r * g]], length: CO.A + CO.B + 8 });
let CA = [150, 110, 90];
for (let k = 0; k < 80; k++) { const f = (v) => { const e = half(v).at(-1); return [e.t[0], e.t[1], e.n[0]]; }, q = f(CA); if (len(q) < 1e-9) break; const J = [0, 1, 2].map((i) => { const y = [...CA]; y[i] += 0.02; return f(y).map((v, j) => (v - q[j]) / 0.02); }), M = [0, 1, 2].map((j) => [J[0][j], J[1][j], J[2][j], -q[j]]);
  for (let c = 0; c < 3; c++) { let p = c; for (let w = c; w < 3; w++) if (Math.abs(M[w][c]) > Math.abs(M[p][c])) p = w; [M[c], M[p]] = [M[p], M[c]]; for (let w = 0; w < 3; w++) if (w !== c) { const g = M[w][c] / M[c][c]; for (let z = c; z < 4; z++) M[w][z] -= g * M[c][z]; } } CA = CA.map((v, i) => v + Math.max(-10, Math.min(10, M[i][3] / M[i][i]))); }


function make(x) {
  const c = { pitch: [], roll: [], hill: [], turn: [] }, marks = []; let s = 0;
  const run = (L) => { s += L; }, mark = (m) => marks.push([m, s]), put = (k, p, q, deg, e) => c[k].push([s + p, s + q, deg, e]);
  const bend = (L, deg, bank, e = 0.25) => { const g = Math.sign(deg); put('turn', 0, L, deg, e); put('roll', -40, 110, g * bank); put('roll', L - 110, L + 40, -g * bank); run(L); };
  const loop = (L, lean, e = 0.14) => { put('pitch', 0, L, 360 * Math.cos(lean * rad), e); put('roll', 0, L, 360 * Math.sin(lean * rad), e); run(L); };
  mark('descente'); put('hill', 0, 110, -(68 - slope)); run(110 + x.fall); put('hill', 0, 300, 68); run(300); run(20);
  mark('looping 1'); loop(x.l1, x.e1); run(30);
  run(x.g1); mark('dive loop'); bend(x.d0, x.dv, 25, 0.3); put('hill', -20, 120, x.dh); run(130);
  put('roll', 0, 290, 180 + x.dr); put('pitch', 250, 250 + x.dl, 180 + x.dh + x.dp); run(250 + x.dl); run(20);
  mark('zero-g'); put('turn', 0, 240, -x.dv, 0.3); put('hill', 0, 140, 36); put('hill', 160, 560, -72); put('hill', 580, 720, 36 + x.zr); put('roll', 90, 630, -360); run(740 + x.gz);
  mark('cobra roll'); { const [p, r, q] = CA, { A, B, O } = CO, H = A + B + 8; put('pitch', 0, A, p); put('pitch', A - O, A + B, q); put('roll', A - O, A + B, r * x.cs); run(H);
    put('pitch', 8, 8 + B + O, q); put('roll', 8, 8 + B + O, -r * x.cs); put('pitch', 8 + B, 8 + A + B, p); run(H); } run(25);
  mark('looping 2'); run(x.g2); loop(x.l2, x.e2); run(40);
  mark('corkscrew 1'); put('pitch', 0, 460, 2 * SC); put('roll', 0, 460, 2 * SC * x.k1); run(460); run(x.leg);
  mark('virage'); bend(x.w, 180 * x.ws, 48); put('hill', x.w * 0.3 - x.w, x.w * 0.6 - x.w, x.wh); put('hill', x.w * 0.65 - x.w, 0, -x.wh); run(20);
  mark('corkscrew 2'); put('pitch', 0, 440, 2 * SC); put('roll', 0, 440, 2 * SC * x.k2); run(440); put('hill', 0, 120, x.rise); run(x.back);
  mark('virage final'); bend(x.f, 180 * x.fs, 42); run(100);
  return { ...c, marks, length: Math.round(s / 2) * 2 };
}

/** `path` : les deux bouts de la voie, à la sortie et au pied du lift. Rend [{ P, t, n, s }] et les repères. */
export function eight(path) {
  const n0 = path[0].slice(3, 6), t0 = [n0[1], -n0[0], 0], foot = path[path.length - 1].slice(0, 3);
  slope = Math.asin(-t0[1]) / rad;
  const m = make(X), list = follow({ ...m, from: { P: add(path[0].slice(0, 3), n0, HEART), t: t0, n: n0 } }).map((q) => ({ ...q, P: add(q.P, q.n, -HEART) })), end = add(foot, list[list.length - 1].P, -1), N = list.length;
  list.forEach((q, i) => { const u = Math.max(0, (i - N + 200) / 200); q.P = add(q.P, end, u * u * (3 - 2 * u)); });
  let s = 0;
  const line = list.map((q, i) => { if (i) s += len(add(q.P, list[i - 1].P, -1)); const t = unit(add(list[Math.min(N - 1, i + 1)].P, list[Math.max(0, i - 1)].P, -1)); return { P: q.P, t, n: unit(add(q.n, t, -dot(q.n, t))), s }; });
  const key = { 'looping 1': 'loop', 'dive loop': 'dive', 'zero-g': 'zero', 'cobra roll': 'cobra', 'looping 2': 'loop2', 'corkscrew 1': 'screw', virage: 'turn', 'corkscrew 2': 'screw2', 'virage final': 'last' };
  return { line, marks: Object.fromEntries(m.marks.filter(([k]) => key[k]).map(([k, v]) => [key[k], v])), miss: end };
}
