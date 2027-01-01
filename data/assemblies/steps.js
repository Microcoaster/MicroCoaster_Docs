/* Le montage d'un circuit proposé, vue par vue (directive ::build, rubrique « Le montage » de sa page) :
     1           le circuit fini
     2           ce qu'on garde du manuel : le bloc, le lift et ses chevalets
     3           la base, chaque plateforme avec son numéro et sa lettre
     4 et plus   les supports, quatre ou cinq par vue, avec leur numéro et la lettre de chaque tube
   Les vues sont celles de assets/js/scene.js ; leurs images (assets/img/manual/<id>3d) viennent de `render.mjs --plates <id>`. */

import * as THREE from '/vendor/three/three.module.min.js';
import { V } from './rig.js';

const LENGTH = { a: 23, b: 37, c: 59, d: 96, e: 156 }, LATER = 99, FOV = 15, RATIO = 1.6, FILL = 0.84;
const r1 = (v) => Math.round(v * 10) / 10;

/** La caméra qui tient tous les points, vue depuis `eye`. */
function fit(points, eye) {
  const back = eye.clone().normalize(), f = back.clone().negate(), r = f.clone().cross(V(0, 1, 0)).normalize(), u = r.clone().cross(f), tv = Math.tan((FOV * Math.PI) / 360) * FILL, th = tv * RATIO;
  const target = new THREE.Box3().setFromPoints(points).getCenter(V());
  let d = 0;
  for (let pass = 0; pass < 8; pass++) {
    const q = points.map((p) => p.clone().sub(target)).map((p) => [p.dot(r), p.dot(u), p.dot(f)]);
    d = Math.max(...q.map(([x, y, z]) => Math.max(Math.abs(x) / th, Math.abs(y) / tv) - z));
    const X = q.map(([x, , z]) => x / (z + d)), Y = q.map(([, y, z]) => y / (z + d));
    target.addScaledVector(r, ((Math.min(...X) + Math.max(...X)) / 2) * d).addScaledVector(u, ((Math.min(...Y) + Math.max(...Y)) / 2) * d);
  }
  return { fov: FOV, camera: target.clone().addScaledVector(back, d).toArray().map(r1), target: target.toArray().map(r1) };
}

/** `n` numéros partagés en suites égales, de `most` au plus : [[premier, dernier], …]. */
const share = (n, most) => { const k = Math.ceil(n / most); return Array.from({ length: k }, (_, i) => [Math.round((i * n) / k) + 1, Math.round(((i + 1) * n) / k)]); };

/** `made` : les pièces posées ; `marks` : [rang de la première pièce, nom] de chaque support ; `plan` : leurs fiches ; `read` : la voie ;
    `pieces` : les deux bouts de chaque plateforme ; `lines` : les lignes de la base (une Platform-D finit une ligne accrochée, une Platform-E la commence) ; `line` : met une pièce au format de la vue. Rend { base, supports, plates, later }. */
