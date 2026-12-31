/* Les supports d'une voie dessinée pour la documentation : chacun monte d'une plateforme jusqu'à une tête, avec deux contrefiches dès
   qu'il est haut. Sa place est cherchée pour que ses tubes passent au large de la voie et des autres supports. */

import { V, BOLT, clamp, frame } from './rig.js';

export const FLOOR = 9.9;

/** Distance d'un point à un segment. */
const near = (a, b, p) => { const d = b.clone().sub(a), u = clamp(p.clone().sub(a).dot(d) / d.lengthSq()); return p.distanceTo(a.clone().addScaledVector(d, u)); };

/** `read(s)` : la voie ; `thin` : ses points ; `spots` : [[abscisse, glissements permis], …] ; `legs`, `grounds` : les tubes et les pieds
    déjà là, à contourner. Rend ce qui est posé, les abscisses sans place, et les hauts poteaux restés sans contrefiche. */
export function stand(tools, { read, thin, spots, legs = [], grounds = [] }) {
  const skipped = [], held = [], placed = [], braces = [], bare = [], feet = [], first = legs.length, firstG = grounds.length;
  const place = (s, slip) => {
    let best = null;
    for (const d of slip) {
      const q = read(s + d);
      if (q.n.y < -0.35) continue;
      const top = q.P.clone().addScaledVector(q.n, -BOLT);
      for (let r = 0; r <= 190; r += 10) for (let a = 0; a < (r ? 24 : 1); a++) {
        const g = V(top.x + r * Math.cos((a * Math.PI) / 12), FLOOR, top.z + r * Math.sin((a * Math.PI) / 12)), foot = g.clone().setY(FLOOR + 13), u = top.clone().sub(foot), tall = u.length();
        if (tall < 34 && r > 2) continue;
        u.normalize();
        const plumb = !r && q.n.y > 0.999; // voie à plat : un tube droit, sans coude, qui peut être très court
        if ((u.y < 0.72 && !plumb) || (r > 2 && u.dot(q.n) < -0.2)) continue;
        if (grounds.some((o) => o.distanceTo(g) < 56)) continue;
        let clear = 1e9;
        for (const p of thin) if (Math.abs(p.s - q.s) > 46) clear = Math.min(clear, near(foot, top, p.P.clone().addScaledVector(p.n, 4)));
        if (clear < 27) continue;
        if (legs.some(([b, t]) => { for (let i = 0; i <= 12; i++) if (near(b, t, foot.clone().lerp(top, i / 12)) < 15) return true; return false; })) continue;
        const cost = r * 0.8 + tall * 0.25 + Math.abs(d) * 0.8 + (1 - q.n.y) * 60 + Math.max(0, 40 - clear) * 2;
        if (!best || cost < best.cost) best = { cost, q, g, foot, top };
      }
    }
    if (!best) { skipped.push(Math.round(s)); return; }
    held.push(Math.round(best.q.s));
    grounds.push(best.g);
    legs.push([best.foot, best.top]);
    placed.push(best);
  };
  for (const [s, slip] of spots) place(s, slip);

  /* Les poteaux hauts ont leurs contrefiches, comme dans le kit : deux pieds de part et d'autre d'une Platform-A, une jambe sur
     chacun, un collier sous la tête. La plateforme tourne pour que les jambes passent au large de la voie et des autres supports. */
  const REACH = { a: 37.6, b: 53.3, c: 78.7, d: 119.8 }, apart = (a, b) => { let m = 1e9; for (let i = 0; i <= 14; i++) m = Math.min(m, near(b[0], b[1], a[0].clone().lerp(a[1], i / 14))); return m; };
  placed.forEach((p, i) => {
    const post = [p.foot, p.top], tall = p.top.distanceTo(p.foot), want = tall > 210 ? 'dcb' : tall > 130 ? 'cbd' : 'bac', along = V(p.q.t.x, 0, p.q.t.z);
    if (along.lengthSq() < 0.05) along.set(1, 0, 0);
    along.normalize();
    let best = null;
    if (tall > 84) for (let r = 0; r < 12; r++) for (const [rank, l] of [...want].entries()) {
      const dir = along.clone().applyAxisAngle(V(0, 1, 0), (r * Math.PI) / 12), side = V(-dir.z, 0, dir.x), spots = [1, -1].map((s) => p.g.clone().setY(4).addScaledVector(side, s * (13.6 + REACH[l])));
      const ks = [tall - 26, tall - 40], legs2 = spots.map((g, j) => { const low = g.clone().add(V(0, 13, 0)); return [low, p.foot.clone().lerp(p.top, ks[j] / tall)]; });
      let clear = 1e9, room = 1e9;
      for (const leg of legs2) {
        for (const q of thin) if (Math.abs(q.s - p.q.s) > 40) clear = Math.min(clear, near(leg[0], leg[1], q.P.clone().addScaledVector(q.n, 4)));
        legs.forEach((o, j) => { if (j !== i + first) room = Math.min(room, apart(leg, o)); });
        braces.forEach((o) => { room = Math.min(room, apart(leg, o)); });
      }
      for (const g of spots) grounds.forEach((o, j) => { if (j !== i + firstG) room = Math.min(room, g.distanceTo(o.clone().setY(4)) - 26); });
      if (clear < 25 || room < 14) continue;
      const cost = Math.min(r, 12 - r) * 1.2 + rank * 5;
      if (!best || cost < best.cost) best = { cost, dir, side, l, spots, ks, legs2 };
    }
    const dir = best ? best.dir : V(1, 0, 0);
    tools.piece('platform-a', frame(V(p.g.x, 0, p.g.z).addScaledVector(dir, -22.8), V(0, 1, 0), dir));
    tools.support({ ...p.q, n: p.q.n.clone() }, p.g);
    if (!best) { if (tall > 84) bare.push(Math.round(tall)); return; }
    best.spots.forEach((g, j) => { tools.piece(`foot-${best.l}`, frame(g.clone().setY(0), V(0, 1, 0), best.side.clone().multiplyScalar(j ? -1 : 1))); braces.push(tools.brace(post, g, best.ks[j])); feet.push(g); });
  });
  return { held, skipped, bare, grounds, feet };
}
