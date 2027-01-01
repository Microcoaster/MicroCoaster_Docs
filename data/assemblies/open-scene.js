/* Les animations d'ouverture (directive ::assembly, en tête d'une page) :
     chain-pull   « Monter et poser la chaîne » : le train est pris par la chaîne et monte le lift, vu de l'avant
     loop-ride    « Construire un looping » : le looping du circuit complet, vu de près ; le train y entre et en sort par le bord du cadre
   Pièces et places : data/scenes/legacy.json. Cotes en millimètres. */

import { circuit } from './circuit-scene.js';
import { grab } from './catch-scene.js';

const LOOP = { eye: [0.42, 0.5, -1], at: [715, 92, 15], far: 1120, from: 5.45, to: 8.75, slow: 1.9, sway: 0 };

export const OPEN = { 'chain-pull': (kit) => grab(kit, true), 'loop-ride': (kit) => circuit(kit, LOOP) };
