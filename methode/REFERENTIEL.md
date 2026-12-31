# Référentiel de rédaction

Ce document fixe la manière d'écrire une page de documentation à partir d'un document officiel MicroCoaster. Il est tiré de la page du manuel du Legacy Kit (`content/en/legacy/manual.md` et `content/fr/legacy/manual.md`), qui reste le modèle. Quand une règle manque ici, on fait comme cette page. Quand cette page s'écarte d'une règle d'ici, c'est la règle qui compte : les écarts connus sont listés en section 11.

**Décision du propriétaire, 31 décembre 2026 : les pages publiques ne citent plus leurs sources.** Le site est la documentation officielle. Plus de section `## Sources`, plus de « Planche N : » ni de numéro de page dans les légendes, plus d'attribution (« selon la boutique », « de l'équipe », « le manuel imprime »), plus de comparaison entre documents, plus de crédit de provenance sous les images. Cette décision remplace tout ce que les sections 2.2, 2.5, 2.7, 3, 6 et 8 demandent d'afficher. La provenance reste tenue dans le dépôt (`SOURCES.md`, `methode/`, champs `src`, `source`, `sources`, `basis` et éléments marqués `internal` ou `hidden` de `data/catalogue.json`), elle ne s'affiche plus.

Les mots « doit », « jamais » et « toujours » sont à prendre au pied de la lettre. La section 9 reprend toutes les règles sous forme de liste de contrôle.

## 1. Principe et public visé

**Le principe.** Une page reproduit un document officiel planche par planche, dans l'ordre du document, et n'ajoute que ce qui aide à comprendre : ce que la planche montre, ce qu'on y ajoute, pourquoi cet ordre, et où trouver le détail. La planche fait foi. Le texte la sert, il ne la remplace pas.

**Le public.** Une personne qui a la boîte devant elle et n'a jamais vu le produit. Elle lit sur un téléphone posé à côté des pièces. Elle doit pouvoir monter le kit avec cette page seule, puis reprendre le sujet sans aide.

**Ce que cela impose.**

1. Rien n'est écrit qui ne vienne d'une source nommée. Voir section 6.
2. Chaque mot technique est expliqué à sa première apparition, en une phrase, ou porte un lien vers la page qui l'explique.
3. Une information n'a qu'une page de référence. Les autres pages y renvoient. Voir section 7.
4. La page explique l'enchaînement : ce qu'un chapitre prépare pour le suivant. Elle ne donne un « pourquoi » que si une source le donne.
5. Anglais et français disent la même chose, dans le même ordre, avec les mêmes planches et les mêmes chiffres.

## 2. Gabarit d'une page de manuel

### 2.1 Front matter

Cinq clés, dans cet ordre, rien d'autre :

```
---
title: Manuel du Legacy Kit
nav: Manuel Legacy Kit
description: Les quinze chapitres du manuel officiel du Legacy Kit, des bases aux roues du train, planche par planche.
forum: legacy
updated: 2026-12-30
---
```

- `title` : « Manuel du » suivi du nom exact du kit. En anglais : « Legacy Kit manual ».
- `nav` : le libellé du sommaire, court, et qui nomme le kit (trois manuels se suivent dans le sommaire).
- `description` : une phrase, moins de 160 caractères, qui dit le nombre de chapitres et l'étendue (« des bases aux roues du train »). Pas de deux-points dans la valeur si on peut l'éviter : l'en-tête est lu ligne par ligne, `clé: valeur`.
- `forum` : l'identifiant du forum où poser une question sur la page. Valeurs en usage : `legacy`, `circuits`, `propulsion`, `entraide`, `founders`, `zephyr`.
- `updated` : la date de la dernière modification du contenu, au format `AAAA-MM-JJ`.

### 2.2 Introduction

Dans cet ordre, sans titre :

1. **Un paragraphe d'identité.** Le nom du document, sa référence, le nombre de pièces et l'âge imprimés sur la couverture, puis le mode d'emploi de la page : cliquer pour agrandir, le numéro de planche est le numéro de page imprimé, la convention de couleur des dessins si le manuel en a une (pièces grises déjà montées, pièces noires à ajouter), avec les chapitres où elle s'applique.
2. **La planche d'ensemble** (`manual:<kit>/overview`) : le circuit terminé et le sommaire du manuel.
3. **Si le document a une particularité de structure** (numérotation qui ne suit pas le sommaire, chapitres absents, pages non reprises), un paragraphe court qui la décrit, avant le premier chapitre. On y dit aussi quelles pages du document ne sont pas reproduites et pourquoi (remerciements, page de notes vierge, quatrième de couverture).
4. **Un seul encart `:::note Avant de commencer`**, avec les liens vers l'index des pièces et vers « Avant de monter ».

L'introduction ne dépasse pas quatre paragraphes.

### 2.3 Un chapitre

Un chapitre du manuel fait un titre de niveau 2 : `## 3. Construire l'Immelmann`. Le numéro est celui du sommaire du manuel. En anglais, le titre est celui imprimé (« Immelmann construction »). En français, c'est sa traduction en verbe à l'infinitif.

Les blocs suivent cet ordre. Un bloc absent se saute, on n'écrit rien à sa place.

1. `::video <nom>` si une vidéo officielle couvre ce chapitre. Si la vidéo couvre plusieurs chapitres, elle se place au premier et une phrase dit lesquels.
2. **La grille de pièces**, repliable et ouverte :

   ```
   <details class="pfold" open><summary>Pièces de ce chapitre</summary>

   ::kitstep starter 3

   </details>
   ```

   `::kitstep 3` lit le Legacy Kit, `::kitstep <kit> 3` un autre kit, toujours dans `data/kits/<kit>.json` (voir 2.4). Les lignes vides autour de la directive sont obligatoires. En anglais : « Parts for this chapter ».
