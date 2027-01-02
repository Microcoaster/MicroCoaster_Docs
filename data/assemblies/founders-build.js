/* Les gestes du montage de la Founders Edition, avec ses propres pièces (founders-parts.js) :
     founders-post      un support debout : Fundament, tube, coude boulonné, embase
     founders-brace     une jambe de force : pied, Fundament, Joint-A, Joint-B, tube et boulons
     founders-joints    un tube qui part sur le côté (Joint-F) et une jambe plus longue (Joint-C)
     founders-ends      deux lignes qui se rejoignent : Platform-E et Platform-D dans les fentes d'une plateforme
     founders-track     la spine dans ses embases, les clips, les traverses, les deux rails, puis le train
     founders-splice    deux tronçons de voie bout à bout : un raccord pour la spine, un pour chaque rail
     founders-segments  deux segments de lift vissés par leurs pattes, puis la chaîne dans son canal
     founders-carry     un support de lift : tube couché, Joint-E, deux jambes, puis le lift clipsé dessus
     founders-climb     le train hissé par la chaîne
     founders-roll      les essieux qui tournent sous les wagons dans une vrille
   Empilements : photos du kit et cotes de data/scenes/build-legacy.mjs (mêmes entraxes). Cotes en millimètres, la table en y = 0. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { allenKey } from './chain-scene.js';
import { V, ramp, clamp, smooth, rig, frame } from './rig.js';
import { gutter } from './rails.js';
import { figure } from './figure-scene.js';
import { FE, INKS } from './founders-parts.js';

const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), TOP = 16.5, SEAT = 4.4, KNEE = 14.85; // dessus d'une plateforme, assise d'un pied, du bas d'un Joint-A à son boulon
const mix = (a, b, u) => a + (b - a) * u;
/** Un repère : Y suit `y`, Z suit `z` au mieux. */
const pose3 = (p, y = Y, z = Z) => { const v = y.clone().normalize(), w = z.clone().addScaledVector(v, -z.dot(v)).normalize(); return new THREE.Matrix4().makeBasis(v.clone().cross(w), v, w).setPosition(p); };
/** Un repère : X suit `x`, Y reste en haut. */
const along = (p, x) => new THREE.Matrix4().makeBasis(x, Y, x.clone().cross(Y)).setPosition(p);

