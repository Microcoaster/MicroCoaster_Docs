# Règles de style du site de documentation

Ce fichier fixe la direction visuelle du site. Toute nouvelle page ou tout nouveau composant s'y tient. Les valeurs vivent dans le bloc `:root` de `assets/css/docs.css` : on ne les recopie pas ailleurs, on utilise les variables.

## Direction : la table de studio

Le thème clair est la table de prise de vue de MicroCoaster : un fond presque blanc, des pièces noires mates, une touche de bois. La chaleur vient des photos et du caramel, pas du fond.

Le thème clair se pense pour lui-même. Ce n'est pas le thème sombre retourné :

- En sombre, on sépare les niveaux par un léger écart de teinte. En clair, cet écart ne se voit pas : on sépare par un filet fin et par l'espace.
- En sombre, un filet au-dessus de chaque section d'une page de lecture (sauf la première). En clair, l'espace suffit.
- La bande d'aide de l'accueil est une carte claire en clair, photo claire à droite sans voile. Elle reste noire, photo en fond, en sombre.
- En clair, les seules masses noires sont la barre du haut, le pied de page et les objets photographiés. Pas de pavé noir au milieu d'une page claire (code, vidéo, carte d'aide, tuile d'icône).
- Le caramel `--accent` n'atteint que 2,3:1 sur fond clair. Il sert d'aplat et de repère, jamais de texte, de bordure porteuse de sens ou d'anneau de focus.

## Couleurs

| Variable | Clair | Usage |
|---|---|---|
| `--bg` | `#fbfaf8` | Fond de page |
| `--surface`, `--raised` | `#ffffff` | Cartes, tableaux, champs, menus |
| `--sunken` | `#f3f1ed` | Creux : survol de ligne, code en ligne, fond d'attente des images |
| `--line` | `#e3e0d9` | Filet courant |
| `--line-strong` | `#cfc9bf` | Filet au survol, bouton secondaire, bas d'en-tête de tableau |
| `--line-control` | `#8c877d` | Bord des champs et listes déroulantes (3,4:1 au moins) |
| `--text` | `#17181b` | Texte et titres |
| `--muted` | `#55514b` | Texte secondaire (7,5:1) |
| `--faint` | `#6b6760` | Légendes, dates (5,4:1). Jamais sous 12 px |
| `--accent` | `#cd9d67` | Aplat caramel : bouton Forum, étiquette de photo, repère actif de 2 px |
| `--accent-ink` | `#17181b` | Texte posé sur le caramel (7,3:1) |
| `--accent-text` | `#83501f` | Liens et icônes actives (6,4:1) |
| `--accent-graphic` | `#a67744` | Traits et voies des schémas (3,7:1) |
| `--accent-soft` | `#f7eee2` | Fond de l'élément actif (menu, sommaire, filtre) |
| `--focus` | `#83501f` | Anneau de focus, 2 px, décalé de 2 px |

Couleurs de sens, toujours en paire texte et fond doux opaque : `--mint` / `--mint-soft`, `--ok` / `--ok-soft`, `--info` / `--info-soft`, `--warn` / `--warn-soft`, `--violet` / `--violet-soft`, `--danger` / `--danger-soft`. La menthe vive `--mint-bright` ne s'emploie que sur noir.

Règles :

- Aucune couleur écrite en dur hors du bloc de variables, sauf le blanc et le noir de la barre du haut (`bar.css`, reprise du forum).
- Un nouveau token se définit dans les deux thèmes.
- Tout texte tient 4,5:1 sur son fond, tout composant et tout anneau de focus 3:1.
- L'action principale d'une page est noire (`--btn`). Un seul aplat caramel par zone.

## Surfaces et élévation

| Niveau | Fond | Bordure | Ombre |
|---|---|---|---|
| Page | `--bg` | aucune | aucune |
| Creux | `--sunken` | aucune | aucune |
| Carte, tableau, schéma | `--surface` | 1 px `--line` | aucune au repos, ou `--shadow-1` |
| Carte cliquable survolée | `--surface` | 1 px `--line-strong` | `--shadow-2`, sans déplacement dans les grilles denses |
| Menu, fenêtre, tiroir | `--raised` | 1 px `--line-strong` | `--shadow-3` |

