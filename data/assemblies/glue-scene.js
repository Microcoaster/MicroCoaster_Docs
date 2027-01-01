/* Deux boucles de la colle (directive ::assembly) :
     spine-join   une tige souple collée dans le creux de deux longueurs de spine
     glue-brake   la passerelle de freinage : une goutte dans chaque logement, le garde-corps descend, puis le tout va se poser sur
                  ses deux consoles, sur la zone de freinage du circuit
   Le tablier et le garde-corps viennent du modèle ; son bord y est plein. Le rebord et ses encoches, une par poteau, sont
   dessinés ici d'après les planches du manuel. Repère du tablier, millimètres : x le long, z < 0 le bord extérieur. */

import * as THREE from '/vendor/three/three.module.min.js';
import { find, stage } from './cut-scene.js';
import { glueBottle } from '/js/scene.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };
const ramp = (t, a, b) => smooth((t - a) / (b - a));

const TOP = 9.7, IN = -27.8, OUT = -29.3; // le dessus du bord, et l'épaisseur du rebord

/** `lean` : ce qu'un poteau avance en x par millimètre de haut ; `foot` : le bas des poteaux ; `at` : leur place au ras du dessus. */
const SPECS = {
  'glue-brake': { deck: 'catwalk-brake', rail: 'railing-brake', x: [11.5, 191.5], at: Array.from({ length: 14 }, (_, i) => 17.95 + 12.857 * i), lean: 0, foot: 5.1, half: 0.72, empty: null },
};

function rim(spec, material) {
  const group = new THREE.Group(), [a, b] = spec.x, notches = [...(spec.empty === null ? [] : [spec.empty]), ...spec.at];
  const add = (points) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: IN - OUT, bevelEnabled: false });
    const mesh = new THREE.Mesh(g.translate(0, 0, OUT), material);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };
  add([[a, 3.6], [b, 3.6], [b, spec.foot], [a, spec.foot]]);
  const low = (x) => Math.max(a, Math.min(b, x - spec.lean * (TOP - spec.foot))), high = (x) => Math.max(a, Math.min(b, x));
  let from = a - 99;
  for (const x of [...notches, b + 99]) {
    const l = from, r = x - spec.half;
    if (high(r) - high(l) > 0.05 || low(r) - low(l) > 0.05) add([[low(l), spec.foot], [low(r), spec.foot], [high(r), TOP], [high(l), TOP]]);
    from = x + spec.half;
  }
  return group;
}

