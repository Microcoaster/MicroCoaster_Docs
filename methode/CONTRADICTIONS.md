# Contradictions entre les sources

État au 2026-12-30 : le propriétaire a tranché. Les erreurs des manuels sont corrigées directement dans la documentation, et le lecteur ne voit plus de contradiction ouverte. Chaque entrée tranchée porte une ligne « RÉSOLUE le 2026-12-30 » avec la valeur retenue. Les lignes « Traitement dans la page » décrivent l'état d'avant. Restent à clore par leurs agents : C-looping-01 et C-looping-02.

Chaque agent ajoute ici, en fin de fichier et sous le titre de son périmètre, les deux versions d'un fait que les sources donnent différemment, avec leurs planches, dans la forme fixée par la section 8.1 de `REFERENTIEL.md`, sans trancher et sans réécrire les entrées des autres.

## Guide, planches 1 à 6 et 8 à 11 (layout/physics)

### C-physics-01 : le sommaire du guide et son contenu
- Version A : sept parties numérotées, dont 3.2 Minimizing Friction, 5.1 à 5.5, 6.1, 6.2 et 7.1 Train Design and Weight Distribution ; le titre « Rollercoaster Dynamics » désigne la partie 7, sur le train. Guide, planche 3.
- Version B : les numéros s'arrêtent à 4.2 ; « Rollercoasters Dynamics » est le titre de la planche 6, qui traite du frottement et des forces g ; la heartline (planches 8 et 9) et « The art of shaping » (planches 10 et 11) ne sont pas au sommaire ; aucun texte sur 5.1, 5.3, 5.4, 5.5, 6.1 ni sur la répartition du poids. Guide, planches 4 à 13.
- Page concernée : content/fr/layout/physics.md, « Ce que le guide ne couvre pas ».
- Traitement dans la page : un tableau de correspondance et un paragraphe sur les titres.
- **RÉSOLUE le 2026-12-30** : la page suit le sommaire du guide en entier. Les parties annoncées et absentes du texte (3.2, 5.1, 5.3, 5.4, 5.5, 6.1, 7.1) sont écrites pour la documentation, et la section « Sources » dit lesquelles. La section « Ce que le guide ne couvre pas » n'existe plus.

### C-physics-02 : conservation de l'énergie, deux phrases de la même planche
- Version A : la somme de l'énergie potentielle et de l'énergie cinétique reste constante sans frottement ni résistance de l'air. Guide, planche 5, section 2.3.
- Version B : sans frottement, l'énergie potentielle de départ est égale à l'énergie cinétique finale « at any point along the track ». Guide, planche 5, section 2.3.
- Page concernée : content/fr/layout/physics.md, « Des formulations à lire avec prudence », point 1.
- Traitement dans la page : les deux phrases sont données, la remarque est marquée comme notre lecture.
- **RÉSOLUE le 2026-12-30** : la page écrit le bilan d'énergie avec les pertes (2.3). La section « Des formulations à lire avec prudence » n'existe plus.

### C-physics-03 : d'où vient la sensation de poids
- Version A : la gravité cause la sensation de poids. Guide, planche 4, section 1.1.
- Version B : à 1 g, une personne ressent une force normale égale à son poids, « as if their weight has increased by a factor of 1 ». Guide, planche 6, section 4.1.
- Page concernée : content/fr/layout/physics.md, « Des formulations à lire avec prudence », points 2 et 3.
- Traitement dans la page : les deux versions sont données avec leurs planches.
- **RÉSOLUE le 2026-12-30** : la sensation de poids est la poussée du siège, pas la gravité elle-même (4.1).

### C-physics-04 : ce qui fait une force dans une courbe
- Version A : la force nécessaire grandit avec la vitesse et avec le serrage de la courbe. Guide, planche 4, section 1.3.
- Version B : les g positifs viennent des moments d'accélération (monter une bosse, passer un looping), les g négatifs des moments de décélération (descendre une bosse, courbe vers le haut). Guide, planche 6, section 4.2.
- Page concernée : content/fr/layout/physics.md, « Des formulations à lire avec prudence », point 4.
- Traitement dans la page : les deux versions sont données avec leurs planches.
- **RÉSOLUE le 2026-12-30** : plus lourd là où la voie se courbe vers le haut, plus léger là où elle se courbe vers le bas (4.2). La page dit en une phrase que la page 6 du guide donne les exemples à l'envers.

