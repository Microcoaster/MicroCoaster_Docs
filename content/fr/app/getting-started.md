---
title: Premiers pas avec la Web App
nav: Premiers pas
description: À quoi sert la Web App MicroCoaster, comment créer un compte et ce que montre le tableau de bord.
forum: web-app
status: dev
updated: 2026-12-27
---

:::note En développement
La Web App fonctionne et l'équipe l'utilise avec les prototypes de modules. Les modules qu'elle pilote ne sont pas encore en vente.
:::

## À quoi elle sert

La Web App est le pupitre de commande d'un circuit. Elle trouve les modules connectés, affiche leur état en temps réel, vous permet de piloter chacun à la main et de construire des séquences qui font tourner tout un circuit.

C'est un site web : il n'y a rien à installer. Ouvrez [app.microcoaster.com](https://app.microcoaster.dev) dans un navigateur.

## Comment elle atteint vos modules

Vos modules rejoignent le Wi-Fi de votre domicile et se connectent au serveur MicroCoaster par internet. Votre navigateur se connecte au même serveur. Un ordre donné dans le navigateur va au serveur, puis au module.

- Le serveur est géré par l'équipe MicroCoaster. Ce n'est pas un service cloud tiers.
- Les modules et l'appareil que vous utilisez n'ont pas besoin d'être sur le même réseau.
- Sans connexion internet, les modules ne peuvent pas recevoir les ordres de la Web App.

Les développeurs qui veulent un pilotage purement local peuvent écrire leur propre interface ou leur propre firmware : voir [Protocole](/firmware/protocol).

## Créer un compte

1. Ouvrez la Web App et choisissez **Create one** (en créer un) sous le formulaire de connexion.
2. Saisissez votre nom complet, votre adresse e-mail et un mot de passe d'au moins 6 caractères.
3. Sélectionnez **Create my account** (créer mon compte).

Dans **Profile** (profil), vous pouvez changer votre nom, votre mot de passe, la langue (anglais ou français) et vos préférences de notification.

## Le tableau de bord

Le tableau de bord est la première page après la connexion.

| Tuile | Ce qu'elle montre |
| --- | --- |
| Total Modules | Les modules rattachés à votre compte |
| Online Modules | Ceux qui sont connectés et actifs en ce moment |
| Offline Modules | Ceux qui ne sont pas connectés |
| Module Types | La répartition de vos modules par type |
| System Status | L'état de la liaison avec le serveur et de la base de données |

De là, **View Modules** ouvre vos modules et **Add Module** en ajoute un. Suite : [Ajouter et piloter des modules](/app/modules).

## Notifications

Dans votre profil, sous Notification Preferences (préférences de notification), vous pouvez demander à être prévenu quand l'un de vos modules se connecte ou se déconnecte, et quand une erreur système se produit.
