/* La boucle du réglage du frein (directive ::assembly) :
     brake-set   barre basse, le train passe ; une clé Allen serre les deux vis, la barre monte ; le train suivant s'arrête
   Les pièces, la voie et le train viennent de data/scenes/legacy.json. La barre bombée et les deux vis de réglage,
   absentes du modèle du segment, sont dessinées ici d'après les images officielles de l'extension. Cotes en millimètres,
   dans le repère du segment : x le long de la voie (le train va vers les x décroissants), z > 0 le côté des vis. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage, hose, find } from './cut-scene.js';
import { allenKey } from './chain-scene.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };
const ramp = (t, a, b) => smooth((t - a) / (b - a));

const FLOOR = -2.2, FROM = 16, TO = 187; // le fond du canal, et les deux bouts de la barre
const SCREWS = [[50.6, 0], [145, Math.PI]]; // la place de chaque vis, et le côté vers lequel pointe la clé
const SCREW_Y = -11.2, FACE = 5;

/** La barre : un profil rainuré, balayé le long du segment. `set(a, b)` : la hauteur de son dessus au droit des deux vis. */
function bar(material) {
  const w = 1.7, top = [[-w, -2.6], [-w, -0.25], [-w + 0.25, 0], [-0.75, 0], [-0.75, -0.35], [-0.4, -0.35], [-0.4, 0], [0.4, 0], [0.4, -0.35], [0.75, -0.35], [0.75, 0], [w - 0.25, 0], [w, -0.25], [w, -2.6]];
  const N = 140, rows = top.length - 1, position = new Float32Array(rows * 2 * (N + 1) * 3), index = [];
  for (let e = 0; e < rows; e++) for (let i = 0; i < N; i++) { const a = e * 2 * (N + 1) + i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.set = (a, b) => {
    let o = 0;
    for (let e = 0; e < rows; e++) for (let i = 0; i <= N; i++) {
      const x = FROM + ((TO - FROM) * i) / N, k = clamp((x - SCREWS[0][0]) / (SCREWS[1][0] - SCREWS[0][0]));
      const edge = Math.min(x - FROM, TO - x) / 30, arch = edge < 1 ? Math.sin((edge * Math.PI) / 2) : 1; // les bouts plongent dans leur fente
      const y = FLOOR - 0.5 + (a + (b - a) * k - FLOOR + 0.5) * arch;
      for (const q of [top[e], top[e + 1]]) { position[o++] = x; position[o++] = y + q[1]; position[o++] = q[0]; }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  return mesh;
}

/** Une vis noyée dans son bossage : l'anneau de la tête, et le fond de son six pans creux. L'axe sort vers +z. */
function screw(metal, dark) {
  const group = new THREE.Group(), ring = new THREE.Shape(), hex = new THREE.Path();
  ring.absarc(0, 0, 2.15, 0, Math.PI * 2, false);
  for (let i = 0; i < 6; i++) hex[i ? 'lineTo' : 'moveTo'](1.55 * Math.cos((-i * Math.PI) / 3), 1.55 * Math.sin((-i * Math.PI) / 3));
  hex.closePath();
  ring.holes.push(hex);
  const head = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.45, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 2, curveSegments: 40 }), metal), floor = new THREE.Mesh(new THREE.CircleGeometry(1.9, 32), dark);
  floor.position.z = 0.06;
  head.castShadow = true;
  group.add(head, floor);
  return group;
}

