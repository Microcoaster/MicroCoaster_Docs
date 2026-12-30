# Audit de la page du manuel du Legacy Kit

RÉSOLU le 2026-12-30 : la page du manuel du Legacy Kit a été réécrite à partir de cet audit et n'est plus figée. Les quantités viennent de `data/kits/legacy.json`, l'index est calculé, la passerelle du lift est traitée comme une extension vendue à part. Ce document est gardé comme trace de l'état d'avant.

Objet : confronter le manuel officiel du Legacy Kit (PDF, référence 140325, 48 pages) à la page figée `content/fr/legacy/manual.md` et `content/en/legacy/manual.md`, et à `legacyKitSteps` dans `data/catalogue.json`. Ni la page ni le catalogue n'ont été modifiés. Date : 30 décembre 2026.

Périmètre : pages 1 à 5, 10 à 39, 42, 43 et 46 à 48 du PDF. Les pages 6 à 9 (chapitre 1 et page de notes), 40 et 41 (chaîne), 44 et 45 (roues du train) relèvent d'autres périmètres et ne sont citées ici que pour mémoire.

## 1. Méthode

1. Texte de chaque page extrait du PDF. Le numéro imprimé est égal au rang de la page dans le fichier, de 1 à 48.
2. Chaque page du périmètre rendue en image à 2,6 fois sa taille, puis lue.
3. Chaque case « Required Components » (pages 10, 12, 14, 16, 18, 20, 22, 24, 26, 28) recadrée à 7 fois la taille du PDF et recomptée. Les étiquettes hors case (pages 11, 30, 34, 36, 37, 38, 43) lues sur le rendu de la page.
4. Chaque planche publiée (`assets/img/manual/legacy/NN-840.webp`, 10 à 39, 42, 43) comparée par script à la page du PDF de même numéro et à ses deux voisines : les 32 planches correspondent à leur page.
5. Chaque légende des deux langues relue devant sa planche.

Limites de ce contrôle :

- Les cases n'impriment aucun nom de pièce. Elles dessinent la pièce et donnent une quantité. Seules les lettres des supports (A à E) et les tailles de vis (M2x4, M2x5) sont écrites. Tous les noms ci-dessous sont donc des identifications par la forme, faites contre les dessins de `assets/img/parts`.
- Les pieds (Feet-A à Feet-D) sont distingués par la longueur du bras rapportée au disque : c'est une déduction. Les Track-B et Track-C sont distingués par la hauteur du fût (court pour B, long pour C).
- Joint-D, Joint-E, Platform-D, Platform-E et Lift-Segment-A, B, C sont nommés comme dans le catalogue, c'est-à-dire comme la boutique Legacy (voir `SOURCES.md`).
- Les dessins ont été recomptés contre les cases pour les supports (lettres imprimées), les têtes Track-B et Track-C et les clips de spine. Les joints, les Fundament et les plateformes ont été contrôlés case contre catalogue, pas dessin contre case.

## 2. Tableau de couverture : page du PDF vers section de la page

