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
     "plates": [ { "n": 3, "step": 2, "camera": [x, y, z], "target": [x, y, z], "fov": 30, "final": true? } ],
     "track": {
       "gauge": 18, "railRadius": 1.7, "spineOffset": -10.8, "spineRadius": 2,
       "path": [ [x, y, z, nx, ny, nz], … ],   axe de la voie, de la crête du lift à l'entrée du bloc, et sa normale
       "lift": [ [x, y, z, nx, ny, nz], … ],   axe de la voie sur le lift, de l'entrée du bloc à la crête
       "length": 1303, "liftLength": 325
     },
     "chain": { "pitch": 5.9, "upper": …, "lower": …, "turns": …, "loop": … },   longueurs de la boucle de chaîne
     "steps": [ { "n": 2, "title": { "en", "fr" }, "parts": [ PIÈCE, … ] } ],    une entrée par chapitre du montage
     "overview": [ PIÈCE, … ]              ce que la vue du circuit fini ajoute : chaîne et train, hors comptage
   }

   PIÈCE :
     "model"      nom du nœud dans le fichier .glb, ou une des formes dessinées ici : "crank-unit" (le bloc du lift à
                  manivelle, absent du modèle), "spine", "rail" (tubes tirés le long du tracé)
     "plate"      numéro de la planche où la pièce est posée : noire sur cette planche, grise sur les suivantes
     "at"         [x, y, z, qx, qy, qz, qw] : position et rotation de la pièce
     "instances"  à la place de "at", pour une pièce répétée (traverses, maillons) : une liste de positions
     "part"       identifiant de la fiche du catalogue (data/catalogue.json) ; absent si la pièce n'est pas comptée
     "label"      repère de la pièce quand la fiche en couvre plusieurs : "Support-A" … "Support-E", "M2x4", "Rail"
     "qty"        nombre de pièces que la ligne représente, 1 par défaut

   Les lignes qui ont un "part" sont exactement les pièces de l'étape de même numéro dans data/kits/<kit>.json :
   scripts/check-kits.js le contrôle.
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

/* ---------- Couleurs : celles des planches du manuel ---------- */

const INK = { fresh: 0x16171a, built: 0xa9adb5, rail: 0xf1f2f4, metal: 0x8d9097 };

function backdrop(THREE) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const fill = g.createLinearGradient(0, 0, 40, 64);
  fill.addColorStop(0, '#f7f8fa');
  fill.addColorStop(0.45, '#d9dde6');
  fill.addColorStop(1, '#a4acc0');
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
  return new THREE.TubeGeometry(curve, Math.max(8, points.length), radius, 8, closed);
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

/** Un point sur trois : assez pour un tube lisse, trois fois moins de triangles. */
const thin = (path) => path.filter((q, i) => i % 3 === 0 || i === path.length - 1);

/**
 * Le bloc du lift à manivelle. Le modèle ne contient que le bloc motorisé : celui-ci est dessiné d'après la planche 5
 * du manuel du Starter Kit Lite. Un socle allongé aux bouts arrondis, un corps bas, l'entrée du lift au-dessus,
 * et sur le côté la grande roue dentée avec sa poignée, qui engrène le petit pignon de l'axe de la chaîne.
 */
