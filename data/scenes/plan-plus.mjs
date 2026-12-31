/* Les cotes et les numéros du plan du Legacy Plus, placés sur l'image plus-plan (même caméra : data/assemblies/plus-view.mjs).
   node data/scenes/plan-plus.mjs   (après build-plus.mjs) -> data/plans/legacy-plus.json, en points d'une image de 1680 x 1050.
   L'image : SHOT_WIDTH=3360 node data/assemblies/render.mjs --shots <dossier> plus-plan 0, réduite à 1680 points (WebP). */
import fs from 'node:fs';
import * as THREE from '../../assets/vendor/three/three.module.min.js';
import { VIEW } from '../assemblies/plus-view.mjs';

const camera = new THREE.PerspectiveCamera(VIEW.fov, 1680 / 1050, 5, 5000);
camera.position.set(...VIEW.from);
camera.lookAt(...VIEW.target);
camera.updateMatrixWorld();
const at = (x, y, z) => { const p = new THREE.Vector3(x, y, z).project(camera); return [Math.round((p.x + 1) * 840), Math.round((1 - p.y) * 525)]; };

/* Encombrement, mesuré sur les pièces et la voie. */
const SIZE = { length: 1690, depth: 598, height: 463 }, WEST = 1398, EAST = -292, NORTH = 108, SOUTH = -490;
/* Un repère : le point désigné sur le support, puis le décalage de la pastille sur l'image. */
const MARKS = [
  [1, [270.6, 120, 40], [70, -118]], [2, [361, 165, 40], [-80, 34]], [3, [585, 250, 0], [92, -44]], [4, [791, 25, 0], [40, 84]],
  [5, [970.6, 60, -40], [-10, 92]], [6, [946, 24, 52.7], [-26, -92]], [7, [783.8, 90, 66.9], [0, -92]],
];
const front = SOUTH - 55, side = WEST + 45;
const out = {
  size: SIZE,
  marks: MARKS.map(([n, p, [dx, dy]]) => { const from = at(...p); return { n, from, to: [from[0] + dx, from[1] + dy] }; }),
  length: [at(WEST, 0, front), at(EAST, 0, front)],
  depth: [at(side, 0, NORTH), at(side, 0, SOUTH)],
};
fs.writeFileSync(new URL('../plans/legacy-plus.json', import.meta.url), JSON.stringify(out) + '\n');
console.log(JSON.stringify(out));
