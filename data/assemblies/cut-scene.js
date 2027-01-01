/* Les trois boucles de la coupe (directive ::assembly) :
     measure-cut   sur la table, le mètre ruban se déroule, la spine s'aligne sur son crochet et se coupe à la bonne graduation
     cut-spine   la spine, entière, passe à côté du segment de freinage ; elle se coupe à l'entrée, et la longue partie
                 qui reste repart de la sortie
     cut-rail    les deux rails, entiers, font le tour du circuit ; leurs bouts se coupent au milieu du Track-Bridge, puis
                 se clipsent dessus
   Les pièces et la voie viennent de data/scenes/legacy.json. Même fond, mêmes lumières et mêmes teintes que
   les autres boucles (render-scene.js). Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { slicer, tape } from './tools.js';
import { gutter, along, unclip } from './rails.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };

/* ---------- Le décor : les pièces du kit autour de la coupe ---------- */

export function stage(kit, plate, centre, reach, keep) {
  const { legacy: data, parts, INK } = kit, scene = new THREE.Scene(), shade = keep.shade || 420;
  scene.background = kit.backdrop();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xa3a8b4, 1.7));
  const key = new THREE.DirectionalLight(0xffffff, 2.1), fill = new THREE.DirectionalLight(0xffffff, 0.8);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.2;
  Object.assign(key.shadow.camera, { left: -shade, right: shade, top: shade, bottom: -shade, near: 10, far: 1600 });
  scene.add(key, key.target, fill);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.ShadowMaterial({ opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const camera = new THREE.PerspectiveCamera(plate.fov, 1680 / 1050, 5, 5000);
  const look = (from, target) => {
    camera.position.copy(from);
    camera.lookAt(target);
    const eye = from.clone().sub(target).setY(0).normalize(), left = V(eye.z, 0, -eye.x);
    key.target.position.copy(target);
    key.position.copy(target).addScaledVector(eye, 240).addScaledVector(left, 220).add(V(0, 600, 0));
    fill.position.copy(from).addScaledVector(left, -200).add(V(0, 32, 0));
  };
  const plastic = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, shadowSide: THREE.DoubleSide, ...more });
  const paint = { built: plastic(INK.built), fresh: plastic(INK.fresh), rail: plastic(INK.rail, { roughness: 0.45, metalness: 0 }), metal: plastic(INK.metal, { roughness: 0.4, metalness: 0.4 }) };
  const put = (line, a) => {
    if (centre.distanceTo(V(a[0], a[1], a[2])) > reach) return;
    const proto = parts.get(line.model);
    let object;
    if (line.bend) { // un segment de lift courbé
      object = new THREE.Group();
      proto.updateMatrixWorld(true);
      const local = new THREE.Matrix4().makeScale(1000, 1000, 1000).multiply(new THREE.Matrix4().copy(proto.matrixWorld).invert());
      proto.traverse((n) => { if (n.isMesh) object.add(new THREE.Mesh(kit.rebend(THREE, n.geometry.clone().applyMatrix4(local.clone().multiply(n.matrixWorld)), line.bend), n.material)); });
    } else { object = proto.clone(true); object.scale.set(1000, 1000 * (line.sy || 1), 1000); }
    object.position.set(a[0], a[1], a[2]);
    object.quaternion.set(a[3], a[4], a[5], a[6]);
    object.traverse((n) => { if (n.isMesh) { n.userData.model = line.model; n.material = /^screw/.test(line.model) || /metal/i.test(n.material.name) ? paint.metal : keep.black && keep.black.test(line.model) ? paint.fresh : paint.built; n.castShadow = n.receiveShadow = true; } });
    scene.add(object);
  };
  for (const step of data.steps) for (const line of step.parts) {
    if (!parts.get(line.model) || !keep.models.test(line.model)) continue;
    for (const a of line.instances || [line.at]) put(line, a);
  }
  return { scene, camera, look, paint };
}

