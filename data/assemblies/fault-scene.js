/* Les pannes montrées en mouvement, avec le geste qui répare (directive ::assembly, page help/troubleshooting) :
     fault-hill   le train cale sur une bosse trop haute et redescend dans le creux. On le ramène, un tube plus court remplace celui du sommet,
                  et le train passe
     fault-tie    une traverse est sortie du rail : le train bute dessus. On le recule, la traverse se reclipse, et le train passe
   Le train entre et sort par les bords du cadre : la boucle se referme seule. Le mouvement suit la pente, avec une perte par millimètre. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, HEAD, clamp, smooth, ramp, frame, rig, reader, open } from './rig.js';
import { FLOOR, row, lay } from './ground.js';
import { stand } from './stand.js';

const G = 9810, DT = 0.004, MID = 55;

/** La voie tirée d'un profil : points tous les millimètres, sur la longueur `L`. */
function profile(height, from, L) {
  const list = [{ P: V(from, height(from), 0), s: 0, k: 0 }];
  for (let s = 0; s < L; s++) { const p = list[list.length - 1].P, d = height(p.x + 0.5) - height(p.x - 0.5); list.push({ P: V(p.x + 1 / Math.hypot(1, d), height(p.x + 1 / Math.hypot(1, d)), 0), s: s + 1, k: 0 }); }
  list.forEach((q, i) => { q.t = list[Math.min(L, i + 1)].P.clone().sub(list[Math.max(0, i - 1)].P).normalize(); q.n = V(-q.t.y, q.t.x, 0); });
  return list;
}

/** Le train lâché en `s0` à la vitesse `v0` : sa place à chaque instant, jusqu'à ce qu'il sorte, ou qu'il ait calé, soit redescendu, et s'arrête en remontant la première pente : c'est là qu'on le rattrape. */
function roll(read, L, s0, v0, loss, slow) {
  const table = [];
  let s = s0, v = v0, turns = 0;
  for (let i = 0; i < 30 / DT && turns < 2 && s < L - 4; i++) {
    table.push(s);
    const was = Math.sign(v);
    v -= G * (read(clamp((s - MID) / L) * L).t.y + loss * was) * slow * DT;
    if (Math.sign(v) !== was) turns++;
    s += v * slow * DT;
  }
  return table;
}

/** Les pièces posées par `make`, déplacées ensemble : `move(décalage)`. */
function bundle(tools, make) {
  const from = tools.made.length;
  make();
  const list = tools.made.slice(from).map(({ holder }) => [holder, holder.matrix.clone()]), M = new THREE.Matrix4();
  return { move: (d) => list.forEach(([h, m]) => h.move(M.makeTranslation(d.x, d.y, d.z).multiply(m))), show: (on) => list.forEach(([h]) => (h.visible = on)) };
}

