/* Rendu des boucles d'assemblage (directive ::assembly). Ce fichier ne sert qu'à fabriquer les images de
   assets/img/assembly : il n'est pas servi par le site. Il est ouvert par data/assemblies/render.mjs dans un navigateur
   sans fenêtre, qui appelle window.frame(id, t) pour chaque image.

   Mêmes fond, lumières et matières que les planches 3D du site (assets/js/scene.js) : pièce à poser en noir, pièces déjà
   là en gris, assemblage terminé en noir, visserie grise, rails clairs. */

import * as THREE from '/vendor/three/three.module.min.js';
import { GLTFLoader } from '/vendor/three/addons/GLTFLoader.js';
import { rebend, crankUnit, trainPieces, course } from '/js/scene.js';
import { CHAIN } from './chain-scene.js';
import { CUT } from './cut-scene.js';
import { BRAKE } from './brake-scene.js';
import { GLUE } from './glue-scene.js';
import { TRAIN } from './train-scene.js';
import { WALK } from './walk-scene.js';
import { LIFT } from './lift-glue-scene.js';
import { RAIL } from './rail-scene.js';
import { EXTENSION } from './extension-scene.js';
import { TAPE } from './tape-scene.js';
import { CATCH } from './catch-scene.js';
import { ENTER } from './enter-scene.js';
import { EXPAND } from './expand-scene.js';
import { PLUS } from './plus-scene.js';
import { CELL_IN } from './cell-scene.js';
import { ENERGY } from './energy-scene.js';
import { BANK } from './bank-scene.js';
import { TILT } from './tilt-scene.js';
import { LOOP } from './loop-scene.js';
import { ROLL_AXIS } from './roll-scene.js';
import { ORDER } from './order-scene.js';
import { LOOPING } from './looping-scene.js';
import { RIDE } from './ride-scene.js';
import { BRIDGE } from './bridge-scene.js';
import { SORT } from './sort-scene.js';
import { SCREW } from './screw-scene.js';
import { KITS } from './kits-scene.js';
import { JAM } from './jam-scene.js';
import { ASSEMBLE } from './assemble-scene.js';
import { TOOLS } from './tools-scene.js';
import { PACK } from './pack-scene.js';
import { GRIP } from './grip-scene.js';
import { SAG } from './sag-scene.js';
import { FIGURE } from './figure-scene.js';
import { SHAPE } from './shape-scene.js';
import { BUILD } from './build-scene.js';
import { JOIN } from './join-scene.js';
import { SNAP } from './snap-scene.js';
import { SPIKE } from './spike-scene.js';
import { CIRCUIT } from './circuit-scene.js';
import { FAULT } from './fault-scene.js';
import { OPEN } from './open-scene.js';
import { PLAN } from './plan-scene.js';
import { FOUNDERS } from './founders-scene.js';
import { PLACES, place } from './place-scene.js';

const INK = { fresh: 0x17181b, built: 0xa4a8b0, rail: 0xeef0f3, metal: 0x9a9da4, spine: 0x3d4047, chain: 0xd3d5da }; // assets/js/scene.js
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

function backdrop() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  const fill = g.createLinearGradient(0, 0, 160, 256);
  fill.addColorStop(0, '#f8f9fb');
  fill.addColorStop(0.45, '#dde1e9');
  fill.addColorStop(1, '#a9b1c4');
  g.fillStyle = fill;
  g.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const data = await (await fetch('/assemblies.json')).json();
const parts = await new Promise((resolve, reject) => new GLTFLoader().load(data.model, resolve, undefined, reject)).then((gltf) => {
  const byName = new Map();
  for (const node of gltf.scene.children) byName.set(node.userData.name || node.name, node);
  return byName;
});

/* ---------- Formes absentes du modèle ---------- */

