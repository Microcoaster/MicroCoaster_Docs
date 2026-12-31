/* Le circuit fini, commun aux trois kits : le train, rangé véhicule par véhicule pour que assets/js/scene.js puisse le faire
   rouler, et la passerelle du lift. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as T from '../../assets/vendor/three/three.module.min.js';
import { TRAIN_WHITE } from './views.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const M4 = () => new T.Matrix4();
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const rad = (d) => (d * Math.PI) / 180;
const r2 = (x) => Math.round(x * 100) / 100;
const r5 = (x) => Math.round(x * 1e5) / 1e5;
const pq = (m) => {
  const p = V(), q = new T.Quaternion();
  m.decompose(p, q, V());
  return [r2(p.x), r2(p.y), r2(p.z), r5(q.x), r5(q.y), r5(q.z), r5(q.w)];
};

// Les pièces dont on voit l'arête : la version légère les ébrèche, on garde pour elles la version détaillée.
const FINE = ['nez', 'caisse', 'chariot', ...['avant', 'arriere'].flatMap((x) => ['-1 1', '-1 -1', '1 1', '1 -1'].map((y) => `coquille_${x} ${y}`))];

/** Le montage du train n'est écrit qu'une fois, dans assets/js/train3d.js (la page du train) : ce script le lit là.
    `head` : de combien de millimètres l'avant du train est sous la crête du lift. `vehicles` : le
    recul de chaque véhicule à plat. `coupling` : dans le repère d'un wagon, la rotule devant, le crochet derrière, leur hauteur. Chaque pièce est notée dans le repère de son véhicule (`of`) : x vers l'avant, y vers sa
    gauche, z vers le haut, les rails en z = 0. */
export async function trainOnLift(head) {
  const source = fs.readFileSync(path.join(here, '../../assets/js/train3d.js'), 'utf8');
  const copy = path.join(os.tmpdir(), `train3d-${process.pid}.mjs`);
  fs.writeFileSync(copy, `${source}
export function __assemble(three) {
  T = three;
  const t = train((key) => key);
  t.groupe.updateMatrixWorld(true);
  return { cotes: COTES, tones: Object.fromEntries(Object.entries(FICHES).map(([k, f]) => [k, { color: COULEURS[f.c], roughness: f.r, metal: f.m }])),
    vehicles: t.vehicules.map((v) => ({ x: v.position.x, parts: v.userData.noeuds.map((n) => ({ key: n.userData.geo, tone: MATIERE[n.userData.piece], m: new T.Matrix4().copy(v.matrixWorld).invert().multiply(n.matrixWorld) })) })) };
}
`);
  let made;
  try { made = (await import(pathToFileURL(copy).href)).__assemble(T); } finally { fs.unlinkSync(copy); }
  const byKey = new Map();
  made.vehicles.forEach((v, i) => {
    for (const part of v.parts) {
      const k = `${part.key}|${part.tone}`;
      if (!byKey.has(k)) byKey.set(k, { key: part.key, tone: part.tone, of: [], instances: [] });
      byKey.get(k).of.push(i);
      byKey.get(k).instances.push(pq(part.m));
    }
  });
  made.tones.blanc.color = TRAIN_WHITE;
  return { model: '/models/train-pieces.bin', detail: 'leger', fine: FINE, tones: made.tones, head, vehicles: made.vehicles.map((v) => r2(v.x)),
    coupling: { ball: r2(made.cotes.xRotule), hook: r2(made.cotes.xCrochet), z: made.cotes.zAttelage }, parts: [...byKey.values()] };
}

/** Le même enroulement que `rebend` dans assets/js/scene.js, sur un point. */
function rebent(p, { from: [a0, r0], to: [a1, r1], ends }) {
  const up = Math.sign(a0), l0 = rad(Math.abs(a0)) * r0, l1 = rad(Math.abs(a1)) * r1;
  const s = Math.atan2(p.x, r0 - up * p.y) * r0, height = up * (r0 - Math.hypot(p.x, r0 - up * p.y));
  const turned = (s < ends ? s : s > l0 - ends ? l1 - (l0 - s) : ends + ((s - ends) * (l1 - 2 * ends)) / (l0 - 2 * ends)) / r1, reach = r1 - up * height;
  return V(reach * Math.sin(turned), up * (r1 - reach * Math.cos(turned)), p.z);
}

/** La passerelle du lift, une extension que le kit ne contient pas : des lignes pour `overview`, sans fiche ni compte. Le
    tablier et le garde-corps ont le repère du segment qu'ils longent. `off` : les vues du circuit fini qui s'en passent. */
export function liftWalk({ LIFT, MODELS, off }) {
  const lines = [], extra = { plate: 1, off };
  const mount = MODELS['catwalk-bracket'].snaps.mount.clone().invert(), flip = M4().makeRotationZ(Math.PI);
  let tops = 0;
  for (const piece of LIFT) {
    const kind = { 'lift-low': 'low', 'lift-straight': 'straight', 'lift-top': tops ? 'top-b' : 'top-a' }[piece.model];
    if (!kind) continue;
    if (piece.model === 'lift-top') tops++;
    const at = pq(piece.m), bend = piece.bend ? { bend: piece.bend } : {};
    lines.push({ model: `catwalk-${kind}`, ...extra, ...bend, at }, { model: `railing-${kind}`, ...extra, ...bend, at });
    for (const [id, snap] of Object.entries(MODELS[piece.model].snaps)) {
      if (!id.startsWith('bracket_')) continue;
      const m = snap.clone();
      if (piece.bend) {
        const P = V().setFromMatrixPosition(m), d = rebent(P.clone().add(V(0.5)), piece.bend).sub(rebent(P.clone().add(V(-0.5)), piece.bend));
        m.premultiply(M4().makeRotationZ(Math.atan2(d.y, d.x))).setPosition(rebent(P, piece.bend));
      }
      lines.push({ model: 'catwalk-bracket', ...extra, at: pq(piece.m.clone().multiply(m).multiply(flip).multiply(mount)) });
    }
  }
  return lines;
}
