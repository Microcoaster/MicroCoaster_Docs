/* Le montage complet d'un kit, dans l'ordre de son manuel (directive ::assembly) :
     assemble-lite, assemble-starter, assemble-legacy
   Chaque pièce tombe à sa place dans l'ordre des vues du manuel (`plate`), la spine s'allonge, puis les traverses, un rail après
   l'autre, la chaîne, et le train part sur le lift. Pièces et places de data/scenes/<kit>.json. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, rig, clamp, ramp } from './rig.js';
import { drive, dressed } from './ride-scene.js';
import { bare } from './kits-scene.js';

const KEEP = /^(?!chain|spine|rail$)/, FALL = 0.45;

function assemble(kit, full, { eye = [0.32, 0.72, 1], most }) {
  const source = bare(full), plates = source.steps.flatMap((s) => s.parts);
  // Les pièces, dans l'ordre des vues ; la scène les pose dans ce même ordre.
  const parts = plates.filter((l) => KEEP.test(l.model)).sort((a, b) => a.plate - b.plate), data = { ...source, steps: [{ parts }] };
  const path = data.track.path.map((q) => V(q[0], q[1], q[2])), box = new THREE.Box3().setFromPoints(path), c = box.getCenter(V());
  const set = stage({ ...kit, legacy: data }, { fov: 15 }, c, 5000, { models: KEEP, black: /./, shade: Math.max(500, 0.62 * Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z)) }), { scene, camera, look } = set;
  camera.far = 15000;
  camera.updateProjectionMatrix();
  const plate = [];
  for (const l of parts) if (kit.parts.get(l.model)) for (let i = 0; i < (l.instances || [1]).length; i++) plate.push({ plate: l.plate, model: l.model });
  const pieces = scene.children.slice(-plate.length).map((o, i) => ({ o, y: o.position.y, ...plate[i] }));
  const before = new Set(scene.children);
  dressed(kit, set, data);
  const tubes = scene.children.filter((n) => !before.has(n) && n.geometry && n.geometry.type === 'TubeGeometry'), rails = tubes.slice(0, 2), spines = tubes.slice(2);
  const mid = new Set(scene.children), { set: go, train } = drive(kit, scene, rig(kit, set), { ...data, steps: source.steps });
  const added = scene.children.filter((n) => !mid.has(n) && !n.isLight), bases = pieces.filter((p) => /^(platform|foot|base)/.test(p.model));

  // Le temps de chacun : les pièces de la structure, la spine et ses clips, les traverses, les rails.
  const first = pieces.filter((p) => !/^tie/.test(p.model) && !/^(lift-unit|crank)/.test(p.model) && !/^(bridge|catwalk|railing)/.test(p.model) && p.plate < Infinity);
  const heads = pieces.filter((p) => p.model === 'tie-mount'), late = pieces.filter((p) => p.model === 'tie' || /^bridge/.test(p.model)), end = pieces.filter((p) => /^(catwalk|railing)/.test(p.model) || (p.model === 'screw-m2x5'));
  const body = first.filter((p) => !end.includes(p)), every = Math.min(0.07, most / body.length), T = { a: 0.6 };
  body.forEach((p, i) => { p.from = T.a + i * every; });
  T.spine = T.a + body.length * every + FALL; T.ties = T.spine + 2;
  heads.forEach((p, i) => { p.from = T.spine + 0.2 + (1.6 * i) / heads.length; });
  const pace = 2.4 / late.length;
  late.forEach((p, i) => { p.from = T.ties + i * pace; });
  T.walk = T.ties + 2.4 + 0.3;
  end.forEach((p, i) => { p.from = T.walk + i * 0.08; });
  T.rail = T.walk + (end.length ? end.length * 0.08 + FALL : 0); T.chain = T.rail + 3.2; T.train = T.chain + 0.9; T.run = T.train + 0.5; T.total = T.run + 4.2;

  const grow = (m, u) => { const g = m.geometry, ring = g.parameters.radialSegments * 6; m.visible = u > 0; g.setDrawRange(0, Math.floor((g.index.count * clamp(u)) / ring) * ring); };
  const crank = added.filter((n) => data.unit && n.isGroup && n.children.length && n.position.lengthSq() >= 0 && !chainish(n));
  const dir = V(...eye).normalize(), points = path.concat(bases.flatMap(({ o }) => [V(o.position.x, 0, o.position.z + 20), V(o.position.x, 0, o.position.z - 20), V(o.position.x + 20, 0, o.position.z), V(o.position.x - 20, 0, o.position.z)]), data.track.lift.map((q) => V(q[0], q[1] + 24, q[2])));
  let far = 4000;
  for (let k = 0; k < 14; k++) {
    look(c.clone().addScaledVector(dir, far), c);
    camera.updateMatrixWorld(true);
    const seen = points.map((p) => p.clone().project(camera)), side = (i) => { const v = seen.map((p) => p.getComponent(i)); return [Math.min(...v), Math.max(...v)]; }, [x0, x1] = side(0), [y0, y1] = side(1), tall = far * Math.tan((15 * Math.PI) / 360);
    c.addScaledVector(V().setFromMatrixColumn(camera.matrixWorld, 0), ((x0 + x1) / 2) * tall * 1.6).addScaledVector(V().setFromMatrixColumn(camera.matrixWorld, 1), ((y0 + y1) / 2) * tall);
    far *= Math.max((x1 - x0) / 2 / 0.9, (y1 - y0) / 2 / 0.86) ** 0.9;
  }
  const home = new Map(added.map((n) => [n, n.position.y])), links = added.filter((n) => n.isInstancedMesh);
  const pose = (time) => {
    const t = time < 0 || time > T.total ? T.total : time;
    go(Math.max(0, t - T.run)); // la chaîne ne tourne qu'une fois le lift mis en marche
    for (const p of pieces) { if (p.from === undefined) continue; const u = (t - p.from) / FALL; p.o.visible = u > 0; p.o.position.y = p.y + 70 * (1 - clamp(u)) ** 2; }
    for (const m of spines) grow(m, (t - T.spine) / 1.8);
    rails.forEach((m, k) => grow(m, (t - T.rail - 1.6 * k) / 1.5));
    for (const n of links) { n.visible = t > T.chain; n.position.y = home.get(n) + 70 * (1 - ramp(t, T.chain, T.chain + 0.6)); }
    train.show(t > T.train);
    look(c.clone().addScaledVector(dir, far), c);
  };
  return { scene, camera, pose, total: T.total, done: T.total - 0.1, blur: 5, fps: 16, info: { far: Math.round(far), pieces: pieces.length, tubes: tubes.length, links: links.length, crank: crank.length, added: added.map((n) => n.type).join(), T } };
}
const chainish = (n) => n.isInstancedMesh;

export const ASSEMBLE = {
  'assemble-lite': (kit) => assemble(kit, kit.lite, { most: 5 }),
  'assemble-starter': (kit) => assemble(kit, kit.starter, { most: 8 }),
  'assemble-legacy': (kit) => assemble(kit, kit.legacy, { most: 13 }),
};
