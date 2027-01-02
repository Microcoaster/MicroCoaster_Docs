/* Les deux boucles de la chaîne (directive ::assembly) :
     chain-open    un tout petit tournevis plat ouvre la pince d'un maillon, et le suivant se soulève
     chain-links   un maillon à crochet, quatre plats, puis le suivant : chaque axe s'enfonce dans la pince du voisin
     chain-lift-lite  la même pose sur le lift du Starter Kit Lite : une clé Allen pousse la chaîne, une manivelle la remonte
     chain-lift    la pose dans le lift, vu en transparence : la chaîne descend, prend le pignon, remonte et se referme
   Même fond, mêmes lumières et mêmes teintes que les autres boucles (render-scene.js).

   Le maillon du modèle est un bloc simplifié, sans pince. Celui-ci est redessiné d'après les deux dessins cotés du
   catalogue (founders-chain-link-flat-dimensions et -hook-dimensions). Repère : l'axe du maillon en 0, la pince vers +X,
   le dessus vers +Y. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { driver } from './tools-scene.js';
import { trim, unitDetail } from './unit-detail.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const RAD = Math.PI / 180;
const PITCH = 6;
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };
const ease = (u) => { const x = clamp(u); return x * x * (3 - 2 * x); };

/* ---------- Le maillon ---------- */

export function slab(points, half, holes = [], bevel = 0.09) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  shape.holes.push(...holes);
  const g = new THREE.ExtrudeGeometry(shape, { depth: 2 * half - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 20 });
  g.translate(0, 0, -half + bevel);
  return g;
}
export const arc = (cx, cy, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + ((to - from) * i) / n) * RAD; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });

/** La pince. `flex` : ce que son bras s'écarte quand un axe passe, en radians. */
export function clip(flex = 0) {
  const inner = arc(PITCH, 0, 1.1, 54, -180, 36);
  const outer = arc(PITCH, 0, 1.9, -47, 52, 18);
  const bend = ([x, y]) => {
    const a = Math.atan2(y, x - PITCH) / RAD;
    if (!flex || x < PITCH || a < -90) return [x, y];
    const t = -flex * smooth((a + 90) / 80), px = PITCH + 0.2, py = -1.55;
    return [px + (x - px) * Math.cos(t) - (y - py) * Math.sin(t), py + (x - px) * Math.sin(t) + (y - py) * Math.cos(t)];
  };
  return slab([...inner.map(bend), [4.97, 0.35], [4.97, 1.45], [3.5, 1.45], [3.5, -1.45], [2.42, -1.45], [2.95, -1.98], [6.6, -1.98], ...outer.map(bend)], 1.14, [], 0.07);
}
export function body(hook) {
  const side = [...arc(0, 0, 1.5, 270, 90, 24), ...arc(3.75, 0.45, 1.05, 90, 35, 8), ...arc(4.05, -0.2, 0.62, 20, -40, 6), [4.35, -1.5]];
  const parts = [];
  for (const s of [-1, 1]) { const g = slab(side, 0.345); g.translate(0, 0, s * 1.6); parts.push(g); }
  parts.push(slab([[2.5, -1.45], [3.3, 1.45], [3.75, 1.45], [4.4, 1.0], [4.5, 0.3], [4.4, -1.45]], 1.5)); // la traverse, sa face inclinée vers l'axe
  const pin = new THREE.CylinderGeometry(1, 1, 5.3, 32);
  pin.rotateX(Math.PI / 2);
  parts.push(pin);
  for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(s > 0 ? 0.8 : 1, s > 0 ? 1 : 0.8, 0.2, 32); g.rotateX(Math.PI / 2); g.translate(0, 0, s * 2.75); parts.push(g); }
  if (hook) parts.push(slab([[1.95, 1.3], [2.15, 2.2], [2.6, 3.2], [3.3, 3.95], [4.0, 4.25], [4.62, 4.3], [4.62, 0.9], [3.6, 0.9]], 1.85, [], 0.12));
  return parts;
}
/** Plusieurs volumes en un seul, pour dessiner toute la chaîne d'un coup. */
export function merge(list) {
  const P = [], N = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return out;
}

/* ---------- Le studio des autres boucles ---------- */

