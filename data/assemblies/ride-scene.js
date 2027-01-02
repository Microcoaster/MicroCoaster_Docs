/* La boucle du tour embarqué (directive ::assembly) :
     on-ride        un tour du circuit du Legacy Kit, vu depuis l'avant du train
     on-ride-plus   le même tour sur le Legacy Plus
   Pièces, places et tracé : data/scenes/legacy.json, sans la passerelle du lift, vendue à part. Allure : celle de la vue 3D du
   site (pace, assets/js/scene.js), accélérée. Le ciel est une vraie sphère : l'horizon penche avec le train. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { body, clip, merge } from './chain-scene.js';
import { offset, pace } from '/js/scene.js';
import { trim, unitDetail } from './unit-detail.js';
import { V, clamp, smooth, rig } from './rig.js';

const UNIT = 0x43464e; // le bloc du lift, un peu plus clair que les pièces noires : vu de haut, il se confondrait avec les plateformes
const HURRY = 0.7, LIFT = 120, HOME = 60, EYE = { back: 24, up: 31, ahead: 95, dip: 0.25, lead: 0.1 }; // l'œil : derrière le nez, au-dessus des rails ; la voie qu'il suit, à quel point il pique et anticipe

/** La chaîne du lift : rend `pull(chemin, en maillons)`. */
export function links(kit, scene, data) {
  const parts = data.steps.flatMap((s) => s.parts), of = (model) => parts.find((l) => l.model === model).instances, dogs = of('chain-link-dog'), flats = of('chain-link'), used = [0, 0], N = data.chain.links, every = data.chain.every || 5; // un maillon à crochet tous les `every`
  const rest = Array.from({ length: N }, (_, i) => { const k = i % every ? 1 : 0, a = [dogs, flats][k][used[k]++]; return { x: a[0], y: a[1], turn: 2 * Math.atan2(a[5], a[6]) }; });
  const steel = new THREE.MeshStandardMaterial({ color: kit.INK.chain, roughness: 0.5, metalness: 0.05, shadowSide: THREE.DoubleSide });
  const set = [merge([...body(true), clip()]), merge([...body(false), clip()])].map((s, k) => { const m = new THREE.InstancedMesh(s, steel, k ? N - N / every : N / every); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; });
  const M = new THREE.Matrix4(), scale = V(data.chain.pitch / 6, 1, 1);
  const pull = (gone) => {
    const slot = [0, 0], w = Math.floor(gone), f = gone - w;
    for (let i = 0; i < N; i++) {
      const a = rest[(i + w) % N], b = rest[(i + w + 1) % N], d = b.turn - a.turn, l = d - 2 * Math.PI * Math.round(d / (2 * Math.PI)), k = i % every ? 1 : 0;
      set[k].setMatrixAt(slot[k]++, M.makeRotationZ(a.turn + l * f).scale(scale).setPosition(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 0));
    }
    for (const m of set) m.instanceMatrix.needsUpdate = true;
  };
  return pull;
}

/** Le train et la chaîne d'un circuit : la chaîne avance au pas du train tant qu'il monte ; le train part arrêté au pied du lift, fait
    le tour et s'y arrête. Avec `lead`, il ne s'arrête jamais : la boucle commence `lead` millimètres avant le lift, le train arrive
    en ralentissant sur le bloc du lift, et la chaîne le prend. Rend `set(t)`, qui pose les deux et rend l'abscisse du train. */
