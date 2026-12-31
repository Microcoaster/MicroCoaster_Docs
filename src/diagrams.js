'use strict';

/* Schémas des pages : du SVG écrit à la main, légendé dans les deux langues.
   Chaque schéma est une fonction (lang) => HTML. Les schémas interactifs sont
   animés par assets/js/diagrams.js ; sans JavaScript ils restent lisibles.

   La politique de sécurité du site interdit les attributs style : tout passe
   par des classes (assets/css/diagrams.css) et des attributs SVG.
   Chaque valeur affichée vient d'une source citée dans la page qui porte le
   schéma. Ne rien ajouter ici qui n'y figure pas. */

const { typo } = require('./typo');

const DIAGRAMS = {};

const pick = (lang, en, fr) => typo(lang, lang === 'fr' ? fr : en);

/* Un nombre ne se sépare pas de son unité en fin de ligne. */
const units = (text) => text.replace(/(\d) (ms|s|%|V)(?![\w])/g, '$1&nbsp;$2');

/* Cadre commun : titre, mention éventuelle (valeur de conception, squelette),
   corps, note de bas de schéma. `split` : dessin et panneau côte à côte quand
   la carte est large ; `stage` : dessin sur toute la largeur, étapes dessous. */
function frame(name, { title, badge, body, note, attrs = '', split = false, stage = false }) {
  return `<figure class="dg dg-${name}${split ? ' dg-split' : ''}${stage ? ' dg-stage' : ''}" data-dg="${name}" ${attrs}>
<figcaption class="dg-cap"><span class="dg-title">${title}</span>${badge ? `<span class="dg-badge">${badge}</span>` : ''}</figcaption>
<div class="dg-body">${units(body)}</div>
${note ? `<p class="dg-note">${units(note)}</p>` : ''}
</figure>`;
}

/* `inset` rogne la marge vide des deux côtés, quand le dessin doit partager ses
   bords avec le texte de la carte. */
const svg = (w, h, label, inner, inset = 0) =>
  `<svg class="dg-svg" viewBox="${inset} 0 ${w - 2 * inset} ${h}" role="img" preserveAspectRatio="xMidYMin" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

/* Un dessin est une image pour un lecteur d'écran : ses broches et ses liaisons
   sont redites en texte, hors de la vue. */
const alt = (text) => `<p class="dg-alt">${text}</p>`;

/* Étiquette de plusieurs lignes. L'interligne est en em : il suit la taille du
   texte, qui change avec la largeur du schéma (voir diagrams.css). `up` cale la
   dernière ligne, et non la première, sur y. */
function lab(x, y, rows, { a = 'start', up = false } = {}) {
  const line = 1.25;
  return `<text class="dg-t" x="${x}" y="${y}"${a === 'start' ? '' : ` text-anchor="${a}"`}>${rows
    .map(([cls, text], i) => `<tspan class="${cls}" x="${x}" dy="${i ? line : up ? -line * (rows.length - 1) : 0}em">${text}</tspan>`)
    .join('')}</text>`;
}
const PIN = 'dg-s dg-m dg-mono';

/* Pointe plus courte que le plus petit retour de trait (8 unités) : elle ne
   déborde pas du coude. */
const arrowDef = (id) =>
  `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path class="dg-head" d="M0 0 10 5 0 10z"/></marker></defs>`;

/* Boîte à une ou deux lignes de texte, centrées quelle que soit leur taille. */
function box(x, y, w, h, line1, line2, cls = '') {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return `<rect class="dg-box ${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="7"/>
<text class="dg-t dg-b" x="${cx}" y="${cy}" dy="${line2 ? '-0.2' : '0.35'}em" text-anchor="middle">${line1}</text>${line2 ? `
<text class="dg-t dg-s dg-m" x="${cx}" y="${cy}" dy="1.05em" text-anchor="middle">${line2}</text>` : ''}`;
}

/* Commandes d'un schéma à étapes. Cachées tant que le script n'a pas démarré. */
function stepper(lang, extra = '') {
  return `<div class="dg-ctrl" hidden>
<button type="button" class="dg-btn" data-dg-act="prev">${pick(lang, 'Back', 'Retour')}</button>
<button type="button" class="dg-btn dg-btn-main" data-dg-act="next">${pick(lang, 'Next step', 'Étape suivante')}</button>
<button type="button" class="dg-btn" data-dg-act="play">${pick(lang, 'Play all', 'Tout jouer')}</button>${extra}
</div>`;
}

/* Chaque étape est un bouton : on y va aussi au clavier. */
const steps = (items) =>
  `<ol class="dg-steps">${items.map(([key, name, text]) => `<li data-s="${key}"><button type="button" class="dg-step"><span class="dg-state">${name}</span><span class="dg-steptext">${text}</span></button></li>`).join('')}</ol>`;

/* ------------------------------------------------------------------ */
/* Switch Track : firmware de développement 2.0.0                      */
/* ------------------------------------------------------------------ */

DIAGRAMS.switch = (lang) => {
  const t = (en, fr) => pick(lang, en, fr);
  const drawing = svg(400, 300, t('Top view of the switch: a sliding table carries a straight section and a curved section, and lines one of them up with the fixed track', 'Vue de dessus de l\'aiguillage : une table mobile porte un tronçon droit et un tronçon courbe, et aligne l\'un des deux avec la voie fixe'), `
<path class="dg-track" d="M200 290V236"/>
<path class="dg-track" d="M200 64V12"/>
<path class="dg-track" d="M239 65 257 14"/>
<g class="dg-sw-table">
<path class="dg-wire dg-thick" d="M320 150H334"/>
<rect class="dg-box" x="178" y="72" width="142" height="156" rx="9"/>
<path class="dg-track dg-sw-s" d="M200 222V78"/>
<path class="dg-track dg-sw-c" d="M270 222C270 170 290 120 305 78"/>
</g>
<path class="dg-wire dg-thick dg-sw-rod" d="M264 150H334"/>
<rect class="dg-box dg-box-acc" x="336" y="139" width="60" height="22" rx="6"/>
<text class="dg-t dg-s dg-b" x="366" y="130" text-anchor="middle">${t('Actuator', 'Vérin')}</text>
<text class="dg-t dg-s dg-m" x="188" y="286" text-anchor="end">${t('Entry', 'Entrée')}</text>
<text class="dg-t dg-s dg-m" x="214" y="247">${t('Sliding table', 'Table mobile')}</text>
${lab(366, 181, [[PIN, 'DRV8871'], [PIN, 'IN1 21'], [PIN, 'IN2 22']], { a: 'middle' })}
<text class="dg-t dg-b" x="188" y="24" text-anchor="end">${t('Straight route', 'Voie directe')}</text>
<text class="dg-t dg-b" x="268" y="24">${t('Diverging route', 'Voie déviée')}</text>
<circle class="dg-led dg-led-l" cx="44" cy="120" r="8"/>
${lab(44, 144, [['dg-s', t('Left LED', 'LED gauche')], [PIN, 'GPIO 2']], { a: 'middle' })}
<circle class="dg-led dg-led-r" cx="44" cy="196" r="8"/>
${lab(44, 220, [['dg-s', t('Right LED', 'LED droite')], [PIN, 'GPIO 4']], { a: 'middle' })}`);

  const orders = `<div class="dg-ctrl" role="group" aria-label="${t('Orders to the module', 'Ordres au module')}" hidden>
