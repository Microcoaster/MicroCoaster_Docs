/* Le circuit Founders Edition des photos du kit, relevé point par point (founders-circuit.js, page founders/layout). Chaque repère :
   [x, y, z, force du dévers, nom]. La voie est la courbe la plus douce qui passe par ces repères ; elle se penche comme le demande
   la vitesse du train. Cotes en millimètres. Sans dépendance : se vérifie avec Node. */

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, STEP = 2, NODE = 12;
export const POINTS = [
  [552.9, 458.9, -8.5, 1.13, 'drop'],
  [631.7, 448.5, 0.31, 1.37],
  [684.3, 437.6, 1.3, 1.31],
  [742.1, 405.8, 44.7, 1.24],
  [768, 343.4, 101.7, 1.04],
  [747.3, 290.3, 153.6, 1.25],
  [695.7, 237.6, 164.2, 0.97],
  [638.7, 196.1, 143.4, 0.74],
  [617, 146.3, 88.6, 0.5],
  [641.3, 116.2, 36.1, 0.21],
  [700.3, 113, 3.7, 0.74, 'bend'],
  [779, 151.9, 4.3, 0.92],
  [835.3, 218.7, -4.6, 1.27],
  [863.6, 278.3, -41, 1.24],
  [872.9, 291.3, -90.4, 1.15],
  [856.6, 278.8, -148.9, 1.6],
  [812, 219.5, -189.3, 1.33],
  [758.9, 152, -206.2, 1.05],
  [691.8, 107.5, -180.8, 1.09],
  [610.6, 80.7, -158.5, 0.46],
  [536.5, 70.8, -151, 0.49, 'hill'],
  [464.5, 98.1, -153.9, 0.2],
  [416.4, 143.8, -178.7, 0.32],
  [359.3, 182.4, -205.8, 0.12],
  [300.2, 194.1, -255.1, 0.14],
  [244.8, 199, -287.4, 0.83],
  [180.1, 185.4, -322.1, 0.39],
  [101.5, 168.8, -346.8, 0.38, 'outer'],
  [38.2, 144.3, -332.8, 0.77],
  [-12.2, 129.8, -282, 0.57],
  [-28.9, 122.5, -228.3, 0.43],
  [-5.6, 119.5, -167.3, 0.2],
  [36.3, 126.4, -128.2, 0.1],
  [100.8, 123.6, -109.8, 0.18],
  [163.9, 122.9, -95.8, 0.16, 'top'],
  [230.5, 120.7, -51.8, 0.18],
  [256.2, 123.4, 7.3, 0.1],
  [267.9, 125.5, 59.6, 0.1],
  [284.8, 140.6, 105.3, 0.14],
  [369.1, 137.5, 153.4, 0.57],
  [453.1, 138.1, 151.7, 0.28, 'wide'],
  [508.6, 131.4, 118, 0.41],
  [529, 135.5, 68.2, 0.1],
  [537.1, 145.6, 8.6, 0.1],
  [543.5, 137.7, -73.1, 0.64],
  [541.3, 144.2, -138.3, 0.51],
  [496.5, 134.3, -204.8, 0.25],
  [453.6, 125.7, -237.4, 0.47],
  [377.9, 123.2, -248.2, 0.21],
  [312.8, 121.2, -243, 0.1],
  [263.5, 132.5, -253.1, 0.1, 'hop'],
  [196.5, 129.9, -279.1, 0.28],
  [120.6, 114.4, -304.5, 0.11, 'inner'],
  [63.2, 100.5, -282.1, 0.37],
  [40, 86.4, -226.3, 0.13],
  [65.5, 70.1, -164.5, 0.34],
  [122.5, 61.2, -141.4, 0.7],
  [181, 63.9, -163.8, 0.4],
  [208.9, 64.1, -227.5, 0.38],
  [206.7, 61.8, -283.5, 0.33],
  [174.1, 61.6, -330.4, 0.14],
  [114.8, 69.6, -360.4, 0.1],
  [42.3, 83.9, -376.7, 0.3],
  [-8.7, 89.3, -374.1, 0, 'brake'],
  [-53.7, 89.3, -374.1, 0],
  [-103.7, 89.3, -374.1, 0],
  [-153.7, 89.3, -374.1, 0],
  [-160.7, 82.2, -370.6, 0.1],
  [-193.1, 92, -369.6, 0.1, 'last'],
  [-254.4, 81.7, -337.3, 0.22],
  [-289.4, 88.8, -292.9, 0.51],
  [-308, 85.9, -223, 0.38],
  [-314.7, 95.3, -155.4, 0.28],
  [-321.9, 97.8, -90.7, 0.19],
  [-288.3, 91.6, -27.2, 0.12],
  [-268.2, 85.8, -8.7, 0.25],
];
/** La courbe la plus douce : des nœuds réguliers, tenus par les repères et par la raideur de la voie. */
function soften(pts, t0, t1, stiff) {
  const u = [0]; for (let i = 1; i < pts.length; i++) u.push(u[i - 1] + dist(pts[i], pts[i - 1]));
  let L = u.at(-1), X;
  for (let pass = 0; pass < 3; pass++) {
    const N = Math.round(L / NODE) + 1, h = L / (N - 1), W = 4, A = Array.from({ length: N }, () => new Float64Array(2 * W + 1)), B = [0, 1, 2].map(() => new Float64Array(N));
    const row = (idx, c, w, r) => { idx.forEach((i, a) => { idx.forEach((j, b) => { A[i][j - i + W] += w * c[a] * c[b]; }); r.forEach((v, k) => { B[k][i] += w * c[a] * v; }); }); };
    for (let i = 0; i + 3 < N; i++) row([i, i + 1, i + 2, i + 3], [-1, 3, -3, 1], stiff, [0, 0, 0]);
    pts.forEach((p, i) => { const x = Math.min(N - 1.000001, u[i] / h), k = Math.floor(x), f = x - k, hard = i === 0 || i === pts.length - 1 || p[6]; row([k, k + 1], [1 - f, f], hard ? 1e5 : p[5] ?? 1, p.slice(0, 3)); });
    row([0, 1], [-1, 1], 1e5, t0.map((v) => v * h)); row([1, 2], [-1, 1], 1e4, t0.map((v) => v * h)); row([N - 2, N - 1], [-1, 1], 1e5, t1.map((v) => v * h));
    for (let i = 0; i < N; i++) for (let j = i + 1; j <= Math.min(N - 1, i + W); j++) { const m = A[j][i - j + W] / A[i][W]; if (!m) continue; for (let k = i; k <= Math.min(N - 1, i + W); k++) A[j][k - j + W] -= m * A[i][k - i + W]; for (const b of B) b[j] -= m * b[i]; }
    X = B.map((b) => { const x = new Float64Array(N); for (let i = N - 1; i >= 0; i--) { let v = b[i]; for (let k = i + 1; k <= Math.min(N - 1, i + W); k++) v -= A[i][k - i + W] * x[k]; x[i] = v / A[i][W]; } return x; });
    const q = Array.from({ length: N }, (_, i) => X.map((x) => x[i])), at = [0]; for (let i = 1; i < N; i++) at.push(at[i - 1] + dist(q[i], q[i - 1]));
    let from = 0; pts.forEach((p, i) => { let b = from, d = 1e9; for (let k = from; k < Math.min(N, from + 40); k++) { const e = dist(q[k], p); if (e < d) { d = e; b = k; } } from = b; if (i && i < pts.length - 1) u[i] = at[b]; }); u[u.length - 1] = at.at(-1); L = at.at(-1); X.q = q;
  }
  return { q: X.q, u };
}

