/* Les assemblages de base, à leur vraie place dans le Legacy Kit (directive ::assembly).
   Les gestes sont ceux de data/assemblies.json (pièces, sens d'emboîtement, vissage) ; chaque pièce prend ici la place d'une
   pièce du kit (data/scenes/legacy.json). Ce qui se monte avant est déjà là, en gris. Une fois l'assemblage fait, la caméra
   recule et le reste du circuit se monte autour de lui. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { trim, unitDetail } from './unit-detail.js';
import { offset } from '/js/scene.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };
// Les passerelles, vendues à part, et leurs vis (planches 34 et suivantes) n'y sont pas, ni la chaîne.
const Y = V(0, 1, 0), SKIP = /^(chain|catwalk|railing|screw-m2x5)/;
const FALL = 0.45, HIGH = 46, SPREAD = 2.5, HOLD = 2.0;

/* `put` : la pièce du kit que remplace chaque pièce de l'assemblage ; `ride` : la visserie, posée par rapport à une pièce ;
   `carry` : ce qui arrive avec une pièce mobile ; `from` : première planche qui n'est pas encore montée (`there` : les exceptions) ;
   `near` : [azimut, hauteur, recul, cible] de la caméra, angles en degrés ; `wide` : d'où l'on voit le circuit entier, à la fin. */
export const PLACES = {
  'joint-aa': { put: { 0: ['joint-a', 472, 10, 92], 1: ['joint-a', 471, 24, 90] }, ride: { 2: 0, 3: 0 }, carry: { 1: [['support-e', 471, 24, 90]] }, from: 7, near: [60, 16, 190, [472, 24, 92]], wide: [26, 20] },
  'joint-ab': { put: { 0: ['joint-b', 461, 112, 68], 1: ['joint-a', 462, 108, 47] }, ride: { 2: 0, 3: 0 }, carry: { 1: [['support-d', 462, 108, 47]] }, from: 7, there: [['support-e', 471, 24, 90], ['joint-a', 471, 24, 90], ['joint-a', 472, 10, 92]], near: [60, 16, 240, [463, 108, 58]], wide: [26, 20] },
  'joint-c': { put: { 0: ['support-b', -48, 24, -275], 1: ['joint-c', -61, 57, -284], 2: ['support-a', -61, 58, -284] }, from: 20, there: [['joint-a', -48, 24, -275], ['joint-a', -46, 10, -273]], near: [30, 16, 260, [-60, 56, -284]], wide: [28, 22] },
  head: { put: { 0: ['support-a', 654, 1, 0], 1: ['hub-c', 654, 25, 0], 2: ['tie-mount', 654, 50, 0] }, from: 11, there: [['base-hex', 654, 10, 0]], near: [35, 24, 300, [654, 32, 0]], wide: [26, 24] },
  track: { put: { 1: ['tie', -70, 49, 0], 2: ['tie', -61, 49, 0], 3: ['tie', -52, 49, 0], 4: ['tie', -43, 49, 0], 5: ['tie', -34, 48, 0], 6: ['tie', -25, 48, 0] }, ride: { 0: 3, 7: 3, 8: 3 }, from: 31, spine: true, near: [75, 30, 185, [-44, 50, 0]], wide: [26, 26] },
  feet: { put: { 0: ['platform-a', 318, 0, -356], 1: ['foot-a', 350, 0, -402], 2: ['base-hex', 350, 4, -402] }, from: 17, near: [72, 30, 270, [338, 8, -384]], wide: [150, 26] },
  fundament: { put: { 0: ['platform-a', -205, 0, -9], 1: ['base-hex', -226, 10, -19], 2: ['support-a', -226, 1, -19] }, from: 22, there: [['platform-a', -246, 0, -30], ['platform-a', -161, 0, 0]], near: [-20, 30, 250, [-220, 20, -16]], wide: [-25, 26] },
  platforms: { put: { 0: ['platform-a', 835, 0, 46], 1: ['platform-b', 792, 0, 29], 2: ['platform-a', 877, 0, 64] }, from: 10, near: [12, 32, 290, [840, -8, 50]], wide: [26, 26] },
  lift: { put: { 0: ['lift-low', 69, 48, 0], 1: ['lift-straight', 118, 69, 0], 2: ['screw-m2x4', 126, 65, 6], 3: ['screw-m2x4', 126, 65, -6], 4: ['screw-m2x4', 129, 62, 6], 5: ['screw-m2x4', 129, 62, -6] }, from: 4, near: [28, 22, 330, [128, 66, 0]], wide: [30, 20] },
};

