---
title: Timelines
description: Un éditeur temporel qui place des actions audio et d'aiguillage sur huit pistes. Comment créer une timeline, régler chaque action, la lancer et la mettre en pause.
forum: web-app
status: dev
updated: 2026-12-27
---

Une timeline est une séquence temporelle. Les actions de vos modules sont placées à un temps de début sur l'une des huit pistes. Dans la version 0.1.0, deux types de modules ont des actions de timeline : le lecteur audio, pour jouer un fichier, et le Switch Track, pour basculer à gauche ou à droite.

## Créer une timeline

1. Ouvrez **Timelines**.
2. Sélectionnez **Create Timeline** (créer une timeline) et donnez-lui un nom qui dit ce qu'elle fait.
3. La timeline s'ouvre, vide, avec vos modules listés à côté.

## Ajouter des actions

Faites glisser un module de la liste sur une piste, au temps où son action doit commencer. Des actions placées sur des pistes différentes peuvent se chevaucher. Un même module peut apparaître plusieurs fois tant que ses actions ne se chevauchent pas dans le temps. Un dépôt est aussi refusé quand toutes les pistes sont occupées à cette position.

Cliquez sur une action pour la configurer.

| Réglage | Signification |
| --- | --- |
| Action | Jouer un son pour un lecteur audio. Basculer à gauche ou à droite pour un Switch Track |
| Temps de début | Le moment où l'action commence, en secondes |
| Durée | Audio seulement, de 1 à 300 s. Une action d'aiguillage a une durée fixe de 3 s |
| Fichier audio, volume, point de départ | Audio seulement : le fichier à jouer, son volume en pourcentage, et la seconde du fichier où la lecture commence |

La même fenêtre a un bouton qui supprime l'action.

## Enregistrement

Une timeline s'enregistre toute seule. L'indicateur affiche **Save pending** (enregistrement en attente), puis **Saving** (enregistrement en cours), puis **Saved** (enregistré). S'il affiche **Save error** (erreur d'enregistrement), vérifiez votre connexion avant de quitter la page.

## Lancer et mettre en pause

Deux boutons sans texte commandent la lecture. Le premier lance la timeline depuis le début. Le second la met en pause, puis la reprend. Il n'y a pas de bouton d'arrêt.

Une timeline sans action ne peut pas être lancée. La lecture ne démarre pas non plus quand la liaison entre la page et le serveur est perdue.

La lecture est conduite par la page ouverte dans le navigateur. Une action sur un module hors ligne est ignorée avec un avertissement, et le reste de la timeline continue.

La version 0.1.0 n'a pas de bouton qui vide une timeline. Les actions se suppriment une par une.

## Sources

- Dépôt `MicroCoasterWebApp`, version 0.1.0 : `views/timelines.ejs` et `public/js/timelines.js` pour les pistes, les actions, leurs réglages et la lecture.
