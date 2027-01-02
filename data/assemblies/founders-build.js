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
     founders-brake     la bande basse, le train passe ; deux vis serrées, la bande monte, et le train s'arrête
     founders-roll      les essieux qui tournent sous les wagons dans une vrille
   Empilements : photos du kit et cotes de data/scenes/build-legacy.mjs (mêmes entraxes). Cotes en millimètres, la table en y = 0. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage, hose } from './cut-scene.js';
import { allenKey } from './chain-scene.js';
import { V, ramp, clamp, smooth, rig, frame, reader } from './rig.js';
import { gutter } from './rails.js';
import { figure } from './figure-scene.js';
import { FE as MAKE, INKS } from './founders-parts.js';

/** Les mêmes pièces, chacune avec sa recette en mémoire : liftParts() en tire son nom. */
const FE = new Proxy(MAKE, { get: (o, k) => (typeof o[k] !== 'function' ? o[k] : (...a) => { const g = o[k](...a); if (g && g.isObject3D) g.userData.part = [k, ...a]; return g; }) });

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
const SLOPE = Math.PI / 4, FOOT = SLOPE - 46 / 62, SEG = 133.5; // la pente, et l'angle de la voie au pied : deux segments B de 23 mm, courbés à 62 mm de rayon
/** La ligne du lift, x = 0 à l'aplomb du pignon : les segments dans l'ordre, chacun avec le repère de son début ; puis ce que tient un Joint-E à `s` mm du début du dernier. */
const LINE = (() => {
  const P = V(6, 54, 0), list = [], put = (kind, a) => list.push({ kind, a, P: P.clone() });
  for (let a = FOOT, i = 0; i < 2; i++) { put('segB', a); const e = a + 23 / 62; P.add(V(62 * (Math.sin(e) - Math.sin(a)), 62 * (Math.cos(a) - Math.cos(e)), 0)); a = e; }
  for (let i = 0; i < 4; i++) { put('segC', SLOPE); P.add(V(Math.cos(SLOPE), Math.sin(SLOPE), 0).multiplyScalar(SEG)); }
  put('segD', SLOPE); const e = SLOPE - 62 / 79; P.add(V(79 * (Math.sin(SLOPE) - Math.sin(e)), 79 * (Math.cos(e) - Math.cos(SLOPE)), 0));
  return { list, end: P.clone(), a: e };
})();
/* Quatre supports, tous sur une fente d'une Platform-B, avec des tubes du kit : la hauteur tombe juste à moins d'un demi-millimètre. */
const TRESTLES = [
  { x: 88.3, y: 82.34, bar: 22.6, tip: 37.3, tubes: [58.1], side: -1 },
  { x: 185.5, y: 179.6, bar: 36.2, tip: 53, tubes: [152.8], tie: 58.1 },
  { x: 324.9, y: 319.1, bar: 22.6, tip: 119.5, tubes: [152.8, 94.3, 58.1], tie: 94.3 },
  { x: 456.9, y: 445.6, bar: 36.2, tip: 119.5, tubes: [152.8, 152.8, 94.3, 22.6], tie: 94.3, lean: SLOPE - 28 / 79 },
], LEG = KNEE - 7.6;
const legs = ({ x, y, bar, tip }) => [1, -1].map((d) => { const low = V(x, SEAT + 13.1, d * (13.9 + tip)), high = V(x, y, d * (bar / 2 + LEG)); return { d, low, high, u: high.clone().sub(low).normalize() }; });
const clampAt = ({ x, y, lean = SLOPE }) => { const n = V(-Math.sin(lean), Math.cos(lean), 0); return new THREE.Matrix4().makeBasis(Z, n, Z.clone().cross(n)).setPosition(x, y, 0); };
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

