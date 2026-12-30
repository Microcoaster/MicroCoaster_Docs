/* Scènes 3D des pages de montage. Chargé seulement par les pages qui en ont une (directive `::scene kit n`).

   Sans ce script, la page montre l'image fixe de chaque planche. Avec lui, un bouton « Voir en 3D » remplace l'image par
   la même vue, que l'on fait tourner. three.js n'est téléchargé qu'au premier clic, depuis /vendor/three : aucun
   appel hors du site.

   ---------------------------------------------------------------------------------------------------------------
   Format de data/scenes/<kit>.json (servi sous /scenes/<kit>.json, écrit par data/scenes/build-<kit>.mjs)

   {
     "kit": "lite",
     "units": "mm",                        repère : +Y vers le haut, +X dans le sens de marche sur le lift
     "model": "/models/legacy-kit.glb",    les pièces : un nœud par pièce, à l'origine, en mètres
     "unit": { … },                        les cotes du bloc à manivelle, dessiné par crankUnit()
     "lift": { "width", "wall", "top", "floor", "depth" },   la section de la poutre du lift, dessinée par liftBeam()
     "train": { "model": "/models/train-pieces.bin", "detail": "leger", "tones": { nom: { color, roughness, metal } },
                "parts": [ { "key", "tone", "instances": [ [x, y, z, qx, qy, qz, qw], … ] } ] },
                                           le train de la page du train, posé sur le lift ; visible sur les vues "final"
     "plates": [ { "n": 3, "step": 2, "camera": [x, y, z], "target": [x, y, z], "fov": 30,
                   "also": [2]?,           gros plan : les pièces de ces planches restent noires, comme celles de l'étape
                   "letter": 0.036?,       taille des lettres des supports
                   "final": true? } ],     le circuit fini : structure noire, rails clairs, train
     "track": {
       "gauge": 18, "railRadius": 1.7, "spineOffset": -10.8, "spineRadius": 2,
       "path": [ [x, y, z, nx, ny, nz], … ],   axe de la voie, de la crête du lift à l'entrée du bloc, et sa normale
       "lift": [ [x, y, z, nx, ny, nz], … ],   axe de la voie sur le bloc et le lift, jusqu'à la crête
       "length": 974, "liftLength": 325
     },
     "steps": [ { "n": 2, "parts": [ PIÈCE, … ] } ],    une entrée par chapitre du montage
     "overview": [ PIÈCE, … ]              ce que les vues "final" ajoutent, hors comptage
   }

   PIÈCE :
     "model"      nom du nœud dans le fichier .glb, ou une des formes dessinées ici : "crank-unit" (le bloc du lift à
                  manivelle, absent du modèle), "spine", "rail" (tubes tirés le long du tracé), ou un segment du lift
                  quand la ligne porte "sweep"
     "plate"      numéro de la planche où la pièce est posée : noire sur cette planche, grise sur les suivantes
     "at"         [x, y, z, qx, qy, qz, qw] : position et rotation de la pièce
     "instances"  à la place de "at", pour une pièce répétée (traverses, vis) : une liste de positions
     "sweep"      segment du lift : { "length" } ou { "bend" (degrés), "radius" }
     "sy"         étirement le long de l'axe de la pièce : les tubes du modèle prennent leur longueur réelle
     "length"     longueur d'un support, en millimètres : sa lettre est écrite à mi-longueur
     "part"       identifiant de la fiche du catalogue (data/catalogue.json) ; absent si la pièce n'est pas comptée
     "label"      repère de la pièce quand la fiche en couvre plusieurs : "Support-A" … "Support-E", "M2x4", "Rail"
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

/** Les volumes du train (voir assets/js/train3d.js pour le format) : rend une fonction clé → géométrie. */
function trainPieces(url, detail, THREE) {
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
            const d = index.niveaux[detail][key];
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

const INK = { fresh: 0x17181b, built: 0xa4a8b0, rail: 0xeef0f3, metal: 0x9a9da4 };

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
function offset(THREE, path, side, down, closed) {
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

/** Un point sur deux : assez pour un tube lisse, deux fois moins de triangles. */
const thin = (path) => path.filter((q, i) => i % 2 === 0 || i === path.length - 1);

/**
 * Le bloc du lift à manivelle. Le modèle ne contient que le bloc motorisé : celui-ci est dessiné d'après les planches 4
 * et 5 du manuel du Starter Kit Lite, aux cotes de `unit` (data/scenes/lite.json). Repère : l'origine est l'articulation
 * avant du bloc, +X vers le lift, la manivelle du côté +Z.
 *
 * De bas en haut : un socle allongé aux bouts arrondis, terminé par un œil à chaque bout pour les plateformes ; un corps
 * plus étroit, aux bouts arrondis ; le berceau qui porte la voie, avec ses deux flasques ajourés ; sur le flanc, la
 * grande roue dentée grise et sa poignée, qui entraîne le petit pignon de l'axe de la chaîne.
 */
function crankUnit(THREE, unit, metal) {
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
    const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0 - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 20 });
    g.rotateX(-Math.PI / 2); // l'épaisseur vers le haut
    g.translate(0, y0 + bevel, 0);
    return new THREE.Mesh(g);
  };
  const box = (x0, x1, y0, y1, z0, z1) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return m;
  };
  const drum = (x, y, z, radius, depth, segments = 28) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, depth, segments));
    m.rotation.x = Math.PI / 2;
    m.position.set(x, y, z);
    return m;
  };
  const disc = (x, radius, y0, y1) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, y1 - y0, 28));
    m.position.set(x, (y0 + y1) / 2, 0);
    return m;
  };
  // Le socle : il dépasse le corps aux deux bouts et se termine par l'œil d'une plateforme.
  const b = unit.base;
  group.add(slab(stadium(-L + b.inset, -b.inset, b.half), 0, b.height));
  for (const x of [0, -L]) {
    group.add(disc(x, 11.5, 0, b.height + 1.2));
    group.add(disc(x, 7.5, 0, b.height + 2.2));
    const neck = box(Math.min(x, x + (x ? b.inset + b.half : -b.inset - b.half)), Math.max(x, x + (x ? b.inset + b.half : -b.inset - b.half)), 0, b.height - 1, -8, 8);
    group.add(neck);
  }
  // Le corps : une coque basse, puis le dôme rond qui porte l'axe de la roue.
  const c = unit.body;
  group.add(slab(stadium(c.x0, c.x1, c.half), b.height, c.height, 2.2));
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(c.half - 1, c.half + 1.5, c.dome - c.height + 4, 32));
  dome.position.set(unit.wheel.x, (c.height + c.dome) / 2 - 2, 0);
  group.add(dome);
  // Le berceau de la voie : deux flasques de part et d'autre de la chaîne, du dôme jusqu'à la sortie vers le lift.
  const r = unit.railY;
  const cheek = (z) => {
    const shape = new THREE.Shape();
    shape.moveTo(unit.entryX, r - 16);
    shape.lineTo(unit.exitX, r - 19);
    shape.lineTo(unit.exitX, r - 1.5);
    shape.lineTo(unit.entryX, r - 1.5);
    shape.closePath();
    const holes = Math.max(2, Math.round((unit.exitX - unit.entryX) / 22));
    for (let i = 0; i < holes; i++) {
      const x = unit.entryX + ((i + 0.5) * (unit.exitX - unit.entryX)) / holes;
      const hole = new THREE.Path();
      hole.moveTo(x - 6, r - 12.5);
      hole.lineTo(x + 6, r - 12.5);
      hole.lineTo(x + 3, r - 5.5);
      hole.lineTo(x - 5, r - 5.5);
      hole.closePath();
      shape.holes.push(hole);
    }
    const g = new THREE.ExtrudeGeometry(shape, { depth: 2.2, bevelEnabled: false });
    g.translate(0, 0, z - 1.1);
    return new THREE.Mesh(g);
  };
  group.add(cheek(-8.8), cheek(8.8));
  group.add(box(unit.entryX + 4, unit.exitX - 2, r - 19, r - 14, -8.8, 8.8)); // le fond du canal de la chaîne
  group.add(box(unit.wheel.x - 16, unit.wheel.x + 24, c.height - 1, r - 15, -7.5, 7.5)); // la colonne entre le corps et le berceau
  // La manivelle, du côté +Z : le petit pignon sur l'axe de la chaîne, la grande roue en dessous, la poignée sur la roue.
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
  const grey = new THREE.Group();
  const wheel = new THREE.Mesh(gear(w.radius, w.teeth, w.depth, 1.5));
  wheel.position.set(w.x, w.y, w.z);
  grey.add(wheel);
  grey.add(drum(w.x, w.y, w.z + w.depth + 0.6, w.radius - 3.2, 1.2, 40));
  grey.add(drum(w.x, w.y, w.z + w.depth + 2, 2.6, 3, 16)); // la vis de l'axe
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 3.6, w.handle, 18));
  handle.rotation.x = Math.PI / 2;
  handle.position.set(w.x + w.crank[0], w.y + w.crank[1], w.z + w.depth + w.handle / 2);
  grey.add(handle);
  grey.traverse((node) => { if (node.isMesh) node.userData.tone = 'metal'; });
  group.add(grey);
  const p = unit.pinion;
  const pinion = new THREE.Mesh(gear(p.radius, p.teeth, p.depth, 1.3));
  pinion.position.set(p.x, p.y, w.z - 0.5);
  group.add(pinion);
  group.add(drum(p.x, p.y, w.z + p.depth + 0.5, 2.2, 2, 14));
  group.add(drum(p.x, p.y, (w.z + 8.8) / 2, 3, w.z - 8.8, 14)); // l'axe du pignon, jusqu'au berceau
  group.add(drum(w.x, w.y, w.z / 2 + c.half / 2, 5, w.z - c.half + 2, 20)); // le palier de la grande roue
  void metal;
  return group;
}

