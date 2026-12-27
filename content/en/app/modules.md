---
title: Adding and controlling modules
nav: Modules
description: How to add a module to your account with its ID and its code, read its state, and drive it by hand from the Web App.
forum: web-app
status: dev
updated: 2026-12-27
---

## Before you add a module

The module must be powered and connected to your Wi-Fi. If it is not, do the [Wi-Fi setup](/firmware/wifi-setup) first.

You need two things that come with the module:

- its **Module ID**, of the form `MC-XXXX-ST` for a Switch Track or `MC-XXXX-AP` for an audio player;
- its **Module Code**, of the form `XXXX-XXXX`.

## Add a module

1. Open **My Modules** and select **Add Module**.
2. Enter the Module ID and the Module Code.
3. Give it a display name if you wish, "Station switch" for example.
4. Confirm. The module appears in your list.

A module belongs to one account at a time.

| Message | What it means |
| --- | --- |
| Invalid Module ID format | The ID is not of the form `MC-XXXX-AP` or `MC-XXXX-ST` |
| Invalid module code format | The code is not of the form `XXXX-XXXX` |
| Unknown module ID | No module with this ID exists. Check for a typing error |
| Wrong module code | The ID exists, the code does not match |
| This module is already in your list | You have already added it |
| This module has already been claimed by another user | It is on another account. If you bought it second hand, [contact support](/help/support) |

## The list

Each module shows its name, its type, its ID and whether it is online or offline. Click the ID to copy it.

The search field filters by name. **Online only** hides the modules that are not connected.

A module shown offline is not reachable: it has no power, it has lost the Wi-Fi, or the server cannot be reached. See [Troubleshooting](/help/troubleshooting#modules-and-web-app).

## Controls by type

| Module | Controls |
| --- | --- |
| [Switch Track](/modules/switch-track) | Switch Left, Switch Right |
| [Launch Track](/drive/launch-track) | Launch, direction (forward or backward), speed, duration |
| [Smoke Machine](/modules/smoke-machine) | Smoke, duration, heater ready indicator |
| [Audio player](/modules/audio-module) | Playlist, Play, Pause, Stop, volume, upload of an audio file |
| Station | Dispatch, gates open or closed, harness unlock or lock, next section free |
| [Lights](/modules/led) | Light switch |

Controls for modules that do not exist yet are already in the interface. They will do something when the module is released. Today only the Switch Track and the audio player can be added to an account: the form refuses any ID that does not end in `ST` or `AP`.

What each button sends to the module is on the [Protocol](/firmware/protocol#commands-of-each-module) page.

## Emergency stop

The texts of the interface include an **Emergency Stop** control.

:::todo Emergency stop
What the emergency stop does on each type of module is not documented. In version 0.1.0 of the Web App, only its label was found, not the code behind it.
:::

## Remove a module

Open the module and choose **Delete Module**. It leaves your account.

## Sources

- `MicroCoasterWebApp` repository, version 0.1.0: the texts of the interface, the form that adds a module and its messages.
- Sheets of each module on this site, for what the controls do.