/** `path` : la crête, l'arrivée basse, puis les points de la voie qui descend dans le bloc du lift. */
export function founders(path, points = POINTS, stiff = 60, pace = STEP) {
  const dir = (n) => [n[1], -n[0], 0], first = path[0], low = path[1], pts = [[...first.slice(0, 3), 1, 'start'], ...points, [...low.slice(0, 3), 0.1]];
  const { q, u } = soften(pts, dir(first.slice(3)), dir(low.slice(3)), stiff), N = q.length;
  // Une courbe par les nœuds (Catmull-Rom), relue à pas régulier.
  const fine = []; for (let i = 0; i < N - 1; i++) { const a = q[Math.max(0, i - 1)], b = q[i], c = q[i + 1], d = q[Math.min(N - 1, i + 2)]; for (let k = 0; k < 12; k++) { const t = k / 12, t2 = t * t, t3 = t2 * t; fine.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } fine.push(q[N - 1]);
  const at = [0]; fine.forEach((p, i) => { if (i) at.push(at[i - 1] + dist(p, fine[i - 1])); }); const L = at.at(-1), M = Math.round(L / pace), line = []; let k = 0;
  for (let i = 0; i <= M; i++) { const s = (L * i) / M; while (k < at.length - 2 && at[k + 1] < s) k++; const f = (s - at[k]) / (at[k + 1] - at[k] || 1); line.push({ P: add(fine[k], add(fine[k + 1], fine[k], -1), f), s }); }
  const T = (i, w = 1) => unit(add(line[Math.min(M, i + w)].P, line[Math.max(0, i - w)].P, -1)); line.forEach((l, i) => { l.t = T(i); });
  // Le dévers : vers ce que sentent les passagers, lissé, et à plat aux deux bouts et dans le segment de freinage.
  const gain = (s) => { let i = 1; while (i < u.length - 1 && u[i] < s) i++; const f = Math.min(1, Math.max(0, (s - u[i - 1]) / (u[i] - u[i - 1] || 1))); return pts[i - 1][3] * (1 - f) + pts[i][3] * f; };
  let want = line.map((l, i) => { const w = Math.round(24 / pace), h = Math.round(8 / pace), a = T(Math.max(w, i) - w, h), b = T(Math.min(M - w, i) + w, h), K = add(b, a, -1).map((v) => v / (2 * w * pace)), v2 = 2 * (474 - l.P[1] + 12) * 0.75 * gain(l.s), g = add([0, 1, 0], K, v2); return g; });
  for (let p = 0; p < 3; p++) { const w = Math.round(28 / pace), sum = [[0, 0, 0]]; want.forEach((v, i) => sum.push([sum[i][0] + v[0], sum[i][1] + v[1], sum[i][2] + v[2]])); want = want.map((_, i) => { const a = Math.max(0, i - w), b = Math.min(M, i + w) + 1, A = sum[a], B = sum[b], n = b - a; return [(B[0] - A[0]) / n, (B[1] - A[1]) / n, (B[2] - A[2]) / n]; }); }
  line.forEach((l, i) => { const e = Math.min(1, l.s / 90, (L - l.s) / 90), g = add([0, 1, 0], add(want[i], [0, 1, 0], -1), e * e * (3 - 2 * e)); l.n = unit(add(g, l.t, -dot(g, l.t))); });
  const marks = Object.fromEntries(pts.map((p, i) => [p[4], u[i]]).filter(([k]) => k && k !== 'start'));
  for (const r of path.slice(2)) { const P = r.slice(0, 3), n = r.slice(3, 6); line.push({ P, n, t: dir(n), s: line.at(-1).s + dist(P, line.at(-1).P) }); }
  return { line, marks, long: L };
}
