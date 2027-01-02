/* Les boucles du looping (directive ::assembly) :
     fig-looping     le train passe le looping fini, comme les autres figures (page layout/elements)
     looping-build   le looping se monte pièce par pièce, dans l'ordre de la page layout/looping ; sa vue 3D le montre fini, entre deux lignes droites, avec le train
   La courbe, les places des pieds et les longueurs de tubes sont relevées sur les deux planches du guide (vue de côté et base
   vue de dessus) ; les pièces sont celles de data/kits/looping.json. Les deux moitiés se déduisent l'une de l'autre par un
   demi-tour autour de la verticale. Cotes en millimètres. */

import { stage } from './cut-scene.js';
import { V, HEAD, BOLT, clamp, rig, frame, reader, open } from './rig.js';
import { three } from './three.js';
import { raise } from './raise.js';
import { lay } from './ground.js';

const JA = 7.5, COLLAR = 14.7, JC = 1.6, TOP = 402, LOW = 78;
const LENGTH = { a: 23, b: 37, c: 59, d: 96, e: 156 }, MODEL = { a: 22.6, b: 36.2, c: 58.1, d: 94.3, e: 152.8 };
const RADII = [52, 53.1, 80.6, 170.3, 236.7, 292.4, 333.1]; // du sommet au bas, tous les 30 degrés de rotation
const WIDE = [[0, 0], [40, 14], [80, 26], [120, 36], [170, 46], [230, 55], [300, 60], [380, 59.5], [560, 58.4]]; // le décalage sur le côté
const turn = (p) => V(-p.x, p.y, -p.z); // le demi-tour qui passe d'une moitié à l'autre

/** Une moitié de la voie : du sommet, par le flanc gauche, jusqu'au bout de la branche de droite. */
function branch() {
  const list = [], flat = (s) => { let i = 0; while (i < WIDE.length - 2 && WIDE[i + 1][0] < s) i++; const [a, p] = WIDE[i], [b, q] = WIDE[i + 1]; return p + ((q - p) * (s - a)) / (b - a); };
  let a = 0, x = 0, y = TOP;
  for (let s = 0; s <= 556; s++) {
    let z = 0;
    for (let i = -20; i <= 20; i++) z += Math.sign(s + i) * flat(Math.min(560, Math.abs(s + i))) / 41;
    list.push({ P: V(x, y, z), n: V(Math.sin(a), -Math.cos(a), 0), s });
    const u = Math.min(5.9999, (a / Math.PI) * 6), i = Math.floor(u), k = a >= Math.PI ? 0 : Math.exp(-Math.log(RADII[i]) * (1 - u + i) - Math.log(RADII[i + 1]) * (u - i)), h = Math.min(Math.PI, a + k / 2);
    x -= Math.cos(h);
    y -= Math.sin(h);
    a = Math.min(Math.PI, a + k);
  }
  const miss = LOW - list[list.length - 1].P.y;
  for (const q of list) q.P.y += (miss * q.s) / 556;
  return list;
}

