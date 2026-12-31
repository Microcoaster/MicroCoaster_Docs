/* La boucle des deux loopings (directive ::assembly) :
     loop-shapes   un looping rond, puis un looping en goutte de même hauteur, pris d'un seul élan par le même train
   Derrière le train, un trait par traverse : la force ressentie en ce point, v²/(r·g) plus la part de la pesanteur, à la même
   échelle partout. Le départ est celui que demande le looping rond, sans pertes. Hauteur, rayons au sommet et dans le creux :
   ceux du tableau de la page de la physique. Les branches passent côte à côte. Le temps est ralenti. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, ACCENT, clamp, smooth, rig, reader, open } from './rig.js';

const LOW = 66, H = 310, G = 9810, SIDE = 31, ONE = 13, SLOW = 0.145, TOP = 60, DIP = 300, STEP = 1;

/** La courbure de la goutte quand la voie a tourné de `a` : large en bas, serrée au sommet. L'exposant donne la hauteur voulue. */
const drop = (() => {
  const make = (p) => (a) => { const u = 1 - Math.abs(a / Math.PI - 1); return 1 / DIP + (1 / TOP - 1 / DIP) * u ** p; };
  const tall = (p) => { let y = 0; const k = make(p); for (let i = 0; i < 2000; i++) { const a = (Math.PI * (i + 0.5)) / 2000; y += (Math.sin(a) / k(a)) * (Math.PI / 2000); } return y; };
  let lo = 0.2, hi = 6;
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (tall(m) < H) lo = m; else hi = m; }
  return make((lo + hi) / 2);
})();

