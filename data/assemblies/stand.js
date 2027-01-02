/* Les supports d'une voie dessinée pour la documentation. Chacun se plante dans un trou de la base (ground.js), ou sur un pied
   accroché dans une fente. Une voie basse tient sur un simple poteau, une voie haute sur un chevalet en A. Sa place est cherchée pour que
   ses tubes passent au large de la voie et des autres supports. */

import { V, BOLT, HEAD, clamp, frame, suite } from './rig.js';
import { REACH, SLOT, elbow } from './ground.js';

const TALL = 120, BRACED = 135; // à partir d'où un poteau devient un chevalet, et où un poteau seul prend deux contrefiches
const HEX = 31; // entre deux Fundament
const near = (a, b, p) => { const d = b.clone().sub(a), u = clamp(p.clone().sub(a).dot(d) / d.lengthSq()); return p.distanceTo(a.clone().addScaledVector(d, u)); };
const apart = (a, b) => { let m = 1e9; for (let i = 0; i <= 14; i++) m = Math.min(m, near(b[0], b[1], a[0].clone().lerp(a[1], i / 14)), near(a[0], a[1], b[0].clone().lerp(b[1], i / 14))); return m; };
const low = (p) => V(p.x, 0, p.z);
/** Où un support se pose : le rang de la plateforme, celui de son trou (compté depuis l'entrée), et le côté du pied (1 : à gauche). */
export const seat = (base, hole, side) => { const own = base.holes.filter((h) => h.body === hole.body); return [base.pieces.indexOf(hole.body), own.length - 1 - own.indexOf(hole), side]; };

/** `read(s)` : la voie ; `thin` : ses points ; `spots` : [[abscisse, glissement permis], …] ; `base` : { pieces, holes } de ground.js ;
    `rare` : ce que coûte chaque pied en plus, quand la boîte en a peu ;
    `plain` : pas de chevalet, sa tête demande un collier à embout ; `legs`, `grounds`, `arms` : les tubes, les Fundament et les pieds déjà là, à contourner. */
