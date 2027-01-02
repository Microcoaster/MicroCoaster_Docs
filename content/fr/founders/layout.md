---
title: Un circuit Founders à construire
nav: Un circuit à construire
description: Un tracé complet pour la Founders Edition, en 3D : descente en virage, deux loopings, hélice et freinage. Dimensions, place de chaque support et vue à bord.
forum: founders
updated: 2027-01-02
toc: 2
---

::assembly founders-circuit | Un tour complet : descente en virage, deux loopings, bosse, hélice, freinage et retour au lift. Dans la vue 3D, le bouton au marteau monte le circuit pièce par pièce

Une longue descente, deux loopings, puis une hélice au pied du lift. Ce tracé est une proposition, dessinée et contrôlée en 3D à partir des pièces de la boîte. Il n'a pas encore été monté en vrai.

## Le parcours

1. **La descente.** Elle part du sommet du lift, à 47 cm de haut, et tourne d'un demi-tour en descendant.
2. **Le grand looping.** 20 cm de haut, pris au plus bas de la voie, quand le train va le plus vite.
3. **Le petit looping.** Il suit aussitôt, sur 15 cm de haut.
4. **La bosse.** Elle remonte la voie de 7 cm.
5. **L'hélice.** Près d'un tour et demi, en descendant, à côté du bloc motorisé.
6. **Le freinage.** Une ligne droite de 20 cm, avec sa passerelle.
7. **Le virage final.** Il ramène le train dans le lift, par-dessus le bloc motorisé.

::assembly on-ride-founders | Le même tour, à bord

## Les dimensions

| | Ce circuit |
|---|---|
| Longueur | 1 450 mm |
| Profondeur | 430 mm |
| Hauteur | 475 mm |
| Voie après la crête du lift | 4,61 m |
| Rayon le plus serré | 78 mm |
| Inversions | 2 |

La longueur et la profondeur sont celles de la voie. Les pieds dépassent de quelques centimètres de chaque côté.

## Les pièces

Tout vient de la boîte, avec un seul [Tube-A](part:founders-tube-a) de plus. Le circuit reprend toutes les Platform-A et toutes les Platform-B. Le reste laisse de la marge : 73 des 90 boulons M3, et 5,3 m de chaque rail, lift compris.

Il vous reste des Platform-C, des Platform-Extension et des Tube-B pour étayer la voie là où elle fléchit.

## Le montage

::assembly assemble-founders | Le montage en entier : la base, les supports dans l'ordre de leurs numéros, la spine, les Crossties, les rails

Les gestes sont détaillés dans [La base et les supports](/founders/base), [Le lift et la chaîne](/founders/lift) et [Poser la voie](/founders/track).

### 1. Le lift

Montez le lift sur sa ligne de plateformes, avec ses quatre supports : voir [Le lift et la chaîne](/founders/lift).

::scene founders-circuit 2 sans | Le lift Founders et ses supports, avant de commencer la base

### 2. La base

::build founders-circuit base

Trois Platform-B à la suite portent le segment de freinage. Une autre suite de plateformes convient ailleurs, tant qu'il reste un trou ou un pied sous chaque support.

### 3. Les supports

::build founders-circuit supports

### 4. Le segment de freinage

::build founders-circuit frein | Le segment de freinage sur ses quatre jambes, avec sa passerelle

Chaque jambe est un Tube-C, posé sur une Platform-Extension-B. Le réglage du frein est dans [La zone de freinage](/founders/track#la-zone-de-freinage).

### 5. La voie

Posez la spine sur les têtes en suivant les numéros, du support 1 jusqu'au bloc du lift. Viennent ensuite les Crossties, puis les rails.

- **La coupe.** Comptez 4,50 m de spine et deux rails de 5,40 m, marge comprise. La spine s'arrête d'un côté du segment de freinage et repart de l'autre.
- **Les Crossties.** Clipsez-les à intervalles réguliers, un peu plus de 9 mm de l'une à l'autre.
- **Les loopings.** Formez chacun en entier avec la spine seule, avant de clipser la première Crosstie. Pour un looping isolé, voir [Monter un looping](/founders/looping).

## Avant de vous lancer

- **Les essais.** Testez le train après chaque figure, avant de former la suivante.
- **La vitesse.** Si le train ralentit trop dans le second looping, soutenez mieux la voie avant lui : voir [Soutenir la voie](/founders/track#soutenir-la-voie).

Montrez votre version dans le [forum Circuits](forum:f/circuits). Pour voir un circuit Founders sur une vraie table : [Un circuit en vrai](/founders/circuit).
