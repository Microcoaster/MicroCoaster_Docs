# Questions ouvertes

État au 2026-12-30 : le propriétaire a répondu ou laissé trancher à partir des PDF, des modèles 3D officiels et de la boutique. Chaque entrée tranchée porte une ligne « RÉSOLUE le 2026-12-30 » avec la valeur retenue. Les lignes « Ce que la page écrit en attendant » décrivent l'état d'avant : aucune page ne montre plus de question ouverte. Restent à clore par leurs agents : Q-physics-04, Q-lite-03, Q-lite-04 et Q-looping-01 à 04.

Chaque agent ajoute ici, en fin de fichier et sous le titre de son périmètre, ce qu'aucune source ne permet d'établir, dans la forme fixée par la section 8.2 de `REFERENTIEL.md`, sans réécrire les entrées des autres.

## Guide, planches 1 à 6 et 8 à 11 (layout/physics)

### Q-physics-01 : Faut-il corriger ou seulement signaler les formulations discutables du guide ?
- Pourquoi elle se pose : le guide contient cinq formulations obscures ou qui ne s'accordent pas entre elles (énergie « en tout point de la voie », planche 5 ; sensation de poids, planches 4 et 6 ; « facteur 1 », planche 6 ; g positifs en montée et négatifs en descente, planche 6 ; rotation des roues qui « règle la vitesse », planche 6). Aucune source ne donne la version voulue.
- Page concernée : content/fr/layout/physics.md, section « Des formulations à lire avec prudence ».
- Ce que la page écrit en attendant : les cinq formulations telles que le guide les écrit, avec une remarque marquée comme notre lecture, sans correction.
- Qui peut répondre : le propriétaire, l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : les formulations sont corrigées directement dans la page (décision du propriétaire). La section « Sources » dit ce qui est corrigé.

### Q-physics-02 : Les parties annoncées au sommaire du guide et absentes du texte existent-elles ailleurs ?
- Pourquoi elle se pose : le sommaire, planche 3, annonce 3.2 Minimizing Friction, 5.1 Drops and Hills, 5.3 Corkscrews, 5.4 Helixes, 5.5 Banked Turns, 6.1 Calculating Forces, 6.2 Layout et la répartition du poids du train (7.1). Le guide v2 n'a pas de texte sur ces sujets.
- Page concernée : content/fr/layout/physics.md, section « Ce que le guide ne couvre pas ».
- Ce que la page écrit en attendant : un tableau qui dit, ligne par ligne, ce que le sommaire annonce et ce que le guide contient.
- Qui peut répondre : l'équipe MicroCoaster (une autre version du guide, ou une suite prévue).
- **RÉSOLUE le 2026-12-30** : elles sont écrites pour la documentation dans /layout/physics : 3.2, 5.1, 5.3, 5.4, 5.5, 6.1 et 7.1.

### Q-physics-03 : Que change la heartline quand on forme la voie d'un MicroCoaster ?
- Pourquoi elle se pose : le guide, planches 8 et 9, définit la heartline pour les vrais coasters et la dessine au-dessus d'une voie du modèle, sans consigne de construction. Il ne dit pas non plus ce que les forces g changent sur un modèle sans passager (planche 6).
- Page concernée : content/fr/layout/physics.md, sections « La heartline » et « Les forces g ».
- Ce que la page écrit en attendant : « Le guide ne donne pas de méthode pour tracer une heartline avec les pièces d'un kit », et un renvoi vers Concevoir un circuit.
- Qui peut répondre : l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : un roll tracé autour d'une ligne un peu au-dessus de la voie secoue moins le train qu'un roll tracé autour de la spine (section « La heartline »).

