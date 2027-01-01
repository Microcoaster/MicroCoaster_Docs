/* Les tracés des figures (figure-scene.js, page layout/elements). Chacune reste dans ce que les kits font déjà rouler :
   (sauf la flèche et top-hat-launch, qui demandent un launch) moins haute que la descente du Legacy Kit une fois 20 % d'énergie perdus, rayon d'au moins 64 mm (Starter Kit), vrille d'au plus
   0,97 degré par millimètre (Legacy Kit), pas plus de 30 cm entre deux têtes. Sans dépendance : se vérifie avec Node.
   Une figure est une suite de rotations réparties le long de la voie, en degrés, sur [début, fin] en millimètres :
     pitch   le train cabre (vers son propre haut)          roll   il se penche vers sa droite, autour de la heartline
     hill    la voie monte, dans le plan vertical            turn   elle tourne vers la droite, autour de la verticale
   `free` : les valeurs que le solveur règle pour que `want` soit nul au bout du tracé (ou de sa moitié).
   `twin` : la seconde moitié. 'mirror' : son reflet, le train repart d'où il vient ; 'spin' : un demi-tour, il continue tout droit. */

const rad = (d) => (d * Math.PI) / 180, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const turnBy = (v, axis, a) => { const c = Math.cos(a), s = Math.sin(a), x = cross(axis, v), d = dot(axis, v) * (1 - c); return [0, 1, 2].map((i) => v[i] * c + x[i] * s + axis[i] * d); };
const smooth = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
const EASE = 0.36, wave = (u, ease = EASE) => (u <= 0 || u >= 1 ? 0 : (smooth(u / ease) * smooth((1 - u) / ease)) / (1 - ease)); // une rotation vient et s'en va en douceur
export const HEART = 15, STEP = 2;
const LOW = 85; // la voie à plat : juste ce que porte un Support-C debout dans une plateforme

export function follow({ pitch = [], roll = [], hill = [], turn = [], length, from }) {
  let { P, t, n } = from || { P: [0, 0, 0], t: [1, 0, 0], n: [0, 1, 0] };
  const list = [{ P, t, n }], rate = (channel, s) => channel.reduce((x, [a, b, deg, ease]) => x + (rad(deg) * wave((s - a) / (b - a), ease)) / (b - a), 0);
  for (let s = STEP / 2; s < length; s += STEP) {
    const before = t, r = rate(roll, s) * STEP, p = rate(pitch, s) * STEP, h = rate(hill, s) * STEP, w = rate(turn, s) * STEP;
    if (r) n = turnBy(n, t, r);
    if (p) { const b = cross(t, n); t = turnBy(t, b, p); n = turnBy(n, b, p); }
    if (h) { const b = unit(cross(t, [0, 1, 0])); t = turnBy(t, b, h); n = turnBy(n, b, h); }
    if (w) { t = turnBy(t, [0, 1, 0], -w); n = turnBy(n, [0, 1, 0], -w); }
    t = unit(t);
    n = unit(add(n, t, -dot(n, t)));
    P = add(P, unit(add(before, t)), STEP);
    list.push({ P, t, n });
  }
  return list;
}

/** Gauss-Newton, dérivées numériques. */
function solve(def) {
  let x = [...(def.free || [])];
  if (!x.length) return def.make();
  const miss = (v) => { const l = follow(def.make(...v)); return def.want(l[l.length - 1], l); };
  for (let k = 0; k < 60; k++) {
    const r = miss(x), m = x.length, J = x.map((_, i) => { const y = [...x]; y[i] += 0.05; return miss(y).map((v, j) => (v - r[j]) / 0.05); });
    if (Math.hypot(...r) < 1e-7) break;
    const A = J.map((a, i) => [...J.map((b, j) => a.reduce((z, v, q) => z + v * b[q], 0) + (i === j ? 1e-9 : 0)), -a.reduce((z, v, q) => z + v * r[q], 0)]);
    for (let c = 0; c < m; c++) {
      let p = c;
      for (let q = c + 1; q < m; q++) if (Math.abs(A[q][c]) > Math.abs(A[p][c])) p = q;
      [A[c], A[p]] = [A[p], A[c]];
      for (let q = 0; q < m; q++) if (q !== c) { const f = A[q][c] / A[c][c]; for (let z = c; z <= m; z++) A[q][z] -= f * A[c][z]; }
    }
    const d = A.map((row, i) => row[m] / row[i]), big = Math.max(...d.map(Math.abs)), g = big > 12 ? 12 / big : 1;
    x = x.map((v, i) => v + d[i] * g);
  }
  def.found = x.map((v) => Math.round(v * 10) / 10);
  def.miss = Math.hypot(...miss(x));
  return def.make(...x);
}

