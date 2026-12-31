---
title: Lift V1
description: Comment le lift à chaîne fonctionne et s'alimente, combien de segments utiliser et à quel angle, que faire quand la chaîne se bloque ou lâche le train.
forum: propulsion
photo: lifthill
updated: 2026-12-31
---

Le Lift V1 est le lift motorisé de la Legacy Series, celui du Starter Kit et du Legacy Kit. Le Starter Kit Lite a [un lift à manivelle](/legacy/chain#sur-le-starter-kit-lite-une-manivelle).

## Fonctionnement

Le bloc du lift entraîne une chaîne qui circule dans une rainure au-dessus et au-dessous des segments du lift. Certains maillons portent un crochet. Le crochet attrape le taquet situé sous le train et l'emmène jusqu'en haut, où la crête lâche le train.

::gallery kit-legacy-kit 16,17 | Le train pris au pied du lift, puis en haut

## Caractéristiques

| | |
| --- | --- |
| Alimentation | Un accu lithium 18650, 3,7 V. La prise USB-C du bloc du lift ne le remplace pas |
| Accu | Non fourni, et chargé à part dans un chargeur. Voir [Batteries et alimentation](/drive/batteries) |
| Vitesse de chaîne | Lente. Le bouton du bloc du lift la change très peu |
| Voie utilisée par le lift | 500 mm, sur les 4000 mm d'un Legacy Kit |
| Chaîne | Maillons à crochet et maillons plats. Pas de tendeur |
| Vis des segments du lift | M2x4 |

## Pièces

Les pièces du lift, chacune avec sa fiche dans le catalogue :

- les trois segments de la Legacy Series : [Lift-Segment-A](part:legacy-lift-segment-a), [Lift-Segment-B](part:legacy-lift-segment-b) et [Lift-Segment-C](part:legacy-lift-segment-c), chacun vendu avec ses maillons ;
- l'embout qui ferme le haut du lift, dans lequel la chaîne fait demi-tour : [Lift-Segment-E](part:legacy-lift-top) ;
- la passerelle en option : [Catwalk for Lift-Hill](part:legacy-lift-catwalk).

La pose de la chaîne a sa page : [Monter et poser la chaîne](/legacy/chain). Le bloc du lift, son accu et ses commandes sont montrés dans [Le bloc du lift](/legacy/basics#le-bloc-du-lift).

## Compatibilité et variantes

| Configuration | Résultat |
| --- | --- |
| 1 segment à un peu plus de 20 degrés | Suffisant pour un petit circuit de démonstration |
| 2 Lift-Segment-B | Le choix recommandé, comme sur le Legacy Kit |
| 3 segments à 35 degrés | La meilleure configuration |
| 5 segments | Fonctionne, la vitesse n'est pas entièrement exploitée |

- La longueur compte plus que la hauteur.
- Le bloc de segments peut être incliné d'un seul tenant.
- Chaque segment ajouté prend un peu du rail du kit.

Sur la Founders Edition, un lift réglé à plus de 80 degrés oblige à pousser le train à la main au sommet.

La [Height-Expansion](part:legacy-height-expansion) ajoute un segment avec sa chaîne et les supports pour rehausser le lift.

::gallery legacy-height-expansion 2 | Le segment ajouté, en haut de ses supports

La Founders Edition a ses propres segments de lift, listés dans le [catalogue des pièces](/parts).

## Utilisation

### Le bouton de vitesse

Le bouton que le bloc du lift nomme « Speed-Controll » est le bouton de vitesse. Les planches de la chaîne des manuels l'appellent le potentiomètre. Le tourner ne change pas grand-chose à l'œil : le lift reste lent d'un bout à l'autre de sa course, et c'est normal. Un train qui ne finit pas le tour n'est pas une affaire de bouton : voir [Le train ne revient pas jusqu'au lift](/drive/lift-hill#le-train-ne-revient-pas-jusqu-au-lift).

::gallery kit-starter-kit 9 | Le bloc du lift du Starter Kit, avec son bouton et son interrupteur

### Ajouter un segment

La chaîne n'a pas de tendeur, elle doit donc avoir la longueur du lift. Chaque segment est vendu avec ses maillons : un Lift-Segment-B ajoute 12 maillons à crochet et 48 maillons plats. Gardez l'ordre de la chaîne, un maillon à crochet puis quatre maillons plats. Le compte de chaque kit est dans [Combien de maillons](/legacy/chain#combien-de-maillons).

## Problèmes courants

### La chaîne se bloque

Décrochez la chaîne, démontez le lift et cherchez des résidus dans les rainures de la chaîne. Une brosse à dents permet de nettoyer la rainure par laquelle les maillons entrent.

### La chaîne n'accroche pas le train

1. Vérifiez [le sens de la chaîne](/legacy/chain#le-sens-de-la-chaine). À l'envers, elle n'accroche jamais le train.
2. Vérifiez le taquet sous le train, et qu'aucune roue n'est sortie.
3. Pincez le rail pour qu'il soit bien en place sur le lift. Cela règle la plupart des cas.
4. Si un tronçon de voie en est la cause, placez-le plus loin dans le circuit.
5. Une rotule desserrée sur le train a le même effet : voir [Le train](/legacy/train#la-rotule-semble-lache).

### Le train cale au pied du lift

Cela arrive sur tous les kits. Le train a besoin d'assez de vitesse pour sauter sur le segment droit. Aidez-le du doigt.

### Le train ne revient pas jusqu'au lift

Le train perd trop de vitesse avant la fin du tour. Formez la voie avec soin, pour garder l'énergie et la vitesse. Reprenez l'inclinaison des sections basses, et desserrez la [zone de freinage](/drive/brake-run) pour que le train atteigne tout juste la chaîne.

### Les wagons se détachent sur le lift

Vérifiez que les segments du lift sont vissés avec des vis M2x4 et non M2x5.
