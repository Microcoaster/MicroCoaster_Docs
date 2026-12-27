---
title: Smoke Machine
description: Le module d'effet de fumée. Comment il est piloté, son câblage, la limite qui protège la résistance chauffante, ses commandes et ce qui manque encore.
forum: effets
status: spec
updated: 2026-12-27
---

:::note Spécification
Un prototype de fumée fonctionne, conçu pour les launch coasters. Le module décrit ici est à la version 0.1.0-alpha : sa spécification, son câblage et son protocole sont fixés, son firmware reste à écrire.
:::

## Fonctionnement

Un ESP32 commute une machine à fumée miniature à travers un MOSFET. La machine a sa propre résistance chauffante et son propre ventilateur, le module ne pilote donc qu'une seule ligne.

::diagram smoke

La logique a deux états.

| État | Signification |
| --- | --- |
| `READY` | En attente d'un ordre |
| `SMOKING` | Fume pendant la durée réglée, puis revient à `READY` |

Un cycle ne peut pas durer plus de 15 secondes. Cette limite est la seule protection gérée par le module, et elle compte : une résistance laissée sous tension par un ordre perdu ou une liaison coupée chaufferait sans limite. Le serveur peut demander moins, jamais plus.

Le module ne gère aucune autre temporisation. S'il faut une pause entre deux bouffées, c'est le serveur qui l'impose.

## Caractéristiques

| | |
| --- | --- |
| Version | 0.1.0-alpha, spécification seule |
| Ligne de commande | GPIO 18, vers la grille du MOSFET |
| Cycle le plus long | 15 000 ms, le réglage `HEATER_MAX_ON_MS` |
| Durée d'un cycle | Réglée en secondes, par commande |
| Console série | 115 200 bauds |

## Câblage et composants

| De | Vers |
| --- | --- |
| ESP32, GPIO 18 | Grille du MOSFET canal N |
| MOSFET, drain | Borne négative de la machine à fumée |
| Masse de l'ESP32, du MOSFET et de la machine | Reliées entre elles |

L'ESP32 ne fournit aucune puissance à la machine. Il la commute seulement.

:::warning Dimensionner le MOSFET
Le MOSFET doit être dimensionné pour le courant réel de la machine à fumée, et sa dissipation thermique vérifiée.
:::

## Compatibilité et variantes

Le prototype a été conçu pour les launch coasters, pour se déclencher au moment du lancement. Voir [Launch Track](/drive/launch-track).

Deux points empêchent le module de fonctionner avec la Web App telle qu'elle est aujourd'hui :

- ses messages n'ont pas la forme utilisée par les autres modules. La spécification utilise un champ `cmd`, alors que le serveur envoie un `type` et un `data.command`. Voir [Protocole](/firmware/protocol#commandes-de-chaque-module) ;
- à l'ajout d'un module à un compte, le serveur n'accepte que les ID finissant par `ST` ou `AP`.

## Utilisation

### Commandes

Sur la console série :

```
status          état actuel, temps restant, durée maximale
setdur 10       règle la durée d'un cycle, en secondes
smoke           déclenche un cycle si l'état est READY
```

En WebSocket, au format JSON :

```json
{ "cmd": "STATUS" }
{ "cmd": "SET_DURATION", "s": 10 }
{ "cmd": "SMOKE" }
```

Réponses :

```json
{ "ok": true, "state": "READY",   "duration_s": 10 }
{ "ok": true, "state": "SMOKING", "remaining_ms": 9800 }
```

### Dans la Web App

La Web App 0.1.0 ne contient que des libellés pour une machine à fumée (Heater Ready, Duration, Smoke) et un type Smoke Machine reconnu par le suffixe d'ID `SM`. Aucune commande n'est affichée, et les [timelines](/app/timelines) n'ont aucune action de fumée.

### Compiler le firmware

Le dépôt ne se compile pas encore : il n'a ni `platformio.ini` ni code source. Il contient la documentation, le changelog, la licence et `include/config.h`. Son README annonce PlatformIO pour le futur firmware : voir [Compilation et téléversement](/firmware/flashing).

## Problèmes courants

Aucun firmware ne tourne encore, donc aucune panne n'a été signalée. La spécification répond d'avance à deux risques.

| Risque | Réponse de la spécification |
| --- | --- |
| Un ordre se perd ou la liaison tombe pendant la chauffe | La résistance est coupée au bout de 15 s au plus, par le module seul |
| Le MOSFET chauffe | Le dimensionner pour le courant réel de la machine et vérifier sa dissipation |

## Sources

- Dépôt `Smoke-Machine`, README, `docs/schemas/cablage.png` et `include/config.h`, version 0.1.0-alpha : câblage, états, limite, commandes.
- Dépôt `MicroCoasterWebApp`, version 0.1.0 : les libellés, les types de module et les ID de module acceptés.
- Discord MicroCoaster, salon open-discussion, 6 septembre 2025 (repris dans le forum, section Effets) : le prototype de fumée qui fonctionne, fait pour les launch coasters.
