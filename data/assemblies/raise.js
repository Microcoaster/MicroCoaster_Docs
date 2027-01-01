/* Ce que partagent les montages animés d'une figure entière (looping-scene.js, tower-scene.js) : les pièces descendent en place
   groupe par groupe, noires puis grises, la spine se déroule, les traverses se clipsent, les rails glissent, et le train passe. */

import * as THREE from '/vendor/three/three.module.min.js';
import { V, GAUGE, RAIL, SPINE, DROP, clamp, smooth, reader, open, frame } from './rig.js';

const FALL = 0.55, HIGH = 40, G = 9810, SLOW = 0.17;

/** `list` : la voie [{ P, n }] dans le sens du train ; `groups` : les pièces, dans l'ordre ; `mounts` : les points des têtes, sans
    traverse ; `view` : { aim, dir, far } ; `start` : la hauteur d'où vient le train ; `slow` : les premiers groupes, posés plus posément. */
export function raise(kit, set, tools, { list, groups, mounts, view, start, slow = 3, pace = 0.075, info = {} }) {
  const { scene, camera, look, paint } = set, grow = (l) => l.forEach((q, i) => { q.t = l[Math.min(l.length - 1, i + 1)].P.clone().sub(l[Math.max(0, i - 1)].P).normalize(); q.n.addScaledVector(q.t, -q.n.dot(q.t)).normalize(); });
  let s = 0;
  list.forEach((q, i) => { if (i) s += q.P.distanceTo(list[i - 1].P); q.s = s; });
  grow(list);
  const L = s, read = reader(list), COUNT = Math.round(L / 8.76), step = L / COUNT;
  const slot = Array.from({ length: COUNT }, (_, i) => (i + 0.5) * step), near = (P) => list.reduce((p, q) => (q.P.distanceToSquared(P) < p.P.distanceToSquared(P) ? q : p)).s;
  for (const P of mounts) { const x = near(P); slot.splice(slot.reduce((b, v, i) => (Math.abs(v - x) < Math.abs(slot[b] - x) ? i : b), 0), 1); }

  // ---------- Le temps ----------
  const T = { spine: 0, ties: 0, rails: 0, train: 0 }, flights = [], black = new THREE.Color(kit.INK.fresh), grey = new THREE.Color(kit.INK.built), ink = new THREE.Color();
  let clock = 0.5;
  groups.forEach((g, k) => {
    for (const holder of g) {
      const own = [], home = holder.matrix.clone();
      holder.traverse((n) => { if (n.isMesh && n.material !== paint.metal) { n.material = n.material.clone(); own.push(n.material); } });
      flights.push({ holder, home, own, from: clock });
      clock += k < slow ? 0.1 : pace;
    }
    clock += 0.28;
  });
  const tube = (r, colour, d, e) => {
    const line = list.filter((_, i) => i % 6 === 0 || i === list.length - 1).map((q) => q.P.clone().addScaledVector(q.t.clone().cross(q.n).normalize(), d).addScaledVector(q.n, e)), segments = line.length * 2;
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line, false, 'centripetal'), segments, r, 16, false), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.45, shadowSide: THREE.DoubleSide }));
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return { mesh, segments };
  };
  const lines = [{ ...tube(SPINE, kit.INK.fresh, 0, -DROP), from: clock, time: 1.6 }];
  clock += 1.7;
  const proto = kit.parts.get('tie'), ties = [], tieAt = [];
  proto.updateMatrixWorld(true);
  const local = new THREE.Matrix4().makeScale(1000, 1000, 1000).multiply(new THREE.Matrix4().copy(proto.matrixWorld).invert());
  proto.traverse((n) => { if (!n.isMesh) return; const i = new THREE.InstancedMesh(n.geometry.clone().applyMatrix4(local.clone().multiply(n.matrixWorld)), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.05, shadowSide: THREE.DoubleSide }), slot.length); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; scene.add(i); ties.push(i); });
  slot.forEach((x) => { const q = read(x); tieAt.push({ q, m: frame(q.P, q.n, q.t), from: clock }); clock += 0.02; });
  clock += 0.45;
  for (const d of [-1, 1]) { lines.push({ ...tube(RAIL, kit.INK.rail, (d * GAUGE) / 2, 0), from: clock, time: 1.3 }); clock += 1.35; }
  const DONE = clock + 0.2, line = open(kit, list), train = tools.train(), table = [], DT = 0.004;
  for (let x = -20; x < L + 150;) { table.push(x); x += Math.sqrt(2 * G * (start - read(clamp(x / L) * L).P.y)) * SLOW * DT; }
  const go = DONE + 0.5, total = go + table.length * DT + 0.2, still = total - 0.05, m = new THREE.Matrix4(), lift = new THREE.Matrix4(), { aim, dir, far } = view;
  const pose = (t) => {
    const done = smooth((t - DONE) / 0.5), tone = (since) => ink.copy(black).lerp(grey, smooth((t - since) / 0.6) * (1 - done));
    for (const f of flights) {
      const u = (t - f.from) / FALL;
      f.holder.visible = u > 0;
      f.holder.move(lift.makeTranslation(0, HIGH * (1 - smooth(u)), 0).multiply(f.home));
      for (const x of f.own) x.color.copy(tone(f.from + FALL + 0.6));
    }
    tieAt.forEach(({ q, m: home, from }, i) => {
      const u = (t - from) / 0.4;
      m.copy(home).setPosition(q.P.clone().addScaledVector(q.n, 26 * (1 - smooth(u))));
      if (u <= 0) m.makeScale(0, 0, 0);
      for (const x of ties) { x.setMatrixAt(i, m); x.setColorAt(i, tone(from + 1)); }
    });
    for (const x of ties) { x.instanceMatrix.needsUpdate = true; x.instanceColor.needsUpdate = true; }
    lines.forEach((g, i) => { const x = (t - g.from) / g.time, u = 0.5 * smooth(x) + 0.5 * clamp(x); g.mesh.visible = u > 0; g.mesh.geometry.setDrawRange(0, Math.floor(g.segments * u) * 96); if (!i) g.mesh.material.color.copy(tone(g.from + g.time + 0.5)); });
    const x = table[Math.min(table.length - 1, Math.max(0, Math.floor((t - go) / DT)))], gone = t < go || x > L - 6 || x < 118;
    train.show(!gone);
    if (!gone) train.place(line.poses(x, kit.legacy.train));
    look(aim.clone().addScaledVector(dir, far), aim);
  };
 
  return { scene, camera, pose, total, done: DONE + 0.5, blur: 6, fps: 18, info: { ...info, L, step, ties: slot.length, groups: groups.map((g) => g.length), DONE, total } };
}