### Q-physics-04 : Le conseil « la longueur compte plus que la hauteur » du lift s'accorde-t-il avec le guide ?
- Pourquoi elle se pose : le guide, planche 5, dit que l'énergie potentielle est proportionnelle à la hauteur atteinte. La page layout/design, section « Le lift d'abord », rapporte le conseil de l'équipe que la longueur du lift compte plus que sa hauteur. Aucune source ne relie les deux phrases, et elles ne portent peut-être pas sur la même grandeur.
- Page concernée : content/fr/layout/physics.md, section « L'énergie » ; content/fr/layout/design.md, section « Le lift d'abord ».
- Ce que la page écrit en attendant : rien sur ce point. Elle renvoie à « Le lift d'abord » sans commenter.
- Qui peut répondre : l'équipe MicroCoaster.

## Le train

### Q-train-01 : Le train de trois wagons a-t-il 12 ou 16 sièges, et 14 ou 16 vis ?
- Pourquoi elle se pose : le guide, planche 7, annonce 16 sièges, 14 vis M2x4 et 2 vis M2x5 ; les manuels dessinent 12 sièges (Lite, planche 10) et listent 12 vis plus 2 vis longues (Legacy, planche 44). Voir C-train-01 et C-train-02.
- Page concernée : content/fr/legacy/train.md, section « Les pièces du train ».
- Ce que la page écrit en attendant : les deux versions, sans trancher.
- Qui peut répondre : l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : 12 sièges et 14 vis (12 M2x4 et 2 M2x5).

