---
title: Timelines
description: Des séquences qui font fonctionner plusieurs modules l'un après l'autre. Comment créer une timeline, régler chaque étape, la lancer et l'arrêter.
forum: web-app
status: dev
updated: 2026-12-27
---

Une timeline est une séquence. Elle fait fonctionner vos modules dans l'ordre, chacun pendant une durée fixée : la gare s'ouvre, le launch part, la fumée démarre, un son est joué.

## Créer une timeline

1. Ouvrez **Timelines**.
2. Sélectionnez **Create Timeline** (créer une timeline) et donnez-lui un nom qui dit ce qu'elle fait.
3. La timeline s'ouvre, vide, avec vos modules listés à côté.

## Ajouter des étapes

Faites glisser un module de la liste sur la timeline. Il devient une étape. Faites-en glisser d'autres pour continuer la séquence. Un même module peut apparaître plusieurs fois.

Cliquez sur une étape pour la configurer.

| Réglage | Signification |
| --- | --- |
| Module name | Le module que cette étape pilote |
| Execution duration | La durée de l'étape, en secondes |
| Delay before next | L'attente après cette étape, avant le début de la suivante, en secondes |

## Enregistrement

Une timeline s'enregistre toute seule. L'indicateur affiche **Save pending** (enregistrement en attente), puis **Saving** (enregistrement en cours), puis **Saved** (enregistré). S'il affiche **Save error** (erreur d'enregistrement), vérifiez votre connexion avant de quitter la page.

## Lancer et arrêter

**Play Timeline** lance la séquence depuis la première étape. **Stop Timeline** l'interrompt.

Une timeline sans étape ne peut pas être lancée.

**Clear** vide la timeline. La Web App demande d'abord une confirmation.

## Un exemple

L'idée des timelines, telle que l'équipe l'a décrite :

| Temps | Étape |
| --- | --- |
| T0 | Démarrer la gare |
| T + 15 s | Launch |

:::todo Comportement d'une timeline
Trois points ne sont pas documentés : ce que fait une timeline quand l'un de ses modules est hors ligne, si plusieurs timelines peuvent tourner en même temps et si une timeline peut tourner en boucle.
:::