export function steps({ made, marks, plan, read, pieces, lines, back, line, fixed, eye }) {
  const flat = made.filter((o) => /^platform/.test(o.model)), spot = (o) => V().setFromMatrixPosition(o.holder.matrix), list = flat.filter((o) => !/-[de]$/.test(o.model));
  if (list.length !== pieces.length) throw new Error(`plateformes : ${list.length} pièces, ${pieces.length} numéros`);

  // À quel support appartient chaque pièce : un repère par support, puis un par contrefiche, rattaché au poteau qu'elle tient.
  const first = flat.length, groups = [], posts = [];
  marks.forEach(([from, name], i) => {
    const own = made.slice(from, i + 1 < marks.length ? marks[i + 1][0] : made.length);
    if (/^b/.test(name)) return posts[Number(name.slice(1))].push(...own);
    if (!own.length) return null;
    groups.push(own);
    if (!own.some((o) => o.model === 'joint-f')) posts.push(own);
    return null;
  });
  if (groups.length !== plan.length || marks[0][0] !== first) throw new Error(`supports : ${groups.length} posés, ${plan.length} fiches`);
  const rank = new Map(groups.map((own) => { const p = spot(own.find((o) => o.model === 'tie-mount')); return [own, plan.reduce((best, s, i) => (read(s.s).P.distanceTo(p) < read(plan[best].s).P.distanceTo(p) ? i : best), 0)]; }));
  groups.sort((a, b) => rank.get(a) - rank.get(b));
  if (groups.some((g, i) => rank.get(g) !== i)) throw new Error('deux supports ont le même numéro');

  let order = 0;
  const entry = (o, plate) => { const x = /^support-(.)$/.exec(o.model); return { ...line(o), order: [order++], plate, ...(x && { letter: x[1].toUpperCase(), length: LENGTH[x[1]] }) }; };
  // Les numéros suivent l'ordre de pose. Une longue base se partage entre plusieurs vues, pour que ses numéros se lisent.
  const N = pieces.length, number = new Map(list.map((o, i) => [o, back ? N - i : i + 1])), lays = share(N, 27),
    span = (kinds) => { let n = 0; for (const [kind, types] of lines) { if (kinds.includes(kind)) return [n + 1, n + types.length]; n += types.length; } return [N, N]; },
    turn = (o) => { const n = number.get(o) || (/-d$/.test(o.model) ? span(['before', 'bend', 'inner'])[1] : span(['after', 'rest', 'inner'])[0]); return 3 + lays.findIndex(([, last]) => n <= last); };
  const base = flat.map((o) => entry(o, turn(o))), supports = [];
  order = 0;

  const middle = pieces.reduce((c, [a, b]) => c.add(a).add(b), V()).divideScalar(N * 2), feet = (own) => own.filter((o) => /^(base-hex|foot)/.test(o.model)).map(spot);
  const around = (i) => pieces[i].flatMap((p) => [V(p.x - 22, 0, p.z), V(p.x + 22, 0, p.z), V(p.x, 0, p.z - 22), V(p.x, 0, p.z + 22)]), ranks = list.map((_, i) => i);
  const plates = [
    { n: 2, ...fit(fixed, V(eye.x, 0.55, eye.z)) },
    ...lays.map(([x, y], k) => { const own = ranks.filter((i) => number.get(list[i]) >= x && number.get(list[i]) <= y); return { n: 3 + k, ...fit(own.flatMap(around), V(eye.x * 0.5, 1.5, eye.z * 0.8)), tags: own.map((i) => ({ text: `${number.get(list[i])} ${list[i].model.slice(-1).toUpperCase()}`, at: pieces[i][0].clone().lerp(pieces[i][1], 0.5).setY(12).toArray().map(r1), shift: [0, 0], size: 0.95 })) }; }),
  ];
  const views = share(plan.length, 4.6);
  views.forEach(([x, y], rank0) => {
    const i = x - 1, own = groups.slice(i, y), n = 3 + lays.length + rank0, tops = own.map((_, k) => read(plan[i + k].s)), points = own.flatMap((g, k) => [tops[k].P.clone().add(V(0, 26, 0)), ...feet(g).flatMap((p) => [p.clone().add(V(-20, 0, 0)), p.clone().add(V(20, 0, 0)), p.clone().add(V(0, 0, 20)), p.clone().add(V(0, 0, -20))])]);
    // On regarde du côté où ces supports sont devant tout le reste, et en travers de leur ligne.
    const c = tops.reduce((s, q) => s.add(q.P), V()).divideScalar(tops.length), run = tops[tops.length - 1].P.clone().sub(tops[0].P).setY(0).normalize(), out = c.clone().sub(middle).setY(0), side = V(-run.z, 0, run.x), dir = side.multiplyScalar(Math.sign(side.dot(out)) || 1).addScaledVector(run, 0.35).addScaledVector(out.clone().normalize(), 0.3).normalize().setY(0.5);
    own.forEach((g) => supports.push(...g.map((o) => entry(o, n))));
    plates.push({ n, ...fit(points, dir), tags: own.map((_, k) => ({ text: String(i + k + 1), at: tops[k].P.toArray().map(r1), shift: [0, 1.1], size: 1.5 })) });
  });
  return { base, supports, plates, lays, views, later: LATER };
}
