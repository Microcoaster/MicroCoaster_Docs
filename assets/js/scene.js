/* Scènes 3D des pages de montage. Chargé seulement par les pages qui en ont une (directive `::scene kit n`).

   Sans ce script, la page montre l'image fixe de chaque planche. Avec lui, un bouton « Voir en 3D » remplace l'image par
   la même vue, que l'on fait tourner. three.js n'est téléchargé qu'au premier clic, depuis /vendor/three : aucun
   appel hors du site. La planche en tête de page (`::scene kit n roule`) démarre seule, une fois la page chargée : le train
   y fait le tour du circuit. Elle reste une image si le visiteur demande moins d'animations ou économise ses données.

   ---------------------------------------------------------------------------------------------------------------
   Format de data/scenes/<kit>.json (servi sous /scenes/<kit>.json, écrit par data/scenes/build-<kit>.mjs)

   {
     "kit": "lite",
     "units": "mm",                        repère : +Y vers le haut, +X dans le sens de marche sur le lift
     "model": "/models/legacy-kit.glb",    les pièces : un nœud par pièce, à l'origine, en mètres
     "unit": { … },                        les cotes du bloc à manivelle, dessiné par crankUnit()
     "floor": -6.6,                        facultatif : la hauteur de la table, si ce n'est pas zéro
     "extent": 620,                        facultatif : demi-largeur de la zone ombrée (480 par défaut)
     "chain": { "pitch", "loop", "links" },   la boucle de chaîne telle qu'elle est dessinée
     "train": { "model": "/models/train-pieces.bin", "detail": "leger", "fine": [clé, …], "tones": { nom: { color, roughness, metal } },
                "head": 100, "vehicles": [0, -33.6, …], "coupling": { "ball", "hook", "z" },
                "parts": [ { "key", "tone", "of": [0, 1, …], "instances": [ [x, y, z, qx, qy, qz, qw], … ] } ] },
                                           le train de la page du train, visible sur les vues "final". `head` : de combien
                                           de millimètres son avant est sous la crête ; `vehicles` : le recul de
                                           chaque véhicule à plat ; `coupling` : la rotule et le
                                           crochet d'un wagon ; une pièce est placée dans le repère de son véhicule (`of`)
     "plates": [ { "n": 3, "step": 2, "camera": [x, y, z], "target": [x, y, z], "fov": 30,
                   "also": [2]?,           gros plan : les pièces de ces planches restent noires, comme celles de l'étape
                   "pointers": [ [ [x, y, z], [x, y, z] ], … ]?,   des flèches, d'un point à un autre
                   "under": true?,         vue de dessous : ni table ni ombre
                   "letter": 0.026?,       taille des lettres des supports
                   "tags": [ { "text", "at": [x, y, z], "shift": [dx, dy] } ]?,   noms des pièces de l'étape, écrits à côté
                                           d'elles ; décalage à l'écran, en hauteurs d'étiquette
                   "only": true?,          la vue ne montre que ses pièces
                   "arrows": false?,       pas de flèche sur les pièces écartées
                   "colour": true?,        structure noire, rails et chaîne clairs, sans le train
                   "final": true? } ],     le circuit fini : structure noire, rails clairs, train
     "track": {
       "gauge": 18, "railRadius": 1.7, "spineOffset": -10.8, "spineRadius": 2,
       "path": [ [x, y, z, nx, ny, nz], … ],   axe de la voie, de la crête du lift à l'entrée du bloc, et sa normale
       "lift": [ [x, y, z, nx, ny, nz], … ],   axe de la voie sur le bloc et le lift, jusqu'à la crête
       "spine": [ [i, j], … ]?,   les tronçons de la spine, en indices de "path" ; sans lui, elle suit tout le tracé
       "length": 974, "liftLength": 325
     },
     "steps": [ { "n": 2, "parts": [ PIÈCE, … ] } ],    une entrée par chapitre du montage
     "overview": [ PIÈCE, … ]              ce que les vues "final" ajoutent, hors comptage
   }

   PIÈCE :
     "model"      nom du nœud dans le fichier .glb, ou une des formes dessinées ici : "crank-unit" (le bloc du lift à
                  manivelle, absent du modèle), "spine", "rail" (tubes tirés le long du tracé)
     "plate"      numéro de la planche où la pièce est posée : noire sur cette planche, grise sur les suivantes
     "at"         [x, y, z, qx, qy, qz, qw] : position et rotation de la pièce
     "instances"  à la place de "at", pour une pièce répétée (traverses, vis) : une liste de positions
     "built"      la pièce était là avant : grise, et déjà en place quand le montage commence
     "bend"       segment cintré du lift : { "from": [angle, rayon] du modèle, "to": [angle, rayon] voulus, "ends": longueur gardée à chaque bout } (voir rebend)
     "sy"         étirement le long de l'axe de la pièce : les tubes du modèle prennent leur longueur réelle
     "length"     longueur d'un support, en millimètres : sa lettre est écrite à mi-longueur
     "on"         [n, …] : autres vues où la pièce est noire
     "off"        [n, …] : vues où la pièce, déjà posée, n'est pas montrée
     "apart"      { "n": [x, y, z] } : sur la vue n, la pièce est écartée de sa place, une flèche montre où elle va
                  (trois nombres de plus : le point d'accroche que vise la flèche, si ce n'est pas l'origine de la pièce ;
                  un nombre de plus, en dernier : la longueur de la flèche, 0 pour aucune)
     "pull"       { "n", "list": [ [x, y, z] ou null, … ] } : la même chose pour les vis, une par une
     "part"       identifiant de la fiche du catalogue (data/catalogue.json) ; absent si la pièce n'est pas comptée
     "label"      repère de la pièce quand la fiche en couvre plusieurs : "Support-A" … "Support-E", "M2x4", "Rail"
     "letter"     lettre d'un support sans "label" (pièce non comptée)
     "qty"        nombre de pièces que la ligne représente, 1 par défaut

   Les lignes qui ont un "part" sont exactement les pièces de l'étape de même numéro dans data/kits/<kit>.json :
   scripts/check-kits.js le contrôle.

   L'option `overlay` de view() ({ only, opacity }) sert au calage sur une photo : pièces en aplats de couleur, fond
   transparent. Les pages ne l'utilisent pas.
   --------------------------------------------------------------------------------------------------------------- */

const VENDOR = '/vendor/three/';
const RATIO = 1680 / 1184; // format des planches du manuel

let libs = null;
const files = new Map();

function load() {
  if (!libs) {
    libs = Promise.all([
      import(`${VENDOR}three.module.min.js`),
      import(`${VENDOR}addons/GLTFLoader.js`),
      import(`${VENDOR}addons/OrbitControls.js`),
    ]).then(([THREE, gltf, orbit]) => ({ THREE, GLTFLoader: gltf.GLTFLoader, OrbitControls: orbit.OrbitControls }));
  }
  return libs;
}

function sceneData(url) {
  if (!files.has(url)) {
    files.set(
      url,
      fetch(url).then((r) => {
        if (!r.ok) throw new Error(`${url} : ${r.status}`);
        return r.json();
      })
    );
  }
  return files.get(url);
}

function model(url, GLTFLoader) {
  if (!files.has(url)) {
    files.set(
      url,
      new Promise((resolve, reject) => new GLTFLoader().load(url, resolve, undefined, reject)).then((gltf) => {
        const byName = new Map();
        // GLTFLoader renomme les doublons : le nom d'origine reste dans userData.
        for (const node of gltf.scene.children) byName.set(node.userData.name || node.name, node);
        return byName;
      })
    );
  }
  return files.get(url);
}

/** Les volumes du train (voir assets/js/train3d.js pour le format) : rend une fonction clé → géométrie. `fine` : les pièces à prendre dans la version détaillée. */
export function trainPieces({ model: url, detail, fine }, THREE) {
  const id = `${url} ${detail}`;
  if (!files.has(id)) {
    files.set(
      id,
      fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(`${url} : ${r.status}`);
          return r.arrayBuffer();
        })
        .then((b) => {
          const n = new DataView(b).getUint32(8, true);
          const index = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 12, n)));
          const o = 12 + n;
          const made = new Map();
          return (key) => {
            if (made.has(key)) return made.get(key);
            const d = index.niveaux[fine.includes(key) ? 'moyen' : detail][key];
            const g = new THREE.BufferGeometry();
            const q = new Uint16Array(b, o + d.p, 3 * d.n);
            const p = new Float32Array(3 * d.n);
            for (let i = 0; i < p.length; i++) p[i] = d.boite[i % 3] + (q[i] / 65535) * (d.boite[(i % 3) + 3] - d.boite[i % 3]);
            g.setAttribute('position', new THREE.BufferAttribute(p, 3));
            g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, o + d.N, 3 * d.n), 3, true));
            g.setIndex(new THREE.BufferAttribute(new (d.gros ? Uint32Array : Uint16Array)(b, o + d.ix, d.t), 1));
            made.set(key, g);
            return g;
          };
        })
    );
  }
  return files.get(id);
}

/* ---------- Couleurs : celles des planches du manuel ---------- */

const INK = { fresh: 0x17181b, built: 0xa4a8b0, rail: 0xeef0f3, metal: 0x9a9da4, chain: 0xd3d5da, walk: 0x9b9ca1 };

function backdrop(THREE) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const fill = g.createLinearGradient(0, 0, 40, 64);
  fill.addColorStop(0, '#f8f9fb');
  fill.addColorStop(0.45, '#dde1e9');
  fill.addColorStop(1, '#a9b1c4');
  g.fillStyle = fill;
  g.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/* ---------- Formes dessinées ici ---------- */

/** Tube le long d'une suite de points. */
function tube(THREE, points, radius, closed) {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal');
  return new THREE.TubeGeometry(curve, Math.max(8, points.length * 2), radius, 10, closed);
}

/** Points du tracé décalés : `side` le long de la traverse, `down` le long de la normale. */
export function offset(THREE, path, side, down, closed) {
  const p = path.map((q) => new THREE.Vector3(q[0], q[1], q[2]));
  return path.map((q, i) => {
    const a = p[closed ? (i - 1 + p.length) % p.length : Math.max(0, i - 1)];
    const b = p[closed ? (i + 1) % p.length : Math.min(p.length - 1, i + 1)];
    const t = b.clone().sub(a).normalize();
    const n = new THREE.Vector3(q[3], q[4], q[5]);
    const across = t.clone().cross(n).normalize();
    return p[i].clone().addScaledVector(across, side).addScaledVector(n, down);
  });
}

