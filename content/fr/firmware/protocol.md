---
title: Protocole entre les modules et la Web App
nav: Protocole
description: Pour les développeurs. Comment un module se connecte au serveur, s'identifie, reçoit des commandes, transmet son état, et quand le serveur le déconnecte.
forum: firmware
updated: 2026-12-27
---

Cette page décrit la liaison telle qu'elle est écrite dans la Web App 0.1.0 et dans les firmwares du Switch Track 2.0.0 et du module audio 0.0.0.

## Deux canaux

Le serveur parle à deux types de clients et utilise un canal pour chacun.

| Liaison | Technologie | Pourquoi |
| --- | --- | --- |
| Serveur vers navigateurs | Socket.io | Reconnexion automatique, repli quand le réseau est mauvais, une salle par utilisateur |
| Serveur vers modules | WebSocket brut | Aucune couche en plus. Un microcontrôleur n'a ni la mémoire ni le besoin d'en avoir plus |

Les modules se connectent au chemin `/esp32` du serveur. Chaque message est un objet JSON avec un champ `type`.

## Qui décide

Le serveur est la seule autorité. Un module ne décide jamais de bouger par lui-même : il exécute un ordre du serveur, qui seul connaît l'état complet du circuit. Les deux exceptions sont des règles de sécurité, listées sur la page [Modules](/modules/overview#un-meme-principe-pour-tous).

## L'échange, étape par étape

::diagram protocol

## Identification

Un module s'identifie dès l'ouverture de la connexion.

```json
{
  "type": "module_identify",
  "moduleId": "MC-0001-ST",
  "password": "<secret du module>",
  "moduleType": "switch-track",
  "uptime": 12345,
  "position": "left"
}
```

| Champ | Signification |
| --- | --- |
| `moduleId` | L'ID du module, de la forme `MC-0001-ST` |
| `password` | Le secret du module, vérifié auprès des modules connus du serveur |
| `moduleType` | `switch-track` pour l'aiguillage, `audio-player` dans le code du module audio |
| `uptime` | Temps écoulé depuis le démarrage, en millisecondes |
| `position` | État propre au type, ici la position de l'aiguillage |

Le serveur répond :

```json
{
  "type": "connected",
  "status": "authenticated",
  "initialState": { "uptime": 12345, "position": "left" }
}
```

Chaque message suivant du module porte de nouveau son `moduleId` et son `password`. Si l'ID d'un message n'est pas celui qui a été authentifié, le serveur ferme la liaison.

Si le même module se connecte une seconde fois, le serveur ferme l'ancienne connexion et garde la nouvelle.

## Commandes

Le serveur envoie une commande.

```json
{
  "type": "command",
  "data": { "command": "switch_left" },
  "timestamp": "2026-12-27T10:00:00.000Z"
}
```

Le module répond par un `command_response` qui reprend la commande et donne un `status` : `success`, `error` ou `unknown_command`. Le Switch Track ajoute sa `position`, le module audio ajoute un `message`.

## Commandes de chaque module