/** Le bloc motorisé et la ligne de plateformes sous le lift : le train arrive par le disque, la voie monte du côté de l'anneau. `put(pièce, repère)` pose une pièce. */
const PLOT = -87.2, RINGS = 61.66; // le plot du Crosstie-B et l'anneau du bloc, depuis le pignon
function bed(put, kit, paint, after) {
  const g = new THREE.Group(), o = kit.parts.get('lift-unit-1').clone(true); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1000);
  o.traverse((n) => { if (n.isMesh) { n.material = /metal/i.test(n.material.name) ? paint.metal : paint.fresh; } }); g.add(o);
  put(g, new THREE.Matrix4().makeRotationY(Math.PI).setPosition(67.32, 0, 0));
  const BACK = X.clone().negate(), long = { a: 45.8, b: 75.2, c: 138.2 }, holes = [];
  let x = RINGS; for (const k of after) { x += long[k]; put(FE.platform(k), along(V(x, 0, 0), BACK)); holes.push(x - long[k] / 2); }
  return { holes, end: x };
}
/** Les segments du lift, sa pièce de sommet et leurs vis, dans le repère du monde. */
function rising(put, n = 99) {
  const at = ({ P, a }) => new THREE.Matrix4().makeRotationZ(a).setPosition(P);
  LINE.list.slice(0, n).forEach((q, i) => {
    put(FE[q.kind](), q.kind === 'segD' ? new THREE.Matrix4().setPosition(q.P) : at(q)); // le segment D est déjà dessiné sur sa pente
    if (i) for (const side of [1, -1]) for (const y of [-5.8, -10.4]) put(FE.screw(1, 4, 1.9, 2), at(q).multiply(pose3(V(3, y, side * (FE.SIDE + 1.25)), V(0, 0, side), Y)));
  });
  if (n > LINE.list.length) put(FE.liftTop(), new THREE.Matrix4().makeRotationY(Math.PI).setPosition(LINE.end.x + 16, LINE.end.y, 0));
}

/** Le lift, ses supports et la ligne de plateformes qui les porte, pièce par pièce, pour un circuit : [{ model, at: [x, y, z, quaternion] }], avec les noms de founders-circuit.glb. */
export const PLACE = { LINE, TRESTLES, legs, HEAD, PLOT, FOOT, KNEE, LEG, FLAT: 2 + 58.1 + HEAD };
export function liftParts() {
  const out = [], BEAM = { 22.6: 'a', 36.2: 'b', 58.1: 'c', 94.3: 'd', 152.8: 'e' }, TIP = { 37.3: 'a', 53: 'b', 78.4: 'c', 119.5: 'd' }, half = new THREE.Matrix4().makeRotationY(Math.PI), elbow = new THREE.Matrix4().makeTranslation(0, 7.35, 0).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
  const NAMES = { tube: ([long]) => [`support-${BEAM[long]}`], jointA: () => ['joint-a', elbow], jointB: () => ['joint-b'], jointC: () => ['joint-c'], jointE: () => ['joint-e'], foot: ([tip]) => [`foot-${TIP[tip]}`, half], fundament: () => ['base-hex'], platform: ([k]) => [`platform-${k}`], segB: () => ['lift-b'], segC: () => ['lift-c'], segD: () => ['lift-d'], liftTop: () => ['lift-top'], screw: ([r]) => [r < 1.2 ? 'screw-m2' : null], nut: () => [null] }; // l'écrou est dans le Joint-A
  const put = (o, m) => { const [kind, ...args] = o.userData.part, [model, turn] = NAMES[kind](args); if (!model) return; const a = turn ? m.clone().multiply(turn) : m, p = V(), q = new THREE.Quaternion(); a.decompose(p, q, V()); out.push({ model, at: [...p.toArray(), ...q.toArray()] }); };
  const unit = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(67.32, 0, 0), p = V(), q = new THREE.Quaternion(); unit.decompose(p, q, V()); out.push({ model: 'lift-unit-1', at: [...p.toArray(), ...q.toArray()] });
  let x = RINGS; for (const k of ['b', 'b', 'b', 'b', 'a', 'b']) { x += { a: 45.8, b: 75.2 }[k]; put(FE.platform(k), along(V(x, 0, 0), X.clone().negate())); }
  for (const T of TRESTLES) { feet(put, T); trestle(put, T); }
  rising(put);
  return { parts: out, end: x };
}