| Page du PDF | Ce qu'elle porte | Section de la page qui la traite | Planche montrée | Constat |
|---|---|---|---|---|
| 1 | Couverture : « 140325 / 610 Pcs / Age 8+ », « Legacy-Kit / Manual », vue du circuit | Introduction, première phrase | Non | Les trois valeurs sont exactes. La page n'est pas montrée, et rien ne le dit (écart P-1) |
| 2 | Texte d'accueil « Welcome to the world of MicroCoaster » | Aucune | Non | Texte de présentation, non repris. Non signalé (écart P-1) |
| 3 | « Built with the Community », remerciements avec des noms | Aucune | Non | Exclue par la règle (noms de personnes). Non signalé (écart P-1) |
| 4 et 5 | Double page : « V-Track-System ~1:78, Legacy Series – Legacy-Kit », sommaire des 15 chapitres, circuit terminé | Introduction, planche d'ensemble | `overview` | Les 15 titres anglais de la page sont ceux du sommaire. L'échelle « ~1:78 » ne se lit que dans l'image |
| 10 | Titre « 2. Lift assembly », case, première plateforme posée sur le bloc du lift | 2. Monter le lift | 10 | Conforme |
| 11 | Étiquette « M2x4 24x », segment bas vissé, chevalet (C, A, C), deux vignettes | 2. Monter le lift | 11 | Conforme |
| 12 | Case, plateformes, pieds et Fundament | 2. Monter le lift | 12 | Conforme |
| 13 | Supports A, B, C, C, D, D, D, E, E | 2. Monter le lift | 13 | Conforme |
| 14 | Case, haut du chevalet (A, A, B, B, B, D, D) | 2. Monter le lift | 14 | Conforme. Anglais : écart L-8 |
| 15 | Segments du lift en place, trois têtes Track | 2. Monter le lift | 15 | Conforme. Anglais : écart L-8 |
| 16 | Titre « 3. Immelmann construction », case, plateformes et pieds | 3. Construire l'Immelmann | 16 | Conforme, légende minimale |
| 17 | Supports (A×3, B×3, C×3, D×4), un Track posé sur un Support-A | 3. Construire l'Immelmann | 17 | Écart L-1 |
| 18 | Case (2 et 1), trois têtes Track | 3. Construire l'Immelmann | 18 | Conforme |
| 19 | Vue retournée, pictogramme œil | 3. Construire l'Immelmann | 19 | Conforme |
| 20 | Titre « 4. Corkscrew inversion construction », case, plateformes et pieds | 4. Construire le corkscrew | 20 | Conforme, légende minimale |
| 21 | Supports (A×4, B×1, C×3, D×2) | 4. Construire le corkscrew | 21 | Conforme, légende minimale |
| 22 | Titre « 5. Flat helix construction », case, anneau de plateformes | 5. Construire l'hélice à plat | 22 | Conforme |
| 23 | Supports (A×1, B×4), neuf têtes Track | 5. Construire l'hélice à plat | 23 | Conforme |
| 24 | Titre « 6. Brake run construction », case, plateformes et pieds | 6. Construire la zone de freinage | 24 | Conforme, légende minimale |
| 25 | Vue retournée, pictogramme œil, trois flèches aux jonctions | 6. Construire la zone de freinage | 25 | Écart L-2 |
| 26 | Case, supports (A×3, B×4, C×1, D×1) | 6. Construire la zone de freinage | 26 | Conforme, légende minimale |
| 27 | Segment de freinage posé, une tête Track | 6. Construire la zone de freinage | 27 | Conforme |
| 28 | Titre « 7. Final curve construction », case, plateformes, trois Support-A | 7. Construire la courbe finale | 28 | Conforme |
| 29 | Trois têtes Track | 7. Construire la courbe finale | 29 | Conforme |
| 30 | Titre « 8. Track spine connection », case (20 et 1), vignette du haut du lift, huit clips | 8. Raccorder la spine de la voie | 30 | Conforme |
| 31 | Spine dans le corkscrew et l'hélice, neuf clips | 8. Raccorder la spine de la voie | 31 | Conforme |
| 32 | Titre « 9. Track spine adjustment », consigne, vignettes 1 à 4 | 9. Ajuster la spine | 32 | Conforme. Écart S-5 |
| 33 | Spine sur la courbe finale, trois clips | 9. Ajuster la spine | 33 | Conforme |
| 34 | Titre « 10. Track assembly », case « ~285x » | 10. Monter la voie | 34 | Conforme |
| 35 | Traverses sur le corkscrew et l'hélice | 10. Monter la voie | 35 | Conforme |
| 36 | Case (1), traverses de la courbe finale, Track-Bridge | 10. Monter la voie | 36 | Écart L-3 |
| 37 | Titre « 11. Brake run catwalk installation », deux vignettes, étiquettes « M2x5 8x » et « 2x » | 11. Installer la passerelle de freinage | 37 | Conforme. Écarts C-3 et S-1 |
| 38 | Titre « 12. Rail installation », case (2), vignette du Track-Bridge | 12. Installer les rails | 38 | Conforme |
| 39 | Rails posés, vignette de la lame | 12. Installer les rails | 39 | Conforme |
| 42 | Titre « 14. Lift hill catwalk installation », vignettes 1 à 4 et une vignette sans numéro | 14. Installer la passerelle du lift | 42 | Écart L-4 |
| 43 | Case, deux avertissements, vignettes 5 à 8 | 14. Installer la passerelle du lift | 43 | Écarts L-5 et L-6 |
| 46 | Six photos de circuits montés, dans des intérieurs | Aucune | Non | Exclue par la règle (photos de la communauté). Non signalé (écart P-1) |
| 47 | « Ready to build bigger? », adresse du site, renvois vers Discord et YouTube, deux QR codes | Aucune | Non | Exclue par la règle (QR codes). Non signalé (écart P-1) |
| 48 | « © 2025 MicroCoaster. All rights reserved. » | Aucune | Non | Non signalé (écart P-1) |

