---
title: Batteries et alimentation
description: Quel accu prend le lift, la capacité conseillée par l'équipe, l'alimentation par USB-C, ce qu'il faut aux modules, et les précautions de base avec les accus lithium.
forum: propulsion
updated: 2026-12-27
---

## Fonctionnement

Deux choses ont besoin de courant sur un circuit : le bloc du lift du kit, et les modules connectés. Ils ne prennent pas les mêmes accus et ne suivent pas les mêmes règles.

## Caractéristiques

### Le bloc du lift

| | |
| --- | --- |
| Accu | Un accu lithium 18650, 3,7 V |
| Capacité | 3000 à 3500 mAh est l'idéal. L'équipe utilise 3300 mAh |
| Alternative | Un câble USB-C, sans aucun accu |
| Fourni | Non. L'accu s'achète séparément |
| Charge | Le Lift-Unit-2 a une puce de charge : l'accu se recharge dans le bloc du lift par son port USB-C |

Le conseil de l'équipe est d'acheter un bon accu, qui servira aussi pour de futures constructions.

:::todo Charge et autonomie
Le temps de charge, l'autonomie sur une charge, et le fait que l'accu doive être protégé ou non protégé ne sont pas publiés. La tension et le courant du moteur non plus, ni ce que le port USB-C demande à un chargeur.
:::

### Les modules

| Module | Alimentation | État |
| --- | --- | --- |
| [Carte Switch Track v1.0](/modules/switch-track-board#alimentation) | USB-C en 5 V, et deux accus 18650 en série que la carte recharge elle-même | Valeurs de conception, carte non fabriquée |
| [Smoke Machine](/modules/smoke-machine) | La machine a sa propre alimentation. L'ESP32 la commute seulement | Non publié |
| Autres modules | | Non publié |

## Compatibilité et variantes

Le bloc du lift et la carte Switch Track prennent tous deux des accus 18650, mais pas du même type ni en même nombre.

| | Bloc du lift | Carte Switch Track v1.0 |
| --- | --- | --- |
| Nombre d'accus | Un | Deux, en série, tête-bêche |
| Circuit de protection dans l'accu | Non précisé | Sans. La carte a sa propre protection |
| Appairage | | Même modèle, même état de charge, chacun au-dessus de 3,0 V à l'insertion |

## Utilisation

Ces règles valent pour tout accu lithium.

- N'utilisez pas un accu cabossé, gonflé, ou dont la gaine est déchirée.
- Respectez la polarité indiquée dans le logement.
- Ne laissez pas un accu en charge sans surveillance, et ne le chargez pas sur un support inflammable.
- Ne transportez pas d'accus en vrac dans une poche ou un sac avec des objets métalliques.
- Déposez les accus usagés dans un point de collecte.

La carte Switch Track a des règles plus strictes : lisez [sa section sécurité](/modules/switch-track-board#securite) avant d'y monter des accus.

## Problèmes courants

### Le lift ne tourne pas

Vérifiez le sens de l'accu dans son logement et sa charge, puis essayez avec un câble USB-C seul. Si le lift tourne sur USB, l'accu est en cause.

Pour le reste, posez la question dans le forum Propulsion, dont le lien est en bas de cette page.

## Sources

- Forum MicroCoaster, section Propulsion : l'accu 18650, la capacité conseillée et le fonctionnement sur USB, septembre et novembre 2025. L'accu non fourni est confirmé par des propriétaires et par la boutique.
- Manuel technique de la carte Switch Track v1.0, référence MC-ST-MAN-001 révision A : les accus de la carte.
- Dépôt `Smoke-Machine`, README : l'alimentation séparée de la machine.