function studio(base, founders, shade = 260, fov = 15) {
  const kit = founders(base), set = stage(kit, { fov }, V(), 0, { models: /^$/, shade }), { scene, camera, look } = set, items = [], { INK } = kit;
  const TONES = new Map([[INKS.black, [INK.fresh, INK.built]], [INKS.coal, [0x1c1d21, 0x989ca4]], [INKS.deep, [0x060607, 0x5d6168]]]);
  /** Une pièce : posée dès le départ (`when` absent), ou qui arrive. `far` : d'où elle vient ; `push` : la fin du geste, droite, le long de l'emboîtement ; `spin` : les tours d'une vis. */
  const add = (object, matrix, { when, far = V(0, 46, 0), push = V(), spin = 0, tilt = 0, parent = scene, keep = false, grey = 0.5 } = {}) => {
    const hold = new THREE.Group(), turn = new THREE.Group(), inks = new Map();
    turn.add(object); hold.add(turn); parent.add(hold);
    object.traverse((n) => {
      if (!n.isMesh) return;
      const tone = TONES.get(n.material);
      if (tone) { if (!inks.has(n.material)) { const m = n.material.clone(); inks.set(n.material, { m, a: new THREE.Color(tone[0]), b: new THREE.Color(tone[1]) }); } n.material = inks.get(n.material).m; }
      n.castShadow = n.receiveShadow = true;
    });
    const home = V(), q = new THREE.Quaternion(), s = V(); matrix.decompose(home, q, s);
    hold.quaternion.copy(q); hold.position.copy(home);
    const item = { hold, turn, at: (t) => {
      const ink = when ? (keep ? 0 : ramp(t, when[1] + 0.25, when[1] + 0.25 + grey)) : 1;
      for (const { m, a, b } of inks.values()) m.color.copy(a).lerp(b, ink);
      if (!when) return;
      const [a, b] = when, k = push.lengthSq() ? mix(a, b, 0.58) : b, u = ramp(t, a, k), v = push.lengthSq() ? ramp(t, mix(a, b, 0.62), b) : 1;
      hold.visible = t > a;
      hold.position.copy(home).addScaledVector(far, 1 - u).addScaledVector(push, 1 - v);
      turn.rotation.y = -2 * Math.PI * spin * (1 - v);
      turn.rotation.x = tilt * (1 - u);
    } };
    items.push(item);
    return item;
  };
  /** Une vis et sa clé Allen, l'axe le long de `p`, la tête du côté `p`. La vis entre, puis la clé la serre par petits coups, son grand bras
      toujours au-dessus : un coup dans le sens des aiguilles d'une montre, la clé ressort, revient et recommence. Rend la fin du geste. */
  const bolt = (c, p, t, { size = 'm3', parent, strokes = 3 } = {}) => {
    const two = size === 'm2', out = p.clone().normalize(), head = two ? 0 : 3.25, left = two ? 2.6 : 2.2, BEAT = 0.5, BACK = 0.28, go = t + 1.1, end = go + strokes * BEAT + (strokes - 1) * BACK, TURN = (110 * Math.PI) / 180;
    if (!two) add(FE.nut(), pose3(c.clone().addScaledVector(out, -3.25), out.clone().negate(), Y), { when: [t - 1, t + 0.1], far: out.clone().multiplyScalar(-26), push: out.clone().multiplyScalar(-4), parent });
    const screw = add(two ? FE.screw(1, 4, 1.9, 2) : FE.screw(1.5, 10, 2.75, 3), pose3(c.clone().addScaledVector(out, head + left), out, Y), { when: [t, t + 0.8], far: out.clone().multiplyScalar(22), push: out.clone().multiplyScalar(two ? 3 : 8), parent });
    const tool = new THREE.Group(), allen = allenKey(set.paint.metal), k = two ? 0.55 : 0.82;
    allen.scale.setScalar(k); allen.rotation.x = Math.PI; tool.add(allen);
    const key = add(tool, pose3(c.clone().addScaledVector(out, head + left + (two ? 0.9 : 1.3)), out, Y), { when: [t + 0.35, t + 1.05], far: out.clone().multiplyScalar(40), push: out.clone().multiplyScalar(7), parent, keep: true }), runs = [screw.at, key.at];
    const beat = (now) => { // les tours de la vis, l'angle de la clé, et ce dont elle ressort entre deux coups
      let turns = 0, swing = 0, off = 0;
      for (let i = 0; i < strokes; i++) { const a = go + i * (BEAT + BACK); turns += ramp(now, a, a + BEAT); if (i < strokes - 1) { const u = clamp((now - a - BEAT) / BACK); swing -= smooth(u); off += Math.sin(Math.PI * u); } }
      return { turns, swing: turns + swing, off };
    };
    screw.at = (now) => { runs[0](now); const b = beat(now); screw.hold.position.addScaledVector(out, -left * (b.turns / strokes)); screw.turn.rotation.y = -TURN * b.turns; };
    key.at = (now) => { runs[1](now); const b = beat(now), gone = ramp(now, end + 0.05, end + 0.6); key.hold.position.addScaledVector(out, -left * (b.turns / strokes) + 3.2 * b.off + 50 * gone); key.turn.rotation.y = (-35 * Math.PI) / 180 - TURN * b.swing; key.hold.visible = now > t + 0.35 && gone < 1; };
    return end;
  };
  /** La caméra passe d'une vue à l'autre. Chaque vue : [départ, arrivée, point visé, direction, distance]. */
  const film = (views) => (t) => {
    const c = V(...views[0][2]), dir = V(...views[0][3]).normalize(); let d = views[0][4];
    for (const [a, b, p, e, far] of views.slice(1)) { const u = ramp(t, a, b); c.lerp(V(...p), u); dir.lerp(V(...e).normalize(), u).normalize(); d = d * (far / d) ** u; }
    look(c.clone().addScaledVector(dir, d), c);
  };
  /** Une ligne de plateformes le long de X. Rend les trous. */
  const line = (x, kinds, options) => kinds.map((k) => { const here = x; add(FE.platform(k), along(V(x, 0, 0), X), options); x += { a: 45.8, b: 75.2, c: 138.2 }[k]; return here + { a: 22.8, b: 37.6, c: 69.1 }[k]; });
  const play = (views, total, more = {}) => { const eye = film(views); return { scene, camera, pose: (t) => { for (const i of items) i.at(t); if (more.each) more.each(t); eye(t); }, total, done: total - 0.1, blur: 4, fps: 18, ...more }; };
  return { ...set, kit, add, bolt, line, play };
}

/** Le bas d'un poteau : son Fundament, et le tube planté à travers lui dans le trou. */
const ground = (s, x, long, when) => { s.add(FE.fundament(), pose3(V(x, TOP, 0)), when && { when: when[0], push: V(0, 6, 0) }); s.add(FE.tube(long), pose3(V(x, 2, 0)), when && { when: when[1], far: V(0, 50, 0), push: V(0, 22, 0) }); return 2 + long; };

