/* Le train en 3D, sur la page du train (directive `::train3d`). Chargé seulement par les pages qui en ont une.

   Sans ce script, la page montre l'image fixe. Avec lui, un bouton « Voir en 3D » remplace l'image par le train, que l'on
   fait tourner, que l'on ouvre en vue éclatée et dont on isole une pièce d'un clic. three.js et les pièces ne sont
   téléchargés qu'au premier clic, depuis /vendor/three et /models : aucun appel hors du site.

   Les pièces (/models/train-pieces.bin) sont des volumes déjà calculés : « TRAIN1 », la longueur du sommaire, le sommaire
   en JSON, puis les tableaux. Une pièce : positions sur 16 bits dans sa boîte, normales et usure sur 8 bits, triangles.
   Unité : le millimètre. Repère : x vers l'avant du train, y vers sa gauche, z vers le haut.

   Le modèle ne se découpe pas comme la liste du manuel (data/sets/train.json, 22 lignes). Trois tables font le lien :
     LIGNES    pour chaque pièce du modèle, les lignes de la liste qu'elle représente ;
     unités    un roulement est dessiné en deux volumes (bague extérieure, bague intérieure) et un porte-roues en
               deux coquilles : le lecteur n'en voit qu'un objet, qu'il survole et isole d'un bloc ;
     REPERES   les repères numérotés de la vue éclatée, un par ligne de la liste, à l'endroit où la pièce se trouve.
   Le lecteur ne lit que les noms et les quantités de la liste, que la page fournit dans `.train3d-lines`. */

const VENDOR = '/vendor/three/';
const MODEL = '/models/train-pieces.bin';
const FOND = '#aca79e';
const MILIEU = -53; // le milieu du train, en x
const ECART_WAGONS = 34; // ce qui sépare deux véhicules dans la vue éclatée

let T = null;
let OrbitControls = null;
let libs = null;
let pieces = null;

function load() {
  if (!libs) {
    libs = Promise.all([import(`${VENDOR}three.module.min.js`), import(`${VENDOR}addons/OrbitControls.js`)]).then(([three, orbit]) => {
      T = three;
      OrbitControls = orbit.OrbitControls;
    });
  }
  return libs;
}

/** Rend une fonction (détail, clé) → géométrie. Une géométrie n'est décodée qu'une fois. */
function loadPieces() {
  if (!pieces) {
    pieces = fetch(MODEL)
      .then((r) => {
        if (!r.ok) throw new Error(`${MODEL} : ${r.status}`);
        return r.arrayBuffer();
      })
      .then((b) => {
        const n = new DataView(b).getUint32(8, true);
        const index = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 12, n)));
        const o = 12 + n;
        const made = new Map();
        return (detail, key) => {
          const k = `${detail} ${key}`;
          if (made.has(k)) return made.get(k);
          const d = index.niveaux[detail][key];
          const g = new T.BufferGeometry();
          const q = new Uint16Array(b, o + d.p, 3 * d.n);
          const p = new Float32Array(3 * d.n);
          const box = d.boite;
          for (let i = 0; i < p.length; i++) {
            const a = i % 3;
            p[i] = box[a] + (q[i] / 65535) * (box[a + 3] - box[a]);
          }
          g.setAttribute('position', new T.BufferAttribute(p, 3));
          g.setAttribute('normal', new T.BufferAttribute(new Int8Array(b, o + d.N, 3 * d.n), 3, true));
          g.setAttribute('usure', new T.BufferAttribute(new Uint8Array(b, o + d.U, 2 * d.n), 2, true));
          g.setIndex(new T.BufferAttribute(new (d.gros ? Uint32Array : Uint16Array)(b, o + d.ix, d.t), 1));
          g.computeBoundingBox();
          g.computeBoundingSphere();
          made.set(k, g);
          return g;
        };
      });
  }
  return pieces;
}

/* ---------- Les cotes du train, en millimètres ---------- */

const COTES = (() => {
  const k = { entraxe: 19, rail: 1.6, pas: 38.5, premier: 33.6, wagons: 3, porteuse: { D: 6 }, galet: { D: 5 }, jeu: 0.02 };
  k.Y = k.entraxe / 2; // un rail
  k.zPorteuse = k.rail + k.porteuse.D / 2 + k.jeu; // l'axe de la roue porteuse
  k.yGalet = k.rail + k.galet.D / 2 + k.jeu; // l'axe de la roue latérale, compté depuis le rail
  k.zDessous = -(k.rail + k.galet.D / 2 + k.jeu); // l'axe de la roue de dessous
  k.zAttelage = 3.9; // l'axe du timon, de la rotule et du crochet
  k.xCrochet = -10;
  k.xRotule = k.pas + k.xCrochet;
  k.xTimon = [k.premier - 10.1, k.premier - 3.4]; // les deux roulements du timon de tête
  return k;
})();
const PLANCHER = [10.15, 8.8]; // rangée arrière, rangée avant
const PLACES = [[-3.06, 1, 0], [-3.06, -1, 0], [12.3, 1, 1], [12.3, -1, 1]].map(([x, c, r]) => ({ x, y: c * 6.43, z: PLANCHER[r], cote: c, rangee: r }));
const VIS_CAISSE = [[11.65, 4.7], [11.65, -4.7], [6.3, 4.7], [6.3, -4.7]];
const VIS_NEZ = [[-6.2, 4.7], [-6.2, -4.7]];
const CHARNIERE = [-2.55, 0, 10.7]; // l'axe de la barre de maintien, depuis le pied du siège
const VIS_COQUILLE = [[2.62, 2.5], [2.62, -2.85]];
const FACE_VIS = 3.45;
const APPUI_CHASSIS = 4.35;
const APPUI_CHARIOT = 4.6;
const CABLE = [-10.8, 2];
const PAS_TRAVERSE = 14.2;

/* ---------- Du modèle à la liste du manuel ---------- */

// La matière de chaque pièce du modèle.
const MATIERE = {
  chariot: 'noir', nez: 'blanc', chassis_avant: 'timon', chassis_milieu: 'timon', chassis_arriere: 'timon', caisse: 'blanc',
  coque_siege: 'blanc', garniture: 'garniture', harnais_gauche: 'fil', harnais_droit: 'fil', coquille_avant: 'grenu', coquille_arriere: 'grenu',
  roue_porteuse: 'acier', roue_laterale: 'acier', roue_dessous: 'acier', roulement_timon: 'acier', bague_galet: 'acier',
  vis_coquille: 'visserie', vis_caisse: 'visserie', vis_nez: 'visserie',
};
// Les lignes de la liste (numéros de data/sets/train.json, à partir de 1) que chaque pièce du modèle représente.
const LIGNES = {
  roue_porteuse: [1], roue_laterale: [2], roue_dessous: [2], vis_coquille: [3], roulement_timon: [4], vis_caisse: [5], vis_nez: [6],
  coquille_avant: [7, 8], coquille_arriere: [7, 8], chariot: [9, 10],
  chassis_avant: [11, 13, 15], chassis_milieu: [11, 14, 15], chassis_arriere: [12, 14, 16],
  caisse: [17], garniture: [18], coque_siege: [19], harnais_gauche: [20], harnais_droit: [20], nez: [21, 22],
};
// La bague intérieure d'un roulement en fait partie : elle prend sa ligne.
const DE_LA_ROUE = { t0: [4], t1: [4] };

/* Les repères de la vue éclatée. Un par ligne de la liste.
     n    les numéros portés                v   le véhicule : 0, le châssis avant ; 1 à 3, les wagons
     p    la pièce du modèle visée          s   son sous-ensemble, i son rang quand il y en a plusieurs
     at   le point visé, en fractions de la boîte de la pièce, dans son propre repère
     off  où se place le numéro, depuis ce point : [vers la droite, vers le haut] de l'image de départ, en millimètres.
          Le numéro est ensuite attaché au modèle : il tourne avec lui. */