Pour mémoire, hors périmètre : pages 6 à 8 vers « 1. Les bases », page 9 (« Notes », vierge) non montrée, pages 40 et 41 vers « 13. Monter et installer la chaîne », pages 44 et 45 vers « 15. Monter les roues du train ».

## 3. Relevé des cases, page par page

Lecture sur l'agrandissement à 7 fois. L'ordre est celui de la case, de gauche à droite et de haut en bas.

| Page | Ce que je lis dans la case |
|---|---|
| 10 | 1 Lift-Segment-A (courbe du pied), 1 Joint-D, 8 Joint-A, 2 Fundament, 2 Platform-B, 2 Feet-A, 2 Support-C, 1 Support-A |
| 11 | Étiquette hors case : 24 vis M2x4 |
| 12 | 14 Joint-A, 4 Joint-B, 4 Joint-C, 1 Joint-E, 5 Fundament, 2 Support-E, 3 Support-D, 2 Support-C, 1 Support-B, 1 Support-A, 1 Platform-E (anneau), 2 Platform-C, 2 Feet-C, 2 Feet-B |
| 14 | 6 Joint-A, 2 Joint-B, 2 Joint-C, 1 Joint-E, 1 Joint-D, 2 Support-D, 3 Support-B, 2 Support-A, 2 Track-C, 1 Track-B, 2 Lift-Segment-B (droits), 2 Lift-Segment-C (courbes de crête), 1 Lift-Segment-E (sommet) |
| 16 | 20 Joint-A, 4 Joint-B, 4 Joint-C, 1 Track-C, 6 Fundament, 4 Support-D, 3 Support-C, 3 Support-B, 3 Support-A, 1 Feet-D, 1 Feet-A, 2 Feet-B, 1 Platform-C, 2 Platform-B, 2 Platform-A |
| 18 | 2 Track-B, 1 Track-C |
| 20 | 18 Joint-A, 3 Joint-E, 6 Fundament, 2 Support-D, 3 Support-C, 1 Support-B, 4 Support-A, 2 Feet-C, 1 Platform-C, 3 Platform-B, 2 Platform-A |
| 22 | 10 Joint-A, 4 Track-B, 5 Track-C, 5 Fundament, 4 Support-B, 1 Support-A, 4 Feet-A, 1 Platform-B, 12 Platform-A, 1 Platform-D (disque), 1 Platform-E (anneau) |
| 24 | 3 Platform-A, 3 Platform-B, 1 Feet-C, 4 Feet-A, 5 Fundament |
| 26 | 23 Joint-A, 1 Joint-B, 2 Joint-C, 1 Track-B, 1 Support-D, 1 Support-C, 4 Support-B, 3 Support-A, 1 segment de freinage, 1 Fundament |
| 28 | 4 Joint-A, 3 Fundament, 1 Track-C, 2 Track-B, 1 Platform-B, 6 Platform-A, 3 Support-A |
| 30 | 20 clips de spine, 1 spine |
| 34 | « ~285x » traverses (Track-A) |
| 36 | 1 Track-Bridge |
| 37 | Deux étiquettes hors case : 8 vis M2x5, 2 consoles |
| 38 | 2 rails |
| 43 | 7 consoles, 8 vis M2x4, 28 vis M2x5, 1 lien de passerelle (celui du sommet), 3 liens de passerelle (ceux du long de la passerelle) |

