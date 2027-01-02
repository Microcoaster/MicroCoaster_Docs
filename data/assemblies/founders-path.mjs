/* Un circuit complet pour la Founders Edition (founders-circuit.js, page founders/layout), dans l'ordre de celui des photos :
   la descente en virage, un grand looping, un plus petit, une bosse, une hélice, le segment de freinage et la courbe basse qui
   ramène au lift. Une proposition de la documentation. Sans dépendance : se vérifie avec Node. */

import { follow, HEART, STEP } from './figure-paths.mjs';
import { close } from './layout-paths.mjs';

const rad = Math.PI / 180, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/* Réglages trouvés par recherche : boucle fermée, 66 mm au moins entre deux voies, 85 mm autour du lift. */
export const SET = { slope: 38.1, fall: 399.636, bank: 52, one: 601.6, lean1: 7.4, two: 458.2, lean2: 11.1, gap: 25.9, lead: 109, home: 114.2, pre: 9.2, side: 1, sink: 8.545, up: 40, high: 100, coil: 640, brake: 200, last: 548.3, dip: 0.770 };

/** Le tour, de la crête à la voie basse qui arrive au bloc du lift. */
export const tour = (x = SET) => (slope, [turn1, rise, leg]) => {
  const c = { pitch: [], roll: [], hill: [], turn: [] }, marks = {}; let s = 0;
  const run = (L) => { s += L; }, mark = (m) => { marks[m] = s; }, put = (k, a, b, deg, e) => c[k].push([s + a, s + b, deg, e]);
  run(2); mark('drop');
  put('hill', 0, 150, -x.slope); run(x.lead);
  put('turn', 0, turn1, 180, 0.3); put('roll', -60, 110, x.bank); put('roll', turn1 - 120, turn1 + 30, -x.bank);
  put('hill', 150 - x.lead + x.fall, 340 - x.lead + x.fall, x.slope); run(Math.max(turn1 + 40, x.fall + 350 - x.lead));
  const loop = (L, e) => { put('pitch', 0, L, 360 * Math.cos(e * rad), 0.14); put('roll', 0, L, 360 * Math.sin(e * rad), 0.14); run(L); };
  run(x.pre); mark('loop'); loop(x.one, x.lean1); run(x.gap);
  mark('loop2'); loop(x.two, x.lean2); run(20);
  mark('hop'); put('hill', 0, 110, x.up); put('hill', x.high, x.high + 130, -x.up - x.sink); run(x.high + 130);
  mark('helix'); put('turn', 0, x.coil, 360 * x.side, 0.14); put('roll', -50, 90, 40 * x.side); put('roll', x.coil - 90, x.coil + 50, -40 * x.side); put('hill', x.coil - 60, x.coil + 60, x.sink + rise); run(x.coil + 60);
  run(leg); mark('brake'); run(x.brake); run(30);
  mark('last'); put('turn', 0, x.last, 180, 0.24); put('roll', -40, 90, 34); put('roll', x.last - 90, x.last + 40, -34); put('hill', 0, 150, -rise - x.dip); put('hill', x.last - 170, x.last - 20, x.dip); run(x.last);
  run(x.home);
  return { ...c, marks, length: Math.round(s / STEP) * STEP };
};

/** `path` : la crête, l'arrivée basse, puis les points de la voie qui descend dans le bloc du lift. */
export function founders(path, x = SET, guess = [1015, 0, 11]) {
  const [top, low] = path, ahead = [0, 2, 4, 6].map((d) => [top[0] + top[4] * d, top[1] - top[3] * d, ...top.slice(2)]); // la direction à la crête, pour close()
  const got = close([...ahead, low], tour(x), guess, false), line = got.line;
  for (const q of path.slice(2)) { const P = q.slice(0, 3), n = q.slice(3, 6); line.push({ P, n, t: [n[1], -n[0], 0], s: line.at(-1).s + dist(P, line.at(-1).P) }); }
  got.marks = Object.fromEntries(Object.entries(tour(x)(0, got.found).marks).map(([k, v]) => [k, line[Math.round(v / STEP)].s])); // la voie est plus longue que l'axe du train : les repères se lisent sur elle
  return got;
}
