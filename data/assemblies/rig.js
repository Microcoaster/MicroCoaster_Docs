/* Ce que partagent les boucles de la physique (energy-scene.js, bank-scene.js, loop-scene.js), du tour embarqué
   (ride-scene.js) et des ponts (bridge-scene.js) : une voie posée sur de vrais supports, le train, des flèches.
   Les emboîtements et les cotes d'empilement sont ceux de data/scenes/build-legacy.mjs. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { hose } from './cut-scene.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (u) => Math.min(1, Math.max(0, u));
export const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };
export const ramp = (t, a, b) => smooth((t - a) / (b - a));
export const ACCENT = 0xb9772f; // le caramel du site, assez soutenu pour se lire sur le fond gris

const JA = 7.5, HUB = 9.4, CLIP = 15.2, JC = 1.6, FUND = 8.3, FLOOR = 9.9;
export const HEAD = HUB + CLIP, BOLT = JA + HEAD; // du milieu des rails au bas de l'embase, et au boulon de son coude
export const GAUGE = 18, RAIL = 1.7, SPINE = 2, DROP = 10.8;
const LENGTH = { a: 23, b: 37, c: 59, d: 96, e: 156 }, MODEL = { a: 22.6, b: 36.2, c: 58.1, d: 94.3, e: 152.8 };
const STACKS = ['a', 'b', 'c', 'd', 'bc', 'e', 'cd', 'ae', 'be', 'ce', 'de', 'cde', 'ee', 'dee', 'cdde'];
export const long = (s) => [...s].reduce((n, l) => n + LENGTH[l], 0) + JC * (s.length - 1);

const SUITES = []; // toutes les suites de un à quatre tubes du kit
for (const grow = (s, from) => { if (s) SUITES.push(s); if (s.length < 4) for (let i = from; i < 5; i++) grow(s + 'abcde'[i], i); }; !SUITES.length;) grow('', 0);
/** La suite de tubes du kit qui tombe le plus juste sur la longueur `L`, avec le moins de raccords ; `miss` : ce qui manque, en mm. */
let dear = {}; // ce que coûte chaque tube en plus, quand la boîte en a peu : { a: 4 } les évite sans les interdire
export const prefer = (map = {}) => { dear = map; };
const price = (s) => [...s].reduce((n, l) => n + (dear[l] || 0), 0);
export const suite = (L) => SUITES.reduce((p, s) => { const miss = Math.abs(long(s) - L), extra = price(s), cost = miss * (extra || dear.a ? 2.5 : 1) + 2.5 * (s.length - 1) + extra; return cost < p.cost ? { s, miss, cost, price: extra } : p; }, { cost: 1e9 });

/** Un repère : +Y suit `up`, +X suit `x` au mieux. */
export function frame(at, up, x) {
  const y = up.clone().normalize(), e = x.clone().addScaledVector(y, -x.dot(y));
  if (e.lengthSq() < 1e-6) { e.set(Math.abs(y.x) < 0.9 ? 1 : 0, 0, Math.abs(y.x) < 0.9 ? 0 : 1); e.addScaledVector(y, -e.dot(y)); }
  e.normalize();
  return new THREE.Matrix4().makeBasis(e, y, e.clone().cross(y)).setPosition(at);
}