3. **Une à trois phrases d'ouverture** : ce que le chapitre monte, sur quoi il s'appuie, ce qu'il prépare. Si la source ne permet rien de plus que la planche, on n'écrit pas de phrase.
4. **Les planches**, toutes, dans l'ordre imprimé, chacune seule sur sa ligne avec sa légende. Entre deux planches, une phrase seulement quand la planche porte une consigne écrite, une quantité à retenir ou un piège.
5. **Au plus un encart** (voir 2.6).
6. `::gallery` : une à trois photos officielles du résultat, si le catalogue en a.
7. **Un renvoi** vers la page de référence du sujet, en une phrase, quand elle existe.

Un chapitre du manuel qui ne monte rien (les bases) se traite de la même façon, sans grille.

Après le dernier chapitre de structure et avant le premier chapitre de voie, une phrase de transition dit où on en est et ce qui vient, avec les numéros de chapitre. C'est le seul texte placé entre deux chapitres.

### 2.4 La grille de pièces et la source unique des quantités

**Règle : une quantité de pièce n'existe qu'à un seul endroit, dans les données.** Aucune page ne l'écrit en dur si elle est dans les données.

- `data/kits/<kit>.json` porte, pour chaque kit (legacy, starter, lite, looping) : `id`, `item` (la fiche du kit), `page`, `cover` (`ref`, `pieces`) et `steps`. Une étape a `n`, `title` (`en`, `fr`), `pages`, `parts` (`qty`, `part` ou `label`, `pic`, `thumb`), et au besoin `extension: true` ou `include`.
- `data/sets/train.json` et `data/sets/chain.json` portent les lots communs. Une étape avec `include: "train"` ou `include: "chain.legacy"` y prend ses pièces. Le train est le même pour tous les kits : une seule liste.
- Le `title` d'une étape est exactement le texte du titre `## N. Titre` de la page : l'index fabrique ses ancres avec.
- `::kitstep <kit> <n>` affiche la grille d'une étape (`::kitstep 3` lit le Legacy Kit). Jamais de tableau markdown de pièces, jamais de liste à puces de pièces.
- `::kitindex <kit>` affiche l'index complet du kit (visuel, nom, quantité, chapitres) et son total, calculés sur les étapes. Il ne peut pas contredire les grilles.
- Une étape `extension: true` (la passerelle du lift du Legacy Kit) est hors du total et hors de l'index. Sa grille s'affiche dans une section « Extension ».
- `::scene <kit> <n> | légende` affiche une planche de montage tirée d'une scène 3D (`data/scenes/<kit>.json`), avec le bouton « Voir en 3D ». Chaque scène pose, à chaque étape, exactement les pièces de la liste de cette étape.
- Un total cité dans une phrase est égal au total calculé. Le plus sûr est de ne pas l'écrire et de renvoyer à l'index.
- La règle de comptage s'écrit une fois, près de l'index : « Ce total additionne toutes les pièces des chapitres de montage : structure, voie, spine, rails, maillons de chaîne, visserie et pièces du train. Les extensions sont comptées à part. »
- Le chiffre d'une couverture se cite tel quel et sans explication : « La couverture du manuel imprime 610 pièces. »
- Quand une case du manuel se trompe, la grille porte la bonne valeur et une phrase sobre dit ce que la case imprime (« La case de la planche 12 imprime deux Support-C. Le dessin de la planche 13 a raison »).
- Quand une case donne une quantité approchée (« ~285x »), la donnée garde ce chiffre et la page dit que le compte est approximatif.
- `node scripts/check-kits.js` contrôle le tout : pièces connues, index égal à la somme des étapes, un titre et une grille par étape dans les deux langues, aucun tableau de pièces à la main, scènes conformes aux listes.

Un tableau markdown reste permis pour autre chose qu'une liste de pièces : une correspondance (lettre du support et longueur), une fiche clé et valeur.

### 2.5 Les planches et leurs légendes

Syntaxe : `![Planche 11 : légende](manual:legacy/11)`. En anglais : `![Plate 11: caption](manual:legacy/11)`.

- **Le numéro de planche est le numéro imprimé sur la page**, pas le rang dans le PDF. Dans le texte il s'écrit sans zéro (planche 6). Dans le nom de fichier il a deux chiffres (`06`).
- **Toutes les planches d'un chapitre sont montrées**, y compris celles qui semblent redondantes (vue de l'autre côté, vue de détail).
- **La légende décrit ce que la planche montre et ce qu'on y ajoute.** Elle nomme les pièces par leur nom exact et reprend les quantités visibles quand elles comptent. Elle ne commente pas, ne conseille pas, ne renvoie nulle part.
- **Niveau de détail.** Une légende tient en une ligne : de 4 à 30 mots. Une planche qui pose une seule sorte de pièce peut avoir une légende courte (« supports »), mais elle dit au moins où sur le circuit, ou combien, dès que la planche le montre. Une planche à plusieurs vignettes les énumère dans l'ordre de lecture, séparées par des points-virgules. Si la planche numérote ses vignettes, la légende reprend les numéros entre parenthèses : « couper la spine avec une lame (1), engager les bouts (2, 3) ».
- **Forme.** Pas de point final. Pas de lien, pas de gras : la légende sert aussi de texte alternatif. Après « Planche N : » le texte commence par une minuscule.
- La même légende, traduite, dans les deux langues.

### 2.6 Les encarts

Types permis : `:::note`, `:::tip`, `:::warning`. `:::danger` est réservé à un risque pour la personne, écrit dans la source. `:::todo` est interdit.