/* ---------- Un support debout ---------- */
function post(base, founders) {
  const s = studio(base, founders), { add, bolt, line, scene } = s, x = 0, hole = line(-91.6 - 37.6, ['a', 'a', 'b', 'a', 'a'])[2];
  const top = ground(s, hole, 58.1, [[0.4, 1.8], [1.8, 3.5]]), pin = V(x, top - 7.6 + KNEE, 0);
  add(FE.jointA(), pose3(V(x, top - 7.6, 0), Y, X.clone().negate()), { when: [3.4, 4.8], far: V(0, 40, 0), push: V(0, 9, 0) });
  // Le second coude et l'embase basculent ensemble autour du boulon.
  const arm = new THREE.Group(); arm.position.copy(pin); scene.add(arm);
  add(FE.jointA(), pose3(V(0, KNEE, 0), Y.clone().negate(), X), { when: [4.9, 6.2], far: V(40, 10, 0), push: V(12, 0, 0), parent: arm });
  bolt(pin, X, 7.0); // jusqu'à 9,7
  add(FE.hub(false), pose3(V(0, KNEE - 7.6, 0)), { when: [10.1, 11.6], far: V(0, 40, 0), push: V(0, 8, 0), parent: arm });
  return s.play([[0, 0, [0, 30, 0], [0.75, 0.55, 1], 620], [2.6, 4.2, [0, 54, 0], [0.85, 0.4, 0.85], 430], [5, 6.6, [4, 64, 0], [1, 0.32, 0.8], 300], [9.7, 10.8, [0, 66, 0], [0.85, 0.42, 0.95], 400], [12.8, 14.4, [0, 38, 0], [0.7, 0.5, 1], 560]], 15.8, { each: (t) => { arm.rotation.x = 0.5 * ramp(t, 12.0, 13.2); } });
}

/* ---------- Une jambe de force ---------- */
function brace(base, founders) {
  const s = studio(base, founders), { add, bolt, line, scene } = s;
  line(-91.6 - 37.6, ['a', 'a', 'b', 'a', 'a']);
  ground(s, 0, 94.3);
  const tip = 53, R = 13.9 + tip, low = V(0, SEAT + 13.1, R), rise = Math.sqrt(72.6 ** 2 - (R - 14.6) ** 2), high = V(0, low.y + rise, 14.6), u = high.clone().sub(low).normalize();
  add(FE.foot(tip), along(V(0, 0, R), Z.clone().negate()), { when: [0.4, 2.0], far: V(0, 34, 18), push: V(0, 18, 0) });
  add(FE.fundament(), pose3(V(0, SEAT, R)), { when: [1.9, 3.2], push: V(0, 7, 0) });
  add(FE.jointA(), pose3(V(0, low.y - KNEE, R), Y, X.clone().negate()), { when: [3.1, 4.4], push: V(0, 9, 0) });
  add(FE.jointB(), new THREE.Matrix4().makeBasis(Z, Y, X.clone().negate()).setPosition(0, high.y, 0), { when: [4.3, 6.3], far: V(0, 34, 0), push: V(0, 100 - high.y, 0) });
  // Le tube reçoit un Joint-A à chaque bout, à côté de sa place, puis la jambe vient se présenter.
  const leg = new THREE.Group(); scene.add(leg);
  add(FE.tube(58.1), pose3(low.clone().addScaledVector(u, 7.25), u, X), { when: [6.2, 7.2], far: V(40, 20, 0), parent: leg, grey: 3 });
  add(FE.jointA(), pose3(low.clone().addScaledVector(u, KNEE), u.clone().negate(), X), { when: [7.1, 8.2], far: u.clone().multiplyScalar(-24), push: u.clone().multiplyScalar(-9), parent: leg, grey: 2 });
  add(FE.jointA(), pose3(high.clone().addScaledVector(u, -KNEE), u, X), { when: [7.5, 8.6], far: u.clone().multiplyScalar(24), push: u.clone().multiplyScalar(9), parent: leg, grey: 2 });
  bolt(low, X, 10.4);
  bolt(high, X, 14.0);
  return s.play([[0, 0, [0, 14, 34], [0.95, 0.75, 0.75], 470], [4.0, 5.2, [0, 56, 14], [1, 0.45, 0.7], 560], [8.8, 10, [0, 24, 56], [1, 0.36, 0.55], 330], [13.1, 14, [0, 68, 18], [1, 0.3, 0.5], 330], [16.7, 18.3, [0, 40, 24], [0.8, 0.5, 0.85], 560]], 19.6, { each: (t) => { leg.position.x = 34 * (1 - ramp(t, 8.7, 10)); } });
}