/**
 * Un segment du lift : une poutre en U (deux flancs et un fond, la chaîne court entre les flancs), droite ou cintrée dans
 * son plan. Le modèle 3D ne contient que des segments à 45° : le lift du Starter Kit Lite monte à 30°, ses segments
 * sont donc dessinés ici, aux cotes relevées sur la photo du manuel. Repère : l'origine est l'entrée du segment, +X dans
 * le sens de marche, +Y vers les rails. `sweep` : { length } ou { bend (degrés, positif vers le haut), radius }.
 */
function liftBeam(THREE, sweep, lift) {
  const group = new THREE.Group();
  const bend = ((sweep.bend || 0) * Math.PI) / 180;
  const s = Math.sign(bend) || 1;
  const steps = bend ? Math.max(6, Math.ceil(Math.abs(sweep.bend) / 3)) : 1;
  const point = (k, off) => {
    if (!bend) return [k * sweep.length, off];
    const a = Math.abs(bend) * k;
    return [sweep.radius * Math.sin(a) - s * Math.sin(a) * off, s * sweep.radius * (1 - Math.cos(a)) + Math.cos(a) * off];
  };
  const band = (top, bottom, z0, z1) => {
    const shape = new THREE.Shape();
    for (let i = 0; i <= steps; i++) shape[i ? 'lineTo' : 'moveTo'](...point(i / steps, top));
    for (let i = steps; i >= 0; i--) shape.lineTo(...point(i / steps, bottom));
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false });
    g.translate(0, 0, z0);
    return new THREE.Mesh(g);
  };
  const half = lift.width / 2;
  group.add(band(lift.top, -lift.depth, -half, -half + lift.wall), band(lift.top, -lift.depth, half - lift.wall, half));
  group.add(band(-lift.floor, -lift.depth, -half + lift.wall, half - lift.wall));
  return group;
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

