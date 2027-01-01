/* La boucle de l'accu du lift (directive ::assembly) :
     cell-in         le capot glisse vers le haut, l'accu 18650 entre dans son logement, le capot redescend
   Sens de l'accu, donné par MicroCoaster : le - du côté où la voie monte (l'anneau), le + du côté où le train arrive (le disque), donc -1 passé à `cell`.
   Le logement et le capot, absents du modèle du bloc, sont dessinés d'après la photo de la boutique. Cotes en millimètres, repère du bloc. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { trim, unitDetail } from './unit-detail.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u));
const smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };

const A = -15.5, B = 53.5, LOW = 3.2, ROOF = 26.9, DEEP = -4.5; // l'ouverture dans le flanc
const ROLL = 0.55;
const CELL = V((A + B) / 2, 13.4, 5.6);

function cell(kit, plus) {
  const { scene, camera, look, paint } = stage(kit, { fov: 15 }, V(), 0, { models: /^$/, shade: 190 });
  const unit = kit.parts.get('lift-unit').clone(true);
  unit.position.set(0, 0, 0);
  unit.scale.setScalar(1000);
  scene.add(unit);
  unit.updateMatrixWorld(true);
  const cut = paint.built.clone();
  cut.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (vAt.x > ${A.toFixed(1)} && vAt.x < ${B.toFixed(1)} && vAt.y > ${LOW.toFixed(1)} && vAt.y < ${ROOF.toFixed(1)} && vAt.z > 2.0) discard;`);
  };
  unit.traverse((n) => {
    if (!n.isMesh) return;
    const metal = /metal/i.test(n.material.name);
    n.material = metal ? paint.metal : cut;
    n.castShadow = n.receiveShadow = true;
    if (!metal) trim(THREE, n);
  });
  const std = (color, roughness, metalness = 0.05) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  for (const n of ['knob', 'switch']) { const o = unit.getObjectByName(n); if (o) o.visible = false; }
  scene.add(unitDetail(THREE, { ink: paint.built, smooth: paint.built, steel: paint.metal, brass: std(0xb08d4a, 0.4, 0.4), dark: std(0x1b1c20, 0.7), seam: std(0x6d717a, 0.6), logo: kit.logo }).group);
  // Le logement : fond, plancher, plafond et deux bouts.
  const wall = std(0x6f737c, 0.7), box = (x, y, z, w, h, d, material = wall) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  const mid = (A + B) / 2, long = B - A;
  box(mid, (LOW + ROOF) / 2, DEEP - 0.5, long + 2, ROOF - LOW, 1);
  box(mid, LOW - 0.5, 6, long, 1, 21.4);
  box(mid, ROOF + 0.35, 4, long, 0.7, 17);
  for (const [x, s] of [[A, -1], [B, 1]]) {
    const side = new THREE.Shape([[DEEP, LOW], [17.2, LOW], [17.2, 8.6], [16.7, 9], [16.7, 20.5], [12.6, ROOF], [DEEP, ROOF]].map((p) => new THREE.Vector2(...p)));
    const o = new THREE.Mesh(new THREE.ExtrudeGeometry(side, { depth: 1, bevelEnabled: false }), wall);
    o.rotation.y = -Math.PI / 2;
    o.position.x = s < 0 ? x : x + 1;
    o.receiveShadow = o.castShadow = true;
    scene.add(o);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.8, 32), paint.metal);
    plate.rotation.z = Math.PI / 2;
    plate.position.set(x - s * 0.4, CELL.y, CELL.z);
    scene.add(plate);
  }
  // L'accu : 18 sur 65 mm, gaine unie, le + et le − imprimés, l'anneau du côté du +.
  const accu = new THREE.Group(), print = document.createElement('canvas');
  print.width = 2048; print.height = 1024;
  const g = print.getContext('2d');
  g.fillStyle = '#17181c'; g.fillRect(0, 0, 2048, 1024);
  g.strokeStyle = g.fillStyle = '#e9b43c';
  if (plus) g.fillRect(2048 * (plus > 0 ? 0.87 : 0.13) - 6, 0, 12, 1024);
  g.lineWidth = 13;
  for (const v of [0, 512]) {
    if (plus) for (const [x, sign] of [[2048 * (plus > 0 ? 0.93 : 0.07), 1], [2048 * (plus > 0 ? 0.07 : 0.93), 0]]) { g.beginPath(); g.arc(x, v + 256, 52, 0, 7); g.stroke(); g.fillRect(x - 27, v + 250, 54, 13); if (sign) g.fillRect(x - 6.5, v + 229, 13, 54); }
    g.font = '600 120px Montserrat, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('18650', 1024, v + 258);
  }
  const map = new THREE.CanvasTexture(print);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const R = 9, L = 65, skin = new THREE.CylinderGeometry(R, R, L - 2, 72, 1, true), uv = skin.attributes.uv; // la longueur de l'image suit l'axe
  for (let i = 0; i < uv.count; i++) plus >= 0 ? uv.setXY(i, uv.getY(i), 1 - uv.getX(i)) : uv.setXY(i, 1 - uv.getY(i), uv.getX(i));
  const add = (geometry, material, y) => { const o = new THREE.Mesh(geometry, material); o.position.y = y; o.castShadow = o.receiveShadow = true; accu.add(o); return o; };
  add(skin, new THREE.MeshStandardMaterial({ map, roughness: 0.32 }), 0);
  const dark = std(0x17181c, 0.4);
  add(new THREE.CylinderGeometry(R, R, 0.01, 72), dark, L / 2 - 1);
  add(new THREE.CylinderGeometry(8.2, 8.2, 0.5, 48), paint.metal, -L / 2 + 0.9);
  add(new THREE.CylinderGeometry(R, R, 0.01, 72), dark, -L / 2 + 1);
  if (plus) add(new THREE.CylinderGeometry(4, 4.3, 1.3, 40), paint.metal, L / 2 - 0.5); // le téton du +
  else add(new THREE.CylinderGeometry(8.2, 8.2, 0.5, 48), paint.metal, L / 2 - 0.9);
  const body = new THREE.Group();
  accu.rotation.z = plus >= 0 ? -Math.PI / 2 : Math.PI / 2;
  const roll = new THREE.Group(); // le marquage face à la caméra
  roll.add(accu);
  roll.rotation.x = ROLL;
  body.add(roll);
  scene.add(body);
  // Le capot : le profil du flanc, d'un seul tenant.
  const lid = new THREE.Group(), fresh = paint.fresh.clone();
  const skinOf = [[17.5, LOW + 0.1], [17.5, 8.4], [17, 9], [17, 20.5], [12.7, 27.5], [10.4, 27.5], [15.2, 19.9], [15.2, LOW + 0.1]];
  const panel = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(skinOf.map((p) => new THREE.Vector2(...p))), { depth: long - 0.6, bevelEnabled: false }), fresh);
  panel.rotation.y = -Math.PI / 2;
  panel.position.x = B - 0.3;
  panel.castShadow = panel.receiveShadow = true;
  lid.add(panel);
  scene.add(lid);
  const black = new THREE.Color(kit.INK.fresh), grey = new THREE.Color(kit.INK.built);
  const X = { off: 0.7, laid: 3.1, come: 3.3, tilt: 5.0, seat: 6.2, lift: 6.8, shut: 9.2, total: 11.2 };
  const RISE = 30, SLIDE = 1.1; // la course du capot, et le temps qu'il met à la parcourir
  const pose = (t) => {
    // Le capot glisse droit vers le haut dans ses rainures. Dégagé, il passe devant et se couche, face visible vers le haut. Au retour, l'inverse.
    const up = smooth((t - X.off) / SLIDE) - smooth((t - X.shut + SLIDE) / SLIDE), away = smooth((t - X.off - SLIDE) / (X.laid - X.off - SLIDE)) - smooth((t - X.lift) / (X.shut - SLIDE - X.lift));
    lid.rotation.set((-Math.PI / 2) * away, 0, 0);
    lid.position.set(6 * away, RISE * up * (1 - away) - 10.35 * away + 12 * Math.sin(Math.PI * away), 80 * away);
    fresh.color.copy(grey).lerp(black, smooth((t - 0.3) / 0.4) * (1 - smooth((t - X.shut - 0.2) / 0.5)));
    // L'accu arrive de biais, un bout d'abord contre son contact, puis l'autre bout se couche.
    const come = smooth((t - X.come) / (X.tilt - X.come)), seat = smooth((t - X.tilt) / (X.seat - X.tilt)), swing = 0.42 * (1 - seat);
    body.visible = t > X.come - 0.02;
    const pivot = V(CELL.x + L / 2, CELL.y, CELL.z);
    body.position.copy(pivot).add(V(-(L / 2) * Math.cos(swing) - 2.6 * (1 - seat), 0, (L / 2) * Math.sin(swing) + 6.5 * (1 - seat))).add(V(-20, 26, 95).multiplyScalar(1 - come)).add(V(0, 30 * Math.sin(Math.PI * come), 0));
    body.rotation.set(0, swing, 0);
    const at = V(-7, 21, 14);
    look(at.clone().addScaledVector(V(-0.42, 0.62, 1).normalize(), 490), at);
  };
  return { scene, camera, pose, total: X.total, done: X.shut, blur: 10, fps: 20 };
}

export const CELL_IN = { 'cell-in': (kit) => cell(kit, -1) };
