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

:::todo Matériel de la machine à fumée
Le modèle de la machine à fumée, sa tension, son courant, le liquide qu'elle utilise, la référence du MOSFET et les dimensions du module ne sont pas publiés.
:::

## Câblage et composants

| De | Vers |
| --- | --- |
| ESP32, GPIO 18 | Grille du MOSFET canal N |
| MOSFET, drain | Borne négative de la machine à fumée |
| MOSFET, source | Masse |
| Machine à fumée, borne positive | Sa propre alimentation |
| Masse de l'ESP32, du MOSFET et de l'alimentation de la machine | Reliées entre elles |

L'ESP32 ne fournit aucune puissance à la machine. Il la commute seulement.

:::warning Dimensionner le MOSFET
Le MOSFET doit être dimensionné pour le courant réel de la machine à fumée, et sa dissipation thermique vérifiée.
:::

## Compatibilité et variantes

Le prototype a été conçu pour les launch coasters, pour se déclencher au moment du lancement. Voir [Launch Track](/drive/launch-track).

Deux points empêchent le module de fonctionner avec la Web App telle qu'elle est aujourd'hui :

- ses messages n'ont pas la forme utilisée par les autres modules. La spécification utilise un champ `cmd`, alors que le serveur envoie un `type` et un `data.command`. Voir [Protocole](/firmware/protocol#commandes-de-chaque-module) ;
- le formulaire qui ajoute un module à un compte n'accepte que les ID finissant par `ST` ou `AP`.

:::todo Module de fumée et Web App
Quel côté changera, la spécification du module ou le serveur, n'est pas décidé dans les fichiers lus.
:::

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

L'interface a déjà les commandes d'une machine à fumée : un indicateur Heater Ready, un réglage de durée et un bouton Smoke. Une étape de fumée peut être placée dans une [timeline](/app/timelines), par exemple au moment d'un lancement.

### Compiler le firmware

Le dépôt se compile avec PlatformIO comme les autres modules : voir [Compilation et téléversement](/firmware/flashing). Il ne contient aujourd'hui que le fichier de réglages.

## Problèmes courants

Aucun firmware ne tourne encore, donc aucune panne n'a été signalée. La spécification répond d'avance à deux risques.

| Risque | Réponse de la spécification |
| --- | --- |
| Un ordre se perd ou la liaison tombe pendant la chauffe | La résistance est coupée au bout de 15 s au plus, par le module seul |
| Le MOSFET chauffe | Le dimensionner pour le courant réel de la machine et vérifier sa dissipation |

:::todo Conseils de sécurité pour la fumée
Aération, liquide, distance avec la voie et les trains : aucun conseil de sécurité d'utilisation n'a été publié.
:::

## Sources

- Dépôt `Smoke-Machine`, README et `include/config.h`, version 0.1.0-alpha : câblage, états, limite, commandes.
- Dépôt `MicroCoasterWebApp`, version 0.1.0 : les commandes de l'interface et les ID de module acceptés.
- Forum MicroCoaster, section Effets, septembre 2025 : le prototype de fumée qui fonctionne, fait pour les launch coasters.