<button type="button" class="dg-btn" data-sw="left">switch_left</button>
<button type="button" class="dg-btn" data-sw="right">switch_right</button>
<button type="button" class="dg-btn" data-sw="get">get_position</button>
</div>`;
  const panel = `<div class="dg-panel">
<dl class="dg-sig">
<div class="dg-row"><dt class="dg-k">${t('Phase', 'Phase')}</dt><dd class="dg-v" data-sig="phase">${t('Coast, no current', 'Roue libre, pas de courant')}</dd></div>
<div class="dg-row"><dt class="dg-k">IN1 <small>GPIO 21</small></dt><dd class="dg-v dg-level" data-sig="in1">0</dd></div>
<div class="dg-row"><dt class="dg-k">IN2 <small>GPIO 22</small></dt><dd class="dg-v dg-level" data-sig="in2">0</dd></div>
<div class="dg-row"><dt class="dg-k">${t('Position announced', 'Position annoncée')}</dt><dd class="dg-v" data-sig="pos">left</dd></div>
</dl>
</div>
<div class="dg-wide">
<div class="dg-truth" role="table" aria-label="${t('State of the two outputs for each order', 'État des deux sorties pour chaque ordre')}">
<div class="dg-row dg-head-row" role="row"><span role="columnheader">${t('Order', 'Ordre')}</span><span role="columnheader">IN1</span><span role="columnheader">IN2</span><span role="columnheader">${t('Time', 'Durée')}</span></div>
<div class="dg-row" role="row"><span role="rowheader"><code>switch_left</code></span><span role="cell">0</span><span role="cell">1</span><span role="cell">${t('1.1 s', '1,1 s')}</span></div>
<div class="dg-row" role="row"><span role="rowheader"><code>switch_right</code></span><span role="cell">1</span><span role="cell">0</span><span role="cell">${t('1.1 s', '1,1 s')}</span></div>
<div class="dg-row" role="row"><span role="rowheader">${t('At rest', 'Au repos')}</span><span role="cell">0</span><span role="cell">0</span><span role="cell">–</span></div>
</div>
<div class="dg-log">
<p class="dg-msg"><span class="dg-dir">${t('Server to module', 'Serveur vers module')}</span><code data-sig="cmd">{"type":"command", "data":{"command":"switch_left"}}</code></p>
<p class="dg-msg"><span class="dg-dir">${t('Module to server', 'Module vers serveur')}</span><code data-sig="res" role="status">{"type":"command_response", "command":"switch_left", "status":"success", "position":"left"}</code></p>
</div>
</div>`;

  return frame('switch', {
    split: true,
    title: t('The switch, seen from above', 'L\'aiguillage, vu de dessus'),
    badge: t('Development firmware 2.0.0', 'Firmware de développement 2.0.0'),
    body: orders + drawing + alt(t(
      'The left LED is on GPIO 2 and the right LED on GPIO 4. The DRV8871 driver runs the actuator from IN1 on GPIO 21 and IN2 on GPIO 22.',
      'La LED gauche est sur GPIO 2 et la LED droite sur GPIO 4. Le circuit DRV8871 pilote le vérin depuis IN1 sur GPIO 21 et IN2 sur GPIO 22.'
    )) + panel,
    attrs: `data-pos="left" data-led="left" data-l-run="${t('Actuator running, 1.1 s', 'Vérin en marche, 1,1 s')}" data-l-coast="${t('Coast, no current', 'Roue libre, pas de courant')}"`,
    note: t(
      'Principle drawing after the 3D views of the module, not to scale. According to the README, left is the diverging route and right the straight route. Which way the table really slides for each order is not documented. The firmware has no position sensor: it runs the actuator for 1.1 s, then announces the position it was asked for.',
      'Schéma de principe d\'après les vues 3D du module, sans échelle. D\'après le README, la gauche est la voie déviée et la droite la voie directe. Le sens réel de déplacement de la table pour chaque ordre n\'est pas documenté. Le firmware n\'a aucun capteur de position : il fait tourner le vérin 1,1 s, puis annonce la position demandée.'
    ),
  });
};

/* ------------------------------------------------------------------ */
/* Carte Switch Track v1.0 : chaîne d'alimentation                     */
/* ------------------------------------------------------------------ */

DIAGRAMS['board-power'] = (lang) => {
  const t = (en, fr) => pick(lang, en, fr);
  const a = 'url(#dg-bp-a)';
  const drawing = svg(400, 426, t('Power chain of the Switch Track board, from the USB-C socket and the cells to the ESP32 and the actuator', 'Chaîne d\'alimentation de la carte Switch Track, de la prise USB-C et des accus jusqu\'à l\'ESP32 et au vérin'), `${arrowDef('dg-bp-a')}