function hill(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 900 }), { camera, look, paint } = set, tools = rig(kit, set);
  const LOW = 58, TALL = 124, FAIR = 78, WIDE = 400, TOP = 150, FROM = -900, L = 1960;
  const height = (h) => (x) => LOW + (x < -620 ? TOP : x < -240 ? (TOP * (1 + Math.cos((Math.PI * (x + 620)) / 380))) / 2 : Math.abs(x) < WIDE / 2 ? (h * (1 + Math.cos((2 * Math.PI * x) / WIDE))) / 2 : 0);
  const course = (h) => { const list = profile(height(h), FROM, L); return { list, read: reader(list) }; }, tall = course(TALL), fair = course(FAIR);
  const thin = (list) => list.filter((_, i) => i % 5 === 0 || i === list.length - 1), track = tools.track(thin(tall.list), { length: L, at: (u) => tall.read(u * L), spine: paint.fresh });
  // La base, droite : le trou de la Platform-A du milieu tombe sous le sommet.
  const base = lay(tools, row(['c', 'c', 'c', 'c', 'c', 'c', 'a', 'c', 'c', 'c', 'c', 'c', 'c', 'c'], 6, 0)), mid = base.holes.reduce((p, q) => (Math.abs(q.at.x) < Math.abs(p.at.x) ? q : p));
  const near = (x) => tall.list.reduce((p, q) => (Math.abs(q.P.x - x) < Math.abs(p.P.x - x) ? q : p)).s;
  mid.used = true;
  const held = stand(tools, { read: tall.read, thin: thin(tall.list), base, spots: [-720, -560, -400, -225].map((x) => [near(x), 50]), legs: [], grounds: [mid.at] });
  // Après la bosse, la voie glisse un peu quand la bosse change : ces supports-là sont posés sur le plat, hors du calcul.
  for (const x of [225, 385, 545, 700]) { const h = base.holes.reduce((p, q) => (Math.abs(q.at.x - x) < Math.abs(p.at.x - x) ? q : p)); tools.support({ P: V(h.at.x, LOW, 0), t: V(1, 0, 0), n: V(0, 1, 0) }, h.at.clone().setY(FLOOR)); }
  const foot = mid.at.clone().setY(FLOOR), sole = foot.y - 8.5, up = V(0, 1, 0), ahead = V(1, 0, 0), peak = (h) => LOW + h;
  tools.base(foot);
  const tube = (h, ink) => bundle(tools, () => tools.tube(V(0, sole, 0), V(0, peak(h) - HEAD, 0), ink)), old = tube(TALL, paint.fresh), young = tube(FAIR, paint.fresh);
  const head = bundle(tools, () => { tools.piece('tie-mount', frame(V(0, peak(TALL), 0), up, ahead)); tools.piece('hub-c', frame(V(0, peak(TALL) - HEAD, 0), up, ahead)); });
  const train = tools.train(), lines = [tall, fair].map((q) => open(kit, q.list)), LOSS = 0.06, SLOW = 0.25, START = 285;
  const first = roll(tall.read, L, START, 600, LOSS, SLOW), second = roll(fair.read, L, START, 600, LOSS, SLOW), stuck = first[first.length - 1];
  const A = first.length * DT, B = A + 0.25, C = B + 1.6, D = C + 5.2, total = Math.round((D + second.length * DT) * 10) / 10, LIFT = 34;
  let shown = -1;
  const pose = (time) => {
    const t = time >= total ? A - 0.3 : time;
    const up1 = ramp(t, C, C + 0.8), down = ramp(t, C + 3.6, C + 4.8), h = TALL + LIFT * up1 * (1 - down) + (FAIR - TALL) * down;
    if (Math.abs(h - shown) > 1e-4) { const q = course(h); track.trace(thin(q.list), (u) => q.read(u * L)); head.move(V(0, h - TALL, 0)); shown = h; }
    const out = ramp(t, C + 0.9, C + 2.1), come = ramp(t, C + 2.1, C + 3.5), far = V(40, 0, 620);
    old.show(out < 0.999);
    old.move(V(0, 14 * smooth(out * 5), 0).addScaledVector(far, smooth((out - 0.18) / 0.82)));
    young.show(come > 0.001);
    young.move(V(0, 14 * smooth((1 - come) * 5), 0).addScaledVector(far, smooth((1 - come - 0.18) / 0.82)));
    const pushed = stuck + (START - stuck) * smooth((t - B) / (C - B)), s = t < A ? first[Math.floor(t / DT)] : t < D ? (t < B ? stuck : pushed) : second[Math.min(second.length - 1, Math.floor((t - D) / DT))];
    train.place(lines[t < D ? 0 : 1].poses(s, kit.legacy.train));
    const c = V(-30, 104, 0);
    look(c.clone().addScaledVector(V(0.16, 0.42, 1).normalize(), 2420), c);
  };
  return { scene: set.scene, camera, pose, total, done: total, blur: 6, fps: 18, info: { A, D, total, stuck, top: near(0), held, last: second[second.length - 1], passed: second[second.length - 1] > L - 20 } };
}