export function place(kit, def, spec, shapeOf) {
  const data = kit.legacy, { scene, camera, look, paint } = stage(kit, { fov: 24 }, V(), 0, { models: /^$/, shade: 560 });
  const sun = scene.children.find((n) => n.isDirectionalLight && n.castShadow).shadow.camera;
  const black = new THREE.Color(kit.INK.fresh), grey = new THREE.Color(kit.INK.built);
  const all = data.steps.flatMap((s) => s.parts).filter((l) => kit.parts.get(l.model) && !SKIP.test(l.model) && (l.plate || 0) < 34).flatMap((l) => (l.instances || [l.at]).map((a) => ({ line: l, a, plate: l.plate || 0 })));
  const pick = ([model, x, y, z]) => {
    const it = all.filter((i) => i.line.model === model).reduce((p, i) => { const d = V(i.a[0] - x, i.a[1] - y, i.a[2] - z).length(); return d < p[0] ? [d, i] : p; }, [6, null])[1];
    if (!it) throw new Error(`pièce absente du kit : ${model} ${x} ${y} ${z}`);
    return it;
  };
  const pose7 = (a) => new THREE.Matrix4().compose(V(a[0], a[1], a[2]), new THREE.Quaternion(a[3], a[4], a[5], a[6]), V(1, 1, 1));
  const solid = (line, material) => {
    const proto = kit.parts.get(line.model), group = new THREE.Group();
    proto.updateMatrixWorld(true);
    const local = new THREE.Matrix4().makeScale(1000, 1000 * (line.sy || 1), 1000).multiply(new THREE.Matrix4().copy(proto.matrixWorld).invert());
    proto.traverse((n) => {
      if (!n.isMesh) return;
      let g = n.geometry.clone().applyMatrix4(local.clone().multiply(n.matrixWorld));
      if (line.bend) g = kit.rebend(THREE, g, line.bend);
      const o = new THREE.Mesh(g, material);
      o.castShadow = o.receiveShadow = true;
      group.add(o);
    });
    scene.add(group);
    return group;
  };
  const set = (o, m) => { m.decompose(o.position, o.quaternion, V()); return o; };

  // Les pièces du geste, à leur place du kit.
  const used = new Set(), moves = new Map(), actors = [];
  let clock = def.timing.lead;
  def.moves.forEach((m, i) => { const t0 = m.with ? def.moves[i - 1].t0 : clock; m.t0 = t0; clock = m.t1 = t0 + m.time; m.parts.forEach((p) => moves.set(p, m)); });
  const DONE = clock, LAND = DONE + 0.5, WIDE = LAND + SPREAD, total = WIDE + HOLD;
  const shift = {}; // de l'assemblage vers le kit, pièce par pièce
  def.parts.forEach((p, i) => {
    const asm = pose7(p.at), it = spec.put[i] && pick(spec.put[i]);
    if (it) used.add(it);
    shift[i] = it ? pose7(it.a).multiply(asm.clone().invert()) : null;
  });
  def.parts.forEach((p, i) => {
    const M = shift[i] || shift[spec.ride[i]], it = spec.put[i] && pick(spec.put[i]), tone = p.tone || 'plastic';
    const material = (tone === 'metal' ? paint.metal : tone === 'rail' ? paint.rail : paint.fresh).clone();
    const o = p.shape ? shapeOf(p.shape, material) : solid(it.line, material);
    if (p.shape) scene.add(o);
    let lining = null;
    const plain = p.pocket ? material.clone() : material; // ce qui arrive avec la pièce n'est pas creusé
    if (p.pocket) { // l'œil du joint, son logement et le trou du boulon
      lining = material.clone();
      lining.side = THREE.DoubleSide;
      kit.eye.carve(material, p.pocket, 1);
      const eye = kit.eye.pocket(p.pocket);
      eye.scale.multiplyScalar(1000);
      eye.position.multiplyScalar(1000);
      eye.traverse((n) => { if (n.isMesh) { n.material = lining; n.castShadow = true; } });
      o.add(eye);
    }
    set(o, M.clone().multiply(pose7(p.at)));
    const move = moves.get(i), from = move ? V(...move.from).transformDirection(M).multiplyScalar(V(...move.from).length()) : null;
    const train = ((spec.carry || {})[i] || []).map((c) => { const q = pick(c); used.add(q); const g = set(solid(q.line, plain), pose7(q.a)); return { o: g, home: g.position.clone() }; });
    actors.push({ o, material, lining, plain, tone, move, from, home: o.position.clone(), rest: o.quaternion.clone(), train });
  });

  // Le reste du kit : là, ou à venir.
  const there = new Set((spec.there || []).map(pick)), rest = all.filter((i) => !used.has(i)), later = rest.filter((i) => !there.has(i) && i.plate >= spec.from).sort((a, b) => a.plate - b.plate);
  for (const it of rest) {
    const o = it.o = set(solid(it.line, /^screw/.test(it.line.model) ? paint.metal : paint.built), pose7(it.a));
    if (it.line.model === 'lift-unit') {
      o.updateMatrixWorld(true);
      o.traverse((n) => { if (n.isMesh) trim(THREE, n); });
      const std = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
      o.add(unitDetail(THREE, { ink: paint.built, smooth: paint.built, steel: paint.metal, brass: std(0xb08d4a, 0.4, 0.4), dark: std(0x1b1c20, 0.7), seam: std(0x6d717a, 0.6), logo: kit.logo }).group);
    }
    it.y = o.position.y;
  }
  later.forEach((it, i) => { it.t = LAND + ((SPREAD - FALL) * i) / later.length; });
  const T = data.track, thin = (path) => path.filter((q, i) => i % 2 === 0 || i === path.length - 1), tubes = [];
  const grow = (points, radius, closed, material, from, time) => {
    const segments = points.length * 2, mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed, 'centripetal'), segments, radius, 10, closed), material);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    tubes.push({ mesh, segments, from, time });
  };
  const ring = thin(T.lift.slice(0, -1)).concat(thin(T.path.slice(0, -1))), spine = paint.built.clone();
  for (const [a, b] of T.spine) grow(offset(THREE, thin(T.path.slice(a, b + 1)), 0, T.spineOffset, false), T.spineRadius, false, spine, spec.spine ? -1 : LAND + 0.6, spec.spine ? 0.1 : 1);
  for (const side of [-1, 1]) grow(offset(THREE, ring, (side * T.gauge) / 2, 0, true), T.railRadius, true, paint.rail, LAND + 1.3, SPREAD - 1.3);

  const dir = ([az, el]) => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; return V(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)); };
  const near = { d: dir(spec.near), far: spec.near[2], at: V(...spec.near[3]) }, wide = { d: dir(spec.wide), far: 1980, at: V(315, 95, -165) }, q = new THREE.Quaternion();
  const pose = (t) => {
    for (const c of actors) {
      const m = c.move;
      let ink = m ? Math.max(smooth((t - DONE) / 0.3), Math.min(smooth((t - m.t0 + 0.25) / 0.25), 1 - smooth((t - m.t1 - 0.1) / 0.25))) : smooth((t - DONE) / 0.3);
      if (m) {
        const u = (t - m.t0) / (m.t1 - m.t0), D = c.from.length(), d = m.screw ? (u < 0.5 ? D - (D - m.screw) * smooth(u / 0.5) : m.screw * (1 - smooth((u - 0.5) / 0.5))) : D * (1 - smooth(u));
        c.o.position.copy(c.home).addScaledVector(c.from, d / D);
        c.o.quaternion.copy(c.rest);
        if (m.screw && d < m.screw) c.o.quaternion.multiply(q.setFromAxisAngle(Y, (-(m.screw - d) / m.pitch) * Math.PI * 2));
        for (const g of c.train) g.o.position.copy(g.home).addScaledVector(c.from, d / D);
      }
      if (c.tone === 'plastic' || c.tone === 'spine') c.material.color.copy(grey).lerp(black, ink);
      if (c.lining) c.lining.color.copy(c.material.color);
      c.plain.color.copy(c.material.color);
    }
    for (const it of later) { const u = (t - it.t) / FALL; it.o.visible = u > 0; it.o.position.y = it.y + HIGH * (1 - smooth(u)); }
    for (const { mesh, segments, from, time } of tubes) { const u = clamp((t - from) / time); mesh.visible = u > 0; mesh.geometry.setDrawRange(0, Math.floor(segments * u) * 60); }
    const k = smooth((t - DONE - 0.15) / (WIDE - DONE - 0.15)), far = near.far * (wide.far / near.far) ** k, w = (far - near.far) / (wide.far - near.far); // un recul régulier à l'œil
    const at = near.at.clone().lerp(wide.at, w), r = 130 + 570 * w;
    Object.assign(sun, { left: -r, right: r, top: r, bottom: -r });
    sun.updateProjectionMatrix();
    look(at.clone().addScaledVector(near.d.clone().lerp(wide.d, k).normalize(), far), at);
  };
  return { scene, camera, pose, total, done: DONE, fps: 20, blur: 6, info: { DONE, WIDE, later: later.length } };
}