${box(13, 20, 180, 44, 'USB1 · USB-C', t('No power negotiation', 'Sans négociation'))}
${box(13, 100, 180, 44, 'U101 · BQ25886', t('Boost charger', 'Chargeur élévateur'))}
${box(13, 180, 180, 50, 'BT1 + BT2', t('2 × 18650, 6.0 to 8.4 V', '2 × 18650, 6,0 à 8,4 V'), 'dg-box-warn')}
${box(13, 266, 180, 50, 'F2 · F1 · Q3 · U7', t('Protections, 2 A e-fuse', 'Protections, fusible 2 A'))}
${box(211, 100, 177, 44, 'U3 · TPS2121', t('Selector, USB first', 'Sélecteur, USB d\'abord'))}
${box(211, 190, 177, 44, 'U4 · TPS62130', t('3.3 V regulator', 'Régulateur 3,3 V'))}
${box(211, 270, 177, 50, 'U1 · ESP32', t('+ CP2102N and inputs', '+ CP2102N et entrées'), 'dg-box-acc')}
${box(211, 370, 177, 50, 'U10 · DRV8876', t('H-bridge 1.1 A, to J1', 'Pont en H 1,1 A, vers J1'))}
<path class="dg-wire" marker-end="${a}" d="M100 64V100"/>
<path class="dg-wire" marker-end="${a}" d="M100 144V180"/>
<path class="dg-wire" marker-end="${a}" d="M100 230V266"/>
<path class="dg-wire" marker-end="${a}" d="M193 42H300V100"/>
<path class="dg-wire" marker-end="${a}" d="M193 291H202V132H211"/>
<path class="dg-wire" marker-end="${a}" d="M300 144V190"/>
<path class="dg-wire" marker-end="${a}" d="M300 234V270"/>
<path class="dg-wire" marker-end="${a}" d="M388 122H396V395H388"/>
<path class="dg-wire dg-dash" marker-end="${a}" d="M211 310H204V336H5V122H13"/>
<path class="dg-wire dg-dash dg-dash-s" d="M5 205H13"/>
<text class="dg-t dg-s dg-m" x="306" y="170">BUS</text>
<text class="dg-t dg-s dg-m" x="306" y="256">${t('3.3 V', '3,3 V')}</text>
<text class="dg-t dg-s dg-m" x="240" y="36">5 V</text>
${lab(8, 356, [
    ['dg-s dg-m', t('ESP32: measures each cell,', 'ESP32 : mesure chaque accu,')],
    ['dg-s dg-m', t('authorises the charge', 'autorise la charge')],
    [PIN, 'IO17, IO2'],
  ])}`);
  return frame('board-power', {
    title: t('Power chain of the board', 'Chaîne d\'alimentation de la carte'),
    badge: t('Design values, board not built', 'Valeurs de conception, carte non fabriquée'),
    body: drawing + alt(t(
      'USB1 (USB-C, 5 V) feeds the U101 charger (BQ25886) and the U3 source selector (TPS2121). U101 charges the cells BT1 and BT2, which reach U3 through the protections F2, F1, Q3 and U7. U3 gives the BUS, which feeds the 3.3 V regulator U4 (TPS62130) and the H-bridge U10 (DRV8876). U4 feeds the ESP32 U1. The ESP32 measures each cell and authorises the charge (IO17, IO2).',
      'USB1 (USB-C, 5 V) alimente le chargeur U101 (BQ25886) et le sélecteur de source U3 (TPS2121). U101 charge les accus BT1 et BT2, qui rejoignent U3 à travers les protections F2, F1, Q3 et U7. U3 donne le BUS, qui alimente le régulateur 3,3 V U4 (TPS62130) et le pont en H U10 (DRV8876). U4 alimente l\'ESP32 U1. L\'ESP32 mesure chaque accu et autorise la charge (IO17, IO2).'
    )),
    note: t(
      'Solid lines carry power. The dashed line is the watch the ESP32 keeps on the cells: it measures each one, and the charger only charges when it says so. BUS is about 4.8 V on USB and the cell voltage otherwise.',
      'Les traits pleins portent la puissance. Le trait pointillé est la surveillance des accus par l\'ESP32 : il mesure chacun, et le chargeur ne charge que s\'il l\'autorise. Le BUS vaut environ 4,8 V sur USB, et la tension des accus sinon.'
    ),
  });
};

/* Carte Switch Track v1.0 : plan des points de test, cotes du manuel. */
DIAGRAMS['board-map'] = (lang) => {
  const t = (en, fr) => pick(lang, en, fr);
  const X = (mm) => 40 + 3.4 * mm;
  const Y = (mm) => 246 - 3.4 * mm;
  const n1 = (v) => v.toFixed(1);
  // [nom, x mm, y mm, côté de l'étiquette]
  const points = [
    ['GND', 90.6, 48.5, 'l'], ['USB', 9.1, 54.4, 'r'], ['BUS', 87.0, 30.5, 'l'], ['3V3', 15.9, 12.1, 'l'],
    ['VBAT', 34.2, 23.0, 'r'], ['SYS', 16.2, 45.4, 'r'], ['B+', 56.0, 20.0, 'r'], ['MID', 26.1, 13.3, 'r'],
    ['B-', 26.2, 17.5, 'r'], ['EN', 28.0, 39.2, 'r'],
  ];
  const holes = [[4, 3.5], [96, 3.5], [4, 56.5], [96, 56.5]];
  const drawing = svg(400, 324, t('Top view of the board with its ten test points and four mounting holes', 'Vue de dessus de la carte avec ses dix points de test et ses quatre trous de fixation'), `
<rect class="dg-box dg-box-acc" x="20" y="120" width="20" height="50" rx="3"/>
<rect class="dg-box" x="40" y="42" width="340" height="204" rx="9"/>
${holes.map(([x, y]) => `<circle class="dg-hole" cx="${n1(X(x))}" cy="${n1(Y(y))}" r="5.4"/>`).join('')}
${points.map(([n, x, y, side]) => `<circle class="dg-tp" cx="${n1(X(x))}" cy="${n1(Y(y))}" r="4"/><text class="dg-t dg-s dg-mono" x="${n1(X(x) + (side === 'l' ? -8 : 8))}" y="${n1(Y(y) + 4)}"${side === 'l' ? ' text-anchor="end"' : ''}>${n}</text>`).join('')}
${lab(208, 33, [
    ['dg-s dg-m', t('Top edge: USB-C, BUTTONS, SENSOR 1,', 'Bord haut : USB-C, BUTTONS, SENSOR 1,')],
    ['dg-s dg-m', 'SENSOR 2, ACTUATOR'],
  ], { a: 'middle', up: true })}
${lab(208, 265, [
    ['dg-s dg-m', t('Bottom edge: 7 LEDs, OFF/ON switch,', 'Bord bas : 7 LED, interrupteur OFF/ON,')],
    ['dg-s dg-m', t('SWITCH button', 'bouton SWITCH')],
    ['dg-s dg-m', `100 × 60 mm, ${t('4 holes for M3 screws', '4 trous pour vis M3')}`],
    ['dg-s dg-m', t('Left: ESP32 antenna, 6 mm past the edge', 'À gauche : antenne de l\'ESP32, 6 mm hors carte')],
  ], { a: 'middle' })}`);
  return frame('board-map', {
    title: t('Test points and mounting holes', 'Points de test et trous de fixation'),
    badge: t('Design values, board not built', 'Valeurs de conception, carte non fabriquée'),
    body: drawing + alt(`${t('Test points:', 'Points de test :')} ${points.map(([n]) => n).join(', ')}.`),
    note: t(
      'Board seen from above, to scale. Test points and holes are placed at the coordinates of the manual. The manual gives no coordinates for the connectors, the LEDs or the antenna: only their edge is shown.',
      'Carte vue de dessus, à l\'échelle. Les points de test et les trous sont placés aux coordonnées du manuel. Le manuel ne donne pas de coordonnées pour les connecteurs, les LED ni l\'antenne : seul leur bord est indiqué.'
    ),
  });
};

/* ------------------------------------------------------------------ */
/* Lift connecté : squelette de firmware 0.1.0                         */
/* ------------------------------------------------------------------ */

DIAGRAMS.lift = (lang) => {
  const t = (en, fr) => pick(lang, en, fr);
  const drawing = svg(400, 288, t('Side view of the connected lift with its motor, its chain and its three sensors', 'Vue de côté du lift connecté avec son moteur, sa chaîne et ses trois capteurs'), `<g transform="translate(0 8)">
<path class="dg-wire dg-dash" d="M76 226 306 81"/>
<path class="dg-track" d="M8 214H70L300 69Q330 50 352 76L392 124"/>
<circle class="dg-pivot" cx="76" cy="236" r="11"/>
${lab(98, 236, [
    ['dg-b', t('Motor', 'Moteur')],
    [PIN, 'PWM 25 · DIR 26 · EN 27'],
    ['dg-s', `${t('Hall sensor on the shaft', 'Capteur Hall sur l\'arbre')} <tspan class="dg-mono dg-m" dx="0.12em">GPIO 34</tspan>`],
  ])}
