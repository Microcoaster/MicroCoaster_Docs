/* La boucle des quatre kits (directive ::assembly) :
     kits-scale   les quatre kits Legacy Series côte à côte, à la même échelle, chacun avec son train qui tourne
   Pièces et places de data/scenes/<kit>.json. Chaque train fait un nombre entier de tours : la boucle se referme. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, rig } from './rig.js';
import { drive, dressed } from './ride-scene.js';

/** Le kit sans la passerelle du lift, vendue à part. Celle du frein reste : ses consoles et ses vis sont à z < -60. */
export const bare = (data) => ({ ...data, steps: data.steps.map((s) => ({ ...s, parts: s.parts.flatMap((l) => {
  if (/^(catwalk|railing)-(low|straight|top|link)/.test(l.model)) return [];
  if (!s.parts.some((o) => /^catwalk-low/.test(o.model)) || !/^(catwalk-bracket|screw)/.test(l.model)) return [l];
  const kept = (l.instances || [l.at]).filter((a) => a[2] < -60);
  return kept.length ? [{ ...l, at: undefined, instances: kept }] : [];
}) })) });
/* [nom, données, centre en x, centre en z, départ du train dans son tour] : les deux plus longs à gauche. */
const ROWS = [
  ['Legacy Plus Kit', (kit) => bare(kit.plus), -310, -390, 0.45],
  ['Legacy Kit', (kit) => bare(kit.legacy), -430, 390, 0.1],
  ['Starter Kit', (kit) => kit.starter, 600, 390, 0.55],
  ['Starter Kit Lite', (kit) => kit.lite, 880, -390, 0.2],
];

function kits(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 1500 }), { scene, camera, look } = set, key = scene.children.find((n) => n.castShadow && n.shadow), FPS = 18, runs = [], spots = [];
  key.shadow.mapSize.set(8192, 8192);
  camera.near = 200; camera.far = 15000;
  camera.updateProjectionMatrix();
  for (const [name, take, x, z, first] of ROWS) {
    const data = take(kit), one = stage({ ...kit, legacy: data }, { fov: 15 }, V(300, 0, -200), 5000, { models: /^(?!chain|spine|rail$)/, black: /./ });
    dressed(kit, one, data);
    const go = drive(kit, one.scene, rig(kit, one), data, 420, FPS), group = new THREE.Group(), box = new THREE.Box3().setFromPoints(data.track.path.map((q) => V(q[0], q[1], q[2])).concat(data.track.lift.map((q) => V(q[0], q[1], q[2]))));
    for (const n of [...one.scene.children]) if (!n.isLight && !(n.material && n.material.isShadowMaterial) && !(n.type === 'Object3D' && !n.children.length)) group.add(n);
    const c = box.getCenter(V());
    group.position.set(x - c.x, 0, z - c.z);
    scene.add(group);
    runs.push({ name, go, first });
    const canvas = document.createElement('canvas'); canvas.width = 1400; canvas.height = 200;
    const d = canvas.getContext('2d'); d.font = '700 128px "Instrument Sans", "Segoe UI", Arial, sans-serif'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillStyle = '#17181b'; d.fillText(name, 700, 105);
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16;
    const label = new THREE.Mesh(new THREE.PlaneGeometry(630, 90), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    label.rotation.x = -Math.PI / 2; label.position.set(x, 0.5, z + (box.max.z - box.min.z) / 2 + 90);
    scene.add(label);
    spots.push(box);
  }
  // La durée commune : celle qui change le moins l'allure de chacun.
  let best = null;
  for (let t = 14; t <= 26; t += 1 / FPS) { const miss = Math.max(...runs.map((r) => Math.abs(Math.log((Math.max(1, Math.round(t / r.go.total)) * r.go.total) / t)))); if (!best || miss < best.miss - 1e-6) best = { t, miss }; }
  const total = best.t, laps = runs.map((r) => Math.max(1, Math.round(total / r.go.total))), c = V(10, 60, 40), eye = V(0, 0.8, 1).normalize();
  const pose = (time) => {
    const t = ((time % total) + total) % total;
    runs.forEach((r, i) => r.go.set((((t / total) * laps[i] + r.first) % 1) * r.go.total));
    look(c.clone().addScaledVector(eye, 5800), c);
  };
  return { scene, camera, pose, total, done: total * 0.5, blur: 6, fps: FPS, loop: true, info: { total, laps, own: runs.map((r) => r.go.total), miss: best.miss, size: spots.map((b) => b.getSize(V()).toArray().map(Math.round)) } };
}

export const KITS = { 'kits-scale': kits };
