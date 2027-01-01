/* Ce qui porte un top hat, comme sur les vrais coasters : un ou deux mâts debout sous la voie, du sol au sommet, des bras courts du mât à
   la voie, une barre d'un mât à l'autre, et de longues jambes obliques qui s'écartent jusqu'au sol, de part et d'autre du train.
   `gantry` : à la place, ce nombre de portiques au-dessus d'une voie à l'envers. */

import { V, HEAD, BOLT, frame } from './rig.js';
import { FLOOR, REACH, SLOT } from './ground.js';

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

  // Les mâts, debout dans la base, le sommet de la voie posé dessus. `arms` : [mât, côté de la voie, tubes du bras].
  const Y = V(0, 1, 0), DOWN = V(0, -1, 0), Z = V(0, 0, 1), crest = S.filter((q) => q.n.y > 0.2 && q.P.y > apex.P.y - 120), masts = options.masts.map((x, k) => {
    mark(`mast${k}`);
    const hole = nearest(x), m = hole.at.x, q = crest.reduce((p, o) => (Math.abs(o.P.x - o.n.x * BOLT - m) < Math.abs(p.P.x - p.n.x * BOLT - m) ? o : p)), low = hole.at.clone().setY(1.4), high = q.P.clone().addScaledVector(q.n, -BOLT);
    hole.used = true;
    high.x = m;
    tools.base(hole.at.clone().setY(FLOOR));
    rod(low, high.clone().add(V(0, -JA, 0)));
    tools.hinge(high, q.n, DOWN, undefined, Z);
    mark('heads');
    heads.push(Math.round(q.s));
    tools.piece('hub-b', frame(q.P.clone().addScaledVector(q.n, -HEAD), q.n, q.t));
    tools.piece('tie-mount', frame(q.P, q.n, q.t));
    return { x: m, high, hole };
  });
  /** Un collier sur le mât `x`, à la hauteur y, son œil vers `e` ; rend le boulon. */
  const collar = (x, y, e) => { tools.piece('joint-b', frame(V(x, y, 0), Y, e)); return V(x, y, 0).addScaledVector(e, COLLAR); };
  const wrist = (pin, u, axis) => tools.piece('joint-a', frame(pin.clone().addScaledVector(u, JA), u.clone().negate(), axis)); // le joint boulonné au collier, son tube part vers `u`
  const floors = [], info = [];
  // Les bras : du mât à la voie, d'équerre avec elle.
  for (const [k, way, tubes, level] of options.arms) {
    mark('heads');
    const x = masts[k].x, T = tubes ? long(tubes) : 0, side = S.filter((q) => (q.s - apex.s) * way > 0 && Math.abs(q.n.y) < 0.45), miss = (q) => q.P.x - q.n.x * (HEAD + T + JA) - Math.sign(q.n.x) * COLLAR - x;
    let lo = null;
    for (let i = 1; i < side.length; i++) if (miss(side[i - 1]) * miss(side[i]) <= 0) { lo = side[i]; if (way > 0) break; }
    let q = lo;
    if (way < 0) q = side.reduce((p, o) => (Math.abs(seat(o).y - level) < Math.abs(seat(p).y - level) ? o : p)); // la montée est droite : le bras se pose où l'on veut
    if (!q) { info.push(['manque', k, tubes]); continue; }
    place(q);
    function place(q) {
      const u = q.n.clone(), pin = q.P.clone().addScaledVector(u, -(HEAD + T + JA)), e = V(Math.sign(u.x), 0, 0);
      collar(x, pin.y, e);
      wrist(pin, u, Z);
      if (T) rod(pin.clone().addScaledVector(u, JA), q.P.clone().addScaledVector(u, -HEAD));
      tools.piece('hub-b', frame(q.P.clone().addScaledVector(u, -HEAD), u, q.t));
      tools.piece('tie-mount', frame(q.P, u, q.t));
      heads.push(Math.round(q.s));
      floors.push(pin.y);
      info.push([k, way, tubes, Math.round(pin.y), Math.round((pin.x - COLLAR * e.x - x) * 10) / 10]);
    }
  }
  // Une barre d'un mât à l'autre, juste sous les bras.
  mark('links');
  for (const y of options.links || []) link([V(masts[0].x, y, 0), Y], [V(masts[1].x, y, 0), Y]);
  // Les grandes jambes obliques : du haut d'un mât jusqu'à un pied écarté, de part et d'autre de la voie.
  mark('rakes');
  for (const [k, y, x] of options.rakes) for (const z of [1, -1]) {
    const low = ground(nearest(x), z, options.foot), h = y + z * 7.5, e = low.clone().sub(V(masts[k].x, low.y, 0)).normalize(), pin = collar(masts[k].x, h, e), u = low.clone().sub(pin).normalize();
    wrist(pin, u, e.clone().cross(Y));
    tools.hinge(low, DOWN, u.clone().negate());
    rod(pin.clone().addScaledVector(u, JA), low.clone().addScaledVector(u, -JA));
  }
  mark('posts');
  heads.sort((a, b) => a - b);
  return { legs, grounds, arms, heads, from: heads[0], to: heads[heads.length - 1], info: { masts: masts.map((m) => [m.x, m.high.y].map(Math.round)), info, heads, gaps: heads.slice(1).map((h, i) => h - heads[i]), stretch } };
}
