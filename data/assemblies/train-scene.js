/* Les sept boucles du montage du train (directive ::assembly), dans l'ordre :
     train-wheels     un ensemble de roues : la moitié basse, six roues, la moitié haute, quatre goupilles
     train-front      le châssis avant : son roulement, l'ensemble de roues, le couvercle, deux vis à moitié
     train-chassis    un châssis de wagon : la barre d'attelage, l'ensemble de roues, la pièce qui se clipse, quatre vis à moitié
     train-variants   les trois châssis de wagon côte à côte : la tige, la boule, et le dernier sans clip
     train-coupling   les quatre châssis s'attellent
     train-seats      un siège : la tour, la barre de maintien, puis les trois autres
     train-bodies     le capot et les caisses se posent, le train se retourne, les vis se serrent
   Les pièces viennent du modèle du train (data/scenes/legacy.json, `train`) ; celles du châssis, de train-chassis.js.
   Repère d'un véhicule : x devant, y à gauche, z en haut. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { base, cap, drawbar, slice, axle } from './train-chassis.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };
const ramp = (t, a, b) => smooth((t - a) / (b - a));

const paints = (train) => Object.fromEntries(Object.entries(train.tones).map(([name, t]) => [name, new THREE.MeshStandardMaterial({ color: t.color, roughness: t.metal ? 0.34 : t.roughness + 0.1, metalness: t.metal ? 0.45 : 0, shadowSide: THREE.DoubleSide })]));
const piece = (kit, part, a, material) => {
  const mesh = new THREE.Mesh(kit.train(part.key), material);
  mesh.position.set(a[0], a[1], a[2]);
  mesh.quaternion.set(a[3], a[4], a[5], a[6]);
  mesh.castShadow = true;
  return mesh;
};
/** La caméra passe d'une vue à l'autre : [instant, point regardé, direction de l'œil, recul]. */
const travel = (set, views) => (t) => {
  let k = 0;
  while (views[k + 1] && views[k + 1][0] <= t) k++;
  const a = views[k], b = views[k + 1] || a, u = b === a ? 0 : ramp(t, a[0], b[0]), at = a[1].clone().lerp(b[1], u);
  set.look(at.clone().addScaledVector(a[2].clone().lerp(b[2], u).normalize(), a[3] * (b[3] / a[3]) ** u), at);
};

/* ---------- Un ensemble de roues ---------- */

function wheels(kit) {
  const train = kit.legacy.train, set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 60 }), tones = paints(train);
  const lower = set.paint.built.clone(), upper = set.paint.fresh.clone(), built = lower.color.clone(), fresh = upper.color.clone();
  const lying = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(1, 0, 0), V(0, 0, -1)));
  const upright = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2).multiply(lying);
  const unit = new THREE.Group(), halves = [new THREE.Group(), new THREE.Group()], rolling = [], pins = [];
  set.scene.add(unit);
  unit.add(...halves);
  for (const part of train.parts) part.instances.forEach((a, i) => {
    if (part.of[i] !== 1) return;
    if (/^coquille_/.test(part.key)) halves[/avant/.test(part.key) ? 1 : 0].add(piece(kit, part, a, /avant/.test(part.key) ? upper : lower));
    else if (/^roue_/.test(part.key)) rolling.push(piece(kit, part, a, tones.acier));
    else if (part.key === 'vis_coquille') pins.push(piece(kit, part, a, tones.visserie));
  });
  halves.forEach((half, k) => { const mesh = new THREE.Mesh(axle(k), k ? upper : lower); mesh.castShadow = true; half.add(mesh); });
  rolling.sort((a, b) => a.position.y - b.position.y || b.position.z - a.position.z);
  pins.sort((a, b) => a.position.y - b.position.y || b.position.z - a.position.z);
  unit.add(...rolling, ...pins);
  const homes = new Map([...rolling, ...pins].map((m) => [m, m.position.x]));
  const T = { first: 0.9, step: 0.5, shut: 4.4, shutEnd: 5.8, pin: 6.0, pinStep: 0.55, turn: 8.7, turned: 10.0, end: 12.0 };
  const view = travel(set, [[0, V(0, 7, 0), V(-0.35, 1.05, 1), 112], [T.shut, V(0, 7, 0), V(-0.35, 1.05, 1), 112], [T.shutEnd, V(0, 9, 0), V(-0.1, 0.75, 1), 124], [T.turn, V(0, 9, 0), V(0.1, 0.75, 1), 124], [T.turned, V(0, 7, 0), V(0.5, 0.42, 1), 112], [T.end, V(0, 7, 0), V(0.62, 0.42, 1), 112]]);
  const pose = (t) => {
    const turn = ramp(t, T.turn, T.turned);
    unit.quaternion.copy(lying).slerp(upright, turn);
    unit.position.y = 4.72 + (6.65 - 4.72) * turn + 5 * Math.sin(Math.PI * turn);
    rolling.forEach((m, i) => { const u = (t - T.first - i * T.step) / 0.62; m.visible = u > 0; m.position.x = homes.get(m) + 30 * (1 - smooth(u)); });
    halves[1].visible = t > T.shut - 0.35;
    halves[1].position.x = 32 * (1 - ramp(t, T.shut, T.shutEnd));
    pins.forEach((m, i) => { const u = (t - T.pin - i * T.pinStep) / 0.7; m.visible = u > 0; m.position.x = homes.get(m) + (u < 0.55 ? 6 + 24 * (1 - smooth(u / 0.55)) : 6 * (1 - smooth((u - 0.55) / 0.45))); });
    lower.color.copy(built).lerp(fresh, ramp(t, T.turn - 0.35, T.turn + 0.1));
    view(t);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: T.end, blur: 10, fps: 20 };
}