### Q-train-02 : Quelles sont les tailles des vis, des roues et des goupilles de la liste « Items » ?
- Pourquoi elle se pose : la liste de la planche 44 du manuel du Legacy Kit ne nomme aucune pièce et ne donne aucune taille. La page déduit que les 2 vis longues sont les M2x5 du guide et que les 2 bagues sont les deux roulements du Zero-Coach. Elle ne donne plus de diamètre de roue : voir Q-train-06.
- Page concernée : content/fr/legacy/train.md, section « Les pièces du train ».
- Ce que la page écrit en attendant : ces lectures, marquées comme déductions (la correspondance M2x5 n'est pas écrite dans la page).
- Qui peut répondre : l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : 12 vis M2x4 et 2 vis M2x5 ; 8 grandes roues d'environ 6 mm et 16 petites d'environ 5 mm ; 16 goupilles ; les 2 pièces rondes sont les roulements à billes.

### Q-train-03 : Dans le Legacy Kit et le Starter Kit, les sièges et les caisses de wagon sont-ils livrés déjà montés ?
- Pourquoi elle se pose : seuls les planches 10 et 11 du manuel du Starter Kit Lite montrent le montage des sièges, des caisses et du capot avant. Les manuels du Legacy Kit (planches 44 et 45) et du Starter Kit (planches 36 et 37) s'arrêtent aux châssis attelés.
- Page concernée : content/fr/legacy/train.md, section « Montage ».
- Ce que la page écrit en attendant : « Les manuels du Legacy Kit et du Starter Kit n'ont aucune planche pour les sièges et les caisses de wagon. »
- Qui peut répondre : le propriétaire, l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : le train est le même dans tous les kits : 116 pièces, comptées dans la grille de chaque manuel. Le dessus se monte partout comme sur les planches 10 et 11 du manuel du Starter Kit Lite.

### Q-train-04 : Sur quelles liaisons le manuel autorise-t-il une goutte de super glue ?
- Pourquoi elle se pose : la planche 10 du manuel du Starter Kit Lite dit « certain connections » sans les nommer.
- Page concernée : content/fr/legacy/train.md, section « Les sièges, les caisses de wagon et le capot avant ».
- Ce que la page écrit en attendant : « Elle ne dit pas lesquelles. »
- Qui peut répondre : l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : la page reprend la consigne de la planche sans la commenter, et ajoute de ne jamais coller une barre de maintien à sa tour.

### Q-train-05 : D'où vient l'affirmation « Un roulement ne tourne pas librement sous un poids aussi faible » ?
- Pourquoi elle se pose : la phrase était déjà dans la page du train, sans origine. Aucun des quatre documents ne la contient.
- Page concernée : content/fr/legacy/train.md, section « Ce que c'est ».
- Ce que la page écrit en attendant : rien. La phrase a été retirée de la page, faute d'origine.
- Qui peut répondre : le propriétaire.
- **RÉSOLUE le 2026-12-30** : phrase retirée.

### Q-train-06 : D'où viennent les diamètres de roues 6 mm et 5 mm, la « rotule en POM » de l'attelage et « entièrement moulé par injection » ?
- Pourquoi elle se pose : ces trois affirmations étaient dans la première version de la page du train, sans origine. Le texte du produit sur la boutique, relevé le 27 décembre 2026 (fiche legacy-python-coach), ne donne aucun diamètre, parle de « flexible yet secure joints » pour l'attelage, et ne dit « POM Injection-Molded » que des ensembles de roues. Aucun des quatre documents ne donne ces valeurs.
- Page concernée : content/fr/legacy/train.md, sections « Ce que c'est », « Les pièces du train » et « Étape 6 : l'attelage » ; content/fr/start/glossary.md, entrée « attelage ».
- Ce que la page écrit en attendant : « aucun document ne donne le diamètre des roues » ; pour l'attelage, ce que la planche 45 dessine (une boule tenue dans un clip) et les mots de la boutique. Les trois affirmations ont été retirées.
- Qui peut répondre : le propriétaire, l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : environ 6 mm et environ 5 mm, relevés sur le modèle 3D officiel et recoupés avec le dessin de la planche 7 du guide. Ensembles de roues en POM moulé par injection, d'après la boutique.

### Q-train-07 : Quelle pièce l'équipe et les propriétaires appellent-ils le « crochet » de l'articulation ?
- Pourquoi elle se pose : le cas « Un wagon pend » parle d'un résidu de plastique entre le crochet de l'articulation et son logement. La planche 45 du manuel du Legacy Kit dessine à l'attelage un clip et une boule, et aucun crochet. Voir C-liens-05.
- Page concernée : content/fr/legacy/train.md, section « Un wagon pend, avec un jeu à l'articulation ».
- Ce que la page écrit en attendant : les mots d'origine, et « cette page ne peut donc pas dire laquelle des deux est visée ».
- Qui peut répondre : l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : le clip qui retient la boule du wagon suivant.

### Q-train-08 : Les cas « La rotule semble lâche » et « L'axe est entré dans le mauvais sens » viennent-ils de l'équipe ou des propriétaires ?
- Pourquoi elle se pose : ces deux cas étaient dans la première version de la page, sans origine dans la phrase. Le relevé des sources du site ne les rattache à aucun message précis.
- Page concernée : content/fr/legacy/train.md, section « En cas de problème ».
- Ce que la page écrit en attendant : « De l'équipe et des propriétaires : », comme la ligne de la section Sources.
- Qui peut répondre : le propriétaire.
- **RÉSOLUE le 2026-12-30** : la page les attribue à l'équipe et aux propriétaires, ensemble.

### Q-train-09 : D'où vient la phrase « Les roues sont faites pour MicroCoaster et ne peuvent être ni imprimées ni achetées ailleurs » ?
- Pourquoi elle se pose : la phrase était dans la première version de la page, sans origine. Elle n'est ni dans SOURCES.md ni dans le texte de la boutique.
- Page concernée : content/fr/legacy/train.md, section « Une roue manque ou est abîmée ».
- Ce que la page écrit en attendant : la phrase telle quelle, sans origine.
- Qui peut répondre : le propriétaire.
- **RÉSOLUE le 2026-12-30** : phrase retirée partout. À la place : roues en acier inoxydable usiné CNC, non vendues au détail, ouvrir un ticket.

## La chaîne

### Q-chaine-01 : Combien de maillons à crochet et de maillons plats y a-t-il dans la boîte du Legacy Kit, 45 et 150 ou 39 et 156 ?
- Pourquoi elle se pose : les planches 40 et 41 du manuel officiel donnent l'ordre des maillons, pas leur nombre. L'index de l'édition antérieure compte 45 et 150. La case du chapitre 2 et les quantités de la boutique par segment donnent 39 et 156. Voir C-chaine-01.
- Page concernée : content/fr/legacy/chain.md, section « Combien de maillons ».
- Ce que la page écrit en attendant : les deux décomptes, et « Aucune source ne dit lequel des deux décomptes est celui de la boîte ».
- Qui peut répondre : le propriétaire, l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : 39 et 156.

### Q-chaine-02 : Combien de maillons de chaque sorte y a-t-il dans le Starter Kit et dans le Starter Kit Lite ?
- Pourquoi elle se pose : les planches 34 et 35 du manuel du Starter Kit et 6 et 7 du manuel du Starter Kit Lite ne comptent pas les maillons, et aucun de ces manuels n'a de case pour ce chapitre. Le manuel du Starter Kit Lite ne montre pas non plus quels segments composent son lift. Un calcul à partir des quantités de la boutique n'a pas été écrit, puisque ce même calcul ne retombe pas sur l'index pour le Legacy Kit.
- Page concernée : content/fr/legacy/chain.md, section « Combien de maillons ».
- Ce que la page écrit en attendant : « Pour le Starter Kit et le Starter Kit Lite, aucun document ne compte les maillons. »
- Qui peut répondre : le propriétaire, l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : 27 maillons à crochet et 108 maillons plats, 135 en tout, pour le Starter Kit comme pour le Starter Kit Lite.

### Q-chaine-03 : Sur le Starter Kit Lite, comment ramène-t-on la chaîne vers le haut, et dans quel sens tourne-t-on la manivelle ?
- Pourquoi elle se pose : le manuel du Starter Kit Lite passe de l'étape 2 à l'étape 6 (planches 6 et 7) et garde la phrase « Stop the engine », alors que la planche 5 montre une manivelle. Rien ne décrit le geste qui remplace les étapes 3 à 5.
- Page concernée : content/fr/legacy/chain.md, section « Sur le Starter Kit Lite, une manivelle ».
- Ce que la page écrit en attendant : une déduction marquée comme telle (« c'est la manivelle qui fait ce travail »).
- Qui peut répondre : l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : on tourne la manivelle lentement, dans le sens qui fait monter la chaîne sur le dessus du lift, et on s'arrête avant l'entrée du haut.

### Q-chaine-04 : Par quelle rainure la chaîne entre-t-elle en haut du lift, et quel outil le manuel entend-il par « a tool » ?
- Pourquoi elle se pose : les étapes 1 et 2 (planche 40 du Legacy Kit, planche 34 du Starter Kit) dessinent la chaîne qui descend sur le sommet et un outil en forme de clé Allen, sans nommer l'outil ni l'entrée. Les deux dessins ne placent pas la flèche de l'étape 2 du même côté du lift.
- Page concernée : content/fr/legacy/chain.md, section « Poser la chaîne ».
- Ce que la page écrit en attendant : « D'après le dessin, elle entre par le sommet » et « Déduit de la forme : l'outil dessiné est une clé Allen ».
- Qui peut répondre : l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : la chaîne entre au sommet, dans sa rainure. L'outil dessiné est une clé Allen.

## Les bases communes

### Q-bases-01 : Laquelle des deux embases de la planche 6 est le Track-B, et laquelle est le Track-C ?
- Pourquoi elle se pose : la vignette « Track-B / Track-C » (planche 6 des manuels du Legacy Kit et du Starter Kit) dessine une embase basse et une embase haute côte à côte, sous un seul titre. Aucune planche n'associe un nom à une forme.
- Page concernée : content/fr/legacy/basics.md, section « Track-B et Track-C ».
- Ce que la page écrit en attendant : « La vignette les dessine côte à côte sans dire laquelle est laquelle. »
- Qui peut répondre : l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : le Track-B est l'embase basse, le Track-C la haute.

### Q-bases-02 : Le « potentiometer » de la pose de la chaîne est-il le bouton « Speed-Controll » de la planche 7 ?
- Pourquoi elle se pose : la planche 7 nomme « Speed-Controll » un bouton rotatif. Les planches 41 (Legacy Kit) et 35 (Starter Kit) demandent de mettre « the potentiometer » à zéro. Aucune planche ne relie les deux mots.
- Page concernée : content/fr/legacy/basics.md, section « Le bloc du lift ».
- Ce que la page écrit en attendant : une lecture marquée comme telle (« c'est notre lecture »).
- Qui peut répondre : l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : oui (décision du propriétaire). Le tourner ne change pas grand-chose à l'œil, le lift reste lent, c'est normal.

### Q-bases-03 : À quoi sert la prise USB-C du bloc du lift selon MicroCoaster : charge de l'accu, alimentation sans accu, ou les deux ?
- Pourquoi elle se pose : la planche 7 nomme la prise sans rien en dire. Le seul appui est une réponse de l'équipe sur le forum, reprise dans content/fr/drive/batteries.md.
- Page concernée : content/fr/legacy/basics.md, section « Le bloc du lift ».
- Ce que la page écrit en attendant : « La planche nomme la prise USB-C sans dire à quoi elle sert », avec un renvoi vers « Batteries et alimentation ».
- Qui peut répondre : l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : elle est prévue pour alimenter le moteur seulement. Elle ne charge pas l'accu 18650 et ne fonctionne pas vraiment en pratique. Aucune page ne la présente comme un moyen d'alimenter ou de charger. L'accu se charge à part, dans un chargeur.

### Q-bases-04 : Quelle est la taille du boulon des joints, et quel outil le serre ?
- Pourquoi elle se pose : la planche 6 dessine un boulon à tête cylindrique et un écrou sans cote ni outil. La taille M3 vient du nom du produit sur la boutique, pas d'un manuel.
- Page concernée : content/fr/legacy/basics.md, section « Joint-A sur Joint-A ».
- Ce que la page écrit en attendant : « La planche ne donne pas la taille du boulon », puis le nom du produit de la boutique.
- Qui peut répondre : l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : M3, le « Bolt & Nut Fastener M3 » de la boutique.

### Q-bases-05 : Le « 8 » de « LiPo-18650 8 (not Included) » sur la planche 7 du manuel du Legacy Kit a-t-il un sens ?
- Pourquoi elle se pose : le manuel du Starter Kit imprime la même ligne sans ce chiffre.
- Page concernée : content/fr/legacy/basics.md, section « Ce qui diffère entre les deux manuels ».
- Ce que la page écrit en attendant : les deux lignes telles qu'imprimées.
- Qui peut répondre : l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : non, c'est une coquille.

## Manuel du Starter Kit Lite (legacy/lite-manual)

### Q-lite-01 : Que comptent les 184 pièces imprimées sur la couverture du manuel du Starter Kit Lite ?
- Pourquoi elle se pose : la couverture (manuel du Starter Kit Lite, page 1) écrit « 184 Pcs » sans détail, et le manuel n'a ni case « Required Components » ni liste de pièces du circuit. La fiche kit-starter-kit-lite du catalogue liste 45 plateformes, 4 pieds, 46 joints, 11 supports et 107 pièces de voie, soit 213, sans le lift ni le train.
- Page concernée : content/fr/legacy/lite-manual.md, section « Le manuel et la fiche du kit ».
- Ce que la page écrit en attendant : « Le manuel ne dit pas ce que son chiffre compte. »
- Qui peut répondre : l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : la couverture se cite telle quelle, sans explication.

### Q-lite-02 : Existe-t-il des planches officielles pour monter la base, les supports, le lift et la voie du Starter Kit Lite ?
- Pourquoi elle se pose : le manuel du Starter Kit Lite passe des photos des planches 4 et 5 au chapitre 6 (planche 6). Il n'a pas de sommaire, pas de chapitres 1 à 5, et aucune planche ne dessine la structure ni la voie. On ne peut pas établir si le PDF fourni est complet ou si un autre document accompagnait la boîte.
- Page concernée : content/fr/legacy/lite-manual.md, sections « Ce que ce manuel couvre » et « Le circuit terminé ».
- Ce que la page écrit en attendant : « Aucun document ne les dessine », et la description de ce que les deux photos montrent.
- Qui peut répondre : le propriétaire, l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : non (décision du propriétaire). Le lift est à manivelle.

### Q-lite-03 : Le bloc du lift à manivelle du Starter Kit Lite est-il livré monté, et que montre son autre côté ?
- Pourquoi elle se pose : la planche 5 du manuel du Starter Kit Lite montre un seul côté du bloc, avec la manivelle, une grande roue dentée et un petit pignon. Aucune planche ne dessine ce bloc, alors que les deux autres manuels ont une planche sur le bloc du lift motorisé (manuel du Legacy Kit, planche 7).
- Page concernée : content/fr/legacy/lite-manual.md, section « Le circuit terminé ».
- Ce que la page écrit en attendant : « Le manuel n'écrit rien sur la manivelle : ni son montage, ni le sens dans lequel la tourner. »
- Qui peut répondre : l'équipe MicroCoaster.

### Q-lite-04 : Combien de plateformes, de joints, de supports et de traverses le circuit des planches 4 et 5 utilise-t-il ?
- Pourquoi elle se pose : les deux photos sont prises d'un seul côté et des pièces en cachent d'autres. Les seuls chiffres viennent de la fiche du catalogue (page archivée de la boutique), qui mélange selon sa propre note deux listes de pièces et donne « 165 pièces » pour le système de plateformes contre 106 pour ses familles additionnées.
- Page concernée : content/fr/legacy/lite-manual.md, sections « Le circuit terminé » et « Le manuel et la fiche du kit ».
- Ce que la page écrit en attendant : « La photo ne permet pas de compter les plateformes, les joints, les supports ni les traverses. »
- Qui peut répondre : le propriétaire, l'équipe MicroCoaster.

## Manuel du Starter Kit, structure et voie (legacy/starter-manual)

### Q-starter-01 : Que comptent les 335 pièces imprimées sur la couverture du manuel du Starter Kit ?
- Pourquoi elle se pose : la couverture (manuel du Starter Kit, page 1) écrit « 335 Pcs » sans détail. Les cases des planches 10 à 32 additionnent 376 pièces (102, 93, 10, environ 169 et 2 pour les chapitres 2 à 6), sans la spine, la chaîne ni le train. Le chapitre 9 du sommaire, « Components index », qui aurait pu le dire, n'est pas dans le manuel.
- Page concernée : content/fr/legacy/starter-manual.md, introduction (quatrième paragraphe).
- Ce que la page écrit en attendant : « Le manuel ne dit pas ce que les 335 comptent. »
- Qui peut répondre : l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : la couverture se cite telle quelle, sans explication. Le total est calculé par l'index de la page.

### Q-starter-02 : Le chapitre 9, « Components index », existe-t-il dans une autre édition du manuel du Starter Kit ?
- Pourquoi elle se pose : le sommaire (manuel du Starter Kit, page 4) l'annonce, et le manuel passe de la planche 37 aux photos de la page 38. Le PDF fourni fait 40 pages.
- Page concernée : content/fr/legacy/starter-manual.md, introduction.
- Ce que la page écrit en attendant : « Le chapitre 9, l'index des pièces, n'est pas dans le manuel : aucune planche ne le dessine. »
- Qui peut répondre : le propriétaire, l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : aucune page ne l'imprime. La page le reconstitue : « 9. Index des pièces », calculé par `::kitindex starter`.

### Q-starter-03 : Quelle lettre portent les Feet de chaque planche du manuel du Starter Kit ?
- Pourquoi elle se pose : les cases des planches 12, 14, 18, 20 et 24 dessinent des Feet de plusieurs longueurs, sans lettre. La longueur dessinée ne suffit pas à choisir entre Feet-A, Feet-B, Feet-C et Feet-D avec certitude.
- Page concernée : content/fr/legacy/starter-manual.md, introduction et grilles des chapitres 2 et 3.
- Ce que la page écrit en attendant : les Feet sont comptés ensemble (5 au chapitre 2, 7 au chapitre 3).
- Qui peut répondre : l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : leur longueur les distingue : 6 Feet-A, 6 Feet-B et 2 Feet-C dans le kit.

### Q-starter-04 : Combien de Feet et quel support faut-il vraiment pour les deux chevalets du lift du Starter Kit ?
- Pourquoi elle se pose : voir C-starter-01 et C-starter-02. Les cases et les dessins du chapitre 2 ne donnent pas le même compte.
- Page concernée : content/fr/legacy/starter-manual.md, chapitre 2, encart « Deux écarts entre les cases et les dessins ».
- Ce que la page écrit en attendant : les deux versions, sans trancher.
- Qui peut répondre : le propriétaire (avec une boîte), l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : sept Feet au chapitre 2 (3 Feet-A, 4 Feet-B). Second chevalet : une jambe Support-D et Support-C, une entretoise Support-B et Support-D.

## Guide, planches 12 à 16 : le looping

### Q-looping-01 : Combien de Support-E, de pieds (et de quelle longueur), de boulons et de clips de spine faut-il pour le looping du guide ?
- Pourquoi elle se pose : la liste de la planche 13 du guide ne compte ni Support-E, ni Feet, ni boulons, ni clips de spine, alors que les planches 12 et 13 en dessinent (deux lettres E, sept bras, un boulon par articulation).
- Page concernée : content/fr/layout/looping.md, « Ce que la liste ne compte pas ».
- Ce que la page écrit en attendant : la liste de ce que les dessins montrent et que la liste ne nomme pas, sans quantité inventée.
- Qui peut répondre : l'équipe MicroCoaster.

### Q-looping-02 : Quelle longueur de rails et de spine le looping du guide demande-t-il, et quelles sont ses dimensions (hauteur, emprise) ?
- Pourquoi elle se pose : la planche 13 compte 120 Track-A mais ne donne aucune longueur de voie ; aucune cote n'est imprimée sur les planches 12 et 13.
- Page concernée : content/fr/layout/looping.md, « Ce que le guide ne couvre pas ».
- Ce que la page écrit en attendant : que le guide ne donne ni la longueur de voie ni les dimensions.
- Qui peut répondre : l'équipe MicroCoaster.

### Q-looping-03 : Quelle hauteur de départ ou quelle vitesse faut-il pour que le train franchisse ce looping, et se monte-t-il avec les seules pièces d'un kit ?
- Pourquoi elle se pose : le guide, planches 12 et 13, ne donne ni vitesse, ni hauteur, ni le kit ou l'extension d'où viennent les pièces.
- Page concernée : content/fr/layout/looping.md, « Avant de le construire » et « Ce que le guide ne couvre pas ».
- Ce que la page écrit en attendant : un renvoi vers « Concevoir un circuit » pour la vitesse, attribué aux propriétaires ; et, pour le kit, la puce « Le kit qui contient ces pièces. Le guide ne dit pas si la liste tient dans un kit ou s'il faut l'acheter à part. »
- Qui peut répondre : le propriétaire, l'équipe MicroCoaster.

### Q-looping-04 : La force « constante » de la planche 12 du guide est-elle la force ressentie par le passager (les g) ?
- Pourquoi elle se pose : le guide, planche 12, écrit que la courbure est dessinée « to maintain a constant force » sans nommer la force.
- Page concernée : content/fr/layout/looping.md, « La forme ».
- Ce que la page écrit en attendant : « Il ne dit pas de quelle force il s'agit », puis le renvoi vers les forces g de la planche 6.
- Qui peut répondre : l'équipe MicroCoaster.

## Audit du manuel du Legacy Kit (pages 1 à 5, 10 à 39, 42, 43, 46 à 48)

### Q-legacy-audit-01 : Quelle poutre est mal nommée dans le manuel imprimé, et sur quelle planche ?
- Pourquoi elle se pose : la page dit « une poutre est mal nommée dans le manuel imprimé » (il manque un Support-B, il reste un Support-C). Dans le PDF officiel, les lettres imprimées sur les supports dessinés et les quantités des cases concordent sur toutes les planches (manuel du Legacy Kit, planches 10 à 14, 16, 17, 20 à 23, 26, 28). Le comptage ne désigne donc aucune planche. Il manque : la planche en cause, et si le PDF officiel est identique au manuel imprimé.
- Page concernée : content/fr/legacy/manual.md, « 2. Monter le lift », encart « Si un support est trop serré ou trop lâche » ; content/fr/legacy/tips.md, « Supports et joints ».
- Ce que la page écrit en attendant : « S'il vous manque un Support-B et qu'il vous reste un Support-C, prenez le C : une poutre est mal nommée dans le manuel imprimé. »
- Qui peut répondre : le propriétaire, l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : le conseil concerne la planche 13 du manuel du Starter Kit : la case de la planche 12 oublie un Support-B. Dans le manuel du Legacy Kit, lettres dessinées et cases concordent partout. /legacy/tips est corrigé.

### Q-legacy-audit-02 : « two tiny fasteners to differentiate » désigne-t-il les deux liens de passerelle ou les deux longueurs de vis ?
- Pourquoi elle se pose : manuel du Legacy Kit, planche 43 : « Attention, there are two tiny fasteners to differentiate. », suivi de deux cadres qui montrent chacun un lien (« at the top », « along the catwalk »). La case voisine oppose les vis M2x4 et M2x5, et le manuel appelle ailleurs « fasteners » les vis. La planche ne dit pas non plus en quoi les deux liens diffèrent.
- Page concernée : content/fr/legacy/manual.md, « 14. Installer la passerelle du lift ».
- Ce que la page écrit en attendant : « Le manuel prévient que les liens sont de deux sortes qui se ressemblent : l'un se place au sommet, les trois autres le long de la passerelle. »
- Qui peut répondre : l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : les deux sortes de lien de passerelle, confirmées par les modèles 3D officiels.

### Q-legacy-audit-03 : Combien de tabliers et de garde-corps de passerelle le kit contient-il, et quelles vis prennent les vignettes 6 et 7 de la planche 43 ?
- Pourquoi elle se pose : les planches 37 et 42 dessinent les tabliers et les garde-corps sans quantité, et aucune case ne les liste. La planche 42 détoure cinq sections le long du lift, c'est un comptage sur le dessin. Les vignettes 6 et 7 de la planche 43 montrent des vis par-dessous sans étiquette de taille ; sept consoles à quatre vis feraient les 28 M2x5 de la case, c'est une déduction.
- Page concernée : content/fr/legacy/manual.md, « 11. Installer la passerelle de freinage » et « 14. Installer la passerelle du lift » ; data/catalogue.json, legacyKitSteps 11 et 14.
- Ce que la page écrit en attendant : rien sur le nombre de sections ; « Les consoles se vissent sur le lift avec des vis M2x5, et les quatre liens de passerelle avec des vis M2x4. »
- Qui peut répondre : l'équipe MicroCoaster.
- **RÉSOLUE le 2026-12-30** : passerelle de freinage : un tablier et un garde-corps, dans la boîte. Passerelle du lift (extension) : cinq sections avec leur garde-corps. Chaque console prend quatre M2x5, deux dans le lift ou le segment et deux dans la passerelle. Chaque lien prend deux M2x4.
