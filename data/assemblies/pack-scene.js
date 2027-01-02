/* La boucle du rangement (directive ::assembly) :
     pack-bags   les pièces triées, en tas, entrent chacune dans son sachet ; les sachets se ferment et rejoignent la boîte du kit avec le bloc
                 du lift, l'étui du train et le livret ; le couvercle descend et ses deux oreilles le bloquent
   Les quantités sont celles du Legacy Kit (data/scenes/legacy.json). L'emballage est dessiné dans packaging.js. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, smooth, ramp, rig } from './rig.js';
import { BAG, bulge, pouch, carton, sleeve, booklet, dice } from './packaging.js';

const { w: W, h: H, deep: DEEP } = BAG, PITCH = 153, BOX = { w: 516, d: 300, h: 126, z: -350 };
// Une famille par sachet ; les plateformes en remplissent trois.
const GROUPS = [
  { of: [['platform-b', 0.5], ['platform-c', 0.5], ['platform-a', 0.28]], flat: true },
  { of: [['platform-e', 1], ['platform-b', 0.5], ['platform-d', 1], ['platform-a', 0.24]], flat: true },
  { of: [['platform-c', 0.5], ['platform-a', 0.48]], flat: true },
  { of: [['foot-d', 1], ['foot-c', 1], ['foot-b', 1], ['foot-a', 1], ['hub-c', 1], ['hub-b', 1]] },
  { of: [['support-e', 1], ['support-d', 1], ['support-c', 1], ['support-b', 1], ['support-a', 1]], tube: true },
  { of: [['joint-d', 1], ['joint-c', 1], ['joint-b', 1], ['joint-f', 1], ['joint-a', 1], ['base-hex', 1]] },
  { of: [['tie-mount', 1], ['tie', 1]] },
];
const clampT = (u) => Math.min(1, Math.max(0, u));

/** Chaque pièce tombe à la place la plus basse qu'elle trouve sur les précédentes. Une pièce est une grappe de boules (`q.dots`) ;
    `spot(q, y)` propose une place { x, z, turn } ; `tries` : le nombre d'essais. Rend les positions du centre et l'orientation. */
function pile(items, spot, tries, soft) {
  const laid = [], CELL = 14, grid = new Map(), key = (i, k) => i * 4096 + k;
  return items.map((q) => {
    let best = null;
    for (let n = 0; n < tries; n++) {
      const s = spot(q, best ? best.y : 0); if (!s) continue;
      const dots = q.dots.map((p) => p.clone().applyQuaternion(s.turn));
      let y = 0;
      for (const p of dots) {
        y = Math.max(y, q.r - p.y);
        const X = s.x + p.x, Z = s.z + p.z, ci = Math.floor(X / CELL), ck = Math.floor(Z / CELL);
        for (let i = ci - 1; i <= ci + 1; i++) for (let k = ck - 1; k <= ck + 1; k++) for (const o of grid.get(key(i + 2000, k + 2000)) || []) {
          const R = (q.r + o.r) * soft, f = R * R - (X - o.x) ** 2 - (Z - o.z) ** 2;
          if (f > 0) y = Math.max(y, o.y + Math.sqrt(f) - p.y);
        }
      }
      if (s.fits && !s.fits(y, dots)) y += 60;
      if (!best || y < best.y) best = { y, s, dots };
    }
    for (const p of best.dots) { const o = { x: best.s.x + p.x, y: best.y + p.y, z: best.s.z + p.z, r: q.r }, c = key(Math.floor(o.x / CELL) + 2000, Math.floor(o.z / CELL) + 2000); if (!grid.has(c)) grid.set(c, []); grid.get(c).push(o); }
    laid.push(best);
    return { at: V(best.s.x, best.y, best.s.z), turn: best.s.turn };
  });
}

