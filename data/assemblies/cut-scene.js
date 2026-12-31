/* Les deux boucles de la coupe (directive ::assembly) :
     cut-spine   la spine passe à côté du segment de freinage, se coupe à la longueur, puis entre dans son logement
     cut-rail    les deux rails arrivent au-dessus du Track-Bridge, se coupent en son milieu, puis se clipsent dessus
   Les pièces et la voie viennent de data/scenes/legacy.json. Même fond, mêmes lumières et mêmes teintes que
   les autres boucles (render-scene.js). Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };

/** Une lame de rasoir à dos, le milieu du tranchant à l'origine, la face vers +z : 39 sur 19 millimètres. */
function razorBlade(THREE) {
  const steel = new THREE.MeshStandardMaterial({ color: 0xd2d5db, roughness: 0.34, metalness: 0.2 }), back = new THREE.MeshStandardMaterial({ color: 0x8d9199, roughness: 0.4, metalness: 0.35 }), ground = new THREE.MeshStandardMaterial({ color: 0xf6f7f9, roughness: 0.2, metalness: 0.2 });
  const group = new THREE.Group(), add = (geometry, material, z) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.z = z; mesh.castShadow = true; group.add(mesh); };
  const W = 19.5, H = 19, body = new THREE.Shape(), slot = new THREE.Path();
  body.moveTo(-W, 1.8).lineTo(W, 1.8).lineTo(W, 9.2);
  body.absarc(W, 11, 1.8, -Math.PI / 2, Math.PI / 2, true);
  body.lineTo(W, H).lineTo(-W, H).lineTo(-W, 12.8);
  body.absarc(-W, 11, 1.8, Math.PI / 2, -Math.PI / 2, true);
  body.closePath();
  slot.absarc(0, 11.6, 1.5, 0, Math.PI, false);
  slot.absarc(0, 8.4, 1.5, Math.PI, Math.PI * 2, false);
  slot.closePath();
  body.holes.push(slot);
  add(new THREE.ExtrudeGeometry(body, { depth: 0.6, bevelEnabled: false, curveSegments: 20 }), steel, -0.3);
  // Le tranchant : la lame s'amincit sur ses deux derniers millimètres.
  const wedge = new THREE.Shape([new THREE.Vector2(-0.3, 1.8), new THREE.Vector2(0, 0), new THREE.Vector2(0.3, 1.8)]);
  const edge = new THREE.ExtrudeGeometry(wedge, { depth: 2 * W, bevelEnabled: false });
  edge.rotateY(Math.PI / 2).translate(-W, 0, 0);
  add(edge, ground, 0);
  const spine = new THREE.Shape([new THREE.Vector2(-W, 14.6), new THREE.Vector2(W, 14.6), new THREE.Vector2(W, H + 0.5), new THREE.Vector2(-W, H + 0.5)]);
  add(new THREE.ExtrudeGeometry(spine, { depth: 1.5, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 2 }), back, -0.75);
  return group;
}

/* ---------- Le décor : les pièces du kit autour de la coupe ---------- */

function stage(kit, plate, centre, reach, keep) {
  const { legacy: data, parts, INK } = kit, scene = new THREE.Scene();
  scene.background = kit.backdrop();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xa3a8b4, 1.7));
  const key = new THREE.DirectionalLight(0xffffff, 2.1), fill = new THREE.DirectionalLight(0xffffff, 0.8);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.2;
  Object.assign(key.shadow.camera, { left: -230, right: 230, top: 230, bottom: -230, near: 10, far: 1600 });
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
    const object = parts.get(line.model).clone(true);
    object.scale.set(1000, 1000 * (line.sy || 1), 1000);
    object.position.set(a[0], a[1], a[2]);
    object.quaternion.set(a[3], a[4], a[5], a[6]);
    object.traverse((n) => { if (n.isMesh) { n.userData.model = line.model; n.material = /^screw/.test(line.model) || /metal/i.test(n.material.name) ? paint.metal : keep.black && keep.black.test(line.model) ? paint.fresh : paint.built; n.castShadow = n.receiveShadow = true; } });
    scene.add(object);
  };
  for (const step of data.steps) for (const line of step.parts) {
    if (!parts.get(line.model) || line.bend || !keep.models.test(line.model)) continue;
    for (const a of line.instances || [line.at]) put(line, a);
  }
  return { scene, camera, look, paint };
}

