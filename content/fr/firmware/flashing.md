---
title: Compiler et téléverser le firmware
nav: Compilation et téléversement
description: Pour les développeurs. Comment compiler le firmware d'un module avec PlatformIO, régler son identité et son serveur, le téléverser sur un ESP32 et lire la console série.
forum: firmware
updated: 2026-12-27
---

Cette page s'adresse à l'équipe, qui maintient le firmware des modules, et à ceux qui écrivent le leur. Pour utiliser un module, vous n'avez besoin de rien de tout cela.

:::note Licence
Le firmware des modules est publié en code source consultable, sous licence propriétaire. Le fichier `LICENCE` de chaque dépôt permet au public de consulter et d'étudier le code et de signaler des bugs. Il interdit de le copier, de le modifier et de le réutiliser dans d'autres projets. Vous pouvez faire tourner votre propre firmware sur l'ESP32 d'un module.
:::

## Dépôts

Chaque module a son propre dépôt dans l'[organisation MicroCoaster sur GitHub](https://github.com/Microcoaster).

| Dépôt | Contenu |
| --- | --- |
| `MicroCoaster_WifiManager` | La base commune : page de configuration Wi-Fi, réseau enregistré, reconnexion, bouton de secours |
| `Switch-Track` | L'[aiguillage](/modules/switch-track), version 2.0.0 |
| `ESP-32-led` | Banc de test de l'aiguillage, avec deux LED à la place du vérin |
| `Launch-Track` | Le [launch](/drive/launch-track). Squelette 0.1.0 |
| `Lift-Hill` | Le [lift connecté](/drive/smart-lift-hill). Squelette 0.1.0 |
| `Module-Audio` | Le [lecteur audio](/modules/audio-module), version 0.0.0 |
| `Smoke-Machine` | La [machine à fumée](/modules/smoke-machine). Spécification seulement |
| `MicroCoasterWebApp` | La Web App |

Chaque module part du WiFi Manager et ajoute sa propre logique par-dessus.

## Ce qu'il vous faut

- Une carte ESP32 et un câble USB qui transporte les données.
- [Visual Studio Code](https://code.visualstudio.com/) avec l'extension [PlatformIO](https://platformio.org/).

## Configurer

Copiez `include/env.h.example` vers `include/env.h` et remplissez-le : les identifiants de repli du point d'accès de configuration, l'identité du module et son secret.

Ce fichier n'est pas dans git. Sans lui, le firmware ne compile pas, et c'est voulu : un réglage oublié se voit à la compilation et non sur le circuit.

| Réglage de `env.h` | Rôle |
| --- | --- |
| `ESP_WIFI_SSID` | Nom du point d'accès de configuration, `WifiManager-MicroCoaster` dans l'exemple |
| `ESP_WIFI_PASSWORD` | Clé du point d'accès de configuration, 8 caractères au moins |
| `MC_MODULE_ID` | ID du module, `MC-0001-ST` dans l'exemple |
| `MC_MODULE_PASSWORD` | Secret du module, vérifié par le serveur |

Le nom et la clé de votre réseau domestique ne passent jamais par le code. Ils se saisissent dans la [page de configuration](/firmware/wifi-setup).

L'adresse du serveur se règle en haut de `src/main.cpp`.

| Réglage de `main.cpp` | Développement | Production |
| --- | --- | --- |
| `SERVER_USE_SSL` | `false`, `ws` simple | `true`, `wss` chiffré |
| `server_host` | L'adresse de votre machine sur le réseau local | `app.microcoaster.com` |
| `server_port` | 3000 | 443 |
| `websocket_path` | `/esp32` | `/esp32` |

## Compiler et téléverser

```bash
pio run                  # compiler
pio run -t upload        # téléverser le firmware
pio run -t uploadfs      # téléverser la page de configuration dans LittleFS
pio device monitor       # console série, 115200 bauds
```

La page de configuration est faite de fichiers statiques dans `data/`. Ils vont dans le système de fichiers LittleFS avec `uploadfs`, séparément du firmware. Modifier une page n'oblige pas à recompiler.

Une carte vierge a besoin des deux téléversements.

## Bibliothèques

| Bibliothèque | Rôle |
| --- | --- |
| AyresWiFiManager | Page de configuration, enregistrement, reconnexion. Tirée de son dépôt git `https://github.com/ayresnet/AyresWiFiManager.git`, sans version épinglée, et non du registre PlatformIO |
| `links2004/WebSockets` | Liaison avec le serveur |
| `bblanchon/ArduinoJson` | Les messages échangés |
| `esphome/ESP32-audioI2S` | Décodage et sortie audio, module audio seulement |

## Lire la console

La console série à 115 200 bauds trace chaque étape : connexion Wi-Fi, ouverture du WebSocket, authentification, puis chaque commande reçue. C'est le premier endroit à regarder quand quelque chose ne va pas.

## Tester sans matériel

Le dépôt de la Web App contient un dossier `sim/` avec un simulateur qui imite un Switch Track. Ses réponses et ses intervalles diffèrent du firmware sur plusieurs points, listés sur la page [Protocole](/firmware/protocol#votre-propre-integration). Vous pouvez développer et tester la liaison sans rien câbler. Le [banc de test à LED](/modules/switch-track#tester-sans-la-mecanique) utilise un vrai ESP32, mais tel quel il ne répond pas au `ping` de la Web App 0.1.0, qui le déconnecte quelques secondes après chaque identification.

## La carte Switch Track

La carte Switch Track v1.0 a ses propres contraintes, en particulier pour la charge. Lisez [sa page](/modules/switch-track-board#broches-de-l-esp32) avant d'écrire un firmware pour elle.

## Problèmes courants

- **La compilation s'arrête sur un fichier manquant.** `include/env.h` n'existe pas. Copiez-le depuis `env.h.example`.
- **Le module démarre mais n'affiche aucune page de configuration.** Les pages n'ont pas été envoyées. Lancez `pio run -t uploadfs`.
- **L'ordinateur ne voit pas la carte.** Utilisez un câble USB qui transporte les données. Sur la carte Switch Track, l'interrupteur général doit aussi être sur ON.
- **Le module se connecte au Wi-Fi mais pas au serveur.** Voir [Protocole](/firmware/protocol#problemes-courants).

## Sources

- README et `platformio.ini` des dépôts `MicroCoaster_WifiManager` 2.0.0, `Switch-Track` 2.0.0, `ESP-32-led`, `Launch-Track` 0.1.0, `Lift-Hill` 0.1.0 et `Module-Audio` 0.0.0 : commandes, bibliothèques, licence. `Smoke-Machine` 0.1.0-alpha n'a pas de `platformio.ini` : son README et sa licence seulement.
- Dépôt `Switch-Track`, `include/env.h.example` et `src/main.cpp` : les réglages des deux tableaux.
- Dépôt `MicroCoasterWebApp`, version 0.1.0 : le dossier `sim/`, et `websocket/esp-server.js` pour le ping.
- Manuel technique de la carte Switch Track v1.0 : la programmation demande l'interrupteur sur ON.
