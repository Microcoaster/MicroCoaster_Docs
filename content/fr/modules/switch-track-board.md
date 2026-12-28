---
title: Carte Switch Track v1.0
nav: Carte Switch Track
description: La carte de commande de l'aiguillage. Chaîne d'alimentation, valeurs électriques, connecteurs, points de test, broches de l'ESP32, détecteurs compatibles et règles de sécurité, d'après son manuel technique.
forum: switch-track
status: prototype
photo: t-pcb
updated: 2026-12-27
---

:::warning Conçue, non fabriquée
La carte Switch Track v1.0 a été conçue et relue. Aucune carte n'a encore été fabriquée. Toutes les valeurs de cette page sont des valeurs de conception, calculées d'après le schéma et les notices des composants. Aucune n'a été mesurée.
:::

## Fonctionnement

La carte commande un aiguillage par un vérin électrique linéaire à deux fils, équipé de ses propres fins de course. Elle fonctionne sur deux accus 18650 qu'elle recharge elle-même par sa prise USB-C, ou directement sur l'USB. Un ESP32 assure la commande, la surveillance des accus et la liaison Wi-Fi.

::diagram board-power

### Alimentation

Quand l'USB est branché, la carte fonctionne sur l'USB et charge les accus. Sans USB, elle passe sur les accus, sans coupure. Le sélecteur le fait seul, et l'USB est prioritaire.

L'interrupteur OFF / ON arrête le régulateur 3,3 V et le fusible électronique côté accus. Le chargeur et le côté USB restent sous tension tant que l'USB est branché.

Sur USB seul, le vérin reçoit environ 4,8 V et se déplace plus lentement.

### Pourquoi la charge a besoin du firmware

Le chargeur ne voit que la tension totale des deux accus. Il ne peut pas voir un accu vide à côté d'un accu plein. L'ESP32 mesure chaque accu et donne l'autorisation de charger, par deux lignes indépendantes, toutes deux bloquées par défaut.

| IO17 | IO2 | Charge | Témoin du chargeur sur IO21 |
| --- | --- | --- | --- |
| 0 | 0 | Bloquée | Jamais à 0 fixe |
| 1 | 0 | Bloquée, suspendue | Clignote |
| 0 | 1 | Bloquée, chargeur arrêté | À 1 fixe |
| 1 | 1 | Autorisée | À 0 pendant la charge |

ESP32 éteint, en remise à zéro, en téléversement, ou interrupteur sur OFF : les deux lignes sont à 0 et la charge est impossible. Aucune panne unique d'un composant ne permet une charge sans surveillance.

Une conséquence : après l'insertion des accus, ou après une coupure de sécurité, la protection reste ouverte et la carte ne démarre pas sur accus seuls. Branchez l'USB, interrupteur sur ON. Une carte dont l'ESP32 n'a jamais été programmé ne peut pas réveiller la protection.

## Caractéristiques

| | |
| --- | --- |
| Microcontrôleur | ESP32-WROOM-32E, 8 Mo de mémoire flash, Wi-Fi 2,4 GHz, antenne intégrée |
| Alimentation | USB-C 5 V sans négociation de puissance, et deux accus 18650 en série, 6,0 à 8,4 V |
| Charge | Chargeur élévateur intégré, protection, équilibrage, sonde de température, double autorisation par l'ESP32 |
| Sortie vérin | Pont en H, deux sens, 1,1 A maximum, mesure du courant |
| Entrées | 1 bouton sur la carte, 2 boutons déportés, 2 détecteurs de passage |
| Voyants | 7 LED |
| Programmation | USB-C, convertisseur USB-série CP2102N, mode téléversement automatique |
| Circuit imprimé | 100 × 60 mm, 4 couches, 1,6 mm d'épaisseur, 189 composants |
| Fixation | 4 trous pour vis M3 |

### Valeurs électriques

