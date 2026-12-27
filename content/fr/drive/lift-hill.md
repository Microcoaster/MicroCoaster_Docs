---
title: Lift
description: Comment le lift à chaîne fonctionne et s'alimente, combien de segments utiliser et à quel angle, que faire quand la chaîne se bloque ou lâche le train, et ce qu'apportera le lift connecté.
forum: propulsion
photo: lifthill
updated: 2026-12-27
---

## Fonctionnement

Le bloc du lift entraîne une chaîne qui circule dans une rainure au-dessus et au-dessous des segments du lift. Certains maillons portent un crochet. Le crochet attrape le taquet situé sous le train et l'emmène jusqu'en haut, où la crête lâche le train.

Un potentiomètre sur le bloc du lift règle la vitesse de la chaîne. Plus de vitesse de chaîne donne plus de vitesse à tout le circuit.

Le lift vendu avec les kits n'a aucune liaison avec la Web App. La version connectée est décrite [plus bas](#lift-connecte).

## Caractéristiques

| | |
| --- | --- |
| Alimentation | Un accu lithium 18650, 3,7 V, ou un câble USB-C. Les deux fonctionnent |
| Accu | Non fourni. Voir [Batteries et alimentation](/drive/batteries) |
| Vitesse de chaîne | Réglable sur le bloc du lift |
| Voie utilisée par le lift | 500 mm, sur les 4000 mm que l'équipe cite pour un circuit Legacy avec une extension de voie |
| Chaîne | Maillons à crochet et maillons plats. Pas de tendeur |
| Vis des segments du lift | M2x4 |

:::todo Moteur et dimensions du lift
La tension et le courant du moteur, la longueur de chaque segment, la hauteur gagnée par segment et l'angle maximal officiel ne sont pas publiés. Des propriétaires citent 45 à 50 degrés comme limite donnée par la notice.
:::

## Câblage et composants

Le lift n'a aucun câblage à faire : l'accu se place dans le bloc du lift, ou un câble USB-C s'y branche.

Ses pièces, chacune avec sa fiche dans le catalogue :

- les trois segments de la Legacy Series : [Lift-Segment-A](part:legacy-lift-segment-a), [Lift-Segment-B](part:legacy-lift-segment-b) et [Lift-Segment-C](part:legacy-lift-segment-c), chacun vendu avec ses maillons ;
- une petite équerre listée avec les segments du lift dans le manuel : [Lift end bracket](part:legacy-lift-top) ;
- la passerelle en option : [Catwalk for Lift-Hill](part:legacy-lift-catwalk).

La pose de la chaîne est l'[étape 12 du manuel](/legacy/manual-chain).

## Compatibilité et variantes

| Configuration | Ce que dit l'équipe |
| --- | --- |
| 1 segment à un peu plus de 20 degrés | Suffisant pour un petit circuit de démonstration |
| 2 Lift-Segment-B | Le minimum conseillé, comme sur le Legacy Kit |
| 3 segments à 35 degrés | La meilleure configuration |
| 5 segments | Fonctionne, la vitesse n'est pas entièrement exploitée |

- La longueur compte plus que la hauteur.
- Le bloc de segments peut être incliné d'un seul tenant.
- Sans les segments courbes en bas et en haut, le lift peut être réglé assez raide. Trop raide, et le train a besoin de la courbe du haut pour quitter la chaîne.
- La crête aide beaucoup le train.
- Chaque segment ajouté prend un peu du rail du kit.

La [Height-Expansion](part:legacy-height-expansion) ajoute un segment avec sa chaîne et les supports pour rehausser le lift.

Deux segments réunis en un lift vertical : l'équipe l'a essayé et cela fonctionne. Aucune liste de pièces ni méthode n'a été publiée.

La Founders Edition a ses propres segments de lift, listés dans le [catalogue des pièces](/parts). La question du mélange avec les segments Legacy est traitée dans [Générations](/start/generations).

## Utilisation

### Régler la vitesse

Tournez le potentiomètre du bloc du lift. Commencez bas, faites rouler le train, et montez la vitesse jusqu'à ce que le train finisse le tour.

### Ajouter un segment

Chaque segment de lift est livré avec ses maillons. La chaîne n'a pas de tendeur, le nombre de maillons doit donc correspondre exactement au nombre de segments.

## Problèmes courants

### La chaîne se bloque