export function studio(kit, { reach, near = 10, far = 1600, floor = null }) {
  const scene = new THREE.Scene();
  scene.background = kit.backdrop();
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  const fill = new THREE.DirectionalLight(0xffffff, 0.8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 6;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = reach / 400;
  Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near, far });
  scene.add(new THREE.HemisphereLight(0xffffff, 0xa3a8b4, 1.7), key, key.target, fill);
  if (floor !== null) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.ShadowMaterial({ opacity: 0.2 }));
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = floor;
    plane.receiveShadow = true;
    scene.add(plane);
  }
  const camera = new THREE.PerspectiveCamera(24, 1.6, 5, 6000);
  const look = (eye, target) => {
    camera.position.copy(eye);
    camera.lookAt(target);
    const d = eye.clone().sub(target).setY(0).normalize();
    const left = V(d.z, 0, -d.x);
    key.target.position.copy(target);
    key.position.copy(target).addScaledVector(d, 168).addScaledVector(left, 152).add(V(0, 420, 0));
    fill.position.copy(eye).addScaledVector(left, -200).add(V(0, 32, 0));
  };
  return { scene, camera, look };
}
export const plastic = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, shadowSide: THREE.DoubleSide });

/* ---------- Première boucle : les maillons ---------- */

/** `every` : un crochet tous les combien de maillons ; 5 sur la Legacy Series, 3 sur la Founders Edition. */
function links(kit, every = 5) {
  const { scene, camera, look } = studio(kit, { reach: 40, floor: -2 });
  const fresh = new THREE.Color(kit.INK.fresh), built = new THREE.Color(kit.INK.built);
  // La chaîne vient du bord du cadre. Un motif entier s'ajoute, et l'œil avance d'autant : la dernière image
  // est la première, la boucle n'a pas de raccord.
  const BACK = 20, COUNT = BACK + every + 1, STEP = 1.15, MOVE = 1.0, hook = (i) => (i - BACK) % every === 0;
  const items = Array.from({ length: COUNT }, (_, i) => {
    const material = plastic(kit.INK.built);
    const group = new THREE.Group();
    for (const g of body(hook(i))) group.add(new THREE.Mesh(g, material));
    const jaw = new THREE.Mesh(clip(), material);
    group.add(jaw);
    group.traverse((n) => { n.castShadow = true; });
    scene.add(group);
    return { group, jaw, material, flex: 0, t0: (i - BACK - 1) * STEP };
  });
  const total = every * STEP;
  const pose = (t) => {
    const flex = Array(COUNT).fill(0);
    items.forEach((item, i) => {
      const u = i ? clamp((t - item.t0) / MOVE) : 1;
      // Il arrive par le dessus, un peu penché, se présente dans l'ouverture de la pince, puis s'enfonce d'un coup sec.
      const near = smooth(u / 0.62), push = ease((u - 0.74) / 0.12);
      const y = 26 * (1 - near) + 2.05 * (1 - push);
      item.group.visible = t > item.t0;
      item.group.position.set(PITCH * (i - BACK) + 4 * (1 - near), i ? y : 0, 0);
      item.group.rotation.z = i ? 0.42 * (1 - near) + 0.16 * (1 - push) : 0;
      if (i) flex[i - 1] = 0.17 * Math.max(0, 1 - Math.abs((y - 1.05) / 0.95)) * (u < 1 ? 1 : 0);
      const ink = 1 - smooth((t - item.t0 - MOVE - 0.1) / 0.5);
      item.material.color.copy(built).lerp(fresh, ink);
    });
    items.forEach((item, i) => {
      if (Math.abs(item.flex - flex[i]) < 1e-4) return;
      item.jaw.geometry.dispose();
      item.jaw.geometry = clip(flex[i]);
      item.flex = flex[i];
    });
    const a = 0.5, target = V(PITCH * (t / STEP) - 5, 3.2, 0);
    look(target.clone().add(V(Math.sin(a) * 60, 36, Math.cos(a) * 60)), target);
  };
  return { scene, camera, pose, total, done: total, blur: 20, fps: 20, loop: true };
}

/* ---------- Rouvrir un maillon ---------- */