| Paramètre | Min | Typique | Max | Remarque |
| --- | --- | --- | --- | --- |
| Tension d'entrée USB | 4,75 V | 5,0 V | 5,25 V | Chargeur ou port capable de 2 A conseillé |
| Courant d'entrée du chargeur | | | 0,93 A | |
| Tension des accus, deux en série | 6,0 V | 7,4 V | 8,4 V | |
| Seuil de démarrage sur accus | 6,27 V | 6,65 V | 7,04 V | Dépend de la carte |
| Tension du BUS | 4,5 V | | 8,4 V | Environ 4,8 V sur USB, tension des accus sinon |
| Limite de courant du sélecteur | | 2,2 A | | |
| Fusible électronique, côté accus | | 2 A | | |
| Tension 3,3 V | 3,2 V | 3,3 V | 3,45 V | Plage d'acceptation de la fiche de tests |
| Repos, interrupteur sur OFF | 50 µA | | 70 µA | Pris sur les accus, environ 40 mAh par mois |

| Charge | Valeur |
| --- | --- |
| Fin de charge | 8,4 V, soit 4,2 V par accu |
| Courant de charge côté accus | Environ 0,5 A, à confirmer |
| Charge complète | 5 à 6 heures, estimation |
| Charge autorisée | Entre 2 et 45 °C, mesurés près des accus |
| Courant réduit | En dessous de 8 °C |
| Tension de charge limitée à 4,0 V par accu | Au-dessus de 33 °C |

| Sortie vérin | Valeur |
| --- | --- |
| Tension de sortie | La tension du BUS : jusqu'à 8,4 V sur accus, environ 4,8 V sur USB |
| Tension moyenne à appliquer | 6 V, à limiter par le firmware en découpage |
| Limite de courant | 1,1 A |
| Mesure du courant | 2,2 V par ampère, sur IO36 |

| Entrées des détecteurs | Valeur |
| --- | --- |
| Type | Contact à la masse, rappel de 47 kΩ au 3,3 V, active à 0 |
| Filtre | Environ 0,5 ms |
| Tension admise par erreur sur un fil de signal | 8,4 V, sans dégât |
| Alimentation des détecteurs, broche 3V | 2,9 à 3,1 V, 60 mA au total |

### Dimensions

::diagram board-map

| | |
| --- | --- |
| Carte | 100 × 60 mm, 1,6 mm d'épaisseur, coins arrondis |
| Trous de fixation | Quatre, pour vis M3, à 4 mm des bords gauche et droit et à 3,5 mm des bords haut et bas |
| Antenne | Dépasse du bord gauche de 6 mm, volontairement. Ni métal ni câble à proximité |
| Hauteur sous la carte | 14,9 mm pour les logements d'accus. Prévoir des entretoises plus hautes |

## Câblage et composants

Les connecteurs sont sur le bord haut, ouvertures vers l'extérieur.

Le rendu de la carte montre des gravures en français : BOUTONS, DETECTEUR 1, DETECTEUR 2, VERIN, ARRET et MARCHE, ALIM. Cette page reprend ces noms. Seules les deux positions de l'interrupteur sont notées OFF et ON.

| Gravure | Type | Usage |
| --- | --- | --- |
| USB1 | USB-C | Alimentation 5 V, charge, programmation. Un câble transmettant les données est obligatoire pour programmer |
| J2 BOUTONS | JST XH, 4 contacts, pas de 2,5 mm | Deux boutons déportés, A et B |
| J3 DETECTEUR 1, J4 DETECTEUR 2 | Borniers à vis, 3 contacts, pas de 3,5 mm | Détecteurs de passage |
| J1 VERIN | Bornier à vis, 2 contacts, pas de 5 mm | Le vérin linéaire |
| BT1, BT2 | Dessous | Un accu 18650 chacun, tête-bêche |

### BOUTONS

| Gravure | Fonction | Broche ESP32 |
| --- | --- | --- |
| B | Bouton déporté B, contact vers G | IO19 |
| A | Bouton déporté A, contact vers G | IO18 |
| 3V | Sortie protégée d'environ 3 V, pour un voyant de bouton par exemple | |
| G | Masse | |

### DETECTEUR 1 et DETECTEUR 2

| Gravure | Fonction | Broche ESP32 |
| --- | --- | --- |
| S | Signal du détecteur, actif à 0 | IO14 pour DETECTEUR 1, IO5 pour DETECTEUR 2 |
| 3V | Alimentation du détecteur, environ 3 V | |
| G | Masse | |

