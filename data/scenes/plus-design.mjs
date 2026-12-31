/* Le tracé du Legacy Plus : le Legacy Kit, rehaussé par la Height Expansion et allongé par la Length Expansion.
   C'est une implantation proposée par la documentation : build-plus.mjs la monte, la contrôle et compte ses pièces.

   Ce qui change par rapport au Legacy Kit :
     Height   un Lift-Segment-B de plus : la crête monte de 121 mm et avance de 112 mm. Une Platform-C glissée dans la base
              (138 mm) suit cette avance ; deux chevalets de plus portent le lift, et celui de la crête s'allonge.
     Length   la base s'allonge entre le lift et l'Immelmann. La voie y passe deux fois, à l'aller et au retour, sur une
              bosse chaque fois, et ce tronçon tourne : l'Immelmann entier pivote avec lui.
   Le reste (corkscrew, hélice, freinage, courbe finale) ne bouge pas. */

import * as T from '../../assets/vendor/three/three.module.min.js';
import { assemble, V, DEFAULTS } from './build-legacy.mjs';

const rad = (d) => (d * Math.PI) / 180;
const Y = V(0, 1, 0);

export const TURN = 30; // de combien tourne le tronçon ajouté, en degrés
const LINE = ['b', 'c', 'a', 'a', 'a', 'a']; // les plateformes du tronçon
const BEND = LINE.map((t, i) => (i < 2 ? 0 : TURN / (LINE.length - 2) * (i - 1))); // les quatre Platform-A tournent, d'autant chacune

const names = LINE.map((_, i) => `L${i + 1}`);
const over0 = () => {
  const o = { plus: { base: ['M1', 'M2', 'X1', 'M3', 'M4', ...names], page: (n) => (n === 'X1' ? 50 : 60), crest: 'eed' } };
  o['platforms.X1'] = ['c', 0];
  LINE.forEach((t, i) => { o[`platforms.L${i + 1}`] = [t, BEND[i]]; });
  for (const n of ['N1', 'N2', 'N3', 'N4', 'N5']) o[`platforms.${n}`] = [DEFAULTS.platforms[n][0], DEFAULTS.platforms[n][1] + TURN];
  o['branches.E1'] = ['M3', 0, 1];
  o['supports.I3.leg'] = [DEFAULTS.supports.I3.leg[0] + TURN, DEFAULTS.supports.I3.leg[1]];
  const lift = structuredClone(DEFAULTS.lift);
  lift.splice(2, 0, structuredClone(lift[1]));
  o.lift = lift;
  /* La Height : deux chevalets, leurs pieds sur la Platform-C ajoutée. */
  o['feet.T3a'] = ['b', 'X1', 0, -1, 0, 50]; o['feet.T3b'] = ['b', 'X1', 0, 1, 0, 50];
  o['feet.T4a'] = ['c', 'X1', 2, -1, 0, 51]; o['feet.T4b'] = ['c', 'X1', 2, 1, 0, 51];
  o['feet.T2d'] = ['b', 'L2', 0, 1, 0, 12]; // la voie revient par le côté gauche du chevalet : sa jambe de force passe devant
  o['supports.T3'] = { crown: [2, 36] }; o['supports.T4'] = { crown: [3, 50] };
  o['supports.T2'] = { ...DEFAULTS.supports.T2, crown: [5, 35], slack: -6, high: 300, low: 130 };
  o.plus.trestles = [
    { name: 'T3', feet: ['T3a', 'T3b'], legs: 'dbb', bar: 'b', rung: 'c', page: 50 },
    { name: 'T4', feet: ['T4a', 'T4b'], legs: 'ee', bar: 'b', rung: 'd', page: 51 },
  ];
  /* La Length : quatre supports. A1 et A2 portent l'aller, A3 et A4 le retour. */
  o['feet.A2a'] = ['a', 'L5', 0, 1, 0, 61]; o['feet.A2b'] = ['a', 'L5', 0, -1, 0, 61];
  o['feet.A3l'] = ['b', 'L2', 1, -1, 0, 61]; o['feet.A3a'] = ['c', 'L2', 0, -1, 0, 61]; o['feet.A3b'] = ['c', 'L2', 2, -1, 0, 61];
  o['feet.A4'] = ['b', 'L4', 0, -1, 0, 61];
  o.plus.supports = (k) => {
    k.upright('A1', 'L2:1', 'b', 61);
    k.post('L5:0', 61);
    for (const n of ['A2a', 'A2b', 'A3l', 'A3a', 'A3b', 'A4']) k.foot(n);
    for (const [name, base, braces] of [['A2', 'L5:0', [['A2a', 'c', 48], ['A2b', 'c', 48]]], ['A3', 'A3l', [['A3a', 'b', 45], ['A3b', 'b', 45]]]]) {
      k.setTag(`sup:${name}`, 61);
      const r = k.reachB(name, k.footing(base).Q, 'c'), L = k.leg(base, 'c', r.a, r.slack);
      for (const [on, letters, at] of braces) k.brace(`${name} ${on}`, L, on, letters, k.fit(L, on, letters, at));
      k.setTag(`sup:${name}`, 61);
      k.headB(name, r.Q, r.a, r.q, { piece: L.last }, r.q.n);
    }
    k.setTag('sup:A4', 61);
    const f = k.footing('A4'), q = k.facing(f.Q, k.D.heads.A4[0]);
    k.headB('A4', f.Q, Y, q, { piece: f.under, id: 'top', kind: 'Joint-A sur Fundament' }, q.a);
  };
  return o;
};

