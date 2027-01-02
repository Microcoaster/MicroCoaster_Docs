/* Les boucles des passerelles (directive ::assembly) :
     walk-set    zone de freinage : deux consoles vissées sur le côté du segment, puis la passerelle posée et vissée par-dessous
     walk-lift   lift : les sept consoles, les cinq sections, leurs vis par-dessous, puis les liens entre deux sections
   Pièces, places et vis : data/scenes/legacy.json. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage, find } from './cut-scene.js';
import { allenKey } from './chain-scene.js';
import { catwalk, slope } from './lift-glue-scene.js';
import { room, slow, strokes } from './wrench.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };
const ramp = (t, a, b) => smooth((t - a) / (b - a));

function walk(kit) {
  const data = kit.legacy, at = find(data, 'catwalk-brake');
  const turn = (a) => new THREE.Quaternion(a[3], a[4], a[5], a[6]), seat = new THREE.Matrix4().compose(V(at[0], at[1], at[2]), turn(at), V(1, 1, 1));
  const here = (x, y, z) => V(x, y, z).applyMatrix4(seat), along = (x, y, z) => V(x, y, z).transformDirection(seat);
  const set = stage(kit, { fov: 15 }, here(101, 0, 0), 330, { models: /^(platform|foot|base|support|joint|hub|tie|bridge|brake-run|lift-unit)/ });
  const fresh = set.paint.fresh.color, built = set.paint.built.color;
  const add = (model, a, material) => {
    const o = kit.parts.get(model).clone(true);
    o.scale.setScalar(1000);
    o.position.set(a[0], a[1], a[2]);
    o.quaternion.copy(turn(a));
    o.traverse((n) => { if (n.isMesh) { n.material = material; n.castShadow = n.receiveShadow = true; } });
    set.scene.add(o);
    return { o, home: o.position.clone(), rest: o.quaternion.clone(), up: V(0, 1, 0).transformDirection(o.matrixWorld.compose(o.position, o.quaternion, V(1, 1, 1))) };
  };
  const lines = data.steps.flatMap((s) => s.parts), brackets = [], wall = [], deck = [];
  const consoles = lines.filter((l) => l.model === 'catwalk-bracket' && l.plate === 35).flatMap((l) => l.instances || [l.at]);
  consoles.forEach((a) => brackets.push(add('catwalk-bracket', a, set.paint.fresh.clone())));
  for (const l of lines.filter((q) => q.model === 'screw-m2x5' && q.plate === 35)) {
    const s = l.instances.map((a) => add('screw-m2x5', a, set.paint.metal));
    (Math.abs(s[0].up.y) > 0.8 ? deck : wall).push(s);
  }
  const ink = set.paint.fresh.clone(), walkway = [add('catwalk-brake', at, ink), add('railing-brake', at, ink)];
  const size = new THREE.Box3().setFromObject(kit.parts.get('screw-m2x5')).max.y * 1000, key = allenKey(new THREE.MeshStandardMaterial({ color: kit.INK.fresh, roughness: 0.4, metalness: 0.3 }));
  key.scale.setScalar(0.6);
  set.scene.add(key);

  const T = { slide: [0.7, 5.4], wall: [[1.7, 3.3], [6.2, 6.7]], deck: 8.3, set: 9.7, under: [[10.5, 12.1], [14.0, 14.5]], wide: 16.9, end: 18.7 }, SCREW = 1.55;
  const jobs = [];
  [0, 1].forEach((k) => { wall[k].forEach((s, i) => jobs.push([s, T.wall[k][i], k === 0])); deck[k].forEach((s, i) => jobs.push([s, T.under[k][i], k === 0])); });
  const side = brackets.map((b) => V(0, 0, -1).applyQuaternion(b.rest)), q = new THREE.Quaternion();
  const lookWall = (k) => ({ p: brackets[k].home.clone().addScaledVector(side[k], 9).add(V(0, 4, 0)), d: along(0.45, -0.28, -1), far: 250 });
  const lookDeck = (k) => ({ p: brackets[k].home.clone().addScaledVector(side[k], 15).add(V(0, 5, 0)), d: along(0.5, -0.5, -1), far: 250 });
  const wide = { p: here(98, 2, -12), d: along(0.35, 0.75, -1), far: 1000 };
  const stops = [[0, wide], [0.15, wide], [1.5, lookWall(0)], [4.9, lookWall(0)], [5.9, lookWall(1)], [8.0, lookWall(1)], [9.0, wide], [9.6, wide], [10.6, lookDeck(0)], [13.4, lookDeck(0)], [14.2, lookDeck(1)], [15.8, lookDeck(1)], [T.wide, wide], [99, wide]];
  // La clé dans la tête d'une vis : `angle` autour de son axe, `off` : l'écart à la tête.
  const rooms = new Map(), hold = (s, angle, off) => {
    const y = s.up.clone().negate(), ref = Math.abs(y.y) < 0.8 ? V(0, 1, 0) : along(1, 0, 0), x = ref.clone().addScaledVector(y, -ref.dot(y)).normalize().applyAxisAngle(s.up, angle);
    key.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
    key.position.copy(s.o.position).addScaledVector(s.up, size - 1 + off);
  };
  const clock = slow([[1.7, 4.9, 1.7], [10.5, 13.7, 1.7]]);
  const pose = (real) => {
    const t = clock.at(real);
    brackets.forEach(({ o, home }, k) => {
      const u = ramp(t, T.slide[k], T.slide[k] + 0.9);
      o.visible = t > T.slide[k];
      o.position.copy(home).addScaledVector(side[k], 42 * (1 - u));
      o.traverse((n) => { if (n.isMesh) n.material.color.copy(fresh).lerp(built, ramp(t, T.wall[k][1] + SCREW, T.wall[k][1] + SCREW + 0.4) - ramp(t, T.wide - 1, T.wide)); });
    });
    key.visible = false;
    for (const [s, from, keyed] of jobs) {
      const u = (t - from) / SCREW, near = smooth(u / 0.35), drive = smooth((u - 0.35) / 0.55);
      const go = keyed ? strokes((u - 0.35) / 0.55, rooms.get(s) || [0, 2]) : null, sunk = go ? go.turn / go.full : drive, far = 5 * (1 - sunk) + 26 * (1 - near);
      s.o.visible = u > 0;
      s.o.position.copy(s.home).addScaledVector(s.up, far);
      s.o.quaternion.copy(s.rest).multiply(q.setFromAxisAngle(V(0, 1, 0), go ? -go.turn : -Math.PI * 1.25 * drive));
      if (keyed && u > 0 && u < 1.25) { // la clé, dans la tête de la vis, la tourne par petits coups, puis se retire
        key.visible = true;
        hold(s, go.angle, go.off + 24 * smooth((u - 0.95) / 0.3));
      }
    }
    const fall = ramp(t, T.deck, T.set);
    for (const { o, home } of walkway) { o.visible = t > T.deck - 0.1; o.position.copy(home).addScaledVector(V(0, 1, 0).applyQuaternion(turn(at)), 85 * (1 - fall)); }
    let k = 0;
    while (stops[k + 1][0] <= t) k++;
    const [t0, a] = stops[k], [t1, b] = stops[k + 1], u = ramp(t, t0, t1), p = a.p.clone().lerp(b.p, u);
    set.look(p.clone().addScaledVector(a.d.clone().lerp(b.d, u).normalize(), a.far * (b.far / a.far) ** u), p);
  };
  // La place de chaque vis se mesure une fois, toutes les pièces posées comme au moment où on la serre : enfoncée, puis à moitié sortie.
  for (const [s, from, keyed] of jobs) if (keyed) {
    pose(clock.to(from + SCREW * 0.9));
    rooms.set(s, room(set.scene, key, (a, out) => hold(s, a, out), [s.o], { depths: [0, 2.5, 5] }));
  }
  return { scene: set.scene, camera: set.camera, pose, total: T.end + clock.more, done: T.end + clock.more, blur: 10, fps: 20, info: { rooms: [...rooms.values()].map((a) => a.map((x) => Math.round(x * 57.3))) } };
}

/* ---------- La passerelle du lift ---------- */

