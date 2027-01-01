/* La boucle du train pris par la chaîne (directive ::assembly) :
     chain-catch   le train attend au pied du lift ; la chaîne démarre, un crochet vient contre le taquet, et l'emmène.
                   Le train ne bouge jamais avant le contact : rien d'autre que la chaîne ne le fait monter. Passé la
                   crête, elle le lâche : il fait le tour du circuit et revient s'arrêter au pied du lift, d'où la boucle repart
     fault-chain   la chaîne montée à l'envers : le côté arrondi d'un crochet touche le taquet et monte un peu le train, puis glisse
                   dessous ; le train redescend, et le crochet suivant recommence
Le taquet est celui du modèle du train, moulé dans la base du châssis : un demi-cylindre en travers,
   juste derrière le trou carré (photos 9 et 11 de legacy-python-coach). Sa face arrière est à x = 0,55 et elle descend à
   z = 1,3 : la chaîne, tendue, est relevée de RISE pour que le crochet s'y appuie. Le lift, le rail et les roues de notre côté
   deviennent transparents pour laisser voir le contact. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { body, clip, merge } from './chain-scene.js';
import { trim, unitDetail } from './unit-detail.js';
import { offset, pace } from '/js/scene.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };

const SLOW = 15, SPOT = 74, TAB = { back: 0.48, x: 1.5, z: 2.33, r: 1.05, half: 2.35 }, RISE = 1.4, FACE = 4.62;
const LAP = { start: 2.5, hit: 4.1, speed: 100, near: 0.5, close: 2.9, away: 6.6, wide: 8.6, end: 40 };

const AMISS = { near: 0.4, close: 2.2, away: 6.3, wide: 7.9, hooks: 5, climb: 14, slip: 0.3, fall: 0.42 }; // cinq crochets passent ; chacun emmène le train sur `climb` millimètres, puis glisse
// Le dos d'un crochet retourné, tel que le taquet le rencontre : du bas du côté arrondi à la face droite, qui traîne derrière (chain-scene.js, body).
const DOG = [[1.95, 1.3], [2.15, 2.2], [2.6, 3.2], [3.3, 3.95], [4.0, 4.25], [4.62, 4.3], [4.64, 1.5], [7.5, 1.5]];
const AFAR = { at: V(302, 92, 0), dir: V(0.3, 0.42, -0.9), reach: 2820 }; // le même recul, pour la vue de l'avant
const WIDE = { at: V(302, 92, 0), reach: 2820 }; // tout le circuit, le temps que le train en fasse le tour

/** `front` : la même scène sans transparence, vue de l'avant, pour l'ouverture de la page de la chaîne (open-scene.js). */
export function grab(kit, front = false, wrong = false) { // `wrong` : la chaîne montée à l'envers, dont les crochets poussent le train puis glissent sous lui
  const T = wrong ? { ...LAP, ...AMISS } : LAP, { start: START, hit: HIT, speed: SPEED } = T;
  const data = kit.legacy, track = data.track, train = data.train, set = stage(kit, { fov: 15 }, V(0, 0, 0), 5000, { models: front ? /^(?!chain|catwalk|railing|screw)/ : /^(?!chain|catwalk|railing|screw|rail$|spine)/, shade: 640 });
  const { scene, camera, look } = set, black = new THREE.Color(kit.INK.fresh), grey = new THREE.Color(kit.INK.built), pale = new THREE.Color(kit.INK.chain);
  const see = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, transparent: true, shadowSide: THREE.DoubleSide, ...more });
  const ghost = see(kit.INK.built), box = []; // box : les matières du boîtier, que l'œil traverse en s'approchant
  scene.traverse((n) => { if (n.isMesh && /^(lift|tie)/.test(n.userData.model || '')) n.material = ghost; });
  if (!front) { // les supports plantés entre l'œil et le taquet s'effacent pendant le gros plan
    const leg = see(kit.INK.built), zone = new THREE.Box3(V(20, 12, -200), V(130, 110, -14)), b = new THREE.Box3();
    scene.updateMatrixWorld(true);
    scene.traverse((n) => { if (n.isMesh && /^(support|joint|hub|foot|base)/.test(n.userData.model || '') && b.setFromObject(n).intersectsBox(zone)) n.material = leg; });
    box.push(leg);
  }
  { // le boîtier du lift dans ses détails, et la spine
    const units = [], std = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness }), ink = front ? set.paint.built : ghost, shell = front ? ink : see(kit.INK.built), veiled = (m) => { const c = m.clone(); c.transparent = true; box.push(c); return c; };
    box.push(shell);
    scene.updateMatrixWorld(true);
    scene.traverse((n) => { if (n.isMesh && n.userData.model === 'lift-unit') units.push(n); });
    units.forEach((n) => trim(THREE, n));
    scene.add(unitDetail(THREE, { ink: shell, smooth: shell, steel: veiled(set.paint.metal), brass: veiled(std(0xb08d4a, 0.4, 0.4)), dark: veiled(std(0x1b1c20, 0.7)), seam: veiled(std(0x6d717a, 0.6)), logo: kit.logo }).group);
    for (const [a, b] of track.spine) { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(offset(THREE, track.path.slice(a, b + 1).filter((q, i, l) => i % 2 === 0 || i === l.length - 1), 0, track.spineOffset, false), false, 'centripetal'), b - a, track.spineRadius, 12), ink); m.castShadow = true; scene.add(m); }
  }
  // Les deux rails, le nôtre à part.
  const thin = (path) => path.filter((q, i) => i % 2 === 0 || i === path.length - 1), loop = thin(track.lift.slice(0, -1)).concat(thin(track.path.slice(0, -1)));
  const rails = [-1, 1].map((side) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(offset(THREE, loop, (side * track.gauge) / 2, 0, true), true, 'centripetal'), loop.length * 2, track.railRadius, 14, true), see(kit.INK.rail, { roughness: 0.45, metalness: 0 }));
    m.castShadow = true;
    scene.add(m);
    return m;
  });
  const near = rails[0].material; // la caméra est du côté des z négatifs

  // La chaîne : les places des maillons du kit, avec le maillon détaillé.
  const parts = data.steps.flatMap((s) => s.parts), of = (model) => parts.find((l) => l.model === model).instances, dogs = of('chain-link-dog'), flats = of('chain-link'), used = [0, 0], N = data.chain.links;
  const rest = Array.from({ length: N }, (_, i) => { const k = i % 5 ? 1 : 0, a = [dogs, flats][k][used[k]++]; return { x: a[0], y: a[1], turn: 2 * Math.atan2(a[5], a[6]) }; });
  const shape = [merge([...body(true), clip()]), merge([...body(false), clip()])], one = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.05, shadowSide: THREE.DoubleSide });
  const mesh = shape.map((g, k) => { const m = new THREE.InstancedMesh(g, one, k ? N - N / 5 : N / 5); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; });
  const slide = { x: 1e9, up: 0 }; // à l'envers : où est le taquet du premier wagon, et à quelle hauteur la chaîne le presse
  const link = (i, gone) => { // la place du maillon i quand la chaîne a avancé de `gone` maillons
    const w = Math.floor(gone), f = gone - w, a = rest[(((i + w) % N) + N) % N], b = rest[(((i + w + 1) % N) + N) % N], d = b.turn - a.turn, l = d - 2 * Math.PI * Math.round(d / (2 * Math.PI));
    const turn = a.turn + l * f, x0 = a.x + (b.x - a.x) * f, up = (wrong ? (slide.up + 0.5) * Math.exp(-(((x0 - slide.x) / 12) ** 2)) - 0.5 : RISE) * smooth(3 * Math.cos(turn));
    return { P: V(x0 - up * Math.sin(turn), a.y + (b.y - a.y) * f + up * Math.cos(turn), 0), turn };
  };
  const face = (i, gone) => { const q = link(i, gone); return q.P.add(V(FACE, 3.4, 0).applyAxisAngle(V(0, 0, 1), q.turn)); };

  // Le train.
  const paint = {}, tone = (name, side) => (paint[name + side] ||= Object.assign(see(train.tones[name].color, { roughness: train.tones[name].metal ? 0.34 : train.tones[name].roughness + 0.1, metalness: train.tones[name].metal ? 0.45 : 0 }), { userData: { side, dark: /noir|grenu|timon/.test(name) } }));
  const cars = train.vehicles.map(() => { const g = new THREE.Group(); g.matrixAutoUpdate = false; scene.add(g); return g; });
  for (const p of train.parts) p.instances.forEach((a, i) => {
    const g = kit.train(p.key);
    if (!g.boundingBox) g.computeBoundingBox();
    const y = a[1] + (g.boundingBox.min.y + g.boundingBox.max.y) / 2, wheel = /^(roue|coquille|vis_coquille|bague)/.test(p.key) && p.of[i] === 1 && y > 2;
    const m = new THREE.Mesh(g, tone(p.tone, wheel ? 'near' : p.of[i] === 1 ? 'one' : ''));
    m.position.set(a[0], a[1], a[2]);
    m.quaternion.set(a[3], a[4], a[5], a[6]);
    if (a.length > 7) m.scale.set(a[7], a[8], a[9]);
    m.castShadow = true;
    cars[p.of[i]].add(m);
  });
  // Le demi-cylindre du châssis, repris à sa place exacte pour rester noir quand le châssis s'éclaircit.
  const half = new THREE.CylinderGeometry(TAB.r + 0.03, TAB.r + 0.03, 2 * TAB.half + 0.04, 40, 1, false, Math.PI / 2, Math.PI); // l'axe en y, la moitié du bas
  for (const g of cars.slice(1)) { const m = new THREE.Mesh(half, new THREE.MeshStandardMaterial({ color: kit.INK.fresh, roughness: 0.45, side: THREE.DoubleSide })); m.position.set(TAB.x, 0, TAB.z); m.castShadow = true; g.add(m); }

  const line = kit.course(THREE, track), back = V(TAB.back, 0, 0);
  const touch = (s) => { const m = line.poses(s, train)[1]; return { P: back.clone().applyMatrix4(m), x: V().setFromMatrixColumn(m, 0) }; };
  // Le crochet qui prend le train : le plus proche derrière le taquet à l'instant du contact.
  const home = touch(SPOT);
  let hook = 0, begin = 0, best = 1e9;
  for (let i = 0; i < N; i += 5) { const d = face(i, 0).distanceTo(home.P); if (d < best && Math.cos(link(i, 0).turn) > 0.5 && face(i, 0).y < home.P.y + 40) { best = d; hook = i; } }
  { let lo = -3, hi = 3; const f = (g) => face(hook, g).sub(home.P).dot(home.x); for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; } begin = (lo + hi) / 2; }
  // Le chemin de la chaîne, nul au contact : arrêtée, puis lente jusqu'au taquet et au départ, puis à sa vitesse.
  const DT = 0.005, way = [0];
  for (let t = 0; t < T.end + 1; t += DT) way.push(way[way.length - 1] + DT * (SLOW * smooth((t - START) / 0.5) + (SPEED - SLOW) * smooth((t - HIT - 0.9) / 1.8)));
  const run = (t) => { const k = Math.max(0, t) / DT, i = Math.min(way.length - 2, Math.floor(k)); return way[i] + (way[i + 1] - way[i]) * (k - i); }, zero = run(HIT);
  // Le tour : accroché, le train suit le crochet ; dès que le crochet plonge derrière la crête, il roule seul, puis s'arrête au pied du lift.
  const lap = [], free = line.crest - train.vehicles.reduce((n, x) => n + x, 0) / train.vehicles.length, wild = pace(line, train.vehicles), slowest = wild(free - 5), HOME = line.length + SPOT;
  let off = 0, back0 = 0, END = 0;
  const SPAN = (T.hooks * 5 * data.chain.pitch) / SLOW, gone = (t) => begin + (wrong ? SLOW * t : run(t) - zero) / data.chain.pitch;
  const held = (t) => {
    if (t <= HIT) return SPOT;
    const P = face(hook, gone(t));
    let lo = SPOT - 5, hi = SPOT + (run(t) - zero) * 1.3 + 8;
    for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2, q = touch(m); if (q.P.sub(P).dot(q.x) < 0) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };

  {
    let s = SPOT, t = 0;
    for (; HOME - s > 0.3 && t < 40; t += DT) {
      lap.push(s);
      if (!off) {
        const next = t + DT <= HIT ? SPOT : held(t + DT);
        if (s < line.crest - 120 || next - s > SPEED * DT * 0.6) { s = next; continue; }
        off = t; // le crochet plonge : il ne pousse plus
      }
      const q = s % line.length, v = s < line.length ? Math.sqrt(Math.max(wild(q) ** 2 - slowest ** 2, 0) * 0.62 + SPEED ** 2) : SPEED;
      if (!back0 && s > line.length - 420) back0 = t;
      s += Math.min(v, Math.max(5, Math.sqrt(2 * 70 * (HOME - s)))) * DT;
    }
    END = Math.ceil(t * 10) / 10 + 0.3;
    // La chaîne s'arrête pendant que le train est loin, sur un compte entier de crochets : elle se retrouve comme au départ.
    const whole = 5 * data.chain.pitch, stop = way[Math.round((off + 1) / DT)], full = Math.ceil(stop / whole) * whole;
    let i = Math.round((off + 1) / DT);
    for (; i < way.length; i++) { const left = full - way[i - 1]; way[i] = way[i - 1] + Math.min(SPEED, Math.max(0, left * 3)) * DT; }
  }
  const place = (t) => { const k = clamp(t / DT / (lap.length - 1)) * (lap.length - 1), i = Math.min(lap.length - 2, Math.floor(k)); return lap[i] + (lap[i + 1] - lap[i]) * (k - i); };

  const M = new THREE.Matrix4(), scale = V(data.chain.pitch / 6, 1, 1), flip = V(-data.chain.pitch / 6, 1, 1), ink = new THREE.Color();
  // À l'envers. Le taquet est un rond qui roule sur le dos du crochet : tant qu'il tient, le train avance avec lui ; puis la chaîne cède,
  // le crochet passe dessous, et le train redescend à sa place. Une table sur le temps d'un crochet, que les suivants répètent.
  const miss = [], PERIOD = (5 * data.chain.pitch) / SLOW;
  let lead = 0;
  if (wrong) {
    const k = data.chain.pitch / 6, R = TAB.r + 0.03, back = [], Z = V(0, 0, 1);
    for (let n = 0; n < DOG.length - 1; n++) for (let u = 0; u < 1; u += 0.02) back.push([-k * (DOG[n][0] + (DOG[n + 1][0] - DOG[n][0]) * u), DOG[n][1] + (DOG[n + 1][1] - DOG[n][1]) * u]);
    const ridge = (d) => back.reduce((m, [x, y]) => (Math.abs(x - d) < R ? Math.max(m, y + Math.sqrt(R * R - (x - d) ** 2)) : m), 0);
    const knob = (s) => V(TAB.x, 0, TAB.z).applyMatrix4(line.poses(s, train)[1]);
    const seen = (i, g, s) => { slide.x = 1e9; const q = link(i, g), d = knob(s).sub(q.P.add(V(0, 0.5, 0).applyAxisAngle(Z, q.turn))).applyAxisAngle(Z, -q.turn); return d; }; // le taquet vu du crochet, chaîne au repos
    const room = (i, g, s) => { const d = seen(i, g, s); return Math.abs(d.x) > 12 || Math.cos(link(i, g).turn) < 0.8 ? 9 : d.y - ridge(d.x); }; // de combien la chaîne peut monter avant de toucher ; un crochet encore sur le pignon ne compte pas
    for (let i = 0; i < N; i += 5) { const d = seen(i, 0, SPOT); if (Math.cos(link(i, 0).turn) > 0.5 && d.x > 1 && d.x < 1 + 5 * data.chain.pitch) lead = i; }
    begin = 0;
    while (room(lead, begin, SPOT) > RISE) begin += 0.002;
    const at = (t) => begin + (SLOW * t) / data.chain.pitch;
    let s = SPOT, up = RISE, v = SLOW, freed = 0, high = 0, held = 0;
    for (let t = 0; t < PERIOD; t += DT) {
      const g = at(t);
      if (!held && s - SPOT < T.climb) { let lo = s - 0.5, hi = s + 1.5; for (let n = 0; n < 24; n++) { const m = (lo + hi) / 2; if (room(lead, g, m) < RISE) lo = m; else hi = m; } s = hi; } else if (!freed) {
        held ||= t;
        v = SLOW * (1 - smooth((t - held) / T.slip));
        s += v * DT;
        if (seen(lead, g, s).x < -k * 4.62 - R * 0.6) { freed = t; high = s; }
      } else {
        const e = (t - freed) / T.fall;
        s = e < 1 ? high + (SPOT - high) * e * e : SPOT + 1.1 * Math.abs(Math.sin((e - 1) * 6)) * Math.exp(-(e - 1) * 4);
      }
      const want = Math.min(RISE, room(lead, g, s), room((lead - 5 + N) % N, g, s));
      up = want < up ? want : up + (want - up) * 0.2;
      miss.push({ s, up });
    }
    Object.assign(miss, { held, freed, high });
  }
  const pose = (t) => {
    const turn = wrong ? miss[Math.min(miss.length - 1, Math.floor((t % PERIOD) / DT))] : null;
    if (wrong) { slide.x = V(TAB.x, 0, TAB.z).applyMatrix4(line.poses(turn.s, train)[1]).x; slide.up = turn.up; }
    const g = gone(t), s = wrong ? turn.s : place(t), slot = [0, 0], clear = front ? 0 : smooth((t - T.near) / 1.8) * (1 - smooth((t - T.away - (wrong ? 1 : 0)) / (wrong ? 0.9 : 1.6))); // à l'envers, les supports ne reviennent qu'une fois l'œil passé devant eux
    for (let i = 0; i < N; i++) {
      const q = link(i, g), k = i % 5 ? 1 : 0;
      mesh[k].setMatrixAt(slot[k], M.makeRotationZ(q.turn).scale(wrong ? flip : scale).setPosition(q.P));
      mesh[k].setColorAt(slot[k]++, ink.copy(pale).lerp(black, (wrong ? k === 0 : i === hook) ? clear : 0));
    }
    for (const m of mesh) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    const frames = line.poses(s, train);
    frames.forEach((f, i) => { cars[i].matrix.copy(f); cars[i].matrixWorldNeedsUpdate = true; });
    const veil = (m, low) => { m.opacity = 1 - (1 - low) * clear; m.depthWrite = m.opacity > 0.6; };
    for (const m of box) { veil(m, 0); m.visible = m.opacity > 0.01; }
    veil(ghost, 0.14); veil(near, 0.12);
    for (const m of Object.values(paint)) {
      if (m.userData.side === 'near') veil(m, 0.07);
      if (m.userData.dark) { m.userData.own ||= m.color.clone(); m.color.copy(m.userData.own).lerp(grey, m.userData.side ? clear : 0); }
    }
    if (front) { // l'œil, devant le train, recule avec lui
      const wide = smooth((t - off + 1.1) / 1.9) * (1 - smooth((t - back0 + 0.5) / 1.9));
      const at = (t > back0 - 1 ? V(0, 0, 6).applyMatrix4(line.poses(SPOT, train)[1]) : V(0, 0, 6).applyMatrix4(frames[1])).add(V(26, 12, 0)).lerp(AFAR.at, wide);
      look(at.clone().addScaledVector(V(0.62, 0.62, -0.5).lerp(AFAR.dir, wide).normalize(), 700 * (AFAR.reach / 700) ** wide), at);
      return;
    }
    // L'œil : le train au pied du lift, le taquet de près, puis la montée.
    const seat = wrong ? line.poses(SPOT + 5, train)[1] : frames[1], tag = V(0, 0, 0.6).applyMatrix4(seat), up = V().setFromMatrixColumn(seat, 2), fore = V().setFromMatrixColumn(seat, 0); // à l'envers, l'œil reste en place et voit le train monter puis redescendre
    const close = smooth((t - T.near) / (T.close - T.near)) * (1 - smooth((t - T.away) / (T.wide - T.away)));
    const wide = wrong ? 0 : smooth((t - off + 1.1) / 1.9) * (1 - smooth((t - back0 + 0.5) / 1.9)), home = wrong || t > back0 - 1;
    const far = (t > T.away && !home ? tag.clone().add(V(-10, -22, 0)) : V(105, 92, 0)).lerp(WIDE.at, wide), at = far.lerp(tag.clone().addScaledVector(fore, -3).addScaledVector(up, 1.5), close);
    const dir = V(-0.42, 0.34, -0.9).normalize().lerp(V(0, 0, -1).addScaledVector(up, -0.04).addScaledVector(fore, 0.24).normalize(), close).normalize();
    const D = (t > T.away && !home ? 820 : 1000) + 0;
    look(at.clone().addScaledVector(dir, D * ((wrong ? 130 : 135) / D) ** close * (WIDE.reach / D) ** wide), at);
  };
  // Vue de l'avant, l'attente au pied du lift est plus courte : la scène n'y bouge pas, la boucle la saute.
  if (front) return { scene, camera, pose: (t) => pose(2 + t), total: END - 2, done: 4.5, loop: true, blur: 8, fps: 17, info: { off, back0, END } };
  if (wrong) return { scene, camera, pose, total: SPAN, done: 4, loop: true, blur: 8, fps: 17, info: { SPAN, PERIOD, held: miss.held, freed: miss.freed, high: miss.high - SPOT, low: Math.min(...miss.map((m) => m.up)), last: miss[miss.length - 1].s - SPOT } };
  return { scene, camera, pose, total: END, done: T.hit + 0.6, loop: true, blur: 10, fps: 17, info: { hook, begin, best, off, freed: lap[Math.round(off / DT)], back0, END, free, crest: line.crest, length: line.length } };
}

export const CATCH = { 'chain-catch': (kit) => grab(kit), 'fault-chain': (kit) => grab(kit, false, true) };