/* ---------- La voie ----------
   Des tronçons repris tels quels, déplacés avec leur base, et entre eux la courbe la plus souple : la différence troisième
   des points est la plus petite possible, en passant par les têtes (`pins` : { P, roll }). Une ligne : x, y, z, dévers. */
const PITCH = 9.44;
function flat(q, t) { const n = Y.clone().addScaledVector(t, -t.y).normalize(); return n; }
const rollOf = (n, t) => { const u = flat(n, t); return Math.atan2(u.clone().cross(n).dot(t), u.dot(n)); };
const normalOf = (roll, t) => flat(null, t).applyAxisAngle(t, roll);
const tangents = (list) => list.map((q, i) => list[Math.min(list.length - 1, i + 1)].P.clone().sub(list[Math.max(0, i - 1)].P).normalize());

function solveLinear(A, B) {
  const m = A.length, N = A.map((row, i) => [...row, ...B[i]]);
  for (let c = 0; c < m; c++) {
    let p = c;
    for (let r = c + 1; r < m; r++) if (Math.abs(N[r][c]) > Math.abs(N[p][c])) p = r;
    [N[c], N[p]] = [N[p], N[c]];
    for (let r = 0; r < m; r++) if (r !== c) { const k = N[r][c] / N[c][c]; if (k) for (let x = c; x < N[r].length; x++) N[r][x] -= k * N[c][x]; }
  }
  return N.map((row, i) => row.slice(m).map((v) => v / row[i]));
}
/** `before`, `after` : trois points { P, roll } de chaque côté ; `pins` dans l'ordre du parcours. */
export function fill(before, after, pins, tension = 0) {
  const vec = (q) => [q.P.x, q.P.y, q.P.z, (q.roll || 0) * 60];
  const stops = [before[2], ...pins, after[0]];
  let u = [0];
  for (let i = 1; i < stops.length; i++) u.push(u[i - 1] + stops[i].P.distanceTo(stops[i - 1].P) * 1.08);
  let total = u[u.length - 1], n = Math.round(total / PITCH), out;
  for (let pass = 0; pass < 14; pass++) {
    const m = n - 1, at = u.slice(1, -1).map((x) => (x / total) * n); // inconnues : points 1..n-1
    const A = Array.from({ length: m }, () => new Array(m).fill(0)), B = Array.from({ length: m }, () => [0, 0, 0, 0]);
    const known = (i) => (i <= 0 ? vec(before[2 + i]) : i >= n ? vec(after[i - n]) : null);
    const add = (terms, goal, w) => {
      const row = [], rest = goal.map((v) => v * w);
      for (const [i, c] of terms) { const k = known(i); if (k) k.forEach((v, d) => { rest[d] -= v * c * w; }); else row.push([i - 1, c * w]); }
      for (const [a, ca] of row) { for (const [b, cb] of row) A[a][b] += ca * cb; rest.forEach((v, d) => { B[a][d] += ca * v; }); }
    };
    for (let i = -2; i + 3 <= n + 2; i++) add([[i, -1], [i + 1, 3], [i + 2, -3], [i + 3, 1]], [0, 0, 0, 0], 1);
    if (tension) for (let i = -1; i + 1 <= n + 1; i++) add([[i - 1, 1], [i, -2], [i + 1, 1]], [0, 0, 0, 0], tension);
    pins.forEach((pin, k) => {
      const x = at[k], i = Math.floor(x), f = x - i; // cubique par les quatre points voisins
      add([[i - 1, (-f * (f - 1) * (f - 2)) / 6], [i, ((f + 1) * (f - 1) * (f - 2)) / 2], [i + 1, (-(f + 1) * f * (f - 2)) / 2], [i + 2, ((f + 1) * f * (f - 1)) / 6]], vec(pin), 300);
    });
    const X = solveLinear(A, B);
    out = X.map((v) => ({ P: V(v[0], v[1], v[2]), roll: v[3] / 60 }));
    const all = [before[2], ...out, after[0]], s = [0];
    for (let i = 1; i < all.length; i++) s.push(s[i - 1] + all[i].P.distanceTo(all[i - 1].P));
    const old = total;
    u = [0, ...at.map((x) => { const i = Math.floor(x); return s[i] + (s[i + 1] - s[i]) * (x - i); }), s[n]];
    total = s[n];
    const next = Math.round(total / PITCH);
    if (pass < 8) n = next;
    if (Math.abs(old - total) < 0.01 && next === n && pass > 3) break;
  }
  return out;
}