/** Un rail : un tube creux, fendu sur toute sa longueur, la fente tournée vers les traverses. `side` : de quel côté de la voie, et à quelle
    distance. Rangé anneau par anneau, comme un TubeGeometry : erect() le fait pousser de la même façon. Les deux bouts d'un rail ouvert sont fermés. */
function channel(THREE, path, side, radius, closed) {
  const centres = offset(THREE, path, side, 0, closed), count = path.length, rings = closed ? count + 1 : count;
  const ARC = 12, bore = radius * 0.65, slot = 0.66, tilt = 0.262, W = ARC + 1, per = 2 * W + 4;
  const at = new Float32Array((rings * per + 4 * W) * 3), normal = new Float32Array(at.length), index = [];
  const t = new THREE.Vector3(), n = new THREE.Vector3(), d = new THREE.Vector3(), e = new THREE.Vector3(), m = new THREE.Vector3(), q = new THREE.Vector3(), v = new THREE.Vector3();
  const put = (i, k, r, way) => { q.copy(centres[k]).addScaledVector(m, r).toArray(at, i * 3); way.toArray(normal, i * 3); };
  for (let i = 0; i < rings; i++) {
    const k = i % count, a = centres[closed ? (k - 1 + count) % count : Math.max(0, k - 1)], b = centres[closed ? (k + 1) % count : Math.min(count - 1, k + 1)];
    t.copy(b).sub(a).normalize();
    n.set(path[k][3], path[k][4], path[k][5]);
    n.addScaledVector(t, -n.dot(t)).normalize();
    d.copy(t).cross(n).multiplyScalar(-Math.sign(side) * Math.cos(tilt)).addScaledVector(n, -Math.sin(tilt)); // vers la traverse
    e.copy(t).cross(d);
    const base = i * per, tip = !closed && (i === 0 || i === rings - 1);
    for (let j = 0; j <= ARC; j++) {
      const angle = slot + (j / ARC) * (2 * Math.PI - 2 * slot);
      m.copy(d).multiplyScalar(Math.cos(angle)).addScaledVector(e, Math.sin(angle));
      put(base + j, k, radius, m);
      put(base + W + j, k, bore, v.copy(m).negate());
      if (j === 0 || j === ARC) {
        v.copy(d).multiplyScalar(Math.sin(angle)).addScaledVector(e, -Math.cos(angle)).multiplyScalar(j ? -1 : 1);
        put(base + 2 * W + (j ? 2 : 0), k, radius, v);
        put(base + 2 * W + (j ? 3 : 1), k, bore, v);
      }
      if (tip) { const cap = rings * per + (i ? 2 * W : 0) + j; v.copy(t).multiplyScalar(i ? 1 : -1); put(cap, k, radius, v); put(cap + W, k, bore, v); }
    }
    if (i === rings - 1) continue;
    const quad = (x, y) => index.push(base + x, base + y, base + per + x, base + y, base + per + y, base + per + x);
    for (let j = 0; j < ARC; j++) { quad(j, j + 1); quad(W + j + 1, W + j); }
    quad(2 * W + 1, 2 * W);
    quad(2 * W + 2, 2 * W + 3);
  }
  const each = index.length / (rings - 1) / 6;
  if (!closed) for (const [c, flip] of [[rings * per, 0], [rings * per + 2 * W, 1]]) for (let j = 0; j < ARC; j++) {
    const f = [c + j, c + W + j, c + j + 1, c + j + 1, c + W + j, c + W + j + 1];
    index.push(...(flip ? f : f.reverse()));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(at, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  g.setIndex(index);
  g.parameters = { tubularSegments: rings - 1, radialSegments: each };
  return g;
}

/** Un point sur deux : assez pour un tube lisse, deux fois moins de triangles. */
const thin = (path) => path.filter((q, i) => i % 2 === 0 || i === path.length - 1);

/**
 * Le bloc du lift à manivelle. Le modèle ne contient que le bloc motorisé : celui-ci est dessiné d'après les photos des
 * pages 4 et 5 du manuel du Starter Kit Lite, aux cotes de `unit` (data/scenes/lite.json). Repère : l'origine est
 * l'articulation avant du bloc, +X vers le lift, la manivelle du côté +Z.
 *
 * De bas en haut : un socle étroit en deux gradins, aux bouts arrondis, terminé par un œil à chaque bout pour les
 * plateformes ; un corps aux bouts arrondis, avec une vis sur le dessus ; du côté du lift, une tour ronde sous le
 * premier segment ; le berceau de la voie, deux flasques en treillis, où entre la spine ; sur le flanc, la grande roue
 * dentée grise dans son carter noir, sa poignée conique, et le petit pignon noir de l'axe de la chaîne. Aucune pièce ne
 * partage une face avec une autre ni avec le lift : deux faces confondues scintillent à l'écran.
 */
export function crankUnit(THREE, unit) {
  const group = new THREE.Group();
  const L = unit.length;
  const stadium = (x0, x1, half) => {
    const shape = new THREE.Shape();
    shape.moveTo(x0 + half, -half);
    shape.lineTo(x1 - half, -half);
    shape.absarc(x1 - half, 0, half, -Math.PI / 2, Math.PI / 2, false);
    shape.lineTo(x0 + half, half);
    shape.absarc(x0 + half, 0, half, Math.PI / 2, (3 * Math.PI) / 2, false);
    return shape;
  };
  const slab = (shape, y0, y1, bevel = 1) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0 - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 24 });
    g.rotateX(-Math.PI / 2); // l'épaisseur vers le haut
    g.translate(0, y0 + bevel, 0);
    return new THREE.Mesh(g);
  };
  const box = (x0, x1, y0, y1, z0, z1) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return m;
  };
  const drum = (x, y, z0, z1, radius, segments = 32) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, z1 - z0, segments));
    m.rotation.x = Math.PI / 2;
    m.position.set(x, y, (z0 + z1) / 2);
    return m;
  };
  const post = (x, z, radius, y0, y1, top = radius) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(top, radius, y1 - y0, 40));
    m.position.set(x, (y0 + y1) / 2, z);
    return m;
  };
  const metal = (...nodes) => {
    for (const node of nodes) {
      node.traverse((n) => { if (n.isMesh) n.userData.tone = 'metal'; });
      group.add(node);
    }
  };

  // Le socle : deux gradins, et à chaque bout une patte vers l'articulation de la plateforme voisine.
  const b = unit.base;
  group.add(slab(stadium(-L + b.inset, -b.inset, b.half), 0, b.step, 0.6));
  group.add(slab(stadium(-L + b.inset + b.ledge, -b.inset - b.ledge, b.half - b.ledge), b.step - 0.8, b.height, 0.8));
  for (const end of [0, -L]) group.add(post(end, 0, 6.4, 0.15, b.step + 5.2));

  // Le corps, et la tour ronde du côté du lift.
  const c = unit.body;
  group.add(slab(stadium(c.x0, c.x1, c.half), b.height - 0.8, c.height, 2));
  const t = unit.tower;
  group.add(post(t.x, 0, t.radius, b.height - 0.6, t.height - 1.3));
  group.add(post(t.x, 0, t.radius - 1.3, t.height - 1.7, t.height, t.radius - 2.5));
  metal(post(unit.screw.x, unit.screw.z, 1.7, c.height - 0.3, c.height + 1.1));

  // Le berceau de la voie : deux flasques en treillis posés sur le corps, de l'entrée de la voie jusqu'au lift.
  const r = unit.railY;
  const top = r - 1.9;
  const foot = c.height - 0.7;
  const cheek = (z) => {
    const shape = new THREE.Shape();
    shape.moveTo(unit.entryX, foot);
    shape.lineTo(unit.exitX, foot);
    shape.lineTo(unit.exitX, top);
    shape.lineTo(unit.entryX, top);
    shape.closePath();
    const bays = Math.max(2, Math.round((unit.exitX - unit.entryX) / 13));
    const w = (unit.exitX - unit.entryX) / bays;
    for (let i = 0; i < bays; i++) {
      const x = unit.entryX + i * w;
      const up = i % 2 === 0;
      const hole = new THREE.Path();
      // un triangle par travée, tête en haut puis tête en bas : les montants dessinent un treillis
      hole.moveTo(x + 2.2, up ? foot + 2.6 : top - 2.6);
      hole.lineTo(x + w - 2.2, up ? foot + 2.6 : top - 2.6);
      hole.lineTo(x + (up ? w - 2.2 : 2.2), up ? top - 2.6 : foot + 2.6);
      hole.closePath();
      shape.holes.push(hole);
    }
    const g = new THREE.ExtrudeGeometry(shape, { depth: 2, bevelEnabled: false });
    g.translate(0, 0, z - 1);
    return new THREE.Mesh(g);
  };
  group.add(cheek(-8.7), cheek(8.7));
  // Les deux pattes qui prennent le premier segment du lift entre elles ; les vis du raccord s'y vissent.
  const l = unit.lap;
  for (const side of [-1, 1]) group.add(box(l.x0, l.x1, r + l.y0, r + l.y1, Math.min(side * l.z0, side * l.z1), Math.max(side * l.z0, side * l.z1)));
  // Le manchon où entre la spine, à l'entrée de la voie.
  group.add(box(unit.entryX - 1.6, unit.entryX + 7, r - 15.2, r - 6.4, -7.5, 7.5));

  // La manivelle, du côté +Z : le carter noir, la grande roue grise et sa vis, la poignée, puis le petit pignon.
  const gear = (radius, teeth, depth, tooth) => {
    const shape = new THREE.Shape();
    for (let i = 0; i < teeth * 4; i++) {
      const rr = i % 4 < 2 ? radius : radius - tooth;
      const a = ((i - 0.5) / (teeth * 4)) * Math.PI * 2;
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  };
  const w = unit.wheel;
  group.add(drum(w.x, w.y, c.half - 1.5, w.z - 0.4, w.radius + 1.3, 48));
  // Ce qui tourne : `turn`, les tours faits pour un tour du pignon de la chaîne ; négatif, dans le sens des aiguilles d'une montre.
  const spin = (x, y, turn, ...nodes) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    pivot.userData.turn = turn;
    for (const node of nodes) {
      node.position.x -= x;
      node.position.y -= y;
      pivot.add(node);
    }
    return pivot;
  };
  const wheel = new THREE.Mesh(gear(w.radius, w.teeth, w.depth, 1.4));
  wheel.position.set(w.x, w.y, w.z);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 3.7, w.handle, 20));
  handle.rotation.x = Math.PI / 2;
  handle.position.set(w.x + w.crank[0], w.y + w.crank[1], w.z + w.depth + 0.4 + w.handle / 2);
  const p = unit.pinion;
  metal(spin(w.x, w.y, p.teeth / w.teeth, wheel, drum(w.x, w.y, w.z + w.depth - 0.3, w.z + w.depth + 0.9, w.radius - 3.4, 48), drum(w.x, w.y, w.z + w.depth + 0.6, w.z + w.depth + 3.4, 2.4, 16), handle));
  const pinion = new THREE.Mesh(gear(p.radius, p.teeth, p.depth, 1.3));
  pinion.position.set(p.x, p.y, w.z + 0.3);
  group.add(spin(p.x, p.y, -1, pinion));
  group.add(drum(p.x, p.y, -10.4, w.z + p.depth + 1.6, 2.3, 16)); // l'axe du pignon : il traverse le berceau et porte la roue de la chaîne
  group.add(drum(p.x, p.y, -2.1, 2.1, 3.3, 20)); // la roue de la chaîne, entre les deux flasques
  return group;
}