function hexShape(across) {
  const r = across / Math.sqrt(3);
  const s = new THREE.Shape();
  for (let i = 0; i < 6; i++) s[i ? 'lineTo' : 'moveTo'](r * Math.cos((i * Math.PI) / 3), r * Math.sin((i * Math.PI) / 3));
  s.closePath();
  return s;
}
function hexPath(across) {
  const r = across / Math.sqrt(3);
  const s = new THREE.Path();
  for (let i = 0; i < 6; i++) s[i ? 'lineTo' : 'moveTo'](r * Math.cos((-i * Math.PI) / 3), r * Math.sin((-i * Math.PI) / 3));
  s.closePath();
  return s;
}
function ringPath(radius) {
  const p = new THREE.Path();
  p.absarc(0, 0, radius, 0, Math.PI * 2, true);
  return p;
}
/** Extrusion le long de +Y, de y0 à y1. */
function prism(shape, y0, y1, bevel = 0) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0 - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 32 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0 + bevel, 0);
  return g;
}
/** Vis à tête cylindrique à six pans creux : la tête au-dessus de y = 0, la tige vers -Y. */
function bolt(s) {
  const group = new THREE.Group();
  const disc = new THREE.Shape();
  disc.absarc(0, 0, s.head / 2, 0, Math.PI * 2, false);
  const top = new THREE.Shape();
  top.absarc(0, 0, s.head / 2, 0, Math.PI * 2, false);
  top.holes.push(hexPath(s.key));
  const split = s.height * 0.45;
  group.add(new THREE.Mesh(prism(disc, 0, split)));
  group.add(new THREE.Mesh(prism(top, split, s.height)));
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(s.thread / 2, s.thread / 2, s.length, 24));
  shank.position.y = -s.length / 2;
  group.add(shank);
  return group;
}
/** Écrou six pans : son épaisseur de y = 0 à y = -height. */
function nut(s) {
  const shape = hexShape(s.across);
  shape.holes.push(ringPath(s.thread / 2));
  return new THREE.Mesh(prism(shape, -s.height, 0));
}
/** Profilé creux le long de +Y, de 0 à length. Sans `slot` : un tube (spine). Avec `slot`, demi-angle en degrés : un C ouvert vers +X (rail). */
function profile(s) {
  const c = new THREE.Shape();
  if (s.slot) {
    const a = (s.slot * Math.PI) / 180;
    c.absarc(0, 0, s.radius, a, 2 * Math.PI - a, false);
    c.absarc(0, 0, s.bore, 2 * Math.PI - a, a, true);
    c.closePath();
  } else {
    c.absarc(0, 0, s.radius, 0, Math.PI * 2, false);
    c.holes.push(ringPath(s.bore));
  }
  return new THREE.Mesh(prism(c, 0, s.length));
}
const SHAPES = { bolt, nut, profile };

/** Creuse l'œil d'un joint : tout ce qui est devant le fond du logement, et le trou du boulon, n'est plus dessiné. */
function carve(material, p, unit = 1000) {
  const vec = (a) => `vec3(${a.map((x) => Number(x).toFixed(4)).join(', ')})`;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvLocal = position * ${unit.toFixed(1)};`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      vec3 pv = vLocal - ${vec(p.at)};
      float pa = dot(pv, ${vec(p.axis)});
      float pr = length(pv - pa * ${vec(p.axis)});
      if (pr < ${p.hole.toFixed(3)} || (pa > ${(p.floor - 0.2).toFixed(3)} && pr < ${(p.radius - 0.15).toFixed(3)})) discard;`);
  };
  material.customProgramCacheKey = () => JSON.stringify([p, unit]);
}
/** La bague de l'œil, son logement à six pans, le fond percé et le trou du boulon. Millimètres, axe du logement en +Y. */
function pocket(p) {
  const group = new THREE.Group();
  const bevel = 0.15, r = p.radius - bevel;
  const disc = (hole) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2, false); s.holes.push(hole); return s; };
  group.add(new THREE.Mesh(prism(disc(hexPath(p.across + 2 * bevel)), p.floor - 0.2, p.face, bevel)));
  group.add(new THREE.Mesh(prism(disc(ringPath(p.hole)), p.floor - 0.3, p.floor)));
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(p.hole, p.hole, p.floor - 0.1, 28, 1, true));
  tube.position.y = (p.floor - 0.1) / 2;
  group.add(tube);
  const y = new THREE.Vector3(...p.axis), x = new THREE.Vector3(...p.corner);
  group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  group.position.set(...p.at).multiplyScalar(0.001);
  group.scale.setScalar(0.001);
  return group;
}

/* ---------- Une scène par assemblage ---------- */

const smooth = (u) => { const x = Math.min(1, Math.max(0, u)); return x * x * x * (x * (x * 6 - 15) + 10); };

