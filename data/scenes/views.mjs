/* Les vues d'un manuel en 3D, communes à tous les kits : build-lite.mjs et build-starter.mjs décrivent leurs vues, ce
   module les cadre et note, pièce par pièce, ce que chaque vue change. Une vue :
     pick(p)    les pièces posées à cette étape : noires sur cette vue, grises ensuite
     black(p)   d'autres pièces à montrer en noir
     only(p)    la vue ne montre que ces pièces
     apart(p)   le décalage d'une pièce écartée de sa place, avec sa flèche (`arrows: false` : sans ; sur le
                vecteur, `show` : longueur de la flèche, 0 pour n'en pas mettre ; `seat` : point de l'axe de la flèche) ; `seat` : le point visé
     screws     { at, reach, shift } : les vis proches de `at`, sorties de leur trou du côté qu'on voit ;
                ou { pull(p) } : le décalage de chaque vis de la pièce (null : à sa place)
     hide(p)    la pièce, déjà posée, n'est pas montrée sur cette vue (la scène le note : `off`)
     pointers   [{ from, to }] : des flèches posées telles quelles
     signs      [{ icon, at, size, lean }] : le flacon de colle (glue), sa goutte (drop), un logement à laisser vide (cross)
     words      [{ text, at, shift, size }] : un mot court à côté d'une pièce, par exemple la taille d'une vis
     under      la vue regarde par-dessous : ni table ni ombre
     from       la direction d'où l'on regarde. Les quatre directions des manuels : ISO, FACE, OTHER, WIDE
     near       le recul autour des pièces de l'étape (1 : au plus près) ; sans `near`, la vue cadre tout ce qui est posé
     unit       avec `near` : garder aussi le bloc du lift dans le cadre
     at, half   un gros plan : le point visé et la demi-hauteur montrée, en millimètres
     colour     structure noire, rails et chaîne clairs ; `final` : le circuit fini, avec le train */
import * as T from '../../assets/vendor/three/three.module.min.js';

/** Les caisses du train sont blanches, dans toutes les scènes de montage. */
export const TRAIN_WHITE = '#f6f6f4';

export const ISO = [1, 1, -1], FACE = [0, 1, -1], OTHER = [-1, 1, 1], WIDE = [-1, 1, -1];

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const Y = V(0, 1, 0);
const rad = (d) => (d * Math.PI) / 180;
const r2 = (v) => Math.round(v * 100) / 100;
export const pos = (p) => V().setFromMatrixPosition(p.m);
export const dirY = (p) => V(0, 1, 0).transformDirection(p.m);

/** Le décalage d'un clip de spine : dans l'axe de la tête qui le porte. */
export const clipOff = (pieces, by = 30) => {
  const hubs = pieces.filter((p) => /^hub-/.test(p.model));
  return (p) => {
    if (!p.m || p.tag !== 'mounts') return null;
    return dirY(hubs.reduce((x, h) => (pos(h).distanceTo(pos(p)) < pos(x).distanceTo(pos(p)) ? h : x))).multiplyScalar(by);
  };
};

/** Numérote les vues, donne à chaque pièce sa vue (`plate`). `fixed` : la pièce présente dès le départ. */
export function number(PLATES, pieces, fixed) {
  PLATES.forEach((def, i) => { def.n = i + 1; def.fov ||= 15; });
  for (const piece of pieces) {
    const def = PLATES.find((pl) => pl.pick && pl.pick(piece));
    if (!def && !fixed(piece)) throw new Error(`aucune vue ne pose « ${piece.tag} » (${piece.model})`);
    piece.plate = fixed(piece) ? 1 : def.n;
  }
}

/** Les vues telles que assets/js/scene.js les lit. */
/** `shown: false` : la vue garde son numéro, mais une boucle ::assembly la remplace sur la page. */
export const plates = (PLATES) => PLATES.filter((def) => def.shown !== false).map(({ pick, hide, from, near, at, half, unit, black, apart, seat, screws, only, pointers, signs, words, tagUp, ...rest }) => ({ ...rest, ...(only ? { only: true } : {}), ...(pointers ? { pointers: pointers.map((a) => [a.from, a.to].map((P) => P.toArray().map(r2))) } : {}), ...(signs ? { signs: signs.map((s) => ({ ...s, at: s.at.toArray().map(r2) })) } : {}), ...(words ? { tags: (rest.tags || []).concat(words.map((w) => ({ size: 1.6, ...w, at: w.at.toArray().map(r2) }))) } : {}) }));

/** Ce qu'une ligne de pièce ajoute au fichier de la scène. */
export const marks = (piece) => ({
  ...(piece.on ? { on: piece.on } : {}),
  ...(piece.off ? { off: piece.off } : {}),
  ...(piece.apart ? { apart: piece.apart } : {}),
  ...(piece.pull && piece.pull.list.some(Boolean) ? { pull: piece.pull } : {}),
});