## Le train

### C-train-01 : nombre de vis du train
- Version A : « 14x M2x4 fasteners » et « 2 M2x5 fasteners », soit 16 vis, guide « Rollercoaster Physics and Kinematics », planche 7.
- Version B : liste « Items » avec 12 vis et 2 vis plus longues, soit 14, sans taille imprimée, et 14 vis dessinées aux étapes 2 à 5, manuel du Legacy Kit, planches 44 et 45 (identique : Starter Kit, planches 36 et 37 ; Starter Kit Lite, planches 8 et 9).
- Page concernée : content/fr/legacy/train.md et content/en/legacy/train.md, section « Les pièces du train ».
- Traitement dans la page : les deux versions en une puce, sans trancher.
- **RÉSOLUE le 2026-12-30** : 14 vis : 12 M2x4 et 2 M2x5. Le « 14x M2x4 » du guide est faux.

### C-train-02 : nombre de sièges du train
- Version A : « 3x Coaches » et « 16x Passenger Seats », guide, planche 7.
- Version B : quatre sièges dessinés dans une caisse de wagon marquée « x3 », soit 12 par calcul, manuel du Starter Kit Lite, planche 10.
- Page concernée : content/fr/legacy/train.md et content/en/legacy/train.md, section « Les pièces du train » et tableau « Ce que c'est ».
- Traitement dans la page : les deux versions en une puce, le calcul 3 x 4 = 12 est donné.
- **RÉSOLUE le 2026-12-30** : 12 sièges, 4 par wagon et 3 wagons. Le « 16 » du guide est faux.

### C-train-03 : titre du chapitre qui monte le dessous du train
- Version A : « 15. Wheel assembly guide », manuel du Legacy Kit, planche 44.
- Version B : « 7. Chassis assemply guide », manuel du Starter Kit, planche 36, pour les mêmes dessins.
- Version C : « 7. Coach assemply guide », manuel du Starter Kit Lite, planche 8, pour les mêmes dessins. Le même manuel imprime « 7. Chassis assemply guide » sur sa planche 10 pour un autre contenu (sièges et caisses), avec le même numéro 7.
- Page concernée : content/fr/legacy/train.md et content/en/legacy/train.md, section « Montage ».
- Traitement dans la page : les trois titres sont cités avec leurs planches, la page emploie les termes du référentiel (ensemble de roues, châssis avant, châssis de wagon).
- **RÉSOLUE le 2026-12-30** : un seul chapitre sous trois titres. Les pages emploient les termes du référentiel, le glossaire donne la correspondance.

### C-train-04 : portée de la consigne « Keep all fasteners half way in »
- Version A : la phrase dit « all fasteners », manuel du Legacy Kit, planche 44 (identique dans les deux autres manuels).
- Version B : le trait qui porte la phrase relie seulement les 2 vis plus longues de la liste aux deux vis de l'étape 2, mêmes planches 44 et 45.
- Page concernée : content/fr/legacy/train.md et content/en/legacy/train.md, section « Étape 1 : les quatre ensembles de roues ».
- Traitement dans la page : la phrase et le tracé du trait sont décrits tous les deux. À noter : la page du manuel Legacy applique la consigne à toutes les vis, la page du manuel Lite aux deux vis longues.
- **RÉSOLUE le 2026-12-30** : seules les 2 vis M2x5 du châssis avant restent engagées à moitié. Les 12 M2x4 se serrent. Les pages des manuels du Legacy Kit et du Starter Kit sont alignées sur /legacy/train.

## La chaîne