/** Monter un support de lift, puis y clipser le lift. */
function carry(base, founders) {
  const s = studio(base, founders, 420), { add, bolt, scene, kit } = s, [T, far] = TRESTLES, put = (o, m) => add(o, m), OUT = X.clone().negate(), BACK = X;
  bed((o, m) => add(o, m), kit, { ...s.paint, fresh: s.paint.built }, ['b', 'b', 'b', 'b']);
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
  const rest = new THREE.Group(), n = V(-Math.SQRT1_2, Math.SQRT1_2, 0), go = t + 0.7; scene.add(rest);
  rising((o, m) => add(o, m, { when: [go - 0.2, go + 2.3], far: V(), push: V(), parent: rest, grey: 0.8 }), 4);
  const each = (now) => { rest.visible = now > go; rest.position.copy(n).multiplyScalar(150 * (1 - ramp(now, go, go + 1.5)) + 9 * (1 - ramp(now, go + 1.7, go + 2.3))); };
  return s.play([[0, 0, [T.x, 58, 0], [-1, 0.42, 0.6], 620], [first - 0.7, first + 0.3, [T.x, 84, 0], [-1, 0.34, 0.5], 330], [lower - 0.2, lower + 0.7, [T.x, 32, 0], [-1, 0.4, 0.35], 460], [go - 0.4, go + 1.1, [110, 125, 0], [-0.35, 0.3, 1], 1150], [go + 2.5, go + 4.2, [110, 120, 0], [0.55, 0.32, 1], 1320]], go + 5.6, { each });
}