export function rig(kit, set) {
  const made = []; // les pièces posées, pour la vue 3D de la page (three.js)
  const { scene, paint } = set, legs = []; // `legs` : le bas et le haut de chaque support, pour les contrôles
  /** Une pièce du kit : `move(repère)` la replace. */
  const piece = (model, m, material = paint.built, sy = 1) => {
    if (kit.deep && /^(platform|foot)/.test(model)) { sy = kit.deep; m = new THREE.Matrix4().makeTranslation(0, FLOOR * (1 - kit.deep), 0).multiply(m); } // plateformes plus épaisses (Founders Edition) : le dessus ne bouge pas
    const object = kit.parts.get(model).clone(true), holder = new THREE.Group(), steel = paint.metal;
    object.position.set(0, 0, 0);
    object.quaternion.identity();
    object.scale.set(1000, 1000 * sy, 1000);
    object.traverse((n) => { if (n.isMesh) { n.material = /^screw/.test(model) || /metal/i.test(n.material.name) ? steel : material; n.castShadow = n.receiveShadow = true; } });
    holder.add(object);
    holder.matrixAutoUpdate = false;
    holder.move = (q) => { holder.matrix.copy(q); holder.matrixWorldNeedsUpdate = true; return holder; };
    scene.add(holder);
    made.push({ model, holder, sy, fresh: material === paint.fresh, ...(/^support-/.test(model) && { stretch: (sy * MODEL[model.slice(8)]) / LENGTH[model.slice(8)] - 1 }) });
    return holder.move(m);
  };
  /** Deux coudes boulonnés l'un contre l'autre en `at`. `a` et `b` : les directions des pièces qu'ils tiennent. */
  const hinge = (at, a, b, material, pin) => { // `pin` : l'axe du boulon, quand les deux pièces peuvent s'aligner
    const place = (p, u, v) => {
      const axis = pin ? pin.clone() : u.clone().cross(v);
      if (axis.lengthSq() < 1e-4) axis.set(0, 0, 1);
      axis.normalize();
      return [frame(p.clone().addScaledVector(u, JA), u.clone().negate(), axis), frame(p.clone().addScaledVector(v, JA), v.clone().negate(), axis.clone().negate())];
    };
    const two = place(at, a, b).map((m) => piece('joint-a', m, material));
    return (p, u, v) => place(p, u, v).forEach((m, i) => two[i].move(m));
  };
  /** Un support, en un ou plusieurs tubes, de `a` à `b`. */
  const tube = (a, b, material, stack) => {
    const L = a.distanceTo(b), u = b.clone().sub(a).normalize(), best = stack || STACKS.reduce((p, q) => (Math.abs(long(q) - L) < Math.abs(long(p) - L) ? q : p)), k = (L - JC * (best.length - 1)) / (long(best) - JC * (best.length - 1));
    const at = a.clone();
    [...best].reverse().forEach((l, i) => { // le plus long en bas
      if (i) { piece('joint-c', frame(at.clone().addScaledVector(u, JC / 2), u, V(1, 0, 0)), material); at.addScaledVector(u, JC); }
      piece(`support-${l}`, frame(at, u, V(1, 0, 0)), material, (LENGTH[l] * k) / MODEL[l]);
      at.addScaledVector(u, LENGTH[l] * k);
    });
  };
  /** Une ligne de plateformes le long de X, et ses emplacements : les trous, et le bout des pieds que l'on y accroche. */
  const line = (x, names, z = 0) => {
    const span = { a: 45.8, b: 75.2, c: 138.2 }, holes = { a: [22.8], b: [37.6], c: [37.6, 69.1, 100.6] }, seats = [];
    for (const n of names) {
      piece(`platform-${n}`, frame(V(x, 0, z), V(0, 1, 0), V(1, 0, 0)));
      for (const h of holes[n]) seats.push(V(x + h, FLOOR, z));
      x += span[n];
    }
    return { seats, end: x };
  };
  const REACH = { a: 37.6, b: 53.3, c: 78.7, d: 119.8 };
  /** Un pied dans la fente d'une plateforme, à côté du trou `seat`, du côté `side` ; rend la place du Fundament. */
  const foot = (seat, model, side) => {
    const at = V(seat.x, 0, seat.z + side * (13.6 + REACH[model]));
    piece(`foot-${model}`, frame(at, V(0, 1, 0), V(0, 0, side)));
    return at.setY(kit.base ? kit.base.seat : 4);
  };
  /** Un Fundament ; rend le bas du tube qui s'y plante. */
  const base = (at) => { piece('base-hex', frame(at, V(0, 1, 0), V(1, 0, 0))); return at.clone(); };

  /** La tête d'un support, sous la voie en `q` : { P, t, n }. `ground` : la place de son Fundament. */
  const support = (q, ground, material, fit) => { // `fit` : sa forme, choisie par stand.js, et les tubes au plus juste, même en plusieurs morceaux
    const down = q.n.clone().negate(), hub = q.P.clone().addScaledVector(down, HEAD), low = base(ground);
    piece('tie-mount', frame(q.P, q.n, q.t), material);
    legs.push([low, q.P.clone().addScaledVector(down, BOLT)]);
    const sole = low.clone().add(V(0, kit.base ? kit.base.sole - (ground.y > 5 ? kit.base.deck : 0) : ground.y > 5 ? 1.4 - FLOOR : 1.4, 0)); // le fond du trou
    if (fit ? fit === 'post' : q.n.y > 0.999 && Math.hypot(hub.x - low.x, hub.z - low.z) < 1.5) { // tout droit : un Track-C dans le tube
      piece('hub-c', frame(hub, q.n, q.t), material);
      tube(V(hub.x, sole.y, hub.z), hub, material, fit && suite(hub.y - sole.y).s);
      return;
    }
    const top = q.P.clone().addScaledVector(down, BOLT);
    piece(fit === 'tilt' ? 'hub-c' : 'hub-b', frame(hub, q.n, q.t), material);
    if (fit === 'stub') return hinge(top, q.n, V(0, -1, 0), material); // sans tube, comme au plus bas des kits : deux Joint-A, l'un dans l'embase, l'autre dans le Fundament
    if (fit ? fit === 'elbow' : Math.hypot(top.x - low.x, top.z - low.z) < 1.5) { // un tube debout, un coude au sommet
      hinge(top, q.n, V(0, -1, 0), material);
      tube(V(low.x, sole.y, low.z), top.clone().add(V(0, -JA, 0)), material, fit && suite(top.y - JA - sole.y).s);
      return;
    }
    if (fit === 'tilt') { // un Track-C au bout d'un tube penché, un coude en bas
      const knee = low.clone().add(V(0, 5.6 + JA, 0)), v = hub.clone().sub(knee).normalize();
      hinge(knee, V(0, -1, 0), v, material);
      tube(knee.clone().addScaledVector(v, JA), hub, material, suite(hub.distanceTo(knee) - JA).s);
      return;
    }
    const foot = low.clone().add(V(0, 5.6 + JA, 0)), u = top.clone().sub(foot).normalize(); // un tube penché, un coude à chaque bout
    hinge(foot, V(0, -1, 0), u, material);
    hinge(top, q.n, u.clone().negate(), material);
    tube(foot.clone().addScaledVector(u, JA), top.clone().addScaledVector(u, -JA), material, fit && suite(top.distanceTo(foot) - 2 * JA).s);
  };

  /** Ce qu'il faut pour une figure : ses pièces comptées (`own`), sa longueur `L`, sa hauteur, ses lignes de plateformes et ses supports. */
  const sheet = (own, L, H, lines, plan) => {
    const parts = {};
    for (const { model } of own) parts[model] = (parts[model] || 0) + 1;
    const pins = (parts['joint-a'] || 0) + (parts['joint-b'] || 0);
    return { L: Math.round(L), H: Math.round(H), parts, bolts: pins / 2, lines, supports: plan.sort((a, b) => a.s - b.s).map((p) => ({ ...p, s: Math.round(p.s), y: Math.round(p.y) })) };
  };

  /** Une contrefiche : du Fundament posé en `at` (sur un pied) à un collier serré sur le poteau `post` = [bas, boulon du haut], à `k` mm du bas. */
  const brace = (post, at, k, material, fit) => {
    const a = post[1].clone().sub(post[0]).normalize(), K = post[0].clone().addScaledVector(a, k), low = base(at).add(V(0, 5.6 + JA, 0)), e = low.clone().sub(K);
    e.addScaledVector(a, -e.dot(a)).normalize();
    const pin = K.clone().addScaledVector(e, 14.7), u = pin.clone().sub(low).normalize(), h = e.clone().cross(a).normalize();
    piece('joint-b', frame(K, a, e), material);
    piece('joint-a', frame(pin.clone().addScaledVector(u, -JA), u, h), material);
    hinge(low, V(0, -1, 0), u, material, h);
    tube(low.clone().addScaledVector(u, JA), pin.clone().addScaledVector(u, -JA), material, fit && suite(pin.distanceTo(low) - 2 * JA).s);
    return [low, pin];
  };

  /** La voie le long de `points` [{ P, t, n }] : les traverses, la spine, les deux rails. `trace` la redessine. `gap` : un tronçon [de, à] sans spine, sur un segment de freinage. */
  const track = (points, options = {}) => {
    const pitch = options.pitch || 9.4, tieInk = options.tie || paint.built, n = options.count || Math.floor(options.length / pitch), proto = kit.parts.get('tie'), ties = [];
    proto.updateMatrixWorld(true);
    const local = new THREE.Matrix4().makeScale(1000, 1000, 1000).multiply(new THREE.Matrix4().copy(proto.matrixWorld).invert());
    proto.traverse((m) => { if (!m.isMesh) return; const i = new THREE.InstancedMesh(m.geometry.clone().applyMatrix4(local.clone().multiply(m.matrixWorld)), tieInk, n); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; scene.add(i); ties.push(i); });
    const lines = [hose(SPINE, options.spine || paint.built), hose(RAIL, paint.rail), hose(RAIL, paint.rail)];
    if (options.gap) lines.push(hose(SPINE, options.spine || paint.built));
    scene.add(...lines);
    const trace = (list, at) => {
      const side = (q, d, e) => q.P.clone().addScaledVector(q.b || (q.b = q.t.clone().cross(q.n).normalize()), d).addScaledVector(q.n, e);
      const spine = (part) => part.map((q) => side(q, 0, -DROP));
      lines[0].trace(spine(options.gap ? list.filter((q) => q.s <= options.gap[0]) : list));
      if (options.gap) lines[3].trace(spine(list.filter((q) => q.s >= options.gap[1])));
      lines[1].trace(list.map((q) => side(q, -GAUGE / 2, 0)));
      lines[2].trace(list.map((q) => side(q, GAUGE / 2, 0)));
      for (let i = 0; i < n; i++) { const q = at((i + 0.5) / n); for (const m of ties) m.setMatrixAt(i, frame(q.P, q.n, q.t)); }
      for (const m of ties) m.instanceMatrix.needsUpdate = true;
    };
    trace(points, options.at);
    return { trace, lines, ties };
  };

  /** Le train : `place(repères)` pose ses véhicules. */
  const train = () => {
    const data = kit.legacy.train, cars = data.vehicles.map(() => { const g = new THREE.Group(); g.matrixAutoUpdate = false; scene.add(g); return g; });
    for (const p of data.parts) p.instances.forEach((a, i) => {
      const tone = data.tones[p.tone], m = new THREE.Mesh(kit.train(p.key), new THREE.MeshStandardMaterial({ color: tone.color, roughness: tone.metal ? 0.34 : tone.roughness + 0.1, metalness: tone.metal ? 0.45 : 0, shadowSide: THREE.DoubleSide }));
      m.position.set(a[0], a[1], a[2]);
      m.quaternion.set(a[3], a[4], a[5], a[6]);
      if (a.length > 7) m.scale.set(a[7], a[8], a[9]);
      m.castShadow = true;
      cars[p.of[i]].add(m);
    });
    const place = (list) => list.forEach((q, i) => { cars[i].matrix.copy(q); cars[i].matrixWorldNeedsUpdate = true; });
    const show = (on) => cars.forEach((c) => (c.visible = on));
    return { cars, place, show };
  };

  /** Une flèche, toujours lisible : `aim(de, vecteur)`. */
  const arrow = (color = ACCENT, thick = 2.1) => {
    const group = new THREE.Group(), body = [];
    for (const [ink, grow, order] of [[0xffffff, 0.75, 20], [color, 0, 21]]) {
      const m = new THREE.MeshBasicMaterial({ color: ink, depthTest: false, transparent: true });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(thick + grow, thick + grow, 1, 24), m), tip = new THREE.Mesh(new THREE.ConeGeometry(thick * 2.7 + grow * 1.7, thick * 5.2 + grow * 3.2, 32), m);
      shaft.renderOrder = tip.renderOrder = order;
      group.add(shaft, tip);
      body.push({ shaft, tip, grow, m });
    }
    scene.add(group);
    group.aim = (from, vector, opacity = 1) => {
      const L = vector.length(), head = thick * 5.2;
      group.visible = L > head * 0.5 && opacity > 0.01;
      if (!group.visible) return;
      const k = Math.min(1, L / (head * 1.7));
      group.position.copy(from);
      group.quaternion.setFromUnitVectors(V(0, 1, 0), vector.clone().divideScalar(L));
      for (const { shaft, tip, grow, m } of body) {
        const rod = Math.max(0.01, L - head * k) + 2 * grow;
        shaft.scale.set(k, rod, k);
        shaft.position.y = rod / 2 - grow;
        tip.scale.setScalar(k);
        tip.position.y = L - (head * k) / 2;
        m.opacity = opacity;
      }
    };
    return group;
  };
  return { piece, hinge, tube, line, foot, base, support, brace, track, train, arrow, legs, made, sheet, seat: kit.base ? kit.base.seat : kit.deep ? FLOOR - 5.9 * kit.deep : 4, deck: kit.base ? kit.base.deck : FLOOR, sole: kit.base ? kit.base.sole : 1.4 };
}