function pack(kit) {
  const set = stage(kit, { fov: 15 }, V(0, 0, -60), 0, { models: /^$/, shade: 680 }), tools = rig(kit, set), roll = dice(23), ink = set.paint.fresh, items = [], count = new Map(), facts = [];
  for (const s of kit.legacy.steps) for (const l of s.parts) count.set(l.model, (count.get(l.model) || 0) + (l.instances ? l.instances.length : 1));
  const box = carton(kit, BOX); box.position.z = BOX.z; set.scene.add(box);
  const quat = (x, y, z, order = 'XYZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, order));
  const bags = GROUPS.map((g, k) => {
    const x0 = (k - (GROUPS.length - 1) / 2) * PITCH, bag = pouch(31 + k * 13), mine = []; set.scene.add(bag);
    for (const [model, share] of g.of) {
      const probe = kit.parts.get(model).clone(true); probe.position.set(0, 0, 0); probe.quaternion.identity(); probe.scale.setScalar(1000); probe.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(probe), s = b.getSize(V()), c = b.getCenter(V()), e = [s.x, s.y, s.z], thin = Math.min(...e), r = Math.max(1.6, thin / 2), dots = [];
      const steps = e.map((l) => Math.min(6, Math.max(1, Math.round(l / (2.3 * r))))), at = (l, n, i) => (n === 1 ? 0 : (l / 2 - r) * ((2 * i) / (n - 1) - 1));
      for (let i = 0; i < steps[0]; i++) for (let j = 0; j < steps[1]; j++) for (let m = 0; m < steps[2]; m++) dots.push(V(at(s.x, steps[0], i), at(s.y, steps[1], j), at(s.z, steps[2], m)));
      for (let i = 0, n = Math.round((count.get(model) || 0) * share); i < n; i++) mine.push({ model, object: tools.piece(model, new THREE.Matrix4(), ink, 1), c, s, r, dots, long: Math.max(...e), thin: e.indexOf(thin), miss: 0 });
    }
    if (!g.flat && !g.tube) { const big = mine.filter((q) => q.long > 30), small = mine.filter((q) => q.long <= 30); for (let i = small.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [small[i], small[j]] = [small[j], small[i]]; } mine.splice(0, mine.length, ...big, ...small); }
    // Debout dans le sachet : la face mince vers la fenêtre, et rien hors du papier.
    const upright = (q) => (q.thin === 1 ? quat(Math.PI / 2, 0, 0) : q.thin === 0 ? quat(0, Math.PI / 2, 0) : new THREE.Quaternion());
    const tall = (q) => { const v = q.s.clone().applyQuaternion(upright(q)); return Math.abs(v.x) > Math.abs(v.y) ? Math.PI / 2 : 0; }; // les plus longues se tiennent debout
    const inBag = pile(mine, (q, low) => {
      const turn = g.tube ? quat((roll() - 0.5) * 0.05, 0, (roll() - 0.5) * (q.long > 90 ? 0.06 : 0.24)) : q.long > 110 ? quat((roll() - 0.5) * 0.06, 0, (roll() - 0.5) * 0.12 + tall(q)).multiply(upright(q)) : q.long > 26 || low > H * 0.5 ? quat((roll() - 0.5) * 0.25, 0, roll() * 6.3).multiply(upright(q)) : quat(roll() * 6.3, roll() * 6.3, roll() * 6.3);
      const half = q.dots.reduce((a, p) => { const v = p.clone().applyQuaternion(turn); return [Math.max(a[0], Math.abs(v.x)), Math.max(a[1], Math.abs(v.z))]; }, [0, 0]), room = W * 0.44 - q.r - half[0], x = (roll() * 2 - 1) * Math.max(0, room), deep = (DEEP - 3) * Math.sqrt(Math.max(0, 1 - ((Math.abs(x) + half[0] * 0.6) / (W * 0.465)) ** 2));
      if (room < 0 && q.miss++ < 400) return null; // trop large couchée : on la tourne
      return { x, z: (roll() * 2 - 1) * Math.max(0, deep - q.r - half[1]), turn };
    }, g.flat ? 260 : 46, g.tube ? 0.98 : 0.84);
    const reach = (q, i) => q.r + Math.max(...q.dots.map((d) => Math.abs(d.clone().applyQuaternion(inBag[i].turn).y))), full = Math.max(...mine.map((q, i) => inBag[i].at.y + reach(q, i))), pack = Math.min(1, (H * 0.83) / full); // un sachet trop plein se tasse : le zip doit fermer
    mine.forEach((q, i) => { // plus haut, le sachet s'affine : on ramène la pièce vers le milieu
      const a = inBag[i]; let front = 1e9, rear = -1e9;
      q.to = a.at; q.spin = a.turn; { const k = reach(q, i); q.to.y = 1.2 + k + Math.max(0, q.to.y - k) * pack; }
      { let l = 1e9, h = -1e9; for (const d of q.dots) { const x = d.clone().applyQuaternion(a.turn).x; l = Math.min(l, x - q.r); h = Math.max(h, x + q.r); } const m = W * 0.43; q.to.x = THREE.MathUtils.clamp(q.to.x, Math.min(0, -m - l), Math.max(0, m - h)); }
      for (const d of q.dots) { const p = d.clone().applyQuaternion(a.turn), free = bulge((a.at.y + p.y) / H) * Math.sqrt(Math.max(0, 1 - ((a.at.x + p.x) / (W * 0.465)) ** 2)) - q.r - 2.2; front = Math.min(front, free - p.z); rear = Math.max(rear, -free - p.z); }
      q.to.z = front < rear ? (front + rear) / 2 : THREE.MathUtils.clamp(q.to.z, rear, front);
    });
    // En tas devant le sachet, la première à partir au sommet.
    const order = [...mine].reverse(), spread = g.flat ? 56 : g.tube ? 46 : 50, heap = pile(order, (q) => {
      const a = roll() * 6.3, d = spread * Math.sqrt(roll()), turn = g.tube ? quat(0, roll() < 0.8 ? (roll() - 0.5) * 0.9 : roll() * 3, 0).multiply(quat(0, 0, Math.PI / 2)) : q.long > 26 ? quat(0, roll() * 6.3, 0).multiply(quat((roll() - 0.5) * 0.3, 0, (roll() - 0.5) * 0.3)).multiply(q.thin === 1 ? new THREE.Quaternion() : q.thin === 2 ? quat(Math.PI / 2, 0, 0) : quat(0, 0, Math.PI / 2)) : quat(roll() * 6.3, roll() * 6.3, roll() * 6.3);
      return { x: d * Math.cos(a) * (g.tube ? 0.5 : 1), z: (g.flat ? 176 : 160) + d * Math.sin(a) * 1.15, turn };
    }, 9, 0.86);
    order.forEach((q, i) => { q.from = heap[i].at.add(V(x0, 0, 0)); q.lay = heap[i].turn; });
    mine.forEach((q, i) => { q.bag = k; q.at = 0.8 + 0.18 * k + (4.9 * i) / mine.length; items.push(q); });
    facts.push([mine.length, Math.round(Math.max(...mine.map((q) => q.to.y)))]);
    return { bag, x0 };
  });
  const FLY = 1.1, ZIP = Math.max(...items.map((q) => q.at)) + FLY + 0.15, GO = ZIP + 1.0, MOVE = 1.35, floor = 6.5;

  // Ce qui ne va pas dans un sachet : le bloc du lift, l'étui du train, le livret.
  const unit = new THREE.Group(), motor = tools.piece('lift-unit', new THREE.Matrix4(), ink, 1); motor.updateMatrixWorld(true);
  const span = new THREE.Box3().setFromObject(motor), mid = span.getCenter(V()), lift = span.getSize(V());
  motor.move(new THREE.Matrix4().makeTranslation(-mid.x, -span.min.y, -mid.z)); unit.add(motor);
  const train = sleeve(kit, { w: 196, h: 40, d: 44 }), book = booklet(kit, { w: 210, h: 4, d: 148 });
  set.scene.add(unit, train, book);
  facts.push(['lift', lift.toArray().map(Math.round)]);
  const yaw = (y) => quat(0, y, 0), down = quat(-Math.PI / 2, 0, 0), west = yaw(-Math.PI / 2).multiply(down), east = yaw(Math.PI / 2).multiply(down), left = -BOX.w / 2 + 12, flat = floor + DEEP + 1;
  const lying = (x, y, z, turn) => ({ to: V(x, y, BOX.z + z), end: turn });
  const beds = [lying(left, flat, -71, west), lying(left + 402, flat, -71, east), lying(left, flat, 71, west), lying(left + 402, flat, 71, east), lying(left, flat + 50, -71, west), lying(left, flat + 50, 71, west), lying(left + 402, flat + 50, 0, east)]; // quatre sachets au fond, tête-bêche, trois par-dessus
  const sack = (k) => ({ object: bags[k].bag, from: V(bags[k].x0, 0, 0), turn: yaw(0), ...beds[k] });
  const cargo = [
    { object: unit, from: V(-210, 0, 330), turn: yaw(0.12), to: V(BOX.w / 2 - 13 - Math.min(lift.x, lift.z) / 2, floor, BOX.z), end: yaw(lift.x > lift.z ? Math.PI / 2 : 0) },
    { object: train, from: V(22, 0, 326), turn: yaw(-0.06), to: V(BOX.w / 2 - 13 - Math.min(lift.x, lift.z) / 2, floor + lift.y + 0.5, BOX.z), end: yaw(Math.PI / 2) }, // sur le bloc du lift
    sack(0), sack(1), sack(2), sack(3),
    sack(4), sack(5), sack(6),
    { object: book, from: V(272, 0, 318), turn: yaw(-0.1), to: V(-60, floor + 2 * DEEP + 53, BOX.z + 4), end: yaw(0.06) },
  ];
  cargo.forEach((c, i) => { c.at = GO + 0.44 * i + (i === cargo.length - 1 ? 0.3 : 0); });
  // La fermeture, comme un livre : le couvercle se pose à plat, les deux oreilles de son rabat avant se replient, puis le rabat descend devant la boîte et elles entrent dans la fente de chaque coin.
  const SHUT = cargo[cargo.length - 1].at + MOVE + 0.2, FOLD = SHUT + 1.4, PRESS = FOLD + 1.45, CLACK = PRESS + 2.1, END = CLACK + 2.1, AWAY = 1.22, q1 = new THREE.Quaternion(), M = new THREE.Matrix4(), one = V(1, 1, 1), shift = new THREE.Matrix4();
  const pose = (t) => {
    bags.forEach(({ bag }, k) => bag.shape(1 - ramp(t, ZIP + 0.07 * k, ZIP + 0.07 * k + 0.6)));
    for (const c of cargo) {
      const u = (t - c.at) / MOVE, go = smooth((u - 0.1) / 0.72), up = smooth(u / 0.45) - smooth((u - 0.55) / 0.45);
      c.object.position.copy(c.from).lerp(c.to, go).add(V(0, 190 * up, 0));
      c.object.quaternion.copy(c.turn).slerp(c.end, smooth((u - 0.2) / 0.6));
      c.object.updateMatrix();
    }
    for (const q of items) {
      const u = clampT((t - q.at) / FLY), { bag, x0 } = bags[q.bag]; shift.makeTranslation(-q.c.x, -q.c.y, -q.c.z);
      if (u >= 1) { q.object.move(M.compose(q.to, q.spin, one).multiply(shift).premultiply(bag.matrix)); continue; }
      // Elle monte devant le sachet, passe au-dessus de l'ouverture, puis descend dedans.
      const rise = smooth(u / 0.5), over = smooth((u - 0.16) / 0.42), fall = smooth((u - 0.52) / 0.48), high = H + 16 + q.long * 0.5, mouth = V(x0 + THREE.MathUtils.clamp(q.to.x, -30, 30), high, 0);
      const p = V(q.from.x + (mouth.x - q.from.x) * over, q.from.y + (high - q.from.y) * rise, q.from.z * (1 - over));
      p.y += (q.to.y - p.y) * fall;
      if (fall > 0) { const k = smooth((fall - 0.35) / 0.65); p.x = mouth.x + (x0 + q.to.x - mouth.x) * k; p.z = q.to.z * k; }
      q.object.move(M.compose(p, q1.copy(q.lay).slerp(q.spin, over), one).multiply(shift));
    }
    const press = clampT((t - PRESS) / (CLACK - PRESS));
    box.lid(1.95 * (1 - ramp(t, SHUT, FOLD)), 0.12 + (AWAY - 0.12) * ramp(t, SHUT + 0.2, FOLD) - AWAY * smooth(press), ramp(t, FOLD + 0.35, PRESS - 0.1));
    const off = ramp(t, GO - 0.4, GO + 1.6), near = ramp(t, SHUT - 0.1, FOLD + 0.1), end = ramp(t, CLACK + 0.35, CLACK + 1.9), tight = ramp(t, FOLD - 0.35, FOLD + 0.7) * (1 - end);
    const at = V(0, 40, 112).lerp(V(0, 92, 20), ramp(t, 3.8, 6.8)).lerp(V(0, 104, -110), off).lerp(V(60, 92, BOX.z + 110), near).lerp(V(0, 40, BOX.z + 8), end).lerp(V(BOX.w / 2 - 70, 92, BOX.z + 130), tight);
    set.look(at.clone().addScaledVector(V(0.1 + 0.42 * near - 0.32 * end, 0.55 + 0.1 * off - 0.06 * near + 0.56 * end, 1).lerp(V(0.95, 0.5, 1), tight).normalize(), 2840 + 200 * off - 1240 * near - 130 * end - 420 * tight), at);
  };
  return { scene: set.scene, camera: set.camera, pose, info: facts, total: END + 2.2, done: END, blur: 8, fps: 20 };
}

export const PACK = { 'pack-bags': pack };