/* ---------- Les véhicules, pièce par pièce ---------- */

const HALF = 2.1; // ce qui dépasse d'une vis laissée à moitié
const SPLIT = 3.9; // le plan où le châssis avant s'ouvre

/** Un véhicule dans son repère : un groupe par pièce que l'on pose. Chaque pièce noire a sa matière, pour la teinter. */
function vehicle(kit, i, tones) {
  const train = kit.legacy.train, group = new THREE.Group(), parts = {}, screws = [];
  const part = (name, ink = null) => (parts[name] ||= (() => { const g = new THREE.Group(); g.ink = ink || tones.noir.clone(); g.ink.side = THREE.DoubleSide; group.add(g); return g; })());
  const mesh = (name, geometry) => { const g = part(name), m = new THREE.Mesh(geometry, g.ink); m.castShadow = m.receiveShadow = true; g.add(m); };
  for (const k of [0, 1]) mesh('wheels', axle(k));
  if (i) {
    base(i === 3).forEach((g) => mesh('base', g));
    cap(i === 3).forEach((g) => mesh('cap', g));
    drawbar(i > 1).forEach((g) => mesh('bar', g));
  }
  for (const p of train.parts) p.instances.forEach((a, n) => {
    if (p.of[n] !== i && !(i === 0 && p.of[n] === 1 && /^(roulement|bague)/.test(p.key))) return;
    if (/^chassis/.test(p.key)) return;
    if (p.key === 'chariot') { mesh('base', slice(kit.train(p.key), SPLIT, -1)); mesh('cap', slice(kit.train(p.key), SPLIT, 1)); return; }
    let at = a, name = 'body';
    if (/^(roulement|bague)/.test(p.key)) { // un roulement dans le châssis avant, l'autre sur la tige
      if ((a[0] > 27) !== (i === 0)) return;
      if (!i) at = [a[0] + train.vehicles[1], ...a.slice(1)];
      name = 'bearing';
    } else if (/^(coquille|roue|vis_coquille)/.test(p.key)) name = 'wheels';
    else if (/^vis_/.test(p.key)) { const s = piece(kit, p, at, tones.visserie); s.home = s.position.z; screws.push(s); group.add(s); return; }
    else if (/^(coque_siege|garniture|harnais)/.test(p.key)) name = `seat${n % 4}`;
    const g = part(name), m = piece(kit, p, at, /^coquille/.test(p.key) ? g.ink : tones[p.tone]);
    m.kind = p.key;
    if (/^seat/.test(name)) { // quatre sièges par wagon : la place se lit sur la pièce
      const seat = `seat${(at[0] > 4 ? 0 : 1) + (at[1] > 0 ? 0 : 2)}`;
      part(seat).add(m);
    } else g.add(m);
  });
  screws.sort((a, b) => a.position.y - b.position.y || a.position.x - b.position.x);
  return { group, parts, screws };
}

