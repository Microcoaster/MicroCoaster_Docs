/* La tour d'un top hat de launch : deux grands cadres en A, un derrière la montée, un derrière la descente, reliés entre eux.
   Chaque cadre a deux jambes sur des pieds écartés et des barres en travers ; la voie se pose sur ces barres par un collier à
   embout, qui tourne autour de la barre et suit donc n'importe quelle pente. Un chevalet tient le sommet, quatre jambes de
   force descendent vers l'avant et l'arrière. Mêmes pièces que la flèche (spike-scene.js). */

import { V, HEAD, frame } from './rig.js';
import { REACH, SLOT } from './ground.js';

const JA = 7.5, COLLAR = 14.7, SEAT = 32.6; // du rail au milieu de la barre
const LENGTH = { a: 23, b: 37, c: 59, d: 96, e: 156 }, JC = 1.6, long = (s) => [...s].reduce((n, l) => n + LENGTH[l], 0) + JC * (s.length - 1);
const SUITES = []; // toutes les suites de un à cinq tubes
for (const grow = (s, from) => { if (s) SUITES.push(s); if (s.length < 5) for (let i = from; i < 5; i++) grow(s + 'abcde'[i], i); }; !SUITES.length;) grow('', 0);
const suite = (L) => SUITES.reduce((p, q) => { const a = Math.abs(long(q) - L) / L + q.length * 0.004, b = Math.abs(long(p) - L) / L + p.length * 0.004; return a < b ? q : p; });