Les pages 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 32, 33, 35, 39 et 42 n'ont ni case ni étiquette de quantité.

### Totaux par chapitre contre `legacyKitSteps`

| Chapitre | Pages additionnées | Total lu | Total du catalogue | Résultat |
|---|---|---|---|---|
| 2 | 10, 11, 12, 14 | 114 | 114 | Chaque ligne identique |
| 3 | 16, 18 | 60 | 60 | Chaque ligne identique |
| 4 | 20 | 45 | 45 | Chaque ligne identique |
| 5 | 22 | 48 | 48 | Chaque ligne identique |
| 6 | 24, 26 | 54 | 54 | Chaque ligne identique |
| 7 | 28 | 20 | 20 | Chaque ligne identique |
| 8 | 30 | 21 | 21 | Chaque ligne identique |
| 9 | aucune case | 0 | 0 | Conforme |
| 10 | 34, 36 | environ 285, plus 1 | 286 | Identique, au signe « ~ » près (écart C-1) |
| 11 | 37 | 10 | 10 | Chaque ligne identique |
| 12 | 38 | 2 | 2 | Identique |
| 14 | 43 | 47 | 47 | Chaque ligne identique |

Total des cases des pages 10 à 43 : 707. Le catalogue donne 902 avec les 195 maillons du chapitre 13, qui ne viennent pas de ce PDF (hors périmètre, voir `SOURCES.md`).

Résultat : aucune quantité de `legacyKitSteps` ne s'écarte des cases pour les chapitres 2 à 12 et 14.

### Recoupements entre les dessins et les cases

Ce sont des déductions, données pour qui reprendra la page.

- Supports : sur chaque planche, le nombre de lettres imprimées sur les supports dessinés est égal à la case qui précède. Page 11 : C, A, C (case de la page 10). Page 13 : A×1, B×1, C×2, D×3, E×2 (case de la page 12). Page 14 : A×2, B×3, D×2. Page 17 : A×3, B×3, C×3, D×4 (case de la page 16). Page 21 : A×4, B×1, C×3, D×2 (case de la page 20). Page 23 : A×1, B×4 (case de la page 22). Page 26 : A×3, B×4, C×1, D×1. Page 28 : A×3.
- Têtes Track-B et Track-C dessinées en noir : 3 page 15, 1 page 17 et 3 page 18, 9 page 23, 1 page 27, 3 page 29. Total 20.
- Somme des cases pour ces mêmes pièces : Track-B 1 + 2 + 4 + 1 + 2 = 10 (pages 14, 18, 22, 26, 28), Track-C 2 + 1 + 1 + 5 + 1 = 10 (pages 14, 16, 18, 22, 28). Total 20, égal au nombre de têtes dessinées.
- Clips de spine dessinés : 8 page 30, 9 page 31, 3 page 33. Total 20, égal à la case de la page 30 et au nombre de têtes Track. Les trois clips de la page 33 (chapitre 9, sans case) sont donc pris sur les 20 de la case du chapitre 8.
- Vis M2x4 du lift : la page 15 montre deux vis de chaque côté de chaque jonction. Sept éléments se suivent (bloc du lift, courbe du pied, deux segments droits, deux courbes de crête, sommet), soit six jonctions. Six jonctions à quatre vis font les 24 de la page 11.
- Passerelle du lift : la page 42 détoure cinq sections le long du lift (deux courbes en haut, deux droites, une courbe en bas). Cinq sections font quatre jonctions, et la case de la page 43 liste quatre liens. Quatre liens à deux vis font les 8 M2x4. Sept consoles à quatre vis (deux vers le lift à l'étape 5, deux vers la passerelle à l'étape 6) feraient les 28 M2x5.
- Passerelle de freinage : deux consoles à quatre vis feraient les 8 M2x5 de la page 37.