/** De près : la traverse sortie du rail le plus proche pend sous la voie, sur le passage des roues du dessous. */
function tie(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 420 }), { camera, look, paint } = set, tools = rig(kit, set);
  const Y = 74, L = 1400, FROM = -700, PITCH = 9.4, N = Math.floor(L / PITCH), BAD = Math.round((700 + 62) / PITCH), list = profile(() => Y, FROM, L), read = reader(list), thin = list.filter((_, i) => i % 10 === 0 || i === L);
  const track = tools.track(thin, { length: L, at: (u) => read(u * L), count: N, spine: paint.fresh }), at = read(((BAD + 0.5) * L) / N), rest = frame(at.P, at.n, at.t), none = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const m of track.ties) { m.setMatrixAt(BAD, none); m.instanceMatrix.needsUpdate = true; }
  const loose = tools.piece('tie', rest, paint.fresh), pivot = at.P.clone().add(V(0, 0, -9)); // elle tourne autour du rail du fond, où elle tient encore
  const base = lay(tools, row(['c', 'c', 'c', 'c', 'c', 'a', 'c', 'c', 'c', 'c', 'c'], 5, -78));
  for (const x of [-540, -385, -232, -78, 75, 230, 380, 540]) { const h = base.holes.reduce((p, q) => (Math.abs(q.at.x - x) < Math.abs(p.at.x - x) ? q : p)); tools.support({ P: V(h.at.x, Y, 0), t: V(1, 0, 0), n: V(0, 1, 0) }, h.at.clone().setY(FLOOR)); }
  const train = tools.train(), line = open(kit, list), NOSE = 9.5, HIT = at.P.x + 700 - NOSE, START = 250, END = 1250, T = { hit: 1.5, hold: 3.6, back: 4.6, turn: 4.9, set: 6.1, go: 6.7, out: 8.6 };
  const M = new THREE.Matrix4(), swing = (a) => loose.move(new THREE.Matrix4().makeTranslation(pivot.x, pivot.y, pivot.z).multiply(M.makeRotationX(a)).multiply(new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z)).multiply(rest));
  const pose = (time) => {
    const t = time >= T.out ? T.hit + 0.5 : time;
    const near = clamp(t / T.hit), jolt = t > T.hit && t < T.hold ? -3 * Math.sin((t - T.hit) * 22) * Math.exp(-(t - T.hit) * 7) : 0;
    const s = t < T.hit ? START + (HIT - START) * near : t < T.hold ? HIT + Math.min(0, jolt) : t < T.go ? HIT - 105 * ramp(t, T.hold, T.back) : HIT - 105 + (END - HIT + 105) * clamp((t - T.go) / (T.out - T.go)) ** 1.5;
    train.place(line.poses(s, kit.legacy.train));
    const done = ramp(t, T.turn, T.set), knock = t > T.hit && t < T.hold ? 0.03 * Math.sin((t - T.hit) * 30) * Math.exp(-(t - T.hit) * 7) : 0;
    swing((0.34 + knock) * (1 - done) - 0.035 * Math.sin(Math.PI * clamp((t - T.set + 0.05) / 0.3)));
    const close = ramp(t, T.hit - 0.1, T.hit + 1.3) * (1 - ramp(t, T.set + 0.2, T.go + 0.9)), c = V(0, Y - 4, 0).lerp(at.P.clone().add(V(0, -4, 6)), close);
    look(c.clone().addScaledVector(V(0.34, 0.3, 1).normalize().lerp(V(0.42, 0.12, 1).normalize(), close), 1020 * (330 / 1020) ** close), c);
  };
  return { scene: set.scene, camera, pose, total: T.out, done: T.out, blur: 8, fps: 20, info: { N, BAD, x: at.P.x, HIT } };
}

export const FAULT = { 'fault-hill': hill, 'fault-tie': tie };
