/* Les extensions en service (directive ::assembly, page legacy/expansions) :
     ext-length, ext-height, ext-brake   l'extension, en noir, au milieu d'une voie déjà montée, en gris ; le train la traverse
   Dans la vue 3D, le bouton au marteau monte l'extension entre ses voisines. Pièces de la Length : data/scenes/expansions.json ; de la
   Height : data/scenes/legacy-plus.json et legacy-plus-moves.json. Cotes en millimètres. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { V, clamp, smooth, rig, reader, open, frame } from './rig.js';
import { guide, chain, lay, elbow } from './ground.js';
import { stand } from './stand.js';
import { links } from './ride-scene.js';

const UP = V(0, 1, 0), G = 9810, SLOW = 0.17, PITCH = 9.4, MIST = 200, HIDE = 160, FAR = 1300;
const r2 = (v) => Math.round(v * 100) / 100, r4 = (v) => Math.round(v * 1e4) / 1e4;
const upright = (t) => UP.clone().addScaledVector(t, -t.y).normalize();

/** La voie qui continue depuis `q`, dans le sens `dir` : le même cap, le dévers qui s'efface, et une hauteur `low` à rejoindre en pente douce. */
function onward(q, dir, low, steep = 0.42) {
  const t0 = q.t.clone().multiplyScalar(dir), flat = t0.clone().setY(0).normalize(), n0 = upright(q.t), b0 = q.t.clone().cross(n0), roll = Math.atan2(q.n.dot(b0), q.n.dot(n0)), list = [], STEP = 4, R = 190;
  let pitch = Math.asin(t0.y), P = q.P.clone();
  for (let s = STEP; s <= FAR; s += STEP) {
    const drop = P.y - low, want = -Math.min(steep, Math.acos(Math.max(-1, 1 - Math.max(0, drop) / R))); // assez tôt pour finir à plat
    pitch += Math.max(-STEP / R, Math.min(STEP / R, want - pitch));
    P = P.clone().addScaledVector(flat, Math.cos(pitch) * STEP).add(V(0, Math.sin(pitch) * STEP, 0));
    const t = flat.clone().multiplyScalar(Math.cos(pitch)).add(V(0, Math.sin(pitch), 0)).multiplyScalar(dir), up = upright(t), a = roll * (1 - smooth(s / 190));
    list.push({ P, t, n: up.clone().multiplyScalar(Math.cos(a)).addScaledVector(t.clone().cross(up), Math.sin(a)), k: 0 });
  }
  return list;
}

/**
 * Le film d'une extension. `core` : sa voie [{ P, t, n }], prolongée des deux côtés jusqu'aux hauteurs `low` ; `put(piece)` pose ses pièces et
 * rend { joints, legs, seats } ; `view` : l'œil ; `tied`, `spined` : si l'extension apporte ses traverses et sa spine.
 */