/** Un tournevis à six pans, la pointe à l'origine, le manche vers +y. */
export function driver() {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0xb9bcc3, roughness: 0.3, metalness: 0.5 }), grip = new THREE.MeshStandardMaterial({ color: 0x232529, roughness: 0.6 });
  const add = (geometry, y, material) => { const m = new THREE.Mesh(geometry, material); m.position.y = y; m.castShadow = true; g.add(m); };
  add(new THREE.CylinderGeometry(0.86, 0.86, 6, 6), 3, steel);
  add(new THREE.CylinderGeometry(1.5, 1.5, 24, 28), 17.5, steel);
  add(new THREE.CylinderGeometry(3.6, 2.6, 5, 32), 31, grip);
  const wave = new THREE.Shape();
  for (let i = 0; i <= 144; i++) { const a = (i / 144) * Math.PI * 2, r = 4.3 + 0.28 * Math.cos(a * 8); wave[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)); }
  add(new THREE.ExtrudeGeometry(wave, { depth: 34, bevelSize: 0.6, bevelThickness: 0.8, bevelSegments: 3 }).rotateX(-Math.PI / 2), 34, grip);
  return g;
}

/** Le véhicule ou le train, couché sur le sol à l'angle `a` autour de sa longueur : 0 à l'endroit, π à l'envers. */
const lay = (world, a, w, low, high) => {
  world.quaternion.setFromAxisAngle(V(1, 0, 0), a - Math.PI / 2);
  let y = -Infinity;
  for (const q of [-w, w]) for (const z of [low, high]) y = Math.max(y, -(z * Math.cos(a) + q * Math.sin(a)));
  world.position.y = y;
};

/** Serre une suite de vis : [vis, début, de, à]. La pointe du tournevis suit la vis. */
function drive(tool, jobs, t, time) {
  tool.visible = false;
  for (const [s, from, a, b] of jobs) {
    const u = (t - from) / time, near = smooth(u / 0.3), turn = clamp((u - 0.32) / 0.5), k = turn * turn * (3 - 2 * turn);
    const off = a + (b - a) * k + (a > HALF ? 16 * (1 - near) : 0);
    s.position.z = s.home - off;
    s.rotation.set(Math.PI, 0, 5 * k);
    s.visible = u > 0 || a <= HALF;
    if (u > 0 && u < 1.1) {
      const leave = smooth((u - 0.86) / 0.24), P = V(s.position.x, s.position.y, s.position.z - 1.1), down = V(0, 0, -1);
      s.parent.updateWorldMatrix(true, false);
      P.applyMatrix4(s.parent.matrixWorld);
      down.transformDirection(s.parent.matrixWorld);
      tool.visible = true;
      tool.position.copy(P).addScaledVector(down, 26 * (1 - near) * (a > HALF ? 0 : 1) + 26 * leave);
      tool.quaternion.setFromUnitVectors(V(0, 1, 0), down).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), 5 * k));
    }
  }
}

/* ---------- Un châssis : la base, puis ce qui s'empile, et les vis ---------- */