/* ---------- Joint-F et Joint-C ---------- */
function joints(base, founders) {
  const s = studio(base, founders), { add, scene } = s, K = (25 * Math.PI) / 180, y = 58, c = Math.cos(K), n = Math.sin(K), H = 22.9 + 37.6 * c, W = 37.6 * n;
  // Deux Platform-B tournées d'un cran de part et d'autre d'une Platform-A : un Tube-D et deux Joint-F tombent juste d'un trou à l'autre.
  const set = (x, z, a, kind) => add(FE.platform(kind), new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z));
  set(-22.9, -W, 0, 'a');
  set(-22.9 - 75.2 * c, -W + 75.2 * n, K, 'b'); set(22.9, -W, -K, 'b');
  set(-22.9 - 121 * c, -W + 121 * n, K, 'a'); set(22.9 + 75.2 * c, -W + 75.2 * n, -K, 'a');
  for (const d of [-1, 1]) { add(FE.fundament(), pose3(V(d * H, TOP, 0))); add(FE.tube(94.3), pose3(V(d * H, 2, 0))); }
  // La traverse se prépare à part, un Joint-F à chaque bout, puis ses deux colliers descendent ensemble sur les deux tubes.
  const bar = new THREE.Group(); scene.add(bar);
  const long = 2 * (H - 9.7);
  add(FE.tube(long), pose3(V(-long / 2, 0, 0), X, Z), { when: [0.3, 1.3], far: V(0, 26, 20), parent: bar, grey: 4 });
  for (const d of [-1, 1]) add(FE.jointF(), along(V(d * H, 0, 0), V(-d, 0, 0)), { when: [1.3 + (d + 1) * 0.3, 2.9 + (d + 1) * 0.3], far: V(d * 26, 8, 0), push: V(d * 12, 0, 0), parent: bar, grey: 3 });
  const top = 96.3;
  for (const d of [-1, 1]) {
    const t = 6.4 + (d + 1) * 0.5;
    add(FE.jointC(), pose3(V(d * H, top + 0.75, 0)), { when: [t, t + 1.3], far: V(0, 36, 0), push: V(0, 12, 0) });
    add(FE.tube(58.1), pose3(V(d * H, top + 1.5, 0)), { when: [t + 1.7, t + 3.3], far: V(0, 30, 0), push: V(0, 13, 0) });
  }
  return s.play([[0, 0, [0, 84, 0], [0.4, 0.42, 1], 690], [6, 7, [0, 98, 0], [0.45, 0.4, 1], 690], [10.4, 12, [0, 72, 0], [0.5, 0.45, 1], 860]], 13.2, { each: (t) => { bar.position.y = mix(120, y, ramp(t, 3.6, 5.8)); } });
}

/* ---------- Deux lignes qui se rejoignent ---------- */
function ends(base, founders) {
  const s = studio(base, founders, 320), { add, line } = s, D = 13.9 + 21.1, back = Z.clone().negate();
  line(-45.8 - 37.6, ['a', 'b', 'a', 'a', 'a']); line(-45.8 - 37.6 - 91.6, ['a', 'a']);
  add(FE.endPiece(false), along(V(0, 0, D), back), { when: [0.5, 2.3], far: V(0, 30, 26), push: V(0, 20, 0) });
  add(FE.platform('a'), along(V(0, 0, D + 45.8), back), { when: [2.3, 3.9], far: V(0, 26, 10), push: V(0, 15, 0) });
  add(FE.platform('a'), along(V(0, 0, D + 91.6), back), { when: [3.7, 5.1], far: V(0, 26, 10), push: V(0, 15, 0) });
  const x = 11;
  add(FE.endPiece(true), along(V(x, 0, -D), Z), { when: [5.3, 7.1], far: V(0, 30, -26), push: V(0, 20, 0) });
  add(FE.platform('a'), along(V(x, 0, -D), back), { when: [7.1, 8.7], far: V(0, 26, -10), push: V(0, 15, 0) });
  add(FE.platform('a'), along(V(x, 0, -D - 45.8), back), { when: [8.5, 9.9], far: V(0, 26, -10), push: V(0, 15, 0) });
  return s.play([[0, 0, [0, 6, 34], [0.75, 0.95, 0.8], 560], [4.8, 6, [8, 6, -30], [0.9, 0.95, 0.45], 560], [10, 11.6, [4, 2, 0], [0.62, 0.85, 0.75], 960]], 13);
}