## 4. Écarts trouvés

Chaque écart donne la page du PDF et ce que j'y lis. Aucun n'a été corrigé.

### Chiffres

**C-1. « ~285 » devient 285 dans la grille.** Page 34 : la case imprime « ~285x ». `legacyKitSteps`, chapitre 10, porte `qty: 285`. Le texte de la page dit bien « environ 285 ». La grille `::kitstep 10`, elle, ne peut afficher que 285. Écart de forme, pas de valeur.

**C-2. Aucun autre écart de quantité.** Voir la section 3. Les valeurs corrigées lors du passage à l'édition officielle (Joint-A 28, Joint-C 6, Fundament 7, Support-A 4, M2x4 24 au chapitre 2, 7 consoles et 28 M2x5 au chapitre 14) sont bien celles des cases.

**C-3. Des pièces dessinées n'ont ni case ni ligne dans la grille.** Page 37 : le tablier de la passerelle de freinage et son garde-corps sont dessinés (première vignette et dessin principal, en gris clair) sans quantité. Page 42 : cinq sections de passerelle et cinq garde-corps, sans quantité. Page 10 : le bloc du lift. Les grilles des chapitres 11 et 14 ne montrent donc que les consoles, les liens et les vis, et la page ne le dit pas. Le référentiel (2.4) ne prévoit pas ce cas.

**C-4. 610 pièces contre 707.** Page 1 : « 610 Pcs ». Somme des cases des pages 10 à 43 : 707, dont environ 285 traverses, 68 vis et les 47 pièces du chapitre 14. Le manuel ne dit pas ce que les 610 comptent. L'écart est connu de `SOURCES.md` (902 avec la chaîne). La page écrit « 610 pièces » sans le signaler. Ajouté à `CONTRADICTIONS.md`.

### Légendes et texte

**L-1. Planche 17, légende incomplète.** Légende : « supports ». Page 17 : au centre, un Fundament posé sur une plateforme, un Support-A dessus, et une tête Track posée sur ce support (deux flèches blanches). C'est le « 1x » Track-C de la case de la page 16. La légende ne le dit pas, et la légende de la planche 18 (« les Track-B et Track-C en tête des supports ») ne couvre que les trois autres.

**L-2. Planche 25, légende vague.** Légende : « vue de détail, le sens des plateformes ». Page 25 : le pictogramme de l'œil entouré de deux flèches, le même que page 19, et trois flèches blanches aux jonctions, là où l'anneau d'une plateforme recouvre le disque de la suivante. Les pieds montrent le dessous des Fundament. Ma lecture : c'est la chaîne de plateformes vue par-dessous, et la légende gagnerait à le dire. Cette lecture n'est pas écrite dans le manuel.

**L-3. Planche 36, « à son bout ».** Légende : « les traverses de la courbe finale, et le Track-Bridge à son bout ». Texte : « va au bout de la courbe finale, juste avant le bloc du lift ». Page 36 : la flèche pose le Track-Bridge sur la spine au droit de la première tête Track après le bloc du lift. Une douzaine de traverses noires le séparent du bloc du lift. « Juste avant » est donc approximatif. La vignette de la page 38 confirme que les rails partent du Track-Bridge.

