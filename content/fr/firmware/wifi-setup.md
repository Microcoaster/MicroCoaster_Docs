---
title: Configuration Wi-Fi d'un module
nav: Configuration Wi-Fi
description: Comment connecter un module MicroCoaster à votre réseau Wi-Fi au premier démarrage, comment changer de réseau plus tard avec le bouton, et quoi vérifier en cas d'échec.
forum: firmware
updated: 2026-12-27
---

Un module n'a ni écran ni clavier. Pour lui donner le nom et la clé de votre réseau, il crée son propre réseau, sur lequel vous ouvrez une page de réglage. Tous les modules MicroCoaster fonctionnent ainsi : ils partent tous du même firmware de base, le WiFi Manager.

## Premier démarrage

1. Alimentez le module. Il crée un point d'accès Wi-Fi nommé `WifiManager-MicroCoaster`.
2. Connectez-vous à ce réseau avec un téléphone ou un ordinateur.
3. Ouvrez `http://192.168.4.1` dans un navigateur. Sur la plupart des appareils, la page s'ouvre toute seule.
4. Choisissez votre réseau domestique et saisissez sa clé.
5. Le module redémarre, rejoint votre réseau et s'annonce au serveur.

Le nom et la clé de votre réseau restent dans la mémoire du module, dans un fichier nommé `/wifi.json`. Ils ne sont envoyés nulle part ailleurs.

:::tip 2,4 GHz
Un ESP32 ne se connecte qu'au Wi-Fi 2,4 GHz. Si votre box propose des réseaux 2,4 GHz et 5 GHz séparés, choisissez celui en 2,4 GHz.
:::

:::todo Clé du point d'accès
Le point d'accès du module a une clé d'au moins 8 caractères, choisie à la compilation du firmware. La façon dont elle sera fournie avec un module fini n'est pas encore documentée.
:::

## Ensuite

Le module se reconnecte tout seul après une coupure de courant ou une perte de signal. Si la connexion échoue, il rouvre sa page de réglage.

Ajoutez le module à votre compte dans la Web App : voir [Ajouter et piloter des modules](/app/modules).

## Changer de réseau

Le bouton sert le jour où votre réseau change de nom ou de clé et où le module continue à chercher l'ancien.

::diagram wifi-button

| Appui | Effet |
| --- | --- |
| Maintenu 2 à 5 secondes | Rouvre la page de réglage. Rien n'est effacé |
| Maintenu 5 secondes ou plus | Efface le réseau enregistré. Le module repart à zéro |

Sur une carte de développement, c'est le bouton relié à GPIO 0, généralement marqué BOOT. Sur la [carte Switch Track](/modules/switch-track-board#commandes-et-voyants), le bouton BOOT est sur cette même broche.

:::todo Bouton sur les cartes finales
L'emplacement du bouton sur chaque module fini n'est pas encore documenté.
:::

## Réglages du firmware de base

Pour les développeurs. Ce sont les réglages du WiFi Manager 2.0.0 tels que le firmware du Switch Track les utilise.

| Réglage | Valeur | Effet |
| --- | --- | --- |
| Durée de vie de la page de réglage | 3600 s | La page se ferme après une heure sans activité |
| Contrôle des clients du point d'accès | Actif | La page reste ouverte tant qu'un appareil y est connecté |
| Contrôle de l'activité web | Actif | Chaque requête relance le compte à rebours |
| Portail captif | Actif | Toute requête est renvoyée vers la page de réglage |
| Repli | Sur échec seulement | La page ne s'ouvre qu'après une connexion échouée |
| Reconnexion automatique | Active | Le module réessaie sans intervention |
| `/wifi.json` | Protégé | Une opération sur le système de fichiers ne peut pas l'effacer par accident |

La remarque de l'équipe sur la première ligne : une heure est confortable en développement, mais longue pour un module posé dans un circuit, car un point d'accès ouvert est une porte d'entrée. En service, quelques minutes suffisent.

## Problèmes courants

- **Le point d'accès n'apparaît pas.** Vérifiez l'alimentation du module.
- **La page ne s'ouvre pas.** Saisissez `http://192.168.4.1` à la main, avec `http` et non `https`. Coupez les données mobiles sur un téléphone.
- **Le module ne rejoint pas le réseau.** Vérifiez la clé. Vérifiez que le réseau est bien en 2,4 GHz. Maintenez le bouton 5 secondes et recommencez.
- **Le module a rejoint le réseau mais reste hors ligne dans la Web App.** Le Wi-Fi n'est plus en cause : voir [Protocole](/firmware/protocol#problemes-courants).

Pour les développeurs : la console série à 115 200 bauds trace chaque étape et affiche l'état de la connexion toutes les trente secondes, avec l'adresse IP et la force du signal.

## Sources

- Dépôt `MicroCoaster_WifiManager`, README, version 2.0.0 : la page de réglage, le bouton, les réglages, le fichier enregistré.
- Dépôt `Switch-Track`, `src/main.cpp` et `include/env.h.example`, version 2.0.0 : les valeurs des réglages, le nom et la clé du point d'accès.
- Manuel technique de la carte Switch Track v1.0 : le bouton BOOT sur IO0.