/**
 * Un segment cintré du lift : le maillage du modèle, enroulé sur un autre arc. Le modèle cintre ses segments à 45° ; le
 * lift du Starter Kit Lite monte à 30°, avec des segments plus courts. Chaque point garde sa place dans la section de
 * la poutre et sa part du parcours le long de l'arc : rainure de chaîne, nervures et pattes de vissage restent celles du
 * modèle. `bend` : { from: [angle, rayon] du modèle, to: [angle, rayon] voulus }, angle positif quand la voie monte.
 * Repère : l'origine est l'entrée du segment, +X dans le sens de marche, +Y vers les rails ; cotes en millimètres.
 */
export function rebend(THREE, geometry, bend) {
  const [a0, r0] = bend.from;
  const [a1, r1] = bend.to;
  const up = Math.sign(a0); // +1 : le centre de l'arc est au-dessus de la voie
  const rad = Math.PI / 180;
  const l0 = Math.abs(a0) * rad * r0; // longueur de l'arc du modèle
  const l1 = Math.abs(a1) * rad * r1; // longueur de l'arc voulu
  const ends = bend.ends || 0; // longueur gardée telle quelle à chaque bout : les pattes de raccord ne sont pas raccourcies
  const along = (s) => (s < ends ? s : s > l0 - ends ? l1 - (l0 - s) : ends + ((s - ends) * (l1 - 2 * ends)) / (l0 - 2 * ends));
  const p = geometry.attributes.position;
  const n = geometry.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const angle = Math.atan2(x, r0 - up * y); // la place du point le long de l'arc du modèle
    const height = up * (r0 - Math.hypot(x, r0 - up * y)); // sa hauteur au-dessus de l'axe de la voie
    const turned = along(angle * r0) / r1;
    const reach = r1 - up * height;
    p.setXY(i, reach * Math.sin(turned), up * (r1 - reach * Math.cos(turned)));
    if (n) {
      const d = up * (turned - angle);
      const nx = n.getX(i);
      const ny = n.getY(i);
      n.setXY(i, nx * Math.cos(d) - ny * Math.sin(d), nx * Math.sin(d) + ny * Math.cos(d));
    }
  }
  p.needsUpdate = true;
  geometry.computeBoundingSphere();
  return geometry;
}

/** La lettre d'un support, écrite sur le tube comme sur les planches du manuel. */
function letterSprite(THREE, letter, cache) {
  if (!cache[letter]) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    g.font = '800 92px "Instrument Sans", "Segoe UI", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 16;
    g.strokeStyle = '#17181b';
    g.strokeText(letter, 64, 70);
    g.fillStyle = '#ffffff';
    g.fillText(letter, 64, 70);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    cache[letter] = new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: false });
  }
  const sprite = new THREE.Sprite(cache[letter]);
  sprite.renderOrder = 10;
  return sprite;
}

/** Une flèche blanche cernée de noir, de `from` vers `to`, toujours visible. */
function arrow(THREE, from, to, thick) {
  const group = new THREE.Group(), length = from.distanceTo(to), head = Math.min(length * 0.45, thick * 6);
  const part = (color, grow, order) => {
    const material = new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(thick + grow, thick + grow, length - head + grow, 16), material);
    shaft.position.y = (length - head - grow) / 2;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(thick * 2.6 + grow * 1.6, head + grow * 3, 20), material);
    tip.position.y = length - head / 2 + grow * 0.5;
    for (const mesh of [shaft, tip]) { mesh.renderOrder = order; group.add(mesh); }
  };
  part(0x17181b, thick * 0.45, 8);
  part(0xffffff, 0, 9);
  group.position.copy(from);
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  return group;
}

/** La flèche d'une pièce sortie de sa place : elle part du bord de la pièce, jamais par-dessus, et finit là où ce bord
    doit entrer. `axis` : un point de l'axe, sinon le milieu de la pièce. `reach` : la part du trajet montrée. */
function guide(THREE, object, away, thick, axis, reach = 0.8) {
  const d = away.clone().negate().normalize(), v = new THREE.Vector3(), box = new THREE.Box3();
  let lead = -Infinity;
  object.updateMatrixWorld(true);
  object.traverse((node) => {
    if (!node.isMesh) return;
    const at = node.geometry.attributes.position;
    for (let i = 0; i < at.count; i++) { v.fromBufferAttribute(at, i).applyMatrix4(node.matrixWorld); box.expandByPoint(v); lead = Math.max(lead, v.dot(d)); }
  });
  const from = axis ? axis.clone() : box.getCenter(new THREE.Vector3());
  from.addScaledVector(d, lead - from.dot(d) + thick * 1.5);
  const made = arrow(THREE, from, from.clone().addScaledVector(d, away.length() * reach), thick);
  made.userData.along = d;
  return made;
}

/**
 * Le dessous d'une pièce posée sur la table. Les modèles n'ont pas de face à cet endroit (on ne la voit jamais d'en haut) :
 * une vue de dessous la reconstruit à partir du bord resté ouvert.
 */
function sole(THREE, geometry) {
  const at = geometry.attributes.position, index = geometry.index, edges = new Map(), spots = new Map();
  const k = (i) => { const key = [at.getX(i), at.getZ(i)].map((v) => Math.round(v * 1e5)).join(','); if (!spots.has(key)) spots.set(key, new THREE.Vector2(at.getX(i), at.getZ(i))); return key; };
  const count = index ? index.count : at.count, id = (i) => (index ? index.getX(i) : i);
  for (let i = 0; i < count; i += 3) for (let j = 0; j < 3; j++) {
    const a = id(i + j), b = id(i + ((j + 1) % 3));
    if (Math.abs(at.getY(a)) > 2e-5 || Math.abs(at.getY(b)) > 2e-5) continue;
    const p = k(a), q = k(b);
    if (p === q) continue;
    if (edges.has(`${q}|${p}`)) edges.delete(`${q}|${p}`); else edges.set(`${p}|${q}`, [p, q]);
  }
  const next = new Map();
  for (const [p, q] of edges.values()) next.set(p, (next.get(p) || []).concat(q));
  const loops = [];
  for (const start of [...next.keys()]) {
    const loop = [];
    let p = start;
    while ((next.get(p) || []).length) { loop.push(spots.get(p)); p = next.get(p).shift(); }
    if (loop.length > 2 && p === start) loops.push(loop);
  }
  if (!loops.length) return null;
  const inside = (P, loop) => loop.reduce((c, a, i) => { const b = loop[(i + 1) % loop.length]; return (a.y > P.y) !== (b.y > P.y) && P.x < ((b.x - a.x) * (P.y - a.y)) / (b.y - a.y) + a.x ? !c : c; }, false);
  const depth = loops.map((l) => loops.filter((o) => o !== l && inside(l[0], o)).length);
  const flat = [];
  loops.forEach((loop, i) => {
    if (depth[i] % 2) return;
    const holes = loops.filter((h, j) => depth[j] === depth[i] + 1 && inside(h[0], loop)), all = loop.concat(...holes);
    for (const t of THREE.ShapeUtils.triangulateShape(loop, holes)) {
      const [a, b, c] = t.map((n) => all[n]), up = (b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y) > 0;
      for (const P of up ? [a, c, b] : [a, b, c]) flat.push(P.x, 0, P.y);
    }
  });
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(flat, 3));
  made.computeVertexNormals();
  return made;
}

/** Le nom d'une pièce, écrit à côté d'elle. Même encre que les lettres des supports, en plus petit. */
function tagSprite(THREE, tag) {
  const font = '700 62px "Instrument Sans", "Segoe UI", Arial, sans-serif';
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  g.font = font;
  c.width = Math.ceil(g.measureText(tag.text).width) + 28;
  c.height = 128;
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 14;
  g.strokeStyle = '#17181b';
  g.strokeText(tag.text, c.width / 2, 68);
  g.fillStyle = '#ffffff';
  g.fillText(tag.text, c.width / 2, 68);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, sizeAttenuation: false }));
  const tall = tag.size || 1, wide = (c.width / c.height) * tall;
  const [dx, dy] = tag.shift || [0, 0];
  sprite.center.set(0.5 - dx / wide, 0.5 - dy / tall);
  sprite.position.set(...tag.at);
  Object.assign(sprite.userData, { tall, wide });
  sprite.renderOrder = 11;
  return sprite;
}

/* ---------- Les repères du montage : la colle et la croix ---------- */