**L-4. Planche 42, vignettes et croix.** Légende : « les garde-corps collés sur les sections de la passerelle, et la place de chaque section le long du lift ». Page 42 : quatre vignettes numérotées 1 à 4 (deux sections courbes du sommet, deux sections droites) et une cinquième sans numéro (la section courbe du bas). La légende ne reprend pas les numéros, contrairement à la règle 2.5 et à la légende de la planche 32. Le texte dit « une croix rouge marque un logement » : la planche en dessine trois, une au bas de chaque section droite (vignettes 3 et 4) et une sur le premier logement de la section du bas. Les vignettes 3 et 4 portent aussi un point d'exclamation et un cercle en pointillé à leur extrémité haute, là où le garde-corps dépasse de la section. La page n'en dit rien.

**L-5. Planche 43, numéros des vignettes.** Légende : « les deux sortes de lien, et quelle vis va où ». Page 43 : vignettes 5 (console vissée au lift, étiquette M2x5), 6 (deux vis par-dessous, de la console vers la passerelle, sans étiquette), 7 (deux paires de vis par-dessous, sans étiquette), 8 (un lien et deux vis, étiquette M2x4). La légende ne reprend pas les numéros 5 à 8. La planche n'écrit pas la taille des vis des vignettes 6 et 7.

**L-6. Planche 43, « two tiny fasteners ».** Page 43 : « Attention, there are two tiny fasteners to differentiate. », puis deux cadres en pointillé : « This piece is located at the top: » et « This piece is located along the catwalk: », chacun avec un lien dessiné. La page écrit : « Le manuel prévient que les liens sont de deux sortes qui se ressemblent ». Or partout ailleurs « fasteners » désigne les vis (M2x4 fasteners), et la case voisine oppose justement M2x4 et M2x5. La phrase peut viser les deux liens ou les deux vis. La page tranche sans le dire. Ajouté à `QUESTIONS.md`.

**L-7. Planches 12, 16, 20, 24 et 17, 21, 26 : légendes identiques.** « plateformes, pieds et Fundament » quatre fois, « supports » trois fois. Elles sont exactes. La règle 2.5 demande au moins « où sur le circuit, ou combien, dès que la planche le montre » : les lettres des supports et les quantités des cases de la section 3 le permettent. Déjà relevé par le référentiel (section 11, point 4).

**L-8. Anglais, « frame » et « trestle ».** `content/en/legacy/manual.md`, planche 11 : « the trestle that carries it ». Planches 14 et 15 : « the tall frame of the lift », « on the frame ». Le français dit « chevalet » les trois fois. Le référentiel (4.3) fixe « trestle ».

### Affirmations sans planche et sans origine nommée

Ces phrases ne se lisent sur aucune page du périmètre et la page ne dit pas d'où elles viennent (règle 18).

**S-1. Colle des garde-corps.** « environ 1 mm » et « La colle n'est pas dans la boîte » (chapitre 11). Page 37 et page 42 : un flacon marqué « SUPER GLUE » et une goutte, aucun texte. La page « Conseils de montage » attribue le chiffre à l'équipe. Le chapitre 14 répète la consigne (déjà relevé par le référentiel, section 11, point 6).

**S-2. Conseil sur la spine.** Encart « Laissez la spine trouver sa ligne » (chapitre 8). Pages 30 et 31 : aucun texte.

**S-3. Pose des traverses.** « Chaque traverse doit être posée bien équilibrée, avec ses clips alignés avec les rails. L'inclinaison de la voie se joue ici. » (chapitre 10). Pages 34 à 36 : aucun texte.

**S-4. Passerelle du lift vendue à part.** « La passerelle du lift est vendue séparément des kits. » (chapitre 14). Pages 42 et 43 : rien de tel. Le manuel traite le chapitre 14 comme les autres, et la couverture (page 1) et la double page 4 et 5 dessinent le circuit avec une passerelle le long du lift. L'origine de la phrase est donnée dans `SOURCES.md`, pas dans la page. Ajouté à `CONTRADICTIONS.md`.

