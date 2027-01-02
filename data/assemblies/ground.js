/* La base d'une voie dessinée pour la documentation : des plateformes du kit accrochées bout à bout sous le tracé, comme sur une
   vraie maquette. Chaque pièce est un maillon de longueur fixe qui tourne librement sur son accroche ; la chaîne est ajustée
   pour que les trous passent sous l'axe des supports. Cotes en millimètres, relevées sur le modèle 3D. */

import { V, BOLT, frame } from './rig.js';

export const FLOOR = 9.9, REACH = { a: 37.6, b: 53.3, c: 78.7, d: 119.8 }, SLOT = 13.6;
const LEN = { a: 45.8, b: 75.2, c: 138.2 }, HOLES = { a: [22.8], b: [37.6], c: [37.6, 69.1, 100.6] }, FIT = { c: 0.8, b: 6, a: 1e9 };
const BRANCH = 21.5; // de la languette d'une Platform-D ou E à son accroche
const flat = (p) => V(p.x, 0, p.z);

/** Le point du sol sous le coude d'un support. */
export const elbow = (q) => flat(q.P.clone().addScaledVector(q.n, -BOLT));

/** Une ligne au sol : des morceaux du tracé [s0, s1], lus sous les coudes, et des points V ; rend des points tous les 2 mm.
    `low` : la voie y est si basse que le tube doit être droit, avec un trou juste dessous. */
export function guide(read, items, deck = FLOOR) {
  const raw = items.flatMap((it) => (Array.isArray(it) ? Array.from({ length: Math.floor((it[1] - it[0]) / 4) + 1 }, (_, i) => { const q = read(it[0] + i * 4), p = elbow(q); p.low = q.P.y - q.n.y * BOLT < deck + 47; return p; }) : [it])), out = [raw[0]];
  for (const p of raw) for (let a = out[out.length - 1], d = a.distanceTo(p), n = Math.floor(d / 2), i = 1; i <= n; i++) { const q = a.clone().lerp(p, i / n); q.low = Boolean(p.low); out.push(q); }
  return out;
}

const nearest = (line, p) => { // le point de la ligne, pas seulement le sommet le plus proche
  const best = corner(line, p), i = line.indexOf(best);
  let out = best, d = best.distanceToSquared(p);
  for (const o of [line[i - 1], line[i + 1]]) if (o) { const v = o.clone().sub(best), u = Math.min(1, Math.max(0, p.clone().sub(best).dot(v) / v.lengthSq())), q = best.clone().addScaledVector(v, u), e = q.distanceToSquared(p); if (e < d) { d = e; out = q; out.low = best.low; } }
  return out;
};
const corner = (line, p) => { let best = line[0], d = 1e18; for (const q of line) { const e = q.distanceToSquared(p); if (e < d) { d = e; best = q; } } return best; };