### C-chaine-01 : nombre de maillons du Legacy Kit
- Version A : 45 maillons à crochet et 150 maillons plats, index de l'édition antérieure du manuel du Legacy Kit (dernière planche, reprise dans `legacyKitSteps` du catalogue pour le chapitre 13).
- Version B : 39 maillons à crochet et 156 maillons plats, calculés avec la case du chapitre 2 du manuel officiel du Legacy Kit (un Lift-Segment-A, deux Lift-Segment-B, deux Lift-Segment-C, planches 10 à 15) et les maillons que la boutique livre avec chaque segment (5 et 20, 12 et 48, 5 et 20, relevé du 27 décembre 2026). Le total est 195 dans les deux versions.
- Page concernée : content/fr/legacy/chain.md et content/en/legacy/chain.md, section « Combien de maillons ».
- Traitement dans la page : encart `:::note Deux décomptes pour le Legacy Kit`, les deux versions avec leur origine, sans trancher. La page figée /legacy/manual (chapitre 13) ne donne que la version A.
- **RÉSOLUE le 2026-12-30** : 39 maillons à crochet et 156 maillons plats, 195 en tout. La répartition 45 et 150 de l'ancien index est fausse.

### C-chaine-02 : « arrêtez le moteur » dans le manuel d'un kit à manivelle
- Version A : « Stop the engine before the chain reaches the entrance at the top to connect it to the first piece », manuel du Starter Kit Lite, planche 7.
- Version B : le lift du Starter Kit Lite se tourne avec une manivelle, manuel du Starter Kit Lite, planche 5 (photo). Aucune planche de ce manuel ne dessine de moteur, et les étapes 3 à 5 (bouton de vitesse, interrupteur) des planches 41 du Legacy Kit et 35 du Starter Kit n'y sont pas.
- Page concernée : content/fr/legacy/chain.md et content/en/legacy/chain.md, section « Sur le Starter Kit Lite, une manivelle ».
- Traitement dans la page : les deux faits sont donnés avec leurs planches. La lecture « la manivelle remplace le moteur » est marquée comme déduction.
- **RÉSOLUE le 2026-12-30** : erreur du manuel. Sur le Starter Kit Lite, on arrête de tourner la manivelle.

### C-chaine-03 : numéro du chapitre de la chaîne dans le manuel du Starter Kit
- Version A : chapitre 7, « Chain assembly & installation », sommaire du manuel du Starter Kit, page 4.
- Version B : « 6. Chain Assembly & Installation », titre imprimé sur la planche 34 du même manuel.
- Page concernée : content/fr/legacy/chain.md et content/en/legacy/chain.md, section « Ce qui change d'un manuel à l'autre ». La page /legacy/starter-manual traite le même écart dans son chapitre 7.
- Traitement dans la page : tableau de comparaison et une phrase, sans trancher.
- **RÉSOLUE le 2026-12-30** : chapitre 7, comme au sommaire. Le 6 imprimé sur la planche est une erreur de numérotation.

## Les bases communes

### C-bases-01 : titre de l'encadré du bloc du lift
- Version A : « Lift-Unit-2 », manuel du Legacy Kit, planche 7.
- Version B : « Joint-C », manuel du Starter Kit, planche 7, au-dessus du même dessin du bloc du lift. « Joint-C » est aussi le titre d'une vignette de la planche 6 des deux manuels.
- Page concernée : content/fr/legacy/basics.md et content/en/legacy/basics.md, section « Ce qui diffère entre les deux manuels ».
- Traitement dans la page : tableau de comparaison, une phrase, et la planche 7 du manuel du Starter Kit montrée. Sans trancher.
- **RÉSOLUE le 2026-12-30** : le dessin est bien le bloc du lift. Le titre « Joint-C » de la planche 7 du manuel du Starter Kit est un reste de la planche 6.

### C-bases-02 : ligne de l'accu sur la planche 7
- Version A : « LiPo-18650 8 (not Included) », avec un « 8 » isolé, manuel du Legacy Kit, planche 7.
- Version B : « LiPo-18650 (Not included) », manuel du Starter Kit, planche 7.
- Page concernée : content/fr/legacy/basics.md et content/en/legacy/basics.md, section « Ce qui diffère entre les deux manuels ».
- Traitement dans la page : les deux lignes sont citées dans le tableau. Le texte de la section « Le bloc du lift » ne reprend que ce qui est commun (« LiPo-18650 », « not included »).
- **RÉSOLUE le 2026-12-30** : accu 18650, non fourni. Le « 8 » isolé du manuel du Legacy Kit est une coquille.