/** Les valeurs qui remplacent celles de mesures.json pour monter le Legacy Plus. */
export function design() {
  const o = over0(), old = assemble({ brakeUp: 0 }), base = assemble({ ...o, brakeUp: 0 }, 'base');
  const lifted = base.liftEnd.P.clone().sub(old.liftEnd.P), slid = V(138.2, 0, 0);
  const from = old.platforms.N1.from, to = base.platforms.N1.from, spin = new T.Matrix4().makeRotationY(rad(TURN));
  const voie = DEFAULTS.voie.map((q) => ({ P: V(q[0], q[1], q[2]), n: V(q[3], q[4], q[5]) }));
  const FRAME = {
    crest: (P) => P.clone().add(lifted), slid: (P) => P.clone().add(slid), kept: (P) => P.clone(),
    turned: (P) => P.clone().sub(from).applyMatrix4(spin).add(to),
  };
  const piece = (a, b, frame) => {
    const list = voie.slice(a, b + 1).map((q) => ({ P: FRAME[frame](q.P), n: frame === 'turned' ? q.n.clone().applyMatrix4(spin) : q.n.clone().normalize() }));
    const t = tangents(list);
    return list.map((q, i) => ({ ...q, roll: rollOf(q.n, t[i]) }));
  };
  const CREST = piece(0, 4, 'crest'), DROP = piece(13, 21, 'slid'), LOOP = piece(35, 97, 'turned'), UNDER = piece(103, 110, 'slid'), REST = piece(124, voie.length - 1, 'kept');
  const head = (P, up, roll = 0) => ({ P: P.clone().add(V(0, up, 0)), roll });
  const floor = (n) => base.floorOf(n).P;
  const pins = {
    out: [head(floor('L2:1'), 23 + 15 + 9.4 + 15.2), head(floor('L5:0'), 23 + 7.5 + 59 + 15 + 32.1)],
    back: [head(base.boltOn('A4'), 32.1), head(base.boltOn('A3l'), 59 + 15 + 32.1)],
  };
  const join = (a, b, p, w) => { // les bouts des tronçons gardés : trois points de chaque côté, leurs dévers sans saut
    const turn = (x, ref) => x + 2 * Math.PI * Math.round((ref - x) / (2 * Math.PI));
    const A = a.slice(-3), B = b.slice(0, 3).map((q) => ({ ...q, roll: turn(q.roll, A[2].roll) }));
    return fill(A, B, p.map((q) => ({ ...q, roll: turn(q.roll, A[2].roll) })), w);
  };
  /* Au droit de la bosse de l'aller, le retour s'écarte assez pour laisser passer la jambe de force. */
  {
    const hill = floor('L5:0'), first = join(LOOP, UNDER, pins.back, 0), by = V(Math.sin(rad(BEND[4])), 0, Math.cos(rad(BEND[4])));
    const q = first.reduce((b, x) => (Math.abs(x.P.clone().sub(hill).dot(V(by.z, 0, -by.x))) < Math.abs(b.P.clone().sub(hill).dot(V(by.z, 0, -by.x))) && x.P.distanceTo(hill) < 200 ? x : b), first[0]);
    pins.back.unshift({ P: q.P.clone().addScaledVector(by, 60 - q.P.clone().sub(hill).dot(by)), roll: q.roll });
  }
  const list = [...CREST, ...join(CREST, DROP, [], 0), ...DROP, ...join(DROP, LOOP, pins.out, 0), ...LOOP, ...join(LOOP, UNDER, pins.back, 0), ...UNDER, ...join(UNDER, REST, [], 0), ...REST];
  const t = tangents(list);
  o.voie = list.map((q, i) => { const n = q.n && !(q.roll === undefined) && q.n.lengthSq() ? q.n : normalOf(q.roll, t[i]); return [...q.P.toArray(), ...n.toArray()]; });

  /* Où sont les têtes sur la nouvelle voie : chacune en face du même endroit de l'ancienne, déplacée avec sa base. */
  const path = assemble({ ...o, brakeUp: 0 }, 'base'), near = (P) => { let b = [1e9, 0]; for (let s = 0; s <= path.PATH[path.PATH.length - 1].s; s += 0.5) { const d = path.on(s).P.distanceTo(P); if (d < b[0]) b = [d, s]; } return b[1]; };
  const group = { U1: 'slid', U2: 'slid', U3: 'slid', I1: 'turned', I2: 'turned', I3: 'turned', I4: 'turned' };
  for (const [name, [s, page]] of Object.entries(DEFAULTS.heads)) o[`heads.${name}`] = [near(FRAME[group[name] || 'kept'](old.on(s).P)), page];
  o['heads.A1'] = [near(pins.out[0].P), 61]; o['heads.A2'] = [near(pins.out[1].P), 61];
  o['heads.A4'] = [near(pins.back[1].P), 61]; o['heads.A3'] = [near(pins.back[2].P), 61];
  o['heads.U1'] = [near(V(628, 309, 0)), 15];
  o.plus.splice = [o['heads.U2'][0], o['heads.I2'][0]]; // où chercher la place du Track-Bridge Up-curved
  o.brake = near(old.on(DEFAULTS.brake).P);
  o.ties = 285 + 60;
  return o;
}