/* ---------- La montée ---------- */
/* Le lift entier : la voie arrive sur le plot du bloc, les deux segments B relèvent le train, la chaîne le hisse sur quatre segments C, le segment D le couche au sommet, puis il redescend. */
function climb(base, founders) {
  const s = studio(base, founders, 620), { add, scene, paint, kit } = s, CHAIN = 78, PULL = 300;
  const dark = (o) => { o.traverse((n) => { if (n.isMesh && n.material === INKS.black) n.material = paint.fresh; }); return o; }, pale = new THREE.MeshStandardMaterial({ color: kit.INK.chain, roughness: 0.5, shadowSide: THREE.DoubleSide });
  const put = (o, m) => add(dark(o), m), { holes } = bed(put, kit, paint, ['b', 'b', 'b', 'b', 'a', 'b', 'b', 'b', 'b', 'b', 'b', 'b', 'b', 'b', 'b', 'b']);
  for (const T of TRESTLES) { feet(put, T); trestle(put, T); }
  rising(put);

  // La voie, point par point : position, direction, haut.
  const list = [], push = (P, a) => list.push({ P: P.clone(), a, t: V(Math.cos(a), Math.sin(a), 0), n: V(-Math.sin(a), Math.cos(a), 0) });
  const FLAT = 2 + 58.1 + HEAD, first = LINE.list[0], start = first.P.clone().add(V(-Math.sin(FOOT), Math.cos(FOOT), 0).multiplyScalar(1.35)), knots = [[-900, FLAT, 0], [PLOT - 130, FLAT, 0], [PLOT, 43.9 + HEAD, -0.1], [start.x, start.y, Math.tan(FOOT)]];
  for (let i = 0; i < 3; i++) { const [x0, y0, m0] = knots[i], [x1, y1, m1] = knots[i + 1], w = x1 - x0, N = Math.round(w / 2); for (let k = 0; k < N; k++) { const u = k / N, v = 1 - u, y = y0 * (1 + 2 * u) * v * v + m0 * w * u * v * v + y1 * u * u * (3 - 2 * u) - m1 * w * u * u * v, d = ((y1 - y0) * 6 * u * v + m0 * w * v * (1 - 3 * u) + m1 * w * u * (3 * u - 2)) / w; push(V(x0 + w * u, y, 0), Math.atan(d)); } }
  const P = start.clone(); let a = FOOT; push(P, a);
  const run = (L, turn, ease = 0) => { const n = Math.round(L / 1.5), d = L / n, a0 = a; for (let i = 1; i <= n; i++) { const u = i / n, e = a0 + turn * (ease ? smooth(u) : u), h = (a + e) / 2; P.add(V(Math.cos(h) * d, Math.sin(h) * d, 0)); a = e; push(P, a); } };
  run(46 * (62 - 1.35) / 62, 46 / 62); run(4 * SEG, 0); const crest = list.length; run(62 * (79 + 1.35) / 79, -62 / 79);
  run(20, 0); run(150, -52 * Math.PI / 180, 1); const LOW = 84.67;
  // La ligne droite s'arrête là où la remontée finit juste à la hauteur de la voie d'arrivée.
  const bottom = (L) => { const keep = list.length, Q = P.clone(), b = a; run(L, 0); run(260, 52 * Math.PI / 180, 1); const y = P.y; list.length = keep; P.copy(Q); a = b; return y; };
  let lo = 1, hi = 500; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (bottom(m) > LOW) lo = m; else hi = m; } run(lo, 0); run(260, 52 * Math.PI / 180, 1); run(900, 0);
  let S = 0; list.forEach((q, i) => { if (i) S += q.P.distanceTo(list[i - 1].P); q.s = S; q.k = 0; });
  const read = reader(list), sOf = (x) => { let b = 0, c = list.length - 1; while (c - b > 1) { const m = (b + c) >> 1; if (list[m].P.x <= x) b = m; else c = m; } const p = list[b], q = list[c]; return p.s + (q.s - p.s) * (x - p.P.x) / (q.P.x - p.P.x || 1); };

  const s0 = sOf(first.P.x), s1 = sOf(LINE.end.x + 20);
  for (const side of [1, -1]) { const g = gutter(paint.rail, side); g.trace(list.filter((q, i) => i % 2 === 0 || i === list.length - 1).map((q) => ({ P: q.P.clone().addScaledVector(Z, side * 9), n: q.n }))); scene.add(g); }
  const ties = (from, to) => { const n = Math.round((to - from) / 9.4), proto = dark(FE.tie()); for (let i = 0; i <= n; i++) { const q = read(from + ((to - from) * i) / n); add(i ? proto.clone() : proto, pose3(q.P, q.n, Z)); } const line = hose(2, paint.fresh); line.trace(list.filter((q) => q.s >= from - 4 && q.s <= to + 4).filter((q, i) => i % 3 === 0).map((q) => q.P.clone().addScaledVector(q.n, -DROP))); scene.add(line); };
  ties(0, s0 - 8); ties(s1 + 6, S);

  // Les supports de la voie. Ceux d'arrivée et du bas : un tube droit dans sa plateforme. Ceux de la descente : un mât, un coude, et deux jambes de force.
  const deck = new THREE.Group(); deck.position.y = TOP - 9.9; scene.add(deck);
  const kinds = rig(kit, { ...s, scene: deck, paint: { ...paint, built: paint.fresh } }), lift = (q) => ({ ...q, P: q.P.clone().setY(q.P.y - deck.position.y) });
  let x = 67.32 - 195.1; const back = []; for (let i = 0; i < 9; i++) { put(FE.platform('b'), along(V(x, 0, 0), X.clone().negate())); back.push(x - 37.6); x -= 75.2; }
  for (const h of back) { const q = read(sOf(h)); if (Math.abs(q.P.y - FLAT) > 0.6) continue; put(FE.fundament(), pose3(V(h, TOP, 0))); put(FE.tube(58.1), pose3(V(h, 2, 0))); put(FE.hub(true), pose3(V(h, 60.1, 0))); put(FE.mount(), pose3(q.P, q.n, Z)); }
  { const q = read(sOf(PLOT)); put(FE.hub(true), pose3(V(PLOT, 43.9, 0))); put(FE.mount(), pose3(q.P, q.n, Z)); }
  for (const h of holes.filter((v) => v > 500)) {
    let g = sOf(h); for (let i = 0; i < 30; i++) { const q = read(g); g += (h - (q.P.x - q.n.x * 32.1)) * 0.6; } // le boulon à l'aplomb du trou
    const q = read(g); if (q.P.y > 440) continue;
    const straight = q.n.y > 0.999, seat = V(h, 9.9, 0); kinds.support(lift(q), seat, paint.fresh, straight ? 'post' : 'elbow');
    if (q.P.y < 190) continue;
    const mast = [V(h, 9.9, 0), lift(q).P.addScaledVector(q.n, -32.1)];
    for (const d of [1, -1]) kinds.brace(mast, kinds.foot(seat, q.P.y > 300 ? 'c' : 'b', d), q.P.y * 0.55, paint.fresh, true);
  }

  // La chaîne : un maillon à crochet, deux plats, tout autour. Elle monte en haut du canal, passe au sommet, redescend dans celui du bas et tourne sur le pignon.
  const loop = [], far = [], N = list.length;
  for (const q of list) if (q.P.x > 2 && q.P.x < LINE.end.x + 14) { loop.push(q.P.clone().addScaledVector(q.n, -3.2)); far.push(q.P.clone().addScaledVector(q.n, -13.55)); }
  const turn = (from, to, out) => { const c = from.clone().add(to).multiplyScalar(0.5), r = from.clone().sub(c); return Array.from({ length: 9 }, (_, i) => { const u = (Math.PI * (i + 1)) / 10; return c.clone().addScaledVector(r, Math.cos(u)).addScaledVector(out, Math.sin(u) * r.length()); }); };
  const belt = [...loop, ...turn(loop.at(-1), far.at(-1), X), ...[...far].reverse(), ...turn(far[0], loop[0], X.clone().negate())], dist = [0]; belt.forEach((p, i) => dist.push(dist[i] + p.distanceTo(belt[(i + 1) % belt.length])));
  const round = dist.at(-1), count = Math.round(round / 18) * 3, step = round / count, on = (d) => { d = ((d % round) + round) % round; let b = 0, c = belt.length; while (c - b > 1) { const m = (b + c) >> 1; if (dist[m] <= d) b = m; else c = m; } return belt[b].clone().lerp(belt[(b + 1) % belt.length], (d - dist[b]) / (dist[b + 1] - dist[b] || 1)); };
  const model = [true, false].map((h) => { const o = FE.chainLink(h); o.traverse((n) => { if (n.isMesh) { n.material = pale; n.castShadow = n.receiveShadow = true; } }); return o; });
  const links = Array.from({ length: count }, (_, i) => { const o = model[i % 3 ? 1 : 0].clone(); o.matrixAutoUpdate = false; scene.add(o); return o; });

  // Le train : lancé à l'arrivée, hissé à la vitesse de la chaîne, puis lâché par son propre poids.
  const train = rig(kit, s).train(), cars = kit.legacy.train.vehicles, H = 1 / 240, run_ = [], off = s0 - 250; let d = off, v = 190, top = 0;
  const release = list[crest].s + 45;
  for (let i = 0; i < 20 * 240; i++) { run_.push(d); let g = 0; for (const c of cars) g += read(d + c).t.y / cars.length; v -= PULL * g * H; if (d + cars[0] > s0 && (g > 0 || d < release) && d < release + 200) v = Math.max(v, CHAIN); d += v * H; if (!top && d > release) top = i * H; }
  const where = (t) => { const i = Math.min(run_.length - 2, Math.max(0, t / H)), k = Math.floor(i); return run_[k] + (run_[k + 1] - run_[k]) * (i - k); };
  const end = (() => { let i = 0; while (run_[i] < S - 560 && i < run_.length - 1) i++; return i * H; })();
  const total = Math.round(end * CHAIN / (step * 3)) * step * 3 / CHAIN; // la boucle se referme sur un nombre entier de crochets
  const each = (t) => {
    for (let i = 0; i < count; i++) { const o = links[i], q = on(i * step + CHAIN * t), r = on(i * step + CHAIN * t + 3), l = on(i * step + CHAIN * t - 3), dir = r.sub(l).normalize(); o.matrix.copy(pose3(q, V(-dir.y, dir.x, 0), Z)); o.matrixWorldNeedsUpdate = true; }
    const at = where(t); train.place(cars.map((c) => { const q = read(at + c); return new THREE.Matrix4().makeBasis(q.t, Z.clone().negate(), q.n).setPosition(q.P); }));
  };
  const wide = [[330, 205, 0], [-0.42, 0.3, -1], 3000];
  const film = s.play([[0, 0, ...wide], [0.1, 1.6, [20, 70, 0], [-0.7, 0.42, -1], 1150], [2.6, top - 0.2, [430, 420, 0], [-0.5, 0.3, -1], 1250], [top, top + 1.6, ...wide]], total, { each, done: top * 0.55, blur: 3, loop: true });
  return film;
}