const REPERES = [
  { n: [21], v: 0, p: 'nez', at: [0.6, 0.5, 1], off: [-3, 13] },
  { n: [22], v: 0, p: 'nez', at: [0.45, 0.5, -0.6], off: [11, 15] },
  { n: [9], v: 0, p: 'chariot', at: [0.6, 0.75, 1], off: [-19, -11] },
  { n: [10], v: 0, p: 'chariot', at: [0.05, 0.5, 0.35], off: [11, 1] },
  { n: [6], v: 0, p: 'vis_nez', i: 0, at: [0.5, 0.5, 0.5], off: [-6, -10] },
  { n: [13], v: 1, p: 'chassis_avant', at: [1, 0.5, 0.55], off: [-3, -13] },
  { n: [4], v: 1, p: 'roulement_timon', i: 1, at: [0.5, 0.5, 0.5], off: [-4, 11] },
  { n: [17], v: 1, p: 'caisse', at: [0.3, 1, 0.5], off: [11, -5] },
  { n: [20], v: 2, p: 'harnais_gauche', s: 'siège arrière gauche', at: [0.5, 0.5, 1], off: [7, 12] },
  { n: [19], v: 2, p: 'coque_siege', s: 'siège arrière droit', at: [0.5, 0.5, 1], off: [-2, 12] },
  { n: [18], v: 2, p: 'garniture', s: 'siège avant droit', at: [0.5, 0, 0.6], off: [-11, 4] },
  { n: [14], v: 2, p: 'chassis_milieu', at: [1, 0.5, 0.55], off: [-2, -13] },
  { n: [11], v: 2, p: 'chassis_milieu', at: [0.02, 0.5, 0.95], off: [4, 11] },
  { n: [15], v: 2, p: 'chassis_milieu', at: [0.3, 0.75, 0], off: [-2, -25] },
  { n: [5], v: 2, p: 'vis_caisse', i: 0, at: [0.5, 0.5, 0.5], off: [-9, -13] },
  { n: [12], v: 3, p: 'chassis_arriere', at: [0.03, 0.5, 0.95], off: [4, 10] },
  { n: [16], v: 3, p: 'chassis_arriere', at: [0.35, 0.75, 0], off: [-8, -15] },
  { n: [7, 8], v: 3, p: 'coquille_arriere', s: 'porte-roues gauche', at: [0, 0.5, 0.7], off: [12, 8] },
  { n: [1], v: 3, p: 'roue_porteuse', s: 'porte-roues gauche', at: [0.76, 0.76, 0.5], off: [6, 12] },
  { n: [2], v: 3, p: 'roue_laterale', s: 'porte-roues gauche', at: [0.5, 0.5, 0.5], off: [13, -3] },
  { n: [3], v: 3, p: 'vis_coquille', s: 'porte-roues gauche', i: 1, at: [0.5, 0.5, 0.5], off: [-2, -14] },
];

/* ---------- Le montage : chaque pièce est accrochée à une autre ---------- */

const { PI } = Math;
const COUCHE = [-PI / 2, 0, 0];
const X_AVANT = [0, PI / 2, 0];
const TETE_BAS = [PI, 0, 0];

// Une liaison : [pièce, sur quoi, par quel point, orientation, écart de la vue éclatée, moment, compléments].
// Une roue est d'une seule pièce, avec son pivot en cône de chaque côté (data/scenes/wheels.mjs).
function porteRoues(c, sur, cote, tete = 1) {
  const s = cote;
  const y = s * c.Y;
  const t = (dy, z) => [0, y + s * dy, z];
  const M = s > 0 ? 1 : -1;
  const haut = [0, s * 15, 10];
  const flanc = [-4, s * 36, 6];
  const bas = [0, s * 15, -10];
  const L = [
    ['coquille_avant', sur, [0, y, 0], [0, 0, 0], [9, s * 17, 0], 0.35, { miroir: M, tete, g: 'c' }],
    ['coquille_arriere', sur, [0, y, 0], [0, 0, 0], [-9, s * 17, 0], 0.35, { miroir: M, tete, g: 'c' }],
    ...VIS_COQUILLE.map(([v, z]) => ['vis_coquille', sur, [tete * FACE_VIS, y + s * v, z], [0, (tete * PI) / 2, 0], [tete * 19, s * 17, 0], 0.15, {}]),
    ['roue_porteuse', sur, t(0, c.zPorteuse), COUCHE, haut, 0.3, { g: 'p' }],
    ['roue_laterale', sur, t(c.yGalet, 0), [0, 0, 0], flanc, 0.3, { g: 'l' }],
    ['roue_dessous', sur, t(0, c.zDessous), COUCHE, bas, 0.3, { g: 'd' }],
  ];
  for (const l of L) l[6].sous = `porte-roues ${s > 0 ? 'gauche' : 'droit'}`;
  return L;
}
function liaisonsChariot(c) {
  return [
    ['chariot', null, [0, 0, 0], [0, 0, 0], [0, 0, 0], 0.5, {}],
    ['nez', 'chariot', [0, 0, 0], [0, 0, 0], [3, 0, 17], 0.5, {}],
    ...VIS_NEZ.map(([x, y]) => ['vis_nez', 'chariot', [x, y, APPUI_CHARIOT], TETE_BAS, [0, 0, -13], 0.1, {}]),
    ...porteRoues(c, 'chariot', 1, -1),
    ...porteRoues(c, 'chariot', -1, -1),
  ];
}
function liaisonsWagon(c, i) {
  const ch = i === 0 ? 'chassis_avant' : i === c.wagons - 1 ? 'chassis_arriere' : 'chassis_milieu';
  return [
    [ch, null, [0, 0, 0], [0, 0, 0], [0, 0, 0], 0.5, {}],
    // les deux roulements à billes glissent le long de la tige, vers le châssis avant
    ...(i ? [] : c.xTimon.flatMap((x, j) => [
      ['roulement_timon', ch, [x, 0, c.zAttelage], X_AVANT, [12 - 2.2 * j, 0, 0], 0.2, { g: `t${j}` }],
      ['bague_galet', ch, [x, 0, c.zAttelage], X_AVANT, [12 - 2.2 * j, 0, 0], 0.2, { g: `t${j}` }],
    ])),
    ['caisse', ch, [0, 0, 0], [0, 0, 0], [0, 0, 15], 0.6, {}],
    ...VIS_CAISSE.map(([x, y]) => ['vis_caisse', ch, [x, y, APPUI_CHASSIS], TETE_BAS, [0, 0, -13], 0.1, {}]),
    ...PLACES.flatMap((p) => {
      const sous = `siège ${p.rangee ? 'avant' : 'arrière'} ${p.cote > 0 ? 'gauche' : 'droit'}`;
      return [
        ['coque_siege', 'caisse', [p.x, p.y, p.z], [0, 0, 0], [-1.6, p.cote * 5, 14], 0.3, { sous }],
        ['garniture', 'caisse', [p.x, p.y, p.z], [0, 0, 0], [2.2, p.cote * 5, 14], 0.25, { sous }],
        [p.cote > 0 ? 'harnais_gauche' : 'harnais_droit', 'caisse', [p.x + CHARNIERE[0], p.y, p.z + CHARNIERE[2]], [0, 0, 0], [5, p.cote * 12, 23], 0.15, { sous }],
      ];
    }),
    ...porteRoues(c, ch, 1),
    ...porteRoues(c, ch, -1),
  ];
}