/** Le flacon de colle, la pointe en bas à l'origine, l'étiquette vers +z. Cotes en millimètres, 50 de haut. */
export function glueBottle(THREE) {
  const plastic = new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.42 }), cap = new THREE.MeshStandardMaterial({ color: 0x2b2c30, roughness: 0.5 });
  const group = new THREE.Group(), add = (geometry, material) => { const mesh = new THREE.Mesh(geometry, material); mesh.castShadow = true; group.add(mesh); return mesh; };
  const turn = (points) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 72);
  add(turn([[0, 0], [0.55, 0], [0.75, 0.5], [2.7, 11.5], [3, 12.4], [0, 12.4]]), plastic);
  // La bague, crantée comme un bouchon.
  const ring = new THREE.Shape(), teeth = 30;
  for (let i = 0; i <= teeth * 6; i++) { const a = (i / (teeth * 6)) * Math.PI * 2, r = 5 + 0.22 * Math.cos(a * teeth); ring[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)); }
  const collar = new THREE.ExtrudeGeometry(ring, { depth: 5, bevelThickness: 0.35, bevelSize: 0.35, bevelSegments: 3, curveSegments: 1 });
  collar.rotateX(-Math.PI / 2).translate(0, 12.2, 0);
  add(collar, cap);
  add(turn([[4.6, 17.5], [4.9, 18.6], [6.2, 20.2], [8.2, 21.8], [9.2, 23.4], [9.5, 25.2], [9.5, 46.2], [9.2, 48.2], [8.2, 49.5], [6.6, 50], [0, 50]]), plastic);
  // L'étiquette, enroulée sur le devant.
  const c = document.createElement('canvas'), g = c.getContext('2d'), arc = 2.5, high = 17;
  c.width = 1024; c.height = Math.round((1024 * high) / (9.6 * arc));
  g.fillStyle = '#17181b';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 232px "Instrument Sans", "Segoe UI", Arial, sans-serif';
  g.fillText('SUPER', 512, c.height * 0.32);
  g.fillText('GLUE', 512, c.height * 0.69);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const label = add(new THREE.CylinderGeometry(9.62, 9.62, high, 64, 1, true, -arc / 2, arc), new THREE.MeshStandardMaterial({ map, roughness: 0.55 }));
  label.position.y = 35.6;
  return group;
}

/** Une goutte, le bas à l'origine, 5 millimètres de haut. */
function glueDrop(THREE) {
  const points = [];
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI; points.push(new THREE.Vector2(1.75 * Math.sin(a) * Math.pow(Math.sin(a / 2 + Math.PI / 2), 1.1) * 1.25, 2.5 - 2.5 * Math.cos(a))); }
  return new THREE.Mesh(new THREE.LatheGeometry(points, 40), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, emissive: 0x9fa6b4, emissiveIntensity: 0.35 }));
}

/** L'outil posé dans la vue : `lean` donne sa direction (droite, haut, vers l'œil), `size` son échelle. */
const TOOLS = { glue: glueBottle, drop: glueDrop };
function toolSign(THREE, sign, plate) {
  const tool = TOOLS[sign.icon](THREE), eye = new THREE.Vector3(...plate.camera).sub(new THREE.Vector3(...plate.target)).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(eye).normalize(), up = eye.clone().cross(right);
  const [r, u, e] = sign.lean || [0, 1, 0], y = right.clone().multiplyScalar(r).addScaledVector(up, u).addScaledVector(eye, e).normalize();
  const face = eye.clone().applyAxisAngle(y, sign.turn || 0), z = face.addScaledVector(y, -face.dot(y)).normalize();
  tool.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z));
  tool.position.set(...sign.at);
  tool.scale.setScalar(sign.size || 1);
  return tool;
}

/** La croix rouge d'un logement à laisser vide. */
function crossSprite(THREE, sign) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), path = new Path2D('M66 66L190 190M190 66L66 190');
  c.width = c.height = 256;
  g.lineCap = 'round';
  for (const [color, width] of [['#ffffff', 66], ['#d92b2f', 40]]) { g.strokeStyle = color; g.lineWidth = width; g.stroke(path); }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, sizeAttenuation: false }));
  const tall = 1.6 * (sign.size || 1);
  Object.assign(sprite.userData, { tall, wide: tall });
  sprite.position.set(...sign.at);
  sprite.renderOrder = 12;
  return sprite;
}

/* ---------- Le train sur la voie ---------- */

/**
 * La boucle entière, lift puis voie, mesurée au fil du parcours. `height(s)` : l'altitude de la voie à s millimètres du
 * début du lift. `poses(s, train)` : les repères des véhicules attelés, l'avant du train à s ; x vers l'avant, z vers le haut.
 */
export function course(THREE, track) {
  const loop = track.lift.slice(0, -1).concat(track.path.slice(0, -1));
  const start = [0];
  loop.forEach((q, i) => {
    const next = loop[(i + 1) % loop.length];
    start.push(start[i] + Math.hypot(next[0] - q[0], next[1] - q[1], next[2] - q[2]));
  });
  const length = start[loop.length];
  const at = (s) => {
    const d = ((s % length) + length) % length;
    let low = 0;
    let high = loop.length;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (start[middle] <= d) low = middle;
      else high = middle;
    }
    const a = loop[low];
    const b = loop[(low + 1) % loop.length];
    const k = (d - start[low]) / (start[low + 1] - start[low] || 1);
    return a.map((v, i) => v + (b[i] - v) * k);
  };
  // Un ensemble de roues tient le rail en un point : il fixe la place et le dévers d'un véhicule, l'attelage fixe son axe.
  const poses = (s, { vehicles, coupling }) => {
    const spot = (d) => {
      const q = at(d);
      return { p: new THREE.Vector3(q[0], q[1], q[2]), n: new THREE.Vector3(q[3], q[4], q[5]) };
    };
    const basis = (p, x, n) => {
      const y = n.clone().cross(x).normalize();
      return new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(p);
    };
    // Le point du rail à la distance `reach` de `target`, en partant de `d` : quelques pas de Newton suffisent.
    const reachFrom = (target, reach, d) => {
      for (let i = 0; i < 6; i++) d += spot(d).p.distanceTo(target) - reach;
      return d;
    };
    const front = spot(s);
    // Le nez et le premier wagon sont enfilés sur le même axe : ils ne tournent l'un par rapport à l'autre que sur lui.
    let d = reachFrom(front.p, -vehicles[1], s + vehicles[1]);
    let here = spot(d);
    const axis = front.p.clone().sub(here.p).normalize();
    const list = [basis(front.p, axis, front.n), basis(here.p, axis, here.n)];
    // Les suivants tirent sur la rotule, prise dans le crochet du wagon de devant.
    const reach = Math.hypot(coupling.ball, coupling.z);
    const tilt = Math.atan2(coupling.z, coupling.ball);
    for (let i = 2; i < vehicles.length; i++) {
      const hook = new THREE.Vector3(coupling.hook, 0, coupling.z).applyMatrix4(list[i - 1]);
      d = reachFrom(hook, reach, d + vehicles[i] - vehicles[i - 1]);
      here = spot(d);
      const pull = hook.sub(here.p).normalize();
      const side = here.n.clone().cross(pull).normalize();
      list.push(basis(here.p, pull.applyAxisAngle(side, tilt), here.n));
    }
    return list;
  };
  // Le freinage : le tronçon que la spine ne traverse pas (Legacy Kit), en millimètres depuis le début du lift.
  const gap = track.spine && track.spine.length > 1 ? [track.spine[0][1], track.spine[1][0]].map((i) => start[track.lift.length - 1 + i]) : null;
  return { length, crest: start[track.lift.length - 1], poses, height: (s) => at(s)[1], gap };
}

const CHAIN = 85; // la vitesse de la chaîne du lift, en millimètres par seconde

/**
 * La vitesse du train tout au long du tour, en millimètres par seconde, un nombre par millimètre. La chaîne le monte sans
 * hâte ; passé la crête, il prend sa vitesse de la hauteur perdue, moins ce que lui prennent les roues, toujours pareil, et l'air,
 * d'autant plus qu'il va vite : d'une figure à l'autre, il ralentit. Il ralentit encore au freinage et avant
 * le bloc. La pesanteur est réduite : à la vraie vitesse, le tour durerait trois secondes.
 */
export function pace(line, vehicles) {
  const PULL = 1150;
  const ROLL = 0.047, AIR = 0.00008; // en hauteur perdue par millimètre de voie : les roues ; l'air, par millimètre de hauteur que vaut la vitesse
  const middle = vehicles.reduce((sum, x) => sum + x, 0) / vehicles.length;
  const height = (s) => vehicles.reduce((sum, x) => sum + line.height(s + x), 0) / vehicles.length;
  const free = line.crest - middle; // le milieu du train passe la crête : la chaîne le lâche
  const stops = [[line.length - 25, CHAIN, 900]].concat(line.gap ? [[line.gap[1], 260, 1400]] : []); // [où, vitesse à atteindre, freinage]
  const top = height(free);
  const speed = [];
  let lost = 0; // ce que les roues, l'air et les freins ont pris
  for (let i = 0; i < Math.ceil(line.length); i++) {
    if (i < free) {
      speed.push(CHAIN);
      continue;
    }
    const energy = CHAIN * CHAIN + 2 * PULL * (top - height(i)) - lost;
    let square = Math.max(energy, CHAIN * CHAIN);
    for (const [where, slow, brake] of stops) {
      if (i > where) continue;
      const allowed = slow * slow + 2 * brake * (where - i);
      if (square > allowed) {
        lost += square - allowed;
        square = allowed;
      }
    }
    speed.push(Math.sqrt(square));
    lost += 2 * PULL * ROLL + AIR * square;
  }
  return (s) => speed[Math.floor(((s % line.length) + line.length) % line.length)] || CHAIN;
}

/**
 * La chaîne en marche. `sets` : les maillons à crochet puis les plats, { meshes: [ { mesh, local } ], at: [ [x, y, z, 0, 0, qz, qw], … ] } ;
 * `turning` : ce que le pignon entraîne. Le lift est droit vu de dessus : un maillon ne tourne qu'autour de z. Chacun glisse
 * vers la place du suivant, le long de l'arc que dessinent leurs deux directions.
 */
