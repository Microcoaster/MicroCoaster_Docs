/* Les deux pièces qui cassent le plus souvent, et le geste qui les ménage (directive ::assembly, page help/troubleshooting) :
     snap-clip    le rail est poussé de côté sur le bout d'un clip de spine, sa fente de travers : le bras plie et casse. Au support suivant,
                  on tourne le rail jusqu'à mettre sa fente en face du bras, et il s'enfonce
     snap-link    un maillon présenté de travers force la pince du précédent, qui casse. Le maillon cassé sort, un neuf le remplace, bien droit,
                  et la chaîne continue
   Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, GAUGE, clamp, smooth, ramp, rig, reader } from './rig.js';
import { FLOOR, row, lay } from './ground.js';
import { slotted, SLOT, TILT } from './rail-scene.js';
import { studio, plastic, slab, arc, clip, body } from './chain-scene.js';

/** Le clip de spine cassé, en deux solides : ce qui reste sur le support, et le bout du bras. Contour (z, y) du modèle, avec ses vraies
    courbes ; la cassure est du même noir que la pièce. */
function halves() {
  const ring = (cx, cy, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const curve = (list, n) => new THREE.CatmullRomCurve3(list.map(([x, y]) => V(x, y, 0)), false, 'centripetal').getPoints(n).map((p) => [p.x, p.y]);
  const flip = (list) => list.map(([x, y]) => [-x, y]).reverse(), path = (list) => list.map(([x, y]) => new THREE.Vector2(x, y)), BEVEL = 0.13;
  const solid = (list, half, hole) => {
    const s = new THREE.Shape(path(list));
    if (hole) s.holes.push(new THREE.Path(path(hole)));
    const g = new THREE.ExtrudeGeometry(s, { depth: 2 * (half - BEVEL), bevelEnabled: true, bevelSize: BEVEL, bevelOffset: -BEVEL, bevelThickness: BEVEL, bevelSegments: 2 });
    return g.translate(0, 0, BEVEL - half).rotateY(-Math.PI / 2);
  };
  const top = curve([[0, -2.4], [1.4, -2.4], [2.3, -2.3], [3.6, -1.6], [4.8, -0.75], [6, 0], [7.3, 0.42], [8.3, 0.6]], 60), under = curve([[8.5, -0.86], [7.4, -1.35], [6.7, -1.65], [6.1, -2.4], [5.55, -3.5]], 40), tip = ring(9, 0, 1, 140, -120, 30);
  const crack = [[4.95, -0.66], [4.97, -0.95], [4.96, -1.2], [5.05, -1.5], [5.13, -1.95], [5.12, -2.25], [5.22, -2.7], [5.33, -3.1], [5.36, -3.5], [5.45, -3.77]];
  const foot = [[3.35, -9.4], [5.3, -13.9], [5.3, -16.5], [2.4, -16.5], [2.4, -13.1], [2.02, -13.5], [2, -10.8]];
  const rest = [...top.filter((p) => p[0] < 4.93), ...crack, ...foot, ...ring(0, -10.8, 2, 0, 180, 48).slice(1, -1), ...flip(foot), ...flip(under), ...flip(tip), ...flip(top).slice(0, -1)];
  const end = [...top.filter((p) => p[0] > 5.05), ...tip, ...under.filter((p) => p[1] > -3.45), [5.52, -3.6], ...crack.slice(0, -1).reverse().map(([x, y]) => [x + 0.06, y])];
  const hole = [[-2.85, -4.5], [2.85, -4.5], ...curve([[2.95, -4.62], [2.2, -6.2], [1.55, -7.75]], 6), ...ring(0, -10.8, 3.3, 62, 118, 16)];
  const sleeve = [...ring(0, -10.8, 3.3, -51, 231, 80), [-2, -13.45], ...ring(0, -10.8, 2, 180, 0, 48), [2, -13.45]];
  return [[solid(rest, 1.5, hole), solid(sleeve, 2.7)], [solid(end, 1.5)]];
}

function snapClip(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 260 }), { camera, look, paint } = set, tools = rig(kit, set);
  const Y = 74, L = 1400, FROM = -700, PITCH = 9.4, N = Math.floor(L / PITCH);
  const list = Array.from({ length: L + 1 }, (_, s) => ({ P: V(FROM + s, Y, 0), t: V(1, 0, 0), n: V(0, 1, 0), s })), read = reader(list), fine = list.filter((_, i) => i % 4 === 0 || i === L);
  const track = tools.track(fine, { length: L, at: (u) => read(u * L), count: N });
  const base = lay(tools, row(['c', 'c', 'c', 'c', 'c', 'a', 'c', 'c', 'c', 'c', 'c'], 5, -78)), heads = [];
  for (const x of [-540, -385, -232, -78, 75, 230, 380, 540]) {
    const h = base.holes.reduce((p, q) => (Math.abs(q.at.x - x) < Math.abs(p.at.x - x) ? q : p)), from = tools.made.length;
    tools.support({ P: V(h.at.x, Y, 0), t: V(1, 0, 0), n: V(0, 1, 0) }, h.at.clone().setY(FLOOR));
    heads.push({ x: h.at.x, clip: tools.made.slice(from).find((o) => o.model === 'tie-mount').holder });
  }
  // Le clip prend la place d'une traverse : celles qui tomberaient dessus s'effacent.
  const M = new THREE.Matrix4();
  for (const m of track.ties) { for (let i = 0; i < N; i++) { m.getMatrixAt(i, M); const x = M.elements[12]; if (heads.some((h) => Math.abs(h.x - x) < 4.6)) m.setMatrixAt(i, M.clone().scale(V(1e-4, 1e-4, 1e-4))); } m.instanceMatrix.needsUpdate = true; }
  const [A, B] = [heads[3], heads[4]], CUT = 4.9, home = A.clip.matrix.clone();
  const [stub, arm] = halves().map((list) => { const o = new THREE.Group(); for (const g of list) { const m = new THREE.Mesh(g, paint.fresh); m.castShadow = m.receiveShadow = true; o.add(m); } o.matrixAutoUpdate = false; o.matrix.copy(home); set.scene.add(o); return o; });
  A.clip.visible = false;
  B.clip.traverse((n) => { if (n.isMesh) n.material = paint.fresh; });
  // Le rail du devant, avec sa fente : il est en place à gauche de `F`, et s'écarte ensuite sur `W` millimètres.
  track.lines[2].visible = false;
  const white = paint.rail.clone();
  white.side = THREE.DoubleSide;
  const rail = slotted(white, FROM, FROM + L, 900), W = 84, D = 8, SEAT = Math.PI + TILT;
  // Le creux du rail est plus sombre : on voit de quel côté regarde la fente.
  const verts = rail.geometry.attributes.position.count, ring = verts / 901, shade = new Float32Array(verts * 3);
  for (let i = 0; i < verts; i++) shade.fill(i % ring < ring / 2 ? 1 : 0.16, i * 3, i * 3 + 3);
  rail.geometry.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  white.vertexColors = true;
  set.scene.add(rail);
  const front = (x, gap) => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (D * smooth(m) < gap) lo = m; else hi = m; } return x - W * lo; }; // où le rail se pose pour être à `gap` du bras en x
  const T = { touch: 1.3, press: 1.6, snap: 2.6, away: 3.2, pan: 4.6, there: 6.2, turn: 6.5, turned: 7.6, push: 7.9, in: 8.9, along: 10.3, out: 11.6 }, HINGE = V(0, -2.7, CUT), G = 110;
  const turn = (a, drop, spin) => new THREE.Matrix4().makeTranslation(drop.x, drop.y, drop.z).multiply(new THREE.Matrix4().makeTranslation(HINGE.x, HINGE.y, HINGE.z)).multiply(new THREE.Matrix4().makeRotationX(a)).multiply(new THREE.Matrix4().makeRotationZ(spin)).multiply(new THREE.Matrix4().makeTranslation(-HINGE.x, -HINGE.y, -HINGE.z));
  const pose = (time) => {
    const t = time >= T.out ? T.snap + 0.5 : time;
    // De côté et fente de travers : le rail pousse sur le bout du bras, qui plie vers le haut et casse. Au support suivant, la fente tourne en face du bras, et le rail entre.
    const push = clamp((t - T.press) / (T.snap - T.press)) ** 1.3, back = ramp(t, T.snap + 0.1, T.away + 0.5), to = ramp(t, T.pan, T.there), into = ramp(t, T.push, T.in), on = ramp(t, T.in, T.along);
    const gapA = 6.5 - 3.8 * ramp(t, 0.2, T.touch) - 1.1 * push - 0.5 * ramp(t, T.snap, T.snap + 0.1) * (1 - back) + 4.6 * back;
    const F = THREE.MathUtils.lerp(THREE.MathUtils.lerp(front(A.x, gapA), front(B.x, 5), to), front(B.x, 0) + 6, into) + 560 * on, skew = -1.15 * (1 - ramp(t, T.turn, T.turned));
    rail.trace((x) => {
      const d = D * smooth((x - F) / W), spread = skew ? 0 : 17 * Math.exp(-(((d - 1.15) / 0.5) ** 2));
      return { y: Y + Math.sin(TILT) * d, z: GAUGE / 2 + Math.cos(TILT) * d, roll: SEAT + skew * smooth((x - F) / (W * 0.45)), open: SLOT + spread };
    });
    const bend = -0.3 * push, fall = Math.max(0, t - T.snap), ground = Y - 6 - FLOOR, drop = Math.min(ground, 0.5 * G * fall * fall), slide = Math.min(1, drop / ground);
    arm.matrix.copy(home.clone().multiply(turn(t < T.snap ? bend : -0.3 + 1.6 * slide, V(2 * slide, -drop, 11 * slide), 0.5 * slide)));
    const wide = ramp(t, T.in + 0.2, T.along), at = V(A.x + 3, Y - 2, 5).lerp(V(B.x + 3, Y - 2, 5), to).add(V(92 * wide, -12 * wide, 0));
    look(at.clone().addScaledVector(V(1, 0.72, 0.36).lerp(V(1.15, 0.62, 1), wide).normalize(), 135 + 280 * wide), at);
  };
  return { scene: set.scene, camera, pose, total: T.out, done: T.out, blur: 6, fps: 20 };
}