function film(kit, { core, low, put, view, tied, spined, lift = null, start, drag = () => 1, meet = null, leave = null, mounts = [], near = [100, 100], extent = 900 }) {
  const set = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 700 }), { scene, camera, look, paint } = set, tools = rig(kit, set);
  const before = onward(core[0], -1, low[0]).reverse(), after = onward(core[core.length - 1], 1, low[1]), raw = [...before, ...core, ...after];
  raw.forEach((q, i) => (q.s = i ? raw[i - 1].s + q.P.distanceTo(raw[i - 1].P) : 0));
  const read = reader(raw), A = core[0].s, B = core[core.length - 1].s, END = raw[raw.length - 1].s;
  const made = put((model, m, sy = 1, fresh = true) => tools.piece(model, m, fresh ? paint.fresh : paint.built, sy)), own = tools.made.length;

  // Le cadre : l'extension au milieu, toujours la même prise de vue.
  const c = V(...view.target), eye = V(...view.dir).normalize();
  look(c.clone().addScaledVector(eye, view.far), c);
  camera.updateMatrixWorld(true);
  const away = (from, dir) => { for (let d = 20; d < FAR; d += 10) { const q = read(from + dir * d), v = [q.P.clone().addScaledVector(q.n, 26), elbow(q)].map((p) => p.project(camera)); if (v.every((p) => Math.max(Math.abs(p.x), Math.abs(p.y)) > 1.03)) return d; } return FAR; };
  const out = [away(A, -1), away(B, 1)], from = Math.max(0, A - out[0] - MIST - HIDE), to = Math.min(END, B + out[1] + MIST + HIDE);

  // La base et les supports de la voie voisine : les plateformes partent des deux bouts de la ligne de l'extension.
  const base = { pieces: [], holes: [] }, spots = [];
  const J = made.joints, tipA = J[0], tipB = J[J.length - 1];
  const wingBack = () => { // la voie d'avant, lue à rebours : du bout de l'extension vers le bord
    const pts = [];
    for (let s = A - near[0] * 0.75; s > from; s -= 4) { const q = read(s), p = elbow(q); p.low = false; pts.push(p); }
    const line = [tipA.clone()];
    for (const p of pts) { const a = line[line.length - 1], d = a.distanceTo(p), n = Math.floor(d / 2); for (let i = 1; i <= n; i++) line.push(a.clone().lerp(p, i / n)); }
    return line;
  };
  const setA = chain(wingBack());
  setA.joints.reverse();
  setA.types.reverse();
  for (const way of [setA, chain(guide(read, [tipB.clone(), [B + near[1] * 0.75, to]]))]) { const more = lay(tools, way); base.pieces.push(...more.pieces); base.holes.push(...more.holes); }
  for (const h of made.holes || []) { base.pieces.push(h.body); base.holes.push(h); spots.push([raw.reduce((a, q) => (q.s > A && Math.hypot(q.P.x - h.at.x, q.P.z - h.at.z) < Math.hypot(a.P.x - h.at.x, a.P.z - h.at.z) ? q : a)).s, 4]); }
  for (let s = A - near[0]; s > from + HIDE; s -= 150) spots.push([s, 50]);
  for (let s = B + near[1]; s < to - HIDE; s += 150) spots.push([s, 50]);
  const thin = raw.filter((q, i) => i % 2 === 0 && q.s >= from && q.s <= to), held = stand(tools, { read, thin, spots, base, legs: made.legs, grounds: made.seats });

  // La voie, en trois morceaux : ce que l'extension apporte est noir.
  const part = (a, b) => Array.from({ length: Math.max(3, Math.ceil((b - a) / 4) + 1) }, (_, i) => { const s = a + ((b - a) * i) / Math.max(2, Math.ceil((b - a) / 4)), q = read(s); q.s = s; return q; });
  // `meet`, `leave` : là où la voie arrive au lift et là où elle le quitte ; en dehors, elle a sa spine et ses traverses comme partout.
  const arcOf = (P) => raw.reduce((best, q) => (q.P.distanceTo(P) < best.P.distanceTo(P) ? q : best)).s, E0 = meet ? arcOf(meet) : A, E = leave ? arcOf(leave) : B, taken = mounts.map(({ P, half }) => [arcOf(P), half]);
  const runs = [[from, A, false, true], ...(meet ? [[A, E0, false, true]] : []), [E0, E, tied, spined], ...(leave ? [[E, B, false, true]] : []), [B, to, false, true]].map(([a, b, fresh, spine]) => {
    // Une traverse tous les 9,4 mm, sauf là où la tête d'un support tient déjà la voie.
    const n = Math.round((b - a) / PITCH), at = fresh || spine ? Array.from({ length: n }, (_, i) => a + ((i + 0.5) / n) * (b - a)).filter((s) => !taken.some(([m, half]) => Math.abs(m - s) < half)) : [];
    const ties = at.length, list = part(a, b), ink = fresh ? paint.fresh : paint.built;
    const track = tools.track(list, { count: ties, at: (u) => read(at[Math.min(ties - 1, Math.floor(u * ties))]), spine: ink, tie: ink });
    if (!spine) track.lines[0].visible = false;
    return { a, b, fresh, spine, ties, at, list };
  });

  // Le train : la vitesse de sa hauteur, au ralenti ; sur le lift, celle de la chaîne.
  const pull = lift ? links(kit, scene, lift.data) : null, DT = 0.004, TAIL = 125;
  // Sur le lift, la chaîne tient le train jusqu'à ce que son milieu passe la crête ; il en part à la vitesse de la chaîne, et la gravité fait le reste.
  const cars = kit.legacy.train.vehicles, mean = (s) => cars.reduce((n, x) => n + read(Math.max(0, Math.min(END, s + x))).P.y, 0) / cars.length, middle = cars.reduce((n, x) => n + x, 0) / cars.length;
  const free = lift ? raw.reduce((a, q) => (q.P.y > a.P.y ? q : a)).s - middle : 0, top = lift ? mean(free) : 0;
  const slow = (s) => (!lift ? Math.max(30, Math.sqrt(2 * G * Math.max(0, start - read(s).P.y)) * SLOW * drag(s - A)) : s < free ? lift.speed : Math.sqrt(lift.speed ** 2 + 2 * G * SLOW ** 2 * Math.max(0, top - mean(s) - 0.047 * (s - free))));
  const march = (a, b) => { const list = []; for (let x = a; x < b; x += slow(x) * DT) list.push(x); return list; };
  const table = march(A - out[0] - 25, B + out[1] + TAIL), total = Math.round((table.length * DT + 0.15) * 20) / 20, still = table.findIndex((x) => x > A + (B - A) * view.still) * DT;
  const long = part(from, to), line = open(kit, long), train = tools.train(), turns = lift ? 5 * Math.max(1, Math.round((total * lift.speed) / lift.data.chain.pitch / 5)) : 0;
  const pose = (time) => {
    const t = time >= total ? still : time;
    train.place(line.poses(table[Math.min(table.length - 1, Math.floor(t / DT))] - from, kit.legacy.train));
    if (pull) pull((t / total) * turns);
    look(c.clone().addScaledVector(eye, view.far), c);
  };

  const three = () => {
    const p = V(), q = new THREE.Quaternion(), k = V(), STEP = 10, walk = march(A - out[0] - MIST - 25, B + out[1] + MIST + TAIL), turn = new THREE.Quaternion();
    const row = (o) => { o.holder.matrix.decompose(p, q, k); return [...p.toArray().map(r2), ...q.toArray().map(r4), ...(Math.abs(o.sy - 1) > 1e-3 ? [r4(o.sy)] : [])]; };
    const pack = (list, extra = {}) => { const by = new Map(); list.forEach((o, n) => { if (!by.has(o.model)) by.set(o.model, { model: o.model, ...extra, instances: [], ...(extra.built ? {} : { order: [] }) }); const l = by.get(o.model); l.instances.push(row(o)); if (l.order) l.order.push(n); }); return [...by.values()]; };
    const tube = (r, model, radius, side, drop, extra) => ({ model, ...extra, radius, points: r.list.filter((_, i) => i % 2 === 0 || i === r.list.length - 1).map((s) => s.P.clone().addScaledVector(s.t.clone().cross(s.n).normalize(), side).addScaledVector(s.n, drop).toArray().map(r2)) });
    const tie = (r, extra) => ({ model: 'tie', ...extra, instances: Array.from({ length: r.ties }, (_, i) => { const s = read(r.at[i]); turn.setFromRotationMatrix(frame(s.P, s.n, s.t)); return [...s.P.toArray().map(r2), ...turn.toArray().map(r4)]; }) });
    const rails = (r, extra) => [-9, 9].map((d) => tube(r, 'rail', 1.7, d, 0, extra)), old = { built: true }, mid = runs[meet ? 2 : 1], sides = runs.filter((r) => r !== mid);
    const mine = tools.made.slice(0, own).filter((o) => o.fresh), rest = tools.made.filter((o, i) => i >= own || !o.fresh);
    return {
      units: 'mm', model: kit.legacy.model, extent, ratio: 1.6, train: kit.legacy.train, groups: true, pace: view.pace, high: view.high, ...(lift ? { chain: lift.data.chain } : {}),
      plates: [{ n: 1, final: true, fov: 15, camera: c.clone().addScaledVector(eye, view.far).toArray().map(r2), target: c.toArray().map(r2) }],
      track: { gauge: 18, railRadius: 1.7, spineOffset: -10.8, spineRadius: 2, line: long.filter((_, i) => i % 2 === 0 || i === long.length - 1).map((s) => [...s.P.toArray().map(r2), ...s.n.toArray().map(r4)]) },
      run: { step: DT * STEP, still: r2(walk.findIndex((x) => x > A + (B - A) * view.still) * DT), at: walk.filter((_, i) => i % STEP === 0).map((s) => Math.round((s - from) * 10) / 10), ...(lift ? { chain: lift.speed } : {}) },
      fades: [[-1, A - out[0]], [1, B + out[1]]].map(([dir, s]) => { const e = read(s + dir * MIST); return { at: e.P.toArray().map(r2), out: e.t.clone().multiplyScalar(dir).toArray().map(r4) }; }),
      steps: [{ parts: [...pack(rest, old), ...sides.flatMap((r) => [tie(r, old), tube(r, 'spine', 2, 0, -10.8, old), ...rails(r, old)]), ...(!mid.fresh && mid.spine ? [tie(mid, old), tube(mid, 'spine', 2, 0, -10.8, old)] : [])] }, { parts: pack(mine) },
        ...(mid.fresh ? [{ parts: [tube(mid, 'spine', 2, 0, -10.8)] }, { parts: [tie(mid)] }] : []), { parts: rails(mid) }, ...(lift ? [{ parts: lift.links }] : [])],
    };
  };
  return { scene, camera, pose, three, total, done: total, blur: 6, fps: 18, info: { speeds: lift ? table.filter((_, i) => i % 50 === 0).map((x) => Math.round(slow(x))).join(' ') : '', out, total, held: held.held, skipped: held.skipped, bare: held.bare, L: [Math.round(A - from), Math.round(B - A), Math.round(to - B)] } };
}

