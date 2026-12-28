---
title: Modules
nav: Vue d'ensemble
description: Les modules connectés de MicroCoaster, ce que fait chacun, où il en est aujourd'hui, les broches qu'ils utilisent et comment leurs fiches sont organisées.
forum: effets
photo: t-pcb
updated: 2026-12-27
---

Un module est une petite carte électronique avec un ESP32 qui pilote une chose sur le circuit : un aiguillage, un launch, une machine à fumée, un haut-parleur. Chaque module rejoint votre réseau Wi-Fi et reçoit ses ordres de la [Web App](/app/getting-started).

:::note Rien ici n'est encore en vente
Les modules sont en développement. Cette section les documente tels qu'ils sont aujourd'hui, pour que vous sachiez ce qui arrive et pour que les développeurs puissent suivre le travail. L'état de chacun est donné ci-dessous.
:::

## Où en est chaque module

| Module | Ce qu'il fait | État au 27 décembre 2026 | Schéma |
| --- | --- | --- | --- |
| [Switch Track](/modules/switch-track) | Déplace un tronçon de voie à gauche ou à droite | Firmware 2.0.0 écrit, mais il ne répond pas au ping de la Web App 0.1.0. Partie mécanique prête. Projet en pause | Interactif |
| [Carte Switch Track](/modules/switch-track-board) | La carte de commande dédiée de l'aiguillage | Version 1.0 conçue et relue, non fabriquée | Alimentation, plan de la carte |
| [Launch Track](/drive/launch-track) | Accélère le train avec une courroie crantée | Prototype fonctionnel. Squelette de firmware 0.1.0 | Interactif |
| [Lift](/drive/smart-lift-hill) | Pilote le moteur de la chaîne et détecte la crête | Squelette de firmware 0.1.0 | Interactif |
| [Smoke Machine](/modules/smoke-machine) | Déclenche un effet de fumée pendant une durée réglée | Prototype fonctionnel. Spécification 0.1.0-alpha, firmware à écrire | Interactif |
| [Audio Module](/modules/audio-module) | Joue des sons depuis une carte microSD | Firmware 0.0.0. La lecture et la liaison fonctionnent | Câblage |
| [LED](/modules/led) | Éclairage | Pas encore de spécification | Aucun |
| Station | Station avec lumière, son et fumée | Prototype annoncé | Aucun |

Un squelette est un firmware où les broches, les réglages et les états sont écrits, et où le code qui fait le travail ne l'est pas. Ses valeurs sont des intentions, pas des mesures.

## Un même principe pour tous

Un module ne décide de rien par lui-même. Il reçoit un ordre, l'exécute et rend compte. Le serveur derrière la Web App est le seul à connaître tout le circuit : si la voie est libre en aval, si un aiguillage peut bouger, quand un son doit être joué.

Deux exceptions sont spécifiées pour la sécurité. Aucun firmware ne les applique encore :

- la machine à fumée coupe sa résistance d'elle-même au bout de 15 secondes, quoi qu'il arrive ;
- le lift termine une montée en cours si la connexion tombe, car un train laissé sur la pente redescendrait.

## Ce qu'ils ont en commun

- Un ESP32.
- La même configuration Wi-Fi au premier démarrage : voir [Configuration Wi-Fi](/firmware/wifi-setup).
- La même liaison avec le serveur : voir [Protocole](/firmware/protocol).
- Un ID de module de la forme `MC-0001-ST`, et un code de module, qui servent à [ajouter le module à votre compte](/app/modules).
- La même façon d'être compilés et téléversés : voir [Compilation et téléversement](/firmware/flashing).

## Broches utilisées par chaque firmware

Tous sur un ESP32. GPIO 0 est le bouton de la configuration Wi-Fi dans le firmware Switch Track 2.0.0 et dans le WiFi Manager. Le firmware audio 0.0.0, le banc de test à LED et les deux squelettes ne l'activent pas.

| GPIO | Switch Track 2.0.0 | Lift 0.1.0 | Launch Track 0.1.0 | Fumée 0.1.0-alpha | Audio 0.0.0 |
| --- | --- | --- | --- | --- | --- |
| 2 | LED gauche | LED marche | LED prêt | | LED d'état |
| 4 | LED droite | LED défaut | LED défaut | | |
| 13 | | | | | CS carte SD |
| 18 | | | | Grille du MOSFET | SCK carte SD |
| 19 | | | | | MISO carte SD |
| 21 | IN1 du pilote | | | | |
| 22 | IN2 du pilote | | | | DIN I2S |
| 23 | | | | | MOSI carte SD |
| 25 | | PWM moteur | PWM moteur | | LRC I2S |
| 26 | | Sens du moteur | Sens du moteur | | BCLK I2S |
| 27 | | Activation moteur | Activation moteur | | |
| 32 | | Capteur de crête | Taquet au repos | | |
| 33 | | | Capteur train | | |
| 34 | | Capteur Hall | Codeur A | | |
| 35 | | Capteur bas | Codeur B | | |
| 36 | | | Capteur de sortie | | |

La [carte Switch Track v1.0](/modules/switch-track-board#broches-de-l-esp32) a sa propre table de broches, différente de celle du firmware Switch Track.

## Comment les fiches sont organisées

Chaque fiche de module suit le même ordre : fonctionnement, caractéristiques, câblage et composants, compatibilité et variantes, utilisation, problèmes courants, sources. Une valeur qui n'est pas publiée est dite manquante. Rien n'est comblé par supposition.

Les modules fonctionnent à côté d'un circuit, ils ne font partie d'aucun kit. Pour les trains, la voie et les kits, voir [Kits](/legacy/kits), [Le train](/legacy/train) et le [catalogue des pièces](/parts).

## Puis-je fabriquer le mien ?

Oui. L'équipe a dit que les cartes donneront accès à leurs entrées, à leurs sorties et à leur port série, et que vous pouvez faire tourner votre propre firmware sur l'ESP32. Voir [Compilation et téléversement](/firmware/flashing).

Le firmware et la Web App sont publiés en code source consultable, sous licence propriétaire. Ce ne sont pas des logiciels open source. La carte Switch Track fait exception : son matériel est sous licence CERN-OHL-S v2.

## Sources

- Dépôts `Switch-Track` 2.0.0, `Lift-Hill` 0.1.0, `Launch-Track` 0.1.0, `Smoke-Machine` 0.1.0-alpha, `Module-Audio` 0.0.0 et `MicroCoaster_WifiManager` 2.0.0 : états, broches, licences. Le WiFi Manager porte le numéro 2.0.0 dans son README et son code, alors que son CHANGELOG ne connaît que 0.0.0.
- Manuel technique de la carte Switch Track v1.0, référence MC-ST-MAN-001 révision A.
- Forum MicroCoaster, déclarations de l'équipe entre août 2025 et février 2026 : les modules annoncés, l'accès aux entrées et sorties, la licence, la pause du Switch Track.
