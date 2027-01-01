/* La boucle des garde-corps de la passerelle du lift (directive ::assembly) :
     glue-lift   cinq sections posées sur la table, devant le lift : une goutte par logement, le garde-corps descend, l'un après
                 l'autre ; puis les sections montent sur leurs consoles, celle du haut d'abord, et le dernier poteau de chacune
                 entre dans le premier logement de la section du dessus, resté sans colle
   Les tabliers viennent du modèle, à leur place sur le lift (data/scenes/legacy.json). Le rebord, ses encoches et les
   garde-corps sont dessinés ici d'après la planche du manuel : dans le modèle, les poteaux n'arrivent pas en face des croix.
   Repère : x et y dans le plan de la pente, z < 0 le bord extérieur. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage, find } from './cut-scene.js';
import { glueBottle } from '/js/scene.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };
const ramp = (t, a, b) => smooth((t - a) / (b - a));

const TOP = 9.7, LOW = 3.6, FOOT = 4.9, IN = -27.8, OUT = -29.3, Z = (IN + OUT) / 2, STEP = 12.72, SHARED = 4.2, HAND = 12.4, KNEE = 5.2, HALF = 0.72;

const drop = () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, clearcoat: 1, emissive: 0xaeb6c6, emissiveIntensity: 0.4 });

/** Une section : son départ, son angle au départ et à l'arrivée, sa longueur. Rend le point à la distance `s`, à `n` au-dessus. */
function path([x, y], a0, a1, long) {
  const bend = (a1 - a0) / long;
  return (s, n = 0) => {
    const u = Math.min(long, Math.max(0, s)), a = a0 + bend * u, over = s - u; // au-delà des bouts, tout droit
    const c = Math.abs(bend) < 1e-9 ? [u * Math.cos(a0), u * Math.sin(a0)] : [(Math.sin(a) - Math.sin(a0)) / bend, (Math.cos(a0) - Math.cos(a)) / bend];
    return V(x + c[0] + over * Math.cos(a) - n * Math.sin(a), y + c[1] + over * Math.sin(a) + n * Math.cos(a), 0);
  };
}

export const slope = 2 * Math.atan2(0.40075, 0.91619);