function drive(THREE, { pitch, links, every = 5 }, sets, turning) {
  const TEETH = 7; // une dent par maillon
  const used = [0, 0];
  const rest = [];
  for (let i = 0; i < links; i++) {
    const k = i % every === 0 ? 0 : 1; // un maillon à crochet, puis les plats
    const a = sets[k].at[used[k]];
    rest.push({ x: a[0], y: a[1], z: a[2], turn: 2 * Math.atan2(a[5], a[6]), k, slot: used[k]++ });
  }
  const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
  const start = turning.map((node) => node.rotation.z);
  const m = new THREE.Matrix4();
  let gone = 0; // le chemin fait par la chaîne, en maillons
  return (distance) => {
    gone = (gone + distance / pitch) % (links * TEETH * 40); // un compte rond pour le pignon comme pour la manivelle
    const whole = Math.floor(gone);
    const f = gone - whole;
    const [h0, h1, h2, h3] = [(1 + 2 * f) * (1 - f) ** 2, f * (1 - f) ** 2, f * f * (3 - 2 * f), f * f * (f - 1)];
    rest.forEach(({ k, slot }, i) => {
      const a = rest[(i + whole) % links];
      const b = rest[(i + whole + 1) % links];
      const l = Math.hypot(b.x - a.x, b.y - a.y);
      const swing = wrap(b.turn - a.turn);
      const arc = Math.abs(swing) > 0.01 ? (l * swing) / 2 / Math.sin(swing / 2) : l;
      const x = h0 * a.x + h2 * b.x + arc * (h1 * Math.cos(a.turn) + h3 * Math.cos(b.turn));
      const y = h0 * a.y + h2 * b.y + arc * (h1 * Math.sin(a.turn) + h3 * Math.sin(b.turn));
      m.makeRotationZ(a.turn + swing * f).setPosition(x, y, a.z);
      for (const { mesh, local } of sets[k].meshes) mesh.setMatrixAt(slot, m.clone().multiply(local));
    });
    for (const { meshes } of sets) for (const { mesh } of meshes) mesh.instanceMatrix.needsUpdate = true;
    turning.forEach((node, i) => (node.rotation.z = start[i] + (node.userData.turn * gone * 2 * Math.PI) / TEETH));
  };
}

/** Les pièces d'un circuit qui ne bouge plus, regroupées par forme et par teinte : bien moins d'ordres à donner à la carte graphique. */
function pack(THREE, world, building) {
  const groups = new Map();
  world.updateMatrixWorld(true);
  world.traverse((node) => {
    if (!node.isMesh || node.isInstancedMesh || node.userData.turns || (building && node.userData.due === undefined)) return;
    const id = `${node.geometry.uuid} ${node.material.uuid}`;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(node);
  });
  for (const nodes of groups.values()) {
    if (nodes.length < 2 && !building) continue;
    const mesh = new THREE.InstancedMesh(nodes[0].geometry, nodes[0].material, nodes.length);
    nodes.forEach((node, i) => {
      mesh.setMatrixAt(i, node.matrixWorld);
      node.removeFromParent();
    });
    mesh.castShadow = true;
    world.add(mesh);
    if (building) building.set([mesh], nodes.map((node) => node.userData.due));
  }
}

/**
 * Le montage d'une scène entière : pour chaque ligne, l'instant où chacune de ses pièces se pose ; pour la spine et les rails,
 * [instant, durée] de chaque tronçon. Un kit suit les chapitres de son manuel, la passerelle du lift, vendue à part, n'y est pas.
 * Une figure pose ses plateformes, puis tout le reste de bas en haut. Une extension (`data.groups`) suit ses étapes, entre des voisines déjà montées (`line.built`). `line.order` : le rang de chaque pièce dans son étape.
 */
function calendar(THREE, data, models) {
  const due = new Map(), size = (l) => (l.instances ? l.instances.length : 1), pace = data.pace || 0.045;
  let t = 0.5, kept = 0; // `kept` : le lift est debout ; un démontage s'arrête là
  const drop = (lines, long) => { // [ligne, rang dans la ligne, clé] : dans l'ordre des clés
    const all = lines.flatMap(({ line, key }) => Array.from({ length: size(line) }, (_, i) => [line, i, key(i)])).sort((a, b) => a[2] - b[2]);
    for (const { line } of lines) due.set(line, []);
    all.forEach(([line, i], n) => (due.get(line)[i] = t + (long * n) / all.length));
    t += long + 0.15;
  };
  const draw = (line) => {
    const long = line.points ? 1.3 : 2.6;
    if (line.model === 'rail' && !line.points) due.set(line, [0, 1].map((k) => [t + (k * long) / 2, long / 2 - 0.05])); // un rail en entier avant l'autre
    else {
      const ends = (!line.points && data.track.spine) || [[0, 1]], all = ends.reduce((n, [a, b]) => n + b - a, 0);
      let from = t;
      due.set(line, ends.map(([a, b]) => { const time = (long * (b - a)) / all, mine = [from, time]; from += time; return mine; }));
    }
    t += long + 0.15;
  };
  const soft = (line) => /^(spine|rail)$/.test(line.model);
  const steps = data.track.line && !data.groups ? figure() : data.steps.map(({ parts }) => parts.filter((l) => !l.built));
  for (const line of data.steps.flatMap((s) => s.parts)) if (line.built) due.set(line, line.instances ? line.instances.map(() => -9) : [[-9, 1]]); // déjà là quand le montage commence
  function figure() {
    const parts = data.steps.flatMap((s) => s.parts), one = (re) => parts.filter((l) => re.test(l.model)), box = new Map();
    const low = (line, a) => { // le point le plus bas de la pièce, à sa place
      if (!box.has(line.model)) { const o = models.get(line.model).clone(true); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1000); box.set(line.model, new THREE.Box3().setFromObject(o)); }
      const b = box.get(line.model).clone();
      b.min.y *= a[7] || 1;
      b.max.y *= a[7] || 1;
      return b.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion(a[3], a[4], a[5], a[6]))).min.y + a[1];
    };
    const flat = one(/^platform/).filter((l) => l.instances), rest = parts.filter((l) => l.instances && !/^(platform|tie$)/.test(l.model)), count = (list) => list.reduce((n, l) => n + size(l), 0);
    if (flat.length) drop(flat.map((line) => ({ line, key: (i) => Math.hypot(line.instances[i][0], line.instances[i][2]) })), 2.6);
    if (rest.length) drop(rest.map((line) => ({ line, key: (i) => low(line, line.instances[i]) })), Math.min(11, 1.5 + 0.07 * count(rest)));
    return [one(/^spine$/), one(/^tie$/), one(/^rail$/)];
  }
  for (const parts of steps) {
    const has = (re) => parts.some((l) => re.test(l.model)), solid = parts.filter((l) => !soft(l)).sort((a, b) => (a.plate || 0) - (b.plate || 0)), total = solid.reduce((n, l) => n + size(l), 0);
    if (has(/^catwalk-low/) && !has(/^(catwalk-brake|lift-unit)/)) continue; // sauf si le circuit la pose avec son lift
    let rank = 0;
    if (total) drop(solid.map((line) => { const first = rank; rank += size(line); return { line, key: (i) => (line.order ? line.order[i] : first + i) }; }), has(/^tie$/) ? (data.pace ? 0.034 * total : 2.6) : has(/^chain/) ? 1.6 : 0.5 + Math.min(14, pace * total));
    parts.filter((l) => l.model === 'spine').concat(parts.filter((l) => l.model === 'rail')).forEach(draw);
    kept = kept || t;
  }
  return { due, kept, land: t + 0.4, total: t + (data.train ? 1.1 : 0.5), fall: 0.55, high: data.high || 90 }; // `land` : le train se pose
}