| Module | Commandes | Fiche |
| --- | --- | --- |
| Switch Track 2.0.0 | `switch_left`, `switch_right`, `get_position` | [Switch Track](/modules/switch-track#commandes) |
| Module audio 0.0.0 | `audio_list_request`, `audio_play`, `audio_pause`, `audio_stop`, `audio_volume` | [Audio Module](/modules/audio-module#commandes) |
| Lift 0.1.0 | Pas encore définies | [Lift](/drive/lift-hill#lift-connecte) |
| Launch Track 0.1.0 | Pas encore définies | [Launch Track](/drive/launch-track) |
| Smoke Machine 0.1.0-alpha | `STATUS`, `SET_DURATION`, `SMOKE`, dans une autre forme de message | [Smoke Machine](/modules/smoke-machine#commandes) |

:::warning Le module de fumée ne suit pas encore cette page
Sa spécification place l'ordre dans un champ `cmd` et répond avec `ok` et `state`. Elle n'a ni `type`, ni `data.command`, ni `command_response`. L'un des deux devra changer avant qu'il puisse parler au serveur.
:::

## Messages du module

| Type | Quand | Contenu |
| --- | --- | --- |
| `module_identify` | À la connexion | ID, secret, type, durée de marche, état |
| `command_response` | Après chaque commande | Commande, statut, et position ou message |
| `telemetry` | Toutes les 10 s | Durée de marche, état, `status: "operational"` |
| `heartbeat` | Toutes les 30 s sur l'aiguillage, toutes les 60 s sur le module audio | Durée de marche, état, signal Wi-Fi, mémoire libre |
| `pong` | En réponse à un `ping` | L'horodatage du ping |
| `audio_list_response` | Sur demande, module audio | Les fichiers de la carte |
| `audio_status_update`, `audio_volume_update` | Quand l'état change, module audio | Lecture, pause, arrêt, fichier en cours, volume |

Le firmware sait aussi lire un message `error` du serveur. Aucun message de ce type n'a été trouvé dans le code du serveur lu pour cette page.

## Délais et déconnexions

| Règle | Valeur | Où |
| --- | --- | --- |
| Temps accordé pour s'identifier | 10 s | Serveur |
| `ping` applicatif | Toutes les 6 s | Serveur |
| Temps accordé pour répondre `pong` | 2 s | Serveur |
| Silence toléré sur la liaison TCP | 15 s | Serveur |
| Ping WebSocket du serveur | Toutes les 30 s | Serveur |
| Reconnexion après une coupure | Toutes les 5 s sur l'aiguillage, toutes les 3 s sur le module audio | Firmware |

| Le serveur ferme la liaison avec | Cause |
| --- | --- |
| `Identification timeout` | Pas de `module_identify` dans les 10 s |
| `Missing credentials` | Pas d'ID ou pas de secret |
| `Authentication failed` | ID inconnu ou mauvais secret |
| `Not authenticated` | Un message envoyé avant l'identification |
| `Module ID mismatch` | Un message portant un autre ID que celui authentifié |
| `Invalid JSON` | Un message qui n'est pas du JSON valide |
| `New session` | Le même module s'est connecté de nouveau |

:::todo Ping et firmware du Switch Track
Le firmware du dépôt Switch Track ne répond pas au `ping` applicatif, alors que la copie gardée dans le dépôt de la Web App et le firmware audio le font. L'équipe doit confirmer quelle copie fait référence, et si un vrai aiguillage reste en ligne.
:::

## Chiffrement

Le réglage `SERVER_USE_SSL` choisit entre `ws` et `wss`.

- Sur un réseau local de développement, `ws` sur le port 3000 suffit.
- En production, ou dès que le serveur est joignable depuis l'extérieur de votre réseau domestique, utilisez `wss` sur le port 443. Sans chiffrement, le secret du module circule en clair dans chaque message.

## Votre propre intégration

L'équipe a dit que vous pouvez écrire votre propre interface ou votre propre firmware à côté du système MicroCoaster, et que les cartes donneront accès aux entrées, aux sorties et au port série de l'ESP32.

Pour tester sans matériel, le dépôt de la Web App contient un simulateur d'aiguillage, `sim/sim-switch-track.cjs`. Il suit tout l'échange ci-dessus, ping compris.

## Faire tourner le serveur vous-même

Pour le développement, la Web App peut tourner sur votre machine. Elle demande Node.js et MySQL.

```bash
git clone https://github.com/Microcoaster/MicroCoasterWebApp.git
cd MicroCoasterWebApp
npm install
cp .env.example .env
```

Renseignez `.env`, créez la base de données avec les fichiers SQL du dossier `sql/`, puis :

```bash
npm start
```

Lisez d'abord le fichier `LICENCE` du dépôt : la Web App est publiée en source lisible sous licence propriétaire.

## Problèmes courants

| Sur la console série ou dans la Web App | Cause | Que faire |
| --- | --- | --- |
| La liaison se ferme environ 10 s après son ouverture | Le module ne s'est jamais identifié | Vérifiez que `module_identify` part dès l'ouverture du WebSocket |
| `Authentication failed` | ID inconnu ou mauvais secret | Vérifiez `MC_MODULE_ID` et `MC_MODULE_PASSWORD` dans `include/env.h` |
| Le module passe en ligne puis hors ligne en boucle | Il ne répond pas au `ping` dans les 2 s | Répondez à chaque `ping` par un `pong` portant le même horodatage |
| Les ordres sont refusés par le module | Le module n'a pas encore reçu `connected` | Attendez l'identification, puis renvoyez l'ordre |
| Rien ne se connecte | Mauvaise adresse, mauvais port, ou `ws` au lieu de `wss` | Vérifiez `server_host`, `server_port` et `SERVER_USE_SSL` |

## Sources

- Dépôt `MicroCoasterWebApp`, version 0.1.0, `websocket/esp-server.js` : identification, contrôles, ping, délais, causes de fermeture. `sim/sim-switch-track.cjs` : le simulateur.
- Dépôt `Switch-Track`, `src/main.cpp`, version 2.0.0 : messages, intervalles, réglage du chiffrement.
- Dépôt `Module-Audio`, `src/main.cpp`, version 0.0.0 : messages et commandes audio.
- Dépôt `Smoke-Machine`, README, version 0.1.0-alpha : sa propre forme de message.
- Forum MicroCoaster, novembre 2025 : le droit d'écrire votre propre intégration.