/* ---------- La voie ---------- */
const DROP = 10.8, HEAD = 24.57;
function track(base, founders) {
  const s = studio(base, founders, 420), { add, scene, paint, kit } = s, GAP = 75.2, N = 9, x0 = -GAP * 4, holes = s.line(x0 - 37.6, Array(N).fill('b')), rail = 2 + 36.2 + HEAD, y = rail - DROP;
  for (const x of holes) { ground(s, x, 36.2); s.add(FE.hub(true), pose3(V(x, 38.2, 0))); }
  const from = x0 - 30, to = -from, WAVE = 1, near = (x) => (x - from) / (to - from);
  add(FE.hose(2, 1.1, to - from, INKS.black), new THREE.Matrix4().setPosition(from, y, 0), { when: [0.4, 2.2], far: V(0, 40, 0), push: V(0, 9, 0) });
  // Les clips de spine : trois dans le cadre, l'un après l'autre ; ceux d'à côté en même temps.
  holes.forEach((x, i) => { const k = clamp((i - 3) / 2) * 2, t = 2.6 + 0.8 * Math.round(k); add(FE.mount(), pose3(V(x, rail, 0), Y, Z), { when: [t, t + 1.3], far: V(0, 34, 0), push: V(0, 7, 0) }); });
  const ties = []; for (const x of holes.slice(0, -1)) for (let i = 1; i < 8; i++) ties.push(x + i * 9.4);
  const first = ties.filter((x) => x > -72).slice(0, 2);
  for (const x of ties) { const slow = first.indexOf(x), t = slow >= 0 ? 5.6 + slow * 0.9 : x < first[0] ? 5.6 : 7.3 + clamp((x - first[1]) / 180) * 2.2; add(FE.tie(), pose3(V(x, rail, 0)), { when: [t, t + (slow >= 0 ? 1.1 : 0.7)], far: V(0, 30, 0), push: V(0, 6, 0) }); }
  // Chaque rail se presse d'un bout à l'autre : ce qui n'est pas encore clipsé reste au-dessus.
  const rails = [1, -1].map((side, i) => { const g = gutter(paint.rail, side); scene.add(g); return { g, side, t: 10.6 + i * 2.3 }; }), n = 220;
  const lay = (t) => { for (const { g, side, t: t0 } of rails) {
    const come = ramp(t, t0, t0 + 0.7), front = mix(-140, 170, smooth((t - t0 - 0.5) / 1.9) * 1) ; g.visible = t > t0;
    if (!g.visible) continue;
    g.trace(Array.from({ length: n }, (_, i) => { const x = mix(from, to, i / (n - 1)), w = smooth((x - front) / 90), lift = (t > t0 + 2.5 ? 0 : w) * 9 + 34 * (1 - come); return { P: V(x, rail + lift, side * 9 * 1 + side * 0.25 * lift), n: Y, open: 0.35 * smooth(1 - Math.abs(x - front) / 22) * (t < t0 + 2.5 ? 1 : 0) }; }));
  } };
  const train = rig(kit, s).train(), cars = kit.legacy.train.vehicles, m = (x) => new THREE.Matrix4().makeBasis(X, Z.clone().negate(), Y).setPosition(x, rail, 0);
  const each = (t) => { lay(t); const go = t > 15.4; train.show(go); if (go) { const w = (t - 15.4) / 3.2; train.place(cars.map((c) => m(mix(-180, 330, w * (1.16 - 0.16 * w)) + c))); } };
  return s.play([[0, 0, [0, 46, 0], [0.45, 0.5, 1], 700], [2.2, 3.2, [0, 52, 0], [0.55, 0.55, 1], 480], [4.9, 5.8, [-52, 56, 0], [0.5, 0.62, 1], 330], [7.0, 8.2, [0, 52, 0], [0.5, 0.58, 1], 560], [10, 11, [0, 54, 0], [0.7, 0.62, 1], 470], [15, 16.2, [0, 42, 0], [0.5, 0.42, 1], 800]], 18.6, { each, blur: 6 });
}

/* ---------- Deux tronçons bout à bout ---------- */
function splice(base, founders) {
  const s = studio(base, founders), { add, scene, paint } = s, H = 13, rail = H + DROP - 10.8 + 0, L = 150, piece = (dir, parent, far) => {
    const g = new THREE.Group(), x0 = dir < 0 ? -L : 0; parent.add(g);
    add(FE.hose(2, 1.1, L, INKS.black), new THREE.Matrix4().setPosition(x0, rail - DROP + 0, 0), { parent: g });
    for (let i = 0; i < 15; i++) add(FE.tie(), pose3(V(dir * (5 + i * 9.4), rail, 0)), { parent: g });
    for (const side of [1, -1]) { const r = gutter(paint.rail, side); r.trace(Array.from({ length: 30 }, (_, i) => ({ P: V(x0 + (L * i) / 29, rail, side * 9), n: Y }))); g.add(r); }
    return g;
  };
  const left = new THREE.Group(), right = new THREE.Group(); scene.add(left, right);
  piece(-1, left); piece(1, right);
  const pin = FE.pinOf(1.1, 27, 2.1, 3), flat = (c) => pose3(c, X, Z);
  add(pin, flat(V(0, rail - DROP, 0)), { when: [0.5, 2.1], far: V(26, 20, 0), push: V(15, 0, 0), keep: true });
  [1, -1].forEach((side, i) => add(FE.pinOf(0.9, 9, 1.9, 1.8), flat(V(0, rail, side * 9)), { when: [2.1 + i * 1.1, 3.5 + i * 1.1], far: V(20, 16, 0), push: V(6, 0, 0), keep: true }));
  return s.play([[0, 0, [4, rail - 4, 0], [0.75, 0.7, 1], 235], [4.6, 5.4, [3, rail - 4, 0], [0.35, 0.75, 1], 260], [7.4, 8.8, [0, rail - 4, 0], [0.4, 0.7, 1], 420]], 9.8, { each: (t) => { right.position.x = mix(70, 1.5, ramp(t, 4.8, 7)); } });
}