### C-bases-03 : capacité de l'accu
- Version A : « Capacity: ≥ 2000 mAh recommended », manuels du Legacy Kit et du Starter Kit, planche 7.
- Version B : « 3000 à 3500 mAh est l'idéal », réponses de l'équipe sur le forum, juin 2025, reprises dans content/fr/drive/batteries.md, section « Caractéristiques ».
- Page concernée : content/fr/legacy/basics.md et content/en/legacy/basics.md, section « Le bloc du lift ».
- Traitement dans la page : la page donne le chiffre du manuel et renvoie à « Batteries et alimentation » pour le choix de l'accu. Les deux chiffres sont compatibles (3000 est au-dessus de 2000), mais ce ne sont pas les mêmes.
- **RÉSOLUE le 2026-12-30** : les deux chiffres sont donnés ensemble dans /drive/batteries : 2000 mAh ou plus selon le manuel, 3000 à 3500 mAh idéal selon l'équipe.

### C-bases-04 : sens de la liaison des plateformes, entre la planche et la page du manuel du Legacy Kit
- Version A : le disque d'une plateforme descend dans l'anneau de la suivante, manuels du Legacy Kit et du Starter Kit, planche 8, vignette « Platform connection » (flèche sous le disque), et planche 10.
- Version B : « l'anneau d'une plateforme qui se pose sur le disque de la suivante », légende de la planche 8 dans content/fr/legacy/manual.md (page figée).
- Page concernée : content/fr/legacy/basics.md et content/en/legacy/basics.md, section « La liaison des plateformes ».
- Traitement dans la page : la page décrit ce que la flèche de la planche montre. L'écart est avec une page du site, pas entre deux documents sources.
- **RÉSOLUE le 2026-12-30** : le disque d'une plateforme descend dans l'anneau de la suivante. La page du manuel du Legacy Kit l'écrit ainsi.

## Manuel du Starter Kit Lite (legacy/lite-manual)

### C-lite-01 : nombre de pièces du Starter Kit Lite
- Version A : « 184 Pcs », manuel du Starter Kit Lite, page 1 (couverture).
- Version B : pas de total ; 45 plateformes, 4 pieds, 46 joints, 11 supports et 107 pièces de voie, soit 213 sans le lift ni le train, et « 165 pièces » pour le système de plateformes, fiche kit-starter-kit-lite du catalogue (page archivée de la boutique officielle).
- Page concernée : content/fr/legacy/lite-manual.md et content/en/legacy/lite-manual.md, section « Le manuel et la fiche du kit ».
- Traitement dans la page : tableau de comparaison et un paragraphe qui donne les termes du calcul, sans trancher.
- **RÉSOLUE le 2026-12-30** : la couverture se cite telle quelle, « La couverture du manuel imprime 184 pièces », sans explication. Le total du kit est celui que calcule l'index de sa page.

### C-lite-02 : nom du kit
- Version A : « Lite-Kit », manuel du Starter Kit Lite, page 1 (couverture).
- Version B : « Starter Kit Lite », annoncé sous le nom « Legacy-Lite », fiche kit-starter-kit-lite du catalogue.
- Page concernée : content/fr/legacy/lite-manual.md et content/en/legacy/lite-manual.md, introduction et section « Le manuel et la fiche du kit ».
- Traitement dans la page : la page garde le nom du catalogue et dit une fois ce que la couverture imprime.
- **RÉSOLUE le 2026-12-30** : Starter Kit Lite. La page dit une fois que la couverture imprime « Lite-Kit ».