function chassis(kit, index) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 80 }), tones = paints(kit.legacy.train), world = new THREE.Group(), tool = driver();
  const { group, parts, screws } = vehicle(kit, index, tones), built = new THREE.Color(kit.INK.built), fresh = tones.noir.color.clone();
  for (const name of Object.keys(parts)) if (/^(body|seat)/.test(name)) parts[name].visible = false;
  world.add(group);
  set.scene.add(world, tool);
  const mid = index ? 9 : -3, T = index
    ? { bearing: [1.0, 2.1], bar: [2.4, 3.7], wheels: [4.1, 5.5], cap: [5.9, 7.4] }
    : { bearing: [0.7, 1.9], wheels: [2.3, 3.7], cap: [4.1, 5.6] };
  T.turn = T.cap[1] + 0.35; T.over = T.turn + 1.3; T.back = T.over + 0.2 + screws.length * 0.95 + 0.2; T.home = T.back + 1.3; T.end = T.home + 1.6;
  const jobs = screws.map((s, i) => [s, T.over + 0.1 + i * 0.95, 9, HALF]);
  const ink = (name, a, b, t) => parts[name].ink.color.copy(built).lerp(fresh, Math.max(ramp(t, T.back + 0.2, T.home), 1 - ramp(t, b + 0.1, b + 0.5)));
  const eye = V(index ? 0.5 : -0.45, 0.8, 1), high = V(index ? 0.42 : -0.4, 1.05, 1), at = V(0, 7, 0);
  const view = travel(set, [[0, at.clone().add(V(3, 4, 0)), eye, index ? 215 : 165], [T.cap[0], at.clone().add(V(0, 3, 0)), eye, index ? 200 : 160], [T.turn, at, eye, index ? 180 : 145], [T.over, at.clone().add(V(0, 7, 0)), high, index ? 215 : 190], [T.back, at.clone().add(V(0, 7, 0)), high, index ? 215 : 190], [T.home, at, eye, index ? 180 : 145], [T.end, at, V(index ? 0.7 : -0.65, 0.7, 1), index ? 180 : 145]]);
  const fall = (name, t, up, snap = 0) => { const [a, b] = T[name], u = (t - a) / (b - a), cut = snap ? 0.72 : 1; parts[name].visible = u > -0.12; parts[name].position.z = (up - snap) * (1 - smooth(u / cut)) + snap * (1 - smooth((u - 0.84) / 0.12)); };
  const pose = (t) => {
    const turned = ramp(t, T.turn, T.over) - ramp(t, T.back, T.home);
    lay(world, Math.PI * turned, 12.4, -6.65 + 7.8 * (1 - ramp(t, T.wheels[0], T.wheels[1])), 10.4);
    world.position.x = -mid;
    if (index) {
      // La barre attend devant, le roulement s'enfile sur sa tige, puis les deux descendent ensemble.
      const u = 1 - ramp(t, ...T.bar), b = 1 - ramp(t, ...T.bearing);
      parts.bar.position.set(0, 0, 13 * u);
      parts.bearing.position.set(16 * b, 0, 13 * u);
      parts.bearing.visible = t > 0.55;
    } else { parts.bearing.position.z = 18 * (1 - ramp(t, ...T.bearing)); parts.bearing.visible = t > T.bearing[0] - 0.1; }
    fall('wheels', t, 30);
    fall('cap', t, 26, 1.5);
    parts.base.ink.color.copy(built).lerp(fresh, ramp(t, T.back + 0.2, T.home));
    if (index) ink('bar', ...T.bar, t);
    ink('wheels', ...T.wheels, t);
    ink('cap', ...T.cap, t);
    drive(tool, jobs, t, 0.95);
    view(t);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: T.end, blur: 10, fps: 20 };
}

/* ---------- Les trois châssis de wagon, côte à côte ---------- */