<circle class="dg-sensor" cx="62" cy="196" r="5" data-on="1"/>
${lab(8, 184, [['dg-s', t('Bottom sensor', 'Capteur bas')], [PIN, 'GPIO 35']], { up: true })}
<circle class="dg-sensor" cx="318" cy="36" r="5" data-on="3"/>
${lab(318, 25, [['dg-s', t('Crest sensor', 'Capteur de crête')], [PIN, 'GPIO 32']], { a: 'middle', up: true })}
<text class="dg-t dg-s dg-m" x="156" y="198">${t('Chain', 'Chaîne')}</text>
<g class="dg-train"><rect x="-19" y="-15" width="38" height="11" rx="4"/></g>
<circle class="dg-led dg-led-run" cx="386" cy="176" r="6" data-on="2"/>
<text class="dg-t dg-s" x="374" y="176" dy="0.35em" text-anchor="end">${t('Running LED', 'LED marche')} <tspan class="dg-mono dg-m" dx="0.12em">GPIO 2</tspan></text>
<circle class="dg-led dg-led-fault" cx="386" cy="199" r="6" data-on="f"/>
<text class="dg-t dg-s" x="374" y="199" dy="0.35em" text-anchor="end">${t('Fault LED', 'LED défaut')} <tspan class="dg-mono dg-m" dx="0.12em">GPIO 4</tspan></text></g>`);
  const list = steps([
    ['0', 'IDLE', t('Chain stopped, no train.', 'Chaîne à l\'arrêt, pas de train.')],
    ['1', 'ENGAGED', t('The bottom sensor sees a train at the foot. The chain can take it.', 'Le capteur bas voit un train au pied. La chaîne peut le prendre.')],
    ['2', 'LIFTING', t('The motor ramps up over 500 ms to 60%. The Hall sensor gives one pulse per turn of the shaft.', 'Le moteur monte en 500 ms jusqu\'à 60 %. Le capteur Hall donne une impulsion par tour d\'arbre.')],
    ['3', 'CREST', t('The crest sensor sees the train. The chain slows down and lets it go.', 'Le capteur de crête voit le train. La chaîne ralentit et le lâche.')],
    ['4', 'IDLE', t('The train has left. The lift waits for the next one.', 'Le train est parti. Le lift attend le suivant.')],
    ['f', 'FAULT', t('No Hall pulse for 800 ms, or no crest after 20 s: the motor is cut.', 'Aucune impulsion Hall pendant 800 ms, ou pas de crête après 20 s : le moteur est coupé.')],
  ]);
  const extra = `<button type="button" class="dg-btn" data-dg-go="f">${t('Show a stall', 'Voir un blocage')}</button>`;
  return frame('lift', {
    stage: true,
    title: t('One climb, step by step', 'Une montée, étape par étape'),
    badge: t('Firmware skeleton 0.1.0, not a product', 'Squelette de firmware 0.1.0, pas un produit'),
    body: `<div class="dg-fig">${drawing}</div>${alt(t(
      'Pins: motor PWM 25, DIR 26, EN 27. Hall sensor on the shaft GPIO 34. Bottom sensor GPIO 35, crest sensor GPIO 32. Running LED GPIO 2, fault LED GPIO 4.',
      'Broches : moteur PWM 25, DIR 26, EN 27. Capteur Hall sur l\'arbre GPIO 34. Capteur bas GPIO 35, capteur de crête GPIO 32. LED marche GPIO 2, LED défaut GPIO 4.'
    ))}<div class="dg-panel">${stepper(lang, extra)}${list}</div>`,
    attrs: 'data-steps="5" data-step="0" data-durs="1400,1400,2600,1800,1400"',
    note: t(
      'Principle drawing, not to scale. Pins, states and settings are those written in the firmware skeleton. The speed loop and the stall detection are not coded yet.',
      'Schéma de principe, sans échelle. Les broches, les états et les réglages sont ceux écrits dans le squelette du firmware. La boucle de vitesse et la détection de blocage ne sont pas encore codées.'
    ),
  });
};

/* ------------------------------------------------------------------ */
/* Launch Track : squelette de firmware 0.1.0                          */
/* ------------------------------------------------------------------ */

DIAGRAMS.launch = (lang) => {
  const t = (en, fr) => pick(lang, en, fr);
  const drawing = svg(400, 264, t('Side view of the launch: a belt between two pulleys carries a catch car that takes the train', 'Vue de côté du launch : une courroie entre deux poulies porte un taquet qui emmène le train'), `
<path class="dg-track" d="M8 92H392"/>
<rect class="dg-belt" x="76" y="112" width="248" height="32" rx="16"/>
<circle class="dg-pivot" cx="92" cy="128" r="11"/>
<circle class="dg-pivot" cx="308" cy="128" r="11"/>
<g class="dg-catch"><rect x="-9" y="99" width="18" height="13" rx="3"/></g>
<g class="dg-train"><rect x="-22" y="70" width="44" height="13" rx="4"/></g>
<circle class="dg-sensor" cx="110" cy="56" r="5" data-on="2"/>
${lab(110, 41, [['dg-s', t('Train sensor', 'Capteur train')], [PIN, 'GPIO 33']], { a: 'middle', up: true })}
<circle class="dg-sensor" cx="334" cy="56" r="5" data-on="4"/>
${lab(334, 41, [['dg-s', t('Exit sensor', 'Capteur de sortie')], [PIN, 'GPIO 36']], { a: 'middle', up: true })}
<circle class="dg-sensor" cx="110" cy="164" r="5" data-on="1 2 6"/>
<text class="dg-t dg-s" x="124" y="164" dy="0.35em">${t('Catch car home', 'Taquet au repos')} <tspan class="dg-mono dg-m" dx="0.12em">GPIO 32</tspan></text>
${lab(8, 200, [
    ['dg-b', t('Motor and pulley', 'Moteur et poulie')],
    [PIN, 'PWM 25 · DIR 26 · EN 27'],
    ['dg-s', t('Encoder on the shaft', 'Codeur sur l\'arbre')],
    [PIN, 'A 34 · B 35'],
  ])}