function brake(kit) {
  const data = kit.legacy, track = data.track, at = find(data, 'brake-run');
  const seat = new THREE.Matrix4().compose(V(at[0], at[1], at[2]), new THREE.Quaternion(at[3], at[4], at[5], at[6]), V(1, 1, 1));
  const here = (x, y, z) => V(x, y, z).applyMatrix4(seat), along = (x, y, z) => V(x, y, z).transformDirection(seat);
  const set = stage(kit, { fov: 15 }, here(101, 0, 0), 330, { models: /^(platform|foot|base|support|joint|hub|tie|bridge|brake-run|lift-unit)/ });
  set.scene.traverse((n) => { if (n.isMesh && n.userData.model === 'brake-run' && n.geometry.attributes.position.count === 28) n.visible = false; }); // la barre simplifiée du modèle

  const local = new THREE.Group();
  local.applyMatrix4(seat);
  set.scene.add(local);
  const dark = new THREE.MeshBasicMaterial({ color: 0x2a2c31 }), rod = bar(set.paint.fresh.clone());
  rod.material.side = THREE.DoubleSide;
  local.add(rod);
  for (const x of [FROM - 2, TO - 5]) { // les deux fentes où plongent ses bouts
    const slot = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.9), dark);
    slot.rotation.x = -Math.PI / 2;
    slot.position.set(x + 3.5, FLOOR + 0.03, 0);
    local.add(slot);
  }
  const bright = new THREE.MeshStandardMaterial({ color: 0xc9ccd2, roughness: 0.32, metalness: 0.45 });
  const heads = SCREWS.map(([x]) => { const s = screw(bright, dark); s.position.set(x, SCREW_Y, FACE); local.add(s); return s; });
  const key = allenKey(new THREE.MeshStandardMaterial({ color: kit.INK.fresh, roughness: 0.4, metalness: 0.3 }));
  local.add(key);

  // Les deux rails, tout le tour.
  const lap = [...track.lift.slice(0, -1), ...track.path].filter((q, i, l) => i % 3 === 0 || i === l.length - 1), P = lap.map((q) => V(q[0], q[1], q[2]));
  for (const k of [-1, 1]) {
    const rail = hose(track.railRadius, set.paint.rail);
    rail.trace(P.map((p, i) => p.clone().addScaledVector(P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize().cross(V(lap[i][3], lap[i][4], lap[i][5])).normalize(), (k * track.gauge) / 2)));
    set.scene.add(rail);
  }

  // Le train de la page du train.
  const line = kit.course(THREE, track), [enter, leave] = line.gap, tones = {}, m = new THREE.Matrix4();
  for (const [name, t] of Object.entries(data.train.tones)) tones[name] = new THREE.MeshStandardMaterial({ color: t.color, roughness: t.metal ? 0.38 : t.roughness + 0.1, metalness: t.metal ? 0.5 : 0 });
  let belly = Infinity;
  const cars = data.train.parts.map((part) => {
    const geometry = kit.train(part.key), mesh = new THREE.InstancedMesh(geometry, tones[part.tone], part.instances.length);
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    set.scene.add(mesh);
    const seats = part.instances.map((a) => new THREE.Matrix4().compose(V(a[0], a[1], a[2]), new THREE.Quaternion(a[3], a[4], a[5], a[6]), V(1, 1, 1)));
    const p = geometry.attributes.position, q = V();
    for (const s of seats) for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).applyMatrix4(s); if (Math.abs(q.y) < 1.6) belly = Math.min(belly, q.z); }
    return { mesh, of: part.of, seats };
  });
  const place = (s) => {
    const frames = line.poses(s, data.train);
    for (const { mesh, of, seats } of cars) { seats.forEach((seat1, i) => mesh.setMatrixAt(i, m.multiplyMatrices(frames[of[i]], seat1))); mesh.instanceMatrix.needsUpdate = true; }
  };

  const LOW = FLOOR + 0.1, HIGH = belly; // au ras du canal, puis au contact du dessous du train
  const T = { out: 2.6, near: 4.0, first: 4.1, second: 7.5, wide: 11.0, back: 12.3, stop: 14.7, end: 16.6 }, STROKE = 0.62, STROKES = 2, HAND = 0.45;
  // Un coup de clé, puis un retour hors de la vis, puis un autre : [tour de la vis, angle de la clé, écart à la vis].
  const turning = (t, from, side) => {
    const u = t - from, a = side ? -0.85 : 0.45, one = STROKE + HAND;
    const come = 1 - ramp(u, 0, 0.65), v = u - 0.7, n = Math.min(STROKES - 1, Math.max(0, Math.floor(v / one))), w = v - n * one;
    const stroke = clamp(w / STROKE), eased = stroke * stroke * (3 - 2 * stroke), last = n === STROKES - 1, back = last ? 0 : ramp(w, STROKE, one);
    const angle = side ? Math.PI - a - 1.3 * (eased - back) : a - 1.3 * (eased - back);
    const leaving = last ? ramp(w, STROKE + 0.1, STROKE + 0.7) : 0, lift = last ? 0 : Math.sin(Math.PI * clamp((w - STROKE) / HAND)) * 6;
    return { done: v < 0 ? 0 : (n + eased) / STROKES, angle, off: come * 60 + leaving * 60 + lift, shown: u > 0 && leaving < 1 };
  };
  const wide = { seat: here(98, 2, 0), dir: along(0.3, 0.9, 1), far: 1000 }, spots = SCREWS.map(([x, a]) => ({ seat: here(x + (a ? -10 : 10), -6, 4), dir: along(a ? 0.75 : -0.75, 0.8, 1), far: 350 }));
  const pose = (t) => {
    const A = turning(t, T.first, 0), B = turning(t, T.second, 1);
    rod.set(LOW + (HIGH - LOW) * A.done, LOW + (HIGH - LOW) * B.done);
    heads[0].rotation.z = -1.3 * STROKES * A.done;
    heads[1].rotation.z = -1.3 * STROKES * B.done;
    const now = B.shown ? [B, 1] : [A, 0];
    key.visible = now[0].shown;
    if (key.visible) {
      const { angle, off } = now[0], x = V(Math.cos(angle), Math.sin(angle), 0), y = V(0, 0, -1);
      key.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
      key.position.set(SCREWS[now[1]][0], SCREW_Y, FACE + 0.1 + off);
    }
    // Barre basse, le train file ; barre haute, il ralentit et s'arrête sur le segment.
    if (t < T.back - 0.4) place(enter - 330 + 960 * clamp(t / T.out));
    else { const u = clamp((t - T.back + 0.4) / (T.stop - T.back + 0.4)); place(enter - 330 + (330 + leave - enter - 22) * (1 - (1 - u) ** 2.2)); }
    const stops = [[0, wide], [T.out - 0.3, wide], [T.near, spots[0]], [T.second - 0.55, spots[0]], [T.second + 0.45, spots[1]], [T.wide, spots[1]], [T.back, wide], [99, wide]];
    let k = 0;
    while (stops[k + 1][0] <= t) k++;
    const [t0, a] = stops[k], [t1, b] = stops[k + 1], u = ramp(t, t0, t1), target = a.seat.clone().lerp(b.seat, u);
    set.look(target.clone().addScaledVector(a.dir.clone().lerp(b.dir, u).normalize(), a.far * (b.far / a.far) ** u), target);
  };
  return { scene: set.scene, camera: set.camera, pose, total: T.end, done: T.end, blur: 10, fps: 20 };
}

export const BRAKE = { 'brake-set': brake };