/** Marque et cadre toutes les vues. `path`, `lift` : les tracés de la voie ; `unitBox` : l'encombrement du bloc. */
export function compose({ PLATES, pieces, unitBox, path, lift }) {
  const hubs = pieces.filter((p) => /^hub-/.test(p.model));
  /* Ce que chaque vue change à une pièce : noire en plus de celles de l'étape (`on`), écartée de sa place (`apart`). */
  for (const def of PLATES) {
    for (const piece of pieces) {
      if (piece.plate > def.n) continue;
      const own = piece.plate === def.n || (def.only && def.only(piece)) || (def.black && def.black(piece));
      if (own && piece.plate !== def.n) (piece.on ||= []).push(def.n);
      const shift = own && def.apart && def.apart(piece);
      if (shift) (piece.apart ||= {})[def.n] = [...shift.toArray(), ...(shift.seat || def.seat ? (shift.seat || def.seat).toArray() : []), ...(shift.show !== undefined ? [shift.show] : [])].map(r2);
    }
    // Les vis d'une jonction, sorties de leur trou du côté qu'on voit.
    if (def.screws && def.screws.pull) for (const piece of pieces) { const pull = piece.instances && def.screws.pull(piece); if (pull) piece.pull = { n: def.n, list: pull.map((v) => v && v.toArray().map(r2)) }; }
    else if (def.screws) for (const piece of pieces.filter((p) => /^screw/.test(p.model) && p.instances)) piece.pull = { n: def.n, list: piece.instances.map((m) => { const P = V().setFromMatrixPosition(m); return P.distanceTo(def.screws.at) < def.screws.reach && P.z < 0 ? [0, 0, -def.screws.shift] : null; }) };
  }
  /* Le cadrage : la caméra regarde depuis la direction `from` et recule jusqu'à tenir tout ce que la vue montre. */
  {
    const ASPECT = 1680 / 1184, MARGIN = 0.86;
    for (const def of PLATES) {
      if (def.at) { // gros plan : un point et ce qu'on veut voir autour
        const back = V(...def.from).normalize();
        def.target = def.at.toArray().map(r2);
        def.camera = def.at.clone().addScaledVector(back, def.half / Math.tan(rad(def.fov) / 2)).toArray().map(r2);
        continue;
      }
      const pts = def.near && !def.unit ? [] : [...unitBox];
      for (const piece of pieces) {
        if (piece.off && piece.off.includes(def.n)) continue;
        if (def.only ? !def.only(piece) : def.near ? piece.plate !== def.n : piece.plate > def.n && !def.final) continue;
        for (const m of piece.instances || [piece.m]) { const P = V().setFromMatrixPosition(m); if (piece.apart && piece.apart[def.n]) P.add(V(...piece.apart[def.n].slice(0, 3))); if (piece.length) pts.push(V(0, piece.length, 0).applyMatrix4(m)); pts.push(P, P.clone().setY(P.y + 14), P.clone().setY(Math.max(0, P.y - 14))); }
      }
      if (!def.near && (def.final || def.step >= 4)) for (const q of lift) pts.push(q.P.clone().addScaledVector(q.n, 8), q.P.clone().addScaledVector(q.n, -22));
      if (!def.near) for (const q of path) pts.push(q.P);
      const back = V(...def.from).normalize(), f = back.clone().negate(), r = f.clone().cross(Y).normalize(), u = r.clone().cross(f).normalize();
      const tv = Math.tan(rad(def.fov) / 2) * MARGIN, th = tv * ASPECT;
      const box = new T.Box3().setFromPoints(pts), target = box.getCenter(V());
      let d = 0;
      for (let pass = 0; pass < 6; pass++) {
        d = 0;
        for (const P of pts) { const q = P.clone().sub(target), z = q.dot(f); d = Math.max(d, Math.abs(q.dot(r)) / th - z, Math.abs(q.dot(u)) / tv - z); }
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (const P of pts) { const q = P.clone().sub(target), z = q.dot(f) + d; x0 = Math.min(x0, q.dot(r) / z); x1 = Math.max(x1, q.dot(r) / z); y0 = Math.min(y0, q.dot(u) / z); y1 = Math.max(y1, q.dot(u) / z); }
        target.addScaledVector(r, (x0 + x1) / 2 * d).addScaledVector(u, (y0 + y1) / 2 * d);
      }
      d *= def.near || 1; // une étape cadre ses pièces, avec un peu de ce qui les entoure
      def.target = target.toArray().map((v) => Math.round(v));
      def.camera = target.clone().addScaledVector(back, d).toArray().map((v) => Math.round(v));
    }
  }
  // Le nom des têtes, écrit au-dessus d'elles : un Track-B et un Track-C se ressemblent de loin.
  for (const def of PLATES) {
    const heads = def.pick ? hubs.filter((p) => p.plate === def.n) : [];
    if (heads.length) def.tags = heads.map((p) => ({ text: `Track-${p.model.slice(-1).toUpperCase()}`, at: pos(p).add(V(...(((p.apart || {})[def.n] || [0, 0, 0]).slice(0, 3)))).toArray().map(r2), shift: [0, def.tagUp || 1.45] }));
  }
}