<text class="dg-t dg-s dg-m" x="200" y="128" dy="0.35em" text-anchor="middle">${t('Toothed belt', 'Courroie crantée')}</text>
<g class="dg-leds"><circle class="dg-led dg-led-run" cx="386" cy="210" r="6" data-on="2"/>
<text class="dg-t dg-s" x="374" y="210" dy="0.35em" text-anchor="end">${t('Ready LED', 'LED prêt')} <tspan class="dg-mono dg-m" dx="0.12em">GPIO 2</tspan></text>
<circle class="dg-led dg-led-fault" cx="386" cy="233" r="6" data-on="f"/>
<text class="dg-t dg-s" x="374" y="233" dy="0.35em" text-anchor="end">${t('Fault LED', 'LED défaut')} <tspan class="dg-mono dg-m" dx="0.12em">GPIO 4</tspan></text></g>`);
  const list = steps([
    ['0', 'HOMING', t('At start-up the catch car looks for its home sensor.', 'Au démarrage, le taquet cherche son capteur de repos.')],
    ['1', 'IDLE', t('Catch car at home, zone clear.', 'Taquet au repos, zone libre.')],
    ['2', 'LOADED', t('A train is latched. The module waits for the order of the server.', 'Un train est accroché. Le module attend l\'ordre du serveur.')],
    ['3', 'LAUNCHING', t('Ramp from 0 to 85% in 700 ms. The encoder checks that the belt follows.', 'Rampe de 0 à 85 % en 700 ms. Le codeur vérifie que la courroie suit.')],
    ['4', 'RELEASED', t('The exit sensor sees the train. The belt slows down over 900 ms.', 'Le capteur de sortie voit le train. La courroie ralentit en 900 ms.')],
    ['5', 'RETURNING', t('The catch car creeps back at 30% to its home sensor.', 'Le taquet revient à 30 % jusqu\'à son capteur de repos.')],
    ['6', 'IDLE', t('Ready for the next train.', 'Prêt pour le train suivant.')],
    ['f', 'FAULT', t('Slip above 15%, no exit after 4 s, or no home after 6 s: everything is cut.', 'Glissement de plus de 15 %, pas de sortie après 4 s, ou pas de repos après 6 s : tout est coupé.')],
  ]);
  const extra = `<button type="button" class="dg-btn" data-dg-go="f">${t('Show a fault', 'Voir un défaut')}</button>`;
  return frame('launch', {
    stage: true,
    title: t('One launch, step by step', 'Un lancement, étape par étape'),
    badge: t('Firmware skeleton 0.1.0, not a product', 'Squelette de firmware 0.1.0, pas un produit'),
    body: `<div class="dg-fig">${drawing}</div>${alt(t(
      'Pins: motor PWM 25, DIR 26, EN 27. Encoder on the shaft A 34, B 35. Train sensor GPIO 33, exit sensor GPIO 36, catch car home GPIO 32. Ready LED GPIO 2, fault LED GPIO 4.',
      'Broches : moteur PWM 25, DIR 26, EN 27. Codeur sur l\'arbre A 34, B 35. Capteur train GPIO 33, capteur de sortie GPIO 36, taquet au repos GPIO 32. LED prêt GPIO 2, LED défaut GPIO 4.'
    ))}<div class="dg-panel">${stepper(lang, extra)}${list}</div>`,
    attrs: 'data-steps="7" data-step="0" data-durs="1600,1300,1600,1300,1300,2600,1300"',
    note: t(
      'Principle drawing, not to scale. Pins, states and settings are those written in the firmware skeleton. Reading the encoder, the speed loop and the slip detection are not coded yet.',
      'Schéma de principe, sans échelle. Les broches, les états et les réglages sont ceux écrits dans le squelette du firmware. La lecture du codeur, la boucle de vitesse et la détection de glissement ne sont pas encore codées.'
    ),
  });
};

/* Launch Track : profil de vitesse prévu. */
DIAGRAMS['launch-profile'] = (lang) => {
  const t = (en, fr) => pick(lang, en, fr);
  const drawing = svg(400, 208, t('Planned belt speed during one launch: up to 85 percent in 700 milliseconds, down in 900 milliseconds, then back at 30 percent', 'Vitesse de courroie prévue pendant un lancement : montée à 85 pour cent en 700 millisecondes, descente en 900 millisecondes, puis retour à 30 pour cent'), `
<path class="dg-axis" d="M44 14V176"/>
<path class="dg-axis" d="M44 110H392"/>
<path class="dg-grid" d="M44 34H392M44 137H392"/>
<text class="dg-t dg-s dg-m" x="40" y="38" text-anchor="end">${t('85%', '85 %')}</text>
<text class="dg-t dg-s dg-m" x="40" y="114" text-anchor="end">0</text>
<text class="dg-t dg-s dg-m" x="40" y="141" text-anchor="end">${t('−30%', '−30 %')}</text>
<path class="dg-curve" d="M44 110 114 34"/>
<path class="dg-curve dg-dash" d="M114 34H170"/>
<path class="dg-curve" d="M170 34 260 110"/>
<path class="dg-curve dg-dash" d="M260 110 272 137H352L364 110"/>
<path class="dg-grid" d="M114 40V176M170 40V176M260 114V176"/>
<path class="dg-tick" d="M44 182V190M114 182V190M44 186H114M170 182V190M260 182V190M170 186H260"/>
<text class="dg-t dg-s" x="79" y="204" text-anchor="middle">700 ms</text>
<text class="dg-t dg-s" x="215" y="204" text-anchor="middle">900 ms</text>
<text class="dg-t dg-s dg-m" x="142" y="26" text-anchor="middle">${t('until the exit', 'jusqu\'à la sortie')}</text>
<text class="dg-t dg-s dg-m" x="312" y="156" text-anchor="middle">${t('back to home', 'retour au repos')}</text>`);
  return frame('launch-profile', {
    title: t('Planned belt speed', 'Vitesse de courroie prévue'),
    badge: t('Design values from the firmware skeleton', 'Valeurs de conception du squelette de firmware'),
    body: drawing,
    note: t(
      'Solid lines are the two ramps fixed by the settings. Dashed parts have no fixed length: they end when a sensor answers, within 4 s for the exit and 6 s for the return.',
      'Les traits pleins sont les deux rampes fixées par les réglages. Les parties en pointillé n\'ont pas de durée fixe : elles finissent quand un capteur répond, en 4 s au plus pour la sortie et 6 s pour le retour.'
    ),
  });
};

/* ------------------------------------------------------------------ */
/* Smoke Machine : spécification 0.1.0-alpha                           */
/* ------------------------------------------------------------------ */

DIAGRAMS.smoke = (lang) => {
  const t = (en, fr) => pick(lang, en, fr);
  const a = 'url(#dg-sm-a)';
  const drawing = svg(400, 240, t('Wiring of the smoke module: GPIO 18 drives the gate of a MOSFET that switches the negative wire of the smoke machine', 'Câblage du module de fumée : GPIO 18 commande la grille d\'un MOSFET qui commute le fil négatif de la machine à fumée'), `${arrowDef('dg-sm-a')}
