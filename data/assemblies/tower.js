/* La tour d'un top hat : quatre jambes autour de la voie, larges au sol et serrées en haut, comme un pylône. Des étages réguliers
   les relient : à chaque étage, une grande barre de chaque côté, et entre elles deux barres en travers, derrière la montée et
   derrière la descente. La voie s'y pose par un collier à embout, qui tourne et suit n'importe quelle pente : la tour garde sa
   forme quand la descente rentre sous elle. Un portique, deux poteaux et une barre, tient le sommet.
   `gantry` : à la place, ce nombre de portiques au-dessus d'une voie à l'envers. */

import { V, HEAD, frame } from './rig.js';
import { REACH, SLOT } from './ground.js';

const JA = 7.5, COLLAR = 14.7, SEAT = 32.6; // du rail au milieu de la barre
const LENGTH = { a: 23, b: 37, c: 59, d: 96, e: 156 }, JC = 1.6, long = (s) => [...s].reduce((n, l) => n + LENGTH[l], 0) + JC * (s.length - 1);
const SUITES = []; // toutes les suites de un à cinq tubes
for (const grow = (s, from) => { if (s) SUITES.push(s); if (s.length < 5) for (let i = from; i < 5; i++) grow(s + 'abcde'[i], i); }; !SUITES.length;) grow('', 0);
const suite = (L) => SUITES.reduce((p, q) => { const a = Math.abs(long(q) - L) / L + q.length * 0.004, b = Math.abs(long(p) - L) / L + p.length * 0.004; return a < b ? q : p; });

