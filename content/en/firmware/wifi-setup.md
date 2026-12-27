---
title: Wi-Fi setup of a module
nav: Wi-Fi setup
description: How to connect a MicroCoaster module to your Wi-Fi network on first start, how to change the network later with the button, and what to check when it fails.
forum: firmware
updated: 2026-12-27
---

A module has no screen and no keyboard. To give it the name and the key of your network, it creates a network of its own, on which you open a setup page. Every MicroCoaster module works this way: they all start from the same base firmware, the WiFi Manager.

## First start

1. Power the module. It creates a Wi-Fi access point named `WifiManager-MicroCoaster`.
2. Connect to that network with a phone or a computer.
3. Open `http://192.168.4.1` in a browser. On most devices the page opens by itself.
4. Choose your home network and enter its key.
5. The module restarts, joins your network and announces itself to the server.

The name and key of your network stay in the memory of the module, in a file named `/wifi.json`. They are sent nowhere else.

:::tip 2.4 GHz
An ESP32 only connects to 2.4 GHz Wi-Fi. If your router has separate 2.4 GHz and 5 GHz networks, choose the 2.4 GHz one.
:::

:::todo Key of the access point
The access point of the module has a key of at least 8 characters, chosen when the firmware is built. How it will be given with a finished module is not documented yet.
:::

## Then

The module reconnects by itself after a power cut or a loss of signal. If the connection fails, it opens its setup page again.

Add the module to your account in the Web App: see [Adding and controlling modules](/app/modules).

## Changing network

The button is for the day your network changes name or key and the module keeps looking for the old one.

::diagram wifi-button

| Press | Effect |
| --- | --- |
| Hold 2 to 5 seconds | Reopens the setup page. Nothing is erased |
| Hold 5 seconds or more | Erases the stored network. The module starts again blank |

On a development board it is the button wired to GPIO 0, usually marked BOOT. On the [Switch Track board](/modules/switch-track-board#controls-and-lights) the BOOT button is on that same pin.

:::todo Button on the final boards
Where the button is on each finished module is not documented yet.
:::

## Settings of the base firmware

For developers. These are the settings of the WiFi Manager 2.0.0 as the Switch Track firmware uses them.

| Setting | Value | Effect |
| --- | --- | --- |
| Life of the setup page | 3600 s | The page closes after an hour without activity |
| Client check on the access point | On | The page stays open as long as a device is connected to it |
| Web activity check | On | Every request restarts the countdown |
| Captive portal | On | Every request is sent to the setup page |
| Fallback | On failure only | The page only opens after a failed connection |
| Automatic reconnection | On | The module retries without any action |
| `/wifi.json` | Protected | A file system operation cannot erase it by accident |

The team's note on the first line: an hour is comfortable while developing, but long for a module sitting in a layout, because an open access point is a way in. In service a few minutes are enough.

## Common problems

- **The access point does not appear.** Check the power of the module.
- **The page does not open.** Type `http://192.168.4.1` by hand, with `http` and not `https`. Turn off mobile data on a phone.
- **The module does not join the network.** Check the key. Check that the network is a 2.4 GHz one. Hold the button 5 seconds and start again.
- **The module joined the network but stays offline in the Web App.** The Wi-Fi is not the cause any more: see [Protocol](/firmware/protocol#common-problems).

For developers: the serial console at 115 200 baud traces every step and prints the connection status every thirty seconds, with the IP address and the signal strength.

## Sources

- `MicroCoaster_WifiManager` repository, README, version 2.0.0: the setup page, the button, the settings, the stored file.
- `Switch-Track` repository, `src/main.cpp` and `include/env.h.example`, version 2.0.0: the values of the settings, the name and the key of the access point.
- Technical manual of the Switch Track board v1.0: the BOOT button on IO0.