function open(kit) {
  const { scene, camera, look } = studio(kit, { reach: 46, floor: -2 }), N = 14, A = 6, black = new THREE.Color(kit.INK.fresh), grey = new THREE.Color(kit.INK.built);
  const list = Array.from({ length: N }, (_, i) => {
    const group = new THREE.Group(), material = plastic(i === A || i === A + 1 ? black : grey), jaw = new THREE.Mesh(clip(), material);
    for (const g of body((i - A) % 5 === 3)) group.add(new THREE.Mesh(g, material));
    group.add(jaw); group.traverse((n) => { n.castShadow = n.receiveShadow = true; });
    group.position.x = PITCH * (i - A - 1); scene.add(group);
    return { group, jaw, flex: 0 };
  });
  // Ce qui suit la pince ouverte se soulève d'un bloc, autour du bout posé sur la table.
  const tail = new THREE.Group(); scene.add(tail); list.slice(A + 1).forEach((l) => tail.add(l.group));
  const tool = driver(), box = new THREE.Box3().setFromObject(tool), inner = new THREE.Group(), hold = new THREE.Group(); // la pointe à l'origine, le manche vers +y
  tool.position.set(-box.max.x, -4.1, 0); inner.add(tool); inner.rotation.z = -Math.PI / 2; hold.add(inner); scene.add(hold);
  const T = { come: 0.3, there: 1.5, twist: 1.8, out: 3.0, lift: 2.5, up: 4.2, away: 5.2, total: 6.8 }, lean = 0.42;
  const pose = (t) => {
    const near = ramp(t, T.come, T.there), turn = ramp(t, T.twist, T.out), gone = ramp(t, T.out + 0.3, T.away), up = ramp(t, T.lift, T.up);
    // La lame entre entre l'axe et le fond de la pince. Un quart de tour pousse l'axe dehors : la pince s'écarte, puis se referme.
    const set = ramp(t, T.out + 0.9, T.away + 0.3), out = 2.05 * turn, y = (out + 5 * up) * (1 - set), flex = 0.17 * Math.max(0, 1 - Math.abs((out - 1.05) / 0.95));
    tail.position.set(0.35 * turn * (1 - set) + 7 * ramp(t, T.out + 0.4, T.away), y, 0); tail.rotation.z = 0;
    const l = list[A]; if (Math.abs(l.flex - flex) > 1e-4) { l.jaw.geometry.dispose(); l.jaw.geometry = clip(flex); l.flex = flex; }
    hold.position.set(-0.98, 1.15, 0).addScaledVector(V(-Math.sin(lean), Math.cos(lean), 0), 40 * (1 - near) + 60 * gone);
    hold.rotation.set(0, 0, lean); inner.rotation.y = (Math.PI / 2) * turn; hold.visible = gone < 1;
    const a = 0.55, wide = ramp(t, T.out, T.away), at = V(1 + 3 * wide, 2.6 + 1.5 * wide, 0);
    look(at.clone().add(V(Math.sin(a), 0.6, Math.cos(a)).multiplyScalar(58 + 34 * wide)), at);
  };
  return { scene, camera, pose, total: T.total, done: T.away + 0.3, blur: 10, fps: 20 };
}
const ramp = (t, a, b) => smooth((t - a) / (b - a));

/* ---------- Seconde boucle : la pose dans le lift ---------- */

/** Une clé Allen, en mm : le petit bras part de l'origine vers -Y, le grand repart du coude vers +X. */
export function allenKey(material) {
  const r = 1.45, bend = 5, short = 19, long = 62, curve = new THREE.CurvePath();
  curve.add(new THREE.LineCurve3(V(0, 0, 0), V(0, -short + bend, 0)));
  curve.add(new THREE.QuadraticBezierCurve3(V(0, -short + bend, 0), V(0, -short, 0), V(bend, -short, 0)));
  curve.add(new THREE.LineCurve3(V(bend, -short, 0), V(long, -short, 0)));
  const key = new THREE.Group(), tube = new THREE.TubeGeometry(curve, 90, r, 6, false);
  key.add(new THREE.Mesh(tube.toNonIndexed(), material));
  key.children[0].geometry.computeVertexNormals(); // six pans francs
  for (const [p, a] of [[V(0, 0, 0), V(0, 1, 0)], [V(long, -short, 0), V(1, 0, 0)]]) { const cap = new THREE.Mesh(new THREE.CircleGeometry(r, 6), material); cap.position.copy(p); cap.quaternion.setFromUnitVectors(V(0, 0, 1), a); key.add(cap); }
  key.traverse((n) => { n.castShadow = true; });
  key.name = 'allen';
  return key;
}