${box(12, 60, 96, 60, 'ESP32', 'GPIO 18', 'dg-box-acc')}
${box(152, 66, 90, 48, 'MOSFET', t('N-channel', 'canal N'))}
${box(240, 10, 156, 54, t('Smoke machine', 'Machine à fumée'), t('heater and fan', 'chauffe, ventilateur'), 'dg-box-warn')}
${box(250, 112, 146, 48, t('Machine supply', 'Alim. machine'), '')}
<path class="dg-wire" marker-end="${a}" d="M108 90H152"/>
<text class="dg-t dg-s dg-m" x="129" y="83" text-anchor="middle">${t('gate', 'grille')}</text>
<path class="dg-wire" d="M197 66V37H240"/>
<text class="dg-t dg-s dg-m" x="190" y="42" text-anchor="end">${t('drain to machine −', 'drain vers machine −')}</text>
<path class="dg-wire" d="M372 64V112"/>
<text class="dg-t dg-s dg-m" x="366" y="94" text-anchor="end">+</text>
<path class="dg-wire" d="M197 114V200"/>
<text class="dg-t dg-s dg-m" x="190" y="140" text-anchor="end">source</text>
<path class="dg-wire" d="M60 120V200"/>
<path class="dg-wire" d="M336 160V200"/>
<text class="dg-t dg-s dg-m" x="330" y="182" text-anchor="end">−</text>
<path class="dg-wire dg-thick" d="M30 200H388"/>
<text class="dg-t dg-b" x="200" y="222" text-anchor="middle">${t('Common ground', 'Masse commune')}</text>`);
  const panel = `<div class="dg-panel">
<label class="dg-field" hidden><span>${t('Duration asked', 'Durée demandée')} <b data-smoke-val>10 s</b></span>
<input type="range" min="1" max="30" step="1" value="10" data-smoke-range aria-label="${t('Duration asked, in seconds', 'Durée demandée, en secondes')}"></label>
<svg class="dg-svg dg-bar" viewBox="9 0 302 64" role="img" aria-label="${t('Heater on time against the 15 second limit', 'Durée de chauffe face à la limite de 15 secondes')}">
<defs><clipPath id="dg-sm-bar"><rect x="10" y="16" width="300" height="18" rx="5"/></clipPath></defs>
<rect class="dg-barbg" x="10" y="16" width="300" height="18" rx="5"/>
<rect class="dg-barover" x="160" y="16" width="0" height="18" clip-path="url(#dg-sm-bar)" data-smoke-over/>
<rect class="dg-barfill" x="10" y="16" width="100" height="18" rx="5" data-smoke-fill/>
<path class="dg-limit" d="M160 8V42"/>
<text class="dg-t dg-s dg-m" x="10" y="58">0</text>
<text class="dg-t dg-s dg-b" x="160" y="58" text-anchor="middle">15 s</text>
<text class="dg-t dg-s dg-m" x="310" y="58" text-anchor="end">30 s</text>
</svg>
<p class="dg-result" role="status" data-smoke-out data-l-ok="${t('Heater on for {n} s, then back to READY.', 'Chauffe pendant {n} s, puis retour à READY.')}" data-l-cut="${t('{n} s asked. The heater is never on for more than 15 s.', '{n} s demandées. La résistance ne chauffe jamais plus de 15 s.')}">${t('Heater on for 10 s, then back to READY.', 'Chauffe pendant 10 s, puis retour à READY.')}</p>
</div>`;
  return frame('smoke', {
    split: true,
    title: t('Wiring and the 15 second limit', 'Câblage et limite de 15 secondes'),
    badge: t('Specification 0.1.0-alpha, firmware not written', 'Spécification 0.1.0-alpha, firmware non écrit'),
    body: drawing + alt(t(
      'GPIO 18 goes to the gate of the N-channel MOSFET. Its drain goes to the negative wire of the smoke machine, its source to the common ground. The machine takes its positive wire from its own supply. The ESP32, the MOSFET and the supply share the same ground.',
      'GPIO 18 va à la grille du MOSFET canal N. Son drain va au fil négatif de la machine à fumée, sa source à la masse commune. La machine prend son fil positif sur sa propre alimentation. L\'ESP32, le MOSFET et l\'alimentation partagent la même masse.'
    )) + panel,
    note: t(
      'The ESP32 gives no power to the machine: it only switches it. The specification does not say whether a request above 15 s is refused or shortened. In both cases the heater stops at 15 s.',
      'L\'ESP32 ne fournit aucune puissance à la machine : il la commute seulement. La spécification ne dit pas si une demande de plus de 15 s est refusée ou raccourcie. Dans les deux cas la résistance s\'arrête à 15 s.'
    ),
  });
};

/* ------------------------------------------------------------------ */
/* Module audio : firmware 0.0.0                                       */
/* ------------------------------------------------------------------ */

DIAGRAMS.audio = (lang) => {
  const t = (en, fr) => pick(lang, en, fr);
  const spi = [['CS', '13', 122], ['MOSI', '23', 174], ['MISO', '19', 226], ['SCK', '18', 278]];
  const i2s = [['BCLK', '26', 146], ['LRC', '25', 198], ['DIN', '22', 250]];
  const drawing = svg(400, 360, t('Wiring of the audio module: the microSD card on the SPI bus, the amplifier on the I2S bus', 'Câblage du module audio : la carte microSD sur le bus SPI, l\'amplificateur sur le bus I2S'), `
${box(110, 12, 214, 44, t('microSD card', 'Carte microSD'), t('SPI bus', 'bus SPI'))}
${box(100, 140, 234, 64, 'ESP32', '', 'dg-box-acc')}
${box(124, 288, 172, 48, 'MAX98357', t('I2S amplifier', 'amplificateur I2S'))}
${spi.map(([n, p, x]) => `<path class="dg-wire" d="M${x} 56V140"/><text class="dg-t dg-s" x="${x + 4}" y="74">${n}</text><text class="dg-t dg-s dg-mono dg-m" x="${x + 4}" y="132">${p}</text>`).join('')}
${i2s.map(([n, p, x]) => `<path class="dg-wire dg-wire-acc" d="M${x} 204V288"/><text class="dg-t dg-s dg-mono dg-m" x="${x + 4}" y="221">${p}</text><text class="dg-t dg-s" x="${x + 4}" y="280">${n}</text>`).join('')}
<text class="dg-t dg-s dg-m" x="114" y="132" text-anchor="end">GPIO</text>
<text class="dg-t dg-s dg-m" x="138" y="221" text-anchor="end">GPIO</text>
<circle class="dg-led dg-led-run on" cx="40" cy="172" r="7"/>
<path class="dg-wire" d="M47 172H100"/>
${lab(40, 197, [['dg-s', t('Status LED', 'LED d\'état')], [PIN, 'GPIO 2']], { a: 'middle' })}
<path class="dg-wire" d="M296 312H332"/>
<path class="dg-box" d="M332 302h12l16-12v44l-16-12h-12z"/>
<text class="dg-t dg-s" x="348" y="354" text-anchor="middle">${t('Speaker', 'Haut-parleur')}</text>`);
  return frame('audio', {
    title: t('Two buses on separate pins', 'Deux bus sur des broches séparées'),
    badge: t('Firmware 0.0.0', 'Firmware 0.0.0'),
    body: drawing + alt(t(
      'SPI bus of the microSD card: CS 13, MOSI 23, MISO 19, SCK 18. I2S bus of the MAX98357 amplifier: BCLK 26, LRC 25, DIN 22. Status LED on GPIO 2.',
      'Bus SPI de la carte microSD : CS 13, MOSI 23, MISO 19, SCK 18. Bus I2S de l\'amplificateur MAX98357 : BCLK 26, LRC 25, DIN 22. LED d\'état sur GPIO 2.'
    )),
    note: t(
      'Pin numbers are those of the firmware. The sound stays digital up to the amplifier. The speaker and the supply of the amplifier are not documented.',
      'Les numéros de broche sont ceux du firmware. Le son reste numérique jusqu\'à l\'amplificateur. Le haut-parleur et l\'alimentation de l\'amplificateur ne sont pas documentés.'
    ),
  });
};

/* ------------------------------------------------------------------ */
/* WiFi Manager 2.0.0 : le bouton de secours                           */
/* ------------------------------------------------------------------ */

DIAGRAMS['wifi-button'] = (lang) => {
  const t = (en, fr) => pick(lang, en, fr);
  const x = (s) => 20 + 45 * s;
  const drawing = svg(400, 94, t('Effect of the button by hold time: 2 to 5 seconds opens the setup page, 5 seconds or more erases the stored network', 'Effet du bouton selon la durée d\'appui : 2 à 5 secondes ouvre la page de réglage, 5 secondes ou plus efface le réseau enregistré'), `