Ne forcez pas. Décrochez la chaîne, démontez le lift et cherchez des résidus dans les rainures de la chaîne. Une brosse à dents permet de nettoyer la rainure par laquelle les maillons entrent. Certains propriétaires ajoutent une très petite quantité de spray silicone.

### La chaîne n'accroche pas le train

1. Vérifiez le crochet sous le train, et qu'aucune roue n'est sortie.
2. Pincez le rail pour qu'il soit bien en place sur le lift. Cela règle la plupart des cas.
3. Si un tronçon de voie en est la cause, placez-le plus loin dans le circuit.
4. Une rotule desserrée sur le train a le même effet : voir [Le train](/legacy/train).

### Le train cale au pied du lift

C'est connu sur tous les kits. Le train a besoin d'assez de vitesse pour sauter sur le segment droit. En attendant, aidez-le du doigt.

Trois correctifs ont été annoncés par l'équipe : une chaîne avec autant de maillons à crochet que de maillons plats, un court segment droit avant la première pente, et un taquet plus grand sous le train.

:::todo Les correctifs sont-ils livrés ?
Il n'est pas confirmé que ces trois correctifs soient livrés avec les commandes actuelles.
:::

### Le train ne peut pas quitter le sommet

Le lift est trop raide pour la transition. Utilisez le segment de crête, ou réduisez l'angle.

### Le train ne revient pas jusqu'au lift

Le train perd trop de vitesse avant la fin du tour. La réponse de l'équipe est une voie formée avec soin, qui garde l'énergie et la vitesse. Des propriétaires ajoutent deux choses : reprendre l'inclinaison des sections basses, qui était la cause dans le cas discuté sur le forum, et desserrer la [zone de freinage](/drive/brake-run) pour que le train atteigne tout juste la chaîne.

### Les wagons se détachent sur le lift

Vérifiez que les segments du lift sont vissés avec des vis M2x4 et non M2x5.

## Lift connecté

Une version connectée du lift, pilotée depuis la Web App, est en cours de développement. Elle pilote le moteur de la chaîne, surveille la vitesse réelle et détecte l'arrivée au sommet.

::diagram lift

### Broches du squelette

| Fonction | Broche ESP32 |
| --- | --- |
| PWM du moteur, vitesse de chaîne | GPIO 25 |
| Sens du moteur | GPIO 26 |
| Activation du moteur | GPIO 27 |
| Capteur Hall, une impulsion par tour d'arbre | GPIO 34 |
| Capteur bas, train au pied | GPIO 35 |
| Capteur de crête, train au sommet | GPIO 32 |
| LED marche | GPIO 2 |
| LED défaut | GPIO 4 |

### Réglages du squelette

| Réglage | Valeur | Rôle |
| --- | --- | --- |
| `LIFT_SPEED_PERCENT` | 60 | Vitesse de montée. Trop basse, la chaîne patine sous la charge |
| `RAMP_MS` | 500 | Durée des rampes de départ et d'arrêt. Un départ sec fait claquer la chaîne |
| `STALL_TIMEOUT_MS` | 800 | Silence du capteur Hall toléré avant de déclarer un blocage |
| `LIFT_TIMEOUT_MS` | 20 000 | Montée la plus longue avant un défaut |

### Règles écrites dans la spécification

- L'anti-retour est mécanique. Le firmware le surveille et ne le remplace jamais.
- Une perte de liaison pendant une montée ne coupe pas le moteur. La montée se termine, puis le module attend. Un train arrêté sur la pente redescendrait.

:::todo Lift connecté
Le moteur, son pilote, son alimentation, les capteurs et la date de sortie ne sont pas publiés. La boucle de vitesse, la détection de blocage et la télémétrie ne sont pas encore écrites.
:::

## Sources

- Forum MicroCoaster, section Propulsion : réponses de l'équipe entre mai 2024 et février 2026 sur l'accu, les segments, l'angle, la chaîne et le calage au pied du lift. Les conseils de propriétaires sont donnés comme tels.
- Manuel du Legacy Kit : la chaîne, sa pose et les vis des segments du lift.
- Dépôt `Lift-Hill`, `src/main.cpp` et README, version 0.1.0 : broches, états, réglages et règles du lift connecté.
- Catalogue des pièces de ce site, d'après la boutique officielle : les segments et les extensions.