// Monte un véhicule. Chaque pièce est un nœud ; `userData` dit ce qu'elle est et à quelle unité elle appartient.
function monte(liaisons, c, { mat, prefixe, geo }) {
  const g = new T.Group();
  const noeuds = {};
  const tous = [];
  g.name = prefixe;
  // chaque porte-roues suit son rail
  const roues = [1, -1].map((s) => {
    const r = new T.Group();
    r.position.set(0, s * c.Y, c.zPorteuse);
    g.add(r);
    return r;
  });
  for (const [id, sur, pose, tourne, ecart, moment, plus] of liaisons) {
    const n = new T.Object3D();
    const rang = tous.filter((q) => q.userData.piece === id).length;
    const cle = [id, plus.tete, plus.miroir].filter((x) => x !== undefined).join(' ');
    const sous = plus.sous || '';
    n.name = `${prefixe}.${id}.${rang + 1}`;
    const surRoues = sous.startsWith('porte-roues') ? roues[sous.endsWith('gauche') ? 0 : 1] : null;
    const parent = surRoues || (sur && !noeuds[sur].userData.racine ? noeuds[sur] : g);
    n.position.set(...pose);
    if (surRoues) n.position.sub(surRoues.position);
    n.rotation.set(...tourne);
    n.userData = {
      piece: id,
      sous,
      unite: plus.g ? `${prefixe}/${sous}/${plus.g}` : n.name,
      lignes: LIGNES[id] || DE_LA_ROUE[plus.g] || [],
      repos: n.position.clone(),
      ecart: new T.Vector3(...ecart),
      moment,
      racine: !sur,
      cle,
      geo: geo(cle),
      mat: mat[MATIERE[id]],
    };
    if (!noeuds[id]) noeuds[id] = n;
    parent.add(n);
    tous.push(n);
  }
  g.userData = { noeuds: tous };
  return g;
}

// Le train complet, posé à plat : { groupe, vehicules, noeuds, eclate(k), ouvre(noeud, k) }
function train(geo) {
  const c = COTES;
  const mat = matieres();
  const groupe = new T.Group();
  const vehicules = [monte(liaisonsChariot(c), c, { mat, prefixe: 'tete', geo })];
  for (let i = 0; i < c.wagons; i++) vehicules.push(monte(liaisonsWagon(c, i), c, { mat, prefixe: `wagon${i + 1}`, geo }));
  groupe.add(...vehicules);
  const noeuds = vehicules.flatMap((v) => v.userData.noeuds);
  // Sur une voie droite : le châssis avant à l'origine, le premier wagon derrière lui, puis un wagon tous les `pas`.
  vehicules.forEach((v, k) => {
    v.position.set(k ? -c.premier - (k - 1) * c.pas : 0, 0, 0);
    v.userData.repos = v.position.clone();
  });
  // La vue éclatée : k va de 0, monté, à 1, démonté. Chaque pièce part à son moment.
  const doux = (x) => x * x * (3 - 2 * x);
  const eclate = (k) => {
    for (const n of noeuds) {
      const u = n.userData;
      n.position.copy(u.repos).addScaledVector(u.ecart, doux(Math.min(1, Math.max(0, (k - u.moment * 0.45) / 0.55))));
    }
    const w = doux(Math.min(1, k / 0.7));
    const m = (vehicules.length - 1) / 2;
    vehicules.forEach((v, i) => v.position.copy(v.userData.repos).setX(v.userData.repos.x + (m - i) * ECART_WAGONS * w));
  };
  // relève ou baisse une barre de maintien
  const ouvre = (n, k) => {
    n.rotation.y = k * -1.9;
  };
  return { groupe, vehicules, noeuds, matieres: mat, eclate, ouvre };
}

/* Le montage pièce par pièce, le train sur ses rails : les roues et leurs porte-roues, les châssis, les roulements, les caisses, les sièges,
   et les vis à la fin. Rend l'instant où chaque pièce arrive, en secondes, et la durée totale. */
const ORDRE = [['coquille_arriere'], ['roue_porteuse', 'roue_laterale', 'roue_dessous'], ['coquille_avant'], ['vis_coquille'], ['chariot', 'chassis_avant', 'chassis_milieu', 'chassis_arriere'], ['roulement_timon', 'bague_galet'], ['nez', 'caisse'], ['garniture', 'coque_siege', 'harnais_gauche', 'harnais_droit'], ['vis_nez', 'vis_caisse']];
const POSE = 0.55; // le temps qu'une pièce met à arriver
function calendrier(vehicules) {
  const du = new Map();
  let t = 0.5;
  for (const pieces of ORDRE) {
    const unites = new Map(); // un roulement est fait de deux volumes : ils arrivent ensemble
    for (const v of vehicules) for (const n of v.userData.noeuds) if (pieces.includes(n.userData.piece)) unites.set(n.userData.unite, [...(unites.get(n.userData.unite) || []), n]);
    const pas = unites.size > 8 ? 0.09 : 0.4;
    for (const noeuds of unites.values()) { for (const n of noeuds) du.set(n, t); t += pas; }
    t += 0.3;
  }
  return { du, total: t + POSE };
}

/* ---------- Les matières ----------
   Elles s'ajoutent aux matières de three.js : un grain très fin dans l'épaisseur du plastique, un voile de poussière
   dans les creux (attribut « usure », premier canal), des arêtes éclaircies par le frottement (second canal), un grain
   plus gros sur le pan incliné des porte-roues, et des stries circulaires sur les pièces tournées. */