/** `lite` : le lift du Starter Kit Lite, à manivelle. */
function lift(kit, lite = false) {
  const data = lite ? kit.lite : kit.starter;
  const { scene, camera, look } = studio(kit, { reach: 150, far: 1800 });
  const fresh = new THREE.Color(kit.INK.fresh), built = new THREE.Color(kit.INK.built);

  // Le lift : dessiné en transparence, par sa seule surface de devant, pour laisser voir la chaîne à l'intérieur.
  const veil = new THREE.MeshBasicMaterial({ colorWrite: false });
  const ghost = plastic(kit.INK.built);
  Object.assign(ghost, { transparent: true, opacity: 0.4, depthFunc: THREE.LessEqualDepth });
  const metal = new THREE.MeshStandardMaterial({ color: kit.INK.metal, roughness: 0.4, metalness: 0.55 });
  const dark = plastic(kit.INK.fresh);
  const moving = {};
  const casing = ghost.clone(), grip = plastic(0x1b1c1f), seam = plastic(0x0a0a0b);
  grip.roughness = 0.42;
  Object.assign(seam, { transparent: true, opacity: 0, depthWrite: false }); // le bloc motorisé : transparent, puis plein quand on se sert de ses commandes
  const veiled = (n, material) => { const mask = new THREE.Mesh(n.geometry, veil); mask.renderOrder = 1; n.add(mask); n.material = material; n.renderOrder = 2; n.castShadow = true; };
  for (const line of data.steps.flatMap((s) => s.parts)) {
    if (!/^(lift|crank-unit)/.test(line.model)) continue;
    const proto = kit.parts.get(line.model);
    let object;
    if (line.model === 'crank-unit') object = kit.crankUnit(THREE, { ...data.unit, pinion: { ...data.unit.pinion, y: 36 } });
    else if (line.bend) {
      object = new THREE.Group();
      proto.updateMatrixWorld(true);
      const local = new THREE.Matrix4().makeScale(1000, 1000, 1000).multiply(new THREE.Matrix4().copy(proto.matrixWorld).invert());
      proto.traverse((n) => { if (n.isMesh) object.add(new THREE.Mesh(kit.rebend(THREE, n.geometry.clone().applyMatrix4(local.clone().multiply(n.matrixWorld)), line.bend), n.material)); });
    } else { object = proto.clone(true); object.scale.setScalar(1000); }
    object.position.set(...line.at.slice(0, 3));
    object.quaternion.set(...line.at.slice(3));
    scene.add(object);
    const own = (n) => { for (let q = n; q && q !== object; q = q.parent) { if (q.userData.turn) { (moving.turning ||= new Set()).add(q); return true; } const name = q.userData.name || q.name; if (/^(sprocket|knob|switch)$/.test(name)) { moving[name] = q; return true; } } return false; };
    const shells = [];
    object.traverse((n) => { if (!n.isMesh) return; if (own(n)) { n.material = n.userData.tone === 'metal' ? metal : dark; n.castShadow = true; } else shells.push(n); });
    for (const n of shells) {
      if (/metal/i.test(n.material.name)) { n.material = metal; n.visible = !/unit/.test(line.model); continue; }
      if (line.model === 'lift-unit') { trim(THREE, n); veiled(n, casing); } else veiled(n, ghost);
    }
    if (line.model === 'lift-unit') { // son boîtier, dans ses détails
      const steel = new THREE.MeshStandardMaterial({ color: 0xd4d5d8, roughness: 0.3, metalness: 0.35 }), brass = new THREE.MeshStandardMaterial({ color: 0xc9b083, roughness: 0.35, metalness: 0.4 }), deep = plastic(0x0a0a0b);
      const unit = unitDetail(THREE, { ink: casing, smooth: grip, steel, brass, dark: deep, seam, logo: kit.logo });
      unit.group.traverse((n) => { if (n.isMesh && n.material === casing) veiled(n, casing); });
      for (const name of ['knob', 'switch']) moving[name].visible = false;
      Object.assign(moving, { knob: unit.knob, switch: null, lever: unit.lever });
      object.updateWorldMatrix(true, false);
      scene.add(unit.group);
    }
  }
  if (lite) { // la roue de la chaîne : celle du bloc motorisé, sur l'axe de la manivelle
    let found = null;
    kit.parts.get('lift-unit').traverse((n) => { if ((n.userData.name || n.name) === 'sprocket') found = n; });
    const wheel = (moving.sprocket = found.clone(true));
    wheel.scale.setScalar(1000);
    wheel.position.set(-45.4, 36, found.position.z * 1000);
    wheel.traverse((n) => { if (n.isMesh) { n.material = dark; n.castShadow = true; } });
    scene.add(wheel);
  }
  for (const name of ['sprocket', 'knob', 'switch']) if (moving[name]) moving[name].userData.rest = moving[name].quaternion.clone();

  // Le trajet de la chaîne, dans l'ordre où elle avance : le bout du lift, le dessous, le pignon, le dessus, le bout.
  const UP = 3.4, DOWN = 13.9, END = 22, GEAR = lite ? V(-45.4, 36, 0) : V(41.6, 38, 0), R = (lite ? 46 : 48) - UP - GEAR.y;
  const raw = data.track.lift.map((p) => ({ P: V(p[0], p[1], 0), n: V(p[3], p[4], 0) })).filter((q) => q.P.x >= GEAR.x - 1e-6).slice(0, -Math.round(END / 2));
  const last = raw[raw.length - 1], tip = last.P.clone().sub(raw[raw.length - 2].P).normalize();
  const r = (DOWN - UP) / 2, hub = last.P.clone().addScaledVector(last.n, -(UP + DOWN) / 2);
  const around = (a) => hub.clone().addScaledVector(last.n, r * Math.cos(a)).addScaledVector(tip, r * Math.sin(a)); // a : 0 en haut, π en bas
  const fall = Math.atan2(tip.x, last.n.x) - (tip.x < 0 ? Math.PI : 0); // l'angle où le demi-tour descend tout droit
  const top = around(fall); // là où la chaîne qui pend entre dans le lift
  const pts = [];
  for (let y = 860; y > 0; y -= 4) pts.push(top.clone().add(V(0, y, 0)));
  for (let i = 0; i <= 16; i++) pts.push(around(fall + ((Math.PI - fall) * i) / 16));
  const entry = 215; // l'indice du point `top`
  const under = raw.slice().reverse().map((q) => q.P.clone().addScaledVector(q.n, -DOWN));
  const leave = GEAR.x + 26; // le brin du dessous rejoint le pignon en douceur, plus bas que la rainure
  for (const p of under.slice(1)) if (p.x > leave) pts.push(p);
  for (let i = 1; i <= 8; i++) { const u = i / 8, a = pts[entry + 17 + under.slice(1).filter((p) => p.x > leave).length - 1] || pts[pts.length - 1]; pts.push(V(a.x + (GEAR.x - a.x) * u, a.y + (GEAR.y - R - a.y) * ease(u), 0)); }
  for (let i = 1; i <= 18; i++) { const a = -Math.PI / 2 - (Math.PI * i) / 18; pts.push(GEAR.clone().add(V(R * Math.cos(a), R * Math.sin(a), 0))); }
  const gearEnd = pts.length - 1;
  for (const q of raw.slice(1)) pts.push(q.P.clone().addScaledVector(q.n, -UP));
  const crestEnd = pts.length - 1;
  for (let i = 1; i <= 40; i++) pts.push(around((fall * i) / 40));
  const S = [0];
  for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const s0 = S[entry], sGear = S[gearEnd - 9], sTop = S[crestEnd], loop = S[pts.length - 1] - s0;
  const at = (s) => { let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; } return pts[lo].clone().lerp(pts[hi], clamp((s - S[lo]) / (S[hi] - S[lo]))); };
  const wrapped = (s, closed) => at(closed && s > s0 + loop ? s - loop : s);

  /** Les axes, de la tête vers la queue : chacun à un pas exact du précédent, sur le trajet. */
  const N = 5 * Math.floor(loop / PITCH / 5);
  const chain = (head, pitch, closed) => {
    const out = [wrapped(head, closed)];
    let s = head;
    for (let i = 1; i <= N; i++) {
      const front = out[i - 1];
      let a = s - pitch - 1.6, b = s - pitch * 0.55;
      for (let k = 0; k < 22; k++) { const m = (a + b) / 2; if (wrapped(m < s0 && closed ? m + loop : m, closed).distanceTo(front) > pitch) a = m; else b = m; }
      s = (a + b) / 2;
      out.push(wrapped(s < s0 && closed ? s + loop : s, closed));
    }
    out.end = s;
    return out;
  };
  // Le pas qui referme exactement la boucle.
  let pLo = 5.4, pHi = 6.4;
  for (let k = 0; k < 30; k++) { const m = (pLo + pHi) / 2; if (sTop - chain(sTop, m, true).end < loop) pLo = m; else pHi = m; }
  const pitch = (pLo + pHi) / 2;
  const stop = sTop - 26; // la pince de tête s'arrête là, un peu avant l'entrée du haut
  const shut = chain(stop, pitch, true);

  const shape = [merge([...body(true), clip()]), merge([...body(false), clip()])];
  const ink = plastic(kit.INK.fresh);
  const hooks = Math.ceil(N / 5);
  const mesh = [new THREE.InstancedMesh(shape[0], ink, hooks), new THREE.InstancedMesh(shape[1], ink, N - hooks)];
  for (const m of mesh) { m.castShadow = true; m.frustumCulled = false; scene.add(m); }
  const M = new THREE.Matrix4();
  const draw = (pins) => { // pins[i + 1] : l'axe du maillon i ; pins[i] : sa pince
    const used = [0, 0];
    for (let i = 0; i < N; i++) {
      const p = pins[i + 1], d = pins[i].clone().sub(p), k = i % 5 === 0 ? 0 : 1, scale = pitch / PITCH;
      M.makeRotationZ(Math.atan2(d.y, d.x)).scale(V(scale, 1, 1)).setPosition(p);
      mesh[k].setMatrixAt(used[k]++, M);
    }
    for (const m of mesh) m.instanceMatrix.needsUpdate = true;
  };

  // Le calendrier, en secondes.
  const T = lite ? { in: 0.4, wait: 1.5, key: 2.3, grip: 4.7, again: 5.5, gear: 6.9, away: 7.7, pull: 7.9, stop: 12.0, fold: 12.3, click: 13.8, run: 14.3, end: 18.2 } : { in: 0.4, wait: 1.5, key: 2.3, grip: 5.0, again: 5.8, gear: 7.2, away: 8.0, flick: 8.3, knob: 8.9, pull: 9.3, stop: 13.4, fold: 13.7, click: 15.2, run: 15.7, end: 19.4 };
  const travel = (t) => {
    const first = s0 - 14, b = clamp((t - T.pull) / (T.stop - T.pull));
    const soft = (u) => { const e = 0.16; return u < e ? (u * u) / (2 * e * (1 - e)) : u > 1 - e ? 1 - ((1 - u) ** 2) / (2 * e * (1 - e)) : (u - e / 2) / (1 - e); };
    if (!b) { // la chaîne entre de quelques centimètres, la clé la pousse, se reprend plus haut, et pousse jusqu'au pignon
      const hold = first + 14 + S[entry + 16] - s0 + 24, near = sGear - 75;
      if (t < T.key) return first + (hold - first) * smooth((t - T.in) / (T.wait - T.in));
      return hold + (near - hold) * smooth((t - T.key) / (T.grip - T.key)) + (sGear - near) * smooth((t - T.again) / (T.gear - T.again));
    }
    return sGear + (stop - sGear) * soft(b);
  };
  const key = allenKey(metal);
  scene.add(key);
  const headAt = (t) => at(travel(t));
  const eyeAt = lite ? [
    [0, top.clone().add(V(-8, 6, 0)), 210, -22, 0.16],
    [1.4, top.clone().add(V(-14, -4, 0)), 200, -24, 0.12],
    [2.4, (t) => headAt(t).add(V(4, -6, 0)), 165, -26, 0.0],
    [4.6, (t) => headAt(t).add(V(12, -4, 0)), 175, -24, 0.02],
    [5.6, V(18, 46, 0), 270, -24, 0.08],
    [7.0, V(-4, 42, 0), 285, -24, 0.16],
    [7.8, V(-36, 36, 0), 225, -24, 0.24],
    [8.8, V(-40, 36, 0), 215, -24, 0.26],
    [11.8, around(0).add(V(-16, 0, 0)), 170, -23, 0.34],
    [14.2, around(0).add(V(-16, 0, 0)), 150, -23, 0.34],
    [16.2, V(48, 78, 0), 600, -26, 0.24],
    [99, V(48, 78, 0), 600, -26, 0.24],
  ] : [ // [instant, point regardé, recul, azimut, hauteur]
    [0, top.clone().add(V(-8, 6, 0)), 210, 202, 0.16],
    [1.4, top.clone().add(V(-14, -4, 0)), 200, 204, 0.12],
    [2.4, (t) => headAt(t).add(V(4, -6, 0)), 165, 206, 0.0],
    [4.9, (t) => headAt(t).add(V(12, -4, 0)), 185, 205, 0.02],
    [5.9, GEAR.clone().add(V(52, 14, 0)), 300, 206, 0.1],
    [7.3, GEAR.clone().add(V(24, 0, 0)), 350, 207, 0.2],
    [8.2, GEAR.clone().add(V(-4, -7, 0)), 365, 208, 0.3],
    [9.7, GEAR.clone().add(V(-4, -7, 0)), 365, 208, 0.3],
    [13.1, around(0).add(V(-16, 0, 0)), 190, 203, 0.34],
    [15.6, around(0).add(V(-16, 0, 0)), 165, 203, 0.34],
    [17.6, V(165, 118, 0), 900, 205, 0.3],
    [99, V(165, 118, 0), 900, 205, 0.3],
  ];
  const pose = (t) => {
    let pins;
    if (t < T.fold) {
      pins = chain(travel(t), pitch, false);
    } else if (t < T.run) {
      // Le bout de la chaîne se rabat : chaque maillon encore dehors pivote sur celui d'avant, le dernier s'enfonce en dernier.
      const open = chain(stop, pitch, false);
      const u = smooth((t - T.fold) / (T.click - 0.35 - T.fold)), snap = ease((t - T.click + 0.22) / 0.14);
      pins = open.map((p) => p.clone());
      for (let i = 1; i <= N; i++) {
        const a = open[i].clone().sub(open[i - 1]), b = shut[i].clone().sub(shut[i - 1]);
        const ta = Math.atan2(a.y, a.x), tb = Math.atan2(b.y, b.x);
        let d = tb - ta;
        d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
        const late = i > N - 6 ? (i - (N - 6)) / 6 : 0;
        const w = smooth((u - 0.35 * late) / (1 - 0.35 * late));
        const lift = i === N ? 0.36 * (1 - snap) * w : 0; // l'axe repose sur l'ouverture de la pince, puis entre
        const ang = ta + d * w + (Math.sign(d) || 1) * -lift;
        pins[i] = pins[i - 1].clone().add(V(Math.cos(ang) * pitch, Math.sin(ang) * pitch, 0));
      }
    } else {
      const u = Math.max(0, t - T.run), v = 70;
      const gone = (u < 0.6 ? (v * u * u) / 1.2 : v * (u - 0.3)) % loop;
      const from = stop + gone;
      pins = chain(from > s0 + loop ? from - loop : from, pitch, true);
    }
    draw(pins);

    // Le pignon suit la chaîne : une dent entre deux axes.
    if (moving.sprocket) {
      let near = null;
      for (const p of pins) { const d = p.distanceTo(GEAR); if (p.x < GEAR.x + 1 && Math.abs(d - R) < 0.6 && (!near || p.x < near.x)) near = p; }
      const turned = near ? Math.atan2(near.y - GEAR.y, near.x - GEAR.x) - Math.PI + Math.PI / 7 : Math.PI / 7;
      moving.sprocket.quaternion.setFromAxisAngle(V(0, 0, 1), turned);
    }
    if (moving.turning) {
      const gone = t < T.pull ? 0 : t < T.run ? travel(t) - sGear : stop - sGear + (t - T.run < 0.6 ? (70 * (t - T.run) ** 2) / 1.2 : 70 * (t - T.run - 0.3));
      for (const node of moving.turning) node.rotation.z = (node.userData.turn * gone) / R;
    }
    { // la pointe appuie derrière le premier maillon, par-dessous ; elle suit la rainure, puis se retire
      const g = smooth((t - T.grip) / (T.again - T.grip)), i = 1 + 15 * g, k = Math.floor(i), f = i - k;
      const p = pins[k].clone().lerp(pins[k + 1], f), d = pins[k - 1].clone().lerp(pins[k], f).sub(p).normalize(), out = V(d.y, -d.x, 0);
      if (out.y > 0 || (Math.abs(out.y) < 0.2 && out.x > 0)) out.negate();
      const coming = 1 - smooth((t - T.wait) / (T.key - 0.1 - T.wait)), leaving = smooth((t - T.gear - 0.05) / (T.away - T.gear));
      const back = d.clone().multiplyScalar(-0.93).add(V(0, 0, lite ? 0.37 : -0.37)).normalize();
      key.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(back, out.clone().negate(), back.clone().cross(out.clone().negate())));
      const off = 75 * (coming + leaving) + 13 * Math.sin(Math.PI * g);
      key.position.copy(p).addScaledVector(d, -1.6).addScaledVector(out, off - 0.6);
      key.visible = t > T.wait && t < T.away;
    }
    // L'interrupteur bascule vers le haut, puis le bouton tourne lentement.
    if (moving.lever) moving.lever.rotation.x = -Math.PI / 2 - 0.3 + 0.6 * smooth((t - T.flick) / 0.25);
    if (moving.knob) moving.knob.quaternion.setFromAxisAngle(V(0, 0, 1), -2.2 * smooth((t - T.knob) / 1.1)).multiply(moving.knob.userData.rest);

    // Chaîne refermée : le lift reprend sa teinte et la chaîne la sienne.
    const w = smooth((t - T.run - 0.2) / 1.2);
    const solid = lite ? w : smooth((t - T.away + 0.2) / 0.5);
    casing.opacity = 0.4 + 0.6 * solid;
    seam.opacity = solid;
    casing.color.copy(built).lerp(fresh, solid);
    ghost.opacity = 0.4 + 0.6 * w;
    ghost.color.copy(built).lerp(fresh, w);
    ink.color.copy(fresh).lerp(new THREE.Color(kit.INK.chain), w);

    let k = 0;
    while (eyeAt[k + 1][0] <= t) k++;
    const [t0, p0, d0, a0, h0] = eyeAt[k], [t1, p1, d1, a1, h1] = eyeAt[k + 1];
    const u = smooth((t - t0) / (t1 - t0)), mix = (x, y) => x + (y - x) * u;
    const spot = (p) => (typeof p === 'function' ? p(t) : p.clone());
    let target = spot(p0).lerp(spot(p1), u);
    if (lite ? t > 8.8 && t < 11.8 : t > 9.7 && t < 13.1) target = headAt(t).lerp(target, Math.max(1 - 5 * u, 6 * u - 5, 0)); // la caméra accompagne la tête
    const dist = mix(d0, d1), az = mix(a0, a1) * RAD, h = mix(h0, h1);
    look(target.clone().add(V(Math.sin(az) * Math.cos(h) * dist, Math.sin(h) * dist, Math.cos(az) * Math.cos(h) * dist)), target);
  };
  return { scene, camera, pose, total: T.end, done: T.run, blur: 12, fps: 20, info: { N, pitch, loop, gap: shut[N].distanceTo(shut[0]) } };
}

export const CHAIN = { 'chain-links': (kit) => links(kit), 'founders-chain': (kit) => links(kit, 3), 'chain-open': open, 'chain-lift': (kit) => lift(kit), 'chain-lift-lite': (kit) => lift(kit, true) };
