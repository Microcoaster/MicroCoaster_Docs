/* Les boucles des extensions et de la spine (directive ::assembly) :
     length-build, height-build, brake-build   l'extension se monte pièce par pièce, comme les circuits des kits (build-scene.js)
     spine-untwist                une spine encore enroulée se pose et pousse les raccords de travers ; elle se détord, tout se remet droit
   Pièces et places : data/scenes/expansions.json. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage, hose } from './cut-scene.js';
import { frame } from './rig.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };
const points = (tube) => tube.pts.map((a) => V(...a));

const FALL = 0.6;

/** Les maillages d'une pièce, en millimètres, prêts à être répétés. */
function shapesOf(kit, line, material, count, scene) {
  const proto = kit.parts.get(line.model), list = [];
  proto.updateMatrixWorld(true);
  const local = new THREE.Matrix4().makeScale(1000, 1000 * (line.sy || 1), 1000).multiply(new THREE.Matrix4().copy(proto.matrixWorld).invert());
  proto.traverse((n) => {
    if (!n.isMesh) return;
    const mesh = new THREE.InstancedMesh(n.geometry.clone().applyMatrix4(local.clone().multiply(n.matrixWorld)), material, count);
    mesh.userData.metal = /metal/i.test(n.material.name);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    list.push(mesh);
  });
  return list;
}

function build(kit, name, view, data = kit.expansions[name]) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 420 });
  const black = new THREE.Color(kit.INK.fresh), grey = new THREE.Color(kit.INK.built), steel = new THREE.Color(kit.INK.metal);
  const plastic = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.05, shadowSide: THREE.DoubleSide });
  const flights = [], tubes = [];
  let clock = 0.5;
  const drop = (group, pause) => group.forEach((line) => {
    const places = line.instances || [line.at], shapes = shapesOf(kit, line, plastic, places.length, set.scene);
    places.forEach((a, i) => { flights.push({ shapes, i, at: V(a[0], a[1], a[2]), turn: new THREE.Quaternion(a[3], a[4], a[5], a[6]), from: clock }); clock += pause; });
  });
  const grow = (tube, time) => {
    const list = points(tube), segments = list.length * 2, spine = tube.name === 'spine';
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(list, false, 'centripetal'), segments, tube.r, 16, false), new THREE.MeshStandardMaterial({ color: spine ? kit.INK.fresh : kit.INK.rail, roughness: 0.45, shadowSide: THREE.DoubleSide }));
    mesh.castShadow = mesh.receiveShadow = true;
    set.scene.add(mesh);
    tubes.push({ mesh, segments, from: clock, time, spine });
    clock += time;
  };
  for (const group of data.groups) {
    if (group[0].model === 'tie') { grow(data.tubes.find((q) => q.name === 'spine'), 1.4); clock += 0.1; }
    drop(group, group[0].model === 'tie' ? 0.034 : view.pace);
    clock += 0.25;
  }
  for (const q of data.tubes) if (q.name === 'rail') { grow(q, 1.1); clock += 0.05; }
  const DONE = clock + 0.3, m = new THREE.Matrix4(), one = V(1, 1, 1), p = V(), ink = new THREE.Color(), all = new Set(flights.flatMap((f) => f.shapes));
  const pose = (t) => {
    const done = smooth((t - DONE) / 0.6), tone = (since) => ink.copy(black).lerp(grey, smooth((t - since) / 0.6) * (1 - done));
    for (const f of flights) {
      const u = (t - f.from) / FALL;
      m.compose(p.copy(f.at).add(V(0, view.high * (1 - smooth(u)), 0)), f.turn, one);
      if (u <= 0) m.scale(V(0, 0, 0));
      for (const s of f.shapes) { s.setMatrixAt(f.i, m); s.setColorAt(f.i, s.userData.metal ? steel : tone(f.from + FALL + 0.6)); }
    }
    for (const s of all) { s.instanceMatrix.needsUpdate = true; s.instanceColor.needsUpdate = true; }
    for (const g of tubes) {
      const x = (t - g.from) / g.time, u = 0.5 * smooth(x) + 0.5 * clamp(x);
      g.mesh.visible = u > 0;
      g.mesh.geometry.setDrawRange(0, Math.floor(g.segments * u) * 96);
      if (g.spine) g.mesh.material.color.copy(tone(g.from + g.time + 0.5));
    }
    const at = V(...view.target);
    set.look(at.clone().addScaledVector(V(...view.dir).normalize(), view.far), at);
  };
  // La vue 3D : les mêmes groupes, dans le même ordre ; le lecteur les monte (calendar, dans assets/js/scene.js).
  const r2 = (v) => Math.round(v * 100) / 100, r4 = (v) => Math.round(v * 1e4) / 1e4, place = (a, sy) => a.slice(0, 7).map((v, i) => (i < 3 ? r2(v) : r4(v))).concat(sy ? [r4(sy)] : []);
  const three = () => {
    const at = V(...view.target), eye = at.clone().addScaledVector(V(...view.dir).normalize(), view.far), tubesOf = (name) => data.tubes.filter((q) => q.name === name).map((q) => ({ parts: [{ model: name, points: q.pts.map((a) => a.map(r2)), radius: q.r }] }));
    const steps = data.groups.flatMap((group) => [...(group[0].model === 'tie' ? tubesOf('spine') : []), { parts: group.map((l) => ({ model: l.model, instances: (l.instances || [l.at]).map((a) => place(a, l.sy)) })) }]).concat(tubesOf('rail'));
    return { units: 'mm', model: kit.legacy.model, extent: 420, ratio: 1.6, montage: true, pace: view.pace, high: view.high, plates: [{ n: 1, final: true, fov: 15, camera: eye.toArray().map(r2), target: view.target }], track: {}, steps };
  };
  return { scene: set.scene, camera: set.camera, three, pose, total: DONE + 2.4, done: DONE + 0.6, blur: 8, fps: 20, info: { pieces: flights.length } };
}