export function drive(kit, scene, tools, data, lead = 0, fps = 20) {
  const T = data.track;
  const parts = data.steps.flatMap((s) => s.parts), N = data.chain.links, pull = links(kit, scene, data);
  // Le bloc à manivelle du Lite n'est pas dans le modèle : il est dessiné, et sa roue suit la chaîne.
  const wheels = [], crank = parts.find((l) => l.model === 'crank-unit');
  if (crank) {
    const o = kit.crankUnit(THREE, data.unit), at = crank.at || [0, 0, 0, 0, 0, 0, 1];
    const plastic = new THREE.MeshStandardMaterial({ color: UNIT, roughness: 0.55, metalness: 0.05, shadowSide: THREE.DoubleSide }), metal = new THREE.MeshStandardMaterial({ color: kit.INK.metal, roughness: 0.4, metalness: 0.4 });
    o.position.set(at[0], at[1], at[2]);
    o.quaternion.set(at[3], at[4], at[5], at[6]);
    o.traverse((n) => { if (n.userData.turn) wheels.push([n, n.rotation.z]); if (n.isMesh) { n.material = n.userData.tone === 'metal' ? metal : plastic; n.castShadow = n.receiveShadow = true; } });
    scene.add(o);
  }

  const { haste = HURRY, climb: UP = LIFT } = data.calm || {}; // à bord d'un grand circuit, on regarde le tour un peu plus au ralenti : sinon tout file
  const line = kit.course(THREE, T), speed = pace(line, data.train.vehicles), train = tools.train(), DT = 0.005, table = [];
  const FROM = lead ? line.length - lead : HOME, END = FROM + line.length;
  const roll = (s) => { const q = s % line.length; return q < line.crest ? UP : Math.min(Math.max(speed(q) * haste, UP), Math.sqrt(UP * UP + 2 * 130 * Math.max(0, line.length - 190 - q))); };
  for (let s = FROM, t = 0; END - s > 0.4 && t < 60; t += DT) {
    table.push(s);
    if (lead) { s += roll(s) * DT; continue; }
    const v = s < line.crest || s > line.length ? UP : Math.max(speed(s) * haste, UP), rest0 = Math.max(6, Math.min(UP * smooth(t / 0.7 + 0.12), Math.sqrt(2 * 260 * (END - s))));
    s += (s < HOME + 200 || s > line.length - 80 ? Math.min(v, rest0) : v) * DT;
  }
  const run = table.length * DT, HOLD = lead ? 0 : 0.35, total = Math.round((run + 2 * HOLD) * fps) / fps, // un nombre entier d'images : la boucle se referme sans à-coup
     turns = (data.chain.every || 5) * Math.round((total * UP) / data.chain.pitch / (data.chain.every || 5));
  const where = (t) => { const x = clamp((t - HOLD) / run) * (table.length - 1), i = Math.min(table.length - 2, Math.floor(x)); return table[i] + (table[i + 1] - table[i]) * (x - i); };
  const set = (t) => {
    const s = where(t);
    train.place(line.poses(s, data.train));
    pull(((t / total) * turns) % N);
    for (const [n, z] of wheels) n.rotation.z = z + (t / total) * 2 * Math.PI * Math.round((n.userData.turn * turns) / 7); // des tours entiers : la boucle se referme
    return s;
  };
  return { line, run, turns, total, set, train };
}

/** Ce que stage() ne pose pas : les rails, la spine, et le bloc motorisé dans ses détails. */
export function dressed(kit, set, data) {
  const { scene } = set, T = data.track;
  const thin = (path) => path.filter((q, i) => i % 2 === 0 || i === path.length - 1), loop = thin(T.lift.slice(0, -1)).concat(thin(T.path.slice(0, -1)));
  const tube = (points, radius, closed, material) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed, 'centripetal'), points.length * 2, radius, 18, closed), material); m.castShadow = m.receiveShadow = true; scene.add(m); };
  for (const side of [-1, 1]) tube(offset(THREE, loop, (side * T.gauge) / 2, 0, true), T.railRadius, true, set.paint.rail);
  for (const [a, b] of T.spine || [[0, T.path.length - 1]]) tube(offset(THREE, thin(T.path.slice(a, b + 1)), 0, T.spineOffset, false), T.spineRadius, false, set.paint.fresh);

  { // le bloc motorisé, dans ses détails
    const units = [], std = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    scene.updateMatrixWorld(true);
    scene.traverse((n) => { if (n.isMesh && n.userData.model === 'lift-unit') units.push(n); });
    units.forEach((n) => trim(THREE, n));
    if (units.length) scene.add(unitDetail(THREE, { ink: std(UNIT, 0.55, 0.05), smooth: std(0x1b1c1f, 0.45), steel: std(0xd4d5d8, 0.3, 0.35), brass: std(0xc9b083, 0.35, 0.4), dark: std(0x0a0a0b, 0.7), seam: std(0x0a0a0b, 0.7), logo: kit.logo }).group);
  }
}