### C-lite-03 : numéros de chapitre sans sommaire, et le numéro 7 donné deux fois
- Version A : « 6. Chain Assembly & Installation », manuel du Starter Kit Lite, planche 6, premier chapitre du manuel.
- Version B : « 7. Coach assemply guide », planche 8, et « 7. Chassis assemply guide », planche 10, dans le même manuel.
- Page concernée : content/fr/legacy/lite-manual.md et content/en/legacy/lite-manual.md, section « Ce que ce manuel couvre » et les deux chapitres 7. Voir aussi C-train-03 et C-chaine-02, qui traitent le titre du chapitre et la phrase « arrêtez le moteur ».
- Traitement dans la page : la page suit les numéros imprimés, distingue les deux chapitres 7 par leur titre et le dit en une phrase.
- **RÉSOLUE le 2026-12-30** : les deux chapitres 7 sont une erreur du manuel (décision du propriétaire).

## Manuel du Starter Kit, structure et voie (legacy/starter-manual)

### C-starter-01 : nombre de Feet du chapitre 2
- Version A : cinq Feet, cases des planches 12 (2) et 14 (3) ; la case de la planche 10 n'en liste aucun, manuel du Starter Kit.
- Version B : sept Feet dessinés en noir, planches 11 (2), 13 (2) et 14 (3), manuel du Starter Kit.
- Page concernée : content/fr/legacy/starter-manual.md et content/en/legacy/starter-manual.md, chapitre 2.
- Traitement dans la page : encart « Deux écarts entre les cases et les dessins ». La grille garde le chiffre des cases (5).
- **RÉSOLUE le 2026-12-30** : sept Feet au chapitre 2, 3 Feet-A et 4 Feet-B. La case de la planche 10 oublie les deux Feet-B de la planche 11. Pour le kit entier : 6 Feet-A, 6 Feet-B, 2 Feet-C.

### C-starter-02 : Support-B ou Support-C sur le second chevalet
- Version A : deux Support-D et deux Support-C, aucun Support-B, case de la planche 12, manuel du Starter Kit.
- Version B : supports marqués D, C, B et D sur le dessin de la planche 13, manuel du Starter Kit.
- Page concernée : content/fr/legacy/starter-manual.md et content/en/legacy/starter-manual.md, chapitre 2.
- Traitement dans la page : même encart. La grille garde les cases (Support-B : 1, celui de la planche 16 ; Support-C : 5).
- **RÉSOLUE le 2026-12-30** : Support-B. La case de la planche 12 oublie un Support-B, le dessin de la planche 13 a raison.

### C-starter-03 : numéros de chapitre, sommaire contre planches
- Version A : 4 « Track spine installation », 5 « Track assembly », 6 « Rail connection », 7 « Chain assembly & installation », 8 « Chassis assembly guide », 9 « Components index », sommaire, manuel du Starter Kit, page 4.
- Version B : « 4. Track-spine installation » (planche 28), « 4. Track assembly » (planche 30), « 5. Rail connection » (planche 32), « 6. Chain Assembly & Installation » (planche 34), « 7. Chassis assemply guide » (planche 36), et aucun chapitre 9, même manuel.
- Page concernée : content/fr/legacy/starter-manual.md et content/en/legacy/starter-manual.md, introduction.
- Traitement dans la page : la page suit le sommaire et signale l'écart une fois.
- **RÉSOLUE le 2026-12-30** : la page suit le sommaire. Les numéros imprimés sur les planches à partir du second « 4 » sont décalés d'un rang.

### C-starter-04 : nombre de pièces du Starter Kit
- Version A : « 335 Pcs », manuel du Starter Kit, page 1 (couverture).
- Version B : 376 pièces en additionnant les cases des planches 10 à 32 (102, 93, 10, environ 169 dont environ 168 traverses, 2), sans la spine, la chaîne ni le train. La fiche kit-starter-kit du catalogue relève d'autres chiffres encore pour les plateformes (308, 304, 335 et 355 selon la source).
- Page concernée : content/fr/legacy/starter-manual.md et content/en/legacy/starter-manual.md, introduction (quatrième paragraphe).
- Traitement dans la page : les deux chiffres, et « Le manuel ne dit pas ce que les 335 comptent ». La page écrit « environ 168 traverses », donc 376 au total.
- **RÉSOLUE le 2026-12-30** : la couverture se cite telle quelle, « La couverture du manuel imprime 335 pièces », sans explication. Le total est calculé par `::kitindex starter`.

## Guide, planches 12 à 16 : le looping