const matrix = (a) => new THREE.Matrix4().compose(V(a[0], a[1], a[2]), new THREE.Quaternion(a[3], a[4], a[5], a[6]), V(1, 1, 1));
const rows = (lines) => lines.flatMap((l) => (l.instances || [l.at]).map((a) => ({ model: l.model, a, sy: l.sy || a[7] || 1 })));
/** La chaîne des plateformes : le disque de la première, puis l'œil de chacune. */
const jointsOf = (list, LEN = { a: 45.8, b: 75.2, c: 138.2 }) => { const m = list.map(({ model, a }) => [model.slice(-1), matrix(a)]), eye = ([, x]) => V().setFromMatrixPosition(x); return [eye(m[0]).add(V().setFromMatrixColumn(m[0][1], 0).multiplyScalar(LEN[m[0][0]])), ...m.map(eye)]; };
const spotsOf = (list) => list.filter((o) => o.model === 'base-hex').map(({ a }) => V(a[0], 0, a[2]));
const legsOf = (list, SPAN = { a: 23, b: 37, c: 59, d: 96, e: 156 }) => list.filter((o) => /^support/.test(o.model)).map(({ model, a }) => { const m = matrix(a), p = V().setFromMatrixPosition(m); return [p, p.clone().addScaledVector(V().setFromMatrixColumn(m, 1), SPAN[model.slice(-1)])]; });