const COULEURS = { blanc: '#d2d4d5', noir: '#222325', garniture: '#ab7845', fil: '#17181a', acier: '#c9cbce', visserie: '#b9bbbe' };
const FICHES = {
  blanc: { c: 'blanc', r: 0.42, m: 0, grain: 0.0012, taille: 5, creux: 0.3, poussiere: '#8a8c8e', arete: 0.02 },
  noir: { c: 'noir', r: 0.37, m: 0, grain: 0.0045, taille: 9, creux: 0.14, poussiere: '#6d6a63', arete: 0.1 },
  grenu: { c: 'noir', r: 0.37, m: 0, grain: 0.0045, taille: 9, creux: 0.14, poussiere: '#6d6a63', arete: 0.1, grenu: 1 },
  garniture: { c: 'garniture', r: 0.47, m: 0, grain: 0.0012, taille: 6, creux: 0.34, poussiere: '#6b4a2a', arete: 0.05, voile: 0.06 },
  fil: { c: 'fil', r: 0.3, m: 0, grain: 0.0015, taille: 7, creux: 0.06, poussiere: '#6d6a63', arete: 0.05 },
  timon: { c: 'noir', r: 0.37, m: 0, grain: 0.0045, taille: 9, creux: 0.14, poussiere: '#6d6a63', arete: 0.1, frotte: 1 },
  acier: { c: 'acier', r: 0.27, m: 1, grain: 0, taille: 1, creux: 0.95, poussiere: '#121110', arete: 0, tour: 1 },
  visserie: { c: 'visserie', r: 0.34, m: 1, grain: 0.0012, taille: 8, creux: 0.75, poussiere: '#171614', arete: 0.1 },
};
const BRUIT = `
float hs(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bruit(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hs(i), hs(i + vec3(1,0,0)), f.x), mix(hs(i + vec3(0,1,0)), hs(i + vec3(1,1,0)), f.x), f.y), mix(mix(hs(i + vec3(0,0,1)), hs(i + vec3(1,0,1)), f.x), mix(hs(i + vec3(0,1,1)), hs(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

function matiere(f, couleur) {
  const m = new T.MeshStandardMaterial({ color: couleur, roughness: f.r, metalness: f.m, envMapIntensity: f.m ? 1.7 : f.c === 'noir' || f.c === 'fil' ? 1.35 : 1 });
  const u = {
    grain: { value: new T.Vector2(f.grain, f.taille) },
    usureK: { value: new T.Vector4(f.creux, f.arete, f.tour || 0, f.frotte || 0) },
    poussiere: { value: new T.Color(f.poussiere) },
    special: { value: new T.Vector3(f.grenu || 0, f.voile || 0, f.c === 'noir' ? 1 : 0) },
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 usure; varying vec2 vUsure; varying vec3 vPiece, vNPiece;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvUsure = usure; vPiece = position; vNPiece = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vUsure; varying vec3 vPiece, vNPiece; uniform vec2 grain; uniform vec4 usureK; uniform vec3 poussiere, special;${BRUIT}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float nuage = bruit(vPiece * 1.3 + 7.), creuxK = clamp(vUsure.x * 1.5, 0., 1.), dessus = .55 + .45 * clamp(vNPiece.z, 0., 1.);
        float depot = usureK.x * creuxK * mix(1., dessus * (.65 + .7 * nuage), 1. - step(.5, metalness));
        diffuseColor.rgb = mix(diffuseColor.rgb, poussiere, clamp(depot, 0., .9));
        float zone = max(smoothstep(18.5, 21., vPiece.x), smoothstep(-7.6, -9.2, vPiece.x)), frotte = usureK.w * zone * (.25 + .75 * smoothstep(.35, .75, bruit(vec3(vPiece.x * .9, vPiece.yz * 5.))));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34), usureK.y * vUsure.y * (1. - step(.5, metalness)) + frotte * .07);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + depot * .35 + (nuage - .5) * .10 - vUsure.y * mix(.10, .05, usureK.z) - frotte * .22, .08, 1.);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .80, .56) * special.y * (.8 + .9 * vUsure.y) * (1. - .6 * creuxK);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 q = vPiece * grain.y; float net = 1. - smoothstep(.35, 1.1, length(fwidth(q))), haut = (bruit(q) + .5 * bruit(q * 2.1)) * grain.x * net;
          if (usureK.z > .5) { float ray = length(vPiece.xy), axe = abs(vNPiece.z); vec3 st = mix(vec3(vPiece.z * 26., 1., 3.), vec3(ray * 26., 5., 2.), axe); float n2 = 1. - smoothstep(.3, 1., fwidth(mix(vPiece.z, ray, axe)) * 26.); haut += bruit(st) * .0016 * n2 * (1. - .75 * vUsure.y); }
          float pan = special.x * smoothstep(.3, .5, abs(vNPiece.y)) * smoothstep(.45, .65, vNPiece.z) * smoothstep(1.9, 2.3, vPiece.z) * smoothstep(4.2, 3.8, vPiece.z), gros = clamp(pan + special.z * .35 * smoothstep(.4, .9, vUsure.y), 0., 1.);
          if (gros > .01) { vec3 g = vPiece * 9.; haut += gros * (bruit(g) + .55 * bruit(g * 2.2)) * .026 * (1. - smoothstep(.7, 2.2, length(fwidth(g)))); }
          vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection;
          vec3 pente = sign(det) * (dFdx(haut) * r1 + dFdy(haut) * r2); normal = normalize(abs(det) * normal - pente); }`);
  };
  m.customProgramCacheKey = () => `train3d ${Object.keys(FICHES).find((k) => FICHES[k] === f)}`;
  return m;
}
const matieres = () => Object.fromEntries(Object.entries(FICHES).map(([k, f]) => [k, matiere(f, COULEURS[f.c])]));

/* ---------- Le dessin : toutes les pièces identiques partent en une seule fois ---------- */

class Instances {
  constructor(noeuds) {
    this.groupe = new T.Group();
    this.lots = [];
    const l = new Map();
    for (const n of noeuds) {
      const c = n.userData.cle;
      if (!l.has(c)) l.set(c, []);
      l.get(c).push(n);
    }
    for (const [cle, liste] of l) {
      const im = new T.InstancedMesh(liste[0].userData.geo, liste[0].userData.mat, liste.length);
      im.castShadow = im.receiveShadow = true;
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.lots.push({ cle, liste, im, ici: liste });
      this.groupe.add(im);
    }
  }
  // change de niveau de détail
  niveau(geo) {
    for (const { cle, im } of this.lots) im.geometry = geo(cle);
  }
  // recopie la place de chaque pièce ; `montre(noeud)` dit lesquelles se voient
  maj(montre = () => true) {
    for (const lot of this.lots) {
      let k = 0;
      lot.ici = [];
      for (const n of lot.liste) {
        if (!montre(n)) continue;
        n.updateWorldMatrix(true, false);
        lot.im.setMatrixAt(k++, n.matrixWorld);
        lot.ici.push(n);
      }
      lot.im.count = k;
      lot.im.visible = k > 0;
      lot.im.instanceMatrix.needsUpdate = true;
    }
  }
  // de quoi trouver la pièce sous un point : chaque pièce est dessinée d'une couleur qui est son numéro
  reperage() {
    const scene = new T.Scene();
    const numeros = [];
    scene.matrixWorldAutoUpdate = false;
    const maj = () => {
      scene.clear();
      numeros.length = 0;
      for (const { im, ici } of this.lots) {
        if (!im.visible) continue;
        const m = new T.InstancedMesh(
          im.geometry,
          new T.ShaderMaterial({
            glslVersion: T.GLSL3,
            uniforms: { base: { value: numeros.length + 1 } },
            vertexShader: 'flat out float n; uniform float base; void main(){ n = base + float(gl_InstanceID); gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }',
            fragmentShader: 'flat in float n; out vec4 c; void main(){ c = vec4(mod(n, 256.), floor(n / 256.), 0., 255.) / 255.; }',
          }),
          0
        );
        m.instanceMatrix = im.instanceMatrix;
        m.count = im.count;
        m.frustumCulled = false;
        scene.add(m);
        numeros.push(...ici);
      }
    };
    const cible = new T.WebGLRenderTarget(1, 1);
    const p = new Uint8Array(4);
    // x et y en pixels, dans un cadre de w × h
    const sous = (R, camera, x, y, w, h) => {
      maj();
      const c = camera.clone();
      c.setViewOffset(w, h, x, y, 1, 1);
      const a = new T.Color();
      const o = R.getClearAlpha();
      R.getClearColor(a);
      R.setRenderTarget(cible);
      R.setClearColor(0, 0);
      R.clear();
      R.render(scene, c);
      R.readRenderTargetPixels(cible, 0, 0, 1, 1, p);
      R.setRenderTarget(null);
      R.setClearColor(a, o);
      scene.children.forEach((m) => m.material.dispose());
      return numeros[p[0] + 256 * p[1] - 1] || null;
    };
    sous.dispose = () => cible.dispose();
    return sous;
  }
}

// Un tronçon de voie droite pour poser le train : deux rails, le câble central, une traverse tous les 14,2 mm.
function voie(x0, x1, traverse, leger) {
  const c = COTES;
  const g = new T.Group();
  const L = x1 - x0;
  const gris = new T.MeshStandardMaterial({ color: '#b2b5b9', roughness: 0.36, metalness: 0.25 });
  const sombre = new T.MeshStandardMaterial({ color: '#1f2123', roughness: 0.62 });
  const tube = (r, e, y, z, m) => {
    const s = new T.Shape().absarc(0, 0, r, 0, 2 * PI);
    s.holes.push(new T.Path().absarc(0, 0, e, 0, 2 * PI, true));
    const geo = new T.ExtrudeGeometry(s, { depth: L - 0.3, bevelThickness: 0.15, bevelSize: 0.15, bevelOffset: -0.15, bevelSegments: 2, curveSegments: leger ? 20 : 40 });
    const o = new T.Mesh(geo.rotateY(PI / 2).translate(x0 + 0.15, y, z), m);
    o.castShadow = o.receiveShadow = true;
    g.add(o);
  };
  for (const s of [1, -1]) tube(c.rail, 0.7, s * c.Y, 0, gris);
  tube(CABLE[1], 0.9, 0, CABLE[0], sombre);
  const k = Math.floor((L - 8) / PAS_TRAVERSE) + 1;
  const im = new T.InstancedMesh(traverse, sombre, k);
  const M = new T.Matrix4();
  const d0 = (x0 + x1) / 2 - ((k - 1) * PAS_TRAVERSE) / 2;
  for (let i = 0; i < k; i++) im.setMatrixAt(i, M.makeTranslation(d0 + i * PAS_TRAVERSE, 0, 0));
  im.castShadow = im.receiveShadow = true;
  im.computeBoundingSphere();
  g.add(im);
  return { groupe: g, traverses: im, matieres: [gris, sombre] };
}