<rect class="dg-zone dg-zone-0" x="${x(0) + 1}" y="36" width="${x(2) - x(0) - 2}" height="34" rx="6"/>
<rect class="dg-zone dg-zone-1" x="${x(2) + 1}" y="36" width="${x(5) - x(2) - 2}" height="34" rx="6"/>
<rect class="dg-zone dg-zone-2" x="${x(5) + 1}" y="36" width="${x(8) - x(5) - 2}" height="34" rx="6"/>
<text class="dg-t dg-s dg-b" x="${(x(2) + x(5)) / 2}" y="53" dy="0.35em" text-anchor="middle">${t('Setup page', 'Page de réglage')}</text>
<text class="dg-t dg-s dg-b" x="${(x(5) + x(8)) / 2}" y="53" dy="0.35em" text-anchor="middle">${t('Erase network', 'Efface le réseau')}</text>
<text class="dg-t dg-s dg-m" x="${x(0)}" y="89">0</text>
<text class="dg-t dg-s dg-m" x="${x(2)}" y="89" text-anchor="middle">2 s</text>
<text class="dg-t dg-s dg-m" x="${x(5)}" y="89" text-anchor="middle">5 s</text>
<text class="dg-t dg-s dg-m" x="${x(8)}" y="89" text-anchor="end">${t('and more', 'et plus')}</text>
<g class="dg-cursor" data-wifi-cursor transform="translate(${x(3)} 0)"><path class="dg-needle" d="M0 16V36"/><circle class="dg-knob" cx="0" cy="13" r="6"/></g>`, 19);
  const panel = `<div class="dg-panel"><label class="dg-field" hidden><span>${t('Hold the button for', 'Appui maintenu pendant')} <b data-wifi-val>3 s</b></span>
<input type="range" min="0" max="8" step="0.5" value="3" data-wifi-range aria-label="${t('Hold time in seconds', 'Durée d\'appui en secondes')}"></label>
<p class="dg-result" role="status" data-wifi-out data-l-0="${t('Under 2 s: no effect is documented.', 'Moins de 2 s : aucun effet documenté.')}" data-l-1="${t('The setup page reopens. Nothing is erased.', 'La page de réglage se rouvre. Rien n\'est effacé.')}" data-l-2="${t('The stored network is erased. The module starts again blank.', 'Le réseau enregistré est effacé. Le module repart à zéro.')}">${t('Between 2 and 5 s the setup page reopens and nothing is erased. From 5 s the stored network is erased.', 'Entre 2 et 5 s, la page de réglage se rouvre et rien n\'est effacé. À partir de 5 s, le réseau enregistré est effacé.')}</p></div>`;
  return frame('wifi-button', {
    title: t('What the button does, by hold time', 'Ce que fait le bouton, selon la durée d\'appui'),
    badge: 'WiFi Manager 2.0.0',
    body: drawing + panel,
    note: t('Button on GPIO 0, marked BOOT on a development board.', 'Bouton sur GPIO 0, marqué BOOT sur une carte de développement.'),
  });
};

/* ------------------------------------------------------------------ */
/* Protocole : module et serveur                                       */
/* ------------------------------------------------------------------ */

DIAGRAMS.protocol = (lang) => {
  const t = (en, fr) => pick(lang, en, fr);
  const a = 'url(#dg-pr-a)';
  // [étape, y, sens, étiquette]. Côte à côte avec les étapes, la feuille de style
  // écarte les messages : les lignes de vie continuent sous le cadre pour suivre.
  const msgs = [
    ['0', 92, 'r', t('WebSocket on /esp32', 'WebSocket sur /esp32')],
    ['1', 156, 'r', 'module_identify'],
    ['2', 220, 'l', 'connected'],
    ['3', 284, 'l', 'ping'],
    ['4', 348, 'r', 'pong'],
    ['5', 412, 'l', 'command'],
    ['6', 476, 'r', 'command_response'],
    ['7', 540, 'r', 'heartbeat · telemetry'],
  ];
  const drawing = svg(400, 562, t('Sequence of messages between a module and the server', 'Suite des messages entre un module et le serveur'), `${arrowDef('dg-pr-a')}