function glue(kit, spec) {
  const mid = (spec.x[0] + spec.x[1]) / 2, at = find(kit.legacy, spec.deck), home = V(at[0], at[1], at[2]), rest = new THREE.Quaternion(at[3], at[4], at[5], at[6]);
  const set = stage(kit, { fov: 15 }, V(mid, 0, 0).applyQuaternion(rest).add(home), 330, { models: /^(platform|foot|base|support|joint|hub|tie|bridge|brake-run|lift-unit|catwalk-bracket)/, shade: 420 });
  // La table : devant la zone de freinage, du côté extérieur de la courbe.
  const world = new THREE.Group(), ahead = V(1, 0, 0).applyQuaternion(rest).setY(0).normalize(), table = V(0, 0, -1).applyQuaternion(rest).setY(0).normalize().multiplyScalar(300).add(home).setY(-3.6), flat = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), ahead);
  if (ahead.x < -0.999) flat.setFromAxisAngle(V(0, 1, 0), Math.PI);
  world.position.copy(table);
  world.quaternion.copy(flat);
  set.scene.add(world);
  const load = (name, material) => {
    const o = kit.parts.get(name).clone(true);
    o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1000);
    o.traverse((n) => { if (n.isMesh) { n.material = material; n.castShadow = n.receiveShadow = true; } });
    world.add(o);
    return o;
  };
  const deckInk = set.paint.built.clone(), railInk = set.paint.fresh.clone(), built = deckInk.color.clone(), fresh = railInk.color.clone();
  load(spec.deck, deckInk);
  world.add(rim(spec, deckInk));
  const rail = load(spec.rail, railInk);

  const wet = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, clearcoat: 1, emissive: 0xaeb6c6, emissiveIntensity: 0.4 });
  const ball = new THREE.SphereGeometry(1, 32, 24);
  const bead = () => { const m = new THREE.Mesh(ball, wet); m.castShadow = true; world.add(m); return m; };
  const beads = spec.at.map(bead), falling = bead();
  const bottle = glueBottle(THREE);
  world.add(bottle);
  const tilt = V(0.36, 1, 0.42).normalize(), face = V(0, 0, -1);
  { const z = face.clone().addScaledVector(tilt, -face.dot(tilt)).normalize(); bottle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tilt.clone().cross(z), tilt, z)); }

  const red = new THREE.MeshBasicMaterial({ color: 0xe0262b, transparent: true, depthTest: false }), cross = new THREE.Group();
  for (const a of [Math.PI / 4, -Math.PI / 4]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 1.7), red); m.rotation.z = a; m.renderOrder = 9; cross.add(m); }
  world.add(cross);
  if (spec.empty !== null) cross.position.set(spec.empty, TOP + 1, (IN + OUT) / 2 - 1);

  // Le calendrier : les trois premières gouttes lentement, les suivantes vite.
  const skip = spec.empty === null ? 0 : 1.5, START = 1.5 + skip, N = spec.at.length, drops = [];
  { let t = START; for (let i = 0; i < N; i++) { drops.push(t); t += i < 2 ? 1.05 : i < 3 ? 0.8 : 0.42; } }
  const last = drops[N - 1], T = { away: last + 0.45, down: last + 1.3, touch: last + 2.9, home: last + 3.6, wide: last + 4.9, fly: last + 5.3, land: last + 7.9, end: last + 10.6 };
  const z = (IN + OUT) / 2, HOVER = 3.4;
  const xAt = (t) => {
    if (t <= drops[0]) return spec.at[0];
    let i = 0;
    while (i < N - 1 && drops[i + 1] <= t) i++;
    if (i === N - 1) return spec.at[i];
    const gap = drops[i + 1] - drops[i], rest = Math.min(0.32, gap * 0.35);
    return spec.at[i] + (spec.at[i + 1] - spec.at[i]) * ramp(t, drops[i] + rest, drops[i + 1] - 0.06);
  };
  const slide = V(spec.lean, 1, 0).normalize(), out = V(0, 0.62, -1), span = spec.x[1] - spec.x[0];
  const pose = (t) => {
    const x = xAt(t), come = 1 - ramp(t, START - 1.1, START - 0.25), gone = ramp(t, T.away, T.away + 0.9);
    bottle.visible = come < 1 && gone < 1;
    bottle.position.set(x, TOP + HOVER, z).addScaledVector(tilt, 95 * (come + gone));
    falling.visible = false;
    beads.forEach((b, i) => {
      const f = t - drops[i], down = 1 - ramp(t, T.touch, T.home); // la goutte s'étale quand le poteau entre
      b.visible = f > 0.12 && down > 0.02;
      const grow = 0.55 + 0.45 * ramp(f, 0.12, 0.3);
      b.scale.set(0.78 * grow, 0.62 * grow * (0.3 + 0.7 * down), 0.78 * grow);
      b.position.set(spec.at[i] - spec.lean * 0.35, TOP - 0.45, z);
      if (f > -0.28 && f <= 0.12) { // elle gonfle au bout du bec, puis tombe
        const swell = ramp(f, -0.28, 0), fall = clamp(f / 0.12) ** 2;
        falling.visible = true;
        falling.scale.set(0.62 * swell + 0.01, 0.75 * swell + 0.01, 0.62 * swell + 0.01);
        falling.position.set(x, TOP + HOVER - 0.5 * swell - (HOVER - 0.4) * fall, z);
      }
    });
    // Le garde-corps attend au-dessus, puis glisse dans l'axe de ses poteaux.
    const high = 1 - ramp(t, T.down, T.touch), press = 1 - ramp(t, T.touch, T.home);
    rail.position.copy(slide).multiplyScalar(5.6 * press + 150 * high);
    rail.position.z = 0;
    rail.visible = t > T.down - 0.3;
    deckInk.color.copy(built).lerp(fresh, ramp(t, T.home + 0.1, T.home + 0.6));
    if (spec.empty === null) cross.visible = false;
    else {
      const on = ramp(t, 0.9, 1.25) - ramp(t, T.wide + 0.4, T.wide + 0.9);
      cross.visible = on > 0.01;
      red.opacity = on;
      cross.scale.setScalar(0.6 + 0.4 * on);
    }
    // Collée, la passerelle va se poser sur ses deux consoles : elle passe au-dessus, puis descend.
    const fly = ramp(t, T.fly, T.land - 0.7), drop = ramp(t, T.land - 0.9, T.land);
    world.position.lerpVectors(table, home, fly).add(V(0, 46 * fly * (1 - drop) + 30 * Math.sin(Math.PI * fly) * (1 - fly), 0));
    world.quaternion.slerpQuaternions(flat, rest, fly);
    // La caméra : l'ensemble, le bec de près, puis elle recule avec les gouttes et pour le garde-corps.
    const wide = { p: V(mid, 12, -22), far: 560 * (span / 180), d: V(-0.42, 0.72, -1) };
    const near = { p: V(x + 5, 15, -26), far: 235, d: out.clone().setX(-0.45) };
    const run = { p: V(x + 2, 17, -26), far: 330, d: out.clone().setX(-0.25) };
    const land = { p: V(spec.x[0] + 42, 17, -26), far: 400, d: out.clone().setX(-0.5) };
    const stops = [[0, wide], [0.25, wide], [START - 0.35, near], [drops[2], near], [drops[4], run], [last, run], [T.down + 0.2, land], [T.home + 0.3, land], [T.wide, wide], [99, wide]];
    let k = 0;
    while (stops[k + 1][0] <= t) k++;
    const [t0, a] = stops[k], [t1, b] = stops[k + 1], u = ramp(t, t0, t1), p = a.p.clone().lerp(b.p, u).applyQuaternion(flat).add(table), d = a.d.clone().lerp(b.d, u).normalize().applyQuaternion(flat);
    const v = ramp(t, T.fly - 0.2, T.land - 0.9), far = a.far * (b.far / a.far) ** u;
    p.lerp(V(mid, -6, -12).applyQuaternion(rest).add(home), v);
    d.lerp(V(-0.35, 0.62, -1).normalize().applyQuaternion(flat), v).normalize();
    set.look(p.clone().addScaledVector(d, far * (960 / far) ** v), p);
    cross.quaternion.copy(set.camera.quaternion);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: T.end, blur: 10, fps: 20, info: { drops, T } };
}