/* ---------- La zone de freinage ---------- La Brake-Run Expansion telle qu'elle est vendue (`includes` du catalogue), montée à plat.
   Les emboîtements sont ceux du segment dans data/scenes/legacy.json : quatre joints dans ses flancs, à 26 et 177 mm. */
function brake() {
  const JA = 7.5, TIP = 51.2, SPAN = 37 + 1.6 + 23 + 2 * JA, LOW = 4 + 5.6 + JA, WIDE = 10.2 + JA, DOWN = 14, SHIFT = -101.5, B = 75.2;
  const q = new THREE.Quaternion(), at = (model, m, sy) => { const p = V().setFromMatrixPosition(m); q.setFromRotationMatrix(m); return { model, at: [p.x, p.y, p.z, q.x, q.y, q.z, q.w], ...(sy ? { sy } : {}) }; };
  const ends = [26, 177], feet = [-B, B], legs = [];
  const drop = Math.max(...ends.map((x, i) => Math.hypot(x + SHIFT - feet[i], TIP - WIDE))), top = LOW + Math.sqrt(SPAN ** 2 - drop ** 2), HIGH = top + DOWN;
  const ground = [], bases = [], groups = [[-1, 0, 1].map((i) => at('platform-b', frame(V(i * B - B / 2, 0, 0), V(0, 1, 0), V(1, 0, 0))))];
  for (const side of [1, -1]) ends.forEach((x, i) => {
    const foot = V(feet[i], LOW, side * TIP), knee = V(x + SHIFT, top, side * WIDE), u = knee.clone().sub(foot).normalize(), long = foot.distanceTo(knee) - 2 * JA - 1.6, k = long / 60, down = V(0, -1, 0), pull = V(0, 0, -side);
    const pair = (p, a, b) => { const axis = a.clone().cross(b).normalize(); return [at('joint-a', frame(p.clone().addScaledVector(a, JA), a.clone().negate(), axis)), at('joint-a', frame(p.clone().addScaledVector(b, JA), b.clone().negate(), axis.clone().negate()))]; };
    ground.push(at('foot-a', frame(V(foot.x, 0, foot.z), V(0, 1, 0), V(0, 0, side))));
    bases.push(at('base-hex', frame(V(foot.x, 4, foot.z), V(0, 1, 0), V(1, 0, 0))));
    const a = foot.clone().addScaledVector(u, JA), b = a.clone().addScaledVector(u, 37 * k), c = b.clone().addScaledVector(u, 1.6), [j0, j1] = pair(foot, down, u), [j2, j3] = pair(knee, u.clone().negate(), pull);
    legs.push([j0, j1, at('support-b', frame(a, u, V(1, 0, 0)), (37 * k) / 36.2), at('joint-c', frame(b.clone().addScaledVector(u, 0.8), u, V(1, 0, 0))), at('support-a', frame(c, u, V(1, 0, 0)), (23 * k) / 22.6), j2, j3]);
  });
  groups.push(ground, bases, ...legs, [at('brake-run', frame(V(SHIFT, HIGH, 0), V(0, 1, 0), V(1, 0, 0)))]);
  return { groups, tubes: [] };
}

/* ---------- La spine ---------- */

