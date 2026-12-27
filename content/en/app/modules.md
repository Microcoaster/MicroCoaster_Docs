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

You need two things:

- its **Module ID**, of the form `MC-XXXX-ST` for a Switch Track or `MC-XXXX-AP` for an audio player, where `XXXX` is four digits;
- its **Module Code**, of the form `XXXX-XXXX`, two groups of four letters or digits.

## Add a module

1. Open **My Modules** and select **Add Module**.
2. Enter the Module ID and the Module Code.
3. Give it a display name if you wish, "Station switch" for example.
4. Select **Save**. The module appears in your list.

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

The search field filters by name, type or ID. **Online only** hides the modules that are not connected.

A module shown offline is not reachable: it has no power, it has lost the Wi-Fi, or the server cannot be reached. See [Troubleshooting](/modules/troubleshooting).

## Controls by type

| Module | Controls |
| --- | --- |
| [Switch Track](/modules/switch-track) | One Transfer Mode control, and two indicators, Switch Left and Switch Right, that show the position |
| [Audio player](/modules/audio-module) | Playlist, Play, Pause, Stop, volume, and a status indicator: stopped, playing or paused |

The translation file of the interface also holds label texts for a station, a launch, a smoke machine and lights. No control is displayed for them in version 0.1.0. Audio files are not uploaded from the interface: they are copied straight to the SD card of the module.

Only the Switch Track and the audio player can be added to an account. The form lets through IDs ending in `STN`, `LFX`, `SM` and `LT`, but the server refuses every ID that does not end in `ST` or `AP`.

What each button sends to the module is on the [Protocol](/firmware/protocol#commands-of-each-module) page.

## Emergency stop

The translation file holds an **Emergency Stop** label. No such control exists in the code of version 0.1.0.

## Remove a module

Click the delete button on the panel of the module, then confirm in the **Delete Module** dialog. The dialog warns that this cannot be undone. The module leaves your account.

## Sources

- `MicroCoasterWebApp` repository, version 0.1.0: the texts of the interface, `views/modules.ejs`, `public/js/modules.js` and `routes/modules.js` for the list, the controls, the form that adds a module and its messages.
- Sheets of each module on this site, for what the controls do.
