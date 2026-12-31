/* Le boîtier de commande du bloc du lift, dans ses détails, d'après la photo de la boutique : couvercle à bord cassé, nervures,
   nom en relief, bouton cannelé, interrupteur à levier, vis et prise USB-C. Cotes en millimètres, repère du bloc.
   Le modèle n'en a qu'une boîte simplifiée : `trim` la retire. */

/** Retire du maillage (déjà placé dans la scène) la boîte simplifiée que `unitDetail` remplace. */
export function trim(T, n) {
  const g = n.geometry.clone(), p = g.attributes.position, ix = g.index, v = new T.Vector3(), keep = [], out = [];
  n.updateWorldMatrix(true, false);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(n.matrixWorld); out.push(v.z < -18.5 && v.x > -18.5 && v.x < 59); }
  for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (!t.every((k) => out[k])) keep.push(...t); }
  g.setIndex(keep);
  n.geometry = g;
}

/** `ink` : le plastique du boîtier ; `smooth` : celui du bouton ; `seam` : le joint du couvercle ; `logo` : l'image de la marque, déjà chargée. Rend le groupe, le bouton et le levier. */
export function unitDetail(T, { ink, smooth, steel, brass, dark, seam, logo }) {
  const G = new T.Group(), knob = new T.Group();
  let lever = null;
  const put = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  // le profil : les angles arrondis
  const P = [[-17, -1.2], [58.5, -1.2], [58.5, 56.6], [-17, 36]];
  const outline = (inset, r) => { const c = [0, 0]; P.forEach((p) => { c[0] += p[0] / 4; c[1] += p[1] / 4; }); const n = P.length;
    const edges = P.map((p, i) => { const q = P[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); return { p: [p[0] - dy / l * inset, p[1] + dx / l * inset], d: [dx / l, dy / l] }; });
    const C = edges.map((e, i) => { const f = edges[(i + n - 1) % n], k = e.d[0] * f.d[1] - e.d[1] * f.d[0], w = [f.p[0] - e.p[0], f.p[1] - e.p[1]], t = (w[0] * f.d[1] - w[1] * f.d[0]) / k; return [e.p[0] + e.d[0] * t, e.p[1] + e.d[1] * t]; });
    const s = new T.Shape(); C.forEach((p, i) => { const a = edges[(i + n - 1) % n].d, b = edges[i].d; const h = r * Math.tan(Math.acos(a[0] * b[0] + a[1] * b[1]) / 2); const u = [p[0] - a[0] * h, p[1] - a[1] * h], w = [p[0] + b[0] * h, p[1] + b[1] * h]; i ? s.lineTo(...u) : s.moveTo(...u); s.quadraticCurveTo(...p, ...w); }); s.closePath(); return s; };
  const slab = (inset, r, z0, z1, bevel) => { const g = new T.ExtrudeGeometry(outline(inset + bevel, r), { depth: z1 - z0 - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 10 }); g.translate(0, 0, z0 + bevel); return g; };
  put(slab(0, 4.5, -42.6, -18.6, .5), ink, 0, 0, 0);
  put(slab(.7, 4, -43.4, -42.2, 0), seam, 0, 0, 0);
  put(slab(0, 4.5, -47.7, -43.1, 1.5), ink, 0, 0, 0);
  // les nervures du dessus
  const slope = Math.atan2(20.6, 75.5), top = (x) => 36 + (x + 17) * Math.tan(slope);
  for (let i = 0; i < 14; i++) { const x = -6.5 + i * 4.35; const g = new T.BoxGeometry(2.9, 1.1, 18.4); put(g, ink, x, top(x) + .25, -30.6, 0, 0, slope); }
  const F = -47.7;
  // le bouton : une collerette, puis un cône cannelé
  const kx = 48.2, ky = 24.5; put(new T.CylinderGeometry(8.3, 8.6, 3.6, 64), smooth, kx, ky, F - 1.8, Math.PI / 2);
  { const g = new T.CylinderGeometry(4.6, 7.1, 15, 144, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < .1) continue; const a = Math.atan2(z, x), y = p.getY(i); const depth = .95 * Math.min(1, Math.max(0, (6.4 - y) / 2.2)); const k = 1 - depth * Math.pow(Math.max(0, Math.cos(a * 14)), .7) / r; p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); const cone = put(g, smooth, 0, 0, -7.5, -Math.PI / 2); knob.position.set(kx, ky, F - 3.6); knob.add(cone); G.add(knob); }
  // l'interrupteur : son étiquette, l'écrou, la douille et le levier
  const sx = 22.5, sy = 19.5; put(new T.BoxGeometry(8, 20, .7), ink, sx, sy, F - .2);
  put(new T.CylinderGeometry(4.9, 4.9, .7, 40), steel, sx, sy, F - .9, Math.PI / 2); put(new T.CylinderGeometry(4.7, 4.7, 2, 6), brass, sx, sy, F - 2.2, Math.PI / 2, .3); put(new T.CylinderGeometry(2.9, 2.9, 5.2, 32), brass, sx, sy, F - 3.4, Math.PI / 2);
  { const L = new T.Group(); L.position.set(sx, sy, F - 5.4); L.rotation.x = -Math.PI / 2 - .3; G.add(L); lever = L; const a = new T.Mesh(new T.CylinderGeometry(1.45, .95, 10, 24), steel); a.position.y = 5; const b = new T.Mesh(new T.SphereGeometry(1.45, 24, 16), steel); b.position.y = 10; a.castShadow = b.castShadow = true; L.add(a, b); }
  // les vis du couvercle et celles des deux équerres
  const screw = (x, y, z, rx, r = 1.75) => { const g = new T.CylinderGeometry(r, r, .9, 32); put(g, steel, x, y, z, rx); const h = new T.Mesh(new T.CylinderGeometry(r * .5, r * .5, .95, 6), dark); h.position.set(x, y, z); h.rotation.x = rx; h.translateY(rx ? -.05 : .05); G.add(h); };
  for (const [x, y] of [[-12.6, 5], [54, 5], [-12.6, 31.6], [54, 49.4]]) screw(x, y, F - .2, Math.PI / 2);
  // la prise USB-C, sur le petit flanc
  { const s = new T.Shape(), w = 3.1, r = 1.65; s.absarc(w, 0, r, -Math.PI / 2, Math.PI / 2); s.absarc(-w, 0, r, Math.PI / 2, 3 * Math.PI / 2); const g = new T.ExtrudeGeometry(s, { depth: .3, bevelEnabled: false, curveSegments: 16 }); put(g, dark, -17.05, 9.5, -33, 0, -Math.PI / 2); const g2 = new T.ExtrudeGeometry(s, { depth: .2, bevelEnabled: false, curveSegments: 16 }); g2.scale(1.18, 1.35, 1); put(g2, smooth, -16.95, 9.5, -33, 0, -Math.PI / 2); }
  // le nom, en relief : le logo de la marque, le long de la pente
  const c = document.createElement('canvas'); c.width = 4096; c.height = 420; const x = c.getContext('2d'); const h = 4000 * 129.4 / 1747.12; x.filter = 'blur(1.6px)'; x.drawImage(logo, 48, (420 - h) / 2, 4000, h);
  const d = x.getImageData(0, 0, 4096, 420);
  const W = 47, H = W * 420 / 4096; const g = new T.PlaneGeometry(W, H, 900, 90); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const px = Math.round(uv.getX(i) * 4095), py = Math.round((1 - uv.getY(i)) * 419); p.setZ(i, d.data[(py * 4096 + px) * 4 + 3] / 255 * .8 - .02); } g.computeVertexNormals();
  { const ix = g.index, keep = []; for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (t.some((k) => p.getZ(k) > .05)) keep.push(...t); } g.setIndex(keep); } // les lettres seules, sans la plaque
  const name = new T.Mesh(g, smooth); name.receiveShadow = true; name.castShadow = true; name.position.set(20.7, 35.9, F - .01); name.rotation.set(0, Math.PI, 0); const wrap = new T.Group(); wrap.position.copy(name.position); name.position.set(0, 0, 0); wrap.rotation.z = slope; wrap.add(name); G.add(wrap);
  return { group: G, knob, lever };
}