### C-looping-01 : les Support-E du looping
- Version A : deux tubes portent la lettre E sur la vue de côté, guide, planche 12.
- Version B : la liste « Instruction » s'arrête à « 6x Support-D » et ne compte aucun Support-E, guide, planche 13.
- Page concernée : content/fr/layout/looping.md et content/en/layout/looping.md, section « Les pièces » (« The parts »).
- Traitement dans la page : encart `:::note` « La lettre E est sur le dessin, pas dans la liste », rappelé dans « Ce que la liste ne compte pas ».

### C-looping-02 : les pieds de la base du looping
- Version A : la vue de dessus dessine sept bras au bord de la ligne de plateformes, chacun fini par un hexagone (déduit de la forme : des pieds Feet avec leur Fundament), guide, planche 13.
- Version B : la liste « Instruction » de la même planche n'a aucune ligne Feet, guide, planche 13.
- Page concernée : content/fr/layout/looping.md et content/en/layout/looping.md, sections « La base et la vue en bout » et « Ce que la liste ne compte pas ».
- Traitement dans la page : deux phrases, l'identification des bras étant marquée comme déduction.

## Audit du manuel du Legacy Kit (pages 1 à 5, 10 à 39, 42, 43, 46 à 48)

### C-legacy-audit-01 : 610 pièces sur la couverture, 707 dans les cases
- Version A : « 140325 / 610 Pcs / Age 8+ », manuel du Legacy Kit, page 1 (couverture).
- Version B : les cases « Required Components » et les étiquettes des planches 10 à 43 du même manuel s'additionnent à 707 pièces (chapitres 2 à 8, 10 à 12 et 14), dont « ~285 » traverses (planche 34), 68 vis (planches 11, 37 et 43) et les 47 pièces du chapitre 14. Le chapitre 13 (chaîne) et le chapitre 15 (roues) n'ont pas de case.
- Page concernée : content/fr/legacy/manual.md et content/en/legacy/manual.md, introduction ; data/catalogue.json, legacyKitStepTotal (902 avec 195 maillons venus d'une autre édition).
- Traitement dans la page : la page écrit « 610 pièces » et ne signale pas l'écart. Il est décrit dans SOURCES.md. Page figée, non modifiée.
- **RÉSOLUE le 2026-12-30** : la couverture se cite telle quelle, « La couverture du manuel imprime 610 pièces », sans explication. Le total est calculé par `::kitindex legacy`, extension à part.

### C-legacy-audit-02 : la passerelle du lift, dans le manuel du kit ou vendue à part
- Version A : le manuel du Legacy Kit consacre son chapitre 14 à la passerelle du lift (planches 42 et 43, case de 7 consoles, 4 liens, 8 M2x4 et 28 M2x5) sans dire qu'elle est en option, et dessine le circuit avec cette passerelle sur la couverture (page 1) et sur la double page 4 et 5.
- Version B : « La passerelle du lift est vendue séparément des kits », page du manuel, d'après une déclaration de l'équipe relevée dans SOURCES.md (Discord, 3 novembre 2025) et la fiche « Catwalk for Lift-Hill » de la boutique.
- Page concernée : content/fr/legacy/manual.md et content/en/legacy/manual.md, « 14. Installer la passerelle du lift ».
- Traitement dans la page : la page donne la version B sans nommer son origine et demande de passer le chapitre si on n'a pas la passerelle. Elle ne dit pas que le manuel la dessine sur le circuit terminé. Page figée, non modifiée.
- **RÉSOLUE le 2026-12-30** : la passerelle du lift est une extension vendue à part, hors de la boîte et hors des comptages. La page du manuel lui donne la section « Extension : la passerelle du lift », qui dit que le manuel lui consacre son chapitre 14 et la dessine pages 4 et 5.

## Vocabulaire et renvois (glossaire commun, agent des liens)

Ces entrées ne sont pas des contradictions entre documents sources. Ce sont des mots qui ne désignent pas la même chose d'une page à l'autre du site, relevés en écrivant le glossaire (`/start/glossary`). Le glossaire retient une version et le dit ici. Les pages ne sont pas modifiées.

### C-liens-01 : Track-B et Track-C, traverse sur embase ou embase seule
- Version A : « Track-B et Track-C sont des traverses fixées sur une embase », page `/legacy/parts`, section « La voie », d'après le rendu de la boutique. La fiche du clip de spine le décrit comme une « traverse avec une pince ».
- Version B : « deux embases rondes », sur lesquelles descend une pièce à deux bras identifiée comme le clip de spine (déduction), page `/legacy/basics`, section « Track-B et Track-C », d'après la planche 6 des manuels. La fiche du Track-B dit que le dessin du manuel montre l'embase seule.
- Page concernée : `/start/glossary`, section « La voie », et `/start/index`.
- Traitement dans la page : le glossaire suit la version B, celle de la page de référence `/legacy/basics`. Voir aussi Q-bases-01.
- **RÉSOLUE le 2026-12-30** : Track-B et Track-C sont des embases rondes, chacune reçoit un clip de spine. /legacy/parts et les fiches l'écrivent ainsi.

### C-liens-02 : le mot « embase » désigne trois pièces
- Version A : les Track-B et Track-C (« deux embases rondes »), `/legacy/basics` et `/layout/looping`.
- Version B : le Fundament (« l'embase hexagonale »), `/legacy/basics` et sa fiche ; et le socle du bloc du lift (« l'embase du bloc du lift »), `/legacy/basics` et `/legacy/manual`. La page `/legacy/lite-manual` écrit « une embase ronde placée à l'écart » sans dire laquelle. En anglais, « base » désigne en plus la ligne de plateformes.
- Page concernée : `/start/glossary`, sections « La base et la structure » et « La voie ».
- Traitement dans la page : tranché le 30 décembre 2026, un mot par pièce. « Embase » (en : « mount ») ne désigne plus que les Track-B et Track-C, et a son entrée au glossaire. Le Fundament est « le socle hexagonal » (en : « the hexagonal pad »), le bloc du lift a un « boîtier » (en : « housing »), et l'appui rond de la photo de `/legacy/lite-manual` est « un socle rond » (en : « a round pad »). En anglais, « base » ne désigne plus que la ligne de plateformes. Reste la page figée `/legacy/manual`, qui garde ses mots.

### C-liens-03 : bouton de vitesse ou potentiomètre, et le statut de leur identité
- Version A : « Les manuels ne disent pas que ce potentiomètre est le bouton "Speed-Controll" de la planche 7 : c'est notre lecture », `/legacy/basics`, section « Le bloc du lift » (voir Q-bases-02).
- Version B : les pages `/drive/lift-hill` (« Régler la vitesse ») et `/legacy/manual` (chapitre 13 et « Premier tour ») emploient « potentiomètre » seul, sans le relier au bouton de vitesse. La phrase de `/legacy/chain` qui écrivait l'identité comme un fait a été remplacée : l'étape 3 de « Poser la chaîne » la marque maintenant comme une lecture, et `/legacy/starter-manual` (fin du chapitre 8) aussi.
- Page concernée : `/start/glossary`, sections « Le lift et la chaîne » et « Un même objet, plusieurs noms ».
- Traitement dans la page : le glossaire garde « bouton de vitesse » (référentiel 4.3) et marque l'identité comme une lecture, comme `/legacy/basics`.
- **RÉSOLUE le 2026-12-30** : le « potentiometer » est le bouton « Speed-Controll » du bloc du lift (décision du propriétaire). Le tourner change peu, le lift reste lent.

### C-liens-04 : « emplacement », « seat » et « socket »
- Version A : en anglais, `/legacy/basics` appelait « seat » le logement rond d'une plateforme, d'un pied ou du sommet d'un Track-B. Corrigé le 30 décembre 2026 : la page écrit « socket » pour le pied et « recess » pour le sommet d'un Track-B.
- Version B : les fiches du catalogue l'appellent « socket ». La page `/legacy/train` emploie « seat » pour le siège d'un passager.
- Page concernée : `/start/glossary` (version anglaise), section « The base and the structure ».
- Traitement dans la page : le glossaire a une entrée « socket » pour le logement et une entrée « seat » pour le siège du train. La prise du bloc du lift s'écrit « USB-C port » sur les pages du chantier ; la page figée `/legacy/manual` écrit « USB-C socket ». En français le mot est « emplacement » partout.
- **RÉSOLUE le 2026-12-30** : « socket » pour le logement, « seat » pour le siège du train. La prise du bloc du lift s'écrit « USB-C socket » ou « USB-C port » selon la page, sans autre sens.

### C-liens-05 : le mot « crochet » désigne trois choses
- Version A : le crochet d'un maillon de chaîne, qui attrape le taquet sous le train, `/legacy/chain` et `/drive/lift-hill`, section « Fonctionnement ».
- Version B : « Vérifiez le crochet sous le train », `/drive/lift-hill`, section « La chaîne n'accroche pas le train », où le mot désigne la pièce appelée taquet plus haut ; et « entre le crochet et son logement », `/legacy/train`, section « Un wagon pend », où il désigne l'attelage.
- Page concernée : `/start/glossary`, section « Le lift et la chaîne ».
- Traitement dans la page : le glossaire réserve « crochet » au maillon et « taquet » à la pièce sous le train.
- **RÉSOLUE le 2026-12-30** : « crochet » est réservé au maillon, « taquet » à la pièce sous le train. /drive/lift-hill est corrigé.

### C-liens-06 : pignon, roue dentée, engrenages
- Version A : « Le pignon est la roue dentée du bloc du lift, au pied du lift », `/legacy/chain`, section « Poser la chaîne ».
- Version B : sur le Starter Kit Lite, `/legacy/lite-manual` décrit « une grande roue dentée » qui porte la manivelle et « un pignon plus petit placé au-dessus », et `/legacy/chain` écrit « ses engrenages ». Aucune page ne dit laquelle des deux roues est le « gear » que la chaîne doit atteindre sur ce kit.
- Page concernée : `/start/glossary`, section « Le lift et la chaîne ».
- Traitement dans la page : le glossaire donne la définition de `/legacy/chain` et ne dit rien du Starter Kit Lite. Voir Q-chaine-03.
- **RÉSOLUE le 2026-12-30** : le pignon est la roue dentée du pied du lift qui prend la chaîne, sur tous les kits.

### C-liens-07 : roulement ou bague
- Version A : « Deux roulements à billes » dans le châssis avant, `/legacy/train`, section « Ce que c'est », d'après la boutique et le guide.
- Version B : « 2 bagues » dans la liste « Items » des manuels, `/legacy/train`, section « Les pièces du train ». Que ce soient les mêmes pièces est une lecture.
- Page concernée : `/start/glossary`, section « Le train ».
- Traitement dans la page : deux entrées distinctes, « bague » et « châssis avant », et l'identité est marquée comme une lecture.
- **RÉSOLUE le 2026-12-30** : ce sont les 2 roulements à billes du châssis avant. L'entrée « bague » du glossaire est remplacée par « roulement à billes ».

### C-liens-08 : les pages de fin, « notes » ou vides
- Version A : « les deux pages de notes vierges (14 et 15) », `/layout/physics`, section « Sources » ; « les pages de notes 14 et 15 », `/legacy/lite-manual`, introduction et « Sources ».
- Version B : « La page 14 du guide est une page de notes vierge, la page 15 est vide », `/layout/looping`.
- Ce que montrent les PDF : dans le guide et dans le manuel du Starter Kit Lite, la page 14 porte le titre « Notes » et un cadre ligné vide, la page 15 le même cadre ligné sans titre. L'extraction de texte de la page 15 ne donne que son numéro, le cadre se voit sur l'image de la page. La version A est donc conforme aux PDF. Une première rédaction de cette fiche disait la page 15 vide : c'était une erreur de lecture, corrigée le 30 décembre 2026.
- Page concernée : `methode/COUVERTURE.md`.
- Traitement dans la page : le tableau de couverture écrit pour la page 15 « Seconde page de notes : cadre ligné vide, sans titre ». La phrase de `/layout/looping` a été corrigée : elle écrit « Les pages 14 et 15 du guide sont des pages de notes vierges ».