/* ---------- Deux segments de lift ---------- */
function segments(base, founders) {
  const s = studio(base, founders), { add, bolt, scene } = s, h = 14.4, L = 133.5;
  add(FE.segC(), pose3(V(-L, h, 0)));
  add(FE.segC(), pose3(V(0, h, 0)), { when: [0.4, 2.6], far: V(50, 24, 0), push: V(16, 0, 0) });
  let t = 2.9;
  const turn = []; for (const [side, y, strokes] of [[1, -5.8, 3], [1, -10.4, 2], [-1, -5.8, 2], [-1, -10.4, 2]]) { if (side < 0 && !turn.length) { turn.push(t - 0.4); t += 0.5; } t = bolt(V(3, h + y, side * (FE.SIDE + 1.25)), V(0, 0, side), t, { size: 'm2', strokes }) + 0.15; }
  const go = t + 0.6;
  // La chaîne glisse dans le canal du haut : un maillon à crochet, puis deux plats.
  const run = new THREE.Group(); run.position.set(0, h - 1.85, 0); scene.add(run);
  const links = Array.from({ length: 56 }, (_, i) => add(FE.chainLink(i % 3 === 0), pose3(V(-i * 6, 0, 0)), { parent: run, when: [0, -1], far: V(), keep: true }));
  const each = (now) => { const head = mix(-L - 20, L - 6, smooth((now - go - 0.1) / 3.2)); run.visible = now > go; run.position.x = head; links.forEach((l, i) => (l.hold.visible = run.visible && head - i * 6 > -L + 2)); };
  return s.play([[0, 0, [0, 10, 0], [0.45, 0.6, 1], 420], [2.2, 3.2, [3, 8, 4], [0.35, 0.35, 1], 190], [turn[0], turn[0] + 0.9, [3, 8, -4], [0.35, 0.35, -1], 190], [go - 0.5, go + 0.6, [-10, 10, 0], [-0.35, 0.75, 1], 420], [go + 2.9, go + 4.2, [0, 8, 0], [-0.9, 0.75, 1], 600]], go + 5.4, { each });
}

/* ---------- Le train hissé ---------- */
/* Les supports du lift, comme sur la photo du kit : un tube couché en travers sous le lift, un Joint-E au milieu dont la pince tient le dessous du segment,
   et deux jambes écartées, chacune sur son pied. `x` : le trou de la plateforme ; `y` : la hauteur du tube couché ; `bar`, `tip`, `tubes` : tube couché, pied, jambe de bas en haut ; `tie` : le tube qui relie les jambes ; `side` : le côté des têtes de boulon. */