/** La voie d'une figure : points { P, t, n } au milieu des rails. */
export function lay(def) {
  let list = follow(solve(def));
  if (def.twin) {
    const o = list[list.length - 1], other = list.slice(0, -1).reverse().map((q) => {
      const flip = def.twin === 'mirror' ? (v) => add(v, o.t, -2 * dot(v, o.t)) : (v) => [-v[0], v[1], -v[2]];
      return { P: add(o.P, flip(add(q.P, o.P, -1))), t: flip(q.t).map((v) => -v), n: flip(q.n) };
    });
    list = list.concat(other);
  }
  if (def.back) list = list.reverse().map((q) => ({ P: q.P, t: q.t.map((v) => -v), n: q.n }));
  list = list.map((q) => ({ ...q, P: add(q.P, q.n, -HEART) }));
  const low = Math.min(...list.map((q) => q.P[1]));
  let s = 0;
  list = list.map((q, i) => { if (i) s += Math.hypot(...add(q.P, list[i - 1].P, -1)); return { P: add(q.P, [0, (def.low || LOW) - low, 0]), n: q.n, s }; });
  return list.map((q, i) => { const t = unit(add(list[Math.min(list.length - 1, i + 1)].P, list[Math.max(0, i - 1)].P, -1)); return { ...q, t, n: unit(add(q.n, t, -dot(q.n, t))) }; });
}

const IN = 150, SCREW = 180 / Math.SQRT2; // cabrer et se pencher d'autant : l'enroulement d'un ressort à 45 degrés, qui se retourne en ayant viré d'un quart de tour
const immelmann = { free: [180, 180], make: (p, r) => ({ pitch: [[IN, IN + 300, p]], roll: [[IN + 205, IN + 495, r]], hill: [[IN + 510, IN + 650, -32], [IN + 700, IN + 840, 32]], length: IN + 960 }), want: (e) => [e.t[1], e.t[1] * e.n[1] + (e.t[2] * e.n[0] - e.t[0] * e.n[2])] };

export const FIGURES = {
  camelback: { make: () => ({ hill: [[IN, IN + 170, 44], [IN + 190, IN + 510, -88], [IN + 530, IN + 700, 44]], length: IN * 2 + 700 }) },
  bunny: { make: () => ({ hill: [[90, 190, 34], [190, 390, -68], [390, 570, 64], [570, 750, -60], [750, 910, 56], [910, 1070, -52], [1070, 1160, 26]], length: 1260 }) },
  'double-down': { make: () => ({ hill: [[110, 270, -42], [285, 405, 34], [430, 560, -36], [580, 760, 44]], length: 900 }) },
  'top-hat': { make: () => ({ hill: [[110, 230, 72], [230, 550, -144], [550, 670, 72]], length: 780 }) },
  'top-hat-tall': { make: () => ({ hill: [[110, 330, 80], [345, 725, -160], [740, 960, 80]], length: 1070 }) }, // sous la descente du Legacy Plus
  // 51 m au 1/78 : seul un launch y monte. `pitch` et non `hill` : la voie passe la verticale, et 11 degrés au-delà en descendant.
  'top-hat-launch': { make: () => ({ pitch: [[120, 460, 90], [714.1, 1284.19, -191, 0.2], [1496.1, 1856.1, 101]], length: 1976 }) },
  helix: { make: () => ({ turn: [[130, 890, 360]], roll: [[60, 250, 50], [770, 960, -50]], hill: [[100, 230, -8], [790, 920, 8]], length: 1040 }) },
  's-curve': { make: () => ({ turn: [[110, 330, 62], [330, 690, -124], [690, 910, 62]], roll: [[70, 210, 55], [250, 430, -110], [590, 770, 110], [810, 950, -55]], length: 1020 }) },
  overbank: { twin: 'mirror', free: [105, 80], make: (r, p) => ({ hill: [[60, 190, 25]], roll: [[110, 330, r]], pitch: [[190, 620, p]], length: 410 }), want: (e) => [e.t[0], e.t[1]] },
  corkscrew: { make: () => ({ pitch: [[IN, IN + 520, 2 * SCREW]], roll: [[IN, IN + 520, 2 * SCREW]], length: IN * 2 + 520 }) },
  'zero-g': { make: () => ({ hill: [[90, 230, 33], [250, 730, -66], [750, 890, 33]], roll: [[190, 790, 360]], length: 980 }) },
  immelmann,
  'dive-loop': { ...immelmann, back: true },
  stall: { make: () => ({ hill: [[90, 230, 30], [250, 850, -60], [870, 1010, 30]], roll: [[110, 430, 180], [670, 990, -180]], length: 1100 }) }, // à l'envers, tout droit, le temps du sommet
  'cobra-roll': { twin: 'mirror', free: [180, SCREW, SCREW], make: (p, r, q) => ({ pitch: [[150, 442, p], [408, 657, q]], roll: [[408, 657, r]], length: 666 }), want: (e) => [e.t[0], e.t[1], e.n[0]] },
  'sea-serpent': { twin: 'spin', free: [180, SCREW, SCREW], make: (p, r, q) => ({ pitch: [[150, 442, p], [408, 657, q]], roll: [[408, 657, r]], length: 666 }), want: (e) => [e.t[1], e.n[0], e.n[2]] },
  'heartline-roll': { make: () => ({ roll: [[130, 750, 360]], length: 880 }) },
};
