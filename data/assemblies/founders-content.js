/* Le contenu de la boîte Founders, posé à plat et rangé par famille, avec les quantités de la fiche du kit (data/catalogue.json).
   Chaque modèle est dessiné une fois, puis répété. Cotes en millimètres. */
import * as THREE from '/vendor/three/three.module.min.js';
import { FE, INKS } from './founders-parts.js';

const PI = Math.PI, GAP = 9, WIDE = 1680, BETWEEN = 44, turn = (o, x, y = 0, z = 0) => FE.at(o, 0, 0, 0, x, y, z);

/** Un tuyau enroulé à plat : `long` mm, du cercle de rayon `r` vers l'extérieur. */
function coil(long, radius, ink, r = 62) {
  const step = radius * 2 + 0.25, points = []; let a = 0, s = 0;
  while (s < long) { const R = r + (step * a) / (2 * PI); points.push(new THREE.Vector3(Math.cos(a) * R, radius, Math.sin(a) * R)); a += 0.12; s += 0.12 * R; }
  const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), points.length * 2, radius, 14), ink);
  return new THREE.Group().add(o);
}

/** Toutes les mailles d'un modèle, réunies par matière dans le repère de la pièce. */
function bake(model) {
  const kinds = new Map(), box = new THREE.Box3();
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (!o.isMesh) return;
    let g = o.geometry.clone().applyMatrix4(o.matrixWorld); if (g.index) g = g.toNonIndexed(); if (!g.attributes.normal) g.computeVertexNormals();
    if (o.matrixWorld.determinant() < 0) for (const k of ['position', 'normal']) { const a = g.attributes[k]; for (let i = 0; i < a.count; i += 3) { const p = [a.getX(i), a.getY(i), a.getZ(i)]; a.setXYZ(i, a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)); a.setXYZ(i + 1, ...p); } }
    const list = kinds.get(o.material) || kinds.set(o.material, { P: [], N: [] }).get(o.material);
    list.P.push(g.attributes.position.array); list.N.push(g.attributes.normal.array);
    g.computeBoundingBox(); box.union(g.boundingBox);
  });
  const join = (list) => { const out = new Float32Array(list.reduce((n, a) => n + a.length, 0)); let k = 0; for (const a of list) { out.set(a, k); k += a.length; } return new THREE.BufferAttribute(out, 3); };
  return { box, meshes: [...kinds].map(([ink, { P, N }]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', join(P)); g.setAttribute('normal', join(N)); return [g, ink]; }) };
}

/** `scene(id)` rend la pièce telle que sa fiche la montre ; `train` le train ; `key(m)` les deux clés. */
export function contents({ scene, train, key, cover }) {
  const S = (id) => () => { const g = new THREE.Group(); for (const o of scene(id)) g.add(o); return g; };
  const P = (l) => S(`founders-platform-${l}`), T = (l) => S(`founders-tube-${l}`), F = (l) => S(`founders-platform-extension-${l}`), J = (l) => S(`founders-joint-${l}`);
  const lid = () => { // la boîte fermée, son dessin sur le dessus
    const w = 440, d = w / cover.ratio, h = 62, side = new THREE.MeshStandardMaterial({ color: 0x1b1738, roughness: 0.55 }), top = new THREE.MeshStandardMaterial({ map: cover.map, roughness: 0.5 });
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, side, side, side]); o.position.y = h / 2; return o;
  };
  // [modèle, nombre, colonnes, écart] ; `{ of }` : des blocs l'un sous l'autre. Une ligne se justifie sur toute la largeur.
  const ROWS = [
    [lid, [() => coil(5000, 2, INKS.coal), 1, 1], [() => coil(6000, 1.5, INKS.snow), 1, 1], [() => coil(6000, 1.5, INKS.snow), 1, 1], { of: [[S('fe-lift-unit'), 1, 1], [S('fe-brake-run'), 1, 1], [S('fe-catwalk'), 1, 1]] }, { of: [[S('fe-lift-segment'), 4, 1], [S('fe-lift-top'), 1, 1]] }, { of: [[train, 1, 1], [S('fe-catwalk-bracket'), 2, 2]] }],
    [[P('a'), 17, 3], [P('b'), 34, 5], [P('c'), 7, 1], { of: [[P('d'), 3, 1], [P('e'), 3, 1]] }, [T('e'), 17, 1, 5], [T('d'), 17, 1, 5], [T('c'), 17, 1, 5], { of: [[T('b'), 21, 2, 5], [T('a'), 6, 2, 5]] }],
    [[F('d'), 4, 1], [F('c'), 12, 3], [F('b'), 8, 2], [F('a'), 4, 1], [S('founders-fundament'), 55, 11], [J('a'), 150, 15, 6], [J('b'), 14, 3], [J('c'), 22, 4], { of: [[J('d'), 4, 1], [J('e'), 4, 2]] }],
    [[() => FE.tie(), 500, 100, 3.5], [S('founders-crosstie-b'), 36, 12], [S('founders-crosstie-c'), 4, 2], [S('founders-chain-link-flat'), 160, 20, 3.5], [S('founders-chain-link-hook'), 80, 10, 3.5]],
    [[S('fe-m3'), 90, 45, 5], [S('fe-m2'), 28, 14, 5], [S('fe-spine-joint'), 4, 1, 4], [S('fe-rail-joint'), 8, 2, 4], [S('fe-crosstie-d'), 3, 3], [S('fe-cam-mount'), 1, 1], [S('fe-spacing-tool'), 1, 1], [() => key(3), 1, 1], [() => key(2), 1, 1]],
  ];
  const out = [], log = []; let z = 0;
  const block = ([make, n, cols, gap = GAP]) => { const { box, meshes } = bake(make()), b = box.getSize(new THREE.Vector3()), lines = Math.ceil(n / cols); return { box, meshes, n, cols, w: cols * b.x + (cols - 1) * gap, h: lines * b.z + (lines - 1) * gap, dx: b.x + gap, dz: b.z + gap }; };
  const lay = ({ box, meshes, n, cols, dx, dz }, x, z) => {
    for (const [g, ink] of meshes) {
      const many = new THREE.InstancedMesh(g, ink, n);
      for (let i = 0; i < n; i++) many.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x + (i % cols) * dx - box.min.x, -box.min.y, z + Math.floor(i / cols) * dz - box.min.z));
      many.frustumCulled = false; out.push(many);
    }
  };
  for (const row of ROWS) {
    const columns = row.map((it) => {
      if (it === lid) { const o = lid(), b = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); return { w: b.x, h: b.z, put: (x, top) => { o.position.x = x + b.x / 2; o.position.z = top + b.z / 2; out.push(o); } }; }
      const list = (it.of || [it]).map(block), w = Math.max(...list.map((b) => b.w)), high = list.reduce((a, b) => a + b.h, 0);
      return { w, h: high + (list.length - 1) * 16, put: (x, top, all) => { const gap = list.length > 1 ? (all - high) / (list.length - 1) : 0; let y = list.length > 1 ? 0 : (all - high) / 2; for (const b of list) { lay(b, x + (w - b.w) / 2, top + y); y += b.h + gap; } } };
    });
    const sum = columns.reduce((a, b) => a + b.w, 0), space = (WIDE - sum) / (columns.length - 1), high = Math.max(...columns.map((b) => b.h)); let x = 0;
    log.push([Math.round(sum), Math.round(space), Math.round(high), columns.map((b) => `${Math.round(b.w)}x${Math.round(b.h)}`).join(' ')].join(' | '));
    for (const c of columns) { c.put(x, z + (c.h < high && row[0] === lid && c === columns[0] ? (high - c.h) / 2 : 0), high); x += c.w + space; }
    z += high + BETWEEN;
  }
  const edge = new THREE.Mesh(new THREE.BoxGeometry(WIDE, 1, z - BETWEEN), new THREE.MeshBasicMaterial({ visible: false })); // ce que le cadrage doit contenir
  edge.position.set(WIDE / 2, 0.5, (z - BETWEEN) / 2); edge.name = 'cadre'; out.push(edge);
  window.contentLog = log.concat(`hauteur ${Math.round(z - BETWEEN)}`);
  return out;
}