const TRESTLES = [
  { x: 48.6, y: 82.34, bar: 22.6, tip: 37.3, tubes: [58.1], side: -1 },
  { x: 177, y: 210.84, bar: 36.2, tip: 78.4, tubes: [94.3, 94.3], tie: 58.1 },
  { x: 326.2, y: 359.75, bar: 36.2, tip: 119.5, tubes: [152.8, 94.3, 94.3], tie: 94.3 },
], RISE = V(1, 1, 0).normalize(), LIFT = 64.68, LEG = KNEE - 7.6;
const legs = ({ x, y, bar, tip }) => [1, -1].map((d) => { const low = V(x, SEAT + 13.1, d * (13.9 + tip)), high = V(x, y, d * (bar / 2 + LEG)); return { d, low, high, u: high.clone().sub(low).normalize() }; });
const clampAt = ({ x, y }) => { const n = V(-RISE.y, RISE.x, 0); return new THREE.Matrix4().makeBasis(Z, n, Z.clone().cross(n)).setPosition(x, y, 0); };
/** Un support de lift, debout. `put(pièce, repère)` le pose. */
function trestle(put, T) {
  const OUT = X.clone().multiplyScalar(T.side || 1), BACK = OUT.clone().negate(), pin = (c) => { put(FE.nut(), pose3(c.clone().addScaledVector(BACK, 3.25), BACK, Y)); put(FE.screw(1.5, 10, 2.75, 3), pose3(c.clone().addScaledVector(OUT, 3.25), OUT, Y)); };
  put(FE.tube(T.bar), pose3(V(T.x, T.y, -T.bar / 2), Z, X)); put(FE.jointE(), clampAt(T));
  for (const { d, low, high, u } of legs(T)) {
    put(FE.jointA(), pose3(V(T.x, T.y, d * (T.bar / 2 - 7.6)), V(0, 0, d), BACK)); put(FE.jointA(), pose3(high.clone().addScaledVector(u, -KNEE), u, OUT)); pin(high);
    put(FE.jointA(), pose3(low.clone().addScaledVector(u, KNEE), u.clone().negate(), OUT)); pin(low);
    let at = LEG; T.tubes.forEach((long, i) => { if (i) { put(FE.jointC(), pose3(low.clone().addScaledVector(u, at + 0.75), u)); at += 1.5; } put(FE.tube(long), pose3(low.clone().addScaledVector(u, at), u)); at += long; });
    if (!T.tie) continue;
    const n = V(0, u.z * d, -u.y * d).multiplyScalar(1).normalize(), q = T.tie / 2 + LEG, s = (q + 14.6 * Math.abs(n.z) - Math.abs(high.z)) / Math.abs(u.z), on = high.clone().addScaledVector(u, -s), face = n.clone().cross(u), eye = on.clone().addScaledVector(n, 14.6);
    put(FE.jointB(), new THREE.Matrix4().makeBasis(n, u, face).setPosition(on)); put(FE.jointA(), pose3(V(T.x, eye.y, d * (T.tie / 2 - 7.6)), V(0, 0, d), face.clone().negate())); pin(eye);
    if (d > 0) put(FE.tube(T.tie), pose3(V(T.x, eye.y, -T.tie / 2), Z, X));
  }
}
const feet = (put, T) => { for (const { d, low } of legs(T)) { put(FE.foot(T.tip), along(V(T.x, 0, low.z), V(0, 0, -d))); put(FE.fundament(), pose3(V(T.x, SEAT, low.z))); put(FE.jointA(), pose3(V(T.x, low.y - KNEE, low.z), Y, X.clone().multiplyScalar(-(T.side || 1)))); } };

/** Monter un support de lift, puis y clipser le lift. */
function carry(base, founders) {
  const s = studio(base, founders, 420), { add, bolt, line, scene } = s, [T, far] = TRESTLES, put = (o, m) => add(o, m), OUT = X.clone().negate(), BACK = X;
  line(-91.6, ['a', 'a', 'b', 'b', 'b']);
  feet(put, T); feet(put, far); trestle(put, far);
  // Le tube couché, le Joint-E glissé jusqu'au milieu, un coude à chaque bout.
  add(FE.tube(T.bar), pose3(V(T.x, T.y, -T.bar / 2), Z, X), { when: [0.3, 1.4], far: V(0, 34, 20) });
  add(FE.jointE(), clampAt(T), { when: [1.3, 3.1], far: V(0, 12, 30), push: V(0, 0, T.bar / 2 + 9) });
  const pairs = legs(T); let t = 2.8;
  for (const { d } of pairs) { add(FE.jointA(), pose3(V(T.x, T.y, d * (T.bar / 2 - 7.6)), V(0, 0, d), BACK), { when: [t, t + 1.3], far: V(0, 8, d * 30), push: V(0, 0, d * 9) }); t += 0.5; }
  // Chaque jambe arrive avec ses deux coudes, contre ceux du tube et du pied.
  for (const { low, high, u } of pairs) { const o = { when: [t + 0.6, t + 2.1], far: V(-34, 8, 0), push: V(-12, 0, 0) }; add(FE.tube(T.tubes[0]), pose3(low.clone().addScaledVector(u, LEG), u), o); add(FE.jointA(), pose3(high.clone().addScaledVector(u, -KNEE), u, OUT), o); add(FE.jointA(), pose3(low.clone().addScaledVector(u, KNEE), u.clone().negate(), OUT), o); t += 0.6; }
  const first = t + 2; t = first;
  for (const c of [pairs[0].high, pairs[1].high]) t = bolt(c, OUT, t, { strokes: 2 }) + 0.1;
  const lower = t; t += 0.5;
  for (const c of [pairs[0].low, pairs[1].low]) t = bolt(c, OUT, t, { strokes: 2 }) + 0.1;
  // Les segments descendent droit dans les deux pinces.
  const rest = new THREE.Group(), n = V(-RISE.y, RISE.x, 0), go = t + 0.7; scene.add(rest);
  for (let i = 0; i < 2; i++) add(FE.segC(), new THREE.Matrix4().makeBasis(RISE, n, Z).setPosition(V(0, LIFT, 0).addScaledVector(RISE, i * 133.5)), { when: [go - 0.2, go + 2.3], far: V(), push: V(), parent: rest, grey: 0.8 });
  for (const side of [1, -1]) for (const y of [-5.8, -10.4]) add(FE.screw(1, 4, 1.9, 2), pose3(V(0, LIFT, 0).addScaledVector(RISE, 136.5).addScaledVector(n, y).add(V(0, 0, side * (FE.SIDE + 1.25))), V(0, 0, side), Y), { when: [go - 0.2, go + 2.3], far: V(), push: V(), parent: rest });
  const each = (now) => { rest.visible = now > go; rest.position.copy(n).multiplyScalar(150 * (1 - ramp(now, go, go + 1.5)) + 9 * (1 - ramp(now, go + 1.7, go + 2.3))); };
  return s.play([[0, 0, [T.x, 58, 0], [-1, 0.42, 0.6], 620], [first - 0.7, first + 0.3, [T.x, 84, 0], [-1, 0.34, 0.5], 330], [lower - 0.2, lower + 0.7, [T.x, 32, 0], [-1, 0.4, 0.35], 460], [go - 0.4, go + 1.1, [110, 125, 0], [-0.35, 0.3, 1], 1150], [go + 2.5, go + 4.2, [110, 120, 0], [0.55, 0.32, 1], 1320]], go + 5.6, { each });
}

