---
title: Launch Track
description: Le module de launch de MicroCoaster, entraîné par une courroie crantée. Son fonctionnement, les broches et réglages de son squelette de firmware, son profil de vitesse prévu et où en est le projet.
forum: propulsion
status: prototype
access: team
photo: t-launch
updated: 2026-12-27
---

:::note Prototype
Le Launch Track n'est pas en vente et n'a pas de date de sortie. Un premier prototype fonctionne. Son firmware est un squelette à la version 0.1.0 : le comportement est écrit, le code qui fait le travail ne l'est pas.
:::

## Fonctionnement

Un launch accélère le train sur une courte longueur de voie, au lieu de le hisser en haut d'un lift. Un moteur entraîne une poulie, la poulie fait tourner une courroie crantée, et un taquet fixé à la courroie accroche le train, l'emmène en accélérant, puis le lâche.

::diagram launch

Tout repose sur une question : le taquet est-il là où le module le croit, et emmène-t-il vraiment le train ? Un codeur sur l'arbre de la poulie répond aux deux. Il donne la vitesse de la courroie, ce qui permet au module de suivre la rampe d'accélération, et la position du taquet, ce qui permet de le ramener au repos après chaque lancement.

Trois règles sont écrites dans la spécification :

- aucun lancement n'est décidé par le module. Il exécute un ordre du serveur, qui seul sait si la voie est libre en aval ;
- le taquet doit être au repos avant d'accepter un train. Sinon il accroche au mauvais endroit, ou pas du tout ;
- un écart durable entre la vitesse demandée et la vitesse mesurée signifie que le taquet glisse. Tout est coupé, car insister use la courroie et finit par abîmer la pièce d'accroche sous le train.

## Caractéristiques

| | |
| --- | --- |
| Entraînement | Courroie crantée, choisie pour une accélération douce |
| Sens | Les deux |
| Swing launch | Prévu : le train fait des allers-retours pour gagner de la vitesse |
| Longueurs | 500 mm, 1000 mm et 2500 mm ont été évoquées |
| Bruit | Légèrement bruyant. L'équipe dit que la conception actuelle ne laisse presque aucune place à l'amortissement |
| Firmware | Squelette 0.1.0, sur un ESP32 |

### Réglages du squelette

| Réglage | Valeur | Rôle |
| --- | --- | --- |
| `LAUNCH_SPEED_PERCENT` | 85 | Vitesse en fin de rampe |
| `RAMP_UP_MS` | 700 | Caractère du lancement : court et brutal, ou long et progressif |
| `RAMP_DOWN_MS` | 900 | Ralentissement de la courroie après le lâcher |
| `RETURN_SPEED_PERCENT` | 30 | Vitesse du taquet sur le retour au repos |
| `SLIP_TOLERANCE_PERCENT` | 15 | Écart toléré avant de déclarer un glissement |
| `LAUNCH_TIMEOUT_MS` | 4000 | Une sortie jamais vue devient un défaut |
| `RETURN_TIMEOUT_MS` | 6000 | Une position de repos jamais trouvée devient un défaut |

::diagram launch-profile

:::todo Caractéristiques du Launch Track
Le moteur, son pilote, l'alimentation, la vitesse maximale du train, les dimensions, le prix et la date de sortie ne sont pas publiés.
:::

## Câblage et composants

Broches du squelette de firmware. Le matériel n'est pas définitif.

| Fonction | Broche ESP32 |
| --- | --- |
| PWM du moteur, vitesse de la courroie | GPIO 25 |
| Sens du moteur | GPIO 26 |
| Activation du moteur | GPIO 27 |
| Voie A du codeur, vitesse et position | GPIO 34 |
| Voie B du codeur, sens de rotation | GPIO 35 |
| Capteur de repos du taquet | GPIO 32 |
| Capteur de présence du train | GPIO 33 |
| Capteur de sortie | GPIO 36 |
| LED prêt, allumée dans l'état `LOADED` | GPIO 2 |
| LED défaut | GPIO 4 |

## Compatibilité et variantes

Le Launch Track a été annoncé comme un module pour la Legacy Series. Il donne son énergie au train à la place du [lift](/drive/lift-hill), ou le long du circuit.

Le [prototype de fumée](/modules/smoke-machine) a été conçu pour se déclencher au moment d'un lancement.

:::todo Kits compatibles avec le launch
Les kits auxquels le launch s'adapte, et la façon dont il se raccorde à la voie, n'ont pas été publiés.
:::

## Utilisation

Le launch fait partie des modules que la [Web App](/app/modules) affiche déjà : un bouton Launch, un sens, une vitesse et une durée. Il peut être placé dans une [timeline](/app/timelines), par exemple pour partir quelques secondes après la station.

Le squelette de firmware ne définit pas encore ses commandes, ces réglages ne font donc rien aujourd'hui.

## Problèmes courants

Aucun launch n'est entre les mains de propriétaires, donc aucune panne n'a été signalée. La spécification nomme les défauts qu'elle détectera.

| Défaut | Ce que fera le module |
| --- | --- |
| La courroie glisse de plus de 15 % de façon durable | Tout couper et passer en `FAULT` |
| Le capteur de sortie ne voit aucun train dans les 4 s | Passer en `FAULT` |
| Le taquet ne retrouve pas son repos dans les 6 s | Passer en `FAULT` |
| Le lancement manque de mordant, ou le taquet glisse | Allonger `RAMP_UP_MS`. C'est le premier réglage à revoir |

## Sources

- Dépôt `Launch-Track`, `src/main.cpp` et README, version 0.1.0 : principe, broches, états, réglages, règles.
- Forum MicroCoaster, section Propulsion : la courroie crantée, les deux sens et le bruit, septembre 2025 ; le swing launch et le premier prototype, octobre 2025.
- Dépôt `MicroCoasterWebApp`, version 0.1.0 : les commandes de l'interface.
