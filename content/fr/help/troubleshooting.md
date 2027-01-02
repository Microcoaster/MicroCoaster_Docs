---
title: Dépannage
description: Les problèmes que les propriétaires rencontrent le plus souvent, avec leur cause et leur solution. Train, lift, voie et structure.
forum: entraide
updated: 2027-01-02
---

Cette page est écrite pour la Legacy Series. Pour une Founders Edition, voir [Monter la Founders Edition](/founders/overview#monter-la-founders-edition). Trouvez votre symptôme, essayez la solution. Si cela ne règle pas le problème, posez la question dans le [forum Entraide](forum:f/entraide) : indiquez quel kit vous avez et ce que vous avez déjà essayé, et ajoutez une photo ou une courte vidéo. Pour une pièce cassée ou manquante, allez sur [Support et garantie](/help/support).

## Le train ne finit pas le tour

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Cale sur la dernière figure | Figure trop haute, traverses mal équilibrées, mauvaises vis dans le lift | Vérifiez que le lift est vissé avec des M2x4 et non des M2x5. Équilibrez chaque traverse et vérifiez l'inclinaison. Refaites la figure |
| Lent partout | Pliures dans les rails, clips mal alignés, voie qui fléchit | Réalignez les clips avec les rails, lissez les rails, ajoutez des supports et des renforts |
| Ne passe pas un looping | La forme du looping fait perdre la vitesse | Reprenez sa forme : une goutte, avec [une entrée et une sortie progressives](/layout/physics#loopings). Ajouter un wagon n'aide pas |
| S'arrête dans un corkscrew | Une pièce mal clipsée accroche le rail, ou la vrille est trop serrée | Poussez le train à la main pour trouver l'endroit. Reclipsez, régularisez les traverses, refaites la vrille |
| Ne revient pas sur le lift | Vitesse perdue dans une section inclinée plus tôt dans le circuit | Corrigez l'inclinaison des sections basses, rehaussez la bosse qui précède plutôt que la dernière hélice. Desserrez le frein |
| S'arrête dans la zone de freinage, avant le lift | Frein trop serré | Desserrez ses deux vis petit à petit : voir [Régler le frein](/drive/brake-run#utilisation) |
| Roulait bien, reste maintenant coincé dans un creux | Changement de température dans la pièce, par exemple autour de 38 °C | Remodelez la voie |

### Une bosse trop haute

Le train arrive au pied de la bosse sans assez d'élan : il ralentit, s'arrête avant le sommet et redescend dans le creux. Abaissez le sommet avec un support plus court, puis relancez le train. L'[ordre des figures](/layout/physics#l-art-de-la-mise-en-forme) compte aussi.

::assembly fault-hill | Le train cale sur la bosse et redescend. On le ramène, un tube plus court abaisse le sommet, et le train passe

### Un rail mal clipsé

Le train s'arrête d'un coup, toujours au même endroit. Regardez la voie de dessus : là où le rail n'est pas enfoncé à fond dans les clips des traverses, il fait une petite bosse vers l'extérieur. Reculez le train, puis pressez le rail avec le pouce, traverse après traverse, jusqu'au fond des clips. Le geste complet est dans [Les rails](/legacy/track#les-rails).

::assembly fault-rail | Le rail fait une petite bosse et le train s'y coince. On le recule, on presse le rail jusqu'au fond des clips, et le train passe

Si la voie plie sous le train, le remède est d'ajouter un support : voir [Les supports](/layout/design#les-supports).

## Sur le lift

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| La chaîne se bloque | Vis du lift trop longue ou trop serrée, ou résidus dans les rainures de la chaîne | Vérifiez d'abord les vis : voir [Une vis trop enfoncée](#une-vis-trop-enfoncee). Sinon, décrochez la chaîne, démontez le lift, nettoyez les rainures |
| La chaîne n'avance pas, ou patine | Chaîne trop longue ou trop courte, ou mal alignée | Ajustez [le nombre de maillons](/legacy/chain#combien-de-maillons) à la longueur du lift. Un tout petit tournevis plat ouvre les maillons |
| La chaîne n'accroche pas le train | Chaîne posée à l'envers, rail pas bien en place sur le lift, problème de taquet ou de roue sous le train | Vérifiez [le sens de la chaîne](/legacy/chain#le-sens-de-la-chaine), le taquet et les roues. Pincez le rail sur le lift. Placez ce tronçon de voie plus loin |
| Le train cale au pied du lift | Pas assez de vitesse pour sauter sur le segment droit. Connu sur tous les kits | Aidez-le avec un doigt |
| Les wagons se détachent sur le lift | Mauvaises vis dans les segments du lift | Utilisez des M2x4 : voir [Les vis](/start/before-you-build#les-vis) |
| Le lift reste lent quel que soit le réglage du bouton | Le bouton de vitesse change très peu la vitesse de la chaîne | Rien à corriger : c'est normal |
| Le lift ne tourne pas | Accu vide ou placé à l'envers, ou chaîne bloquée par une vis | Vérifiez le sens de l'accu, le − du côté où la voie monte, puis chargez-le à part, dans un chargeur. Voir [L'accu du lift](/drive/lift-hill#l-accu). Si l'accu est bon, le moteur est peut-être seulement bloqué : voir [Une vis trop enfoncée](#une-vis-trop-enfoncee) |

### Une vis trop enfoncée

La chaîne redescend à l'intérieur du lift, juste derrière les vis qui tiennent les segments. Une vis trop longue ou trop serrée pousse le plastique vers l'intérieur, et ce plastique appuie sur la chaîne. Le moteur n'a pas assez de force pour la faire passer : elle bute et s'arrête.

Vous mettez le lift en marche et rien ne bouge : on croit à une panne électronique. Pourtant, le moteur peut très bien marcher : il est seulement bloqué par la chaîne.

Regardez les vis de chaque jonction du lift. Remplacez les M2x5 par des M2x4, et desserrez un peu celles qui sont trop serrées. Remettez ensuite le lift en marche et poussez un peu la chaîne : si c'était la vis, le moteur repart tout seul.

Si vous avez la passerelle du lift, vérifiez aussi les vis de ses consoles : elles visent au même endroit. Là, les M2x5 sont les bonnes, mais ne les serrez pas trop.

Pour reconnaître les deux longueurs, voir [Les vis](/start/before-you-build#les-vis).

::assembly screw-jam | Le lift vu par-dessous, coupé à la hauteur des vis. Une M2x5 pousse le plastique contre la chaîne, qui bute. Avec une M2x4, la chaîne tourne

### La chaîne à l'envers

Le train accroche, monte un peu, puis glisse et repart en arrière, et cela recommence à chaque crochet. Les crochets poussent le taquet du train avec leur côté arrondi : il ne tient pas dessus. Retirez la chaîne et reposez-la dans [le bon sens](/legacy/chain#le-sens-de-la-chaine).

::assembly fault-chain | Lift vu en transparence : le crochet, en noir, touche le taquet et monte un peu le train, puis glisse dessous, et le train redescend

Les détails sont dans [Problèmes courants du Lift V1](/drive/lift-hill#problemes-courants).

## Le train lui-même

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Un wagon pend, jeu à l'articulation | Résidu de plastique dans le clip de la rotule | Ouvrez la rotule et nettoyez le clip. Si besoin, une toute petite goutte de colle cyanoacrylate (super glue), bien sèche avant d'atteler |
| La rotule est desserrée | Clip pas complètement fermé, ou pièce forcée au montage | Pincez un peu le connecteur de l'articulation |
| Une pièce tombe pendant le montage | La pièce ne s'emboîte pas à fond | [Ouvrez un ticket](/help/support#une-piece-est-cassee) avant de couper ou de coller. Voir [Une pièce ne tient pas en place](/legacy/train#une-piece-ne-tient-pas-en-place) |
| Clip supérieur coincé après un axe entré dans le mauvais sens | Erreur de montage | Faites levier avec un tournevis fin pour l'enlever |
| Une roue manque ou est abîmée | Les roues ne sont pas vendues au détail | [Ouvrez un ticket](/help/support#une-piece-est-cassee) en précisant la taille de la roue, grande ou petite |

Les détails sont dans [En cas de problème avec le train](/legacy/train#en-cas-de-probleme).

## Ce qui casse le plus souvent

Deux pièces sont fines et cassent surtout au moment de les clipser. Si cela vous arrive, [ouvrez un ticket](/help/support#une-piece-est-cassee).

### Un clip de spine

C'est la pièce à deux bras, en haut de chaque support. Ses bras tiennent les rails. Ils cassent souvent quand on clipse le rail : on appuie dessus en forçant, le bras plie, puis casse. Sur un clip de spine, appuyez peu à peu, sans à-coup. Si le rail résiste, ne forcez pas plus : [assouplissez-le](/legacy/track#les-rails).

::assembly snap-clip | On force sur le rail, le bras plie et casse. Avec un clip neuf, on appuie peu à peu, et le rail s'enfonce

### Un maillon de chaîne

La pince d'un maillon est très fine. Présenté de travers, l'axe du maillon suivant la force d'un seul côté, et elle casse. Posez la chaîne à plat, présentez l'axe bien droit au-dessus de la pince, puis appuyez : il s'enfonce d'un coup. Votre kit contient [des maillons de rechange](/legacy/chain#combien-de-maillons).

::assembly snap-link | Un maillon arrive de travers, et la pince casse. Le maillon cassé sort, un neuf le remplace, bien droit, et la chaîne continue

## Voie et structure

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Les rails ne se clipsent pas | Rail vrillé ou raide | Détordez le rail, alignez sa fente, appuyez avec les pouces. Chauffez-le doucement au sèche-cheveux |
| Un support est trop serré | Joints conçus pour serrer fort | Tournez-le en place avec l'outil métallique du kit. Poncez légèrement |
| Un support est trop lâche | Tolérances | Ruban isolant sur l'embout mâle |
| Les connecteurs de spine sautent | Spine trop raide ou trop longue | Détordez la spine, ajustez sa longueur tronçon par tronçon |
| Deux longueurs de spine ne restent pas assemblées | Les clips seuls ne tiennent pas la tension | Collez une tige dans les deux extrémités : du filament de 1,75 mm, ou une tige de cuivre de 2 mm |
| Traverses lâches sur un rail qui était sur le lift ou la zone de freinage | Les traverses du lift et du frein ont élargi la rainure du rail | [Ouvrez un ticket](/help/support#une-piece-est-cassee) si cela bloque votre montage |
| Tout le circuit glisse sur la table | Table lisse | Tapis de tiroir en caoutchouc sous les plateformes |

Les gestes sont montrés dans [Poser et former la voie](/legacy/track).
