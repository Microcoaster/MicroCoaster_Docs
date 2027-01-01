---
title: Lift V2
description: Le Lift V2, le lift connecté en cours de développement : ce qu'il pilote, ses broches, ses réglages et ses règles.
forum: propulsion
access: team
status: prototype
updated: 2026-12-31
---

Le Lift V2 est la version connectée du lift, construite autour de sa propre carte électronique (PCB) et pilotée depuis la Web App. Il est en cours de développement. Le [Lift V1](/drive/lift-hill) est celui déjà sorti avec la Legacy Series. Elle pilote le moteur de la chaîne. La vitesse et la durée de la montée se règlent : sur 20 secondes, la chaîne tourne pendant 20 secondes, puis s'arrête.

Le module ne sait pas quand le train arrive en haut : c'est la durée qui compte. Le squelette de firmware ci-dessous prévoit encore un capteur de crête. Il reste à l'aligner sur ce principe. Un capteur en bas, pour détecter l'arrivée du train, est à l'étude.

::diagram lift

### Broches du squelette

| Fonction | Broche ESP32 |
| --- | --- |
| PWM du moteur, vitesse de chaîne | GPIO 25 |
| Sens du moteur | GPIO 26 |
| Activation du moteur | GPIO 27 |
| Capteur Hall, une impulsion par tour d'arbre | GPIO 34 |
| Capteur bas, train au pied | GPIO 35 |
| Capteur de crête, train au sommet | GPIO 32 |
| LED marche | GPIO 2 |
| LED défaut | GPIO 4 |

### Réglages du squelette

| Réglage | Valeur | Rôle |
| --- | --- | --- |
| `LIFT_SPEED_PERCENT` | 60 | Vitesse de montée. Trop basse, la chaîne patine sous la charge |
| `RAMP_MS` | 500 | Durée des rampes de départ et d'arrêt. Un départ sec fait claquer la chaîne |
| `STALL_TIMEOUT_MS` | 800 | Silence du capteur Hall toléré avant de déclarer un blocage |
| `LIFT_TIMEOUT_MS` | 20 000 | Montée la plus longue avant un défaut |

### Règles

- L'anti-retour est mécanique. Le firmware le surveille et ne le remplace jamais.
- Une perte de liaison pendant une montée ne coupe pas le moteur. La montée se termine, puis le module attend. Un train arrêté sur la pente redescendrait.