function shapes(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 640 }), { scene, camera, look, paint } = set, tools = rig(kit, set);
  // La voie : droite, le rond, droite, la goutte, droite.
  const list = [], marks = {};
  let P = V(), a = 0, s = 0;
  const put = (k) => list.push({ P: P.clone(), t: V(Math.cos(a), Math.sin(a), 0), n: V(-Math.sin(a), Math.cos(a), 0), k, a, s });
  const go = (k) => { put(k); const h = a + (k * STEP) / 2; P.add(V(Math.cos(h) * STEP, Math.sin(h) * STEP, 0)); a += k * STEP; s += STEP; };
  const loop = (name, k) => { const from = list.length; a = 0; while (a < 2 * Math.PI) go(k(a)); a = 0; marks[name] = [from, list.length]; };
  for (let i = 0; i < 270; i++) go(0);
  loop('round', () => 2 / H);
  for (let i = 0; i < 190; i++) go(0);
  loop('drop', drop);
  for (let i = 0; i < 230; i++) go(0);
  const shift = (i) => { const w = ([f, e]) => smooth(0.5 + (i - (f + e) / 2) / (e - f) / 1.25); return SIDE * (2 * w(marks.round) - 1) - SIDE * 2 * w(marks.drop); };
  const centre = (list[0].P.x + P.x) / 2;
  list.forEach((q, i) => { q.P.x -= centre; q.P.y += LOW; q.P.z = shift(i); });
  list.forEach((q, i) => { q.t = list[Math.min(list.length - 1, i + 1)].P.clone().sub(list[Math.max(0, i - 1)].P).normalize(); q.n.addScaledVector(q.t, -q.n.dot(q.t)).normalize(); });
  const L = list[list.length - 1].s, read = reader(list);
  tools.track(list.filter((_, i) => i % 5 === 0 || i === list.length - 1), { length: L, at: (u) => read(u * L), spine: paint.fresh });

  // La base et les supports : chaque tête prend le pied libre le plus proche de l'endroit voulu.
  const names = 'accccccca', { seats } = tools.line(-(138.2 * 7 + 45.8 * 2) / 2, names), spots = [], used = new Set();
  seats.forEach((p) => { spots.push({ p, z: 0 }); for (const [m, r] of [['a', 51.2], ['b', 66.9], ['c', 92.3], ['d', 133.4]]) for (const z of [-1, 1]) spots.push({ p, z: z * r, m, side: z }); });
  const stand = (i, dx, z) => {
    const q = list[Math.round(i)], x = q.P.x - q.n.x * 32.1 + dx, best = spots.filter((o) => !used.has(`${o.p.x} ${Math.sign(o.z)}`)).reduce((b, o) => { const d = Math.hypot(o.p.x - x, (o.z - z) * 0.8); return !b || d < b.d ? { o, d } : b; }, null).o;
    used.add(`${best.p.x} ${Math.sign(best.z)}`);
    tools.support(q, best.m ? tools.foot(best.p, best.m, best.side) : best.p.clone());
  };
  const angle = (name, deg) => { const [f, e] = marks[name]; for (let i = f; i < e; i++) if ((list[i].a * 180) / Math.PI >= deg) return i; return e; };
  for (const [name, z, up, low] of [['round', -1, 114, 50], ['drop', 1, 104, 40]]) {
    stand(angle(name, up), 34, z * 92);
    stand(angle(name, low), 14, z * 51);
    stand(angle(name, 360 - low), -14, -z * 51);
    stand(angle(name, 360 - up), -34, -z * 92);
    stand(marks[name][0] - 26, 0, z * 51);
    stand(marks[name][1] + 26, 0, -z * 51);
  }
  stand(150, 0, -51); stand(12, 0, -51);
  stand((marks.round[1] + marks.drop[0]) / 2, 0, 51);
  stand(list.length - 150, 0, -51); stand(list.length - 12, 0, -51);

  const segment = ([a, b], p) => { const d = b.clone().sub(a), u = clamp(p.clone().sub(a).dot(d) / d.lengthSq()); return p.distanceTo(a.clone().addScaledVector(d, u)); };
  const tight = tools.legs.map((g) => Math.round(Math.min(...list.filter((q) => q.P.distanceTo(g[1]) > 60).map((q) => segment(g, q.P))))); // un support ne passe jamais dans la voie

  // La force ressentie en chaque point, et ses traits.
  const start = LOW + H + H / 4, square = (y) => 2 * G * (start - y), felt = list.map((q) => (square(q.P.y) * q.k) / G + Math.cos(q.a));
  const every = 9.4, N = Math.floor(L / every), bar = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.5, 1.5, 1, 14).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: ACCENT, roughness: 0.6 }), N);
  bar.frustumCulled = false;
  scene.add(bar);
  const at = Array.from({ length: N }, (_, i) => { const x = (i + 0.5) * every, q = read(x); return { x, q, f: felt[Math.min(felt.length - 1, Math.round(x))], turn: new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.n) }; });

  const train = tools.train(), line = open(kit, list), DT = 0.002, table = [];
  for (let x = 70; x < L + 260;) { table.push(x); x += Math.sqrt(square(read(clamp(x / L) * L).P.y)) * DT * SLOW; }
  const run = table.length * DT, total = run + 2.4, m = new THREE.Matrix4(), one = V(1, 1, 1);
  const pose = (t) => {
    const x = table[Math.min(table.length - 1, Math.max(0, Math.floor(t / DT)))], out = x + 62 > L - 4;
    train.show(!out);
    if (!out) train.place(line.poses(x + 62, kit.legacy.train));
    at.forEach(({ x: s0, q, f, turn }, i) => {
      const grow = smooth((x - 74 - s0) / 30);
      bar.setMatrixAt(i, m.compose(q.P.clone().addScaledVector(q.n, 3), turn, one.set(1, Math.max(0.001, Math.max(0, f) * ONE * grow), 1)));
      if (grow <= 0) bar.setMatrixAt(i, m.makeScale(0, 0, 0));
    });
    bar.instanceMatrix.needsUpdate = true;
    const c = V(-22, 200, 0);
    look(c.clone().addScaledVector(V(-0.3, 0.2, 1).normalize(), 2640), c);
  };
  const low = [Math.max(...felt.slice(...marks.round)), Math.max(...felt.slice(...marks.drop))];
  return { scene, camera, pose, total, done: total, blur: 8, fps: 20, info: { tight, L, low, run, min: Math.min(...felt), x: list.at(-1).P.x } };
}

export const LOOP = { 'loop-shapes': shapes };