/* ---------- Length ---------- */
function length(kit) {
  const data = kit.expansions.length, pieces = rows(data.groups.flat()), ties = pieces.filter((o) => o.model === 'tie'), rest = pieces.filter((o) => o.model !== 'tie');
  const core = ties.map(({ a }) => { const m = matrix(a); return { P: V(a[0], a[1], a[2]), t: V().setFromMatrixColumn(m, 0), n: V().setFromMatrixColumn(m, 1), k: 0 }; });
  if (core[1].P.clone().sub(core[0].P).dot(core[0].t) < 0) core.forEach((q) => q.t.negate());
  for (const [i, j] of [[0, -1], [core.length - 1, 1]]) { const q = core[i], more = { ...q, P: q.P.clone().addScaledVector(q.t, j * 4.7) }; if (j < 0) core.unshift(more); else core.push(more); }
  return film(kit, {
    core, low: [62, 58], tied: true, spined: true, start: 245, near: [95, 95],
    put: (piece) => { rest.forEach((o) => piece(o.model, matrix(o.a), o.sy)); return { joints: jointsOf(rest.filter((o) => /^platform/.test(o.model))), legs: legsOf(rest), seats: spotsOf(rest) }; },
    view: { target: [-22, 98, 0], dir: [0.34, 0.45, 0.93], far: 2150, pace: 0.07, high: 60, still: 0.62 },
  });
}