export function tower(tools, { read, L, base, options }) {
  const legs = [], grounds = [], arms = [], heads = [], stretch = [], S = Array.from({ length: Math.floor(L / 2) }, (_, i) => read(i * 2)), apex = S.reduce((p, q) => (q.P.y > p.P.y ? q : p));
  const rod = (a, b) => { const l = a.distanceTo(b), s = suite(l); stretch.push(Math.round((l / long(s) - 1) * 1000) / 10); tools.tube(a, b, undefined, s); legs.push([a, b]); };
  const mark = tools.mark || (() => {}); // le nom de l'étape en cours, pour le montage animé (tower-scene.js)
  const seat = (q) => q.P.clone().addScaledVector(q.n, -SEAT);
  const head = (q) => { // la tête, et son collier sur une barre le long de Z
    heads.push(Math.round(q.s));
    const step = mark('heads');
    tools.piece('tie-mount', frame(q.P, q.n, q.t));
    tools.piece('hub-b', frame(q.P.clone().addScaledVector(q.n, -HEAD), q.n, q.t));
    tools.piece('joint-f', frame(seat(q), V(0, 0, 1), q.n));
    mark(step);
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
    const step = mark('feet');
    tools.piece(`foot-${model}`, frame(at.clone().setY(0), V(0, 1, 0), hole.side.clone().multiplyScalar(s)));
    tools.base(at.clone().setY(4));
    mark(step);
    grounds.push(at.clone());
    arms.push([root, at.clone()]);
    return at.clone().setY(4 + 5.6 + JA);
  };

  const BAR = 96, half = BAR / 2 + JA, y0 = 4 + 5.6 + JA;
  // Des portiques : la voie à l'envers est suspendue sous une barre, entre deux jambes, le train passe entre elles.
  if (options.gantry) {
    const upside = S.filter((q) => q.n.y < -0.93), x0 = upside[0].P.x, x1 = upside[upside.length - 1].P.x, info = [];
    for (let i = 0; i < options.gantry; i++) {
      const hole = nearest(x0 + ((x1 - x0) * i) / (options.gantry - 1)), q = upside.reduce((p, o) => (Math.abs(seat(o).x - hole.at.x) < Math.abs(seat(p).x - hole.at.x) ? o : p)), c = seat(q);
      for (const z of [1, -1]) {
        const low = ground(hole, z, options.foot), high = V(c.x, c.y, z * half), u = high.clone().sub(low).normalize();
        tools.hinge(low, V(0, -1, 0), u);
        tools.hinge(high, u.clone().negate(), V(0, 0, -z), undefined, V(1, 0, 0));
        rod(low.clone().addScaledVector(u, JA), high.clone().addScaledVector(u, -JA));
      }
      rod(V(c.x, c.y, -BAR / 2), V(c.x, c.y, BAR / 2));
      head(q);
      info.push([Math.round(c.x - hole.at.x), Math.round(c.y)]);
    }
    return { legs, grounds, arms, heads, from: heads[0], to: heads[heads.length - 1], info: { heads, info, stretch } };
  }

  // Les deux flancs, là où la voie est droite à quelques degrés près. `rise(y)` : la voie dont la barre passe à la hauteur y.
  const flank = (way) => {
    const side = S.filter((q) => (q.s - apex.s) * way > 0), steep = side.reduce((p, q) => (q.t.x < p.t.x ? q : p)).t, ramp = way < 0 ? side.reduce((p, q) => (q.t.y > p.t.y ? q : p)).t : steep;
    const line = side.filter((q) => (Math.acos(Math.min(1, q.t.dot(ramp))) * 180) / Math.PI < 7);
    const rise = (y) => { let lo = line[0].s, hi = line[line.length - 1].s; const up = seat(read(lo)).y < seat(read(hi)).y; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (seat(read(m)).y < y === up) lo = m; else hi = m; } return read((lo + hi) / 2); };
    return { rise, high: Math.max(...line.map((q) => seat(q).y)), low: Math.min(...line.map((q) => seat(q).y)) };
  };
  const flanks = [flank(-1), flank(1)], top = options.top || Math.min(...flanks.map((f) => f.high)) - 1, bottom = options.bottom || Math.max(...flanks.map((f) => f.low)) + 2, N = options.floors, floors = Array.from({ length: N }, (_, i) => top - (i * (top - bottom)) / Math.max(1, N - 1));
  // Quatre jambes autour de la voie, larges en bas, serrées en haut, et la même pente des deux côtés du sommet. Au dernier étage
  // elles débordent la voie de MARGIN : les barres en travers tombent entre elles.
  const HALF = 53; // d'une grande barre au milieu : entre elles, un Support-A et un Support-B
  const crown = seat(apex), X = flanks.map(({ rise }) => seat(rise(top)).x), MARGIN = 26, wide = Math.max(crown.x - X[0], X[1] - crown.x) + MARGIN;
  const spread = options.spread || 70, pairs = base.holes.flatMap((a) => base.holes.map((b) => [a, b])).filter(([a, b]) => crown.x - a.at.x > wide && b.at.x - crown.x > wide);
  const cost = ([a, b]) => Math.abs(a.at.x + b.at.x - 2 * crown.x) + 0.5 * Math.abs((b.at.x - a.at.x) / 2 - wide - spread), feet = pairs.reduce((p, q) => (cost(q) < cost(p) ? q : p));
  const frames = [1, -1].map((z, k) => {
    mark(`legs${k}`);
    const sides = feet.map((foot, i) => {
      const w = i ? 1 : -1, low = ground(foot, z, options.foot), high = V(crown.x + w * wide, top, z * HALF), u = high.clone().sub(low).normalize();
      tools.hinge(low, V(0, -1, 0), u);
      tools.hinge(high, u.clone().negate(), V(-w, 0, 0));
      rod(low.clone().addScaledVector(u, JA), high.clone().addScaledVector(u, -JA));
      return { at: (y) => [low.clone().lerp(high, (y - low.y) / (high.y - low.y)), u] };
    });
    rod(V(crown.x - wide + JA, top, z * HALF), V(crown.x + wide - JA, top, z * HALF));
    mark('along');
    for (const y of floors.slice(1)) link(sides[0].at(y), sides[1].at(y));
    return sides;
  });
  // À chaque étage, une barre en travers derrière la montée, une autre derrière la descente, d'une grande barre à l'autre.
  mark('across');
  for (const y of floors) for (const { rise } of flanks) {
    const q = rise(y), on = (sides) => { const a = sides[0].at(y)[0], b = sides[1].at(y)[0], d = b.clone().sub(a).normalize(); return [a.clone().lerp(b, (seat(q).x - a.x) / (b.x - a.x)), d]; };
    link(on(frames[0]), on(frames[1]));
    head(q);
  }
  // Le sommet : une barre sur deux poteaux, debout sur les deux grandes barres du dernier étage.
  mark('portal');
  rod(V(crown.x, crown.y, -BAR / 2), V(crown.x, crown.y, BAR / 2));
  head(apex);
  for (const z of [1, -1]) {
    const K = V(crown.x, top, z * HALF), hang = V(crown.x, crown.y, z * half), u = hang.clone().sub(K).normalize(), pin = K.clone().addScaledVector(u, COLLAR);
    tools.piece('joint-b', frame(K, V(1, 0, 0), u));
    tools.piece('joint-a', frame(pin.clone().addScaledVector(u, JA), u.clone().negate(), V(0, 0, 1)));
    tools.hinge(hang, u.clone().negate(), V(0, 0, -z), undefined, V(1, 0, 0));
    rod(pin.clone().addScaledVector(u, JA), hang.clone().addScaledVector(u, -JA));
  }
  mark('posts');
  heads.sort((a, b) => a - b);
  return { legs, grounds, arms, heads, from: heads[0], to: heads[heads.length - 1], info: { feet: feet.map((h) => Math.round(h.at.x - crown.x)), wide: Math.round(wide), range: flanks.map((f) => [f.low, f.high].map(Math.round)), heads, stretch, floors: floors.map(Math.round), crown: Math.round(crown.y) } };
}
