/* La boucle des supports (directive ::assembly) :
     track-sag   deux voies identiques, le même train : un support tous les 15 cm devant, trois supports seulement derrière
   La voie est une poutre continue posée sur ses têtes ; sa flèche vient de la charge des quatre véhicules (différences finies),
   la même raideur pour les deux. Une seule échelle, exagérée, pour que la flexion se voie. Le train de la voie qui plie perd de la vitesse. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, HEAD, clamp, smooth, rig, reader, open } from './rig.js';

const LONG = 1862.8, H = 9.42, HIGH = 118, FLEX = 17, NEAR = 115, FAR = -115;

/** La flèche de chaque point pour une charge en chaque point : l'inverse de la raideur, les têtes bloquées. */
function supple(n, held) {
  const K = Array.from({ length: n }, () => new Float64Array(2 * n));
  for (let i = 1; i < n - 1; i++) [[i - 1, 1], [i, -2], [i + 1, 1]].forEach(([r, a], _, row) => row.forEach(([c, b]) => { K[r][c] += a * b; }));
  for (const h of held) { K[h].fill(0); for (let r = 0; r < n; r++) K[r][h] = 0; K[h][h] = 1; }
  for (let i = 0; i < n; i++) K[i][n + i] = held.includes(i) ? 0 : 1;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(K[r][c]) > Math.abs(K[p][c])) p = r;
    [K[c], K[p]] = [K[p], K[c]];
    const d = K[c][c];
    for (let x = c; x < 2 * n; x++) K[c][x] /= d;
    for (let r = 0; r < n; r++) if (r !== c && K[r][c]) { const k = K[r][c]; for (let x = c; x < 2 * n; x++) K[r][x] -= k * K[c][x]; }
  }
  return K.map((row) => row.slice(n));
}

function sag(kit) {
  const set = stage(kit, { fov: 14 }, V(), 0, { models: /^$/, shade: 1050 }), { scene, camera, look, paint } = set, tools = rig(kit, set);
  const n = Math.round(LONG / H) + 1, step = LONG / (n - 1), cars = kit.legacy.train.vehicles, x0 = -LONG / 2;
  const make = (z, seats) => {
    const names = Array(40).fill('a'), row = tools.line(-40 * 22.9, names, z), held = [];
    // Les trous des plateformes sont au pas de 45,8 mm : huit supports tous les trois trous, ou trois seulement.
    // Les deux voies ont un support à chaque bout : sans lui, le bout libre plie comme un plongeoir.
    row.seats.forEach((seat, i) => { if (!seats.includes(i)) return; const k = Math.round((seat.x - x0) / step); held.push(k); tools.support({ P: V(seat.x, HIGH, z), t: V(1, 0, 0), n: V(0, 1, 0) }, seat, seats.length < 8 ? paint.fresh : paint.built); });
    const G = supple(n, held), at = new Float64Array(n), points = Array.from({ length: n }, (_, i) => ({ P: V(x0 + i * step, HIGH, z), t: V(1, 0, 0), n: V(0, 1, 0), s: i * step, k: 0 }));
    const line = tools.track(points, { count: n - 1, at: (u) => reader(points)(u * LONG) }), train = tools.train();
    const bend = (s) => { // la voie sous le train dont le milieu est en `s`
      at.fill(0);
      for (const v of cars) { const x = (s + v + 55) / step, i = Math.floor(x), f = x - i; if (i < 0 || i > n - 2) continue; for (let k = 0; k < n; k++) at[k] += G[k][i] * (1 - f) + G[k][i + 1] * f; }
      return Math.max(...at);
    };
    return { z, held, points, line, train, bend, at };
  };
  const good = make(NEAR, [0, 2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35, 38, 39]), poor = make(FAR, [0, 9, 20, 31, 39]), first = poor.held[0] * step, last = poor.held[poor.held.length - 1] * step;
  // L'échelle : la plus grande flèche de la voie mal tenue, entre ses têtes.
  let worst = 0;
  for (let s = first; s <= last; s += 12) worst = Math.max(worst, poor.bend(s));
  const scale = FLEX / worst;
  const draw = (way, s, seen) => {
    way.bend(s);
    way.points.forEach((q, i) => { q.P.y = HIGH - way.at[i] * scale; });
    way.points.forEach((q, i) => { const a = way.points[Math.max(0, i - 1)].P, b = way.points[Math.min(n - 1, i + 1)].P; q.t = b.clone().sub(a).normalize(); q.n = V(-q.t.y, q.t.x, 0); q.b = null; });
    const read = reader(way.points);
    way.line.trace(way.points, (u) => read(u * LONG));
    way.train.show(seen);
    if (seen) way.train.place(open(kit, way.points).poses(s + 55, kit.legacy.train));
  };
  // L'allure : la même au départ ; la voie qui plie en prend un peu à chaque portée.
  const V0 = 330, IN = 150, OUT = LONG - 150, DT = 0.01, tables = [good, poor].map((way) => {
    const t = [IN];
    let v = V0;
    while (t[t.length - 1] < OUT && t.length < 3000) { const s = t[t.length - 1]; if (way === poor && s > first && s < last) v = Math.max(120, v - (75 * (way.bend(s) / worst)) * DT * 1.5); t.push(s + v * DT); }
    return t;
  });
  const total = Math.round((tables[1].length * DT + 0.25) * 10) / 10, STILL = 2.05, c = V(-16, 60, 0);
  const pose = (time) => {
    const t = time >= total ? STILL : time;
    [good, poor].forEach((way, k) => { const s = tables[k][Math.min(tables[k].length - 1, Math.round(t / DT))]; draw(way, s, s > 58 && s < LONG - 75); });
    look(c.clone().addScaledVector(V(-0.42, 0.62, 1).normalize(), 3150), c);
  };
  return { scene, camera, pose, total, done: total, blur: 4, fps: 20, info: { held: [good.held, poor.held], ratio: worst, end: tables.map((t) => t.length * DT) } };
}

export const SAG = { 'track-sag': sag };