/* ---------- Height : le lift du Legacy Plus, dont le troisième segment droit et ses deux chevalets viennent de l'extension ---------- */
function height(kit) {
  const data = kit.plus, T = data.track, near = (a) => Math.abs(a[2]) < 96 && a[0] > -130 && a[0] < 800, EDGE = 769; // le point le plus bas : après, le vrai circuit remonte vers son Immelmann ; ici la voie continue à plat
  const fresh = new Set(kit.moves.parts.filter((l) => l.box === 'height' && Math.abs(l.at[0] - 587) > 3).map((l) => `${l.model}|${l.at.slice(0, 3).map((v) => Math.round(v)).join()}`).concat('platform-c|509,0,0'));
  const lines = data.steps.flatMap((s) => s.parts).filter((l) => l.model && !/^(tie|spine|rail|chain|catwalk|railing|screw-m2x5)/.test(l.model));
  const spare = ({ model, a }) => (model === 'screw-m2x4' && a[2] < -12) || ([610, 791.9].some((x) => Math.hypot(a[0] - x, a[2]) < 14) && a[1] < 70 && !/^platform/.test(model)); // les vis de la passerelle, et les deux têtes faites pour la suite du vrai circuit
  const pieces = rows(lines).filter((o) => !spare(o)).filter(({ model, a }) => (near(a) || (model === 'platform-c' && Math.abs(a[0] - 861) < 1)) && !/^platform-[de]/.test(model)).filter(({ model, a }) => (/^platform/.test(model) ? Math.abs(a[2]) < 1 : true) && !(model === 'tie-mount' && Math.abs(a[2]) > 2) && !(a[0] > 755 && a[2] > 40)); // là, les supports du retour de l'Immelmann
  const q3 = (q) => ({ P: V(...q.slice(0, 3)), n: V(...q.slice(3, 6)), k: 0 }), path = T.path.findIndex((q, i) => i > 60 && q[0] > EDGE), last = T.path.findLastIndex((q) => q[0] < -138);
  const list = [...T.path.slice(last), ...T.lift.slice(0, -1), ...T.path.slice(0, path + 1).map((q) => [q[0], q[1], 0, q[3], q[4], 0])].map(q3); // la fin de la voie par le Track-Bridge, le lift, puis la descente, gardée dans l'axe
  const core = list.filter((q, i) => !i || q.P.distanceTo(list[i - 1].P) > 0.5);
  core.forEach((q, i) => (q.t = core[Math.min(core.length - 1, i + 1)].P.clone().sub(core[Math.max(0, i - 1)].P).normalize()));
  const links2 = data.steps.flatMap((s) => s.parts).filter((l) => /^chain-link/.test(l.model)).map(({ model, instances }) => ({ model, instances: instances.map((a) => a.slice(0, 7).map((v, i) => (i < 3 ? r2(v) : r4(v)))) }));
  const crest = core.reduce((a, q) => (q.P.y > a[0] ? [q.P.y, a[1] + 0] : a), [0, 0])[0], flat = pieces.filter(({ model }) => /^platform/.test(model)).sort((p, q) => p.a[0] - q.a[0]);
  return film(kit, {
    core, low: [50, 62], tied: false, spined: false, start: crest + 12, near: [100, 125], extent: 1000, lift: { data, speed: 110, links: links2 }, leave: V(...T.path[0].slice(0, 3)), meet: V(...T.lift[0].slice(0, 3)), mounts: pieces.filter((o) => /^(tie-mount|bridge)/.test(o.model)).map(({ model, a }) => ({ P: V(a[0], a[1], a[2]), half: model === 'tie-mount' ? 0.62 * PITCH : 21 })),
    put: (piece) => {
      for (const o of pieces) piece(o.model, matrix(o.a), o.sy, fresh.has(`${o.model}|${o.a.slice(0, 3).map((v) => Math.round(v)).join()}`));
      return { joints: [V(-160.6, 0, 0), V(861, 0, 0)], holes: [{ at: V(791.9, 0, 0), side: V(0, 0, 1), body: [V(722.8, 0, 0), V(861, 0, 0)], slots: { 1: true, [-1]: true } }], legs: legsOf(pieces), seats: spotsOf(pieces) };
    },
    view: { target: [350, 215, 0], dir: [-0.62, 0.3, 1], far: 3300, pace: 0.07, high: 70, still: 0.45 },
  });
}

/* ---------- La zone de freinage ---------- La Brake-Run Expansion telle qu'elle est vendue (`includes` du catalogue), montée à plat.
   Les emboîtements sont ceux du segment dans data/scenes/legacy.json : quatre joints dans ses flancs, à 26 et 177 mm. */