/* ---------- Le réglage du frein ---------- */
/* Le segment de freinage comme sur la photo du kit : quatre jambes plantées dans ses colliers, la passerelle derrière, et une bande claire au milieu du
   canal. Deux vis, dans les blocs du flanc, la bombent vers le haut : elle frotte alors sous le train. Repère : x = 0 à l'entrée du segment, le train va
   vers les x croissants, les vis sont du côté z > 0. */
const RUN = { long: 200, legs: [34, 162.4], screws: [51, 179.4], from: 15, to: 185, floor: -5.9 }; // les mêmes places que dans founders-parts.js
/** La bande : plate au fond du canal, ou bombée entre ses deux vis. `set(a, b)` : la hauteur de son dessus au droit de chaque vis. */
function strip(material) {
  const w = 1.75, h = 1.3, r = 0.3, ring = [[-w, r - h], [-w, -r], [-w + r, 0], [w - r, 0], [w, -r], [w, r - h], [w - r, -h], [-w + r, -h], [-w, r - h]], N = 160, rows = ring.length - 1, { from, to, floor, screws: [s0, s1] } = RUN;
  const P = new Float32Array(rows * 2 * (N + 1) * 3), index = [];
  for (let e = 0; e < rows; e++) for (let i = 0; i < N; i++) { const a = e * 2 * (N + 1) + i * 2; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(P, 3)); geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, material); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  mesh.set = (a, b) => {
    let o = 0;
    for (let e = 0; e < rows; e++) for (let i = 0; i <= N; i++) {
      const x = from + ((to - from) * i) / N, edge = Math.min(x - from, to - x) / 46, arch = edge < 1 ? Math.sin((edge * Math.PI) / 2) : 1, y = floor + h + (mix(a, b, clamp((x - s0) / (s1 - s0))) - floor - h) * arch;
      for (const [z, q] of [ring[e], ring[e + 1]]) { P[o++] = x; P[o++] = y + q; P[o++] = z; }
    }
    geometry.attributes.position.needsUpdate = true; geometry.computeVertexNormals();
  };
  return mesh;
}

