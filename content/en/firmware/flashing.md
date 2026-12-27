---
title: Building and flashing the firmware
nav: Building and flashing
description: For developers. How to build the firmware of a module with PlatformIO, set its identity and its server, upload it to an ESP32 and read the serial console.
forum: firmware
updated: 2026-12-27
---

This page is for the team, which maintains the firmware of the modules, and for those who write their own. To use a module you do not need any of it.

:::note Licence
The firmware of the modules is published as readable source, under a proprietary licence. The `LICENCE` file of each repository lets the public read and study the code and report bugs. It forbids copying it, modifying it and reusing it in other projects. You may run your own firmware on the ESP32 of a module.
:::

## Repositories

Each module has its own repository in the [MicroCoaster organisation on GitHub](https://github.com/Microcoaster).

| Repository | Contents |
| --- | --- |
| `MicroCoaster_WifiManager` | The common base: Wi-Fi setup page, stored network, reconnection, rescue button |
| `Switch-Track` | The [switch](/modules/switch-track), version 2.0.0 |
| `ESP-32-led` | Test bench of the switch, with two LEDs in place of the actuator |
| `Launch-Track` | The [launch](/drive/launch-track). Skeleton 0.1.0 |
| `Lift-Hill` | The [connected lift](/drive/smart-lift-hill). Skeleton 0.1.0 |
| `Module-Audio` | The [audio player](/modules/audio-module), version 0.0.0 |
| `Smoke-Machine` | The [smoke machine](/modules/smoke-machine). Specification only |
| `MicroCoasterWebApp` | The Web App |

Every module starts from the WiFi Manager and adds its own logic on top.

## What you need

- An ESP32 board and a USB cable that carries data.
- [Visual Studio Code](https://code.visualstudio.com/) with the [PlatformIO](https://platformio.org/) extension.

## Configure

Copy `include/env.h.example` to `include/env.h` and fill it in: the fallback credentials of the setup access point, the identity of the module and its secret.

This file is not in git. Without it the firmware does not compile, on purpose: a forgotten setting shows at build time and not on the layout.

| Setting of `env.h` | Role |
| --- | --- |
| `ESP_WIFI_SSID` | Name of the setup access point, `WifiManager-MicroCoaster` in the example |
| `ESP_WIFI_PASSWORD` | Key of the setup access point, 8 characters at least |
| `MC_MODULE_ID` | ID of the module, `MC-0001-ST` in the example |
| `MC_MODULE_PASSWORD` | Secret of the module, checked by the server |

The name and key of your home network never go through the code. They are entered in the [setup page](/firmware/wifi-setup).

The address of the server is set at the top of `src/main.cpp`.

| Setting of `main.cpp` | Development | Production |
| --- | --- | --- |
| `SERVER_USE_SSL` | `false`, plain `ws` | `true`, encrypted `wss` |
| `server_host` | The address of your machine on the local network | `app.microcoaster.com` |
| `server_port` | 3000 | 443 |
| `websocket_path` | `/esp32` | `/esp32` |

## Build and upload

```bash
pio run                  # build
pio run -t upload        # upload the firmware
pio run -t uploadfs      # upload the setup page to LittleFS
pio device monitor       # serial console, 115200 baud
```

The setup page is made of static files in `data/`. They go to the LittleFS file system with `uploadfs`, separately from the firmware. Changing a page does not mean recompiling.

A blank board needs both uploads.

## Libraries

| Library | Role |
| --- | --- |
| AyresWiFiManager | Setup page, storage, reconnection. Taken from its git repository `https://github.com/ayresnet/AyresWiFiManager.git`, with no pinned version, not from the PlatformIO registry |
| `links2004/WebSockets` | Link to the server |
| `bblanchon/ArduinoJson` | The messages exchanged |
| `esphome/ESP32-audioI2S` | Audio decoding and output, audio module only |

## Read the console

The serial console at 115 200 baud traces every step: Wi-Fi connection, opening of the WebSocket, authentication, then each command received. It is the first place to look when something is wrong.

## Test without hardware

The Web App repository has a `sim/` folder with a simulator that imitates a Switch Track. Its replies and its intervals differ from the firmware on several points, listed on the [Protocol](/firmware/protocol#your-own-integration) page. You can develop and test the link with nothing wired. The [LED test bench](/modules/switch-track#testing-without-the-mechanics) uses a real ESP32, but as it is it does not answer the `ping` of the Web App 0.1.0, which drops it a few seconds after each identification.

## The Switch Track board

The Switch Track board v1.0 has its own constraints, in particular for charging. Read [its page](/modules/switch-track-board#esp32-pins) before you write firmware for it.

## Common problems

- **The build stops on a missing file.** `include/env.h` does not exist. Copy it from `env.h.example`.
- **The module starts but shows no setup page.** The pages were not sent. Run `pio run -t uploadfs`.
- **The computer does not see the board.** Use a USB cable that carries data. On the Switch Track board the main switch must also be on ON.
- **The module connects to the Wi-Fi but not to the server.** See [Protocol](/firmware/protocol#common-problems).

## Sources

- README and `platformio.ini` of the repositories `MicroCoaster_WifiManager` 2.0.0, `Switch-Track` 2.0.0, `ESP-32-led`, `Launch-Track` 0.1.0, `Lift-Hill` 0.1.0 and `Module-Audio` 0.0.0: commands, libraries, licence. `Smoke-Machine` 0.1.0-alpha has no `platformio.ini`: its README and its licence only.
- `Switch-Track` repository, `include/env.h.example` and `src/main.cpp`: the settings of the two tables.
- `MicroCoasterWebApp` repository, version 0.1.0: the `sim/` folder, and `websocket/esp-server.js` for the ping.
- Technical manual of the Switch Track board v1.0: programming needs the switch on ON.
