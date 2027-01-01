/* Le rail des animations : un tube creux, fendu sur toute sa longueur, la fente tournée vers les traverses. Le même partout.
   Cotes : celles de l'assemblage « track » (data/assemblies.json). */

import * as THREE from '/vendor/three/three.module.min.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (u) => Math.min(1, Math.max(0, u)), smooth = (u) => { const x = clamp(u); return x * x * x * (x * (x * 6 - 15) + 10); };
const R = 1.7, BORE = 1.1, ARC = 22, SLOT = (38 * Math.PI) / 180, TILT = Math.atan2(3.3646, 12.557), SHADE = 0.42;

/** `side` : 1 pour le rail du côté t × n de la voie, -1 pour l'autre. `trace(points)` : { P, n, open } le long du rail, P son centre, n la normale de la voie, `open` l'écart des lèvres en plus. */
export function gutter(material, side) {
  const ink = material.clone();
  ink.vertexColors = true;
  ink.side = ink.shadowSide = THREE.DoubleSide;
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), ink);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.trace = (points) => {
    const N = points.length, W = ARC + 1, per = 2 * W + 4, at = new Float32Array((N * per + 4 * W) * 3), normal = new Float32Array(at.length), tint = new Float32Array(at.length), index = [];
    const put = (i, p, n, c) => { p.toArray(at, i * 3); n.toArray(normal, i * 3); tint.fill(c, i * 3, i * 3 + 3); };
    const p = V(), n = V(), t = V(), d = V(), e = V(), m = V();
    points.forEach((q, i) => {
      t.copy(points[Math.min(N - 1, i + 1)].P).sub(points[Math.max(0, i - 1)].P).normalize();
      n.copy(q.n).addScaledVector(t, -q.n.dot(t)).normalize();
      d.copy(t).cross(n).multiplyScalar(-side * Math.cos(TILT)).addScaledVector(n, -Math.sin(TILT)); // vers la traverse
      e.copy(t).cross(d);
      const open = SLOT + (q.open || 0), base = i * per, tip = i === 0 || i === N - 1;
      for (let k = 0; k <= ARC; k++) {
        const a = open + (k / ARC) * (2 * Math.PI - 2 * open);
        m.copy(d).multiplyScalar(Math.cos(a)).addScaledVector(e, Math.sin(a));
        put(base + k, p.copy(q.P).addScaledVector(m, R), m, 1);
        const deep = Math.min(i, N - 1 - i), cap = N * per + (i ? 2 * W : 0) + k;
        put(base + W + k, p.copy(q.P).addScaledVector(m, BORE), n.copy(m).negate(), deep ? SHADE : 0.62);
        if (tip) { const face = V().copy(t).multiplyScalar(i ? 1 : -1); put(cap, p.copy(q.P).addScaledVector(m, R), face, 0.97); put(cap + W, p.copy(q.P).addScaledVector(m, BORE), face, 0.97); }
        if (k === 0 || k === ARC) { const lip = V().copy(d).multiplyScalar(Math.sin(a)).addScaledVector(e, -Math.cos(a)).multiplyScalar(k ? -1 : 1), j = base + 2 * W + (k ? 2 : 0); put(j, p.copy(q.P).addScaledVector(m, R), lip, 0.8); put(j + 1, p.copy(q.P).addScaledVector(m, BORE), lip, 0.8); }
      }
      if (i < N - 1) {
        const quad = (a, b) => index.push(base + a, base + b, base + per + a, base + b, base + per + b, base + per + a);
        for (let k = 0; k < ARC; k++) { quad(k, k + 1); quad(W + k + 1, W + k); }
        quad(2 * W + 1, 2 * W); quad(2 * W + 2, 2 * W + 3);
      }
    });
    for (const c of [N * per, N * per + 2 * W]) for (let k = 0; k < ARC; k++) index.push(c + k, c + k + 1, c + W + k, c + k + 1, c + W + k + 1, c + W + k);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(at, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    g.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    g.setIndex(index);
    mesh.geometry.dispose();
    mesh.geometry = g;
  };
  return mesh;
}

/** Les points d'un rail le long d'une voie : `path` est une liste [x, y, z, nx, ny, nz], `half` le demi-écartement. */
export function along(path, side, half = 9) {
  const P = path.map((q) => V(q[0], q[1], q[2]));
  return path.map((q, i) => {
    const n = V(q[3], q[4], q[5]).normalize(), t = P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize();
    return { P: P[i].clone().addScaledVector(t.cross(n).normalize(), side * half), n };
  });
}

/** Un rail déclipsé. `w` : 0 sur les traverses, 1 tout en haut. Il sort d'abord de côté, lèvres écartées, puis il monte. Rend { out, up, open }. */
export function unclip(w, high, wide = 3.6) {
  return { out: wide * (smooth(w / 0.16) - smooth((w - 0.3) / 0.45)), up: high * smooth((w - 0.06) / 0.94), open: 0.35 * smooth(w / 0.05) * (1 - smooth((w - 0.06) / 0.08)) };
}