/** Une voie dans le plan de la vue, tirée de sa courbure : `bends` [[longueur, courbure au début, courbure à la fin], …], en partant de `at` sous l'angle `turn`. */
export function draw(at, turn, bends, step = 1) {
  const out = [], P = at.clone();
  let a = turn, s = 0;
  const push = (k) => out.push({ P: P.clone(), t: V(Math.cos(a), Math.sin(a), 0), n: V(-Math.sin(a), Math.cos(a), 0), s, k, a });
  push(bends[0][1]);
  for (const [L, k0, k1] of bends) {
    const n = Math.max(1, Math.round(L / step)), d = L / n;
    for (let i = 0; i < n; i++) {
      const k = k0 + ((k1 - k0) * (i + 0.5)) / n, h = a + (k * d) / 2;
      P.add(V(Math.cos(h) * d, Math.sin(h) * d, 0));
      a += k * d;
      s += d;
      push(k);
    }
  }
  return out;
}

/** Lecture d'une voie dessinée point par point : la place à `s` millimètres du départ. */
export function reader(list) {
  const S = list[list.length - 1].s;
  return (s) => {
    const x = Math.min(S, Math.max(0, s));
    let lo = 0, hi = list.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (list[m].s <= x) lo = m; else hi = m; }
    const a = list[lo], b = list[hi], f = (x - a.s) / (b.s - a.s || 1), q = { P: a.P.clone().lerp(b.P, f), t: a.t.clone().lerp(b.t, f).normalize(), n: a.n.clone().lerp(b.n, f).normalize(), k: a.k + (b.k - a.k) * f, s };
    if (s !== x) q.P.addScaledVector(q.t, s - x);
    return q;
  };
}

/** La voie `read` sort de l'image : la première abscisse hors du cadre, en partant de `s` dans le sens `dir`. La caméra est déjà placée. */
export function leaves(camera, read, s, dir, limit = 2000) {
  camera.updateMatrixWorld(true);
  for (let d = 0; d < limit; d += 10) { const q = read(s + dir * d); if ([0, 26].every((h) => { const p = q.P.clone().addScaledVector(q.n, h).project(camera); return Math.max(Math.abs(p.x), Math.abs(p.y)) > 1.03; })) return s + dir * d; }
  return s + dir * limit;
}

/** Le parcours du train sur une voie ouverte, pour course() de scene.js : il se referme loin du cadre. */
export function open(kit, list) {
  const row = (q) => [q.P.x, q.P.y, q.P.z, q.n.x, q.n.y, q.n.z], a = list[0], b = list[list.length - 1];
  return kit.course(THREE, { lift: list.map(row), path: [row(b), [b.P.x + b.t.x * 400, b.P.y + 4000, b.P.z, 0, 1, 0], [a.P.x - a.t.x * 400, a.P.y + 4000, a.P.z, 0, 1, 0], row(a)] });
}