/** Le montage en cours (calendar) : chaque pièce tombe en place à son instant, puis la spine et les rails s'allongent. */
function erect(THREE, { fall, high }) {
  const sets = [], lines = [], lifts = [], soft = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
  const m = new THREE.Matrix4(), up = new THREE.Matrix4(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  return {
    time: 0,
    go(dt) { this.time += dt; },
    set(meshes, from) {
      for (const mesh of meshes) {
        mesh.frustumCulled = false; // les pièces arrivent : l'encombrement de départ ne vaut rien
        sets.push({ mesh, from, was: from.map(() => -1), home: from.map((_, i) => { const h = new THREE.Matrix4(); mesh.getMatrixAt(i, h); return h; }) });
      }
    },
    lift(object, from) { lifts.push({ object, from, y: object.position.y }); }, // une pièce qui garde des morceaux mobiles
    draw(mesh, from, time) { lines.push({ mesh, from, time, rings: mesh.geometry.parameters.tubularSegments, each: mesh.geometry.parameters.radialSegments * 6 }); },
    place() {
      const now = Math.max(this.time, this.least || 0);
      for (const { mesh, from, was, home } of sets) {
        let moved = false;
        from.forEach((t, i) => {
          const u = Math.min(1, Math.max(0, (now - t) / fall));
          if (u === was[i]) return;
          was[i] = u;
          moved = true;
          mesh.setMatrixAt(i, u ? m.multiplyMatrices(up.makeTranslation(0, high * (1 - soft(u)), 0), home[i]) : none);
        });
        if (moved) mesh.instanceMatrix.needsUpdate = true;
      }
      for (const { object, from, y } of lifts) {
        object.visible = now > from;
        object.position.y = y + high * (1 - soft((now - from) / fall));
      }
      for (const { mesh, from, time, rings, each } of lines) {
        const u = soft((now - from) / time);
        mesh.visible = u > 0;
        mesh.geometry.setDrawRange(0, u < 1 ? Math.floor(rings * u) * each : Infinity);
      }
    },
  };
}

/* ---------- La scène ---------- */

// Couleurs de la superposition de contrôle (option `overlay`, utilisée seulement pour caler la scène sur une photo).
const CHECK = [
  [/^platform|^crank/, 0x00c8ff], [/^foot|^base-hex/, 0x2060ff], [/^support/, 0xff00d0], [/^joint/, 0xff8000],
  [/^hub|^tie-mount/, 0xff2020], [/^lift|^screw/, 0x40e000], [/^tie$/, 0xffe000], [/^rail/, 0xff3030], [/^spine/, 0x00b050],
];

/** Le parcours d'une figure isolée (data.track.line) : il se referme loin au-dessus, là où le train ne va jamais. */
function strip(THREE, line) {
  const [a, b] = [line[0], line[line.length - 1]];
  return course(THREE, { lift: line, path: [b, [b[0], b[1] + 4000, b[2], 0, 1, 0], [a[0], a[1] + 4000, a[2], 0, 1, 0], a] });
}

/**
 * Les bouts d'une figure se perdent dans la brume : 200 mm avant le plan `at`, normal à `out`, tout est net ; 90 mm plus loin,
 * plus rien. Deux dessins, sinon les pièces se voient l'une à travers l'autre : d'abord le net, avec le décor et les ombres ; puis la
 * figure entière à part, où seule la pièce de devant compte, posée par-dessus avec sa transparence. Dans la brume, pas d'ombre.
 * Rend la fonction qui dessine l'image.
 */
function melt(THREE, { renderer, scene, floor, fades, materials, meshes }) {
  const planes = { value: fades.map(({ at, out }) => new THREE.Vector4(...out, -(at[0] * out[0] + at[1] * out[1] + at[2] * out[2]))) }, mist = { value: 0 }, n = fades.length;
  const cut = (material, main) => {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { melt: planes, mist });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vMelt;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvMelt = (inverse(viewMatrix) * mvPosition).xyz;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nuniform float mist;\nuniform vec4 melt[${n}];\nvarying vec3 vMelt;\nfloat past() { float d = -1e6; for (int i = 0; i < ${n}; i++) d = max(d, dot(melt[i], vec4(vMelt, 1.0))); return d; }`);
      main(shader);
    };
  };
  const start = 'void main() {';
  for (const material of materials) cut(material, (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(start, `${start}\nif (past() > (mist > 0.5 ? -110.0 : -200.0)) discard;`)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (mist > 0.5) { float clear = 1.0 - smoothstep(-200.0, -110.0, past()); gl_FragColor = vec4(gl_FragColor.rgb * clear, clear); }');
  });
  cut(floor.material, (shader) => { shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.a *= 1.0 - smoothstep(-480.0, -220.0, past());'); });
  const dark = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  cut(dark, (shader) => { shader.fragmentShader = shader.fragmentShader.replace(start, `${start}\nif (past() > -200.0) discard;`); });
  for (const mesh of meshes) mesh.customDepthMaterial = dark;

  const size = new THREE.Vector2(), layer = new THREE.WebGLRenderTarget(1, 1, { samples: matchMedia('(pointer: coarse)').matches ? 2 : 4, type: THREE.HalfFloatType });
  const sheet = new THREE.Scene(), lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), page = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { layer: { value: layer.texture } }, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vAt;\nvoid main() { vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D layer;\nvarying vec2 vAt;\nvoid main() {\n  vec4 c = texture2D(layer, vAt);\n  if (c.a < 0.004) discard;\n  gl_FragColor = vec4(c.rgb / c.a, c.a);\n  #include <colorspace_fragment>\n}',
  }));
  page.frustumCulled = false;
  sheet.add(page);
  const draw = (camera) => {
    renderer.getDrawingBufferSize(size);
    if (layer.width !== size.x || layer.height !== size.y) layer.setSize(size.x, size.y);
    renderer.render(scene, camera);
    const sky = scene.background, alpha = renderer.getClearAlpha();
    scene.background = null;
    floor.visible = false;
    mist.value = 1;
    renderer.shadowMap.autoUpdate = false; // les ombres viennent d'être calculées
    renderer.setRenderTarget(layer);
    renderer.setClearAlpha(0);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.setClearAlpha(alpha);
    renderer.shadowMap.autoUpdate = true;
    mist.value = 0;
    floor.visible = true;
    scene.background = sky;
    renderer.autoClear = false;
    renderer.render(sheet, lens);
    renderer.autoClear = true;
  };
  draw.dispose = () => { layer.dispose(); page.geometry.dispose(); page.material.dispose(); dark.dispose(); };
  return draw;
}

/**
 * Construit la vue d'une planche dans `canvas`. `options` : { url, plate, interactive, run, width, height, pixelRatio }.
 * Rend un objet { camera, controls, render(), resize(), reset(), zoom(k), run(on), dispose() } ; `run` fait rouler le train.
 */
export async function view(canvas, options) {
  const { THREE, GLTFLoader, OrbitControls } = await load();
  const data = await sceneData(options.url);
  const parts = await model(data.model, GLTFLoader);
  const check = options.overlay || null;
  const plate = data.plates.find((p) => p.n === options.plate) || (check ? { n: 1e9, final: true, camera: [0, 500, -800], target: [0, 0, 0] } : data.plates[0]);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: !!check, preserveDrawingBuffer: !options.interactive });
  renderer.setPixelRatio(options.pixelRatio || Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !check;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  if (!check) scene.background = backdrop(THREE);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xa3a8b4, 1.7));
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  const fill = new THREE.DirectionalLight(0xffffff, 0.8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 7;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.6;
  const reach = data.extent || 480; // demi-largeur de la zone ombrée, en millimètres : un circuit plus étendu la donne dans sa scène
  Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 50, far: 2400 });
  scene.add(key, key.target, fill);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.ShadowMaterial({ opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = data.floor || 0;
  floor.receiveShadow = true;
  if (!check && !plate.under) scene.add(floor);

  const paint = {
    fresh: new THREE.MeshStandardMaterial({ color: INK.fresh, roughness: 0.55, metalness: 0.05 }),
    built: new THREE.MeshStandardMaterial({ color: INK.built, roughness: 0.8, metalness: 0 }),
    rail: new THREE.MeshStandardMaterial({ color: INK.rail, roughness: 0.45, metalness: 0 }),
    metal: new THREE.MeshStandardMaterial({ color: INK.metal, roughness: 0.4, metalness: 0.55 }),
    chain: new THREE.MeshStandardMaterial({ color: INK.chain, roughness: 0.6, metalness: 0 }),
    walk: new THREE.MeshStandardMaterial({ color: INK.walk, roughness: 0.6, metalness: 0 }),
  };
  const checkPaint = new Map();
  const checkTone = (name) => {
    const hit = CHECK.find(([re]) => re.test(name));
    const color = hit ? hit[1] : 0xffffff;
    if (!checkPaint.has(color)) checkPaint.set(color, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: check.opacity ?? 0.4, depthWrite: false }));
    return checkPaint.get(color);
  };
  const letters = [];
  const pointers = [];
  const made = {};
  // La demi-hauteur de la vue, en millimètres : les flèches gardent la même épaisseur d'une vue à l'autre.
  const lens = Math.tan(((plate.fov || 30) * Math.PI) / 360);
  const half = new THREE.Vector3(...plate.camera).distanceTo(new THREE.Vector3(...plate.target)) * lens;
  // Le montage ne se lance que sur demande (le bouton au marteau) ; sinon la scène est finie et le train roule.
  const plan = options.run && options.build && plate.final ? calendar(THREE, data, parts) : null, building = plan ? erect(THREE, plan) : null;
  if (options.undo && building) building.least = plan.kept; // rien ne bouge dans le lift
  const pulled = new Set(); // les vis dont les flèches sont déjà dessinées
  const world = new THREE.Group();
  scene.add(world);

  const turning = [];
  const chain = [];
  const lines = data.steps.flatMap((s) => s.parts).concat(plate.final ? data.overview || [] : []);
  for (const line of lines) {
    if (plan && !plan.due.has(line)) continue;
    if (!plate.final && line.plate > plate.n) continue;
    if ((line.off || []).includes(plate.n)) continue;
    if (check && check.only && !new RegExp(check.only).test(line.model)) continue;
    const mine = line.plate === plate.n || (line.on || []).includes(plate.n);
    if (plate.only && !mine) continue;
    const fresh = mine || (plate.also || []).includes(line.plate);
    const colour = plate.final || plate.colour;
    // Sur la vue du circuit fini, tout est monté : structure noire, rails et chaîne clairs, passerelles et visserie grises.
    const tone = check ? checkTone(line.model) : line.ink ? new THREE.MeshStandardMaterial({ color: line.ink, roughness: 0.72, metalness: 0 }) : colour ? (line.model === 'rail' ? paint.rail : /^chain/.test(line.model) ? paint.chain : /^screw/.test(line.model) ? paint.metal : /^(catwalk-(?!bracket|link)|railing)/.test(line.model) ? paint.walk : line.built ? paint.built : paint.fresh) : fresh ? (/^screw/.test(line.model) ? paint.metal : paint.fresh) : paint.built;
    let object = null;
    if (line.points) object = new THREE.Mesh(tube(THREE, line.points.map((p) => new THREE.Vector3(...p)), line.radius, false));
    else if (data.track.line && line.model === 'spine') object = new THREE.Mesh(tube(THREE, offset(THREE, data.track.line, 0, data.track.spineOffset, false), data.track.spineRadius, false));
    else if (data.track.line && line.model === 'rail') {
      object = new THREE.Group();
      for (const side of [-1, 1]) object.add(new THREE.Mesh(channel(THREE, data.track.line, (side * data.track.gauge) / 2, data.track.railRadius, false)));
    } else if (line.model === 'crank-unit') object = crankUnit(THREE, data.unit);
    else if (line.model === 'spine' && data.track.spine) {
      object = new THREE.Group();
      for (const [a, b] of data.track.spine) object.add(new THREE.Mesh(tube(THREE, offset(THREE, thin(data.track.path.slice(a, b + 1)), 0, data.track.spineOffset, false), data.track.spineRadius, false)));
    } else if (line.model === 'spine') object = new THREE.Mesh(tube(THREE, offset(THREE, thin(data.track.path), 0, data.track.spineOffset, false), data.track.spineRadius, false));
    else if (line.model === 'rail') {
      // Les deux rails font le tour entier : sur le bloc et le lift, puis sur la voie.
      const loop = thin(data.track.lift.slice(0, -1)).concat(thin(data.track.path.slice(0, -1)));
      object = new THREE.Group();
      for (const side of [-1, 1]) object.add(new THREE.Mesh(channel(THREE, loop, (side * data.track.gauge) / 2, data.track.railRadius, true)));
    } else {
      const proto = parts.get(line.model);
      if (!proto) continue;
      if (line.instances) {
        object = new THREE.Group();
        const own = [];
        proto.updateMatrixWorld(true);
        const rootInverse = new THREE.Matrix4().copy(proto.matrixWorld).invert();
        proto.traverse((node) => {
          if (!node.isMesh) return;
          const mesh = new THREE.InstancedMesh(node.geometry, tone || node.material, line.instances.length);
          const local = new THREE.Matrix4().makeScale(1000, 1000, 1000).multiply(rootInverse.clone().multiply(node.matrixWorld));
          line.instances.forEach((a, i) => {
            const at = new THREE.Vector3(a[0], a[1], a[2]);
            const pull = line.pull && line.pull.n === plate.n && line.pull.list[i];
            if (pull) {
              const seat = at.clone();
              at.add(new THREE.Vector3(...pull));
              if (!pulled.has(line.pull)) {
                // La vis mesure 4 mm sous la tête : la flèche va de sa pointe au trou, marqué d'un disque sombre.
                const d = seat.clone().sub(at).normalize();
                world.add(arrow(THREE, at.clone().addScaledVector(d, line.model === 'screw-m2x5' ? 5.6 : 4.6), seat.clone().addScaledVector(d, -0.3), half * 0.011));
                const hole = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24), new THREE.MeshBasicMaterial({ color: 0x17181b }));
                hole.position.copy(seat).addScaledVector(d, -0.08);
                hole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().negate());
                world.add(hole);
              }
            }
            const m = new THREE.Matrix4().compose(at, new THREE.Quaternion(a[3], a[4], a[5], a[6]), new THREE.Vector3(1, a[7] || 1, 1));
            mesh.setMatrixAt(i, m.multiply(local));
          });
          if (building) own.push(mesh);
          mesh.userData.painted = true;
          mesh.userData.local = local;
          object.add(mesh);
          if (line.pull) pulled.add(line.pull);
        });
        if (own.length) building.set(own, plan.due.get(line));
      } else if (line.bend) {
        object = new THREE.Group();
        proto.updateMatrixWorld(true);
        const local = new THREE.Matrix4().makeScale(1000, 1000, 1000).multiply(new THREE.Matrix4().copy(proto.matrixWorld).invert());
        proto.traverse((node) => {
          if (node.isMesh) object.add(new THREE.Mesh(rebend(THREE, node.geometry.clone().applyMatrix4(local.clone().multiply(node.matrixWorld)), line.bend), node.material));
        });
      } else {
        object = proto.clone(true);
        object.scale.set(1000, 1000 * (line.sy || 1), 1000);
      }
    }
    if (line.at) {
      object.position.set(line.at[0], line.at[1], line.at[2]);
      object.quaternion.set(line.at[3], line.at[4], line.at[5], line.at[6]);
      const shift = line.apart && line.apart[plate.n];
      if (shift) {
        const away = new THREE.Vector3(...shift.slice(0, 3));
        const seat = shift.length > 5 ? new THREE.Vector3(...shift.slice(3, 6)) : null;
        const show = shift.length % 3 ? shift[shift.length - 1] / away.length() : undefined; // la longueur de la flèche, si la vue la donne
        object.position.add(away);
        if (plate.arrows !== false && show !== 0) {
          const pointer = guide(THREE, object, away, half * 0.0065, seat, show);
          pointers.push(pointer);
          world.add(pointer);
        }
      }
    }
    object.traverse((node) => {
      if (!node.isMesh) return;
      if (!node.userData.painted) {
        if (check) node.material = tone;
        else if ((node.userData.tone === 'metal' && (fresh || colour)) || (line.ink && node.material.name === 'metal')) node.material = paint.metal;
        else if (tone) node.material = tone;
      }
      node.castShadow = true;
      node.receiveShadow = false;
    });
    if (plate.under && /^(platform|foot)/.test(line.model)) object.traverse((node) => { if (node.isMesh && !node.userData.sole) { const under = sole(THREE, node.geometry); if (under) { const mesh = new THREE.Mesh(under, node.material); mesh.userData.sole = true; node.add(mesh); } } });
    object.name = line.model;
    world.add(object);
    if (plan && !line.instances) {
      const due = plan.due.get(line);
      if (Array.isArray(due[0])) {
        const tubes = [];
        object.traverse((node) => node.isMesh && tubes.push(node));
        tubes.forEach((mesh, i) => building.draw(mesh, ...due[i]));
      } else {
        object.traverse((node) => (node.userData.due = due[0]));
        building.lift(object, due[0]);
      }
    }
    if (options.run) {
      object.traverse((node) => {
        if ((node.userData.name || node.name) === 'sprocket') node.userData.turn = -1; // le pignon du bloc motorisé
        if (!node.userData.turn) return;
        turning.push(node);
        node.traverse((n) => (n.userData.turns = true));
      });
      const kind = ['chain-link-dog', 'chain-link'].indexOf(line.model);
      if (kind >= 0) chain[kind] = { at: line.instances, meshes: object.children.map((mesh) => ({ mesh, local: mesh.userData.local })) };
    }
    // Le repère d'un support, comme sur les planches du manuel : sa lettre, à mi-longueur, sur les pièces de l'étape.
    if (!check && !colour && fresh && line.length && (line.letter || /^Support-/.test(line.label || ''))) {
      const sprite = letterSprite(THREE, line.letter || line.label.slice(-1), made);
      sprite.position.copy(new THREE.Vector3(0, line.length / 2, 0).applyQuaternion(object.quaternion).add(object.position));
      letters.push(sprite);
      world.add(sprite);
    }
  }

  if (!check) {
    for (const [from, to] of plate.pointers || []) world.add(arrow(THREE, new THREE.Vector3(...from), new THREE.Vector3(...to), half * 0.0085));
    for (const tag of plate.tags || []) {
      const sprite = tagSprite(THREE, tag);
      letters.push(sprite);
      world.add(sprite);
    }
    for (const sign of plate.signs || []) {
      const made = TOOLS[sign.icon] ? toolSign(THREE, sign, plate) : crossSprite(THREE, sign);
      if (made.isSprite) letters.push(made);
      world.add(made);
    }
  }

  // Le train, sur les vues du circuit fini : les volumes de la page du train, aux teintes de leurs matières.
  let train = null;
  let misty = null; // le dessin d'une figure dont les bouts se perdent dans la brume
  if (plate.final && data.train && !check) {
    const geometry = await trainPieces(data.train, THREE);
    const tones = {};
    for (const [name, t] of Object.entries(data.train.tones)) tones[name] = new THREE.MeshStandardMaterial({ color: t.color, roughness: t.metal ? 0.38 : t.roughness + 0.1, metalness: t.metal ? 0.5 : 0 });
    const line = data.track.line ? strip(THREE, data.track.line) : course(THREE, data.track);
    const walk = data.run; // la marche d'une figure, pas à pas : { step, still, at }
    const cars = data.train.parts.map((part) => {
      const mesh = new THREE.InstancedMesh(geometry(part.key), tones[part.tone], part.instances.length);
      mesh.castShadow = true;
      mesh.frustumCulled = false; // le train se déplace : son encombrement de départ ne vaut plus
      mesh.userData.shared = true; // la géométrie sert à toutes les vues : dispose() la laisse
      const seats = part.instances.map((a) => new THREE.Matrix4().compose(new THREE.Vector3(a[0], a[1], a[2]), new THREE.Quaternion(a[3], a[4], a[5], a[6]), new THREE.Vector3(1, 1, 1)));
      return { mesh, of: part.of, seats };
    });
    const m = new THREE.Matrix4();
    train = {
      at: line.crest - data.train.head,
      speed: options.run ? walk || pace(line, data.train.vehicles) : null,
      pull: options.run && chain[0] && chain[1] ? drive(THREE, data.chain, chain, turning) : null,
      chain: CHAIN, // la vitesse de la chaîne à cet instant
      time: walk && !building ? walk.still : 0,
      go(dt) {
        if (options.undo) { // tout repart dans l'ordre inverse, le lift reste ; puis le circuit revient
          building.time -= dt;
          if (building.time < plan.kept - 2.4) building.time = plan.total + 1.4;
          return;
        }
        if (building && building.time < plan.total) return building.go(dt);
        if (walk) {
          train.time = (train.time + dt) % ((walk.at.length - 1) * walk.step);
          const i = Math.floor(train.time / walk.step);
          train.at = walk.at[i] + (walk.at[i + 1] - walk.at[i]) * (train.time / walk.step - i);
          train.moved += (walk.chain || 0) * dt;
          return;
        }
        const step = train.speed(train.at) * dt;
        train.at = (train.at + step) % line.length;
        // La chaîne démarre quand le train arrive au pied du lift, et s'arrête quand le dernier wagon a passé la crête.
        const wanted = train.at > line.length - 70 || train.at + data.train.vehicles[data.train.vehicles.length - 1] < line.crest ? CHAIN : 0;
        train.chain += Math.max(-dt * 200, Math.min(dt * 200, wanted - train.chain));
        train.moved += train.chain * dt;
      },
      moved: 0, // ce que la chaîne a avancé depuis la dernière image
      place() {
        const frames = line.poses(train.at, data.train);
        if (plan && !walk) { // le train n'arrive qu'à la fin, et se pose sur les rails
          const u = Math.min(1, Math.max(0, (building.time - plan.land) / plan.fall));
          for (const { mesh } of cars) mesh.visible = u > 0;
          if (u < 1) for (const frame of frames) frame.premultiply(m.makeTranslation(0, plan.high * (1 - u * u * (3 - 2 * u)), 0));
        }
        for (const { mesh, of, seats } of cars) {
          seats.forEach((seat, i) => mesh.setMatrixAt(i, m.multiplyMatrices(frames[of[i]], seat)));
          mesh.instanceMatrix.needsUpdate = true;
        }
      },
    };
    if (walk) train.go(0);
    if (building) {
      building.go(options.undo ? plan.total + 1 : 0);
      train.at = walk ? walk.at[0] : 170; // un kit : au pied du lift
    }
    train.place();
    if (options.run) pack(THREE, world, building);
    for (const { mesh } of cars) world.add(mesh);
    if (data.fades) {
      const meshes = [];
      world.traverse((node) => node.isMesh && meshes.push(node));
      misty = melt(THREE, { renderer, scene, floor, fades: data.fades, materials: [...Object.values(paint), ...Object.values(tones)], meshes });
    }
  }

  if (!train && building) { // un montage sans train : la vue s'arrête une fois la dernière pièce posée
    train = { at: 0, speed: true, moved: 0, go(dt) { if (building.time < plan.total) building.go(dt); }, place() {}, done: () => building.time >= plan.total };
    pack(THREE, world, building);
  }

  const camera = new THREE.PerspectiveCamera(plate.fov || 30, data.ratio || RATIO, 20, 8000);
  const home = () => {
    camera.position.set(...plate.camera);
    controls.target.set(...plate.target);
    controls.update();
  };
  const controls = new OrbitControls(camera, canvas);
  controls.enabled = !!options.interactive;
  controls.enableDamping = false;
  controls.enablePan = false;
  controls.enableZoom = false; // la molette fait défiler la page : le zoom passe par Ctrl + molette, le pincement et les boutons
  controls.minDistance = 90;
  const span = new THREE.Vector3(...plate.camera).distanceTo(new THREE.Vector3(...plate.target));
  controls.maxDistance = span > 2600 ? span * 1.25 : 2600; // un grand circuit se regarde de plus loin
  controls.maxPolarAngle = plate.under ? Math.PI : Math.PI * 0.495;
  controls.rotateSpeed = 0.8;

  let queued = false;
  let gone = false; // la vue est fermée : un rendu resté en attente ne doit plus rien dessiner
  const eye = new THREE.Vector3();
  const render = () => {
    queued = false;
    if (gone) return;
    // L'éclairage suit le regard : la lumière principale vient d'en haut à gauche de la caméra, comme sur les planches.
    eye.copy(camera.position).sub(controls.target).setY(0).normalize();
    const left = new THREE.Vector3(eye.z, 0, -eye.x);
    key.target.position.copy(controls.target);
    key.position.copy(controls.target).addScaledVector(eye, 420).addScaledVector(left, 380).add(new THREE.Vector3(0, plate.under ? -1050 : 1050, 0));
    fill.position.copy(camera.position).addScaledVector(left, -500).add(new THREE.Vector3(0, 80, 0));
    // Les lettres gardent la même taille à l'écran, quelle que soit la largeur de la vue.
    const size = ((plate.letter || 0.026) * lens) / 0.268 * (renderer.domElement.width / renderer.getPixelRatio() < 500 ? 1 : 0.8); // plus grandes sur un téléphone, sinon comme sur les images
    for (const sprite of letters) sprite.scale.set(size * (sprite.userData.wide || 1), size * (sprite.userData.tall || 1), 1);
    // Une flèche vue dans son axe n'est qu'un point : elle s'efface tant qu'on ne la voit pas de côté.
    for (const p of pointers) p.visible = Math.abs(eye.subVectors(camera.position, controls.target).normalize().dot(p.userData.along)) < 0.88;
    if (misty) misty(camera);
    else renderer.render(scene, camera);
  };
  const ask = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(render);
    }
  };
  // Le train roule : une image après l'autre, tant qu'on ne l'arrête pas.
  let last = 0; // l'heure de l'image précédente ; 0 : à l'arrêt
  // Un appareil qui peine dessine moins de points, un cran à la fois, jusqu'à suivre : la vue reste nette et le train fluide.
  let count = 0, spent = 0;
  const ease = (ms) => {
    if (ms > 400) return; // l'onglet dormait
    count += 1;
    if (count > 6) spent += ms; // les premières images préparent les couleurs et les ombres
    if (count < 36) return;
    const ratio = renderer.getPixelRatio(), least = Math.min(ratio, 1);
    if (spent / 30 > 34 && ratio > least) {
      renderer.setPixelRatio(Math.max(least, ratio * 0.8));
    }
    count = spent = 0;
  };
  const roll = (now) => {
    if (gone || !last) return;
    if (!options.pixelRatio) ease(now - last);
    let left = Math.min(0.1, Math.max(0, now - last) / 1000);
    last = now;
    for (; left > 0; left -= 0.008) train.go(Math.min(left, 0.008));
    train.place();
    if (building) building.place();
    if (train.pull && train.moved) train.pull(train.moved);
    train.moved = 0;
    render();
    if (train.done && train.done()) last = 0;
    else requestAnimationFrame(roll);
  };
  const run = (on) => {
    if (!train || !train.speed || on === !!last) return;
    last = on ? performance.now() : 0;
    if (on) requestAnimationFrame(roll);
  };
  const resize = (w, h) => {
    const width = w || canvas.clientWidth || 840;
    const height = h || Math.round(width / (data.ratio || RATIO));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render();
  };
  const zoom = (k) => {
    const from = camera.position.clone().sub(controls.target);
    const length = Math.min(controls.maxDistance, Math.max(controls.minDistance, from.length() * k));
    camera.position.copy(controls.target).add(from.setLength(length));
    controls.update();
    ask();
  };
  // Au clavier : les flèches tournent autour du sujet, de 15 degrés.
  canvas.addEventListener('keydown', (e) => {
    const turn = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!turn || !controls.enabled) return;
    e.preventDefault();
    const at = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    at.theta += turn[0] * Math.PI / 12;
    at.phi = Math.min(controls.maxPolarAngle, Math.max(0.05, at.phi + turn[1] * Math.PI / 12));
    camera.position.setFromSpherical(at).add(controls.target);
    controls.update();
    ask();
  });
  controls.addEventListener('change', ask);
  home();
  resize(options.width, options.height);

  return {
    THREE,
    scene,
    camera,
    controls,
    moves: Boolean(train && train.speed), // quelque chose bouge : le train, ou un montage
    render,
    resize,
    zoom,
    run,
    reset() {
      home();
      ask();
    },
    dispose() {
      gone = true;
      controls.dispose();
      scene.traverse((node) => {
        if (node.geometry && !node.userData.shared) node.geometry.dispose();
      });
      if (misty) misty.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

/* ---------- Dans la page : le bouton « Voir en 3D » de chaque planche ---------- */

let open = null; // une seule scène à la fois : un navigateur ne garde que quelques contextes WebGL

function close() {
  if (!open) return;
  const { figure, canvas, current, watcher, sight, onWheel } = open;
  open = null;
  if (watcher) watcher.disconnect();
  if (sight) sight.disconnect();
  canvas.removeEventListener('wheel', onWheel);
  if (current) current.dispose();
  canvas.remove();
  figure.classList.remove('scene-live', 'scene-wait');
  figure.querySelector('.scene-tools').hidden = true;
  figure.querySelector('[data-scene-open]').hidden = false;
  figure.querySelector('.scene-hint').hidden = true;
}

async function show(figure, build = false) {
  const undo = 'undo' in figure.dataset && !build; // le démontage se joue dès l'ouverture ; le marteau remonte le circuit
  close();
  const stage = figure.querySelector('.scene-stage');
  const canvas = document.createElement('canvas');
  canvas.className = 'scene-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', figure.querySelector('img').alt);
  canvas.tabIndex = 0;
  const state = { figure, canvas, current: null, build };
  open = state;
  figure.classList.add('scene-wait');
  stage.appendChild(canvas);
  try {
    const current = await view(canvas, { url: figure.dataset.src, plate: Number(figure.dataset.plate), interactive: true, run: 'run' in figure.dataset, build: build || undo, undo });
    if (open !== state) return current.dispose();
    state.current = current;
    // OrbitControls bloque tous les gestes du doigt : on rend à la page son défilement vertical.
    canvas.style.touchAction = 'pan-y';
    state.onWheel = (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      current.zoom(event.deltaY > 0 ? 1.1 : 0.9);
    };
    canvas.addEventListener('wheel', state.onWheel, { passive: false });
    state.watcher = new ResizeObserver(() => current.resize());
    state.watcher.observe(stage);
    figure.classList.remove('scene-wait');
    figure.classList.add('scene-live');
    figure.querySelector('.scene-tools').hidden = false;
    figure.querySelector('[data-scene-open]').hidden = true;
    figure.querySelector('.scene-hint').hidden = false;
    figure.sceneView = current;
    if ('run' in figure.dataset) {
      // Le train ne roule que si on le voit, et si on ne l'a pas arrêté.
      state.playing = true;
      state.seen = true;
      state.roll = () => {
        current.run(state.playing && state.seen);
        for (const action of ['pause', 'play']) figure.querySelector(`[data-scene-do="${action}"]`).hidden = !current.moves || (action === 'pause') !== state.playing;
      };
      state.sight = new IntersectionObserver(([entry]) => {
        state.seen = entry.isIntersecting;
        state.roll();
      });
      state.sight.observe(stage);
      state.roll();
    }
  } catch (error) {
    // Pas de WebGL, ou fichier introuvable : l'image fixe reste, le bouton disparaît.
    console.warn(error);
    if (open === state) close();
    figure.querySelector('.scene-bar').hidden = true;
  }
}

function start() {
  const probe = document.createElement('canvas');
  if (!(window.WebGLRenderingContext && (probe.getContext('webgl2') || probe.getContext('webgl')))) return;
  for (const figure of document.querySelectorAll('figure[data-scene]')) {
    figure.querySelector('.scene-bar').hidden = false;
    figure.querySelector('[data-scene-open]').addEventListener('click', () => show(figure));
    figure.querySelector('.scene-tools').addEventListener('click', (event) => {
      const button = event.target.closest('[data-scene-do]');
      if (!button || !open || open.figure !== figure) return;
      const action = button.dataset.sceneDo;
      if (action === 'close') {
        close();
        figure.shut = true; // refermée exprès : elle ne repart pas seule
        figure.querySelector('[data-scene-open]').focus();
      } else if (open.current) {
        if (action === 'in') open.current.zoom(0.8);
        if (action === 'out') open.current.zoom(1.25);
        if (action === 'reset') open.build ? show(figure) : open.current.reset(); // après un montage, la vue de départ est celle où le train roule
        if (action === 'build') show(figure, true);
        if (action === 'pause' || action === 'play') {
          open.playing = action === 'play';
          open.roll();
          figure.querySelector(`[data-scene-do="${open.playing ? 'pause' : 'play'}"]`).focus();
        }
      }
    });
  }
  // La planche en tête de page démarre seule, quand la page a fini de charger, et repart quand on y revient.
  const first = document.querySelector('figure[data-scene][data-run=""]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
  // Sur téléphone, la vue pèse trop pour partir seule : elle attend son bouton.
  if (!first || calm || matchMedia('(max-width: 900px)').matches) return;
  const seen = (figure) => { const r = figure.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  const begin = () => {
    const sight = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || first.shut) return;
      // Une autre planche a pu prendre sa place : elle repart dès qu'on remonte, sauf si cette autre est encore à l'écran.
      if (!open || (open.figure !== first && !seen(open.figure))) show(first);
    });
    sight.observe(first);
  };
  if (document.readyState === 'complete') begin();
  else addEventListener('load', begin, { once: true });
}

if (typeof document !== 'undefined' && document.querySelector('figure[data-scene]')) start();