function variants(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 110 }), tones = paints(kit.legacy.train), built = new THREE.Color(kit.INK.built), fresh = tones.noir.color.clone();
  const T = { bar: [1.4, 2.5], wheels: [2.8, 4.0], cap: [4.3, 5.6], end: 8.6 }, up = { bar: 15, wheels: 38, cap: 58 };
  const row = [1, 2, 3].map((i) => {
    const world = new THREE.Group(), v = vehicle(kit, i, tones);
    for (const name of Object.keys(v.parts)) if (/^(body|seat)/.test(name)) v.parts[name].visible = false;
    for (const s of v.screws) s.position.z = s.home - HALF;
    world.add(v.group);
    set.scene.add(world);
    return { ...v, world, i };
  });
  const view = travel(set, [[0, V(0, 32, 0), V(0.6, 0.5, 1), 500], [T.cap[0], V(0, 28, 0), V(0.58, 0.55, 1), 490], [T.cap[1] + 0.4, V(0, 5, 0), V(0.62, 0.8, 1), 400], [T.end, V(0, 5, 0), V(0.45, 0.85, 1), 390]]);
  const pose = (t) => {
    row.forEach(({ parts, world, i }) => {
      lay(world, 0, 12.4, -6.65, 10);
      world.position.x = (i - 2) * 50 - 8;
      const late = (i - 1) * 0.12, at = (name) => 1 - ramp(t - late, ...T[name]);
      for (const name of ['bar', 'wheels', 'cap']) {
        parts[name].position.z = up[name] * at(name);
        parts[name].ink.color.copy(fresh);
      }
      if (i === 1) parts.bearing.position.z = parts.bar.position.z;
      parts.wheels.ink.color.copy(built).lerp(fresh, ramp(t, T.cap[1] + 0.3, T.cap[1] + 0.9));
    });
    view(t);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: T.end, blur: 10, fps: 20 };
}

/* ---------- L'attelage ---------- */

function convoy(kit, set) {
  const tones = paints(kit.legacy.train), world = new THREE.Group(), line = new THREE.Group();
  set.scene.add(world);
  world.add(line);
  const cars = kit.legacy.train.vehicles.map((x, i) => { const v = vehicle(kit, i, tones); v.group.position.x = v.x = x + 55; line.add(v.group); return v; });
  return { world, cars, tones };
}

function coupling(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 150 }), { world, cars } = convoy(kit, set);
  for (const { parts, screws } of cars) { for (const name of Object.keys(parts)) if (/^(body|seat)/.test(name)) parts[name].visible = false; for (const s of screws) s.position.z = s.home - HALF; }
  const T = { hook: [0.9, 3.0, 5.1], time: 1.5, end: 9.2 };
  const spot = (i) => V(cars[i].x + (i ? 26 : -8), 9, 0), near = V(-0.35, 1.05, 1), all = V(0, 7, 0);
  const view = travel(set, [[0, spot(1).add(V(-14, 0, 0)), near, 270], [1.5, spot(1).add(V(-8, 0, 0)), near, 235], [2.5, spot(1), near, 180], [3.2, spot(2).add(V(-6, 0, 0)), near, 215], [4.6, spot(2), near, 180], [5.3, spot(3).add(V(-6, 0, 0)), near, 215], [6.6, spot(3), near, 180], [7.7, all, V(0.4, 0.8, 1), 420], [T.end, all, V(0.55, 0.75, 1), 410]]);
  const pose = (t) => {
    lay(world, 0, 12.4, -6.65, 10);
    cars.forEach(({ group, x }, i) => {
      if (i) {
        // Il arrive, la tige ou la rotule se présente, puis s'enfonce d'un coup ; les wagons suivants attendent derrière.
        const u = (t - T.hook[i - 1]) / T.time, gap = u < 0.62 ? 4 + 32 * (1 - smooth(u / 0.62)) : 4 * (1 - smooth((u - 0.68) / 0.2));
        group.position.x = x - gap - (u < 0 ? 90 * ramp(-u, 0, 0.5) : 0);
        group.visible = u > -0.5;
      }
    });
    view(t);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: T.end, blur: 10, fps: 20 };
}

/* ---------- Les sièges ---------- */