/** Les plateformes sous la ligne `line`. `end` : l'accroche où la chaîne doit arriver juste. `stock` : ce qu'il y a dans la boîte, { a, b, c }. `fit` : l'écart admis entre une pièce et la ligne, par lettre. Rend { types, joints, off }. */
export function chain(line, end = null, stock = null, fit = FIT) {
  const fits = (types) => !stock || ['a', 'b', 'c'].every((t) => types.filter((x) => x === t).length <= stock[t]);
  const lay = (stop) => {
    const types = [], joints = [line[0].clone()];
    let i = 0;
    while (i < line.length - 1) {
      const p = joints[joints.length - 1];
      let step = null;
      for (const t of ['c', 'b', 'a']) {
        if (!fits(types.concat(t))) continue;
        let j = i;
        while (j < line.length - 1 && line[j].distanceTo(p) < LEN[t]) j++;
        if (line[j].distanceTo(p) < LEN[t] - 2.5 && (t !== 'a' || end)) continue;
        const to = p.clone().addScaledVector(line[j].clone().sub(p).normalize(), LEN[t]), d = to.clone().sub(p).normalize();
        let bow = 0;
        for (let k = i; k <= j; k++) bow = Math.max(bow, Math.abs(line[k].clone().sub(p).cross(d).y));
        if (bow > fit[t]) continue;
        step = { t, to, j };
        break;
      }
      if (!step) break;
      types.push(step.t);
      joints.push(step.to);
      i = step.j;
      if (stop && types.length >= stop) break;
    }
    return { types, joints };
  };
  const settle = (types, joints) => {
    const p = joints.map((q) => q.clone()), n = types.length;
    if (end) p[n].copy(end);
    for (let k = 0; k < 900; k++) {
      types.forEach((t, i) => { for (const h of HOLES[t]) { const at = p[i].clone().lerp(p[i + 1], 1 - h / LEN[t]), to = nearest(line, at), pull = to.clone().sub(at).multiplyScalar(to.low && (!end || k < 400 || t === 'c' || i % 2 === 0) ? (k < 700 ? 0.9 : 0.5) : // une pièce sur deux tombe juste, les autres s'y prêtent
          k < 300 ? 0.3 : 0.01); if (i) p[i].add(pull); if (!end || i < n - 1) p[i + 1].add(pull); } });
      for (let r = 0; r < (k < 700 ? 6 : 50); r++) types.forEach((t, i) => { const d = p[i + 1].clone().sub(p[i]), e = d.length(), a = i ? 1 : 0, b = end && i === n - 1 ? 0 : 1; if (a + b) { d.multiplyScalar((e - LEN[t]) / e / (a + b)); p[i].addScaledVector(d, a); p[i + 1].addScaledVector(d, -b); } });
    }
    for (let r = 0; r < 400; r++) types.forEach((t, i) => { const d = p[i + 1].clone().sub(p[i]), e = d.length(), a = i ? 1 : 0, b = end && i === n - 1 ? 0 : 1; if (a + b) { d.multiplyScalar((e - LEN[t]) / e / (a + b)); p[i].addScaledVector(d, a); p[i + 1].addScaledVector(d, -b); } }); // pour finir, les longueurs exactes
    const miss = types.map((t, i) => Math.max(0, ...HOLES[t].map((h) => { const at = p[i].clone().lerp(p[i + 1], 1 - h / LEN[t]), to = nearest(line, at); return to.low ? to.distanceTo(at) : 0; }))), slack = Math.max(...types.map((t, i) => Math.abs(p[i].distanceTo(p[i + 1]) - LEN[t]))), off = types.map((t, i) => Math.max(...HOLES[t].map((h) => { const at = p[i].clone().lerp(p[i + 1], 1 - h / LEN[t]); return nearest(line, at).distanceTo(at); })));
    return { types, joints: p, off, slack, miss };
  };
  const first = lay();
  if (!end) return settle(first.types, first.joints);
  let best = null; // la fin de chaîne qui tombe juste : quelques suites de pièces, la moins tordue gagne
  const tails = [[]];
  for (const a of 'abc') { tails.push([a]); for (const b of 'abc') { tails.push([a, b]); for (const c of 'ab') tails.push([a, b, c]); } }
  for (let cut = 0; cut <= 3; cut++) for (const tail of tails) {
    const keep = first.types.length - cut;
    if (keep < 1 || !fits(first.types.slice(0, keep).concat(tail))) continue;
    const from = first.joints[keep], sum = tail.reduce((v, t) => v + LEN[t], 0), gap = from.distanceTo(end);
    if (sum < gap - 9 || sum > gap + 9) continue;
    const joints = first.joints.slice(0, keep + 1);
    let run = 0;
    for (const t of tail) { run += LEN[t]; joints.push(from.clone().lerp(end, run / sum)); }
    const s = settle(first.types.slice(0, keep).concat(tail), joints), cost = s.slack * 40 + s.miss.reduce((v, x) => v + Math.min(4, x), 0) * 3 + Math.max(...s.off) + s.off.reduce((v, x) => v + x, 0) * 0.2;
    if (!best || cost < best.cost) best = { ...s, cost };
  }
  if (!best) throw new Error(`base impossible : ${first.types.join('')}, il reste ${Math.round(first.joints[first.joints.length - 1].distanceTo(end))} mm`);
  return best;
}

/** Une ligne droite le long de X, de pièces choisies : le trou de la pièce `k` (une Platform-A) tombe en `x`. */
export function row(types, k, x) {
  const before = types.slice(0, k).reduce((v, t) => v + LEN[t], 0), joints = [V(x - LEN.a + HOLES.a[0] - before, 0, 0)];
  for (const t of types) joints.push(joints[joints.length - 1].clone().add(V(LEN[t], 0, 0)));
  return { types, joints, off: [0] };
}

/** Pose une chaîne : le disque de chaque pièce sous l'œil de la précédente. Rend ses pièces et ses places libres. */
export function lay(tools, { types, joints }) {
  const pieces = [], holes = [];
  types.forEach((t, i) => {
    const eye = joints[i + 1], x = joints[i].clone().sub(eye).normalize(), z = V(-x.z, 0, x.x), body = [joints[i], eye];
    tools.piece(`platform-${t}`, frame(flat(eye), V(0, 1, 0), x));
    pieces.push(body);
    for (const h of HOLES[t]) holes.push({ at: flat(eye).addScaledVector(x, h), side: z, body, slots: {} });
  });
  return { pieces, holes };
}

/** Une Platform-D ou E dans la fente du trou `hole`, du côté `s` ; rend son accroche. */
export function branch(tools, hole, s, model) {
  const out = hole.side.clone().multiplyScalar(s), at = hole.at.clone().addScaledVector(out, SLOT + BRANCH);
  tools.piece(`platform-${model}`, frame(at, V(0, 1, 0), out));
  hole.slots[s] = true;
  return at;
}