${box(20, 12, 120, 36, t('Module', 'Module'), '', 'dg-box-acc')}
${box(260, 12, 120, 36, t('Server', 'Serveur'), '')}
<path class="dg-wire dg-life dg-dash" d="M80 48V1000M320 48V1000"/>
${msgs.map(([s, y, dir, label], i) => `<g class="dg-msgline" data-on="${s}"><path class="dg-wire" marker-end="${a}" d="${dir === 'r' ? `M84 ${y}H316` : `M316 ${y}H84`}"/><text class="dg-t dg-s dg-b" x="${dir === 'r' ? 92 : 308}" y="${y - 8}"${dir === 'r' ? '' : ' text-anchor="end"'}>${i + 1}</text><text class="dg-t dg-mono" x="${dir === 'r' ? 112 : 288}" y="${y - 8}"${dir === 'r' ? '' : ' text-anchor="end"'}>${label}</text></g>`).join('')}`, 19);
  const list = steps([
    ['0', '1', t('The module opens a plain WebSocket on the <code>/esp32</code> path of the server.', 'Le module ouvre un WebSocket simple sur le chemin <code>/esp32</code> du serveur.')],
    ['1', '2', t('It gives its ID, its secret, its type and its state. Without this message within 10 s, the server closes the link.', 'Il donne son identifiant, son secret, son type et son état. Sans ce message dans les 10 s, le serveur ferme la liaison.')],
    ['2', '3', t('The server checks the ID and the secret, answers <code>authenticated</code> and marks the module online.', 'Le serveur vérifie l\'identifiant et le secret, répond <code>authenticated</code> et passe le module en ligne.')],
    ['3', '4', t('Every 6 s the server sends a <code>ping</code> with a timestamp.', 'Toutes les 6 s, le serveur envoie un <code>ping</code> avec un horodatage.')],
    ['4', '5', t('The module answers <code>pong</code> with the same timestamp. Without an answer within 2 s, the server drops the module.', 'Le module répond <code>pong</code> avec le même horodatage. Sans réponse dans les 2 s, le serveur déconnecte le module.')],
    ['5', '6', t('An order from the Web App arrives. The name of the command is in <code>data.command</code>.', 'Un ordre de la Web App arrive. Le nom de la commande est dans <code>data.command</code>.')],
    ['6', '7', t('The module carries it out and answers with a status, <code>success</code> or <code>unknown_command</code>.', 'Le module l\'exécute et répond avec un statut, <code>success</code> ou <code>unknown_command</code>.')],
    ['7', '8', t('At regular intervals the module sends its uptime and its state.', 'À intervalles réguliers, le module envoie sa durée de marche et son état.')],
  ]);
  return frame('protocol', {
    split: true,
    title: t('A module and the server, message by message', 'Un module et le serveur, message par message'),
    badge: t('Web App 0.1.0', 'Web App 0.1.0'),
    body: `${stepper(lang)}${drawing}<div class="dg-panel">${list}</div>`,
    attrs: 'data-steps="8" data-step="0" data-durs="1500,1700,1700,1500,1500,1700,1700,1700"',
  });
};

/* Plan coté du Legacy Plus : vue de dessus et élévation, en millimètres. Les contours viennent de la scène 3D
   (data/scenes/plan-plus.py) ; ici on ne pose que les cotes, les lettres et les numéros des supports. */
DIAGRAMS['legacy-plus'] = (lang) => {
  const plan = require('../data/plans/legacy-plus.json');
  const t = (en, fr) => pick(lang, en, fr);
  const { low, high, before } = plan.size;
  const mm = (v) => `${String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, lang === 'fr' ? '\u202f' : ',')} mm`;
  const west = -high[0], east = -low[0], north = -high[2], south = -low[2];
  const text = (x, y, cls, value, a = 'middle') => `<text class="${cls}" x="${x}" y="${y}" dy=".35em" text-anchor="${a}">${value}</text>`;
  /* Une cote : deux attaches, la ligne, la valeur sur un fond qui la coupe. */
  const across = (x1, x2, y, value) => `<path class="pl-dim" d="M${x1} ${y - 12}v24M${x2} ${y - 12}v24M${x1} ${y}H${x2}"/>${text((x1 + x2) / 2, y, 'pl-size', value)}`;
  const upright = (x, y1, y2, value) => `<path class="pl-dim" d="M${x - 12} ${y1}h24M${x - 12} ${y2}h24M${x} ${y1}V${y2}"/><g transform="translate(${x} ${(y1 + y2) / 2}) rotate(-90)">${text(0, 0, 'pl-size', value)}</g>`;
  const mark = (n, x, y) => `<circle class="pl-mark" cx="${x}" cy="${y}" r="21"/>${text(x, y, 'pl-num', n)}`;
  const view = (x, y, w, h, label, inner) => `<div class="pl-scroll" tabindex="0" role="region" aria-label="${label}"><svg class="pl-svg" viewBox="${x} ${y} ${w} ${h}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${inner}</svg></div>`;
  const LEFT = west - 90, WIDE = east - west + 120;

  const defs = `<defs>${Object.entries(plan.shapes).map(([id, d]) => `<path id="pl-${id}" d="${d}"/>`).join('')}</defs>`;
  const pieces = plan.top.pieces.map(([m, x, y, a, box]) => `<use class="pl-${box}" href="#pl-${m}" transform="translate(${x} ${y}) rotate(${a})"/>`).join('');
  const letters = plan.top.letters.map(([l, x, y, box, kind]) => text(x, y, `pl-letter pl-on-${box}${kind === 'foot' ? ' pl-small' : ''}`, l)).join('');
  const top = view(LEFT, north - 125, WIDE, south - north + 155, t('Top view of the Legacy Plus layout, with the letter of each platform', 'Vue de dessus du circuit Legacy Plus, avec la lettre de chaque plateforme'),
    `${defs}${pieces}<path class="pl-over" d="${plan.top.over.kit}"/><path class="pl-over" d="${plan.top.over.height}"/><path class="pl-rail" d="${plan.top.rails}"/>${letters}
${[[1, -270.6, 112], [2, -333.6, -138], [3, -610, -138], [4, -791, 44], [5, -952, 122], [6, -946, -100], [7, -784, -138]].map((m) => mark(...m)).join('')}
${across(west, east, north - 92, mm(high[0] - low[0]))}${upright(west - 50, north, south, mm(high[2] - low[2]))}`);

  const roof = -high[1];
  const side = view(LEFT, roof - 45, WIDE, -roof + 130, t('Side view of the Legacy Plus layout', 'Vue de côté du circuit Legacy Plus'),
    `<path class="pl-ground" d="M${west - 20} 0H${east + 20}"/><path class="pl-kit" d="${plan.side.bodies.kit}"/><path class="pl-height" d="${plan.side.bodies.height}"/><path class="pl-length" d="${plan.side.bodies.length}"/><path class="pl-spine" d="${plan.side.spine}"/><path class="pl-rail" d="${plan.side.rails}"/>
${[[1, -310, -160], [2, -436, -200], [3, -506, -255], [4, -791, -75], [5, -1000, -150], [6, -900, -60], [7, -735, -135]].map((m) => mark(...m)).join('')}
${across(west, east, 55, mm(high[0] - low[0]))}${upright(west - 50, roof, 0, mm(high[1]))}`);

  const key = (cls, name) => `<li><span class="pl-key pl-key-${cls}"></span>${name}</li>`;
  const row = (name, a, b) => `<tr><th scope="row">${name}</th><td>${a}</td><td>${b}</td></tr>`;
  return `<figure class="pl" data-plan aria-label="${t('Layout plan', 'Plan du circuit')}"><ul class="pl-keys">${key('kit', 'Legacy Kit')}${key('height', 'Height Expansion')}${key('length', 'Length Expansion')}</ul>
<p class="pl-name">${t('Top view', 'Vue de dessus')}</p>${top}<p class="pl-name">${t('Side view', 'Vue de côté')}</p>${side}
<table class="pl-table"><thead><tr><th></th><th scope="col">Legacy Kit</th><th scope="col">Legacy Plus</th></tr></thead><tbody>
${row(t('Length', 'Longueur'), mm(before.high[0] - before.low[0]), mm(high[0] - low[0]))}
${row(t('Depth', 'Profondeur'), mm(before.high[2] - before.low[2]), mm(high[2] - low[2]))}
${row(t('Height', 'Hauteur'), mm(before.high[1]), mm(high[1]))}
</tbody></table></figure>`;
};

function render(name, lang) {
  const draw = DIAGRAMS[name];
  if (!draw) return `<p class="callout callout-todo">Diagram “${name}” is missing.</p>`;
  return draw(lang === 'fr' ? 'fr' : 'en');
}

module.exports = { render, DIAGRAMS };