/** Le lien, comme la vraie pièce : 9 × 3,4 × 1,7 mm, deux trous, les coins arrondis ; celui du sommet garde deux coins droits. Repère : celui du modèle, à plat sur y = 0. */
function plate(top) {
  const [x, z, c, hole] = [4.5, 1.7, 0.95, 1.08], s = new THREE.Shape(), up = top ? 0.02 : c;
  s.moveTo(-x + c, -z).lineTo(x - c, -z).absarc(x - c, -z + c, c, -Math.PI / 2, 0).lineTo(x, z - up).absarc(x - up, z - up, up, 0, Math.PI / 2).lineTo(-x + up, z).absarc(-x + up, z - up, up, Math.PI / 2, Math.PI).lineTo(-x, -z + c).absarc(-x + c, -z + c, c, Math.PI, 1.5 * Math.PI);
  for (const side of [-1, 1]) s.holes.push(new THREE.Path().absarc(side * 2.2, 0, hole, 0, 2 * Math.PI, true));
  return new THREE.ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: false, curveSegments: 18 }).rotateX(Math.PI / 2).translate(0, 1.7, 0);
}

/** Les deux marches voisines d'un joint s'arrêtent au-dessus du lien et de ses vis. `frames` : les repères des liens. Une marche est un bloc de huit sommets, seul bloc assez large près du joint. */
function relieve(mesh, frames) {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry, at = g.attributes.position, n = at.count / 3, key = (i) => [0, 1, 2].map((k) => Math.round(at.getComponent(i, k) * 50)).join(), root = new Map(), find = (a) => { while (root.get(a) !== a) a = root.get(a); return a; };
  for (let f = 0; f < n; f++) { const ks = [0, 1, 2].map((j) => key(f * 3 + j)); for (const k of ks) if (!root.has(k)) root.set(k, k); for (const k of ks) root.set(find(k), find(ks[0])); }
  const blocks = new Map();
  for (let f = 0; f < n; f++) { const k = find(key(f * 3)); if (!blocks.has(k)) blocks.set(k, []); blocks.get(k).push(f); }
  const out = []; let cut = 0;
  for (const faces of blocks.values()) {
    const points = faces.flatMap((f) => [0, 1, 2].map((j) => V().fromBufferAttribute(at, f * 3 + j)));
    const frame = frames.find((m) => {
      const inv = m.clone().invert(), b = new THREE.Box3().setFromPoints(points.map((p) => p.clone().applyMatrix4(inv)));
      return b.max.y - b.min.y > 6 && b.max.x - b.min.x < 9 && b.min.x < 4.6 && b.max.x > -4.6 && b.min.z < 1.85 && b.max.z > -1.85;
    });
    if (!frame) { points.forEach((p) => out.push(p)); continue; }
    const inv = frame.clone().invert(), local = points.map((p) => p.clone().applyMatrix4(inv)), b = new THREE.Box3().setFromPoints(local), way = Math.sign(b.min.z + b.max.z), EDGE = 1.95;
    const ring = []; for (const p of local) if (p.y < (b.min.y + b.max.y) / 2 && !ring.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.05)) ring.push(p);
    const mid = ring.reduce((a, p) => a.add(p), V()).divideScalar(ring.length); ring.sort((p, q) => Math.atan2(p.z - mid.z, p.x - mid.x) - Math.atan2(q.z - mid.z, q.x - mid.x));
    const kept = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], a = way * p.z - EDGE, c = way * q.z - EDGE; if (a >= 0) kept.push(p); if (a * c < 0) kept.push(p.clone().lerp(q, a / (a - c))); });
    cut++;
    const low = kept.map((p) => V(p.x, b.min.y, p.z).applyMatrix4(frame)), high = kept.map((p) => V(p.x, b.max.y, p.z).applyMatrix4(frame));
    kept.forEach((_, i) => { const j = (i + 1) % kept.length; out.push(low[i], high[i], high[j], low[i], high[j], low[j]); if (i > 1) out.push(low[0], low[i - 1], low[i], high[0], high[i], high[i - 1]); });
  }
  mesh.geometry = new THREE.BufferGeometry().setFromPoints(out); mesh.geometry.computeVertexNormals();
  return cut;
}