**S-5. Déductions non marquées.** « La spine ne passe pas dans la zone de freinage » (chapitre 9) se déduit des vignettes 2 et 3 de la page 32, où les bouts de spine entrent dans les deux extrémités du segment. « Sur la plupart des planches des chapitres 2 à 10, les pièces grises sont déjà montées » (introduction) se lit sur les dessins et n'est écrit nulle part dans le manuel. Exceptions vues : pages 19 et 25 (tout en noir), page 37 (structure en noir, passerelle en gris clair), pages 38 et 39 (tout en noir, rails en blanc).

**S-6. « Une poutre est mal nommée dans le manuel imprimé ».** Encart du chapitre 2 (« S'il vous manque un Support-B et qu'il vous reste un Support-C »). Dans ce PDF, les lettres des dessins et les quantités des cases concordent sur toutes les planches (section 3, recoupements). Le comptage ne permet donc pas de retrouver la poutre en cause. Ajouté à `QUESTIONS.md`.

### Planches

**P-1. Pages non reprises, non signalées.** Pages 1, 2, 3, 46, 47 et 48 (et 9, hors périmètre). L'introduction ne dit pas lesquelles manquent ni pourquoi, ce que demandent le gabarit (2.2, point 3) et le critère 9. Déjà relevé par le référentiel (section 11, point 8). Motifs constatés : page 3, noms de personnes ; page 46, photos de circuits chez des particuliers ; page 47, deux QR codes ; pages 2 et 48, texte de présentation et mention de droits.

**P-2. Aucune planche de montage ne manque.** Les planches 10 à 39, 42 et 43 sont toutes montrées, une fois chacune, dans l'ordre imprimé, dans les deux langues. La double page 4 et 5 est la planche d'ensemble.

**P-3. Fichiers extraits non utilisés.** `assets/img/manual/legacy` contient aussi les planches 04, 05 et 09. Aucune page de `content/` ne les appelle. La 09 est la page de notes vierge, que le référentiel (10.2) demande de ne pas extraire.

**P-4. Pas de section Sources.** La page n'en a pas (déjà relevé, section 11, point 1). Contenu vérifié pour qui l'écrira : manuel du Legacy Kit, référence 140325, pages 4 à 8, 10 à 45 ; pages 1 à 3, 9 et 46 à 48 non reprises.

## 5. Ce qui est conforme

- Introduction : « référence 140325, 610 pièces, dès 8 ans » est le texte de la page 1.
- Les quinze titres de chapitre en anglais sont ceux du sommaire de la page 4 et des titres des planches.
- Chapitre 2 : « la planche 11 en compte 24 » (étiquette M2x4 24x). « Deux Support-E pour jambes » (page 13). La première plateforme se pose sur l'anneau de l'embase du bloc du lift (flèche de la page 10).
- Chapitre 7 : « trois Support-A » (page 28), « un Track-C et deux Track-B » (case de la page 28, dessin de la page 29).
- Chapitre 8 : la spine part du haut du lift (vignette de la page 30).
- Chapitre 9 : « Cut the spine at the beginning of the brake-run. » (page 32), vignettes 1 à 4 décrites dans l'ordre, « trois clips de spine » (page 33).
- Chapitre 10 : « environ 285 » (page 34), Track-Bridge (case de la page 36).
- Chapitre 11 : deux consoles, vis M2x5 (étiquettes de la page 37).
- Chapitre 12 : deux rails (page 38), départ au Track-Bridge (vignette de la page 38), coupe à la lame au même endroit (vignette de la page 39).
- Chapitre 14 : consoles en M2x5 (vignette 5), liens en M2x4 (vignette 8), quatre liens dont un pour le sommet (case et cadres de la page 43).
- Anglais et français : mêmes titres, mêmes planches, mêmes directives, mêmes chiffres dans les chapitres du périmètre.
