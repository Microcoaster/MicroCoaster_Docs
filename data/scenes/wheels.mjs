/* Redessine les roues du train dans assets/models/train-pieces.bin : pleines, avec un pivot en cône de chaque côté, qui
   tourne dans un creux du porte-roues. La grande fait 6 mm, les petites 5 mm. Retire les axes et la bague des grandes
   roues, qui n'existent pas. Format du fichier : en-tête de assets/js/train3d.js. Axe de la roue : z. Millimètres.
   Usage : node data/scenes/wheels.mjs   (réécrire deux fois donne le même fichier) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../assets/models/train-pieces.bin');
// rayon, et longueur du cône : sa pointe s'arrête dans l'épaisseur du porte-roues, sans en ressortir
const WHEELS = { roue_porteuse: [3, 1.03], roue_laterale: [2.5, 1.27], roue_dessous: [2.5, 1.27] };
const GONE = ['axe_porteuse', 'axe_lateral', 'axe_dessous', 'bague_porteuse'];
const FACE = 1.25, BEVEL = 0.12, CONE = { r: 0.96, tip: 0.05 };

/** Le profil, du bout d'un cône à l'autre, tourné autour de z. Chaque segment a ses propres sommets : arêtes vives. */
function wheel([R, length], turns) {
  const half = [[0, FACE + length], [CONE.tip, FACE + length - 0.02], [CONE.r, FACE], [R - BEVEL, FACE], [R, FACE - BEVEL]];
  const run = [...half, ...half.slice().reverse().map(([r, z]) => [r, -z])];
  const P = [], N = [], U = [], I = [];
  for (let s = 0; s < run.length - 1; s++) {
    const [[r0, z0], [r1, z1]] = [run[s], run[s + 1]], l = Math.hypot(r1 - r0, z1 - z0), nr = (z0 - z1) / l, nz = (r1 - r0) / l, k = P.length / 3;
    const flat = Math.abs(nz) > 0.99; // la joue de la roue : plus mate que la bande de roulement et que le cône
    for (let i = 0; i <= turns; i++) {
      const a = (2 * Math.PI * i) / turns, c = Math.cos(a), d = Math.sin(a);
      for (const [r, z] of [[r0, z0], [r1, z1]]) { P.push(r * c, r * d, z); N.push(nr * c, nr * d, nz); U.push(flat ? 0.3 : 0, 0); }
      if (i < turns) { const q = k + 2 * i; if (r0 > 0) I.push(q, q + 1, q + 2); if (r1 > 0) I.push(q + 1, q + 3, q + 2); }
    }
  }
  return { P, N, U, I };
}

const b = fs.readFileSync(file), n = b.readUInt32LE(8), start = 12 + n;
const index = JSON.parse(b.subarray(12, start).toString('utf8'));
const chunks = [];
let size = 0;
const put = (bytes) => { const at = size, pad = (4 - (bytes.length % 4)) % 4; chunks.push(Buffer.from(bytes), Buffer.alloc(pad)); size += bytes.length + pad; return at; };
const raw = (typed) => Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength);
const shared = new Map(); // un bloc cité deux fois n'est écrit qu'une fois
const keep = (at, length) => { const k = `${at} ${length}`; if (!shared.has(k)) shared.set(k, put(b.subarray(start + at, start + at + length))); return shared.get(k); };
for (const [detail, pieces] of Object.entries(index.niveaux)) {
  for (const key of GONE) delete pieces[key];
  for (const [key, d] of Object.entries(pieces)) {
    if (!WHEELS[key]) {
      Object.assign(d, { p: keep(d.p, 6 * d.n), N: keep(d.N, 3 * d.n), U: keep(d.U, 2 * d.n), ix: keep(d.ix, d.t * (d.gros ? 4 : 2)) });
      continue;
    }
    const w = wheel(WHEELS[key], detail === 'moyen' ? 72 : 32), [R, length] = WHEELS[key], Z = FACE + length, box = [-R, -R, -Z, R, R, Z];
    pieces[key] = {
      ...d, boite: box, n: w.P.length / 3, t: w.I.length, gros: d.gros === undefined ? undefined : typeof d.gros === 'number' ? 0 : false,
      p: put(raw(Uint16Array.from(w.P, (v, i) => Math.round(((v - box[i % 3]) / (box[(i % 3) + 3] - box[i % 3])) * 65535)))),
      N: put(raw(Int8Array.from(w.N, (v) => Math.round(v * 127)))),
      U: put(raw(Uint8Array.from(w.U, (v) => Math.round(v * 255)))),
      ix: put(raw(Uint16Array.from(w.I))),
    };
  }
}
let json = Buffer.from(JSON.stringify(index));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const head = Buffer.from(b.subarray(0, 12));
head.writeUInt32LE(json.length, 8);
fs.writeFileSync(file, Buffer.concat([head, json, ...chunks]));
console.log(`roues : ${Object.keys(WHEELS).map((k) => `${k} ${index.niveaux.moyen[k].t / 3} triangles`).join(', ')} ; fichier ${(12 + json.length + size) / 1000 | 0} Ko`);