/* ---------- La montée ---------- */
function climb(base, founders) {
  const s = studio(base, founders, 620), { add, scene, paint, kit } = s, L = 133.5, slope = new THREE.Group(), N = 6, SPEED = 44;
  slope.rotation.z = Math.PI / 4; slope.position.y = LIFT; scene.add(slope);
  const up = new THREE.Group(), down = new THREE.Group(); slope.add(up, down);
  const dark = (o) => { o.traverse((n) => { if (n.isMesh) n.material = n.material === INKS.deep ? INKS.deep : paint.fresh; }); return o; }, pale = new THREE.MeshStandardMaterial({ color: kit.INK.chain, roughness: 0.5, shadowSide: THREE.DoubleSide });
  const put = (o, m) => add(dark(o), m);
  let x = -91.6; for (const k of ['a', 'a', 'b', 'b', 'b', 'c', 'b', 'b']) { put(FE.platform(k), along(V(x, 0, 0), X)); x += { a: 45.8, b: 75.2, c: 138.2 }[k]; }
  for (const T of TRESTLES) { feet(put, T); trestle(put, T); }
  for (let i = 0; i < N; i++) add(dark(FE.segC()), pose3(V(i * L, 0, 0)), { parent: slope });
  for (const side of [1, -1]) { const r = gutter(paint.rail, side); r.trace(Array.from({ length: 60 }, (_, i) => ({ P: V((N * L * i) / 59, 1.35, side * 9), n: Y }))); slope.add(r); }
  const link = (i) => { const o = FE.chainLink(((i % 3) + 3) % 3 === 0); o.traverse((n) => { if (n.isMesh) n.material = pale; }); return o; };
  for (let i = 0; i < 130; i++) { add(link(i), pose3(V(i * 6, -1.85, 0)), { parent: up }); add(link(i), pose3(V(i * 6 + 18, -12.2, 0), Y.clone().negate(), Z), { parent: down }); }
  const train = rig(kit, s).train(), m = new THREE.Matrix4().makeBasis(X, Z.clone().negate(), Y), place = new THREE.Matrix4().makeRotationZ(Math.PI / 4).setPosition(0, LIFT, 0);
  const each = (t) => { const x = SPEED * t; up.position.x = x % 18; down.position.x = -(x % 18); train.place(kit.legacy.train.vehicles.map((c) => place.clone().multiply(m.clone().setPosition(235 + x + c, 1.35, 0)))); };
  return s.play([[0, 0, [170, 190, 0], [-0.75, 0.5, 1], 1150], [0.2, 7.4, [300, 322, 0], [-0.55, 0.45, 1], 1300]], 7.6, { each, done: 3, blur: 3 });
}

/* ---------- Les essieux dans une vrille ---------- */
const ROLL = { path: { make: () => ({ roll: [[130, 750, 360]], length: 880 }) }, look: { view: [-0.55, 0.34, 1], ground: (at) => ({ main: [at(-15, 0), at(900, 0)] }), slow: 0.05, beyond: 300, follow: ({ look, read, x }) => {
  const c = V(); for (let i = 0; i < 9; i++) c.addScaledVector(read(x - 70 + (i - 4) * 20).P, 1 / 9);
  look(c.clone().add(V(0.75, 0.3, 1).normalize().multiplyScalar(560)), c);
} } };

export const scenes = (founders) => ({
  ...Object.fromEntries(Object.entries({ post, brace, joints, ends, track, splice, segments, carry, climb }).map(([k, f]) => [`founders-${k}`, (kit) => f(kit, founders)])),
  'founders-roll': (kit) => { const made = figure(founders(kit), null, null, ROLL); made.scene.children.find((o) => o.isMesh && o.material.isShadowMaterial).position.y = 9.9 - 16.5; const LATE = 3; return { ...made, pose: (t) => made.pose(t + LATE), total: made.total - LATE, done: 4.2, three: undefined }; },
});