/* ---------- Le raccord de spine ---------- */

function join(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 110 }), R = 2, BORE = 1.05, LONG = 260, ROD = 40, Y = 2;
  const ring = new THREE.Shape(), hole = new THREE.Path();
  ring.absarc(0, 0, R, 0, Math.PI * 2, false);
  hole.absarc(0, 0, BORE, 0, Math.PI * 2, true);
  ring.holes.push(hole);
  const geometry = new THREE.ExtrudeGeometry(ring, { depth: LONG, bevelEnabled: false, curveSegments: 40 }).rotateY(Math.PI / 2);
  const veil = new THREE.MeshBasicMaterial({ colorWrite: false }), inks = [set.paint.built.clone(), set.paint.built.clone()], built = inks[0].color.clone(), fresh = set.paint.fresh.color.clone();
  const tubes = inks.map((ink, k) => {
    ink.transparent = true;
    const g = new THREE.Group(), mask = new THREE.Mesh(geometry, veil), body = new THREE.Mesh(geometry, ink);
    mask.renderOrder = 1; body.renderOrder = 2; body.castShadow = true;
    g.add(mask, body);
    if (!k) g.rotation.y = Math.PI; // le tube de gauche part vers les x négatifs
    set.scene.add(g);
    return { g, mask, ink };
  });
  const rod = new THREE.Mesh(new THREE.CapsuleGeometry(0.875, ROD - 1.75, 8, 24).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf08a24, roughness: 0.4 }));
  rod.castShadow = true;
  const wet = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, clearcoat: 1, emissive: 0xaeb6c6, emissiveIntensity: 0.4 }), ball = new THREE.SphereGeometry(1, 32, 24);
  const beads = [-1, 1].map(() => { const m = new THREE.Mesh(ball, wet); set.scene.add(m); return m; }), bottle = glueBottle(THREE);
  set.scene.add(rod, bottle);
  const tilt = V(0.3, 1, -0.25).normalize(), z = V(0, 0, 1).addScaledVector(tilt, -tilt.z).normalize();
  bottle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tilt.clone().cross(z), tilt, z));
  const T = { glue1: 1.3, in1: 2.5, set1: 4.0, glue2: 5.3, in2: 6.5, set2: 8.3, solid: 10.6, end: 12.2 }, GAP = 27;
  const drip = (t, at) => ({ on: ramp(t, at - 0.9, at - 0.25) - ramp(t, at + 0.35, at + 1.0), x: 1.4 });
  const pose = (t) => {
    const a = ramp(t, T.in1, T.set1), b = ramp(t, T.in2, T.set2);
    rod.position.set(GAP * (1 - a), Y, 0);
    tubes[0].g.position.set(0, Y, 0);
    tubes[1].g.position.set((GAP * 1.9 + 4) * (1 - b), Y, 0);
    const first = t < (T.set1 + T.glue2) / 2, w = drip(t, first ? T.glue1 : T.glue2), x = first ? rod.position.x - ROD / 4 : ROD / 4;
    bottle.visible = w.on > 0.01;
    bottle.position.set(x, Y + 2.2, 0).addScaledVector(tilt, 80 * (1 - w.on));
    beads.forEach((m, k) => { // la goutte reste sur la tige, et s'étale quand elle entre
      const at = k ? T.glue2 : T.glue1, gone = k ? ramp(t, T.in2 + 0.6, T.set2 - 0.2) : ramp(t, T.in1 + 0.45, T.set1 - 0.2), grow = ramp(t, at - 0.2, at + 0.2);
      m.visible = grow > 0.01 && gone < 0.98;
      m.position.set(rod.position.x + (k ? 1 : -1) * ROD / 4, Y + 0.95 - 0.5 * gone, 0);
      m.scale.set(1.1 * grow, 0.7 * grow * (1 - gone), 0.95 * grow * (1 - 0.6 * gone));
    });
    const see = [ramp(t, T.in1 - 0.5, T.in1), ramp(t, T.in2 - 0.5, T.in2)], solid = ramp(t, T.set2 + 1.5, T.solid);
    tubes.forEach(({ mask, ink }, k) => { ink.opacity = 1 - 0.62 * see[k] * (1 - solid); mask.visible = false; ink.depthWrite = ink.opacity > 0.98; ink.color.copy(built).lerp(fresh, solid); });
    const u = ramp(t, 0, T.set1), v = ramp(t, T.set1, T.in2), w2 = ramp(t, T.in2 + 0.4, T.solid), p = V(24 - 9 * v - 13 * w2, 11 - 8 * w2, 0);
    set.look(p.clone().addScaledVector(V(-0.35 + 0.25 * u + 0.3 * v, 0.62, 1).normalize(), 235 - 25 * v - 50 * w2), p);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: T.end, blur: 10, fps: 20 };
}

export const GLUE = { ...Object.fromEntries(Object.entries(SPECS).map(([id, spec]) => [id, (kit) => glue(kit, spec)])), 'spine-join': join };
