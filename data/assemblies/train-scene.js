/* Les sept boucles du montage du train (directive ::assembly), dans l'ordre :
     train-wheels     un ensemble de roues : la moitié basse, six roues, la moitié haute, quatre goupilles
     train-pins       les quatre goupilles, tenues une à une avec des brucelles
     train-front      le châssis avant : son roulement, l'ensemble de roues, le couvercle, deux vis à moitié
     train-chassis    un châssis de wagon : la barre d'attelage, l'ensemble de roues, la pièce qui se clipse, quatre vis à moitié
     train-variants   les trois châssis de wagon côte à côte : la tige, la boule, et le dernier sans clip
     train-coupling   les quatre châssis s'attellent
     train-seats      un siège : la barre s'écarte autour de la tour, puis l'assise penchée en avant et la tour
                      penchée en arrière entrent chacune leur ergot, et se clipsent dos à dos ; les trois autres de même
     train-bodies     le capot et les caisses se posent, le train se retourne, les vis se serrent
   Les pièces viennent du modèle du train (data/scenes/legacy.json, `train`) ; celles du châssis, de train-chassis.js.
   Repère d'un véhicule : x devant, y à gauche, z en haut. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { base, cap, drawbar, slice, axle } from './train-chassis.js';
import { tweezers } from './tools-scene.js';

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

function wheels(kit, held = false) {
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
  const reach = Math.max(...pins.map((m) => new THREE.Box3().setFromObject(m).max.x - m.position.x));
  const homes = new Map([...rolling, ...pins].map((m) => [m, m.position.x]));
  const T = { first: 0.9, step: 0.5, shut: 4.4, shutEnd: 5.8, pin: 6.0, pinStep: 0.55, turn: 8.7, turned: 10.0, end: 12.0 };
  const long = held ? 1.1 : 0.7;
  let grip = null;
  if (held) {
    Object.assign(T, { first: -20, shut: -10, shutEnd: -9, pin: 0.5, pinStep: 1.55, turn: 7.1, turned: 8.2, end: 9.6 });
    const o = tweezers(0.55); o.position.set(-58, -5, 0); grip = new THREE.Group(); const g = new THREE.Group(); g.add(o); g.rotation.set(0, Math.PI, 0); grip.add(g); unit.add(grip);
  }
  const view = travel(set, [[0, V(0, 7, 0), V(-0.35, 1.05, 1), 112], [T.shut, V(0, 7, 0), V(-0.35, 1.05, 1), 112], [T.shutEnd, V(0, 9, 0), V(-0.1, 0.75, 1), 124], [T.turn, V(0, 9, 0), V(0.1, 0.75, 1), 124], [T.turned, V(0, 7, 0), V(0.5, 0.42, 1), 112], [T.end, V(0, 7, 0), V(0.62, 0.42, 1), 112]]);
  const pose = (t) => {
    const turn = ramp(t, T.turn, T.turned);
    unit.quaternion.copy(lying).slerp(upright, turn);
    unit.position.y = 4.72 + (6.65 - 4.72) * turn + 5 * Math.sin(Math.PI * turn);
    rolling.forEach((m, i) => { const u = (t - T.first - i * T.step) / 0.62; m.visible = u > 0; m.position.x = homes.get(m) + 30 * (1 - smooth(u)); });
    halves[1].visible = t > T.shut - 0.35;
    halves[1].position.x = 32 * (1 - ramp(t, T.shut, T.shutEnd));
    pins.forEach((m, i) => { const u = (t - T.pin - i * T.pinStep) / long; m.visible = u > 0; m.position.x = homes.get(m) + (u < 0.55 ? 6 + 24 * (1 - smooth(u / 0.55)) : 6 * (1 - smooth((u - 0.55) / 0.45))); });
    if (grip) {
      const i = Math.min(3, Math.max(0, Math.floor((t - T.pin) / T.pinStep))), f = t - T.pin - i * T.pinStep, m = pins[i], off = 60 * ramp(f, long + 0.08, T.pinStep + 0.02);
      grip.visible = f > 0 && t < T.pin + 4 * T.pinStep;
      grip.position.copy(m.position); grip.position.x = m.position.x + reach - 1.4 + 1.5 * clamp((f / long - 0.55) / 0.2) + off; grip.scale.set(1, 1, 1 + 0.5 * ramp(f, long, long + 0.15));
    }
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
  g.name = 'driver';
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

/** Le point le plus bas d'une pièce, dans le repère du véhicule. */
const under = (m) => { m.updateMatrix(); return new THREE.Box3().setFromBufferAttribute(m.geometry.attributes.position).applyMatrix4(m.matrix).min.z; };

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
  const view = travel(set, [[0, at.clone().add(index ? V(6, -3, 12) : V(1, -1, 0)), eye, index ? 225 : 138], ...(index ? [[T.bar[0], at.clone().add(V(4, -3, 12)), eye, 218]] : []), [T.cap[0], at.clone().add(V(0, 3, 0)), eye, index ? 200 : 160], [T.turn, at, eye, index ? 180 : 145], [T.over, at.clone().add(V(0, 7, 0)), high, index ? 215 : 190], [T.back, at.clone().add(V(0, 7, 0)), high, index ? 215 : 190], [T.home, at, eye, index ? 180 : 145], [T.end, at, V(index ? 0.7 : -0.65, 0.7, 1), index ? 180 : 145]]);
  // La barre et son roulement attendent posés sur la table, devant le châssis.
  const rest = V(-4, -30, 0);
  if (index) { const low = Math.min(...['bar', 'bearing'].flatMap((n) => parts[n].children.map((m) => under(m)))); rest.z = -6.65 - low; }
  const fall = (name, t, up, snap = 0) => { const [a, b] = T[name], u = (t - a) / (b - a), cut = snap ? 0.72 : 1; parts[name].visible = u > -0.12; parts[name].position.z = (up - snap) * (1 - smooth(u / cut)) + snap * (1 - smooth((u - 0.84) / 0.12)); };
  const pose = (t) => {
    const turned = ramp(t, T.turn, T.over) - ramp(t, T.back, T.home);
    lay(world, Math.PI * turned, 12.4, -6.65 + 7.8 * (1 - ramp(t, T.wheels[0], T.wheels[1])), 10.4);
    world.position.x = -mid;
    if (index) {
      // Le roulement s'enfile sur la tige, puis la barre se soulève et se pose dans la base.
      const go = ramp(t, ...T.bar), b = 1 - ramp(t, ...T.bearing);
      parts.bar.position.copy(rest).multiplyScalar(1 - go).add(V(0, 0, 17 * Math.sin(Math.PI * go) + 3 * go * (1 - go)));
      parts.bearing.position.copy(parts.bar.position).add(V(16 * b, 0, 0));
    } else { parts.bearing.position.z = 46 * (1 - ramp(t, ...T.bearing)); parts.bearing.visible = t > T.bearing[0]; }
    fall('wheels', t, 52);
    fall('cap', t, 50, 1.5);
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
  const T = { bar: [0.6, 1.8], wheels: [2.7, 3.9], cap: [4.8, 6.0], end: 9.4 }, UP = 92; // chaque pièce arrive par le haut du cadre, à son tour
  const row = [1, 2, 3].map((i) => {
    const world = new THREE.Group(), v = vehicle(kit, i, tones);
    for (const name of Object.keys(v.parts)) if (/^(body|seat)/.test(name)) v.parts[name].visible = false;
    for (const s of v.screws) s.position.z = s.home - HALF;
    world.add(v.group);
    set.scene.add(world);
    return { ...v, world, i };
  });
  const view = travel(set, [[0, V(0, 5, 0), V(0.62, 0.8, 1), 400], [T.cap[1] + 1, V(0, 5, 0), V(0.62, 0.8, 1), 400], [T.end, V(0, 5, 0), V(0.45, 0.85, 1), 385]]);
  const pose = (t) => {
    row.forEach(({ parts, world, i }) => {
      const late = (i - 1) * 0.4;
      lay(world, 0, 12.4, -6.65 + 7.8 * (1 - ramp(t - late, ...T.wheels)), 10); // sans roues, la base est posée sur la table
      world.position.x = (i - 2) * 50 - 8;
      const at = (name) => 1 - ramp(t - late, ...T[name]);
      for (const name of ['bar', 'wheels', 'cap']) {
        parts[name].position.z = UP * at(name);
        parts[name].visible = at(name) < 1;
        parts[name].ink.color.copy(fresh);
      }
      if (i === 1) { parts.bearing.position.z = parts.bar.position.z; parts.bearing.visible = parts.bar.visible; }
      parts.wheels.ink.color.copy(built).lerp(fresh, ramp(t, T.cap[1] + 1, T.cap[1] + 1.6));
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
  const view = travel(set, [[0, spot(0).add(V(-2, 0, 0)), near, 190], [1.5, spot(1).add(V(-2, 0, 0)), near, 215], [2.5, spot(1), near, 180], [3.2, spot(2).add(V(-6, 0, 0)), near, 215], [4.6, spot(2), near, 180], [5.3, spot(3).add(V(-6, 0, 0)), near, 215], [6.6, spot(3), near, 180], [7.7, all, V(0.4, 0.8, 1), 420], [T.end, all, V(0.55, 0.75, 1), 410]]);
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
  const T = { bar: [0.5, 1.8], snap: [2.6, 3.2], lift: 4.3, next: [14.1, 16.3, 18.5], end: 23.2 };
  const kinds = { siege: /^garniture/, barre: /^harnais/ }, homes = new Map();
  for (const k of [0, 1, 2, 3]) for (const m of parts[`seat${k}`].children) homes.set(m, m.position.clone());
  const bar = parts.seat0.children.find((m) => kinds.barre.test(m.kind));
  { // la barre est souple : chacun de ses deux bras s'écarte pour passer autour de la tour, puis sa pointe se referme dans son trou
    const g = (bar.geometry = bar.geometry.clone()), p = g.attributes.position;
    g.morphTargetsRelative = true;
    g.morphAttributes.position = [-1, 1].map((side) => {
      const d = new Float32Array(3 * p.count);
      for (let i = 0; i < p.count; i++) if (p.getY(i) * side > 0) d[3 * i + 1] = side * 1.7 * smooth(1 - (p.getX(i) + 0.6) / 7);
      return new THREE.BufferAttribute(d, 3);
    });
    bar.updateMorphTargets();
  }
  // Deux pièces séparées, chacune avec son seul ergot : l'assise (orange) à l'avant, le dossier (blanc, qui porte la barre) à l'arrière.
  const halves = [0, 1, 2, 3].map((k) => {
    const whole = parts[`seat${k}`], x = homes.get(whole.children.find((m) => kinds.siege.test(m.kind))).x + 3.06, two = [new THREE.Group(), new THREE.Group()];
    for (const m of [...whole.children]) two[kinds.siege.test(m.kind) ? 0 : 1].add(m);
    whole.add(...two);
    return { whole, bar: two[1].children.find((m) => kinds.barre.test(m.kind)), seat: two[0], back: two[1], toe: V(x + 1.25, 0, 10.15), heel: V(x - 6.75, 0, 10.15) };
  });
  // Tout se prépare posé sur la table : l'assise et le dossier côte à côte, devant la caisse.
  const FLOOR = 5.2, lowest = (test) => Math.min(...[...homes.keys()].filter((m) => test(m.kind)).map(under));
  const chair = V(12, -44, FLOOR - lowest((k) => kinds.siege.test(k))), stand = V(-13, -46, FLOOR - lowest((k) => /^coque/.test(k)));
  const hop = (a, b, u, up) => a.clone().lerp(b, u).add(V(0, 0, up * Math.sin(Math.PI * u)));
  const shake = (t, a, b, n) => (t > a && t < b ? Math.sin(((t - a) / (b - a)) * Math.PI * 2 * n) * Math.sin(((t - a) / (b - a)) * Math.PI) : 0);
  /* Chaque pièce se penche à l'opposé de l'autre (`side` : 1 vers l'avant, -1 vers l'arrière), cherche sa fente, y entre son ergot, puis
     se redresse. Elles butent dos à dos, encore un peu ouvertes : on les serre l'une vers l'autre, ça résiste, et ça claque au milieu. */
  const UP = 1.9, DEEP = 1.2, OPEN = 0.13, LEAN = 0.44;
  const clip = (g, pivot, side, t, squeeze, from) => { // `t` : le temps depuis le départ de la pièce ; `squeeze` : depuis le début du serrage
    const hover = DEEP + 0.5, fly = smooth(t / 1.3), hunt = shake(t, 1.3, 2.25, 1.5) * 1.1, enter = smooth((t - 2.15) / 0.35), rise = smooth((t - 2.65) / 0.75);
    const force = shake(squeeze, 0, 1.1, 2), snap = clamp((squeeze - 1.05) / 0.12), after = squeeze - 1.17, ring = after > 0 ? Math.exp(-after * 14) * Math.sin(after * 30) : 0;
    const lean = side * (LEAN * fly * (1 - rise) + OPEN * rise * (1 - snap) + 0.035 * force + 0.015 * ring);
    g.rotation.y = lean;
    g.position.copy(pivot).sub(pivot.clone().applyAxisAngle(V(0, 1, 0), lean)).add(hop(from, V(0, 0, hover), fly, 9)).add(V(hunt * (1 - enter), 0, -hover * enter - 0.12 * Math.max(0, hunt)));
  };
  const both = (h, t, slow, a, b) => { const u = t / slow, second = 3.3; clip(h.seat, h.toe, 1, u, u - second - 3.6, a); clip(h.back, h.heel, -1, u - second, u - second - 3.6, b); h.bar.rotation.y = -UP * (1 - smooth((u - second - 5.1) / 0.8)); }; // la barre reste levée, puis se rabat
  const row = V(1, 13, -6), side = V(0.06, 0.3, 1), view = travel(set, [[0, V(-14, 8.5, 44), V(0.75, 0.42, 1), 105], [T.snap[1] + 0.9, V(-14, 8.5, 44), V(0.75, 0.42, 1), 105], [T.lift + 0.1, V(-4, 11, 34), V(0.3, 0.42, 1), 165], [T.lift + 1.5, row, side, 116], [T.lift + 3.4, row, side, 116], [T.lift + 4.2, V(-3, 11, 8), side, 135], [T.lift + 5, row, side, 116], [T.lift + 9.2, row, side, 116], [T.next[0] + 0.4, V(-4, 13, 0), V(0.35, 0.5, 1), 165], [T.next[2] + 2.6, V(-4, 13, 0), V(0.35, 0.5, 1), 165], [T.end, V(0, 11, 0), V(0.5, 0.6, 1), 175]]);
  const pose = (t) => {
    lay(world, 0, 13.6, 5.2, 22);
    world.position.x = -8;
    const come = 1 - ramp(t, ...T.bar), feel = shake(t, T.bar[1], T.snap[0], 2);
    bar.position.copy(homes.get(bar)).add(V(-62 * come, 0, 26 * come + 0.5 * feel));
    T.snap.forEach((at, i) => { bar.morphTargetInfluences[i] = (1 - clamp((t - at) / 0.1)) * (t > T.bar[0] ? 1 : 0); });
    both(halves[0], t - T.lift, 1, chair, stand);
    if (t < T.lift + 3.3) bar.rotation.y = 0.1 * feel - UP * ramp(t, T.snap[1] + 0.25, T.snap[1] + 1.0);
    T.next.forEach((from, i) => { const h = halves[i + 1]; h.whole.visible = t > from; both(h, t - from, 0.36, V(-70, 0, 62), V(-70, 0, 62)); });
    view(t);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: T.end, blur: 10, fps: 17 };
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
  const view = travel(set, [[0, all.clone().add(V(0, 3, 0)), side, 450], [T.turn, all.clone().add(V(0, 3, 0)), side, 450], [T.over, all.clone().add(V(0, 4, 0)), above, 440], [T.over + 0.9, near(0, -7), above, 210], [one, near(0, -7), above, 210], [one + 0.6, near(1, 7), above, 210], [two, near(1, 7), above, 210], [two + 0.9, near(2, -8), above, 330], [T.done, near(3, 16), above, 330], [T.back + 0.2, all.clone().add(V(0, 4, 0)), above, 440], [T.home, all.clone().add(V(0, 3, 0)), side, 450], [T.end, all.clone().add(V(0, 3, 0)), side, 450]]);
  const pose = (t) => {
    const a = Math.PI * (ramp(t, T.turn, T.over) - ramp(t, T.back, T.home));
    lay(world, a, 13.6, -6.65, 21.8);
    cars.forEach(({ parts }, i) => { const d = 1 - ramp(t, T.top[i], T.top[i] + T.fall); for (const name of Object.keys(parts)) if (/^(body|seat)/.test(name)) { parts[name].position.z = 105 * d; parts[name].visible = t > T.top[i]; } });
    tool.visible = false;
    let shown = null;
    for (const job of jobs) { drive(tool, [job], t, job[4]); if (tool.visible) shown = [tool.position.clone(), tool.quaternion.clone()]; }
    tool.visible = !!shown;
    if (shown) { tool.position.copy(shown[0]); tool.quaternion.copy(shown[1]); }
    view(t);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: T.end, blur: 10, fps: 20 };
}

export const TRAIN = { 'train-wheels': (kit) => wheels(kit), 'train-pins': (kit) => wheels(kit, true), 'train-front': (kit) => chassis(kit, 0), 'train-chassis': (kit) => chassis(kit, 1), 'train-variants': variants, 'train-coupling': coupling, 'train-seats': seats, 'train-bodies': bodies };