function crankUnit(THREE, parts) {
  const group = new THREE.Group();
  const slab = (x0, x1, half, y0, y1) => {
    const shape = new THREE.Shape();
    shape.moveTo(x0 + half, -half);
    shape.lineTo(x1 - half, -half);
    shape.absarc(x1 - half, 0, half, -Math.PI / 2, Math.PI / 2, false);
    shape.lineTo(x0 + half, half);
    shape.absarc(x0 + half, 0, half, Math.PI / 2, (3 * Math.PI) / 2, false);
    const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: true, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 2, curveSegments: 16 });
    g.rotateX(-Math.PI / 2); // l'épaisseur vers le haut, le long du bloc sur +X
    g.translate(0, y0 + 0.8, 0);
    return new THREE.Mesh(g);
  };
  group.add(slab(-97.4, 98.1, 17.6, 0, 8.4));
  group.add(slab(-74, 80, 12.5, 9.2, 27.4));
  // L'entrée du lift : la voie arrive à 48 mm de haut, le canal de la chaîne commence ici.
  const box = (x0, x1, y0, y1, z0, z1) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return m;
  };
  group.add(box(15, 32.6, 37.4, 47.3, -9.9, 9.9));
  group.add(box(20, 70, 27.4, 37.4, -7, 7));
  for (const name of ['gear-segment', 'sprocket']) {
    const proto = parts.get('lift-unit').children.find((c) => (c.userData.name || c.name) === name);
    if (!proto) continue;
    const copy = proto.clone(true);
    copy.position.multiplyScalar(1000);
    copy.scale.setScalar(1000);
    group.add(copy);
  }
  // La manivelle, du côté +Z : petit pignon sur l'axe de la chaîne, grande roue en dessous, poignée sur la roue.
  const gear = (radius, teeth, depth) => {
    const shape = new THREE.Shape();
    for (let i = 0; i < teeth * 4; i++) {
      const r = i % 4 < 2 ? radius : radius - 1.3;
      const a = (i / (teeth * 4)) * Math.PI * 2;
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  };
  const side = new THREE.Group();
  const pinion = new THREE.Mesh(gear(6.2, 12, 5));
  pinion.position.set(41.6, 38, 10);
  const axle = box(39.6, 43.6, 36, 40, 0, 16.5);
  const wheel = new THREE.Mesh(gear(17.2, 40, 4));
  wheel.position.set(29.6, 19.6, 13);
  const hubcap = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 7, 20));
  hubcap.rotation.x = Math.PI / 2;
  hubcap.position.set(29.6, 19.6, 15.5);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 4, 15, 16));
  handle.rotation.x = Math.PI / 2;
  handle.position.set(21, 9.6, 24.5);
  const bearing = box(22, 37, 9, 27, 9, 13);
  side.add(pinion, axle, wheel, hubcap, handle, bearing);
  group.add(side);
  return group;
}

/* ---------- La scène ---------- */

/**
 * Construit la vue d'une planche dans `canvas`. `options` : { url, plate, interactive, width, height, pixelRatio }.
 * Rend un objet { camera, controls, render(), resize(), reset(), zoom(k), dispose() }.
 */