/** Un tube qui suit une suite de points, redessiné à chaque image. `caps` : les deux bouts sont des coupes franches. */
function hose(radius, material) {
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

/* ---------- Le geste, le même pour les deux ---------- */

/** `spec.points` : un tube par ligne, coupés l'un après l'autre, puis enfoncés ensemble. */
function cutting(spec) {
  const { scene, camera, look, seat, points, side, up, over, cut, pull, tube, blade: size } = spec;
  const wait = 1.5 * (points.length - 1), T = { come: 0.3, there: 1.3, cut: 2.5, back: 3.2 + wait, line: 4.4 + wait, push: 4.6 + wait, home: 5.9 + wait, end: 7.5 + wait };
  if (!pull) { T.line = T.back; T.push = T.back + 0.1; T.home = T.push + 1.3; T.end = T.home + 1.8; }
  const range = (a, b, step = 4) => { const n = Math.max(2, Math.ceil((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
  const lines = points.map((point, k) => {
    const live = hose(tube.radius, tube.material), rest = hose(tube.radius, tube.material), knife = razorBlade(THREE);
    knife.scale.setScalar(size);
    scene.add(live, rest, knife);
    const aside = (s, amp) => { const u = smooth((s + spec.free) / spec.free); return point(s).P.addScaledVector(side, amp.side * u).addScaledVector(up, amp.up * u); };
    return { live, rest, knife, point, aside, cutAt: T.cut + 1.5 * k };
  });
  const full = { side: over.side, up: over.up }, high = 34;
  const pose = (t) => {
    const come = smooth((t - T.come) / (T.there - T.come)), line = pull ? smooth((t - T.back) / (T.line - T.back)) : 0, push = smooth((t - T.push) / (T.home - T.push));
    const amp = pull ? { side: over.side * (1 - line), up: over.up * (1 - line) } : { side: over.side * (1 - push), up: over.up * (1 - push) };
    for (const { live, rest, knife, point, aside, cutAt } of lines) {
      const done = t >= cutAt, f = Math.max(0, t - cutAt);
      live.trace(range(-spec.shown, done ? cut - pull * line * (1 - push) : over.long - 26 * (1 - come)).map((s) => aside(s, amp)));
      // La chute : elle s'écarte, tombe devant la pièce, puis sort du cadre.
      rest.visible = done && f < 1.1;
      if (rest.visible) {
        rest.trace(range(cut + 0.25, over.long, 3).map((s) => aside(s, full)));
        const mid = aside((cut + over.long) / 2, full), spin = new THREE.Quaternion().setFromAxisAngle(side, -1.7 * f * f - 0.25 * f);
        rest.quaternion.copy(spin);
        rest.position.copy(mid).sub(mid.clone().applyQuaternion(spin)).add(V(0, spec.toss * f - 170 * f * f, 0)).addScaledVector(side, spec.throw * f);
      }
      // La lame descend droit sur le tube, le traverse, et remonte.
      const q = point(cut), y = up.clone().addScaledVector(q.t, -up.dot(q.t)).normalize(), x = y.clone().cross(q.t).normalize();
      const lift = high * (1 - smooth((t - cutAt + 0.9) / 1.02)) + 3 * high * smooth((t - cutAt - 0.4) / 0.8) + 2.4 * high * (1 - smooth((t - cutAt + 1.65) / 0.75));
      knife.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, q.t));
      knife.position.copy(aside(cut, full)).addScaledVector(y, lift - tube.radius - 1.2);
      if (spec.offset) knife.position.addScaledVector(q.b, spec.offset(point));
      knife.visible = t > cutAt - 1.65 && t < cutAt + 1.2;
    }
    look(spec.eye, seat);
  };
  return { scene, camera, pose, total: T.end, done: T.home, blur: 10, fps: 20 };
}

const nearest = (track, P) => track.path.reduce((b, q, i) => { const d = V(q[0], q[1], q[2]).distanceTo(P); return d < b[0] ? [d, i] : b; }, [1e9, 0])[1];
const find = (data, model) => { for (const s of data.steps) for (const l of s.parts) if (l.model === model) return l.at; return null; };

/** Un vrai trou rond dans la tranche du segment : la matière est retirée, les parois se voient et s'assombrissent vers le fond. */
function bore(scene, P, t, radius, depth) {
  const v = (a) => `vec3(${a.toArray().map((x) => x.toFixed(4)).join(', ')})`;
  scene.traverse((n) => {
    if (!n.isMesh || n.userData.model !== 'brake-run') return;
    n.material = n.material.clone();
    n.material.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      vec3 bv = vAt - ${v(P)}; float ba = dot(bv, ${v(t)});
      if (ba > -3.0 && ba < ${depth.toFixed(1)} && length(bv - ba * ${v(t)}) < ${radius.toFixed(2)}) discard;`);
    };
  });
  const shade = (g, of) => { const c = []; for (let i = 0; i < g.attributes.position.count; i++) { const k = of(i); c.push(k, k, k * 1.03); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  const wall = new THREE.CylinderGeometry(radius, radius, depth, 48, 48, true), y = wall.attributes.position;
  shade(wall, (i) => 0.02 + 0.2 * Math.exp(-(y.getY(i) + depth / 2) / 1.5));
  const paint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const tube = new THREE.Mesh(wall, paint), floor = new THREE.Mesh(shade(new THREE.CircleGeometry(radius, 48), () => 0.02), paint);
  tube.quaternion.setFromUnitVectors(V(0, 1, 0), t);
  tube.position.copy(P).addScaledVector(t, depth / 2);
  floor.quaternion.setFromUnitVectors(V(0, 0, 1), t.clone().negate());
  floor.position.copy(P).addScaledVector(t, depth);
  scene.add(tube, floor);
}

function spine(kit) {
  const data = kit.legacy, track = data.track, plate = { fov: 15 }, run = find(data, 'brake-run');
  const frame = new THREE.Matrix4().compose(V(run[0], run[1], run[2]), new THREE.Quaternion(run[3], run[4], run[5], run[6]), V(1, 1, 1));
  const face = [0, 203].map((x) => V(x, 0, 0).applyMatrix4(frame)), first = nearest(track, face[0]) < nearest(track, face[1]) ? face[0] : face[1];
  const track0 = around(track, nearest(track, first), 0);
  const point = (s) => { const q = track0(s); q.P.addScaledVector(q.n, track.spineOffset); return q; };
  const q0 = point(0), set = stage(kit, plate, q0.P, 330, { models: /^(platform|foot|base|support|joint|hub|brake-run|tie-mount)/ });
  const target = q0.P.clone().addScaledVector(q0.t, 4).add(V(0, 3, 0)), side = V(-q0.t.z, 0, q0.t.x).normalize();
  bore(set.scene, q0.P, q0.t, 2.2, 16);
  const eye = target.clone().addScaledVector(side.clone().multiplyScalar(1).addScaledVector(V(q0.t.x, 0, q0.t.z).normalize(), -0.85).setY(0.42).normalize(), 315);
  return cutting({ ...set, seat: target, eye, points: [point], side, toss: 0, throw: 60, up: V(0, 1, 0), over: { side: 21, up: 3, long: 34 }, cut: 10, pull: 30, free: 130, shown: 190, blade: 0.62, tube: { radius: track.spineRadius, material: set.paint.fresh } });
}

function rail(kit) {
  // Le Track-Bridge porte deux barrettes : les deux rails se coupent en son milieu, et leurs bouts se clipsent dessus.
  const data = kit.legacy, track = data.track, b = find(data, 'bridge-straight');
  const centre = V(9.9, 0, 0).applyQuaternion(new THREE.Quaternion(b[3], b[4], b[5], b[6])).add(V(b[0], b[1], b[2]));
  const track0 = around(track, nearest(track, centre)), q0 = track0(0);
  const set = stage(kit, { fov: 15 }, centre, 260, { models: /^(platform|foot|base|support|joint|hub|tie|bridge|lift-unit)/, black: /^bridge/ });
  const half = track.gauge / 2, on = (k) => (s) => { const q = track0(s); q.P.addScaledVector(q.b, k * half); q.k = k; return q; };
  for (const k of [-1, 1]) {
    const laid = hose(track.railRadius, set.paint.rail);
    laid.trace(Array.from({ length: 50 }, (_, i) => on(k)(0.2 + i * 4).P));
    set.scene.add(laid);
  }
  spineLine(set, track, track0);
  const near = AZ.near, side = q0.b.clone().multiplyScalar(near).setY(0).normalize(), ahead = V(q0.t.x, 0, q0.t.z).normalize();
  const seat = centre.clone().add(V(0, 5, 0));
  const eye = seat.clone().addScaledVector(side.clone().addScaledVector(ahead, AZ.ahead).setY(AZ.up).normalize(), AZ.far);
  return cutting({ ...set, seat, eye, points: [on(-near), on(near)], side, up: q0.n.clone(), over: { side: 0, up: 15, long: 26 }, cut: -0.1, pull: 0, toss: 55, throw: 75, offset: (point) => point(0).k * 5, free: 110, shown: 180, blade: 0.5, tube: { radius: track.railRadius, material: set.paint.rail } });
}
const AZ = { near: 1, ahead: 0.45, up: 0.75, far: 330 }; // d'où l'on regarde le Track-Bridge
function spineLine(set, track, point) {
  const tube = hose(track.spineRadius, set.paint.fresh);
  tube.trace(Array.from({ length: 90 }, (_, i) => { const q = point(-180 + i * 4); return q.P.addScaledVector(q.n, track.spineOffset); }));
  set.scene.add(tube);
}

export const CUT = { 'cut-spine': spine, 'cut-rail': rail };