/** La pince en deux morceaux : ce qui reste sur le maillon, et le bras arraché. */
function snapped() {
  const P = 6, lip = [...arc(P, 0, 1.1, 54, -58, 20), [P + 0.95, -1.15], [P + 0.75, -1.32], [P + 1.15, -1.5], ...arc(P, 0, 1.9, -47, 52, 18)];
  const rest = [...arc(P, 0, 1.1, -62, -180, 20), [4.97, 0.35], [4.97, 1.45], [3.5, 1.45], [3.5, -1.45], [2.42, -1.45], [2.95, -1.98], [6.6, -1.98], [P + 1.02, -1.62], [P + 0.66, -1.36], [P + 0.84, -1.18]];
  return [slab(rest, 1.14, [], 0.05), slab(lip, 1.14, [], 0.05)];
}

function snapLink(kit) {
  const { scene, camera, look } = studio(kit, { reach: 40, floor: -2 }), PITCH = 6, BACK = 8;
  const link = (hook, ink) => { const material = plastic(ink), group = new THREE.Group(); for (const g of body(hook)) group.add(new THREE.Mesh(g, material)); const jaw = new THREE.Mesh(clip(), material); group.add(jaw); group.traverse((n) => { n.castShadow = true; }); scene.add(group); return { group, jaw, material, flex: 0 }; };
  const chain = Array.from({ length: BACK }, (_, i) => { const l = link((i - BACK + 3) % 5 === 0, kit.INK.built); l.group.position.x = PITCH * (i - BACK); return l; });
  const old = link(false, kit.INK.built), next = link(false, kit.INK.fresh), spare = link(false, kit.INK.fresh);
  const [rest, lip] = snapped().map((g) => { const m = new THREE.Mesh(g, old.material); m.castShadow = true; return m; }), piece = new THREE.Group();
  old.group.add(rest); rest.visible = false; lip.geometry.translate(-7.4, 0, 0); piece.add(lip); scene.add(piece);
  const T = { near: 1.3, press: 1.7, snap: 2.35, away: 3.4, pull: 4.2, gone: 5.4, spare: 5.5, set: 7.0, again: 7.1, done: 8.6, total: 9.8 };
  const jaw = (l, flex) => { if (Math.abs(l.flex - flex) > 1e-4) { l.jaw.geometry.dispose(); l.jaw.geometry = clip(flex); l.flex = flex; } };
  // Le bon geste : par le dessus, bien droit, puis un coup sec.
  const press = (l, holder, x, t, a, b) => {
    const u = clamp((t - a) / (b - a)), near = smooth(u / 0.62), push = smooth((u - 0.72) / 0.14), y = 26 * (1 - near) + 2.05 * (1 - push);
    l.group.visible = t > a; l.group.position.set(x + 4 * (1 - near), y, 0); l.group.rotation.set(0, 0, 0.3 * (1 - near));
    jaw(holder, u > 0 && u < 1 ? 0.17 * Math.max(0, 1 - Math.abs((y - 1.05) / 0.95)) : 0);
  };
  const pose = (time) => {
    const t = time >= T.total ? T.snap + 0.5 : time, cut = t >= T.snap;
    // De travers : l'axe du maillon penche, un seul bout entre dans la pince, et le bras s'ouvre trop.
    const near = smooth((t - 0.2) / (T.near - 0.2)), force = clamp((t - T.press) / (T.snap - T.press)) ** 1.3, away = smooth((t - T.snap - 0.35) / (T.away - T.snap - 0.35));
    if (t < T.again) {
      next.group.visible = t > 0.2 && away < 0.999;
      next.group.position.set(PITCH + 4 * (1 - near) + 9 * away, 24 * (1 - near) + 2.9 - 1.5 * force + 27 * away, 0);
      next.group.rotation.set(0.5, 0.34, 0.5 * (1 - near) + 0.24);
    }
    const gone = smooth((t - T.pull) / (T.gone - T.pull));
    old.group.visible = gone < 0.999; old.group.position.set(5 * gone, 28 * gone, 10 * gone); old.group.rotation.set(0, 0, 0.35 * smooth(gone * 4));
    old.jaw.visible = !cut; rest.visible = cut; piece.visible = cut;
    if (!cut) jaw(old, 0.36 * force);
    const f = Math.max(0, t - T.snap), x = Math.min(1, f / 0.55), hop = f < 0.55 ? 9 * f - 0.5 * 42 * f * f : 0;
    piece.position.set(7.4 - 2.5 * x, Math.max(0, hop) - 1.45 * x, 9 * x); piece.rotation.set(0, 0.7 * x, -1.57 * x);
    if (t >= T.pull) jaw(chain[BACK - 1], 0.17 * Math.max(0, 1 - Math.abs((28 * gone - 1.05) / 0.95)));
    spare.group.visible = false;
    if (t > T.spare) press(spare, chain[BACK - 1], 0, t, T.spare, T.set);
    if (t > T.again) press(next, spare, PITCH, t, T.again, T.done);
    piece.visible = cut && t < T.total;
    const a = 0.62, wide = smooth((t - T.done) / 0.9), target = V(3.5 - 6 * wide, 1.2, 1);
    look(target.clone().add(V(Math.sin(a), 0.62, Math.cos(a)).multiplyScalar(62 + 26 * wide)), target);
  };
  return { scene, camera, pose, total: T.total, done: T.total, blur: 8, fps: 20 };
}

export const SNAP = { 'snap-clip': snapClip, 'snap-link': snapLink };
