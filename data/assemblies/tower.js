/* La tour d'un top hat : quatre jambes, deux derrière la montée, deux derrière la descente, sur des pieds écartés. Des étages
   réguliers les relient : à chaque étage, une barre en travers porte la voie de chaque côté, et une barre file d'une jambe à
   l'autre. La voie se pose sur les barres par un collier à embout, qui tourne et suit donc n'importe quelle pente. Un portique,
   deux poteaux et une barre, tient le sommet. Mêmes pièces que la flèche (spike-scene.js).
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

  const BAR = 96, half = BAR / 2 + JA, y0 = 4 + 5.6 + JA, UNDER = 24; // UNDER : d'une barre en travers à celle qui file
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
    const ends = [line[0], line[line.length - 1]].map(seat);
    return { rise, slope: (ends[1].x - ends[0].x) / (ends[1].y - ends[0].y), high: Math.max(...line.map((q) => seat(q).y)), low: Math.min(...line.map((q) => seat(q).y)) };
  };
  const flanks = [flank(-1), flank(1)], top = options.top || Math.min(...flanks.map((f) => f.high)) - 1, bottom = options.bottom || Math.max(...flanks.map((f) => f.low)) + 2, N = options.floors, floors = Array.from({ length: N }, (_, i) => top - (i * (top - bottom)) / Math.max(1, N - 1));
  const frames = flanks.map(({ rise, slope: straight }) => {
    const seats = floors.map((y) => seat(rise(y))), last = seats[N - 1], slope = N > 1 ? (seats[0].x - last.x) / (seats[0].y - last.y) : straight, want = seats[0].x + (y0 - top) * slope, foot = nearest(want);
    const sides = [1, -1].map((z) => {
      const low = ground(foot, z, options.foot), high = V(seats[0].x, top, z * half), u = high.clone().sub(low).normalize();
      tools.hinge(low, V(0, -1, 0), u);
      tools.hinge(high, u.clone().negate(), V(0, 0, -z), undefined, V(1, 0, 0));
      rod(low.clone().addScaledVector(u, JA), high.clone().addScaledVector(u, -JA));
      return { low, high, u, at: (y) => [low.clone().lerp(high, (y - low.y) / (high.y - low.y)), u] };
    });
    rod(V(seats[0].x, top, -BAR / 2), V(seats[0].x, top, BAR / 2));
    for (const y of floors.slice(1)) link(sides[0].at(y), sides[1].at(y));
    for (const y of floors) head(rise(y));
    return { sides, foot, miss: Math.round((foot.at.x - want) * 10) / 10, drift: seats.map((p) => Math.round((p.x - sides[0].at(p.y)[0].x) * 10) / 10) };
  });
  for (const i of [0, 1]) for (const y of floors) link(frames[0].sides[i].at(y - UNDER), frames[1].sides[i].at(y - UNDER));
  // Le sommet : une barre sur deux poteaux, posés au milieu des deux barres du dernier étage.
  const crown = seat(apex);
  rod(V(crown.x, crown.y, -BAR / 2), V(crown.x, crown.y, BAR / 2));
  head(apex);
  for (const i of [0, 1]) {
    const z = i ? -1 : 1, a = frames[0].sides[i].at(top - UNDER)[0], b = frames[1].sides[i].at(top - UNDER)[0], K = V(crown.x, a.y, a.z), X = b.clone().sub(a).normalize(), hang = V(crown.x, crown.y, z * half);
    const e = hang.clone().sub(K).normalize(), pin = K.clone().addScaledVector(e, COLLAR), u = hang.clone().sub(pin).normalize();
    tools.piece('joint-b', frame(K, X, e));
    tools.piece('joint-a', frame(pin.clone().addScaledVector(u, JA), u.clone().negate(), V(0, 0, 1)));
    tools.hinge(hang, u.clone().negate(), V(0, 0, -z), undefined, V(1, 0, 0));
    rod(pin.clone().addScaledVector(u, JA), hang.clone().addScaledVector(u, -JA));
  }
  heads.sort((a, b) => a - b);
  return { legs, grounds, arms, heads, from: heads[0], to: heads[heads.length - 1], info: { want: frames.map((f) => Math.round((f.foot.at.x - f.miss) * 10) / 10), holes: base.holes.map((h) => Math.round(h.at.x * 10) / 10), range: flanks.map((f) => [f.low, f.high].map(Math.round)), heads, miss: frames.map((f) => f.miss), drift: frames.map((f) => f.drift), stretch, floors: floors.map(Math.round), crown: Math.round(crown.y) } };
}
