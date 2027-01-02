/* Alléger un maillage sans changer sa forme : les arêtes dont la disparition déplace le moins les faces s'effacent d'abord
   (distance aux plans des faces d'origine, méthode de Garland et Heckbert), jusqu'à l'écart `gap`, en millimètres. */
import * as T from '../../assets/vendor/three/three.module.min.js';

export function lighten(geometry, gap) {
  const src = (geometry.index ? geometry.toNonIndexed() : geometry).attributes.position, P = [], ids = new Map(), F = [];
  const id = (i) => { const k = [src.getX(i), src.getY(i), src.getZ(i)].map((v) => Math.round(v * 2000) + 0).join(); if (!ids.has(k)) { ids.set(k, P.length); P.push([src.getX(i), src.getY(i), src.getZ(i)]); } return ids.get(k); };
  for (let i = 0; i < src.count; i += 3) { const f = [id(i), id(i + 1), id(i + 2)]; if (f[0] !== f[1] && f[1] !== f[2] && f[0] !== f[2]) F.push(f); }
  const around = P.map(() => new Set()), Q = P.map(() => new Float64Array(10)), alive = F.map(() => true), stamp = P.map(() => 0);
  const normal = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
  const plane = (q, n, p, w) => { const d = -(n[0] * p[0] + n[1] * p[1] + n[2] * p[2]), e = [n[0], n[1], n[2], d]; let k = 0; for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++) q[k++] += w * e[i] * e[j]; };
  const edges = new Map(), key = (a, b) => (a < b ? a * 1e6 + b : b * 1e6 + a);
  F.forEach((f, i) => {
    const n = normal(...f.map((v) => P[v])), l = Math.hypot(...n);
    if (l < 1e-12) { alive[i] = false; return; }
    for (const v of f) { around[v].add(i); plane(Q[v], n.map((x) => x / l), P[v], 1); }
    for (let k = 0; k < 3; k++) { const e = key(f[k], f[(k + 1) % 3]); if (!edges.has(e)) edges.set(e, []); edges.get(e).push({ a: f[k], b: f[(k + 1) % 3], n: n.map((x) => x / l) }); }
  });
  // Un bord libre et une arête vive restent à leur place.
  for (const list of edges.values()) {
    const { a, b, n } = list[0], sharp = list.length !== 2 || list[1].n.reduce((s, x, i) => s + x * n[i], 0) < 0.8;
    if (!sharp) continue;
    const d = [0, 1, 2].map((i) => P[b][i] - P[a][i]);
    for (const { n: m } of list) { const w = normal([0, 0, 0], d, m), l = Math.hypot(...w) || 1; for (const v of [a, b]) plane(Q[v], w.map((x) => x / l), P[v], 4); }
  }
  const cost = (q, p) => { const e = [p[0], p[1], p[2], 1]; let k = 0, s = 0; for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++) s += q[k++] * e[i] * e[j] * (i === j ? 1 : 2); return Math.max(0, s); };
  const heap = [], up = (x) => { heap.push(x); let i = heap.length - 1; while (i) { const j = (i - 1) >> 1; if (heap[j].c <= heap[i].c) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let j = 2 * i + 1; if (j >= heap.length) break; if (j + 1 < heap.length && heap[j + 1].c < heap[j].c) j++; if (heap[i].c <= heap[j].c) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } } return top; };
  const limit = gap * gap, offer = (a, b) => {
    const q = Q[a].map((v, i) => v + Q[b][i]), mid = [0, 1, 2].map((i) => (P[a][i] + P[b][i]) / 2), [c, p] = [P[a], P[b], mid].map((x) => [cost(q, x), x]).sort((x, y) => x[0] - y[0])[0];
    if (c <= limit) up({ c: c + 1e-9 * Math.hypot(...P[a].map((v, i) => v - P[b][i])), a, b, p, sa: stamp[a], sb: stamp[b] });
  };
  for (const e of edges.values()) offer(e[0].a, e[0].b);
  while (heap.length) {
    const { a, b, p, sa, sb } = pop();
    if (stamp[a] !== sa || stamp[b] !== sb) continue;
    const ring = (v) => new Set([...around[v]].flatMap((i) => F[i])), A = ring(a), both = [...ring(b)].filter((v) => v !== a && v !== b && A.has(v)), shared = [...around[a]].filter((i) => around[b].has(i));
    if (both.length > shared.length) continue; // le maillage se pincerait
    const turns = (v, other) => [...around[v]].some((i) => { if (around[other].has(i)) return false; const o = normal(...F[i].map((x) => P[x])), m = normal(...F[i].map((x) => (x === v ? p : P[x]))), l = Math.hypot(...o) * Math.hypot(...m); return Math.hypot(...m) < 1e-7 || o.reduce((s, x, k) => s + x * m[k], 0) < 0.85 * l; });
    if (turns(a, b) || turns(b, a)) continue;
    for (const i of shared) { alive[i] = false; for (const v of F[i]) around[v].delete(i); }
    for (const i of around[b]) { F[i] = F[i].map((v) => (v === b ? a : v)); around[a].add(i); }
    around[b].clear();
    P[a] = p; Q[a] = Q[a].map((v, i) => v + Q[b][i]); stamp[a]++; stamp[b] = -1;
    for (const v of new Set([...around[a]].flatMap((i) => F[i]))) if (v !== a) offer(a, v);
  }
  const out = []; F.forEach((f, i) => { if (alive[i]) for (const v of f) out.push(...P[v]); });
  return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(out, 3));
}