/* ---------- La scène ---------- */

// Couleurs de la superposition de contrôle (option `overlay`, utilisée seulement pour caler la scène sur une photo).
const CHECK = [
  [/^platform|^crank/, 0x00c8ff], [/^foot|^base-hex/, 0x2060ff], [/^support/, 0xff00d0], [/^joint/, 0xff8000],
  [/^hub|^tie-mount/, 0xff2020], [/^lift|^screw/, 0x40e000], [/^tie$/, 0xffe000], [/^rail/, 0xff3030], [/^spine/, 0x00b050],
];

/**
 * Construit la vue d'une planche dans `canvas`. `options` : { url, plate, interactive, width, height, pixelRatio }.
 * Rend un objet { camera, controls, render(), resize(), reset(), zoom(k), dispose() }.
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
  Object.assign(key.shadow.camera, { left: -480, right: 480, top: 480, bottom: -480, near: 50, far: 2400 });
  scene.add(key, key.target, fill);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.ShadowMaterial({ opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  if (!check) scene.add(floor);

  const paint = {
    fresh: new THREE.MeshStandardMaterial({ color: INK.fresh, roughness: 0.55, metalness: 0.05 }),
    built: new THREE.MeshStandardMaterial({ color: INK.built, roughness: 0.8, metalness: 0 }),
    rail: new THREE.MeshStandardMaterial({ color: INK.rail, roughness: 0.45, metalness: 0 }),
    metal: new THREE.MeshStandardMaterial({ color: INK.metal, roughness: 0.4, metalness: 0.55 }),
  };
  const checkPaint = new Map();
  const checkTone = (name) => {
    const hit = CHECK.find(([re]) => re.test(name));
    const color = hit ? hit[1] : 0xffffff;
    if (!checkPaint.has(color)) checkPaint.set(color, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: check.opacity ?? 0.4, depthWrite: false }));
    return checkPaint.get(color);
  };
  const letters = [];
  const made = {};
  const world = new THREE.Group();
  scene.add(world);

  const lines = data.steps.flatMap((s) => s.parts).concat(plate.final ? data.overview || [] : []);
  for (const line of lines) {
    if (!plate.final && line.plate > plate.n) continue;
    if (check && check.only && !new RegExp(check.only).test(line.model)) continue;
    const fresh = line.plate === plate.n || (plate.also || []).includes(line.plate);
    // Sur la vue du circuit fini, tout est monté : structure noire, rails clairs, visserie grise.
    const tone = check ? checkTone(line.model) : plate.final ? (line.model === 'rail' ? paint.rail : /^(screw|chain)/.test(line.model) ? paint.metal : paint.fresh) : fresh ? paint.fresh : paint.built;
    let object = null;
    if (line.model === 'crank-unit') object = crankUnit(THREE, data.unit);
    else if (line.sweep) object = liftBeam(THREE, line.sweep, data.lift);
    else if (line.model === 'spine') object = new THREE.Mesh(tube(THREE, offset(THREE, thin(data.track.path), 0, data.track.spineOffset, false), data.track.spineRadius, false));
    else if (line.model === 'rail') {
      // Les deux rails font le tour entier : sur le bloc et le lift, puis sur la voie.
      const loop = thin(data.track.lift.slice(0, -1)).concat(thin(data.track.path.slice(0, -1)));
      object = new THREE.Group();
      for (const side of [-1, 1]) object.add(new THREE.Mesh(tube(THREE, offset(THREE, loop, (side * data.track.gauge) / 2, 0, true), data.track.railRadius, true)));
    } else {
      const proto = parts.get(line.model);
      if (!proto) continue;
      if (line.instances) {
        object = new THREE.Group();
        proto.updateMatrixWorld(true);
        const rootInverse = new THREE.Matrix4().copy(proto.matrixWorld).invert();
        proto.traverse((node) => {
          if (!node.isMesh) return;
          const mesh = new THREE.InstancedMesh(node.geometry, tone || node.material, line.instances.length);
          const local = new THREE.Matrix4().makeScale(1000, 1000, 1000).multiply(rootInverse.clone().multiply(node.matrixWorld));
          line.instances.forEach((a, i) => {
            const m = new THREE.Matrix4().compose(new THREE.Vector3(a[0], a[1], a[2]), new THREE.Quaternion(a[3], a[4], a[5], a[6]), new THREE.Vector3(1, 1, 1));
            mesh.setMatrixAt(i, m.multiply(local));
          });
          mesh.userData.painted = true;
          object.add(mesh);
        });
      } else {
        object = proto.clone(true);
        object.scale.set(1000, 1000 * (line.sy || 1), 1000);
      }
    }
    if (line.at) {
      object.position.set(line.at[0], line.at[1], line.at[2]);
      object.quaternion.set(line.at[3], line.at[4], line.at[5], line.at[6]);
    }
    object.traverse((node) => {
      if (!node.isMesh) return;
      if (!node.userData.painted) {
        if (check) node.material = tone;
        else if (node.userData.tone === 'metal' && (fresh || plate.final)) node.material = paint.metal;
        else if (tone) node.material = tone;
      }
      node.castShadow = true;
      node.receiveShadow = false;
    });
    world.add(object);
    // Le repère d'un support, comme sur les planches du manuel : sa lettre, à mi-longueur, sur les pièces de l'étape.
    if (!check && !plate.final && fresh && line.length && /^Support-/.test(line.label || '')) {
      const sprite = letterSprite(THREE, line.label.slice(-1), made);
      sprite.position.copy(new THREE.Vector3(0, line.length / 2, 0).applyQuaternion(object.quaternion).add(object.position));
      letters.push(sprite);
      world.add(sprite);
    }
  }

  // Le train, sur les vues du circuit fini : les volumes de la page du train, aux teintes de leurs matières.
  if (plate.final && data.train && !check) {
    const geometry = await trainPieces(data.train.model, data.train.detail, THREE);
    const tones = {};
    for (const [name, t] of Object.entries(data.train.tones)) tones[name] = new THREE.MeshStandardMaterial({ color: t.color, roughness: t.metal ? 0.38 : t.roughness + 0.1, metalness: t.metal ? 0.5 : 0 });
    const m = new THREE.Matrix4();
    for (const part of data.train.parts) {
      const mesh = new THREE.InstancedMesh(geometry(part.key), tones[part.tone], part.instances.length);
      part.instances.forEach((a, i) => mesh.setMatrixAt(i, m.compose(new THREE.Vector3(a[0], a[1], a[2]), new THREE.Quaternion(a[3], a[4], a[5], a[6]), new THREE.Vector3(1, 1, 1))));
      mesh.castShadow = true;
      mesh.userData.shared = true; // la géométrie sert à toutes les vues : dispose() la laisse
      world.add(mesh);
    }
  }

  const camera = new THREE.PerspectiveCamera(plate.fov || 30, RATIO, 20, 8000);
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
  controls.maxDistance = 2600;
  controls.maxPolarAngle = Math.PI * 0.495;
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
    key.position.copy(controls.target).addScaledVector(eye, 420).addScaledVector(left, 380).add(new THREE.Vector3(0, 1050, 0));
    fill.position.copy(camera.position).addScaledVector(left, -500).add(new THREE.Vector3(0, 80, 0));
    // Les lettres gardent la même taille à l'écran, quelle que soit la largeur de la vue.
    const size = (plate.letter || 0.036) * Math.min(1, 900 / Math.max(320, renderer.domElement.width / renderer.getPixelRatio())) ** 0.35;
    for (const sprite of letters) sprite.scale.setScalar(size);
    renderer.render(scene, camera);
  };
  const ask = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(render);
    }
  };
  const resize = (w, h) => {
    const width = w || canvas.clientWidth || 840;
    const height = h || Math.round(width / RATIO);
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
  controls.addEventListener('change', ask);
  home();
  resize(options.width, options.height);

  return {
    THREE,
    scene,
    camera,
    controls,
    render,
    resize,
    zoom,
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
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

/* ---------- Dans la page : le bouton « Voir en 3D » de chaque planche ---------- */