export async function view(canvas, options) {
  const { THREE, GLTFLoader, OrbitControls } = await load();
  const data = await sceneData(options.url);
  const parts = await model(data.model, GLTFLoader);
  const plate = data.plates.find((p) => p.n === options.plate) || data.plates[0];

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !options.interactive });
  renderer.setPixelRatio(options.pixelRatio || Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  scene.background = backdrop(THREE);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa0ad, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  const fill = new THREE.DirectionalLight(0xffffff, 0.9);
  scene.add(key, fill);

  const paint = {
    fresh: new THREE.MeshStandardMaterial({ color: INK.fresh, roughness: 0.5, metalness: 0.05 }),
    built: new THREE.MeshStandardMaterial({ color: INK.built, roughness: 0.75, metalness: 0 }),
    rail: new THREE.MeshStandardMaterial({ color: INK.rail, roughness: 0.4, metalness: 0 }),
    metal: new THREE.MeshStandardMaterial({ color: INK.metal, roughness: 0.4, metalness: 0.6 }),
  };
  const labels = [];
  const world = new THREE.Group();
  scene.add(world);

  const lines = data.steps.flatMap((s) => s.parts).concat(plate.final ? data.overview || [] : []);
  for (const line of lines) {
    if (line.plate > plate.n) continue;
    // Sur la vue du circuit fini, tout est monté : structure noire, rails clairs, train aux couleurs du modèle.
    const tone = plate.final ? (line.model === 'rail' ? paint.rail : /^(screw|chain)/.test(line.model) ? paint.metal : /^train/.test(line.model) ? null : paint.fresh) : line.plate === plate.n ? paint.fresh : paint.built;
    let object = null;
    if (line.model === 'crank-unit') object = crankUnit(THREE, parts);
    else if (line.model === 'spine') object = new THREE.Mesh(tube(THREE, offset(THREE, thin(data.track.path), 0, data.track.spineOffset, false), data.track.spineRadius, false));
    else if (line.model === 'rail') {
      // Les deux rails font le tour entier : sur le lift, puis sur la voie.
      const loop = thin(data.track.lift.slice(0, -1)).concat(thin(data.track.path.slice(0, -1)));
      object = new THREE.Group();
      for (const side of [-1, 1]) object.add(new THREE.Mesh(tube(THREE, offset(THREE, loop, (side * data.track.gauge) / 2, 0, true), data.track.railRadius, true)));
    } else {
      const proto = parts.get(line.model);
      if (!proto) continue;
      if (line.instances) {
        object = new THREE.Group();
        proto.updateMatrixWorld(true);
        const root = new THREE.Matrix4().copy(proto.matrixWorld).invert();
        proto.traverse((node) => {
          if (!node.isMesh) return;
          const mesh = new THREE.InstancedMesh(node.geometry, tone || node.material, line.instances.length);
          const local = new THREE.Matrix4().makeScale(1000, 1000, 1000).multiply(root.clone().multiply(node.matrixWorld));
          line.instances.forEach((a, i) => {
            const m = new THREE.Matrix4().compose(new THREE.Vector3(a[0], a[1], a[2]), new THREE.Quaternion(a[3], a[4], a[5], a[6]), new THREE.Vector3(1, 1, 1));
            mesh.setMatrixAt(i, m.multiply(local));
          });
          mesh.userData.painted = true;
          object.add(mesh);
        });
      } else {
        object = proto.clone(true);
        object.scale.setScalar(1000);
      }
    }
    if (line.at) {
      object.position.set(line.at[0], line.at[1], line.at[2]);
      object.quaternion.set(line.at[3], line.at[4], line.at[5], line.at[6]);
    }
    if (tone) object.traverse((node) => { if (node.isMesh && !node.userData.painted) node.material = tone; });
    world.add(object);
    // Le repère d'un support, comme sur les planches du manuel : sa lettre, à mi-longueur, sur les pièces de l'étape.
    const letter = !plate.final && line.plate === plate.n && /^Support-/.test(line.label || '') ? line.label.slice(-1) : '';
    if (letter) {
      const length = { A: 22.6, B: 36.2, C: 58.1, D: 94.3, E: 152.8 }[letter];
      const middle = new THREE.Vector3(0, length / 2, 0).applyQuaternion(object.quaternion).add(object.position);
      labels.push({ letter, middle });
    }
  }
  if (labels.length) {
    const texture = (letter) => {
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 96;
      const g = c.getContext('2d');
      g.fillStyle = '#16171a';
      g.beginPath();
      g.arc(48, 48, 40, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.font = '700 54px "Instrument Sans", "Segoe UI", Arial, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(letter, 48, 52);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const made = {};
    for (const { letter, middle } of labels) {
      made[letter] = made[letter] || new THREE.SpriteMaterial({ map: texture(letter), depthTest: false, sizeAttenuation: false });
      const sprite = new THREE.Sprite(made[letter]);
      sprite.position.copy(middle);
      sprite.scale.setScalar(0.034);
      sprite.renderOrder = 10;
      world.add(sprite);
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
  controls.minDistance = 120;
  controls.maxDistance = 2600;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.rotateSpeed = 0.8;

  let queued = false;
  let gone = false; // la vue est fermée : un rendu resté en attente ne doit plus rien dessiner
  const render = () => {
    queued = false;
    if (gone) return;
    key.position.copy(camera.position).add(new THREE.Vector3(-300, 500, 100));
    fill.position.copy(camera.position).add(new THREE.Vector3(400, 100, -100));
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
        if (node.geometry) node.geometry.dispose();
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