function liftWalk(kit) {
  const data = kit.legacy, turn = (a) => new THREE.Quaternion(a[3], a[4], a[5], a[6]);
  const set = stage(kit, { fov: 15 }, V(270, 190, 0), 420, { models: /^(platform|foot|base|support|joint|hub|tie|bridge|lift)/ });
  const fresh = set.paint.fresh.color, built = set.paint.built.color;
  const add = (model, a, material) => {
    const o = kit.parts.get(model).clone(true);
    o.scale.setScalar(1000);
    o.position.set(a[0], a[1], a[2]);
    o.quaternion.copy(turn(a));
    o.traverse((n) => { if (n.isMesh) { n.material = material; n.castShadow = n.receiveShadow = true; } });
    set.scene.add(o);
    return { o, home: o.position.clone(), rest: o.quaternion.clone(), up: V(0, 1, 0).applyQuaternion(o.quaternion) };
  };
  const parts = data.steps.find((s) => s.n === 14).parts;
  const brackets = parts.filter((l) => l.model === 'catwalk-bracket').map((l) => add('catwalk-bracket', l.at, set.paint.fresh.clone()));
  const pairs = (model, test) => parts.filter((l) => l.model === model && test(l.instances[0])).map((l) => l.instances.map((a) => add(model, a, set.paint.metal)));
  const wall = pairs('screw-m2x5', (a) => a[2] > -10), deck = pairs('screw-m2x5', (a) => a[2] < -10), pins = pairs('screw-m2x4', () => true);
  const inks = [], links = parts.filter((l) => /^catwalk-link/.test(l.model)).map((l) => { inks.push(set.paint.fresh.clone()); return add(l.model, l.at, inks[inks.length - 1]); });
  const world = new THREE.Group();
  set.scene.add(world);
  const sections = catwalk(kit, set, world);
  const frames = links.map(({ home, rest }) => new THREE.Matrix4().compose(home, rest, V(1, 1, 1))), eased = sections.map((s) => relieve(s.group.children[0], frames));
  links.forEach(({ o, home, rest }, k) => {
    o.clear(); o.scale.setScalar(1);
    const body = new THREE.Mesh(plate(k === links.length - 1), inks[k]); body.castShadow = body.receiveShadow = true;
    o.isMesh ? (o.geometry = body.geometry) : o.add(body);
    // Les deux trous de la paroi, un dans chaque section : ils partent avec elle.
    for (const side of [-1, 1]) { const dot = new THREE.Mesh(new THREE.CircleGeometry(0.85, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x15161a })); dot.applyMatrix4(new THREE.Matrix4().compose(home, rest, V(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(side * 2.2, 0.03, 0))); const here = dot.position.x < home.x ? k : k + 1; sections[here].group.add(dot); }
  });
  const size = new THREE.Box3().setFromObject(kit.parts.get('screw-m2x5')).max.y * 1000, key = allenKey(new THREE.MeshStandardMaterial({ color: kit.INK.fresh, roughness: 0.4, metalness: 0.3 }));
  key.scale.setScalar(0.6);
  set.scene.add(key);

  // La console, puis le lien que l'on suit de près ; les autres se posent à la suite, sans la clé.
  const B = 2, L = 1, T = { slide: 0.8, wall: [1.9, 3.4], rest: 5.2, deck: 7.4, under: [11.4, 12.9], rest2: 14.7, link: 16.2, pins: [17.3, 18.8], rest3: 20.5, wide: 22.2, end: 24.2 }, SCREW = 1.5, FAST = 0.7;
  const order = (n, k) => Array.from({ length: n }, (_, i) => i).filter((i) => i !== k);
  const slide = brackets.map((_, k) => (k === B ? T.slide : T.rest + 0.16 * order(7, B).indexOf(k))), come = links.map((_, k) => (k === L ? T.link : T.rest3 + 0.16 * order(4, L).indexOf(k)));
  const jobs = [];
  wall.forEach((s, k) => s.forEach((q, i) => jobs.push(k === B ? [q, T.wall[i], true, SCREW] : [q, slide[k] + 0.6 + 0.1 * i, false, FAST])));
  deck.forEach((s, k) => s.forEach((q, i) => jobs.push(k === B ? [q, T.under[i], true, SCREW] : [q, T.rest2 + 0.12 * order(7, B).indexOf(k) + 0.08 * i, false, FAST])));
  pins.forEach((s, k) => s.forEach((q, i) => jobs.push(k === L ? [q, T.pins[i], false, SCREW, true] : [q, come[k] + 0.7 + 0.1 * i, false, FAST, true])));
  const normal = V(-Math.sin(slope), Math.cos(slope), 0), q = new THREE.Quaternion(), spin = Math.PI * 0.8;
  const wide = { p: V(268, 178, 0), d: V(-0.3, 0.16, -1), far: 1650 };
  const lookWall = { p: brackets[B].home.clone().add(V(0, 3, -10)), d: V(0.62, 0.22, -1), far: 260 };
  const lookSet = { p: V(228, 200, -20), d: V(-0.35, 0.5, -1), far: 460 };
  const lookDeck = { p: brackets[B].home.clone().add(V(0, 5, -16)), d: V(-0.35, -0.3, -1), far: 230 };
  const lookLink = { p: links[L].home.clone(), d: V(0.75, -0.5, -1), far: 165 };
  const stops = [[0, wide], [0.3, wide], [1.7, lookWall], [4.9, lookWall], [6.1, wide], [T.deck, wide], [T.deck + 1.3, lookSet], [10.0, lookSet], [11.3, lookDeck], [14.4, lookDeck], [15.9, lookLink], [20.3, lookLink], [21.3, wide], [99, wide]];
  // La clé dans la tête d'une vis : `angle` autour de son axe, `off` : l'écart à la tête.
  const rooms = new Map(), hold = (s, angle, off) => {
    const y = s.up.clone().negate(), ref = Math.abs(y.z) > 0.8 ? V(0, 1, 0) : V(0, 0, 1), x = ref.clone().addScaledVector(y, -ref.dot(y)).normalize().applyAxisAngle(s.up, angle);
    key.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
    key.position.copy(s.o.position).addScaledVector(s.up, size - 1 + off);
  };
  const clock = slow([[1.9, 4.9, 1.7], [11.4, 14.4, 1.7]]);
  const pose = (real) => {
    const t = clock.at(real), done = ramp(t, T.wide - 0.4, T.wide + 0.2);
    brackets.forEach(({ o, home }, k) => {
      const u = ramp(t, slide[k], slide[k] + 0.8);
      o.visible = t > slide[k];
      o.position.copy(home).add(V(0, 0, -40 * (1 - u)));
      o.traverse((n) => { if (n.isMesh) n.material.color.copy(fresh).lerp(built, ramp(t, 15, 15.6) - done); });
    });
    sections.forEach((s, k) => { // celle du haut d'abord : le poteau du bas de chacune descend dans la case de la suivante
      const from = T.deck + 0.35 * (4 - k), u = ramp(t, from, from + 1.1);
      s.group.visible = t > from;
      s.group.position.set(0, 60 * (1 - u), 0);
      s.deckInk.color.copy(built).lerp(fresh, done);
      s.railInk.color.copy(fresh).lerp(built, ramp(t, 10.2, 10.8) - done); // gris une fois posé : le lien noir se lit devant
    });
    links.forEach(({ o, home }, k) => { // par-dessous, entre la paroi et le rebord, puis à plat contre la paroi
      const u = ramp(t, come[k], come[k] + 0.7), v = ramp(t, come[k] + 0.6, come[k] + 0.95);
      o.visible = t > come[k];
      o.position.copy(home).addScaledVector(normal, -26 * (1 - u)).add(V(0, 0, -4.5 * (1 - v)));
    });
    key.visible = false;
    for (const [s, from, keyed, time, below] of jobs) { // `below` : le rebord barre l'axe de la vis, elle arrive par-dessous
      const u = (t - from) / time, close = smooth(u / 0.35), drive = smooth((u - 0.35) / 0.55), go = keyed ? strokes((u - 0.35) / 0.55, rooms.get(s) || [0, 2]) : null, sunk = go ? go.turn / go.full : drive, out = (below ? 4 : 5) * (1 - sunk) + (below ? 0 : 20 * (1 - close));
      s.o.visible = u > 0;
      s.o.position.copy(s.home).addScaledVector(s.up, out).addScaledVector(normal, below ? -24 * (1 - close) : 0);
      s.o.quaternion.copy(s.rest).multiply(q.setFromAxisAngle(V(0, 1, 0), go ? -go.turn : -spin * (below ? 3 : 1) * drive));
      if (keyed && u > 0 && u < 1.25) {
        key.visible = true;
        hold(s, go.angle, go.off + 24 * smooth((u - 0.95) / 0.3));
      }
    }
    let k = 0;
    while (stops[k + 1][0] <= t) k++;
    const [t0, a] = stops[k], [t1, b] = stops[k + 1], u = ramp(t, t0, t1), p = a.p.clone().lerp(b.p, u);
    set.look(p.clone().addScaledVector(a.d.clone().lerp(b.d, u).normalize(), a.far * (b.far / a.far) ** u), p);
  };
  // La place de chaque vis se mesure une fois, toutes les pièces posées comme au moment où on la serre : enfoncée, puis à moitié sortie.
  for (const [s, from, keyed, time] of jobs) if (keyed) {
    pose(clock.to(from + time * 0.9));
    rooms.set(s, room(set.scene, key, (a, out) => hold(s, a, out), [s.o], { depths: [0, 2.5, 5] }));
  }
  return { scene: set.scene, camera: set.camera, pose, total: T.end + clock.more, done: T.end + clock.more, blur: 10, fps: 20, info: { eased, rooms: [...rooms.values()].map((a) => a.map((x) => Math.round(x * 57.3))) } };
}

export const WALK = { 'walk-set': walk, 'walk-lift': liftWalk };