let open = null; // une seule scène à la fois : un navigateur ne garde que quelques contextes WebGL

function close() {
  if (!open) return;
  const { figure, canvas, current, watcher, onWheel } = open;
  open = null;
  if (watcher) watcher.disconnect();
  canvas.removeEventListener('wheel', onWheel);
  if (current) current.dispose();
  canvas.remove();
  figure.classList.remove('scene-live', 'scene-wait');
  figure.querySelector('.scene-tools').hidden = true;
  figure.querySelector('[data-scene-open]').hidden = false;
  figure.querySelector('.scene-hint').hidden = true;
}

async function show(figure) {
  close();
  const stage = figure.querySelector('.scene-stage');
  const canvas = document.createElement('canvas');
  canvas.className = 'scene-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', figure.querySelector('img').alt);
  canvas.tabIndex = 0;
  const state = { figure, canvas, current: null };
  open = state;
  figure.classList.add('scene-wait');
  stage.appendChild(canvas);
  try {
    const current = await view(canvas, { url: figure.dataset.src, plate: Number(figure.dataset.plate), interactive: true });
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
        figure.querySelector('[data-scene-open]').focus();
      } else if (open.current) {
        if (action === 'in') open.current.zoom(0.8);
        if (action === 'out') open.current.zoom(1.25);
        if (action === 'reset') open.current.reset();
      }
    });
  }
}

if (typeof document !== 'undefined' && document.querySelector('figure[data-scene]')) start();
