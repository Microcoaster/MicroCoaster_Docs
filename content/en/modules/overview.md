---
title: Modules
nav: Overview
description: The connected modules of MicroCoaster, what each one does, where each one stands today, the pins they use and how their sheets are laid out.
forum: effets
photo: t-pcb
updated: 2026-12-27
---

A module is a small electronic board with an ESP32 that drives one thing on the layout: a switch, a launch, a smoke machine, a speaker. Every module joins your Wi-Fi network and takes its orders from the [Web App](/app/getting-started).

:::note Nothing here is on sale yet
The modules are in development. This section documents them as they are today, so that you know what is coming and so that developers can follow the work. The state of each one is given below.
:::

## Where each module stands

| Module | What it does | State on 27 December 2026 | Diagram |
| --- | --- | --- | --- |
| [Switch Track](/modules/switch-track) | Moves a section of track left or right | Firmware 2.0.0 written, but it does not answer the ping of the Web App 0.1.0. Mechanical part ready. Project paused | Interactive |
| [Switch Track board](/modules/switch-track-board) | The dedicated control board of the switch | Version 1.0 designed and reviewed, not manufactured | Power chain, board map |
| [Launch Track](/drive/launch-track) | Accelerates the train with a toothed belt | Working prototype. Firmware skeleton 0.1.0 | Interactive |
| [Lift hill](/drive/smart-lift-hill) | Drives the chain motor and detects the crest | Firmware skeleton 0.1.0 | Interactive |
| [Smoke Machine](/modules/smoke-machine) | Fires a smoke effect for a set time | Working prototype. Specification 0.1.0-alpha, firmware to be written | Interactive |
| [Audio Module](/modules/audio-module) | Plays sounds from a microSD card | Firmware 0.0.0. Playback and link work | Wiring |
| [LED](/modules/led) | Lighting | No specification yet | None |
| Station | Station with light, sound and smoke | Prototype announced | None |

A skeleton is a firmware where the pins, the settings and the states are written down, and where the working code is not. Its values are intentions, not measurements.

## One principle for all of them

A module decides nothing by itself. It receives an order, carries it out and reports. The server behind the Web App is the only one that knows the whole layout: whether the track ahead is clear, whether a switch may move, when a sound must play.

Two exceptions are specified for safety. No firmware implements them yet:

- the smoke machine cuts its heater by itself after 15 seconds, whatever happens;
- the lift finishes a climb in progress if the connection drops, because a train left on the slope would roll back.

## What they share

- An ESP32.
- The same Wi-Fi setup on first start: see [Wi-Fi setup](/firmware/wifi-setup).
- The same link to the server: see [Protocol](/firmware/protocol).
- A module ID of the form `MC-0001-ST`, and a module code, used to [add the module to your account](/app/modules).
- The same way of being built and flashed: see [Building and flashing](/firmware/flashing).

## Pins used by each firmware

All of them on an ESP32. GPIO 0 is the button of the Wi-Fi setup in the Switch Track 2.0.0 firmware and in the WiFi Manager. The audio 0.0.0 firmware, the LED test bench and the two skeletons do not enable it.

| GPIO | Switch Track 2.0.0 | Lift hill 0.1.0 | Launch Track 0.1.0 | Smoke 0.1.0-alpha | Audio 0.0.0 |
| --- | --- | --- | --- | --- | --- |
| 2 | Left LED | Running LED | Ready LED | | Status LED |
| 4 | Right LED | Fault LED | Fault LED | | |
| 13 | | | | | SD card CS |
| 18 | | | | MOSFET gate | SD card SCK |
| 19 | | | | | SD card MISO |
| 21 | Driver IN1 | | | | |
| 22 | Driver IN2 | | | | I2S DIN |
| 23 | | | | | SD card MOSI |
| 25 | | Motor PWM | Motor PWM | | I2S LRC |
| 26 | | Motor direction | Motor direction | | I2S BCLK |
| 27 | | Motor enable | Motor enable | | |
| 32 | | Crest sensor | Catch car home | | |
| 33 | | | Train sensor | | |
| 34 | | Hall sensor | Encoder A | | |
| 35 | | Bottom sensor | Encoder B | | |
| 36 | | | Exit sensor | | |

The [Switch Track board v1.0](/modules/switch-track-board#esp32-pins) has its own pin table, different from the Switch Track firmware.

## How the sheets are laid out

Every module sheet follows the same order: how it works, specifications, wiring and components, compatibility and variants, using it, common problems, sources. A value that is not published is said to be missing. Nothing is filled in by guesswork.

The modules run next to a layout, they are not part of a kit. For the trains, the track and the kits, see [Kits](/legacy/kits), [The train](/legacy/train) and the [parts catalogue](/parts).

## Can I build my own?

Yes. The team has said the boards will expose their inputs, their outputs and their serial port, and that you may run your own firmware on the ESP32. See [Building and flashing](/firmware/flashing).

The firmware and the Web App are published as readable source under a proprietary licence. They are not open source software. The Switch Track board is the exception: its hardware is under the CERN-OHL-S v2 licence.

## Sources

- Repositories `Switch-Track` 2.0.0, `Lift-Hill` 0.1.0, `Launch-Track` 0.1.0, `Smoke-Machine` 0.1.0-alpha, `Module-Audio` 0.0.0 and `MicroCoaster_WifiManager` 2.0.0: states, pins, licences. The WiFi Manager is numbered 2.0.0 in its README and its code, while its CHANGELOG only lists 0.0.0.
- Technical manual of the Switch Track board v1.0, reference MC-ST-MAN-001 revision A.
- MicroCoaster forum, statements of the team between August 2025 and February 2026: the announced modules, access to the inputs and outputs, the licence, the pause of the Switch Track.