export function tower(tools, { read, L, base }) {
  const legs = [], grounds = [], arms = [], heads = [], stretch = [], S = Array.from({ length: Math.floor(L / 2) }, (_, i) => read(i * 2)), apex = S.reduce((p, q) => (q.P.y > p.P.y ? q : p));
  const rod = (a, b) => { const l = a.distanceTo(b), s = suite(l); stretch.push(Math.round((l / long(s) - 1) * 1000) / 10); tools.tube(a, b, undefined, s); legs.push([a, b]); };
  const seat = (q) => q.P.clone().addScaledVector(q.n, -SEAT);
  const head = (q) => { // la tête, et son collier sur une barre le long de Z
    heads.push(Math.round(q.s));
    tools.piece('tie-mount', frame(q.P, q.n, q.t));
    tools.piece('hub-b', frame(q.P.clone().addScaledVector(q.n, -HEAD), q.n, q.t));
    tools.piece('joint-f', frame(seat(q), V(0, 0, 1), q.n));
  };
  /** Un tube entre deux autres, tenu par un collier à chaque bout : [point de l'axe, direction de l'axe]. */
  const link = ([K, a], [M, b]) => {
    let p = K.clone(), q = M.clone();
    const out = (from, axis, to) => { const e = to.clone().sub(from); return e.addScaledVector(axis, -e.dot(axis)).normalize(); };
    for (let i = 0; i < 12; i++) { p = K.clone().addScaledVector(out(K, a, q), COLLAR); q = M.clone().addScaledVector(out(M, b, p), COLLAR); }
    const u = q.clone().sub(p).normalize();
    for (const [at, axis, pin, w] of [[K, a, p, u.clone().negate()], [M, b, q, u]]) {
      const e = pin.clone().sub(at).normalize();
      tools.piece('joint-b', frame(at, axis, e));
      tools.piece('joint-a', frame(pin.clone().addScaledVector(w, -JA), w, e.clone().cross(axis).normalize()));
    }
    rod(p.clone().addScaledVector(u, JA), q.clone().addScaledVector(u, -JA));
  };
  const nearest = (x) => base.holes.reduce((p, q) => (Math.abs(q.at.x - x) < Math.abs(p.at.x - x) ? q : p));
  /** Un pied et son Fundament, au bout de la fente du trou `hole` ; rend le boulon du coude. */
  const ground = (hole, z, model) => {
    const s = Math.sign(hole.side.z) * z, root = hole.at.clone().addScaledVector(hole.side, s * SLOT), at = hole.at.clone().addScaledVector(hole.side, s * (SLOT + REACH[model]));
    hole.slots[s] = true;
    tools.piece(`foot-${model}`, frame(at.clone().setY(0), V(0, 1, 0), hole.side.clone().multiplyScalar(s)));
    tools.base(at.clone().setY(4));
    grounds.push(at.clone());
    arms.push([root, at.clone()]);
    return at.clone().setY(4 + 5.6 + JA);
  };

  // Un cadre : ses têtes sont aux abscisses `spots`, la plus haute d'abord ; `lower` : ses barres sans tête, en hauteur.
  const BAR = 96, half = BAR / 2 + JA;
  const build = (spots, lower) => {
    const seats = spots.map((s) => seat(read(s))), top = seats[0], last = seats[seats.length - 1], slope = (top.x - last.x) / (top.y - last.y), y0 = 4 + 5.6 + JA, foot = nearest(top.x + (y0 - top.y) * slope), miss = foot.at.x - (top.x + (y0 - top.y) * slope);
    const sides = [1, -1].map((z) => {
      const low = ground(foot, z, 'd'), high = V(top.x, top.y, z * half), u = high.clone().sub(low).normalize();
      tools.hinge(low, V(0, -1, 0), u);
      tools.hinge(high, u.clone().negate(), V(0, 0, -z), undefined, V(1, 0, 0));
      rod(low.clone().addScaledVector(u, JA), high.clone().addScaledVector(u, -JA));
      return { low, high, u, at: (y) => [low.clone().lerp(high, (y - low.y) / (high.y - low.y)), u] };
    });
    rod(V(top.x, top.y, -BAR / 2), V(top.x, top.y, BAR / 2));
    for (const y of [...seats.slice(1).map((p) => p.y), ...lower]) link(sides[0].at(y), sides[1].at(y));
    spots.forEach((s) => head(read(s)));
    const drift = seats.map((p) => Math.round((p.x - sides[0].at(p.y)[0].x) * 10) / 10);
    return { sides, top, foot, miss, drift };
  };
  // Le haut d'un cadre : là où la voie n'est plus qu'à quelques degrés de sa pente droite.
  const after = S.filter((q) => q.s > apex.s), end = after.reduce((p, q) => (q.t.x < p.t.x ? q : p)).t, off = (q, t) => (Math.acos(Math.min(1, q.t.dot(t))) * 180) / Math.PI;
  const upTop = S.filter((q) => q.s < apex.s && off(q, V(0, 1, 0)) < 7).pop().s, downTop = after.find((q) => off(q, end) < 6).s;
  const up = build([upTop, upTop - 150, upTop - 300], [130]), down = build([downTop, downTop + 130, downTop + 260], [130]);

  // D'un cadre à l'autre : une barre et une diagonale par étage, de chaque côté.
  const gap = (y) => down.sides[0].at(y)[0].x - up.sides[0].at(y)[0].x, level = (tube) => { let a = 30, b = up.top.y; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (gap(m) < long(tube) + 2 * (COLLAR + JA)) a = m; else b = m; } return a; };
  const floors = [...['c', 'd', 'ad'].map(level), Math.min(up.top.y, down.top.y) - 27]; // là où l'écart des jambes vaut juste un tube du kit
  for (const i of [0, 1]) {
    for (const y of floors) link(up.sides[i].at(y), down.sides[i].at(y));
    for (let k = 0; k < 2; k++) {
      const [a, b] = [up.sides[i], down.sides[i]], [p, q] = k % 2 ? [a, b] : [b, a], A = p.at(floors[k] + 26);
      let best = null;
      for (let d = 24; d < 60; d += 0.5) { const B = q.at(floors[k + 1] - d), l = A[0].distanceTo(B[0]) - 2 * JA - 2, e = Math.abs(l / long(suite(l)) - 1) * 100 + d * 0.02; if (!best || e < best.e) best = { e, B }; }
      link(A, best.B);
    }
  }
  // Le sommet : une barre tenue par quatre jambes, sur les deux barres du haut.
  const crown = seat(apex), Z = V(0, 0, 1), on = (p, z) => [V(p.x, p.y, z), Z];
  rod(on(crown, -BAR / 2)[0], on(crown, BAR / 2)[0]);
  head(apex);
  for (const z of [1, -1]) { link(on(crown, z * 21), on(up.top, z * 21)); link(on(crown, z * 37), on(down.top, z * 37)); }
  // Les jambes de force, vers l'avant et vers l'arrière.
  for (const [f, way] of [[up, -1], [down, 1]]) {
    const hole = nearest(f.foot.at.x + way * 250);
    for (const side of f.sides) {
      const z = Math.sign(side.low.z), low = ground(hole, z, 'd'), [K, a] = side.at(265), e = low.clone().sub(K);
      e.addScaledVector(a, -e.dot(a)).normalize();
      const pin = K.clone().addScaledVector(e, COLLAR), u = pin.clone().sub(low).normalize(), h = e.clone().cross(a).normalize();
      tools.piece('joint-b', frame(K, a, e));
      tools.piece('joint-a', frame(pin.clone().addScaledVector(u, -JA), u, h));
      tools.hinge(low, V(0, -1, 0), u, undefined, h);
      rod(low.clone().addScaledVector(u, JA), pin.clone().addScaledVector(u, -JA));
    }
  }
  heads.sort((a, b) => a - b);
  return { legs, grounds, arms, heads, from: heads[0], to: heads[heads.length - 1], info: { heads, miss: [up.miss, down.miss], feet: [up.foot.at.x, down.foot.at.x], drift: [up.drift, down.drift], stretch, floors: floors.map(Math.round), tops: [up.top.y, down.top.y, crown.y].map(Math.round) } };
}
