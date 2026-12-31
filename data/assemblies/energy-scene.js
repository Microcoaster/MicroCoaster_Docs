/* La boucle de l'énergie (directive ::assembly) :
     energy-swing   le train, lâché d'une hauteur, remonte en face un peu moins haut, revient, et ainsi de suite
   Une descente et une montée symétriques. À chaque traversée, un cinquième de l'énergie est perdu, la valeur prise en exemple
   sur la page de la physique. Un trait marque la hauteur atteinte ; les jauges h et v suivent la hauteur et la vitesse du
   milieu du train. Le temps est ralenti. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, ACCENT, clamp, smooth, ramp, rig, draw, reader, open } from './rig.js';

const LOW = 62, FALL = 268, KEEP = 0.8, LOSSES = 3, SLOW = 0.25; // la voie au plus bas, la hauteur de départ, ce qui reste, les traversées, le ralenti

function swing(kit) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 620 }), { scene, camera, look } = set, tools = rig(kit, set);
  // La voie : une pente, un creux large, la pente d'en face. On la dessine depuis le creux, puis on la retourne.
  const SLOPE = 0.72, R = 270, EASE = 90, k = 1 / R, arc = (SLOPE - k * EASE / 2) * R;
  const half = draw(V(0, LOW, 0), 0, [[arc, k, k], [EASE, k, 0], [330, 0, 0]]), L = half[half.length - 1].s;
  const list = half.slice(1).reverse().map((q) => ({ P: V(-q.P.x, q.P.y, 0), t: V(q.t.x, -q.t.y, 0), n: V(-q.n.x, q.n.y, 0), s: L - q.s, k: q.k })).concat(half.map((q) => ({ ...q, s: L + q.s })));
  const read = reader(list), every = list.filter((q, i) => i % 6 === 0 || i === list.length - 1);
  tools.track(every, { length: 2 * L, at: (u) => read(u * 2 * L) });
  // Les supports, debout sous la voie, un trou de plateforme pour chacun.
  const names = 'bbbbbbbbbbbb', { seats } = tools.line((-75.2 * names.length) / 2, names);
  const posts = new Set([0, 1, 2, 3, 5, 6, 8, 9, 10, 11]);
  seats.forEach((seat, i) => {
    if (!posts.has(i)) return;
    // Le point de la voie dont le coude tombe à l'aplomb du trou.
    let lo = 0, hi = 2 * L;
    for (let j = 0; j < 40; j++) { const m = (lo + hi) / 2, q = read(m); if (q.P.x - q.n.x * 32.1 < seat.x) lo = m; else hi = m; }
    const s = (lo + hi) / 2;
    if (s > 12 && s < 2 * L - 12) tools.support(read(s), seat);
  });

  // La chute, sans les pertes d'une montée à l'autre : le milieu du train, en temps ralenti.
  const train = tools.train(), line = open(kit, list), cars = kit.legacy.train, MID = 62, height = (s) => (read(s + 45).P.y + read(s).P.y + read(s - 45).P.y) / 3 - (read(L + 45).P.y + LOW + read(L - 45).P.y) / 3;
  const where = (h) => { let lo = 0, hi = L; for (let j = 0; j < 40; j++) { const m = (lo + hi) / 2; if (height(m) > h) lo = m; else hi = m; } return lo; };
  const DT = 0.002, G = 9810, table = [], tops = [];
  let s = where(FALL), way = 1, E = FALL, HOLD = 1.0;
  tops.push({ t: HOLD, s, h: FALL });
  for (let i = 0; i < HOLD / DT; i++) table.push([s, 0]);
  for (let n = 0; n < LOSSES; n++) {
    const from = s, next = E * KEEP, goal = 2 * L - where(next), to = way > 0 ? goal : 2 * L - goal, all = Math.abs(to - from);
    let v = 0, guard = 0;
    while (guard++ < 200000) {
      const u = clamp(Math.abs(s - from) / all), now = E + (next - E) * u; // les pertes s'étalent le long de la voie
      v = Math.sqrt(Math.max(0, 2 * G * (now - height(s))));
      const rest = Math.abs(to - s);
      if (rest < 0.05) break;
      s += way * Math.min(rest, Math.max(v, 14) * DT * SLOW);
      table.push([s, v]);
    }
    s = to;
    E = next;
    way = -way;
    tops.push({ t: table.length * DT, s, h: E });
    for (let i = 0; i < (n === LOSSES - 1 ? 1.6 : 0.22) / DT; i++) table.push([s, 0]);
  }
  const total = table.length * DT, still = tops[1].t + 0.2;

  // Les traits de hauteur : du côté d'où part le train jusqu'à la pente d'en face.
  const zero = LOW, marks = tops.map((q, i) => {
    const y = zero + q.h, x = Math.abs(where(q.h) - L), a = read(where(q.h)).P.x, m = new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true });
    const bar = new THREE.Group();
    for (let d = a + 14; d < -a - 10; d += 15) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 9, 10), m); b.rotation.z = Math.PI / 2; b.position.set(d, y + 3, 0); bar.add(b); }
    scene.add(bar);
    return { m, bar, from: q.t, x };
  });

  // Les deux jauges, devant le creux : h la hauteur, v la vitesse.
  const gauge = (x, letter, color) => {
    const g = new THREE.Group(), W = 14, H = 76;
    const pane = (w, h, r) => { const p = new THREE.Shape(), a = w / 2; p.moveTo(-a + r, 0).lineTo(a - r, 0).absarc(a - r, r, r, -Math.PI / 2, 0).lineTo(a, h - r).absarc(a - r, h - r, r, 0, Math.PI / 2).lineTo(-a + r, h).absarc(-a + r, h - r, r, Math.PI / 2, Math.PI).lineTo(-a, r).absarc(-a + r, r, r, Math.PI, 1.5 * Math.PI); return new THREE.ShapeGeometry(p, 20); };
    const flat = (c, order) => new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, toneMapped: false, opacity: order === 30 ? 0.85 : 1 });
    const back = new THREE.Mesh(pane(W, H, W / 2), flat(0xffffff, 30)), ink = flat(color, 31), fill = new THREE.Mesh(new THREE.BufferGeometry(), ink);
    back.renderOrder = 30;
    fill.renderOrder = 31;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const d = c.getContext('2d');
    d.font = 'italic 600 92px Georgia, serif';
    d.textAlign = 'center';
    d.textBaseline = 'alphabetic';
    d.fillStyle = '#17181b';
    d.fillText(letter, 64, 92);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const name = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false }));
    name.position.set(0, -15, 0);
    name.renderOrder = 32;
    g.add(back, fill, name);
    g.position.set(x, 117, 0);
    scene.add(g);
    return (u) => { fill.geometry.dispose(); fill.geometry = pane(W - 4, Math.max(W - 4, (H - 4) * u), (W - 4) / 2); fill.position.y = 2; };
  };
  const showH = gauge(-17, 'h', kit.INK.fresh), showV = gauge(17, 'v', ACCENT), VMAX = Math.sqrt(2 * G * FALL);
  const pose = (time) => {
    const t = time >= total ? still : time, [at, v] = table[Math.min(table.length - 1, Math.floor(t / DT))];
    train.place(line.poses(at + MID, cars));
    marks.forEach(({ m, bar, from }) => { m.opacity = ramp(t, from - 0.05, from + 0.3); bar.visible = m.opacity > 0; });
    showH(clamp(height(at) / FALL));
    showV(v / VMAX);
    const c = V(-4, 190, 0);
    look(c.clone().addScaledVector(V(-0.26, 0.2, 1).normalize(), 2440), c);
  };
  return { scene, camera, pose, total, done: total, blur: 8, fps: 20, info: { L, tops } };
}

export const ENERGY = { 'energy-swing': swing };
