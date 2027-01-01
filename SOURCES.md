# Sources

Where each fact of the documentation comes from, and what the sources disagree on. Nothing in the pages is invented: a point that still has no source is listed in `A-COMPLETER.md`.

## Parts catalogue

| What | Source | Date |
| --- | --- | --- |
| Names, prices, variants, stock, pack contents, official images of the 62 products | Official shop, microcoaster.com (Shopify product data). Raw copy in `data/shop-snapshot-2026-12-27.json` | 27 December 2026 |
| Collections and their totals | Founders Edition Parts (31 products shown), Legacy Series Spare Parts (26), Legacy Series Expansions (7), Legacy Series Shop (29) | 27 December 2026 |
| Prices of the Starter Kit, Legacy Kit and Legacy Plus Kit as last listed | Product pages still reachable by address, unlisted, all versions sold out. No collection lists them, so they are not in the raw copy: no copy of these three pages is kept in the repository. The creation dates printed on these three sheets (7 October 2025, 20 February 2025, 4 April 2025) were noted with the prices and cannot be checked against a file of the repository | 27 December 2026 |
| Parts of each chapter of the Legacy Kit | Official Legacy Kit manual, reference 140325, 48 pages, 15 chapters, PDF given by the founder on 30 December 2026: "Required Components" boxes of pages 10 to 43, read on enlargements of the PDF. Chapter 13 has no box: its chain links are the two quantities of the index of an earlier edition in 13 steps, read from the layout file supplied by the team | Manual of 2025 |
| Part drawings marked "manual" | Drawing files of the same manual | Manual of 2025 |
| Role and place of a part, when marked "from the manual" | The manual plates where the part appears | |
| Role and place of a part, when marked "deduced from the shape" | Our reading of the official image. Not confirmed by MicroCoaster | |
| Early prices and dates of the kits | Announcements by Tom on the MicroCoaster Discord, dated on each sheet | 2024 to 2025 |

All current prices are in euros, as displayed by the shop on the date above. Central file: `data/catalogue.json`. A price is corrected there and nowhere else.

Images: MicroCoaster. They are stored in `assets/img/catalogue/` (shop) and `assets/img/parts/` (manual drawings), each opened and checked against the part it illustrates.

Shop images left out of the sheets:

- The 3D renders of the Founders listings Joint-D, Joint-E, Platform-D and Platform-E. Each shows another part than the drawing of its listing (see below). The files stay in `assets/img/catalogue/`, the sheets no longer show them.
- The second image of Feet-A, Feet-B, Feet-C, Feet-D, Track-B and Track-C. The shop lists two images for each of these six products, only the first is stored here.

The date printed on a sheet ("Product page created on") is the creation date of the shop listing, not its publication date. The raw copy gives both: the Founders listings were created from November 2023 and carry a publication date of 1 February 2025, most Legacy listings (23 of 30) were created on 12 March 2025 and published on 13 March 2025. The seven others carry their own date: Bolt & Nut (2 March 2024), Catwalk for Lift-Hill (1 February 2025), Height and Length Expansion (14 March 2025), Brake-Run Expansion (16 March 2025), Python Coach (22 March 2025) and Rails&Spine (19 December 2025).

Photos of the home page and of the page headers are in `assets/img/photos/`. They are the same files as in the forum repository, whose `public/img/photos/SOURCES.md` records where each comes from:

| File | Origin recorded there |
| --- | --- |
| `kit`, `kit-square`, `expansion`, `parts` | Legacy Series shop pages of microcoaster.com, taken on 26 December 2026 |
| `station`, `screws`, `lifthill`, `bridge` | Product images of the Legacy shop (Python Coach, Bolt & Nut, Catwalk for Lift-Hill, Track-Bridges Bundle) |
| `closeup`, `banner`, `crest`, `topview`, `side`, `tall-front` | Zephyr renders of the microcoaster.com home page |
| `workshop` | Workshop photo of the microcoaster.com home page |
| `founders`, `founders-crest` | Photos of the Founders Edition from the home page of 2023, found through web.archive.org |
| `legacy-loop`, `legacy-curve`, `coaster-orange`, `cover-blue`, `launch-dark`, `launch-close` | Studio photos and renders supplied by the owner on 26 December 2026 |
| `figures` | Our own 3D render, `view-figures` in data/assemblies/plan-scene.js, 1 January 2027 |
| `switch`, `switch-b` | Renders of the Switch Track, added on 26 December 2026 |
| `w-overview` | Render of the printable model, Zephyr 3D print page of microcoaster.com |
| `t-pcb`, `t-tracks`, `t-launch` | Team visuals from the internal Discord channel, supplied by the owner |
| `model` | Render of the train on its base, microcoaster.com |