function brake(base, founders) {
  const s = studio(base, founders, 420), { add, scene, paint, kit } = s, put = (o, m) => add(o, m), HOLE = 23, FACE = FE.SIDE + 3.3, PIN = 23.2;
  // Le segment à la hauteur de ses quatre jambes : un Tube-C entre deux coudes, le pied sur un Feet-C.
  const tip = 53, low = SEAT + 13.1, wide = 13.9 + tip - PIN, high = low + Math.sqrt((58.1 + 2 * LEG) ** 2 - wide ** 2), deck = high + 12.5, RAIL = deck + 1.35;
  put(FE.brakeRun(true), new THREE.Matrix4().setPosition(0, deck, 0));
  for (const x of RUN.legs) for (const d of [1, -1]) {
    const foot = V(x, low, d * (13.9 + tip)), top = V(x, high, d * PIN), u = top.clone().sub(foot).normalize(), out = x < 100 ? X.clone().negate() : X, back = out.clone().negate();
    const pin = (c) => { put(FE.nut(), pose3(c.clone().addScaledVector(back, 3.25), back, Y)); put(FE.screw(1.5, 10, 2.75, 3), pose3(c.clone().addScaledVector(out, 3.25), out, Y)); };
    put(FE.foot(tip), along(V(x, 0, foot.z), V(0, 0, -d))); put(FE.fundament(), pose3(V(x, SEAT, foot.z))); put(FE.jointA(), pose3(V(x, low - KNEE, foot.z), Y, back));
    put(FE.jointA(), pose3(foot.clone().addScaledVector(u, KNEE), u.clone().negate(), out)); put(FE.tube(58.1), pose3(foot.clone().addScaledVector(u, LEG), u)); put(FE.jointA(), pose3(top.clone().addScaledVector(u, -KNEE), u, out));
    put(FE.jointA(), pose3(V(x, high, d * (PIN - KNEE)), V(0, 0, d), back)); pin(foot); pin(top);
  }
  // La passerelle, sur ses deux consoles vissées au flanc.
  for (const x of [66, 130]) put(FE.walkBracket(), new THREE.Matrix4().makeBasis(Z, Y, X.clone().negate()).setPosition(x, deck - 9.6, -FE.SIDE - 15.6));
  put(FE.walkway(), new THREE.Matrix4().setPosition(26, deck + 12, -FE.SIDE - 15.6));

  // La voie autour : elle descend vers le frein, et repart vers le lift. Chaque hauteur est celle d'un poteau fait de tubes du kit.
  const TUBES = { '-4': [94.3, 36.2], '-3': [94.3], '-2': [58.1, 22.6], 3: [58.1], 4: [58.1], 5: [58.1], 6: [58.1], 7: [58.1], 8: [58.1] }, post = (k) => 2 + TUBES[k].reduce((a, b) => a + b + 1.5, -1.5) + HEAD, at = (k) => HOLE + 75.2 * k;
  const knots = [[at(-9), post(-4) + 190], [at(-4), post(-4)], [at(-3), post(-3)], [at(-2), post(-2)], [0, RAIL], [RUN.long, RAIL], [at(3), post(3)], [at(5), post(5)], [at(12), post(5)]], slope = knots.map((q, i) => { if (Math.abs(q[1] - RAIL) < 0.01 || i >= 6) return 0; const p = knots[Math.max(0, i - 1)], n = knots[i + 1]; return (n[1] - p[1]) / (n[0] - p[0]); });
  const list = [], push = (x, y, m) => { const a = Math.atan(m); list.push({ P: V(x, y, 0), t: V(Math.cos(a), Math.sin(a), 0), n: V(-Math.sin(a), Math.cos(a), 0), k: 0 }); };
  for (let i = 0; i < knots.length - 1; i++) { const [x0, y0] = knots[i], [x1, y1] = knots[i + 1], m0 = slope[i], m1 = slope[i + 1], w = x1 - x0, N = Math.round(w / 2); for (let k = 0; k < N; k++) { const u = k / N, v = 1 - u; push(x0 + w * u, y0 * (1 + 2 * u) * v * v + m0 * w * u * v * v + y1 * u * u * (3 - 2 * u) - m1 * w * u * u * v, ((y1 - y0) * 6 * u * v + m0 * w * v * (1 - 3 * u) + m1 * w * u * (3 * u - 2)) / w); } }
  let S = 0; list.forEach((q, i) => { if (i) S += q.P.distanceTo(list[i - 1].P); q.s = S; });
  const read = reader(list), sOf = (x) => { let b = 0, c = list.length - 1; while (c - b > 1) { const m = (b + c) >> 1; if (list[m].P.x <= x) b = m; else c = m; } return list[b].s + ((list[c].s - list[b].s) * (x - list[b].P.x)) / (list[c].P.x - list[b].P.x); };
  for (const side of [1, -1]) { const g = gutter(paint.rail, side); g.trace(list.filter((q, i) => i % 2 === 0 || i === list.length - 1).map((q) => ({ P: q.P.clone().addScaledVector(Z, side * 9), n: q.n }))); scene.add(g); }
  const ties = (from, to) => { const n = Math.round((to - from) / 9.4), proto = FE.tie(); for (let i = 0; i <= n; i++) { const q = read(from + ((to - from) * i) / n); put(i ? proto.clone() : proto, pose3(q.P, q.n, Z)); } const line = hose(2, paint.built); line.trace(list.filter((q) => q.s >= from - 5 && q.s <= to + 5).filter((q, i) => i % 3 === 0).map((q) => q.P.clone().addScaledVector(q.n, -DROP))); scene.add(line); };
  ties(0, sOf(0) - 6); ties(sOf(RUN.long) + 6, S);
  for (let k = -9; k < 12; k++) put(FE.platform('b'), along(V(at(k) - 37.6, 0, 0), X));
  for (const k of Object.keys(TUBES)) {
    const x = at(+k), q = read(sOf(x)); let y = 2; put(FE.fundament(), pose3(V(x, TOP, 0)));
    TUBES[k].forEach((long, i) => { if (i) { put(FE.jointC(), pose3(V(x, y + 0.75, 0))); y += 1.5; } put(FE.tube(long), pose3(V(x, y, 0))); y += long; });
    put(FE.hub(true), pose3(V(x, y, 0))); put(FE.mount(), pose3(q.P, q.n, Z));
  }

  // La bande, les deux vis et la clé.
  const pale = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.5, side: THREE.DoubleSide }), band = strip(pale); band.position.y = deck; scene.add(band);
  const train = rig(kit, s).train(), cars = kit.legacy.train.vehicles; let belly = Infinity;
  { const q = V(), m = new THREE.Matrix4(); for (const part of kit.legacy.train.parts) { const p = kit.train(part.key).attributes.position; for (const a of part.instances) { m.compose(V(a[0], a[1], a[2]), new THREE.Quaternion(a[3], a[4], a[5], a[6]), V(1, 1, 1)); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).applyMatrix4(m); if (Math.abs(q.y) < 1.7) belly = Math.min(belly, q.z); } } } }
  const LOW = -3, HIGH = belly + 1.35;
  const heads = RUN.screws.map((x) => { const g = FE.screw(1.5, 7, 2.6, 2.2); g.traverse((n) => { if (n.isMesh) n.material = n.material.clone(); }); return add(g, pose3(V(x, deck - 6.5, FACE), Z, Y)); });
  const tool = new THREE.Group(), allen = allenKey(paint.metal); allen.scale.setScalar(0.8); allen.rotation.x = Math.PI; tool.add(allen); tool.matrixAutoUpdate = false; scene.add(tool);
  const T = { out: 2.5, near: 3.9, first: 4.0, second: 8.1, wide: 12.3, back: 13.7, stop: 16.3, end: 18.6 }, BEAT = 0.58, HAND = 0.34, STROKES = 3, TURN = 1.9, OUT = 1.5;
  /** Trois coups de clé, le grand bras toujours vers le haut ; entre deux, elle ressort de la vis et revient. */
  const turning = (t, from) => {
    const u = t - from, v = u - 0.8, one = BEAT + HAND; let turns = 0, swing = 0, off = 0;
    for (let i = 0; i < STROKES; i++) { const a = i * one; turns += ramp(v, a, a + BEAT); if (i < STROKES - 1) { const w = clamp((v - a - BEAT) / HAND); swing -= smooth(w); off += Math.sin(Math.PI * w); } }
    const gone = ramp(v, STROKES * one - HAND + 0.1, STROKES * one + 0.4); return { done: turns / STROKES, angle: -1.45 - TURN * (turns + swing), off: 42 * (1 - ramp(u, 0, 0.7)) + 42 * gone + 3.4 * off, shown: u > 0 && gone < 1 };
  };
  const nose = sOf(0), stop = sOf(RUN.long - 9), start = nose - 380;
  const each = (t) => {
    const runs = [turning(t, T.first), turning(t, T.second)];
    band.set(mix(LOW, HIGH, runs[0].done), mix(LOW, HIGH, runs[1].done));
    runs.forEach((r, i) => { heads[i].hold.position.z = FACE + OUT * (1 - r.done); heads[i].turn.rotation.y = -TURN * STROKES * r.done; });
    const i = runs[1].shown ? 1 : 0, r = runs[i]; tool.visible = r.shown;
    tool.matrix.copy(pose3(V(RUN.screws[i], deck - 6.5, FACE + OUT * (1 - r.done) + 3.1 + r.off), Z, Y)).multiply(new THREE.Matrix4().makeRotationY(r.angle)); tool.matrixWorldNeedsUpdate = true;
    // Bande basse, le train file ; bande haute, il ralentit en frottant et s'arrête sur le segment.
    let d; if (t < T.back - 0.5) d = start + 1000 * clamp(t / T.out) * (1 - 0.1 * clamp(t / T.out)); else { const u = clamp((t - T.back + 0.5) / (T.stop - T.back + 0.5)); d = start + (stop - start) * (1 - (1 - u) ** 2.3); }
    train.show(t < T.out || t > T.back - 0.5); train.place(cars.map((c) => { const q = read(Math.min(S, d + c)); return new THREE.Matrix4().makeBasis(q.t, Z.clone().negate(), q.n).setPosition(q.P); }));
  };
  const all = [[104, 62, 0], [0.34, 0.42, 1], 1300], near = (x, e) => [[x, deck - 3, 4], e, 400];
  return s.play([[0, 0, ...all], [T.out - 0.2, T.near, ...near(RUN.screws[0] + 8, [0.5, 1.15, 1])], [T.second - 0.5, T.second + 0.6, ...near(RUN.screws[1] - 8, [0.45, 1.15, 1])], [T.wide - 0.2, T.back, [100, 70, 0], [0.62, 0.62, 1], 900]], T.end, { each, done: T.end - 0.1, blur: 6 });
}

/* ---------- Les essieux dans une vrille ---------- */
const ROLL = { path: { make: () => ({ roll: [[130, 750, 360]], length: 880 }) }, look: { view: [-0.55, 0.34, 1], ground: (at) => ({ main: [at(-15, 0), at(900, 0)] }), slow: 0.05, beyond: 300, follow: ({ look, read, x }) => {
  const c = V(); for (let i = 0; i < 9; i++) c.addScaledVector(read(x - 70 + (i - 4) * 20).P, 1 / 9);
  look(c.clone().add(V(0.75, 0.3, 1).normalize().multiplyScalar(560)), c);
} } };

export const scenes = (founders) => ({
  ...Object.fromEntries(Object.entries({ post, brace, joints, ends, track, splice, segments, carry, climb, brake }).map(([k, f]) => [`founders-${k}`, (kit) => f(kit, founders)])),
  'founders-roll': (kit) => { const made = figure(founders(kit), null, null, ROLL); made.scene.children.find((o) => o.isMesh && o.material.isShadowMaterial).position.y = 9.9 - 16.5; const LATE = 3; return { ...made, pose: (t) => made.pose(t + LATE), total: made.total - LATE, done: 4.2, three: undefined }; },
});
