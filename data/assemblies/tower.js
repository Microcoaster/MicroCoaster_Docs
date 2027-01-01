/* Ce qui porte un grand top hat : quatre jambes droites qui partent d'une barre sous le sommet et s'ouvrent jusqu'au sol, de part et
   d'autre du train. De chaque côté, une barre entre deux jambes tient la voie, là où la jambe passe derrière elle.
   `quad` : [le pied, la hauteur visée de la barre], côté montée puis côté descente ; `tips` : où les jambes prennent la barre du haut.
   `gantry` : à la place, ce nombre de portiques au-dessus d'une voie à l'envers. */

import { V, HEAD, frame } from './rig.js';
import { REACH, SLOT } from './ground.js';
import { seat as spot } from './stand.js';

const JA = 7.5, COLLAR = 14.7, SEAT = 32.6; // du rail au milieu de la barre
const LENGTH = { a: 23, b: 37, c: 59, d: 96, e: 156 }, JC = 1.6, long = (s) => [...s].reduce((n, l) => n + LENGTH[l], 0) + JC * (s.length - 1);
const SUITES = []; // toutes les suites de un à cinq tubes
for (const grow = (s, from) => { if (s) SUITES.push(s); if (s.length < 5) for (let i = from; i < 5; i++) grow(s + 'abcde'[i], i); }; !SUITES.length;) grow('', 0);
export const suite = (L) => SUITES.reduce((p, q) => { const a = Math.abs(long(q) - L) / L + q.length * 0.004, b = Math.abs(long(p) - L) / L + p.length * 0.004; return a < b ? q : p; });

export function tower(tools, { read, L, base, options }) {
  const legs = [], grounds = [], arms = [], heads = [], stretch = [], plan = [], S = Array.from({ length: Math.floor(L / 2) }, (_, i) => read(i * 2)), apex = S.reduce((p, q) => (q.P.y > p.P.y ? q : p));
  const rod = (a, b) => { const l = a.distanceTo(b), s = suite(l); stretch.push(Math.round((l / long(s) - 1) * 1000) / 10); tools.tube(a, b, undefined, s); legs.push([a, b]); return s; };
  const mark = tools.mark || (() => {}); // le nom de l'étape en cours, pour un montage animé (raise.js)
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
    return rod(p.clone().addScaledVector(u, JA), q.clone().addScaledVector(u, -JA));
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
      const two = [];
      for (const z of [1, -1]) {
        const low = ground(hole, z, options.foot), high = V(c.x, c.y, z * half), u = high.clone().sub(low).normalize();
        tools.hinge(low, V(0, -1, 0), u);
        tools.hinge(high, u.clone().negate(), V(0, 0, -z), undefined, V(1, 0, 0));
        two.push(rod(low.clone().addScaledVector(u, JA), high.clone().addScaledVector(u, -JA)));
      }
      plan.push({ s: q.s, y: q.P.y, kind: 'gantry', tubes: two[0], ...(two[1] !== two[0] && { other: two[1] }), bar: rod(V(c.x, c.y, -BAR / 2), V(c.x, c.y, BAR / 2)), foot: options.foot, at: spot(base, hole, Math.sign(hole.side.z)) });
      head(q);
      info.push([Math.round(c.x - hole.at.x), Math.round(c.y)]);
    }
    return { legs, grounds, arms, heads, from: heads[0], to: heads[heads.length - 1], info: { heads, info, stretch }, plan };
  }

  // La pyramide : quatre jambes droites, du sommet jusqu'au sol, et de chaque côté une barre qui porte la voie.
  const top = seat(apex), info = [];
  mark('crown');
  plan.push({ s: apex.s, y: apex.P.y, kind: 'crown', tubes: rod(V(top.x, top.y, -BAR / 2), V(top.x, top.y, BAR / 2)) });
  const sides = options.quad.map(([x, level], k) => {
    const way = k ? 1 : -1;
    const pair = [1, -1].map((z) => {
      mark(`legs${k}`);
      const low = ground(nearest(x), z, options.foot), K = V(top.x, top.y, z * (options.tips || [40.5, 27])[k]), e = low.clone().sub(K).setZ(0).normalize(), pin = K.clone().addScaledVector(e, COLLAR), u = low.clone().sub(pin).normalize();
      tools.piece('joint-b', frame(K, V(0, 0, 1), e));
      tools.piece('joint-a', frame(pin.clone().addScaledVector(u, JA), u.clone().negate(), e.clone().cross(V(0, 0, 1)).normalize()));
      tools.hinge(low, V(0, -1, 0), u.clone().negate());
      const tubes = rod(low.clone().addScaledVector(u, -JA), pin.clone().addScaledVector(u, JA));
      return { tubes, at: (y) => [low.clone().lerp(pin, (y - low.y) / (pin.y - low.y)), u.clone().negate()] };
    });
    mark(`bar${k}`);
    const gap = (q) => seat(q).x - pair[0].at(seat(q).y)[0].x, near = S.filter((q) => (q.s - apex.s) * way > 30 && Math.abs(seat(q).y - level) < 90), q = near.reduce((p, o) => (Math.abs(gap(o)) < Math.abs(gap(p)) ? o : p)), y = seat(q).y;
    plan.push({ s: q.s, y: q.P.y, kind: 'rung', bar: link(pair[0].at(y), pair[1].at(y)), tubes: pair[0].tubes, foot: options.foot, at: spot(base, nearest(x), 1) });
    head(q);
    info.push([Math.round(nearest(x).at.x), Math.round(y), Math.round(gap(q) * 10) / 10]);
    return pair;
  });
  head(apex);
  mark('posts');
  heads.sort((a, b) => a - b);
  return { legs, grounds, arms, heads, from: heads[0], to: heads[heads.length - 1], info: { info, heads, stretch }, plan };
}