/** Les cinq sections, à leur place sur le lift, chacune dans son groupe : tablier, rebord, garde-corps, logements à coller. */
export function catwalk(kit, set, world) {
  const lines = kit.legacy.steps.flatMap((s) => s.parts), crest = 2 * Math.atan2(0.01963, 0.99981), R = 89.2;
  const ladder = Array.from({ length: 13 }, (_, i) => SHARED + STEP * (i + 1)), top = (from) => Array.from({ length: 8 }, (_, i) => from + 8.6 * (i + 1));
  const arc = (slope - crest) * R, SPEC = [
    { deck: 'catwalk-low', a: [0, slope], long: 66 * slope, posts: [3, 2, 1, 0].map((k) => 66 * slope + SHARED - STEP * k), empty: 66 * slope + SHARED - STEP * 4 },
    { deck: 'catwalk-straight', a: [slope, slope], long: 165.4, posts: ladder, empty: SHARED },
    { deck: 'catwalk-straight', nth: 1, a: [slope, slope], long: 165.4, posts: ladder, empty: SHARED },
    { deck: 'catwalk-top-a', a: [slope, crest], long: arc, posts: top(SHARED), empty: null, spare: SHARED },
    { deck: 'catwalk-top-b', a: [crest, crest - (slope - crest)], long: arc, posts: top(SHARED + 8.6 * 8 - arc).slice(0, 7), empty: null, spare: SHARED + 8.6 * 8 - arc },
  ];
  const wet = drop(), ball = new THREE.SphereGeometry(1, 24, 18);

  return SPEC.map((spec, k) => {
    const line = lines.filter((l) => l.model === spec.deck)[spec.nth || 0], at = line.at, group = new THREE.Group(), rail = new THREE.Group(), curve = path(at, spec.a[0], spec.a[1], spec.long);
    const deckInk = set.paint.built.clone(), railInk = set.paint.fresh.clone();
    const put = (parent, geometry, ink) => { const m = new THREE.Mesh(geometry, ink); m.castShadow = m.receiveShadow = true; parent.add(m); };
    // Le tablier, cintré comme sur le circuit.
    const node = kit.parts.get(spec.deck).clone(true), place = new THREE.Matrix4().compose(V(at[0], at[1], at[2]), new THREE.Quaternion(at[3], at[4], at[5], at[6]), V(1, 1, 1));
    node.position.set(0, 0, 0); node.quaternion.identity(); node.scale.setScalar(1000); node.updateMatrixWorld(true);
    node.traverse((n) => {
      if (!n.isMesh) return;
      let g = n.geometry.clone().applyMatrix4(n.matrixWorld);
      if (line.bend) g = kit.rebend(THREE, g, line.bend);
      put(group, g.applyMatrix4(place), deckInk);
    });
    // Le rebord, une encoche verticale par poteau.
    const height = (s, n) => (TOP - n) / Math.cos(spec.a[0] + ((spec.a[1] - spec.a[0]) * clamp(s / spec.long)));
    const slots = [...(spec.empty === null ? [spec.spare] : [spec.empty]), ...spec.posts].filter((s) => s < spec.long - 0.4);
    const top3 = (x) => { let a = -40, b = spec.long + 40; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (curve(m, TOP).x < x) a = m; else b = m; } return (a + b) / 2; };
    const strip = (from, to, low, high) => { // une bande du rebord, entre deux distances
      const N = Math.max(1, Math.ceil((to - from) / 3)), up = [], down = [];
      for (let i = 0; i <= N; i++) { const s = from + ((to - from) * i) / N; up.push(curve(s, high)); down.push(curve(s, low)); }
      const g = new THREE.ExtrudeGeometry(new THREE.Shape([...down, ...up.reverse()].map((p) => new THREE.Vector2(p.x, p.y))), { depth: IN - OUT, bevelEnabled: false });
      put(group, g.translate(0, 0, OUT), deckInk);
    };
    strip(0, spec.long, LOW, FOOT);
    const cuts = [];
    for (const s of slots) { const p = curve(s, TOP); cuts.push([p.x - HALF, p.x + HALF, p.y - height(s, FOOT)]); }
    let left = null;
    const tooth = (a, b) => { // entre deux encoches : les flancs sont verticaux
      const pts = [], s0 = a === null ? 0 : top3(a), s1 = b === null ? spec.long : top3(b), N = Math.max(1, Math.ceil((s1 - s0) / 3));
      if (s1 - s0 < 0.05) return;
      for (let i = 0; i <= N; i++) pts.push(curve(s0 + ((s1 - s0) * i) / N, TOP));
      const foot = (x) => { let l = -40, r = spec.long + 40; for (let i = 0; i < 40; i++) { const m = (l + r) / 2; if (curve(m, FOOT).x < x) l = m; else r = m; } return Math.min(spec.long, Math.max(0, (l + r) / 2)); };
      const f0 = a === null ? 0 : foot(a), f1 = b === null ? spec.long : foot(b), M = Math.max(1, Math.ceil(Math.abs(f1 - f0) / 3));
      for (let i = 0; i <= M; i++) pts.push(curve(f1 + ((f0 - f1) * i) / M, FOOT - 0.05));
      put(group, new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, p.y))), { depth: IN - OUT, bevelEnabled: false }).translate(0, 0, OUT), deckInk);
    };
    for (const [a, b] of cuts) { tooth(left, a); left = b; }
    tooth(left, null);
    // Le garde-corps : deux lisses qui suivent le rebord, des poteaux d'aplomb.
    const first = spec.empty === null ? spec.posts[0] - 4.3 : spec.empty + STEP * (k ? 0.5 : 0.12), end = k === 4 ? spec.long : spec.posts[spec.posts.length - 1] + (k > 2 ? 4.3 : STEP / 2);
    for (const [up, tall, deep] of [[HAND, 1.7, 1.6], [KNEE, 1.15, 1]]) {
      const N = Math.ceil((end - first) / 3), A = [], B = [];
      for (let i = 0; i <= N; i++) { const s = first + ((end - first) * i) / N, p = curve(s, TOP), h = tall / 2 / Math.cos(spec.a[0] + (spec.a[1] - spec.a[0]) * clamp(s / spec.long)); A.push(new THREE.Vector2(p.x, p.y + up - h)); B.push(new THREE.Vector2(p.x, p.y + up + h)); }
      put(rail, new THREE.ExtrudeGeometry(new THREE.Shape([...A, ...B.reverse()]), { depth: deep, bevelEnabled: false }).translate(0, 0, Z - deep / 2), railInk);
    }
    const feet = spec.posts.map((s) => { const p = curve(s, TOP), h = height(s, FOOT); put(rail, new THREE.BoxGeometry(1.2, HAND + h, 1.2).translate(p.x, p.y + (HAND - h) / 2, Z), railInk); return p; });
    group.add(rail);
    world.add(group);
    const own = spec.posts.map((s, i) => [s, feet[i]]).filter(([s]) => s < spec.long - 0.4).map(([, p]) => p), beads = own.map(() => { const m = new THREE.Mesh(ball, wet); group.add(m); return m; });
    return { group, rail, deckInk, railInk, own, beads, curve, spec, cross: spec.empty === null ? null : curve(spec.empty, TOP) };
  });
}

