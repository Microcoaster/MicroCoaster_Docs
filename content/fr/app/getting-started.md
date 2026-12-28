---
title: Premiers pas avec la Web App
nav: Premiers pas
description: À quoi sert la Web App MicroCoaster, comment créer un compte et ce que montre le tableau de bord.
forum: web-app
status: dev
updated: 2026-12-27
---

:::note En développement
La Web App est à la version 0.1.0. Les modules qu'elle pilote ne sont pas encore en vente.
:::

## À quoi elle sert

La Web App est le pupitre de commande d'un circuit. Elle liste les modules que vous avez ajoutés à votre compte, affiche leur état en temps réel, vous permet de piloter chacun à la main et de construire des séquences minutées d'actions audio et d'aiguillage.

C'est un site web : il n'y a rien à installer. Ouvrez [app.microcoaster.com](https://app.microcoaster.com) dans un navigateur.

## Comment elle atteint vos modules

Vos modules rejoignent le Wi-Fi de votre domicile et se connectent au serveur MicroCoaster par internet. Votre navigateur se connecte au même serveur. Un ordre donné dans le navigateur va au serveur, puis au module.

- Les modules et l'appareil que vous utilisez n'ont pas besoin d'être sur le même réseau.
- Sans connexion internet, les modules ne peuvent pas recevoir les ordres de la Web App.

Les développeurs qui veulent un pilotage purement local peuvent écrire leur propre interface ou leur propre firmware : voir [Protocole](/firmware/protocol).

## Créer un compte

1. Ouvrez la Web App et choisissez **Create one** (en créer un) sous le formulaire de connexion.
2. Saisissez votre nom complet, votre adresse e-mail et un mot de passe d'au moins 6 caractères, puis le mot de passe une seconde fois.
3. Sélectionnez **Create my account** (créer mon compte).

Dans **Profile** (profil), vous pouvez changer votre nom, votre adresse e-mail, votre mot de passe, la langue (anglais ou français) et vos préférences de notification.

## Le tableau de bord

Le tableau de bord est la première page après la connexion.

| Tuile | Ce qu'elle montre |
| --- | --- |
| Total Modules | Les modules rattachés à votre compte |
| Online Modules | Ceux qui sont connectés et actifs en ce moment |
| Offline Modules | Ceux qui ne sont pas connectés |
| Module Types | La répartition de vos modules par type |
| System Status | Deux lignes : WebSocket connected et Database connected |

De là, **View Modules** (voir les modules) ouvre vos modules et **Add Module** (ajouter un module) en ajoute un. Suite : [Ajouter et piloter des modules](/app/modules).

## Notifications

Dans votre profil, sous Notification Preferences (préférences de notification), vous pouvez demander à être prévenu quand l'un de vos modules se connecte ou se déconnecte, et quand une erreur système se produit.

## Sources

- Dépôt `MicroCoasterWebApp`, version 0.1.0 : README pour l'adresse, `views/register.ejs`, `views/profile.ejs` et `views/dashboard.ejs` pour les formulaires et les tuiles, `routes/modules.js` pour la façon d'ajouter un module.