## Totals against the official shop

| Collection | Shop | Sheets here | Note |
| --- | --- | --- | --- |
| Founders Edition Parts | 31 | 31, plus 1 | Founders Joint-E is on the shop but outside the collection. It has a sheet too |
| Legacy Series Spare Parts | 26 | 26 | |
| Legacy Series Expansions | 7 | 7 | Python Coach, Track-Bridges and Track-Bundles are in both Legacy collections |
| All products | 62 | 62 | |

The Founders collection page shows 31 products while its counter field says 37. We count what the page lists.

Eight more Legacy sheets cover parts that are in the manual and not sold alone (Track-A, spine clip, Track-Bridge, brake-run segment, Lift-Segment-E, catwalk bracket, catwalk link, M2 screws). They come from the manual. "Spine clip", "catwalk bracket" and "M2x4 and M2x5 screws" are descriptive names given here: the drawing files are called Crosstie-Clib, L-Segment and M2.

## Where the sources disagree

- **Joint and platform letters.** The Legacy shop calls the clip collar Joint-D and the collar with a side plug Joint-E. The Founders drawings and the manual files call them Joint-E and Joint-F. Same for the platforms: the Legacy shop calls the closed disc Platform-D and the ring Platform-E, the older sources say the opposite.
- **Founders listings, drawing against 3D.** For Founders Joint-D, Joint-E, Platform-D and Platform-E the line drawing and the 3D render of the same listing do not show the same part. The 3D renders are the Legacy ones filed under the same letter. The sheet follows the drawing, says so, and does not show the render.
- **Founders Joint-D.** The drawing shows a flat bar with two hexagonal seats. No source says what it is for.
- **Piece counts.** The cover of the Legacy Kit manual prints 610 pieces, the cover of the Starter Kit manual 335 and the cover of the Starter Kit Lite manual 184. The site quotes the covers as they are, without explanation. The totals it shows are added up by `::kitindex` from `data/kits/<kit>.json` and `data/sets/`: every part of the build chapters, structure, track, spine, rails, chain links, fasteners and the parts of the train. Chapter 14 of the Legacy Kit manual fits the lift hill catwalk, an extension sold separately (Tom, Discord, 3 November 2025): its parts are counted apart.
- **Two editions of the manual.** The pages of the site were first written from an earlier edition in 13 steps, which ended with an index of the parts on its page 43. The official PDF has 15 chapters: it adds chapter 1, Fundamentals, and chapter 15, Wheel assembly guide, shifts every step by one, and has no index. The plates in `assets/img/manual/legacy` are the pages 4 to 45 of the official PDF. Page 3 (names of people), page 9 (blank notes) and pages 46 to 48 are not shown. The step lists first published did not match the boxes of the official PDF for the lift (Joint-A 20, Joint-C 16, Fundament 6, Support-A 2, M2x4 48, now 28, 6, 7, 4 and 24), the Immelmann, the brake run, the crossties (281, now about 285) and the lift hill catwalk (38 brackets and 56 M2x5, now 7 and 28).
- **Chapter boxes against the index.** The index of the earlier edition does not give the totals of the chapter boxes. Index against chapters: Joint-A 105 against 103, Fundament 35 against 33, 32 small screws against 32 M2x4 and 36 M2x5, and 72 bolts drawn with a nut against no bolt in the chapters. The index draws no catwalk bracket and no catwalk link. The site follows the chapter boxes of the official manual, checked on the drawings: `data/kits/legacy.json`. The index of the earlier edition is no longer used for any quantity.
- **Chapters 4 and 5, feet and Fundament.** Counted on the official PDF: chapter 4 (plates 20 and 21) takes 2 Feet-C and 6 Fundament, chapter 5 (plates 22 and 23) takes 4 Feet-A and 5 Fundament. The first step list, written from the earlier edition, added two boxes as printed and gave 8 Feet-A and 10 Fundaments. It is replaced by `data/kits/legacy.json`.
- **Wheels of the train.** The shop text says "24 wheels" and "6 wheels per car" for a three-coach train. The train has four wheel assemblies, one under the front chassis and one under each coach, with six wheels each: two large road wheels of about 6 mm and four small ones of about 5 mm, on the side of the rail and under it. Counted on the official 3D model and on the photos of the train turned over (photos 8 and 11 of the listing). The whole train, the same in every kit, is listed in `data/sets/train.json`: 116 parts, 12 seats, 16 pins, 2 ball bearings, 12 M2x4 and 2 M2x5 screws. Plate 7 of the guide prints 16 seats and 14 M2x4: both are wrong.
- **Lift unit.** Settled with the owner on 30 December 2026. The "potentiometer" of the chain plates is the "Speed-Controll" knob of the lift unit: turning it changes little to the eye and the lift stays slow. The USB-C socket is meant to power the motor only: it does not charge the 18650 cell and does not really work in practice. No page presents it as a way to power or charge. Earlier forum answers of the team about running on USB and charging in the lift unit are no longer used.
- **Founders rails.** The product name says 6 m (19.6 ft), the label on its image says 5 m (16.4 ft). Neither says whether the length is that of one rail or of the two together.
- **Track-D.** Listed in the Length-Expansion. No product, drawing or manual page shows it.
- **Founders track length.** The home page of May 2023 announces 19 ft. On Discord, on 3 March 2025, one owner says the front of the box reads 19 feet and doubts it, and another recalls "16.4ft or something like that", which is the length in the name of the 5 m spine sold on the shop. Nobody has published a measurement.
- **Founders and Legacy chain.** The Founders lift segments are sold with two flat links for one link with hook (4 and 8, 18 and 36, 8 and 16). The Legacy ones are sold with four flat links for one (5 and 20, 12 and 48). The index of the earlier edition of the Legacy Kit manual counts 45 and 150. Plate 40 of the official manual draws one link with hook, then four flat links. Chapter 2 of the official manual fits one Lift-Segment-A, two B and two C: with the links sold with each segment that makes 39 and 156. The total is the same, 195. The split kept is 39 and 156: one link with hook, then four flat links. The 45 and 150 of the earlier index are wrong. The Starter Kit and the Starter Kit Lite have one Lift-Segment-A, one B and two C: 27 and 108, 135 links. `data/sets/chain.json` holds these numbers.
- **Lift segment letters.** The Legacy shop sells Lift-Segment-A, B and C. Their shop image files and the manual sources are named Lift-Segment-B, C and D, the letters of the Founders segments. The sheets do not match the two editions: the listings do not hold the same number of chain links.