function lift(kit) {
  const set = stage(kit, { fov: 15 }, V(270, 190, 0), 420, { models: /^(platform|foot|base|support|joint|hub|tie|bridge|lift)/, shade: 640 }), world = new THREE.Group();
  set.scene.add(world);
  // Les consoles, déjà vissées sur le côté du lift.
  const arms = set.paint.built.clone();
  for (const l of kit.legacy.steps.find((q) => q.n === 14).parts) for (const a of l.instances || [l.at]) {
    if (l.model !== 'catwalk-bracket' && !(l.model === 'screw-m2x5' && a[2] > -10)) continue;
    const o = kit.parts.get(l.model).clone(true);
    o.scale.setScalar(1000); o.position.set(a[0], a[1], a[2]); o.quaternion.set(a[3], a[4], a[5], a[6]);
    o.traverse((n) => { if (n.isMesh) { n.material = l.model === 'catwalk-bracket' ? arms : set.paint.metal; n.castShadow = n.receiveShadow = true; } });
    set.scene.add(o);
  }
  const built = set.paint.built.color, fresh = set.paint.fresh.color, sections = catwalk(kit, set, world);
  const wet = drop(), ball = new THREE.SphereGeometry(1, 24, 18);

  const falling = new THREE.Mesh(ball, wet), bottle = glueBottle(THREE), tilt = V(0.4, 1, -0.3).normalize();
  world.add(falling, bottle);
  { const z = V(0, 0, -1).addScaledVector(tilt, tilt.z).normalize(); bottle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tilt.clone().cross(z), tilt, z)); }
  // Chaque section, à plat sur la table : on la redresse de son angle moyen. Les deux droites devant, les trois cintrées derrière.
  const UPZ = V(0, 0, 1), ROW = [[20, 84], [0, 0], [34, 0], [56, 84], [56, 84]], edges = { 0: 0, 84: 0 }, TX = 60, TZ = -640; // l'écart avec la précédente, le rang
  sections.forEach((s, k) => {
    s.angle = -(s.spec.a[0] + s.spec.a[1]) / 2;
    s.rail.visible = false;
    const box = new THREE.Box3(), turn = new THREE.Matrix4().makeRotationZ(s.angle);
    for (const m of s.group.children) if (m.isMesh && !s.beads.includes(m)) box.union(new THREE.Box3().setFromBufferAttribute(m.geometry.attributes.position.clone().applyMatrix4(turn)));
    const [gap, row] = ROW[k];
    edges[row] += gap;
    s.home = V(TX + edges[row] - box.min.x, -box.min.y, TZ + row);
    s.long = box.max.x - box.min.x;
    edges[row] += box.max.x - box.min.x;
    s.mid = s.spec.long / 2;
    s.heart = s.curve(s.mid, 6);
  });
  const MID = TX + edges[0] / 2;
  const crosses = sections.map((s) => {
    if (!s.cross) return null;
    const ink = new THREE.MeshBasicMaterial({ color: 0xe0262b, transparent: true, depthTest: false }), g = new THREE.Group();
    for (const a of [Math.PI / 4, -Math.PI / 4]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 1.7), ink); m.rotation.z = a; m.renderOrder = 9; g.add(m); }
    world.add(g);
    return { g, ink };
  });

  // Le calendrier : les gouttes d'une section, le flacon s'écarte, le garde-corps descend et s'enfonce, puis la suivante.
  const drops = [], T = { rail: [], go: [] }, PACE = [0.7, 0.24, 0.14, 0.18, 0.17];
  { let t = 2.6; sections.forEach((s, k) => { s.own.forEach((p, i) => { drops.push({ k, i, t }); t += k === 1 && i < 2 ? 0.6 : PACE[k]; }); T.rail.push(t - PACE[k] + 0.65); t = T.rail[k] + (k < 2 ? 2.25 : 1.95); }); }
  const M = T.rail[4] + 2.5, HOVER = 3.4;
  T.go = [M + 7.0, M + 3.3, M + 1.5, M + 0.75, M]; // celle du haut d'abord
  T.fly = [1.3, 1.3, 1.1, 1.1, 1.1]; T.drop = [1.1, 1.7, 0.7, 0.7, 0.7];
  T.in = T.go.map((g, k) => g + T.fly[k] + T.drop[k]);
  T.wide = T.in[0] + 0.9; T.end = T.wide + 2.6;
  const LIFT = 46; // la hauteur d'où une section descend sur ses consoles
  /** La place d'une section : sur la table, puis au-dessus du lift, puis posée. */
  const state = (k, t) => {
    const s = sections[k], u = ramp(t, T.go[k], T.go[k] + T.fly[k]), v = ramp(t, T.go[k] + T.fly[k] - 0.05, T.in[k]), a = s.angle * (1 - u);
    const from = s.heart.clone().applyAxisAngle(UPZ, s.angle).add(s.home), to = s.heart.clone().add(V(0, LIFT * (1 - v), 0));
    const c = from.lerp(to, u).add(V(0, 70 * Math.sin(Math.PI * u), 0));
    return { a, at: c.sub(s.heart.clone().applyAxisAngle(UPZ, a)) };
  };
  const real = (k, p, t) => { const q = state(k, t); return p.clone().applyAxisAngle(UPZ, q.a).add(q.at); };
  const spot = (d, t) => real(d.k, sections[d.k].own[d.i], t);
  const pose = (t) => {
    const done = ramp(t, T.wide - 0.7, T.wide); // les tabliers restent gris : les poteaux noirs s'y lisent
    arms.color.copy(built).lerp(fresh, done);
    sections.forEach((s, k) => {
      const q = state(k, t), a = T.rail[k], down = 1 - ramp(t, a, a + 1.0), press = 1 - ramp(t, a + 0.9, a + 1.35);
      s.group.position.copy(q.at);
      s.group.rotation.z = q.a;
      s.rail.visible = t > a;
      s.rail.position.y = 95 * down + 5 * press;
      s.deckInk.color.copy(built).lerp(fresh, done);
      s.railInk.color.copy(fresh);
    });
    let now = 0;
    while (now < drops.length - 1 && drops[now + 1].t <= t) now++;
    const d = drops[now], n = drops[Math.min(now + 1, drops.length - 1)], from = spot(d, t), to = spot(n, t);
    const next = d.k !== n.k, travel = t < drops[0].t || n === d ? 0 : next ? ramp(t, d.t + 0.7, n.t - 0.5) : ramp(t, d.t + Math.min(0.3, (n.t - d.t) * 0.35), n.t - Math.min(0.06, (n.t - d.t) * 0.2));
    const nib = from.clone().lerp(to, travel), last = drops[drops.length - 1].t;
    const off = 1 - ramp(t, 1.7, 2.4) + ramp(t, last + 0.2, last + 0.75) + (next ? ramp(t, d.t + 0.2, d.t + 0.75) * (1 - ramp(t, n.t - 0.65, n.t - 0.12)) : 0);
    bottle.visible = off < 1;
    bottle.position.set(nib.x, nib.y + HOVER, nib.z + Z).addScaledVector(tilt, 150 * off);
    falling.visible = false;
    drops.forEach((q) => {
      const s = sections[q.k], b = s.beads[q.i], p = s.own[q.i], f = t - q.t, down = 1 - ramp(t, T.rail[q.k] + 0.9, T.rail[q.k] + 1.35), grow = 0.55 + 0.45 * ramp(f, 0.08, 0.26);
      b.visible = f > 0.08 && down > 0.02;
      b.scale.set(0.8 * grow, 0.66 * grow * (0.3 + 0.7 * down), 0.8 * grow);
      b.position.set(p.x, p.y - 0.45, Z);
      if (f > -0.1 && f <= 0.08) { const swell = ramp(f, -0.1, 0), fall = clamp(f / 0.08) ** 2; falling.visible = true; falling.scale.setScalar(0.62 * swell + 0.01); falling.position.set(nib.x, nib.y + HOVER - 0.5 - (HOVER - 0.6) * fall, nib.z + Z); }
    });
    crosses.forEach((c, k) => {
      if (!c) return;
      const start = k ? T.rail[k - 1] + 1.6 : 1.1, filled = k ? T.in[k - 1] - 0.45 : T.wide - 0.6, on = ramp(t, start, start + 0.35) - ramp(t, filled, filled + 0.35);
      c.g.visible = on > 0.01; c.ink.opacity = on; c.g.scale.setScalar(0.6 + 0.4 * on);
      c.g.position.copy(real(k, sections[k].cross, t)).add(V(0, 0.8, -29.5));
      c.g.quaternion.copy(set.camera.quaternion);
    });
    // La caméra : l'ensemble, le pied de près, la remontée avec le flacon, puis les emboîtements.
    const out = V(-0.32, 0.5, -1), all = { p: V(240, 140, -300), d: V(-0.25, 0.27, -1), far: 2480 }, whole = { p: V(268, 178, 0), d: V(-0.3, 0.2, -1), far: 1560 - 60 * ramp(t, T.wide, T.end) };
    const near = (k, s, far) => ({ p: real(k, sections[k].curve(s, 12), Math.min(t, M)).add(V(0, 0, -26)), d: out, far });
    const sect = (k) => near(k, sections[k].mid, k === 1 || k === 2 ? 560 : 330), climb = { p: nib.clone().add(V(0, 0, -26)), d: out, far: 360 }, first = (k) => drops.find((q) => q.k === k).t;
    const slot = { p: sections[2].curve(-4, 14).add(V(0, 0, -26)), d: V(-0.34, 0.42, -1), far: 310 };
    const top = { p: V(325, 296, -20), d: V(-0.3, 0.3, -1), far: 900 }, low = { p: sections[1].curve(8, 14).add(V(0, 0, -26)), d: V(-0.34, 0.36, -1), far: 430 };
    const stops = [[0, all], [0.5, all], [2.0, near(0, 26, 285)], [T.rail[0], near(0, 26, 285)], [T.rail[0] + 1.5, near(0, 26, 300)]];
    for (const k of [1, 2, 3, 4]) stops.push([first(k) - 0.1, climb], [T.rail[k] - 0.55, climb], [T.rail[k] + 0.25, sect(k)], [T.rail[k] + 1.45, sect(k)]);
    stops.push([M - 0.1, all], [M + 0.45, all], [T.in[4] - 0.35, top], [T.in[2] + 0.1, top], [T.go[1] + T.fly[1] + 0.35, slot], [T.in[1] + 0.6, slot], [T.go[0] + T.fly[0], low], [T.in[0] + 0.45, low], [T.wide + 0.5, whole], [99, whole]);
    let i = 0;
    while (stops[i + 1][0] <= t) i++;
    const [t0, a] = stops[i], [t1, b] = stops[i + 1], u = ramp(t, t0, t1), p = a.p.clone().lerp(b.p, u);
    set.look(p.clone().addScaledVector(a.d.clone().lerp(b.d, u).normalize(), a.far * (b.far / a.far) ** u), p);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: T.end, blur: 10, fps: 16, info: { T } };
}

export const LIFT = { 'glue-lift': lift };
