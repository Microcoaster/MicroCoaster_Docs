---
title: Switch Track
description: L'aiguillage motorisé de MicroCoaster. Comment il bouge, comment la version de développement est câblée, les commandes qu'il comprend et ses limites connues.
forum: switch-track
status: paused
photo: switch
updated: 2026-12-27
---

:::note En pause
Le projet Switch Track est en pause depuis février 2026. Les modèles sont prêts, et l'équipe a dit qu'elle y reviendrait. Il n'est pas en vente.
:::

## Fonctionnement

Un vérin électrique déplace un tronçon de voie mobile vers la gauche ou vers la droite. Sur les vues 3D du module, une table porte un tronçon droit et un tronçon courbe côte à côte, et le vérin la fait glisser sous la voie fixe. Deux LED indiquent la position. L'ordre vient de la [Web App](/app/modules), par le serveur.

Le module ne décide de rien. Seul le serveur sait si la voie est libre en aval et si l'aiguillage peut bouger.

::diagram switch

Ce que fait le firmware quand un ordre arrive :

1. Il met les deux entrées du pilote de moteur à 0 et attend 10 ms, pour que le sens ne s'inverse jamais sous courant.
2. Il met une entrée à 1. Le pilote alimente le vérin dans ce sens.
3. Il attend 1,1 s, puis remet les deux entrées à 0. Le vérin reste libre, sans courant.
4. Il allume la LED de la nouvelle position et répond au serveur.

La position est envoyée au serveur à la connexion du module, avec chaque réponse et avec chaque signal de vie.

:::warning La position n'est pas mesurée
Le firmware n'a aucun capteur de position. Une fois les 1,1 s passées, il annonce la position demandée, que le tronçon ait bougé ou non. Le README du dépôt dit que le module vérifie que la position est atteinte. Le code de la version 2.0.0 ne le fait pas. Si la voie est bloquée, la Web App affiche une position que le circuit n'a pas.
:::

## Caractéristiques

| | |
| --- | --- |
| Firmware | 2.0.0, compilé pour une carte de développement ESP32 (`esp32dev`) |
| Pilote de moteur | DRV8871, un pont en H avec limitation de courant et protection thermique |
| Durée de marche du vérin | 1,1 s par mouvement, fixée dans le firmware |
| Temps mort autour d'un changement de sens | 10 ms |
| Positions | `left` et `right` |
| Liaison | Wi-Fi, puis un WebSocket vers le serveur |
| Console série | 115 200 bauds |
| ID de module | De la forme `MC-0001-ST` |

## Câblage et composants

