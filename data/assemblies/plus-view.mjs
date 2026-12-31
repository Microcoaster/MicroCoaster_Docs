/* La prise de vue du plan du Legacy Plus : lue par la scène (plus-scene.js) et par les cotes (data/scenes/plan-plus.mjs). */
const target = [553, 70, -205], away = [0, 1.35, -1], distance = 3950, n = Math.hypot(...away);
export const VIEW = { fov: 18, target, from: target.map((v, i) => v + (away[i] / n) * distance) };
