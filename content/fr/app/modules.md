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

Il vous faut deux éléments :

- son **Module ID**, de la forme `MC-XXXX-ST` pour un Switch Track ou `MC-XXXX-AP` pour un lecteur audio, où `XXXX` est un nombre de quatre chiffres ;
- son **Module Code**, de la forme `XXXX-XXXX`, deux groupes de quatre lettres ou chiffres.

## Ajouter un module

1. Ouvrez **My Modules** (mes modules) et sélectionnez **Add Module** (ajouter un module).
2. Saisissez le Module ID et le Module Code.
3. Donnez-lui un nom d'affichage si vous le souhaitez, « Aiguillage de la station » par exemple.
4. Sélectionnez **Save** (enregistrer). Le module apparaît dans votre liste.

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

Le champ de recherche filtre par nom, par type ou par ID. **Online only** (en ligne seulement) masque les modules qui ne sont pas connectés.

Un module affiché hors ligne n'est pas joignable : il n'est pas alimenté, il a perdu le Wi-Fi, ou le serveur est injoignable. Voir [Dépannage](/modules/troubleshooting).

## Commandes par type

| Module | Commandes |
| --- | --- |
| [Switch Track](/modules/switch-track) | Une commande Transfer Mode, et deux voyants, Switch Left et Switch Right, qui indiquent la position |
| [Lecteur audio](/modules/audio-module) | Liste de lecture, Play, Pause, Stop, volume, et un indicateur d'état : arrêté, en lecture ou en pause |

Le fichier de traduction de l'interface contient aussi des libellés pour une station, un launch, une machine à fumée et des éclairages. Aucune commande n'est affichée pour eux dans la version 0.1.0. Les fichiers audio ne s'envoient pas depuis l'interface : ils se copient directement sur la carte SD du module.

Seuls le Switch Track et le lecteur audio peuvent être ajoutés à un compte. Le formulaire laisse passer les ID finissant par `STN`, `LFX`, `SM` et `LT`, mais le serveur refuse tout ID qui ne finit pas par `ST` ou `AP`.

Ce que chaque bouton envoie au module est sur la page [Protocole](/firmware/protocol#commandes-de-chaque-module).

## Arrêt d'urgence

Le fichier de traduction contient un libellé **Emergency Stop** (arrêt d'urgence). Aucune commande de ce nom n'existe dans le code de la version 0.1.0.

## Retirer un module

Cliquez sur le bouton de suppression du panneau du module, puis confirmez dans la fenêtre **Delete Module** (supprimer le module). La fenêtre prévient que l'action ne peut pas être annulée. Le module quitte votre compte.

## Sources

- Dépôt `MicroCoasterWebApp`, version 0.1.0 : les textes de l'interface, `views/modules.ejs`, `public/js/modules.js` et `routes/modules.js` pour la liste, les commandes, le formulaire d'ajout d'un module et ses messages.
- Fiches de chaque module sur ce site, pour ce que font les commandes.