| Fonction | Broche ESP32 | Niveau |
| --- | --- | --- |
| Entrée IN1 du pilote | GPIO 21 | 1 déplace vers la droite |
| Entrée IN2 du pilote | GPIO 22 | 1 déplace vers la gauche |
| LED gauche | GPIO 2 | 1 l'allume |
| LED droite | GPIO 4 | 1 l'allume |
| Bouton de la configuration Wi-Fi | GPIO 0 | Voir [Configuration Wi-Fi](/firmware/wifi-setup#changer-de-reseau) |

Le DRV8871 inverse la polarité aux bornes du vérin pour le déplacer dans un sens ou dans l'autre. Avec les deux entrées à 0, il laisse le vérin en roue libre. Sa limitation de courant et sa protection thermique évitent d'abîmer le vérin si la voie est bloquée.

Le README appelle la position gauche la voie déviée et la position droite la voie directe.

Quand la liaison avec le serveur tombe, les deux LED s'éteignent.

## Compatibilité et variantes

Quatre choses portent le nom Switch Track. Elles n'ont pas les mêmes broches. Deux firmwares différents portent le numéro 2.0.0 : celui du dépôt `Switch-Track`, que cette page décrit, et une copie gardée dans le dépôt de la Web App, `esp/switch-track.cpp`.

| | Version de développement | Copie du dépôt de la Web App | [Carte Switch Track v1.0](/modules/switch-track-board) | Banc de test à LED |
| --- | --- | --- | --- | --- |
| État | Firmware 2.0.0 écrit | Porte aussi le numéro 2.0.0 | Conçue, non fabriquée | Firmware écrit |
| Pilote | DRV8871 | DRV8871 | DRV8876 | Aucun |
| Broches du pilote | GPIO 21 et 22 | GPIO 26 et 27 | IO25 et IO26 | Aucune |
| LED de position | GPIO 2 et 4, allumées à 1 | Aucune | IO13 et IO33, allumées à 0 | GPIO 2 et 4 |
| Fin de course | Durée fixe de 1,1 s | Durée fixe de 2 s, pas de mouvement si la position est déjà la bonne | Prévue d'après le courant mesuré | Aucune |
| Détecteurs de train | Aucun | Aucun | Deux entrées | Aucun |
| `ping` du serveur | Sans réponse | Répond | Pas de firmware final | Sans réponse |

La Web App 0.1.0 envoie un `ping` toutes les 6 s et ferme la liaison quand aucun `pong` n'arrive dans les 2 s. Le firmware du dépôt `Switch-Track` et le banc de test à LED n'y répondent pas : tels quels, le serveur les déconnecte quelques secondes après chaque identification. Voir [Protocole](/firmware/protocol).

Le firmware 2.0.0 ne peut pas tourner tel quel sur la carte v1.0 : sur cette carte, GPIO 2 autorise la charge des accus.

Une voie de transfert, qui fait glisser tout un tronçon sur le côté, a été proposée par un membre de la communauté en août 2025. Un membre de l'équipe a répondu que ce serait simple. C'est une idée, pas un projet.

## Utilisation

### Commandes

| Commande | Aussi acceptées | Effet |
| --- | --- | --- |
| `switch_left` | `left`, `switch_to_A` | Actionne le vérin vers la gauche pendant 1,1 s |
| `switch_right` | `right`, `switch_to_B` | Actionne le vérin vers la droite pendant 1,1 s |
| `get_position` | | Donne la position sans bouger |

Le module répond à chaque commande.

```json
{
  "type": "command_response",
  "moduleId": "MC-0001-ST",
  "password": "<secret du module>",
  "command": "switch_left",
  "status": "success",
  "position": "left"
}
```

Un ordre que le module ne connaît pas reçoit le statut `unknown_command`. L'échange complet est sur la page [Protocole](/firmware/protocol).

### Dans la Web App

L'aiguillage apparaît avec une commande **Transfer Mode** (mode de transfert) et deux voyants, **Switch Left** (aiguillage à gauche) et **Switch Right** (aiguillage à droite), qui indiquent sa position. Il peut être placé dans une [timeline](/app/timelines). Pour l'ajouter à votre compte, voir [Ajouter et piloter des modules](/app/modules).

### Tester sans la mécanique

Un banc de test existe : le même firmware sans la partie moteur, où les deux LED remplacent le vérin. Il demande un ESP32 DevKit, une plaque d'essai, deux LED et une résistance de limitation par LED, sur GPIO 2 et GPIO 4.

Il sert à vérifier toute la chaîne entre la Web App et un module avant de câbler un vérin. Si les LED changent au bon moment, le problème ne vient pas du réseau. Comme le firmware du Switch Track, il ne répond pas au `ping` de la Web App 0.1.0.

Le dépôt de la Web App contient aussi un simulateur, `sim/sim-switch-track.cjs`, qui imite un aiguillage sans aucun matériel. Ses réponses et ses intervalles diffèrent du firmware : voir [Protocole](/firmware/protocol#votre-propre-integration).

## Problèmes courants

### La Web App affiche une position que l'aiguillage n'a pas

La position est supposée, pas mesurée. Dégagez la voie, puis renvoyez l'ordre : le firmware actionne le vérin 1,1 s à chaque ordre, même vers la position qu'il croit avoir.

### Les deux LED sont éteintes

Le module a perdu sa liaison avec le serveur. Vérifiez le Wi-Fi et l'adresse du serveur, puis lisez la console série à 115 200 bauds.

### Un ordre reste sans effet

Le firmware refuse les ordres tant que le serveur n'a pas accepté son identification. Sur la console, la ligne indique que le module n'est pas authentifié. Vérifiez l'ID et le secret du module dans `include/env.h`.

Pour le reste, posez la question dans le forum Switch Track, dont le lien est en bas de cette page.

## Sources

- Dépôt `Switch-Track`, `src/main.cpp`, `platformio.ini` et README, version 2.0.0 : broches, durées, commandes, réponses.
- Dépôt `ESP-32-led`, README : le banc de test.
- Dépôt `MicroCoasterWebApp`, version 0.1.0 : `websocket/esp-server.js` pour le ping, `esp/switch-track.cpp` et `sim/sim-switch-track.cjs`.
- Manuel technique de la carte Switch Track v1.0, référence MC-ST-MAN-001 révision A : la colonne de la carte.
- Forum MicroCoaster, section Switch Track : la pause du projet, annoncée en février 2026.
- Discord MicroCoaster, salon open-discussion, 2 août 2025 : l'idée de voie de transfert.
