# Tableau de couverture

Ce tableau relie chaque page des quatre documents officiels à la page du site qui la traite. Il sert à vérifier qu'aucune page source n'est oubliée et que chaque sujet a une seule page de référence. Date : 30 décembre 2026.

Un doublon est connu. Les planches 6 à 8, 40, 41, 44 et 45 du Legacy Kit sont encore expliquées dans la page figée `/legacy/manual`, en plus de leur page de référence (`/legacy/basics`, `/legacy/chain`, `/legacy/train`). Il est à résorber quand cette page sera dégelée.

Comment le lire :

- La page du document est le numéro imprimé. Dans les quatre documents, il est égal au rang de la page dans le fichier PDF.
- La colonne « Page et section du site » donne le chemin de la page et l'ancre française. Quand l'ancre anglaise diffère, elle suit entre parenthèses. La première page citée est la page de référence du sujet. Une page « montrée aussi dans » garde la planche avec sa légende et renvoie à la page de référence.
- « non repris » veut dire que la page du document n'apparaît nulle part sur le site. La colonne « Remarque » en donne la raison.
- Les nombres de pages ont été relus dans les fichiers PDF : 48, 40, 16 et 16. Les quatre documents s'ouvrent et se lisent en entier.

Ce tableau est écrit à la main. `npm run check-links` ne le lit pas : après un changement de titre, relire les ancres citées ici.

## Manuel du Legacy Kit (référence 140325, 48 pages)

Le détail planche par planche, avec les constats sur chaque légende, est dans `methode/AUDIT-LEGACY.md`, section 2.