## Modules, firmware and Web App

Each page ends with its own "Sources" section: the repository, the file and the version the figures come from.

## Community knowledge

Advice quoted as coming from owners or from the team was written on the MicroCoaster Discord and forum. It is quoted without names.

## Help pages

| What | Source | Date |
| --- | --- | --- |
| One-year warranty by activation code, Premium status on the forum | Team announcement "Warranty codes are now active": codes sent by email, "your official 1-year warranty, starting from today" | 19 November 2025 |
| Two-year guarantee of the Founders Edition | Shop text of the Founders Edition, "2 Year guarantee on all parts" | Archived page of 29 May 2024 |
| Shipping | microcoaster.com/policies/shipping-policy: "We ship worldwide, except for countries with shipping restrictions." United States and Canada 5 to 8 business days, Europe 2 to 7, Australia and Asia 14 to 30 | Read on 27 December 2026 |

## Timeline of the catalogue

| Entry | Source |
| --- | --- |
| 28 February 2025, survey | Announcement by Tom on Discord: "So far, only 100 lucky early adopters have had the chance to build their own MicroCoaster" |
| 80 orders of the Founders Edition | Tom on Discord, 8 September 2025: "in 2023 were I shiped all 80 orders in a timeframe of 6 months" |
| October 2025, first kits shipped | Tom on Discord, 19 October 2025: the first 5 the next day, the rest into November |
| 1 November 2025, pre-orders reopen, 100 kits | Team message on Discord, 21 October 2025 |
| Starter Kit and Legacy Kit, first prices | Announcement by Tom on Discord, 31 January 2025: Starter Kit €399, Legacy Kit €799 |
| Python Signature Ride on N track | Newsletter of 10 December 2026 (not kept here). Tom on Discord, 6 December 2026: the N track "has just been released now for this exclusive model" |
| 31 May 2022, first video | Link on the entry. Not viewed again for this check |
| Maveriq train | Only the archived page of 28 May 2024 is kept. The dates when the listing opened and closed have no source |

## Historique des produits (relevé du 27 décembre 2026)