### VERIN

La borne de gauche est la sortie OUT2 du pont en H, la borne de droite est OUT1. Pour inverser le sens de déplacement, croisez les deux fils ou changez-le dans le firmware.

### Commandes et voyants

| Gravure | Fonction |
| --- | --- |
| ARRET MARCHE | Interrupteur général à glissière. Sur OFF, le 3,3 V est coupé, l'ESP32 est arrêté et la charge est impossible |
| AIG, la suite est masquée sur le rendu | Bouton de commande locale de l'aiguillage, lu sur IO4. Nommé bouton AIG sur cette page |
| RESET | Redémarre l'ESP32 |
| BOOT | Mode téléversement. Inutile en temps normal, le passage en mode téléversement est automatique |

Les sept LED sont sur le bord bas, de gauche à droite. Les cinq LED pilotées par l'ESP32 s'allument quand leur broche est à 0.

| LED | Couleur | Commandée par | Signification |
| --- | --- | --- | --- |
| ALIM | Blanc | Le 3,3 V | Carte alimentée, interrupteur sur ON |
| CHARGE | Rouge | Le chargeur | Fixe : charge en cours. Éteinte : charge finie, pas d'USB ou charge non autorisée. Clignotante : charge suspendue, ou défaut. À confirmer sur une carte |
| WIFI | Vert | IO22 | À définir par le firmware |
| TRAIN | Blanc | IO23 | À définir par le firmware |
| ERR | Rouge | IO15 | Défaut : accu trop bas, mesure incohérente, défaut du vérin |
| LEFT | Vert | IO13 | Aiguillage à gauche |
| RIGHT | Jaune | IO33 | Aiguillage à droite |

### Points de test

Pastilles rondes nues sur le dessus, avec le nom gravé à côté. Leurs positions sont sur le dessin plus haut.

| Gravure | Signal | Valeur attendue |
| --- | --- | --- |
| GND | Masse, référence de toutes les mesures | 0 V |
| USB | 5 V de la prise USB-C | 4,75 à 5,25 V |
| BUS | Alimentation générale | 4,5 à 5,25 V sur USB, tension des accus sinon |
| 3V3 | Alimentation de l'ESP32 | 3,2 à 3,45 V |
| VBAT | Accus, après les fusibles et l'anti-inversion | 6,0 à 8,4 V |
| SYS | Sortie système du chargeur | Non donnée |
| B+ | Plus de l'accu du haut, sans fusible | Non donnée |
| MID | Point milieu des deux accus, sans fusible | Moitié de la tension totale |
| B- | Moins de l'accu du bas, avant la protection | Environ 0 V, protection fermée |
| EN | Remise à zéro de l'ESP32 | 3,3 V en marche |

:::danger B+, MID et B- n'ont aucun fusible
Ces trois points sont reliés directement aux accus. Un court-circuit entre deux d'entre eux n'est limité par rien, et B- et MID ne sont séparés que de 4 mm. Accus en place, n'utilisez jamais l'ohmmètre sur la carte et ne touchez jamais deux points de test avec la même pointe.
:::

### Broches de l'ESP32

Pour ceux qui écrivent un firmware pour la carte.

| Broche | Sens | Fonction |
| --- | --- | --- |
| IO25, IO26 | Sortie | Entrées IN1 et IN2 du pont en H, en découpage |
| IO27 | Sortie | Réveil du pont en H. À 1 pendant un mouvement seulement |
| IO36 | Mesure | Courant du vérin, 2,2 V par ampère |
| IO34 | Entrée | Défaut du pont en H, 0 = défaut |
| IO17 | Sortie | Première autorisation de charge, 1 = autorisée |
| IO2 | Sortie | Seconde autorisation de charge, 1 = autorisée |
| IO21 | Entrée | Témoin du chargeur, 0 = charge en cours |
| IO39 | Mesure | Tension totale des accus, divisée par 5,545 |
| IO32 | Mesure | Tension de l'accu du bas, divisée par 2 |
| IO35 | Entrée | Source utilisée, 1 = USB, 0 = accus |
| IO16 | Entrée | Défaut du fusible électronique, 0 = défaut |
| IO4 | Entrée | Bouton AIG, 0 = appuyé |
| IO18, IO19 | Entrée | Boutons déportés A et B, 0 = appuyé |
| IO14, IO5 | Entrée | Détecteurs 1 et 2, 0 = actif |
| IO22, IO23, IO15, IO13, IO33 | Sortie | LED WIFI, TRAIN, ERR, LEFT, RIGHT, allumées à 0 |
| IO0 | Entrée | Bouton BOOT, mode téléversement |
| IO1, IO3 | | Liaison série vers le CP2102N, 115 200 bauds |

