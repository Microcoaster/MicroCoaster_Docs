/* L'emballage du kit, dessiné d'après le vrai : les sachets en papier kraft à fenêtre (pouch), la boîte en carton imprimée (carton),
   l'étui du train (sleeve) et le livret (booklet). Cotes en millimètres. Pour pack-scene.js. */

import * as THREE from '/vendor/three/three.module.min.js';
import { stage } from './cut-scene.js';
import { dressed } from './ride-scene.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const sheetOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const texture = (canvas, colour = true) => { const t = new THREE.CanvasTexture(canvas); if (colour) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };

/** Le papier kraft : un brun, des fibres claires et sombres, quelques éclats. */
function kraft(x, w, h, seed, tone, dense = 1, cloud = 14) {
  const roll = dice(seed);
  x.fillStyle = `rgb(${tone})`; x.fillRect(0, 0, w, h);
  for (let i = 0; i < cloud; i++) { const px = roll() * w, py = roll() * h, r = (0.2 + roll() * 0.3) * w, g = x.createRadialGradient(px, py, 0, px, py, r), dark = roll() < 0.5; g.addColorStop(0, dark ? 'rgba(96,62,26,0.07)' : 'rgba(255,232,196,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  const n = (w * h * dense) / 170;
  for (let i = 0; i < n; i++) {
    const a = (roll() - 0.5) * 1.3, l = 5 + roll() * 22, px = roll() * w, py = roll() * h, bend = (roll() - 0.5) * 6;
    x.strokeStyle = roll() < 0.52 ? `rgba(104,68,30,${0.05 + roll() * 0.12})` : `rgba(255,236,204,${0.05 + roll() * 0.13})`; x.lineWidth = 0.7 + roll() * 1.1;
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + (l / 2) * Math.cos(a) + bend, py + (l / 2) * Math.sin(a) + bend, px + l * Math.cos(a), py + l * Math.sin(a)); x.stroke();
  }
  for (let i = 0; i < n / 60; i++) { x.fillStyle = `rgba(74,44,16,${0.15 + roll() * 0.25})`; x.fillRect(roll() * w, roll() * h, 1 + roll() * 2.4, 1 + roll() * 1.4); }
}

/* ---------- Le sachet ---------- */

export const BAG = { w: 140, h: 206, deep: 28 };
/** La demi-épaisseur d'un sachet rempli, du fond (v = 0) au zip (v = 1). */
export const bulge = (v) => BAG.deep * Math.max(0, 1 - Math.max(0, v) ** 3) ** 0.8;
const TW = 1200, TH = 1820, COLS = 48, ROWS = 60, WINDOW = [190, 400, 820, 1150, 90]; // la fenêtre, en points de la texture
const contour = (x) => { // le bord : coins du haut arrondis, deux encoches pour déchirer
  const r = 46, y = 92;
  x.beginPath(); x.moveTo(r, 0); x.lineTo(TW - r, 0); x.quadraticCurveTo(TW, 0, TW, r); x.lineTo(TW, y - 13); x.lineTo(TW - 24, y); x.lineTo(TW, y + 13); x.lineTo(TW, TH); x.lineTo(0, TH); x.lineTo(0, y + 13); x.lineTo(24, y); x.lineTo(0, y - 13); x.lineTo(0, r); x.quadraticCurveTo(0, 0, r, 0); x.closePath();
};
/** Les images d'une face : la couleur, et le relief (fibres, soudures gaufrées, double zip, pli du fond, froissures). */
function face(window, seed) {
  const [c, x] = sheetOf(TW, TH), [b, y] = sheetOf(TW, TH), roll = dice(seed + 3);
  x.save(); contour(x); x.clip(); kraft(x, TW, TH, seed, [199, 160, 110]);
  y.fillStyle = '#808080'; y.fillRect(0, 0, TW, TH);
  for (let i = 0; i < 9000; i++) { const s = roll() < 0.5 ? 0 : 255; y.fillStyle = `rgba(${s},${s},${s},0.05)`; y.fillRect(roll() * TW, roll() * TH, 2 + roll() * 9, 1.4); }
  for (let i = 0; i < 16; i++) { // les froissures, surtout vers les bords
    const side = roll() < 0.5 ? roll() * 0.3 : 1 - roll() * 0.3, px = side * TW, py = (0.1 + 0.85 * roll()) * TH, l = 90 + roll() * 260, a = (roll() - 0.5) * 1.6 + (roll() < 0.4 ? 1.5 : 0);
    const go = (q, shift) => { q.beginPath(); q.moveTo(px + shift, py + shift); q.quadraticCurveTo(px + l * 0.5 * Math.cos(a) + 18 * roll(), py + l * 0.5 * Math.sin(a) + 18 * roll(), px + l * Math.cos(a) + shift, py + l * Math.sin(a) + shift); q.stroke(); };
    x.lineWidth = 3; x.strokeStyle = 'rgba(88,54,20,0.13)'; go(x, 0); x.strokeStyle = 'rgba(255,240,214,0.16)'; go(x, 3);
    y.lineWidth = 7; y.strokeStyle = 'rgba(0,0,0,0.35)'; go(y, 0); y.strokeStyle = 'rgba(255,255,255,0.35)'; go(y, 6);
  }
  const seam = (sx, sy, w, h) => { // une soudure à chaud : le papier tassé, un gaufrage en biais
    x.fillStyle = 'rgba(78,48,18,0.13)'; x.fillRect(sx, sy, w, h);
    for (const q of [x, y]) { q.save(); q.beginPath(); q.rect(sx, sy, w, h); q.clip(); q.lineWidth = 3; q.strokeStyle = q === x ? 'rgba(66,38,12,0.15)' : 'rgba(0,0,0,0.5)'; for (let i = -h; i < w + h; i += 11) { q.beginPath(); q.moveTo(sx + i, sy); q.lineTo(sx + i - Math.min(h, w), sy + Math.min(h, w)); q.stroke(); } if (h > w) for (let i = 0; i < h; i += 11) { q.beginPath(); q.moveTo(sx, sy + i); q.lineTo(sx + w, sy + i - w); q.stroke(); } q.restore(); }
  };
  seam(0, 150, 42, TH - 150); seam(TW - 42, 150, 42, TH - 150);
  for (const yy of [196, 222]) { // le zip : deux nervures
    const ridge = (q, top, low) => { q.fillStyle = top; q.fillRect(20, yy, TW - 40, 7); q.fillStyle = low; q.fillRect(20, yy + 7, TW - 40, 7); };
    ridge(x, 'rgba(255,240,214,0.55)', 'rgba(70,40,14,0.5)'); ridge(y, '#ffffff', '#000000');
  }
  x.fillStyle = 'rgba(78,48,18,0.10)'; x.fillRect(0, 186, TW, 60);
  for (const [q, col, up] of [[x, 'rgba(70,40,14,0.34)', 0], [x, 'rgba(255,240,214,0.3)', 7], [y, '#202020', 0], [y, '#e8e8e8', 7]]) { q.strokeStyle = col; q.lineWidth = 6; q.beginPath(); q.moveTo(42, TH - 20 + up); q.quadraticCurveTo(TW / 2, TH - 230 + up, TW - 42, TH - 20 + up); q.stroke(); } // le soufflet du fond
  if (window) {
    const [wx, wy, ww, wh, r] = WINDOW;
    for (const [q, col, grow] of [[x, 'rgba(70,40,14,0.38)', 9], [x, 'rgba(255,240,214,0.4)', 3], [y, '#101010', 12]]) { q.strokeStyle = col; q.lineWidth = 7; q.beginPath(); q.roundRect(wx - grow, wy - grow, ww + 2 * grow, wh + 2 * grow, r + grow); q.stroke(); }
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.beginPath(); x.roundRect(wx, wy, ww, wh, r); x.fill();
  }
  x.restore();
  return { map: texture(c), bumpMap: texture(b, false) };
}
/** Le film de la fenêtre : presque rien, sauf les reflets qui suivent ses plis. */
function gloss(seed) {
  const [c, x] = sheetOf(TW / 2, TH / 2), roll = dice(seed), [wx, wy, ww, wh, r] = WINDOW.map((v) => v / 2);
  x.beginPath(); x.roundRect(wx - 3, wy - 3, ww + 6, wh + 6, r); x.clip();
  x.fillStyle = 'rgba(255,255,255,0.05)'; x.fillRect(0, 0, c.width, c.height);
  const band = (at, wide, slant, a) => { const g = x.createLinearGradient(at, 0, at + wide, wide * 0.25); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.35, `rgba(255,255,255,${a})`); g.addColorStop(0.6, `rgba(255,255,255,${a * 0.5})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.save(); x.transform(1, 0, slant, 1, 0, 0); x.fillRect(-900, 0, 2400, c.height); x.restore(); };
  band(wx + 40 + roll() * 60, 90, -0.32, 0.42); band(wx + 190 + roll() * 60, 34, -0.32, 0.3);
  x.lineCap = 'round';
  for (let i = 0; i < 9; i++) { const px = wx + roll() * ww, py = wy + roll() * wh, l = 30 + roll() * 110, a = 0.8 + roll() * 1.3; x.lineWidth = 1 + roll() * 2.4; x.strokeStyle = `rgba(255,255,255,${0.2 + roll() * 0.35})`; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + l * 0.4 * Math.cos(a) + 12 * roll(), py + l * 0.5 * Math.sin(a), px + l * Math.cos(a), py + l * Math.sin(a)); x.stroke(); }
  return texture(c);
}

/** Un sachet debout, le bas au sol, la fenêtre vers +z. `shape(open)` : de 0, zip fermé, à 1. */
export function pouch(seed) {
  const group = new THREE.Group(), roll = dice(seed), folds = Array.from({ length: 6 }, () => [1 + roll() * 4, 1.5 + roll() * 5, roll() * 6.3]), { w: W, h: H, deep: DEEP } = BAG;
  const sheet = (material, sign, shift = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H, COLS, ROWS), material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m); return { m, sign, shift }; };
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.86, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, ...o });
  const film = sheet(new THREE.MeshBasicMaterial({ map: gloss(seed + 1), transparent: true, side: THREE.DoubleSide, depthWrite: false }), 1, -0.4);
  film.m.castShadow = film.m.receiveShadow = false;
  const sheets = [sheet(std({ ...face(true, seed), bumpScale: 1.1, alphaTest: 0.5 }), 1), sheet(std({ ...face(false, seed + 7), bumpScale: 1.1, alphaTest: 0.5 }), -1), film];
  const base = new THREE.Mesh(new THREE.CircleGeometry(1, 48), std({ color: 0xb08755 })); base.rotation.x = -Math.PI / 2; base.scale.set((W / 2) * 0.93, DEEP, 1); base.position.y = 0.6; group.add(base);
  group.shape = (open) => {
    for (const { m, sign, shift } of sheets) {
      const p = m.geometry.attributes.position;
      for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
        const u = (i / COLS) * 2 - 1, v = 1 - j / ROWS, w = Math.abs(u) / 0.93, round = w < 1 ? Math.sqrt(1 - w * w) : 0, full = bulge(v) + 15 * open * v ** 3 + 0.35;
        let crease = 0; for (const [a, b, c] of folds) crease += Math.sin(a * u * 3 + b * v * 4 + c);
        p.setXYZ(j * (COLS + 1) + i, (u * W * (1 - 0.05 * open * v ** 3)) / 2, v * H, sign * (full * round + shift + 0.45 * crease * round * Math.min(1, 1.6 * v) * (1 - 0.6 * v)));
      }
      p.needsUpdate = true;
      m.geometry.computeVertexNormals();
    }
  };
  return group;
}

/* ---------- Le dessin au trait du couvercle ---------- */

const LOOK = [5.32, 0.68]; // l'angle du dessin de la vraie boîte : le grand virage en bas à gauche, le lift au milieu, la boucle haute à droite
/** Le Legacy Kit entier, au trait, tiré de son modèle 3D : chaque pièce vue de trois quarts, seuls les contours et les arêtes restent.
    `az`, `el` : d'où on regarde. Rend `draw(x, box, ink, fill)`, qui pose le dessin dans le cadre `box` ; les rails sont pleins, comme sur la vraie boîte. */
const drawn = new Map();
export function kitArt(kit, az = LOOK[0], el = LOOK[1], wide = 5000) {
  const key = `${az} ${el}`; if (drawn.has(key)) return drawn.get(key);
  const set = stage(kit, { fov: 15 }, V(0, 0, 0), 1e9, { models: /^(?!chain|spine|rail$)/ }), { scene } = set;
  dressed(kit, set, kit.legacy);
  scene.background = null; scene.updateMatrixWorld(true);
  const line = (solid) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { solid: { value: solid } }, vertexShader: '#include <common>\nvarying vec3 vN; varying float vD; void main() {\n#include <beginnormal_vertex>\n#include <defaultnormal_vertex>\n#include <begin_vertex>\n#include <project_vertex>\nvN = transformedNormal; vD = -mvPosition.z; }', fragmentShader: 'uniform float solid; varying vec3 vN; varying float vD; void main() { vec3 n = normalize(vN); if (n.z < 0.0) n = -n; gl_FragColor = vec4(n * (solid > 0.5 ? 2.0 : 1.0), vD); }' });
  const outline = line(0), full = line(1), box = new THREE.Box3(), meshes = [];
  scene.traverse((n) => { if (!n.isMesh) return; if (n.geometry.type === 'PlaneGeometry') { n.visible = false; return; } n.material = n.material === set.paint.rail ? full : outline; meshes.push(n); });
  // Le cadre, au plus juste.
  const eye = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 10, 9000); camera.position.copy(eye).multiplyScalar(4000); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(true);
  const p = V(0, 0, 0); for (const m of meshes) { const a = m.geometry.attributes.position, step = Math.max(1, Math.floor(a.count / 300)); for (let i = 0; i < a.count; i += step) box.expandByPoint(p.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).applyMatrix4(camera.matrixWorldInverse)); }
  const m = 12; Object.assign(camera, { left: box.min.x - m, right: box.max.x + m, top: box.max.y + m, bottom: box.min.y - m }); camera.updateProjectionMatrix();
  const W = wide, H = Math.round((W * (camera.top - camera.bottom)) / (camera.right - camera.left)), gl = new THREE.WebGLRenderer({ antialias: false }), target = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  gl.toneMapping = THREE.NoToneMapping; gl.setClearColor(0x000000, 0); gl.setRenderTarget(target); gl.clear(); gl.render(scene, camera);
  const b = new Float32Array(W * H * 4); gl.readRenderTargetPixels(target, 0, 0, W, H, b); target.dispose(); gl.dispose();
  // Les contours : un saut de profondeur, ou une arête où la surface tourne.
  const mark = new Uint8Array(W * H), inside = new Uint8Array(W * H), FAR = 9000, mm = (camera.right - camera.left) / W, far = (i) => b[i * 4 + 3] || FAR;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, d = far(i); if (d === FAR) continue;
    inside[i] = 1;
    const k = i * 4; if (b[k] ** 2 + b[k + 1] ** 2 + b[k + 2] ** 2 > 2) { mark[i] = 1; continue; }
    for (const s of [1, W]) {
      const u = far(i - s), v = far(i + s), jump = u + v - 2 * d;
      if (jump > 1.6 && Math.max(u - d, v - d) > 1.6) { mark[i] = 1; break; }
      if (u === FAR || v === FAR) continue;
      const g = (i - s) * 4, h = (i + s) * 4, dot = b[g] * b[h] + b[g + 1] * b[h + 1] + b[g + 2] * b[h + 2];
      if (dot < 0.72 && Math.abs(jump) < 6 * mm + 0.6) { mark[i] = 1; break; }
    }
  }
  const layer = (from, grow) => { // un masque blanc, `grow` points plus large
    const [c, q] = sheetOf(W, H), d = q.createImageData(W, H);
    for (let y = grow; y < H - grow; y++) for (let x = grow; x < W - grow; x++) { if (!from[y * W + x]) continue; for (let v = 0; v <= grow; v++) for (let u = 0; u <= grow; u++) d.data[((H - 1 - y - v) * W + x + u) * 4 + 3] = 255; }
    q.putImageData(d, 0, 0); return c;
  };
  const lines = layer(mark, 2), body = layer(inside, 0);
  const draw = (x, at, ink, fill) => {
    const k = Math.min(at.w / W, at.h / H), w = W * k, h = H * k, ox = at.x + (at.w - w) / 2, oy = at.y + (at.h - h) / 2;
    for (const [mask, colour] of [[body, fill], [lines, ink]]) {
      if (!colour) continue;
      const [c, q] = sheetOf(Math.round(w), Math.round(h)); q.imageSmoothingQuality = 'high'; q.drawImage(mask, 0, 0, w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = colour; q.fillRect(0, 0, w, h); x.drawImage(c, ox, oy);
    }
  };
  drawn.set(key, draw);
  return draw;
}
/** Le logo de la marque dans la couleur voulue, à la largeur `w` ; rend sa hauteur. */
function brand(x, logo, left, top, w, colour) {
  const h = (w * logo.height) / logo.width, [c, q] = sheetOf(Math.ceil(w), Math.ceil(h));
  q.drawImage(logo, 0, 0, w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = colour; q.fillRect(0, 0, w, h);
  x.drawImage(c, left, top);
  return h;
}

/* ---------- La boîte ---------- */

const TONE = [186, 145, 100], THICK = 3;
/** Un panneau de carton : ses deux faces, et la cannelure visible sur la tranche. `a` × `b` dans le plan (x, y), l'épaisseur vers +z. */
function board(points, skin, edge, hole) {
  const s = new THREE.Shape(points.map((p) => new THREE.Vector2(...p)));
  if (hole) s.holes.push(new THREE.Path(hole.map((p) => new THREE.Vector2(...p))));
  const g = new THREE.ExtrudeGeometry(s, { depth: THICK, bevelEnabled: false }), m = new THREE.Mesh(g, [skin, edge]);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const rect = (w, h) => [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]];

/** La boîte, couvercle articulé à l'arrière, comme celle du kit : rabats biseautés, languette avant, fentes, dessin et logo dessus. */
export function carton(kit, { w, d, h }) {
  const group = new THREE.Group(), turn = (m, x, y, z, rx = 0, ry = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); return m; };
  const [sc, sx] = sheetOf(1024, 1024); kraft(sx, 1024, 1024, 91, TONE, 0.8, 0);
  const skinMap = texture(sc); skinMap.wrapS = skinMap.wrapT = THREE.RepeatWrapping; skinMap.repeat.set(1 / 260, 1 / 260);
  const [ec, ex] = sheetOf(256, 64); ex.fillStyle = 'rgb(150,112,72)'; ex.fillRect(0, 0, 256, 64); ex.strokeStyle = 'rgb(92,62,34)'; ex.lineWidth = 9; ex.beginPath(); for (let i = -8; i <= 264; i += 2) ex.lineTo(i, 32 + 20 * Math.sin((i * Math.PI) / 32)); ex.stroke(); ex.fillStyle = 'rgb(196,156,110)'; ex.fillRect(0, 0, 256, 8); ex.fillRect(0, 56, 256, 8);
  const edgeMap = texture(ec); edgeMap.wrapS = edgeMap.wrapT = THREE.RepeatWrapping; edgeMap.repeat.set(1 / 22, 1 / THICK);
  const skin = new THREE.MeshStandardMaterial({ map: skinMap, roughness: 0.9 }), edge = new THREE.MeshStandardMaterial({ map: edgeMap, roughness: 0.95 });
  const fold = new THREE.MeshStandardMaterial({ color: 0x7d5a35, roughness: 1 }), score = (to, long, x, y, z, along = 'x') => { const m = new THREE.Mesh(new THREE.BoxGeometry(along === 'x' ? long : 0.9, 0.5, along === 'x' ? 0.9 : long), fold); m.position.set(x, y, z); to.add(m); return m; };

  group.add(turn(board(rect(w, d), skin, edge), 0, THICK, d / 2, -Math.PI / 2)); // le fond
  group.add(turn(board(rect(w - 2 * THICK - 5, h), skin, edge), 0, 0, d / 2 - THICK), turn(board(rect(w, h), skin, edge), 0, 0, -d / 2));
  const GAP = 3.8, ear = 104, drop = 106; // l'espace entre les deux parois d'un côté : les oreilles du couvercle y entrent
  for (const s of [-1, 1]) {
    group.add(turn(board(rect(d - THICK, h), skin, edge), s * (w / 2 - THICK / 2) - THICK / 2, 0, THICK / 2, 0, Math.PI / 2)); // le côté, et son retour à l'intérieur, plus court devant
    const long = d - 2 * THICK - 9; group.add(turn(board(rect(long, h - 1.2), skin, edge), s * (w / 2 - THICK * 1.5 - GAP) - THICK / 2, 0, -4.5, 0, Math.PI / 2));
    const over = new THREE.Mesh(new THREE.BoxGeometry(THICK * 2 + GAP, 1.6, d - 2 * THICK - ear - 16), skin); over.position.set(s * (w / 2 - THICK - GAP / 2), h + 0.2, -(ear + 16) / 2); over.castShadow = over.receiveShadow = true; group.add(over); // le pli du dessus : il s'arrête avant l'avant et laisse la fente de l'oreille
    for (const z of [-d * 0.24, d * 0.24]) { const slot = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.4, 42), fold); slot.position.set(s * (w / 2 + 0.05), THICK + 1, z); group.add(slot); } // les languettes prises dans le fond
  }
  const tray = new THREE.Mesh(new THREE.BoxGeometry(w - 24, 2, d - 16), skin.clone()); tray.material.map = skinMap.clone(); tray.material.map.repeat.set(2, 1); tray.position.set(0, THICK + 2, 0); tray.receiveShadow = true; group.add(tray);

  const lid = new THREE.Group(), lw = w + 1, ld = d + THICK + 1; lid.position.set(0, h + 0.3, -d / 2); group.add(lid);
  lid.add(turn(board(rect(lw, ld), skin, edge), 0, THICK, 0, Math.PI / 2)); // le dessus, de la charnière vers l'avant
  score(group, w, 0, h + 0.2, -d / 2 - 0.2);
  // Le rabat avant, articulé, et ses deux oreilles : elles se replient vers l'arrière, entrent dans les fentes des côtés et bloquent le couvercle.
  // Formes relevées sur une boîte postale : oreilles hautes comme le rabat, au bout arrondi ; grands rabats de côté.
  const front = new THREE.Group(), flap = h - 12, fw = w - 2 * THICK - 1.2; front.position.set(0, 0, d - THICK - 1.2); lid.add(front);
  front.add(turn(board(rect(fw, flap).map(([x, y]) => [x, -y]), skin, edge), 0, 0, -THICK));
  const curve = (...b) => Array.from({ length: 13 }, (_, n) => { const u = n / 12, v = 1 - u; return [0, 1].map((a) => v * v * v * b[0][a] + 3 * v * v * u * b[1][a] + 3 * v * u * u * b[2][a] + u * u * u * b[3][a]); });
  const wing = [[0, -3], ...curve([ear - 20, -22], [ear - 6, -25], [ear, -32], [ear, -44]), ...curve([ear - 2, -62], [ear - 8, -88], [ear - 30, -drop], [ear - 52, -drop]), [0, -drop]];
  const ears = [-1, 1].map((s) => { const pin = new THREE.Group(); pin.position.set((s * fw) / 2, 0, -THICK / 2); const m = board(wing.map(([x, y]) => [s * x, y]), skin, edge); m.position.z = -THICK / 2; m.material.forEach((q) => { q.side = THREE.DoubleSide; }); pin.add(m); front.add(pin); return pin; });
  const cheek = [[-ld / 2 + 8, 0], [ld / 2 - 10, 0], ...curve([ld / 2 - 14, -20], [ld / 2 - 22, -h * 0.5], [ld / 2 - 44, -h * 0.86], [ld / 2 - 84, -h * 0.86]), [-ld / 2 + 64, -h * 0.86]];
  for (const s of [-1, 1]) lid.add(turn(board(cheek, skin, edge), s * (w / 2 - THICK * 2.5 - GAP - 2.4) - THICK / 2, 0, ld / 2, 0, Math.PI / 2)); // les rabats de côté

  // L'impression du dessus.
  const px = 5.2, [pc, x] = sheetOf(Math.round(lw * px), Math.round(ld * px)), ink = 'rgba(24,19,16,0.94)';
  kraft(x, pc.width, pc.height, 57, TONE);
  kitArt(kit)(x, { x: 130, y: 150, w: pc.width - 260, h: pc.height - 260 }, ink);
  const bh = brand(x, kit.logo, 96, 92, 640, ink);
  x.fillStyle = ink; x.fillRect(772, 84, 5, bh + 16);
  x.font = '600 27px Saira, "Arial Narrow", Arial, sans-serif'; x.letterSpacing = '5px'; x.textBaseline = 'middle'; x.fillText('LEGACY SERIES', 800, 92 + bh / 2 + 1);
  x.textAlign = 'right'; x.font = '500 24px Arial, sans-serif'; x.letterSpacing = '2px'; x.fillText('microcoaster.com', pc.width - 96, pc.height - 84);
  // l'encre boit un peu dans le papier : les fibres passent au travers
  { const roll = dice(5); for (let i = 0; i < 5200; i++) { x.fillStyle = `rgba(196,156,110,${roll() * 0.3})`; x.fillRect(roll() * pc.width, roll() * pc.height, 2 + roll() * 9, 1.2); } }
  x.strokeStyle = 'rgba(84,54,26,0.35)'; x.lineWidth = 3; x.strokeRect(15, 15, pc.width - 30, pc.height - 30);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(lw, ld), new THREE.MeshStandardMaterial({ map: texture(pc), roughness: 0.9 })); top.rotation.x = -Math.PI / 2; top.position.set(0, THICK + 0.15, ld / 2); top.receiveShadow = true; lid.add(top);
  /** `open` : l'angle du couvercle, en radians ; `fold` : de 0, rabat avant déployé, à 1, rabat d'aplomb ; `tuck` : de 0, oreilles ouvertes, à 1, repliées au-dessus des fentes. */
  group.lid = (open, fold, tuck) => { lid.rotation.x = -open; front.rotation.x = -0.12 * (1 - fold) + Math.min(0.2, open + 0.02) * fold; // il se couche un peu vers l'intérieur pour passer derrière l'avant
    ears.forEach((pin, i) => { pin.rotation.y = (i ? 1 : -1) * (Math.PI / 2) * (0.3 + 0.7 * tuck); }); };
  return group;
}

/* ---------- L'étui du train et le livret ---------- */

const block = (w, h, d, maps, rough) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), maps.map((map) => new THREE.MeshStandardMaterial({ map, roughness: rough }))); m.castShadow = m.receiveShadow = true; m.position.y = h / 2; const g = new THREE.Group(); g.add(m); return g; };

/** L'étui blanc du train, le logo sur ses grandes faces et un élastique autour. Posé au sol, le long de x. */
export function sleeve(kit, { w, h, d }) {
  const side = (a, b, print) => { const [c, x] = sheetOf(Math.round(a * 6), Math.round(b * 6)); x.fillStyle = '#e9edf0'; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = 'rgba(90,104,116,0.35)'; x.lineWidth = 2; x.strokeRect(1, 1, c.width - 2, c.height - 2); if (print) { const l = Math.min(c.width * 0.72, c.height * 6), t = (l * kit.logo.height) / kit.logo.width; brand(x, kit.logo, (c.width - l) / 2, (c.height - t) / 2, l, '#14161a'); } return texture(c); };
  const end = side(d, h), long = side(w, h, true), g = block(w, h, d, [end, end, side(w, d, true), side(w, d), long, long], 0.55);
  const band = new THREE.Mesh(new THREE.BoxGeometry(2.6, h + 1.4, d + 1.4), new THREE.MeshStandardMaterial({ color: 0xc9a46a, roughness: 0.7 })); band.position.set(w * 0.43, h / 2, 0); g.add(band);
  return g;
}
/** Le livret bleu nuit, le circuit au trait clair sur la couverture. Posé à plat. */
export function booklet(kit, { w, h, d }) {
  const [c, x] = sheetOf(Math.round(w * 7), Math.round(d * 7)), blue = '#16234f', light = '#e9eefb';
  x.fillStyle = blue; x.fillRect(0, 0, c.width, c.height);
  kitArt(kit)(x, { x: 90, y: 260, w: c.width - 180, h: c.height - 380 }, light);
  brand(x, kit.logo, 90, 96, 620, light);
  const [e, y] = sheetOf(64, 64); y.fillStyle = '#f2f2ee'; y.fillRect(0, 0, 64, 64); y.strokeStyle = 'rgba(80,80,90,0.35)'; for (let i = 4; i < 64; i += 7) { y.beginPath(); y.moveTo(0, i); y.lineTo(64, i); y.stroke(); } y.fillStyle = blue; y.fillRect(0, 0, 64, 8); y.fillRect(0, 56, 64, 8);
  const page = texture(e), [b, z] = sheetOf(8, 8); z.fillStyle = blue; z.fillRect(0, 0, 8, 8); const cover = texture(b);
  return block(w, h, d, [page, page, texture(c), cover, page, page], 0.42);
}