| Type | Sert à | Exemple de la page de référence |
|---|---|---|
| `note` | Un fait utile hors du fil, ou un écart dans la source | Avant de commencer |
| `tip` | Un conseil qui ne vient pas du manuel. Il nomme sa source | Laissez la spine trouver sa ligne |
| `warning` | Un geste qu'on ne rattrape pas : couper, coller, se tromper de vis | Sur le lift, ce sont les vis M2x4 |

Nombre :

- un seul encart par chapitre, jamais deux encarts qui se suivent ;
- six au plus sur une page de manuel, « Avant de commencer » compris ;
- deux au plus sur une page thématique.

Le titre d'un encart dit la chose (« Si la spine est coupée trop court »), pas sa catégorie (« Attention »). Le corps fait une à trois phrases. Un encart ne répète pas ce que dit une autre page : il donne l'essentiel en une phrase et renvoie.

### 2.7 Fin de page

Dans cet ordre :

1. Une section de mise en service si le kit en a une (« Premier tour ») : une liste numérotée courte, chaque point avec sa source ou son renvoi.
2. Une phrase de sortie vers le dépannage, puis vers la suite (concevoir un circuit, extensions).
3. `## Sources` : voir section 6.4.

Pas de conclusion, pas de résumé.

## 3. Gabarit d'une page thématique et d'une page tirée d'un guide

### 3.1 Page de référence thématique

Modèles : `content/fr/legacy/parts.md`, `content/fr/legacy/train.md`.

Une page thématique est la page de référence d'un sujet (les pièces, le train, la chaîne). Elle rassemble ce que plusieurs documents disent du sujet.

