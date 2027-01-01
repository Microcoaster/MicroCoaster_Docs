/* Une figure posée dans un circuit déjà monté (directive ::assembly, page layout/joining) :
     join-figure   le circuit s'ouvre, la figure descend avec sa base et ses supports, le circuit se referme sur elle, une tige collée raccorde
                   la spine de chaque côté, puis viennent les traverses, les rails et le train
   La figure, sa base et ses approches sont celles de figure-scene.js ; la voie se pose comme dans shape-scene.js. Ici les approches sont les deux
   moitiés du circuit : celle de droite s'écarte, soulevée au-dessus de l'accroche de la plateforme, et revient de la même façon. */

import * as THREE from '/vendor/three/three.module.min.js';
import { V, clamp, smooth, ramp, frame, DROP } from './rig.js';
import { figure } from './figure-scene.js';
import { maker } from './shape-scene.js';

const PITCH = 9.4, WAIT = 70, UP = 20, HIGH = 430; // l'attente de la moitié de droite, sa levée au-dessus de l'accroche, la hauteur d'où vient la figure
const OPEN = [0.7, 2.3], LAND = [2.3, 3.9], SHUT = [4.1, 5.2], NEAR = [5.2, 6.2], RODS = [6.1, 6.9], SPINE = [6.9, 9], LAY = 9, FAST = 1.7, SLIDE = 0.9, WIDE = 1.2;

function joiner(ctx) {
  const { tools, paint, read, from, to, L, own, tips } = ctx, a = read(0), b = read(L), u = a.t.clone().setY(0).normalize();
  const along = (p) => p.clone().sub(a.P).dot(u), half = along(b.P) / 2, reach = tips[1].clone().sub(tips[0]).dot(u);
  const made = tools.made.slice(own.length), spot = (o) => along(V().setFromMatrixPosition(o.holder.matrix));
  const block = own.filter((o) => o.model !== 'tie-mount').map((o) => ({ o, home: o.holder.matrix.clone() })), right = made.filter((o) => spot(o) > half).map((o) => ({ o, home: o.holder.matrix.clone() }));
  // Les deux moitiés de la voie. Une traverse tombe sur chaque coupe et tient les deux bouts.
  const lane = (s0, s1) => tools.track(Array.from({ length: Math.ceil((s1 - s0) / 8) + 1 }, (_, i) => read(s0 + ((s1 - s0) * i) / Math.ceil((s1 - s0) / 8))), { count: Math.round((s1 - s0) / PITCH), at: (k) => read(s0 + k * (s1 - s0) + PITCH / 2), spine: paint.fresh });
  lane(from, 0);
  const tail = lane(L, to), parts = [...tail.lines, ...tail.ties];
  const track = maker({ ...ctx, sides: false, lag: PITCH / 2, lean: 0.45, come: (k) => u.clone().multiplyScalar(46 * clamp(k / 0.45)).add(V(0, 230 * smooth(clamp((k - 0.45) / 0.55)), 0)) });
  // Les tiges de raccord, au milieu du creux de la spine, et leur goutte de colle.
  const copper = new THREE.MeshStandardMaterial({ color: 0xc07a45, roughness: 0.35, metalness: 0.6 }), wet = new THREE.MeshPhysicalMaterial({ color: 0xdfe9f2, roughness: 0.08, transparent: true, opacity: 0.75, clearcoat: 1 });
  const rods = [[a, -1], [b, 1]].map(([q, dir]) => {
    const g = new THREE.Group(), stick = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 34, 24), copper), drop = new THREE.Mesh(new THREE.SphereGeometry(1.75, 24, 16), wet), at = q.P.clone().addScaledVector(q.n, -DROP), axis = q.t.clone().multiplyScalar(-dir);
    drop.scale.set(1, 2.1, 1);
    drop.position.y = 6;
    stick.castShadow = true;
    g.add(stick, drop);
    g.quaternion.setFromUnitVectors(V(0, 1, 0), axis);
    tools.scene.add(g);
    return { g, drop, pose: (k) => { g.visible = k > 0; g.position.copy(at).addScaledVector(axis, 34 * (1 - smooth(k))); drop.visible = k > 0.98; } };
  });
  const move = new THREE.Matrix4(), shift = V();
  const pose = (t) => {
    track.pose(t < LAY ? ((t - SPINE[0]) / (SPINE[1] - SPINE[0])) * SLIDE : SLIDE + (t - LAY) * FAST);
    const fall = ramp(t, ...LAND), h = HIGH * (1 - fall);
    for (const { o, home } of block) { o.holder.visible = t > LAND[0]; o.holder.matrix.copy(move.makeTranslation(0, h, 0).multiply(home)); }
    // La moitié de droite : soulevée, écartée, reposée ; puis soulevée, ramenée et posée sur l'accroche.
    const hop = ([t0, t1]) => { const k = clamp((t - t0) / (t1 - t0)); return [smooth(clamp((k - 0.2) / 0.6)), smooth(clamp(k / 0.2)) - smooth(clamp((k - 0.8) / 0.2))]; };
    const [go, up1] = hop(OPEN), [back, up2] = hop(SHUT);
    shift.copy(u).multiplyScalar(-reach + (reach + WAIT) * go - WAIT * back).setY(UP * (up1 + up2));
    for (const { o, home } of right) o.holder.matrix.copy(move.makeTranslation(shift.x, shift.y, shift.z).multiply(home));
    for (const m of parts) m.position.copy(shift);
    rods.forEach((r) => r.pose(clamp((t - RODS[0]) / (RODS[1] - RODS[0]))));
  };
  const shot = (t, { look, c, eye, far }) => {
    const k = ramp(t, ...NEAR) * (1 - ramp(t, SPINE[1] - 0.1, SPINE[1] + 1.3)), at = c.clone().lerp(a.P.clone().addScaledVector(a.n, -DROP), k), side = eye.clone().lerp(V(eye.x * 0.5, 0.42, eye.z).normalize(), k).normalize();
    look(at.clone().addScaledVector(side, far * WIDE * Math.pow(330 / (far * WIDE), k)), at);
  };
  return { pose, shot, start: LAY + (track.start - SLIDE) / FAST };
}

joiner.edge = 1.3; // le cadre est plus large que celui de la figure : les approches vont plus loin
joiner.more = 1100; // la moitié de droite part de contre l'autre : elle est plus longue, pour remplir le cadre dès le début

export const JOIN = { 'join-figure': (kit) => figure(kit, 'camelback', joiner) };