Prix d'époque, en euros. « Vérifié » veut dire que la page archivée a été ouverte et lue.

| Produit | Prix | Période | Source principale | Deuxième source | Certitude |
| --- | --- | --- | --- | --- | --- |
| MicroCoaster Founders Edition (kit) | 1 200,00 € | bons en mai 2023, précommandes au 1er juin 2023, page vue mi-2024 | web.archive.org/web/20240529001657/https://microcoaster.com/products/microcoaster-founders-edition (vérifié) | page d'accueil archivée du 26 mai 2023 | haute pour 1 200 € ; moyenne pour 690 € et 590 € (une seule source, la liste des produits archivée du 26 mai 2023) |
| Coasters, train Maveriq | 89,90 € | vu le 28 mai 2024 ; début et fin de l'annonce sans source | web.archive.org/web/20240528224113/https://microcoaster.com/products/coasters (vérifié) | aucune | haute pour le prix |
| Collectors Edition | 54,90 € | 17 novembre 2024 à janvier 2025 | web.archive.org/web/20241203072322/https://microcoaster.com/products/collectors-edition (vérifié) | annonce de Tom sur Discord le 17 novembre 2024 ; message aux acheteurs du 30 novembre 2024 | haute |
| Collectors Edition with Steel-Wheels | 100,00 € | novembre 2024, épuisé le 3 décembre 2024 | web.archive.org/web/20241203074712/https://microcoaster.com/products/collectors-edition-with-steel-wheels (vérifié) | aucune | haute pour le prix et le tirage |
| Starter Kit Lite | 299,00 € (barré 385,00 €) | 12 avril 2025 au 23 octobre 2025 | web.archive.org/web/20250805193141/https://microcoaster.com/products/starter-kit-lite-pre-order (vérifié) | lettre d'information du 12 avril 2025 ; page web.archive.org/web/20250422182554/https://microcoaster.com/pages/legacy-series-lp | haute pour le nom, le prix et les dates ; aucune photo retrouvée |
| Starter Kit | 399,00 € puis 499,00 € | précommandes au 13 mars 2025 | web.archive.org/web/20250316181152/https://microcoaster.com/products/starter-kit-pre-order (vérifié) | lettre d'information du 13 mars 2025 | haute |
| Legacy Kit | 799,00 € puis 699,00 € | précommandes au 13 mars 2025 | web.archive.org/web/20250316190118/https://microcoaster.com/products/legacy-kit et capture du 5 août 2025 (vérifiées) | lettre d'information du 13 mars 2025 | haute |
| Legacy Plus Kit | 799,00 € à 997,00 € | annoncé le 12 avril 2025 | microcoaster.com/products/legacy-kit-pre-order, relevée le 27 décembre 2026 (vérifié) | lettre d'information du 12 avril 2025 ; message aux clients du 17 avril 2025 | haute |
| Python Signature Ride | inconnu | annoncé le 10 décembre 2026, 9 exemplaires | lettre d'information du 10 décembre 2026 | aucune : pas de page produit trouvée | moyenne, pas de fiche |

Écarts et manques relevés dans cet historique :

- Starter Kit Lite : les cinq photos de la boutique (`Legacy_Lite_*.webp`) renvoient une erreur 404, et aucune archive n'en a gardé de copie. Les images de la lettre d'information ne sont plus servies. La fiche montre quatre images tirées du réel Instagram du 15 avril 2025, puis l'image de la liste de la boutique, agrandie par un outil d'IA le 27 décembre 2026 à partir d'une capture de 207 px (original et agrandissement dans `SOURCES-images/`), et l'image d'annonce du 1er avril 2025.
- Starter Kit Lite : la page archivée contient deux listes de pièces, dont une recopiée du Starter Kit. Seule la liste propre au Lite est reprise.
- Founders Edition : 690 € (590 € avec un bon) en mai 2023, puis 1 200 € sur la page de 2024. Aucune source n'explique l'écart.
- Founders Edition : « 900+ parts » sur l'accueil de mai 2023, « 1270 pcs » sur la page de 2024.
- Collectors Edition : 980 exemplaires sur la page produit, 1 000 sur la page d'accueil. Les 20 exemplaires à roues en acier font la différence.
- Collectors Edition : les rendus ne permettent pas de dire lequel montre la voie droite et lequel la voie courbe pour chaque annonce. Les légendes restent générales.
- Deux lettres d'information sur la Collectors Edition (2 décembre 2024 et 6 janvier 2025) n'ont pas pu être ouvertes.
- Pistes non suivies : Facebook, TikTok, vidéos YouTube de tiers, annonces d'occasion, la page « the making of » de 2023.

