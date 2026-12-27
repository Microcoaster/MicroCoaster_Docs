---
title: Ajouter et piloter des modules
nav: Modules
description: Comment ajouter un module à votre compte avec son ID et son code, lire son état et le piloter à la main depuis la Web App.
forum: web-app
status: dev
updated: 2026-12-27
---

## Avant d'ajouter un module

Le module doit être alimenté et connecté à votre Wi-Fi. Si ce n'est pas le cas, faites d'abord la [configuration Wi-Fi](/firmware/wifi-setup).

Il vous faut deux éléments fournis avec le module :

- son **Module ID**, de la forme `MC-XXXX-ST` pour un Switch Track ou `MC-XXXX-AP` pour un lecteur audio ;
- son **Module Code**, de la forme `XXXX-XXXX`.

## Ajouter un module

1. Ouvrez **My Modules** (mes modules) et sélectionnez **Add Module** (ajouter un module).
2. Saisissez le Module ID et le Module Code.
3. Donnez-lui un nom d'affichage si vous le souhaitez, « Aiguillage de la gare » par exemple.
4. Validez. Le module apparaît dans votre liste.

Un module appartient à un seul compte à la fois.

| Message | Ce qu'il signifie |
| --- | --- |
| Invalid Module ID format | L'ID n'est pas de la forme `MC-XXXX-AP` ou `MC-XXXX-ST` |
| Invalid module code format | Le code n'est pas de la forme `XXXX-XXXX` |
| Unknown module ID | Aucun module avec cet ID n'existe. Vérifiez qu'il n'y a pas de faute de frappe |
| Wrong module code | L'ID existe, le code ne correspond pas |
| This module is already in your list | Vous l'avez déjà ajouté |
| This module has already been claimed by another user | Il est sur un autre compte. Si vous l'avez acheté d'occasion, [contactez le support](/help/support) |

## La liste

Chaque module affiche son nom, son type, son ID et s'il est en ligne ou hors ligne. Cliquez sur l'ID pour le copier.

Le champ de recherche filtre par nom. **Online only** (en ligne seulement) masque les modules qui ne sont pas connectés.

Un module affiché hors ligne n'est pas joignable : il n'est pas alimenté, il a perdu le Wi-Fi, ou le serveur est injoignable. Voir [Dépannage](/help/troubleshooting#modules-et-web-app).

## Commandes par type

| Module | Commandes |
| --- | --- |
| [Switch Track](/modules/switch-track) | Switch Left, Switch Right |
| [Launch Track](/drive/launch-track) | Launch, sens (avant ou arrière), vitesse, durée |
| [Smoke Machine](/modules/smoke-machine) | Smoke, durée, voyant de chauffe prête |
| [Lecteur audio](/modules/audio-module) | Liste de lecture, Play, Pause, Stop, volume, envoi d'un fichier audio |
| Station | Départ du train, portillons ouverts ou fermés, déverrouillage ou verrouillage des harnais, section suivante libre |
| [Éclairages](/modules/led) | Interrupteur d'éclairage |

Les commandes de modules qui n'existent pas encore sont déjà dans l'interface. Elles agiront quand le module sortira. Aujourd'hui, seuls le Switch Track et le lecteur audio peuvent être ajoutés à un compte : le formulaire refuse tout ID qui ne finit pas par `ST` ou `AP`.

Ce que chaque bouton envoie au module est sur la page [Protocole](/firmware/protocol#commandes-de-chaque-module).

## Arrêt d'urgence

Les textes de l'interface comportent une commande **Emergency Stop** (arrêt d'urgence).

:::todo Arrêt d'urgence
L'effet de l'arrêt d'urgence sur chaque type de module n'est pas documenté. Dans la version 0.1.0 de la Web App, seul son libellé a été trouvé, pas le code qui va avec.
:::

## Retirer un module

Ouvrez le module et choisissez **Delete Module** (supprimer le module). Il quitte votre compte.

## Sources

- Dépôt `MicroCoasterWebApp`, version 0.1.0 : les textes de l'interface, le formulaire d'ajout d'un module et ses messages.
- Fiches de chaque module sur ce site, pour ce que font les commandes.