/** `kit.base` : la hauteur d'une plateforme, celle d'un pied et le fond d'un trou, quand ce ne sont pas ceux de la Legacy Series. */
export function looping(kit, ride = false) {
  const { deck: FLOOR, seat: SEAT, sole: SOLE } = kit.base || { deck: 9.9, seat: 4, sole: 1.4 }, KNEE = SEAT + 5.6 + JA;
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: ride ? 760 : 420 }), { scene } = set, tools = rig(kit, ride ? { ...set, paint: { ...set.paint, built: set.paint.fresh } } : set), { piece } = tools;
  const one = branch(), grow = (list) => list.forEach((q, i) => { q.t = list[Math.min(list.length - 1, i + 1)].P.clone().sub(list[Math.max(0, i - 1)].P).normalize(); q.n.addScaledVector(q.t, -q.n.dot(q.t)).normalize(); });
  grow(one);

  // ---------- Les pièces, groupe par groupe ----------
  const groups = [], group = (make) => { const from = scene.children.length; make(); groups.push(scene.children.slice(from)); };
  const X = V(1, 0, 0), UP = V(0, 1, 0), DOWN = V(0, -1, 0), checks = {};
  const rod = (from, u, stack, sy = 1) => { // des tubes bout à bout, de bas en haut
    const at = from.clone();
    [...stack].forEach((l, i) => {
      if (i) { piece('joint-c', frame(at.clone().addScaledVector(u, JC / 2), u, X)); at.addScaledVector(u, JC); }
      piece(`support-${l}`, frame(at, u, X), undefined, (LENGTH[l] * sy) / MODEL[l]);
      at.addScaledVector(u, LENGTH[l] * sy);
    });
    return at;
  };
  const span = (stack) => [...stack].reduce((n, l) => n + LENGTH[l], 0) + JC * (stack.length - 1);
  const elbow = (at, way, axis) => piece('joint-a', frame(at.clone().addScaledVector(way, JA), way.clone().negate(), axis)); // `way` : vers la pièce qu'il tient
  const across = (a, b) => { const c = a.clone().cross(b); return c.lengthSq() < 1e-6 ? V(0, 0, 1) : c.normalize(); };
  /** Le collier à `k` mm du bas d'une jambe { low, u }, l'œil tourné vers `to`. */
  const eye = (leg, k, to) => { const K = leg.low.clone().addScaledVector(leg.u, k), e = to.clone().sub(K); e.addScaledVector(leg.u, -e.dot(leg.u)).normalize(); return { K, e, a: leg.u, pin: K.clone().addScaledVector(e, COLLAR) }; };
  const reach = (leg, from, to, target, want) => { let best = null; for (let k = from; k <= to; k += 0.1) { const c = eye(leg, k, target), d = Math.abs(c.pin.distanceTo(target) - want); if (!best || d < best.d) best = { d, k, c }; } return best; };
  const collar = (c) => piece('joint-b', frame(c.K, c.a, c.e));
  const side = (c) => c.e.clone().cross(c.a).normalize();

  // La base, posée en ligne : A, B, C, C, B, A, les deux C tournées d'un cran.
  const w = 58.4, half = 125.25, joints = [V(half + 121, 0, w), V(half + 75.2, 0, w), V(half, 0, w), V(), V(-half, 0, -w), V(-half - 75.2, 0, -w), V(-half - 121, 0, -w)];
  group(() => lay(tools, { types: ['a', 'b', 'c', 'c', 'b', 'a'], joints }));
  const c = V(half, 0, w).normalize(), out = V(-c.z, 0, c.x); // l'axe des deux Platform-C, et leur travers
  // Les places d'une moitié, celle dont les grandes jambes sont à gauche.
  const spot = { post: V(-223.4, 0, -w), big: V(-223.4, 0, -w + 66.9), prop: V(-162.85 - 11, 0, -w + 92.3), cross: c.clone().multiplyScalar(-37.6).addScaledVector(out, 133.4), low: c.clone().multiplyScalar(-100.6).addScaledVector(out, -51.2), stub: c.clone().multiplyScalar(-100.6) };
  const feet = [['foot-b', 'big', V(0, 0, 1)], ['foot-c', 'prop', V(0, 0, 1)], ['foot-d', 'cross', out], ['foot-a', 'low', out.clone().negate()]];
  const both = [(p) => p.clone(), turn];
  group(() => { for (const m of both) for (const [model, at, way] of feet) piece(model, frame(m(spot[at]), UP, m(way))); });
  // le repère d'un pied : +Y vers le haut, +X vers le bout, comme rig.foot
  group(() => { for (const m of both) for (const k of ['big', 'prop', 'cross', 'low', 'post', 'stub']) piece('base-hex', frame(m(spot[k]).setY(k === 'post' || k === 'stub' ? FLOOR : SEAT), UP, X)); });

  // ---------- Les supports : calculés une fois, posés deux fois ----------
  const roll = (q, r) => q.n.clone().applyAxisAngle(q.t, r), bolt = (q, r) => q.P.clone().addScaledVector(roll(q, r), -BOLT), foot = (k) => spot[k].clone().setY(KNEE), mounts = [];
  const settle = (from, to, test) => { let best = null; for (let i = from; i <= to; i++) { const d = test(one[i]); if (!best || d < best.d) best = { d, i }; } return best; };
  const BIG = span('deb') + 2 * JA, CROSS = LENGTH.e + 2 * JA;
  const fb = foot('big'), sb = settle(100, 180, (q) => Math.abs(bolt(q, 0).distanceTo(fb) - BIG)), fc = foot('cross'), sc = settle(200, 280, (q) => Math.abs(bolt(q, 0).distanceTo(fc) - CROSS));
  // Le support bas et le poteau d'extrémité tiennent l'autre branche ; ils se lisent sur celle-ci, au demi-tour près.
  const fl = turn(foot('low')), sl = settle(380, 540, (q) => Math.abs(q.P.clone().sub(fl).dot(q.t))), ql = one[sl.i], ul = ql.P.clone().sub(fl).normalize(), kl = (ql.P.distanceTo(fl) - JA - HEAD) / LENGTH.c, tilt = Math.asin(ul.dot(ql.t.clone().cross(ql.n)));
  const end = one.reduce((p, q) => (Math.abs(q.P.x - 223.4) < Math.abs(p.P.x - 223.4) ? q : p));
  Object.assign(checks, { big: sb, cross: sc, low: sl, stretch: kl, end: end.P.toArray() });

  const heads = [[], []];
  const head = (i, m, q, n) => { // l'embase : posée plus tard, à l'étape 10
    const P = m(q.P), N = m(n), T = m(q.t);
    heads[i].push(() => { piece('hub-b', frame(P.clone().addScaledVector(N, -HEAD), N, T)); piece('tie-mount', frame(P, N, T)); });
    mounts.push(P);
    return P.clone().addScaledVector(N, -BOLT);
  };
  both.forEach((m, i) => {
    const o = both[1 - i], at = (k) => m(foot(k)); // `o` : la voie de l'autre moitié, celle que tiennent les deux supports courts
    // Le poteau d'extrémité, puis le poteau court.
    group(() => {
      const base = m(spot.post), n = o(end.n), top = head(i, o, end, end.n), a = rod(base.clone().setY(SOLE), UP, 'b', (top.y - JA - SOLE) / LENGTH.b), h = across(UP, m(X));
      piece('joint-a', frame(a, UP, h));
      heads[i].push(() => elbow(top, n, h.clone().negate()));
    });
    const lowFoot = at('low'), u = o(ul), leg = { low: lowFoot, u }, knee = m(spot.stub).setY(SOLE + LENGTH.a + JA), arm = reach(leg, 25, 62, knee, LENGTH.a + 2 * JA), v = arm.c.pin.clone().sub(knee).normalize(), hc = side(arm.c), hs = across(UP, v);
    checks.stub = [arm.d, arm.k];
    group(() => {
      rod(m(spot.stub).setY(SOLE), UP, 'a');
      elbow(knee, DOWN, hs);
      elbow(knee, v, hs.clone().negate());
      rod(knee.clone().addScaledVector(v, JA), v, 'a');
      elbow(arm.c.pin, v.clone().negate(), hc);
    });
    // Le support bas : un Track-C dans le bout du Support-C.
    group(() => {
      const h = across(DOWN, u);
      elbow(lowFoot, DOWN, h);
      elbow(lowFoot, u, h.clone().negate());
      const tip = rod(lowFoot.clone().addScaledVector(u, JA), u, 'c', kl), P = o(ql.P), T = o(ql.t);
      collar(arm.c);
      mounts.push(P);
      heads[i].push(() => { piece('hub-c', frame(tip, u, T)); piece('tie-mount', frame(P, u, T)); });
    });
    // Une jambe à deux coudes, d'un pied à une embase.
    const post = (k, q, stack) => {
      const low = at(k), top = head(i, m, q, q.n), a = top.clone().sub(low).normalize(), n = m(q.n), h = across(DOWN, a), g = across(n, a);
      heads[i].push(() => elbow(top, n, g));
      const sy = (low.distanceTo(top) - 2 * JA - JC * (stack.length - 1)) / (span(stack) - JC * (stack.length - 1));
      return { low, u: a, set: () => { elbow(low, DOWN, h); elbow(low, a, h.clone().negate()); rod(low.clone().addScaledVector(a, JA), a, stack, sy); elbow(top, a.clone().negate(), g.clone().negate()); }, sy };
    };
    const cross = post('cross', one[sc.i], 'e'), big = post('big', one[sb.i], 'deb'), low = at('prop');
    const prop = reach(cross, 80, 150, low, span('db') + 2 * JA), hip = eye(cross, 153, big.low.clone().addScaledVector(big.u, 285)), tie = reach(big, 262, 298, hip.pin, LENGTH.d + 2 * JA), hip2 = eye(cross, 153, tie.c.pin);
    Object.assign(checks, { prop: [prop.d, prop.k], tie: [tie.d, tie.k], sy: [cross.sy, big.sy] });
    group(() => { cross.set(); collar(prop.c); collar(hip2); });
    group(() => { // l'étai
      const a = prop.c.pin.clone().sub(low).normalize(), h = across(DOWN, a);
      elbow(low, DOWN, h);
      elbow(low, a, h.clone().negate());
      rod(low.clone().addScaledVector(a, JA), a, 'db', (low.distanceTo(prop.c.pin) - 2 * JA) / span('db'));
      elbow(prop.c.pin, a.clone().negate(), side(prop.c));
    });
    group(() => { big.set(); collar(tie.c); });
    group(() => { // l'entretoise
      const a = tie.c.pin.clone().sub(hip2.pin).normalize();
      elbow(hip2.pin, a, side(hip2));
      rod(hip2.pin.clone().addScaledVector(a, JA), a, 'd', (hip2.pin.distanceTo(tie.c.pin) - 2 * JA) / LENGTH.d);
      elbow(tie.c.pin, a.clone().negate(), side(tie.c));
    });
  });
  for (const list of heads) group(() => list.forEach((f) => f()));

  // ---------- La voie, penchée pour tomber droit sur ses supports bas ----------
  const lean = (s) => tilt * Math.exp(-(((s - sl.i) / 45) ** 2));
  const list = one.slice(1).reverse().map((q) => ({ P: turn(q.P), n: turn(roll(q, lean(q.s))), k: 0 })).concat(one.map((q) => ({ P: q.P.clone(), n: roll(q, lean(q.s)), k: 0 })));
  const view = { aim: V(0, 203, 0), dir: V(0.42, 0.26, 1).normalize(), far: 2080 };
  if (ride) { let s = 0; list.forEach((q, i) => { if (i) s += q.P.distanceTo(list[i - 1].P); q.s = s; }); grow(list); }
  const film = ride ? { scene, camera: set.camera } : raise(kit, set, tools, { list, groups, mounts, view, info: { checks } });
  // Le looping fini : la voie et la base continuent tout droit des deux côtés, et le train passe à la vitesse que lui donne sa hauteur.
  const MORE = 620, HIDE = 160, L = list[list.length - 1].s, read = reader(list), TIES = Math.round((L + 2 * MORE) / 9.4);
  const extend = () => {
    for (const [tip, w] of [[joints[0], 1], [joints[joints.length - 1], -1]]) {
      const line = Array.from({ length: 6 }, (_, i) => tip.clone().add(V(w * i * 138.2, 0, 0))), { holes } = lay(tools, { types: Array(5).fill('c'), joints: w > 0 ? line.reverse() : line }), edge = read(0).P.x * w > 0 ? 0 : L;
      for (const h of holes) if (Math.round((Math.abs(h.at.x - tip.x) - 37.6) / 31.5) % 4 === 1) { const q = read(edge + (edge ? 1 : -1) * Math.abs(h.at.x - read(edge).P.x)); tools.support({ ...q, P: V(h.at.x, q.P.y, h.at.z), t: V(Math.sign(q.t.x), 0, 0), n: V(0, 1, 0) }, h.at.clone().setY(FLOOR)); }
    }
  };
  // Les roues et l'air prennent au train 6 mm de hauteur tous les 100 mm : il sort moins vite qu'il n'entre.
  const march = (step) => { const at = []; for (let s = -MORE + HIDE - 25; s < L + MORE - HIDE + 125; ) { at.push(s); for (let i = 0; i < 10; i++) s += Math.sqrt(2 * 9810 * (TOP + 60 + 0.06 * (L / 2 - s) - read(clamp(s / L) * L).P.y)) * 0.17 * (step / 10); } return at; };
  film.three = () => {
    if (!ride) extend();
    const STEP = 0.04, at = march(STEP), out = [[-1, 0], [1, L]].map(([w, s]) => { const q = read(s + w * (MORE - HIDE)); return { at: q.P, out: q.t.clone().multiplyScalar(w) }; });
    return three(kit, { tools, read, from: -MORE, to: L + MORE, ties: TIES, run: { step: STEP, still: at.findIndex((s) => s > L / 2 + 50) * STEP, at }, fades: out, eye: view.aim.clone().addScaledVector(view.dir, view.far), aim: view.aim, extent: 800 });
  };
  if (ride) {
    extend();
    const long = Array.from({ length: Math.floor((L + 2 * MORE) / 4) + 1 }, (_, i) => Object.assign(read(i * 4 - MORE), { s: i * 4 })), train = tools.train(), line = open(kit, long), DT = 0.004, walk = march(DT), still = walk.findIndex((s) => s > L / 2 + 50) * DT, total = Math.round((walk.length * DT + 0.15) * 20) / 20, c = V(0, 210, 0);
    tools.track(long, { count: TIES, at: (u) => read(u * (L + 2 * MORE) - MORE), spine: set.paint.fresh });
    film.pose = (time) => {
      train.place(line.poses(walk[Math.min(walk.length - 1, Math.floor((time >= total ? still : time) / DT))] + MORE, kit.legacy.train));
      set.look(c.clone().addScaledVector(view.dir, 1980), c);
    };
    Object.assign(film, { total, done: total, blur: 6, fps: 18, info: { L: Math.round(L), total } });
  }
  return film;
}

export const LOOPING = { 'looping-build': (kit) => looping(kit), 'fig-looping': (kit) => looping(kit, true) };