export function ride(kit, source = { ...kit.legacy, steps: kit.legacy.steps.filter((s) => !s.parts.some((l) => /^catwalk-low/.test(l.model))) }, STILL = 8.4, dress = null, lead = 0) { // `STILL` : l'instant de l'image fixe
  const data = source;
  const set = stage({ ...kit, legacy: data }, { fov: 68 }, V(300, 0, -200), 5000, { models: /^(?!chain|spine|rail$)/, black: /./, shade: source === kit.plus ? 950 : 620 }), { scene, camera } = set, tools = rig(kit, set);
  // Le ciel et la table, d'une seule teinte à l'horizon.
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 512;
  const g = c.getContext('2d'), sky = g.createLinearGradient(0, 0, 0, 512);
  [[0, '#fbfcfd'], [0.36, '#eef1f5'], [0.5, '#d3d8e2'], [0.56, '#bcc3d1'], [1, '#a9b1c4']].forEach(([k, v]) => sky.addColorStop(k, v));
  g.fillStyle = sky;
  g.fillRect(0, 0, 4, 512);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 48), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, depthWrite: false }));
  dome.renderOrder = -1;
  scene.add(dome);
  scene.background = null;

  dressed(kit, set, data);

  const { line, run, turns, total, set: go } = drive(kit, scene, tools, data, lead, 17);

  if (dress) dress(rig(kit, { ...set, paint: { ...set.paint, built: set.paint.fresh } }));

  // Le regard : la voie lissée sur quelques centimètres, pour que l'image ne tremble pas.
  const frameAt = (s) => { const m = line.poses(s, data.train)[0]; return { P: V().setFromMatrixPosition(m), x: V().setFromMatrixColumn(m, 0), up: V().setFromMatrixColumn(m, 2) }; };
  const flat = [], count = Math.ceil(line.length / 4);
  for (let i = 0; i < count; i++) flat.push(frameAt((i * line.length) / count));
  const blend = (s, reach) => { // moyenne en cloche autour de `s`
    const o = { P: V(), x: V(), up: V() }, mid = (s / line.length) * count;
    let sum = 0;
    for (let i = Math.floor(mid - reach / 4); i <= Math.ceil(mid + reach / 4); i++) { const w = Math.max(0, 1 - ((i - mid) / (reach / 4)) ** 2) ** 2, q = flat[((i % count) + count) % count]; o.P.addScaledVector(q.P, w); o.x.addScaledVector(q.x, w); o.up.addScaledVector(q.up, w); sum += w; }
    o.P.divideScalar(sum); o.x.normalize(); o.up.normalize();
    return o;
  };
  // Là où une autre voie passe juste au-dessus du train, le passager baisse la tête : l'œil, plus haut que les sièges, la frôlerait.
  const under = [];
  flat.forEach((q, i) => { if (flat.some((o, j) => { const apart = Math.abs(i - j), v = o.P.clone().sub(q.P), h = v.dot(q.up); return Math.min(apart, count - apart) > 40 && h > 20 && h < 46 && v.addScaledVector(q.up, -h).length() < 16; })) under.push((i * line.length) / count); });
  const duck = (s) => under.reduce((m, at) => { const d = Math.abs(((s - EYE.back - at + 1.5 * line.length) % line.length) - line.length / 2); return Math.max(m, 1 - smooth((d - 20) / 120)); }, 0);
  set.look(V(-400, 900, 900), V(300, 0, -200)); // les lumières, une fois pour toutes
  camera.near = 1.5;
  camera.far = 6000;
  camera.updateProjectionMatrix();
  const pose = (time) => {
    const t = time >= total ? STILL : time, s = go(t);
    // L'œil est tenu par le train : il ne se lève ni ne se décale jamais, et le nez reste en bas de l'image d'un bout à l'autre du tour.
    const here = frameAt(s), soft = blend(s, 22), far = blend(s + EYE.ahead, 70), low = duck(s);
    const eye = here.P.clone().addScaledVector(here.x, -EYE.back).addScaledVector(soft.up, EYE.up - 5 * low);
    camera.position.copy(eye);
    camera.up.copy(soft.up);
    const ahead = far.P.clone().addScaledVector(far.up, EYE.up).sub(eye).normalize(), gaze = soft.x.clone().lerp(ahead, EYE.lead).normalize().addScaledVector(soft.up, 0.06 * low - EYE.dip).normalize();
    camera.lookAt(eye.clone().add(gaze));
    dome.position.copy(eye);
  };
  const nose = []; // contrôle : hauteur et écart du nez dans l'image, de -1 à 1, tout au long du tour
  for (let t = 0; t < total; t += 0.1) { pose(t); camera.updateMatrixWorld(true); const h = frameAt(go(t)), q = h.P.clone().addScaledVector(h.x, 12).addScaledVector(h.up, 12).project(camera); nose.push([q.y, q.x]); }
  const span = (k) => [Math.min(...nose.map((n) => n[k])).toFixed(2), Math.max(...nose.map((n) => n[k])).toFixed(2)];
  // À encoder avec ASSEMBLY_KEY=all ASSEMBLY_QUALITY=90 : tout le cadre bouge, une image partielle marquerait le ciel. 17 images par seconde pour le poids.
  return { scene, camera, pose, total, done: total, blur: 14, ...(data.calm && { shutter: 0.3 }), fps: 17, loop: lead > 0, info: { noseY: span(0), noseX: span(1), under: under.map(Math.round), run, turns, length: line.length, crest: line.crest, STILL } };
}

export const RIDE = { 'on-ride': (kit) => ride(kit, undefined, 2, null, 420), 'on-ride-plus': (kit) => ride(kit, kit.plus, 2, null, 420), 'on-ride-starter': (kit) => ride(kit, kit.starter, 2, null, 420), 'on-ride-lite': (kit) => ride(kit, kit.lite, 2.8, null, 420) };
