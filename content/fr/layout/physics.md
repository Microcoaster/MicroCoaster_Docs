---
title: La physique d'un coaster
nav: Physique
description: Le guide officiel MicroCoaster, complet et corrigé. Forces, énergie, frottement, forces g, éléments, exemples chiffrés et train.
forum: circuits
updated: 2026-12-30
---

Cette page est le guide officiel « Rollercoaster Physics and Kinematics, A Comprehensive Guide », publié par MicroCoaster en 2025, dans une forme complète et corrigée. Le guide est écrit avec des mots, sans formule. Son sommaire annonce sept parties, et son texte en laisse plusieurs de côté. Cette page suit le sommaire. Elle restitue ce que le guide donne, le corrige là où la physique le demande, et ajoute les parties qui manquent. La section [Sources](/layout/physics#sources) dit ce qui vient d'où.

La pratique est dans [Concevoir un circuit](/layout/design). Les pièces et les supports du looping sont dans [Construire un looping](/layout/looping). Le train a sa page : [Le train Legacy](/legacy/train). Les mots techniques sont dans le [glossaire](/start/glossary).

Les formules emploient quatre lettres. v est la vitesse du train en mètres par seconde. h est une hauteur en mètres. r est le rayon d'une courbe en mètres. g est l'accélération de la pesanteur, 9,81 m/s². La masse du train n'apparaît dans aucune : voir [6.1 Calculer les forces](/layout/physics#6-1-calculer-les-forces).

## Les forces

- **1.1 La gravité.** La gravité tire le train vers le bas, vers le centre de la Terre, avec une force égale à son poids. Elle ne s'arrête jamais et ne change jamais. C'est le seul moteur du circuit une fois que le train a quitté le lift.
- **1.2 L'inertie.** Un objet garde son mouvement tant qu'aucune force ne le change. Un train lancé continue en ligne droite, à vitesse constante. Pour le faire tourner, monter ou plonger, la voie doit pousser dessus.
- **1.3 La force centripète.** Pour suivre une courbe de rayon r à la vitesse v, le train a besoin d'une force résultante dirigée vers le centre de la courbe, égale à sa masse multipliée par v²/r. C'est la force centripète. Ce n'est pas une force de plus qui s'ajoute aux autres. C'est le nom de ce que la gravité et la poussée des rails doivent donner ensemble, vers le centre.

Trois conséquences découlent du point 1.3.

- La force nécessaire croît avec le carré de la vitesse. Deux fois plus vite dans la même courbe demande quatre fois plus de force.
- La force nécessaire croît quand la courbe se resserre. Un rayon deux fois plus petit demande deux fois plus de force.
- Une force qui reste perpendiculaire au mouvement fait tourner le train sans changer sa vitesse. Seuls la gravité le long d'une pente et le frottement changent la vitesse.

Sur un circuit MicroCoaster, les rails fournissent cette force à travers les roues, et les supports tiennent les rails. Une courbe rapide et serrée est donc l'endroit où la voie est la plus chargée : voir [Les supports](/layout/design#les-supports).

## L'énergie

- **2.1 L'énergie potentielle.** Elle vient de la hauteur. Elle vaut masse × g × h. Le lift la donne au train : plus le sommet du lift est haut, plus il y a d'énergie pour le tour.
- **2.2 L'énergie cinétique.** Elle vient du mouvement. Elle vaut la moitié de la masse multipliée par v². À cause du carré, deux fois plus de vitesse représente quatre fois plus d'énergie.
- **2.3 La conservation de l'énergie.** L'énergie n'est ni créée ni détruite. Quand le train descend, l'énergie potentielle se change en énergie cinétique. Quand il monte, c'est l'inverse.

Sans aucune perte, la somme des deux énergies resterait la même sur tout le tour. En tout point, l'énergie cinétique gagnée serait égale à l'énergie potentielle perdue depuis le sommet. Cela donne la vitesse après une descente de hauteur h, en partant de l'arrêt :

v = √(2·g·h)

En réalité, le frottement change une partie de l'énergie en chaleur à chaque mètre. Le bilan devient : énergie au sommet = énergie potentielle + énergie cinétique + pertes déjà subies. Si une fraction p de l'énergie de départ a été perdue dans la descente, la vitesse est :

v = √(2·g·h·(1 − p))

Deux règles en sortent pour celui qui dessine un circuit. Aucun point du circuit ne peut être plus haut que le sommet du lift, et chaque point haut doit être plus bas que le précédent. Un train qui revient tout juste au pied du lift a dépensé en pertes exactement la hauteur que le lift lui a donnée.

Ce qu'il faut de lift se lit dans [Le lift d'abord](/layout/design#le-lift-d-abord) et dans [Lift hill](/drive/lift-hill).

## Le frottement

Le frottement est la force qui s'oppose au mouvement entre deux surfaces en contact. Sur un coaster, il agit entre les roues et les rails, et dans les roues, sur leurs axes. Il enlève toujours de la vitesse. Il n'en donne jamais.

### 3.1 Frottement et accélération

Dans une pente, la gravité accélère le train et le frottement le retient. Le train gagne de la vitesse quand la pente est assez forte pour que la gravité l'emporte, et il en perd à plat et en montée.

Une roue qui ne touche pas le rail ne tourne pas. Quand elle entre en contact, le rail doit la lancer à la vitesse du train. Cela prend chaque fois un peu d'énergie, que le guide appelle à juste titre une petite perte.

Une roue appuyée plus fort sur le rail frotte plus fort. Le frottement augmente donc là où les forces g sont élevées : dans les creux, dans les courbes serrées et en bas d'un looping. Voir [Les forces g](/layout/physics#les-forces-g).

### 3.2 Réduire les frottements

Sur un modèle, l'énergie part à quatre endroits.

- **Les roues et leurs axes.** La poussière les freine. Le guide demande de ne mettre aucun lubrifiant, parce qu'il retient la poussière, et de nettoyer régulièrement à l'air. Voir [Entretien](/legacy/train#entretien).
- **Une voie qui bouge.** Un rail qui plie sous le train prend de l'énergie et ne la rend pas. Le guide donne une règle simple : un support tous les 15 cm. Plus il y a de supports, mieux c'est : voir [Les supports](/layout/design#les-supports).
- **Les appuis latéraux.** Dans une courbe pas assez inclinée, le train s'appuie sur ses roues de côté. L'inclinaison remet la charge sur les roues qui portent : voir [5.5 Virages inclinés](/layout/physics#5-5-virages-inclines).
- **Les cassures.** Un changement brusque de direction ou d'inclinaison est une courbe très serrée sur une très courte longueur. La charge y fait un pic, et le frottement aussi. Des transitions douces coûtent moins : voir [Mettre la voie en forme](/layout/design#mettre-la-voie-en-forme).

L'air freine aussi le train, mais aux vitesses d'un modèle c'est une petite part des pertes.

Les pertes s'additionnent avec la longueur de voie. Sur un Legacy Kit, environ 30 cm de descente alimentent environ 3,5 m de voie libre. Le tour ne se boucle que si la voie prend, en moyenne, moins de 9 cm de hauteur par mètre.

Pour mesurer les pertes d'une section, lâchez le train d'une hauteur connue h1 et notez la hauteur h2 qu'il atteint dans la montée suivante. La fraction perdue est 1 − h2/h1. Pour trouver où une section frotte, poussez le train lentement à la main, comme décrit dans [Pendant vos essais](/legacy/tips#pendant-vos-essais).

Le frottement est aussi ce qui arrête le train à la fin du tour : voir [Zone de freinage](/drive/brake-run).

## Les forces g

- **4.1 Que sont les forces g ?** Ce qu'un passager ressent comme son poids n'est pas la gravité elle-même. C'est la poussée du siège. Une force g compare cette poussée au poids du passager. Assis sans bouger, le siège pousse exactement avec le poids : 1 g. En chute libre, rien ne pousse : 0 g. Un g est aussi le nom de l'accélération de la pesanteur, environ 9,8 m/s².
- **4.2 Les g positifs et négatifs.** Plus de 1 g fait se sentir plus lourd et plaque le passager dans son siège. Moins de 1 g fait se sentir plus léger. À 0 g le passager flotte : c'est l'airtime. En dessous de 0 g, le passager est soulevé de son siège et retenu par son harnais : ce sont les g négatifs.

L'endroit où chacun se produit dépend de la courbure de la voie et de la vitesse, pas du fait de monter ou de descendre.

- **Plus lourd là où la voie se courbe vers le haut.** C'est le bas d'une descente, un creux, le bas d'un looping, au moment où la voie remonte. La voie doit porter le train et aussi le faire tourner vers le haut. La force ressentie vaut 1 + v²/(r·g).
- **Plus léger là où la voie se courbe vers le bas.** C'est le sommet d'une bosse. La gravité fait une partie du virage, ou tout le virage. La force ressentie vaut 1 − v²/(r·g). Elle atteint 0 g quand v = √(g·r), et devient négative au-dessus de cette vitesse.
- **Sur le côté dans une courbe à plat.** La force ressentie sur le côté vaut v²/(r·g).

La page 6 du guide donne les exemples dans l'autre sens, plus lourd dans la montée d'une bosse et plus léger dans sa descente. La version ci-dessus est la bonne.

Un modèle ne porte pas de passager, mais les mêmes chiffres valent pour le train. À 3 g, la voie porte trois fois le poids du train, les roues frottent trois fois plus fort et les rails plient trois fois plus. En dessous de 0 g, le train est suspendu aux roues qui passent sous les rails.

## Les éléments

Le guide ouvre cette partie avec la heartline et la termine avec le looping. Les autres éléments de son sommaire sont ajoutés ici.

### La heartline

La heartline est une ligne imaginaire qui suit la position moyenne du cœur du passager tout au long du parcours, à peu près à la hauteur de la poitrine d'un passager assis. Sur la planche 8, c'est la ligne en pointillés rouges.

![Planche 8 du guide : la heartline en pointillés rouges, tracée au-dessus d'une voie inclinée posée sur ses supports et ses plateformes](manual:guide/08)

La ligne ne suit pas les rails. Elle passe au-dessus de la voie, du côté où se tient le passager. Quand une voie s'incline ou vrille en tournant autour de ses rails, tout ce qui est au-dessus des rails est balancé sur le côté. Quand elle tourne autour de la heartline, les rails tournent autour du passager et le passager continue tout droit. Les forces latérales sont plus faibles. C'est ce que veut dire le guide quand il écrit que la heartline guide la forme des descentes, des virages et des inversions. Sa page 9 prolonge le dessin et nomme une inversion de ce genre, la vrille tracée autour de la heartline.

Sur un modèle, la même règle vaut pour le train. Sa masse est au-dessus des rails. Une vrille dessinée autour d'une ligne située un peu au-dessus de la voie secoue moins le train qu'une vrille dessinée autour de la spine.

### 5.1 Descentes et bosses

**Une descente** change la hauteur en vitesse. Sans pertes, la vitesse en bas vaut v = √(2·g·h). Elle dépend de la hauteur perdue, pas de la pente ni de la masse du train. Une descente plus raide atteint la même vitesse sur moins de voie : elle perd donc moins en route.

**Le creux** en bas est l'endroit où le train est le plus rapide et le plus lourd : 1 + v²/(r·g). Un creux large garde la charge basse. Un creux serré charge les rails et coûte de la vitesse. Mettez des supports dessous.

**Une bosse** rechange la vitesse en hauteur. Le train ne peut pas monter plus haut que le point d'où il vient, moins les pertes. Au sommet, la force ressentie vaut 1 − v²/(r·g). Un sommet de 10 cm de rayon donne 0 g à environ 1 m/s. Plus vite, le train tire les rails vers le haut.

Un sommet atteint presque sans vitesse est l'endroit où un train s'arrête et repart en arrière. Gardez une marge, parce que les pertes changent d'un jour à l'autre : voir [La vitesse](/layout/design#la-vitesse).

### 5.2 Loopings

Un looping est un tour vertical complet, avec le train la tête en bas au sommet. Le guide décrit sa forme en trois points : une entrée et une sortie progressives, la forme d'une goutte ou d'un œuf retourné, et de la voie courbe avant et après pour amener le train et le ramener.

![Planche 12 du guide : le looping vu de côté, ses supports repérés par les lettres A à E, une Track-B sur le flanc et une Track-C sur un support bas](manual:guide/12)

Au sommet, la gravité pointe vers le centre de la courbe. Elle peut faire tout le virage seule si le train passe à v = √(g·r), où r est le rayon au sommet. C'est la vitesse minimale. Plus vite, le train appuie sur les rails. Moins vite, il est suspendu aux roues qui passent sous les rails. C'est un stall, qui demande plus aux supports : voir [Les supports](/layout/design#les-supports).

Cela explique la goutte. Un petit rayon au sommet demande peu de vitesse à cet endroit. Un grand rayon en bas garde la charge basse là où le train est le plus rapide. Un looping rond de même hauteur fait moins bien sur les deux points : les chiffres sont dans [6.1 Calculer les forces](/layout/physics#6-1-calculer-les-forces).

Mesuré sur la planche 12, avec le Support-E de 156 mm comme règle, le looping du guide fait environ 31 cm de haut, du point le plus bas de la voie au sommet. Son rayon est d'environ 6 cm au sommet et d'environ 30 cm dans les creux de chaque côté.

![Planche 13 du guide : la liste des pièces, la base vue de dessus avec sept bras, et le looping vu en bout sur sa base](manual:guide/13)

La planche 13 montre que les deux branches passent côte à côte : le looping est légèrement vrillé pour que la sortie évite l'entrée. Les pièces, les supports et la base sont décrits dans [Construire un looping](/layout/looping).

### 5.3 Corkscrews

Un corkscrew retourne le train pendant qu'il continue d'avancer. La voie s'enroule comme un ressort couché sur le côté.

Un corkscrew ne monte que de son propre diamètre : il coûte donc peu de hauteur. Un train qui entre à 2,0 m/s dans un corkscrew de 8 cm de diamètre a encore environ 1,6 m/s au sommet, avant les pertes. Le même train n'atteindrait pas le sommet du looping de 31 cm.

Ce que coûte un corkscrew, c'est la vrille. Plus elle est serrée, plus le train doit se retourner vite, et plus les roues sont poussées sur le côté. Chaque wagon est aussi tourné par rapport au suivant. Trois règles en sortent.

- Étirez-le. Un corkscrew plus long retourne le train plus lentement pour le même résultat.
- Vrillez régulièrement d'un bout à l'autre, autour de la heartline plutôt qu'autour de la spine.
- Recoupez les rails. Dans une vrille, un rail est plus court que l'autre : voir [Rails](/legacy/tips#rails).

Un train qui s'arrête dans un corkscrew signale une vrille trop serrée : voir [La vitesse](/layout/design#la-vitesse).

### 5.4 Hélices

Une hélice est une courbe qui continue de tourner pendant un tour complet ou plus, à plat, en descendant ou en montant.

Elle se comporte comme un virage incliné qui dure. La force latérale v²/(r·g) est là pendant tout le tour, et la voie est longue : un tour de 15 cm de rayon fait 94 cm de voie. Une hélice prend donc plus de vitesse que sa taille ne le laisse penser.

- **Une hélice qui descend** paie ses pertes avec sa propre hauteur. La vitesse reste à peu près constante quand chaque tour descend de ce qu'il perd.
- **Une hélice à plat** ne fait que ralentir le train. L'inclinaison qui est juste à l'entrée est trop forte à la sortie. Réduisez l'inclinaison le long de l'hélice, ou resserrez le rayon à mesure que le train ralentit.
- **Une hélice qui monte** perd de la vitesse deux fois, par la hauteur et par le frottement. Gardez-la courte.

Placez une hélice là où le train a de la vitesse en réserve. Quand le train ne revient pas au lift, des propriétaires relèvent la bosse qui précède la dernière hélice plutôt que l'hélice elle-même : voir [La vitesse](/layout/design#la-vitesse).

### 5.5 Virages inclinés

Dans une courbe à plat, les rails doivent pousser le train sur le côté, vers le centre. Le train s'appuie sur ses roues de côté, et la force cherche à le faire basculer vers l'extérieur. La force latérale, en g, vaut v²/(r·g).

L'inclinaison penche la voie pour que la poussée des rails fasse ce travail. Au bon angle, il ne reste aucune force latérale. Toute la charge passe par les roues qui portent :

tan(angle) = v²/(r·g)

Le train se sent alors plus lourd, de 1/cos(angle), et rien d'autre.

- Le bon angle dépend de la vitesse. Une courbe rapide demande plus d'inclinaison qu'une courbe lente de même rayon.
- Une courbe plus serrée demande plus d'inclinaison à la même vitesse.
- Une inclinaison juste pour une vitesse est trop forte pour un train plus lent, qui s'appuie alors sur ses roues de côté intérieures.

L'inclinaison doit venir progressivement, en même temps que la courbe. Une courbe qui commence avant son inclinaison charge les roues de côté à l'entrée. Le geste est dans [Mettre la voie en forme](/layout/design#mettre-la-voie-en-forme).

## La conception

### 6.1 Calculer les forces

Trois hypothèses gardent le calcul simple.

- g = 9,81 m/s².
- Le train est traité comme un seul point. Sa masse disparaît de toutes les formules : un train plus lourd ne va pas plus vite.
- Les pertes sont données en pourcentage de l'énergie de départ. Les 20 % utilisés plus bas sont un exemple. Mesurez les vôtres avec la méthode de [3.2 Réduire les frottements](/layout/physics#3-2-reduire-les-frottements).

Les formules sont celles des sections précédentes.

- Vitesse après une descente de hauteur h : v = √(2·g·h), ou v = √(2·g·h·(1 − p)) avec une fraction p perdue.
- Force ressentie au fond d'un creux : 1 + v²/(r·g). Au sommet d'une bosse : 1 − v²/(r·g).
- Vitesse minimale au sommet d'un looping : v = √(g·r).
- Hauteur de départ pour un looping de hauteur H et de rayon r au sommet : H + r/2 sans pertes, (H + r/2)/(1 − p) avec des pertes.
- Force latérale dans une courbe à plat : v²/(r·g). Inclinaison qui l'annule : tan(angle) = v²/(r·g).

Les hauteurs de l'exemple viennent des kits. Le circuit du Legacy Kit fait 35 cm de haut et celui du Starter Kit 24 cm : les descentes sont donc prises à 30 cm et à 20 cm. Le looping est celui du guide, avec les dimensions mesurées dans [5.2 Loopings](/layout/physics#5-2-loopings).

| Question | Données | Résultat |
|---|---|---|
| Vitesse en bas d'une descente | h = 0,30 m, sans pertes | √(2 × 9,81 × 0,30) = 2,43 m/s |
| La même descente avec des pertes | 20 % perdus | 2,17 m/s |
| Vitesse en bas d'une descente plus petite | h = 0,20 m | 1,98 m/s sans pertes, 1,77 m/s avec 20 % perdus |
| Vitesse minimale au sommet du looping | r = 0,06 m | √(9,81 × 0,06) = 0,77 m/s |
| Hauteur de départ pour le looping | H = 0,31 m, r = 0,06 m | 0,31 + 0,03 = 0,34 m sans pertes, 0,43 m avec 20 % perdus |
| Force en bas du looping | départ à 0,34 m, creux de r = 0,30 m | 2,58 m/s, puis 1 + 2,58²/(0,30 × 9,81) = 3,3 g |
| Force au sommet du looping | à la vitesse minimale | 0 g |
| Force au sommet du looping | départ à 0,40 m, sans pertes | 1,33 m/s au sommet, 2 g vers les rails |
| Un looping rond de même hauteur | r = 0,155 m | 1,23 m/s au sommet, départ à 0,39 m, 6 g en bas |
| Force latérale dans une courbe à plat | v = 1,5 m/s, r = 0,15 m | 1,5 g |
| Inclinaison qui l'annule | la même courbe | 57 degrés, et le train ressent 1,8 g |
| Une courbe plus lente et plus large | v = 1,0 m/s, r = 0,20 m | 0,5 g sur le côté, annulés à 27 degrés |

Quatre choses se lisent dans ces chiffres.

- **Les pertes coûtent moins en vitesse qu'en énergie.** Avec 20 % de l'énergie perdus, la vitesse baisse de 11 %, parce que la vitesse suit la racine carrée de l'énergie.
- **Le looping du guide demande de la hauteur.** Le train doit partir d'au moins 34 cm au-dessus du bas du looping, et de 43 cm avec 20 % perdus. C'est plus qu'un circuit de Legacy Kit, qui fait 35 cm de haut en tout. Sous le lift du kit, dessinez le looping plus petit.
- **La taille ne change pas les forces g.** Divisez par deux toutes les dimensions d'un élément et la hauteur de départ : les vitesses baissent, les forces g restent les mêmes. Une forme copiée sur un vrai coaster donne les mêmes g sur le modèle. Le frottement ne suit pas cette règle. Il pèse plus sur un petit train.
- **La goutte vaut la peine.** Le looping rond demande 5 cm de hauteur de départ en plus et presque le double de charge en bas.

### L'art de la mise en forme

Le sommaire du guide appelle cette partie « 6.2 Layout ». Ses pages 10 et 11 traitent de l'aspect de la voie. Un tracé est dicté d'abord par l'ingénierie, mais ce qu'on en voit compte aussi. Le guide donne six points.

- **De grandes courbes.** Des courbes longues qui mènent d'un élément au suivant, sans changement de direction brusque.
- **Des transitions douces.** Des passages progressifs entre les descentes, les virages et les inversions. Ce sont aussi ceux qui coûtent le moins de vitesse : voir [3.2 Réduire les frottements](/layout/physics#3-2-reduire-les-frottements).
- **Des variations de hauteur.** Des montées, des descentes et des bosses de hauteurs différentes, pour un profil varié.
- **Équilibre et symétrie.** Les éléments symétriques donnent de l'harmonie. De petites variations évitent la monotonie.
- **Des points d'attention.** Une grande descente ou une inversion placée là où elle attire le regard.
- **L'intégration au décor.** Une voie qui s'accorde avec son environnement ou avec le thème du coaster.

![Planche 11 du guide : une bosse de voie qui descend sur trois supports et une ligne de plateformes, à côté des trois derniers points](manual:guide/11)

La physique fixe l'ordre des éléments. Les plus hauts et les plus rapides viennent en premier, tant que le train a son énergie. Les plus bas et les plus lents viennent à la fin. Les gestes pour former la voie sont dans [Mettre la voie en forme](/layout/design#mettre-la-voie-en-forme).

## La dynamique

### 7.1 Conception du train et répartition du poids

La planche 7 du guide présente le train : trois wagons derrière un châssis avant, 120 mm de long, sur 24 roues en acier inoxydable.

![Planche 7 du guide : le train de trois wagons à taille réelle, et les conseils sur les roues, la lubrification et le nettoyage](manual:guide/07)

**La masse.** La masse du train disparaît de toutes les formules du point 6.1. Un train plus lourd ne va pas plus vite. Le frottement aux roues augmente avec le poids, et la flexion de la voie aussi. Ajouter un wagon n'est pas le moyen de passer un élément : voir [La vitesse](/layout/design#la-vitesse).

**Les roues.** Le train roule sur quatre ensembles de roues de six roues chacun. Deux roues roulent sur le dessus des rails, deux contre leurs flancs et deux dessous. Elles tiennent le train sur la voie dans toutes les positions, tête en bas comprise. Chaque sorte prend la charge à son tour : les roues du dessus dans un creux, les roues de côté dans une courbe à plat, les roues du dessous sur un sommet pris vite. Leur montage et leur entretien sont dans [Le train Legacy](/legacy/train).

**La longueur.** Le train n'est pas un point. Sur un sommet, les wagons de tête descendent déjà quand ceux de queue montent encore. Son centre de masse ne monte jamais tout à fait aussi haut que la voie, et ne descend jamais aussi bas. Au sommet du looping du guide, le train couvre environ 115 degrés de la courbe et son centre passe environ 1 cm sous le sommet de la voie. Les chiffres du point 6.1 sont donc légèrement du côté de la sécurité. Le revers est la courbe serrée : plus le rayon est court par rapport à la longueur d'un wagon, plus les wagons font un angle entre eux et plus les roues de côté travaillent.

**La répartition du poids.** Dans une courbe, la charge se partage entre les quatre ensembles de roues. Elle se partage également quand chaque wagon pèse le même poids et quand ce poids est entre les deux rails. Si vous chargez le train, avec des figurines par exemple, mettez le même poids dans chaque wagon et le même des deux côtés. Un poids placé haut éloigne le centre de masse des rails. Le train s'appuie alors plus fort sur ses roues de côté dans toute courbe qui n'est pas inclinée exactement.

**Le châssis avant.** Il mène le train dans chaque courbe et porte les deux roulements à billes. Le guide demande de vérifier qu'il roule librement quand le train perd de la vitesse : voir [Le train perd de la vitesse avec le temps](/legacy/train#le-train-perd-de-la-vitesse-avec-le-temps).

Pour aller plus loin : [Les manuels et le guide](/start/manuals) donne l'ordre de lecture, le [Glossaire](/start/glossary) définit les mots et l'[Index général](/start/index) mène à chaque sujet.

## Sources

- Guide « Rollercoaster Physics and Kinematics, A Comprehensive Guide », MicroCoaster, 2025. Restitué d'après le guide : 1.1 à 1.3 (page 4), 2.1 à 2.3 (page 5), 3.1, 4.1 et 4.2 (page 6), la heartline (pages 8 et 9), les trois points sur la forme du looping (page 12), l'art de la mise en forme (pages 10 et 11), la description et l'entretien du train (page 7). Les planches 7, 8, 11, 12 et 13 sont montrées.
- Corrigé par rapport au guide : la force centripète comme résultante (1.3), le bilan d'énergie avec les pertes (2.3), le frottement qui ne fait qu'enlever de la vitesse (3.1), l'origine de la sensation de poids (4.1) et la place des g positifs et négatifs (4.2).
- Écrit pour cette documentation, parce que le sommaire du guide les annonce et que son texte ne les contient pas : 3.2 Minimizing Friction, 5.1 Drops and Hills, la physique de 5.2 Loops, 5.3 Corkscrews, 5.4 Helixes, 5.5 Banked Turns, 6.1 Calculating Forces, et les parties sur la masse, la longueur et la répartition du poids de 7.1 Train Design and Weight Distribution.
- Dimensions utilisées dans les chiffres : les longueurs de supports de [Les cinq longueurs de supports](/legacy/basics#les-cinq-longueurs-de-supports), les hauteurs des circuits des kits données dans [Les kits](/legacy/kits), la longueur de voie libre donnée dans [Concevoir un circuit](/layout/design), les 120 mm du train sur la planche 7 du guide. Les dimensions du looping sont mesurées sur la planche 12.
- Pages du guide qui ne sont pas montrées : la couverture, la lettre d'accueil, le sommaire, les deux pages de notes et la quatrième de couverture. Les pages 9 et 10 portent chacune la photo d'un vrai coaster.