export function stand(tools, { read, thin, spots, base, legs = [], grounds = [], arms = [], fit = false, tilt = 0, plain = false, rare = {} }) {
  const JUST = 2, off = (L) => { if (!fit) return 0; const { s, miss, price } = suite(L); return Math.max(0, miss - JUST) * 9 * fit + (s.length - 1) * 3 + price * 3; }; // `fit` : des places où un tube du kit tombe juste ; un nombre plus grand le demande plus fort
  const skipped = [], held = [], placed = [], braces = [], bare = [], why = [], seats = grounds.map(low);
  const soft = thin.map((q) => ({ s: q.s, P: q.P.clone().addScaledVector(q.n, 4) }));
  // Toutes les places : les trous, et le bout des quatre pieds de part et d'autre.
  const places = base.holes.flatMap((hole) => [{ hole, at: hole.at, y: tools.deck, cost: 0 }, ...[1, -1].flatMap((s) => Object.keys(REACH).map((foot, k) => ({ hole, s, foot, at: hole.at.clone().addScaledVector(hole.side, s * (SLOT + REACH[foot])), root: hole.at.clone().addScaledVector(hole.side, s * SLOT), y: tools.seat, cost: 14 + 5 * k + (rare[foot] || 0) })))]);
  for (const p of places) p.solid = !p.foot || base.pieces.every((b) => { const d = near(b[0], b[1], p.at); return b === p.hole.body || (d > 34 && near(b[0], b[1], p.root.clone().lerp(p.at, 0.6)) > 24); });
  const free = (p) => p.solid && (p.foot ? !p.hole.slots[p.s] : !p.hole.used) && seats.every((o) => o.distanceTo(p.at) >= HEX && (!p.foot || near(p.root, p.at, o) > 22 || o.distanceTo(p.hole.at) < 1)) && arms.every((a) => near(a[0], a[1], p.at) > 21 && (!p.foot || apart(a, [p.root, p.at]) > 12));
  const take = (p) => {
    if (p.foot) { p.hole.slots[p.s] = true; arms.push([p.root, p.at]); tools.piece(`foot-${p.foot}`, frame(p.at.clone().setY(0), V(0, 1, 0), p.hole.side.clone().multiplyScalar(p.s))); } else p.hole.used = true;
    seats.push(p.at);
    return p.at.clone().setY(p.y);
  };
  const plan = []; // la fiche de chaque support : { s, y, kind, tubes, foot, braces, at }, pour data/figures.json
  const where = (p) => seat(base, p.hole, p.foot ? p.s : 0), mark = tools.mark || (() => {});
  const clearOf = (a, b, s, skip) => { let m = 1e9; for (const q of soft) if (Math.abs(q.s - s) > skip) m = Math.min(m, near(a, b, q.P)); return m; };

  /** Un chevalet : deux jambes symétriques, une barre entre elles, et la tête sur un collier qui tourne avec la pente. */
  const trestle = (s, slip) => {
    let best = null;
    for (let d = 0; d <= slip; d += 2) for (const x of d ? [s - d, s + d] : [s]) {
      const q = read(x), top = q.P.clone().addScaledVector(q.n, -32.6), b = V(-q.t.z, 0, q.t.x);
      const wide = q.n.y < 0 ? 26 : 19; // voie à l'envers : le train passe entre les jambes, la barre est plus longue
      if (top.y < TALL || b.length() < 0.02) continue;
      b.normalize();
      if (Math.abs(q.n.dot(b)) > 0.04) continue; // voie penchée : la barre ne serait plus à plat
      for (const hole of base.holes) {
        const lean = low(hole.at).distanceTo(low(top));
        if (lean > 17 || Math.abs(hole.side.dot(b)) < 0.995) continue;
        const good = Object.keys(REACH).reduce((p, m) => (Math.abs(REACH[m] + SLOT - top.y * 0.36) < Math.abs(REACH[p] + SLOT - top.y * 0.36) ? m : p));
        for (const foot of fit ? Object.keys(REACH).filter((m) => (REACH[m] + SLOT) / top.y > 0.25 && (REACH[m] + SLOT) / top.y < 0.56) : [good]) {
        const pair = [1, -1].map((side) => places.find((p) => p.hole === hole && p.s === side && p.foot === foot));
        if (!pair.every(free)) continue;
        const ways = pair.map((p) => { const w = hole.side.clone().multiplyScalar(p.s); return { p, w, leg: [p.at.clone().setY(tools.seat + 13.1), top.clone().addScaledVector(w, wide)] }; });
        if (ways.some(({ leg }) => clearOf(leg[0], leg[1], q.s, 40) < 24 || legs.some((l) => apart(l, leg) < 15))) continue;
        const cost = lean + Math.abs(x - s) * 0.5 + off(ways[0].leg[0].distanceTo(ways[0].leg[1]) - 15) + (foot === good ? 0 : 12);
        if (!best || cost < best.cost) best = { cost, q, top, ways, wide };
        }
      }
    }
    if (!best) return false;
    const { q, top, ways } = best;
    for (const { p, w, leg } of ways) {
      const u = leg[1].clone().sub(leg[0]).normalize();
      tools.base(take(p));
      tools.hinge(leg[0], V(0, -1, 0), u);
      tools.hinge(leg[1], u.clone().negate(), w.clone().negate());
      tools.tube(leg[0].clone().addScaledVector(u, 7.5), leg[1].clone().addScaledVector(u, -7.5), undefined, fit && suite(leg[0].distanceTo(leg[1]) - 15).s);
      legs.push(leg);
    }
    const [a, b] = ways.map(({ w }) => top.clone().addScaledVector(w, best.wide - 7.5));
    tools.tube(a, b, undefined, best.wide > 19 ? 'b' : 'a');
    tools.piece('joint-f', frame(top, ways[0].w, q.n));
    tools.piece('tie-mount', frame(q.P, q.n, q.t));
    tools.piece('hub-b', frame(q.P.clone().addScaledVector(q.n, -HEAD), q.n, q.t));
    held.push(Math.round(q.s));
    const two = ways.map(({ leg }) => suite(leg[0].distanceTo(leg[1]) - 15).s); // les deux jambes : une seule suite, sauf si l'une est plus longue
    plan.push({ s: q.s, y: q.P.y, kind: 'frame', tubes: two[0], ...(two[1] !== two[0] && { other: two[1] }), bar: best.wide > 19 ? 'b' : 'a', foot: ways[0].p.foot, at: where(ways[0].p) });
    return true;
  };

  /** La forme du support et la longueur de son tube : droit dans un Track-C, debout sous un coude, penché entre deux coudes, ou sans tube. */
  const shape = (q, p, top, tall, r) => {
    const sole = p.y > 5 ? tools.sole : p.y + tools.sole, hub = q.P.clone().addScaledVector(q.n, -HEAD), list = [];
    if (q.n.y > 0.999 && Math.hypot(hub.x - p.at.x, hub.z - p.at.z) < 1.5) list.push(['post', hub.y - sole]);
    if (r < 1.5) list.push(['elbow', top.y - 7.5 - sole]); else list.push(['lean', tall - 15]);
    if (tilt && (r >= 1.5 || list[0][0] !== 'post')) { // dans l'axe de la tête : un Track-C au bout du tube, et un seul coude, en bas
      const u = hub.clone().sub(p.at).setY(hub.y - p.y - 13.1), L = u.length();
      if (u.angleTo(q.n) < 0.075 && L > 20) list.push(['tilt', L - 7.5]);
    }
    if (!fit) return { kind: list[0][0], L: list[0][1], extra: 0 };
    const best = list.map(([kind, L]) => ({ kind, L, extra: off(L) - (kind === 'tilt' || (tilt && kind === 'post') ? tilt : 0) })).reduce((a, b) => (b.extra < a.extra ? b : a)), gap = Math.abs(top.y - p.y - 13.1);
    return r < 1.5 && gap < 2.5 && gap * 4 < best.extra ? { kind: 'stub', L: 0, extra: gap * 4 } : best;
  };
  const place = (s, slip) => {
    let best = null;
    const test = (q, p, plumb) => {
      const top = q.P.clone().addScaledVector(q.n, -BOLT), foot = p.at.clone().setY(p.y + 13), u = top.clone().sub(foot), tall = u.length(), r = Math.hypot(u.x, u.z);
      if (!plumb) { if (tall < 34 || r > 190) return; u.normalize(); if (u.y < 0.72 || (r > 2 && u.dot(q.n) < -0.2)) return; }
      const rough = r * 1.1 + p.cost + tall * 0.25 + Math.abs(q.s - s) * 0.8 + (1 - q.n.y) * 60 + shape(q, p, top, tall, r).extra;
      if (best && rough >= best.cost) return;
      if (!free(p)) return;
      const clear = clearOf(foot, top, q.s, 46);
      if (clear < 27 || legs.some((l) => apart(l, [foot, top]) < 15)) return;
      const cost = rough + Math.max(0, 40 - clear) * 2;
      if (!best || cost < best.cost) best = { cost, q, p, foot, top };
    };
    // Droit au-dessus d'une place : l'abscisse où le coude passe juste dessus.
    for (const p of places) {
      let q = null, d = 1e9;
      for (let x = s - slip; x <= s + slip; x += 6) { const e = elbow(read(x)).distanceTo(p.at); if (e < d) { d = e; q = x; } }
      if (d > 8) continue;
      for (let h = 3; h > 0.05; h /= 2) for (const x of [q - h, q + h]) { const e = elbow(read(x)).distanceTo(p.at); if (e < d) { d = e; q = x; } }
      const at = read(q);
      if (d < 1.45 && at.n.y > 0.3) test(at, p, true);
    }
    for (let d = 0; d <= slip; d += fit ? 4 : 10) for (const x of d ? [s - d, s + d] : [s]) { const q = read(x); if (q.n.y >= -0.35) for (const p of places) test(q, p, false); }
    if (!best) { const e = read(s); skipped.push(Math.round(s)); why.push(places.filter((p) => p.at.distanceTo(elbow(e)) < 75 && !p.foot).map((p) => [p.at.x, p.at.z, elbow(e).distanceTo(p.at), clearOf(p.at.clone().setY(23), e.P.clone().addScaledVector(e.n, -BOLT), s, 46), free(p)].map((v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v)).join('/'))); return; }
    held.push(Math.round(best.q.s));
    best.g = take(best.p);
    legs.push([best.foot, best.top]);
    placed.push(best);
    const form = shape(best.q, best.p, best.top, best.top.distanceTo(best.foot), Math.hypot(best.top.x - best.p.at.x, best.top.z - best.p.at.z));
    best.sheet = { s: best.q.s, y: best.q.P.y, kind: form.kind, tubes: form.L ? suite(form.L).s : '', foot: best.p.foot, braces: [], at: where(best.p) };
    plan.push(best.sheet);
    tools.support({ ...best.q, n: best.q.n.clone() }, best.g, undefined, fit && form.kind);
  };
  spots.forEach(([s, slip], i) => { mark(`s${i}`); if (plain || !trestle(s, slip)) place(s, slip); });

  const strut = ([foot, top], [low, K]) => { const a = top.clone().sub(foot).normalize(), e = low.clone().sub(K); e.addScaledVector(a, -e.dot(a)).normalize(); return K.clone().addScaledVector(e, 14.7).distanceTo(low) - 15; };
  // Les contrefiches des poteaux hauts : deux jambes, de part et d'autre, chacune d'une place libre à un collier sous la tête.
  for (const p of placed) {
    const post = [p.foot, p.top], tall = p.top.distanceTo(p.foot), own = legs.find((l) => l[0] === p.foot), want = Math.min(125, 25 + tall * 0.32), put = [];
    if (tall <= BRACED) continue;
    for (const drop0 of [26, 40]) {
      const drops = fit ? Array.from({ length: 13 }, (_, i) => drop0 + i * 2.5) : [drop0];
      let best = null;
      for (const c of places) {
        const out = low(c.at).sub(low(p.foot)), r = out.length();
        if (r < 28 || r > 165) continue;
        const angle = put.length ? out.angleTo(put[0]) : Math.PI, cost = Math.abs(r - want) * 0.5 + (Math.PI - angle) * 26 + c.cost * 0.4;
        if (angle < 1.3 || (best && cost >= best.cost) || !free(c)) continue;
        for (const drop of drops) {
        const leg = [c.at.clone().setY(c.y + 13), p.foot.clone().lerp(p.top, 1 - drop / tall)];
        if (leg[1].clone().sub(leg[0]).normalize().y < 0.6) continue; // jamais presque à plat
        if (clearOf(leg[0], leg[1], p.q.s, 40) < 25 || legs.some((l) => l !== own && apart(l, leg) < 14)) continue;
        if (braces.some((l) => apart(l, leg) < 13 && !(l.post === own && l[1].distanceTo(leg[1]) < 20 && l[0].distanceTo(leg[0]) > 50))) continue;
        const all = cost + (fit ? off(strut(post, leg)) : 0);
        if (!best || all < best.cost) best = { cost: all, c, out, leg, drop };
        }
      }
      if (!best) continue;
      put.push(best.out);
      mark(`b${placed.indexOf(p)}`);
      tools.brace(post, take(best.c), tall - best.drop, undefined, fit);
      p.sheet.braces.push([suite(strut(post, best.leg)).s, best.c.foot, where(best.c)]);
      best.leg.post = own;
      braces.push(best.leg);
    }
    if (put.length < 2) bare.push([Math.round(p.q.s), Math.round(tall), put.length]);
  }
  return { held, skipped, bare, why, seats, plan: plan.sort((a, b) => a.s - b.s) };
}