| Page du document | Ce qu'elle porte | Page et section du site | Planche montrée | Remarque |
|---|---|---|---|---|
| 1 | Couverture : « 140325 / 610 Pcs / Age 8+ », « Legacy-Kit / Manual » | `/legacy/manual` (première phrase) et `/start/manuals#les-quatre-documents` (en : `#the-four-documents`) | non | Les trois valeurs sont citées. La page elle-même n'est pas reproduite |
| 2 | Texte d'accueil « Welcome to the world of MicroCoaster » | non repris | non | Texte de présentation, sans montage |
| 3 | « Built with the Community », remerciements | non repris | non | Remerciements nominatifs : pas de nom de personne |
| 4 et 5 | Sommaire des 15 chapitres, « V-Track-System ~1:78 », circuit terminé | `/legacy/manual` (planche d'ensemble) | `manual:legacy/overview` |  |
| 6 | Chapitre 1, « Fundamentals » : six assemblages | `/legacy/basics#les-six-assemblages-de-la-planche-6` (en : `#the-six-assemblies-of-plate-6`), montrée aussi dans `/legacy/manual#1-les-bases` (en : `#1-fundamentals`) | `manual:legacy/06` | Page de référence : `/legacy/basics` |
| 7 | Bloc du lift, accu 18650, commandes | `/legacy/basics#le-bloc-du-lift` (en : `#the-lift-unit`), montrée aussi dans `/legacy/manual#1-les-bases` (en : `#1-fundamentals`) | `manual:legacy/07` |  |
| 8 | Longueurs des supports, liaison des plateformes | `/legacy/basics#les-cinq-longueurs-de-supports` (en : `#the-five-support-lengths`) et `/legacy/basics#la-liaison-des-plateformes` (en : `#the-platform-connection`), montrée aussi dans `/legacy/manual#1-les-bases` (en : `#1-fundamentals`) | `manual:legacy/08` |  |
| 9 | « Notes » | non repris | non | Page de notes vide |
| 10 à 15 | Chapitre 2, « Lift assembly » | `/legacy/manual#2-monter-le-lift` (en : `#2-lift-assembly`) | `manual:legacy/10`, `manual:legacy/11`, `manual:legacy/12`, `manual:legacy/13`, `manual:legacy/14`, `manual:legacy/15` |  |
| 16 à 19 | Chapitre 3, « Immelmann construction » | `/legacy/manual#3-construire-l-immelmann` (en : `#3-immelmann-construction`) | `manual:legacy/16`, `manual:legacy/17`, `manual:legacy/18`, `manual:legacy/19` |  |
| 20 et 21 | Chapitre 4, « Corkscrew inversion construction » | `/legacy/manual#4-construire-le-corkscrew` (en : `#4-corkscrew-inversion-construction`) | `manual:legacy/20`, `manual:legacy/21` |  |
| 22 et 23 | Chapitre 5, « Flat helix construction » | `/legacy/manual#5-construire-l-helice-a-plat` (en : `#5-flat-helix-construction`) | `manual:legacy/22`, `manual:legacy/23` |  |
| 24 à 27 | Chapitre 6, « Brake run construction » | `/legacy/manual#6-construire-la-zone-de-freinage` (en : `#6-brake-run-construction`) | `manual:legacy/24`, `manual:legacy/25`, `manual:legacy/26`, `manual:legacy/27` |  |
| 28 et 29 | Chapitre 7, « Final curve construction » | `/legacy/manual#7-construire-la-courbe-finale` (en : `#7-final-curve-construction`) | `manual:legacy/28`, `manual:legacy/29` |  |
| 30 et 31 | Chapitre 8, « Track spine connection » | `/legacy/manual#8-raccorder-la-spine-de-la-voie` (en : `#8-track-spine-connection`) | `manual:legacy/30`, `manual:legacy/31` |  |
| 32 et 33 | Chapitre 9, « Track spine adjustment » | `/legacy/manual#9-ajuster-la-spine` (en : `#9-track-spine-adjustment`) | `manual:legacy/32`, `manual:legacy/33` |  |
| 34 à 36 | Chapitre 10, « Track assembly » | `/legacy/manual#10-monter-la-voie` (en : `#10-track-assembly`) | `manual:legacy/34`, `manual:legacy/35`, `manual:legacy/36` |  |
| 37 | Chapitre 11, « Brake run catwalk installation » | `/legacy/manual#11-installer-la-passerelle-de-freinage` (en : `#11-brake-run-catwalk-installation`) | `manual:legacy/37` |  |
| 38 et 39 | Chapitre 12, « Rail installation » | `/legacy/manual#12-installer-les-rails` (en : `#12-rail-installation`) | `manual:legacy/38`, `manual:legacy/39` |  |
| 40 et 41 | Chapitre 13, « Chain assembly & installation » | `/legacy/chain#l-ordre-des-maillons` (en : `#the-order-of-the-links`) et `/legacy/chain#poser-la-chaine` (en : `#fitting-the-chain`), montrées aussi dans `/legacy/manual#13-monter-et-installer-la-chaine` (en : `#13-chain-assembly-installation`) | `manual:legacy/40`, `manual:legacy/41` | Page de référence : `/legacy/chain` |
| 42 et 43 | Chapitre 14, « Lift hill catwalk installation » | `/legacy/manual#14-installer-la-passerelle-du-lift` (en : `#14-lift-hill-catwalk-installation`) | `manual:legacy/42`, `manual:legacy/43` |  |
| 44 et 45 | Chapitre 15, « Wheel assembly guide » | `/legacy/train#montage` (en : `#assembly`), montrées aussi dans `/legacy/manual#15-monter-les-roues-du-train` (en : `#15-wheel-assembly-guide`) | `manual:legacy/44`, `manual:legacy/45` | Page de référence : `/legacy/train` |
| 46 | Six photos de circuits montés | non repris | non | Six photos de circuits montés, sans texte ; auteur non indiqué |
| 47 | « Ready to build bigger? », adresse du site, deux QR codes | non repris | non | Page à QR codes, sans montage. Son texte n'est pas rapporté, alors qu'il l'est pour les deux autres manuels (pages 39 et 13) : à ajouter à `/legacy/manual` au dégel |
| 48 | « © 2025 MicroCoaster. All rights reserved. » | non repris | non | Dos, sans contenu |

Les fichiers `legacy/04`, `legacy/05` et `legacy/09` existent dans le manifeste des planches et ne sont appelés par aucune page (constat P-3 de l'audit). Les pages 4 et 5 sont montrées par `legacy/overview`.

## Manuel du Starter Kit (référence 130325, 40 pages)

| Page du document | Ce qu'elle porte | Page et section du site | Planche montrée | Remarque |
|---|---|---|---|---|
| 1 | Couverture : « 130325 / 335 Pcs / Age 8+ », « Starter-Kit / Manual » | `/legacy/starter-manual` (première phrase) et `/start/manuals#les-quatre-documents` (en : `#the-four-documents`) | non | Les trois valeurs sont citées |
| 2 | Texte d'accueil « Welcome to the world of MicroCoaster » | non repris | non | Texte de présentation, sans montage |
| 3 | « Built with the Community », remerciements | non repris | non | Remerciements nominatifs |
| 4 et 5 | Sommaire de 9 chapitres, « V-Track-System ~1:78 », circuit terminé | `/legacy/starter-manual` (planche d'ensemble et paragraphe sur la numérotation) | `manual:starter/overview` | Le chapitre 9 du sommaire n'existe pas dans le document |
| 6 | Chapitre 1, « Fundamentals » : six assemblages | `/legacy/basics#les-six-assemblages-de-la-planche-6` (en : `#the-six-assemblies-of-plate-6`), montrée dans `/legacy/starter-manual#1-les-bases` (en : `#1-fundamentals`) | `manual:starter/06` | Page de référence : `/legacy/basics` |
| 7 | Bloc du lift, accu 18650, commandes | `/legacy/basics#le-bloc-du-lift` (en : `#the-lift-unit`) et `/legacy/basics#ce-qui-differe-entre-les-deux-manuels` (en : `#what-differs-between-the-two-manuals`), montrée dans `/legacy/starter-manual#1-les-bases` (en : `#1-fundamentals`) | `manual:starter/07` | Encadré titré « Joint-C » |
| 8 | Longueurs des supports, liaison des plateformes | `/legacy/basics#les-cinq-longueurs-de-supports` (en : `#the-five-support-lengths`) et `/legacy/basics#la-liaison-des-plateformes` (en : `#the-platform-connection`), montrée dans `/legacy/starter-manual#1-les-bases` (en : `#1-fundamentals`) | `manual:starter/08` |  |
| 9 | « Notes » | non repris | non | Page de notes vide |
| 10 à 17 | Chapitre 2, « Lift assembly » | `/legacy/starter-manual#2-monter-le-lift` (en : `#2-lift-assembly`) | `manual:starter/10`, `manual:starter/11`, `manual:starter/12`, `manual:starter/13`, `manual:starter/14`, `manual:starter/15`, `manual:starter/16`, `manual:starter/17` |  |
| 18 à 27 | Chapitre 3, « Corkscrew construction » | `/legacy/starter-manual#3-construire-le-corkscrew` (en : `#3-corkscrew-construction`) | `manual:starter/18`, `manual:starter/19`, `manual:starter/20`, `manual:starter/21`, `manual:starter/22`, `manual:starter/23`, `manual:starter/24`, `manual:starter/25`, `manual:starter/26`, `manual:starter/27` |  |
| 28 et 29 | Chapitre 4, « Track-spine installation » | `/legacy/starter-manual#4-poser-la-spine` (en : `#4-track-spine-installation`) | `manual:starter/28`, `manual:starter/29` |  |
| 30 et 31 | Chapitre 5 du sommaire, imprimé « 4. Track assembly » | `/legacy/starter-manual#5-monter-la-voie` (en : `#5-track-assembly`) | `manual:starter/30`, `manual:starter/31` |  |
| 32 et 33 | Chapitre 6 du sommaire, imprimé « 5. Rail connection » | `/legacy/starter-manual#6-poser-les-rails` (en : `#6-rail-connection`) | `manual:starter/32`, `manual:starter/33` |  |
| 34 et 35 | Chapitre 7 du sommaire, imprimé « 6. » : la chaîne | `/legacy/chain#l-ordre-des-maillons` (en : `#the-order-of-the-links`) et `/legacy/chain#poser-la-chaine` (en : `#fitting-the-chain`), montrées dans `/legacy/starter-manual#7-monter-et-poser-la-chaine` (en : `#7-chain-assembly-installation`) | `manual:starter/34`, `manual:starter/35` | Page de référence : `/legacy/chain` |
| 36 et 37 | Chapitre 8 du sommaire, imprimé « 7. Chassis assemply guide » | `/legacy/train#montage` (en : `#assembly`), montrées dans `/legacy/starter-manual#8-monter-les-chassis` (en : `#8-chassis-assembly-guide`) | `manual:starter/36`, `manual:starter/37` | Page de référence : `/legacy/train` |
| 38 | Six photos de circuits montés | non repris | non | Six photos de circuits montés, sans texte ; auteur non indiqué |
| 39 | « Ready to build bigger? », adresse du site, deux QR codes | `/legacy/starter-manual#8-monter-les-chassis` (en : `#8-chassis-assembly-guide`) (dernière phrase : le texte est rapporté) | non | QR codes : la page n'est pas reproduite |
| 40 | « © 2025 MicroCoaster. All rights reserved. » | non repris | non | Dos, sans contenu |

## Manuel du Starter Kit Lite (référence 150325, 16 pages)

Ce manuel n'a ni sommaire, ni chapitre 1 à 5, ni planche de structure ou de voie. La page `/legacy/lite-manual#ce-que-ce-manuel-couvre` (en : `#what-this-manual-covers`) dit où chaque partie absente est expliquée.

| Page du document | Ce qu'elle porte | Page et section du site | Planche montrée | Remarque |
|---|---|---|---|---|
| 1 | Couverture : « 150325 / 184 Pcs / Age 8+ », « Lite-Kit / Manual » | `/legacy/lite-manual` (première phrase) et `/legacy/lite-manual#le-manuel-et-la-fiche-du-kit` (en : `#the-manual-and-the-kit-sheet`) | non | Les valeurs et le nom « Lite-Kit » sont cités |
| 2 | Texte d'accueil « Welcome to the world of MicroCoaster » | non repris | non | Texte de présentation, sans montage |
| 3 | « Built with the Community », remerciements | non repris | non | Remerciements nominatifs |
| 4 | Photo du circuit terminé | `/legacy/lite-manual#le-circuit-termine` (en : `#the-finished-layout`) | `manual:lite/04` | Photo officielle du produit |
| 5 | Photo du bloc du lift à manivelle | `/legacy/lite-manual#le-circuit-termine` (en : `#the-finished-layout`) et `/legacy/chain#sur-le-starter-kit-lite-une-manivelle` (en : `#on-the-starter-kit-lite-a-hand-crank`) | `manual:lite/05` |  |
| 6 et 7 | Imprimé « 6. » : la chaîne, étapes 1, 2, 6 et 7 | `/legacy/chain#sur-le-starter-kit-lite-une-manivelle` (en : `#on-the-starter-kit-lite-a-hand-crank`) et `/legacy/chain#ce-qui-change-d-un-manuel-a-l-autre` (en : `#what-changes-from-one-manual-to-the-next`), montrées dans `/legacy/lite-manual#6-monter-et-poser-la-chaine` (en : `#6-chain-assembly-installation`) | `manual:lite/06`, `manual:lite/07` | Page de référence : `/legacy/chain` |
| 8 et 9 | Imprimé « 7. Coach assemply guide » : le dessous du train | `/legacy/train#montage` (en : `#assembly`), montrées dans `/legacy/lite-manual#7-monter-les-wagons` (en : `#7-coach-assembly-guide`) | `manual:lite/08`, `manual:lite/09` | Page de référence : `/legacy/train` |
| 10 et 11 | Imprimé « 7. Chassis assemply guide » : sièges, caisses de wagon, capot avant | `/legacy/train#les-sieges-les-caisses-de-wagon-et-le-capot-avant` (en : `#the-seats-the-coach-bodies-and-the-front-cover`), montrées aussi dans `/legacy/lite-manual#7-monter-les-chassis` (en : `#7-chassis-assembly-guide`) | `manual:lite/10`, `manual:lite/11` | Seul manuel qui montre le dessus du train |
| 12 | Six photos de circuits montés | non repris | non | Six photos de circuits montés, sans texte ; auteur non indiqué |
| 13 | « Ready to build bigger? », adresse du site, deux QR codes | `/legacy/lite-manual#apres-le-montage` (en : `#after-the-build`) (le texte est rapporté) | non | QR codes : la page n'est pas reproduite |
| 14 | « Notes » | non repris | non | Page de notes vide |
| 15 | Seconde page de notes : cadre ligné vide, sans titre | non repris | non | Page de notes vide. L'extraction de texte ne donne que le numéro, le cadre se voit sur l'image de la page |
| 16 | « © 2025 MicroCoaster. All rights reserved. » | `/legacy/lite-manual#le-manuel-et-la-fiche-du-kit` (en : `#the-manual-and-the-kit-sheet`) (ligne « Dates ») | non | Dos |

## Guide « Rollercoaster Physics and Kinematics » (16 pages, sans référence)

| Page du document | Ce qu'elle porte | Page et section du site | Planche montrée | Remarque |
|---|---|---|---|---|
| 1 | Couverture : « Rollercoaster Physics and Kinematics / A Comprehensive Guide » | `/layout/physics` (première phrase) | non | Le titre est cité |
| 2 | Lettre d'accueil « Dear Roller Coaster Enthusiast » | non repris | non | Lettre signée d'un prénom, sans contenu technique |
| 3 | « Introduction » et sommaire en sept parties | `/layout/physics#ce-que-le-guide-ne-couvre-pas` (en : `#what-the-guide-does-not-cover`) | non | Texte seul |
| 4 | 1.1 à 1.3 : gravité, inertie, force centripète | `/layout/physics#les-forces` (en : `#forces`) | non | Texte seul |
| 5 | Énergie potentielle, énergie cinétique, conservation | `/layout/physics#l-energie` (en : `#energy`) | non | Texte seul |
| 6 | Frottement, forces g | `/layout/physics#le-frottement` (en : `#friction`) et `/layout/physics#les-forces-g` (en : `#g-forces`) | non | Texte seul |
| 7 | Le train : roues, lubrification, nettoyage, causes de ralentissement | `/legacy/train#ce-que-c-est` (en : `#what-it-is`), `/legacy/train#les-pieces-du-train` (en : `#the-parts-of-the-train`, décomptes de vis et de sièges), `/legacy/train#entretien` (en : `#care`) et `/legacy/train#le-train-perd-de-la-vitesse-avec-le-temps` (en : `#the-train-loses-speed-over-time`) | `manual:guide/07` | Page de référence : `/legacy/train` |
| 8 | La heartline, dessin | `/layout/physics#la-heartline` (en : `#the-heartline`) | `manual:guide/08` |  |
| 9 | Suite du dessin de la heartline, photo d'un vrai coaster | `/layout/physics#la-heartline` (en : `#the-heartline`) (décrite) | non | Photo d'un vrai parc |
| 10 | « The art of shaping », photo d'un vrai coaster | `/layout/physics#l-art-de-la-mise-en-forme` (en : `#the-art-of-shaping`) (décrite) | non | Photo d'un vrai parc |
| 11 | Suite de « The art of shaping », seconde moitié du dessin d'une bosse | `/layout/physics#l-art-de-la-mise-en-forme` (en : `#the-art-of-shaping`) | `manual:guide/11` | Dessin seul, sans photo ni nom de personne |
| 12 | « Building a looping » : la forme, vue de côté | `/layout/looping#la-forme` (en : `#the-shape`) et `/layout/looping#les-supports` (en : `#the-supports`) | `manual:guide/12` |  |
| 13 | Liste « Instruction: », base vue de dessus, vue en bout | `/layout/looping#les-pieces` (en : `#the-parts`), `/layout/looping#la-base-et-la-vue-en-bout` (en : `#the-base-and-the-end-view`) et `/layout/looping#ce-que-la-liste-ne-compte-pas` (en : `#what-the-list-does-not-count`) | `manual:guide/13` |  |
| 14 | « Notes » | non repris, signalée dans `/layout/looping#ce-que-le-guide-ne-couvre-pas` (en : `#what-the-guide-does-not-cover`) | non | Page de notes vide |
| 15 | Seconde page de notes : cadre ligné vide, sans titre | non repris, signalée dans `/layout/looping#ce-que-le-guide-ne-couvre-pas` (en : `#what-the-guide-does-not-cover`) | non | Page de notes vide. L'extraction de texte ne donne que le numéro, le cadre se voit sur l'image de la page |
| 16 | « © 2025 MicroCoaster. All rights reserved. » | non repris, signalée dans `/layout/looping#ce-que-le-guide-ne-couvre-pas` (en : `#what-the-guide-does-not-cover`) | non | Quatrième de couverture |

## Bilan

| Document | Pages | Traitées sur le site | Non reprises | Raisons |
|---|---|---|---|---|
| Manuel du Legacy Kit | 48 | 42 | 6 | 2 (texte de présentation, sans montage) ; 3 (remerciements nominatifs : pas de nom de personne) ; 9 (page de notes vide) ; 46 (six photos de circuits montés, sans texte ; auteur non indiqué) ; 47 (page à QR codes, sans montage) ; 48 (dos, sans contenu) |
| Manuel du Starter Kit | 40 | 35 | 5 | 2 (texte de présentation, sans montage) ; 3 (remerciements nominatifs) ; 9 (page de notes vide) ; 38 (six photos de circuits montés, sans texte ; auteur non indiqué) ; 40 (dos, sans contenu) |
| Manuel du Starter Kit Lite | 16 | 11 | 5 | 2 (texte de présentation, sans montage) ; 3 (remerciements nominatifs) ; 12 (six photos de circuits montés, sans texte ; auteur non indiqué) ; 14 (page de notes vide) ; 15 (page de notes vide) |
| Guide | 16 | 12 | 4 | 2 (lettre signée d'un prénom, sans contenu technique) ; 14 (page de notes vide) ; 15 (page de notes vide) ; 16 (quatrième de couverture) |

Aucune page source n'est sans ligne. Chaque sujet commun à plusieurs documents a une seule page de référence : `/legacy/basics` pour le chapitre 1, `/legacy/chain` pour la chaîne, `/legacy/train` pour le train.