/* ---------- La vue ---------- */

const doux = (x) => {
  x = Math.min(1, Math.max(0, x));
  return x * x * x * (x * (6 * x - 15) + 10);
};

/**
 * Construit le train dans `canvas`, qui occupe `stage`. `options` : { eclate, pixelRatio, repos }.
 * Rend { explode(on), harness(on), isolate(noeud), back(), reset(), zoom(k), settle(), markers(), dispose(), on }.
 */
export async function view(stage, canvas, options = {}) {
  await load();
  const geometrie = await loadPieces();
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const etroit = matchMedia('(max-width: 760px)');

  const R = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  R.shadowMap.autoUpdate = false;
  R.toneMapping = T.NoToneMapping;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(24, 16 / 9, 10, 2000);
  camera.up.set(0, 0, 1);
  const orbite = new OrbitControls(camera, canvas);
  // OrbitControls bloque tous les gestes du doigt : on rend à la page son défilement vertical.
  canvas.style.touchAction = 'pan-y';

  // Le fond, tel qu'il doit sortir après la courbe de l'image.
  scene.background = (() => {
    const c = new T.Color(FOND);
    const E = 0.72;
    const inv = (y) => (y <= E ? y : E - (1 - E) * Math.log(1 - (y - E) / (1 - E)));
    return new T.Color(inv(c.r), inv(c.g), inv(c.b));
  })();
  {
    // les reflets : un studio sombre, une grande boîte à lumière au-dessus, deux bandes sur les côtés, le sol clair dessous
    const e = new T.Scene();
    const pan = (x, y, z, w, h, i) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i * 0.98), side: T.DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      e.add(m);
    };
    e.background = new T.Color(0.2, 0.195, 0.19);
    pan(0, 0, 10, 13, 9, 3.4);
    pan(-11, -3, 4, 5, 9, 4.5);
    pan(10, 6, 5, 3, 10, 5);
    pan(3, -12, 3, 10, 3, 2);
    pan(0, 0, -8, 30, 30, 0.4);
    const pmrem = new T.PMREMGenerator(R);
    scene.environment = pmrem.fromScene(e, 0.02).texture;
    pmrem.dispose();
  }
  const cle = new T.DirectionalLight('#fff6ea', 2.15);
  const contre = new T.DirectionalLight('#eaf1ff', 0.8);
  const ciel = new T.HemisphereLight('#ffffff', '#a59c8c', 0.85);
  ciel.position.set(0, 0, 1);
  cle.castShadow = true;
  cle.shadow.mapSize.set(etroit.matches ? 2048 : 4096, etroit.matches ? 2048 : 4096);
  cle.shadow.radius = 5;
  scene.add(cle, cle.target, contre, contre.target, ciel);

  // le bout de la voie et de son ombre se perd dans le fond
  const loin = { value: new T.Vector3(MILIEU, 105, 190) };
  const fondu = { value: 1 };
  const efface = (m) => {
    m.transparent = true;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { loin, fondu });
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vX;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nvX = (modelMatrix * q).x; }');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vX; uniform vec3 loin; uniform float fondu;')
        .replace(/}\s*$/, 'gl_FragColor.a *= fondu * (1. - smoothstep(loin.y, loin.z, abs(vX - loin.x))); }');
    };
    m.customProgramCacheKey = () => 'train3d voie';
    return m;
  };
  const sol = new T.Mesh(new T.PlaneGeometry(900, 900), efface(new T.ShadowMaterial({ color: '#1d1812', opacity: 0.42 })));
  sol.position.set(MILIEU, 0, -14.4);
  sol.receiveShadow = true;
  scene.add(sol);

  // L'image est calculée en lumière linéaire, puis passe par une courbe douce dans les hautes lumières.
  const tampon = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 });
  const sortie = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { tDiffuse: { value: tampon.texture } },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; varying vec2 v;
        vec3 courbe(vec3 x){ vec3 a = vec3(.72); return mix(x, a + (1. - a) * (1. - exp(-(x - a) / (1. - a))), step(a, x)); }
        vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
        void main(){ gl_FragColor = vec4(srgb(courbe(max(texture2D(tDiffuse, v).rgb, 0.))) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255., 1.); }`,
    })
  );
  sortie.frustumCulled = false;
  const ecran = new T.Scene();
  ecran.add(sortie);
  const face = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  /* ----- l'état ----- */
  const etat = {
    eclate: options.eclate ? 1 : 0,
    versEclate: options.eclate ? 1 : 0,
    ouvert: 0,
    versOuvert: 0,
    monte: null, // le montage en cours : les secondes écoulées
    seule: null, // l'unité isolée : une liste de nœuds
    survol: [],
    detail: etroit.matches ? 'leger' : 'moyen',
    ratio: options.pixelRatio || Math.min(window.devicePixelRatio || 1, 2),
    sale: true,
    mesure: [],
  };
  const on = { state() {}, hover() {}, frame() {} };
  let mouvement = null;
  let marche = false;
  let parti = false;

  const T1 = train((k) => geometrie(etat.detail, k));
  const V1 = voie(MILIEU - 200, MILIEU + 200, geometrie(etat.detail, 'traverse'), etat.detail === 'leger');
  V1.matieres.forEach(efface);
  const instances = new Instances(T1.noeuds);
  const sous = instances.reperage();
  scene.add(T1.groupe, V1.groupe, instances.groupe);
  const plan = calendrier(T1.vehicules);
  const unite = (n) => T1.noeuds.filter((m) => m.userData.unite === n.userData.unite);

  function pose() {
    T1.eclate(etat.eclate);
    // une unité isolée se montre assemblée : les deux coquilles d'un porte-roues, refermées
    if (etat.seule) for (const n of etat.seule) n.position.copy(n.userData.repos);
    for (const n of T1.noeuds) if (n.userData.piece.startsWith('harnais')) T1.ouvre(n, doux(etat.ouvert));
    if (etat.monte !== null)
      for (const n of T1.noeuds) {
        const u = Math.min(1, Math.max(0, (etat.monte - plan.du.get(n)) / POSE));
        const { repos, ecart, racine } = n.userData;
        n.position.copy(repos).addScaledVector(racine ? camera.up : ecart, (1 - doux(u)) * (racine ? 16 : 1));
      }
    instances.maj((n) => (etat.monte === null || etat.monte > plan.du.get(n)) && (!etat.seule || etat.seule.includes(n)));
    fondu.value = etat.seule ? 0 : 1 - doux(etat.eclate * 2.2);
    V1.groupe.visible = sol.visible = fondu.value > 0.002;
    for (const m of V1.groupe.children) m.castShadow = fondu.value > 0.5;
  }

  /* ----- les repères ----- */
  const DEPART = () => new T.Vector3(0.62, 0.95, 0.42).normalize();
  const droite = new T.Vector3().crossVectors(camera.up, DEPART()).normalize();
  const haut = new T.Vector3().crossVectors(DEPART(), droite);
  const reperes = REPERES.map((r) => {
    const v = T1.vehicules[r.v].userData.noeuds.filter((n) => n.userData.piece === r.p && (!r.s || n.userData.sous === r.s));
    return { ...r, noeud: v[r.i || 0], off: droite.clone().multiplyScalar(r.off[0]).addScaledVector(haut, r.off[1]).toArray() };
  }).filter((r) => r.noeud);
  const point = new T.Vector3();
  const vise = (r) => {
    const b = r.noeud.userData.geo.boundingBox;
    r.noeud.updateWorldMatrix(true, false);
    return point.set(b.min.x + r.at[0] * (b.max.x - b.min.x), b.min.y + r.at[1] * (b.max.y - b.min.y), b.min.z + r.at[2] * (b.max.z - b.min.z)).applyMatrix4(r.noeud.matrixWorld).clone();
  };
  /** Les repères à l'écran : [{ n, x, y, ax, ay }], en pixels de la vue ; (x, y) le numéro, (ax, ay) le point visé. */
  function markers() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    camera.updateMatrixWorld();
    const ecran2 = (p) => {
      p.project(camera);
      return [((p.x + 1) / 2) * w, ((1 - p.y) / 2) * h];
    };
    return reperes.map((r) => {
      const a = vise(r);
      const [x, y] = ecran2(a.clone().add(new T.Vector3(...r.off)));
      const [ax, ay] = ecran2(a);
      return { n: r.n, x, y, ax, ay };
    });
  }

  /* ----- la caméra ----- */
  const boite = (noeuds) => {
    const b = new T.Box3();
    const c = new T.Box3();
    for (const n of noeuds) {
      n.updateWorldMatrix(true, false);
      b.union(c.copy(n.userData.geo.boundingBox).applyMatrix4(n.matrixWorld));
    }
    return b;
  };
  // les coins de chaque pièce, et les numéros de la vue éclatée : tout ce qui doit tenir dans le cadre
  const coins = (noeuds, avecReperes) => {
    const l = [];
    for (const n of noeuds) {
      const b = n.userData.geo.boundingBox;
      n.updateWorldMatrix(true, false);
      for (let i = 0; i < 8; i++) l.push(new T.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(n.matrixWorld));
    }
    if (avecReperes) for (const r of reperes) l.push(vise(r).add(new T.Vector3(...r.off)));
    return l;
  };
  // la distance qui fait tenir ces points dans le cadre, vus dans la direction d
  function cadre(points, d, marge = 1.12) {
    const C = new T.Box3().setFromPoints(points).getCenter(new T.Vector3());
    const z = d.clone().normalize();
    const x = new T.Vector3().crossVectors(camera.up, z).normalize();
    const y = new T.Vector3().crossVectors(z, x);
    const ty = Math.tan((camera.fov * PI) / 360);
    const tx = ty * camera.aspect;
    const m = [Infinity, -Infinity, Infinity, -Infinity];
    const vus = points.map((p) => {
      const q = p.clone().sub(C);
      return [q.dot(x), q.dot(y), q.dot(z)];
    });
    for (const [u, v] of vus) {
      m[0] = Math.min(m[0], u);
      m[1] = Math.max(m[1], u);
      m[2] = Math.min(m[2], v);
      m[3] = Math.max(m[3], v);
    }
    const u0 = (m[0] + m[1]) / 2;
    const v0 = (m[2] + m[3]) / 2;
    let D = 0;
    for (const [u, v, w] of vus) D = Math.max(D, w + (Math.abs(u - u0) * marge) / tx, w + (Math.abs(v - v0) * marge) / ty);
    return { cible: C.addScaledVector(x, u0).addScaledVector(y, v0 - (etat.seule || etat.versEclate ? 0 : D * ty * 0.06)), D };
  }
  function va({ cible, D }, d, duree = 900) {
    const versS = new T.Spherical().setFromVector3(new T.Vector3(d.x, d.z, -d.y));
    const v0 = camera.position.clone().sub(orbite.target);
    const S0 = new T.Spherical().setFromVector3(new T.Vector3(v0.x, v0.z, -v0.y));
    const c0 = orbite.target.clone();
    let a = versS.theta - S0.theta;
    a -= Math.round(a / (2 * PI)) * 2 * PI;
    const place = (k) => {
      const r = Math.exp(Math.log(S0.radius) * (1 - k) + Math.log(D) * k);
      const p = new T.Vector3().setFromSpherical(new T.Spherical(r, S0.phi + (versS.phi - S0.phi) * k, S0.theta + a * k));
      orbite.target.lerpVectors(c0, cible, k);
      camera.position.set(p.x, -p.z, p.y).add(orbite.target);
    };
    if (calme.matches || !duree) {
      place(1);
      mouvement = null;
    } else mouvement = { t0: performance.now(), duree, place };
    reveille();
  }
  const direction = () => camera.position.clone().sub(orbite.target).normalize();
  function vueTrain(duree, d = direction()) {
    const k = etat.eclate;
    T1.eclate(etat.versEclate);
    const p = coins(T1.noeuds, !!etat.versEclate);
    T1.eclate(k);
    va(cadre(p, d, etat.versEclate ? 1.07 : 1.1), d, duree);
  }

  /* ----- les gestes ----- */
  const voile = new T.MeshBasicMaterial({ color: '#ffb35c', transparent: true, opacity: 0.5, depthFunc: T.LessEqualDepth, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const voiles = new T.Group();
  scene.add(voiles);
  function eclaire(noeuds) {
    if (noeuds.length === etat.survol.length && noeuds.every((n, i) => n === etat.survol[i])) return;
    etat.survol = noeuds;
    reveille();
  }
  function isolate(n) {
    if (!n) return back();
    etat.survol = [];
    etat.monte = null;
    etat.seule = unite(n);
    pose();
    instances.niveau((k) => geometrie('moyen', k));
    instances.maj((m) => etat.seule.includes(m));
    va(cadre(coins(etat.seule), direction(), 1.9), direction());
    on.hover(null);
    on.state(api);
  }
  function back() {
    if (!etat.seule) return;
    etat.seule = null;
    instances.niveau((k) => geometrie(etat.detail, k));
    pose();
    vueTrain(900);
    on.state(api);
  }
  function build() { // le montage part du train assemblé, ou de la vue éclatée refermée d'un coup
    etat.seule = null;
    etat.eclate = etat.versEclate = 0;
    etat.ouvert = etat.versOuvert = 0;
    etat.monte = calme.matches ? null : 0;
    instances.niveau((k) => geometrie(etat.detail, k));
    eclaire([]);
    on.hover(null);
    pose();
    vueTrain(900);
    on.state(api);
  }
  function explode(yes) {
    etat.monte = null;
    etat.versEclate = yes ? 1 : 0;
    eclaire([]);
    on.hover(null);
    vueTrain(1700);
    on.state(api);
    reveille();
  }
  function harness(yes) {
    etat.versOuvert = yes ? 1 : 0;
    on.state(api);
    reveille();
  }
  function zoom(k) {
    const v = camera.position.clone().sub(orbite.target);
    mouvement = null;
    camera.position.copy(orbite.target).add(v.setLength(Math.min(orbite.maxDistance, Math.max(orbite.minDistance, v.length() * k))));
    reveille();
  }
  function reset() {
    if (etat.seule || etat.monte !== null) {
      etat.seule = null;
      etat.monte = null;
      instances.niveau((k) => geometrie(etat.detail, k));
      pose();
      on.state(api);
    }
    vueTrain(900, DEPART());
  }

  const sousPoint = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const k = canvas.width / r.width;
    return [sous(R, camera, Math.floor(x * k), Math.floor(y * k), canvas.width, canvas.height), x, y];
  };
  let appui = null;
  let pointe = null;
  const ecoute = (cible, nom, f, o) => {
    cible.addEventListener(nom, f, o);
    ecoutes.push(() => cible.removeEventListener(nom, f, o));
  };
  const ecoutes = [];
  ecoute(canvas, 'pointerdown', (e) => {
    appui = [e.clientX, e.clientY, e.pointerId, performance.now()];
    mouvement = null;
    pointe = null;
    eclaire([]);
    on.hover(null);
  });
  ecoute(canvas, 'pointerup', (e) => {
    if (appui && appui[2] === e.pointerId && Math.hypot(e.clientX - appui[0], e.clientY - appui[1]) < 6 && performance.now() - appui[3] < 600 && !etat.seule) {
      const [n] = sousPoint(e);
      if (n) isolate(n);
    }
    appui = null;
  });
  ecoute(canvas, 'pointercancel', () => {
    appui = null;
  });
  ecoute(canvas, 'pointermove', (e) => {
    if (e.pointerType === 'touch' || e.buttons || etat.seule) return;
    pointe = e;
    reveille();
  });
  ecoute(canvas, 'pointerleave', () => {
    pointe = null;
    canvas.classList.remove('train3d-aim');
    on.hover(null);
    if (!etat.seule) eclaire([]);
  });
  ecoute(canvas, 'keydown', (e) => {
    if (e.key === 'Escape' && etat.seule) back();
  });
  // La molette fait défiler la page : le zoom passe par Ctrl + molette, le pincement et les boutons.
  ecoute(stage, 'wheel', (e) => {
    if (!e.ctrlKey && !e.metaKey) e.stopPropagation();
  }, { capture: true });
  function designe() {
    const e = pointe;
    pointe = null;
    if (!e || etat.seule) return;
    const [n, x, y] = sousPoint(e);
    eclaire(n ? unite(n) : []);
    canvas.classList.toggle('train3d-aim', !!n);
    on.hover(n ? { lines: n.userData.lignes, x, y } : null);
  }

  /* ----- l'image ----- */
  function taille() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    R.setPixelRatio(etat.ratio);
    R.setSize(w, h, false);
    tampon.setSize(Math.round(w * etat.ratio), Math.round(h * etat.ratio));
    const a = camera.aspect;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (parti && Math.abs(a - camera.aspect) > 0.01) {
      if (etat.seule) va(cadre(coins(etat.seule), direction(), 1.9), direction(), 0);
      else vueTrain(0);
    }
    reveille();
  }
  // la lumière suit la caméra : la clé vient toujours du haut à gauche de l'image
  const sphere = new T.Sphere();
  function eclairage() {
    const C = etat.seule ? orbite.target : new T.Vector3(MILIEU, 0, 5);
    const S = etat.seule ? boite(etat.seule).getBoundingSphere(sphere).radius * 1.3 : 95 + 90 * etat.eclate;
    const d = direction();
    const x = new T.Vector3().crossVectors(camera.up, d).normalize();
    const y = d.clone().setZ(0).normalize();
    const met = (l, a, b, c) => l.position.copy(C).add(x.clone().multiplyScalar(a).addScaledVector(y, b).add(new T.Vector3(0, 0, c)).normalize().multiplyScalar(400));
    met(cle, -0.55, 0.3, 1);
    met(contre, 0.6, -0.9, 0.55);
    cle.target.position.copy(C);
    contre.target.position.copy(C);
    const o = cle.shadow.camera;
    if (o.right !== S) {
      Object.assign(o, { left: -S, right: S, top: S, bottom: -S, near: 400 - S * 1.6, far: 400 + S * 1.6 + 60 });
      o.updateProjectionMatrix();
      cle.shadow.normalBias = S / 550;
      cle.shadow.bias = -0.0002;
    }
  }
  function dessine() {
    voiles.clear();
    for (const n of etat.survol) {
      const m = new T.Mesh(n.userData.geo, voile);
      m.matrixAutoUpdate = false;
      n.updateWorldMatrix(true, false);
      m.matrix.copy(n.matrixWorld);
      m.frustumCulled = false;
      voiles.add(m);
    }
    const D = camera.position.distanceTo(orbite.target);
    camera.near = Math.max(1, D - 260);
    camera.far = D + 420;
    camera.updateProjectionMatrix();
    eclairage();
    R.shadowMap.needsUpdate = true;
    R.setRenderTarget(tampon);
    R.render(scene, camera);
    R.setRenderTarget(null);
    R.render(ecran, face);
    on.frame(api);
  }
  let avant = 0;
  function reveille() {
    etat.sale = true;
    if (!marche && !parti0) {
      marche = true;
      avant = performance.now();
      requestAnimationFrame(image);
    }
  }
  let parti0 = false; // la vue est fermée : une image restée en attente ne doit plus rien dessiner
  function image(t) {
    if (parti0) return;
    const dt = Math.min(0.25, Math.max(0, (t - avant) / 1000));
    let bouge = false;
    avant = t;
    etat.sale = false;
    const vers = (a, b, v) => (a < b ? Math.min(b, a + v) : Math.max(b, a - v));
    const saut = calme.matches ? 9 : 1;
    if (etat.eclate !== etat.versEclate) {
      etat.eclate = vers(etat.eclate, etat.versEclate, (dt / 1.7) * saut);
      bouge = true;
    }
    if (etat.ouvert !== etat.versOuvert) {
      etat.ouvert = vers(etat.ouvert, etat.versOuvert, (dt / 0.9) * saut);
      bouge = true;
    }
    if (etat.monte !== null) {
      etat.monte += Math.min(dt, 0.1);
      if (etat.monte > plan.total) etat.monte = null;
      bouge = true;
    }
    if (bouge) pose();
    if (mouvement) {
      const k = (t - mouvement.t0) / mouvement.duree;
      mouvement.place(doux(k));
      if (k >= 1) mouvement = null;
      bouge = true;
    }
    const tourne = orbite.update();
    if (pointe) designe();
    dessine();
    if (bouge || tourne) allure(t);
    else etat.mesure.length = 0;
    if (bouge || tourne || etat.sale || pointe) requestAnimationFrame(image);
    else marche = false;
  }
  // si l'appareil peine, on allège : d'abord la finesse de l'image, puis les pièces
  function allure(t) {
    const m = etat.mesure;
    m.push(t);
    if (m.length < 50) return;
    const ips = (1000 * (m.length - 1)) / (t - m[0]);
    m.length = 0;
    if (ips > 42 || ips < 6 || options.pixelRatio) return; // sous 6, c'est l'onglet qui dort, pas l'appareil qui peine
    if (etat.ratio > 1.25) {
      etat.ratio = Math.max(1, etat.ratio * 0.7);
      taille();
    } else if (etat.detail !== 'leger') {
      etat.detail = 'leger';
      if (!etat.seule) instances.niveau((k) => geometrie('leger', k));
    } else if (etat.ratio > 0.8) {
      etat.ratio = 0.75;
      taille();
    }
  }

  /* ----- le départ ----- */
  const api = {
    get exploded() {
      return !!etat.versEclate;
    },
    get opening() {
      return etat.eclate;
    },
    get raised() {
      return !!etat.versOuvert;
    },
    get isolated() {
      return etat.seule ? etat.seule[0].userData.lignes : null;
    },
    on,
    build,
    explode,
    harness,
    isolate,
    back,
    reset,
    zoom,
    markers,
    /** Saute à un état, sans mouvement, et dessine tout de suite : pour faire une image fixe. */
    settle({ eclate = 0 } = {}) {
      etat.eclate = etat.versEclate = eclate ? 1 : 0;
      etat.seule = null;
      mouvement = null;
      pose();
      vueTrain(0, DEPART());
      orbite.update();
      dessine();
    },
    resize: taille,
    dispose() {
      parti0 = true;
      watcher.disconnect();
      for (const f of ecoutes) f();
      orbite.dispose();
      sous.dispose();
      tampon.dispose();
      scene.environment.dispose();
      for (const m of [...Object.values(T1.matieres), ...V1.matieres, sol.material, voile, sortie.material]) m.dispose();
      for (const { im } of instances.lots) im.dispose();
      V1.groupe.traverse((o) => o.isMesh && !o.isInstancedMesh && o.geometry.dispose());
      V1.traverses.dispose();
      for (const d of ['moyen', 'leger']) for (const { cle: k } of instances.lots) geometrie(d, k).dispose();
      R.dispose();
      R.forceContextLoss();
    },
  };

  pose();
  taille();
  parti = true;
  const d = DEPART();
  camera.position.copy(d).multiplyScalar(300);
  orbite.target.set(0, 0, 0);
  vueTrain(0, d);
  orbite.enableDamping = !calme.matches;
  orbite.dampingFactor = 0.09;
  orbite.minDistance = 12;
  orbite.maxDistance = 900;
  orbite.zoomSpeed = 0.8;
  orbite.enablePan = false;
  orbite.addEventListener('change', reveille);
  orbite.addEventListener('start', () => {
    mouvement = null;
  });
  const watcher = new ResizeObserver(taille);
  watcher.observe(stage);
  orbite.update();
  dessine();
  return api;
}

/* ---------- Dans la page : le bouton « Voir en 3D » de chaque figure ---------- */

let open = null; // une seule vue à la fois : un navigateur ne garde que quelques contextes WebGL

function close() {
  if (!open) return;
  const { figure, canvas, current, layer } = open;
  open = null;
  if (current) current.dispose();
  canvas.remove();
  layer.remove();
  figure.classList.remove('train3d-live', 'train3d-wait', 'train3d-alone');
  for (const e of figure.querySelectorAll('[data-live], .train3d-card, [data-train3d-do="back"]')) e.hidden = true;
  for (const b of figure.querySelectorAll('[aria-pressed]')) {
    b.setAttribute('aria-pressed', 'false');
    b.querySelector('span').textContent = b.dataset.off;
    b.disabled = false;
  }
  figure.querySelector('[data-train3d-open]').hidden = false;
}

const SVG = 'http://www.w3.org/2000/svg';

async function show(figure) {
  close();
  const stage = figure.querySelector('.train3d-stage');
  const q = (s) => figure.querySelector(s);
  const lines = new Map([...figure.querySelectorAll('.train3d-lines li')].map((li) => [Number(li.dataset.n), { name: li.textContent, qty: li.dataset.qty }]));
  const canvas = document.createElement('canvas');
  canvas.className = 'train3d-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', figure.querySelector('img').alt);
  canvas.tabIndex = 0;
  // Par-dessus la vue : les repères de la vue éclatée et le nom de la pièce survolée.
  const layer = document.createElement('div');
  layer.className = 'train3d-layer';
  layer.setAttribute('aria-hidden', 'true');
  const leaders = document.createElementNS(SVG, 'svg');
  const tip = document.createElement('p');
  tip.className = 'train3d-tip';
  tip.hidden = true;
  layer.append(leaders, tip);
  const state = { figure, canvas, layer, current: null };
  open = state;
  figure.classList.add('train3d-wait');
  stage.append(canvas, layer);
  try {
    const current = await view(stage, canvas, { eclate: figure.dataset.train3d === 'parts' });
    if (open !== state) return current.dispose();
    state.current = current;

    const pins = [];
    const frame = () => {
      const k = current.isolated ? 0 : Math.min(1, Math.max(0, (current.opening - 0.85) / 0.15));
      layer.classList.toggle('train3d-marked', k > 0);
      if (!k) return;
      layer.style.setProperty('--marks', k.toFixed(2));
      const list = current.markers();
      if (!pins.length) {
        for (const m of list) {
          const halo = document.createElementNS(SVG, 'line');
          const line = document.createElementNS(SVG, 'line');
          const dot = document.createElementNS(SVG, 'circle');
          halo.setAttribute('class', 'halo');
          dot.setAttribute('r', '2.2');
          leaders.append(halo, line, dot);
          const pin = document.createElement('span');
          pin.className = 'train3d-pin';
          for (const n of m.n) pin.append(Object.assign(document.createElement('b'), { textContent: n }));
          layer.append(pin);
          pins.push({ halo, line, dot, pin });
        }
      }
      list.forEach((m, i) => {
        const p = pins[i];
        for (const l of [p.halo, p.line]) {
          l.setAttribute('x1', m.x.toFixed(1));
          l.setAttribute('y1', m.y.toFixed(1));
          l.setAttribute('x2', m.ax.toFixed(1));
          l.setAttribute('y2', m.ay.toFixed(1));
        }
        p.dot.setAttribute('cx', m.ax.toFixed(1));
        p.dot.setAttribute('cy', m.ay.toFixed(1));
        p.pin.style.transform = `translate(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px) translate(-50%, -50%)`;
      });
    };
    const rows = (list) => list.map((n) => lines.get(n)).filter(Boolean);
    const sync = () => {
      const alone = current.isolated;
      figure.classList.toggle('train3d-alone', !!alone);
      q('[data-train3d-do="back"]').hidden = !alone;
      const card = q('.train3d-card');
      card.hidden = !alone;
      if (alone) {
        card.replaceChildren(
          ...alone.filter((n) => lines.has(n)).map((n) => {
            const row = document.createElement('p');
            const l = lines.get(n);
            row.append(Object.assign(document.createElement('b'), { textContent: n }), Object.assign(document.createElement('span'), { textContent: l.name }), Object.assign(document.createElement('i'), { textContent: `× ${l.qty}` }));
            return row;
          })
        );
      }
      for (const [name, pressed] of [['explode', current.exploded], ['harness', current.raised]]) {
        const b = q(`[data-train3d-do="${name}"]`);
        b.setAttribute('aria-pressed', pressed);
        b.querySelector('span').textContent = pressed ? b.dataset.on : b.dataset.off;
        b.disabled = !!alone;
      }
    };
    current.on.frame = frame;
    current.on.state = sync;
    current.on.hover = (h) => {
      const list = h ? rows(h.lines) : [];
      tip.hidden = !list.length;
      if (!list.length) return;
      tip.textContent = list.map((l) => l.name).join(' · ');
      tip.style.transform = `translate(${Math.max(8, Math.min(canvas.clientWidth - tip.offsetWidth - 8, h.x + 16))}px, ${Math.max(8, h.y - 40)}px)`;
    };
    sync();
    frame();
    figure.classList.remove('train3d-wait');
    figure.classList.add('train3d-live');
    for (const e of figure.querySelectorAll('[data-live]')) e.hidden = false;
    q('[data-train3d-do="back"]').hidden = true;
    q('.train3d-card').hidden = true;
    q('[data-train3d-open]').hidden = true;
    figure.train3d = current;
  } catch (error) {
    // Pas de WebGL, ou fichier introuvable : l'image fixe reste, le bouton disparaît.
    console.warn(error);
    if (open === state) close();
    figure.querySelector('.train3d-bar').hidden = true;
  }
}

function start() {
  const probe = document.createElement('canvas');
  if (!(window.WebGL2RenderingContext && probe.getContext('webgl2'))) return;
  for (const figure of document.querySelectorAll('figure[data-train3d]')) {
    figure.querySelector('.train3d-bar').hidden = false;
    figure.querySelector('[data-train3d-open]').addEventListener('click', () => show(figure));
    figure.addEventListener('click', (event) => {
      const button = event.target.closest('[data-train3d-do]');
      if (!button || !open || open.figure !== figure) return;
      const action = button.dataset.train3dDo;
      const current = open.current;
      if (action === 'close') {
        close();
        figure.querySelector('[data-train3d-open]').focus();
      } else if (current) {
        if (action === 'in') current.zoom(0.8);
        if (action === 'out') current.zoom(1.25);
        if (action === 'reset') current.reset();
        if (action === 'build') current.build();
        if (action === 'explode') current.explode(!current.exploded);
        if (action === 'harness') current.harness(!current.raised);
        if (action === 'back') {
          current.back();
          open.canvas.focus({ preventScroll: true });
        }
      }
    });
  }
}

if (typeof document !== 'undefined' && document.querySelector('figure[data-train3d]')) start();