function seats(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 70 }), tones = paints(kit.legacy.train), world = new THREE.Group();
  const { group, parts, screws } = vehicle(kit, 1, tones);
  for (const name of Object.keys(parts)) parts[name].visible = /^(body|seat)/.test(name);
  for (const s of screws) s.visible = false;
  world.add(group);
  set.scene.add(world);
  const T = { bar: [0.9, 2.1], tower: [2.6, 3.8], seat: [4.3, 5.7], next: [6.3, 6.9, 7.5], fall: 1.1, end: 10.4 };
  const kinds = { siege: /^garniture/, tour: /^coque/, barre: /^harnais/ };
  const homes = new Map();
  for (const k of [0, 1, 2, 3]) for (const m of parts[`seat${k}`].children) homes.set(m, m.position.clone());
  const view = travel(set, [[0, V(3, 24, 0), V(0.75, 0.55, 1), 250], [T.tower[1], V(3, 21, 0), V(0.75, 0.55, 1), 220], [T.seat[1], V(0, 10, 0), V(0.7, 0.65, 1), 165], [T.next[2] + 1.2, V(0, 9, 0), V(0.6, 0.6, 1), 180], [T.end, V(0, 9, 0), V(0.42, 0.55, 1), 175]]);
  const pose = (t) => {
    lay(world, 0, 13.6, 5.2, 22);
    world.position.x = -8;
    const down = 1 - ramp(t, ...T.seat), tower = 1 - ramp(t, ...T.tower), bar = 1 - ramp(t, ...T.bar);
    for (const m of parts.seat0.children) {
      const extra = kinds.siege.test(m.kind) ? 0 : 11 * tower + (kinds.barre.test(m.kind) ? 9 * bar : 0);
      m.position.copy(homes.get(m)).add(V(0, 0, 15 * down + extra));
    }
    T.next.forEach((from, i) => { const g = parts[`seat${[1, 2, 3][i]}`], u = 1 - ramp(t, from, from + T.fall); g.visible = t > from; g.position.z = 26 * u; });
    view(t);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: T.end, blur: 10, fps: 20 };
}

/* ---------- Les caisses, posées puis vissées ---------- */

function bodies(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 150 }), { world, cars } = convoy(kit, set), tool = driver();
  set.scene.add(tool);
  const T = { top: [0.9, 1.7, 2.5, 3.3], fall: 1.2, turn: 5.0, over: 6.7 }, jobs = [];
  let clock = T.over + 0.9;
  for (const [i, time] of [[0, 1.05], [1, 1.05], [2, 0.5], [3, 0.5]]) for (const s of cars[i].screws) { jobs.push([s, clock, HALF, 0, time]); clock += time; }
  T.done = clock; T.back = clock + 0.5; T.home = T.back + 1.6; T.end = T.home + 1.8;
  const all = V(0, 11, 0), side = V(0.5, 0.55, 1), above = V(0.35, 0.95, 1), one = T.over + 0.9 + 2.1, two = one + 4.2;
  const near = (i, dx) => V(cars[i].x + dx, 21, 0);
  const view = travel(set, [[0, all.clone().add(V(0, 6, 0)), side, 460], [T.turn, all, side, 440], [T.over, all.clone().add(V(0, 4, 0)), above, 440], [T.over + 0.9, near(0, -4), above, 210], [one, near(0, -10), above, 210], [one + 0.6, near(1, 8), above, 210], [two, near(1, 6), above, 210], [two + 0.9, near(2, -8), above, 330], [T.done, near(3, 16), above, 330], [T.back + 0.2, all.clone().add(V(0, 4, 0)), above, 440], [T.home, all, side, 440], [T.end, all, V(0.7, 0.5, 1), 440]]);
  const pose = (t) => {
    const a = Math.PI * (ramp(t, T.turn, T.over) - ramp(t, T.back, T.home));
    lay(world, a, 13.6, -6.65, 21.8);
    cars.forEach(({ parts }, i) => { const d = 1 - ramp(t, T.top[i], T.top[i] + T.fall); for (const name of Object.keys(parts)) if (/^(body|seat)/.test(name)) { parts[name].position.z = 46 * d; parts[name].visible = t > T.top[i]; } });
    tool.visible = false;
    let shown = null;
    for (const job of jobs) { drive(tool, [job], t, job[4]); if (tool.visible) shown = [tool.position.clone(), tool.quaternion.clone()]; }
    tool.visible = !!shown;
    if (shown) { tool.position.copy(shown[0]); tool.quaternion.copy(shown[1]); }
    view(t);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: T.end, blur: 10, fps: 20 };
}

export const TRAIN = { 'train-wheels': wheels, 'train-front': (kit) => chassis(kit, 0), 'train-chassis': (kit) => chassis(kit, 1), 'train-variants': variants, 'train-coupling': coupling, 'train-seats': seats, 'train-bodies': bodies };