function build(def) {
  const scene = new THREE.Scene();
  scene.background = backdrop();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xa3a8b4, 1.7));
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  const fill = new THREE.DirectionalLight(0xffffff, 0.8);
  const reach = def.radius * 1.6;
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 6;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.15;
  Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 10, far: 1200 });
  key.shadow.camera.updateProjectionMatrix();
  scene.add(key, key.target, fill);
  if (def.floor !== null && def.floor !== undefined) {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.ShadowMaterial({ opacity: 0.2 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = def.floor;
    floor.receiveShadow = true;
    scene.add(floor);
  }
  const camera = new THREE.PerspectiveCamera(def.fov, def.size[0] / def.size[1], 5, 4000);
  camera.position.set(...def.camera);
  const target = new THREE.Vector3(...def.target);
  camera.lookAt(target);
  const eye = camera.position.clone().sub(target).setY(0).normalize();
  const left = new THREE.Vector3(eye.z, 0, -eye.x);
  key.target.position.copy(target);
  key.position.copy(target).addScaledVector(eye, 168).addScaledVector(left, 152).add(new THREE.Vector3(0, 420, 0));
  fill.position.copy(camera.position).addScaledVector(left, -200).add(new THREE.Vector3(0, 32, 0));

  const items = def.parts.map((line) => {
    let object;
    if (line.shape) object = SHAPES[line.shape.kind](line.shape);
    else {
      object = parts.get(line.model).clone(true);
      object.scale.set(1000, 1000 * (line.sy || 1), 1000);
    }
    const tone = line.tone || 'plastic';
    const material = new THREE.MeshStandardMaterial(
      tone === 'metal' ? { color: INK.metal, roughness: 0.4, metalness: 0.55 } : tone === 'rail' ? { color: INK.rail, roughness: 0.45, metalness: 0 } : { color: tone === 'spine' ? INK.spine : INK.fresh, roughness: 0.55, metalness: 0.05 }
    );
    material.shadowSide = THREE.DoubleSide;
    object.traverse((node) => {
      if (!node.isMesh) return;
      if (line.hide && line.hide.includes(node.material.name)) { node.visible = false; return; }
      node.material = material;
      node.castShadow = true;
      node.receiveShadow = false;
    });
    let lining = null;
    if (line.pocket) {
      lining = material.clone();
      lining.side = THREE.DoubleSide;
      carve(material, line.pocket);
      const eye = pocket(line.pocket);
      eye.traverse((node) => { if (node.isMesh) { node.material = lining; node.castShadow = true; } });
      object.add(eye);
    }
    const home = new THREE.Vector3(line.at[0], line.at[1], line.at[2]);
    const turn = new THREE.Quaternion(line.at[3], line.at[4], line.at[5], line.at[6]);
    object.position.copy(home);
    object.quaternion.copy(turn);
    scene.add(object);
    return { object, material, lining, tone, home, turn, move: null };
  });
  // Le calendrier : une pièce à la fois.
  let clock = def.timing.lead;
  for (const move of def.moves) {
    if (move.with) clock = move.t0 = def.moves[def.moves.indexOf(move) - 1].t0; // part en même temps que le geste d'avant
    else move.t0 = clock;
    clock = move.t0 + move.time;
    move.t1 = clock;
    for (const i of move.parts) items[i].move = move;
  }
  const done = clock;
  const total = done + def.timing.hold;
  const fresh = new THREE.Color(INK.fresh), built = new THREE.Color(INK.built);
  const spinAxis = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();

  const pose = (t) => {
    for (const item of items) {
      const m = item.move;
      let ink = t >= done ? smooth((t - done) / 0.3) : 0; // terminé : tout passe au noir
      if (m) {
        const u = (t - m.t0) / (m.t1 - m.t0);
        const from = new THREE.Vector3(...m.from);
        const D = from.length();
        let d;
        if (m.screw) {
          const a = 0.5;
          d = u < a ? D - (D - m.screw) * smooth(u / a) : m.screw * (1 - smooth((u - a) / (1 - a)));
        } else d = D * (1 - smooth(u));
        item.object.position.copy(item.home).addScaledVector(from, D ? d / D : 0);
        item.object.quaternion.copy(item.turn);
        if (m.screw && d < m.screw) item.object.quaternion.multiply(q.setFromAxisAngle(spinAxis, (-(m.screw - d) / m.pitch) * Math.PI * 2));
        // La pièce en cours de pose est noire, comme sur les planches du manuel.
        ink = Math.max(ink, Math.min(smooth((t - m.t0 + 0.25) / 0.25), 1 - smooth((t - m.t1 - 0.1) / 0.25)));
      }
      if (item.tone === 'plastic') item.material.color.copy(built).lerp(fresh, ink);
      if (item.lining) item.lining.color.copy(item.material.color);
    }
  };
  return { scene, camera, pose, total, done };
}

const made = new Map();
const logo = new Image();
logo.src = '/img/logo.svg';
await logo.decode();
const kit = { INK, parts, backdrop, rebend, crankUnit, course, logo, lite: await (await fetch('/scenes/lite.json')).json(), starter: await (await fetch('/scenes/starter.json')).json(), legacy: await (await fetch('/scenes/legacy.json')).json(), expansions: await (await fetch('/scenes/expansions.json')).json(), plus: await (await fetch('/scenes/legacy-plus.json')).json(), moves: await (await fetch('/scenes/legacy-plus-moves.json')).json(), spike: await (await fetch('/scenes/spike.json')).json(), starterBrake: await (await fetch('/scenes/starter-brake.json')).json(), starterMoves: await (await fetch('/scenes/starter-brake-moves.json')).json() }; // ce que chain-scene.js et cut-scene.js prennent ici
const JOINT = data.assemblies['joint-aa'].parts, fastener = (kind) => JOINT.find((p) => p.shape && p.shape.kind === kind).shape;
kit.eye = { carve, pocket, pocketA: JOINT.find((p) => p.pocket).pocket, bolt: () => bolt(fastener('bolt')), nut: () => nut(fastener('nut')) }; // le boulon M3 et son logement, pour tilt-scene.js
kit.train = await trainPieces(kit.legacy.train, THREE);
const OWN = { ...FOUNDERS, ...FAULT, ...SNAP, ...OPEN, ...CHAIN, ...CUT, ...BRAKE, ...GLUE, ...TRAIN, ...WALK, ...SCREW, ...KITS, ...JAM, ...ASSEMBLE, ...TOOLS, ...LIFT, ...RAIL, ...TAPE, ...CATCH, ...ENTER, ...EXPAND, ...EXTENSION, ...PLUS, ...CELL_IN, ...ENERGY, ...BANK, ...TILT, ...LOOP, ...ROLL_AXIS, ...ORDER, ...LOOPING, ...RIDE, ...BRIDGE, ...SORT, ...PACK, ...GRIP, ...SAG, ...FIGURE, ...SHAPE, ...BUILD, ...JOIN, ...SPIKE, ...CIRCUIT, ...PLAN };
const get = (id) => {
  if (!made.has(id)) made.set(id, OWN[id] ? OWN[id](kit) : PLACES[id] ? place(kit, data.assemblies[id], PLACES[id], shapeOf) : build(data.assemblies[id]));
  return made.get(id);
};
/** Une pièce de visserie ou un profilé, hors du modèle. */
const shapeOf = (shape, material) => { const o = SHAPES[shape.kind](shape); o.traverse((n) => { if (n.isMesh) { n.material = material; n.castShadow = true; } }); return o; };
const sizeOf = (id) => (OWN[id] ? [1680, 1050] : data.assemblies[id].size);
window.info = (id) => ({ total: get(id).total, done: get(id).done, size: sizeOf(id), fps: get(id).fps, loop: !!get(id).loop, more: get(id).info });
const sum = document.createElement('canvas'); // plusieurs instants dans une même image : le flou du mouvement
/** Dessine l'image de l'instant `t` (secondes) ; `t` < 0 : l'assemblage terminé. `view` : [azimut, hauteur, recul], pour le contrôle. */
window.frame = (id, t, width, view = null) => {
  const def = data.assemblies[id];
  const s = get(id);
  const size = sizeOf(id);
  renderer.setSize(width, Math.round((width * size[1]) / size[0]), true);
  if (s.blur && t >= 0) {
    sum.width = canvas.width;
    sum.height = canvas.height;
    const g = sum.getContext('2d');
    for (let i = 0; i < s.blur; i++) {
      s.pose(t + (i / s.blur) * ((s.shutter || 0.45) / s.fps));
      renderer.render(s.scene, s.camera);
      g.globalAlpha = 1 / (i + 1);
      g.drawImage(canvas, 0, 0);
    }
    return sum.toDataURL('image/png');
  }
  s.pose(t < 0 ? s.total : t);
  let cam = s.camera;
  if (view) {
    const target = new THREE.Vector3(...def.target), dist = s.camera.position.distanceTo(target) * (view[2] || 1);
    const az = (view[0] * Math.PI) / 180, el = (view[1] * Math.PI) / 180;
    cam = s.camera.clone();
    cam.position.set(target.x + dist * Math.cos(el) * Math.sin(az), target.y + dist * Math.sin(el), target.z + dist * Math.cos(el) * Math.cos(az));
    cam.lookAt(target);
  }
  renderer.render(s.scene, cam);
  return canvas.toDataURL('image/png');
};
/** La vue 3D d'une boucle, en JSON, ou rien si elle n'en a pas. */
window.dump = (id) => (get(id).three ? JSON.stringify(get(id).three()) : null);
window.ready = Object.keys(data.assemblies).concat(Object.keys(OWN));