Broches à contraintes :

- IO12 : ne pas utiliser. Elle fixe la tension de la mémoire flash au démarrage.
- IO2 : doit rester à 0 au démarrage pour le téléversement. Ne pas employer `LED_BUILTIN`, souvent associée à IO2.
- IO17 : ne pas utiliser le second port série ni la mémoire PSRAM, qui occupent cette broche.
- IO34, IO35, IO36, IO39 : entrées seules, sans résistance de rappel interne.
- IO15 : lue au démarrage. La LED ERR la maintient à 1, le niveau attendu.

### Composants principaux

| Repère | Référence | Fonction |
| --- | --- | --- |
| U1 | ESP32-WROOM-32E-N8 | Microcontrôleur Wi-Fi |
| U101 | BQ25886 | Chargeur élévateur pour deux accus en série |
| U20 | HY2120 | Protection de deux accus en série |
| U102, U103 | HY2213 | Équilibreur, un par accu |
| U3 | TPS2121 | Sélecteur de source |
| U7 | TPS259571 | Fusible électronique |
| U4 | TPS62130 | Régulateur à découpage 3,3 V |
| U10 | DRV8876 | Pont en H |
| U9 | CP2102N | Convertisseur USB-série |
| RT101 | Sonde 10 kΩ | Température des accus |

La nomenclature complète compte 87 références.

## Compatibilité et variantes

| | Compatible | Non compatible |
| --- | --- | --- |
| Vérin | Vérin linéaire à deux fils, 6 V, avec fins de course internes, 1,1 A au plus | |
| Détecteurs | Contact à lame souple entre S et G. Capteur à effet Hall fonctionnant dès 2,7 V, à sortie collecteur ouvert, comme le DRV5013, le DRV5023 ou le DRV5032 | Capteurs prévus pour 5 V, comme le 3144 ou le module KY-003 |
| Accus | Deux 18650 sans circuit de protection intégré, même modèle, même état de charge | Accus sous 3,0 V à l'insertion |
| Alimentation USB | Chargeur ou port capable de 2 A | Un port limité à 0,5 A peut décrocher pendant la charge |

Le firmware de la [version de développement](/modules/switch-track) ne tourne pas tel quel sur cette carte. Le pilote, les broches et le niveau logique des LED sont différents, et GPIO 2 a ici un autre rôle.

## Utilisation

### Sécurité

La carte porte deux accus au lithium en série, jusqu'à 8,4 V et plusieurs ampères en court-circuit.

- Respectez les repères + et − au fond de chaque logement. Un accu inversé n'endommage pas la carte, mais il se décharge lentement et la charge reste bloquée.
- Ne posez rien de métallique sous la carte. Les logements d'accus et leurs contacts sont dessous.
- Ne laissez jamais la carte en charge sans surveillance tant que le firmware final de gestion de charge n'est pas écrit et validé.
- Si un accu chauffe, gonfle ou dégage une odeur : débranchez l'USB, retirez les accus avec un outil isolant et posez-les dehors sur une surface qui ne brûle pas.
- Le bornier VERIN délivre jusqu'à 8,4 V et 1,1 A. N'y reliez jamais un détecteur, et ne reliez jamais le vérin aux borniers DETECTEUR.
- La carte est un prototype d'amateur. Elle n'a subi aucun essai de compatibilité électromagnétique ni de sécurité normalisé.

### Mettre une carte en service

La procédure complète est la fiche de tests du dépôt. Elle prend environ 45 minutes par carte et doit être suivie dans l'ordre.