## Vidéos hébergées (réels Instagram de @microcoaster)

Téléchargées le 27 décembre 2026 depuis les publications publiques, converties en MP4 720 px. La liste qui alimente les légendes est dans `data/videos.json`.

| Fichier | Publication | Date | Page |
| --- | --- | --- | --- |
| `legacy-unboxing` | instagram.com/reel/DPes9H7DCbU | 6 octobre 2025 | Kits |
| `legacy-chapter-1` | instagram.com/reel/DPhdQIBjLm6 | 7 octobre 2025 | Manuel, chapitre 2 |
| `legacy-chapter-2` | instagram.com/reel/DPmVDm2DDp1 | 9 octobre 2025 | Manuel, chapitres 3 à 7 (vu image par image) |
| `legacy-chapter-3` | instagram.com/reel/DPtynSMDIZJ | 12 octobre 2025 | Manuel, chapitres 8 à 10 et 12 (vu image par image) |
| `python-coach-assembly` | instagram.com/reel/DQE-D4YjGJB | 21 octobre 2025 | Le train |
| `starter-kit-lite` | instagram.com/reel/DIem9EcIFhm | 15 avril 2025 | Page Kits : trois images et la vidéo. Fiche du Starter Kit Lite : quatre images |

Les titres affichés sous les vidéos sont descriptifs : ils sont rédigés pour le site, ce ne sont pas les titres des publications. Les adresses et les dates n'ont pas été revérifiées par une personne connectée à Instagram.

## Images du modèle à imprimer

Les cinq vues d'ensemble de `content/*/zephyr/printable-model.md` (`assets/img/catalogue/zprint-*.webp`) viennent de la page officielle https://microcoaster.com/pages/zephyr-3d-print, lue le 27 décembre 2026 : Contour Pure, Contour Forest, Contour Fine, Round Forest, Round Fine. Les autres vues de la page (plan, descente, hélice, gare) ne sont pas reprises.

## Images du Zephyr

Sept rendus officiels du train (`zephyr-train-*`), pris le 27 décembre 2026 sur microcoaster.com/pages/landing-page-zephyr-train. Ce sont des images de synthèse : le train est en développement.

## Zephyr : déclarations de l'équipe

Ce que les pages Zephyr disent en dehors de la page officielle vient de messages de Tom sur le Discord MicroCoaster. Ce sont des réponses de discussion, souvent des projets.

| Fait | Message |
| --- | --- |
| Clips de traverse pré-inclinés, « from 5 to 45 degrees » | 6 juillet 2026 |
| Écart entre traverses d'environ 3 cm | 7 juillet 2026 |
| Heartline, premier circuit de plus de 4000 pièces, mini briques 25 % plus petites | 8 juillet 2026 |
| Premier circuit en bois, « not finalised » | 7 août 2026 |
| Nouvelle série annoncée pour 2027 | 26 septembre 2026 |
| Vidéo de présentation du Zephyr | annonce du 2 octobre 2026 |
| Date estimée, « Somewhere around March 2027 » | 4 octobre 2026 |
| Prix estimés, 300 à 400 USD pour le circuit en bois, 700 à 900 USD pour les grands ensembles | 12 octobre 2026 |
| Roues à boudin, « too early to tell » pour le frottement | 25 octobre 2026 |
| Voie N, plus étroite que la V-Track | 6 décembre 2026 |
| H0 avec un train de roues plus large que la réalité | 8 décembre 2026 |
| Modèle à imprimer réduit : « Make sure the support is still printed with your nozzle size » | 24 décembre 2026 |

## Indications de l'équipe

- Échelle de la Founders Edition : environ 1:78, comme la Legacy Series. Indiqué par Tristan (équipe MicroCoaster) le 27 décembre 2026. Tom a écrit sur Discord le 10 mars 2025, avant les précommandes de la Legacy Series : « the real size of the model is now officially ~1:78 », avec un écartement V-Track de 18,42 mm. Aucun message ne nomme la Founders Edition.
- Versions des dépôts : le README et le code du dépôt MicroCoaster_WifiManager portent la version 2.0.0, son CHANGELOG ne connaît que la version 0.0.0 du 4 octobre 2025. Les pages suivent le README et le code.
