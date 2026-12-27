# Sources

Where each fact of the documentation comes from, and what the sources disagree on. Nothing in the pages is invented: a fact with no source here is marked "to be completed" on the page and listed in `A-COMPLETER.md`.

## Parts catalogue

| What | Source | Date |
| --- | --- | --- |
| Names, prices, variants, stock, pack contents, official images of the 62 products | Official shop, microcoaster.com (Shopify product data). Raw copy in `data/shop-snapshot-2026-12-27.json` | 27 December 2026 |
| Collections and their totals | Founders Edition Parts (31 products shown), Legacy Series Spare Parts (26), Legacy Series Expansions (7), Legacy Series Shop (29) | 27 December 2026 |
| Prices of the Starter Kit and Legacy Kit as last listed | Product pages still reachable by address, unlisted, all versions sold out | 27 December 2026 |
| Parts of each step of the Legacy Kit | Legacy Kit manual, reference 140325, "Required Components" boxes, read from the layout file supplied by the team | Manual of 2025 |
| Part drawings marked "manual" | Drawing files of the same manual | Manual of 2025 |
| Role and place of a part, when marked "from the manual" | The manual plates where the part appears | |
| Role and place of a part, when marked "deduced from the shape" | Our reading of the official image. Not confirmed by MicroCoaster | |
| Early prices and dates of the kits | Announcements by Tom on the MicroCoaster Discord, dated on each sheet | 2024 to 2025 |

All current prices are in euros, as displayed by the shop on the date above. Central file: `data/catalogue.json`. A price is corrected there and nowhere else.

Images: MicroCoaster. They are stored in `assets/img/catalogue/` (shop) and `assets/img/parts/` (manual drawings), each opened and checked against the part it illustrates.

## Totals against the official shop

| Collection | Shop | Sheets here | Note |
| --- | --- | --- | --- |
| Founders Edition Parts | 31 | 31, plus 1 | Founders Joint-E is on the shop but outside the collection. It has a sheet too |
| Legacy Series Spare Parts | 26 | 26 | |
| Legacy Series Expansions | 7 | 7 | Python Coach, Track-Bridges and Track-Bundles are in both Legacy collections |
| All products | 62 | 62 | |

The Founders collection page shows 31 products while its counter field says 37. We count what the page lists.

Seven more Legacy sheets cover parts that are in the kit and not sold alone (Track-A, spine clip, brake-run segment, lift top, catwalk bracket, catwalk link, M2 screws). They come from the manual.

## Where the sources disagree

- **Joint and platform letters.** The Legacy shop calls the clip collar Joint-D and the collar with a side plug Joint-E. The Founders drawings and the manual files call them Joint-E and Joint-F. Same for the platforms: the Legacy shop calls the closed disc Platform-D and the ring Platform-E, the older sources say the opposite.
- **Founders listings, drawing against 3D.** For Founders Joint-D, Joint-E, Platform-D and Platform-E the line drawing and the 3D render of the same listing do not show the same part. The 3D renders are the Legacy ones filed under the same letter. The sheet follows the drawing and says so.
- **Founders Joint-D.** The drawing shows a flat bar with two hexagonal seats. No source says what it is for.
- **610 pieces.** The cover of the Legacy Kit manual states 610 pieces. The step boxes add up to 954 items, including 281 crossties, 150 chain links and 120 screws. The manual does not say what the 610 counts.
- **Wheels of the train.** The shop text says "24 wheels" and "6 wheels per car" for a three-coach train.
- **Founders rails.** The product name says 6 m (19.6 ft), the label on its image says 5 m (16.4 ft).
- **Track-D.** Listed in the Length-Expansion. No product, drawing or manual page shows it.
- **Founders track length.** The box mentions 19 ft, owners measure about 16.4 ft.

## Modules, firmware and Web App

Each page ends with its own "Sources" section: the repository, the file and the version the figures come from.

## Community knowledge

Advice quoted as coming from owners or from the team was written on the MicroCoaster Discord and forum. It is quoted without names.

## Historique des produits (relevé du 27 décembre 2026)

Prix d'époque, en euros. « Vérifié » veut dire que la page archivée a été ouverte et lue.

| Produit | Prix | Période | Source principale | Deuxième source | Certitude |
| --- | --- | --- | --- | --- | --- |
| MicroCoaster Founders Edition (kit) | 1 200,00 € | bons en mai 2023, précommandes au 1er juin 2023, page vue mi-2024 | web.archive.org/web/20240529001657/https://microcoaster.com/products/microcoaster-founders-edition (vérifié) | page d'accueil archivée du 26 mai 2023 | haute pour 1 200 € ; moyenne pour 690 € et 590 € (une seule source, la liste des produits archivée du 26 mai 2023) |
| Coasters, train Maveriq | 89,90 € | décembre 2023 à septembre 2024 | web.archive.org/web/20240528224113/https://microcoaster.com/products/coasters (vérifié) | aucune | haute pour le prix, moyenne pour la période |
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
| `legacy-chapter-1` | instagram.com/reel/DPhdQIBjLm6 | 7 octobre 2025 | Manuel, étape 1 |
| `legacy-chapter-2` | instagram.com/reel/DPmVDm2DDp1 | 9 octobre 2025 | Manuel, étapes 2 à 6 (vu image par image) |
| `legacy-chapter-3` | instagram.com/reel/DPtynSMDIZJ | 12 octobre 2025 | Manuel, étapes 7 à 9 et 11 (vu image par image) |
| `python-coach-assembly` | instagram.com/reel/DQE-D4YjGJB | 21 octobre 2025 | Le train |
| `starter-kit-lite` | instagram.com/reel/DIem9EcIFhm | 15 avril 2025 | Kits, fiche du Starter Kit Lite (quatre images) |

## Images du modèle à imprimer

Les cinq vues d'ensemble de `content/*/zephyr/printable-model.md` (`assets/img/catalogue/zprint-*.webp`) viennent de la page officielle https://microcoaster.com/pages/zephyr-3d-print, lue le 27 décembre 2026 : Contour Pure, Contour Forest, Contour Fine, Round Forest, Round Fine. Les autres vues de la page (plan, descente, hélice, gare) ne sont pas reprises.

## Images du Zephyr

Sept rendus officiels du train (`zephyr-train-*`), pris le 27 décembre 2026 sur microcoaster.com/pages/landing-page-zephyr-train. Ce sont des images de synthèse : le train est en développement.

## Indications de l'équipe

- Échelle de la Founders Edition : environ 1:78, comme la Legacy Series. Indiqué par Tristan (équipe MicroCoaster) le 27 décembre 2026 ; pas de source publiée.
