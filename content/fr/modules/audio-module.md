---
title: Audio Module
description: Le module son. Des pistes sur une carte microSD, jouées sur ordre de la Web App. Câblage, formats de fichier, commandes et état actuel.
forum: effets
status: dev
updated: 2026-12-27
---

:::note En développement
La lecture et la liaison avec le serveur fonctionnent. Le firmware est à la version 0.0.0 et le module n'est pas en vente.
:::

## Fonctionnement

Un ESP32 lit des pistes stockées sur une carte microSD et les envoie en I2S vers un amplificateur. Le serveur déclenche la lecture au bon moment du parcours : un train qui part, un passage en station, le son d'une figure.

Le module ne sait rien du circuit. Il reçoit un nom de fichier, le trouve sur la carte et le joue. Sans délai, il répond une fois la lecture lancée, ou par une erreur de lecture générique quand le fichier est absent ou que la carte n'est pas montée. Avec un `delay`, il répond succès tout de suite, et un fichier absent n'apparaît que sur la console série.

::diagram audio

## Caractéristiques

| | |
| --- | --- |
| Firmware | 0.0.0, daté du 4 octobre 2025 |
| Fichiers | `.mp3` et `.wav`, à la racine de la carte microSD |
| Amplificateur | MAX98357, en I2S, sans horloge maître |
| Volume | 0 à 100, 50 au démarrage |
| Changements de volume | Faits par petits pas quand l'écart est grand, pour éviter un craquement |
| Début et fin d'une piste | Court fondu d'entrée et de sortie |
| Mémoire flash | Un emplacement de programme de 2,6 Mo et 1,4 Mo de système de fichiers. Pas de mise à jour par Wi-Fi : le module se programme par USB |
| Console série | 115 200 bauds |

## Câblage et composants

Deux bus se partagent la carte et doivent rester sur des broches séparées. Les mélanger est la première cause d'une lecture hachée.

| Bus | Signal | Broche ESP32 |
| --- | --- | --- |
| I2S, vers l'amplificateur | BCLK, horloge de bit | GPIO 26 |
| | LRC, sélection de mot | GPIO 25 |
| | DIN, échantillons | GPIO 22 |
| SPI, vers la carte microSD | CS, sélection de la carte | GPIO 13 |
| | MOSI, données vers la carte | GPIO 23 |
| | MISO, données depuis la carte | GPIO 19 |
| | SCK, horloge | GPIO 18 |
| LED d'état | | GPIO 2 |

Le son reste numérique jusqu'à l'amplificateur. Cela évite de faire passer un signal analogique faible à côté des lignes de puissance des autres modules.

## Compatibilité et variantes

Le module suit la même liaison que les autres : voir [Protocole](/firmware/protocol). Deux noms diffèrent entre le code du firmware et son README.

| | Firmware 0.0.0 | Web App |
| --- | --- | --- |
| ID de module | `MC-0001-AP` dans `include/env.h.example`, `MC-0001-AU` dans l'exemple du README | N'accepte que les ID finissant par `AP` ou `ST` |
| Type de module | `audio-player` dans le code, `audio` dans le README | L'affiche comme Audio Player |

## Utilisation

### Préparer la carte

Placez les fichiers audio à la racine de la carte microSD, avec un nom finissant par `.mp3` ou `.wav`. Le module en donne la liste à la Web App quand elle la demande.

### Commandes

Le serveur les envoie dans `data.command`, avec leurs réglages dans `data.params`.

| Commande | Réglages | Effet |
| --- | --- | --- |
| `audio_list_request` | | Renvoie la liste des fichiers de la carte |
| `audio_play` | `filename`, et `delay` en millisecondes si besoin | Joue le fichier, tout de suite ou après le délai |
| `audio_pause` | | Met en pause |
| `audio_stop` | | Arrête |
| `audio_volume` | `level`, de 0 à 100 | Règle le volume |

Le module répond à chaque commande par un `command_response`, et envoie `audio_status_update` et `audio_volume_update` quand son état change.

Le README cite encore le réglage du volume à distance et la file de plusieurs pistes comme travail à faire. La commande de volume est présente dans le code de la version 0.0.0. La file d'attente ne l'est pas.

### Dans la Web App

Le module audio affiche une liste de lecture, des boutons Play, Pause et Stop, un réglage de volume et un indicateur d'état. Il n'y a pas de commande d'envoi : les fichiers se copient directement sur la carte SD. Pour l'ajouter à votre compte, voir [Ajouter et piloter des modules](/app/modules).

## Problèmes courants

### La lecture est hachée

Vérifiez que le bus I2S et le bus SPI ne partagent aucune broche. C'est la première cause citée par l'équipe.

### Un son ne se joue pas

Sans délai, le module répond au serveur par une erreur de lecture générique. Avec un délai, l'échec n'apparaît que sur la console série. Vérifiez le nom, son extension, et que le fichier est à la racine de la carte.

### La liste des pistes est vide

Le signal de vie du module dit si la carte est montée. Lisez la console série à 115 200 bauds au démarrage : le montage de la carte y est tracé.

Pour le reste, posez la question dans le forum Effets, dont le lien est en bas de cette page.

## Sources

- Dépôt `Module-Audio`, `src/main.cpp`, `include/env.h.example`, `partitions.csv`, CHANGELOG et README, version 0.0.0 : broches, formats, commandes, volume, organisation de la mémoire.
- Dépôt `MicroCoasterWebApp`, version 0.1.0 : les commandes de l'interface et les ID de module acceptés.
- Discord MicroCoaster, salon open-discussion, 6 septembre 2025 (repris dans le forum, section Effets) : le système son annoncé comme proche.