| Partie | Configuration | Ce qui est vérifié |
| --- | --- | --- |
| 1 | Carte seule | Inspection visuelle, absence de court-circuit, continuité des logements |
| 2 | USB, sans accus | 5 V, BUS, 3,3 V, échauffement, port série |
| 3 | Firmware de test | Téléversement, LED, boutons, détecteurs, alimentation des détecteurs |
| 4 | Accus en place | Sens et tension de chaque accu, réveil de la protection, relevé pour l'étalonnage |
| 5 | USB et accus | Les deux blocages de charge, un par un |
| 6 | USB et accus | Charge réelle pendant 10 secondes, puis de nouveau les blocages |
| 7 | Accus seuls | Passage automatique de l'USB aux accus |
| 8 | Vérin branché | Deux sens, courant, arrêt en butée |

Il faut un multimètre, un câble USB-C transmettant les données, un chargeur USB 5 V 2 A, un ordinateur avec l'environnement Arduino, et deux accus entre 3,6 et 3,9 V.

### Ce que le firmware doit respecter

Le firmware final n'est pas écrit. Le dépôt ne contient qu'un firmware de test, qui n'a tourné sur aucune carte.

- Tension moyenne sur le vérin limitée à 6 V par découpage, et IO27 à 1 pendant un mouvement seulement.
- Fin de course détectée quand le courant reste sous 50 mA pendant 50 ms, avec une durée maximale par mouvement.
- Sur accus, pas de mouvement si la tension totale est inférieure à 7,0 V.
- Toutes les entrées sont actives à 0 et doivent être filtrées : ignorer les impulsions de moins de 1 ms.
- IO17 et IO2 à 0 dès le démarrage, et jamais à 1 sans USB.
- Charge autorisée seulement si chaque accu est à 3,0 V ou plus. Arrêt quand un accu atteint 4,20 V au repos, reprise sous 4,15 V. Limitée à 12 heures au total.
- Un accu sous 2,5 V, ou une mesure incohérente : pas de charge, LED ERR.
- Une mesure d'accu n'est valable que charge arrêtée depuis 1 s et vérin à l'arrêt. Étalonnez une fois par carte, au multimètre.

### Rangement

Interrupteur sur OFF, les accus fournissent encore 50 à 70 µA. Pour un rangement de plusieurs mois, retirez les accus ou rechargez-les tous les six mois.

## Problèmes courants

Aucune carte n'existe, donc aucune panne n'a été observée. Voici les limites que le manuel connaît déjà.

| Situation | Cause | Que faire |
| --- | --- | --- |
| La carte ne démarre pas sur accus après leur insertion | La protection reste ouverte tant qu'aucun courant de charge ne circule | Branchez l'USB, interrupteur sur ON, avec un ESP32 programmé |
| L'ordinateur ne voit pas le port série | Le convertisseur USB-série est alimenté par le 3,3 V de la carte | Mettez l'interrupteur sur ON. Utilisez un câble de données |
| La charge décroche | La charge demande jusqu'à 0,93 A | Utilisez un chargeur ou un port capable de 2 A |
| Le vérin est lent, ou le pont en H se met en sécurité | Sur USB seul, le BUS est à environ 4,8 V | Montez les accus, ou utilisez une alimentation USB plus forte |
| Un détecteur ne donne rien | Les détecteurs sont alimentés à environ 3 V | Utilisez un contact à lame souple ou un capteur Hall fonctionnant dès 2,7 V |
| La charge reste bloquée | Un accu est inversé, ou sous le seuil | Vérifiez le sens et la tension de chaque accu |

## Sources

- Manuel technique « Switch Track v1.0 », référence MC-ST-MAN-001, révision A, daté du 27 décembre 2026. Toutes les valeurs de cette page en viennent.
- Rendu de la carte, l'image d'en-tête de cette page : les gravures.
- Le manuel renvoie au schéma, à la fiche de tests, au rapport de conception et au firmware de test du même dépôt. Ils n'ont pas été lus pour cette page.
- La carte est du matériel libre sous licence CERN-OHL-S v2, fournie sans garantie.