- Pas de carte bordée dans une carte bordée : à l'intérieur, des filets.
- Jamais bordure, ombre et fond teinté à la fois sur le même élément au repos.
- Les photos n'ont pas d'ombre portée : un filet intérieur `inset 0 0 0 1px var(--media-line)` et le fond d'attente `--media-bg`.
- Une photo d'en-tête mal cadrée se recadre par son nom dans `FRAMES` (`src/view.js`), pas dans la page.
- Une vignette du catalogue porte `data-tone` partout où elle paraît : fiches, grilles et résultats de recherche. À 48 px, un dessin au trait est resserré et durci pour que la pièce se reconnaisse ; l'icône ne sert qu'aux fiches sans image.
- En-tête de tableau : fond de la surface, texte `--muted`, filet bas `--line-strong`. Pas d'aplat.
- Tableau de comparaison (première case d'en-tête vide) : colonnes égales, noms des produits en Bricolage `--text`, critères en `--muted`.

## Rayons

`--radius-xs` 6 px (étiquettes, code en ligne), `--radius-s` 10 px (champs, vignettes, onglets), `--radius` 14 px (cartes, tableaux, photos, schémas), `--radius-l` 20 px (grandes photos de l'accueil), `--radius-pill` pour boutons et pastilles. Un élément emboîté prend le rayon du parent moins le retrait. Aucune autre valeur.

## Typographie

Trois familles : Bricolage Grotesque (titres), Instrument Sans (texte), JetBrains Mono (code, références, cotes).

| Variable | Taille | Usage |
|---|---|---|
| `--fs-display` | 42 à 76 px | Titre de l'accueil |
| `--fs-h1` | 34 à 48 px | Titre de page |
| `--fs-h2` | 28 px, 24 px sur téléphone | Titre de section |
| `--fs-h3` | 20 px | Sous-titre, titre de carte |
| `--fs-lede` | 19 px, 17 px sur téléphone | Chapeau |
| `--fs-body` | 16,5 px | Texte courant, interligne 1,65 |
| `--fs-table` | 15 px | Tableaux, cartes, interface |
| `--fs-ui` | 14 px | Menu latéral, sommaire, boutons |
| `--fs-small` | 13 px | Légendes, mentions |
| `--fs-micro` | 12 px | Surtitres et références en mono. Plancher absolu |

Graisses : 400, 500, 600, 700. Pas de demi-pixel hors `--fs-body`, pas de taille hors échelle. Les capitales espacées en mono sont réservées aux surtitres courts : jamais pour un nom de produit ni pour une cellule de tableau.

Les espaces insécables, apostrophes, guillemets, × et % sont posés par `src/typo.js` au rendu, selon la langue. Le contenu s'écrit au clavier, sans y penser.

## Espacements

Seule échelle : `--sp-1` 4, `--sp-2` 8, `--sp-3` 12, `--sp-4` 16, `--sp-5` 24, `--sp-6` 32, `--sp-7` 48, `--sp-8` 64, `--sp-9` 96 px.

- Entre deux sections d'une page : `--sp-7`. Entre un titre et son premier bloc : `--sp-4`. Entre deux blocs : `--sp-5`. Entre une phrase finie par deux-points et la liste qu'elle annonce : `--sp-2`.
- Tous les blocs d'une page de lecture ont la même largeur (texte, tableaux, galeries, notes).
- La barre, le contenu, le menu latéral et le pied de page partagent les mêmes bords, recherche et page 404 comprises. Sur ces deux pages, le champ, les résultats et les raccourcis finissent aussi au même bord droit (820 px).
- Des cartes de longueurs différentes se rangent en colonnes, pas en rangées : aucune n'est étirée sur du vide.
- Marge latérale sur téléphone : 20 px partout.
- Bas de page : les cartes d'aide d'abord, puis précédent et suivant à `--sp-6`, sans fond au repos.

## Contrôles

Trois hauteurs : `--control-s` 32 px, `--control-m` 40 px, `--control-l` 48 px. Zone tactile de 44 px au moins sur téléphone.

- Bouton principal : fond `--btn`, texte `--btn-ink`, survol `--btn-hover`.
- Bouton secondaire : fond `--surface`, bord `--line-strong`, survol bord `--text`.
- Champ : fond `--surface`, bord `--line-control`, focus bord `--text` et halo `0 0 0 3px var(--focus-halo)`.
- Chaque élément interactif a un survol, un focus visible, un état actif et, s'il y a lieu, un état désactivé. Un seul style de focus pour tout le site.
- Un lien du texte est souligné en `--accent-graphic` en clair : c'est ce trait qui le distingue du texte.
- Un lien du texte qui sort du site porte la flèche `arrow-up-right`, posée par la feuille de style.
- Un raccourci (404, recherche) a son propre texte court : jamais une description coupée par « … ».

## Ce qu'on ne fait pas

Pas de grain, de lueur qui suit la souris, d'animation d'apparition au défilement ni de transition qui fait attendre. Pas d'emoji. Icônes Lucide seulement, trait de 2 px. Pas de grand encadré coloré : une note est un filet de 3 px à gauche, sans fond, avec un titre en `--text` et une icône de sa couleur en clair. Logo jamais recadré ni redessiné. Pas de photo en gros plan en tête de page.

## Vérifier

`npm test`, puis regarder la page en clair et en sombre, à 1440 et à 390 px de large.


## Navigation des pages de documentation

La barre du haut et l'accueil ne changent pas. Sur les pages de documentation, le catalogue et les fiches de pièce :

- **Un seul sommaire**, à gauche, sous la barre du haut (`views/partials/rail.ejs`, `assets/css/rail.css`) : un filtre, les rubriques, les pages, les titres de la page ouverte, puis les liens vers le forum, la Web App et la boutique. Pas de colonne à droite, pas de panneau par-dessus la page.
- **Sobre** : les couleurs du site, pas de numéros ni de couleur par rubrique. La page ouverte a un fond discret et le repère caramel (`--marker`) ; le titre en cours est en texte plein sur un fil.
- **Pas de pied de page** sur ces pages (`noFooter` passé à `partials/foot`). Il reste sur l'accueil, la recherche et la page d'erreur.
- **Le contenu part du sommaire et occupe la page** (jusqu'à 1240 px, 1480 px pour le catalogue), au lieu d'une colonne étroite centrée.
- **Comportements** (`assets/js/docs.js`) : rubriques dépliables, état retenu dans `localStorage` (`rail-open`) ; le filtre réduit la liste à la frappe et Entrée cherche dans tout le site ; flèches haut et bas d'une entrée à l'autre, droite et gauche pour déplier et replier ; le titre en cours suit le défilement.
- Sous 900 px, le sommaire devient un tiroir qui glisse depuis la gauche, ouvert par le bouton « Sommaire ».
- Sans JavaScript, toutes les rubriques restent dépliées.