const range = (a, b, step = 4) => { const n = Math.max(2, Math.ceil((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };

/** Un tube qui suit une suite de points, redessiné à chaque image. `caps` : les deux bouts sont des coupes franches. */
export function hose(radius, material) {
  const group = new THREE.Group(), body = new THREE.Mesh(new THREE.BufferGeometry(), material), ends = [0, 1].map(() => new THREE.Mesh(new THREE.CircleGeometry(radius, 40), material));
  for (const m of [body, ...ends]) { m.castShadow = true; m.frustumCulled = false; group.add(m); }
  group.trace = (points) => {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    body.geometry.dispose();
    body.geometry = new THREE.TubeGeometry(curve, points.length * 3, radius, 32, false);
    [points[0], points[points.length - 1]].forEach((P, i) => { ends[i].position.copy(P); ends[i].quaternion.setFromUnitVectors(V(0, 0, 1), curve.getTangent(i).multiplyScalar(i ? 1 : -1)); });
  };
  return group;
}

/** La voie autour d'un point : P et n à `s` millimètres de l'indice `at`, prolongée tout droit au-delà de `end`. */
function around(track, at, end = Infinity) {
  const path = track.path, step = track.length / (path.length - 1);
  const read = (x) => { const i = Math.min(path.length - 2, Math.max(0, Math.floor(x))), f = x - i, a = path[i], b = path[i + 1], m = (k) => a[k] + (b[k] - a[k]) * f; return { P: V(m(0), m(1), m(2)), n: V(m(3), m(4), m(5)).normalize() }; };
  return (s) => {
    const q = read(at + Math.min(s, end) / step), a = read(at + (Math.min(s, end) - 0.5) / step).P, b = read(at + (Math.min(s, end) + 0.5) / step).P;
    q.t = b.sub(a).normalize();
    if (s > end) q.P.addScaledVector(q.t, s - end);
    q.b = q.t.clone().cross(q.n).normalize();
    return q;
  };
}

/* ---------- Les rails ---------- */

/** `spec.points` : un tube par ligne, coupés l'un après l'autre, puis enfoncés ensemble. */
function cutting(spec) {
  const { scene, camera, look, seat, points, side, up, over, cut, tube } = spec;
  const wait = 1.5 * (points.length - 1), T = { cut: 4.6, back: 5.5 + wait };
  T.push = T.back + 0.1; T.home = T.push + 2.1; T.away = T.home + 0.7; T.wide = T.away + 1.7; T.end = T.wide + 1.8;
  const lines = points.map((point, k) => {
    const way = point(0).k, live = gutter(tube.material, way), rest = gutter(tube.material, way), slice = slicer(scene, { side: spec.hand, up: V(0, 1, 0), eye: spec.dir, radius: tube.radius });
    scene.add(live, rest);
    // `front` : l'endroit où le rail quitte les traverses ; il file vers la coupe quand on le presse.
    const aside = (s, front) => { const q = point(s), u = unclip((s - front) / spec.free, over.up); return { P: q.P.addScaledVector(q.b, way * u.out).addScaledVector(up, u.up), n: q.n, open: u.open }; };
    return { live, rest, slice, point, aside, cutAt: T.cut + 1.5 * k };
  });
  const full = -spec.free;
  const pose = (t) => {
    const push = clamp((t - T.push) / (T.home - T.push)), front = full + (spec.free + 4) * push * push * (3 - 2 * push);
    for (const { live, rest, slice, point, aside, cutAt } of lines) {
      const done = t >= cutAt, f = Math.max(0, t - cutAt);
      live.trace(range(-spec.shown, done ? cut : over.long).map((s) => aside(s, front)));
      // La chute, un bon morceau de rail : tirée dans l'axe de la voie, elle sort du cadre.
      rest.visible = done && f < 1.2;
      if (rest.visible) {
        const u = smooth(f / 1.3), q = point(cut);
        rest.trace(range(cut + 0.25, over.long, 3).map((s) => aside(s, full)));
        rest.position.copy(q.t).multiplyScalar(spec.pull * u).addScaledVector(up, 45 * u);
      }
      slice(t - cutAt, aside(cut, full).P);
    }
    // Le circuit entier, le Track-Bridge de près, puis le circuit entier.
    const near = smooth((t - 1.5) / 1.8) - smooth((t - T.away) / (T.wide - T.away)), from = spec.wide;
    const at = from.seat.clone().lerp(seat, near), to = from.dir.clone().lerp(spec.dir, near).normalize();
    look(at.clone().addScaledVector(to, from.far * (spec.far / from.far) ** near), at);
  };
  return { scene, camera, pose, total: T.end, done: T.wide, blur: 10, fps: 20 };
}

const nearest = (track, P) => track.path.reduce((b, q, i) => { const d = V(q[0], q[1], q[2]).distanceTo(P); return d < b[0] ? [d, i] : b; }, [1e9, 0])[1];
export const find = (data, model) => { for (const s of data.steps) for (const l of s.parts) if (l.model === model) return l.at; return null; };

/** De vrais trous ronds dans les tranches du segment, [point, direction du fond] : la matière est retirée, les parois se voient et s'assombrissent vers le fond. */
function bore(scene, holes, radius, depth) {
  const v = (a) => `vec3(${a.toArray().map((x) => x.toFixed(4)).join(', ')})`;
  scene.traverse((n) => {
    if (!n.isMesh || n.userData.model !== 'brake-run') return;
    n.material = n.material.clone();
    n.material.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
${holes.map(([P, t]) => `      { vec3 bv = vAt - ${v(P)}; float ba = dot(bv, ${v(t)});
      if (ba > -3.0 && ba < ${depth.toFixed(1)} && length(bv - ba * ${v(t)}) < ${radius.toFixed(2)}) discard; }`).join('\n')}`);
    };
  });
  const shade = (g, of) => { const c = []; for (let i = 0; i < g.attributes.position.count; i++) { const k = of(i); c.push(k, k, k * 1.03); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  const wall = new THREE.CylinderGeometry(radius, radius, depth, 48, 48, true), y = wall.attributes.position;
  shade(wall, (i) => 0.02 + 0.2 * Math.exp(-(y.getY(i) + depth / 2) / 1.5));
  const paint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  for (const [P, t] of holes) {
    const tube = new THREE.Mesh(wall, paint), floor = new THREE.Mesh(shade(new THREE.CircleGeometry(radius, 48), () => 0.02), paint);
    tube.quaternion.setFromUnitVectors(V(0, 1, 0), t);
    tube.position.copy(P).addScaledVector(t, depth / 2);
    floor.quaternion.setFromUnitVectors(V(0, 0, 1), t.clone().negate());
    floor.position.copy(P).addScaledVector(t, depth);
    scene.add(tube, floor);
  }
}

function spine(kit) {
  const data = kit.legacy, track = data.track, run = find(data, 'brake-run'), step = track.length / (track.path.length - 1);
  const frame = new THREE.Matrix4().compose(V(run[0], run[1], run[2]), new THREE.Quaternion(run[3], run[4], run[5], run[6]), V(1, 1, 1));
  const [i0, i1] = [0, 203].map((x) => nearest(track, V(x, 0, 0).applyMatrix4(frame))).sort((a, b) => a - b);
  const EXIT = (i1 - i0) * step, END = (track.path.length - 1 - i0) * step; // la sortie du segment, et la fin de la spine dans le bloc du lift
  const track0 = around(track, i0);
  const point = (s) => { const q = track0(s); q.P.addScaledVector(q.n, track.spineOffset); q.side = V(-q.t.z, 0, q.t.x).normalize(); return q; };
  const q0 = point(0), q1 = point(EXIT);
  const set = stage(kit, { fov: 15 }, q1.P, 3000, { models: /^(platform|foot|base|support|joint|hub|brake-run|tie-mount|lift)/ });
  bore(set.scene, [[q0.P, q0.t], [q1.P, q1.t.clone().negate()]], 2.2, 16);

  const IN = 10, SIDE = 21, SHOWN = 1100, LONG = END - EXIT + IN - 6; // la partie coupée couvre toute la courbe finale
  const live = hose(track.spineRadius, set.paint.fresh), rest = hose(track.spineRadius, set.paint.fresh);
  set.scene.add(live, rest);
  const T = { come: 0.2, there: 1.6, cut: 4.1, back: 4.9, line: 5.9, push: 6.0, home: 7.0, slide: 8.2, slid: 10.4, set: 11.4, in: 11.5, done: 12.5, end: 15.6 };
  // À côté du segment, la tige passe devant lui ; elle rejoint les têtes de support avant l'entrée.
  const aside = (s, amp) => { const q = point(s), u = smooth((s + 150) / 150); return q.P.addScaledVector(q.side, SIDE * amp * u).add(V(0, (3 + 9 * smooth((s - EXIT + 20) / 70)) * amp * u, 0)); };
  const from = (q, a, b, h) => q.side.clone().addScaledVector(V(q.t.x, 0, q.t.z).normalize(), a).multiplyScalar(b).setY(h).normalize();
  const mid = q0.P.clone().lerp(point(EXIT + 150).P, 0.5).add(V(10, -4, 0));
  const eyes = [ // [instant, point regardé, direction de l'œil, recul]
    [0, mid, from(q0, 0.1, 1, 0.5), 1350],
    [1.9, mid, from(q0, 0.1, 1, 0.5), 1350],
    [3.3, q0.P.clone().addScaledVector(q0.t, 14).add(V(0, 3, 0)), from(q0, -0.75, 0.9, 0.46), 400],
    [7.1, q0.P.clone().addScaledVector(q0.t, 14).add(V(0, 3, 0)), from(q0, -0.75, 0.9, 0.46), 400],
    [8.4, mid, from(q0, 0.1, 1, 0.5), 1250],
    [9.6, mid, from(q0, 0.1, 1, 0.5), 1250],
    [11.0, q1.P.clone().addScaledVector(q1.t, 14).add(V(0, 3, 0)), from(q1, 0.75, 0.9, 0.46), 430],
    [12.6, q1.P.clone().addScaledVector(q1.t, 14).add(V(0, 3, 0)), from(q1, 0.75, 0.9, 0.46), 430],
    [14.2, mid, from(q0, 0.1, 1, 0.5), 1350],
    [99, mid, from(q0, 0.1, 1, 0.5), 1350],
  ];
  const slice = slicer(set.scene, { side: point(IN).side, up: V(0, 1, 0), eye: eyes[2][2], radius: track.spineRadius });
  const pose = (t) => {
    const ramp = (a, b) => smooth((t - a) / (b - a));
    const cut = t >= T.cut, come = 1 + 1.6 * (1 - ramp(T.come, T.there));
    const line = ramp(T.back, T.line), push = ramp(T.push, T.home);
    live.trace(range(-SHOWN, cut ? IN - 30 * line * (1 - push) : IN + LONG).map((s) => aside(s, cut ? 1 - line : come)));
    // L'autre partie : elle avance le long du segment jusqu'à dépasser la sortie, se pose sur les dernières têtes, puis entre.
    rest.visible = cut;
    if (cut) {
      const head = IN + 0.3 + 40 * ramp(T.back, T.line) + (EXIT + 22 - IN - 40) * ramp(T.slide, T.slid) - (22 + IN) * ramp(T.in, T.done);
      rest.trace(range(head, Math.min(END, head + LONG)).map((s) => aside(s, 1 - ramp(T.slid, T.set))));
    }
    slice(t - T.cut, aside(IN, 1));
    let k = 0;
    while (eyes[k + 1][0] <= t) k++;
    const [t0, p0, d0, r0] = eyes[k], [t1, p1, d1, r1] = eyes[k + 1], u = smooth((t - t0) / (t1 - t0));
    const seat = p0.clone().lerp(p1, u);
    set.look(seat.clone().addScaledVector(d0.clone().lerp(d1, u).normalize(), r0 * (r1 / r0) ** u), seat);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: 14.4, blur: 10, fps: 20 };
}

function rail(kit) {
  // Le Track-Bridge porte deux barrettes : les deux rails se coupent en son milieu, et leurs bouts se clipsent dessus.
  const data = kit.legacy, track = data.track, b = find(data, 'bridge-straight');
  const centre = V(9.9, 0, 0).applyQuaternion(new THREE.Quaternion(b[3], b[4], b[5], b[6])).add(V(b[0], b[1], b[2]));
  const track0 = around(track, nearest(track, centre)), q0 = track0(0);
  const set = stage(kit, { fov: 15 }, centre, 3000, { models: /^(platform|foot|base|support|joint|hub|tie|bridge|brake-run|lift)/, black: /^bridge/, shade: 780 });
  const half = track.gauge / 2, on = (k) => (s) => { const q = track0(s); q.P.addScaledVector(q.b, k * half); q.k = k; return q; };
  // Ce qui est déjà posé : du milieu du Track-Bridge, par le bloc et le lift, tout le tour jusqu'à FREE millimètres de lui.
  const FREE = 180, i0 = nearest(track, centre), step = track.length / (track.path.length - 1);
  const lap = [...track.path.slice(i0 + 1, -1), ...track.lift.slice(0, -1), ...track.path.slice(0, Math.round(i0 - FREE / step) + 1)].filter((q, i, list) => i % 3 === 0 || i === list.length - 1);
  for (const k of [-1, 1]) {
    const laid = gutter(set.paint.rail, k), q = on(k)(0.2);
    laid.trace([{ P: q.P, n: q.n }, ...along(lap, k)]);
    set.scene.add(laid);
  }
  spineLine(set, track);
  const near = AZ.near, side = q0.b.clone().multiplyScalar(near).setY(0).normalize(), ahead = V(q0.t.x, 0, q0.t.z).normalize();
  const seat = centre.clone().add(V(0, 5, 0));
  const dir = side.clone().addScaledVector(ahead, AZ.ahead).setY(AZ.up).normalize();
  const wide = { seat: V(...AZ.wide.seat), dir: side.clone().addScaledVector(ahead, AZ.wide.ahead).setY(AZ.wide.up).normalize(), far: AZ.wide.far };
  return cutting({ ...set, seat, dir, far: AZ.far, wide, points: [on(-near), on(near)], side, up: q0.n.clone(), over: { up: 15, long: 110 }, cut: -0.1, pull: 330, hand: side, free: 130, shown: FREE, tube: { radius: track.railRadius, material: set.paint.rail } });
}
const AZ = { near: 1, ahead: 0.45, up: 0.75, far: 330, wide: { seat: [330, 90, 0], ahead: 0.35, up: 0.62, far: 3150 } }; // d'où l'on regarde le Track-Bridge
function spineLine(set, track) {
  const tube = hose(track.spineRadius, set.paint.fresh);
  tube.trace(track.path.map((_, i) => i).filter((i) => i % 3 === 0 || i === track.path.length - 1).map((i) => { const q = track.path[i]; return V(q[0], q[1], q[2]).addScaledVector(V(q[3], q[4], q[5]).normalize(), track.spineOffset); }));
  set.scene.add(tube);
}

/* ---------- Mesurer ---------- */

function measure(kit) {
  const set = stage(kit, { fov: 15 }, V(-130, 0, 0), 0, { models: /^$/, shade: 480 }), R = kit.legacy.track.spineRadius, CUT_AT = -200, OUT = 262, LONG = 900, Z = 18.5;
  const ruler = tape(300), piece = hose(R, set.paint.fresh), rest = hose(R, set.paint.fresh), line = (a, b) => range(a, b).map((x) => V(x, R, Z));
  set.scene.add(ruler, piece, rest);
  const T = { open: 0.4, opened: 1.9, come: 2.0, there: 3.2, cut: 5.5, part: 6.3, parted: 7.5, shut: 7.9, closed: 9.0, end: 10.6 };
  const close = V(-0.2, 1.25, 0.8).normalize(), wide = V(-0.12, 0.8, 1).normalize(), slice = slicer(set.scene, { side: V(0, 0, 1), up: V(0, 1, 0), eye: close, radius: R, lean: 0.5 });
  const pose = (t) => {
    const ramp = (a, b) => smooth((t - a) / (b - a));
    const open = 40 + (OUT - 40) * ramp(T.open, T.opened), shut = ramp(T.shut, T.closed), out = open - (OUT - 40) * shut;
    ruler.reel(out);
    ruler.position.set(-27 - open, 28, 0); // le crochet reste en place pendant que le boîtier recule, puis le ruban rentre
    const wait = -330 * (1 - ramp(T.come, T.there)), cut = t >= T.cut;
    piece.trace(line(cut ? CUT_AT + 0.15 : wait - LONG, wait));
    rest.visible = cut;
    if (cut) { const x = -460 * ramp(T.part, T.parted); rest.trace(line(x - LONG + CUT_AT, x + CUT_AT - 0.15)); }
    slice(t - T.cut, V(CUT_AT, R, Z));
    const near = ramp(T.there - 0.2, T.there + 1) - ramp(T.part, T.parted), at = V(-150, 12, 6).lerp(V(CUT_AT + 6, 4, 16), near);
    set.look(at.clone().addScaledVector(wide.clone().lerp(close, near).normalize(), 1030 * (440 / 1030) ** near), at);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: 7.6, blur: 10, fps: 20 };
}

export const CUT = { 'cut-spine': spine, 'cut-rail': rail, 'measure-cut': measure };
