---
title: Lift connecté
description: Le lift connecté en cours de développement : ce qu'il pilote, ses broches, ses réglages et les règles de sa spécification.
forum: propulsion
access: team
status: prototype
updated: 2026-12-27
---

Une version connectée du lift, pilotée depuis la Web App, est en cours de développement. Elle pilote le moteur de la chaîne, surveille la vitesse réelle et détecte l'arrivée au sommet.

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

### Règles écrites dans la spécification

- L'anti-retour est mécanique. Le firmware le surveille et ne le remplace jamais.
- Une perte de liaison pendant une montée ne coupe pas le moteur. La montée se termine, puis le module attend. Un train arrêté sur la pente redescendrait.

## Sources

- Dépôt `Lift-Hill`, `src/main.cpp` et README, version 0.1.0 : broches, états, réglages et règles du lift connecté.
