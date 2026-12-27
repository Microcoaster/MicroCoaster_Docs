---
title: Dépannage
description: Les problèmes que les propriétaires rencontrent le plus souvent, avec leur cause et leur solution. Train, lift, voie, structure, modules et Web App.
forum: entraide
updated: 2026-12-27
---

Trouvez votre symptôme, essayez la solution. Si cela ne règle pas le problème, posez la question sur le forum avec une photo ou une courte vidéo : les liens sont au bas de la page.

La plupart de ces réponses viennent de l'équipe. Celles marquées « propriétaires » viennent de monteurs du forum.

## Le train ne finit pas le tour

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Cale sur le dernier élément | Trop de tension dans la voie, élément trop haut, inclinaison déséquilibrée, mauvaises vis dans le lift | Vérifiez que le lift est vissé avec des M2x4 et non des M2x5. Équilibrez chaque traverse et vérifiez l'inclinaison. Refaites l'élément |
| Lent partout | Pliures dans les rails, clips mal alignés | Réalignez les clips avec les rails et lissez les rails |
| Lent partout (propriétaires) | Voie qui fléchit, vitesse de chaîne trop faible | Ajoutez des supports et des renforts. Augmentez la vitesse de la chaîne |
| Ne passe pas un looping | La forme du looping fait perdre la vitesse | Remodelez-le, plus proche d'un très grand corkscrew. Ajouter un wagon n'aide pas |
| S'arrête dans un corkscrew | Une pièce mal clipsée accroche le rail, ou la vrille est trop serrée | Poussez le train à la main pour trouver l'endroit. Reclipsez, régularisez les traverses, refaites la vrille |
| Ne revient pas sur le lift | Vitesse perdue dans une section inclinée avant | Corrigez l'inclinaison des sections basses, rehaussez la colline avant. Desserrez le frein |
| Roulait bien, reste maintenant coincé dans un creux | La température de la pièce a changé | Remodelez la voie. Gardez une marge de vitesse dans la conception |

## Sur le lift

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| La chaîne se bloque | Résidus dans les rainures de la chaîne | Ne forcez pas. Décrochez la chaîne, démontez le lift, nettoyez les rainures |
| La chaîne n'avance pas, ou patine (propriétaires) | Mauvais nombre de maillons, chaîne mal alignée | Comptez les maillons d'après le manuel et ajustez avec un tout petit tournevis plat |
| La chaîne n'accroche pas le train | Rail pas bien en place sur le lift, problème de crochet ou de roue sous le train | Vérifiez le crochet et les roues. Pincez le rail sur le lift. Placez ce tronçon de voie plus loin |
| Le train cale au pied du lift | Pas assez de vitesse pour sauter sur le segment droit. Connu sur tous les kits | Aidez-le avec un doigt. Des correctifs ont été annoncés : voir [Lift](/drive/lift-hill#le-train-cale-au-pied-du-lift) |
| Le train ne peut pas quitter le sommet | Lift trop raide, pas de transition | Utilisez le segment de crête, réduisez l'angle |
| Les wagons se détachent sur le lift | Mauvaises vis dans les segments du lift | Utilisez des M2x4 |

## Le train lui-même

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Un wagon pend, jeu à l'articulation | Résidu de plastique sur le crochet | Ouvrez et nettoyez le crochet. Si besoin, une toute petite goutte de super glue, bien sèche avant d'atteler |
| La rotule est desserrée | Clip pas complètement fermé, ou pièce forcée au montage | Pincez un peu le connecteur de l'articulation |
| Une pièce tombe pendant le montage | Tenon avant trop serré | Coupez 0.2 mm du tenon avant sous la tour du harnais de cuisses. Ouvrez un ticket si cela persiste |
| Clip supérieur coincé après un essieu monté de travers | Erreur de montage | Faites levier avec un tournevis fin pour l'enlever |

Les détails sont sur [Le train](/legacy/train#en-cas-de-probleme).

## Voie et structure

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Les rails ne se clipsent pas | Rail vrillé ou raide | Dévrillez le rail, alignez sa fente, appuyez avec les pouces. Chauffez-le doucement au sèche-cheveux |
| Un support est trop serré | Joints conçus pour serrer fort | Tournez-le en place avec l'outil métallique du kit. Poncez légèrement |
| Un support est trop lâche | Tolérances | Ruban isolant sur l'embout mâle |
| Les connecteurs de spine sautent (propriétaires) | Spine trop raide ou trop longue | Dévrillez la spine, ajustez sa longueur tronçon par tronçon |
| Deux longueurs de spine ne restent pas assemblées | Les clips seuls ne tiennent pas la tension | Collez une tige dans les deux extrémités : du filament de 1.75 mm, ou une tige de cuivre de 2 mm |
| Il manque une poutre B, il reste une poutre C | Erreur d'impression dans le manuel | Prenez la C |
| Traverses lâches sur un rail qui était sur le lift ou la zone de freinage | Les traverses du lift et du frein ont élargi la rainure du rail | Corrigé dans la production ultérieure. Ouvrez un ticket si cela bloque votre montage |
| Tout le circuit glisse sur la table (propriétaires) | Table lisse | Tapis de tiroir en caoutchouc sous les plateformes |

## Modules et Web App

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Le module ne crée pas son point d'accès | Pas d'alimentation | Vérifiez l'alimentation |
| La page de configuration ne s'ouvre pas | Le téléphone reste sur les données mobiles, ou le navigateur force `https` | Tapez `http://192.168.4.1` à la main. Coupez les données mobiles |
| Le module ne se connecte pas au Wi-Fi | Mauvaise clé, ou réseau en 5 GHz | Maintenez le bouton 5 secondes pour effacer le réseau et recommencez sur un réseau 2.4 GHz |
| Le réseau a changé | Le module continue de chercher l'ancien | Maintenez le bouton de 2 à 5 secondes pour rouvrir la page de configuration |
| Le module est affiché hors ligne | Pas d'alimentation, pas de Wi-Fi, ou serveur injoignable | Vérifiez l'alimentation et le Wi-Fi. Si la Web App indique que le serveur est indisponible, attendez : elle se reconnecte toute seule |
| « Wrong module code » ou « Unknown module ID » | Faute de frappe | Vérifiez l'ID et le code fournis avec le module |
| « Already claimed by another user » | Le module est sur un autre compte | [Contactez le support](/help/support) |

Voir [Configuration Wi-Fi](/firmware/wifi-setup) et [Ajouter et piloter des modules](/app/modules).

## Toujours bloqué ?

Postez sur le forum. Indiquez quel kit vous avez, ce que vous avez déjà essayé, et ajoutez une photo ou une vidéo. Pour une pièce cassée ou manquante, allez sur [Support et garantie](/help/support).