function segment() {
  const JA = 7.5, TIP = 51.2, SPAN = 37 + 1.6 + 23 + 2 * JA, LOW = 4 + 5.6 + JA, WIDE = 10.2 + JA, DOWN = 14, SHIFT = -101.5, B = 75.2;
  const q = new THREE.Quaternion(), at = (model, m, sy) => { const p = V().setFromMatrixPosition(m); q.setFromRotationMatrix(m); return { model, at: [p.x, p.y, p.z, q.x, q.y, q.z, q.w], ...(sy ? { sy } : {}) }; };
  const ends = [26, 177], feet = [-B, B], legs = [];
  const drop = Math.max(...ends.map((x, i) => Math.hypot(x + SHIFT - feet[i], TIP - WIDE))), top = LOW + Math.sqrt(SPAN ** 2 - drop ** 2), HIGH = top + DOWN;
  const ground = [], bases = [], groups = [[-1, 0, 1].map((i) => at('platform-b', frame(V(i * B - B / 2, 0, 0), V(0, 1, 0), V(1, 0, 0))))];
  for (const side of [1, -1]) ends.forEach((x, i) => {
    const foot = V(feet[i], LOW, side * TIP), knee = V(x + SHIFT, top, side * WIDE), u = knee.clone().sub(foot).normalize(), long = foot.distanceTo(knee) - 2 * JA - 1.6, k = long / 60, down = V(0, -1, 0), pull = V(0, 0, -side);
    const pair = (p, a, b) => { const axis = a.clone().cross(b).normalize(); return [at('joint-a', frame(p.clone().addScaledVector(a, JA), a.clone().negate(), axis)), at('joint-a', frame(p.clone().addScaledVector(b, JA), b.clone().negate(), axis.clone().negate()))]; };
    ground.push(at('foot-a', frame(V(foot.x, 0, foot.z), V(0, 1, 0), V(0, 0, side))));
    bases.push(at('base-hex', frame(V(foot.x, 4, foot.z), V(0, 1, 0), V(1, 0, 0))));
    const a = foot.clone().addScaledVector(u, JA), b = a.clone().addScaledVector(u, 37 * k), c = b.clone().addScaledVector(u, 1.6), [j0, j1] = pair(foot, down, u), [j2, j3] = pair(knee, u.clone().negate(), pull);
    legs.push([j0, j1, at('support-b', frame(a, u, V(1, 0, 0)), (37 * k) / 36.2), at('joint-c', frame(b.clone().addScaledVector(u, 0.8), u, V(1, 0, 0))), at('support-a', frame(c, u, V(1, 0, 0)), (23 * k) / 22.6), j2, j3]);
  });
  groups.push(ground, bases, ...legs, [at('brake-run', frame(V(SHIFT, HIGH, 0), V(0, 1, 0), V(1, 0, 0)))]);
  return { groups, tubes: [] };
}

/** Le segment de frein, posé à plat dans une voie droite : le nylon frotte, le train en sort ralenti. */
function brake(kit) {
  const { groups } = segment(), pieces = groups.flat().map((l) => ({ model: l.model, a: l.at, sy: l.sy || 1 })), old = kit.legacy.steps.flatMap((s) => s.parts).find((l) => l.model === 'brake-run'), path = kit.legacy.track.path;
  const back = matrix(pieces[pieces.length - 1].a).multiply(matrix(old.at).invert()), [a, b] = kit.legacy.track.spine.map((r, i) => path[r[1 - i]]).map((q) => V(...q.slice(0, 3)).applyMatrix4(back)).sort((p, q) => p.x - q.x), n = 50;
  const core = Array.from({ length: n + 1 }, (_, i) => ({ P: a.clone().lerp(b, i / n).setZ(0), t: V(1, 0, 0), n: V(0, 1, 0), k: 0 }));
  core.forEach((q) => (q.P.y = a.y));
  return film(kit, {
    core, low: [a.y, a.y], tied: false, spined: false, start: a.y + 75, near: [70, 70], drag: (s) => 1 - 0.62 * smooth(s / 230),
    put: (piece) => { pieces.forEach((o) => piece(o.model, matrix(o.a), o.sy)); return { joints: [V(-112.8, 0, 0), V(112.8, 0, 0)], legs: legsOf(pieces), seats: spotsOf(pieces) }; },
    view: { target: [0, 42, 0], dir: [0.5, 0.52, 0.93], far: 1750, pace: 0.12, high: 50, still: 0.7 },
  });
}

export const EXTENSION = { 'ext-length': length, 'ext-height': height, 'ext-brake': brake };
