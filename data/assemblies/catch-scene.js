/* La boucle du train pris par la chaîne (directive ::assembly) :
     chain-catch   le train s'engage sur la pente et ralentit ; un crochet le rattrape, vient contre le taquet, et l'emmène
   Le taquet manque au modèle du train. Il est redessiné d'après les photos du train retourné (legacy-python-coach, photos 9
   et 11) : un petit bloc en relief au milieu du châssis, entre les roues, juste derrière le trou carré de la base. Sa hauteur
   suit celle du crochet, dont le dessus dépasse de 0,9 mm le plan des rails. Le lift, le rail et les roues de notre côté
   deviennent transparents pour laisser voir le contact. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { body, clip, merge } from './chain-scene.js';
import { offset } from '/js/scene.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };

const SPEED = 46, HIT = 6.2, SPOT = 232, TAB = { back: -1.7, front: 0.3, half: 1.45, low: -0.75, high: 1.7 }, FACE = 4.62, T = { near: 2.4, close: 4.6, away: 9.4, wide: 11.6, end: 14 };

function grab(kit) {
  const data = kit.legacy, track = data.track, train = data.train, set = stage(kit, { fov: 15 }, V(0, 0, 0), 5000, { models: /^(lift|platform|foot|base|support|joint|hub)/, shade: 420 });
  const { scene, camera, look } = set, black = new THREE.Color(kit.INK.fresh), grey = new THREE.Color(kit.INK.built), pale = new THREE.Color(kit.INK.chain);
  const see = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, transparent: true, shadowSide: THREE.DoubleSide, ...more });
  const ghost = see(kit.INK.built);
  scene.traverse((n) => { if (n.isMesh && /^lift/.test(n.userData.model || '')) n.material = ghost; });
  // Les deux rails, le nôtre à part.
  const thin = (path) => path.filter((q, i) => i % 2 === 0 || i === path.length - 1), loop = thin(track.path.slice(-220)).concat(thin(track.lift));
  const rails = [-1, 1].map((side) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(offset(THREE, loop, (side * track.gauge) / 2, 0, false), false, 'centripetal'), loop.length * 2, track.railRadius, 14, false), see(kit.INK.rail, { roughness: 0.45, metalness: 0 }));
    m.castShadow = true;
    scene.add(m);
    return m;
  });
  const near = rails[0].material; // la caméra est du côté des z négatifs

  // La chaîne : les places des maillons du kit, avec le maillon détaillé.
  const parts = data.steps.flatMap((s) => s.parts), of = (model) => parts.find((l) => l.model === model).instances, dogs = of('chain-link-dog'), flats = of('chain-link'), used = [0, 0], N = data.chain.links;
  const rest = Array.from({ length: N }, (_, i) => { const k = i % 5 ? 1 : 0, a = [dogs, flats][k][used[k]++]; return { x: a[0], y: a[1], turn: 2 * Math.atan2(a[5], a[6]) }; });
  const shape = [merge([...body(true), clip()]), merge([...body(false), clip()])], one = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.05, shadowSide: THREE.DoubleSide });
  const mesh = shape.map((g, k) => { const m = new THREE.InstancedMesh(g, one, k ? N - N / 5 : N / 5); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; });
  const link = (i, gone) => { // la place du maillon i quand la chaîne a avancé de `gone` maillons
    const w = Math.floor(gone), f = gone - w, a = rest[(((i + w) % N) + N) % N], b = rest[(((i + w + 1) % N) + N) % N], d = b.turn - a.turn, l = d - 2 * Math.PI * Math.round(d / (2 * Math.PI));
    return { P: V(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 0), turn: a.turn + l * f };
  };
  const face = (i, gone) => { const q = link(i, gone); return q.P.add(V(FACE, 3.4, 0).applyAxisAngle(V(0, 0, 1), q.turn)); };

  // Le train et ses taquets.
  const paint = {}, tone = (name, side) => (paint[name + side] ||= Object.assign(see(train.tones[name].color, { roughness: train.tones[name].metal ? 0.34 : train.tones[name].roughness + 0.1, metalness: train.tones[name].metal ? 0.45 : 0 }), { userData: { side, dark: /noir|grenu|timon/.test(name) } }));
  const cars = train.vehicles.map(() => { const g = new THREE.Group(); g.matrixAutoUpdate = false; scene.add(g); return g; });
  for (const p of train.parts) p.instances.forEach((a, i) => {
    const g = kit.train(p.key);
    if (!g.boundingBox) g.computeBoundingBox();
    const y = a[1] + (g.boundingBox.min.y + g.boundingBox.max.y) / 2, wheel = /^(roue|coquille|vis_coquille|bague)/.test(p.key) && p.of[i] === 1 && y > 2;
    const m = new THREE.Mesh(g, tone(p.tone, wheel ? 'near' : p.of[i] === 1 ? 'one' : ''));
    m.position.set(a[0], a[1], a[2]);
    m.quaternion.set(a[3], a[4], a[5], a[6]);
    if (a.length > 7) m.scale.set(a[7], a[8], a[9]);
    m.castShadow = true;
    cars[p.of[i]].add(m);
  });
  const side = new THREE.Shape([[TAB.back, TAB.high], [TAB.back, TAB.low], [TAB.front - 0.5, TAB.low], [TAB.front, TAB.low + 0.5], [TAB.front, TAB.high]].map(([x, y]) => new THREE.Vector2(x, y)));
  const tab = new THREE.ExtrudeGeometry(side, { depth: 2 * TAB.half - 0.2, bevelEnabled: true, bevelSize: 0.1, bevelOffset: -0.1, bevelThickness: 0.1, bevelSegments: 2 }).rotateX(Math.PI / 2).translate(0, TAB.half - 0.1, 0);
  for (const g of cars.slice(1)) { const m = new THREE.Mesh(tab, new THREE.MeshStandardMaterial({ color: kit.INK.fresh, roughness: 0.45, shadowSide: THREE.DoubleSide })); m.castShadow = true; g.add(m); }

  const line = kit.course(THREE, track), back = V(TAB.back, 0, 0);
  const touch = (s) => { const m = line.poses(s, train)[1]; return { P: back.clone().applyMatrix4(m), x: V().setFromMatrixColumn(m, 0) }; };
  // Le crochet qui prend le train : le plus proche derrière le taquet à l'instant du contact.
  const home = touch(SPOT);
  let hook = 0, begin = 0, best = 1e9;
  for (let i = 0; i < N; i += 5) { const d = face(i, 0).distanceTo(home.P); if (d < best && link(i, 0).turn > 0 && face(i, 0).y < home.P.y + 40) { best = d; hook = i; } }
  { let lo = -8, hi = 8; const f = (g) => face(hook, g).sub(home.P).dot(home.x); for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; } begin = (lo + hi) / 2; }
  const gone = (t) => begin + ((t - HIT) * SPEED) / data.chain.pitch;
  const place = (t) => {
    if (t < HIT) { const d = HIT - t; return SPOT - 16 * d - (d > 1.8 ? 9 * (d - 1.8) ** 2 : 0); }
    const P = face(hook, gone(t));
    let lo = SPOT - 5, hi = SPOT + SPEED * (t - HIT) * 1.3 + 8;
    for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2, q = touch(m); if (q.P.sub(P).dot(q.x) < 0) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };

  const M = new THREE.Matrix4(), scale = V(data.chain.pitch / 6, 1, 1), ink = new THREE.Color();
  const pose = (t) => {
    const g = gone(t), s = place(t), slot = [0, 0], clear = smooth((t - T.near) / 1.8) * (1 - smooth((t - T.away) / 1.6));
    for (let i = 0; i < N; i++) {
      const q = link(i, g), k = i % 5 ? 1 : 0;
      mesh[k].setMatrixAt(slot[k], M.makeRotationZ(q.turn).scale(scale).setPosition(q.P));
      mesh[k].setColorAt(slot[k]++, ink.copy(pale).lerp(black, i === hook ? clear : 0));
    }
    for (const m of mesh) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    const frames = line.poses(s, train);
    frames.forEach((f, i) => { cars[i].matrix.copy(f); cars[i].matrixWorldNeedsUpdate = true; });
    const veil = (m, low) => { m.opacity = 1 - (1 - low) * clear; m.depthWrite = m.opacity > 0.6; };
    veil(ghost, 0.14); veil(near, 0.12);
    for (const m of Object.values(paint)) {
      if (m.userData.side === 'near') veil(m, 0.07);
      if (m.userData.dark) { m.userData.own ||= m.color.clone(); m.color.copy(m.userData.own).lerp(grey, m.userData.side ? clear : 0); }
    }
    // L'œil : le train au pied du lift, le taquet de près, puis la montée.
    const tag = V(0, 0, 0.6).applyMatrix4(frames[1]), up = V().setFromMatrixColumn(frames[1], 2), fore = V().setFromMatrixColumn(frames[1], 0);
    const close = smooth((t - T.near) / (T.close - T.near)) * (1 - smooth((t - T.away) / (T.wide - T.away)));
    const far = t > T.away ? tag.clone().add(V(-10, -22, 0)) : V(105, 92, 0), at = far.lerp(tag.clone().addScaledVector(fore, -3).addScaledVector(up, 1.5), close);
    const dir = V(-0.42, 0.34, -0.9).normalize().lerp(V(0, 0, -1).addScaledVector(up, -0.04).addScaledVector(fore, 0.24).normalize(), close).normalize();
    look(at.clone().addScaledVector(dir, (t > T.away ? 820 : 1000) * ((t > T.away ? 135 / 820 : 135 / 1000)) ** close), at);
  };
  return { scene, camera, pose, total: T.end, done: T.wide, blur: 10, fps: 20, info: { hook, begin, best } };
}

export const CATCH = { 'chain-catch': grab };