- **Front matter** : comme en 2.1. `title` nomme le sujet. La clé `photo` reste permise si une photo officielle sert d'en-tête.
- **Ouverture** : un paragraphe qui dit ce que la page contient et à qui elle sert. Si la page commence par une fiche, le premier titre vient tout de suite (« Ce que c'est ») avec un tableau clé et valeur (`| | |`).
- **Sections de niveau 2** par question du lecteur, dans l'ordre où il se les pose : ce que c'est, de quoi c'est fait, comment ça se monte, comment ça s'entretient, en cas de problème. Les titres de dépannage sont le symptôme tel que le lecteur le voit (« Un wagon pend, avec un jeu à l'articulation »).
- **Chaque section** : deux à six phrases, ou une liste, ou une grille (`::grid`, `::cards`, `::kitstep`), puis au besoin une planche qui montre la chose. Une section n'est jamais un titre suivi d'un seul renvoi.
- **Contradictions** : là où elles concernent le lecteur, dans la section du sujet (voir section 8).
- **Fin** : `## Sources`.

### 3.2 Page tirée d'un guide

Modèle : `content/fr/layout/physics.md`.

Un guide est un document de texte, pas une suite de dessins de montage. La page le restitue en entier, complété et corrigé.

- **Ouverture** : le titre exact du guide entre guillemets, son éditeur, son année, ce que la page en fait (elle suit le sommaire, corrige et complète), et un renvoi vers la page pratique voisine.
- **Le plan est le sommaire du guide.** Une section de niveau 2 par partie, une de niveau 3 par sous-partie numérotée, avec le numéro et le titre du guide (« 5.3 Corkscrews »).
- **Ce que le guide dit est restitué** avec des mots simples et ses chiffres.
- **Ce que le guide dit mal est corrigé** dans le texte, sans réserve. Quand le lecteur a le guide sous les yeux, une phrase sobre dit ce que le guide imprime (« La page 6 du guide donne les exemples à l'envers. La version ci-dessus est la bonne »).
- **Ce que le sommaire annonce et que le texte ne traite pas est écrit pour la documentation**, à sa place dans le plan. Il n'y a plus de section « Ce que le guide ne couvre pas » ni de section « Des formulations à lire avec prudence ».
- **Les chiffres viennent d'un calcul ou d'une mesure**, dont les données sont dites (hauteur d'un kit, longueur d'un support, rayon mesuré sur une planche).
- **Une planche du guide** se montre quand elle porte un schéma : `![Planche 8 du guide : légende](manual:guide/08)`.
- **Ce qui relève d'une autre page y renvoie.**
- **Fin** : `## Sources`. Elle dit ce qui est repris du guide, ce qui est corrigé et ce qui est écrit pour la documentation.

## 4. Règles de rédaction

### 4.1 Ton

- Sobre et direct. On décrit, on n'encourage pas, on ne vend pas.
- Le lecteur est vouvoyé en français (« Cliquez », « Passez ce chapitre »). En anglais, l'impératif simple.
- Les consignes du manuel se rapportent avec « Le manuel dit : » ou « selon les mots du manuel », puis la consigne traduite fidèlement.

### 4.2 Phrases et longueur

- Phrases simples : un fait par phrase, vingt-cinq mots au plus en règle générale.
- Un paragraphe fait une à quatre phrases.
- Entre deux planches : zéro à deux phrases.
- Une page de manuel n'a pas de texte plus long que ses planches ne le demandent. À titre de repère, la page de référence fait environ 300 lignes pour 40 planches.

### 4.3 Vocabulaire fixe

Ces mots ont un seul sens, dans toutes les pages.

| Français | Anglais | Désigne |
|---|---|---|
| chapitre | chapter | Une division numérotée du manuel, telle que son sommaire la donne |
| étape | step | Une action numérotée à l'intérieur d'une planche (1., 2., 3.) |
| planche | plate | Une page du document reproduite en image, désignée par son numéro imprimé |
| case | box | L'encadré « Required Components » d'une planche, avec ses quantités |
| vignette | inset | Un dessin de détail à l'intérieur d'une planche |
| manuel | manual | Un des trois manuels de montage |
| guide | guide | « Rollercoaster Physics and Kinematics » |
| fiche | sheet | La page d'une pièce ou d'un kit dans le catalogue (`/parts/<id>`) |

On n'écrit jamais « étape » pour un chapitre, ni « page » pour une planche quand on parle de l'image.

Termes du produit, à garder tels quels :

| Français | Anglais |
|---|---|
| bloc du lift | lift unit |
| segment du lift, crête | lift segment, crest |
| chevalet | trestle |
| plateforme, pied, Fundament | platform, foot, Fundament |
| support | support |
| spine, clip de spine | spine, spine clip |
| traverse | crosstie |
| rail | rail |
| zone de freinage, segment de freinage | brake run, brake-run segment |
| passerelle, garde-corps, console, lien de passerelle | catwalk, fence, bracket, catwalk link |
| vis M2x4, vis M2x5 | M2x4 fasteners, M2x5 fasteners |
| maillon plat, maillon à crochet | flat link, link with hook |
| pignon | gear |
| accu 18650 | 18650 cell |
| bouton de vitesse | speed control |
| ensemble de roues, châssis avant, châssis de wagon | wheel assembly, front chassis, coach chassis |

Les noms de figures restent en anglais dans les deux langues : lift, Immelmann, corkscrew, looping, airtime, heartline, launch. « Hélice à plat » traduit « flat helix ».

Un terme qui manque à ce tableau se prend dans le glossaire commun tenu par l'agent des liens. S'il n'y est pas non plus, on le lui signale avant de l'employer.

### 4.4 Chiffres et unités

- Un chiffre s'écrit comme la source l'écrit, avec son unité : 23 mm, 2000 mAh, M2x4, « environ 285 ».
- Espace entre le nombre et l'unité. Virgule décimale en français, point en anglais.
- Un chiffre qui apparaît dans deux pages est identique dans les deux, et dans les deux langues.

### 4.5 Ce qui est interdit

1. Le tiret au milieu d'une phrase, long ou court, pour faire une incise. On coupe la phrase, ou on met une virgule ou des deux-points.
2. Les emoji et les symboles décoratifs.
3. Le ton publicitaire, les slogans, les superlatifs (« incroyable », « facile », « il suffit de »).
4. Une section creuse : un titre suivi d'un simple renvoi, ou d'une seule phrase qui annonce une autre page.
5. Un encart « à compléter », un `:::todo`, une mention « bientôt », et toute réserve visible : « à confirmer », « c'est notre lecture », « le manuel ne dit pas », « deux décomptes ». Ce qui manque va dans `methode/QUESTIONS.md`, pas dans la page.
6. La répétition : la même consigne ou le même conseil écrit deux fois dans la page, ou recopié d'une autre page.
7. Les encarts colorés en série (voir 2.6).
8. Un tableau markdown de pièces.
9. Un nom de personne. La page de remerciements des manuels n'est pas reprise.
10. Un QR code, une photo d'un vrai parc, une photo de la communauté. Si une planche en contient, elle n'est pas montrée et l'introduction le dit.
11. Toute information interne : chemin de fichier, nom de dépôt, outil utilisé, remarque sur la fabrication de la page.
12. Un « pourquoi » supposé. Sans source, on décrit et on s'arrête.
13. Une connaissance générale ajoutée pour combler un silence de la source, sauf sur la page tirée d'un guide, qui complète le guide selon la section 3.2.
14. Une quantité de pièce ou un total écrit en dur alors qu'il est dans les données (voir 2.4).

## 5. Conventions de nommage

### 5.1 Fichiers

- Une page : `content/en/<section>/<nom>.md` et `content/fr/<section>/<nom>.md`. Le même nom dans les deux langues, en anglais, en minuscules, avec des traits d'union.
- Les manuels : `manual.md` pour le kit principal, `<kit>-manual.md` pour les autres (`starter-manual.md`, `lite-manual.md`).
- Une page n'existe pour le lecteur que si elle est inscrite dans `content/nav.json`, dans sa section, à la place où on la lit.
- Les planches : `assets/img/manual/<document>/<NN>-840.webp` et `<NN>-1680.webp`, où `<document>` vaut `legacy`, `starter`, `lite` ou `guide`, et `<NN>` est le numéro imprimé sur deux chiffres. La double page du sommaire s'appelle `overview`. Chaque planche a sa ligne dans `assets/img/manual/manifest.json` (largeur et hauteur).

### 5.2 Ancres

- Une ancre est fabriquée à partir du titre de niveau 2 ou 3 : minuscules, accents retirés, tout ce qui n'est pas lettre ou chiffre devient un trait d'union. « ## 13. Monter et installer la chaîne » donne `#13-monter-et-installer-la-chaine`.
- L'ancre dépend donc de la langue. Un lien avec ancre s'écrit différemment dans le fichier anglais et dans le fichier français, et se vérifie dans les deux.
- Deux titres identiques dans une page : le second reçoit `-2`. On l'évite en donnant des titres distincts. Si un document donne le même numéro à deux chapitres, le titre de la page les distingue par leurs mots.
- Changer un titre casse les liens qui pointent dessus. On cherche l'ancre dans tout `content/` avant de renommer.

### 5.3 Noms de pièces

- En anglais dans les deux langues, avec la majuscule, le trait d'union et la lettre : Joint-A, Support-B, Track-A, Platform-A, Feet-A, Lift-Segment-B, Track-Bridge.
- Le nom est celui de la fiche du catalogue (`data/catalogue.json`), c'est-à-dire celui de la boutique Legacy. Quand un document emploie une autre lettre ou une abréviation (T-B pour Track-B), la page garde le nom du catalogue et dit une fois ce que le document imprime.
- Invariable : « deux Joint-A », « trois Support-A ».
- Une pièce sans nom officiel porte un nom descriptif en minuscules (clip de spine, console, lien de passerelle), le même partout.
- L'identifiant d'une fiche est `legacy-<nom en minuscules>` (`legacy-joint-a`), `kit-<nom>` pour un kit (`kit-starter-kit`).

### 5.4 Numéros

- Chapitre : le numéro du sommaire du document. Si les planches impriment un autre numéro, la page suit le sommaire et signale l'écart une fois, dans l'introduction.
- Planche : le numéro imprimé. Jamais le rang de la page dans le fichier PDF.
- Étape : le numéro imprimé dans la planche.

## 6. Citer une source et marquer une déduction

### 6.1 La source est dans la phrase

Il n'y a pas de notes de bas de page. La source se lit dans le texte, de trois façons.

1. **Sur une page de manuel, le document est nommé une fois**, dans la première phrase (nom, référence). Ensuite, toute affirmation sans autre mention vient de ce manuel, et elle se rattache à une planche : soit elle est placée juste avant ou juste après la planche qui la montre, soit elle la cite (« la planche 11 en compte 24 », « la case de la planche 12 liste deux Support-C »).
2. **Une affirmation tirée d'un autre document le nomme et donne la page** : « le manuel du Starter Kit, planche 31 », « le guide, planche 7 ». Hors d'une page de manuel, toujours le document et la planche.
3. **Une affirmation qui ne vient d'aucun des documents nomme son origine dans la phrase** : « De l'équipe », « Des propriétaires », « selon la boutique officielle, relevé le 27 décembre 2026 », « sur le forum ». Sans nom de personne.

Formes à employer :

| Cas | Français | Anglais |
|---|---|---|
| Consigne écrite | Le manuel dit : … | The manual says: … |
| Chiffre d'une case | La case de la planche 12 liste … | The box on plate 12 lists … |
| Dessin | La planche 13 montre … | Plate 13 shows … |
| Autre document | Le guide, planche 7, … | The guide, plate 7, … |
| Hors documents | De l'équipe. / Des propriétaires. | From the team. / From owners. |

### 6.2 Une déduction ne se voit pas dans la page

Décision du propriétaire, 30 décembre 2026 : le lecteur ne voit ni « à confirmer », ni question ouverte, ni « c'est notre lecture ». La page écrit la bonne valeur, simplement.

- Chaque chiffre vient d'un comptage, d'une mesure ou d'un calcul. Le calcul peut être donné quand il aide le lecteur (« quatre ensembles de six roues, soit 24 »).
- Une valeur qui reste une déduction s'écrit sans réserve, avec la valeur la plus logique. Elle est notée dans `methode/QUESTIONS.md` comme déduction à vérifier sur un vrai kit, avec la façon dont elle a été obtenue.
- Ce qu'aucun document ne tranche et qu'aucune déduction solide ne donne ne s'écrit pas. On retire la phrase au lieu de signaler le doute.
- Les modèles 3D officiels donnent des comptages fiables (sièges par wagon, roues par ensemble, ordre des maillons). Une dimension tirée d'un modèle se recoupe avec un PDF ou la boutique avant d'être écrite.
- La section « Sources » dit d'où vient chaque famille d'informations : c'est là que l'origine se lit, pas dans une réserve au fil du texte.

### 6.3 Expliquer un pourquoi

Un « pourquoi » s'écrit seulement dans deux cas : la source le dit (on la cite), ou il se lit directement dans l'ordre des planches (« les traverses se clipsent sur la spine : la spine se pose donc avant »). Dans le second cas, c'est une déduction et elle se marque comme telle.

### 6.4 La section Sources

Toute page se termine par `## Sources`, une liste à puces courte :

- chaque document utilisé, avec son titre, sa référence et les pages utilisées (« Manuel du Starter Kit, référence 130325, pages 4 à 37 ») ;
- chaque autre origine, avec sa date de relevé (« Boutique officielle, relevée le 27 décembre 2026 », « Forum, Legacy Series ») ;
- les pages du document qui ne sont pas reprises, et pourquoi, si l'introduction ne l'a pas dit.

Pas de chemin de fichier, pas de nom de personne.

## 7. Règles de liens

### 7.1 Une page de référence par information

Chaque information a une seule page où elle est écrite en entier. Les autres pages donnent au plus une phrase et un lien. La carte tenue par l'agent des liens dit quelle page fait référence pour quel sujet. Répartition de départ :

| Sujet | Page de référence |
|---|---|
| Le montage d'un kit, planche par planche | La page du manuel de ce kit |
| Ce qui est commun aux manuels (les bases, la chaîne, les roues du train) | La page du manuel du Legacy Kit, ou la page thématique du sujet si elle existe |
| Une pièce : rôle, prix, noms | Sa fiche du catalogue, et `legacy/parts` pour la vue d'ensemble |
| Le train | `legacy/train` |
| Les conseils qui ne viennent pas du manuel | `legacy/tips` |
| Le contenu et l'histoire des kits | `legacy/kits` |
| Les notions du guide | `layout/physics` et les pages de `layout/` |
| Les pannes | `help/troubleshooting` |

Quand deux manuels montrent la même planche à l'identique (même dessin, même texte), la page du second kit montre quand même sa planche, avec sa légende, mais ne réécrit pas l'explication : une phrase et un lien vers le chapitre de la page de référence.

### 7.2 Écrire un lien

- **Lien interne** : chemin absolu sans langue ni extension, `[Avant de monter](/start/before-you-build)`. Le site ajoute la langue.
- **Lien vers une section** : `[raccorder deux longueurs de spine](/legacy/tips#raccorder-deux-longueurs-de-spine)`. L'ancre est celle de la langue du fichier (voir 5.2).
- **Lien vers une pièce** : `[Joint-A](part:legacy-joint-a)`. Il affiche la vignette de la pièce. Le texte du lien est le nom exact de la pièce. Une pièce reçoit ce lien à sa première apparition dans la page, pas à chaque fois. Jamais dans une légende de planche, jamais dans un titre.
- **Lien vers la fiche d'un kit** : `[Starter Kit](part:kit-starter-kit)`, dans la première phrase de la page de son manuel.
- **Lien vers le forum** : `[forum Legacy Series](forum:f/legacy)`. L'adresse du forum ne s'écrit jamais en dur. Pour une demande d'aide, on renvoie à `/help/support`, qui explique comment ouvrir un ticket. La clé `forum` du front matter affiche déjà le lien vers le forum de la page : on ne le répète pas dans le texte.
- **Lien externe** : seulement vers un site officiel MicroCoaster, en entier avec `https://`.

### 7.3 Texte d'un lien et renvois

- Le texte d'un lien dit où il mène : le titre de la page ou de la section, ou le nom de la pièce. Jamais « ici », « cliquez ici », « cette page ».
- Un renvoi se fait par une phrase : « Voir [Zone de freinage](/drive/brake-run). » ou « Le train a sa propre page : [Le train Legacy](/legacy/train). »
- Chaque page de manuel renvoie au moins vers : l'index des pièces, « Avant de monter », la page du train, le dépannage, et les pages de manuel voisines quand elles éclairent un chapitre.
- Chaque page est atteinte depuis le sommaire (`content/nav.json`) et depuis au moins une autre page par un lien dans le texte.

## 8. Contradictions et questions ouvertes

### 8.1 Une contradiction

Il y a contradiction quand deux sources donnent deux versions d'un même fait : deux documents entre eux, deux planches d'un même document, une case et son dessin, un document et le catalogue.

**On tranche.** Décision du propriétaire, 30 décembre 2026 : les erreurs des manuels sont corrigées directement dans la documentation. La page écrit la bonne valeur. Quand le lecteur a le manuel sous les yeux, une phrase sobre dit ce que le manuel imprime (« Le manuel imprime "Stop the engine" ; sur le Lite, arrêtez de tourner la manivelle »). Les deux versions et la valeur retenue se gardent dans `methode/CONTRADICTIONS.md`, avec la ligne « RÉSOLUE le <date> : <valeur> ».

**Dans la page**, à l'endroit où le lecteur rencontre le fait :

- la bonne valeur, et en une phrase ce que le manuel imprime si le lecteur l'a sous les yeux ;
- dans un `:::note` ou un `:::warning` seulement si le lecteur risque de se tromper en montant. L'encart compte dans la limite de la section 2.6.
- On peut ajouter ce que le lecteur peut faire (« Commandez d'après l'image, pas d'après la lettre »), seulement si une source le permet.

**Dans `methode/CONTRADICTIONS.md`**, en fin de fichier, sous le titre de son périmètre, une entrée par contradiction :

```
### C-<périmètre>-<nn> : <sujet en quelques mots>
- Version A : <ce qui est écrit>, <document>, planche <n>.
- Version B : <ce qui est écrit>, <document>, planche <n>.
- Page concernée : <chemin de la page et titre de la section>.
- Traitement dans la page : <phrase ou encart>.
```

On ajoute, on ne réécrit pas les entrées des autres.

### 8.2 Une question ouverte

Une question ouverte est une information dont le lecteur a besoin et qu'aucune source ne donne, ou un point que seul le propriétaire peut décider.

**Dans la page** : rien qui ressemble à un trou. Si le silence de la source est lui-même utile au lecteur, on l'écrit comme un fait (« Les planches donnent l'ordre des maillons, pas leur nombre »). Sinon on n'écrit rien.

**Dans `methode/QUESTIONS.md`**, en fin de fichier, sous le titre de son périmètre :

```
### Q-<périmètre>-<nn> : <la question, en une phrase qui finit par un point d'interrogation>
- Pourquoi elle se pose : <ce que la source dit, document et planche, et ce qui manque>.
- Page concernée : <chemin et section>.
- Ce que la page écrit en attendant : <la phrase, ou « rien »>.
- Qui peut répondre : <le propriétaire, l'équipe MicroCoaster>.
```

## 9. Critères de qualité : liste de contrôle

L'agent méthode passe cette liste sur chaque page, dans les deux langues. Une page est validée quand toutes les lignes qui la concernent sont vraies. Chaque défaut se rapporte par son numéro.

**Structure**

1. Le front matter a les cinq clés, dans l'ordre, et `updated` est à jour.
2. `description` fait moins de 160 caractères et dit le contenu réel de la page.
3. L'introduction nomme le document, sa référence, et dit comment lire la page.
4. La planche d'ensemble suit l'introduction (page de manuel).
5. Chaque chapitre du sommaire du document a son titre de niveau 2, avec le numéro du sommaire.
6. Dans chaque chapitre, les blocs suivent l'ordre de 2.3.
7. La page se termine par `## Sources`.
8. Aucune section n'est creuse.

**Planches**

9. Toutes les planches du périmètre sont montrées, dans l'ordre imprimé, sauf celles exclues par la règle 4.5 (9 et 10), et l'exclusion est dite.
10. Chaque numéro de planche est le numéro imprimé, et le fichier `manual:<document>/<NN>` existe dans le manifeste.
11. Chaque légende commence par « Planche N : » (« Plate N: »), décrit ce que la planche montre, sans point final, sans lien.
12. Chaque légende a été relue en regardant la planche : pièces, quantités et vignettes sont exactes.

**Pièces**

13. Chaque chapitre qui a des pièces a sa grille `::kitstep`, dans le bloc repliable, et la page a son index `::kitindex`. `node scripts/check-kits.js` passe.
14. Les quantités viennent de `data/kits/<kit>.json` et de `data/sets/`, vérifiés contre les planches. Aucune quantité ni aucun total en dur dans la page (section 2.4).
15. Aucun tableau markdown ni liste à puces ne sert de liste de pièces.
16. Les noms de pièces suivent 5.3, partout.

**Sources**

17. Chaque affirmation se rattache à une planche ou nomme son origine (section 6.1).
18. Chaque conseil qui ne vient pas du document dit d'où il vient.
19. Aucune réserve visible dans la page (section 6.2). Les déductions à vérifier sur un vrai kit sont notées dans `methode/QUESTIONS.md`.
20. Aucun « pourquoi » n'est supposé.
21. Chaque contradiction est tranchée dans la page (section 8.1). Les deux versions et la valeur retenue sont dans `methode/CONTRADICTIONS.md`.
22. Ce qui manque est dans `methode/QUESTIONS.md`, pas dans la page.

**Rédaction**

23. Aucun tiret d'incise au milieu d'une phrase.
24. Aucun emoji, aucun slogan, aucun superlatif.
25. Aucun nom de personne, aucun QR code, aucune photo de parc ou de la communauté, rien d'interne.
26. Les mots chapitre, étape, planche et case ont le sens de 4.3. Les termes du produit sont ceux du tableau.
27. Chaque mot technique est expliqué ou lié à sa première apparition.
28. Aucune consigne n'est répétée dans la page, ni recopiée d'une autre page.
29. Les encarts respectent les types et les nombres de 2.6. Aucun `:::todo`.
30. Les chiffres portent leur unité et sont identiques partout où ils apparaissent.

**Liens**

31. Chaque lien interne mène à une page qui existe, et chaque ancre à un titre qui existe, dans la langue du fichier.
32. Chaque `part:` désigne une fiche qui existe.
33. Chaque texte de lien dit où il mène.
34. La page est dans `content/nav.json` et reçoit au moins un lien depuis une autre page.
35. L'information dont une autre page fait référence n'est pas réécrite : une phrase et un lien.

**Deux langues**

36. Les fichiers anglais et français ont les mêmes titres dans le même ordre, les mêmes planches, les mêmes directives, les mêmes encarts.
37. Les chiffres et les noms de pièces sont identiques dans les deux.
38. Les ancres des liens sont celles de chaque langue.

**Enchaînement**

39. Un lecteur qui lit la page de haut en bas sait, à chaque chapitre, ce qui est déjà monté et ce qu'il ajoute.
40. La transition entre la structure et la voie, et la sortie de page (premier tour, dépannage, suite), sont présentes quand le document s'y prête.

## 10. Refaire le travail sur un autre lot de documents

### 10.1 Vérifier le lot

1. Ouvrir chaque document. Noter le titre, la référence, le nombre de pages, le nombre de pièces annoncé. Un document manquant ou illisible se signale au propriétaire avant tout travail.
2. Relever le sommaire imprimé de chaque document et le comparer aux titres des planches. Tout écart de numérotation se note tout de suite.
3. Ne jamais modifier les documents d'origine.

### 10.2 Extraire les planches

1. Une image par page du PDF, nommée par le numéro imprimé sur la page, pas par le rang dans le fichier. Deux largeurs : 840 px et 1680 px, en WebP.
2. La double page du sommaire devient `overview`.
3. Ne pas extraire, ou ne pas publier : la page de remerciements, les pages de notes vierges, les pages avec QR code, les pages de photos de parcs ou de la communauté.
4. Inscrire chaque planche dans `assets/img/manual/manifest.json` avec ses dimensions.
5. Pour lire un détail ou un texte, agrandir la page du PDF plutôt que de deviner sur la planche réduite.

### 10.3 Relever les données

1. Pour chaque chapitre, lire les cases « Required Components » de chacune de ses planches et additionner. Noter la planche de chaque quantité.
2. Reconnaître chaque pièce dessinée. Une pièce reconnue à sa forme seule est une déduction : la noter comme telle.
3. Écrire les listes dans `data/kits/<kit>.json`, une étape par chapitre (`{ "n": 3, "parts": [ { "qty": 4, "part": "legacy-joint-b" } ] }`). Une pièce sans fiche prend `label` et `thumb`.
4. Additionner les chapitres et comparer au nombre de pièces de la couverture. Un écart est une contradiction, pas une erreur à corriger.

### 10.4 Découper en périmètres

1. Écrire d'abord le tableau de couverture : une ligne par section de chaque document (chapitre, ou groupe de pages), avec la page de la documentation qui la traitera. Aucune ligne sans page, aucune section dans deux périmètres.
2. Découper par document et par bloc de chapitres qui se tiennent (structure, voie, chaîne et train), pas par nombre de pages.
3. Repérer ce que plusieurs documents ont en commun (planches identiques, mêmes consignes) et décider de la page de référence avant d'écrire.
4. Donner à chaque agent : ses sections sources, ses fichiers, les pages de référence vers lesquelles il renvoie, et ce référentiel.
5. Garder trois rôles hors rédaction : les liens (glossaire, index, carte des pages de référence), la vérification des faits contre les documents, la relecture par quelqu'un qui découvre le sujet.

### 10.5 Contrôler

Dans cet ordre, et on recommence à la première étape qui échoue.

1. **Liens.** `node scripts/check-links.js` doit se terminer sans erreur. Le script vérifie, dans les deux langues : chaque lien interne mène à un fichier de `content/` ou à une route du site (`/parts`, `/parts/<id>`) ; chaque ancre correspond à un titre de niveau 2 ou 3 de la page visée, calculée comme en 5.2 ; chaque `part:` existe dans le catalogue ; chaque `manual:` existe dans le manifeste ; chaque `::kitstep` trouve son chapitre ; chaque page est dans `content/nav.json` et reçoit un lien ; les fichiers anglais et français ont la même suite de titres, de planches et de directives.
2. **Tests du site.** `npm test`.
3. **Faits.** Chaque affirmation et chaque chiffre est confronté à sa planche. Chaque légende est relue devant l'image.
4. **Méthode.** La liste de la section 9, page par page, dans les deux langues.
5. **Relecture.** Lecture complète depuis le point d'entrée, par quelqu'un qui n'a pas écrit les pages.
6. Les défauts trouvés en 3, 4 et 5 sont corrigés, puis les étapes 1 à 4 sont refaites sur les pages touchées.

### 10.6 Clore

1. Le tableau de couverture est complet : chaque section source pointe vers une page qui existe.
2. `methode/CONTRADICTIONS.md` et `methode/QUESTIONS.md` sont relus : chaque entrée cite sa page, aucune n'est en double.
3. Le bilan dit ce qui a été produit et où, les écarts avec la page de référence et leur raison, les contradictions, et les questions pour le propriétaire.
4. Ce référentiel est mis à jour si une règle a dû être ajoutée en cours de route.

## 11. Ce qui a changé sur la page du Legacy Kit, et pourquoi

La version d'origine (commit `f23921c`) et la version actuelle ont la même idée : le manuel planche par planche, une grille de pièces repliable par division, peu de texte, quelques encarts. Ce qui a changé :

| Version d'origine | Version actuelle | Raison |
|---|---|---|
| 13 « étapes », d'après une édition antérieure du manuel | 15 « chapitres », d'après le PDF officiel de 48 pages | Le PDF officiel ajoute le chapitre 1 (les bases) et le chapitre 15 (les roues du train). Tous les numéros sont décalés d'un rang |
| Le mot « étape » | Le mot « chapitre » | C'est le mot du manuel, et « étape » sert déjà aux actions numérotées dans les planches |
| Planches 6 à 40 de l'ancienne édition | Planches 6 à 45 du PDF officiel | Les numéros de planche suivent les pages imprimées de l'édition officielle |
| Une phrase d'introduction prévenait que le manuel des vidéos était une autre édition | Phrase retirée. Ajout : « Chaque planche porte le numéro de sa page dans le manuel » | La page suit maintenant l'édition officielle, l'avertissement n'a plus d'objet |
| `nav: Manuel` | `nav: Manuel Legacy Kit` | Trois manuels se suivent dans le sommaire |
| Pas de chapitre sur les bases | Chapitre 1 : assemblages, accu 18650, tableau des cinq longueurs de support | Contenu nouveau du PDF officiel |
| Clips de spine et Track-Bridge nommés sans lien | Liens `part:` vers leurs fiches | Ces fiches ont été créées entre-temps |
| Quantités de l'ancienne édition (48 vis M2x4 sur le lift) | Quantités des cases du PDF officiel (24) | Les cases officielles font foi. Voir `SOURCES.md` |
| Légendes courtes (« plateformes et pieds ») | Légendes plus précises (« plateformes, pieds et Fundament », « trois Support-A ») | Les légendes nomment les pièces par leur nom exact |
| « L'index du manuel compte 45 et 150 maillons » | « L'index de l'ancien manuel comptait 45 et 150 » | Le PDF officiel n'a pas d'index. Le chiffre vient de l'édition antérieure et la page le dit |
| Section finale « D'autres circuits » avec une planche de photos | Section retirée, sa phrase de sortie gardée sous « Premier tour » | Pas de photos de la communauté, pas de section faite d'une image et d'un renvoi |
| Le collage des garde-corps du lift après la galerie | Avant la planche 42, avec la croix rouge de la planche | La consigne se lit avant la planche qui la montre |

Écarts corrigés le 30 décembre 2026. La page du manuel du Legacy Kit a été réécrite et n'est plus figée. Les dix écarts relevés lors de l'audit sont tous traités :

1. Elle a une section `## Sources`.
2. Elle n'a plus d'encarts à la suite.
3. Les conseils de montage sont renvoyés à la page « Conseils de montage », par un lien.
4. Chaque chapitre a son texte et des légendes qui nomment les pièces.
5. Le « potentiometer » est le bouton de vitesse, le bouton « Speed-Controll » du bloc du lift, sur toutes les pages.
6. Le collage des garde-corps est expliqué une fois, au chapitre 11.
7. La chaîne compte 39 maillons à crochet et 156 maillons plats. La grille du chapitre 13 vient de `data/sets/chain.json`.
8. Elle dit quelles pages du manuel ne sont pas reprises.
9. Elle dit quels chapitres chaque vidéo couvre.
10. Les pièces du chapitre 15 sont comptées : la grille vient de `data/sets/train.json`.

Autres changements du même jour :

| Avant | Maintenant | Raison |
|---|---|---|
| Les quantités dans `data/catalogue.json` (`legacyKitSteps`) et `data/manual-steps.json` | `data/kits/<kit>.json` et `data/sets/` | Source unique des quantités, voir 2.4 |
| « 610 pièces » écrit comme le total du kit | Total calculé par `::kitindex legacy`. La couverture se cite seulement : « La couverture du manuel imprime 610 pièces » | Aucun total en dur |
| Pas d'index des pièces | Section « Index des pièces », calculée | Le manuel officiel n'imprime pas d'index |
| Chapitre 14 dans le fil du montage | Section « Extension : la passerelle du lift », après l'index, hors total | La passerelle du lift est une extension vendue à part, hors de la boîte |
| Prise USB-C présentée comme une alimentation | Prévue pour le moteur seulement, ne charge pas l'accu, ne fonctionne pas vraiment | Réponse de l'équipe |
| « Montez la vitesse jusqu'à ce que le train finisse le tour » | Le bouton change peu, le lift reste lent, c'est normal | Réponse de l'équipe |