function untwist(kit) {
  const data = kit.expansions.length, { scene, camera, look, paint } = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 420 });
  const P = points(data.tubes.find((q) => q.name === 'spine')), N = P.length - 1, step = P[0].distanceTo(P[1]);
  const T = P.map((_, i) => P[Math.min(N, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize());
  const one = V(1, 1, 1), mounts = [];
  for (const group of data.groups) for (const line of group) {
    if (line.model === 'tie') continue;
    for (const a of line.instances || [line.at]) {
      const moving = /^(hub|tie-mount)/.test(line.model), home = new THREE.Matrix4().compose(V(a[0], a[1], a[2]), new THREE.Quaternion(a[3], a[4], a[5], a[6]), one);
      const material = moving ? paint.built.clone() : paint.built, shapes = shapesOf(kit, line, material, 1, scene);
      shapes.forEach((s) => { if (s.userData.metal) s.material = paint.metal; s.setMatrixAt(0, home); });
      if (!moving) continue;
      if (line.model === 'hub-b') mounts.push({ hub: V(a[0], a[1], a[2]), home: [], shapes: [], material: [] });
      const k = mounts[mounts.length - 1];
      k.home.push(home); k.shapes.push(shapes); k.material.push(material);
    }
  }
  const spine = hose(2, paint.fresh);
  scene.add(spine);
  // Chaque raccord tient la spine en un point : le plus proche du dessus de sa pince.
  for (const k of mounts) {
    const top = V().setFromMatrixPosition(k.home[1]);
    k.i = P.reduce((b, q, i) => { const d = q.distanceTo(top); return d < b[0] ? [d, i] : b; }, [1e9, 0])[1];
  }
  const up = V(0, 1, 0), WAVE = 150; // le pas de l'enroulement qui reste dans la spine
  const X = { come: 0.5, on: 2.0, look: 3.3, off: 4.4, turn: 4.7, straight: 7.2, back: 7.5, home: 8.9, total: 11.2 }, HIGH = 62;
  const across = (i) => { const b = T[i].clone().cross(up).normalize(); return { n: b.clone().cross(T[i]).normalize(), b }; };
  const shape = (t) => {
    const lift = 1 - smooth((t - X.come) / (X.on - X.come)) + smooth((t - X.look) / (X.off - X.look)) - smooth((t - X.back) / (X.home - X.back));
    const u = smooth((t - X.turn) / (X.straight - X.turn)), amp = (1 - u) * (11 + 11 * lift), spin = u * 5 * Math.PI, coil = 1 - 0.55 * u;
    return P.map((q, i) => { const { n, b } = across(i), a = (2 * Math.PI * coil * (i - N / 2) * step) / WAVE + spin + 0.9; return q.clone().addScaledVector(n, amp * Math.sin(a)).addScaledVector(b, amp * Math.cos(a)).add(V(0, HIGH * lift, 0)); });
  };
  const m = new THREE.Matrix4(), bent = shape(X.on), black = new THREE.Color(kit.INK.fresh), grey = new THREE.Color(kit.INK.built);
  for (const k of mounts) { // le raccord poussé : tourné avec la spine, autour de son point de tenue
    const t = bent[k.i + 1].clone().sub(bent[k.i - 1]).normalize();
    k.turn = new THREE.Quaternion().setFromUnitVectors(T[k.i], t);
    k.push = bent[k.i].clone().sub(P[k.i]);
  }
  const pose = (t) => {
    const line = shape(t);
    spine.trace(line);
    const askew = smooth((t - X.on + 0.45) / 0.55) - smooth((t - X.off + 0.7) / 0.9);
    for (const k of mounts) {
      const q = new THREE.Quaternion().slerp(k.turn, askew), at = P[k.i], shift = k.push.clone().multiplyScalar(askew);
      m.makeTranslation(at.x + shift.x, at.y + shift.y, at.z + shift.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z));
      k.home.forEach((home, i) => { k.shapes[i].forEach((s) => { s.setMatrixAt(0, m.clone().multiply(home)); s.instanceMatrix.needsUpdate = true; }); k.material[i].color.copy(grey).lerp(black, askew); });
    }
    const at = V(-42, 100, 0);
    look(at.clone().addScaledVector(V(0.62, 0.42, 1).normalize(), 1720), at);
  };
  return { scene, camera, pose, total: X.total, done: X.home, blur: 10, fps: 20, info: { mounts: mounts.map((k) => k.i) } };
}

export const EXPAND = {
  'length-build': (kit) => build(kit, 'length', { target: [-22, 98, 0], dir: [0.34, 0.45, 0.93], far: 1720, pace: 0.09, high: 34 }),
  'height-build': (kit) => build(kit, 'height', { target: [138, 214, 0], dir: [-0.75, 0.3, 0.66], far: 2060, pace: 0.11, high: 44 }),
  'brake-build': (kit) => build(kit, 'brake', { target: [0, 42, 0], dir: [0.5, 0.52, 0.93], far: 900, pace: 0.16, high: 30 }, brake()),
  'spine-untwist': untwist,
};
